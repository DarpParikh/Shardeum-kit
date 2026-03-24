from pydantic import BaseModel, Field


class RiskCheckRequest(BaseModel):
    address: str = Field(..., description="Recipient wallet address")
    amount: float = Field(..., gt=0, description="Amount in ETH")


class RiskCheckResponse(BaseModel):
    level: str
    reasons: list[str]


class AIExplainRequest(BaseModel):
    address: str = Field(..., description="Recipient wallet address")
    amount: float = Field(..., gt=0, description="Amount in ETH")
    risk: str = Field(..., description="Risk level (HIGH, MEDIUM, LOW)")
    reasons: list[str] = Field(..., description="List of risk reasons")


class AIExplainResponse(BaseModel):
    explanation: str = Field(..., description="Human-readable AI explanation")

