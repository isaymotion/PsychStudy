"""Pass 6a QA: Board exam chapter picker + unseen questions first, score trend chart, Download all on the Books page.
Checks: picker per ticked book (hidden for unticked), range -> "Ch 1-20" and counts, prefs saved, exam drawn only from the
chosen chapters with ex.part; unseen first for Kaplan (examHistory), Shea (hub xMistakes) and MI (qstat; ids known only after
its file loads) with the unseen counts shown; finishing an exam writes p:v1:xScoreLog and the history line shows the part;
trend chart (20 newest exam/quiz points, drills left out, xExams merged without duplicates, tiles, tooltip on hover and
keyboard, table view, redraw on resize); Download all skips up-to-date books, downloads the rest one after another and
reports all done, then a downloaded book opens offline; topics.js has no "check" left; phone/desktop x light/dark
screenshots (qa/p6a-*), no overflow, no JS errors. Needs the local server. Expects "checks N of N", "errors 0"."""
import os, json, subprocess, time
from playwright.sync_api import sync_playwright

U = 'http://127.0.0.1:8765/PsychStudy/'
W = os.environ.get('PS_WORK', '/home/claude')
R = W + '/PsychStudy/'
os.makedirs(W + '/qa', exist_ok=True)
def node(js, *args):
    return json.loads(subprocess.check_output(['node', '-e', js] + list(args)))
PSX = node('global.window={};eval(require("fs").readFileSync(process.argv[1],"utf8"));console.log(JSON.stringify(window.PSX))', R + 'review/index.js')
KB = PSX['books']['kaplan']
K_IDS = {c[0]: [x.split('=')[0] for x in KB['ans'][c[0]].split(',')] for c in KB['ch']}
K_CH20 = [c[0] for c in KB['ch'][:20]]
MI1 = node('global.window={MI_CHAPTERS:[]};eval(require("fs").readFileSync(process.argv[1],"utf8"));console.log(JSON.stringify(window.MI_CHAPTERS[0].quiz.map(q=>q.id)))', R + 'mi/data/ch01.js')
TOPICS = open(R + 'data/topics.js').read()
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
def setbooks(pg, books):
    for b in ['kaplan', 'stahl', 'dsm', 'mi', 'shea']:
        cb = pg.locator('input[name="xbooks"][value="%s"]' % b)
        if cb.is_checked() != (b in books): cb.click()
    pg.wait_for_timeout(100)
def meta(pg, b):
    return pg.locator('[data-bmeta="%s"]' % b).text_content()
def start(pg):
    pg.click('#x-ex-go'); pg.wait_for_url('**#/exam/go', timeout=60000); pg.wait_for_timeout(300)
    return store(pg, 'p:v1:xExam')

with sync_playwright() as p:
    br = p.chromium.launch(executable_path='/usr/bin/google-chrome')
    ctx = br.new_context(viewport={'width': 1280, 'height': 900})
    pg = ctx.new_page()
    pg.on('pageerror', lambda e: errors.append(('pageerror', str(e))))
    pg.on('console', lambda m: m.type == 'error' and 'ERR_INTERNET_DISCONNECTED' not in m.text and errors.append((pg.url, m.text)))
    pg.on('dialog', lambda d: d.accept())
    go(pg, ''); pg.evaluate('() => localStorage.clear()')

    # ---- chapter picker ----
    go(pg, '#/exam', '#x-ex-go')
    vis = pg.evaluate('() => [...document.querySelectorAll(".x-chp")].filter(d => !d.hidden).map(d => d.dataset.chp)')
    check('picker shown for ticked books only (default Kaplan, Stahl, DSM)', vis == ['kaplan', 'stahl', 'dsm'], vis)
    check('picker says all chapters by default', pg.locator('[data-chlab="kaplan"]').text_content() == 'All %d chapters' % len(KB['ch']))
    pg.click('[data-chp="kaplan"] > summary')
    pg.select_option('[data-from="kaplan"]', '0'); pg.select_option('[data-to="kaplan"]', '19')
    pg.click('[data-rng="kaplan"]'); pg.wait_for_timeout(150)
    check('range gives "Ch 1–20"', pg.locator('[data-chlab="kaplan"]').text_content() == 'Ch 1–20', pg.locator('[data-chlab="kaplan"]').text_content())
    n20 = sum(len(K_IDS[c]) for c in K_CH20)
    check('Kaplan count shows chosen of total', meta(pg, 'kaplan').startswith('{:,} of {:,}'.format(n20, 4014)), meta(pg, 'kaplan'))
    check('picker stays open after the change', pg.locator('[data-chp="kaplan"]').evaluate('d => d.open'))
    P = store(pg, 'p:v1:xExamPrefs')
    check('prefs keep the 20 chapters', P and P['chs'].get('kaplan') == K_CH20, P and P.get('chs'))
    pg.locator('input[data-ch="kaplan"][value="%s"]' % K_CH20[4]).click(); pg.wait_for_timeout(100)
    check('single untick: "19 of N chapters"', pg.locator('[data-chlab="kaplan"]').text_content() == '19 of %d chapters' % len(KB['ch']))
    pg.click('[data-rng="kaplan"]'); pg.wait_for_timeout(100)
    setbooks(pg, ['kaplan'])
    check('unticking a book hides its picker', pg.locator('[data-chp="stahl"]').is_hidden())
    pg.check('input[name="xn"][value="20"]', force=True); pg.check('input[name="xtimed"][value="0"]', force=True); pg.wait_for_timeout(100)
    ex = start(pg)
    check('exam drawn only from Kaplan Ch 1–20', len(ex['items']) == 20 and all(x['b'] == 'kaplan' and x['ch'] in K_CH20 for x in ex['items']), [(x['b'], x['ch']) for x in ex['items']][:5])
    check('exam records the part', ex.get('part') == {'kaplan': 'Ch 1–20'}, ex.get('part'))
    # answer 3 then finish
    for i in range(3):
        pg.locator('[data-xa]').first.click(); pg.wait_for_timeout(80)
        pg.click('#x-next'); pg.wait_for_timeout(80)
    pg.click('#x-end'); pg.wait_for_url('**#/exam/r/**', timeout=30000); pg.wait_for_timeout(400)
    LG = store(pg, 'p:v1:xScoreLog')
    check('finishing writes xScoreLog', LG and len(LG) == 1 and LG[0]['n'] == 20 and LG[0]['k'] == 'exam', LG)
    go(pg, '#/exam', '#x-ex-go')
    check('history line shows "Kaplan Ch 1–20"', 'Kaplan Ch 1–20' in pg.locator('.x-hist__m').first.text_content(), pg.locator('.x-hist__m').first.text_content())
    check('no trend chart with one exam', pg.locator('#x-trend').count() == 0)

    # ---- unseen first: Kaplan ch01 via examHistory ----
    ids = K_IDS['ch01']
    pg.evaluate('() => { localStorage.removeItem("p:v1:xExams"); localStorage.removeItem("p:v1:xScoreLog"); }')
    put(pg, 'ks:v1:examHistory', [{'kind': 'exam', 'items': [{'k': 'ch01/cases/' + i, 'a': 0} for i in ids[:-7]]}])
    put(pg, 'p:v1:xExamPrefs', {'books': ['kaplan'], 'n': 20, 'timed': False, 'mix': 'size', 'unseen': True, 'chs': {'kaplan': ['ch01']}})
    go(pg, '#/exam', '#x-ex-go')
    check('Kaplan shows 7 unseen', meta(pg, 'kaplan').endswith('· 7 unseen'), meta(pg, 'kaplan'))
    ex = start(pg)
    got = set(x['id'] for x in ex['items'])
    check('all 7 unseen Kaplan questions drawn first', set(ids[-7:]) <= got and ex.get('fresh') == 7, (sorted(set(ids[-7:]) - got), ex.get('fresh')))
    check('the rest filled from seen ones', len(ex['items']) == 20)
    # unseen off: random mix (still 20, fresh 0)
    pg.evaluate('() => localStorage.removeItem("p:v1:xExam")')
    put(pg, 'p:v1:xExamPrefs', {'books': ['kaplan'], 'n': 20, 'timed': False, 'mix': 'size', 'unseen': False, 'chs': {'kaplan': ['ch01']}})
    go(pg, '#/exam', '#x-ex-go')
    check('unseen count hidden when the option is off', 'unseen' not in meta(pg, 'kaplan'), meta(pg, 'kaplan'))
    pg.click('#x-unseen'); pg.wait_for_timeout(100)
    check('ticking the option shows it at once', meta(pg, 'kaplan').endswith('· 7 unseen') and store(pg, 'p:v1:xExamPrefs')['unseen'] is True)

    # ---- unseen: Shea via hub xMistakes; MI via qstat ----
    pg.evaluate('() => localStorage.removeItem("p:v1:xExam")')
    put(pg, 'p:v1:xMistakes', {'ch1/q%d' % i: {'n': 1, 't': 1, 'src': 'exam'} for i in range(4)})
    put(pg, 'mt:v1:qstat', {'1/' + i: [1, 0] for i in MI1[:15]})
    put(pg, 'p:v1:xExamPrefs', {'books': ['shea', 'mi'], 'n': 10, 'timed': False, 'mix': 'equal', 'unseen': True, 'chs': {'shea': ['ch1'], 'mi': ['1']}})
    go(pg, '#/exam', '#x-ex-go')
    check('Shea ch 1 shows 2 unseen', meta(pg, 'shea').endswith('· 2 unseen'), meta(pg, 'shea'))
    check('MI ch 1 shows 5 unseen', meta(pg, 'mi').endswith('· 5 unseen'), meta(pg, 'mi'))
    ex = start(pg)
    sh = set(x['id'] for x in ex['items'] if x['b'] == 'shea'); mi = set(x['id'] for x in ex['items'] if x['b'] == 'mi')
    check('Shea unseen q4, q5 drawn', {'q4', 'q5'} <= sh, sh)
    check('MI unseen drawn (ids after its file loads)', set(MI1[15:]) <= mi, (sorted(set(MI1[15:]) - mi)))
    check('fresh = 7', ex.get('fresh') == 7, ex.get('fresh'))
    pg.evaluate('() => localStorage.removeItem("p:v1:xExam")')

    # ---- trend chart ----
    now = int(time.time() * 1000); day = 86400000
    log = []
    for i in range(22):
        log.append({'id': 't%d' % i, 'at': now - (30 - i) * day, 's': 20 + i * 2, 'n': 100, 'k': 'quiz' if i % 5 == 0 else 'exam'})
    log.append({'id': 'drill1', 'at': now - day // 2, 's': 1, 'n': 10, 'k': 'drill'})
    put(pg, 'p:v1:xScoreLog', log)
    put(pg, 'p:v1:xExams', [{'id': 't21', 'at': log[21]['at'], 'books': ['kaplan'], 'kind': 'exam', 'score': 62, 'total': 100, 'items': []},
                            {'id': 'old', 'at': now - 60 * day, 'books': ['kaplan'], 'kind': 'exam', 'score': 5, 'total': 50, 'items': []}])
    go(pg, '#/exam', '#x-trend svg')
    pts = pg.locator('#x-trend .x-tr__pt').count()
    check('trend shows the 20 newest exam/quiz points', pts == 20, pts)
    lab = pg.locator('#x-trend .x-tr__lab').text_content()
    check('last point labelled 62% (drill left out)', lab == '62%', lab)
    tiles = pg.locator('.x-tstat__v').all_text_contents()
    check('tiles: last, average of last 5, best', tiles == ['62%', '58%', '62%'], tiles)
    rows = pg.locator('.x-trend__tbl tbody tr').count()
    check('table view has 20 rows', rows == 20, rows)
    pg.locator('#x-trend').scroll_into_view_if_needed(); pg.wait_for_timeout(150)
    hit = pg.locator('#x-trend .x-tr__hit').nth(0).bounding_box()
    pg.mouse.move(hit['x'] + hit['width'] / 2 + 2, hit['y'] + 100); pg.wait_for_timeout(150)
    tip = pg.locator('#x-tr-tip')
    check('hover shows tooltip for the oldest point', tip.is_visible() and '24%' in tip.text_content() and 'Board exam' in tip.text_content(), tip.text_content())
    pg.locator('#x-trend').focus(); pg.keyboard.press('ArrowRight'); pg.wait_for_timeout(100)
    check('keyboard moves along the points', tip.is_visible() and '26%' in tip.text_content(), tip.text_content())
    check('chart sized to its box', abs(pg.locator('#x-trend svg').bounding_box()['width'] - pg.locator('#x-trend').bounding_box()['width']) < 2)
    pg.set_viewport_size({'width': 700, 'height': 900}); pg.wait_for_timeout(300)
    check('redraws on resize', abs(pg.locator('#x-trend svg').bounding_box()['width'] - pg.locator('#x-trend').bounding_box()['width']) < 2)
    pg.set_viewport_size({'width': 1280, 'height': 900})

    # ---- screenshots ----
    put(pg, 'p:v1:xExamPrefs', {'books': ['kaplan', 'stahl'], 'n': 50, 'timed': True, 'mix': 'size', 'unseen': True, 'chs': {'kaplan': K_CH20}})
    for dev, vp in [('phone', {'width': 390, 'height': 844}), ('desktop', {'width': 1280, 'height': 900})]:
        for th in ['light', 'dark']:
            pg.set_viewport_size(vp); pg.evaluate('t => localStorage.setItem("p:v1:theme", JSON.stringify(t))', th)
            go(pg, '#/exam', '#x-trend svg'); pg.click('[data-chp="kaplan"] > summary'); pg.wait_for_timeout(200)
            check('no overflow exam %s %s' % (dev, th), overflow(pg) <= 0, overflow(pg))
            pg.screenshot(path=W + '/qa/p6a-exam-%s-%s.png' % (dev, th), full_page=True)
            go(pg, '#/books', '#bk-all')
            check('no overflow books %s %s' % (dev, th), overflow(pg) <= 0, overflow(pg))
            pg.screenshot(path=W + '/qa/p6a-books-%s-%s.png' % (dev, th))
    pg.set_viewport_size({'width': 1280, 'height': 900})
    pg.evaluate('() => localStorage.removeItem("p:v1:theme")')

    # ---- download all ----
    pg.evaluate('async () => { for (const k of await caches.keys()) if (k.startsWith("psychstudy-book-")) await caches.delete(k); }')
    vers = {b: json.load(open(R + b + '/offline-files.json'))['version'] for b in ['kaplan', 'stahl', 'dsm', 'shea', 'mi', 'drugs']}
    put(pg, 'p:v1:offline', {b: {'version': vers[b], 'bytes': 1, 'date': '2026-12-17'} for b in ['kaplan', 'stahl', 'dsm']})
    go(pg, '#/books', '#bk-all'); pg.wait_for_function('() => /still to download/.test(document.querySelector("[data-off-all]").textContent)', timeout=20000)
    st = pg.locator('[data-off-all] .bkd__st').text_content()
    check('panel: 3 of 6 downloaded with size left', st.startswith('3 of 6 downloaded') and 'MB still to download' in st, st)
    check('button says "Download the other 3"', pg.locator('[data-off-all-go]').text_content() == 'Download the other 3')
    pg.click('[data-off-all-go]')
    pg.wait_for_function('() => /Book \\d of 3/.test(document.querySelector("[data-off-all]").textContent)', timeout=20000)
    check('progress shows book n of 3', True)
    pg.wait_for_function('() => /All 6 are downloaded/.test(document.querySelector("[data-off-all]").textContent)', timeout=300000)
    keys = pg.evaluate('async () => (await caches.keys()).filter(k => k.startsWith("psychstudy-book-")).sort()')
    check('downloaded shea, mi, drugs only (others skipped)', keys == ['psychstudy-book-drugs', 'psychstudy-book-mi', 'psychstudy-book-shea'], keys)
    off = store(pg, 'p:v1:offline')
    check('offline store has all 6 at current versions', all(off.get(b, {}).get('version') == vers[b] for b in vers), off)
    check('each book row updated too', pg.locator('[data-off="shea"]').text_content().startswith('Downloaded for offline use'))
    # an outdated copy counts as needing a download
    off['mi']['version'] = 'old'; put(pg, 'p:v1:offline', off)
    go(pg, '#/books', '#bk-all'); pg.wait_for_function('() => /still to download/.test(document.querySelector("[data-off-all]").textContent)', timeout=20000)
    check('outdated copy offered again', pg.locator('[data-off-all-go]').text_content() == 'Download the other 1', pg.locator('[data-off-all-go]').text_content())
    pg.wait_for_timeout(1500)
    ctx.set_offline(True)
    pg.goto(U + 'shea/'); pg.wait_for_timeout(2500)
    check('a downloaded book opens offline', 'Shea' in pg.title(), pg.title())
    ctx.set_offline(False)

    check('topics.js has no "check" left', 'check:' not in TOPICS)
    br.close()

print('checks %d of %d' % (passed, len(checks)))
print('errors %d' % len(errors))
for e in errors[:10]: print('ERR', e)
