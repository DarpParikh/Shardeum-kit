import { useCallback, useEffect, useRef, useState } from 'react'
import { ethers } from 'ethers'
import { shortenAddress } from '../utils/address'
import { getCurrentNetwork } from '../utils/network'

interface WalletConnectProps {
  account: string
  setAccount: (value: string) => void
  onNotify?: (message: string, type?: 'error' | 'warning' | 'success') => void
}

interface EthereumLike {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>
  on?: (event: string, listener: (...args: unknown[]) => void) => void
  removeListener?: (event: string, listener: (...args: unknown[]) => void) => void
}

function WalletConnect({ account, setAccount, onNotify }: WalletConnectProps) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [networkName, setNetworkName] = useState('')
  const [provider, setProvider] = useState<ethers.BrowserProvider | null>(null)
  const [signer, setSigner] = useState<ethers.JsonRpcSigner | null>(null)
  const warnedChainIdRef = useRef<string | null>(null)

  const notify = useCallback(
    (message: string, type: 'error' | 'warning' | 'success' = 'error') => {
      onNotify?.(message, type)
    },
    [onNotify],
  )

  const updateNetwork = useCallback(
    async (ethereum: EthereumLike) => {
      const current = await getCurrentNetwork(ethereum)
      setNetworkName(current.networkName)
      console.log('[Wallet] chainId:', current.chainId)

      if (!current.isShardeum) {
        const warning = 'Wrong network. Please switch to Shardeum Testnet'
        setError(warning)
        if (warnedChainIdRef.current !== current.chainId) {
          notify(warning, 'warning')
          warnedChainIdRef.current = current.chainId
        }
      } else {
        setError('')
        warnedChainIdRef.current = null
      }
    },
    [notify],
  )

  const connectWallet = async () => {
    setLoading(true)
    setError('')
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const ethereum = (window as any).ethereum as EthereumLike | undefined
      console.log('[Wallet] connectWallet called')

      if (!ethereum) {
        const message = 'Install MetaMask'
        setError(message)
        notify(message, 'error')
        return
      }

      const nextProvider = new ethers.BrowserProvider(ethereum as ethers.Eip1193Provider)
      const accounts = (await ethereum.request({ method: 'eth_requestAccounts' })) as string[]
      console.log('[Wallet] accounts:', accounts)

      if (accounts.length > 0) {
        setAccount(accounts[0])
        setProvider(nextProvider)
        setSigner(await nextProvider.getSigner())
        notify('Wallet connected successfully', 'success')
      }

      await updateNetwork(ethereum)
    } catch (err) {
      const code = typeof err === 'object' && err && 'code' in err ? (err as { code?: number }).code : undefined
      if (code === 4001) {
        setError('Connection rejected')
        notify('Connection rejected', 'warning')
      } else {
        setError('Failed to connect wallet')
        notify('Failed to connect wallet', 'error')
      }
      console.log('[Wallet] connect error:', err)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const init = async () => {
      try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const ethereum = (window as any).ethereum as EthereumLike | undefined
        console.log('[Wallet] auto connect check')
        if (!ethereum) {
          setError('Install MetaMask')
          return
        }

        const nextProvider = new ethers.BrowserProvider(ethereum as ethers.Eip1193Provider)
        const existing = (await ethereum.request({ method: 'eth_accounts' })) as string[]
        console.log('[Wallet] existing accounts:', existing)

        if (existing.length > 0) {
          setAccount(existing[0])
          setProvider(nextProvider)
          setSigner(await nextProvider.getSigner())
        }

        await updateNetwork(ethereum)

        const handleAccountsChanged = (accounts: unknown) => {
          const list = Array.isArray(accounts) ? (accounts as string[]) : []
          setAccount(list[0] ?? '')
          console.log('[Wallet] accountsChanged:', list)
        }

        const handleChainChanged = () => {
          console.log('[Wallet] chainChanged')
          void updateNetwork(ethereum)
        }

        ethereum.on?.('accountsChanged', handleAccountsChanged)
        ethereum.on?.('chainChanged', handleChainChanged)

        return () => {
          ethereum.removeListener?.('accountsChanged', handleAccountsChanged)
          ethereum.removeListener?.('chainChanged', handleChainChanged)
        }
      } catch (err) {
        setError('Unable to check wallet connection')
        console.log('[Wallet] init error:', err)
      }
    }

    const cleanupPromise = init()
    return () => {
      void cleanupPromise
    }
  }, [setAccount, updateNetwork])

  return (
    <div className="space-y-4 rounded-xl border border-white/15 bg-black/30 p-5 backdrop-blur-md transition-all duration-300">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xl font-semibold text-white">Wallet Connection</h2>
        {account && (
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/40 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            Connected
          </span>
        )}
      </div>

      {!account && (
        <button
          type="button"
          onClick={connectWallet}
          disabled={loading}
          className="w-full rounded-xl bg-gradient-to-r from-purple-600 to-pink-500 px-5 py-3 text-base font-bold text-white shadow-[0_0_30px_rgba(168,85,247,0.45)] transition-all duration-300 hover:scale-[1.02] hover:from-purple-500 hover:to-pink-400 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? (
            <span className="inline-flex items-center gap-2">
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
              Connecting...
            </span>
          ) : (
            'Connect Wallet'
          )}
        </button>
      )}

      {account && (
        <div className="space-y-2 rounded-lg border border-emerald-400/30 bg-emerald-500/10 p-3">
          <p className="text-sm text-zinc-100">
            Connected Address: <span className="font-mono text-white">{shortenAddress(account)}</span>
          </p>
          <p className="text-xs text-zinc-300">
            Provider ready: {provider ? 'Yes' : 'No'} | Signer ready: {signer ? 'Yes' : 'No'}
          </p>
        </div>
      )}

      {networkName && <p className="text-xs text-zinc-300">Network: {networkName}</p>}
      {error && <p className="text-sm text-red-300">{error}</p>}
    </div>
  )
}

export default WalletConnect