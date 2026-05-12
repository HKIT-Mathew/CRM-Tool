from datetime import datetime

from pydantic import BaseModel


class OrganizationCreate(BaseModel):
    name: str
    industry: str | None = None
    website: str | None = None
    phone: str | None = None
    address: str | None = None
    notes: str | None = None
    custom_values: dict = {}


class OrganizationUpdate(BaseModel):
    name: str | None = None
    industry: str | None = None
    website: str | None = None
    phone: str | None = None
    address: str | None = None
    notes: str | None = None
    custom_values: dict | None = None


class OrganizationOut(BaseModel):
    id: str
    name: str
    industry: str | None
    website: str | None
    phone: str | None
    address: str | None
    notes: str | None
    custom_values: dict
    created_at: datetime

    model_config = {"from_attributes": True}
