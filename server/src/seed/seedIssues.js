import { env } from '../config/env.js';
import { connectDB, disconnectDB } from '../config/db.js';
import Issue, { Counter, PRIORITY_RANK_MAP } from '../models/Issue.js';
import Activity from '../models/Activity.js';

const SEED_ISSUES = [
  {
    title: 'OAuth token refresh race condition under concurrent API requests',
    description:
      'When multiple dashboard requests execute simultaneously right after access token expiry, parallel refresh calls invalidate the rotating refresh token and force users back to login.',
    status: 'In Progress',
    priority: 'Critical',
    category: 'Security',
    assignee: 'Elena Rostova',
    reporter: 'Marcus Vance',
    resolutionNotes: 'Implementing single-flight mutex lock around token refresh pipeline.',
    daysAgo: 6,
  },
  {
    title: 'PostgreSQL connection pool exhaustion during nightly billing batch',
    description:
      'Worker jobs leave idle transactions open when retry backoff triggers after gateway timeouts, exhausting the 50-connection pool within 12 minutes.',
    status: 'Open',
    priority: 'Critical',
    category: 'Database',
    assignee: 'Devon Brooks',
    reporter: 'Priya Nair',
    resolutionNotes: '',
    daysAgo: 5,
  },
  {
    title: 'Exported CSV report drops UTC offset on resolvedAt timestamps',
    description:
      'Operations audit exports format resolvedAt using local server timezone rather than ISO-8601 UTC, causing off-by-one-day discrepancies in SLA compliance reporting.',
    status: 'In Review',
    priority: 'High',
    category: 'Backend',
    assignee: 'Priya Nair',
    reporter: 'Liam Chen',
    resolutionNotes: 'Standardized formatter to UTC ISO-8601 with unit coverage.',
    daysAgo: 5,
  },
  {
    title: 'Webhook signature verification rejects valid payloads with UTF-8 emojis',
    description:
      'HMAC SHA-256 verification hashes the parsed JSON body instead of the raw request buffer, causing mismatch errors whenever customer metadata includes multibyte characters.',
    status: 'Resolved',
    priority: 'High',
    category: 'API',
    assignee: 'Elena Rostova',
    reporter: 'Sofia Alvarez',
    resolutionNotes: 'Switched Express middleware to capture rawBody Buffer before JSON parsing.',
    daysAgo: 4,
  },
  {
    title: 'Issue filter bar resets scroll position on mobile Safari',
    description:
      'Selecting a status or priority dropdown inside the mobile viewport triggers an unexpected scroll jump back to the document header.',
    status: 'Open',
    priority: 'Medium',
    category: 'Frontend',
    assignee: 'Liam Chen',
    reporter: 'Noah Patel',
    resolutionNotes: '',
    daysAgo: 4,
  },
  {
    title: 'Memory growth in telemetry WebSocket broadcaster after client disconnects',
    description:
      'Socket subscription references remain retained inside the room registry map when clients drop without sending a clean close frame.',
    status: 'In Progress',
    priority: 'High',
    category: 'Performance',
    assignee: 'Marcus Vance',
    reporter: 'Devon Brooks',
    resolutionNotes: 'Adding heartbeat ping/pong sweep and WeakRef listener cleanup.',
    daysAgo: 3,
  },
  {
    title: 'Docker production build fails on missing sharp native prebuild for arm64',
    description:
      'CI runner upgraded to Graviton4 nodes and image resize dependency throws missing libvips binary error during multi-stage container build.',
    status: 'Resolved',
    priority: 'Medium',
    category: 'DevOps',
    assignee: 'Devon Brooks',
    reporter: 'Elena Rostova',
    resolutionNotes: 'Pinned multi-arch base image and enabled --platform=linux/arm64 native install.',
    daysAgo: 3,
  },
  {
    title: 'Keyboard focus trap missing on delete confirmation modal',
    description:
      'Tabbing through the issue deletion confirmation dialog moves focus to background table rows instead of cycling inside the modal actions.',
    status: 'In Review',
    priority: 'Medium',
    category: 'UI/UX',
    assignee: 'Sofia Alvarez',
    reporter: 'Liam Chen',
    resolutionNotes: 'Added Escape key handler and initial focus management on modal mount.',
    daysAgo: 2,
  },
  {
    title: 'Rate limiter returns 500 instead of 429 when Redis cluster fails over',
    description:
      'Unhandled connection timeout inside rate-limit store bubbles up to global error handler rather than failing open or returning structured 429 Retry-After headers.',
    status: 'Open',
    priority: 'High',
    category: 'Backend',
    assignee: 'Unassigned',
    reporter: 'Marcus Vance',
    resolutionNotes: '',
    daysAgo: 2,
  },
  {
    title: 'Search query with literal brackets throws MongoDB regex syntax error',
    description:
      'Entering unescaped characters such as "[" or "(prod)" in the issue search box triggers an Invalid regular expression error on /api/issues.',
    status: 'Closed',
    priority: 'High',
    category: 'Bug',
    assignee: 'Priya Nair',
    reporter: 'Noah Patel',
    resolutionNotes: 'Escaped all regex metacharacters in search query builder and added regression test.',
    daysAgo: 1,
  },
  {
    title: 'Table pagination shows stale page 4 after applying narrower status filter',
    description:
      'When viewing page 4 of All Issues and switching status filter to Critical, the request keeps page=4 and renders an empty state despite matching results on page 1.',
    status: 'Resolved',
    priority: 'Low',
    category: 'Frontend',
    assignee: 'Liam Chen',
    reporter: 'Sofia Alvarez',
    resolutionNotes: 'Reset pagination cursor to page 1 whenever search, filter, or sort parameters change.',
    daysAgo: 1,
  },
  {
    title: 'Add structured JSON health endpoint metrics for Kubernetes readiness probe',
    description:
      'Cluster readiness probe expects /api/health to verify active MongoDB connection state and return HTTP 503 when database connectivity drops.',
    status: 'Closed',
    priority: 'Low',
    category: 'DevOps',
    assignee: 'Marcus Vance',
    reporter: 'Devon Brooks',
    resolutionNotes: 'Implemented /api/health with Mongoose readyState verification and 503 status on disconnect.',
    daysAgo: 0,
  },
];

async function seedDatabase() {
  const shouldReset = process.argv.includes('--reset');

  try {
    await connectDB(env.mongoUri);
    console.log('[DevTrack Seed] Connected to MongoDB.');

    const existingCount = await Issue.countDocuments();
    if (existingCount > 0 && !shouldReset) {
      console.log(
        `[DevTrack Seed] Database already contains ${existingCount} issues. Pass --reset to replace existing seed data.`
      );
      await disconnectDB();
      process.exit(0);
    }

    if (shouldReset) {
      await Promise.all([
        Issue.deleteMany({}),
        Activity.deleteMany({}),
        Counter.deleteMany({}),
      ]);
      console.log('[DevTrack Seed] Cleared existing issues, activities, and counters.');
    }

    await Counter.findOneAndUpdate(
      { _id: 'issueKey' },
      { $set: { seq: 100 } },
      { upsert: true }
    );

    let seq = 100;
    for (const item of SEED_ISSUES) {
      seq += 1;
      const createdAt = new Date(Date.now() - item.daysAgo * 24 * 60 * 60 * 1000);
      const isDone = item.status === 'Resolved' || item.status === 'Closed';
      const updatedAt = new Date(createdAt.getTime() + 4 * 60 * 60 * 1000);

      const issue = await Issue.create({
        issueKey: `DT-${seq}`,
        title: item.title,
        description: item.description,
        status: item.status,
        priority: item.priority,
        priorityRank: PRIORITY_RANK_MAP[item.priority],
        category: item.category,
        assignee: item.assignee,
        reporter: item.reporter,
        resolutionNotes: item.resolutionNotes,
        resolvedAt: isDone ? updatedAt : null,
        createdAt,
        updatedAt,
      });

      await Activity.create({
        issueId: issue._id,
        issueKey: issue.issueKey,
        issueTitle: issue.title,
        action: 'created',
        actor: issue.reporter,
        summary: `Created ${issue.issueKey} with ${issue.priority} priority in ${issue.category}`,
        changes: [
          { field: 'status', from: '', to: 'Open' },
          { field: 'priority', from: '', to: issue.priority },
        ],
        createdAt,
        updatedAt: createdAt,
      });

      if (item.status !== 'Open') {
        await Activity.create({
          issueId: issue._id,
          issueKey: issue.issueKey,
          issueTitle: issue.title,
          action: 'status_changed',
          actor: item.assignee !== 'Unassigned' ? item.assignee : item.reporter,
          summary: `Transitioned status from Open to ${item.status}`,
          changes: [{ field: 'status', from: 'Open', to: item.status }],
          createdAt: updatedAt,
          updatedAt,
        });
      }
    }

    await Counter.findOneAndUpdate(
      { _id: 'issueKey' },
      { $set: { seq } },
      { upsert: true }
    );

    console.log(`[DevTrack Seed] Seeded ${SEED_ISSUES.length} issues and activity logs successfully.`);
    await disconnectDB();
    process.exit(0);
  } catch (err) {
    console.error(`[DevTrack Seed] Failed: ${err.message}`);
    await disconnectDB();
    process.exit(1);
  }
}

seedDatabase();
