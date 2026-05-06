import clsx from 'clsx'
import { TrendingUp, Target, Zap, AlertTriangle, CheckCircle2, Shield } from 'lucide-react'
import type { ResponseScore } from '../types'

interface Props {
  score: ResponseScore
}

function ScoreRing({ value, size = 80 }: { value: number; size?: number }) {
  const r = (size - 8) / 2
  const circ = 2 * Math.PI * r
  const fill = (value / 100) * circ
  const color = value >= 80 ? '#34d399' : value >= 60 ? '#fbbf24' : '#f87171'

  return (
    <svg width={size} height={size} className="transform -rotate-90">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#1e293b" strokeWidth={8} />
      <circle
        cx={size / 2} cy={size / 2} r={r} fill="none"
        stroke={color} strokeWidth={8}
        strokeDasharray={`${fill} ${circ - fill}`}
        strokeLinecap="round"
        style={{ transition: 'stroke-dasharray 1s ease' }}
      />
    </svg>
  )
}

function DimBar({ name, score, feedback, suggestions }: {
  name: string; score: number; feedback: string; suggestions: string[]
}) {
  const color = score >= 80 ? 'bg-emerald-500' : score >= 60 ? 'bg-amber-500' : 'bg-red-500'
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-slate-300">{name}</span>
        <span className={clsx(
          'text-sm font-bold',
          score >= 80 ? 'text-emerald-400' : score >= 60 ? 'text-amber-400' : 'text-red-400'
        )}>{score}</span>
      </div>
      <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
        <div
          className={clsx('h-full rounded-full transition-all duration-700', color)}
          style={{ width: `${score}%` }}
        />
      </div>
      <p className="text-xs text-slate-500">{feedback}</p>
      {suggestions.length > 0 && (
        <ul className="space-y-0.5">
          {suggestions.map((s, i) => (
            <li key={i} className="text-xs text-slate-600 flex gap-1.5">
              <span className="text-brand-500 flex-shrink-0">→</span>{s}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

const STRENGTH_COLORS = {
  strong: 'border-l-emerald-500 bg-emerald-900/10',
  moderate: 'border-l-amber-500 bg-amber-900/10',
  weak: 'border-l-red-500 bg-red-900/10',
}

export default function ScoreCard({ score }: Props) {
  return (
    <div className="space-y-6 animate-fade-in">
      {/* Hero scores */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card flex flex-col items-center gap-3">
          <div className="relative">
            <ScoreRing value={score.overall_score} size={100} />
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-2xl font-bold text-white">{Math.round(score.overall_score)}</span>
            </div>
          </div>
          <div className="text-center">
            <div className="text-sm font-semibold text-slate-300">Overall Quality</div>
            <div className="text-xs text-slate-500">out of 100</div>
          </div>
        </div>

        <div className="card flex flex-col items-center gap-3">
          <div className="relative">
            <ScoreRing value={score.win_probability} size={100} />
            <div className="absolute inset-0 flex items-center justify-center">
              <span className="text-2xl font-bold text-white">{Math.round(score.win_probability)}%</span>
            </div>
          </div>
          <div className="text-center">
            <div className="text-sm font-semibold text-slate-300">Win Probability</div>
            <div className="text-xs text-slate-500">estimated likelihood</div>
          </div>
        </div>

        <div className="card space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-300">
            <TrendingUp className="w-4 h-4 text-brand-400" />
            Top Priorities
          </div>
          <ul className="space-y-2">
            {score.improvement_priorities.map((p, i) => (
              <li key={i} className="flex gap-2 text-xs">
                <span className="w-5 h-5 rounded bg-rose-900/50 text-rose-300 flex items-center justify-center flex-shrink-0 font-bold">
                  {i + 1}
                </span>
                <span className="text-slate-400">{p}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Dimension breakdown */}
      <div className="card">
        <h3 className="font-semibold text-slate-200 mb-4 flex items-center gap-2">
          <Target className="w-4 h-4 text-brand-400" />
          Score Breakdown
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {score.dimensions.map((d) => (
            <DimBar key={d.name} {...d} />
          ))}
        </div>
      </div>

      {/* Competitive edges */}
      <div className="card">
        <h3 className="font-semibold text-slate-200 mb-4 flex items-center gap-2">
          <Zap className="w-4 h-4 text-amber-400" />
          Competitive Edge Pillars
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {score.competitive_edges.map((e, i) => (
            <div key={i} className={clsx('border-l-4 pl-4 py-2 rounded-r-lg', STRENGTH_COLORS[e.strength])}>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-sm font-semibold text-slate-200">{e.pillar}</span>
                <span className={clsx('badge',
                  e.strength === 'strong' ? 'bg-emerald-900/50 text-emerald-300' :
                  e.strength === 'moderate' ? 'bg-amber-900/50 text-amber-300' :
                  'bg-red-900/50 text-red-300'
                )}>{e.strength}</span>
              </div>
              <p className="text-xs text-slate-400">{e.description}</p>
              <p className="text-xs text-slate-600 mt-1 italic">{e.evidence}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Key differentiators */}
      <div className="card">
        <h3 className="font-semibold text-slate-200 mb-4 flex items-center gap-2">
          <Shield className="w-4 h-4 text-emerald-400" />
          Key Differentiators
        </h3>
        <div className="space-y-2">
          {score.key_differentiators.map((d, i) => (
            <div key={i} className="flex items-start gap-3 p-3 bg-emerald-900/10 border border-emerald-800/30 rounded-lg">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0 mt-0.5" />
              <span className="text-sm text-slate-300">{d}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
