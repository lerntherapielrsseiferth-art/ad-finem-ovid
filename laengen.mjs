// Schreibt vor jeder Veröffentlichung die Größe aller Filme und Aufnahmen in laengen.json (worker.js braucht sie).
import {readdirSync, statSync, writeFileSync} from 'node:fs';
const L = {}, alle = o => readdirSync(o || '.', {withFileTypes: true}).forEach(d => {
  const p = o + d.name;
  if (d.isDirectory()) { if (!/^(\.|node_modules$)/.test(d.name) && p !== 'gesamtfilm/film') alle(p + '/'); }
  else if (/\.(mp4|mp3|pdf)$/.test(d.name)) L['/' + p] = statSync(p).size;
});
alle('');
writeFileSync('laengen.json', JSON.stringify(L));
