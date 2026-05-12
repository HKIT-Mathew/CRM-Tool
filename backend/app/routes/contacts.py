from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.deps import get_current_user_email
from app.schemas.contact import ContactCreate, ContactOut, ContactUpdate
from app.services import contact_service, timeline_service

router = APIRouter(prefix="/contacts", tags=["Contacts"])


@router.post("", response_model=ContactOut, status_code=status.HTTP_201_CREATED)
async def create(
    data: ContactCreate,
    db: AsyncSession = Depends(get_db),
    _: str = Depends(get_current_user_email),
):
    return await contact_service.create_contact(db, data)


@router.get("", response_model=list[ContactOut])
async def list_all(
    org_id: str | None = Query(None, description="Filter by organization"),
    db: AsyncSession = Depends(get_db),
    _: str = Depends(get_current_user_email),
):
    return await contact_service.list_contacts(db, org_id)


@router.get("/{contact_id}", response_model=ContactOut)
async def get_one(
    contact_id: str,
    db: AsyncSession = Depends(get_db),
    _: str = Depends(get_current_user_email),
):
    contact = await contact_service.get_contact(db, contact_id)
    if not contact:
        raise HTTPException(status_code=404, detail="Contact not found")
    return contact


@router.patch("/{contact_id}", response_model=ContactOut)
async def update(
    contact_id: str,
    data: ContactUpdate,
    db: AsyncSession = Depends(get_db),
    _: str = Depends(get_current_user_email),
):
    contact = await contact_service.get_contact(db, contact_id)
    if not contact:
        raise HTTPException(status_code=404, detail="Contact not found")
    return await contact_service.update_contact(db, contact, data)


@router.delete("/{contact_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete(
    contact_id: str,
    db: AsyncSession = Depends(get_db),
    _: str = Depends(get_current_user_email),
):
    contact = await contact_service.get_contact(db, contact_id)
    if not contact:
        raise HTTPException(status_code=404, detail="Contact not found")
    await contact_service.delete_contact(db, contact)


@router.get("/{contact_id}/timeline")
async def contact_timeline(
    contact_id: str,
    db: AsyncSession = Depends(get_db),
    _: str = Depends(get_current_user_email),
):
    contact = await contact_service.get_contact(db, contact_id)
    if not contact:
        raise HTTPException(status_code=404, detail="Contact not found")
    return await timeline_service.get_contact_timeline(db, contact_id)
