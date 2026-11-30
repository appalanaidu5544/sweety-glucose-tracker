process.env.NODE_ENV = 'test';
// Fallback so tests still work if a reviewer's .env has no JWT_SECRET
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-only-secret';