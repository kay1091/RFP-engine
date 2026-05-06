import anthropic
import json
from models.schemas import AgentEvent, AgentType, AgentStatus, RFPAnalysis
from datetime import datetime

client = anthropic.Anthropic()

SYSTEM_PROMPT = """You are an expert Bid Strategy Synthesis Agent. You take raw intelligence from document analysis and market research and synthesize it into a cohesive, winning bid strategy.

You identify:
- The single most compelling narrative thread
- Priority requirements to over-deliver on
- The optimal response structure
- Ghost criteria (unstated priorities)
- Win themes that align our strengths to client needs

Always respond with valid JSON."""


def synthesize_strategy(
    analysis: RFPAnalysis,
    research: dict,
    company_info: str,
    focus_areas: list[str] | None = None
) -> tuple[dict, list[AgentEvent]]:
    events = []

    events.append(AgentEvent(
        agent=AgentType.SYNTHESIS,
        status=AgentStatus.RUNNING,
        message="Synthesizing intelligence into winning bid strategy...",
        timestamp=datetime.utcnow()
    ))

    focus_context = f"Focus areas: {', '.join(focus_areas)}" if focus_areas else "No specific focus areas"

    prompt = f"""Synthesize this intelligence into a comprehensive bid strategy.

RFP ANALYSIS:
- Title: {analysis.title}
- Client: {analysis.client}
- Scope: {analysis.scope_summary}
- Requirements: {json.dumps(analysis.key_requirements)}
- Evaluation Criteria: {json.dumps(analysis.evaluation_criteria)}
- Red Flags: {json.dumps(analysis.red_flags)}
- Opportunity Score: {analysis.opportunity_score}

MARKET RESEARCH:
{json.dumps(research, indent=2)[:3000]}

OUR COMPANY: {company_info}
{focus_context}

Return a JSON strategy object:
{{
  "win_strategy_headline": "One compelling sentence that captures our winning narrative",
  "ghost_criteria": ["Unstated priorities the client likely cares deeply about"],
  "win_themes": [
    {{
      "theme": "Theme name",
      "rationale": "Why this theme wins",
      "evidence_needed": "What proof points to include",
      "priority": "high|medium|low"
    }}
  ],
  "response_structure": [
    {{
      "section": "Section title",
      "purpose": "What this section must achieve",
      "key_messages": ["message 1", "message 2"],
      "page_allocation": "1-2 pages"
    }}
  ],
  "priority_requirements": ["Requirements to over-deliver on"],
  "differentiators": [
    {{
      "differentiator": "What makes us unique here",
      "strength": "strong|moderate",
      "how_to_demonstrate": "Specific way to prove this"
    }}
  ],
  "risks_to_address": ["Potential concerns the evaluator will have about us"],
  "pricing_strategy": "Recommended pricing approach and rationale",
  "compliance_checklist": ["Critical items we must include for compliance"]
}}

Return ONLY the JSON object."""

    response = client.messages.create(
        model="claude-sonnet-4-6",
        max_tokens=3000,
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

    events.append(AgentEvent(
        agent=AgentType.SYNTHESIS,
        status=AgentStatus.COMPLETE,
        message=f"Strategy synthesized. Win headline: \"{data.get('win_strategy_headline', '')[:80]}...\"",
        timestamp=datetime.utcnow(),
        data={"win_themes": len(data.get("win_themes", [])), "sections": len(data.get("response_structure", []))}
    ))

    return data, events
