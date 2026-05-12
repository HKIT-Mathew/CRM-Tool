from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.contact import Contact
from app.models.engagement import Engagement
from app.models.lead import Lead
from app.models.organization import Organization


async def global_search(db: AsyncSession, q: str, limit: int = 5) -> dict:
    """
    Searches across all major entities simultaneously.
    Uses LIKE/ILIKE for partial matching.
    Returns at most `limit` results per entity type.
    """
    if not q or len(q.strip()) < 2:
        return {"orgs": [], "contacts": [], "leads": [], "engagements": []}

    pattern = f"%{q.strip()}%"

    orgs_r = await db.execute(
        select(Organization).where(Organization.name.ilike(pattern)).limit(limit)
    )
    contacts_r = await db.execute(
        select(Contact)
        .where(or_(Contact.name.ilike(pattern), Contact.email.ilike(pattern)))
        .limit(limit)
    )
    leads_r = await db.execute(
        select(Lead)
        .where(or_(Lead.name.ilike(pattern), Lead.company.ilike(pattern), Lead.email.ilike(pattern)))
        .where(Lead.status != "converted")
        .limit(limit)
    )
    engagements_r = await db.execute(
        select(Engagement).where(Engagement.title.ilike(pattern)).limit(limit)
    )

    def org_shape(o: Organization):
        return {"id": o.id, "name": o.name, "sub": o.industry or ""}

    def contact_shape(c: Contact):
        return {"id": c.id, "name": c.name, "sub": c.email or c.role or ""}

    def lead_shape(l: Lead):
        return {"id": l.id, "name": l.name, "sub": l.company or l.source or ""}

    def eng_shape(e: Engagement):
        return {"id": e.id, "name": e.title, "sub": e.status}

    return {
        "orgs":        [org_shape(o) for o in orgs_r.scalars().all()],
        "contacts":    [contact_shape(c) for c in contacts_r.scalars().all()],
        "leads":       [lead_shape(l) for l in leads_r.scalars().all()],
        "engagements": [eng_shape(e) for e in engagements_r.scalars().all()],
    }
