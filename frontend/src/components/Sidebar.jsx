import { Brain, Wifi, WifiOff, Layers, Settings } from 'lucide-react'
import { DocumentUpload } from './DocumentUpload'
import { ModelSelector } from './ModelSelector'

function StatusDot({ ok }) {
  return (
    <span
      className={`inline-block w-2 h-2 rounded-full ${ok ? 'bg-emerald-400' : 'bg-red-400'}`}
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

export function Sidebar({ health, docs, selectedModel, onModelChange, onNavigate }) {
  const ollamaOk = health?.ollama_connected ?? false

  return (
    <aside className="w-64 shrink-0 flex flex-col bg-slate-900 border-r border-slate-700/60">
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
            {ollamaOk
              ? <Wifi size={12} className="text-emerald-400" />
              : <WifiOff size={12} className="text-red-400" />}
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

      {/* Spacer */}
      <div className="flex-1" />

      {/* Settings nav */}
      <div className="px-4 py-4 border-t border-slate-700/60">
        <button
          onClick={() => onNavigate('settings')}
          className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors text-sm"
        >
          <Settings size={15} />
          Settings &amp; Knowledge Base
        </button>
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
