"""Pass 3 QA: the DSM-5-TR section, home search into DSM, DSM offline download. Screenshots qa/p3-*."""
import asyncio, os
from playwright.async_api import async_playwright
B = os.environ.get('PS_URL', 'http://127.0.0.1:8765/PsychStudy/'); OUT = os.environ.get('PS_WORK', '/home/claude') + '/qa'
ok = []
def check(n, c): ok.append(c); print(('PASS ' if c else 'FAIL ') + n)
async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox']); errs = []
        async def ctxp(w, h, sch):
            ctx = await br.new_context(viewport={'width': w, 'height': h}, color_scheme=sch); pg = await ctx.new_page()
            pg.on('pageerror', lambda e: errs.append((pg.url, str(e))))
            pg.on('console', lambda m: errs.append((pg.url, m.text)) if m.type == 'error' else None)
            return ctx, pg
        for sch in ('light', 'dark'):
            ctx, pg = await ctxp(390, 844, sch)
            for name, url in [('home', 'dsm/#/'), ('hy', 'dsm/#/c/ch02/high-yield'), ('cases', 'dsm/#/c/ch02/guide'), ('cards', 'dsm/#/c/ch02/cards/criteria'),
                              ('vig', 'dsm/#/c/ch02/cards/vignettes'), ('drills', 'dsm/#/c/ch02/practice'), ('dx', 'dsm/#/dx/schizophrenia'), ('library', 'dsm/#/library'),
                              ('helpers', 'dsm/#/helpers'), ('complaints', 'dsm/#/complaints'), ('codes', 'dsm/#/codes'), ('mnemonics', 'dsm/#/mnemonics'),
                              ('notes', 'dsm/#/notes'), ('assess', 'dsm/#/assess'), ('today', 'dsm/#/today'), ('exam', 'dsm/#/exam'), ('teach', 'dsm/#/teach'), ('updates', 'dsm/#/updates')]:
                await pg.goto(B + url); await pg.wait_for_timeout(2500 if name == 'home' else 900)
                if sch == 'light' or name in ('home', 'cases', 'dx'): await pg.screenshot(path=f'{OUT}/p3-{sch}-{name}.png')
                check(f'{sch} no overflow {name}', await pg.evaluate('document.documentElement.scrollWidth - window.innerWidth') <= 1)
            await ctx.close()
        ctx, pg = await ctxp(1280, 860, 'light')
        await pg.goto(B + 'dsm/#/c/ch02'); await pg.wait_for_timeout(2500)
        check('chapter default is high yield', 'high yield' in (await pg.title()).lower())
        await pg.goto(B + 'dsm/#/c/ch02/guide'); await pg.wait_for_timeout(900)
        t = await pg.inner_text('main'); check('cases page has content', 'vignette' in t.lower() or 'case' in t.lower())
        check('brand PsychStudy', 'PsychStudy' in await pg.text_content('.brand')); check('home button', await pg.locator('.ps-home').count() == 1)
        await pg.screenshot(path=f'{OUT}/p3-desk-cases.png')
        await pg.goto(B + 'dsm/#/dx/schizophrenia'); await pg.wait_for_timeout(900)
        hrefs = await pg.eval_on_selector_all('a', 'as => as.map(a => a.getAttribute("href"))')
        check('no links into guide sections from dx page', not any(h and '/guide/' in h for h in hrefs))
        stahl = [h for h in hrefs if h and 'stahl' in h]; print('stahl links', stahl[:3])
        check('stahl links stay in PsychStudy', all(h.startswith('../stahl/') for h in stahl))
        await pg.screenshot(path=f'{OUT}/p3-desk-dx.png', full_page=True)
        # home search into DSM
        await pg.goto(B + '#/search/schizophreniform'); await pg.wait_for_timeout(5000)
        n = await pg.locator('.result a[href^="dsm/"]').count(); check(f'home search finds DSM ({n})', n > 5)
        await pg.screenshot(path=f'{OUT}/p3-desk-search.png')
        # offline DSM
        await pg.goto(B + '#/books'); await pg.wait_for_timeout(1200)
        await pg.click('[data-off-get="dsm"]')
        for _ in range(240):
            await pg.wait_for_timeout(500); st = await pg.inner_text('[data-off="dsm"]')
            if 'Downloaded' in st or 'stopped' in st: break
        check('dsm downloaded', 'Downloaded' in st)
        await ctx.set_offline(True)
        await pg.goto(B + 'dsm/#/c/ch04/high-yield'); await pg.wait_for_timeout(3000)
        check('dsm offline: ' + await pg.title(), 'high yield' in (await pg.title()).lower())
        await br.close()
        for e in errs[:20]: print('ERR', e)
        print('checks', sum(ok), 'of', len(ok)); print('errors', len(errs))
asyncio.run(main())
