const { z } = require('zod');
const { runRAGPipeline } = require('../services/rag.service');
const QAHistory = require('../models/QAHistory');
const logger = require('../config/logger');

const askSchema = z.object({
  question: z.string().min(3).max(500),
});

async function ask(req, res, next) {
  const start = Date.now();
  try {
    const { question } = askSchema.parse(req.body);
    const result = await runRAGPipeline(question);
    const latencyMs = Date.now() - start;

    // Persist to history
    await QAHistory.create({
      userId: req.user._id,
      question,
      answer: result.answer,
      sources: result.sources,
      confidence: result.confidence,
      latencyMs,
    });

    // Structured log
    logger.info({
      event: 'ask',
      userId: req.user._id.toString(),
      question: question.slice(0, 80),
      latencyMs,
      confidence: result.confidence,
    });

    res.json(result);
  } catch (err) {
    next(err);
  }
}

async function history(req, res, next) {
  try {
    const records = await QAHistory.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(10)
      .select('-userId');
    res.json({ count: records.length, history: records });
  } catch (err) {
    next(err);
  }
}

module.exports = { ask, history };
