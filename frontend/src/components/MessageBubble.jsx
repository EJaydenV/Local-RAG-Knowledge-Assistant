import ReactMarkdown from 'react-markdown'
import { AlertCircle, Bot, User, Clock } from 'lucide-react'
import { ChunkViewer } from './ChunkViewer'

function TimingBadge({ label, ms }) {
  return (
    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-700/60 text-[10px] text-slate-400 font-mono">
      {label} {ms.toFixed(0)}ms
    </span>
  )
}

export function MessageBubble({ message }) {
  const { role, content, chunks, timings, modelUsed } = message

  if (role === 'user') {
    return (
      <div className="flex justify-end">
        <div className="flex items-start gap-2 max-w-[80%]">
          <div className="bg-sky-600 text-white rounded-2xl rounded-tr-sm px-4 py-2.5 text-sm leading-relaxed shadow">
            {content}
          </div>
          <span className="shrink-0 mt-1 w-7 h-7 rounded-full bg-sky-700 flex items-center justify-center">
            <User size={14} className="text-white" />
          </span>
        </div>
      </div>
    )
  }

  if (role === 'error') {
    return (
      <div className="flex justify-start">
        <div className="flex items-start gap-2 max-w-[80%]">
          <span className="shrink-0 mt-1 w-7 h-7 rounded-full bg-red-900 flex items-center justify-center">
            <AlertCircle size={14} className="text-red-400" />
          </span>
          <div className="bg-red-900/40 border border-red-800/50 text-red-300 rounded-2xl rounded-tl-sm px-4 py-2.5 text-sm">
            {content}
          </div>
        </div>
      </div>
    )
  }

  // assistant
  return (
    <div className="flex justify-start">
      <div className="flex items-start gap-2 max-w-[90%] w-full">
        <span className="shrink-0 mt-1 w-7 h-7 rounded-full bg-slate-700 flex items-center justify-center">
          <Bot size={14} className="text-sky-400" />
        </span>

        <div className="flex-1 min-w-0">
          {/* Answer */}
          <div className="bg-slate-800 rounded-2xl rounded-tl-sm px-4 py-3 text-sm text-slate-200 leading-relaxed shadow">
            <ReactMarkdown
              components={{
                p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
                ul: ({ children }) => <ul className="list-disc list-inside mb-2 space-y-1">{children}</ul>,
                ol: ({ children }) => <ol className="list-decimal list-inside mb-2 space-y-1">{children}</ol>,
                code: ({ inline, children }) =>
                  inline ? (
                    <code className="bg-slate-700 px-1 rounded text-sky-300 text-xs font-mono">{children}</code>
                  ) : (
                    <pre className="bg-slate-900 rounded-md p-3 overflow-x-auto text-xs font-mono text-slate-300 my-2">
                      <code>{children}</code>
                    </pre>
                  ),
                strong: ({ children }) => <strong className="text-slate-100 font-semibold">{children}</strong>,
              }}
            >
              {content}
            </ReactMarkdown>
          </div>

          {/* Timing & model info */}
          {timings && (
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5 px-1">
              <Clock size={10} className="text-slate-600" />
              <TimingBadge label="retrieve" ms={timings.retrieval} />
              <TimingBadge label="generate" ms={timings.generation} />
              <TimingBadge label="total" ms={timings.total} />
              {modelUsed && (
                <span className="text-[10px] text-slate-600 font-mono ml-1">
                  via {modelUsed}
                </span>
              )}
            </div>
          )}

          {/* Retrieved chunks */}
          <ChunkViewer chunks={chunks} />
        </div>
      </div>
    </div>
  )
}
