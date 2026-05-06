import json
import os
from typing import Dict, Optional
from datetime import datetime
from models.schemas import RFPJob, RFPStatus, AgentEvent


class RFPStore:
    def __init__(self):
        self._jobs: Dict[str, RFPJob] = {}

    def create(self, job: RFPJob) -> RFPJob:
        self._jobs[job.id] = job
        return job

    def get(self, job_id: str) -> Optional[RFPJob]:
        return self._jobs.get(job_id)

    def list_all(self) -> list[RFPJob]:
        return list(self._jobs.values())

    def update(self, job: RFPJob) -> RFPJob:
        job.updated_at = datetime.utcnow()
        self._jobs[job.id] = job
        return job

    def add_event(self, job_id: str, event: AgentEvent):
        job = self._jobs.get(job_id)
        if job:
            job.events.append(event)
            job.updated_at = datetime.utcnow()

    def set_status(self, job_id: str, status: RFPStatus):
        job = self._jobs.get(job_id)
        if job:
            job.status = status
            job.updated_at = datetime.utcnow()


rfp_store = RFPStore()
