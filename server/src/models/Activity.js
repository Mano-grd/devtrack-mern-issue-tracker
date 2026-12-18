import mongoose from 'mongoose';

export const ACTIVITY_ACTIONS = [
  'created',
  'updated',
  'status_changed',
  'deleted',
];

const changeItemSchema = new mongoose.Schema(
  {
    field: { type: String, required: true, trim: true },
    from: { type: String, default: '' },
    to: { type: String, default: '' },
  },
  { _id: false }
);

const activitySchema = new mongoose.Schema(
  {
    issueId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Issue',
      required: true,
      index: true,
    },
    issueKey: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    issueTitle: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140,
    },
    action: {
      type: String,
      enum: ACTIVITY_ACTIONS,
      required: true,
      index: true,
    },
    actor: {
      type: String,
      trim: true,
      maxlength: 80,
      default: 'Engineering Team',
    },
    actorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    summary: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
    changes: {
      type: [changeItemSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

activitySchema.index({ createdAt: -1 });

const Activity =
  mongoose.models.Activity || mongoose.model('Activity', activitySchema);

export default Activity;
