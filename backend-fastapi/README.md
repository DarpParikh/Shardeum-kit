# Guardian Wallet FastAPI Backend

Simple backend service for wallet risk analysis.

## Endpoints

- `GET /health` -> health check
- `POST /risk/check` -> returns risk level and reasons

Example request body:

```json
{
  "address": "0x0000000000000000000000000000000000000000",
  "amount": 0.8
}
```

## Run locally (Windows PowerShell)

```powershell
cd C:\Users\Dell\Desktop\Guardian-Wallet-AI\backend-fastapi
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Open:

- API docs: http://localhost:8000/docs
- Health: http://localhost:8000/health
