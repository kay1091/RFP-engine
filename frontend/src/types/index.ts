export type RFPStatus =
  | 'uploaded'
  | 'analyzing'
  | 'researching'
  | 'synthesizing'
  | 'generating'
  | 'scoring'
  | 'complete'
  | 'error'

export type AgentType =
  | 'coordinator'
  | 'document_analysis'
  | 'web_search'
  | 'synthesis'
  | 'response_generation'
  | 'scoring'

export type AgentStatus = 'idle' | 'running' | 'complete' | 'error'

export interface AgentEvent {
  agent: AgentType
  status: AgentStatus
  message: string
  timestamp: string
  data?: Record<string, unknown>
}

export interface ScoringDimension {
  name: string
  score: number
  feedback: string
  suggestions: string[]
}

export interface CompetitiveEdge {
  pillar: string
  description: string
  strength: 'strong' | 'moderate' | 'weak'
  evidence: string
}

export interface RequirementCoverage {
  requirement: string
  covered: boolean
  section?: string
  confidence: number
}

export interface RFPAnalysis {
  rfp_id: string
  title: string
  client: string
  deadline?: string
  budget_range?: string
  scope_summary: string
  key_requirements: string[]
  evaluation_criteria: string[]
  red_flags: string[]
  opportunity_score: number
  complexity: 'low' | 'medium' | 'high'
  estimated_effort: string
}

export interface ResponseSection {
  title: string
  content: string
  word_count: number
  status: 'draft' | 'reviewed' | 'approved'
}

export interface GeneratedResponse {
  rfp_id: string
  executive_summary: string
  sections: ResponseSection[]
  compliance_matrix: RequirementCoverage[]
  total_word_count: number
}

export interface ResponseScore {
  rfp_id: string
  overall_score: number
  dimensions: ScoringDimension[]
  competitive_edges: CompetitiveEdge[]
  win_probability: number
  key_differentiators: string[]
  improvement_priorities: string[]
}

export interface RFPJob {
  id: string
  filename: string
  content: string
  status: RFPStatus
  created_at: string
  updated_at: string
  analysis?: RFPAnalysis
  web_research?: Record<string, unknown>
  synthesis?: Record<string, unknown>
  response?: GeneratedResponse
  score?: ResponseScore
  events: AgentEvent[]
  error?: string
}

export interface RFPSummary {
  id: string
  filename: string
  status: RFPStatus
  created_at: string
  title?: string
  client?: string
  overall_score?: number
  win_probability?: number
}
