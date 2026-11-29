const db = require('../config/database');
const { textFingerprint } = require('../utils/hash.util');

class DuplicateDetectionService {
  /**
   * Check if a document hash or similarity matches any previously recorded documents
   */
  static checkDuplicate({ fileHash, extractedText = '', offerCode = null, currentOfferId = null }) {
    const results = {
      isExactDuplicate: false,
      isFuzzyDuplicate: false,
      flagged: false,
      matchCount: 0,
      matches: []
    };

    if (!fileHash && !extractedText) return results;

    // 1. Check exact SHA-256 match using O(1) hash index
    const indexedMatches = db.getHashesBySha ? db.getHashesBySha(fileHash) : [];
    const exactMatches = indexedMatches.length > 0
      ? indexedMatches.filter(doc => !currentOfferId || doc.offer_id !== currentOfferId)
      : db.document_hashes.filter(doc => (!currentOfferId || doc.offer_id !== currentOfferId) && doc.sha256_hash === fileHash);

    if (exactMatches.length > 0) {
      results.isExactDuplicate = true;
      results.flagged = true;
      for (const m of exactMatches) {
        const relatedOffer = db.getOfferByIdOrCode ? db.getOfferByIdOrCode(m.offer_id) : db.offers.find(o => o.id === m.offer_id);
        results.matches.push({
          type: 'EXACT_HASH_MATCH',
          offerId: m.offer_id,
          offerCode: relatedOffer?.offer_code || 'Unknown',
          companyName: relatedOffer?.company_name || 'Unknown',
          candidateName: relatedOffer?.candidate_name || 'Unknown',
          status: relatedOffer?.verification_status || 'Unknown',
          uploadedAt: m.created_at,
          confidence: 1.0,
          description: 'Identical SHA-256 cryptographic document checksum detected.'
        });
      }
    }

    // 2. Extracted text similarity / Offer code collision
    if (extractedText && extractedText.length > 20) {
      const incomingFingerprint = textFingerprint(extractedText);

      for (const doc of db.document_hashes) {
        if (currentOfferId && doc.offer_id === currentOfferId) continue;
        if (exactMatches.some(m => m.id === doc.id)) continue;

        if (doc.extracted_text_snippet) {
          const existingFingerprint = textFingerprint(doc.extracted_text_snippet);
          const similarity = this.calculateJaccardSimilarity(incomingFingerprint, existingFingerprint);

          if (similarity >= 0.70) {
            results.isFuzzyDuplicate = true;
            results.flagged = true;
            const relatedOffer = db.offers.find(o => o.id === doc.offer_id);
            results.matches.push({
              type: 'HIGH_TEXT_SIMILARITY',
              offerId: doc.offer_id,
              offerCode: relatedOffer?.offer_code || 'Unknown',
              companyName: relatedOffer?.company_name || 'Unknown',
              candidateName: relatedOffer?.candidate_name || 'Unknown',
              status: relatedOffer?.verification_status || 'Unknown',
              uploadedAt: doc.created_at,
              confidence: parseFloat(similarity.toFixed(2)),
              description: `High textual similarity (${Math.round(similarity * 100)}%) matching another uploaded offer.`
            });
          }
        }
      }
    }

    results.matchCount = results.matches.length;
    return results;
  }

  static calculateJaccardSimilarity(str1, str2) {
    if (!str1 || !str2) return 0;
    const set1 = new Set();
    const set2 = new Set();
    const k = 4; // 4-grams

    for (let i = 0; i < str1.length - k + 1; i++) {
      set1.add(str1.substring(i, i + k));
    }
    for (let i = 0; i < str2.length - k + 1; i++) {
      set2.add(str2.substring(i, i + k));
    }

    if (set1.size === 0 || set2.size === 0) return 0;

    let intersectionCount = 0;
    for (const item of set1) {
      if (set2.has(item)) intersectionCount++;
    }

    const unionSize = set1.size + set2.size - intersectionCount;
    return unionSize > 0 ? intersectionCount / unionSize : 0;
  }
}

module.exports = DuplicateDetectionService;
