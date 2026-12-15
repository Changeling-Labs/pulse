import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { nextItemIndex } from '../js/movements.js';
import { adaptiveDailyPlan } from '../js/adaptive.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = rel => readFileSync(join(ROOT, rel), 'utf8');

test('nextItemIndex points at the first unticked movement, wrapping to the first when all are ticked', () => {
  assert.equal(nextItemIndex(new Set(), 3), 0);
  assert.equal(nextItemIndex(new Set([0]), 3), 1);
  assert.equal(nextItemIndex(new Set([1]), 3), 0);
  assert.equal(nextItemIndex(new Set([0, 2]), 3), 1);
  assert.equal(nextItemIndex(new Set([0, 1, 2]), 3), 0);
  assert.equal(nextItemIndex(new Set(), 0), -1);
});

test('switchTab ignores navigation while a session overlay is open', () => {
  const shell = read('js/kernel/shell.js');
  assert.match(shell, /quick-overlay/);
  assert.match(shell, /switchTab[\s\S]{0,400}quick-overlay.*open/s);
});

test('session overlay labels the next movement and explains the close controls', () => {
  const quick = read('js/modules/move/quick.js');
  assert.match(quick, /Up next/);
  assert.match(quick, /End session/);
  assert.match(quick, /Close without saving/);
});

test('first-run copy avoids the unexplained Pulse reference and unifies Programs spelling', () => {
  const plan = adaptiveDailyPlan({ date: '2026-12-14', sets: [], exercises: [] });
  assert.ok(plan, 'expected a first-run daily plan');
  assert.doesNotMatch(plan.reason, /Pulse learns/);
  const adaptive = read('js/adaptive.js');
  assert.doesNotMatch(adaptive, /while Pulse learns/);
  const log = read('js/modules/move/log.js');
  assert.doesNotMatch(log, /PROGRAMMES/);
  const programme = read('js/modules/move/programme.js');
  assert.doesNotMatch(programme, />\$\{PROGRAMMES\.length\} programmes</);
});

test('recover empty steppers have visible units and an optional RHR escape', () => {
  const recover = read('js/modules/recover/recover.js');
  assert.match(recover, /— hours/);
  assert.match(recover, /— bpm/);
  assert.match(recover, /leave it — it's optional/);
});
