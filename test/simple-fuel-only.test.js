import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = rel => readFileSync(join(ROOT, rel), 'utf8');

test('Fuel tab renders no protein ring, target selector, templates, or portion guide', () => {
  const fuelTab = read('js/modules/fuel/fuel.js');
  const render = fuelTab.slice(fuelTab.indexOf('async function renderFuel'));
  const renderBody = render.slice(0, render.indexOf('// Simple-only Fuel (v2.28.0): the modal'));
  assert.doesNotMatch(renderBody, /proteinRingHtml\(proteinPct\)/);
  assert.doesNotMatch(renderBody, /fuel-target-select/);
  assert.doesNotMatch(renderBody, /templatesCardHtml\(\)/);
  assert.doesNotMatch(renderBody, /shoppingCardHtml\(/);
  assert.doesNotMatch(renderBody, /Whole-food share/);
});

test('Fuel tab summarizes ate taps and quality mix instead of macros', () => {
  const fuelTab = read('js/modules/fuel/fuel.js');
  assert.match(fuelTab, /mealQualityCounts/);
  assert.match(fuelTab, /Ate/);
});

test('portion machinery is parked, not deleted: model + handlers still exist', () => {
  const fuelModel = read('js/fuel.js');
  assert.match(fuelModel, /MEAL_TEMPLATES/);
  assert.match(fuelModel, /calcMealComponents/);
  const fuelTab = read('js/modules/fuel/fuel.js');
  assert.match(fuelTab, /submitFuelEntry/);
  assert.match(fuelTab, /openPortionMeal/);
});

test('fuel modal no longer offers portions in the simple flow', () => {
  const index = read('index.html');
  assert.doesNotMatch(index, /Add portions instead/);
  assert.doesNotMatch(index, /portion-meal-block/);
});

test('legacy portion entries still render legibly in the simple tab', () => {
  const fuelTab = read('js/modules/fuel/fuel.js');
  assert.match(fuelTab, /describeComponents/);
});
