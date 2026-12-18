import { afterAll, describe, expect, it } from 'vitest';

const BASE_URL = process.env.LIVE_API_URL || 'http://localhost:3000/api';
const createdIssueIds = [];
const createdUserIds = [];
let adminToken = null;

async function apiFetch(path, options = {}) {
  const response = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const text = await response.text();
  let body = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = { raw: text };
  }
  return { status: response.status, headers: response.headers, body };
}

describe('DevTrack Live Express + MongoDB Atlas Integration', () => {
  afterAll(async () => {
    // Clean up ONLY test records created by this suite; never touch existing user records
    if (adminToken) {
      for (const id of createdIssueIds) {
        await apiFetch(`/issues/${id}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${adminToken}` },
        });
      }
      for (const userId of createdUserIds) {
        await apiFetch(`/users/${userId}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${adminToken}` },
        });
      }
    }
  });

  it('verifies /api/health reports live MongoDB Atlas connectivity and security headers', async () => {
    const res = await apiFetch('/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.database.connected).toBe(true);
    expect(res.body.database.state).toBe('connected');
    expect(res.body.database.dbName).toBeTruthy();
    expect(res.headers.get('content-security-policy')).toContain('frame-ancestors');
    expect(res.headers.get('x-powered-by')).toBeNull();
  });

  it('enforces authentication and authorization protections on live endpoints without altering user data', async () => {
    const bootstrapRes = await apiFetch('/auth/bootstrap-status');
    expect(bootstrapRes.status).toBe(200);
    expect(typeof bootstrapRes.body.data.hasAdmin).toBe('boolean');

    // Protected endpoints reject unauthenticated calls
    const unauthIssues = await apiFetch('/issues');
    expect(unauthIssues.status).toBe(401);

    const unauthStats = await apiFetch('/dashboard/stats');
    expect(unauthStats.status).toBe(401);

    const unauthUsers = await apiFetch('/users');
    expect(unauthUsers.status).toBe(401);

    // Tampered JWT rejected
    const badJwtIssues = await apiFetch('/issues', {
      headers: { Authorization: 'Bearer invalid.jwt.token' },
    });
    expect(badJwtIssues.status).toBe(401);

    // Public registration rejects Admin role escalation
    const escalationRes = await apiFetch('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: 'QA Escalation Probe',
        email: `qa-probe-${Date.now()}@example.com`,
        password: 'Password123',
        role: 'Admin',
      }),
    });
    expect(escalationRes.status).toBe(403);

    // Invalid login rejected with 401
    const invalidLoginRes = await apiFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email: `qa-nonexistent-${Date.now()}@example.com`,
        password: 'WrongPassword1',
      }),
    });
    expect(invalidLoginRes.status).toBe(401);
  });

  it('persists full authenticated CRUD, RBAC enforcement, and cleanup when LIVE_ADMIN_EMAIL/PASSWORD are configured', async () => {
    const liveAdminEmail = process.env.LIVE_ADMIN_EMAIL;
    const liveAdminPassword = process.env.LIVE_ADMIN_PASSWORD;

    if (!liveAdminEmail || !liveAdminPassword) {
      // Skip mutating live CRUD when no dedicated test Admin credentials are provided
      // so one-time Admin bootstrap and existing user records (e.g. DT-1) remain untouched.
      return;
    }

    const loginRes = await apiFetch('/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        email: liveAdminEmail,
        password: liveAdminPassword,
      }),
    });
    expect(loginRes.status).toBe(200);
    adminToken = loginRes.body.data.token;

    const devEmail = `qa-dev-${Date.now()}@friggacloud.dev`;
    const devRegRes = await apiFetch('/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: 'QA Live Developer',
        email: devEmail,
        password: 'Password123',
      }),
    });
    expect(devRegRes.status).toBe(201);
    const devToken = devRegRes.body.data.token;
    createdUserIds.push(devRegRes.body.data.user._id);

    const baselineStats = await apiFetch('/dashboard/stats', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(baselineStats.status).toBe(200);
    const initialTotal = baselineStats.body.data.summary.totalIssues;

    // 1. Developer creates issue (server derives reporter)
    const uniqueTag = `QA-LIVE-${Date.now()}`;
    const createRes = await apiFetch('/issues', {
      method: 'POST',
      headers: { Authorization: `Bearer ${devToken}` },
      body: JSON.stringify({
        title: `[${uniqueTag}] Session timeout not redirecting cleanly`,
        description:
          'Automated live integration test verifying MongoDB Atlas persistence, auth, and audit logging.',
        status: 'Open',
        priority: 'Medium',
        category: 'Security',
        assignee: 'QA Bot',
      }),
    });
    expect(createRes.status).toBe(201);
    const created = createRes.body.data.issue;
    expect(created.reporter).toBe('QA Live Developer');
    createdIssueIds.push(created._id);

    // 2. Developer cannot delete issue or access /api/users (403)
    const devDeleteRes = await apiFetch(`/issues/${created._id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${devToken}` },
    });
    expect(devDeleteRes.status).toBe(403);

    const devUsersRes = await apiFetch('/users', {
      headers: { Authorization: `Bearer ${devToken}` },
    });
    expect(devUsersRes.status).toBe(403);

    // 3. Admin updates & resolves issue, then deletes test issue cleanly
    const statusRes = await apiFetch(`/issues/${created._id}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({
        status: 'Resolved',
        resolutionNotes: 'Verified live MongoDB Atlas transition.',
      }),
    });
    expect(statusRes.status).toBe(200);
    expect(statusRes.body.data.issue.status).toBe('Resolved');

    const deleteRes = await apiFetch(`/issues/${created._id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(deleteRes.status).toBe(200);
    createdIssueIds.pop();

    const afterDeleteStats = await apiFetch('/dashboard/stats', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(afterDeleteStats.body.data.summary.totalIssues).toBe(initialTotal);
  });
});
