// Telefon bez notebooku: ceny cita uloha na GitHube a uklada ich do sukromneho repozitara. Appka ich odtial berie vlastnym klucom.
const REPO = 'SumnyJuraj/najlacnejsie', API = `https://api.github.com/repos/${REPO}/`, ULOHA = 'actions/workflows/ceny.yml/', MIESTO = 'najlacnejsie-kluc';
export const MRAK = document.querySelector('meta[name=ceny]')?.content === 'github';
export const NOVY_KLUC = 'https://github.com/settings/personal-access-tokens/new?' + new URLSearchParams({ name: 'Najlacnejsie mobil', description: 'Citanie cien a spustenie noveho nacitania', target_name: REPO.split('/')[0], expires_in: 366, contents: 'read', actions: 'write' });
export const kluc = () => { try { return localStorage.getItem(MIESTO) || ''; } catch { return ''; } };
export const nastavKluc = k => { if (k) localStorage.setItem(MIESTO, k); else localStorage.removeItem(MIESTO); };

export class Chyba extends Error { constructor(druh, text) { super(text); this.druh = druh; } }
const ZLY = 'Kľúč neplatí alebo mu vypršala platnosť. Vytvor nový.', PRAVA = 'Kľúč nemá prístup k cenám. Pri vytváraní vyber repozitár najlacnejsie.', SPUSTIT = 'Kľúč nevie spustiť načítanie. Pri vytváraní nechaj povolenie Actions na Read and write.';
async function volaj(cesta, { k = kluc(), ...moznosti } = {}) {
  let r;
  try { r = await fetch(API + cesta, { cache: 'no-cache', signal: AbortSignal.timeout(20000), ...moznosti, headers: { Authorization: 'Bearer ' + k, Accept: 'application/vnd.github+json', ...moznosti.headers } }); }
  catch { throw new Chyba('siet', navigator.onLine ? 'GitHub teraz neodpovedá. Skús to o chvíľu znova.' : 'Telefón nie je na internete.'); }
  if (r.ok) return r;
  if (r.status === 401) throw new Chyba('kluc', ZLY);
  if (r.headers.get('x-ratelimit-remaining') === '0' || r.status === 429) throw new Chyba('siet', 'GitHub dočasne obmedzil počet otázok. Skús to o hodinu.');
  if (r.status === 403 || r.status === 404) throw new Chyba('kluc', moznosti.method === 'POST' ? SPUSTIT : PRAVA);
  throw new Chyba('siet', `GitHub odpovedal chybou ${r.status}. Skús to o chvíľu znova.`);
}

// Posledne ceny ostavaju v telefone, preto sa daju prezerat aj bez signalu.
const SKLAD = 'najlacnejsie-ceny', SUBOR = 'data/ceny.json';
export async function ulozene() { try { const r = await (await caches.open(SKLAD)).match(SUBOR); return r ? await r.json() : null; } catch { return null; } }
export async function stiahniCeny(k) {
  const t = await (await volaj('contents/ceny.json?ref=ceny', { k, headers: { Accept: 'application/vnd.github.raw+json' } })).text(), d = JSON.parse(t);
  try { await (await caches.open(SKLAD)).put(SUBOR, new Response(t, { headers: { 'Content-Type': 'application/json' } })); } catch { /* sukromny rezim */ }
  return d;
}

const cakaj = ms => new Promise(ok => setTimeout(ok, ms));
const behy = async () => (await (await volaj(ULOHA + 'runs?per_page=5')).json()).workflow_runs ?? [];
// Spusti citanie obchodov a pocka na nove ceny. Ked uz jedno bezi, prida sa k nemu.
export async function nacitajNove(cas, krok = 4000) {
  let b = (await behy()).find(x => x.status !== 'completed');
  if (!b) {
    const pred = new Set((await behy()).map(x => x.id));
    await volaj(ULOHA + 'dispatches', { method: 'POST', body: JSON.stringify({ ref: 'main' }), headers: { 'Content-Type': 'application/json' } });
    for (let i = 0; i < 15 && !b; i++) { await cakaj(krok / 2); b = (await behy()).find(x => !pred.has(x.id)); }
  }
  const koniec = Date.now() + 6 * 60e3;
  while (b && b.status !== 'completed' && Date.now() < koniec) { await cakaj(krok); try { b = await (await volaj(`actions/runs/${b.id}`)).json(); } catch (e) { if (e.druh === 'kluc') throw e; } }
  if (b?.status !== 'completed') throw new Chyba('uloha', 'Načítanie trvá dlhšie než zvyčajne. Skús to o pár minút znova.');
  if (b.conclusion !== 'success') throw new Chyba('uloha', 'Načítanie na GitHube zlyhalo. Zobrazujem posledné ceny.');
  for (let i = 0; ; i++) { const d = await stiahniCeny(); if (d.cas !== cas || i > 4) return d; await cakaj(krok); }
}
