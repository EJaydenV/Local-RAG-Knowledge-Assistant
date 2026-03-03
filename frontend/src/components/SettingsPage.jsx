import { ArrowLeft, Database, Cpu, Activity, Layers, Wifi, WifiOff } from 'lucide-react'
import { DocumentList } from './DocumentList'
import { ModelSelector } from './ModelSelector'

function Section({ icon: Icon, title, children }) {
  return (
    <div className="bg-slate-800/50 rounded-xl border border-slate-700/60 overflow-hidden">
      <div className="flex items-center gap-2 px-5 py-3.5 border-b border-slate-700/60 bg-slate-800/80">
        <Icon size={14} className="text-sky-400" />
        <h2 className="text-sm font-semibold text-slate-200">{title}</h2>
      </div>
      <div className="px-5 py-4">{children}</div>
    </div>
  )
}

export function SettingsPage({ health, docs, selectedModel, onModelChange, onBack }) {
  const ollamaOk = health?.ollama_connected ?? false

  return (
    <div className="flex flex-col h-full bg-slate-900">
      {/* Header */}
      <div className="flex items-center gap-3 px-6 py-4 border-b border-slate-700/60 bg-slate-900/80 backdrop-blur shrink-0">
        <button
          onClick={onBack}
          className="flex items-center gap-1.5 text-sm text-slate-400 hover:text-slate-200 transition-colors"
        >
          <ArrowLeft size={16} />
          Back to Chat
        </button>
        <span className="text-slate-700">·</span>
        <h1 className="text-base font-semibold text-slate-200">Settings</h1>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-6 py-6 space-y-4 max-w-2xl w-full mx-auto">

        {/* System Status */}
        <Section icon={Activity} title="System Status">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-sm text-slate-400">
                {ollamaOk
                  ? <Wifi size={13} className="text-emerald-400" />
                  : <WifiOff size={13} className="text-red-400" />}
                Ollama
              </span>
              <span className={`text-sm font-medium ${ollamaOk ? 'text-emerald-400' : 'text-red-400'}`}>
                {ollamaOk ? 'Connected' : 'Offline'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-sm text-slate-400">
                <Layers size={13} className="text-sky-400" />
                Vector index
              </span>
              <span className="text-sm text-slate-400 font-mono">
                {health?.indexed_chunks?.toLocaleString() ?? '—'} vectors
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-sm text-slate-400">
                <Database size={13} className="text-sky-400" />
                Documents
              </span>
              <span className="text-sm text-slate-400 font-mono">
                {docs.documents.length} indexed
              </span>
            </div>
          </div>
        </Section>

        {/* Model */}
        <Section icon={Cpu} title="LLM Model">
          <ModelSelector
            models={health?.available_models ?? []}
            value={selectedModel}
            onChange={onModelChange}
          />
          {!ollamaOk && (
            <p className="mt-2 text-xs text-amber-500/80">
              Start Ollama and pull a model to enable generation.
            </p>
          )}
        </Section>

        {/* Knowledge Base */}
        <Section icon={Database} title="Knowledge Base">
          {docs.documents.length === 0 ? (
            <p className="text-sm text-slate-500 text-center py-4">
              No documents indexed yet.
            </p>
          ) : (
            <DocumentList documents={docs.documents} onRemove={docs.remove} />
          )}
          {docs.error && (
            <p className="mt-2 text-xs text-red-400">{docs.error}</p>
          )}
        </Section>

      </div>
    </div>
  )
}
