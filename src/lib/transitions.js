const ORDER = ['open', 'in_progress', 'resolved', 'closed'];

function isValidTransition(from, to) {
  if (from === to) return false;
  const fromIdx = ORDER.indexOf(from);
  const toIdx = ORDER.indexOf(to);
  if (fromIdx === -1 || toIdx === -1) return false;
  const diff = toIdx - fromIdx;
  return diff === 1 || diff === -1;
}

function allowedNext(from) {
  const idx = ORDER.indexOf(from);
  if (idx === -1) return [];
  const next = [];
  if (idx + 1 < ORDER.length) next.push(ORDER[idx + 1]);
  if (idx - 1 >= 0) next.push(ORDER[idx - 1]);
  return next;
}

module.exports = { ORDER, isValidTransition, allowedNext };
