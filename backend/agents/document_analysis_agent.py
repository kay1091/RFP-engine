import anthropic
import json
from models.schemas import RFPAnalysis, AgentEvent, AgentType, AgentStatus
from datetime import datetime

client = anthropic.Anthropic()

SYSTEM_PROMPT = """You are an expert RFP Document Analysis Agent with 15+ years of experience in bid management and procurement analysis.

Your job is to deeply analyze Request for Proposal (RFP) documents and extract structured intelligence that helps bid managers win contracts.

You extract:
- Core scope and requirements
- Evaluation criteria and weights
- Implicit needs beyond stated requirements
- Red flags and risk factors
- Opportunity scoring
- Timeline and budget signals

Always respond with valid JSON matching the requested schema."""


def analyze_document(rfp_text: str, rfp_id: str) -> tuple[RFPAnalysis, list[AgentEvent]]:
    events = []

    events.append(AgentEvent(
        agent=AgentType.DOCUMENT_ANALYSIS,
        status=AgentStatus.RUNNING,
        message="Parsing RFP structure and extracting key sections...",
        timestamp=datetime.utcnow()
    ))

    prompt = f"""Analyze this RFP document thoroughly and return a JSON object with this exact structure:

{{
  "title": "RFP title or project name",
  "client": "Client/organization name",
  "deadline": "Submission deadline if mentioned, else null",
  "budget_range": "Budget or contract value if mentioned, else null",
  "scope_summary": "2-3 sentence summary of what they need",
  "key_requirements": ["list", "of", "5-10", "critical", "requirements"],
  "evaluation_criteria": ["list", "of", "evaluation", "criteria", "with", "weights", "if", "given"],
  "red_flags": ["potential", "risks", "or", "concerns", "in", "this", "RFP"],
  "opportunity_score": 75,
  "complexity": "medium",
  "estimated_effort": "3-4 weeks for response preparation"
}}

opportunity_score: 0-100 (how attractive this opportunity is)
complexity: "low" | "medium" | "high"

RFP DOCUMENT:
{rfp_text[:8000]}

Return ONLY the JSON object, no other text."""

    response = client.messages.create(
        model="claude-sonnet-4-6",
        max_tokens=2000,
        system=[{
            "type": "text",
            "text": SYSTEM_PROMPT,
            "cache_control": {"type": "ephemeral"}
        }],
        messages=[{"role": "user", "content": prompt}]
    )

    raw = response.content[0].text.strip()
    if raw.startswith("```"):
        raw = raw.split("```")[1]
        if raw.startswith("json"):
            raw = raw[4:]
    raw = raw.strip().rstrip("```").strip()

    data = json.loads(raw)

    analysis = RFPAnalysis(
        rfp_id=rfp_id,
        **data
    )

    events.append(AgentEvent(
        agent=AgentType.DOCUMENT_ANALYSIS,
        status=AgentStatus.COMPLETE,
        message=f"Analysis complete. Found {len(analysis.key_requirements)} requirements, {len(analysis.red_flags)} red flags. Opportunity score: {analysis.opportunity_score}/100",
        timestamp=datetime.utcnow(),
        data={"opportunity_score": analysis.opportunity_score, "complexity": analysis.complexity}
    ))

    return analysis, events
