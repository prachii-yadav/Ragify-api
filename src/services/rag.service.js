const { ChatGroq } = require('@langchain/groq');
const { PromptTemplate } = require('@langchain/core/prompts');
const { z } = require('zod');
const { retrieveRelevantDocs } = require('./retrieval.service');

// Zod schema for the structured LLM response
const answerSchema = z.object({
  answer: z.string().describe('The answer to the question, grounded strictly in the provided context.'),
  sources: z.array(z.string()).describe('List of document IDs used to answer the question.'),
});

const RAG_PROMPT = `You are a precise Q&A assistant. Answer the user's question using ONLY the context documents provided below.

Rules:
- If the answer cannot be found in the context, respond with: "I don't have enough information in the provided documents to answer this question."
- Do NOT use any external knowledge or make assumptions beyond the context.
- Be concise and factual.
- In "sources", list only the document IDs (e.g. "doc_abc123") that you actually used.

Context Documents:
{context}

Question: {question}

Respond as valid JSON matching this shape:
{{
  "answer": "<your answer>",
  "sources": ["<doc_id>", ...]
}}`;

const promptTemplate = PromptTemplate.fromTemplate(RAG_PROMPT);

function buildContext(docs) {
  return docs
    .map(
      (doc, i) =>
        `[Document ${i + 1}] ID: ${doc._id}\nTitle: ${doc.title}\nContent: ${doc.content}\nTags: ${doc.tags.join(', ')}`,
    )
    .join('\n\n---\n\n');
}

async function runRAGPipeline(question) {
  const topN = parseInt(process.env.TOP_N_DOCS || '3', 10);
  const { docs, confidence } = await retrieveRelevantDocs(question, topN);

  const llm = new ChatGroq({
    apiKey: process.env.GROQ_API_KEY,
    model: process.env.GROQ_MODEL || 'llama3-8b-8192',
    temperature: 0,
  });

  // If no docs retrieved, return early without calling LLM
  if (docs.length === 0) {
    return {
      answer: "I don't have enough information in the provided documents to answer this question.",
      sources: [],
      confidence: 'low',
    };
  }

  const context = buildContext(docs);
  const prompt = await promptTemplate.format({ context, question });

  const response = await llm.invoke(prompt);
  const rawText = response.content.trim();

  // Extract JSON from response (handles markdown code blocks)
  const jsonMatch = rawText.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error('LLM did not return valid JSON');
  }

  const parsed = answerSchema.parse(JSON.parse(jsonMatch[0]));

  // Filter sources to only valid doc IDs from retrieved set
  const validIds = new Set(docs.map((d) => d._id.toString()));
  const filteredSources = parsed.sources.filter((s) => validIds.has(s));

  return {
    answer: parsed.answer,
    sources: filteredSources,
    confidence, // derived from retrieval score, NOT from LLM
  };
}

module.exports = { runRAGPipeline };
