ZERO_ADDRESS = "0x0000000000000000000000000000000000000000"


def check_risk(address: str, amount: float) -> dict:
    reasons: list[str] = []

    normalized = address.strip()

    if amount > 0.5:
        reasons.append("Amount is above the 0.5 ETH safety threshold.")

    if not normalized.startswith("0x") or len(normalized) != 42:
        reasons.append("Recipient address format looks invalid.")

    if normalized.lower() == ZERO_ADDRESS:
        reasons.append("Recipient is the zero address, which is unsafe.")

    if normalized.lower() == ZERO_ADDRESS or amount > 0.5:
        level = "HIGH"
    elif not normalized.startswith("0x") or len(normalized) != 42:
        level = "MEDIUM"
    else:
        level = "LOW"

    if not reasons:
        reasons = ["No obvious risk rules were triggered."]

    return {"level": level, "reasons": reasons}


def generate_ai_explanation(
    address: str, amount: float, risk_level: str, reasons: list[str]
) -> str:
    """Generate a human-readable AI explanation for the transaction risk."""

    base_message = ""
    contextual_info = ""

    # Base message based on risk level
    if risk_level == "HIGH":
        base_message = (
            "🚨 **High Risk Transaction Detected** 🚨\n\n"
            "This transaction carries significant risks and we strongly recommend reviewing it carefully before proceeding."
        )
    elif risk_level == "MEDIUM":
        base_message = (
            "⚠️ **Medium Risk Transaction** ⚠️\n\n"
            "This transaction has some risk factors. Please proceed with caution and verify all details."
        )
    else:
        base_message = (
            "✅ **Low Risk Transaction** ✅\n\n"
            "This transaction appears to be relatively safe based on our analysis."
        )

    # Add context about the amount
    if amount > 10:
        contextual_info += (
            f"• **Large Amount**: You're sending {amount} ETH, which is a substantial amount. "
            "Take extra care to verify the recipient address is correct.\n"
        )
    elif amount > 0.5:
        contextual_info += (
            f"• **Moderate Amount**: You're sending {amount} ETH. "
            "Verify the address before confirming the transaction.\n"
        )
    else:
        contextual_info += f"• **Small Amount**: You're sending {amount} ETH, which is a manageable amount.\n"

    # Add context about the address
    addr_preview = address[:6] + "..." + address[-4:] if len(address) > 10 else address
    contextual_info += f"• **Recipient Address**: {addr_preview}\n"

    # Add specific reason details
    if reasons:
        contextual_info += "\n**Risk Factors Identified:**\n"
        for i, reason in enumerate(reasons, 1):
            contextual_info += f"{i}. {reason}\n"

    # Add recommendations
    recommendations = ""
    if risk_level == "HIGH":
        recommendations = (
            "\n**Recommendations:**\n"
            "1. ⛔ **STOP** - Do not proceed unless you are absolutely certain\n"
            "2. 🔍 Double-check the recipient address using multiple sources\n"
            "3. 💬 Contact the sender to confirm the address if possible\n"
            "4. 🔐 Make sure your wallet is secure and not compromised"
        )
    elif risk_level == "MEDIUM":
        recommendations = (
            "\n**Recommendations:**\n"
            "1. ✅ Review all transaction details carefully\n"
            "2. 🔍 Verify the recipient address is correct\n"
            "3. 🛡️ Check your wallet security\n"
            "4. 💡 Consider sending a small test amount first if unsure"
        )
    else:
        recommendations = (
            "\n**Recommendations:**\n"
            "1. ✅ This transaction appears safe\n"
            "2. 📝 Still verify the address is correct\n"
            "3. 🔐 Ensure your wallet security is up to date"
        )

    return f"{base_message}\n\n{contextual_info}{recommendations}"

