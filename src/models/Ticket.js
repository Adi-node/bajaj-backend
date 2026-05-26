const mongoose = require('mongoose');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const PRIORITIES = ['low', 'medium', 'high', 'urgent'];
const STATUSES = ['open', 'in_progress', 'resolved', 'closed'];

const ticketSchema = new mongoose.Schema(
  {
    subject: {
      type: String,
      required: [true, 'subject is required'],
      trim: true,
      minlength: 1,
    },
    description: {
      type: String,
      required: [true, 'description is required'],
      trim: true,
      minlength: 1,
    },
    customerEmail: {
      type: String,
      required: [true, 'customerEmail is required'],
      trim: true,
      lowercase: true,
      validate: {
        validator: (v) => EMAIL_REGEX.test(v),
        message: 'customerEmail must be a valid email address',
      },
    },
    priority: {
      type: String,
      required: [true, 'priority is required'],
      enum: {
        values: PRIORITIES,
        message: 'priority must be one of: low, medium, high, urgent',
      },
    },
    status: {
      type: String,
      enum: {
        values: STATUSES,
        message: 'status must be one of: open, in_progress, resolved, closed',
      },
      default: 'open',
    },
    resolvedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: { createdAt: 'createdAt', updatedAt: 'updatedAt' },
  }
);

ticketSchema.statics.PRIORITIES = PRIORITIES;
ticketSchema.statics.STATUSES = STATUSES;

module.exports = mongoose.model('Ticket', ticketSchema);
module.exports.PRIORITIES = PRIORITIES;
module.exports.STATUSES = STATUSES;
