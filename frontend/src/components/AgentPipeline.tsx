import { useEffect, useRef } from 'react'
import clsx from 'clsx'
import {
  FileSearch, Globe, GitMerge, PenLine, Star, Bot,
  CheckCircle2, Loader2, AlertCircle, Clock
} from 'lucide-react'
import type { AgentEvent, AgentType, RFPStatus } from '../types'

const AGENTS: { type: AgentType; label: string; icon: React.ElementType; desc: string }[] = [
  { type: 'coordinator', label: 'Coordinator', icon: Bot, desc: 'Orchestrates the pipeline' },
  { type: 'document_analysis', label: 'Document Analyst', icon: FileSearch, desc: 'Extracts requirements & risks' },
  { type: 'web_search', label: 'Market Researcher', icon: Globe, desc: 'Competitive intelligence' },
  { type: 'synthesis', label: 'Strategy Synthesizer', icon: GitMerge, desc: 'Builds win strategy' },
  { type: 'response_generation', label: 'Response Writer', icon: PenLine, desc: 'Generates proposal content' },
  { type: 'scoring', label: 'Quality Scorer', icon: Star, desc: 'Scores & finds competitive edges' },
]

interface Props {
  events: AgentEvent[]
  status: RFPStatus
}

export default function AgentPipeline({ events, status }: Props) {
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [events.length])

  const agentLastStatus = new Map<AgentType, AgentEvent>()
  for (const e of events) {
    agentLastStatus.set(e.agent, e)
  }

  const recentEvents = events.slice(-20)

  return (
    <div className="space-y-4">
      {/* Pipeline visualization */}
      <div className="grid grid-cols-3 gap-3 lg:grid-cols-6">
        {AGENTS.map(({ type, label, icon: Icon, desc }) => {
          const last = agentLastStatus.get(type)
          const agentStatus = last?.status ?? 'idle'

          return (
            <div
              key={type}
              className={clsx(
                'card-sm flex flex-col items-center text-center gap-2 transition-all duration-300',
                agentStatus === 'running' && 'border-brand-500/60 bg-brand-900/20',
                agentStatus === 'complete' && 'border-emerald-500/40 bg-emerald-900/10',
                agentStatus === 'error' && 'border-red-500/40 bg-red-900/10',
              )}
            >
              <div className={clsx(
                'w-10 h-10 rounded-full flex items-center justify-center',
                agentStatus === 'idle' && 'bg-slate-800',
                agentStatus === 'running' && 'bg-brand-600/30',
                agentStatus === 'complete' && 'bg-emerald-600/30',
                agentStatus === 'error' && 'bg-red-600/30',
              )}>
                {agentStatus === 'running' ? (
                  <Loader2 className="w-5 h-5 text-brand-400 animate-spin" />
                ) : agentStatus === 'complete' ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                ) : agentStatus === 'error' ? (
                  <AlertCircle className="w-5 h-5 text-red-400" />
                ) : (
                  <Icon className="w-5 h-5 text-slate-500" />
                )}
              </div>
              <div>
                <div className={clsx(
                  'text-xs font-semibold',
                  agentStatus === 'running' && 'text-brand-300',
                  agentStatus === 'complete' && 'text-emerald-300',
                  agentStatus === 'error' && 'text-red-300',
                  agentStatus === 'idle' && 'text-slate-500',
                )}>{label}</div>
                <div className="text-xs text-slate-600 hidden lg:block">{desc}</div>
              </div>
            </div>
          )
        })}
      </div>

      {/* Live event log */}
      <div className="card">
        <div className="flex items-center gap-2 mb-3">
          <div className={clsx(
            'w-2 h-2 rounded-full',
            status === 'complete' ? 'bg-emerald-400' :
            status === 'error' ? 'bg-red-400' :
            status === 'uploaded' ? 'bg-slate-500' : 'bg-brand-400 animate-pulse'
          )} />
          <span className="text-sm font-medium text-slate-300">Agent Activity Log</span>
          <span className="ml-auto text-xs text-slate-600">{events.length} events</span>
        </div>

        <div className="space-y-2 max-h-72 overflow-y-auto">
          {recentEvents.length === 0 ? (
            <div className="flex items-center gap-3 text-slate-600 py-4">
              <Clock className="w-4 h-4" />
              <span className="text-sm">Waiting for pipeline to start...</span>
            </div>
          ) : (
            recentEvents.map((e, i) => (
              <div
                key={i}
                className={clsx(
                  'flex gap-3 p-2.5 rounded-lg text-sm animate-slide-in',
                  e.status === 'running' && 'bg-brand-900/20 border border-brand-800/40',
                  e.status === 'complete' && 'bg-emerald-900/10 border border-emerald-800/30',
                  e.status === 'error' && 'bg-red-900/20 border border-red-800/40',
                  e.status === 'idle' && 'bg-slate-800/50',
                )}
              >
                <AgentBadge agent={e.agent} />
                <div className="flex-1 min-w-0">
                  <span className="text-slate-200">{e.message}</span>
                  {e.data && Object.keys(e.data).length > 0 && (
                    <div className="mt-1 flex flex-wrap gap-2">
                      {Object.entries(e.data).map(([k, v]) => (
                        <span key={k} className="text-xs text-slate-500">
                          {k}: <span className="text-slate-400">{String(v)}</span>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <span className="text-xs text-slate-600 flex-shrink-0">
                  {new Date(e.timestamp).toLocaleTimeString()}
                </span>
              </div>
            ))
          )}
          <div ref={bottomRef} />
        </div>
      </div>
    </div>
  )
}

const AGENT_COLORS: Record<AgentType, string> = {
  coordinator: 'bg-purple-900/50 text-purple-300',
  document_analysis: 'bg-blue-900/50 text-blue-300',
  web_search: 'bg-cyan-900/50 text-cyan-300',
  synthesis: 'bg-amber-900/50 text-amber-300',
  response_generation: 'bg-emerald-900/50 text-emerald-300',
  scoring: 'bg-rose-900/50 text-rose-300',
}

const AGENT_LABELS: Record<AgentType, string> = {
  coordinator: 'Coord',
  document_analysis: 'DocAI',
  web_search: 'Search',
  synthesis: 'Synth',
  response_generation: 'Writer',
  scoring: 'Scorer',
}

function AgentBadge({ agent }: { agent: AgentType }) {
  return (
    <span className={clsx('badge flex-shrink-0 self-start mt-0.5', AGENT_COLORS[agent])}>
      {AGENT_LABELS[agent]}
    </span>
  )
}
