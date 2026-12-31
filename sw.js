/* Ad finem – Offline-Speicher */
const CACHE='pontes-latini-20261220-v44o';
const CORE=['./','./index.html','./manifest.webmanifest','./icon-192.png','./icon-512.png','./icon-maskable-512.png','./apple-touch-icon.png'];
/* Schriften und Vorschaubild: werden mitgespeichert, dürfen aber fehlen */
const EXTRA=['./fonts/alegreya-italic-latin-ext.woff2','./fonts/alegreya-italic-latin.woff2','./fonts/alegreya-latin-ext.woff2','./fonts/alegreya-latin.woff2','./fonts/alegreya-sans-400-latin-ext.woff2','./fonts/alegreya-sans-400-latin.woff2','./fonts/alegreya-sans-500-latin-ext.woff2','./fonts/alegreya-sans-500-latin.woff2','./fonts/alegreya-sans-700-latin-ext.woff2','./fonts/alegreya-sans-700-latin.woff2','./fonts/cinzel-latin-ext.woff2','./fonts/cinzel-latin.woff2','./lehrfilm-partizipien.jpg','./lehrfilm-aci.jpg','./lehrfilm-partizipien2.jpg','./lehrfilm-infinitive.jpg','./lehrfilm-skandierung.jpg','./lehrfilm-metren.jpg'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(CORE).then(()=>Promise.all(EXTRA.map(u=>c.add(u).catch(()=>{}))))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE&&k.startsWith('pontes-latini-')).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request; if(r.method!=='GET') return;
  const u=new URL(r.url);
  /* Videos nicht zwischenspeichern (Teilanfragen beim Abspielen), PDFs auch nicht (der Server prüft den Zugang) */
  if(/\.(mp4|webm|pdf)$/i.test(u.pathname)||r.headers.has('range')) return;
  if(u.origin===location.origin){
    /* zuerst Netz (damit neue Versionen ankommen), sonst Speicher; die Startseite nur als Ersatz für Seitenaufrufe */
    /* v44: Bei sehr langsamem Netz nach 4 s die gespeicherte Fassung zeigen; das Netz aktualisiert den Speicher trotzdem im Hintergrund */
    const net=fetch(r).then(res=>{if(res.ok){const cp=res.clone(); caches.open(CACHE).then(c=>c.put(r,cp))} return res});
    const fallback=()=>caches.match(r).then(m=>m||(r.mode==='navigate'?caches.match('./index.html'):undefined));
    const slow=new Promise(ok=>setTimeout(ok,4000)).then(fallback).then(m=>m||net);
    e.respondWith(Promise.race([net,slow]).catch(()=>fallback().then(m=>m||Response.error())));
    e.waitUntil(net.catch(()=>{}));
  }else if(/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)){
    e.respondWith(caches.match(r).then(m=>m||fetch(r).then(res=>{const cp=res.clone(); caches.open(CACHE).then(c=>c.put(r,cp)); return res})));
  }
});
