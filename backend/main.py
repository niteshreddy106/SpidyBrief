from __future__ import annotations

import uuid
from datetime import datetime, timedelta, timezone
from typing import List, Optional

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
import io

from graph_engine import build_dependency_graph, calculate_ripple_bfs
from models import (
    AnalyzeRequest,
    AuditLogEntry,
    AuditNoteRequest,
    BriefRecord,
    DNAVersionEntry,
    RequirementCreateRequest,
    RequirementItem,
    RequirementUpdateRequest,
    RippleResult,
    SelectOptionRequest,
    utc_now_iso,
)
from parser import SAMPLE_BRIEFS, analyze_brief, build_project_blueprint, verify_verbatim_quote
from pdf_export import generate_spec_pdf
from storage import store

app = FastAPI(
    title="SpidyBrief API",
    description="AI-powered project brief review & requirement governance engine — Code of Duty / Team WebWeavers",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _new_id(prefix: str) -> str:
    return f"{prefix}-{uuid.uuid4().hex[:8].upper()}"


def _log_audit(
    brief_id: str,
    event_type: str,
    message: str,
    actor: str = "SpidyBrief AI Engine",
    req_id: Optional[str] = None,
    severity: str = "info",
    metadata: Optional[dict] = None,
) -> AuditLogEntry:
    entry = AuditLogEntry(
        id=_new_id("AUD"),
        brief_id=brief_id,
        actor=actor,
        event_type=event_type,
        req_id=req_id,
        severity=severity,  # type: ignore[arg-type]
        message=message,
        metadata=metadata or {},
    )
    store.append_audit(entry.model_dump())
    return entry


def _record_dna(
    brief_id: str,
    req: RequirementItem,
    change_type: str,
    summary: str,
    actor: str = "SpidyBrief AI Engine",
    previous_status: Optional[str] = None,
    selected_option: Optional[str] = None,
) -> DNAVersionEntry:
    entry = DNAVersionEntry(
        id=_new_id("DNA"),
        brief_id=brief_id,
        req_id=req.id,
        version=req.version,
        actor=actor,
        change_type=change_type,
        previous_status=previous_status,  # type: ignore[arg-type]
        new_status=req.status,
        summary=summary,
        quote=req.quote,
        selected_option=selected_option,
        snapshot={
            "title": req.title,
            "description": req.description,
            "status": req.status,
            "category": req.category,
            "expiry_hours": req.expiry_hours,
        },
    )
    store.append_dna(entry.model_dump())
    return entry


def _load_brief_or_404(brief_id: str) -> BriefRecord:
    raw = store.get_brief(brief_id)
    if not raw:
        raise HTTPException(status_code=404, detail=f"Brief {brief_id} not found")
    return BriefRecord(**raw)


def _save_and_rebuild_graph(brief: BriefRecord) -> BriefRecord:
    brief.graph = build_dependency_graph(brief.requirements)
    brief.clarification_questions = [
        q for r in brief.requirements if r.status == "MISSING/TBC" for q in r.client_questions
    ]
    brief.updated_at = utc_now_iso()
    store.save_brief(brief.model_dump())
    return brief


@app.get("/api/health")
async def health():
    return {
        "status": "running",
        "service": "SpidyBrief Governance Engine",
        "team": "Team WebWeavers (P. Nitesh Reddy & K. Lakshmi Pranitha)",
        "storage_mode": store.mode,
        "collections": ["briefs", "dna_versions", "audit_log"],
        "timestamp": utc_now_iso(),
    }


@app.get("/api/samples")
async def get_samples():
    return {"samples": SAMPLE_BRIEFS}


@app.get("/api/briefs")
async def list_briefs():
    return {"briefs": store.list_briefs()}


@app.get("/api/briefs/{brief_id}", response_model=BriefRecord)
async def get_brief(brief_id: str):
    return _load_brief_or_404(brief_id)


@app.post("/api/analyze", response_model=BriefRecord)
async def analyze(payload: AnalyzeRequest):
    requirements, omitted_areas, questions, engine_mode = await analyze_brief(
        payload.raw_text, default_expiry_hours=payload.default_expiry_hours
    )

    brief_id = _new_id("BRF")
    title = payload.title or f"Project Brief · {datetime.now().strftime('%b %d, %H:%M')}"
    brief = BriefRecord(
        id=brief_id,
        title=title,
        client_name=payload.client_name or "Client Lead",
        raw_text=payload.raw_text,
        requirements=requirements,
        omitted_areas=omitted_areas,
        clarification_questions=questions,
        blueprint=build_project_blueprint(payload.raw_text),
        engine_mode=engine_mode,
    )
    brief = _save_and_rebuild_graph(brief)

    # Record initial audit + Requirement DNA v1 for every item
    confirmed_count = sum(1 for r in requirements if r.status == "CONFIRMED")
    unclear_count = sum(1 for r in requirements if r.status == "UNCLEAR")
    missing_count = sum(1 for r in requirements if r.status == "MISSING/TBC")

    _log_audit(
        brief_id=brief_id,
        event_type="BRIEF_ANALYZED",
        actor="SpidyBrief AI Engine",
        severity="info",
        message=(
            f"Parsed raw brief into {len(requirements)} items: "
            f"{confirmed_count} CONFIRMED (quote-verified), {unclear_count} UNCLEAR, {missing_count} MISSING/TBC."
        ),
        metadata={"engine_mode": engine_mode, "omitted_areas": omitted_areas},
    )

    for req in requirements:
        _record_dna(
            brief_id=brief_id,
            req=req,
            change_type="CREATED_V1",
            actor="SpidyBrief AI Engine",
            summary=(
                "Quote verified verbatim inside raw client input."
                if req.quote_verified
                else f"Flagged as {req.status} — awaiting human/client confirmation."
            ),
        )
        if req.quote_verified:
            _log_audit(
                brief_id=brief_id,
                event_type="CITATION_VERIFIED",
                actor="Quote Verifier",
                req_id=req.id,
                severity="success",
                message=f"{req.id} citation strictly matched verbatim in original message.",
            )

    return brief


@app.patch("/api/briefs/{brief_id}/requirements/{req_id}", response_model=BriefRecord)
async def update_requirement(
    brief_id: str, req_id: str, payload: RequirementUpdateRequest
):
    brief = _load_brief_or_404(brief_id)
    target = next((r for r in brief.requirements if r.id == req_id), None)
    if not target:
        raise HTTPException(status_code=404, detail=f"Requirement {req_id} not found")

    prev_status = target.status
    changes: List[str] = []

    if payload.title is not None and payload.title != target.title:
        target.title = payload.title
        changes.append("title updated")
    if payload.description is not None and payload.description != target.description:
        target.description = payload.description
        changes.append("description edited")
    if payload.category is not None and payload.category != target.category:
        target.category = payload.category
        changes.append("category updated")
    if payload.quote is not None and payload.quote != target.quote:
        target.quote = payload.quote
        verified, qs, qe = verify_verbatim_quote(brief.raw_text, payload.quote)
        target.quote_verified = verified
        target.quote_start = qs
        target.quote_end = qe
        changes.append("quote re-verified" if verified else "quote mismatch flagged")
    if payload.status is not None and payload.status != target.status:
        target.status = payload.status
        changes.append(f"status {prev_status} → {payload.status}")
        if payload.status == "CONFIRMED":
            target.expiry_hours = None
            target.expires_at = None
    if payload.expiry_hours is not None:
        target.expiry_hours = payload.expiry_hours
        target.expires_at = (
            datetime.now(timezone.utc) + timedelta(hours=payload.expiry_hours)
        ).isoformat()
        changes.append(f"expiry clock set to {payload.expiry_hours}h")
    if payload.client_questions is not None:
        target.client_questions = payload.client_questions
        changes.append("client questions updated")

    target.version += 1
    target.updated_at = utc_now_iso()
    target.source = "human"

    summary = payload.reason or (", ".join(changes) if changes else "Manual human review update")
    brief = _save_and_rebuild_graph(brief)

    _record_dna(
        brief_id=brief_id,
        req=target,
        change_type="HUMAN_EDIT",
        actor=payload.actor,
        previous_status=prev_status,
        summary=summary,
    )
    _log_audit(
        brief_id=brief_id,
        event_type="REQUIREMENT_UPDATED",
        actor=payload.actor,
        req_id=target.id,
        severity="success" if target.status == "CONFIRMED" else "warning",
        message=f"{target.id} updated to v{target.version}: {summary}.",
    )
    return brief


@app.post(
    "/api/briefs/{brief_id}/requirements/{req_id}/select-option",
    response_model=BriefRecord,
)
async def select_intent_option(
    brief_id: str, req_id: str, payload: SelectOptionRequest
):
    brief = _load_brief_or_404(brief_id)
    target = next((r for r in brief.requirements if r.id == req_id), None)
    if not target:
        raise HTTPException(status_code=404, detail=f"Requirement {req_id} not found")

    opt = next((o for o in target.intent_options if o.id == payload.option_id), None)
    if not opt:
        raise HTTPException(status_code=404, detail=f"Option {payload.option_id} not found")

    prev_status = target.status
    target.selected_option_id = opt.id
    target.description = opt.spec_text
    target.status = "CONFIRMED"
    target.source = "resolved"
    target.version += 1
    target.expiry_hours = None
    target.expires_at = None
    target.updated_at = utc_now_iso()

    brief = _save_and_rebuild_graph(brief)

    _record_dna(
        brief_id=brief_id,
        req=target,
        change_type="OPTION_SELECTED",
        actor=payload.actor,
        previous_status=prev_status,
        selected_option=opt.label,
        summary=f"Selected {opt.label} → resolved {prev_status} to CONFIRMED.",
    )
    _log_audit(
        brief_id=brief_id,
        event_type="INTENT_RESOLVED",
        actor=payload.actor,
        req_id=target.id,
        severity="success",
        message=f"{target.id} resolved via Intent Explorer: {opt.label}.",
    )
    return brief


@app.post("/api/briefs/{brief_id}/requirements", response_model=BriefRecord)
async def create_requirement(brief_id: str, payload: RequirementCreateRequest):
    brief = _load_brief_or_404(brief_id)
    next_num = len(brief.requirements) + 1
    existing_ids = {r.id for r in brief.requirements}
    while f"REQ-{next_num:03d}" in existing_ids:
        next_num += 1
    req_id = f"REQ-{next_num:03d}"

    verified, qs, qe = verify_verbatim_quote(brief.raw_text, payload.quote)
    status = payload.status
    if status == "CONFIRMED" and payload.quote and not verified:
        status = "UNCLEAR"

    req = RequirementItem(
        id=req_id,
        title=payload.title,
        description=payload.description,
        status=status,
        category=payload.category,
        quote=payload.quote,
        quote_verified=verified,
        quote_start=qs,
        quote_end=qe,
        dependencies=payload.dependencies,
        expiry_hours=None if status == "CONFIRMED" else payload.expiry_hours,
        expires_at=(
            None
            if status == "CONFIRMED"
            else (datetime.now(timezone.utc) + timedelta(hours=payload.expiry_hours)).isoformat()
        ),
        source="human",
    )
    brief.requirements.append(req)
    brief = _save_and_rebuild_graph(brief)

    _record_dna(
        brief_id=brief_id,
        req=req,
        change_type="HUMAN_CREATED",
        actor=payload.actor,
        summary=f"Manually added {req.title} ({req.status}).",
    )
    _log_audit(
        brief_id=brief_id,
        event_type="REQUIREMENT_CREATED",
        actor=payload.actor,
        req_id=req.id,
        severity="info",
        message=f"Added custom requirement {req.id}: {req.title}.",
    )
    return brief


@app.delete("/api/briefs/{brief_id}/requirements/{req_id}", response_model=BriefRecord)
async def delete_requirement(
    brief_id: str, req_id: str, actor: str = Query(default="Developer")
):
    brief = _load_brief_or_404(brief_id)
    target = next((r for r in brief.requirements if r.id == req_id), None)
    if not target:
        raise HTTPException(status_code=404, detail=f"Requirement {req_id} not found")

    brief.requirements = [r for r in brief.requirements if r.id != req_id]
    for r in brief.requirements:
        r.dependencies = [d for d in r.dependencies if d != req_id]

    brief = _save_and_rebuild_graph(brief)
    _log_audit(
        brief_id=brief_id,
        event_type="REQUIREMENT_DELETED",
        actor=actor,
        req_id=req_id,
        severity="alert",
        message=f"Deleted requirement {req_id} ({target.title}) from scope.",
    )
    return brief


@app.get("/api/briefs/{brief_id}/ripple/{req_id}", response_model=RippleResult)
async def get_ripple(brief_id: str, req_id: str):
    brief = _load_brief_or_404(brief_id)
    return calculate_ripple_bfs(brief.requirements, req_id)


@app.post("/api/briefs/{brief_id}/ripple/{req_id}/simulate", response_model=RippleResult)
async def simulate_ripple(brief_id: str, req_id: str):
    brief = _load_brief_or_404(brief_id)
    result = calculate_ripple_bfs(brief.requirements, req_id)
    _log_audit(
        brief_id=brief_id,
        event_type="RIPPLE_SIMULATED",
        actor="NetworkX Ripple Predictor",
        req_id=req_id,
        severity="warning" if result.impacted_ids else "info",
        message=result.alert_message,
        metadata={"impacted_ids": result.impacted_ids},
    )
    return result


@app.get("/api/briefs/{brief_id}/dna")
async def get_dna_history(brief_id: str, req_id: Optional[str] = None):
    _load_brief_or_404(brief_id)
    entries = store.get_dna(brief_id, req_id=req_id)
    return {"entries": entries}


@app.get("/api/briefs/{brief_id}/audit")
async def get_audit_log(brief_id: str, q: Optional[str] = None):
    _load_brief_or_404(brief_id)
    entries = store.get_audit(brief_id, search=q)
    return {"entries": entries}


@app.post("/api/briefs/{brief_id}/audit/note")
async def add_audit_note(brief_id: str, payload: AuditNoteRequest):
    _load_brief_or_404(brief_id)
    entry = _log_audit(
        brief_id=brief_id,
        event_type=payload.event_type,
        actor=payload.actor,
        req_id=payload.req_id,
        severity=payload.severity,
        message=payload.message,
    )
    return {"entry": entry}


@app.get("/api/briefs/{brief_id}/export-pdf")
async def export_pdf(brief_id: str):
    brief = _load_brief_or_404(brief_id)
    dna_entries = [DNAVersionEntry(**d) for d in store.get_dna(brief_id)]
    audit_entries = [AuditLogEntry(**a) for a in store.get_audit(brief_id)]
    pdf_bytes = generate_spec_pdf(brief, dna_entries, audit_entries)

    _log_audit(
        brief_id=brief_id,
        event_type="PDF_EXPORTED",
        actor="ReportLab Exporter",
        severity="success",
        message=f"Exported client-ready specification PDF for '{brief.title}'.",
    )

    safe_name = "".join(c if c.isalnum() or c in "-_" else "_" for c in brief.title)[:40]
    return StreamingResponse(
        io.BytesIO(pdf_bytes),
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="SpidyBrief_{safe_name}.pdf"'},
    )
