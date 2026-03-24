import { useEffect, useState } from 'react'
import { ethers } from 'ethers'
import RiskAlert from './RiskAlert'
import AIExplanation from './AIExplanation'
import { checkRisk, type RiskData, type RiskLevel } from '../utils/riskEngine'
import { shortenAddress } from '../utils/address'
import {
  getTransactionHistory,
  logTransaction,
  updateTransactionStatus,
  saveDraft,
  getDraft,
  clearDraft,
  toEthAmount,
  addAlert,
  type LoggedTransaction,
} from '../utils/transactionLogger'
import { useToast } from '../utils/toastManager'

interface SendTransactionProps {
  account: string
  onNotify?: (message: string, type?: 'error' | 'warning' | 'success') => void
  onReview?: () => void
}

interface TxHistoryItem {
  hash: string
  to: string
  amount: string
  riskLevel: RiskLevel
  score: number
  time: string
  status: string
}

function SendTransaction({ account, onNotify, onReview }: SendTransactionProps) {
  const { show: showToast } = useToast()
  const draft = getDraft()
  const [recipient, setRecipient] = useState(draft.recipient || '')
  const [amount, setAmount] = useState(draft.amount || '')
  const [riskData, setRiskData] = useState<RiskData | null>(null)
  const [txHash, setTxHash] = useState('')
  const [error, setError] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [statusText, setStatusText] = useState('')
  const [favorites, setFavorites] = useState<string[]>(JSON.parse(localStorage.getItem('favAddresses') || '[]'))
  const [recentAddresses, setRecentAddresses] = useState<string[]>(JSON.parse(localStorage.getItem('recentAddresses') || '[]'))
  const [history, setHistory] = useState<TxHistoryItem[]>(
    getTransactionHistory()
      .slice(0, 3)
      .map((item) => ({
        hash: item.hash,
        to: item.to,
        amount: item.amount,
        riskLevel: item.risk,
        score: item.score,
        time: item.time,
        status: item.status,
      })),
  )

  const addressCounts: { [key: string]: number } = {}
  getTransactionHistory().forEach((tx) => {
    addressCounts[tx.to] = (addressCounts[tx.to] || 0) + 1
  })
  const repeatedAddresses = Object.entries(addressCounts)
    .filter(([, count]) => count > 2)
    .map(([addr]) => addr)

  const handleCheckRisk = () => {
    setError('')
    setTxHash('')

    const amountValue = Number(amount)
    if (!recipient || Number.isNaN(amountValue) || amountValue <= 0) {
      const message = 'Please enter a valid recipient address and amount.'
      setError(message)
      showToast(message, 'warning')
      onNotify?.(message, 'warning')
      return
    }

    const result = checkRisk(recipient.trim(), amountValue)
    setRiskData(result)

    // Trigger alerts for specific conditions
    if (result.risk === 'HIGH') {
      addAlert({
        type: 'high-risk',
        message: `High-risk transaction detected: ${shortenAddress(recipient)}`,
        timestamp: Date.now(),
        severity: 'error',
      })
    }

    if (repeatedAddresses.includes(recipient.trim())) {
      addAlert({
        type: 'repeated-address',
        message: `You've sent to this address ${addressCounts[recipient.trim()]} times before`,
        timestamp: Date.now(),
        severity: 'warning',
      })
    }

    if (amountValue > 1) {
      addAlert({
        type: 'large-amount',
        message: `Large transaction amount: ${amountValue} ETH`,
        timestamp: Date.now(),
        severity: 'warning',
      })
    }
  }

  const sendTransaction = async () => {
    let txResponse: ethers.TransactionResponse | null = null
    try {
      setIsLoading(true)
      setError('')
      setTxHash('')
      setStatusText('Waiting for MetaMask confirmation...')

      // Validate inputs
      const amountValue = Number(amount)
      if (!recipient || Number.isNaN(amountValue) || amountValue <= 0) {
        const message = 'Please enter a valid recipient address and amount.'
        setError(message)
        showToast(message, 'warning')
        onNotify?.(message, 'warning')
        setIsLoading(false)
        return
      }

      const ethereum = (window as Window & { ethereum?: ethers.Eip1193Provider }).ethereum
      if (!ethereum) {
        throw new Error('MetaMask is not available.')
      }

      const provider = new ethers.BrowserProvider(ethereum)
      const signer = await provider.getSigner()
      txResponse = await signer.sendTransaction({
        to: recipient.trim(),
        value: ethers.parseEther(amount),
      })

      // Update recent addresses
      const newRecent = [recipient.trim(), ...recentAddresses.filter((a) => a !== recipient.trim())].slice(0, 5)
      setRecentAddresses(newRecent)
      localStorage.setItem('recentAddresses', JSON.stringify(newRecent))

      setStatusText('Transaction submitted. Saving to dashboard...')
      const selectedRisk = riskData ?? checkRisk(recipient.trim(), Number(amount))
      logTransaction(
        {
          hash: txResponse.hash,
          from: account,
          to: recipient.trim(),
          amount: toEthAmount(ethers.parseEther(amount)),
          network: 'Shardeum',
          txType: 'send',
          remarks: `Form recipient=${recipient.trim()}, amount=${amount}`,
        },
        selectedRisk,
      )

      setStatusText('Awaiting on-chain confirmation...')
      const receipt = await txResponse.wait()
      const gasUsedStr = receipt?.gasUsed ? receipt.gasUsed.toString() : undefined
      updateTransactionStatus(txResponse.hash, 'success', gasUsedStr)

      addAlert({
        type: 'success',
        message: `Transaction confirmed: ${txResponse.hash}`,
        timestamp: Date.now(),
        severity: 'success',
      })

      setTxHash(txResponse.hash)
      const latest = getTransactionHistory()
        .slice(0, 3)
        .map(
          (item: LoggedTransaction): TxHistoryItem => ({
            hash: item.hash,
            to: item.to,
            amount: item.amount,
            riskLevel: item.risk,
            score: item.score,
            time: item.time,
            status: item.status,
          }),
        )
      setHistory(latest)
      setRiskData(null)
      setRecipient('')
      setAmount('')
      clearDraft()
      setStatusText('')
      showToast('Transaction submitted successfully', 'success')
      onNotify?.('Transaction submitted successfully', 'success')
    } catch (transactionError) {
      const errorCode =
        typeof transactionError === 'object' && transactionError && 'code' in transactionError
          ? (transactionError as { code?: number }).code
          : undefined
      const message =
        errorCode === 4001
          ? 'Transaction rejected in MetaMask.'
          : transactionError instanceof Error
            ? transactionError.message
            : 'Transaction failed. Please try again.'

      setError(message)
      setStatusText('')

      if (txResponse && txResponse.hash) {
        updateTransactionStatus(txResponse.hash, 'failed')
      }

      showToast(message, 'error')

      addAlert({
        type: 'error',
        message: `Transaction failed: ${message}`,
        timestamp: Date.now(),
        severity: 'error',
      })

      onNotify?.(message, 'error')
    } finally {
      setIsLoading(false)
    }
  }

  const toggleFavorite = (addr: string) => {
    const addr_clean = addr.trim()
    let newFavs = [...favorites]
    if (newFavs.includes(addr_clean)) {
      newFavs = newFavs.filter((a) => a !== addr_clean)
      showToast('Address removed from favorites', 'success')
    } else {
      newFavs = [...newFavs, addr_clean]
      showToast('Address added to favorites', 'success')
    }
    setFavorites(newFavs)
    localStorage.setItem('favAddresses', JSON.stringify(newFavs))
  }

  const switchNetwork = async () => {
    try {
      const ethereum = (window as Window & { ethereum?: ethers.Eip1193Provider }).ethereum
      if (!ethereum) throw new Error('MetaMask not available')

      const shardeum = {
        chainId: '0x10f',
        chainName: 'Shardeum Testnet',
        nativeCurrency: { name: 'Shard', symbol: 'SHM', decimals: 18 },
        rpcUrls: ['https://testnet-rpc.shardeum.org/'],
        blockExplorerUrls: ['https://testnet-explorer.shardeum.org/'],
      }

      try {
        await ethereum.request?.({
          method: 'wallet_switchEthereumChain',
          params: [{ chainId: shardeum.chainId }],
        })
      } catch (switchError) {
        const err = switchError as { code: number }
        if (err.code === 4902) {
          await ethereum.request?.({
            method: 'wallet_addEthereumChain',
            params: [shardeum],
          })
        }
      }

      showToast('Switched to Shardeum Testnet', 'success')
    } catch {
      showToast('Failed to switch network', 'error')
    }
  }

  useEffect(() => {
    if (!isLoading) return
    const timer = setTimeout(() => {
      setStatusText('Still waiting... please complete the action in MetaMask popup.')
    }, 15000)
    return () => clearTimeout(timer)
  }, [isLoading])

  const riskBadgeClass = (level: RiskLevel) => {
    if (level === 'HIGH') return 'bg-red-500/20 text-red-300 border border-red-400/40'
    if (level === 'MEDIUM') return 'bg-yellow-500/20 text-yellow-200 border border-yellow-400/40'
    return 'bg-green-500/20 text-green-300 border border-green-400/40'
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-white/15 bg-black/30 p-5 backdrop-blur-md transition-all duration-300">
        <div className="border-b border-white/10 pb-3 mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold text-white">Send Transaction</h2>
            <p className="mt-1 text-sm text-zinc-200">
              From: <span className="font-mono text-white">{shortenAddress(account)}</span>
            </p>
          </div>
          <button
            onClick={switchNetwork}
            className="px-3 py-2 rounded-lg bg-blue-500/20 border border-blue-400/40 text-blue-300 text-sm font-semibold hover:bg-blue-500/30 transition-all"
          >
            Switch Network 🌐
          </button>
        </div>

        <div className="space-y-4">
          <label className="block space-y-2">
            <span className="text-sm font-medium text-zinc-200">Address</span>
            <div className="flex items-center gap-2 rounded-lg border border-zinc-600/70 bg-zinc-900/80 px-3 py-2 transition-all duration-300 focus-within:border-purple-400 focus-within:shadow-[0_0_20px_rgba(168,85,247,0.45)]">
              <span aria-hidden className="text-lg">
                👛
              </span>
              <input
                type="text"
                value={recipient}
                onChange={(event) => {
                  const value = event.target.value
                  setRecipient(value)
                  saveDraft({ recipient: value, amount, from: account })
                }}
                placeholder="Recipient address (0x...)"
                className="w-full bg-transparent text-white placeholder:text-zinc-500 focus:outline-none"
              />
            </div>
            {recipient && (
              <button
                type="button"
                onClick={() => toggleFavorite(recipient)}
                className="text-xs text-purple-400 hover:text-purple-300"
              >
                {favorites.includes(recipient.trim()) ? '⭐ Remove from favorites' : '☆ Add to favorites'}
              </button>
            )}
          </label>

          {/* Favorites & Recent Addresses */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
            {favorites.length > 0 && (
              <div className="rounded-lg border border-yellow-400/20 bg-yellow-500/10 p-3">
                <p className="text-xs font-semibold text-yellow-300 mb-2">⭐ Favorites</p>
                <div className="space-y-1">
                  {favorites.map((addr) => (
                    <button
                      key={addr}
                      onClick={() => {
                        setRecipient(addr)
                        saveDraft({ recipient: addr, amount, from: account })
                      }}
                      className="block w-full text-left text-xs text-yellow-200 hover:text-yellow-100 font-mono truncate py-1 px-2 rounded hover:bg-yellow-500/20 transition-all"
                    >
                      {shortenAddress(addr)}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {recentAddresses.length > 0 && (
              <div className="rounded-lg border border-blue-400/20 bg-blue-500/10 p-3">
                <p className="text-xs font-semibold text-blue-300 mb-2">📝 Recent</p>
                <div className="space-y-1">
                  {recentAddresses.map((addr) => (
                    <button
                      key={addr}
                      onClick={() => {
                        setRecipient(addr)
                        saveDraft({ recipient: addr, amount, from: account })
                      }}
                      className="block w-full text-left text-xs text-blue-200 hover:text-blue-100 font-mono truncate py-1 px-2 rounded hover:bg-blue-500/20 transition-all"
                    >
                      {shortenAddress(addr)}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <label className="block space-y-2">
            <span className="text-sm font-medium text-zinc-200">Amount</span>
            <div className="flex items-center gap-2 rounded-lg border border-zinc-600/70 bg-zinc-900/80 px-3 py-2 transition-all duration-300 focus-within:border-purple-400 focus-within:shadow-[0_0_20px_rgba(168,85,247,0.45)]">
              <span aria-hidden className="text-lg">
                Ξ
              </span>
              <input
                type="number"
                min="0"
                step="0.0001"
                value={amount}
                onChange={(event) => {
                  const value = event.target.value
                  setAmount(value)
                  saveDraft({ recipient, amount: value, from: account })
                }}
                placeholder="Amount in ETH"
                className="w-full bg-transparent text-white placeholder:text-zinc-500 focus:outline-none"
              />
            </div>
          </label>
        </div>

        <button
          type="button"
          onClick={handleCheckRisk}
          disabled={isLoading}
          className="w-full rounded-xl bg-gradient-to-r from-purple-600 to-pink-500 px-5 py-3 text-base font-bold text-white shadow-[0_0_30px_rgba(168,85,247,0.45)] transition-all duration-300 hover:scale-[1.02] hover:from-purple-500 hover:to-pink-400 disabled:cursor-not-allowed disabled:opacity-50 mt-4"
        >
          Check Risk
        </button>

        {isLoading && <p className="text-sm text-purple-200">Processing... {statusText}</p>}
        {error && <p className="text-sm text-red-400">{error}</p>}
        {txHash && <p className="text-sm text-green-400">✅ Transaction sent! Hash: {txHash}</p>}
      </div>

      {/* Risk Alert & AI Explanation */}
      {riskData && (
        <div className="space-y-4">
          <RiskAlert
            riskData={riskData}
            onConfirm={sendTransaction}
            onCancel={() => setRiskData(null)}
            onReview={onReview}
            disabled={isLoading}
          />
          <AIExplanation risk={riskData} address={recipient} amount={amount} />
        </div>
      )}

      {/* Recent Transactions */}
      <div className="rounded-lg border border-white/10 bg-zinc-900/60 p-4">
        <h3 className="mb-3 text-lg font-semibold text-white">Last 3 Transactions</h3>
        {history.length === 0 ? (
          <p className="text-sm text-zinc-400">No transactions yet.</p>
        ) : (
          <ul className="space-y-3 text-sm">
            {history.map((item) => (
              <li
                key={item.hash}
                className="rounded-lg border border-zinc-700/70 bg-zinc-900/90 p-3 text-zinc-200 transition-all duration-300 hover:scale-[1.01] hover:border-purple-400/40"
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="font-mono text-zinc-100">{shortenAddress(item.to)}</p>
                    <p className="text-xs text-zinc-400 mt-1">{new Date(item.time).toLocaleString()}</p>
                  </div>
                  <div className="flex gap-2 items-center">
                    <span className={`rounded-full px-2 py-1 text-xs font-semibold ${riskBadgeClass(item.riskLevel)}`}>
                      {item.riskLevel}
                    </span>
                    <span
                      className={`rounded-full px-2 py-1 text-xs font-semibold ${
                        item.status === 'success'
                          ? 'bg-green-500/20 text-green-300 border border-green-400/40'
                          : item.status === 'pending'
                            ? 'bg-blue-500/20 text-blue-300 border border-blue-400/40'
                            : 'bg-red-500/20 text-red-300 border border-red-400/40'
                      }`}
                    >
                      {item.status}
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 mt-2 text-xs text-zinc-400">
                  <span>Amount: {item.amount} ETH</span>
                  <span>Score: {item.score}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

export default SendTransaction
