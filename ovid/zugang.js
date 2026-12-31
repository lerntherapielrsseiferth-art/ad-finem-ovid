'use strict';
/* Zugangscode: Hier stehen nur Prüfwerte, nicht die Codes. Eine Zeile löschen sperrt den Code (sw.js: Speichername erhöhen). */
(() => {
  const K = 'ovid-ad-finem:zugang', F = 'ovid-ad-finem:gesamtfilm', OK = [
    '210bff38f8ca70288026f26e4d7897b037aa52e9ed566ba48b69edb4311c501f', // eigener Code
    'cb7abe25bb39e73208ba024930d99da17e8b5305090d9e36fbd3951960535967', // Code 1
    '4dd10f248f5082526e69b2e05c49c8e9398d9d68864e69923697f9d91efd2630', // Code 2
    '6895ee594d47e3eac969c83d843efa68255ee7f0774ba3746dd7b6add6ef710d', // Code 3
    '7fb3579dd239e3aa28597289bcb7bf85772288ea4dd476dff1d85a37d5be1cbb', // Code 4
    '899aadfa44a078a5aca66036fbfda87ce693b9dfb5aa200dba3f648b92146c15', // Code 5
    '10e12f7479a7b5d8fa50ac1e950e694bab2981502bd3bbc1aa68bbad2af28b32', // Code 6
    '4d0b88e730cb434868d0c4ad9f1e595a45b5bdddfdc6e190d2eb828fdd28d99c', // Code 7
    'dd3ccb7c85e48403f31632e81953aba51ac18b7e8a4ece6ed488c35bd8b52b5e', // Code 8
    'dbf91cf94245ba9777afa94b199712194365582e05f2e74f559a8bf21faf5ae6', // Code 9
    '815586d69b7af54aa0dfdb9a98a5f0c1e14eaf350902b5a2c4dbbd03fff9461f', // Code 10
  ];
  /* Die Filme gibt der Server nur mit dem zweiten Wert (F) heraus, siehe worker.js. Gesperrte Codes auch dort löschen. */
  let da = null, film = null; try { da = localStorage.getItem(K); film = localStorage.getItem(F); } catch (e) {}
  const filme = v => { window.FILMWEG = `filme/${v}/`; };
  /* PDFs: erst beim Antippen den Zugang anhängen. So bleibt er aus kopierten Links heraus. Der Server prüft ihn und zeigt die Adresse ohne Zugang. */
  document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[href^="pdf/"]'), h = a && a.getAttribute('href'), v = /^filme\/([0-9a-f]{64})\/$/.exec(window.FILMWEG || '');
    if (!v || !/^pdf\/\w+\.pdf$/.test(h)) return; a.setAttribute('href', h.replace('pdf/', `pdf/${v[1]}/`)); setTimeout(() => a.setAttribute('href', h), 0); });
  if (OK.includes(da) && /^[0-9a-f]{64}$/.test(film || '')) return filme(film);
  const R = document.documentElement, frei = () => /^#(impressum|datenschutz)$/.test(location.hash);
  const stand = () => R.classList.toggle('zu', !frei()); stand(); addEventListener('hashchange', stand);
  const wert = async (t, salz) => { const s = new TextEncoder(), k = await crypto.subtle.importKey('raw', s.encode(t), 'PBKDF2', false, ['deriveBits']);
    return [...new Uint8Array(await crypto.subtle.deriveBits({name: 'PBKDF2', hash: 'SHA-256', salt: s.encode(salz), iterations: 300000}, k, 256))].map(b => b.toString(16).padStart(2, '0')).join(''); };
  document.addEventListener('DOMContentLoaded', () => {
    const d = document.createElement('div'); d.id = 'zugang';
    d.innerHTML = `<form autocomplete="off"><svg aria-hidden="true"><use href="#kol"/></svg><h1>AD FINEM</h1><p>Ovid-Lektüre, Erklärungen und Grammatik</p>
      <label for="zcode">Bitte gib deinen <b>Zugangscode</b> ein.</label>${OK.includes(da) ? '<p>Die Filme sind jetzt besser geschützt. Deshalb brauchst du den Code noch einmal.</p>' : ''}
      <input id="zcode" type="text" autocapitalize="characters" autocorrect="off" spellcheck="false" placeholder="OVID-XXXX-XXXX"><p class="zmeld" role="alert"></p><button class="k">Weiter</button>
      <p class="zfuss"><a href="#impressum">Impressum</a><a href="#datenschutz">Datenschutz</a></p></form>`;
    document.body.prepend(d); const f = d.querySelector('form'), i = d.querySelector('input'), m = d.querySelector('.zmeld'), b = d.querySelector('button');
    f.addEventListener('submit', async ev => {
      ev.preventDefault(); let t = i.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (t.length === 8) t = 'OVID' + t; if (!t) { m.textContent = 'Bitte gib deinen Code ein.'; return i.focus(); }
      b.disabled = true; m.textContent = ''; let w = '', v = ''; try { w = await wert(t, 'ad-finem-ovid-2026'); if (OK.includes(w)) v = await wert(t, 'ad-finem-gesamtfilm-2026'); } catch (e) { w = ''; } b.disabled = false;
      if (!w) m.textContent = 'Der Code lässt sich hier nicht prüfen. Öffne die Seite bitte in Safari.';
      else if (!OK.includes(w)) { m.textContent = 'Der Code stimmt leider nicht. Bitte noch einmal versuchen.'; i.select(); }
      else { try { localStorage.setItem(K, w); localStorage.setItem(F, v); if (/^#(film-|weg)/.test(location.hash)) return location.reload(); } catch (e) {} filme(v); removeEventListener('hashchange', stand); R.classList.remove('zu'); d.remove(); scrollTo(0, 0); }
    });
  });
})();
