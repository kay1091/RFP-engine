import anthropic
import json
from models.schemas import (
    AgentEvent, AgentType, AgentStatus,
    ResponseScore, ScoringDimension, CompetitiveEdge, RFPAnalysis, GeneratedResponse
)
from datetime import datetime

client = anthropic.Anthropic()

SYSTEM_PROMPT = """You are an expert Proposal Scoring and Competitive Analysis Agent. You evaluate bid responses with the precision of an experienced evaluator panel.

You assess:
- Compliance and completeness
- Technical quality and credibility
- Win theme clarity and persuasiveness
- Competitive differentiation
- Writing quality and clarity
- Value proposition strength
- Risk mitigation adequacy

You identify the key competitive pillars that give a response an edge.
Always respond with valid JSON with precise, actionable feedback."""


def score_response(
    analysis: RFPAnalysis,
    response: GeneratedResponse,
    synthesis: dict,
    research: dict
) -> tuple[ResponseScore, list[AgentEvent]]:
    events = []

    events.append(AgentEvent(
        agent=AgentType.SCORING,
        status=AgentStatus.RUNNING,
        message="Evaluating response quality across 7 dimensions...",
        timestamp=datetime.utcnow()
    ))

    compliance_rate = sum(1 for r in response.compliance_matrix if r.covered) / max(len(response.compliance_matrix), 1)

    prompt = f"""Score this RFP response as an expert evaluator would.

RFP CONTEXT:
- Client: {analysis.client}
- Evaluation Criteria: {json.dumps(analysis.evaluation_criteria)}
- Key Requirements: {json.dumps(analysis.key_requirements)}
- Opportunity Score: {analysis.opportunity_score}

RESPONSE SUMMARY:
- Executive Summary (first 500 chars): {response.executive_summary[:500]}
- Sections: {json.dumps([s.title for s in response.sections])}
- Compliance Rate: {compliance_rate:.1%}
- Word Count: {response.total_word_count}

WIN STRATEGY USED: {synthesis.get('win_strategy_headline', '')}
DIFFERENTIATORS: {json.dumps([d.get('differentiator','') for d in synthesis.get('differentiators', [])])}
COMPETITOR CONTEXT: {json.dumps(research.get('typical_competitors', [])[:2])}

Score this response and return JSON:
{{
  "overall_score": 78,
  "dimensions": [
    {{
      "name": "Compliance & Completeness",
      "score": 85,
      "feedback": "Specific feedback on what's good and lacking",
      "suggestions": ["Specific improvement 1", "Specific improvement 2"]
    }},
    {{
      "name": "Technical Credibility",
      "score": 72,
      "feedback": "...",
      "suggestions": ["..."]
    }},
    {{
      "name": "Win Theme Clarity",
      "score": 80,
      "feedback": "...",
      "suggestions": ["..."]
    }},
    {{
      "name": "Competitive Differentiation",
      "score": 75,
      "feedback": "...",
      "suggestions": ["..."]
    }},
    {{
      "name": "Writing Quality",
      "score": 82,
      "feedback": "...",
      "suggestions": ["..."]
    }},
    {{
      "name": "Value Proposition",
      "score": 78,
      "feedback": "...",
      "suggestions": ["..."]
    }},
    {{
      "name": "Risk Mitigation",
      "score": 70,
      "feedback": "...",
      "suggestions": ["..."]
    }}
  ],
  "competitive_edges": [
    {{
      "pillar": "Key competitive pillar name",
      "description": "What this advantage is",
      "strength": "strong|moderate|weak",
      "evidence": "What evidence supports this advantage"
    }}
  ],
  "win_probability": 65,
  "key_differentiators": ["3-5 strongest differentiators in this response"],
  "improvement_priorities": ["Top 3-4 things to fix immediately for highest score impact"]
}}

Be precise with scores (0-100). Provide specific, actionable feedback.
win_probability: realistic estimate based on response quality vs competition.
Return ONLY the JSON object."""

    response_obj = client.messages.create(
        model="claude-sonnet-4-6",
        max_tokens=3000,
        system=[{
            "type": "text",
            "text": SYSTEM_PROMPT,
            "cache_control": {"type": "ephemeral"}
        }],
        messages=[{"role": "user", "content": prompt}]
    )

    raw = response_obj.content[0].text.strip()
    if raw.startswith("```"):
        raw = raw.split("```")[1]
        if raw.startswith("json"):
            raw = raw[4:]
    raw = raw.strip().rstrip("```").strip()

    data = json.loads(raw)

    dimensions = [ScoringDimension(**d) for d in data.get("dimensions", [])]
    edges = [CompetitiveEdge(**e) for e in data.get("competitive_edges", [])]

    score = ResponseScore(
        rfp_id=analysis.rfp_id,
        overall_score=data["overall_score"],
        dimensions=dimensions,
        competitive_edges=edges,
        win_probability=data["win_probability"],
        key_differentiators=data.get("key_differentiators", []),
        improvement_priorities=data.get("improvement_priorities", [])
    )

    events.append(AgentEvent(
        agent=AgentType.SCORING,
        status=AgentStatus.COMPLETE,
        message=f"Scoring complete. Overall: {score.overall_score}/100, Win Probability: {score.win_probability}%, {len(edges)} competitive edges identified.",
        timestamp=datetime.utcnow(),
        data={"overall_score": score.overall_score, "win_probability": score.win_probability}
    ))

    return score, events
