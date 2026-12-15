"""Fallback: copy the last good data snapshot and images from the deployed preview
(used when the live store's API refuses the build server). Read-only."""
import json, os, sys
from concurrent.futures import ThreadPoolExecutor
import requests
OUT = sys.argv[1] if len(sys.argv) > 1 else "site"
BASE = "https://llamaboi55.github.io/happy-rooster-preview/"
S = requests.Session()

def get(path):
    dest = os.path.join(OUT, path)
    if os.path.exists(dest):
        return True
    r = S.get(BASE + path, timeout=60)
    if r.status_code != 200:
        print("missing", path, r.status_code); return False
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    open(dest, "wb").write(r.content); return True

for f in ("data/products.json", "data/categories.json"):
    assert get(f), f
prods = json.load(open(os.path.join(OUT, "data/products.json")))
paths = ["img/logo-300.webp", "img/hero-640.webp", "img/hero-1280.webp"]
paths += [f"{i['b']}-{w}.webp" for p in prods for i in p["imgs"] for w in (400, 800)]
with ThreadPoolExecutor(8) as ex:
    ok = list(ex.map(get, paths))
print(sum(ok), "/", len(ok), "files mirrored")
