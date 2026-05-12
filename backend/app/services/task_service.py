from datetime import date

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.task import Task
from app.schemas.task import TaskCreate, TaskUpdate


async def create_task(db: AsyncSession, data: TaskCreate) -> Task:
    task = Task(**data.model_dump())
    db.add(task)
    await db.commit()
    await db.refresh(task)
    return task


async def list_tasks(
    db: AsyncSession,
    done: bool | None = None,
    overdue_only: bool = False,
) -> list[Task]:
    query = select(Task).order_by(Task.due_date.asc().nullslast(), Task.created_at.desc())
    if done is not None:
        query = query.where(Task.done == done)
    if overdue_only:
        today = date.today().isoformat()
        query = query.where(Task.due_date.is_not(None)).where(Task.due_date < today).where(Task.done == False)  # noqa: E712
    result = await db.execute(query)
    return list(result.scalars().all())


async def get_task(db: AsyncSession, task_id: str) -> Task | None:
    result = await db.execute(select(Task).where(Task.id == task_id))
    return result.scalar_one_or_none()


async def update_task(db: AsyncSession, task: Task, data: TaskUpdate) -> Task:
    for field, value in data.model_dump(exclude_none=True).items():
        setattr(task, field, value)
    await db.commit()
    await db.refresh(task)
    return task


async def delete_task(db: AsyncSession, task: Task) -> None:
    await db.delete(task)
    await db.commit()


async def overdue_count(db: AsyncSession) -> int:
    today = date.today().isoformat()
    result = await db.execute(
        select(Task)
        .where(Task.done == False)  # noqa: E712
        .where(Task.due_date.is_not(None))
        .where(Task.due_date < today)
    )
    return len(result.scalars().all())
