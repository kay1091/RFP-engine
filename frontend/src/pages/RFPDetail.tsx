import { useEffect, useState, useRef } from 'react'
import { useParams, Link } from 'react-router-dom'
import {
  ArrowLeft, FileText, Globe, GitMerge, Star, Copy, Check,
  AlertTriangle, ChevronDown, ChevronUp, ClipboardList, BarChart2
} from 'lucide-react'
import clsx from 'clsx'
import { getRFP, createWebSocket } from '../services/api'
import type { RFPJob, AgentEvent } from '../types'
import AgentPipeline from '../components/AgentPipeline'
import ScoreCard from '../components/ScoreCard'
import ComplianceMatrix from '../components/ComplianceMatrix'
import StatusBadge from '../components/StatusBadge'

type Tab = 'pipeline' | 'analysis' | 'response' | 'score'

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      onClick={() => {
        navigator.clipboard.writeText(text)
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
      }}
      className="btn-secondary py-1.5 text-xs"
    >
      {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
      {copied ? 'Copied' : 'Copy'}
    </button>
  )
}

function SectionCard({ title, content, wordCount, status }: {
  title: string; content: string; wordCount: number; status: string
}) {
  const [expanded, setExpanded] = useState(false)
  const preview = content.slice(0, 300)
  return (
    <div className="card space-y-3">
      <div className="flex items-center justify-between">
        <h4 className="font-semibold text-slate-200">{title}</h4>
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-600">{wordCount} words</span>
          <span className={clsx('badge',
            status === 'approved' ? 'bg-emerald-900/50 text-emerald-300' :
            status === 'reviewed' ? 'bg-amber-900/50 text-amber-300' :
            'bg-slate-800 text-slate-400'
          )}>{status}</span>
          <CopyButton text={content} />
        </div>
      </div>
      <div className="text-sm text-slate-400 leading-relaxed whitespace-pre-line">
        {expanded ? content : preview + (content.length > 300 ? '...' : '')}
      </div>
      {content.length > 300 && (
        <button
          onClick={() => setExpanded(!expanded)}
          className="flex items-center gap-1 text-xs text-brand-400 hover:text-brand-300"
        >
          {expanded ? <><ChevronUp className="w-3 h-3" />Show less</> : <><ChevronDown className="w-3 h-3" />Show more</>}
        </button>
      )}
    </div>
  )
}

export default function RFPDetail() {
  const { id } = useParams<{ id: string }>()
  const [job, setJob] = useState<RFPJob | null>(null)
  const [events, setEvents] = useState<AgentEvent[]>([])
  const [tab, setTab] = useState<Tab>('pipeline')
  const [loading, setLoading] = useState(true)
  const wsRef = useRef<WebSocket | null>(null)

  useEffect(() => {
    if (!id) return

    getRFP(id).then((j) => {
      setJob(j)
      setEvents(j.events)
      setLoading(false)
      if (j.status === 'complete' || j.status === 'error') return

      // Connect WebSocket for live updates
      const ws = createWebSocket(id, (e: AgentEvent) => {
        setEvents((prev) => [...prev, e])
        // Refresh job data periodically
        getRFP(id).then(setJob)
      })
      wsRef.current = ws
    })

    // Poll for job state
    const poll = setInterval(async () => {
      const j = await getRFP(id)
      setJob(j)
      if (j.status === 'complete' || j.status === 'error') {
        clearInterval(poll)
        if (j.status === 'complete') setTab('score')
      }
    }, 3000)

    return () => {
      clearInterval(poll)
      wsRef.current?.close()
    }
  }, [id])

  if (loading) {
    return <div className="flex items-center justify-center h-64 text-slate-600">Loading...</div>
  }

  if (!job) {
    return <div className="text-center text-slate-500 py-20">RFP not found</div>
  }

  const tabs: { id: Tab; label: string; icon: React.ElementType; disabled?: boolean }[] = [
    { id: 'pipeline', label: 'Pipeline', icon: GitMerge },
    { id: 'analysis', label: 'Analysis', icon: FileText, disabled: !job.analysis },
    { id: 'response', label: 'Response', icon: Globe, disabled: !job.response },
    { id: 'score', label: 'Score & Edges', icon: Star, disabled: !job.score },
  ]

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <Link to="/" className="btn-secondary py-1.5 px-2.5 mt-0.5">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-bold text-white">
                {job.analysis?.title ?? job.filename}
              </h1>
              <StatusBadge status={job.status} />
            </div>
            {job.analysis && (
              <p className="text-slate-400 text-sm mt-0.5">
                {job.analysis.client} · {job.analysis.complexity} complexity · {job.analysis.estimated_effort}
              </p>
            )}
          </div>
        </div>

        {job.score && (
          <div className="flex items-center gap-4 flex-shrink-0">
            <div className="text-right">
              <div className="text-2xl font-bold text-emerald-400">{Math.round(job.score.overall_score)}</div>
              <div className="text-xs text-slate-600">Quality Score</div>
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold text-amber-400">{Math.round(job.score.win_probability)}%</div>
              <div className="text-xs text-slate-600">Win Prob</div>
            </div>
          </div>
        )}
      </div>

      {/* Key stats strip (when analysis is done) */}
      {job.analysis && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="card-sm">
            <div className="text-xs text-slate-500 mb-0.5">Opportunity Score</div>
            <div className={clsx('text-xl font-bold',
              job.analysis.opportunity_score >= 70 ? 'text-emerald-400' :
              job.analysis.opportunity_score >= 50 ? 'text-amber-400' : 'text-red-400'
            )}>{job.analysis.opportunity_score}/100</div>
          </div>
          <div className="card-sm">
            <div className="text-xs text-slate-500 mb-0.5">Requirements</div>
            <div className="text-xl font-bold text-white">{job.analysis.key_requirements.length}</div>
          </div>
          <div className="card-sm">
            <div className="text-xs text-slate-500 mb-0.5">Red Flags</div>
            <div className={clsx('text-xl font-bold',
              job.analysis.red_flags.length === 0 ? 'text-emerald-400' :
              job.analysis.red_flags.length <= 2 ? 'text-amber-400' : 'text-red-400'
            )}>{job.analysis.red_flags.length}</div>
          </div>
          <div className="card-sm">
            <div className="text-xs text-slate-500 mb-0.5">Response Words</div>
            <div className="text-xl font-bold text-white">
              {job.response ? job.response.total_word_count.toLocaleString() : '—'}
            </div>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="border-b border-slate-800">
        <nav className="flex gap-1 -mb-px">
          {tabs.map(({ id, label, icon: Icon, disabled }) => (
            <button
              key={id}
              disabled={disabled}
              onClick={() => !disabled && setTab(id)}
              className={clsx(
                'flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors',
                id === tab
                  ? 'border-brand-500 text-brand-400'
                  : disabled
                  ? 'border-transparent text-slate-700 cursor-not-allowed'
                  : 'border-transparent text-slate-500 hover:text-slate-300 hover:border-slate-700'
              )}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab content */}
      {tab === 'pipeline' && (
        <AgentPipeline events={events} status={job.status} />
      )}

      {tab === 'analysis' && job.analysis && (
        <div className="space-y-4 animate-fade-in">
          <div className="card">
            <h3 className="font-semibold text-slate-200 mb-3">Scope Summary</h3>
            <p className="text-slate-400 text-sm leading-relaxed">{job.analysis.scope_summary}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="card">
              <h3 className="font-semibold text-slate-200 mb-3 flex items-center gap-2">
                <ClipboardList className="w-4 h-4 text-brand-400" />
                Key Requirements
              </h3>
              <ul className="space-y-2">
                {job.analysis.key_requirements.map((r, i) => (
                  <li key={i} className="flex gap-2 text-sm">
                    <span className="w-5 h-5 rounded bg-brand-900/50 text-brand-300 flex items-center justify-center flex-shrink-0 text-xs font-bold">{i + 1}</span>
                    <span className="text-slate-400">{r}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="card">
              <h3 className="font-semibold text-slate-200 mb-3 flex items-center gap-2">
                <BarChart2 className="w-4 h-4 text-amber-400" />
                Evaluation Criteria
              </h3>
              <ul className="space-y-2">
                {job.analysis.evaluation_criteria.map((c, i) => (
                  <li key={i} className="flex gap-2 text-sm">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400 flex-shrink-0 mt-1.5" />
                    <span className="text-slate-400">{c}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {job.analysis.red_flags.length > 0 && (
            <div className="card border-red-800/30">
              <h3 className="font-semibold text-red-300 mb-3 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" />
                Red Flags & Risks
              </h3>
              <ul className="space-y-2">
                {job.analysis.red_flags.map((f, i) => (
                  <li key={i} className="flex gap-2 text-sm text-slate-400">
                    <AlertTriangle className="w-4 h-4 text-red-500 flex-shrink-0 mt-0.5" />
                    {f}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {job.synthesis && (
            <div className="card border-brand-800/30 bg-brand-900/10">
              <h3 className="font-semibold text-brand-300 mb-2">Win Strategy</h3>
              <p className="text-slate-300 text-sm font-medium italic">
                "{(job.synthesis as any).win_strategy_headline}"
              </p>
              {(job.synthesis as any).win_themes && (
                <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
                  {((job.synthesis as any).win_themes as any[]).map((t: any, i: number) => (
                    <div key={i} className="p-3 bg-slate-900/50 rounded-lg border border-slate-800">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-sm font-semibold text-slate-200">{t.theme}</span>
                        <span className={clsx('badge text-xs',
                          t.priority === 'high' ? 'bg-rose-900/50 text-rose-300' :
                          t.priority === 'medium' ? 'bg-amber-900/50 text-amber-300' :
                          'bg-slate-800 text-slate-400'
                        )}>{t.priority}</span>
                      </div>
                      <p className="text-xs text-slate-500">{t.rationale}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {tab === 'response' && job.response && (
        <div className="space-y-4 animate-fade-in">
          <div className="card">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-slate-200">Executive Summary</h3>
              <CopyButton text={job.response.executive_summary} />
            </div>
            <p className="text-slate-400 text-sm leading-relaxed whitespace-pre-line">
              {job.response.executive_summary}
            </p>
          </div>

          {job.response.sections.map((s, i) => (
            <SectionCard key={i} {...s} />
          ))}

          <ComplianceMatrix matrix={job.response.compliance_matrix} />
        </div>
      )}

      {tab === 'score' && job.score && (
        <ScoreCard score={job.score} />
      )}

      {job.error && (
        <div className="card border-red-800/50 bg-red-900/10">
          <div className="flex items-start gap-2 text-red-300">
            <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <div>
              <div className="font-semibold">Pipeline Error</div>
              <div className="text-sm text-red-400 mt-1">{job.error}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
