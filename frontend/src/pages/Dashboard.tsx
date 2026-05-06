import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { FilePlus, FileText, TrendingUp, Clock, Trophy, AlertTriangle } from 'lucide-react'
import { listRFPs } from '../services/api'
import type { RFPSummary } from '../types'
import StatusBadge from '../components/StatusBadge'

function StatCard({ label, value, sub, color }: {
  label: string; value: string | number; sub?: string; color?: string
}) {
  return (
    <div className="card">
      <div className={`text-3xl font-bold mb-1 ${color ?? 'text-white'}`}>{value}</div>
      <div className="text-sm font-medium text-slate-300">{label}</div>
      {sub && <div className="text-xs text-slate-600 mt-0.5">{sub}</div>}
    </div>
  )
}

export default function Dashboard() {
  const [rfps, setRfps] = useState<RFPSummary[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    listRFPs().then(setRfps).finally(() => setLoading(false))
    const interval = setInterval(() => listRFPs().then(setRfps), 5000)
    return () => clearInterval(interval)
  }, [])

  const complete = rfps.filter((r) => r.status === 'complete')
  const inProgress = rfps.filter((r) => !['complete', 'error', 'uploaded'].includes(r.status))
  const avgScore = complete.length > 0
    ? Math.round(complete.reduce((a, r) => a + (r.overall_score ?? 0), 0) / complete.length)
    : '—'
  const avgWin = complete.length > 0
    ? Math.round(complete.reduce((a, r) => a + (r.win_probability ?? 0), 0) / complete.length)
    : '—'

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white">Bid Intelligence Dashboard</h1>
          <p className="text-slate-400 text-sm mt-0.5">Track and manage all your RFP responses</p>
        </div>
        <Link to="/upload" className="btn-primary">
          <FilePlus className="w-4 h-4" />
          New RFP
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Total RFPs" value={rfps.length} sub="all time" />
        <StatCard label="In Progress" value={inProgress.length} sub="being processed" color="text-brand-400" />
        <StatCard label="Avg Quality Score" value={avgScore !== '—' ? `${avgScore}/100` : '—'} sub="completed bids" color="text-emerald-400" />
        <StatCard label="Avg Win Probability" value={avgWin !== '—' ? `${avgWin}%` : '—'} sub="completed bids" color="text-amber-400" />
      </div>

      {/* RFP Table */}
      <div className="card">
        <h2 className="font-semibold text-slate-200 mb-4">Recent RFPs</h2>

        {loading ? (
          <div className="text-center py-12 text-slate-600">Loading...</div>
        ) : rfps.length === 0 ? (
          <div className="text-center py-16">
            <FileText className="w-12 h-12 text-slate-700 mx-auto mb-3" />
            <p className="text-slate-500 font-medium">No RFPs yet</p>
            <p className="text-slate-700 text-sm mb-4">Upload your first RFP to get started</p>
            <Link to="/upload" className="btn-primary inline-flex">
              <FilePlus className="w-4 h-4" />
              Upload RFP
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-800">
                  <th className="text-left py-2 px-3 text-slate-500 font-medium">Project</th>
                  <th className="text-left py-2 px-3 text-slate-500 font-medium">Client</th>
                  <th className="text-left py-2 px-3 text-slate-500 font-medium">Status</th>
                  <th className="text-left py-2 px-3 text-slate-500 font-medium">Score</th>
                  <th className="text-left py-2 px-3 text-slate-500 font-medium">Win %</th>
                  <th className="text-left py-2 px-3 text-slate-500 font-medium">Created</th>
                  <th></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/50">
                {rfps.map((rfp) => (
                  <tr key={rfp.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 px-3">
                      <div className="font-medium text-slate-200 truncate max-w-xs">
                        {rfp.title ?? rfp.filename}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-slate-400">{rfp.client ?? '—'}</td>
                    <td className="py-3 px-3">
                      <StatusBadge status={rfp.status} />
                    </td>
                    <td className="py-3 px-3">
                      {rfp.overall_score != null ? (
                        <span className={
                          rfp.overall_score >= 80 ? 'text-emerald-400 font-bold' :
                          rfp.overall_score >= 60 ? 'text-amber-400 font-bold' :
                          'text-red-400 font-bold'
                        }>{Math.round(rfp.overall_score)}</span>
                      ) : '—'}
                    </td>
                    <td className="py-3 px-3">
                      {rfp.win_probability != null ? (
                        <span className="text-slate-300 font-medium">{Math.round(rfp.win_probability)}%</span>
                      ) : '—'}
                    </td>
                    <td className="py-3 px-3 text-slate-600">
                      {new Date(rfp.created_at).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-3">
                      <Link
                        to={`/rfp/${rfp.id}`}
                        className="text-brand-400 hover:text-brand-300 font-medium text-xs"
                      >
                        View →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Quick tip */}
      <div className="card border-brand-800/50 bg-brand-900/10">
        <div className="flex items-start gap-3">
          <Trophy className="w-5 h-5 text-brand-400 flex-shrink-0 mt-0.5" />
          <div>
            <div className="text-sm font-semibold text-brand-300 mb-1">Pro Tip</div>
            <p className="text-sm text-slate-400">
              Upload an RFP document (PDF, DOCX, or TXT). The AI pipeline will automatically analyze requirements,
              research the competitive landscape, synthesize a win strategy, generate your response, and score
              it — all in one click.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
