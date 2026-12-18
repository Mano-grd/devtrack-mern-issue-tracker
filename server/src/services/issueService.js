import Issue, {
  ISSUE_CATEGORIES,
  ISSUE_PRIORITIES,
  ISSUE_STATUSES,
  PRIORITY_RANK_MAP,
} from '../models/Issue.js';
import Activity from '../models/Activity.js';
import { AppError } from '../middleware/errorHandler.js';

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const SORT_OPTIONS = {
  newest: { createdAt: -1 },
  oldest: { createdAt: 1 },
  priority_desc: { priorityRank: -1, createdAt: -1 },
  priority_asc: { priorityRank: 1, createdAt: -1 },
  updated: { updatedAt: -1 },
};

export async function listIssues(query = {}) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(query.limit, 10) || 12));
  const skip = (page - 1) * limit;

  const filter = {};

  if (
    typeof query.status === 'string' &&
    query.status.trim() &&
    query.status !== 'All'
  ) {
    if (!ISSUE_STATUSES.includes(query.status.trim())) {
      throw new AppError(`Invalid status filter "${query.status}"`, 400);
    }
    filter.status = query.status.trim();
  }

  if (
    typeof query.priority === 'string' &&
    query.priority.trim() &&
    query.priority !== 'All'
  ) {
    if (!ISSUE_PRIORITIES.includes(query.priority.trim())) {
      throw new AppError(`Invalid priority filter "${query.priority}"`, 400);
    }
    filter.priority = query.priority.trim();
  }

  if (
    typeof query.category === 'string' &&
    query.category.trim() &&
    query.category !== 'All'
  ) {
    if (!ISSUE_CATEGORIES.includes(query.category.trim())) {
      throw new AppError(`Invalid category filter "${query.category}"`, 400);
    }
    filter.category = query.category.trim();
  }

  if (
    typeof query.assignee === 'string' &&
    query.assignee.trim() &&
    query.assignee !== 'All'
  ) {
    filter.assignee = query.assignee.trim();
  }

  if (typeof query.search === 'string' && query.search.trim()) {
    const safePattern = escapeRegex(query.search.trim());
    const regex = new RegExp(safePattern, 'i');
    filter.$or = [{ title: regex }, { description: regex }, { issueKey: regex }];
  }

  const sortKey =
    typeof query.sort === 'string' && SORT_OPTIONS[query.sort]
      ? query.sort
      : 'newest';
  const sortOrder = SORT_OPTIONS[sortKey];

  const [items, total, assignees] = await Promise.all([
    Issue.find(filter).sort(sortOrder).skip(skip).limit(limit).lean(),
    Issue.countDocuments(filter),
    Issue.distinct('assignee'),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return {
    issues: items,
    pagination: {
      total,
      page,
      limit,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
    filters: {
      assignees: assignees.filter(Boolean).sort((a, b) => a.localeCompare(b)),
    },
  };
}

export async function getIssueById(id) {
  const issue = await Issue.findById(id).lean();
  if (!issue) {
    throw new AppError('Issue not found', 404);
  }

  const activities = await Activity.find({ issueId: issue._id })
    .sort({ createdAt: -1 })
    .lean();

  return {
    issue,
    activities,
  };
}

export async function createIssue(data, user) {
  const actorName = user?.name || 'Authenticated User';
  const actorId = user?._id || null;

  const issue = new Issue({
    ...data,
    reporter: actorName,
    createdBy: actorId,
    priorityRank: PRIORITY_RANK_MAP[data.priority] || 2,
  });

  await issue.save();

  await Activity.create({
    issueId: issue._id,
    issueKey: issue.issueKey,
    issueTitle: issue.title,
    action: 'created',
    actor: actorName,
    actorId,
    summary: `Created ${issue.issueKey} with ${issue.priority} priority in ${issue.category}`,
    changes: [
      { field: 'status', from: '', to: issue.status },
      { field: 'priority', from: '', to: issue.priority },
      { field: 'assignee', from: '', to: issue.assignee },
    ],
  });

  return issue.toObject();
}

export async function updateIssue(id, data, user) {
  const existing = await Issue.findById(id);
  if (!existing) {
    throw new AppError('Issue not found', 404);
  }

  const actorName = user?.name || 'Authenticated User';
  const actorId = user?._id || null;

  const trackableFields = [
    'title',
    'description',
    'status',
    'priority',
    'category',
    'assignee',
    'resolutionNotes',
  ];

  const changes = [];
  for (const field of trackableFields) {
    if (data[field] !== undefined && data[field] !== existing[field]) {
      changes.push({
        field,
        from: String(existing[field] ?? ''),
        to: String(data[field] ?? ''),
      });
      existing[field] = data[field];
    }
  }

  if (data.priority) {
    existing.priorityRank = PRIORITY_RANK_MAP[data.priority] || existing.priorityRank;
  }

  await existing.save();

  if (changes.length > 0) {
    const statusChange = changes.find((c) => c.field === 'status');
    const action =
      changes.length === 1 && statusChange ? 'status_changed' : 'updated';
    const summary =
      action === 'status_changed'
        ? `Changed status from ${statusChange.from} to ${statusChange.to}`
        : `Updated ${changes.map((c) => c.field).join(', ')}`;

    await Activity.create({
      issueId: existing._id,
      issueKey: existing.issueKey,
      issueTitle: existing.title,
      action,
      actor: actorName,
      actorId,
      summary,
      changes,
    });
  }

  const activities = await Activity.find({ issueId: existing._id })
    .sort({ createdAt: -1 })
    .lean();

  return {
    issue: existing.toObject(),
    activities,
  };
}

export async function updateIssueStatus(id, { status, resolutionNotes }, user) {
  const existing = await Issue.findById(id);
  if (!existing) {
    throw new AppError('Issue not found', 404);
  }

  const actorName = user?.name || 'Authenticated User';
  const actorId = user?._id || null;

  const changes = [];
  if (existing.status !== status) {
    changes.push({
      field: 'status',
      from: existing.status,
      to: status,
    });
    existing.status = status;
  }

  if (
    resolutionNotes !== undefined &&
    resolutionNotes !== existing.resolutionNotes
  ) {
    changes.push({
      field: 'resolutionNotes',
      from: existing.resolutionNotes || '',
      to: resolutionNotes,
    });
    existing.resolutionNotes = resolutionNotes;
  }

  await existing.save();

  if (changes.length > 0) {
    const statusChange = changes.find((c) => c.field === 'status');
    const summary = statusChange
      ? `Transitioned status from ${statusChange.from} to ${statusChange.to}`
      : 'Updated resolution notes';

    await Activity.create({
      issueId: existing._id,
      issueKey: existing.issueKey,
      issueTitle: existing.title,
      action: statusChange ? 'status_changed' : 'updated',
      actor: actorName,
      actorId,
      summary,
      changes,
    });
  }

  const activities = await Activity.find({ issueId: existing._id })
    .sort({ createdAt: -1 })
    .lean();

  return {
    issue: existing.toObject(),
    activities,
  };
}

export async function deleteIssue(id, user) {
  const existing = await Issue.findById(id);
  if (!existing) {
    throw new AppError('Issue not found', 404);
  }

  const actorName = user?.name || 'Administrator';
  const actorId = user?._id || null;

  await Issue.deleteOne({ _id: existing._id });

  await Activity.create({
    issueId: existing._id,
    issueKey: existing.issueKey,
    issueTitle: existing.title,
    action: 'deleted',
    actor: actorName,
    actorId,
    summary: `Deleted issue ${existing.issueKey} (${existing.title})`,
    changes: [],
  });

  return {
    deletedId: String(existing._id),
    issueKey: existing.issueKey,
  };
}
