"""Historical: copied the non-guide data of Stahl, DSM-5-TR, Shea and MI before their sections existed. Every book now has its own build_<book>.py; this script no longer writes anything."""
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
# Stahl: built in full by build_stahl.py since pass 2 (do not overwrite it here)
# DSM-5-TR: built in full by build_dsm.py since pass 3 (do not overwrite it here)
# Shea and MI: built in full by build_shea.py and build_mi.py since pass 4 (do not overwrite them here)
for b in ():
    tot = sum(os.path.getsize(os.path.join(r, f)) for r, _, fs in os.walk(D + '/' + b) for f in fs)
    print(b, round(tot / 1e6, 1), 'MB')
