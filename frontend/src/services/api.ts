import type { RFPJob, RFPSummary, AgentEvent } from '../types'

const BASE = '/api'

export async function uploadRFP(file: File): Promise<{ id: string; filename: string; status: string }> {
  const form = new FormData()
  form.append('file', file)
  const res = await fetch(`${BASE}/rfp/upload`, { method: 'POST', body: form })
  if (!res.ok) throw new Error(await res.text())
  return res.json()
}

export async function processRFP(
  rfpId: string,
  payload: {
    company_name: string
    company_description: string
    past_wins?: string[]
    focus_areas?: string[]
  }
): Promise<void> {
  const res = await fetch(`${BASE}/rfp/${rfpId}/process`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (!res.ok) throw new Error(await res.text())
}

export async function getRFP(rfpId: string): Promise<RFPJob> {
  const res = await fetch(`${BASE}/rfp/${rfpId}`)
  if (!res.ok) throw new Error(await res.text())
  return res.json()
}

export async function listRFPs(): Promise<RFPSummary[]> {
  const res = await fetch(`${BASE}/rfp`)
  if (!res.ok) throw new Error(await res.text())
  return res.json()
}

export async function getEvents(rfpId: string): Promise<AgentEvent[]> {
  const res = await fetch(`${BASE}/rfp/${rfpId}/events`)
  if (!res.ok) throw new Error(await res.text())
  return res.json()
}

export async function generateBoilerplate(payload: {
  section_type: string
  rfp_context: string
  company_info: string
}): Promise<{ content: string; section_type: string }> {
  const res = await fetch(`${BASE}/boilerplate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (!res.ok) throw new Error(await res.text())
  return res.json()
}

export function createWebSocket(rfpId: string, onMessage: (e: AgentEvent) => void): WebSocket {
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
  const ws = new WebSocket(`${protocol}//${window.location.host}/ws/${rfpId}`)
  ws.onmessage = (e) => {
    try {
      onMessage(JSON.parse(e.data))
    } catch {}
  }
  return ws
}
