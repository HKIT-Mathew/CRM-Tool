from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.deps import get_current_user_email
from app.schemas.organization import OrganizationCreate, OrganizationOut, OrganizationUpdate
from app.services import org_service, timeline_service

router = APIRouter(prefix="/organizations", tags=["Organizations"])


@router.post("", response_model=OrganizationOut, status_code=status.HTTP_201_CREATED)
async def create(
    data: OrganizationCreate,
    db: AsyncSession = Depends(get_db),
    _: str = Depends(get_current_user_email),
):
    return await org_service.create_org(db, data)


@router.get("", response_model=list[OrganizationOut])
async def list_all(
    db: AsyncSession = Depends(get_db),
    _: str = Depends(get_current_user_email),
):
    return await org_service.list_orgs(db)


@router.get("/{org_id}", response_model=OrganizationOut)
async def get_one(
    org_id: str,
    db: AsyncSession = Depends(get_db),
    _: str = Depends(get_current_user_email),
):
    org = await org_service.get_org(db, org_id)
    if not org:
        raise HTTPException(status_code=404, detail="Organization not found")
    return org


@router.patch("/{org_id}", response_model=OrganizationOut)
async def update(
    org_id: str,
    data: OrganizationUpdate,
    db: AsyncSession = Depends(get_db),
    _: str = Depends(get_current_user_email),
):
    org = await org_service.get_org(db, org_id)
    if not org:
        raise HTTPException(status_code=404, detail="Organization not found")
    return await org_service.update_org(db, org, data)


@router.delete("/{org_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete(
    org_id: str,
    db: AsyncSession = Depends(get_db),
    _: str = Depends(get_current_user_email),
):
    org = await org_service.get_org(db, org_id)
    if not org:
        raise HTTPException(status_code=404, detail="Organization not found")
    await org_service.delete_org(db, org)


@router.get("/{org_id}/timeline")
async def org_timeline(
    org_id: str,
    db: AsyncSession = Depends(get_db),
    _: str = Depends(get_current_user_email),
):
    org = await org_service.get_org(db, org_id)
    if not org:
        raise HTTPException(status_code=404, detail="Organization not found")
    return await timeline_service.get_org_timeline(db, org_id)


@router.get("/{org_id}/stats")
async def org_stats(
    org_id: str,
    db: AsyncSession = Depends(get_db),
    _: str = Depends(get_current_user_email),
):
    org = await org_service.get_org(db, org_id)
    if not org:
        raise HTTPException(status_code=404, detail="Organization not found")
    return await timeline_service.get_org_stats(db, org_id)
