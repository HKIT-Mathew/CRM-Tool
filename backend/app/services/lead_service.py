from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.contact import Contact
from app.models.engagement import Engagement
from app.models.lead import Lead
from app.models.organization import Organization
from app.schemas.lead import LeadConvertRequest, LeadConvertResult, LeadCreate, LeadUpdate


async def create_lead(db: AsyncSession, data: LeadCreate) -> Lead:
    lead = Lead(**data.model_dump())
    db.add(lead)
    await db.commit()
    await db.refresh(lead)
    return lead


async def list_leads(db: AsyncSession, status: str | None = None) -> list[Lead]:
    query = select(Lead).order_by(Lead.created_at.desc())
    if status:
        query = query.where(Lead.status == status)
    result = await db.execute(query)
    return list(result.scalars().all())


async def get_lead(db: AsyncSession, lead_id: str) -> Lead | None:
    result = await db.execute(select(Lead).where(Lead.id == lead_id))
    return result.scalar_one_or_none()


async def update_lead(db: AsyncSession, lead: Lead, data: LeadUpdate) -> Lead:
    for field, value in data.model_dump(exclude_none=True).items():
        setattr(lead, field, value)
    await db.commit()
    await db.refresh(lead)
    return lead


async def delete_lead(db: AsyncSession, lead: Lead) -> None:
    await db.delete(lead)
    await db.commit()


async def convert_lead(
    db: AsyncSession, lead: Lead, data: LeadConvertRequest
) -> LeadConvertResult:
    """
    The core Zoho-like workflow:
    One action turns a Lead into a Contact + Organization + Engagement.

    This runs inside a single transaction so all three records are created
    atomically — if any step fails, nothing is saved.
    """
    # 1. Create the Organization from the lead's company info
    org = Organization(
        name=data.org_name,
        custom_values={},
    )
    db.add(org)
    await db.flush()  # flush to get org.id without committing yet

    # 2. Create the Contact from the lead's personal info
    contact = Contact(
        organization_id=org.id,
        name=lead.name,
        email=lead.email,
        phone=lead.phone,
        role=data.contact_role,
        custom_values={},
    )
    db.add(contact)
    await db.flush()

    # 3. Create an initial Engagement linking back to the org
    engagement = Engagement(
        organization_id=org.id,
        title=data.engagement_title,
        status="prospect",
        value=data.engagement_value,
        custom_values={"converted_from_lead": lead.id},
    )
    db.add(engagement)
    await db.flush()

    # 4. Mark the lead as converted and store references
    lead.status = "converted"
    lead.converted_org_id = org.id
    lead.converted_contact_id = contact.id
    lead.converted_engagement_id = engagement.id

    await db.commit()

    return LeadConvertResult(
        org_id=org.id,
        contact_id=contact.id,
        engagement_id=engagement.id,
    )
