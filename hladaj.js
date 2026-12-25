// Hladanie s opravou preklepov a porovnanie cien. Bez siete a bez obrazovky, aby sa to dalo testovat.
import { DRUHY, DRUH, SKUPINY, norm, druhySkupiny, ALKOHOL } from './druhy.js';

export const OBCHODY = { lidl: 'Lidl', kaufland: 'Kaufland', billa: 'Billa', coop: 'COOP Jednota', tesco: 'Tesco', terno: 'Terno', fresh: 'Fresh' };
export const KARTY = { lidl: 'Lidl Plus', kaufland: 'Kaufland XTRA', billa: 'BILLA Bonus', tesco: 'Clubcard' };

const kmen = w => { const k = w.replace(/(ovych|ovymi|ami|ach|iam|ich|ych|imi|ymi|ove|ova|ovy|ovu|eho|ou|om|ov|ie|ia|iu|ej|y|i|e|a|u|o)$/, ''); return k.length >= 3 ? k : w; };
// Pocet preklepov (vynechane, pridane, zamenene pismeno alebo prehodene susedne).
export function preklepy(a, b, max = 2) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let p2 = [], p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const r = [i];
    for (let j = 1; j <= b.length; j++) {
      const z = a[i - 1] === b[j - 1] ? 0 : 1;
      r[j] = Math.min(p[j] + 1, r[j - 1] + 1, p[j - 1] + z);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) r[j] = Math.min(r[j], p2[j - 2] + 1);
    }
    p2 = p; p = r;
  }
  return p[b.length];
}
// Zhoda jedneho slova: 1 = presne, okolo 0.7 = opraveny preklep, 0 = nic.
export function zhoda(q, w) {
  if (q === w) return 1;
  const kq = kmen(q), kw = kmen(w);
  if (kq === kw) return 0.95;
  if (q.length >= 2 && w.startsWith(q)) return 0.9;
  if (kq.length >= 4 && w.startsWith(kq)) return 0.84;
  if (/\d/.test(q) || q.length < 4) return 0;
  const lim = q.length >= 7 ? 2 : 1, d = Math.min(preklepy(q, w, lim), preklepy(kq, kw, lim));
  if (d <= lim && w.length >= 4) return d === 1 ? 0.7 : 0.55;
  if (q.length >= 5 && w.length > q.length && preklepy(q, w.slice(0, q.length), 1) <= 1) return 0.6;
  return 0;
}
const naj = (q, slova) => { let m = 0; for (const w of slova) { const z = zhoda(q, w); if (z > m) { m = z; if (m === 1) break; } } return m; };
function skore(qt, slova) { let s = 0, min = 1; for (const q of qt) { const z = naj(q, slova); if (!z) return null; s += z; min = Math.min(min, z); } return { s: s / qt.length, min }; }
const pokrytie = (qt, nazov) => { const n = norm(nazov).split(' ').filter(w => w.length > 1); return n.filter(w => qt.some(q => zhoda(q, w) >= 0.55)).length / n.length; };

const STOP = new Set(['a', 'na', 'v', 'vo', 'z', 'zo', 's', 'so', 'do', 'pre', 'aj', 'najlacnejsie', 'najlacnejsi', 'lacne', 'cena', 'akcia']);
export function slovaDotazu(t) { const w = norm(t).split(' ').filter(Boolean), b = w.filter(x => !STOP.has(x)); return b.length ? b : w; }

export function hladaj(text, ponuky) {
  const qt = slovaDotazu(text); if (!qt.length || (qt.length === 1 && qt[0].length < 2)) return null;
  const kand = [];
  for (const [id, nazov] of Object.entries(SKUPINY)) { const z = skore(qt, norm(id + ' ' + nazov).split(' ')); if (z) kand.push({ skupina: id, nazov, b: z.s + 0.3 * pokrytie(qt, nazov) + 0.04, min: z.min }); }
  for (const d of DRUHY) { const z = skore(qt, norm(d.nazov + ' ' + d.slova).split(' ')); if (z) { const p = pokrytie(qt, d.nazov); kand.push({ druh: d.id, nazov: d.nazov, b: z.s + 0.3 * p, min: z.min, volne: p === 0 }); } }
  kand.sort((a, b) => b.b - a.b);
  const druhy = new Map(), prvy = kand[0];
  const pasuje = o => { const z = skore(qt, slovaPonuky(o)); return z ? z.s : 0; };
  if (prvy && prvy.min >= 0.55) for (const k of kand.filter(k => k.b >= prvy.b - 0.13)) {
    const pocet = id => ponuky.reduce((n, o) => n + (o.d === id), 0);
    for (const id of k.skupina ? DRUHY.filter(d => d.skupiny.includes(k.skupina)).map(d => [pocet(d.id), d.id]).sort((a, b) => b[0] - a[0]).map(x => x[1]) : [k.druh]) {
      if (druhy.has(id)) continue;
      const v = ponuky.filter(o => o.d === id); if (!v.length) continue;
      // "kofola" patri do druhu Kola, ale zaujima nas len kofola; to iste "gouda" ci "mlieko 1,5"
      const presne = k.volne ? v.filter(o => pasuje(o) >= 0.8) : [];
      druhy.set(id, { id, nazov: presne.length ? velke(text) : DRUH[id].nazov, ponuky: presne.length ? presne : v });
    }
    if (druhy.size >= 24) break;
  }
  const vDruhoch = new Set([...druhy.values()].flatMap(d => d.ponuky));
  const ine = ponuky.filter(o => !vDruhoch.has(o)).map(o => [pasuje(o), o]).filter(x => x[0] >= (druhy.size ? 0.8 : 0.55)).sort((a, b) => b[0] - a[0] || (a[1].price ?? a[1].card) - (b[1].price ?? b[1].card)).map(x => x[1]);
  if (prvy?.min >= 0.8 && ALKOHOL.has(prvy.druh)) return { druhy: [], skupina: null, ine: [], opravene: null, alkohol: true };
  return { druhy: [...druhy.values()], skupina: prvy?.skupina && prvy.min >= 0.55 && druhy.size > 1 ? prvy.skupina : null, ine, opravene: prvy && druhy.size && prvy.min < 0.8 ? prvy.nazov : null };
}
const velke = t => { const s = String(t).trim(); return s.charAt(0).toUpperCase() + s.slice(1); };
const pamat = new WeakMap;
function slovaPonuky(o) { let s = pamat.get(o); if (!s) pamat.set(o, s = norm(o.name + ' ' + (o.detail || '')).split(' ')); return s; }

// ---- ceny ----
// Cena, ktoru naozaj zaplatis: s kartou len vtedy, ked si ju v nastaveniach zapnes.
export function cena(o, karty = []) {
  const k = o.card && (karty.includes(o.shop) || !o.price);
  return { cena: k ? o.card : o.price, jedn: k ? o.ucard : o.up, karta: !!k };
}
export const plati = (o, dnes) => !(o.from && o.from > dnes) && !(o.to && o.to < dnes);

export function porovnaj(ponuky, { dnes, karty = [], obchody = Object.keys(OBCHODY), jednotka } = {}) {
  const v = ponuky.filter(o => obchody.includes(o.shop) && !(o.to && o.to < dnes));
  const poc = {}; for (const o of v) if (o.j) poc[o.j] = (poc[o.j] || 0) + 1;
  const kgl = x => x === 'kg' || x === 'l';
  let j = jednotka && poc[jednotka] ? jednotka : Object.entries(poc).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
  if (jednotka && !poc[jednotka] && kgl(jednotka) && kgl(j)) j = jednotka;
  // kg a liter beriem pri smotane, jogurte a omackach ako to iste
  const p = v.map(o => { const c = cena(o, karty), ok = c.jedn && (o.j === j || (kgl(o.j) && kgl(j))); return { ...c, o, jedn: ok ? c.jedn : null }; }).filter(x => x.cena);
  const podla = (a, b) => (a.jedn ?? Infinity) - (b.jedn ?? Infinity) || a.cena - b.cena;
  const teraz = {};
  for (const x of p.filter(x => plati(x.o, dnes)).sort(podla)) (teraz[x.o.shop] ??= []).push(x);
  const riadky = Object.entries(teraz).map(([shop, l]) => ({ shop, naj: l[0], ine: l.slice(1) })).sort((a, b) => podla(a.naj, b.naj));
  const neskor = p.filter(x => x.o.from > dnes && (x.karta || !x.o.bezna)).sort((a, b) => podla(a, b) || a.o.from.localeCompare(b.o.from));
  const naj = riadky[0]?.naj ?? null, buduci = neskor[0] ?? null;
  // Pripomienka len vtedy, ked bude naozaj lacnejsie nez dnes (aspon o 1 %).
  const lepsie = naj && buduci?.jedn && naj.jedn && buduci.jedn < naj.jedn * 0.99 ? buduci : !naj ? buduci : null;
  return { j, naj, riadky, neskor, lepsie, chybaju: obchody.filter(s => !teraz[s]) };
}
// Sledovat sa da druh ("vajcia") aj cela skupina ("sk:kuracie maso").
export function porovnajVec(id, ponuky, n) {
  if (!id.startsWith('sk:')) return porovnajDruh(id, ponuky, n);
  const d = new Set(druhySkupiny(id.slice(3))), poc = {}; for (const x of d) poc[DRUH[x].jednotka] = (poc[DRUH[x].jednotka] || 0) + 1;
  return porovnaj(ponuky.filter(o => d.has(o.d)), { ...n, jednotka: Object.entries(poc).sort((a, b) => b[1] - a[1])[0]?.[0] });
}
export const porovnajDruh = (id, ponuky, n) => porovnaj(ponuky.filter(o => o.d === id), { ...n, jednotka: DRUH[id].jednotka });
