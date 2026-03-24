from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.risk_engine import check_risk, generate_ai_explanation
from app.schemas import RiskCheckRequest, RiskCheckResponse, AIExplainRequest, AIExplainResponse

app = FastAPI(
    title="Guardian Wallet Backend",
    description="FastAPI backend for Guardian AI Wallet risk checks",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health() -> dict:
    return {"status": "ok"}


@app.post("/risk/check", response_model=RiskCheckResponse)
def risk_check(payload: RiskCheckRequest) -> dict:
    return check_risk(payload.address, payload.amount)


@app.post("/ai/explain", response_model=AIExplainResponse)
def ai_explain(payload: AIExplainRequest) -> dict:
    explanation = generate_ai_explanation(
        address=payload.address,
        amount=payload.amount,
        risk_level=payload.risk,
        reasons=payload.reasons,
    )
    return {"explanation": explanation}

