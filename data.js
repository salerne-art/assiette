/* Base vérifiée avec la liste SIGHI « Food Compatibility List », édition du 29/08/2024
   (Swiss Interest Group Histamine Intolerance, échelle 0 à 3).
   l  : niveau utilisé par l'appli (0 très faible · 1 faible · 2 élevé · 3 très élevé)
   sg : note SIGHI d'origine (null = aliment absent de la liste : classement prudent par analogie)
   Étiquettes : H contient de l'histamine · L libérateur · D bloqueur de DAO (« B » chez la SIGHI)
                A autres amines · F fermenté · P fraîcheur décisive (« H! » chez la SIGHI) · C maturé, affiné */
window.SIGHI_EDITION = "29 août 2024";
/* Adresse qui reçoit les avis des testeurs (laisser vide pour masquer le bouton) */
window.CONTACT_EMAIL = "justeuneassiette@gmail.com";

window.FOODS = [
  // Légumes
  {n:"Tomate", k:["tomate","concentre de tomate","coulis de tomate","puree de tomate","ketchup","sauce tomate"], l:2, sg:2, t:"HL", g:"Légumes", note:"Le concentré, le coulis et le ketchup sont plus concentrés que la tomate fraîche."},
  {n:"Épinard", k:["epinard"], l:2, sg:2, t:"", g:"Légumes"},
  {n:"Aubergine", u:1, k:["aubergine"], l:2, sg:2, t:"H", g:"Légumes"},
  {n:"Avocat", k:["avocat"], l:2, sg:2, t:"HL", g:"Légumes"},
  {n:"Champignons", k:["champignon","cepe","girolle"], l:2, sg:2, t:"", g:"Légumes"},
  {n:"Choucroute", k:["choucroute","chou fermente"], l:3, sg:3, t:"HF", g:"Légumes"},
  {n:"Poivron doux", k:["poivron"], l:0, sg:0, t:"", g:"Légumes"},
  {n:"Courgette", k:["courgette"], l:0, sg:0, t:"", g:"Légumes"},
  {n:"Carotte", k:["carotte"], l:0, sg:0, t:"", g:"Légumes"},
  {n:"Potiron, courge", k:["potiron","courge","butternut","potimarron","citrouille"], l:0, sg:0, t:"", g:"Légumes"},
  {n:"Pomme de terre", k:["pomme de terre","fecule de pomme de terre"], l:0, sg:0, t:"", g:"Légumes"},
  {n:"Patate douce", k:["patate douce"], l:0, sg:0, t:"", g:"Légumes"},
  {n:"Brocoli", k:["brocoli"], l:0, sg:0, t:"", g:"Légumes"},
  {n:"Chou-fleur", k:["chou fleur"], l:0, sg:0, t:"", g:"Légumes"},
  {n:"Concombre", k:["concombre"], l:0, sg:0, t:"", g:"Légumes"},
  {n:"Salade, laitue", k:["laitue","salade","iceberg"], l:0, sg:0, t:"", g:"Légumes"},
  {n:"Betterave", k:["betterave"], l:0, sg:0, t:"", g:"Légumes"},
  {n:"Oignon", k:["oignon"], l:1, sg:1, t:"L", g:"Légumes"},
  {n:"Ail", k:["ail"], l:1, sg:1, t:"", g:"Légumes"},
  {n:"Poireau", u:1, k:["poireau"], l:1, sg:1, t:"", g:"Légumes"},
  {n:"Haricot vert", k:["haricot vert"], l:1, sg:1, t:"", g:"Légumes"},
  {n:"Petits pois", k:["petit pois","petits pois"], l:1, sg:1, t:"", g:"Légumes"},
  // Légumineuses
  {n:"Lentilles", k:["farine de lentille","lentille"], l:2, sg:2, t:"", g:"Légumineuses"},
  {n:"Pois chiches", k:["farine de pois chiche","pois chiche","houmous"], l:2, sg:2, t:"", g:"Légumineuses"},
  {n:"Haricots secs", k:["haricot rouge","haricot blanc","haricot noir","flageolet","legumineuses"], l:2, sg:2, t:"L", g:"Légumineuses"},
  {n:"Soja, tofu", k:["soja","tofu","farine de soja"], l:2, sg:2, t:"", g:"Légumineuses"},
  {n:"Sauce soja", k:["sauce soja","tamari"], l:3, sg:3, t:"F", g:"Légumineuses"},
  {n:"Miso, tempeh", k:["miso","tempeh"], l:3, sg:null, t:"F", g:"Légumineuses", note:"Absents de la liste SIGHI : classés comme la sauce soja, soja fermenté."},
  {n:"Arachide, cacahuète", k:["arachide","cacahuete","beurre de cacahuete"], l:2, sg:2, t:"", g:"Fruits à coque"},
  // Fruits
  {n:"Fraise", k:["fraise"], l:2, sg:2, t:"AL", g:"Fruits"},
  {n:"Framboise", k:["framboise"], l:2, sg:2, t:"", g:"Fruits"},
  {n:"Orange", k:["orange","jus d orange","mandarine","clementine"], l:3, sg:3, t:"AL", g:"Fruits", note:"Mandarine et clémentine sont classées ici par prudence, comme l'orange."},
  {n:"Citron, pamplemousse", k:["citron","citron vert","pamplemousse","jus de citron"], l:2, sg:2, t:"AL", g:"Fruits"},
  {n:"Kiwi", u:1, k:["kiwi"], l:2, sg:2, t:"L", g:"Fruits"},
  {n:"Ananas", k:["ananas"], l:2, sg:2, t:"AL", g:"Fruits"},
  {n:"Papaye", k:["papaye"], l:2, sg:2, t:"AL", g:"Fruits"},
  {n:"Banane", k:["banane"], l:2, sg:2, t:"A", g:"Fruits", note:"Plus elle est mûre, plus elle est riche en amines."},
  {n:"Poire", k:["poire"], l:1, sg:1, t:"A", g:"Fruits"},
  {n:"Prune", k:["prune","pruneau"], l:1, sg:1, t:"L", g:"Fruits"},
  {n:"Raisins secs, dattes", k:["raisin sec","datte","fruits secs","abricot sec","figue seche"], l:0, sg:0, t:"", g:"Fruits", note:"Bien tolérés en eux-mêmes, mais souvent traités aux sulfites : regardez l'étiquette."},
  {n:"Pomme", k:["pomme"], l:0, sg:0, t:"", g:"Fruits"},
  {n:"Myrtille", k:["myrtille"], l:0, sg:0, t:"", g:"Fruits"},
  {n:"Melon", u:1, k:["melon"], l:0, sg:0, t:"", g:"Fruits"},
  {n:"Abricot", k:["abricot"], l:0, sg:0, t:"", g:"Fruits"},
  {n:"Cerise", k:["cerise"], l:0, sg:0, t:"", g:"Fruits"},
  {n:"Raisin", u:1, k:["raisin"], l:0, sg:0, t:"", g:"Fruits"},
  {n:"Mangue", u:1, k:["mangue"], l:1, sg:1, t:"", g:"Fruits"},
  {n:"Pastèque", u:1, k:["pasteque"], l:1, sg:1, t:"", g:"Fruits"},
  {n:"Noix de coco", k:["noix de coco","lait de coco","coco"], l:1, sg:1, t:"", g:"Fruits à coque", note:"L'huile de coco, elle, est bien tolérée."},
  {n:"Huile de coco", k:["huile de coco","graisse de coco"], l:0, sg:0, t:"", g:"Fruits à coque"},
  // Fruits à coque et graines
  {n:"Noix", k:["noix","cerneau"], l:3, sg:3, t:"AL", g:"Fruits à coque"},
  {n:"Noix de cajou", k:["noix de cajou","cajou"], l:1, sg:1, t:"AL", g:"Fruits à coque"},
  {n:"Noisette", k:["noisette"], l:1, sg:1, t:"L", g:"Fruits à coque"},
  {n:"Amande", k:["amande"], l:1, sg:1, t:"", g:"Fruits à coque"},
  {n:"Macadamia", k:["macadamia"], l:0, sg:0, t:"", g:"Fruits à coque"},
  {n:"Graines de courge", k:["graine de courge"], l:0, sg:0, t:"A", g:"Fruits à coque"},
  // Poissons et produits de la mer
  {n:"Poisson très frais", k:["poisson","cabillaud","colin","merlu","sole","truite","dorade","bar","lieu","saumon"], l:1, sg:0, t:"P", g:"Poissons", note:"La SIGHI le note 0 s'il est pêché du jour ou surgelé dès la pêche. L'appli reste plus prudente, car en magasin la fraîcheur est rarement certaine."},
  {n:"Thon, anchois", k:["thon","anchois"], l:3, sg:3, t:"HA", g:"Poissons"},
  {n:"Maquereau, sardine, hareng", k:["maquereau","sardine","hareng"], l:3, sg:null, t:"HP", g:"Poissons", note:"Absents de la liste SIGHI : classés comme le thon, car ils forment très vite de l'histamine."},
  {n:"Poisson fumé ou mariné", u:1, k:["saumon fume","poisson fume","truite fumee","surimi","rollmops"], l:3, sg:3, t:"H", g:"Poissons", note:"Note SIGHI : 3 pour le poisson fumé en général, 2 pour le saumon fumé."},
  {n:"Fruits de mer", k:["crevette","moule","huitre","crabe","homard","calamar","fruits de mer","coquillage","saint jacques"], l:2, sg:2, t:"LP", g:"Poissons"},
  // Viandes
  {n:"Bœuf, veau, volaille frais", k:["boeuf","veau","agneau","viande","poulet","dinde","canard","volaille"], l:0, sg:0, t:"P", g:"Viandes", note:"Fraîche et cuite rapidement."},
  {n:"Porc frais", u:1, k:["porc"], l:1, sg:1, t:"P", g:"Viandes"},
  {n:"Viande hachée", k:["viande hachee","steak hache"], l:2, sg:2, t:"AP", g:"Viandes", note:"Note SIGHI : 2 si préemballée ou en libre-service, 0 si hachée devant vous et mangée aussitôt."},
  {n:"Jambon cuit", k:["jambon cuit","jambon blanc","blanc de poulet","blanc de dinde"], l:1, sg:null, t:"P", g:"Viandes", note:"Absent de la liste SIGHI. À consommer dès l'ouverture."},
  {n:"Saucisses", u:1, k:["saucisse","merguez","knack","chipolata","cervelas"], l:2, sg:2, t:"H", g:"Viandes"},
  {n:"Charcuterie sèche ou affinée", u:1, k:["saucisson","chorizo","jambon cru","jambon sec","salami","coppa","pancetta","bresaola","rosette","lardon","bacon","pepperoni"], l:3, sg:3, t:"HAC", g:"Viandes", note:"C'est la maturation qui crée l'histamine."},
  {n:"Abats", k:["foie","rognon","abats"], l:2, sg:2, t:"LP", g:"Viandes"},
  // Œufs et laitages
  {n:"Œuf entier", k:["oeuf","oeufs entiers"], l:1, sg:1, t:"L", g:"Œufs et laitages", note:"Le blanc est un léger libérateur ; le jaune seul est bien toléré."},
  {n:"Jaune d'œuf", k:["jaune d oeuf"], l:0, sg:0, t:"", g:"Œufs et laitages"},
  {n:"Lait", u:1, k:["lait","lait entier","lait ecreme","lait en poudre"], l:0, sg:0, t:"", g:"Œufs et laitages"},
  {n:"Crème liquide", k:["creme liquide","creme"], l:0, sg:0, t:"", g:"Œufs et laitages"},
  {n:"Beurre doux", k:["beurre"], l:0, sg:0, t:"", g:"Œufs et laitages", note:"Le beurre de baratte ou cultivé est noté 1."},
  {n:"Fromages frais", k:["mozzarella","ricotta","mascarpone","fromage frais","fromage blanc","burrata","faisselle"], l:0, sg:0, t:"", g:"Œufs et laitages"},
  {n:"Yaourt nature", u:1, k:["yaourt","yogourt","ferments lactiques","skyr"], l:1, sg:1, t:"HF", g:"Œufs et laitages"},
  {n:"Crème fraîche, babeurre", k:["creme fraiche","creme epaisse","creme aigre","babeurre","lait ribot"], l:1, sg:1, t:"HF", g:"Œufs et laitages"},
  {n:"Kéfir", k:["kefir","lait fermente"], l:1, sg:1, t:"HAF", g:"Œufs et laitages"},
  {n:"Fromages à pâte molle ou persillée", u:1, k:["camembert","brie","roquefort","fromage bleu","bleu d auvergne","cheddar","fromage a pate molle"], l:2, sg:2, t:"HAC", g:"Œufs et laitages"},
  {n:"Fromages à pâte dure, bien affinés", k:["parmesan","comte","emmental","gruyere","beaufort","fromage","gouda vieux","mimolette"], l:3, sg:3, t:"HAC", g:"Œufs et laitages", note:"Plus l'affinage est long, plus la teneur monte. Le gouda jeune est noté 0."},
  // Céréales
  {n:"Riz", k:["riz","farine de riz"], l:0, sg:0, t:"", g:"Céréales"},
  {n:"Avoine", k:["farine d avoine","avoine","flocons d avoine"], l:0, sg:0, t:"", g:"Céréales"},
  {n:"Millet, quinoa", k:["millet","quinoa"], l:0, sg:0, t:"", g:"Céréales"},
  {n:"Maïs", u:1, k:["amidon de mais","farine de mais","mais doux","polenta"], l:0, sg:0, t:"", g:"Céréales"},
  {n:"Blé, pâtes", u:1, k:["farine de ble","ble","pates","semoule","farine","pain","baguette","pain de mie","biscotte","couscous"], l:1, sg:1, t:"", g:"Céréales"},
  {n:"Sarrasin", u:1, k:["farine de sarrasin","sarrasin","ble noir","galette de sarrasin"], l:2, sg:2, t:"", g:"Céréales", note:"La SIGHI signale des données incomplètes ; les galettes bretonnes sont concernées."},
  {n:"Germe de blé", k:["germe de ble"], l:2, sg:2, t:"AL", g:"Céréales"},
  {n:"Levure de boulanger", k:["levure"], l:0, sg:0, t:"", g:"Céréales"},
  {n:"Levain", k:["levain"], l:1, sg:null, t:"F", g:"Céréales", note:"Pas de note SIGHI propre. Fermentation longue : à tester avec prudence selon votre tolérance."},
  {n:"Extrait de levure", k:["extrait de levure","levure maltee"], l:2, sg:2, t:"L", g:"Céréales", note:"Source cachée de glutamate."},
  {n:"Bicarbonate, poudre à lever", k:["poudre a lever","levure chimique","bicarbonate"], l:0, sg:0, t:"", g:"Céréales", note:"Réaction chimique, pas une fermentation."},
  // Boissons
  {n:"Vin", k:["vin","vin blanc","vin rouge","champagne"], l:3, sg:3, t:"HALD", g:"Boissons"},
  {n:"Bière", k:["biere"], l:2, sg:2, t:"HALD", g:"Boissons"},
  {n:"Alcool fort", u:1, k:["alcool","rhum","whisky","vodka","liqueur","cognac","gin"], l:2, sg:2, t:"LD", g:"Boissons", note:"Note SIGHI : 2 pour les alcools clairs, 3 pour les alcools troubles ou colorés."},
  {n:"Thé noir", k:["the noir","the","extrait de the"], l:2, sg:2, t:"HD", g:"Boissons"},
  {n:"Thé vert, maté", k:["the vert","mate"], l:1, sg:1, t:"D", g:"Boissons"},
  {n:"Boisson énergisante", u:1, k:["taurine","boisson energisante"], l:2, sg:2, t:"D", g:"Boissons"},
  {n:"Café", k:["cafe"], l:1, sg:1, t:"", g:"Boissons", note:"Tolérance très variable d'une personne à l'autre."},
  {n:"Cacao, chocolat noir", k:["cacao","chocolat","pate de cacao","chocolat noir","chocolat au lait"], l:2, sg:2, t:"AL", g:"Sucré"},
  {n:"Chocolat blanc", u:1, k:["chocolat blanc"], l:1, sg:1, t:"", g:"Sucré"},
  {n:"Beurre de cacao", u:1, k:["beurre de cacao"], l:0, sg:0, t:"", g:"Sucré"},
  // Condiments
  {n:"Vinaigre de vin, balsamique", u:1, k:["vinaigre","vinaigre de vin","vinaigre balsamique","vinaigre de xeres"], l:3, sg:3, t:"H", g:"Condiments"},
  {n:"Vinaigre de cidre", u:1, k:["vinaigre de cidre","vinaigre de pomme"], l:1, sg:1, t:"H", g:"Condiments"},
  {n:"Moutarde", k:["moutarde"], l:2, sg:2, t:"HL", g:"Condiments"},
  {n:"Épices fortes", u:1, k:["piment","curry","poivre de cayenne","harissa","chili","paprika fort","sauce piquante"], l:2, sg:2, t:"", g:"Condiments", note:"Le piment frais est noté 1, le paprika doux 0."},
  {n:"Vanille", u:1, k:["vanille","extrait de vanille"], l:1, sg:1, t:"", g:"Condiments"},
  {n:"Sel iodé", k:["sel iode"], l:2, sg:2, t:"L", g:"Condiments", note:"Le sel non iodé n'est pas en cause."},
  {n:"Sucre, miel, sirop d'érable", k:["sucre","sucre de canne","miel","sirop d erable"], l:0, sg:0, t:"", g:"Sucré"},
  {n:"Huiles végétales", k:["huile d olive","huile de colza","huile de tournesol","huile"], l:0, sg:0, t:"", g:"Condiments"},
  {n:"Herbes douces, cannelle", k:["persil","basilic","thym","romarin","cannelle","paprika doux"], l:0, sg:0, t:"", g:"Condiments"},
  {n:"Ciboulette", k:["ciboulette"], l:1, sg:1, t:"", g:"Condiments"}
];

/* Additifs, d'après la même liste SIGHI.
   hist   = agit sur l'histamine (compte dans la jauge histamine) — w : note SIGHI, s : précision
   neutre = rarement en cause
   tout autre code E = additif « à limiter » (jauge qualité) */
window.ADDITIVES = [
  {r:[220,228], n:"Sulfites", c:"hist", w:2, s:"SIGHI : 2, libérateur", why:"Vin, fruits secs, vinaigre, crevettes."},
  {r:[210,213], n:"Benzoates", c:"hist", w:2, s:"SIGHI : 2, libérateur", why:"Sodas, sauces, confitures allégées."},
  {r:[200,203], n:"Sorbates", c:"hist", w:2, s:"SIGHI : 2, libérateur", why:"Conservateurs courants."},
  {r:[620,625], n:"Glutamates", c:"hist", w:2, s:"SIGHI : 2, libérateur", why:"Exhausteurs de goût."},
  {r:[102,102], n:"Tartrazine", c:"hist", w:3, s:"SIGHI : 3, libérateur", why:"Colorant azoïque jaune."},
  {r:[110,110], n:"Jaune orangé S", c:"hist", w:3, s:"SIGHI : 3, libérateur", why:"Colorant azoïque."},
  {r:[122,124], n:"Colorants azoïques rouges", c:"hist", w:2, s:"SIGHI : 2, libérateur", why:"Azorubine, ponceau."},
  {r:[129,129], n:"Rouge allura", c:"hist", w:2, s:"SIGHI : 2, libérateur", why:"Colorant azoïque."},
  {r:[407,407], n:"Carraghénanes", c:"hist", w:2, s:"SIGHI : 2, libérateur", why:"Épaississant d'algue, fréquent dans les crèmes dessert."},
  {r:[412,412], n:"Gomme de guar", c:"hist", w:1, s:"SIGHI : 1, libérateur", why:"Épaississant."},
  {r:[330,330], n:"Acide citrique", c:"hist", w:1, s:"SIGHI : 1", why:"Acidifiant très courant."},
  {r:[249,252], n:"Nitrites et nitrates", c:"autre", why:"Données SIGHI contradictoires sur l'histamine ; à limiter pour la qualité."},
  {r:[300,302], n:"Vitamine C", c:"neutre", why:"Bien tolérée (SIGHI : 0)."},
  {r:[322,322], n:"Lécithine", c:"neutre", why:"Bien tolérée (SIGHI : 0)."},
  {r:[415,415], n:"Gomme xanthane", c:"neutre", why:"Bien tolérée (SIGHI : 0)."},
  {r:[440,440], n:"Pectine", c:"neutre", why:"Fibre de fruit (SIGHI : 0)."},
  {r:[500,500], n:"Bicarbonate de sodium", c:"neutre", why:"Poudre à lever (SIGHI : 0)."},
  {r:[290,290], n:"Dioxyde de carbone", c:"neutre", why:"Gaz des boissons."},
  {r:[170,170], n:"Carbonate de calcium", c:"neutre", why:"Minéral."},
  {r:[941,941], n:"Azote", c:"neutre", why:"Gaz de conditionnement."}
];

/* Noms écrits en toutes lettres sur les étiquettes (utile pour la photo d'ingrédients) */
window.ADDITIVE_WORDS = [
  ["anhydride sulfureux",220],["metabisulfite",223],["disulfite",223],["sulfite",221],
  ["benzoate",211],["acide benzoique",210],["nitrite",250],["nitrate",252],
  ["glutamate",621],["tartrazine",102],["sorbate",202],["acide sorbique",200],["carraghenane",407],["gomme de guar",412],["acide citrique",330]
];

/* Additifs non codés E mais qui signalent une transformation */
window.PROCESS_WORDS = ["arome","aromes","sirop de glucose","dextrose","maltodextrine","proteines de lait","isolat","amidon modifie","huile de palme","graisse vegetale","emulsifiant","epaississant","gelifiant","stabilisant","exhausteur de gout","edulcorant"];

/* Profils. kind : "hist" (jauge histamine) ou "nut" (nutrition) */
window.PROFILES = {
  libre: {n:"Sans contrainte", kind:"none", d:"Seule la jauge qualité s'affiche."},
  healthy: {n:"Corps healthy", kind:"info", d:"Calories, sucres, gras et fibres, simplement pour savoir. Aucun objectif, aucune injonction."},
  sanssucre: {n:"Sans sucre ajouté", kind:"diet", d:"Sucre, sirops, dextrose, maltodextrine… Les sucres naturellement présents (fruit, lait) ne sont pas comptés."},
  ceto: {n:"Cétogène", kind:"nut", d:"Glucides pour 100 g."},
  sansgluten: {n:"Sans gluten", kind:"diet", d:"Blé, seigle, orge, épeautre, kamut, malt… repérés, y compris dans les mentions de traces."},
  sanslactose: {n:"Sans lactose", kind:"diet", d:"Lait, crème, lactosérum, poudre de lait… Les fromages affinés et le beurre en contiennent très peu."},
  fodmap: {n:"Pauvre en FODMAP", kind:"diet", d:"Blé, oignon, ail, légumineuses, lait, miel, pomme, polyols (sorbitol…) repérés. Tout dépend de la quantité, d'après l'université Monash."},
  vegan: {n:"Végane", kind:"diet", d:"Aucun ingrédient d'origine animale : viande, poisson, lait, œuf, miel, gélatine, carmin, cire d'abeille…"},
  additifs: {n:"Additifs, conservateurs", kind:"additif", d:"Choisissez les familles d'additifs à éviter, ou écrivez directement vos codes E."},
  allergies: {n:"Mes allergies", kind:"allergie", d:"Une ou plusieurs allergies connues (arachide, lait, nickel, poussière…). Repérées dans les aliments, les plats, les soins, le maquillage et les produits de la maison."},
  saisonnier: {n:"Allergie saisonnière", kind:"hist", d:"Pendant les pics de pollen, alléger la charge d'histamine du repas."},
  intolerance: {n:"Intolérance à l'histamine", kind:"hist", d:"Seuils intermédiaires, d'après la liste SIGHI."},
  mastocytose: {n:"Mastocytose, SAMA", kind:"hist", d:"Le plus prudent : additifs et ultra-transformation comptent aussi."},
  coeliaque: {n:"Maladie cœliaque", kind:"diet", d:"Le plus strict : blé, seigle, orge, épeautre, kamut, malt, avoine non garantie sans gluten, et aussi les mentions « traces de gluten »."},
  diabete: {n:"Diabète de type 1", kind:"info", d:"Les glucides par portion, clairement, pour vous aider à compter. Aucun calcul de dose : on suit les conseils de son équipe soignante."},
  diabete2: {n:"Diabète de type 2", kind:"info", d:"Les sucres, les fibres et les glucides par portion, pour des choix au quotidien. Les objectifs se fixent avec votre médecin."},
  fer: {n:"Carence en fer", kind:"fer", d:"Fer héminique ou non, et ce qui aide ou freine son absorption. Simple repère : suivez les conseils de votre médecin."},
  anti: {n:"Alimentation anti-inflammatoire", kind:"nut", d:"Ce qui soutient (oméga-3, légumes, fruits colorés, légumineuses, huile d’olive) et ce qui est à limiter (sucres, charcuterie, ultra-transformé)."},
  cycle: {n:"Cycle menstruel", kind:"cycle", d:"Repères doux selon la phase du cycle, adaptés au SOPK ou au syndrome prémenstruel, et ce que vous voulez éviter à chaque période. Rien de médical."},
  premeno: {n:"Préménopause, ménopause", kind:"restr", d:"Notez ce que votre médecin vous a conseillé, ou ce que vous avez observé vous-même : l'appli le repère pour vous."},
  enceinte: {n:"Enceinte", kind:"restr", d:"Notez ce que votre médecin ou votre sage-femme vous a indiqué d'éviter : l'appli le repère dans les aliments, les plats et les soins."},
  enfant: {n:"Petite enfance", kind:"enfant", d:"Repères de Santé publique France selon l'âge, nouveaux aliments repérés dans les petits pots, et carnet des réactions (coliques, rougeurs…)."},
  traitement: {n:"Traitement en cours", kind:"restr", d:"Notez les aliments que votre médecin ou votre pharmacien vous a demandé d'éviter avec votre traitement : l'appli les repère dans les aliments, les plats et les recettes."},
  complements: {n:"Mes compléments alimentaires", kind:"restr", d:"Notez les compléments que vous prenez : l'appli vous signale un cumul quand un produit en contient déjà (caféine, vitamine D, fer…)."},
  tsa: {n:"TSA, sensibilités sensorielles", kind:"sens", d:"Aliments sûrs, textures aimées ou refusées. Sans jugement : chacun son rythme."}
};

/* Plats courants : ingrédients PROBABLES (une recette varie d'un restaurant à l'autre).
   i : mots qui seront analysés comme une liste d'ingrédients
   q : questions à poser au serveur */
window.DISHES = [
  {n:"Pizza", k:["pizza","margherita","calzone"], i:"tomate, mozzarella, farine, levure, huile d'olive", q:["Existe-t-il une pizza sans sauce tomate (base crème) ?","Quels fromages : frais ou affinés ?"]},
  {n:"Burger", k:["burger","hamburger","cheeseburger"], i:"steak hache, pain, fromage, ketchup, moutarde, oignon, salade, tomate", q:["Le steak est-il haché sur place ?","Peut-on retirer le fromage, la sauce et la tomate ?"]},
  {n:"Kebab", k:["kebab","doner","shawarma","gyros"], i:"viande, pain, salade, tomate, oignon, sauce blanche yaourt, piment", q:["La broche est-elle préparée le jour même ?","La sauce blanche est-elle à base de yaourt ?"]},
  {n:"Tacos", k:["tacos","french tacos"], i:"viande hachee, fromage, sauce fromagere, frites, galette de ble", q:["Peut-on l'avoir sans sauce fromagère ?"]},
  {n:"Sushi, maki", k:["sushi","maki","sashimi","california","chirashi"], i:"riz, vinaigre de riz, thon, saumon, sauce soja, algue", q:["Le poisson est-il livré et découpé du jour ?","Y a-t-il des makis végétariens (concombre, avocat) ?"]},
  {n:"Poké bowl", k:["poke","poke bowl","bowl"], i:"riz, saumon, thon, avocat, sauce soja, edamame, mangue", q:["Peut-on choisir poulet, riz, mangue, concombre ?"]},
  {n:"Couscous", k:["couscous"], i:"semoule, merguez, poulet, pois chiche, carotte, courgette, tomate, epices", q:["Le bouillon contient-il de la tomate ou un bouillon cube ?","Peut-on avoir la viande sans merguez ?"]},
  {n:"Tajine", k:["tajine"], i:"agneau, poulet, citron confit, olive, epices, pruneau", q:["Le citron confit est-il ajouté ou servi à part ?"]},
  {n:"Paella", k:["paella"], i:"riz, fruits de mer, chorizo, poulet, tomate, poivron", q:["Existe-t-il une version au poulet seul ?"]},
  {n:"Quiche", k:["quiche","tarte salee"], i:"oeuf, lait, creme fraiche, lardons, fromage, farine, beurre", q:["Les lardons sont-ils fumés ?","Quel fromage ?"]},
  {n:"Croque-monsieur", k:["croque monsieur","croque-monsieur","croque"], i:"pain, jambon cuit, emmental, beurre, lait", q:["Le jambon est-il fraîchement ouvert ?"]},
  {n:"Sandwich jambon-beurre", k:["jambon beurre","sandwich jambon"], i:"pain, jambon cuit, beurre", q:["Le jambon est-il fraîchement ouvert ?"]},
  {n:"Steak-frites", k:["steak frites","entrecote","bavette","onglet","faux filet"], i:"boeuf, pomme de terre, huile, sel", q:["Quelle sauce : au poivre, au roquefort, béarnaise ? La viande nature est la plus simple."]},
  {n:"Poulet rôti", k:["poulet roti","poulet frites","cuisse de poulet"], i:"poulet, pomme de terre, huile, sel, herbes", q:["Le jus contient-il du vin ou un bouillon cube ?"]},
  {n:"Moules-frites", k:["moules frites","moules marinieres","moules"], i:"moule, vin blanc, echalote, beurre, pomme de terre", q:["La cuisson se fait-elle au vin blanc ?"]},
  {n:"Fish and chips", k:["fish and chips","fish & chips","poisson pane"], i:"poisson, farine, biere, pomme de terre, huile", q:["La pâte à frire contient-elle de la bière ?","Le poisson est-il frais ou surgelé dès la pêche ?"]},
  {n:"Salade César", k:["cesar","caesar"], i:"salade, poulet, parmesan, croutons, anchois, sauce, oeuf", q:["Peut-on avoir la sauce et le parmesan à part ?"]},
  {n:"Salade niçoise", k:["nicoise"], i:"salade, thon, anchois, tomate, oeuf, olive, haricot vert", q:["Une salade composée sans thon ni tomate est-elle possible ?"]},
  {n:"Lasagnes, bolognaise", k:["lasagne","bolognaise","bolognese"], i:"pates, viande hachee, tomate, parmesan, vin rouge, lait", q:["La sauce est-elle faite du jour ?"]},
  {n:"Carbonara", k:["carbonara"], i:"pates, lardons, oeuf, parmesan, creme fraiche", q:["Les lardons sont-ils fumés ?"]},
  {n:"Risotto", k:["risotto"], i:"riz, bouillon, parmesan, vin blanc, beurre, oignon", q:["Le bouillon est-il maison ou en cube ?","Du vin blanc dans la cuisson ?"]},
  {n:"Pâtes au beurre ou à l'huile", k:["pates au beurre","aglio olio","pates nature"], i:"pates, beurre, huile d'olive, ail, persil", q:["Peut-on éviter le parmesan ?"]},
  {n:"Curry", k:["curry","tikka","masala","korma"], i:"poulet, curry, tomate, creme, epices, riz", q:["Existe-t-il un plat peu épicé, sans tomate ?"]},
  {n:"Pad thaï, wok", k:["pad thai","wok","nouilles sautees","chow mein"], i:"nouilles de riz, sauce soja, sauce poisson, cacahuete, oeuf, crevette", q:["Peut-on remplacer la sauce soja et retirer les cacahuètes ?"]},
  {n:"Ramen, pho", k:["ramen","pho"], i:"bouillon, nouilles, porc, oeuf, sauce soja, miso", q:["Le bouillon contient-il du miso ou de la sauce soja ?"]},
  {n:"Raclette, fondue, tartiflette", k:["raclette","fondue","tartiflette"], i:"fromage, pomme de terre, jambon cru, lardons, vin blanc", q:["Difficile à adapter : regardez plutôt les autres plats."]},
  {n:"Galette, crêpe salée", k:["galette","crepe salee","complete"], i:"sarrasin, oeuf, jambon cuit, emmental, beurre", q:["Une galette oeuf seul ou légumes est-elle possible ?"]},
  {n:"Crêpe sucrée", k:["crepe","crepe sucre"], i:"farine, oeuf, lait, sucre, beurre", q:["Garniture simple : sucre, beurre, miel, pomme ?"]},
  {n:"Omelette", k:["omelette"], i:"oeuf, beurre, sel, herbes", q:["Une omelette nature ou aux herbes est-elle possible ?"]},
  {n:"Frites", k:["frites"], i:"pomme de terre, huile, sel", q:["L'huile de friture est-elle changée souvent ?"]},
  {n:"Hot-dog", k:["hot dog","hot-dog"], i:"saucisse, pain, ketchup, moutarde, oignon", q:["Difficile à adapter."]},
  {n:"Falafel", k:["falafel"], i:"pois chiche, pain, salade, tomate, sauce tahini, houmous", q:["Une assiette sans houmous ni tomate est-elle possible ?"]},
  {n:"Tiramisu", k:["tiramisu"], i:"mascarpone, cafe, cacao, oeuf, sucre, alcool", q:["Contient-il de l'alcool ?"]},
  {n:"Mousse au chocolat, fondant", k:["mousse au chocolat","fondant","moelleux au chocolat","brownie"], i:"chocolat, oeuf, sucre, beurre", q:["Un dessert sans chocolat existe-t-il (crème brûlée, riz au lait) ?"]},
  {n:"Tarte aux fruits", k:["tarte aux fraises","tarte au citron","tarte aux pommes","tarte tatin"], i:"farine, beurre, sucre, oeuf", q:["Quel fruit ? La pomme est la plus douce."]},
  {n:"Glace, sorbet", k:["glace","sorbet"], i:"lait, sucre, creme, arome", q:["Quels parfums ? Vanille, pomme, mangue sont plus doux que fraise, chocolat ou agrumes."]}
];

window.WAITER_QUESTIONS = [
  "Le poisson et la viande sont-ils frais du jour ?",
  "Les sauces sont-elles maison ? Contiennent-elles du vin, de la tomate, du vinaigre ou un bouillon cube ?",
  "Les plats sont-ils préparés à la commande ou réchauffés ?",
  "Peut-on avoir la sauce à part ?"
];

/* Repères sans balance — valeurs approximatives, verre de 25 cl.
   [aliment, grammes dans 1 verre, portion habituelle adulte en g, repère portion] */
window.MESURES = [
  ["Riz cru", 200, 70, "1/3 de verre cru (≈ 1 verre une fois cuit)"],
  ["Pâtes courtes crues (penne, coquillettes)", 100, 80, "3/4 de verre cru"],
  ["Semoule, quinoa crus", 190, 70, "1/3 de verre cru"],
  ["Lentilles, pois chiches secs", 200, 60, "1/3 de verre sec"],
  ["Flocons d'avoine", 80, 40, "1/2 verre"],
  ["Farine", 140, null, "1 cuillère à soupe ≈ 10 g"],
  ["Sucre", 210, null, "1 cuillère à café ≈ 5 g"],
  ["Lait, eau, jus", 250, null, "1 verre = 25 cl"]
];
window.MESURES_MAIN = [
  ["1 cuillère à soupe d'huile", "≈ 10 g"],
  ["1 noisette de beurre", "≈ 5 à 10 g"],
  ["1 poignée de fruits à coque", "≈ 25 à 30 g"],
  ["1 tranche de pain", "≈ 30 à 40 g"],
  ["1 fruit moyen (pomme, poire)", "≈ 150 g"],
  ["Viande ou poisson de la taille de la paume", "≈ 100 à 120 g"]
];
