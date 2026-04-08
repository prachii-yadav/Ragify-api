require('dotenv').config({ path: '.env.test' });
const request = require('supertest');
const mongoose = require('mongoose');
const { app } = require('../src/app');
const Document = require('../src/models/Document');
const User = require('../src/models/User');
const QAHistory = require('../src/models/QAHistory');
const { initRateLimiter } = require('../src/middleware/rateLimiter.middleware');

// Mock Redis rate limiter so tests don't require a running Redis instance
jest.mock('../src/middleware/rateLimiter.middleware', () => ({
  initRateLimiter: jest.fn().mockResolvedValue(undefined),
  getAskRateLimiter: () => (_req, _res, next) => next(),
}));

// Mock the RAG service to avoid real LLM calls in tests
jest.mock('../src/services/rag.service', () => ({
  runRAGPipeline: jest.fn().mockResolvedValue({
    answer: 'Refunds are processed within 5-7 business days.',
    sources: [],
    confidence: 'high',
  }),
}));

let authToken;

beforeAll(async () => {
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/ragify_test');

  // Seed one document
  await Document.deleteMany({});
  await Document.create({
    title: 'Refund Policy',
    content: 'Refunds are processed within 5-7 business days.',
    tags: ['refund', 'policy'],
  });

  // Register + login to get a token
  await User.deleteMany({ email: 'test@example.com' });
  await request(app).post('/api/auth/register').send({ email: 'test@example.com', password: 'password123' });
  const loginRes = await request(app).post('/api/auth/login').send({ email: 'test@example.com', password: 'password123' });
  authToken = loginRes.body.token;
});

afterAll(async () => {
  await Document.deleteMany({});
  await User.deleteMany({ email: 'test@example.com' });
  await QAHistory.deleteMany({});
  await mongoose.disconnect();
});

describe('POST /api/ask', () => {
  it('returns structured JSON with answer, sources, and confidence', async () => {
    const res = await request(app)
      .post('/api/ask')
      .set('Authorization', `Bearer ${authToken}`)
      .send({ question: 'What is the refund policy?' });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('answer');
    expect(res.body).toHaveProperty('sources');
    expect(res.body).toHaveProperty('confidence');
    expect(['high', 'medium', 'low']).toContain(res.body.confidence);
    expect(Array.isArray(res.body.sources)).toBe(true);
  });

  it('returns 401 when no token is provided', async () => {
    const res = await request(app)
      .post('/api/ask')
      .send({ question: 'What is the refund policy?' });

    expect(res.status).toBe(401);
  });

  it('returns 401 for an invalid token', async () => {
    const res = await request(app)
      .post('/api/ask')
      .set('Authorization', 'Bearer invalid.token.here')
      .send({ question: 'What is the refund policy?' });

    expect(res.status).toBe(401);
  });

  it('returns 400 for a missing question field', async () => {
    const res = await request(app)
      .post('/api/ask')
      .set('Authorization', `Bearer ${authToken}`)
      .send({});

    expect(res.status).toBe(400);
  });
});

describe('GET /api/docs', () => {
  it('returns list of documents', async () => {
    const res = await request(app).get('/api/docs');
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('docs');
    expect(Array.isArray(res.body.docs)).toBe(true);
  });
});

describe('POST /api/auth', () => {
  it('registers a new user and returns a token', async () => {
    await User.deleteMany({ email: 'newuser@example.com' });
    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'newuser@example.com', password: 'securepass1' });

    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty('token');
    await User.deleteMany({ email: 'newuser@example.com' });
  });

  it('returns 409 when registering a duplicate email', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'test@example.com', password: 'password123' });

    expect(res.status).toBe(409);
  });
});
