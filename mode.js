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
function sheet(h){ if (window.VIGIL && /class="gauge|bigverdict/.test(h) && !h.includes('class="vigil"')) h += VIGIL(); $('#result-body').innerHTML = h; $('#result').hidden = false; document.body.classList.add('sheet-open'); $('#result').scrollTop = 0; }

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
  let c = tox.some(x => x.c === 3) ? 3 : tox.length ? 2 : flags.length >= 3 ? 2 : flags.length ? 1 : 0;
  let sentence = tox.length ? L('Contient un ingrédient toxique pour les animaux','Contains an ingredient toxic to pets') : c === 0 ? L('Composition plutôt de qualité','Fairly good composition') : c === 1 ? L('Composition correcte, avec des points d’attention','Decent composition, with points to watch') : L('Composition de qualité moyenne','Average-quality composition');
  /* Une allergie ou un aliment à éviter noté pour l'un de vos animaux passe avant tout : alerte rouge */
  const touches = pets().filter(p => mots(p.allerg).concat(mots(p.evite)).some(w => t.includes(norm(w)))).map(p => p.nom);
  if (touches.length){ c = 3; sentence = L('À éviter pour ','To avoid for ') + touches.join(', '); }
  const animal = cats.some(x => /cat-food|chat/.test(x)) ? L('chat','cat') : cats.some(x => /dog-food|chien/.test(x)) ? L('chien','dog') : '';
  const say = [title, sentence].concat(tox.map(x => x.n));
  let h = `<h2>${esc(title)}</h2>${subtitle || animal ? `<p class="muted">${esc([subtitle, animal && L('Pour ','For ') + animal].filter(Boolean).join(' · '))}</p>` : ''}` + window.verdictHTML(c, sentence, say);
  /* Deux jauges, comme pour l'Assiette : la sécurité pour l'animal d'un côté, la qualité de la composition de l'autre */
  if (window.gaugeHTML){
    const s = tox.some(x => x.c === 3) ? 3 : tox.length ? 2 : 0;
    const pct = pm ? parseFloat(String(pm[2]).replace(',', '.')) : null;
    let q = Math.min(3, flags.length);
    if (meatFirst && pct != null && pct >= 30 && q > 0) q -= 1;
    const qWord = [L('Composition de qualité','Good composition'), L('Correcte','Decent'), L('Moyenne','Average'), L('Médiocre','Poor')][q];
    const qHint = meatFirst ? L('Viande ou poisson en premier','Meat or fish first') + (pct != null ? ` (${pct} %)` : '') : cerealFirst ? L('Une céréale en premier ingrédient','A cereal as first ingredient') : '';
    h += window.gaugeHTML(L('Sécurité pour l’animal','Safety for the animal'), s, s === 0 ? L('Rien de toxique repéré','Nothing toxic spotted') : s === 3 ? L('Ingrédient toxique','Toxic ingredient') : L('À surveiller','To watch'), '');
    h += window.gaugeHTML(L('Qualité de la composition','Composition quality'), q, qWord, qHint);
  }
  h += petChecks(t, cats, animal);
  h += tox.map(x => `<div class="${x.c === 3 ? 'algbox' : 'algcross'}"><b>${L('Attention','Warning')}</b>${esc(x.n)} : ${x.c === 3 ? L('toxique pour les chiens et les chats, parfois même en petite quantité.','toxic to dogs and cats, sometimes even in small amounts.') : L('toxique à certaines doses ; présent en petite quantité dans certaines recettes : demandez l’avis de votre vétérinaire.','toxic at some doses; present in small amounts in some recipes: ask your vet.')}</div>`).join('');
  h += `<h3>${L('Ce que dit la composition','What the composition says')}</h3><ul class="xlist">`;
  if (meatFirst) h += `<li><span>✓ ${L('Premier ingrédient : une viande ou un poisson nommé','First ingredient: a named meat or fish')}${pm ? ` (${esc(pm[2])} %)` : ''}</span></li>`;
  h += flags.map(x => `<li><span><b>${esc(x.n)}</b> · ${esc(x.why)}</span></li>`).join('');
  if (!meatFirst && !flags.length) h += `<li><span>${L('Rien de particulier repéré.','Nothing in particular spotted.')}</span></li>`;
  h += `</ul><p class="source">${L('Repères généraux de lecture d’étiquette. Pour un animal malade, âgé, ou un régime prescrit, votre vétérinaire reste la référence.','General label-reading guidance. For a sick or elderly animal, or a prescribed diet, your vet remains the reference.')}</p>`;
  h += petReactButtons();
  lastPetProduct = {t: title, txt: String(text), code};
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


/* ---------- Animaux : la fiche de chaque animal ----------
   Nom, espèce, âge, stérilisation, allergies connues, aliments à éviter avec un traitement (notés par le propriétaire,
   d'après son vétérinaire), réactions, et note d'état corporel (repère WSAVA, sans seuil de poids). */
const ESP = [['chien', L('Chien','Dog')], ['chat', L('Chat','Cat')], ['lapin', L('Lapin','Rabbit')], ['rongeur', L('Rongeur','Rodent')], ['oiseau', L('Oiseau','Bird')], ['autre', L('Autre','Other')]];
const AGES = [['jeune', L('Jeune','Young')], ['adulte', L('Adulte','Adult')], ['senior', L('Senior','Senior')]];
const NEC = [
  [1, 3, L('Trop maigre','Too thin'), L('Côtes, colonne et os du bassin bien visibles ; aucune graisse sous les doigts.','Ribs, spine and hip bones clearly visible; no fat under the fingers.')],
  [4, 5, L('Idéal','Ideal'), L('Côtes faciles à sentir sous une fine couche de graisse ; taille visible vue d’en haut ; ventre remonté vu de côté.','Ribs easy to feel under a thin layer of fat; waist visible from above; tummy tucked up from the side.')],
  [6, 7, L('Un peu enrobé','Overweight'), L('Côtes difficiles à sentir ; taille peu marquée.','Ribs hard to feel; waist barely visible.')],
  [8, 9, L('Bien enrobé','Obese'), L('Côtes impossibles à sentir ; pas de taille ; ventre tombant.','Ribs impossible to feel; no waist; sagging tummy.')]
];
const necGroup = n => NEC.find(g => n >= g[0] && n <= g[1]);
let lastPetProduct = null;
const pets = () => store.get('animaux', []);
const savePets = a => store.set('animaux', a);
const espName = p => p.esp === 'autre' ? (p.espA || L('Autre','Other')) : (ESP.find(x => x[0] === p.esp) || ['', ''])[1];
const mots = s => String(s || '').split(/[,;\n]+/).map(x => x.trim()).filter(x => x.length > 1);

function petTools(){
  const a = pets();
  return `<span style="display:block;margin-top:8px"><button class="link" data-pets="list">${L('Mes animaux','My pets')}${a.length ? ' (' + a.map(p => esc(p.nom)).join(', ') + ')' : ' : ' + L('ajouter le vôtre','add yours')}</button></span>`;
}
function petList(){
  const a = pets();
  sheet(`<h2>${L('Mes animaux de compagnie','My pets')}</h2><p class="lead">${L('Une fiche par animal : le scan tient compte de son espèce, de son âge, de ses allergies et de ce qu’il doit éviter.','One card per pet: scans take its species, age, allergies and foods to avoid into account.')}</p>` +
    (a.length ? a.map(p => `<div class="soft" style="display:flex;justify-content:space-between;align-items:center;gap:10px"><span><b>${esc(p.nom)}</b> · ${esc(espName(p))}${p.age ? ' · ' + esc((AGES.find(x => x[0] === p.age) || ['', ''])[1]) : ''}</span><span style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end"><button class="link" data-pets="edit" data-pid="${p.id}">${L('Modifier','Edit')}</button><button class="link" data-pets="suivi" data-pid="${p.id}">${L('Silhouette','Body shape')}</button><button class="link" data-pets="reag" data-pid="${p.id}">${L('Réactions','Reactions')}</button></span></div>`).join('') : `<div class="soft">${L('Aucun animal pour l’instant.','No pet yet.')}</div>`) +
    `<button class="btn" data-pets="edit" data-pid="">${a.length ? L('+ Animal de compagnie supplémentaire','+ Another pet') : L('+ Ajouter mon animal de compagnie','+ Add my pet')}</button>`);
}
function petForm(id){
  const p = pets().find(x => x.id === id) || {id: '', nom: '', esp: 'chien', age: 'adulte', steril: false, allerg: '', evite: ''};
  sheet(`<h2>${p.id ? esc(p.nom) : L('Nouvel animal','New pet')}</h2>
  <form id="pet-form" data-pid="${p.id}">
    <label class="fl">${L('Son nom','Its name')}<input name="nom" required value="${esc(p.nom)}"></label>
    <h3>${L('Espèce','Species')}</h3><div class="algchips">${ESP.map(([k, n]) => `<label class="chip"><input type="radio" name="esp" value="${k}" ${p.esp === k ? 'checked' : ''}> ${n}</label>`).join('')}</div>
    <label class="fl">${L('Si « Autre », laquelle ?','If “Other”, which one?')}<input name="espA" value="${esc(p.espA || '')}"></label>
    <h3>${L('Âge','Age')}</h3><div class="algchips">${AGES.map(([k, n]) => `<label class="chip"><input type="radio" name="age" value="${k}" ${p.age === k ? 'checked' : ''}> ${n}</label>`).join('')}</div>
    <label class="chip" style="margin-top:10px"><input type="checkbox" name="steril" ${p.steril ? 'checked' : ''}> ${L('Stérilisé','Neutered')}</label>
    <label class="fl">${L('Ses allergies connues (séparées par des virgules)','Known allergies (separated by commas)')}<input name="allerg" value="${esc(p.allerg)}" placeholder="${L('Ex. : poulet, bœuf, blé','E.g. chicken, beef, wheat')}"></label>
    <label class="fl">${L('À éviter avec son traitement, d’après votre vétérinaire','To avoid with its treatment, as advised by your vet')}<input name="evite" value="${esc(p.evite)}" placeholder="${L('Ex. : sel, phosphore','E.g. salt, phosphorus')}"></label>
    <p class="source">${L('L’appli repère seulement ce que vous notez ici. Elle ne fait aucun lien entre un traitement et un aliment.','The app only spots what you note here. It makes no link between a treatment and a food.')}</p>
    <button class="btn">${L('Enregistrer','Save')}</button>
    ${p.id ? `<button class="btn alt" type="button" data-pets="del" data-pid="${p.id}">${L('Supprimer cette fiche','Delete this card')}</button>` : ''}
  </form>`);
}
function petSuivi(id){
  const p = pets().find(x => x.id === id); if (!p) return petList();
  const h = (p.suivi || []).slice(-6).reverse();
  const derniers = (p.suivi || []).slice(-2);
  const alerte = derniers.length === 2 && derniers.every(x => x.n < 4 || x.n > 5) && (new Date(derniers[1].d) - new Date(derniers[0].d)) > 55 * 864e5;
  sheet(`<h2>${L('Silhouette de ','Body shape of ')}${esc(p.nom)}</h2>
    <p class="lead">${L('Regardez-le d’en haut et de côté, puis passez les doigts sur ses côtes. Choisissez la note qui lui ressemble le plus.','Look from above and from the side, then run your fingers over the ribs. Pick the score that fits best.')}</p>
    ${NEC.map(g => `<div class="soft"><b>${g[0]}–${g[1]} · ${g[2]}</b><br>${g[3]}<div class="algchips" style="margin-top:6px">${Array.from({length: g[1] - g[0] + 1}, (_, i) => g[0] + i).map(n => `<button class="chip" data-pets="nec" data-pid="${p.id}" data-n="${n}">${n}</button>`).join('')}</div></div>`).join('')}
    <label class="fl">${L('Son poids (facultatif, en kg)','Its weight (optional, kg)')}<input id="pet-kg" inputmode="decimal"></label>
    <p class="source">${L('Note d’état corporel sur 9, d’après le repère de l’association mondiale des vétérinaires des petits animaux (WSAVA), pensé pour les chiens et les chats. Le poids sert seulement à suivre son évolution.','Body condition score out of 9, after the World Small Animal Veterinary Association (WSAVA) guide, designed for dogs and cats. Weight is only for tracking changes.')}</p>
    ${alerte ? `<div class="algcross">${L('Ses deux dernières notes, à plus de deux mois d’écart, sont en dehors de l’idéal. Ce serait l’occasion d’en parler à votre vétérinaire, à la prochaine visite.','Its last two scores, more than two months apart, are outside the ideal. It may be worth mentioning to your vet at the next visit.')}</div>` : ''}
    ${h.length ? `<h3>${L('Ses dernières notes','Recent scores')}</h3><ul class="xlist">${h.map(x => `<li><span>${new Date(x.d).toLocaleDateString(lg() === 'en' ? 'en-GB' : 'fr-FR')} · <b>${x.n}/9</b> ${esc(necGroup(x.n)[2])}${x.kg ? ' · ' + esc(x.kg) + ' kg' : ''}</span></li>`).join('')}</ul>` : ''}
    <button class="btn alt" data-pets="list">${L('Retour à mes animaux','Back to my pets')}</button>`);
}
function petReag(id){
  const p = pets().find(x => x.id === id); if (!p) return petList();
  const r = p.reag || [];
  const compte = {};
  r.forEach(x => new Set(String(x.txt || '').replace(/^\s*(composition|ingr[ée]dients?)\s*:?/i, '').split(/[,;()]+/).map(w => norm(w).trim().replace(/\s*\d+([.,]\d+)?\s*%?\s*$/, '')).filter(w => w.length > 2)).forEach(w => { compte[w] = (compte[w] || 0) + 1; }));
  const communs = Object.entries(compte).filter(([, n]) => n >= 2).sort((a, b) => b[1] - a[1]).slice(0, 8);
  sheet(`<h2>${esc(p.nom)} ${L('a réagi à…','reacted to…')}</h2>
    ${r.length ? `<ul class="xlist">${r.slice().reverse().map(x => `<li><span>${new Date(x.d).toLocaleDateString(lg() === 'en' ? 'en-GB' : 'fr-FR')} · <b>${esc(x.t)}</b></span></li>`).join('')}</ul>` : `<div class="soft">${L('Aucune réaction notée. Après un scan, touchez « A réagi à ce produit ».','No reaction noted. After a scan, tap “Reacted to this product”.')}</div>`}
    ${communs.length ? `<h3>${L('Ingrédients communs à plusieurs réactions','Ingredients shared by several reactions')}</h3><ul class="xlist">${communs.map(([w, n]) => `<li><span><b>${esc(w)}</b> · ${n} ${L('produits','products')}</span></li>`).join('')}</ul><p class="source">${L('Une piste à montrer à votre vétérinaire, pas une conclusion.','A lead to show your vet, not a conclusion.')}</p>` : ''}
    <button class="btn alt" data-pets="list">${L('Retour à mes animaux','Back to my pets')}</button>`);
}
function petChecks(t, cats, animal){
  const a = pets(); if (!a.length) return '';
  const c = cats.join(' ');
  const pourChat = /cat-food|chat/.test(c), pourChien = /dog-food|chien/.test(c);
  const jeune = /kitten|chaton|puppy|chiot|junior/.test(c + t), senior = /senior/.test(c + t);
  return a.map(p => {
    let out = '';
    const al = mots(p.allerg).filter(w => t.includes(norm(w))), ev = mots(p.evite).filter(w => t.includes(norm(w)));
    if (al.length) out += `<div class="algbox"><b>${esc(p.nom)}</b> · ${L('Allergie : ','Allergy: ')}${esc(al.join(', '))}</div>`;
    if (ev.length) out += `<div class="algbox"><b>${esc(p.nom)}</b> · ${L('À éviter avec son traitement : ','To avoid with its treatment: ')}${esc(ev.join(', '))}</div>`;
    if ((p.esp === 'chien' && pourChat && !pourChien) || (p.esp === 'chat' && pourChien && !pourChat)) out += `<div class="algcross"><b>${esc(p.nom)}</b> · ${p.esp === 'chien' ? L('Cette nourriture est prévue pour les chats.','This food is made for cats.') : L('Cette nourriture est prévue pour les chiens.','This food is made for dogs.')}</div>`;
    if ((p.age === 'senior' && jeune) || (p.age !== 'jeune' && jeune && !senior)) out += `<div class="soft"><b>${esc(p.nom)}</b> · ${L('Cette nourriture est pensée pour les jeunes animaux.','This food is designed for young animals.')}</div>`;
    else if (p.age === 'jeune' && senior) out += `<div class="soft"><b>${esc(p.nom)}</b> · ${L('Cette nourriture est pensée pour les animaux âgés.','This food is designed for older animals.')}</div>`;
    return out;
  }).join('');
}
function petReactButtons(){
  const a = pets(); if (!a.length) return '';
  return `<div class="algchips" style="margin-top:12px">${a.map(p => `<button class="chip" data-pets="react" data-pid="${p.id}">${esc(p.nom)} ${L('a réagi à ce produit','reacted to this product')}</button>`).join('')}</div>`;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-pets]'); if (!b) return;
  const k = b.dataset.pets, id = b.dataset.pid, a = pets();
  if (k === 'list') return petList();
  if (k === 'edit') return petForm(id);
  if (k === 'suivi') return petSuivi(id);
  if (k === 'reag') return petReag(id);
  if (k === 'del'){ savePets(a.filter(x => x.id !== id)); refreshPetTools(); return petList(); }
  if (k === 'nec'){
    const p = a.find(x => x.id === id); if (!p) return;
    const kg = parseFloat(String(($('#pet-kg') || {}).value || '').replace(',', '.'));
    (p.suivi = p.suivi || []).push({d: new Date().toISOString(), n: +b.dataset.n, kg: isNaN(kg) ? null : kg});
    savePets(a); return petSuivi(id);
  }
  if (k === 'react' && lastPetProduct){
    const p = a.find(x => x.id === id); if (!p) return;
    (p.reag = p.reag || []).push({d: new Date().toISOString(), t: lastPetProduct.t, txt: lastPetProduct.txt.slice(0, 1500), code: lastPetProduct.code});
    savePets(a); b.disabled = true; b.textContent = L('Noté pour ','Noted for ') + p.nom; track('animaux-reaction');
  }
});
document.addEventListener('submit', e => {
  const f = e.target.closest('#pet-form'); if (!f) return;
  e.preventDefault();
  const fd = new FormData(f), a = pets(), id = f.dataset.pid || ('a' + Date.now().toString(36));
  const old = a.find(x => x.id === id) || {};
  const p = {...old, id, nom: String(fd.get('nom') || '').trim() || L('Mon animal','My pet'), esp: fd.get('esp') || 'autre', espA: String(fd.get('espA') || '').trim(), age: fd.get('age') || 'adulte', steril: !!fd.get('steril'), allerg: String(fd.get('allerg') || '').trim(), evite: String(fd.get('evite') || '').trim()};
  savePets(old.id ? a.map(x => x.id === id ? p : x) : a.concat(p)); refreshPetTools(); track('animaux-fiche'); petList();
});
function refreshPetTools(){ try { document.dispatchEvent(new Event('univers')); } catch(e){} const sub = $('#univers-sub'); const old = sub && sub.querySelector('[data-pets="list"]'); if (old) old.parentElement.outerHTML = petTools(); }

/* ---------- Animaux : « Sa gamelle », repas fait maison ou BARF ----------
   Ingrédients tapés ou dictés, quantités facultatives. L'appli repère les dangers, montre l'équilibre par grandes
   familles et rappelle l'hygiène de la viande crue. Elle ne dit jamais qu'une ration est « complète » :
   l'équilibre fin (calcium, vitamines…) demande les quantités exactes et l'avis d'un vétérinaire nutritionniste. */
const GFAM = [
  {id: 'viande', n: L('Viande ou poisson','Meat or fish'), k: MEAT.map(x => x.trim()).concat(['steak','hache','steak hache','escalope','filet','muscle','minced','mince'])},
  {id: 'os', n: L('Os charnus','Raw meaty bones'), k: ['os','os charnus','carcasse','cou de','cous de','ailes','aile','manchon','queue de','bone','bones','neck','wing']},
  {id: 'abats', n: L('Abats (dont le foie)','Offal (incl. liver)'), k: ['foie','rognon','rognons','coeur','coeurs','gesier','gesiers','rate','abats','poumon','liver','kidney','heart','offal','tripes','panse']},
  {id: 'legumes', n: L('Légumes ou fruits','Vegetables or fruit'), k: ['carotte','carottes','courgette','courgettes','haricot vert','haricots verts','epinard','epinards','brocoli','potiron','courge','citrouille','legume','legumes','pomme','poire','myrtille','myrtilles','salade','concombre','vegetable','vegetables','carrot','courgette','zucchini','spinach','pumpkin']},
  {id: 'feculents', n: L('Féculents','Starches'), k: ['riz','pates','pomme de terre','pommes de terre','patate douce','flocons d avoine','avoine','quinoa','semoule','rice','pasta','potato','sweet potato','oats']}
].map(f => ({...f, keys: f.k.map(norm)}));
const OS_CUITS = ['os cuit','os cuits','os de poulet cuit','cooked bone','cooked bones'].map(norm);
function gamelleBtn(){ return `<button class="btn alt" data-gam="open" style="margin-top:10px">${L('Sa gamelle : repas fait maison ou BARF','Their bowl: home-made or raw (BARF) meal')}</button>`; }
function gamelleForm(){
  if (window.MEMBRE && !MEMBRE.peut('membre')){ sheet(`<h2>${L('Sa gamelle','Their bowl')}</h2>` + MEMBRE.teaser(L('L’analyse des repas faits maison de vos animaux','Home-made pet meal analysis'), 'n')); return; }
  const a = pets();
  sheet(`<h2>${L('Sa gamelle','Their bowl')}</h2>
    <p class="lead">${L('Pour les repas faits maison ou BARF, pas pour les croquettes ni les pâtées du commerce : celles-là se scannent. Écrivez ou dictez ce que vous avez mis dans la gamelle, avec les quantités si vous les avez.','For home-made or raw (BARF) meals, not shop-bought kibble or wet food: those you scan. Type or dictate what went into the bowl, with quantities if you have them.')}</p>
    ${a.length > 1 ? `<div class="algchips">${a.map((p, i) => `<label class="chip"><input type="radio" name="gam-pet" value="${p.id}" ${i === 0 ? 'checked' : ''}> ${esc(p.nom)}</label>`).join('')}</div>` : ''}
    <textarea id="gam-text" rows="4" placeholder="${L('Ex. : steak haché 200 g, riz 1 poignée, carottes râpées, foie de volaille 20 g','E.g. minced beef 200 g, rice 1 handful, grated carrot, chicken liver 20 g')}"></textarea>
    <button type="button" class="btn alt" data-dicte="gam-text" style="display:flex;align-items:center;justify-content:center;gap:8px"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>${L('Dicter','Dictate')}</button>
    <p id="cb-dicte-info" class="muted" style="font-size:14px"></p>
    <button class="btn" data-gam="go">${L('Analyser sa gamelle','Analyse the bowl')}</button>
    <details class="soft"><summary><b>${L('L’alimentation BARF, qu’est-ce que c’est ?','What is BARF feeding?')}</b></summary>
      <p>${L('BARF vient de l’anglais « Biologically Appropriate Raw Food », une nourriture crue adaptée à l’animal. C’est une alimentation à base de viande crue, d’os charnus, d’abats et d’un peu de légumes, inspirée de ce que mange un carnivore dans la nature.','BARF stands for “Biologically Appropriate Raw Food”: a diet of raw meat, raw meaty bones, offal and a few vegetables, inspired by what a carnivore eats in the wild.')}</p>
      <p>${L('Un modèle courant chez ses adeptes : environ 70 % de viande, 10 % d’os charnus, 5 % de foie, 5 % d’autres abats, et le reste en légumes et fruits. C’est un repère parmi d’autres, pas une recommandation vétérinaire.','A common model among its followers: about 70% meat, 10% raw meaty bones, 5% liver, 5% other offal, the rest vegetables and fruit. One guide among others, not a veterinary recommendation.')}</p>
      <p>${L('Ses adeptes y voient une alimentation plus naturelle. Beaucoup de vétérinaires rappellent qu’une ration faite maison est difficile à bien équilibrer, et que la viande crue demande une hygiène stricte. L’appli vous aide à repérer les dangers et à voir l’équilibre par familles, sans juger votre choix.','Its followers see it as more natural. Many vets point out that a home-made ration is hard to balance well and that raw meat calls for strict hygiene. The app helps you spot dangers and see the balance by food group, without judging your choice.')}</p>
    </details>`);
}
function gamelleResult(text, pid){
  const t = norm(text), a = pets(), pet = a.find(p => p.id === pid) || a[0];
  const tox = PET_TOX.filter(x => x.keys.some(k => t.includes(k)));
  const osCuits = OS_CUITS.some(k => t.includes(k));
  const fam = GFAM.map(f => ({...f, ok: f.keys.some(k => t.includes(k)) && !(f.id === 'os' && osCuits)}));
  const viande = fam[0].ok, cru = /\bcru|crue|crus|crues|barf|raw\b/.test(t) || (viande && !/\bcuit|cuite|cuits|cuites|cooked\b/.test(t));
  const touches = pet ? mots(pet.allerg).concat(mots(pet.evite)).filter(w => t.includes(norm(w))) : [];
  const c = tox.some(x => x.c === 3) || osCuits || touches.length ? 3 : tox.length ? 2 : 0;
  const sentence = touches.length ? L('À éviter pour ','To avoid for ') + pet.nom : c === 3 ? L('Un ingrédient dangereux pour l’animal','An ingredient dangerous for the animal') : c === 2 ? L('Un ingrédient à surveiller','An ingredient to watch') : L('Rien de dangereux repéré','Nothing dangerous spotted');
  let h = `<h2>${L('Sa gamelle','Their bowl')}${pet ? ' · ' + esc(pet.nom) : ''}</h2>` + window.verdictHTML(c, sentence, [sentence]);
  if (pet) h += petChecks(t, [], '');
  h += tox.map(x => `<div class="${x.c === 3 ? 'algbox' : 'algcross'}"><b>${L('Attention','Warning')}</b>${esc(x.n)} : ${x.c === 3 ? L('toxique pour les chiens et les chats, parfois même en petite quantité.','toxic to dogs and cats, sometimes even in small amounts.') : L('toxique à certaines doses.','toxic at some doses.')}</div>`).join('');
  if (osCuits) h += `<div class="algbox"><b>${L('Attention','Warning')}</b>${L('Os cuits : en cuisant, l’os devient cassant et peut se briser en éclats. En BARF, les os se donnent toujours crus.','Cooked bones: cooking makes bone brittle and it can splinter. In BARF, bones are always fed raw.')}</div>`;
  h += `<h3>${L('L’équilibre par familles','Balance by food group')}</h3><ul class="xlist">` + fam.map(f => `<li><span>${f.ok ? '✓' : '–'} ${esc(f.n)}</span></li>`).join('') + `</ul>`;
  const PAS = {os: L('d’os charnus','raw meaty bones'), abats: L('d’abats','offal')};
  const manque = fam.filter(f => !f.ok && PAS[f.id]).map(f => PAS[f.id]);
  if (viande && manque.length) h += `<p class="muted">${L('Pas ','No ')}${esc(manque.join(L(' ni ',' or ')))} ${L('dans ce repas. Sur plusieurs jours, ces familles comptent dans l’équilibre d’une ration BARF.','in this meal. Over several days, these groups matter in a balanced BARF ration.')}</p>`;
  if (cru && viande) h += `<div class="soft"><b>${L('Hygiène de la viande crue','Raw meat hygiene')}</b><br>${L('La viande crue peut porter des bactéries (salmonelle…), pour l’animal comme pour la maison : lavez-vous les mains, nettoyez la gamelle et le plan de travail, gardez la viande au froid, et redoublez de précautions avec les enfants, les personnes âgées, enceintes ou fragiles.','Raw meat can carry bacteria (salmonella…), for the animal and the household: wash your hands, clean the bowl and worktop, keep meat cold, and take extra care around children, elderly, pregnant or vulnerable people.')}</div>`;
  h += `<p class="source">${L('L’appli repère les dangers et l’équilibre par grandes familles. Elle ne peut pas dire si une ration est complète en vitamines et minéraux : pour cela, un vétérinaire nutritionniste reste la référence.','The app spots dangers and the balance by food group. It cannot tell whether a ration is complete in vitamins and minerals: for that, a veterinary nutritionist remains the reference.')}</p>`;
  lastPetProduct = {t: L('Gamelle du ','Bowl of ') + new Date().toLocaleDateString(lg() === 'en' ? 'en-GB' : 'fr-FR'), txt: String(text), code: ''};
  if (pet) h += `<button class="btn alt" data-gam="note" data-pid="${pet.id}">${L('Noter ce repas dans le carnet de ','Log this meal for ')}${esc(pet.nom)}</button>`;
  h += petReactButtons() + `<button class="btn alt" data-gam="open">${L('Analyser une autre gamelle','Analyse another bowl')}</button>`;
  sheet(h); track('animaux-gamelle');
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-gam]'); if (!b) return;
  if (b.dataset.gam === 'open') return gamelleForm();
  if (b.dataset.gam === 'go'){
    const txt = ($('#gam-text') || {}).value || ''; if (!txt.trim()) return $('#gam-text').focus();
    const r = document.querySelector('[name=gam-pet]:checked');
    return gamelleResult(txt, r ? r.value : '');
  }
  if (b.dataset.gam === 'note' && lastPetProduct){
    const a = pets(), p = a.find(x => x.id === b.dataset.pid); if (!p) return;
    (p.repas = p.repas || []).push({d: new Date().toISOString(), txt: lastPetProduct.txt.slice(0, 1500)}); p.repas = p.repas.slice(-120);
    savePets(a); b.disabled = true; b.textContent = L('Repas noté pour ','Meal logged for ') + p.nom;
  }
});

window.MODE = {gamelleBtn, petTools, petList, modeTools, lookup, analyseText, renderLexique: renderModeLexique, fibreOfDay, parseLabel, shares};
}
