"""Write <app>/offline-files.json for js/offline.js: the files that make up the app, their sizes, and the
service-worker cache they belong in (read from sw.js PREFIX + VERSION). Run on EVERY publish, after bumping the
version (check_sw.py fails when the list's cache name and sw.js disagree).
Usage: python3 make_offline_list.py <app dir>"""
import json, os, re, sys

SKIP_DIRS = {'.git', '.github', 'tools', 'scripts', 'build', 'src', 'qa', '_qa', 'node_modules', '__pycache__', 'test', 'tests'}
SKIP_EXT = {'.md', '.py', '.sh', '.zip', '.epub', '.psd', '.ai', '.sketch', '.fig', '.map', '.log', '.bak', '.orig'}
SKIP_FILES = {'.nojekyll', '.gitignore', '.gitattributes', '.DS_Store', 'CNAME', 'LICENSE', 'offline-files.json', 'package.json', 'package-lock.json'}
MAX_FILE = 30 * 1024 * 1024


def sw_file(app):
    for n in ('sw.js', 'service-worker.js', 'serviceworker.js'):
        if os.path.exists(os.path.join(app, n)): return os.path.join(app, n)
    raise SystemExit('no service worker')


def sw_cache(app):
    s = open(sw_file(app), encoding='utf-8').read()
    p = re.search(r'''const PREFIX\s*=\s*["']([^"']+)["']''', s)
    v = re.search(r'''const (?:VERSION|CACHE_NAME|CACHE)\s*=\s*PREFIX\s*\+\s*["']([^"']+)["']''', s)
    if p and not v:   # a literal full name that starts with PREFIX, e.g. const CACHE='mindplan-v2.41.0'
        v2 = re.search(r'''const (?:VERSION|CACHE_NAME|CACHE)\s*=\s*["']''' + re.escape(p.group(1)) + r'''([^"']+)["']''', s)
        if v2: return p.group(1), p.group(1) + v2.group(1)
    if not (p and v):
        raise SystemExit('sw.js has no PREFIX / VERSION = PREFIX + \'x.y.z\' (not on the shared shell)')
    return p.group(1), p.group(1) + v.group(1)


def keep_caches(app):
    s = open(sw_file(app), encoding='utf-8').read()
    k = re.search(r"const KEEP\s*=\s*\[([^\]]*)\]", s)
    return re.findall(r'''["']([^"']+)["']''', k.group(1)) if k else []


def main(app):
    prefix, cache = sw_cache(app)
    keep = keep_caches(app)
    # Apps with their own recorded-audio cache (KEEP) download audio from their own button: leave audio/ out.
    skip_dirs = SKIP_DIRS | ({'audio'} if keep else set())
    files = [['./', os.path.getsize(os.path.join(app, 'index.html'))]]
    for root, dirs, names in os.walk(app):
        dirs[:] = sorted(d for d in dirs if d not in skip_dirs and not d.startswith('.'))
        for n in sorted(names):
            if n in SKIP_FILES or os.path.splitext(n)[1].lower() in SKIP_EXT or n.startswith('.'):
                continue
            full = os.path.join(root, n); size = os.path.getsize(full)
            if size > MAX_FILE:
                print('  skipped (over 30 MB):', os.path.relpath(full, app)); continue
            files.append(['./' + os.path.relpath(full, app).replace(os.sep, '/'), size])
    files.append(['./offline-files.json', 0])   # so the panel works offline too
    out = {'prefix': prefix, 'cache': cache, 'keep': keep, 'audioSeparate': bool(keep), 'bytes': sum(f[1] for f in files), 'files': files}
    with open(os.path.join(app, 'offline-files.json'), 'w', encoding='utf-8') as f:
        json.dump(out, f, separators=(',', ':'))
    print('%s: %d files, %.1f MB, cache %s' % (os.path.basename(os.path.abspath(app)), len(files), out['bytes'] / 1048576, cache))


if __name__ == '__main__':
    main(sys.argv[1])
