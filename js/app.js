/* Cook-ad — static MVP.
   Browse by meal, dish pages, cook mode, a cuisine builder and the cook-along game.
   Taste, saved cuisines and game bests live in localStorage; there is no backend. */
(function () {
  'use strict';

  var DISHES = window.DISHES || [];
  var INDIA_STATES = window.INDIA_STATES || [];
  var WORLD_COUNTRIES = window.WORLD_COUNTRIES || [];
  var app = document.getElementById('app');

  /* every India page starts with its two curated recipes; the extra eight
     for each page live in india-extra.js and are merged in here */
  if (window.INDIA_EXTRA) {
    INDIA_STATES.forEach(function (entry) {
      var more = window.INDIA_EXTRA[entry.id];
      if (more) entry.dishes = entry.dishes.concat(more);
    });
  }
  var PREFIX = 'cookad.taste.';
  var COOK_KEY = 'cookad.cook.v1';
  var BASE_TITLE = document.title;

  var state = { mode: 'skeleton', step: 0, justCooked: null, meal: 'all', drink: 'all', diet: 'all', servings: {} };
  var timerState = null;
  var keyHandler = null;
  var savedTimer = null;
  var cookSession = readCookSession();

  function byId(id) {
    for (var i = 0; i < DISHES.length; i++) {
      if (DISHES[i].id === id) return DISHES[i];
    }
    return null;
  }

  function fmt(sec) {
    var m = Math.floor(sec / 60);
    var s = sec % 60;
    return m + ':' + (s < 10 ? '0' : '') + s;
  }

  /* ---------- taste storage ---------- */

  function defaultsFor(dish) {
    return { spice: dish.taste.spice, salt: dish.taste.salt, sweet: dish.taste.sweet };
  }

  function readTaste(dish) {
    var taste = defaultsFor(dish);
    try {
      var raw = localStorage.getItem(PREFIX + dish.id);
      if (!raw) return taste;
      var saved = JSON.parse(raw);
      ['spice', 'salt', 'sweet'].forEach(function (key) {
        if (saved && typeof saved[key] === 'number' && saved[key] >= 0 && saved[key] <= 100) {
          taste[key] = saved[key];
        }
      });
    } catch (e) { /* storage blocked: fall back to the recipe default */ }
    return taste;
  }

  function writeTaste(dish, taste) {
    try { localStorage.setItem(PREFIX + dish.id, JSON.stringify(taste)); } catch (e) {}
  }

  function clearTaste(dish) {
    try { localStorage.removeItem(PREFIX + dish.id); } catch (e) {}
  }

  function isTuned(dish) {
    try { return localStorage.getItem(PREFIX + dish.id) !== null; } catch (e) { return false; }
  }

  /* ---------- cooking session storage ---------- */

  function readCookSession() {
    try {
      var data = JSON.parse(localStorage.getItem(COOK_KEY));
      return data && data.dishId ? data : null;
    } catch (e) { return null; }
  }

  function saveCookSession() {
    try {
      if (cookSession) localStorage.setItem(COOK_KEY, JSON.stringify(cookSession));
      else localStorage.removeItem(COOK_KEY);
    } catch (e) {}
  }

  function timerLeft(timer) {
    if (!timer || timer.done) return 0;
    if (timer.endsAt) return Math.max(0, Math.round((timer.endsAt - Date.now()) / 1000));
    return timer.remaining || 0;
  }

  /* running: the alarm will never sound if the page goes away */
  function timerLive(timer) {
    return !!(timer && timer.endsAt && !timer.done && timerLeft(timer) > 0);
  }

  /* any unsaved progress, running or paused */
  function timerPending(timer) {
    return !!(timer && !timer.done && timerLeft(timer) > 0);
  }

  /* the saved timer only belongs to the step it was started on */
  function cookTimerFor(index) {
    if (!cookSession || !cookSession.timer) return null;
    return cookSession.timer.step === index ? cookSession.timer : null;
  }

  function resumeCook(dish) {
    if (!cookSession || cookSession.dishId !== dish.id) {
      cookSession = { dishId: dish.id, step: 0, timer: null };
    }
    var total = dish.skeleton.steps.length;
    state.step = Math.max(0, Math.min(total - 1, cookSession.step || 0));
    saveCookSession();
  }

  function cookLabel(dish) {
    if (!cookSession || cookSession.dishId !== dish.id) return 'Start cook mode &rarr;';
    var timer = cookSession.timer;
    if (timerPending(timer)) return 'Resume cooking &middot; ' + fmt(timerLeft(timer)) + ' left';
    return 'Resume cooking &middot; step ' + Math.min(dish.skeleton.steps.length, (cookSession.step || 0) + 1) +
      ' of ' + dish.skeleton.steps.length;
  }

  function words(kind, value) {
    if (kind === 'spice') {
      if (value < 25) return 'Barely any heat';
      if (value < 50) return 'Mild';
      if (value < 75) return 'Medium heat';
      return 'Serious heat';
    }
    if (kind === 'salt') {
      if (value < 25) return 'Light on salt';
      if (value < 50) return 'Gently seasoned';
      if (value < 75) return 'Well salted';
      return 'Extra salty';
    }
    if (value < 25) return 'Dry and tart';
    if (value < 50) return 'Barely sweet';
    if (value < 75) return 'Balanced sweetness';
    return 'Sweeter';
  }

  /* ---------- top bar ---------- */

  var MENU_PAGES = [
    { id: 'india', label: 'India, state by state', href: '#/india' },
    { id: 'world', label: 'The world, country by country', href: '#/world' },
    { id: 'about', label: 'About', href: '#/about' },
    { id: 'vision', label: 'Vision & mission', href: '#/vision' },
    { id: 'contact', label: 'Contact us', href: '#/contact' },
    { id: 'feedback', label: 'Feedback', href: '#/feedback' }
  ];

  function isMenuPage(active) {
    return MENU_PAGES.some(function (page) { return page.id === active; });
  }

  function topBar(active) {
    return '<header class="topbar">' +
      '<div class="topbar-in">' +
        '<a class="brand" href="#/" aria-label="Cook-ad home">Cook-ad<em>.</em></a>' +
        '<a class="home-tab" href="#/"' + (active === 'home' ? ' aria-current="page"' : '') + '>' +
          '<span class="home-tab-label">Home</span>' +
          '<span class="home-tab-note">' + DISHES.length + ' dishes &middot; taste saved on this device</span>' +
        '</a>' +
        '<nav class="topnav" aria-label="Main">' +
          '<a class="topnav-link" href="#/paint" aria-label="Paint your recipe"' + (active === 'paint' ? ' aria-current="page"' : '') + '>' +
            '<span class="nav-label-full">Paint your recipe</span>' +
            '<span class="nav-label-short" aria-hidden="true">Paint</span>' +
          '</a>' +
          '<div class="menu">' +
            '<button class="menu-btn' + (isMenuPage(active) ? ' is-page' : '') + '" type="button" id="menuBtn" aria-haspopup="true" aria-expanded="false" aria-controls="menuList">' +
              'Menu <span class="caret" aria-hidden="true">&#9662;</span>' +
            '</button>' +
            '<div class="menu-list" id="menuList" role="menu" hidden>' +
              MENU_PAGES.map(function (page) {
                return '<a role="menuitem" href="' + page.href + '"' + (active === page.id ? ' aria-current="page"' : '') + '>' + page.label + '</a>';
              }).join('') +
            '</div>' +
          '</div>' +
        '</nav>' +
      '</div>' +
    '</header>';
  }

  function menuParts() {
    var button = document.getElementById('menuBtn');
    var list = document.getElementById('menuList');
    return button && list ? { button: button, list: list } : null;
  }

  function closeMenu(focusButton) {
    var parts = menuParts();
    if (!parts) return;
    parts.list.hidden = true;
    parts.button.setAttribute('aria-expanded', 'false');
    if (focusButton) parts.button.focus();
  }

  function wireTopBar() {
    var parts = menuParts();
    if (!parts) return;
    var button = parts.button;
    var list = parts.list;
    var items = Array.prototype.slice.call(list.querySelectorAll('[role="menuitem"]'));

    /* index is wrapped, so -1 focuses the last item */
    function openMenu(index) {
      list.hidden = false;
      button.setAttribute('aria-expanded', 'true');
      if (!items.length) return;
      items[(index + items.length) % items.length].focus();
    }

    button.addEventListener('click', function () {
      if (list.hidden) openMenu(0);
      else closeMenu();
    });

    button.addEventListener('keydown', function (event) {
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        openMenu(0);
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        openMenu(-1);
      }
    });

    list.addEventListener('keydown', function (event) {
      var index = items.indexOf(document.activeElement);
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        openMenu(index < 0 ? 0 : index + 1);
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        openMenu(index < 0 ? -1 : index - 1);
      } else if (event.key === 'Home') {
        event.preventDefault();
        openMenu(0);
      } else if (event.key === 'End') {
        event.preventDefault();
        openMenu(items.length - 1);
      } else if (event.key === 'Tab') {
        closeMenu();
      }
    });

    list.addEventListener('click', function (event) {
      if (event.target.closest('a')) closeMenu();
    });
  }

  /* ---------- browse ---------- */

  function cardHTML(dish) {
    return '<a class="card" href="#/dish/' + dish.id + '">' +
        '<div class="card-photo">' +
          '<img src="' + dish.hero + '" alt="' + dish.dish + ', from ' + dish.country + '" loading="lazy" decoding="async">' +
          (isTuned(dish) ? '<span class="tuned">Tuned</span>' : '') +
        '</div>' +
        '<div class="card-body">' +
          '<p class="card-country">' + dish.flag + ' ' + dish.country + '</p>' +
          '<h2 class="card-title">' + dish.dish + '</h2>' +
          '<p class="card-local">' + dish.local + '</p>' +
          '<div class="card-meta">' +
            '<span>' + dish.minutes + ' min</span>' +
            '<span class="sep">/</span><span>' + dish.difficulty + '</span>' +
            '<span class="sep">/</span><span>' + dish.tags[0] + '</span>' +
          '</div>' +
        '</div>' +
      '</a>';
  }

  var MEAL_TABS = [
    { id: 'all', label: 'All' },
    { id: 'breakfast', label: 'Breakfast' },
    { id: 'brunch', label: 'Brunch' },
    { id: 'lunch', label: 'Lunch' },
    { id: 'dinner', label: 'Dinner' },
    { id: 'snacks', label: 'Snacks' },
    { id: 'drinks', label: 'Drinks' },
    { id: 'mine', label: 'Yours' }
  ];

  var DRINK_TABS = [
    { id: 'all', label: 'Everything' },
    { id: 'hot', label: 'Hot' },
    { id: 'cold', label: 'Cold' }
  ];

  function dishesFor(meal, drink) {
    return DISHES.filter(function (dish) {
      if (meal !== 'all' && (dish.meals || []).indexOf(meal) < 0) return false;
      if (meal === 'drinks' && drink !== 'all' && dish.drink !== drink) return false;
      if (state.diet !== 'all' && (dish.diet || 'nonveg') !== state.diet) return false;
      return true;
    });
  }

  function gridHTML(list, emptyText) {
    if (!list.length) {
      return '<p class="grid-empty">' + (emptyText || 'Nothing here yet. <a class="inline-link" href="#/create">Design your own</a> and it shows up in the grid.') + '</p>';
    }
    return list.map(cardHTML).join('');
  }

  function mineCardHTML(item) {
    return '<a class="card card--mine" href="#/mine/' + esc(item.id) + '">' +
        '<div class="card-photo"><span class="tuned">Yours</span>' +
          '<span class="mine-photo-name">' + esc(item.base) + '</span>' +
        '</div>' +
        '<div class="card-body">' +
          '<p class="card-country">' + esc(item.region || 'Your kitchen') + '</p>' +
          '<h2 class="card-title">' + esc(item.name) + '</h2>' +
          '<p class="card-local">' + countLabel(item.ingredients.length, 'ingredient') + ' &middot; ' + countLabel(item.steps.length, 'step') + '</p>' +
          '<div class="card-meta">' +
            '<span>' + esc(item.base) + ' base</span>' +
            '<span class="sep">/</span><span>Made by you</span>' +
          '</div>' +
        '</div>' +
      '</a>';
  }

  function mineGridHTML() {
    var mine = readMine();
    if (!mine.length) {
      return '<p class="grid-empty">Nothing saved yet. <a class="inline-link" href="#/create">Design your own</a> and it lands here.</p>';
    }
    return mine.map(mineCardHTML).join('');
  }

  /* saved cuisines sit at the top of All, and alone under Yours */
  function browseGridHTML() {
    if (state.meal === 'mine') return mineGridHTML();
    var empty = state.diet === 'all' ? null
      : 'No ' + (state.diet === 'veg' ? 'vegetarian' : 'non-vegetarian') +
        ' dishes in this tab. <a class="inline-link" href="#/create">Design your own</a> or change the filter.';
    var cards = gridHTML(dishesFor(state.meal, state.drink), empty);
    if (state.meal !== 'all') return cards;
    return readMine().map(mineCardHTML).join('') + cards;
  }

  var DIET_TABS = [
    { id: 'all', label: 'All' },
    { id: 'veg', label: 'Veg' },
    { id: 'nonveg', label: 'Non-veg' }
  ];

  function dietTabsHTML() {
    return '<div class="diettabs" id="dietTabs" role="group" aria-label="Veg or non-veg">' +
        '<span class="diettabs-label">Show</span>' +
        DIET_TABS.map(function (tab) {
          var on = state.diet === tab.id;
          return '<button class="diettab' + (on ? ' is-on' : '') + '" type="button" data-diet="' + tab.id + '" aria-pressed="' + on + '">' + tab.label + '</button>';
        }).join('') +
      '</div>';
  }

  function mealTabsHTML() {
    return '<div class="mealtabs" role="group" aria-label="Meal">' +
        MEAL_TABS.map(function (tab) {
          var on = state.meal === tab.id;
          return '<button class="mealtab' + (on ? ' is-on' : '') + '" type="button" data-meal="' + tab.id + '" aria-pressed="' + on + '">' + tab.label + '</button>';
        }).join('') +
        '<a class="mealtab mealtab--create" href="#/create">Create your own <span aria-hidden="true">+</span></a>' +
      '</div>' +
      '<div class="drinktabs" id="drinkTabs"' + (state.meal === 'drinks' ? '' : ' hidden') + '>' +
        DRINK_TABS.map(function (tab) {
          var on = state.drink === tab.id;
          return '<button class="drinktab' + (on ? ' is-on' : '') + '" type="button" data-drink="' + tab.id + '" aria-pressed="' + on + '">' + tab.label + '</button>';
        }).join('') +
      '</div>';
  }

  function renderBrowse() {
    var maxSteps = Math.max.apply(null, DISHES.map(function (dish) { return dish.skeleton.steps.length; }));

    app.innerHTML =
      topBar('home') +
      '<div class="site">' +
        '<header class="masthead">' +
          '<div>' +
            '<h1 class="masthead-title">A whole world,<br>one short recipe at a time.</h1>' +
            '<p class="tagline">From breakfast to the last cold drink. Every recipe has a short version and a soul.</p>' +
          '</div>' +
          '<p class="masthead-note">Cook the <strong>Skeleton</strong> for dinner.<br>Read the <strong>Soul</strong> to know why it works.</p>' +
        '</header>' +
        '<div class="sunline">' +
          '<span class="pill pill--tomato"><b>' + DISHES.length + '</b> dishes</span>' +
          '<span class="pill pill--herb"><b>≤ ' + maxSteps + '</b> steps each</span>' +
          '<a class="pill pill--link" href="#/india">India by state &rarr;</a>' +
          '<a class="pill pill--link" href="#/world">World by country &rarr;</a>' +
          '<a class="pill pill--link" href="#/play">Cook-along game &rarr;</a>' +
          '<a class="pill pill--link" href="#/create">Design a cuisine &rarr;</a>' +
        '</div>' +
        mealTabsHTML() +
        dietTabsHTML() +
        '<section class="grid" id="dishGrid" aria-label="Dishes">' + browseGridHTML() + '</section>' +
        '<p class="page-foot">No accounts, no backend. Your taste settings stay in this browser.</p>' +
      '</div>';

    wireTopBar();
    wireBrowse();
  }

  function wireBrowse() {
    var grid = document.getElementById('dishGrid');
    var drinkTabs = document.getElementById('drinkTabs');
    var dietTabs = document.getElementById('dietTabs');

    function repaint() {
      grid.innerHTML = browseGridHTML();
    }

    app.querySelectorAll('[data-diet]').forEach(function (button) {
      button.addEventListener('click', function () {
        state.diet = button.getAttribute('data-diet');
        app.querySelectorAll('[data-diet]').forEach(function (other) {
          var on = other === button;
          other.classList.toggle('is-on', on);
          other.setAttribute('aria-pressed', String(on));
        });
        repaint();
      });
    });

    app.querySelectorAll('[data-meal]').forEach(function (button) {
      button.addEventListener('click', function () {
        state.meal = button.getAttribute('data-meal');
        if (state.meal !== 'drinks') state.drink = 'all';
        app.querySelectorAll('[data-meal]').forEach(function (other) {
          var on = other === button;
          other.classList.toggle('is-on', on);
          other.setAttribute('aria-pressed', String(on));
        });
        drinkTabs.hidden = state.meal !== 'drinks';
        if (dietTabs) dietTabs.hidden = state.meal === 'mine';
        repaint();
      });
    });

    app.querySelectorAll('[data-drink]').forEach(function (button) {
      button.addEventListener('click', function () {
        state.drink = button.getAttribute('data-drink');
        app.querySelectorAll('[data-drink]').forEach(function (other) {
          var on = other === button;
          other.classList.toggle('is-on', on);
          other.setAttribute('aria-pressed', String(on));
        });
        repaint();
      });
    });
  }

  /* ---------- servings ---------- */

  var FRACTIONS_IN = { '½': 0.5, '⅓': 1 / 3, '⅔': 2 / 3, '¼': 0.25, '¾': 0.75, '⅛': 0.125, '⅜': 0.375, '⅝': 0.625, '⅞': 0.875 };
  var FRACTIONS_OUT = [[0, ''], [0.125, '⅛'], [0.25, '¼'], [1 / 3, '⅓'], [0.5, '½'], [2 / 3, '⅔'], [0.75, '¾'], [0.875, '⅞']];
  var SERVE_MIN = 1;
  var SERVE_MAX = 12;

  function servingsFor(dish) {
    return state.servings[dish.id] || dish.serves;
  }

  function formatAmount(value) {
    if (value >= 20) return String(Math.round(value));
    var whole = Math.floor(value + 0.0001);
    var frac = value - whole;
    var best = FRACTIONS_OUT[0];
    FRACTIONS_OUT.forEach(function (pair) {
      if (Math.abs(frac - pair[0]) < Math.abs(frac - best[0])) best = pair;
    });
    if (!best[0]) return String(whole);
    return whole ? whole + ' ' + best[1] : best[1];
  }

  /* “400 g” -> “600 g”; “to taste” is left alone */
  function scaleQty(q, factor) {
    if (factor === 1) return q;
    var m = /^(\d+(?:[.,]\d+)?)?\s*(?:(\d+)\/(\d+)|([½⅓⅔¼¾⅛⅜⅝⅞]))?\s*([\s\S]*)$/.exec(q);
    if (!m || (!m[1] && !m[2] && !m[4])) return q;
    var amount = (m[1] ? parseFloat(m[1].replace(',', '.')) : 0) +
      (m[2] ? Number(m[2]) / Number(m[3]) : 0) +
      (m[4] ? FRACTIONS_IN[m[4]] : 0);
    var rest = m[5] || '';
    var scaled = formatAmount(amount * factor);
    if (scaled === '1') rest = rest.replace(/^cloves\b/, 'clove').replace(/^slices\b/, 'slice');
    return scaled + (rest ? ' ' + rest : '');
  }

  function servingsNote(dish, servings) {
    if (servings === dish.serves) return 'the original batch';
    var factor = Math.round((servings / dish.serves) * 100) / 100;
    return 'scaled \u00d7' + factor;
  }

  function servingsHTML(dish) {
    var n = servingsFor(dish);
    return '<div class="servings" role="group" aria-label="Servings">' +
        '<span class="servings-label">Servings</span>' +
        '<button class="servings-btn" type="button" data-serve="-1" aria-label="One fewer serving"' + (n <= SERVE_MIN ? ' disabled' : '') + '>&minus;</button>' +
        '<output class="servings-value" id="servesValue">' + n + '</output>' +
        '<button class="servings-btn" type="button" data-serve="1" aria-label="One more serving"' + (n >= SERVE_MAX ? ' disabled' : '') + '>+</button>' +
        '<span class="servings-note" id="servesNote">' + servingsNote(dish, n) + '</span>' +
      '</div>';
  }

  function ingredientItemsHTML(dish, servings) {
    var factor = (servings || dish.serves) / dish.serves;
    return dish.skeleton.ingredients.map(function (item) {
      return '<li><span class="q">' + esc(scaleQty(item.q, factor)) + '</span><span>' + esc(item.i) + '</span></li>';
    }).join('');
  }

  function ingredientsHTML(dish, servings) {
    return '<ul class="ingredients" id="ingredientList">' + ingredientItemsHTML(dish, servings) + '</ul>';
  }

  function wireServings(dish) {
    var value = document.getElementById('servesValue');
    if (!value) return;

    function apply() {
      var n = servingsFor(dish);
      value.textContent = n;
      var note = document.getElementById('servesNote');
      if (note) note.textContent = servingsNote(dish, n);
      app.querySelectorAll('[data-serve]').forEach(function (button) {
        button.disabled = button.getAttribute('data-serve') === '-1' ? n <= SERVE_MIN : n >= SERVE_MAX;
      });
      var chip = document.getElementById('servesChip');
      if (chip) chip.textContent = 'Serves ' + n;
      var list = document.getElementById('ingredientList');
      if (list) list.innerHTML = ingredientItemsHTML(dish, n);
      var cookList = document.getElementById('cookIngredientList');
      if (cookList) cookList.innerHTML = ingredientItemsHTML(dish, n);
      var cookServes = document.getElementById('cookServes');
      if (cookServes) cookServes.textContent = n;
    }

    app.querySelectorAll('[data-serve]').forEach(function (button) {
      button.addEventListener('click', function () {
        var next = servingsFor(dish) + Number(button.getAttribute('data-serve'));
        state.servings[dish.id] = Math.max(SERVE_MIN, Math.min(SERVE_MAX, next));
        apply();
      });
    });
  }

  /* ---------- dish detail ---------- */

  function stepsHTML(dish) {
    return '<ol class="steps">' + dish.skeleton.steps.map(function (step) {
      return '<li>' + step.t + (step.timer ? '<span class="t-tag">' + fmt(step.timer) + ' timer</span>' : '') + '</li>';
    }).join('') + '</ol>';
  }

  function skeletonPane(dish) {
    return '<div class="layout">' +
        '<section>' +
          '<div class="pane-head"><h2 class="block-title">Ingredients</h2>' + servingsHTML(dish) + '</div>' +
          ingredientsHTML(dish, servingsFor(dish)) +
        '</section>' +
        '<section>' +
          '<h2 class="block-title">' + dish.skeleton.steps.length + ' steps</h2>' +
          stepsHTML(dish) +
          '<a class="btn btn--primary btn--wide" href="#/cook/' + dish.id + '">' + cookLabel(dish) + '</a>' +
          '<a class="btn btn--ghost btn--wide" href="#/play/' + dish.id + '">Play the cook-along &rarr;</a>' +
        '</section>' +
      '</div>';
  }

  function soulPane(dish) {
    var cards = dish.soul.map(function (item) {
      return '<article class="soul-card"><h3>' + item.title + '</h3><p>' + item.why + '</p></article>';
    }).join('');
    var swaps = dish.swaps.map(function (swap) {
      return '<li><span class="sw"><b>' + swap.from + '</b><span>&rarr;</span>' + swap.to + '</span>' +
        '<span class="why">' + swap.why + '</span></li>';
    }).join('');
    return '<p class="soul-intro">The skeleton gets dinner on the table. These are the decisions that make it taste like it came from somewhere.</p>' +
      '<div class="soul-grid">' + cards + '</div>' +
      '<h2 class="block-title">If you are missing something</h2>' +
      '<ul class="swaps">' + swaps + '</ul>' +
      '<a class="btn btn--primary btn--wide" href="#/cook/' + dish.id + '">Cook it &rarr;</a>';
  }

  function sliderHTML(dish, taste, key, label) {
    return '<label class="slider-row">' +
        '<span class="slider-name">' + label + '</span>' +
        '<input type="range" min="0" max="100" step="5" value="' + taste[key] + '" data-taste="' + key + '" aria-label="' + label + '">' +
        '<output id="out-' + key + '">' + words(key, taste[key]) + '</output>' +
      '</label>';
  }

  function summaryText(taste) {
    return 'You will cook this as <b>' + words('spice', taste.spice).toLowerCase() + '</b>, ' +
      words('salt', taste.salt).toLowerCase() + ', ' + words('sweet', taste.sweet).toLowerCase() + '.';
  }

  function renderDish(id) {
    var dish = byId(id);
    var taste = readTaste(dish);
    var mode = state.mode;
    var flash = state.justCooked === dish.id;
    state.justCooked = null;

    app.innerHTML =
      topBar('home') +
      '<div class="site">' +
        '<nav class="crumbs">' +
          '<a class="back" href="#/">&larr; All dishes</a>' +
          '<span>' + dish.flag + ' ' + dish.country + '</span>' +
        '</nav>' +

        '<figure class="hero"><img src="' + dish.hero + '" alt="' + dish.dish + ', from ' + dish.country + '"></figure>' +

        '<header class="dish-head">' +
          '<p class="eyebrow">' + dish.region + '</p>' +
          '<h1>' + dish.dish + '</h1>' +
          '<p class="local">' + dish.local + ' <span>&middot; ' + dish.translit + '</span></p>' +
          '<p class="blurb">' + dish.blurb + '</p>' +
          '<div class="chips">' +
            '<span class="chip">' + dish.minutes + ' min</span>' +
            '<span class="chip">' + dish.difficulty + '</span>' +
            '<span class="chip" id="servesChip">Serves ' + servingsFor(dish) + '</span>' +
            dish.tags.map(function (tag) { return '<span class="chip">' + tag + '</span>'; }).join('') +
            '<span class="chip chip--good">&#10003; Cook-reviewed</span>' +
          '</div>' +
        '</header>' +

        (flash ? '<div class="flash">Plate\u2019s done. If you would cook it differently next time, nudge the sliders below.</div>' : '') +

        '<div class="modebar">' +
          '<div class="switch" role="group" aria-label="Recipe depth">' +
            '<button type="button" data-mode="skeleton" aria-pressed="' + (mode === 'skeleton') + '">Skeleton</button>' +
            '<button type="button" data-mode="soul" aria-pressed="' + (mode === 'soul') + '">Soul</button>' +
          '</div>' +
          '<p class="mode-hint" id="modeHint">' + (mode === 'skeleton'
            ? 'The short version: minimum ingredients, nothing you cannot find.'
            : 'The extra things that make it this dish \u2014 and what to do if you are missing an ingredient.') + '</p>' +
        '</div>' +

        '<div class="pane" data-pane="skeleton"' + (mode === 'skeleton' ? '' : ' hidden') + '>' + skeletonPane(dish) + '</div>' +
        '<div class="pane" data-pane="soul"' + (mode === 'soul' ? '' : ' hidden') + '>' + soulPane(dish) + '</div>' +

        '<section class="taste" aria-labelledby="tasteTitle">' +
          '<div class="taste-top">' +
            '<h2 id="tasteTitle">Your taste</h2>' +
            '<span class="saved-tag" id="savedTag" role="status">' + (isTuned(dish) ? 'Saved on this device' : 'Not tuned yet') + '</span>' +
          '</div>' +
          '<p class="taste-sub">Set it once. This recipe comes back the way you like it.</p>' +
          sliderHTML(dish, taste, 'spice', 'Heat') +
          sliderHTML(dish, taste, 'salt', 'Salt') +
          sliderHTML(dish, taste, 'sweet', 'Sweet') +
          '<div class="taste-foot">' +
            '<p class="taste-note" id="tasteNote">' + summaryText(taste) + '</p>' +
            '<button class="link" type="button" id="tasteReset">Reset to recipe default</button>' +
          '</div>' +
        '</section>' +
      '</div>';

    wireDish(dish, taste);
    wireServings(dish);
    wireTopBar();
  }

  function wireDish(dish, taste) {
    var modeButtons = app.querySelectorAll('[data-mode]');
    var panes = app.querySelectorAll('[data-pane]');
    var hint = document.getElementById('modeHint');

    modeButtons.forEach(function (button) {
      button.addEventListener('click', function () {
        state.mode = button.getAttribute('data-mode');
        modeButtons.forEach(function (other) {
          other.setAttribute('aria-pressed', String(other === button));
        });
        panes.forEach(function (pane) {
          pane.hidden = pane.getAttribute('data-pane') !== state.mode;
        });
        hint.textContent = state.mode === 'skeleton'
          ? 'The short version: minimum ingredients, nothing you cannot find.'
          : 'The extra things that make it this dish \u2014 and what to do if you are missing an ingredient.';
      });
    });

    var savedTag = document.getElementById('savedTag');
    var note = document.getElementById('tasteNote');

    function paintSummary() {
      note.innerHTML = summaryText(taste);
    }

    function flashSaved() {
      savedTag.textContent = 'Saved \u2713';
      savedTag.classList.add('is-saved');
      clearTimeout(savedTimer);
      savedTimer = setTimeout(function () {
        savedTag.textContent = 'Saved on this device';
        savedTag.classList.remove('is-saved');
      }, 1600);
    }

    app.querySelectorAll('input[data-taste]').forEach(function (input) {
      input.addEventListener('input', function () {
        var key = input.getAttribute('data-taste');
        taste[key] = Number(input.value);
        document.getElementById('out-' + key).textContent = words(key, taste[key]);
        writeTaste(dish, taste);
        paintSummary();
        flashSaved();
      });
    });

    document.getElementById('tasteReset').addEventListener('click', function () {
      var fresh = defaultsFor(dish);
      clearTaste(dish);
      ['spice', 'salt', 'sweet'].forEach(function (key) {
        taste[key] = fresh[key];
        var input = app.querySelector('input[data-taste="' + key + '"]');
        input.value = fresh[key];
        document.getElementById('out-' + key).textContent = words(key, fresh[key]);
      });
      paintSummary();
      savedTag.textContent = 'Reset to the recipe';
      savedTag.classList.remove('is-saved');
    });
  }

  /* ---------- cooking session ---------- */

  function beep() {
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!beep.ctx) beep.ctx = new Ctx();
      var ctx = beep.ctx;
      if (ctx.state === 'suspended') ctx.resume();
      [0, 0.3].forEach(function (offset, index) {
        var osc = ctx.createOscillator();
        var gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = index === 0 ? 880 : 1174;
        var at = ctx.currentTime + offset;
        gain.gain.setValueAtTime(0.0001, at);
        gain.gain.exponentialRampToValueAtTime(0.2, at + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.26);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(at);
        osc.stop(at + 0.28);
      });
    } catch (e) { /* audio blocked is fine, the visual state still changes */ }
  }

  /* the alarm has to reach a cook who walked away: hold the screen awake while
     the timer runs, and raise a notification if this tab ends up hidden. Both
     fail soft; the beep and the visual state still work on their own. */
  var wakeLock = null;
  var wakeWanted = false;
  var wakePending = false;

  function keepAwake(on) {
    if (!navigator.wakeLock) return;
    wakeWanted = on;
    if (on) {
      if (wakeLock || wakePending) return;
      wakePending = true;
      try {
        navigator.wakeLock.request('screen').then(function (lock) {
          wakePending = false;
          /* paused or finished while the request was in flight */
          if (!wakeWanted) { try { lock.release(); } catch (e) {} return; }
          wakeLock = lock;
          lock.addEventListener('release', function () { if (wakeLock === lock) wakeLock = null; });
        }).catch(function () { wakePending = false; /* refused: the timer itself is unaffected */ });
      } catch (e) {
        wakePending = false; /* older browsers throw instead of rejecting */
      }
    } else if (wakeLock) {
      var lock = wakeLock;
      wakeLock = null;
      try { lock.release(); } catch (e) {}
    }
  }

  /* create the audio context on the Start click, so a beep later is not blocked */
  function primeAudio() {
    try {
      var Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!beep.ctx) beep.ctx = new Ctx();
      if (beep.ctx.state === 'suspended') beep.ctx.resume();
    } catch (e) {}
  }

  function timerNotice(text) {
    if (!document.hidden) return;
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    try {
      var note = new Notification('Time\u2019s up', { body: text, tag: 'cookad-timer' });
      note.onclick = function () { window.focus(); note.close(); };
    } catch (e) { /* phones need a service worker; the screen was held awake instead */ }
  }

  function stopTimer() {
    if (timerState && timerState.stop) timerState.stop();
    timerState = null;
    document.title = BASE_TITLE;
  }

  function setupTimer(seconds, saved) {
    var root = document.getElementById('timer');
    if (!root) return;

    var total = seconds;
    var left = saved ? timerLeft(saved) : seconds;
    var done = saved ? !!(saved.done || left <= 0) : false;
    var running = !!(saved && saved.endsAt) && !done;
    var interval = null;
    var endsAt = 0;
    var stepText = (document.getElementById('cookStep') || {}).textContent || 'Timer finished';
    if (stepText.length > 110) stepText = stepText.slice(0, 107) + '\u2026';

    if (done) left = 0;

    var timeEl = document.getElementById('timerTime');
    var fillEl = document.getElementById('timerFill');
    var toggle = document.getElementById('timerToggle');
    var resetBtn = document.getElementById('timerReset');

    function paint() {
      timeEl.textContent = fmt(left);
      fillEl.style.width = ((total - left) / total * 100) + '%';
      root.classList.toggle('done', done);
      /* the tab or window title is the one channel that needs no permission */
      document.title = done
        ? 'Time\u2019s up \u00b7 ' + BASE_TITLE
        : running ? fmt(left) + ' left \u00b7 ' + BASE_TITLE : BASE_TITLE;
    }

    function halt() {
      if (interval) { clearInterval(interval); interval = null; }
      running = false;
      keepAwake(false);
    }

    function finish() {
      left = 0;
      done = true;
      halt();
      toggle.textContent = 'Time\u2019s up';
      beep();
      timerNotice(stepText);
      persist();
    }

    /* read the clock rather than counting ticks: a sleeping tab then wakes up
       with the right time left instead of a timer that ran long */
    function tick() {
      var remaining = Math.ceil((endsAt - Date.now()) / 1000);
      if (remaining <= 0) { finish(); paint(); return; }
      left = remaining;
      paint();
    }

    function persist() {
      if (!cookSession) return;
      if (done) cookSession.timer = { step: state.step, total: total, done: true, remaining: 0 };
      else if (running) cookSession.timer = { step: state.step, total: total, endsAt: Date.now() + left * 1000 };
      else cookSession.timer = { step: state.step, total: total, remaining: left };
      saveCookSession();
    }

    function start() {
      if (interval) return;
      running = true;
      endsAt = Date.now() + left * 1000;
      toggle.textContent = 'Pause';
      resetBtn.hidden = false;
      primeAudio();
      keepAwake(true);
      interval = setInterval(tick, 1000);
      persist();
      paint();
    }

    /* a hidden tab releases the wake lock and may freeze the interval; on return
       resync from endsAt and take the lock back */
    function sync() {
      if (!running || document.hidden) return;
      keepAwake(true);
      tick();
    }
    document.addEventListener('visibilitychange', sync);

    var alertEl = document.getElementById('timerAlert');

    function paintAlert() {
      if (!alertEl) return;
      if (!('Notification' in window)) {
        alertEl.textContent = 'Keep this tab open: the alarm cannot leave the page.';
        return;
      }
      if (Notification.permission === 'granted') {
        alertEl.textContent = 'Alerts on. You will be notified if you switch tabs.';
        return;
      }
      if (Notification.permission === 'denied') {
        alertEl.textContent = 'Notifications are blocked for this site.';
        return;
      }
      alertEl.innerHTML = '<button class="link" type="button" id="timerAlertBtn">Alert me if I switch tabs</button>';
      document.getElementById('timerAlertBtn').addEventListener('click', function () {
        var asked = Notification.requestPermission(paintAlert);
        if (asked && asked.then) asked.then(paintAlert);
      });
    }
    paintAlert();

    toggle.addEventListener('click', function () {
      if (done) {
        left = total;
        done = false;
        paint();
        start();
        return;
      }
      if (running) {
        halt();
        toggle.textContent = 'Resume';
        persist();
        paint();
      } else {
        start();
      }
    });

    resetBtn.addEventListener('click', function () {
      halt();
      done = false;
      left = total;
      toggle.textContent = 'Start timer';
      resetBtn.hidden = true;
      paint();
      persist();
    });

    toggle.textContent = done ? 'Time\u2019s up' : running ? 'Pause' : (left < total ? 'Resume' : 'Start timer');
    resetBtn.hidden = !(done || running || left !== total);
    if (running) start();
    timerState = {
      stop: function () {
        halt();
        document.removeEventListener('visibilitychange', sync);
      }
    };
    paint();
  }

  function timerHTML(step, timer) {
    var left = timer ? timerLeft(timer) : step.timer;
    var done = timer ? !!(timer.done || left <= 0) : false;
    return '<div class="timer' + (done ? ' done' : '') + '" id="timer">' +
        '<div class="timer-read" id="timerTime" role="timer" aria-live="off">' + fmt(done ? 0 : left) + '</div>' +
        '<div class="timer-track"><span id="timerFill"></span></div>' +
        '<div class="timer-btns">' +
          '<button class="btn btn--small btn--primary" type="button" id="timerToggle">Start timer</button>' +
          '<button class="btn btn--small btn--ghost" type="button" id="timerReset" hidden>Reset</button>' +
        '</div>' +
        '<p class="timer-hint" id="timerAlert"></p>' +
      '</div>';
  }

  function renderCook(id) {
    stopTimer();
    var dish = byId(id);
    var steps = dish.skeleton.steps;
    if (!steps || !steps.length) { location.hash = '#/dish/' + id; return; }

    if (state.step < 0) state.step = 0;
    if (state.step > steps.length - 1) state.step = steps.length - 1;

    var index = state.step;
    var step = steps[index];
    var last = index === steps.length - 1;

    if (!cookSession || cookSession.dishId !== dish.id) {
      cookSession = { dishId: dish.id, step: index, timer: null };
      saveCookSession();
    } else if (cookSession.step !== index) {
      /* changing step drops that step's timer, as it always has */
      cookSession.step = index;
      cookSession.timer = null;
      saveCookSession();
    }
    var pct = Math.round(((index + 1) / steps.length) * 100);

    app.innerHTML =
      '<div class="cook" role="dialog" aria-modal="true" aria-label="Cook mode: ' + dish.dish + '">' +
        '<div class="cook-top">' +
          '<button class="icon-btn" type="button" id="cookExit" aria-label="Exit cook mode">&#10005;</button>' +
          '<div class="cook-progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '">' +
            '<span style="width:' + pct + '%"></span>' +
          '</div>' +
          '<div class="cook-count">' + (index + 1) + ' / ' + steps.length + '</div>' +
        '</div>' +

        '<div class="cook-body">' +
          '<p class="cook-kicker">' + dish.dish + ' &middot; ' + dish.region + '</p>' +
          '<h1 class="cook-step" id="cookStep" tabindex="-1">' + step.t + '</h1>' +
          (step.timer ? timerHTML(step, cookTimerFor(index)) : '') +
          '<div class="cook-servings">' + servingsHTML(dish) + '</div>' +
          '<details class="cook-panel"' + (window.innerWidth >= 900 ? ' open' : '') + '>' +
            '<summary>Ingredients &middot; serves <span id="cookServes">' + servingsFor(dish) + '</span></summary>' +
            '<ul class="ingredients ingredients--compact" id="cookIngredientList">' + ingredientItemsHTML(dish, servingsFor(dish)) + '</ul>' +
          '</details>' +
        '</div>' +

        '<div class="cook-actions">' +
          '<button class="btn btn--ghost" type="button" id="prevStep"' + (index === 0 ? ' disabled' : '') + '>Back</button>' +
          (last
            ? '<button class="btn btn--primary" type="button" id="finish">Finish cooking</button>'
            : '<button class="btn btn--primary" type="button" id="nextStep">Next step &rarr;</button>') +
        '</div>' +
      '</div>';

    document.getElementById('cookExit').addEventListener('click', exitCook);
    document.getElementById('prevStep').addEventListener('click', function () {
      if (state.step > 0) { state.step -= 1; renderCook(id); }
    });

    var next = document.getElementById('nextStep');
    if (next) {
      next.addEventListener('click', function () {
        state.step += 1;
        renderCook(id);
      });
    }

    var finish = document.getElementById('finish');
    if (finish) {
      finish.addEventListener('click', function () {
        state.justCooked = dish.id;
        cookSession = null;
        saveCookSession();
        location.hash = '#/dish/' + dish.id;
      });
    }

    wireServings(dish);
    if (step.timer) setupTimer(step.timer, cookTimerFor(index));
    document.getElementById('cookStep').focus();

    keyHandler = function (event) {
      if (event.key === 'Escape') { exitCook(); return; }
      if (event.target && /INPUT|TEXTAREA|BUTTON/.test(event.target.tagName)) return;
      if (event.key === 'ArrowRight' && !last) { event.preventDefault(); state.step += 1; renderCook(id); }
      if (event.key === 'ArrowLeft' && state.step > 0) { event.preventDefault(); state.step -= 1; renderCook(id); }
    };
    document.addEventListener('keydown', keyHandler);
  }

  function exitCook() {
    var match = location.hash.match(/^#\/cook\/(.+)$/);
    if (match) location.hash = '#/dish/' + match[1];
    else location.hash = '#/';
  }

  /* ---------- paint your recipe ---------- */

  var PAINT_COLORS = ['#d94f28', '#f0a93b', '#2f7d4f', '#4a7bb7', '#8c5a9e', '#f2c4ce', '#7a5a3c', '#17140f'];

  function paintToolsHTML() {
    var swatches = PAINT_COLORS.map(function (hex, index) {
      return '<button class="swatch" type="button" data-color="' + hex + '" aria-pressed="' + (index === 0) +
        '" aria-label="' + hex + '" style="--swatch:' + hex + '"></button>';
    }).join('');

    return '<aside class="tools" aria-label="Paint tools">' +
        '<label class="field">' +
          '<span class="tool-label">Recipe name</span>' +
          '<input class="field-input" type="text" id="paintName" value="My plate" maxlength="40">' +
        '</label>' +

        '<div class="tool-group">' +
          '<span class="tool-label">Ink</span>' +
          '<div class="swatches" role="group" aria-label="Ink colour">' + swatches + '</div>' +
        '</div>' +

        '<div class="tool-group">' +
          '<label class="field" for="paintSize">' +
            '<span class="tool-label">Brush size</span>' +
            '<input type="range" id="paintSize" min="6" max="44" step="2" value="16">' +
          '</label>' +
        '</div>' +

        '<div class="tool-group">' +
          '<span class="tool-label">Tool</span>' +
          '<div class="stamps" role="group" aria-label="Tool">' +
            '<button class="stamp" type="button" data-stamp="brush" aria-pressed="true">Brush</button>' +
            '<button class="stamp" type="button" data-stamp="leaf" aria-pressed="false">Herb</button>' +
            '<button class="stamp" type="button" data-stamp="chili" aria-pressed="false">Chili</button>' +
            '<button class="stamp" type="button" data-stamp="egg" aria-pressed="false">Egg</button>' +
            '<button class="stamp" type="button" data-stamp="seeds" aria-pressed="false">Seeds</button>' +
          '</div>' +
        '</div>' +

        '<div class="tool-group tool-group--buttons">' +
          '<button class="btn btn--ghost btn--small" type="button" id="paintUndo">Undo</button>' +
          '<button class="btn btn--ghost btn--small" type="button" id="paintClear">Clear plate</button>' +
        '</div>' +

        '<button class="btn btn--primary btn--wide" type="button" id="paintDownload">Download picture</button>' +
        '<p class="tool-status" id="paintStatus" role="status">Stamps land where you click. The download saves a PNG.</p>' +
      '</aside>';
  }

  function renderPaint() {
    app.innerHTML =
      topBar('paint') +
      '<div class="site">' +
        '<header class="page-head">' +
          '<p class="eyebrow">Studio</p>' +
          '<h1>Paint your recipe</h1>' +
          '<p class="page-lede">Describe tonight\u2019s dinner with a plate instead of a paragraph. Draw with the brush, stamp the herbs, name it and save the picture.</p>' +
        '</header>' +
        '<div class="studio">' +
          '<div class="easel"><canvas id="plate" width="720" height="540" aria-label="Canvas: paint your plate"></canvas></div>' +
          paintToolsHTML() +
        '</div>' +
        '<p class="page-foot">Nothing is uploaded. The picture lives in this tab until you download it.</p>' +
      '</div>';

    wirePaint();
    wireTopBar();
  }

  function wirePaint() {
    var canvas = document.getElementById('plate');
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext('2d');
    var W = canvas.width;
    var H = canvas.height;
    var status = document.getElementById('paintStatus');
    var color = PAINT_COLORS[0];
    var tool = 'brush';
    var size = 16;
    var drawing = false;
    var last = null;
    var undoStack = [];

    function plate() {
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = '#f7f1e4';
      ctx.fillRect(0, 0, W, H);

      ctx.save();
      ctx.shadowColor = 'rgba(23,20,15,.16)';
      ctx.shadowBlur = 26;
      ctx.shadowOffsetY = 10;
      ctx.beginPath();
      ctx.arc(W / 2, H / 2, Math.min(W, H) * 0.42, 0, Math.PI * 2);
      ctx.fillStyle = '#fffdf8';
      ctx.fill();
      ctx.restore();

      ctx.beginPath();
      ctx.arc(W / 2, H / 2, Math.min(W, H) * 0.38, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(23,20,15,.09)';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(W / 2, H / 2, Math.min(W, H) * 0.42, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(217,79,40,.22)';
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    function point(event) {
      var rect = canvas.getBoundingClientRect();
      return {
        x: (event.clientX - rect.left) * (W / rect.width),
        y: (event.clientY - rect.top) * (H / rect.height)
      };
    }

    function snapshot() {
      try {
        undoStack.push(canvas.toDataURL('image/png'));
        if (undoStack.length > 12) undoStack.shift();
      } catch (e) { /* export blocked: undo just will not have a step */ }
    }

    function leaf(x, y, scale) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-0.5);
      ctx.beginPath();
      ctx.ellipse(0, 0, scale * 1.5, scale * 0.75, 0, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-scale * 1.2, 0);
      ctx.lineTo(scale * 1.2, 0);
      ctx.strokeStyle = 'rgba(255,255,255,.5)';
      ctx.lineWidth = Math.max(1, scale * 0.13);
      ctx.stroke();
      ctx.restore();
    }

    function chili(x, y, scale) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(0.35);
      ctx.beginPath();
      ctx.moveTo(-scale * 1.5, 0);
      ctx.quadraticCurveTo(0, scale * 0.95, scale * 1.6, -scale * 0.1);
      ctx.quadraticCurveTo(0, scale * 0.15, -scale * 1.5, 0);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-scale * 1.4, -scale * 0.05);
      ctx.lineTo(-scale * 2, -scale * 0.6);
      ctx.strokeStyle = '#2f7d4f';
      ctx.lineWidth = Math.max(2, scale * 0.22);
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.restore();
    }

    function egg(x, y, scale) {
      ctx.beginPath();
      ctx.ellipse(x, y, scale * 1.55, scale * 1.2, 0.15, 0, Math.PI * 2);
      ctx.fillStyle = '#fffdf6';
      ctx.fill();
      ctx.strokeStyle = 'rgba(23,20,15,.14)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x + scale * 0.1, y, scale * 0.52, 0, Math.PI * 2);
      ctx.fillStyle = '#f0a93b';
      ctx.fill();
    }

    function seeds(x, y, scale) {
      var spots = [[-.6, -.3], [0, -.6], [.55, -.1], [-.3, .45], [.35, .5], [-.8, .15]];
      ctx.fillStyle = color;
      spots.forEach(function (spot, index) {
        ctx.beginPath();
        ctx.ellipse(x + spot[0] * scale, y + spot[1] * scale, scale * 0.13, scale * 0.09, index, 0, Math.PI * 2);
        ctx.fill();
      });
    }

    function stampAt(event) {
      var p = point(event);
      var scale = 12 + size * 0.7;
      if (tool === 'leaf') leaf(p.x, p.y, scale);
      else if (tool === 'chili') chili(p.x, p.y, scale);
      else if (tool === 'egg') egg(p.x, p.y, scale);
      else if (tool === 'seeds') seeds(p.x, p.y, scale);
    }

    function stroke(from, to) {
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.strokeStyle = color;
      ctx.lineWidth = size;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
    }

    canvas.addEventListener('pointerdown', function (event) {
      event.preventDefault();
      /* a pointer can already be gone (pen lift, second finger): never let that abort the stroke */
      try { canvas.setPointerCapture(event.pointerId); } catch (e) {}
      snapshot();
      if (tool === 'brush') {
        drawing = true;
        last = point(event);
        stroke(last, { x: last.x + 0.1, y: last.y + 0.1 });
      } else {
        stampAt(event);
      }
    });

    canvas.addEventListener('pointermove', function (event) {
      if (!drawing) return;
      var now = point(event);
      stroke(last, now);
      last = now;
    });

    function endStroke() { drawing = false; last = null; }
    canvas.addEventListener('pointerup', endStroke);
    canvas.addEventListener('pointercancel', endStroke);
    canvas.addEventListener('pointerleave', endStroke);

    document.querySelectorAll('.swatch').forEach(function (button) {
      button.addEventListener('click', function () {
        color = button.getAttribute('data-color');
        document.querySelectorAll('.swatch').forEach(function (other) {
          other.setAttribute('aria-pressed', String(other === button));
        });
      });
    });

    document.querySelectorAll('.stamp').forEach(function (button) {
      button.addEventListener('click', function () {
        tool = button.getAttribute('data-stamp');
        document.querySelectorAll('.stamp').forEach(function (other) {
          other.setAttribute('aria-pressed', String(other === button));
        });
      });
    });

    document.getElementById('paintSize').addEventListener('input', function () {
      size = Number(this.value);
    });

    document.getElementById('paintUndo').addEventListener('click', function () {
      var previous = undoStack.pop();
      if (!previous) { status.textContent = 'Nothing to undo yet.'; return; }
      var image = new Image();
      image.onload = function () {
        ctx.clearRect(0, 0, W, H);
        ctx.drawImage(image, 0, 0, W, H);
      };
      image.src = previous;
    });

    document.getElementById('paintClear').addEventListener('click', function () {
      snapshot();
      plate();
      status.textContent = 'Fresh plate. Undo brings the old one back.';
    });

    document.getElementById('paintDownload').addEventListener('click', function () {
      var name = (document.getElementById('paintName').value || 'my-plate').trim();
      var safe = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'my-plate';
      try {
        var link = document.createElement('a');
        link.href = canvas.toDataURL('image/png');
        link.download = safe + '.png';
        document.body.appendChild(link);
        link.click();
        link.remove();
        status.textContent = 'Saved ' + safe + '.png to your downloads.';
      } catch (e) {
        status.textContent = 'This browser would not export the picture.';
      }
    });

    plate();
  }

  /* ---------- create your own cuisine ---------- */

  var MINE_KEY = 'cookad.mine.v1';

  var BASE_OPTIONS = ['Rice', 'Noodles', 'Flatbread', 'Pasta', 'Tortilla', 'Grains'];

  var INGREDIENT_POOL = [
    { q: '2 cloves', i: 'garlic' },
    { q: '1', i: 'onion' },
    { q: '1 tbsp', i: 'ginger, grated' },
    { q: '2 tbsp', i: 'soy sauce' },
    { q: '1 tsp', i: 'chili flakes' },
    { q: '1 tsp', i: 'cumin' },
    { q: '400 g', i: 'tomatoes' },
    { q: '1 can', i: 'coconut milk' },
    { q: '2', i: 'eggs' },
    { q: '200 g', i: 'rice' },
    { q: '1', i: 'lime' },
    { q: 'a handful', i: 'coriander' },
    { q: '100 g', i: 'protein of choice' },
    { q: '2 tbsp', i: 'oil' }
  ];

  var PROCESS_POOL = [
    'Toast the whole spices in a dry pan until they smell warm.',
    'Sear the protein hard in a hot pan, then set it aside.',
    'Soften the onion, garlic and ginger without colouring them.',
    'Add the sauce base and cook until it darkens and smells sweet.',
    'Pour in the liquid and simmer until it coats a spoon.',
    'Steam covered on the lowest heat until tender.',
    'Char the top under a hot grill for colour.',
    'Fold the herbs through off the heat.',
    'Finish with lime and a pinch of salt.',
    'Rest for five minutes before serving.'
  ];

  function countLabel(n, word) {
    return n + ' ' + word + (n === 1 ? '' : 's');
  }

  function esc(text) {
    return String(text).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }

  function readMine() {
    try {
      var list = JSON.parse(localStorage.getItem(MINE_KEY));
      return Array.isArray(list) ? list : [];
    } catch (e) { return []; }
  }

  function writeMine(list) {
    try { localStorage.setItem(MINE_KEY, JSON.stringify(list)); } catch (e) {}
  }

  function recipeBodyHTML(data) {
    var ingredients = data.ingredients.length
      ? '<ul class="mycard-list">' + data.ingredients.map(function (item) {
          return '<li><span class="q">' + esc(item.q) + '</span><span>' + esc(item.i) + '</span></li>';
        }).join('') + '</ul>'
      : '<p class="small-note">Nothing picked yet.</p>';
    var steps = data.steps.length
      ? '<ol class="mycard-steps">' + data.steps.map(function (step) { return '<li>' + esc(step) + '</li>'; }).join('') + '</ol>'
      : '<p class="small-note">No processes yet.</p>';

    return '<h4 class="tool-label">Ingredients</h4>' + ingredients +
      '<h4 class="tool-label">Process</h4>' + steps;
  }

  function customCardHTML(data) {
    return '<div class="mycard-top">' +
        '<p class="card-country">' + esc(data.region || 'Your kitchen') + '</p>' +
        '<h3>' + esc(data.name || 'Your dish') + '</h3>' +
        '<p class="mycard-base">' + esc(data.base) + ' base</p>' +
      '</div>' + recipeBodyHTML(data);
  }

  function renderCreate() {
    var mine = readMine();

    app.innerHTML =
      topBar('home') +
      '<div class="site">' +
        '<nav class="crumbs"><a class="back" href="#/">&larr; All dishes</a><span>Your kitchen</span></nav>' +
        '<header class="page-head">' +
          '<p class="eyebrow">Create</p>' +
          '<h1>Design your own cuisine</h1>' +
          '<p class="page-lede">Pick a base, empty the shelf, choose the processes you want to cook with. Cook-ad writes the recipe; it stays on this device.</p>' +
        '</header>' +
        '<div class="builder">' +
          '<form class="builder-form" id="builderForm" novalidate>' +
            '<label class="field"><span class="tool-label">Dish name</span><input class="field-input" id="buildName" type="text" maxlength="40" placeholder="Midnight tomato noodles"></label>' +
            '<label class="field"><span class="tool-label">Cuisine or region <span class="opt">(optional)</span></span><input class="field-input" id="buildRegion" type="text" maxlength="40" placeholder="Andhra home kitchen"></label>' +
            '<div class="tool-group"><span class="tool-label">Base</span><div class="chip-picks" id="basePicks" role="group" aria-label="Base">' +
              BASE_OPTIONS.map(function (base, index) {
                return '<button class="pickbtn' + (index === 0 ? ' is-on' : '') + '" type="button" data-base="' + base + '" aria-pressed="' + (index === 0) + '">' + base + '</button>';
              }).join('') +
            '</div></div>' +
            '<div class="tool-group"><span class="tool-label">Ingredients</span><div class="pick-list">' +
              INGREDIENT_POOL.map(function (item, index) {
                return '<label class="pick"><input type="checkbox" data-ing="' + index + '"><span>' + item.q + ' ' + item.i + '</span></label>';
              }).join('') +
            '</div></div>' +
            '<div class="tool-group"><span class="tool-label">Process</span><div class="pick-list">' +
              PROCESS_POOL.map(function (step, index) {
                return '<label class="pick"><input type="checkbox" data-step-pick="' + index + '"><span>' + step + '</span></label>';
              }).join('') +
            '</div></div>' +
            '<div class="builder-actions">' +
              '<button class="btn btn--primary" type="submit">Save this cuisine</button>' +
              '<p class="tool-status" id="buildStatus" role="status">Saved in this browser, not uploaded.</p>' +
            '</div>' +
          '</form>' +
          '<aside class="builder-preview"><span class="tool-label">Preview</span><article class="mycard" id="buildPreview"></article></aside>' +
        '</div>' +
        '<section class="mine"><h2 class="block-title">Your cuisines</h2><div id="mineList"></div></section>' +
        '<p class="page-foot">Everything here is yours: it never leaves this browser.</p>' +
      '</div>';

    wireTopBar();
    wireCreate(mine);
  }

  function wireCreate(mine) {
    var form = document.getElementById('builderForm');
    var nameInput = document.getElementById('buildName');
    var regionInput = document.getElementById('buildRegion');
    var status = document.getElementById('buildStatus');
    var preview = document.getElementById('buildPreview');
    var list = document.getElementById('mineList');
    var base = BASE_OPTIONS[0];

    function draft() {
      return {
        name: nameInput.value.trim(),
        region: regionInput.value.trim(),
        base: base,
        ingredients: Array.prototype.slice.call(form.querySelectorAll('[data-ing]:checked')).map(function (box) {
          return INGREDIENT_POOL[Number(box.getAttribute('data-ing'))];
        }),
        steps: Array.prototype.slice.call(form.querySelectorAll('[data-step-pick]:checked')).map(function (box) {
          return PROCESS_POOL[Number(box.getAttribute('data-step-pick'))];
        })
      };
    }

    function refresh() { preview.innerHTML = customCardHTML(draft()); }

    function paintBases(active) {
      form.querySelectorAll('[data-base]').forEach(function (button) {
        var on = button.getAttribute('data-base') === active;
        button.classList.toggle('is-on', on);
        button.setAttribute('aria-pressed', String(on));
      });
    }

    function paintMine() {
      list.innerHTML = mine.length
        ? '<div class="mine-list">' + mine.map(function (item) {
            return '<article class="mine-item">' +
                '<div><h3><a class="mine-link" href="#/mine/' + esc(item.id) + '">' + esc(item.name) + '</a></h3>' +
                '<p class="small-note">' + esc(item.region || 'Your kitchen') + ' &middot; ' +
                  countLabel(item.ingredients.length, 'ingredient') + ' &middot; ' + countLabel(item.steps.length, 'step') + '</p></div>' +
                '<button class="link" type="button" data-remove="' + item.id + '">Delete</button>' +
              '</article>';
          }).join('') + '</div>'
        : '<p class="small-note">Nothing saved yet. Build one above and it will sit here.</p>';

      list.querySelectorAll('[data-remove]').forEach(function (button) {
        button.addEventListener('click', function () {
          var id = button.getAttribute('data-remove');
          mine = mine.filter(function (item) { return String(item.id) !== id; });
          writeMine(mine);
          paintMine();
        });
      });
    }

    form.addEventListener('input', refresh);

    form.querySelectorAll('[data-base]').forEach(function (button) {
      button.addEventListener('click', function () {
        base = button.getAttribute('data-base');
        paintBases(base);
        refresh();
      });
    });

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var data = draft();
      if (!data.name) { status.textContent = 'Give it a name first.'; nameInput.focus(); return; }
      if (!data.ingredients.length) { status.textContent = 'Pick at least one ingredient.'; return; }
      if (!data.steps.length) { status.textContent = 'Choose at least one process.'; return; }

      data.id = Date.now() + '-' + Math.random().toString(36).slice(2, 7);
      mine.unshift(data);
      writeMine(mine);
      paintMine();

      form.reset();
      base = BASE_OPTIONS[0];
      paintBases(base);
      status.textContent = 'Saved. ' + data.name + ' is in your kitchen.';
      refresh();
    });

    paintMine();
    refresh();
  }

  /* ---------- cook-along game ---------- */

  var GAME_COLORS = ['#d94f28', '#f0a93b', '#2f7d4f', '#4a7bb7', '#8c5a9e', '#7a5a3c'];

  function shuffle(list) {
    var copy = list.slice();
    for (var i = copy.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var swap = copy[i];
      copy[i] = copy[j];
      copy[j] = swap;
    }
    return copy;
  }

  function bestScore(id) {
    try { return Number(localStorage.getItem('cookad.best.' + id)) || 0; } catch (e) { return 0; }
  }

  function saveBest(id, score) {
    try {
      if (score > bestScore(id)) localStorage.setItem('cookad.best.' + id, String(score));
    } catch (e) {}
  }

  function renderPlayPick() {
    app.innerHTML =
      topBar('home') +
      '<div class="site">' +
        '<header class="page-head">' +
          '<p class="eyebrow">Game</p>' +
          '<h1>Cook-along</h1>' +
          '<p class="page-lede">Three rounds: shop the ingredients, put the process in order, then plate it. You get a score out of 100 and a reason to cook the real thing.</p>' +
        '</header>' +
        '<div class="pickgrid">' + DISHES.map(function (dish) {
          var best = bestScore(dish.id);
          return '<a class="pickcard" href="#/play/' + dish.id + '">' +
              '<img src="' + dish.hero + '" alt="" loading="lazy" decoding="async">' +
              '<span class="pickcard-body"><b>' + esc(dish.dish) + '</b>' +
                '<small>' + dish.flag + ' ' + dish.country + (best ? ' &middot; best ' + best : '') + '</small></span>' +
            '</a>';
        }).join('') + '</div>' +
        '<p class="page-foot">Scores stay on this device. No accounts, no leaderboard.</p>' +
      '</div>';

    wireTopBar();
  }

  function renderGame(id) {
    var dish = byId(id);
    app.innerHTML =
      topBar('home') +
      '<div class="site">' +
        '<nav class="crumbs"><a class="back" href="#/play">&larr; All games</a><span>' + dish.flag + ' ' + dish.country + '</span></nav>' +
        '<header class="game-head">' +
          '<p class="eyebrow">Cook-along</p>' +
          '<h1>' + esc(dish.dish) + '</h1>' +
          '<div class="game-hud"><span id="gameRound">Round 1 of 3 &middot; Shop</span><span id="gamePts">0 pts</span></div>' +
        '</header>' +
        '<div id="gameStage" class="game-stage"></div>' +
        '<div class="game-foot"><button class="link" type="button" id="gameRestart">Start over</button>' +
          '<a class="link" href="#/dish/' + dish.id + '">Read the real recipe</a></div>' +
      '</div>';

    wireTopBar();
    wireGame(dish);
  }

  function wireGame(dish) {
    var stage = document.getElementById('gameStage');
    var roundLabel = document.getElementById('gameRound');
    var ptsLabel = document.getElementById('gamePts');
    var score = 0;
    var basket = [];
    var sequence = [];
    var plated = [];
    var chosen = null;

    var correctNames = dish.skeleton.ingredients.map(function (item) { return item.i; });
    var needed = correctNames.length;

    function initials(name) {
      return name.replace(/[^a-z ]/gi, '').split(' ').slice(0, 2).map(function (word) {
        return word.charAt(0);
      }).join('').toUpperCase();
    }

    function shopPool() {
      var others = [];
      DISHES.forEach(function (other) {
        if (other.id === dish.id) return;
        other.skeleton.ingredients.forEach(function (item) {
          if (correctNames.indexOf(item.i) < 0 && others.indexOf(item.i) < 0) others.push(item.i);
        });
      });
      return shuffle(correctNames.concat(shuffle(others).slice(0, 4)));
    }

    function reset() {
      score = 0;
      basket = [];
      sequence = [];
      plated = [];
      chosen = null;
      ptsLabel.textContent = '0 pts';
      renderShop();
    }

    function renderShop() {
      roundLabel.textContent = 'Round 1 of 3 · Shop';
      stage.innerHTML =
        '<p class="game-brief">This dish needs <b>' + needed + '</b> things. Pick all of them \u2014 one right answer out of ' + needed + ' is not a shop.</p>' +
        '<div class="game-chips">' + shopPool().map(function (name) {
          return '<button class="game-chip" type="button" data-name="' + esc(name) + '" aria-pressed="false">' + esc(name) + '</button>';
        }).join('') + '</div>' +
        '<div class="game-actions"><span class="game-count" id="shopCount">0 / ' + needed + ' in the basket</span>' +
          '<button class="btn btn--primary" type="button" id="shopNext" disabled>Cook it &rarr;</button></div>';

      stage.querySelectorAll('[data-name]').forEach(function (button) {
        button.addEventListener('click', function () {
          var name = button.getAttribute('data-name');
          var at = basket.indexOf(name);
          if (at >= 0) basket.splice(at, 1);
          else basket.push(name);
          var on = at < 0;
          button.classList.toggle('is-picked', on);
          button.setAttribute('aria-pressed', String(on));
          document.getElementById('shopCount').textContent = basket.length + ' / ' + needed + ' in the basket';
          document.getElementById('shopNext').disabled = basket.length === 0;
        });
      });

      document.getElementById('shopNext').addEventListener('click', function () {
        var right = basket.filter(function (name) { return correctNames.indexOf(name) >= 0; }).length;
        /* recall: how much of the dish was bought. precision: how much of the basket was right. */
        var recall = right / needed;
        var precision = right / Math.max(1, basket.length);
        score += Math.round(34 * recall * precision);
        ptsLabel.textContent = score + ' pts';
        renderSteps();
      });
    }

    function renderSteps() {
      roundLabel.textContent = 'Round 2 of 3 · Cook';
      var steps = dish.skeleton.steps;
      sequence = [];
      var shuffled = shuffle(steps.map(function (step, index) { return { step: step, at: index }; }));

      stage.innerHTML =
        '<p class="game-brief">Tap the steps in the order you would cook them. ' + steps.length + ' taps, then check.</p>' +
        '<div class="game-steps">' + shuffled.map(function (item) {
          return '<button class="game-step" type="button" data-at="' + item.at + '" aria-pressed="false">' +
              '<span class="game-step-pos" aria-hidden="true"></span>' + esc(item.step.t) + '</button>';
        }).join('') + '</div>' +
        '<div class="game-actions"><button class="link" type="button" id="stepUndo">Undo last</button>' +
          '<button class="btn btn--primary" type="button" id="stepCheck" disabled>Check the order</button></div>';

      var check = document.getElementById('stepCheck');

      function paint() {
        check.disabled = sequence.length !== steps.length;
      }

      stage.querySelectorAll('.game-step').forEach(function (button) {
        button.addEventListener('click', function () {
          if (button.classList.contains('is-used')) return;
          sequence.push(Number(button.getAttribute('data-at')));
          button.classList.add('is-used');
          button.setAttribute('aria-pressed', 'true');
          button.querySelector('.game-step-pos').textContent = sequence.length;
          paint();
        });
      });

      document.getElementById('stepUndo').addEventListener('click', function () {
        if (!sequence.length) return;
        var last = sequence.pop();
        stage.querySelectorAll('.game-step').forEach(function (button) {
          if (Number(button.getAttribute('data-at')) === last) {
            button.classList.remove('is-used');
            button.setAttribute('aria-pressed', 'false');
            button.querySelector('.game-step-pos').textContent = '';
          }
        });
        paint();
      });

      check.addEventListener('click', function () {
        var right = sequence.filter(function (at, index) { return at === index; }).length;
        score += Math.round(33 * (right / steps.length));
        ptsLabel.textContent = score + ' pts';
        renderPlate();
      });

      paint();
    }

    function renderPlate() {
      roundLabel.textContent = 'Round 3 of 3 · Plate';
      var toppings = correctNames.slice(0, 6);
      chosen = toppings[0];
      plated = [];

      stage.innerHTML =
        '<p class="game-brief">Choose an ingredient, then tap the plate. Four pieces make a plate.</p>' +
        '<div class="plate-wrap"><canvas id="plateGame" width="560" height="400" aria-label="Plate to arrange"></canvas></div>' +
        '<div class="plate-picks" id="platePicks">' + toppings.map(function (name, index) {
          return '<button class="pickbtn' + (index === 0 ? ' is-on' : '') + '" type="button" data-topping="' + esc(name) + '" aria-pressed="' + (index === 0) + '">' + esc(name) + '</button>';
        }).join('') + '</div>' +
        '<div class="game-actions"><span class="game-count" id="plateCount">0 / 4 plated</span>' +
          '<button class="btn btn--primary" type="button" id="plateServe" disabled>Serve it</button></div>';

      var canvas = document.getElementById('plateGame');
      var ctx = canvas.getContext('2d');
      var W = canvas.width;
      var H = canvas.height;

      function draw() {
        ctx.clearRect(0, 0, W, H);
        ctx.fillStyle = '#f7f1e4';
        ctx.fillRect(0, 0, W, H);
        ctx.beginPath();
        ctx.arc(W / 2, H / 2, 150, 0, Math.PI * 2);
        ctx.fillStyle = '#fffdf8';
        ctx.fill();
        ctx.lineWidth = 6;
        ctx.strokeStyle = 'rgba(217,79,40,.22)';
        ctx.stroke();
        plated.forEach(function (dot) {
          ctx.beginPath();
          ctx.arc(dot.x, dot.y, 16, 0, Math.PI * 2);
          ctx.fillStyle = dot.color;
          ctx.fill();
          ctx.fillStyle = '#fff';
          ctx.font = '600 11px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(dot.label, dot.x, dot.y);
        });
      }

      function paint() {
        document.getElementById('plateCount').textContent = plated.length + ' / 4 plated';
        document.getElementById('plateServe').disabled = !plated.length;
      }

      stage.querySelectorAll('[data-topping]').forEach(function (button) {
        button.addEventListener('click', function () {
          chosen = button.getAttribute('data-topping');
          stage.querySelectorAll('[data-topping]').forEach(function (other) {
            var on = other === button;
            other.classList.toggle('is-on', on);
            other.setAttribute('aria-pressed', String(on));
          });
        });
      });

      canvas.addEventListener('pointerdown', function (event) {
        if (!chosen || plated.length >= 4) return;
        var rect = canvas.getBoundingClientRect();
        plated.push({
          x: (event.clientX - rect.left) * (W / rect.width),
          y: (event.clientY - rect.top) * (H / rect.height),
          color: GAME_COLORS[plated.length % GAME_COLORS.length],
          label: initials(chosen)
        });
        draw();
        paint();
      });

      document.getElementById('plateServe').addEventListener('click', function () {
        score += Math.round(33 * (Math.min(plated.length, 4) / 4));
        saveBest(dish.id, score);
        renderResult();
      });

      draw();
      paint();
    }

    function renderResult() {
      var best = bestScore(dish.id);
      var stars = score >= 80 ? 3 : score >= 55 ? 2 : 1;
      var note = stars === 3
        ? 'That would leave the kitchen. The real recipe is shorter than you think.'
        : stars === 2
          ? 'Good plate. Read the soul and the gaps close fast.'
          : 'The dish survived. Try again with fewer wrong ingredients.';

      roundLabel.textContent = 'Done';
      ptsLabel.textContent = score + ' pts';
      stage.innerHTML =
        '<div class="result">' +
          '<p class="result-kicker">Your score</p>' +
          '<p class="result-score">' + score + '<span>/100</span></p>' +
          '<p class="result-stars" aria-label="' + stars + ' out of 3"><b>' + '\u2605'.repeat(stars) + '</b>' +
            '<span>' + '\u2605'.repeat(3 - stars) + '</span></p>' +
          '<p class="result-note">' + note + '</p>' +
          '<div class="result-actions">' +
            '<a class="btn btn--primary" href="#/cook/' + dish.id + '">Cook the real thing</a>' +
            '<button class="btn btn--ghost" type="button" id="resultAgain">Play again</button>' +
            '<a class="btn btn--ghost" href="#/play">All games</a>' +
          '</div>' +
          '<p class="small-note">Best on this device: ' + best + ' / 100</p>' +
        '</div>';

      document.getElementById('resultAgain').addEventListener('click', reset);
    }

    document.getElementById('gameRestart').addEventListener('click', reset);
    renderShop();
  }

  function renderMineItem(id) {
    var item = readMine().filter(function (cuisine) { return String(cuisine.id) === String(id); })[0];
    if (!item) { renderCreate(); return; }

    app.innerHTML =
      topBar('home') +
      '<div class="site">' +
        '<nav class="crumbs"><a class="back" href="#/mine">&larr; Your kitchen</a></nav>' +
        '<header class="page-head">' +
          '<p class="eyebrow">Your kitchen</p>' +
          '<h1>' + esc(item.name) + '</h1>' +
          '<p class="page-lede">' + esc(item.region || 'Your kitchen') + ' &middot; ' + esc(item.base) + ' base &middot; ' +
            countLabel(item.ingredients.length, 'ingredient') + ', ' + countLabel(item.steps.length, 'step') + '. Saved in this browser.</p>' +
        '</header>' +
        '<article class="mycard mycard--recipe">' + recipeBodyHTML(item) + '</article>' +
        '<p class="page-foot"><a class="inline-link" href="#/create">Design another cuisine</a> &middot; ' +
          '<a class="inline-link" href="#/mine">See all yours</a></p>' +
      '</div>';

    wireTopBar();
  }

  /* ---------- the books: India by state, the world by country ---------- */

  var BOOKS = {
    india: {
      key: 'india',
      items: INDIA_STATES,
      groups: ['North', 'West', 'Central', 'East', 'Northeast', 'South', 'Islands'],
      title: function (item) { return item.state; },
      group: function (item) { return item.region + ' India'; },
      note: function (item) { return esc(item.note) + (item.capital ? ' \u00b7 ' + esc(item.capital) : ''); },
      flag: null,
      eyebrow: 'The India book',
      heading: 'Ten recipes from every state',
      lede: 'One page for each state and union territory, and ten recipes on it in short home-kitchen form: ' +
        'the signature dish, the snack, the sweet, the bread. Turn the pages with the arrows at the foot of each ' +
        'one, with the page number, or with the left and right keys.',
      crumbLabel: 'India \u00b7 ' + INDIA_STATES.length + ' pages',
      back: { href: '#/', label: 'All dishes' },
      foot: 'Ten recipes a page, chosen for what each place is known for \u2014 a shelf, not an encyclopedia.'
    },
    world: {
      key: 'world',
      items: WORLD_COUNTRIES,
      groups: ['Asia', 'Europe', 'Africa', 'Americas'],
      title: function (item) { return item.country; },
      group: function (item) { return item.region; },
      note: function (item) { return esc(item.note); },
      flag: function (item) { return item.flag; },
      eyebrow: 'The world book',
      heading: 'Ten dishes from every country',
      lede: 'The same book, one country at a time: ten recipes a page, from the weeknight dish to the sweet. ' +
        'Turn the pages with the arrows at the foot of each one, or with the left and right keys.',
      crumbLabel: 'The world \u00b7 ' + WORLD_COUNTRIES.length + ' pages',
      back: { href: '#/', label: 'All dishes' },
      foot: 'Ten dishes a country, drawn from the home kitchen rather than the restaurant menu.'
    }
  };

  function bookIndexOf(book, id) {
    for (var i = 0; i < book.items.length; i++) {
      if (book.items[i].id === id) return i;
    }
    return -1;
  }

  function recipePageHTML(item) {
    return '<section class="recipe">' +
        '<div class="recipe-top"><h2>' + esc(item.name) + '</h2>' +
          '<span class="recipe-kind">' + esc(item.kind) + '</span></div>' +
        (item.local ? '<p class="recipe-local">' + esc(item.local) + '</p>' : '') +
        '<p class="recipe-blurb">' + esc(item.blurb) + '</p>' +
        '<h3 class="tool-label">Ingredients</h3>' +
        '<ul class="recipe-ing">' + item.ingredients.map(function (line) {
          return '<li>' + esc(line) + '</li>';
        }).join('') + '</ul>' +
        '<h3 class="tool-label">Method</h3>' +
        '<ol class="recipe-steps">' + item.steps.map(function (line) {
          return '<li>' + esc(line) + '</li>';
        }).join('') + '</ol>' +
      '</section>';
  }

  function renderBookContents(book) {
    book.page = null;
    var groups = book.groups.map(function (region) {
      return {
        region: region,
        items: book.items.filter(function (item) { return item.region === region; })
      };
    }).filter(function (group) { return group.items.length; });

    app.innerHTML =
      topBar(book.key) +
      '<div class="site">' +
        '<nav class="crumbs"><a class="back" href="' + book.back.href + '">&larr; ' + book.back.label + '</a>' +
          '<span>' + esc(book.crumbLabel) + '</span></nav>' +
        '<header class="page-head">' +
          '<p class="eyebrow">' + book.eyebrow + '</p>' +
          '<h1>' + book.heading + '</h1>' +
          '<p class="page-lede">' + book.lede + '</p>' +
        '</header>' +
        '<div class="contents">' + groups.map(function (group) {
          return '<section class="contents-group">' +
              '<h2 class="block-title">' + group.region + '</h2>' +
              '<ol class="contents-list">' + group.items.map(function (item) {
                return '<li><a href="#/' + book.key + '/' + item.id + '">' +
                    '<span class="contents-page">' + (bookIndexOf(book, item.id) + 1) + '</span>' +
                    '<span class="contents-name">' + (book.flag ? book.flag(item) + ' ' : '') + esc(book.title(item)) + '</span>' +
                    '<span class="contents-dots" aria-hidden="true"></span>' +
                    '<span class="contents-sub">' + item.dishes.length + ' recipes</span>' +
                  '</a></li>';
              }).join('') + '</ol>' +
            '</section>';
        }).join('') + '</div>' +
        '<p class="page-foot">' + book.foot + '</p>' +
      '</div>';

    wireTopBar();
  }

  function renderBookPage(book, id) {
    var index = bookIndexOf(book, id);
    if (index < 0) { location.hash = '#/' + book.key; return; }

    var item = book.items[index];
    var prev = book.items[index - 1];
    var next = book.items[index + 1];
    var dir = book.page !== null && index < book.page ? 'back' : 'forward';
    var base = '#/' + book.key;
    book.page = index;

    app.innerHTML =
      topBar(book.key) +
      '<div class="site">' +
        '<nav class="crumbs"><a class="back" href="' + base + '">&larr; Contents</a><span>' + esc(book.group(item)) + '</span></nav>' +
        '<article class="book-page' + (dir === 'back' ? ' is-back' : '') + '">' +
          '<header class="book-head">' +
            '<p class="eyebrow">Page ' + (index + 1) + ' of ' + book.items.length + ' &middot; ' + esc(book.group(item)) + '</p>' +
            '<h1>' + (book.flag ? book.flag(item) + ' ' : '') + esc(book.title(item)) + '</h1>' +
            '<p class="book-note">' + book.note(item) + '</p>' +
          '</header>' +
          item.dishes.map(recipePageHTML).join('') +
          '<nav class="book-nav" aria-label="Turn the page">' +
            (prev
              ? '<a class="page-turn" href="' + base + '/' + prev.id + '"><small>Previous page</small><span>&larr; ' + esc(book.title(prev)) + '</span></a>'
              : '<span class="page-turn is-empty" aria-hidden="true"></span>') +
            '<a class="page-num" href="' + base + '">' + (index + 1) + ' / ' + book.items.length + '</a>' +
            (next
              ? '<a class="page-turn page-turn--next" href="' + base + '/' + next.id + '"><small>Next page</small><span>' + esc(book.title(next)) + ' &rarr;</span></a>'
              : '<span class="page-turn is-empty" aria-hidden="true"></span>') +
          '</nav>' +
        '</article>' +
      '</div>';

    wireTopBar();

    keyHandler = function (event) {
      if (event.target && /INPUT|TEXTAREA|SELECT/.test(event.target.tagName)) return;
      if (event.key === 'ArrowRight' && next) { event.preventDefault(); location.hash = base + '/' + next.id; }
      if (event.key === 'ArrowLeft' && prev) { event.preventDefault(); location.hash = base + '/' + prev.id; }
    };
    document.addEventListener('keydown', keyHandler);
  }
  /* ---------- about / vision / contact / feedback ---------- */

  function pageShell(active, eyebrow, title, lede, body) {
    return topBar(active) +
      '<div class="site">' +
        '<header class="page-head">' +
          '<p class="eyebrow">' + eyebrow + '</p>' +
          '<h1>' + title + '</h1>' +
          '<p class="page-lede">' + lede + '</p>' +
        '</header>' +
        body +
        '<p class="page-foot"><a class="back" href="#/">&larr; Back to the dishes</a></p>' +
      '</div>';
  }

  function renderAbout() {
    app.innerHTML = pageShell('about', 'About', 'A cookbook that tells you why',
      'Most recipe pages hand you a long list and call it dinner. Cook-ad splits every dish in two so you can choose how deep to go.',
      '<section class="info">' +
        '<h2>The skeleton</h2>' +
        '<p>The short version. The fewest ingredients and the fewest steps that still put the right dish on the table on a Tuesday. No garnish you will throw away, no ingredient you have to hunt for.</p>' +
        '<h2>The soul</h2>' +
        '<p>Everything that makes the dish taste like the place it came from: the order, the heat, the thing you do that looks optional and is not. Plus what to substitute when something is missing.</p>' +
        '<h2>Eight kitchens to start</h2>' +
        '<p>China, Thailand, Tunisia, India, Mexico, Italy, South Korea and Nigeria. Dishes are labelled by region rather than called &ldquo;authentic&rdquo; &mdash; there is no single true version of a dish, only the one a cook learned.</p>' +
      '</section>');

    wireTopBar();
  }

  function renderVision() {
    app.innerHTML = pageShell('vision', 'Vision &amp; mission', 'Cook without the recipe open',
      'The point of a recipe is to make itself unnecessary. We are building towards cooks who can look at what is in the fridge and know what to do.',
      '<section class="info info--split">' +
        '<article class="info-card">' +
          '<h2>Vision</h2>' +
          '<p>A world where home cooks improvise with confidence &mdash; where a dish from another country is a normal weeknight thing, not a project.</p>' +
        '</article>' +
        '<article class="info-card">' +
          '<h2>Mission</h2>' +
          '<p>Put a short, honest version of every great dish within reach, and explain the decisions that matter &mdash; so the recipe teaches you something you keep after you close it.</p>' +
        '</article>' +
        '<article class="info-card">' +
          '<h2>How we hold ourselves to it</h2>' +
          '<p>Regional names over the word &ldquo;authentic&rdquo;. Taste preferences are your palate, never an allergy filter. Allergens are hard exclusions, not suggestions.</p>' +
        '</article>' +
      '</section>');

    wireTopBar();
  }

  function renderContact() {
    app.innerHTML = pageShell('contact', 'Contact us', 'Say hello',
      'Questions about a recipe, a correction, or a dish you think belongs here &mdash; we read all of it.',
      '<section class="info">' +
        '<h2>Email</h2>' +
        '<p><a class="inline-link" href="mailto:hello@cook-ad.app">hello@cook-ad.app</a></p>' +
        '<p class="small-note">Demo build: swap this address for your real inbox before launch.</p>' +
        '<h2>Recipe corrections</h2>' +
        '<p>Tell us the dish and the step that is wrong. Quantities, temperatures and timings are the useful details &mdash; &ldquo;it did not work&rdquo; is harder to fix.</p>' +
        '<h2>Everything else</h2>' +
        '<p>The <a class="inline-link" href="#/feedback">feedback page</a> is the quickest route for product notes.</p>' +
      '</section>');

    wireTopBar();
  }

  function renderFeedback() {
    app.innerHTML = pageShell('feedback', 'Feedback', 'What should change?',
      'Tell us what worked, what confused you, or which dish you want next. Honest is more useful than kind.',
      '<form class="feedback" id="feedbackForm" novalidate>' +
        '<label class="field">' +
          '<span class="tool-label">Your name <span class="opt">(optional)</span></span>' +
          '<input class="field-input" type="text" id="fbName" maxlength="60" autocomplete="name">' +
        '</label>' +
        '<label class="field">' +
          '<span class="tool-label">Your feedback</span>' +
          '<textarea class="field-input" id="fbNote" rows="6" maxlength="1200" required></textarea>' +
        '</label>' +
        '<div class="feedback-foot">' +
          '<button class="btn btn--primary" type="submit">Send feedback</button>' +
          '<p class="tool-status" id="fbStatus" role="status">This MVP has no server, so the note opens in your email app.</p>' +
        '</div>' +
      '</form>');

    wireTopBar();

    var form = document.getElementById('feedbackForm');
    var note = document.getElementById('fbNote');
    var name = document.getElementById('fbName');
    var status = document.getElementById('fbStatus');

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var text = note.value.trim();
      if (!text) {
        status.textContent = 'Write a line or two first.';
        note.focus();
        return;
      }
      var subject = 'Cook-ad feedback' + (name.value.trim() ? ' from ' + name.value.trim() : '');
      var body = text + (name.value.trim() ? '\n\n\u2014 ' + name.value.trim() : '');
      status.textContent = 'Opening your email app with the note\u2026';
      location.href = 'mailto:hello@cook-ad.app?subject=' + encodeURIComponent(subject) +
        '&body=' + encodeURIComponent(body);
    });
  }

  /* ---------- router ---------- */

  function route() {
    stopTimer();
    if (keyHandler) {
      document.removeEventListener('keydown', keyHandler);
      keyHandler = null;
    }

    var hash = location.hash.replace(/^#\/?/, '');
    var parts = hash.split('/').filter(Boolean);

    if (parts[0] === 'dish' && byId(parts[1])) {
      renderDish(parts[1]);
      return;
    }

    if (parts[0] === 'cook' && byId(parts[1])) {
      resumeCook(byId(parts[1]));
      renderCook(parts[1]);
      return;
    }

    if (parts[0] === 'paint') {
      renderPaint();
      return;
    }

    if (parts[0] === 'create') { renderCreate(); return; }

    if (parts[0] === 'india' || parts[0] === 'world') {
      var book = BOOKS[parts[0]];
      if (parts[1]) renderBookPage(book, parts[1]);
      else renderBookContents(book);
      return;
    }

    if (parts[0] === 'mine') {
      if (parts[1]) renderMineItem(parts[1]);
      else { state.meal = 'mine'; renderBrowse(); }
      return;
    }

    if (parts[0] === 'play') {
      if (byId(parts[1])) renderGame(parts[1]);
      else renderPlayPick();
      return;
    }

    if (parts[0] === 'about') { renderAbout(); return; }
    if (parts[0] === 'vision') { renderVision(); return; }
    if (parts[0] === 'contact') { renderContact(); return; }
    if (parts[0] === 'feedback') { renderFeedback(); return; }

    renderBrowse();
  }

  /* close the menu on any outside click, or on Escape with focus back on the button */
  document.addEventListener('click', function (event) {
    var parts = menuParts();
    if (!parts || parts.list.hidden || parts.button.closest('.menu').contains(event.target)) return;
    closeMenu();
  });

  document.addEventListener('keydown', function (event) {
    if (event.key !== 'Escape') return;
    var parts = menuParts();
    if (!parts || parts.list.hidden) return;
    closeMenu(true);
  });

  /* a live timer should not vanish behind a navigation without a word */
  document.addEventListener('click', function (event) {
    var link = event.target && event.target.closest ? event.target.closest('a[href^="#/cook/"]') : null;
    if (!link) return;
    var id = link.getAttribute('href').replace('#/cook/', '');
    if (!cookSession || cookSession.dishId === id || !timerPending(cookSession.timer)) return;
    var other = byId(cookSession.dishId);
    var message = 'A timer is still running for ' + (other ? other.dish : 'another dish') +
      ' (' + fmt(timerLeft(cookSession.timer)) + ' left). Starting this one drops it.';
    if (!window.confirm(message)) event.preventDefault();
  });

  window.addEventListener('beforeunload', function (event) {
    if (!cookSession || !timerLive(cookSession.timer)) return;
    event.preventDefault();
    event.returnValue = '';
  });

  window.addEventListener('hashchange', route);

  if (!location.hash) location.replace('#/');
  route();
})();
