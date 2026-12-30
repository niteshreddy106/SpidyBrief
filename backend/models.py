from __future__ import annotations

from datetime import datetime, timezone
from typing import Dict, List, Literal, Optional
from pydantic import BaseModel, Field


RequirementStatus = Literal["CONFIRMED", "UNCLEAR", "MISSING/TBC"]


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


class IntentOption(BaseModel):
    id: str
    label: str
    description: str
    spec_text: str
    recommended: bool = False


class RequirementItem(BaseModel):
    id: str = Field(..., description="Unique ID such as REQ-001")
    title: str
    description: str
    status: RequirementStatus
    category: str = "Functional"
    quote: Optional[str] = None
    quote_verified: bool = False
    quote_start: Optional[int] = None
    quote_end: Optional[int] = None
    vague_terms: List[str] = Field(default_factory=list)
    intent_options: List[IntentOption] = Field(default_factory=list)
    selected_option_id: Optional[str] = None
    client_questions: List[str] = Field(default_factory=list)
    dependencies: List[str] = Field(default_factory=list)
    version: int = 1
    expiry_hours: Optional[int] = None
    expires_at: Optional[str] = None
    created_at: str = Field(default_factory=utc_now_iso)
    updated_at: str = Field(default_factory=utc_now_iso)
    source: Literal["ai", "human", "resolved"] = "ai"


class GraphNode(BaseModel):
    id: str
    label: str
    short_label: str
    status: RequirementStatus
    category: str
    version: int
    x: float
    y: float
    layer: int


class GraphEdge(BaseModel):
    source: str
    target: str
    relation: str = "impacts"


class DependencyGraph(BaseModel):
    nodes: List[GraphNode] = Field(default_factory=list)
    edges: List[GraphEdge] = Field(default_factory=list)


class RippleResult(BaseModel):
    source_id: str
    source_label: str
    impacted_ids: List[str]
    impacted_labels: List[str]
    depth_map: Dict[str, int]
    edges_traversed: List[GraphEdge]
    alert_message: str


class DNAVersionEntry(BaseModel):
    id: str
    brief_id: str
    req_id: str
    version: int
    timestamp: str = Field(default_factory=utc_now_iso)
    actor: str = "SpidyBrief AI Engine"
    change_type: str
    previous_status: Optional[RequirementStatus] = None
    new_status: RequirementStatus
    summary: str
    quote: Optional[str] = None
    selected_option: Optional[str] = None
    snapshot: Dict = Field(default_factory=dict)


class AuditLogEntry(BaseModel):
    id: str
    brief_id: str
    timestamp: str = Field(default_factory=utc_now_iso)
    actor: str = "SpidyBrief AI Engine"
    event_type: str
    req_id: Optional[str] = None
    severity: Literal["info", "success", "warning", "alert"] = "info"
    message: str
    metadata: Dict = Field(default_factory=dict)


class BlueprintModule(BaseModel):
    name: str
    description: str
    tasks: List[str] = Field(default_factory=list)


class BlueprintPhase(BaseModel):
    phase: str
    duration: str
    deliverables: List[str] = Field(default_factory=list)


class ProjectBlueprint(BaseModel):
    project_type: str = "Custom Web Application"
    executive_summary: str = ""
    estimated_timeline: str = "4–6 weeks (MVP)"
    core_modules: List[BlueprintModule] = Field(default_factory=list)
    recommended_stack: Dict[str, str] = Field(default_factory=dict)
    phases: List[BlueprintPhase] = Field(default_factory=list)


class BriefRecord(BaseModel):
    id: str
    title: str
    client_name: str = "Unknown Client"
    raw_text: str
    requirements: List[RequirementItem] = Field(default_factory=list)
    omitted_areas: List[str] = Field(default_factory=list)
    clarification_questions: List[str] = Field(default_factory=list)
    graph: DependencyGraph = Field(default_factory=DependencyGraph)
    blueprint: ProjectBlueprint = Field(default_factory=ProjectBlueprint)
    engine_mode: str = "Deterministic Quote-Backed Engine"
    created_at: str = Field(default_factory=utc_now_iso)
    updated_at: str = Field(default_factory=utc_now_iso)


class AnalyzeRequest(BaseModel):
    raw_text: str = Field(..., min_length=5)
    title: Optional[str] = None
    client_name: Optional[str] = "Client Lead"
    default_expiry_hours: int = Field(default=48, ge=1, le=720)


class RequirementUpdateRequest(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    status: Optional[RequirementStatus] = None
    category: Optional[str] = None
    quote: Optional[str] = None
    expiry_hours: Optional[int] = Field(default=None, ge=1, le=720)
    client_questions: Optional[List[str]] = None
    actor: str = "Developer"
    reason: Optional[str] = None


class RequirementCreateRequest(BaseModel):
    title: str = Field(..., min_length=2)
    description: str = ""
    status: RequirementStatus = "MISSING/TBC"
    category: str = "Custom"
    quote: Optional[str] = None
    dependencies: List[str] = Field(default_factory=list)
    expiry_hours: int = Field(default=48, ge=1, le=720)
    actor: str = "Developer"


class SelectOptionRequest(BaseModel):
    option_id: str
    actor: str = "Developer"


class AuditNoteRequest(BaseModel):
    req_id: Optional[str] = None
    actor: str = "Client Answer"
    event_type: str = "CLIENT_ANSWER"
    message: str = Field(..., min_length=2)
    severity: Literal["info", "success", "warning", "alert"] = "info"
