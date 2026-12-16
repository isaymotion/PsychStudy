"""Home search covers book content: suggest box and search page, phone and desktop."""
import asyncio, os
from playwright.async_api import async_playwright
B = os.environ.get('PS_URL', 'http://127.0.0.1:8765/PsychStudy/'); OUT = os.environ.get('PS_WORK', '/home/claude') + '/qa'
async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox']); errs = []
        for w, h, tag in ((1280, 860, 'desk'), (390, 844, 'phone')):
            ctx = await br.new_context(viewport={'width': w, 'height': h}); pg = await ctx.new_page()
            pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.goto(B + '#/'); await pg.wait_for_timeout(800)
            if tag == 'phone': await pg.click('#search-btn')
            await pg.fill('#q', 'neuroleptic malignant'); await pg.wait_for_timeout(4000)
            sug = await pg.inner_text('#suggest'); print(tag, 'suggest:', sug.replace('\n', ' | ')[:400])
            await pg.screenshot(path=f'{OUT}/s-{tag}-suggest.png')
            await pg.keyboard.press('Enter'); await pg.wait_for_timeout(1500)
            print(tag, 'page:', (await pg.inner_text('.page__head')).replace('\n', ' | '))
            print(tag, 'kaplan hits', await pg.locator('.result a[href^="kaplan/"]').count(), 'stahl hits', await pg.locator('.result a[href^="stahl/"]').count())
            await pg.screenshot(path=f'{OUT}/s-{tag}-page.png')
            first = await pg.locator('.result a[href^="kaplan/"]').first.get_attribute('href')
            await pg.goto(B + first); await pg.wait_for_timeout(2500); print(tag, 'opens:', await pg.title())
            await ctx.close()
        await br.close(); print('errors', errs)
asyncio.run(main())
