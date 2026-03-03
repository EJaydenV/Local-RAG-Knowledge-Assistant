import { useEffect, useRef, useState, useCallback } from 'react'
import { Send, Trash2, BookOpen, Sparkles, Upload } from 'lucide-react'
import { MessageBubble } from './MessageBubble'
import { LearnInput } from './LearnInput'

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
          {hasDocuments ? 'Ask a question' : 'Ready to learn'}
        </h2>
        <p className="text-sm text-slate-500 max-w-xs">
          {hasDocuments
            ? 'Ask anything. Drop files here, or use the Teach button to paste text.'
            : 'Upload PDF or TXT files in the sidebar, or click Teach to paste text directly.'}
        </p>
      </div>
    </div>
  )
}

function DragOverlay() {
  return (
    <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-900/90 border-2 border-dashed border-sky-500 rounded-xl pointer-events-none">
      <Upload size={36} className="text-sky-400 mb-3" />
      <p className="text-sky-400 font-semibold text-base">Drop to upload</p>
      <p className="text-slate-400 text-sm mt-1">PDF or TXT files</p>
    </div>
  )
}

export function ChatInterface({ messages, loading, onSend, onClear, hasDocuments, onUpload }) {
  const [input, setInput] = useState('')
  const [showLearn, setShowLearn] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const bottomRef = useRef(null)
  const textareaRef = useRef(null)
  const dragCounterRef = useRef(0)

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

  // Drag-and-drop file upload on chat area
  const handleDragEnter = useCallback((e) => {
    e.preventDefault()
    dragCounterRef.current += 1
    if (e.dataTransfer.types.includes('Files')) setIsDragging(true)
  }, [])

  const handleDragLeave = useCallback((e) => {
    e.preventDefault()
    dragCounterRef.current -= 1
    if (dragCounterRef.current === 0) setIsDragging(false)
  }, [])

  const handleDragOver = useCallback((e) => {
    e.preventDefault()
  }, [])

  const handleDrop = useCallback((e) => {
    e.preventDefault()
    dragCounterRef.current = 0
    setIsDragging(false)
    const files = Array.from(e.dataTransfer.files).filter(
      (f) => f.type === 'application/pdf' || f.name.endsWith('.txt')
    )
    files.forEach((f) => onUpload?.(f))
  }, [onUpload])

  return (
    <div
      className="flex flex-col h-full relative"
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      {isDragging && <DragOverlay />}

      {/* Header */}
      <div className="flex items-center justify-between px-6 py-3 border-b border-slate-700/60 bg-slate-900/80 backdrop-blur shrink-0">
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

      {/* Teach panel (slides in above input) */}
      {showLearn && (
        <LearnInput
          onClose={() => setShowLearn(false)}
          onLearned={() => {}}
        />
      )}

      {/* Input area */}
      <div className="border-t border-slate-700/60 px-4 py-4 bg-slate-900/80 backdrop-blur shrink-0">
        <div className="flex gap-2 items-end max-w-4xl mx-auto">
          {/* Teach toggle */}
          <button
            onClick={() => setShowLearn((s) => !s)}
            title="Teach the assistant"
            className={`shrink-0 w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${
              showLearn
                ? 'bg-sky-600 text-white'
                : 'bg-slate-800 text-slate-400 hover:text-sky-400 hover:bg-slate-700 border border-slate-700'
            }`}
          >
            <Sparkles size={15} />
          </button>

          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKey}
            placeholder="Ask a question… (Enter to send, Shift+Enter for newline)"
            disabled={loading}
            rows={1}
            className="flex-1 resize-none bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-sky-500/60 focus:ring-1 focus:ring-sky-500/30 disabled:opacity-50 transition-colors leading-relaxed overflow-y-auto max-h-36"
            style={{ minHeight: '44px' }}
            onInput={(e) => {
              e.target.style.height = 'auto'
              e.target.style.height = Math.min(e.target.scrollHeight, 144) + 'px'
            }}
          />

          <button
            onClick={handleSend}
            disabled={!input.trim() || loading}
            className="shrink-0 w-10 h-10 rounded-xl bg-sky-600 hover:bg-sky-500 disabled:bg-slate-700 disabled:text-slate-500 text-white flex items-center justify-center transition-colors shadow"
          >
            <Send size={15} />
          </button>
        </div>
        <p className="text-center text-[10px] text-slate-600 mt-2">
          Drop files anywhere · Use ✦ to teach · Fully offline
        </p>
      </div>
    </div>
  )
}
