/* Twelve dishes, eight cuisines, tagged by meal.
   Every recipe has a Skeleton (the minimum version that still tastes right)
   and a Soul (the two or three decisions that make it that dish). */
window.DISHES = [
  {
    id: 'mapo-tofu',
    diet: 'nonveg',
    meals: ['dinner'],
    dish: 'Mapo Tofu',
    local: '麻婆豆腐',
    translit: 'má pó dòu fu',
    country: 'China',
    region: 'Sichuan',
    flag: '🇨🇳',
    hero: 'assets/img/mapo-tofu.jpg',
    blurb: 'Sichuan\u2019s weeknight answer: silky tofu in a red, numbing chili-bean sauce, on the table in twenty minutes.',
    minutes: 20,
    difficulty: 'Easy',
    serves: 2,
    tags: ['Numbing & hot', 'One pan'],
    taste: { spice: 75, salt: 55, sweet: 25 },
    skeleton: {
      ingredients: [
        { q: '400 g', i: 'silken tofu' },
        { q: '150 g', i: 'minced pork (or king oyster mushroom)' },
        { q: '2 tbsp', i: 'doubanjiang (chili bean paste)' },
        { q: '1 tsp', i: 'ground Sichuan peppercorn' },
        { q: '3', i: 'spring onions, sliced' },
        { q: '2 cloves', i: 'garlic, chopped' },
        { q: '1 tbsp', i: 'soy sauce' },
        { q: '1 tsp', i: 'cornstarch + 2 tbsp water' },
        { q: 'to serve', i: 'steamed rice' }
      ],
      steps: [
        { t: 'Cube the tofu and slide it into a pan of barely simmering salted water. Leave it there while you cook \u2014 it firms up and stops breaking.', timer: 300 },
        { t: 'In a wide pan, fry the pork in a little oil over high heat until crisp and browned at the edges, about 4 minutes.' },
        { t: 'Turn the heat down. Add the doubanjiang and garlic and fry until the oil turns red and smells toasted.', timer: 60 },
        { t: 'Add 150 ml water and the soy sauce, bring to a simmer, then slide in the drained tofu. Simmer gently, tilting the pan instead of stirring, so the cubes stay whole.', timer: 300 },
        { t: 'Stir the cornstarch slurry and add it in three small splashes, tilting the pan between each, until the sauce clings to the tofu.' },
        { t: 'Off the heat, scatter the spring onion and the ground Sichuan pepper. Serve straight over rice.' }
      ]
    },
    soul: [
      { title: 'Sichuan pepper goes in last', why: 'Its citrus-floral tingle is volatile. A minute of heat and you are left with bitterness instead of the numb.' },
      { title: 'Silken tofu, not firm', why: 'Firm tofu tastes of nothing here \u2014 the point is a soft, bland cushion that carries the sauce.' },
      { title: 'Doubanjiang from Pixian', why: 'Fermented broad-bean paste is the backbone of the dish. Cheap versions are just salt and chili.' }
    ],
    swaps: [
      { from: 'Minced pork', to: 'King oyster mushroom', why: 'Dice it small and fry it hard; it gives the same chewy, savoury base.' },
      { from: 'Doubanjiang', to: 'Gochujang + white miso', why: 'Half and half. Sweeter and rounder, less funky, still works.' }
    ]
  },

  {
    id: 'pad-thai',
    diet: 'nonveg',
    meals: ['lunch', 'dinner'],
    dish: 'Pad Thai',
    local: 'ผัดไทย',
    translit: 'phàt thai',
    country: 'Thailand',
    region: 'Bangkok street food',
    flag: '🇹🇭',
    hero: 'assets/img/pad-thai.jpg',
    blurb: 'A balancing act in one wok: sour, sweet, salty and chewy, finished in the time it takes to set the table.',
    minutes: 25,
    difficulty: 'Easy',
    serves: 2,
    tags: ['Street food', 'Wok'],
    taste: { spice: 35, salt: 70, sweet: 55 },
    skeleton: {
      ingredients: [
        { q: '150 g', i: 'dried flat rice noodles' },
        { q: '8', i: 'shrimp, peeled' },
        { q: '2', i: 'eggs' },
        { q: '3 tbsp', i: 'tamarind paste' },
        { q: '2 tbsp', i: 'palm sugar (or brown)' },
        { q: '2 tbsp', i: 'fish sauce' },
        { q: '100 g', i: 'bean sprouts' },
        { q: '3', i: 'spring onions' },
        { q: 'a handful', i: 'roasted peanuts, crushed' },
        { q: '1', i: 'lime, cut in wedges' }
      ],
      steps: [
        { t: 'Soak the noodles in warm water until they bend but still have a bite. Drain well \u2014 wet noodles steam instead of frying.', timer: 1200 },
        { t: 'Stir the tamarind, palm sugar and fish sauce together in a cup. Taste it: sour first, then sweet, then salty.' },
        { t: 'Sear the shrimp in a very hot wok, about a minute a side, and push them to the edge. Crack the eggs into the middle and scramble them roughly.', timer: 120 },
        { t: 'Add the drained noodles and the sauce. Toss constantly until glossy and no liquid pools in the bottom of the wok.', timer: 180 },
        { t: 'Off the heat, fold through the bean sprouts, spring onion and peanuts. Serve with lime \u2014 always lime.' }
      ]
    },
    soul: [
      { title: 'Tamarind, not ketchup', why: 'The sourness is the dish. Ketchup makes it sweet-and-red and nothing else.' },
      { title: 'One portion at a time', why: 'A crowded wok drops in temperature and you get stewed noodles. Two people, two batches.' },
      { title: 'Dried shrimp in the sauce', why: 'A teaspoon pounded into the tamarind adds the deep seafood savour that restaurants get and homes often miss.' }
    ],
    swaps: [
      { from: 'Palm sugar', to: 'Light brown sugar', why: 'Same sweetness, slightly less of the caramel edge.' },
      { from: 'Shrimp', to: 'Firm tofu', why: 'Press it, cube it, fry it golden before anything else goes in.' }
    ]
  },

  {
    id: 'shakshuka',
    diet: 'veg',
    meals: ['breakfast', 'brunch'],
    dish: 'Shakshuka',
    local: 'شكشوكة',
    translit: 'shakshūka',
    country: 'Tunisia',
    region: 'North Africa, adopted by Tel Aviv',
    flag: '🇹🇳',
    hero: 'assets/img/shakshuka.jpg',
    blurb: 'Eggs poached in a smoky pepper and tomato sauce. Breakfast in North Africa, brunch almost everywhere else.',
    minutes: 30,
    difficulty: 'Easy',
    serves: 2,
    tags: ['One pan', 'Vegetarian'],
    taste: { spice: 45, salt: 50, sweet: 35 },
    skeleton: {
      ingredients: [
        { q: '4', i: 'eggs' },
        { q: '1', i: 'onion, sliced' },
        { q: '1', i: 'red pepper, sliced' },
        { q: '400 g', i: 'crushed tomatoes' },
        { q: '3 cloves', i: 'garlic, sliced' },
        { q: '1 tsp', i: 'ground cumin' },
        { q: '1 tsp', i: 'smoked paprika' },
        { q: 'a pinch', i: 'chili flakes' },
        { q: '60 g', i: 'feta, crumbled' },
        { q: 'to serve', i: 'parsley and good bread' }
      ],
      steps: [
        { t: 'Soften the onion and pepper in olive oil over medium heat until sweet and slippery, not browned.', timer: 480 },
        { t: 'Add the garlic, cumin, paprika and chili flakes and stir until fragrant \u2014 no longer.', timer: 45 },
        { t: 'Tip in the tomatoes and simmer until the sauce holds a trench when you drag a spoon through it.', timer: 660 },
        { t: 'Make four wells, crack an egg into each, cover and cook until the whites are set and the yolks still wobble.', timer: 420 },
        { t: 'Scatter feta and parsley. Put the pan on the table with bread and eat out of it.' }
      ]
    },
    soul: [
      { title: 'Smoked paprika, not sweet', why: 'That one swap is the difference between a tomato stew and shakshuka.' },
      { title: 'Reduce before the eggs go in', why: 'A watery sauce poaches the eggs instead of cradling them.' },
      { title: 'Lid on for the whites, off for the yolks', why: 'Steam sets the top of the egg without overcooking the bottom.' }
    ],
    swaps: [
      { from: 'Feta', to: 'Labneh or goat cheese', why: 'You want salt and cool against the hot sauce; either does it.' },
      { from: 'Fresh tomatoes', to: 'Tinned crushed', why: 'Out of season, tinned is sweeter and more consistent.' }
    ]
  },

  {
    id: 'butter-chicken',
    diet: 'nonveg',
    meals: ['dinner'],
    dish: 'Butter Chicken',
    local: 'मुर्ग़ मखनी',
    translit: 'murgh makhani',
    country: 'India',
    region: 'Delhi',
    flag: '🇮🇳',
    hero: 'assets/img/butter-chicken.jpg',
    blurb: 'Delhi\u2019s restaurant classic: charred chicken folded into a tomato-butter gravy that is mild enough for anyone and deep enough to remember.',
    minutes: 45,
    difficulty: 'Medium',
    serves: 4,
    tags: ['Creamy', 'Crowd pleaser'],
    taste: { spice: 40, salt: 55, sweet: 45 },
    skeleton: {
      ingredients: [
        { q: '600 g', i: 'chicken thigh, in chunks' },
        { q: '150 g', i: 'yogurt' },
        { q: '1 tbsp', i: 'ginger-garlic paste' },
        { q: '1 tsp', i: 'garam masala' },
        { q: '400 g', i: 'tomato purée' },
        { q: '60 g', i: 'butter' },
        { q: '100 ml', i: 'cream' },
        { q: '1 tsp', i: 'kashmiri chili powder' },
        { q: '1 tsp', i: 'kasuri methi (dried fenugreek)' },
        { q: 'to serve', i: 'rice or naan' }
      ],
      steps: [
        { t: 'Marinate the chicken in yogurt, ginger-garlic, garam masala and salt. Half an hour is the minimum; overnight is the version you want.', timer: 1800 },
        { t: 'Sear the chicken in a dry, very hot pan until charred at the edges \u2014 in batches, so it browns rather than steams.', timer: 480 },
        { t: 'In butter, cook the tomato purée with the chili powder until it darkens and the oil separates at the edges.', timer: 840 },
        { t: 'Add 100 ml water, simmer briefly, then blend until smooth. This is the restaurant texture; skip it if you like it rustic.', timer: 300 },
        { t: 'Return the chicken, add the cream and crush the kasuri methi between your palms into the pan. Simmer to bring it together.', timer: 300 },
        { t: 'Taste. A pinch of sugar fixes a sharp tomato; a splash of water fixes a gravy that has gone thick.' }
      ]
    },
    soul: [
      { title: 'Kasuri methi at the end', why: 'Dried fenugreek is the smell people recognise as "restaurant Indian". It goes in last so it stays aromatic.' },
      { title: 'Char the chicken', why: 'The marinade needs real heat to blister. That char is half the flavour of the gravy.' },
      { title: 'Thigh, never breast', why: 'It survives the second cook in the sauce without turning to chalk.' }
    ],
    swaps: [
      { from: 'Cream', to: 'Full-fat yogurt whisked in off heat', why: 'Less rich, more tangy. Add it off the heat so it does not split.' },
      { from: 'Kasuri methi', to: 'A pinch of dried oregano', why: 'Not the same, but it brings the same dried-herb top note.' }
    ]
  },

  {
    id: 'tacos-al-pastor',
    diet: 'nonveg',
    meals: ['lunch', 'dinner'],
    dish: 'Tacos al Pastor',
    local: 'Tacos al pastor',
    translit: 'tah-kos al pas-tor',
    country: 'Mexico',
    region: 'Mexico City',
    flag: '🇲🇽',
    hero: 'assets/img/tacos-al-pastor.jpg',
    blurb: 'Pork marinated in dried chilies and pineapple, charred hard \u2014 the spit-roasted trompo translated to a home pan.',
    minutes: 40,
    difficulty: 'Medium',
    serves: 4,
    tags: ['Charred', 'Marinate ahead'],
    taste: { spice: 55, salt: 55, sweet: 50 },
    skeleton: {
      ingredients: [
        { q: '600 g', i: 'pork shoulder, thinly sliced' },
        { q: '3', i: 'guajillo chilies' },
        { q: '1', i: 'ancho chili' },
        { q: '½', i: 'pineapple, in thick slices' },
        { q: '3 cloves', i: 'garlic' },
        { q: '1 tbsp', i: 'vinegar' },
        { q: '1 tsp', i: 'dried oregano' },
        { q: '1 tsp', i: 'ground cumin' },
        { q: '12', i: 'corn tortillas' },
        { q: 'to finish', i: 'white onion, cilantro, lime' }
      ],
      steps: [
        { t: 'Toast the dried chilies in a dry pan until they smell nutty \u2014 seconds, not minutes \u2014 then soak them in hot water until soft.', timer: 900 },
        { t: 'Blend the chilies with garlic, vinegar, oregano, cumin, salt and a splash of pineapple juice into a thick paste.' },
        { t: 'Coat the pork in the paste and marinate. Two hours works; overnight is better.', timer: 7200 },
        { t: 'Sear the pork in a very hot dry pan in a single layer until the edges char and crisp.', timer: 240 },
        { t: 'Char the pineapple in the same pan, then dice it small.' },
        { t: 'Warm the tortillas, pile on pork, pineapple, onion and cilantro, and squeeze lime over everything.' }
      ]
    },
    soul: [
      { title: 'Dried chilies, not powder', why: 'Guajillo and ancho give fruit and smoke that chili powder cannot. It is the whole marinade.' },
      { title: 'Char, do not steam', why: 'Thin slices and a screaming-hot pan. If the pork sits in its own juice it turns grey.' },
      { title: 'Two tortillas per taco', why: 'The street standard: the second one catches what falls out of the first.' }
    ],
    swaps: [
      { from: 'Pork shoulder', to: 'Chicken thigh or cauliflower', why: 'Both take the marinade. Cauliflower needs a hotter, longer roast.' },
      { from: 'Guajillo + ancho', to: '1 tbsp smoked paprika + 1 tsp chipotle powder', why: 'Loses some fruit, keeps the smoke and colour.' }
    ]
  },

  {
    id: 'cacio-e-pepe',
    diet: 'veg',
    meals: ['lunch', 'dinner'],
    dish: 'Cacio e Pepe',
    local: 'Cacio e pepe',
    translit: 'ka-cho eh peh-peh',
    country: 'Italy',
    region: 'Rome',
    flag: '🇮🇹',
    hero: 'assets/img/cacio-e-pepe.jpg',
    blurb: 'Three ingredients and no room for error \u2014 Rome\u2019s proof that technique is a flavour.',
    minutes: 20,
    difficulty: 'Medium',
    serves: 2,
    tags: ['3 ingredients', 'Technique'],
    taste: { spice: 35, salt: 65, sweet: 15 },
    skeleton: {
      ingredients: [
        { q: '200 g', i: 'spaghetti' },
        { q: '100 g', i: 'pecorino romano, finely grated' },
        { q: '2 tsp', i: 'black peppercorns, cracked' },
        { q: 'a little', i: 'salt for the water' }
      ],
      steps: [
        { t: 'Toast the cracked pepper in a dry pan until it smells sharp, then add a ladle of pasta water and swirl.', timer: 45 },
        { t: 'Boil the pasta in less water than usual \u2014 you want the water cloudy with starch, because that starch is the sauce.' },
        { t: 'Grate the cheese as fine as you can. A microplane, not a box grater; coarse shreds melt into lumps.' },
        { t: 'Off the heat, toss the drained pasta with the pepper water, then add the cheese in three goes, tossing hard and loosening with pasta water between each.' },
        { t: 'Keep the pan off the heat the whole time. Heat is what makes the cheese seize. Serve immediately, in warm bowls.' }
      ]
    },
    soul: [
      { title: 'Pecorino romano, not parmesan', why: 'Salty, sharp sheep\u2019s cheese is the dish. Parmesan makes it a different, blander pasta.' },
      { title: 'Emulsify off the heat', why: 'Cheese plus heat equals strings and clumps. Residual warmth is enough.' },
      { title: 'Save more pasta water than you think', why: 'It is the only liquid that can loosen the sauce without breaking it.' }
    ],
    swaps: [
      { from: 'Pecorino', to: 'Half pecorino, half parmesan', why: 'Softer and less salty; a common Roman compromise.' },
      { from: 'Spaghetti', to: 'Tonnarelli or rigatoni', why: 'Tonnarelli is the traditional shape; rigatoni traps the sauce inside.' }
    ]
  },

  {
    id: 'bibimbap',
    diet: 'nonveg',
    meals: ['lunch', 'dinner'],
    dish: 'Bibimbap',
    local: '비빔밥',
    translit: 'bi-bim-bap',
    country: 'South Korea',
    region: 'Seoul',
    flag: '🇰🇷',
    hero: 'assets/img/bibimbap.jpg',
    blurb: 'A bowl built in sections \u2014 rice, vegetables, beef, egg \u2014 then mixed hard at the table into one glossy thing.',
    minutes: 40,
    difficulty: 'Medium',
    serves: 2,
    tags: ['Bowl food', 'Mix it yourself'],
    taste: { spice: 50, salt: 55, sweet: 40 },
    skeleton: {
      ingredients: [
        { q: '2 bowls', i: 'cooked short-grain rice' },
        { q: '150 g', i: 'beef mince' },
        { q: '100 g', i: 'spinach' },
        { q: '1', i: 'carrot, julienned' },
        { q: '100 g', i: 'bean sprouts' },
        { q: '4', i: 'shiitake mushrooms, sliced' },
        { q: '2', i: 'eggs' },
        { q: '2 tbsp', i: 'gochujang' },
        { q: '1 tbsp', i: 'sesame oil' },
        { q: 'to finish', i: 'garlic, soy, sesame seeds' }
      ],
      steps: [
        { t: 'Blanch the spinach, squeeze it dry in your hands, then dress it with sesame oil, a little salt and grated garlic.', timer: 45 },
        { t: 'Stir-fry the carrot with a pinch of salt until just tender, then the mushrooms with a splash of soy.', timer: 180 },
        { t: 'Fry the beef with soy, garlic and a pinch of sugar until the juices turn sticky.', timer: 300 },
        { t: 'Fry the eggs sunny side up with crisp edges and runny yolks.' },
        { t: 'Pack the rice into bowls and arrange each topping in its own section. Gochujang in the middle.' },
        { t: 'Mix it hard at the table before the first bite. That is the dish \u2014 not a salad, a mixture.' }
      ]
    },
    soul: [
      { title: 'Season every vegetable separately', why: 'Four bland toppings do not add up to a good bowl. Each one is dressed on its own.' },
      { title: 'A hot stone bowl, if you have one', why: 'The crust of toasted rice at the bottom is the best part of dolsot bibimbap.' },
      { title: 'Thin the gochujang with sesame oil', why: 'Straight from the tub it is too thick to distribute. A spoon of oil and a spoon of water fixes it.' }
    ],
    swaps: [
      { from: 'Beef', to: 'Extra mushrooms + tofu', why: 'Shiitake and oyster mushrooms give the same savoury depth.' },
      { from: 'Gochujang', to: 'Sriracha + white miso', why: 'Missing the fermented sweetness, but close enough in a pinch.' }
    ]
  },

  {
    id: 'jollof-rice',
    diet: 'nonveg',
    meals: ['lunch', 'dinner'],
    dish: 'Jollof Rice',
    local: 'Jollof rice',
    translit: 'jol-lof',
    country: 'Nigeria',
    region: 'West Africa',
    flag: '🇳🇬',
    hero: 'assets/img/jollof-rice.jpg',
    blurb: 'One pot, party-red and faintly smoky \u2014 the dish that starts friendly arguments from Lagos to Dakar.',
    minutes: 60,
    difficulty: 'Medium',
    serves: 4,
    tags: ['One pot', 'Party food'],
    taste: { spice: 60, salt: 55, sweet: 30 },
    skeleton: {
      ingredients: [
        { q: '400 g', i: 'long-grain rice, washed' },
        { q: '6', i: 'plum tomatoes' },
        { q: '2', i: 'red bell peppers' },
        { q: '1', i: 'scotch bonnet' },
        { q: '1', i: 'onion' },
        { q: '3 tbsp', i: 'tomato paste' },
        { q: '⅓ cup', i: 'neutral oil' },
        { q: '1 tbsp', i: 'curry powder' },
        { q: '1 tsp', i: 'dried thyme' },
        { q: '500 ml', i: 'chicken stock' }
      ],
      steps: [
        { t: 'Blend the tomatoes, peppers, scotch bonnet and half the onion to a smooth base.' },
        { t: 'Fry the sliced onion in the oil, then add the tomato paste and fry it until it is brick-red and thick \u2014 this step cannot be rushed.', timer: 540 },
        { t: 'Add the blended base, curry powder, thyme and bay. Simmer until reduced and the oil floats on top.', timer: 720 },
        { t: 'Stir in the washed rice and the stock, salt to taste, and bring to a boil.' },
        { t: 'Cover tightly \u2014 foil under the lid \u2014 and cook on the lowest heat without stirring.', timer: 1680 },
        { t: 'Rest off the heat, then fluff from the edges inwards. Let the bottom catch slightly: that is the smoky party rice.' }
      ]
    },
    soul: [
      { title: 'Fry the paste down', why: 'Raw tomato paste tastes tinny and sweet. Cooking it to brick-red is the difference between jollof and tomato rice.' },
      { title: 'Do not stir', why: 'Stirring breaks the grains and makes the bottom catch unevenly. Steam does the work.' },
      { title: 'Foil under the lid', why: 'A tight seal keeps the steam in, so the rice cooks evenly on the lowest heat without burning.' }
    ],
    swaps: [
      { from: 'Scotch bonnet', to: 'Habanero', why: 'Same fruit and heat; habanero is what most shops actually stock.' },
      { from: 'Chicken stock', to: 'Vegetable stock + 1 tbsp soy', why: 'The soy replaces some of the savoury depth.' }
    ]
  },

  {
    id: 'congee',
    diet: 'veg',
    dish: 'Congee',
    local: '粥',
    translit: 'zhōu',
    country: 'China',
    region: 'Cantonese breakfast',
    flag: '🇨🇳',
    hero: 'assets/img/congee.jpg',
    blurb: 'Rice cooked far past done until it turns to silk — the breakfast that asks for nothing but time and a spoon.',
    minutes: 60,
    difficulty: 'Easy',
    serves: 4,
    meals: ['breakfast'],
    tags: ['Breakfast', 'One pot'],
    taste: { spice: 15, salt: 45, sweet: 10 },
    skeleton: {
      ingredients: [
        { q: '1 cup', i: 'jasmine rice, rinsed' },
        { q: '8 cups', i: 'water or light stock' },
        { q: '4 slices', i: 'ginger' },
        { q: '2', i: 'spring onions, sliced' },
        { q: '1 tbsp', i: 'soy sauce' },
        { q: '1 tsp', i: 'sesame oil' },
        { q: 'to taste', i: 'salt' },
        { q: 'to serve', i: 'chili oil' }
      ],
      steps: [
        { t: 'Rinse the rice until the water runs clear. If you have an hour, freeze it — cracked grains turn creamy much sooner.' },
        { t: 'Bring the water and ginger to a boil, add the rice, then turn it down to the barest simmer.' },
        { t: 'Simmer uncovered, stirring now and then so it does not catch, until the grains collapse into porridge.', timer: 2700 },
        { t: 'Season with salt and soy sauce, then stir in the sesame oil off the heat.' },
        { t: 'Serve in bowls with spring onion, chili oil and a soy-marinated egg if you have one.' }
      ]
    },
    soul: [
      { title: 'Salt at the end', why: 'Salted water keeps the grains whole. Season once the rice is already silk and it stays soft.' },
      { title: 'The freeze, not the stir', why: 'Freezing splits the grains, so the starch escapes early and you get creaminess without standing over the pot.' },
      { title: 'Texture from the top', why: 'Congee is soft by design. The crunch of spring onion and the sting of chili oil are the point, not decoration.' }
    ],
    swaps: [
      { from: 'Jasmine rice', to: 'Broken rice', why: 'Traditional and faster: it breaks down in half the time.' },
      { from: 'Water', to: 'Chicken stock', why: 'Richer and more savoury — then go easy on the soy sauce.' }
    ]
  },

  {
    id: 'elote',
    diet: 'veg',
    dish: 'Elote',
    local: 'Elote',
    translit: 'eh-LOH-teh',
    country: 'Mexico',
    region: 'Mexico City street carts',
    flag: '🇲🇽',
    hero: 'assets/img/elote.jpg',
    blurb: 'Charred corn rolled in crema, cheese, chili and lime — the snack that ruins your appetite and is worth it.',
    minutes: 20,
    difficulty: 'Easy',
    serves: 4,
    meals: ['snacks'],
    tags: ['Street food', 'Charred'],
    taste: { spice: 55, salt: 60, sweet: 25 },
    skeleton: {
      ingredients: [
        { q: '4', i: 'corn on the cob' },
        { q: '3 tbsp', i: 'mayonnaise' },
        { q: '3 tbsp', i: 'sour cream or crema' },
        { q: '80 g', i: 'cotija or feta, crumbled' },
        { q: '1 tsp', i: 'chili powder' },
        { q: '1', i: 'lime, in wedges' },
        { q: 'a handful', i: 'coriander, chopped' },
        { q: 'to taste', i: 'salt' }
      ],
      steps: [
        { t: 'Char the corn over the highest heat you have — grill, dry pan or a hot oven — turning until the kernels are spotted black in places.', timer: 480 },
        { t: 'Stir the mayonnaise and crema together with a pinch of salt.' },
        { t: 'Roll each cob in the crema while it is still hot, so it slides into the kernels instead of sitting on top.' },
        { t: 'Coat in crumbled cheese, dust with chili powder, and finish with lime and coriander.' },
        { t: 'Eat standing up, with more lime on the side.' }
      ]
    },
    soul: [
      { title: 'Char is the flavour', why: 'Sweet corn needs bitterness to stop being sweetcorn. Black spots are the dish, not a mistake.' },
      { title: 'Dress it hot', why: 'Crema on cold corn slides off. The heat is what makes the coating cling.' },
      { title: 'Salty cheese, not mild', why: 'Cotija is dry and salty; feta works because it is close. Mozzarella would disappear.' }
    ],
    swaps: [
      { from: 'Cotija', to: 'Feta', why: 'The closest supermarket stand-in: salty, crumbly and sharp.' },
      { from: 'Mayonnaise', to: 'Greek yoghurt', why: 'Lighter and tangier; add a tablespoon of oil so it still coats.' }
    ]
  },

  {
    id: 'masala-chai',
    diet: 'veg',
    dish: 'Masala Chai',
    local: 'मसाला चाय',
    translit: 'ma-saa-la chai',
    country: 'India',
    region: 'Mumbai street stalls',
    flag: '🇮🇳',
    hero: 'assets/img/masala-chai.jpg',
    blurb: 'Black tea boiled hard with milk, ginger and cardamom until it is strong enough to stand a spoon in.',
    minutes: 10,
    difficulty: 'Easy',
    serves: 2,
    meals: ['drinks'],
    drink: 'hot',
    tags: ['Hot drink', 'One pan'],
    taste: { spice: 35, salt: 15, sweet: 55 },
    skeleton: {
      ingredients: [
        { q: '2 cups', i: 'water' },
        { q: '2 tbsp', i: 'loose assam tea' },
        { q: '1 cup', i: 'whole milk' },
        { q: '1 tbsp', i: 'ginger, crushed' },
        { q: '4', i: 'green cardamom pods, cracked' },
        { q: '1', i: 'cinnamon stick' },
        { q: '2 tsp', i: 'sugar, or to taste' }
      ],
      steps: [
        { t: 'Boil the water with the ginger, cardamom and cinnamon until it smells like the spices have woken up.', timer: 180 },
        { t: 'Add the tea and boil hard. Chai is boiled, not steeped.', timer: 120 },
        { t: 'Pour in the milk and sugar and bring it back to a rolling boil, watching so it does not climb the pan.', timer: 180 },
        { t: 'Boil until the colour deepens to milky tan, then take it off the heat.' },
        { t: 'Strain into cups from a height — the pour is what makes it frothy.' }
      ]
    },
    soul: [
      { title: 'Boil the tea', why: 'Steeping gives you a thin, polite cup. Boiling with milk extracts the tannin and body that make chai chai.' },
      { title: 'Crush the spices', why: 'Whole cardamom barely flavours anything. A press with the back of a knife changes the cup.' },
      { title: 'Whole milk or none', why: 'Skim milk splits and tastes watery. If you go plant-based, use oat and add a little more sugar.' }
    ],
    swaps: [
      { from: 'Assam', to: 'Any strong black tea', why: 'Ceylon or a breakfast blend works; avoid green or delicate leaves.' },
      { from: 'Whole milk', to: 'Oat milk', why: 'The closest texture; barista versions froth best.' }
    ]
  },

  {
    id: 'horchata',
    diet: 'veg',
    dish: 'Horchata',
    local: 'Agua de horchata',
    translit: 'or-CHA-ta',
    country: 'Mexico',
    region: 'Oaxaca',
    flag: '🇲🇽',
    hero: 'assets/img/horchata.jpg',
    blurb: 'Rice, cinnamon and milk steeped overnight into a cold, faintly sweet drink that puts out fires.',
    minutes: 15,
    difficulty: 'Easy',
    serves: 4,
    meals: ['drinks'],
    drink: 'cold',
    tags: ['Cold drink', 'Make ahead'],
    taste: { spice: 5, salt: 10, sweet: 60 },
    skeleton: {
      ingredients: [
        { q: '1 cup', i: 'long-grain rice' },
        { q: '2', i: 'cinnamon sticks' },
        { q: '4 cups', i: 'water' },
        { q: '2 cups', i: 'whole milk' },
        { q: '3 tbsp', i: 'sugar, or to taste' },
        { q: '1 tsp', i: 'vanilla' },
        { q: 'to serve', i: 'ice and ground cinnamon' }
      ],
      steps: [
        { t: 'Rinse the rice, then soak it with the cinnamon in the water overnight — four hours at a push.' },
        { t: 'Blend the rice, cinnamon and soaking water until as smooth as you can get it.', timer: 120 },
        { t: 'Strain through a fine sieve or a clean cloth, pressing the solids; discard what stays behind.' },
        { t: 'Stir in the milk, sugar and vanilla, then taste. It should be cold-sweet, not dessert.' },
        { t: 'Chill hard and serve over ice with cinnamon dusted on top.' }
      ]
    },
    soul: [
      { title: 'Soak, do not cook', why: 'Heat turns it to porridge. Cold water draws the starch out slowly and keeps the drink thin enough to sip.' },
      { title: 'Strain twice', why: 'The first pass leaves grit. A second through cloth is the difference between smooth and sandy.' },
      { title: 'Sweeten after straining', why: 'Solids absorb sugar, so sweetening early makes it taste weaker than it is.' }
    ],
    swaps: [
      { from: 'Whole milk', to: 'Evaporated milk', why: 'Richer and creamier; use half the sugar.' },
      { from: 'Cinnamon sticks', to: 'Cassia bark', why: 'Stronger and cheaper; use one piece, not two.' }
    ]
  }
];
