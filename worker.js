import LAENGEN from './laengen.json';
// Cloudflare liefert Dateien immer ganz aus. Safari auf iPad und iPhone braucht für Filme und Ton aber Teilstücke (206).
export default {
  async fetch(request, env) {
    const bereich = request.method === 'GET' && request.headers.get('range');
    const kopf = new Headers(request.headers);
    if (bereich) for (const n of ['range', 'if-none-match', 'if-modified-since', 'accept-encoding']) kopf.delete(n);
    const datei = await env.ASSETS.fetch(new Request(request.url, {method: request.method, headers: kopf}));
    const antwort = new Headers(datei.headers);
    antwort.set('accept-ranges', 'bytes');
    const m = bereich && /^bytes=(\d*)-(\d*)$/.exec(bereich.trim()), laenge = Number(datei.headers.get('content-length')) || LAENGEN[decodeURIComponent(new URL(request.url).pathname)];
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
