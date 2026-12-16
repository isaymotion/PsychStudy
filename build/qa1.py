import asyncio, sys, os
import os as _os; WORK = _os.environ.get("PS_WORK", "/home/claude")
from playwright.async_api import async_playwright
B=_os.environ.get('PS_URL','http://127.0.0.1:8765/PsychStudy/')
OUT=WORK + '/qa'; os.makedirs(OUT, exist_ok=True)
async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        errs=[]
        async def page_for(w,h,scheme):
            ctx = await br.new_context(viewport={'width':w,'height':h}, color_scheme=scheme, device_scale_factor=1)
            pg = await ctx.new_page()
            pg.on('console', lambda m: errs.append((pg.url, m.text)) if m.type=='error' else None)
            pg.on('pageerror', lambda e: errs.append((pg.url, 'PAGEERROR '+str(e))))
            return ctx, pg
        ctx, pg = await page_for(390,844,'light')
        for name,url in [('hub','#/'),('books','#/books'),('about','#/about')]:
            await pg.goto(B+url); await pg.wait_for_timeout(600); await pg.screenshot(path=f'{OUT}/phone-light-{name}.png', full_page=True)
        for name,url in [('k-home','kaplan/#/'),('k-hy','kaplan/#/c/ch05/high-yield'),('k-self','kaplan/#/c/ch05/guide'),('k-bee','kaplan/#/bee'),('k-exam','kaplan/#/exam'),('k-compare','kaplan/#/compare'),('k-updates','kaplan/#/updates'),('k-teach','kaplan/#/teach'),('k-weak','kaplan/#/weak'),('k-search','kaplan/#/search/lithium')]:
            await pg.goto(B+url); await pg.wait_for_timeout(2500 if name=='k-home' else 900); await pg.screenshot(path=f'{OUT}/phone-light-{name}.png')
        await ctx.close()
        ctx, pg = await page_for(390,844,'dark')
        for name,url in [('hub','#/'),('k-self','kaplan/#/c/ch05/guide')]:
            await pg.goto(B+url); await pg.wait_for_timeout(2500); await pg.screenshot(path=f'{OUT}/phone-dark-{name}.png')
        await ctx.close()
        ctx, pg = await page_for(1280,860,'light')
        for name,url in [('hub','#/'),('k-self','kaplan/#/c/ch01/guide')]:
            await pg.goto(B+url); await pg.wait_for_timeout(2500); await pg.screenshot(path=f'{OUT}/desk-{name}.png')
        await ctx.close()
        await br.close()
        for e in errs[:30]: print('ERR', e)
        print('errors', len(errs))
asyncio.run(main())
