# Pass 6c QA: MI Trainer nav refresh. Default URL = the ORIGINAL app at /src/motivational/; edit URL to /PsychStudy/mi/ to test the copy
# (there the top-bar order check reports the extra ps-home button as expected). Expects 'checks 62 of 62'.
"""Pass 6c QA: MI Trainer top bar / Display sheet / More tab, phone + tablet + desktop, light + dark.
Serves /home/claude via the running http.server (8765); app at /src/motivational/."""
import os
from playwright.sync_api import sync_playwright
URL = 'http://127.0.0.1:8765/src/motivational/'
OUT = '/home/claude/qa/p6c'; os.makedirs(OUT, exist_ok=True)
checks = []; errors = []
def ok(name, cond):
    checks.append((name, bool(cond))); print(('PASS ' if cond else 'FAIL ') + name)
def vis(pg, sel): return pg.evaluate("s=>{const e=document.querySelector(s);if(!e)return false;const r=e.getBoundingClientRect();return getComputedStyle(e).display!=='none'&&getComputedStyle(e).visibility!=='hidden'&&r.width>0}", sel)
def click(pg, sel):
    b = pg.locator(sel).bounding_box(); pg.mouse.click(b['x'] + b['width']/2, b['y'] + b['height']/2)
with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome')
    for w, label in [(390, 'phone'), (820, 'tablet'), (1280, 'desktop')]:
        for theme in ['light', 'dark']:
            ctx = br.new_context(viewport={'width': w, 'height': 844}, color_scheme=theme, service_workers='block')
            pg = ctx.new_page()
            pg.on('pageerror', lambda e: errors.append(str(e)))
            pg.route('**/fonts.g*/**', lambda r: r.abort())
            pg.goto(URL + '#/'); pg.wait_for_timeout(600)
            tag = f'{label} {theme}'
            ok(f'{tag}: no horizontal overflow', not pg.evaluate("document.documentElement.scrollWidth>document.documentElement.clientWidth+1"))
            pg.screenshot(path=f'{OUT}/{label}-{theme}-home.png')
            if w <= 720:
                order = pg.evaluate("""[...document.querySelectorAll('.topbar__inner > *')].filter(e=>{const r=e.getBoundingClientRect();return getComputedStyle(e).display!=='none'&&r.width>0}).map(e=>e.id||e.className.split(' ')[0])""")
                ok(f'{tag}: top bar order {order}', order == ['menu-btn', 'histnav', 'brand', 'search-btn', 'textSizeBtn'])
                h = pg.evaluate("document.querySelector('.topbar').offsetHeight")
                ok(f'{tag}: top bar one row ({h}px)', h <= 72)
                ok(f'{tag}: no subtitle', not vis(pg, '.brand__sub'))
                click(pg, '#search-btn'); pg.wait_for_timeout(200)
                ok(f'{tag}: search opens full screen', pg.evaluate("document.body.classList.contains('search-open')") and vis(pg, '#q'))
                pg.keyboard.type('reflect'); pg.wait_for_timeout(500)
                ok(f'{tag}: suggestions shown', pg.evaluate("!document.getElementById('suggest').hidden && document.querySelectorAll('.suggest__item').length>0"))
                pg.screenshot(path=f'{OUT}/{label}-{theme}-search.png')
                click(pg, '#search-cancel'); pg.wait_for_timeout(200)
                ok(f'{tag}: Cancel closes search', not pg.evaluate("document.body.classList.contains('search-open')"))
                # More tab
                tabs = pg.evaluate("[...document.querySelectorAll('.tabbar [data-tab]')].map(e=>e.lastElementChild.textContent.trim())")
                ok(f'{tag}: tabs {tabs}', tabs == ['Home', 'Chapters', 'Review', 'Exam', 'More'])
                click(pg, '#tab-menu'); pg.wait_for_timeout(400)
                ok(f'{tag}: More opens menu sheet', pg.evaluate("document.body.classList.contains('drawer-open')"))
                sb = pg.evaluate("(()=>{const r=document.getElementById('sidenav').getBoundingClientRect();return [Math.round(r.bottom), innerHeight]})()")
                ok(f'{tag}: sheet sits at the bottom {sb}', abs(sb[0] - sb[1]) <= 2)
                ok(f'{tag}: More group has Display + backup', pg.evaluate("document.querySelectorAll('.nav-group--more [data-more]').length===2"))
                pg.screenshot(path=f'{OUT}/{label}-{theme}-more.png')
                pg.evaluate("document.querySelector('[data-more=display]').scrollIntoView()")
                pg.locator('[data-more=display]').click(); pg.wait_for_timeout(300)
            else:
                ok(f'{tag}: search field visible', vis(pg, '.search'))
                ok(f'{tag}: theme button visible', vis(pg, '#theme-btn'))
                ok(f'{tag}: search icon hidden', not vis(pg, '#search-btn'))
                click(pg, '#textSizeBtn'); pg.wait_for_timeout(300)
            ok(f'{tag}: Display sheet open', pg.evaluate("!document.getElementById('textSizePanel').hidden"))
            ok(f'{tag}: Display has size, theme, colours', pg.evaluate("!!document.querySelector('#textSizePanel input[name=textSize]') && document.querySelectorAll('#textSizePanel input[name=panelTheme]').length===3 && !!document.querySelector('#textSizePanel input[name=skin]')"))
            pg.screenshot(path=f'{OUT}/{label}-{theme}-display.png')
            other = 'light' if theme == 'dark' else 'dark'
            pg.locator(f'#textSizePanel input[name=panelTheme][value={other}]').check(force=True); pg.wait_for_timeout(150)
            ok(f'{tag}: theme from Display sheet', pg.evaluate("document.documentElement.getAttribute('data-theme')") == other and pg.evaluate("localStorage.getItem('mt:v1:theme')") == f'"{other}"')
            pg.locator('#textSizePanel [data-close-panel]').click(); pg.wait_for_timeout(150)
            ok(f'{tag}: Done closes', pg.evaluate("document.getElementById('textSizePanel').hidden"))
            pg.evaluate("localStorage.removeItem('mt:v1:theme')")
            ctx.close()
    br.close()
print('checks', sum(c for _, c in checks), 'of', len(checks))
print('errors', len(errors), errors[:3])
