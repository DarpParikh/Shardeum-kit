import { useEffect, useState } from 'react'
import { ALERT_ADDED_EVENT, getAlerts, type SecurityAlert } from '../utils/transactionLogger'

function AlertBanner() {
  const [visibleAlert, setVisibleAlert] = useState<SecurityAlert | null>(null)

  useEffect(() => {
    const refresh = () => getAlerts()
    const handleNewAlert = (e: Event) => {
      const event = e as CustomEvent<SecurityAlert>
      setVisibleAlert(event.detail)
      setTimeout(() => setVisibleAlert(null), 5000)
    }

    window.addEventListener(ALERT_ADDED_EVENT, handleNewAlert)
    refresh()
    return () => {
      window.removeEventListener(ALERT_ADDED_EVENT, handleNewAlert)
    }
  }, [])

  if (!visibleAlert) return null

  const colorMap = {
    'high-risk': { border: 'border-red-400/50', bg: 'bg-red-500/20', text: 'text-red-100', icon: '🚨' },
    'repeated-address': {
      border: 'border-yellow-400/50',
      bg: 'bg-yellow-500/20',
      text: 'text-yellow-100',
      icon: '⚠️',
    },
    'large-amount': { border: 'border-orange-400/50', bg: 'bg-orange-500/20', text: 'text-orange-100', icon: '💰' },
    success: { border: 'border-green-400/50', bg: 'bg-green-500/20', text: 'text-green-100', icon: '✅' },
    error: { border: 'border-red-400/50', bg: 'bg-red-500/20', text: 'text-red-100', icon: '❌' },
  }

  const color = colorMap[visibleAlert.type]

  return (
    <div
      className={`fixed top-4 right-4 max-w-md rounded-lg border ${color.border} ${color.bg} backdrop-blur-md p-4 shadow-lg animate-in fade-in slide-in-from-top-2 duration-300`}
    >
      <div className="flex items-start gap-3">
        <span className="text-2xl">{color.icon}</span>
        <div className="flex-1">
          <p className={`font-semibold ${color.text}`}>{visibleAlert.message}</p>
          <p className="text-xs text-zinc-400 mt-1">{new Date(visibleAlert.timestamp).toLocaleTimeString()}</p>
        </div>
        <button
          onClick={() => setVisibleAlert(null)}
          className="text-zinc-400 hover:text-zinc-200 transition-colors"
        >
          ✕
        </button>
      </div>
    </div>
  )
}

export default AlertBanner
