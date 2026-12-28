/* Arab places: reads the name of a town, district or governorate as people type it and gives one spelling, its governorate and its country.
   Names, coordinates and ids come from GeoNames (CC BY 4.0), the governorates from Wikidata (CC0). No network, no dependency. */
(function (root, make) {
  if (typeof module === 'object' && module.exports) module.exports = make(); else root.ArabPlaces = make();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var ARABIC = /[\u0621-\u064a]/;

  /* two spellings of one Arabic name give one key: hamzas, ة and ه, ى and ي, marks, spaces and the article */
  function arabicKey(s) {
    return s.normalize('NFKC').replace(/[\u064b-\u065f\u0670\u0640\u200b-\u200f\u061c\u2066-\u2069]/g, '')
      .replace(/[أإآٱٲٳ]/g, 'ا').replace(/[ةەہھ]/g, 'ه').replace(/[ىیې]/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/ء/g, '').replace(/ک/g, 'ك').replace(/[گڨ]/g, 'ق').replace(/ڤ/g, 'ف').replace(/چ/g, 'ج').replace(/پ/g, 'ب')
      .replace(/[^\u0621-\u064a0-9٠-٩ ]+/g, ' ').replace(/(^|\s)ال(?=\S{2})/g, '$1').replace(/\s+/g, '');
  }
  var ARTICLE = /(^|[\s-])(?:al|el|ul|as|ash|ad|adh|ar|at|ath|an|az|es|esh|ed|er|et|en|ez|le|la|the)[\s-]+(?=\S{2})/g;
  /* the same for Latin letters: articles, doubled letters, ou/oo/u, ee/y/i, and the numbers people use for ع ح خ */
  function latinKey(s) {
    s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ı/g, 'i').replace(/œ/g, 'oe').replace(/['’‘ʻʼ`´.]/g, '');
    if (/[a-z]/.test(s)) s = s.replace(/([a-z])[23]|[23](?=[a-z])/g, '$1').replace(/7(?=[a-z])|([a-z])7/g, '$1h').replace(/5(?=[a-z])/g, 'kh').replace(/8(?=[a-z])/g, 'gh');
    s = s.replace(ARTICLE, '$1').replace(ARTICLE, '$1').replace(/[^a-z0-9]+/g, '');
    return s.replace(/ph/g, 'f').replace(/dj/g, 'j').replace(/ou|oo/g, 'u').replace(/ee|ei|ey|ie(?!h)/g, 'i').replace(/y/g, 'i').replace(/(.)\1+/g, '$1').replace(/ih?ah?$|iih?$/, 'ia').replace(/([^i])[ae]h?$/, '$1a');
  }
  var FIRM = { 'ب': 'b', 'پ': 'b', 'ت': 't', 'ط': 't', 'ث': 's', 'س': 's', 'ص': 's', 'ج': 'j', 'ح': 'h', 'ه': 'h', 'خ': 'x', 'د': 'd', 'ض': 'd', 'ذ': 'z', 'ز': 'z', 'ظ': 'z', 'ر': 'r', 'ش': 'S', 'غ': 'g', 'ف': 'f', 'ق': 'k', 'ك': 'k', 'ل': 'l', 'م': 'm', 'ن': 'n' };
  /* the letters that stay when a name crosses from Arabic to Latin: no vowels, one sign for each family of sounds */
  function frame(s) {
    if (ARABIC.test(s)) return arabicKey(s).replace(/ه$/, '').replace(/./g, function (c) { return FIRM[c] || ''; }).replace(/(.)\1+/g, '$1');
    return latinKey(s).replace(/h?$/, '').replace(/kh/g, 'x').replace(/sh|ch/g, 'S').replace(/gh/g, 'g').replace(/th/g, 's').replace(/dh/g, 'z').replace(/v/g, 'f').replace(/p/g, 'b').replace(/[cq]/g, 'k').replace(/[aeiouw]/g, '').replace(/(.)\1+/g, '$1');
  }
  /* how many letters are wrong: a letter too many, too few, changed, or two in the wrong order */
  function slips(a, b, most) {
    var n = a.length, m = b.length; if (Math.abs(n - m) > most) return most + 1;
    var p2 = [], p = [], c = [], i, j; for (j = 0; j <= m; j++) p[j] = j;
    for (i = 1; i <= n; i++) {
      c = [i]; var low = i;
      for (j = 1; j <= m; j++) {
        var k = a[i - 1] === b[j - 1] ? 0 : 1; c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + k);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) c[j] = Math.min(c[j], p2[j - 2] + 1);
        if (c[j] < low) low = c[j];
      }
      if (low > most) return most + 1; p2 = p; p = c;
    }
    return p[m];
  }
  var KIND = /^(?:محافظة|محافظه|ولاية|ولايه|منطقة|منطقه|إمارة|اماره|امارة|إقليم|اقليم|مدينة|مدينه|مركز|جهة|بلدية|governorate of|city of|gouvernorat de|wilaya de|province of|emirate of|madinat|madinet|medinet)\s+(?=\S{3})/i, KIND2 = /\s+(?:governorate|province|city|region|emirate|state|wilaya|district)$/i;

  function Places(data) {
    var self = this, C = this.countries = {}, G = this.governorates = {}, all = this.places = [];
    data.countries.forEach(function (c) { C[c[0]] = { code: c[0], ar: c[1], en: c[2], fr: c[3], level: { ar: c[4], en: c[5], fr: c[6] } }; });
    data.governorates.forEach(function (g) { G[g[0]] = { type: 'governorate', code: g[0], country: g[0].slice(0, 2), governorate: g[0], ar: g[1], en: g[2], fr: g[3], people: 0, also: g[4] ? g[4].split('|') : [] }; all.push(G[g[0]]); });
    data.towns.forEach(function (t) { all.push({ type: 'town', id: t[0], country: t[1], governorate: t[2] ? t[1] + '-' + t[2] : '', ar: t[3], en: t[4], fr: t[5] || t[4], people: t[6], lat: t[7], lon: t[8], also: t[9] ? t[9].split('|') : [] }); });
    data.areas.forEach(function (a) { all.push({ type: 'area', country: a[0].slice(0, 2), governorate: a[0], ar: a[1], en: a[2], fr: a[2], people: 150000, also: a[3] ? a[3].split('|') : [] }); });
    this.byKey = new Map(); this.byFrame = new Map(); this.nation = new Map(); this.memo = new Map();
    function add(map, k, p) { if (k.length < 2) return; var l = map.get(k); if (!l) map.set(k, [p]); else if (l.indexOf(p) < 0) l.push(p); }
    all.forEach(function (p) {
      [p.ar, p.en, p.fr].concat(p.also).forEach(function (n) { add(self.byKey, ARABIC.test(n) ? arabicKey(n) : latinKey(n), p); });
      [p.ar, p.en].forEach(function (n) { var f = frame(n); if (f.length > 2) add(self.byFrame, f, p); });
    });
    Object.keys(C).forEach(function (k) { [C[k].ar, C[k].en, C[k].fr].concat(data.nations[k] || []).forEach(function (n) { self.nation.set(ARABIC.test(n) ? arabicKey(n) : latinKey(n), k); }); });
  }

  /* the largest place first; a town before the governorate that carries its name, for the town knows both */
  function order(list) { return list.slice().sort(function (a, b) { return (b.people - a.people) || (a.type === 'governorate') - (b.type === 'governorate') || (a.type === 'area') - (b.type === 'area'); }); }
  function inside(list, country) { return country ? list.filter(function (p) { return p.country === country; }) : list; }

  Places.prototype.same = function (text, country) {
    var ar = ARABIC.test(text), key = ar ? arabicKey(text) : latinKey(text), l = inside(this.byKey.get(key) || [], country);
    if (!l.length) { var bare = text.replace(KIND, '').replace(KIND2, ''); if (bare !== text) l = inside(this.byKey.get(ar ? arabicKey(bare) : latinKey(bare)) || [], country); }
    if (!l.length && ar) { var inner = key.replace(/(..)ال(?=..)/, '$1'); if (inner !== key) l = inside(this.byKey.get(inner) || [], country); }   /* كفرالشيخ */
    if (!l.length && !ar) { var inn = key.replace(/(...)[ae]l(?=...)/, '$1'); if (inn !== key) l = inside(this.byKey.get(inn) || [], country); }
    if (!l.length && !ar) { var glued = key.replace(/^[ae]l/, ''); if (glued !== key && glued.length > 3) l = inside(this.byKey.get(glued) || [], country); }
    return order(l);
  };
  Places.prototype.near = function (text, country) {
    var ar = ARABIC.test(text), key = ar ? arabicKey(text) : latinKey(text), most = key.length > 7 ? 2 : key.length > 3 ? 1 : 0, best = [], low = 9; if (/\d/.test(key)) return [];
    if (!ar) {
      var f = frame(text), g = frame(text.replace(/^\s*[ae]l(?=[a-z]{4})/i, ''));
      [f, g].some(function (x) {
        if (x.length < 3) return false;
        best = inside(this.byFrame.get(x) || [], country).filter(function (p) { return slips(key.replace(/^[ae]l(?=.{4})/, ''), latinKey(p.en), 4) < 5; }); return best.length;
      }, this);
      if (best.length) return order(best);
    }
    if (!most) return [];
    this.byKey.forEach(function (l, k) {
      if (Math.abs(k.length - key.length) > most || ARABIC.test(k) !== ar) return;
      var d = slips(key, k, most); if (d > most || d > low || d === 2 && k[0] !== key[0]) return;
      l = inside(l, country); if (!l.length) return;
      if (d < low) { low = d; best = l.slice(); } else l.forEach(function (p) { if (best.indexOf(p) < 0) best.push(p); });
    });
    return order(best);
  };

  /* a whole line: "12 El Tahrir St, Dokki, Giza" or "طنطا - الغربية". The smallest place that agrees with the governorate wins */
  Places.prototype.line = function (text, country) {
    var self = this, hits = [], gov = {}, lands = [];
    text.split(/[,،;؛|\/()\n\t]+|\s[-–—]\s|[-–—](?=\s)|(?:\s)[-–—]/).forEach(function (part) {
      var w = part.trim().split(/\s+/).filter(Boolean), i = 0;
      while (i < w.length) {
        var took = 0;
        for (var n = Math.min(4, w.length - i); n > 0 && !took; n--) {
          var s = w.slice(i, i + n).join(' '), land = self.nation.get(ARABIC.test(s) ? arabicKey(s) : latinKey(s)), l = self.same(s, country);
          if (l.length) { hits.push({ list: l, words: n, whole: n === w.length }); took = n; if (land) lands.push(land); }
          else if (land) { lands.push(land); took = n; }
        }
        i += took || 1;
      }
    });
    hits.forEach(function (h) { h.list.forEach(function (p) { if (p.type === 'governorate') gov[p.code] = 1; }); });
    var best = null;
    hits.forEach(function (h, n) {
      h.list.forEach(function (p, r) {
        var other = hits.some(function (o) { return o !== h && o.list.some(function (q) { return q.governorate && q.governorate === p.governorate; }); });
        var score = (p.type === 'area' ? 5 : p.type === 'town' ? 4 : 1) + (other ? 6 : 0) + (gov[p.governorate] && other ? 2 : 0) + (h.whole ? 3 : 0) + (lands.indexOf(p.country) >= 0 ? 4 : 0) + h.words / 2 + Math.min(2, p.people / 1e6) - r * .6 - (hits.length > 1 && p.people > 1e6 && hits.some(function (o) { return o !== h && o.list.some(function (q) { return q.type !== 'governorate' && q.governorate === p.governorate; }); }) ? 3 : 0);
        if (!best || score > best.score) best = { score: score, place: p, sure: other || h.whole || lands.indexOf(p.country) >= 0, list: h.list };
      });
    });
    return best;
  };

  /* -> { typed, how: 'same' | 'near' | 'none', place, others }; place.type is town, area, governorate or country */
  Places.prototype.read = function (typed, country) {
    var text = String(typed).trim(), id = (country || '') + '\n' + text, was = this.memo.get(id); if (was) return was;
    var out = { typed: typed, how: 'none', place: null, others: [] }, l = text ? this.same(text, country) : [];
    function apart(p) { return p.country !== out.place.country || p.governorate !== out.place.governorate; }
    var land = country ? '' : this.nation.get(ARABIC.test(text) ? arabicKey(text) : latinKey(text));
    if (l.length) {
      out.how = 'same'; out.place = l[0]; out.others = l.slice(1).filter(apart);
      if (land && land !== l[0].country) out.others.unshift(this.land(land));   /* عمان is Amman without its mark, and Oman */
    }
    else if (land) { out.how = 'same'; out.place = this.land(land); }
    else if (text && text.length < 400) {
      var b = /[\s,،;؛|\/()-]/.test(text) ? this.line(text, country) : null;
      if (b) { out.how = b.sure ? 'same' : 'near'; out.place = b.place; }
      else { l = text.length < 40 ? this.near(text, country) : []; if (l.length) { out.how = 'near'; out.place = l[0]; out.others = l.slice(1).filter(apart).slice(0, 3); } }
    }
    if (this.memo.size > 60000) this.memo.clear(); this.memo.set(id, out); return out;
  };
  Places.prototype.land = function (code) { var c = this.countries[code]; return { type: 'country', country: code, governorate: '', ar: c.ar, en: c.en, fr: c.fr, people: 0, also: [] }; };
  Places.prototype.of = function (country, governorate) { return this.places.filter(function (p) { return p.country === country && (!governorate || p.governorate === governorate); }); };

  return { Places: Places, arabicKey: arabicKey, latinKey: latinKey, frame: frame, slips: slips };
});
