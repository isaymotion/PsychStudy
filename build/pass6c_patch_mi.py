"""Pass 6c: MI Trainer top bar / Display sheet / More tab to the Dec 2026 navigation standard.
Exact-match replacements that assert their counts. Run once on a fresh clone of isaymotion/motivational."""
import sys, re
APP = sys.argv[1]
NAV = open(sys.argv[2]).read()

def patch(path, pairs):
    s = open(APP + '/' + path, encoding='utf-8').read()
    for old, new, n in pairs:
        c = s.count(old)
        assert c == n, (path, c, n, old[:80])
        s = s.replace(old, new)
    open(APP + '/' + path, 'w', encoding='utf-8').write(s)

ICO_DOTS = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><circle cx="5" cy="12" r="1.9"/><circle cx="12" cy="12" r="1.9"/><circle cx="19" cy="12" r="1.9"/></svg>'
SEARCH_BTN = ('    <button type="button" class="icon-btn search-btn" id="search-btn" aria-label="Search" data-i18n-attr="aria-label:search.label;title:search.label" title="Search" aria-controls="q">'
              '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15.5 15.5L20 20" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>\n')

# ---------- index.html ----------
s = open(APP + '/index.html', encoding='utf-8').read()
tab_old = re.search(r'<!-- Mobile bottom tab bar.*?</nav>', s, re.S).group(0)
def wrap_ico(m):
    a = m.group(0)
    a = re.sub(r'(<svg.*?</svg>)', r'<span class="tabbar__ico">\1</span>', a, count=1, flags=re.S)
    b = re.search(r'<span class="badge"[^>]*></span>', a)
    if b:   # badge sits on the icon pill
        a = a.replace(b.group(0), '').replace('</svg></span>', '</svg>' + b.group(0) + '</span>', 1)
    return a
tab_new = re.sub(r'<a href="#/[^"]*" data-tab="[^"]+">.*?</a>', wrap_ico, tab_old, flags=re.S)
menu_btn = re.search(r'<button type="button" id="tab-menu".*?</button>', tab_new, re.S).group(0)
tab_new = tab_new.replace(menu_btn, '<button type="button" id="tab-menu" data-tab="menu" aria-controls="sidenav" aria-expanded="false"><span class="tabbar__ico">'
                          + ICO_DOTS + '<span class="badge" data-badge="news" hidden></span></span><span data-i18n="menu.more">More</span></button>')
tab_new = tab_new.replace('<!-- Mobile bottom tab bar (shown <=999px): Home, Menu (opens the drawer), What\'s new, About -->',
                          '<!-- Mobile bottom tab bar (shown <=999px): Home, Chapters, Review, Exam, More (opens the menu as a bottom sheet on phones) -->')
assert tab_new.count('tabbar__ico') == 5, tab_new.count('tabbar__ico')
s = s.replace(tab_old, tab_new)
open(APP + '/index.html', 'w', encoding='utf-8').write(s)

patch('index.html', [
    ('      <div id="suggest" class="suggest" role="listbox" hidden></div>\n    </div>\n',
     '      <div id="suggest" class="suggest" role="listbox" hidden></div>\n      <button type="button" class="search__cancel" id="search-cancel" data-i18n="search.cancel">Cancel</button>\n    </div>\n' + SEARCH_BTN, 1),
    ('id="textSizeBtn" aria-label="Text size" data-i18n-attr="aria-label:textsize.title;title:textsize.title" aria-expanded="false" aria-controls="textSizePanel" title="Text size"',
     'id="textSizeBtn" aria-label="Display: text size, theme and colour" data-i18n-attr="aria-label:display.label;title:display.label" aria-expanded="false" aria-controls="textSizePanel" title="Display: text size, theme and colour"', 1),
])

# ---------- data/strings.js ----------
EN = ("    'display.title': 'Display',\n    'display.label': 'Display: text size, theme and colour',\n    'display.done': 'Done',\n"
      "    'menu.more': 'More',\n    'search.cancel': 'Cancel',\n    'more.display': 'Display',\n    'more.backup': 'Back up your data',\n")
TL = ("    'display.title': 'Display',\n    'display.label': 'Display: laki ng teksto, tema at kulay',\n    'display.done': 'Tapos na',\n"
      "    'menu.more': 'Iba pa',\n    'search.cancel': 'Kanselahin',\n    'more.display': 'Display',\n    'more.backup': 'I-back up ang data',\n")
patch('data/strings.js', [
    ("    'menu.main': 'Main menu',\n", "    'menu.main': 'Main menu',\n" + EN, 1),
    ("    'menu.main': 'Pangunahing menu',\n", "    'menu.main': 'Pangunahing menu',\n" + TL, 1),
])

# ---------- js/app.js ----------
patch('js/app.js', [
    # theme radios in the Display sheet follow the theme
    ("    var radios = document.querySelectorAll('input[name=\"theme\"]');   // the Theme segment on the About page\n",
     "    var radios = document.querySelectorAll('input[name=\"theme\"], input[name=\"panelTheme\"]');   // the Theme segment on the About page and in the Display sheet\n", 1),
    # Aa panel -> Display sheet (title + Done, Text size, Theme, colour picker)
    ("    panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', t('textsize.title'));\n",
     "    panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', t('display.title'));\n", 1),
    ("      panel.setAttribute('aria-label', t('textsize.title'));\n      panel.innerHTML = '<p class=\"text-size-panel__title\">' + esc(t('textsize.title')) + '</p><div class=\"seg\">' + TEXT_SIZES.map(function (z, i) {\n"
     "        return '<label><input type=\"radio\" name=\"textSize\" value=\"' + z[0] + '\"' + (cur === z[0] ? ' checked' : '') + '><span style=\"font-size:' + (0.82 + i * 0.1).toFixed(2) + 'rem\">' + esc(t(z[1])) + '</span></label>';\n"
     "      }).join('') + '</div>' + (window.Skins ? Skins.pickerHTML(t('skin.title')) : '');\n",
     "      panel.setAttribute('aria-label', t('display.title'));\n      var th = document.documentElement.getAttribute('data-theme') || 'auto';\n"
     "      panel.innerHTML = '<div class=\"sheet__grip\" aria-hidden=\"true\"></div><div class=\"sheet__head\"><h2 class=\"sheet__title\">' + esc(t('display.title')) + '</h2><button type=\"button\" class=\"btn sheet__done\" data-close-panel>' + esc(t('display.done')) + '</button></div>' +\n"
     "        '<p class=\"text-size-panel__title\">' + esc(t('textsize.title')) + '</p><div class=\"seg\">' + TEXT_SIZES.map(function (z, i) {\n"
     "        return '<label><input type=\"radio\" name=\"textSize\" value=\"' + z[0] + '\"' + (cur === z[0] ? ' checked' : '') + '><span style=\"font-size:' + (0.82 + i * 0.1).toFixed(2) + 'rem\">' + esc(t(z[1])) + '</span></label>';\n"
     "      }).join('') + '</div>' +\n"
     "        '<p class=\"text-size-panel__title\">' + esc(t('theme.title')) + '</p><div class=\"seg\">' + ['auto', 'light', 'dark'].map(function (m) {\n"
     "          return '<label><input type=\"radio\" name=\"panelTheme\" value=\"' + m + '\"' + (th === m ? ' checked' : '') + '><span>' + esc(t('theme.' + m)) + '</span></label>';\n"
     "        }).join('') + '</div>' + (window.Skins ? Skins.pickerHTML(t('skin.title')) : '');\n", 1),
    ("    btn.addEventListener('click', function (e) { e.stopPropagation(); if (panel.hidden) open(); else close(); });\n    panel.addEventListener('change', function (e) {\n",
     "    btn.addEventListener('click', function (e) { e.stopPropagation(); if (panel.hidden) open(); else close(); });\n"
     "    panel.addEventListener('click', function (e) { if (e.target.closest('[data-close-panel]')) { close(); btn.focus(); } });\n"
     "    panel.addEventListener('change', function (e) { if (e.target.name === 'panelTheme') setTheme(e.target.value); });\n"
     "    window.openDisplayPanel = function () { setTimeout(open, 0); };\n"
     "    panel.addEventListener('change', function (e) {\n", 1),
    # More group at the end of the menu
    ("    document.getElementById('sidenav-body').innerHTML = html;\n",
     "    html += '<div class=\"nav-group nav-group--more\"><ul>' +\n"
     "      '<li><button type=\"button\" class=\"nav-item\" data-more=\"display\"><span class=\"nav-item__aa\" aria-hidden=\"true\">A<small>A</small></span><span>' + esc(t('more.display')) + '</span></button></li>' +\n"
     "      '<li><button type=\"button\" class=\"nav-item\" data-more=\"backup\"><svg class=\"nav-ico\" viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M12 3v11m0 0l-4-4m4 4l4-4M5 15v3a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-3\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg><span>' + esc(t('more.backup')) + '</span></button></li>' +\n"
     "      '</ul></div>';\n"
     "    document.getElementById('sidenav-body').innerHTML = html;\n", 1),
    ("  sidenav.addEventListener('click', function (e) { var a = e.target.closest('a'); if (a && a.getAttribute('href') === location.hash) closeDrawer(); });\n",
     "  sidenav.addEventListener('click', function (e) {\n"
     "    var m = e.target.closest('[data-more]');\n"
     "    if (!m) return;\n"
     "    closeDrawer();\n"
     "    if (m.getAttribute('data-more') === 'display' && window.openDisplayPanel) window.openDisplayPanel();\n"
     "    if (m.getAttribute('data-more') === 'backup') { var bk = document.getElementById('backup'); if (bk) bk.scrollIntoView({ behavior: 'smooth', block: 'start' }); }\n"
     "  });\n"
     "  sidenav.addEventListener('click', function (e) { var a = e.target.closest('a'); if (a && a.getAttribute('href') === location.hash) closeDrawer(); });\n", 1),
    # phone search: the icon opens the field full screen
    ("  suggestBox.addEventListener('mousedown', function (e) { e.preventDefault(); });\n  qInput.addEventListener('blur', function () { setTimeout(closeSuggest, 120); });\n"
     "  document.addEventListener('keydown', function (e) {\n"
     "    if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && !(e.target.matches && e.target.matches('input, textarea, select'))) { e.preventDefault(); qInput.focus(); qInput.select(); }\n",
     "  suggestBox.addEventListener('mousedown', function (e) { e.preventDefault(); });\n"
     "  /* Phones: the search field lives behind the top bar's search icon and opens full screen */\n"
     "  function isPhone() { return window.matchMedia('(max-width: 720px)').matches; }\n"
     "  function openSearch() { document.body.classList.add('search-open'); qInput.focus(); if (qInput.value.trim()) openSuggest(qInput.value); }\n"
     "  function closeSearch() { document.body.classList.remove('search-open'); closeSuggest(); }\n"
     "  window.openSearch = function () { if (isPhone()) openSearch(); else { window.scrollTo(0, 0); qInput.focus(); qInput.select(); } };\n"
     "  var searchBtn = document.getElementById('search-btn'), searchCancel = document.getElementById('search-cancel');\n"
     "  if (searchBtn) searchBtn.addEventListener('click', function () { openSearch(); });\n"
     "  if (searchCancel) searchCancel.addEventListener('click', function () { qInput.value = ''; closeSearch(); if (searchBtn) searchBtn.focus(); });\n"
     "  qInput.addEventListener('keydown', function (e) { if (e.key === 'Escape' && document.body.classList.contains('search-open')) closeSearch(); });\n"
     "  window.addEventListener('hashchange', function () { if (document.body.classList.contains('search-open')) closeSearch(); });\n"
     "  qInput.addEventListener('blur', function () { setTimeout(closeSuggest, 120); });\n"
     "  document.addEventListener('keydown', function (e) {\n"
     "    if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && !(e.target.matches && e.target.matches('input, textarea, select'))) { e.preventDefault(); window.openSearch(); qInput.select(); }\n", 1),
])

# ---------- css/app.css ----------
css = open(APP + '/css/app.css', encoding='utf-8').read()
css = css.rstrip('\n') + '\n\n' + NAV.rstrip('\n').replace('  .brand__name{', '  .brand__sub{display:none}\n  .brand__name{', 1) + '\n'
open(APP + '/css/app.css', 'w', encoding='utf-8').write(css)
print('patched')
