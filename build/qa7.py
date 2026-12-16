"""Pass 4 QA: the Shea and MI sections, MI features unchanged by the guide removal, home search into Shea and MI,
offline download of both. Screenshots qa/p4-*. Needs qa/mi_probe (made by build/mi_usage.py) for the MI comparison."""
import asyncio, json, os
from playwright.async_api import async_playwright
B = os.environ.get('PS_URL', 'http://127.0.0.1:8765/PsychStudy/'); OUT = os.environ.get('PS_WORK', '/home/claude') + '/qa'
PROBE = B.replace('PsychStudy/', 'qa/mi_probe/')
ok = []
def check(n, c): ok.append(c); print(('PASS ' if c else 'FAIL ') + n)
SEED = "(function(){var s=1;Math.random=function(){s=(s*16807)%2147483647;return (s-1)/2147483646;};})();"
DUMP = """() => JSON.stringify({d: window.MI_DRILLS, w: window.MI_WRITES, p: window.MI_POCKET, r: window.MI_ROLEPLAY})"""
def norm(s):
    for a, b in (('/guide', '/hy'), ('study guide', 'high yield')): s = s.replace(a, b)
    return s
async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox']); errs = []
        async def ctxp(w, h, sch):
            ctx = await br.new_context(viewport={'width': w, 'height': h}, color_scheme=sch); pg = await ctx.new_page()
            pg.on('pageerror', lambda e: errs.append((pg.url, str(e))))
            pg.on('console', lambda m: errs.append((pg.url, m.text)) if m.type == 'error' and 'ERR_INTERNET_DISCONNECTED' not in m.text else None)
            return ctx, pg
        pages = [('shea-home', 'shea/#/'), ('shea-learn', 'shea/#/learn'), ('shea-hy', 'shea/#/learn/ch5'), ('shea-review', 'shea/#/learn/ch5/review'),
                 ('shea-practice', 'shea/#/practice/all'), ('shea-quiz', 'shea/#/quiz/ch2'), ('shea-sim', 'shea/#/simulate'), ('shea-drills', 'shea/#/drills'),
                 ('shea-cards', 'shea/#/cards/all'), ('shea-tl', 'shea/#/tagalog'), ('shea-bm', 'shea/#/bookmarks'), ('shea-about', 'shea/#/about'),
                 ('mi-home', 'mi/#/'), ('mi-chapters', 'mi/#/chapters'), ('mi-hy', 'mi/#/c/3/hy'), ('mi-cards', 'mi/#/c/3/cards'), ('mi-quiz', 'mi/#/c/3/quiz'),
                 ('mi-stages', 'mi/#/stages'), ('mi-drills', 'mi/#/drills'), ('mi-write', 'mi/#/write'), ('mi-pocket', 'mi/#/pocket'), ('mi-roleplay', 'mi/#/roleplay'),
                 ('mi-tools', 'mi/#/tools'), ('mi-today', 'mi/#/today'), ('mi-exam', 'mi/#/exam'), ('mi-glossary', 'mi/#/glossary')]
        for sch in ('light', 'dark'):
            ctx, pg = await ctxp(390, 844, sch)
            for name, url in pages:
                await pg.goto(B + url); await pg.wait_for_timeout(1800 if name.endswith('home') else 700)
                if sch == 'light' or name in ('shea-home', 'shea-hy', 'mi-home', 'mi-hy'): await pg.screenshot(path=f'{OUT}/p4-{sch}-{name}.png')
                check(f'{sch} no overflow {name}', await pg.evaluate('document.documentElement.scrollWidth - window.innerWidth') <= 1)
            await ctx.close()
        ctx, pg = await ctxp(1280, 860, 'light')
        # Shea
        await pg.goto(B + 'shea/#/learn/ch5'); await pg.wait_for_timeout(2000)
        t = await pg.inner_text('main')
        check('shea chapter opens on High yield', 'Must know' in t and 'Common pitfalls' in t)
        check('shea brand PsychStudy', 'PsychStudy' in await pg.text_content('.brand')); check('shea home button', await pg.locator('.ps-home').count() == 1)
        check('shea no "study guide" on the page', 'study guide' not in t.lower())
        check('shea no Go deeper', 'Go deeper' not in t)
        n = await pg.locator('.g-case').count(); check(f'shea cases shown ({n})', n > 0)
        await pg.screenshot(path=f'{OUT}/p4-desk-shea-hy.png', full_page=True)
        await pg.goto(B + 'shea/#/learn/ch5/review'); await pg.wait_for_timeout(700)
        check('shea quick review', await pg.locator('.concept').count() > 0)
        await pg.goto(B + 'shea/#/search/empathy'); await pg.wait_for_timeout(900)
        check('shea own search works', 'empathy' in (await pg.inner_text('main')).lower())
        # MI
        await pg.goto(B + 'mi/#/c/2'); await pg.wait_for_timeout(2000)
        t = await pg.inner_text('main')
        check('mi chapter opens on High yield with key messages', 'Key messages' in t and 'worth knowing cold' in t)
        check('mi no Study guide tab', 'Study guide' not in t)
        check('mi brand PsychStudy', 'PsychStudy' in await pg.text_content('.brand'))
        await pg.screenshot(path=f'{OUT}/p4-desk-mi-hy.png', full_page=True)
        await pg.goto(B + 'mi/#/stages'); await pg.wait_for_timeout(800)
        n = await pg.locator('.stage').count(); check(f'mi stage by stage has stages ({n})', n >= 5)
        hrefs = await pg.eval_on_selector_all('a', 'as => as.map(a => a.getAttribute("href"))')
        check('mi no links to guide', not any(h and h.endswith('/guide') for h in hrefs))
        # MI features identical to the original app (same deterministic random)
        c2 = await br.new_context(); await c2.add_init_script(SEED); q = await c2.new_page()
        await q.goto(PROBE); await q.wait_for_timeout(1200); orig = json.loads(norm(await q.evaluate(DUMP)))
        await q.goto(B + 'mi/'); await q.wait_for_timeout(1200); mine = json.loads(await q.evaluate(DUMP))
        for k, label in (('d', 'drills'), ('w', 'writing sets'), ('p', 'pocket cards'), ('r', 'role-play')):
            check(f'mi {label} same as original ({len(mine[k])})', orig[k] == mine[k] and len(mine[k]) > 0)
        await q.goto(PROBE + '#/stages'); await q.wait_for_timeout(700); so = norm(await q.inner_text('main'))
        await q.goto(B + 'mi/#/stages'); await q.wait_for_timeout(700); sm = await q.inner_text('main')
        check('mi stage by stage same as original', so == sm)
        await c2.close()
        # home search
        await pg.goto(B + '#/search/change%20talk'); await pg.wait_for_timeout(5000)
        nm = await pg.locator('.result a[href^="mi/"]').count()
        await pg.goto(B + '#/search/blending'); await pg.wait_for_timeout(1500)
        ns = await pg.locator('.result a[href^="shea/"]').count()
        check(f'home search finds Shea ({ns}) and MI ({nm})', ns > 0 and nm > 0)
        chips = await pg.inner_text('main'); check('search-inside chips for Shea and MI', 'Search inside Shea' in chips and 'Search inside MI' in chips)
        await pg.screenshot(path=f'{OUT}/p4-desk-search.png')
        hs = await pg.eval_on_selector_all('.result a[href^="shea/"]', 'as => as.slice(0,4).map(a => a.getAttribute("href"))')
        await pg.goto(B + '#/search/change%20talk'); await pg.wait_for_timeout(1500)
        hs += await pg.eval_on_selector_all('.result a[href^="mi/"]', 'as => as.slice(0,4).map(a => a.getAttribute("href"))')
        for h in hs:
            await pg.goto(B + h); await pg.wait_for_timeout(900)
            check('search result opens ' + h, len((await pg.inner_text('main')).strip()) > 50)
        # home and books pages
        await pg.goto(B + '#/books'); await pg.wait_for_timeout(1200)
        t = await pg.inner_text('main'); check('books page: no "coming in pass"', 'Coming in pass' not in t)
        await pg.screenshot(path=f'{OUT}/p4-desk-books.png', full_page=True)
        # offline
        for bk, url, want in (('shea', 'shea/#/learn/ch3', 'Must know'), ('mi', 'mi/#/c/4/hy', 'Key messages')):
            await pg.goto(B + '#/books'); await pg.wait_for_timeout(1200)
            await pg.click(f'[data-off-get="{bk}"]')
            for _ in range(240):
                await pg.wait_for_timeout(500); st = await pg.inner_text(f'[data-off="{bk}"]')
                if 'Downloaded' in st or 'stopped' in st: break
            check(f'{bk} downloaded', 'Downloaded' in st)
        await ctx.set_offline(True)
        for bk, url, want in (('shea', 'shea/#/learn/ch3', 'Must know'), ('mi', 'mi/#/c/4/hy', 'Key messages')):
            await pg.goto(B + url); await pg.wait_for_timeout(2500)
            check(f'{bk} offline', want in await pg.inner_text('main'))
        await br.close()
        for e in errs[:20]: print('ERR', e)
        print('checks', sum(ok), 'of', len(ok)); print('errors', len(errs))
asyncio.run(main())
