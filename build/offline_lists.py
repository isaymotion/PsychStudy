"""Write <book>/offline-files.json: every file a book needs offline, for the Books page's Download button."""
import os as _os; WORK = _os.environ.get("PS_WORK", "/home/claude")
import os, json, hashlib, sys
D = WORK + '/PsychStudy'
SHARED = ['../js/ps-bridge.js', '../js/ps-schemes.js', '../manifest.webmanifest', '../icons/favicon-64.png', '../icons/favicon-32.png', '../icons/apple-touch-icon.png', '../icons/icon-192.png']
for b in sys.argv[1:]:
    root = D + '/' + b; files = []; size = 0; h = hashlib.sha1()
    for r, _, fs in os.walk(root):
        for f in sorted(fs):
            p = os.path.join(r, f); rel = os.path.relpath(p, root).replace(os.sep, '/')
            if rel == 'offline-files.json': continue
            files.append(rel); size += os.path.getsize(p); h.update(open(p, 'rb').read())
    files.sort(); files = files if b == 'drugs' else ['./'] + files + SHARED   # drugs/ is a hub section: no index page of its own
    json.dump({'book': b, 'version': h.hexdigest()[:12], 'bytes': size, 'files': files}, open(root + '/offline-files.json', 'w'))
    print(b, len(files), 'files', round(size / 1e6, 1), 'MB')
