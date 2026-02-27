import { useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import { UploadCloud, Loader2 } from 'lucide-react'

const ACCEPTED = { 'application/pdf': ['.pdf'], 'text/plain': ['.txt'] }
const MAX_SIZE = 50 * 1024 * 1024 // 50 MB

export function DocumentUpload({ onUpload, uploading, progress }) {
  const onDrop = useCallback(
    async (accepted) => {
      for (const file of accepted) {
        try {
          await onUpload(file)
        } catch {
          // error is surfaced via the hook's error state
        }
      }
    },
    [onUpload],
  )

  const { getRootProps, getInputProps, isDragActive, fileRejections } = useDropzone({
    onDrop,
    accept: ACCEPTED,
    maxSize: MAX_SIZE,
    disabled: uploading,
    multiple: true,
  })

  const rejection = fileRejections[0]?.errors[0]?.message

  return (
    <div>
      <div
        {...getRootProps()}
        className={`
          relative flex flex-col items-center justify-center gap-2
          border-2 border-dashed rounded-xl px-4 py-5 cursor-pointer
          transition-colors text-center select-none
          ${isDragActive
            ? 'border-sky-500 bg-sky-500/10'
            : 'border-slate-600 hover:border-slate-500 bg-slate-800/40 hover:bg-slate-800/60'}
          ${uploading ? 'opacity-60 cursor-not-allowed' : ''}
        `}
      >
        <input {...getInputProps()} />

        {uploading ? (
          <>
            <Loader2 size={22} className="text-sky-400 animate-spin" />
            <p className="text-xs text-slate-400">
              Uploading{progress > 0 ? ` ${progress}%` : '…'}
            </p>
            {progress > 0 && (
              <div className="w-full h-1 bg-slate-700 rounded-full overflow-hidden">
                <div
                  className="h-full bg-sky-500 rounded-full transition-all"
                  style={{ width: `${progress}%` }}
                />
              </div>
            )}
          </>
        ) : (
          <>
            <UploadCloud
              size={22}
              className={isDragActive ? 'text-sky-400' : 'text-slate-500'}
            />
            <div>
              <p className="text-xs font-medium text-slate-300">
                {isDragActive ? 'Drop to upload' : 'Drop files or click'}
              </p>
              <p className="text-[10px] text-slate-500 mt-0.5">PDF · TXT · up to 50 MB</p>
            </div>
          </>
        )}
      </div>

      {rejection && (
        <p className="mt-1.5 text-[11px] text-red-400">{rejection}</p>
      )}
    </div>
  )
}
