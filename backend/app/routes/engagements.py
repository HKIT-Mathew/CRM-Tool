from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.deps import get_current_user_email
from app.services.automation_service import trigger_on_status_change
from app.services import workflow_service
from app.schemas.engagement import (
    ActivityCreate,
    ActivityOut,
    EngagementCreate,
    EngagementOut,
    EngagementUpdate,
)
from app.services import engagement_service

router = APIRouter(prefix="/engagements", tags=["Engagements"])


@router.post("", response_model=EngagementOut, status_code=status.HTTP_201_CREATED)
async def create(
    data: EngagementCreate,
    db: AsyncSession = Depends(get_db),
    _: str = Depends(get_current_user_email),
):
    return await engagement_service.create_engagement(db, data)


@router.get("", response_model=list[EngagementOut])
async def list_all(
    org_id: str | None = Query(None),
    db: AsyncSession = Depends(get_db),
    _: str = Depends(get_current_user_email),
):
    return await engagement_service.list_engagements(db, org_id)


@router.get("/{eng_id}", response_model=EngagementOut)
async def get_one(
    eng_id: str,
    db: AsyncSession = Depends(get_db),
    _: str = Depends(get_current_user_email),
):
    eng = await engagement_service.get_engagement(db, eng_id)
    if not eng:
        raise HTTPException(status_code=404, detail="Engagement not found")
    return eng


@router.patch("/{eng_id}", response_model=EngagementOut)
async def update(
    eng_id: str,
    data: EngagementUpdate,
    background: BackgroundTasks,
    db: AsyncSession = Depends(get_db),
    current_user: str = Depends(get_current_user_email),
):
    eng = await engagement_service.get_engagement(db, eng_id)
    if not eng:
        raise HTTPException(status_code=404, detail="Engagement not found")

    old_status = eng.status
    updated = await engagement_service.update_engagement(db, eng, data)

    if data.status and data.status != old_status:
        background.add_task(trigger_on_status_change, updated, data.status, current_user)
        # Evaluate workflow rules for status change
        background.add_task(
            workflow_service.evaluate_rules, db,
            "engagement", "status", data.status, eng_id, eng_id, None,
        )

    return updated


@router.delete("/{eng_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete(
    eng_id: str,
    db: AsyncSession = Depends(get_db),
    _: str = Depends(get_current_user_email),
):
    eng = await engagement_service.get_engagement(db, eng_id)
    if not eng:
        raise HTTPException(status_code=404, detail="Engagement not found")
    await engagement_service.delete_engagement(db, eng)


@router.post("/{eng_id}/activities", response_model=ActivityOut, status_code=status.HTTP_201_CREATED)
async def add_activity(
    eng_id: str,
    data: ActivityCreate,
    db: AsyncSession = Depends(get_db),
    _: str = Depends(get_current_user_email),
):
    eng = await engagement_service.get_engagement(db, eng_id)
    if not eng:
        raise HTTPException(status_code=404, detail="Engagement not found")
    return await engagement_service.add_activity(db, eng_id, data)


@router.get("/{eng_id}/activities", response_model=list[ActivityOut])
async def list_activities(
    eng_id: str,
    db: AsyncSession = Depends(get_db),
    _: str = Depends(get_current_user_email),
):
    return await engagement_service.list_activities(db, eng_id)
