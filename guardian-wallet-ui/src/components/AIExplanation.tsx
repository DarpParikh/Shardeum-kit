import { useEffect, useState } from 'react'
import type { RiskData } from '../utils/riskEngine'

interface AIExplanationProps {
  risk: RiskData
  address: string
  amount: string
}

function AIExplanation({ risk, address, amount }: AIExplanationProps) {
  const [explanation, setExplanation] = useState<string>('')
  const [loading, setLoading] = useState(true)
  const [agentDecision, setAgentDecision] = useState<{ decision: string; confidence: number; color: string }>()

  useEffect(() => {
    const fetchExplanation = async () => {
      try {
        const response = await fetch('http://localhost:8000/ai/explain', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            address,
            amount: parseFloat(amount),
            risk: risk.risk,
            reasons: risk.reasons,
          }),
        })

        if (response.ok) {
          const data = await response.json()
          setExplanation(data.explanation)

          // Simulate agent decision
          const confidence = Math.max(0.5, 1 - risk.score / 100)
          let decision = 'REVIEW'
          let color = 'yellow'

          if (risk.risk === 'HIGH') {
            decision = '🚫 DO NOT PROCEED'
            color = 'red'
          } else if (risk.risk === 'MEDIUM') {
            decision = '⚠️ PROCEED WITH CAUTION'
            color = 'yellow'
          } else {
            decision = '✅ SAFE TO PROCEED'
            color = 'green'
          }

          setAgentDecision({
            decision,
            confidence: parseFloat((confidence * 100).toFixed(1)),
            color,
          })
        }
      } catch (error) {
        console.error('Failed to fetch AI explanation:', error)
        setExplanation('Unable to load AI explanation at this time.')
      } finally {
        setLoading(false)
      }
    }

    fetchExplanation()
  }, [risk, address, amount])

  return (
    <div className="space-y-4">
      {/* AI Explanation */}
      <div className="rounded-xl border border-purple-400/30 bg-purple-500/10 p-5 backdrop-blur-md">
        <div className="flex items-center gap-2 mb-3">
          <span className="text-2xl">🧠</span>
          <h3 className="text-lg font-semibold text-purple-100">AI Analysis</h3>
        </div>

        {loading ? (
          <div className="space-y-2">
            <div className="h-4 bg-purple-500/20 rounded animate-pulse"></div>
            <div className="h-4 bg-purple-500/20 rounded animate-pulse w-5/6"></div>
            <div className="h-4 bg-purple-500/20 rounded animate-pulse w-4/6"></div>
          </div>
        ) : (
          <p className="text-purple-100 leading-relaxed text-sm">{explanation}</p>
        )}
      </div>

      {/* Agent Decision */}
      {agentDecision && (
        <div
          className={`rounded-xl border ${
            agentDecision.color === 'red'
              ? 'border-red-400/30 bg-red-500/10'
              : agentDecision.color === 'yellow'
                ? 'border-yellow-400/30 bg-yellow-500/10'
                : 'border-green-400/30 bg-green-500/10'
          } p-5 backdrop-blur-md`}
        >
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-sm font-semibold text-gray-100">🤖 Agent Decision</h3>
            <span
              className={`text-xs font-semibold ${
                agentDecision.color === 'red'
                  ? 'text-red-300'
                  : agentDecision.color === 'yellow'
                    ? 'text-yellow-300'
                    : 'text-green-300'
              }`}
            >
              Confidence: {agentDecision.confidence}%
            </span>
          </div>
          <p
            className={`text-lg font-bold ${
              agentDecision.color === 'red'
                ? 'text-red-100'
                : agentDecision.color === 'yellow'
                  ? 'text-yellow-100'
                  : 'text-green-100'
            }`}
          >
            {agentDecision.decision}
          </p>
        </div>
      )}
    </div>
  )
}

export default AIExplanation
