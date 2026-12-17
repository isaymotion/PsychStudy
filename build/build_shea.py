"""Copy sheatrainer (Shea, Psychiatric Interviewing 3rd ed.) into PsychStudy/shea without the study guides.
Each content/guide-chN.js becomes content/selfcheck-chN.js: the chapter's high-yield box (must know, pitfalls, words to
use) plus, per section, only the title, the chapter's summarized case blocks and the "Practice this" links. Intro,
paragraphs, tables, comparisons, composed exchanges, pearls and "Go deeper" are left out. Sections with no case,
no practice link and no Sa Tagalog link are dropped. The chapter page's guide mode is relabelled "High yield"
(still the default view); Quick review is unchanged. Storage prefix stays sheatrainer:v1: (progress shared)."""
import os as _os; WORK = _os.environ.get("PS_WORK", "/home/claude")
import json, os, re, shutil, subprocess, sys
SRC = WORK + '/src/sheatrainer'; DST = WORK + '/PsychStudy/shea'
if os.path.exists(DST): shutil.rmtree(DST)
skip_top = {'.git', 'sw.js', 'manifest.webmanifest', 'icons', 'README.md', 'tools', '.nojekyll', 'offline-files.json'}   # offline-files.json: the standalone app's Offline copy list; js/offline.js turns itself off beside ps-bridge.js
shutil.copytree(SRC, DST, ignore=lambda d, names: [n for n in names if d == SRC and n in skip_top])

NODE = r'''
const fs = require('fs'); global.window = global;
eval(fs.readFileSync(process.argv[2] + '/tagalog.js', 'utf8'));
eval(fs.readFileSync(process.argv[3], 'utf8'));
const links = (TRAINER.tagalog && TRAINER.tagalog.links) || {};
const id = Object.keys(TRAINER.guides)[0], g = TRAINER.guides[id];
let kept = 0, dropped = 0, cases = 0;
const sections = [];
g.sections.forEach(s => {
  const b = s.blocks.filter(x => { if (x.type === 'case') { kept++; return true; } dropped++; return false; });
  cases += b.length;
  const pr = s.practice || [];
  if (!b.length && !pr.length && !links[id + ':' + s.id]) return;
  const o = { id: s.id, title: s.title, blocks: b.map(x => ({ type: 'case', title: x.title, text: x.text })) };
  if (pr.length) o.practice = pr;
  sections.push(o);
});
process.stdout.write(JSON.stringify({ id, out: { chapter: g.chapter, intro: '', highYield: g.highYield, sections, deeper: [] }, kept, dropped, cases, secs: sections.length, all: g.sections.length }));
'''
open('/tmp/strip_shea.js', 'w').write(NODE)
tot = {'kept': 0, 'dropped': 0, 'secs': 0, 'all': 0, 'hy': 0}
files = []
for f in sorted(os.listdir(DST + '/content'), key=lambda x: [int(t) if t.isdigit() else t for t in re.split(r'(\d+)', x)]):
    m = re.match(r'guide-(ch\d+)\.js$', f)
    if not m: continue
    p = DST + '/content/' + f
    r = json.loads(subprocess.check_output(['node', '/tmp/strip_shea.js', DST + '/content', p]))
    for k in ('kept', 'dropped', 'secs', 'all'): tot[k] += r[k]
    hy = r['out']['highYield']; tot['hy'] += len(hy['mustKnow']) + len(hy['pitfalls']) + len(hy['phrases'])
    os.remove(p)
    nf = 'selfcheck-' + m.group(1) + '.js'; files.append((f, nf))
    with open(DST + '/content/' + nf, 'w') as o:
        o.write('/* PsychStudy Shea, Chapter %s: the chapter\'s high-yield box, its summarized cases and the "Practice this" links,\n'
                '   section by section. The study-guide text is not included. Based on Shea, Psychiatric Interviewing (3rd ed.). */\n' % m.group(1)[2:])
        o.write('window.TRAINER = window.TRAINER || { parts: {} };\nwindow.TRAINER.guides = window.TRAINER.guides || {};\n')
        o.write('window.TRAINER.guides.%s = %s;\n' % (r['id'], json.dumps(r['out'], ensure_ascii=False, indent=1)))
print('shea blocks kept', tot['kept'], 'dropped', tot['dropped'], '| sections kept', tot['secs'], 'of', tot['all'], '| high-yield items', tot['hy'])

def patch(path, pairs):
    s = open(path, encoding='utf8').read()
    for a, b, *n in pairs:
        cnt = s.count(a); want = n[0] if n else 1
        if cnt != want: sys.exit('PATCH FAIL %s: %r found %d, want %d' % (path, a[:70], cnt, want))
        s = s.replace(a, b)
    open(path, 'w', encoding='utf8').write(s)

A = DST + '/js/app.js'
patch(A, [
  ("Shea's index: chapters, study guides, glossary,", "Shea's index: chapters, high yield, cases, glossary,"),
  ("lib('#/learn', 'book', 'Study guides', plural(guideN, 'chapter', 'chapters'))", "lib('#/learn', 'book', 'High yield', plural(guideN, 'chapter', 'chapters'))"),
  ("head('Chapters', 'Read each chapter\\'s study guide, or review its key ideas, pocket card, and vocabulary.')",
   "head('Chapters', 'Each chapter\\'s high-yield points and cases, or a quick review of its key ideas, pocket card, and vocabulary.')"),
  ("'<span class=\"tag\">Study guide</span>'", "'<span class=\"tag\">High yield</span>'"),
  ("These chapters will appear here when their study guides are added.", "These chapters will appear here when they are added."),
  ("/* Chapter page: study guide, or quick review */", "/* Chapter page: high yield (with the chapter's cases and practice links), or quick review */"),
  ("(mode === 'guide' ? ' aria-current=\"page\"' : '') + '>Study guide</a>", "(mode === 'guide' ? ' aria-current=\"page\"' : '') + '>High yield</a>"),
  # the page: no intro, no "Go deeper"; a short line in their place; sections only when they have something
  ("      '<li><a href=\"#/learn/' + c.id + '/deeper\" data-toc=\"deeper\">Go deeper in the book</a></li>';", "      '';"),
  ("    var deeper = '<section class=\"guide-sec deeper\" id=\"sec-deeper\"><h2>Go deeper in the book</h2><p class=\"muted\">This guide is a companion to Shea’s chapter, not a replacement for it.</p><ul>' +\n      guide.deeper.map(function (d) { return '<li><strong>' + esc(d.title) + '.</strong> ' + richG(d.text) + '</li>'; }).join('') + '</ul></section>';",
   "    var deeper = guide.sections.length ? '' : '<p class=\"muted\">This chapter has no summarized cases or practice links. Its key ideas, pocket card and vocabulary are under Quick review.</p>';"),
  ("'<article class=\"guide-main\"><p class=\"guide-intro\">' + richG(guide.intro) + '</p>' + hyHtml + secs + deeper",
   "'<article class=\"guide-main\"><p class=\"guide-intro\">The chapter’s must-know points, pitfalls and words to use, then its cases and practice, section by section.</p>' + hyHtml + secs + deeper"),
  ("head('Bookmarks', 'Sections you have saved from the study guides. Saved in this browser only.')", "head('Bookmarks', 'Sections you have saved from the chapters. Saved in this browser only.')"),
  ("<p>Use the Bookmark button beside any study guide heading to save it here.</p>", "<p>Use the Bookmark button beside any section heading on a chapter’s High yield page to save it here.</p>"),
  ("'\">Open the Chapter ' + first.num + ' study guide</a>", "'\">Open Chapter ' + first.num + '</a>"),
  ("<p>Study-guide sections end with a <b>Sa Tagalog</b> card", "<p>Chapter sections end with a <b>Sa Tagalog</b> card"),
  ("<p>Content is drawn from study guides based on Shawn Christopher Shea,", "<p>Content is based on Shawn Christopher Shea,"),
  ("      '<h2>What\\'s next</h2><p>Study guides for Parts I and III are complete. Study guides for the Part II chapters (9 to 15) will be added chapter by chapter.</p>' +\n", ""),
  ("tag: guideFor(c.id) ? 'Guide' : ''", "tag: ''"),
  ("/* Shea's search index (v10 buildIndex): chapters, key ideas, glossary, practice, study-guide sections,", "/* Shea's search index (v10 buildIndex): chapters, key ideas, glossary, practice, chapter cases,"),
  ("add('Study guide', s.title, cw, tx.join(' '), '#/learn/' + c.id + '/' + s.id, 2);", "if (tx.join('').trim()) add('Case', s.title, cw, tx.join(' '), '#/learn/' + c.id + '/' + s.id, 2);"),
  ("navigator.serviceWorker.register('sw.js')", "navigator.serviceWorker.register('../sw.js', { scope: '../' })"),
])

H = DST + '/index.html'
patch(H, [
  ('  <title>Shea Trainer</title>', '  <script src="../js/ps-bridge.js" data-prefix="sheatrainer:v1:" data-book="shea"></script>\n  <title>Shea · PsychStudy</title>'),
  ('href="manifest.webmanifest"', 'href="../manifest.webmanifest"'),
  ('<script src="js/skins.js"></script>', '<script src="js/skins.js"></script>\n<script src="../js/ps-schemes.js"></script>'),
  ('aria-label="Shea Trainer, home"', 'aria-label="PsychStudy Shea, home"'),
  ('<span class="brand__name">Shea<span class="brand__long"> Trainer</span> <span class="brand__sub">Psychiatric Interviewing practice</span></span>', '<span class="brand__name">Shea <span class="brand__sub">PsychStudy</span></span>'),
  ('Shea Trainer needs JavaScript', 'PsychStudy Shea needs JavaScript'),
  ('<!-- Content (window.TRAINER), unchanged from v10. Add new parts or study guides here, before js/app.js. -->', '<!-- Content (window.TRAINER). The selfcheck-chN files hold each chapter\'s high-yield box, cases and practice links (no study-guide text). -->'),
])
s = open(H).read()
for f, nf in files:
    a = '<script src="content/%s"></script>' % f
    if s.count(a) != 1: sys.exit('index.html missing ' + a)
    s = s.replace(a, '<script src="content/%s"></script>' % nf)
s = re.sub(r'<meta name="description" content="[^"]*">', '<meta name="description" content="PsychStudy Shea: high-yield points, chapter cases, response practice, simulated interviews, technique drills, quizzes and flashcards based on Shea\'s Psychiatric Interviewing.">', s, count=1)
s = s.replace('href="icons/', 'href="../icons/').replace('src="icons/', 'src="../icons/')
open(H, 'w').write(s)
assert 'guide-ch' not in s

s = open(DST + '/data/app-meta.js').read()
s = re.sub(r"name: '[^']*'", "name: 'PsychStudy Shea'", s, count=1)
s = re.sub(r"repo: '[^']*'", "repo: 'PsychStudy'", s, count=1)
s = re.sub(r"version: '[^']*'", "version: '12.0.0'", s, count=1)
open(DST + '/data/app-meta.js', 'w').write(s)
open(DST + '/data/changelog.js', 'w').write('''/* What's new in the Shea section of PsychStudy. Newest entry FIRST. Versions continue the Shea Trainer's numbering
   so the unseen badge keeps working for people who used that app. */
window.APP_CHANGELOG = [
  {
    version: '12.0.0',
    date: '2026-12-16',
    title: 'Shea is now part of PsychStudy',
    items: [
      { type: 'feature', text: 'Every chapter’s high-yield box (must know, common pitfalls, words to use), its summarized cases and its practice links, inside PsychStudy.' },
      { type: 'feature', text: 'Quick review, response practice, chapter quizzes, simulated interviews, technique drills, flashcards and everything Sa Tagalog come too.' },
      { type: 'update', text: 'Your Shea progress carries over: answered practice, quiz scores, flashcard schedule, bookmarks and settings are shared with the Shea Trainer on this device.' }
    ]
  }
];
''')
print('done')
