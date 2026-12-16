"""Pass 2 offline: download Stahl and Drugs on the Books page, go offline, open both. Prints results and errors."""
import asyncio, os
from playwright.async_api import async_playwright
B = os.environ.get('PS_URL', 'http://127.0.0.1:8765/PsychStudy/')
async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ctx = await br.new_context(viewport={'width': 1280, 'height': 900}); pg = await ctx.new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(B + '#/books'); await pg.wait_for_timeout(1500)
        for b in ('stahl', 'drugs'):
            await pg.click(f'[data-off-get="{b}"]')
            for _ in range(240):
                await pg.wait_for_timeout(500)
                t = await pg.inner_text(f'[data-off="{b}"]')
                if 'Downloaded for offline' in t or 'stopped' in t: break
            print(b, '|', t.replace('\n', ' | '))
        print('caches', await pg.evaluate("caches.keys()"))
        await ctx.set_offline(True)
        await pg.goto(B + 'stahl/#/c/ch07/high-yield'); await pg.wait_for_timeout(2500)
        print('offline stahl:', await pg.title(), '| hy items', await pg.locator('main li').count())
        await pg.goto(B + '#/drugs/d/lithium'); await pg.wait_for_timeout(2500)
        print('offline drugs:', await pg.title(), '| both' if 'In both books' in await pg.inner_text('main') else '| MISSING')
        print('errors', errs); await br.close()
asyncio.run(main())
