const express = require('express');
const mongoose = require('mongoose');
const Ticket = require('../models/Ticket');
const { PRIORITIES, STATUSES } = require('../models/Ticket');
const { serializeTicket, SLA_MINUTES, slaBreached } = require('../lib/sla');
const { isValidTransition } = require('../lib/transitions');

const router = express.Router();

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function badRequest(res, message) {
  return res.status(400).json({ error: message });
}

// GET /tickets/stats  (declared before /:id to avoid collisions)
router.get('/stats', async (_req, res, next) => {
  try {
    const tickets = await Ticket.find({}).lean();
    const now = new Date();

    const byStatus = STATUSES.reduce((acc, s) => ({ ...acc, [s]: 0 }), {});
    const byPriority = PRIORITIES.reduce((acc, p) => ({ ...acc, [p]: 0 }), {});
    let breachedOpen = 0;

    for (const t of tickets) {
      if (byStatus[t.status] != null) byStatus[t.status] += 1;
      if (byPriority[t.priority] != null) byPriority[t.priority] += 1;
      const isUnresolved = t.status === 'open' || t.status === 'in_progress';
      if (isUnresolved && slaBreached(t, now)) breachedOpen += 1;
    }

    res.json({
      total: tickets.length,
      byStatus,
      byPriority,
      breachedOpen,
    });
  } catch (err) {
    next(err);
  }
});

// GET /tickets
router.get('/', async (req, res, next) => {
  try {
    const { status, priority, breached } = req.query;
    const query = {};

    if (status) {
      if (!STATUSES.includes(status)) {
        return badRequest(res, `Invalid status filter. Must be one of: ${STATUSES.join(', ')}`);
      }
      query.status = status;
    }
    if (priority) {
      if (!PRIORITIES.includes(priority)) {
        return badRequest(res, `Invalid priority filter. Must be one of: ${PRIORITIES.join(', ')}`);
      }
      query.priority = priority;
    }

    let tickets = await Ticket.find(query).sort({ createdAt: -1 }).lean();
    const now = new Date();
    let result = tickets.map((t) => serializeTicket(t, now));

    if (breached === 'true') {
      result = result.filter((t) => t.slaBreached);
    } else if (breached === 'false') {
      result = result.filter((t) => !t.slaBreached);
    }

    res.json(result);
  } catch (err) {
    next(err);
  }
});

// POST /tickets
router.post('/', async (req, res, next) => {
  try {
    const { subject, description, customerEmail, priority } = req.body || {};

    if (!subject || typeof subject !== 'string' || !subject.trim()) {
      return badRequest(res, 'subject is required');
    }
    if (!description || typeof description !== 'string' || !description.trim()) {
      return badRequest(res, 'description is required');
    }
    if (!customerEmail || !EMAIL_REGEX.test(customerEmail)) {
      return badRequest(res, 'customerEmail must be a valid email address');
    }
    if (!priority || !PRIORITIES.includes(priority)) {
      return badRequest(res, `priority must be one of: ${PRIORITIES.join(', ')}`);
    }

    const ticket = await Ticket.create({
      subject: subject.trim(),
      description: description.trim(),
      customerEmail: customerEmail.trim().toLowerCase(),
      priority,
    });

    res.status(201).json(serializeTicket(ticket));
  } catch (err) {
    if (err && err.name === 'ValidationError') {
      const first = Object.values(err.errors)[0];
      return badRequest(res, first ? first.message : 'Validation error');
    }
    next(err);
  }
});

// PATCH /tickets/:id
router.patch('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return badRequest(res, 'Invalid ticket id');
    }

    const ticket = await Ticket.findById(id);
    if (!ticket) {
      return res.status(404).json({ error: 'Ticket not found' });
    }

    const { subject, description, customerEmail, priority, status } = req.body || {};

    if (subject !== undefined) {
      if (typeof subject !== 'string' || !subject.trim()) {
        return badRequest(res, 'subject must be a non-empty string');
      }
      ticket.subject = subject.trim();
    }
    if (description !== undefined) {
      if (typeof description !== 'string' || !description.trim()) {
        return badRequest(res, 'description must be a non-empty string');
      }
      ticket.description = description.trim();
    }
    if (customerEmail !== undefined) {
      if (!EMAIL_REGEX.test(customerEmail)) {
        return badRequest(res, 'customerEmail must be a valid email address');
      }
      ticket.customerEmail = customerEmail.trim().toLowerCase();
    }
    if (priority !== undefined) {
      if (!PRIORITIES.includes(priority)) {
        return badRequest(res, `priority must be one of: ${PRIORITIES.join(', ')}`);
      }
      ticket.priority = priority;
    }

    if (status !== undefined && status !== ticket.status) {
      if (!STATUSES.includes(status)) {
        return badRequest(res, `status must be one of: ${STATUSES.join(', ')}`);
      }
      if (!isValidTransition(ticket.status, status)) {
        return badRequest(
          res,
          `Invalid status transition: ${ticket.status} -> ${status}. ` +
            `Tickets must move one step along open -> in_progress -> resolved -> closed (one step back is also allowed).`
        );
      }

      if (status === 'resolved') {
        ticket.resolvedAt = new Date();
      } else if (ticket.status === 'resolved' && status === 'in_progress') {
        ticket.resolvedAt = null;
      }
      ticket.status = status;
    }

    await ticket.save();
    res.json(serializeTicket(ticket));
  } catch (err) {
    if (err && err.name === 'ValidationError') {
      const first = Object.values(err.errors)[0];
      return badRequest(res, first ? first.message : 'Validation error');
    }
    next(err);
  }
});

// DELETE /tickets/:id
router.delete('/:id', async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return badRequest(res, 'Invalid ticket id');
    }
    const result = await Ticket.findByIdAndDelete(id);
    if (!result) {
      return res.status(404).json({ error: 'Ticket not found' });
    }
    res.json({ ok: true, id });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
module.exports.SLA_MINUTES = SLA_MINUTES;
