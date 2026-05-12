"""
Builds a unified, chronological timeline for an Organization or Contact.
Merges Activities (what happened) and Tasks (what was planned) into one feed.
"""
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import joinedload

from app.models.activity import Activity
from app.models.contact import Contact
from app.models.engagement import Engagement
from app.models.task import Task


async def get_org_timeline(db: AsyncSession, org_id: str) -> list[dict]:
    # 1. All engagements for this org (to fetch activities)
    eng_result = await db.execute(
        select(Engagement).where(Engagement.organization_id == org_id)
    )
    engagements = eng_result.scalars().all()
    eng_ids = [e.id for e in engagements]
    eng_map = {e.id: e.title for e in engagements}

    # 2. All contacts for this org (to fetch tasks)
    contact_result = await db.execute(
        select(Contact).where(Contact.organization_id == org_id)
    )
    contacts = contact_result.scalars().all()
    contact_ids = [c.id for c in contacts]
    contact_map = {c.id: c.name for c in contacts}

    items: list[dict] = []

    # 3. Activities from all engagements
    if eng_ids:
        act_result = await db.execute(
            select(Activity)
            .where(Activity.engagement_id.in_(eng_ids))
            .order_by(Activity.created_at.desc())
        )
        for act in act_result.scalars().all():
            items.append({
                "id": act.id,
                "item_type": "activity",
                "activity_type": act.activity_type,
                "title": act.subject,
                "body": act.body,
                "date": act.occurred_at or act.created_at.date().isoformat(),
                "sub": f"{act.activity_type.title()} · {eng_map.get(act.engagement_id, '')}",
                "done": True,
            })

    # 4. Tasks linked to this org's contacts or engagements
    task_filters = []
    if contact_ids:
        task_filters.append(Task.contact_id.in_(contact_ids))
    if eng_ids:
        task_filters.append(Task.engagement_id.in_(eng_ids))

    if task_filters:
        from sqlalchemy import or_
        task_result = await db.execute(
            select(Task).where(or_(*task_filters)).order_by(Task.due_date.asc().nullslast())
        )
        for task in task_result.scalars().all():
            linked = (
                contact_map.get(task.contact_id or "", "")
                or eng_map.get(task.engagement_id or "", "")
                or "General"
            )
            items.append({
                "id": task.id,
                "item_type": "task",
                "activity_type": "task",
                "title": task.title,
                "body": task.notes,
                "date": task.due_date or task.created_at.date().isoformat(),
                "sub": f"Task · {linked}",
                "done": task.done,
                "priority": task.priority,
            })

    # Sort newest first
    items.sort(key=lambda x: x["date"], reverse=True)
    return items


async def get_org_stats(db: AsyncSession, org_id: str) -> dict:
    """Summary numbers for the org header."""
    eng_result = await db.execute(
        select(Engagement).where(Engagement.organization_id == org_id)
    )
    engs = eng_result.scalars().all()

    contact_result = await db.execute(
        select(Contact).where(Contact.organization_id == org_id)
    )

    active_engs = [e for e in engs if e.status == "active"]
    pipeline_value = sum(float(e.value or 0) for e in engs if e.status not in ["lost", "completed"])

    return {
        "total_contacts": len(contact_result.scalars().all()),
        "total_engagements": len(engs),
        "active_engagements": len(active_engs),
        "pipeline_value": pipeline_value,
    }


async def get_contact_timeline(db: AsyncSession, contact_id: str) -> list[dict]:
    """Timeline for a single contact — tasks linked to them + activities from their org's engagements."""
    contact_result = await db.execute(
        select(Contact).options(joinedload(Contact.organization)).where(Contact.id == contact_id)
    )
    contact = contact_result.scalar_one_or_none()
    if not contact:
        return []

    items: list[dict] = []

    # Tasks linked to this contact
    task_result = await db.execute(
        select(Task).where(Task.contact_id == contact_id).order_by(Task.due_date.asc().nullslast())
    )
    for task in task_result.scalars().all():
        items.append({
            "id": task.id, "item_type": "task", "activity_type": "task",
            "title": task.title, "body": task.notes,
            "date": task.due_date or task.created_at.date().isoformat(),
            "sub": f"Task · {'Done' if task.done else task.priority + ' priority'}",
            "done": task.done, "priority": task.priority,
        })

    # Activities from org engagements (most relevant context)
    eng_result = await db.execute(
        select(Engagement).where(Engagement.organization_id == contact.organization_id)
    )
    eng_ids = [e.id for e in eng_result.scalars().all()]
    eng_map = {e.id: e.title for e in eng_result.scalars()}

    if eng_ids:
        # Re-fetch since scalars() is consumed
        eng_result2 = await db.execute(
            select(Engagement).where(Engagement.organization_id == contact.organization_id)
        )
        eng_map = {e.id: e.title for e in eng_result2.scalars().all()}

        act_result = await db.execute(
            select(Activity).where(Activity.engagement_id.in_(eng_ids))
            .order_by(Activity.created_at.desc()).limit(20)
        )
        for act in act_result.scalars().all():
            items.append({
                "id": act.id, "item_type": "activity", "activity_type": act.activity_type,
                "title": act.subject, "body": act.body,
                "date": act.occurred_at or act.created_at.date().isoformat(),
                "sub": f"{act.activity_type.title()} · {eng_map.get(act.engagement_id, '')}",
                "done": True,
            })

    items.sort(key=lambda x: x["date"], reverse=True)
    return items
