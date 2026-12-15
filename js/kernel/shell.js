// ── Pulse kernel: state, routing, boot ─────────────────
// State lives in `state` (exported as a live binding — mutate its
// properties, never reassign the import). Tabs register themselves via
// `registerTab(name, def)`; `def` may provide { title, fabLabel, fabText,
// fabAction, render }. The FAB is contextual: modules pass fabLabel/fabAction
// for tabs that need one, and may add fabText to turn the circle into an
// extended, labelled action. renderTab hides it otherwise.

import { openDB, migrateExerciseMetrics, migrateExercisePatterns, seedIfEmpty, getExercises, getEquipment, getPref } from '../db.js';
import { normalizeEnabledModules } from '../fuel.js';

// ── State ──────────────────────────────────────────────────
export let state = {
  tab: 'log',
  unit: 'lbs',
  lastExerciseId: null,
  exercises: [],
  equipment: { barWeight: 45, plates: [] },
  prWindow: '365',
  progressView: 'records',   // Records | Trends inside the Progress tab
  moveView: 'today',        // Today | Programs | Planner inside the Move tab
  moveGoal: 'move',         // adaptive goal profile
  todayPlan: null,          // adaptive daily plan currently on screen
  todayUsualPlan: null,     // pre-recovery plan, for the one-tap override
  moveProgramme: null,      // active starter programme + saved progress
  programmeSession: null,   // programme session currently loaded in the planner
  trendRange: '12w',        // 4w | 12w | 1y
  restSeconds: 90,
  enabledModules: { fuel: true, log: true, recover: true }, // hidden modules keep their data; Progress/Settings pinned
  fuelMyth: null,          // non-null after "show me another" — otherwise the daily card
  plannerWorkout: [
    {
      exerciseId: null,
      rmType: 1,
      sets: [
        { mode: 'pct', value: 50,  reps: 5 },
        { mode: 'pct', value: 65,  reps: 5 },
        { mode: 'pct', value: 75,  reps: 5 },
        { mode: 'pct', value: 85,  reps: 5 },
        { mode: 'pct', value: 85,  reps: 5 },
        { mode: 'pct', value: 85,  reps: 5 },
      ],
      checked: [],
    }
  ],
};



// ── Tab registry ───────────────────────────────────────────
const registry = new Map();
const inits = [];
export function registerTab(name, def) { registry.set(name, def); }
export function registerInit(fn) { inits.push(fn); }

export function switchTab(tab) {
  // A live session overlay is modal: bottom-nav taps must not re-render the
  // page underneath it. The overlay's own End / Close controls are the exit.
  const overlay = document.getElementById('quick-overlay');
  if (overlay?.classList.contains('open')) return undefined;
  // Hidden modules are out of the nav; refuse programmatic switches too so a
  // stale link/FAB can never land the user on a tab they turned off.
  if (state.enabledModules && state.enabledModules[tab] === false) return undefined;
  state.tab = tab;
  setActiveNav(tab);
  return renderTab(tab);
}

// Hide/show bottom-nav entries for disabled modules. Progress and Settings
// are never in enabledModules, so they stay visible by construction.
export function applyEnabledModules(modules) {
  state.enabledModules = normalizeEnabledModules(modules);
  document.querySelectorAll('.nav-btn').forEach(btn => {
    const tab = btn.dataset.tab;
    if (tab in state.enabledModules) {
      btn.classList.toggle('hidden', state.enabledModules[tab] === false);
    }
  });
  // If the current tab just got hidden, fall back to the first visible tab.
  if (state.enabledModules[state.tab] === false) {
    const fallback = ['log', 'fuel', 'recover', 'progress']
      .find(t => state.enabledModules[t] !== false) || 'progress';
    state.tab = fallback;
    setActiveNav(fallback);
  }
}

function setActiveNav(tab) {
  document.querySelectorAll('.nav-btn').forEach(btn => {
    const active = btn.dataset.tab === tab;
    btn.classList.toggle('active', active);
    if (active) btn.setAttribute('aria-current', 'page');
    else btn.removeAttribute('aria-current');
  });
}

export async function renderTab(tab) {
  const content = document.getElementById('content');
  const h1 = document.querySelector('#header h1');
  const def = registry.get(tab);
  if (!def) return;
  h1.textContent = def.title || 'Pulse';

  const fab = document.getElementById('fab');
  const fabText = document.getElementById('fab-text');
  if (def.fabLabel) {
    fab.classList.remove('hidden');
    fab.setAttribute('aria-label', def.fabLabel);
    fab.onclick = def.fabAction || null;
    const text = def.fabText || '';
    if (fabText) fabText.textContent = text;
    fab.classList.toggle('has-text', Boolean(text));
  } else {
    fab.classList.add('hidden');
    fab.classList.remove('has-text');
    fab.onclick = null;
    if (fabText) fabText.textContent = '';
  }

  await def.render(content);
}

function setupNav() {
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });
}

export async function boot() {
  await openDB();
  await migrateExerciseMetrics();   // no-op on fresh DBs
  await migrateExercisePatterns();  // additive pattern stamp for older records
  await seedIfEmpty();
  state.exercises = await getExercises();
  state.equipment = await getEquipment();
  state.unit = await getPref('unit', 'lbs');
  state.prWindow = await getPref('prWindow', '365');
  state.progressView = await getPref('progressView', 'records');
  state.moveView = await getPref('moveView', 'today');
  state.moveGoal = await getPref('moveGoal', 'move');
  state.trendRange = await getPref('trendRange', '12w');
  state.restSeconds = await getPref('restSeconds', 90);
  state.enabledModules = normalizeEnabledModules(await getPref('enabledModules', null));

  for (const init of inits) await init();

  // Boot on the first visible tab (Move may be turned off).
  const bootTab = ['log', 'fuel', 'recover', 'progress']
    .find(t => state.enabledModules[t] !== false) || 'progress';
  await renderTab(bootTab);
  setActiveNav(bootTab);
  setupNav();
  applyEnabledModules(state.enabledModules);
}
