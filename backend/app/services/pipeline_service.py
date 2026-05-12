from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import joinedload

from app.models.engagement import Engagement

PIPELINE_STATUSES = ["prospect", "proposal_sent", "negotiation", "active", "completed", "lost"]


async def get_board(db: AsyncSession) -> list[Engagement]:
    """
    Returns all pipeline engagements with their organization pre-loaded.
    joinedload tells SQLAlchemy to fetch the related Organization in the
    same SQL query (a JOIN), not a separate query per engagement.
    """
    result = await db.execute(
        select(Engagement)
        .options(joinedload(Engagement.organization))
        .where(Engagement.status.in_(PIPELINE_STATUSES))
        .order_by(Engagement.value.desc().nullslast())
    )
    return list(result.scalars().unique().all())
