import Issue, {
  ISSUE_CATEGORIES,
  ISSUE_PRIORITIES,
  ISSUE_STATUSES,
} from '../models/Issue.js';
import Activity from '../models/Activity.js';

export async function getDashboardStats() {
  const [aggregationResult, recentIssues, recentActivity] = await Promise.all([
    Issue.aggregate([
      {
        $facet: {
          totals: [
            {
              $group: {
                _id: null,
                totalIssues: { $sum: 1 },
                openIssues: {
                  $sum: { $cond: [{ $eq: ['$status', 'Open'] }, 1, 0] },
                },
                inProgressIssues: {
                  $sum: { $cond: [{ $eq: ['$status', 'In Progress'] }, 1, 0] },
                },
                inReviewIssues: {
                  $sum: { $cond: [{ $eq: ['$status', 'In Review'] }, 1, 0] },
                },
                resolvedIssues: {
                  $sum: { $cond: [{ $eq: ['$status', 'Resolved'] }, 1, 0] },
                },
                closedIssues: {
                  $sum: { $cond: [{ $eq: ['$status', 'Closed'] }, 1, 0] },
                },
                criticalIssues: {
                  $sum: { $cond: [{ $eq: ['$priority', 'Critical'] }, 1, 0] },
                },
                openCriticalIssues: {
                  $sum: {
                    $cond: [
                      {
                        $and: [
                          { $eq: ['$priority', 'Critical'] },
                          { $not: [{ $in: ['$status', ['Resolved', 'Closed']] }] },
                        ],
                      },
                      1,
                      0,
                    ],
                  },
                },
              },
            },
          ],
          byStatus: [{ $group: { _id: '$status', count: { $sum: 1 } } }],
          byPriority: [{ $group: { _id: '$priority', count: { $sum: 1 } } }],
          byCategory: [{ $group: { _id: '$category', count: { $sum: 1 } } }],
        },
      },
    ]),
    Issue.find({}).sort({ createdAt: -1 }).limit(6).lean(),
    Activity.find({}).sort({ createdAt: -1 }).limit(8).lean(),
  ]);

  const facet = aggregationResult[0] || {};
  const rawTotals = facet.totals?.[0] || {
    totalIssues: 0,
    openIssues: 0,
    inProgressIssues: 0,
    inReviewIssues: 0,
    resolvedIssues: 0,
    closedIssues: 0,
    criticalIssues: 0,
    openCriticalIssues: 0,
  };

  const completedCount = rawTotals.resolvedIssues + rawTotals.closedIssues;
  const resolutionRate =
    rawTotals.totalIssues > 0
      ? Math.round((completedCount / rawTotals.totalIssues) * 100)
      : 0;

  const statusMap = Object.fromEntries(
    (facet.byStatus || []).map((item) => [item._id, item.count])
  );
  const priorityMap = Object.fromEntries(
    (facet.byPriority || []).map((item) => [item._id, item.count])
  );
  const categoryMap = Object.fromEntries(
    (facet.byCategory || []).map((item) => [item._id, item.count])
  );

  const statusDistribution = ISSUE_STATUSES.map((status) => ({
    label: status,
    count: statusMap[status] || 0,
  }));

  const priorityDistribution = ISSUE_PRIORITIES.map((priority) => ({
    label: priority,
    count: priorityMap[priority] || 0,
  }));

  const categoryDistribution = ISSUE_CATEGORIES.map((category) => ({
    label: category,
    count: categoryMap[category] || 0,
  })).filter((c) => c.count > 0);

  return {
    summary: {
      totalIssues: rawTotals.totalIssues,
      openIssues: rawTotals.openIssues,
      inProgressIssues: rawTotals.inProgressIssues,
      inReviewIssues: rawTotals.inReviewIssues,
      resolvedIssues: rawTotals.resolvedIssues,
      closedIssues: rawTotals.closedIssues,
      completedIssues: completedCount,
      criticalIssues: rawTotals.criticalIssues,
      openCriticalIssues: rawTotals.openCriticalIssues,
      resolutionRate,
    },
    statusDistribution,
    priorityDistribution,
    categoryDistribution,
    recentIssues,
    recentActivity,
  };
}
