from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.database import Base, engine
from app.models import Activity, Attachment, Cadence, CadenceEnrollment, CadenceStep, CanvasLayout, Contact, CustomModule, CustomModuleRecord, EmailTemplate, Engagement, Lead, Organization, Task, User, WorkflowRule  # noqa: F401
from app.routes import attachments, auth, canvas, communications, contacts, custom_modules, dashboard, engagements, leads, organizations, pipeline, reports, search, tasks, workflows


@asynccontextmanager
async def lifespan(app: FastAPI):
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield


app = FastAPI(title="CRM API", description="IT Consulting CRM backend", version="0.1.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(search.router)
app.include_router(dashboard.router)
app.include_router(communications.router)
app.include_router(attachments.router)
app.include_router(canvas.router)
app.include_router(custom_modules.router)
app.include_router(reports.router)
app.include_router(tasks.router)
app.include_router(workflows.router)
app.include_router(leads.router)
app.include_router(pipeline.router)
app.include_router(organizations.router)
app.include_router(contacts.router)
app.include_router(engagements.router)


@app.get("/health")
async def health():
    return {"status": "ok"}
