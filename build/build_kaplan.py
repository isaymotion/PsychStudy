"""Copy KaplanStudy into PsychStudy/kaplan without the study guides.
Each data/chNN/guide.js is replaced by a self-check scaffold: part and section titles, the chapter-case
blocks and the post-publication update blocks only (no study-guide prose, intro or objectives)."""
import os as _os; WORK = _os.environ.get("PS_WORK", "/home/claude")
import json, os, re, shutil, subprocess, sys
SRC = WORK + '/src/KaplanStudy'; DST = WORK + '/PsychStudy/kaplan'
if os.path.exists(DST): shutil.rmtree(DST)
skip_top = {'.git', 'sw.js', 'manifest.webmanifest', 'icons', 'README.md', 'tools', '.nojekyll', 'offline-files.json'}   # offline-files.json: the standalone app's Offline copy list; js/offline.js turns itself off beside ps-bridge.js
shutil.copytree(SRC, DST, ignore=lambda d, names: [n for n in names if d == SRC and n in skip_top])

# ---- 1. guide.js -> self-check scaffold
NODE = r'''
global.window = global; global.KS = { add: function (id, k, v) { global.OUT = { id: id, k: k, v: v }; } };
eval(require('fs').readFileSync(process.argv[2], 'utf8'));
var g = OUT.v, keep = { 'case': 1, 'update': 1 }, kept = 0, dropped = 0;
var parts = (g.parts || []).map(function (pt) {
  return { title: pt.title, sections: pt.sections.map(function (s) {
    var b = s.blocks.filter(function (x) { if (keep[x.type]) { kept++; return true; } dropped++; return false; });
    return { id: s.id, title: s.title, blocks: b };
  }) };
});
process.stdout.write(JSON.stringify({ id: OUT.id, parts: parts, kept: kept, dropped: dropped }));
'''
open('/tmp/strip.js', 'w').write(NODE)
tot_k = tot_d = 0
for ch in sorted(os.listdir(DST + '/data')):
    p = DST + '/data/' + ch + '/guide.js'
    if not os.path.isfile(p): continue
    r = json.loads(subprocess.check_output(['node', '/tmp/strip.js', p]))
    tot_k += r['kept']; tot_d += r['dropped']
    os.remove(p)
    with open(DST + '/data/' + ch + '/selfcheck.js', 'w') as f:
        f.write('/* Self-check scaffold for PsychStudy: section titles, chapter cases and post-publication updates only.\n'
                '   The study-guide text is not included. Check-yourself questions and visual summaries come from learning.js.\n'
                '   Source: Kaplan & Sadock\'s Synopsis of Psychiatry, 12th ed. */\n')
        f.write('KS.add(%s, "guide", %s);\n' % (json.dumps(r['id']), json.dumps({'parts': r['parts']}, ensure_ascii=False, indent=1)))
print('blocks kept', tot_k, 'dropped', tot_d)

def patch(path, pairs):
    s = open(path, encoding='utf8').read()
    for a, b, *n in pairs:
        cnt = s.count(a); want = n[0] if n else 1
        if cnt != want: sys.exit('PATCH FAIL %s: %r found %d, want %d' % (path, a[:70], cnt, want))
        s = s.replace(a, b)
    open(path, 'w', encoding='utf8').write(s)

# ---- 2. chapter registry: load selfcheck instead of guide
s = open(DST + '/data/chapters.js').read()
n = len(re.findall(r"files: \['guide',\s*", s)); s = re.sub(r"files: \['guide',\s*", "files: ['selfcheck', ", s)
open(DST + '/data/chapters.js', 'w').write(s); print('chapters patched', n)

A = DST + '/js/app.js'
patch(A, [
  ("    { key: 'guide', label: 'Study guide', short: 'Study guide', css: 'guide', blurb: 'The whole chapter, organized for learning.' },\n    { key: 'high-yield', label: 'High yield', short: 'High yield', css: 'hy', blurb: 'The facts exams and boards keep returning to.' },",
   "    { key: 'high-yield', label: 'High yield', short: 'High yield', css: 'hy', blurb: 'The facts exams and boards keep returning to.' },\n    { key: 'guide', label: 'Self-check', short: 'Self-check', css: 'guide', blurb: 'Check-yourself questions, chapter cases, visual summaries.' },"),
  ("var mode = p[2] || 'guide';", "var mode = p[2] || 'high-yield';"),
  ("'<a class=\"btn btn--solid\" href=\"#/c/' + focus.id + '/guide\">Start Chapter '", "'<a class=\"btn btn--solid\" href=\"#/c/' + focus.id + '/high-yield\">Start Chapter '"),
  ("var contHref = lastCh ? last.hash : '#/c/' + focus.id + '/guide';", "var contHref = lastCh ? last.hash : '#/c/' + focus.id + '/high-yield';"),
  ("<h2 class=\"cont__t\"><a href=\"#/c/' + focus.id + '/guide\">", "<h2 class=\"cont__t\"><a href=\"#/c/' + focus.id + '/high-yield\">"),
  ("'<li><a class=\"chapter-row\" href=\"#/c/' + ch.id + '/guide\">'", "'<li><a class=\"chapter-row\" href=\"#/c/' + ch.id + '/high-yield\">'"),
  ("'<b> guide sections</span>", "'<b> self-check questions</span>", 0),
  ("<span><b>' + sectionCount(ch) + '</b> guide sections</span>", "<span><b>' + checkCount(ch) + '</b> self-check questions</span>"),
  ("  function sectionCount(ch) {", "  function checkCount(ch) { var n = 0, c = (ch.learning && ch.learning.checks) || {}; for (var k in c) n += c[k].length; return n; }\n  function sectionCount(ch) {"),
  ("'<div><h3>Read the study guide</h3><p>Work through it once, end to end. Tap any dotted term for its definition from the book’s glossary.</p></div>'",
   "'<div><h3>Start with high yield</h3><p>Read the chapter’s high-yield list once, end to end. Tap any dotted term for its definition from the book’s glossary.</p></div>'"),
  # self-check page: no intro, objectives or read-aloud; skip sections with nothing to practise
  ("    var intro = '<p class=\"reading__intro\">' + fmt(g.intro) + '</p>' +\n      chapterTools(ch) +",
   "    var intro = '<p class=\"reading__intro\">Check-yourself questions, the chapter’s cases and visual summaries, section by section. Answer in your head, then open each question to check.</p>' +\n      chapterTools(ch) +"),
  ("          n++;\n          return '<section class=\"g-sec\" id=\"' + s.id + '\" aria-labelledby=\"' + s.id + '-h\"><div class=\"g-sec__head\"><h3 id=\"' + s.id + '-h\"><span class=\"g-n\">' + ch.number + '.' + n + '</span><span>' + esc(s.title).replace(/\\//g, '/<wbr>') + '</span></h3>' + listenBtn(s.id) + ribbonBtn(ch.id, s) + '</div>' +",
   "          n++;\n          if (!s.blocks.length && !checksFor(ch, s.id).length) return '';\n          return '<section class=\"g-sec\" id=\"' + s.id + '\" aria-labelledby=\"' + s.id + '-h\"><div class=\"g-sec__head\"><h3 id=\"' + s.id + '-h\"><span class=\"g-n\">' + ch.number + '.' + n + '</span><span>' + esc(s.title).replace(/\\//g, '/<wbr>') + '</span></h3>' + ribbonBtn(ch.id, s) + '</div>' +"),
  ("document.title = 'Ch ' + ch.number + ' study guide — Kaplan Study';", "document.title = 'Ch ' + ch.number + ' self-check — PsychStudy Kaplan';"),
  # look-alikes: drop the links into study-guide sections
  ("      (c.links && c.links.length ? '<section class=\"cmp-links\"><h2>Read more in the study guides</h2><ul>'", "      (false ? '<section class=\"cmp-links\"><h2>Read more in the study guides</h2><ul>'"),
  ("' across the study guides'", "' across the self-check pages'"),
  ("'Tap the ribbon on any study-guide section to save it here'", "'Tap the ribbon on any self-check section to save it here'"),
  ("<p>Tap the ribbon beside any section title in a study guide to save it here.</p>", "<p>Tap the ribbon beside any section title on a self-check page to save it here.</p>"),
  ("<p>Study-guide sections you marked with the ribbon, in book order.", "<p>Self-check sections you marked with the ribbon, in book order."),
  ("<a href=\"#/c/' + it.ch.id + '/guide\" target=\"_blank\" rel=\"noopener\">Study guide</a>", "<a href=\"#/c/' + it.ch.id + '/guide\" target=\"_blank\" rel=\"noopener\">Self-check</a>", 2),
  (">Open this study-guide section</a>", ">Open this self-check section</a>"),
  ("    guide: { label: 'Study guide', css: 'guide' },", "    guide: { label: 'Self-check', css: 'guide' },"),
  ("[['all', 'All'], ['drugs', 'Drugs'], ['guide', 'Study guide'],", "[['all', 'All'], ['drugs', 'Drugs'], ['guide', 'Self-check'],"),
  ("'Type in the search box above to search every study guide, high-yield list, flashcard and glossary term.'", "'Type in the search box above to search every high-yield list, self-check page, flashcard and glossary term.'"),
  ("    chapter: 'The textbook cases summarized in each study guide. Reveal shows the teaching point.',", "    chapter: 'The textbook cases from each chapter. Reveal shows the teaching point.',"),
  ("navigator.serviceWorker.register('sw.js')", "navigator.serviceWorker.register('../sw.js', { scope: '../' })"),
])
# pre/post-test advice and other guide links: point to high yield / self-check
s = open(A).read()
s = s.replace("'Read the study guide next, paying attention to the topics you missed below, then take the post-test.'", "'Work through the high-yield list and the self-check page next, paying attention to the topics you missed below, then take the post-test.'")
s = s.replace('href="#/c/\' + c.id + \'/guide">Open the study ', 'href="#/c/\' + c.id + \'/high-yield">Open the high-yield list ')
s = s.replace(" + '/guide\">Chapter ' + t.ch.number + ' guide</a>", " + '/guide\">Chapter ' + t.ch.number + ' self-check</a>")
s = s.replace("— Kaplan Study'", "— PsychStudy Kaplan'")
open(A, 'w').write(s)

patch(DST + '/js/bee.js', [("'/guide\">Ch '", "'/high-yield\">Ch '")])
patch(DST + '/js/tools.js', [("'<p class=\"tl-rel\">In the study guides: '", "'<p class=\"tl-rel\">Related chapters: '"), ("'/guide\">Chapter ' + c.number", "'/high-yield\">Chapter ' + c.number")])
patch(DST + '/js/drugs.js', [
  ("'/guide\">Chapter ' + esc(ch.number) + ' study guide</a>'", "'/high-yield\">Chapter ' + esc(ch.number) + ' high yield</a>'"),
  ("'<a href=\"#/c/' + ch.id + '/guide/' + d.sec + '\">Read Chapter '", "'<a href=\"#/c/' + ch.id + '/high-yield\">Chapter '"),
  ("gathered from the study guides and drug pages.", "gathered from the chapters and drug pages."),
])
print('patched')

# ---- 3. page shell: PsychStudy bridge, schemes, icons, manifest, names
patch(DST + '/index.html', [
  ('  <title>Kaplan Study</title>', '  <script src="../js/ps-bridge.js" data-prefix="ks:v1:" data-book="kaplan"></script>\n  <title>Kaplan · PsychStudy</title>'),
  ("Chapter-by-chapter study guides, high-yield reviews and flashcards for psychiatry residents, built from Kaplan & Sadock's Synopsis of Psychiatry, 12th edition.",
   "PsychStudy Kaplan: high-yield reviews, flashcards, board-style questions and study tools for psychiatry residents, built from Kaplan & Sadock's Synopsis of Psychiatry, 12th edition."),
  ('href="manifest.webmanifest"', 'href="../manifest.webmanifest"'),
  ('<script src="js/skins.js"></script>', '<script src="js/skins.js"></script>\n<script src="../js/ps-schemes.js"></script>'),
])
s = open(DST + '/index.html').read()
s = s.replace('href="icons/', 'href="../icons/').replace('src="icons/', 'src="../icons/')
s = s.replace('Kaplan<span class="brand__long"> Study</span> <span class="brand__sub" data-i18n="brand.tagline">Synopsis of Psychiatry companion</span>',
              'Kaplan <span class="brand__sub">PsychStudy</span>')
open(DST + '/index.html', 'w').write(s)
patch(A, [("'<p>Study guides, high-yield reviews and flashcards for psychiatry residents, built chapter by chapter from Kaplan &amp; Sadock’s Synopsis of Psychiatry, 12th edition.",
           "'<p>The Kaplan section of PsychStudy: high-yield reviews, flashcards, board-style questions and study tools for psychiatry residents, built chapter by chapter from Kaplan &amp; Sadock’s Synopsis of Psychiatry, 12th edition.")])
s = open(DST + '/data/app-meta.js').read()
s = re.sub(r"name: '[^']*'", "name: 'PsychStudy Kaplan'", s, 1)
s = re.sub(r"tagline: '[^']*'", "tagline: 'Kaplan & Sadock’s Synopsis of Psychiatry, 12th ed.'", s, 1)
s = re.sub(r"repo: '[^']*'", "repo: 'PsychStudy'", s, 1)
open(DST + '/data/app-meta.js', 'w').write(s)
print('shell patched')

# ---- 4. What's new for the Kaplan section (the old app history mentioned the study guides)
open(DST + '/data/changelog.js', 'w').write('''/* What's new in the Kaplan section of PsychStudy. Newest entry FIRST. Same format as Kaplan Study's changelog;
   versions continue Kaplan Study's numbering so the unseen badge keeps working for people who used that app. */
window.APP_CHANGELOG = [
  {
    version: '91.0.0',
    date: '2026-12-16',
    title: 'Kaplan is now part of PsychStudy',
    items: [
      { type: 'feature', text: 'Every Kaplan chapter’s high-yield list, flashcard decks, clinical cases, exam, Quiz Bee prep, look-alikes, drugs, glossary, diagnostic helpers, clinical tools, post-publication updates, mistakes, weak topics and teaching mode, inside PsychStudy.' },
      { type: 'feature', text: 'New Self-check page per chapter: the check-yourself questions, the chapter’s cases, visual summaries and post-publication updates, section by section.' },
      { type: 'update', text: 'Your Kaplan Study progress carries over: flashcard schedule, mistakes, exams and settings are shared with the Kaplan Study app on this device.' },
      { type: 'update', text: 'One colour scheme, theme and text size for all of PsychStudy (Aa). The house button in the top bar goes back to the PsychStudy home.' }
    ]
  }
];
''')
s = open(DST + '/data/app-meta.js').read()
s = re.sub(r"version: '[^']*'", "version: '91.0.0'", s, count=1)
open(DST + '/data/app-meta.js', 'w').write(s)
print('changelog written')

# ---- 5. section menu on the Self-check page lists only sections with something to practise
patch(A, [("        n++;\n        return '<li><a href=\"#/c/' + ch.id + '/guide/' + s.id",
           "        n++;\n        if (!s.blocks.length && !checksFor(ch, s.id).length) return '';\n        return '<li><a href=\"#/c/' + ch.id + '/guide/' + s.id")])
print('toc patched')
