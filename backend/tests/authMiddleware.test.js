import { describe, it, expect, vi } from 'vitest';
import jwt from 'jsonwebtoken';
import env from '../src/config/env';
import { authenticateToken, requireAdmin } from '../src/middleware/auth';

describe('Auth & RBAC Middleware', () => {
  it('rejects requests without Bearer token', () => {
    const req = { headers: {} };
    const next = vi.fn();
    authenticateToken(req, {}, next);
    expect(next).toHaveBeenCalledOnce();
    expect(next.mock.calls[0][0].statusCode).toBe(401);
  });

  it('attaches decoded user for valid JWT token', () => {
    const token = jwt.sign({ id: 1, username: 'tester', email: 't@fresnel.io', role: 'PLAYER' }, env.jwtSecret);
    const req = { headers: { authorization: `Bearer ${token}` } };
    const next = vi.fn();
    authenticateToken(req, {}, next);
    expect(req.user.username).toBe('tester');
    expect(next).toHaveBeenCalledWith();
  });

  it('blocks non-admin users in requireAdmin', () => {
    const req = { user: { id: 2, role: 'PLAYER' } };
    const next = vi.fn();
    requireAdmin(req, {}, next);
    expect(next.mock.calls[0][0].statusCode).toBe(403);
  });
});
