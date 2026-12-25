import { DRUH, SKUPINY, druhySkupiny } from './druhy.js';
import { OBCHODY, KARTY, hladaj, porovnaj, porovnajVec, cena } from './hladaj.js';
import { MRAK, NOVY_KLUC, kluc, nastavKluc, ulozene, stiahniCeny, nacitajNove } from './mrak.js';

const $ = s => document.querySelector(s), obsah = $('#obsah'), pole = $('#q');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const dnes = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Bratislava' }).format(new Date());
const FARBA = { lidl: '#0050aa', kaufland: '#c8102e', billa: '#8a6100', coop: '#b8430b', tesco: '#1b5fa8', terno: '#2f7d32', fresh: '#5a7d1a' };

// ---- nastavenia v telefone ----
const ZAKLAD = { v: 2, karty: [], vypnute: [], oblubene: ['vajcia', 'sk:kuracie maso', 'sk:morcacie maso'] };
const STARE_OBLUBENE = ['vajcia', 'maslo', 'mlieko', 'kura-prsia', 'chlieb', 'zemiaky', 'banany', 'ryza', 'olej'];
let n = { ...ZAKLAD };
try { n = { ...ZAKLAD, ...JSON.parse(localStorage.getItem('najlacnejsie') || '{"v":2}') };
  // prva verzia mala predvolenych 9 potravin; nechame len to, co si si pridala sama
  if (!JSON.parse(localStorage.getItem('najlacnejsie') || '{"v":2}').v) n = { ...n, v: 2, oblubene: [...ZAKLAD.oblubene, ...n.oblubene.filter(x => !STARE_OBLUBENE.includes(x))] };
} catch { /* zacneme s predvolenym */ }
const uloz = () => { try { localStorage.setItem('najlacnejsie', JSON.stringify(n)); } catch { /* sukromny rezim */ } };
const volby = () => ({ dnes: dnes(), karty: n.karty, obchody: Object.keys(OBCHODY).filter(o => !n.vypnute.includes(o)) });

// Sledovat sa da potravina ("vajcia") alebo cela skupina ("sk:kuracie maso"), nikdy nie vyrobok jedneho obchodu.
const jeSk = id => id.startsWith('sk:'), existuje = id => jeSk(id) ? !!SKUPINY[id.slice(3)] : !!DRUH[id], nazovVeci = id => jeSk(id) ? SKUPINY[id.slice(3)] : DRUH[id].nazov;

let D = null, bezi = false, chybaNacitania = '', chybaKluca = '';

// ---- pisanie cien a datumov ----
const eur = x => x.toFixed(2).replace('.', ',');
const cenaHtml = (x, pod = '€') => { const [e, c] = x.toFixed(2).split('.'); return `<span class="cena" role="text" aria-label="${e},${c} €"><b>${e}</b><sup>${c}</sup><small>${pod}</small></span>`; };
const jedn = (x, j) => x == null ? '' : `${x < 0.05 ? x.toFixed(3).replace('.', ',') : eur(x)} €/${j}`;
const rozdielJedn = (x, j) => `${x < 0.01 ? 'menej ako 0,01' : eur(x)} €/${j}`;
const den = iso => { const [, m, d] = iso.split('-').map(Number); return `${d}.\u00a0${m}.`; };
const zajtra = iso => { const d = new Date(dnes() + 'T12:00:00'); d.setDate(d.getDate() + 1); return iso === d.toLocaleDateString('sv-SE'); };
const cas = iso => new Date(iso).toLocaleString('sk-SK', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' });
const V = { lidl: 'v Lidli', kaufland: 'v Kauflande', billa: 'v Bille', coop: 'v COOP Jednote', tesco: 'v Tescu', terno: 'v Terne', fresh: 'vo Freshi' };
const balenie = o => o.detail ? o.detail : '';
const znak = s => `<span class="znak" style="background:${FARBA[s]}" aria-hidden="true">${OBCHODY[s][0]}</span>`;
const platnost = (o, karta) => o.zo ? `cena z ${den(o.zo)}` : o.to ? (o.bezna && !karta ? 'bežná cena' : o.to === dnes() ? 'platí už len dnes' : `platí do ${den(o.to)}`) : 'bežná cena';
function poznamky(x) {
  const o = x.o, p = [];
  if (x.karta) p.push(`Cena s ${KARTY[o.shop]}${o.price ? `, bez nej ${eur(o.price)} €` : ''}`);
  else if (o.card) p.push(`S ${KARTY[o.shop]} ${eur(o.card)} €${o.bezna && o.to ? ` do ${den(o.to)}` : ''}`);
  if (o.note) p.push(o.note.charAt(0).toUpperCase() + o.note.slice(1));
  if (o.videne && o.videne < dnes()) p.push(`Bežná cena, naposledy videná ${den(o.videne)}`);
  if (o.over === false) p.push('Prečítané z letáka, cenu si over v obchode');
  return p;
}

// ---- casti obrazoviek ----
const HV = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5l2.6 5.5 6 .8-4.4 4.1 1.1 6L12 17l-5.3 2.9 1.1-6L3.4 9.8l6-.8z"/></svg>';
const popisHv = (id, on) => `${on ? 'Prestať sledovať' : 'Sledovať'}: ${nazovVeci(id)}`;
const hviezda = id => { const on = n.oblubene.includes(id); return `<button class="hviezda" data-oblubene="${esc(id)}" aria-pressed="${on}" aria-label="${esc(popisHv(id, on))}" title="${esc(popisHv(id, on))}">${HV}</button>`; };
const nadpis = p => !p.naj ? 'Dnes' : p.riadky.length > 1 ? 'Dnes najlacnejšie' : 'Jediná známa cena';
const kolko = p => p.riadky.length === 1 ? 'Cenu poznám len z jedného obchodu' : '';
const listok = (x, j, odkaz) => {
  const o = x.o, t = odkaz ? 'button' : 'div';
  return `<${t} class="listok"${odkaz ? ` data-druh="${esc(odkaz)}"` : ''}><span class="den"><small>${zajtra(o.from) ? 'zajtra' : 'od ' + ['nedele', 'pondelka', 'utorka', 'stredy', 'štvrtka', 'piatka', 'soboty'][new Date(o.from + 'T12:00:00').getDay()]}</small>${den(o.from)}</span><span class="text"><b>${OBCHODY[o.shop]}</b>${esc(o.name)}${balenie(o) ? `, ${esc(balenie(o))}` : ''}${x.jedn ? `<br>${jedn(x.jedn, j)}` : ''}</span>${cenaHtml(x.cena)}</${t}>`;
};
function cenovka(nazov, p, odkaz) {
  const x = p.naj, t = odkaz ? 'button' : 'div';
  if (!x) return `<div class="regal"><${t} class="cenovka nic"${odkaz ? ` data-druh="${esc(odkaz)}"` : ''}><span class="druh">${esc(nazov)}</span><span class="prazdna">Dnes to nemá v ponuke žiadny z tvojich obchodov.</span></${t}></div>`;
  return `<div class="regal"><${t} class="cenovka"${odkaz ? ` data-druh="${esc(odkaz)}"` : ''}><span class="druh">${esc(nazov)}</span><span><span class="kde">${OBCHODY[x.o.shop]}</span><br><span class="co">${esc(x.o.name)}${balenie(x.o) ? `, ${esc(balenie(x.o))}` : ''}</span></span>${cenaHtml(x.cena)}<span class="spodok"><span>${jedn(x.jedn, p.j)}</span><span>${platnost(x.o, x.karta)}</span></span>${kolko(p) ? `<span class="kolko">${kolko(p)}</span>` : ''}</${t}></div>`;
}
function polozka(nazov, p, odkaz, hv = false) {
  const x = p.naj, b = p.lepsie;
  const bude = b ? `<span class="bude">Od ${den(b.o.from)} ${x ? 'lacnejšie ' : ''}${V[b.o.shop]}: ${eur(b.cena)} €${x && b.jedn && b.cena >= x.cena ? ` (${jedn(b.jedn, p.j)})` : ''}</span>` : '';
  return `<li class="${hv ? 'sHv' : ''}">${hv ? hviezda(odkaz) : ''}<button class="polozka" data-druh="${esc(odkaz)}"><span class="meno">${esc(nazov)}</span><span class="popis">${x ? `<strong>${OBCHODY[x.o.shop]}</strong>, ${esc(x.o.name)}${balenie(x.o) ? `, ${esc(balenie(x.o))}` : ''}` : 'Dnes nie je v ponuke'}</span>${x ? `<span class="vpravo">${cenaHtml(x.cena)}<span class="jedn">${jedn(x.jedn, p.j)}</span></span>` : ''}${x && kolko(p) ? `<span class="kolko">${kolko(p)}</span>` : ''}${bude}</button></li>`;
}
function oznamy() {
  if (!D) return '';
  let h = '';
  const zle = D.zdroje.filter(z => z.stav !== 'ok');
  for (const z of zle.filter(z => z.stav !== 'nedostupne')) h += `<div class="oznam" role="alert"><b>${z.stav === 'zmena' ? `${esc(z.nazov)}: zmenila sa stránka` : `${esc(z.nazov)}: ceny sa nenačítali`}</b>${z.ponechane ? `Zobrazujem posledné známe ceny${z.naposledyOk ? ` z ${cas(z.naposledyOk)}` : ''}.` : 'Jeho ceny teraz chýbajú.'} <button data-obrazovka="stav">Čo sa stalo</button></div>`;
  const net = zle.filter(z => z.stav === 'nedostupne');
  if (net.length) h += `<div class="oznam" role="alert"><b>${net.length === D.zdroje.length ? 'Nejde internet' : `Neodpovedá: ${net.map(z => esc(z.nazov)).join(', ')}`}</b>Zobrazujem ceny z ${cas(net.length === D.zdroje.length ? (D.zdroje.map(z => z.naposledyOk).filter(Boolean).sort().at(-1) || D.cas) : D.cas)}.</div>`;
  if (D.den < dnes() && !net.length) h += `<div class="oznam" role="alert"><b>Ceny sú staré, z ${den(D.den)}</b>${bezi ? 'Práve ich aktualizujem.' : '<button data-akcia="aktualizuj">Načítať dnešné ceny</button>'}</div>`;
  return h;
}

// ---- obrazovky ----
// Datum pri dnesku netreba, staci hodina.
const kedy = iso => { const d = new Date(iso), h = d.toLocaleTimeString('sk-SK', { hour: '2-digit', minute: '2-digit' }), den0 = x => x.toLocaleDateString('sv-SE', { timeZone: 'Europe/Bratislava' }); return den0(d) === dnes() ? `dnes o\u00a0${h}` : cas(iso); };
const nacitat = () => `<div class="nacitat"><p>${bezi ? (MRAK ? 'Čítam ceny z obchodov, trvá to asi minútu.' : 'Čítam ceny z obchodov, chvíľu to trvá.') : chybaNacitania ? `<span class="zle">${esc(chybaNacitania)}</span>${MRAK && /^Kľúč/.test(chybaNacitania) ? ' <button class="odkaz" data-obrazovka="kluc">Vložiť nový kľúč</button>' : ''}` : `Ceny načítané ${kedy(D.cas)}`}</p><button data-akcia="aktualizuj" ${bezi ? 'disabled' : ''}><svg viewBox="0 0 24 24" aria-hidden="true" class="${bezi ? 'toci' : ''}"><path d="M19.5 12a7.5 7.5 0 1 1-2.4-5.5M19.8 3.2v4.1h-4.1"/></svg>${bezi ? 'Načítavam…' : 'Načítať ceny teraz'}</button></div>`;
function domov() {
  const v = volby(), P = D.ponuky;
  const ob = n.oblubene.filter(existuje);
  const skupiny = ['kuracie maso', 'morcacie maso', 'bravcove maso', 'hovadzie maso', 'mlete maso', 'pecen', 'ryby', 'ovocie', 'zelenina', 'udeniny', 'syr', 'mliecne vyrobky', 'pecivo', 'strukoviny', 'trvanlive', 'kava', 'sladkosti', 'napoje', 'mrazene', 'domacnost'];
  return oznamy() + nacitat() + `<section class="sledujem"><h2>Sledujem</h2>${ob.map(id => { const p = porovnajVec(id, P, v); return cenovka(nazovVeci(id), p, id) + (p.lepsie ? `<div class="podCenovkou">${listok(p.lepsie, p.j, id)}</div>` : ''); }).join('')}<p class="pomocne">${ob.length ? 'Ďalšiu potravinu pridáš hviezdičkou pri jej názve.' : 'Vyhľadaj potravinu a klepni na hviezdičku. Najlacnejšiu cenu potom uvidíš hneď tu.'}</p></section>
  <section class="sekcia"><h2>Prezerať podľa druhu</h2><div class="skupiny">${skupiny.map(s => `<button data-hladaj="${esc(SKUPINY[s])}">${esc(SKUPINY[s])}</button>`).join('')}</div></section>
  ${D.oznamy.length ? `<p class="info">${D.oznamy.map(esc).join(' ')}</p>` : ''}`;
}

let vysledky = null;           // druhy z posledneho hladania (kvoli upresnenym ako "Kofola")
function vysledok(q) {
  const r = vysledky = hladaj(q, D.ponuky), v = volby();
  if (!r) return `<p class="sekcia pomocne">Napíš aspoň dve písmená.</p>`;
  if (r.alkohol) return `<section class="sekcia"><h2>Alkohol appka nesleduje</h2><p class="pomocne">Nájdeš tu potraviny, nealkoholické nápoje a veci do domácnosti.</p></section>`;
  const druhy = r.druhy.map(d => ({ d, p: porovnaj(d.ponuky, { ...v, jednotka: DRUH[d.id].jednotka }) })).filter(x => x.p.naj || x.p.neskor.length);
  // v skupine najprv to, co je dnes najlacnejsie; vnutornosti a kosti na konci
  if (r.skupina) { const hl = new Set(druhySkupiny(r.skupina)), k = x => [hl.has(x.d.id) ? 0 : 1, x.p.naj?.jedn && x.p.j === 'kg' ? 0 : x.p.naj ? 1 : 2, x.p.naj?.jedn ?? 0]; druhy.sort((a, b) => { const x = k(a), y = k(b); return x[0] - y[0] || x[1] - y[1] || x[2] - y[2]; }); }
  const ine = r.ine.filter(o => v.obchody.includes(o.shop) && !(o.to && o.to < v.dnes));
  if (!druhy.length && !ine.length) return `<section class="sekcia"><h2>„${esc(q)}“ som v ponuke obchodov nenašiel</h2><p class="pomocne">Skús všeobecnejšie slovo, napríklad „syr“ namiesto značky. Obchody mimo akcií zverejňujú len ceny základných potravín.</p></section>`;
  let h = r.opravene ? `<p class="info" style="margin-top:.25rem">Hľadám <b>${esc(r.opravene)}</b>.</p>` : '';
  if (r.skupina && druhy.length > 1) { const id = 'sk:' + r.skupina, p = porovnajVec(id, D.ponuky, v); h += hlavicka(id) + cenovka(nadpis(p), p, id) + (p.lepsie ? `<div class="podCenovkou">${listok(p.lepsie, p.j, id)}</div>` : ''); }
  if (druhy.length && druhy.length < 3 && !r.skupina) {
    for (const { d, p } of druhy) h += (d.nazov === DRUH[d.id].nazov ? hlavicka(d.id) + cenovka(nadpis(p), p, d.id) : cenovka(d.nazov, p, d.id)) + (p.lepsie ? `<div class="podCenovkou">${listok(p.lepsie, p.j, d.id)}</div>` : '') + `<div class="podCenovkou"><button class="viac" data-druh="${d.id}">Porovnať s inými obchodmi</button></div>`;
  } else if (druhy.length) h += `<section class="sekcia" style="margin-top:${r.skupina ? '1.5rem' : '.5rem'}">${r.skupina ? '<h2>Podľa druhu</h2>' : ''}<ul class="zoznam">${druhy.map(({ d, p }) => polozka(d.nazov, p, d.id, d.nazov === DRUH[d.id].nazov)).join('')}</ul></section>`;
  if (ine.length) h += `<section class="sekcia"><h2>${druhy.length ? 'Podobné výrobky' : 'Nájdené výrobky'}</h2><ul class="zoznam">${ine.slice(0, 30).map(o => { const c = cena(o, n.karty), bud = o.from > v.dnes; return `<li><div class="polozka"><span class="meno">${esc(o.name)}</span><span class="popis"><strong>${OBCHODY[o.shop]}</strong>${balenie(o) ? `, ${esc(balenie(o))}` : ''}${bud ? '' : `, ${platnost(o, c.karta)}`}</span><span class="vpravo">${cenaHtml(c.cena)}<span class="jedn">${jedn(c.jedn, o.j)}</span></span>${bud ? `<span class="bude">Od ${den(o.from)}</span>` : ''}</div></li>`; }).join('')}</ul></section>`;
  return oznamy() + h;
}

const hlavicka = (id, tag = 'h2') => `<div class="riadokNadpis"><${tag}>${esc(nazovVeci(id))}</${tag}>${hviezda(id)}</div>`;
function detail(id, q) {
  const sk = jeSk(id), d = sk ? { id, nazov: nazovVeci(id), ponuky: [] } : (q && (vysledky ?? hladaj(q, D.ponuky))?.druhy.find(x => x.id === id)) || { id, nazov: DRUH[id].nazov, ponuky: D.ponuky.filter(o => o.d === id) };
  const p = sk ? porovnajVec(id, D.ponuky, volby()) : porovnaj(d.ponuky, { ...volby(), jednotka: DRUH[id].jednotka }), max = Math.max(...p.riadky.map(r => r.naj.jedn ?? 0)), min = p.naj?.jedn;
  let h = d.nazov === nazovVeci(id) ? hlavicka(id, 'h1') : `<div class="riadokNadpis"><h1>${esc(d.nazov)}</h1></div>`;
  h += cenovka(nadpis(p), p) + (p.lepsie ? `<div class="podCenovkou">${listok(p.lepsie, p.j)}</div>` : '');
  if (p.riadky.length) h += `<section class="sekcia"><h2>${p.riadky.length > 1 ? 'Porovnanie obchodov' : 'Kde to dnes majú'}</h2><ul class="zoznam">${p.riadky.map(r => {
    const x = r.naj, viac = x.jedn && min ? x.jedn - min : null, zv = Math.round(((x.jedn ?? 0) / (min || 1) - 1) * 100);
    const rozdiel = viac == null ? '' : viac < 0.005 && zv < 1 ? '<b>najlacnejšie</b>' : `<b>o ${rozdielJedn(viac, p.j)} viac</b>`;
    return `<li class="obchod"><div class="hore"><span class="nazov">${znak(r.shop)}${OBCHODY[r.shop]}</span><span class="vyrobok">${esc(x.o.name)}${balenie(x.o) ? `, ${esc(balenie(x.o))}` : ''}</span><span class="vpravo">${cenaHtml(x.cena)}</span></div>${x.jedn && max ? `<div class="miera" aria-hidden="true"><i style="width:${(min / max * 100).toFixed(1)}%"></i>${viac > 0.004 ? `<i style="width:${(viac / max * 100).toFixed(1)}%"></i>` : ''}</div>` : ''}<div class="dole"><span>${jedn(x.jedn, p.j)}${x.jedn ? ', ' : ''}${platnost(x.o, x.karta)}</span><span>${rozdiel}</span></div>${poznamky(x).map(t => `<p class="poznamka">${esc(t)}</p>`).join('')}${r.ine.length ? `<button class="viac" data-viac aria-expanded="false">Ďalšie tu (${r.ine.length})</button><ul class="dalsie" hidden>${r.ine.slice(0, 25).map(y => `<li><span>${esc(y.o.name)}${balenie(y.o) ? `, ${esc(balenie(y.o))}` : ''}<small>${[platnost(y.o, y.karta), ...poznamky(y)].map(esc).join('. ')}</small></span><span>${eur(y.cena)} €<small>${jedn(y.jedn, p.j)}</small></span></li>`).join('')}</ul>` : ''}</li>`;
  }).join('')}</ul>${p.chybaju.length ? `<p class="poznamka" style="margin-top:.625rem">Cenu nepoznám: ${p.chybaju.map(s => OBCHODY[s]).join(', ')}. Nemajú ju v letáku ani ju nezverejnili, v obchode to môže byť aj lacnejšie.</p>` : ''}</section>`;
  if (sk) { const v = volby(), l = druhySkupiny(id.slice(3), true).map(x => ({ x, p: porovnajVec(x, D.ponuky, v) })).filter(y => y.p.naj || y.p.lepsie).sort((a, b) => (a.p.naj?.jedn ?? 999) - (b.p.naj?.jedn ?? 999)); if (l.length > 1) h += `<section class="sekcia"><h2>Podľa druhu</h2><ul class="zoznam">${l.map(y => polozka(DRUH[y.x].nazov, y.p, y.x, true)).join('')}</ul></section>`; }
  const zvysne = p.neskor.filter(x => x !== p.lepsie);
  if (zvysne.length) h += `<section class="sekcia"><h2>Bude v akcii</h2><div class="stlpec">${zvysne.slice().sort((a, b) => a.o.from.localeCompare(b.o.from) || (a.jedn ?? 99) - (b.jedn ?? 99)).slice(0, 12).map(x => listok(x, p.j)).join('')}</div></section>`;
  return h;
}

const MOBIL = 'https://sumnyjuraj.github.io/najlacnejsie-appka/';      // prazdna appka; ceny dostane az s klucom
// ---- pripojenie telefonu k cenam ----
const SAFARI = navigator.standalone === false;      // iPhone, ale este nie z plochy: ulozisko appky na ploche je ine nez v Safari
const pripoj = () => `<section class="sekcia pripoj"><h1>${kluc() ? 'Nový kľúč' : 'Pripoj appku k cenám'}</h1>${chybaKluca ? `<p class="oznam" role="alert"><b>${esc(chybaKluca)}</b></p>` : ''}${SAFARI && !kluc() ? `
  <p>Najprv si appku pridaj na plochu. V Safari ťukni na Zdieľať, potom na Pridať na plochu, a otvor ju odtiaľ.</p><p class="pomocne">Kľúč vložený tu v Safari by sa na plochu nepreniesol.</p>` : `
  <p>Ceny sú v tvojom súkromnom úložisku na GitHube. Appka na ne potrebuje kľúč. Vytvoríš ho raz a platí rok.</p>
  <ol><li><a href="${esc(NOVY_KLUC)}" target="_blank" rel="noopener">Otvor stránku na vytvorenie kľúča</a> a prihlás sa.</li><li>V časti Repository access vyber <b>Only select repositories</b> a v zozname <b>najlacnejsie</b>.</li><li>Ostatné je už vyplnené. Dole ťukni na <b>Generate token</b> a kľúč skopíruj.</li><li>Vráť sa sem a vlož ho.</li></ol>
  <form id="klucForm"><label for="kluc">Kľúč z GitHubu</label><input id="kluc" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="github_pat_…" required><button class="hlavne" ${bezi ? 'disabled' : ''}>${bezi ? 'Skúšam kľúč…' : 'Uložiť kľúč'}</button></form><p class="pomocne">Kľúč ostane len v tomto telefóne. Vie čítať ceny a spustiť ich načítanie, k ostatným tvojim repozitárom sa nedostane.</p>`}</section>`;
document.addEventListener('submit', async e => {
  if (e.target.id !== 'klucForm') return; e.preventDefault();
  const k = $('#kluc').value.trim(); if (!k || bezi) return; bezi = true; chybaKluca = ''; kresli(false);
  try { D = await stiahniCeny(k); nastavKluc(k); chybaNacitania = ''; bezi = false; chod({}, true); }
  catch (x) { bezi = false; chybaKluca = x.message; kresli(false); }
});
function stav() {
  const T = { ok: 'v poriadku', zmena: 'zmenila sa stránka', nedostupne: 'neodpovedá', chyba: 'chyba' };
  return `<div class="riadokNadpis"><h1>Obchody a nastavenia</h1></div>
  <section class="sekcia" style="margin-top:1rem"><h2>Odkiaľ beriem ceny</h2><ul class="zoznam">${D.zdroje.map(z => `<li class="zdroj"><div><span>${esc(z.nazov)}</span><span class="${z.stav === 'ok' ? '' : 'zle'}">${T[z.stav]}</span></div><p>${z.stav === 'ok' ? `${z.pocet} cien` : `${esc(z.sprava)}${z.naposledyOk ? ` Naposledy fungovalo ${cas(z.naposledyOk)}.` : ''}`}</p></li>`).join('')}</ul>
  <button class="hlavne" data-akcia="aktualizuj" ${bezi ? 'disabled' : ''}>${bezi ? 'Načítavam ceny…' : 'Načítať ceny teraz'}</button>
  <p class="poznamka" style="margin-top:.5rem">${chybaNacitania ? `<span style="color:var(--chyba)">${esc(chybaNacitania)}</span><br>` : ''}Naposledy ${cas(D.cas)}. Ceny sa načítajú samy každý deň. ${D.oznamy.map(esc).join(' ')}</p></section>
  <section class="sekcia"><h2>Mám vernostnú kartu</h2><ul class="zoznam">${Object.entries(KARTY).map(([s, k]) => `<li><label class="prepinac">${k}<input type="checkbox" role="switch" data-karta="${s}" ${n.karty.includes(s) ? 'checked' : ''}></label></li>`).join('')}</ul><p class="poznamka" style="margin-top:.5rem">Pri zapnutej karte počítam s cenou, ktorú dostaneš s ňou.</p></section>
  <section class="sekcia"><h2>Kde nakupujem</h2><ul class="zoznam">${Object.entries(OBCHODY).map(([s, k]) => `<li><label class="prepinac">${k}<input type="checkbox" role="switch" data-obchod="${s}" ${n.vypnute.includes(s) ? '' : 'checked'}></label></li>`).join('')}</ul></section>${NOTEBOOK ? `
  <section class="sekcia mobil"><h2>Appka v telefóne</h2><img src="mobil.svg" width="168" height="168" alt="QR kód s adresou ${MOBIL}"><p class="pomocne">Naskenuj kód fotoaparátom telefónu. V Safari ťukni na Zdieľať a Pridať na plochu a z plochy ju otvor. Pri prvom otvorení ťa prevedie vložením kľúča. Funguje aj s vypnutým notebookom.</p></section>` : ''}${MRAK ? `
  <section class="sekcia"><h2>Prístup k cenám</h2><p class="pomocne">Kľúč z GitHubu je uložený v tomto telefóne. Keď po roku vyprší, appka ti to napíše.</p><button class="viac" data-obrazovka="kluc">Vložiť nový kľúč</button></section>` : ''}`;
}

// ---- prepinanie obrazoviek cez adresu, aby fungovalo tlacidlo Spat ----
const kde = () => { const p = new URLSearchParams(location.hash.slice(1)); return { q: p.get('q') || '', druh: p.get('druh') || '', o: p.get('o') || '' }; };
const chod = (x, nahrad) => { const h = '#' + new URLSearchParams(Object.entries(x).filter(([, v]) => v)); if (nahrad) { history.replaceState(null, '', h); kresli(); } else if (h !== location.hash) location.hash = h; };
function kresli(hore = true) {
  const k = kde();
  $('#spat').hidden = !(k.q || k.druh || k.o);
  if (document.activeElement !== pole) pole.value = k.q;
  if (MRAK && (k.o === 'kluc' || (!D && !kluc()))) { obsah.innerHTML = pripoj(); document.title = 'Najlacnejšie'; return; }
  if (!D) { obsah.innerHTML = `<section class="sekcia"><h2>${bezi ? 'Načítavam ceny z obchodov' : 'Zatiaľ nemám žiadne ceny'}</h2><p class="pomocne">${bezi ? 'Prvýkrát to trvá asi minútu, lebo čítam celé letáky.' : esc(chybaNacitania) || 'Spusti načítanie cien.'}</p>${bezi ? '' : '<button class="hlavne" data-akcia="aktualizuj">Načítať ceny teraz</button>'}</section>`; return; }
  $('#bodka').hidden = D.zdroje.every(z => z.stav === 'ok');
  vysledky = k.druh ? (k.q ? hladaj(k.q, D.ponuky) : null) : vysledky;
  obsah.innerHTML = k.o === 'stav' ? stav() : k.druh && existuje(k.druh) ? detail(k.druh, k.q) : k.q ? vysledok(k.q) : domov();
  document.title = k.druh && existuje(k.druh) ? `${nazovVeci(k.druh)} – Najlacnejšie` : 'Najlacnejšie';
  if (hore) scrollTo(0, 0);
}

let casovac;
pole.addEventListener('input', () => { clearTimeout(casovac); casovac = setTimeout(() => { const k = kde(), q = pole.value.trim(); if (!q) return chod({}, true); chod({ q }, !!k.q && !k.druh); }, 120); });
$('.hladanie').addEventListener('submit', e => { e.preventDefault(); pole.blur(); });
$('#spat').addEventListener('click', () => { const k = kde(); pole.blur(); if (history.length > 1) history.back(); else chod(k.druh && k.q ? { q: k.q } : {}, true); });
$('#stavBtn').addEventListener('click', () => chod({ o: 'stav' }));
document.addEventListener('click', e => {
  const b = e.target.closest('[data-druh],[data-hladaj],[data-obrazovka],[data-akcia],[data-oblubene],[data-viac]'); if (!b) return;
  if (b.dataset.druh) { pole.blur(); chod({ q: kde().q, druh: b.dataset.druh }); }
  else if (b.dataset.hladaj) chod({ q: b.dataset.hladaj });
  else if (b.dataset.obrazovka) { chybaKluca = ''; chod({ o: b.dataset.obrazovka }); }
  else if (b.dataset.akcia) aktualizuj();
  else if (b.dataset.oblubene) { const id = b.dataset.oblubene; n.oblubene = n.oblubene.includes(id) ? n.oblubene.filter(x => x !== id) : [...n.oblubene, id]; uloz(); const on = n.oblubene.includes(id); b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', popisHv(id, on)); b.title = popisHv(id, on); }
  else { const u = b.nextElementSibling; u.hidden = !u.hidden; b.setAttribute('aria-expanded', !u.hidden); b.textContent = u.hidden ? `Ďalšie tu (${u.children.length})` : 'Skryť'; }
});
document.addEventListener('change', e => {
  const { karta, obchod } = e.target.dataset, prep = (l, x) => l.includes(x) ? l.filter(y => y !== x) : [...l, x];
  if (karta) n.karty = prep(n.karty, karta); else if (obchod) n.vypnute = prep(n.vypnute, obchod); else return; uloz();
});
addEventListener('hashchange', () => kresli());

// ---- data ----
async function nacitaj(cerstve = false) {
  if (MRAK) { if (kluc()) try { D = await stiahniCeny(); } catch (e) { if (e.druh === 'kluc') chybaNacitania = e.message; } return; }
  try { const r = await fetch('data/ceny.json' + (cerstve ? '?cerstve' : ''), { cache: 'no-cache' }); if (r.ok) D = await r.json(); } catch { /* ostavaju posledne */ }
}
// Ceny vzdy nacitava program na notebooku; telefon ho o to len poziada.
const NOTEBOOK = ['localhost', '127.0.0.1'].includes(location.hostname);
async function preco() {
  if (!navigator.onLine) return NOTEBOOK ? 'Notebook nie je na internete.' : 'Telefón nie je na internete.';
  try { const r = await fetch('api/som', { cache: 'no-store', signal: AbortSignal.timeout(7000) }); if (r.ok) return ''; }
  catch { return NOTEBOOK ? 'Program Najlacnejšie na notebooku nebeží. Spusti spusti.bat.' : 'Neviem sa spojiť s notebookom. Skontroluj, či je zapnutý a či máš v telefóne zapnutý Tailscale.'; }
  return 'Na notebooku nebeží program Najlacnejšie. Spusti na ňom spusti.bat.';
}
async function aktualizuj() {
  if (bezi) return; bezi = true; chybaNacitania = ''; kresli(false);
  if (MRAK) { try { D = await nacitajNove(D?.cas); } catch (e) { chybaNacitania = e.message; } bezi = false; kresli(false); return; }
  chybaNacitania = await preco();
  if (!chybaNacitania) try { const r = await fetch('api/aktualizuj', { method: 'POST', signal: AbortSignal.timeout(150000) }); if (!r.ok) throw new Error(); await nacitaj(true); }
  catch { chybaNacitania = 'Načítanie sa nepodarilo. Skús to o chvíľu znova.'; }
  bezi = false; kresli(false);
}
// V telefone: najprv hned posledne ulozene ceny, potom novsie z GitHubu. Sam spusti nacitanie najviac raz za 3 hodiny.
if (MRAK) { D = await ulozene(); if (D) kresli(); }
const samo = () => { if (D && D.den >= dnes()) return; if (MRAK) { if (!D || !kluc() || chybaNacitania) return; try { if (Date.now() - Number(localStorage.getItem('najlacnejsie-samo')) < 3 * 36e5) return; localStorage.setItem('najlacnejsie-samo', Date.now()); } catch { return; } } aktualizuj(); };
await nacitaj(); kresli(false); samo();
document.addEventListener('visibilitychange', async () => { if (document.hidden) return; const c = D?.cas; await nacitaj(); if (D?.cas !== c) { chybaNacitania = ''; if (kde().o !== 'kluc') kresli(false); } if (D) samo(); });
if ('serviceWorker' in navigator && isSecureContext) {
  const sw = navigator.serviceWorker; let bol = !!sw.controller;
  sw.addEventListener('controllerchange', () => { if (bol) location.reload(); bol = true; });      // nova verzia appky
  sw.addEventListener('message', async e => { if (e.data !== 'ceny') return; const r = await (await caches.open('najlacnejsie-ceny')).match('data/ceny.json'); if (r) { D = await r.json(); kresli(false); } });
  sw.register('sw.js', { updateViaCache: 'none' }).catch(() => {});
}
