# Cook-ad

Cook-ad is the world's recipes, shortened. It's a small static web app that strips a recipe
down to what you actually need: the skeleton to cook from, the soul of the dish, and the swaps
that still keep it honest — plus a shop-ready ingredient list and a timer you can cook along with.

Everything runs in the browser: plain HTML, CSS and JavaScript, no build step, no backend,
no accounts. Taste preferences, saved cuisines, best game scores and an in-progress cook session
live in `localStorage`.

## What's inside

- **Curated dishes** — twelve recipes from around the world with meal tabs (breakfast, lunch,
  dinner, drinks) and a drinks sub-tab.
- **Cuisine builder** (`#/create`) — pick a base, a flavour direction and a texture, save it, and
  it appears as your own card in the browse view and the "Yours" tab (`#/mine`).
- **Shop the ingredients** — a recall-and-precision scoring game: find the real ingredients in the
  pool and avoid the decoys.
- **Cook-along** — step-by-step brief, servings scaling, and a cook timer with a screen wake lock,
  a tab-title countdown, and an alert when the timer ends while the tab is in the background.
- **India by state** (`#/india`) — a recipe book with one page per state and union territory.

## The India book

`#/india` opens the book's contents, grouped by region and listing all 36 pages. Each page is one
state or union territory and carries its capital, a short note, and two recipes — typically a
signature dish plus a snack or sweet, with ingredients and method.

Pages turn like a book: the previous/next links at the foot, the page number to jump back to the
contents, or the left and right arrow keys. The data lives in `js/india.js` as
`window.INDIA_STATES`, so adding a state or a recipe is just another object in that array.

## Run it locally

Any static file server works; there's nothing to install.

```bash
python -m http.server 8000 --bind 127.0.0.1
```

Then open http://127.0.0.1:8000/. Opening `index.html` straight from disk also works in most
browsers, but a local server is closer to how it will be hosted.

## Project layout

```
index.html        markup and all screens
css/styles.css    everything visual, including the India book pages
js/data.js        the twelve curated dishes (window.DISHES)
js/india.js       the India book data (window.INDIA_STATES)
js/app.js         routing, browse, builder, game, cook mode and the India book
assets/img/       dish photos
```
