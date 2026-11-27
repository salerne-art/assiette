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

const HIST_WORDS = ["Plutôt doux","Avec modération","Avec prudence","Plutôt à éviter aujourd'hui"];
const QUAL_WORDS = ["Produit simple","Un peu transformé","Très transformé","Ultra-transformé, chargé en additifs"];
const NUT_WORDS  = ["Convient","Avec modération","Peu adapté","Pas adapté"];
const TAGS = {H:"Contient de l'histamine", L:"Libérateur d'histamine", D:"Bloqueur de DAO", A:"Autres amines", F:"Fermenté", P:"Fraîcheur décisive", C:"Maturé, affiné"};
const SOURCE = `Suggestion d'information à un instant donné, d'après la liste SIGHI du ${SIGHI_EDITION} (histamine) et Open Food Facts (composition). Rien de médical : chaque personne réagit différemment. Cette appli ne remplace ni votre médecin, ni votre traitement.`;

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
  return a ? {num, ...a} : {num, n:"Additif", c:"autre", why:"Additif non naturel : à limiter."};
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
  if ((cats || []).includes('en:canned-foods') || /\s(en conserve|conserves?|appertisee?s?|en boite)\s/.test(t)) out.push({n:"Conserve", l:3, why:"Les conserves sont à éviter : l'histamine s'y accumule."});
  if (/\sfume(e|s|es)?\s/.test(t)) out.push({n:"Fumé", l:3, why:"Le fumage favorise l'histamine."});
  if (/\s(affinee?s?|maturee?s?)\s/.test(t)) out.push({n:"Affiné ou maturé", l:2, why:"La maturation crée de l'histamine."});
  if (/\smarinee?s?\s/.test(t)) out.push({n:"Mariné", l:2, why:"Marinade souvent vinaigrée ou fermentée."});
  if (/\s(fermentee?s?|ferments?|cultures lactiques)\s/.test(t)) out.push({n:"Fermenté", l:1, why:"La fermentation produit de l'histamine."});
  return out;
}

/* Construit une évaluation à partir d'éléments bruts */
function evaluate({title, subtitle = '', img = '', text = '', cats = [], addNums = [], nova = null, bio = null, nutr = null, source, questions = [], rawFood = null}){
  const foods = rawFood ? [rawFood] : findFoods(text);
  const prep = prepFlags(title + ' ' + text + ' ' + cats.join(' ').replace(/[a-z]{2}:/g,' ').replace(/-/g,' '), cats);
  const adds = addNums.map(classifyAdditive);
  const t = norm(text);
  const proc = PROCESS_WORDS.filter(w => t.includes(' ' + norm(w).trim() + ' ')).length;
  let hl = 0;
  foods.forEach(f => hl = Math.max(hl, f.l));
  prep.forEach(p => hl = Math.max(hl, p.l));
  adds.filter(a => a.c === 'hist').forEach(a => hl = Math.max(hl, a.w));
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
  if (foods.some(f => f.t.includes('P'))) qs.push("Le poisson ou la viande sont-ils vraiment frais du jour ?");
  return {title, subtitle, img, foods, prep, adds, other, proc, hl, nova, bio, q, nutr, source, questions: [...new Set(qs)],
          empty: !foods.length && !adds.length && !prep.length && nova == null};
}

/* Couleur d'un profil : 0 vert, 1 jaune, 2 orange, 3 rouge, null inconnu */
function profileColor(ev, p){
  if (p === 'saisonnier') return [0,0,1,2][ev.hl];
  if (p === 'intolerance') return ev.hl;
  if (p === 'mastocytose'){
    let c = [0,2,3,3][ev.hl];
    if (ev.other >= 1 || ev.nova === 4 || ev.proc >= 1) c = Math.max(c, 1);
    if (ev.other >= 3 || (ev.nova === 4 && ev.other >= 1)) c = Math.max(c, 2);
    return c;
  }
  const n = ev.nutr; if (!n) return null;
  const step = (v, a) => v == null ? null : v <= a[0] ? 0 : v <= a[1] ? 1 : v <= a[2] ? 2 : 3;
  if (p === 'ceto') return step(n.carbs, [5,10,20]);
  if (p === 'sucre') return step(n.sugars, [5,12.5,22.5]);
  if (p === 'gras') return step(n.fat, [3,10,17.5]);
  return null;
}
function personVerdict(ev, person){
  const lines = person.profiles.map(p => ({p, c: profileColor(ev, p)}));
  if (ev.q != null) lines.push({p:'qualite', c: ev.q});
  const known = lines.filter(l => l.c != null);
  const worst = known.length ? Math.max(...known.map(l => l.c)) : null;
  return {lines, worst};
}

/* ---------- Données de la tablée ---------- */
let people = store.get('tablee', null);
const savePeople = () => store.set('tablee', people);
const me = () => people[0];

/* ---------- Rendu d'un résultat ---------- */
const COLORS = ['vert','jaune','orange','rouge'];
function gauge(label, c, word, hint){
  const pos = c == null ? '' : `style="--pos:${c}"`;
  return `<div class="gauge ${c == null ? 'unknown' : COLORS[c]}">
    <div class="gtop"><span class="glab">${esc(label)}</span><span class="gword">${esc(c == null ? 'Pas assez de données' : word)}</span></div>
    <div class="gbar" ${pos}><i></i><i></i><i></i><i></i>${c == null ? '' : '<b></b>'}</div>
    ${hint ? `<p class="ghint">${esc(hint)}</p>` : ''}</div>`;
}
function dot(c){ return `<span class="dot ${c == null ? 'unknown' : COLORS[c]}"></span>`; }

function renderResult(ev){
  const m = me();
  const histProfiles = m.profiles.filter(p => PROFILES[p].kind === 'hist');
  const nutProfiles = m.profiles.filter(p => PROFILES[p].kind === 'nut');
  let h = `<div class="rhead">${ev.img ? `<img src="${esc(ev.img)}" alt="">` : ''}<div><h2>${esc(ev.title)}</h2>${ev.subtitle ? `<p class="muted">${esc(ev.subtitle)}</p>` : ''}</div></div>`;

  if (ev.empty){
    h += `<div class="soft">Nous n'avons pas trouvé assez d'informations pour vous répondre. Vous pouvez photographier la liste d'ingrédients, ou la taper.</div>`;
  }
  if (histProfiles.length){
    const c = Math.max(...histProfiles.map(p => profileColor(ev, p)));
    h += gauge('Histamine', ev.empty ? null : c, HIST_WORDS[c], histProfiles.map(p => PROFILES[p].n).join(' · '));
  }
  h += gauge('Qualité du produit', ev.q, QUAL_WORDS[ev.q], ev.source === 'plat' ? "Fait maison ou industriel : à demander." : ev.nova ? `Transformation NOVA ${ev.nova} sur 4` : '');
  nutProfiles.forEach(p => h += gauge(PROFILES[p].n, profileColor(ev, p), NUT_WORDS[profileColor(ev, p)], PROFILES[p].d));
  if (ev.bio != null) h += `<p class="badge ${ev.bio ? 'bio' : ''}">${ev.bio ? 'Bio' : 'Non bio'}<span>Information de qualité, sans effet sur la jauge histamine.</span></p>`;

  if (people.length > 1){
    h += `<h3>À la tablée</h3><ul class="table-list">` + people.map(p => {
      const v = personVerdict(ev, p);
      const detail = v.lines.filter(l => l.c != null).map(l => (l.p === 'qualite' ? 'qualité' : PROFILES[l.p].n.toLowerCase())).join(', ');
      return `<li>${dot(v.worst)}<b>${esc(p.name)}</b><span class="muted">${esc(v.worst == null ? 'pas assez de données' : (v.worst === 0 ? 'plutôt doux' : v.worst === 3 ? 'plutôt à éviter' : 'avec prudence') + ' · ' + detail)}</span></li>`;
    }).join('') + `</ul>`;
  }

  const natural = ev.foods.filter(f => f.l >= 2 && /[HL]/.test(f.t) && !/C/.test(f.t) && ['Fruits','Légumes','Légumineuses','Fruits à coque','Sucré'].includes(f.g));
  if (natural.length) h += `<div class="nuance"><b>À savoir</b> ${esc(natural.map(f => f.n).join(', '))} : ${natural.length > 1 ? "d'excellents aliments" : 'un excellent aliment'} pour la santé de la plupart des gens, ${natural.length > 1 ? 'à limiter' : 'à limiter'} seulement en cas de sensibilité à l'histamine ou pendant un pic allergique.</div>`;

  const det = [];
  ev.foods.forEach(f => det.push(`<li>${dot([0,1,2,3][f.l])}<div><b>${esc(f.n)}</b>${f.t ? ' <span class="tags">' + [...f.t].map(x => `<em>${esc(TAGS[x])}</em>`).join('') + '</span>' : ''}<p>${esc(f.sg == null ? 'Absent de la liste SIGHI : classement prudent par analogie.' : 'Note SIGHI : ' + f.sg + ' sur 3.' + (f.sg !== f.l ? ' Niveau retenu par l\'appli : ' + f.l + '.' : ''))}${f.note ? ' ' + esc(f.note) : ''}</p></div></li>`));
  ev.prep.forEach(p => det.push(`<li>${dot(p.l)}<div><b>${esc(p.n)}</b><p>${esc(p.why)}</p></div></li>`));
  ev.adds.forEach(a => det.push(`<li>${dot(a.c === 'hist' ? a.w : a.c === 'neutre' ? 0 : 1)}<div><b>E${esc(a.num)} · ${esc(a.n)}</b><p>${esc(a.c === 'hist' ? `Agit sur l'histamine (${a.s}). ${a.why}` : a.why)}</p></div></li>`));
  if (det.length) h += `<details open><summary>Pourquoi ce résultat</summary><ul class="why">${det.join('')}</ul></details>`;

  if (ev.questions.length) h += `<details ${ev.source === 'plat' ? 'open' : ''}><summary>Questions à poser</summary><ul class="qs">${ev.questions.map(q => `<li>${esc(q)}</li>`).join('')}</ul></details>`;
  h += `<p class="source">${esc(SOURCE)}</p>`;
  $('#result-body').innerHTML = h;
  $('#result').hidden = false;
  $('#result').scrollTop = 0;
  document.body.classList.add('sheet-open');
}
$('#result-close').addEventListener('click', () => { $('#result').hidden = true; document.body.classList.remove('sheet-open'); });

/* ---------- Open Food Facts ---------- */
const OFF_FIELDS = 'product_name_fr,product_name,brands,ingredients_text_fr,ingredients_text,additives_tags,nova_group,labels_tags,categories_tags,nutriments,image_front_small_url';
async function lookup(code){
  status('Recherche du produit…');
  try {
    const r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json?fields=${OFF_FIELDS}`);
    const j = await r.json();
    if (j.status !== 1 || !j.product){ status(''); return notFound(code); }
    const p = j.product, n = p.nutriments || {};
    const text = p.ingredients_text_fr || p.ingredients_text || '';
    const labels = (p.labels_tags || []).join(' ');
    const ev = evaluate({
      title: p.product_name_fr || p.product_name || 'Produit sans nom', subtitle: p.brands || '', img: p.image_front_small_url || '',
      text, cats: p.categories_tags || [], addNums: additivesFromTags(p.additives_tags).concat(additivesFromText(text)).filter((v,i,a) => a.indexOf(v) === i),
      nova: p.nova_group ? +p.nova_group : null, bio: /organic|bio/.test(labels),
      nutr: {carbs: n.carbohydrates_100g, sugars: n.sugars_100g, fat: n.fat_100g}, source: 'produit'
    });
    status(''); remember(ev.title, code); renderResult(ev);
  } catch(e){
    status("Pas de connexion pour l'instant. Vous pouvez photographier la liste d'ingrédients : l'analyse se fait sur le téléphone.");
  }
}
function notFound(code){
  $('#result-body').innerHTML = `<h2>Produit inconnu</h2><div class="soft">Le code ${esc(code)} n'est pas encore dans Open Food Facts. Photographiez la liste d'ingrédients : nous l'analyserons quand même.</div><button class="btn" id="nf-photo">Photographier les ingrédients</button><p class="source">Vous pouvez aussi ajouter ce produit sur openfoodfacts.org pour aider les suivants.</p>`;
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
  $('#history').innerHTML = h.length ? '<h3>Derniers scans</h3>' + h.map(x => `<button class="chip" data-code="${esc(x.code)}">${esc(x.title)}</button>`).join('') : '';
}
$('#history').addEventListener('click', e => { const b = e.target.closest('[data-code]'); if (b) lookup(b.dataset.code); });

/* ---------- Scanner de code-barres ---------- */
let stream = null, zxing = null, scanning = false;
async function startScan(){
  if (scanning) return stopScan();
  const video = $('#video');
  scanning = true; $('#scan-btn').textContent = 'Arrêter'; $('#viewfinder').classList.add('on');
  status('Visez le code-barres');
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
    status("La caméra n'est pas accessible ici. Autorisez-la dans les réglages, ou tapez le code sous le code-barres.");
  }
}
function stopScan(){
  scanning = false; $('#scan-btn').textContent = 'Scanner un code-barres'; $('#viewfinder').classList.remove('on');
  if (stream){ stream.getTracks().forEach(t => t.stop()); stream = null; }
  if (zxing){ try { zxing.reset(); } catch(e){} zxing = null; }
}
function found(code){ stopScan(); try { navigator.vibrate && navigator.vibrate(60); } catch(e){} lookup(code); }
$('#scan-btn').addEventListener('click', startScan);
$('#code-form').addEventListener('submit', e => { e.preventDefault(); const v = $('#code').value.replace(/\D/g,''); if (v.length >= 8) lookup(v); else status('Un code-barres compte 8 ou 13 chiffres.'); });

/* ---------- Lecture de texte sur photo (OCR) ---------- */
async function ocr(file, out, msg){
  msg.textContent = 'Lecture de la photo… (la première fois, cela peut prendre une minute)';
  try {
    if (!window.Tesseract) await loadScript('https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js');
    const r = await Tesseract.recognize(file, 'fra', {logger: m => { if (m.status === 'recognizing text') msg.textContent = `Lecture… ${Math.round(m.progress * 100)} %`; }});
    out.value = r.data.text.trim(); msg.textContent = 'Texte lu. Corrigez-le si besoin, puis lancez l\'analyse.';
    return true;
  } catch(e){ msg.textContent = "La lecture de photo n'est pas disponible ici. Vous pouvez taper ou dicter le texte."; return false; }
}
$('#ing-photo').addEventListener('change', async e => {
  const f = e.target.files[0]; if (!f) return;
  $('#ing-panel').open = true;
  if (await ocr(f, $('#ing-text'), $('#ing-msg'))) analyseIngredients();
  e.target.value = '';
});
function analyseIngredients(){
  const text = $('#ing-text').value; if (!text.trim()) return;
  renderResult(evaluate({title: "Liste d'ingrédients", subtitle: 'Analyse du texte', text, addNums: additivesFromText(text), source: 'texte'}));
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
  if (!items.length){ $('#menu-out').innerHTML = `<div class="soft">Aucun plat reconnu. Essayez de décrire le plat avec ses ingrédients : « poulet, riz, courgettes ».</div>`; return; }
  const evs = items.map(it => {
    const ev = evaluate({title: it.d ? it.d.n : it.label, subtitle: it.d ? 'Recette probable : ' + it.d.i + '. Chaque restaurant a la sienne.' : 'D\'après la description', text: it.text, source: 'plat', questions: (it.d ? it.d.q : []).concat(WAITER_QUESTIONS.slice(0, 2))});
    const worst = Math.max(...people.map(p => personVerdict(ev, p).worst ?? 0));
    return {ev, worst, label: it.label};
  }).sort((a, b) => a.worst - b.worst);
  window._menu = evs;
  const ok = evs.filter(e => e.worst <= 1).length;
  $('#menu-out').innerHTML = `<div class="menu-sum ${ok ? 'vert' : 'orange'}"><b>${ok ? ok + (ok > 1 ? ' plats semblent possibles' : ' plat semble possible') : 'Aucun plat ne semble simple'}</b><span>${people.length > 1 ? 'pour toute la tablée' : 'pour vous'}, sous réserve des questions au serveur.</span></div>
    <ul class="menu-list">${evs.map((e, i) => `<li><button data-i="${i}">${dot(e.worst)}<span><b>${esc(e.ev.title)}</b><small>${esc(e.label)}</small></span></button></li>`).join('')}</ul>
    <details><summary>Questions utiles dans tout restaurant</summary><ul class="qs">${WAITER_QUESTIONS.map(q => `<li>${esc(q)}</li>`).join('')}</ul></details>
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
    r.lang = 'fr-FR'; r.interimResults = false;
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
    return `<li><button data-f="${esc(f.n)}">${dot(personVerdict(ev, me()).worst)}<span><b>${esc(f.n)}</b><small>${esc(f.g)}</small></span></button></li>`;
  }).join('') || '<li class="soft">Aucun aliment trouvé. Il sera ajouté dans une prochaine version.</li>';
}
$('#search').addEventListener('input', renderSearch);
$('#food-list').addEventListener('click', e => {
  const b = e.target.closest('[data-f]'); if (!b) return;
  const f = FOODS.find(x => x.n === b.dataset.f);
  renderResult(evaluate({title: f.n, subtitle: f.g + ' · aliment brut', rawFood: f, source: 'aliment'}));
});

/* ---------- Tablée ---------- */
function profileChecks(name, sel){
  return Object.entries(PROFILES).map(([k, p]) => `<label class="check"><input type="checkbox" name="${name}" value="${k}" ${sel.includes(k) ? 'checked' : ''}><span><b>${esc(p.n)}</b><small>${esc(p.d)}</small></span></label>`).join('');
}
function renderPeople(){
  $('#people').innerHTML = people.map((p, i) => `<li><div><b>${esc(p.name)}</b><small>${esc(p.profiles.map(x => PROFILES[x].n).join(' · ') || 'Sans contrainte')}</small></div>${i ? `<button class="link" data-del="${esc(p.id)}">Retirer</button>` : '<span class="muted">vous</span>'}</li>`).join('');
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
  e.target.reset(); renderPeople(); $('#me-msg').textContent = name + ' rejoint la tablée.';
});
$('#me-form').addEventListener('submit', e => {
  e.preventDefault();
  me().name = $('#me-name').value.trim() || 'Moi';
  me().profiles = [...document.querySelectorAll('[name=mep]:checked')].map(x => x.value).filter(x => x !== 'libre');
  savePeople(); renderPeople(); renderSearch(); $('#me-msg').textContent = 'Votre profil est enregistré.';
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
  renderPeople(); renderSearch(); renderHistory();
}
if (!people){
  $('#w-checks').innerHTML = profileChecks('wp', ['intolerance']);
  $('#welcome').hidden = false;
  $('#welcome-form').addEventListener('submit', e => {
    e.preventDefault();
    const profiles = [...document.querySelectorAll('[name=wp]:checked')].map(x => x.value).filter(x => x !== 'libre');
    people = [{id: 'moi', name: $('#w-name').value.trim() || 'Moi', profiles}]; savePeople(); start();
  });
} else start();

/* Hors ligne : seulement sur un vrai site (GitHub Pages…) */
try { if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {}); } catch(e){}
}
