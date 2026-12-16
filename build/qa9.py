"""Pass 5b QA: Monthly quiz builder (#/quiz).
Builds a quiz with chosen chapters per book, checks the preview, swap and remove, saves it, then opens the shared link in
a fresh browser (another resident) and proves the questions, their order and the answer order are identical; takes the
quiz with one wrong answer and checks the score, the results page and the book's own mistakes; checks the question
sheet, the answer key, the projector round with team scores, "leave out used questions", a 50-question link (2-character
order), phone/desktop x light/dark screenshots (qa/p5b-*), no overflow, no JS errors, and the quiz opening offline.
Needs the local server (handoff section 5). Expects "checks N of N" and "errors 0"."""
import os, re
from playwright.sync_api import sync_playwright

U = 'http://127.0.0.1:8765/PsychStudy/'
W = os.environ.get('PS_WORK', '/home/claude')
os.makedirs(W + '/qa', exist_ok=True)
checks, passed, errors = [], 0, []

def check(name, ok, info=''):
    global passed
    checks.append(name)
    if ok: passed += 1
    print(('PASS ' if ok else 'FAIL ') + name + ('' if ok else '  ' + str(info)))

def store(pg, k):
    return pg.evaluate('k => JSON.parse(localStorage.getItem(k) || "null")', k)

def go(pg, h, wait='.wrap'):
    pg.goto(U + h)
    pg.wait_for_selector(wait, timeout=20000)
    pg.wait_for_timeout(300)

def overflow(pg):
    return pg.evaluate('() => document.documentElement.scrollWidth - document.documentElement.clientWidth')

def builder(pg, plan, secs='60', order='g', avoid=False, title='QA quiz'):
    """plan: {book: (n, [chapter ids] or None for all, on)}"""
    go(pg, '#/quiz', '#qz-draw')
    pg.fill('#qz-title', title)
    for b in ('kaplan', 'stahl', 'dsm'):
        n, chs, on = plan.get(b, (0, None, False))
        box = pg.locator('[data-qon="%s"]' % b)
        if box.is_checked() != on: box.click()
        pg.fill('[data-qn="%s"]' % b, str(n))
        pg.dispatch_event('[data-qn="%s"]' % b, 'change')
        pg.evaluate('''([b, chs]) => { document.querySelectorAll('[data-qch="' + b + '"]').forEach(c => { c.checked = !chs || chs.indexOf(c.value) >= 0; });
                       document.querySelector('[data-qch="' + b + '"]').dispatchEvent(new Event('change', { bubbles: true })); }''', [b, chs])
    pg.locator('input[name="qzsecs"][value="%s"]' % secs).check(force=True)
    pg.locator('input[name="qzorder"][value="%s"]' % order).check(force=True)
    a = pg.locator('#qz-avoid')
    if a.is_checked() != avoid: a.click()
    pg.click('#qz-draw')
    pg.wait_for_selector('#qe-list .x-pq', timeout=30000)
    pg.wait_for_timeout(300)

def sheet(pg):
    """stems and choice texts on the current question list (edit or print)"""
    return pg.evaluate('''() => [...document.querySelectorAll('.x-pq')].map(c => ({ s: c.querySelector('.dq__stem').textContent.trim(),
        ch: [...c.querySelectorAll('.x-pq__ch li')].map(l => l.textContent.replace(/ Answer$/, '').trim()) }))''')

with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome')
    ctx = br.new_context(viewport={'width': 1280, 'height': 900})
    pg = ctx.new_page()
    pg.on('pageerror', lambda e: errors.append(('pageerror', str(e))))
    pg.on('console', lambda m: m.type == 'error' and errors.append((pg.url, m.text)))
    pg.on('dialog', lambda d: d.accept())
    go(pg, '')
    pg.evaluate('() => localStorage.clear()')

    # home tile and nav
    go(pg, '', '.hubs')
    tile = pg.locator('.hubs a.hub[href="#/quiz"]')
    check('home tile is live and opens the builder', tile.count() == 1 and pg.locator('.hub--soon:has-text("Monthly quiz builder")').count() == 0)
    check('menu lists the builder', pg.locator('.sidenav a[href="#/quiz"]').count() >= 1)

    # build: Kaplan 5 from ch01+ch02, Stahl 3 from ch05, DSM 2 from all; grouped, 60 s
    builder(pg, {'kaplan': (5, ['ch01', 'ch02'], True), 'stahl': (3, ['ch05'], True), 'dsm': (2, None, True)})
    d = store(pg, 'p:v1:xQuizDraft')
    items = d['items']
    check('draft has 10 questions', len(items) == 10, len(items))
    check('Kaplan questions only from ch01/ch02', all(x['ch'] in ('ch01', 'ch02') for x in items if x['b'] == 'kaplan'))
    check('Stahl questions only from ch05', all(x['ch'] == 'ch05' for x in items if x['b'] == 'stahl'))
    check('counts per book 5/3/2', [sum(1 for x in items if x['b'] == b) for b in ('kaplan', 'stahl', 'dsm')] == [5, 3, 2])
    check('grouped by book in order', [x['b'] for x in items] == sorted([x['b'] for x in items], key=['kaplan', 'stahl', 'dsm'].index))
    check('preview shows 10 cards each with its answer', pg.locator('.x-pq').count() == 10 and pg.locator('.x-pq__ch li.is-ans').count() == 10)
    pg.screenshot(path=W + '/qa/p5b-edit-desktop.png', full_page=False)

    first = items[0]['id']
    pg.locator('[data-qswap="0"]').click(); pg.wait_for_timeout(600)
    d2 = store(pg, 'p:v1:xQuizDraft')
    check('swap replaces the question from the same chapters', d2['items'][0]['id'] != first and d2['items'][0]['b'] == 'kaplan' and d2['items'][0]['ch'] in ('ch01', 'ch02') and len(d2['items']) == 10 and len({x['id'] for x in d2['items']}) == 10)
    pg.locator('[data-qdel="9"]').click(); pg.wait_for_timeout(300)
    check('remove leaves 9', len(store(pg, 'p:v1:xQuizDraft')['items']) == 9 and pg.locator('.x-pq').count() == 9)
    edit_sheet = sheet(pg)
    pg.click('#qe-save'); pg.wait_for_selector('#qs-link', timeout=10000); pg.wait_for_selector('#qs-qr svg', timeout=10000)
    link = pg.input_value('#qs-link')
    saved = store(pg, 'p:v1:xQuizzes')
    check('saved quiz stored', saved and len(saved) == 1 and len(saved[0]['items']) == 9)
    check('share page has link and QR code', '#/quiz/t/1/60/' in link and pg.locator('#qs-qr svg path').count() == 1, link)
    check('draft cleared after save', store(pg, 'p:v1:xQuizDraft') is None)
    pg.screenshot(path=W + '/qa/p5b-share-desktop.png', full_page=True)
    path = link.split('#/quiz/t/')[1]

    # print sheet = same order and answer order as the preview; no answers shown
    go(pg, '#/quiz/print/' + path, '#qp-body .x-pq')
    pr = sheet(pg)
    check('question sheet matches the preview (order and answer order)', pr == edit_sheet, (len(pr), len(edit_sheet)))
    check('question sheet shows no answers', pg.locator('.x-pq__ch li.is-ans').count() == 0 and pg.locator('.x-print__lines').count() == 1)
    go(pg, '#/quiz/key/' + path, '.x-key tbody tr')
    letters = pg.evaluate('() => [...document.querySelectorAll(".x-key tbody tr td:nth-child(2) > b")].map(b => b.textContent)')
    check('answer key has 9 letters', len(letters) == 9 and all(l in 'ABCDE' for l in letters), letters)
    pg.locator('#qp-why').click()
    check('answer key hides explanations on request', pg.locator('#qp-body.x-key--nowhy').count() == 1)
    # key letters agree with the preview's marked answers
    go(pg, '#/quiz/s/' + saved[0]['id'], '#qs-link')
    pg.click('#qs-edit'); pg.wait_for_selector('#qe-list .x-pq', timeout=20000)
    ans_pos = pg.evaluate('() => [...document.querySelectorAll(".x-pq")].map(c => [...c.querySelectorAll(".x-pq__ch li")].findIndex(l => l.classList.contains("is-ans")))')
    check('answer key letters match the marked answers', ''.join('ABCDE'[i] for i in ans_pos) == ''.join(letters), (ans_pos, letters))
    pg.click('#qe-save'); pg.wait_for_selector('#qs-link')
    check('editing and saving keeps one quiz and the same link', len(store(pg, 'p:v1:xQuizzes')) == 1 and pg.input_value('#qs-link') == link)

    # another resident: fresh browser opens the link
    ctx2 = br.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
    p2 = ctx2.new_page()
    p2.on('pageerror', lambda e: errors.append(('pageerror2', str(e))))
    p2.on('console', lambda m: m.type == 'error' and errors.append((p2.url, m.text)))
    p2.on('dialog', lambda d: d.accept())
    p2.goto(link); p2.wait_for_selector('#qs-take', timeout=20000); p2.wait_for_timeout(300)
    check('shared link opens the quiz landing', 'QA quiz' in p2.locator('h1').text_content() and '5 Kaplan questions' in p2.locator('.page__head').text_content() and p2.locator('#qs-keep').count() == 1)
    p2.screenshot(path=W + '/qa/p5b-landing-phone.png', full_page=True)
    check('landing: no horizontal overflow on a phone', overflow(p2) <= 0, overflow(p2))
    p2.click('#qs-take'); p2.wait_for_selector('#x-ex .dq__stem', timeout=20000)
    seen, wrong_at = [], 3
    for i in range(9):
        p2.wait_for_selector('#x-ex [data-xa]')
        stem = p2.locator('#x-ex .dq__stem').text_content().strip()
        chs = p2.evaluate('() => [...document.querySelectorAll("#x-ex [data-xa]")].map(b => b.querySelector("span:last-child").textContent.trim())')
        seen.append({'s': stem, 'ch': chs})
        k = 'ABCDE'.index(letters[i])
        if i == wrong_at: k = (k + 1) % len(chs)
        p2.locator('#x-ex [data-xa]').nth(k).click(); p2.wait_for_timeout(120)
        if i < 8: p2.locator('#x-next').click(); p2.wait_for_timeout(120)
        if i == 0: p2.screenshot(path=W + '/qa/p5b-take-phone.png')
    check('resident sees the same questions, order and answer order', seen == edit_sheet, [ (a['s'][:40], b['s'][:40]) for a, b in zip(seen, edit_sheet) if a != b][:2])
    check('quiz title shown above the question', p2.locator('.x-qtitle').count() == 1)
    ex = store(p2, 'p:v1:xExam')
    check('timed at 60 s per question', ex['timed'] and ex['limit'] == 540 and ex['kind'] == 'quiz')
    p2.locator('#x-end').click(); p2.wait_for_url(re.compile('#/exam/r/'), timeout=20000); p2.wait_for_selector('.x-ri', timeout=20000)
    check('score is 8 of 9', p2.locator('h1').text_content().startswith('8 of 9'), p2.locator('h1').text_content())
    check('results name the quiz and link back to it', 'QA quiz' in p2.locator('.page__head').text_content() and p2.locator('.crumb a[href^="#/quiz/t/"]').count() == 1)
    H = store(p2, 'p:v1:xExams')
    miss = [x for x in H[0]['items'] if not x['ok']]
    mk = store(p2, {'kaplan': 'ks:v1:', 'stahl': 'sp:v1:', 'dsm': 'dsm:v1:'}[miss[0]['b']] + 'mistakes') if miss else None
    key = miss[0]['ch'] + '/cases/' + miss[0]['id'] if miss else ''
    check('wrong answer saved in the book’s own mistakes with src quiz', mk and key in mk and mk[key].get('src') == 'quiz', (key, mk))
    check('history keeps the quiz title', H[0]['kind'] == 'quiz' and H[0]['quiz']['t'] == 'QA quiz')
    p2.screenshot(path=W + '/qa/p5b-result-phone.png')
    go(p2, '#/quiz/t/' + path, '#qs-keep')
    p2.click('#qs-keep'); p2.wait_for_selector('#qs-link')
    check('resident can save the shared quiz', len(store(p2, 'p:v1:xQuizzes') or []) == 1 and p2.input_value('#qs-link') == link)
    go(p2, '#/quiz', '#qz-draw')
    check('builder lists quizzes taken', p2.locator('a.x-hist[href^="#/exam/r/"]').count() == 1)

    # projector round with teams
    go(pg, '#/quiz/host/' + path, '#qh-go')
    pg.fill('#qh-teams', 'Batch A\nBatch B')
    pg.locator('input[name="qhs"][value="15"]').check(force=True)
    pg.click('#qh-go'); pg.wait_for_selector('#qh-show', timeout=20000); pg.wait_for_timeout(500)
    w = pg.evaluate('() => parseFloat(document.getElementById("qh-bar").style.width)')
    check('projector timer runs', 80 < w < 100, w)
    check('projector shows the same first question', pg.locator('.x-host .dq__stem').text_content().strip() == edit_sheet[0]['s'])
    pg.screenshot(path=W + '/qa/p5b-host-desktop.png')
    pg.click('#qh-show'); pg.wait_for_selector('[data-team="0"]')
    check('reveal marks the answer letter', ('Answer: ' + letters[0]) in pg.locator('.x-host .dq__why').text_content())
    pg.click('[data-team="0"]'); pg.wait_for_selector('#qh-show')
    pg.click('#qh-show'); pg.click('[data-team="-1"]'); pg.wait_for_selector('#qh-show')
    check('round state saved (question 3, Batch A 1)', store(pg, 'p:v1:xHost')['i'] == 2 and store(pg, 'p:v1:xHost')['teams'][0]['s'] == 1)
    pg.click('#qh-end'); pg.wait_for_selector('.x-final')
    check('ending shows the winner', 'Batch A wins' in pg.locator('h1').text_content())

    # leave out used questions
    builder(pg, {'kaplan': (20, ['ch01', 'ch02'], True)}, avoid=True, title='Second quiz')
    used = {(x['b'], x['ch'], x['id']) for x in store(pg, 'p:v1:xQuizzes')[0]['items']}
    new = {(x['b'], x['ch'], x['id']) for x in store(pg, 'p:v1:xQuizDraft')['items']}
    check('"leave out used questions" avoids the saved quiz', len(new) == 20 and not (used & new))

    # 50-question link (two-character order) round trip, mixed order
    builder(pg, {'kaplan': (40, None, True), 'stahl': (6, None, True), 'dsm': (4, None, True)}, secs='0', order='m', title='Big quiz')
    big = sheet(pg)
    pg.click('#qe-save'); pg.wait_for_selector('#qs-link')
    blink = pg.input_value('#qs-link'); bpath = blink.split('#/quiz/t/')[1]
    check('50-question link uses 2-character order and is untimed', bpath.startswith('1/0/') and len(bpath.split('/')[-1]) == 100, len(bpath))
    go(pg, '#/quiz/print/' + bpath, '#qp-body .x-pq')
    check('50-question link gives the same quiz back', sheet(pg) == big)
    print('link length', len(blink))
    mixed = [x['b'] for x in store(pg, 'p:v1:xQuizzes')[0]['items']]
    check('mixed order mixes the books', mixed != sorted(mixed, key=['kaplan', 'stahl', 'dsm'].index))

    # broken link
    go(pg, '#/quiz/t/1/0/zz/Broken/k99!x!1/0')
    check('broken link shows a helpful page', 'does not work' in pg.locator('h1').text_content())

    # screenshots: phone/desktop x light/dark, overflow
    for theme in ('light', 'dark'):
        for vw, name in ((390, 'phone'), (1280, 'desktop')):
            c = br.new_context(viewport={'width': vw, 'height': 844}, color_scheme=theme)
            q = c.new_page()
            q.on('pageerror', lambda e: errors.append(('pageerror3', str(e))))
            q.goto(U); q.evaluate('s => localStorage.setItem("p:v1:xQuizzes", s)', __import__('json').dumps(store(pg, 'p:v1:xQuizzes')))
            for h, tag in (('#/quiz', 'builder'), ('#/quiz/s/' + store(pg, 'p:v1:xQuizzes')[0]['id'], 'share'), ('#/quiz/key/' + path, 'key')):
                q.goto(U + h); q.wait_for_selector('.wrap'); q.wait_for_timeout(900)
                q.screenshot(path=W + '/qa/p5b-%s-%s-%s.png' % (tag, name, theme), full_page=False)
                check('no overflow %s %s %s' % (tag, name, theme), overflow(q) <= 0, overflow(q))
            c.close()

    # offline: Kaplan, Stahl and DSM downloaded, then the quiz opens and loads its questions with no connection
    go(pg, '#/books/offline', '.wrap')
    pg.wait_for_function('() => navigator.serviceWorker && navigator.serviceWorker.controller', timeout=20000)
    for b in ('kaplan', 'stahl', 'dsm'):
        pg.click('[data-off-get=%s]' % b)
        pg.wait_for_function('b => { var o = JSON.parse(localStorage.getItem("p:v1:offline") || "{}"); return !!o[b]; }', arg=b, timeout=240000)
    ctx.set_offline(True)
    pg.goto(U + '#/quiz/print/' + path); pg.wait_for_selector('#qp-body .x-pq', timeout=20000)
    check('offline: quiz questions load from downloaded books', sheet(pg) == edit_sheet)
    pg.goto(U + '#/quiz/s/' + store(pg, 'p:v1:xQuizzes')[-1]['id']); pg.wait_for_selector('#qs-qr svg', timeout=20000)
    check('offline: QR code still draws', pg.locator('#qs-qr svg').count() == 1)
    ctx.set_offline(False)
    br.close()

errors = [e for e in errors if 'ERR_INTERNET_DISCONNECTED' not in str(e)]
print('checks %d of %d' % (passed, len(checks)))
print('errors %d' % len(errors))
for e in errors[:10]: print('  ', e)
