/**
 * ConfidenceBar — visual indicator for cosine similarity scores (0–1).
 *
 * Colour encoding:
 *   ≥ 0.70  → emerald  (strong match)
 *   ≥ 0.45  → amber    (moderate match)
 *   < 0.45  → red      (weak match)
 */
export function ConfidenceBar({ score }) {
  const pct = Math.round(score * 100)
  const colour =
    score >= 0.70
      ? 'bg-emerald-500'
      : score >= 0.45
      ? 'bg-amber-400'
      : 'bg-red-400'

  return (
    <div className="flex items-center gap-2 text-xs text-slate-400">
      <span className="w-8 shrink-0 text-right font-mono tabular-nums">{pct}%</span>
      <div className="flex-1 h-1.5 bg-slate-700 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${colour}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="shrink-0 text-slate-500 text-[10px] uppercase tracking-wide">
        sim
      </span>
    </div>
  )
}
