from datetime import datetime

from pydantic import BaseModel


class ContactCreate(BaseModel):
    organization_id: str
    name: str
    email: str | None = None
    phone: str | None = None
    role: str | None = None
    follow_up_date: str | None = None
    notes: str | None = None
    assigned_to: str | None = None
    custom_values: dict = {}


class ContactUpdate(BaseModel):
    name: str | None = None
    email: str | None = None
    phone: str | None = None
    role: str | None = None
    follow_up_date: str | None = None
    notes: str | None = None
    assigned_to: str | None = None
    custom_values: dict | None = None


class ContactOut(BaseModel):
    id: str
    organization_id: str
    name: str
    email: str | None
    phone: str | None
    role: str | None
    follow_up_date: str | None
    notes: str | None
    assigned_to: str | None
    last_contacted_at: str | None
    custom_values: dict
    created_at: datetime

    model_config = {"from_attributes": True}
