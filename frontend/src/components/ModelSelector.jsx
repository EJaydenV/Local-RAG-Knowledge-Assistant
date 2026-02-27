import { ChevronDown } from 'lucide-react'

export function ModelSelector({ models, value, onChange }) {
  if (!models?.length) {
    return (
      <p className="text-[11px] text-slate-600 italic">
        No models detected. Pull one via Ollama.
      </p>
    )
  }

  return (
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full appearance-none bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 pr-8 text-xs text-slate-200 focus:outline-none focus:border-sky-500/60 cursor-pointer"
      >
        {models.map((m) => (
          <option key={m} value={m}>
            {m}
          </option>
        ))}
      </select>
      <ChevronDown
        size={12}
        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-500 pointer-events-none"
      />
    </div>
  )
}
