const fs = require('fs'), path = require('path'), A = require('../src/arab-places.js'), P = new A.Places(JSON.parse(fs.readFileSync(path.join(__dirname, '../data/arab-places.json'), 'utf8')));
let good = 0, bad = 0;
const ok = (is, what) => { is ? good++ : (bad++, console.log('WRONG', what)); };
/* typed | Arabic name | governorate | how, with a country in brackets where the shop has chosen one */
fs.readFileSync(path.join(__dirname, 'spellings.txt'), 'utf8').split('\n').filter(l => l.trim() && l[0] !== '#').forEach(l => {
  let [typed, name, gov, how, country] = l.split('|').map(s => s.trim()); const r = P.read(typed, country || ''), p = r.place;
  ok((p ? p.ar : '-') === name && (!gov || (p && p.governorate) === gov) && r.how === (how || 'same'), `${typed} -> ${p ? p.ar : '-'} ${p ? p.governorate : ''} ${r.how}, wanted ${name} ${gov} ${how || 'same'}`);
});
const by = {}; P.places.forEach(p => (by[p.type] = by[p.type] || []).push(p));
ok(Object.keys(P.countries).length === 22, 'countries'); ok(by.governorate.length === 354, 'governorates ' + by.governorate.length);
/* every place finds itself in both scripts, inside its own country */
P.places.forEach(p => ['ar', 'en'].forEach(k => { const r = P.read(p[k], p.country); ok(r.how === 'same' && (r.place.ar === p.ar || r.place.en === p.en || [r.place].concat(r.others).some(o => o.ar === p.ar) || A.arabicKey(r.place.ar) === A.arabicKey(p.ar)), `${p.country} ${p[k]} -> ${r.place && r.place.ar}`); }));
by.town.forEach(t => { ok(/^[\u0621-\u064a\u0651 -]+$/.test(t.ar), 'letters ' + t.ar); ok(/^[A-Za-z0-9' .()-]+$/.test(t.en), 'letters ' + t.en); ok(!t.governorate || P.governorates[t.governorate], 'governorate ' + t.ar); ok(t.lat > -13 && t.lat < 38 && t.lon > -18 && t.lon < 60, 'position ' + t.ar); });
const has = new Set(by.town.map(t => t.governorate)); by.governorate.forEach(g => ok(has.has(g.code), 'empty ' + g.code));
const want = { EG: 27, SA: 13, AE: 7, KW: 6, QA: 8, BH: 4, OM: 11, YE: 22, IQ: 19, SY: 14, LB: 8, JO: 12, PS: 16, LY: 22, TN: 24, DZ: 69, MA: 12, MR: 15, SD: 18, SO: 18, DJ: 6, KM: 3 };
for (const c in want) ok(by.governorate.filter(g => g.country === c).length === want[c], 'count ' + c);
console.log(`${good} checks right, ${bad} wrong`); process.exit(bad ? 1 : 0);
