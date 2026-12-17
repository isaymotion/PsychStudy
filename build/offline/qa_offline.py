"""Offline copy panel QA, per app: panel renders, Remove keeps the audio (KEEP) cache, Download saves every listed file,
status after reload says Saved, and the app opens offline. Usage: python3 qa_offline.py <repo> [<repo> ...]
Apps are served from http://127.0.0.1:8765/apps/<repo>/ (python3 -m http.server 8765 in /home/claude)."""
import json, os, sys
from playwright.sync_api import sync_playwright
BASE = 'http://localhost:8765/apps/'
OUT = '/home/claude/qa/offline'; os.makedirs(OUT, exist_ok=True)
total = []; errs = []
PRE = {'MemorablePsychiatry': "document.querySelector('[data-action=about]').click()", 'ScripturePaws': "document.getElementById('settingsBtn').click()"}   # apps whose panel sits in an About / Settings view
def pre(pg, app):
    if app in PRE: pg.wait_for_timeout(800); pg.evaluate(PRE[app]); pg.wait_for_timeout(400)
def ok(app, name, cond, extra=''):
    total.append(bool(cond)); print(('PASS ' if cond else 'FAIL ') + app + ': ' + name + (' ' + str(extra) if extra and not cond else ''))
def state(pg): return pg.evaluate("(document.getElementById('off-state')||{}).textContent||''")
with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for app in sys.argv[1:]:
        lst = json.load(open('/home/claude/apps/%s/offline-files.json' % app))
        ctx = br.new_context(viewport={'width': 390, 'height': 844})
        ctx.route('**/fonts.g*/**', lambda r: r.abort())
        pg = ctx.new_page(); e = []
        pg.on('pageerror', lambda x, e=e: e.append(str(x)))
        pg.on('dialog', lambda d: d.accept())
        pg.on('console', lambda m, app=app: print('  console:', app, m.text) if 'offline:' in m.text else None)
        url = BASE + app + '/'
        pg.goto('http://localhost:8765/offline/')   # same origin, outside the app: seed another app's cache
        pg.evaluate("caches.open('zz-other-app-1.0.0').then(c=>c.put('/zz/x.js', new Response('x')))")
        pg.goto(url); pre(pg, app)
        try: pg.wait_for_function("navigator.serviceWorker && navigator.serviceWorker.controller || false", timeout=8000)
        except Exception: pg.reload(); pg.wait_for_timeout(1500); pre(pg, app)
        pg.wait_for_function("(document.getElementById('off-state')||{}).textContent && document.getElementById('off-state').textContent!=='Checking…'", timeout=15000)
        ok(app, 'panel shows a status', bool(state(pg)), state(pg))
        ok(app, 'panel sits after the backup panel', pg.evaluate("(()=>{const b=document.getElementById('backup'),o=document.getElementById('offline');return !!o&&(!b||b.nextElementSibling===o)})()"))
        keep = lst.get('keep') or []
        if keep:
            pg.evaluate("k=>caches.open(k).then(c=>c.put('audio/0000000000000000.mp3', new Response('x')))", keep[0])
        if pg.is_visible('#off-del'):
            pg.click('#off-del'); pg.wait_for_timeout(600)
            ok(app, 'Remove: shows removed', 'removed' in state(pg), state(pg))
        if keep:
            ok(app, 'Remove kept the audio cache ' + keep[0], pg.evaluate("k=>caches.has(k)", keep[0]))
        pg.wait_for_selector('#off-get', state='visible', timeout=5000)
        pg.click('#off-get')
        pg.wait_for_function("/^Done|could not/.test(document.getElementById('off-state').textContent)", timeout=240000)
        ok(app, 'Download finishes', state(pg).startswith('Done'), state(pg))
        n = pg.evaluate("l=>caches.open(l.cache).then(c=>Promise.all(l.files.map(f=>c.match(f[0]).then(r=>!!r)))).then(a=>a.filter(Boolean).length)", lst)
        ok(app, 'all %d files in %s' % (len(lst['files']), lst['cache']), n == len(lst['files']), n)
        pg.goto('about:blank'); pg.goto(url); pre(pg, app); pg.wait_for_timeout(1500)
        pg.wait_for_function("document.getElementById('off-state') && /Saved|Partly|Not saved|update/.test(document.getElementById('off-state').textContent)", timeout=15000)
        ok(app, 'after reload: Saved', state(pg).startswith('Saved on this device'), state(pg))
        if lst.get('audioSeparate'): ok(app, 'audio note shown', pg.is_visible('#off-audio'))
        pg.evaluate("document.getElementById('offline').scrollIntoView()"); pg.wait_for_timeout(200)
        pg.screenshot(path='%s/%s.png' % (OUT, app))
        ctx.set_offline(True)
        pg.goto('about:blank'); pg.goto(url); pg.wait_for_timeout(2500); pre(pg, app)
        ok(app, 'opens offline', pg.evaluate("!!document.querySelector('main') && document.body.innerText.length>200"))
        ok(app, 'offline status', 'offline' in state(pg), state(pg))
        ok(app, 'another app\'s cache survived', pg.evaluate("caches.has('zz-other-app-1.0.0')"))
        ok(app, 'no JS errors', not e, e[:2])
        ctx.close()
    br.close()
print('checks', sum(total), 'of', len(total))
