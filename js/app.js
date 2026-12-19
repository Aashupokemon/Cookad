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

  /* ---------- theme ----------
     The Christmas theme is on by default in December and can be switched
     either way; the choice is kept on this device. */

  var THEME_KEY = 'cookad.theme.v1';
  var THEME_COLORS = { christmas: '#f7f3ea', classic: '#fbf7ef' };

  function storedTheme() {
    try { return localStorage.getItem(THEME_KEY); } catch (e) { return null; }
  }

  function themeIsChristmas() {
    var saved = storedTheme();
    if (saved === 'christmas') return true;
    if (saved === 'classic') return false;
    return new Date().getMonth() === 11;
  }

  function applyTheme() {
    var on = themeIsChristmas();
    document.documentElement.setAttribute('data-theme', on ? 'christmas' : 'classic');
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', on ? THEME_COLORS.christmas : THEME_COLORS.classic);
    var button = document.getElementById('themeBtn');
    if (!button) return;
    button.setAttribute('aria-pressed', String(on));
    button.setAttribute('aria-label', on
      ? 'Christmas theme is on. Switch to the classic theme'
      : 'Christmas theme is off. Switch to the Christmas theme');
    var label = button.querySelector('.theme-btn-label');
    if (label) label.textContent = on ? 'Christmas' : 'Classic';
  }

  function toggleTheme() {
    try { localStorage.setItem(THEME_KEY, themeIsChristmas() ? 'classic' : 'christmas'); } catch (e) { /* private mode */ }
    applyTheme();
  }

  var state = { mode: 'skeleton', step: 0, justCooked: null, meal: 'all', drink: 'all', diet: 'all', servings: {}, cookHref: null, metric: false };

  /* where each book page was left, so coming back from a recipe keeps the place */
  var bookScroll = {};
  var lastBookHash = null;
  var timerState = null;
  var keyHandler = null;
  var savedTimer = null;
  var cookSession = readCookSession();
  var rendered = false;
  var routeKeepsScroll = false;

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
    { id: 'search', label: 'Search the recipes', href: '#/search' },
    { id: 'world', label: 'The world, country by country', href: '#/world' },
    { id: 'pantry', label: 'Pantry matcher', href: '#/pantry' },
    { id: 'week', label: 'Week dinner plan', href: '#/week' },
    { id: 'about', label: 'About', href: '#/about' },
    { id: 'vision', label: 'Vision & mission', href: '#/vision' },
    { id: 'contact', label: 'Contact us', href: '#/contact' },
    { id: 'feedback', label: 'Feedback', href: '#/feedback' }
  ];

  function isMenuPage(active) {
    return MENU_PAGES.some(function (page) { return page.id === active; });
  }

  function topBar(active) {
    return '<a class="skip-link" href="#main">Skip to content</a>' +
      '<header class="topbar">' +
      '<div class="topbar-in">' +
        '<a class="brand" href="#/" aria-label="Cook-ad home">Cook-ad<em>.</em></a>' +
        '<a class="home-tab" href="#/" aria-label="Home"' + (active === 'home' ? ' aria-current="page"' : '') + '>' +
          '<span class="home-tab-label" aria-hidden="true">Home</span>' +
          '<span class="home-tab-note" aria-hidden="true">' + DISHES.length + ' dishes &middot; taste saved on this device</span>' +
        '</a>' +
        '<nav class="topnav" aria-label="Main">' +
          '<a class="topnav-link" href="#/paint" aria-label="Paint your recipe"' + (active === 'paint' ? ' aria-current="page"' : '') + '>' +
            '<span class="nav-label-full">Paint your recipe</span>' +
            '<span class="nav-label-short" aria-hidden="true">Paint</span>' +
          '</a>' +
          '<button class="theme-btn" type="button" id="themeBtn" aria-pressed="false">' +
            '<span class="theme-dot" aria-hidden="true"></span>' +
            '<span class="theme-btn-label">Christmas</span>' +
          '</button>' +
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
    var themeBtn = document.getElementById('themeBtn');
    if (themeBtn) themeBtn.addEventListener('click', toggleTheme);
    applyTheme();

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
    var list = DISHES.filter(function (dish) {
      if (meal !== 'all' && (dish.meals || []).indexOf(meal) < 0) return false;
      if (meal === 'drinks' && drink !== 'all' && dish.drink !== drink) return false;
      if (state.diet !== 'all' && (dish.diet || 'nonveg') !== state.diet) return false;
      return true;
    });
    /* the Indian kitchen leads the grid; the rest keep their order */
    return list.sort(function (a, b) {
      return (a.country === 'India' ? 0 : 1) - (b.country === 'India' ? 0 : 1);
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
    var indiaCount = INDIA_STATES.reduce(function (n, page) { return n + page.dishes.length; }, 0);

    app.innerHTML =
      topBar('home') +
      '<div class="site" id="main" role="main" tabindex="-1">' +
        '<header class="masthead">' +
          '<div>' +
            '<h1 class="masthead-title">India\u2019s kitchen,<br>one short recipe at a time.</h1>' +
            '<p class="tagline">From a Kerala breakfast to a Goan dinner. Every recipe has a short version and a soul.</p>' +
          '</div>' +
          '<p class="masthead-note">Cook the <strong>Skeleton</strong> for dinner.<br>Read the <strong>Soul</strong> to know why it works.</p>' +
        '</header>' +
        '<div class="sunline">' +
          '<span class="pill pill--tomato"><b>' + INDIA_STATES.length + '</b> states &amp; UTs</span>' +
          '<span class="pill pill--herb"><b>' + indiaCount + '</b> Indian recipes</span>' +
          '<a class="pill pill--link" href="#/india">India by state &rarr;</a>' +
          '<a class="pill pill--link" href="#/search">Search 480 recipes &rarr;</a>' +
          '<a class="pill pill--link" href="#/pantry">Pantry matcher &rarr;</a>' +
          '<a class="pill pill--link" href="#/week">Week dinner plan &rarr;</a>' +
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
  /* every eighth, because a recipe can ask for one: with ⅝ missing, 2⅝ was
     drawn as the nearest fraction that was there, “2 ⅔” */
  var FRACTIONS_OUT = [[0, ''], [0.125, '⅛'], [0.25, '¼'], [1 / 3, '⅓'], [0.375, '⅜'], [0.5, '½'], [5 / 8, '⅝'], [2 / 3, '⅔'], [0.75, '¾'], [0.875, '⅞']];
  var SERVE_MIN = 1;
  var SERVE_MAX = 12;

  /* a dinner in the week plan keeps the size the plan gave it, so the recipe
     page, the plan and the shopping list all agree on one number */
  function weekItemForKey(key) {
    var text = String(key || '');
    if (text.indexOf('book:') !== 0) return null;
    var bits = text.slice(5).split('/');
    return bits.length < 3 ? null : weekFind(bits[0], bits[1], bits[2]);
  }

  function weekServesForKey(key) {
    var item = weekItemForKey(key);
    return item ? item.serves : null;
  }

  /* the plan wins: a dinner planned for six opens its recipe page at six,
     and a size picked on that page is written straight back to the plan */
  function servingsFor(dish) {
    return weekServesForKey(dish.id) || state.servings[dish.id] || dish.serves;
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

  /* “400 g” -> “600 g”, “1/2 cup” -> “¾ cup”, “2–3” -> “3–4½”;
     “to taste” and other amountless lines are left alone */
  function scaleQty(q, factor) {
    if (factor === 1) return q;

    var range = /^(\d+(?:[.,]\d+)?)\s*[-–]\s*(\d+(?:[.,]\d+)?)([\s\S]*)$/.exec(q);
    if (range) {
      return scaleQty(range[1], factor) + '–' + scaleQty(range[2], factor) + range[3];
    }

    var m = /^(?:(\d+)\s+(\d+)\s*\/\s*(\d+)|(\d+)\s+([½⅓⅔¼¾⅛⅜⅝⅞])|(\d+)\s*\/\s*(\d+)|(\d+(?:[.,]\d+)?)|([½⅓⅔¼¾⅛⅜⅝⅞]))\s*([\s\S]*)$/.exec(q);
    if (!m) return q;

    var amount = 0;
    if (m[1]) amount = Number(m[1]) + Number(m[2]) / Number(m[3]);
    else if (m[4]) amount = Number(m[4]) + FRACTIONS_IN[m[5]];
    else if (m[6]) amount = Number(m[6]) / Number(m[7]);
    else if (m[8]) amount = parseFloat(m[8].replace(',', '.'));
    else if (m[9]) amount = FRACTIONS_IN[m[9]];
    if (!amount || isNaN(amount)) return q;

    var rest = m[10] || '';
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

  /* only exact conversions: a cup is 240 ml, a tablespoon 15 ml, a teaspoon
     5 ml, an ounce 28.35 g and a pound 453.6 g. Grams per cup of a solid
     depend on the thing itself, so that is not guessed here. */
  var UNIT_METRIC = [
    { from: ['cup', 'cups'], to: 'ml', by: 240 },
    { from: ['tbsp', 'tbsps', 'tablespoon', 'tablespoons'], to: 'ml', by: 15 },
    { from: ['tsp', 'tsps', 'teaspoon', 'teaspoons'], to: 'ml', by: 5 },
    { from: ['oz', 'ounce', 'ounces'], to: 'g', by: 28.35 },
    { from: ['lb', 'lbs', 'pound', 'pounds'], to: 'g', by: 453.6 }
  ];

  function metricQty(q) {
    var parsed = weekQty(q);
    if (!parsed) return q;
    var base = String(parsed.unit).toLowerCase().replace(/\.$/, '');

    for (var i = 0; i < UNIT_METRIC.length; i++) {
      if (UNIT_METRIC[i].from.indexOf(base) > -1) {
        return Math.round(parsed.value * UNIT_METRIC[i].by) + ' ' + UNIT_METRIC[i].to;
      }
    }
    return q;
  }

  function unitQty(q) {
    return state.metric ? metricQty(q) : q;
  }

  function ingredientItemsHTML(dish, servings) {
    var factor = (servings || dish.serves) / dish.serves;
    return dish.skeleton.ingredients.map(function (item) {
      return '<li><span class="q">' + esc(unitQty(scaleQty(item.q, factor))) + '</span><span>' + esc(item.i) + '</span></li>';
    }).join('');
  }

  function ingredientsHTML(dish, servings) {
    return '<p class="unit-switch"><label><input type="checkbox" id="unitSwitch"' +
        (state.metric ? ' checked' : '') + '> Show cups and spoons in millilitres and grams</label></p>' +
      '<ul class="ingredients" id="ingredientList">' + ingredientItemsHTML(dish, servings) + '</ul>';
  }

  /* onChange runs after a serving change has been drawn, so the parts that
     depend on the amounts (the shopping list button) can redraw too */
  function wireServings(dish, onChange) {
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
      if (onChange) onChange(n);
    }

    app.querySelectorAll('[data-serve]').forEach(function (button) {
      button.addEventListener('click', function () {
        var next = servingsFor(dish) + Number(button.getAttribute('data-serve'));
        state.servings[dish.id] = Math.max(SERVE_MIN, Math.min(SERVE_MAX, next));
        /* the same dinner in the week plan takes the size picked here */
        weekSetServesTo(dish.id, state.servings[dish.id]);
        apply();
      });
    });

    var units = document.getElementById('unitSwitch');
    if (units) {
      units.addEventListener('change', function () {
        state.metric = units.checked;
        apply();
      });
    }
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
      '<div class="site" id="main" role="main" tabindex="-1">' +
        '<nav class="crumbs" aria-label="Breadcrumb">' +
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
          '<p class="share-row"><button class="link" type="button" data-copy-link="#/dish/' + dish.id + '">Copy this dish\u2019s link</button></p>' +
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

  function renderCook(dish) {
    stopTimer();
    var steps = dish.skeleton.steps;
    state.cookHref = dish.href || ('#/dish/' + dish.id);
    if (!steps || !steps.length) { location.hash = state.cookHref; return; }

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
          '<a class="cook-home" href="#/" aria-label="Home">Home</a>' +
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
      if (state.step > 0) { state.step -= 1; renderCook(dish); }
    });

    var next = document.getElementById('nextStep');
    if (next) {
      next.addEventListener('click', function () {
        state.step += 1;
        renderCook(dish);
      });
    }

    var finish = document.getElementById('finish');
    if (finish) {
      finish.addEventListener('click', function () {
        state.justCooked = dish.id;
        cookSession = null;
        saveCookSession();
        location.hash = state.cookHref;
      });
    }

    wireServings(dish);
    if (step.timer) setupTimer(step.timer, cookTimerFor(index));
    document.getElementById('cookStep').focus();

    keyHandler = function (event) {
      if (event.key === 'Escape') { exitCook(); return; }
      if (event.key === 'Tab') { keepFocusInCook(event); return; }
      if (event.target && /INPUT|TEXTAREA|BUTTON/.test(event.target.tagName)) return;
      if (event.key === 'ArrowRight' && !last) { event.preventDefault(); state.step += 1; renderCook(dish); }
      if (event.key === 'ArrowLeft' && state.step > 0) { event.preventDefault(); state.step -= 1; renderCook(dish); }
    };
    document.addEventListener('keydown', keyHandler);
  }

  function exitCook() {
    location.hash = state.cookHref || '#/';
  }

  /* cook mode calls itself modal, so Tab must not walk into the page behind it */
  function keepFocusInCook(event) {
    var nodes = document.querySelectorAll('.cook button, .cook a[href], .cook input, .cook summary');
    var list = Array.prototype.filter.call(nodes, function (el) {
      return !el.disabled && el.offsetParent !== null;
    });
    if (!list.length) return;

    var first = list[0];
    var last = list[list.length - 1];

    if (event.shiftKey && (document.activeElement === first || document.activeElement === document.body)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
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
      '<div class="site" id="main" role="main" tabindex="-1">' +
        '<header class="page-head">' +
          '<p class="eyebrow">Studio</p>' +
          '<h1>Paint your recipe</h1>' +
          '<p class="page-lede">Describe tonight\u2019s dinner with a plate instead of a paragraph. Draw with the brush, stamp the herbs, name it and save the picture.</p>' +
        '</header>' +
        '<div class="studio">' +
          '<div class="easel">' +
            '<canvas id="plate" width="720" height="540" tabindex="0" aria-label="Canvas: paint your plate. Use the arrow keys to move the pointer and Enter to draw." aria-describedby="paintHint"></canvas>' +
            '<div class="easel-pointer" id="easelPointer" hidden aria-hidden="true"></div>' +
          '</div>' +
          paintToolsHTML() +
        '</div>' +
        '<p class="small-note" id="paintHint">On a keyboard: tab to the canvas, move the pointer with the arrow keys and press Enter to draw. Undo, clear and download are buttons below the plate.</p>' +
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
    var pointer = document.getElementById('easelPointer');
    var cursor = { x: W / 2, y: H / 2 };
    var CURSOR_STEP = 16;

    /* the keyboard pointer: a ring over the plate, so a keyboard user can see
       where Enter will draw */
    function showPointer() {
      if (!pointer) return;
      pointer.hidden = false;
      var rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      pointer.style.left = (cursor.x / W) * rect.width + 'px';
      pointer.style.top = (cursor.y / H) * rect.height + 'px';
    }

    function hidePointer() {
      if (pointer) pointer.hidden = true;
    }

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

    function stampAtPoint(p) {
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
        stampAtPoint(point(event));
      }
    });

    canvas.addEventListener('focus', showPointer);
    canvas.addEventListener('blur', hidePointer);

    canvas.addEventListener('keydown', function (event) {
      var moved = true;

      if (event.key === 'ArrowLeft') cursor.x = Math.max(0, cursor.x - CURSOR_STEP);
      else if (event.key === 'ArrowRight') cursor.x = Math.min(W, cursor.x + CURSOR_STEP);
      else if (event.key === 'ArrowUp') cursor.y = Math.max(0, cursor.y - CURSOR_STEP);
      else if (event.key === 'ArrowDown') cursor.y = Math.min(H, cursor.y + CURSOR_STEP);
      else moved = false;

      if (moved) {
        event.preventDefault();
        showPointer();
        return;
      }

      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        snapshot();
        if (tool === 'brush') stroke(cursor, { x: cursor.x + 0.1, y: cursor.y + 0.1 });
        else stampAtPoint(cursor);
        showPointer();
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

  /* copy a link to the clipboard. The old command is the fallback for a
     browser that gives no clipboard permission. */
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise(function (resolve, reject) {
      var box = document.createElement('textarea');
      box.value = text;
      box.setAttribute('readonly', '');
      box.style.position = 'fixed';
      box.style.opacity = '0';
      document.body.appendChild(box);
      box.select();
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (error) { ok = false; }
      document.body.removeChild(box);
      if (ok) resolve(); else reject(new Error('copy failed'));
    });
  }

  function linkFor(hash) {
    return location.origin + location.pathname + hash;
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
      '<div class="site" id="main" role="main" tabindex="-1">' +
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
      '<div class="site" id="main" role="main" tabindex="-1">' +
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
      '<div class="site" id="main" role="main" tabindex="-1">' +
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
      '<div class="site" id="main" role="main" tabindex="-1">' +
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

  function recipePageHTML(item, href) {
    return '<section class="recipe"' + (item.slug ? ' id="dish-' + item.slug + '"' : '') + '>' +
        '<div class="recipe-top"><h2 tabindex="-1">' +
          (href ? '<a class="recipe-link" href="' + href + '">' + esc(item.name) + '</a>' : esc(item.name)) +
        '</h2>' +
          '<span class="recipe-kind">' + esc(item.kind) + '</span></div>' +
        (item.local ? '<p class="recipe-local">' + esc(item.local) + '</p>' : '') +
        '<p class="recipe-blurb">' + esc(item.blurb) + '</p>' +
        '<h3 class="tool-label">Ingredients</h3>' +
        '<ul class="recipe-ing">' + item.ingredients.map(function (line) {
          return '<li>' + esc(ingredientText(line)) + '</li>';
        }).join('') + '</ul>' +
        '<h3 class="tool-label">Method</h3>' +
        '<ol class="recipe-steps">' + item.steps.map(function (step) {
          return '<li>' + esc(typeof step === 'string' ? step : step.t) + '</li>';
        }).join('') + '</ol>' +
        (href ? '<p class="recipe-more"><a class="inline-link" href="' + href + '">Open this recipe &rarr;</a></p>' : '') +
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
      '<div class="site" id="main" role="main" tabindex="-1">' +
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

  /* a dish on a book page: #/india/goa~dish-pork-vindalho */
  function bookPageAnchorHref(bookKey, pageId, slug) {
    return '#/' + bookKey + '/' + pageId + '~dish-' + slug;
  }

  /* lands the section under the sticky top bar, and takes the keyboard with
     it: tabbing from here continues into the dish, not through the index */
  function scrollToDish(section) {
    if (!section) return false;
    window.scrollTo(0, section.getBoundingClientRect().top + window.scrollY - 84);

    var heading = section.querySelector('h2');
    var focusables = [heading, section];
    for (var i = 0; i < focusables.length; i++) {
      if (focusables[i] && focusables[i].hasAttribute('tabindex')) {
        try { focusables[i].focus({ preventScroll: true }); } catch (error) { focusables[i].focus(); }
        break;
      }
    }
    return true;
  }

  /* same page, same DOM: move the reader and the URL, do not re-render */
  function jumpToDish(pageHref, section) {
    if (!section) return false;
    var href = pageHref + '~' + section.id;
    if (location.hash !== href) history.replaceState(null, '', href);
    scrollToDish(section);
    lastBookHash = pageHref;
    return true;
  }

  function pageIndexHTML(book, page) {
    return '<nav class="page-index" aria-label="Recipes on this page">' +
        '<p class="page-index-title">On this page <span>' + page.dishes.length + ' recipes</span></p>' +
        '<ol class="page-index-list">' + page.dishes.map(function (dish, i) {
          return '<li><a href="' + bookPageAnchorHref(book.key, page.id, dish.slug) + '">' +
              '<span class="page-index-num">' + (i + 1) + '</span>' +
              '<span class="page-index-name">' + esc(dish.name) + '</span>' +
              '<span class="page-index-kind">' + esc(dish.kind) + '</span>' +
            '</a></li>';
        }).join('') + '</ol>' +
      '</nav>';
  }

  function renderBookPage(book, id, anchor) {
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
      '<div class="site" id="main" role="main" tabindex="-1">' +
        '<nav class="crumbs"><a class="back" href="' + base + '">&larr; Contents</a><span>' + esc(book.group(item)) + '</span></nav>' +
        '<article class="book-page' + (dir === 'back' ? ' is-back' : '') + '">' +
          '<header class="book-head">' +
            '<p class="eyebrow">Page ' + (index + 1) + ' of ' + book.items.length + ' &middot; ' + esc(book.group(item)) + '</p>' +
            '<h1>' + (book.flag ? book.flag(item) + ' ' : '') + esc(book.title(item)) + '</h1>' +
            '<p class="book-note">' + book.note(item) + '</p>' +
          '</header>' +
          pageIndexHTML(book, item) +
          item.dishes.map(function (dish) {
            return recipePageHTML(dish, bookRecipeHref(book.key, item.id, dish.slug));
          }).join('') +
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

    /* the reader's place: an anchored link from the index or a recipe page
       lands on that dish, otherwise the page reopens where it was left */
    var pageHref = base + '/' + item.id;
    var target = anchor ? document.getElementById(anchor) : null;
    if (target) scrollToDish(target);
    else {
      var remembered = bookScroll[pageHref] || 0;
      window.scrollTo(0, remembered);
      /* coming back to a page that was left part-read: keep the place */
      if (remembered) routeKeepsScroll = true;
    }
    lastBookHash = pageHref;

    /* the index jumps inside the page it is already on: no re-render, so the
       page-turn animation does not replay, but the URL still names the dish */
    var indexNav = document.querySelector('.page-index');
    if (indexNav) {
      indexNav.addEventListener('click', function (event) {
        if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        var link = event.target.closest ? event.target.closest('a[href]') : null;
        if (!link || !indexNav.contains(link)) return;

        var slug = (link.getAttribute('href').split('~')[1] || '').replace(/^dish-/, '');
        var dish = slug ? document.getElementById('dish-' + slug) : null;
        if (!dish) return;

        event.preventDefault();
        jumpToDish(pageHref, dish);
      });
    }

    keyHandler = function (event) {
      if (event.target && /INPUT|TEXTAREA|SELECT/.test(event.target.tagName)) return;
      if (event.key === 'ArrowRight' && next) { event.preventDefault(); location.hash = base + '/' + next.id; }
      if (event.key === 'ArrowLeft' && prev) { event.preventDefault(); location.hash = base + '/' + prev.id; }
    };
    document.addEventListener('keydown', keyHandler);
  }
  /* ---------- book recipes: addresses, ingredients, cooking ---------- */

  var UNIT_WORDS = {
    g: 1, kg: 1, ml: 1, l: 1, litre: 1, litres: 1, liter: 1, liters: 1,
    cup: 1, cups: 1, tbsp: 1, tsp: 1, tablespoon: 1, tablespoons: 1, teaspoon: 1, teaspoons: 1,
    tin: 1, tins: 1, can: 1, cans: 1, clove: 1, cloves: 1, slice: 1, slices: 1,
    stick: 1, sticks: 1, sprig: 1, sprigs: 1, bunch: 1, bunches: 1, handful: 1, handfuls: 1,
    pinch: 1, pinches: 1, piece: 1, pieces: 1, portion: 1, portions: 1, sheet: 1, sheets: 1,
    scoop: 1, scoops: 1, glass: 1, glasses: 1, packet: 1, packets: 1, stalk: 1, stalks: 1,
    head: 1, heads: 1, pod: 1, pods: 1
  };

  var WORD_NUMBERS = {
    one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7,
    eight: 8, nine: 9, ten: 10, twelve: 12, half: 0.5
  };

  var DURATION_WORDS = {
    one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
    fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, ninety: 90,
    an: 1, a: 1, half: 0.5
  };

  /* Book recipes are written as free text. Each line is split once into the
     amount (“1/2 cup”, “600 g”, “2–3”, “a handful”) and the thing itself, so
     the existing scaling and cook mode have something to work with.
     “Salt”, “Oil to fry”, “Coriander” keep an empty amount. */
  function parseIngredientLine(line) {
    var text = String(line).trim();

    var range = /^(\d+(?:[.,]\d+)?\s*[-\u2013]\s*\d+(?:[.,]\d+)?)\s+(.+)$/.exec(text);
    if (range) return { q: range[1].replace(/\s*[-\u2013]\s*/, '\u2013'), i: range[2] };

    var num = /^((?:\d+\s*\/\s*\d+)|(?:\d+(?:[.,]\d+)?)|[\u00bd\u2153\u2154\u00bc\u00be\u215b\u215c\u215d\u215e])\s*(.*)$/.exec(text);
    if (num) {
      var amount = num[1].replace(/\s+/g, '');
      var rest = num[2];
      var unit = /^([a-zA-Z]+)\b\s*(.*)$/.exec(rest);
      /* “1 cup of rice”: the “of” belongs to the amount, not to the shopping */
      if (unit && UNIT_WORDS[unit[1].toLowerCase()]) return { q: amount + ' ' + unit[1], i: unit[2].replace(/^of\s+/i, '') };
      return { q: amount, i: rest };
    }

    var word = /^(one|two|three|four|five|six|seven|eight|nine|ten|twelve|a|an)\s+(.+)$/i.exec(text);
    if (word) {
      var count = WORD_NUMBERS[word[1].toLowerCase()] || 1;
      var after = word[2];
      var afterUnit = /^([a-zA-Z]+)\b\s*(.*)$/.exec(after);
      if (afterUnit && UNIT_WORDS[afterUnit[1].toLowerCase()]) return { q: count + ' ' + afterUnit[1], i: afterUnit[2].replace(/^of\s+/i, '') };
      return { q: String(count), i: after };
    }

    return { q: '', i: text };
  }

  /* a line as it reads on the page: with the amount scaled to the servings
     the cook picked, when a factor is given */
  function ingredientText(part, factor) {
    if (!part) return '';
    if (typeof part === 'string') return part;
    var q = factor && factor !== 1 ? scaleQty(part.q, factor) : part.q;
    return q ? q + ' ' + part.i : part.i;
  }

  /* steps are prose, so the first duration in a step becomes its timer */
  function stepTimer(text) {
    var match = /(\d+|one|two|three|four|five|six|seven|eight|nine|ten|fifteen|twenty|thirty|forty|fifty|sixty|ninety|an?|half an?)\s*(?:more\s+)?(minutes?|mins?|hours?|hrs?)/i.exec(text);
    if (!match) return null;
    var word = match[1].toLowerCase().replace(/\s+/g, '');
    var value = /^\d+$/.test(word) ? Number(word) : DURATION_WORDS[word];
    if (!value) return null;
    var seconds = Math.round((/^h/i.test(match[2]) ? value * 3600 : value * 60));
    if (seconds < 30 || seconds > 7200) return null;
    return seconds;
  }

  function bookSlug(name) {
    return String(name).toLowerCase()
      .replace(/[\u2019']/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  function bookRecipeKey(bookKey, pageId, slug) {
    return 'book:' + bookKey + '/' + pageId + '/' + slug;
  }

  function bookRecipeHref(bookKey, pageId, slug) {
    return '#/' + bookKey + '/' + pageId + '/' + slug;
  }

  function bookCookHref(bookKey, pageId, slug) {
    return '#/cook/' + bookKey + '/' + pageId + '/' + slug;
  }

  /* run once: every book recipe gets a slug, a base serving count, split
     ingredients and steps with a timer where the prose names one */
  function prepareBook(book) {
    book.items.forEach(function (page) {
      page.dishes.forEach(function (dish) {
        dish.slug = dish.slug || bookSlug(dish.name);
        dish.serves = dish.serves || 4;
        dish.ingredients = dish.ingredients.map(function (line) {
          return typeof line === 'string' ? parseIngredientLine(line) : line;
        });
        dish.steps = dish.steps.map(function (step) {
          return typeof step === 'string' ? { t: step, timer: stepTimer(step) } : step;
        });
      });
    });
  }

  prepareBook(BOOKS.india);
  prepareBook(BOOKS.world);

  function findBookRecipe(bookKey, pageId, slug) {
    var book = BOOKS[bookKey];
    if (!book) return null;
    var page = null;
    for (var i = 0; i < book.items.length; i++) {
      if (book.items[i].id === pageId) { page = book.items[i]; break; }
    }
    if (!page) return null;
    for (var j = 0; j < page.dishes.length; j++) {
      if (page.dishes[j].slug === slug) {
        return { bookKey: bookKey, book: book, page: page, dish: page.dishes[j], index: j };
      }
    }
    return null;
  }

  /* a book recipe in the shape the servings control and cook mode expect */
  function cookableOfBookRecipe(ref) {
    return {
      id: bookRecipeKey(ref.bookKey, ref.page.id, ref.dish.slug),
      dish: ref.dish.name,
      region: ref.book.title(ref.page),
      serves: ref.dish.serves,
      skeleton: { ingredients: ref.dish.ingredients, steps: ref.dish.steps },
      href: bookRecipeHref(ref.bookKey, ref.page.id, ref.dish.slug)
    };
  }

  /* the cook route and the timer guard both need the same id for a link */
  function cookIdFromHref(href) {
    var parts = String(href).replace(/^#\/cook\//, '').split('/').filter(Boolean);
    if (parts[0] === 'india' || parts[0] === 'world') {
      var ref = findBookRecipe(parts[0], parts[1], parts[2]);
      return ref ? bookRecipeKey(ref.bookKey, ref.page.id, ref.dish.slug) : null;
    }
    return parts[0] || null;
  }

  function cookSessionTitle(dishId) {
    var dish = byId(dishId);
    if (dish) return dish.dish;
    var parts = String(dishId || '').replace(/^book:/, '').split('/');
    var ref = findBookRecipe(parts[0], parts[1], parts[2]);
    return ref ? ref.dish.name : 'another dish';
  }

  /* the same missing lines the pantry ranking works out, for this one recipe */
  function recipeShopHTML(dish, factor) {
    var score = missingFromLines(dish.ingredients, null, factor);

    if (!score.missing.length) {
      return '<p class="recipe-shop-note small-note">Every ingredient is in your pantry, so there is nothing to buy.</p>';
    }

    var onList = score.missing.filter(shopHas).length;
    var all = onList === score.missing.length;

    return '<button class="btn btn--ghost btn--small recipe-shop" type="button" id="recipeShop"' +
        (all ? ' disabled' : '') +
        ' aria-label="Add the ' + score.missing.length + ' missing ingredients for ' + esc(dish.name) + ' to the shopping list">' +
        (all ? 'On the shopping list' : shopAddLabel(score.missing.length)) +
      '</button>' +
      '<p class="recipe-shop-note small-note" id="recipeShopNote" role="status" tabindex="-1"></p>';
  }

  /* the list button under the ingredients. The lines it adds carry the amounts
     for the servings on the page, so a scaled recipe shops for what it says. */
  function wireRecipeShop(dish, cookable) {
    var shopButton = document.getElementById('recipeShop');
    if (!shopButton) return;

    shopButton.addEventListener('click', function () {
      var note = document.getElementById('recipeShopNote');
      var factor = servingsFor(cookable) / cookable.serves;
      var added = 0;

      missingFromLines(dish.ingredients, null, factor).missing.forEach(function (line) {
        if (shopAdd(line)) added++;
      });

      if (note) {
        note.innerHTML = (added
          ? added + (added === 1 ? ' ingredient' : ' ingredients') + ' added to your shopping list. '
          : 'Those ingredients are already on your list. ') +
          '<a class="inline-link" href="#/pantry">See the list</a>';
      }

      var fresh = missingFromLines(dish.ingredients, null, factor);
      if (fresh.missing.filter(shopHas).length === fresh.missing.length) {
        shopButton.disabled = true;
        shopButton.textContent = 'On the shopping list';
        if (note) note.focus();
      }
    });
  }

  function renderBookRecipe(bookKey, pageId, slug) {
    var ref = findBookRecipe(bookKey, pageId, slug);
    if (!ref) { location.hash = '#/' + bookKey; return; }

    var dish = ref.dish;
    var cookable = cookableOfBookRecipe(ref);
    var prev = ref.page.dishes[ref.index - 1];
    var next = ref.page.dishes[ref.index + 1];
    var base = '#/' + bookKey + '/' + ref.page.id;
    var servings = servingsFor(cookable);

    app.innerHTML =
      topBar(bookKey) +
      '<div class="site" id="main" role="main" tabindex="-1">' +
        '<nav class="crumbs" aria-label="Breadcrumb">' +
          '<a class="back" href="' + bookPageAnchorHref(bookKey, ref.page.id, dish.slug) + '">&larr; ' + esc(ref.book.title(ref.page)) + '</a>' +
          '<span>' + esc(ref.book.group(ref.page)) + '</span>' +
        '</nav>' +
        '<article class="book-page book-page--single">' +
          '<header class="recipe-head">' +
            '<p class="eyebrow">' + esc(ref.page.state || ref.page.country) + ' &middot; ' + esc(dish.kind) + '</p>' +
            '<h1>' + esc(dish.name) + '</h1>' +
            (dish.local ? '<p class="local">' + esc(dish.local) + '</p>' : '') +
            '<p class="blurb">' + esc(dish.blurb) + '</p>' +
            '<div class="chips"><span class="chip" id="servesChip">Serves ' + servings + '</span>' +
              '<span class="chip">' + dish.steps.length + ' steps</span></div>' +
            '<p class="share-row"><button class="link" type="button" data-copy-link="' + bookRecipeHref(bookKey, ref.page.id, dish.slug) + '">Copy this recipe\u2019s link</button></p>' +
          '</header>' +
          '<div class="layout">' +
            '<section>' +
              '<div class="pane-head"><h2 class="block-title">Ingredients</h2>' + servingsHTML(cookable) + '</div>' +
              ingredientsHTML(cookable, servings) +
              '<div class="recipe-shop-box" id="recipeShopBox">' + recipeShopHTML(dish, servings / cookable.serves) + '</div>' +
            '</section>' +
            '<section>' +
              '<h2 class="block-title">Method</h2>' +
              '<ol class="steps">' + dish.steps.map(function (step) {
                return '<li>' + esc(step.t) + (step.timer ? '<span class="t-tag">' + fmt(step.timer) + ' timer</span>' : '') + '</li>';
              }).join('') + '</ol>' +
              '<a class="btn btn--primary btn--wide" href="' + bookCookHref(bookKey, ref.page.id, dish.slug) + '">' + cookLabel(cookable) + '</a>' +
              '<p class="small-note">Countdowns are read from the method; start one on any step that has a timer.</p>' +
            '</section>' +
          '</div>' +
          '<nav class="book-nav" aria-label="Recipes on this page">' +
            (prev
              ? '<a class="page-turn" href="' + bookRecipeHref(bookKey, ref.page.id, prev.slug) + '"><small>Previous recipe</small><span>&larr; ' + esc(prev.name) + '</span></a>'
              : '<span class="page-turn is-empty" aria-hidden="true"></span>') +
            '<a class="page-num" href="' + base + '">' + (ref.index + 1) + ' / ' + ref.page.dishes.length + '</a>' +
            (next
              ? '<a class="page-turn page-turn--next" href="' + bookRecipeHref(bookKey, ref.page.id, next.slug) + '"><small>Next recipe</small><span>' + esc(next.name) + ' &rarr;</span></a>'
              : '<span class="page-turn is-empty" aria-hidden="true"></span>') +
          '</nav>' +
        '</article>' +
      '</div>';

    wireServings(cookable, function (n) {
      var box = document.getElementById('recipeShopBox');
      if (!box) return;
      box.innerHTML = recipeShopHTML(dish, n / cookable.serves);
      wireRecipeShop(dish, cookable);
    });
    wireTopBar();
    wireRecipeShop(dish, cookable);

    keyHandler = function (event) {
      if (event.target && /INPUT|TEXTAREA|SELECT/.test(event.target.tagName)) return;
      if (event.key === 'ArrowRight' && next) { event.preventDefault(); location.hash = bookRecipeHref(bookKey, ref.page.id, next.slug); }
      if (event.key === 'ArrowLeft' && prev) { event.preventDefault(); location.hash = bookRecipeHref(bookKey, ref.page.id, prev.slug); }
    };
    document.addEventListener('keydown', keyHandler);
  }

  /* ---------- pantry matcher ---------- */

  /* what is in the kitchen is a list of ingredient phrases. It is matched
     against the parsed book ingredients, so nothing new is authored here. */
  var PANTRY_KEY = 'cookad.pantry.v1';
  var SHOP_KEY = 'cookad.shop.v1';
  var PANTRY_SHOWN = 24;
  var pantry = null;
  var shop = null;
  var pantryStapleCache = null;

  function pantryNormalise(text) {
    return String(text).toLowerCase()
      .replace(/\([^)]*\)/g, ' ')
      .replace(/,.*$/, ' ')
      .replace(/[^a-z\s-]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function pantryTokens(text) {
    return pantryNormalise(text).split(' ').filter(function (word) { return word.length > 2; });
  }

  /* chilli / chillies, onion / onions, tomato / tomatoes */
  function samePantryWord(a, b) {
    if (a === b) return true;
    if (a.replace(/s$/, '') === b.replace(/s$/, '')) return true;
    if (a.length >= 4 && b.length >= 4 && (a.indexOf(b) === 0 || b.indexOf(a) === 0)) return true;
    return false;
  }

  function phraseSame(a, b) {
    var x = a.split(' '), y = b.split(' ');
    if (x.length !== y.length) return false;
    return x.every(function (word, i) { return samePantryWord(word, y[i]); });
  }

  /* a pantry entry covers an ingredient when every word of the entry is
     somewhere in the ingredient: “green chillies” needs both words */
  function pantryCovers(entry, ingredientTokens) {
    var want = pantryTokens(entry);
    if (!want.length) return false;
    return want.every(function (word) {
      return ingredientTokens.some(function (have) { return samePantryWord(word, have); });
    });
  }

  function eachBookDish(fn) {
    ['india', 'world'].forEach(function (bookKey) {
      BOOKS[bookKey].items.forEach(function (page) {
        page.dishes.forEach(function (dish) { fn(dish, page, bookKey); });
      });
    });
  }

  /* the tick boxes are the ingredients the books lean on most, taken from the
     recipes themselves rather than written by hand */
  function pantryStaples() {
    if (pantryStapleCache) return pantryStapleCache;

    var counts = {};
    eachBookDish(function (dish) {
      var seen = {};
      dish.ingredients.forEach(function (part) {
        var key = pantryNormalise(part.i);
        if (!key || key.indexOf(' to ') > -1) return;
        if (key.split(' ').length > 3) return;
        seen[key] = 1;
      });
      Object.keys(seen).forEach(function (key) { counts[key] = (counts[key] || 0) + 1; });
    });

    var staples = [];
    Object.keys(counts)
      .sort(function (a, b) { return counts[b] - counts[a] || (a < b ? -1 : 1); })
      .forEach(function (key) {
        if (staples.length >= 34 || counts[key] < 8) return;
        if (key === 'water') return;
        if (staples.some(function (other) { return phraseSame(other, key); })) return;
        staples.push(key);
      });

    pantryStapleCache = staples;
    return staples;
  }

  function loadPantry() {
    if (pantry) return pantry;
    pantry = [];
    try {
      var raw = JSON.parse(localStorage.getItem(PANTRY_KEY));
      if (Array.isArray(raw)) {
        pantry = raw.filter(function (entry) { return typeof entry === 'string' && entry.trim(); });
      }
    } catch (e) {}
    return pantry;
  }

  function savePantry() {
    try { localStorage.setItem(PANTRY_KEY, JSON.stringify(pantry)); } catch (e) {}
  }

  function pantryHas(phrase) {
    var key = pantryNormalise(phrase);
    return loadPantry().some(function (entry) { return phraseSame(pantryNormalise(entry), key); });
  }

  function pantryAdd(phrase) {
    var clean = String(phrase).trim().replace(/\s+/g, ' ').toLowerCase();
    if (!pantryTokens(clean).length || pantryHas(clean)) return false;
    pantry = loadPantry();
    pantry.push(clean);
    savePantry();
    return true;
  }

  function pantryRemove(phrase) {
    var key = pantryNormalise(phrase);
    pantry = loadPantry().filter(function (entry) { return pantryNormalise(entry) !== key; });
    savePantry();
  }

  /* ---------- the shopping list ----------
     The missing lines the ranking already works out are what goes on the list,
     so nothing is authored twice. It is one list of strings in localStorage. */

  function loadShop() {
    if (shop) return shop;
    shop = [];
    try {
      var raw = JSON.parse(localStorage.getItem(SHOP_KEY));
      if (Array.isArray(raw)) {
        shop = raw.filter(function (item) { return typeof item === 'string' && item.trim(); });
      }
    } catch (e) {}
    return shop;
  }

  function saveShop() {
    try { localStorage.setItem(SHOP_KEY, JSON.stringify(shop)); } catch (e) {}
  }

  /* the lines taken off the shelf. The tick is a mark beside a line, not a
     change to it: the item stays until it is removed, so a wrong tick costs
     nothing and the list still says what was bought. */
  var SHOP_DONE_KEY = 'cookad.shop.done.v1';
  var shopDone = null;

  function loadShopDone() {
    if (shopDone) return shopDone;
    shopDone = [];
    try {
      var raw = JSON.parse(localStorage.getItem(SHOP_DONE_KEY));
      if (Array.isArray(raw)) {
        shopDone = raw.filter(function (key) { return typeof key === 'string' && key; });
      }
    } catch (e) {}
    return shopDone;
  }

  function saveShopDone() {
    try { localStorage.setItem(SHOP_DONE_KEY, JSON.stringify(loadShopDone())); } catch (e) {}
  }

  function shopTicked(line) {
    return loadShopDone().indexOf(shopLineKey(line)) > -1;
  }

  function shopUntick(line) {
    var key = shopLineKey(line);
    shopDone = loadShopDone().filter(function (item) { return item !== key; });
    saveShopDone();
  }

  function shopTick(line) {
    if (shopTicked(line)) { shopUntick(line); return; }
    shopDone = loadShopDone().concat([shopLineKey(line)]);
    saveShopDone();
  }

  /* the line as it is written, so the same item at another amount is a
     different line on the list */
  function shopLineKey(line) {
    return String(line).trim().replace(/\s+/g, ' ');
  }

  function shopHas(line) {
    var key = shopLineKey(line);
    return loadShop().some(function (item) { return shopLineKey(item) === key; });
  }

  /* the item without its amount: “2 cups soybeans” and “1 cup soybeans” are the
     same thing to buy, so a new amount replaces the line already on the list */
  function shopItemKey(line) {
    return pantryNormalise(shopQuery(line));
  }

  function shopAdd(line) {
    var clean = shopLineKey(line);
    if (!clean) return false;

    var key = shopItemKey(clean);
    var list = loadShop();
    var same = list.filter(function (item) { return shopItemKey(item) === key; });
    if (same.length === 1 && shopLineKey(same[0]) === clean) return false;

    /* the new line takes the old one's place, so the list keeps its order */
    var next = [];
    var put = false;
    list.forEach(function (item) {
      if (shopItemKey(item) !== key) next.push(item);
      else if (!put) { next.push(clean); put = true; }
    });
    if (!put) next.push(clean);

    shop = next;
    saveShop();
    return true;
  }

  /* the one step back: a clear or a big add keeps what was there, so a
     wrong press can be taken back from the note beside it */
  var undoLast = null;

  function setUndo(type, list) {
    undoLast = { type: type, list: list.slice() };
  }

  function undoLink() {
    return ' <button class="link undo-link" type="button" data-undo="1">Undo</button>';
  }

  function applyUndo() {
    if (!undoLast) return false;
    if (undoLast.type === 'shop') { shop = undoLast.list; saveShop(); }
    else if (undoLast.type === 'week') { weekPlan = undoLast.list; saveWeek(); }
    undoLast = null;
    return true;
  }

  /* the same words for the same action: the pantry row and the recipe page
     both label their button from here, so the two cannot drift apart */
  function shopAddLabel(count) {
    return 'Add ' + count + (count === 1 ? ' item' : ' items') + ' to the shopping list';
  }

  function shopRemove(line) {
    var key = shopLineKey(line);
    shop = loadShop().filter(function (item) { return shopLineKey(item) !== key; });
    saveShop();
    shopUntick(line);
  }

  /* the stores a list line can be ordered from. These are search links into
     each shop's own site: nothing is ordered or paid for here. */
  var STORES = [
    { name: 'Blinkit', href: function (q) { return 'https://blinkit.com/s/?q=' + encodeURIComponent(q); } },
    { name: 'Zepto', href: function (q) { return 'https://www.zepto.com/search?query=' + encodeURIComponent(q); } },
    { name: 'BigBasket', href: function (q) { return 'https://www.bigbasket.com/ps/?q=' + encodeURIComponent(q); } },
    { name: 'DMart Ready', href: function (q) { return 'https://www.dmart.in/search?searchTerm=' + encodeURIComponent(q); } }
  ];

  var SHOP_UNITS = ['g', 'kg', 'ml', 'l', 'litre', 'litres', 'cup', 'cups', 'tbsp', 'tbsps', 'tsp', 'tsps', 'tin', 'tins',
    'clove', 'cloves', 'slice', 'slices', 'handful', 'handfuls', 'pinch', 'pinches', 'bunch', 'bunches',
    'sprig', 'sprigs', 'can', 'cans', 'packet', 'packets', 'piece', 'pieces', 'inch', 'sheet', 'sheets',
    'stalk', 'stalks', 'head', 'heads', 'pod', 'pods', 'strip', 'strips', 'cube', 'cubes', 'leaf', 'leaves'];

  /* “1/4 cup urad dal, soaked” -> “urad dal”: a shop search wants the item,
     not the amount the recipe asked for */
  function shopQuery(line) {
    var text = String(line).toLowerCase()
      .replace(/\([^)]*\)/g, ' ')
      .replace(/,.*$/, ' ')
      .replace(/^to serve\s+/, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    var words = text.split(' ').filter(Boolean);
    while (words.length && /^[\d/.\-\u00bc-\u00be]+$/.test(words[0])) words.shift();
    while (words.length && ['a', 'an', 'some', 'half'].indexOf(words[0]) > -1) words.shift();
    while (words.length && SHOP_UNITS.indexOf(words[0]) > -1) words.shift();

    return words.join(' ').trim() || String(line).trim();
  }

  function shopBuyHTML(item) {
    var query = shopQuery(item);
    return '<p class="shop-buy"><span>Order:</span>' + STORES.map(function (store) {
      return '<a href="' + store.href(query) + '" target="_blank" rel="noopener noreferrer"' +
          ' aria-label="Search ' + esc(query) + ' at ' + store.name + ' (opens in a new tab)">' + store.name + '</a>';
    }).join('') + '</p>';
  }

  function shopListHTML() {
    var items = loadShop();
    if (!items.length) {
      return '<li class="shop-empty">Nothing on the list yet. Add the missing ingredients from a recipe.</li>';
    }
    /* the words are the label of the box, not a wrapper around it: a press on
       either one marks the line, and neither can toggle the other twice */
    return items.map(function (item, index) {
      var id = 'shopTick' + index;
      return '<li class="shop-item' + (shopTicked(item) ? ' shop-item--done' : '') + '">' +
          '<div class="shop-item-main">' +
            '<input class="shop-tick" type="checkbox" id="' + id + '"' +
              ' data-shop-tick="' + esc(item) + '"' + (shopTicked(item) ? ' checked' : '') + '>' +
            '<label class="shop-tick-label" for="' + id + '"><span>' + esc(item) + '</span></label>' +
            '<button class="shop-remove" type="button" data-shop-remove="' + esc(item) + '" aria-label="Remove ' + esc(item) + ' from the shopping list">&times;</button>' +
          '</div>' +
          shopBuyHTML(item) +
        '</li>';
    }).join('');
  }

  function paintShopCount() {
    var count = document.getElementById('shopCount');
    if (!count) return;

    var items = loadShop();
    var ticked = items.filter(shopTicked).length;
    count.textContent = items.length
      ? items.length + (items.length === 1 ? ' item' : ' items') +
        (ticked ? ' \u00b7 ' + ticked + ' ticked' : '')
      : '';
  }

  function paintShop() {
    var list = document.getElementById('shopList');
    if (list) list.innerHTML = shopListHTML();

    paintShopCount();

    var clear = document.getElementById('shopClear');
    if (clear) clear.hidden = !loadShop().length;
  }

  function findPantryRow(bookKey, pageId, slug) {
    var rows = rankByPantry();
    for (var i = 0; i < rows.length; i++) {
      if (rows[i].bookKey === bookKey && rows[i].page.id === pageId && rows[i].dish.slug === slug) return rows[i];
    }
    return null;
  }

  /* the lines a row puts on the list. A recipe the cook opened carries the
     amounts for the servings picked there, not the amounts of the original
     batch, so the list is never short of what the recipe page says. */
  function rowShopLines(row) {
    var id = bookRecipeKey(row.bookKey, row.page.id, row.dish.slug);
    var serves = row.dish.serves || 1;
    var factor = (state.servings[id] || weekServesForKey(id) || serves) / serves;
    return missingFromLines(row.dish.ingredients, null, factor).missing;
  }

  /* the button on a row: what is still missing, and whether it is already on
     the list */
  function shopButtonHTML(row) {
    var lines = rowShopLines(row);
    var onList = lines.filter(shopHas).length;
    var all = onList === lines.length;
    var label = all
      ? 'On the shopping list'
      : shopAddLabel(lines.length);
    return '<button class="pantry-add-list" type="button"' +
        ' data-shop-book="' + row.bookKey + '"' +
        ' data-shop-page="' + esc(row.page.id) + '"' +
        ' data-shop-slug="' + esc(row.dish.slug) + '"' +
        ' aria-label="Add the ' + lines.length + ' missing ingredients for ' + esc(row.dish.name) + ' to the shopping list"' +
        (all ? ' disabled' : '') + '>' + label + '</button>';
  }

  function pantryEntries() {
    return loadPantry().map(pantryNormalise).filter(Boolean);
  }

  /* the one place ingredients are scored against the pantry. The ranking, the
     shopping list and a recipe page all come through here, so they agree. */
  function missingFromLines(lines, entries, factor) {
    var list = entries || pantryEntries();
    var missing = [];
    var covered = 0;

    (lines || []).forEach(function (part) {
      var tokens = pantryTokens(part.i);
      var kept = list.some(function (entry) { return pantryCovers(entry, tokens); });
      if (kept) covered++;
      else missing.push(ingredientText(part, factor));
    });

    return { missing: missing, covered: covered, total: (lines || []).length };
  }

  /* every book recipe scored against the pantry: fewest missing first */
  function rankByPantry() {
    var entries = pantryEntries();
    var rows = [];

    eachBookDish(function (dish, page, bookKey) {
      var score = missingFromLines(dish.ingredients, entries);
      rows.push({
        dish: dish, page: page, bookKey: bookKey,
        missing: score.missing, covered: score.covered, total: score.total
      });
    });

    rows.sort(function (a, b) {
      if (a.missing.length !== b.missing.length) return a.missing.length - b.missing.length;
      if (b.covered !== a.covered) return b.covered - a.covered;
      if (a.total !== b.total) return a.total - b.total;
      return a.dish.name < b.dish.name ? -1 : 1;
    });

    return rows;
  }

  function pantryChipsHTML() {
    var entries = loadPantry();
    if (!entries.length) return '<p class="small-note" id="pantryEmptyNote">Nothing yet &mdash; tick a staple or add your own.</p>';
    return entries.map(function (entry) {
      return '<span class="pantry-chip">' + esc(entry) +
          '<button type="button" data-remove="' + esc(entry) + '" aria-label="Remove ' + esc(entry) + '">&times;</button></span>';
    }).join('');
  }

  function pantryRowHTML(row, index) {
    var ready = row.missing.length === 0;
    var meta = esc(row.bookKey === 'india' ? row.page.state : row.page.country) + ' &middot; ' + esc(row.dish.kind) +
      ' &middot; ' + row.covered + ' of ' + row.total + ' in the pantry';

    return '<li class="pantry-row">' +
        '<span class="pantry-rank">' + (index + 1) + '</span>' +
        '<div class="pantry-body">' +
          '<a class="pantry-name" href="' + bookRecipeHref(row.bookKey, row.page.id, row.dish.slug) + '">' + esc(row.dish.name) + '</a>' +
          '<p class="pantry-meta">' + meta + '</p>' +
          (ready
            ? '<p class="pantry-missing">Every ingredient is in your list.</p>'
            : '<p class="pantry-missing">Missing: ' + esc(rowShopLines(row).slice(0, 4).join(', ')) +
                (row.missing.length > 4 ? ' and ' + (row.missing.length - 4) + ' more' : '') + '</p>') +
          (ready ? '' : shopButtonHTML(row)) +
          weekPlanButtonHTML(row) +
        '</div>' +
        '<span class="pantry-badge' + (ready ? ' pantry-badge--ready' : '') + '">' +
          (ready ? 'Ready to cook' : row.missing.length + ' missing') +
        '</span>' +
      '</li>';
  }

  function paintPantryResults() {
    var list = document.getElementById('pantryList');
    if (!list) return;

    var rows = rankByPantry();
    var shown = rows.slice(0, PANTRY_SHOWN);
    var ready = rows.filter(function (row) { return row.missing.length === 0; }).length;
    var ticking = loadPantry().length > 0;

    list.innerHTML = shown.map(pantryRowHTML).join('');

    var count = document.getElementById('pantryCount');
    if (count) {
      if (!ticking) count.textContent = 'Nothing ticked yet, so these are simply the shortest recipes in the books.';
      else if (ready) count.textContent = ready + (ready === 1 ? ' recipe needs nothing more' : ' recipes need nothing more') + ' \u00b7 closest ' + shown.length + ' of ' + rows.length;
      else count.textContent = 'Closest ' + shown.length + ' of ' + rows.length + ' recipes';
    }
  }

  function paintPantryChecks() {
    var chips = document.getElementById('pantryChips');
    if (chips) chips.innerHTML = pantryChipsHTML();

    var boxes = document.querySelectorAll('[data-staple]');
    for (var i = 0; i < boxes.length; i++) boxes[i].checked = pantryHas(boxes[i].getAttribute('data-staple'));
  }

  function refreshPantry() {
    paintPantryChecks();
    paintPantryResults();
  }

  function renderPantry() {
    var staples = pantryStaples();

    app.innerHTML =
      topBar('pantry') +
      '<div class="site" id="main" role="main" tabindex="-1">' +
        '<header class="page-head">' +
          '<p class="eyebrow">The pantry</p>' +
          '<h1>Cook what is already in the kitchen</h1>' +
          '<p class="page-lede">Tick the staples you keep or type anything else. The two books are ranked by how few ingredients stand between you and dinner.</p>' +
        '</header>' +
        '<div class="pantry">' +
          '<div class="pantry-side">' +
          '<section class="pantry-tools">' +
            '<h2 class="block-title">In the kitchen</h2>' +
            '<form class="pantry-add" id="pantryForm">' +
              '<label class="tool-label" for="pantryInput">Add an ingredient</label>' +
              '<div class="pantry-add-row">' +
                '<input class="field-input" id="pantryInput" type="text" autocomplete="off" placeholder="paneer, curry leaves, tamarind">' +
                '<button class="btn btn--small btn--primary" type="submit">Add</button>' +
              '</div>' +
            '</form>' +
            '<div class="pantry-chips" id="pantryChips">' + pantryChipsHTML() + '</div>' +
            '<fieldset class="pantry-staples">' +
              '<legend class="tool-label">Common ingredients</legend>' +
              '<div class="pantry-staple-grid">' + staples.map(function (staple) {
                return '<label class="pantry-staple"><input type="checkbox" data-staple="' + esc(staple) + '"' +
                  (pantryHas(staple) ? ' checked' : '') + '> <span>' + esc(staple) + '</span></label>';
              }).join('') + '</div>' +
            '</fieldset>' +
            '<button class="link" type="button" id="pantryClear">Clear the pantry</button>' +
          '</section>' +
          '<section class="pantry-tools pantry-shop" aria-labelledby="shopTitle">' +
            '<div class="pantry-shop-head">' +
              '<h2 class="block-title" id="shopTitle">Shopping list</h2>' +
              '<span class="pantry-shop-count" id="shopCount"></span>' +
            '</div>' +
            '<ul class="shop-list" id="shopList">' + shopListHTML() + '</ul>' +
            '<p class="small-note shop-note">The order links open that shop\u2019s own search. Cook-ad takes no order and no payment.</p>' +
            '<button class="link" type="button" id="shopClear">Clear the list</button>' +
          '</section>' +
          '</div>' +
          '<section class="pantry-results">' +
            '<div class="pantry-results-head">' +
              '<h2 class="block-title">Closest recipes</h2>' +
              '<p class="small-note" id="pantryCount"></p>' +
            '</div>' +
            '<p class="pantry-status" id="pantryStatus" role="status" tabindex="-1"></p>' +
            '<ol class="pantry-list" id="pantryList"></ol>' +
          '</section>' +
        '</div>' +
        '<p class="page-foot"><a class="back" href="#/">&larr; Back to the dishes</a></p>' +
      '</div>';

    wireTopBar();
    paintPantryResults();
    paintShop();

    var form = document.getElementById('pantryForm');
    var input = document.getElementById('pantryInput');
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      if (pantryAdd(input.value)) {
        input.value = '';
        refreshPantry();
      }
      input.focus();
    });

    document.getElementById('pantryChips').addEventListener('click', function (event) {
      var button = event.target.closest('[data-remove]');
      if (!button) return;
      pantryRemove(button.getAttribute('data-remove'));
      refreshPantry();
    });

    document.querySelector('.pantry-staple-grid').addEventListener('change', function (event) {
      var box = event.target;
      if (!box || !box.hasAttribute('data-staple')) return;
      var staple = box.getAttribute('data-staple');
      if (box.checked) pantryAdd(staple);
      else pantryRemove(staple);
      refreshPantry();
    });

    document.getElementById('pantryClear').addEventListener('click', function () {
      pantry = [];
      savePantry();
      refreshPantry();
    });

    /* a row's missing ingredients go on the list in one press */
    document.getElementById('pantryList').addEventListener('click', function (event) {
      var planButton = event.target.closest('[data-plan-book]');
      if (planButton) {
        var planned = planButton.getAttribute('data-plan-book');
        var plannedPage = planButton.getAttribute('data-plan-page');
        var plannedSlug = planButton.getAttribute('data-plan-slug');
        var put = weekAdd(planned, plannedPage, plannedSlug);

        paintPantryResults();

        var planStatus = document.getElementById('pantryStatus');
        if (planStatus) {
          planStatus.innerHTML = (put
            ? 'Added to the week plan. '
            : 'That dish is already in the week plan. ') +
            '<a class="inline-link" href="#/week">See the week plan</a>';
        }

        var plannedAgain = document.querySelector('[data-plan-book="' + planned + '"][data-plan-page="' + plannedPage + '"][data-plan-slug="' + plannedSlug + '"]');
        if (plannedAgain && !plannedAgain.disabled) plannedAgain.focus();
        else if (planStatus) planStatus.focus();
        return;
      }

      var button = event.target.closest('[data-shop-book]');
      if (!button) return;

      var row = findPantryRow(button.getAttribute('data-shop-book'), button.getAttribute('data-shop-page'), button.getAttribute('data-shop-slug'));
      if (!row) return;

      var added = 0;
      rowShopLines(row).forEach(function (line) { if (shopAdd(line)) added++; });

      paintShop();
      paintPantryResults();

      var status = document.getElementById('pantryStatus');
      if (status) {
        status.textContent = added
          ? added + (added === 1 ? ' ingredient' : ' ingredients') + ' added to your shopping list.'
          : 'Those ingredients are already on your list.';
      }

      /* the row is redrawn, so put the keyboard back on it */
      var again = document.querySelector('[data-shop-book="' + row.bookKey + '"][data-shop-page="' + row.page.id + '"][data-shop-slug="' + row.dish.slug + '"]');
      if (again && !again.disabled) again.focus();
      else if (status) status.focus();
    });

    /* a tick marks a line as bought; the line stays until it is removed */
    document.getElementById('shopList').addEventListener('change', function (event) {
      var box = event.target.closest('[data-shop-tick]');
      if (!box) return;
      shopTick(box.getAttribute('data-shop-tick'));
      var row = box.closest('.shop-item');
      if (row) row.classList.toggle('shop-item--done', box.checked);
      paintShopCount();
    });

    document.getElementById('shopList').addEventListener('click', function (event) {
      var button = event.target.closest('[data-shop-remove]');
      if (!button) return;
      shopRemove(button.getAttribute('data-shop-remove'));
      paintShop();
      paintPantryResults();
    });

    document.getElementById('shopClear').addEventListener('click', function () {
      var before = loadShop();
      shop = [];
      saveShop();
      shopDone = [];
      saveShopDone();
      paintShop();
      paintPantryResults();

      setUndo('shop', before);
      var status = document.getElementById('pantryStatus');
      if (status) {
        status.innerHTML = 'Shopping list cleared.' + undoLink();
        status.focus();
      }
    });
  }

  /* ---------- the week plan ----------
     A Sunday job: pick a few dinners, set the servings for each, and the
     pantry matcher's missing lines become one list to shop from. Nothing new
     is authored: the plan stores book recipe references, and its list comes
     from the same missingFromLines() the pantry and a recipe page use. */

  var WEEK_KEY = 'cookad.week.v1';
  var WEEK_LAST_KEY = 'cookad.week.last.v1';
  var WEEK_PICK_SHOWN = 8;
  var WEEK_ROOM = 7;
  var weekPlan = null;

  /* the plan a shared link last put in the address. A link is read once: after
     that the address follows the plan, so a reload never undoes an edit. */
  var weekLinkApplied = null;

  /* a stored plan, checked against the books: a recipe that is not there is
     dropped, and a size out of range falls back to the recipe's own */
  function readWeekStored(raw) {
    var out = [];
    if (!Array.isArray(raw)) return out;

    raw.forEach(function (entry) {
      var ref = entry && findBookRecipe(entry.bookKey, entry.page, entry.slug);
      if (!ref) return;
      var serves = Number(entry.serves);
      out.push({
        bookKey: entry.bookKey, page: entry.page, slug: entry.slug,
        serves: serves >= SERVE_MIN && serves <= SERVE_MAX ? serves : ref.dish.serves
      });
    });

    return out;
  }

  function loadWeek() {
    if (weekPlan) return weekPlan;
    weekPlan = [];
    try { weekPlan = readWeekStored(JSON.parse(localStorage.getItem(WEEK_KEY))); } catch (e) {}
    return weekPlan;
  }

  function saveWeek() {
    try {
      localStorage.setItem(WEEK_KEY, JSON.stringify(loadWeek().map(function (item) {
        return { bookKey: item.bookKey, page: item.page, slug: item.slug, serves: item.serves };
      })));
    } catch (e) {}
    weekSyncAddress();
  }

  /* once the address carries a plan, it keeps carrying the current one, so
     an add, a remove or a size change is what a reload brings back */
  function weekSyncAddress() {
    if (location.hash.indexOf('#/week/') !== 0) return;

    var next = loadWeek().length ? weekShareHash() : '#/week';
    if (next === location.hash) return;

    weekLinkApplied = next.replace(/^#\/week\//, '');
    history.replaceState(null, '', next);
  }

  /* the plan that a clear or a shared link replaces. It is kept, so the same
     dinners can be planned again in one press instead of picked again. */
  function rememberWeek(items) {
    var keep = [];
    (items || []).forEach(function (item) {
      if (!findBookRecipe(item.bookKey, item.page, item.slug)) return;
      keep.push({ bookKey: item.bookKey, page: item.page, slug: item.slug, serves: item.serves });
    });
    if (!keep.length) return;
    try { localStorage.setItem(WEEK_LAST_KEY, JSON.stringify(keep.slice(0, WEEK_ROOM))); } catch (e) {}
  }

  function loadWeekLast() {
    var last = [];
    try { last = readWeekStored(JSON.parse(localStorage.getItem(WEEK_LAST_KEY))); } catch (e) {}
    return last.slice(0, WEEK_ROOM);
  }

  /* the last plan back, in the order it was cooked */
  function weekRestoreLast() {
    var last = loadWeekLast();
    if (!last.length) return 0;
    weekPlan = last;
    saveWeek();
    return weekPlan.length;
  }

  function weekFind(bookKey, pageId, slug) {
    var list = loadWeek();
    for (var i = 0; i < list.length; i++) {
      if (list[i].bookKey === bookKey && list[i].page === pageId && list[i].slug === slug) return list[i];
    }
    return null;
  }

  function weekAdd(bookKey, pageId, slug) {
    var ref = findBookRecipe(bookKey, pageId, slug);
    if (!ref || weekFind(bookKey, pageId, slug)) return false;

    /* a size already picked on the recipe page is the size the plan starts at */
    var picked = state.servings[bookRecipeKey(bookKey, pageId, slug)];

    loadWeek().push({
      bookKey: bookKey, page: pageId, slug: slug,
      serves: picked || ref.dish.serves
    });
    saveWeek();
    return true;
  }

  function weekRemove(bookKey, pageId, slug) {
    weekPlan = loadWeek().filter(function (item) {
      return !(item.bookKey === bookKey && item.page === pageId && item.slug === slug);
    });
    saveWeek();
  }

  function weekSetServes(bookKey, pageId, slug, delta) {
    var item = weekFind(bookKey, pageId, slug);
    if (!item) return;
    item.serves = Math.max(SERVE_MIN, Math.min(SERVE_MAX, item.serves + delta));
    saveWeek();
  }

  /* the recipe page moves the plan's size too, so a dinner never has two */
  function weekSetServesTo(key, serves) {
    var item = weekItemForKey(key);
    if (!item) return;
    item.serves = Math.max(SERVE_MIN, Math.min(SERVE_MAX, Number(serves) || item.serves));
    saveWeek();
  }

  /* snacks, sweets and drinks are not a meal to plan; a breakfast is */
  function weekDinner(dish) {
    return ['Snack', 'Sweet', 'Drink'].indexOf(dish.kind) < 0;
  }

  function weekBreakfast(dish) {
    return dish.kind === 'Breakfast';
  }

  /* dinners first, breakfasts after them. The order inside each group stays
     as it came, so the books, the pages and the search ranks are kept. */
  function weekDinnerFirst(entries) {
    return entries
      .map(function (entry, index) { return { entry: entry, index: index }; })
      .sort(function (a, b) {
        var meal = (weekBreakfast(a.entry.dish) ? 1 : 0) - (weekBreakfast(b.entry.dish) ? 1 : 0);
        return meal || a.index - b.index;
      })
      .map(function (row) { return row.entry; });
  }

  /* the pantry ranks dishes but cannot pass one on; this button does */
  function weekPlanButtonHTML(row) {
    if (!weekDinner(row.dish)) return '';

    var inPlan = weekFind(row.bookKey, row.page.id, row.dish.slug);
    var name = esc(row.dish.name);

    return '<button class="pantry-add-list pantry-plan" type="button"' +
        ' data-plan-book="' + row.bookKey + '"' +
        ' data-plan-page="' + esc(row.page.id) + '"' +
        ' data-plan-slug="' + esc(row.dish.slug) + '"' +
        ' aria-label="' + (inPlan
          ? name + ' is in the week plan'
          : 'Add ' + name + ' to the week plan') + '"' +
        (inPlan ? ' disabled' : '') + '>' +
        (inPlan ? 'In the week plan' : 'Plan this dish') +
      '</button>';
  }

  /* the timers the method names, added up: a rough length for a weeknight.
     Prep that the prose does not time is not guessed at. */
  function minutesText(dish) {
    var seconds = 0;
    (dish.steps || []).forEach(function (step) { if (step.timer) seconds += step.timer; });
    if (!seconds) return '';
    return ' &middot; ' + Math.max(1, Math.round(seconds / 60)) + ' min of timers';
  }

  /* water and a “to serve” line are not things to buy, so the week list and
     its count leave them out. Tamarind water and rose water are still bought. */
  function weekNotBought(part) {
    var item = pantryNormalise(part.i);
    if (/^(?:(?:warm|hot|cold|chilled|boiling|rice)\s+)*water$/.test(item)) return true;
    var amount = String(part.q || '').trim().toLowerCase();
    if (amount === 'to serve' || amount.indexOf('to serve ') === 0) return true;
    return /^to serve\b/.test(item);
  }

  /* every ingredient of the plan that the pantry does not cover and that is
     a thing to buy, with the amount for that dish's chosen servings */
  function weekMissingParts() {
    var entries = pantryEntries();
    var parts = [];

    loadWeek().forEach(function (item) {
      var ref = findBookRecipe(item.bookKey, item.page, item.slug);
      if (!ref) return;
      var factor = item.serves / ref.dish.serves;
      ref.dish.ingredients.forEach(function (part) {
        if (weekNotBought(part)) return;
        var tokens = pantryTokens(part.i);
        if (entries.some(function (entry) { return pantryCovers(entry, tokens); })) return;
        parts.push({
          dish: ref.dish.name,
          q: factor !== 1 ? scaleQty(part.q, factor) : part.q,
          i: part.i
        });
      });
    });

    return parts;
  }

  /* “1 ½ cup”, “2 cups”, “4”: the number and the unit, so two dinners that
     need the same thing can be added up */
  function weekQty(q) {
    var m = /^(?:(\d+)\s+(\d+)\s*\/\s*(\d+)|(\d+)\s+([½⅓⅔¼¾⅛⅜⅝⅞])|(\d+)\s*\/\s*(\d+)|(\d+(?:[.,]\d+)?)|([½⅓⅔¼¾⅛⅜⅝⅞]))\s*([A-Za-z]+)?$/
      .exec(String(q || '').trim());
    if (!m) return null;

    var value = 0;
    if (m[1]) value = Number(m[1]) + Number(m[2]) / Number(m[3]);
    else if (m[4]) value = Number(m[4]) + FRACTIONS_IN[m[5]];
    else if (m[6]) value = Number(m[6]) / Number(m[7]);
    else if (m[8]) value = parseFloat(m[8].replace(',', '.'));
    else if (m[9]) value = FRACTIONS_IN[m[9]];

    if (!value || isNaN(value)) return null;
    return { value: value, unit: m[10] || '' };
  }

  var WEEK_COUNTABLE = {
    cup: 1, clove: 1, slice: 1, handful: 1, pinch: 1, bunch: 1,
    sprig: 1, can: 1, tin: 1, packet: 1, piece: 1, sheet: 1, stalk: 1, head: 1,
    pod: 1, strip: 1, cube: 1
  };

  function weekUnitText(unit, value) {
    if (!unit || value <= 1) return unit;
    var base = unit.toLowerCase().replace(/s$/, '');
    if (base === 'leaf') return 'leaves';
    return WEEK_COUNTABLE[base] ? base + 's' : unit;
  }

  /* one row per thing to buy. Two dinners that need the same item share a row;
     when their amounts share a unit they are added up, otherwise both amounts
     are shown, so the list never guesses. */
  function weekShopping() {
    var groups = [];

    weekMissingParts().forEach(function (part) {
      var name = pantryNormalise(part.i);
      if (!name) return;

      var group = null;
      for (var i = 0; i < groups.length; i++) {
        if (phraseSame(groups[i].name, name)) { group = groups[i]; break; }
      }
      if (!group) {
        group = { name: name, parts: [], dishes: [] };
        groups.push(group);
      }

      /* every dinner's amount counts, even when two read the same: two
         teaspoons in two dinners are two teaspoons to buy */
      group.parts.push(part);
      if (group.dishes.indexOf(part.dish) < 0) group.dishes.push(part.dish);
    });

    return groups.map(function (group) {
      return { line: weekMergeLine(group.parts), dishes: group.dishes };
    });
  }

  /* one line for one thing to buy: added up when the amounts share a unit,
     both amounts shown when they do not, so nothing is guessed */
  function weekMergeLine(parts) {
    var qtys = parts.map(function (part) { return weekQty(part.q); });
    var unit = null;
    var canSum = parts.length > 1;

    if (canSum) {
      qtys.forEach(function (qty) {
        if (!qty) { canSum = false; return; }
        var base = qty.unit.toLowerCase().replace(/s$/, '');
        if (unit === null) unit = base;
        else if (unit !== base) canSum = false;
      });
    }

    if (canSum) {
      var total = qtys.reduce(function (sum, qty) { return sum + qty.value; }, 0);
      var unitText = weekUnitText(qtys[0].unit, total);
      return formatAmount(total) + (unitText ? ' ' + unitText : '') + ' ' + parts[0].i;
    }
    if (parts.length === 1) return ingredientText(parts[0]);
    return parts.map(function (part) { return ingredientText(part); }).join(' + ');
  }

  function weekPickRowHTML(entry) {
    var inPlan = weekFind(entry.bookKey, entry.page.id, entry.dish.slug);
    var where = entry.bookKey === 'india'
      ? (entry.page.state || entry.page.id)
      : (entry.page.country || entry.page.id);

    return '<li class="week-pick">' +
        '<div class="week-pick-body">' +
          '<a class="pantry-name" href="' + bookRecipeHref(entry.bookKey, entry.page.id, entry.dish.slug) + '">' + esc(entry.dish.name) + '</a>' +
          '<p class="pantry-meta">' + esc(where) + ' &middot; ' + esc(entry.dish.kind) + ' &middot; serves ' + entry.dish.serves + minutesText(entry.dish) + '</p>' +
        '</div>' +
        '<button class="pantry-add-list" type="button"' +
          ' data-week-add="' + entry.bookKey + '"' +
          ' data-week-page="' + esc(entry.page.id) + '"' +
          ' data-week-slug="' + esc(entry.dish.slug) + '"' +
          ' aria-label="Add ' + esc(entry.dish.name) + ' to the week plan"' +
          (inPlan ? ' disabled' : '') + '>' + (inPlan ? 'In the plan' : 'Add') + '</button>' +
      '</li>';
  }

  /* the books divided into their pages, for the region picker */
  function bookRegionOptions() {
    return ['india', 'world'].map(function (bookKey) {
      var book = BOOKS[bookKey];
      return '<optgroup label="' + esc(bookKey === 'india' ? 'India' : 'The world') + '">' + book.items.map(function (page) {
        return '<option value="' + bookKey + '/' + esc(page.id) + '">' + esc(book.title(page)) + '</option>';
      }).join('') + '</optgroup>';
    }).join('');
  }

  function weekFilterValue() {
    var book = document.getElementById('weekBook');
    var region = document.getElementById('weekRegion');
    return { book: book ? book.value : '', region: region ? region.value : '' };
  }

  /* both books, narrowed by the book and the region, dinners first and
     breakfasts after them */
  function weekPickEntries(query) {
    var filter = weekFilterValue();
    function keep(entry) {
      if (!weekDinner(entry.dish)) return false;
      if (filter.book && entry.bookKey !== filter.book) return false;
      if (filter.region && filter.region !== entry.bookKey + '/' + entry.page.id) return false;
      return true;
    }

    var value = String(query || '').trim();
    if (value) {
      return weekDinnerFirst(searchBooks(value).map(function (result) { return result.entry; }).filter(keep));
    }
    return weekDinnerFirst(searchIndexOnce().filter(keep));
  }

  function paintWeekPicks(query) {
    var list = document.getElementById('weekPicks');
    var note = document.getElementById('weekPickCount');
    if (!list) return;

    var value = String(query || '').trim();
    var all = weekPickEntries(value);
    var picks = all.slice(0, WEEK_PICK_SHOWN);

    list.innerHTML = picks.length
      ? picks.map(weekPickRowHTML).join('')
      : '<li class="shop-empty">No recipe matches that. Try another word, or another region.</li>';

    if (note) {
      var filter = weekFilterValue();
      if (value) {
        note.textContent = all.length
          ? all.length + (all.length === 1 ? ' recipe matches' : ' recipes match') + ' \u201c' + value + '\u201d.'
          : '';
      } else if (filter.book || filter.region) {
        note.textContent = all.length
          ? all.length + (all.length === 1 ? ' recipe' : ' recipes') + ' under that filter.'
          : 'No recipe under that filter. Try another region.';
      } else {
        note.textContent = 'Dinners first, then breakfasts. Type a dish, or pick a region.';
      }
    }

    /* one press plans the region or the search, up to a week */
    var addAll = document.getElementById('weekAddAll');
    if (addAll) {
      var fresh = all.filter(function (entry) {
        return !weekFind(entry.bookKey, entry.page.id, entry.dish.slug);
      });
      var room = Math.max(0, WEEK_ROOM - loadWeek().length);
      var count = Math.min(fresh.length, room);
      addAll.hidden = !count;
      addAll.disabled = !count;
      addAll.textContent = count === 1 ? 'Add this dish' : 'Add these ' + count + ' dishes';
    }
  }

  function weekRowHTML(item, index) {
    var ref = findBookRecipe(item.bookKey, item.page, item.slug);
    if (!ref) return '';
    var where = item.bookKey === 'india'
      ? (ref.page.state || ref.page.id)
      : (ref.page.country || ref.page.id);
    var name = esc(ref.dish.name);

    return '<li class="week-row">' +
        '<div class="week-row-body">' +
          '<a class="pantry-name" href="' + bookRecipeHref(item.bookKey, item.page, item.slug) + '">' + name + '</a>' +
          '<p class="pantry-meta">' + esc(where) + ' &middot; ' + esc(ref.dish.kind) + minutesText(ref.dish) + '</p>' +
        '</div>' +
        '<div class="servings week-servings" role="group" aria-label="Servings for ' + name + '">' +
          '<span class="servings-label">Servings</span>' +
          '<button class="servings-btn" type="button" data-week-serve="-1" data-week-index="' + index + '" aria-label="One fewer serving of ' + name + '"' +
            (item.serves <= SERVE_MIN ? ' disabled' : '') + '>&minus;</button>' +
          '<output class="servings-value">' + item.serves + '</output>' +
          '<button class="servings-btn" type="button" data-week-serve="1" data-week-index="' + index + '" aria-label="One more serving of ' + name + '"' +
            (item.serves >= SERVE_MAX ? ' disabled' : '') + '>+</button>' +
        '</div>' +
        '<button class="shop-remove" type="button" data-week-remove="' + index + '" aria-label="Remove ' + name + ' from the week plan">&times;</button>' +
      '</li>';
  }

  function paintWeekPlan() {
    var list = document.getElementById('weekPlanList');
    if (!list) return;

    var items = loadWeek();
    list.innerHTML = items.length
      ? items.map(weekRowHTML).join('')
      : '<li class="shop-empty">Nothing in the week yet. Add a dish above.</li>';

    var clear = document.getElementById('weekClear');
    if (clear) clear.hidden = !items.length;

    /* the plan the last clear or link replaced, back in one press */
    var restore = document.getElementById('weekRestore');
    if (restore) {
      var last = loadWeekLast();
      restore.hidden = !last.length;
      if (last.length) {
        restore.textContent = last.length === 1
          ? 'Use last week\u2019s dish'
          : 'Use last week\u2019s ' + last.length + ' dishes';
      }
    }

    var count = document.getElementById('weekCount');
    if (count) {
      count.textContent = items.length
        ? items.length + (items.length === 1 ? ' dish' : ' dishes') + ' planned'
        : '';
    }

    /* one stepper for the whole week: it shows the first dinner's size */
    var all = document.getElementById('weekAllServes');
    if (all) all.textContent = items.length ? items[0].serves : '';

    var group = document.querySelector('.week-all');
    if (group) {
      group.hidden = !items.length;
      var base = items.length ? items[0].serves : 0;
      group.querySelectorAll('[data-week-all]').forEach(function (button) {
        var delta = Number(button.getAttribute('data-week-all'));
        button.disabled = delta < 0 ? base <= SERVE_MIN : base >= SERVE_MAX;
      });
    }
  }

  function weekShopHTML() {
    var planned = loadWeek().length > 0;
    var items = planned ? weekShopping() : [];

    if (!items.length) {
      return '<li class="shop-empty">' + (planned
        ? 'Every ingredient for the week is in your pantry, so there is nothing to buy.'
        : 'Add a dish to the week and its shopping goes here.') + '</li>';
    }

    return items.map(function (item) {
      return '<li class="shop-item">' +
          '<div class="shop-item-main"><span>' + esc(item.line) + '</span></div>' +
          '<p class="week-for">For ' + esc(item.dishes.join(', ')) + '</p>' +
          shopBuyHTML(item.line) +
        '</li>';
    }).join('');
  }

  function paintWeekShop() {
    var list = document.getElementById('weekShopList');
    if (!list) return;

    var planned = loadWeek().length > 0;
    var items = planned ? weekShopping() : [];
    list.innerHTML = weekShopHTML();

    var count = document.getElementById('weekShopCount');
    if (count) {
      count.textContent = items.length
        ? items.length + (items.length === 1 ? ' item' : ' items')
        : '';
    }

    var add = document.getElementById('weekShopAdd');
    if (add) {
      var all = items.length > 0 && items.every(function (item) { return shopHas(item.line); });
      add.hidden = !items.length;
      add.disabled = all;
      add.textContent = all ? 'On the shopping list' : shopAddLabel(items.length);
    }
  }

  /* a link another phone can open: the hash carries the dinners, their
     servings and nothing else, so the plan arrives as it was made */
  function weekShareHash() {
    return '#/week/' + loadWeek().map(function (item) {
      return item.bookKey + '~' + item.page + '~' + item.slug + '~' + item.serves;
    }).join(',');
  }

  function weekFromHash(text) {
    var link = String(text || '');
    if (!link || link === weekLinkApplied) return;
    weekLinkApplied = link;

    var next = [];
    var seen = {};

    link.split(',').forEach(function (piece) {
      var parts = piece.split('~');
      if (parts.length < 4) return;
      var ref = findBookRecipe(parts[0], parts[1], parts[2]);
      if (!ref) return;

      var key = bookRecipeKey(parts[0], parts[1], parts[2]);
      if (seen[key]) return;
      seen[key] = true;

      var serves = Number(parts[3]);
      next.push({
        bookKey: parts[0], page: parts[1], slug: parts[2],
        serves: serves >= SERVE_MIN && serves <= SERVE_MAX ? serves : ref.dish.serves
      });
    });

    if (!next.length) return;
    /* the plan the link replaces can be planned again in one press */
    rememberWeek(loadWeek());
    weekPlan = next.slice(0, WEEK_ROOM);
    saveWeek();
  }

  /* the dishes the pantry already gets closest to, dinners first */
  function paintWeekPantry() {
    var list = document.getElementById('weekPantry');
    var note = document.getElementById('weekPantryNote');
    if (!list) return;

    var ticking = pantryEntries().length > 0;
    var rows = weekDinnerFirst(rankByPantry().filter(function (row) { return weekDinner(row.dish); }));
    var shown = rows.slice(0, 5);

    list.innerHTML = shown.map(weekPickRowHTML).join('') ||
      '<li class="shop-empty">No recipe to suggest.</li>';

    if (note) {
      note.textContent = ticking
        ? 'The dishes your pantry gets closest to. Fewest missing ingredients first.'
        : 'Nothing ticked in the pantry yet, so these are the shortest dishes in the books. Tick your staples on the pantry page to change the order.';
    }
  }

  function renderWeek() {
    app.innerHTML =
      topBar('week') +
      '<div class="site" id="main" role="main" tabindex="-1">' +
        '<header class="page-head">' +
          '<p class="eyebrow">The week plan</p>' +
          '<h1>Shop once for the week\u2019s dinners</h1>' +
          '<p class="page-lede">Pick a few dinners, or a breakfast, and the servings you want for each. Dinners come first in the list. Every missing ingredient goes into one list, so Sunday\u2019s shop covers the week.</p>' +
        '</header>' +
        '<div class="week">' +
          '<div class="week-main">' +
            '<section class="week-card" aria-labelledby="weekPickTitle">' +
              '<h2 class="block-title" id="weekPickTitle">Pick a dish</h2>' +
              '<form class="search-bar week-search" id="weekForm" role="search">' +
                '<input class="field-input" id="weekInput" type="search" autocomplete="off" aria-label="Search dinner and breakfast recipes" placeholder="onigiri, dal, paneer">' +
                '<button class="btn btn--small btn--primary" type="submit">Search</button>' +
              '</form>' +
              '<div class="week-filters">' +
                '<label class="week-filter"><span class="tool-label">Book</span>' +
                  '<select class="field-input" id="weekBook">' +
                    '<option value="">Both books</option>' +
                    '<option value="india">India</option>' +
                    '<option value="world">The world</option>' +
                  '</select>' +
                '</label>' +
                '<label class="week-filter"><span class="tool-label">Region</span>' +
                  '<select class="field-input" id="weekRegion">' +
                    '<option value="">Any region</option>' +
                    bookRegionOptions() +
                  '</select>' +
                '</label>' +
              '</div>' +
              '<p class="small-note" id="weekPickCount" role="status"></p>' +
              '<ol class="week-picks" id="weekPicks"></ol>' +
              '<button class="btn btn--small btn--primary week-add-all" type="button" id="weekAddAll" hidden></button>' +
            '</section>' +
            '<section class="week-card" aria-labelledby="weekPantryTitle">' +
              '<h2 class="block-title" id="weekPantryTitle">From your pantry</h2>' +
              '<p class="small-note" id="weekPantryNote"></p>' +
              '<ol class="week-picks" id="weekPantry"></ol>' +
            '</section>' +
            '<section class="week-card week-plan-card" aria-labelledby="weekPlanTitle">' +
              '<h2 class="week-print-title">The week plan</h2>' +
              '<div class="week-plan-head">' +
                '<h2 class="block-title" id="weekPlanTitle">Your week</h2>' +
                '<span class="pantry-shop-count" id="weekCount"></span>' +
                '<div class="servings week-all" role="group" aria-label="Servings for every dish">' +
                  '<span class="servings-label">All dishes serve</span>' +
                  '<button class="servings-btn" type="button" data-week-all="-1" aria-label="One fewer serving for every dish">&minus;</button>' +
                  '<output class="servings-value" id="weekAllServes"></output>' +
                  '<button class="servings-btn" type="button" data-week-all="1" aria-label="One more serving for every dish">+</button>' +
                '</div>' +
                '<button class="link" type="button" id="weekClear">Clear the plan</button>' +
                '<button class="btn btn--small btn--ghost" type="button" id="weekPrint">Print this plan</button>' +
                '<button class="btn btn--small btn--ghost" type="button" id="weekShare">Copy the week\u2019s link</button>' +
                '<button class="btn btn--small btn--ghost" type="button" id="weekRestore" hidden></button>' +
              '</div>' +
              '<p class="week-status" id="weekStatus" role="status" tabindex="-1"></p>' +
              '<ol class="week-list" id="weekPlanList"></ol>' +
            '</section>' +
          '</div>' +
          '<section class="pantry-tools pantry-shop week-shop" aria-labelledby="weekShopTitle">' +
            '<div class="pantry-shop-head">' +
              '<h2 class="block-title" id="weekShopTitle">The week\u2019s shopping list</h2>' +
              '<span class="pantry-shop-count" id="weekShopCount"></span>' +
            '</div>' +
            '<ul class="shop-list" id="weekShopList"></ul>' +
            '<button class="btn btn--small btn--primary week-shop-add" type="button" id="weekShopAdd" hidden></button>' +
            '<p class="week-status" id="weekShopStatus" role="status" tabindex="-1"></p>' +
            '<p class="small-note shop-note">The order links open that shop\u2019s own search. Cook-ad takes no order and no payment.</p>' +
            '<p class="small-note">The list leaves out what your pantry already has. The <a class="inline-link" href="#/pantry">pantry page</a> prints its list as a shop sheet.</p>' +
          '</section>' +
        '</div>' +
        '<p class="page-foot"><a class="back" href="#/">&larr; Back to the dishes</a></p>' +
      '</div>';

    wireTopBar();
    paintWeekPicks('');
    paintWeekPantry();
    paintWeekPlan();
    paintWeekShop();

    var input = document.getElementById('weekInput');
    input.addEventListener('input', function () { paintWeekPicks(input.value); });

    ['weekBook', 'weekRegion'].forEach(function (id) {
      var select = document.getElementById(id);
      if (select) select.addEventListener('change', function () { paintWeekPicks(input.value); });
    });

    /* the region or the search, planned in one press */
    document.getElementById('weekAddAll').addEventListener('click', function () {
      var fresh = weekPickEntries(input.value).filter(function (entry) {
        return !weekFind(entry.bookKey, entry.page.id, entry.dish.slug);
      });
      var added = 0;
      for (var i = 0; i < fresh.length && loadWeek().length < WEEK_ROOM; i++) {
        if (weekAdd(fresh[i].bookKey, fresh[i].page.id, fresh[i].dish.slug)) added++;
      }

      paintWeekPicks(input.value);
      paintWeekPantry();
      paintWeekPlan();
      paintWeekShop();

      var status = document.getElementById('weekStatus');
      if (status) {
        status.textContent = added
          ? added + (added === 1 ? ' dish' : ' dishes') + ' added.' +
            (loadWeek().length >= WEEK_ROOM ? ' A week holds seven.' : '')
          : 'The week is full at seven dishes. Remove one to add another.';
        status.focus();
      }
    });

    document.querySelector('.week-all').addEventListener('click', function (event) {
      var button = event.target.closest('[data-week-all]');
      if (!button) return;

      var items = loadWeek();
      if (!items.length) return;

      var next = Math.max(SERVE_MIN, Math.min(SERVE_MAX, items[0].serves + Number(button.getAttribute('data-week-all'))));
      items.forEach(function (item) { item.serves = next; });
      saveWeek();

      paintWeekPlan();
      paintWeekShop();

      var status = document.getElementById('weekStatus');
      if (status) status.textContent = 'Every dish now serves ' + next + '.';

      var again = document.querySelector('[data-week-all="' + button.getAttribute('data-week-all') + '"]');
      if (again && !again.disabled) again.focus();
      else if (status) status.focus();
    });

    document.getElementById('weekForm').addEventListener('submit', function (event) {
      event.preventDefault();
      paintWeekPicks(input.value);
    });

    /* both lists add a dish the same way */
    function onWeekPickClick(event) {
      var button = event.target.closest('[data-week-add]');
      if (!button) return;

      var bookKey = button.getAttribute('data-week-add');
      var pageId = button.getAttribute('data-week-page');
      var slug = button.getAttribute('data-week-slug');

      if (weekAdd(bookKey, pageId, slug)) {
        var status = document.getElementById('weekStatus');
        if (status) status.textContent = 'Dish added to the week.';
      }

      paintWeekPicks(input.value);
      paintWeekPantry();
      paintWeekPlan();
      paintWeekShop();

      /* the button turns into “In the plan”; keep the keyboard on it */
      var again = document.querySelector('[data-week-add="' + bookKey + '"][data-week-page="' + pageId + '"][data-week-slug="' + slug + '"]');
      if (again && again.disabled) again.focus();
    }

    document.getElementById('weekPicks').addEventListener('click', onWeekPickClick);
    document.getElementById('weekPantry').addEventListener('click', onWeekPickClick);

    document.getElementById('weekPlanList').addEventListener('click', function (event) {
      var index = Number(event.target.getAttribute('data-week-index') || event.target.getAttribute('data-week-remove'));
      var item = loadWeek()[index];
      if (!item) return;

      var serveButton = event.target.closest('[data-week-serve]');
      if (serveButton) {
        var delta = Number(serveButton.getAttribute('data-week-serve'));
        weekSetServes(item.bookKey, item.page, item.slug, delta);
        paintWeekPlan();
        paintWeekShop();
        var row = document.querySelectorAll('#weekPlanList .week-row')[index];
        var nextButton = row && row.querySelector('[data-week-serve="' + delta + '"]');
        if (nextButton && !nextButton.disabled) nextButton.focus();
        else if (row) row.querySelector('[data-week-serve="' + (-delta) + '"]').focus();
        return;
      }

      var removeButton = event.target.closest('[data-week-remove]');
      if (removeButton) {
        weekRemove(item.bookKey, item.page, item.slug);
        paintWeekPicks(input.value);
        paintWeekPantry();
        paintWeekPlan();
        paintWeekShop();

        var status = document.getElementById('weekStatus');
        if (status) status.textContent = 'Dish removed from the week.';

        var putBack = document.querySelector('[data-week-add="' + item.bookKey + '"][data-week-page="' + item.page + '"][data-week-slug="' + item.slug + '"]');
        if (putBack) putBack.focus();
        else if (status) status.focus();
      }
    });

    document.getElementById('weekClear').addEventListener('click', function () {
      var before = loadWeek();
      rememberWeek(before);
      weekPlan = [];
      saveWeek();
      paintWeekPicks(input.value);
      paintWeekPantry();
      paintWeekPlan();
      paintWeekShop();

      setUndo('week', before);
      var status = document.getElementById('weekStatus');
      if (status) {
        status.innerHTML = 'Week plan cleared.' + undoLink();
        status.focus();
      }
    });

    document.getElementById('weekPrint').addEventListener('click', function () {
      window.print();
    });

    document.getElementById('weekRestore').addEventListener('click', function () {
      var count = weekRestoreLast();

      paintWeekPicks(input.value);
      paintWeekPantry();
      paintWeekPlan();
      paintWeekShop();

      var status = document.getElementById('weekStatus');
      if (status) {
        status.textContent = count
          ? (count === 1 ? 'Last week\u2019s dish is' : 'Last week\u2019s ' + count + ' dishes are') + ' back in the plan.'
          : 'There is no earlier plan to bring back.';
        status.focus();
      }
    });

    document.getElementById('weekShare').addEventListener('click', function () {
      var status = document.getElementById('weekStatus');
      if (!loadWeek().length) {
        if (status) status.textContent = 'Add a dinner first, then the link will carry it.';
        if (status) status.focus();
        return;
      }

      var hash = weekShareHash();
      /* the address bar keeps the link, so a reload does not lose the week */
      weekLinkApplied = hash.replace(/^#\/week\//, '');
      history.replaceState(null, '', hash);
      copyText(location.href).then(function () {
        if (status) status.textContent = 'Link copied. It carries this week\u2019s dinners and servings.';
        if (status) status.focus();
      }, function () {
        if (status) status.textContent = 'Copy the link from the address bar to share this week.';
        if (status) status.focus();
      });
    });

    document.getElementById('weekShopAdd').addEventListener('click', function () {
      var before = loadShop();
      var added = 0;
      weekShopping().forEach(function (item) { if (shopAdd(item.line)) added++; });
      paintWeekShop();

      if (added) setUndo('shop', before);

      var status = document.getElementById('weekShopStatus');
      if (status) {
        status.innerHTML = (added
          ? added + (added === 1 ? ' item' : ' items') + ' added to your shopping list. ' + undoLink() + ' '
          : 'Those items are already on your shopping list. ') +
          '<a class="inline-link" href="#/pantry">See the list</a>';
        status.focus();
      }
    });
  }

  /* ---------- search ----------
     One flat index over both books, built once. A recipe is found by its name,
     by an ingredient it uses, or by its page, so the reader does not need to
     know the state first. The ingredient words are the parsed items the pantry
     matcher already reads; nothing new is authored. */

  var SEARCH_SHOWN = 40;
  var searchIndex = null;

  function searchTokens(text) {
    return pantryNormalise(text).split(' ').filter(function (word) { return word.length > 1; });
  }

  function searchIndexOnce() {
    if (searchIndex) return searchIndex;
    searchIndex = [];

    eachBookDish(function (dish, page, bookKey) {
      var pageName = bookKey === 'india' ? (page.state || page.id) : (page.country || page.id);
      var group = BOOKS[bookKey].group(page);
      searchIndex.push({
        dish: dish,
        page: page,
        bookKey: bookKey,
        pageName: pageName,
        group: group,
        nameTokens: searchTokens(dish.name),
        itemTokens: searchTokens(dish.ingredients.map(function (part) { return part.i; }).join(' ')),
        pageTokens: searchTokens(pageName + ' ' + group + ' ' + dish.kind)
      });
    });

    return searchIndex;
  }

  /* an exact word, a plural, or (from four letters) the start of a longer
     word, so "sann" finds "sannas" but "goa" does not find "goat" */
  function searchWordHits(word, tokens) {
    return tokens.some(function (have) {
      return samePantryWord(word, have) || (word.length >= 4 && have.indexOf(word) === 0);
    });
  }

  function searchBooks(query) {
    var words = searchTokens(query);
    if (!words.length) return [];

    var results = [];

    searchIndexOnce().forEach(function (entry) {
      var score = 0;
      var inName = false;
      var inItems = false;
      var inPage = false;

      for (var i = 0; i < words.length; i++) {
        var word = words[i];
        if (searchWordHits(word, entry.nameTokens)) {
          score += 5;
          inName = true;
        } else if (searchWordHits(word, entry.itemTokens)) {
          score += 3;
          inItems = true;
        } else if (searchWordHits(word, entry.pageTokens)) {
          score += 1;
          inPage = true;
        } else {
          return;
        }
      }

      results.push({ entry: entry, score: score, inName: inName, inItems: inItems, inPage: inPage });
    });

    results.sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      return a.entry.dish.name < b.entry.dish.name ? -1 : 1;
    });

    return results;
  }

  function searchWhyText(result) {
    var where = [];
    if (result.inName) where.push('the name');
    if (result.inItems) where.push('the ingredients');
    if (result.inPage) where.push('the page');
    return where.join(' and ');
  }

  /* quiet leaves out the “Matches …” line: with nothing typed there is no
     word that matched, only the page the recipe sits on */
  function searchRowHTML(result, quiet) {
    var entry = result.entry;
    return '<li class="search-row">' +
        '<div class="search-body">' +
          '<a class="search-name" href="' + bookRecipeHref(entry.bookKey, entry.page.id, entry.dish.slug) + '">' + esc(entry.dish.name) + '</a>' +
          '<p class="search-meta">' + esc(entry.pageName) + ' &middot; ' + esc(entry.group) + ' &middot; ' + esc(entry.dish.kind) + '</p>' +
          (quiet ? '' : '<p class="search-why">Matches ' + searchWhyText(result) + '</p>') +
        '</div>' +
      '</li>';
  }

  /* the picker on its own: every recipe under it, by page and then by name.
     The index is copied first, so the week picker keeps its own order. */
  function searchFiltered() {
    return searchIndexOnce()
      .slice()
      .filter(function (entry) { return searchKeep(entry); })
      .sort(function (a, b) {
        if (a.pageName !== b.pageName) return a.pageName < b.pageName ? -1 : 1;
        return a.dish.name < b.dish.name ? -1 : 1;
      })
      .map(function (entry) { return { entry: entry, inName: false, inItems: false, inPage: true }; });
  }

  function paintSearch(query) {
    var list = document.getElementById('searchList');
    var status = document.getElementById('searchStatus');
    if (!list) return;

    var value = String(query || '').trim();
    var filter = searchFilterValue();
    var narrowed = !!(filter.book || filter.region);

    /* nothing typed: the picker on its own still shows its recipes, so the
       page is never an empty box under two set filters */
    if (!searchTokens(value).length) {
      if (!narrowed) {
        list.innerHTML = '';
        if (status) {
          status.textContent = value
            ? 'Type at least two letters of a dish, an ingredient or a page.'
            : 'Type a dish, an ingredient or a state to start.';
        }
        return;
      }

      var under = searchFiltered();
      var quiet = under.slice(0, SEARCH_SHOWN);
      list.innerHTML = quiet.map(function (result) { return searchRowHTML(result, true); }).join('');

      if (status) {
        status.textContent = under.length > quiet.length
          ? 'First ' + quiet.length + ' of ' + under.length + ' recipes under that filter.'
          : under.length + (under.length === 1 ? ' recipe' : ' recipes') + ' under that filter.';
      }
      return;
    }

    var results = searchBooks(value).filter(function (result) { return searchKeep(result.entry); });
    var shown = results.slice(0, SEARCH_SHOWN);
    list.innerHTML = shown.map(searchRowHTML).join('');
    if (!status) return;

    var tail = narrowed ? ' under that filter' : '';

    if (!results.length) {
      status.textContent = 'No recipe matches \u201c' + value + '\u201d' + tail + '.';
    } else if (results.length > shown.length) {
      status.textContent = 'First ' + shown.length + ' of ' + results.length + ' recipes match \u201c' + value + '\u201d' + tail + '.';
    } else {
      status.textContent = results.length + (results.length === 1 ? ' recipe matches \u201c' : ' recipes match \u201c') + value + '\u201d' + tail + '.';
    }
  }

  /* the same two narrowings the week picker has, so a search for “dal” can
     be kept to one book or one state instead of both books at once */
  function searchFilterValue() {
    var book = document.getElementById('searchBook');
    var region = document.getElementById('searchRegion');
    return { book: book ? book.value : '', region: region ? region.value : '' };
  }

  function searchKeep(entry) {
    var filter = searchFilterValue();
    if (filter.book && entry.bookKey !== filter.book) return false;
    if (filter.region && filter.region !== entry.bookKey + '/' + entry.page.id) return false;
    return true;
  }

  function renderSearch(query) {
    var value = query || '';

    app.innerHTML =
      topBar('search') +
      '<div class="site" id="main" role="main" tabindex="-1">' +
        '<header class="page-head">' +
          '<p class="eyebrow">Search</p>' +
          '<h1>Find a recipe</h1>' +
          '<p class="page-lede">Type a dish, an ingredient or a state. Both books are searched by name, by what a recipe uses and by its page, so you do not have to know the state first.</p>' +
        '</header>' +
        '<form class="search-bar" id="searchForm" role="search">' +
          '<input class="field-input" id="searchInput" type="search" autocomplete="off" aria-label="Search the recipes" placeholder="sannas, tamarind, Goa" value="' + esc(value) + '">' +
          '<button class="btn btn--small btn--primary" type="submit">Search</button>' +
        '</form>' +
        '<div class="week-filters search-filters">' +
          '<label class="week-filter"><span class="tool-label">Book</span>' +
            '<select class="field-input" id="searchBook">' +
              '<option value="">Both books</option>' +
              '<option value="india">India</option>' +
              '<option value="world">The world</option>' +
            '</select>' +
          '</label>' +
          '<label class="week-filter"><span class="tool-label">Region</span>' +
            '<select class="field-input" id="searchRegion">' +
              '<option value="">Any region</option>' +
              bookRegionOptions() +
            '</select>' +
          '</label>' +
        '</div>' +
        '<p class="search-status" id="searchStatus" role="status"></p>' +
        '<ol class="search-list" id="searchList"></ol>' +
        '<p class="page-foot"><a class="back" href="#/india">&larr; India by state</a> &middot; <a class="back" href="#/world">World by country &rarr;</a></p>' +
      '</div>';

    wireTopBar();
    paintSearch(value);

    var form = document.getElementById('searchForm');
    var input = document.getElementById('searchInput');
    if (!form || !input) return;

    /* the address names what is being searched, without a re-render */
    function syncHash() {
      var typed = input.value.trim();
      var href = '#/search' + (typed ? '/' + encodeURIComponent(typed) : '');
      if (location.hash !== href) history.replaceState(null, '', href);
    }

    input.addEventListener('input', function () {
      syncHash();
      paintSearch(input.value);
    });

    ['searchBook', 'searchRegion'].forEach(function (id) {
      var select = document.getElementById(id);
      if (select) select.addEventListener('change', function () { paintSearch(input.value); });
    });

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      syncHash();
      paintSearch(input.value);
    });

    input.focus();
  }

  /* ---------- about / vision / contact / feedback ---------- */

  function pageShell(active, eyebrow, title, lede, body) {
    return topBar(active) +
      '<div class="site" id="main" role="main" tabindex="-1">' +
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
        '<h2>India first</h2>' +
        '<p>The Indian kitchen is the heart of this book: 36 states and union territories, ten recipes on every page, from a Kerala breakfast to a Goan dinner. Dishes are labelled by state or region rather than called &ldquo;authentic&rdquo; &mdash; there is no single true version of a dish, only the one a cook learned.</p>' +
        '<h2>Then the world</h2>' +
        '<p>Twelve more kitchens sit beside it &mdash; China, Thailand, Tunisia, Mexico, Italy, South Korea, Nigeria and others &mdash; in the same short form, so an Indian cook can try a neighbour\u2019s dinner without a project.</p>' +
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

  /* a route change must also name the page and take the keyboard to it,
     otherwise a screen reader is left on the old page and the tab order
     starts again at the top of the bar */
  function afterRoute(firstRun) {
    if (document.querySelector('.cook')) return;   /* cook mode names and focuses itself */

    var h1 = app.querySelector('h1');
    /* innerText keeps the space a <br> stands for, textContent does not */
    var name = h1 ? (h1.innerText || h1.textContent || '').replace(/\s+/g, ' ').trim() : '';
    document.title = name ? name + ' \u00b7 ' + BASE_TITLE : BASE_TITLE;

    if (firstRun || routeKeepsScroll) {
      routeKeepsScroll = false;
      return;
    }
    if (document.activeElement !== document.body) return;   /* a render took focus itself */
    if (!h1) return;

    h1.setAttribute('tabindex', '-1');
    h1.focus();
  }

  function route() {
    var firstRun = !rendered;
    dispatchRoute();
    rendered = true;
    afterRoute(firstRun);
  }

  function dispatchRoute() {
    var hash = location.hash.replace(/^#\/?/, '');
    var parts = hash.split('/').filter(Boolean);

    /* an anchor change on the book page already on screen is only a jump:
       nothing is re-rendered, so the page-turn animation does not replay */
    if (lastBookHash && !parts[2] && (parts[0] === 'india' || parts[0] === 'world')) {
      var jumpSegment = (parts[1] || '').split('~');
      var jumpHref = '#/' + parts[0] + '/' + jumpSegment[0];
      var jumpSection = jumpSegment[1] ? document.getElementById(jumpSegment[1]) : null;
      if (jumpSection && jumpHref === lastBookHash) {
        jumpToDish(jumpHref, jumpSection);
        return;
      }
    }

    stopTimer();
    if (keyHandler) {
      document.removeEventListener('keydown', keyHandler);
      keyHandler = null;
    }

    if (lastBookHash) {
      bookScroll[lastBookHash] = window.scrollY;
      lastBookHash = null;
    }

    if (parts[0] === 'dish' && byId(parts[1])) {
      renderDish(parts[1]);
      return;
    }

    if (parts[0] === 'cook') {
      var cookRef = (parts[1] === 'india' || parts[1] === 'world')
        ? findBookRecipe(parts[1], parts[2], parts[3]) : null;
      if (cookRef) {
        var cookable = cookableOfBookRecipe(cookRef);
        resumeCook(cookable);
        renderCook(cookable);
        return;
      }
      if (byId(parts[1])) {
        resumeCook(byId(parts[1]));
        renderCook(byId(parts[1]));
        return;
      }
      location.hash = '#/';
      return;
    }

    if (parts[0] === 'paint') {
      renderPaint();
      return;
    }

    if (parts[0] === 'pantry') { renderPantry(); return; }

    if (parts[0] === 'week') {
      if (parts[1]) weekFromHash(parts[1]);
      renderWeek();
      return;
    }

    if (parts[0] === 'search') {
      var typed = '';
      try { typed = decodeURIComponent(parts.slice(1).join('/')); } catch (error) { typed = ''; }
      renderSearch(typed);
      return;
    }

    if (parts[0] === 'create') { renderCreate(); return; }

    if (parts[0] === 'india' || parts[0] === 'world') {
      var book = BOOKS[parts[0]];
      var pageSegment = (parts[1] || '').split('~');
      if (pageSegment[0] && parts[2]) renderBookRecipe(parts[0], pageSegment[0], parts[2]);
      else if (pageSegment[0]) renderBookPage(book, pageSegment[0], pageSegment[1] || null);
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
    var id = cookIdFromHref(link.getAttribute('href'));
    if (!cookSession || !id || cookSession.dishId === id || !timerPending(cookSession.timer)) return;
    var message = 'A timer is still running for ' + cookSessionTitle(cookSession.dishId) +
      ' (' + fmt(timerLeft(cookSession.timer)) + ' left). Starting this one drops it.';
    if (!window.confirm(message)) event.preventDefault();
  });

  window.addEventListener('beforeunload', function (event) {
    if (!cookSession || !timerLive(cookSession.timer)) return;
    event.preventDefault();
    event.returnValue = '';
  });

  /* the undo in a note takes back the clear or the add it sits beside */
  document.addEventListener('click', function (event) {
    var button = event.target && event.target.closest ? event.target.closest('[data-undo]') : null;
    if (!button) return;
    if (!applyUndo()) return;
    route();
  });

  /* a share link says what it copied, in the note beside it */
  document.addEventListener('click', function (event) {
    var button = event.target && event.target.closest ? event.target.closest('[data-copy-link]') : null;
    if (!button) return;

    var row = button.parentNode;
    copyText(linkFor(button.getAttribute('data-copy-link'))).then(function () {
      row.textContent = 'Link copied. Send it to whoever cooks with you.';
    }, function () {
      row.textContent = 'Copy the link from the address bar to share this.';
    });
  });

  /* the skip link moves focus without touching the hash, which is the router */
  document.addEventListener('click', function (event) {
    var link = event.target && event.target.closest ? event.target.closest('.skip-link') : null;
    if (!link) return;
    var main = document.getElementById('main');
    if (!main) return;
    event.preventDefault();
    main.focus();
    main.scrollIntoView();
  });

  /* the week's rules are pure functions with a browser around them.
     scripts/test-week.js loads this file with a small stub and stops here, so
     the adding-up and the link reading can be checked without a page. */
  if (typeof module === 'object' && module && module.exports) {
    module.exports = {
      weekQty: weekQty,
      weekUnitText: weekUnitText,
      weekNotBought: weekNotBought,
      formatAmount: formatAmount,
      scaleQty: scaleQty,
      weekMergeLine: weekMergeLine,
      weekShopping: weekShopping,
      weekFromHash: weekFromHash,
      loadWeek: loadWeek,
      setWeek: function (list) { weekPlan = list; saveWeek(); },
      eachBookDish: eachBookDish,
      weekDinner: weekDinner,
      weekDinnerFirst: weekDinnerFirst
    };
    return;
  }

  window.addEventListener('hashchange', route);

  /* the site installs and opens offline; the worker is optional, so a
     browser without one still gets the whole app */
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    });
  }

  applyTheme();
  if (!location.hash) location.replace('#/');
  route();
})();
