import asyncio
from typing import AsyncGenerator, Callable
from models.schemas import (
    RFPJob, RFPStatus, AgentEvent, AgentType, AgentStatus, ProcessRFPRequest
)
from agents.document_analysis_agent import analyze_document
from agents.web_search_agent import research_market
from agents.synthesis_agent import synthesize_strategy
from agents.response_generation_agent import generate_response
from agents.scoring_agent import score_response
from services.storage import rfp_store
from datetime import datetime
import traceback


async def run_pipeline(
    job: RFPJob,
    request: ProcessRFPRequest,
    broadcast: Callable[[str, AgentEvent], None]
) -> RFPJob:
    """
    Coordinator that orchestrates the full RFP processing pipeline.
    Broadcasts real-time events to connected WebSocket clients.
    """

    def emit(event: AgentEvent):
        rfp_store.add_event(job.id, event)
        asyncio.create_task(broadcast(job.id, event))

    try:
        # Stage 1: Document Analysis
        rfp_store.set_status(job.id, RFPStatus.ANALYZING)
        emit(AgentEvent(
            agent=AgentType.COORDINATOR,
            status=AgentStatus.RUNNING,
            message="Starting RFP analysis pipeline. Delegating to Document Analysis Agent...",
            timestamp=datetime.utcnow()
        ))

        analysis, analysis_events = await asyncio.to_thread(
            analyze_document, job.content, job.id
        )
        for e in analysis_events:
            emit(e)

        job.analysis = analysis
        rfp_store.update(job)

        # Stage 2: Web Research (parallel-ready, run sequentially for now)
        rfp_store.set_status(job.id, RFPStatus.RESEARCHING)
        emit(AgentEvent(
            agent=AgentType.COORDINATOR,
            status=AgentStatus.RUNNING,
            message="Document analyzed. Delegating to Web Search Agent for competitive intelligence...",
            timestamp=datetime.utcnow()
        ))

        company_info = f"{request.company_name}: {request.company_description}"
        research, research_events = await asyncio.to_thread(
            research_market, analysis, company_info
        )
        for e in research_events:
            emit(e)

        job.web_research = research
        rfp_store.update(job)

        # Stage 3: Synthesis
        rfp_store.set_status(job.id, RFPStatus.SYNTHESIZING)
        emit(AgentEvent(
            agent=AgentType.COORDINATOR,
            status=AgentStatus.RUNNING,
            message="Research complete. Delegating to Synthesis Agent to build win strategy...",
            timestamp=datetime.utcnow()
        ))

        synthesis, synthesis_events = await asyncio.to_thread(
            synthesize_strategy, analysis, research, company_info, request.focus_areas
        )
        for e in synthesis_events:
            emit(e)

        job.synthesis = synthesis
        rfp_store.update(job)

        # Stage 4: Response Generation
        rfp_store.set_status(job.id, RFPStatus.GENERATING)
        emit(AgentEvent(
            agent=AgentType.COORDINATOR,
            status=AgentStatus.RUNNING,
            message="Strategy ready. Delegating to Response Generation Agent...",
            timestamp=datetime.utcnow()
        ))

        response, response_events = await asyncio.to_thread(
            generate_response, analysis, synthesis, request.company_name, request.company_description
        )
        for e in response_events:
            emit(e)

        job.response = response
        rfp_store.update(job)

        # Stage 5: Scoring
        rfp_store.set_status(job.id, RFPStatus.SCORING)
        emit(AgentEvent(
            agent=AgentType.COORDINATOR,
            status=AgentStatus.RUNNING,
            message="Response generated. Delegating to Scoring Agent for quality assessment...",
            timestamp=datetime.utcnow()
        ))

        score, score_events = await asyncio.to_thread(
            score_response, analysis, response, synthesis, research
        )
        for e in score_events:
            emit(e)

        job.score = score
        rfp_store.set_status(job.id, RFPStatus.COMPLETE)
        rfp_store.update(job)

        emit(AgentEvent(
            agent=AgentType.COORDINATOR,
            status=AgentStatus.COMPLETE,
            message=f"Pipeline complete! Response ready with {score.overall_score}/100 quality score and {score.win_probability}% win probability.",
            timestamp=datetime.utcnow(),
            data={
                "overall_score": score.overall_score,
                "win_probability": score.win_probability,
                "sections": len(response.sections)
            }
        ))

    except Exception as e:
        error_msg = str(e)
        tb = traceback.format_exc()
        rfp_store.set_status(job.id, RFPStatus.ERROR)
        job.error = error_msg
        rfp_store.update(job)

        emit(AgentEvent(
            agent=AgentType.COORDINATOR,
            status=AgentStatus.ERROR,
            message=f"Pipeline error: {error_msg}",
            timestamp=datetime.utcnow(),
            data={"traceback": tb}
        ))

    return rfp_store.get(job.id)
