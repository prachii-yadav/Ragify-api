const Document = require('../models/Document');

/**
 * Score a document against a query using TF-IDF-style keyword matching.
 * Returns a normalized score between 0 and 1.
 */
function scoreDocument(doc, queryTokens) {
  const text = `${doc.title} ${doc.content} ${doc.tags.join(' ')}`.toLowerCase();
  const words = text.split(/\W+/);
  const wordCount = words.length;

  let matchCount = 0;
  for (const token of queryTokens) {
    const regex = new RegExp(`\\b${token}\\b`, 'gi');
    const matches = text.match(regex);
    if (matches) matchCount += matches.length;
  }

  // Normalize: matches per 100 words, capped at 1
  const rawScore = matchCount / Math.max(wordCount / 100, 1);
  return Math.min(rawScore / queryTokens.length, 1);
}

/**
 * Tokenize query: lowercase, remove stopwords, split on non-word chars.
 */
function tokenize(query) {
  const stopwords = new Set([
    'a', 'an', 'the', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
    'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could',
    'should', 'may', 'might', 'shall', 'can', 'need', 'dare', 'ought',
    'used', 'to', 'of', 'in', 'for', 'on', 'with', 'at', 'by', 'from',
    'and', 'or', 'but', 'if', 'so', 'yet', 'nor', 'not', 'what', 'how',
    'when', 'where', 'who', 'which', 'that', 'this', 'these', 'those',
    'i', 'me', 'my', 'we', 'our', 'you', 'your', 'he', 'she', 'it', 'they',
  ]);

  return query
    .toLowerCase()
    .split(/\W+/)
    .filter((t) => t.length > 2 && !stopwords.has(t));
}

/**
 * Derive confidence label from retrieval score.
 * This is computed from retrieval quality — NOT by the LLM.
 */
function deriveConfidence(topScore) {
  if (topScore >= 0.15) return 'high';
  if (topScore >= 0.05) return 'medium';
  return 'low';
}

/**
 * Retrieve the top-N relevant documents for a query.
 * Returns { docs, scores, confidence }.
 */
async function retrieveRelevantDocs(query, topN = 3) {
  const queryTokens = tokenize(query);
  if (queryTokens.length === 0) {
    return { docs: [], scores: [], confidence: 'low' };
  }

  const allDocs = await Document.find({});
  const scored = allDocs
    .map((doc) => ({ doc, score: scoreDocument(doc, queryTokens) }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, topN);

  const topScore = scored.length > 0 ? scored[0].score : 0;
  const confidence = deriveConfidence(topScore);

  return {
    docs: scored.map(({ doc }) => doc),
    scores: scored.map(({ score }) => score),
    confidence,
  };
}

module.exports = { retrieveRelevantDocs, tokenize, deriveConfidence };
