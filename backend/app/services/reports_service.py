from datetime import date, timedelta

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.activity import Activity
from app.models.engagement import Engagement
from app.models.lead import Lead


async def pipeline_by_stage(db: AsyncSession) -> list[dict]:
    """Engagement count and total value grouped by status."""
    result = await db.execute(
        select(
            Engagement.status,
            func.count(Engagement.id).label("count"),
            func.coalesce(func.sum(Engagement.value), 0).label("value"),
        ).group_by(Engagement.status)
    )
    STAGE_ORDER = ["prospect", "proposal_sent", "negotiation", "active", "completed", "lost"]
    rows = {row.status: {"count": row.count, "value": float(row.value)} for row in result}
    return [
        {"stage": s, "label": s.replace("_", " ").title(), **rows.get(s, {"count": 0, "value": 0.0})}
        for s in STAGE_ORDER
    ]


async def leads_funnel(db: AsyncSession) -> list[dict]:
    """Lead count per status — shows the conversion funnel."""
    result = await db.execute(
        select(Lead.status, func.count(Lead.id).label("count")).group_by(Lead.status)
    )
    STATUS_ORDER = ["new", "contacted", "qualified", "converted", "lost"]
    rows = {row.status: row.count for row in result}
    return [
        {"status": s, "label": s.title(), "count": rows.get(s, 0)}
        for s in STATUS_ORDER
    ]


async def activity_volume(db: AsyncSession, weeks: int = 8) -> list[dict]:
    """Activity count per week for the last N weeks, broken down by type."""
    cutoff = date.today() - timedelta(weeks=weeks)
    result = await db.execute(
        select(Activity.activity_type, Activity.occurred_at, Activity.created_at)
        .where(Activity.created_at >= cutoff.isoformat())
    )
    rows = result.all()

    # Build week buckets
    buckets: dict[str, dict[str, int]] = {}
    for i in range(weeks):
        week_start = (date.today() - timedelta(weeks=weeks - 1 - i)).strftime("%Y-%m-%d")
        buckets[week_start] = {"call": 0, "email": 0, "meeting": 0, "note": 0, "other": 0}

    def week_key(d_str: str | None, dt) -> str:
        """Find the nearest week bucket."""
        target = date.fromisoformat(d_str) if d_str else dt.date()
        for i in range(weeks):
            week_start = date.today() - timedelta(weeks=weeks - 1 - i)
            week_end = week_start + timedelta(days=6)
            if week_start <= target <= week_end:
                return week_start.strftime("%Y-%m-%d")
        return list(buckets.keys())[-1]

    for row in rows:
        key = week_key(row.occurred_at, row.created_at)
        if key in buckets:
            t = row.activity_type if row.activity_type in buckets[key] else "other"
            buckets[key][t] += 1

    return [{"week": k, **v} for k, v in sorted(buckets.items())]


async def revenue_forecast(db: AsyncSession, months: int = 6) -> list[dict]:
    """Upcoming renewal value grouped by month — revenue at risk/expected."""
    today = date.today()
    end = today + timedelta(days=months * 30)

    result = await db.execute(
        select(Engagement)
        .where(Engagement.renewal_date.is_not(None))
        .where(Engagement.renewal_date >= today.isoformat())
        .where(Engagement.renewal_date <= end.isoformat())
        .where(Engagement.status == "active")
    )
    engs = result.scalars().all()

    # Group by month
    buckets: dict[str, float] = {}
    for i in range(months):
        m = (today.replace(day=1) + timedelta(days=32 * i)).replace(day=1)
        buckets[m.strftime("%b %Y")] = 0.0

    for e in engs:
        try:
            d = date.fromisoformat(e.renewal_date)
            key = d.strftime("%b %Y")
            if key in buckets:
                buckets[key] += float(e.value or 0)
        except (ValueError, TypeError):
            pass

    return [{"month": k, "value": v} for k, v in buckets.items()]
