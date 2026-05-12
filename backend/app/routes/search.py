from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.deps import get_current_user_email
from app.services import search_service

router = APIRouter(prefix="/search", tags=["Search"])


@router.get("")
async def search(
    q: str = Query(..., min_length=2),
    db: AsyncSession = Depends(get_db),
    _: str = Depends(get_current_user_email),
):
    return await search_service.global_search(db, q)
