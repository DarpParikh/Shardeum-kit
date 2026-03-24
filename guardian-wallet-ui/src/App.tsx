import { useCallback, useRef, useState } from 'react'
import WalletConnect from './components/WalletConnect'
import SendTransaction from './components/SendTransaction'
import Dashboard from './components/Dashboard'
import AlertBanner from './components/AlertBanner'
import ToastContainer from './components/ToastContainer'

interface Toast {
  id: number
  message: string
  type: 'error' | 'warning' | 'success'
}

function App() {
  const [account, setAccount] = useState('')
  const [toasts, setToasts] = useState<Toast[]>([])
  const [tab, setTab] = useState<'wallet' | 'dashboard'>('wallet')
  const toastIdRef = useRef(1)

  const notify = useCallback(
    (message: string, type: 'error' | 'warning' | 'success' = 'error') => {
      setToasts((prev) => {
        const alreadyShown = prev.some((item) => item.message === message && item.type === type)
        if (alreadyShown) return prev
        const id = toastIdRef.current++
        setTimeout(() => {
          setToasts((items) => items.filter((item) => item.id !== id))
        }, 3500)
        return [...prev, { id, message, type }].slice(-4)
      })
    },
    [],
  )

  const toastStyle = (type: Toast['type']) => {
    if (type === 'success') return 'border-emerald-400/40 bg-emerald-500/20 text-emerald-100'
    if (type === 'warning') return 'border-yellow-400/40 bg-yellow-500/20 text-yellow-100'
    return 'border-red-400/40 bg-red-500/20 text-red-100'
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-br from-black via-purple-900 to-blue-900 px-4 py-8 text-zinc-100">
      <AlertBanner />
      <ToastContainer />
      
      <div
        aria-hidden
        className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-fuchsia-500/30 blur-3xl"
        style={{ animation: 'guardian-float 8s ease-in-out infinite' }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute right-0 top-1/4 h-80 w-80 rounded-full bg-blue-500/30 blur-3xl"
        style={{ animation: 'guardian-float 10s ease-in-out infinite' }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute bottom-0 left-1/3 h-72 w-72 rounded-full bg-purple-500/30 blur-3xl"
        style={{ animation: 'guardian-float 12s ease-in-out infinite' }}
      />
      <div className="fixed right-4 top-4 z-40 space-y-3">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`min-w-64 rounded-lg border px-4 py-3 text-sm shadow-lg backdrop-blur-md transition-all duration-300 ${toastStyle(toast.type)}`}
            style={{ animation: 'guardian-fade-in 300ms ease-out' }}
          >
            {toast.message}
          </div>
        ))}
      </div>

      <div className="relative mx-auto flex min-h-[calc(100vh-4rem)] max-w-4xl items-center justify-center">
        <div className="w-full space-y-6 rounded-2xl border border-white/15 bg-white/10 p-6 shadow-[0_20px_80px_-20px_rgba(124,58,237,0.65)] backdrop-blur-xl transition-all duration-300 md:p-8">
          <div className="text-center">
            <h1 className="text-3xl font-extrabold tracking-tight text-white md:text-4xl">
              Guardian AI Wallet 🛡️
            </h1>
            <p className="mt-2 text-sm text-zinc-200 md:text-base">
              AI-powered transaction protection with risk analysis & insights
            </p>
          </div>

          <div className="mx-auto flex w-full max-w-md gap-2 rounded-xl border border-white/15 bg-black/30 p-2 backdrop-blur-md">
            <button
              type="button"
              onClick={() => setTab('wallet')}
              className={`flex-1 rounded-lg px-4 py-2 text-sm font-semibold transition-all duration-300 hover:scale-[1.01] ${
                tab === 'wallet'
                  ? 'bg-gradient-to-r from-purple-600 to-pink-500 text-white'
                  : 'bg-zinc-800/70 text-zinc-300'
              }`}
            >
              Wallet
            </button>
            <button
              type="button"
              onClick={() => setTab('dashboard')}
              className={`flex-1 rounded-lg px-4 py-2 text-sm font-semibold transition-all duration-300 hover:scale-[1.01] ${
                tab === 'dashboard'
                  ? 'bg-gradient-to-r from-purple-600 to-pink-500 text-white'
                  : 'bg-zinc-800/70 text-zinc-300'
              }`}
            >
              Dashboard
            </button>
          </div>

          {tab === 'wallet' ? (
            <>
              <WalletConnect account={account} setAccount={setAccount} onNotify={notify} />
              {account && (
                <SendTransaction
                  account={account}
                  onNotify={notify}
                  onReview={() => setTab('dashboard')}
                />
              )}
            </>
          ) : (
            <Dashboard />
          )}
        </div>
      </div>
    </div>
  )
}

export default App
