import { AlertTriangle, RotateCcw } from 'lucide-react'

interface ErrorNoticeProps {
  message: string
  onRetry?: () => void
}

/** Shown in place of content that failed to load. */
export default function ErrorNotice({ message, onRetry }: ErrorNoticeProps) {
  return (
    <div role="alert" className="flex flex-col items-center rounded-2xl glass px-6 py-12 text-center">
      <AlertTriangle size={36} className="text-gold" />
      <p className="mt-4 max-w-sm text-white/70">{message}</p>
      {onRetry && (
        <button
          onClick={onRetry}
          className="mt-5 flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-5 py-2.5 font-bold text-white transition hover:bg-white/10"
        >
          <RotateCcw size={16} /> Try again
        </button>
      )}
    </div>
  )
}
