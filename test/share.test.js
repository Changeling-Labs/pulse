import test from 'node:test';
import assert from 'node:assert/strict';
import { weekShareText, formatTonnage } from '../js/share.js';

test('formatTonnage formats pounds and converts to kilograms', () => {
  assert.equal(formatTonnage(12345, 'lbs'), '12,345 lb');
  assert.equal(formatTonnage(1000.7, 'lbs'), '1,001 lb');
  assert.equal(formatTonnage(1000, 'kg'), '454 kg');      // 1000 lb = 453.59 kg
  assert.equal(formatTonnage(0), '');
  assert.equal(formatTonnage(null), '');
  assert.equal(formatTonnage(NaN), '');
});

test('weekShareText summarises a full week', () => {
  const text = weekShareText(
    { sessions: 4, sets: 128, tonnage: 18450, recoveryDays: 5 },
    { unit: 'lbs' },
  );
  assert.equal(text, 'This week in Pulse: 4 sessions · 128 sets · 18,450 lb lifted · 5 recovery check-ins.');
});

test('weekShareText uses singulars where they apply and skips zero parts', () => {
  assert.equal(
    weekShareText({ sessions: 1, sets: 1, tonnage: 0, recoveryDays: 0 }),
    'This week in Pulse: 1 session · 1 set.',
  );
  assert.equal(
    weekShareText({ sessions: 2, sets: 0, tonnage: 0, recoveryDays: 1 }),
    'This week in Pulse: 2 sessions · 1 recovery check-in.',
  );
});

test('weekShareText honours the unit setting', () => {
  assert.equal(
    weekShareText({ sessions: 1, sets: 10, tonnage: 1000, recoveryDays: 0 }, { unit: 'kg' }),
    'This week in Pulse: 1 session · 10 sets · 454 kg lifted.',
  );
});

test('weekShareText returns an empty string when there is nothing to say', () => {
  assert.equal(weekShareText(null), '');
  assert.equal(weekShareText({}), '');
  assert.equal(weekShareText({ sessions: 0, sets: 0, tonnage: 0, recoveryDays: 0 }), '');
  // tonnage alone with no sets (should not happen) still counts as a set
  assert.equal(weekShareText({ sessions: 0, sets: 0, tonnage: 0, recoveryDays: 2 }),
    'This week in Pulse: 2 recovery check-ins.');
});
