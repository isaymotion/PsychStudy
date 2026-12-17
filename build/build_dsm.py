"""Copy DSMVapp into PsychStudy/dsm without the study guides.
Each data/chNN/guide.js becomes selfcheck.js: part and section titles (with manual pages) plus the chapter's case and
update blocks only. No study-guide prose, criteria paraphrases, tables, intro or objectives. The chapter mode keeps the
data key and route `guide` but is labelled "Cases & updates"; high yield becomes the chapter's default page.
Links to Stahl now open the Stahl section of PsychStudy."""
import os as _os; WORK = _os.environ.get("PS_WORK", "/home/claude")
import json, os, re, shutil, subprocess, sys
SRC = WORK + '/src/DSMVapp'; DST = WORK + '/PsychStudy/dsm'
if os.path.exists(DST): shutil.rmtree(DST)
skip_top = {'.git', 'sw.js', 'manifest.webmanifest', 'icons', 'README.md', 'tools', '.nojekyll', 'offline-files.json'}   # offline-files.json: the standalone app's Offline copy list; js/offline.js turns itself off beside ps-bridge.js
shutil.copytree(SRC, DST, ignore=lambda d, names: [n for n in names if d == SRC and n in skip_top])

NODE = r'''
global.window = global; global.SP = { add: function (id, k, v) { global.OUT = { id: id, k: k, v: v }; } };
eval(require('fs').readFileSync(process.argv[2], 'utf8'));
var g = OUT.v, keep = { 'case': 1, 'update': 1 }, kept = 0, dropped = 0;
var parts = (g.parts || []).map(function (pt) {
  return { title: pt.title, sections: pt.sections.map(function (s) {
    var b = s.blocks.filter(function (x) { if (keep[x.type]) { kept++; return true; } dropped++; return false; });
    var o = { id: s.id, title: s.title }; if (s.pages) o.pages = s.pages; o.blocks = b; return o;
  }) };
});
process.stdout.write(JSON.stringify({ id: OUT.id, parts: parts, kept: kept, dropped: dropped }));
'''
open('/tmp/strip_dsm.js', 'w').write(NODE)
tot_k = tot_d = 0
for ch in sorted(os.listdir(DST + '/data')):
    p = DST + '/data/' + ch + '/guide.js'
    if not os.path.isfile(p): continue
    r = json.loads(subprocess.check_output(['node', '/tmp/strip_dsm.js', p]))
    tot_k += r['kept']; tot_d += r['dropped']
    os.remove(p)
    with open(DST + '/data/' + ch + '/selfcheck.js', 'w') as f:
        f.write('/* Cases & updates scaffold for PsychStudy: section titles and manual pages, the chapter\'s clinical vignettes\n'
                '   and post-publication updates only. The study-guide text is not included. Source: DSM-5-TR (APA, 2022). */\n')
        f.write('SP.add(%s, "guide", %s);\n' % (json.dumps(r['id']), json.dumps({'parts': r['parts']}, ensure_ascii=False, indent=1)))
print('blocks kept', tot_k, 'dropped', tot_d)

def patch(path, pairs):
    s = open(path, encoding='utf8').read()
    for a, b, *n in pairs:
        cnt = s.count(a); want = n[0] if n else 1
        if cnt != want: sys.exit('PATCH FAIL %s: %r found %d, want %d' % (path, a[:70], cnt, want))
        s = s.replace(a, b)
    open(path, 'w', encoding='utf8').write(s)

patch(DST + '/data/chapters.js', [("SP.CHAPTER_FILES = ['guide', ", "SP.CHAPTER_FILES = ['selfcheck', ")])

A = DST + '/js/app.js'; HY = "/high-yield"
patch(A, [
  ("    { key: 'guide', label: 'Study guide', short: 'Study guide', css: 'guide', blurb: 'The whole chapter, explained and organized for learning.' },\n", ""),
  ("blurb: 'The must-know facts, with a printable PDF summary.' },\n", "blurb: 'The must-know facts, with a printable PDF summary.' },\n    { key: 'guide', label: 'Cases & updates', short: 'Cases & updates', css: 'guide', blurb: 'The chapter’s clinical vignettes and post-publication updates.' },\n"),
  ("var mode = p[2] || 'guide';", "var mode = p[2] || 'high-yield';"),
  ("(cur[2] || 'guide')", "(cur[2] || 'high-yield')", 2),
  ("location.replace('#/c/' + p[1] + '/guide');", "location.replace('#/c/' + p[1] + '" + HY + "');"),
  ("+ '/guide\">", "+ '" + HY + "\">", 4),
  ("'#/c/' + m.id + '/guide'", "'#/c/' + m.id + '" + HY + "'", 2),
  ("(modeBy(active) && !modeBy(active).deck ? active : 'guide')", "(modeBy(active) && !modeBy(active).deck ? active : 'high-yield')"),
  ("var contHref = lastCh ? last.hash : '#/c/' + focus.id + '/guide';", "var contHref = lastCh ? last.hash : '#/c/' + focus.id + '" + HY + "';"),
  ("(type === 'ch' ? '/guide' : '')", "(type === 'ch' ? '" + HY + "' : '')"),
  ("m.ready ? '<a class=\"ref-chip\" href=\"#/c/' + m.id + '/guide' + (ch.sec ? '/' + ch.sec : '') + '\">'", "m.ready ? '<a class=\"ref-chip\" href=\"#/c/' + m.id + '" + HY + "\">'"),
  ("var link = res.link ? '<a class=\"btn btn--solid\" href=\"#/c/' + res.link.ch + '/guide/' + res.link.sec + '\">Read: ' + esc(res.link.label) + '</a>' : '';",
   "var link = res.link ? '<a class=\"btn btn--solid\" href=\"#/c/' + res.link.ch + '" + HY + "\">Chapter high yield</a>' : '';"),
  ("<aside class=\"lib-side\"><h2>In the study guide</h2>", "<aside class=\"lib-side\"><h2>In the chapter</h2>"),
  # Cases & updates page
  ("  function tocHTML(ch) {\n    var n = 0;\n    return ch.guide.parts.map(function (pt) {\n      return '<p class=\"toc__part\">' + esc(pt.title) + '</p><ol>' + pt.sections.map(function (s) {\n        n++;\n",
   "  function tocHTML(ch) {\n    var n = 0;\n    return ch.guide.parts.map(function (pt) {\n      if (!pt.sections.some(function (s) { return s.blocks.length; })) { n += pt.sections.length; return ''; }\n      return '<p class=\"toc__part\">' + esc(pt.title) + '</p><ol>' + pt.sections.map(function (s) {\n        n++;\n        if (!s.blocks.length) return '';\n"),
  ("    var body = ch.guide.parts.map(function (pt, pi) {\n      return '<div class=\"g-part\"><p>Part ' + (pi + 1) + '</p><h2>' + esc(pt.title) + '</h2></div>' +\n        pt.sections.map(function (s) {\n          n++;\n",
   "    var body = ch.guide.parts.map(function (pt, pi) {\n      if (!pt.sections.some(function (s) { return s.blocks.length; })) { n += pt.sections.length; return ''; }\n      return '<div class=\"g-part\"><p>Part ' + (pi + 1) + '</p><h2>' + esc(pt.title) + '</h2></div>' +\n        pt.sections.map(function (s) {\n          n++;\n          if (!s.blocks.length) return '';\n"),
  ("s.title, 'Chapter ' + ch.number + ' study guide') + '</div>' +", "s.title, 'Chapter ' + ch.number + ' cases & updates') + '</div>' +"),
  ("    var intro = '<p class=\"reading__intro\">' + fmt(g.intro) + '</p>' +\n      (g.objectives ? '<div class=\"objectives\"><h2>By the end of this chapter you should be able to</h2><ul>' + g.objectives.map(function (o) { return '<li>' + fmt(o) + '</li>'; }).join('') + '</ul></div>' : '');",
   "    var intro = '<p class=\"reading__intro\">' + (sectionCount(ch) ? 'The chapter’s clinical vignettes and post-publication updates, section by section. Read each vignette, make the diagnosis, then compare with the teaching point.' : 'This chapter has no clinical vignettes or post-publication updates. Its high-yield list, cards, board vignettes and drills are in the chapter menu.') + '</p>';"),
  ("document.title = 'Ch ' + ch.number + ' study guide — ' + APP;", "document.title = 'Ch ' + ch.number + ' cases & updates — ' + APP;"),
  ("main.querySelectorAll('.reading__intro, .objectives, .g-sec')", "main.querySelectorAll('.g-sec')"),
  ("  function sectionCount(ch) { var n = 0; (ch.guide && ch.guide.parts || []).forEach(function (p) { n += p.sections.length; }); return n; }",
   "  function sectionCount(ch) { var n = 0; (ch.guide && ch.guide.parts || []).forEach(function (p) { p.sections.forEach(function (s) { n += s.blocks.length; }); }); return n; }"),
  ("<span><b>' + sectionCount(ch) + '</b> guide sections</span>", "<span><b>' + sectionCount(ch) + '</b> cases &amp; updates</span>"),
  # wording
  ("will appear here with its study guide, high-yield summary,", "will appear here with its high-yield summary,"),
  ("'<div><h3>Read the study guide</h3><p>Work through it once, end to end. Tap any dotted term for its definition, follow disorder links into the library, and bookmark sections you will revisit.</p></div>'",
   "'<div><h3>Start with high yield</h3><p>Read the chapter’s high-yield list once, end to end. Tap any dotted term for its definition and follow disorder links into the library.</p></div>'"),
  ("hint: 'Short vignettes from the study guides; reveal shows the teaching point.'", "hint: 'Short vignettes from each chapter; reveal shows the teaching point.'"),
  ("<p>Study-guide sections, disorders and diagnostic helpers you have bookmarked", "<p>Sections, disorders and diagnostic helpers you have bookmarked"),
  ("<p>Tap the ribbon beside any study-guide section, disorder page or diagnostic helper to keep it here.</p>", "<p>Tap the ribbon beside any section on a Cases &amp; updates page, disorder page or diagnostic helper to keep it here.</p>"),
  ("    guide: { label: 'Study guide', css: 'guide' },", "    guide: { label: 'Cases & updates', css: 'guide' },"),
  ("[['all', 'All'], ['guide', 'Study guide'],", "[['all', 'All'], ['guide', 'Cases & updates'],"),
  ("'Type in the search box above to search every study guide, high-yield list, card, question, library entry and glossary term.'",
   "'Type in the search box above to search every high-yield list, case, card, question, library entry and glossary term.'"),
  ("'<p>Study guides, high-yield summaries, criteria flashcards, board-style vignettes, diagnostic helpers and a disorder library for psychiatry residents,",
   "'<p>The DSM-5-TR section of PsychStudy: high-yield summaries, criteria flashcards, board-style vignettes, diagnostic helpers and a disorder library for psychiatry residents,"),
  ("var APP = META.name || 'DSM-5-TR Study Companion';", "var APP = META.name || 'PsychStudy DSM-5-TR';"),
  ("var STAHL = 'https://isaymotion.github.io/Stahl/#/';", "var STAHL = '../stahl/#/';   // the Stahl section of PsychStudy\n  function stahlPath(x) { return String(x).replace(/^(c\\/ch\\d+)\\/guide(\\/.*)?$/, '$1/high-yield'); }   // PsychStudy's Stahl has no study guide"),
  ("href=\"' + STAHL + esc(x[1]) + '\"", "href=\"' + STAHL + esc(stahlPath(x[1])) + '\""),
  ("'\" href=\"' + XREF_HREF[type] + id + (type === 'ch'", "'\" href=\"' + XREF_HREF[type] + (type === 'stahl' ? stahlPath(id) : id) + (type === 'ch'"),
  (" title=\"Opens the Stahl Study Companion\"", " title=\"Opens the Stahl section of PsychStudy\""),
  ("navigator.serviceWorker.register('sw.js')", "navigator.serviceWorker.register('../sw.js', { scope: '../' })"),
  ("linked back to the study guide.", "linked back to the chapters."),
  ("link to the Stahl Study Companion;", "link to the Stahl section of PsychStudy;"),
])
patch(DST + '/js/case.js', [("'Case from DSM-5-TR Study Companion'", "'Case from PsychStudy DSM-5-TR'")])
s = open(A, encoding='utf8').read(); n = s.count('target="_blank" rel="noopener">\' + esc(x[0'); print('app.js patched')

S = DST + '/js/study.js'
patch(S, [
  ("sub: 'Chapter ' + ch.number + ' study guide' };", "sub: 'Chapter ' + ch.number + ' cases & updates' };"),
  ("<p>Your own notes and highlighted passages from the study guides, newest first. To highlight, select text in any study-guide paragraph and tap <b>Highlight</b>;",
   "<p>Your own notes and highlighted passages from the Cases &amp; updates pages, newest first. To highlight, select text in any vignette and tap <b>Highlight</b>;"),
  ("<p>Open a study guide, select a sentence and tap Highlight,", "<p>Open a chapter’s Cases &amp; updates page, select a sentence and tap Highlight,"),
  ("'/guide\">Open a study guide</a>", "'/guide\">Open Cases &amp; updates</a>"),
  ("startReader(items, 'Ch ' + ch.number + ' study guide',", "startReader(items, 'Ch ' + ch.number + ' cases and updates',"),
])
P = DST + '/js/practice.js'
patch(P, [
  ("location.replace('#/c/' + ch.id + '/guide');", "location.replace('#/c/' + ch.id + '/high-yield');"),
  ("(t.sec ? ' <a class=\"trap__more\" href=\"#/c/' + ch.id + '/guide/' + t.sec + '\">In the guide</a>' : '')", "''"),
  ("(m.sec ? '<a href=\"#/c/' + x.ch.id + '/guide/' + m.sec + '\">Study guide</a>' : '') + ", ""),
])
patch(DST + '/js/pdf.js', [("/Creator (DSM-5-TR Study Companion)", "/Creator (PsychStudy DSM-5-TR)")])

patch(DST + '/index.html', [
  ('  <title>DSM-5-TR Study Companion</title>', '  <script src="../js/ps-bridge.js" data-prefix="dsm:v1:" data-book="dsm"></script>\n  <title>DSM-5-TR · PsychStudy</title>'),
  ('href="manifest.webmanifest"', 'href="../manifest.webmanifest"'),
  ('<script src="js/skins.js"></script>', '<script src="js/skins.js"></script>\n  <script src="../js/ps-schemes.js"></script>'),
  ('aria-label="DSM-5-TR Study Companion, home"', 'aria-label="PsychStudy DSM-5-TR, home"'),
  ('<span class="brand__name">DSM-5-TR <span class="brand__sub" data-i18n="brand.tagline">DSM-5-TR companion</span></span>', '<span class="brand__name">DSM-5-TR <span class="brand__sub">PsychStudy</span></span>'),
  ('DSM-5-TR Study Companion needs JavaScript', 'PsychStudy DSM-5-TR needs JavaScript'),
])
s = open(DST + '/index.html').read()
s = re.sub(r'<meta name="description" content="[^"]*">', '<meta name="description" content="PsychStudy DSM-5-TR: high-yield reviews, criteria and differential flashcards, board vignettes, diagnostic helpers and a disorder library for psychiatry residents, built from the DSM-5-TR.">', s, count=1)
s = s.replace('href="icons/', 'href="../icons/').replace('src="icons/', 'src="../icons/')
open(DST + '/index.html', 'w').write(s)
s = open(DST + '/data/app-meta.js').read()
s = re.sub(r"name: '[^']*'", "name: 'PsychStudy DSM-5-TR'", s, count=1)
s = re.sub(r"repo: '[^']*'", "repo: 'PsychStudy'", s, count=1)
s = re.sub(r"version: '[^']*'", "version: '61.0.0'", s, count=1)
open(DST + '/data/app-meta.js', 'w').write(s)
open(DST + '/data/changelog.js', 'w').write('''/* What's new in the DSM-5-TR section of PsychStudy. Newest entry FIRST. Same format as the DSM-5-TR Study
   Companion's changelog; versions continue its numbering so the unseen badge keeps working for people who used that app. */
window.APP_CHANGELOG = [
  {
    version: '61.0.0',
    date: '2026-12-16',
    title: 'DSM-5-TR is now part of PsychStudy',
    items: [
      { type: 'feature', text: 'Every DSM-5-TR chapter’s high-yield list and PDF, criteria, differential, clinical and case cards, board vignettes, drills, traps and mnemonics, inside PsychStudy, with exams, daily review, mistakes, teaching mode and notes.' },
      { type: 'feature', text: 'The library and tools come too: the disorder library with codes, diagnostic helpers, the diagnosis finder, start-from-the-complaint, timelines, assessments, the case presentation pack and the glossary.' },
      { type: 'feature', text: 'New Cases & updates page per chapter: the chapter’s clinical vignettes and post-publication updates, section by section. Library pages and helpers now point to the chapter’s high-yield list.' },
      { type: 'update', text: 'Stahl links in the treatment bridge now open the Stahl section of PsychStudy.' },
      { type: 'update', text: 'Your DSM-5-TR progress carries over: flashcard schedule, mistakes, exams, notes, bookmarks and settings are shared with the DSM-5-TR app on this device.' }
    ]
  }
];
''')
print('done')
