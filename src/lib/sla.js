const SLA_MINUTES = {
  urgent: 60,
  high: 4 * 60,
  medium: 24 * 60,
  low: 72 * 60,
};

function ageMinutes(ticket, now = new Date()) {
  const end = ticket.status === 'resolved' && ticket.resolvedAt
    ? new Date(ticket.resolvedAt)
    : ticket.status === 'closed' && ticket.resolvedAt
    ? new Date(ticket.resolvedAt)
    : now;
  const created = new Date(ticket.createdAt);
  const diffMs = end.getTime() - created.getTime();
  return Math.max(0, Math.floor(diffMs / 60000));
}

function slaBreached(ticket, now = new Date()) {
  const target = SLA_MINUTES[ticket.priority];
  if (target == null) return false;

  if (ticket.status === 'resolved' || ticket.status === 'closed') {
    if (!ticket.resolvedAt) return false;
    const resolutionMinutes = Math.floor(
      (new Date(ticket.resolvedAt).getTime() - new Date(ticket.createdAt).getTime()) / 60000
    );
    return resolutionMinutes > target;
  }

  const elapsed = Math.floor((now.getTime() - new Date(ticket.createdAt).getTime()) / 60000);
  return elapsed > target;
}

function serializeTicket(ticket, now = new Date()) {
  const obj = ticket.toObject ? ticket.toObject() : ticket;
  return {
    id: String(obj._id),
    subject: obj.subject,
    description: obj.description,
    customerEmail: obj.customerEmail,
    priority: obj.priority,
    status: obj.status,
    createdAt: obj.createdAt,
    resolvedAt: obj.resolvedAt || null,
    ageMinutes: ageMinutes(obj, now),
    slaBreached: slaBreached(obj, now),
  };
}

module.exports = { SLA_MINUTES, ageMinutes, slaBreached, serializeTicket };
