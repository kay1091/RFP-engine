import { useState, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { Upload, FileText, X, ChevronDown, ChevronUp, Sparkles } from 'lucide-react'
import clsx from 'clsx'
import { uploadRFP, processRFP } from '../services/api'

const SECTION_TYPES = [
  'Government IT Modernization',
  'Cloud Migration',
  'Cybersecurity Services',
  'Professional Services',
  'Software Development',
  'Data Analytics',
  'Managed Services',
  'Other',
]

export default function UploadPage() {
  const navigate = useNavigate()
  const fileRef = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>(null)
  const [dragging, setDragging] = useState(false)
  const [companyName, setCompanyName] = useState('')
  const [companyDesc, setCompanyDesc] = useState('')
  const [focusAreas, setFocusAreas] = useState<string[]>([])
  const [showAdvanced, setShowAdvanced] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setDragging(false)
    const f = e.dataTransfer.files[0]
    if (f) setFile(f)
  }, [])

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) setFile(e.target.files[0])
  }

  const toggleFocus = (area: string) => {
    setFocusAreas((prev) =>
      prev.includes(area) ? prev.filter((a) => a !== area) : [...prev, area]
    )
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!file) { setError('Please select an RFP file'); return }
    if (!companyName.trim()) { setError('Please enter your company name'); return }

    setLoading(true)
    setError('')

    try {
      const uploaded = await uploadRFP(file)
      await processRFP(uploaded.id, {
        company_name: companyName,
        company_description: companyDesc || `${companyName} provides professional services`,
        focus_areas: focusAreas.length > 0 ? focusAreas : undefined,
      })
      navigate(`/rfp/${uploaded.id}`)
    } catch (err: any) {
      setError(err.message || 'Upload failed. Please try again.')
      setLoading(false)
    }
  }

  return (
    <div className="max-w-2xl mx-auto animate-fade-in">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">Upload New RFP</h1>
        <p className="text-slate-400 text-sm mt-1">
          The AI pipeline will analyze, research, synthesize, generate, and score your response automatically.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* File drop zone */}
        <div
          onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          onClick={() => fileRef.current?.click()}
          className={clsx(
            'border-2 border-dashed rounded-xl p-10 flex flex-col items-center gap-3 cursor-pointer transition-all duration-200',
            dragging ? 'border-brand-500 bg-brand-900/20' :
            file ? 'border-emerald-600 bg-emerald-900/10' :
            'border-slate-700 hover:border-slate-600 bg-slate-900/50'
          )}
        >
          <input ref={fileRef} type="file" accept=".pdf,.docx,.txt,.doc" onChange={onFileChange} className="hidden" />
          {file ? (
            <>
              <FileText className="w-10 h-10 text-emerald-400" />
              <div className="text-center">
                <div className="font-semibold text-emerald-300">{file.name}</div>
                <div className="text-xs text-slate-500 mt-0.5">{(file.size / 1024).toFixed(1)} KB</div>
              </div>
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); setFile(null) }}
                className="flex items-center gap-1 text-xs text-slate-500 hover:text-red-400 transition-colors"
              >
                <X className="w-3 h-3" /> Remove
              </button>
            </>
          ) : (
            <>
              <Upload className="w-10 h-10 text-slate-600" />
              <div className="text-center">
                <div className="text-slate-300 font-medium">Drop your RFP here</div>
                <div className="text-xs text-slate-600 mt-1">PDF, DOCX, or TXT · Any size</div>
              </div>
              <span className="text-xs text-brand-400 font-medium">Browse files</span>
            </>
          )}
        </div>

        {/* Company info */}
        <div className="card space-y-4">
          <h2 className="font-semibold text-slate-200">Your Company</h2>

          <div>
            <label className="label">Company Name *</label>
            <input
              className="input"
              placeholder="Acme Solutions Inc."
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              required
            />
          </div>

          <div>
            <label className="label">Company Description</label>
            <textarea
              className="input resize-none h-20"
              placeholder="We are a leading provider of cloud-native software solutions specializing in federal government digital transformation..."
              value={companyDesc}
              onChange={(e) => setCompanyDesc(e.target.value)}
            />
          </div>
        </div>

        {/* Advanced options */}
        <div className="card">
          <button
            type="button"
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="flex items-center justify-between w-full text-slate-300 hover:text-white transition-colors"
          >
            <span className="font-medium text-sm">Advanced Options</span>
            {showAdvanced ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>

          {showAdvanced && (
            <div className="mt-4 space-y-4 animate-slide-in">
              <div>
                <label className="label">Focus Areas (optional)</label>
                <p className="text-xs text-slate-600 mb-2">Tell the AI which areas to emphasize in the response</p>
                <div className="flex flex-wrap gap-2">
                  {SECTION_TYPES.map((area) => (
                    <button
                      key={area}
                      type="button"
                      onClick={() => toggleFocus(area)}
                      className={clsx(
                        'px-3 py-1 rounded-full text-xs font-medium border transition-colors',
                        focusAreas.includes(area)
                          ? 'bg-brand-600/30 border-brand-500 text-brand-300'
                          : 'bg-slate-800 border-slate-700 text-slate-400 hover:border-slate-600'
                      )}
                    >
                      {area}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {error && (
          <div className="p-3 bg-red-900/30 border border-red-800 rounded-lg text-red-300 text-sm">
            {error}
          </div>
        )}

        <button type="submit" disabled={loading || !file} className="btn-primary w-full justify-center py-3">
          {loading ? (
            <>
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              Starting AI Pipeline...
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" />
              Analyze & Generate Response
            </>
          )}
        </button>

        <p className="text-xs text-slate-600 text-center">
          The full pipeline takes 2–4 minutes. You'll see real-time progress updates.
        </p>
      </form>
    </div>
  )
}
