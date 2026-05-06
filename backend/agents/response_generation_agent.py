import anthropic
import json
from models.schemas import (
    AgentEvent, AgentType, AgentStatus,
    GeneratedResponse, ResponseSection, RequirementCoverage, RFPAnalysis
)
from datetime import datetime

client = anthropic.Anthropic()

SYSTEM_PROMPT = """You are an expert Proposal Writer and Response Generation Agent with deep experience writing winning government and enterprise RFP responses.

You write:
- Compelling executive summaries that hook evaluators
- Clear, requirement-mapped technical approaches
- Evidence-backed claims with measurable outcomes
- Compliant, structured responses that score maximum points
- Persuasive language that differentiates without over-promising

Your writing is: clear, confident, client-focused, and evidence-based.
Avoid jargon and passive voice. Use active voice and specific numbers.
Always respond with valid JSON."""


def generate_response(
    analysis: RFPAnalysis,
    synthesis: dict,
    company_name: str,
    company_description: str
) -> tuple[GeneratedResponse, list[AgentEvent]]:
    events = []

    events.append(AgentEvent(
        agent=AgentType.RESPONSE_GENERATION,
        status=AgentStatus.RUNNING,
        message="Generating executive summary and response sections...",
        timestamp=datetime.utcnow()
    ))

    sections_config = synthesis.get("response_structure", [])
    win_themes = synthesis.get("win_themes", [])
    differentiators = synthesis.get("differentiators", [])

    prompt = f"""Generate a complete, compelling RFP response based on this strategy.

CLIENT: {analysis.client}
PROJECT: {analysis.title}
SCOPE: {analysis.scope_summary}
REQUIREMENTS: {json.dumps(analysis.key_requirements)}
EVALUATION CRITERIA: {json.dumps(analysis.evaluation_criteria)}

WIN STRATEGY: {synthesis.get('win_strategy_headline', '')}
WIN THEMES: {json.dumps([t['theme'] for t in win_themes[:4]])}
DIFFERENTIATORS: {json.dumps([d['differentiator'] for d in differentiators[:4]])}

OUR COMPANY: {company_name} - {company_description}

RESPONSE STRUCTURE REQUESTED:
{json.dumps(sections_config[:6], indent=2)}

Generate a JSON response:
{{
  "executive_summary": "3-4 paragraph executive summary that opens with client's challenge, presents our solution, highlights key differentiators, and closes with a confident value statement. Make it compelling and specific.",
  "sections": [
    {{
      "title": "Section title",
      "content": "2-3 paragraphs of substantive, professional content for this section. Include specific approaches, methodologies, and value statements.",
      "word_count": 250,
      "status": "draft"
    }}
  ],
  "compliance_matrix": [
    {{
      "requirement": "Requirement text",
      "covered": true,
      "section": "Which section covers it",
      "confidence": 0.95
    }}
  ]
}}

Generate 4-6 full sections. Each section should have 200-400 words of substantive content.
Map each requirement from the RFP to the compliance matrix.
Return ONLY the JSON object."""

    response = client.messages.create(
        model="claude-sonnet-4-6",
        max_tokens=6000,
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

    sections = [ResponseSection(**s) for s in data.get("sections", [])]
    compliance = [RequirementCoverage(**r) for r in data.get("compliance_matrix", [])]
    total_words = sum(s.word_count for s in sections) + len(data.get("executive_summary", "").split())

    result = GeneratedResponse(
        rfp_id=analysis.rfp_id,
        executive_summary=data["executive_summary"],
        sections=sections,
        compliance_matrix=compliance,
        total_word_count=total_words
    )

    covered = sum(1 for r in compliance if r.covered)
    events.append(AgentEvent(
        agent=AgentType.RESPONSE_GENERATION,
        status=AgentStatus.COMPLETE,
        message=f"Response generated: {len(sections)} sections, {total_words:,} words, {covered}/{len(compliance)} requirements covered.",
        timestamp=datetime.utcnow(),
        data={"sections": len(sections), "word_count": total_words, "compliance_rate": covered / max(len(compliance), 1)}
    ))

    return result, events
