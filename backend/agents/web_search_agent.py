import anthropic
import json
from models.schemas import AgentEvent, AgentType, AgentStatus, RFPAnalysis
from datetime import datetime

client = anthropic.Anthropic()

SYSTEM_PROMPT = """You are an expert Competitive Intelligence and Market Research Agent specializing in government and enterprise procurement.

You research:
- Competitor landscape and typical positioning in this space
- Industry best practices and winning approaches
- Market trends relevant to the RFP scope
- Regulatory and compliance requirements
- Typical pricing benchmarks
- Success stories and case studies from similar projects

Since you don't have live web access, use your training knowledge to provide rich, specific competitive intelligence.
Always respond with valid JSON."""


def research_market(analysis: RFPAnalysis, company_info: str) -> tuple[dict, list[AgentEvent]]:
    events = []

    events.append(AgentEvent(
        agent=AgentType.WEB_SEARCH,
        status=AgentStatus.RUNNING,
        message=f"Researching competitive landscape for '{analysis.title}'...",
        timestamp=datetime.utcnow()
    ))

    prompt = f"""Based on this RFP analysis, provide competitive intelligence and market research.

RFP CONTEXT:
- Title: {analysis.title}
- Client: {analysis.client}
- Scope: {analysis.scope_summary}
- Key Requirements: {json.dumps(analysis.key_requirements)}
- Evaluation Criteria: {json.dumps(analysis.evaluation_criteria)}

OUR COMPANY: {company_info}

Return a JSON object:
{{
  "market_context": "2-3 sentences about the market/industry context",
  "typical_competitors": [
    {{"name": "Competitor type/profile", "strengths": "...", "weaknesses": "...", "typical_win_approach": "..."}}
  ],
  "industry_best_practices": ["list of 5-7 best practices for winning this type of contract"],
  "compliance_requirements": ["regulatory or compliance requirements relevant to this RFP"],
  "pricing_benchmarks": {{
    "low_end": "description of budget range low end",
    "mid_market": "typical mid-market range",
    "premium": "premium positioning range",
    "recommendation": "recommended positioning rationale"
  }},
  "winning_themes": ["5-6 themes that typically win this type of bid"],
  "differentiators_to_emphasize": ["4-5 key differentiators our company should highlight"],
  "risks_to_mitigate": ["3-4 common risks/objections to address proactively"],
  "similar_project_insights": "Insights from similar successful projects in this space"
}}

Return ONLY the JSON object."""

    response = client.messages.create(
        model="claude-sonnet-4-6",
        max_tokens=2500,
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
        agent=AgentType.WEB_SEARCH,
        status=AgentStatus.COMPLETE,
        message=f"Research complete. Found {len(data.get('typical_competitors', []))} competitor profiles and {len(data.get('winning_themes', []))} winning themes.",
        timestamp=datetime.utcnow(),
        data={"themes_found": len(data.get("winning_themes", []))}
    ))

    return data, events
