"""
Document Similarity and Semantic Comparison Module
"""
import re

class TextSimilarityService:
    @staticmethod
    def compute_similarity(doc1: str, doc2: str) -> dict:
        """
        Calculates n-gram Jaccard similarity across two offer letters
        """
        if not doc1 or not doc2:
            return {"similarity": 0.0, "is_collusion_risk": False}

        def get_words(t):
            return set(re.findall(r'\b\w{3,}\b', t.lower()))

        words1 = get_words(doc1)
        words2 = get_words(doc2)

        if not words1 or not words2:
            return {"similarity": 0.0, "is_collusion_risk": False}

        intersection = len(words1.intersection(words2))
        union = len(words1.union(words2))
        sim = round(intersection / union, 3) if union > 0 else 0.0

        return {
            "similarity": sim,
            "is_collusion_risk": sim >= 0.85,
            "common_token_count": intersection,
            "assessment": "High semantic overlap" if sim >= 0.70 else "Independent document content"
        }
