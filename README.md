# Guardian AI Wallet (Updated)

Welcome to the full Guardian AI Wallet upgrade in the Shardeum-kit project. This README now reflects the enhanced dashboard, persistent local state, AI insights, agentic recommendations, and alerts system you requested.

## �️ Recent bugfix (March 24, 2026)

- Fixed blank risk tracker when transactional history is empty.
- Added `hasRiskData` sentinel in `guardian-wallet-ui/src/components/Dashboard.tsx` so both pie and timeline panels show helpful “no data yet” text rather than disappear.
- Normalized `risk` counting from localStorage and restored high/medium/low variables for stats cards.

## �📌 Features (Implemented)

### 1. Graph Dashboard + Live metrics
- Recharts-based analytics in `Dashboard.tsx`
- Pie chart: risk distribution (HIGH/MEDIUM/LOW)
- Bar chart: last 7 days transactions
- Stats cards: total tx, low/med/high risk, safety score
- On-chain statuses: pending / success / failed
- Repeated address detection + suspicious pattern insights

### 2. Transaction Tracking (full persistence)
- `txHistory` saved in `localStorage`
- Each transaction stores:
  - from, to, amount
  - risk level, score, recommendation
  - status, timestamp, gasUsed, network, txType, remarks
- `sendTransaction` updates status dynamically:
  - pending -> success via `.wait()`
  - failed on error
- Draft-capture:
  - user input saved in `localStorage` while typing
  - Rehydrate on page refresh

### 3. Alerts + Toasters
- `AlertBanner` shows important real-time security events
- `ToastContainer` shows UX messages (success/warning/error)
- `addAlert()` in `transactionLogger.ts` writes to `securityAlerts`
- Alerts event propagation ensures dashboard updates instantly
- Alert conditions:
  - HIGH risk (red)
  - repeated same recipient (warning)
  - large amount (>1 ETH)

### 4. AI Explanation + Agentic Decisioning
- Backend `/ai/explain` returns detailed human-friendly explanation
- Risk context: amount, address, behavior, reason list and recommendation
- UI component `AIExplanation` shows:
  - explanation text
  - agent decision + confidence + visual badge
- Decision types:
  - HIGH -> DO NOT PROCEED
  - MEDIUM -> PROCEED WITH CAUTION
  - LOW -> SAFE TO PROCEED

### 5. Smart UI additions
- Favorites + recent recipients + quick pick
- Backend formula with `riskEngine.ts` rules refactored
- `WalletConnect` supports network change warnings
- `Switch Network` button to Shardeum with `wallet_switchEthereumChain` / fallback
- Premium look+feel (glowing, animations, hover effects)

## 🧩 Full Project Structure

```
Guardian-Wallet-AI/
├─ guardian-wallet-ui/      # React frontend
│  ├─ src/
│  │  ├─ components/
│  │  │  ├─ Dashboard.tsx
│  │  │  ├─ SendTransaction.tsx
│  │  │  ├─ WalletConnect.tsx
│  │  │  ├─ RiskAlert.tsx
│  │  │  ├─ AlertBanner.tsx
│  │  │  ├─ AIExplanation.tsx
│  │  │  └─ ToastContainer.tsx
│  │  ├─ utils/
│  │  │  ├─ transactionLogger.ts
│  │  │  ├─ riskEngine.ts
│  │  │  ├─ toastManager.ts
│  │  │  ├─ address.ts
│  │  │  └─ network.ts
├─ backend-fastapi/         # FastAPI backend
│  ├─ app/
│  │  ├─ main.py
│  │  ├─ risk_engine.py
│  │  ├─ schemas.py
│  │  └─ ...
└─ Shardeum-kit/            # Hardhat contracts demo
```

## 🚀 Setup and Run (full)

### 1) Backend

```powershell
cd C:\Users\Dell\Desktop\Guardian-Wallet-AI\backend-fastapi
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

- Health: `http://localhost:8000/health`
- API docs: `http://localhost:8000/docs`
- Risk endpoint: `POST /risk/check`
- AI explanation endpoint: `POST /ai/explain`

### 2) Frontend

```powershell
cd C:\Users\Dell\Desktop\Guardian-Wallet-AI\guardian-wallet-ui
npm install
npm run dev
```

- Open: `http://localhost:5176` (or next available port)

## 🧪 Quick test flow

1. Unlock MetaMask and switch to Shardeum Testnet
2. Connect wallet
3. Enter target address + amount
4. Click **Check Risk**
5. Inspect risk alert + AI explanation + agent suggestion
6. Click **Proceed Anyway** to execute
7. Confirm in MetaMask
8. See dashboard update with alert + status + charts

## 🛠️ Tips

- If frontend port collision: use `npm run dev -- --port 5177`
- For clean state: clear `localStorage` keys `txHistory`, `securityAlerts`, `txDraft`

## 📈 Future enhancements (plotted)
- backend DB (Postgres) + authenticated users
- ML risk model with historical patterns
- phishing string detection + blacklist API
- live websocket updates for tx receipt
- richer analytics score leaderboard

