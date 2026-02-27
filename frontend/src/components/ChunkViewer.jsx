import { useState } from 'react'
import { ChevronDown, ChevronRight, Database } from 'lucide-react'
import { ConfidenceBar } from './ConfidenceBar'

export function ChunkViewer({ chunks }) {
  const [panelOpen, setPanelOpen] = useState(false)
  const [openIndex, setOpenIndex] = useState(null)

  if (!chunks?.length) return null

  return (
    <div className="mt-3 rounded-lg border border-slate-700 overflow-hidden text-sm">
      {/* Panel toggle */}
      <button
        onClick={() => setPanelOpen((o) => !o)}
        className="w-full flex items-center justify-between px-3 py-2 bg-slate-800 hover:bg-slate-700/60 text-slate-300 transition-colors"
      >
        <span className="flex items-center gap-2">
          <Database size={13} className="text-sky-400" />
          <span className="font-medium text-xs uppercase tracking-wide">
            {chunks.length} retrieved context chunk{chunks.length !== 1 ? 's' : ''}
          </span>
        </span>
        {panelOpen ? (
          <ChevronDown size={13} className="text-slate-500" />
        ) : (
          <ChevronRight size={13} className="text-slate-500" />
        )}
      </button>

      {panelOpen && (
        <div className="divide-y divide-slate-700/60 bg-slate-900/50">
          {chunks.map((chunk, i) => (
            <div key={i}>
              {/* Chunk header row */}
              <button
                onClick={() => setOpenIndex(openIndex === i ? null : i)}
                className="w-full flex items-start gap-3 px-3 py-2.5 hover:bg-slate-800/60 transition-colors text-left"
              >
                <span className="shrink-0 mt-0.5 w-5 h-5 flex items-center justify-center rounded bg-slate-700 text-[10px] font-mono text-slate-400">
                  {i + 1}
                </span>
                <div className="flex-1 min-w-0 space-y-1">
                  <p className="text-xs text-slate-400 truncate">
                    <span className="text-slate-300 font-medium">{chunk.filename}</span>
                    {' · '}chunk {chunk.chunk_index}
                  </p>
                  <ConfidenceBar score={chunk.similarity_score} />
                </div>
                {openIndex === i ? (
                  <ChevronDown size={11} className="shrink-0 text-slate-500 mt-1" />
                ) : (
                  <ChevronRight size={11} className="shrink-0 text-slate-500 mt-1" />
                )}
              </button>

              {/* Chunk content */}
              {openIndex === i && (
                <div className="px-4 pb-3 pt-1">
                  <pre className="text-xs text-slate-300 whitespace-pre-wrap font-sans leading-relaxed bg-slate-800/80 rounded-md p-3 max-h-52 overflow-y-auto border border-slate-700/50">
                    {chunk.content}
                  </pre>
                  <p className="mt-1.5 text-[10px] text-slate-600 font-mono">
                    chars {chunk.start_char}–{chunk.end_char}
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
