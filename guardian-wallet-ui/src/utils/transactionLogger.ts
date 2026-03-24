import { ethers } from 'ethers'
import type { RiskData } from './riskEngine'

export type TransactionStatus = 'pending' | 'success' | 'failed'

export interface LoggedTransaction {
  hash: string
  from?: string
  to: string
  amount: string
  risk: RiskData['risk']
  score: number
  time: string
  timestamp: number
  status: TransactionStatus
  gasUsed?: string
  network?: string
  txType?: string
  remarks?: string
}

export const TX_HISTORY_UPDATED_EVENT = 'tx-history-updated'
export const ALERT_ADDED_EVENT = 'alert-added'

export interface SecurityAlert {
  id: string
  type: 'high-risk' | 'repeated-address' | 'large-amount' | 'success' | 'error'
  message: string
  timestamp: number
  severity: 'error' | 'warning' | 'success'
}

export interface LogTransactionInput {
  hash: string
  from?: string
  to: string
  amount: string
  network?: string
  txType?: string
  remarks?: string
}

export function logTransaction(tx: LogTransactionInput, risk: RiskData) {
  const history = JSON.parse(localStorage.getItem('txHistory') || '[]') as LoggedTransaction[]
  const now = new Date()

  const newTx: LoggedTransaction = {
    hash: tx.hash,
    from: tx.from,
    to: tx.to,
    amount: tx.amount,
    risk: risk.risk,
    score: risk.score,
    time: now.toISOString(),
    timestamp: now.getTime(),
    status: 'pending',
    network: tx.network ?? 'Shardeum',
    txType: tx.txType ?? 'send',
    remarks: tx.remarks,
  }

  history.unshift(newTx)
  localStorage.setItem('txHistory', JSON.stringify(history.slice(0, 50)))
  window.dispatchEvent(new Event(TX_HISTORY_UPDATED_EVENT))
}

export function saveDraft(form: { recipient: string; amount: string; from?: string }) {
  localStorage.setItem('txDraft', JSON.stringify(form))
}

export function getDraft(): { recipient: string; amount: string; from?: string } {
  return JSON.parse(localStorage.getItem('txDraft') || '{"recipient":"","amount":"","from":""}')
}

export function clearDraft() {
  localStorage.removeItem('txDraft')
}


export function updateTransactionStatus(hash: string, status: TransactionStatus, gasUsed?: string) {
  const history = JSON.parse(localStorage.getItem('txHistory') || '[]') as LoggedTransaction[]
  const tx = history.find((t) => t.hash === hash)
  if (tx) {
    tx.status = status
    if (gasUsed) tx.gasUsed = gasUsed
    localStorage.setItem('txHistory', JSON.stringify(history))
    window.dispatchEvent(new Event(TX_HISTORY_UPDATED_EVENT))
  }
}

export function getTransactionHistory(): LoggedTransaction[] {
  return JSON.parse(localStorage.getItem('txHistory') || '[]') as LoggedTransaction[]
}

export function addAlert(alert: Omit<SecurityAlert, 'id'>) {
  const alerts = JSON.parse(localStorage.getItem('securityAlerts') || '[]') as SecurityAlert[]
  const newAlert: SecurityAlert = {
    ...alert,
    id: `alert-${Date.now()}-${Math.random()}`,
  }
  alerts.unshift(newAlert)
  localStorage.setItem('securityAlerts', JSON.stringify(alerts.slice(0, 50)))
  window.dispatchEvent(new CustomEvent(ALERT_ADDED_EVENT, { detail: newAlert }))
  window.dispatchEvent(new Event('alert-updated'))
}

export function getAlerts(): SecurityAlert[] {
  return JSON.parse(localStorage.getItem('securityAlerts') || '[]') as SecurityAlert[]
}

export function toEthAmount(value: bigint): string {
  return ethers.formatEther(value)
}
