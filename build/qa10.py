"""Pass 5c QA: Topic mode (#/topic) and Board countdown and plan (#/board).
Checks the topic list and filter, a topic's book panels with each book's own high yield (Kaplan/Stahl/DSM, Shea's box,
MI's key messages), the mixed topic quiz (chapters only from the topic, mistakes in the book with src topic), topic
flashcards (only the topic's chapters, ratings saved in the book's own SRS, Daily review not affected), teach it back
(SM-2 in p:v1:xTeach, Missed comes back), the due list, home search, topics.js in the shell cache, phone/desktop x
light/dark screenshots (qa/p5c-*), no overflow, no JS errors. Board plan: setup and date check, every Kaplan chapter
exactly once, Stahl/DSM switches, review weeks, balanced weeks, ticks, restart from this week, home tile. Needs the local server. Expects "checks N of N", "errors 0"."""
import os, json, subprocess
from playwright.sync_api import sync_playwright

U = 'http://127.0.0.1:8765/PsychStudy/'
W = os.environ.get('PS_WORK', '/home/claude')
os.makedirs(W + '/qa', exist_ok=True)
T = json.loads(subprocess.check_output(['node', '-e', 'global.window={};eval(require("fs").readFileSync(process.argv[1],"utf8"));console.log(JSON.stringify(window.PS_TOPICS))', W + '/PsychStudy/data/topics.js']))
TP = {t['id']: t for t in T}
checks, passed, errors = [], 0, []

def check(name, ok, info=''):
    global passed
    checks.append(name)
    if ok: passed += 1
    print(('PASS ' if ok else 'FAIL ') + name + ('' if ok else '  ' + str(info)))

def store(pg, k):
    return pg.evaluate('k => JSON.parse(localStorage.getItem(k) || "null")', k)

def go(pg, h, wait='.wrap'):
    pg.goto(U + h); pg.wait_for_selector(wait, timeout=30000); pg.wait_for_timeout(300)

def overflow(pg):
    return pg.evaluate('() => document.documentElement.scrollWidth - document.documentElement.clientWidth')

def in_topic(t, b, ch):
    code = {'kaplan': 'k', 'stahl': 's', 'dsm': 'd', 'shea': 'h', 'mi': 'm'}[b]
    return ch in t.get(code, [])

PREFIX = {'kaplan': 'ks:v1:', 'stahl': 'sp:v1:', 'dsm': 'dsm:v1:', 'mi': 'mt:v1:'}

with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome')
    ctx = br.new_context(viewport={'width': 1280, 'height': 900})
    pg = ctx.new_page()
    pg.on('pageerror', lambda e: errors.append(('pageerror', str(e))))
    pg.on('console', lambda m: m.type == 'error' and errors.append((pg.url, m.text)))
    pg.on('dialog', lambda d: d.accept())
    go(pg, ''); pg.evaluate('() => localStorage.clear()')

    go(pg, '', '.hubs')
    check('home tile is live', pg.locator('.hubs a.hub[href="#/topic"]').count() == 1 and pg.locator('.hub--soon:has-text("Topic mode")').count() == 0)
    go(pg, '#/topic', '#tp-list')
    check('topic list shows every topic', pg.locator('.x-tpc').count() == len(T), pg.locator('.x-tpc').count())
    pg.fill('#tp-q', 'lithium'); pg.wait_for_timeout(200)
    vis = pg.evaluate('() => [...document.querySelectorAll(".x-tpc")].filter(a => !a.hidden).map(a => a.getAttribute("href"))')
    check('filter finds bipolar for "lithium"', '#/topic/bipolar' in vis and len(vis) < len(T), vis)
    pg.fill('#tp-q', 'zzzz'); pg.wait_for_timeout(200)
    check('filter shows "no topic matches"', pg.locator('#tp-none').is_visible())

    # psychosis overview
    go(pg, '#/topic/psychosis', '.x-tpp')
    pg.wait_for_selector('.x-tphy', timeout=30000); pg.wait_for_timeout(500)
    order = pg.evaluate('() => [...document.querySelectorAll(".x-tpp")].map(s => s.getAttribute("data-tpb"))')
    check('panels in order DSM, Kaplan, Stahl, Shea', order == ['dsm', 'kaplan', 'stahl', 'shea'], order)
    nch = sum(len(TP['psychosis'].get(c, [])) for c in 'dksh')
    check('a high-yield box for every chapter', pg.locator('.x-tphy').count() == nch, (pg.locator('.x-tphy').count(), nch))
    counts = pg.evaluate('() => [...document.querySelectorAll(".x-tpch")].map(c => c.querySelectorAll(".x-tphy li").length)')
    check('every chapter shows high-yield points', all(n > 0 for n in counts), counts)
    check('Shea panel shows its must-know box', 'Must know' in pg.locator('[data-tpb="shea"]').text_content())
    check('gap note names MI', 'Not covered in Motivational' in pg.locator('.page__head').text_content() or 'Not covered in MI' in pg.locator('.page__head').text_content(), pg.locator('.page__head').text_content())
    check('chapter links open the book’s high yield', pg.locator('[data-tpb="kaplan"] h3 a[href="kaplan/#/c/ch05/high-yield"]').count() == 1)
    pg.screenshot(path=W + '/qa/p5c-topic-desktop.png')
    go(pg, '#/topic/substance', '.x-tpp'); pg.wait_for_selector('[data-tpb="mi"] .x-tphy', timeout=30000)
    check('MI panel: 8 chapters with key messages', pg.locator('[data-tpb="mi"] .x-tpch').count() == 8 and 'Key messages' in pg.locator('[data-tpb="mi"]').text_content())

    # topic quiz
    go(pg, '#/topic/psychosis', '[data-tquiz]')
    pg.locator('[data-tquiz]').first.click(); pg.wait_for_selector('#x-ex [data-xa]', timeout=30000)
    ex = store(pg, 'p:v1:xExam')
    check('topic quiz: 10 untimed questions', len(ex['items']) == 10 and not ex['timed'] and ex['kind'] == 'topic')
    check('topic quiz: only the topic’s chapters', all(in_topic(TP['psychosis'], x['b'], x['ch']) for x in ex['items']), [(x['b'], x['ch']) for x in ex['items']])
    check('topic quiz: more than one book', len({x['b'] for x in ex['items']}) > 1, {x['b'] for x in ex['items']})
    check('topic name above the question', 'Schizophrenia' in pg.locator('.x-qtitle').text_content())
    for i in range(10):
        pg.locator('#x-ex [data-xa]').first.click(); pg.wait_for_timeout(80)
        if i < 9: pg.click('#x-next'); pg.wait_for_timeout(80)
    pg.click('#x-end'); pg.wait_for_selector('.x-ri', timeout=30000)
    H = store(pg, 'p:v1:xExams')[0]
    miss = [x for x in H['items'] if not x['ok'] and x['a'] is not None]
    mk = store(pg, PREFIX[miss[0]['b']] + 'mistakes') if miss and miss[0]['b'] in PREFIX else None
    key = (miss[0]['ch'] + '/cases/' + miss[0]['id']) if miss and miss[0]['b'] in ('kaplan', 'stahl', 'dsm') else None
    check('topic quiz: mistakes in the book with src topic', not miss or (key and mk and mk.get(key, {}).get('src') == 'topic') or miss[0]['b'] == 'shea', (key, miss[:1]))
    check('results link back to the topic', pg.locator('.crumb a[href="#/topic/psychosis"]').count() == 1 and 'Topic quiz' in pg.locator('.page__head').text_content())

    # topic flashcards
    go(pg, '#/topic/anxiety/cards', '#tc-go')
    pg.locator('input[name="tcn"][value="10"]').check(force=True)
    pg.click('#tc-go'); pg.wait_for_selector('#x-area .dq__n', timeout=30000)
    seen = []
    for i in range(10):
        a = pg.locator('#x-area')
        if a.locator('.dq__n').count() == 0: break
        meta = a.locator('.dq__n').first.text_content()
        seen.append(meta)
        for _ in range(6):
            if a.locator('#x-show').count(): a.locator('#x-show').click()
            elif a.locator('#x-step').count(): a.locator('#x-step').click()
            elif a.locator('[data-pick]:not([disabled])').count(): a.locator('[data-pick]').first.click()
            elif a.locator('[data-g="3"]').count(): a.locator('[data-g="3"]').click(); break
            pg.wait_for_timeout(100)
        pg.wait_for_timeout(120)
    check('flashcards: 10 cards shown', len(seen) == 10, len(seen))
    ok_ch = True
    for m in seen:
        if not any(('Ch ' + c) in m for c in ['8 ·', '5 ·']): ok_ch = False
    check('flashcards: only anxiety chapters (Kaplan 8/21.4, Stahl 8, DSM 5)', all(any(s in m for s in ['Ch 8 ·', 'Ch 21.4 ·', 'Ch 5 ·']) for m in seen), seen[:3])
    srs = {b: store(pg, PREFIX[b] + 'srs') or {} for b in ('kaplan', 'stahl', 'dsm')}
    rated = sum(len(v) for v in srs.values())
    check('flashcards: ratings saved in the books’ own SRS', rated >= 10, rated)
    check('flashcards: keys are the topic’s chapters', all(in_topic(TP['anxiety'], b, k.split('/')[0]) for b, v in srs.items() for k in v), srs)
    check('flashcards: no question-bank cards', all(k.split('/')[1] != 'cases' for v in srs.values() for k in v))
    check('flashcards: new cards counted in the book’s daily allowance', any((store(pg, PREFIX[b] + 'newToday') or {}).get('n', 0) > 0 for b in ('kaplan', 'stahl', 'dsm')))
    go(pg, '#/review', '#x-rev-go')
    check('Daily review is not taken over by the topic session', pg.locator('#x-area .dq').count() == 0)

    # teach it back
    go(pg, '#/topic/psychosis/teach', '#tt-go')
    check('teach it back: 6 prompts (DSM 2, Kaplan 2, Stahl 1, Shea 1)', pg.locator('.x-tpl li').count() == 6, pg.locator('.x-tpl li').count())
    pg.click('#tt-go'); pg.wait_for_selector('#tt-txt', timeout=30000)
    pg.fill('#tt-txt', 'Two or more of five symptoms...')
    pg.click('#tt-show'); pg.wait_for_selector('[data-tg="3"]')
    check('reveal shows the book’s high yield', pg.locator('.x-tt__src .x-tphy').count() > 0 and pg.locator('.x-tt__src .x-tphy li').count() > 3)
    pg.screenshot(path=W + '/qa/p5c-teach-desktop.png')
    pg.click('[data-tg="3"]'); pg.wait_for_timeout(200)
    X = store(pg, 'p:v1:xTeach')
    td = pg.evaluate('() => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000)')
    check('Got it schedules the prompt in days', len(X) == 1 and list(X.values())[0]['d'] > td, X)
    left = pg.locator('.x-prog').text_content()
    pg.click('#tt-show'); pg.click('[data-tg="1"]'); pg.wait_for_timeout(200)
    check('Missed keeps the prompt in the session', pg.locator('.x-prog').text_content().startswith('5 left'), (left, pg.locator('.x-prog').text_content()))
    X = store(pg, 'p:v1:xTeach'); k0 = list(X.keys())[0]
    X[k0]['d'] = td - 1
    pg.evaluate('x => localStorage.setItem("p:v1:xTeach", JSON.stringify(x))', X)
    go(pg, '#/topic', '#tp-list')
    check('topic list shows teach-back due', pg.locator('a.resume[href="#/topic/due"]').count() == 1)
    go(pg, '#/topic/due', '#tt-area'); pg.wait_for_selector('#tt-txt', timeout=30000)
    check('due list opens the due prompt', pg.locator('#tt-area .dq__stem').count() == 1)

    # search
    go(pg, '#/search/PTSD', '.wrap'); pg.wait_for_timeout(1500)
    check('home search finds the trauma topic', pg.locator('a[href="#/topic/trauma"]').count() >= 1)


    # ---- Board countdown and plan ----
    go(pg, '', '.hubs')
    check('board tile asks for the exam date', 'set your exam date' in pg.locator('.hubs a.hub[href="#/board"]').text_content())
    go(pg, '#/board', '#bd-save')
    pg.fill('#bd-date', '2020-01-01'); pg.click('#bd-save'); pg.wait_for_timeout(200)
    check('board: a past date is refused', 'after today' in pg.locator('#bd-msg').text_content())
    exam = pg.evaluate('() => { var d = new Date(); d.setDate(d.getDate() + 273); return d.toISOString().slice(0, 10); }')
    pg.fill('#bd-date', exam); pg.click('#bd-save'); pg.wait_for_selector('.x-bw', timeout=30000); pg.wait_for_timeout(300)
    def plan_state():
        return pg.evaluate("""() => ({ chs: [...document.querySelectorAll('[data-bd]')].map(c => c.getAttribute('data-bd')),
          weeks: [...document.querySelectorAll('.x-bw')].map(w => ({ review: /Review week/.test(w.textContent), n: w.querySelectorAll('[data-bd]').length })) })""")
    st = plan_state()
    import collections
    kc = collections.Counter(k for k in st['chs'] if k.startswith('kaplan|'))
    check('board: all 84 Kaplan chapters, once each', len(kc) == 84 and max(kc.values()) == 1, (len(kc), max(kc.values()) if kc else 0))
    check('board: Stahl on by default (13 chapters), DSM off', sum(1 for k in st['chs'] if k.startswith('stahl|')) == 13 and not any(k.startswith('dsm|') for k in st['chs']))
    nw = len(st['weeks']); rw = sum(1 for w in st['weeks'] if w['review'])
    check('board: about 39 weeks with 4 review weeks at the end', 38 <= nw <= 40 and rw == 4 and all(w['review'] for w in st['weeks'][-rw:]), (nw, rw))
    study = [w['n'] for w in st['weeks'] if not w['review']]
    check('board: no empty study week', min(study) > 0, study)
    check('board: count tiles show days and chapters', '/97' in pg.locator('.x-bcount').text_content() and 'days to the exam' in pg.locator('.x-bcount').text_content(), pg.locator('.x-bcount').text_content())
    check('board: this week is marked', pg.locator('.x-bw.is-now').count() == 1)
    first3 = st['chs'][:3]
    for k in first3: pg.locator('[data-bd="%s"]' % k).click()
    pg.wait_for_timeout(200)
    check('board: ticks saved', sorted((store(pg, 'p:v1:boardDone') or {}).keys()) == sorted(first3))
    pg.click('#bd-restart'); pg.wait_for_timeout(600)
    st2 = plan_state()
    check('board: restart leaves done chapters out of the weeks', len(st2['chs']) == len(st['chs']) - 3 and not set(first3) & set(st2['chs']) and len(store(pg, 'p:v1:board')['skip']) == 3)
    go(pg, '#/board/setup', '#bd-dsm')
    pg.locator('#bd-dsm').click(); pg.locator('#bd-stahl').click(); pg.click('#bd-save'); pg.wait_for_selector('.x-bw')
    st3 = plan_state()
    check('board: DSM on adds its chapters; Stahl off removes Stahl', sum(1 for k in st3['chs'] if k.startswith('dsm|')) == 26 and not any(k.startswith('stahl|') for k in st3['chs']), (len(st3['chs'])))
    check('board: topic links in each week', pg.locator('.x-bu h3 a[href^="#/topic/"]').count() >= 20)
    pg.screenshot(path=W + '/qa/p5c-board-desktop.png')
    go(pg, '', '.hubs')
    check('board tile shows days to the boards', 'days to the boards' in pg.locator('.hubs a.hub[href="#/board"]').text_content())
    board_state = json.dumps({k: store(pg, 'p:v1:' + k) for k in ('board', 'boardDone')})

    # shell cache
    go(pg, '', '.hubs')
    pg.wait_for_function('() => navigator.serviceWorker && navigator.serviceWorker.controller', timeout=20000)
    pg.wait_for_timeout(1500)
    has = pg.evaluate('async () => { const c = await caches.open("psychstudy-" + window.APP_META.version); return !!(await c.match("data/topics.js")); }')
    check('topics.js is in the shell cache', has)

    # screenshots
    for theme in ('light', 'dark'):
        for vw, name in ((390, 'phone'), (1280, 'desktop')):
            c = br.new_context(viewport={'width': vw, 'height': 844}, color_scheme=theme)
            q = c.new_page(); q.on('pageerror', lambda e: errors.append(('pageerror2', str(e))))
            q.goto(U); q.evaluate('s => { var o = JSON.parse(s); Object.keys(o).forEach(k => localStorage.setItem("p:v1:" + k, JSON.stringify(o[k]))); }', board_state)
            for h, tag, w in (('#/topic', 'list', '.x-tpc'), ('#/topic/depression', 'topic', '.x-tphy'), ('#/topic/depression/teach', 'teach', '#tt-go'), ('#/board', 'board', '.x-bw')):
                q.goto(U + h); q.wait_for_selector(w, timeout=30000); q.wait_for_timeout(600)
                q.screenshot(path=W + '/qa/p5c-%s-%s-%s.png' % (tag, name, theme))
                check('no overflow %s %s %s' % (tag, name, theme), overflow(q) <= 0, overflow(q))
            c.close()
    br.close()

print('checks %d of %d' % (passed, len(checks)))
print('errors %d' % len(errors))
for e in errors[:10]: print('  ', e)
