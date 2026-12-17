"""Add the Offline copy panel (js/offline.js + offline-files.json) to one isaymotion app on the shared shell.
Exact-match edits with asserted counts; anything unexpected stops with a reason so that app can be done by hand.
Usage: python3 add_offline.py <app dir> <offline.js path> <YYYY-MM-DD>"""
import os, re, shutil, subprocess, sys

app, module, date = sys.argv[1], sys.argv[2], sys.argv[3]
HERE = os.path.dirname(os.path.abspath(__file__))
def P(*a): return os.path.join(app, *a)
def rd(p): return open(p, encoding='utf-8').read()
def wr(p, s): open(p, 'w', encoding='utf-8').write(s)
def stop(why): print('SKIP', os.path.basename(os.path.abspath(app)), '-', why); sys.exit(2)

for f in ('index.html', 'sw.js'):
    if not os.path.exists(P(f)): stop('no ' + f)
html, sw = rd(P('index.html')), rd(P('sw.js'))
if not re.search(r'''const PREFIX\s*=\s*["'][^"']+["']''', sw) or not re.search(r'''const VERSION\s*=\s*PREFIX\s*\+\s*["']\d+\.\d+\.\d+["']''', sw):
    stop("sw.js lacks PREFIX / VERSION = PREFIX + 'x.y.z'")
if html.count('</body>') != 1: stop('index.html </body> count %d' % html.count('</body>'))
if 'id="backup"' not in html and 'class="site-foot' not in html: stop('no footer backup panel to sit beside')
LIST = 'const CORE = [' if sw.count('const CORE = [') == 1 else ('const FILES = [' if sw.count('const FILES = [') == 1 else None)
if not LIST: stop('sw.js CORE / FILES list not found')
meta = P('data', 'app-meta.js')
if not os.path.exists(meta): stop('no data/app-meta.js')
m = rd(meta)
mv = re.search(r"version:\s*'(\d+)\.(\d+)\.(\d+)'", m)
sv = re.search(r'''const VERSION\s*=\s*PREFIX\s*\+\s*["'](\d+)\.(\d+)\.(\d+)["']''', sw)
if not mv: stop('no version in app-meta.js')
if mv.groups() != sv.groups(): stop('app-meta %s and sw.js %s disagree' % ('.'.join(mv.groups()), '.'.join(sv.groups())))
already = 'js/offline.js' in html
old = '.'.join(mv.groups())
new = '%s.%d.0' % (mv.group(1), int(mv.group(2)) + 1)

os.makedirs(P('js'), exist_ok=True)
shutil.copyfile(module, P('js', 'offline.js'))
if not already:
    html = html.replace('</body>', '<script src="js/offline.js" defer></script>\n</body>')
    wr(P('index.html'), html)
    sw = sw.replace(LIST, LIST + "'./js/offline.js', './offline-files.json', ", 1)
sw = re.sub(r'''(const VERSION\s*=\s*PREFIX\s*\+\s*["'])\d+\.\d+\.\d+(["'])''', r'\g<1>' + new + r'\2', sw, count=1)
wr(P('sw.js'), sw)
wr(meta, m.replace(mv.group(0), "version: '%s'" % new, 1))

cl = P('data', 'changelog.js'); note = ''
if os.path.exists(cl):
    c = rd(cl)
    if c.count('window.APP_CHANGELOG = [') == 1:
        entry = ("window.APP_CHANGELOG = [\n  {\n    version: '%s',\n    date: '%s',\n    title: 'Save the app for offline use',\n    items: [\n"
                 "      { type: 'feature', text: 'New Offline copy panel at the bottom of every page, under Back up your data: see whether the whole app is saved on this device, how big it is and whether an update is waiting, then download it (or remove it) in one tap. Once saved, the app opens with no signal.' }\n"
                 "    ]\n  },\n") % (new, date)
        wr(cl, c.replace('window.APP_CHANGELOG = [\n', entry, 1) if c.count('window.APP_CHANGELOG = [\n') == 1 else c.replace('window.APP_CHANGELOG = [', entry.rstrip('\n'), 1))
    else: note = ' (changelog format not recognised: add the What\'s new entry by hand)'
else: note = ' (no data/changelog.js)'
subprocess.check_call([sys.executable, os.path.join(HERE, 'make_offline_list.py'), app])
print('OK', os.path.basename(os.path.abspath(app)), old, '->', new + note)
