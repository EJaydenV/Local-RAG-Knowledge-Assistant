import { useState } from 'react'
import { X, BrainCircuit, CheckCircle, Loader } from 'lucide-react'
import { ingestText } from '../services/api'

export function LearnInput({ onClose, onLearned }) {
  const [text, setText] = useState('')
  const [label, setLabel] = useState('')
  const [status, setStatus] = useState('idle') // idle | loading | success | error
  const [errorMsg, setErrorMsg] = useState('')

  const handleLearn = async () => {
    const trimmed = text.trim()
    if (!trimmed) return
    setStatus('loading')
    try {
      await ingestText(trimmed, label.trim() || undefined)
      setStatus('success')
      onLearned?.()
      setTimeout(() => {
        setText('')
        setLabel('')
        setStatus('idle')
        onClose()
      }, 1500)
    } catch (err) {
      setErrorMsg(err?.response?.data?.detail ?? 'Failed to learn this text.')
      setStatus('error')
    }
  }

  return (
    <div className="border-t border-slate-700/60 bg-slate-800/60 px-4 pt-3 pb-3 space-y-2">
      <div className="flex items-center justify-between mb-1">
        <span className="flex items-center gap-1.5 text-xs font-semibold text-sky-400">
          <BrainCircuit size={13} />
          Teach the assistant
        </span>
        <button onClick={onClose} className="text-slate-500 hover:text-slate-300 transition-colors">
          <X size={14} />
        </button>
      </div>

      <input
        type="text"
        value={label}
        onChange={(e) => setLabel(e.target.value)}
        placeholder="Label (optional, e.g. 'Meeting notes')"
        className="w-full bg-slate-700/60 border border-slate-600 rounded-lg px-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-sky-500/60 focus:ring-1 focus:ring-sky-500/30"
      />

      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Paste any text here — notes, facts, articles, code... The assistant will remember it."
        rows={4}
        className="w-full resize-none bg-slate-700/60 border border-slate-600 rounded-lg px-3 py-2 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-sky-500/60 focus:ring-1 focus:ring-sky-500/30 leading-relaxed"
      />

      {status === 'error' && (
        <p className="text-xs text-red-400">{errorMsg}</p>
      )}

      <div className="flex justify-end">
        <button
          onClick={handleLearn}
          disabled={!text.trim() || status === 'loading' || status === 'success'}
          className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:bg-slate-700 disabled:text-slate-500 text-white text-xs font-medium transition-colors"
        >
          {status === 'loading' && <Loader size={12} className="animate-spin" />}
          {status === 'success' && <CheckCircle size={12} className="text-emerald-400" />}
          {status === 'success' ? 'Learned!' : status === 'loading' ? 'Learning…' : 'Add to knowledge base'}
        </button>
      </div>
    </div>
  )
}
