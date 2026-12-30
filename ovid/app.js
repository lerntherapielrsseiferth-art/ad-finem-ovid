'use strict';
/* Ad finem Ovid: Lesen, Vokabeln, Grammatik, Übungen, Filme */
const APP = document.getElementById('app'), BLATT = document.getElementById('blatt');
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const mische = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const prozent = (a, b) => b ? Math.round(100 * a / b) : 0;
const TAG = 864e5, PAUSE = [0, 1, 3, 7, 14, 30];   // Wiederholung in Tagen je Fach
let M, V, G, U, T, N, IDX = {};

/* ---------- Lernstand (nur auf diesem Gerät) ---------- */
const KEY = 'ovid-ad-finem-1';
let ST = {v: {}, a: {}, f: {}, g: {}, m: {}, de: true, ort: ''};
try { ST = Object.assign(ST, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
const sichern = () => { try { localStorage.setItem(KEY, JSON.stringify(ST)); } catch (e) {} };
const vkey = i => V[i][0] + '|' + V[i][1];
const fach = i => (ST.v[vkey(i)] || {b: 0}).b;

/* ---------- Bereiche ---------- */
const NAV = [['start', 'Filmweg'], ['mythen', 'Texte'], ['vokabeln', 'Vokabeln'], ['grammatik', 'Grammatik'], ['ueben', 'Üben'], ['vertiefung', 'Vertiefung'], ['filme', 'Filme']];
const MIT_PDF = document.documentElement.dataset.pdf === '1';
if (MIT_PDF) NAV.push(['pdf', 'PDFs']);
const FILME = [
  ['daphne'], ['narcissus'], ['pyramus'], ['daedalus'], ['philemon'], ['orpheus'], ['pygmalion'],
  ['erklaerfilm', 'Der Erklärfilm', 'Alle sieben Mythen kurz erzählt'],
  ['buch', 'Der Film zum Buch', 'Mythen, Deutung und Grammatik im Überblick'],
  ['skandierung', 'Skandierung', 'Lateinische Verse lesen und bestimmen'],
  ['metren', 'Die Metren', 'Versmaße benennen, erklären und erkennen']
];
const ZUM_FILM = {skandierung: ['v14', 'Ovid_Skandierung'], metren: ['v15', 'Ovid_Metren']};
const filmTitel = f => f[1] || IDX[f[0]].t;
const zeit = s => (s / 60 | 0) + ':' + String(Math.round(s) % 60).padStart(2, '0');

/* ---------- Seiten ---------- */
const start = null;   // Startseite: siehe weg.js
const mythenListe = () => `<div class="mythen">${M.map(m => {
  const g = m.s.filter((_, i) => ST.g[m.k + '-' + (i + 1)]).length;
  return `<a href="#${m.k}"><img src="bilder/${m.k}.jpg" alt="" loading="lazy"><b>${esc(m.t)}</b><span>Metamorphosen ${m.ref} · ${g} von ${m.s.length} Abschnitten gelesen</span></a>`;
}).join('')}</div>`;
const mythen = () => `<h1>Texte</h1><p class="vorspann">Hier liest du ohne Film. Wähle eine Geschichte. Zu jedem Abschnitt gibt es Text, Übersetzung, Vokabeln, Grammatik, Stilmittel und Versmaß.</p>${gAuf('mythen')}${mythenListe()}`;

const gAuf = (p, l) => { const K = GK.filter(k => k.p === p && (!l || k.l === l)); const n = Math.max(1, Math.round(K.reduce((a, k) => a + k.d, 0) / 60)); return K.length ? `<p class="gauf"><button class="k" data-do="gHoer" data-id="${K[0].id}">${BILD.laut}<span>${l === 'text' ? 'Latein und Deutsch anhören' : 'Anhören mit Untertiteln'}<small>${n} Minute${n > 1 ? 'n' : ''}</small></span></button></p>` : ''; };
function mythos(m) {
  return `<a class="zurueck" href="#mythen">‹ Alle Texte</a><img class="titelbild" src="bilder/${m.k}.jpg" alt=""><h1>${esc(m.t)}</h1><p><small>Ovid, Metamorphosen ${m.ref}</small></p><p class="vorspann">${esc(m.intro)}</p>${gAuf(m.k)}
    <ol class="liste">${m.s.map((s, i) => `<li><a href="#${m.k}-${i + 1}"><b>${esc(s.t)}<small>Verse ${s.a}–${s.b}</small></b>${ST.g[m.k + '-' + (i + 1)] ? '<span class="ok">gelesen ✓</span>' : ''}</a></li>`).join('')}</ol>
    <div class="reihe"><button class="k" data-do="trainiere" data-q="${m.k}">Vokabeln üben</button><a class="k h" href="#film-${m.k}">Film ansehen</a><a class="k h" href="#v${M.indexOf(m) + 3}">Deutung lesen</a></div>`;
}

const absatz = id => { const x = /^([a-z]+)-(\d+)$/.exec(id || ''), m = x && IDX[x[1]], s = m && m.s[x[2] - 1]; return s ? {m, s, i: +x[2]} : null; };
let teil = 'text';
const TEILE = [['text', 'Text'], ['vokabeln', 'Vokabeln'], ['grammatik', 'Grammatik'], ['stil', 'Stilmittel'], ['skansion', 'Skansion']];
function abschnitt({m, s, i}) {
  const id = m.k + '-' + i; ST.ort = id; sichern();
  let h = `<a class="zurueck" href="#${m.k}">‹ ${esc(m.t)}</a><h1>${esc(s.t)}</h1><p><small>${m.book},${s.a}–${s.b} · Abschnitt ${i} von ${m.s.length}</small></p>
    <div class="wahl leiste">${TEILE.map(t => `<button data-do="teil" data-t="${t[0]}" aria-pressed="${t[0] === teil}">${t[1]}</button>`).join('')}</div>${gAuf(id, teil)}`;
  if (teil === 'text') {
    h += `<div class="reihe"><button class="k" id="alles" data-do="hoerAlles">Nur Latein anhören</button><button class="k h" data-do="deutsch" aria-pressed="${ST.de}">${ST.de ? 'Übersetzung verdecken' : 'Übersetzung zeigen'}</button></div>
      <p><small>Tippe auf ein Wort, um die Vokabel zu sehen. Tippe auf eine Verszahl, um den Vers zu hören.</small></p>
      ${s.v.map((v, j) => `<div class="vers" id="vers${j}"><button class="vnr" data-do="hoer" data-j="${j}" aria-label="Vers ${v[0]} anhören">${v[0]}</button><div class="la" lang="la">${v[1].map(t => typeof t === 'string' ? esc(t) : t[1].length ? `<button class="w" data-do="wort" data-w="${t[1].join(',')}">${esc(t[0])}</button>` : esc(t[0])).join('')}</div>${ST.de ? `<div class="de">${esc(v[2])}</div>` : `<div><button class="zeig" data-do="einDe" data-j="${j}">Deutsch zeigen</button></div>`}</div>`).join('')}`;
  } else if (teil === 'vokabeln') {
    h += `<div class="reihe"><button class="k" data-do="trainiere" data-q="${id}">Diese ${new Set(s.vo.map(x => x[1])).size} Vokabeln üben</button></div><div class="vo">${s.vo.map(x => `<p><small>${x[0]}</small><b>${esc(V[x[1]][0])}</b>${x[2] ? ` <em>${esc(x[2])}</em>` : ''}: ${esc(V[x[1]][1])}</p>`).join('')}</div><p><small>Sehr häufige Wörter stehen bei den Grundwörtern im Vokabeltrainer.</small></p>`;
  } else if (teil === 'grammatik') {
    h += '<div style="margin-top:20px">' + s.gr.map(g => `<div class="gr"><p><b>${esc(g[0])}</b> <small>Vers ${g[1]}</small></p><p class="la"><i>${esc(g[2])}</i> – ${esc(g[3])}</p><p>${g[4]}</p></div>`).join('') + '</div>';
  } else if (teil === 'stil') {
    h += '<div style="margin-top:14px">' + s.st.map(x => `<div class="stil"><b>${esc(x[0])}</b><i>${esc(x[1])}</i><span>${esc(x[2])}</span></div>`).join('') + '</div><p style="margin-top:14px"><a href="#stil">Alle Stilmittel kurz erklärt</a></p>';
  } else {
    h += `<div class="sk" style="margin-top:14px">${s.sk.map(skZeile).join('')}</div><p style="margin-top:14px"><a href="#hin">Was bedeuten die Zeichen?</a> · <a href="#skansion">Selbst bestimmen</a> · <a href="#v14">Skandieren vertieft</a></p>`;
  }
  const w = i < m.s.length ? [`${m.k}-${i + 1}`, 'Nächster Abschnitt'] : [m.k, 'Zur Übersicht'];
  return h + `<div class="reihe" style="margin-top:28px"><button class="k h" data-do="gelesen" data-id="${id}">${ST.g[id] ? 'Gelesen ✓' : 'Als gelesen markieren'}</button><a class="k" href="#${w[0]}">${w[1]}</a></div>`;
}
const skZeile = z => `<div class="v"><span class="n">${z[0]}</span><span class="ln">${z[1]}</span><span class="p">${z[2]}</span></div>`;

/* ---------- Vokabeln ---------- */
const quellen = () => [['alle', 'Alle Mythen'], ['film', 'Bisher im Film'], ['grund', 'Grundwörter'], ['merk', 'Gemerkte Wörter'], ['schwer', 'Schwierige Wörter']].concat(M.map(m => [m.k, m.t]));
function woerter(q) {
  if (q === 'film') return [...new Set(W.flatMap((w, i) => wStand(i) ? w.vo || [] : []))];
  if (q === 'grund') return V.map((_, i) => i).filter(i => V[i][2]);
  if (q === 'merk') return V.map((_, i) => i).filter(i => ST.m[vkey(i)]);
  if (q === 'schwer') return V.map((_, i) => i).filter(i => (ST.v[vkey(i)] || {}).x >= 2 && fach(i) < 3);
  const a = absatz(q), S = a ? [a.s] : IDX[q] ? IDX[q].s : M.flatMap(m => m.s);
  return [...new Set(S.flatMap(s => s.vo.map(x => x[1])))];
}
let suchwort = '', vb = 'a';
const glatt = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), anfang = v => (/[a-z]/.exec(glatt(v[0])) || ['a'])[0];
const abc = () => [...new Set(V.map(anfang))].sort(), istVok = p => p === 'vokabeln' || p.startsWith('vok-');
const dauer = s => { const n = Math.max(1, Math.round(s / 60)), h = Math.floor(n / 60), m = n % 60; return (h ? `${h} Stunde${h > 1 ? 'n' : ''}${m ? ' ' : ''}` : '') + (m ? `${m} Minute${m > 1 ? 'n' : ''}` : ''); };
function vokabeln(b) {
  const alle = !b; b = b || 'a'; if (vb !== b) suchwort = ''; vb = b;
  const A = abc(), n = A[A.indexOf(b) + 1], K = GK.filter(k => alle ? istVok(k.p) : k.p === 'vok-' + b);
  return `<h1>${alle ? 'Vokabeln' : `Vokabeln mit ${b.toUpperCase()}`}</h1>${alle ? `<p class="vorspann">${V.length} Wörter aus den sieben Texten, geordnet von A bis Z. Suche ein Wort, übe mit Karten oder lass dir alle vorlesen.</p>` : ''}
    ${K.length ? `<p class="gauf"><button class="k" data-do="gHoer" data-id="${K[0].id}">${BILD.laut}<span>${alle ? 'Alle Vokabeln anhören' : `Alle Wörter mit ${b.toUpperCase()} anhören`}<small>${dauer(K.reduce((a, k) => a + k.d, 0))}, mit Untertiteln</small></span></button></p>` : ''}
    <div class="reihe"><a class="k" href="#trainer">Zum Trainer</a></div>
    <p><label for="suche">Lateinisch oder deutsch suchen</label><br><input type="search" id="suche" autocomplete="off" autocapitalize="off" style="width:min(100%,460px)" value="${esc(suchwort)}"></p>
    <div class="wahl abc" role="group" aria-label="Anfangsbuchstabe">${A.map(x => `<a href="#vok-${x}"${x === b ? ' aria-current="true"' : ''}>${x.toUpperCase()}</a>`).join('')}</div><div id="treffer">${treffer()}</div>${n ? `<div class="reihe" style="margin-top:24px"><a class="k h" href="#vok-${n}">Weiter: Wörter mit ${n.toUpperCase()}</a></div>` : ''}`;
}
function treffer() {
  const q = glatt(suchwort.trim()); let L = V.map((v, i) => [v, i]);
  if (q) { L = L.filter(([v]) => glatt(v[0]).includes(q) || glatt(v[1]).includes(q)); L.sort((a, b) => glatt(b[0][0]).startsWith(q) - glatt(a[0][0]).startsWith(q) || a[0][0].localeCompare(b[0][0], 'de')); }
  else L = L.filter(([v]) => anfang(v) === vb).sort((a, b) => a[0][0].localeCompare(b[0][0], 'de'));
  const n = L.length; if (q) L = L.slice(0, 80);
  return `<p><small>${n === 0 ? 'Kein Wort gefunden. Versuche die Grundform oder nur den Wortanfang.' : q && n > 80 ? `${n} Wörter, die ersten 80 stehen hier.` : `${n} ${n === 1 ? 'Wort' : 'Wörter'}${q ? '' : ` mit ${vb.toUpperCase()}`}`}</small></p><ul class="liste">${L.map(([v, i]) => `<li><a href="#vokabeln" data-do="wort" data-w="${i}"><b><i>${esc(v[0])}</i><small>${esc(v[1])}</small></b>${fach(i) >= 3 ? '<span class="ok">sicher ✓</span>' : ''}</a></li>`).join('')}</ul>`;
}
let TR = {q: 'alle', art: 'karte', ri: 'ld', L: null, p: 0, ok: 0, auf: false};
function trainerStart(q) {
  if (q) TR.q = q;
  const W = woerter(TR.q), jetzt = Date.now(), alt = [], neu = [];
  for (const i of W) { const s = ST.v[vkey(i)]; if (!s) neu.push(i); else if (s.d <= jetzt) alt.push(i); }
  let L = mische(alt).slice(0, 15); L = L.concat(neu.slice(0, 15 - L.length));
  TR.frei = !L.length && W.length > 0; if (TR.frei) L = mische(W).slice(0, 15);
  Object.assign(TR, {L: mische(L), p: 0, ok: 0, auf: false, wahl: null, n: W.length});
}
function trainer() {
  if (!TR.L) trainerStart();
  const Q = quellen(); const a = absatz(TR.q); if (a) Q.unshift([TR.q, `${a.m.t}: ${a.s.t}`]);
  let h = `<a class="zurueck" href="#vokabeln">‹ Vokabeln</a><h1>Vokabeltrainer</h1><div class="reihe">
    <select id="tq" aria-label="Wörter">${Q.map(q => `<option value="${q[0]}"${q[0] === TR.q ? ' selected' : ''}>${esc(q[1])}</option>`).join('')}</select>
    <select id="ta" aria-label="Übungsart"><option value="karte"${TR.art === 'karte' ? ' selected' : ''}>Karten</option><option value="wahl"${TR.art === 'wahl' ? ' selected' : ''}>Auswahl</option></select>
    <select id="tr" aria-label="Richtung"><option value="ld"${TR.ri === 'ld' ? ' selected' : ''}>Latein → Deutsch</option><option value="dl"${TR.ri === 'dl' ? ' selected' : ''}>Deutsch → Latein</option></select></div>`;
  if (!TR.L.length) return h + `<div class="karte"><p>${TR.q === 'merk' ? 'Du hast noch keine Wörter gemerkt. Tippe im Text auf ein Wort und dann auf „Merken“.' : TR.q === 'film' ? 'Sieh dir zuerst eine Station im Filmweg an. Dann findest du ihre Wörter hier.' : 'Hier gibt es noch keine Wörter. Wähle oben eine andere Liste.'}</p></div>`;
  if (TR.p >= TR.L.length) return h + `<div class="karte"><p class="wort">${TR.ok} von ${TR.L.length}</p><p>richtig gewusst. Was du nicht wusstest, kommt bald wieder.</p><div class="reihe"><button class="k" data-do="neueRunde">Nächste Runde</button></div></div>`;
  const i = TR.L[TR.p], ld = TR.ri === 'ld', f = V[i][ld ? 0 : 1], l = V[i][ld ? 1 : 0];
  h += `<div class="karte"><small>Wort ${TR.p + 1} von ${TR.L.length}${TR.frei ? ' · freie Wiederholung' : ''}</small><div class="balken"><i style="width:${prozent(TR.p, TR.L.length)}%"></i></div><p class="wort">${esc(f)}</p>${TR.art === 'wahl' ? qKnopf() : (ld || TR.auf || TR.wahl != null) && wortTon(i) ? `<p><button class="k h" data-do="wortHoeren" data-w="${i}" data-n="${TR.auf || TR.wahl != null ? 0 : 1}">${BILD.laut}<span>Anhören</span></button></p>` : ''}`;
  if (TR.art === 'wahl') {
    if (!TR.opt) { const S = woerter('alle').concat(woerter('grund')), O = [l]; while (O.length < 4) { const x = V[S[Math.random() * S.length | 0]]; const t = x[ld ? 1 : 0]; if (!O.includes(t) && x[ld ? 0 : 1] !== f) O.push(t); } TR.opt = mische(O); }
    h += `<div class="ant">${TR.opt.map((o, j) => `<button data-do="waehle" data-j="${j}"${TR.wahl != null ? ' disabled' : ''} class="${TR.wahl != null ? (o === l ? 'gut' : j === TR.wahl ? 'falsch' : '') : ''}">${esc(o)}</button>`).join('')}</div>${TR.wahl != null ? '<button class="k" data-do="weiter">Weiter</button>' : ''}`;
  } else h += TR.auf ? `<p class="loes">${esc(l)}</p><div class="reihe"><button class="k h" data-do="karte" data-r="0">Nicht gewusst</button><button class="k" data-do="karte" data-r="1">Gewusst</button></div>` : '<button class="k" data-do="umdrehen">Lösung zeigen</button>';
  return h + '</div>';
}
function werte(i, r) {
  const k = vkey(i), s = ST.v[k] || {b: 0, x: 0};
  if (r) { if (!TR.frei) s.b = Math.min(5, s.b + 1); TR.ok++; } else { s.b = 0; s.x = (s.x || 0) + 1; }
  s.d = Date.now() + PAUSE[s.b] * TAG; ST.v[k] = s; sichern();
}
const naechste = () => { TR.p++; TR.auf = false; TR.wahl = null; TR.opt = null; };

/* ---------- Grammatik und Vertiefung ---------- */
const verzeichnis = (L, a) => `<ol class="liste">${L.map(x => `<li><a href="#${x[0]}"><b>${esc(x[1])}${x[2] ? `<small>${x[2]}</small>` : ''}</b></a></li>`).join('')}</ol>${a || ''}`;
const grammatik = () => `<h1>Grammatik</h1><p class="vorspann">Sieben Stufen von einfach bis komplex, erklärt an Ovids Texten.</p>${gAuf('grammatik')}${verzeichnis(G)}<h2>Nachschlagen</h2>${verzeichnis(N)}`;
const vertiefung = () => `<h1>Vertiefung</h1><p class="vorspann">Hintergründe, Versmaß, Deutung, Vergleich und Prüfungstraining.</p>${gAuf('vertiefung')}${verzeichnis(T)}<p><small>Die Antworten sind Vorschläge. Eine andere Deutung ist gut, wenn du sie am lateinischen Text belegen kannst.</small></p>`;
function lesen(L, x, zu, name) {
  const i = L.indexOf(x), n = L[i + 1], g = /^s(\d)$/.exec(x[0]);
  const K = GK.filter(k => k.p === x[0]), knopf = k => ` <button class="hk" data-do="gHoer" data-id="${k.id}" aria-label="${esc(k.t)} anhören">${BILD.laut}</button>`;
  const html = x[3].replace(/<h2[^>]*id="?([\w-]+)"?[^>]*>.*?(?=<\/h2>)/g, (a, id) => { const k = K.find(k => k.z === id); return k ? a + knopf(k) : a; }).replace('<h2>Fragen zum Weiterdenken', a => { const k = K.find(k => k.z === 'f'); return k ? a + knopf(k) : a; });
  const H = [...x[3].matchAll(/<h2[^>]*id="?([\w-]+)"?[^>]*>(.*?)<\/h2>/g)];
  return `<a class="zurueck" href="#${zu}">‹ ${name}</a><h1>${esc(x[1])}</h1>${x[2] ? `<p class="vorspann">${x[2]}</p>` : ''}${K.length ? `<p><button class="k" data-do="gHoer" data-id="${K[0].id}">${BILD.laut}<span>Anhören mit Untertiteln<small>${Math.max(1, Math.round(K.reduce((a, k) => a + k.d, 0) / 60))} Minuten</small></span></button></p>` : ''}${Object.keys(ZUM_FILM).filter(n => ZUM_FILM[n][0] === x[0]).map(n => `<p><a href="#film-${n}">Als Erklärfilm ansehen</a>${MIT_PDF ? ` · <a href="pdf/${ZUM_FILM[n][1]}_Ad_Finem.pdf" target="_blank" rel="noopener">Als PDF öffnen</a>` : ''}</p>`).join('')}${H.length > 2 ? `<div class="wahl">${H.map(h => `<a href="#${h[1]}">${h[2].replace(/<[^>]+>/g, '')}</a>`).join('')}</div>` : ''}<article class="buch">${html}</article>
    <div class="reihe" style="margin-top:28px">${g ? `<a class="k" href="#u${g[1]}">Übungen zu Stufe ${g[1]}</a>` : ''}${n ? `<a class="k h" href="#${n[0]}">Weiter: ${esc(n[1])}</a>` : ''}</div>`;
}

/* ---------- Üben ---------- */
const ueben = () => `<h1>Üben</h1><p class="vorspann">Aufgaben zu jeder Grammatikstufe, dazu vier kurze Trainer.</p>${gAuf('ueben')}
  <div class="reihe"><a class="k" href="#metrik">Skandieren und Metren</a><a class="k" href="#skansion">Versmaß bestimmen</a><a class="k" href="#stilquiz">Stilmittel erkennen</a><a class="k" href="#trainer">Vokabeltrainer</a></div>
  <ol class="liste">${U.map((s, i) => { let n = 0, g = 0; s.u.forEach((u, j) => u.x.forEach((_, k) => { n++; if (ST.a[`${i}-${j}-${k}`] === 1) g++; })); return `<li><a href="#u${i + 1}"><b>${esc(s.t)}<small>${s.u.length} Übungen · ${g} von ${n} Aufgaben gelöst</small></b></a></li>`; }).join('')}</ol>`;
const verweis = t => esc(t).replace(/(\d)\.(\d)/g, '<a href="#s$1-$2">$1.$2</a>');
function uebung(i) {
  const s = U[i];
  return `<a class="zurueck" href="#ueben">‹ Üben</a><h1>${esc(s.t)}</h1>${gAuf(`u${i + 1}`)}<article class="buch">${s.u.map((u, j) => `<section><h2><span>${i + 1}.${String.fromCharCode(65 + j)}</span> ${esc(u.t)}${GK.some(k => k.id === `t-u${i + 1}-${j + 1}`) ? ` <button class="hk" data-do="gHoer" data-id="t-u${i + 1}-${j + 1}" aria-label="${esc(u.t)} anhören">${BILD.laut}</button>` : ''}</h2><p>${esc(u.ins)}<br><small>Zum Nachlesen: Grammatik ${verweis(u.sec)}</small></p>${u.f ? luecken(u.f, `${i}-${j}`) : ''}<div>${u.x.map((x, k) => aufgabe(x, `${i}-${j}-${k}`, k)).join('')}</div></section>`).join('')}</article>
    <div class="reihe">${U[i + 1] ? `<a class="k" href="#u${i + 2}">Weiter: ${esc(U[i + 1].t)}</a>` : '<a class="k" href="#ueben">Zur Übersicht</a>'}</div>`;
}
const luecken = (f, id) => `<div class="scroll"><table data-luecken="${id}"><thead><tr>${f.h.map(x => `<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${f.r.map((r, a) => `<tr>${r.map((c, b) => c[0] === '_' ? `<td><input type="text" id="f${id}-${a}-${b}" data-soll="${esc(c.slice(1, -1))}" aria-label="${esc(r[0])}, ${esc(f.h[b])}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" value="${esc(ST.f[`${id}-${a}-${b}`] || '')}"></td>` : `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div><div class="reihe"><button class="k" data-do="pruefe" data-id="${id}">Prüfen</button><button class="k h" data-do="leere" data-id="${id}">Neu beginnen</button><span id="m${id}" role="status"></span></div>`;
function aufgabe(x, id, k) {
  const s = ST.a[id];
  return `<div class="aufg" id="a${id}"><div class="i" style="margin:0"><span class="nu">${k + 1}</span><div><p class="la">${x[1]}${x[0] ? ` <small>${esc(x[0])}</small>` : ''}</p>${x[2] ? `<p><small>${esc(x[2])}</small></p>` : ''}<div class="lb">${s === 1 ? '<span class="ok" style="color:var(--gut);font-weight:700">Gelöst ✓</span> ' : ''}<button class="zeig" data-do="loesung" data-id="${id}">Lösung zeigen</button></div></div></div></div>`;
}
let SK = null, SQ = null;
const skGut = () => SK.x.z[2].split('').slice(0, 5).every((c, i) => c === SK.w[i]);
function skansion() {
  if (!SK) { const a = M.flatMap(m => m.s.flatMap(s => s.sk.map(z => ({m, s, z})))); const x = a[Math.random() * a.length | 0]; const vs = x.m.s.flatMap(s => s.v).filter(v => v[0] === x.z[0]); SK = {x, t: vs.map(v => v[1].map(t => typeof t === 'string' ? t : t[0]).join('')).join(' '), w: ['D', 'D', 'D', 'D', 'D'], fertig: false}; }
  const p = SK.x.z[2].split('').slice(0, 5), gut = skGut();
  return `<a class="zurueck" href="#ueben">‹ Üben</a><h1>Versmaß bestimmen</h1><p>Lies den Vers laut. Tippe auf einen Fuß, um zwischen Daktylus (— ∪ ∪) und Spondeus (— —) zu wechseln. Der sechste Fuß hat immer zwei Silben.</p>
    <div class="karte" style="max-width:none"><small>${esc(SK.x.m.t)}, ${SK.x.m.book},${SK.x.z[0]}</small><p class="wort" style="font-size:clamp(23px,4vw,31px)">${esc(SK.t)}</p>${qKnopf()}
    <div class="fuesse">${SK.w.map((c, i) => `<button data-do="fuss" data-i="${i}" ${SK.fertig ? 'disabled' : ''} class="${SK.fertig ? (c === p[i] ? 'gut' : 'falsch') : ''}">${c === 'D' ? '— ∪ ∪' : '— —'}<small>${i + 1}. ${c === 'D' ? 'Daktylus' : 'Spondeus'}</small></button>`).join('')}</div>
    ${SK.fertig ? `<div class="meld ${gut ? 'gut' : 'falsch'}" role="status">${gut ? 'Richtig!' : 'Noch nicht ganz. So ist der Vers gebaut:'}</div><div class="sk">${skZeile(SK.x.z)}</div><div class="reihe"><button class="k" data-do="skNeu">Nächster Vers</button></div>` : '<button class="k" data-do="skPruef">Prüfen</button>'}</div><p><a href="#hin">So liest du die Zeichen</a> · <a href="#v14">Skandieren vertieft</a> · <a href="#metrik">Übungen in sieben Stufen</a></p>`;
}
let MT, MQ = {};   // Metrik: Fragen nach Stufen, MQ[Stufe] = {i: Frage, w: gewählte Antwort}
const mtGut = (n, i) => ST.a[`m-${n}-${i}`] === 1, mtZahl = n => MT[n].q.filter((_, i) => mtGut(n, i)).length;
const metrik = () => `<a class="zurueck" href="#ueben">‹ Üben</a><h1>Skandieren und Metren</h1><p class="vorspann">Sieben Stufen, von der einzelnen Silbe bis zur Deutung.</p>${gAuf('metrik')}
  <ol class="liste">${MT.map((s, n) => `<li><a href="#metrik-${n + 1}"><b>${esc(s.t)}<small>${mtZahl(n)} von ${s.q.length} Fragen gelöst</small></b></a></li>`).join('')}</ol>
  <p>Zum Nachlesen: <a href="#v14">Skandieren vertieft</a> · <a href="#v15">Die Metren</a></p>`;
function metrikStufe(n) {
  const s = MT[n], q = MQ[n] || (MQ[n] = {i: Math.max(0, s.q.findIndex((_, i) => !mtGut(n, i))), w: null}), kopf = `<a class="zurueck" href="#metrik">‹ Skandieren und Metren</a><h1>${esc(s.t)}</h1>`;
  if (q.i >= s.q.length) return `${kopf}<div class="karte"><p class="wort">${mtZahl(n)} von ${s.q.length} gelöst</p><div class="reihe"><button class="k h" data-do="mtVon" data-n="${n}">Noch einmal</button>${MT[n + 1] ? `<a class="k" href="#metrik-${n + 2}">Weiter: ${esc(MT[n + 1].t)}</a>` : '<a class="k" href="#skansion">Weiter: Versmaß bestimmen</a>'}</div></div>`;
  const x = s.q[q.i], f = q.w != null, sk = (x.w || '').startsWith('<div');
  return `${kopf}<p>${esc(s.i)}</p><div class="karte" style="max-width:none"><small>Frage ${q.i + 1} von ${s.q.length}</small>${x.w ? sk ? `<div class="heft reiz">${x.w}</div>` : `<p class="wort reiz">${x.w}</p>` : ''}<p class="mtf">${esc(x.f)}</p>${qKnopf()}
    <div class="ant">${x.o.map((o, j) => `<button data-do="mtWahl" data-n="${n}" data-j="${j}" ${f ? 'disabled' : ''} class="${f ? (j === x.r ? 'gut' : j === q.w ? 'falsch' : '') : ''}">${o}</button>`).join('')}</div>
    ${f ? `<div class="meld ${q.w === x.r ? 'gut' : 'falsch'}" role="status">${q.w === x.r ? 'Richtig!' : `Leider nicht. Richtig ist: ${x.o[x.r]}`}</div><p id="mtwarum">${x.e}</p>${x.z ? `<div class="heft loes2">${x.z}</div>` : ''}<div class="reihe"><button class="k" data-do="mtNeu" data-n="${n}">${q.i + 1 < s.q.length ? 'Nächste Frage' : 'Ergebnis'}</button></div>` : ''}</div>
    <p>Zum Nachlesen: <a href="#v14">Skandieren vertieft</a> · <a href="#v15">Die Metren</a></p>`;
}
function stilquiz() {
  if (!SQ) {
    const a = M.flatMap(m => m.s.flatMap(s => s.st.map(x => ({m, s, x})))).filter(o => /^[A-ZÄÖÜ][a-zäöü]+$/.test(o.x[0]));
    const o = a[Math.random() * a.length | 0], tabu = o.s.st.map(x => x[0]).join(' ');
    const namen = [...new Set(a.map(z => z.x[0]))].filter(n => !tabu.includes(n));
    SQ = {o, opt: mische([o.x[0], ...mische(namen).slice(0, 3)]), w: null};
  }
  const o = SQ.o, r = o.x[0], e = N.find(x => x[0] === 'stil')[3], d = new RegExp(`<td>${r}</td><td>(.*?)</td>`).exec(e);
  return `<a class="zurueck" href="#ueben">‹ Üben</a><h1>Stilmittel erkennen</h1><div class="karte"><small>${esc(o.m.t)}: ${esc(o.s.t)}</small><p class="wort">${esc(o.x[1])}</p>${qKnopf()}<p>Welches Stilmittel passt am besten?</p>
    <div class="ant">${SQ.opt.map((n, j) => `<button data-do="stilWahl" data-j="${j}" ${SQ.w != null ? 'disabled' : ''} class="${SQ.w != null ? (n === r ? 'gut' : j === SQ.w ? 'falsch' : '') : ''}">${esc(n)}</button>`).join('')}</div>
    ${SQ.w != null ? `<div class="meld gut" role="status">${esc(r)}${d ? ': ' + d[1] : ''}</div><p id="stilwarum">${esc(o.x[2])}</p><div class="reihe"><button class="k" data-do="stilNeu">Nächste Stelle</button></div>` : ''}</div><p><a href="#stil">Alle Stilmittel kurz erklärt</a></p>`;
}

/* ---------- Filme und PDFs ---------- */
const filme = () => `<h1>Filme</h1><p class="vorspann">Gesprochen von Thorsten, mit Untertiteln.</p>${gAuf('filme')}<div class="mythen">${FILME.map(f => `<a href="#film-${f[0]}"><img src="bilder/${f[0]}.jpg" alt="" loading="lazy"><b>${esc(filmTitel(f))}</b><span>${f[2] || 'Geschichte, Text, Vokabeln und Grammatik'} · ${Math.round(KAPITEL[f[0]].d / 60)} Minuten</span></a>`).join('')}</div><p style="margin-top:20px"><small>Die Filme brauchen eine Internetverbindung.</small></p>`;
let KAPITEL = {};
const film = f => `<a class="zurueck" href="#filme">‹ Filme</a><h1>${esc(filmTitel(f))}</h1>${KAPITEL[f[0]].folgt ? '<p class="meld" style="background:var(--feld)">Dieser Film wird gerade noch hinzugefügt.</p>' : `<video id="film" controls playsinline preload="metadata" poster="bilder/${f[0]}.jpg" src="${window.FILMWEG || 'filme/'}${f[0]}.mp4"></video><p id="fmeld" role="status"></p>`}
  ${KAPITEL[f[0]].k.length && !KAPITEL[f[0]].folgt ? `<h2>Kapitel</h2><ol class="kap">${KAPITEL[f[0]].k.map(k => `<li><button data-do="spring" data-s="${k[0]}"><span>${zeit(k[0])}</span>${esc(k[1])}</button></li>`).join('')}</ol>` : ''}
  ${IDX[f[0]] ? `<div class="reihe"><a class="k h" href="#${f[0]}">Text dazu lesen</a></div>` : ''}${ZUM_FILM[f[0]] ? `<div class="reihe"><a class="k h" href="#${ZUM_FILM[f[0]][0]}">Text dazu lesen</a><a class="k h" href="#metrik">Üben</a>${MIT_PDF ? `<a class="k h" href="pdf/${ZUM_FILM[f[0]][1]}_Ad_Finem.pdf" target="_blank" rel="noopener">PDF öffnen</a>` : ''}</div>` : ''}`;
function filmBereit() {
  const v = document.getElementById('film'), m = document.getElementById('fmeld'); if (!v) return; let versuch = 0;
  const ganz = async () => {   // Server ohne Teilabruf: Film einmal ganz laden, dann klappt auch das Springen
    if (versuch++) return; const src = v.getAttribute('src');
    try {
      const r = await fetch(src); if (!r.ok) throw 0; const rd = r.body.getReader(), T_ = []; let n = 0;
      for (;;) { const x = await rd.read(); if (x.done) break; T_.push(x.value); n += x.value.length; m.textContent = `Der Film wird geladen: ${Math.round(n / 1e6)} MB`; }
      if (!v.isConnected) return; const t = v.currentTime; url = URL.createObjectURL(new Blob(T_, {type: 'video/mp4'})); v.src = url; v.currentTime = t; m.textContent = '';
    } catch (e) { m.textContent = 'Der Film lässt sich gerade nicht laden. Prüfe die Internetverbindung und öffne die Seite noch einmal.'; }
  };
  v.addEventListener('loadedmetadata', () => { if (!v.src.startsWith('blob:') && (!v.seekable.length || v.seekable.end(0) < v.duration - 2)) ganz(); });
  v.addEventListener('error', () => { if (!v.src.startsWith('blob:')) ganz(); });
}
let url = '';
const PDFS = [['Ovid_Liebe_Flucht_und_Verwandlung', 'Das ganze Buch', '225 Seiten'], ['Ovid_Metamorphosen_7_Mythen', 'Alle sieben Mythen in einem Heft', '126 Seiten'], ['1_Apollo_und_Daphne', 'Apollo und Daphne'], ['2_Narcissus_und_Echo', 'Narcissus und Echo'], ['3_Pyramus_und_Thisbe', 'Pyramus und Thisbe'], ['4_Daedalus_und_Icarus', 'Daedalus und Icarus'], ['5_Philemon_und_Baucis', 'Philemon und Baucis'], ['6_Orpheus_und_Eurydike', 'Orpheus und Eurydike'], ['7_Pygmalion', 'Pygmalion'], ['Ovid_Grammatik', 'Ovid-Grammatik'], ['Ovid_Uebungen_mit_Loesungen', 'Übungen mit Lösungen'], ['Ovid_Skandierung', 'Skandierung', '21 Seiten'], ['Ovid_Metren', 'Die Metren', '14 Seiten']];
const pdf = () => `<h1>PDFs</h1><p class="vorspann">Zum Drucken und Lesen auf Papier.</p>${gAuf('pdf')}<ul class="liste">${PDFS.map(p => `<li><a href="pdf/${p[0]}_Ad_Finem.pdf" target="_blank" rel="noopener"><b>${p[1]}${p[2] ? `<small>${p[2]}</small>` : ''}</b></a></li>`).join('')}</ul>`;

/* ---------- Ton ---------- */
const TON = new Audio(); let tonId = '', bis = null, spielt = -1, tonUrl = '';
async function tonLaden(id) {
  if (tonId === id) return; const r = await fetch(`ton/${id}.mp3`); if (!r.ok) throw 0; const b = await r.blob();
  if (tonUrl) URL.revokeObjectURL(tonUrl); tonUrl = URL.createObjectURL(new Blob([b], {type: 'audio/mpeg'})); TON.src = tonUrl; tonId = id;
  await new Promise((ja, nein) => { TON.onloadedmetadata = ja; TON.onerror = nein; TON.load(); });
}
const tonAus = () => { TON.pause(); markiere(-1); const b = document.getElementById('alles'); if (b) b.textContent = 'Nur Latein anhören'; };
function markiere(j) { if (j === spielt) return; spielt = j; document.querySelectorAll('.vers.an').forEach(e => e.classList.remove('an')); const e = document.getElementById('vers' + j); if (e) e.classList.add('an'); }
async function hoere(j, alles) {
  wLauf++; if (!GT.paused) GT.pause();
  const a = absatz(location.hash.slice(1)); if (!a) return; const id = a.m.k + '-' + a.i;
  try { await tonLaden(id); const c = a.s.cue; TON.currentTime = c[j][0] + .001; bis = alles ? c[c.length - 1][1] : c[j][1]; TON.cue = c; await TON.play(); if (alles) document.getElementById('alles').textContent = 'Anhalten'; markiere(j); }
  catch (e) { const b = document.getElementById('alles'); if (b) b.textContent = 'Ton nicht verfügbar, noch einmal versuchen'; }
}
function tonTakt() { if (!TON.paused) { const t = TON.currentTime; if (bis != null && t >= bis - .03) tonAus(); else if (FO && FO.lauf === wLauf) folgeTakt(t); else if (TON.cue) markiere(TON.cue.findIndex(c => t < c[1])); } requestAnimationFrame(tonTakt); }
TON.addEventListener('ended', tonAus);

/* ---------- Grammatik hören ---------- */
let GK = [];
const svg = d => `<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path fill="currentColor" d="${d}"/></svg>`;
const BILD = {laut: svg('M3 9v6h4l5 4V5L7 9zm11.5-.9v7.8a4.3 4.3 0 0 0 0-7.8zM14.5 4v2.2a6 6 0 0 1 0 11.6V20a8.2 8.2 0 0 0 0-16z'), los: svg('M7 4v16l13-8z'), halt: svg('M6 4h4v16H6zM14 4h4v16h-4z'), vor: svg('M5 4v16l10-8zM16 4h3v16h-3z'), rueck: svg('M19 4v16L9 12zM5 4h3v16H5z'), zu: svg('M6.4 5 5 6.4 10.6 12 5 17.6 6.4 19 12 13.4 17.6 19 19 17.6 13.4 12 19 6.4 17.6 5 12 10.6z')};
const GT = new Audio(), GB = document.createElement('div'), STILL = 'data:audio/wav;base64,UklGRjQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YRAAAACAgICAgICAgICAgICAgICA';
let gi = -1, gj = -1, gUrl = '', gLauf = 0, gFrei = false, gNach = null, gRoll = 0;
GB.id = 'gton'; GB.hidden = true; GB.setAttribute('role', 'region'); GB.setAttribute('aria-label', 'Vorlesen mit Untertiteln');
GB.innerHTML = `<div><small id="gtitel"></small><p id="gtext"></p><i class="gbalken"><i></i></i><div class="gk"><button data-do="gTempo" id="gtempo" aria-label="Sprechtempo"></button><button data-do="gVor" data-r="-1" aria-label="Abschnitt zurück">${BILD.rueck}</button><button data-do="gPause" id="gpause" aria-label="Anhalten">${BILD.halt}</button><button data-do="gVor" data-r="1" aria-label="Nächster Abschnitt">${BILD.vor}</button><button data-do="gZu" aria-label="Schließen">${BILD.zu}</button></div></div>`;
document.body.append(GB);
const gEl = id => GB.querySelector('#' + id), UEBER = ['start', 'mythen', 'vokabeln', 'grammatik', 'ueben', 'vertiefung', 'filme', 'pdf', 'metrik'], gArt = k => k.p.startsWith('vok-') ? 'w' : UEBER.includes(k.p) ? 'o' : k.l ? 'm' : /^[uv]\d/.test(k.p) ? k.p[0] : IDX[k.p] ? 'm' : 'g', TEILWAHL = {text: '.vers>div', vokabeln: '.vo>p', grammatik: '.gr>p', stil: '.stil', skansion: '.sk>.v'},
  gWahl = () => { const k = GK[gi]; return !k ? '.buch :is(h2,p,tr,li)' : k.l ? TEILWAHL[k.l] : {o: ':is(.held>p,.weit+p,.weg li>a,.weg summary,.mythen>a,.reihe>a.k,.liste a,h2,p>small)', m: '.liste a', w: '.liste a', u: '.buch :is(h2,section>p,tr,.aufg)', v: '.buch :is(h2,p,tr,li,.sk)'}[gArt(k)] || '.buch :is(h2,p,tr,li)'; }, gTeile = () => APP.querySelectorAll(gWahl());
const gTempoZeigen = () => { GT.defaultPlaybackRate = GT.playbackRate = ST.tempo || 1; gEl('gtempo').textContent = String(ST.tempo || 1).replace('.', ',') + '×'; };
function gMarke(j) {
  if (j === gj) return; gj = j; APP.querySelectorAll('.gan,.y.an').forEach(e => e.classList.remove('gan', 'an')); if (j < 0) return;
  const c = GK[gi].c[j], e = c[2] === -2 ? APP.querySelector('h1') : c[2] === -1 ? APP.querySelector('.vorspann') : gTeile()[c[2]];
  gEl('gtext').textContent = c[3]; if (!e) return; const d = e.closest('details'); if (d) d.open = true; if (c[3].startsWith('Lösung:')) { const b = e.querySelector('.zeig'); if (b) TUN.loesung(b.dataset, b); } e.classList.add('gan'); if (/^\d/.test(c[3]) && e.closest('.sk')) e.closest('.sk').scrollLeft = 0;
  const r = e.getBoundingClientRect(), o = document.querySelector('header').offsetHeight + 8, u = innerHeight - GB.offsetHeight - 8;
  if ((r.top < o || r.bottom > u) && Date.now() - gRoll > 4000) scrollTo({top: scrollY + r.top - Math.max(o, o + (u - o - r.height) / 3), behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth'});
}
async function gStart(i, ab = 0) {
  const k = GK[i], lauf = ++gLauf; if (!k) return; wLauf++; tonAus(); blattZu();
  if (!gFrei) { gFrei = true; GT.src = STILL; GT.play().catch(() => {}); } else GT.pause();
  if ((location.hash.slice(1) || 'start').replace(/^([sv]\d+)-\d+$/, '$1') !== k.p) { gNach = [i, ab]; if (k.l) teil = k.l; location.hash = k.p; return; }
  if (istVok(k.p) && suchwort) { suchwort = ''; zeichne(); }
  if (k.l && teil !== k.l) { teil = k.l; zeichne(); scrollTo(0, 0); }
  gi = i; gMarke(-1); GB.hidden = false; document.body.classList.add('gtan'); gEl('gtitel').textContent = k.t; gEl('gtext').textContent = 'Der Ton wird geladen …'; gTempoZeigen();
  try {
    const r = await fetch(`ton/${k.id}.mp3`); if (!r.ok) throw 0; const b = await r.blob(); if (lauf !== gLauf) return;
    if (gUrl) URL.revokeObjectURL(gUrl); gUrl = URL.createObjectURL(new Blob([b], {type: 'audio/mpeg'}));
    await new Promise((ja, nein) => { GT.onloadedmetadata = ja; GT.onerror = nein; GT.src = gUrl; GT.load(); }); if (lauf !== gLauf) return;
    gTempoZeigen(); GT.currentTime = ab; await GT.play();
    if ('mediaSession' in navigator && window.MediaMetadata) navigator.mediaSession.metadata = new MediaMetadata({title: k.t, artist: 'Ad finem Ovid', artwork: [{src: 'icon-512.png', sizes: '512x512', type: 'image/png'}]});
  } catch (e) { if (lauf === gLauf) gEl('gtext').textContent = GT.paused && GT.readyState > 0 ? 'Tippe auf Abspielen.' : 'Ton nicht verfügbar. Prüfe die Internetverbindung.'; }
}
function silbe(e, t, a, b) {   // hebt beim Rhythmus die Silbe hervor, die gerade klingt
  const Y = e ? [...e.querySelectorAll('.y')].filter(y => y.firstElementChild.textContent.trim()) : [], g = Y.map(y => y.firstElementChild.textContent === '∪' ? 1 : 2), n = g.reduce((x, y) => x + y, 0);
  let x = t >= a && t < b ? (t - a) / (b - a) * n : -1, j = -1; if (x >= 0) for (j = 0; j < g.length - 1 && x >= g[j]; j++) x -= g[j];
  Y.forEach((y, i) => { if (y.classList.contains('an') !== (i === j)) { y.classList.toggle('an', i === j); const k = e.closest('.sk'); if (i === j && k.scrollWidth > k.clientWidth) k.scrollLeft += y.getBoundingClientRect().left - k.getBoundingClientRect().left - k.clientWidth / 2; } });
}
function gAus() { gLauf++; GT.pause(); gMarke(-1); gi = -1; GB.hidden = true; document.body.classList.remove('gtan'); }
function gTakt() { if (gi >= 0 && !GT.paused && GT.src === gUrl) { const t = GT.currentTime, c = GK[gi].c; let j = c.findIndex(x => t < x[1]); gMarke(j < 0 ? c.length - 1 : j); { const x = c[gj]; if (x && x[4]) silbe(gTeile()[x[2]], t, x[0], x[4] - .05); else APP.querySelectorAll('.y.an').forEach(y => y.classList.remove('an')); } GB.querySelector('.gbalken i').style.width = 100 * t / GK[gi].d + '%'; } requestAnimationFrame(gTakt); }
const gKnopf = () => { const an = !GT.paused; gEl('gpause').innerHTML = an ? BILD.halt : BILD.los; gEl('gpause').setAttribute('aria-label', an ? 'Anhalten' : 'Abspielen'); };
GT.addEventListener('play', gKnopf); GT.addEventListener('pause', gKnopf);
GT.addEventListener('ended', () => { if (gi < 0 || GT.src !== gUrl) return; const n = GK[gi + 1]; if (n && (n.p === GK[gi].p && n.l === GK[gi].l || gArt(n) === 'w')) gStart(gi + 1); else { gMarke(-1); gEl('gtext').textContent = n && n.p !== '-' && gArt(n) === gArt(GK[gi]) ? `Ende. Weiter geht es mit: ${n.t}` : 'Ende.'; } });
for (const n of ['wheel', 'touchmove']) addEventListener(n, () => { gRoll = Date.now(); }, {passive: true});

/* ---------- Einzelne Wörter hören ---------- */
let WO = null;
function wortTon(i) {   // Stelle des Wortes in den Vokabelaufnahmen
  if (!WO) { WO = {}; for (const k of GK) if (k.l === 'vokabeln' || k.p === '-') { const a = k.p === '-' ? null : absatz(k.p).s.vo; for (const c of k.c) if (c[2] >= 0) { const w = a ? a[c[2]][1] : c[2]; if (!WO[w]) WO[w] = [k.id, c[0], c[4], c[1]]; else if (WO[w][0] === k.id && Math.abs(WO[w][3] - c[0]) < .02) WO[w][3] = c[1]; } } }
  return WO[i];
}
// Quizfragen: spielt Stellen aus mehreren Aufnahmen nacheinander. Stelle: [Datei, Anfang, Ende, Untertitel[], Element, Ende des Rhythmus]
let FO = null, QL = -1;
const kId = id => GK.find(k => k.id === id);
const stelle = (id, w, el) => { const k = kId(id), c = k ? k.c.filter(c => c[2] === w) : []; return c.length ? [[id, c[0][0], c[c.length - 1][1], c, el]] : []; };
async function folge(L) {
  if (!GT.paused) GT.pause(); tonAus(); const lauf = QL = ++wLauf; if (!tonId) { TON.src = STILL; TON.play().catch(() => {}); }
  const zeig = t => { const q = document.getElementById('qtext'); if (q && q.textContent !== t) q.textContent = t; }; zeig('Der Ton wird geladen …');
  const knopf = t => { const b = APP.querySelector('[data-do=quizHoeren] span'); if (b) b.textContent = t; }; knopf('Anhalten');
  try {
    for (const x of L) {
      await tonLaden(x[0]); if (lauf !== wLauf) return; APP.querySelectorAll('.gan,.y.an').forEach(e => e.classList.remove('gan', 'an'));
      const el = x[4] && APP.querySelector(x[4]); if (el) { el.classList.add('gan'); const r = el.getBoundingClientRect(); if (r.bottom > innerHeight || r.top < 80) el.scrollIntoView({block: 'center', behavior: 'smooth'}); }
      TON.cue = null; TON.currentTime = x[1] + .001; bis = x[2]; await TON.play(); FO = {c: x[3], el, zeig, lauf};
      await new Promise(r => TON.addEventListener('pause', r, {once: true})); if (lauf !== wLauf) return; FO = null;
    }
    zeig('');
  } catch (e) { if (lauf === wLauf) zeig('Ton nicht verfügbar. Prüfe die Internetverbindung.'); }
  if (lauf === wLauf) folgeAus();
}
function folgeAus() { wLauf++; FO = null; tonAus(); APP.querySelectorAll('.karte .gan,.karte .y.an').forEach(e => e.classList.remove('gan', 'an')); const b = APP.querySelector('[data-do=quizHoeren] span'); if (b) b.textContent = 'Anhören'; }
function folgeTakt(t) { const c = FO.c.find(c => t < c[1]) || FO.c[FO.c.length - 1]; FO.zeig(c[3]); if (FO.el && c[4] && FO.el.closest('.sk')) silbe(FO.el, t, c[0], c[4] - .05); else if (FO.el) FO.el.querySelectorAll('.y.an').forEach(y => y.classList.remove('an')); }
const qKnopf = () => `<p><button class="k h" data-do="quizHoeren">${BILD.laut}<span>${QL === wLauf ? 'Anhalten' : 'Anhören'}</span></button></p><p id="qtext" role="status"></p>`;
function quizStellen() {   // was auf der Quizseite gerade zu hören ist
  const h = location.hash;
  if (h === '#skansion' && SK) {
    const {m, z, s} = SK.x, id = `t-${m.k}-${m.s.indexOf(s) + 1}-skansion`, v = stelle(id, s.sk.indexOf(z)); if (!v.length) return [];
    if (!SK.fertig) { const c = v[0][3]; let n = c.findIndex(x => x[4]); return [...stelle('t-quiz', 'v'), [id, c[0][0], c[n - 1][1], c.slice(0, n), '.karte .wort']]; }
    v[0][4] = '.karte .sk .v'; return [...stelle('t-quiz', skGut() ? 'r' : 'x', '.karte .meld'), ...v];
  }
  const mt = /^#metrik-(\d)$/.exec(h), mq = mt && MQ[mt[1] - 1], x = mq && MT[mt[1] - 1].q[mq.i];
  if (x) {
    const id = 't-metrik-' + mt[1], S = (w, el) => stelle(id, w, el), i = mq.i;
    if (mq.w == null) return [...S('w' + i, x.w && x.w.startsWith('<div') ? '.reiz .v' : '.reiz'), ...S('f:' + x.f, '.mtf'), ...x.o.flatMap((o, j) => S('o:' + o, `.ant [data-j="${j}"]`))];
    return [...stelle('t-quiz', mq.w === x.r ? 'r' : 'y', '.karte .meld'), ...(mq.w === x.r ? [] : S('o:' + x.o[x.r], '.karte .meld')), ...S('e' + i, '#mtwarum'), ...(x.z ? S('z' + i, '.loes2 .v') : [])];
  }
  if (h === '#stilquiz' && SQ) {
    const {m, s, x} = SQ.o, w = `${M.indexOf(m)}.${m.s.indexOf(s)}.${s.st.indexOf(x)}`;
    if (SQ.w == null) return [...stelle('t-quiz', 'q:' + w, '.karte .wort'), ...stelle('t-quiz', 's'), ...SQ.opt.flatMap((n, j) => stelle('t-quiz', 'n:' + n, `.ant [data-j="${j}"]`))];
    return [...stelle('t-quiz', SQ.opt[SQ.w] === x[0] ? 'r' : 'y'), ...stelle('t-quiz', 'n:' + x[0], '.karte .meld'), ...stelle('t-quiz', 'd:' + x[0], '.karte .meld'), ...stelle('t-quiz-antwort', 'e:' + w, '#stilwarum')];
  }
  if (h === '#trainer' && TR.opt && TR.L && TR.p < TR.L.length) {
    const ld = TR.ri === 'ld', S = (i, lat, el) => { const w = wortTon(i); return w ? [[w[0], lat ? w[1] : w[2], lat ? w[2] : w[3], [[0, 1e9, 0, V[i][lat ? 0 : 1]]], el]] : []; }, i = TR.L[TR.p];
    if (TR.wahl != null) return [...S(i, true, '.karte .wort'), ...S(i, false)];
    return [...S(i, ld, '.karte .wort'), ...TR.opt.flatMap((o, j) => { const n = V.findIndex(v => v[ld ? 1 : 0] === o); return n < 0 ? [] : S(n, !ld, `.ant [data-j="${j}"]`); })];
  }
  return [];
}
const quizNeu = () => { const an = QH; folgeAus(); zeichne(); if (an) folge(quizStellen()); };   // wer zuhört, hört auch die Auflösung
let QH = false;
async function wortHoeren(L, nurLatein) {
  if (!GT.paused) GT.pause(); const lauf = ++wLauf; if (!tonId) { TON.src = STILL; TON.play().catch(() => {}); }
  for (const i of L) {
    const w = wortTon(i); if (!w) continue;
    try { await tonLaden(w[0]); if (lauf !== wLauf) return; TON.cue = null; TON.currentTime = w[1] + .001; bis = nurLatein ? w[2] : w[3]; await TON.play(); await new Promise(r => TON.addEventListener('pause', r, {once: true})); if (lauf !== wLauf) return; } catch (e) { return; }
  }
}
let wLauf = 0;

/* ---------- Vokabelblatt ---------- */
function zeigeWort(ids, el) {
  document.querySelectorAll('.w.an').forEach(e => e.classList.remove('an')); if (el && el.classList.contains('w')) el.classList.add('an');
  BLATT.innerHTML = `<div>${ids.map(i => `<p><b>${esc(V[i][0])}</b><br>${esc(V[i][1])}</p>`).join('')}<div class="reihe" style="margin:8px 0 0">${ids.some(wortTon) ? `<button class="k" data-do="wortHoeren" data-w="${ids.join(',')}">Anhören</button>` : ''}<button class="k" data-do="merken" data-w="${ids.join(',')}">${ids.every(i => ST.m[vkey(i)]) ? 'Gemerkt ✓' : 'Merken'}</button><button class="k" data-do="blattZu">Schließen</button></div></div>`;
  BLATT.hidden = false;
}
const blattZu = () => { BLATT.hidden = true; document.querySelectorAll('.w.an').forEach(e => e.classList.remove('an')); };

/* ---------- Eingaben ---------- */
const norm = s => glatt(s).replace(/[^a-z ]/g, '').replace(/\s+/g, ' ').trim();
const TUN = {
  teil: d => { teil = d.t; tonAus(); gAus(); zeichne(); }, deutsch: () => { ST.de = !ST.de; sichern(); zeichne(); },
  einDe: (d, el) => { const a = absatz(location.hash.slice(1)); el.parentNode.className = 'de'; el.parentNode.textContent = a.s.v[d.j][2]; },
  hoer: d => { if (!TON.paused && spielt === +d.j) tonAus(); else hoere(+d.j, false); }, hoerAlles: () => { if (!TON.paused) tonAus(); else hoere(0, true); },
  gHoer: d => gStart(GK.findIndex(k => k.id === d.id)), gZu: () => gAus(),
  gPause: () => { if (!GT.paused) GT.pause(); else if (GT.src !== gUrl || GT.ended) gStart(gi); else GT.play().catch(() => {}); },
  gVor: d => { if (+d.r < 0 && GT.src === gUrl && GT.currentTime > 4) { GT.currentTime = 0; if (GT.paused) GT.play().catch(() => {}); } else if (GK[gi + +d.r] && !'-?'.includes(GK[gi + +d.r].p)) gStart(gi + +d.r); },
  gTempo: () => { const T = [1, 1.2, .8]; ST.tempo = T[(T.indexOf(ST.tempo || 1) + 1) % 3]; sichern(); gTempoZeigen(); },
  wort: (d, el) => zeigeWort(d.w.split(',').map(Number), el), blattZu,
  merken: (d, el) => { const L = d.w.split(',').map(Number), an = L.every(i => ST.m[vkey(i)]); L.forEach(i => { if (an) delete ST.m[vkey(i)]; else ST.m[vkey(i)] = 1; }); sichern(); el.textContent = an ? 'Merken' : 'Gemerkt ✓'; },
  wortHoeren: d => { wortHoeren(d.w.split(',').map(Number), d.n === '1'); },
  gelesen: d => { if (ST.g[d.id]) delete ST.g[d.id]; else ST.g[d.id] = 1; sichern(); zeichne(); },
  trainiere: d => { trainerStart(d.q); TR.opt = null; location.hash = 'trainer'; }, neueRunde: () => { trainerStart(); TR.opt = null; zeichne(); },
  umdrehen: () => { TR.auf = true; zeichne(); }, karte: d => { werte(TR.L[TR.p], d.r === '1'); naechste(); zeichne(); },
  waehle: d => { TR.wahl = +d.j; werte(TR.L[TR.p], TR.opt[d.j] === V[TR.L[TR.p]][TR.ri === 'ld' ? 1 : 0]); quizNeu(); }, weiter: () => { naechste(); quizNeu(); },
  pruefe: d => { const F = [...document.querySelectorAll(`[data-luecken="${d.id}"] input`)]; let n = 0; F.forEach(f => { const td = f.parentNode, ok = f.dataset.soll.split('/').some(s => norm(s) === norm(f.value)) || norm(f.dataset.soll) === norm(f.value); const alt = td.querySelector('.soll'); if (alt) alt.remove(); td.className = ok ? 'gut' : 'falsch'; if (ok) n++; if (!ok || norm(f.dataset.soll) !== glatt(f.dataset.soll) || f.dataset.soll !== f.value) td.insertAdjacentHTML('beforeend', `<span class="soll">${esc(f.dataset.soll)}</span>`); }); document.getElementById('m' + d.id).textContent = `${n} von ${F.length} richtig`; },
  leere: d => { for (const k of Object.keys(ST.f)) if (k.startsWith(d.id + '-')) delete ST.f[k]; sichern(); document.querySelectorAll(`[data-luecken="${d.id}"] input`).forEach(f => { f.value = ''; f.parentNode.className = ''; const s = f.parentNode.querySelector('.soll'); if (s) s.remove(); }); document.getElementById('m' + d.id).textContent = ''; },
  loesung: (d, el) => { const [i, j, k] = d.id.split('-'); el.parentNode.innerHTML = `<div class="lsg">${U[i].u[j].x[k][3]}</div><div class="reihe" style="margin:8px 0"><button class="k h" data-do="bewerte" data-id="${d.id}" data-r="0">Noch üben</button><button class="k" data-do="bewerte" data-id="${d.id}" data-r="1">Gelöst</button></div>`; },
  bewerte: d => { ST.a[d.id] = +d.r; sichern(); const [i, j, k] = d.id.split('-').map(Number); document.getElementById('a' + d.id).outerHTML = aufgabe(U[i].u[j].x[k], d.id, k); },
  fuss: d => { SK.w[d.i] = SK.w[d.i] === 'D' ? 'S' : 'D'; zeichne(); }, skPruef: () => { SK.fertig = true; quizNeu(); }, skNeu: () => { SK = null; quizNeu(); },
  quizHoeren: () => { if (QL === wLauf) { QH = false; folgeAus(); const q = document.getElementById('qtext'); if (q) q.textContent = ''; } else { QH = true; folge(quizStellen()); } },
  stilWahl: d => { SQ.w = +d.j; quizNeu(); }, stilNeu: () => { SQ = null; quizNeu(); },
  mtWahl: d => { const n = +d.n, q = MQ[n]; q.w = +d.j; if (q.w === MT[n].q[q.i].r) { ST.a[`m-${n}-${q.i}`] = 1; sichern(); } quizNeu(); }, mtNeu: d => { const q = MQ[+d.n]; q.i++; q.w = null; quizNeu(); }, mtVon: d => { const n = +d.n; MT[n].q.forEach((_, i) => delete ST.a[`m-${n}-${i}`]); sichern(); MQ[n] = {i: 0, w: null}; quizNeu(); },
  spring: d => { const v = document.getElementById('film'); v.currentTime = +d.s + .05; v.play().catch(() => {}); v.scrollIntoView({block: 'center'}); }
};
document.addEventListener('click', e => { const el = e.target.closest('[data-do]'); if (!el) { if (gi >= 0 && GT.src === gUrl && !e.target.closest('a,button,summary,input,label') && !String(getSelection())) { const z = e.target.closest(gWahl()), n = z ? [...gTeile()].indexOf(z) : -1; if (n >= 0) for (let i = 0; i < GK.length; i++) if (GK[i].p === GK[gi].p && GK[i].l === GK[gi].l) { const c = GK[i].c.find(c => c[2] === n); if (c) { if (i === gi) { GT.currentTime = c[0] + .001; if (GT.paused) GT.play().catch(() => {}); } else gStart(i, c[0] + .001); break; } } } if (!BLATT.hidden && !BLATT.contains(e.target)) blattZu(); return; } if (el.tagName === 'A') e.preventDefault(); TUN[el.dataset.do](el.dataset, el); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') blattZu(); });
document.addEventListener('input', e => { const t = e.target; if (t.id === 'suche') { suchwort = t.value; if (gi >= 0) gAus(); document.getElementById('treffer').innerHTML = treffer(); } else if (t.dataset.soll) { ST.f[t.id.slice(1)] = t.value; sichern(); } });
document.addEventListener('change', e => { const t = e.target; if (t.id === 'tq') { trainerStart(t.value); TR.opt = null; } else if (t.id === 'ta') TR.art = t.value; else if (t.id === 'tr') { TR.ri = t.value; TR.opt = null; } else return; TR.auf = false; TR.wahl = null; quizNeu(); });

/* ---------- Wegweiser ---------- */
const SEITEN = {start, mythen, vokabeln, trainer, grammatik, ueben, skansion, stilquiz, metrik, vertiefung, filme};
if (MIT_PDF) SEITEN.pdf = pdf;
function seite(h) {   // liefert [Inhalt, Bereich, Sprungziel]
  if (SEITEN[h]) return [SEITEN[h](), {trainer: 'vokabeln', skansion: 'ueben', stilquiz: 'ueben', metrik: 'ueben'}[h] || h];
  let y; if ((y = /^(weg|uebe)-(\d+)$/.exec(h)) && W[y[2] - 1]) { if (y[1] === 'weg') buehne(y[2] - 1); return [y[1] === 'weg' ? station(y[2] - 1) : stationsUebung(y[2] - 1), 'start']; }
  if ((y = /^vok-([a-z])$/.exec(h)) && abc().includes(y[1])) return [vokabeln(y[1]), 'vokabeln'];
  if (IDX[h]) return [mythos(IDX[h]), 'mythen'];
  const a = absatz(h); if (a) return [abschnitt(a), 'mythen'];
  let x;
  if ((x = /^film-(\w+)$/.exec(h)) && (x = FILME.find(f => f[0] === x[1]))) return [film(x), 'filme'];
  if ((x = /^metrik-([1-7])$/.exec(h))) return [metrikStufe(x[1] - 1), 'ueben'];
  if ((x = /^u([1-7])$/.exec(h))) return [uebung(x[1] - 1), 'ueben'];
  const b = h.replace(/-\d+$/, '');
  if ((x = G.find(g => g[0] === b))) return [lesen(G, x, 'grammatik', 'Grammatik'), 'grammatik', b !== h && h];
  if ((x = N.find(g => g[0] === b))) return [lesen(N, x, 'grammatik', 'Grammatik'), 'grammatik'];
  if ((x = T.find(g => g[0] === b))) return [lesen(T, x, 'vertiefung', 'Vertiefung'), 'vertiefung', b !== h && h];
  return [SEITEN.start(), 'start'];
}
let letzte = null;
function zeichne() {
  const h = location.hash.slice(1) || 'start', neu = h !== letzte; if (!h.startsWith('weg-')) buehne(-1);
  const [html, bereich, ziel] = seite(h);
  if (neu) { wLauf++; FO = null; QH = false; tonAus(); gAus(); blattZu(); if (url) { URL.revokeObjectURL(url); url = ''; } }
  APP.innerHTML = html;
  document.getElementById('nav').innerHTML = NAV.map(n => `<a href="#${n[0]}"${n[0] === bereich ? ' aria-current="page"' : ''}>${n[1]}</a>`).join('');
  const na = document.querySelector('nav [aria-current]'); if (na) na.parentNode.scrollLeft = na.offsetLeft - 60;
  if (h.startsWith('film-')) filmBereit();
  if (neu) { const z = ziel && document.getElementById(ziel); if (z) z.scrollIntoView(); else scrollTo(0, 0); if (letzte !== null) APP.focus({preventScroll: true}); }
  letzte = h; if (gNach) { const [i, ab] = gNach; gNach = null; gStart(i, ab); }
}
addEventListener('hashchange', () => { if (!W.length) return; if (location.hash === '#trainer' && letzte !== 'trainer' && TR.L && TR.p >= TR.L.length) { trainerStart(); TR.opt = null; } zeichne(); });

(async () => {
  try {
    const hol = async n => { const r = await fetch(`daten/${n}.json`); if (!r.ok) throw new Error(n); return r.json(); };
    [M, V, G, U, T, N, KAPITEL, W, MT] = await Promise.all(['mythen', 'vokabeln', 'grammatik', 'uebungen', 'vertiefung', 'nachschlagen', 'filme', 'weg', 'metrik'].map(hol));
    GK = await fetch('daten/gton.json').then(r => r.ok ? r.json() : []).then(L => L.filter(k => MIT_PDF || k.p !== 'pdf')).catch(() => []);
    M.forEach(m => { IDX[m.k] = m; }); laufKnopf(); zeichne(); requestAnimationFrame(tonTakt); requestAnimationFrame(gTakt);
  } catch (e) { console.error(e); APP.innerHTML = '<p class="lade">Die Texte lassen sich gerade nicht laden. Prüfe die Internetverbindung und lade die Seite neu.</p>'; }
})();
if (document.querySelector('link[rel=manifest]') && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
