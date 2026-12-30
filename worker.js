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
// Lehrfilme der Ad-Finem-App: dieselben Prüfwerte wie in index.html. Eine Zeile dort und hier löschen sperrt den Code.
const LEHRFILM = [
  '1exozue0oyg', // eigener Code
  '1sohuki1irf', // Familie 1
  '190nqwrwrj4', // Familie 2
  '268goeo3537', // Familie 3
  '1ef98s38sl3', // Familie 4
  '50bs7du5hs', // Familie 5
  '1pzim7uwvic', // Familie 6
  '105swrwmwoa', // Familie 7
  '1ceyasp0is1', // Familie 8
  'qedtgeejqo', // Familie 9
  '253gxq7aldi', // Familie 10
  'pzlpl6xq2h', // Familie 11
  'r6iqr74gns', // Familie 12
  'ns67oy63aj', // Familie 13
  '1r8071cwzuz', // Familie 14
  '3gfqswydhm', // Familie 15
  'n2o1u0rbvp', // Neu 1
  'alnv7rpm07', // Neu 2
  '2fz65gvit0y', // Neu 3
  '16vg3j9spqv', // Neu 4
  '1zi78u9hqsc', // Neu 5
  '1bintv0tiit', // Neu 6
  '1aj2dde2wrw', // Neu 7
  '1jxihmyfcnq', // Neu 8
  'n4ljp2q32x', // Neu 9
  'vlul7tib42', // Neu 10
];
function pruefwert(str,seed){seed=seed||7;var h1=0xdeadbeef^seed,h2=0x41c6ce57^seed;for(var i=0,ch;i<str.length;i++){ch=str.charCodeAt(i);h1=Math.imul(h1^ch,2654435761);h2=Math.imul(h2^ch,1597334677);}h1=Math.imul(h1^(h1>>>16),2246822507)^Math.imul(h2^(h2>>>13),3266489909);h2=Math.imul(h2^(h2>>>16),2246822507)^Math.imul(h1^(h1>>>13),3266489909);return (4294967296*(2097151&h2)+(h1>>>0)).toString(36)}
const zu = () => new Response('Zugangscode nötig', {status: 403, headers: {'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store'}});
// Adresse eines Films: …/film/<Zugang>/300.mp4 oder …/filme/<Zugang>/daphne.mp4 oder /lehrfilme/<Code>/lehrfilm-aci.mp4. Ergebnis: Adresse der Datei, sonst nichts.
async function filmdatei(pfad) {
  const l = /^\/lehrfilme\/([A-Z0-9]{4,40})\/(lehrfilm-[a-z0-9]+\.mp4)$/.exec(pfad);
  if (l) return LEHRFILM.includes(pruefwert(l[1])) ? '/' + l[2] : '';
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
    if (/^\/+((gesamtfilm\/+film|ovid\/+filme|lehrfilme)(\/|$)|lehrfilm-.*\.mp4)/i.test(pfad)) {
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
