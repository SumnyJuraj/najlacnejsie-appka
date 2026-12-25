// Appka je ulozena v telefone a otvori sa hned, aj ked notebook spi. Ceny skusa zobrat cerstve, inak ukaze posledne ulozene.
const SKLAD = 'najlacnejsie-2a2d4c0cb4', CENY = 'najlacnejsie-ceny';      // verziu doplna server podla obsahu suborov
const SUBORY = ['./', 'styl.css', 'app.js', 'hladaj.js', 'druhy.js', 'mrak.js', 'manifest.webmanifest', 'ikona.svg', 'ikona-192.png', 'pisma/text-latin.woff2', 'pisma/text-latin-ext.woff2', 'pisma/uzke-latin.woff2', 'pisma/uzke-latin-ext.woff2'];
const ADRESA = new URL('data/ceny.json', self.registration.scope).href;
const zoSiete = () => fetch(ADRESA, { cache: 'no-store' }).then(async r => { if (!r.ok) throw new Error(r.status); await (await caches.open(CENY)).put(ADRESA, r.clone()); return r; });

// Nova verzia sa pouzije, az ked su stiahnute vsetky subory, aby sa nemiesali stare s novymi.
self.addEventListener('install', e => e.waitUntil(caches.open(SKLAD).then(c => c.addAll(SUBORY.map(s => new Request(s, { cache: 'reload' })))).then(() => zoSiete().catch(() => {})).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('najlacnejsie-') && x !== SKLAD && x !== CENY).map(x => caches.delete(x)))).then(() => self.clients.claim())));

async function ceny(cerstve, siet) {
  const ulozene = await (await caches.open(CENY)).match(ADRESA);
  if (cerstve || !ulozene) return siet.catch(() => ulozene || Response.error());
  let neskoro = false;
  siet.then(async () => { if (neskoro) for (const c of await self.clients.matchAll()) c.postMessage('ceny'); }).catch(() => {});
  return Promise.race([siet.catch(() => ulozene), new Promise(ok => setTimeout(() => { neskoro = true; ok(ulozene); }, 1500))]);
}
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.includes('/api/')) return;
  if (u.pathname.endsWith('/data/ceny.json')) { const siet = zoSiete(); e.waitUntil(siet.catch(() => {})); e.respondWith(ceny(u.searchParams.has('cerstve'), siet)); return; }
  e.respondWith(caches.open(SKLAD).then(c => c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
