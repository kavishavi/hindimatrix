'use strict';
const fs = require('node:fs');
const vm = require('node:vm');
const { join } = require('node:path');
const path = process.argv[2] || join(__dirname, 'wordbank.min.js');
const sandbox = vm.createContext(Object.create(null));
vm.runInContext(fs.readFileSync(path, 'utf8'), sandbox, { filename: path, timeout: 3000 });
let errors = 0;
function fail(where, what) { errors++; if (errors <= 30) console.error(`${where}: ${what}`); }
for (const n of [3, 4]) {
  const cells = n * n, width = `${n}x${n}`;
  const fields = vm.runInContext(n === 3 ? '[wordList33, wordIndex33]' : '[wordList44, wordIndex44]', sandbox, { timeout: 1000 });
  const [bank, shuffles] = fields;
  if (!Array.isArray(bank) || !bank.length) { fail(width, 'missing puzzle bank'); continue; }
  if (!Array.isArray(shuffles) || shuffles.length !== 36) fail(width, 'expected 36 daily shuffle patterns');
  if (Array.isArray(shuffles)) for (let i = 0; i < shuffles.length; i++) {
    const p = Array.isArray(shuffles[i]) ? Array.from(shuffles[i]) : [];
    if (p.length !== cells || new Set(p).size !== cells || p.some(k => !Number.isInteger(k) || k < 0 || k >= cells)) fail(`${width} shuffle ${i}`, 'not a complete permutation');
  }
  for (let i = 0; i < bank.length; i++) {
    const row = bank[i], where = `${width} entry ${i} (zero-based)`;
    if (!Array.isArray(row) || row.length !== cells) { fail(where, `expected ${cells} tiles, found ${row?.length ?? 'none'}`); continue; }
    const tiles = Array.from(row);
    if (tiles.some(s => typeof s !== 'string' || !s.replace(/[\s\p{Cf}]/gu, ''))) { fail(where, 'blank, missing, or non-text tile'); continue; }
    const words = Array.from({ length: n }, (_, k) => tiles.slice(k*n, (k+1)*n).join('').normalize('NFC').replace(/[\s\p{Cf}]/gu, ''));
    // Tile repetition is legitimate. Repeated solution words within a grid are not.
    if (new Set(words).size !== n) fail(where, 'duplicate solution word');
  }
  console.log(`${width}: scanned ${bank.length} puzzles`);
}
if (errors) { console.error(`${errors} validation error(s); do not publish.`); process.exitCode = 1; }
else console.log('Both banks: all grids, solution words, and shuffle patterns passed.');
