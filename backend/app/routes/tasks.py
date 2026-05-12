from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.deps import get_current_user_email
from app.schemas.task import TaskCreate, TaskOut, TaskUpdate
from app.services import task_service

router = APIRouter(prefix="/tasks", tags=["Tasks"])


@router.post("", response_model=TaskOut, status_code=status.HTTP_201_CREATED)
async def create(data: TaskCreate, db: AsyncSession = Depends(get_db), _: str = Depends(get_current_user_email)):
    return await task_service.create_task(db, data)


@router.get("", response_model=list[TaskOut])
async def list_all(
    done: bool | None = Query(None),
    overdue_only: bool = Query(False),
    db: AsyncSession = Depends(get_db),
    _: str = Depends(get_current_user_email),
):
    return await task_service.list_tasks(db, done, overdue_only)


@router.get("/overdue-count")
async def get_overdue_count(db: AsyncSession = Depends(get_db), _: str = Depends(get_current_user_email)):
    count = await task_service.overdue_count(db)
    return {"count": count}


@router.patch("/{task_id}", response_model=TaskOut)
async def update(task_id: str, data: TaskUpdate, db: AsyncSession = Depends(get_db), _: str = Depends(get_current_user_email)):
    task = await task_service.get_task(db, task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return await task_service.update_task(db, task, data)


@router.delete("/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete(task_id: str, db: AsyncSession = Depends(get_db), _: str = Depends(get_current_user_email)):
    task = await task_service.get_task(db, task_id)
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    await task_service.delete_task(db, task)
