import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../app.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { env } from '../config/env.js';
import { createAuthLimiter } from '../middleware/rateLimiter.js';
import User from '../models/User.js';
import Issue, { Counter } from '../models/Issue.js';
import Activity from '../models/Activity.js';

const app = createApp();
let mongoServer;

async function bootstrapAdminAccount(
  overrides = {},
  targetApp = app
) {
  const payload = {
    name: 'Elena Rostova',
    email: 'elena.admin@friggacloud.dev',
    password: 'Password123',
    ...overrides,
  };
  const res = await request(targetApp)
    .post('/api/auth/bootstrap-admin')
    .send(payload);
  return res;
}

async function registerDeveloperAccount(
  overrides = {},
  targetApp = app
) {
  const payload = {
    name: 'Marcus Vance',
    email: 'marcus.dev@friggacloud.dev',
    password: 'Password123',
    ...overrides,
  };
  const res = await request(targetApp).post('/api/auth/register').send(payload);
  return res;
}

describe('DevTrack Security Hardening — Auth, RBAC, Rate Limit, CORS & Audit', () => {
  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await connectDB(mongoServer.getUri());
  });

  afterEach(async () => {
    await Promise.all([
      User.deleteMany({}),
      Issue.deleteMany({}),
      Activity.deleteMany({}),
      Counter.deleteMany({}),
    ]);
  });

  afterAll(async () => {
    await disconnectDB();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  it('bootstraps initial Admin once, hashes password with bcrypt, and locks subsequent bootstrap', async () => {
    const initialStatus = await request(app).get('/api/auth/bootstrap-status');
    expect(initialStatus.status).toBe(200);
    expect(initialStatus.body.data.hasAdmin).toBe(false);

    const bootstrapRes = await bootstrapAdminAccount();
    expect(bootstrapRes.status).toBe(201);
    expect(bootstrapRes.body.data.token).toBeTruthy();
    expect(bootstrapRes.body.data.user.role).toBe('Admin');
    expect(bootstrapRes.body.data.user.passwordHash).toBeUndefined();

    // Verify stored user in MongoDB has bcrypt hash and NOT plaintext
    const storedUser = await User.findOne({
      email: 'elena.admin@friggacloud.dev',
    }).select('+passwordHash');
    expect(storedUser).not.toBeNull();
    expect(storedUser.passwordHash).toMatch(/^\$2[aby]\$/);
    expect(storedUser.passwordHash).not.toBe('Password123');

    const afterStatus = await request(app).get('/api/auth/bootstrap-status');
    expect(afterStatus.body.data.hasAdmin).toBe(true);

    // Second bootstrap must fail with 403
    const secondBootstrap = await bootstrapAdminAccount({
      email: 'attacker@example.com',
    });
    expect(secondBootstrap.status).toBe(403);
  });

  it('registers Developer accounts, blocks Admin role escalation, and rejects duplicate emails or weak passwords', async () => {
    const escalationRes = await request(app).post('/api/auth/register').send({
      name: 'Escalation Attempt',
      email: 'escalate@friggacloud.dev',
      password: 'Password123',
      role: 'Admin',
    });
    expect(escalationRes.status).toBe(403);

    const weakPwdRes = await request(app).post('/api/auth/register').send({
      name: 'Weak User',
      email: 'weak@friggacloud.dev',
      password: 'short',
    });
    expect(weakPwdRes.status).toBe(400);

    const nosqlInjectionRes = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Injector',
        email: { $gt: '' },
        password: 'Password123',
      });
    expect(nosqlInjectionRes.status).toBe(400);

    const registerRes = await registerDeveloperAccount();
    expect(registerRes.status).toBe(201);
    expect(registerRes.body.data.user.role).toBe('Developer');
    expect(registerRes.body.data.token).toBeTruthy();

    const dupRes = await registerDeveloperAccount();
    expect(dupRes.status).toBe(409);
  });

  it('authenticates valid credentials and rejects invalid passwords or deactivated accounts', async () => {
    await registerDeveloperAccount();

    const wrongPwd = await request(app).post('/api/auth/login').send({
      email: 'marcus.dev@friggacloud.dev',
      password: 'WrongPassword1',
    });
    expect(wrongPwd.status).toBe(401);

    const unknownUser = await request(app).post('/api/auth/login').send({
      email: 'nobody@friggacloud.dev',
      password: 'Password123',
    });
    expect(unknownUser.status).toBe(401);

    const validLogin = await request(app).post('/api/auth/login').send({
      email: 'marcus.dev@friggacloud.dev',
      password: 'Password123',
    });
    expect(validLogin.status).toBe(200);
    expect(validLogin.body.data.token).toBeTruthy();
    expect(validLogin.body.data.user.email).toBe('marcus.dev@friggacloud.dev');

    // Deactivate user and verify login + token usage fail with 403
    await User.updateOne(
      { email: 'marcus.dev@friggacloud.dev' },
      { $set: { isActive: false } }
    );

    const deactivatedLogin = await request(app).post('/api/auth/login').send({
      email: 'marcus.dev@friggacloud.dev',
      password: 'Password123',
    });
    expect(deactivatedLogin.status).toBe(403);

    const deactivatedTokenReq = await request(app)
      .get('/api/issues')
      .set('Authorization', `Bearer ${validLogin.body.data.token}`);
    expect(deactivatedTokenReq.status).toBe(403);
  });

  it('rejects unauthenticated requests, malformed JWTs, and expired JWTs with 401', async () => {
    const devRes = await registerDeveloperAccount();
    const userId = devRes.body.data.user._id;

    const noTokenIssues = await request(app).get('/api/issues');
    expect(noTokenIssues.status).toBe(401);

    const noTokenStats = await request(app).get('/api/dashboard/stats');
    expect(noTokenStats.status).toBe(401);

    const noTokenMe = await request(app).get('/api/auth/me');
    expect(noTokenMe.status).toBe(401);

    const badTokenRes = await request(app)
      .get('/api/issues')
      .set('Authorization', 'Bearer malformed.jwt.token');
    expect(badTokenRes.status).toBe(401);

    const expiredToken = jwt.sign(
      { sub: String(userId), role: 'Developer' },
      env.jwtSecret,
      { algorithm: 'HS256', expiresIn: '-10s' }
    );

    const expiredRes = await request(app)
      .get('/api/issues')
      .set('Authorization', `Bearer ${expiredToken}`);
    expect(expiredRes.status).toBe(401);
    expect(expiredRes.body.error).toMatch(/expired/i);
  });

  it('enforces Admin vs Developer RBAC across user management and issue deletion', async () => {
    const adminRes = await bootstrapAdminAccount();
    const adminToken = adminRes.body.data.token;

    const devRes = await registerDeveloperAccount();
    const devToken = devRes.body.data.token;
    const devId = devRes.body.data.user._id;

    // Developer creates an issue (allowed)
    const createRes = await request(app)
      .post('/api/issues')
      .set('Authorization', `Bearer ${devToken}`)
      .send({
        title: 'RBAC verification defect',
        description: 'Ensuring Developers cannot delete issues or manage users.',
        priority: 'Medium',
        category: 'Security',
      });
    expect(createRes.status).toBe(201);
    const issueId = createRes.body.data.issue._id;

    // Developer blocked from user management and issue deletion (403)
    const devUsersGet = await request(app)
      .get('/api/users')
      .set('Authorization', `Bearer ${devToken}`);
    expect(devUsersGet.status).toBe(403);

    const devUserCreate = await request(app)
      .post('/api/users')
      .set('Authorization', `Bearer ${devToken}`)
      .send({
        name: 'Another User',
        email: 'another@friggacloud.dev',
        password: 'Password123',
        role: 'Admin',
      });
    expect(devUserCreate.status).toBe(403);

    const devRolePatch = await request(app)
      .patch(`/api/users/${devId}/role`)
      .set('Authorization', `Bearer ${devToken}`)
      .send({ role: 'Admin' });
    expect(devRolePatch.status).toBe(403);

    const devIssueDelete = await request(app)
      .delete(`/api/issues/${issueId}`)
      .set('Authorization', `Bearer ${devToken}`);
    expect(devIssueDelete.status).toBe(403);

    // Admin can manage users and delete issues (200/201)
    const adminUsersList = await request(app)
      .get('/api/users')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminUsersList.status).toBe(200);
    expect(adminUsersList.body.data.users).toHaveLength(2);

    const promoteRes = await request(app)
      .patch(`/api/users/${devId}/role`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ role: 'Admin' });
    expect(promoteRes.status).toBe(200);
    expect(promoteRes.body.data.user.role).toBe('Admin');

    const adminDeleteIssue = await request(app)
      .delete(`/api/issues/${issueId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminDeleteIssue.status).toBe(200);

    // Admin can delete non-self user
    const deleteUserRes = await request(app)
      .delete(`/api/users/${devId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(deleteUserRes.status).toBe(200);

    // Admin cannot delete own account
    const adminId = adminRes.body.data.user._id;
    const selfDeleteRes = await request(app)
      .delete(`/api/users/${adminId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(selfDeleteRes.status).toBe(400);
  });

  it('derives reporter and audit actor strictly from req.user and ignores spoofed client fields', async () => {
    const adminRes = await bootstrapAdminAccount();
    const adminToken = adminRes.body.data.token;
    const devRes = await registerDeveloperAccount();
    const devToken = devRes.body.data.token;

    // Attempt to spoof reporter and actor in body
    const createRes = await request(app)
      .post('/api/issues')
      .set('Authorization', `Bearer ${devToken}`)
      .send({
        title: 'Audit attribution verification',
        description: 'Testing server-side derivation of reporter and actor.',
        priority: 'High',
        category: 'Security',
        reporter: 'Spoofed Reporter',
        actor: 'Spoofed Actor',
      });
    expect(createRes.status).toBe(201);
    expect(createRes.body.data.issue.reporter).toBe('Marcus Vance');
    expect(String(createRes.body.data.issue.createdBy)).toBe(
      String(devRes.body.data.user._id)
    );

    const issueId = createRes.body.data.issue._id;

    // Update with spoofed actor & reporter as Admin
    const updateRes = await request(app)
      .put(`/api/issues/${issueId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        priority: 'Critical',
        reporter: 'Spoofed Editor',
        actor: 'Impersonated User',
      });
    expect(updateRes.status).toBe(200);
    // Reporter stays original authenticated creator
    expect(updateRes.body.data.issue.reporter).toBe('Marcus Vance');

    const statusRes = await request(app)
      .patch(`/api/issues/${issueId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        status: 'Resolved',
        actor: 'Fake Actor',
      });
    expect(statusRes.status).toBe(200);

    const activities = statusRes.body.data.activities;
    expect(activities).toHaveLength(3);
    expect(activities[0].actor).toBe('Elena Rostova');
    expect(activities[1].actor).toBe('Elena Rostova');
    expect(activities[2].actor).toBe('Marcus Vance');
    expect(
      activities.some(
        (a) => a.actor === 'Spoofed Actor' || a.actor === 'Fake Actor'
      )
    ).toBe(false);
  });

  it('enforces express-rate-limit (429), strict CORS allowlist (403), Helmet CSP headers, and production error sanitization', async () => {
    const strictApp = createApp({
      authLimiter: createAuthLimiter({
        windowMs: 60 * 1000,
        max: 2,
      }),
    });

    // CORS allows configured localhost:3000 and rejects unknown origins
    const allowedOriginRes = await request(strictApp)
      .get('/api/health')
      .set('Origin', 'http://localhost:3000');
    expect(allowedOriginRes.status).toBe(200);
    expect(allowedOriginRes.headers['access-control-allow-origin']).toBe(
      'http://localhost:3000'
    );
    expect(allowedOriginRes.headers['x-powered-by']).toBeUndefined();
    expect(allowedOriginRes.headers['content-security-policy']).toContain(
      'frame-ancestors'
    );

    const blockedOriginRes = await request(strictApp)
      .get('/api/health')
      .set('Host', 'ais-pre-6sjrhw73bl3vutykdqpjvp-131882938196.asia-east1.run.app')
      .set('X-Forwarded-Proto', 'https')
      .set('Origin', 'https://untrusted.attacker.test');
    expect(blockedOriginRes.status).toBe(403);

    const sameOriginProxyRes = await request(strictApp)
      .get('/api/auth/bootstrap-status')
      .set('Host', 'ais-pre-6sjrhw73bl3vutykdqpjvp-131882938196.asia-east1.run.app')
      .set('X-Forwarded-Proto', 'https')
      .set(
        'Origin',
        'https://ais-pre-6sjrhw73bl3vutykdqpjvp-131882938196.asia-east1.run.app'
      );
    expect(sameOriginProxyRes.status).toBe(200);
    expect(sameOriginProxyRes.headers['access-control-allow-origin']).toBe(
      'https://ais-pre-6sjrhw73bl3vutykdqpjvp-131882938196.asia-east1.run.app'
    );

    // Auth rate limiter triggers 429 on 3rd request to /api/auth/*
    const rateLimitApp = createApp({
      authLimiter: createAuthLimiter({
        windowMs: 60 * 1000,
        max: 2,
      }),
    });

    const r1 = await request(rateLimitApp).post('/api/auth/login').send({
      email: 'a@b.com',
      password: 'Password123',
    });
    const r2 = await request(rateLimitApp).post('/api/auth/login').send({
      email: 'a@b.com',
      password: 'Password123',
    });
    const r3 = await request(rateLimitApp).post('/api/auth/login').send({
      email: 'a@b.com',
      password: 'Password123',
    });
    expect(r1.status).toBe(401);
    expect(r2.status).toBe(401);
    expect(r3.status).toBe(429);
    expect(r3.body.code).toBe('RATE_LIMITED');

    // Production error sanitization hides internal error details & stack traces
    const prevNodeEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    try {
      const errorApp = createApp();
      // Trigger unexpected 500 via invalid Mongoose query spy or dedicated check:
      const { default: errorHandler } = await import(
        '../middleware/errorHandler.js'
      );
      let capturedStatus = null;
      let capturedBody = null;
      errorHandler(
        new Error('MongoTopologyClosedError: sensitive internal detail'),
        {},
        {
          status(code) {
            capturedStatus = code;
            return {
              json(body) {
                capturedBody = body;
              },
            };
          },
        },
        () => {}
      );
      expect(capturedStatus).toBe(500);
      expect(capturedBody.error).toBe('Internal server error');
      expect(capturedBody.stack).toBeUndefined();
      expect(JSON.stringify(capturedBody)).not.toContain('MongoTopologyClosedError');
    } finally {
      process.env.NODE_ENV = prevNodeEnv;
    }
  });
});
