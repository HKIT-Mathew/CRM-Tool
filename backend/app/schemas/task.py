from datetime import datetime

from pydantic import BaseModel


class TaskCreate(BaseModel):
    title: str
    notes: str | None = None
    priority: str = "medium"
    due_date: str | None = None
    contact_id: str | None = None
    engagement_id: str | None = None


class TaskUpdate(BaseModel):
    title: str | None = None
    notes: str | None = None
    priority: str | None = None
    due_date: str | None = None
    done: bool | None = None
    contact_id: str | None = None
    engagement_id: str | None = None


class TaskOut(BaseModel):
    id: str
    title: str
    notes: str | None
    priority: str
    due_date: str | None
    done: bool
    contact_id: str | None
    engagement_id: str | None
    created_at: datetime

    model_config = {"from_attributes": True}
