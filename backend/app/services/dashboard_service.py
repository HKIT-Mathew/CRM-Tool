from datetime import date, timedelta

from sqlalchemy import func, select
from sqlalchemy.orm import joinedload
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.activity import Activity
from app.models.contact import Contact
from app.models.engagement import Engagement


async def get_overdue_followups(db: AsyncSession) -> list[Contact]:
    """Contacts whose follow_up_date is today or earlier — with org pre-loaded."""
    today = date.today().isoformat()
    result = await db.execute(
        select(Contact)
        .options(joinedload(Contact.organization))
        .where(Contact.follow_up_date.is_not(None))
        .where(Contact.follow_up_date <= today)
        .order_by(Contact.follow_up_date)
    )
    return list(result.scalars().unique().all())


async def get_upcoming_followups(db: AsyncSession, days: int = 14) -> list[Contact]:
    """Contacts with follow-up scheduled in the next N days (not yet overdue)."""
    today = date.today().isoformat()
    future = (date.today() + timedelta(days=days)).isoformat()
    result = await db.execute(
        select(Contact)
        .options(joinedload(Contact.organization))
        .where(Contact.follow_up_date.is_not(None))
        .where(Contact.follow_up_date > today)
        .where(Contact.follow_up_date <= future)
        .order_by(Contact.follow_up_date)
    )
    return list(result.scalars().unique().all())


async def get_upcoming_renewals(db: AsyncSession, days: int = 30) -> list[Engagement]:
    """Active engagements whose renewal_date falls within the next N days."""
    today = date.today().isoformat()
    future = (date.today() + timedelta(days=days)).isoformat()
    result = await db.execute(
        select(Engagement)
        .where(Engagement.renewal_date.is_not(None))
        .where(Engagement.renewal_date >= today)
        .where(Engagement.renewal_date <= future)
        .where(Engagement.status == "active")
        .order_by(Engagement.renewal_date)
    )
    return list(result.scalars().all())


async def get_stale_engagements(db: AsyncSession, days: int = 60) -> list[Engagement]:
    """
    Active engagements with no logged activity in the last N days.
    These are clients going cold — need attention.
    """
    cutoff = (date.today() - timedelta(days=days)).isoformat()

    # Subquery: last activity date per engagement
    last_activity = (
        select(Activity.engagement_id, func.max(Activity.occurred_at).label("last_at"))
        .group_by(Activity.engagement_id)
        .subquery()
    )

    # Engagements that either have no activities at all, or whose last activity is older than cutoff
    result = await db.execute(
        select(Engagement)
        .outerjoin(last_activity, Engagement.id == last_activity.c.engagement_id)
        .where(Engagement.status == "active")
        .where(
            (last_activity.c.last_at.is_(None)) | (last_activity.c.last_at <= cutoff)
        )
        .order_by(last_activity.c.last_at.asc().nullsfirst())
    )
    return list(result.scalars().all())


async def get_summary(db: AsyncSession) -> dict:
    """Single call that returns all key numbers for the dashboard."""
    today = date.today().isoformat()

    active_engagements = (
        await db.execute(
            select(func.count()).select_from(Engagement).where(Engagement.status == "active")
        )
    ).scalar()
    overdue_followups = len(await get_overdue_followups(db))
    renewals_this_month = len(await get_upcoming_renewals(db, days=30))
    stale = len(await get_stale_engagements(db, days=60))

    return {
        "active_engagements": active_engagements,
        "overdue_followups": overdue_followups,
        "renewals_next_30_days": renewals_this_month,
        "stale_engagements_60d": stale,
        "as_of": today,
    }
