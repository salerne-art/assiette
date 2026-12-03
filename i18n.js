/* Traduction anglaise de Juste une Assiette.
   - La langue suit celle du téléphone (français sinon anglais), et se change dans l'onglet Infos.
   - Les mots-clés anglais sont TOUJOURS ajoutés : une liste d'ingrédients en anglais est reconnue dans les deux langues.
   - Les noms français restent les identifiants internes (tolérances, historique). */
(function(){
let saved = null;
try { saved = localStorage.getItem('langue'); } catch(e){}
const LANG = window.LANG = saved || ((navigator.language || 'fr').toLowerCase().startsWith('fr') ? 'fr' : 'en');
document.documentElement.lang = LANG;

/* ---------- Aliments : [nom anglais, mots-clés anglais, note anglaise] ---------- */
const FOOD_EN = {
  "Tomate": ["Tomato", ["tomato","tomatoes","tomato paste","tomato puree","passata","tomato sauce"], "Paste, passata and ketchup are more concentrated than fresh tomato."],
  "Épinard": ["Spinach", ["spinach"]],
  "Aubergine": ["Aubergine", ["aubergine","eggplant"]],
  "Avocat": ["Avocado", ["avocado"]],
  "Champignons": ["Mushrooms", ["mushroom","porcini","chanterelle"]],
  "Choucroute": ["Sauerkraut", ["sauerkraut","fermented cabbage","kimchi"]],
  "Poivron doux": ["Sweet pepper", ["bell pepper","sweet pepper","red pepper","green pepper"]],
  "Courgette": ["Courgette", ["courgette","zucchini"]],
  "Carotte": ["Carrot", ["carrot"]],
  "Potiron, courge": ["Pumpkin, squash", ["pumpkin","squash","butternut"]],
  "Pomme de terre": ["Potato", ["potato","potatoes","potato starch"]],
  "Patate douce": ["Sweet potato", ["sweet potato","sweet potatoes"]],
  "Brocoli": ["Broccoli", ["broccoli"]],
  "Chou-fleur": ["Cauliflower", ["cauliflower"]],
  "Concombre": ["Cucumber", ["cucumber"]],
  "Salade, laitue": ["Lettuce, salad leaves", ["lettuce","salad","rocket","lamb s lettuce"]],
  "Betterave": ["Beetroot", ["beetroot","beet"]],
  "Oignon": ["Onion", ["onion","shallot"]],
  "Ail": ["Garlic", ["garlic"]],
  "Poireau": ["Leek", ["leek"]],
  "Haricot vert": ["Green beans", ["green bean","french bean"]],
  "Petits pois": ["Peas", ["peas","garden peas"]],
  "Lentilles": ["Lentils", ["lentil","lentil flour"]],
  "Pois chiches": ["Chickpeas", ["chickpea","chickpea flour","gram flour","hummus","houmous"]],
  "Haricots secs": ["Dried beans", ["kidney bean","black bean","haricot bean","cannellini","baked beans","pulses","legumes"]],
  "Soja, tofu": ["Soy, tofu", ["soy","soya","soybean","soy flour","tofu"]],
  "Sauce soja": ["Soy sauce", ["soy sauce","soya sauce"]],
  "Miso, tempeh": ["Miso, tempeh", [], "Not in the SIGHI list: rated like soy sauce, as fermented soy."],
  "Arachide, cacahuète": ["Peanut", ["peanut","groundnut","peanut butter"]],
  "Fraise": ["Strawberry", ["strawberry","strawberries"]],
  "Framboise": ["Raspberry", ["raspberry","raspberries"]],
  "Orange": ["Orange", ["orange","orange juice","mandarin","clementine","tangerine"], "Mandarin and clementine are rated here like orange, to be on the safe side."],
  "Citron, pamplemousse": ["Lemon, grapefruit", ["lemon","lime","grapefruit","lemon juice","lime juice"]],
  "Kiwi": ["Kiwi", ["kiwi fruit"]],
  "Ananas": ["Pineapple", ["pineapple"]],
  "Papaye": ["Papaya", ["papaya"]],
  "Banane": ["Banana", ["banana"], "The riper it is, the richer in amines."],
  "Poire": ["Pear", ["pear"]],
  "Prune": ["Plum", ["plum","prune"]],
  "Raisins secs, dattes": ["Raisins, dates", ["raisin","sultana","dates","dried apricot","dried fig","dried fruit"], "Well tolerated in themselves, but often treated with sulphites: check the label."],
  "Pomme": ["Apple", ["apple"]],
  "Myrtille": ["Blueberry", ["blueberry","blueberries","bilberry"]],
  "Melon": ["Melon", []],
  "Abricot": ["Apricot", ["apricot"]],
  "Cerise": ["Cherry", ["cherry","cherries"]],
  "Raisin": ["Grapes", ["grape"]],
  "Mangue": ["Mango", ["mango"]],
  "Pastèque": ["Watermelon", ["watermelon"]],
  "Noix de coco": ["Coconut", ["coconut","coconut milk","coconut cream"], "Coconut oil, on the other hand, is well tolerated."],
  "Huile de coco": ["Coconut oil", ["coconut oil","coconut fat"]],
  "Noix": ["Walnut", ["walnut"]],
  "Noix de cajou": ["Cashew", ["cashew"]],
  "Noisette": ["Hazelnut", ["hazelnut"]],
  "Amande": ["Almond", ["almond"]],
  "Macadamia": ["Macadamia", []],
  "Graines de courge": ["Pumpkin seeds", ["pumpkin seed"]],
  "Poisson très frais": ["Very fresh fish", ["fish","cod","haddock","pollock","hake","trout","sea bream","sea bass","plaice","salmon","coley"], "SIGHI rates it 0 if caught the same day or frozen straight after the catch. The app stays more cautious, as freshness is rarely certain in shops."],
  "Thon, anchois": ["Tuna, anchovies", ["tuna","anchovy","anchovies"]],
  "Maquereau, sardine, hareng": ["Mackerel, sardine, herring", ["mackerel","sardine","herring","pilchard"], "Not in the SIGHI list: rated like tuna, as they form histamine very quickly."],
  "Poisson fumé ou mariné": ["Smoked or marinated fish", ["smoked salmon","smoked fish","smoked trout","smoked mackerel","kipper","surimi","crab stick"], "SIGHI rating: 3 for smoked fish in general, 2 for smoked salmon."],
  "Fruits de mer": ["Seafood", ["prawn","shrimp","mussel","oyster","crab","lobster","squid","calamari","scallop","seafood","shellfish","clam"]],
  "Bœuf, veau, volaille frais": ["Fresh beef, veal, poultry", ["beef","veal","lamb","meat","chicken","turkey","duck","poultry"], "Fresh and cooked quickly."],
  "Porc frais": ["Fresh pork", ["pork"]],
  "Viande hachée": ["Minced meat", ["minced meat","mince","ground beef","minced beef","beef patty"], "SIGHI rating: 2 if pre-packed or self-service, 0 if minced in front of you and eaten straight away."],
  "Jambon cuit": ["Cooked ham", ["cooked ham","ham","chicken breast slices","turkey breast slices"], "Not in the SIGHI list. Eat as soon as the pack is opened."],
  "Saucisses": ["Sausages", ["sausage","frankfurter","hot dog sausage","chipolata"]],
  "Charcuterie sèche ou affinée": ["Dry-cured or aged meats", ["salami","chorizo","cured ham","parma ham","serrano","prosciutto","pepperoni","bacon","pancetta","bresaola","coppa","lardons"], "It is the curing that creates histamine."],
  "Abats": ["Offal", ["liver","kidney","offal"]],
  "Œuf entier": ["Whole egg", ["egg","eggs","whole egg"], "The white is a mild liberator; the yolk alone is well tolerated."],
  "Jaune d'œuf": ["Egg yolk", ["egg yolk"]],
  "Lait": ["Milk", ["milk","whole milk","skimmed milk","semi skimmed milk","milk powder"]],
  "Crème liquide": ["Fresh cream", ["cream","single cream","double cream","whipping cream"]],
  "Beurre doux": ["Unsalted sweet butter", ["butter"], "Cultured butter is rated 1."],
  "Fromages frais": ["Fresh cheeses", ["mozzarella","ricotta","mascarpone","cream cheese","cottage cheese","quark","burrata"]],
  "Yaourt nature": ["Plain yoghurt", ["yoghurt","yogurt","lactic cultures","live cultures","skyr"]],
  "Crème fraîche, babeurre": ["Crème fraîche, buttermilk", ["sour cream","creme fraiche","buttermilk"]],
  "Kéfir": ["Kefir", ["kefir","fermented milk"]],
  "Fromages à pâte molle ou persillée": ["Soft or blue cheeses", ["camembert","brie","roquefort","blue cheese","stilton","gorgonzola","cheddar"]],
  "Fromages à pâte dure, bien affinés": ["Hard, well-aged cheeses", ["parmesan","emmental","gruyere","cheese","aged gouda","pecorino","grana padano"], "The longer the ageing, the higher the content. Young gouda is rated 0."],
  "Riz": ["Rice", ["rice","rice flour"]],
  "Avoine": ["Oats", ["oats","oat","oat flour","oat flakes","porridge oats","rolled oats"]],
  "Millet, quinoa": ["Millet, quinoa", []],
  "Maïs": ["Corn", ["corn","cornflour","corn starch","maize","sweetcorn","polenta"]],
  "Blé, pâtes": ["Wheat, pasta", ["wheat","wheat flour","flour","pasta","semolina","durum wheat"]],
  "Sarrasin": ["Buckwheat", ["buckwheat","buckwheat flour"], "SIGHI notes incomplete data; Breton galettes are concerned."],
  "Germe de blé": ["Wheat germ", ["wheat germ"]],
  "Levure de boulanger": ["Baker's yeast", ["yeast"]],
  "Levain": ["Sourdough", ["sourdough"], "No SIGHI rating of its own. Long fermentation: try carefully, according to your own tolerance."],
  "Extrait de levure": ["Yeast extract", ["yeast extract","marmite"], "Hidden source of glutamate."],
  "Bicarbonate, poudre à lever": ["Bicarbonate, baking powder", ["baking powder","baking soda","bicarbonate","raising agent"], "A chemical reaction, not a fermentation."],
  "Vin": ["Wine", ["wine","red wine","white wine","champagne","prosecco"]],
  "Bière": ["Beer", ["beer","lager","ale"]],
  "Alcool fort": ["Spirits", ["alcohol","rum","whisky","whiskey","vodka","liqueur","gin","brandy"], "SIGHI rating: 2 for clear spirits, 3 for cloudy or coloured ones."],
  "Thé noir": ["Black tea", ["black tea","tea","tea extract"]],
  "Thé vert, maté": ["Green tea, maté", ["green tea","mate"]],
  "Boisson énergisante": ["Energy drink", ["taurine","energy drink"]],
  "Café": ["Coffee", ["coffee"], "Tolerance varies a lot from one person to another."],
  "Cacao, chocolat noir": ["Cocoa, dark chocolate", ["cocoa","chocolate","cocoa mass","dark chocolate","milk chocolate"]],
  "Chocolat blanc": ["White chocolate", ["white chocolate"]],
  "Beurre de cacao": ["Cocoa butter", ["cocoa butter"]],
  "Vinaigre de vin, balsamique": ["Wine vinegar, balsamic", ["vinegar","wine vinegar","balsamic vinegar","sherry vinegar","malt vinegar"]],
  "Vinaigre de cidre": ["Cider vinegar", ["cider vinegar","apple cider vinegar"]],
  "Moutarde": ["Mustard", ["mustard"]],
  "Épices fortes": ["Hot spices", ["chilli","chili","cayenne","curry","hot sauce","hot paprika","sriracha"], "Fresh chilli is rated 1, sweet paprika 0."],
  "Vanille": ["Vanilla", ["vanilla","vanilla extract"]],
  "Sel iodé": ["Iodised salt", ["iodised salt","iodized salt"], "Non-iodised salt is not involved."],
  "Sucre, miel, sirop d'érable": ["Sugar, honey, maple syrup", ["sugar","cane sugar","honey","maple syrup"]],
  "Huiles végétales": ["Vegetable oils", ["olive oil","rapeseed oil","sunflower oil","vegetable oil","oil"]],
  "Herbes douces, cannelle": ["Mild herbs, cinnamon", ["parsley","basil","thyme","rosemary","cinnamon","sweet paprika"]],
  "Ciboulette": ["Chives", ["chives"]]
};
const GROUP_EN = {"Légumes":"Vegetables","Légumineuses":"Pulses","Fruits":"Fruit","Fruits à coque":"Nuts and seeds","Poissons":"Fish and seafood","Viandes":"Meat","Œufs et laitages":"Eggs and dairy","Céréales":"Grains","Boissons":"Drinks","Sucré":"Sweet things","Condiments":"Seasonings"};

FOODS.forEach(f => {
  f.id = f.n; f.gid = f.g;
  const e = FOOD_EN[f.n];
  if (e && e[1].length) f.k = f.k.concat(e[1]);
  if (LANG === 'en'){ if (e){ f.n = e[0]; if (e[2]) f.note = e[2]; else delete f.note; } f.g = GROUP_EN[f.g] || f.g; }
});

/* ---------- Plats ---------- */
const DISH_EN = {
  "Pizza": ["Pizza", [], ["Is there a pizza without tomato sauce (cream base)?","Which cheeses: fresh or aged?"]],
  "Burger": ["Burger", ["beefburger"], ["Is the patty minced on site?","Can the cheese, sauce and tomato be left out?"]],
  "Kebab": ["Kebab", [], ["Was the spit prepared today?","Is the white sauce yoghurt-based?"]],
  "Tacos": ["Tacos", [], ["Can I have it without the cheese sauce?"]],
  "Sushi, maki": ["Sushi, maki", [], ["Is the fish delivered and cut today?","Are there vegetarian rolls (cucumber, avocado)?"]],
  "Poké bowl": ["Poke bowl", [], ["Can I choose chicken, rice, mango, cucumber?"]],
  "Couscous": ["Couscous", [], ["Does the broth contain tomato or a stock cube?","Can I have the meat without merguez?"]],
  "Tajine": ["Tagine", ["tagine"], ["Is the preserved lemon added, or served separately?"]],
  "Paella": ["Paella", [], ["Is there a chicken-only version?"]],
  "Quiche": ["Quiche", ["savoury tart"], ["Are the lardons smoked?","Which cheese?"]],
  "Croque-monsieur": ["Croque-monsieur", ["toastie","ham and cheese toastie"], ["Was the ham freshly opened?"]],
  "Sandwich jambon-beurre": ["Ham and butter sandwich", ["ham sandwich"], ["Was the ham freshly opened?"]],
  "Steak-frites": ["Steak and chips", ["steak and chips","steak frites","sirloin","ribeye","rump steak","steak"], ["Which sauce: pepper, blue cheese, béarnaise? Plain meat is the simplest."]],
  "Poulet rôti": ["Roast chicken", ["roast chicken","chicken and chips","grilled chicken"], ["Does the gravy contain wine or a stock cube?"]],
  "Moules-frites": ["Mussels and chips", ["mussels"], ["Are they cooked in white wine?"]],
  "Fish and chips": ["Fish and chips", ["battered fish","fish fingers"], ["Does the batter contain beer?","Is the fish fresh, or frozen straight after the catch?"]],
  "Salade César": ["Caesar salad", ["caesar salad"], ["Can I have the dressing and parmesan on the side?"]],
  "Salade niçoise": ["Niçoise salad", ["nicoise salad"], ["Is a mixed salad without tuna or tomato possible?"]],
  "Lasagnes, bolognaise": ["Lasagne, bolognese", ["lasagna","lasagne","spaghetti bolognese"], ["Was the sauce made today?"]],
  "Carbonara": ["Carbonara", [], ["Are the lardons smoked?"]],
  "Risotto": ["Risotto", [], ["Is the stock homemade or from a cube?","Is there white wine in it?"]],
  "Pâtes au beurre ou à l'huile": ["Pasta with butter or oil", ["buttered pasta","pasta with butter","pasta with olive oil"], ["Can the parmesan be left out?"]],
  "Curry": ["Curry", ["tikka masala","korma","jalfrezi"], ["Is there a mild dish without tomato?"]],
  "Pad thaï, wok": ["Pad thai, stir-fry", ["pad thai","stir fry","fried noodles","chow mein"], ["Can the soy sauce be replaced and the peanuts left out?"]],
  "Ramen, pho": ["Ramen, pho", [], ["Does the broth contain miso or soy sauce?"]],
  "Raclette, fondue, tartiflette": ["Raclette, fondue, tartiflette", [], ["Hard to adapt: better look at the other dishes."]],
  "Galette, crêpe salée": ["Savoury galette", ["savoury crepe","buckwheat galette"], ["Is an egg-only or vegetable galette possible?"]],
  "Crêpe sucrée": ["Sweet crêpe", ["pancake","crepe"], ["Simple topping: sugar, butter, honey, apple?"]],
  "Omelette": ["Omelette", ["omelet"], ["Is a plain or herb omelette possible?"]],
  "Frites": ["Chips, fries", ["fries","french fries","chips"], ["Is the frying oil changed often?"]],
  "Hot-dog": ["Hot dog", [], ["Hard to adapt."]],
  "Falafel": ["Falafel", [], ["Is a plate without hummus or tomato possible?"]],
  "Tiramisu": ["Tiramisu", [], ["Does it contain alcohol?"]],
  "Mousse au chocolat, fondant": ["Chocolate mousse, fondant", ["chocolate mousse","chocolate cake","chocolate fondant","lava cake"], ["Is there a dessert without chocolate (crème brûlée, rice pudding)?"]],
  "Tarte aux fruits": ["Fruit tart", ["apple pie","apple tart","lemon tart","strawberry tart","fruit tart"], ["Which fruit? Apple is the gentlest."]],
  "Glace, sorbet": ["Ice cream, sorbet", ["ice cream"], ["Which flavours? Vanilla, apple, mango are gentler than strawberry, chocolate or citrus."]]
};
DISHES.forEach(d => {
  d.id = d.n;
  const e = DISH_EN[d.n]; if (!e) return;
  d.k = d.k.concat(e[1]);
  if (LANG === 'en'){ d.n = e[0]; d.q = e[2]; }
});

/* ---------- Additifs, mots et préparations ---------- */
ADDITIVE_WORDS.push(["sulphur dioxide",220],["metabisulphite",223],["sulphite",221],["benzoic acid",210],["sorbic acid",200],["carrageenan",407],["guar gum",412],["citric acid",330],["monosodium glutamate",621]);
PROCESS_WORDS.push("flavouring","flavourings","flavoring","natural flavouring","glucose syrup","glucose fructose syrup","maltodextrin","milk proteins","isolate","modified starch","palm oil","vegetable fat","emulsifier","thickener","gelling agent","stabiliser","stabilizer","flavour enhancer","sweetener");

const ADD_EN = {
  "Sulfites": ["Sulphites","SIGHI: 2, liberator","Wine, dried fruit, vinegar, prawns."],
  "Benzoates": ["Benzoates","SIGHI: 2, liberator","Soft drinks, sauces, low-sugar jams."],
  "Sorbates": ["Sorbates","SIGHI: 2, liberator","Common preservatives."],
  "Glutamates": ["Glutamates","SIGHI: 2, liberator","Flavour enhancers."],
  "Tartrazine": ["Tartrazine","SIGHI: 3, liberator","Yellow azo dye."],
  "Jaune orangé S": ["Sunset yellow","SIGHI: 3, liberator","Azo dye."],
  "Colorants azoïques rouges": ["Red azo dyes","SIGHI: 2, liberator","Azorubine, ponceau."],
  "Rouge allura": ["Allura red","SIGHI: 2, liberator","Azo dye."],
  "Carraghénanes": ["Carrageenan","SIGHI: 2, liberator","Seaweed thickener, common in dairy desserts."],
  "Gomme de guar": ["Guar gum","SIGHI: 1, liberator","Thickener."],
  "Acide citrique": ["Citric acid","SIGHI: 1","Very common acidifier."],
  "Nitrites et nitrates": ["Nitrites and nitrates","","Contradictory SIGHI data on histamine; best limited for quality."],
  "Vitamine C": ["Vitamin C","","Well tolerated (SIGHI: 0)."],
  "Lécithine": ["Lecithin","","Well tolerated (SIGHI: 0)."],
  "Gomme xanthane": ["Xanthan gum","","Well tolerated (SIGHI: 0)."],
  "Pectine": ["Pectin","","Fruit fibre (SIGHI: 0)."],
  "Bicarbonate de sodium": ["Sodium bicarbonate","","Raising agent (SIGHI: 0)."],
  "Dioxyde de carbone": ["Carbon dioxide","","Fizz in drinks."],
  "Carbonate de calcium": ["Calcium carbonate","","Mineral."],
  "Azote": ["Nitrogen","","Packaging gas."]
};
const PROF_EN = {
  allergies: ["My allergies","One or more known allergies (peanut, milk, nickel, dust…). Spotted in food, dishes, skincare, make-up and household products."],
  saisonnier: ["Seasonal allergy","During pollen peaks, lighten the histamine load of meals."],
  intolerance: ["Histamine intolerance","Intermediate thresholds, based on the SIGHI list."],
  mastocytose: ["Mastocytosis, MCAS","The most cautious: additives and ultra-processing count too."],
  vegan: ["Vegan","No animal ingredients: meat, fish, milk, egg, honey, gelatine, carmine, beeswax…"],
  coeliaque: ["Coeliac disease","The strictest: wheat, rye, barley, spelt, kamut, malt, oats not certified gluten-free, and “traces of gluten” warnings too."],
  sansgluten: ["Gluten-free","Wheat, rye, barley, spelt, kamut, malt… spotted, including in trace warnings."],
  fodmap: ["Low FODMAP","Wheat, onion, garlic, pulses, milk, honey, apple, polyols (sorbitol…) spotted. Portion size matters, according to Monash University."],
  sanslactose: ["Lactose-free","Milk, cream, whey, milk powder… Aged cheeses and butter contain very little."],
  sanssucre: ["No added sugar","Sugar, syrups, dextrose, maltodextrin… Sugars naturally present (fruit, milk) are not counted."],
  additifs: ["Additives, preservatives","Choose the additive families to avoid, or type your E numbers directly."],
  enfant: ["Early childhood","French public health guidance by age, new foods spotted in baby jars, and a log of reactions (colic, rashes…)."],
  enceinte: ["Pregnant","Note what your doctor or midwife told you to avoid: the app spots it in food, dishes and skincare."],
  traitement: ["Ongoing treatment","Note the foods your doctor or pharmacist told you to avoid with your treatment: the app spots them in food, dishes and recipes."],
  complements: ["My food supplements","Note the supplements you take: the app flags a build-up when a product already contains them (caffeine, vitamin D, iron…)."],
  premeno: ["Perimenopause, menopause","Note what your doctor advised, or what you noticed yourself: the app spots it for you."],
  ceto: ["Ketogenic","Carbohydrates per 100 g."],
  healthy: ["Healthy body","Calories, sugars, fat and fibre, simply to know. No targets, no pressure."],
  diabete: ["Type 1 diabetes","Carbohydrates per portion, clearly, to help you count. No dose calculation: follow your care team's advice."],
  diabete2: ["Type 2 diabetes","Sugars, fibre and carbohydrates per portion, for everyday choices. Goals are set with your doctor."],
  fer: ["Iron deficiency","Haem or non-haem iron, and what helps or hinders absorption. Just a guide: follow your doctor’s advice."],
  anti: ["Anti-inflammatory eating","What supports (omega-3, vegetables, colourful fruit, pulses, olive oil) and what to limit (sugars, processed meat, ultra-processed)."],
  cycle: ["Menstrual cycle","Gentle guides by cycle phase, and your own observations. Nothing medical."],
  tsa: ["Autism, sensory needs","Safe foods, liked or refused textures. No judgement: everyone at their own pace."],
  libre: ["No restrictions","Only the quality gauge is shown."]
};
const MES_EN = [
  ["Raw rice", "1/3 glass raw (≈ 1 glass once cooked)"],
  ["Short dry pasta (penne, macaroni)", "3/4 glass dry"],
  ["Couscous, quinoa, raw", "1/3 glass raw"],
  ["Dried lentils, chickpeas", "1/3 glass dry"],
  ["Rolled oats", "1/2 glass"],
  ["Flour", "1 tablespoon ≈ 10 g"],
  ["Sugar", "1 teaspoon ≈ 5 g"],
  ["Milk, water, juice", "1 glass = 250 ml"]
];
const MES_MAIN_EN = ["1 tablespoon of oil","1 knob of butter","1 handful of nuts","1 slice of bread","1 medium fruit (apple, pear)","Meat or fish the size of your palm"];
const MES_MAIN_VAL_EN = ["≈ 10 g","≈ 5 to 10 g","≈ 25 to 30 g","≈ 30 to 40 g","≈ 150 g","≈ 100 to 120 g"];
const WAITER_EN = [
  "Are the fish and meat fresh today?",
  "Are the sauces homemade? Do they contain wine, tomato, vinegar or a stock cube?",
  "Are dishes prepared to order, or reheated?",
  "Can I have the sauce on the side?"
];

if (LANG === 'en'){
  ADDITIVES.forEach(a => { const e = ADD_EN[a.n]; if (e){ a.n = e[0]; if (e[1]) a.s = e[1]; a.why = e[2]; } });
  Object.entries(PROF_EN).forEach(([k, e]) => { if (PROFILES[k]){ PROFILES[k].n = e[0]; PROFILES[k].d = e[1]; } });
  MESURES.forEach((r, i) => { r[0] = MES_EN[i][0]; r[3] = MES_EN[i][1]; });
  MESURES_MAIN.forEach((r, i) => { r[0] = MES_MAIN_EN[i]; r[1] = MES_MAIN_VAL_EN[i]; });
  WAITER_QUESTIONS.splice(0, WAITER_QUESTIONS.length, ...WAITER_EN);
  window.SIGHI_EDITION = "29 August 2024";
}

/* ---------- Textes de l'appli (clé = texte français) ---------- */
const EN = {
  "Plutôt doux":"Rather gentle", "Avec modération":"In moderation", "Avec prudence":"With caution", "Plutôt à éviter aujourd'hui":"Better avoided today",
  "Produit simple":"Simple product", "Un peu transformé":"Somewhat processed", "Très transformé":"Highly processed", "Ultra-transformé, chargé en additifs":"Ultra-processed, loaded with additives",
  "Convient":"Suitable", "Peu adapté":"Not very suitable", "Pas adapté":"Not suitable",
  "Contient de l'histamine":"Contains histamine", "Libérateur d'histamine":"Histamine liberator", "Bloqueur de DAO":"DAO blocker", "Autres amines":"Other amines", "Fermenté":"Fermented", "Fraîcheur décisive":"Freshness is key", "Maturé, affiné":"Aged, cured",
  "SOURCE":"Information at a given moment, based on the SIGHI list of {d} (histamine) and Open Food Facts (composition). Nothing medical: everyone reacts differently. This app replaces neither your doctor nor your treatment.",
  "Additif":"Additive", "Additif non naturel : à limiter.":"Non-natural additive: best limited.",
  "Conserve":"Canned", "Les conserves sont à éviter : l'histamine s'y accumule.":"Canned food is best avoided: histamine builds up in it.",
  "Fumé":"Smoked", "Le fumage favorise l'histamine.":"Smoking encourages histamine.",
  "Affiné ou maturé":"Aged or cured", "La maturation crée de l'histamine.":"Ageing creates histamine.",
  "Mariné":"Marinated", "Marinade souvent vinaigrée ou fermentée.":"Marinades are often vinegary or fermented.",
  "La fermentation produit de l'histamine.":"Fermentation produces histamine.",
  "Le poisson ou la viande sont-ils vraiment frais du jour ?":"Are the fish or meat really fresh today?",
  "Pas assez de données":"Not enough data",
  "Pas de repères nutritionnels pour ce produit.":"No nutrition guide for this product.",
  "Repères nutritionnels":"Nutrition guide",
  "DIABETE_BIG":"<b>{c} g</b> of carbohydrates <span>for a {g} g portion</span>",
  "DIABETE_SMALL":"Of which sugars: {s} g · fibre: {f} g. This guide helps you count; quantities are decided with your care team.",
  "Portion":"Portion", "Calories":"Calories", "Glucides":"Carbohydrates", "dont sucres":"of which sugars", "Matières grasses":"Fat", "Fibres":"Fibre",
  "Sans balance : repères avec un verre":"No scales: guide using a glass",
  "Portion en grammes":"Portion in grams", "Ajouter à ma journée":"Add to my day", "Ajouté à votre journée":"Added to your day",
  "Nous n'avons pas trouvé assez d'informations pour vous répondre. Vous pouvez photographier la liste d'ingrédients, ou la taper.":"We couldn't find enough information to answer. You can photograph the ingredients list, or type it in.",
  "Histamine":"Histamine", " · données incertaines selon la SIGHI, jauge adoucie":" · uncertain data according to SIGHI, gauge softened",
  "Qualité du produit":"Product quality", "Fait maison ou industriel : à demander.":"Homemade or industrial: worth asking.", "Transformation NOVA {n} sur 4":"NOVA processing {n} out of 4",
  "Bio":"Organic", "Non bio":"Not organic", "Information de qualité, sans effet sur la jauge histamine.":"Quality information, no effect on the histamine gauge.",
  "À la tablée":"At the table", "qualité":"quality", "pas assez de données":"not enough data", "plutôt doux":"rather gentle", "plutôt à éviter":"better avoided", "avec prudence":"with caution",
  "À savoir":"Good to know", "d'excellents aliments":"excellent foods", "un excellent aliment":"an excellent food",
  "NUANCE":"{x}: {y} for most people's health, to be limited only with histamine sensitivity or during an allergy peak.",
  "Absent de la liste SIGHI : classement prudent par analogie.":"Not in the SIGHI list: cautious rating by analogy.",
  "Note SIGHI : {s} sur 3":"SIGHI rating: {s} out of 3", ", données incertaines":", uncertain data", " Niveau retenu par l'appli : {l}.":" Level used by the app: {l}.",
  "<b>Vous le tolérez bien</b> : retiré de votre calcul. ":"<b>You tolerate it well</b>: removed from your calculation. ",
  "Retirer « je le tolère bien »":"Remove “I tolerate it well”", "Je le tolère bien":"I tolerate it well",
  "Agit sur l'histamine ({s}). ":"Acts on histamine ({s}). ",
  "Pourquoi ce résultat":"Why this result", "Questions à poser":"Questions to ask",
  "Produit : ":"Product: ", "Mon profil : ":"My profile: ", "sans contrainte":"no restrictions", "Mon avis :":"My feedback:",
  "Mon avis sur Juste une Assiette":"My feedback on Juste une Assiette", "Donner mon avis":"Give my feedback", " sur ce résultat":" on this result",
  "MESURES_INTRO":"No scales? An ordinary water glass (250 ml) is enough. These are rough guides, not rules: every appetite is different, and children's portions are smaller.",
  "Aliment":"Food", "1 verre":"1 glass", "Portion habituelle":"Usual portion", "À la main":"By hand",
  "Ma journée":"My day", "g de glucides":"g of carbohydrates", "g glucides":"g carbs", "Remettre à zéro":"Reset",
  "Ajoutez un produit depuis sa fiche pour suivre vos repères du jour, simplement pour savoir.":"Add a product from its page to follow your day's figures, simply to know.",
  "Recherche du produit…":"Looking up the product…", "Produit sans nom":"Unnamed product",
  "Pas de connexion pour l'instant. Vous pouvez photographier la liste d'ingrédients : l'analyse se fait sur le téléphone.":"No connection right now. You can photograph the ingredients list: the analysis runs on your phone.",
  "Produit inconnu":"Unknown product",
  "NOTFOUND":"The code {c} isn't in Open Food Facts yet. Photograph the ingredients list: we'll analyse it anyway.",
  "Photographier les ingrédients":"Photograph the ingredients",
  "Vous pouvez aussi ajouter ce produit sur openfoodfacts.org pour aider les suivants.":"You can also add this product on openfoodfacts.org to help the next person.",
  "Derniers scans":"Recent scans", "Arrêter":"Stop", "Visez le code-barres":"Aim at the barcode", "Ouverture de la caméra…":"Opening the camera…", "Scanner un code-barres":"Scan a barcode",
  "La caméra n'est pas accessible ici. Autorisez-la dans les réglages, ou tapez le code sous le code-barres.":"The camera isn't available here. Allow it in your settings, or type the number under the barcode.",
  "Un code-barres compte 8 ou 13 chiffres.":"A barcode has 8 or 13 digits.",
  "Lecture de la photo… (la première fois, cela peut prendre une minute)":"Reading the photo… (the first time, this can take a minute)",
  "Lecture… {p} %":"Reading… {p}%", "Texte lu. Corrigez-le si besoin, puis lancez l'analyse.":"Text read. Correct it if needed, then run the analysis.",
  "La lecture de photo n'est pas disponible ici. Vous pouvez taper ou dicter le texte.":"Photo reading isn't available here. You can type or dictate the text.",
  "Liste d'ingrédients":"Ingredients list", "Analyse du texte":"Text analysis",
  "Aucun plat reconnu. Essayez de décrire le plat avec ses ingrédients : « poulet, riz, courgettes ».":"No dish recognised. Try describing the dish with its ingredients: “chicken, rice, courgettes”.",
  "Recette probable : {i}. Chaque restaurant a la sienne.":"Likely recipe: {i}. Every restaurant has its own.", "D'après la description":"Based on the description",
  "{n} plats semblent possibles":"{n} dishes look possible", "1 plat semble possible":"1 dish looks possible", "Aucun plat ne semble simple":"No dish looks simple",
  "pour toute la tablée":"for the whole table", "pour vous":"for you", ", sous réserve des questions au serveur.":", subject to the questions for the waiter.",
  "Questions utiles dans tout restaurant":"Useful questions in any restaurant",
  "Aucun aliment trouvé. Il sera ajouté dans une prochaine version.":"No food found. It will be added in a future version.",
  " · aliment brut":" · unprocessed food",
  "Sans contrainte":"No restrictions", "Retirer":"Remove", "vous":"you", "{n} rejoint la tablée.":"{n} joins the table.", "Votre profil est enregistré.":"Your profile is saved.", "Moi":"Me"
};
window.T = (s, vars) => {
  let out = LANG === 'en' && EN[s] != null ? EN[s] : s;
  if (vars) Object.entries(vars).forEach(([k, v]) => out = out.split('{' + k + '}').join(v));
  return out;
};
/* Textes français pour les clés codées */
const FR_KEYS = {
  "SOURCE":"Suggestion d'information à un instant donné, d'après la liste SIGHI du {d} (histamine) et Open Food Facts (composition). Rien de médical : chaque personne réagit différemment. Cette appli ne remplace ni votre médecin, ni votre traitement.",
  "DIABETE_BIG":"<b>{c} g</b> de glucides <span>pour une portion de {g} g</span>",
  "DIABETE_SMALL":"Dont sucres : {s} g · fibres : {f} g. Ce repère aide à compter ; les quantités, elles, se décident avec l'équipe soignante.",
  "NUANCE":"{x} : {y} pour la santé de la plupart des gens, à limiter seulement en cas de sensibilité à l'histamine ou pendant un pic allergique.",
  "MESURES_INTRO":"Pas de balance ? Un verre à eau ordinaire (25 cl) suffit. Ce sont des repères approximatifs, pas des consignes : chaque appétit est différent, et les portions d'enfant sont plus petites.",
  "NOTFOUND":"Le code {c} n'est pas encore dans Open Food Facts. Photographiez la liste d'ingrédients : nous l'analyserons quand même."
};
const baseT = window.T;
window.T = (s, vars) => baseT(LANG === 'fr' && FR_KEYS[s] ? FR_KEYS[s] : s, vars);

/* ---------- Textes de la page ---------- */
const PAGE_EN = [
  ['title', 'Juste une Assiette'],
  ['header p', 'Scan, understand, choose gently.'],
  ['#viewfinder .hint', 'Place the barcode inside the plate'],
  ['#viewfinder .tap', 'Tap the plate'],
  ['#scan-btn', 'Scan a barcode'],
  ['#code', 'Or type the barcode number', 'placeholder'],
  ['#t-ingphoto', 'Photograph the ingredients list'],
  ['#t-voice', 'Say a food or the ingredients'],
  ['#ing-panel summary', 'Type or dictate ingredients'],
  ['#ing-text', 'E.g.: wheat flour, sugar, cocoa butter, emulsifier E322, flavouring…', 'placeholder'],
  ['#ing-go', 'Analyse'],
  ['#v-menu h2', 'At a restaurant, with friends'],
  ['#v-menu .lead', "Photograph the menu, or say what's on the plate. You'll see at a glance whether at least one dish looks possible."],
  ['#t-menuphoto', 'Photograph the menu'],
  ['#menu-text', 'One dish per line. E.g.:\nMargherita pizza\nRoast chicken, chips\nCod fillet, carrot purée', 'placeholder'],
  ['#menu-go', 'Analyse these dishes'],
  ['#v-food h2', 'Fruit, vegetables, fresh counter'],
  ['#v-food .lead', "For anything without a barcode."],
  ['#search', 'Search for a food: avocado, cod…', 'placeholder'],
  ['#v-table h2', 'My profile'],
  ['#t-loupe', 'Magnifier: enlarge a label'], ['#t-lpzoom', 'Enlarge'], ['#loupe-lampe', 'Light'], ['#loupe-fige', 'Freeze image'], ['#loupe-close', 'Close'],
  ['#invites .lead', 'Family, friends: each scan gives an answer for every ticked person.'],
  ['#me-panel summary', 'Edit my profile'],
  ['#me-form .btn', 'Save'],
  ['#person-name', 'Guest’s first name', 'placeholder'],
  ['#person-form .btn', 'Add to my guests'],
  ['#v-info h2', 'Our way of seeing things'],
  ['#v-info .promise', '<p><b>Nothing medical.</b> This app gives occasional information, at a given moment, when you ask for it. It replaces neither your doctor nor your treatment.</p><p><b>Everyone is different.</b> A food one person tolerates well may bother another. Your own experience counts.</p><p><b>Our sources.</b> Histamine: the SIGHI list (Swiss Interest Group Histamine Intolerance), edition of 29 August 2024. Composition, additives, processing and labels: Open Food Facts.</p>', 'html'],
  ['#v-info h3:nth-of-type(1)', 'Two gauges, never mixed up'],
  ['#v-info .promise + h3 + p', '<b>Histamine</b> depends on your sensitivity: content, liberators, DAO blockers, preparation and additives that act on histamine. A strawberry has nothing bad about it in itself.', 'html'],
  ['#v-info .promise + h3 + p + p', '<b>Product quality</b> concerns everyone: additives, texturing agents, flavourings, ultra-processing. Organic status is shown separately.', 'html'],
  ['#v-info h3:nth-of-type(2)', 'Everyday rules'],
  ['#v-info h3:nth-of-type(2) + p', 'Avoid canned food. Fish only when very fresh, caught the same day. Avoid dry-cured or aged meats. Better to freeze leftovers than keep them in the fridge.'],
  ['#v-info h3:nth-of-type(3)', 'For people with mastocytosis'],
  ['#v-info h3:nth-of-type(3) + p', 'SIGHI states that its list is mainly aimed at histamine intolerance and may not be enough for mastocytosis or MCAS. That is why this profile is the most cautious in the app. Your doctor remains your first point of reference.'],
  ['#v-info h3:nth-of-type(4)', 'Quantities without scales'],
  ['#v-info .source', 'Ratings checked against the SIGHI list, edition of 29 August 2024. When a food isn\'t in it, the app rates it by analogy and says so on its page. Review by a dietitian is recommended before public release.'],
  ['nav [data-tab=scan] span', 'Scan'], ['nav [data-tab=menu] span', 'Restaurant'], ['nav [data-tab=food] span', 'Foods'], ['nav [data-tab=table] span', 'My profile'], ['nav [data-tab=info] span', 'Info'],
  ['#result-close', 'Close'],
  ['#welcome h2', 'Welcome'],
  ['#welcome .inner > p', 'This app helps you spot, in one gesture, the histamine, additives and degree of processing in what you eat. Without judging, and with nuance.'],
  ['#welcome .promise', '<p><b>Nothing medical.</b> It is a suggestion of information, based on cited lists and sources. It replaces neither your doctor nor your treatment.</p><p><b>Everyone is different.</b> You remain the best judge of what suits you.</p>', 'html'],
  ['#welcome-form h3:nth-of-type(1)', 'Your first name'],
  ['#w-name', 'Optional', 'placeholder'],
  ['#welcome-form h3:nth-of-type(2)', 'What applies to you'],
  ['#welcome-form .btn', 'Got it, let\'s start']
];
function applyPage(){
  if (LANG === 'en') PAGE_EN.forEach(([sel, txt, mode]) => {
    const el = document.querySelector(sel); if (!el) return;
    if (mode === 'placeholder') el.placeholder = txt;
    else if (mode === 'html') el.innerHTML = txt;
    else el.textContent = txt;
  });
  document.querySelectorAll('[data-lang]').forEach(b => {
    b.setAttribute('aria-pressed', b.dataset.lang === LANG ? 'true' : 'false');
    b.addEventListener('click', () => { try { localStorage.setItem('langue', b.dataset.lang); } catch(e){} location.reload(); });
  });
}
applyPage();
})();
