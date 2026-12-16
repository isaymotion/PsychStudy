import asyncio
import os as _os; WORK = _os.environ.get("PS_WORK", "/home/claude")
from playwright.async_api import async_playwright
B=_os.environ.get('PS_URL','http://127.0.0.1:8765/PsychStudy/')
async def m():
    async with async_playwright() as p:
        br=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
        ctx=await br.new_context(viewport={'width':390,'height':844})
        pg=await ctx.new_page(); errs=[]
        pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto(B+'#/'); await pg.wait_for_timeout(800)
        print('hub skin', await pg.evaluate("document.documentElement.getAttribute('data-skin')"))
        await pg.evaluate("Skins.set('ps-lagoon')")
        await pg.goto(B+'kaplan/#/'); await pg.wait_for_timeout(2500)
        print('kaplan skin', await pg.evaluate("document.documentElement.getAttribute('data-skin')"))
        # change theme inside kaplan, see it on hub
        await pg.evaluate("localStorage.setItem('ks:v1:theme', JSON.stringify('dark'))")
        await pg.goto(B+'#/'); await pg.wait_for_timeout(800)
        print('hub theme after kaplan change', await pg.evaluate("document.documentElement.getAttribute('data-theme')"))
        await pg.evaluate("Skins.set('ps-lavender'); localStorage.removeItem('p:v1:theme')")
        # offline download
        await pg.goto(B+'#/books'); await pg.wait_for_timeout(1500)
        print('sw', await pg.evaluate("navigator.serviceWorker.controller ? 'controlled' : 'not yet'"))
        await pg.click('[data-off-get="kaplan"]')
        for i in range(120):
            await pg.wait_for_timeout(1000)
            st = await pg.inner_text('[data-off="kaplan"]')
            if 'Downloaded' in st or 'stopped' in st: break
        print('status:', st.replace('\n',' | ')[:160])
        print('cached', await pg.evaluate("caches.open('psychstudy-book-kaplan').then(c=>c.keys()).then(k=>k.length)"))
        await pg.screenshot(path='qa/offline-done.png')
        await ctx.set_offline(True)
        await pg.goto(B+'kaplan/#/c/ch10/high-yield'); await pg.wait_for_timeout(3000)
        print('offline kaplan title:', await pg.title(), '| hy items:', await pg.evaluate("document.querySelectorAll('.hy li, .hy-list li, li').length"))
        await pg.screenshot(path='qa/offline-kaplan.png')
        await pg.goto(B+'#/'); await pg.wait_for_timeout(1500)
        print('offline hub title:', await pg.title())
        print('errors', errs[:5])
        await br.close()
asyncio.run(m())
