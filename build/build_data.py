"""Copy the non-guide data of Stahl, DSM-5-TR, Shea and MI into PsychStudy (their sections are wired up in later passes)."""
import os as _os; WORK = _os.environ.get("PS_WORK", "/home/claude")
import os, re, shutil, subprocess, json
S = WORK + '/src'; D = WORK + '/PsychStudy'
def copy(src, dst, drop):
    if os.path.exists(dst): shutil.rmtree(dst)
    n = 0
    def ign(d, names):
        nonlocal n
        out = [x for x in names if drop(x)]; n += len(out); return out
    shutil.copytree(src, dst, ignore=ign); return n
print('stahl guides left out', copy(S + '/Stahl/data', D + '/stahl/data', lambda f: f == 'guide.js'))
print('dsm guides left out', copy(S + '/DSMVapp/data', D + '/dsm/data', lambda f: f == 'guide.js'))
print('shea guides left out', copy(S + '/sheatrainer/content', D + '/shea/content', lambda f: re.match(r'guide-ch\d+\.js$', f) is not None))
# MI: each chapter file holds the study guide as `sections`; keep everything else
if os.path.exists(D + '/mi/data'): shutil.rmtree(D + '/mi/data')
os.makedirs(D + '/mi/data')
for f in sorted(os.listdir(S + '/motivational/data')):
    p = S + '/motivational/data/' + f
    if re.match(r'ch\d+\.js$', f):
        js = "global.window=global;window.MI_CHAPTERS=[];eval(require('fs').readFileSync(process.argv[1],'utf8'));var c=MI_CHAPTERS[0];delete c.sections;process.stdout.write(JSON.stringify(c,null,1));"
        obj = subprocess.check_output(['node', '-e', js, '--', p]).decode()
        head = open(p).read().split('\n', 1)[0]
        open(D + '/mi/data/' + f, 'w').write(head + '\n/* PsychStudy copy: the study-guide sections are not included. */\nwindow.MI_CHAPTERS.push(' + obj + ');\n')
    else:
        shutil.copy(p, D + '/mi/data/' + f)
for b in ('stahl', 'dsm', 'shea', 'mi'):
    tot = sum(os.path.getsize(os.path.join(r, f)) for r, _, fs in os.walk(D + '/' + b) for f in fs)
    print(b, round(tot / 1e6, 1), 'MB')
