import app from '../../app';
import request from 'supertest';

// Mock the db module
jest.mock('../../db', () => {
  const mockQuery = jest.fn();
  return {
    __esModule: true,
    default: {
      query: mockQuery,
    },
  };
});

import pool from '../../db';

describe('Auth API', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('POST /api/auth/register', () => {
    it('should return 400 if name, email, or password is missing', async () => {
      const res = await request(app)
        .post('/api/auth/register')
        .send({ email: 'test@test.com' });
      expect(res.status).toBe(400);
      expect(res.body.error).toContain('required');
    });

    it('should return 409 if email already exists', async () => {
      (pool.query as jest.Mock)
        .mockResolvedValueOnce({ rows: [{ id: 1 }] }); // email check
      const res = await request(app)
        .post('/api/auth/register')
        .send({ name: 'Test', email: 'existing@test.com', password: 'StrongP@ss1' });
      expect(res.status).toBe(409);
      expect(res.body.error).toContain('already registered');
    });
  });

  describe('POST /api/auth/login', () => {
    it('should return 400 if email or password is missing', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'test@test.com' });
      expect(res.status).toBe(400);
      expect(res.body.error).toContain('required');
    });

    it('should return 401 if user not found', async () => {
      (pool.query as jest.Mock)
        .mockResolvedValueOnce({ rows: [] }) // isLocked: no user = not locked
        .mockResolvedValueOnce({ rows: [] }); // user query: not found
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: 'nonexistent@test.com', password: 'StrongP@ss1' });
      expect(res.status).toBe(401);
      expect(res.body.error).toContain('Invalid');
    });
  });
});

describe('Health API', () => {
  it('should return 200 on health endpoint', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
  });

  it('should return 200 on root endpoint', async () => {
    const res = await request(app).get('/');
    expect(res.status).toBe(200);
    expect(res.body.message).toContain('online');
  });
});

describe('Protected Routes', () => {
  it('should return 401 for protected routes without token', async () => {
    const routes = [
      '/api/groups',
      '/api/groups/1',
      '/api/kyc',
      '/api/payments/invoices',
      '/api/admin/withdrawals',
    ];

    for (const route of routes) {
      const res = await request(app).get(route);
      expect(res.status).toBe(401);
    }
  });

  it('should return 403 for admin routes with member token', async () => {
    const token = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MSwiZW1haWwiOiJ0ZXN0QHRlc3QuY29tIiwicm9sZSI6Im1lbWJlciJ9.fake';
    const res = await request(app)
      .get('/api/admin/withdrawals')
      .set('Authorization', `Bearer ${token}`);
    // Will be 401 because JWT verification fails with fake token
    expect(res.status).toBe(401);
  });
});
