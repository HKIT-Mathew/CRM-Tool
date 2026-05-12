from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.activity import Activity
from app.models.engagement import Engagement
from app.schemas.engagement import ActivityCreate, EngagementCreate, EngagementUpdate


async def create_engagement(db: AsyncSession, data: EngagementCreate) -> Engagement:
    engagement = Engagement(**data.model_dump())
    db.add(engagement)
    await db.commit()
    await db.refresh(engagement)
    return engagement


async def list_engagements(db: AsyncSession, org_id: str | None = None) -> list[Engagement]:
    query = select(Engagement).order_by(Engagement.created_at.desc())
    if org_id:
        query = query.where(Engagement.organization_id == org_id)
    result = await db.execute(query)
    return list(result.scalars().all())


async def get_engagement(db: AsyncSession, eng_id: str) -> Engagement | None:
    result = await db.execute(select(Engagement).where(Engagement.id == eng_id))
    return result.scalar_one_or_none()


async def update_engagement(db: AsyncSession, eng: Engagement, data: EngagementUpdate) -> Engagement:
    old_status = eng.status
    for field, value in data.model_dump(exclude_none=True).items():
        setattr(eng, field, value)

    # Auto-log status change to the activity timeline
    if data.status and data.status != old_status:
        from app.models.activity import Activity
        from datetime import date
        log = Activity(
            engagement_id=eng.id,
            activity_type="note",
            subject=f"Status changed: {old_status.replace('_', ' ')} → {data.status.replace('_', ' ')}",
            occurred_at=date.today().isoformat(),
        )
        db.add(log)

    await db.commit()
    await db.refresh(eng)
    return eng


async def delete_engagement(db: AsyncSession, eng: Engagement) -> None:
    await db.delete(eng)
    await db.commit()


async def add_activity(db: AsyncSession, eng_id: str, data: ActivityCreate) -> Activity:
    from datetime import date
    activity = Activity(engagement_id=eng_id, **data.model_dump())
    db.add(activity)

    # Update last_contacted_at on all contacts under this engagement's org
    from sqlalchemy import select
    from app.models.engagement import Engagement as EngModel
    from app.models.contact import Contact
    eng_result = await db.execute(select(EngModel).where(EngModel.id == eng_id))
    eng = eng_result.scalar_one_or_none()
    if eng:
        contact_result = await db.execute(select(Contact).where(Contact.organization_id == eng.organization_id))
        today = date.today().isoformat()
        for contact in contact_result.scalars().all():
            contact.last_contacted_at = today

    await db.commit()
    await db.refresh(activity)
    return activity


async def list_activities(db: AsyncSession, eng_id: str) -> list[Activity]:
    result = await db.execute(
        select(Activity).where(Activity.engagement_id == eng_id).order_by(Activity.created_at.desc())
    )
    return list(result.scalars().all())
