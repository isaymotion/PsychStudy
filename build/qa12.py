"""Pass 6b QA: Weak topics by tag + "Drill my 3 weakest", streak + daily goal.
Seeds real Kaplan ch05 / DSM ch03 / Stahl ch05 ids (build/qa12_fixture.js) so tags rank in a known order; checks the tag
list (top tag, flashcard-only tag has no drill, no-miss tags left out), the 3-weakest picks (tags with questions only), the
drill it builds (20 questions, each group's tagged questions taken first, focus kept in history, result label), a single
tag drill; the daily counter from hub ratings and answers, book logs (DSM activity, MI days, Kaplan examHistory) and the
bridge (Kaplan n, Stahl changed records, Shea reps; another tab's write not counted), streak and best, goal setting,
calendar, home strip; search; phone/desktop x light/dark screenshots (qa/p6b-*), no overflow, no JS errors.
Needs the local server. Expects "checks N of N", "errors 0"."""
import os, json, subprocess
from playwright.sync_api import sync_playwright
VER = __import__('re').search(r"version: '([^']+)'", open('/home/claude/PsychStudy/data/app-meta.js').read()).group(1)   # was hard-coded 1.8.0

U = 'http://127.0.0.1:8765/PsychStudy/'
W = os.environ.get('PS_WORK', '/home/claude')
os.makedirs(W + '/qa', exist_ok=True)
F = json.loads(subprocess.check_output(['node', W + '/build/qa12_fixture.js']))
TAGS = {'kaplan': dict(F['k']['tags']), 'dsm': dict(F['d']['tags']), 'stahl': dict(F['s']['tags'])}
checks, passed, errors = [], 0, []

def check(name, ok, info=''):
    global passed
    checks.append(name)
    if ok: passed += 1
    print(('PASS ' if ok else 'FAIL ') + name + ('' if ok else '  ' + str(info)[:300]))
def store(pg, k):
    return pg.evaluate('k => JSON.parse(localStorage.getItem(k) || "null")', k)
def put(pg, k, v):
    pg.evaluate('([k, v]) => localStorage.setItem(k, JSON.stringify(v))', [k, v])
def go(pg, h, wait='.wrap'):
    pg.goto('about:blank'); pg.goto(U + h); pg.wait_for_selector(wait, timeout=30000); pg.wait_for_timeout(300)
def overflow(pg):
    return pg.evaluate('() => document.documentElement.scrollWidth - document.documentElement.clientWidth')
def rec(n, l):
    return {'i': 0, 'e': 2.3, 'r': 0, 'l': l, 'n': n, 'd': 99999}
def answer_all(pg):
    ex = store(pg, 'p:v1:xExam')
    for _ in range(len(ex['items'])):
        pg.locator('[data-xa]').first.click(); pg.wait_for_timeout(30)
        nx = pg.locator('#x-next')
        if nx.count(): nx.click(); pg.wait_for_timeout(30)
    pg.click('#x-end'); pg.wait_for_url('**#/exam/r/*', timeout=30000); pg.wait_for_timeout(400)

with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome')
    ctx = br.new_context(viewport={'width': 1280, 'height': 900})
    pg = ctx.new_page()
    pg.on('pageerror', lambda e: errors.append(('pageerror', str(e))))
    pg.on('console', lambda m: m.type == 'error' and errors.append((pg.url, m.text)))
    pg.on('dialog', lambda d: d.accept())
    go(pg, ''); pg.evaluate('() => localStorage.clear()')
    TODAY = pg.evaluate('() => { var d = new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000); }')

    # ---- seed: Kaplan Diagnosis 10/10 missed, Kaplan flash tag 3/3, Kaplan Differential 0/3, DSM 4 of 8, Stahl 2 of 7 ----
    ks = {}
    for i in F['k']['ids']: ks['ch05/cases/' + i] = rec(2, 2)
    for i in F['kflash']['ids'][:3]: ks['ch05/diagnosis/' + i] = rec(1, 1)
    for i in F['k']['other'][:3]: ks['ch05/cases/' + i] = rec(1, 0)
    ds = {('ch03/cases/' + i): rec(2, 1) for i in F['d']['ids']}
    ss = {}
    for j, i in enumerate(F['s']['ids']): ss['ch05/cases/' + i] = rec(2, 1) if j < 2 else rec(1, 0)
    put(pg, 'ks:v1:srs', ks); put(pg, 'dsm:v1:srs', ds); put(pg, 'sp:v1:srs', ss)

    # ---- Weak topics by tag ----
    go(pg, '#/weak', '#x-wtags')
    pg.wait_for_selector('#x-wtags .x-wt', timeout=30000); pg.wait_for_timeout(300)
    rows = pg.evaluate('() => [...document.querySelectorAll("#x-wtags .x-wt")].map(li => ({h: li.querySelector("h3").textContent, m: li.querySelector(".x-wk__m").textContent, drill: !!li.querySelector("[data-tdrill]")}))')
    check('top tag is Kaplan Ch 5 Diagnosis, missed 10 of 10', rows and 'Kaplan' in rows[0]['h'] and 'Diagnosis' in rows[0]['h'] and rows[0]['m'] == 'Missed 10 of 10 tries', rows[:2])
    fl = [r for r in rows if F['kflash']['tag'] in r['h']]
    check('flashcard-only tag listed without a drill', len(fl) == 1 and not fl[0]['drill'], fl)
    check('tags with no misses are left out', not any(F['k']['other'] and 'Differential' in r['h'] for r in rows), rows)
    check('DSM and Stahl tags listed', any('DSM' in r['h'] and F['d']['tag'] in r['h'] for r in rows) and any('Stahl' in r['h'] and F['s']['tag'] in r['h'] for r in rows), rows)
    pg.wait_for_function('() => !/Finding/.test(document.getElementById("x-w3-what").textContent)', timeout=30000)
    w3 = pg.locator('#x-w3-what').text_content()
    check('3 weakest = Kaplan Diagnosis, DSM %s, Stahl %s (flashcard-only tag skipped)' % (F['d']['tag'], F['s']['tag']),
          'Diagnosis' in w3 and F['d']['tag'] in w3 and F['s']['tag'] in w3 and F['kflash']['tag'] not in w3, w3)
    check('chapter list still there (Kaplan ch05 missed 13 of 16)', 'Missed 13 of 16 tries' in pg.locator('.x-wkl').last.text_content())
    pg.click('#x-w3-go'); pg.wait_for_url('**#/exam/go', timeout=60000); pg.wait_for_timeout(300)
    ex = store(pg, 'p:v1:xExam')
    check('drill: 20 questions, untimed, kind drill, 3 focus groups', ex and len(ex['items']) == 20 and not ex['timed'] and ex['kind'] == 'drill' and len(ex['focus']) == 3, ex and (len(ex['items']), ex['kind'], ex.get('focus')))
    by = {}
    for x in ex['items']:
        by.setdefault(x['b'], []).append(x)
    want = {'kaplan': (F['k']['tag'], len(F['k']['ids'])), 'dsm': (F['d']['tag'], len(F['d']['ids'])), 'stahl': (F['s']['tag'], len(F['s']['ids']))}
    ok = all(sum(1 for x in by.get(b, []) if TAGS[b].get(x['id']) == t) == n for b, (t, n) in want.items())
    check('each group takes all its tagged questions first', ok, {b: [TAGS[b].get(x['id']) for x in by.get(b, [])] for b in by})
    check('fillers come from the same chapters', all(x['ch'] == ('ch03' if x['b'] == 'dsm' else 'ch05') for x in ex['items']) and sorted(len(by[b]) for b in by) == [6, 7, 7], {b: len(by[b]) for b in by})
    answer_all(pg)
    H = store(pg, 'p:v1:xExams')
    check('history keeps focus', H and H[0].get('focus') and len(H[0]['focus']) == 3)
    check('result says weak-spot drill', 'weak-spot drill: Kaplan Ch 5 · Diagnosis' in pg.locator('.page__head p').first.text_content(), pg.locator('.page__head p').first.text_content())
    D = store(pg, 'p:v1:xDaily')
    check('20 answers counted as questions today', D and D.get(str(TODAY), {}).get('q') == 20, D)
    go(pg, '#/exam', '#x-ex-go')
    check('history line says weak-spot drill', 'weak-spot drill' in pg.locator('.x-hist').first.text_content())
    go(pg, '#/weak', '#x-wtags'); pg.wait_for_selector('#x-wtags [data-tdrill]', timeout=30000)
    btn = pg.locator('#x-wtags [data-tdrill]').first
    tg = btn.get_attribute('data-tdrill').split('|')
    btn.click(); pg.wait_for_url('**#/exam/go', timeout=60000); pg.wait_for_timeout(200)
    ex = store(pg, 'p:v1:xExam')
    check('single tag drill: only that tag', ex and len(ex['focus']) == 1 and ex['items'] and all(TAGS[x['b']].get(x['id']) == tg[2] for x in ex['items']), ex and [TAGS[x['b']].get(x['id']) for x in ex['items']])
    pg.evaluate('() => localStorage.removeItem("p:v1:xExam")')

    # ---- daily goal: hub rating, book logs, streak ----
    put(pg, 'p:v1:xDaily', {str(TODAY - 1): {'c': 25, 'q': 0}, str(TODAY - 2): {'c': 5, 'q': 20}, str(TODAY - 5): {'c': 30, 'q': 0}})
    put(pg, 'ks:v1:srs', {'ch05/diagnosis/' + F['kdue']: {'i': 1, 'e': 2.5, 'r': 1, 'l': 0, 'n': 1, 'd': TODAY}})
    go(pg, '#/review', '#x-rev-go'); pg.click('#x-rev-go'); pg.wait_for_selector('#x-show', timeout=30000)
    pg.click('#x-show'); pg.click('[data-g="3"]'); pg.wait_for_timeout(200)
    D = store(pg, 'p:v1:xDaily')
    check('Daily review rating counted as a card', D[str(TODAY)] == {'c': 1, 'q': 0}, D.get(str(TODAY)))
    put(pg, 'dsm:v1:activity', {str(TODAY): 3, str(TODAY - 1): 9})
    put(pg, 'mt:v1:days', {str(TODAY): {'c': 2, 'q': 1, 'd': 1, 'done': 0}})
    put(pg, 'ks:v1:examHistory', [{'id': 'e1', 'at': pg.evaluate('Date.now()'), 'items': [{'k': 'a', 'a': 1}, {'k': 'b', 'a': None}, {'k': 'c', 'a': 0}]}])
    S = pg.evaluate('() => PS_DAILY.stats()')
    check('today = 1 hub + 3 DSM + 3 MI + 2 Kaplan exam = 9', S['today'] == 9 and S['parts'] == {'ps': 1, 'dsm': 3, 'mi': 3, 'kaplan': 2}, S['parts'])
    check('streak 2 (today not yet met), best 2', S['streak'] == 2 and S['best'] == 2 and not S['met'], (S['streak'], S['best']))
    go(pg, '', '.goal')
    gs = pg.locator('.goal').text_content()
    check('home strip: 9 of 20, 2-day streak', '9' in gs and 'of 20' in gs and '2-day streak' in gs, gs)
    pg.click('.goal'); pg.wait_for_selector('input[name="xgoal"]')
    check('goal page tiles', pg.locator('.x-bcount div').first.text_content().startswith('9/20'), pg.locator('.x-bcount').text_content())
    check('calendar has 35 days, today outlined', pg.locator('.x-gcal .x-gc').count() == 35 and pg.locator('.x-gcal .is-today').count() == 1)
    pg.check('input[name="xgoal"][value="10"]', force=True); pg.wait_for_timeout(300)
    S = pg.evaluate('() => PS_DAILY.stats()')
    check('goal 10: today 9 not met, streak 2, best 2', store(pg, 'p:v1:xGoal') == 10 and not S['met'] and S['streak'] == 2 and S['best'] == 2, (S['streak'], S['best']))
    check('calendar marks 3 met days', pg.locator('.x-gcal .is-met').count() == 3, pg.locator('.x-gcal .is-met').count())
    pg.fill('#x-goal-n', '37'); pg.click('#x-goal-set'); pg.wait_for_timeout(300)
    check('own goal 37 saved', store(pg, 'p:v1:xGoal') == 37 and pg.locator('#x-goal-n').input_value() == '37')
    pg.fill('#x-goal-n', '9'); pg.keyboard.press('Enter'); pg.wait_for_timeout(300)
    S = pg.evaluate('() => PS_DAILY.stats()')
    check('own goal 9 (Enter): met, streak 3, best 3', store(pg, 'p:v1:xGoal') == 9 and S['met'] and S['streak'] == 3 and S['best'] == 3, (S['streak'], S['best']))
    check('today tile says goal reached', 'goal reached' in pg.locator('.x-bcount div').first.text_content())
    pg.fill('#x-goal-n', '0'); pg.click('#x-goal-set'); pg.wait_for_timeout(200)
    check('goal 0 refused', store(pg, 'p:v1:xGoal') == 9)
    put(pg, 'p:v1:xGoal', 20)

    # ---- bridge: book pages ----
    base = store(pg, 'p:v1:xDaily')[str(TODAY)]
    go(pg, 'kaplan/#/', '.topbar')
    pg.evaluate('''() => { var S = JSON.parse(localStorage.getItem("ks:v1:srs")); var k = Object.keys(S)[0]; S[k].n += 2; S[k].d += 3;
                         S["ch05/diagnosis/zz-new"] = {i:2,e:2.5,r:1,l:0,n:1,d:1}; localStorage.setItem("ks:v1:srs", JSON.stringify(S)); }''')
    go(pg, '', '.goal')
    D = store(pg, 'p:v1:xDaily')[str(TODAY)]
    check('Kaplan section: 3 ratings counted from n (2 + 1 new)', D.get('bk', {}).get('kaplan') == 3, D)
    go(pg, 'kaplan/#/', '.topbar')
    go(pg, '', '.goal')
    check('reopening without study adds nothing', store(pg, 'p:v1:xDaily')[str(TODAY)].get('bk', {}).get('kaplan') == 3)
    put(pg, 'sp:v1:srs', {'ch05/cases/a': rec(1, 0)})
    go(pg, 'stahl/#/', '.topbar')
    pg.evaluate('''() => { var S = JSON.parse(localStorage.getItem("sp:v1:srs")); S["ch05/cases/a"].d = 5; S["ch05/cases/b"] = {i:1,e:2.5,r:1,l:0,d:3}; localStorage.setItem("sp:v1:srs", JSON.stringify(S)); }''')
    go(pg, '', '.goal')
    check('Stahl section: 2 changed cards counted', store(pg, 'p:v1:xDaily')[str(TODAY)].get('bk', {}).get('stahl') == 2)
    put(pg, 'pit.progress.v1', {'cards': {'ch1:Rapport': {'box': 1, 'due': 0, 'reps': 1}}, 'quiz': {}})
    go(pg, 'shea/#/', '.topbar')
    pg.evaluate('''() => { var P = JSON.parse(localStorage.getItem("pit.progress.v1")); P.cards["ch1:Rapport"].reps = 3; localStorage.setItem("pit.progress.v1", JSON.stringify(P)); }''')
    go(pg, '', '.goal')
    check('Shea section: 2 reviews counted from reps', store(pg, 'p:v1:xDaily')[str(TODAY)].get('bk', {}).get('shea') == 2)
    # another tab's write (PsychStudy Daily review) is not counted by the open Kaplan page
    k1 = store(pg, 'p:v1:xDaily')[str(TODAY)]['bk']['kaplan']
    go(pg, 'kaplan/#/', '.topbar')
    p2 = ctx.new_page(); p2.goto(U + '#/'); p2.wait_for_selector('.goal')
    p2.evaluate('''() => { var S = JSON.parse(localStorage.getItem("ks:v1:srs")); var k = Object.keys(S)[0]; S[k].n += 5; localStorage.setItem("ks:v1:srs", JSON.stringify(S)); }''')
    p2.close(); pg.wait_for_timeout(300)
    pg.evaluate('''() => { var S = JSON.parse(localStorage.getItem("ks:v1:srs")); var k = Object.keys(S)[0]; S[k].n += 1; localStorage.setItem("ks:v1:srs", JSON.stringify(S)); }''')
    go(pg, '', '.goal')
    check("another tab's 5 not counted, this page's 1 is", store(pg, 'p:v1:xDaily')[str(TODAY)]['bk']['kaplan'] == k1 + 1, store(pg, 'p:v1:xDaily')[str(TODAY)])
    S = pg.evaluate('() => PS_DAILY.stats()')
    check('book counts show in today’s parts', S['parts'].get('kaplan') == 2 + k1 + 1 and S['parts'].get('stahl') == 2 and S['parts'].get('shea') == 2, S['parts'])

    # ---- search and nav ----
    pg.keyboard.press('/'); pg.keyboard.type('daily goal'); pg.wait_for_timeout(500)
    check('search finds Streak and daily goal', 'Streak and daily goal' in pg.evaluate('() => document.body.innerText'))
    pg.keyboard.press('Escape')
    check('menu has Streak and daily goal', pg.locator('#sidenav a[href="#/goal"]').count() >= 1)
    check('version ' + VER, pg.evaluate('APP_META.version') == VER)

    # ---- screenshots ----
    for vw, vh, tag in [(390, 844, 'phone'), (1280, 900, 'desktop')]:
        for th in ['light', 'dark']:
            c2 = br.new_context(viewport={'width': vw, 'height': vh}, color_scheme=th)
            q = c2.new_page(); q.on('pageerror', lambda e: errors.append(('pageerror', str(e))))
            q.goto(U); q.evaluate('([a,b,c,d]) => { for (var k in a) localStorage.setItem(k, JSON.stringify(a[k])); }', [{'ks:v1:srs': ks, 'dsm:v1:srs': ds, 'sp:v1:srs': ss, 'p:v1:xDaily': store(pg, 'p:v1:xDaily'), 'dsm:v1:activity': {str(TODAY - 3): 25}}, 0, 0, 0])
            for h, name, w in [('', 'home', '.goal'), ('#/goal', 'goal', '.x-gcal'), ('#/weak', 'weak', '#x-wtags .x-wt')]:
                q.goto('about:blank'); q.goto(U + h); q.wait_for_selector(w, timeout=30000); q.wait_for_timeout(500)
                q.screenshot(path='%s/qa/p6b-%s-%s-%s.png' % (W, name, tag, th), full_page=(name != 'home'))
                check('%s %s %s: no overflow' % (name, tag, th), overflow(q) <= 0, overflow(q))
            c2.close()
    br.close()

print('checks %d of %d' % (passed, len(checks)))
print('errors %d' % len(errors))
for e in errors: print('ERR', e)
