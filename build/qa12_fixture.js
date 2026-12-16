/* Fixture for qa12.py: real ids and tags from Kaplan ch05, DSM ch03 and Stahl ch05, printed as JSON. */
var fs = require('fs'), vm = require('vm'), R = (process.env.PS_WORK || '/home/claude') + '/PsychStudy/';
function L(b, f, G) { var c = {}, v; c[G] = { add: function (i, k, x) { v = x; } }; c.window = c; vm.createContext(c); vm.runInContext(fs.readFileSync(R + b + '/' + f, 'utf8'), c); return v; }
function byTag(a) { var o = {}; a.forEach(function (x) { (o[x.tag] = o[x.tag] || []).push(x.id); }); return o; }
function biggest(o) { return Object.keys(o).sort(function (a, b) { return o[b].length - o[a].length; })[0]; }
var kc = L('kaplan', 'data/ch05/cards-cases.js', 'KS'), kd = L('kaplan', 'data/ch05/cards-diagnosis.js', 'KS');
var dc = L('dsm', 'data/ch03/cards-cases.js', 'SP'), sc = L('stahl', 'data/ch05/cards-cases.js', 'SP');
var KT = byTag(kc), DT = byTag(dc), ST = byTag(sc), kdT = byTag(kd);
var flashTag = Object.keys(kdT).filter(function (t) { return !KT[t]; })[0];
var o = {
  k: { tag: 'Diagnosis', ids: KT.Diagnosis, other: KT.Differential, all: kc.length, tags: kc.map(function (x) { return [x.id, x.tag]; }) },
  kflash: { tag: flashTag, ids: kdT[flashTag] },
  d: { tag: biggest(DT), ids: DT[biggest(DT)], tags: dc.map(function (x) { return [x.id, x.tag]; }) },
  s: { tag: biggest(ST), ids: ST[biggest(ST)], tags: sc.map(function (x) { return [x.id, x.tag]; }) },
  kdue: kd[0].id
};
console.log(JSON.stringify(o));
