/* Fixture for qa8.py: real item ids from each book (one per deck kind), printed as JSON. */
var fs = require('fs'), vm = require('vm'), R = (process.env.PS_WORK || '/home/claude') + '/PsychStudy/';
function L(b, f, G) { var c = {}, v; c[G] = { add: function (i, k, x) { v = x; } }; c.window = c; vm.createContext(c); vm.runInContext(fs.readFileSync(R + b + '/' + f, 'utf8'), c); return v; }
var o = {};
o.k_case = 'ch05/cases/' + L('kaplan', 'data/ch05/cards-cases.js', 'KS')[0].id;
o.k_case_ans = L('kaplan', 'data/ch05/cards-cases.js', 'KS')[0].answer;
o.k_dx = 'ch05/diagnosis/' + L('kaplan', 'data/ch05/cards-diagnosis.js', 'KS')[0].id;
o.s_vig = 'ch05/vignettes/' + L('stahl', 'data/ch05/cards-vignettes.js', 'SP')[0].id;
o.s_mech = 'ch05/mech/' + L('stahl', 'data/ch05/cards-mech.js', 'SP')[0].id;
o.d_vig = 'ch03/vignettes/' + L('dsm', 'data/ch03/vignettes.js', 'SP').filter(function (x) { return x.then; })[0].id;
o.d_mn = 'ch03/mnemonics/' + L('dsm', 'data/ch03/mnemonics.js', 'SP')[0].id;
o.d_case = 'ch03/cases/' + L('dsm', 'data/ch03/cards-cases.js', 'SP')[0].id;
var c = { window: { MI_CHAPTERS: [] } }; vm.createContext(c); vm.runInContext(fs.readFileSync(R + 'mi/data/ch02.js', 'utf8'), c);
var m = c.window.MI_CHAPTERS[0]; o.mi_card = m.id + '/' + m.cards[0].id; o.mi_q = m.id + '/' + m.quiz[0].id;
var t = { window: {} }; vm.createContext(t); vm.runInContext(fs.readFileSync(R + 'shea/content/part1-chapters.js', 'utf8'), t);
var sc = t.window.TRAINER.parts.part1.chapters[1]; o.shea_card = sc.id + ':' + sc.glossary[0].term;
console.log(JSON.stringify(o));
