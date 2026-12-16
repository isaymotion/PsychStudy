/* Build review/index.js: the cross-book index for the hub's Daily review, Board exam, Mistakes and Weak topics (pass 5a).
   It holds NO study text: only each book's chapters, which file in the book folder holds each deck, item counts,
   and the answer index of every single-best-answer question (so Weak topics can score each book's saved exams
   without loading the questions). The review module loads the book's own data files at runtime.
   Run: node build/build_xindex.js   (after any book data change; then bump the hub version so the shell cache refreshes) */
var fs = require('fs'), vm = require('vm');
var WORK = process.env.PS_WORK || '/home/claude', R = WORK + '/PsychStudy/';

function loadCompanion(book, G) {
  var ctx = {}; ctx[G] = { chapters: {}, add: function (id, k, v) { (ctx[G].chapters[id] = ctx[G].chapters[id] || {})[k] = v; (ctx._file[id] = ctx._file[id] || {})[k] = ctx._cur; } };
  ctx._file = {}; ctx.window = ctx; vm.createContext(ctx);
  var run = function (f) { if (fs.existsSync(R + book + '/' + f)) { ctx._cur = f; vm.runInContext(fs.readFileSync(R + book + '/' + f, 'utf8'), ctx, { filename: f }); } };
  run('data/chapters.js');
  var M = ctx[G], add0 = M.add;
  M.add = function (id, k, v) { add0.call(M, id, k, v); (ctx._file[id] = ctx._file[id] || {})[k] = ctx._cur; };
  M.manifest.filter(function (m) { return m.ready !== false; }).forEach(function (m) { (m.files || []).forEach(function (f) { run('data/' + m.id + '/' + f + '.js'); }); });
  return { M: M, file: ctx._file };
}
function companion(book, G, decks, qdeck) {
  var L = loadCompanion(book, G), M = L.M, ch = [], ans = {};
  M.manifest.filter(function (m) { return m.ready !== false && M.chapters[m.id]; }).forEach(function (m) {
    var c = M.chapters[m.id], d = {};
    Object.keys(decks).forEach(function (k) {
      var a = c[k] || []; if (!a.length) return;
      d[k] = [L.file[m.id][k], a.length];
    });
    ch.push([m.id, String(m.number), m.short || m.title, d]);
    var q = (c[qdeck] || []).filter(function (x) { return x.choices && typeof x.answer === 'number'; });
    if (q.length) ans[m.id] = q.map(function (x) { return x.id + '=' + x.answer; }).join(',');
  });
  return { ch: ch, ans: ans };
}

var OUT = {};
var books = JSON.parse(JSON.stringify(require('vm').runInNewContext(fs.readFileSync(R + 'data/books.js', 'utf8') + ';({B:window.BOOKS})', { window: {} }).B));
function dotOf(id) { for (var i = 0; i < books.length; i++) if (books[i].id === id) return books[i].dot; return '#888'; }

/* Kaplan, Stahl, DSM-5-TR: Companion format. decks = the book's own flashcard decks (its daily review); q = board questions. */
var K = companion('kaplan', 'KS', { diagnosis: 'Diagnosis', cases: 'Clinical case', pharm: 'Pharmacology', foundations: 'Foundations' }, 'cases');
OUT.kaplan = { name: 'Kaplan', full: 'Kaplan & Sadock’s Synopsis', prefix: 'ks:v1:', dot: dotOf('kaplan'), fmt: 'md', kind: 'companion', nKey: true,
  decks: { diagnosis: 'Diagnosis', cases: 'Clinical case', pharm: 'Pharmacology', foundations: 'Foundations' }, q: 'cases', qLabel: 'Clinical case questions',
  hy: '#/c/{ch}/high-yield', card: '#/c/{ch}/cards/{deck}/{id}', ch: K.ch, ans: K.ans };
var S = companion('stahl', 'SP', { mech: 'Mechanism', drugs: 'Drug', clinical: 'Clinical', cases: 'Board question', vignettes: 'Two-step vignette' }, 'cases');
OUT.stahl = { name: 'Stahl', full: 'Stahl’s Essential Psychopharmacology', prefix: 'sp:v1:', dot: dotOf('stahl'), fmt: 'md', kind: 'companion',
  decks: { mech: 'Mechanism', drugs: 'Drug', clinical: 'Clinical', cases: 'Board question', vignettes: 'Two-step vignette' }, q: 'cases', qLabel: 'Board questions',
  hy: '#/c/{ch}/high-yield', card: '#/c/{ch}/cards/{deck}/{id}', ch: S.ch, ans: S.ans };
var D = companion('dsm', 'SP', { criteria: 'Criteria', differential: 'Differential', clinical: 'Specifier and course', cases: 'Board question', vignettes: 'Board vignette', mnemonics: 'Mnemonic' }, 'cases');
OUT.dsm = { name: 'DSM-5-TR', full: 'DSM-5-TR', prefix: 'dsm:v1:', dot: dotOf('dsm'), fmt: 'md', kind: 'companion',
  decks: { criteria: 'Criteria', differential: 'Differential', clinical: 'Specifier and course', cases: 'Board question', vignettes: 'Board vignette', mnemonics: 'Mnemonic' }, q: 'cases', qLabel: 'Board questions',
  hy: '#/c/{ch}/high-yield', card: '#/c/{ch}/cards/{deck}/{id}', ch: D.ch, ans: D.ans };

/* MI: one file per chapter (window.MI_CHAPTERS.push). Cards are SM-2 under mt:v1:srs (key ch.id/card.id); quiz misses under mt:v1:mistakes. */
(function () {
  var ctx = { window: {} }; ctx.window.MI_CHAPTERS = []; vm.createContext(ctx);
  var ch = [];
  fs.readdirSync(R + 'mi/data').filter(function (f) { return /^ch\d+\.js$/.test(f); }).sort().forEach(function (f) {
    var before = ctx.window.MI_CHAPTERS.length;
    vm.runInContext(fs.readFileSync(R + 'mi/data/' + f, 'utf8'), ctx, { filename: f });
    var c = ctx.window.MI_CHAPTERS[before];
    ch.push([String(c.id), String(parseInt(f.slice(2), 10)), c.title, { file: 'data/' + f, cards: (c.cards || []).length, quiz: (c.quiz || []).length }]);
  });
  OUT.mi = { name: 'MI', full: 'Motivational Interviewing (TIP 35)', prefix: 'mt:v1:', dot: dotOf('mi'), fmt: 'html', kind: 'mi',
    decks: { cards: 'Flashcard' }, q: 'quiz', qLabel: 'Quiz questions', hy: '#/c/{ch}/hy', card: '#/c/{ch}/cards', ch: ch };
})();

/* Shea: three part files (window.TRAINER.parts). Glossary cards are Leitner boxes in the unprefixed pit.progress.v1 blob
   (key ch.id + ':' + term); quizzes keep only a best % per chapter, so Shea misses made in the hub are kept under p:v1:xMistakes. */
(function () {
  var ctx = { window: {} }; vm.createContext(ctx);
  var ch = [];
  ['part1', 'part2', 'part3'].forEach(function (p) {
    var f = 'content/' + p + '-chapters.js'; if (!fs.existsSync(R + 'shea/' + f)) return;
    vm.runInContext(fs.readFileSync(R + 'shea/' + f, 'utf8'), ctx, { filename: f });
    ctx.window.TRAINER.parts[p].chapters.forEach(function (c) {
      ch.push([c.id, String(c.num), c.title, { file: f, glossary: (c.glossary || []).length, quiz: (c.quiz || []).length }]);
    });
  });
  OUT.shea = { name: 'Shea', full: 'Shea’s Psychiatric Interviewing', prefix: 'sheatrainer:v1:', progKey: 'pit.progress.v1', dot: dotOf('shea'), fmt: 'plain', kind: 'shea',
    decks: { glossary: 'Glossary card' }, q: 'quiz', qLabel: 'Quiz questions', hy: '#/learn/{ch}/high-yield', card: '#/learn/{ch}', ch: ch };
})();

var order = ['kaplan', 'stahl', 'dsm', 'mi', 'shea'];
var js = '/* PsychStudy cross-book index (generated by build/build_xindex.js; do not edit). No study text: chapters, deck files,\n   counts and answer indexes only. The review module loads each book\'s own data files when needed. */\n' +
  'window.PSX = ' + JSON.stringify({ order: order, books: OUT }) + ';\n';
fs.writeFileSync(R + 'review/index.js', js);
/* Monthly quiz builder (pass 5b) draws its QR codes with Kaplan's own encoder; a copy sits in review/ so it is in the shell cache. */
fs.copyFileSync(R + 'kaplan/js/qr.js', R + 'review/qr.js');
order.forEach(function (b) {
  var B = OUT[b], n = {}; B.ch.forEach(function (c) { Object.keys(c[3]).forEach(function (k) { var v = c[3][k]; if (Array.isArray(v)) n[k] = (n[k] || 0) + v[1]; else if (typeof v === 'number') n[k] = (n[k] || 0) + v; }); });
  console.log(b, B.ch.length, 'chapters', JSON.stringify(n));
});
console.log('review/index.js', (js.length / 1e3).toFixed(0), 'KB');
