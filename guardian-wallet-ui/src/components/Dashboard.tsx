import { useEffect, useState } from 'react'
import { PieChart, Pie, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import { TX_HISTORY_UPDATED_EVENT, getTransactionHistory, getAlerts, type LoggedTransaction } from '../utils/transactionLogger'
import { shortenAddress } from '../utils/address'

function Dashboard() {
  const [history, setHistory] = useState<LoggedTransaction[]>(getTransactionHistory())
  const [alerts, setAlerts] = useState(getAlerts())

  useEffect(() => {
    const refresh = () => {
      setHistory(getTransactionHistory())
      setAlerts(getAlerts())
    }
    refresh()
    window.addEventListener(TX_HISTORY_UPDATED_EVENT, refresh)
    window.addEventListener('storage', refresh)
    window.addEventListener('alert-updated', refresh)
    return () => {
      window.removeEventListener(TX_HISTORY_UPDATED_EVENT, refresh)
      window.removeEventListener('storage', refresh)
      window.removeEventListener('alert-updated', refresh)
    }
  }, [])

  // Calculate risk distribution with case-insensitive normalization and fail-safe defaults
  const riskCount = history.reduce(
    (acc, tx) => {
      const normalizedRisk = String(tx.risk || '').toUpperCase()
      if (normalizedRisk === 'HIGH') acc.HIGH += 1
      if (normalizedRisk === 'MEDIUM') acc.MEDIUM += 1
      if (normalizedRisk === 'LOW') acc.LOW += 1
      return acc
    },
    { HIGH: 0, MEDIUM: 0, LOW: 0 },
  )

  const high = riskCount.HIGH
  const medium = riskCount.MEDIUM
  const low = riskCount.LOW

  const riskData = [
    { name: 'HIGH', value: high },
    { name: 'MEDIUM', value: medium },
    { name: 'LOW', value: low },
  ]

  const hasRiskData = history.length > 0 && (high + medium + low > 0)

  // Calculate transactions per day (last 7 days), stable timestamp via useState
  const [now] = useState(() => Date.now())
  const txPerDay: { [key: string]: number } = {}

  for (let i = 6; i >= 0; i--) {
    const date = new Date(now - i * 24 * 60 * 60 * 1000)
    const key = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    txPerDay[key] = 0
  }

  history.forEach((tx) => {
    const date = new Date(tx.timestamp)
    const key = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    if (txPerDay[key] !== undefined) txPerDay[key]++
  })

  const transactionChartData = Object.entries(txPerDay).map(([date, count]) => ({ date, count }))

  // Security Insights
  const avgScore = history.length > 0 ? (history.reduce((sum, tx) => sum + tx.score, 0) / history.length).toFixed(1) : '0'
  const successTx = history.filter((tx) => tx.status === 'success').length
  const failedTx = history.filter((tx) => tx.status === 'failed').length
  const pendingTx = history.filter((tx) => tx.status === 'pending').length

  // Detect repeated addresses
  const addressCounts: { [key: string]: number } = {}
  history.forEach((tx) => {
    addressCounts[tx.to] = (addressCounts[tx.to] || 0) + 1
  })
  const repeatedAddresses = Object.entries(addressCounts)
    .filter(([, count]) => count > 1)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)

  // User Safety Score (0-100 based on risk patterns)
  const highRiskRatio = history.length > 0 ? (high / history.length) * 100 : 0
  const userSafetyScore = Math.max(0, 100 - highRiskRatio * 1.5)

  const COLORS = {
    HIGH: '#ef4444',
    MEDIUM: '#eab308',
    LOW: '#10b981',
  }

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-xl border border-white/15 bg-black/30 p-4 backdrop-blur-md transition-all duration-300 hover:scale-[1.02]">
          <p className="text-xs text-zinc-400 tracking-wider uppercase">Total Tx</p>
          <p className="text-2xl font-bold text-white mt-1">{history.length}</p>
        </div>
        <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-4 shadow-[0_0_22px_rgba(74,222,128,0.15)] backdrop-blur-md transition-all duration-300 hover:scale-[1.02]">
          <p className="text-xs text-emerald-300 tracking-wider uppercase">Low Risk</p>
          <p className="text-2xl font-bold text-emerald-100 mt-1">{low}</p>
        </div>
        <div className="rounded-xl border border-yellow-400/30 bg-yellow-500/10 p-4 shadow-[0_0_22px_rgba(250,204,21,0.15)] backdrop-blur-md transition-all duration-300 hover:scale-[1.02]">
          <p className="text-xs text-yellow-300 tracking-wider uppercase">Med Risk</p>
          <p className="text-2xl font-bold text-yellow-100 mt-1">{medium}</p>
        </div>
        <div className="rounded-xl border border-red-400/30 bg-red-500/10 p-4 shadow-[0_0_22px_rgba(248,113,113,0.15)] backdrop-blur-md transition-all duration-300 hover:scale-[1.02]">
          <p className="text-xs text-red-300 tracking-wider uppercase">High Risk</p>
          <p className="text-2xl font-bold text-red-100 mt-1">{high}</p>
        </div>
        <div className="rounded-xl border border-blue-400/30 bg-blue-500/10 p-4 shadow-[0_0_22px_rgba(59,130,246,0.15)] backdrop-blur-md transition-all duration-300 hover:scale-[1.02]">
          <p className="text-xs text-blue-300 tracking-wider uppercase">Safety Score</p>
          <p className="text-2xl font-bold text-blue-100 mt-1">{userSafetyScore.toFixed(0)}/100</p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Risk Distribution Pie Chart */}
        {hasRiskData ? (
          <div className="rounded-xl border border-white/15 bg-black/30 p-5 backdrop-blur-md">
            <h3 className="text-lg font-semibold text-white mb-4">Risk Distribution</h3>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={riskData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, value }) => `${name}: ${value}`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {riskData.map((entry) => (
                    <Cell key={`cell-${entry.name}`} fill={COLORS[entry.name as keyof typeof COLORS]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: '#1a1a1a', border: '1px solid #333' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="rounded-xl border border-white/15 bg-black/30 p-5 backdrop-blur-md text-center text-sm text-zinc-400">
            <h3 className="text-lg font-semibold text-white mb-4">Risk Distribution</h3>
            <p>No transaction risk data yet.</p>
            <p className="mt-1">Initiate at least one transaction (or use Check Risk and send) to populate this panel.</p>
          </div>
        )}

        {/* Transaction Timeline Bar Chart */}
        {transactionChartData.some((d) => d.count > 0) ? (
          <div className="rounded-xl border border-white/15 bg-black/30 p-5 backdrop-blur-md">
            <h3 className="text-lg font-semibold text-white mb-4">Last 7 Days</h3>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={transactionChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                <XAxis dataKey="date" stroke="#888" />
                <YAxis stroke="#888" />
                <Tooltip contentStyle={{ backgroundColor: '#1a1a1a', border: '1px solid #333' }} />
                <Bar dataKey="count" fill="#6366f1" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <div className="rounded-xl border border-white/15 bg-black/30 p-5 backdrop-blur-md text-center text-sm text-zinc-400">
            <h3 className="text-lg font-semibold text-white mb-4">Last 7 Days</h3>
            <p>No transaction activity in the last 7 days.</p>
          </div>
        )}
      </div>

      {/* Security Insights */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-xl border border-white/15 bg-black/30 p-5 backdrop-blur-md">
          <h3 className="text-sm font-semibold text-zinc-300 mb-4">📊 Avg Risk Score</h3>
          <p className="text-3xl font-bold text-white">{avgScore}</p>
          <p className="text-xs text-zinc-500 mt-2">Lower is better</p>
        </div>
        <div className="rounded-xl border border-blue-400/30 bg-blue-500/10 p-5 backdrop-blur-md">
          <h3 className="text-sm font-semibold text-blue-300 mb-4">✅ Successful Tx</h3>
          <p className="text-3xl font-bold text-blue-100">{successTx}</p>
          <div className="flex gap-2 mt-2 text-xs text-blue-200">
            <span>Pending: {pendingTx}</span>
            <span>•</span>
            <span>Failed: {failedTx}</span>
          </div>
        </div>
        <div className="rounded-xl border border-purple-400/30 bg-purple-500/10 p-5 backdrop-blur-md">
          <h3 className="text-sm font-semibold text-purple-300 mb-4">🎯 Repeated Addresses</h3>
          <div className="space-y-2">
            {repeatedAddresses.length > 0 ? (
              repeatedAddresses.map(([addr, count]) => (
                <div key={addr} className="flex justify-between items-center text-sm">
                  <span className="font-mono text-zinc-300 truncate">{shortenAddress(addr)}</span>
                  <span className="text-purple-300 font-semibold">{count}x</span>
                </div>
              ))
            ) : (
              <p className="text-xs text-zinc-400">No repeated addresses yet</p>
            )}
          </div>
        </div>
      </div>

      {/* Security Alerts Feed */}
      <div className="rounded-xl border border-white/15 bg-black/30 p-5 backdrop-blur-md">
        <h3 className="mb-4 text-lg font-semibold text-white">🔔 Security Alert Feed</h3>
        {alerts.length === 0 ? (
          <p className="text-sm text-zinc-400">No alerts yet.</p>
        ) : (
          <ul className="space-y-2 max-h-48 overflow-y-auto">
            {alerts.slice(0, 8).map((alert) => (
              <li key={alert.id} className="rounded-lg border border-zinc-700/70 bg-zinc-900/80 p-3 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-zinc-100">{alert.message}</p>
                  <span className="text-xs text-zinc-400">{new Date(alert.timestamp).toLocaleTimeString()}</span>
                </div>
                <p className="mt-1 text-xs text-zinc-400">Severity: {alert.severity}</p>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Transaction Logs */}
      <div className="rounded-xl border border-white/15 bg-black/30 p-5 backdrop-blur-md">
        <h3 className="text-lg font-semibold text-white mb-4">📋 Transaction History</h3>
        {history.length === 0 ? (
          <p className="text-sm text-zinc-400">No transactions recorded yet.</p>
        ) : (
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {history.map((tx) => (
              <div
                key={tx.hash}
                className="rounded-lg border border-zinc-700/70 bg-zinc-900/80 p-4 transition-all duration-300 hover:scale-[1.01] hover:border-zinc-600/70"
              >
                <div className="flex items-center justify-between gap-3 mb-2">
                  <div className="flex-1">
                    <p className="font-mono text-sm text-zinc-100">To: {shortenAddress(tx.to)}</p>
                    <p className="text-xs text-zinc-500 mt-1">{tx.time}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        tx.risk === 'HIGH'
                          ? 'border border-red-400/40 bg-red-500/20 text-red-200'
                          : tx.risk === 'MEDIUM'
                            ? 'border border-yellow-400/40 bg-yellow-500/20 text-yellow-100'
                            : 'border border-emerald-400/40 bg-emerald-500/20 text-emerald-100'
                      }`}
                    >
                      {tx.risk}
                    </span>
                    <span
                      className={`rounded-full px-2 py-1 text-xs font-semibold ${
                        tx.status === 'success'
                          ? 'border border-green-400/40 bg-green-500/20 text-green-200'
                          : tx.status === 'pending'
                            ? 'border border-blue-400/40 bg-blue-500/20 text-blue-200'
                            : 'border border-red-400/40 bg-red-500/20 text-red-200'
                      }`}
                    >
                      {tx.status === 'success' ? '✓' : tx.status === 'pending' ? '⏳' : '✗'} {tx.status}
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs text-zinc-400">
                  <div>
                    <p className="text-zinc-500">Amount</p>
                    <p className="text-zinc-100">{tx.amount} ETH</p>
                  </div>
                  <div>
                    <p className="text-zinc-500">Score</p>
                    <p className="text-zinc-100">{tx.score}</p>
                  </div>
                  {tx.gasUsed && (
                    <div>
                      <p className="text-zinc-500">Gas</p>
                      <p className="text-zinc-100">{tx.gasUsed}</p>
                    </div>
                  )}
                  {tx.network && (
                    <div>
                      <p className="text-zinc-500">Network</p>
                      <p className="text-zinc-100">{tx.network}</p>
                    </div>
                  )}
                </div>
                <button className="mt-3 text-xs text-blue-400 hover:text-blue-300 transition-colors">
                  🔗 View on Explorer
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default Dashboard
