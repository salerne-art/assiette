{
/* ---------- Outils ---------- */
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm = s => ' ' + String(s || '').toLowerCase().replace(/œ/g,'oe').replace(/æ/g,'ae')
  .normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]+/g,' ').trim() + ' ';
const reEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const store = {
  get(k, d){ try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch(e){ return d; } },
  set(k, v){ try { localStorage.setItem(k, JSON.stringify(v)); } catch(e){} }
};
const loadScript = url => new Promise((ok, ko) => {
  const s = document.createElement('script'); s.src = url; s.onload = ok; s.onerror = () => ko(new Error('script')); document.head.appendChild(s);
});

const HIST_WORDS = ["Plutôt doux","Avec modération","Avec prudence","Plutôt à éviter aujourd'hui"].map(x => T(x));
const QUAL_WORDS = ["Produit simple","Un peu transformé","Très transformé","Ultra-transformé, chargé en additifs"].map(x => T(x));
const NUT_WORDS  = ["Convient","Avec modération","Peu adapté","Pas adapté"].map(x => T(x));
const TAGS = {H:"Contient de l'histamine", L:"Libérateur d'histamine", D:"Bloqueur de DAO", A:"Autres amines", F:"Fermenté", P:"Fraîcheur décisive", C:"Maturé, affiné"};
Object.keys(TAGS).forEach(k => TAGS[k] = T(TAGS[k]));
const SOURCE = T('SOURCE', {d: SIGHI_EDITION});
window.VIGIL = () => LANG === 'en'
  ? '<div class="vigil"><b>Good to know:</b> the app reads compositions automatically, from open databases. Mistakes are possible, and some will only show up with time and use. Always reread the label, with the magnifier if needed, before trusting a product. With an allergy, this is essential. The app replaces neither your vigilance nor your common sense.</div>'
  : '<div class="vigil"><b>À savoir :</b> l’appli lit les compositions automatiquement, à partir de bases ouvertes. Des erreurs sont possibles, et certaines n’apparaîtront qu’avec le temps et l’usage. Relisez toujours l’étiquette, avec la loupe si besoin, avant de faire confiance à un produit. En cas d’allergie, c’est indispensable. L’appli ne remplace ni votre vigilance, ni votre bon sens.</div>';

/* ---------- Moteur d'analyse ---------- */
const KW = [];
FOODS.forEach(f => f.k.forEach(k => KW.push({k: norm(k).trim(), f})));
KW.sort((a, b) => b.k.length - a.k.length);
KW.forEach(x => x.re = new RegExp('(^|\\s)' + reEsc(x.k) + 's?(?=\\s|$)', 'g'));

const DKW = [];
DISHES.forEach(d => d.k.forEach(k => DKW.push({k: norm(k).trim(), d})));
DKW.sort((a, b) => b.k.length - a.k.length);
DKW.forEach(x => x.re = new RegExp('(^|\\s)' + reEsc(x.k) + 's?(?=\\s|$)'));

function findFoods(text){
  let t = norm(text).replace(/ jaune orange /g,' ');
  const found = new Map();
  for (const x of KW){
    if (x.re.test(t)){ found.set(x.f.n, x.f); t = t.replace(x.re, ' '); }
    x.re.lastIndex = 0;
  }
  return [...found.values()];
}

function classifyAdditive(num){
  const a = ADDITIVES.find(a => num >= a.r[0] && num <= a.r[1]);
  return a ? {num, ...a} : {num, n:T("Additif"), c:"autre", why:T("Additif non naturel : à limiter.")};
}
function additivesFromText(text){
  const t = norm(text), nums = new Set();
  for (const m of t.matchAll(/\se\s?(\d{3,4})[a-z]?(?=\s)/g)) nums.add(+m[1]);
  ADDITIVE_WORDS.forEach(([w, n]) => { if (t.includes(' ' + w)) nums.add(n); });
  return [...nums];
}
function additivesFromTags(tags){
  return [...new Set((tags || []).map(t => +((t.match(/e(\d{3,4})/) || [])[1])).filter(Boolean))];
}

function prepFlags(text, cats){
  const t = norm(text), out = [];
  if ((cats || []).includes('en:canned-foods') || /\s(en conserve|conserves?|appertisee?s?|en boite|canned|tinned|in brine)\s/.test(t)) out.push({n:T("Conserve"), l:3, why:T("Les conserves sont à éviter : l'histamine s'y accumule.")});
  if (/\s(fume(e|s|es)?|smoked)\s/.test(t)) out.push({n:T("Fumé"), l:3, why:T("Le fumage favorise l'histamine.")});
  if (/\s(affinee?s?|maturee?s?|aged|matured|cured)\s/.test(t)) out.push({n:T("Affiné ou maturé"), l:2, why:T("La maturation crée de l'histamine.")});
  if (/\s(marinee?s?|marinated|pickled)\s/.test(t)) out.push({n:T("Mariné"), l:2, why:T("Marinade souvent vinaigrée ou fermentée.")});
  if (/\s(fermentee?s?|ferments?|cultures lactiques|fermented|live cultures)\s/.test(t)) out.push({n:T("Fermenté"), l:1, why:T("La fermentation produit de l'histamine.")});
  return out;
}

/* Construit une évaluation à partir d'éléments bruts */
function evaluate(args){
  const {code = '', title, subtitle = '', img = '', text = '', cats = [], addNums = [], nova = null, bio = null, nutr = null, source, questions = [], rawFood = null} = args;
  const foods = rawFood ? [rawFood] : findFoods(text);
  const prep = prepFlags(title + ' ' + text + ' ' + cats.join(' ').replace(/[a-z]{2}:/g,' ').replace(/-/g,' '), cats);
  const adds = addNums.map(classifyAdditive);
  const t = norm(text);
  const proc = PROCESS_WORDS.filter(w => t.includes(' ' + norm(w).trim() + ' ')).length;
  const contrib = foods.map(f => ({l: f.l, u: !!f.u, food: f.id}))
    .concat(prep.map(p => ({l: p.l})), adds.filter(a => a.c === 'hist').map(a => ({l: a.w})));
  const hl = contrib.reduce((m, x) => Math.max(m, x.l), 0);
  const other = adds.filter(a => a.c !== 'neutre').length;
  let q = null;
  if (source === 'aliment') q = 0;
  else if (source !== 'plat'){
    q = 0;
    if (nova === 3 || other >= 1 || proc >= 1) q = 1;
    if (nova === 4 || other >= 3 || proc >= 3) q = 2;
    if ((nova === 4 && other >= 5) || other >= 7) q = 3;
  }
  const qs = [...questions];
  if (foods.some(f => f.t.includes('P'))) qs.push(T("Le poisson ou la viande sont-ils vraiment frais du jour ?"));
  return {args, cats, title, subtitle, img, text, foods, prep, adds, other, proc, hl, contrib, code, nova, bio, q, nutr, source, questions: [...new Set(qs)],
          empty: !foods.length && !adds.length && !prep.length && nova == null};
}

/* Histamine pour une personne : on retire ce qu'elle dit bien tolérer */
function histFor(ev, person){
  const ok = (person && person.ok) || [];
  const c = ev.contrib.filter(x => !(x.food && ok.includes(x.food)));
  const hl = c.reduce((m, x) => Math.max(m, x.l), 0);
  const unsure = hl > 0 && c.filter(x => x.l === hl).every(x => x.u);
  return {hl, unsure};
}
/* Couleur d'un profil : 0 vert, 1 jaune, 2 orange, 3 rouge, null inconnu */
function allergyText(ev){ return [ev.title, ev.text || '', (ev.foods || []).map(f => f.n).join(' ')].join(' '); }
function profileColor(ev, p, person){
  if (PROFILES[p].kind === 'diet'){
    if (ev.empty || !String(ev.text || '').trim()) return null;
    return dietCheck(p, [ev.title, ev.text || ''].join(' ')).length ? 3 : 0;
  }
  if (PROFILES[p].kind === 'additif'){
    if (!person || !person.addf || ev.empty) return null;
    return additifCheck(person, addNumsOf(ev)).length ? 3 : 0;
  }
  if (PROFILES[p].kind === 'enfant'){
    if (!person || kidMonths(person) == null || ev.empty) return null;
    return kidRules(person, allergyText(ev)).length ? 3 : 0;
  }
  if (PROFILES[p].kind === 'restr'){
    if (!person || !((person.restr || {})[p] || []).length || ev.empty) return null;
    return restrCheck(person, p, allergyText(ev)).length ? (p === 'enceinte' || p === 'traitement' ? 3 : 2) : 0;
  }
  if (PROFILES[p].kind === 'allergie'){
    if (!window.EXT || !person || !(person.allergies || []).length || ev.empty) return null;
    return EXT.allergyCheck(person.allergies, allergyText(ev)).direct.length ? 3 : 0;
  }
  if (PROFILES[p].kind === 'hist'){
    const {hl, unsure} = histFor(ev, person);
    let c = p === 'saisonnier' ? [0,0,1,2][hl] : p === 'intolerance' ? hl : [0,2,3,3][hl];
    if (p === 'mastocytose'){
      if (ev.other >= 1 || ev.nova === 4 || ev.proc >= 1) c = Math.max(c, 1);
      if (ev.other >= 3 || (ev.nova === 4 && ev.other >= 1)) c = Math.max(c, 2);
    }
    if (unsure && c > 0) c -= 1;
    return c;
  }
  return nutColor(ev, p);
}
function nutColor(ev, p){
  const n = ev.nutr;
  const step = (v, a) => v == null ? null : v <= a[0] ? 0 : v <= a[1] ? 1 : v <= a[2] ? 2 : 3;
  if (p === 'anti') return antiScore(ev).c;
  if (p === 'ceto'){
    if (n && n.carbs != null) return step(n.carbs, [5,10,20]);
    return ev.foods && ev.foods.length ? [0,2,3][carbClass(ev)] : null;
  }
  if (!n) return null;
  return null;
}
function personVerdict(ev, person){
  const lines = person.profiles.filter(p => !['info','sens','fer','cycle'].includes(PROFILES[p].kind)).map(p => ({p, c: profileColor(ev, p, person)}));
  if (ev.q != null) lines.push({p:'qualite', c: ev.q});
  const known = lines.filter(l => l.c != null);
  const worst = known.length ? Math.max(...known.map(l => l.c)) : null;
  return {lines, worst};
}

/* ---------- Données de la tablée ---------- */
let people = store.get('tablee', null);
if (people) people.forEach(p => { p.profiles = (p.profiles || []).filter(x => PROFILES[x]); p.ok = p.ok || []; });
const savePeople = () => store.set('tablee', people);
const me = () => people[0];
/* Personnes prises en compte dans les scans : moi, et les invités cochés « présents » (p.off = en pause). */
/* Les coches sont propres à chaque univers (Assiette, Corps, Maison, Mode, Animaux) : p.offU = {a: true, c: false…}. */
const uCour = () => document.documentElement.dataset.u || store.get('univers', 'a') || 'a';
const UNOM = u => ({a: ['Assiette','Plate'], c: ['Corps','Body'], m: ['Maison','Home'], v: ['Mode','Fashion'], n: ['Animaux','Pets']}[u] || ['Assiette','Plate'])[LANG === 'en' ? 1 : 0];
const estOff = p => p.offU && uCour() in p.offU ? !!p.offU[uCour()] : !!p.off;
const actifs = () => { const a = (people || []).filter(p => !estOff(p)); return a.length ? a : (people || []).slice(0, 1); };
document.addEventListener('univers', () => { try { renderPeople(); renderProfileBar(); } catch(e){} });
/* Personne principale d'un résultat : moi, ou, si je me suis décoché (courses pour un proche), le premier invité coché. */
const cible = () => actifs()[0] || me();


/* ---------- TSA : aliments sûrs et textures, sans jugement ---------- */
const XL = (f, e) => LANG === 'en' ? e : f;
const TEXTURES = {
  croquant: [XL('Croquant','Crunchy'), ['chips','biscuit','cracker','crackers','cereales','muesli','croquant','pomme','carotte crue','noix','amande','noisette','grille','pain grille','biscotte','gaufrette']],
  moelleux: [XL('Moelleux','Soft'), ['pain de mie','brioche','gateau','madeleine','cake','moelleux','crepe','pancake','pain']],
  lisse: [XL('Lisse, crémeux','Smooth, creamy'), ['yaourt','puree','compote','creme','veloute','fromage blanc','petit suisse','mousse','soupe mixee','houmous']],
  fondant: [XL('Fondant','Melting'), ['chocolat','fromage fondu','beurre','glace','fondant']],
  juteux: [XL('Juteux','Juicy'), ['orange','raisin','tomate','pasteque','melon','fraise','peche','poire']],
  filandreux: [XL('Filandreux','Stringy'), ['celeri branche','poireau','ananas','effiloche','haricot vert','asperge','mangue']],
  grains: [XL('Petits grains','Grainy'), ['semoule','couscous','quinoa','riz','lentille','taboule','graines','grumeleux']],
  melange: [XL('Mélangé, en sauce','Mixed, in sauce'), ['sauce','gratin','lasagne','ragout','curry','bolognaise','soupe','hachis','ratatouille','blanquette','salade composee']],
  gluant: [XL('Gluant, visqueux','Slimy'), ['gombo','huitre','champignon','aubergine cuite','oeuf mollet','oeuf a la coque']]
};
function texturesOf(ev){
  const t = norm(ev.title + ' ' + (ev.text || ''));
  const out = Object.keys(TEXTURES).filter(k => TEXTURES[k][1].some(w => t.includes(' ' + norm(w).trim() + ' ')));
  if (ev.source === 'plat' && !out.includes('melange')) out.push('melange');
  return out;
}
const hasTsa = p => (p.profiles || []).includes('tsa');
function sensFor(ev, p){
  const s = p.tsa || {safe: [], like: [], dislike: []};
  const t = norm(ev.title + ' ' + (ev.text || ''));
  const safe = (s.safe || []).filter(x => x && t.includes(' ' + norm(x).trim() + ' '));
  const tex = texturesOf(ev);
  return {safe, liked: tex.filter(x => (s.like || []).includes(x)), refused: tex.filter(x => (s.dislike || []).includes(x)), tex};
}
function sensBlock(ev){
  const who = actifs().filter(hasTsa); if (!who.length || ev.empty) return '';
  const lines = who.map(p => {
    const r = sensFor(ev, p), bits = [];
    if (r.safe.length) bits.push(XL('aliment sûr ✓ (','safe food ✓ (') + r.safe.join(', ') + ')');
    if (r.liked.length) bits.push(XL('texture aimée : ','liked texture: ') + r.liked.map(k => TEXTURES[k][0].toLowerCase()).join(', '));
    if (r.refused.length) bits.push(XL('texture souvent refusée : ','often refused texture: ') + r.refused.map(k => TEXTURES[k][0].toLowerCase()).join(', '));
    if (!bits.length) bits.push(r.tex.length ? XL('texture probable : ','likely texture: ') + r.tex.map(k => TEXTURES[k][0].toLowerCase()).join(', ') : XL('rien de repéré','nothing spotted'));
    return `<li><b>${esc(p.name)}</b><span class="muted" style="width:100%;font-size:14px">${esc(bits.join(' · '))}</span></li>`;
  });
  return `<h3>${XL('Côté sensoriel','Sensory side')}</h3><ul class="table-list">${lines.join('')}</ul><p class="muted" style="font-size:13px">${XL('Textures probables, devinées d’après le nom et les ingrédients. Sans jugement : chacun son rythme.','Likely textures, guessed from the name and ingredients. No judgement: everyone at their own pace.')}</p>`;
}
function sensEditor(id){
  const p = people.find(x => x.id === id); if (!p) return;
  const s = p.tsa = p.tsa || {safe: [], like: [], dislike: []};
  const state = k => s.like.includes(k) ? 'like' : s.dislike.includes(k) ? 'dislike' : '';
  $('#result-body').innerHTML = `<h2>${XL('Sensoriel : ','Sensory: ')}${esc(p.name)}</h2>
    <p class="lead">${XL('Notez ses aliments sûrs et ses textures. L’appli les repérera dans chaque scan et dans le panier.','Note their safe foods and textures. The app will spot them in every scan and in the basket.')}</p>
    <h3>${XL('Aliments sûrs','Safe foods')}</h3><textarea id="tsa-safe" placeholder="${XL('Ex. : pâtes, jambon, pain de mie, compote de pomme','E.g. pasta, ham, sliced bread, apple sauce')}">${esc(s.safe.join(', '))}</textarea>
    <h3>${XL('Textures','Textures')}</h3><p class="muted" style="font-size:14px">${XL('Touchez une texture : une fois = aimée, deux fois = refusée, trois fois = neutre.','Tap a texture: once = liked, twice = refused, three times = neutral.')}</p>
    <div id="tsa-tex">${Object.keys(TEXTURES).map(k => `<button class="chip tex ${state(k)}" data-tex="${k}">${esc(TEXTURES[k][0])}</button>`).join('')}</div>
    <button class="btn" id="tsa-save" data-pid="${esc(id)}">${XL('Enregistrer','Save')}</button>`;
  $('#result').hidden = false; document.body.classList.add('sheet-open');
}
document.addEventListener('click', e => {
  const t = e.target.closest('[data-tex]');
  if (t){ t.classList.toggle('like', !t.classList.contains('like') && !t.classList.contains('dislike')) || (t.classList.contains('dislike') ? t.classList.remove('dislike') : (t.classList.remove('like'), t.classList.add('dislike'))); return; }
  const b = e.target.closest('#tsa-save, [data-sens]'); if (!b) return;
  if (b.dataset.sens) return sensEditor(b.dataset.sens);
  const p = people.find(x => x.id === b.dataset.pid); if (!p) return;
  p.tsa = {safe: $('#tsa-safe').value.split(/,|\n/).map(x => x.trim()).filter(Boolean),
    like: [...document.querySelectorAll('#tsa-tex .like')].map(x => x.dataset.tex),
    dislike: [...document.querySelectorAll('#tsa-tex .dislike')].map(x => x.dataset.tex)};
  savePeople(); $('#result').hidden = true; document.body.classList.remove('sheet-open'); renderPeople();
});


/* ---------- Mes allergies : liste à choisir, à écrire ou à dicter ---------- */
const AL_ = (f, e) => LANG === 'en' ? e : f;
function askAllergies(p){ if (p && (p.profiles || []).includes('allergies') && !(p.allergies || []).length) allergyEditor(p.id); }
function allergyEditor(id){
  const p = people.find(x => x.id === id); if (!p || !window.EXT) return;
  const list = p.allergies = p.allergies || [];
  const on = v => list.some(x => x.t === 'id' && x.v === v);
  const free = list.filter(x => x.t !== 'id').map(x => x.v);
  const groups = Object.keys(EXT.AG).map(g => `<h3>${esc(EXT.AG[g])}</h3><div class="algchips">` + EXT.AL.filter(a => a.g === g).map(a => `<button class="chip alg${on(a.id) ? ' on' : ''}" data-al="${a.id}" aria-pressed="${on(a.id)}">${esc(a.n)}</button>`).join('') + `</div>`).join('');
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  $('#result-body').innerHTML = `<h2>${AL_('Mes allergies','My allergies')}${people.length > 1 ? ' · ' + esc(p.name) : ''}</h2>
    <p class="lead">${AL_('Les allergies connues, confirmées par un médecin. Touchez celles qui vous concernent, ou écrivez-les. Elles seront cherchées dans les aliments, les plats, les soins, le maquillage et les produits de la maison.','Known allergies, confirmed by a doctor. Tap the ones that apply, or write them. They will be searched for in food, dishes, skincare, make-up and household products.')}</p>
    ${groups}
    <h3>${AL_('Une autre allergie ? Écrivez-la','Another allergy? Write it')}</h3>
    <div style="display:flex;gap:8px;align-items:flex-start"><textarea id="al-free" style="flex:1" placeholder="${AL_('Ex. : fraise, pignon de pin, cannelle (séparées par des virgules)','E.g. strawberry, pine nut, cinnamon (separated by commas)')}">${esc(free.join(', '))}</textarea>${SR ? `<button class="chip" id="al-mic" aria-label="${AL_('Dicter','Dictate')}">🎤</button>` : ''}</div>
    <div id="al-info"></div>
    <button class="btn" id="al-save" data-pid="${esc(id)}">${AL_('Enregistrer','Save')}</button>
    <p class="source">${AL_('Ces informations restent uniquement sur ce téléphone. L’appli aide à repérer, elle ne remplace ni l’étiquette ni l’avis de votre allergologue.','This stays on this phone only. The app helps you spot, it replaces neither the label nor your allergist’s advice.')}</p>`;
  $('#result').hidden = false; document.body.classList.add('sheet-open'); $('#result').scrollTop = 0;
}
document.addEventListener('click', e => {
  const c = e.target.closest('[data-al]');
  if (c){ const now = !c.classList.contains('on'); c.classList.toggle('on', now); c.setAttribute('aria-pressed', now);
    const a = EXT.alById[c.dataset.al], info = $('#al-info');
    if (now && info && (a.note || a.cr)) info.innerHTML = `<div class="soft"><b>${esc(a.n)}</b> · ${esc(a.note || '')}${a.cr ? ' ' + AL_('Réactions croisées possibles, signalées en orange : ','Possible cross-reactions, flagged in orange: ') + esc(a.cr.map(x => x.n).join(' ; ')) + '.' : ''}</div>`;
    return; }
  if (e.target.closest('#al-mic')){
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition, r = new SR(), b = $('#al-mic'), t = $('#al-free');
    r.lang = LANG === 'en' ? 'en-GB' : 'fr-FR'; b.classList.add('on');
    r.onresult = ev => { t.value = (t.value.trim() ? t.value.trim() + ', ' : '') + ev.results[0][0].transcript; };
    r.onend = () => b.classList.remove('on'); try { r.start(); } catch(err){ b.classList.remove('on'); }
    return; }
  const b = e.target.closest('[data-allerg], #al-save'); if (!b) return;
  if (b.dataset.allerg) return allergyEditor(b.dataset.allerg);
  const p = people.find(x => x.id === b.dataset.pid); if (!p) return;
  p.allergies = [...document.querySelectorAll('[data-al].on')].map(x => ({t: 'id', v: x.dataset.al}))
    .concat($('#al-free').value.split(/,|\n| et | and /).map(x => x.trim()).filter(Boolean).map(v => ({t: 'mot', v})));
  if (!p.profiles.includes('allergies')) p.profiles.push('allergies');
  savePeople(); $('#result').hidden = true; document.body.classList.remove('sheet-open'); renderPeople(); renderProfileBar(); track('allergies-enregistrees'); askRestr(p);
});

/* ---------- Enceinte, préménopause : ce que le médecin a indiqué, repéré dans les produits ----------
   L'appli ne prescrit rien : la personne coche ou écrit ses propres consignes médicales. */
const RQ = (f, e) => LANG === 'en' ? e : f;
const RESTR = {
  enceinte: [
    ['laitcru', RQ('Lait cru, fromages au lait cru','Raw milk, raw-milk cheese'), ['lait cru','au lait cru','non pasteurise','unpasteurised','unpasteurized','raw milk']],
    ['croute', RQ('Fromages à croûte fleurie ou lavée','Soft-rind cheese'), ['camembert','brie','coulommiers','carre de l est','munster','maroilles','livarot','pont l eveque','mont d or','vacherin','epoisses']],
    ['rape', RQ('Fromage râpé','Grated cheese'), ['fromage rape','emmental rape','grated cheese']],
    ['charcut', RQ('Rillettes, pâtés, foie gras, produits en gelée','Rillettes, pâtés, foie gras, jellied meats'), ['rillettes','pate de campagne','pate en croute','pate de foie','terrine','foie gras','en gelee','mousse de foie']],
    ['charcru', RQ('Charcuterie crue (saucisson, jambon cru…)','Raw cured meat (salami, cured ham…)'), ['saucisson','jambon cru','jambon de bayonne','jambon de parme','serrano','chorizo','coppa','bresaola','viande des grisons','salami','prosciutto']],
    ['viandecrue', RQ('Viande crue ou peu cuite','Raw or rare meat'), ['tartare','carpaccio','steak tartare','rare','saignant']],
    ['fume', RQ('Poisson fumé, tarama','Smoked fish, taramasalata'), ['saumon fume','truite fumee','poisson fume','hareng fume','tarama','smoked salmon','smoked fish']],
    ['crus', RQ('Poisson et coquillages crus','Raw fish and shellfish'), ['sushi','sashimi','maki','huitre','huitres','ceviche','tartare de saumon','tartare de thon','poke','oyster']],
    ['germees', RQ('Graines germées','Sprouted seeds'), ['graines germees','germes de soja','pousses d alfalfa','alfalfa','sprouts']],
    ['oeufcru', RQ('Œuf cru ou peu cuit','Raw or soft egg'), ['oeuf cru','mayonnaise maison','tiramisu','mousse au chocolat','oeuf coque','raw egg']],
    ['alcool', RQ('Alcool','Alcohol'), ['alcool','vin','biere','rhum','cognac','champagne','vodka','whisky','liqueur','cidre','alcohol','wine','beer']],
    ['cafeine', RQ('Caféine','Caffeine'), ['cafe','cafeine','the noir','the vert','cola','boisson energisante','guarana','coffee','caffeine','energy drink']],
    ['reglisse', RQ('Réglisse','Liquorice'), ['reglisse','glycyrrhiza','liquorice','licorice']],
    ['foie', RQ('Foie','Liver'), ['foie de veau','foie de volaille','foie de boeuf','foies de volaille','liver']],
    ['predateur', RQ('Poissons prédateurs (espadon, requin…)','Predatory fish (swordfish, shark…)'), ['espadon','requin','marlin','lamproie','siki','swordfish','shark']],
    ['soja', RQ('Soja','Soy'), ['soja','tofu','tempeh','soy']],
    ['he', RQ('Huiles essentielles (soins)','Essential oils (skincare)'), ['huile essentielle','huiles essentielles','essential oil','leaf oil','flower oil','peel oil']],
    ['retino', RQ('Rétinoïdes (soins)','Retinoids (skincare)'), ['retinol','retinal','retinyl palmitate','retinyl acetate','retinaldehyde','hydroxypinacolone retinoate']]
  ],
  traitement: [
    ['pamplemousse', RQ('Pamplemousse, pomelo','Grapefruit, pomelo'), ['pamplemousse','pomelo','grapefruit','jus de pamplemousse']],
    ['bigarade', RQ('Orange amère (bigarade)','Bitter orange (Seville)'), ['orange amere','bigarade','bitter orange','seville orange']],
    ['reglisse', RQ('Réglisse','Liquorice'), ['reglisse','glycyrrhiza','glycyrrhizine','liquorice','licorice']],
    ['alcool', RQ('Alcool','Alcohol'), ['alcool','vin','biere','rhum','cognac','champagne','vodka','whisky','liqueur','cidre','alcohol','wine','beer']],
    ['millepertuis', RQ('Millepertuis','St John’s wort'), ['millepertuis','hypericum','st john s wort']]
  ],
  complements: [
    ['cafeine', RQ('Caféine, guarana','Caffeine, guarana'), ['cafeine','caffeine','guarana','extrait de cafe vert','mate','kola','cola']],
    ['vitd', RQ('Vitamine D','Vitamin D'), ['vitamine d','vitamine d3','cholecalciferol','vitamin d','vitamin d3']],
    ['vita', RQ('Vitamine A','Vitamin A'), ['vitamine a','retinol','acetate de retinyle','palmitate de retinyle','vitamin a']],
    ['fer', RQ('Fer','Iron'), ['fer','fumarate ferreux','sulfate ferreux','gluconate ferreux','bisglycinate de fer','iron']],
    ['magnesium', RQ('Magnésium','Magnesium'), ['magnesium']],
    ['zinc', RQ('Zinc','Zinc'), ['zinc']],
    ['vitc', RQ('Vitamine C','Vitamin C'), ['vitamine c','vitamin c']],
    ['b6', RQ('Vitamine B6','Vitamin B6'), ['vitamine b6','pyridoxine','vitamin b6']],
    ['iode', RQ('Iode','Iodine'), ['iode','iodure de potassium','iodate de potassium','iodine']],
    ['calcium', RQ('Calcium','Calcium'), ['carbonate de calcium','citrate de calcium','enrichi en calcium','calcium carbonate']],
    ['omega3', RQ('Oméga-3, huile de poisson','Omega-3, fish oil'), ['omega 3','huile de poisson','epa','dha','fish oil']],
    ['collagene', RQ('Collagène','Collagen'), ['collagene','peptides de collagene','collagen']],
    ['proteines', RQ('Protéines en poudre','Protein powder'), ['proteine de lactoserum','proteines de lactoserum','whey','isolat de proteine','proteine de pois','caseine micellaire']],
    ['creatine', RQ('Créatine','Creatine'), ['creatine']],
    ['melatonine', RQ('Mélatonine','Melatonin'), ['melatonine','melatonin']],
    ['rizrouge', RQ('Levure de riz rouge','Red yeast rice'), ['levure de riz rouge','monacoline','red yeast rice']],
    ['curcuma', RQ('Curcuma, curcumine','Turmeric, curcumin'), ['curcumine','extrait de curcuma','curcumin']]
  ],
  premeno: [
    ['alcool', RQ('Alcool','Alcohol'), ['alcool','vin','biere','rhum','cognac','champagne','vodka','whisky','liqueur','cidre','alcohol','wine','beer']],
    ['cafeine', RQ('Caféine','Caffeine'), ['cafe','cafeine','the noir','the vert','cola','boisson energisante','guarana','coffee','caffeine','energy drink']],
    ['epice', RQ('Plats épicés','Spicy food'), ['piment','harissa','cayenne','chili','curry fort','tabasco','sriracha','spicy']],
    ['sucre', RQ('Sucres ajoutés','Added sugar'), ['sucre','sirop de glucose','glucose fructose','dextrose','sirop','sugar','syrup']],
    ['sel', RQ('Sel en quantité','Lots of salt'), ['sel','sodium','salt']]
  ]
};
Object.values(RESTR).forEach(l => l.forEach(r => { r[3] = r[2].map(k => ' ' + norm(k).trim() + ' '); }));
const hasRestr = p => (p.profiles || []).filter(k => RESTR[k] && ((p.restr || {})[k] || []).length);
function restrCheck(p, k, text){
  const t = ' ' + norm(text).trim() + ' ', out = [];
  ((p.restr || {})[k] || []).forEach(x => {
    if (x.t === 'id'){ const r = RESTR[k].find(r => r[0] === x.v); if (r){ const m = r[2].filter((w, i) => t.includes(r[3][i])); if (m.length) out.push(r[1]); } }
    else { const w = ' ' + norm(x.v).trim() + ' '; if (w.trim() && (t.includes(w) || t.includes(w.replace(/ $/, 's ')))) out.push(x.v); }
  });
  return out;
}
const RWHO = {enceinte: RQ('Grossesse','Pregnancy'), premeno: RQ('Préménopause','Perimenopause'), traitement: RQ('Traitement en cours','Ongoing treatment'), complements: RQ('Cumul avec mes compléments','Build-up with my supplements')};
function restrBox(text){
  const rows = [];
  actifs().forEach(p => hasRestr(p).forEach(k => { const h = restrCheck(p, k, text); if (h.length) rows.push({p, k, h}); }));
  return rows.map(({p, k, h}) => k === 'complements' ? `<div class="algcross"><b>${esc(RWHO[k])}${actifs().length > 1 ? ' · ' + esc(p.name) : ''}</b>${RQ('Ce produit contient aussi : ','This product also contains: ')}${esc(h.join(' ; '))}${RQ(', que vous prenez déjà en complément.',', which you already take as a supplement.')}<small>${RQ('Additionner les sources peut dépasser les apports conseillés. En cas de doute, demandez à votre pharmacien.','Adding sources together can exceed recommended intakes. If in doubt, ask your pharmacist.')}</small></div>` : `<div class="${k === 'enceinte' || k === 'traitement' ? 'algbox' : 'algcross'}"><b>${esc(RWHO[k])}${actifs().length > 1 ? ' · ' + esc(p.name) : ''}</b>${RQ('Contient ce que vous avez noté : ','Contains what you noted: ')}${esc(h.join(' ; '))}<small>${RQ('D’après vos propres consignes. En cas de doute, demandez à votre médecin ou à votre sage-femme.','Based on your own instructions. If in doubt, ask your doctor or midwife.')}</small></div>`).join('');
}
window.restrBox = restrBox;
window.restrHits = text => actifs().flatMap(p => hasRestr(p).filter(k => k === 'enceinte' || k === 'traitement').flatMap(k => restrCheck(p, k, text)));
function restrEditor(id, k){
  const p = people.find(x => x.id === id); if (!p || !RESTR[k]) return;
  p.restr = p.restr || {}; const list = p.restr[k] = p.restr[k] || [];
  const on = v => list.some(x => x.t === 'id' && x.v === v), free = list.filter(x => x.t !== 'id').map(x => x.v);
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  $('#result-body').innerHTML = `<h2>${esc(PROFILES[k].n)}${people.length > 1 ? ' · ' + esc(p.name) : ''}</h2>
    <p class="lead">${k === 'complements' ? RQ('Cochez ou écrivez les compléments que vous prenez. Quand un aliment, une boisson ou une poudre en contient déjà, l’appli vous signale le cumul. Elle ne juge pas vos compléments et n’en conseille aucun : votre pharmacien reste la bonne personne pour vérifier un mélange.','Tick or write the supplements you take. When a food, drink or powder already contains them, the app flags the build-up. It does not judge your supplements or recommend any: your pharmacist is the right person to check a combination.') : k === 'traitement' ? RQ('Cochez ou écrivez les aliments que votre médecin ou votre pharmacien vous a demandé d’éviter avec votre traitement. L’appli ne fait aucun lien entre un médicament et un aliment : elle repère seulement ce que vous notez, dans les aliments, les plats et les recettes.','Tick or write the foods your doctor or pharmacist told you to avoid with your treatment. The app never links a medicine to a food: it only spots what you note, in food, dishes and recipes.') : k === 'enceinte' ? RQ('Cochez ou écrivez ce que votre médecin ou votre sage-femme vous a indiqué d’éviter. L’appli ne décide rien : elle le repère pour vous dans les aliments, les plats et les soins.','Tick or write what your doctor or midwife told you to avoid. The app decides nothing: it spots it for you in food, dishes and skincare.') : RQ('Cochez ou écrivez ce que votre médecin vous a conseillé de limiter, ou ce que vous avez observé vous-même. L’appli ne décide rien : elle le repère pour vous.','Tick or write what your doctor advised you to limit, or what you noticed yourself. The app decides nothing: it spots it for you.')}</p>
    ${k === 'premeno' ? `<div class="soft"><b>${RQ('Ce qui soutient cette période','What supports this stage')}</b><p style="margin:4px 0 0">${RQ('D’après sante.fr : assez de calcium et de vitamine D pour les os (laitages, sardines, maquereau, œufs, eaux minérales riches en calcium), assez de protéines pour les muscles (œufs, poissons, légumineuses), des légumes, des fruits, des céréales complètes ; moins d’ultra-transformé, d’alcool, et pas de caféine le soir. L’appli vous signale ces apports dans vos scans.','According to French public health guidance: enough calcium and vitamin D for the bones (dairy, sardines, mackerel, eggs, calcium-rich mineral water), enough protein for the muscles (eggs, fish, pulses), vegetables, fruit, wholegrains; less ultra-processed food and alcohol, and no caffeine in the evening. The app shows these in your scans.')}</p></div><h3>${RQ('À repérer pour vous','To spot for you')}</h3>` : ''}
    <div class="algchips">${RESTR[k].map(r => `<button class="chip alg${on(r[0]) ? ' on' : ''}" data-rs="${r[0]}" aria-pressed="${on(r[0])}">${esc(r[1])}</button>`).join('')}</div>
    <h3>${RQ('Autre chose ? Écrivez-le','Anything else? Write it')}</h3>
    <div style="display:flex;gap:8px;align-items:flex-start"><textarea id="rs-free" style="flex:1" placeholder="${RQ('Séparez par des virgules','Separate with commas')}">${esc(free.join(', '))}</textarea>${SR ? `<button class="chip" id="rs-mic" aria-label="${RQ('Dicter','Dictate')}">🎤</button>` : ''}</div>
    <button class="btn" id="rs-save" data-pid="${esc(id)}" data-k="${k}">${RQ('Enregistrer','Save')}</button>
    <p class="source">${RQ('Ces informations restent uniquement sur ce téléphone.','This stays on this phone only.')}</p>`;
  $('#result').hidden = false; document.body.classList.add('sheet-open'); $('#result').scrollTop = 0;
}
function askRestr(p){ (p.profiles || []).filter(k => RESTR[k] && !((p.restr || {})[k] || []).length).slice(0, 1).forEach(k => restrEditor(p.id, k)); }
document.addEventListener('click', e => {
  const c = e.target.closest('[data-rs]');
  if (c){ const now = !c.classList.contains('on'); c.classList.toggle('on', now); c.setAttribute('aria-pressed', now); return; }
  if (e.target.closest('#rs-mic')){
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition, r = new SR(), b = $('#rs-mic'), t = $('#rs-free');
    r.lang = LANG === 'en' ? 'en-GB' : 'fr-FR'; b.classList.add('on');
    r.onresult = ev => { t.value = (t.value.trim() ? t.value.trim() + ', ' : '') + ev.results[0][0].transcript; };
    r.onend = () => b.classList.remove('on'); try { r.start(); } catch(err){ b.classList.remove('on'); }
    return; }
  const b = e.target.closest('[data-restr], #rs-save'); if (!b) return;
  if (b.dataset.restr){ const [id, k] = b.dataset.restr.split('|'); return restrEditor(id, k); }
  const p = people.find(x => x.id === b.dataset.pid); if (!p) return;
  p.restr = p.restr || {};
  p.restr[b.dataset.k] = [...document.querySelectorAll('[data-rs].on')].map(x => ({t: 'id', v: x.dataset.rs}))
    .concat($('#rs-free').value.split(/,|\n/).map(x => x.trim()).filter(Boolean).map(v => ({t: 'mot', v})));
  savePeople(); $('#result').hidden = true; document.body.classList.remove('sheet-open'); renderPeople();
  const next = (p.profiles || []).find(k => RESTR[k] && k !== b.dataset.k && !(p.restr[k] || []).length); if (next) restrEditor(p.id, next);
});

/* Préménopause : repères d'apports, d'après sante.fr (calcium, vitamine D, protéines, aliments peu transformés). Aucun complément. */
const PM_SUP = [
  ['calcium', RQ('Calcium, pour les os','Calcium, for the bones'), ['lait','yaourt','yogourt','fromage','fromage blanc','sardine','sardines','amande','amandes','chou','brocoli','eau minerale','milk','yogurt','cheese','almond']],
  ['vitd', RQ('Vitamine D, pour les os','Vitamin D, for the bones'), ['sardine','sardines','maquereau','hareng','saumon','truite','oeuf','oeufs','mackerel','herring','salmon','egg']],
  ['prot', RQ('Protéines, pour les muscles','Protein, for the muscles'), ['oeuf','oeufs','poisson','poulet','dinde','viande','lentille','lentilles','pois chiche','pois chiches','haricot','yaourt','fromage blanc','egg','fish','chicken','lentil','chickpea','bean']],
  ['fibres', RQ('Céréales complètes, légumineuses, légumes','Wholegrains, pulses, vegetables'), ['complet','complete','avoine','flocons d avoine','sarrasin','quinoa','lentille','lentilles','pois chiche','haricot','legume','legumes','wholegrain','wholemeal','oat','oats']]
];
PM_SUP.forEach(r => { r[3] = r[2].map(k => ' ' + norm(k).trim() + ' '); });
function premenoBlock(ev){
  if (ev.empty || !actifs().some(p => (p.profiles || []).includes('premeno'))) return '';
  const t = ' ' + norm(allergyText(ev)).trim() + ' ';
  const sup = PM_SUP.filter(r => r[3].some(k => t.includes(k))).map(r => r[1]);
  const notes = [];
  if (ev.nova === 4) notes.push(RQ('Produit ultra-transformé : à limiter, d’après les repères officiels.','Ultra-processed: best limited, according to official guidance.'));
  if (!sup.length && !notes.length) return '';
  return `<h3>${RQ('Préménopause, ménopause','Perimenopause, menopause')}</h3><div class="soft">${sup.length ? `<p style="margin:0 0 4px">${RQ('Apporte : ','Provides: ')}<b>${esc(sup.join(' · '))}</b></p>` : ''}${notes.map(n => `<p style="margin:0">${esc(n)}</p>`).join('')}<p class="muted" style="font-size:13px;margin:6px 0 0">${RQ('Repères généraux de santé publique, par l’alimentation seulement. Votre médecin reste la référence.','General public-health guidance, through food only. Your doctor remains the reference.')}</p></div>`;
}

/* ---------- Végane, sans gluten, sans lactose, sans sucre ajouté ---------- */
const DQ = (f, e) => LANG === 'en' ? e : f;
const DIET = {
  vegan: {k: ['viande','boeuf','veau','porc','jambon','lardons','bacon','poulet','dinde','canard','agneau','gibier','saucisse','charcuterie','poisson','thon','saumon','cabillaud','anchois','sardine','crevette','crevettes','moule','moules','calamar','surimi','oeuf','oeufs','jaune d oeuf','blanc d oeuf','lait','beurre','creme','fromage','yaourt','lactose','lactoserum','petit lait','caseine','caseinate','miel','gelee royale','propolis','gelatine','collagene','presure','saindoux','suif','graisse animale','bouillon de volaille','bouillon de boeuf','fond de veau','carmin','cochenille','e120','e 120','e441','e 441','e901','e 901','e904','e 904','e966','e 966','cire d abeille','cera alba','beeswax','lanoline','lanolin','keratine','keratin','soie','silk','mel','carmine','ci 75470','squalane d origine animale','huile de vison','milk','butter','cream','cheese','egg','honey','gelatin','meat','chicken','beef','pork','fish'],
          ex: ['beurre de cacao','beurre de karite','beurre de cacahuete','beurre d amande','lait de coco','lait d amande','lait d avoine','lait de riz','lait de soja','creme de coco','creme de soja','creme d avoine','fromage vegetal','cocoa butter','shea butter','coconut milk','oat milk','almond milk','soy milk','vegan','vegetal','vegetale'],
          ok: /en:vegan|vegan/},
  sansgluten: {k: ['ble','froment','seigle','orge','epeautre','kamut','petit epeautre','triticale','malt','extrait de malt','sirop de malt','gluten','semoule de ble','triticum vulgare','hydrolyzed wheat protein','proteines de ble hydrolysees','couscous','boulgour','chapelure','farine de ble','amidon de ble','son de ble','avoine','flocons d avoine','wheat','rye','barley','spelt','oats','malt extract'],
          ex: ['sans gluten','gluten free','ble noir','sarrasin'], ok: /no-gluten|gluten-free|sans-gluten/, note: DQ('L’avoine est parfois tolérée si elle est garantie sans gluten : à voir avec votre médecin.','Oats are sometimes tolerated if certified gluten-free: check with your doctor.')},
  coeliaque: {k: ['ble','froment','seigle','orge','epeautre','kamut','petit epeautre','triticale','malt','extrait de malt','sirop de malt','gluten','semoule de ble','triticum vulgare','hydrolyzed wheat protein','proteines de ble hydrolysees','couscous','boulgour','chapelure','farine de ble','amidon de ble','son de ble','avoine','flocons d avoine','levure de biere','biere','wheat','rye','barley','spelt','oats','malt extract','traces de gluten','traces de ble','traces de cereales contenant du gluten','peut contenir du gluten','may contain gluten','traces of gluten'],
          ex: ['sans gluten','gluten free','ble noir','sarrasin','avoine sans gluten','gluten free oats'], ok: /never-matches/, note: DQ('Le logo de l’épi barré et la mention « sans gluten » garantissent moins de 20 mg/kg. Au restaurant, le risque vient surtout de la contamination en cuisine : à signaler en commandant.','The crossed-grain logo and the “gluten-free” claim guarantee less than 20 mg/kg. In restaurants, the risk is mostly cross-contamination in the kitchen: mention it when ordering.')},
  sanslactose: {k: ['lait','lait entier','lait ecreme','lait en poudre','poudre de lait','lactose','lactoserum','petit lait','babeurre','creme','creme fraiche','yaourt','fromage frais','fromage blanc','lait concentre','ricotta','mascarpone','milk','milk powder','whey','cream','buttermilk','yogurt'],
          ex: ['sans lactose','lactose free','lait de coco','lait d amande','lait d avoine','lait de riz','lait de soja','creme de coco','beurre de cacao','coconut milk','oat milk','almond milk','soy milk'], ok: /no-lactose|lactose-free|sans-lactose/, note: DQ('Le beurre et les fromages affinés (comté, parmesan…) en contiennent très peu : beaucoup de personnes les tolèrent.','Butter and aged cheeses (comté, parmesan…) contain very little: many people tolerate them.')},
  fodmap: {k: ['ble','froment','seigle','orge','epeautre','farine de ble','semoule de ble','couscous','boulgour','oignon','oignons','ail','echalote','poireau','inuline','chicoree','fibres de chicoree','fructo oligosaccharides','artichaut','asperge','pois chiches','lentilles','haricots rouges','haricots blancs','feves','graines de soja','lait','lait en poudre','poudre de lait','lactose','lactoserum','creme','yaourt','fromage frais','fromage blanc','ricotta','miel','fructose','sirop de fructose','sirop de glucose fructose','sirop d agave','pomme','pommes','poire','poires','mangue','pasteque','cerise','cerises','abricot','prune','champignon','champignons','chou fleur','sorbitol','mannitol','xylitol','maltitol','isomalt','e420','e421','e953','e965','e966','e967','wheat','rye','barley','onion','garlic','shallot','leek','inulin','chicory','chickpeas','lentils','milk','lactose','whey','honey','apple','pear','mango','mushroom','cauliflower'],
          ex: ['sans lactose','lactose free','ble noir','sarrasin','pomme de terre','pommes de terre','fecule de pomme de terre','huile infusee a l ail','lait de coco','lait d amande','lait de riz','creme de coco','beurre de cacao','sucre de pomme','potato'], ok: /never-matches/, note: DQ('Les FODMAP dépendent surtout de la quantité : une petite portion passe souvent. D’après l’université Monash, ce régime se suit quelques semaines, idéalement accompagné, avant de réintroduire les aliments un à un.','FODMAPs depend mostly on portion size: a small serving is often fine. According to Monash University, this diet is followed for a few weeks, ideally with support, before reintroducing foods one by one.')},
  sanssucre: {k: ['sucre','sucres','saccharose','sucre de canne','cassonade','vergeoise','sucre glace','sirop de glucose','glucose','sirop de glucose fructose','fructose','dextrose','maltodextrine','sucre inverti','sirop de sucre inverti','sirop de mais','sirop d agave','sirop d erable','sirop de riz','melasse','caramel','sugar','cane sugar','glucose syrup','dextrose','maltodextrin','corn syrup','invert sugar'],
          ex: ['sans sucre ajoute','sans sucres ajoutes','no added sugar','sucres naturellement presents'], ok: /no-added-sugar|sans-sucres-ajoutes/}
};
Object.values(DIET).forEach(d => { d.keys = d.k.map(w => ' ' + norm(w).trim() + ' '); d.exs = d.ex.map(w => ' ' + norm(w).trim() + ' ').sort((a, b) => b.length - a.length); });
const DIET_N = {coeliaque: DQ('Maladie cœliaque','Coeliac disease'), vegan: DQ('Végane','Vegan'), sansgluten: DQ('Sans gluten','Gluten-free'), sanslactose: DQ('Sans lactose','Lactose-free'), sanssucre: DQ('Sans sucre ajouté','No added sugar'), fodmap: DQ('Pauvre en FODMAP','Low FODMAP')};
function dietCheck(k, text){
  const d = DIET[k]; let t = ' ' + norm(text).trim() + ' ';
  d.exs.forEach(x => { t = t.split(x).join(' '); });
  const m = [...new Set(d.k.filter((w, i) => t.includes(d.keys[i])))];
  return m.filter(w => !m.some(o => o !== w && (' ' + o + ' ').includes(' ' + w + ' '))).map(dietPretty);
}
const DPRETTY = {ble:'blé', ecreme:'écrémé', epeautre:'épeautre', creme:'crème', fraiche:'fraîche', lactoserum:'lactosérum', gelatine:'gélatine', oeuf:'œuf', oeufs:'œufs', presure:'présure', caseine:'caséine', caseinate:'caséinate', collagene:'collagène', keratine:'kératine', erable:"d'érable", agave:"d'agave", mais:'maïs', concentre:'concentré', boeuf:'bœuf', gelee:'gelée', ecreme:'écrémé'};
function dietPretty(w){ return w.replace(/\bd (?=[aeiouy])/g, "d'").replace(/[a-z]+/g, x => DPRETTY[x] && !/^(erable|agave)$/.test(x) ? DPRETTY[x] : x); }
/* Additifs : familles par plages de codes E, ou codes écrits à la main */
const ADDF = [
  ['conserv', DQ('Conservateurs (E200 à E299)','Preservatives (E200–E299)'), [200, 299]],
  ['nitrites', DQ('Nitrites et nitrates (E249 à E252)','Nitrites and nitrates (E249–E252)'), [249, 252]],
  ['sulfites', DQ('Sulfites (E220 à E228)','Sulphites (E220–E228)'), [220, 228]],
  ['colorants', DQ('Colorants (E100 à E199)','Colours (E100–E199)'), [100, 199]],
  ['antiox', DQ('Antioxydants (E300 à E399)','Antioxidants (E300–E399)'), [300, 399]],
  ['texture', DQ('Épaississants, émulsifiants (E400 à E499)','Thickeners, emulsifiers (E400–E499)'), [400, 499]],
  ['exhaust', DQ('Exhausteurs de goût (E620 à E650)','Flavour enhancers (E620–E650)'), [620, 650]],
  ['edulc', DQ('Édulcorants (E950 à E969)','Sweeteners (E950–E969)'), [950, 969]]
];
function addNumsOf(ev){ return [...new Set((ev.adds || []).map(a => a.num).concat(additivesFromText(allergyText(ev))))]; }
function additifCheck(person, nums){
  const sel = (person.addf || {}).fams || [], codes = ((person.addf || {}).codes || []).map(c => +String(c).replace(/\D/g, '')).filter(Boolean);
  const out = [];
  nums.forEach(n => {
    const f = ADDF.find(f => sel.includes(f[0]) && n >= f[2][0] && n <= f[2][1]);
    if (f || codes.includes(n)) out.push('E' + n);
  });
  return [...new Set(out)];
}
function dietBlock(ev, only){
  if (ev.empty) return '';
  const text = [ev.title, ev.text || ''].join(' '), labels = ev.labels || '';
  const rows = [];
  actifs().forEach(p => (p.profiles || []).forEach(k => {
    if (only && !only.includes(k)) return;
    if (DIET[k]){ const h = dietCheck(k, text); if (h.length && !(DIET[k].ok.test(labels) && k !== 'vegan')) rows.push({p, n: DIET_N[k], h, note: DIET[k].note}); else if (!only && !h.length && text.trim().length > 20) rows.push({p, n: DIET_N[k], ok: 1}); }
    if (k === 'additifs'){ const h = additifCheck(p, addNumsOf(ev)); if (h.length) rows.push({p, n: DQ('Additifs à éviter','Additives to avoid'), h}); }
  }));
  if (!rows.length) return '';
  const many = actifs().length > 1;
  return rows.map(r => r.ok
    ? `<div class="soft algok">${esc(r.n)}${many ? ' · ' + esc(r.p.name) : ''} : ${DQ('rien trouvé dans la composition disponible.','nothing found in the available ingredients.')}</div>`
    : `<div class="algcross"><b>${esc(r.n)}${many ? ' · ' + esc(r.p.name) : ''}</b>${DQ('Contient : ','Contains: ')}${esc(r.h.join(', '))}${r.note ? `<small>${esc(r.note)}</small>` : ''}</div>`).join('');
}
window.dietHits = text => actifs().flatMap(p => (p.profiles || []).filter(k => DIET[k]).flatMap(k => dietCheck(k, text).length ? [DIET_N[k]] : []));
window.dietBoxText = text => dietBlock({text, title: '', foods: [], adds: []}, ['vegan','sansgluten','coeliaque']);
function additifEditor(id){
  const p = people.find(x => x.id === id); if (!p) return;
  const a = p.addf = p.addf || {fams: [], codes: []};
  $('#result-body').innerHTML = `<h2>${DQ('Additifs, conservateurs','Additives, preservatives')}${people.length > 1 ? ' · ' + esc(p.name) : ''}</h2>
    <p class="lead">${DQ('Touchez les familles à éviter, ou écrivez vos codes E un par un.','Tap the families to avoid, or type your E numbers one by one.')}</p>
    <div class="algchips">${ADDF.map(f => `<button class="chip alg${a.fams.includes(f[0]) ? ' on' : ''}" data-adf="${f[0]}">${esc(f[1])}</button>`).join('')}</div>
    <h3>${DQ('Mes codes E','My E numbers')}</h3><textarea id="adf-codes" placeholder="${DQ('Ex. : E250, E471, E621','E.g. E250, E471, E621')}">${esc(a.codes.join(', '))}</textarea>
    <button class="btn" id="adf-save" data-pid="${esc(id)}">${DQ('Enregistrer','Save')}</button>`;
  $('#result').hidden = false; document.body.classList.add('sheet-open'); $('#result').scrollTop = 0;
}
document.addEventListener('click', e => {
  const c = e.target.closest('[data-adf]'); if (c){ c.classList.toggle('on'); return; }
  const b = e.target.closest('[data-addf], #adf-save'); if (!b) return;
  if (b.dataset.addf) return additifEditor(b.dataset.addf);
  const p = people.find(x => x.id === b.dataset.pid); if (!p) return;
  p.addf = {fams: [...document.querySelectorAll('[data-adf].on')].map(x => x.dataset.adf), codes: $('#adf-codes').value.split(/[,;\s]+/).map(x => x.trim().toUpperCase()).filter(x => /^E?\s?\d{3,4}[A-Z]?$/.test(x)).map(x => x.startsWith('E') ? x : 'E' + x)};
  savePeople(); $('#result').hidden = true; document.body.classList.remove('sheet-open'); renderPeople();
});
function askAdditif(p){ if (p && (p.profiles || []).includes('additifs') && !(p.addf && (p.addf.fams.length || p.addf.codes.length))) additifEditor(p.id); }

/* ---------- Petite enfance : repères par âge (Santé publique France, 2021), nouveaux aliments, carnet des réactions ---------- */
const KQ = (f, e) => LANG === 'en' ? e : f;
const KID_RULES = [
  {max: 12, n: KQ('Miel : pas avant 1 an','Honey: not before 1 year'), k: ['miel','honey']},
  {max: 12, n: KQ('Boissons végétales à la place du lait : pas avant 1 an','Plant drinks instead of milk: not before 1 year'), k: ['boisson vegetale','lait d amande','lait de riz','lait d avoine','lait de soja','boisson a l avoine','boisson au riz','almond milk','oat milk','rice milk','soy milk']},
  {max: 36, n: KQ('Soja : déconseillé avant 3 ans','Soy: not advised before 3 years'), k: ['soja','tofu','tempeh','soy']},
  {max: 36, n: KQ('Viande, poisson, coquillages crus ou peu cuits, œufs crus : pas avant 3 ans','Raw or undercooked meat, fish, shellfish, raw eggs: not before 3 years'), k: ['tartare','carpaccio','sushi','sashimi','huitre','huitres','saumon fume','truite fumee','oeuf cru','oeufs crus','mousse au chocolat','mayonnaise maison','tiramisu','oeuf coque','raw egg','smoked salmon']},
  {max: 60, n: KQ('Lait cru, fromages au lait cru : pas avant 5 ans (sauf pâtes pressées cuites : comté, gruyère, beaufort, emmental)','Raw milk, raw-milk cheese: not before 5 years (except hard cooked cheeses: comté, gruyère, beaufort, emmental)'), k: ['lait cru','au lait cru','raw milk','unpasteurised','non pasteurise'], ok: ['comte','gruyere','beaufort','emmental','abondance']}
];
KID_RULES.forEach(r => { r.keys = r.k.map(w => ' ' + norm(w).trim() + ' '); r.oks = (r.ok || []).map(w => ' ' + norm(w).trim() + ' '); });
const hasKid = p => (p.profiles || []).includes('enfant');
function kidMonths(p){ const b = (p.kid || {}).birth; if (!b) return null; const [y, m] = b.split('-').map(Number); const n = new Date(); return (n.getFullYear() - y) * 12 + (n.getMonth() + 1 - m); }
function kidAge(mo){ return mo == null ? '' : mo < 24 ? KQ(mo + ' mois', mo + ' months') : KQ(Math.floor(mo / 12) + ' ans', Math.floor(mo / 12) + ' years'); }
function kidRules(p, text){
  const mo = kidMonths(p); if (mo == null) return [];
  const t = ' ' + norm(text).trim() + ' ';
  return KID_RULES.filter(r => mo < r.max && r.keys.some(k => t.includes(k)) && !r.oks.some(k => t.includes(k))).map(r => r.n);
}
function kidPieces(ev){ return String(ev.text || '').split(/[,;()\n]+/).map(x => x.replace(/\d+[.,]?\d*\s*%/g, '').replace(/^\s*(ingr[ée]dients?|composition)\s*:?/i, '').trim()).filter(x => x && x.length < 50 && !/^(eau|water|sel|salt)$/i.test(x)); }
function kidNew(p, ev){ const intro = ((p.kid || {}).intro || []).map(x => norm(x).trim()).filter(Boolean); return kidPieces(ev).filter(x => { const n = norm(x).trim(); return !intro.some(i => n.includes(i) || i.includes(n)); }); }
const KID_ALLERG = ['oeuf','poisson','arachide','coque'].map(v => ({t: 'id', v}));
const RTYPES = [KQ('Coliques','Colic'), KQ('Rougeurs, plaques','Redness, rash'), KQ('Vomissements','Vomiting'), KQ('Diarrhée','Diarrhoea'), KQ('Constipation','Constipation'), KQ('Pleurs, inconfort','Crying, discomfort'), KQ('Autre','Other')];
function kidAlert(p){
  const rs = (p.kid || {}).reacts || [], since = Date.now() - 30 * 864e5, recent = rs.filter(r => r.d >= since);
  return recent.length >= 3 ? `<div class="algcross"><b>${KQ('Plusieurs réactions notées','Several reactions noted')}</b>${KQ(`${recent.length} réactions ces 30 derniers jours. Il serait bon de prendre rendez-vous avec votre médecin ou votre pédiatre pour faire le point, en lui montrant ce carnet.`, `${recent.length} reactions in the last 30 days. It would be good to book an appointment with your doctor or paediatrician to review them, showing them this log.`)}</div>` : '';
}
const KID_URGENT = KQ('En cas de gêne pour respirer, de gonflement du visage ou des lèvres, ou de malaise : appelez le 15 (ou le 112).','If breathing is difficult, the face or lips swell, or the child seems unwell: call emergency services (112 in Europe).');
function kidBlock(ev){
  if (ev.empty) return '';
  const kids = actifs().filter(hasKid); if (!kids.length) return '';
  const text = allergyText(ev);
  return `<h3>${KQ('Petite enfance','Early childhood')}</h3>` + kids.map(p => {
    const mo = kidMonths(p), rules = kidRules(p, text), nw = kidNew(p, ev);
    const al = window.EXT ? EXT.allergyCheck(KID_ALLERG, nw.join(', ')).direct : [];
    let h = `<div class="soft"><b>${esc(p.name)}${mo != null ? ' · ' + esc(kidAge(mo)) : ''}</b>`;
    if (mo == null) h += `<p style="margin:4px 0 0">${KQ('Indiquez son mois de naissance pour avoir les repères de son âge.','Add the birth month to get guidance for this age.')} <button class="link" data-kid="${esc(p.id)}">${KQ('Compléter','Complete')}</button></p>`;
    else if (mo < 4) h += `<p style="margin:4px 0 0">${KQ('Avant 4 mois, le lait suffit : la diversification commence entre 4 et 6 mois, selon Santé publique France.','Before 4 months, milk is enough: French public health guidance starts solids between 4 and 6 months.')}</p>`;
    h += rules.map(r => `<p class="algbox" style="margin:8px 0">${esc(r)}</p>`).join('');
    if (mo != null && nw.length) h += `<p style="margin:6px 0 0">${KQ('Nouveaux aliments pour ','New foods for ')}${esc(p.name)} : <b>${esc(nw.join(', '))}</b></p>` + (al.length > 1 ? `<p class="muted" style="font-size:14px;margin:4px 0 0">${KQ('Plusieurs aliments souvent allergisants à la fois (','Several common allergens at once (')}${esc(al.join(', '))}${KQ(') : en les introduisant un par un, on repère plus facilement celui qui gêne.',') : introducing them one at a time makes it easier to spot the one that bothers.')}</p>` : '') + `<button class="link" data-kintro="${esc(p.id)}">${KQ('Marquer comme introduits','Mark as introduced')}</button>`;
    h += ` <button class="link" data-kreact="${esc(p.id)}">${KQ('Noter une réaction','Note a reaction')}</button>` + kidAlert(p) + `</div>`;
    return h;
  }).join('') + `<p class="source">${KQ('Repères : Santé publique France, « Pas à pas, votre enfant mange comme un grand » (2021). Votre pédiatre reste la référence.','Guidance: Santé publique France, early-years feeding guide (2021). Your paediatrician remains the reference.')}</p>`;
}
function kidEditor(id){
  const p = people.find(x => x.id === id); if (!p) return;
  const k = p.kid = p.kid || {birth: '', intro: [], reacts: []}; k.reacts = k.reacts || [];
  const common = {}; k.reacts.forEach(r => (r.ing || []).forEach(i => { const n = norm(i).trim(); if (n) common[n] = (common[n] || 0) + 1; }));
  const rep = Object.entries(common).filter(([, c]) => c >= 2).sort((a, b) => b[1] - a[1]);
  $('#result-body').innerHTML = `<h2>${KQ('Petite enfance','Early childhood')} · ${esc(p.name)}</h2>
    <label class="check" style="display:block"><b>${KQ('Mois de naissance','Birth month')}</b><input type="month" id="k-birth" value="${esc(k.birth || '')}" style="display:block;margin-top:6px;font:inherit;padding:8px;border-radius:10px;border:1.5px solid var(--line)"></label>
    <h3>${KQ('Aliments déjà introduits','Foods already introduced')}</h3><textarea id="k-intro" placeholder="${KQ('Ex. : carotte, courgette, pomme, riz','E.g. carrot, courgette, apple, rice')}">${esc((k.intro || []).join(', '))}</textarea>
    <h3>${KQ('Repères selon l’âge','Guidance by age')}</h3><ul class="qs">${KID_RULES.map(r => `<li>${esc(r.n)}</li>`).join('')}<li>${KQ('Les aliments souvent allergisants (œuf, arachide, poisson, gluten…) ne sont plus à retarder : on les introduit un par un.','Common allergens (egg, peanut, fish, gluten…) should no longer be delayed: introduce them one at a time.')}</li></ul>
    <h3>${KQ('Carnet des réactions','Reaction log')}</h3>${kidAlert(p)}
    ${k.reacts.length ? '<ul class="xlist">' + k.reacts.slice().reverse().map(r => `<li><span><b>${esc(new Date(r.d).toLocaleDateString(LANG === 'en' ? 'en-GB' : 'fr-FR'))}</b> · ${esc(r.what)} · ${esc(r.type)}${r.note ? ' · ' + esc(r.note) : ''}</span></li>`).join('') + '</ul>' : `<p class="muted">${KQ('Aucune réaction notée.','No reaction noted.')}</p>`}
    ${rep.length ? `<div class="soft"><b>${KQ('Revient dans plusieurs réactions','Appears in several reactions')}</b><p style="margin:4px 0 0">${esc(rep.map(([w, c]) => w + ' (' + c + ')').join(', '))}</p><p class="muted" style="font-size:13px;margin:4px 0 0">${KQ('Un point de départ à montrer au médecin, jamais une conclusion.','A starting point to show the doctor, never a conclusion.')}</p></div>` : ''}
    <p class="muted" style="font-size:14px">${esc(KID_URGENT)}</p>
    <button class="btn" id="k-save" data-pid="${esc(id)}">${KQ('Enregistrer','Save')}</button>
    <p class="source">${KQ('Ces informations restent uniquement sur ce téléphone.','This stays on this phone only.')}</p>`;
  $('#result').hidden = false; document.body.classList.add('sheet-open'); $('#result').scrollTop = 0;
}
function kidReactForm(id){
  const p = people.find(x => x.id === id); if (!p || !lastEv) return;
  $('#result-body').innerHTML = `<h2>${KQ('Réaction de ','Reaction of ')}${esc(p.name)}</h2><p class="lead">${KQ('Après : ','After: ')}<b>${esc(lastEv.title)}</b></p>
    <div class="algchips">${RTYPES.map(t => `<button class="chip alg" data-rtype="${esc(t)}">${esc(t)}</button>`).join('')}</div>
    <textarea id="k-note" placeholder="${KQ('Une précision ? (heure, intensité…)','Any detail? (time, intensity…)')}"></textarea>
    <p class="muted" style="font-size:14px">${esc(KID_URGENT)}</p>
    <button class="btn" id="k-rsave" data-pid="${esc(id)}">${KQ('Noter','Save')}</button>`;
  $('#result').scrollTop = 0;
}
function askKid(p){ if (p && hasKid(p) && !(p.kid || {}).birth) kidEditor(p.id); }
document.addEventListener('click', e => {
  const t = e.target.closest('[data-rtype]'); if (t){ t.classList.toggle('on'); return; }
  const b = e.target.closest('[data-kid], [data-kintro], [data-kreact], #k-save, #k-rsave'); if (!b) return;
  if (b.dataset.kid) return kidEditor(b.dataset.kid);
  if (b.dataset.kreact) return kidReactForm(b.dataset.kreact);
  const p = people.find(x => x.id === (b.dataset.kintro || b.dataset.pid)); if (!p) return;
  p.kid = p.kid || {birth: '', intro: [], reacts: []}; p.kid.reacts = p.kid.reacts || [];
  if (b.dataset.kintro){ p.kid.intro = [...new Set((p.kid.intro || []).concat(kidNew(p, lastEv)))]; savePeople(); b.textContent = KQ('Ajoutés ✓','Added ✓'); b.disabled = true; return; }
  if (b.id === 'k-rsave'){
    const types = [...document.querySelectorAll('[data-rtype].on')].map(x => x.dataset.rtype);
    p.kid.reacts.push({d: Date.now(), what: lastEv.title, ing: kidPieces(lastEv).slice(0, 30), type: types.join(', ') || KQ('Réaction','Reaction'), note: $('#k-note').value.trim()});
    savePeople(); return kidEditor(p.id);
  }
  p.kid.birth = $('#k-birth').value; p.kid.intro = $('#k-intro').value.split(/,|\n/).map(x => x.trim()).filter(Boolean);
  if (!p.profiles.includes('enfant')) p.profiles.push('enfant');
  savePeople(); $('#result').hidden = true; document.body.classList.remove('sheet-open'); renderPeople();
});

/* ---------- Goûts : j'aime, je n'aime pas (pour tout le monde) ---------- */
const GL = (f, e) => LANG === 'en' ? e : f;
function tasteHits(ev, p){
  const g = p.gout || {}; const t = norm(ev.title + ' ' + (ev.text || ''));
  const has = w => { const n = norm(w).trim(); return n && (t.includes(' ' + n + ' ') || t.includes(' ' + n + 's ') || t.includes(' ' + n + 'x ')); };
  return {like: (g.like || []).filter(has), dislike: (g.dislike || []).filter(has)};
}
function tasteBlock(ev){
  if (ev.empty) return '';
  const rows = actifs().map(p => ({p, r: tasteHits(ev, p)})).filter(x => x.r.like.length || x.r.dislike.length);
  if (!rows.length) return '';
  return `<h3>${GL('Les goûts de chacun','Everyone’s tastes')}</h3><ul class="table-list">` + rows.map(({p, r}) => `<li><b>${esc(p.name)}</b><span class="muted" style="width:100%;font-size:14px">${esc([r.dislike.length ? GL('n’aime pas : ','dislikes: ') + r.dislike.join(', ') : '', r.like.length ? GL('aime : ','likes: ') + r.like.join(', ') + ' ✓' : ''].filter(Boolean).join(' · '))}</span></li>`).join('') + `</ul>`;
}
function tasteEditor(id){
  const p = people.find(x => x.id === id); if (!p) return;
  const g = p.gout = p.gout || {like: [], dislike: []};
  $('#result-body').innerHTML = `<h2>${GL('Les goûts de ','Tastes of ')}${esc(p.name)}</h2>
    <p class="lead">${GL('Pas une question de santé, simplement de plaisir. L’appli les signalera dans chaque scan, chaque plat et dans le panier.','Not a health matter, just pleasure. The app will flag them in every scan, every dish and in the basket.')}</p>
    <h3>${GL('J’aime','I like')}</h3><textarea id="g-like" placeholder="${GL('Ex. : basilic, poulet, fraise','E.g. basil, chicken, strawberry')}">${esc(g.like.join(', '))}</textarea>
    <h3>${GL('Je n’aime pas','I don’t like')}</h3><textarea id="g-dislike" placeholder="${GL('Ex. : ail, coriandre, olive','E.g. garlic, coriander, olive')}">${esc(g.dislike.join(', '))}</textarea>
    <button class="btn" id="g-save" data-pid="${esc(id)}">${GL('Enregistrer','Save')}</button>`;
  $('#result').hidden = false; document.body.classList.add('sheet-open');
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-gout], #g-save'); if (!b) return;
  if (b.dataset.gout) return tasteEditor(b.dataset.gout);
  const p = people.find(x => x.id === b.dataset.pid); if (!p) return;
  const split = v => v.split(/,|\n/).map(x => x.trim()).filter(Boolean);
  p.gout = {like: split($('#g-like').value), dislike: split($('#g-dislike').value)};
  savePeople(); $('#result').hidden = true; document.body.classList.remove('sheet-open'); renderPeople();
});


/* ---------- Fer : héminique, non héminique, vitamine C et freins ---------- */
const FL = (f, e) => LANG === 'en' ? e : f;
const IRON = {
  heme: ['bœuf','veau','agneau','mouton','viande rouge','steak','boudin noir','foie','rognon','canard','cheval','gibier','moule','moules','palourde','huître','sardine','thon','maquereau','poulet','dinde','porc','jambon','saumon','beef','lamb','liver','black pudding','duck','mussel','chicken','turkey','pork'],
  rich: ['lentille','lentilles','pois chiche','pois chiches','haricot rouge','haricots rouges','haricot blanc','haricots blancs','tofu','soja','épinard','épinards','blette','blettes','persil','quinoa','flocons d’avoine','avoine','graines de courge','pépins de courge','graines de chanvre','graines de lin','graines de tournesol','graines de chia','chia','sarrasin','millet','amarante','son de blé','céréales complètes','pain complet','fève','fèves','pois cassés','noix de cajou','cajou','pistache','pistaches','abricot sec','abricots secs','figue sèche','figues sèches','pruneau','pruneaux','raisins secs','spiruline','hemp seeds','flaxseed','sunflower seeds','buckwheat','millet','dried apricot','prunes','raisins','sésame','amande','amandes','chocolat noir','cacao','lentil','chickpea','beans','spinach','parsley','oats','pumpkin seeds'],
  vitc: ['poivron','kiwi','orange','citron','pamplemousse','fraise','fraises','brocoli','chou','choux','persil','cassis','tomate','pepper','lemon','strawberry','broccoli','cabbage'],
  brake: ['thé','café','lait','fromage','yaourt','tea','coffee','milk','cheese','yogurt']
};
function ironBlock(ev, m){
  if (ev.empty || !m.profiles.includes('fer')) return '';
  const t = norm(ev.title + ' ' + (ev.text || '') + ' ' + (ev.foods || []).map(f => f.id).join(' '));
  const find = list => { const f = [...new Set(list.filter(w => t.includes(' ' + norm(w).trim() + ' ')))]; return f.filter(w => !f.some(o => o !== w && norm(o).includes(' ' + norm(w).trim()))); };
  const heme = find(IRON.heme), rich = find(IRON.rich), vitc = find(IRON.vitc), brake = find(IRON.brake);
  const hist = m.profiles.some(p => PROFILES[p].kind === 'hist');
  const ideas = hist ? FL('brocoli, chou, persil frais ou pomme de terre, selon votre tolérance','broccoli, cabbage, fresh parsley or potato, as tolerated') : FL('poivron, kiwi, agrumes, brocoli ou persil frais','pepper, kiwi, citrus, broccoli or fresh parsley');
  const lines = [];
  if (ev.nutr && ev.nutr.iron != null) lines.push(`<p><b>${FL('Fer','Iron')} :</b> ${esc(fmt(ev.nutr.iron * 1000))} mg / 100 g</p>`);
  if (heme.length) lines.push(`<p><b>${FL('Fer héminique','Haem iron')}</b> (${esc(heme.join(', '))}) : ${FL('le mieux absorbé par le corps.','the best absorbed by the body.')}</p>`);
  if (rich.length) lines.push(`<p><b>${FL('Fer non héminique','Non-haem iron')}</b> (${esc(rich.join(', '))}) : ${FL('moins bien absorbé seul. Une source de vitamine C au même repas l’aide : ','less well absorbed on its own. Vitamin C in the same meal helps: ')}${vitc.length ? FL('déjà présente ici (','already here (') + esc(vitc.join(', ')) + ') ✓' : esc(ideas) + '.'}</p>`);
  if (brake.length) lines.push(`<p><b>${FL('Freine l’absorption au même repas','Hinders absorption in the same meal')}</b> : ${esc(brake.join(', '))}. ${FL('Mieux vaut les prendre à distance, une à deux heures avant ou après.','Better taken apart, one to two hours before or after.')}</p>`);
  if (!lines.length) lines.push(`<p class="muted">${FL('Pas de source de fer notable repérée.','No notable iron source spotted.')}</p>`);
  return `<h3>${FL('Fer','Iron')}</h3><div class="soft">${lines.join('')}<p class="muted" style="font-size:13px;margin:6px 0 0">${FL('Simple repère, par l’alimentation brute. Le diagnostic relève de votre médecin.','Just a guide, through plain whole food. Diagnosis is for your doctor.')}</p></div>`;
}
/* ---------- Mercure dans les poissons (ANSES) ---------- */
const MERCURY = ['thon','espadon','marlin','requin','siki','lamproie','lotte','dorade','brochet','tuna','swordfish','shark','monkfish','pike'];
function mercuryBlock(ev){
  if (ev.empty) return '';
  const t = norm(ev.title + ' ' + (ev.text || '') + ' ' + (ev.foods || []).map(f => f.id).join(' '));
  const hit = [...new Set(MERCURY.filter(w => t.includes(' ' + w + ' ')))];
  if (!hit.length) return '';
  return `<h3>${FL('Mercure','Mercury')}</h3><div class="soft"><p>${FL('Poisson prédateur','Predatory fish')} (${esc(hit.join(', '))}) : ${FL('il accumule davantage de méthylmercure. L’ANSES conseille de varier les espèces et les lieux de pêche, et deux portions de poisson par semaine dont un poisson gras (saumon, sardine, maquereau, hareng).','it builds up more methylmercury. ANSES advises varying species and fishing areas, and two portions of fish a week including one oily fish (salmon, sardine, mackerel, herring).')}</p><p>${FL('Femmes enceintes ou allaitantes, enfants de moins de 3 ans : prudence renforcée, demandez conseil à votre médecin.','Pregnant or breastfeeding women, children under 3: extra caution, ask your doctor.')}</p><p class="muted" style="font-size:13px;margin:6px 0 0">Source : ANSES, méthylmercure et consommation de poissons.</p></div>`;
}


/* ---------- Cycle menstruel : repères fiables et observations personnelles ---------- */
const CL = (f, e) => LANG === 'en' ? e : f;
const PHASES = {
  regles: [CL('Règles','Period')], folliculaire: [CL('Après les règles','After the period')],
  ovulation: [CL('Autour de l’ovulation','Around ovulation')], premenstruelle: [CL('Avant les règles','Before the period')]
};
const hasCycle = p => (p.profiles || []).includes('cycle');
function cyclePhase(p){
  const c = p.cycle || {}; if (c.manual && PHASES[c.manual]) return {k: c.manual, day: null};
  if (!c.start) return null;
  const L = Math.max(20, Math.min(45, +c.len || 28)), dur = Math.max(2, Math.min(10, +c.dur || 5));
  const days = Math.floor((Date.now() - new Date(c.start + 'T00:00:00').getTime()) / 864e5);
  if (days < 0) return null;
  const day = days % L + 1;
  const k = day <= dur ? 'regles' : day > L - 7 ? 'premenstruelle' : (day >= L - 16 && day <= L - 12) ? 'ovulation' : 'folliculaire';
  return {k, day};
}
/* Situations particulières : repères reconnus, par l'alimentation seulement, jamais de poids ni de calories. */
const CYC_COND = {
  sopk: CL('SOPK (ovaires polykystiques)','PCOS'),
  spm: CL('Syndrome prémenstruel marqué','Marked PMS'),
  endo: CL('Endométriose','Endometriosis')
};
const cycleOf = p => p.cycle || {};
const cycCond = (p, k) => (cycleOf(p).cond || []).includes(k);
function cycleAvoidHits(p, ph, text){
  const a = cycleOf(p).avoid || {}, t = ' ' + norm(text).trim() + ' ';
  const words = [a.tout, a[ph.k]].filter(Boolean).join(',').split(/,|\n/).map(x => x.trim()).filter(Boolean);
  return [...new Set(words.filter(w => { const n = ' ' + norm(w).trim() + ' '; return n.trim() && (t.includes(n) || t.includes(n.replace(/ $/, 's '))); }))];
}
function cycleTips(k, hist, p){
  const t = [];
  if (k === 'regles'){
    t.push(CL('Les règles font perdre du fer : c’est le moment de privilégier les aliments riches en fer, avec de la vitamine C au même repas.','Periods mean iron loss: a good time for iron-rich foods, with vitamin C in the same meal.'));
    t.push(CL('Piste à essayer : quelques petites études suggèrent que les dattes ou les figues sèches pourraient adoucir les douleurs. Pas encore une preuve.','Something to try: a few small studies suggest dates or dried figs may ease cramps. Not proof yet.'));
  }
  if (k === 'premenstruelle'){
    t.push(CL('Avant les règles, modérer le sel, le café et l’alcool aide souvent contre les symptômes prémenstruels.','Before the period, easing off salt, coffee and alcohol often helps with premenstrual symptoms.'));
    t.push(CL('Le calcium (laitages, sardines, amandes, eaux riches en calcium) a montré un intérêt contre certains symptômes prémenstruels.','Calcium (dairy, sardines, almonds, calcium-rich waters) has shown benefit for some premenstrual symptoms.'));
  }
  if (hist && (k === 'ovulation' || k === 'premenstruelle')) t.push(CL('Avec un profil histamine : certaines femmes signalent plus de réactions ces jours-là. Un peu plus de vigilance peut aider.','With a histamine profile: some women report more reactions on these days. A little extra care can help.'));
  if (k === 'folliculaire' && !(p && cycCond(p, 'sopk'))) t.push(CL('Phase souvent plus confortable : rien de particulier à surveiller.','Often a more comfortable phase: nothing special to watch.'));
  if (p && cycCond(p, 'spm') && k === 'premenstruelle') t.push(CL('SPM : dans des essais, la vitamine B6, le calcium et le zinc ont aidé certains symptômes. Par l’assiette : pois chiches, poisson, volaille, banane pour la B6 ; graines de courge, lentilles, fruits de mer pour le zinc. Ici, uniquement par l’assiette.','PMS: in trials, vitamin B6, calcium and zinc helped some symptoms. On the plate: chickpeas, fish, poultry, banana for B6; pumpkin seeds, lentils, seafood for zinc. Here, through food only.'));
  if (p && cycCond(p, 'endo') && (k === 'regles' || k === 'premenstruelle')) t.push(CL('Endométriose : aucun régime n’a fait ses preuves contre la maladie elle-même. Pour les troubles digestifs (ballonnements, douleurs au ventre), le régime pauvre en FODMAP a aidé 6 femmes sur 10 dans un essai : c’est un régime restrictif, prévu pour quelques semaines avant de réintroduire les aliments. Touchez « Phase estimée » ci-dessus pour noter ce qui vous réussit mal à cette période : l’appli le repérera.','Endometriosis: no diet has been proven against the disease itself. For gut symptoms (bloating, tummy pain), a low-FODMAP diet helped 6 women in 10 in a trial: it is restrictive, meant for a few weeks before foods are reintroduced. Tap “Estimated phase” above to note what disagrees with you at this time: the app will spot it.'));
  if (p && cycCond(p, 'sopk')) t.push(CL('SOPK : aucun régime particulier n’a fait ses preuves. Les repères reconnus sont ceux d’une alimentation saine : des fibres (légumes, légumineuses, céréales complètes), moins de sucres ajoutés et de produits ultra-transformés.','PCOS: no specific diet has been proven. The recognised guidance is healthy eating: fibre (vegetables, pulses, wholegrains), less added sugar and ultra-processed food.'));
  return t;
}
function cycleCard(){
  const m = me(); if (!hasCycle(m)) return '';
  const ph = cyclePhase(m);
  if (!ph) return `<div class="soft"><button type="button" class="link" data-hub="cycle" style="font-weight:800">${CL('Mon cycle ›','My cycle ›')}</button> · ${CL('Indiquez la date de vos dernières règles pour des repères selon la phase.','Enter the date of your last period for phase-based guides.')}<p style="margin:8px 0 0"><button type="button" class="btn alt" data-hub="cycle">${CL('Indiquer la date','Enter the date')}</button></p></div>`;
  const hist = m.profiles.some(p => PROFILES[p].kind === 'hist');
  const obs = ((m.cycle || {}).obs || {})[ph.k];
  return `<div class="soft"><button type="button" class="link" data-hub="cycle" style="font-weight:800;text-align:left">${CL('Phase estimée : ','Estimated phase: ')}${esc(PHASES[ph.k][0])}${ph.day ? ' · ' + CL('jour ','day ') + ph.day : ''} ›</button>${cycleTips(ph.k, hist, m).map(x => `<p style="margin:6px 0 0">${esc(x)}</p>`).join('')}${obs ? `<p style="margin:6px 0 0"><b>${CL('Mon observation : ','My observation: ')}</b>${esc(obs)}</p>` : ''}</div>`;
}
function cycleBlock(ev, m){
  if (ev.empty || !hasCycle(m)) return '';
  const ph = cyclePhase(m); if (!ph) return '';
  const t = norm(ev.title + ' ' + (ev.text || ''));
  const notes = [];
  const sugary = (ev.nutr && ev.nutr.sugars != null && ev.nutr.sugars > 10) || (ev.foods || []).some(f => f.gid === 'Sucré') || / sucre | chocolat | bonbon | sirop | sugar /.test(t);
  if (ph.k === 'premenstruelle' && / cafe | coffee | alcool | vin | biere | wine | beer /.test(t)) notes.push(CL('Café ou alcool : à modérer avant les règles.','Coffee or alcohol: best eased off before the period.'));
  if (ph.k === 'premenstruelle' && sugary) notes.push(CL('Produit sucré, en phase prémenstruelle.','Sugary product, premenstrual phase.'));
  if (ph.k === 'regles' && (ev.foods || []).some(f => ['Viandes','Poissons','Légumineuses'].includes(f.gid))) notes.push(CL('Une bonne source de fer pendant les règles ✓','A good iron source during your period ✓'));
  if (cycCond(m, 'sopk')){
    if (sugary) notes.push(CL('SOPK : produit sucré. Les sucres ajoutés sont à limiter, d’après les recommandations.','PCOS: sugary product. Added sugar is best limited, according to guidelines.'));
    if (ev.nova === 4) notes.push(CL('SOPK : produit ultra-transformé, à limiter.','PCOS: ultra-processed, best limited.'));
    if ((ev.foods || []).some(f => f.gid === 'Légumineuses') || / complet | complete | lentille | pois chiche | haricot | avoine /.test(' ' + t + ' ')) notes.push(CL('SOPK : riche en fibres ✓','PCOS: rich in fibre ✓'));
  }
  const obs = cycleOf(m).obs ? cycleOf(m).obs[ph.k] : '';
  if (obs && (sugary || notes.length)) notes.push(CL('Votre observation : ','Your observation: ') + obs);
  const hits = cycleAvoidHits(m, ph, allergyText(ev));
  if (hits.length) for (let i = notes.length - 1; i >= 0; i--) if (notes[i].includes('✓')) notes.splice(i, 1);
  const alert = hits.length ? `<div class="algcross"><b>${CL('À éviter','To avoid')} · ${esc(PHASES[ph.k][0])}</b>${CL('Contient ce que vous avez noté pour cette période : ','Contains what you noted for this time: ')}${esc(hits.join(' ; '))}<small>${CL('D’après vos propres consignes.','Based on your own instructions.')}</small></div>` : '';
  if (!notes.length && !alert) return '';
  return `<h3>${CL('Cycle','Cycle')} · ${esc(PHASES[ph.k][0])}</h3>${alert}${notes.length ? `<div class="soft">${notes.map(x => `<p style="margin:4px 0">${esc(x)}</p>`).join('')}</div>` : ''}`;
}
function cycleEditor(id){
  const p = people.find(x => x.id === id); if (!p) return;
  const c = p.cycle = p.cycle || {obs: {}};
  $('#result-body').innerHTML = `<h2>${CL('Cycle : ','Cycle: ')}${esc(p.name)}</h2>
    <p class="lead">${CL('Ces informations restent uniquement sur ce téléphone.','This information stays on this phone only.')}</p>
    <h3>${CL('Début des dernières règles','First day of last period')}</h3><input type="date" id="cy-start" value="${esc(c.start || '')}">
    <div class="row" style="margin-top:10px"><label style="flex:1">${CL('Durée du cycle (jours)','Cycle length (days)')}<input type="text" inputmode="numeric" id="cy-len" value="${esc(c.len || 28)}"></label><label style="flex:1">${CL('Durée des règles','Period length')}<input type="text" inputmode="numeric" id="cy-dur" value="${esc(c.dur || 5)}"></label></div>
    <h3>${CL('Ou choisir la phase soi-même','Or choose the phase yourself')}</h3><p class="muted" style="font-size:14px">${CL('Plus juste pour les cycles irréguliers.','More accurate for irregular cycles.')}</p>
    <select id="cy-manual" style="width:100%;min-height:46px;border-radius:14px;padding:0 12px;font:16px Nunito,sans-serif"><option value="">${CL('Calcul automatique','Automatic')}</option>${Object.keys(PHASES).map(k => `<option value="${k}" ${c.manual === k ? 'selected' : ''}>${esc(PHASES[k][0])}</option>`).join('')}</select>
    <h3>${CL('Ma situation','My situation')}</h3><p class="muted" style="font-size:14px">${CL('Cochez ce qui vous concerne. Les repères s’adaptent.','Tick what applies to you. The guides adapt.')}</p>
    <div class="algchips">${Object.keys(CYC_COND).map(k => `<button class="chip alg${(c.cond || []).includes(k) ? ' on' : ''}" data-cyc="${k}" aria-pressed="${(c.cond || []).includes(k)}">${esc(CYC_COND[k])}</button>`).join('')}</div>
    <h3>${CL('À éviter selon la période','To avoid at certain times')}</h3><p class="muted" style="font-size:14px">${CL('Ce que vous souhaitez éviter à certaines périodes. L’appli le repère dans vos scans pendant cette période. Séparez par des virgules.','What you wish to avoid at certain times. The app spots it in your scans at that time. Separate with commas.')}</p>
    <label style="display:block;margin-top:8px">${CL('Pendant tout le cycle','Throughout the cycle')}<input type="text" id="cy-av-tout" value="${esc((c.avoid || {}).tout || '')}"></label>
    ${Object.keys(PHASES).map(k => `<label style="display:block;margin-top:8px">${esc(PHASES[k][0])}<input type="text" id="cy-av-${k}" value="${esc((c.avoid || {})[k] || '')}" placeholder="${k === 'premenstruelle' ? CL('Ex. : chocolat, café','E.g. chocolate, coffee') : ''}"></label>`).join('')}
    <h3>${CL('Mes observations','My observations')}</h3><p class="muted" style="font-size:14px">${CL('Ce que vous avez remarqué sur vous. L’appli vous le rappellera au bon moment.','What you have noticed about yourself. The app will remind you at the right time.')}</p>
    ${Object.keys(PHASES).map(k => `<label style="display:block;margin-top:8px">${esc(PHASES[k][0])}<textarea id="cy-obs-${k}" style="min-height:60px" placeholder="${k === 'premenstruelle' ? CL('Ex. : moins de sucre, migraines moins intenses','E.g. less sugar, less intense migraines') : ''}">${esc((c.obs || {})[k] || '')}</textarea></label>`).join('')}
    <button class="btn" id="cy-save" data-pid="${esc(id)}">${CL('Enregistrer','Save')}</button>`;
  $('#result').hidden = false; document.body.classList.add('sheet-open');
}
document.addEventListener('click', e => {
  const cc = e.target.closest('[data-cyc]');
  if (cc){ const now = !cc.classList.contains('on'); cc.classList.toggle('on', now); cc.setAttribute('aria-pressed', now); return; }
  const b = e.target.closest('[data-cycle], #cy-save'); if (!b) return;
  if (b.dataset.cycle) return cycleEditor(b.dataset.cycle);
  const p = people.find(x => x.id === b.dataset.pid); if (!p) return;
  const obs = {}; Object.keys(PHASES).forEach(k => { const v = $('#cy-obs-' + k).value.trim(); if (v) obs[k] = v; });
  const avoid = {}; ['tout', ...Object.keys(PHASES)].forEach(k => { const v = $('#cy-av-' + k).value.trim(); if (v) avoid[k] = v; });
  const cond = [...document.querySelectorAll('[data-cyc].on')].map(x => x.dataset.cyc);
  p.cycle = {start: $('#cy-start').value, len: +$('#cy-len').value || 28, dur: +$('#cy-dur').value || 5, manual: $('#cy-manual').value, obs, avoid, cond};
  savePeople(); $('#result').hidden = true; document.body.classList.remove('sheet-open'); renderPeople(); renderDay();
});


/* ---------- Alimentation anti-inflammatoire ---------- */
const AL = (f, e) => LANG === 'en' ? e : f;
const ANTI = {
  plus: [
    [AL('Oméga-3','Omega-3'), ['saumon','sardine','sardines','maquereau','hareng','anchois','truite','graines de lin','huile de lin','huile de colza','noix','chia','salmon','mackerel','herring','walnut','flaxseed']],
    [AL('Huile d’olive','Olive oil'), ['huile d olive','olive oil']],
    [AL('Fruits colorés (anthocyanes)','Colourful fruit (anthocyanins)'), ['myrtille','myrtilles','framboise','framboises','mure','mures','cassis','cerise','cerises','grenade','raisin noir','chou rouge','blueberry','raspberry','blackcurrant','cherry']],
    [AL('Légumes','Vegetables'), ['brocoli','chou','epinard','epinards','courgette','carotte','poivron','haricot vert','salade','fenouil','betterave','broccoli','kale','courgette','carrot']],
    [AL('Légumineuses','Pulses'), ['lentille','lentilles','pois chiche','pois chiches','haricot rouge','haricots','lentil','chickpea','beans']],
    [AL('Céréales complètes','Whole grains'), ['complet','complete','avoine','sarrasin','quinoa','riz complet','wholegrain','oats','buckwheat']],
    [AL('Épices et herbes','Spices and herbs'), ['curcuma','gingembre','persil','basilic','thym','romarin','origan','ail','turmeric','ginger','parsley','basil','rosemary']]
  ],
  minus: [
    [AL('Sucres ajoutés','Added sugars'), ['sucre','sirop de glucose','sirop','dextrose','fructose','sugar','glucose syrup']],
    [AL('Charcuterie','Processed meat'), ['jambon','saucisson','lardons','bacon','saucisse','chorizo','salami','ham','sausage']],
    [AL('Friture','Fried food'), ['frit','frites','friture','chips','fried','crisps']],
    [AL('Graisses à limiter','Fats to limit'), ['huile de palme','palme','graisse hydrogenee','hydrogenee','margarine','palm oil','hydrogenated']],
    [AL('Sodas et alcool','Sodas and alcohol'), ['soda','cola','alcool','vin','biere','wine','beer']]
  ]
};
function antiScore(ev){
  const t = norm(ev.title + ' ' + (ev.text || '') + ' ' + (ev.foods || []).map(f => f.id).join(' '));
  const pick = groups => groups.filter(([, w]) => w.some(x => t.includes(' ' + norm(x).trim() + ' '))).map(([n]) => n);
  const plus = pick(ANTI.plus), minus = pick(ANTI.minus);
  if ((ev.foods || []).some(f => f.gid === 'Sucré') && !minus.includes(ANTI.minus[0][0])) minus.push(ANTI.minus[0][0]);
  if (ev.nutr && ev.nutr.sugars > 15 && !minus.includes(ANTI.minus[0][0])) minus.push(ANTI.minus[0][0]);
  const upf = ev.nova === 4;
  if (!plus.length && !minus.length && !upf && ev.empty) return {c: null, plus, minus, upf};
  const n = minus.length + (upf ? 1 : 0);
  const c = n >= 3 ? 3 : n === 2 ? 2 : n === 1 ? (plus.length >= 2 ? 0 : 1) : 0;
  return {c, plus, minus, upf};
}
function antiBlock(ev, m){
  if (ev.empty || !m.profiles.includes('anti')) return '';
  const s = antiScore(ev);
  const t = norm(ev.title + ' ' + (ev.text || ''));
  const extra = [];
  if (/ curcuma | turmeric /.test(t)) extra.push(AL('Curcuma : en épice, dans la cuisine. L’appli ne conseille pas de compléments alimentaires : pour le curcuma, l’ANSES a d’ailleurs signalé des hépatites liées à ces compléments.','Turmeric: as a spice, in cooking. The app does not recommend food supplements: for turmeric, ANSES has in fact reported liver problems linked to them.'));
  if (/ spiruline | spirulina | phycocyanine /.test(t)) extra.push(AL('Phycocyanine : pigment bleu de la spiruline, étudié pour ses effets antioxydants et anti-inflammatoires, surtout en laboratoire. Les preuves chez l’humain restent limitées.','Phycocyanin: the blue pigment of spirulina, studied for antioxidant and anti-inflammatory effects, mostly in the lab. Human evidence is still limited.'));
  return `<h3>${AL('Anti-inflammatoire','Anti-inflammatory')}</h3><div class="soft">${s.plus.length ? `<p style="margin:4px 0"><b>${AL('Soutient','Supports')} :</b> ${esc(s.plus.join(', '))}</p>` : ''}${s.minus.length || s.upf ? `<p style="margin:4px 0"><b>${AL('À limiter','To limit')} :</b> ${esc(s.minus.concat(s.upf ? [AL('ultra-transformé','ultra-processed')] : []).join(', '))}</p>` : ''}${!s.plus.length && !s.minus.length && !s.upf ? `<p class="muted" style="margin:4px 0">${AL('Rien de particulier repéré.','Nothing in particular spotted.')}</p>` : ''}${extra.map(x => `<p style="margin:6px 0 0">${esc(x)}</p>`).join('')}<p class="muted" style="font-size:13px;margin:6px 0 0">${AL('Repères inspirés de l’alimentation méditerranéenne, la mieux étudiée. Rien de médical.','Guides drawn from Mediterranean-style eating, the best studied. Nothing medical.')}</p></div>`;
}


/* ---------- À la place : alternatives plus douces ---------- */
const RL = (f, e) => LANG === 'en' ? e : f;
const FAM_GROUPS = {prot: ['Viandes','Poissons','Œufs et laitages','Légumineuses'], leg: ['Légumes'], fec: ['Céréales'], fruit: ['Fruits']};
const RECIPES_URL = 'https://recettesanshistamine.fr/recettes.html';
/* Famille de remplacement : une suggestion doit rester dans la même famille que l'aliment refusé
   (on ne propose pas des herbes à la place d'une brioche). Sans équivalent dans la table : pas de suggestion. */
function swapFamily(ev){
  const c = (ev.cats || []).join(' '), t = norm(ev.title || '');
  if (/en:(viennoiseries|sweet-pastries|brioches|cakes|biscuits|sweet-snacks|desserts|chocolates|confectioneries|pastries|breakfast-cereals|sweet-spreads|ice-creams)/.test(c)
    || /brioche|viennoiserie|croissant|pain au chocolat|chocolatine|gateau|biscuit|cake|madeleine|muffin|cookie|patisserie|tarte|chocolat|bonbon|confiserie|pate a tartiner|glace|creme dessert|crepe|gaufre/.test(t)) return 'sucre';
  if (/en:(sauces|condiments|dressings|spices|mayonnaises|mustards|ketchup)/.test(c) || /sauce|ketchup|mayonnaise|moutarde|vinaigrette|epice|assaisonnement/.test(t)) return 'cond';
  if (/en:(beverages|drinks|juices|sodas|waters)/.test(c)) return 'boisson';
  if (/en:(meals|prepared-meals|pizzas|sandwiches|soups|salads)/.test(c)) return 'plat';
  const fam = typeof family === 'function' ? family(ev) : 'autre';
  if (FAM_GROUPS[fam]) return fam;
  /* Aliment brut saisi seul : on reste dans son propre groupe */
  if (ev.source === 'aliment' && ev.foods && ev.foods.length === 1) return 'brut';
  return 'autre';
}
function swapBlock(ev, m){
  if (ev.empty) return '';
  const w = personVerdict(ev, m).worst; if (w == null || w < 2) return '';
  const fam = swapFamily(ev);
  const groups = FAM_GROUPS[fam] || (fam === 'brut' ? [ev.foods[0].gid] : []);
  const own = new Set((ev.foods || []).map(f => f.id));
  const seed = [...(ev.title || '')].reduce((s, ch) => s * 31 + ch.charCodeAt(0) >>> 0, 7);
  const g0 = ev.foods && ev.foods[0] ? ev.foods[0].gid : '';
  const alts = !groups.length ? [] : FOODS.filter(f => groups.includes(f.gid) && !own.has(f.id) && !(fam === 'prot' && /beurre|crème|creme|lait|huile|yaourt/i.test(f.id))
      && !(fam === 'fec' && /levure|bicarbonate|germe|extrait/i.test(f.id)))
    .map(f => ({f, v: personVerdict(evaluate({title: f.n, rawFood: f, source: 'aliment'}), m).worst}))
    .filter(x => x.v != null && x.v <= 1)
    .sort((x, y) => (y.f.gid === g0) - (x.f.gid === g0) || x.v - y.v || (((seed ^ x.f.id.length * 2654435761) >>> 0) - ((seed ^ y.f.id.length * 2654435761) >>> 0)))
    .slice(0, 5);
  const hist = m.profiles.some(p => PROFILES[p].kind === 'hist');
  const canned = /en:canned|conserve|en:canned-foods/i.test((ev.cats || []).join(' ') + ' ' + norm(ev.title));
  let h = `<h3>${RL('À la place','Instead')}</h3><div class="soft">`;
  if (hist && (canned || ev.nova >= 3 || (ev.foods || []).some(f => /P|C|F/.test(f.t || '')))) h += `<p style="margin:4px 0">${RL('La version fraîche ou surgelée, cuisinée et mangée tout de suite, est souvent mieux tolérée.','The fresh or frozen version, cooked and eaten right away, is often better tolerated.')}</p>`;
  if (alts.length) h += `<p style="margin:4px 0"><b>${RL('Équivalents qui vous conviennent mieux','Equivalents that suit you better')} :</b></p><div class="ichips">${alts.map(x => `<button class="ichip of" data-swap="${esc(x.f.id)}">${dot(x.v)} ${esc(x.f.n)}</button>`).join('')}</div>`;
  if (ev.code) h += `<button class="btn alt" id="swap-search" data-cats="${esc((ev.cats || []).slice(-1)[0] || '')}" data-code="${esc(ev.code)}">${RL('Chercher des produits similaires mieux adaptés','Find similar products that suit me better')}</button><div id="swap-out"></div>`;
  if (!alts.length) h += `<p style="margin:4px 0">${RL('Envie de la même chose, en version maison ?','Craving the same thing, homemade?')} <a href="${RECIPES_URL}" target="_blank" rel="noopener">${RL('Voir les idées recettes','See recipe ideas')}</a></p>`;
  return h + `</div>`;
}
async function swapSearch(btn){
  const cat = btn.dataset.cats, out = $('#swap-out'); if (!cat){ out.innerHTML = `<p class="muted">${RL('Catégorie inconnue pour ce produit.','Unknown category for this product.')}</p>`; return; }
  out.innerHTML = `<p class="muted">${RL('Recherche…','Searching…')}</p>`; btn.disabled = true;
  try {
    const r = await fetch(`https://world.openfoodfacts.org/api/v2/search?categories_tags=${encodeURIComponent(cat)}&countries_tags=en:france&page_size=40&sort_by=popularity_key&fields=code,${OFF_FIELDS}`);
    const j = await r.json(), m = me();
    const res = (j.products || []).filter(p => p.code !== btn.dataset.code).map(p => {
      const text = p.ingredients_text_fr || p.ingredients_text || '';
      if (!text) return null;
      const ev = evaluate({title: p.product_name_fr || p.product_name || '', text, cats: p.categories_tags || [], addNums: additivesFromTags(p.additives_tags), nova: p.nova_group ? +p.nova_group : null, bio: /organic|bio/.test((p.labels_tags || []).join(' ')), source: 'produit', code: p.code});
      return {p, w: personVerdict(ev, m).worst};
    }).filter(x => x && x.p.product_name !== undefined && x.w != null && x.w <= 1).sort((x, y) => x.w - y.w).slice(0, 6);
    out.innerHTML = res.length ? `<ul class="table-list">${res.map(x => `<li><button class="link" style="text-align:left" data-swapcode="${esc(x.p.code)}">${dot(x.w)} ${esc(x.p.product_name_fr || x.p.product_name)}${x.p.brands ? ' · ' + esc(x.p.brands) : ''}</button></li>`).join('')}</ul><p class="source">${RL('D’après Open Food Facts : vérifiez toujours l’étiquette.','From Open Food Facts: always check the label.')}</p>` : `<p class="muted">${RL('Rien de mieux adapté trouvé dans cette catégorie.','Nothing better suited found in this category.')}</p>`;
  } catch(e){ out.innerHTML = `<p class="muted">${RL('Pas de connexion pour l’instant.','No connection right now.')}</p>`; btn.disabled = false; }
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-swap], #swap-search, [data-swapcode]'); if (!b) return;
  if (b.id === 'swap-search') return swapSearch(b);
  if (b.dataset.swapcode) return lookup(b.dataset.swapcode);
  const f = FOODS.find(x => x.id === b.dataset.swap); if (f) renderResult(evaluate({title: f.n, subtitle: f.g + T(' · aliment brut'), rawFood: f, source: 'aliment'}));
});


/* ---------- Mon profil toujours accessible, et comparaison des profils ---------- */
const PL = (f, e) => LANG === 'en' ? e : f;
function renderOptions(){
  const box = $('#options'); if (!box) return;
  box.innerHTML = `<label class="check"><input type="checkbox" id="opt-compare" ${store.get('opt_compare', false) ? 'checked' : ''}><span>${PL('Afficher « Comparer selon les profils » sous chaque résultat','Show “Compare across profiles” under each result')}<small>${PL('Caché par défaut, pour un affichage plus léger.','Hidden by default, for a lighter display.')}</small></span></label><label class="check"><input type="checkbox" id="opt-voice" ${store.get('opt_voice', false) ? 'checked' : ''}><span>${PL('Lire automatiquement chaque résultat à voix haute','Automatically read each result aloud')}<small>${PL('Pour les personnes malvoyantes.','For visually impaired people.')}</small></span></label>`;
}
document.addEventListener('change', e => { if (e.target.id === 'opt-compare') store.set('opt_compare', e.target.checked); if (e.target.id === 'opt-voice') store.set('opt_voice', e.target.checked); });
document.addEventListener('change', e => {
  const cb = e.target.closest && e.target.closest('[data-actif]'); if (!cb) return;
  const p = people.find(x => x.id === cb.dataset.actif); if (!p) return;
  const u = uCour(); p.offU = p.offU || {}; p.offU[u] = !cb.checked;
  if (!people.some(x => !estOff(x))){ p.offU[u] = false; cb.checked = true; $('#me-msg').innerHTML = `<b>${PL('Au moins une personne doit rester cochée.','At least one person must stay ticked.')}</b>`; return; }
  savePeople(); renderPeople(); renderProfileBar(); if (typeof renderSearch === 'function') renderSearch(); track('invite-actif');
  const noms = actifs().map(x => x.name).join(', ');
  $('#me-msg').innerHTML = `<b>✓ ${PL('C’est noté pour l’univers ','Noted for ')}${esc(UNOM(uCour()))}.</b> ${PL('Les prochains scans tiendront compte de : ','Next scans will take into account: ')}<b>${esc(noms)}</b>.`;
});
function renderProfileBar(){
  const el = $('#profilebar'); if (!el) return;
  /* Univers Animaux : on montre les animaux, jamais les profils des humains */
  const navLab = document.querySelector('nav button[data-tab="table"] span');
  if (uCour() === 'n'){
    let an = []; try { an = JSON.parse(localStorage.getItem('animaux') || '[]'); } catch(e){}
    if (navLab) navLab.textContent = PL('Mes animaux','My pets');
    el.innerHTML = an.length
      ? `<span>✓ ${esc(UNOM('n'))} · ${PL('pour : ','for: ')}<b>${esc(an.map(p => p.nom).join(', '))}</b></span><button id="edit-profile" data-pets="list" aria-label="${PL('Mes animaux','My pets')}"><span>${PL('Changer','Change')}</span><span class="pen"><svg viewBox="0 0 24 24"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg></span></button>`
      : `<button class="btn alt" data-pets="edit" data-pid="" style="margin:0;width:100%">${PL('+ Ajouter mon animal de compagnie','+ Add my pet')}</button>`;
    return;
  }
  if (navLab) navLab.textContent = PL('Mon profil','My profile');
  const m = me(), names = m.profiles.map(p => PROFILES[p].n);
  if (people.length > 1){
    const a = actifs(), pause = people.length - a.length;
    el.innerHTML = `<span>✓ ${esc(UNOM(uCour()))} · ${PL('scans pour : ','scanning for: ')}<b>${esc(a.map(p => p.name).join(', '))}</b>${estOff(me()) ? `<small style="display:block">${PL('Vous n’êtes pas compté : courses pour un proche','You are not counted: shopping for someone else')}</small>` : pause ? `<small style="display:block">${PL(pause > 1 ? pause + ' invités en pause' : '1 invité en pause', pause > 1 ? pause + ' guests paused' : '1 guest paused')}</small>` : ''}</span><button id="edit-invites" aria-label="${PL('Choisir qui est présent','Choose who is present')}"><span>${PL('Changer','Change')}</span><span class="pen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg></span></button>`;
    return;
  }
  el.innerHTML = `<span>${PL('Mon profil : ','My profile: ')}<b>${esc(names.join(', ') || PL('sans contrainte','no restrictions'))}</b></span><button id="edit-profile" aria-label="${PL('Modifier mon profil','Edit my profile')}"><span>${PL('Modifier','Edit')}</span><span class="pen"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg></span></button>`;
}
function openProfile(){
  $('#result').hidden = true; document.body.classList.remove('sheet-open');
  $('#me-checks').innerHTML = profileChecks('mep', me().profiles);
  show('table'); const d = $('#me-panel'); d.open = true;
  setTimeout(() => d.scrollIntoView({behavior: 'smooth', block: 'start'}), 50);
}
document.addEventListener('click', e => { if (e.target.closest('#edit-profile') && !e.target.closest('[data-pets]')) openProfile(); if (e.target.closest('#edit-invites')) goTo('table', '#invites'); });
function compareBlock(ev){
  if (ev.empty) return '';
  const rows = Object.keys(PROFILES).filter(p => !['info','none','sens','cycle','fer','allergie','restr','enfant','diet','additif'].includes(PROFILES[p].kind)).map(p => {
    const c = profileColor(ev, p, {profiles: [p], ok: [], name: ''});
    return {p, c};
  });
  const words = [PL('Convient','Suits'), PL('Avec modération','In moderation'), PL('Avec prudence','With caution'), PL('Plutôt à éviter','Better avoided')];
  return `<details class="soft cmp"><summary>${PL('Comparer selon les profils','Compare across profiles')}</summary><p class="muted" style="font-size:14px;margin:6px 0">${PL('Le même produit, vu par chaque profil : pour comprendre pourquoi l’un peut le manger et l’autre non.','The same product, seen by each profile: to understand why one person can eat it and another cannot.')}</p><ul style="list-style:none;padding:0;margin:0">${rows.map(r => `<li>${dot(r.c)}<span><b>${esc(PROFILES[r.p].n)}</b> · ${r.c == null ? PL('pas assez d’informations','not enough information') : words[r.c]}</span></li>`).join('')}</ul><button class="link" id="edit-profile" style="margin-top:8px">${PL('Changer mon profil','Change my profile')}</button></details>`;
}

/* ---------- Rendu d'un résultat ---------- */
const COLORS = ['vert','jaune','orange','rouge'];
function gauge(label, c, word, hint){
  const pos = c == null ? '' : `style="--pos:${c}"`;
  return `<div class="gauge ${c == null ? 'unknown' : COLORS[c]}">
    <div class="gtop"><span class="glab">${esc(label)}</span><span class="gword">${esc(c == null ? T('Pas assez de données') : word)}</span></div>
    <div class="gbar" ${pos}><i></i><i></i><i></i><i></i>${c == null ? '' : '<b></b>'}</div>
    ${hint ? `<p class="ghint">${esc(hint)}</p>` : ''}</div>`;
}

window.gaugeHTML = gauge;

/* Petites jauges d'une personne de la tablée : histamine (si un profil histamine), puis chaque profil nutritionnel. */
function miniGauges(ev, p){
  if (ev.empty) return '';
  const pr = p.profiles || [], hp = pr.filter(k => PROFILES[k] && PROFILES[k].kind === 'hist'), np = pr.filter(k => PROFILES[k] && PROFILES[k].kind === 'nut');
  const ligne = (l, c, mot) => `<div class="mg"><span>${esc(l)}${c == null ? '' : ' · <b>' + esc(mot) + '</b>'}</span><span class="mbar">${[0,1,2,3].map(i => `<i class="${c != null && i <= c ? 'on' + c : ''}"></i>`).join('')}</span></div>`;
  let h = '';
  if (hp.length){ const c = Math.max(...hp.map(k => profileColor(ev, k, p))); h += ligne(T('Histamine'), c, HIST_WORDS[c]); }
  np.forEach(k => { const c = profileColor(ev, k, p); h += ligne(PROFILES[k].n, c, NUT_WORDS[c]); });
  if (ev.q != null) h += ligne(T('Qualité du produit'), ev.q, QUAL_WORDS[ev.q]);
  return h ? `<div class="mini-g">${h}</div>` : '';
}
function dot(c){ return `<span class="dot ${c == null ? 'unknown' : COLORS[c]}"></span>`; }

let lastEv = null;
const fmt = v => v == null || isNaN(v) ? null : (Math.round(v * 10) / 10).toLocaleString(LANG === 'en' ? 'en-GB' : 'fr-FR');
function nutritionBlock(ev, m){
  const n = ev.nutr; if (!n) return '';
  const has = k => m.profiles.includes(k);
  if (!has('healthy') && !has('diabete') && !has('diabete2') && !has('ceto')) return '';
  const g = ev.portion || 100, per = (v100, vs) => vs != null ? vs : v100 != null ? v100 * g / 100 : null;
  const carbsP = per(n.carbs, n.carbsServing), kcalP = per(n.kcal, n.kcalServing);
  if (n.carbs == null && n.kcal == null) return `<div class="soft">${T('Pas de repères nutritionnels pour ce produit.')}</div>`;
  let h = `<div class="nutri"><h3>${T('Repères nutritionnels')}</h3>`;
  if (has('diabete') && carbsP != null) h += `<p class="big">${T('DIABETE_BIG', {c: esc(fmt(carbsP)), g: esc(fmt(g))})}</p><p class="muted">${T('DIABETE_SMALL', {s: esc(fmt(per(n.sugars, null)) ?? '?'), f: esc(fmt(per(n.fiber, null)) ?? '?')})}</p>`;
  if (has('diabete2') && !has('diabete')){
    const sucP = per(n.sugars, null), fibP = per(n.fiber, null);
    h += `<p class="big">${LANG === 'en' ? `<b>${esc(fmt(sucP) ?? '?')} g</b> of sugars <span>for a ${esc(fmt(g))} g portion</span>` : `<b>${esc(fmt(sucP) ?? '?')} g</b> de sucres <span>pour une portion de ${esc(fmt(g))} g</span>`}</p><p class="muted">${LANG === 'en' ? `Carbohydrates: ${esc(fmt(carbsP) ?? '?')} g · fibre: ${esc(fmt(fibP) ?? '?')} g. General guidance: fewer added sugars, more fibre, less processed foods. Your goals are set with your doctor.` : `Glucides : ${esc(fmt(carbsP) ?? '?')} g · fibres : ${esc(fmt(fibP) ?? '?')} g. Repères généraux : moins de sucres ajoutés, plus de fibres, des produits peu transformés. Vos objectifs se fixent avec votre médecin.`}</p>`;
  }
  h += `<table class="nt"><tr><th></th><th>100 g</th><th>${T('Portion')} ${esc(fmt(g))} g</th></tr>` +
    [[T('Calories'), n.kcal, kcalP, ' kcal'], [T('Glucides'), n.carbs, carbsP, ' g'], [T('dont sucres'), n.sugars, per(n.sugars, null), ' g'], [T('Matières grasses'), n.fat, per(n.fat, null), ' g'], [T('Fibres'), n.fiber, per(n.fiber, null), ' g']]
    .filter(r => r[1] != null).map(r => `<tr><td>${r[0]}</td><td>${esc(fmt(r[1]))}${r[3]}</td><td>${esc(fmt(r[2]))}${r[3]}</td></tr>`).join('') + `</table>`;
  h += `<details><summary>${T('Sans balance : repères avec un verre')}</summary>${mesuresHTML()}</details>`;
  if (has('healthy') || has('diabete') || has('diabete2')) h += `<div class="row add"><input id="portion" inputmode="decimal" value="${esc(g)}" aria-label="${T('Portion en grammes')}"><span>g</span><button class="btn alt" id="add-day">${T('Ajouter à ma journée')}</button></div>`;
  return h + `</div>`;
}

/* ---------- Phrase-réponse et lecture à voix haute (accessibilité) ---------- */
const SPEAK_SVG = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/></svg>';
function verdictHTML(c, sentence, speakText){
  window._speak = speakText;
  const cls = c == null ? 'unknown' : COLORS[c];
  return `<div class="bigverdict ${cls}" tabindex="-1" id="bigverdict"><span>${esc(sentence)}</span>${'speechSynthesis' in window ? `<button class="speak" id="speak" aria-label="${LANG === 'en' ? 'Read aloud' : 'Lire à voix haute'}">${SPEAK_SVG}<span>${LANG === 'en' ? 'Read aloud' : 'Lire à voix haute'}</span></button>` : ''}</div>`;
}
window.verdictHTML = verdictHTML;
function speakNow(){
  try {
    const s = window.speechSynthesis; if (!s || !window._speak) return;
    if (s.speaking){ s.cancel(); return; }
    const u = new SpeechSynthesisUtterance(window._speak); u.lang = LANG === 'en' ? 'en-GB' : 'fr-FR'; u.rate = 0.95; s.speak(u);
  } catch(e){}
}
document.addEventListener('click', e => { if (e.target.closest('#speak')) speakNow(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#result').hidden){ $('#result').hidden = true; document.body.classList.remove('sheet-open'); try { speechSynthesis.cancel(); } catch(err){} } });
function autoSpeak(){
  try {
    if (!store.get('opt_voice', false) || !window._speak || !window.speechSynthesis) return;
    speechSynthesis.cancel();
    setTimeout(() => { const u = new SpeechSynthesisUtterance(window._speak); u.lang = LANG === 'en' ? 'en-GB' : 'fr-FR'; u.rate = 0.95; speechSynthesis.speak(u); }, 250);
  } catch(e){}
}
window.autoSpeak = autoSpeak;
const VERDICT = c => LANG === 'en'
  ? [ 'Suits you', 'In moderation', 'With caution', 'Better avoided today'][c] ?? 'Not enough information'
  : [ 'Ça vous convient', 'Avec modération', 'Avec prudence', "Plutôt à éviter aujourd'hui"][c] ?? "Pas assez d'informations";

function renderResult(ev){
  lastEv = ev;
  const m = cible();
  const histProfiles = m.profiles.filter(p => PROFILES[p].kind === 'hist');
  const nutProfiles = m.profiles.filter(p => PROFILES[p].kind === 'nut');
  let h = (m !== me() ? `<p class="soft" style="margin:0 0 8px"><b>${LANG === 'en' ? 'Result for ' : 'Résultat pour '}${esc(m.name)}</b></p>` : '') + `<div class="rhead">${ev.img ? `<img src="${esc(ev.img)}" alt="">` : ''}<div><h2>${esc(ev.title)}</h2>${ev.subtitle ? `<p class="muted">${esc(ev.subtitle)}</p>` : ''}</div></div>`;
  {
    const v = personVerdict(ev, m).worst, c = ev.empty ? null : v;
    const flagged = ev.foods.filter(f => f.l >= 2).map(f => f.n).concat(ev.adds.filter(x => x.c === 'hist').map(x => x.n));
    const ad = window.EXT && m.profiles.includes('allergies') ? EXT.allergyCheck(m.allergies, allergyText(ev)).direct : [];
    const rh = window.restrHits(allergyText(ev));
    const word = !ad.length && rh.length && !ev.empty ? (LANG === 'en' ? 'Contains something you noted to avoid' : 'Contient ce que vous avez noté d’éviter') : ad.length ? (LANG === 'en' ? 'Warning: contains one of your allergies' : 'Attention : contient une de vos allergies') : VERDICT(c);
    const say = [ev.title, word].concat(ad.length ? [(LANG === 'en' ? 'Allergy: ' : 'Allergie : ') + ad.join(', ')] : []).concat(flagged.length ? [(LANG === 'en' ? 'Points of attention: ' : 'Points d\'attention : ') + flagged.join(', ')] : []).join('. ');
    h += verdictHTML(ad.length ? 3 : c, word, say);
  }
  if (window.EXT && !ev.empty) h += EXT.allergyBox(allergyText(ev));
  if (!ev.empty) h += restrBox(allergyText(ev));
  h += premenoBlock(ev);
  h += dietBlock(ev);
  h += kidBlock(ev);
  if (ev.empty) h += `<div class="soft">${T("Nous n'avons pas trouvé assez d'informations pour vous répondre. Vous pouvez photographier la liste d'ingrédients, ou la taper.")}</div>`;
  if (histProfiles.length){
    const c = Math.max(...histProfiles.map(p => profileColor(ev, p, m)));
    const {unsure} = histFor(ev, m);
    h += gauge(T('Histamine'), ev.empty ? null : c, HIST_WORDS[c], histProfiles.map(p => PROFILES[p].n).join(' · ') + (unsure ? T(' · données incertaines selon la SIGHI, jauge adoucie') : ''));
  }
  h += gauge(T('Qualité du produit'), ev.q, QUAL_WORDS[ev.q], ev.source === 'plat' ? T("Fait maison ou industriel : à demander.") : ev.nova ? T('Transformation NOVA {n} sur 4', {n: ev.nova}) : '');
  nutProfiles.forEach(p => { const c = profileColor(ev, p, m); h += gauge(PROFILES[p].n, c, NUT_WORDS[c], PROFILES[p].d); });
  if (ev.bio != null) h += `<p class="badge ${ev.bio ? 'bio' : ''}">${ev.bio ? T('Bio') : T('Non bio')}<span>${T('Information de qualité, sans effet sur la jauge histamine.')}</span></p>`;
  h += nutritionBlock(ev, m);
  if (store.get('opt_compare', false)) h += compareBlock(ev);
  h += swapBlock(ev, m);
  h += sensBlock(ev);
  h += tasteBlock(ev);
  h += ironBlock(ev, m);
  h += mercuryBlock(ev);
  h += cycleBlock(ev, m);
  h += antiBlock(ev, m);

  if (actifs().length > 1){
    h += `<h3>${T('À la tablée')}</h3><ul class="table-list">` + actifs().map(p => {
      const v = personVerdict(ev, p), mg = miniGauges(ev, p);
      const detail = v.lines.filter(l => l.c != null).map(l => (l.p === 'qualite' ? T('qualité') : PROFILES[l.p].n.toLowerCase())).join(', ');
      return `<li style="display:block"><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">${dot(v.worst)}<b>${esc(p.name)}</b><span class="muted">${esc(v.worst == null ? T('pas assez de données') : T(v.worst === 0 ? 'plutôt doux' : v.worst === 3 ? 'plutôt à éviter' : 'avec prudence') + ' · ' + detail)}</span></div>${mg}</li>`;
    }).join('') + `</ul>`;
  }

  const natural = ev.foods.filter(f => f.l >= 2 && /[HL]/.test(f.t) && !/C/.test(f.t) && ['Fruits','Légumes','Légumineuses','Fruits à coque','Sucré'].includes(f.gid));
  if (natural.length) h += `<div class="nuance"><b>${T('À savoir')}</b> ${T('NUANCE', {x: esc(natural.map(f => f.n).join(', ')), y: T(natural.length > 1 ? "d'excellents aliments" : 'un excellent aliment')})}</div>`;

  const ok = m.ok || [], det = [];
  ev.foods.forEach(f => {
    const mine = ok.includes(f.id);
    const sighi = f.sg == null ? T('Absent de la liste SIGHI : classement prudent par analogie.') : T('Note SIGHI : {s} sur 3', {s: f.sg}) + (f.u ? T(', données incertaines') : '') + '.' + (f.sg !== f.l ? T(" Niveau retenu par l'appli : {l}.", {l: f.l}) : '');
    det.push(`<li>${dot(mine ? 0 : f.l)}<div><b>${esc(f.n)}</b>${f.t ? ' <span class="tags">' + [...f.t].map(x => `<em>${esc(TAGS[x])}</em>`).join('') + '</span>' : ''}<p>${mine ? T('<b>Vous le tolérez bien</b> : retiré de votre calcul. ') : ''}${esc(sighi)}${f.note ? ' ' + esc(f.note) : ''}</p>${f.l > 0 || mine ? `<button class="link tol" data-tol="${esc(f.id)}">${T(mine ? 'Retirer « je le tolère bien »' : 'Je le tolère bien')}</button>` : ''}</div></li>`);
  });
  ev.prep.forEach(p => det.push(`<li>${dot(p.l)}<div><b>${esc(p.n)}</b><p>${esc(p.why)}</p></div></li>`));
  ev.adds.forEach(a => det.push(`<li>${dot(a.c === 'hist' ? a.w : a.c === 'neutre' ? 0 : 1)}<div><b>E${esc(a.num)} · ${esc(a.n)}</b><p>${esc(a.c === 'hist' ? T("Agit sur l'histamine ({s}). ", {s: a.s}) + a.why : a.why)}</p></div></li>`));
  if (det.length) h += `<details open><summary>${T('Pourquoi ce résultat')}</summary><ul class="why">${det.join('')}</ul></details>`;

  if (ev.questions.length) h += `<details ${ev.source === 'plat' ? 'open' : ''}><summary>${T('Questions à poser')}</summary><ul class="qs">${ev.questions.map(q => `<li>${esc(q)}</li>`).join('')}</ul></details>`;
  if (!ev.empty) h += VIGIL();
  if (ev.code){
    const fr = friendsWith(ev.code);
    if (fr.length) h += `<div class="soft"><b>✓ ${esc(LANG === 'en' ? 'In the trusted list of ' : 'Dans la liste de confiance de ')}${esc(fr.join(', '))}</b></div>`;
    h += `<button class="btn alt" id="trust">${isTrusted(ev.code) ? (LANG === 'en' ? 'My trusted product ✓' : 'Mon produit de confiance ✓') : (LANG === 'en' ? 'Add to my trusted products' : 'Ajouter à mes produits de confiance')}</button>`;
  }
  if (!ev.empty && (ev.code || ev.source === 'aliment')) h += `<button class="btn alt" id="where" data-stores="${esc(ev.stores || '')}">${LANG === 'en' ? 'Where to find it?' : 'Où le trouver ?'}</button>`;
  if (!ev.empty) h += `<button class="btn alt" id="keep">${LANG === 'en' ? 'Keep in the basket' : 'Garder dans le panier'}</button>`;
  if (!ev.empty && !h.includes('id="add-day"')) h += `<button class="btn alt" id="ate">${LANG === 'en' ? 'I ate this' : "J'ai mangé ça"}</button>`;
  if (window.EXT) h += EXT.foodBlock(ev);
  h += feedbackLink(ev);
  h += `<p class="source">${esc(SOURCE)}</p>`;
  $('#result-body').innerHTML = h;
  $('#result').hidden = false;
  document.body.classList.add('sheet-open');
  try { $('#bigverdict').focus(); } catch(e){}
  autoSpeak();
}
function feedbackLink(ev){
  if (!window.CONTACT_EMAIL) return '';
  const m = me();
  const body = `${T('Produit : ')}${ev ? ev.title : '-'}${ev && ev.code ? ' (code ' + ev.code + ')' : ''}\n${T('Mon profil : ')}${m.profiles.map(p => PROFILES[p].n).join(', ') || T('sans contrainte')}\nLangue / language : ${LANG}\n\n${T('Mon avis :')}\n`;
  return `<a class="btn alt" target="_blank" rel="noopener" href="mailto:${encodeURIComponent(CONTACT_EMAIL)}?subject=${encodeURIComponent(T('Mon avis sur Juste une Assiette'))}&body=${encodeURIComponent(body)}">✉️ ${T('Écrire à Jo : un avis, un problème')}</a>`;
}
$('#result-body').addEventListener('click', e => {
  const t = e.target.closest('[data-tol]');
  if (t){
    const m = me(); m.ok = m.ok || [];
    const n = t.dataset.tol;
    m.ok = m.ok.includes(n) ? m.ok.filter(x => x !== n) : m.ok.concat(n);
    savePeople(); const y = $('#result').scrollTop; renderResult(lastEv); $('#result').scrollTop = y; renderSearch();
    return;
  }
  if (e.target.closest('#trust-loupe')){ try { $('#loupe-btn').click(); } catch(_){} return; }
  if (e.target.closest('#trust-ok')){ if (!isTrusted(lastEv.code)) toggleTrust(lastEv); const box = e.target.closest('[data-tcheck]'); const b = $('#trust'); if (b) b.textContent = LANG === 'en' ? 'My trusted product ✓' : 'Mon produit de confiance ✓'; if (box) box.remove(); return; }
  if (e.target.closest('#trust')){
    if (!MEMBRE.peut('membre') && !isTrusted(lastEv.code)){ const b = e.target.closest('#trust'); if (!b.nextElementSibling || !b.nextElementSibling.dataset.teaser){ b.insertAdjacentHTML('afterend', '<div data-teaser="1">' + MEMBRE.teaser(LANG === 'en' ? 'Remembering your trusted products' : 'Mémoriser vos produits de confiance') + '</div>'); } return; }
    if (!isTrusted(lastEv.code)){ const b = e.target.closest('#trust'); if (!b.nextElementSibling || !b.nextElementSibling.dataset.tcheck){ const en = LANG === 'en'; b.insertAdjacentHTML('afterend', `<div class="vigil" data-tcheck="1"><p style="margin:0 0 8px"><b>${en ? 'Before adding it:' : 'Avant de l’ajouter :'}</b> ${en ? 'reread the ingredients on the label. The label is what counts.' : 'relisez les ingrédients sur l’étiquette. C’est elle qui fait foi.'}</p><button class="btn alt" type="button" id="trust-loupe">${en ? 'Open the magnifier' : 'Ouvrir la loupe'}</button><button class="btn" type="button" id="trust-ok">${en ? 'I checked the label, add it' : 'J’ai vérifié l’étiquette, ajouter'}</button></div>`); } return; }
    toggleTrust(lastEv); const b = e.target.closest('#trust'); b.textContent = isTrusted(lastEv.code) ? (LANG === 'en' ? 'My trusted product ✓' : 'Mon produit de confiance ✓') : (LANG === 'en' ? 'Add to my trusted products' : 'Ajouter à mes produits de confiance'); return;
  }
  if (e.target.closest('#keep')){
    basketAdd(lastEv); track('panier-ajout'); const b = e.target.closest('#keep'); b.textContent = LANG === 'en' ? 'In the basket' : 'Dans le panier'; b.disabled = true; return;
  }
  if (e.target.closest('#ate')){
    addToDay(dayItem(lastEv)); track('journee-ajout'); const b = e.target.closest('#ate'); b.textContent = LANG === 'en' ? 'Added to my day' : 'Ajouté à ma journée'; b.disabled = true; return;
  }
  if (e.target.closest('#add-day')){
    const g = parseFloat(String($('#portion').value).replace(',', '.')); const n = lastEv.nutr;
    if (!(g > 0)) return;
    addToDay(dayItem(lastEv, {g, kcal: n.kcal != null ? n.kcal * g / 100 : null, carbs: n.carbs != null ? n.carbs * g / 100 : null}));
    e.target.textContent = T('Ajouté à votre journée');
  }
});

function mesuresHTML(){
  return `<p class="muted">${T('MESURES_INTRO')}</p>
  <table class="nt mes"><tr><th>${T('Aliment')}</th><th>${T('1 verre')}</th><th>${T('Portion habituelle')}</th></tr>${MESURES.map(r => `<tr><td>${esc(r[0])}</td><td>≈ ${r[1]} g</td><td>${esc(r[3])}${r[2] ? ` <small>≈ ${r[2]} g</small>` : ''}</td></tr>`).join('')}</table>
  <table class="nt mes"><tr><th>${T('À la main')}</th><th></th></tr>${MESURES_MAIN.map(r => `<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td></tr>`).join('')}</table>`;
}
/* ---------- Ma journée : bilan doux pour tous les profils ---------- */
const LL = (f, e) => LANG === 'en' ? e : f;
const today = () => new Date().toISOString().slice(0, 10);
function getDay(){ const j = store.get('journee', null); return j && j.date === today() ? j : {date: today(), items: []}; }
function addToDay(item){ const j = getDay(); j.items.push(item); store.set('journee', j); if (typeof carnetAjoutRepas === 'function') carnetAjoutRepas(item); renderDay(); }
/* Glucides estimés par familles d'aliments quand l'étiquette ne les donne pas : 0 peu, 1 moyen, 2 riche */
function carbClass(ev){
  const n = ev.nutr;
  if (n && n.carbs != null) return n.carbs > 20 ? 2 : n.carbs > 10 ? 1 : 0;
  let c = 0;
  (ev.foods || []).forEach(f => {
    if (/levure|bicarbonate|germe|extrait/i.test(f.id)) return;
    if (['Céréales','Légumineuses','Sucré'].includes(f.gid) || ['Pomme de terre','Patate douce'].includes(f.id)) c = 2;
    else if (f.gid === 'Fruits') c = Math.max(c, 1);
  });
  return c;
}
function histLevel(ev){
  const m = cible(), hp = m.profiles.filter(p => PROFILES[p].kind === 'hist');
  return hp.length ? Math.max(...hp.map(p => profileColor(ev, p, m))) : histFor(ev, m).hl;
}
function dayItem(ev, extra){
  return Object.assign({t: ev.title, h: ev.empty ? null : histLevel(ev), cc: carbClass(ev), q: ev.q, at: Date.now()}, extra || {});
}
function pickFoods(filter, n){
  const seed = [...today()].reduce((s, ch) => s * 31 + ch.charCodeAt(0) >>> 0, 7);
  return FOODS.filter(filter).map((f, i) => ({f, k: (seed ^ (i * 2654435761)) >>> 0})).sort((a, b) => a.k - b.k).slice(0, n).map(x => x.f.n);
}
function renderDay(){
  const m = me(), j = getDay(), has = p => m.profiles.includes(p);
  if (!j.items.length){
    $('#day').innerHTML = `<h3>${T('Ma journée')}</h3>${cycleCard()}<p class="muted">${LL("Après une analyse, touchez « J'ai mangé ça » : l'appli fait le bilan doux de votre journée et vous suggère un repas suivant adapté. Simplement pour savoir, sans calcul.","After an analysis, tap “I ate this”: the app gives a gentle summary of your day and suggests a fitting next meal. Just to know, no counting.")}</p>`;
    return;
  }
  const items = j.items, last = items[items.length - 1];
  const hist = m.profiles.some(p => PROFILES[p].kind === 'hist');
  let h = `<h3>${T('Ma journée')}</h3>${cycleCard()}<ul class="dayl">${items.map(x => `<li>${dot(x.h == null ? null : x.h)} <span>${esc(x.t)}</span>${x.kcal != null ? `<small>${esc(fmt(x.g))} g · ${esc(fmt(x.kcal) ?? '?')} kcal · ${esc(fmt(x.carbs) ?? '?')} ${T('g glucides')}</small>` : ''}</li>`).join('')}</ul>`;

  /* Histamine : charge de la journée, par niveaux (pas de milligrammes) */
  let needHist = false;
  if (hist){
    const load = items.reduce((s, x) => s + (x.h || 0), 0);
    const c = load <= 1 ? 0 : load <= 3 ? 1 : load <= 5 ? 2 : 3;
    const words = [LL('Légère','Light'), LL('Modérée','Moderate'), LL('Bien remplie','Quite full'), LL('Chargée','Heavy')];
    h += gauge(LL('Charge histamine du jour','Today’s histamine load'), c, words[c], LL("Estimation par niveaux SIGHI, repas après repas. Pas un dosage : un repère.","Estimated from SIGHI levels, meal by meal. Not a measurement: a guide."));
    needHist = c >= 2 || (last.h || 0) >= 2;
  }
  /* Glucides : cétogène et diabète */
  const rich = items.filter(x => x.cc === 2).length;
  let needCarb = false;
  if (has('ceto')){
    const c = rich === 0 ? 0 : rich === 1 ? 2 : 3;
    h += gauge(LL('Glucides du jour (cétogène)','Today’s carbs (keto)'), c, rich === 0 ? LL('Dans vos repères','Within your range') : LL('{n} repas riche(s) en glucides','{n} carb-rich meal(s)').replace('{n}', rich), LL("Estimation par familles d'aliments, ou d'après l'étiquette quand elle est connue.","Estimated from food families, or from the label when known."));
    needCarb = last.cc === 2;
  }
  if (has('diabete') || has('diabete2')){
    const sumC = items.reduce((s, x) => s + (x.carbs || 0), 0);
    h += `<div class="soft">${rich ? LL('{n} repas riche(s) en glucides aujourd’hui.','{n} carb-rich meal(s) today.').replace('{n}', rich) : LL('Pas de repas riche en glucides repéré aujourd’hui.','No carb-rich meal spotted today.')}${sumC ? ' ' + LL('Glucides notés : ','Carbs logged: ') + esc(fmt(sumC)) + ' g.' : ''} ${LL('Simple repère : suivez les conseils de votre équipe soignante.','Just a guide: follow your care team’s advice.')}</div>`;
    needCarb = needCarb || last.cc === 2;
  }
  /* Corps healthy : qualité et calories si notées */
  let needQual = false;
  if (has('healthy')){
    const qs = items.filter(x => x.q != null).map(x => x.q);
    const kc = items.reduce((s, x) => s + (x.kcal || 0), 0);
    if (qs.length){
      const avg = Math.round(qs.reduce((a, b) => a + b, 0) / qs.length);
      h += gauge(LL('Qualité de la journée','Quality of the day'), avg, QUAL_WORDS[avg], kc ? LL('Calories notées : ','Calories logged: ') + fmt(kc) + ' kcal' : '');
    }
    needQual = (last.q || 0) >= 2;
  }

  /* Repas suivant : suggestions sans injonction */
  if (needHist || needCarb || needQual){
    const ceto = has('ceto');
    const P = f => !/P/.test(f.t);
    const lowH = f => !needHist || f.l === 0;
    const notStarch = f => !['Pomme de terre','Patate douce'].includes(f.id);
    const veg = pickFoods(f => f.gid === 'Légumes' && lowH(f) && (!needCarb || notStarch(f)), 4);
    const prot = pickFoods(f => ['Viandes','Œufs et laitages','Poissons'].includes(f.gid) && lowH(f) && P(f) && !/C|F/.test(f.t), 3);
    const starch = needCarb ? [] : pickFoods(f => (f.gid === 'Céréales' || ['Pomme de terre','Patate douce'].includes(f.id)) && lowH(f) && !/levure|bicarbonate|germe|extrait/i.test(f.id), 2);
    const why = [];
    if (needHist) why.push(LL("Votre journée est déjà bien remplie en histamine : un repas plus doux aidera à rééquilibrer, sans culpabilité.","Your day is already quite full of histamine: a gentler meal will help rebalance, no guilt."));
    if (needCarb) why.push(ceto ? LL("Le dernier repas était riche en glucides : le suivant peut revenir vers vos repères cétogènes.","Your last meal was carb-rich: the next one can go back to your keto range.") : LL("Le dernier repas était riche en glucides : un repas suivant plus léger en glucides peut aider.","Your last meal was carb-rich: a lighter-carb next meal can help."));
    if (needQual) why.push(LL("Un repas simple, peu transformé, équilibrera la journée.","A simple, little-processed meal will balance the day."));
    h += `<div class="nuance"><b>${LL('Pour le repas suivant','For your next meal')}</b><p>${why.map(esc).join(' ')}</p>
      ${veg.length ? `<p><b>${LL('Légumes','Vegetables')} :</b> ${esc(veg.join(', '))}</p>` : ''}
      ${prot.length ? `<p><b>${LL('Protéines','Protein')} :</b> ${esc(prot.join(', '))}${needHist ? ' ' + LL('(viande ou poisson très frais, du jour)','(very fresh meat or fish, same day)') : ''}</p>` : ''}
      ${starch.length ? `<p><b>${LL('Accompagnement','Side')} :</b> ${esc(starch.join(', '))}</p>` : ''}
      ${ceto && needCarb ? `<p>${LL('Avec une bonne matière grasse : huile d’olive, beurre.','With a good fat: olive oil, butter.')}</p>` : ''}
      <p class="muted" style="font-size:13px">${LL('Des idées, pas des règles : chaque personne réagit différemment.','Ideas, not rules: everyone reacts differently.')}</p></div>`;
  } else if (hist || has('ceto') || has('diabete') || has('diabete2') || has('healthy')){
    h += `<p class="muted">${LL('Rien de particulier à rééquilibrer pour le moment.','Nothing in particular to rebalance for now.')}</p>`;
  }
  h += `<button class="link" id="day-reset">${T('Remettre à zéro')}</button>`;
  $('#day').innerHTML = h;
}
$('#day').addEventListener('click', e => { if (e.target.id === 'day-reset'){ store.set('journee', {date: today(), items: []}); renderDay(); } });
$('#result-close').addEventListener('click', () => { try { speechSynthesis.cancel(); } catch(e){} $('#result').hidden = true; document.body.classList.remove('sheet-open'); });

/* ---------- Open Food Facts ---------- */
const OFF_FIELDS = 'stores,serving_size,serving_quantity,product_name_en,ingredients_text_en,product_name_fr,product_name,brands,ingredients_text_fr,ingredients_text,additives_tags,nova_group,labels_tags,categories_tags,nutriments,image_front_small_url';
/* Mémoire des produits : chaque produit trouvé reste sur le téléphone, pour répondre hors ligne */
const PCACHE = 'produits';
function cacheProduct(code, p){
  const n = p.nutriments || {};
  const keep = {product_name: p.product_name, product_name_fr: p.product_name_fr, product_name_en: p.product_name_en, brands: p.brands,
    ingredients_text: p.ingredients_text, ingredients_text_fr: p.ingredients_text_fr, ingredients_text_en: p.ingredients_text_en,
    additives_tags: p.additives_tags, nova_group: p.nova_group, labels_tags: p.labels_tags, categories_tags: (p.categories_tags || []).slice(0, 12), serving_quantity: p.serving_quantity, stores: p.stores,
    nutriments: {carbohydrates_100g: n.carbohydrates_100g, sugars_100g: n.sugars_100g, fat_100g: n.fat_100g, fiber_100g: n.fiber_100g, 'energy-kcal_100g': n['energy-kcal_100g'], 'energy-kcal_serving': n['energy-kcal_serving'], carbohydrates_serving: n.carbohydrates_serving, iron_100g: n.iron_100g}, _t: Date.now()};
  const all = store.get(PCACHE, {}); all[code] = keep;
  const codes = Object.keys(all); if (codes.length > 1500) codes.sort((x, y) => all[x]._t - all[y]._t).slice(0, codes.length - 1500).forEach(k => delete all[k]);
  store.set(PCACHE, all);
}
const cachedProduct = code => (store.get(PCACHE, {}))[code] || null;

/* Compteur anonyme (GoatCounter) : seulement des totaux, jamais de produit, de profil ni de position */
function track(name){ try { if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({path: name, title: name, event: true}); } catch(e){} }
window.track = track;
function scanCue(){
  try { if (navigator.vibrate) navigator.vibrate(90); } catch(e){}
  try { if (store.get('opt_voice', false) && window.speechSynthesis){ speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(LANG === 'en' ? 'Barcode found, searching.' : 'Code-barres trouvé, recherche en cours.'); u.lang = LANG === 'en' ? 'en-GB' : 'fr-FR'; speechSynthesis.speak(u); } } catch(e){}
}
async function lookup(code){
  scanCue(); track('scan-code-barres-' + (window.EXT ? EXT.u : 'a'));
  { const m = memoGet(code); if (m && m.u === (window.EXT ? EXT.u : 'a')){ status(''); return showMemo(code, m); } }
  if (window.EXT && EXT.u !== 'a') return EXT.lookup(code);
  status(T('Recherche du produit…'));
  let p = null, offline = false;
  try {
    const tries = [code].concat(/^0\d{12}$/.test(code) ? [code.slice(1)] : /^\d{12}$/.test(code) ? ['0' + code] : /^\d{8}$/.test(code) ? [] : []);
    let j = null;
    for (const c of tries){
      const r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(c)}.json?fields=${OFF_FIELDS}`);
      j = await r.json(); if (j.status === 1 && j.product) break;
    }
    if (j.status !== 1 || !j.product){ status(''); return notFound(code); }
    p = j.product; cacheProduct(code, p);
  } catch(e){
    p = cachedProduct(code); offline = true;
    if (!p){ status(LANG === 'en' ? "No connection, and this product hasn't been scanned on this phone yet. You can type or dictate its ingredients: the analysis runs on the phone." : "Pas de connexion, et ce produit n'a pas encore été scanné sur ce téléphone. Vous pouvez taper ou dicter sa composition : l'analyse se fait sur le téléphone."); return; }
  }
  const n = p.nutriments || {};
  const text = (LANG === 'en' ? p.ingredients_text_en || p.ingredients_text || p.ingredients_text_fr : p.ingredients_text_fr || p.ingredients_text || p.ingredients_text_en) || '';
  const labels = (p.labels_tags || []).join(' ');
  const ev = evaluate({
    title: (LANG === 'en' ? p.product_name_en || p.product_name || p.product_name_fr : p.product_name_fr || p.product_name) || T('Produit sans nom'), subtitle: (p.brands || '') + (offline ? (LANG === 'en' ? ' · offline, from this phone’s memory' : ' · hors ligne, d’après la mémoire du téléphone') : ''), img: offline ? '' : p.image_front_small_url || '',
    text, cats: p.categories_tags || [], addNums: additivesFromTags(p.additives_tags).concat(additivesFromText(text)).filter((v,i,a) => a.indexOf(v) === i),
    nova: p.nova_group ? +p.nova_group : null, bio: /organic|bio/.test(labels),
    code, nutr: {carbs: n.carbohydrates_100g, sugars: n.sugars_100g, fat: n.fat_100g, fiber: n.fiber_100g, kcal: n['energy-kcal_100g'], kcalServing: n['energy-kcal_serving'], carbsServing: n.carbohydrates_serving, iron: n.iron_100g}, source: 'produit'
  });
  ev.brand = p.brands || ''; ev.stores = p.stores || ''; ev.labels = labels;
  ev.portion = +p.serving_quantity > 0 ? +p.serving_quantity : null;
  if (!ev.portion){ ev.nutr.kcalServing = null; ev.nutr.carbsServing = null; }
  status(''); remember(ev.title, code); renderResult(ev);
}
function notFound(code){
  window.markPending(code, 'a');
  const NQ = (f, e) => LANG === 'en' ? e : f;
  $('#result-body').innerHTML = `<h2>${T('Produit inconnu')}</h2><div class="soft">${T('NOTFOUND', {c: esc(code)})}</div>
    <h3>${NQ('Chercher par son nom','Search by name')}</h3>
    <div style="display:flex;gap:8px"><input id="nf-q" type="search" style="flex:1;font:inherit;padding:10px;border-radius:12px;border:1.5px solid var(--line)" placeholder="${NQ('Ex. : Kellogg’s Special K','E.g. Kellogg’s Special K')}"><button class="btn" id="nf-go" style="margin:0">${NQ('Chercher','Search')}</button></div>
    <div id="nf-res"></div>
    <button class="btn alt" data-front="1">${NQ('📷 Photographier le devant du paquet','📷 Photograph the front of the pack')}</button>
    <h3>${NQ('Ou photographier les ingrédients','Or photograph the ingredients')}</h3>
    <button class="btn" id="nf-photo">${T('Photographier les ingrédients')}</button>
    <p class="source">${NQ('Le produit peut exister sous un autre code (autre format, autre pays). ','The product may exist under another code (other size, other country). ')}<a href="https://world.openfoodfacts.org/product/${encodeURIComponent(code)}" target="_blank" rel="noopener">${NQ('Ajouter ce produit sur Open Food Facts','Add this product to Open Food Facts')}</a> ${NQ('aide toutes les personnes qui le scanneront après vous.','helps everyone who scans it after you.')}</p>`;
  $('#result').hidden = false; document.body.classList.add('sheet-open');
  const go = async () => {
    const q = $('#nf-q').value.trim(); if (!q) return;
    const out = $('#nf-res'); out.innerHTML = `<p class="muted">${NQ('Recherche…','Searching…')}</p>`;
    try {
      const r = await fetch(`https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&json=1&page_size=12&fields=code,product_name,product_name_fr,brands,quantity`);
      const j = await r.json(), ps = (j.products || []).filter(x => x.code);
      out.innerHTML = ps.length ? '<ul class="xlist">' + ps.map(x => `<li><button class="link" data-nfc="${esc(x.code)}" style="text-align:left">${esc(x.product_name_fr || x.product_name || x.code)}<br><small class="muted">${esc([x.brands, x.quantity].filter(Boolean).join(' · '))}</small></button></li>`).join('') + '</ul>' : `<p class="muted">${NQ('Rien trouvé sous ce nom. Essayez avec la marque seule, ou photographiez les ingrédients.','Nothing found under this name. Try the brand alone, or photograph the ingredients.')}</p>`;
    } catch(e){ out.innerHTML = `<p class="muted">${NQ('Pas de connexion pour chercher.','No connection to search.')}</p>`; }
  };
  $('#nf-go').addEventListener('click', go);
  $('#nf-q').addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
  $('#nf-res').addEventListener('click', e => { const b = e.target.closest('[data-nfc]'); if (b){ $('#result').hidden = true; document.body.classList.remove('sheet-open'); lookup(b.dataset.nfc); } });
  $('#nf-photo').addEventListener('click', () => takePhoto('ing'));
}
function status(t){ $('#scan-status').textContent = t; }

/* Historique */
function remember(title, code){
  const h = store.get('historique', []).filter(x => x.code !== code);
  h.unshift({title, code}); store.set('historique', h.slice(0, 12)); renderHistory();
}
function renderHistory(){
  const h = store.get('historique', []);
  $('#history').innerHTML = h.length ? '<h3>' + T('Derniers scans') + '</h3>' + h.map(x => `<button class="chip" data-code="${esc(x.code)}">${esc(x.title)}</button>`).join('') : '';
}
$('#history').addEventListener('click', e => { const b = e.target.closest('[data-code]'); if (b) lookup(b.dataset.code); });

/* ---------- Scanner de code-barres ---------- */
let stream = null, zxing = null, scanning = false, camTimer = null;
const CAM = {facingMode: 'environment', width: {ideal: 1280}, height: {ideal: 720}};
/* La caméra reste prête 30 s après un scan : le scan suivant démarre tout de suite */
function releaseCam(){ clearTimeout(camTimer); camTimer = null; if (stream){ stream.getTracks().forEach(t => t.stop()); stream = null; } try { $('#video').srcObject = null; } catch(e){} }
async function getCam(){
  clearTimeout(camTimer); camTimer = null;
  if (stream && stream.getVideoTracks().some(t => t.readyState === 'live')) return stream;
  /* Une seule demande de caméra à la fois : le doigt posé et le bouton relâché partagent la même ouverture. */
  if (!getCam.attente) getCam.attente = navigator.mediaDevices.getUserMedia({video: CAM}).finally(() => { getCam.attente = null; });
  stream = await getCam.attente;
  return stream;
}
/* Sans détecteur intégré, on prépare la bibliothèque de lecture à l'avance */
if (!('BarcodeDetector' in window)) setTimeout(() => { if (!window.ZXing) loadScript('https://unpkg.com/@zxing/library@0.21.3/umd/index.min.js').catch(() => {}); }, 2500);
/* ---------- Appli installée depuis Google Play ou l'App Store : lecteur de code-barres natif du téléphone ----------
   Ouverture quasi immédiate. Dans le navigateur, rien ne change : on garde la caméra web ci-dessous. */
const natif = () => !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
/* Lecteur Google désactivé : dans l'appli Android, il lisait le code sans rendre la main. On garde le scanner de la version web (barre rouge), qui fonctionne partout. */
const SCANNER_GOOGLE = false;
const BS = () => SCANNER_GOOGLE && natif() && window.Capacitor.Plugins ? window.Capacitor.Plugins.BarcodeScanner : null;
async function scanNatif(){
  const s = BS(); if (!s) return false;
  try {
    if (window.Capacitor.getPlatform() === 'android'){
      const m = await s.isGoogleBarcodeScannerModuleAvailable().catch(() => ({available: true}));
      if (!m.available){ s.installGoogleBarcodeScannerModule().catch(() => {}); return false; }
    }
    const r = await s.scan({autoZoom: true});
    const c = r && r.barcodes && r.barcodes[0];
    const code = c ? String(c.rawValue || c.displayValue || '').replace(/\D/g, '') : '';
    if (!code){ status(LANG === 'en' ? 'No barcode read. Try again, or photograph the ingredient list.' : 'Aucun code-barres lu. Réessayez, ou photographiez la liste d’ingrédients.'); return true; }
    try { navigator.vibrate && navigator.vibrate(60); } catch(e){}
    track('scan-natif');
    status((LANG === 'en' ? 'Barcode read: ' : 'Code lu : ') + code);
    /* Laisse l'écran de l'appli revenir au premier plan avant de chercher le produit */
    await new Promise(ok => setTimeout(ok, 250));
    try { await lookup(code); }
    catch(err){ status((LANG === 'en' ? 'Search failed: ' : 'La recherche a échoué : ') + (err && err.message || err)); }
    return true;
  } catch(e){
    const msg = String(e && (e.message || e.code || e));
    /* Scan annulé par la personne : on ne fait rien. Autre erreur : on l'affiche, puis on passe à la caméra web. */
    if (/cancel/i.test(msg)) return true;
    status((LANG === 'en' ? 'Scanner: ' : 'Lecteur : ') + msg);
    return false;
  }
}
async function startScan(){
  if (scanning) return stopScan(true);
  if (BS() && await scanNatif()) return;
  const video = $('#video'), vf = $('#viewfinder');
  scanning = true; $('#scan-btn').textContent = T('Arrêter'); vf.classList.add('on'); vf.classList.remove('live');
  status(T('Ouverture de la caméra…'));
  /* L'animation ne démarre qu'à la première image réellement affichée par la caméra. */
  let vu = false;
  const live = () => { if (scanning && !vu){ vu = true; vf.classList.add('live'); status(T('Visez le code-barres')); } };
  const premiereImage = () => { if (video.requestVideoFrameCallback) video.requestVideoFrameCallback(() => live()); else video.addEventListener('loadeddata', live, {once: true}); setTimeout(() => { if (video.videoWidth) live(); }, 1500); };
  try {
    if ('BarcodeDetector' in window){
      const det = new BarcodeDetector({formats: ['ean_13','ean_8','upc_a','upc_e']});
      video.srcObject = await getCam(); premiereImage(); await video.play();
      const loop = async () => {
        if (!scanning) return;
        try { const c = await det.detect(video); if (c.length) return found(c[0].rawValue); } catch(e){}
        requestAnimationFrame(loop);
      };
      loop();
    } else {
      if (!window.ZXing) await loadScript('https://unpkg.com/@zxing/library@0.21.3/umd/index.min.js');
      zxing = new ZXing.BrowserMultiFormatReader();
      video.srcObject = await getCam(); premiereImage(); await video.play();
      zxing.decodeFromStream(video.srcObject, video, res => { if (res && scanning) found(res.getText()); });
    }
  } catch(e){
    stopScan(true);
    status(T("La caméra n'est pas accessible ici. Autorisez-la dans les réglages, ou tapez le code sous le code-barres."));
  }
}
function stopScan(now){
  scanning = false; $('#scan-btn').textContent = T('Scanner un code-barres'); $('#viewfinder').classList.remove('on', 'live');
  if (zxing){ try { zxing.reset(); } catch(e){} zxing = null; }
  try { $('#video').pause(); } catch(e){}
  if (now === true) releaseCam();
  else if (stream){ clearTimeout(camTimer); camTimer = setTimeout(releaseCam, 30000); }
}
function found(code){ stopScan(); try { navigator.vibrate && navigator.vibrate(60); } catch(e){} lookup(code); }
$('#scan-btn').addEventListener('click', startScan);
/* L'assiette elle-même lance le scan : c'est là que le doigt va naturellement. En Mode, elle ouvre la photo de l'étiquette. */
(function(){
  const vf = $('#viewfinder');
  const go = () => { if (uCour() === 'v' && !scanning) return $('#ing-photo-btn').click(); startScan(); };
  vf.addEventListener('click', go);
  vf.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); go(); } });
  vf.addEventListener('pointerdown', () => { if (!scanning && !BS() && uCour() !== 'v' && navigator.mediaDevices) getCam().catch(() => {}); }, {passive: true});
})();
/* La caméra commence à s'ouvrir dès que le doigt touche le bouton, avant même qu'il se lève. */
$('#scan-btn').addEventListener('pointerdown', () => { if (!scanning && !BS() && navigator.mediaDevices) getCam().catch(() => {}); }, {passive: true});
$('#code-form').addEventListener('submit', e => { e.preventDefault(); const v = $('#code').value.replace(/\D/g,''); if (v.length >= 8) lookup(v); else status(T('Un code-barres compte 8 ou 13 chiffres.')); });


/* ---------- Loupe : agrandir une étiquette avec la caméra, pour lire soi-même ----------
   Zoom de la caméra quand le téléphone le permet, sinon agrandissement de l'image. Lampe si disponible. Image figeable. */
(function(){
  const box = $('#loupe'), v = $('#loupe-video'), z = $('#loupe-zoom'), lampe = $('#loupe-lampe'), fige = $('#loupe-fige');
  if (!box || !$('#loupe-btn')) return;
  const EN = () => LANG === 'en';
  let s = null, piste = null, zoomNatif = false;
  const appliquer = () => {
    const k = +z.value;
    if (zoomNatif && piste){ const c = piste.getCapabilities(); const val = Math.min(c.zoom.max, c.zoom.min + (c.zoom.max - c.zoom.min) * (k - 1) / 4); piste.applyConstraints({advanced: [{zoom: val}]}).catch(() => {}); v.style.transform = ''; }
    else v.style.transform = 'scale(' + k + ')';
  };
  const fermer = () => { box.hidden = true; document.body.classList.remove('sheet-open'); try { v.pause(); } catch(e){} v.srcObject = null; if (s){ s.getTracks().forEach(t => t.stop()); s = null; } piste = null; };
  $('#loupe-btn').addEventListener('pointerdown', () => { if (!s && navigator.mediaDevices) navigator.mediaDevices.getUserMedia({video: {facingMode: 'environment', width: {ideal: 1920}, height: {ideal: 1080}}}).then(x => { if (!s) s = x; else x.getTracks().forEach(t => t.stop()); }).catch(() => {}); }, {passive: true});
  $('#loupe-btn').addEventListener('click', async () => {
    if (typeof stopScan === 'function' && scanning) stopScan(true);
    box.hidden = false; document.body.classList.add('sheet-open'); fige.setAttribute('aria-pressed', 'false'); fige.textContent = EN() ? 'Freeze image' : 'Figer l’image';
    try {
      if (!s) s = await navigator.mediaDevices.getUserMedia({video: {facingMode: 'environment', width: {ideal: 1920}, height: {ideal: 1080}}});
      piste = s.getVideoTracks()[0];
      const c = piste.getCapabilities ? piste.getCapabilities() : {};
      zoomNatif = !!(c.zoom && c.zoom.max > c.zoom.min);
      lampe.hidden = !c.torch; lampe.setAttribute('aria-pressed', 'false');
      v.srcObject = s; await v.play(); appliquer(); track('loupe');
    } catch(e){ fermer(); status(EN() ? 'The camera is not available here. Allow it in your settings.' : 'La caméra n’est pas accessible ici. Autorisez-la dans les réglages.'); }
  });
  z.addEventListener('input', appliquer);
  lampe.addEventListener('click', () => { const on = lampe.getAttribute('aria-pressed') !== 'true'; if (piste) piste.applyConstraints({advanced: [{torch: on}]}).then(() => lampe.setAttribute('aria-pressed', on)).catch(() => {}); });
  fige.addEventListener('click', () => { const on = fige.getAttribute('aria-pressed') !== 'true'; fige.setAttribute('aria-pressed', on); if (on){ v.pause(); fige.textContent = EN() ? 'Live again' : 'Reprendre'; } else { v.play(); fige.textContent = EN() ? 'Freeze image' : 'Figer l’image'; } });
  $('#loupe-close').addEventListener('click', fermer);
  document.addEventListener('visibilitychange', () => { if (document.hidden && !box.hidden) fermer(); });
})();
/* ---------- Lecture de texte sur photo (OCR) ---------- */

/* Prépare une photo d'étiquette pour la lecture : redimensionne, passe en gris, étire le contraste,
   et produit aussi une version noir et blanc (seuil d'Otsu) pour un second essai. Tout se fait sur le téléphone. */
async function preparerPhoto(file){
  const bmp = await createImageBitmap(file, {imageOrientation: 'from-image'}).catch(() => createImageBitmap(file));
  const max = 2200, k = Math.min(1, max / Math.max(bmp.width, bmp.height)), up = Math.max(bmp.width, bmp.height) < 1200 ? 1.8 : 1;
  const w = Math.round(bmp.width * k * up), h = Math.round(bmp.height * k * up);
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const cx = cv.getContext('2d', {willReadFrequently: true}); cx.imageSmoothingQuality = 'high'; cx.drawImage(bmp, 0, 0, w, h);
  const d = cx.getImageData(0, 0, w, h), p = d.data, g = new Uint8ClampedArray(w * h), hist = new Uint32Array(256);
  for (let i = 0, j = 0; i < p.length; i += 4, j++){ const v = (p[i] * 0.299 + p[i + 1] * 0.587 + p[i + 2] * 0.114) | 0; g[j] = v; hist[v]++; }
  /* contraste : on ignore 1 % des pixels les plus sombres et les plus clairs (reflets) */
  const n = w * h, cut = n * 0.01; let lo = 0, hi = 255, acc = 0;
  for (; lo < 255; lo++){ acc += hist[lo]; if (acc > cut) break; } acc = 0;
  for (; hi > 0; hi--){ acc += hist[hi]; if (acc > cut) break; }
  const span = Math.max(1, hi - lo);
  /* texte clair sur fond sombre : on inverse */
  let somme = 0; for (let j = 0; j < n; j++) somme += g[j]; const inverse = somme / n < 110;
  const hs = new Uint32Array(256);
  for (let i = 0, j = 0; j < n; i += 4, j++){ let v = Math.max(0, Math.min(255, ((g[j] - lo) * 255 / span) | 0)); if (inverse) v = 255 - v; g[j] = v; hs[v]++; p[i] = p[i + 1] = p[i + 2] = v; }
  cx.putImageData(d, 0, 0); const gris = cv.toDataURL('image/png');
  let sum = 0; for (let t = 0; t < 256; t++) sum += t * hs[t];
  let sB = 0, wB = 0, best = 0, seuil = 128;
  for (let t = 0; t < 256; t++){ wB += hs[t]; if (!wB) continue; const wF = n - wB; if (!wF) break; sB += t * hs[t]; const mB = sB / wB, mF = (sum - sB) / wF, v = wB * wF * (mB - mF) * (mB - mF); if (v > best){ best = v; seuil = t; } }
  for (let i = 0, j = 0; j < n; i += 4, j++){ const v = g[j] > seuil ? 255 : 0; p[i] = p[i + 1] = p[i + 2] = v; }
  cx.putImageData(d, 0, 0); const nb = cv.toDataURL('image/png');
  return {gris, nb};
}
async function ocr(file, out, msg){
  msg.textContent = T('Lecture de la photo… (la première fois, cela peut prendre une minute)');
  try {
    if (!window.Tesseract) await loadScript('https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js');
    /* Photo préparée avant lecture : taille utile (~2000 px), gris, contraste étiré, reflets atténués.
       Si la lecture est mauvaise, un second essai en noir et blanc franc. */
    const prep = await preparerPhoto(file).catch(() => null);
    const lire = img => Tesseract.recognize(img, LANG === 'en' ? 'eng' : 'fra', {logger: m => { const p = Math.round((m.progress || 0) * 100); const live = document.getElementById('ocr-live');
      const t = m.status === 'recognizing text' ? T('Lecture… {p} %', {p}) : /load/.test(m.status || '') ? (LANG === 'en' ? 'Preparing the reader… ' : 'Préparation de la lecture… ') + p + ' %' : null;
      if (t){ msg.textContent = t; if (live) live.textContent = t; } }});
    let r = await lire(prep ? prep.gris : file);
    const score = x => (x.data.confidence || 0) * (x.data.text.split(/\s+/).filter(w => /^[a-zà-ÿœæ'’-]{3,}$/i.test(w)).length + 1);
    if (prep && (r.data.confidence || 0) < 70){ try { const r2 = await lire(prep.nb); if (score(r2) > score(r)) r = r2; } catch(e){} }
    const txt = r.data.text.trim(), conf = r.data.confidence || 0;
    const words = txt.split(/[\s,;.:()]+/).filter(Boolean);
    const good = words.filter(w => /^[a-zà-ÿœæ'’-]{3,}$/i.test(w)).length / Math.max(words.length, 1);
    out.value = window.cleanOcr ? (window.cleanOcr(txt) || txt) : txt;
    msg.dataset.bad = '';
    if (conf < 60 || good < 0.5 || words.length < 2){
      msg.dataset.bad = '1';
      msg.textContent = LANG === 'en'
        ? 'The photo is hard to read. Photograph the ingredient list itself (often on the back), flat, sharp and well lit, filling the frame. For a product with a barcode, scanning it is often simpler.'
        : "La photo est difficile à lire. Photographiez la liste d'ingrédients elle-même (souvent au dos), bien à plat, nette et bien éclairée, en remplissant la photo. Pour un produit avec code-barres, le scanner est souvent plus simple.";
      return false;
    }
    msg.textContent = T("Texte lu. Corrigez-le si besoin, puis lancez l'analyse.");
    return true;
  } catch(e){ msg.textContent = T("La lecture de photo n'est pas disponible ici. Vous pouvez taper ou dicter le texte."); return false; }
}
/* Photo : on cherche d'abord un code-barres dans l'image, puis on lit le texte */
async function barcodeFromImage(file){
  try {
    if ('BarcodeDetector' in window){
      const det = new BarcodeDetector({formats: ['ean_13','ean_8','upc_a','upc_e']});
      const c = await det.detect(await createImageBitmap(file));
      if (c.length) return c[0].rawValue;
    } else {
      if (!window.ZXing) await loadScript('https://unpkg.com/@zxing/library@0.21.3/umd/index.min.js');
      const url = URL.createObjectURL(file);
      try { const r = await new ZXing.BrowserMultiFormatReader().decodeFromImageUrl(url); if (r) return r.getText(); } finally { URL.revokeObjectURL(url); }
    }
  } catch(e){}
  return null;
}
function photoHelp(){
  const en = LANG === 'en';
  $('#result-body').innerHTML = `<h2>${en ? 'Hard to read' : 'Difficile à lire'}</h2>
    <div class="soft">${en ? 'The big words on the front of a pack rarely give the ingredients, and curved or shiny bottles are hard to read.' : "Les grands mots de la face avant donnent rarement la composition, et les bouteilles arrondies ou brillantes se lisent mal."}</div>
    <p><b>${en ? 'Two simple ways:' : 'Deux façons simples :'}</b></p>
    <p>${en ? '1. Scan the barcode: it holds the full list of ingredients.' : '1. Scanner le code-barres : il contient toute la composition.'}</p>
    <button class="btn" id="help-scan">${en ? 'Scan the barcode' : 'Scanner le code-barres'}</button>
    <p>${en ? '2. Or photograph the ingredient list itself, often on the back: flat, sharp, well lit, filling the frame.' : "2. Ou photographier la liste d'ingrédients elle-même, souvent au dos : bien à plat, nette, bien éclairée, en remplissant la photo."}</p>
    <button class="btn alt" id="help-photo">${en ? 'Take another photo' : 'Reprendre une photo'}</button>`;
  $('#result').hidden = false; document.body.classList.add('sheet-open');
  $('#help-scan').addEventListener('click', () => { $('#result').hidden = true; document.body.classList.remove('sheet-open'); window.scrollTo({top: 0, behavior: 'smooth'}); startScan(); });
  $('#help-photo').addEventListener('click', () => takePhoto('ing'));
}
function busySheet(title){
  $('#result-body').innerHTML = `<h2>${title}</h2><div class="soft"><b id="ocr-live">${LANG === 'en' ? 'Reading the photo…' : 'Lecture de la photo…'}</b><br><span class="muted">${LANG === 'en' ? 'The first time, this can take up to a minute. Keep the app open.' : "La première fois, cela peut prendre jusqu'à une minute. Gardez l'appli ouverte."}</span></div>`;
  $('#result').hidden = false; document.body.classList.add('sheet-open');
}
function closeSheet(){ $('#result').hidden = true; document.body.classList.remove('sheet-open'); }
async function handleIngPhoto(f){
  if (!f) return;
  track('photo-ingredients');
  busySheet(LANG === 'en' ? 'Reading the photo' : 'Lecture de la photo');
  const code = await barcodeFromImage(f);
  if (code){ closeSheet(); return lookup(code); }
  $('#ing-panel').open = true;
  const ok = await ocr(f, $('#ing-text'), $('#ing-msg'));
  closeSheet();
  const pf = pendingFresh();
  if (ok && pf && MEMBRE.peut('membre')){
    const en = LANG === 'en';
    const m = {u: pf.u, title: pf.title || pf.name || (en ? 'Photographed product' : 'Produit photographié'), img: pf.img || pf.front || await thumbOf(f), text: $('#ing-text').value, d: Date.now()};
    memoSave(pf.code, m); PENDING = null; track('produit-memorise');
    showMemo(pf.code, m);
    status(en ? 'Remembered: this product will be recognised at the next scan.' : 'Mémorisé : ce produit sera reconnu au prochain scan.');
    return;
  }
  if (ok) analyseIngredients();
  else if ($('#ing-msg').dataset.bad) photoHelp();
  else { try { $('#ing-panel').scrollIntoView({behavior: 'smooth', block: 'start'}); } catch(err){} }
}
async function handleMenuPhoto(f){
  if (!f) return;
  busySheet(LANG === 'en' ? 'Reading the menu' : 'Lecture du menu');
  const ok = await ocr(f, $('#menu-text'), $('#menu-msg'));
  closeSheet();
  if (ok) analyseMenu($('#menu-text').value);
}
$('#ing-photo').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; handleIngPhoto(f); });

/* Appareil photo intégré : la photo se prend sans quitter l'appli
   (sur Android, quitter l'appli pour l'appareil photo la fait parfois redémarrer et la photo est perdue) */
let snapStream = null, snapTarget = 'ing';
function closeSnap(){
  if (snapStream){ snapStream.getTracks().forEach(t => t.stop()); snapStream = null; }
  const o = document.getElementById('snap'); if (o) o.remove();
  document.body.classList.remove('sheet-open');
}
async function takePhoto(target){
  snapTarget = target || 'ing';
  closeSheet(); stopScan(true);
  const input = snapTarget === 'menu' ? $('#menu-photo') : snapTarget === 'front' ? frontInput() : $('#ing-photo');
  if (!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia)) return input.click();
  const en = LANG === 'en';
  const o = document.createElement('div'); o.id = 'snap';
  o.innerHTML = `<video playsinline muted autoplay></video>
    <p class="snap-hint">${snapTarget === 'front' ? (en ? 'Frame the brand and product name on the front of the pack' : 'Cadrez la marque et le nom du produit, sur le devant du paquet') : snapTarget === 'menu' ? (en ? 'Frame the menu, flat and well lit' : 'Cadrez la carte, à plat et bien éclairée') : (en ? 'Frame the ingredient list, flat and well lit' : "Cadrez la liste d'ingrédients, à plat et bien éclairée")}</p>
    <div class="snap-bar"><button class="snap-alt" data-s="cancel">${en ? 'Cancel' : 'Annuler'}</button><button class="snap-shot" data-s="shot" aria-label="${en ? 'Take the photo' : 'Prendre la photo'}"></button><button class="snap-alt" data-s="gal">${en ? 'Gallery' : 'Galerie'}</button></div>`;
  document.body.appendChild(o); document.body.classList.add('sheet-open');
  o.addEventListener('click', async e => {
    const b = e.target.closest('[data-s]'); if (!b) return;
    if (b.dataset.s === 'cancel') return closeSnap();
    if (b.dataset.s === 'gal'){ closeSnap(); return input.click(); }
    const v = o.querySelector('video'); if (!v.videoWidth) return;
    const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight;
    c.getContext('2d').drawImage(v, 0, 0);
    try { navigator.vibrate && navigator.vibrate(40); } catch(err){}
    c.toBlob(blob => { closeSnap(); if (snapTarget === 'menu') handleMenuPhoto(blob); else if (snapTarget === 'front') handleFrontPhoto(blob); else handleIngPhoto(blob); }, 'image/jpeg', 0.92);
  });
  try {
    snapStream = await navigator.mediaDevices.getUserMedia({video: {facingMode: 'environment', width: {ideal: 1920}, height: {ideal: 1080}}});
    const v = o.querySelector('video'); v.srcObject = snapStream; await v.play();
  } catch(e){ closeSnap(); input.click(); }
}
window.takePhoto = takePhoto;


/* ---------- Mémoire du téléphone : un produit photographié une fois est reconnu ensuite ---------- */
let PENDING = null;
window.markPending = (code, u, title = '', img = '') => { if (code) PENDING = {code: String(code), u: u || (window.EXT ? EXT.u : 'a'), title, img, t: Date.now()}; };
const pendingFresh = () => PENDING && Date.now() - PENDING.t < 30 * 60 * 1000 ? PENDING : null;
const memoAll = () => store.get('memo_produits', {});
function memoGet(code){ return memoAll()[String(code)] || null; }
function memoSave(code, m){ const all = memoAll(); all[String(code)] = m; const ks = Object.keys(all); if (ks.length > 400) delete all[ks[0]]; store.set('memo_produits', all); }
function memoForget(code){ const all = memoAll(); delete all[String(code)]; store.set('memo_produits', all); }
window.memoForget = memoForget;
function thumbOf(blob){
  return new Promise(res => {
    try {
      const url = URL.createObjectURL(blob), im = new Image();
      im.onload = () => { const k = 220 / Math.max(im.width, im.height), c = document.createElement('canvas'); c.width = Math.round(im.width * k); c.height = Math.round(im.height * k); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', 0.7)); };
      im.onerror = () => res(''); im.src = url;
    } catch(e){ res(''); }
  });
}
function showMemo(code, m){
  const en = LANG === 'en';
  const when = new Date(m.d || Date.now()).toLocaleDateString(en ? 'en-GB' : 'fr-FR');
  const sub = (m.b ? m.b + ' · ' : '') + (en ? 'Remembered on this phone (' + when + ')' : 'Mémorisé sur ce téléphone (' + when + ')');
  if (m.u === 'a'){
    renderResult(evaluate({code, title: m.title, subtitle: sub, img: m.img || '', text: m.text, addNums: additivesFromText(m.text), source: 'texte'}));
  } else if (window.EXT && (m.u === 'c' || m.u === 'm') && EXT.analyse){
    EXT.analyse({title: m.title, subtitle: sub, img: m.img || '', text: m.text, code, u: m.u});
  } else if (window.MODE){
    MODE.analyseText(m.u, m.text);
  }
  setTimeout(() => {
    const body = $('#result-body'); if (!body || $('#result').hidden) return;
    const d = document.createElement('div'); d.className = 'soft'; d.style.marginTop = '12px';
    d.innerHTML = `${en ? 'This composition comes from your own photo.' : 'Cette composition vient de votre propre photo.'} <button class="link" data-memore="${esc(code)}">${en ? 'Take a new photo' : 'Reprendre la photo'}</button> · <button class="link" data-memodel="${esc(code)}">${en ? 'Forget this product' : 'Oublier ce produit'}</button>`;
    body.appendChild(d);
  }, 50);
}
document.addEventListener('click', e => {
  const r = e.target.closest('[data-memore]'), x = e.target.closest('[data-memodel]');
  if (r){ const m = memoGet(r.dataset.memore); window.markPending(r.dataset.memore, m && m.u, m && m.title, m && m.img); takePhoto('ing'); }
  if (x){ memoForget(x.dataset.memodel); closeSheet(); status(LANG === 'en' ? 'Product forgotten.' : 'Produit oublié.'); }
});

/* ---------- Retrouver un produit par la photo de sa face avant ou par son nom ---------- */
function frontInput(){
  let i = document.getElementById('front-photo');
  if (!i){ i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; i.hidden = true; i.id = 'front-photo'; document.body.appendChild(i);
    i.addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; handleFrontPhoto(f); }); }
  return i;
}
const NAME_BASES = {a: 'https://world.openfoodfacts.org', c: 'https://world.openbeautyfacts.org', m: 'https://world.openproductsfacts.org', v: 'https://world.openproductsfacts.org', n: 'https://world.openpetfoodfacts.org'};
function curU(){ return window.EXT ? EXT.u : 'a'; }
async function handleFrontPhoto(f){
  if (!f) return;
  track('photo-face');
  busySheet(LANG === 'en' ? 'Reading the front of the pack' : 'Lecture du devant du paquet');
  const code = await barcodeFromImage(f);
  if (code){ closeSheet(); return lookup(code); }
  const pf = pendingFresh(); if (pf){ pf.front = await thumbOf(f); }
  let q = '';
  try {
    if (!window.Tesseract) await loadScript('https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js');
    const live = document.getElementById('ocr-live');
    const r = await Tesseract.recognize(f, LANG === 'en' ? 'eng' : 'fra', {logger: m => { const p = Math.round((m.progress || 0) * 100); const el = document.getElementById('ocr-live'); if (el) el.textContent = (m.status === 'recognizing text' ? (LANG === 'en' ? 'Reading… ' : 'Lecture… ') : (LANG === 'en' ? 'Preparing… ' : 'Préparation… ')) + p + ' %'; }});
    const lines = (r.data.lines || []).map(l => ({h: (l.bbox.y1 - l.bbox.y0), t: l.text.replace(/[^A-Za-zÀ-ÿ0-9'’&+ -]/g, ' ').replace(/\s+/g, ' ').trim()}))
      .filter(l => (l.t.match(/[A-Za-zÀ-ÿ]/g) || []).length >= 3);
    lines.sort((a, b) => b.h - a.h);
    q = lines.slice(0, 3).map(l => l.t.split(' ').filter(w => w.replace(/[^A-Za-zÀ-ÿ]/g, '').length >= 2).join(' ')).filter(Boolean).join(' ').split(' ').slice(0, 7).join(' ');
  } catch(e){}
  if (pf && q && !pf.title) pf.name = q;
  openNameSearch(q, true);
}
function openNameSearch(q, auto){
  const en = LANG === 'en', u = curU();
  $('#result-body').innerHTML = `<h2>${en ? 'Find the product by its name' : 'Retrouver le produit par son nom'}</h2>
    <div class="soft">${auto ? (en ? 'Here is what we read on the pack. Correct it if needed (brand + product name), then choose the right product.' : "Voici ce que nous avons lu sur le paquet. Corrigez si besoin (la marque, puis le nom du produit), puis choisissez le bon produit.") : (en ? 'Type the brand and the product name.' : 'Tapez la marque et le nom du produit.')}</div>
    <div style="display:flex;gap:8px;margin-top:10px"><input id="ns-q" type="search" style="flex:1;font:inherit;padding:10px;border-radius:12px;border:1.5px solid var(--line)" value="${esc(q || '')}" placeholder="${en ? 'E.g. brand and product name' : 'Ex. : marque et nom du produit'}"><button class="btn" id="ns-go" style="width:auto;margin:0">${en ? 'Search' : 'Chercher'}</button></div>
    <div id="ns-res"></div>
    <button class="btn alt" id="ns-photo">${en ? 'Photograph the front again' : 'Reprendre la photo du devant'}</button>`;
  $('#result').hidden = false; document.body.classList.add('sheet-open');
  const go = async () => {
    const v = $('#ns-q').value.trim(); if (!v) return;
    const out = $('#ns-res'); out.innerHTML = `<p class="muted">${en ? 'Searching…' : 'Recherche…'}</p>`;
    try {
      const r = await fetch(`${NAME_BASES[u] || NAME_BASES.a}/cgi/search.pl?search_terms=${encodeURIComponent(v)}&search_simple=1&json=1&page_size=15&fields=code,product_name,product_name_fr,brands,quantity,image_front_small_url`);
      const j = await r.json(), ps = (j.products || []).filter(x => x.code);
      out.innerHTML = ps.length ? '<ul class="xlist">' + ps.map(x => `<li><button class="link" data-nsc="${esc(x.code)}" style="text-align:left;display:flex;gap:10px;align-items:center">${x.image_front_small_url ? `<img src="${esc(x.image_front_small_url)}" alt="" style="width:44px;height:44px;object-fit:contain;border-radius:8px;background:#fff">` : ''}<span>${esc(x.product_name_fr || x.product_name || x.code)}<br><small class="muted">${esc([x.brands, x.quantity].filter(Boolean).join(' · '))}</small></span></button></li>`).join('') + '</ul>'
        : `<p class="muted">${en ? 'Nothing found. Try the brand alone, or photograph the ingredient list.' : 'Rien trouvé. Essayez avec la marque seule, ou photographiez la liste d’ingrédients.'}</p><button class="btn" data-photo="1">${en ? 'Photograph the ingredients' : 'Photographier les ingrédients'}</button>`;
    } catch(e){ out.innerHTML = `<p class="muted">${en ? 'No connection to search.' : 'Pas de connexion pour chercher.'}</p>`; }
  };
  $('#ns-go').addEventListener('click', go);
  $('#ns-q').addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
  $('#ns-res').addEventListener('click', e => { const b = e.target.closest('[data-nsc]'); if (b){ closeSheet(); lookup(b.dataset.nsc); } });
  $('#ns-photo').addEventListener('click', () => takePhoto('front'));
  if (q) go();
}
window.openNameSearch = openNameSearch;
window.appLookup = lookup;
document.addEventListener('click', e => { const b = e.target.closest('[data-front]'); if (b){ e.preventDefault(); takePhoto('front'); } });

$('#ing-photo-btn').addEventListener('click', () => takePhoto('ing'));
$('#menu-photo-btn').addEventListener('click', () => takePhoto('menu'));
/* Quand l'appli passe en arrière-plan, on libère la caméra */
document.addEventListener('visibilitychange', () => { if (document.hidden){ stopScan(true); closeSnap(); } });
function analyseIngredients(){
  const text = $('#ing-text').value; if (!text.trim()) return;
  track('analyse-texte');
  if (window.EXT && EXT.u !== 'a') return EXT.analyseText(text);
  let t = norm(text), extra = [];
  /* Un nom de plat tapé (« galette complète ») est développé en ingrédients ; une vraie liste d'ingrédients (avec des virgules) ne l'est pas. */
  if ((text.match(/,/g) || []).length < 2) for (const x of DKW){ if (x.re.test(t)){ extra.push(x.d.i); t = t.replace(x.re, ' '); } }
  const short = text.trim().replace(/\s+/g, ' ');
  renderResult(evaluate({title: short.length > 48 ? short.slice(0, 46) + '…' : short, subtitle: T('Analyse du texte'), text: text + (extra.length ? ', ' + extra.join(', ') : ''), addNums: additivesFromText(text), source: 'texte'}));
}
$('#ing-go').addEventListener('click', analyseIngredients);

/* ---------- Menus et plats ---------- */
function analyseMenu(text){
  const lines = text.split(/\n|;|•|·/).map(s => s.trim()).filter(s => s.length > 2);
  const items = [];
  lines.forEach(line => {
    let t = norm(line); const dishes = [];
    for (const x of DKW){ if (x.re.test(t) && !dishes.includes(x.d)){ dishes.push(x.d); t = t.replace(x.re, ' '); } }
    if (dishes.length) items.push({label: line, d: {n: dishes.map(d => d.n).join(' + '), i: dishes.map(d => d.i).join(', '), q: dishes.flatMap(d => d.q)}, text: dishes.map(d => d.i).join(', ') + ', ' + line});
    else if (findFoods(line).length) items.push({label: line, d: null, text: line});
  });
  if (!items.length){ $('#menu-out').innerHTML = `<div class="soft">${T('Aucun plat reconnu. Essayez de décrire le plat avec ses ingrédients : « poulet, riz, courgettes ».')}</div>`; return; }
  const evs = items.map(it => {
    const ev = evaluate({title: it.d ? it.d.n : it.label, subtitle: it.d ? T('Recette probable : {i}. Chaque restaurant a la sienne.', {i: LANG === 'en' ? it.d.n : it.d.i}) : T("D'après la description"), text: it.text, source: 'plat', questions: (it.d ? it.d.q : []).concat(WAITER_QUESTIONS.slice(0, 2))});
    if (LANG === 'en' && it.d) ev.subtitle = T('Recette probable : {i}. Chaque restaurant a la sienne.', {i: ev.foods.map(f => f.n).join(', ').toLowerCase()});
    const worst = Math.max(...actifs().map(p => personVerdict(ev, p).worst ?? 0));
    return {ev, worst, label: it.label};
  }).sort((a, b) => a.worst - b.worst);
  window._menu = evs;
  const ok = evs.filter(e => e.worst <= 1).length;
  $('#menu-out').innerHTML = `<div class="menu-sum ${ok ? 'vert' : 'orange'}"><b>${ok ? (ok > 1 ? T('{n} plats semblent possibles', {n: ok}) : T('1 plat semble possible')) : T('Aucun plat ne semble simple')}</b><span>${T(people.length > 1 ? 'pour toute la tablée' : 'pour vous')}${T(', sous réserve des questions au serveur.')}</span></div>
    <ul class="menu-list">${evs.map((e, i) => `<li><button data-i="${i}">${dot(e.worst)}<span><b>${esc(e.ev.title)}</b><small>${esc(e.label)}</small></span></button></li>`).join('')}</ul>
    <details><summary>${T('Questions utiles dans tout restaurant')}</summary><ul class="qs">${WAITER_QUESTIONS.map(q => `<li>${esc(q)}</li>`).join('')}</ul></details>
    <p class="source">${esc(SOURCE)}</p>`;
}
$('#menu-out').addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) renderResult(window._menu[+b.dataset.i].ev); });
$('#menu-go').addEventListener('click', () => analyseMenu($('#menu-text').value));
$('#menu-photo').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; handleMenuPhoto(f); });

/* Dictée vocale */
document.querySelectorAll('[data-dictate]').forEach(btn => {
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR){ btn.hidden = true; return; }
  btn.addEventListener('click', () => {
    const target = $(btn.dataset.dictate), r = new SR();
    r.lang = LANG === 'en' ? 'en-GB' : 'fr-FR'; r.interimResults = false;
    btn.classList.add('on');
    r.onresult = ev => { target.value = (target.value ? target.value + '\n' : '') + ev.results[0][0].transcript; };
    r.onend = () => btn.classList.remove('on');
    try { r.start(); } catch(e){ btn.classList.remove('on'); }
  });
});

/* ---------- Analyse à la voix : 4e façon d'analyser, visible sur l'écran principal ----------
   Si la reconnaissance vocale du navigateur n'est pas disponible (fréquent sur iPhone quand l'appli est
   installée sur l'écran d'accueil), on ouvre la zone de texte : le micro du clavier du téléphone prend le relais. */
(function(){
  const btn = $('#voice-btn'); if (!btn) return;
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const EN = () => LANG === 'en';
  const label = $('#t-voice'), base = () => EN() ? 'Say a food or the ingredients' : 'Dire un aliment ou des ingrédients';
  const clavier = (raison) => {
    btn.classList.remove('on'); label.textContent = base();
    $('#ing-panel').open = true; const ta = $('#ing-text'); ta.focus();
    try { $('#ing-panel').scrollIntoView({behavior: 'smooth', block: 'center'}); } catch(e){}
    $('#scan-status').textContent = (raison ? raison + ' ' : '') + (EN() ? 'Tap the microphone on your keyboard to dictate, then “Analyse”.' : 'Touchez le micro de votre clavier pour dicter, puis « Analyser ».');
  };
  btn.addEventListener('click', () => {
    if (!SR) return clavier('');
    let r; try { r = new SR(); } catch(e){ return clavier(''); }
    r.lang = EN() ? 'en-GB' : 'fr-FR'; r.interimResults = false; r.maxAlternatives = 1;
    const st = $('#scan-status'); let demarre = false, ok = false;
    btn.classList.add('on'); label.textContent = EN() ? '● Listening… speak now' : '● Je vous écoute… parlez';
    st.textContent = EN() ? 'Say a food, a product or its ingredients.' : 'Dites un aliment, un produit ou ses ingrédients.';
    r.onstart = () => { demarre = true; };
    r.onresult = ev => {
      ok = true; const t = ev.results[0][0].transcript;
      $('#ing-panel').open = true; $('#ing-text').value = t;
      st.textContent = (EN() ? 'Heard: ' : 'Entendu : ') + t;
      track('voix-analyse'); $('#ing-go').click();
    };
    r.onerror = ev => {
      const e = ev && ev.error;
      if (e === 'not-allowed' || e === 'service-not-allowed') return clavier(EN() ? 'The microphone is not allowed here.' : 'Le micro n’est pas autorisé ici.');
      if (e === 'no-speech') { st.textContent = EN() ? 'I heard nothing. Tap again and speak.' : 'Je n’ai rien entendu. Touchez à nouveau et parlez.'; return; }
      return clavier(EN() ? 'Voice recognition is not available.' : 'La reconnaissance vocale n’est pas disponible.');
    };
    r.onend = () => { btn.classList.remove('on'); label.textContent = base(); };
    try { r.start(); } catch(e){ return clavier(''); }
    setTimeout(() => { if (!demarre && !ok){ try { r.abort(); } catch(e){} clavier(EN() ? 'Voice recognition did not start.' : 'La reconnaissance vocale n’a pas démarré.'); } }, 2500);
  });
})();

/* ---------- Recherche d'aliments frais ---------- */
function renderSearch(){
  const q = norm($('#search').value).trim();
  const list = FOODS.filter(f => !q || norm(f.n + ' ' + f.k.join(' ')).includes(q)).slice(0, 60);
  $('#food-list').innerHTML = list.map(f => {
    const ev = evaluate({title: f.n, rawFood: f, source: 'aliment'});
    return `<li><button data-f="${esc(f.id)}">${dot(personVerdict(ev, cible()).worst)}<span><b>${esc(f.n)}</b><small>${esc(f.g)}</small></span></button></li>`;
  }).join('') || '<li class="soft">' + T('Aucun aliment trouvé. Il sera ajouté dans une prochaine version.') + '</li>';
}
$('#search').addEventListener('input', renderSearch);
$('#food-list').addEventListener('click', e => {
  const b = e.target.closest('[data-f]'); if (!b) return;
  const f = FOODS.find(x => x.id === b.dataset.f);
  renderResult(evaluate({title: f.n, subtitle: f.g + T(' · aliment brut'), rawFood: f, source: 'aliment'}));
});


/* ---------- Panier de la tablée ---------- */
const BL = (f, e) => LANG === 'en' ? e : f;
let basket = store.get('panier', []);
const saveBasket = () => store.set('panier', basket);
const FAM = {leg: BL('Légume','Vegetable'), prot: BL('Protéine','Protein'), fec: BL('Féculent','Starch'), fruit: BL('Fruit','Fruit'), autre: BL('Autre','Other')};
function family(ev){
  const c = (ev.cats || []).join(' ');
  if (/en:(meats|fishes|seafood|eggs|poultry|hams|cheeses)/.test(c)) return 'prot';
  if (/en:(pastas|rices|breads|cereals-and-potatoes|cereal-grains|potatoes|flours)/.test(c)) return 'fec';
  if (/en:(fresh-vegetables|vegetables|frozen-vegetables)/.test(c)) return 'leg';
  if (/en:(fruits|fresh-fruits)/.test(c)) return 'fruit';
  const f = (ev.foods || [])[0]; if (!f) return 'autre';
  if (['Pomme de terre','Patate douce'].includes(f.id) || f.gid === 'Céréales') return 'fec';
  if (f.gid === 'Légumes') return 'leg';
  if (['Viandes','Poissons','Œufs et laitages','Légumineuses'].includes(f.gid)) return 'prot';
  if (f.gid === 'Fruits') return 'fruit';
  return 'autre';
}
function basketAdd(ev){
  const args = Object.assign({}, ev.args); delete args.img;
  basket.push({id: 'b' + Date.now() + Math.random().toString(36).slice(2, 5), t: ev.title, fam: family(ev), bio: !!ev.bio, args});
  saveBasket(); renderBasket();
}
function basketAddText(text){
  text.split(/\n|,|;/).map(s => s.trim()).filter(s => s.length > 1).forEach(line => {
    const bio = /\b(bio|organic)\b/i.test(line), clean = line.replace(/\b(bio|organic)\b/ig, '').trim();
    const foods = findFoods(clean);
    const ev = foods.length === 1 ? evaluate({title: clean, rawFood: foods[0], source: 'aliment', bio}) : evaluate({title: clean, text: clean, source: 'texte', bio});
    basketAdd(ev);
  });
}
function renderBasket(){
  const box = $('#panier'); if (!box) return;
  let h = `<h3>${BL('Mon panier','My basket')}</h3><p class="muted" style="font-size:14px">${BL("Scannez en rayon puis « Garder dans le panier », ajoutez depuis l'onglet Aliments, ou écrivez et dictez ici. Le panier dit pour qui vous avez de quoi faire un repas.","Scan in the shop then “Keep in the basket”, add from the Foods tab, or type and dictate here. The basket shows who you can make a meal for.")}</p>
    <div class="row"><textarea id="basket-text" style="min-height:70px" placeholder="${BL('Ex. : courgettes bio, poulet, riz','E.g. organic courgettes, chicken, rice')}"></textarea><button class="mic" id="basket-mic" aria-label="${BL('Dicter','Dictate')}"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg></button></div>
    <button class="btn alt" id="basket-go">${BL('Ajouter au panier','Add to basket')}</button>`;
  if (!basket.length){ box.innerHTML = h + `<div class="soft">${BL("Votre panier est vide pour l'instant.",'Your basket is empty for now.')}</div>`; return; }
  const evs = basket.map(it => ({it, ev: evaluate(it.args)}));
  h += `<ul class="table-list">` + evs.map(({it, ev}) => `<li style="display:block"><div style="display:flex;justify-content:space-between;gap:8px;align-items:center"><b>${esc(it.t)}</b><button class="link" data-bdel="${it.id}">${BL('Retirer','Remove')}</button></div>
    <div class="tags"><em>${FAM[it.fam]}</em> <button class="link tol" data-bbio="${it.id}">${it.bio ? BL('Bio ✓','Organic ✓') : BL('Non bio','Not organic')}</button></div>
    ${(() => { const d = actifs().map(p => ({p, r: tasteHits(ev, p)})).filter(x => x.r.dislike.length); return d.length ? `<p class="muted" style="margin:4px 0 0;font-size:13px">${esc(d.map(x => x.p.name + ' ' + GL('n’aime pas : ','dislikes: ') + x.r.dislike.join(', ')).join(' · '))}</p>` : ''; })()}
    <div style="display:flex;flex-wrap:wrap;gap:4px 14px;margin-top:4px">${actifs().map(p => `<span style="display:inline-flex;gap:6px;align-items:center;font-size:14px">${dot(personVerdict(ev, p).worst)}${esc(p.name)}</span>`).join('')}</div></li>`).join('') + `</ul>`;
  /* Bilan : de quoi faire un repas, personne par personne */
  h += `<h3>${BL('De quoi faire un repas ?','Enough for a meal?')}</h3><ul class="table-list">` + actifs().map(p => {
    const ok = {}; evs.forEach(({it, ev}) => { const w = personVerdict(ev, p).worst; if (w == null || w <= 1) ok[it.fam] = true; });
    const meal = ok.prot && ok.leg;
    const miss = ['prot','leg','fec'].filter(f => !ok[f]).map(f => FAM[f].toLowerCase());
    const prof = p.profiles.map(x => PROFILES[x].n).join(', ');
    return `<li>${dot(meal ? 0 : ok.prot || ok.leg ? 1 : 3)}<div><b>${esc(p.name)}</b>${prof ? ` <small style="display:inline">· ${esc(prof)}</small>` : ''}<p class="muted" style="margin:2px 0 0;font-size:14px">${meal ? BL('De quoi faire un repas','Enough for a meal') + (ok.fec ? '' : BL(' (sans féculent adapté)',' (no suitable starch)')) : BL('Il manque : ','Missing: ') + esc(miss.join(', '))}</p></div></li>`;
  }).join('') + actifs().filter(hasTsa).map(p => {
    const found = [...new Set(evs.flatMap(({ev}) => sensFor(ev, p).safe))];
    return `<li>${dot(found.length ? 0 : 1)}<div><b>${esc(p.name)}</b> <small style="display:inline">· ${BL('aliments sûrs','safe foods')}</small><p class="muted" style="margin:2px 0 0;font-size:14px">${found.length ? esc(found.join(', ')) : BL('Aucun aliment sûr dans le panier pour l’instant','No safe food in the basket yet')}</p></div></li>`;
  }).join('') + `</ul><p class="source">${BL("Estimation par familles d'aliments, d'après les produits gardés et les profils de chacun. Un produit convient s'il est vert ou jaune pour la personne.","Estimated from food families, the kept products and each person's profiles. A product suits someone if it is green or yellow for them.")}</p>
    <button class="link" id="basket-clear">${BL('Vider le panier','Empty the basket')}</button>`;
  box.innerHTML = h;
}
document.addEventListener('click', e => {
  const b = e.target.closest('#panier button'); if (!b) return;
  if (b.id === 'basket-go'){ const v = $('#basket-text').value; if (v.trim()) basketAddText(v); return; }
  if (b.id === 'basket-clear'){ basket = []; saveBasket(); renderBasket(); return; }
  if (b.id === 'basket-mic'){
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition; if (!SR) return;
    const r = new SR(); r.lang = LANG === 'en' ? 'en-GB' : 'fr-FR'; b.classList.add('on');
    r.onresult = ev => { const t = $('#basket-text'); t.value = (t.value ? t.value + ', ' : '') + ev.results[0][0].transcript; };
    r.onend = () => b.classList.remove('on'); try { r.start(); } catch(err){ b.classList.remove('on'); }
    return;
  }
  if (b.dataset.bdel){ basket = basket.filter(x => x.id !== b.dataset.bdel); saveBasket(); renderBasket(); return; }
  if (b.dataset.bbio){ const it = basket.find(x => x.id === b.dataset.bbio); if (it){ it.bio = !it.bio; it.args.bio = it.bio; saveBasket(); renderBasket(); } }
});


/* ---------- Mes produits de confiance et liste à partager ---------- */
const SL = (f, e) => LANG === 'en' ? e : f;
let trusted = store.get('confiance', []);
let friends = store.get('listes_amis', []);
const saveTrusted = () => store.set('confiance', trusted);
const saveFriends = () => store.set('listes_amis', friends);
const isTrusted = code => trusted.some(x => x.c === code);
const friendsWith = code => friends.filter(f => (f.items || []).some(x => x.c === code)).map(f => f.n);
function toggleTrust(ev){
  if (!ev || !ev.code) return;
  if (isTrusted(ev.code)) trusted = trusted.filter(x => x.c !== ev.code);
  else trusted.push({c: ev.code, t: ev.title, b: ev.brand || ''});
  saveTrusted(); renderShare();
}
const b64e = s => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64d = s => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))));
function shareData(withAvoid){
  const avoid = withAvoid && window.EXT && EXT.mineLabels ? EXT.mineLabels() : [];
  const g = me().gout || {};
  const tastes = document.querySelector('#share-taste') && $('#share-taste').checked;
  return {n: me().name, items: trusted.map(x => ({c: x.c, t: x.t, b: x.b})), free: store.get('confiance_libre', []), avoid, dislike: tastes ? (g.dislike || []) : [], like: tastes ? (g.like || []) : []};
}
function shareText(d){
  const base = location.origin + location.pathname;
  const lines = [SL(`Pour me recevoir à table, ${d.n} :`, `To have me over for a meal, ${d.n}:`), ''];
  if (d.items.length || d.free.length){
    lines.push(SL('Mes produits de confiance :', 'My trusted products:'));
    d.items.forEach(x => lines.push('- ' + x.t + (x.b ? ', ' + x.b : '') + ' (code ' + x.c + ')'));
    d.free.forEach(x => lines.push('- ' + x));
  }
  if (d.avoid.length){ lines.push('', SL('Ce que j’évite :', 'What I avoid:')); d.avoid.forEach(x => lines.push('- ' + x)); }
  if ((d.dislike || []).length) lines.push('', SL('Ce que je n’aime pas : ', 'What I don’t like: ') + d.dislike.join(', '));
  if ((d.like || []).length) lines.push(SL('Ce que j’aime : ', 'What I like: ') + d.like.join(', '));
  lines.push('', SL('Avec l’appli, scannez en rayon : elle confirme si c’est le bon produit.', 'With the app, scan in the shop: it confirms whether it is the right product.'), base + '#liste=' + b64e(JSON.stringify(d)));
  return lines.join('\n');
}
function renderShare(){
  const box = $('#partage'); if (!box) return;
  const free = store.get('confiance_libre', []);
  let h = `<h3>${SL('Ma liste à partager','My list to share')}</h3><p class="muted" style="font-size:14px">${SL('Pour un repas chez des amis : vos produits de confiance, marque comprise. Ajoutez-les depuis un résultat de scan, ou écrivez-les ici. Ce sont aussi les seuls produits utilisés pour préparer les courses des recettes.','For a meal at friends’: your trusted products, brand included. Add them from a scan result, or type them here. They are also the only products used to prepare your recipes’ shopping.')}</p>`;
  h += trusted.length || free.length ? '<ul class="table-list">' + trusted.map(x => `<li style="justify-content:space-between"><span><b>${esc(x.t)}</b>${x.b ? ` <small style="display:inline">· ${esc(x.b)}</small>` : ''}</span><button class="link" data-tdel="${esc(x.c)}">${SL('Retirer','Remove')}</button></li>`).join('') + free.map((x, i) => `<li style="justify-content:space-between"><span>${esc(x)}</span><button class="link" data-fdel="${i}">${SL('Retirer','Remove')}</button></li>`).join('') + '</ul>' : `<div class="soft">${SL('Aucun produit de confiance pour l’instant.','No trusted product yet.')}</div>`;
  h += `<div class="row"><input type="text" id="free-item" placeholder="${SL('Ex. : huile d’olive Émile Noël, fruitée','E.g. Émile Noël olive oil, fruity')}" aria-label="${SL('Ajouter un produit','Add a product')}"><button class="btn alt" id="free-add" style="width:auto;padding:0 18px;margin:0">${SL('Ajouter','Add')}</button></div>
    <label class="check"><input type="checkbox" id="share-avoid"><span>${SL('Joindre ce que j’évite (ma liste de sensibilités)','Include what I avoid (my sensitivities list)')}<small>${SL('À vous de choisir : ce sont des informations personnelles.','Your choice: this is personal information.')}</small></span></label>
    <label class="check"><input type="checkbox" id="share-taste" checked><span>${SL('Joindre mes goûts (j’aime, je n’aime pas)','Include my tastes (likes, dislikes)')}</span></label>
    <button class="btn" id="share-go">${SL('Partager ma liste','Share my list')}</button><div id="share-out"></div>
    <button class="btn alt" data-kitopen="1">${SL('🧴 Partager aussi mon petit kit corps et maison','🧴 Also share my body & home kit')}</button>`;
  if (friends.length) h += `<h3>${SL('Listes reçues','Lists received')}</h3><ul class="table-list">` + friends.map((f, i) => `<li style="display:block"><div style="display:flex;justify-content:space-between;gap:8px"><b>${esc(f.n)}</b><button class="link" data-frdel="${i}">${SL('Retirer','Remove')}</button></div><p class="muted" style="margin:4px 0 0;font-size:14px">${esc((f.items || []).map(x => x.t + (x.b ? ' (' + x.b + ')' : '')).concat(f.free || []).join(' · '))}</p>${(f.avoid || []).length ? `<p style="margin:4px 0 0;font-size:14px"><b>${SL('Évite : ','Avoids: ')}</b>${esc(f.avoid.join(', '))}</p>` : ''}</li>`).join('') + '</ul>';
  box.innerHTML = h;
}
document.addEventListener('click', e => {
  const b = e.target.closest('#partage button, #import-keep'); if (!b) return;
  if (b.dataset.tdel){ trusted = trusted.filter(x => x.c !== b.dataset.tdel); saveTrusted(); renderShare(); return; }
  if (b.dataset.fdel != null){ const f = store.get('confiance_libre', []); f.splice(+b.dataset.fdel, 1); store.set('confiance_libre', f); renderShare(); return; }
  if (b.dataset.frdel != null){ friends.splice(+b.dataset.frdel, 1); saveFriends(); renderShare(); return; }
  if (b.id === 'free-add'){ const v = $('#free-item').value.trim(); if (!v) return; const f = store.get('confiance_libre', []); f.push(v); store.set('confiance_libre', f); renderShare(); return; }
  if (b.id === 'share-go'){
    track('liste-partagee'); const txt = shareText(shareData($('#share-avoid').checked));
    const show = () => { $('#share-out').innerHTML = '<textarea readonly style="margin-top:10px;min-height:180px"></textarea><p class="muted" style="font-size:14px">' + SL('Copiez ce texte et envoyez-le par message.','Copy this text and send it by message.') + '</p>'; const t = $('#share-out textarea'); t.value = txt; t.select(); };
    if (navigator.share) navigator.share({title: SL('Ma liste pour un repas','My list for a meal'), text: txt}).catch(show); else show();
    return;
  }
  if (b.id === 'import-keep' && window._import){
    friends = friends.filter(f => f.n !== window._import.n); friends.push(window._import); saveFriends();
    b.textContent = SL('Liste gardée','List kept'); b.disabled = true; renderShare(); history.replaceState(null, '', location.pathname);
  }
});
/* Ouverture d'un lien de liste partagée */
function readSharedLink(){
  const m = location.hash.match(/#liste=([A-Za-z0-9_-]+)/); if (!m) return;
  try {
    const d = JSON.parse(b64d(m[1])); window._import = d;
    $('#result-body').innerHTML = `<h2>${SL('La liste de ','The list from ')}${esc(d.n)}</h2><p class="lead">${SL('Pour bien recevoir à table, en toute bienveillance.','To welcome them at your table, with care.')}</p>` +
      ((d.items || []).length || (d.free || []).length ? `<h3>${SL('Ses produits de confiance','Their trusted products')}</h3><ul class="table-list">` + (d.items || []).map(x => `<li><span><b>${esc(x.t)}</b>${x.b ? ` <small style="display:inline">· ${esc(x.b)}</small>` : ''}</span></li>`).join('') + (d.free || []).map(x => `<li>${esc(x)}</li>`).join('') + '</ul>' : '') +
      ((d.avoid || []).length ? `<h3>${SL('Ce qu’il ou elle évite','What they avoid')}</h3><p>${esc(d.avoid.join(', '))}</p>` : '') +
      ((d.dislike || []).length ? `<h3>${SL('Ce qu’il ou elle n’aime pas','What they don’t like')}</h3><p>${esc(d.dislike.join(', '))}</p>` : '') +
      ((d.like || []).length ? `<h3>${SL('Ce qu’il ou elle aime','What they like')}</h3><p>${esc(d.like.join(', '))}</p>` : '') +
      `<div class="soft">${SL('Gardez cette liste : en rayon, quand vous scannerez un de ces produits, l’appli vous le confirmera.','Keep this list: in the shop, when you scan one of these products, the app will confirm it.')}</div><button class="btn" id="import-keep">${SL('Garder cette liste','Keep this list')}</button>`;
    $('#result').hidden = false; document.body.classList.add('sheet-open');
  } catch(e){}
}
/* Hors ligne : petit repère visible */
function offlineBadge(){
  let el = $('#offline'); if (!el){ el = document.createElement('p'); el.id = 'offline'; el.className = 'offline'; $('main').prepend(el); }
  el.hidden = navigator.onLine !== false;
  el.textContent = SL('Hors ligne : l’appli répond avec ce qu’elle connaît déjà.','Offline: the app answers with what it already knows.');
}
window.addEventListener('online', offlineBadge); window.addEventListener('offline', offlineBadge);


/* ---------- Où le trouver ? et Préparer un voyage (OpenStreetMap) ---------- */
const ML = (f, e) => LANG === 'en' ? e : f;
const SHOP_TYPES = {organic: ML('Magasin bio','Organic shop'), health_food: ML('Diététique','Health food'), greengrocer: ML('Primeur','Greengrocer'), farm: ML('Vente à la ferme','Farm shop'), marketplace: ML('Marché','Market'), supermarket: ML('Supermarché','Supermarket'), convenience: ML('Épicerie','Grocery'), deli: ML('Épicerie fine','Deli')};
const PRIO = {organic: 0, health_food: 0, greengrocer: 1, farm: 1, marketplace: 1, deli: 2, supermarket: 3, convenience: 4};
function overpassQuery(lat, lon, r){
  return `[out:json][timeout:25];(nwr["shop"~"^(supermarket|convenience|organic|greengrocer|health_food|farm|deli)$"](around:${r},${lat},${lon});nwr["amenity"="marketplace"](around:${r},${lat},${lon}););out center tags 400;`;
}
async function fetchShops(lat, lon, r){
  const res = await fetch('https://overpass-api.de/api/interpreter', {method: 'POST', body: 'data=' + encodeURIComponent(overpassQuery(lat, lon, r))});
  const j = await res.json();
  return (j.elements || []).map(e => {
    const t = e.tags || {}, la = e.lat ?? (e.center && e.center.lat), lo = e.lon ?? (e.center && e.center.lon);
    if (la == null) return null;
    const type = t.amenity === 'marketplace' ? 'marketplace' : t.shop;
    return {n: t.name || t.brand || SHOP_TYPES[type] || '?', b: t.brand || '', type, la, lo, h: t.opening_hours || '', a: [t['addr:housenumber'], t['addr:street']].filter(Boolean).join(' ')};
  }).filter(Boolean);
}
function km(a, b, c, d){ const R = 6371, x = (c - a) * Math.PI / 180, y = (d - b) * Math.PI / 180, s = Math.sin(x / 2) ** 2 + Math.cos(a * Math.PI / 180) * Math.cos(c * Math.PI / 180) * Math.sin(y / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(s)); }
const fmtDist = k => k < 1 ? Math.round(k * 1000 / 10) * 10 + ' m' : (Math.round(k * 10) / 10).toString().replace('.', LANG === 'en' ? '.' : ',') + ' km';
function getPos(){
  return new Promise((ok, ko) => {
    if (!navigator.geolocation) return ko(new Error('geo'));
    navigator.geolocation.getCurrentPosition(p => ok({lat: p.coords.latitude, lon: p.coords.longitude}), ko, {enableHighAccuracy: true, timeout: 20000, maximumAge: 60000});
  });
}
function svgPlan(me, list){
  const S = 300, maxD = Math.max(...list.map(s => s.d), 0.2);
  const pts = list.map((s, i) => {
    const dx = (s.lo - me.lon) * Math.cos(me.lat * Math.PI / 180) * 111, dy = (s.la - me.lat) * 111;
    return {x: S / 2 + dx / maxD * (S / 2 - 18), y: S / 2 - dy / maxD * (S / 2 - 18), i: i + 1, good: s.good};
  });
  return `<svg viewBox="0 0 ${S} ${S}" style="width:100%;max-width:340px;display:block;margin:8px auto;background:#fff;border-radius:18px;border:1px solid var(--line)" role="img" aria-label="${ML('Plan des magasins','Map of shops')}">
    <circle cx="${S/2}" cy="${S/2}" r="${S/2 - 18}" fill="none" stroke="#e6e0d4" stroke-dasharray="4 4"/>
    ${pts.map(p => `<g><circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="11" fill="${p.good ? '#6aa57a' : '#8a9a90'}"/><text x="${p.x.toFixed(1)}" y="${(p.y + 4).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="800" fill="#fff">${p.i}</text></g>`).join('')}
    <circle cx="${S/2}" cy="${S/2}" r="8" fill="#121a16"/><text x="${S/2}" y="${S/2 - 14}" text-anchor="middle" font-size="12" font-weight="800" fill="#121a16">${ML('Vous','You')}</text>
    <text x="${S - 8}" y="${S - 8}" text-anchor="end" font-size="11" fill="#5b665f">${ML('rayon ','radius ')}${fmtDist(maxD)}</text></svg>`;
}
async function showShops(stores){
  const body = $('#result-body');
  body.innerHTML = `<h2>${ML('Où le trouver ?','Where to find it?')}</h2><p class="muted">${ML('Recherche de votre position…','Finding your position…')}</p>`;
  $('#result').hidden = false; document.body.classList.add('sheet-open');
  let me;
  try { me = await getPos(); } catch(e){ body.innerHTML = `<h2>${ML('Où le trouver ?','Where to find it?')}</h2><div class="soft">${ML('La position n’est pas disponible. Autorisez la localisation pour ce site dans les réglages du navigateur.','Position unavailable. Allow location for this site in your browser settings.')}</div>`; return; }
  let shops = null, from = '';
  const trip = store.get('voyage', null);
  if (navigator.onLine !== false){ try { shops = await fetchShops(me.lat, me.lon, 2500); from = 'live'; } catch(e){} }
  if (!shops && trip && km(me.lat, me.lon, trip.lat, trip.lon) < 30){ shops = trip.shops; from = 'trip'; }
  if (!shops){ body.innerHTML = `<h2>${ML('Où le trouver ?','Where to find it?')}</h2><div class="soft">${ML('Pas de connexion, et aucun voyage préparé pour cette zone. Avant de partir, utilisez Menu, puis « Préparer un voyage ».','No connection, and no trip prepared for this area. Before leaving, use Menu, then “Prepare a trip”.')}</div>`; return; }
  const brands = String(stores || '').split(',').map(s => norm(s).trim()).filter(Boolean);
  const list = shops.map(s => ({...s, d: km(me.lat, me.lon, s.la, s.lo), good: brands.some(b => b && (norm(s.n).includes(' ' + b) || norm(s.b).includes(' ' + b)))}))
    .filter(s => s.d < 5).sort((x, y) => (y.good - x.good) || ((PRIO[x.type] ?? 5) - (PRIO[y.type] ?? 5)) * 0.4 + (x.d - y.d)).slice(0, 12);
  let h = `<h2>${ML('Où le trouver ?','Where to find it?')}</h2>`;
  if (stores) h += `<div class="soft">${ML('Vu habituellement chez : ','Usually seen at: ')}<b>${esc(stores)}</b>${list.some(s => s.good) ? '' : ML('. Aucune de ces enseignes à proximité : voici les magasins les plus proches.','. None of these shops nearby: here are the closest shops.')}</div>`;
  h += `<p class="muted" style="font-size:14px">${from === 'trip' ? ML('Hors ligne : magasins de votre voyage préparé, distances calculées par le GPS.','Offline: shops from your prepared trip, distances from GPS.') : ML('Magasins bio, primeurs et marchés mis en avant.','Organic shops, greengrocers and markets shown first.')}</p>`;
  h += `<div id="shop-map" style="height:280px;border-radius:18px;overflow:hidden;margin:8px 0;display:none"></div><div id="shop-plan">${svgPlan(me, list)}</div>`;
  h += `<ol class="table-list" style="padding-left:0;list-style:none">${list.map((s, i) => `<li style="display:block"><b>${i + 1}. ${esc(s.n)}</b> ${s.good ? '<span style="color:#1f5a33;font-weight:800">✓</span>' : ''}<br><small style="display:inline">${esc(SHOP_TYPES[s.type] || '')} · ${fmtDist(s.d)}${s.a ? ' · ' + esc(s.a) : ''}${s.h ? ' · ' + esc(s.h) : ''}</small><br><a class="link" href="https://www.openstreetmap.org/directions?route=${me.lat}%2C${me.lon}%3B${s.la}%2C${s.lo}" target="_blank" rel="noopener">${ML('Itinéraire','Directions')}</a></li>`).join('')}</ol>`;
  h += `<p class="source">${ML('Disponibilité non garantie : vérifiez avant de vous déplacer. Carte et magasins © les contributeurs OpenStreetMap.','Availability not guaranteed: check before going. Map and shops © OpenStreetMap contributors.')}</p>`;
  body.innerHTML = h;
  if (from === 'live') loadLeaflet().then(() => {
    const el = $('#shop-map'); if (!el || !window.L) return;
    el.style.display = 'block'; $('#shop-plan').style.display = 'none';
    const map = L.map(el).setView([me.lat, me.lon], 15);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom: 19, attribution: '© OpenStreetMap'}).addTo(map);
    L.circleMarker([me.lat, me.lon], {radius: 8, color: '#121a16', fillOpacity: 1}).addTo(map).bindPopup(ML('Vous','You'));
    list.forEach((s, i) => L.marker([s.la, s.lo]).addTo(map).bindPopup(`${i + 1}. ${esc(s.n)}`));
  }).catch(() => {});
}
function loadLeaflet(){
  if (window.L) return Promise.resolve();
  const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'; document.head.appendChild(css);
  return loadScript('https://unpkg.com/leaflet@1.9.4/dist/leaflet.js');
}
function renderTrip(){
  const box = $('#voyage'); if (!box) return;
  const trip = store.get('voyage', null);
  box.innerHTML = `<h3>${ML('Préparer un voyage','Prepare a trip')}</h3><p class="muted" style="font-size:14px">${ML('Avant de partir, avec le Wi-Fi : l’appli garde les magasins de la zone. Sur place, même sans connexion, le GPS donne les plus proches.','Before leaving, on Wi-Fi: the app keeps the shops of the area. There, even offline, GPS gives the closest ones.')}</p>
    ${trip ? `<div class="soft">✓ ${esc(trip.name)} · ${trip.shops.length} ${ML('magasins gardés','shops saved')}</div>` : ''}
    <div class="row"><input type="text" id="trip-q" placeholder="${ML('Ex. : Londres, Covent Garden','E.g. London, Covent Garden')}" aria-label="${ML('Destination','Destination')}"><button class="btn alt" id="trip-go" style="width:auto;padding:0 18px;margin:0">${ML('Préparer','Prepare')}</button></div>
    <p id="trip-msg" class="muted" style="font-size:14px"></p>
    <button class="btn alt" id="near-me">${ML('Magasins autour de moi','Shops around me')}</button>`;
}
document.addEventListener('click', async e => {
  const b = e.target.closest('#where, #trip-go, #near-me'); if (!b) return;
  if (b.id === 'where'){ track('ou-le-trouver'); return showShops(b.dataset.stores || ''); }
  if (b.id === 'near-me') return showShops('');
  const q = $('#trip-q').value.trim(), msg = $('#trip-msg'); if (!q) return;
  msg.textContent = ML('Recherche de la destination…','Finding the destination…'); b.disabled = true;
  try {
    const g = await (await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&q=' + encodeURIComponent(q))).json();
    if (!g.length){ msg.textContent = ML('Destination introuvable. Essayez avec le nom de la ville.','Destination not found. Try the city name.'); b.disabled = false; return; }
    const lat = +g[0].lat, lon = +g[0].lon;
    msg.textContent = ML('Téléchargement des magasins de la zone…','Downloading the area’s shops…');
    const shops = await fetchShops(lat, lon, 4000);
    track('voyage-prepare'); store.set('voyage', {name: g[0].display_name.split(',').slice(0, 2).join(','), lat, lon, shops, at: Date.now()});
    renderTrip(); $('#trip-msg').textContent = ML('Prêt : vous pourrez trouver ces magasins même sans connexion.','Ready: you can find these shops even offline.');
  } catch(err){ msg.textContent = ML('Pas de connexion pour l’instant : préparez le voyage avec le Wi-Fi.','No connection right now: prepare the trip on Wi-Fi.'); b.disabled = false; }
});


/* ---------- Menu : toutes les fonctions, au même endroit ---------- */
const HL = (f, e) => LANG === 'en' ? e : f;
const HICON = {
  profil: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
  cycle: '<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16"/>',
  table: '<circle cx="8" cy="8" r="3"/><circle cx="16" cy="8" r="3"/><path d="M2 20c0-3 3-5 6-5s6 2 6 5M14 15c3 0 8 1 8 5"/>',
  panier: '<path d="M4 8h16l-2 11H6z"/><path d="M9 8l3-5 3 5"/>',
  partage: '<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M8.2 11 15.8 7M8.2 13l7.6 4"/>',
  carte: '<path d="M12 21s-6-6.2-6-11a6 6 0 0 1 12 0c0 4.8-6 11-6 11z"/><circle cx="12" cy="10" r="2.2"/>',
  voyage: '<path d="M3 13l18-7-7 18-2.5-8.5z"/>',
  journee: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  kit: '<path d="M9 3h6v3H9zM7 6h10l1 4v10a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V10z"/><path d="M9 13h6"/>',
  sens: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  reagi: '<circle cx="12" cy="12" r="8"/><path d="M12 8v5M12 16h.01"/>',
  lexique: '<path d="M5 4h10a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h10"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/>',
  recettes: '<path d="M4 11h16a8 8 0 0 1-16 0z"/><path d="M9 4c0 2 2 2 2 4M14 4c0 2 2 2 2 4"/>',
  courses: '<path d="M4 8h16l-2 11H6z"/><path d="M9 12l2 2 4-4"/>',
  contact: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
  mentions: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4M10 12h5M10 16h5"/>',
  statut: '<path d="M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9z"/>',
  assiette: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><path d="M4 4l3 3"/>',
  carnet: '<path d="M6 3h11a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H6z"/><path d="M9 3v18M12 8h4M12 12h4"/>',
  effacer: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>'
};
const tile = (k, t, s) => `<button class="hubtile" data-hub="${k}"><svg viewBox="0 0 24 24" aria-hidden="true">${HICON[k]}</svg><b>${t}</b><small>${s}</small></button>`;

/* ---------- Recettes ouvertes mises en avant (lues sur le site, copie gardée hors ligne) ---------- */
const RECETTES_OUVERTES = [
  {t: 'Crème de graines de courge, cannelle et gingembre', u: 'https://recettesanshistamine.fr/recettes/creme-graines-de-courge.html', c: 'Riche en fer', m: 'Petit-déjeuner, goûter · Sucré ou salé'},
  {t: 'Gâteau fondant coco-vanille, façon fromage blanc', u: 'https://recettesanshistamine.fr/recettes/gateau-coco-vanille.html', c: 'Pauvre en histamine', m: 'Dessert, goûter · Sucré'},
  {t: 'Poulet fermier, courgettes et crème de coco', u: 'https://recettesanshistamine.fr/recettes/poulet-courgettes-coco.html', c: 'Cétogène / pauvre en glucides', m: 'Repas · Salé'},
  {t: 'Bol de quinoa, patate douce rôtie et légumes verts', u: 'https://recettesanshistamine.fr/recettes/bol-quinoa-patate-douce.html', c: 'Corps healthy', m: 'Repas · Salé'},
  {t: 'Galettes de sarrasin maison', u: 'https://recettesanshistamine.fr/recettes/galettes-sarrasin.html', c: 'Sans gluten', m: 'Repas · Salé'},
  {t: 'Velouté de butternut au curcuma et gingembre', u: 'https://recettesanshistamine.fr/recettes/veloute-butternut.html', c: 'Alimentation anti-inflammatoire', m: 'Repas, entrée · Salé'}
];
function hubRecipesHTML(list){
  return `<div style="display:grid;gap:10px;margin:8px 0 12px">${list.map(x => `<a href="${esc(x.u)}" target="_blank" rel="noopener" style="display:block;color:inherit;text-decoration:none;background:var(--card);border:1px solid var(--line);border-radius:16px;padding:12px 14px;box-shadow:0 1px 4px rgba(0,0,0,.05)"><span style="display:inline-block;font-size:12px;font-weight:700;background:var(--band);color:var(--deep);border-radius:999px;padding:2px 10px;margin-bottom:6px">${HL('Offerte','Free')} · ${esc(x.c)}</span><b style="display:block;font-size:16px;line-height:1.3">${esc(x.t)}</b>${x.m ? `<small class="muted" style="display:block;margin-top:4px">${esc(x.m)}</small>` : ''}</a>`).join('')}</div>
  <div class="soft"><p style="margin:0">${HL('Une recette offerte par catégorie. D’autres recettes vous attendent sur le site, à l’unité ou en carnet : des achats ponctuels, sans abonnement.','One free recipe per category. More recipes await on the site, single or in booklets: one-off purchases, no subscription.')} <a href="https://recettesanshistamine.fr/recettes.html#offres" target="_blank" rel="noopener">${HL('Voir les recettes','See the recipes')}</a></p></div>`;
}
async function refreshHubRecipes(){
  try {
    const r = await fetch('https://recettesanshistamine.fr/recettes.json', {cache: 'no-store'}); if (!r.ok) return;
    const list = await r.json(); if (!Array.isArray(list) || !list.length) return;
    store.set('recettes_ouvertes', list);
    const box = $('#hub-recettes'); if (box) box.innerHTML = hubRecipesHTML(list);
  } catch(e){}
}
function renderHub(){
  const box = $('#v-hub'); if (!box) return;
  setTimeout(refreshHubRecipes, 0);
  const m = me(), ing = window.EXT && EXT.dayIngredient ? EXT.dayIngredient() : null;
  box.innerHTML = `<h2>${HL('Menu','Menu')}</h2><p class="lead">${HL('Toutes les fonctions de l’appli, au même endroit.','All the app’s features, in one place.')}</p>
  <button class="hubtile" data-hub="voix" style="width:100%;min-height:72px;flex-direction:row;align-items:center;gap:14px;margin:6px 0 4px;${store.get('opt_voice', false) ? 'border-color:var(--deep);background:var(--band)' : ''}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/></svg><span><b>${HL('Lecture vocale des résultats','Results read aloud')} : ${store.get('opt_voice', false) ? HL('activée','on') : HL('désactivée','off')}</b><small>${HL('Pour les personnes malvoyantes : chaque résultat est lu à voix haute dès qu’il s’affiche.','For visually impaired people: each result is read aloud as soon as it appears.')}</small></span></button>
  <div class="hubgrid" style="margin-top:10px">
    ${membreVisible() ? tile('statut', HL('Mon statut','My status'), esc(MEMBRE.libelle())) : ''}
    ${tile('contact', HL('Nous contacter','Contact us'), HL('Une question, un avis, une idée','A question, feedback, an idea'))}
    ${tile('mentions', HL('Mentions légales','Legal notice'), HL('Éditrice, données, confidentialité','Publisher, data, privacy'))}
    ${tile('effacer', HL('Effacer mes données','Delete my data'), HL('Tout ce qui est sur ce téléphone','Everything on this phone'))}
  </div>
  <h3>${HL('Moi','Me')}</h3><div class="hubgrid">
    ${tile('profil', HL('Mon profil','My profile'), esc(m.profiles.map(p => PROFILES[p].n).join(', ') || HL('Sans contrainte','No restrictions')))}
    ${tile('allergies', HL('Mes allergies','My allergies'), esc((m.allergies || []).length && window.EXT ? m.allergies.map(EXT.alLabel).join(', ') : HL('Arachide, lait, nickel, poussière…','Peanut, milk, nickel, dust…')))}
    ${tile('cycle', HL('Mon cycle','My cycle'), HL('Phase du cycle et observations','Cycle phase and observations'))}
    ${tile('kit', HL('Mon petit kit corps et maison','My body & home kit'), HL('Mes produits sûrs, à partager ou retrouver ailleurs','My safe products, to share or find elsewhere'))}
    ${tile('sens', HL('Ma liste de sensibilités','My sensitivities'), HL('Ce à quoi je réagis','What I react to'))}
    ${tile('reagi', HL('J’ai réagi','I reacted'), HL('Ingrédients en commun','Shared ingredients'))}
    ${tile('journee', HL('Ma journée','My day'), HL('Bilan doux et repas suivant','Gentle summary and next meal'))}
    ${membreVisible() ? tile('carnet', HL('Mon carnet de bien-être','My wellbeing journal'), HL('Repas, sensations, statistiques','Meals, feelings, statistics')) : ''}
  </div>
  <h3>${HL('À plusieurs','Together')}</h3><div class="hubgrid">
    ${tile('table', HL('Mes invités','My guests'), HL('Famille et amis','Family and friends'))}
    ${tile('panier', HL('Mon panier','My basket'), HL('Les courses de la tablée','The table’s shopping'))}
    ${tile('courses', HL('Courses de mes recettes','My recipes’ shopping'), HL('Avec mes produits de confiance','With my trusted products'))}
    ${ABONNEMENT.montrerTotal ? tile('assiette', HL('Scanner l’assiette','Scan the plate'), HL('Accès total · bientôt','Full access · coming soon')) : ''}
    ${tile('partage', HL('Mes produits de confiance','My trusted products'), HL('Ma liste à partager','My list to share'))}
  </div>
  <h3>${HL('Autour de moi','Around me')}</h3><div class="hubgrid">
    ${tile('carte', HL('Magasins autour de moi','Shops around me'), HL('Carte et itinéraire','Map and directions'))}
    ${tile('voyage', HL('Préparer un voyage','Prepare a trip'), HL('Magasins gardés hors ligne','Shops kept offline'))}
  </div>
  <h3>${HL('Recettes à découvrir','Recipes to discover')}</h3><div id="hub-recettes">${hubRecipesHTML(store.get('recettes_ouvertes', RECETTES_OUVERTES))}</div>
  <h3>${HL('Apprendre','Learn')}</h3>
  ${ing ? `<div class="soft" style="margin:10px 0"><p style="margin:0;font-size:14px;color:var(--muted)">${HL('Ingrédient du jour','Ingredient of the day')}</p><h3 style="margin:2px 0 6px">${esc(ing.n)}</h3><p style="margin:0">${esc(ing.d)}</p><button class="link" data-hub="ingjour" style="padding:0;margin-top:6px">${HL('Voir la fiche','See the card')}</button></div>` : ''}
  <div class="hubgrid">
    ${tile('lexique', HL('Lexique','Glossary'), HL('Tous les ingrédients expliqués','Every ingredient explained'))}
    ${tile('info', HL('Infos et charte','Info and charter'), HL('Sources, confidentialité','Sources, privacy'))}
    <a class="hubtile" href="https://recettesanshistamine.fr/recettes.html" target="_blank" rel="noopener" style="text-decoration:none;color:inherit"><svg viewBox="0 0 24 24" aria-hidden="true">${HICON.recettes}</svg><b>${HL('Idées recettes','Recipe ideas')}</b><small>${HL('Sur recettesanshistamine.fr','On recettesanshistamine.fr')}</small></a>
  </div>`;
}
function goTo(tab, sel){
  $('#result').hidden = true; document.body.classList.remove('sheet-open');
  show(tab);
  if (sel){ const el = $(sel); if (el){ if (el.tagName === 'DETAILS') el.open = true; let pd = el.parentElement && el.parentElement.closest('details'); while (pd){ pd.open = true; pd = pd.parentElement && pd.parentElement.closest('details'); } setTimeout(() => el.scrollIntoView({behavior: 'smooth', block: 'start'}), 60); } }
  else window.scrollTo({top: 0});
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-hub]'); if (!b) return;
  const k = b.dataset.hub, m = me(); track('menu-' + k);
  if (k === 'voix'){ store.set('opt_voice', !store.get('opt_voice', false)); renderHub(); const on = store.get('opt_voice', false); try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(on ? HL('Lecture vocale activée.','Read aloud on.') : HL('Lecture vocale désactivée.','Read aloud off.')); u.lang = LANG === 'en' ? 'en-GB' : 'fr-FR'; speechSynthesis.speak(u); } catch(err){} return; }
  if (k === 'profil') return openProfile();
  if (k === 'allergies'){ if (!m.profiles.includes('allergies')){ m.profiles.push('allergies'); savePeople(); renderPeople(); renderProfileBar(); } return allergyEditor(m.id); }
  if (k === 'cycle'){ if (!m.profiles.includes('cycle')){ m.profiles.push('cycle'); savePeople(); renderPeople(); renderProfileBar(); } return cycleEditor(m.id); }
  if (k === 'table') return goTo('table', '#invites');
  if (k === 'panier') return goTo('table', '#panier');
  if ((k === 'courses' || k === 'partage') && !MEMBRE.peut('membre')){ $('#result-body').innerHTML = `<h2>${k === 'courses' ? HL('Courses de mes recettes','My recipes’ shopping') : HL('Mes produits de confiance','My trusted products')}</h2>` + MEMBRE.teaser(HL('Mémoriser vos produits et préparer vos courses avec eux','Remembering your products and shopping with them')); $('#result').hidden = false; document.body.classList.add('sheet-open'); return; }
  if (k === 'courses') return renderRecipeLists();
  if (k === 'contact'){ location.href = 'mailto:' + (window.CONTACT_EMAIL || 'justeuneassiette@gmail.com') + '?subject=' + encodeURIComponent(HL('Contact Juste une Assiette','Contact Juste une Assiette')); return; }
  if (k === 'mentions') return goTo('info', '#mentions');
  if (k === 'statut') return MEMBRE.fiche();
  if (k === 'effacer') return ficheEffacer();
  if (k === 'carnet') return carnetFiche();
  if (k === 'assiette') return $('#result-body') && (($('#result-body').innerHTML = `<h2>${HL('Scanner l’assiette','Scan the plate')}</h2><div class="soft">${HL('Bientôt : photographiez un plat ou un menu pour une estimation selon vos profils. Fonction de l’Accès total.','Coming soon: photograph a dish or a menu for an estimate based on your profiles. A Full access feature.')}</div>`), ($('#result').hidden = false), document.body.classList.add('sheet-open'));
  if (k === 'partage') return goTo('table', '#partage');
  if (k === 'voyage') return goTo('table', '#voyage');
  if (k === 'carte') return showShops('');
  if (k === 'journee') return goTo('scan', '#day');
  if (k === 'info') return goTo('info');
  if (k === 'kit'){ if (window.EXT && EXT.openKit) EXT.openKit(); return; }
  if (k === 'sens'){ goTo('liste'); if (window.EXT) EXT.renderListe(); return; }
  if (k === 'reagi'){ goTo('reagi'); if (window.EXT) EXT.renderReagi(); return; }
  if (k === 'lexique'){ goTo('lexique'); if (window.EXT) EXT.renderLexique(); return; }
  if (k === 'ingjour' && window.EXT){ EXT.fiche(EXT.dayIngredient().id); }
});

/* ---------- Tablée ---------- */
function profileChecks(name, sel){
  return Object.entries(PROFILES).map(([k, p]) => `<label class="check"><input type="checkbox" name="${name}" value="${k}" ${sel.includes(k) ? 'checked' : ''}><span><b>${esc(p.n)}</b><small>${esc(p.d)}</small></span></label>`).join('');
}
function renderPeople(){
  setTimeout(renderBasket); setTimeout(renderShare); setTimeout(renderTrip);
  const lignes = people.map((p, i) => `<li>${people.length > 1 ? `<input type="checkbox" class="actif-cb" data-actif="${esc(p.id)}" ${estOff(p) ? '' : 'checked'} aria-label="${esc((LANG === 'en' ? 'Include in scans: ' : 'Prendre en compte dans les scans : ') + p.name)}" style="width:26px;height:26px;flex:none;accent-color:var(--deep)">` : ''}<div style="flex:1"><b>${esc(p.name)}</b><small>${esc(p.profiles.map(x => PROFILES[x].n).join(' · ') || T('Sans contrainte'))}</small></div><span style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;justify-content:flex-end">${(p.profiles || []).includes('additifs') ? `<button class="link" data-addf="${esc(p.id)}">${DQ('Additifs','Additives')}</button>` : ''}${hasKid(p) ? `<button class="link" data-kid="${esc(p.id)}">${KQ('Petite enfance','Early childhood')}</button>` : ''}${(p.profiles || []).filter(k => RESTR[k]).map(k => `<button class="link" data-restr="${esc(p.id)}|${k}">${esc(RWHO[k])}</button>`).join('')}${(p.profiles || []).includes('allergies') ? `<button class="link" data-allerg="${esc(p.id)}">${AL_('Allergies','Allergies')}</button>` : ''}<button class="link" data-gout="${esc(p.id)}">${GL('Goûts','Tastes')}</button>${hasCycle(p) ? `<button class="link" data-cycle="${esc(p.id)}">${CL('Cycle','Cycle')}</button>` : ''}${hasTsa(p) ? `<button class="link" data-sens="${esc(p.id)}">${XL('Sensoriel','Sensory')}</button>` : ''}${i ? `<button class="link" data-del="${esc(p.id)}">${T('Retirer')}</button>` : '<span class="muted">' + T('vous') + '</span>'}</span></li>`);
  const PI = (f, e) => LANG === 'en' ? e : f;
  $('#me-row').innerHTML = (people.length > 1 ? `<li class="soft" style="display:block"><b>${PI('Univers ','')}${esc(UNOM(uCour()))}${PI('',' universe')}</b> · ${PI('Cochez les personnes concernées : les scans de cet univers tiendront compte de chacune. Chaque univers garde ses propres coches. Courses pour un proche ? Décochez-vous.','Tick the people concerned: scans in this universe will take each of them into account. Each universe keeps its own ticks. Shopping for someone else? Untick yourself.')}</li>` : '') + lignes.join('');
  $('#people').innerHTML = '';
  const ib = $('#invites-btn'); if (ib) ib.textContent = PI('+ Ajouter un invité', '+ Add a guest');
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-del]'); if (!b) return;
  people = people.filter(p => p.id !== b.dataset.del); savePeople(); renderPeople(); renderSearch();
});
$('#person-form').addEventListener('submit', e => {
  e.preventDefault();
  const name = $('#person-name').value.trim(); if (!name) return;
  const profiles = [...document.querySelectorAll('[name=newp]:checked')].map(x => x.value).filter(x => x !== 'libre');
  const np = {id: 'p' + Date.now(), name, profiles}; people.push(np); savePeople(); setTimeout(() => { askAllergies(np); if (!document.querySelector('#al-save')) askRestr(np); if (!document.querySelector('#al-save, #rs-save')) askKid(np); if (!document.querySelector('#al-save, #rs-save, #k-save')) askAdditif(np); }, 50);
  e.target.reset(); $('#invites').open = false; renderPeople(); $('#me-msg').textContent = (LANG === 'en' ? name + ' is now one of your guests.' : name + ' fait partie de vos invités.');
});
$('#me-form').addEventListener('submit', e => {
  e.preventDefault();
  me().name = $('#me-name').value.trim() || T('Moi');
  me().profiles = [...document.querySelectorAll('[name=mep]:checked')].map(x => x.value).filter(x => x !== 'libre');
  savePeople(); renderPeople(); renderSearch(); renderDay(); renderProfileBar(); $('#me-msg').textContent = T('Votre profil est enregistré.'); askAllergies(me()); if (!document.querySelector('#al-save')) askRestr(me()); if (!document.querySelector('#al-save, #rs-save')) askKid(me()); if (!document.querySelector('#al-save, #rs-save, #k-save')) askAdditif(me());
});

/* ---------- Onglets ---------- */
function show(tab){
  if (tab === 'hub') renderHub();
  document.querySelectorAll('.view').forEach(v => v.hidden = v.id !== 'v-' + tab);
  document.querySelectorAll('nav button').forEach(b => b.setAttribute('aria-current', b.dataset.tab === tab ? 'page' : 'false'));
  if (tab !== 'scan') stopScan();
}
/* Dans l'univers Animaux, « Mes animaux » ouvre les fiches des animaux, pas les profils des humains */
document.addEventListener('click', e => {
  const b = e.target.closest('nav button[data-tab="table"]');
  if (b && uCour() === 'n' && window.MODE && MODE.petList){ e.stopPropagation(); e.preventDefault(); MODE.petList(); }
}, true);
document.querySelectorAll('nav button').forEach(b => b.addEventListener('click', () => show(b.dataset.tab)));

/* ---------- Accueil ---------- */
/* ---------- Courses d'une recette : rapprochement avec MES produits de confiance ----------
   Le site envoie seulement le titre et la liste des ingrédients (#recette=...).
   Tout le rapprochement se fait ici, sur le téléphone : rien ne repart vers le site. */
const CL2 = (f, e) => LANG === 'en' ? e : f;
const RSTOP = new Set(['de','du','des','la','le','les','un','une','et','ou','au','aux','en','a','d','l','pour','avec','sans','frais','fraiche','fraiches','bio','pure','pur','petit','petite','gros','grosse']);
const rwords = s => norm(s).split(/\s+/).map(w => w.replace(/s$/, '')).filter(w => w.length > 2 && !RSTOP.has(w));
function trustedFor(ing){
  const fi = new Set(findFoods(ing).map(f => f.n)), wi = rwords(ing).slice(0, 3);
  const hit = t => {
    const ft = findFoods(t).map(f => f.n);
    if (ft.some(n => fi.has(n))) return true;
    const wt = new Set(rwords(t));
    return wi.length && wi.filter(w => wt.has(w)).length >= Math.min(2, wi.length);
  };
  const out = trusted.filter(x => hit(x.t + ' ' + (x.b || ''))).map(x => ({t: x.t, b: x.b}));
  store.get('confiance_libre', []).forEach(x => { if (hit(x)) out.push({t: x, b: ''}); });
  return out;
}
let recipeLists = store.get('recettes_courses', []);
const saveRecipeLists = () => store.set('recettes_courses', recipeLists);
function recipeSheet(r){
  const m = me();
  const rows = r.i.map(ing => {
    const ev = evaluate({title: ing, text: ing, source: 'texte'});
    const w = personVerdict(ev, m).worst;
    return {ing, prods: trustedFor(ing), warn: w != null && w >= 2};
  });
  const n = rows.filter(x => x.prods.length).length;
  let h = `<h2>${CL2('Mes courses pour','My shopping for')} : ${esc(r.t)}</h2>
  <div class="soft"><p style="margin:0">${CL2('Les produits proposés viennent <b>uniquement de vos produits de confiance</b> (Menu → Mes produits de confiance). Un produit simplement scanné, puis reposé en rayon, n’est pas gardé : pour qu’il apparaisse ici, ajoutez-le d’abord à vos produits de confiance.','Suggested products come <b>only from your trusted products</b> (Menu → My trusted products). A product you only scanned and put back is not kept: to see it here, add it to your trusted products first.')}</p></div>
  <p class="muted" style="font-size:14px">${n} / ${rows.length} ${CL2('ingrédients déjà couverts par vos produits de confiance.','ingredients already covered by your trusted products.')}</p>
  <ul class="table-list">` + rows.map(x => `<li style="display:block"><b>${esc(x.ing)}</b>
    ${x.prods.length ? `<p style="margin:4px 0 0">✅ ${x.prods.map(p => esc(p.t) + (p.b ? ` <small style="display:inline">· ${esc(p.b)}</small>` : '')).join(' · ')}</p>` : `<p class="muted" style="margin:4px 0 0">🔍 ${CL2('Pas encore de produit de confiance : à scanner en magasin.','No trusted product yet: scan one in the shop.')}</p>`}
    ${x.warn ? `<p style="margin:4px 0 0">⚠️ ${CL2('À vérifier selon votre profil : voyez les remplacements de la recette.','Check against your profile: see the recipe’s substitutions.')}</p>` : ''}</li>`).join('') + `</ul>
  <button class="btn" id="rc-basket">${CL2('Tout mettre dans mon panier','Put it all in my basket')}</button>
  ${r.u ? `<a class="btn alt" href="${esc(r.u)}" target="_blank" rel="noopener" style="display:block;text-align:center;text-decoration:none">${CL2('Revoir la recette et ses remplacements','See the recipe and its substitutions')}</a>` : ''}
  <p class="source">${CL2('Une inspiration, pas une prescription : chacun adapte la recette selon sa propre tolérance.','An inspiration, not a prescription: everyone adapts the recipe to their own tolerance.')}</p>`;
  window._recipe = {r, rows};
  $('#result-body').innerHTML = h;
  $('#result').hidden = false; document.body.classList.add('sheet-open');
}
function readRecipeLink(){
  const mm = location.hash.match(/#recette=([A-Za-z0-9_-]+)/); if (!mm) return;
  try {
    const r = JSON.parse(b64d(mm[1])); if (!r || !r.t || !Array.isArray(r.i)) return;
    recipeLists = recipeLists.filter(x => x.t !== r.t); recipeLists.unshift({t: r.t, u: r.u || '', i: r.i.slice(0, 40)}); recipeLists = recipeLists.slice(0, 12); saveRecipeLists();
    track('recette-courses');
    history.replaceState(null, '', location.pathname);
    recipeSheet(r);
  } catch(e){}
}
function renderRecipeLists(){
  let h = `<h2>${CL2('Courses de mes recettes','My recipes’ shopping')}</h2>
  <p class="lead">${CL2('Sur recettesanshistamine.fr, touchez « Préparer mes courses dans l’appli » sous une recette : elle arrive ici, avec vos produits de confiance en face de chaque ingrédient.','On recettesanshistamine.fr, tap “Prepare my shopping in the app” under a recipe: it arrives here, with your trusted products next to each ingredient.')}</p>
  <div class="soft"><p style="margin:0">${CL2('Seuls vos <b>produits de confiance</b> servent de référence. Pensez à y ajouter les produits qui vous conviennent après un scan.','Only your <b>trusted products</b> are used. Remember to add the products that suit you after a scan.')}</p></div>`;
  h += recipeLists.length ? '<ul class="table-list">' + recipeLists.map((x, i) => `<li style="justify-content:space-between"><button class="link" data-rcopen="${i}" style="text-align:left"><b>${esc(x.t)}</b></button><button class="link" data-rcdel="${i}">${CL2('Retirer','Remove')}</button></li>`).join('') + '</ul>'
    : `<p class="muted">${CL2('Aucune recette pour l’instant.','No recipe yet.')}</p>`;
  h += `<a class="btn" href="https://recettesanshistamine.fr/recettes.html" target="_blank" rel="noopener" style="display:block;text-align:center;text-decoration:none">${CL2('Choisir une recette','Choose a recipe')}</a>`;
  $('#result-body').innerHTML = h;
  $('#result').hidden = false; document.body.classList.add('sheet-open');
}
document.addEventListener('click', e => {
  const b = e.target.closest('#rc-basket, [data-rcopen], [data-rcdel]'); if (!b) return;
  if (b.id === 'rc-basket' && window._recipe){
    window._recipe.rows.forEach(x => basketAddText((x.prods.length ? x.prods[0].t : x.ing).replace(/[,;\n]/g, ' ')));
    track('recette-panier'); b.textContent = CL2('Dans le panier ✓','In the basket ✓'); b.disabled = true; return;
  }
  if (b.dataset.rcopen != null){ const x = recipeLists[+b.dataset.rcopen]; if (x) recipeSheet(x); return; }
  if (b.dataset.rcdel != null){ recipeLists.splice(+b.dataset.rcdel, 1); saveRecipeLists(); renderRecipeLists(); }
});

/* ---------- Statut Membre / Accès total ----------
   Sans serveur : un code d'activation signé par l'éditrice (ECDSA P-256) est vérifié ici, sur le téléphone.
   Tant que ABONNEMENT.actif vaut false, tout reste ouvert à tous (phase de test). */
const ABONNEMENT = {
  actif: false,            // interrupteur général : true le jour du lancement des ventes
  montrerTotal: false,     // la case « Accès total » (scanner l'assiette) reste cachée tant que false
  montrerMembre: false,    // fonctions Membre cachées au public jusqu'au lancement ; aperçu privé : ouvrir l'appli avec #apercu
  essai: {c: 2, m: 2, v: 2, n: 0},   // analyses détaillées offertes par univers (Corps, Maison, Mode, Animaux)
  /* Prix fondateur : 12 € par an pour les Membres de la première année de lancement, gardé tant qu'ils restent Membres ; ensuite 15 € par an pour les nouveaux Membres */
  get prixMembre(){ return LANG === 'en' ? '€12 a year instead of €15: founder price, kept for as long as you stay a Member' : '12 € par an au lieu de 15 € : prix fondateur, gardé tant que vous restez Membre'; },
  lienOffres: 'https://recettesanshistamine.fr/recettes.html#offres',
  cle: {kty: 'EC', crv: 'P-256', x: 'cRwKFo9-16LAGyRM-XmyGmkviLxZ0a2ez5ZK7bj0wB4', y: '8IPPaIczdM3YXwekfxn073erlCzGmXeOaLu4StRatZI'}
};
const MBL = (f, e) => LANG === 'en' ? e : f;
const NIVEAUX = {gratuit: 0, membre: 1, total: 2};
/* Aperçu privé pour l'éditrice : app.recettesanshistamine.fr/#apercu (une fois) ; #apercu-off pour revenir */
if (/#apercu-off/.test(location.hash)) { store.set('apercu', false); history.replaceState(null, '', location.pathname); }
else if (/#apercu/.test(location.hash)) { store.set('apercu', true); history.replaceState(null, '', location.pathname); }
const membreVisible = () => ABONNEMENT.montrerMembre || store.get('apercu', false);
const UNOMS = {c: ['Corps','Body'], m: ['Maison','Home'], v: ['Mode','Fashion'], n: ['Animaux','Pets']};
const MEMBRE = {
  info(){ return store.get('membre', null); },
  aujourdhui(){ return new Date().toISOString().slice(0, 10); },
  niveau(){
    const m = this.info(), t = this.aujourdhui();
    if (m && m.e >= t) return m.n === 'T' ? 'total' : 'membre';
    return 'gratuit';
  },
  /* besoin : 'membre' (univers Corps, Maison, Mode, Animaux, idée du mois) ou 'total' (futures fonctions IA) */
  peut(besoin){
    if (!ABONNEMENT.actif) return true;
    return NIVEAUX[this.niveau()] >= (besoin === 'total' ? 2 : 1);
  },
  libelle(){
    const n = this.niveau(), m = this.info();
    if (n === 'total') return MBL('Accès total, jusqu’au ','Full access, until ') + m.e;
    if (n === 'membre') return MBL('Membre, jusqu’au ','Member, until ') + m.e;
    return MBL('Accès gratuit','Free access');
  },
  async verifier(code){
    const parts = String(code || '').trim().split('.'); if (parts.length !== 2) return null;
    try {
      const raw = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4)), c => c.charCodeAt(0));
      const key = await crypto.subtle.importKey('jwk', ABONNEMENT.cle, {name: 'ECDSA', namedCurve: 'P-256'}, false, ['verify']);
      const ok = await crypto.subtle.verify({name: 'ECDSA', hash: 'SHA-256'}, key, raw(parts[1]), new TextEncoder().encode(parts[0]));
      if (!ok) return null;
      const [n, e, id] = new TextDecoder().decode(raw(parts[0])).split('|');
      if (!['M', 'T'].includes(n) || !/^\d{4}-\d{2}-\d{2}$/.test(e)) return null;
      return {n, e, id};
    } catch(err){ return null; }
  },
  async activer(code){
    const r = await this.verifier(code);
    if (!r) return {ok: false, msg: MBL('Ce code n’est pas reconnu. Vérifiez qu’il a été copié en entier.','This code is not recognised. Check it was copied in full.')};
    if (r.e < this.aujourdhui()) return {ok: false, msg: MBL('Ce code a expiré le ','This code expired on ') + r.e + '.'};
    store.set('membre', r); if (window.track) track('membre-activation');
    return {ok: true, msg: MBL('Bienvenue ! Votre statut : ','Welcome! Your status: ') + this.libelle() + '.'};
  },
  /* Essai : quelques analyses détaillées par univers ; rouvrir le même produit ne compte pas deux fois */
  restant(u){ const used = (store.get('essai_usage', {})[u] || []).length; return Math.max(0, (ABONNEMENT.essai[u] || 0) - used); },
  essayer(u, cle){
    if (!ABONNEMENT.actif || NIVEAUX[this.niveau()] >= 1) return true;
    const all = store.get('essai_usage', {}), used = all[u] || [], k = String(cle || '').slice(0, 80);
    if (k && used.includes(k)) return true;
    if (used.length >= (ABONNEMENT.essai[u] || 0)) return false;
    used.push(k || ('x' + used.length)); all[u] = used; store.set('essai_usage', all);
    if (window.track) track('essai-' + u); return true;
  },
  /* Encadré affiché à la place d'une fonction réservée */
  teaser(quoi, u){
    const offert = u ? (ABONNEMENT.essai[u] || 0) : 0;
    const essaiTxt = u && offert ? MBL(`Vos ${offert} analyses d’essai dans l’univers ${UNOMS[u][0]} ont été utilisées.`, `Your ${offert} trial analyses in the ${UNOMS[u][1]} universe have been used.`) : '';
    return `<div class="soft" style="border:1.5px solid var(--deep)"><p style="margin:0 0 6px"><b>${MBL('Réservé aux Membres','For Members')}</b></p>
      ${essaiTxt ? `<p style="margin:0 0 6px">${esc(essaiTxt)}</p>` : ''}
      <p style="margin:0 0 8px">${esc(quoi)} ${MBL('fait partie des fonctions de confort, pour ','is one of the comfort features, for ')}${ABONNEMENT.prixMembre}. ${MBL('Le scan des aliments et l’alerte de vos allergies restent gratuits, à vie.','Food scanning and your allergy alerts stay free, for life.')}</p>
      <a class="btn alt" href="${ABONNEMENT.lienOffres}" target="_blank" rel="noopener" style="display:block;text-align:center;text-decoration:none">${MBL('Devenir Membre','Become a Member')}</a>
      <button class="link" data-mb="code">${MBL('J’ai un code d’activation','I have an activation code')}</button></div>`;
  },
  /* Fiche « Mon statut » */
  fiche(){
    const n = this.niveau();
    let h = `<h2>${MBL('Mon statut','My status')}</h2><div class="soft"><p style="margin:0"><b>${esc(this.libelle())}</b></p></div>`;
    if (!ABONNEMENT.actif) h += `<p class="muted" style="font-size:14px">${MBL('Pendant la phase de test, toutes les fonctions sont ouvertes à tous.','During the test phase, every feature is open to everyone.')}</p>`;
    h += `<h3>${MBL('Ce qui reste gratuit, à vie','What stays free, for life')}</h3><p>${MBL('Le scan des aliments, les profils liés à une maladie ou une allergie, l’alerte de vos allergies dans tous les univers.','Food scanning, profiles linked to an illness or allergy, allergy alerts in every universe.')}</p>
      <h3>${MBL('Membre','Member')} · ${ABONNEMENT.prixMembre}</h3><p>${MBL('Le détail complet dans les univers Corps, Maison, Mode et Animaux, le carnet de bien-être avec la météo de vos journées, et l’idée du mois sur le site de recettes. Achat ponctuel, sans renouvellement automatique.','Full detail in the Body, Home, Fashion and Pets universes, the wellbeing journal, and the idea of the month on the recipe site. One-off purchase, no automatic renewal.')}</p>`;
    if (ABONNEMENT.montrerTotal) h += `<h3>${MBL('Accès total','Full access')}</h3><p>${MBL('Tout l’accès Membre, plus les analyses par photo d’un plat ou d’un menu.','Everything in Member, plus photo analysis of a dish or a menu.')}</p>`;
    if (n === 'gratuit') h += `<h3>${MBL('Pour découvrir','To try it out')}</h3><p>${MBL('Quelques analyses détaillées sont offertes pour découvrir : ','A few detailed analyses are offered to try: ')}${['c','m','v'].map(u => esc(MBL(UNOMS[u][0], UNOMS[u][1])) + ' ' + this.restant(u) + '/' + ABONNEMENT.essai[u]).join(' · ')}.</p>`;
    h += `<a class="btn alt" href="${ABONNEMENT.lienOffres}" target="_blank" rel="noopener" style="display:block;text-align:center;text-decoration:none">${MBL('Devenir Membre','Become a Member')}</a>
      <h3>${MBL('J’ai un code d’activation','I have an activation code')}</h3>
      <div class="row"><input type="text" id="mb-code" placeholder="${MBL('Collez votre code ici','Paste your code here')}" autocomplete="off"><button class="btn alt" data-mb="valider" style="width:auto;padding:0 18px;margin:0">${MBL('Valider','Confirm')}</button></div>
      <p id="mb-msg" class="muted" aria-live="polite"></p>
      <p class="source">${MBL('Le code est vérifié sur votre téléphone : rien n’est envoyé.','The code is checked on your phone: nothing is sent.')}</p>`;
    $('#result-body').innerHTML = h; $('#result').hidden = false; document.body.classList.add('sheet-open');
  }
};
window.MEMBRE = MEMBRE;
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-mb]'); if (!b) return;
  if (b.dataset.mb === 'code'){ MEMBRE.fiche(); setTimeout(() => { const i = $('#mb-code'); if (i) i.focus(); }, 60); return; }
  if (b.dataset.mb === 'valider'){ const r = await MEMBRE.activer($('#mb-code').value); $('#mb-msg').textContent = r.msg; if (r.ok) setTimeout(() => MEMBRE.fiche(), 1200); }
});
/* Lien d'activation : app.recettesanshistamine.fr/#code=... */
async function readCodeLink(){
  const mm = location.hash.match(/#code=([A-Za-z0-9_.-]+)/); if (!mm) return;
  history.replaceState(null, '', location.pathname);
  const r = await MEMBRE.activer(mm[1]);
  MEMBRE.fiche(); const msg = $('#mb-msg'); if (msg) msg.textContent = r.msg;
}
/* Alerte « nouvelle idée du mois » (Membres) : lue sur le site, affichée une fois par idée */
async function ideeDuMois(){
  if (!membreVisible() || !MEMBRE.peut('membre')) return;
  try {
    const r = await fetch('https://recettesanshistamine.fr/idee-du-mois.json', {cache: 'no-store'}); if (!r.ok) return;
    const d = await r.json(); if (!d || !d.id || store.get('idee_vue', '') === d.id) return;
    let el = $('#idee-alerte'); if (!el){ el = document.createElement('div'); el.id = 'idee-alerte'; $('main').prepend(el); }
    el.className = 'soft'; el.style.cssText = 'border:1.5px solid var(--deep);margin-bottom:12px';
    el.innerHTML = `<p style="margin:0"><b>✨ ${MBL('La nouvelle idée du mois vient d’arriver','The new idea of the month has arrived')}</b></p><p style="margin:4px 0 8px">${esc(d.titre || '')}</p>
      <a class="btn" id="idee-voir" href="${esc(d.url || 'https://recettesanshistamine.fr/')}" target="_blank" rel="noopener" style="display:block;text-align:center;text-decoration:none">${MBL('La découvrir sur le site','Discover it on the site')}</a>
      <button class="link" id="idee-plus-tard">${MBL('Plus tard','Later')}</button>`;
    const vu = () => { store.set('idee_vue', d.id); el.remove(); };
    $('#idee-voir').addEventListener('click', () => { track('idee-du-mois'); vu(); });
    $('#idee-plus-tard').addEventListener('click', vu);
  } catch(err){}
}

/* ---------- Mon carnet de bien-être (Membre) ----------
   Repas (repris de « J'ai mangé ça » ou écrits), quantités, sensations du jour, note libre,
   vue sur 30 jours et statistiques. L'appli montre des chiffres, elle ne conseille rien.
   Tout reste sur le téléphone ; sauvegarde et export à la demande. */
const CB = (f, e) => LANG === 'en' ? e : f;
const SENS = [['dig', ['Digestion', 'Digestion']], ['peau', ['Peau', 'Skin']], ['fatigue', ['Fatigue', 'Fatigue']], ['tete', ['Maux de tête', 'Headache']], ['autre', ['Autre gêne', 'Other discomfort']]];
const NIV = [['Aucune', 'None'], ['Légère', 'Mild'], ['Moyenne', 'Moderate'], ['Forte', 'Strong']];
const QTE = [['', '—'], ['petite', ['Petite portion', 'Small portion']], ['normale', ['Portion normale', 'Normal portion']], ['grande', ['Grande portion', 'Large portion']]];
const carnet = () => store.get('carnet', {});
const carnetSave = c => store.set('carnet', c);
const jourDe = (c, d) => (c[d] = c[d] || {repas: [], sens: {}, note: ''});
function carnetAjoutRepas(item){ const c = carnet(), d = today(); jourDe(c, d).repas.push({t: item.t, h: item.h, at: item.at || Date.now(), q: ''}); carnetSave(c); }
function joursListe(n){ const out = []; for (let i = n - 1; i >= 0; i--){ const x = new Date(); x.setDate(x.getDate() - i); out.push(x.toISOString().slice(0, 10)); } return out; }
const pire = j => Math.max(0, ...Object.values((j && j.sens) || {}).map(Number));
const nomsDe = t => { const f = findFoods(t).map(x => x.n); return f.length ? f : [String(t).trim().toLowerCase()]; };
function carnetStats(){
  const c = carnet(), jours = Object.keys(c).sort(), notes = jours.filter(d => Object.keys(c[d].sens || {}).length);
  const diff = notes.filter(d => pire(c[d]) >= 2), autres = notes.filter(d => pire(c[d]) < 2);
  const veille = d => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() - 1); return x.toISOString().slice(0, 10); };
  const mange = d => new Set([d, veille(d)].flatMap(k => ((c[k] || {}).repas || []).flatMap(r => nomsDe(r.t))));
  const cnt = {}, cntAutres = {};
  diff.forEach(d => mange(d).forEach(n => { cnt[n] = (cnt[n] || 0) + 1; }));
  autres.forEach(d => mange(d).forEach(n => { cntAutres[n] = (cntAutres[n] || 0) + 1; }));
  const lignes = Object.keys(cnt).filter(n => cnt[n] >= 2).sort((a, b) => cnt[b] - cnt[a]).slice(0, 8)
    .map(n => ({n, d: cnt[n], nd: diff.length, a: cntAutres[n] || 0, na: autres.length}));
  return {diff: diff.length, autres: autres.length, lignes};
}
function carnetFiche(d){
  if (window.MEMBRE && !MEMBRE.peut('membre')){
    const n = Object.keys(carnet()).length;
    $('#result-body').innerHTML = `<h2>${CB('Mon carnet de bien-être','My wellbeing journal')}</h2>` + (n ? `<div class="soft"><p style="margin:0"><b>${CB(n + ' journées vous attendent.', n + ' days are waiting for you.')}</b> ${CB('Rien n’est effacé : elles réapparaissent dès que vous devenez Membre.','Nothing is deleted: they reappear as soon as you become a Member.')}</p></div>` : '') + MEMBRE.teaser(CB('Le carnet de bien-être (repas, sensations, statistiques sur un mois)','The wellbeing journal (meals, how you feel, monthly statistics)'));
    $('#result').hidden = false; document.body.classList.add('sheet-open'); return;
  }
  d = d || today();
  const c = carnet(), j = jourDe(c, d), dt = new Date(d + 'T12:00:00').toLocaleDateString(LANG === 'en' ? 'en-GB' : 'fr-FR', {weekday: 'long', day: 'numeric', month: 'long'});
  const cal = joursListe(30).map(k => { const p = c[k] && Object.keys(c[k].sens || {}).length ? pire(c[k]) : null; const col = p == null ? 'var(--line)' : ['var(--vert)','var(--jaune)','var(--orange)','var(--rouge)'][p];
    return `<button data-cbj="${k}" title="${k}" aria-label="${k}" style="width:100%;aspect-ratio:1;border-radius:6px;border:${k === d ? '2px solid var(--ink)' : '0'};background:${col};padding:0"></button>`; }).join('');
  const st = carnetStats();
  let h = `<h2>${CB('Mon carnet de bien-être','My wellbeing journal')}</h2>
  <p class="muted" style="font-size:14px">${CB('30 derniers jours : la couleur montre la plus forte gêne notée. Touchez un jour pour l’ouvrir.','Last 30 days: the colour shows the strongest discomfort noted. Tap a day to open it.')}</p>
  <div style="display:grid;grid-template-columns:repeat(10,1fr);gap:4px;margin:6px 0 14px">${cal}</div>
  <h3 style="text-transform:capitalize">${esc(dt)}</h3>${typeof meteoLigne === 'function' ? meteoLigne(d) : ''}
  <h3>${CB('Ce que j’ai mangé','What I ate')}</h3>`;
  h += j.repas.length ? '<ul class="table-list">' + j.repas.map((r, i) => `<li style="display:block"><b>${esc(r.t)}</b><div style="display:flex;gap:8px;margin-top:4px"><select data-cbq="${i}" aria-label="${CB('Quantité','Quantity')}">${QTE.map(([v, l]) => `<option value="${v}"${r.q === v ? ' selected' : ''}>${esc(Array.isArray(l) ? CB(l[0], l[1]) : l)}</option>`).join('')}</select><button class="link" data-cbdel="${i}">${CB('Retirer','Remove')}</button></div></li>`).join('') + '</ul>'
    : `<p class="muted">${CB('Rien pour l’instant. Après un scan, touchez « J’ai mangé ça », ou écrivez ici.','Nothing yet. After a scan, tap “I ate this”, or type here.')}</p>`;
  h += `<div class="row"><input type="text" id="cb-repas" placeholder="${CB('Ex. : riz, poulet, courgettes','E.g. rice, chicken, courgettes')}"><button type="button" class="chip" data-dicte="cb-repas" aria-label="${CB('Dicter','Dictate')}" style="width:auto;padding:0 12px"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg></button><button class="btn alt" data-cb="ajout" style="width:auto;padding:0 18px;margin:0">${CB('Ajouter','Add')}</button></div>
  <h3>${CB('Comment je me sens','How I feel')}</h3>` + SENS.map(([k, l]) => `<div style="margin:6px 0"><b style="font-size:14px">${esc(CB(l[0], l[1]))}</b><div style="display:flex;gap:4px;margin-top:4px">${NIV.map((n, v) => `<button class="chip${(j.sens[k] | 0) === v && j.sens[k] != null ? ' on' : ''}" data-cbs="${k}" data-v="${v}" style="flex:1;${(j.sens[k] | 0) === v && j.sens[k] != null ? 'background:var(--deep);color:#fff' : ''}">${esc(CB(n[0], n[1]))}</button>`).join('')}</div></div>`).join('') + `
  <h3>${CB('Ma note du jour','My note for the day')}</h3><button type="button" class="btn alt" data-dicte="cb-note" style="display:flex;align-items:center;justify-content:center;gap:8px"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg><span>${CB('Dicter ma note','Dictate my note')}</span></button><p class="muted" id="cb-dicte-info" style="font-size:14px;margin:4px 0">${CB('Votre voix s’écrit dans la case : relisez, corrigez si besoin, puis enregistrez.','Your voice is written into the box: read it, correct it if needed, then save.')}</p><textarea id="cb-note" placeholder="${CB('Sensations, sommeil, stress, cycle, médicaments pris…','How you feel, sleep, stress, cycle, medication taken…')}">${esc(j.note || '')}</textarea>
  <button class="btn" data-cb="note">${CB('Enregistrer ma note','Save my note')}</button>
  <h3>${CB('Mes statistiques','My statistics')}</h3>`;
  if (st.diff < 2) h += `<p class="muted">${CB('Les statistiques apparaissent dès deux journées difficiles notées (gêne moyenne ou forte).','Statistics appear after two difficult days are noted (moderate or strong discomfort).')}</p>`;
  else h += (st.lignes.length ? '<ul class="xlist">' + st.lignes.map(x => `<li style="display:block"><b>${esc(x.n)}</b> : ${CB(`présent dans ${x.d} de vos ${x.nd} journées difficiles (le jour même ou la veille), et dans ${x.a} de vos ${x.na} autres journées notées.`, `present on ${x.d} of your ${x.nd} difficult days (same day or day before), and on ${x.a} of your ${x.na} other noted days.`)}</li>`).join('') + '</ul>'
    : `<p class="muted">${CB('Aucun aliment ne revient pour l’instant dans plusieurs journées difficiles.','No food appears yet across several difficult days.')}</p>`)
    + `<div class="nuance">${CB('Ce sont des chiffres, pas une conclusion : un aliment présent un jour difficile n’en est pas forcément la cause. À vous d’en tirer vos décisions, et d’en parler à votre médecin si vous le souhaitez.','These are figures, not a conclusion: a food present on a difficult day is not necessarily the cause. The decisions are yours, and you can discuss them with your doctor.')}</div>`;
  if (st.diff >= 2 && typeof meteoStats === 'function'){ const ms = meteoStats(); if (ms.length) h += `<h3>${CB('Météo et journées difficiles','Weather and difficult days')}</h3><ul class="xlist">` + ms.map(x => `<li style="display:block"><b>${esc(x.l)}</b> : ${CB(`${x.d} de vos ${x.nd} journées difficiles, et ${x.a} de vos ${x.na} autres journées notées.`, `${x.d} of your ${x.nd} difficult days, and ${x.a} of your ${x.na} other noted days.`)}</li>`).join('') + '</ul>'; }
  if (typeof meteoReglagesHTML === 'function') h += meteoReglagesHTML();
  h += `<h3>${CB('Garder et partager','Keep and share')}</h3>
  <button class="btn alt" data-cb="imprimer">${CB('Récapitulatif à imprimer (pour mon médecin)','Printable summary (for my doctor)')}</button>
  <button class="btn alt" data-cb="sauver">${CB('Sauvegarder mon carnet (fichier)','Back up my journal (file)')}</button>
  <label class="btn alt" style="display:block;text-align:center;cursor:pointer">${CB('Restaurer une sauvegarde','Restore a backup')}<input type="file" id="cb-restaurer" accept="application/json" hidden></label>
  <p class="source">${CB('Votre carnet reste uniquement sur ce téléphone. Pensez à le sauvegarder de temps en temps.','Your journal stays only on this phone. Remember to back it up from time to time.')}</p>`;
  window._cbJour = d;
  $('#result-body').innerHTML = h; $('#result').hidden = false; document.body.classList.add('sheet-open');
}

/* ---------- Dictée dans le carnet : la voix s'écrit dans la case, la personne relit et corrige avant d'enregistrer.
   Pensé pour les personnes à mobilité réduite ou fatiguées. Sans reconnaissance vocale (iPhone installé), le micro du clavier prend le relais. ---------- */
document.addEventListener('click', e => {
  const b = e.target.closest('[data-dicte]'); if (!b) return;
  const champ = document.getElementById(b.dataset.dicte), info = $('#cb-dicte-info'); if (!champ) return;
  const EN = LANG === 'en', dire = t => { if (info) info.textContent = t; };
  const clavier = raison => { b.classList.remove('on'); champ.focus(); dire((raison ? raison + ' ' : '') + (EN ? 'Tap the microphone on your keyboard to dictate.' : 'Touchez le micro de votre clavier pour dicter.')); };
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return clavier('');
  if (b._r){ try { b._r.stop(); } catch(err){} return; }
  let r; try { r = new SR(); } catch(err){ return clavier(''); }
  r.lang = EN ? 'en-GB' : 'fr-FR'; r.interimResults = true; r.continuous = true;
  const sep = champ.tagName === 'TEXTAREA' ? ' ' : ', ', avant = champ.value.trim();
  let fini = '', demarre = false;
  b._r = r; b.classList.add('on'); dire(EN ? '● Listening… speak, then tap the microphone again to stop.' : '● Je vous écoute… parlez, puis touchez à nouveau le micro pour arrêter.');
  r.onstart = () => { demarre = true; };
  r.onresult = ev => {
    let prov = '';
    for (let i = ev.resultIndex; i < ev.results.length; i++){ const t = ev.results[i][0].transcript; if (ev.results[i].isFinal) fini += (fini ? ' ' : '') + t.trim(); else prov += t; }
    const tout = (fini + (prov ? ' ' + prov : '')).trim();
    champ.value = avant ? avant + (tout ? sep + tout : '') : tout;
  };
  r.onerror = ev => {
    const er = ev && ev.error;
    if (er === 'not-allowed' || er === 'service-not-allowed') return clavier(EN ? 'The microphone is not allowed here.' : 'Le micro n’est pas autorisé ici.');
    if (er === 'no-speech') return dire(EN ? 'I heard nothing. Tap the microphone and speak.' : 'Je n’ai rien entendu. Touchez le micro et parlez.');
  };
  r.onend = () => { b._r = null; b.classList.remove('on'); if (demarre) dire(EN ? 'Read what was written, correct it if needed, then save.' : 'Relisez ce qui est écrit, corrigez si besoin, puis enregistrez.'); track('carnet-dictee'); };
  try { r.start(); } catch(err){ b._r = null; return clavier(''); }
  setTimeout(() => { if (!demarre){ try { r.abort(); } catch(err){} b._r = null; clavier(EN ? 'Voice recognition did not start.' : 'La reconnaissance vocale n’a pas démarré.'); } }, 2500);
});
function carnetImprimer(){
  const c = carnet(), jours = joursListe(30).filter(d => c[d] && (c[d].repas.length || Object.keys(c[d].sens || {}).length || c[d].note)), st = carnetStats();
  const lignes = jours.map(d => `<tr><td>${d}</td><td>${esc(c[d].repas.map(r => r.t + (r.q ? ' (' + r.q + ')' : '')).join(', '))}</td><td>${esc(SENS.filter(([k]) => c[d].sens[k] != null).map(([k, l]) => CB(l[0], l[1]) + ' : ' + CB(NIV[c[d].sens[k]][0], NIV[c[d].sens[k]][1])).join(', '))}</td><td>${esc(c[d].note || '')}</td></tr>`).join('');
  const w = window.open('', '_blank'); if (!w) return;
  w.document.write(`<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><title>${CB('Carnet de bien-être','Wellbeing journal')}</title><style>body{font:13px system-ui,sans-serif;margin:24px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #ccc;padding:6px;vertical-align:top;text-align:left}th{background:#eee}</style></head><body>
  <h1>${CB('Carnet de bien-être','Wellbeing journal')} · ${esc(me().name || '')}</h1><p>${CB('30 derniers jours, noté par la personne elle-même dans l’appli Juste une Assiette. Document personnel, sans valeur de diagnostic.','Last 30 days, noted by the person in the Juste une Assiette app. Personal document, not a diagnosis.')}</p>
  <table><tr><th>${CB('Date','Date')}</th><th>${CB('Repas','Meals')}</th><th>${CB('Gênes notées','Discomfort noted')}</th><th>${CB('Note','Note')}</th></tr>${lignes}</table>
  ${st.lignes.length ? `<h2>${CB('Aliments présents lors des journées difficiles','Foods present on difficult days')}</h2><ul>${st.lignes.map(x => `<li>${esc(x.n)} : ${x.d}/${x.nd} ${CB('journées difficiles','difficult days')} · ${x.a}/${x.na} ${CB('autres journées','other days')}</li>`).join('')}</ul>` : ''}
  <script>window.print()<\/script></body></html>`);
  w.document.close();
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-cb], [data-cbs], [data-cbj], [data-cbdel]'); if (!b) return;
  const c = carnet(), d = window._cbJour || today(), j = jourDe(c, d);
  if (b.dataset.cbj){ return carnetFiche(b.dataset.cbj); }
  if (b.dataset.cbs){ j.sens[b.dataset.cbs] = +b.dataset.v; carnetSave(c); track('carnet-sens'); return carnetFiche(d); }
  if (b.dataset.cbdel != null){ j.repas.splice(+b.dataset.cbdel, 1); carnetSave(c); return carnetFiche(d); }
  const k = b.dataset.cb;
  if (k === 'ajout'){ const v = $('#cb-repas').value.trim(); if (!v) return; v.split(/,|;|\n/).map(s => s.trim()).filter(Boolean).forEach(t => j.repas.push({t, at: Date.now(), q: ''})); carnetSave(c); return carnetFiche(d); }
  if (k === 'note'){ j.note = $('#cb-note').value.trim(); carnetSave(c); b.textContent = CB('Note enregistrée ✓','Note saved ✓'); return; }
  if (k === 'imprimer') return carnetImprimer();
  if (k === 'sauver'){ const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({app: 'juste-une-assiette', v: 1, carnet: c}, null, 1)], {type: 'application/json'})); a.download = 'carnet-bien-etre-' + today() + '.json'; a.click(); track('carnet-sauvegarde'); }
});
document.addEventListener('change', e => {
  if (e.target.dataset && e.target.dataset.cbq != null){ const c = carnet(), d = window._cbJour || today(); jourDe(c, d).repas[+e.target.dataset.cbq].q = e.target.value; carnetSave(c); }
  if (e.target.id === 'cb-restaurer' && e.target.files[0]){
    e.target.files[0].text().then(t => { try { const o = JSON.parse(t); if (o && o.carnet){ const c = carnet(); Object.assign(c, o.carnet); carnetSave(c); carnetFiche(); } } catch(err){} });
  }
});

/* ---------- Météo du carnet (Membre) : Open-Meteo, gratuit, sans compte ----------
   Seule la ville choisie (ses coordonnées) est envoyée au service météo. Aucune localisation du téléphone. */
const MT = (f, e) => LANG === 'en' ? e : f;
const meteoLieu = () => store.get('meteo_lieu', null);
const meteoJours = () => store.get('meteo_jours', {});
const POLLENS = [['grass_pollen', ['Graminées', 'Grass']], ['birch_pollen', ['Bouleau', 'Birch']], ['alder_pollen', ['Aulne', 'Alder']], ['olive_pollen', ['Olivier', 'Olive']], ['ragweed_pollen', ['Ambroisie', 'Ragweed']], ['mugwort_pollen', ['Armoise', 'Mugwort']]];
async function meteoChercherVille(q){
  const r = await fetch('https://geocoding-api.open-meteo.com/v1/search?count=5&language=' + (LANG === 'en' ? 'en' : 'fr') + '&name=' + encodeURIComponent(q));
  const j = await r.json(); return (j.results || []).map(x => ({n: x.name + (x.admin1 ? ', ' + x.admin1 : '') + (x.country_code ? ' (' + x.country_code + ')' : ''), lat: +x.latitude.toFixed(2), lon: +x.longitude.toFixed(2)}));
}
async function meteoMaj(force){
  const L0 = meteoLieu(); if (!L0 || !(window.MEMBRE && MEMBRE.peut('membre'))) return;
  if (!force && store.get('meteo_maj', '') === today()) return;
  const base = `latitude=${L0.lat}&longitude=${L0.lon}&timezone=auto`, mj = meteoJours();
  try {
    const r = await fetch(`https://api.open-meteo.com/v1/forecast?${base}&past_days=31&forecast_days=2&daily=temperature_2m_max,temperature_2m_min,precipitation_sum`);
    const d = (await r.json()).daily; if (!d) return;
    d.time.forEach((t, i) => { mj[t] = Object.assign(mj[t] || {}, {tmax: d.temperature_2m_max[i], tmin: d.temperature_2m_min[i], pluie: d.precipitation_sum[i]}); });
  } catch(e){ return; }
  try { /* pression et humidité moyennes : demande à part, pour ne pas tout perdre si elle échoue */
    const r = await fetch(`https://api.open-meteo.com/v1/forecast?${base}&past_days=31&forecast_days=2&daily=pressure_msl_mean,relative_humidity_2m_mean`);
    const d = (await r.json()).daily;
    if (d && d.time) d.time.forEach((t, i) => { mj[t] = Object.assign(mj[t] || {}, {pres: d.pressure_msl_mean ? d.pressure_msl_mean[i] : null, hum: d.relative_humidity_2m_mean ? d.relative_humidity_2m_mean[i] : null}); });
  } catch(e){}
  try { /* pollens : Europe seulement, pendant la saison */
    const r = await fetch(`https://air-quality-api.open-meteo.com/v1/air-quality?${base}&forecast_days=1&hourly=${POLLENS.map(p => p[0]).join(',')}`);
    const h = (await r.json()).hourly;
    if (h){ const p = {}; POLLENS.forEach(([k]) => { const v = (h[k] || []).filter(x => x != null); if (v.length) p[k] = Math.round(Math.max(...v)); }); mj[today()] = Object.assign(mj[today()] || {}, {pollen: p}); }
  } catch(e){}
  const garde = joursListe(120); Object.keys(mj).forEach(k => { if (!garde.includes(k) && k < today()) delete mj[k]; });
  store.set('meteo_jours', mj); store.set('meteo_maj', today());
}
function meteoLigne(d){
  const m = meteoJours()[d]; if (!m) return '';
  const bits = [];
  if (m.tmax != null) bits.push(`${Math.round(m.tmin)} / ${Math.round(m.tmax)} °C`);
  if (m.pluie != null) bits.push(m.pluie >= 1 ? MT(`pluie ${m.pluie} mm`, `rain ${m.pluie} mm`) : MT('sec', 'dry'));
  if (m.pres != null) bits.push(`${Math.round(m.pres)} hPa`);
  if (m.hum != null) bits.push(MT(`humidité ${Math.round(m.hum)} %`, `humidity ${Math.round(m.hum)}%`));
  const pol = m.pollen ? POLLENS.filter(([k]) => m.pollen[k] > 0).map(([k, l]) => MT(l[0], l[1]) + ' ' + m.pollen[k]) : [];
  return `<p class="muted" style="font-size:14px;margin:4px 0">🌤 ${bits.join(' · ')}${pol.length ? '<br>' + MT('Pollens (grains/m³) : ', 'Pollen (grains/m³): ') + pol.join(', ') : ''}</p>`;
}
/* Repères météo d'une journée (mêmes seuils pour les statistiques et les rappels) */
function meteoTraits(d){
  const mj = meteoJours(), m = mj[d]; if (!m) return [];
  const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() - 1); const v = mj[x.toISOString().slice(0, 10)];
  const t = [];
  if (m.tmax != null && m.tmax >= 30) t.push(['chaud', MT('forte chaleur (30 °C ou plus)', 'strong heat (30 °C or more)')]);
  if (m.tmin != null && m.tmin <= 0) t.push(['froid', MT('gel (0 °C ou moins)', 'frost (0 °C or less)')]);
  if (m.pluie != null && m.pluie >= 5) t.push(['pluie', MT('journée pluvieuse (5 mm ou plus)', 'rainy day (5 mm or more)')]);
  if (m.pres != null && v && v.pres != null && v.pres - m.pres >= 8) t.push(['pression', MT('forte baisse de pression (8 hPa ou plus en un jour)', 'sharp pressure drop (8 hPa or more in a day)')]);
  return t;
}
function meteoStats(){
  const c = carnet(), notes = Object.keys(c).filter(d => Object.keys(c[d].sens || {}).length);
  const diff = notes.filter(d => pire(c[d]) >= 2), autres = notes.filter(d => pire(c[d]) < 2);
  const lab = {}, cd = {}, ca = {};
  diff.forEach(d => meteoTraits(d).forEach(([k, l]) => { lab[k] = l; cd[k] = (cd[k] || 0) + 1; }));
  autres.forEach(d => meteoTraits(d).forEach(([k, l]) => { lab[k] = l; ca[k] = (ca[k] || 0) + 1; }));
  return Object.keys(cd).filter(k => cd[k] >= 2).map(k => ({l: lab[k], d: cd[k], nd: diff.length, a: ca[k] || 0, na: autres.length}));
}
/* Rappels doux à l'ouverture de l'appli (désactivables) */
function meteoRappels(){
  if (!membreVisible()) return;
  if (!(window.MEMBRE && MEMBRE.peut('membre')) || !meteoLieu() || store.get('meteo_rappels', true) === false) return;
  const m = meteoJours()[today()]; if (!m || store.get('meteo_rappel_vu', '') === today()) return;
  const msgs = [], seasonal = (me().profiles || []).includes('saisonnier');
  meteoTraits(today()).forEach(([k]) => {
    if (k === 'chaud') msgs.push(MT(`Il fera jusqu’à ${Math.round(m.tmax)} °C aujourd’hui : pensez à boire de l’eau régulièrement, sans attendre d’avoir soif.`, `Up to ${Math.round(m.tmax)} °C today: remember to drink water regularly, before you feel thirsty.`));
    if (k === 'froid') msgs.push(MT(`Gel annoncé (${Math.round(m.tmin)} °C) : couvrez-vous bien en sortant.`, `Frost expected (${Math.round(m.tmin)} °C): wrap up warm when you go out.`));
    if (k === 'pluie') msgs.push(MT('Journée pluvieuse annoncée : prenez soin de vous.', 'A rainy day ahead: take care of yourself.'));
    if (k === 'pression') msgs.push(MT('La pression baisse nettement aujourd’hui : si vous y êtes sensible, accordez-vous du calme.', 'Pressure is dropping sharply today: if you are sensitive to it, allow yourself some calm.'));
  });
  const enceinte = (me().profiles || []).includes('enceinte');
  if (enceinte && meteoTraits(today()).some(([k]) => k === 'pression')) msgs.push(MT('Forte baisse de pression annoncée aujourd’hui (souvent avant un orage). Si votre terme approche, c’est peut-être le bon moment de vérifier que votre sac de maternité est prêt et que le numéro de la maternité est à portée de main. Au moindre doute, appelez votre maternité ou votre sage-femme.', 'A sharp pressure drop is expected today (often before a storm). If your due date is near, it may be a good time to check your maternity bag is ready and the maternity unit’s number is at hand. If in doubt, call your maternity unit or midwife.'));
  if (seasonal && m.pollen){ const pol = POLLENS.filter(([k]) => m.pollen[k] > 0).map(([k, l]) => MT(l[0], l[1]) + ' ' + m.pollen[k]); if (pol.length) msgs.push(MT('Pollens prévus aujourd’hui (grains/m³, valeur la plus haute) : ', 'Pollen expected today (grains/m³, highest value): ') + pol.join(', ') + '.'); }
  if (!msgs.length) return;
  let el = $('#meteo-rappel'); if (!el){ el = document.createElement('div'); el.id = 'meteo-rappel'; $('main').prepend(el); }
  el.className = 'soft'; el.style.marginBottom = '12px';
  el.innerHTML = msgs.map(t => `<p style="margin:0 0 6px">${esc(t)}</p>`).join('') + `<button class="link" id="meteo-ok">${MT('Merci, c’est noté','Thanks, noted')}</button>`;
  $('#meteo-ok').addEventListener('click', () => { store.set('meteo_rappel_vu', today()); el.remove(); });
}
/* Réglages météo, affichés dans le carnet */
function meteoReglagesHTML(){
  const L0 = meteoLieu(), on = store.get('meteo_rappels', true) !== false;
  return `<h3>${MT('Météo de mes journées','Weather of my days')}</h3>
  <p class="muted" style="font-size:14px">${L0 ? MT('Ville : ', 'Town: ') + '<b>' + esc(L0.n) + '</b>' : MT('Choisissez votre ville pour relier la météo à vos journées. Seule la ville est envoyée au service météo Open-Meteo.', 'Choose your town to link the weather to your days. Only the town is sent to the Open-Meteo weather service.')}</p>
  <div class="row"><input type="text" id="mt-ville" placeholder="${MT('Ex. : La Rochelle','E.g. La Rochelle')}"><button class="btn alt" data-mt="chercher" style="width:auto;padding:0 18px;margin:0">${MT('Chercher','Search')}</button></div><div id="mt-res"></div>
  ${L0 ? `<label class="check"><input type="checkbox" id="mt-rappels"${on ? ' checked' : ''}><span>${MT('Petits rappels selon la météo, à l’ouverture de l’appli','Gentle weather reminders when opening the app')}<small>${MT('Chaleur, gel, pluie, baisse de pression, pollens (profil allergie saisonnière).','Heat, frost, rain, pressure drop, pollen (seasonal allergy profile).')}</small></span></label>` : ''}`;
}
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-mt]'); if (!b) return;
  if (b.dataset.mt === 'chercher'){
    const q = $('#mt-ville').value.trim(); if (!q) return;
    $('#mt-res').innerHTML = `<p class="muted">${MT('Recherche…','Searching…')}</p>`;
    try { const l = await meteoChercherVille(q); window._mtRes = l;
      $('#mt-res').innerHTML = l.length ? '<ul class="table-list">' + l.map((x, i) => `<li><button class="link" data-mt="choisir" data-i="${i}" style="text-align:left">${esc(x.n)}</button></li>`).join('') + '</ul>' : `<p class="muted">${MT('Aucune ville trouvée.','No town found.')}</p>`;
    } catch(err){ $('#mt-res').innerHTML = `<p class="muted">${MT('Pas de connexion pour l’instant.','No connection right now.')}</p>`; }
  }
  if (b.dataset.mt === 'choisir' && window._mtRes){ store.set('meteo_lieu', window._mtRes[+b.dataset.i]); track('meteo-ville'); await meteoMaj(true); carnetFiche(window._cbJour); }
});
document.addEventListener('change', e => { if (e.target.id === 'mt-rappels') store.set('meteo_rappels', e.target.checked); });


/* ---------- Effacer mes données : visible dans le Menu ----------
   Garde seulement le statut Membre payé et le compteur des analyses d'essai (pas des données personnelles). */
function effacerDonnees(){
  const garder = {};
  ['membre', 'essai_usage'].forEach(k => { try { const v = localStorage.getItem(k); if (v != null) garder[k] = v; } catch(e){} });
  try { localStorage.clear(); } catch(e){}
  Object.keys(garder).forEach(k => { try { localStorage.setItem(k, garder[k]); } catch(e){} });
}
window.effacerDonnees = effacerDonnees;
function ficheEffacer(){
  const carnetN = Object.keys(store.get('carnet', {})).length, membre = window.MEMBRE && MEMBRE.niveau() !== 'gratuit';
  $('#result-body').innerHTML = `<h2>${HL('Effacer mes données','Delete my data')}</h2>
  <p>${HL('Tout ce que vous avez saisi est enregistré uniquement sur ce téléphone. Vous pouvez l’effacer à tout moment.','Everything you entered is stored only on this phone. You can delete it at any time.')}</p>
  <div class="soft"><p style="margin:0 0 4px"><b>${HL('Sera effacé','Will be deleted')}</b></p><p style="margin:0">${HL('Profils et personnes de la tablée, allergies, listes, produits de confiance, journée, carnet de bien-être et météo, panier, cycle, goûts, historique des scans, réglages.','Profiles and table members, allergies, lists, trusted products, day, wellbeing journal and weather, basket, cycle, tastes, scan history, settings.')}</p></div>
  ${membre ? `<div class="soft"><p style="margin:0">${HL('Votre statut Membre est conservé : vous ne perdez pas ce que vous avez payé.','Your Member status is kept: you do not lose what you paid for.')}</p></div>` : ''}
  ${carnetN ? `<div class="soft" style="border:1.5px solid var(--deep)"><p style="margin:0 0 8px">${HL('Votre carnet contient ' + carnetN + ' journées. Pensez à le sauvegarder avant, si vous voulez le garder.','Your journal holds ' + carnetN + ' days. Back it up first if you want to keep it.')}</p><button class="btn alt" data-hub="carnet">${HL('Ouvrir mon carnet pour le sauvegarder','Open my journal to back it up')}</button></div>` : ''}
  <button class="btn" id="eff-go" style="background:var(--rouge);border-color:var(--rouge)">${HL('Effacer toutes mes données de ce téléphone','Delete all my data from this phone')}</button>
  <p id="eff-msg" class="muted" aria-live="polite"></p>`;
  $('#result').hidden = false; document.body.classList.add('sheet-open');
}
document.addEventListener('click', e => {
  const b = e.target.closest('#eff-go'); if (!b) return;
  if (!b.dataset.sure){ b.dataset.sure = '1'; b.textContent = HL('Confirmer : tout effacer','Confirm: delete everything'); $('#eff-msg').textContent = HL('Touchez à nouveau pour confirmer. Cette action ne peut pas être annulée.','Tap again to confirm. This cannot be undone.'); return; }
  effacerDonnees(); track('donnees-effacees');
  try { caches.keys().then(k => k.forEach(n => caches.delete(n))); } catch(err){}
  $('#eff-msg').textContent = HL('Tout est effacé. L’appli va redémarrer.','Everything is deleted. The app will restart.');
  setTimeout(() => location.reload(), 1200);
});

function start(){
  $('#welcome').hidden = true;
  $('#me-name').value = me().name;
  $('#me-checks').innerHTML = profileChecks('mep', me().profiles);
  $('#new-checks').innerHTML = profileChecks('newp', []);
  renderPeople(); renderSearch(); renderHistory(); renderDay(); renderProfileBar(); renderOptions();
  $('#info-feedback').innerHTML = feedbackLink(null);
  $('#mesures').innerHTML = mesuresHTML();
  readSharedLink();
  readRecipeLink();
  readCodeLink();
  setTimeout(ideeDuMois, 1500);
  setTimeout(() => { meteoMaj().then(meteoRappels).catch(() => {}); }, 1200);
}
window.addEventListener('hashchange', () => { readRecipeLink(); readCodeLink(); });
if (!people){
  $('#w-checks').innerHTML = profileChecks('wp', ['intolerance']);
  $('#welcome').hidden = false;
  $('#welcome-form').addEventListener('submit', e => {
    e.preventDefault();
    const profiles = [...document.querySelectorAll('[name=wp]:checked')].map(x => x.value).filter(x => x !== 'libre');
    people = [{id: 'moi', name: $('#w-name').value.trim() || T('Moi'), profiles}]; savePeople(); start(); askAllergies(me()); if (!document.querySelector('#al-save')) askRestr(me()); if (!document.querySelector('#al-save, #rs-save')) askKid(me()); if (!document.querySelector('#al-save, #rs-save, #k-save')) askAdditif(me());
  });
} else start();

window.APP = {renderHistory, people: () => actifs()};
offlineBadge();

/* Hors ligne : seulement sur un vrai site (GitHub Pages…) */
try { if ('serviceWorker' in navigator && location.protocol === 'https:' && !(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform())) navigator.serviceWorker.register('sw.js').catch(() => {}); } catch(e){}
}

/* ---------- Rappels cliquables ----------
   Toute mention entre guillemets d'une rubrique de l'appli (« Ma liste », « Mon cycle »…)
   devient un lien qui y mène directement, partout où elle apparaît. */
(function(){
  const LIENS = {
    'ma liste': 'sens', 'my list': 'sens',
    'mes allergies': 'allergies', 'my allergies': 'allergies',
    "j'ai réagi": 'reagi', 'j’ai réagi': 'reagi', 'i reacted': 'reagi',
    'lexique': 'lexique', 'glossary': 'lexique',
    'préparer un voyage': 'voyage', 'prepare a trip': 'voyage',
    'mon profil': 'profil', 'my profile': 'profil',
    'mes invités': 'table', 'my guests': 'table',
    'mon cycle': 'cycle', 'my cycle': 'cycle', 'phase estimée': 'cycle', 'estimated phase': 'cycle',
    'mon carnet de bien-être': 'carnet', 'mon carnet': 'carnet', 'my wellbeing journal': 'carnet', 'my journal': 'carnet',
    'mon statut': 'statut', 'my status': 'statut',
    'mon petit kit': 'kit', 'my kit': 'kit',
    'ma journée': 'journee', 'my day': 'journee',
    'magasins autour de moi': 'carte', 'shops around me': 'carte',
    'mentions légales': 'mentions', 'legal notice': 'mentions'
  };
  const RE = /([«“]\s?)([^«»“”]{2,40}?)(\s?[»”])/g;
  const INTERDIT = 'BUTTON,A,LABEL,TEXTAREA,INPUT,SELECT,OPTION,SCRIPT,STYLE,NAV,SUMMARY';
  const cle = s => s.toLowerCase().replace(/\s*›$/, '').replace(/\s+/g, ' ').trim();
  function traiter(racine){
    if (!racine || racine.nodeType !== 1 || racine.closest(INTERDIT)) return;
    const w = document.createTreeWalker(racine, NodeFilter.SHOW_TEXT, {acceptNode: n => (/[«“]/.test(n.nodeValue) && !n.parentElement.closest(INTERDIT)) ? 1 : 3});
    const nodes = []; let n; while ((n = w.nextNode())) nodes.push(n);
    nodes.forEach(t => {
      const v = t.nodeValue; let m, last = 0, frag = null; RE.lastIndex = 0;
      while ((m = RE.exec(v))){
        const k = LIENS[cle(m[2])]; if (!k) continue;
        frag = frag || document.createDocumentFragment();
        frag.append(v.slice(last, m.index));
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'link rlink'; b.dataset.hub = k; b.textContent = m[0];
        frag.append(b); last = m.index + m[0].length;
      }
      if (frag){ frag.append(v.slice(last)); t.replaceWith(frag); }
    });
  }
  let file = new Set(), prevu = false;
  const obs = new MutationObserver(ms => {
    ms.forEach(m => m.addedNodes.forEach(x => { if (x.nodeType === 1) file.add(x); else if (x.nodeType === 3 && x.parentElement) file.add(x.parentElement); }));
    if (!prevu){ prevu = true; requestAnimationFrame(() => { prevu = false; const f = [...file]; file = new Set(); obs.disconnect(); f.forEach(traiter); obs.observe(document.body, {childList: true, subtree: true}); }); }
  });
  /* Un lien dans une fiche ouverte la referme avant d'ouvrir la rubrique */
  document.addEventListener('click', e => { const r = document.getElementById('result'); if (e.target.closest('.rlink') && r && !r.hidden){ r.hidden = true; document.body.classList.remove('sheet-open'); } }, true);
  const go = () => { traiter(document.body); obs.observe(document.body, {childList: true, subtree: true}); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
})();

/* Appli native : toute erreur imprévue s'affiche dans la barre d'état au lieu de passer inaperçue */
if (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform()) window.addEventListener('unhandledrejection', e => { try { const m = e.reason && (e.reason.message || e.reason); const el = document.getElementById('scan-status'); if (m && el) el.textContent = 'Erreur : ' + m; } catch(err){} });
