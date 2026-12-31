'use strict';
/* Der Filmweg: Der Gesamtfilm ist der rote Faden. Jede Station zeigt ein Stück Film,
   der Text läuft mit, danach übt man genau das, was gerade vorkam. */
const BUEHNE = document.getElementById('buehne'), FV = document.getElementById('fv'), FM = document.getElementById('fvmeld'), SCHLUSS = document.getElementById('schluss');
let W = [];                                  // Stationen aus daten/weg.json
let wi = -1, phase = '', marke = '', amEnde = false, wunsch = null, spiele = false, ruhe = 0, fvDatei = '', fvUrl = '';
ST.w = ST.w || {};                           // je Station: 1 gesehen, 2 geübt
const PH = {s: 'ge', l: 'text', d: 'text', v: 'vok', g: 'gram', t: ''};
const PHASEN = {ge: 'Geschichte', text: 'Text', vok: 'Vokabeln', gram: 'Grammatik'};
const wKey = i => { const w = W[i]; return w.art === 'abschnitt' ? w.m + '-' + w.s : w.art === 'geschichte' ? w.m + '-0' : w.art; };
const wStand = i => ST.w[wKey(i)] || 0;
const wName = w => w.m ? IDX[w.m].t : 'Der Film';
const minuten = s => s < 60 ? 'unter 1 Min.' : Math.round(s / 60) + ' Min.';
const wPhasen = w => [...new Set(w.z.map(z => PH[z[1]]).filter(Boolean))];
const wZiel = () => { let i = Math.min(ST.weg || 0, W.length - 1); while (i < W.length - 1 && wStand(i) === 2) i++; return i; };

/* ---------- Startseite: der ganze Film als Weg ---------- */
SEITEN.start = () => {
  const z = wZiel(), fertig = W.filter((_, i) => wStand(i) === 2).length, neu = !Object.keys(ST.w).length;
  const gr = []; W.forEach((w, i) => { const l = gr[gr.length - 1]; if (w.m && l && l.m === w.m) l.i.push(i); else gr.push({m: w.m, i: [i]}); });
  const zeile = i => `<li class="st${wStand(i)}"><a href="#weg-${i + 1}"${i === z ? ' aria-current="step"' : ''}><span class="punkt" aria-hidden="true">${wStand(i) === 2 ? '✓' : ''}</span><b>${esc(W[i].t)}</b><small>${wStand(i) === 2 ? 'geschafft' : wStand(i) === 1 ? 'angesehen' : minuten(W[i].b - W[i].a)}</small></a></li>`;
  return `<section class="held"><svg aria-hidden="true"><use href="#kol"/></svg><h1>AD FINEM</h1><p>Ovid-Lektüre, Erklärungen und Grammatik</p>
    <a class="k" href="#weg-${z + 1}">${neu ? 'Film starten' : `Weiter: ${esc((W[z].m ? wName(W[z]) + ', ' : '') + W[z].t)}`}</a></section>
    <div class="weit"><b>${fertig} von ${W.length} Stationen geschafft</b><div class="balken"><i style="width:${prozent(fertig, W.length)}%"></i></div></div>
    <p>Der Film führt dich durch alle sieben Mythen. An jeder Station siehst du ein Stück, liest den Text mit und übst danach, was du gerade gesehen hast.</p>${gAuf('start')}
    <div class="weg">${gr.map(g => {
      if (!g.m) return `<ol>${g.i.map(zeile).join('')}</ol>`;
      const n = g.i.filter(i => wStand(i) === 2).length;
      return `<details${g.i.includes(z) ? ' open' : ''}><summary><img src="bilder/${g.m}.jpg" alt=""><span><b>${esc(IDX[g.m].t)}</b><small>${n} von ${g.i.length} Stationen · ${minuten(W[g.i[g.i.length - 1]].b)}</small></span></summary><ol>${g.i.map(zeile).join('')}</ol></details>`;
    }).join('')}</div><p><small>Dein Lernstand wird nur auf diesem Gerät gespeichert.</small></p>`;
};

/* ---------- Station ---------- */
function station(i) {
  const w = W[i]; ST.weg = i; if (w.art === 'abschnitt') ST.ort = wKey(i); sichern();
  const P = wPhasen(w); if (!P.includes(phase)) phase = P[0];
  return `<a class="zurueck" href="#start">‹ Filmweg</a><p class="ort">Station ${i + 1} von ${W.length}${w.m ? ' · ' + esc(wName(w)) : ''}</p><h1>${esc(w.t)}</h1>
    <div class="wahl schritte">${P.map(p => `<button data-do="phase" data-p="${p}" aria-pressed="${p === phase}">${PHASEN[p]}</button>`).join('')}<a href="#uebe-${i + 1}">Üben</a></div>
    <div id="mitlauf">${mitlauf(w)}</div>
    <div class="reihe" style="margin-top:26px"><a class="k" href="#uebe-${i + 1}">Jetzt üben</a>${i + 1 < W.length ? `<a class="k h" href="#weg-${i + 2}">Nächste Station</a>` : ''}</div>
    ${w.art === 'abschnitt' ? `<p><a href="#${wKey(i)}" data-do="mehr" data-t="stil">Stilmittel</a> · <a href="#${wKey(i)}" data-do="mehr" data-t="skansion">Versmaß</a></p>` : ''}`;
}
function mitlauf(w) {
  if (phase === 'ge') return `<ol class="erz">${w.ge.map((s, j) => `<li><button data-do="fz" data-z="s${j}" id="zs${j}">${esc(s)}</button></li>`).join('')}</ol>`;
  if (phase === 'vok') return `<div class="fvok">${w.vo.map((v, j) => `<button data-do="fz" data-z="v${j}" id="zv${j}"><b>${esc(V[v][0])}</b> ${esc(V[v][1])}</button>`).join('')}</div>`;
  const s = IDX[w.m].s[w.s - 1];
  if (phase === 'gram') return s.gr.map((g, j) => `<div class="gr fgr" id="zg${j}"><p><b>${esc(g[0])}</b> <small>Vers ${g[1]}</small></p><p class="la"><i>${esc(g[2])}</i> – ${esc(g[3])}</p><p>${g[4]}</p><button class="zeig" data-do="fz" data-z="g${j}">Im Film ansehen</button></div>`).join('');
  return `<p><small>Tippe auf ein Wort für die Vokabel oder auf eine Verszahl, um dort im Film weiterzusehen.</small></p>` + s.v.map((v, j) => `<div class="vers"><button class="vnr" data-do="fz" data-z="l${j}" aria-label="Vers ${v[0]} im Film ansehen">${v[0]}</button><div class="la" lang="la" id="zl${j}">${v[1].map(t => typeof t === 'string' ? esc(t) : t[1].length ? `<button class="w" data-do="fwort" data-w="${t[1].join(',')}">${esc(t[0])}</button>` : esc(t[0])).join('')}</div><div class="de" id="zd${j}">${esc(v[2])}</div></div>`).join('');
}

/* ---------- Film ---------- */
function buehne(i) {                          // i < 0: keine Station offen
  const an = i >= 0; document.body.classList.toggle('mitfilm', an); BUEHNE.hidden = !an;
  if (!an) { FV.pause(); wi = -1; return; }
  if (i === wi) return;
  SCHLUSS.innerHTML = '';
  const w = W[i], weiter = !FV.paused || spiele; wi = i; amEnde = false; marke = ''; spiele = false; phase = wPhasen(w)[0];
  if (fvDatei !== w.f) {
    fvDatei = w.f; if (fvUrl) { URL.revokeObjectURL(fvUrl); fvUrl = ''; }
    FM.textContent = ''; wunsch = w.a; FV.poster = `bilder/${w.m || 'erklaerfilm'}.jpg`; FV.src = `${window.FILMWEG || 'filme/'}${w.f}.mp4`; FV.dataset.ganz = ''; FV.load();
    if (weiter) FV.play().catch(() => {});
  } else if (FV.currentTime < w.a - .4 || FV.currentTime > w.b - .3) springe(w.a);
}
function springe(t) { amEnde = false; SCHLUSS.innerHTML = ''; if (FV.readyState > 0) FV.currentTime = t + .02; else wunsch = t; }
FV.addEventListener('loadedmetadata', () => {
  if (!FV.dataset.ganz && (!FV.seekable.length || FV.seekable.end(0) < FV.duration - 2)) return ganzLaden();
  if (wunsch) FV.currentTime = wunsch + .02; wunsch = null;
});
FV.addEventListener('error', () => { if (FV.getAttribute('src') && !FV.dataset.ganz) ganzLaden(); else FM.textContent = 'Der Film lässt sich gerade nicht abspielen. Lesen und Üben geht trotzdem.'; });
async function ganzLaden() {                  // Server ohne Teilabruf: Film einmal ganz holen
  const d = fvDatei, ab = wunsch || FV.currentTime, lief = !FV.paused; FV.dataset.ganz = '1';
  try {
    const r = await fetch(`${window.FILMWEG || 'filme/'}${d}.mp4`); if (!r.ok) throw 0; const rd = r.body.getReader(), T_ = []; let n = 0;
    for (;;) { const x = await rd.read(); if (x.done) break; if (d !== fvDatei) return rd.cancel(); T_.push(x.value); n += x.value.length; FM.textContent = `Der Film wird geladen: ${Math.round(n / 1e6)} MB`; }
    if (d !== fvDatei) return; fvUrl = URL.createObjectURL(new Blob(T_, {type: 'video/mp4'})); wunsch = W[wi] && W[wi].f === d && (ab < W[wi].a || ab > W[wi].b) ? W[wi].a : ab; FV.src = fvUrl; FM.textContent = ''; if (lief) FV.play().catch(() => {});
  } catch (e) { if (d === fvDatei) FM.textContent = 'Der Film braucht Internet. Lesen und Üben geht trotzdem.'; }
}
function zuEnde() {
  if (amEnde || wi < 0) return; if (!wStand(wi)) ST.w[wKey(wi)] = 1; sichern();
  if (ST.lauf && wi + 1 < W.length) { spiele = true; location.hash = 'weg-' + (wi + 2); return; }
  amEnde = true; FV.pause();
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); else if (FV.webkitDisplayingFullscreen) FV.webkitExitFullscreen();
  SCHLUSS.innerHTML = `<div class="ende"><b>Dieses Stück hast du gesehen.</b><a class="k" href="#uebe-${wi + 1}">Jetzt üben</a></div>`; if (!BLATT.hidden) blattZu();
}
function takt() {
  requestAnimationFrame(takt); if (wi < 0 || FV.readyState < 1 || wunsch != null || FV.seeking) return;
  const w = W[wi], t = FV.currentTime; if (location.hash !== '#weg-' + (wi + 1)) return;
  if (amEnde) { if (!FV.paused) { if (wi + 1 < W.length && t >= w.b - .3) { spiele = true; location.hash = 'weg-' + (wi + 2); } else amEnde = false; } return; }
  if (t < w.a - .4 || t > w.b + 1) { const j = W.findIndex(x => x.f === w.f && t >= x.a && t < x.b); if (j >= 0 && j !== wi) location.hash = 'weg-' + (j + 1); return; }
  if (t >= w.b - .06 && !FV.paused) return zuEnde();
  let z = null; for (const x of w.z) { if (x[0] > t + .05) break; z = x; }
  const m = z && z[1] !== 't' && z[2] >= 0 ? z[1] + z[2] : ''; const p = z && PH[z[1]];
  if (p && p !== phase && (!FV.paused || marke !== m)) zeigePhase(p);
  if (m !== marke) { marke = m; markiereFilm(); }
}
function markiereFilm() {
  document.querySelectorAll('#mitlauf .jetzt').forEach(e => e.classList.remove('jetzt')); const e = marke && document.getElementById('z' + marke); if (!e) return; e.classList.add('jetzt');
  if (!FV.paused && Date.now() > ruhe && BLATT.hidden) { const r = e.getBoundingClientRect(), neben = innerWidth >= 1000, o = neben ? 120 : BUEHNE.getBoundingClientRect().bottom + 10; if (r.top < o || r.bottom > innerHeight - 60) scrollTo({top: scrollY + r.top - o - 30, behavior: 'smooth'}); }
}
function zeigePhase(p) {
  phase = p; const l = document.getElementById('mitlauf'); if (!l) return; l.innerHTML = mitlauf(W[wi]);
  document.querySelectorAll('.schritte [data-p]').forEach(b => b.setAttribute('aria-pressed', b.dataset.p === p)); marke = '';
}
FV.addEventListener('ended', zuEnde);
FV.addEventListener('play', () => { if (!amEnde) SCHLUSS.innerHTML = ''; });
for (const n of ['touchmove', 'wheel']) addEventListener(n, () => { ruhe = Date.now() + 5000; }, {passive: true});
const laufKnopf = () => { const b = document.getElementById('lauf'); b.setAttribute('aria-pressed', !!ST.lauf); b.textContent = ST.lauf ? 'Film läuft durch' : 'Film hält nach jeder Station'; };

/* ---------- Üben zur Station ---------- */
let WQ = null;
function fragenZu(i) {
  const w = W[i], F = [], wahl = (r, L) => mische([r, ...mische([...new Set(L)].filter(x => x !== r)).slice(0, 3)]);
  const vok = (ids, n) => mische(ids).slice(0, n).forEach((v, k) => { const ld = k % 2 === 0, a = ld ? 0 : 1; F.push({f: ld ? 'Was heißt das auf Deutsch?' : 'Wie heißt das auf Latein?', g: V[v][a], r: V[v][1 - a], o: wahl(V[v][1 - a], (ids.length > 6 ? ids : W[0].vo).filter(x => V[x][a] !== V[v][a]).map(x => V[x][1 - a])), v}); });
  const abs = (x, n, nv) => {
    const m = IDX[x.m], s = m.s[x.s - 1]; vok(x.vo, n);
    mische(s.v).slice(0, nv).forEach(v => { const la = z => z[1].map(t => typeof t === 'string' ? t : t[0]).join(''); F.push({f: 'Welche Übersetzung passt zu diesem Vers?', g: la(v), r: v[2], o: wahl(v[2], s.v.map(z => z[2])).slice(0, 4), n: `${m.book},${v[0]}`}); });
    const g = s.gr[Math.random() * s.gr.length | 0], hier = s.gr.map(z => z[0]), titel = m.s.flatMap(z => z.gr.map(y => y[0])).filter(z => !hier.includes(z));
    if (g) F.push({f: 'Welche Grammatik steckt darin?', g: g[2], h: g[3], r: g[0], o: wahl(g[0], titel), e: g[4]});
  };
  if (w.art === 'einleitung') vok(w.vo, 8);
  else if (w.art === 'geschichte') w.q.forEach(q => F.push({f: '', g: q[0], r: q[1], o: mische(q.slice(1)), txt: 1}));
  else if (w.art === 'abschnitt') abs(w, 5, 2);
  else { mische(W.filter(x => x.art === 'abschnitt')).slice(0, 3).forEach(x => abs(x, 1, 1)); mische(W.filter(x => x.art === 'geschichte')).slice(0, 3).forEach(x => { const q = x.q[Math.random() * x.q.length | 0]; F.push({f: wName(x), g: q[0], r: q[1], o: mische(q.slice(1)), txt: 1}); }); }
  return F;
}
function stationsUebung(i) {
  if (!WQ || WQ.i !== i) WQ = {i, F: fragenZu(i), p: 0, ok: 0, w: null, falsch: []};
  const w = W[i], q = WQ.F[WQ.p], n = WQ.F.length;
  const kopf = `<a class="zurueck" href="#weg-${i + 1}">‹ Zurück zum Film</a><p class="ort">Station ${i + 1} von ${W.length}${w.m ? ' · ' + esc(wName(w)) : ''}</p><h1>Üben: ${esc(w.t)}</h1>`;
  if (!q) {
    return kopf + `<div class="karte"><p class="wort">${WQ.ok} von ${n} richtig</p><p>${WQ.ok === n ? 'Alles gewusst. Diese Station ist geschafft.' : 'Diese Station ist geschafft. Die Wörter, die du nicht wusstest, kommen im Vokabeltrainer wieder.'}</p>
      ${WQ.falsch.length ? `<div class="merk">${WQ.falsch.map(x => `<p><i>${esc(x.g)}</i><br>${esc(x.r)}</p>`).join('')}</div>` : ''}
      <div class="reihe">${i + 1 < W.length ? `<a class="k" href="#weg-${i + 2}">Nächste Station: ${esc(W[i + 1].t)}</a>` : '<a class="k" href="#start">Zum Filmweg</a>'}<button class="k h" data-do="wNochmal">Noch einmal üben</button></div></div>`;
  }
  const auf = WQ.w != null;
  return kopf + `<div class="karte"><small>Frage ${WQ.p + 1} von ${n}</small><div class="balken"><i style="width:${prozent(WQ.p, n)}%"></i></div>${q.f ? `<p>${esc(q.f)}</p>` : ''}
    <p class="wort${q.txt ? ' frage' : ''}${q.g.length > 26 ? ' lang' : ''}">${esc(q.g)}</p>${q.h ? `<p>${esc(q.h)}</p>` : ''}${q.n ? `<p><small>Metamorphosen ${q.n}</small></p>` : ''}
    <div class="ant">${q.o.map((o, j) => `<button data-do="wAnt" data-j="${j}" ${auf ? 'disabled' : ''} class="${auf ? (o === q.r ? 'gut' : j === WQ.w ? 'falsch' : '') : ''}">${esc(o)}</button>`).join('')}</div>
    ${auf ? `<div role="status">${q.o[WQ.w] === q.r ? '<p class="meld gut">Richtig!</p>' : '<p class="meld falsch">Nicht ganz. Die richtige Antwort ist grün.</p>'}${q.e ? `<p>${q.e}</p>` : ''}</div><button class="k" data-do="wWeiter">Weiter</button>` : ''}</div>`;
}

/* ---------- Impressum und Datenschutz (Angaben wie in der ersten Ad-finem-App) ---------- */
const POST = `<a href="mailto:lerntherapie-lrs@mail.de">lerntherapie-lrs@mail.de</a>`;
SEITEN.impressum = () => `<a class="zurueck" href="#start">‹ Filmweg</a><h1>Impressum</h1><div class="recht">
  <p>Lerntherapie LRS<br>Marie Christiane Seiferth<br>Thomasiusstraße 16<br>60316 Frankfurt am Main<br>Deutschland</p>
  <p><b>Kontakt</b><br>E-Mail: ${POST}</p>
  <p><b>Verantwortlich für den Inhalt</b> nach § 18 Abs. 2 MStV:<br>Marie Christiane Seiferth, Anschrift wie oben</p>
  <p>Ad finem ist ein unabhängiges Lernangebot und nicht mit Schulbuchverlagen verbunden.</p>
  <p><b>Schriften</b><br>Alegreya und Alegreya Sans (© The Alegreya Project Authors, Huerta Tipográfica) sowie Cinzel (© The Cinzel Project Authors) stehen unter der SIL Open Font License 1.1. Der Lizenztext liegt in <a href="fonts/OFL.txt">fonts/OFL.txt</a>.</p>
  <p>© 2026 Marie Christiane Seiferth. Alle Rechte vorbehalten.</p></div>`;
SEITEN.datenschutz = () => `<a class="zurueck" href="#start">‹ Filmweg</a><h1>Datenschutzerklärung</h1><div class="recht">
  <h2>Verantwortlich</h2><p>Marie Christiane Seiferth (Lerntherapie LRS), Thomasiusstraße 16, 60316 Frankfurt am Main, E-Mail: ${POST}</p>
  <h2>Das Wichtigste in Kürze</h2><p>Ad finem Ovid braucht kein Konto. Dein Zugangscode wird auf deinem Gerät geprüft; gespeichert werden dort nur zwei Prüfwerte. Einer davon wird beim Laden der Filme und PDFs an den Server dieser Seite geschickt und dort geprüft. Beim Öffnen eines PDFs wird er außerdem in einem technisch notwendigen Cookie gespeichert, das nach einem Tag abläuft. Dein Lernstand und deine Eingaben werden nicht an uns gesendet. Es gibt keine Werbung, keine Werbe- oder Analyse-Cookies, keine Analyse- oder Tracking-Dienste und keine eingebundenen Inhalte fremder Anbieter. Schriften, Bilder, Ton und Videos werden von dieser Seite selbst geladen.</p>
  <h2>Speicherung auf deinem Gerät</h2><p>Dein Lernstand und deine gemerkten Vokabeln werden nur im lokalen Speicher deines Browsers bzw. der App auf deinem Gerät abgelegt. Damit die App auch offline funktioniert, legt der Browser außerdem eine Kopie der App-Dateien im Offline-Speicher ab. Diese Daten werden nicht an uns oder an Dritte übertragen. Die Speicherung ist für die von dir gewünschte Funktion unbedingt erforderlich (§ 25 Abs. 2 Nr. 2 TDDDG). Du kannst sie jederzeit löschen, indem du die Website-Daten im Browser löschst oder die App vom Gerät entfernst.</p>
  <h2>Hosting der Webversion</h2><p>Die Webversion wird bei Cloudflare (Cloudflare, Inc., USA) bereitgestellt. Wenn du die Seite aufrufst, verarbeitet der Anbieter technisch notwendige Zugriffsdaten wie IP-Adresse, Datum und Uhrzeit, aufgerufene Datei und Browsertyp, um die Seite auszuliefern und vor Angriffen zu schützen. Rechtsgrundlage ist unser berechtigtes Interesse an einer sicheren und funktionsfähigen Bereitstellung (Art. 6 Abs. 1 lit. f DSGVO). Dabei können Daten in die USA übermittelt werden; die Übermittlung stützt sich auf das EU-US Data Privacy Framework bzw. auf EU-Standardvertragsklauseln. Wir selbst werten diese Daten nicht aus.</p>
  <h2>Kontakt per E-Mail</h2><p>Wenn du uns eine E-Mail schreibst, verwenden wir deine Angaben nur, um deine Nachricht zu beantworten (Art. 6 Abs. 1 lit. f DSGVO), und löschen sie, wenn sie dafür nicht mehr gebraucht werden.</p>
  <h2>Deine Rechte</h2><p>Du hast das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der Verarbeitung, Datenübertragbarkeit und Widerspruch (Art. 15–21 DSGVO). Außerdem kannst du dich bei einer Datenschutz-Aufsichtsbehörde beschweren, zum Beispiel beim Hessischen Beauftragten für Datenschutz und Informationsfreiheit, Postfach 3163, 65021 Wiesbaden.</p>
  <p>Stand: Dezember 2026</p></div>`;

Object.assign(TUN, {
  phase: d => { const w = W[wi], z = w.z.find(x => PH[x[1]] === d.p); zeigePhase(d.p); if (z) springe(z[0]); },
  fz: d => { const w = W[wi], z = w.z.find(x => x[1] + x[2] === d.z); if (!z) return; springe(z[0]); FV.play().catch(() => {}); },
  fwort: (d, el) => { FV.pause(); zeigeWort(d.w.split(',').map(Number), el); },
  lauf: () => { ST.lauf = !ST.lauf; sichern(); laufKnopf(); },
  mehr: (d, el) => { teil = d.t; location.hash = el.getAttribute('href').slice(1); },
  wAnt: d => {
    const q = WQ.F[WQ.p], ok = q.o[d.j] === q.r; WQ.w = +d.j; if (ok) WQ.ok++; else WQ.falsch.push(q);
    if (q.v != null) { const k = vkey(q.v), s = ST.v[k] || {b: 0, x: 0}; if (ok) s.b = Math.max(1, s.b); else { s.b = 0; s.x = (s.x || 0) + 1; } s.d = Date.now() + PAUSE[s.b] * TAG; ST.v[k] = s; }
    sichern(); zeichne();
  },
  wWeiter: () => { WQ.p++; WQ.w = null; if (WQ.p >= WQ.F.length) { ST.w[wKey(WQ.i)] = 2; if (W[WQ.i].art === 'abschnitt') ST.g[wKey(WQ.i)] = 1; sichern(); } zeichne(); },
  wNochmal: () => { WQ = null; zeichne(); }
});
requestAnimationFrame(takt);
