from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any
from enum import Enum
import uuid
from datetime import datetime


class RFPStatus(str, Enum):
    UPLOADED = "uploaded"
    ANALYZING = "analyzing"
    RESEARCHING = "researching"
    SYNTHESIZING = "synthesizing"
    GENERATING = "generating"
    SCORING = "scoring"
    COMPLETE = "complete"
    ERROR = "error"


class AgentType(str, Enum):
    COORDINATOR = "coordinator"
    DOCUMENT_ANALYSIS = "document_analysis"
    WEB_SEARCH = "web_search"
    SYNTHESIS = "synthesis"
    RESPONSE_GENERATION = "response_generation"
    SCORING = "scoring"


class AgentStatus(str, Enum):
    IDLE = "idle"
    RUNNING = "running"
    COMPLETE = "complete"
    ERROR = "error"


class AgentEvent(BaseModel):
    agent: AgentType
    status: AgentStatus
    message: str
    timestamp: datetime = Field(default_factory=datetime.utcnow)
    data: Optional[Dict[str, Any]] = None


class ScoringDimension(BaseModel):
    name: str
    score: float  # 0-100
    feedback: str
    suggestions: List[str]


class CompetitiveEdge(BaseModel):
    pillar: str
    description: str
    strength: str  # "strong" | "moderate" | "weak"
    evidence: str


class RequirementCoverage(BaseModel):
    requirement: str
    covered: bool
    section: Optional[str]
    confidence: float


class RFPAnalysis(BaseModel):
    rfp_id: str
    title: str
    client: str
    deadline: Optional[str]
    budget_range: Optional[str]
    scope_summary: str
    key_requirements: List[str]
    evaluation_criteria: List[str]
    red_flags: List[str]
    opportunity_score: float  # 0-100
    complexity: str  # low | medium | high
    estimated_effort: str


class ResponseSection(BaseModel):
    title: str
    content: str
    word_count: int
    status: str  # draft | reviewed | approved


class GeneratedResponse(BaseModel):
    rfp_id: str
    executive_summary: str
    sections: List[ResponseSection]
    compliance_matrix: List[RequirementCoverage]
    total_word_count: int


class ResponseScore(BaseModel):
    rfp_id: str
    overall_score: float  # 0-100
    dimensions: List[ScoringDimension]
    competitive_edges: List[CompetitiveEdge]
    win_probability: float  # 0-100
    key_differentiators: List[str]
    improvement_priorities: List[str]


class RFPJob(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    filename: str
    content: str
    status: RFPStatus = RFPStatus.UPLOADED
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)
    analysis: Optional[RFPAnalysis] = None
    web_research: Optional[Dict[str, Any]] = None
    synthesis: Optional[Dict[str, Any]] = None
    response: Optional[GeneratedResponse] = None
    score: Optional[ResponseScore] = None
    events: List[AgentEvent] = Field(default_factory=list)
    error: Optional[str] = None


class ProcessRFPRequest(BaseModel):
    company_name: str = "Our Company"
    company_description: str = "A leading technology solutions provider"
    past_wins: Optional[List[str]] = None
    focus_areas: Optional[List[str]] = None


class BoilerplateRequest(BaseModel):
    section_type: str  # executive_summary | methodology | team | pricing | timeline
    rfp_context: str
    company_info: str


class BoilerplateResponse(BaseModel):
    content: str
    section_type: str
