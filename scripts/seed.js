require('dotenv').config();
const mongoose = require('mongoose');
const Document = require('../src/models/Document');

const sampleDocuments = [
  {
    title: 'Refund Policy',
    content:
      'Refunds are processed within 5-7 business days after the return is received and inspected. ' +
      'To be eligible for a refund, items must be unused and in original packaging. ' +
      'Digital products and downloadable software are non-refundable once accessed. ' +
      'To initiate a refund, contact support@example.com with your order ID within 30 days of purchase.',
    tags: ['refund', 'policy', 'returns', 'billing'],
  },
  {
    title: 'Shipping & Delivery',
    content:
      'Standard shipping takes 5-10 business days. Express shipping (2-3 business days) is available for an additional fee. ' +
      'Free standard shipping is offered on all orders over $50. ' +
      'International orders may be subject to customs duties and additional delivery delays. ' +
      'Once your order ships, you will receive a tracking number via email.',
    tags: ['shipping', 'delivery', 'tracking', 'international'],
  },
  {
    title: 'Account & Password Reset',
    content:
      'To reset your password, click "Forgot Password" on the login page and enter your registered email address. ' +
      'A reset link valid for 15 minutes will be sent to that email. ' +
      'If you do not receive the email, check your spam folder or contact support. ' +
      'For security, passwords must be at least 8 characters and include a number and a special character.',
    tags: ['account', 'password', 'security', 'login', 'reset'],
  },
  {
    title: 'Subscription Plans & Pricing',
    content:
      'We offer three subscription tiers: Basic ($9/month), Pro ($29/month), and Enterprise (custom pricing). ' +
      'The Basic plan includes up to 5 projects and 10 GB storage. ' +
      'The Pro plan includes unlimited projects, 100 GB storage, and priority support. ' +
      'Enterprise plans include dedicated infrastructure, SLA guarantees, and a dedicated account manager. ' +
      'All plans come with a 14-day free trial. Annual billing provides a 20% discount.',
    tags: ['subscription', 'pricing', 'plans', 'billing', 'trial'],
  },
  {
    title: 'Data Privacy & GDPR Compliance',
    content:
      'We are fully GDPR compliant and do not sell your personal data to third parties. ' +
      'All data is encrypted at rest using AES-256 and in transit using TLS 1.3. ' +
      'You may request a full export of your personal data at any time from your account settings. ' +
      'To request data deletion, submit a request to privacy@example.com and it will be processed within 30 days. ' +
      'Our servers are located in the EU (Frankfurt) and US (Virginia) regions.',
    tags: ['privacy', 'gdpr', 'data', 'security', 'compliance'],
  },
  {
    title: 'Technical Support & SLA',
    content:
      'Technical support is available 24/7 for Pro and Enterprise customers via live chat and email. ' +
      'Basic plan customers receive email support with a response time of up to 48 hours on business days. ' +
      'Critical issues (P1) are acknowledged within 1 hour for Enterprise customers. ' +
      'Our uptime SLA guarantees 99.9% availability. Scheduled maintenance windows are announced 72 hours in advance. ' +
      'Status updates are posted at status.example.com.',
    tags: ['support', 'sla', 'uptime', 'maintenance', 'technical'],
  },
  {
    title: 'API Rate Limits & Quotas',
    content:
      'The API enforces rate limits to ensure fair usage. Basic plan: 100 requests/minute. ' +
      'Pro plan: 1000 requests/minute. Enterprise: custom limits negotiated per contract. ' +
      'When a rate limit is exceeded, the API returns HTTP 429 with a Retry-After header. ' +
      'API keys can be managed from the Developer Settings page in your dashboard. ' +
      'Webhook delivery is retried up to 5 times with exponential backoff on failure.',
    tags: ['api', 'rate-limit', 'quota', 'developer', 'webhook'],
  },
];

async function seed() {
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/ragify');
  console.log('Connected to MongoDB');

  await Document.deleteMany({});
  console.log('Cleared existing documents');

  const inserted = await Document.insertMany(sampleDocuments);
  console.log(`Seeded ${inserted.length} documents:`);
  inserted.forEach((doc) => console.log(`  [${doc._id}] ${doc.title}`));

  await mongoose.disconnect();
  console.log('Done');
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
