from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.deps import get_current_user_email
from app.schemas.engagement import PipelineCard
from app.services import pipeline_service

router = APIRouter(prefix="/pipeline", tags=["Pipeline"])


@router.get("/board", response_model=list[PipelineCard])
async def get_board(
    db: AsyncSession = Depends(get_db),
    _: str = Depends(get_current_user_email),
):
    engagements = await pipeline_service.get_board(db)
    return [PipelineCard.from_engagement(e) for e in engagements]
