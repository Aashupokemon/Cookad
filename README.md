# Cook-ad

Cook-ad is India's recipes, shortened. It's a small static web app that strips a recipe
down to what you actually need: the skeleton to cook from, the soul of the dish, and the swaps
that still keep it honest — plus a shop-ready ingredient list and a timer you can cook along with.

The Indian kitchen comes first: 36 states and union territories, ten recipes on every page. A
world book of twelve countries sits beside it in the same short form.

Everything runs in the browser: plain HTML, CSS and JavaScript, no build step, no backend,
no accounts. Taste preferences, saved cuisines, best game scores and an in-progress cook session
live in `localStorage`.

## What's inside

- **Curated dishes** — twelve recipes from around the world with meal tabs (breakfast, lunch,
  dinner, drinks) and a drinks sub-tab, plus a Show / Veg / Non-veg toggle that filters the grid
  (dishes are tagged `diet: 'veg' | 'nonveg'` in `js/data.js`; eggs count as vegetarian).
- **Cuisine builder** (`#/create`) — pick a base, a flavour direction and a texture, save it, and
  it appears as your own card in the browse view and the "Yours" tab (`#/mine`).
- **Shop the ingredients** — a recall-and-precision scoring game: find the real ingredients in the
  pool and avoid the decoys.
- **Cook-along** — step-by-step brief, servings scaling, and a cook timer with a screen wake lock,
  a tab-title countdown, and an alert when the timer ends while the tab is in the background.
- **India by state** (`#/india`) — a recipe book with one page per state and union territory,
  ten recipes on every page.
- **The world by country** (`#/world`) — the same book for twelve countries, ten dishes each.

## The books

`#/india` opens the India book's contents, grouped by region and listing all 36 pages; `#/world`
does the same for twelve countries grouped by continent. Each page is one state, union territory or
country, with a short note and ten recipes in short home-kitchen form — a signature dish, a snack,
a sweet, a bread — each with its own ingredients and method.

Each page opens with an index of its ten recipes, linked to anchors on the sections below
(`#/india/goa~dish-pork-vindalho`), so a ten-recipe page never has to be scrolled blind; coming back
from a recipe lands on the dish that was open, and a page reopens where it was left.

Pages turn like a book: the previous/next links at the foot, the page number to jump back to the
contents, or the left and right arrow keys. Both books share one renderer in `js/app.js`, so the
data is all that differs.

### Every book recipe has its own address

Each of the 480 book recipes is also a page of its own — `#/india/goa/pork-vindalho`,
`#/world/italy/carbonara` — reachable from the recipe's title or its "Open this recipe" link on
the ten-recipe page. That page has the servings stepper and scales the ingredients, then hands off
to cook mode at `#/cook/india/goa/pork-vindalho`, which is the same step-by-step screen, wake lock
and timer the twelve curated dishes use. Previous/next on a book page walks the recipes within that
page, and the arrows on the recipe page walk the same list.

Book ingredients are authored as free text (`'600 g lamb shoulder, on the bone'`, `'1/2 cup curd'`,
`'Salt'`). At startup each line is split once into an amount and an item by `parseIngredientLine`
in `js/app.js`: a leading number, fraction, range or word number, plus a unit from a fixed list
(g, kg, ml, cup, tbsp, tsp, tin, clove, slice, handful, pinch, and so on) becomes the amount; the
rest is the item. Lines with no amount keep an empty amount and are never scaled. That single
split is what gives the books scaling and a cook mode without rewriting the data.

Steps stay prose. Where a step names a duration (`simmer for an hour`, `steam for eight minutes`),
`stepTimer` reads it and the step gets a timer in cook mode; 221 of the 1440 steps carry one.

The India data lives in `js/india.js` as `window.INDIA_STATES` (two curated recipes per state) and
`js/india-extra.js` as `window.INDIA_EXTRA` (eight more per state, merged in at startup). The world
data is `js/world.js` as `window.WORLD_COUNTRIES`. Adding a state, a country or a recipe is just
another object in one of those arrays.

## Search

`#/search` (also in the menu and on the home page) finds any of the 480 book recipes without the
reader knowing the state first. One index is built at startup over both books: a recipe is found by
its name, by the ingredients it uses, or by its page, its region and its kind. The ingredient words
are the parsed items the pantry matcher already reads, so nothing is authored for search.

Every word typed must land somewhere in the recipe, and a name match ranks above an ingredient
match, which ranks above a page match; rows say which one hit (`Matches the name`). Matching accepts
plurals (`chilli` finds `chillies`) and, from four letters, the start of a longer word (`sann`
finds `sannas`). The box updates the address as you type (`#/search/red chilli`), so a search can be
linked or reopened, and the first 40 hits are shown with a count.

A Book and a Region picker sit under the box, the same two the week picker uses. They narrow the
hits to one book, or to one state or country, so a search for "dal" can be kept to the India book
and the count says the hits are "under that filter".

A picker on its own, with the box empty, lists every recipe under it, by page and then by name, so
the page is never blank behind two set filters. Those rows leave out the "Matches …" line, because
no word was typed to match.

## Pantry matcher

`#/pantry` (also in the menu) asks what is in the kitchen and ranks all 480 book recipes by how
few ingredients are missing. The tick boxes are not a hand-written list: `pantryStaples()` counts
the ingredient items the recipes actually use and offers the 34 most common, so the staples stay in
step with the data. Anything else can be typed; both kinds of entry are one list, saved in
`localStorage` under `cookad.pantry.v1`.

Matching reuses the parsed ingredient items: an entry covers an ingredient when every word of the
entry appears in it, with plural and prefix tolerance (`chilli` covers `dried red chillies`, `green
chillies` needs both words). Rows show the count kept, the ingredients still missing and a
"Ready to cook" badge at zero; each name links to its recipe page. Nothing is authored for the
matcher beyond the page itself.

Every row also has a "Plan this dish" button, which puts that dish in the week plan in one
press and then reads "In the week plan". The ranking and the plan are one Sunday job, so the button
hands the dish on instead of the reader writing its name down.

### The shopping list

Each row has a button that puts its missing ingredients on a shopping list — the same lines the
ranking already works out, amounts included, so a dish with "1 bunch dill" missing reads as
"Add 1 item to the shopping list". Repeated lines go on once, so three dishes that all need salt add
one salt. The list lives under the pantry, is saved in `localStorage` under `cookad.shop.v1`, and each
line can be removed on its own or cleared in full. A row whose missing lines are all on the list
shows "On the shopping list" instead of the button.

A recipe page adds the amounts for the servings on the page. Press + twice to cook for six and the
list takes "3 cups cooked short-grain rice", not the four-serving "2 cups". Press add again at a new
size and the new amount takes the old line's place, so one item never sits on the list twice.

A row on the pantry page follows the same rule: if you opened that recipe and picked a size, the row
shows and adds the amounts for that size.

In the shop, each line has a tick box. A tick marks the item as bought and crosses it off without
taking it off the list, so a wrong tick costs nothing and the list still says what was picked up.
The count beside the heading reads "8 items · 3 ticked". The ticks are kept in `localStorage` under
`cookad.shop.done.v1`; removing a line or clearing the list clears its ticks too.

The week's list under `#/week` has no ticks of its own. It is drawn from the plan and changes
whenever a size changes, so a tick there could not last; put the week's items on the shopping list
with the button under it and tick them on `#/pantry`, which is the list you take to the shop.

Each line carries the shops it can be ordered from — Blinkit, Zepto, BigBasket and DMart Ready — as a
link that opens that shop's own search for the item. The amount is dropped from the search
(`1/4 cup urad dal, soaked` searches `urad dal`), and the query is a plain link: the site places no
order, takes no payment and talks to no store. The links open in a new tab.

The same button sits under the ingredients on a book recipe page, so a recipe can be shopped for
without a trip to the pantry first. Both read `missingFromLines()` — one function scores a recipe's
parsed ingredients against the pantry — so the ranking and a recipe page cannot disagree. When the
pantry already covers a recipe, the page says so instead of showing a button.

## The week plan

`#/week` is the Sunday job. Search both books, add a few dinners, and set the servings for each
with its own stepper. One combined shopping list sits beside the plan: every missing ingredient for
the whole week, at the amounts for the sizes you picked. It uses the same `missingFromLines()` as
the pantry and a recipe page, so a dinner on the plan and the pantry row for it agree.

The plan is saved in `localStorage` under `cookad.week.v1` as book recipe references and a serving
count, so nothing is authored twice. A dinner added from a recipe where a size was already picked
starts at that size. Two dinners that need the same item share one line; when their amounts share a
unit they are added up ("2 cups" and "1 cup" become "3 cups"), and when they do not, both amounts
are shown so the list never guesses. Water and “to serve” lines stay off the list, because they are
not things to buy (rose water and tamarind water still go on it). Each line keeps its order links,
and one button puts the whole list on the pantry shopping list.

The picker lists dinners first and breakfasts after them, so a breakfast can be planned without
changing the dinner-first order. Snacks, sweets and drinks stay out. Sixteen dishes that were
labelled Snack in the data are Breakfast now, from Harissa, Khambir, Siddu and Babru to Indori
Poha, Faraa, Dhuska, Galho, Sel Roti, Sarva Pindi, Medu Vada, Khaman Dhokla, Pyaaz Kachori, Banh
Mi, Akara and Moi Moi, so the picker plans them too. Each list keeps its own order inside the two
groups: the books when browsing, the search ranks when searching.

A Book and a Region picker narrow the list to one book, or to one state or country, and one button
plans every dish the filter shows, so an Awadhi or a Goan week is two presses. A second card, "From
your pantry", offers the five dishes the pantry gets closest to, ranked by the same matcher as
`#/pantry`, with dinners first. The stepper in the plan head sets one size for every dish at once, and the plan is
capped at seven dishes, the length of a week.

A clear or a big add leaves an Undo link beside it, because the week list and the shop list can be
long enough that a wrong press costs real work. The undo keeps the list as it was before that press
and is spent once used.

The plan the last clear or shared link replaced is kept, and "Use last week's 3 dinners" puts it
back in one press. Most weeks repeat a few dinners, so this is quicker than picking them again.

Each dinner on the plan also shows "45 min of timers": the durations its method names, added up.
Only the timed steps are counted, so it is a fair guide to a weeknight and never a guess at prep.

A dinner has one size. Picking a size on its recipe page moves the same dinner in the plan, and a
dinner planned at six opens its recipe page at six.

### Sharing a week or a dish

"Copy the week's link" puts the plan in the address — `#/week/world~japan~onigiri~3,india~jammu-kashmir~yakhni~5`
— and copies it. Opening that link rebuilds the same dinners at the same sizes, so the week can go to
whoever does the shop. An unknown or a snack recipe in the list is skipped, and the plan is capped at
seven dinners. A recipe page has its own "Copy this recipe's link", and a dish on the home page has
"Copy this dish's link".

A link is read once. After that the address follows the plan: adding, removing or resizing a dinner
rewrites the address to the current week, so a reload brings back the week as it is and never an
older one. A link is only applied again when it differs from the plan already in the address.

## Printing

A recipe prints as a plain sheet: the dish name, its ingredients and its steps, black on white.
The `@media print` block at the end of `css/styles.css` drops the top bar, the page index, the
page turns, the buttons, the photo and the taste sliders. The Skeleton pane is printed even when
the Soul tab is open, and the amounts print for the servings you chose, as "Serves 4".

The shopping list prints as a shop sheet from `#/pantry`. Printing `#/pantry` keeps only the list card: the heading,
the item count and one line per item with a tick box before it to mark in the shop. The order links,
the remove buttons, the pantry tools and the closest recipes are dropped, so the sheet is the list
and nothing else.

`#/week` prints as a week sheet, from its own "Print this plan" button or from the browser. The
picker and the pantry suggestions are dropped. What prints is a title, one line per dinner with its
servings, then the week's shopping list with a tick box on every line and the dish it is for under
it. On paper the page margins come from `@page`, so the sheet is the plan and the list, with nothing
else.

## Units

Book amounts stay as they were written, because that is how the recipe is cooked. Above the
ingredients on a recipe or a book page, one tick box shows cups and spoons in millilitres and grams,
and the switch follows the servings stepper. Only exact conversions are used: a cup is 240 ml, a
tablespoon 15 ml, a teaspoon 5 ml, an ounce 28.35 g and a pound 453.6 g. Grams per cup of a solid
depend on the ingredient, so the site does not guess them.

## Offline and install

The site opens without a network. `sw.js` caches the shell on install and every other file as it is
first loaded, and every request is network-first, so a new deploy arrives as soon as the phone is
online and the cache is only the fallback. `manifest.webmanifest` with the icon makes it installable
to the home screen, and the worker is registered only where the browser has one, so a browser
without it still gets the whole app.

The icon comes in three files, all of them drawn from the same mark: `assets/icon.svg` for the
manifest, and `assets/icon-180.png` and `assets/icon-512.png`, which are checked in beside the dish
photos. iOS ignores an SVG for a home screen shortcut and would show a blank tile, so the 180 px
PNG is the one it gets.

## Keyboard and screen readers

- A skip link is the first stop on every page. It moves focus to the main content and leaves the
  address alone, because the address is the router.
- Every page has one `<main>` and one `<h1>`. A route change names the page in the window title and
  moves focus to that heading, so a screen reader reads the new page and Tab carries on from it.
  Two places keep their own focus: the book index jump lands on the dish heading, and a book page
  reopened where it was left keeps its place.
- The menu is a `role="menu"`: arrow keys, Home and End move through it, Escape closes it and
  returns focus to the button.
- Cook mode is a modal. Tab and Shift+Tab stay inside it, and Escape exits.
- The paint canvas takes focus. Arrow keys move a visible pointer, Enter or Space draws with the
  chosen brush or stamp, and the hint under the plate says so.
- Breadcrumb bars are named, every control has an accessible name, and `scripts/contrast.js` prints
  the contrast ratio of the text colour pairs in both themes. All pass AA (4.5:1).

## Christmas theme

The top bar has a theme button. The Christmas theme is on by default in December and can be
switched either way at any time; the choice is saved in `localStorage` under `cookad.theme.v1`.
It is a set of token overrides on `html[data-theme="christmas"]` in `css/styles.css` — pine ink,
cream paper, holly red and gold — so every screen follows it without its own rules.

## Data checks

`node scripts/validate-books.js` checks the data before it can reach the site.

For the books: 36 Indian pages and 12 countries at ten recipes each, unique page ids and recipe
addresses, and a name, kind, blurb, ingredients and steps on every recipe.

For the twelve curated dishes in `js/data.js`: a usable id, a diet of `veg` or `nonveg`, known
meal tags (and a `hot` or `cold` drink tag on drinks), whole numbers for minutes and serves, three
taste values from 0 to 100, a photo that exists in `assets/img/`, and a skeleton, soul cards and
swaps that are all filled in.

Ingredient lines are checked the same way. A line that starts with a quantity word and no number
(`'Pinch saffron'`) has no amount to scale, so it is reported instead of quietly reading as a plain
ingredient: write it as `'A pinch of saffron'`. The count of lines that do carry a number is printed,
so the amountless "Salt", "Water" and "to serve" lines stay visible rather than hidden.

It prints every problem it finds and exits 1, and `.github/workflows/validate-books.yml` runs it on
every push so a half-finished recipe fails the build instead of the page.

`node scripts/test-week.js` checks the week plan's rules without a browser: it loads `js/app.js`
with a small stub, which stops before it renders anything and hands the week functions over. It
checks that fractions and weights read as written, that two dinners needing the same thing share
one row and are added up only when their units match, that water and “to serve” lines stay off it,
that a shared link keeps seven dinners,
and that a breakfast is plan-able and listed after the dinners, while snacks, sweets and drinks
stay out.
drops repeats and skips an unknown recipe. The same workflow runs it, so a wrong total fails the
build.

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
js/india.js       the India book: 36 pages, two curated recipes each (window.INDIA_STATES)
js/india-extra.js eight more recipes for every Indian page (window.INDIA_EXTRA)
js/world.js       the world book: 12 countries, ten dishes each (window.WORLD_COUNTRIES)
js/app.js         routing, browse, builder, game, cook mode, both books and the
                  ingredient/step parsing that makes book recipes cookable
sw.js             the service worker: cache on install, network-first after
manifest.webmanifest  installs the site to the home screen
assets/img/       dish photos
assets/icon.svg   the app icon
assets/icon-180.png  the icon iOS takes for a home screen shortcut
assets/icon-512.png  the icon for an installed app
scripts/test-week.js    checks the week plan's rules without a browser
```
