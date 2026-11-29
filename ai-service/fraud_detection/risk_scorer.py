"""
Fraud Risk Scoring Model
Evaluates recruitment activity features to compute fraud probability
"""

class FraudRiskScorer:
    @staticmethod
    def evaluate(entity_name: str, domain: str, category: str, description: str) -> dict:
        risk_score = 10
        flags = []

        desc_lower = description.lower() if description else ""
        domain_lower = domain.lower() if domain else ""

        # Flag 1: Upfront money or fees
        if any(w in desc_lower for w in ["fee", "charge", "deposit", "upi", "pay", "rupees", "transfer"]):
            risk_score += 45
            flags.append("Financial solicitation flagged in recruitment context")

        # Flag 2: Phishing/Free domain
        if any(ext in domain_lower for ext in [".top", ".xyz", ".online", ".site", ".work", ".cfd"]):
            risk_score += 30
            flags.append("High-risk top level domain (frequently leveraged in phishing recruitment scams)")

        # Flag 3: Urgent pressure
        if any(w in desc_lower for w in ["urgent", "within 24 hours", "immediate payment", "forfeit"]):
            risk_score += 15
            flags.append("High pressure psychological coercion tactics detected")

        risk_score = min(risk_score, 100)
        verdict = "Low Risk"
        if risk_score >= 60:
            verdict = "Substantiated Fraud Risk"
        elif risk_score >= 35:
            verdict = "Suspicious - Requires Review"

        return {
            "fraud_probability": round(risk_score / 100.0, 2),
            "risk_score": risk_score,
            "verdict": verdict,
            "detected_signals": flags
        }
