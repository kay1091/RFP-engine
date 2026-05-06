import clsx from 'clsx'
import { CheckCircle2, XCircle, AlertCircle } from 'lucide-react'
import type { RequirementCoverage } from '../types'

interface Props {
  matrix: RequirementCoverage[]
}

export default function ComplianceMatrix({ matrix }: Props) {
  const covered = matrix.filter((r) => r.covered).length
  const rate = matrix.length > 0 ? (covered / matrix.length) * 100 : 0

  return (
    <div className="card space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-slate-200">Compliance Matrix</h3>
        <div className="flex items-center gap-3">
          <span className="text-sm text-slate-400">
            {covered}/{matrix.length} requirements covered
          </span>
          <span className={clsx(
            'badge text-sm font-bold px-3 py-1',
            rate >= 90 ? 'bg-emerald-900/50 text-emerald-300' :
            rate >= 70 ? 'bg-amber-900/50 text-amber-300' :
            'bg-red-900/50 text-red-300'
          )}>{Math.round(rate)}%</span>
        </div>
      </div>

      <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
        <div
          className={clsx('h-full rounded-full transition-all duration-700',
            rate >= 90 ? 'bg-emerald-500' : rate >= 70 ? 'bg-amber-500' : 'bg-red-500'
          )}
          style={{ width: `${rate}%` }}
        />
      </div>

      <div className="space-y-2 max-h-80 overflow-y-auto">
        {matrix.map((r, i) => (
          <div
            key={i}
            className={clsx(
              'flex items-start gap-3 p-3 rounded-lg text-sm',
              r.covered ? 'bg-emerald-900/10 border border-emerald-800/20' : 'bg-red-900/10 border border-red-800/20'
            )}
          >
            {r.covered ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
            ) : (
              <XCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
            )}
            <div className="flex-1 min-w-0">
              <span className="text-slate-300">{r.requirement}</span>
              {r.section && (
                <span className="ml-2 text-xs text-slate-600">→ {r.section}</span>
              )}
            </div>
            {r.covered && (
              <span className="text-xs text-emerald-600 flex-shrink-0">
                {Math.round(r.confidence * 100)}%
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
