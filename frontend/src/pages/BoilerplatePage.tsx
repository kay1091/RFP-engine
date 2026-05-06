import { useState } from 'react'
import { Zap, Copy, Check, Loader2, RefreshCw } from 'lucide-react'
import { generateBoilerplate } from '../services/api'

const SECTIONS = [
  { value: 'executive_summary', label: 'Executive Summary', desc: 'Opening hook that frames the client\'s challenge and your solution' },
  { value: 'methodology', label: 'Technical Approach / Methodology', desc: 'Phased approach, tools, and delivery methodology' },
  { value: 'team', label: 'Team Qualifications', desc: 'Key personnel, relevant experience, and certifications' },
  { value: 'pricing', label: 'Pricing Approach', desc: 'Value-based pricing rationale and cost transparency' },
  { value: 'timeline', label: 'Project Timeline', desc: 'Phased milestones with deliverable dates' },
  { value: 'past_performance', label: 'Past Performance', desc: 'Relevant case studies and measurable outcomes' },
  { value: 'risk_management', label: 'Risk Management', desc: 'Risk identification, mitigation, and contingency planning' },
]

export default function BoilerplatePage() {
  const [sectionType, setSectionType] = useState('executive_summary')
  const [rfpContext, setRfpContext] = useState('')
  const [companyInfo, setCompanyInfo] = useState('')
  const [result, setResult] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState(false)

  const generate = async () => {
    if (!rfpContext.trim()) { setError('Please describe the RFP context'); return }
    if (!companyInfo.trim()) { setError('Please describe your company'); return }
    setError('')
    setLoading(true)
    try {
      const res = await generateBoilerplate({ section_type: sectionType, rfp_context: rfpContext, company_info: companyInfo })
      setResult(res.content)
    } catch (e: any) {
      setError(e.message || 'Generation failed')
    } finally {
      setLoading(false)
    }
  }

  const copy = () => {
    navigator.clipboard.writeText(result)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const selected = SECTIONS.find((s) => s.value === sectionType)

  return (
    <div className="max-w-3xl mx-auto animate-fade-in">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white flex items-center gap-2">
          <Zap className="w-6 h-6 text-amber-400" />
          Boilerplate Generator
        </h1>
        <p className="text-slate-400 text-sm mt-1">
          Instantly generate professional, customized boilerplate for any RFP section.
        </p>
      </div>

      <div className="space-y-5">
        {/* Section picker */}
        <div className="card">
          <h2 className="font-semibold text-slate-200 mb-3">Select Section</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {SECTIONS.map((s) => (
              <button
                key={s.value}
                onClick={() => setSectionType(s.value)}
                className={`text-left p-3 rounded-lg border transition-all ${
                  sectionType === s.value
                    ? 'border-brand-500 bg-brand-900/20'
                    : 'border-slate-800 bg-slate-800/30 hover:border-slate-700'
                }`}
              >
                <div className={`font-medium text-sm ${sectionType === s.value ? 'text-brand-300' : 'text-slate-300'}`}>
                  {s.label}
                </div>
                <div className="text-xs text-slate-600 mt-0.5">{s.desc}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Context inputs */}
        <div className="card space-y-4">
          <h2 className="font-semibold text-slate-200">Context</h2>

          <div>
            <label className="label">RFP Context *</label>
            <textarea
              className="input resize-none h-24"
              placeholder="e.g. Federal agency seeking IT modernization for legacy financial systems. Must support FedRAMP Moderate, 500 concurrent users, FISMA compliance..."
              value={rfpContext}
              onChange={(e) => setRfpContext(e.target.value)}
            />
          </div>

          <div>
            <label className="label">Your Company *</label>
            <textarea
              className="input resize-none h-20"
              placeholder="e.g. Acme Solutions — 12 years federal IT experience, FedRAMP certified, ISO 27001, past performance on 15+ DHS/DOD modernization projects..."
              value={companyInfo}
              onChange={(e) => setCompanyInfo(e.target.value)}
            />
          </div>
        </div>

        {error && (
          <div className="p-3 bg-red-900/30 border border-red-800 rounded-lg text-red-300 text-sm">{error}</div>
        )}

        <button onClick={generate} disabled={loading} className="btn-primary w-full justify-center py-3">
          {loading ? (
            <><Loader2 className="w-4 h-4 animate-spin" />Generating {selected?.label}...</>
          ) : (
            <><Zap className="w-4 h-4" />Generate {selected?.label}</>
          )}
        </button>

        {/* Result */}
        {result && (
          <div className="card animate-slide-in">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-slate-200">{selected?.label}</h3>
              <div className="flex gap-2">
                <button onClick={generate} disabled={loading} className="btn-secondary py-1.5 text-xs">
                  <RefreshCw className="w-3 h-3" />Regenerate
                </button>
                <button onClick={copy} className="btn-secondary py-1.5 text-xs">
                  {copied ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  {copied ? 'Copied!' : 'Copy'}
                </button>
              </div>
            </div>
            <div className="text-sm text-slate-400 leading-relaxed whitespace-pre-line bg-slate-800/50 rounded-lg p-4">
              {result}
            </div>
            <div className="mt-2 text-xs text-slate-600 text-right">
              {result.split(' ').length} words
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
