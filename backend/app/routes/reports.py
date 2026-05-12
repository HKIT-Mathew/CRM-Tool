from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.deps import get_current_user_email
from app.services import reports_service

router = APIRouter(prefix="/reports", tags=["Reports"])


@router.get("/pipeline")
async def pipeline(db: AsyncSession = Depends(get_db), _: str = Depends(get_current_user_email)):
    return await reports_service.pipeline_by_stage(db)


@router.get("/leads-funnel")
async def leads_funnel(db: AsyncSession = Depends(get_db), _: str = Depends(get_current_user_email)):
    return await reports_service.leads_funnel(db)


@router.get("/activity-volume")
async def activity_volume(
    weeks: int = Query(8),
    db: AsyncSession = Depends(get_db),
    _: str = Depends(get_current_user_email),
):
    return await reports_service.activity_volume(db, weeks)


@router.get("/revenue-forecast")
async def revenue_forecast(
    months: int = Query(6),
    db: AsyncSession = Depends(get_db),
    _: str = Depends(get_current_user_email),
):
    return await reports_service.revenue_forecast(db, months)
