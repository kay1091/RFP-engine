import asyncio
import json
import uuid
from typing import Dict, Set
from contextlib import asynccontextmanager

import anthropic
from fastapi import FastAPI, UploadFile, File, WebSocket, WebSocketDisconnect, HTTPException, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from models.schemas import (
    RFPJob, RFPStatus, ProcessRFPRequest, AgentEvent,
    BoilerplateRequest, BoilerplateResponse, AgentType, AgentStatus
)
from services.storage import rfp_store
from agents.coordinator import run_pipeline
from datetime import datetime
import io

try:
    import PyPDF2
    HAS_PDF = True
except ImportError:
    HAS_PDF = False

try:
    import docx
    HAS_DOCX = True
except ImportError:
    HAS_DOCX = False


# WebSocket connection manager
class ConnectionManager:
    def __init__(self):
        self.connections: Dict[str, Set[WebSocket]] = {}

    async def connect(self, rfp_id: str, ws: WebSocket):
        await ws.accept()
        if rfp_id not in self.connections:
            self.connections[rfp_id] = set()
        self.connections[rfp_id].add(ws)

    def disconnect(self, rfp_id: str, ws: WebSocket):
        if rfp_id in self.connections:
            self.connections[rfp_id].discard(ws)

    async def broadcast(self, rfp_id: str, event: AgentEvent):
        if rfp_id not in self.connections:
            return
        dead = set()
        msg = json.dumps({
            "agent": event.agent.value,
            "status": event.status.value,
            "message": event.message,
            "timestamp": event.timestamp.isoformat(),
            "data": event.data
        })
        for ws in self.connections[rfp_id]:
            try:
                await ws.send_text(msg)
            except Exception:
                dead.add(ws)
        for ws in dead:
            self.connections[rfp_id].discard(ws)


manager = ConnectionManager()
anthropic_client = anthropic.Anthropic()


def extract_text(content: bytes, filename: str) -> str:
    fname = filename.lower()
    if fname.endswith(".pdf") and HAS_PDF:
        reader = PyPDF2.PdfReader(io.BytesIO(content))
        return "\n".join(p.extract_text() or "" for p in reader.pages)
    elif fname.endswith(".docx") and HAS_DOCX:
        doc = docx.Document(io.BytesIO(content))
        return "\n".join(p.text for p in doc.paragraphs)
    else:
        return content.decode("utf-8", errors="replace")


app = FastAPI(title="RFP Engine API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ─── RFP Management ───────────────────────────────────────────────────────────

@app.post("/api/rfp/upload")
async def upload_rfp(file: UploadFile = File(...)):
    content = await file.read()
    text = extract_text(content, file.filename or "rfp.txt")

    if len(text.strip()) < 50:
        raise HTTPException(400, "File appears to be empty or unreadable")

    job = RFPJob(
        filename=file.filename or "rfp.txt",
        content=text,
        status=RFPStatus.UPLOADED
    )
    rfp_store.create(job)

    return {"id": job.id, "filename": job.filename, "status": job.status, "char_count": len(text)}


@app.post("/api/rfp/{rfp_id}/process")
async def process_rfp(rfp_id: str, request: ProcessRFPRequest):
    job = rfp_store.get(rfp_id)
    if not job:
        raise HTTPException(404, "RFP not found")
    if job.status not in (RFPStatus.UPLOADED, RFPStatus.ERROR):
        raise HTTPException(400, f"RFP is already being processed (status: {job.status})")

    async def _broadcast(rid: str, event: AgentEvent):
        await manager.broadcast(rid, event)

    asyncio.create_task(run_pipeline(job, request, _broadcast))

    return {"id": rfp_id, "status": "processing_started"}


@app.get("/api/rfp/{rfp_id}")
async def get_rfp(rfp_id: str):
    job = rfp_store.get(rfp_id)
    if not job:
        raise HTTPException(404, "RFP not found")
    return job.model_dump()


@app.get("/api/rfp")
async def list_rfps():
    jobs = rfp_store.list_all()
    return [
        {
            "id": j.id,
            "filename": j.filename,
            "status": j.status,
            "created_at": j.created_at.isoformat(),
            "title": j.analysis.title if j.analysis else None,
            "client": j.analysis.client if j.analysis else None,
            "overall_score": j.score.overall_score if j.score else None,
            "win_probability": j.score.win_probability if j.score else None,
        }
        for j in sorted(jobs, key=lambda x: x.created_at, reverse=True)
    ]


@app.get("/api/rfp/{rfp_id}/events")
async def get_events(rfp_id: str):
    job = rfp_store.get(rfp_id)
    if not job:
        raise HTTPException(404, "RFP not found")
    return [e.model_dump() for e in job.events]


# ─── Boilerplate Generator ────────────────────────────────────────────────────

@app.post("/api/boilerplate", response_model=BoilerplateResponse)
async def generate_boilerplate(request: BoilerplateRequest):
    section_prompts = {
        "executive_summary": "Write a compelling 3-paragraph executive summary",
        "methodology": "Write a detailed methodology section covering approach, phases, and deliverables",
        "team": "Write a team qualifications section highlighting relevant expertise",
        "pricing": "Write a pricing approach section explaining our pricing philosophy and value",
        "timeline": "Write a project timeline section with phases and milestones",
        "past_performance": "Write a past performance section with relevant case studies",
        "risk_management": "Write a risk management section identifying and mitigating key risks",
    }

    instruction = section_prompts.get(request.section_type, f"Write a professional {request.section_type} section")

    response = anthropic_client.messages.create(
        model="claude-sonnet-4-6",
        max_tokens=1500,
        messages=[{
            "role": "user",
            "content": f"""{instruction} for an RFP response.

RFP Context: {request.rfp_context}
Our Company: {request.company_info}

Write professional, persuasive content (300-500 words). Use specific language, not generic platitudes.
Start directly with the content, no preamble."""
        }]
    )

    return BoilerplateResponse(
        content=response.content[0].text,
        section_type=request.section_type
    )


# ─── WebSocket ────────────────────────────────────────────────────────────────

@app.websocket("/ws/{rfp_id}")
async def websocket_endpoint(websocket: WebSocket, rfp_id: str):
    await manager.connect(rfp_id, websocket)
    job = rfp_store.get(rfp_id)
    if job:
        # Send existing events to newly connected client
        for event in job.events:
            await websocket.send_text(json.dumps({
                "agent": event.agent.value,
                "status": event.status.value,
                "message": event.message,
                "timestamp": event.timestamp.isoformat(),
                "data": event.data
            }))

    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(rfp_id, websocket)


@app.get("/api/health")
async def health():
    return {"status": "ok", "version": "1.0.0"}
