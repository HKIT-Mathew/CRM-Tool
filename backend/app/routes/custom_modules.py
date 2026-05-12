import re

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import joinedload

from app.core.database import get_db
from app.core.deps import get_current_user_email
from app.models.custom_module import CustomModule, CustomModuleRecord

router = APIRouter(tags=["Custom Modules"])


def slugify(name: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")


# ── Module definitions ───────────────────────────────────────────────────────

class ModuleCreate(BaseModel):
    name: str
    icon: str = "📦"
    description: str | None = None
    fields: list[dict] = []


class ModuleOut(BaseModel):
    id: str
    name: str
    slug: str
    icon: str
    description: str | None
    fields: list[dict]

    model_config = {"from_attributes": True}


@router.get("/custom-modules", response_model=list[ModuleOut])
async def list_modules(db: AsyncSession = Depends(get_db), _: str = Depends(get_current_user_email)):
    result = await db.execute(select(CustomModule).order_by(CustomModule.name))
    return result.scalars().all()


@router.post("/custom-modules", response_model=ModuleOut, status_code=status.HTTP_201_CREATED)
async def create_module(data: ModuleCreate, db: AsyncSession = Depends(get_db), _: str = Depends(get_current_user_email)):
    slug = slugify(data.name)
    module = CustomModule(name=data.name, slug=slug, icon=data.icon, description=data.description, fields=data.fields)
    db.add(module)
    await db.commit()
    await db.refresh(module)
    return module


@router.patch("/custom-modules/{module_id}", response_model=ModuleOut)
async def update_module(module_id: str, data: ModuleCreate, db: AsyncSession = Depends(get_db), _: str = Depends(get_current_user_email)):
    result = await db.execute(select(CustomModule).where(CustomModule.id == module_id))
    module = result.scalar_one_or_none()
    if not module:
        raise HTTPException(status_code=404, detail="Module not found")
    module.name = data.name
    module.icon = data.icon
    module.description = data.description
    module.fields = data.fields
    await db.commit()
    await db.refresh(module)
    return module


@router.delete("/custom-modules/{module_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_module(module_id: str, db: AsyncSession = Depends(get_db), _: str = Depends(get_current_user_email)):
    result = await db.execute(select(CustomModule).where(CustomModule.id == module_id))
    module = result.scalar_one_or_none()
    if not module:
        raise HTTPException(status_code=404, detail="Module not found")
    await db.delete(module)
    await db.commit()


# ── Records ───────────────────────────────────────────────────────────────────

class RecordCreate(BaseModel):
    title: str
    data: dict = {}
    organization_id: str | None = None
    contact_id: str | None = None


class RecordOut(BaseModel):
    id: str
    module_id: str
    title: str
    data: dict
    organization_id: str | None
    contact_id: str | None
    created_at: str

    model_config = {"from_attributes": True}

    @classmethod
    def from_record(cls, r: CustomModuleRecord) -> "RecordOut":
        return cls(
            id=r.id, module_id=r.module_id, title=r.title, data=r.data,
            organization_id=r.organization_id, contact_id=r.contact_id,
            created_at=r.created_at.isoformat(),
        )


@router.get("/custom-modules/{module_id}/records", response_model=list[RecordOut])
async def list_records(
    module_id: str,
    org_id: str | None = Query(None),
    db: AsyncSession = Depends(get_db),
    _: str = Depends(get_current_user_email),
):
    query = select(CustomModuleRecord).where(CustomModuleRecord.module_id == module_id).order_by(CustomModuleRecord.created_at.desc())
    if org_id:
        query = query.where(CustomModuleRecord.organization_id == org_id)
    result = await db.execute(query)
    return [RecordOut.from_record(r) for r in result.scalars().all()]


@router.post("/custom-modules/{module_id}/records", response_model=RecordOut, status_code=status.HTTP_201_CREATED)
async def create_record(module_id: str, data: RecordCreate, db: AsyncSession = Depends(get_db), _: str = Depends(get_current_user_email)):
    record = CustomModuleRecord(
        module_id=module_id, title=data.title, data=data.data,
        organization_id=data.organization_id, contact_id=data.contact_id,
    )
    db.add(record)
    await db.commit()
    await db.refresh(record)
    return RecordOut.from_record(record)


@router.patch("/custom-modules/{module_id}/records/{record_id}", response_model=RecordOut)
async def update_record(module_id: str, record_id: str, data: RecordCreate, db: AsyncSession = Depends(get_db), _: str = Depends(get_current_user_email)):
    result = await db.execute(select(CustomModuleRecord).where(CustomModuleRecord.id == record_id, CustomModuleRecord.module_id == module_id))
    record = result.scalar_one_or_none()
    if not record:
        raise HTTPException(status_code=404, detail="Record not found")
    record.title = data.title
    record.data = data.data
    record.organization_id = data.organization_id
    record.contact_id = data.contact_id
    await db.commit()
    await db.refresh(record)
    return RecordOut.from_record(record)


@router.delete("/custom-modules/{module_id}/records/{record_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_record(module_id: str, record_id: str, db: AsyncSession = Depends(get_db), _: str = Depends(get_current_user_email)):
    result = await db.execute(select(CustomModuleRecord).where(CustomModuleRecord.id == record_id))
    record = result.scalar_one_or_none()
    if not record:
        raise HTTPException(status_code=404, detail="Record not found")
    await db.delete(record)
    await db.commit()
