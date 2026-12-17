#!/usr/bin/env python3
"""Service-worker contract check — runs on ANY of her apps, shell or not.

Usage:  python scripts/check_sw.py <repo-folder> [<repo-folder> ...]

All her apps share one origin (isaymotion.github.io), so a service worker that
clears "every cache but mine" wipes the OFFLINE COPIES OF EVERY OTHER APP each
time it updates. The contract (references/service-worker.md):

  1. The cache name starts with an app-specific PREFIX (e.g. 'stahl-companion-').
  2. On activate, the worker deletes only caches that start with its own PREFIX
     (an explicit keep-list of named caches it owns, like 'usaptayo-audio', is fine).
  3. The versioned cache name changes on every publish (VERSION includes a version string).
  4. No sw.js at all is also fine (the app just isn't offline-capable).
  5. Offline copy panel (js/offline.js, Dec 2026): offline-files.json exists, its cache name equals the
     worker's current cache (re-run scripts/make_offline_list.py after every version bump), every listed
     file exists, and js/offline.js + offline-files.json are in the worker's install list. Apps on the
     shared shell (footer #backup panel) without the panel get a WARN.

Exit 0 = pass, 1 = fail. Prints one line per repo.
"""
import pathlib, re, sys

DELETE_ALL_PATTERNS = [
    # keys.filter(k => k !== VERSION)   /  k != CACHE  / !== NAME && !== OTHER
    r"filter\(\s*\(?\s*(\w+)\s*\)?\s*=>\s*\1\s*!==?\s*[A-Za-z_$][\w$]*(\s*&&\s*\1\s*!==?\s*['\"A-Za-z_$][^)]*)?\s*\)",
    # keys.map(k => k !== X && caches.delete(k))
    r"map\(\s*\(?\s*(\w+)\s*\)?\s*=>\s*\1\s*!==?\s*[A-Za-z_$][\w$]*\s*&&\s*caches\.delete",
    # for (const k of keys) if (k !== X) caches.delete(k)
    r"if\s*\(\s*(\w+)\s*!==?\s*[A-Za-z_$][\w$]*\s*\)\s*(?:await\s+)?caches\.delete",
]
GUARD_PATTERNS = [
    r"\.startsWith\(\s*PREFIX\s*\)", r"\.indexOf\(\s*PREFIX\s*\)\s*===?\s*0",
    r"\.startsWith\(\s*['\"][\w.-]+['\"]\s*\)", r"\.indexOf\(\s*['\"][\w.-]+['\"]\s*\)\s*===?\s*0",
    r"\.startsWith\(\s*[A-Z_]*PREFIX[A-Z_]*\s*\)",
]


def check(repo: pathlib.Path):
    sw = repo / "sw.js"
    if not sw.exists():
        for alt in ("service-worker.js", "serviceworker.js"):
            if (repo / alt).exists():
                sw = repo / alt
                break
        else:
            return True, "no service worker (ok)"
    s = sw.read_text(encoding="utf-8", errors="replace")
    problems = []
    if "registration.unregister()" in s and not re.search(r"addEventListener\(\s*['\"]fetch", s):
        guarded = any(re.search(p, s) for p in GUARD_PATTERNS)
        return guarded, ("retirement worker: clears its own caches and unregisters (ok)" if guarded else "retirement worker deletes caches without a prefix guard")

    m = re.search(r"\b(?:const|let|var)\s+PREFIX\s*=\s*['\"]([\w.-]+)['\"]", s)
    prefix = m.group(1) if m else None
    vm = re.search(r"\b(?:const|let|var)\s+(?:VERSION|CACHE|CACHE_NAME|NAME)\s*=\s*(.+?);", s)
    version_expr = vm.group(1).strip() if vm else ""
    if not prefix:
        lit = re.search(r"\b(?:const|let|var)\s+(?:VERSION|CACHE|CACHE_NAME|NAME)\s*=\s*['\"]([a-z][\w]*[-.])", s, re.I)
        if lit:
            prefix = lit.group(1)
            problems.append(f"no PREFIX constant (cache name literal '{prefix}…'); define PREFIX and build VERSION from it")
        else:
            problems.append("no PREFIX / versioned cache name found")

    if "activate" in s and "caches.delete" in s:
        guarded = any(re.search(p, s) for p in GUARD_PATTERNS)
        delete_all = any(re.search(p, s) for p in DELETE_ALL_PATTERNS)
        if delete_all and not guarded:
            problems.append("activate deletes every cache that isn't its own — wipes the other apps' offline copies")
        elif not guarded:
            problems.append("activate deletes caches without a prefix guard (startsWith(PREFIX) / indexOf(PREFIX) === 0)")
    if version_expr and not re.search(r"\d+\.\d+(\.\d+)?|v\d+|\d{4}-\d{2}-\d{2}", version_expr + s[:400]):
        problems.append("cache name has no version string — bump it on every publish")

    problems += offline_problems(repo, s, prefix)
    msg = "ok" if not problems else "; ".join(problems)
    if not problems and not (repo / "js" / "offline.js").exists():
        idx = repo / "index.html"
        if idx.exists() and 'id="backup"' in idx.read_text(encoding="utf-8", errors="replace") and not list(repo.glob("*/offline-files.json")):
            msg = "ok (WARN: no Offline copy panel; run scripts/add_offline.py)"
    return (not problems), msg


def offline_problems(repo, s, prefix):
    if not (repo / "js" / "offline.js").exists():
        return []
    out = []
    lst = repo / "offline-files.json"
    if not lst.exists():
        return ["js/offline.js present but no offline-files.json (run scripts/make_offline_list.py)"]
    import json
    try:
        d = json.loads(lst.read_text(encoding="utf-8"))
    except Exception as e:
        return [f"offline-files.json unreadable: {e}"]
    m = re.search(r"\b(?:const|let|var)\s+(?:VERSION|CACHE_NAME|CACHE)\s*=\s*PREFIX\s*\+\s*['\"]([^'\"]+)['\"]", s)
    cache = (prefix or "") + m.group(1) if m else None
    if not cache and prefix:   # literal full name starting with PREFIX
        m2 = re.search(r"\b(?:const|let|var)\s+(?:VERSION|CACHE_NAME|CACHE)\s*=\s*['\"](" + re.escape(prefix) + r"[^'\"]+)['\"]", s)
        cache = m2.group(1) if m2 else None
    if cache and d.get("cache") != cache:
        out.append(f"offline-files.json is for cache '{d.get('cache')}' but sw.js is '{cache}' (re-run make_offline_list.py)")
    missing = [f[0] for f in d.get("files", []) if f[0] not in ("./", "./offline-files.json") and not (repo / f[0][2:]).exists()]
    if missing:
        out.append(f"offline-files.json lists {len(missing)} missing file(s), e.g. {missing[0]}")
    for need in ("offline.js", "offline-files.json"):
        if not re.search(r"['\"](?:\./)?(?:js/)?" + re.escape(need) + r"['\"]", s):
            out.append(f"{need} not in the worker's install list")
    return out


def main():
    repos = [pathlib.Path(a) for a in sys.argv[1:]] or [pathlib.Path(".")]
    bad = 0
    for r in repos:
        ok, msg = check(r)
        bad += 0 if ok else 1
        print(f"{'PASS' if ok else 'FAIL'}  {r.name:<22} {msg}")
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
