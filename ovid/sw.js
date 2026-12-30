/* Texte und Vokabeln zum Anhören (ton/t-…-text, ton/w-a usw.) kommen beim ersten Anhören in den Speicher. */
/* Offline-Speicher: Texte, Übungen und Versaufnahmen. Filme und PDFs kommen immer aus dem Netz. */
const NAME = 'ovid-ad-finem-18';
// Neu gesprochene Aufnahmen (bessere Aussprache): nicht aus einer älteren Fassung übernehmen, sondern frisch laden.
const NEU = new Set(['o-pdf-2', 'g-hin', 'g-leg', 'g-s7', 'g-v1', 'g-v1-1', 'g-v1-2', 'g-v1-3', 'g-v10', 'g-v10-f', 'g-v14-1', 'g-v14-2', 'g-v14-3', 'g-v14-8', 'g-v14-f', 'g-v15', 'g-v15-1', 'g-v15-10', 'g-v15-2', 'g-v15-3', 'g-v15-4', 'g-v15-5', 'g-v15-7', 'g-v15-f', 'g-v2', 'g-v2-4', 'g-v2-f', 'g-v3-2', 'g-v4-4', 'o-filme-2', 'o-grammatik', 'o-metrik', 'o-mythen', 'o-pdf-2', 'o-start', 'o-ueben-2', 'o-vertiefung-2', 't-metrik-3', 't-metrik-6'].map(n => `ton/${n}.mp3`));
const ABSCHNITTE = {daphne: 9, narcissus: 10, pyramus: 8, daedalus: 4, philemon: 6, orpheus: 6, pygmalion: 4};
const KERN = ['./', 'app.css', 'app.js', 'weg.js', 'zugang.js', 'manifest.webmanifest', 'icon-192.png', ...['mythen', 'vokabeln', 'grammatik', 'uebungen', 'vertiefung', 'nachschlagen', 'filme', 'weg', 'metrik', 'gton'].map(n => `daten/${n}.json`)];
const EXTRA = [
  ...['cinzel-latin', 'cinzel-latin-ext', 'alegreya-latin', 'alegreya-latin-ext', 'alegreya-italic-latin', 'alegreya-italic-latin-ext', 'alegreya-sans-400-latin', 'alegreya-sans-500-latin', 'alegreya-sans-700-latin'].map(n => `fonts/${n}.woff2`),
  ...[...Object.keys(ABSCHNITTE), 'erklaerfilm', 'buch', 'skandierung', 'metren'].map(n => `bilder/${n}.jpg`),
  ...Object.entries(ABSCHNITTE).flatMap(([k, n]) => Array.from({length: n}, (_, i) => `ton/${k}-${i + 1}.mp3`)),
  ...['leg', 's1', 's2', 's3', 's4', 's5', 's6', 's7', 'stil', 'grund', 'hin'].map(k => `ton/g-${k}.mp3`),
  ...[8, 8, 5, 4, 8, 8, 6].flatMap((n, s) => Array.from({length: n}, (_, i) => `ton/g-s${s + 1}-${i + 1}.mp3`)),
  ...[3, 4, 4, 4, 4, 4, 4, 4, 4, 3, 2, 4, 1, 8, 10].flatMap((n, v) => [`ton/g-v${v + 1}.mp3`, ...Array.from({length: n}, (_, i) => `ton/g-v${v + 1}-${i + 1}.mp3`)]),
  ...['v2', 'v3', 'v4', 'v5', 'v6', 'v7', 'v8', 'v9', 'v10', 'v11', 'v14', 'v15'].map(k => `ton/g-${k}-f.mp3`),
  ...[...Object.keys(ABSCHNITTE), 'start', 'mythen', 'vokabeln-2', 'grammatik', 'ueben-2', 'vertiefung-2', 'metrik', 'filme-2', 'pdf-2'].map(k => `ton/o-${k}.mp3`),
  ...[5, 5, 5, 5, 5, 6, 6].flatMap((n, u) => [`ton/t-u${u + 1}.mp3`, ...Array.from({length: n}, (_, i) => `ton/t-u${u + 1}-${i + 1}.mp3`)])
];
// Aufnahmen aus der vorigen Fassung übernehmen, statt sie neu zu laden. Eine geänderte Aufnahme braucht deshalb einen neuen Namen oder einen Eintrag in NEU.
const holen = async (c, u) => { if (NEU.has(u)) return c.add(new Request(u, {cache: 'reload'})); const r = u.startsWith('ton/') && await caches.match(u); return r ? c.put(u, r) : c.add(u); };
const HOER = /\/ton\/t-[a-z]+-\d+-(text|grammatik|stil|skansion|vokabeln2)\.mp3$|\/ton\/w-[a-z]2\.mp3$|\/ton\/t-(rest2|quiz|quiz-antwort|metrik-\d)\.mp3$/;
self.addEventListener('install', e => e.waitUntil(caches.open(NAME).then(c => c.addAll(KERN).then(() => Promise.all(EXTRA.map(u => holen(c, u).catch(() => {}))))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(L => Promise.all(L.filter(n => n.startsWith('ovid-ad-finem-') && n !== NAME).map(async n => {
  const alt = await caches.open(n), neu = await caches.open(NAME);   // schon Gehörtes bleibt offline
  for (const q of await alt.keys()) if (HOER.test(new URL(q.url).pathname) && !NEU.has('ton/' + q.url.split('/ton/')[1]) && !await neu.match(q)) await neu.put(q, await alt.match(q)).catch(() => {});
  return caches.delete(n);
}))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || /\.(mp4|pdf)$/.test(u.pathname)) return;
  e.respondWith(caches.open(NAME).then(c => c.match(e.request, {ignoreSearch: true})).then(r => r || fetch(e.request).then(r => { if (r.status === 200 && HOER.test(u.pathname)) { const k = r.clone(); e.waitUntil(caches.open(NAME).then(c => c.put(e.request, k)).catch(() => {})); } return r; })).catch(() => e.request.mode === 'navigate' ? caches.open(NAME).then(c => c.match('./')) : Response.error()));
});
