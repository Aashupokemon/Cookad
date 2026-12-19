#!/usr/bin/env node
/* Checks the week plan's rules without a browser.

   The adding-up of two dinners that need the same thing, and the reading of a
   shared link, are the parts of the week plan that are easy to break quietly:
   a wrong total looks like a right total. js/app.js stops early when it is
   loaded with a module object, and hands these functions over here.

   Run: node scripts/test-week.js   (CI runs it on every push) */

'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const problems = [];

function check(name, got, want) {
  const a = JSON.stringify(got);
  const b = JSON.stringify(want);
  if (a !== b) problems.push(name + '\n    got      ' + a + '\n    expected ' + b);
}

function noop() {}

/* the smallest browser the app will accept: it renders nothing and stores
   the few keys these tests use */
const store = new Map();
const sandbox = {
  console,
  localStorage: {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: (key) => store.delete(key)
  },
  document: {
    title: 'Cook-ad',
    getElementById: () => null,
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener: noop,
    documentElement: { setAttribute: noop, removeAttribute: noop }
  },
  navigator: {},
  location: { hash: '', href: '', replace: noop },
  history: { replaceState: noop },
  window: null,
  module: { exports: {} },
  addEventListener: noop,
  removeEventListener: noop,
  setTimeout: setTimeout,
  clearTimeout: clearTimeout,
  setInterval: setInterval,
  clearInterval: clearInterval,
  confirm: () => true
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;

vm.createContext(sandbox);

['js/data.js', 'js/india.js', 'js/india-extra.js', 'js/world.js', 'js/app.js'].forEach((file) => {
  try {
    vm.runInContext(fs.readFileSync(path.join(ROOT, file), 'utf8'), sandbox, { filename: file });
  } catch (error) {
    problems.push(file + ' does not load: ' + error.message);
  }
});

const api = sandbox.module.exports;

if (!api || typeof api.weekMergeLine !== 'function') {
  console.error('Cook-ad week plan rules');
  problems.forEach((problem) => console.error('  - ' + problem));
  console.error('  - js/app.js did not hand over its week functions');
  process.exit(1);
}

/* ---------- an amount written back out ---------- */

check('an eighth is written as an eighth', api.formatAmount(0.625), '⅝');
check('a whole and five eighths stay two and five eighths', api.formatAmount(2.625), '2 ⅝');
check('a whole and three eighths stay one and three eighths', api.formatAmount(1.375), '1 ⅜');
check('a third is still a third', api.formatAmount(1 / 3), '⅓');
check('a scaled 2⅝ keeps its five eighths', api.scaleQty('2 ⅝ cups', 1), '2 ⅝ cups');
check('a scaled 2⅝ doubles to five and a quarter', api.scaleQty('2 ⅝ cups', 2), '5 ¼ cups');

/* ---------- an amount as a number and a unit ---------- */

check('weekQty reads a fraction', api.weekQty('1 ½ cup'), { value: 1.5, unit: 'cup' });
check('weekQty reads a plain amount', api.weekQty('200 g'), { value: 200, unit: 'g' });
check('weekQty reads a third (as ⅓)', api.weekQty('⅓ tsp'), { value: 1 / 3, unit: 'tsp' });
check('weekQty leaves an amountless line alone', api.weekQty('to taste'), null);

check('weekUnitText pluralises a countable unit', api.weekUnitText('cup', 3), 'cups');
check('weekUnitText keeps a weight unit', api.weekUnitText('g', 300), 'g');
check('weekUnitText sees a single thing', api.weekUnitText('clove', 1), 'clove');

/* ---------- one line for one thing to buy ---------- */

check('two cups of the same thing add up',
  api.weekMergeLine([{ q: '1 cup', i: 'rice' }, { q: '1 cup', i: 'rice' }]), '2 cups rice');

check('two weights of the same thing add up',
  api.weekMergeLine([{ q: '200 g', i: 'paneer' }, { q: '100 g', i: 'paneer' }]), '300 g paneer');

check('cloves add up and stay plural',
  api.weekMergeLine([{ q: '1 clove', i: 'garlic' }, { q: '3 cloves', i: 'garlic' }]), '4 cloves garlic');

check('two units are shown, never guessed',
  api.weekMergeLine([{ q: '1 cup', i: 'rice' }, { q: '200 g', i: 'rice' }]), '1 cup rice + 200 g rice');

check('an amountless line is not added up',
  api.weekMergeLine([{ q: '', i: 'salt' }, { q: '', i: 'salt' }]), 'salt + salt');

check('one dinner keeps its own line',
  api.weekMergeLine([{ q: '600 g', i: 'potatoes' }]), '600 g potatoes');

/* ---------- what can be planned, and in what order ---------- */

const kinds = {};
api.eachBookDish((dish) => { if (!kinds[dish.kind]) kinds[dish.kind] = dish; });

check('a breakfast can be planned', api.weekDinner(kinds.Breakfast), true);
check('a dinner can be planned', api.weekDinner(kinds.Main), true);
check('a snack cannot be planned', api.weekDinner(kinds.Snack), false);
check('a sweet cannot be planned', api.weekDinner(kinds.Sweet), false);
check('a drink cannot be planned', api.weekDinner(kinds.Drink), false);

/* breakfasts that were labelled Snack in the data: they are Breakfast now,
   so the picker plans them after the dinners */
const named = ['Harissa', 'Khambir', 'Siddu', 'Babru',
  'Indori Poha', 'Faraa', 'Dhuska', 'Galho', 'Sel Roti', 'Sarva Pindi', 'Medu Vada',
  'Khaman Dhokla', 'Pyaaz Kachori', 'Banh Mi', 'Akara', 'Moi Moi'];
const byName = {};
api.eachBookDish((dish) => { if (named.indexOf(dish.name) > -1) byName[dish.name] = dish; });
check('the snack-labelled breakfasts are plan-able as breakfasts',
  named.filter((name) => byName[name] && byName[name].kind === 'Breakfast' && api.weekDinner(byName[name])),
  named);

const planable = [];
api.eachBookDish((dish, page, bookKey) => {
  if (api.weekDinner(dish)) planable.push({ dish, page, bookKey });
});
const ordered = api.weekDinnerFirst(planable);
const firstBreakfast = ordered.findIndex((entry) => entry.dish.kind === 'Breakfast');
check('no breakfast sits above a dinner in the real books',
  firstBreakfast > 0 && ordered.slice(firstBreakfast).every((entry) => entry.dish.kind === 'Breakfast'), true);

check('dinners come before breakfasts and keep their order',
  api.weekDinnerFirst([
    { dish: { name: 'first breakfast', kind: 'Breakfast' } },
    { dish: { name: 'first dinner', kind: 'Main' } },
    { dish: { name: 'second breakfast', kind: 'Breakfast' } },
    { dish: { name: 'second dinner', kind: 'Curry' } }
  ]).map((entry) => entry.dish.name),
  ['first dinner', 'second dinner', 'first breakfast', 'second breakfast']);

/* ---------- the plan as a list ---------- */

const dinners = [];
api.eachBookDish((dish, page, bookKey) => {
  if (api.weekDinner(dish)) dinners.push({ dish, page, bookKey });
});

const first = dinners[0];
const second = dinners[1];
const keep = (row) => ({ bookKey: row.bookKey, page: row.page.id, slug: row.dish.slug, serves: row.dish.serves });

api.setWeek([keep(first), keep(second)]);
const lines = api.weekShopping();

check('a two dinner plan makes a list', lines.length > 0, true);
check('each thing to buy has one row',
  lines.filter((item) => item.line === lines[0].line).length, 1);
check('every row says which dinner it is for',
  lines.every((item) => Array.isArray(item.dishes) && item.dishes.length > 0), true);

/* the same thing in two dinners, in the same unit, becomes one amount */
function normalise(text) {
  return String(text).toLowerCase().replace(/\([^)]*\)/g, ' ').replace(/,.*$/, ' ').replace(/[^a-z\s-]/g, ' ').replace(/\s+/g, ' ').trim();
}

let shared = null;
const seen = new Map();
dinners.forEach((row) => {
  row.dish.ingredients.forEach((part) => {
    const name = normalise(part.i);
    const qty = api.weekQty(part.q);
    if (!name || !qty) return;
    const before = seen.get(name);
    if (before && !shared && before.row.dish.slug !== row.dish.slug && before.qty.unit === qty.unit) {
      shared = { name, a: before, b: { row, qty } };
    }
    if (!before) seen.set(name, { row, qty });
  });
});

if (shared) {
  api.setWeek([keep(shared.a.row), keep(shared.b.row)]);
  const merged = api.weekShopping().filter((item) => normalise(item.line).indexOf(shared.name) > -1);
  check('two dinners needing one thing share a row', merged.length, 1);
  check('the shared row names both dinners', merged[0].dishes.length, 2);
  /* the amount is written with a fraction, so it is read back the same way */
  const halves = { '½': 0.5, '⅓': 1 / 3, '⅔': 2 / 3, '¼': 0.25, '¾': 0.75, '⅛': 0.125, '⅜': 0.375, '⅝': 0.625, '⅞': 0.875 };
  const leading = (line) => {
    const m = /^(\d+)(?:\s*([½⅓⅔¼¾⅛⅜⅝⅞]))?/.exec(line);
    return m ? Number(m[1]) + (m[2] ? halves[m[2]] : 0) : NaN;
  };
  const total = shared.a.qty.value + shared.b.qty.value;
  check('the shared row adds both amounts up', Math.abs(leading(merged[0].line) - total) <= 1 / 8, true);
} else {
  problems.push('no two dinners in the books share an ingredient in the same unit, so the adding up cannot be checked');
}

/* ---------- what the week list leaves off ---------- */

check('plain water is not a thing to buy', api.weekNotBought({ q: '', i: 'Water' }), true);
check('warm water is not a thing to buy', api.weekNotBought({ q: '', i: 'Warm water' }), true);
check('a measured water line is not a thing to buy', api.weekNotBought({ q: '250 ml', i: 'warm water' }), true);
check('hot water is not a thing to buy', api.weekNotBought({ q: '', i: 'Hot water' }), true);
check('rice water is not a thing to buy', api.weekNotBought({ q: '1 cup', i: 'rice water' }), true);
check('rose water is still bought', api.weekNotBought({ q: '1 tbsp', i: 'rose water' }), false);
check('tamarind water is still bought', api.weekNotBought({ q: '1/2 cup', i: 'tamarind water' }), false);
check('a to serve amount is left off', api.weekNotBought({ q: 'to serve', i: 'steamed rice' }), true);
check('a to serve item is left off', api.weekNotBought({ q: '', i: 'to serve' }), true);
check('a dish item is kept', api.weekNotBought({ q: '2', i: 'eggs' }), false);

let waterDish = null;
api.eachBookDish((dish, page, bookKey) => {
  if (!waterDish && dish.name === 'Zan') waterDish = { dish, page, bookKey };
});
if (waterDish) {
  api.setWeek([keep(waterDish)]);
  const zanLines = api.weekShopping();
  const zanKept = waterDish.dish.ingredients.filter((part) => !api.weekNotBought(part));
  check('a planned dish with water lists only its other items', zanLines.length, zanKept.length);
  check('no water line reaches the week list',
    zanLines.every((item) => !/water/i.test(item.line)), true);
} else {
  problems.push('the dish Zan is not in the books, so the water rule cannot be checked on real data');
}

/* ---------- a shared link ---------- */

const link = (row) => row.bookKey + '~' + row.page.id + '~' + row.dish.slug + '~' + row.dish.serves;

/* nine dinners is more than a week: seven stay, and a repeat is one dinner */
const many = dinners.slice(0, 9).map(link);
api.weekFromHash(many.join(','));
check('a link with nine dinners keeps a week', api.loadWeek().length, 7);

api.setWeek([]);
api.weekFromHash([link(dinners[0]), link(dinners[0])].join(','));
check('a link that names one dinner twice plans it once', api.loadWeek().length, 1);

api.setWeek([]);
api.weekFromHash('nowhere~nowhere~nowhere~4');
check('a link to a recipe that is not there changes nothing', api.loadWeek().length, 0);

if (problems.length) {
  console.error('Cook-ad week plan rules are not valid.\n');
  problems.forEach((problem) => console.error('  - ' + problem));
  console.error('\n' + problems.length + ' problem' + (problems.length === 1 ? '' : 's') + ' found.');
  process.exit(1);
}

console.log('Cook-ad week plan');
console.log('  Amounts  fractions, weights and amountless lines read as written');
console.log('  Merging  same unit added up, mixed units shown side by side');
console.log('  Links    seven dinners at most, no repeats, unknown recipes skipped');
