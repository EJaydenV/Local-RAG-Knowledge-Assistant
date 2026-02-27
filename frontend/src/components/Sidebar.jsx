import { Brain, Wifi, WifiOff, Layers } from 'lucide-react'
import { DocumentUpload } from './DocumentUpload'
import { DocumentList } from './DocumentList'
import { ModelSelector } from './ModelSelector'

function StatusDot({ ok }) {
  return (
    <span
      className={`inline-block w-2 h-2 rounded-full ${
        ok ? 'bg-emerald-400' : 'bg-red-400'
      }`}
    />
  )
}

function SectionTitle({ children }) {
  return (
    <h3 className="text-[10px] font-semibold uppercase tracking-widest text-slate-500 mb-2">
      {children}
    </h3>
  )
}

export function Sidebar({ health, docs, selectedModel, onModelChange }) {
  const ollamaOk = health?.ollama_connected ?? false

  return (
    <aside className="w-72 shrink-0 flex flex-col bg-slate-900 border-r border-slate-700/60 overflow-y-auto">
      {/* Logo */}
      <div className="px-4 pt-5 pb-4 border-b border-slate-700/60">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-sky-600 flex items-center justify-center shadow">
            <Brain size={16} className="text-white" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-100 leading-tight">RAG Assistant</p>
            <p className="text-[10px] text-slate-500">Local · Offline · Private</p>
          </div>
        </div>
      </div>

      {/* Status */}
      <div className="px-4 py-3 border-b border-slate-700/60 space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-xs text-slate-400 flex items-center gap-1.5">
            {ollamaOk ? <Wifi size={12} className="text-emerald-400" /> : <WifiOff size={12} className="text-red-400" />}
            Ollama
          </span>
          <span className={`text-[11px] font-medium ${ollamaOk ? 'text-emerald-400' : 'text-red-400'}`}>
            {ollamaOk ? 'Connected' : 'Offline'}
          </span>
        </div>
        {health && (
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-400 flex items-center gap-1.5">
              <Layers size={12} className="text-sky-400" />
              Index
            </span>
            <span className="text-[11px] text-slate-400 font-mono">
              {health.indexed_chunks.toLocaleString()} vectors
            </span>
          </div>
        )}
      </div>

      {/* Model selector */}
      <div className="px-4 py-4 border-b border-slate-700/60">
        <SectionTitle>LLM Model</SectionTitle>
        <ModelSelector
          models={health?.available_models ?? []}
          value={selectedModel}
          onChange={onModelChange}
        />
        {!ollamaOk && (
          <p className="mt-2 text-[11px] text-amber-500/80">
            Start Ollama and pull a model to enable generation.
          </p>
        )}
      </div>

      {/* Upload */}
      <div className="px-4 py-4 border-b border-slate-700/60">
        <SectionTitle>Add Documents</SectionTitle>
        <DocumentUpload
          onUpload={docs.upload}
          uploading={docs.uploading}
          progress={docs.uploadProgress}
        />
        {docs.error && (
          <p className="mt-2 text-[11px] text-red-400">{docs.error}</p>
        )}
      </div>

      {/* Document list */}
      <div className="px-4 py-4 flex-1">
        <SectionTitle>
          Knowledge Base{' '}
          {docs.documents.length > 0 && (
            <span className="text-slate-600 normal-case">({docs.documents.length})</span>
          )}
        </SectionTitle>
        <DocumentList documents={docs.documents} onRemove={docs.remove} />
      </div>

      {/* Footer */}
      <div className="px-4 py-3 border-t border-slate-700/60">
        <p className="text-[10px] text-slate-700 text-center">
          No API keys · No telemetry · 100% local
        </p>
      </div>
    </aside>
  )
}
