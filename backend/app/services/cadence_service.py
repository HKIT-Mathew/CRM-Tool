from datetime import date, timedelta

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import joinedload

from app.models.cadence import Cadence, CadenceEnrollment, CadenceStep


async def list_cadences(db: AsyncSession) -> list[Cadence]:
    result = await db.execute(select(Cadence).options(joinedload(Cadence.steps)).order_by(Cadence.name))
    return list(result.unique().scalars().all())


async def get_cadence(db: AsyncSession, cadence_id: str) -> Cadence | None:
    result = await db.execute(
        select(Cadence).options(joinedload(Cadence.steps)).where(Cadence.id == cadence_id)
    )
    return result.unique().scalar_one_or_none()


async def create_cadence(db: AsyncSession, name: str, description: str | None = None) -> Cadence:
    cadence = Cadence(name=name, description=description)
    db.add(cadence)
    await db.commit()
    # Re-fetch with steps pre-loaded to avoid async lazy-load error
    return await get_cadence(db, cadence.id)  # type: ignore[return-value]


async def add_step(
    db: AsyncSession,
    cadence_id: str,
    day_offset: int,
    action_type: str,
    subject: str,
    body: str | None = None,
) -> CadenceStep:
    step = CadenceStep(
        cadence_id=cadence_id, day_offset=day_offset,
        action_type=action_type, subject=subject, body=body,
    )
    db.add(step)
    await db.commit()
    await db.refresh(step)
    return step


async def delete_step(db: AsyncSession, step_id: str) -> None:
    result = await db.execute(select(CadenceStep).where(CadenceStep.id == step_id))
    step = result.scalar_one_or_none()
    if step:
        await db.delete(step)
        await db.commit()


async def enroll(
    db: AsyncSession,
    cadence_id: str,
    contact_id: str | None = None,
    lead_id: str | None = None,
) -> CadenceEnrollment:
    enrollment = CadenceEnrollment(
        cadence_id=cadence_id,
        contact_id=contact_id,
        lead_id=lead_id,
        started_at=date.today().isoformat(),
        status="active",
    )
    db.add(enrollment)
    await db.commit()
    await db.refresh(enrollment)
    return enrollment


async def list_enrollments(db: AsyncSession, cadence_id: str | None = None) -> list[CadenceEnrollment]:
    query = select(CadenceEnrollment).order_by(CadenceEnrollment.created_at.desc())
    if cadence_id:
        query = query.where(CadenceEnrollment.cadence_id == cadence_id)
    result = await db.execute(query)
    return list(result.scalars().all())


async def process_due_steps(db: AsyncSession) -> list[dict]:
    """
    Checks all active enrollments and executes any steps that are due today.
    Call this from a scheduled job or the /cadences/process endpoint.
    Returns a list of executed action summaries.
    """
    today = date.today()
    result = await db.execute(
        select(CadenceEnrollment)
        .options(joinedload(CadenceEnrollment.cadence).joinedload(Cadence.steps))
        .where(CadenceEnrollment.status == "active")
    )
    enrollments = result.unique().scalars().all()

    executed = []

    for enrollment in enrollments:
        cadence = enrollment.cadence
        steps = sorted(cadence.steps, key=lambda s: s.day_offset)
        start = date.fromisoformat(enrollment.started_at)

        for step in steps:
            step_due_date = start + timedelta(days=step.day_offset)
            if step_due_date > today:
                break  # Future steps not yet due

            step_index = steps.index(step)
            if step_index < enrollment.steps_completed:
                continue  # Already done

            # Execute this step
            summary = await _execute_step(db, step, enrollment)
            enrollment.steps_completed = step_index + 1
            executed.append(summary)

        # Mark completed if all steps done
        if enrollment.steps_completed >= len(steps) and len(steps) > 0:
            enrollment.status = "completed"

    await db.commit()
    return executed


async def _execute_step(db: AsyncSession, step: CadenceStep, enrollment: CadenceEnrollment) -> dict:
    """Execute one cadence step."""
    summary = {
        "cadence": enrollment.cadence.name,
        "step_day": step.day_offset,
        "action": step.action_type,
        "subject": step.subject,
        "contact_id": enrollment.contact_id,
        "lead_id": enrollment.lead_id,
    }

    if step.action_type == "create_task":
        from app.models.task import Task
        task = Task(
            title=step.subject,
            notes=step.body,
            priority="medium",
            due_date=date.today().isoformat(),
            contact_id=enrollment.contact_id,
        )
        db.add(task)
        await db.flush()

    elif step.action_type == "log_note":
        # Log to the contact's first engagement if available
        if enrollment.contact_id:
            from app.models.activity import Activity
            from app.models.contact import Contact
            from app.models.engagement import Engagement
            contact_result = await db.execute(
                select(Contact).where(Contact.id == enrollment.contact_id)
            )
            contact = contact_result.scalar_one_or_none()
            if contact:
                eng_result = await db.execute(
                    select(Engagement)
                    .where(Engagement.organization_id == contact.organization_id)
                    .limit(1)
                )
                eng = eng_result.scalar_one_or_none()
                if eng:
                    note = Activity(
                        engagement_id=eng.id,
                        activity_type="note",
                        subject=step.subject,
                        body=step.body,
                        occurred_at=date.today().isoformat(),
                    )
                    db.add(note)
                    await db.flush()

    elif step.action_type == "send_email":
        from app.core.config import settings
        if settings.SMTP_FROM and settings.SMTP_USER and enrollment.contact_id:
            from app.models.contact import Contact
            contact_result = await db.execute(
                select(Contact).where(Contact.id == enrollment.contact_id)
            )
            contact = contact_result.scalar_one_or_none()
            if contact and contact.email:
                from app.core.email import send_email
                try:
                    send_email(contact.email, step.subject, step.body or "")
                    summary["sent_to"] = contact.email
                except Exception as e:
                    summary["error"] = str(e)

    return summary
