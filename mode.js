/* Juste une Assiette — univers Mode (étiquettes de vêtements) et Animaux (nourriture pour animaux).
   Mode : la photo de l'étiquette est la source fiable ; l'appli calcule la part de fibres naturelles,
   artificielles (cellulose transformée) et synthétiques (pétrole), et explique chaque fibre.
   Animaux : nourriture uniquement, d'après Open Pet Food Facts ou la photo de la composition. */
{
const lg = () => (typeof LANG !== 'undefined' ? LANG : 'fr');
const L = (f, e) => lg() === 'en' ? e : f;
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm = s => ' ' + String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/œ/g, 'oe').replace(/[^a-z0-9%]+/g, ' ').trim() + ' ';
const store = {get: (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch(e){ return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch(e){} }};
const track = n => { if (window.track) window.track(n); };
function sheet(h){ $('#result-body').innerHTML = h; $('#result').hidden = false; document.body.classList.add('sheet-open'); $('#result').scrollTop = 0; }

/* ---------- Mode : les fibres ----------
   k : nat-v végétale, nat-a animale, art artificielle (cellulose de bois ou de plante, transformée chimiquement), syn synthétique (pétrole) */
const KIND = {
  'nat-v': [L('Naturelle, végétale','Natural, plant'), '#6f9a5e'],
  'nat-a': [L('Naturelle, animale','Natural, animal'), '#a07a4a'],
  'art': [L('Artificielle (cellulose transformée)','Man-made (processed cellulose)'), '#c99a2e'],
  'syn': [L('Synthétique (pétrole)','Synthetic (oil-based)'), '#8a8f99'],
  'autre': [L('Autre','Other'), '#b9b9b9']
};
const F = [
  {id:'coton', n:L('Coton','Cotton'), k:'nat-v', w:['coton','cotton','algodon','cotone','baumwolle','co','katoen'],
   o:L('Le duvet qui entoure les graines du cotonnier, une plante des régions chaudes.','The fluff around the seeds of the cotton plant, grown in warm regions.'),
   p:L('Doux, respirant, absorbant, facile à laver, rarement irritant.','Soft, breathable, absorbent, easy to wash, rarely irritating.'),
   v:L('Le coton conventionnel demande beaucoup d’eau et souvent des pesticides. Le coton biologique (label GOTS) limite ces deux points.','Conventional cotton needs a lot of water and often pesticides. Organic cotton (GOTS label) limits both.')},
  {id:'lin', n:L('Lin','Linen'), k:'nat-v', w:['lin','linen','flax','lino','leinen','li','linnen'],
   o:L('La tige du lin, une plante cultivée notamment en Normandie et dans le nord de la France, premier producteur mondial de lin fibre.','The stem of the flax plant, grown notably in Normandy and northern France, the world’s leading producer of flax fibre.'),
   p:L('Très solide, frais en été, absorbant, s’adoucit au fil des lavages.','Very strong, cool in summer, absorbent, softens with washing.'),
   v:L('Se froisse facilement. Peu d’eau et peu de traitements nécessaires : une des fibres les plus sobres.','Creases easily. Needs little water and few treatments: one of the most frugal fibres.')},
  {id:'chanvre', n:L('Chanvre','Hemp'), k:'nat-v', w:['chanvre','hemp','canamo','canapa','hanf','ha'],
   o:L('La tige du chanvre, une plante robuste qui pousse vite.','The stem of the hemp plant, a hardy, fast-growing crop.'),
   p:L('Très résistant, respirant, antibactérien naturellement.','Very durable, breathable, naturally antibacterial.'),
   v:L('Un peu rêche au départ. Pousse sans irrigation ni pesticides dans la plupart des cas.','A little rough at first. Usually grows without irrigation or pesticides.')},
  {id:'ramie', n:L('Ramie','Ramie'), k:'nat-v', w:['ramie','ramio','ra'],
   o:L('La tige d’une ortie de Chine.','The stem of a Chinese nettle.'), p:L('Brillante, solide, fraîche.','Lustrous, strong, cool.'), v:L('Raide et peu élastique, souvent mélangée au coton.','Stiff and not very elastic, often blended with cotton.')},
  {id:'jute', n:L('Jute','Jute'), k:'nat-v', w:['jute','ju'],
   o:L('La tige d’une plante d’Inde et du Bangladesh.','The stem of a plant from India and Bangladesh.'), p:L('Solide, biodégradable : sacs, semelles d’espadrilles.','Strong, biodegradable: bags, espadrille soles.'), v:L('Rêche, peu adapté au contact de la peau.','Coarse, not suited to skin contact.')},
  {id:'laine', n:L('Laine','Wool'), k:'nat-a', w:['laine','wool','lana','wolle','wo','laine vierge','virgin wool','merinos','merino','laine merinos','merino wool','lambswool','wol'],
   o:L('La toison du mouton, tondue une fois par an. Le mérinos est une race à la laine très fine.','The fleece of sheep, shorn once a year. Merino is a breed with very fine wool.'),
   p:L('Chaude même humide, régule la température, garde peu les odeurs.','Warm even when damp, regulates temperature, holds few odours.'),
   v:L('Peut gratter les peaux sensibles. Dans certains pays, le mulesing (ablation de peau sur l’agneau) existe : des labels comme RWS le refusent.','Can itch on sensitive skin. In some countries mulesing (removing skin from lambs) is practised: labels such as RWS refuse it.')},
  {id:'cachemire', n:L('Cachemire','Cashmere'), k:'nat-a', w:['cachemire','cashmere','cachemir','kaschmir','ws'],
   o:L('Le sous-poil de la chèvre cachemire, récolté au peigne, surtout en Mongolie et en Chine.','The undercoat of the cashmere goat, combed out, mostly in Mongolia and China.'),
   p:L('Très doux, léger et très chaud.','Very soft, light and very warm.'),
   v:L('Fragile, bouloche. La demande massive a favorisé le surpâturage des steppes.','Delicate, pills. Mass demand has driven overgrazing of the steppes.')},
  {id:'mohair', n:L('Mohair','Mohair'), k:'nat-a', w:['mohair','wm'],
   o:L('Le poil de la chèvre angora (et non du lapin angora).','The hair of the Angora goat (not the Angora rabbit).'), p:L('Brillant, léger, gonflant.','Lustrous, light, airy.'), v:L('Peut piquer. Le bien-être des chèvres varie selon les élevages.','Can prickle. Goat welfare varies between farms.')},
  {id:'alpaga', n:L('Alpaga','Alpaca'), k:'nat-a', w:['alpaga','alpaca','alpaka','wp'],
   o:L('La toison de l’alpaga, un cousin du lama des Andes.','The fleece of the alpaca, a relative of the llama from the Andes.'), p:L('Très chaud, doux, sans lanoline : souvent mieux toléré que la laine.','Very warm, soft, lanolin-free: often better tolerated than wool.'), v:L('Plus cher, peut feutrer au lavage.','More costly, can felt in the wash.')},
  {id:'angora', n:L('Angora','Angora'), k:'nat-a', w:['angora','wa'],
   o:L('Le poil du lapin angora.','The hair of the Angora rabbit.'), p:L('Extrêmement doux et chaud.','Extremely soft and warm.'), v:L('Des enquêtes ont montré des récoltes douloureuses dans certains élevages.','Investigations have shown painful harvesting on some farms.')},
  {id:'soie', n:L('Soie','Silk'), k:'nat-a', w:['soie','silk','seda','seta','seide','se','zijde'],
   o:L('Le fil du cocon du ver à soie, dévidé.','The thread of the silkworm’s cocoon, unwound.'), p:L('Brillante, douce, légère, thermorégulatrice.','Lustrous, smooth, light, temperature-regulating.'), v:L('Fragile, se lave à la main. La chrysalide meurt dans la plupart des procédés.','Delicate, hand wash. The pupa dies in most processes.')},
  {id:'viscose', n:L('Viscose','Viscose'), k:'art', w:['viscose','rayonne','rayon','viscosa','cv','viscose de bambou','bamboo viscose','bambou','bamboo'],
   o:L('De la cellulose de bois (ou de bambou) dissoute puis refilée chimiquement. « Bambou » sur une étiquette désigne presque toujours de la viscose.','Wood (or bamboo) cellulose dissolved and re-spun chemically. “Bamboo” on a label almost always means viscose.'),
   p:L('Fluide, douce, brillante, agréable comme le coton.','Fluid, soft, lustrous, pleasant like cotton.'),
   v:L('Procédé chimique polluant s’il est mal maîtrisé. Se déforme et rétrécit au lavage.','A polluting chemical process if poorly managed. Loses shape and shrinks in the wash.')},
  {id:'modal', n:L('Modal','Modal'), k:'art', w:['modal','cmd','md'],
   o:L('Une viscose améliorée, souvent faite de bois de hêtre.','An improved viscose, often made from beech wood.'), p:L('Très douce, résiste mieux aux lavages que la viscose.','Very soft, washes better than viscose.'), v:L('Toujours une transformation chimique de la cellulose.','Still a chemical transformation of cellulose.')},
  {id:'lyocell', n:L('Lyocell','Lyocell'), k:'art', w:['lyocell','tencel','cly','ly'],
   o:L('Cellulose de bois dissoute dans un solvant recyclé en circuit presque fermé.','Wood cellulose dissolved in a solvent recycled in an almost closed loop.'), p:L('Douce, solide, absorbante.','Soft, strong, absorbent.'), v:L('Le procédé le plus propre parmi les fibres artificielles.','The cleanest process among man-made cellulose fibres.')},
  {id:'acetate', n:L('Acétate','Acetate'), k:'art', w:['acetate','acetato','ca','triacetate','cta'],
   o:L('Cellulose traitée à l’acide acétique.','Cellulose treated with acetic acid.'), p:L('Brillant, aspect soyeux : doublures, robes.','Lustrous, silky look: linings, dresses.'), v:L('Fragile, craint la chaleur.','Delicate, heat-sensitive.')},
  {id:'cupro', n:L('Cupro','Cupro'), k:'art', w:['cupro','cup','bemberg'],
   o:L('Cellulose issue du duvet de la graine de coton.','Cellulose from the fuzz on cotton seeds.'), p:L('Doux et fluide comme la soie.','Soft and fluid like silk.'), v:L('Procédé chimique au cuivre.','Copper-based chemical process.')},
  {id:'polyester', n:L('Polyester','Polyester'), k:'syn', w:['polyester','poliester','poliestere','pes','pet','polyester recycle','recycled polyester','pl'],
   o:L('Un plastique issu du pétrole, filé en fibres. Le polyester recyclé vient souvent de bouteilles en plastique.','An oil-based plastic spun into fibres. Recycled polyester often comes from plastic bottles.'),
   p:L('Solide, ne se froisse pas, sèche vite, bon marché.','Strong, crease-resistant, quick-drying, cheap.'),
   v:L('Respire peu, garde les odeurs. À chaque lavage, il libère des microfibres de plastique dans l’eau.','Breathes poorly, holds odours. Every wash releases plastic microfibres into the water.')},
  {id:'polyamide', n:L('Polyamide (nylon)','Polyamide (nylon)'), k:'syn', w:['polyamide','nylon','poliamida','poliammide','pa'],
   o:L('Un plastique issu du pétrole.','An oil-based plastic.'), p:L('Très résistant, léger, élastique : collants, maillots, sport.','Very strong, light, stretchy: tights, swimwear, sportswear.'), v:L('Respire peu. Libère aussi des microfibres au lavage.','Breathes poorly. Also sheds microfibres in the wash.')},
  {id:'elasthanne', n:L('Élasthanne','Elastane'), k:'syn', w:['elasthanne','elastane','spandex','lycra','elastan','elastano','ea','el'],
   o:L('Une fibre synthétique très élastique (polyuréthane).','A very stretchy synthetic fibre (polyurethane).'), p:L('Quelques pour cent suffisent à rendre un tissu extensible et confortable.','A few percent make a fabric stretchy and comfortable.'), v:L('Mélangé à d’autres fibres, il rend le vêtement presque impossible à recycler.','Blended with other fibres, it makes the garment almost impossible to recycle.')},
  {id:'acrylique', n:L('Acrylique','Acrylic'), k:'syn', w:['acrylique','acrylic','acrilico','pan','pc','acryl','modacrylique','modacrylic'],
   o:L('Un plastique issu du pétrole, imitant la laine.','An oil-based plastic imitating wool.'), p:L('Chaud, léger, bon marché.','Warm, light, cheap.'), v:L('Bouloche vite, respire mal, perd beaucoup de microfibres.','Pills quickly, breathes poorly, sheds many microfibres.')},
  {id:'polypropylene', n:L('Polypropylène','Polypropylene'), k:'syn', w:['polypropylene','pp'],
   o:L('Un plastique issu du pétrole.','An oil-based plastic.'), p:L('Très léger, évacue la transpiration : sous-vêtements de sport.','Very light, wicks sweat: sports base layers.'), v:L('Garde les odeurs.','Holds odours.')},
  {id:'polyurethane', n:L('Polyuréthane','Polyurethane'), k:'syn', w:['polyurethane','pu','poliuretano'],
   o:L('Un plastique, souvent en enduction (similicuir).','A plastic, often a coating (faux leather).'), p:L('Imite le cuir à petit prix.','Imitates leather cheaply.'), v:L('S’écaille avec le temps.','Peels over time.')},
  {id:'cuir', n:L('Cuir','Leather'), k:'nat-a', w:['cuir','leather','cuero','pelle','leder','daim','suede','nubuck','cuir pleine fleur','full grain leather','cuir de vachette','cuir d agneau','croute de cuir','split leather'],
   o:L('La peau d’un animal (vache, veau, agneau, chèvre…), tannée pour devenir imputrescible.','An animal hide (cow, calf, lamb, goat…), tanned to stop it rotting.'),
   p:L('Respirant, se fait à la forme du pied, durable, réparable.','Breathable, moulds to the foot, durable, repairable.'),
   v:L('La plupart des cuirs sont tannés au chrome : le chrome VI, encadré en Europe, peut provoquer des eczémas de contact. Le tannage végétal évite le chrome.','Most leather is chrome-tanned: chromium VI, restricted in Europe, can cause contact eczema. Vegetable tanning avoids chrome.')},
  {id:'cuirenduit', n:L('Cuir enduit','Coated leather'), k:'nat-a', w:['cuir enduit','coated leather','cuir verni','patent leather'],
   o:L('Un cuir recouvert d’une fine couche de plastique (verni, aspect brillant).','Leather covered with a thin plastic layer (patent, glossy).'), p:L('Imperméable, facile à nettoyer.','Waterproof, easy to clean.'), v:L('Respire moins qu’un cuir nu.','Breathes less than bare leather.')},
  {id:'liege', n:L('Liège','Cork'), k:'nat-v', w:['liege','cork','corcho','sughero','kork'],
   o:L('L’écorce du chêne-liège, récoltée sans abattre l’arbre, tous les 9 ans environ.','The bark of the cork oak, harvested about every 9 years without felling the tree.'), p:L('Léger, isolant, amortissant : semelles, sacs.','Light, insulating, cushioning: soles, bags.'), v:L('Peut s’effriter avec le temps.','Can crumble over time.')},
  {id:'caoutchoucnat', n:L('Caoutchouc naturel (latex)','Natural rubber (latex)'), k:'nat-v', w:['caoutchouc naturel','latex naturel','natural rubber','hevea'],
   o:L('La sève de l’hévéa, un arbre tropical.','The sap of the rubber tree, a tropical tree.'), p:L('Souple, adhérent, durable : semelles.','Flexible, grippy, durable: soles.'), v:L('Le latex est un allergène connu : à éviter en cas d’allergie au latex.','Latex is a known allergen: avoid if allergic to latex.')},
  {id:'caoutchouc', n:L('Caoutchouc','Rubber'), k:'syn', w:['caoutchouc','rubber','gomma','goma','gummi'],
   o:L('Sans autre précision, le caoutchouc des semelles est le plus souvent synthétique (dérivé du pétrole), parfois mélangé à du naturel.','Without further detail, sole rubber is usually synthetic (oil-based), sometimes blended with natural.'), p:L('Adhérent et résistant.','Grippy and hard-wearing.'), v:L('Composition rarement détaillée.','Composition rarely detailed.')},
  {id:'pvc', n:L('PVC','PVC'), k:'syn', w:['pvc','polychlorure de vinyle','vinyl','vinyle','similicuir','simili cuir','faux leather','vegan leather','cuir vegan','skai'],
   o:L('Un plastique, souvent sous forme de similicuir.','A plastic, often as faux leather.'), p:L('Bon marché, imperméable.','Cheap, waterproof.'), v:L('Ne respire pas. Certains plastifiants (phtalates) sont encadrés en Europe.','Doesn’t breathe. Some plasticisers (phthalates) are restricted in Europe.')},
  {id:'eva', n:L('EVA (mousse)','EVA (foam)'), k:'syn', w:['eva','ethylene vinyl acetate','mousse','foam','tpu','tpr'],
   o:L('Une mousse plastique légère.','A light plastic foam.'), p:L('Très légère, amortissante : semelles de baskets, sandales.','Very light, cushioning: trainer soles, sandals.'), v:L('S’écrase et s’use plus vite.','Compresses and wears faster.')},
  {id:'synth', n:L('Matières synthétiques','Synthetic materials'), k:'syn', w:['synthetique','synthetiques','matieres synthetiques','matiere synthetique','synthetic','synthetics','autres materiaux','other materials','materiau synthetique'],
   o:L('Plastiques non détaillés : c’est ce que désigne le pictogramme « autres matériaux » sur les chaussures.','Undetailed plastics: this is what the “other materials” pictogram on shoes means.'), p:L('Léger, bon marché.','Light, cheap.'), v:L('Respire peu : le pied transpire davantage.','Breathes poorly: feet sweat more.')},
  {id:'textile', n:L('Textile','Textile'), k:'autre', w:['textile','textiles','tissu','fabric','toile','canvas'],
   o:L('Un tissu, sans précision de fibre : c’est le pictogramme « textile » des chaussures.','A fabric with no fibre stated: the “textile” shoe pictogram.'), p:'', v:L('La fibre exacte (coton, polyester…) n’est pas dite.','The exact fibre (cotton, polyester…) is not stated.')},
  {id:'autre', n:L('Autres fibres','Other fibres'), k:'autre', w:['autres fibres','other fibres','other fibers','fibres diverses','metal','metallique','metallic','lurex'],
   o:L('Fibres en petite quantité, non détaillées.','Small amounts of fibres, not detailed.'), p:'', v:''}
];
F.forEach(f => { f.keys = f.w.map(w => norm(w)); });
const fById = Object.fromEntries(F.map(f => [f.id, f]));
const SHOE = [['dessus','tige','empeigne','upper','exterieur'],['doublure','lining','interieur','doublure et semelle de proprete','lining and sock'],['semelle','sole','outsole','semelle exterieure','semelle d usure']];
const PART = [[['Doublure','Lining'],'doublure','lining','forro','fodera','futter'],[['Tissu principal','Main fabric'],'tissu principal','exterieur','dessus','shell','outer','main fabric','exterior','tejido principal'],[['Garnissage','Filling'],'garnissage','rembourrage','ouate','filling','padding','relleno','imbottitura'],[['Bords-côtes','Ribbing'],'bord cote','bords cotes','rib','ribbing','poignets'],[['Capuche','Hood'],'capuche','hood'],[['Empiècement','Insert'],'empiecement','insert','contrast']];
function fibreOf(phrase){
  const t = norm(phrase);
  let best = null, bl = 0;
  F.forEach(f => f.keys.forEach(k => { if (t.startsWith(k) && k.length > bl){ best = f; bl = k.length; } }));
  return best;
}
function partName(before){
  const t = norm(before);
  let best = '', bi = -1;
  for (const g of PART) for (const w of g.slice(1)){ const i = t.lastIndexOf(norm(w)); if (i > bi){ bi = i; best = g[0][lg() === 'en' ? 1 : 0]; } }
  return best;
  return '';
}
/* Lit une étiquette : renvoie des parties, chacune avec ses fibres et pourcentages */
function parseLabel(text){
  const raw = ' ' + String(text || '').replace(/\n/g, ' ; ') + ' ';
  const toks = [];
  const re1 = /(\d{1,3}(?:[.,]\d)?)\s*%\s*([A-Za-zÀ-ÿœ' -]{2,32})/g, re2 = /([A-Za-zÀ-ÿœ' -]{2,32}?)\s*(\d{1,3}(?:[.,]\d)?)\s*%/g;
  let m;
  const m0 = raw.match(/([A-Za-zÀ-ÿœ]+)\s*(\d{1,3}(?:[.,]\d)?)\s*%/), wordFirst = m0 && fibreOf(m0[1]) && !/\d\s*%\s*$/.test(raw.slice(0, m0.index));
  if (!wordFirst) while ((m = re1.exec(raw))){ const f = fibreOf(m[2]); if (f) toks.push({i: m.index, pc: +m[1].replace(',', '.'), f}); }
  if (!toks.length) while ((m = re2.exec(raw))){ const words = m[1].trim().split(/\s+/); for (let j = Math.max(0, words.length - 3); j < words.length; j++){ const f = fibreOf(words.slice(j).join(' ')); if (f){ toks.push({i: m.index, pc: +m[2].replace(',', '.'), f}); break; } } }
  if (!toks.length){
    /* Chaussures, sacs : « Dessus : cuir ; Doublure : textile ; Semelle : synthétique » */
    const t = norm(raw), parts = [];
    const SN = [[L('Dessus','Upper')], [L('Doublure','Lining')], [L('Semelle','Sole')]];
    SHOE.forEach((g, gi) => { const tt = gi === 2 ? t.split(' semelle de proprete ').join(' ') : t; for (const w of g){ const i = tt.indexOf(norm(w)); if (i >= 0){ const after = tt.slice(i + norm(w).length).replace(/^ (et semelle de proprete |exterieure |interieure )?/, ' '); const f = fibreOf(after); if (f){ parts.push({name: SN[gi][0], fibres: [{f, pc: 100}], shoe: 1}); break; } } } });
    if (parts.length) return parts;
    const f = fibreOf(raw.replace(/^[^A-Za-zÀ-ÿ]+/, '')); return f ? [{name: '', fibres: [{f, pc: 100}]}] : [];
  }
  const parts = []; let cur = null, sum = 0, last = 0;
  toks.forEach(t => {
    if (!cur || sum >= 99){ cur = {name: partName(raw.slice(last, t.i)), fibres: []}; parts.push(cur); sum = 0; }
    const ex = cur.fibres.find(x => x.f === t.f); if (ex) ex.pc += t.pc; else cur.fibres.push({f: t.f, pc: t.pc});
    sum += t.pc; last = t.i + 1;
  });
  return parts;
}
function shares(fibres){
  const tot = fibres.reduce((a, x) => a + x.pc, 0) || 1, s = {nat: 0, art: 0, syn: 0, autre: 0};
  fibres.forEach(x => { s[x.f.k.startsWith('nat') ? 'nat' : x.f.k] += x.pc / tot * 100; });
  Object.keys(s).forEach(k => { s[k] = Math.round(s[k]); });
  return s;
}
const LABELS = [['gots','GOTS',L('coton ou fibres biologiques, transformation contrôlée','organic fibres, controlled processing')],['oeko tex','OEKO-TEX',L('substances nocives testées sur le produit fini','harmful substances tested on the finished product')],['oekotex','OEKO-TEX',L('substances nocives testées sur le produit fini','harmful substances tested on the finished product')],['bluesign','bluesign',L('chimie maîtrisée dans la fabrication','controlled chemistry in manufacturing')],['rws','RWS',L('laine sans mulesing','mulesing-free wool')],['ecolabel','Écolabel européen',L('impact environnemental réduit','reduced environmental impact')],['grs','GRS',L('matières recyclées contrôlées','certified recycled content')]];
function bars(s){
  const seg = [['nat', KIND['nat-v'][1], L('Naturelles','Natural')], ['art', KIND.art[1], L('Artificielles','Man-made')], ['syn', KIND.syn[1], L('Synthétiques','Synthetic')], ['autre', KIND.autre[1], L('Autres','Other')]].filter(x => s[x[0]] > 0);
  return `<div style="display:flex;height:22px;border-radius:11px;overflow:hidden;margin:8px 0" role="img" aria-label="${esc(seg.map(x => x[2] + ' ' + s[x[0]] + ' %').join(', '))}">${seg.map(x => `<span style="width:${s[x[0]]}%;background:${x[1]}"></span>`).join('')}</div>
    <div style="display:flex;flex-wrap:wrap;gap:6px 14px;font-size:14px">${seg.map(x => `<span><i style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${x[1]};margin-right:5px"></i>${x[2]} <b>${s[x[0]]} %</b></span>`).join('')}</div>`;
}
function modeResult({title, subtitle = '', text, code = ''}){
  if (window.MEMBRE && !MEMBRE.essayer('v', code || norm(title + ' ' + text).slice(0, 80))){ sheet(`<h2>${esc(title)}</h2>` + MEMBRE.teaser(L('L’analyse des étiquettes de vêtements','Clothing label analysis'), 'v')); return; }
  const parts = parseLabel(text);
  if (!parts.length){
    sheet(`<h2>${esc(title)}</h2><div class="soft">${L('Aucune fibre reconnue. Photographiez l’étiquette cousue à l’intérieur du vêtement, bien à plat et nette : c’est elle qui donne la composition.','No fibre recognised. Photograph the sewn-in label inside the garment, flat and sharp: it gives the composition.')}</div><button class="btn" data-mphoto="1">${L('Photographier l’étiquette','Photograph the label')}</button>`);
    return;
  }
  const isShoe = parts.some(p => p.shoe);
  const skin = isShoe ? parts.filter((p, i) => i < 2 || /doublure|lining/i.test(p.name)) : [parts[0]];
  const main = {fibres: skin.flatMap(p => p.fibres)}, s = shares(main.fibres);
  const c = s.nat >= 90 ? 0 : s.nat >= 50 ? 1 : s.nat + s.art >= 50 ? 2 : 3;
  const sentence = isShoe ? (s.nat === 100 ? L('Matières naturelles au contact du pied','Natural materials against the foot') : s.nat ? L(`Matières naturelles : ${s.nat} % des parties en contact`, `Natural materials: ${s.nat} % of the contact parts`) : L('Matières synthétiques au contact du pied','Synthetic materials against the foot')) : s.nat === 100 ? L('Fibres 100 % naturelles','100 % natural fibres') : L(`Fibres naturelles : ${s.nat} %`, `Natural fibres: ${s.nat} %`);
  const say = [title, sentence, main.fibres.map(x => x.pc + ' % ' + x.f.n).join(', ')];
  const t = norm(text), labs = LABELS.filter(([k]) => t.includes(norm(k))).filter((x, i, a) => a.findIndex(y => y[1] === x[1]) === i);
  const microSyn = parts.some(p => p.fibres.some(x => x.f.k === 'syn' && !['pvc','eva','synth','caoutchouc','polyurethane'].includes(x.f.id)));
  let h = `<h2>${esc(title)}</h2>${subtitle ? `<p class="muted">${esc(subtitle)}</p>` : ''}` + window.verdictHTML(c === 3 ? 2 : c, sentence, say);
  if (isShoe) h += `<ul class="xlist">${parts.map(p => `<li><button class="link" data-fib="${p.fibres[0].f.id}" style="text-align:left"><b>${esc(p.name)}</b> · ${esc(p.fibres[0].f.n)} <small>(${esc(KIND[p.fibres[0].f.k][0])})</small></button></li>`).join('')}</ul>`;
  else h += parts.map(p => { const sp = shares(p.fibres); return `<h3>${esc(p.name || (parts.length > 1 ? L('Tissu principal','Main fabric') : L('Composition','Composition')))}</h3>${bars(sp)}<ul class="xlist" style="margin-top:8px">${p.fibres.sort((a, b) => b.pc - a.pc).map(x => `<li><button class="link" data-fib="${x.f.id}" style="text-align:left"><b>${x.pc} % ${esc(x.f.n)}</b><br><small>${esc(KIND[x.f.k][0])}</small></button></li>`).join('')}</ul>`; }).join('');
  if (labs.length) h += `<div class="soft"><b>${L('Labels repérés','Labels spotted')}</b>${labs.map(l => `<p style="margin:4px 0 0"><b>${l[1]}</b> : ${esc(l[2])}</p>`).join('')}</div>`;
  const pour = store.get('mode_pour', 'adulte');
  if (pour !== 'adulte') h += `<div class="soft"><b>${pour === 'bebe' ? L('Pour un bébé','For a baby') : L('Pour un enfant','For a child')}</b><p style="margin:4px 0 0">${pour === 'bebe' ? L('Sa peau est plus fine et plus perméable : les fibres naturelles douces (coton, de préférence biologique) sont souvent les mieux tolérées. Le label OEKO-TEX Standard 100 « classe I » est le niveau le plus exigeant, prévu pour les articles des moins de 3 ans.','Their skin is thinner and more permeable: soft natural fibres (cotton, ideally organic) are often best tolerated. OEKO-TEX Standard 100 “class I” is the strictest level, designed for items for under-3s.') : L('Au contact de la peau toute la journée : les fibres naturelles et respirantes sont souvent les plus confortables, surtout pour le sport et la nuit.','Against the skin all day: natural, breathable fibres are often the most comfortable, especially for sport and sleep.')}</p></div>`;
  h += `<p class="muted" style="font-size:14px">${L('Bon réflexe : laver un vêtement neuf avant de le porter, surtout pour un bébé ou une peau sensible, pour éliminer une partie des résidus de fabrication.','Good habit: wash new clothes before wearing them, especially for a baby or sensitive skin, to remove some manufacturing residues.')}</p>`;
  if (isShoe && parts.some(p => p.fibres[0].f.id === 'cuir') && !/vegetal|vegetable/.test(t)) h += `<p class="muted" style="font-size:14px">${L('Cuir : s’il vous arrive d’avoir un eczéma au contact des chaussures, cherchez la mention « tannage végétal » (sans chrome).','Leather: if shoes give you contact eczema, look for “vegetable tanned” (chrome-free).')}</p>`;
  if (microSyn && !isShoe) h += `<p class="muted" style="font-size:14px">${L('Les fibres synthétiques libèrent des microfibres de plastique à chaque lavage. Laver moins chaud, moins souvent, en machine pleine, ou dans un sac de lavage filtrant, en limite la quantité.','Synthetic fibres release plastic microfibres at every wash. Washing cooler, less often, with a full drum, or in a filtering wash bag, limits the amount.')}</p>`;
  h += `<p class="source">${L('Touchez une fibre pour sa fiche. La composition ne dit rien des teintures ni des traitements (antitache, infroissable) : les labels comme OEKO-TEX ou GOTS en disent plus.','Tap a fibre for its card. The composition says nothing about dyes or finishes (stain-proof, non-iron): labels such as OEKO-TEX or GOTS tell you more.')}</p>`;
  sheet(h); track('mode-analyse');
  remember('v', title, code);
}
function fibreCard(id){
  const f = fById[id]; if (!f) return;
  sheet(`<h2>${esc(f.n)}</h2><p><span class="chip" style="background:${KIND[f.k][1]};color:#fff;border-color:${KIND[f.k][1]}">${esc(KIND[f.k][0])}</span></p>
    ${f.o ? `<h3>${L('D’où elle vient','Where it comes from')}</h3><p>${esc(f.o)}</p>` : ''}${f.p ? `<h3>${L('Ses qualités','Its qualities')}</h3><p>${esc(f.p)}</p>` : ''}${f.v ? `<h3>${L('Ses limites','Its drawbacks')}</h3><p>${esc(f.v)}</p>` : ''}
    <p class="muted" style="font-size:14px">${L('Noms sur les étiquettes : ','Names on labels: ')}${esc(f.w.filter(w => w.length > 2).slice(0, 6).join(', '))}</p>`);
}
function fibreOfDay(){ const list = F.filter(f => f.id !== 'autre'); const d = Math.floor(Date.now() / 864e5); return list[d % list.length]; }
function renderModeLexique(){
  const v = $('#v-lexique'); delete v.dataset.ready;
  const fd = fibreOfDay();
  v.innerHTML = `<h2>${L('Les fibres','Fibres')}</h2><p class="lead">${L('D’où vient chaque matière, ses qualités, ses limites.','Where each material comes from, its qualities, its drawbacks.')}</p>
    <div class="soft"><b>${L('La fibre du jour','Fibre of the day')} : ${esc(fd.n)}</b><p style="margin:4px 0">${esc(fd.o)}</p><button class="link" data-fib="${fd.id}">${L('Lire sa fiche','Read its card')}</button></div>` +
    ['nat-v','nat-a','art','syn'].map(k => `<h3><i style="display:inline-block;width:12px;height:12px;border-radius:50%;background:${KIND[k][1]};margin-right:6px"></i>${esc(KIND[k][0])}</h3><div class="algchips">${F.filter(f => f.k === k).map(f => `<button class="chip" data-fib="${f.id}">${esc(f.n)}</button>`).join('')}</div>`).join('');
}

/* ---------- Animaux : nourriture ---------- */
const PET_TOX = [
  {n: L('Chocolat, cacao','Chocolate, cocoa'), k: ['chocolat','cacao','chocolate','cocoa'], c: 3},
  {n: L('Raisin, raisins secs','Grapes, raisins'), k: ['raisin','raisins','raisins secs','grape','grapes','raisin sec'], c: 3},
  {n: L('Oignon','Onion'), k: ['oignon','oignons','onion','onions','echalote'], c: 3},
  {n: L('Xylitol','Xylitol'), k: ['xylitol','e967','e 967'], c: 3},
  {n: L('Alcool','Alcohol'), k: ['alcool','ethanol','alcohol'], c: 3},
  {n: L('Noix de macadamia','Macadamia nuts'), k: ['macadamia'], c: 3},
  {n: L('Ail','Garlic'), k: ['ail','garlic','poudre d ail'], c: 2}
].map(x => ({...x, keys: x.k.map(norm)}));
const MEAT = ['poulet','volaille','dinde','canard','boeuf','agneau','porc','lapin','gibier','cerf','saumon','thon','truite','sardine','hareng','maquereau','poisson','viande','chicken','turkey','duck','beef','lamb','pork','rabbit','salmon','tuna','trout','fish','meat'].map(norm);
const PET_FLAGS = [
  {n: L('Origine imprécise','Unspecified origin'), why: L('« Sous-produits » ou « dérivés » sans précision : on ne sait pas quels morceaux ni quels animaux.','“By-products” or “derivatives” without detail: you can’t tell which parts or animals.'), k: ['sous produits','sous produit','derives d origine animale','derives d origine vegetale','by products','by product','animal derivatives','meat and animal derivatives']},
  {n: L('Sucres ajoutés','Added sugars'), why: L('Inutiles pour un chien ou un chat.','Unnecessary for a dog or cat.'), k: ['sucre','sucres','caramel','melasse','sirop de glucose','sugar','sugars','molasses']},
  {n: L('Colorants','Colours'), why: L('Ils plaisent surtout à l’œil de l’humain : l’animal n’en a pas besoin.','They mostly please the human eye: the animal doesn’t need them.'), k: ['colorant','colorants','colourant','colorants alimentaires','colour','colours','e102','e110','e129','e133','e150','e171']},
  {n: L('Antioxydants de synthèse','Synthetic antioxidants'), why: L('BHA, BHT, éthoxyquine : autorisés, mais discutés. Les tocophérols (vitamine E) sont une alternative naturelle.','BHA, BHT, ethoxyquin: permitted but debated. Tocopherols (vitamin E) are a natural alternative.'), k: ['bha','bht','ethoxyquine','ethoxyquin','e320','e321','e324','e 320','e 321','e 324']}
].map(x => ({...x, keys: x.k.map(norm)}));
const CEREAL = ['ble','mais','cereales','farine','riz','orge','avoine','wheat','corn','maize','cereals','rice'].map(norm);
function petResult({title, subtitle = '', text, code = '', cats = []}){
  if (window.MEMBRE && !MEMBRE.essayer('n', code || norm(title))){ sheet(`<h2>${esc(title)}</h2>` + MEMBRE.teaser(L('L’analyse de la nourriture de vos animaux','Pet food analysis'), 'n')); return; }
  if (!String(text || '').trim()){
    sheet(`<h2>${esc(title)}</h2><div class="soft">${L('La composition n’est pas renseignée. Photographiez la rubrique « Composition » du paquet : l’analyse se fera sur le téléphone.','The composition is not listed. Photograph the “Composition” section of the pack: the analysis runs on the phone.')}</div><button class="btn" data-mphoto="1">${L('Photographier la composition','Photograph the composition')}</button>`);
    return;
  }
  const t = norm(text), first = norm(String(text).replace(/^\s*(composition|ingr[ée]dients?)\s*:?/i, '').split(/[,;(]/)[0]);
  const tox = PET_TOX.filter(x => x.keys.some(k => t.includes(k)));
  const flags = PET_FLAGS.filter(x => x.keys.some(k => t.includes(k)));
  const meatFirst = MEAT.some(k => first.includes(k)), cerealFirst = !meatFirst && CEREAL.some(k => first.includes(k));
  const pm = String(text).match(/(poulet|volaille|dinde|canard|b(?:oe|œ)uf|agneau|porc|lapin|saumon|thon|poisson|viandes?|chicken|beef|lamb|salmon|fish|meat)[^,;%]{0,25}?\(?\s*(\d{1,2}(?:[.,]\d)?)\s*%/i);
  if (cerealFirst) flags.unshift({n: L('Céréales en premier','Cereals first'), why: L('Le premier ingrédient est le plus abondant : ici, une céréale plutôt qu’une viande ou un poisson.','The first ingredient is the most abundant: here a cereal rather than meat or fish.')});
  const c = tox.some(x => x.c === 3) ? 3 : tox.length ? 2 : flags.length >= 3 ? 2 : flags.length ? 1 : 0;
  const sentence = tox.length ? L('Contient un ingrédient toxique pour les animaux','Contains an ingredient toxic to pets') : c === 0 ? L('Composition plutôt de qualité','Fairly good composition') : c === 1 ? L('Composition correcte, avec des points d’attention','Decent composition, with points to watch') : L('Composition de qualité moyenne','Average-quality composition');
  const animal = cats.some(x => /cat-food|chat/.test(x)) ? L('chat','cat') : cats.some(x => /dog-food|chien/.test(x)) ? L('chien','dog') : '';
  const say = [title, sentence].concat(tox.map(x => x.n));
  let h = `<h2>${esc(title)}</h2>${subtitle || animal ? `<p class="muted">${esc([subtitle, animal && L('Pour ','For ') + animal].filter(Boolean).join(' · '))}</p>` : ''}` + window.verdictHTML(c, sentence, say);
  h += tox.map(x => `<div class="${x.c === 3 ? 'algbox' : 'algcross'}"><b>${L('Attention','Warning')}</b>${esc(x.n)} : ${x.c === 3 ? L('toxique pour les chiens et les chats, parfois même en petite quantité.','toxic to dogs and cats, sometimes even in small amounts.') : L('toxique à certaines doses ; présent en petite quantité dans certaines recettes : demandez l’avis de votre vétérinaire.','toxic at some doses; present in small amounts in some recipes: ask your vet.')}</div>`).join('');
  h += `<h3>${L('Ce que dit la composition','What the composition says')}</h3><ul class="xlist">`;
  if (meatFirst) h += `<li><span>✓ ${L('Premier ingrédient : une viande ou un poisson nommé','First ingredient: a named meat or fish')}${pm ? ` (${esc(pm[2])} %)` : ''}</span></li>`;
  h += flags.map(x => `<li><span><b>${esc(x.n)}</b> · ${esc(x.why)}</span></li>`).join('');
  if (!meatFirst && !flags.length) h += `<li><span>${L('Rien de particulier repéré.','Nothing in particular spotted.')}</span></li>`;
  h += `</ul><p class="source">${L('Repères généraux de lecture d’étiquette. Pour un animal malade, âgé, ou un régime prescrit, votre vétérinaire reste la référence.','General label-reading guidance. For a sick or elderly animal, or a prescribed diet, your vet remains the reference.')}</p>`;
  sheet(h); track('animaux-analyse');
  remember('n', title, code);
}

/* ---------- Recherche par code-barres ---------- */
function remember(u, title, code){
  if (!code) return;
  const k = 'historique_' + u, h = store.get(k, []).filter(x => x.code !== code); h.unshift({title, code}); store.set(k, h.slice(0, 12));
}
async function lookup(u, code){
  const st = $('#scan-status'); st.textContent = L('Recherche du produit…','Looking up the product…');
  const base = u === 'n' ? 'https://world.openpetfoodfacts.org/api/v2/product/' : 'https://world.openproductsfacts.org/api/v2/product/';
  let p = null;
  try { const r = await fetch(base + encodeURIComponent(code) + '.json?fields=product_name,product_name_fr,product_name_en,brands,ingredients_text,ingredients_text_fr,ingredients_text_en,categories_tags'); const j = await r.json(); if (j.status === 1) p = j.product; } catch(e){}
  st.textContent = '';
  const title = p ? (lg() === 'en' ? p.product_name_en || p.product_name : p.product_name_fr || p.product_name) || L('Produit sans nom','Unnamed product') : '';
  const text = p ? (lg() === 'en' ? p.ingredients_text_en || p.ingredients_text : p.ingredients_text_fr || p.ingredients_text) || '' : '';
  if (window.markPending && (!p || !text.trim())) window.markPending(code, u, title);
  if (u === 'n'){
    if (p) return petResult({title, subtitle: p.brands || '', text, code, cats: p.categories_tags || []});
    return sheet(`<h2>${L('Produit inconnu','Unknown product')}</h2><div class="soft">${L('Ce code n’est pas encore dans Open Pet Food Facts, la base ouverte de la nourriture pour animaux. Photographiez le devant du paquet pour le retrouver par son nom, ou la rubrique « Composition ».','This code is not yet in Open Pet Food Facts, the open pet food database. Photograph the front of the pack to find it by name, or the “Composition” section.')}</div><button class="btn" data-front="1">${L('📷 Retrouver le produit avec la photo du devant','📷 Find the product from a photo of the front')}</button><button class="btn alt" data-mphoto="1">${L('Photographier la composition','Photograph the composition')}</button><p class="source"><a href="https://world.openpetfoodfacts.org/product/${encodeURIComponent(code)}" target="_blank" rel="noopener">${L('Ajouter ce produit à Open Pet Food Facts','Add this product to Open Pet Food Facts')}</a></p>`);
  }
  if (p && parseLabel(text).length) return modeResult({title, subtitle: p.brands || '', text, code});
  sheet(`<h2>${p ? esc(title) : L('Composition à photographier','Composition to photograph')}</h2><div class="soft">${L('Les codes-barres des vêtements donnent rarement leur composition. L’étiquette cousue à l’intérieur, elle, est obligatoire et fiable : photographiez-la, bien à plat.','Clothing barcodes rarely give the composition. The sewn-in label inside, however, is mandatory and reliable: photograph it, flat.')}</div><button class="btn" data-mphoto="1">${L('Photographier l’étiquette','Photograph the label')}</button>`);
}
function analyseText(u, text){
  if (u === 'n') return petResult({title: L('Composition','Composition'), subtitle: L('Analyse du texte','Text analysis'), text});
  return modeResult({title: L('Étiquette du vêtement','Garment label'), subtitle: L('Analyse du texte','Text analysis'), text});
}

document.addEventListener('click', e => {
  const b = e.target.closest('[data-fib], [data-mphoto]'); if (!b) return;
  if (b.dataset.fib) return fibreCard(b.dataset.fib);
  window.takePhoto ? window.takePhoto('ing') : $('#ing-photo').click();
});

function modeTools(){
  const pour = store.get('mode_pour', 'adulte');
  return `<span style="display:block;margin-top:8px">${L('Pour : ','For: ')}${[['adulte', L('Adulte','Adult')], ['enfant', L('Enfant','Child')], ['bebe', L('Bébé','Baby')]].map(([k, n]) => `<button class="chip${pour === k ? ' on' : ''}" data-mpour="${k}" aria-pressed="${pour === k}">${n}</button>`).join(' ')}</span>
    <button class="link" data-mshoe="1" style="margin-top:6px">${L('Chaussures, sacs : choisir les pictogrammes','Shoes, bags: pick the pictograms')}</button>`;
}
function shoePicker(){
  const mats = [['cuir', L('Cuir','Leather')], ['cuirenduit', L('Cuir enduit','Coated leather')], ['textile', L('Textile','Textile')], ['synth', L('Autres matériaux (synthétique)','Other materials (synthetic)')]];
  const parts = [['dessus', L('Dessus','Upper')], ['doublure', L('Doublure et semelle de propreté','Lining and sock')], ['semelle', L('Semelle','Sole')]];
  sheet(`<h2>${L('Chaussures, sacs','Shoes, bags')}</h2><p class="lead">${L('Les chaussures portent des pictogrammes (une peau pour le cuir, un tissage pour le textile, un losange pour les autres matériaux), souvent sous la languette ou sur la semelle. Touchez ce que vous voyez pour chaque partie.','Shoes carry pictograms (a hide for leather, a weave for textile, a diamond for other materials), often under the tongue or on the sole. Tap what you see for each part.')}</p>` +
    parts.map(([pk, pn]) => `<h3>${pn}</h3><div class="algchips">${mats.map(([mk, mn]) => `<button class="chip" data-shp="${pk}" data-shm="${mk}">${mn}</button>`).join('')}</div>`).join('') +
    `<button class="btn" id="shoe-go">${L('Voir le résultat','See the result')}</button>`);
}
document.addEventListener('click', e => {
  const a = e.target.closest('[data-mpour]'); if (a){ store.set('mode_pour', a.dataset.mpour); document.querySelectorAll('[data-mpour]').forEach(x => { const on = x === a; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); }); return; }
  if (e.target.closest('[data-mshoe]')) return shoePicker();
  const c = e.target.closest('[data-shp]'); if (c){ document.querySelectorAll(`[data-shp="${c.dataset.shp}"]`).forEach(x => x.classList.toggle('on', x === c)); return; }
  if (e.target.closest('#shoe-go')){
    const names = {dessus: 'Dessus', doublure: 'Doublure', semelle: 'Semelle'};
    const txt = [...document.querySelectorAll('[data-shp].on')].map(x => names[x.dataset.shp] + ' : ' + fById[x.dataset.shm].w[0]).join(' ; ');
    if (txt) modeResult({title: L('Chaussures','Shoes'), subtitle: L('D’après les pictogrammes','From the pictograms'), text: txt});
  }
});

window.MODE = {modeTools, lookup, analyseText, renderLexique: renderModeLexique, fibreOfDay, parseLabel, shares};
}
