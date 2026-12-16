"""Record which MI guide blocks the app's non-guide features read (drills, write, pocket, roleplay, stages, progress).
Loads the ORIGINAL app (src/motivational) with Proxies on every block; prints JSON {ch: {secId: [blockIndex,...]}}.
Usage: python3 build/mi_usage.py > build/mi_usage.json"""
import asyncio, json, os
from playwright.async_api import async_playwright
import shutil
WORK = os.environ.get('PS_WORK', '/home/claude')
SRC = WORK + '/src/motivational'; PROBE = WORK + '/qa/mi_probe'
URL = os.environ.get('PS_URL', 'http://127.0.0.1:8765/PsychStudy/').replace('PsychStudy/', 'qa/mi_probe/')
def make_probe():   # copy of the original with the search index's section loop removed (it reads every block at load)
    if os.path.exists(PROBE): shutil.rmtree(PROBE)
    shutil.copytree(SRC, PROBE, ignore=shutil.ignore_patterns('.git', 'sw.js'))
    a = open(PROBE + '/js/app.js').read()
    old = "    c.sections.forEach(function (s) {\n      var text = s.blocks.map("
    assert a.count(old) == 1
    a = a.replace(old, "    [].forEach(function (s) {\n      var text = s.blocks.map(")
    a = a.replace("navigator.serviceWorker.register", "(function(){return new Promise(function(){})})")
    open(PROBE + '/js/app.js', 'w').write(a)
make_probe()
INIT = r"""
(function(){
  var seed = 1; Math.random = function(){ seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  window.__used = {}; window.__inspect = false;
  var arr = []; var push0 = arr.push;
  arr.push = function (c) {
    (c.sections || []).forEach(function (s, si) {
      s.blocks = s.blocks.map(function (b, bi) {
        return new Proxy(b, { get: function (o, k) {
          if (!window.__inspect && typeof k === 'string' && k !== 't' && o.t !== 'h3') {
            var key = c.id + '|' + s.id + '|' + bi; window.__used[key] = 1;
          }
          return o[k];
        } });
      });
    });
    return push0.call(this, c);
  };
  Object.defineProperty(window, 'MI_CHAPTERS', { configurable: true, get: function(){ return arr; }, set: function(v){ v.forEach(function(c){ arr.push(c); }); } });
})();
"""
async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await br.new_page()
        errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.add_init_script(INIT)
        await pg.goto(URL); await pg.wait_for_timeout(800)
        # serialise every QA global (pocket cards hold block references) and open the non-guide feature pages
        await pg.evaluate("""() => JSON.stringify([window.MI_DRILLS, window.MI_WRITES, window.MI_POCKET, window.MI_ROLEPLAY, typeof window.MI_PROGRESS === 'function' ? null : window.MI_PROGRESS])""")
        seen, queue = set(), ['#/']
        while queue and len(seen) < 400:
            h = queue.pop(0)
            if h in seen or '/guide' in h or h.startswith('#/search'): continue
            seen.add(h)
            await pg.evaluate("h => { location.hash = h; }", h); await pg.wait_for_timeout(60)
            links = await pg.evaluate("() => [...document.querySelectorAll('a[href^=\"#/\"]')].map(a => a.getAttribute('href'))")
            for l in links:
                if l not in seen and '/guide' not in l and not l.startswith('#/c/'): queue.append(l)
        used = await pg.evaluate("() => Object.keys(window.__used)")
        out = {}
        for k in used:
            ch, sec, bi = k.split('|'); out.setdefault(ch, {}).setdefault(sec, []).append(int(bi))
        for ch in out:
            for s in out[ch]: out[ch][s].sort()
        import sys
        print('pages', len(seen), 'blocks used', len(used), 'errors', errs, file=sys.stderr)
        print(json.dumps(out, indent=1, sort_keys=True))
        await br.close()
asyncio.run(main())
