import { useEffect, useRef, useState } from 'react'
import { Send, Trash2, BookOpen } from 'lucide-react'
import { MessageBubble } from './MessageBubble'

function TypingIndicator() {
  return (
    <div className="flex justify-start">
      <div className="flex items-center gap-2">
        <span className="w-7 h-7 rounded-full bg-slate-700 flex items-center justify-center">
          <span className="text-sky-400 text-xs">AI</span>
        </span>
        <div className="bg-slate-800 rounded-2xl rounded-tl-sm px-4 py-3 flex gap-1.5 items-center">
          <span className="typing-dot" />
          <span className="typing-dot" />
          <span className="typing-dot" />
        </div>
      </div>
    </div>
  )
}

function EmptyState({ hasDocuments }) {
  return (
    <div className="flex flex-col items-center justify-center h-full text-center px-8 gap-4">
      <div className="w-16 h-16 rounded-2xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center">
        <BookOpen size={28} className="text-sky-400" />
      </div>
      <div>
        <h2 className="text-lg font-semibold text-slate-200 mb-1">
          {hasDocuments ? 'Ask a question' : 'No documents indexed yet'}
        </h2>
        <p className="text-sm text-slate-500 max-w-xs">
          {hasDocuments
            ? 'Type your question below. The assistant will answer using only your uploaded documents.'
            : 'Upload PDF or TXT files in the sidebar to build your knowledge base.'}
        </p>
      </div>
    </div>
  )
}

export function ChatInterface({ messages, loading, onSend, onClear, hasDocuments }) {
  const [input, setInput] = useState('')
  const bottomRef = useRef(null)
  const textareaRef = useRef(null)

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  const handleSend = () => {
    const q = input.trim()
    if (!q || loading) return
    onSend(q)
    setInput('')
    textareaRef.current?.focus()
  }

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-3 border-b border-slate-700/60 bg-slate-900/80 backdrop-blur">
        <h1 className="text-base font-semibold text-slate-200 tracking-tight">
          Knowledge Assistant
        </h1>
        {messages.length > 0 && (
          <button
            onClick={onClear}
            className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-300 transition-colors px-2 py-1 rounded hover:bg-slate-800"
          >
            <Trash2 size={13} />
            Clear chat
          </button>
        )}
      </div>

      {/* Message list */}
      <div className="flex-1 overflow-y-auto px-4 py-6 space-y-5">
        {messages.length === 0 ? (
          <EmptyState hasDocuments={hasDocuments} />
        ) : (
          messages.map((msg) => <MessageBubble key={msg.id} message={msg} />)
        )}
        {loading && <TypingIndicator />}
        <div ref={bottomRef} />
      </div>

      {/* Input area */}
      <div className="border-t border-slate-700/60 px-4 py-4 bg-slate-900/80 backdrop-blur">
        <div className="flex gap-3 items-end max-w-4xl mx-auto">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKey}
            placeholder={
              hasDocuments
                ? 'Ask a question… (Enter to send, Shift+Enter for newline)'
                : 'Upload documents first to enable querying…'
            }
            disabled={loading}
            rows={1}
            className="flex-1 resize-none bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-sky-500/60 focus:ring-1 focus:ring-sky-500/30 disabled:opacity-50 transition-colors leading-relaxed overflow-y-auto max-h-36"
            style={{ minHeight: '48px' }}
            onInput={(e) => {
              e.target.style.height = 'auto'
              e.target.style.height = Math.min(e.target.scrollHeight, 144) + 'px'
            }}
          />
          <button
            onClick={handleSend}
            disabled={!input.trim() || loading}
            className="shrink-0 w-11 h-11 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:bg-slate-700 disabled:text-slate-500 text-white flex items-center justify-center transition-colors shadow"
          >
            <Send size={16} />
          </button>
        </div>
        <p className="text-center text-[10px] text-slate-600 mt-2">
          Answers grounded in your documents · Fully offline · No data leaves your machine
        </p>
      </div>
    </div>
  )
}
