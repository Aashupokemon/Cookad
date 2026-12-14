#!/usr/bin/env node
/* Checks the recipe data before it can reach the site.

   The India book is js/india.js (two curated recipes a page) plus
   js/india-extra.js (eight more); the world book is js/world.js. Every page
   must carry ten recipes, and every recipe must be complete, so a missing
   blurb or a half-typed dish fails here instead of on the page.

   The twelve curated dishes in js/data.js are checked too: each one needs its
   address, its photo, its skeleton, its soul and its swaps, because the browse
   grid, the dish page and cook mode all read those fields.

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
const DISH_COUNT = 12;

const MEALS = ['breakfast', 'brunch', 'lunch', 'dinner', 'snacks', 'drinks'];
const DIETS = ['veg', 'nonveg'];
const DRINKS = ['hot', 'cold'];
const TASTE_KEYS = ['spice', 'salt', 'sweet'];

const problems = [];

/* an ingredient line is read once into an amount and the thing itself. A line
   that starts with a quantity word and no number (“Pinch saffron”) has no
   amount to scale, so it is caught here instead of reaching the page. */
const AMOUNT_LINE = /^(?:(?:\d+(?:[.,]\d+)?\s*[-\u2013]\s*\d+(?:[.,]\d+)?)|(?:(?:\d+\s*\/\s*\d+)|(?:\d+(?:[.,]\d+)?)|[\u00bd\u2153\u2154\u00bc\u00be\u215b\u215c\u215d\u215e])|(?:one|two|three|four|five|six|seven|eight|nine|ten|twelve|a|an))\s+(\S[\s\S]*)$/i;
const BARE_QUANTITY = /^(pinch|pinches|handful|handfuls|dash|dashes|splash|glug|sprig|sprigs|bunch|bunches|knob|dollop)\b/i;

let ingredientLines = 0;
let amountLines = 0;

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
const isNumber = (value) => typeof value === 'number' && isFinite(value);
const isCount = (value) => isNumber(value) && value > 0 && Math.round(value) === value;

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
      if (!filled(line)) {
        fail(label, 'ingredient ' + (index + 1) + ' is empty');
        return;
      }

      ingredientLines++;
      const text = String(line).trim();

      if (AMOUNT_LINE.test(text)) {
        amountLines++;
      } else if (BARE_QUANTITY.test(text)) {
        fail(label, 'ingredient ' + (index + 1) + ' \"' + text + '\" has a quantity word but no number, so it cannot be scaled: write it as \"a pinch of ' + text.replace(BARE_QUANTITY, '').trim() + '\"');
      }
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

/* the twelve curated dishes: the browse grid, the dish page and cook mode all
   read these fields, so a missing photo or an empty soul card is a broken page */
function checkDish(dish, where) {
  if (!dish || typeof dish !== 'object') {
    fail(where, 'is not a dish object');
    return;
  }

  const label = where + (filled(dish.dish) ? ' (' + dish.dish + ')' : '');

  if (!filled(dish.id)) {
    fail(where, 'has no id');
  } else if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(dish.id)) {
    fail(label, 'id "' + dish.id + '" is not a usable address (use lower-case words joined by hyphens)');
  }

  ['dish', 'local', 'translit', 'country', 'region', 'flag', 'blurb', 'difficulty'].forEach((field) => {
    if (!filled(dish[field])) fail(label, 'has no ' + field);
  });

  if (DIETS.indexOf(dish.diet) < 0) {
    fail(label, 'diet must be one of ' + DIETS.join(', ') + ' (found ' + JSON.stringify(dish.diet) + ')');
  }

  if (!Array.isArray(dish.meals) || dish.meals.length === 0) {
    fail(label, 'has no meals');
  } else {
    dish.meals.forEach((meal) => {
      if (MEALS.indexOf(meal) < 0) fail(label, 'meal "' + meal + '" is not one of ' + MEALS.join(', '));
    });
    if (new Set(dish.meals).size !== dish.meals.length) fail(label, 'lists the same meal twice');
    if (dish.meals.indexOf('drinks') >= 0 && DRINKS.indexOf(dish.drink) < 0) {
      fail(label, 'is a drink, so drink must be one of ' + DRINKS.join(', '));
    }
  }

  if (!isCount(dish.minutes)) fail(label, 'minutes must be a whole number above zero');
  if (!isCount(dish.serves)) fail(label, 'serves must be a whole number above zero');

  if (!Array.isArray(dish.tags) || dish.tags.length === 0) {
    fail(label, 'has no tags');
  } else {
    dish.tags.forEach((tag, index) => {
      if (!filled(tag)) fail(label, 'tag ' + (index + 1) + ' is empty');
    });
  }

  if (!dish.taste || typeof dish.taste !== 'object') {
    fail(label, 'has no taste settings');
  } else {
    TASTE_KEYS.forEach((key) => {
      const value = dish.taste[key];
      if (!isNumber(value) || value < 0 || value > 100) {
        fail(label, 'taste.' + key + ' must be a number from 0 to 100');
      }
    });
  }

  if (!filled(dish.hero)) {
    fail(label, 'has no photo');
  } else if (dish.hero.indexOf('assets/img/') !== 0) {
    fail(label, 'photo "' + dish.hero + '" is not under assets/img/');
  } else if (!fs.existsSync(path.join(ROOT, dish.hero))) {
    fail(label, 'photo "' + dish.hero + '" is not in the repository');
  }

  if (!dish.skeleton || typeof dish.skeleton !== 'object') {
    fail(label, 'has no skeleton');
  } else {
    const ingredients = dish.skeleton.ingredients;
    if (!Array.isArray(ingredients) || ingredients.length === 0) {
      fail(label, 'skeleton has no ingredients');
    } else {
      ingredients.forEach((item, index) => {
        if (!item || typeof item !== 'object') {
          fail(label, 'skeleton ingredient ' + (index + 1) + ' is not an object');
          return;
        }
        if (typeof item.q !== 'string') fail(label, 'skeleton ingredient ' + (index + 1) + ' has no amount');
        if (!filled(item.i)) fail(label, 'skeleton ingredient ' + (index + 1) + ' has no item');
      });
    }

    const steps = dish.skeleton.steps;
    if (!Array.isArray(steps) || steps.length === 0) {
      fail(label, 'skeleton has no steps');
    } else {
      steps.forEach((step, index) => {
        if (!step || typeof step !== 'object') {
          fail(label, 'skeleton step ' + (index + 1) + ' is not an object');
          return;
        }
        if (!filled(step.t)) fail(label, 'skeleton step ' + (index + 1) + ' is empty');
        if (step.timer !== undefined && (!isNumber(step.timer) || step.timer <= 0)) {
          fail(label, 'skeleton step ' + (index + 1) + ' has a timer that is not a positive number of seconds');
        }
      });
    }
  }

  if (!Array.isArray(dish.soul) || dish.soul.length === 0) {
    fail(label, 'has no soul cards');
  } else {
    dish.soul.forEach((card, index) => {
      if (!card || typeof card !== 'object') {
        fail(label, 'soul card ' + (index + 1) + ' is not an object');
        return;
      }
      if (!filled(card.title)) fail(label, 'soul card ' + (index + 1) + ' has no title');
      if (!filled(card.why)) fail(label, 'soul card ' + (index + 1) + ' has no why');
    });
  }

  if (!Array.isArray(dish.swaps) || dish.swaps.length === 0) {
    fail(label, 'has no swaps');
  } else {
    dish.swaps.forEach((swap, index) => {
      if (!swap || typeof swap !== 'object') {
        fail(label, 'swap ' + (index + 1) + ' is not an object');
        return;
      }
      ['from', 'to', 'why'].forEach((field) => {
        if (!filled(swap[field])) fail(label, 'swap ' + (index + 1) + ' has no ' + field);
      });
    });
  }
}

function checkDishes(list) {
  if (!Array.isArray(list)) {
    fail('js/data.js', 'window.DISHES is missing or is not an array');
    return 0;
  }

  if (list.length !== DISH_COUNT) {
    fail('js/data.js', 'has ' + list.length + ' dishes, expected ' + DISH_COUNT);
  }

  const ids = new Set();
  list.forEach((dish, index) => {
    const where = 'dish ' + (index + 1);
    checkDish(dish, where);

    if (!dish || !filled(dish.id)) return;
    if (ids.has(dish.id)) fail(where + ' (' + dish.id + ')', 'duplicate dish id "' + dish.id + '"');
    ids.add(dish.id);
  });

  return list.length;
}

const india = loadWindow('js/india.js');
const indiaExtra = loadWindow('js/india-extra.js');
const world = loadWindow('js/world.js');

const dishes = loadWindow('js/data.js');

const dishCount = checkDishes(dishes && dishes.DISHES);
const indiaRecipes = checkIndia(india && india.INDIA_STATES, indiaExtra && indiaExtra.INDIA_EXTRA);
const worldRecipes = checkWorld(world && world.WORLD_COUNTRIES);

if (problems.length) {
  console.error('Cook-ad recipe data is not valid.\n');
  problems.forEach((problem) => console.error('  - ' + problem));
  console.error('\n' + problems.length + ' problem' + (problems.length === 1 ? '' : 's') + ' found.');
  process.exit(1);
}

console.log('Cook-ad recipe data');
console.log('  Dishes ' + dishCount + ' curated dishes, each with a photo, a skeleton, a soul and swaps');
console.log('  India  ' + INDIA_PAGES + ' pages, ' + indiaRecipes + ' recipes (' + INDIA_PER_PAGE + ' a page)');
console.log('  World  ' + WORLD_PAGES + ' pages, ' + worldRecipes + ' recipes (' + WORLD_PER_PAGE + ' a page)');
console.log('  Every page is complete and every recipe has a name, kind, blurb, ingredients and steps.');
console.log('  Amounts  ' + amountLines + ' of ' + ingredientLines + ' ingredient lines carry a number; the rest are salt, water and “to serve” lines.');
