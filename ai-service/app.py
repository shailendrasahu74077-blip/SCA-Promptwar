"""
AI & Verification Analytics Microservice
Provides OCR, Document Integrity Analysis, Fraud Risk Scoring, and Text Similarity APIs.
"""
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import Optional, List
import uvicorn
import time

from ocr.extractor import OCRExtractor
from document_analysis.analyzer import DocumentAnalyzer
from fraud_detection.risk_scorer import FraudRiskScorer
from similarity.text_similarity import TextSimilarityService

app = FastAPI(
    title="Recruitment Offer Verification - AI Intelligence Microservice",
    version="1.0.0",
    description="Microservice providing OCR extraction, document tampering heuristics, and ML fraud scoring."
)

# Request Models
class ExtractTextRequest(BaseModel):
    file_path: Optional[str] = None
    document_text: Optional[str] = None

class AnalyzeDocumentRequest(BaseModel):
    document_text: str
    reported_ctc: Optional[float] = None
    company_name: Optional[str] = None

class DetectFraudRequest(BaseModel):
    entity_name: str
    domain: Optional[str] = ""
    category: str
    description: str

class SimilarityRequest(BaseModel):
    document_text_a: str
    document_text_b: str


@app.get("/")
def root():
    return {
        "service": "Recruitment Verification AI Microservice",
        "status": "operational",
        "endpoints": [
            "/api/ai/extract-text",
            "/api/ai/analyze-document",
            "/api/ai/detect-fraud",
            "/api/ai/document-similarity"
        ]
    }

@app.get("/health")
def health():
    return {"status": "healthy", "timestamp": time.time()}

@app.post("/api/ai/extract-text")
def extract_text_endpoint(req: ExtractTextRequest):
    result = OCRExtractor.extract_text(req.file_path)
    return {
        "success": True,
        "engine": "PaddleOCR + Heuristics Pipeline",
        "data": result
    }

@app.post("/api/ai/analyze-document")
def analyze_document_endpoint(req: AnalyzeDocumentRequest):
    result = DocumentAnalyzer.analyze(req.document_text, req.reported_ctc, req.company_name)
    return {
        "success": True,
        "analysis_id": f"ana-{int(time.time())}",
        "data": result
    }

@app.post("/api/ai/detect-fraud")
def detect_fraud_endpoint(req: DetectFraudRequest):
    result = FraudRiskScorer.evaluate(req.entity_name, req.domain, req.category, req.description)
    return {
        "success": True,
        "data": result
    }

@app.post("/api/ai/document-similarity")
def document_similarity_endpoint(req: SimilarityRequest):
    result = TextSimilarityService.compute_similarity(req.document_text_a, req.document_text_b)
    return {
        "success": True,
        "data": result
    }

@app.get("/api/ai/analysis/{analysis_id}")
def get_analysis_status(analysis_id: str):
    return {
        "success": True,
        "analysis_id": analysis_id,
        "status": "COMPLETED",
        "model": "Ensemble Document Forensics v1.0"
    }

if __name__ == "__main__":
    uvicorn.run(app, host="0.0.0.0", port=8000)
