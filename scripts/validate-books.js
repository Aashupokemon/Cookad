#!/usr/bin/env node
/* Checks the book data before it can reach the site.

   The India book is js/india.js (two curated recipes a page) plus
   js/india-extra.js (eight more); the world book is js/world.js. Every page
   must carry ten recipes, and every recipe must be complete, so a missing
   blurb or a half-typed dish fails here instead of on the page.

   Run: node scripts/validate-books.js   (CI runs it on every push)
   Exits 1 and lists every problem it found. */

'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');

const INDIA_PAGES = 36;
const INDIA_CURATED = 2;
const INDIA_EXTRA = 8;
const INDIA_PER_PAGE = INDIA_CURATED + INDIA_EXTRA;
const WORLD_PAGES = 12;
const WORLD_PER_PAGE = 10;

const problems = [];

function fail(where, message) {
  problems.push(where + ': ' + message);
}

function loadWindow(file) {
  const sandbox = { window: {} };
  try {
    const source = fs.readFileSync(path.join(ROOT, file), 'utf8');
    vm.runInNewContext(source, sandbox, { filename: file });
  } catch (error) {
    fail(file, 'does not load: ' + error.message);
    return null;
  }
  return sandbox.window;
}

const filled = (value) => typeof value === 'string' && value.trim().length > 0;

function slugOf(name) {
  return String(name)
    .toLowerCase()
    .replace(/[\u2019']/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/* name, kind, blurb, ingredients and steps — the five things every recipe
   needs before it can be read, linked or cooked */
function checkRecipe(recipe, where) {
  if (!recipe || typeof recipe !== 'object') {
    fail(where, 'is not a recipe object');
    return;
  }

  const label = where + (filled(recipe.name) ? ' (' + recipe.name + ')' : '');

  if (!filled(recipe.name)) fail(where, 'has no name');
  if (!filled(recipe.kind)) fail(label, 'has no kind');
  if (!filled(recipe.blurb)) fail(label, 'has no blurb');

  if (!Array.isArray(recipe.ingredients) || recipe.ingredients.length === 0) {
    fail(label, 'has no ingredients');
  } else {
    recipe.ingredients.forEach((line, index) => {
      if (!filled(line)) fail(label, 'ingredient ' + (index + 1) + ' is empty');
    });
  }

  if (!Array.isArray(recipe.steps) || recipe.steps.length === 0) {
    fail(label, 'has no steps');
  } else {
    recipe.steps.forEach((step, index) => {
      if (!filled(step)) fail(label, 'step ' + (index + 1) + ' is empty');
    });
  }
}

/* within one page: ids come from names, so a repeated name is a repeated
   address and a nameless dish has none at all */
function checkPageRecipes(dishes, where, expected) {
  if (!Array.isArray(dishes)) {
    fail(where, 'has no dishes array');
    return 0;
  }

  if (dishes.length !== expected) {
    fail(where, 'has ' + dishes.length + ' recipes, expected ' + expected);
  }

  const slugs = new Map();
  dishes.forEach((recipe, index) => {
    checkRecipe(recipe, where + ' recipe ' + (index + 1));

    if (!recipe || !filled(recipe.name)) return;
    const slug = slugOf(recipe.name);
    if (!slug) {
      fail(where + ' recipe ' + (index + 1), '"' + recipe.name + '" has no usable address');
      return;
    }
    if (slugs.has(slug)) {
      fail(where, 'two recipes share the name "' + recipe.name + '" (address ' + slug + ')');
    } else {
      slugs.set(slug, recipe.name);
    }
  });

  return dishes.length;
}

function checkPageBasics(page, where, extraFields) {
  if (!page || typeof page !== 'object') {
    fail(where, 'is not a page object');
    return false;
  }

  let okay = true;

  if (!filled(page.id)) {
    fail(where, 'has no id');
    okay = false;
  }
  if (!filled(page.region)) fail(where + (page.id ? ' (' + page.id + ')' : ''), 'has no region');
  if (!filled(page.note)) fail(where + (page.id ? ' (' + page.id + ')' : ''), 'has no note');

  extraFields.forEach((field) => {
    if (!filled(page[field])) fail(where + (page.id ? ' (' + page.id + ')' : ''), 'has no ' + field);
  });

  return okay;
}

function checkIndia(list, extra) {
  const merged = [];

  if (!Array.isArray(list)) {
    fail('js/india.js', 'window.INDIA_STATES is missing or is not an array');
  } else {
    if (list.length !== INDIA_PAGES) {
      fail('js/india.js', 'has ' + list.length + ' pages, expected ' + INDIA_PAGES);
    }

    const ids = new Set();
    list.forEach((page, index) => {
      const where = 'india page ' + (index + 1);
      const basic = checkPageBasics(page, where, ['state']);
      if (!basic) return;

      const titled = where + ' (' + page.id + ')';
      if (ids.has(page.id)) fail(titled, 'duplicate page id "' + page.id + '"');
      ids.add(page.id);

      checkPageRecipes(page.dishes, titled, INDIA_CURATED);
      merged.push({ page: page, where: titled, dishes: Array.isArray(page.dishes) ? page.dishes.slice() : [] });
    });

    if (!extra || typeof extra !== 'object') {
      fail('js/india-extra.js', 'window.INDIA_EXTRA is missing');
    } else {
      Object.keys(extra).forEach((id) => {
        if (!ids.has(id)) {
          fail('js/india-extra.js [' + id + ']', 'is not a page id in js/india.js');
          return;
        }
        const target = merged.find((entry) => entry.page.id === id);
        const dishes = extra[id];
        if (!Array.isArray(dishes)) {
          fail('js/india-extra.js [' + id + ']', 'is not an array of recipes');
          return;
        }
        if (dishes.length !== INDIA_EXTRA) {
          fail('js/india-extra.js [' + id + ']', 'has ' + dishes.length + ' recipes, expected ' + INDIA_EXTRA);
        }
        if (target) target.dishes = target.dishes.concat(dishes);
      });

      merged.forEach((entry) => {
        if (!Object.prototype.hasOwnProperty.call(extra, entry.page.id)) {
          fail('js/india-extra.js', 'has no recipes for page "' + entry.page.id + '"');
        }
      });

      /* the two files are merged at startup, so the merged page is what the
         reader gets: ten recipes, named once each */
      merged.forEach((entry) => {
        if (entry.dishes.length !== INDIA_PER_PAGE) {
          fail(entry.where, 'ends up with ' + entry.dishes.length + ' recipes after the merge, expected ' + INDIA_PER_PAGE);
        }
        const slugs = new Set();
        entry.dishes.forEach((recipe) => {
          if (!recipe || !filled(recipe.name)) return;
          const slug = slugOf(recipe.name);
          if (slugs.has(slug)) {
            fail(entry.where, 'two recipes share the name "' + recipe.name + '" once js/india-extra.js is merged');
          }
          slugs.add(slug);
        });
      });
    }
  }

  return merged.reduce((total, entry) => total + entry.dishes.length, 0);
}

function checkWorld(list) {
  let recipes = 0;

  if (!Array.isArray(list)) {
    fail('js/world.js', 'window.WORLD_COUNTRIES is missing or is not an array');
    return 0;
  }

  if (list.length !== WORLD_PAGES) {
    fail('js/world.js', 'has ' + list.length + ' pages, expected ' + WORLD_PAGES);
  }

  const ids = new Set();
  list.forEach((page, index) => {
    const where = 'world page ' + (index + 1);
    if (!checkPageBasics(page, where, ['country', 'flag'])) return;

    const titled = where + ' (' + page.id + ')';
    if (ids.has(page.id)) fail(titled, 'duplicate page id "' + page.id + '"');
    ids.add(page.id);

    recipes += checkPageRecipes(page.dishes, titled, WORLD_PER_PAGE);
  });

  return recipes;
}

const india = loadWindow('js/india.js');
const indiaExtra = loadWindow('js/india-extra.js');
const world = loadWindow('js/world.js');

const indiaRecipes = checkIndia(india && india.INDIA_STATES, indiaExtra && indiaExtra.INDIA_EXTRA);
const worldRecipes = checkWorld(world && world.WORLD_COUNTRIES);

if (problems.length) {
  console.error('Cook-ad book data is not valid.\n');
  problems.forEach((problem) => console.error('  - ' + problem));
  console.error('\n' + problems.length + ' problem' + (problems.length === 1 ? '' : 's') + ' found.');
  process.exit(1);
}

console.log('Cook-ad book data');
console.log('  India  ' + INDIA_PAGES + ' pages, ' + indiaRecipes + ' recipes (' + INDIA_PER_PAGE + ' a page)');
console.log('  World  ' + WORLD_PAGES + ' pages, ' + worldRecipes + ' recipes (' + WORLD_PER_PAGE + ' a page)');
console.log('  Every page is complete and every recipe has a name, kind, blurb, ingredients and steps.');
