"""Copy Stahl into PsychStudy/stahl without the study guides.
Each data/chNN/guide.js becomes selfcheck.js: part and section titles (with book pages, so page chips still find
their chapter) plus the chapter's case, update and diagram blocks only. No study-guide prose, intro or objectives.
The chapter mode keeps the data key and route `guide` (so bookmarks and the app code keep working) but is labelled
"Cases & updates"; high yield becomes the chapter's default page."""
import os as _os; WORK = _os.environ.get("PS_WORK", "/home/claude")
import json, os, re, shutil, subprocess, sys
SRC = WORK + '/src/Stahl'; DST = WORK + '/PsychStudy/stahl'
if os.path.exists(DST): shutil.rmtree(DST)
skip_top = {'.git', 'sw.js', 'manifest.webmanifest', 'icons', 'README.md', 'tools', '.nojekyll', 'offline-files.json'}   # offline-files.json: the standalone app's Offline copy list; js/offline.js turns itself off beside ps-bridge.js
shutil.copytree(SRC, DST, ignore=lambda d, names: [n for n in names if d == SRC and n in skip_top])

# ---- 1. guide.js -> selfcheck.js
NODE = r'''
global.window = global; global.SP = { add: function (id, k, v) { global.OUT = { id: id, k: k, v: v }; } };
eval(require('fs').readFileSync(process.argv[2], 'utf8'));
var g = OUT.v, keep = { 'case': 1, 'update': 1, 'diagram': 1 }, kept = 0, dropped = 0;
var parts = (g.parts || []).map(function (pt) {
  return { title: pt.title, sections: pt.sections.map(function (s) {
    var b = s.blocks.filter(function (x) { if (keep[x.type]) { kept++; return true; } dropped++; return false; });
    var o = { id: s.id, title: s.title }; if (s.pages) o.pages = s.pages; o.blocks = b; return o;
  }) };
});
process.stdout.write(JSON.stringify({ id: OUT.id, parts: parts, kept: kept, dropped: dropped }));
'''
open('/tmp/strip_sp.js', 'w').write(NODE)
tot_k = tot_d = 0
for ch in sorted(os.listdir(DST + '/data')):
    p = DST + '/data/' + ch + '/guide.js'
    if not os.path.isfile(p): continue
    r = json.loads(subprocess.check_output(['node', '/tmp/strip_sp.js', p]))
    tot_k += r['kept']; tot_d += r['dropped']
    os.remove(p)
    with open(DST + '/data/' + ch + '/selfcheck.js', 'w') as f:
        f.write('/* Cases & updates scaffold for PsychStudy: section titles and book pages, the chapter\'s clinical vignettes,\n'
                '   interactive diagrams and post-publication updates only. The study-guide text is not included.\n'
                '   Source: Stahl\'s Essential Psychopharmacology, 5th ed. */\n')
        f.write('SP.add(%s, "guide", %s);\n' % (json.dumps(r['id']), json.dumps({'parts': r['parts']}, ensure_ascii=False, indent=1)))
print('blocks kept', tot_k, 'dropped', tot_d)

def patch(path, pairs):
    s = open(path, encoding='utf8').read()
    for a, b, *n in pairs:
        cnt = s.count(a); want = n[0] if n else 1
        if cnt != want: sys.exit('PATCH FAIL %s: %r found %d, want %d' % (path, a[:70], cnt, want))
        s = s.replace(a, b)
    open(path, 'w', encoding='utf8').write(s)

# ---- 2. chapter registry
patch(DST + '/data/chapters.js', [("SP.CHAPTER_FILES = ['guide', ", "SP.CHAPTER_FILES = ['selfcheck', ")])

A = DST + '/js/app.js'
HY = "/high-yield"
patch(A, [
  # mode order and label
  ("    { key: 'guide', label: 'Study guide', short: 'Study guide', css: 'guide', blurb: 'The whole chapter, explained and organized for learning.' },\n    { key: 'high-yield', label: 'High yield', short: 'High yield', css: 'hy', blurb: 'The must-know facts, with a printable PDF summary.' },",
   "    { key: 'high-yield', label: 'High yield', short: 'High yield', css: 'hy', blurb: 'The must-know facts, with a printable PDF summary.' },\n    { key: 'guide', label: 'Cases & updates', short: 'Cases & updates', css: 'guide', blurb: 'The chapter’s clinical vignettes, interactive diagrams and post-publication updates.' },"),
  ("var mode = p[2] || 'guide';", "var mode = p[2] || 'high-yield';"),
  ("(cur[2] || 'guide');", "(cur[2] || 'high-yield');"),
  # every chapter landing link goes to high yield
  ("+ '/guide\">", "+ '" + HY + "\">", 10),
  ("var href = m.ready ? '#/c/' + m.id + '/guide' : '#/soon/' + m.id;", "var href = m.ready ? '#/c/' + m.id + '" + HY + "' : '#/soon/' + m.id;"),
  ("(m.ready ? '#/c/' + m.id + '/guide' : '#/soon/' + m.id)", "(m.ready ? '#/c/' + m.id + '" + HY + "' : '#/soon/' + m.id)"),
  ("(modeBy(active) && !modeBy(active).deck ? active : 'guide')", "(modeBy(active) && !modeBy(active).deck ? active : 'high-yield')"),
  ("var contHref = lastCh ? last.hash : '#/c/' + focus.id + '/guide';", "var contHref = lastCh ? last.hash : '#/c/' + focus.id + '" + HY + "';"),
  ("(type === 'ch' ? '/guide' : '')", "(type === 'ch' ? '" + HY + "' : '')"),
  # page chips, library chapter chips, helper results: chapter high yield, no guide section
  ("    return '<a class=\"ref-chip pg-chip\" href=\"#/c/' + ch.id + '/guide' + (s ? '/' + s.id : '') + '\" title=\"Open the Chapter ' + m.number + ' study guide' + (s ? ': ' + esc(s.title) : '') + '\">' + esc(label) + '</a>';",
   "    return '<a class=\"ref-chip pg-chip\" href=\"#/c/' + ch.id + '" + HY + "\" title=\"Chapter ' + m.number + ' high yield' + (s ? ' (' + esc(s.title) + ')' : '') + '\">' + esc(label) + '</a>';"),
  ("m.ready ? '<a class=\"ref-chip\" href=\"#/c/' + m.id + '/guide' + (ch.sec ? '/' + ch.sec : '') + '\">'", "m.ready ? '<a class=\"ref-chip\" href=\"#/c/' + m.id + '" + HY + "\">'"),
  ("var link = res.link ? '<a class=\"btn btn--solid\" href=\"#/c/' + res.link.ch + '/guide/' + res.link.sec + '\">Read: ' + esc(res.link.label) + '</a>' : '';",
   "var link = res.link ? '<a class=\"btn btn--solid\" href=\"#/c/' + res.link.ch + '" + HY + "\">Chapter high yield</a>' : '';"),
  # Cases & updates page
  ("  function tocHTML(ch) {\n    var n = 0;\n    return ch.guide.parts.map(function (pt) {\n      return '<p class=\"toc__part\">' + esc(pt.title) + '</p><ol>' + pt.sections.map(function (s) {\n        n++;\n",
   "  function tocHTML(ch) {\n    var n = 0;\n    return ch.guide.parts.map(function (pt) {\n      if (!pt.sections.some(function (s) { return s.blocks.length; })) { n += pt.sections.length; return ''; }\n      return '<p class=\"toc__part\">' + esc(pt.title) + '</p><ol>' + pt.sections.map(function (s) {\n        n++;\n        if (!s.blocks.length) return '';\n"),
  ("    var body = ch.guide.parts.map(function (pt, pi) {\n      return '<div class=\"g-part\"><p>Part ' + (pi + 1) + '</p><h2>' + esc(pt.title) + '</h2></div>' +\n        pt.sections.map(function (s) {\n          n++;\n",
   "    var body = ch.guide.parts.map(function (pt, pi) {\n      if (!pt.sections.some(function (s) { return s.blocks.length; })) { n += pt.sections.length; return ''; }\n      return '<div class=\"g-part\"><p>Part ' + (pi + 1) + '</p><h2>' + esc(pt.title) + '</h2></div>' +\n        pt.sections.map(function (s) {\n          n++;\n          if (!s.blocks.length) return '';\n"),
  ("s.title, 'Chapter ' + ch.number + ' study guide') + '</div>' +", "s.title, 'Chapter ' + ch.number + ' cases & updates') + '</div>' +"),
  ("reportLink('Chapter ' + ch.number + ' study guide, '", "reportLink('Chapter ' + ch.number + ' cases & updates, '"),
  ("    var intro = '<p class=\"reading__intro\">' + fmt(g.intro) + '</p>' +\n      (g.objectives ? '<div class=\"objectives\"><h2>By the end of this chapter you should be able to</h2><ul>' + g.objectives.map(function (o) { return '<li>' + fmt(o) + '</li>'; }).join('') + '</ul></div>' : '');",
   "    var intro = '<p class=\"reading__intro\">' + (sectionCount(ch) ? 'The chapter’s clinical vignettes, interactive diagrams and post-publication updates, section by section. Read each vignette, decide what you would do, then compare with the teaching point.' : 'This chapter has no clinical vignettes, diagrams or post-publication updates. Its high-yield list, cards and board questions are in the chapter menu.') + '</p>';"),
  ("document.title = 'Ch ' + ch.number + ' study guide — Stahl Study Companion';", "document.title = 'Ch ' + ch.number + ' cases & updates — PsychStudy Stahl';"),
  ("main.querySelectorAll('.reading__intro, .objectives, .g-sec')", "main.querySelectorAll('.g-sec')"),
  ("  function sectionCount(ch) { var n = 0; (ch.guide && ch.guide.parts || []).forEach(function (p) { n += p.sections.length; }); return n; }",
   "  function sectionCount(ch) { var n = 0; (ch.guide && ch.guide.parts || []).forEach(function (p) { p.sections.forEach(function (s) { n += s.blocks.length; }); }); return n; }"),
  ("<span><b>' + sectionCount(ch) + '</b> guide sections</span>", "<span><b>' + sectionCount(ch) + '</b> cases, diagrams &amp; updates</span>"),
  # wording
  ("This chapter is being written and will appear here with its study guide, high-yield summary,", "This chapter is being written and will appear here with its high-yield summary,"),
  ("'<div><h3>Read the study guide</h3><p>Work through it once, end to end. Tap any dotted term for its definition, and follow drug and receptor links into the library.</p></div>'",
   "'<div><h3>Start with high yield</h3><p>Read the chapter’s high-yield list once, end to end. Tap any dotted term for its definition, and follow drug and receptor links into the library.</p></div>'"),
  ("'<a class=\"btn\" href=\"#/c/' + ch.id + '" + HY + "\">Read the chapter</a>", "'<a class=\"btn\" href=\"#/c/' + ch.id + '" + HY + "\">Chapter high yield</a>"),
  ("hint: 'Short vignettes from the study guides; reveal shows the teaching point.'", "hint: 'Short vignettes from each chapter; reveal shows the teaching point.'"),
  ("<p>Tap the ribbon beside any study-guide section or library entry to keep it here.</p>", "<p>Tap the ribbon beside any section on a Cases &amp; updates page or any library entry to keep it here.</p>"),
  ("They also appear inside the study guide, on drug and target pages,", "They also appear on the chapters’ Cases &amp; updates pages, on drug and target pages,"),
  ("Tap a page chip to open that chapter’s study guide.", "Tap a page chip to open that chapter’s high-yield list."),
  ("    guide: { label: 'Study guide', css: 'guide' },", "    guide: { label: 'Cases & updates', css: 'guide' },"),
  ("[['all', 'All'], ['guide', 'Study guide'],", "[['all', 'All'], ['guide', 'Cases & updates'],"),
  ("'Type in the search box above to search every study guide, high-yield list, card, question, library entry and glossary term.'",
   "'Type in the search box above to search every high-yield list, case, card, question, library entry and glossary term.'"),
  ("'<p>Study guides, high-yield summaries, flashcards, board-style questions and linked drug, neurotransmitter and receptor databases for psychiatry residents, built chapter by chapter from Stahl’s Essential Psychopharmacology, 5th edition (2021).",
   "'<p>The Stahl section of PsychStudy: high-yield summaries, flashcards, board-style questions and linked drug, neurotransmitter and receptor databases for psychiatry residents, built chapter by chapter from Stahl’s Essential Psychopharmacology, 5th edition (2021)."),
  ("var APP = META.name || 'Stahl Study Companion';", "var APP = META.name || 'PsychStudy Stahl';"),
  ("navigator.serviceWorker.register('sw.js')", "navigator.serviceWorker.register('../sw.js', { scope: '../' })"),
])
s = open(A, encoding='utf8').read()
n = s.count(" — Stahl Study Companion'"); s = s.replace(" — Stahl Study Companion'", " — PsychStudy Stahl'")
open(A, 'w', encoding='utf8').write(s); print('app.js patched; titles', n)

patch(DST + '/js/diagrams.js', [("bits.push('<a href=\"#/c/' + src.ch + '/guide/' + src.sec + '\">Chapter ' + chNum(src.ch) + ' study guide</a>');",
                                 "bits.push('<a href=\"#/c/' + src.ch + '/high-yield\">Chapter ' + chNum(src.ch) + ' high yield</a>');")])
patch(DST + '/js/pdf.js', [("/Creator (Stahl Study Companion)", "/Creator (PsychStudy Stahl)")])

# ---- 3. page shell
patch(DST + '/index.html', [
  ('  <title>Stahl Study Companion</title>', '  <script src="../js/ps-bridge.js" data-prefix="sp:v1:" data-book="stahl"></script>\n  <title>Stahl · PsychStudy</title>'),
  ("Chapter-by-chapter study guides, high-yield reviews, flashcards, board-style questions and drug, neurotransmitter and receptor databases",
   "PsychStudy Stahl: high-yield reviews, flashcards, board-style questions and drug, neurotransmitter and receptor databases"),
  ('href="manifest.webmanifest"', 'href="../manifest.webmanifest"'),
  ('<script src="js/skins.js"></script>', '<script src="js/skins.js"></script>\n  <script src="../js/ps-schemes.js"></script>'),
  ('aria-label="Stahl Study Companion, home"', 'aria-label="PsychStudy Stahl, home"'),
  ('<span class="brand__name">Stahl <span class="brand__sub" data-i18n="brand.tagline">Essential Psychopharmacology companion</span></span>',
   '<span class="brand__name">Stahl <span class="brand__sub">PsychStudy</span></span>'),
])
s = open(DST + '/index.html').read()
s = s.replace('href="icons/', 'href="../icons/').replace('src="icons/', 'src="../icons/')
open(DST + '/index.html', 'w').write(s)
s = open(DST + '/data/app-meta.js').read()
s = re.sub(r"name: '[^']*'", "name: 'PsychStudy Stahl'", s, 1)
s = re.sub(r"repo: '[^']*'", "repo: 'PsychStudy'", s, 1)
s = re.sub(r"version: '[^']*'", "version: '35.0.0'", s, 1)
open(DST + '/data/app-meta.js', 'w').write(s)
print('shell patched')

# ---- 4. What's new (the old history talks about the study guides)
open(DST + '/data/changelog.js', 'w').write('''/* What's new in the Stahl section of PsychStudy. Newest entry FIRST. Same format as the Stahl Study Companion's
   changelog; versions continue its numbering so the unseen badge keeps working for people who used that app. */
window.APP_CHANGELOG = [
  {
    version: '35.0.0',
    date: '2026-12-16',
    title: 'Stahl is now part of PsychStudy',
    items: [
      { type: 'feature', text: 'Every Stahl chapter’s high-yield list and PDF handout, five card decks, two-step vignettes, board questions, warm-up tests, topics, exams, daily review, mistakes, teaching mode, reasoning questions and diagrams, inside PsychStudy.' },
      { type: 'feature', text: 'The library comes too: drugs, receptors and targets, neurotransmitters, circuits, monitoring, the mechanism grid, cheat sheets, diagnostic helpers and the glossary.' },
      { type: 'feature', text: 'New Cases & updates page per chapter: the chapter’s clinical vignettes, interactive diagrams and post-publication updates, section by section. Page chips now open the chapter’s high-yield list.' },
      { type: 'update', text: 'Your Stahl progress carries over: flashcard schedule, mistakes, exams, bookmarks and settings are shared with the Stahl app on this device.' },
      { type: 'update', text: 'One colour scheme, theme and text size for all of PsychStudy (Aa). The house button in the top bar goes back to the PsychStudy home.' }
    ]
  }
];
''')
print('changelog written')
