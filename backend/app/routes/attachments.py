"""
File attachment upload/download/delete for contacts, organizations, and engagements.
Files stored in uploads/{entity_type}/{entity_id}/ on the server filesystem.
"""
import mimetypes
import os
import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from fastapi.responses import FileResponse
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.deps import get_current_user_email
from app.models.attachment import Attachment

UPLOAD_ROOT = Path(__file__).parent.parent.parent / "uploads"
UPLOAD_ROOT.mkdir(exist_ok=True)

MAX_FILE_SIZE = 20 * 1024 * 1024  # 20 MB

router = APIRouter(prefix="/attachments", tags=["Attachments"])


class AttachmentOut(BaseModel):
    id: str
    entity_type: str
    entity_id: str
    original_filename: str
    mime_type: str | None
    size_bytes: int | None
    uploaded_by: str | None
    created_at: str

    model_config = {"from_attributes": True}

    @classmethod
    def from_model(cls, a: Attachment) -> "AttachmentOut":
        return cls(
            id=a.id, entity_type=a.entity_type, entity_id=a.entity_id,
            original_filename=a.original_filename, mime_type=a.mime_type,
            size_bytes=a.size_bytes, uploaded_by=a.uploaded_by,
            created_at=a.created_at.isoformat(),
        )


@router.get("/{entity_type}/{entity_id}", response_model=list[AttachmentOut])
async def list_attachments(
    entity_type: str, entity_id: str,
    db: AsyncSession = Depends(get_db),
    _: str = Depends(get_current_user_email),
):
    result = await db.execute(
        select(Attachment)
        .where(Attachment.entity_type == entity_type, Attachment.entity_id == entity_id)
        .order_by(Attachment.created_at.desc())
    )
    return [AttachmentOut.from_model(a) for a in result.scalars().all()]


@router.post("/{entity_type}/{entity_id}", response_model=AttachmentOut, status_code=status.HTTP_201_CREATED)
async def upload(
    entity_type: str, entity_id: str,
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    current_user: str = Depends(get_current_user_email),
):
    content = await file.read()
    if len(content) > MAX_FILE_SIZE:
        raise HTTPException(status_code=413, detail="File too large (max 20 MB)")

    ext = Path(file.filename or "file").suffix
    stored_name = f"{uuid.uuid4()}{ext}"
    dest_dir = UPLOAD_ROOT / entity_type / entity_id
    dest_dir.mkdir(parents=True, exist_ok=True)
    (dest_dir / stored_name).write_bytes(content)

    mime = file.content_type or mimetypes.guess_type(file.filename or "")[0]
    att = Attachment(
        entity_type=entity_type, entity_id=entity_id,
        original_filename=file.filename or stored_name,
        stored_filename=stored_name,
        mime_type=mime,
        size_bytes=len(content),
        uploaded_by=current_user,
    )
    db.add(att)
    await db.commit()
    await db.refresh(att)
    return AttachmentOut.from_model(att)


@router.get("/download/{attachment_id}")
async def download(
    attachment_id: str,
    db: AsyncSession = Depends(get_db),
    _: str = Depends(get_current_user_email),
):
    result = await db.execute(select(Attachment).where(Attachment.id == attachment_id))
    att = result.scalar_one_or_none()
    if not att:
        raise HTTPException(status_code=404, detail="Attachment not found")

    path = UPLOAD_ROOT / att.entity_type / att.entity_id / att.stored_filename
    if not path.exists():
        raise HTTPException(status_code=404, detail="File not found on disk")

    return FileResponse(path=str(path), filename=att.original_filename, media_type=att.mime_type or "application/octet-stream")


@router.delete("/{attachment_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete(
    attachment_id: str,
    db: AsyncSession = Depends(get_db),
    _: str = Depends(get_current_user_email),
):
    result = await db.execute(select(Attachment).where(Attachment.id == attachment_id))
    att = result.scalar_one_or_none()
    if not att:
        raise HTTPException(status_code=404, detail="Attachment not found")

    path = UPLOAD_ROOT / att.entity_type / att.entity_id / att.stored_filename
    if path.exists():
        os.remove(path)

    await db.delete(att)
    await db.commit()
