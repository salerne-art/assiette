/* Juste une Assiette : univers Corps et Maison, Ma liste, J'ai réagi, Lexique.
   Tout reste sur le téléphone : la liste personnelle et les réactions ne sont envoyées nulle part. */
(function(){
const LANG = window.LANG || 'fr';
const L = (f, e) => LANG === 'en' ? e : f;
const U = {a: L('Assiette','Plate'), c: L('Corps','Body'), m: L('Maison','Home'), v: L('Mode','Fashion'), n: L('Animaux','Pets')};
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const store = {
  get(k, d){ try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch(e){ return d; } },
  set(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch(e){} }
};
const INCO='Règlement (UE) n° 1169/2011, annexe II : les 14 allergènes alimentaires à signaler obligatoirement';
const FRAG='Règlement cosmétique (CE) n° 1223/2009, annexe III, complété par le règlement (UE) 2023/1545 ; règlement détergents (CE) n° 648/2004 : allergènes de parfum à déclarer';
const CLP='Règlement CLP (CE) n° 1272/2008 : substance classée sensibilisante ou dangereuse';
const COS='Règlement cosmétique (CE) n° 1223/2009 : substance réglementée (limites et avertissements)';
const DERM='Allergène de contact connu en dermatologie, sans classement de danger général';

const D=[
{id:'lait',n:'Lait',u:'acm',fr:['lait','lactose','caseine','caseinate','caseinate de sodium','caseinate de calcium','lactoserum','petit lait','proteines de lait','proteine de lait','babeurre','lactalbumine','lactoglobuline','poudre de lait','lait en poudre','yaourt'],en:['milk','whey','casein','sodium caseinate','calcium caseinate','buttermilk','milk protein','hydrolyzed milk protein','whey protein','lac','lactis','lactis proteinum','yogurt powder'],x:['lait de coco','lait d amande','lait d avoine','lait de soja','lait de riz','coconut milk','almond milk','oat milk','soy milk','rice milk','lait demaquillant','lait corporel','lait solaire','lait hydratant','lait pour le corps','body milk','cleansing milk','sun milk'],d:"Le lait, ses protéines (caséine, lactosérum) et son sucre (lactose). Attention : « beurre de karité », « beurre de cacao », « lait de coco » ou « lait démaquillant » ne contiennent pas de lait.",o:"Laitages, biscuits, plats préparés, charcuterie ; crèmes et masques cosmétiques ; peintures naturelles, colles et enduits à la caséine.",r:"Aliment et agent de texture ; liant dans les peintures et colles à la caséine.",s:INCO},
{id:'oeuf',n:'Œuf',u:'ac',fr:['oeuf','oeufs','jaune d oeuf','blanc d oeuf','ovalbumine','lysozyme','ovoproduit','ovoproduits'],en:['egg','eggs','egg yolk','egg white','ovalbumin','albumen','ovum','egg powder'],d:"L'œuf et ses protéines, dont l'ovalbumine et le lysozyme.",o:"Pâtisseries, pâtes fraîches, sauces ; certains fromages et vins (lysozyme) ; shampooings et masques à l'œuf.",r:"Liant, émulsifiant, conservateur (lysozyme).",s:INCO},
{id:'arachide',n:'Arachide',u:'ac',fr:['arachide','arachides','cacahuete','cacahuetes','huile d arachide'],en:['peanut','peanuts','groundnut','arachis hypogaea','arachis hypogaea oil'],d:"La cacahuète, une légumineuse et non un fruit à coque.",o:"Biscuits apéritifs, cuisines asiatiques et africaines, barres ; huiles de soin.",r:"Aliment, huile.",s:INCO},
{id:'coque',n:'Fruits à coque',u:'ac',fr:['amande','amandes','noisette','noisettes','noix','noix de cajou','cajou','noix de pecan','pecan','pistache','pistaches','noix du bresil','macadamia','huile d amande douce'],en:['almond','sweet almond','prunus amygdalus dulcis','hazelnut','corylus avellana','walnut','juglans regia','cashew','anacardium occidentale','pistachio','pistacia vera','brazil nut','bertholletia excelsa','macadamia ternifolia','macadamia integrifolia','carya illinoinensis'],x:['noix de coco','noix de muscade','noix de saint jacques'],d:"Amande, noisette, noix, cajou, pécan, pistache, noix du Brésil, macadamia. La noix de coco et la noix de muscade n'en font pas partie.",o:"Pâtisseries, pâtes à tartiner, muesli ; huiles de massage et crèmes (huile d'amande douce, de macadamia).",r:"Aliment ; huile nourrissante en cosmétique.",s:INCO},
{id:'gluten',n:'Céréales à gluten',u:'ac',fr:['gluten','ble','froment','orge','seigle','epeautre','kamut','avoine','malt','proteines de ble','farine de ble'],en:['wheat','triticum','triticum vulgare','triticum aestivum','hydrolyzed wheat protein','barley','hordeum vulgare','rye','secale cereale','spelt','oat','oats','avena sativa'],d:"Blé, orge, seigle, épeautre, kamut et avoine (inscrite sur la liste européenne, souvent mêlée au blé).",o:"Pain, pâtes, sauces, bières ; protéines de blé hydrolysées dans les shampooings et mascaras ; avoine dans les soins apaisants.",r:"Aliment ; agent filmogène et apaisant en cosmétique.",s:INCO},
{id:'soja',n:'Soja',u:'ac',fr:['soja','lecithine de soja','proteine de soja','tofu','edamame'],en:['soy','soya','glycine soja','glycine max','soy lecithin','hydrolyzed soy protein'],d:"La graine de soja et ses dérivés.",o:"Plats préparés, chocolat (lécithine), sauces ; huiles et protéines de soja en cosmétique.",r:"Émulsifiant, aliment, huile.",s:INCO},
{id:'sesame',n:'Sésame',u:'ac',fr:['sesame','tahini','tahin','gomasio'],en:['sesamum indicum','sesame oil'],d:"La graine de sésame et son huile.",o:"Pains, houmous, cuisines asiatiques ; huiles de massage.",r:"Aliment, huile.",s:INCO},
{id:'poisson',n:'Poisson',u:'a',fr:['poisson','anchois','thon','saumon','morue','colin','sardine','huile de poisson','surimi','gelatine de poisson'],en:['fish','anchovy','tuna','salmon','cod','fish oil','fish gelatin'],d:"Les poissons et leurs dérivés.",o:"Sauces (Worcestershire, nuoc-mâm), surimi, compléments d'oméga 3.",r:"Aliment, gélifiant.",s:INCO},
{id:'crustaces',n:'Crustacés',u:'a',fr:['crustaces','crevette','crevettes','crabe','homard','langoustine','langoustines','ecrevisse'],en:['crustacean','shrimp','prawn','crab','lobster'],d:"Crevettes, crabes, homards, langoustines…",o:"Soupes, sauces, surimi, cuisines asiatiques.",r:"Aliment.",s:INCO},
{id:'mollusques',n:'Mollusques',u:'a',fr:['mollusques','moule','moules','huitre','huitres','calamar','poulpe','escargot','noix de saint jacques','coquille saint jacques'],en:['mussel','oyster','squid','octopus','scallop'],d:"Moules, huîtres, calamars, poulpes, escargots…",o:"Plats de la mer, sauces d'huître.",r:"Aliment.",s:INCO},
{id:'celeri',n:'Céleri',u:'a',fr:['celeri','celeri rave'],en:['celery','celeriac','apium graveolens'],d:"Le céleri, sous toutes ses formes, y compris en graines ou en sel.",o:"Bouillons, soupes, sel de céleri, épices.",r:"Aliment, aromate.",s:INCO},
{id:'moutarde',n:'Moutarde',u:'a',fr:['moutarde','graines de moutarde'],en:['mustard','sinapis alba','brassica nigra'],d:"La graine de moutarde et ses préparations.",o:"Sauces, vinaigrettes, mayonnaises, charcuterie.",r:"Aromate, émulsifiant.",s:INCO},
{id:'lupin',n:'Lupin',u:'a',fr:['lupin','farine de lupin'],en:['lupine','lupinus'],d:"Une légumineuse, parente de l'arachide.",o:"Farines sans gluten, pâtisseries, substituts de viande.",r:"Aliment.",s:INCO},
{id:'sulfites',n:'Sulfites',u:'ac',fr:['sulfites','anhydride sulfureux','dioxyde de soufre','metabisulfite','metabisulfite de sodium','bisulfite','e220','e221','e222','e223','e224','e225','e226','e227','e228'],en:['sulphites','sulfur dioxide','sodium metabisulfite','potassium metabisulfite','sodium sulfite','sodium bisulfite'],d:"Conservateurs à base de soufre.",o:"Vins, fruits secs, crustacés ; sulfite de sodium dans certaines colorations capillaires.",r:"Conservateur, antioxydant.",s:INCO},
{id:'parfum',n:'Parfum',u:'cm',fr:['parfum','essence parfumee','composition parfumante'],en:['fragrance','aroma','perfume'],d:"Mélange de dizaines de substances dont le détail n'est pas donné. Seuls les allergènes reconnus doivent être nommés à part.",o:"Gels douche, crèmes, lessives, bougies parfumées, désodorisants, nettoyants.",r:"Donner une odeur.",off:1,s:FRAG},
{id:'isothiaz',n:'Isothiazolinones',u:'cm',fr:['isothiazolinone','isothiazolinones','benzisothiazolinone'],en:['methylisothiazolinone','methylchloroisothiazolinone','benzisothiazolinone','benzisothiazol','octylisothiazolinone','mit','mci','bit','kathon'],d:"Conservateurs très efficaces mais parmi les plus sensibilisants. La méthylisothiazolinone est interdite dans les cosmétiques sans rinçage en Europe.",o:"Peintures à l'eau, colles, lessives, liquides vaisselle, nettoyants ; certains produits rincés.",r:"Conservateur, contre les moisissures et bactéries.",off:1,s:CLP},
{id:'formol',n:'Formaldéhyde et libérateurs',u:'cm',fr:['formaldehyde','formol','formaline','bronopol'],en:['methylene glycol','dmdm hydantoin','imidazolidinyl urea','diazolidinyl urea','quaternium 15','2 bromo 2 nitropropane','sodium hydroxymethylglycinate'],d:"Le formaldéhyde et des conservateurs qui en libèrent lentement.",o:"Shampooings, savons liquides, vernis à ongles, colles, panneaux de bois aggloméré.",r:"Conservateur.",off:1,s:COS},
{id:'ppd',n:'Paraphénylènediamine (PPD)',u:'c',fr:['paraphenylenediamine','para phenylenediamine'],en:['p phenylenediamine','ppd','toluene 2 5 diamine','toluene 2 5 diamine sulfate'],d:"Colorant d'oxydation très sensibilisant.",o:"Colorations capillaires foncées, faux tatouages au « henné noir ».",r:"Colorant.",off:1,s:CLP},
{id:'resorcinol',n:'Résorcinol',u:'c',fr:['resorcine'],en:['resorcinol'],d:"Colorant réglementé, irritant pour certaines peaux.",o:"Colorations capillaires.",r:"Colorant.",off:1,s:COS},
{id:'colophane',n:'Colophane',u:'cm',fr:['colophane','acide abietique'],en:['colophonium','colophony','rosin','abietic acid','glyceryl rosinate','glyceryl hydrogenated rosinate'],d:"Résine de pin, allergène de contact fréquent.",o:"Mascaras, cires épilatoires, colles, vernis, encaustiques, adhésifs.",r:"Liant, adhérence, brillance.",off:1,s:CLP},
{id:'terebenthine',n:'Térébenthine',u:'m',fr:['terebenthine','essence de terebenthine'],en:['turpentine','turpentine oil'],d:"Solvant naturel issu de la résine de pin, sensibilisant.",o:"Diluants pour peintures à l'huile, cires, encaustiques.",r:"Solvant.",off:1,s:CLP},
{id:'acrylates',n:'Monomères acryliques',u:'cm',fr:['methacrylate de methyle'],en:['hema','hydroxyethyl methacrylate','methyl methacrylate','ethyl methacrylate','isobornyl acrylate'],d:"Petites molécules qui durcissent en résine. Une fois polymérisées (« acrylates copolymer »), elles ne posent en général plus problème.",o:"Ongles en gel, faux ongles, colles instantanées, résines.",r:"Former une résine dure.",off:1,s:CLP},
{id:'javel',n:'Eau de Javel',u:'m',fr:['eau de javel','javel','hypochlorite de sodium'],en:['sodium hypochlorite'],d:"Désinfectant irritant pour la peau, les yeux et les voies respiratoires. Ne jamais la mélanger avec un acide ou de l'ammoniaque : cela dégage un gaz dangereux.",o:"Nettoyants WC, désinfectants, détachants.",r:"Désinfecter, blanchir.",off:1,s:CLP},
{id:'ammoniaque',n:'Ammoniaque',u:'cm',fr:['ammoniaque','ammoniac'],en:['ammonia','ammonium hydroxide'],d:"Base irritante, au dégagement piquant.",o:"Nettoyants vitres et sols, colorations capillaires.",r:"Dégraisser, ouvrir les cheveux à la couleur.",off:1,s:CLP},
{id:'lanoline',n:'Lanoline',u:'c',fr:['lanoline','graisse de laine'],en:['lanolin','lanolin alcohol','lanolin oil','adeps lanae','cera lanae','wool wax'],d:"Cire issue de la laine de mouton.",o:"Baumes à lèvres, crèmes pour les mains, soins des mamelons.",r:"Nourrir, protéger.",s:DERM},
{id:'propolis',n:'Propolis',u:'c',fr:['propolis'],en:['propolis extract','propolis cera'],d:"Résine récoltée par les abeilles.",o:"Baumes, dentifrices, sprays pour la gorge.",r:"Apaiser, assainir.",s:DERM},
{id:'capb',n:'Cocamidopropyl bétaïne',u:'cm',fr:['cocamidopropyl betaine'],en:['cocamidopropyl betaine','cocamidopropylbetaine'],d:"Tensioactif doux issu de la noix de coco, bien toléré par la plupart, mais certaines personnes y réagissent.",o:"Gels douche, shampooings, liquides vaisselle.",r:"Laver, faire mousser.",s:DERM},
{id:'phenoxy',n:'Phénoxyéthanol',u:'c',fr:['phenoxyethanol'],en:['phenoxyethanol'],d:"Conservateur très courant, bien toléré par la plupart. Quelques personnes y sont sensibles.",o:"Crèmes, mascaras, lingettes, gels douche.",r:"Conservateur.",s:DERM},
{id:'octocrylene',n:'Octocrylène',u:'c',fr:['octocrylene'],en:['octocrylene'],d:"Filtre UV pouvant provoquer des réactions à la lumière chez certaines personnes.",o:"Crèmes solaires, soins de jour avec indice.",r:"Filtre UV.",s:DERM},
{id:'oxybenzone',n:'Oxybenzone',u:'c',fr:['oxybenzone'],en:['benzophenone 3','oxybenzone'],d:"Filtre UV connu pour des réactions allergiques et photoallergiques.",o:"Crèmes solaires, vernis, parfums.",r:"Filtre UV.",s:COS},
{id:'avobenzone',n:'Avobenzone',u:'c',fr:['avobenzone'],en:['butyl methoxydibenzoylmethane','avobenzone'],d:"Filtre UVA très utilisé, rarement en cause, mais possible chez les peaux sensibles à la lumière.",o:"Crèmes solaires.",r:"Filtre UV.",s:DERM},
{id:'latex',n:'Latex',u:'m',fr:['latex','caoutchouc naturel'],en:['natural rubber latex','hevea brasiliensis'],d:"Caoutchouc naturel issu de l'hévéa.",o:"Gants de ménage, élastiques, matelas, colles.",r:"Élasticité.",s:DERM}
];
const F=[
['linalool','Linalol',['linalol'],['linalool'],'Lavande, coriandre, bergamote : très présent dans les parfums.'],
['limonene','Limonène',['limonene'],['limonene','d limonene'],'Agrumes : nettoyants « au citron », parfums.'],
['geraniol','Géraniol',['geraniol'],['geraniol'],'Rose, géranium, citronnelle.'],
['citral','Citral',['citral'],['citral'],'Citronnelle, verveine, mélisse.'],
['citronellol','Citronellol',['citronellol'],['citronellol'],'Rose, géranium.'],
['eugenol','Eugénol',['eugenol'],['eugenol'],'Clou de girofle, cannelle.'],
['isoeugenol','Isoeugénol',['isoeugenol'],['isoeugenol'],'Ylang-ylang, muscade.'],
['coumarine','Coumarine',['coumarine'],['coumarin'],'Fève tonka, foin coupé.'],
['cinnamal','Cinnamal',['aldehyde cinnamique'],['cinnamal','cinnamaldehyde'],'Cannelle.'],
['cinnamyl','Alcool cinnamique',['alcool cinnamique'],['cinnamyl alcohol'],'Notes de cannelle et jacinthe.'],
['hydroxycit','Hydroxycitronellal',['hydroxycitronellal'],['hydroxycitronellal'],'Notes de muguet.'],
['benzylalc','Alcool benzylique',['alcool benzylique'],['benzyl alcohol'],'Jasmin ; sert aussi de conservateur.'],
['benzylbenz','Benzoate de benzyle',['benzoate de benzyle'],['benzyl benzoate'],'Baume du Pérou, ylang-ylang.'],
['benzylsal','Salicylate de benzyle',['salicylate de benzyle'],['benzyl salicylate'],'Notes florales, crèmes solaires parfumées.'],
['benzylcin','Cinnamate de benzyle',['cinnamate de benzyle'],['benzyl cinnamate'],'Baumes résineux.'],
['farnesol','Farnésol',['farnesol'],['farnesol'],'Tilleul, muguet ; déodorants.'],
['hexylcin','Hexyl cinnamal',['hexyl cinnamal'],['hexyl cinnamal','hexylcinnamaldehyde'],'Notes de jasmin, lessives.'],
['amylcin','Amyl cinnamal',['amyl cinnamal'],['amyl cinnamal'],'Notes de jasmin.'],
['ionone','Alpha-isométhyl ionone',['alpha isomethyl ionone'],['alpha isomethyl ionone'],'Notes de violette et d\'iris.'],
['anisalc','Alcool anisique',['alcool anisique'],['anise alcohol','anisyl alcohol'],'Notes d\'anis et d\'aubépine.'],
['oakmoss','Mousse de chêne',['mousse de chene'],['evernia prunastri','oakmoss','oak moss'],'Parfums chyprés et boisés.'],
['treemoss','Mousse d\'arbre',['mousse d arbre'],['evernia furfuracea','treemoss'],'Parfums boisés.']
];
F.forEach(f=>D.push({id:f[0],n:f[1],u:'cm',fr:f[2],en:f[3],d:"Allergène de parfum reconnu : il doit être nommé sur l'étiquette au-delà d'une faible quantité.",o:f[4]+' On le trouve dans les cosmétiques, lessives, nettoyants et bougies parfumées.',r:'Parfumer.',off:1,s:FRAG}));

const HZ=[
{k:['h317','peut provoquer une allergie cutanee','may cause an allergic skin reaction'],t:'H317',e:"Peut provoquer une allergie cutanée.",en:'May cause an allergic skin reaction.'},
{k:['h334','allergie ou d asthme','allergy or asthma symptoms'],t:'H334',e:"Peut provoquer des symptômes allergiques ou d'asthme, ou des difficultés respiratoires, par inhalation.",en:'May cause allergy or asthma symptoms or breathing difficulties if inhaled.'},
{k:['euh208','peut produire une reaction allergique','may produce an allergic reaction'],t:'EUH208',e:"Contient une substance sensibilisante en petite quantité : peut produire une réaction allergique chez les personnes sensibles.",en:'Contains a small amount of a sensitising substance: may produce an allergic reaction in sensitive people.'},
{k:['h315'],t:'H315',e:"Provoque une irritation cutanée.",en:'Causes skin irritation.'},
{k:['h319'],t:'H319',e:"Provoque une sévère irritation des yeux.",en:'Causes serious eye irritation.'},
{k:['h335'],t:'H335',e:"Peut irriter les voies respiratoires.",en:'May cause respiratory irritation.'},
{k:['h314'],t:'H314',e:"Provoque de graves brûlures de la peau et des lésions oculaires.",en:'Causes severe skin burns and eye damage.'},
{k:['h318'],t:'H318',e:"Provoque des lésions oculaires graves.",en:'Causes serious eye damage.'},
{k:['euh206'],t:'EUH206',e:"Ne pas utiliser avec d'autres produits : peut libérer des gaz dangereux (chlore).",en:'Do not use together with other products: may release dangerous gases (chlorine).'}
];


const norm = s => ' ' + String(s).toLowerCase().replace(/œ/g,'oe').replace(/æ/g,'ae').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/g,' ').trim() + ' ';
D.forEach(e => { e.keys = [...e.fr, ...e.en].map(norm); e.ex = (e.x || []).map(norm); e.ns = norm(e.n); });
const byId = Object.fromEntries(D.map(e => [e.id, e]));

let univers = store.get('univers', 'a'); if (!'acmvn'.includes(univers)) univers = 'a';
let mine = store.get('ma_liste', []);
let reacts = store.get('reactions', []);
const saveMine = () => store.set('ma_liste', mine);
const saveReacts = () => store.set('reactions', reacts);

const hit = (e, t) => { let tt = t; e.ex.forEach(x => { tt = tt.split(x).join(' '); }); return e.keys.some(k => tt.includes(k)); };
const entriesIn = t => D.filter(e => hit(e, t));
const mineHit = t => mine.filter(m => m.t === 'id' ? (byId[m.v] && hit(byId[m.v], t)) : t.includes(norm(m.v)));
const mineLabel = m => m.t === 'id' ? (byId[m.v] ? byId[m.v].n : m.v) : m.v;
const inMine = id => mine.some(m => m.t === 'id' && m.v === id);

function parse(txt){
  const raw = String(txt).replace(/(\d),(\d)/g, '$1‚$2');
  return raw.split(/[,;•·\n]+|\.\s+/).map(p => p.replace(/‚/g, ',').replace(/^\s*(ingr[ée]dients?|composition|contient|contains)\s*:?\s*/i, '').replace(/\.\s*$/, '').trim())
    .filter(p => p && p.length < 120 && (p.match(/[a-zà-ÿœæ]/gi) || []).length >= Math.max(2, p.length * 0.55) && !/\b(euh|h)\d{3}\b/i.test(p) && !/peut (provoquer|produire|lib[ée]rer)|may (cause|produce)/i.test(p));
}

/* ---------- Mes allergies : catalogue (allergies connues, confirmées médicalement) ----------
   ref : entrée du dictionnaire D (mêmes synonymes FR, EN, INCI)
   k   : mots propres à cette allergie
   env : allergie de l'environnement, qui n'est pas un ingrédient
   cr  : réactions croisées POSSIBLES, décrites dans la littérature médicale (signalées en orange, jamais en rouge) */
const AG = {
  food: L('Aliments : les 14 allergènes officiels','Food: the 14 official allergens'),
  food2: L('Autres aliments','Other foods'),
  add: L('Additifs et colorants (codes E)','Additives and colours (E numbers)'),
  skin: L('Peau, maquillage, maison','Skin, make-up, home'),
  env: L("Environnement (ce ne sont pas des ingrédients)","Environment (these are not ingredients)")
};
const AL = [
  ...['lait','oeuf','arachide','coque','gluten','soja','sesame','poisson','crustaces','mollusques','celeri','moutarde','lupin','sulfites'].map(id => ({id, g:'food', ref:id})),
  {id:'kiwi', g:'food2', n:L('Kiwi','Kiwi'), k:['kiwi','kiwis','actinidia','actinidia chinensis','actinidia deliciosa']},
  {id:'peche', g:'food2', n:L('Pêche et fruits à noyau','Peach and stone fruit'), k:['peche','peches','nectarine','brugnon','abricot','cerise','cerises','prune','prunes','peach','apricot','cherry','plum','prunus persica','prunus armeniaca']},
  {id:'pomme', g:'food2', n:L('Pomme','Apple'), k:['pomme','pommes','apple','pyrus malus']},
  {id:'banane', g:'food2', n:L('Banane','Banana'), k:['banane','bananes','banana','musa sapientum']},
  {id:'avocat', g:'food2', n:L('Avocat','Avocado'), k:['avocat','avocats','avocado','persea gratissima']},
  {id:'legum', g:'food2', n:L('Pois, lentilles, pois chiches','Peas, lentils, chickpeas'), k:['pois','petits pois','pois chiche','pois chiches','lentille','lentilles','proteine de pois','houmous','falafel','pea','peas','pea protein','lentil','lentils','chickpea','chickpeas','hummus']},
  {id:'sarrasin', g:'food2', n:L('Sarrasin','Buckwheat'), k:['sarrasin','ble noir','galette de ble noir','buckwheat','fagopyrum esculentum']},
  {id:'mais', g:'food2', n:L('Maïs','Corn'), k:['mais','farine de mais','amidon de mais','polenta','corn','maize','cornstarch','zea mays']},
  {id:'e171', g:'add', n:L('E171 · dioxyde de titane','E171 · titanium dioxide'), k:['e171','e 171','dioxyde de titane','titanium dioxide','ci 77891'], note:L("Blanchissant. Interdit dans l'alimentation en Europe depuis 2022, mais toujours présent dans les dentifrices, crèmes solaires, fonds de teint, fards et peintures, souvent sous le nom CI 77891.","Whitener. Banned in food in Europe since 2022, but still found in toothpaste, sunscreen, foundation, make-up and paint, often listed as CI 77891.")},
  {id:'e172', g:'add', n:L('E172 · oxydes de fer','E172 · iron oxides'), k:['e172','e 172','oxyde de fer','oxydes de fer','oxydes et hydroxydes de fer','iron oxide','iron oxides','ci 77491','ci 77492','ci 77499'], note:L("Colorants rouges, jaunes ou noirs. Dans l'alimentation (E172) et dans le maquillage, sous les noms CI 77491, CI 77492 et CI 77499.","Red, yellow or black colours. In food (E172) and in make-up, listed as CI 77491, CI 77492 and CI 77499.")},
  {id:'e102', g:'add', n:L('E102 · tartrazine','E102 · tartrazine'), k:['e102','e 102','tartrazine','ci 19140']},
  {id:'e110', g:'add', n:L('E110 · jaune orangé S','E110 · sunset yellow'), k:['e110','e 110','jaune orange s','sunset yellow','ci 15985']},
  {id:'e129', g:'add', n:L('E129 · rouge allura','E129 · allura red'), k:['e129','e 129','rouge allura','allura red','ci 16035']},
  {id:'benzoates', g:'add', n:L('E210 à E213 · benzoates','E210 to E213 · benzoates'), k:['e210','e 210','e211','e 211','e212','e 212','e213','e 213','acide benzoique','benzoate de sodium','benzoate de potassium','benzoic acid','sodium benzoate','potassium benzoate']},
  {id:'glutamate', g:'add', n:L('E621 · glutamate','E621 · glutamate'), k:['e620','e 620','e621','e 621','e622','e 622','e623','e 623','e624','e 624','e625','e 625','glutamate','glutamate monosodique','monosodium glutamate','msg']},
  {id:'e407', g:'add', n:L('E407 · carraghénanes','E407 · carrageenan'), k:['e407','e 407','carraghenane','carraghenanes','carrageenan']},
  {id:'carmin', g:'add', n:L('Carmin, cochenille (E120)','Carmine, cochineal (E120)'), k:['carmin','cochenille','acide carminique','e120','e 120','ci 75470','carmine','cochineal','carminic acid'], note:L("Colorant rouge d'origine animale : rouges à lèvres, fards, mais aussi bonbons, yaourts et charcuterie.","A red colour of animal origin: lipsticks, blushes, but also sweets, yoghurts and cured meats.")},
  {id:'parfum', g:'skin', ref:'parfum'},
  {id:'perou', g:'skin', n:L('Baume du Pérou','Balsam of Peru'), k:['baume du perou','myroxylon pereirae','balsam peru','balsam of peru','myroxylon balsamum'], note:L("Résine parfumée, allergène de contact fréquent ; il partage des molécules avec la cannelle, le clou de girofle et la vanille.","A scented resin and a common contact allergen; it shares molecules with cinnamon, clove and vanilla.")},
  {id:'nickel', g:'skin', n:L('Nickel','Nickel'), k:['nickel','nickel sulfate','sulfate de nickel'], note:L("Rarement écrit dans une composition : il vient surtout du contact (bijoux, boucles, boutons, ustensiles). Les fards peuvent en contenir des traces non déclarées.","Rarely written in an ingredient list: it mostly comes from contact (jewellery, buckles, buttons, utensils). Make-up can contain undeclared traces.")},
  {id:'latex', g:'skin', ref:'latex', cr:[{n:L('banane, avocat, kiwi, châtaigne (syndrome latex-fruits)','banana, avocado, kiwi, chestnut (latex-fruit syndrome)'), k:['banane','banana','avocat','avocado','kiwi','chataigne','chataignes','marron','chestnut']}]},
  {id:'isothiaz', g:'skin', ref:'isothiaz'}, {id:'formol', g:'skin', ref:'formol'}, {id:'ppd', g:'skin', ref:'ppd'},
  {id:'colophane', g:'skin', ref:'colophane'}, {id:'lanoline', g:'skin', ref:'lanoline'}, {id:'propolis', g:'skin', ref:'propolis'}, {id:'acrylates', g:'skin', ref:'acrylates'},
  {id:'acariens', g:'env', env:1, n:L('Acariens, poussière','Dust mites, dust'), note:L("Les acariens ne figurent dans aucune composition.","Dust mites are never in an ingredient list."), cr:[{n:L('crustacés, mollusques, escargots (protéine commune, la tropomyosine)','crustaceans, molluscs, snails (a shared protein, tropomyosin)'), k:[...byId.crustaces.fr, ...byId.crustaces.en, ...byId.mollusques.fr, ...byId.mollusques.en, 'escargot','escargots','snail']}]},
  {id:'bouleau', g:'env', env:1, n:L('Pollen de bouleau','Birch pollen'), note:L("Le pollen n'est pas un ingrédient, mais certains fruits crus peuvent gratter la bouche chez les personnes allergiques au bouleau.","Pollen is not an ingredient, but some raw fruit can make the mouth itch in people allergic to birch."), cr:[{n:L('pomme, poire, pêche, cerise, abricot, prune, noisette, amande, carotte, céleri, kiwi ; extrait de bouleau en cosmétique','apple, pear, peach, cherry, apricot, plum, hazelnut, almond, carrot, celery, kiwi; birch extract in cosmetics'), k:['pomme','apple','poire','pear','peche','peach','cerise','cherry','abricot','apricot','prune','plum','noisette','hazelnut','amande','almond','carotte','carrot','celeri','celery','kiwi','bouleau','betula alba','betula pendula','birch']}]},
  {id:'graminees', g:'env', env:1, n:L('Pollen de graminées','Grass pollen'), note:L("Le pollen n'est pas un ingrédient.","Pollen is not an ingredient."), cr:[{n:L('tomate, melon, pastèque, kiwi','tomato, melon, watermelon, kiwi'), k:['tomate','tomates','tomato','melon','pasteque','watermelon','kiwi']}]},
  {id:'armoise', g:'env', env:1, n:L('Armoise, ambroisie','Mugwort, ragweed'), note:L("Le pollen n'est pas un ingrédient, mais la même famille de plantes (astéracées) se retrouve en cuisine et en cosmétique.","Pollen is not an ingredient, but the same plant family (Asteraceae) turns up in food and cosmetics."), cr:[{n:L('céleri, carotte, fenouil, persil, coriandre, melon, banane ; camomille, arnica, calendula en cosmétique','celery, carrot, fennel, parsley, coriander, melon, banana; chamomile, arnica, calendula in cosmetics'), k:['celeri','celery','carotte','carrot','fenouil','fennel','persil','parsley','coriandre','coriander','melon','banane','banana','camomille','chamomilla recutita','matricaria','anthemis nobilis','arnica','arnica montana','calendula','calendula officinalis','artemisia']}]},
  {id:'chat', g:'env', env:1, n:L('Poils de chat','Cat dander'), note:L("Les poils d'animaux ne sont pas des ingrédients. Une réaction croisée rare avec la viande de porc est décrite.","Animal dander is not an ingredient. A rare cross-reaction with pork is described."), cr:[{n:L('porc (rare)','pork (rare)'), k:['porc','jambon','lardons','pork','ham','bacon']}]},
  {id:'chien', g:'env', env:1, n:L('Poils de chien','Dog dander'), note:L("Les poils d'animaux ne sont pas des ingrédients.","Animal dander is not an ingredient.")},
  {id:'venin', g:'env', n:L("Venin d'abeille, de guêpe","Bee or wasp venom"), k:['venin d abeille','bee venom','apitoxine','apitoxin'], note:L("Certains masques et sérums contiennent du venin d'abeille : il est repéré ici.","Some masks and serums contain bee venom: it is spotted here.")},
  {id:'moisissures', g:'env', env:1, n:L('Moisissures','Moulds'), note:L("Les moisissures ne sont pas des ingrédients. Dans l'univers Maison, « Une tache sur un mur ? » aide à les repérer chez soi.","Moulds are not ingredients. In the Home universe, “A stain on a wall?” helps you spot them at home.")}
];
AL.forEach(a => { const r = a.ref && byId[a.ref]; if (r){ a.n = a.n || r.n; a.keys = r.keys; a.ex = r.ex; } else { a.keys = (a.k || []).map(norm); a.ex = []; } (a.cr || []).forEach(c => { c.keys = c.k.map(norm); }); });
const alById = Object.fromEntries(AL.map(a => [a.id, a]));
const alLabel = x => x.t === 'id' ? (alById[x.v] ? alById[x.v].n : x.v) : x.v;
/* Renvoie, pour une liste d'allergies et un texte : {direct:[noms], cross:[{a, n, mots}]} */
function allergyCheck(list, text){
  const t = norm(text), direct = [], cross = [];
  (list || []).forEach(x => {
    if (x.t !== 'id'){
      const w = norm(x.v), ec = w.trim().match(/^e ?(\d{3}[a-z]?)$/);
      const ws = ec ? [' e' + ec[1] + ' ', ' e ' + ec[1] + ' '] : [w, norm(x.v + 's')];
      if (w.trim() && ws.some(v => t.includes(v))) direct.push(ec ? 'E' + ec[1].toUpperCase() : x.v); return; }
    const a = alById[x.v]; if (!a) return;
    if (!a.env && a.keys.length && hit(a, t)) direct.push(a.n);
    (a.cr || []).forEach(c => { const m = c.k.filter((k, i) => t.includes(c.keys[i])); if (m.length) cross.push({a: a.n, n: c.n, m: [...new Set(m)]}); });
  });
  return {direct: [...new Set(direct)], cross};
}
/* Personnes de la tablée qui ont des allergies notées */
const allergyPeople = () => (window.APP && APP.people ? APP.people() : []).filter(p => (p.profiles || []).includes('allergies') && (p.allergies || []).length);
function allergyBox(text){
  const rows = allergyPeople().map(p => ({p, r: allergyCheck(p.allergies, text)})).filter(x => x.r.direct.length || x.r.cross.length);
  if (!rows.length) return allergyPeople().length ? `<div class="soft algok">${L('Mes allergies : rien trouvé dans la composition disponible.','My allergies: nothing found in the available ingredients.')}<small>${L('Pour une allergie sévère, l’étiquette du produit en main reste la référence : la base peut être incomplète ou ancienne.','For a severe allergy, the label on the product in your hand remains the reference: the database may be incomplete or out of date.')}</small></div>` : '';
  const many = allergyPeople().length > 1;
  return rows.map(({p, r}) => (r.direct.length ? `<div class="algbox" role="alert"><b>${L('Allergie','Allergy')}${many ? ' · ' + esc(p.name) : ''}</b>${L('Contient : ','Contains: ')}${esc(r.direct.join(', '))}<small>${L('Y compris si c’est écrit « peut contenir des traces de… ».','Including when it says “may contain traces of…”.')}</small></div>` : '') +
    r.cross.map(c => `<div class="algcross"><b>${L('Réaction croisée possible','Possible cross-reaction')}${many ? ' · ' + esc(p.name) : ''}</b>${esc(c.a)} → ${esc(c.m.join(', '))}<small>${L('Pas toujours : beaucoup de personnes allergiques tolèrent ces aliments. À voir avec votre allergologue.','Not always: many allergic people tolerate these foods. Check with your allergist.')}</small></div>`).join('')).join('');
}
/* Version gratuite hors Assiette : uniquement l'alerte rouge (allergie déclarée trouvée dans la composition) */
function allergyRedOnly(text){
  const ppl = allergyPeople(); if (!ppl.length) return '';
  const many = ppl.length > 1;
  const rows = ppl.map(p => ({p, d: allergyCheck(p.allergies, text).direct})).filter(x => x.d.length);
  if (!rows.length) return `<div class="soft algok">${L('Mes allergies : rien trouvé dans la composition disponible.','My allergies: nothing found in the available ingredients.')}</div>`;
  return rows.map(({p, d}) => `<div class="algbox" role="alert"><b>${L('Allergie','Allergy')}${many ? ' · ' + esc(p.name) : ''}</b>${L('Contient : ','Contains: ')}${esc(d.join(', '))}</div>`).join('');
}
const allergyDirect = text => allergyPeople().flatMap(p => allergyCheck(p.allergies, text).direct);

/* ---------- Jauges (même dessin que l'Assiette) ---------- */
const COLORS = ['vert','jaune','orange','rouge'];
function gauge(label, c, word, hint){
  return `<div class="gauge ${c == null ? 'unknown' : COLORS[c]}"><div class="gtop"><span class="glab">${esc(label)}</span><span class="gword">${esc(word)}</span></div>
    <div class="gbar" ${c == null ? '' : `style="--pos:${c}"`}><i></i><i></i><i></i><i></i>${c == null ? '' : '<b></b>'}</div>${hint ? `<p class="ghint">${esc(hint)}</p>` : ''}</div>`;
}
function sensGauge(t, raw){
  const al = raw ? allergyDirect(raw) : [];
  const hasAl = allergyPeople().length > 0;
  if (!mine.length && !hasAl) return gauge(L('Ma sensibilité','My sensitivity'), null, L('Pas encore remplie','Not filled in yet'), L("Votre profil (ce que vous mangez) sert surtout à l'Assiette. Pour les crèmes, les produits ménagers et les vêtements, notez ce à quoi votre peau ou votre respiration réagit : parfum, un conservateur, la lavande… La jauge s'activera alors partout.","Your profile (what you eat) mostly serves the Plate. For creams, household products and clothes, note what your skin or breathing reacts to: fragrance, a preservative, lavender… This gauge then works everywhere.")) + `<button class="btn alt" data-goliste="1">${L('Remplir ma liste de sensibilités','Fill in my sensitivities')}</button>`;
  const mh = mineHit(t);
  const hits = mh.map(mineLabel).concat(al);
  return hits.length
    ? gauge(L('Ma sensibilité','My sensitivity'), 3, L('Contient : ','Contains: ') + [...new Set(hits)].join(', '), L('Rien à voir avec la qualité du produit : c\'est votre réaction à vous.','Nothing to do with product quality: it is about your own reactions.'))
    : gauge(L('Ma sensibilité','My sensitivity'), 0, L('Rien de vos listes trouvé','Nothing from your lists found'), L('Dans la composition disponible (« Ma liste » et « Mes allergies »). Non trouvé ne veut pas dire « sans risque ».','In the available ingredients (“My list” and “My allergies”). Not found does not mean “risk-free”.'));
}

/* Nettoyage du texte lu sur une photo : on garde la liste d'ingrédients, on enlève le reste de l'étiquette */
function cleanOcr(t){
  let s = String(t || '').replace(/\r/g, '');
  const flat = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const start = flat.search(/(ingredients?|ingredienten|composition|inci)\s*[:=)\]]?/);
  if (start >= 0){
    const after = flat.slice(start);
    const m = after.slice(8).search(/(mode d.emploi|precaution|attention|danger|a conserver|conserver|tenir hors|en cas de|dose recommand|fabrique|distribue|conseils? d|ne pas |eviter le contact|usage externe|made in|lot\s*[:n]|pao|\bdluo\b|a consommer)/);
    s = s.slice(start, m >= 0 ? start + 8 + m : undefined).replace(/^[^:=)\]]*[:=)\]]\s*/, '');
  }
  return s.split(/\n+/).map(l => l.replace(/[|\[\]{}#*=\\~_»«"“”^]/g, ' ').replace(/\s+/g, ' ').trim())
    .filter(l => { const letters = (l.match(/[a-zà-ÿœæ]/gi) || []).length; return l.length >= 3 && letters / l.length >= 0.6; })
    .join(' ').replace(/\s+/g, ' ').trim();
}
window.cleanOcr = cleanOcr;

/* ---------- Analyse d'une composition (Corps, Maison) ---------- */
let last = null;
function openSheet(h){ if (window.VIGIL && /class="gauge|bigverdict/.test(h) && !h.includes('class="vigil"')) h += VIGIL(); $('#result-body').innerHTML = h; $('#result').hidden = false; document.body.classList.add('sheet-open'); $('#result').scrollTop = 0; try { const v = $('#bigverdict'); if (v){ v.focus(); if (window.autoSpeak) window.autoSpeak(); } } catch(e){} }
function keysOf(pieces){ return [...new Set(pieces.flatMap(x => x.es.length ? x.es.map(e => 'e:' + e.id) : ['t:' + norm(x.p).trim()]))]; }

function analyse({title, subtitle = '', img = '', text, code = '', u = univers, note = ''}){
  const t = norm(title + ' ' + text);
  const found = entriesIn(norm(text));
  const off = found.filter(e => e.off);
  const hz = HZ.filter(h => h.k.some(k => t.includes(norm(k))));
  const pieces = parse(text).map(p => { const pn = norm(p); return {p, es: entriesIn(pn), me: mineHit(pn).length > 0}; });
  last = {name: title, u, keys: keysOf(pieces), labels: Object.fromEntries(pieces.filter(x => !x.es.length).map(x => ['t:' + norm(x.p).trim(), x.p]))};
  const n = off.length + hz.length;
  const c = n === 0 ? 0 : n <= 2 ? 1 : n <= 4 ? 2 : 3;
  const words = [L('Aucun repère officiel trouvé','No official flag found'), L('À connaître','Worth knowing'), L('Vigilance','Take care'), L('Nombreux repères','Many flags')];
  let h = `<div class="rhead">${img ? `<img src="${esc(img)}" alt="">` : ''}<div><h2>${esc(title)}</h2>${subtitle ? `<p class="muted">${esc(subtitle)}</p>` : ''}</div></div>`;
  if (note) h += `<div class="soft">${esc(note)}</div>`;
  if (text.trim() && window.MEMBRE && !MEMBRE.essayer(u, code || norm(title))){ h += allergyRedOnly(title + ' ' + text) + MEMBRE.teaser(L('Le détail complet (repères officiels, sensibilités, composition, petit kit)','The full detail (official flags, sensitivities, ingredients, kit)'), u) + feedback(title, code); openSheet(h); return; }
  if (text.trim() && window.verdictHTML){
    const mh = mineHit(norm(text)), ad = allergyDirect(title + ' ' + text);
    const rh = window.restrHits ? window.restrHits(title + ' ' + text) : [];
    const vc = mh.length || ad.length || rh.length ? 3 : c;
    const sentence = ad.length ? L('Attention : contient une allergie notée','Warning: contains a listed allergy') : rh.length ? L('Contient ce que vous avez noté d’éviter','Contains something you noted to avoid') : mh.length ? L('Contient un élément de votre liste','Contains something from your list') : [L('Rien à signaler','Nothing to flag'), L('Quelques repères à connaître','A few flags worth knowing'), L('Vigilance','Take care'), L('Nombreux repères : prudence','Many flags: be careful')][c];
    const say = [title, sentence].concat(ad.length ? [L('Allergie : ','Allergy: ') + ad.join(', ')] : []).concat(mh.length ? [L('Votre liste : ','Your list: ') + mh.map(mineLabel).join(', ')] : []).concat(off.length ? [L('Repères : ','Flags: ') + off.map(e => e.n).join(', ')] : []).concat(hz.map(x => L(x.e, x.en))).join('. ');
    h += window.verdictHTML(vc, sentence, say);
    h += allergyBox(title + ' ' + text);
    if (window.restrBox) h += window.restrBox(title + ' ' + text);
    if (window.dietBoxText) h += window.dietBoxText(title + ' ' + text);
  }
  if (!text.trim()) h += `<div class="soft">${L("La composition de ce produit n'est pas dans la base. Photographiez la liste d'ingrédients au dos : l'analyse se fait sur le téléphone.","This product's ingredients are not in the database. Photograph the ingredient list on the back: the analysis runs on the phone.")}</div><button class="btn" data-photo="1">${L("Photographier les ingrédients","Photograph the ingredients")}</button>`;
  else {
    h += gauge(L('Repères officiels','Official flags'), c, words[c] + (n ? ' · ' + n : ''), L('Les mêmes pour tout le monde : allergènes déclarés, substances sensibilisantes, mentions de danger.','The same for everyone: declared allergens, sensitising substances, hazard statements.'));
    h += sensGauge(norm(text), title + ' ' + text);
    if (hz.length) h += `<h3>${L("Mentions de danger sur l'étiquette","Hazard statements on the label")}</h3>` + hz.map(x => `<div class="soft"><b>${x.t}</b> · ${esc(L(x.e, x.en))}</div>`).join('');
    h += `<h3>${L('Composition','Ingredients')}</h3><p class="muted" style="font-size:14px">${L('Touchez un ingrédient en couleur pour ouvrir sa fiche. En gris : pas encore dans le Lexique.','Tap a coloured ingredient to open its card. Grey: not in the Glossary yet.')}</p><div class="ichips">` +
      pieces.map(x => x.es.length ? `<button class="ichip${x.me ? ' me' : x.es[0].off ? ' of' : ''}" data-lx="${x.es[0].id}">${esc(x.p)}</button>` : `<span class="ichip">${esc(x.p)}</span>`).join('') + `</div>`;
    h += `<div class="nuance">${L('Un ingrédient non trouvé dans la composition disponible ne veut pas dire « sans risque ». Une note officielle ne dit rien de votre sensibilité personnelle, et inversement.','An ingredient not found in the available list does not mean “risk-free”. An official flag says nothing about your personal sensitivity, and the other way round.')}</div>`;
    h += `<button class="btn react" data-react="1">${L("J'ai réagi à ce produit","I reacted to this product")}</button>`;
    if (u === 'c' || u === 'm'){ lastKit = {u, code, t: title, b: String(subtitle || '').split(' · ').filter(z => !/Mémorisé|Remembered|hors ligne|offline/i.test(z)).join(' · '), img, ing: parse(text).map(x => norm(x).trim()).filter(Boolean).slice(0, 50)}; h += `<button class="btn alt" data-kitadd="1">${kitLabel()}</button>`; }
  }
  h += feedback(title, code);
  h += `<p class="source">${L('Sources : ','Sources: ')}${esc(L('règlement INCO (UE) 1169/2011 ; règlement cosmétique (CE) 1223/2009 et (UE) 2023/1545 ; règlement CLP (CE) 1272/2008 ; règlement détergents (CE) 648/2004. Données produit : Open Beauty Facts, Open Products Facts, Open Food Facts.','EU regulations 1169/2011 (food allergens), 1223/2009 and 2023/1545 (cosmetics), 1272/2008 (CLP), 648/2004 (detergents). Product data: Open Beauty Facts, Open Products Facts, Open Food Facts.'))}</p>`;
  openSheet(h);
}
function feedback(title, code){
  const mail = window.CONTACT_EMAIL; if (!mail) return '';
  const body = `${L('Produit : ','Product: ')}${title}${code ? ' (code ' + code + ')' : ''}\n${L('Univers : ','Area: ')}${U[univers]}\n\n${L('Mon avis :','My feedback:')}\n`;
  return `<a class="btn alt" target="_blank" rel="noopener" href="mailto:${encodeURIComponent(mail)}?subject=${encodeURIComponent(L('Mon avis sur Juste une Assiette','My feedback on Juste une Assiette'))}&body=${encodeURIComponent(body)}">✉️ ${L('Écrire à Jo : un avis, un problème','Write to Jo: feedback or a problem')}</a>`;
}

/* ---------- Recherche par code-barres : bases ouvertes et gratuites ---------- */
const BASES = {
  beauty: 'https://world.openbeautyfacts.org/api/v2/product/',
  products: 'https://world.openproductsfacts.org/api/v2/product/',
  food: 'https://world.openfoodfacts.org/api/v2/product/'
};
const FIELDS = 'product_name,product_name_fr,product_name_en,brands,ingredients_text,ingredients_text_fr,ingredients_text_en,image_front_small_url';
async function lookup(code){
  if ('vn'.includes(univers) && window.MODE) return MODE.lookup(univers, code);
  const st = $('#scan-status'); st.textContent = L('Recherche du produit…','Looking up the product…');
  const order = univers === 'c' ? ['beauty','products','food'] : ['products','beauty','food'];
  let p = null, any = false;
  for (const b of order){
    try {
      const r = await fetch(BASES[b] + encodeURIComponent(code) + '.json?fields=' + FIELDS);
      any = true;
      const j = await r.json();
      if (j.status === 1 && j.product){ p = j.product; break; }
    } catch(e){}
  }
  st.textContent = '';
  const cacheAll = store.get('produits_cm', {});
  if (p){ cacheAll[code] = {product_name: p.product_name, product_name_fr: p.product_name_fr, product_name_en: p.product_name_en, brands: p.brands, ingredients_text: p.ingredients_text, ingredients_text_fr: p.ingredients_text_fr, ingredients_text_en: p.ingredients_text_en}; const ks = Object.keys(cacheAll); if (ks.length > 1500) delete cacheAll[ks[0]]; store.set('produits_cm', cacheAll); }
  else if (!any && cacheAll[code]){ p = cacheAll[code]; any = true; }
  if (!any){ st.textContent = L("Pas de connexion pour l'instant. Vous pouvez photographier la liste d'ingrédients : l'analyse se fait sur le téléphone.","No connection right now. You can photograph the ingredient list: the analysis runs on the phone."); return; }
  if (!p){
    if (window.markPending) window.markPending(code, univers);
    openSheet(`<h2>${L('Produit inconnu','Unknown product')}</h2><div class="soft">${L('Le code ','Code ')}${esc(code)}${L(" n'est pas encore dans les bases ouvertes. Les produits ménagers et cosmétiques y sont moins nombreux que l'alimentaire : la photo de la liste d'ingrédients est souvent le plus sûr."," is not in the open databases yet. Household and cosmetic products are fewer there than food: a photo of the ingredient list is often the surest way.")}</div><button class="btn" data-front="1">${L('📷 Retrouver le produit avec la photo du devant','📷 Find the product from a photo of the front')}</button><button class="btn alt" data-photo="1">${L('Photographier les ingrédients','Photograph the ingredients')}</button><p class="source">${L('Vous pouvez aussi ajouter ce produit sur openbeautyfacts.org ou openproductsfacts.org pour aider les suivants.','You can also add this product on openbeautyfacts.org or openproductsfacts.org to help others.')}</p>`);
    return;
  }
  const text = (LANG === 'en' ? p.ingredients_text_en || p.ingredients_text || p.ingredients_text_fr : p.ingredients_text_fr || p.ingredients_text || p.ingredients_text_en) || '';
  const title = (LANG === 'en' ? p.product_name_en || p.product_name : p.product_name_fr || p.product_name) || L('Produit sans nom','Unnamed product');
  remember(title, code);
  if (!text.trim()){
    st.textContent = L('Composition absente : recherche du même produit dans un autre format…','Ingredients missing: looking for the same product in another size…');
    const alt = await siblingIngredients(title, p.brands || '', univers === 'c' ? 'beauty' : 'products');
    st.textContent = '';
    if (alt) return analyse({title, subtitle: p.brands || '', img: p.image_front_small_url || '', text: alt.text, code,
      note: L('La composition de ce format n’est pas encore dans la base. Celle affichée vient du même produit dans un autre format (« ', 'This size’s ingredients are not in the database yet. The ones shown come from the same product in another size (“') + alt.name + L(' »). Les formules changent parfois : en cas d’allergie, vérifiez l’emballage.', '”). Formulas sometimes change: if you have an allergy, check the pack.')});
  }
  if (!text.trim() && window.markPending) window.markPending(code, univers, title + (p.brands && !norm(title).includes(norm(p.brands).trim()) ? ' · ' + p.brands : ''), p.image_front_small_url || '');
  analyse({title, subtitle: p.brands || '', img: p.image_front_small_url || '', text, code});
}
/* Même produit, autre contenance : on cherche une fiche voisine qui a la composition */
async function siblingIngredients(title, brands, base){
  const strip = t => norm(t).replace(/\b\d+([.,]\d+)?\s*(ml|g|l|cl|kg|oz|x)\b/g, ' ').replace(/[^a-z0-9+ ]/g, ' ').split(/\s+/).filter(w => w.length > 1);
  const want = strip(title); if (want.length < 2) return null;
  const host = base === 'beauty' ? 'https://world.openbeautyfacts.org' : 'https://world.openproductsfacts.org';
  const q = want.join(' ');
  try {
    const r = await fetch(host + '/cgi/search.pl?search_simple=1&json=1&page_size=24&search_terms=' + encodeURIComponent(q) + '&fields=code,product_name,product_name_fr,quantity,ingredients_text,ingredients_text_fr');
    const j = await r.json();
    let best = null, bestScore = 0;
    for (const x of (j.products || [])){
      const t = (x.ingredients_text_fr || x.ingredients_text || '').trim(); if (t.length < 20) continue;
      const have = new Set(strip((x.product_name_fr || x.product_name || '') + ' ' + brands));
      const score = want.filter(w => have.has(w)).length / want.length;
      if (score > bestScore){ bestScore = score; best = {text: t, name: (x.product_name_fr || x.product_name || '') + (x.quantity ? ' ' + x.quantity : '')}; }
    }
    return bestScore >= 0.75 ? best : null;
  } catch(e){ return null; }
}
function remember(title, code){
  const k = 'historique_' + univers;
  const h = store.get(k, []).filter(x => x.code !== code); h.unshift({title, code}); store.set(k, h.slice(0, 12)); renderHistory();
}
function renderHistory(){
  if (univers === 'a') return;
  const h = store.get('historique_' + univers, []);
  $('#history').innerHTML = h.length ? `<h3>${L('Derniers scans','Recent scans')}</h3>` + h.map(x => `<button class="chip" data-xcode="${esc(x.code)}">${esc(x.title)}</button>`).join('') : '';
}
function analyseText(text){
  if ('vn'.includes(univers) && window.MODE) return MODE.analyseText(univers, text);
  analyse({title: L("Liste d'ingrédients","Ingredient list"), subtitle: L('Analyse du texte','Text analysis'), text});
}


/* ---------- Mon petit kit corps et maison : mes produits sûrs, à partager ou à retrouver ailleurs ---------- */
let lastKit = null;
const kitAll = () => store.get('kit', {c: [], m: []});
const kitHas = k => k && kitAll()[k.u].some(x => (x.code && x.code === k.code) || x.t === k.t);
const kitLabel = () => kitHas(lastKit) ? L('✓ Dans mon petit kit (retirer)','✓ In my kit (remove)') : (lastKit && lastKit.u === 'm' ? L('🧽 Ajouter à mon petit kit maison','🧽 Add to my home kit') : L('🧴 Ajouter à mon petit kit corps','🧴 Add to my body kit'));
function kitToggle(){
  if (!lastKit) return;
  const all = kitAll(), list = all[lastKit.u];
  if (kitHas(lastKit)) all[lastKit.u] = list.filter(x => !((x.code && x.code === lastKit.code) || x.t === lastKit.t));
  else list.unshift(lastKit);
  store.set('kit', all);
  if (window.track) window.track('kit-modifie');
}
const COUNTRIES = [['world', L('Partout','Everywhere')], ['france','France'], ['belgium', L('Belgique','Belgium')], ['switzerland', L('Suisse','Switzerland')], ['spain', L('Espagne','Spain')], ['italy', L('Italie','Italy')], ['portugal','Portugal'], ['germany', L('Allemagne','Germany')], ['netherlands', L('Pays-Bas','Netherlands')], ['united-kingdom', L('Royaume-Uni','United Kingdom')], ['ireland', L('Irlande','Ireland')], ['united-states', L('États-Unis','United States')], ['canada','Canada']];
function openKit(){
  if (window.MEMBRE && !MEMBRE.peut('membre')){ const nb = kitAll().c.length + kitAll().m.length; openSheet(`<h2>${L('Mon petit kit corps et maison','My body & home kit')}</h2>` + (nb ? `<div class="soft"><p style="margin:0"><b>${L('Vos ' + nb + ' produits vous attendent.','Your ' + nb + ' products are waiting for you.')}</b> ${L('Rien n’est effacé : ils réapparaissent dès que vous devenez Membre.','Nothing is deleted: they reappear as soon as you become a Member.')}</p></div>` : '') + MEMBRE.teaser(L('Le petit kit corps et maison','The body & home kit'))); return; }
  const all = kitAll();
  const sec = (u, name, emptyTxt) => `<h3>${name}</h3>` + (all[u].length ? '<ul class="table-list">' + all[u].map((x, i) => `<li style="display:block"><div style="display:flex;gap:10px;align-items:center">${x.img ? `<img src="${esc(x.img)}" alt="" style="width:44px;height:44px;object-fit:contain;border-radius:8px;background:#fff">` : ''}<span style="flex:1"><b>${esc(x.t)}</b>${x.b ? `<br><small class="muted">${esc(x.b)}</small>` : ''}</span></div><div style="display:flex;gap:14px;margin-top:6px"><button class="link" data-kitsim="${u}:${i}">${L('Trouver un équivalent','Find an equivalent')}</button><button class="link" data-kitrm="${u}:${i}">${L('Retirer','Remove')}</button></div></li>`).join('') + '</ul>' : `<p class="muted" style="font-size:14px">${emptyTxt}</p>`);
  openSheet(`<h2>${L('Mon petit kit corps et maison','My body & home kit')}</h2>
    <p class="lead">${L('Vos produits habituels qui vous conviennent. Partagez-les avant un séjour chez quelqu’un, ou retrouvez des produits à la composition proche quand vous êtes ailleurs.','Your usual products that suit you. Share them before staying with someone, or find products with a similar composition when you are elsewhere.')}</p>
    ${sec('c', L('🧴 Kit corps','🧴 Body kit'), L('Vide pour l’instant. Après un scan dans l’univers Corps, touchez « Ajouter à mon petit kit corps ».','Empty for now. After a scan in Body, tap “Add to my body kit”.'))}
    ${sec('m', L('🧽 Kit maison','🧽 Home kit'), L('Vide pour l’instant. Après un scan dans l’univers Maison, touchez « Ajouter à mon petit kit maison ».','Empty for now. After a scan in Home, tap “Add to my home kit”.'))}
    <label class="check"><input type="checkbox" id="kit-sens"><span>${L('Joindre ce à quoi je réagis (ma liste de sensibilités)','Include what I react to (my sensitivities)')}</span></label>
    <button class="btn" data-kitshare="1">${L('Partager mon petit kit','Share my kit')}</button><div id="kit-out"></div>`);
}
function kitShareText(withSens){
  const all = kitAll(), lines = [L('Mon petit kit : les produits qui me conviennent','My kit: the products that suit me')];
  const add = (u, name) => { if (all[u].length){ lines.push('', name); all[u].forEach(x => lines.push('- ' + x.t + (x.b ? ' (' + x.b + ')' : ''))); } };
  add('c', L('Pour me laver et prendre soin de moi :','To wash and care for myself:'));
  add('m', L('Pour la maison :','For the home:'));
  if (withSens && mine.length){ lines.push('', L('Ce à quoi je réagis : ','What I react to: ') + mine.map(mineLabel).join(', ')); }
  lines.push('', L('Merci de votre attention 💚 Avec l’appli Juste une Assiette, on peut vérifier un produit en scannant son code-barres : ','Thank you for your care 💚 With the Juste une Assiette app, you can check a product by scanning its barcode: ') + 'https://app.recettesanshistamine.fr');
  return lines.join('\n');
}
async function kitSimilar(u, i, country){
  const x = kitAll()[u][i]; if (!x) return;
  const host = u === 'c' ? 'https://world.openbeautyfacts.org' : 'https://world.openproductsfacts.org';
  openSheet(`<h2>${L('Un équivalent à ','An equivalent to ')}${esc(x.t)}</h2>
    <label style="display:block;margin:8px 0">${L('Où êtes-vous ?','Where are you?')} <select id="kit-country" style="font:inherit;padding:8px;border-radius:10px">${COUNTRIES.map(([k, n]) => `<option value="${k}"${k === (country || 'world') ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
    <div id="kit-sim"><p class="muted">${L('Recherche des produits de la même famille…','Looking for products of the same kind…')}</p></div>`);
  $('#kit-country').addEventListener('change', ev => kitSimilar(u, i, ev.target.value));
  const out = $('#kit-sim');
  try {
    let cats = x.cats;
    if (!cats && x.code){ const r = await fetch(host + '/api/v2/product/' + encodeURIComponent(x.code) + '.json?fields=categories_tags'); const j = await r.json(); cats = (j.product && j.product.categories_tags) || []; const all = kitAll(); if (all[u][i]) { all[u][i].cats = cats; store.set('kit', all); } }
    if (!cats || !cats.length){ out.innerHTML = `<p class="muted">${L('La famille de ce produit n’est pas renseignée dans la base : impossible de chercher un équivalent automatiquement. Scannez sur place un produit qui vous tente : l’appli vous dira s’il contient ce à quoi vous réagissez.','This product’s category is not in the database, so no automatic search is possible. Scan a product that tempts you where you are: the app will tell you whether it contains what you react to.')}</p>`; return; }
    const cat = cats[cats.length - 1];
    const c = country && country !== 'world' ? '&countries_tags=en:' + country : '';
    const r = await fetch(host + '/api/v2/search?categories_tags=' + encodeURIComponent(cat) + c + '&page_size=80&fields=code,product_name,product_name_fr,brands,ingredients_text,ingredients_text_fr,image_front_small_url');
    const j = await r.json();
    const mineSet = new Set(x.ing);
    let excluded = 0;
    const res = (j.products || []).filter(p => p.code !== x.code).map(p => {
      const t = p.ingredients_text_fr || p.ingredients_text || ''; if (t.length < 15) return null;
      if (mineHit(norm(t)).length || allergyDirect(t).length){ excluded++; return null; }
      const ing = new Set(parse(t).map(z => norm(z).trim()).filter(Boolean));
      const inter = [...ing].filter(z => mineSet.has(z)).length, uni = new Set([...ing, ...mineSet]).size || 1;
      return {p, score: Math.round(inter / uni * 100)};
    }).filter(Boolean).sort((a, b) => b.score - a.score).slice(0, 8);
    out.innerHTML = res.length ? `<p class="muted" style="font-size:14px">${L('Classés du plus proche au moins proche, d’après les ingrédients en commun. Ceux qui contiennent ce que vous avez noté (Ma liste, Mes allergies) sont écartés','Ranked from closest to least close, by shared ingredients. Those containing what you noted (My list, My allergies) are left out')}${excluded ? ' (' + excluded + ')' : ''}.</p><ul class="xlist">` + res.map(({p, score}) => `<li><button class="link" data-kitcode="${u}:${esc(p.code)}" style="text-align:left;display:flex;gap:10px;align-items:center">${p.image_front_small_url ? `<img src="${esc(p.image_front_small_url)}" alt="" style="width:44px;height:44px;object-fit:contain;border-radius:8px;background:#fff">` : ''}<span>${esc(p.product_name_fr || p.product_name || p.code)}<br><small class="muted">${esc(p.brands || '')} · ${score} % ${L('d’ingrédients en commun','shared ingredients')}</small></span></button></li>`).join('') + '</ul>'
      : `<p class="muted">${L('Aucun produit de la même famille avec une composition connue ici. Essayez « Partout », ou scannez sur place les produits qui vous tentent.','No product of the same kind with a known composition here. Try “Everywhere”, or scan products that tempt you on the spot.')}</p>`;
  } catch(err){ out.innerHTML = `<p class="muted">${L('Pas de connexion pour chercher.','No connection to search.')}</p>`; }
}
document.addEventListener('click', ev => {
  const b = ev.target.closest('[data-kitadd],[data-kitrm],[data-kitsim],[data-kitshare],[data-kitcode],[data-kitopen]'); if (!b) return;
  if (b.dataset.kitopen){ openKit(); return; }
  if (b.dataset.kitcode){ const [u, code] = b.dataset.kitcode.split(':'); if (univers !== u) setU(u); (window.appLookup || lookup)(code); return; }
  if (b.dataset.kitadd){ kitToggle(); b.textContent = kitLabel(); return; }
  if (b.dataset.kitrm){ const [u, i] = b.dataset.kitrm.split(':'); const all = kitAll(); all[u].splice(+i, 1); store.set('kit', all); openKit(); return; }
  if (b.dataset.kitsim){ const [u, i] = b.dataset.kitsim.split(':'); kitSimilar(u, +i); return; }
  if (b.dataset.kitshare){
    const txt = kitShareText($('#kit-sens') && $('#kit-sens').checked);
    const show = () => { $('#kit-out').innerHTML = '<textarea readonly style="margin-top:10px;min-height:180px;width:100%"></textarea><p class="muted" style="font-size:14px">' + L('Copiez ce texte et envoyez-le par message.','Copy this text and send it by message.') + '</p>'; $('#kit-out textarea').value = txt; };
    if (navigator.share) navigator.share({title: L('Mon petit kit','My kit'), text: txt}).catch(show); else show();
  }
});

/* ---------- Bloc ajouté aux résultats de l'Assiette ---------- */
function foodBlock(ev){
  const text = [ev.title, ev.text || ''].join(' ');
  const pieces = parse(ev.text || '').map(p => ({p, es: entriesIn(norm(p))}));
  last = {name: ev.title, u: 'a', keys: keysOf(pieces), labels: Object.fromEntries(pieces.filter(x => !x.es.length).map(x => ['t:' + norm(x.p).trim(), x.p]))};
  const allerg = entriesIn(norm(ev.text || '')).filter(e => e.u.includes('a') && e.s === INCO);
  let h = sensGauge(norm(text), text);
  if (allerg.length) h += `<p class="muted" style="font-size:14px">${L('Allergènes à déclaration obligatoire repérés : ','Mandatory allergens spotted: ')}${allerg.map(e => `<button class="ichip" data-lx="${e.id}">${esc(e.n)}</button>`).join(' ')}</p>`;
  if (ev.text) h += `<button class="btn alt react" data-react="1">${L("J'ai réagi à ce produit","I reacted to this product")}</button>`;
  return h;
}

/* ---------- Fiches du Lexique ---------- */
function fiche(id){
  const e = byId[id]; if (!e) return;
  openSheet(`<h2>${esc(e.n)}</h2><p>${[...e.u].map(u => `<span class="upill u-${u}">${U[u]}</span>`).join(' ')}</p>
  ${LANG === 'en' ? '<p class="muted" style="font-size:14px">Card in French for now; the English version is coming.</p>' : ''}
  <dl class="fiche"><dt>${L("Ce que c'est","What it is")}</dt><dd>${esc(e.d)}</dd>
  <dt>${L('Autres noms en français','Names in French')}</dt><dd>${esc(e.fr.join(', '))}</dd>
  <dt>${L('En anglais et en langage INCI','In English and INCI')}</dt><dd>${esc(e.en.join(', '))}</dd>
  <dt>${L('Où on le trouve','Where it is found')}</dt><dd>${esc(e.o)}</dd>
  <dt>${L('À quoi ça sert','What it is for')}</dt><dd>${esc(e.r)}</dd>
  <dt>${e.off ? L('Repère officiel','Official flag') : L('Statut','Status')}</dt><dd>${e.off ? L('Compte dans la jauge « Repères officiels ».','Counts in the “Official flags” gauge.') : L("Ne compte que dans votre jauge personnelle, si vous l'ajoutez à votre liste.",'Counts only in your personal gauge, if you add it to your list.')}</dd>
  <dt>Source</dt><dd>${esc(e.s)}</dd></dl>
  <button class="btn ${inMine(id) ? 'alt' : ''}" data-tog="${id}">${inMine(id) ? L('Retirer de ma liste','Remove from my list') : L('Ajouter à ma liste','Add to my list')}</button>`);
}

/* ---------- Ma liste ---------- */
function renderListe(){
  const v = $('#v-liste');
  if (!v.dataset.ready){
    v.innerHTML = `<h2>${L('Ma liste de sensibilités','My sensitivities')}</h2><p class="lead">${L("Ajoutez ce à quoi vous réagissez. L'appli le repère ensuite sous tous ses noms, en français, en anglais et en langage INCI, dans les trois univers.",'Add what you react to. The app then spots it under all its names, in French, English and INCI, across all three areas.')}</p>
      <input type="search" id="lq" placeholder="${L('Chercher : lait, parfum, lavande…','Search: milk, fragrance, lavender…')}" aria-label="${L('Chercher un ingrédient','Search an ingredient')}">
      <div id="lsugg"></div><div id="lmine"></div><p class="source">${L("Votre liste reste uniquement sur ce téléphone. Elle n'est envoyée nulle part.",'Your list stays on this phone only. It is never sent anywhere.')}</p>`;
    v.dataset.ready = 1;
    $('#lq').addEventListener('input', renderSugg);
  }
  $('#lmine').innerHTML = mine.length ? '<ul class="xlist">' + mine.map((m, i) => `<li><span>${m.t === 'id' && byId[m.v] ? [...byId[m.v].u].map(u => `<i class="udot u-${u}"></i>`).join('') : ''} ${esc(mineLabel(m))}${m.t === 'id' ? '' : ` <small style="display:inline">${L('(mot libre)','(free word)')}</small>`}</span><button class="link" data-rm="${i}" aria-label="${L('Retirer','Remove')} ${esc(mineLabel(m))}">${L('Retirer','Remove')}</button></li>`).join('') + '</ul>' : `<div class="soft">${L("Votre liste est vide pour l'instant.",'Your list is empty for now.')}</div>`;
}
function renderSugg(){
  const q = $('#lq').value.trim(), qn = norm(q).trim();
  if (!qn){ $('#lsugg').innerHTML = ''; return; }
  const res = D.filter(e => !inMine(e.id) && (e.ns.includes(qn) || e.keys.some(k => k.trim().startsWith(qn) || k.includes(' ' + qn)))).slice(0, 6);
  const exact = D.some(e => e.ns.trim() === qn);
  $('#lsugg').innerHTML = '<ul class="xlist">' + res.map(e => `<li><span>${[...e.u].map(u => `<i class="udot u-${u}"></i>`).join('')} ${esc(e.n)}</span><button class="link" data-add="${e.id}">${L('Ajouter','Add')}</button></li>`).join('') +
    (exact ? '' : `<li><span>« ${esc(q)} »</span><button class="link" data-free="1">${L('Ajouter comme mot libre','Add as a free word')}</button></li>`) + '</ul>';
}

/* ---------- J'ai réagi ---------- */
function renderReagi(){
  const v = $('#v-reagi');
  let h = `<h2>${L("Les produits auxquels j'ai réagi","Products I reacted to")}</h2><p class="lead">${L("Après une analyse, touchez « J'ai réagi à ce produit ». Dès deux produits, l'appli cherche les ingrédients qu'ils ont en commun.","After an analysis, tap “I reacted to this product”. From two products on, the app looks for the ingredients they share.")}</p>`;
  h += reacts.length ? '<ul class="xlist">' + reacts.map((p, i) => `<li><span><i class="udot u-${p.u}"></i> ${esc(p.name)} <small style="display:inline">· ${U[p.u]}</small></span><button class="link" data-rr="${i}">${L('Retirer','Remove')}</button></li>`).join('') + '</ul>' : `<div class="soft">${L("Aucun produit signalé pour l'instant.",'No product reported yet.')}</div>`;
  h += `<h3>${L('Ingrédients en commun','Shared ingredients')}</h3>`;
  if (reacts.length < 2){ h += `<p class="muted">${L('Il faut au moins deux produits pour chercher des ingrédients en commun.','At least two products are needed to look for shared ingredients.')}</p>`; v.innerHTML = h; return; }
  const cnt = {}, lab = {};
  reacts.forEach(p => { p.keys.forEach(k => { cnt[k] = (cnt[k] || 0) + 1; }); Object.assign(lab, p.labels || {}); });
  const com = Object.keys(cnt).filter(k => cnt[k] > 1).sort((a, b) => cnt[b] - cnt[a]);
  const name = k => k.startsWith('e:') ? (byId[k.slice(2)] || {n: k.slice(2)}).n : (lab[k] || k.slice(2));
  const per = k => LANG === 'en' ? `in ${cnt[k]} of ${reacts.length} products` : `dans ${cnt[k]} produits sur ${reacts.length}`;
  h += com.length ? '<ul class="xlist">' + com.map(k => `<li style="display:block"><div>${k.startsWith('e:') ? `<button class="ichip of" data-lx="${k.slice(2)}">${esc(name(k))}</button>` : esc(name(k))} <small style="display:inline">· ${per(k)}</small></div><div class="cbar"><i style="width:${Math.round(cnt[k] / reacts.length * 100)}%"></i></div></li>`).join('') + '</ul>' : `<p class="muted">${L("Aucun ingrédient commun repéré pour l'instant.",'No shared ingredient spotted yet.')}</p>`;
  h += `<div class="nuance">${L("Ces ingrédients reviennent dans les produits que vous avez signalés. C'est une piste, un point de départ, et en aucun cas un aboutissement. Seul un allergologue peut confirmer une allergie : vous pouvez lui montrer cette liste.",'These ingredients come up in the products you reported. It is a lead, a starting point, and never a conclusion. Only an allergist can confirm an allergy: you can show them this list.')}</div><button class="btn" id="cpsum">${L("Copier pour l'allergologue",'Copy for the allergist')}</button><div id="cpout"></div>`;
  v.innerHTML = h;
  v.dataset.sum = [L("Produits auxquels j'ai réagi :",'Products I reacted to:'), ...reacts.map(p => '- ' + p.name + ' (' + U[p.u] + ')'), '', L('Ingrédients en commun :','Shared ingredients:'), ...com.map(k => '- ' + name(k) + ' : ' + per(k)), '', L("Piste de départ établie avec l'appli Juste une Assiette, à confirmer par un allergologue.",'Starting point found with the Juste une Assiette app, to be confirmed by an allergist.')].join('\n');
}

/* ---------- Lexique ---------- */
let lf = 'all';
function renderLexique(){
  if (univers === 'v' && window.MODE) return MODE.renderLexique();
  const v = $('#v-lexique');
  if (!v.dataset.ready){
    v.innerHTML = `<h2>${L('Lexique','Glossary')}</h2><p class="lead">${L("Chaque ingrédient a sa fiche : ce que c'est, ses autres noms, où on le trouve.",'Each ingredient has its card: what it is, its other names, where it is found.')}</p>
      <div id="xday"></div><input type="search" id="xq" placeholder="${L('Chercher : caséine, linalool…','Search: casein, linalool…')}" aria-label="${L('Chercher','Search')}"><div id="xf" class="xf"></div><ul class="list" id="xl"></ul>`;
    const e = dayIngredient();
    $('#xday').innerHTML = `<div class="soft" style="margin:0 0 14px"><p style="margin:0;font-size:14px;color:var(--muted)">${L('Ingrédient du jour','Ingredient of the day')}</p><h3 style="margin:2px 0 6px">${esc(e.n)}</h3><p style="margin:0 0 6px">${esc(e.d)}</p><p style="margin:0;font-size:15px"><b>${L('Où on le trouve : ','Where it is found: ')}</b>${esc(e.o)}</p><button class="link" data-lx="${e.id}" style="padding:0;margin-top:6px">${L('Voir la fiche','See the card')}</button></div>`;
    v.dataset.ready = 1; $('#xq').addEventListener('input', renderLexique);
  }
  $('#xf').innerHTML = [['all', L('Tout','All')], ['a', U.a], ['c', U.c], ['m', U.m]].map(([k, l]) => `<button class="chip" data-lf="${k}" aria-pressed="${lf === k}">${l}</button>`).join('');
  const qn = norm($('#xq').value).trim();
  const list = D.filter(e => (lf === 'all' || e.u.includes(lf)) && (!qn || e.ns.includes(qn) || e.keys.some(k => k.includes(qn)))).sort((a, b) => a.n.localeCompare(b.n, 'fr'));
  $('#xl').innerHTML = list.length ? list.map(e => `<li><button data-lx="${e.id}">${[...e.u].map(u => `<i class="udot u-${u}"></i>`).join('')}<span><b>${esc(e.n)}</b><small>${esc([...e.fr, ...e.en].slice(0, 4).join(', '))}</small></span></button></li>`).join('') : `<li class="soft">${L('Rien trouvé. Ce nom manque peut-être : signalez-le via « Donner mon avis ».','Nothing found. This name may be missing: report it with “Give feedback”.')}</li>`;
}


/* ---------- Moisissures à la maison (gratuit) ---------- */
function mouldGuide(){
  const li = a => '<ul class="xlist">' + a.map(x => `<li><span>${x}</span></li>`).join('') + '</ul>';
  const allergic = (window.APP && APP.people ? APP.people() : []).some(p => (p.allergies || []).some(x => x.t === 'id' && x.v === 'moisissures'));
  openSheet(`<h2>${L('Une tache sur un mur ?','A stain on a wall?')}</h2>
  <p class="lead">${L("Cette fiche aide à repérer des moisissures probables. Elle ne remplace ni un professionnel du bâtiment, ni votre médecin.","This sheet helps you spot likely mould. It does not replace a building professional or your doctor.")}</p>
  ${allergic ? `<div class="algbox"><b>${L('Vous avez noté une allergie aux moisissures.','You noted a mould allergy.')}</b> ${L("Évitez de nettoyer vous-même : confiez-le à quelqu'un d'autre et quittez la pièce pendant le nettoyage.",'Avoid cleaning it yourself: let someone else do it and leave the room meanwhile.')}</div>` : ''}
  <h3>${L('Ça ressemble à des moisissures si…','It looks like mould if…')}</h3>
  ${li([L('des points ou des auréoles noirs, verts, gris ou bleutés, parfois duveteux ;','black, green, grey or bluish dots or patches, sometimes fuzzy;'), L("c'est dans un angle, autour d'une fenêtre, derrière un meuble collé au mur, sur les joints de la salle de bain ;",'it is in a corner, around a window, behind furniture against the wall, on bathroom grout;'), L('il y a une odeur de moisi, de la buée sur les vitres, une peinture qui cloque.','there is a musty smell, condensation on windows, blistering paint.')])}
  <h3>${L('Ce qui y ressemble, sans en être','Look-alikes')}</h3>
  ${li([L('<b>Salpêtre</b> : dépôt blanc, poudreux ou en cristaux, qui s’effrite, en bas des murs.','<b>Saltpetre</b>: white, powdery or crystalline deposit that crumbles, low on walls.'), L("<b>Trace d'eau</b> : auréole jaune ou brune, sans relief.",'<b>Water mark</b>: flat yellow or brown ring.'), L('<b>Suie, saleté</b> : grise, partie au premier coup d’éponge, souvent au-dessus d’un radiateur ou d’une bougie.','<b>Soot, dirt</b>: grey, gone at the first wipe, often above a radiator or candle.')])}
  <h3>${L('Les grandes familles, à titre indicatif','The main families, for information')}</h3>
  ${li([L('<b>Cladosporium</b> : noir ou vert foncé, fenêtres, joints. Très fréquent.','<b>Cladosporium</b>: black or dark green, windows, grout. Very common.'), L('<b>Penicillium</b> : vert-bleu, duveteux, murs humides.','<b>Penicillium</b>: blue-green, fuzzy, damp walls.'), L('<b>Aspergillus</b> : vert, jaune ou noir, poussière, isolants, ventilation.','<b>Aspergillus</b>: green, yellow or black, dust, insulation, ventilation.'), L('<b>Alternaria</b> : noir-vert, salle de bain, fenêtres. Allergène fréquent.','<b>Alternaria</b>: black-green, bathroom, windows. A common allergen.'), L('<b>Stachybotrys</b> : noir et visqueux, sur un support mouillé depuis longtemps (placo, papier peint après un dégât des eaux).','<b>Stachybotrys</b>: black and slimy, on material wet for a long time (plasterboard, wallpaper after a leak).')])}
  <p class="muted" style="font-size:14px">${L("Sur une photo, la couleur ne suffit pas à dire de quelle famille il s'agit : seul un prélèvement analysé en laboratoire le dit. Quelle que soit la famille, la conduite à tenir est la même.","From a photo, colour is not enough to tell the family: only a lab-analysed sample can. Whatever the family, what to do is the same.")}</p>
  <div class="algcross"><b>${L('À part : la mérule','Separately: dry rot (merulius)')}</b>${L("Elle s'attaque au bois (planchers, plinthes, charpente) : filaments blancs cotonneux, plaques brun-orangé, poussière rousse, bois qui se fend en petits cubes, odeur de champignon. C'est un risque pour le bâtiment : faites établir un diagnostic par un professionnel. Si elle est confirmée, l'occupant (ou à défaut le propriétaire) doit le déclarer en mairie.","It attacks wood (floors, skirting boards, beams): white cottony strands, orange-brown plates, rusty dust, wood splitting into small cubes, mushroom smell. It is a risk for the building: have a professional diagnose it. If confirmed, the occupant (or else the owner) must declare it to the town hall.")}</div>
  <h3>${L('Que faire','What to do')}</h3>
  ${li([L("<b>D'abord l'humidité</b> : aérer chaque jour, ne pas boucher les aérations, chercher une fuite ou une infiltration. Sans ça, elles reviennent.",'<b>Damp first</b>: air every day, do not block vents, look for a leak. Otherwise it comes back.'), L('<b>Petite surface</b> (un rebord de fenêtre, quelques joints) : gants, de préférence masque FFP2 et lunettes, fenêtre ouverte, une seule personne dans la pièce. Nettoyer avec un produit ménager et une lingette, sans gratter à sec.','<b>Small area</b> (a window sill, some grout): gloves, ideally an FFP2 mask and goggles, window open, one person in the room. Clean with household cleaner and a cloth, never scrape dry.'), L("<b>Grande surface</b>, retour après nettoyage, dégât d'eaux usées, ou support poreux (placo, papier peint, isolant) : faire appel à un professionnel.",'<b>Large area</b>, return after cleaning, sewage leak, or porous material (plasterboard, wallpaper, insulation): call a professional.'), L("<b>Locataire</b> : prévenez votre propriétaire par écrit. Numéro Info logement indigne : 0 806 706 806 (prix d'un appel local).",'<b>Tenant</b>: notify your landlord in writing. France “Info logement indigne” line: 0 806 706 806 (local call rate).')])}
  <h3>${L('Pour votre santé','For your health')}</h3>
  <p>${L("Si vous pensez que votre logement joue sur votre respiration ou vos allergies, parlez-en à votre médecin. Il peut prescrire la visite d'un <b>conseiller médical en environnement intérieur (CMEI)</b> : un professionnel qui vient chez vous, gratuitement, repérer les sources d'allergènes et de polluants.","If you think your home affects your breathing or allergies, talk to your doctor. In France they can prescribe a visit from a <b>CMEI (indoor environment medical adviser)</b>: a professional who comes to your home, free of charge, to find sources of allergens and pollutants.")}</p>
  <p class="soft">${L("Bientôt avec le forfait IA : prendre en photo une tache pour savoir si elle ressemble à des moisissures.","Coming with the AI plan: photograph a stain to see whether it looks like mould.")}</p>
  <p class="muted" style="font-size:13px">${L("Sources : ministère de la Santé et ARS (moisissures dans le logement, CMEI) ; Code de la construction et de l'habitation (mérule).","Sources: French Ministry of Health and regional health agencies (mould at home, CMEI); French Building and Housing Code (dry rot).")}</p>`);
}

/* ---------- Univers ---------- */
const UB = {a: '#a8bf9f', c: '#93cdf2', m: '#ebc57f', v: '#d95f86', n: '#e9ad8f'};
let baseHint = null, basePh = null;
function setU(u){
  if (u !== univers && window.track) window.track('univers-' + u);
  univers = u; store.set('univers', u);
  document.documentElement.dataset.u = u;
  try { document.dispatchEvent(new Event('univers')); } catch(err){}
  document.querySelectorAll('.uni button').forEach(b => b.setAttribute('aria-pressed', b.dataset.u === u));
  const meta = document.querySelector('meta[name=theme-color]'); if (meta) meta.content = UB[u];
  const hint = $('#viewfinder .hint'), ph = $('#ing-text');
  if (baseHint == null){ baseHint = hint.textContent; basePh = ph.placeholder; }
  if (u === 'v' || u === 'n'){
    hint.textContent = u === 'v' ? L("Photographiez l'étiquette cousue dans le vêtement","Photograph the label sewn into the garment") : L("Posez le code-barres du paquet dans l'assiette","Place the pack's barcode on the plate");
    ph.placeholder = u === 'v' ? L('Ex. : 70 % coton, 25 % polyester, 5 % élasthanne','E.g. 70% cotton, 25% polyester, 5% elastane') : L('Ex. : poulet 30 %, riz, maïs, huile de saumon…','E.g. chicken 30%, rice, maize, salmon oil…');
    $('#univers-sub').innerHTML = esc(u === 'v' ? L('Vêtements, linge de maison, chaussures, sacs : la part de matières naturelles, et l’histoire de chaque matière.','Clothes, household linen: the share of natural fibres, and the story of each material.') : L('Croquettes, pâtées : la qualité de la composition et les ingrédients toxiques pour les animaux.','Kibble, wet food: the quality of the composition and ingredients toxic to pets.')) + (u === 'v' && window.MODE ? MODE.modeTools() : u === 'n' && window.MODE && MODE.gamelleBtn ? MODE.gamelleBtn() : '');
    const cur = document.querySelector('nav button[aria-current=page]');
    if (cur && getComputedStyle(cur).display === 'none') document.querySelector('nav button[data-tab=scan]').click();
    if (!$('#v-lexique').hidden) renderLexique();
    renderHistory(); return;
  }
  if ($('#v-lexique') && $('#v-lexique').dataset.ready === undefined && u !== 'v') {}
  hint.textContent = u === 'a' ? baseHint : u === 'c' ? L("Posez le code-barres du soin dans l'assiette","Place the skincare barcode on the plate") : L("Posez le code-barres du produit dans l'assiette","Place the product barcode on the plate");
  ph.placeholder = u === 'a' ? basePh : u === 'c' ? 'Ex. : Aqua, Glycerin, Parfum, Linalool, Limonene…' : L('Ex. : eau, savon, parfum, benzisothiazolinone…','E.g. water, soap, perfume, benzisothiazolinone…');
  $('#univers-sub').textContent = u === 'a' ? '' : u === 'c' ? L('Gel douche, crèmes, maquillage, solaires : la liste INCI est obligatoire, tout se lit.','Shower gel, creams, make-up, sunscreen: the INCI list is mandatory, so everything can be read.') : L('Ménage, peinture, bricolage, auto, bougies : on lit les ingrédients et les mentions de danger.','Cleaning, paint, DIY, car care, candles: we read the ingredients and hazard statements.');
  if (u === 'm') $('#univers-sub').insertAdjacentHTML('beforeend', `<button class="link" data-mould="1" style="display:block;margin-top:6px">${L('Une tache sur un mur ? Repérer les moisissures','A stain on a wall? Spot mould')}</button>`);
  const cur = document.querySelector('nav button[aria-current=page]');
  if (cur && getComputedStyle(cur).display === 'none') document.querySelector('nav button[data-tab=scan]').click();
  if (u === 'a'){ const hb = $('#history'); hb.innerHTML = ''; if (window.APP && APP.renderHistory) APP.renderHistory(); } else renderHistory();
}

/* ---------- Événements ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('button,[data-photo]'); if (!b) return;
  if (b.closest('.uni') && b.dataset.u) return setU(b.dataset.u);
  if (b.dataset.lx) return fiche(b.dataset.lx);
  if (b.dataset.mould){ if (window.track) window.track('moisissures-fiche'); return mouldGuide(); }
  if (b.dataset.goliste){ $('#result').hidden = true; document.body.classList.remove('sheet-open'); const tb = document.querySelector('[data-tab="liste"]'); if (tb) tb.click(); else if (typeof goTo === 'function'){ goTo('liste'); renderListe(); } return; }
  if (b.dataset.photo){ window.takePhoto ? window.takePhoto('ing') : $('#ing-photo').click(); return; }
  if (b.dataset.react && last){ reacts.push({...last, date: Date.now()}); saveReacts(); b.textContent = L("Ajouté à « J'ai réagi »",'Added to “I reacted”'); b.disabled = true; return; }
  if (b.dataset.tog){ const id = b.dataset.tog; if (inMine(id)) mine = mine.filter(m => !(m.t === 'id' && m.v === id)); else mine.push({t: 'id', v: id}); saveMine(); fiche(id); if (!$('#v-liste').hidden) renderListe(); return; }
  if (b.dataset.add){ mine.push({t: 'id', v: b.dataset.add}); saveMine(); $('#lq').value = ''; renderSugg(); renderListe(); return; }
  if (b.dataset.free){ const v = $('#lq').value.trim(); if (v){ mine.push({t: 'mot', v}); saveMine(); } $('#lq').value = ''; renderSugg(); renderListe(); return; }
  if (b.dataset.rm != null){ mine.splice(+b.dataset.rm, 1); saveMine(); renderListe(); return; }
  if (b.dataset.rr != null){ reacts.splice(+b.dataset.rr, 1); saveReacts(); renderReagi(); return; }
  if (b.dataset.lf){ lf = b.dataset.lf; renderLexique(); return; }
  if (b.dataset.xcode){ (window.appLookup || lookup)(b.dataset.xcode); return; }
  if (b.id === 'cpsum'){ const s = $('#v-reagi').dataset.sum; const fb = () => { $('#cpout').innerHTML = '<textarea readonly style="margin-top:10px;min-height:160px"></textarea>'; const ta = $('#cpout textarea'); ta.value = s; ta.select(); };
    try { navigator.clipboard.writeText(s).then(() => { b.textContent = L('Copié','Copied'); }, fb); } catch(err){ fb(); } return; }
  if (b.dataset.tab === 'liste') renderListe();
  if (b.dataset.tab === 'reagi') renderReagi();
  if (b.dataset.tab === 'lexique') renderLexique();
});

/* Sources dans l'onglet Infos */
const info = $('#info-feedback');
if (info) info.insertAdjacentHTML('beforebegin', `<h3>${L('Notre charte','Our charter')}</h3><div class="promise"><p>${L("<b>Juste une Assiette est gratuite pour l'essentiel.</b> Aucune marque ne peut acheter une note ou modifier une jauge. Les liens affiliés et les partenariats, toujours signalés, servent seulement à faire vivre l'outil. <b>Aucun complément alimentaire n'est conseillé</b> : l'appli privilégie l'aliment brut, simple, sans additif ni transformation. <b>Chacun reste maître de son corps et de ses choix. L'appli éclaire, elle ne décide pas.</b>",'<b>Juste une Assiette is free for the essentials.</b> No brand can buy a rating or change a gauge. Affiliate links and partnerships, always disclosed, only help keep the tool alive. <b>No food supplement is ever recommended</b>: the app favours plain, simple food, with no additives or processing. <b>Everyone stays in charge of their own body and choices. The app sheds light; it does not decide.</b>')}</p></div><h3>${L('Corps et Maison','Body and Home')}</h3><p>${L("Deux jauges ici aussi. <b>Repères officiels</b> : allergènes à déclarer, substances classées sensibilisantes, mentions de danger (H317, EUH208…), les mêmes pour tout le monde. <b>Ma sensibilité</b> : ce que vous avez mis dans votre liste, sous tous ses noms. Point de départ, jamais aboutissement : seul un allergologue confirme une allergie.","Two gauges here too. <b>Official flags</b>: allergens to declare, substances classed as sensitising, hazard statements (H317, EUH208…), the same for everyone. <b>My sensitivity</b>: what you put in your list, under all its names. A starting point, never a conclusion: only an allergist confirms an allergy.")}</p><p class="muted" style="font-size:14px">${L('Sources : règlements européens INCO 1169/2011, cosmétique 1223/2009 et 2023/1545, CLP 1272/2008, détergents 648/2004. Données produit : Open Beauty Facts, Open Products Facts.','Sources: EU regulations 1169/2011, 1223/2009 and 2023/1545, 1272/2008, 648/2004. Product data: Open Beauty Facts, Open Products Facts.')}</p>`);


/* ---------- Mentions légales, confidentialité, responsabilité ---------- */
const EDITEUR = {nom: 'Johanne Salerne', structure: '', adresse: 'Atelier d’Art, 192 avenue Carnot, 17000 La Rochelle', siret: '', email: 'justeuneassiette@gmail.com'};
if (info) info.insertAdjacentHTML('afterend', `<h3 id="mentions">${L('Mentions légales et confidentialité','Legal notice and privacy')}</h3>
<div class="soft" style="border:1.5px solid var(--deep);margin-bottom:10px"><p style="margin:0 0 4px;font-size:18px"><b>${L('Nous contacter','Contact us')}</b></p><p style="margin:0 0 8px">${L('Donner mon avis, signaler un bug, poser une question complémentaire ou proposer une idée : écrivez-nous.','Give feedback, report a bug, ask a question or suggest an idea: write to us.')}</p><a class="btn" href="mailto:${esc(EDITEUR.email)}" style="display:block;text-align:center;text-decoration:none">${esc(EDITEUR.email)}</a></div>
<div class="soft" style="font-size:15px">
<p><b>${L('Hébergement','Hosting')}</b> : GitHub Pages, GitHub Inc., 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, ${L('États-Unis','USA')}.</p>
<p><b>${L('Vos données','Your data')}</b> : ${L("aucun compte, aucune publicité, aucun cookie. Ce que vous saisissez (profils, listes, journée, cycle, goûts) reste uniquement sur votre téléphone et n'est jamais envoyé à l'éditrice. Les photos d'étiquettes sont lues sur le téléphone, sans être ni enregistrées ni envoyées. Une liste partagée voyage seulement dans le lien que vous choisissez d'envoyer.","no account, no ads, no cookies. What you enter (profiles, lists, day, cycle, tastes) stays only on your phone and is never sent to the publisher. Label photos are read on the phone, never stored or sent. A shared list travels only inside the link you choose to send.")}</p>
<p>${L('Éditrice et directrice de la publication','Publisher')} : ${esc(EDITEUR.nom)}${EDITEUR.adresse ? ', ' + esc(EDITEUR.adresse) : ''}${EDITEUR.siret ? ', SIRET ' + esc(EDITEUR.siret) : ''}.</p>
<p><b>${L('Position','Location')}</b> : ${L("utilisée seulement quand vous touchez « Où le trouver ? » ou « Magasins autour de moi », pour chercher les magasins proches auprès d'OpenStreetMap. Elle n'est jamais enregistrée ni envoyée à l'éditrice.",'used only when you tap “Where to find it?” or “Shops around me”, to look up nearby shops from OpenStreetMap. It is never stored or sent to the publisher.')}</p>
<p><b>${L('Mesure d’audience','Audience measurement')}</b> : ${L("un compteur anonyme et sans cookie (GoatCounter) compte les visites et les fonctions utilisées (par exemple « un scan », « un ajout au panier »), pour aider l'éditrice à améliorer l'appli. Il ne sait jamais qui vous êtes, ni vos profils, ni les produits que vous scannez, ni votre position.",'an anonymous, cookie-free counter (GoatCounter) counts visits and features used (for example “a scan”, “an item added to the basket”), to help improve the app. It never knows who you are, your profiles, the products you scan or your location.')}</p>
<p><b>${L('Services tiers','Third-party services')}</b> : ${L("pour fonctionner, votre téléphone contacte directement les bases ouvertes Open Food Facts, Open Beauty Facts et Open Products Facts (seul le code-barres est transmis), ainsi que les services qui fournissent les outils de lecture et les polices (jsDelivr, unpkg, Google Fonts). Si vous choisissez une ville dans le carnet de bien-être, seules ses coordonnées sont envoyées au service météo Open-Meteo. Quand vous dictez à voix haute, la reconnaissance vocale est assurée par votre téléphone ou votre navigateur (par exemple Google ou Apple), selon leurs propres règles. Comme pour tout site, ils voient l'adresse IP de connexion.","to work, your phone directly contacts the open databases Open Food Facts, Open Beauty Facts and Open Products Facts (only the barcode is sent), and the services providing reading tools and fonts (jsDelivr, unpkg, Google Fonts). If you choose a town in the wellbeing journal, only its coordinates are sent to the Open-Meteo weather service. When you dictate aloud, speech recognition is handled by your phone or browser (for example Google or Apple), under their own rules. As with any website, they see the connection's IP address.")}</p>
<p><b>${L('Vos droits','Your rights')}</b> : ${L("l'éditrice ne détient aucune donnée vous concernant. Pour toute question : ","the publisher holds no data about you. For any question: ")}${esc(EDITEUR.email)}. ${L('Vous pouvez aussi saisir la CNIL (cnil.fr).','You can also contact the CNIL (cnil.fr).')}</p>
<p><b>${L('Santé et responsabilité','Health and responsibility')}</b> : ${L("Juste une Assiette donne une information générale, d'après les sources citées. Ce n'est pas un dispositif médical : elle ne pose aucun diagnostic et ne remplace ni un médecin, ni un traitement. Les données des bases ouvertes peuvent contenir des erreurs : l'étiquette du produit fait foi. Chacun reste maître de ses choix.","Juste une Assiette gives general information, based on the cited sources. It is not a medical device: it makes no diagnosis and replaces neither a doctor nor a treatment. Open-database data may contain errors: the product label prevails. Everyone stays in charge of their choices.")}</p>
<p><b>${L('Propriété et licences','Ownership and licences')}</b> : ${L('code, textes, fiches, logo et conception © 2026 ','code, texts, sheets, logo and design © 2026 ')}${esc(EDITEUR.nom)}, ${L('tous droits réservés. Toute reproduction, même partielle, est interdite sans autorisation écrite.','all rights reserved. Any reproduction, even partial, is prohibited without written permission.')} ${L('Données produits : Open Food Facts, Open Beauty Facts, Open Products Facts, sous licence ODbL. Classements histamine : liste SIGHI.','Product data: Open Food Facts, Open Beauty Facts, Open Products Facts, under the ODbL licence. Histamine ratings: SIGHI list.')}</p>
<p><a href="https://app.recettesanshistamine.fr/confidentialite.html" target="_blank" rel="noopener" style="font-weight:800;color:var(--accent)">${L('Lire la politique de confidentialité complète','Read the full privacy policy')}</a></p>
<button class="btn alt" id="wipe">${L('Effacer toutes mes données de ce téléphone','Delete all my data from this phone')}</button><p id="wipe-msg" class="muted" style="font-size:14px"></p>
</div>`);
document.addEventListener('click', e => {
  const b = e.target.closest('#wipe'); if (!b) return;
  if (!b.dataset.sure){ b.dataset.sure = '1'; b.textContent = L('Confirmer : tout effacer','Confirm: delete everything'); $('#wipe-msg').textContent = L('Profils, listes, journée, panier, cycle et goûts seront supprimés. Touchez à nouveau pour confirmer.','Profiles, lists, day, basket, cycle and tastes will be deleted. Tap again to confirm.'); return; }
  if (window.effacerDonnees) effacerDonnees(); else { try { localStorage.clear(); } catch(err){} }
  try { caches.keys().then(k => k.forEach(n => caches.delete(n))); } catch(err){}
  $('#wipe-msg').textContent = L('Tout est effacé. L’appli va redémarrer.','Everything is deleted. The app will restart.');
  setTimeout(() => location.reload(), 1200);
});

if (LANG === 'en'){
  [['liste','My list'],['reagi','I reacted'],['lexique','Glossary'],['hub','Menu']].forEach(([t, l]) => { const s = document.querySelector(`nav [data-tab=${t}] span`); if (s) s.textContent = l; });
  { const r = document.querySelector('nav a.navlink span'); if (r) r.textContent = 'Recipes'; }
  document.querySelectorAll('.uni button').forEach(b => { b.textContent = U[b.dataset.u]; });
}
function dayIngredient(){
  const d = new Date(), seed = d.getFullYear() * 1000 + Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 864e5);
  return D[seed % D.length];
}
window.EXT = {get u(){ return univers; }, analyse, openKit, mouldGuide, AL, AG, alById, alLabel, allergyCheck, allergyBox, allergyDirect, lookup, analyseText, foodBlock, mineLabels: () => mine.map(mineLabel), renderListe, renderReagi, renderLexique, fiche, dayIngredient};
setU(univers);
})();
