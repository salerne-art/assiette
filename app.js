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
function profileColor(ev, p, person){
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
  if (p === 'ceto'){
    if (n && n.carbs != null) return step(n.carbs, [5,10,20]);
    return ev.foods && ev.foods.length ? [0,2,3][carbClass(ev)] : null;
  }
  if (!n) return null;
  return null;
}
function personVerdict(ev, person){
  const lines = person.profiles.filter(p => !['info','sens'].includes(PROFILES[p].kind)).map(p => ({p, c: profileColor(ev, p, person)}));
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
  const who = people.filter(hasTsa); if (!who.length || ev.empty) return '';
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


/* ---------- Goûts : j'aime, je n'aime pas (pour tout le monde) ---------- */
const GL = (f, e) => LANG === 'en' ? e : f;
function tasteHits(ev, p){
  const g = p.gout || {}; const t = norm(ev.title + ' ' + (ev.text || ''));
  const has = w => { const n = norm(w).trim(); return n && (t.includes(' ' + n + ' ') || t.includes(' ' + n + 's ') || t.includes(' ' + n + 'x ')); };
  return {like: (g.like || []).filter(has), dislike: (g.dislike || []).filter(has)};
}
function tasteBlock(ev){
  if (ev.empty) return '';
  const rows = people.map(p => ({p, r: tasteHits(ev, p)})).filter(x => x.r.like.length || x.r.dislike.length);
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

/* ---------- Rendu d'un résultat ---------- */
const COLORS = ['vert','jaune','orange','rouge'];
function gauge(label, c, word, hint){
  const pos = c == null ? '' : `style="--pos:${c}"`;
  return `<div class="gauge ${c == null ? 'unknown' : COLORS[c]}">
    <div class="gtop"><span class="glab">${esc(label)}</span><span class="gword">${esc(c == null ? T('Pas assez de données') : word)}</span></div>
    <div class="gbar" ${pos}><i></i><i></i><i></i><i></i>${c == null ? '' : '<b></b>'}</div>
    ${hint ? `<p class="ghint">${esc(hint)}</p>` : ''}</div>`;
}
function dot(c){ return `<span class="dot ${c == null ? 'unknown' : COLORS[c]}"></span>`; }

let lastEv = null;
const fmt = v => v == null || isNaN(v) ? null : (Math.round(v * 10) / 10).toLocaleString(LANG === 'en' ? 'en-GB' : 'fr-FR');
function nutritionBlock(ev, m){
  const n = ev.nutr; if (!n) return '';
  const has = k => m.profiles.includes(k);
  if (!has('healthy') && !has('diabete') && !has('ceto')) return '';
  const g = ev.portion || 100, per = (v100, vs) => vs != null ? vs : v100 != null ? v100 * g / 100 : null;
  const carbsP = per(n.carbs, n.carbsServing), kcalP = per(n.kcal, n.kcalServing);
  if (n.carbs == null && n.kcal == null) return `<div class="soft">${T('Pas de repères nutritionnels pour ce produit.')}</div>`;
  let h = `<div class="nutri"><h3>${T('Repères nutritionnels')}</h3>`;
  if (has('diabete') && carbsP != null) h += `<p class="big">${T('DIABETE_BIG', {c: esc(fmt(carbsP)), g: esc(fmt(g))})}</p><p class="muted">${T('DIABETE_SMALL', {s: esc(fmt(per(n.sugars, null)) ?? '?'), f: esc(fmt(per(n.fiber, null)) ?? '?')})}</p>`;
  h += `<table class="nt"><tr><th></th><th>100 g</th><th>${T('Portion')} ${esc(fmt(g))} g</th></tr>` +
    [[T('Calories'), n.kcal, kcalP, ' kcal'], [T('Glucides'), n.carbs, carbsP, ' g'], [T('dont sucres'), n.sugars, per(n.sugars, null), ' g'], [T('Matières grasses'), n.fat, per(n.fat, null), ' g'], [T('Fibres'), n.fiber, per(n.fiber, null), ' g']]
    .filter(r => r[1] != null).map(r => `<tr><td>${r[0]}</td><td>${esc(fmt(r[1]))}${r[3]}</td><td>${esc(fmt(r[2]))}${r[3]}</td></tr>`).join('') + `</table>`;
  h += `<details><summary>${T('Sans balance : repères avec un verre')}</summary>${mesuresHTML()}</details>`;
  if (has('healthy') || has('diabete')) h += `<div class="row add"><input id="portion" inputmode="decimal" value="${esc(g)}" aria-label="${T('Portion en grammes')}"><span>g</span><button class="btn alt" id="add-day">${T('Ajouter à ma journée')}</button></div>`;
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
const VERDICT = c => LANG === 'en'
  ? [ 'Suits you', 'In moderation', 'With caution', 'Better avoided today'][c] ?? 'Not enough information'
  : [ 'Ça vous convient', 'Avec modération', 'Avec prudence', "Plutôt à éviter aujourd'hui"][c] ?? "Pas assez d'informations";

function renderResult(ev){
  lastEv = ev;
  const m = me();
  const histProfiles = m.profiles.filter(p => PROFILES[p].kind === 'hist');
  const nutProfiles = m.profiles.filter(p => PROFILES[p].kind === 'nut');
  let h = `<div class="rhead">${ev.img ? `<img src="${esc(ev.img)}" alt="">` : ''}<div><h2>${esc(ev.title)}</h2>${ev.subtitle ? `<p class="muted">${esc(ev.subtitle)}</p>` : ''}</div></div>`;
  {
    const v = personVerdict(ev, m).worst, c = ev.empty ? null : v;
    const flagged = ev.foods.filter(f => f.l >= 2).map(f => f.n).concat(ev.adds.filter(x => x.c === 'hist').map(x => x.n));
    const say = [ev.title, VERDICT(c)].concat(flagged.length ? [(LANG === 'en' ? 'Points of attention: ' : 'Points d\'attention : ') + flagged.join(', ')] : []).join('. ');
    h += verdictHTML(c, VERDICT(c), say);
  }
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
  h += sensBlock(ev);
  h += tasteBlock(ev);

  if (people.length > 1){
    h += `<h3>${T('À la tablée')}</h3><ul class="table-list">` + people.map(p => {
      const v = personVerdict(ev, p);
      const detail = v.lines.filter(l => l.c != null).map(l => (l.p === 'qualite' ? T('qualité') : PROFILES[l.p].n.toLowerCase())).join(', ');
      return `<li>${dot(v.worst)}<b>${esc(p.name)}</b><span class="muted">${esc(v.worst == null ? T('pas assez de données') : T(v.worst === 0 ? 'plutôt doux' : v.worst === 3 ? 'plutôt à éviter' : 'avec prudence') + ' · ' + detail)}</span></li>`;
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
  if (ev.code){
    const fr = friendsWith(ev.code);
    if (fr.length) h += `<div class="soft"><b>✓ ${esc(LANG === 'en' ? 'In the trusted list of ' : 'Dans la liste de confiance de ')}${esc(fr.join(', '))}</b></div>`;
    h += `<button class="btn alt" id="trust">${isTrusted(ev.code) ? (LANG === 'en' ? 'My trusted product ✓' : 'Mon produit de confiance ✓') : (LANG === 'en' ? 'Add to my trusted products' : 'Ajouter à mes produits de confiance')}</button>`;
  }
  if (!ev.empty) h += `<button class="btn alt" id="keep">${LANG === 'en' ? 'Keep in the basket' : 'Garder dans le panier'}</button>`;
  if (!ev.empty && !h.includes('id="add-day"')) h += `<button class="btn alt" id="ate">${LANG === 'en' ? 'I ate this' : "J'ai mangé ça"}</button>`;
  if (window.EXT) h += EXT.foodBlock(ev);
  h += feedbackLink(ev);
  h += `<p class="source">${esc(SOURCE)}</p>`;
  $('#result-body').innerHTML = h;
  $('#result').hidden = false;
  document.body.classList.add('sheet-open');
  try { $('#bigverdict').focus(); } catch(e){}
}
function feedbackLink(ev){
  if (!window.CONTACT_EMAIL) return '';
  const m = me();
  const body = `${T('Produit : ')}${ev ? ev.title : '-'}${ev && ev.code ? ' (code ' + ev.code + ')' : ''}\n${T('Mon profil : ')}${m.profiles.map(p => PROFILES[p].n).join(', ') || T('sans contrainte')}\nLangue / language : ${LANG}\n\n${T('Mon avis :')}\n`;
  return `<a class="btn alt" href="mailto:${encodeURIComponent(CONTACT_EMAIL)}?subject=${encodeURIComponent(T('Mon avis sur Juste une Assiette'))}&body=${encodeURIComponent(body)}">${T('Donner mon avis')}${ev ? T(' sur ce résultat') : ''}</a>`;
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
  if (e.target.closest('#trust')){
    toggleTrust(lastEv); const b = e.target.closest('#trust'); b.textContent = isTrusted(lastEv.code) ? (LANG === 'en' ? 'My trusted product ✓' : 'Mon produit de confiance ✓') : (LANG === 'en' ? 'Add to my trusted products' : 'Ajouter à mes produits de confiance'); return;
  }
  if (e.target.closest('#keep')){
    basketAdd(lastEv); const b = e.target.closest('#keep'); b.textContent = LANG === 'en' ? 'In the basket' : 'Dans le panier'; b.disabled = true; return;
  }
  if (e.target.closest('#ate')){
    addToDay(dayItem(lastEv)); const b = e.target.closest('#ate'); b.textContent = LANG === 'en' ? 'Added to my day' : 'Ajouté à ma journée'; b.disabled = true; return;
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
function addToDay(item){ const j = getDay(); j.items.push(item); store.set('journee', j); renderDay(); }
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
  const m = me(), hp = m.profiles.filter(p => PROFILES[p].kind === 'hist');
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
    $('#day').innerHTML = `<h3>${T('Ma journée')}</h3><p class="muted">${LL("Après une analyse, touchez « J'ai mangé ça » : l'appli fait le bilan doux de votre journée et vous suggère un repas suivant adapté. Simplement pour savoir, sans calcul.","After an analysis, tap “I ate this”: the app gives a gentle summary of your day and suggests a fitting next meal. Just to know, no counting.")}</p>`;
    return;
  }
  const items = j.items, last = items[items.length - 1];
  const hist = m.profiles.some(p => PROFILES[p].kind === 'hist');
  let h = `<h3>${T('Ma journée')}</h3><ul class="dayl">${items.map(x => `<li>${dot(x.h == null ? null : x.h)} <span>${esc(x.t)}</span>${x.kcal != null ? `<small>${esc(fmt(x.g))} g · ${esc(fmt(x.kcal) ?? '?')} kcal · ${esc(fmt(x.carbs) ?? '?')} ${T('g glucides')}</small>` : ''}</li>`).join('')}</ul>`;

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
  if (has('diabete')){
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
  } else if (hist || has('ceto') || has('diabete') || has('healthy')){
    h += `<p class="muted">${LL('Rien de particulier à rééquilibrer pour le moment.','Nothing in particular to rebalance for now.')}</p>`;
  }
  h += `<button class="link" id="day-reset">${T('Remettre à zéro')}</button>`;
  $('#day').innerHTML = h;
}
$('#day').addEventListener('click', e => { if (e.target.id === 'day-reset'){ store.set('journee', {date: today(), items: []}); renderDay(); } });
$('#result-close').addEventListener('click', () => { try { speechSynthesis.cancel(); } catch(e){} $('#result').hidden = true; document.body.classList.remove('sheet-open'); });

/* ---------- Open Food Facts ---------- */
const OFF_FIELDS = 'serving_size,serving_quantity,product_name_en,ingredients_text_en,product_name_fr,product_name,brands,ingredients_text_fr,ingredients_text,additives_tags,nova_group,labels_tags,categories_tags,nutriments,image_front_small_url';
/* Mémoire des produits : chaque produit trouvé reste sur le téléphone, pour répondre hors ligne */
const PCACHE = 'produits';
function cacheProduct(code, p){
  const n = p.nutriments || {};
  const keep = {product_name: p.product_name, product_name_fr: p.product_name_fr, product_name_en: p.product_name_en, brands: p.brands,
    ingredients_text: p.ingredients_text, ingredients_text_fr: p.ingredients_text_fr, ingredients_text_en: p.ingredients_text_en,
    additives_tags: p.additives_tags, nova_group: p.nova_group, labels_tags: p.labels_tags, categories_tags: (p.categories_tags || []).slice(0, 12), serving_quantity: p.serving_quantity,
    nutriments: {carbohydrates_100g: n.carbohydrates_100g, sugars_100g: n.sugars_100g, fat_100g: n.fat_100g, fiber_100g: n.fiber_100g, 'energy-kcal_100g': n['energy-kcal_100g'], 'energy-kcal_serving': n['energy-kcal_serving'], carbohydrates_serving: n.carbohydrates_serving}, _t: Date.now()};
  const all = store.get(PCACHE, {}); all[code] = keep;
  const codes = Object.keys(all); if (codes.length > 1500) codes.sort((x, y) => all[x]._t - all[y]._t).slice(0, codes.length - 1500).forEach(k => delete all[k]);
  store.set(PCACHE, all);
}
const cachedProduct = code => (store.get(PCACHE, {}))[code] || null;
async function lookup(code){
  if (window.EXT && EXT.u !== 'a') return EXT.lookup(code);
  status(T('Recherche du produit…'));
  let p = null, offline = false;
  try {
    const r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=${OFF_FIELDS}`);
    const j = await r.json();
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
    code, nutr: {carbs: n.carbohydrates_100g, sugars: n.sugars_100g, fat: n.fat_100g, fiber: n.fiber_100g, kcal: n['energy-kcal_100g'], kcalServing: n['energy-kcal_serving'], carbsServing: n.carbohydrates_serving}, source: 'produit'
  });
  ev.brand = p.brands || '';
  ev.portion = +p.serving_quantity > 0 ? +p.serving_quantity : null;
  if (!ev.portion){ ev.nutr.kcalServing = null; ev.nutr.carbsServing = null; }
  status(''); remember(ev.title, code); renderResult(ev);
}
function notFound(code){
  $('#result-body').innerHTML = `<h2>${T('Produit inconnu')}</h2><div class="soft">${T('NOTFOUND', {c: esc(code)})}</div><button class="btn" id="nf-photo">${T('Photographier les ingrédients')}</button><p class="source">${T('Vous pouvez aussi ajouter ce produit sur openfoodfacts.org pour aider les suivants.')}</p>`;
  $('#result').hidden = false; document.body.classList.add('sheet-open');
  $('#nf-photo').addEventListener('click', () => { $('#result').hidden = true; document.body.classList.remove('sheet-open'); $('#ing-photo').click(); });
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
let stream = null, zxing = null, scanning = false;
async function startScan(){
  if (scanning) return stopScan();
  const video = $('#video');
  scanning = true; $('#scan-btn').textContent = T('Arrêter'); $('#viewfinder').classList.add('on');
  status(T('Visez le code-barres'));
  try {
    if ('BarcodeDetector' in window){
      const det = new BarcodeDetector({formats: ['ean_13','ean_8','upc_a','upc_e']});
      stream = await navigator.mediaDevices.getUserMedia({video: {facingMode: 'environment'}});
      video.srcObject = stream; await video.play();
      const loop = async () => {
        if (!scanning) return;
        try { const c = await det.detect(video); if (c.length) return found(c[0].rawValue); } catch(e){}
        requestAnimationFrame(loop);
      };
      loop();
    } else {
      if (!window.ZXing) await loadScript('https://unpkg.com/@zxing/library@0.21.3/umd/index.min.js');
      zxing = new ZXing.BrowserMultiFormatReader();
      await zxing.decodeFromVideoDevice(undefined, video, res => { if (res && scanning) found(res.getText()); });
    }
  } catch(e){
    stopScan();
    status(T("La caméra n'est pas accessible ici. Autorisez-la dans les réglages, ou tapez le code sous le code-barres."));
  }
}
function stopScan(){
  scanning = false; $('#scan-btn').textContent = T('Scanner un code-barres'); $('#viewfinder').classList.remove('on');
  if (stream){ stream.getTracks().forEach(t => t.stop()); stream = null; }
  if (zxing){ try { zxing.reset(); } catch(e){} zxing = null; }
}
function found(code){ stopScan(); try { navigator.vibrate && navigator.vibrate(60); } catch(e){} lookup(code); }
$('#scan-btn').addEventListener('click', startScan);
$('#code-form').addEventListener('submit', e => { e.preventDefault(); const v = $('#code').value.replace(/\D/g,''); if (v.length >= 8) lookup(v); else status(T('Un code-barres compte 8 ou 13 chiffres.')); });

/* ---------- Lecture de texte sur photo (OCR) ---------- */
async function ocr(file, out, msg){
  msg.textContent = T('Lecture de la photo… (la première fois, cela peut prendre une minute)');
  try {
    if (!window.Tesseract) await loadScript('https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js');
    const r = await Tesseract.recognize(file, LANG === 'en' ? 'eng' : 'fra', {logger: m => { if (m.status === 'recognizing text') msg.textContent = T('Lecture… {p} %', {p: Math.round(m.progress * 100)}); }});
    const txt = r.data.text.trim(), conf = r.data.confidence || 0;
    const words = txt.split(/[\s,;.:()]+/).filter(Boolean);
    const good = words.filter(w => /^[a-zà-ÿœæ'’-]{3,}$/i.test(w)).length / Math.max(words.length, 1);
    out.value = txt;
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
  $('#help-photo').addEventListener('click', () => { $('#result').hidden = true; document.body.classList.remove('sheet-open'); $('#ing-photo').click(); });
}
$('#ing-photo').addEventListener('change', async e => {
  const f = e.target.files[0]; if (!f) return;
  e.target.value = '';
  status(LANG === 'en' ? 'Reading the photo…' : 'Lecture de la photo…');
  const code = await barcodeFromImage(f);
  if (code){ status(''); return lookup(code); }
  status('');
  $('#ing-panel').open = true;
  $('#ing-msg').textContent = T('Lecture de la photo… (la première fois, cela peut prendre une minute)');
  try { $('#ing-panel').scrollIntoView({behavior: 'smooth', block: 'start'}); } catch(err){ $('#ing-panel').scrollIntoView(); }
  const ok = await ocr(f, $('#ing-text'), $('#ing-msg'));
  if (ok) analyseIngredients();
  else if ($('#ing-msg').dataset.bad) photoHelp();
});
function analyseIngredients(){
  const text = $('#ing-text').value; if (!text.trim()) return;
  if (window.EXT && EXT.u !== 'a') return EXT.analyseText(text);
  let t = norm(text), extra = [];
  for (const x of DKW){ if (x.re.test(t)){ extra.push(x.d.i); t = t.replace(x.re, ' '); } }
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
    const worst = Math.max(...people.map(p => personVerdict(ev, p).worst ?? 0));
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
$('#menu-photo').addEventListener('change', async e => {
  const f = e.target.files[0]; if (!f) return;
  if (await ocr(f, $('#menu-text'), $('#menu-msg'))) analyseMenu($('#menu-text').value);
  e.target.value = '';
});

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

/* ---------- Recherche d'aliments frais ---------- */
function renderSearch(){
  const q = norm($('#search').value).trim();
  const list = FOODS.filter(f => !q || norm(f.n + ' ' + f.k.join(' ')).includes(q)).slice(0, 60);
  $('#food-list').innerHTML = list.map(f => {
    const ev = evaluate({title: f.n, rawFood: f, source: 'aliment'});
    return `<li><button data-f="${esc(f.id)}">${dot(personVerdict(ev, me()).worst)}<span><b>${esc(f.n)}</b><small>${esc(f.g)}</small></span></button></li>`;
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
    ${(() => { const d = people.map(p => ({p, r: tasteHits(ev, p)})).filter(x => x.r.dislike.length); return d.length ? `<p class="muted" style="margin:4px 0 0;font-size:13px">${esc(d.map(x => x.p.name + ' ' + GL('n’aime pas : ','dislikes: ') + x.r.dislike.join(', ')).join(' · '))}</p>` : ''; })()}
    <div style="display:flex;flex-wrap:wrap;gap:4px 14px;margin-top:4px">${people.map(p => `<span style="display:inline-flex;gap:6px;align-items:center;font-size:14px">${dot(personVerdict(ev, p).worst)}${esc(p.name)}</span>`).join('')}</div></li>`).join('') + `</ul>`;
  /* Bilan : de quoi faire un repas, personne par personne */
  h += `<h3>${BL('De quoi faire un repas ?','Enough for a meal?')}</h3><ul class="table-list">` + people.map(p => {
    const ok = {}; evs.forEach(({it, ev}) => { const w = personVerdict(ev, p).worst; if (w == null || w <= 1) ok[it.fam] = true; });
    const meal = ok.prot && ok.leg;
    const miss = ['prot','leg','fec'].filter(f => !ok[f]).map(f => FAM[f].toLowerCase());
    const prof = p.profiles.map(x => PROFILES[x].n).join(', ');
    return `<li>${dot(meal ? 0 : ok.prot || ok.leg ? 1 : 3)}<div><b>${esc(p.name)}</b>${prof ? ` <small style="display:inline">· ${esc(prof)}</small>` : ''}<p class="muted" style="margin:2px 0 0;font-size:14px">${meal ? BL('De quoi faire un repas','Enough for a meal') + (ok.fec ? '' : BL(' (sans féculent adapté)',' (no suitable starch)')) : BL('Il manque : ','Missing: ') + esc(miss.join(', '))}</p></div></li>`;
  }).join('') + people.filter(hasTsa).map(p => {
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
  let h = `<h3>${SL('Ma liste à partager','My list to share')}</h3><p class="muted" style="font-size:14px">${SL('Pour un repas chez des amis : vos produits de confiance, marque comprise. Ajoutez-les depuis un résultat de scan, ou écrivez-les ici.','For a meal at friends’: your trusted products, brand included. Add them from a scan result, or type them here.')}</p>`;
  h += trusted.length || free.length ? '<ul class="table-list">' + trusted.map(x => `<li style="justify-content:space-between"><span><b>${esc(x.t)}</b>${x.b ? ` <small style="display:inline">· ${esc(x.b)}</small>` : ''}</span><button class="link" data-tdel="${esc(x.c)}">${SL('Retirer','Remove')}</button></li>`).join('') + free.map((x, i) => `<li style="justify-content:space-between"><span>${esc(x)}</span><button class="link" data-fdel="${i}">${SL('Retirer','Remove')}</button></li>`).join('') + '</ul>' : `<div class="soft">${SL('Aucun produit de confiance pour l’instant.','No trusted product yet.')}</div>`;
  h += `<div class="row"><input type="text" id="free-item" placeholder="${SL('Ex. : huile d’olive Émile Noël, fruitée','E.g. Émile Noël olive oil, fruity')}" aria-label="${SL('Ajouter un produit','Add a product')}"><button class="btn alt" id="free-add" style="width:auto;padding:0 18px;margin:0">${SL('Ajouter','Add')}</button></div>
    <label class="check"><input type="checkbox" id="share-avoid"><span>${SL('Joindre ce que j’évite (ma liste de sensibilités)','Include what I avoid (my sensitivities list)')}<small>${SL('À vous de choisir : ce sont des informations personnelles.','Your choice: this is personal information.')}</small></span></label>
    <label class="check"><input type="checkbox" id="share-taste" checked><span>${SL('Joindre mes goûts (j’aime, je n’aime pas)','Include my tastes (likes, dislikes)')}</span></label>
    <button class="btn" id="share-go">${SL('Partager ma liste','Share my list')}</button><div id="share-out"></div>`;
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
    const txt = shareText(shareData($('#share-avoid').checked));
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

/* ---------- Tablée ---------- */
function profileChecks(name, sel){
  return Object.entries(PROFILES).map(([k, p]) => `<label class="check"><input type="checkbox" name="${name}" value="${k}" ${sel.includes(k) ? 'checked' : ''}><span><b>${esc(p.n)}</b><small>${esc(p.d)}</small></span></label>`).join('');
}
function renderPeople(){
  setTimeout(renderBasket); setTimeout(renderShare);
  $('#people').innerHTML = people.map((p, i) => `<li><div><b>${esc(p.name)}</b><small>${esc(p.profiles.map(x => PROFILES[x].n).join(' · ') || T('Sans contrainte'))}</small></div><span style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;justify-content:flex-end"><button class="link" data-gout="${esc(p.id)}">${GL('Goûts','Tastes')}</button>${hasTsa(p) ? `<button class="link" data-sens="${esc(p.id)}">${XL('Sensoriel','Sensory')}</button>` : ''}${i ? `<button class="link" data-del="${esc(p.id)}">${T('Retirer')}</button>` : '<span class="muted">' + T('vous') + '</span>'}</span></li>`).join('');
}
$('#people').addEventListener('click', e => {
  const b = e.target.closest('[data-del]'); if (!b) return;
  people = people.filter(p => p.id !== b.dataset.del); savePeople(); renderPeople(); renderSearch();
});
$('#person-form').addEventListener('submit', e => {
  e.preventDefault();
  const name = $('#person-name').value.trim(); if (!name) return;
  const profiles = [...document.querySelectorAll('[name=newp]:checked')].map(x => x.value).filter(x => x !== 'libre');
  people.push({id: 'p' + Date.now(), name, profiles}); savePeople();
  e.target.reset(); renderPeople(); $('#me-msg').textContent = T('{n} rejoint la tablée.', {n: name});
});
$('#me-form').addEventListener('submit', e => {
  e.preventDefault();
  me().name = $('#me-name').value.trim() || T('Moi');
  me().profiles = [...document.querySelectorAll('[name=mep]:checked')].map(x => x.value).filter(x => x !== 'libre');
  savePeople(); renderPeople(); renderSearch(); renderDay(); $('#me-msg').textContent = T('Votre profil est enregistré.');
});

/* ---------- Onglets ---------- */
function show(tab){
  document.querySelectorAll('.view').forEach(v => v.hidden = v.id !== 'v-' + tab);
  document.querySelectorAll('nav button').forEach(b => b.setAttribute('aria-current', b.dataset.tab === tab ? 'page' : 'false'));
  if (tab !== 'scan') stopScan();
}
document.querySelectorAll('nav button').forEach(b => b.addEventListener('click', () => show(b.dataset.tab)));

/* ---------- Accueil ---------- */
function start(){
  $('#welcome').hidden = true;
  $('#me-name').value = me().name;
  $('#me-checks').innerHTML = profileChecks('mep', me().profiles);
  $('#new-checks').innerHTML = profileChecks('newp', []);
  renderPeople(); renderSearch(); renderHistory(); renderDay();
  $('#info-feedback').innerHTML = feedbackLink(null);
  $('#mesures').innerHTML = mesuresHTML();
  readSharedLink();
}
if (!people){
  $('#w-checks').innerHTML = profileChecks('wp', ['intolerance']);
  $('#welcome').hidden = false;
  $('#welcome-form').addEventListener('submit', e => {
    e.preventDefault();
    const profiles = [...document.querySelectorAll('[name=wp]:checked')].map(x => x.value).filter(x => x !== 'libre');
    people = [{id: 'moi', name: $('#w-name').value.trim() || T('Moi'), profiles}]; savePeople(); start();
  });
} else start();

window.APP = {renderHistory};
offlineBadge();

/* Hors ligne : seulement sur un vrai site (GitHub Pages…) */
try { if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {}); } catch(e){}
}
