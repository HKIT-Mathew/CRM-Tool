"""
Canvas View — lets users customize field layout for Organization and Contact detail pages.
"""
from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.deps import get_current_user_email
from app.models.canvas import CanvasLayout

router = APIRouter(prefix="/canvas", tags=["Canvas"])

# Default field definitions per entity — shown when no custom layout exists yet
DEFAULTS = {
    "organization": [
        {"field": "name",         "label": "Name",         "visible": True,  "order": 0, "group": "Basic Info"},
        {"field": "industry",     "label": "Industry",     "visible": True,  "order": 1, "group": "Basic Info"},
        {"field": "phone",        "label": "Phone",        "visible": True,  "order": 2, "group": "Basic Info"},
        {"field": "website",      "label": "Website",      "visible": True,  "order": 3, "group": "Basic Info"},
        {"field": "address",      "label": "Address",      "visible": True,  "order": 4, "group": "Basic Info"},
        {"field": "notes",        "label": "Notes",        "visible": True,  "order": 5, "group": "Other"},
        {"field": "custom_values","label": "Custom Fields","visible": True,  "order": 6, "group": "Other"},
    ],
    "contact": [
        {"field": "name",         "label": "Full Name",    "visible": True,  "order": 0, "group": "Basic Info"},
        {"field": "role",         "label": "Role",         "visible": True,  "order": 1, "group": "Basic Info"},
        {"field": "email",        "label": "Email",        "visible": True,  "order": 2, "group": "Contact"},
        {"field": "phone",        "label": "Phone",        "visible": True,  "order": 3, "group": "Contact"},
        {"field": "follow_up_date","label": "Follow-up",  "visible": True,  "order": 4, "group": "Actions"},
        {"field": "notes",        "label": "Notes",        "visible": True,  "order": 5, "group": "Other"},
        {"field": "custom_values","label": "Custom Fields","visible": True,  "order": 6, "group": "Other"},
    ],
}


class LayoutSave(BaseModel):
    layout: list[dict]


@router.get("/{entity}")
async def get_layout(entity: str, db: AsyncSession = Depends(get_db), _: str = Depends(get_current_user_email)):
    result = await db.execute(select(CanvasLayout).where(CanvasLayout.entity == entity))
    canvas = result.scalar_one_or_none()
    return {"entity": entity, "layout": canvas.layout if canvas else DEFAULTS.get(entity, [])}


@router.put("/{entity}")
async def save_layout(entity: str, data: LayoutSave, db: AsyncSession = Depends(get_db), _: str = Depends(get_current_user_email)):
    result = await db.execute(select(CanvasLayout).where(CanvasLayout.entity == entity))
    canvas = result.scalar_one_or_none()
    if canvas:
        canvas.layout = data.layout
    else:
        canvas = CanvasLayout(entity=entity, layout=data.layout)
        db.add(canvas)
    await db.commit()
    return {"entity": entity, "layout": data.layout}


@router.delete("/{entity}")
async def reset_layout(entity: str, db: AsyncSession = Depends(get_db), _: str = Depends(get_current_user_email)):
    """Reset to default layout."""
    result = await db.execute(select(CanvasLayout).where(CanvasLayout.entity == entity))
    canvas = result.scalar_one_or_none()
    if canvas:
        await db.delete(canvas)
        await db.commit()
    return {"entity": entity, "layout": DEFAULTS.get(entity, [])}
