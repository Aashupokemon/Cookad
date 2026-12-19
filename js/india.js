/* The India book: one page per state and union territory, each with a
   signature dish and a snack (or sweet) in a short home-kitchen form. */
window.INDIA_STATES = [
  {
    id: 'jammu-kashmir', state: 'Jammu & Kashmir', region: 'North', capital: 'Srinagar / Jammu',
    note: 'Slow meat, saffron and a samovar. Winter food that keeps a valley warm.',
    dishes: [
      { name: 'Rogan Josh', local: 'روغان جوش', kind: 'Main', blurb: 'Lamb braised in Kashmiri chilli and fennel — red, not hot.',
        ingredients: ['600 g lamb shoulder, on the bone', '3 tbsp Kashmiri chilli powder', '1 tsp fennel powder', '1/2 cup curd', '4 tbsp mustard oil'],
        steps: ['Brown the lamb hard in mustard oil, then lift it out.', 'Cook the chilli and fennel in the same oil for a minute, add curd slowly and stir so it does not split.', 'Return the lamb with a cup of water and simmer covered for an hour, until the oil floats.'] },
      { name: 'Harissa', local: 'ہریسا', kind: 'Breakfast', blurb: 'A winter breakfast of rice and mutton cooked to a soft, spoonable mass.',
        ingredients: ['300 g mutton', '1 cup short-grain rice', '1 tsp garam masala', '2 tbsp ghee', 'Salt'],
        steps: ['Boil the mutton with salt until tender, keeping the stock.', 'Add the rice and cook until it collapses into the meat.', 'Mash with a spoon, finish with ghee and garam masala, and eat hot with a piece of bread.'] }
    ]
  },
  {
    id: 'ladakh', state: 'Ladakh', region: 'North', capital: 'Leh',
    note: 'High, dry and cold: barley, apricots and noodles that hold heat.',
    dishes: [
      { name: 'Skyu', local: 'སྐྱུ', kind: 'Main', blurb: 'Hand-rolled pasta coins simmered with root vegetables in a thin bone broth.',
        ingredients: ['1 cup whole wheat flour', '1 potato, cubed', '1 carrot, cubed', '1 handful spinach', '2 tbsp butter'],
        steps: ['Knead the flour with water and salt into a stiff dough, then roll into coins the size of a thumb.', 'Boil the vegetables in salted water until half done.', 'Drop the skyu in and simmer until they float and thicken the broth; finish with butter.'] },
      { name: 'Khambir', local: 'ཁམ་བིར', kind: 'Breakfast', blurb: 'A thick sourdough flatbread baked on a dry pan, served with apricot jam or butter.',
        ingredients: ['2 cups flour', '1/2 cup curd', '1 tsp yeast', '1/2 tsp salt', 'Butter'],
        steps: ['Mix everything into a soft dough and leave it overnight to sour.', 'Shape into thick rounds and prick them with a fork.', 'Bake on a dry pan on both sides until spotted, then butter while hot.'] }
    ]
  },
  {
    id: 'himachal-pradesh', state: 'Himachal Pradesh', region: 'North', capital: 'Shimla',
    note: 'Mountain kitchens: rajma, siddu and ghee, with dham served at festivals.',
    dishes: [
      { name: 'Chha Gosht', local: 'छा गोश्त', kind: 'Main', blurb: 'Mutton cooked in curd and mountain spices, the gravy sharp with pepper.',
        ingredients: ['600 g mutton', '1 cup curd', '2 onions, sliced', '1 tbsp coriander powder', '2 tbsp ghee'],
        steps: ['Fry the onions in ghee until deep gold.', 'Add the mutton and brown it, then lower the heat and add curd a spoon at a time.', 'Add the spices and a cup of water, cover and simmer for an hour until the meat gives.'] },
      { name: 'Siddu', local: 'सिड्डू', kind: 'Breakfast', blurb: 'A stuffed steamed bread, usually with walnut or poppy paste inside.',
        ingredients: ['2 cups flour', '1 tsp yeast', '1/2 cup walnuts, crushed', '1 tbsp ghee', 'Salt'],
        steps: ['Make a soft yeasted dough and leave it to rise for an hour.', 'Roll into thick discs, spoon walnut and ghee into the middle, seal, and steam for twenty minutes.', 'Serve hot with ghee poured over.'] }
    ]
  },
  {
    id: 'punjab', state: 'Punjab', region: 'North', capital: 'Chandigarh',
    note: 'Butter, wheat and the tandoor. Food built for a room full of people.',
    dishes: [
      { name: 'Sarson da Saag', local: 'ਸਰਸੋਂ ਦਾ ਸਾਗ', kind: 'Main', blurb: 'Mustard greens cooked down with maize flour, eaten with makki di roti.',
        ingredients: ['500 g mustard greens', '1 cup spinach', '2 tbsp maize flour', '1 onion, chopped', '2 tbsp ghee'],
        steps: ['Boil the greens until soft, then mash them coarsely.', 'Fry onion, ginger and garlic in ghee, add the greens and simmer for twenty minutes.', 'Stir in the maize flour and cook until it thickens; serve with makki di roti and white butter.'] },
      { name: 'Amritsari Kulcha', local: 'ਅੰਮ੍ਰਿਤਸਰੀ ਕੁਲਚਾ', kind: 'Snack', blurb: 'A crisp stuffed bread, blistered in the tandoor and broken with butter.',
        ingredients: ['2 cups flour', '1/2 cup curd', '2 potatoes, boiled and mashed', '1 tsp cumin', 'Butter'],
        steps: ['Knead flour, curd and salt into a soft dough and rest it for two hours.', 'Stuff with spiced potato, roll flat and press sesame and coriander on top.', 'Bake on the hottest pan you own until black spots appear, then break open and butter.'] }
    ]
  },
  {
    id: 'haryana', state: 'Haryana', region: 'North', capital: 'Chandigarh',
    note: 'Millet, dairy and the roadside dhaba: simple food, heavy on ghee.',
    dishes: [
      { name: 'Bajra Khichdi', local: 'बाजरा खिचड़ी', kind: 'Main', blurb: 'Pearl millet and moong cooked together until creamy, eaten with curd.',
        ingredients: ['1 cup bajra, soaked overnight', '1/2 cup moong dal', '1 tsp cumin', '2 tbsp ghee', 'Salt'],
        steps: ['Drain and crush the bajra slightly.', 'Cook it with the moong, salt and three cups of water until soft and porridge-like.', 'Finish with ghee and cumin and serve with curd and a green chilli.'] },
      { name: 'Kachri Pakora', local: 'कचरी पकोड़ा', kind: 'Snack', blurb: 'Wild kachri melon sliced thin and fried in a gram flour batter.',
        ingredients: ['2 kachri (or small cucumbers)', '1 cup besan', '1/2 tsp ajwain', '1/2 tsp chilli powder', 'Oil to fry'],
        steps: ['Slice the kachri thinly and salt it for ten minutes.', 'Whisk besan, ajwain and chilli with water into a thick batter.', 'Dip the slices and fry until crisp; eat with imli chutney.'] }
    ]
  },
  {
    id: 'uttarakhand', state: 'Uttarakhand', region: 'North', capital: 'Dehradun',
    note: 'Pahadi food: greens from the hillside, madua and ghee.',
    dishes: [
      { name: 'Kafuli', local: 'काफुली', kind: 'Main', blurb: 'Spinach and fenugreek ground smooth and simmered with rice flour.',
        ingredients: ['400 g spinach', '1 cup fenugreek leaves', '2 tbsp rice flour', '2 green chillies', '2 tbsp ghee'],
        steps: ['Blanch and grind the greens with the chillies.', 'Warm the paste in ghee, add a cup of water and simmer for ten minutes.', 'Sprinkle in the rice flour, stir until it thickens, and serve with rice or mandua roti.'] },
      { name: 'Aloo ke Gutke', local: 'आलू के गुटके', kind: 'Snack', blurb: 'Boiled potatoes tossed hard with red chilli and jakhiya seeds.',
        ingredients: ['4 potatoes, boiled', '1 tsp jakhiya seeds', '1 tsp red chilli powder', '1/2 tsp turmeric', '2 tbsp mustard oil'],
        steps: ['Cut the potatoes into rough wedges.', 'Heat oil, crackle the jakhiya seeds, add the spices and then the potatoes.', 'Toss on high heat until the edges crisp; finish with lemon.'] }
    ]
  },
  {
    id: 'delhi', state: 'Delhi', region: 'North', capital: 'New Delhi',
    note: 'Empire leftovers and street corners: Mughlai gravies and chaat trolleys.',
    dishes: [
      { name: 'Butter Chicken', local: 'बटर चिकन', kind: 'Main', blurb: 'Tandoori chicken folded into a tomato and cream gravy.',
        ingredients: ['500 g chicken thigh', '1 cup curd', '4 tomatoes', '1/2 cup cream', '2 tbsp butter'],
        steps: ['Marinate the chicken in curd and spices, then char it in a hot pan.', 'Simmer tomatoes, ginger and garlic down and blend smooth.', 'Add the chicken and cream and simmer ten minutes; finish with butter and kasuri methi.'] },
      { name: 'Papdi Chaat', local: 'पापड़ी चाट', kind: 'Snack', blurb: 'Crisp wafers under curd, chutneys, sev and pomegranate.',
        ingredients: ['12 papdi wafers', '1 cup curd, whisked', 'Tamarind chutney', '1/2 cup sev', '1 potato, boiled'],
        steps: ['Lay the papdi on a plate and crumble the potato over.', 'Spoon curd and both chutneys on top.', 'Finish with sev, chaat masala and pomegranate and eat immediately.'] }
    ]
  },
  {
    id: 'uttar-pradesh', state: 'Uttar Pradesh', region: 'North', capital: 'Lucknow',
    note: 'Awadhi dum cooking, kebabs and sweets that take all night.',
    dishes: [
      { name: 'Awadhi Mutton Biryani', local: 'अवधी बिरयानी', kind: 'Main', blurb: 'Layered rice and mutton sealed and cooked on low heat.',
        ingredients: ['500 g mutton', '2 cups basmati rice', '1 cup curd', '4 onions, fried', 'Saffron in milk'],
        steps: ['Cook the mutton with curd, onions and spices until half done.', 'Parboil the rice with whole spices to seventy per cent.', 'Layer rice over the meat, pour over saffron and ghee, seal the pot and cook on the lowest heat for thirty minutes.'] },
      { name: 'Agra Petha', local: 'पेठा', kind: 'Sweet', blurb: 'Ash gourd cooked in sugar syrup, soft and translucent.',
        ingredients: ['500 g ash gourd, peeled', '2 cups sugar', '1 tsp cardamom', '1 tbsp lemon juice', 'Water'],
        steps: ['Cut the gourd into thick pieces and boil in water with a pinch of lime until just tender.', 'Make a one-thread sugar syrup and cook the pieces in it until glossy.', 'Cool, then roll in cardamom sugar.'] }
    ]
  },
  {
    id: 'rajasthan', state: 'Rajasthan', region: 'North', capital: 'Jaipur',
    note: 'Desert cooking: millet, ghee and food that keeps without water.',
    dishes: [
      { name: 'Dal Baati Churma', local: 'दाल बाटी चूरमा', kind: 'Main', blurb: 'Baked wheat balls with panchmel dal and a sweet crumble.',
        ingredients: ['2 cups flour', '1/2 cup ghee', '1 cup mixed dal', '1/2 cup jaggery', '1 tsp cumin'],
        steps: ['Rub ghee into flour and salt, shape firm balls and bake until they crack.', 'Boil the dals with turmeric and temper with cumin and ghee.', 'Crumble a few baati with jaggery and ghee for churma and serve everything together.'] },
      { name: 'Pyaaz Kachori', local: 'प्याज़ कचौरी', kind: 'Breakfast', blurb: 'A flaky pastry packed with slow-cooked onion and spice.',
        ingredients: ['2 cups flour', '3 onions, chopped', '1 tsp fennel', '1 tsp coriander powder', 'Oil to fry'],
        steps: ['Cook the onions with the spices until dry and sweet.', 'Make a firm dough, roll small discs, stuff and seal.', 'Fry on low heat so the pastry flakes, and eat hot with tamarind chutney.'] }
    ]
  },
  {
    id: 'chandigarh', state: 'Chandigarh', region: 'North', capital: 'Chandigarh',
    note: 'Punjabi food with a city plan: chole, kulcha and chaat at every corner.',
    dishes: [
      { name: 'Chole Bhature', local: 'ਛੋਲੇ ਭਟੂਰੇ', kind: 'Main', blurb: 'Dark, sour chickpeas with a puffed fried bread.',
        ingredients: ['2 cups chickpeas, soaked', '2 tea bags', '2 onions, chopped', '2 cups flour', 'Oil to fry'],
        steps: ['Boil the chickpeas with tea bags and a pinch of soda until very soft.', 'Fry onions, ginger and chole masala, add the chickpeas and mash a few for body.', 'Knead a soft flour dough, roll and deep fry until it balloons; serve together.'] },
      { name: 'Bread Pakora', local: 'ਬ੍ਰੈੱਡ ਪਕੋੜਾ', kind: 'Snack', blurb: 'A potato-stuffed sandwich fried in gram flour batter.',
        ingredients: ['6 bread slices', '2 potatoes, boiled', '1 cup besan', '1 tsp ajwain', 'Oil to fry'],
        steps: ['Mash the potatoes with chilli, salt and coriander and sandwich between bread.', 'Dip in a besan batter seasoned with ajwain.', 'Fry until golden and serve with green chutney.'] }
    ]
  },
  {
    id: 'gujarat', state: 'Gujarat', region: 'West', capital: 'Gandhinagar',
    note: 'Sweet-sour balance, steamed snacks and thali abundance.',
    dishes: [
      { name: 'Undhiyu', local: 'ઊંધિયું', kind: 'Main', blurb: 'Winter vegetables and muthiya cooked upside down in a sealed pot.',
        ingredients: ['2 baby aubergines', '1 cup purple yam, cubed', '1 cup valor beans', '1/2 cup besan muthiya', '3 tbsp oil'],
        steps: ['Toss the vegetables with green masala and oil.', 'Layer them in a heavy pot with the muthiya on top, sealed with dough.', 'Cook on low heat for forty minutes without opening; turn out and serve with puri.'] },
      { name: 'Khaman Dhokla', local: 'ખમણ ઢોકળા', kind: 'Breakfast', blurb: 'A steamed, airy gram flour cake, sweet and sour with a mustard tempering.',
        ingredients: ['1 cup besan', '1 tsp fruit salt', '1 tbsp sugar', '1 tsp mustard seeds', '2 green chillies'],
        steps: ['Whisk besan, sugar, salt and water into a batter, then fold in the fruit salt.', 'Steam for fifteen minutes and cut into squares.', 'Pour over a tempering of mustard, chilli and curry leaf and a little sugar water.'] }
    ]
  },
  {
    id: 'maharashtra', state: 'Maharashtra', region: 'West', capital: 'Mumbai',
    note: 'Street food country: pav, misal and the smell of frying.',
    dishes: [
      { name: 'Misal Pav', local: 'मिसळ पाव', kind: 'Main', blurb: 'A fiery sprout curry under farsan, chiwda and raw onion.',
        ingredients: ['1 cup mixed sprouts', '1 onion, chopped', '2 tbsp goda masala', '1 cup farsan', '4 pav'],
        steps: ['Cook the sprouts with turmeric and salt until tender.', 'Fry onion with goda masala and chilli, add the sprouts and a cup of water and simmer.', 'Ladle into bowls, top with farsan and onion, and eat with pav.'] },
      { name: 'Kothimbir Vadi', local: 'कोथिंबीर वडी', kind: 'Snack', blurb: 'Coriander and gram flour steamed, then crisped in slices.',
        ingredients: ['1 cup besan', '2 cups coriander, chopped', '1 tsp sesame', '1 tsp chilli powder', 'Oil'],
        steps: ['Mix besan, coriander, spices and water into a thick batter.', 'Steam for twenty minutes, cool and slice.', 'Shallow fry the slices until crisp on both sides.'] }
    ]
  },
  {
    id: 'goa', state: 'Goa', region: 'West', capital: 'Panaji',
    note: 'Coconut, kokum and vinegar: Portuguese shadows in a Konkan kitchen.',
    dishes: [
      { name: 'Chicken Xacuti', local: 'शकुती', kind: 'Main', blurb: 'Chicken in a dark coconut and roasted spice gravy.',
        ingredients: ['500 g chicken', '1 cup grated coconut', '2 tbsp xacuti masala', '1 onion, sliced', '2 tbsp coconut oil'],
        steps: ['Dry roast the coconut until deep brown.', 'Fry onion, add the masala and coconut with a little water.', 'Add the chicken and simmer until the gravy clings to it.'] },
      { name: 'Bebinca', local: 'बेबिंका', kind: 'Sweet', blurb: 'A many-layered coconut custard baked one thin layer at a time.',
        ingredients: ['1 cup coconut milk', '6 egg yolks', '1 cup sugar', '2 tbsp ghee', '1/4 tsp nutmeg'],
        steps: ['Beat yolks with sugar and coconut milk and strain.', 'Pour a thin layer into a ghee tin and bake until set.', 'Repeat layer by layer until the batter is done, then cool and cut into wedges.'] }
    ]
  },
  {
    id: 'dadra-nagar-haveli-daman-diu', state: 'Dadra & Nagar Haveli and Daman & Diu', region: 'West', capital: 'Daman',
    note: 'Coastal Gujarat meets Maharashtra: fish, millet and winter fires.',
    dishes: [
      { name: 'Ubadiyu', local: 'ઉબડિયુ', kind: 'Main', blurb: 'Root vegetables and beans buried in a fire with buttermilk and spice.',
        ingredients: ['2 potatoes', '1 cup surti papdi', '2 small aubergines', '1/2 cup buttermilk', '2 tbsp green masala'],
        steps: ['Toss the vegetables with the masala, buttermilk and salt.', 'Seal in a clay pot or heavy pan with a lid.', 'Cook on low heat for forty minutes, shaking once, until the vegetables are soft.'] },
      { name: 'Sukhdi', local: 'સુખડી', kind: 'Sweet', blurb: 'Wheat flour and jaggery cooked in ghee into firm golden squares.',
        ingredients: ['2 cups whole wheat flour', '1 cup jaggery', '1/2 cup ghee', '1 tsp cardamom'],
        steps: ['Brown the flour in ghee on low heat until it smells nutty.', 'Melt the jaggery and pour it in with cardamom, stirring fast.', 'Press into a tray, cool and cut into squares.'] }
    ]
  },
  {
    id: 'madhya-pradesh', state: 'Madhya Pradesh', region: 'Central', capital: 'Bhopal',
    note: 'Malwa wheat, poha mornings and dal bafla in every town.',
    dishes: [
      { name: 'Dal Bafla', local: 'दाल बाफला', kind: 'Main', blurb: 'Boiled then baked wheat balls, broken into a ghee-rich dal.',
        ingredients: ['2 cups flour', '2 cups mixed dal', '1/2 cup ghee', '1 tsp cumin', 'Salt'],
        steps: ['Shape firm dough balls, boil them for fifteen minutes, then bake until spotted.', 'Cook the dals with turmeric and salt until soft.', 'Crumble the bafla into bowls, pour over the dal and add a spoon of ghee.'] },
      { name: 'Indori Poha', local: 'पोहा', kind: 'Breakfast', blurb: 'Flattened rice steamed with turmeric and topped with sev and fennel.',
        ingredients: ['2 cups poha', '1 onion, chopped', '1 tsp mustard seeds', '1 tbsp sev', '1 tsp fennel seeds'],
        steps: ['Rinse the poha and leave it to soften.', 'Temper mustard, onion and turmeric, then fold in the poha and steam for three minutes.', 'Top with sev, fennel, coriander and lemon.'] }
    ]
  },
  {
    id: 'chhattisgarh', state: 'Chhattisgarh', region: 'Central', capital: 'Raipur',
    note: 'Rice, forest greens and food cooked in leaf and clay.',
    dishes: [
      { name: 'Aamat', local: 'आमट', kind: 'Main', blurb: 'A thin, spiced vegetable curry with a smoky edge.',
        ingredients: ['2 cups mixed vegetables', '1 tbsp ginger garlic', '1 tsp garam masala', '1 cup rice water', '2 tbsp oil'],
        steps: ['Fry ginger, garlic and onion, then add the vegetables.', 'Pour in strained rice water and simmer until soft.', 'Finish with garam masala and coriander; serve with plain rice.'] },
      { name: 'Faraa', local: 'फरा', kind: 'Breakfast', blurb: 'Rice flour dumplings stuffed with spiced lentils and steamed.',
        ingredients: ['2 cups rice flour', '1/2 cup chana dal, soaked', '1 tsp cumin', '2 green chillies', 'Oil'],
        steps: ['Cook the dal with cumin and chilli until dry and mash it.', 'Knead rice flour with hot water, shape cups, fill and seal.', 'Steam for fifteen minutes; eat with chutney or a little ghee.'] }
    ]
  },
  {
    id: 'bihar', state: 'Bihar', region: 'East', capital: 'Patna',
    note: 'Wheat cooked over cow dung cakes, sattu and jaggery.',
    dishes: [
      { name: 'Litti Chokha', local: 'लिट्टी चोखा', kind: 'Main', blurb: 'Sattu-filled wheat balls roasted hard, with smoky mashed vegetables.',
        ingredients: ['2 cups flour', '1 cup sattu', '1 tsp ajwain', '2 aubergines', '2 tbsp mustard oil'],
        steps: ['Mix sattu with mustard oil, lemon, chilli and salt.', 'Stuff into firm dough balls and roast until the skin blisters.', 'Char the aubergines with tomato and onion, mash, and serve with ghee poured over the litti.'] },
      { name: 'Thekua', local: 'ठेकुआ', kind: 'Sweet', blurb: 'Jaggery and wheat biscuits stamped by hand and fried for Chhath.',
        ingredients: ['2 cups flour', '1 cup jaggery', '1/4 cup ghee', '1 tsp cardamom', 'Oil to fry'],
        steps: ['Melt jaggery, mix with ghee, cardamom and flour into a stiff dough.', 'Press into flat rounds with a mould or fork.', 'Fry on low heat until deep golden and hard.'] }
    ]
  },
  {
    id: 'jharkhand', state: 'Jharkhand', region: 'East', capital: 'Ranchi',
    note: 'Forest mushrooms, rice from the plateau and leaf-wrapped food.',
    dishes: [
      { name: 'Rugra ki Sabzi', local: 'रुगड़ा की सब्जी', kind: 'Main', blurb: 'Wild mushrooms cooked dry with garlic and chilli.',
        ingredients: ['400 g mushrooms', '1 onion, chopped', '4 garlic cloves', '2 green chillies', '2 tbsp mustard oil'],
        steps: ['Wash the mushrooms and split them.', 'Fry onion, garlic and chilli in mustard oil, then add the mushrooms.', 'Cook dry until they squeak, and serve with rice.'] },
      { name: 'Dhuska', local: 'धुसका', kind: 'Breakfast', blurb: 'Rice and lentil batter fried into soft, savoury pancakes.',
        ingredients: ['1 cup rice, soaked', '1/2 cup urad dal, soaked', '1 onion, chopped', '2 green chillies', 'Oil'],
        steps: ['Grind the rice and dal into a thick batter and ferment it for four hours.', 'Fold in onion and chilli.', 'Fry ladlefuls into thick pancakes; serve with aloo curry.'] }
    ]
  },
  {
    id: 'odisha', state: 'Odisha', region: 'East', capital: 'Bhubaneswar',
    note: 'Temple food: no onion, no garlic, and chhena in everything sweet.',
    dishes: [
      { name: 'Dalma', local: 'ଡାଲମା', kind: 'Main', blurb: 'Lentils and vegetables cooked together with a light ginger tempering.',
        ingredients: ['1 cup toor dal', '1 cup pumpkin and urad beans', '1 tsp ginger, grated', '1 tsp cumin', '1 tbsp ghee'],
        steps: ['Boil the dal with the vegetables and turmeric until soft.', 'Temper cumin and ginger in ghee and pour it over.', 'Serve with rice and a wedge of lemon.'] },
      { name: 'Chhena Poda', local: 'ଛେନା ପୋଡ଼ା', kind: 'Sweet', blurb: 'Cottage cheese baked until the top caramelises and the middle is custard.',
        ingredients: ['2 cups chhena', '3/4 cup sugar', '2 tbsp semolina', '1 tsp cardamom', '1 tbsp ghee'],
        steps: ['Mash the chhena smooth with sugar, semolina and cardamom.', 'Press into a ghee tin and bake at 180 C for forty minutes.', 'Rest overnight before cutting, so it slices clean.'] }
    ]
  },
  {
    id: 'west-bengal', state: 'West Bengal', region: 'East', capital: 'Kolkata',
    note: 'Mustard oil, fish and a sweet shop on every street.',
    dishes: [
      { name: 'Shorshe Ilish', local: 'সর্ষে ইলিশ', kind: 'Main', blurb: 'Hilsa steamed in a sharp mustard and green chilli paste.',
        ingredients: ['4 hilsa steaks', '3 tbsp mustard seeds', '4 green chillies', '1/2 tsp turmeric', '3 tbsp mustard oil'],
        steps: ['Grind mustard and two chillies with water and a pinch of salt.', 'Coat the fish with turmeric and salt, then lay it in a pan with the paste.', 'Add mustard oil and slit chillies, cover and steam on low heat for fifteen minutes.'] },
      { name: 'Puchka', local: 'পুচকা', kind: 'Snack', blurb: 'Crisp shells filled with spiced potato and a hit of tamarind water.',
        ingredients: ['20 puchka shells', '2 potatoes, boiled', '1/2 cup tamarind water', '1 tsp roasted cumin', 'Black salt'],
        steps: ['Mash the potato with cumin, chilli and black salt.', 'Mix tamarind water with black salt and a little sugar.', 'Crack each shell, add potato and dip into the tamarind before eating.'] }
    ]
  },
  {
    id: 'assam', state: 'Assam', region: 'Northeast', capital: 'Dispur',
    note: 'Sour fish, rice and the heat of the Brahmaputra valley.',
    dishes: [
      { name: 'Masor Tenga', local: 'মাছৰ টেঙা', kind: 'Main', blurb: 'A light, sour fish curry sharpened with tomato and lemon.',
        ingredients: ['4 fish steaks', '2 tomatoes', '1 lemon', '1 tsp turmeric', '2 tbsp mustard oil'],
        steps: ['Fry the fish lightly in mustard oil and set aside.', 'Cook tomatoes and turmeric in the same oil until soft, then add two cups of water.', 'Return the fish, simmer five minutes and finish with lemon off the heat.'] },
      { name: 'Pitha', local: 'পিঠা', kind: 'Snack', blurb: 'Rice flour cakes stuffed with coconut and jaggery, steamed in leaf.',
        ingredients: ['2 cups rice flour', '1 cup grated coconut', '1/2 cup jaggery', '1/2 tsp cardamom', 'Banana leaf'],
        steps: ['Mix coconut and jaggery for the filling.', 'Knead rice flour with warm water, shape cups, fill and fold into half moons.', 'Steam on banana leaf for fifteen minutes.'] }
    ]
  },
  {
    id: 'arunachal-pradesh', state: 'Arunachal Pradesh', region: 'Northeast', capital: 'Itanagar',
    note: 'Millet, bamboo and food from the eastern Himalaya.',
    dishes: [
      { name: 'Thukpa', local: 'ཐུག་པ', kind: 'Main', blurb: 'A noodle soup with vegetables and a clear, peppery broth.',
        ingredients: ['200 g noodles', '1 carrot, sliced', '1 cup greens', '1 tbsp ginger', '1 tsp black pepper'],
        steps: ['Boil the noodles and drain.', 'Simmer the vegetables and ginger in salted water with pepper for ten minutes.', 'Add the noodles and serve scalding hot.'] },
      { name: 'Khapse', local: 'ཁ་བསེ', kind: 'Snack', blurb: 'Fried pastry strips, made in batches for Losar.',
        ingredients: ['2 cups flour', '2 tbsp butter', '2 tbsp sugar', '1/2 cup milk', 'Oil to fry'],
        steps: ['Knead a firm dough with butter, sugar and milk.', 'Roll and cut into strips, then twist them.', 'Fry on medium heat until pale gold and crisp.'] }
    ]
  },
  {
    id: 'nagaland', state: 'Nagaland', region: 'Northeast', capital: 'Kohima',
    note: 'Smoke, bamboo shoot and chillies hotter than you expect.',
    dishes: [
      { name: 'Smoked Pork with Bamboo Shoot', local: 'Vahkhü', kind: 'Main', blurb: 'Pork and fermented bamboo shoot stewed with almost nothing else.',
        ingredients: ['500 g smoked pork', '1 cup bamboo shoot', '2 green chillies', '1 tsp ginger', 'Salt'],
        steps: ['Cut the pork into chunks and put it in a pot with the bamboo shoot.', 'Add water, ginger and chillies and simmer for forty minutes.', 'Season lightly and serve with rice.'] },
      { name: 'Galho', local: 'Galho', kind: 'Breakfast', blurb: 'A one-pot khichdi of rice, greens and smoked meat.',
        ingredients: ['1 cup rice', '1/2 cup dal', '1 cup mustard greens', '100 g smoked pork', '1 tsp salt'],
        steps: ['Boil the rice and dal with water and salt.', 'Add the greens and smoked pork halfway through.', 'Cook until soft and porridge-like; eat hot.'] }
    ]
  },
  {
    id: 'manipur', state: 'Manipur', region: 'Northeast', capital: 'Imphal',
    note: 'Fermented fish, herbs and everything eaten with rice.',
    dishes: [
      { name: 'Eromba', local: 'ꯏꯔꯣꯝꯕ', kind: 'Main', blurb: 'Mashed boiled vegetables with fermented fish and chilli.',
        ingredients: ['2 potatoes', '1 cup beans', '1 tbsp ngari (fermented fish)', '3 red chillies', 'Coriander'],
        steps: ['Boil the potatoes and beans until soft.', 'Roast or soak the chillies and pound with ngari.', 'Mash everything together with coriander and eat with rice.'] },
      { name: 'Singju', local: 'ꯁꯤꯡꯖꯨ', kind: 'Snack', blurb: 'A crunchy salad of cabbage, herbs and roasted chickpea powder.',
        ingredients: ['2 cups shredded cabbage', '1/4 cup roasted chana powder', '2 green chillies', 'Coriander', '1 tsp ngari'],
        steps: ['Shred the vegetables and herbs finely.', 'Pound the chillies with ngari.', 'Toss everything with the chana powder and a squeeze of lemon.'] }
    ]
  },
  {
    id: 'mizoram', state: 'Mizoram', region: 'Northeast', capital: 'Aizawl',
    note: 'Boiled, not fried: greens, pork and rice, simply seasoned.',
    dishes: [
      { name: 'Bai', local: 'Bai', kind: 'Main', blurb: 'A thin vegetable stew with pork and a little chilli.',
        ingredients: ['2 cups mixed greens', '100 g pork', '1 tsp ginger', '2 green chillies', 'Salt'],
        steps: ['Simmer the pork with ginger and salt in water for twenty minutes.', 'Add the greens and chillies and cook until just tender.', 'Serve as a soup with rice.'] },
      { name: 'Koat Pitha', local: 'Koat Pitha', kind: 'Snack', blurb: 'Banana and rice flour fritters, sweet and crisp.',
        ingredients: ['2 bananas, mashed', '1 cup rice flour', '2 tbsp jaggery', 'Oil to fry'],
        steps: ['Mash bananas with jaggery and rice flour into a thick batter.', 'Shape small discs.', 'Fry until golden and drain.'] }
    ]
  },
  {
    id: 'tripura', state: 'Tripura', region: 'Northeast', capital: 'Agartala',
    note: 'Bamboo shoot, fish and the quiet heat of the hills.',
    dishes: [
      { name: 'Mui Borok', local: 'Mui Borok', kind: 'Main', blurb: 'Fish cooked with berma and bamboo shoot, the Tripuri staple.',
        ingredients: ['4 small fish', '1 tbsp berma', '1/2 cup bamboo shoot', '2 green chillies', '1 tsp turmeric'],
        steps: ['Rub the fish with turmeric and salt.', 'Layer fish, bamboo shoot, berma and chillies in a pot with a little water.', 'Cover and cook on low heat until the fish flakes.'] },
      { name: 'Chakhwi', local: 'Chakhwi', kind: 'Snack', blurb: 'A soupy mix of bamboo shoot, papaya and pork.',
        ingredients: ['1 cup papaya, cubed', '100 g pork', '1/2 cup bamboo shoot', '1 tsp ginger', 'Salt'],
        steps: ['Boil pork with ginger and salt.', 'Add papaya and bamboo shoot and simmer until soft.', 'Serve hot as a broth with rice.'] }
    ]
  },
  {
    id: 'meghalaya', state: 'Meghalaya', region: 'Northeast', capital: 'Shillong',
    note: 'Rice, pork and sesame: Khasi and Jaintia home cooking.',
    dishes: [
      { name: 'Jadoh', local: 'Jadoh', kind: 'Main', blurb: 'Rice cooked with pork and turmeric until every grain is savoury.',
        ingredients: ['1 cup rice', '200 g pork', '1 onion, sliced', '1 tsp turmeric', '1 tsp ginger'],
        steps: ['Fry the pork with onion and ginger until the fat runs.', 'Add rice and turmeric and stir for a minute.', 'Add twice the water and cook covered until the rice is done.'] },
      { name: 'Pukhlein', local: 'Pukhlein', kind: 'Snack', blurb: 'Rice flour and jaggery fritters, crisp outside and chewy within.',
        ingredients: ['1 cup rice flour', '1/2 cup jaggery', '1/2 tsp cardamom', 'Oil to fry'],
        steps: ['Melt jaggery in a little water and mix into the rice flour.', 'Shape into flat rounds.', 'Fry until deep brown and drain well.'] }
    ]
  },
  {
    id: 'sikkim', state: 'Sikkim', region: 'Northeast', capital: 'Gangtok',
    note: 'Nepali mountain food: momos, fermented greens and millet.',
    dishes: [
      { name: 'Momo', local: 'मम', kind: 'Main', blurb: 'Steamed dumplings with a juicy cabbage and onion filling.',
        ingredients: ['2 cups flour', '2 cups cabbage, minced', '1 onion, minced', '1 tsp ginger', '1 tsp soy sauce'],
        steps: ['Knead a firm dough and rest it.', 'Mix the filling with ginger, soy and salt, squeezing out the water.', 'Fill and pleat the dumplings, steam twelve minutes, and serve with a chilli and tomato chutney.'] },
      { name: 'Sel Roti', local: 'सेल रोटी', kind: 'Breakfast', blurb: 'A ring-shaped rice bread, crisp at the edge and soft in the middle.',
        ingredients: ['2 cups rice, soaked overnight', '1/2 cup sugar', '2 tbsp ghee', '1/2 tsp cardamom', 'Oil to fry'],
        steps: ['Grind the rice with a little water into a thick batter and mix in sugar and cardamom.', 'Pour in a slow circle into hot oil to form a ring.', 'Fry until golden and drain.'] }
    ]
  },
  {
    id: 'telangana', state: 'Telangana', region: 'South', capital: 'Hyderabad',
    note: 'Deccani dum biryani, tamarind and a lot of chilli.',
    dishes: [
      { name: 'Hyderabadi Dum Biryani', local: 'حیدرآبادی بریانی', kind: 'Main', blurb: 'Raw marinated mutton and rice cooked together under a sealed lid.',
        ingredients: ['500 g mutton', '2 cups basmati rice', '1 cup curd', '3 onions, fried', 'Saffron in milk'],
        steps: ['Marinate the meat with curd, fried onion and spices for four hours.', 'Parboil the rice with whole spices and drain.', 'Layer rice over the meat, add saffron, seal with dough and cook on the lowest heat for forty minutes.'] },
      { name: 'Sarva Pindi', local: 'సర్వా పిండి', kind: 'Breakfast', blurb: 'A thick rice flour pancake studded with peanuts and sesame.',
        ingredients: ['2 cups rice flour', '1/4 cup peanuts', '1 tbsp sesame', '1 onion, chopped', '2 green chillies'],
        steps: ['Mix everything with water into a soft, spreadable dough.', 'Pat it into a thick disc in a hot oiled pan.', 'Cover and cook until the base is crisp, then flip briefly.'] }
    ]
  },
  {
    id: 'andhra-pradesh', state: 'Andhra Pradesh', region: 'South', capital: 'Amaravati',
    note: 'Tamarind, chilli and rice, three times a day.',
    dishes: [
      { name: 'Pulihora', local: 'పులిహోర', kind: 'Main', blurb: 'Tamarind rice with peanuts and curry leaf, the temple prasadam version.',
        ingredients: ['2 cups cooked rice', '3 tbsp tamarind paste', '1/4 cup peanuts', '1 tsp mustard seeds', 'Curry leaves'],
        steps: ['Fry peanuts, mustard, chana dal and curry leaves in oil.', 'Add the tamarind paste, turmeric and salt and cook until it thickens.', 'Fold through the rice off the heat and rest ten minutes before eating.'] },
      { name: 'Punugulu', local: 'పునుగులు', kind: 'Snack', blurb: 'Fermented rice batter dropped into oil as crisp little balls.',
        ingredients: ['1 cup dosa batter', '1 onion, chopped', '2 green chillies', '1 tsp cumin', 'Oil to fry'],
        steps: ['Mix the batter with onion, chilli and cumin.', 'Drop spoonfuls into hot oil.', 'Fry until deep gold and serve with coconut chutney.'] }
    ]
  },
  {
    id: 'karnataka', state: 'Karnataka', region: 'South', capital: 'Bengaluru',
    note: 'Ragi, coconut and Mysore coffee: food from the Deccan plateau.',
    dishes: [
      { name: 'Bisi Bele Bath', local: 'ಬಿಸಿ ಬೇಳೆ ಬಾತ್', kind: 'Main', blurb: 'Rice and lentils cooked with vegetables and a dark, spiced masala.',
        ingredients: ['1 cup rice', '1/2 cup toor dal', '2 cups mixed vegetables', '2 tbsp bisi bele bath powder', '3 tbsp ghee'],
        steps: ['Cook the rice and dal with turmeric until soft.', 'Boil the vegetables separately and add them with the masala.', 'Simmer ten minutes and finish with ghee, cashews and curry leaves.'] },
      { name: 'Mysore Pak', local: 'ಮೈಸೂರು ಪಾಕ', kind: 'Sweet', blurb: 'Gram flour, ghee and sugar cooked until it sets into porous gold.',
        ingredients: ['1 cup besan', '1 cup ghee', '1 cup sugar', '1/4 cup water', '1 tsp cardamom'],
        steps: ['Make a one-string syrup with sugar and water.', 'Stir in the besan and then add the ghee slowly, stirring constantly.', 'When it leaves the sides of the pan, pour into a tin and cut while warm.'] }
    ]
  },
  {
    id: 'tamil-nadu', state: 'Tamil Nadu', region: 'South', capital: 'Chennai',
    note: 'Sambar, filter coffee and chettinad pepper.',
    dishes: [
      { name: 'Sambar Sadam', local: 'சாம்பார் சாதம்', kind: 'Main', blurb: 'Rice cooked in sambar with vegetables and a fresh tempering.',
        ingredients: ['1 cup rice', '1/2 cup toor dal', '2 tbsp sambar powder', '1 cup drumstick and pumpkin', 'Tamarind, lime-sized'],
        steps: ['Cook the rice and dal together until soft.', 'Simmer the tamarind water with sambar powder and the vegetables until they are done.', 'Mix in the rice, add a tempering of mustard and curry leaf, and let it sit five minutes.'] },
      { name: 'Medu Vada', local: 'மெது வடை', kind: 'Breakfast', blurb: 'Urad dal batter fried into savoury doughnuts.',
        ingredients: ['1 cup urad dal, soaked', '2 green chillies', '1 tsp ginger', 'Curry leaves', 'Oil to fry'],
        steps: ['Grind the dal with chilli and ginger into a fluffy batter.', 'Shape rings with wet hands.', 'Fry until golden and crisp; eat with sambar and coconut chutney.'] }
    ]
  },
  {
    id: 'kerala', state: 'Kerala', region: 'South', capital: 'Thiruvananthapuram',
    note: 'Coconut, curry leaf and a sea of fish curries.',
    dishes: [
      { name: 'Appam with Ishtu', local: 'അപ്പം ഇഷ്ടു', kind: 'Main', blurb: 'Lacy rice hoppers with a mild coconut and potato stew.',
        ingredients: ['2 cups rice, soaked', '1/2 cup coconut milk', '2 potatoes, boiled', '1 onion, sliced', '1 tsp ginger'],
        steps: ['Grind rice with coconut milk and a little toddy or yeast, then ferment for six hours.', 'Simmer potato, onion and ginger in thin coconut milk with green chilli.', 'Swirl the batter in a hot wok and cook covered until the edges brown; serve with the stew.'] },
      { name: 'Pazham Pori', local: 'പഴം പൊരി', kind: 'Snack', blurb: 'Ripe banana fritters in a thin turmeric batter.',
        ingredients: ['3 ripe plantains', '1 cup flour', '1/2 tsp turmeric', '1 tbsp sugar', 'Oil to fry'],
        steps: ['Whisk flour, turmeric, sugar and water into a coating batter.', 'Slice the plantains lengthwise, dip and coat.', 'Fry until golden and eat hot with tea.'] }
    ]
  },
  {
    id: 'puducherry', state: 'Puducherry', region: 'South', capital: 'Puducherry',
    note: 'Tamil kitchens and French tables on the same street.',
    dishes: [
      { name: 'Prawn Curry', local: 'Crevette cury', kind: 'Main', blurb: 'A coconut and tamarind prawn curry with a French-Creole edge.',
        ingredients: ['400 g prawns', '1 cup coconut milk', '1 tbsp tamarind paste', '1 onion, sliced', 'Curry leaves'],
        steps: ['Fry onion, curry leaf and ginger, then add the tamarind and a little water.', 'Stir in the coconut milk and simmer gently.', 'Add the prawns and cook three minutes until they curl.'] },
      { name: 'Banana Beignets', local: 'Beignets de banane', kind: 'Sweet', blurb: 'Thick banana fritters dusted with sugar, a café snack.',
        ingredients: ['2 bananas', '1 cup flour', '1 tsp baking powder', '2 tbsp sugar', 'Oil to fry'],
        steps: ['Mash the bananas and fold into a batter with flour, sugar and baking powder.', 'Drop spoonfuls into hot oil.', 'Drain and dust with sugar while warm.'] }
    ]
  },
  {
    id: 'andaman-nicobar', state: 'Andaman & Nicobar Islands', region: 'Islands', capital: 'Port Blair',
    note: 'Coconut, fish and island kitchens with a Bengali accent.',
    dishes: [
      { name: 'Coconut Fish Curry', local: 'Machher Jhol', kind: 'Main', blurb: 'Fish simmered in fresh coconut milk with turmeric and chilli.',
        ingredients: ['4 fish steaks', '1 cup thick coconut milk', '1 tsp turmeric', '2 green chillies', '1 tbsp mustard oil'],
        steps: ['Rub the fish with turmeric and salt and fry lightly.', 'Warm the coconut milk with chilli and a little water.', 'Slide in the fish and simmer five minutes without boiling hard.'] },
      { name: 'Cassava Fries', local: 'Cassava chips', kind: 'Snack', blurb: 'Local cassava cut into batons and fried with salt and lime.',
        ingredients: ['1 cassava root', 'Oil to fry', 'Salt', '1 lime', 'Chilli powder'],
        steps: ['Peel the cassava, cut into batons and boil until just tender.', 'Drain and dry, then fry until golden.', 'Toss with salt, chilli and lime.'] }
    ]
  },
  {
    id: 'lakshadweep', state: 'Lakshadweep', region: 'Islands', capital: 'Kavaratti',
    note: 'Tuna and coconut, eaten at breakfast and again at dusk.',
    dishes: [
      { name: 'Mas Huni', local: 'މަސް ހުނި', kind: 'Main', blurb: 'Shredded tuna with coconut, onion and chilli, eaten with roshi.',
        ingredients: ['1 cup cooked tuna', '1 cup grated coconut', '1 onion, chopped', '2 green chillies', '1 lime'],
        steps: ['Flake the tuna and mix with coconut and onion.', 'Chop the chillies in and season with salt and lime.', 'Eat with warm flatbread or rice.'] },
      { name: 'Tuna Cutlets', local: 'Tuna cutlets', kind: 'Snack', blurb: 'Spiced tuna patties crumbed and fried.',
        ingredients: ['1 cup tuna', '2 potatoes, boiled', '1 onion, chopped', '1 tsp garam masala', 'Breadcrumbs'],
        steps: ['Mash potato with tuna, onion and spices.', 'Shape into patties and coat in breadcrumbs.', 'Fry until crisp on both sides.'] }
    ]
  }
];
