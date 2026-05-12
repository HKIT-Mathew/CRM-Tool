from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.deps import get_current_user_email
from app.services import workflow_service
from app.schemas.lead import (
    LeadConvertRequest,
    LeadConvertResult,
    LeadCreate,
    LeadOut,
    LeadUpdate,
)
from app.services import lead_service

router = APIRouter(prefix="/leads", tags=["Leads"])


@router.post("", response_model=LeadOut, status_code=status.HTTP_201_CREATED)
async def create(
    data: LeadCreate,
    db: AsyncSession = Depends(get_db),
    _: str = Depends(get_current_user_email),
):
    return await lead_service.create_lead(db, data)


@router.get("", response_model=list[LeadOut])
async def list_all(
    status_filter: str | None = Query(None, alias="status", description="Filter by status: new, contacted, qualified, converted, lost"),
    db: AsyncSession = Depends(get_db),
    _: str = Depends(get_current_user_email),
):
    return await lead_service.list_leads(db, status_filter)


@router.get("/{lead_id}", response_model=LeadOut)
async def get_one(
    lead_id: str,
    db: AsyncSession = Depends(get_db),
    _: str = Depends(get_current_user_email),
):
    lead = await lead_service.get_lead(db, lead_id)
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    return lead


@router.patch("/{lead_id}", response_model=LeadOut)
async def update(
    lead_id: str,
    data: LeadUpdate,
    background: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
    _: str = Depends(get_current_user_email),
):
    lead = await lead_service.get_lead(db, lead_id)
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    old_status = lead.status
    updated = await lead_service.update_lead(db, lead, data)
    if data.status and data.status != old_status:
        background.add_task(
            workflow_service.evaluate_rules, db,
            "lead", "status", data.status, lead_id, None, None,
        )
    return updated


@router.delete("/{lead_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete(
    lead_id: str,
    db: AsyncSession = Depends(get_db),
    _: str = Depends(get_current_user_email),
):
    lead = await lead_service.get_lead(db, lead_id)
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    await lead_service.delete_lead(db, lead)


@router.post("/{lead_id}/convert", response_model=LeadConvertResult)
async def convert(
    lead_id: str,
    data: LeadConvertRequest,
    db: AsyncSession = Depends(get_db),
    _: str = Depends(get_current_user_email),
):
    lead = await lead_service.get_lead(db, lead_id)
    if not lead:
        raise HTTPException(status_code=404, detail="Lead not found")
    if lead.status == "converted":
        raise HTTPException(status_code=400, detail="Lead already converted")
    return await lead_service.convert_lead(db, lead, data)
