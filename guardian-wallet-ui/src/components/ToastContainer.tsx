import { useToast } from '../utils/toastManager'

function ToastContainer() {
  const { toasts } = useToast()

  const colorMap = {
    success: { bg: 'bg-emerald-500/20', border: 'border-emerald-400/50', text: 'text-emerald-100', icon: '✅' },
    error: { bg: 'bg-red-500/20', border: 'border-red-400/50', text: 'text-red-100', icon: '❌' },
    warning: { bg: 'bg-yellow-500/20', border: 'border-yellow-400/50', text: 'text-yellow-100', icon: '⚠️' },
  }

  return (
    <div className="fixed bottom-4 right-4 flex flex-col gap-2 z-50">
      {toasts.map((toast) => {
        const color = colorMap[toast.type]
        return (
          <div
            key={toast.id}
            className={`rounded-lg border ${color.border} ${color.bg} backdrop-blur-md p-3 shadow-lg animate-in fade-in slide-in-from-bottom-2 duration-300 flex items-center gap-2 max-w-xs`}
          >
            <span className="text-lg">{color.icon}</span>
            <p className={`text-sm ${color.text}`}>{toast.message}</p>
          </div>
        )
      })}
    </div>
  )
}

export default ToastContainer
