import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import {
  MEAL_QUALITIES, MEAL_QUALITY_META, isSimpleMealLog,
  normalizeEnabledModules, DEFAULT_ENABLED_MODULES, TOGGLEABLE_MODULES,
  mealQualityLabel, mealQualityCounts,
} from '../js/fuel.js';
import { normalizeFuelLog, validateFuelLog } from '../js/schema.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = rel => readFileSync(join(ROOT, rel), 'utf8');

test('meal quality levels are good / better / best with plain labels', () => {
  assert.deepEqual([...MEAL_QUALITIES], ['good', 'better', 'best']);
  assert.equal(MEAL_QUALITY_META.good.label, 'Good');
  assert.equal(MEAL_QUALITY_META.better.label, 'Better');
  assert.equal(MEAL_QUALITY_META.best.label, 'Best');
  assert.equal(mealQualityLabel('best'), 'Best');
  assert.equal(mealQualityLabel('nonsense'), null);
});

test('a simple meal log normalizes with zero portions and validates', () => {
  const log = normalizeFuelLog({
    id: 'simple-1',
    timestamp: '2026-12-14T12:00:00.000Z',
    date: '2026-12-14',
    entryKind: 'simple',
    mealQuality: 'better',
  });
  assert.equal(log.entryKind, 'simple');
  assert.equal(log.mealQuality, 'better');
  assert.equal(log.proteinGrams, 0);
  assert.equal(log.calories, 0);
  assert.equal(isSimpleMealLog(log), true);
  assert.deepEqual(validateFuelLog(log), { ok: true });
});

test('portion logs stay portion logs and simple validation rejects bad quality', () => {
  const portion = normalizeFuelLog({
    id: 'portion-1',
    timestamp: '2026-12-14T12:00:00.000Z',
    date: '2026-12-14',
    components: {
      protein: { size: 'palm', count: 2 },
      veg: { size: 'fist', count: 1 },
      carbs: { size: 'cupped', count: 1 },
      fat: { size: 'thumb', count: 1 },
    },
    wholeFoodLevel: 'whole',
  });
  assert.equal(isSimpleMealLog(portion), false);
  assert.deepEqual(validateFuelLog(portion), { ok: true });

  const bad = normalizeFuelLog({
    id: 'bad-1',
    timestamp: '2026-12-14T12:00:00.000Z',
    date: '2026-12-14',
    entryKind: 'simple',
    mealQuality: 'amazing',
  });
  // Normalizer preserves the invalid tap (does not invent a default), and
  // validation rejects it loudly.
  assert.equal(bad.mealQuality, 'amazing');
  assert.equal(validateFuelLog(bad).ok, false);
});

test('mealQualityCounts tallies simple entries by quality', () => {
  const logs = [
    { entryKind: 'simple', mealQuality: 'good' },
    { entryKind: 'simple', mealQuality: 'best' },
    { entryKind: 'simple', mealQuality: 'best' },
    { entryKind: 'portion', mealQuality: null },
    { mealQuality: 'good' },
  ];
  assert.deepEqual(mealQualityCounts(logs), { good: 1, better: 0, best: 2 });
});

test('module prefs default all on and normalize garbage safely', () => {
  assert.deepEqual({ ...DEFAULT_ENABLED_MODULES }, { fuel: true, log: true, recover: true });
  assert.deepEqual([...TOGGLEABLE_MODULES], ['fuel', 'log', 'recover']);
  assert.deepEqual(normalizeEnabledModules(undefined), { fuel: true, log: true, recover: true });
  assert.deepEqual(normalizeEnabledModules(null), { fuel: true, log: true, recover: true });
  assert.deepEqual(normalizeEnabledModules({ fuel: false }), { fuel: false, log: true, recover: true });
  assert.deepEqual(normalizeEnabledModules({ log: false, recover: false, bogus: true }),
    { fuel: true, log: false, recover: false });
  assert.deepEqual(normalizeEnabledModules('fuel'), { fuel: true, log: true, recover: true });
});

test('Fuel tab offers the simple path by default with portions one tap deeper', () => {
  const fuelTab = read('js/modules/fuel/fuel.js');
  assert.match(fuelTab, /tapSimpleMeal/);
  assert.match(fuelTab, /openPortionMeal/);
  assert.match(fuelTab, /isSimpleMealLog/);
  const index = read('index.html');
  assert.match(index, /simple-meal/);
  assert.match(index, /Did you eat\?/);
  assert.match(index, /Add portions instead/);
});

test('Settings exposes module toggles and shell hides disabled nav tabs', () => {
  const settings = read('js/modules/settings.js');
  assert.match(settings, /What to track/);
  assert.match(settings, /setModuleEnabled/);
  const shell = read('js/kernel/shell.js');
  assert.match(shell, /enabledModules/);
  assert.match(shell, /applyEnabledModules/);
});
