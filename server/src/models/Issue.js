import mongoose from 'mongoose';

export const ISSUE_STATUSES = [
  'Open',
  'In Progress',
  'In Review',
  'Resolved',
  'Closed',
];

export const ISSUE_PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];

export const PRIORITY_RANK_MAP = {
  Low: 1,
  Medium: 2,
  High: 3,
  Critical: 4,
};

export const ISSUE_CATEGORIES = [
  'Bug',
  'Frontend',
  'Backend',
  'API',
  'Database',
  'Security',
  'Performance',
  'UI/UX',
  'DevOps',
  'Other',
];

const counterSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  seq: { type: Number, default: 100 },
});

const Counter =
  mongoose.models.Counter || mongoose.model('Counter', counterSchema);

const issueSchema = new mongoose.Schema(
  {
    issueKey: {
      type: String,
      unique: true,
      trim: true,
      uppercase: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [140, 'Title cannot exceed 140 characters'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      minlength: [10, 'Description must be at least 10 characters'],
      maxlength: [5000, 'Description cannot exceed 5000 characters'],
    },
    status: {
      type: String,
      enum: {
        values: ISSUE_STATUSES,
        message: 'Invalid status "{VALUE}"',
      },
      default: 'Open',
      index: true,
    },
    priority: {
      type: String,
      enum: {
        values: ISSUE_PRIORITIES,
        message: 'Invalid priority "{VALUE}"',
      },
      default: 'Medium',
      index: true,
    },
    priorityRank: {
      type: Number,
      default: 2,
      index: true,
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: {
        values: ISSUE_CATEGORIES,
        message: 'Invalid category "{VALUE}"',
      },
      default: 'Bug',
      index: true,
    },
    assignee: {
      type: String,
      trim: true,
      maxlength: [80, 'Assignee name cannot exceed 80 characters'],
      default: 'Unassigned',
      index: true,
    },
    reporter: {
      type: String,
      required: [true, 'Reporter is required'],
      trim: true,
      minlength: [2, 'Reporter name must be at least 2 characters'],
      maxlength: [80, 'Reporter name cannot exceed 80 characters'],
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    resolutionNotes: {
      type: String,
      trim: true,
      maxlength: [2000, 'Resolution notes cannot exceed 2000 characters'],
      default: '',
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

issueSchema.index({ title: 'text', description: 'text' });

issueSchema.pre('validate', async function assignKeyAndDerivedFields() {
  if (this.isNew && !this.issueKey) {
    const counter = await Counter.findOneAndUpdate(
      { _id: 'issueKey' },
      { $inc: { seq: 1 } },
      { returnDocument: 'after', upsert: true }
    );
    this.issueKey = `DT-${counter.seq}`;
  }

  if (!this.assignee || !this.assignee.trim()) {
    this.assignee = 'Unassigned';
  }

  if (this.priority) {
    this.priorityRank = PRIORITY_RANK_MAP[this.priority] || 2;
  }

  if (this.status === 'Resolved' || this.status === 'Closed') {
    if (!this.resolvedAt) {
      this.resolvedAt = new Date();
    }
  } else {
    this.resolvedAt = null;
  }
});

const Issue = mongoose.models.Issue || mongoose.model('Issue', issueSchema);

export default Issue;
export { Counter };
