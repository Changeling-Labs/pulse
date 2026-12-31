// ── Pulse share: short, honest text for the share sheet ─────
// Pure: no DOM, no IDB, no network. Unit-tested in test/share.test.js.
//
// One line about the current week, built from the same weekSeries() numbers
// the Progress tab uses. It never includes anything more specific than
// counts — no exercise names, no body data, no email.

const KG_PER_LB = 0.45359237;

export function formatTonnage(lbs, unit = 'lbs') {
  const value = Number(lbs);
  if (!Number.isFinite(value) || value <= 0) return '';
  if (unit === 'kg') return `${Math.round(value * KG_PER_LB).toLocaleString('en-US')} kg`;
  return `${Math.round(value).toLocaleString('en-US')} lb`;
}

function plural(n, one, many) {
  return `${n} ${n === 1 ? one : many}`;
}

// `week` is one entry from insights.weekSeries(..., { includeCurrent: true }).
// Returns '' when the week has nothing worth telling (no sets, no check-ins).
export function weekShareText(week = null, { unit = 'lbs' } = {}) {
  if (!week) return '';
  const sessions = Number(week.sessions) || 0;
  const sets = Number(week.sets) || 0;
  const tonnage = Number(week.tonnage) || 0;
  const recovery = Number(week.recoveryDays) || 0;
  if (!sessions && !sets && !recovery) return '';

  const bits = [];
  if (sessions) bits.push(plural(sessions, 'session', 'sessions'));
  if (sets) bits.push(plural(sets, 'set', 'sets'));
  if (tonnage > 0) bits.push(`${formatTonnage(tonnage, unit)} lifted`);
  if (recovery) bits.push(plural(recovery, 'recovery check-in', 'recovery check-ins'));
  return `This week in Pulse: ${bits.join(' · ')}.`;
}
