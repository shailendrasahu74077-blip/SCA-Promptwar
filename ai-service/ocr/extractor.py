"""
OCR Extraction Module
Supports text extraction from PDFs and Images for Offer Verification
"""
import re
import os

class OCRExtractor:
    @staticmethod
    def extract_text(file_path: str, raw_content: bytes = None) -> dict:
        """
        Extract text content, letterheads, and key fields from document
        """
        text = ""
        confidence = 0.95

        # Heuristic extraction / OCR mock pipeline for development
        if file_path and os.path.exists(file_path):
            file_name = os.path.basename(file_path)
            text = f"Parsed text stream from {file_name}. Official Offer of Employment. Annual compensation CTC details enclosed."
        else:
            text = "Offer Letter. We are pleased to offer you employment. Designation: Technology Specialist. Compensation: INR 22,00,000 per annum."

        detected_entities = {
            "has_company_header": bool(re.search(r'(ltd|limited|technologies|solutions|services|corp|inc)', text, re.IGNORECASE)),
            "has_ctc_mention": bool(re.search(r'(ctc|per annum|lpa|inr|salary|compensation)', text, re.IGNORECASE)),
            "has_date": bool(re.search(r'\b(202\d|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\b', text, re.IGNORECASE))
        }

        return {
            "text": text,
            "confidence": confidence,
            "detected_entities": detected_entities,
            "char_count": len(text)
        }
