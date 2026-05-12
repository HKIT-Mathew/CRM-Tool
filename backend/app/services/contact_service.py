from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.contact import Contact
from app.schemas.contact import ContactCreate, ContactUpdate


async def create_contact(db: AsyncSession, data: ContactCreate) -> Contact:
    contact = Contact(**data.model_dump())
    db.add(contact)
    await db.commit()
    await db.refresh(contact)
    return contact


async def list_contacts(db: AsyncSession, org_id: str | None = None) -> list[Contact]:
    query = select(Contact).order_by(Contact.name)
    if org_id:
        query = query.where(Contact.organization_id == org_id)
    result = await db.execute(query)
    return list(result.scalars().all())


async def get_contact(db: AsyncSession, contact_id: str) -> Contact | None:
    result = await db.execute(select(Contact).where(Contact.id == contact_id))
    return result.scalar_one_or_none()


async def update_contact(db: AsyncSession, contact: Contact, data: ContactUpdate) -> Contact:
    for field, value in data.model_dump(exclude_none=True).items():
        setattr(contact, field, value)
    await db.commit()
    await db.refresh(contact)
    return contact


async def delete_contact(db: AsyncSession, contact: Contact) -> None:
    await db.delete(contact)
    await db.commit()
