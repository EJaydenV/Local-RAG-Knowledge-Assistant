import { FileText, File, Trash2 } from 'lucide-react'

function FileIcon({ type }) {
  return type === '.pdf' ? (
    <FileText size={13} className="text-red-400 shrink-0" />
  ) : (
    <File size={13} className="text-sky-400 shrink-0" />
  )
}

function formatDate(iso) {
  return new Date(iso).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  })
}

export function DocumentList({ documents, onRemove }) {
  if (!documents.length) {
    return (
      <p className="text-xs text-slate-600 text-center py-3">
        No documents indexed yet.
      </p>
    )
  }

  return (
    <ul className="space-y-1">
      {documents.map((doc) => (
        <li
          key={doc.document_id}
          className="group flex items-start gap-2 rounded-lg px-2 py-2 hover:bg-slate-800/60 transition-colors"
        >
          <FileIcon type={doc.file_type} />
          <div className="flex-1 min-w-0">
            <p className="text-xs text-slate-300 truncate leading-snug" title={doc.filename}>
              {doc.filename}
            </p>
            <p className="text-[10px] text-slate-600 mt-0.5">
              {doc.chunk_count} chunks · {formatDate(doc.upload_time)}
            </p>
          </div>
          <button
            onClick={() => onRemove(doc.document_id)}
            className="shrink-0 opacity-0 group-hover:opacity-100 text-slate-600 hover:text-red-400 transition-all p-0.5 rounded"
            title="Remove from knowledge base"
          >
            <Trash2 size={11} />
          </button>
        </li>
      ))}
    </ul>
  )
}
