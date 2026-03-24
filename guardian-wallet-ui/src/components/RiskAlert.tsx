import type { RiskData } from '../utils/riskEngine'

interface RiskAlertProps {
  riskData: RiskData
  onConfirm: () => void
  onCancel: () => void
  onReview?: () => void
  disabled?: boolean
}

function RiskAlert({ riskData, onConfirm, onCancel, onReview, disabled = false }: RiskAlertProps) {
  const riskTheme =
    riskData.risk === 'HIGH'
      ? {
          icon: '🚨',
          text: 'text-red-300',
          border: 'border-red-400/70',
          bg: 'bg-red-950/30',
          glow: 'shadow-[0_0_35px_rgba(248,113,113,0.45)]',
          pulse: 'animate-pulse',
        }
      : riskData.risk === 'MEDIUM'
        ? {
            icon: '⚠️',
            text: 'text-yellow-200',
            border: 'border-yellow-400/60',
            bg: 'bg-yellow-950/25',
            glow: 'shadow-[0_0_30px_rgba(250,204,21,0.35)]',
            pulse: '',
          }
        : {
            icon: '✅',
            text: 'text-green-300',
            border: 'border-green-400/60',
            bg: 'bg-green-950/25',
            glow: 'shadow-[0_0_30px_rgba(74,222,128,0.35)]',
            pulse: '',
          }

  return (
    <div
      className={`rounded-xl border p-4 transition-all duration-300 ${riskTheme.border} ${riskTheme.bg} ${riskTheme.glow} ${riskTheme.pulse}`}
      style={{ animation: 'guardian-fade-in 300ms ease-out' }}
    >
      <p className={`mb-3 text-2xl font-extrabold tracking-wide ${riskTheme.text}`}>
        <span className="mr-2 text-3xl">{riskTheme.icon}</span>
        Risk Level: {riskData.risk}
      </p>
      <p className="mb-2 text-sm text-zinc-200">
        Score: <span className="font-semibold text-white">{riskData.score}</span> | Recommendation:{' '}
        <span className="font-semibold text-white">{riskData.recommendation}</span>
      </p>
      <ul className="mb-4 list-inside list-disc space-y-1 text-sm text-zinc-100">
        {riskData.reasons.map((reason, index) => (
          <li key={`${reason}-${index}`}>{reason}</li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={onConfirm}
          disabled={disabled}
          className="rounded-lg bg-gradient-to-r from-red-600 to-rose-500 px-4 py-2 text-sm font-semibold text-white shadow-[0_0_20px_rgba(239,68,68,0.5)] transition-all duration-300 hover:scale-[1.02] hover:from-red-500 hover:to-rose-400 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Proceed Anyway
        </button>
        <button
          type="button"
          onClick={onCancel}
          disabled={disabled}
          className="rounded-lg border border-zinc-500/60 bg-zinc-700/70 px-4 py-2 text-sm font-semibold text-white transition-all duration-300 hover:scale-[1.02] hover:bg-zinc-600 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Cancel
        </button>
        {onReview && (
          <button
            type="button"
            onClick={onReview}
            disabled={disabled}
            className="rounded-lg border border-blue-400/70 bg-blue-500/20 px-4 py-2 text-sm font-semibold text-blue-100 transition-all duration-300 hover:scale-[1.02] hover:bg-blue-500/30 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Review Alert
          </button>
        )}
      </div>
    </div>
  )
}

export default RiskAlert
