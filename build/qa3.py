"""Pass 2 QA: the Stahl section and the hub Drugs tab. Screenshots in qa/p2-*.png; prints checks and "errors N"."""
import asyncio, os
WORK = os.environ.get("PS_WORK", "/home/claude")
from playwright.async_api import async_playwright
B = os.environ.get('PS_URL', 'http://127.0.0.1:8765/PsychStudy/')
OUT = WORK + '/qa'; os.makedirs(OUT, exist_ok=True)
ok = []
def check(name, cond):
    ok.append(cond); print(('PASS ' if cond else 'FAIL ') + name)
async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        errs = []
        async def page_for(w, h, scheme):
            ctx = await br.new_context(viewport={'width': w, 'height': h}, color_scheme=scheme)
            pg = await ctx.new_page()
            pg.on('console', lambda m: errs.append((pg.url, m.text)) if m.type == 'error' else None)
            pg.on('pageerror', lambda e: errs.append((pg.url, 'PAGEERROR ' + str(e))))
            return ctx, pg
        async def shot(pg, name, url, wait=900, full=False):
            await pg.goto(B + url); await pg.wait_for_timeout(wait)
            await pg.screenshot(path=f'{OUT}/p2-{name}.png', full_page=full)
        async def overflow(pg):
            return await pg.evaluate('document.documentElement.scrollWidth - window.innerWidth')

        # ---- Stahl section, phone light
        ctx, pg = await page_for(390, 844, 'light')
        for name, url in [('s-home', 'stahl/#/'), ('s-hy', 'stahl/#/c/ch05/high-yield'), ('s-cases', 'stahl/#/c/ch05/guide'),
                          ('s-cards', 'stahl/#/c/ch05/cards/drugs'), ('s-drug', 'stahl/#/drugs/clozapine'), ('s-exam', 'stahl/#/exam'),
                          ('s-teach', 'stahl/#/teach'), ('s-updates', 'stahl/#/updates'), ('s-mon', 'stahl/#/monitoring'),
                          ('s-search', 'stahl/#/search/clozapine'), ('s-diagrams', 'stahl/#/diagrams'), ('s-chapters', 'stahl/#/chapters')]:
            await shot(pg, 'phone-' + name, url, 2500 if name == 's-home' else 900)
            check('no overflow ' + name, await overflow(pg) <= 1)
        await pg.goto(B + 'stahl/#/c/ch05'); await pg.wait_for_timeout(700)
        check('chapter default is high yield', 'high-yield' in pg.url or 'high yield' in (await pg.title()).lower())
        await pg.goto(B + 'stahl/#/c/ch05/guide'); await pg.wait_for_timeout(700)
        body = await pg.inner_text('main')
        check('cases page has cases', 'Case' in body or 'vignette' in body.lower())
        check('cases page title', 'cases & updates' in (await pg.title()).lower())
        html = await pg.content()
        check('ps-home button', await pg.locator('.ps-home').count() == 1)
        check('brand says PsychStudy', 'PsychStudy' in await pg.text_content('.brand'))
        await pg.goto(B + 'stahl/#/search/study%20guide'); await pg.wait_for_timeout(700)
        await ctx.close()

        # ---- Drugs tab, phone light and dark, desktop
        for scheme in ('light', 'dark'):
            ctx, pg = await page_for(390, 844, scheme)
            for name, url in [('d-list', '#/drugs'), ('d-risp', '#/drugs/d/risperidone'), ('d-lorazepam', '#/drugs/d/lorazepam'),
                              ('d-lsd', '#/drugs/d/lsd'), ('d-kcls', '#/drugs/class/k-antipsychotics'), ('d-sfam', '#/drugs/class/s-antipsychotic'),
                              ('d-cmp', '#/drugs/compare/risperidone,olanzapine,aripiprazole'), ('d-mech', '#/drugs/mech'), ('d-deck', '#/drugs/deck'), ('d-mon', '#/drugs/monitor')]:
                await shot(pg, f'{scheme}-{name}', url, 1500)
                check(f'no overflow {scheme} {name}', await overflow(pg) <= 1)
            await ctx.close()
        ctx, pg = await page_for(1280, 860, 'light')
        await shot(pg, 'desk-d-risp', '#/drugs/d/risperidone', 1500, True)
        await shot(pg, 'desk-d-cmp', '#/drugs/compare/lithium,valproate', 1200)
        t = await pg.inner_text('main')
        check('compare shows both', 'Lithium' in t and 'Valpro' in t)
        # drug page content
        await pg.goto(B + '#/drugs/d/risperidone'); await pg.wait_for_timeout(1000)
        t = await pg.inner_text('main')
        check('risperidone merged', 'In both books' in t and 'Tuberoinfundibular D2 blockade' in t and '1 mg' in t)
        check('source tags present', await pg.locator('.dsrc--k').count() > 5 and await pg.locator('.dsrc--s').count() > 5)
        await pg.goto(B + '#/drugs/d/selegiline-td'); await pg.wait_for_timeout(800)
        check('alias merged (selegiline)', 'In both books' in await pg.inner_text('main'))
        # mechanism drill: answer one
        await pg.goto(B + '#/drugs/mech/drug-clozapine'); await pg.wait_for_timeout(1000)
        await pg.locator('.dq__opt').first.click(); await pg.wait_for_timeout(300)
        check('mech drill answers', await pg.locator('.dq__why').count() == 1)
        await pg.screenshot(path=f'{OUT}/p2-desk-d-mech-answered.png')
        # deck: reveal and rate
        await pg.goto(B + '#/drugs/deck/drug-lithium'); await pg.wait_for_timeout(1000)
        await pg.locator('#deck-show').click(); await pg.wait_for_timeout(200)
        await pg.screenshot(path=f'{OUT}/p2-desk-d-deck-answer.png')
        await pg.locator('[data-g="3"]').click(); await pg.wait_for_timeout(200)
        srs = await pg.evaluate("JSON.parse(localStorage.getItem('p:v1:drugSRS')||'{}')")
        check('deck stores SRS under p:v1:', len(srs) == 1)
        # monitoring sheet
        await pg.goto(B + '#/drugs/d/clozapine'); await pg.wait_for_timeout(800)
        await pg.locator('[data-mon-add]').click()
        await pg.goto(B + '#/drugs/monitor'); await pg.wait_for_timeout(800)
        await pg.select_option('#mon-add', 'lithium'); await pg.wait_for_timeout(500)
        check('monitor sheet has 2 drugs', await pg.locator('.dmon').count() == 2)
        await pg.emulate_media(media='print'); await pg.screenshot(path=f'{OUT}/p2-desk-d-mon-print.png', full_page=True); await pg.emulate_media(media='screen')
        # search finds drugs
        await pg.goto(B + '#/search/clozapine'); await pg.wait_for_timeout(800)
        check('hub search finds drug', 'drugs/d/clozapine' in await pg.content())
        # stahl desktop
        await shot(pg, 'desk-s-cases', 'stahl/#/c/ch05/guide', 2500)
        await shot(pg, 'desk-hub', '#/', 1200, True)
        await shot(pg, 'desk-books', '#/books/drugs', 1200)
        await ctx.close(); await br.close()
        for e in errs[:30]: print('ERR', e)
        print('checks', sum(ok), 'of', len(ok)); print('errors', len(errs))
asyncio.run(main())
