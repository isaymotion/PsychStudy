"""Pass 7a QA: confidence tap, mistake notebook, board readiness map, and the Drugs list with Kaplan's filters and bars.
Takes a real 12-question untimed exam (Kaplan + DSM-5-TR): Q1 right but "Guess", Q2 wrong but "Sure", Q3 right first then
changed to wrong, Q4 left unanswered, the rest answered. Checks the results page (How sure table, confidence tags, reason
boxes), the hub keys (xConf, xLucky, xNotes with the auto "changed" reason, DSM's own dsm:v1:log), the notebook (chart,
filters, reason + note saved), Mistakes (Lucky guesses card, recheck clears with Sure, a guessed right answer keeps a
mistake open), Weak topics card, the readiness map (28 x 5, statuses, sort), home tiles and menu; Drugs (class and
indication selects, low chips filter by Kaplan's levels, coloured bars, group Drill/Compare, grp- deck scope, bars on
class, drug and compare pages); phone/desktop x light/dark screenshots (qa/p7a-*), no overflow, no JS errors.
Needs the local server. Expects "checks N of N", "errors 0"."""
import os
from playwright.sync_api import sync_playwright
VER = __import__('re').search(r"version: '([^']+)'", open('/home/claude/PsychStudy/data/app-meta.js').read()).group(1)

U = 'http://127.0.0.1:8765/PsychStudy/'
W = os.environ.get('PS_WORK', '/home/claude')
os.makedirs(W + '/qa', exist_ok=True)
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
ANS = '''x => { var A = PSX.books[x.b].ans && PSX.books[x.b].ans[x.ch]; if (!A) return null;
  var m = new RegExp('(^|,)' + String(x.id).replace(/[.*+?^${}()|[\\]\\\\]/g, '\\\\$&') + '=(\\\\d+)').exec(A); return m ? +m[2] : null; }'''

with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome')
    ctx = br.new_context(viewport={'width': 1280, 'height': 900})
    pg = ctx.new_page()
    pg.on('pageerror', lambda e: errors.append(('pageerror', str(e))))
    pg.on('console', lambda m: m.type == 'error' and errors.append((pg.url, m.text)))
    pg.on('dialog', lambda d: d.accept())
    go(pg, ''); pg.evaluate('() => localStorage.clear()')

    # ---- exam with confidence ----
    put(pg, 'p:v1:xExamPrefs', {'books': ['kaplan', 'dsm'], 'n': 20, 'timed': False, 'mix': 'equal'})
    go(pg, '#/exam', '#x-ex-go')
    check('exam setup: "How sure?" option on by default', pg.locator('#x-confon').is_checked())
    pg.click('#x-ex-go'); pg.wait_for_url('**#/exam/go', timeout=60000); pg.wait_for_selector('[data-xa]', timeout=30000)
    ex = store(pg, 'p:v1:xExam'); items = ex['items']
    answers = [pg.evaluate('x => (' + ANS + ')(x)', x) for x in items]
    check('answer keys found for every question', all(a is not None for a in answers), answers)
    check('How sure? row shows Guess / Unsure / Sure', pg.locator('.x-conf__b').all_text_contents() == ['Guess', 'Unsure', 'Sure'])
    dsm_i = next((i for i, x in enumerate(items) if x['b'] == 'dsm'), None)
    # order the plan so a DSM question is the "sure but wrong" one when possible
    order = list(range(len(items)))
    if dsm_i is not None and dsm_i != 1: order[1], order[dsm_i] = order[dsm_i], order[1]
    plan = {order[0]: 'guess-right', order[1]: 'sure-wrong', order[2]: 'changed', order[3]: 'skip'}
    def wrong(i): return next(o for o in items[i]['o'] if o != answers[i])
    for pos in range(len(items)):
        pg.evaluate("() => { document.querySelector('.x-grid').open = true; }")
        pg.locator('[data-go="%d"]' % pos).click(); pg.wait_for_timeout(60)
        what = plan.get(pos, 'any')
        if what == 'guess-right':
            pg.click('[data-conf="0"]'); pg.wait_for_timeout(40)
            check('Guess button pressed', pg.locator('[data-conf="0"]').get_attribute('aria-pressed') == 'true')
            pg.click('[data-xa="%d"]' % answers[pos])
        elif what == 'sure-wrong':
            pg.click('[data-conf="2"]'); pg.wait_for_timeout(40); pg.click('[data-xa="%d"]' % wrong(pos))
        elif what == 'changed':
            pg.click('[data-xa="%d"]' % answers[pos]); pg.wait_for_timeout(40); pg.click('[data-xa="%d"]' % wrong(pos))
        elif what == 'any':
            pg.click('[data-xa="%d"]' % answers[pos])
        pg.wait_for_timeout(40)
    ex = store(pg, 'p:v1:xExam')
    check('exam keeps confidence and first pick', ex['items'][order[0]].get('c') == 0 and ex['items'][order[1]].get('c') == 2 and ex['items'][order[2]].get('p0') == answers[order[2]], [ex['items'][i] for i in order[:3]])
    pg.click('#x-end'); pg.wait_for_url('**#/exam/r/*', timeout=30000); pg.wait_for_selector('#x-rev-list .x-ri', timeout=30000); pg.wait_for_timeout(300)
    def k(i): x = items[i]; return '%s|%s|%s|%s' % (x['b'], x['ch'], x['d'], x['id'])
    body = pg.locator('main').text_content()
    check('results: How sure you were table', 'How sure you were' in body and 'lucky guess' in body.lower(), body[:400])
    check('results: confidence tags on questions', pg.locator('.x-ri .x-cf--0').count() == 1 and pg.locator('.x-ri .x-cf--2').count() == 1)
    check('results: lucky guess and sure-but-wrong labels', 'Guess: lucky guess' in body and 'Sure: sure but wrong' in body)
    nb = store(pg, 'p:v1:xNotes') or {}
    check('notebook entries for the 2 wrong answers', k(order[1]) in nb and k(order[2]) in nb and k(order[0]) not in nb, list(nb)[:5])
    check('changed answer filled in automatically', nb.get(k(order[2]), {}).get('r') == 'changed' and nb[k(order[2])].get('auto') == 1, nb.get(k(order[2])))
    check('skipped (not timed out) has no notebook entry', k(order[3]) not in nb)
    check('reason boxes on wrong questions only', pg.locator('.x-ri .x-nb').count() == 2, pg.locator('.x-ri .x-nb').count())
    lk = store(pg, 'p:v1:xLucky') or {}
    check('lucky guess stored', list(lk) == [k(order[0])], lk)
    cf = store(pg, 'p:v1:xConf') or {}
    check('xConf in DSM format (lg, fc)', cf.get(k(order[0]), {}).get('lg') == 1 and cf.get(k(order[1]), {}).get('fc') == 1, cf)
    if items[order[1]]['b'] == 'dsm':
        dl = store(pg, 'dsm:v1:log') or {}; dk = '%s/%s/%s' % (items[order[1]]['ch'], items[order[1]]['d'], items[order[1]]['id'])
        check('DSM question logged in DSM’s own log as falsely confident', dl.get(dk, {}).get('fc') == 1 and dl[dk].get('c') == 2, dl.get(dk))
    else:
        check('DSM question logged in DSM’s own log', any(store(pg, 'dsm:v1:log') or {}), 'no dsm')
    check('DSM activity log not written by the hub', store(pg, 'dsm:v1:activity') is None)
    # pick a reason and note on the results page
    box = pg.locator('.x-ri .x-nb[data-nb="%s"]' % k(order[1]))
    box.locator('[data-nr="misread"]').click(); pg.wait_for_timeout(50)
    box.locator('textarea').fill('Read "except" too late'); box.locator('textarea').blur(); pg.wait_for_timeout(100)
    e = (store(pg, 'p:v1:xNotes') or {}).get(k(order[1]), {})
    check('reason and note saved', e.get('r') == 'misread' and e.get('note') == 'Read "except" too late', e)

    # ---- notebook ----
    go(pg, '#/notebook', '#x-nbl .x-nbi')
    rows = pg.evaluate('() => [...document.querySelectorAll(".x-nbc__r")].map(r => r.querySelector(".x-nbc__l").textContent + "=" + r.querySelector(".x-nbc__v").firstChild.textContent)')
    check('chart: one bar per reason (+ none)', len(rows) == 4 or len(rows) == 5, rows)
    check('chart counts misread 1, changed 1', 'Misread the question=1' in rows and 'Changed my answer=1' in rows, rows)
    check('list shows both misses', pg.locator('.x-nbi').count() == 2)
    pg.click('[data-nbf="changed"]'); pg.wait_for_selector('#x-nbl .x-nbi', timeout=30000); pg.wait_for_timeout(300)
    check('filter by reason', pg.locator('.x-nbi').count() == 1 and pg.locator('[data-nbf="changed"]').get_attribute('aria-pressed') == 'true')
    pg.click('[data-nbf="all"]'); pg.wait_for_selector('#x-nbl .x-nbi', timeout=30000); pg.wait_for_timeout(300)

    # ---- mistakes: lucky guesses and a guessed redo ----
    go(pg, '#/mistakes', '.x-mkb--lucky')
    check('Mistakes: Lucky guesses card with Recheck', 'question you got right by guessing' in pg.locator('.x-mkb--lucky').text_content() and pg.locator('a[href="#/mistakes/go/lucky"]').count() == 1)
    go(pg, '#/mistakes/go/lucky', '#x-mk [data-pick]')
    check('recheck asks How sure?', pg.locator('#x-mk .x-conf').count() == 1)
    pg.click('#x-mk [data-conf="2"]'); pg.wait_for_timeout(50)
    pg.click('#x-mk [data-pick="%d"]' % answers[order[0]]); pg.wait_for_timeout(100)
    check('recheck: right + Sure clears the lucky guess', 'Cleared' in pg.locator('#x-mk .x-verdict').text_content() and not (store(pg, 'p:v1:xLucky') or {}), store(pg, 'p:v1:xLucky'))
    go(pg, '#/mistakes/go/' + items[order[1]]['b'], '#x-mk [data-pick]')
    mkbefore = store(pg, items[order[1]]['b'] == 'dsm' and 'dsm:v1:mistakes' or 'ks:v1:mistakes') or {}
    pg.click('#x-mk [data-conf="0"]'); pg.wait_for_timeout(50)
    pg.locator('#x-mk [data-pick]').first.click(); pg.wait_for_timeout(100)
    v = pg.locator('#x-mk .x-verdict').text_content()
    check('mistake redo with Guess never clears', 'Cleared' not in v, v)
    mkafter = store(pg, items[order[1]]['b'] == 'dsm' and 'dsm:v1:mistakes' or 'ks:v1:mistakes') or {}
    check('book mistakes not reduced by a guessed redo', len(mkafter) >= len(mkbefore), (len(mkbefore), len(mkafter)))

    # ---- weak topics card ----
    go(pg, '#/weak', '.wrap')
    check('Weak topics: lucky guesses and false confidence card', pg.locator('.x-cfw').count() == 1 and 'sure of but got wrong' in pg.locator('.x-cfw').text_content())

    # ---- readiness map ----
    go(pg, '#/readiness', '.x-rm')
    check('readiness: 28 topic rows x 5 books', pg.locator('.x-rm tbody tr').count() == 28 and pg.locator('.x-rm thead th').count() == 6)
    st = pg.locator('.x-rm__st').all_text_contents()
    check('readiness: some topic started, others not', any(not s.startswith('Not started') for s in st) and any(s.startswith('Not started') for s in st), st[:6])
    check('readiness: — for books without the topic', pg.locator('.x-rm__na').count() > 0)
    first = pg.locator('.x-rm tbody th a').first.text_content()
    pg.click('input[name="xrsort"][value="least"]', force=True); pg.wait_for_timeout(300)
    check('readiness: least ready first reorders', store(pg, 'p:v1:xReadySort') == 'least')
    check('readiness: topic links open Topic mode', (pg.locator('.x-rm tbody th a').first.get_attribute('href') or '').startswith('#/topic/'))

    # ---- home + menu ----
    go(pg, '', '.hubs')
    hubs = pg.locator('.hub__t').all_text_contents()
    check('home tiles: Mistake notebook and Board readiness map', 'Mistake notebook' in hubs and 'Board readiness map' in hubs, hubs)
    check('home notebook tile counts misses', '2 misses' in pg.locator('a.hub[href="#/notebook"]').text_content())
    check('menu has both', pg.locator('#sidenav a[href="#/notebook"]').count() >= 1 and pg.locator('#sidenav a[href="#/readiness"]').count() >= 1)
    check('version ' + VER, pg.evaluate('APP_META.version') == VER)

    # ---- Drugs ----
    go(pg, '#/drugs', '#dcls')
    check('drugs: class and indication selects', pg.locator('#dcls option').count() == 12 and pg.locator('#dind option').count() > 5, pg.locator('#dcls option').count())
    check('drugs: low chips across classes', pg.locator('[data-low]').count() >= 10)
    olz = pg.locator('li[data-q^="olanzapine "] .dmini__i')
    check('olanzapine row: 4 coloured bars (weight high = 3 red)', olz.count() == 4 and pg.locator('li[data-q^="olanzapine "] .dpips--3').count() >= 1, olz.count())
    check('Updated badge shown', pg.locator('li[data-q^="olanzapine "] .dupd').count() == 1)
    check('Kaplan groups with Drill N cards and Compare', pg.locator('.dsub a[href^="#/drugs/deck/grp-antipsychotics:"]').count() >= 1 and pg.locator('.dsub a[href^="#/drugs/compare/"]').count() > 5)
    pg.select_option('#dcls', 'antipsychotics'); pg.wait_for_selector('[data-low="eps"]', timeout=10000); pg.wait_for_timeout(200)
    chips = pg.locator('[data-low]').all_text_contents()
    check('antipsychotics: chips as in Kaplan', chips == ['Low weight gain', 'Low EPS', 'Low prolactin', 'Low QTc risk', 'Low sedation'], chips)
    n_all = pg.locator('.drows li').count()
    pg.click('[data-low="eps"]'); pg.wait_for_timeout(300)
    lev = pg.evaluate('''() => [...document.querySelectorAll('.drows li')].map(li => li.getAttribute('data-q'))''')
    data_ok = pg.evaluate('''q => q.every(n => { var d = PSD.drugs.find(x => (x.name + ' ').toLowerCase() === n.slice(0, x.name.length + 1)); return d && d.k && d.k.profile && /[NL]/.test(d.k.profile.eps || ''); })''', lev)
    check('Low EPS keeps only drugs Kaplan rates N or L for EPS', 0 < len(lev) < n_all and data_ok, (len(lev), n_all))
    check('Low EPS: quetiapine in, haloperidol out', any(x.startswith('quetiapine') for x in lev) and not any(x.startswith('haloperidol') for x in lev), lev)
    check('note: Stahl-only drugs left out while filtering', pg.locator('.dkonly').count() == 1 and 'Stahl' in pg.locator('.dkonly').text_content())
    check('drugs prefs saved', (store(pg, 'p:v1:drugList') or {}).get('low') == ['eps'])
    pg.fill('#dq', 'quet'); pg.wait_for_timeout(200)
    check('name filter works inside groups', pg.evaluate('() => [...document.querySelectorAll(".drows li")].filter(l => !l.hidden).length') == 1)
    pg.click('#dclear'); pg.wait_for_timeout(300)
    check('Clear filters', (store(pg, 'p:v1:drugList') or {}).get('low') == [] and pg.locator('#dcls').input_value() == 'all')
    href = pg.locator('.dsub a[href^="#/drugs/deck/grp-antipsychotics:"]').first.get_attribute('href')
    ncards = int(pg.locator('.dsub a[href="%s"]' % href).first.text_content().split()[1])
    go(pg, href, '.dtally')
    check('group deck: scope label and card count', 'Antipsychotics' in pg.locator('#dscope').evaluate('s => s.options[s.selectedIndex].text') and pg.locator('.dtally dt').first.text_content() == str(ncards), pg.locator('.dtally dt').first.text_content())
    go(pg, '#/drugs/class/k-antipsychotics', '.dtab--grid')
    check('class page: bars instead of letters', pg.locator('.dtab--grid .dpips').count() > 20 and pg.locator('.dtab--grid .dlvl').count() == 0)
    go(pg, '#/drugs/d/olanzapine', '.dtab--fx')
    check('drug page: bars + words in Kaplan level column', pg.locator('.dtab--fx .dlvlw .dpips').count() >= 3)
    go(pg, '#/drugs/compare/olanzapine,quetiapine', '.dtab--cmp')
    check('compare: bars per profile row', pg.locator('.dtab--cmp .dpips').count() >= 6)

    # ---- screenshots ----
    seed = {k2: store(pg, k2) for k2 in ['p:v1:xNotes', 'p:v1:xConf', 'p:v1:xExams', 'p:v1:xScoreLog', 'ks:v1:mistakes', 'dsm:v1:mistakes', 'ks:v1:examHistory']}
    rid = store(pg, 'p:v1:xExams')[0]['id']
    for vw, vh, tag in [(390, 844, 'phone'), (1280, 900, 'desktop')]:
        for th in ['light', 'dark']:
            c2 = br.new_context(viewport={'width': vw, 'height': vh}, color_scheme=th)
            q = c2.new_page(); q.on('pageerror', lambda e: errors.append(('pageerror', str(e))))
            q.goto(U); q.evaluate('a => { for (var k in a) if (a[k] != null) localStorage.setItem(k, JSON.stringify(a[k])); }', seed)
            for h, name, w in [('#/notebook', 'notebook', '#x-nbl .x-nbi'), ('#/readiness', 'readiness', '.x-rm'), ('#/exam/r/' + rid, 'result', '#x-rev-list .x-ri'),
                               ('#/drugs', 'drugs', '.dmini'), ('#/drugs/class/k-antipsychotics', 'drugclass', '.dtab--grid')]:
                q.goto('about:blank'); q.goto(U + h); q.wait_for_selector(w, timeout=30000); q.wait_for_timeout(500)
                q.screenshot(path='%s/qa/p7a-%s-%s-%s.png' % (W, name, tag, th), full_page=(name in ('readiness', 'notebook')))
                check('%s %s %s: no overflow' % (name, tag, th), overflow(q) <= 0, overflow(q))
            # exam screen with the confidence row
            q.evaluate('() => localStorage.setItem("p:v1:xExamPrefs", JSON.stringify({books:["kaplan"], n:20, timed:true}))')
            q.goto('about:blank'); q.goto(U + '#/exam'); q.wait_for_selector('#x-ex-go'); q.click('#x-ex-go'); q.wait_for_selector('.x-conf', timeout=30000)
            q.click('[data-conf="1"]'); q.wait_for_timeout(200)
            q.screenshot(path='%s/qa/p7a-exam-%s-%s.png' % (W, tag, th))
            check('exam %s %s: no overflow' % (tag, th), overflow(q) <= 0, overflow(q))
            c2.close()
    br.close()

print('checks %d of %d' % (passed, len(checks)))
print('errors %d' % len(errors))
for e in errors: print('ERR', e)
