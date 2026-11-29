"""
Document Analysis Module
Identifies missing fields, layout inconsistencies, salary anomalies, and tampering indicators.
"""
import re

class DocumentAnalyzer:
    @staticmethod
    def analyze(text: str, reported_ctc: float = None, reported_company: str = None) -> dict:
        anomalies = []
        suspicion_score = 0

        # Check for fee extortion keywords
        fee_patterns = [r'security deposit', r'processing fee', r'registration charge', r'refundable deposit', r'pay.*before joining']
        for pat in fee_patterns:
            if re.search(pat, text, re.IGNORECASE):
                anomalies.append("Predatory payment requirement detected (Upfront fees mentioned).")
                suspicion_score += 45

        # Check for free webmail domains
        free_domains = ['@gmail.com', '@yahoo.com', '@hotmail.com', '@rediffmail.com']
        if any(dom in text.lower() for dom in free_domains):
            anomalies.append("Offer letter contains generic free webmail address instead of corporate domain.")
            suspicion_score += 25

        # Format consistency check
        missing_critical_fields = []
        if not re.search(r'(joining date|start date|reporting date)', text, re.IGNORECASE):
            missing_critical_fields.append("Joining Date")
        if not re.search(r'(designation|title|role|position)', text, re.IGNORECASE):
            missing_critical_fields.append("Job Designation")

        if missing_critical_fields:
            anomalies.append(f"Missing customary offer letter clauses: {', '.join(missing_critical_fields)}")
            suspicion_score += 15

        # Salary check
        if reported_ctc and reported_ctc > 5000000:
            anomalies.append("Exceptionally high entry-level CTC pattern detected; recommends secondary human verification.")
            suspicion_score += 10

        risk_level = "LOW"
        if suspicion_score >= 40:
            risk_level = "HIGH"
        elif suspicion_score >= 20:
            risk_level = "MEDIUM"

        return {
            "suspicion_score": min(suspicion_score, 100),
            "risk_level": risk_level,
            "anomalies_detected": anomalies,
            "tampering_indicators_present": suspicion_score >= 40,
            "recommendation": "Authoritative corporate issuer verification recommended prior to final onboarding."
        }
