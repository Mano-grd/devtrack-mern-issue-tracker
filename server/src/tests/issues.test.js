import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../app.js';
import { connectDB, disconnectDB, normalizeMongoUri } from '../config/db.js';
import Issue, { Counter } from '../models/Issue.js';
import Activity from '../models/Activity.js';
import User from '../models/User.js';

const app = createApp();
let mongoServer;

async function createAuthenticatedAdmin() {
  const res = await request(app).post('/api/auth/bootstrap-admin').send({
    name: 'Elena Rostova',
    email: 'admin@friggacloud.dev',
    password: 'Password123',
  });
  return res.body.data.token;
}

describe('DevTrack Backend API & MongoDB Integration', () => {
  it('normalizes MongoDB URIs with quotes, prefixes, or unencoded password characters', () => {
    expect(
      normalizeMongoUri('"mongodb+srv://user:p@ss#1@cluster.mongodb.net/devtrack"')
    ).toBe('mongodb+srv://user:p%40ss%231@cluster.mongodb.net/devtrack');

    expect(
      normalizeMongoUri('MONGODB_URI=mongodb+srv://user:p%40ss@cluster.mongodb.net/devtrack')
    ).toBe('mongodb+srv://user:p%40ss@cluster.mongodb.net/devtrack');
  });

  it('returns 503 on health and protected routes when MongoDB is disconnected', async () => {
    await disconnectDB();

    const healthRes = await request(app).get('/api/health');
    expect(healthRes.status).toBe(503);
    expect(healthRes.body.database.connected).toBe(false);

    const issuesRes = await request(app).get('/api/issues');
    expect(issuesRes.status).toBe(503);
    expect(issuesRes.body.code).toBe('DB_UNAVAILABLE');
  });

  describe('With active MongoDB connection', () => {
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

    it('GET /api/health returns 200 when MongoDB is connected', async () => {
      const res = await request(app).get('/api/health');
      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.database.connected).toBe(true);
    });

    it('POST /api/issues creates an issue, generates DT-xxx key, derives reporter from JWT, and logs Activity', async () => {
      const token = await createAuthenticatedAdmin();

      const payload = {
        title: 'JWT verification throws unhandled exception on malformed header',
        description:
          'Sending Authorization header without Bearer prefix triggers 500 instead of 401.',
        status: 'Open',
        priority: 'Critical',
        category: 'Security',
        assignee: 'Elena Rostova',
      };

      const res = await request(app)
        .post('/api/issues')
        .set('Authorization', `Bearer ${token}`)
        .send(payload);
      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.issue.issueKey).toMatch(/^DT-\d+$/);
      expect(res.body.data.issue.priorityRank).toBe(4);
      expect(res.body.data.issue.reporter).toBe('Elena Rostova');

      const saved = await Issue.findById(res.body.data.issue._id);
      expect(saved).not.toBeNull();
      expect(saved.title).toBe(payload.title);

      const activities = await Activity.find({ issueId: saved._id });
      expect(activities).toHaveLength(1);
      expect(activities[0].action).toBe('created');
      expect(activities[0].actor).toBe('Elena Rostova');
    });

    it('POST /api/issues rejects validation failures and operator injection objects', async () => {
      const token = await createAuthenticatedAdmin();

      const invalidPayload = {
        title: 'ab',
        description: 'too short',
        priority: 'Ultra',
        assignee: { $gt: '' },
      };

      const res = await request(app)
        .post('/api/issues')
        .set('Authorization', `Bearer ${token}`)
        .send(invalidPayload);
      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(Array.isArray(res.body.details)).toBe(true);
      expect(res.body.details.length).toBeGreaterThanOrEqual(3);
    });

    it('GET /api/issues supports search, regex escaping, filtering, sorting, and pagination', async () => {
      const token = await createAuthenticatedAdmin();

      await request(app)
        .post('/api/issues')
        .set('Authorization', `Bearer ${token}`)
        .send({
          title: 'Memory leak in [worker] queue',
          description: 'Queue consumer retains buffers indefinitely under load.',
          status: 'Open',
          priority: 'Low',
          category: 'Performance',
          assignee: 'Priya Nair',
        });

      await request(app)
        .post('/api/issues')
        .set('Authorization', `Bearer ${token}`)
        .send({
          title: 'Database deadlock on checkout mutation',
          description: 'Concurrent inventory updates deadlock inside transaction.',
          status: 'In Progress',
          priority: 'Critical',
          category: 'Database',
          assignee: 'Devon Brooks',
        });

      await request(app)
        .post('/api/issues')
        .set('Authorization', `Bearer ${token}`)
        .send({
          title: 'UI spacing glitch in settings drawer',
          description: 'Padding collapses below 375px viewport width on mobile.',
          status: 'Resolved',
          priority: 'High',
          category: 'UI/UX',
          assignee: 'Priya Nair',
        });

      // Search with special regex characters
      const searchRes = await request(app)
        .get('/api/issues')
        .set('Authorization', `Bearer ${token}`)
        .query({ search: '[worker]' });
      expect(searchRes.status).toBe(200);
      expect(searchRes.body.data.issues).toHaveLength(1);
      expect(searchRes.body.data.issues[0].title).toContain('[worker]');

      // Filter by assignee and sort by priority descending
      const filterRes = await request(app)
        .get('/api/issues')
        .set('Authorization', `Bearer ${token}`)
        .query({ assignee: 'Priya Nair', sort: 'priority_desc' });
      expect(filterRes.status).toBe(200);
      expect(filterRes.body.data.issues).toHaveLength(2);
      expect(filterRes.body.data.issues[0].priority).toBe('High');
      expect(filterRes.body.data.issues[1].priority).toBe('Low');

      // Pagination
      const pageRes = await request(app)
        .get('/api/issues')
        .set('Authorization', `Bearer ${token}`)
        .query({ page: 2, limit: 2 });
      expect(pageRes.status).toBe(200);
      expect(pageRes.body.data.issues).toHaveLength(1);
      expect(pageRes.body.data.pagination.total).toBe(3);
      expect(pageRes.body.data.pagination.totalPages).toBe(2);
    });

    it('GET /api/issues/:id validates ObjectId and returns 404 for missing document', async () => {
      const token = await createAuthenticatedAdmin();

      const badIdRes = await request(app)
        .get('/api/issues/not-an-object-id')
        .set('Authorization', `Bearer ${token}`);
      expect(badIdRes.status).toBe(400);

      const missingId = new mongoose.Types.ObjectId().toString();
      const notFoundRes = await request(app)
        .get(`/api/issues/${missingId}`)
        .set('Authorization', `Bearer ${token}`);
      expect(notFoundRes.status).toBe(404);
    });

    it('PUT /api/issues/:id and PATCH /api/issues/:id/status update issue and record Activity history', async () => {
      const token = await createAuthenticatedAdmin();

      const createRes = await request(app)
        .post('/api/issues')
        .set('Authorization', `Bearer ${token}`)
        .send({
          title: 'Webhook retry skips exponential backoff',
          description: 'Failed webhook deliveries retry immediately in a tight loop.',
          status: 'Open',
          priority: 'High',
          category: 'API',
          assignee: 'Marcus Vance',
        });
      const id = createRes.body.data.issue._id;

      const updateRes = await request(app)
        .put(`/api/issues/${id}`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          priority: 'Critical',
          assignee: 'Elena Rostova',
        });
      expect(updateRes.status).toBe(200);
      expect(updateRes.body.data.issue.priority).toBe('Critical');
      expect(updateRes.body.data.issue.assignee).toBe('Elena Rostova');

      const statusRes = await request(app)
        .patch(`/api/issues/${id}/status`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          status: 'Resolved',
          resolutionNotes: 'Added jittered exponential backoff up to 15 minutes.',
        });
      expect(statusRes.status).toBe(200);
      expect(statusRes.body.data.issue.status).toBe('Resolved');
      expect(statusRes.body.data.issue.resolvedAt).not.toBeNull();
      expect(statusRes.body.data.activities.length).toBeGreaterThanOrEqual(3);
    });

    it('GET /api/dashboard/stats aggregates real MongoDB metrics', async () => {
      const token = await createAuthenticatedAdmin();

      await request(app)
        .post('/api/issues')
        .set('Authorization', `Bearer ${token}`)
        .send({
          title: 'Critical auth bypass in legacy endpoint',
          description: 'Legacy v1 route skips tenant check when header omitted.',
          status: 'Open',
          priority: 'Critical',
          category: 'Security',
        });

      await request(app)
        .post('/api/issues')
        .set('Authorization', `Bearer ${token}`)
        .send({
          title: 'Slow query on audit log filter',
          description: 'Missing compound index on actor and createdAt fields.',
          status: 'Resolved',
          priority: 'Medium',
          category: 'Database',
        });

      const statsRes = await request(app)
        .get('/api/dashboard/stats')
        .set('Authorization', `Bearer ${token}`);
      expect(statsRes.status).toBe(200);
      const { summary, priorityDistribution, recentIssues, recentActivity } =
        statsRes.body.data;

      expect(summary.totalIssues).toBe(2);
      expect(summary.openIssues).toBe(1);
      expect(summary.resolvedIssues).toBe(1);
      expect(summary.criticalIssues).toBe(1);
      expect(summary.resolutionRate).toBe(50);
      expect(priorityDistribution).toHaveLength(4);
      expect(recentIssues).toHaveLength(2);
      expect(recentActivity.length).toBeGreaterThanOrEqual(2);
    });

    it('DELETE /api/issues/:id removes issue from MongoDB and logs deletion activity', async () => {
      const token = await createAuthenticatedAdmin();

      const createRes = await request(app)
        .post('/api/issues')
        .set('Authorization', `Bearer ${token}`)
        .send({
          title: 'Temporary test defect to delete',
          description: 'Validating deletion persistence and audit log recording.',
          status: 'Open',
          priority: 'Low',
          category: 'Bug',
        });
      const id = createRes.body.data.issue._id;

      const deleteRes = await request(app)
        .delete(`/api/issues/${id}`)
        .set('Authorization', `Bearer ${token}`);
      expect(deleteRes.status).toBe(200);
      expect(deleteRes.body.data.deletedId).toBe(id);

      const getRes = await request(app)
        .get(`/api/issues/${id}`)
        .set('Authorization', `Bearer ${token}`);
      expect(getRes.status).toBe(404);

      const deletionLog = await Activity.findOne({
        issueId: id,
        action: 'deleted',
      });
      expect(deletionLog).not.toBeNull();
    });

    it('filters by category and rejects malformed JSON, empty updates, invalid filter enums, and unknown routes', async () => {
      const token = await createAuthenticatedAdmin();

      await request(app)
        .post('/api/issues')
        .set('Authorization', `Bearer ${token}`)
        .send({
          title: 'TLS cert rotation alarm in ingress',
          description: 'Automated cert renewal script missed staging cluster.',
          status: 'Open',
          priority: 'High',
          category: 'DevOps',
        });

      const catRes = await request(app)
        .get('/api/issues')
        .set('Authorization', `Bearer ${token}`)
        .query({ category: 'DevOps' });
      expect(catRes.status).toBe(200);
      expect(catRes.body.data.issues).toHaveLength(1);
      expect(catRes.body.data.issues[0].category).toBe('DevOps');

      const badFilterRes = await request(app)
        .get('/api/issues')
        .set('Authorization', `Bearer ${token}`)
        .query({ status: 'NonExistentStatus' });
      expect(badFilterRes.status).toBe(400);

      const issueId = catRes.body.data.issues[0]._id;
      const emptyPutRes = await request(app)
        .put(`/api/issues/${issueId}`)
        .set('Authorization', `Bearer ${token}`)
        .send({});
      expect(emptyPutRes.status).toBe(400);

      const malformedJsonRes = await request(app)
        .post('/api/issues')
        .set('Authorization', `Bearer ${token}`)
        .set('Content-Type', 'application/json')
        .send('{"title": broken-json');
      expect(malformedJsonRes.status).toBe(400);

      const notFoundRouteRes = await request(app).get('/api/nonexistent-route');
      expect(notFoundRouteRes.status).toBe(404);
    });
  });
});
