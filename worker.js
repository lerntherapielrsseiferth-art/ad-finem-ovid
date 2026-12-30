import LAENGEN from './laengen.json';
// Cloudflare liefert Dateien immer ganz aus. Safari auf iPad und iPhone braucht für Filme und Ton aber Teilstücke (206).
// Gesamtfilm und Einzelfilme der Ovid-App nur mit Zugangscode: Hier stehen nur Prüfwerte, nicht die Codes. Eine Zeile löschen sperrt den Code.
const FILM = [
  'df1d15e9ce1565b67e51a9279c795d580e3a2f58372bb6f70561ae1a90164d7d', // eigener Code
  '58f734663ec87ae6dffa995f7c6ca5048184011b9c89bfc62f60fe1fe528681b', // Code 1
  'e7cbbeab3dfb7469b05eb91877b1a7239c99cd473d609f3ba53cd7c3cbfed9fb', // Code 2
  '98c2f9064b8630771d676744101b6b554e6c7019af546ad086cd76b630ad0aed', // Code 3
  '8e3e3191579c50abeb0ebf369513b10e3834b6a80bbd354079ca09dde11673a4', // Code 4
  '54fb1b6fc5f7d0ed1061fb63ff951b257b28089e4fdcf8f7d6e965f2ccb9b131', // Code 5
  'ad8cb7497f61b044aa05b43776ff0a7ee34adf6b21e1a9e74b618869a930ee67', // Code 6
  '33ab4daa1f66655f74cdecd1fda761b79786a0f9c85c9d391de139f8174f238b', // Code 7
  '2f5d390aaf2668238f2a6b3920194845ceaf4359e65ab9780a230ec66f300258', // Code 8
  '224526d25df0adc4aeab7acdfa783d6233af11470154ec204db8f8ab7243a1ae', // Code 9
  'd10cb41c23899266aa9320d88e74fb89da4de7dbfd4162c286372022e7834ded', // Code 10
];
const zu = () => new Response('Zugangscode nötig', {status: 403, headers: {'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store'}});
// Adresse eines Films: …/film/<Zugang>/300.mp4 oder …/filme/<Zugang>/daphne.mp4. Ergebnis: Adresse der Datei, sonst nichts.
async function filmdatei(pfad) {
  const m = /^\/(gesamtfilm\/film|ovid\/filme)\/([0-9a-f]{64})\/([a-z0-9]+\.(?:mp4|m3u8))$/.exec(pfad);
  if (!m) return '';
  const p = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(m[2])))].map(b => b.toString(16).padStart(2, '0')).join('');
  return FILM.includes(p) ? `/${m[1]}/${m[3]}` : '';
}

export default {
  async fetch(request, env) {
    let pfad = new URL(request.url).pathname;
    try { pfad = decodeURIComponent(pfad); } catch (e) { return zu(); }
    const url = new URL(request.url);
    if (/^\/+(gesamtfilm\/+film|ovid\/+filme)(\/|$)/i.test(pfad)) {
      const d = await filmdatei(pfad);
      if (!d) return zu();
      url.pathname = d;
    }
    const bereich = request.method === 'GET' && request.headers.get('range');
    const kopf = new Headers(request.headers);
    if (bereich) for (const n of ['range', 'if-none-match', 'if-modified-since', 'accept-encoding']) kopf.delete(n);
    const datei = await env.ASSETS.fetch(new Request(url, {method: request.method, headers: kopf}));
    const antwort = new Headers(datei.headers);
    antwort.set('accept-ranges', 'bytes');
    const m = bereich && /^bytes=(\d*)-(\d*)$/.exec(bereich.trim()), laenge = Number(datei.headers.get('content-length')) || LAENGEN[decodeURIComponent(url.pathname)];
    if (!m || (!m[1] && !m[2]) || datei.status !== 200 || !laenge || !datei.body) return new Response(datei.body, {status: datei.status, headers: antwort});
    const von = m[1] ? Number(m[1]) : Math.max(0, laenge - Number(m[2]));
    const bis = m[1] && m[2] ? Math.min(Number(m[2]), laenge - 1) : laenge - 1;
    if (von > bis) { await datei.body.cancel(); return new Response(null, {status: 416, headers: {'content-range': `bytes */${laenge}`}}); }
    antwort.set('content-range', `bytes ${von}-${bis}/${laenge}`);
    antwort.set('content-length', String(bis - von + 1));
    const {readable, writable} = new FixedLengthStream(bis - von + 1);
    stueck(datei.body, writable, von, bis - von + 1).catch(() => {});
    return new Response(readable, {status: 206, headers: antwort});
  }
};
async function stueck(quelle, ziel, weg, rest) {
  const l = quelle.getReader({mode: 'byob'}), s = ziel.getWriter();
  let puffer = new ArrayBuffer(1 << 20);
  try {
    while (rest > 0) {
      // große Blöcke lesen, das spart Rechenzeit beim Vorspulen
      const {value, done} = await l.readAtLeast(Math.min(weg + rest, 1 << 20), new Uint8Array(puffer));
      if (value && value.length) {
        const a = Math.min(weg, value.length); weg -= a;
        const t = value.subarray(a, a + rest);
        if (t.length) { await s.write(t.slice()); rest -= t.length; }
        puffer = value.buffer;
      }
      if (done) break;
    }
    await s.close();
  } catch (e) { await s.abort(e).catch(() => {}); }
  finally { await l.cancel().catch(() => {}); }
}
