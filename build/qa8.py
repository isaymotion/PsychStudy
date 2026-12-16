"""Pass 5a QA: cross-book Daily review, Board exam, Mistakes, Weak topics.
Seeds real progress in each book's own keys, drives every flow, and checks what was written back is in each book's
own format. Then checks the books still read it, phone/desktop x light/dark screenshots (qa/p5a-*), no overflow,
no JS errors, and an offline exam from a downloaded book. Needs the local server (section 5 of the handoff).
Expects "checks N of N" and "errors 0"."""
import json, subprocess, os
from playwright.sync_api import sync_playwright

U = 'http://127.0.0.1:8765/PsychStudy/'
W = os.environ.get('PS_WORK', '/home/claude')
F = json.loads(subprocess.check_output(['node', W + '/build/qa8_fixture.js']))
os.makedirs(W + '/qa', exist_ok=True)
checks, passed, errors = [], 0, []

def check(name, ok, info=''):
    global passed
    checks.append(name)
    if ok: passed += 1
    print(('PASS ' if ok else 'FAIL ') + name + ('' if ok else '  ' + str(info)))

SEED = """(F) => {
  localStorage.clear();
  var t = Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000), due = { i: 1, e: 2.5, r: 1, l: 1, d: t - 1 };
  var ks = {}; ks[F.k_case] = due; ks[F.k_dx] = { i: 1, e: 2.5, r: 1, l: 0, n: 1, d: t }; ks['ch05/foundations/zz-none'] = due;
  localStorage.setItem('ks:v1:srs', JSON.stringify(ks));
  localStorage.setItem('ks:v1:examHistory', JSON.stringify([{ id: 'e1', kind: 'exam', items: [{ k: F.k_case, a: (F.k_case_ans + 1) % 5 }, { k: F.k_case, a: F.k_case_ans }] }]));
  var sp = {}; sp[F.s_vig] = due; sp[F.s_mech] = due; localStorage.setItem('sp:v1:srs', JSON.stringify(sp));
  var ds = {}; ds[F.d_vig] = due; ds[F.d_mn] = due; localStorage.setItem('dsm:v1:srs', JSON.stringify(ds));
  var dm = {}; dm[F.d_case] = { n: 2, t: Date.now(), src: 'exam' }; localStorage.setItem('dsm:v1:mistakes', JSON.stringify(dm));
  var mi = {}; mi[F.mi_card] = due; localStorage.setItem('mt:v1:srs', JSON.stringify(mi));
  var mq = {}; mq[F.mi_q] = [1, 6]; localStorage.setItem('mt:v1:qstat', JSON.stringify(mq));
  var sc = {}; sc[F.shea_card] = { box: 1, due: Date.now() - 1000, reps: 1 };
  localStorage.setItem('pit.progress.v1', JSON.stringify({ practice: { keep: 1 }, quiz: { ch1: 50 }, sims: {}, cards: sc, drills: {}, bookmarks: { b: 1 } }));
}"""

def store(pg, k):
    return pg.evaluate('k => JSON.parse(localStorage.getItem(k) || "null")', k)

def today(pg):
    return pg.evaluate('() => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000)')

def answer_review(pg, n_max=30):
    done = 0
    for _ in range(n_max):
        a = pg.locator('#x-area')
        if a.locator('[data-g]').count() == 0 and a.locator('#x-show').count() == 0 and a.locator('[data-pick]:not([disabled])').count() == 0 and a.locator('#x-step').count() == 0:
            break
        if a.locator('#x-show').count(): a.locator('#x-show').click()
        elif a.locator('#x-step').count(): a.locator('#x-step').click()
        elif a.locator('[data-pick]:not([disabled])').count(): a.locator('[data-pick]').first.click()
        elif a.locator('[data-g="3"]').count(): a.locator('[data-g="3"]').click(); done += 1
        pg.wait_for_timeout(120)
    return done

with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome')
    ctx = br.new_context(viewport={'width': 1280, 'height': 900})
    pg = ctx.new_page()
    pg.on('pageerror', lambda e: errors.append(('pageerror', str(e))))
    pg.on('console', lambda m: m.type == 'error' and errors.append((pg.url, m.text)))
    pg.goto(U); pg.wait_for_timeout(800)
    pg.evaluate(SEED, F)
    T = today(pg)

    # --- home tiles ---
    pg.goto(U + '#/'); pg.wait_for_timeout(600)
    home = pg.inner_text('main')
    check('home: Daily review tile shows due count', '9 cards due across your books' in home, home[home.find('Daily review'):][:80])
    check('home: Mistakes tile shows count', '1 question to redo' in home)
    check('home: no "all books in pass 5" tiles left', 'all books in pass 5' not in home)

    # --- daily review ---
    pg.goto(U + '#/review'); pg.wait_for_timeout(1200)
    txt = pg.inner_text('main')
    check('review: lists five books', all(x in txt for x in ['Kaplan', 'Stahl', 'DSM-5-TR', 'Motivational', 'Shea']))
    pg.click('#x-rev-go'); pg.wait_for_timeout(3000)
    first = pg.inner_text('#x-area')
    check('review: session starts with 8 cards (unknown key skipped)', first.startswith('8 left'), first[:40])
    n = answer_review(pg)
    check('review: all 8 rated', n == 8, n)
    check('review: done screen', 'Done for today' in pg.inner_text('#x-area'))
    ks, sp, ds, mt, sh = store(pg, 'ks:v1:srs'), store(pg, 'sp:v1:srs'), store(pg, 'dsm:v1:srs'), store(pg, 'mt:v1:srs'), store(pg, 'pit.progress.v1')
    check('review: Kaplan record moved forward, with n', ks[F['k_case']]['d'] > T and ks[F['k_case']].get('n') == 3, ks[F['k_case']])
    check('review: Stahl SM-2 record, no n (Stahl format)', sp[F['s_vig']]['d'] > T and 'n' not in sp[F['s_vig']] and sp[F['s_mech']]['d'] > T, sp)
    check('review: DSM vignette (two steps) and mnemonic rated', ds[F['d_vig']]['d'] > T and ds[F['d_mn']]['d'] > T, ds)
    check('review: MI card rated', mt[F['mi_card']]['d'] > T)
    check('review: Shea Leitner box 1 -> 2, other progress kept', sh['cards'][F['shea_card']]['box'] == 2 and sh['practice'] == {'keep': 1} and sh['quiz'] == {'ch1': 50} and sh['bookmarks'] == {'b': 1}, sh)
    km = store(pg, 'ks:v1:mistakes') or {}
    ok_first = F['k_case_ans'] == 0
    check('review: wrong case answer goes to Kaplan mistakes in its format', (F['k_case'] in km) != ok_first and (ok_first or set(km[F['k_case']]) >= {'n', 't', 'src'}), km)

    # new-cards option
    pg.goto(U + '#/review'); pg.wait_for_timeout(800)
    pg.check('input[name=xfresh][value="1"]'); pg.wait_for_timeout(400)
    pg.uncheck('[data-rb=stahl]'); pg.uncheck('[data-rb=dsm]'); pg.uncheck('[data-rb=shea]'); pg.uncheck('[data-rb=mi]'); pg.wait_for_timeout(400)
    pg.click('#x-rev-go'); pg.wait_for_timeout(4000)
    t2 = pg.inner_text('#x-area')
    check('review: new cards come from Kaplan at its allowance', t2.startswith('20 left') and 'new' in t2.lower(), t2[:60])
    pg.locator('#x-area #x-show, #x-area [data-pick]').first.click(); pg.wait_for_timeout(150)
    if pg.locator('#x-area #x-step').count(): pg.locator('#x-area #x-step').click()
    if pg.locator('#x-area [data-pick]:not([disabled])').count(): pg.locator('#x-area [data-pick]').first.click()
    pg.locator('#x-area [data-g="3"]').click(); pg.wait_for_timeout(200)
    nt = store(pg, 'ks:v1:newToday')
    check('review: new card bumps Kaplan newToday', nt and nt['day'] == T and nt['n'] == 1, nt)
    pg.evaluate("() => localStorage.setItem('p:v1:xReviewPrefs', JSON.stringify({off: [], fresh: false}))")

    # --- board exam ---
    pg.goto(U + '#/exam'); pg.wait_for_timeout(1000)
    for b in ['kaplan', 'stahl', 'dsm', 'mi', 'shea']: pg.check('input[name=xbooks][value=%s]' % b)
    pg.check('input[name=xn][value="20"]'); pg.check('input[name=xmix][value=equal]'); pg.check('input[name=xtimed][value="1"]')
    pg.click('#x-ex-go'); pg.wait_for_timeout(4000)
    ex = store(pg, 'p:v1:xExam')
    books = sorted(set(x['b'] for x in ex['items']))
    check('exam: 20 questions, 4 from each book', len(ex['items']) == 20 and all(sum(1 for x in ex['items'] if x['b'] == b) == 4 for b in books) and len(books) == 5, [len(ex['items']), books])
    check('exam: timer 20:00', ex['limit'] == 1200 and '19:5' in pg.inner_text('#x-ex') or '20:00' in pg.inner_text('#x-ex'))
    for i in range(20):
        pg.locator('#x-ex [data-xa]').first.click(); pg.wait_for_timeout(80)
        if i == 2: pg.click('#x-flag'); pg.wait_for_timeout(80)
        if i < 19: pg.click('#x-next'); pg.wait_for_timeout(80)
    ex = store(pg, 'p:v1:xExam')
    check('exam: answers and flag saved (resume-safe)', all(x['a'] is not None for x in ex['items']) and ex['items'][2]['f'])
    pg.reload(); pg.wait_for_timeout(1800)
    check('exam: resumes after reload on the last question', 'Question 20 of 20' in pg.inner_text('#x-ex'))
    pg.click('#x-end'); pg.wait_for_timeout(2500)
    check('exam: results page', '#/exam/r/' in pg.url and 'of 20' in pg.inner_text('h1'), pg.url)
    H = store(pg, 'p:v1:xExams'); h = H[0]
    wrong = [x for x in h['items'] if not x['ok']]
    check('exam: history saved, no exam in progress', len(H) == 1 and store(pg, 'p:v1:xExam') is None)
    pg.wait_for_timeout(1500)
    check('exam: review list shows every question', pg.locator('.x-ri').count() == 20, pg.locator('.x-ri').count())
    pg.click('[data-xf=flag]'); pg.wait_for_timeout(200)
    check('exam: flagged filter', pg.locator('.x-ri:not([hidden])').count() == 1)
    km, sm, dm, mm, xm = [store(pg, k) or {} for k in ['ks:v1:mistakes', 'sp:v1:mistakes', 'dsm:v1:mistakes', 'mt:v1:mistakes', 'p:v1:xMistakes']]
    def mkey(x):
        return (x['ch'] + '/' + x['d'] + '/' + x['id']) if x['b'] in ('kaplan', 'stahl', 'dsm') else x['ch'] + '/' + x['id']
    where = {'kaplan': km, 'stahl': sm, 'dsm': dm, 'mi': mm, 'shea': xm}
    check('exam: every wrong answer is in its book’s mistakes', all(mkey(x) in where[x['b']] for x in wrong), [(x['b'], mkey(x)) for x in wrong if mkey(x) not in where[x['b']]])
    check('exam: MI mistakes in MI format {n,t}', all(set(v) == {'n', 't'} for v in mm.values()), mm)
    qs = store(pg, 'mt:v1:qstat')
    mi_items = [x for x in h['items'] if x['b'] == 'mi']
    check('exam: MI qstat updated', all(mkey(x) in qs for x in mi_items), qs)

    # --- mistakes ---
    pg.goto(U + '#/mistakes'); pg.wait_for_timeout(1000)
    tot = sum(len(v) for v in [store(pg, k) or {} for k in ['ks:v1:mistakes', 'sp:v1:mistakes', 'dsm:v1:mistakes', 'mt:v1:mistakes', 'p:v1:xMistakes']])
    check('mistakes: Redo all shows total', ('Redo all %d mistake' % tot) in pg.inner_text('main'), tot)
    pg.click('text=Redo all'); pg.wait_for_timeout(3000)
    cleared = 0
    for _ in range(80):
        box = pg.locator('#x-mk')
        if box.locator('[data-pick]:not([disabled])').count():
            # pick the right answer when the card shows it after a first look is impossible; pick first, record outcome
            box.locator('[data-pick]').first.click(); pg.wait_for_timeout(100)
        elif box.locator('#x-step').count(): box.locator('#x-step').click(); pg.wait_for_timeout(100)
        elif box.locator('#x-mk-next').count():
            if 'Cleared' in box.inner_text(): cleared += 1
            box.locator('#x-mk-next').click(); pg.wait_for_timeout(100)
        else: break
    end = pg.inner_text('#x-mk')
    tot2 = sum(len(v) for v in [store(pg, k) or {} for k in ['ks:v1:mistakes', 'sp:v1:mistakes', 'dsm:v1:mistakes', 'mt:v1:mistakes', 'p:v1:xMistakes']])
    check('mistakes: round done and cleared ones removed from the books', 'Round done' in end and tot2 == tot - cleared, [tot, cleared, tot2, end[:80]])

    # --- weak topics ---
    pg.goto(U + '#/weak'); pg.wait_for_timeout(1200)
    wt = pg.inner_text('main')
    check('weak: ranks MI chapter 2 from its quiz stats', 'MI' in wt and 'Ch 2' in wt, wt[:300])
    check('weak: by-book table', pg.locator('.x-table tbody tr').count() >= 3)
    pg.locator('[data-drill^="mi|"]').first.click(); pg.wait_for_timeout(3000)
    ex = store(pg, 'p:v1:xExam')
    check('weak: drill is an untimed exam from one chapter', ex and ex['kind'] == 'drill' and not ex['timed'] and len(set((x['b'], x['ch']) for x in ex['items'])) == 1 and 1 <= len(ex['items']) <= 10, ex and ex['items'][:2])
    for i in range(len(ex['items'])):
        pg.locator('#x-ex [data-xa]').first.click(); pg.wait_for_timeout(60)
        if pg.locator('#x-next').count(): pg.click('#x-next'); pg.wait_for_timeout(60)
    pg.click('#x-end'); pg.wait_for_timeout(2000)
    check('weak: drill result says topic drill', 'topic drill' in pg.inner_text('main'))

    # --- the books still read it ---
    km = store(pg, 'ks:v1:mistakes') or {}
    pg.goto(U + 'kaplan/#/mistakes'); pg.wait_for_timeout(2500)
    kt = pg.inner_text('main')
    nk = len([k for k in km])
    check('kaplan: its own Mistakes page shows the same count', (nk == 0 and 'No mistakes yet' in kt) or (('%d case' % nk) in kt), [nk, kt[:200]])
    pg.goto(U + 'stahl/'); pg.wait_for_timeout(2500)
    check('stahl: opens with the written progress, no errors', 'Stahl' in pg.title())

    # --- looks: phone/desktop x light/dark ---
    for vw, vh, tag in [(390, 844, 'phone'), (1280, 900, 'desktop')]:
        for th in ['light', 'dark']:
            pg.set_viewport_size({'width': vw, 'height': vh})
            pg.goto(U); pg.evaluate('t => localStorage.setItem("p:v1:theme", JSON.stringify(t))', th)
            for route in ['#/review', '#/exam', '#/mistakes', '#/weak', '#/exam/r/' + H[0]['id']]:
                pg.goto(U + route); pg.reload(); pg.wait_for_timeout(1500)
                ov = pg.evaluate('() => document.documentElement.scrollWidth - window.innerWidth')
                if ov > 1: check('no overflow %s %s %s' % (tag, th, route), False, ov)
                name = route.strip('#/').split('/')[0]
                if route.startswith('#/exam/r'): name = 'result'
                pg.screenshot(path='%s/qa/p5a-%s-%s-%s.png' % (W, tag, th, name), full_page=False)
            pg.goto(U + '#/review'); pg.wait_for_timeout(800)
    check('no horizontal overflow on any page', not any(c.startswith('no overflow') for c in checks))
    pg.evaluate('() => localStorage.removeItem("p:v1:theme")')
    pg.set_viewport_size({'width': 1280, 'height': 900})

    # --- offline: exam from a downloaded book ---
    pg.goto(U + '#/books'); pg.wait_for_timeout(1500)
    pg.evaluate("() => navigator.serviceWorker.ready")
    pg.reload(); pg.wait_for_timeout(1500)
    pg.click('[data-off-get=mi]'); pg.wait_for_timeout(8000)
    check('offline: MI downloaded', 'Downloaded for offline' in pg.inner_text('#bk-mi'))
    pg.goto(U + '#/exam'); pg.wait_for_timeout(1500)
    ctx.set_offline(True)
    pg.reload(); pg.wait_for_timeout(2000)
    for b in ['kaplan', 'stahl', 'dsm', 'shea']: pg.uncheck('input[name=xbooks][value=%s]' % b)
    pg.check('input[name=xbooks][value=mi]'); pg.check('input[name=xn][value="20"]')
    pg.click('#x-ex-go'); pg.wait_for_timeout(3500)
    check('offline: exam from MI loads', '#/exam/go' in pg.url and 'Question 1 of 20' in pg.inner_text('#x-ex'), pg.inner_text('main')[:200])
    ctx.set_offline(False)
    br.close()

errs = [e for e in errors if 'ERR_INTERNET_DISCONNECTED' not in str(e) and 'fonts.g' not in str(e)]
for e in errs: print('ERR', e)
print('checks %d of %d' % (passed, len(checks)))
print('errors %d' % len(errs))
