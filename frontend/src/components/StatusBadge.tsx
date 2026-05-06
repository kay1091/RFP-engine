import clsx from 'clsx'
import { Loader2 } from 'lucide-react'
import type { RFPStatus } from '../types'

const STATUS_CONFIG: Record<RFPStatus, { label: string; color: string; spinning?: boolean }> = {
  uploaded: { label: 'Uploaded', color: 'bg-slate-800 text-slate-300' },
  analyzing: { label: 'Analyzing', color: 'bg-blue-900/50 text-blue-300', spinning: true },
  researching: { label: 'Researching', color: 'bg-cyan-900/50 text-cyan-300', spinning: true },
  synthesizing: { label: 'Synthesizing', color: 'bg-amber-900/50 text-amber-300', spinning: true },
  generating: { label: 'Generating', color: 'bg-purple-900/50 text-purple-300', spinning: true },
  scoring: { label: 'Scoring', color: 'bg-rose-900/50 text-rose-300', spinning: true },
  complete: { label: 'Complete', color: 'bg-emerald-900/50 text-emerald-300' },
  error: { label: 'Error', color: 'bg-red-900/50 text-red-300' },
}

export default function StatusBadge({ status }: { status: RFPStatus }) {
  const cfg = STATUS_CONFIG[status]
  return (
    <span className={clsx('badge gap-1.5', cfg.color)}>
      {cfg.spinning && <Loader2 className="w-3 h-3 animate-spin" />}
      {cfg.label}
    </span>
  )
}
