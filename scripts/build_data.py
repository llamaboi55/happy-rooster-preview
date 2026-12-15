"""Pull the live store's public product data (read-only) and build optimized images.

Runs in GitHub Actions. Writes into the site folder given as argv[1]:
  data/products.json, data/categories.json, img/...
Nothing is ever written to the live store.
"""
import html
import io
import json
import os
import re
import sys
from concurrent.futures import ThreadPoolExecutor

import requests
from PIL import Image

BASE = "https://happyroosterkeywest.com"
API = BASE + "/wp-json/wc/store/v1"
OUT = sys.argv[1] if len(sys.argv) > 1 else "site"
UA = {"User-Agent": "Mozilla/5.0 (HappyRoosterPreviewBuild)"}
S = requests.Session()
S.headers.update(UA)

LOGO = BASE + "/wp-content/uploads/2023/08/Happy-Rooster-logo-300.png"
HERO = BASE + "/wp-content/uploads/2026/12/421A1CD9-DC83-46AD-8E09-A654708BB2C5-photo-CFE99FD9-D805-49D4-896C-8466F59CC95C.jpg"


def get_all(path):
    items, page = [], 1
    while True:
        r = S.get(f"{API}/{path}", params={"per_page": 100, "page": page}, timeout=60)
        r.raise_for_status()
        batch = r.json()
        if not batch:
            break
        items += batch
        if len(batch) < 100:
            break
        page += 1
    return items


def text(s, limit=None):
    s = re.sub(r"<[^>]+>", " ", s or "")
    s = html.unescape(re.sub(r"\s+", " ", s)).strip()
    if limit and len(s) > limit:
        s = s[:limit].rsplit(" ", 1)[0] + "…"
    return s


CODE = re.compile(r"(?=[A-Z0-9-]*[0-9])[A-Z0-9-]{2,10}|[A-Z]{2,5}")
DROP = re.compile(r"(happy rooster )?key west", re.I)


def clean_name(name):
    """Design rule: no supplier codes, consistent spacing/case, fixed typos."""
    name = html.unescape(name)
    segs = [s.strip() for s in re.split(r"\s*[–—-]\s+|\s+[–—-]\s*", name) if s.strip()]
    keep = [s for s in segs if not CODE.fullmatch(s)] or segs
    out = []
    for s in keep:
        if s.isupper() and " " in s:
            s = s.title()
        out.append(s)
    n = " – ".join(out)
    n = re.sub(r"\bTrip-Flex\b|\bTri-flex\b", "Tri-Flex", n, flags=re.I)
    return re.sub(r"\s{2,}", " ", n).strip()


def save_webp(src, dest_base, widths):
    """Download one image, write WebP copies at each width. Returns True on success."""
    paths = [f"{dest_base}-{w}.webp" for w in widths]
    if all(os.path.exists(os.path.join(OUT, p)) for p in paths):
        return True
    try:
        r = S.get(src, timeout=60)
        r.raise_for_status()
        im = Image.open(io.BytesIO(r.content))
        im = im.convert("RGBA" if im.mode in ("RGBA", "LA", "P") else "RGB")
        for w, p in zip(widths, paths):
            c = im.copy()
            if c.width > w:
                c = c.resize((w, round(c.height * w / c.width)), Image.LANCZOS)
            full = os.path.join(OUT, p)
            os.makedirs(os.path.dirname(full), exist_ok=True)
            c.save(full, "WEBP", quality=78, method=5)
        return True
    except Exception as e:  # keep building even if one image fails
        print("image failed", src, e)
        return False


CAT_NAMES = {"misc-gifts": "Gifts & More", "kids-apparel": "Kids’ Apparel", "robert-j-clancey-hawaiian-wear": "Hawaiian Wear", "combo-caps-t-shirt": "Cap + Tee Combos", "tank-tops-2": "Tank Tops", "kids-t-shirt": "Kids T-Shirts", "men-sweatshirts": "Men’s Sweatshirts", "men-t-shirts": "Men’s T-Shirts", "women-sweatshirts": "Women’s Sweatshirts", "women-t-shirts": "Women’s T-Shirts", "metal-rooster": "Metal Roosters", "mens-resort-wear": "Men’s Resort Wear", "womens-resort-wear": "Women’s Resort Wear"}


def main():
    os.makedirs(os.path.join(OUT, "data"), exist_ok=True)
    cats = get_all("products/categories")
    products = get_all("products")
    print(len(cats), "categories,", len(products), "products")

    jobs, out = [], []
    for p in products:
        imgs = []
        for i, im in enumerate(p.get("images", [])[:4]):
            base = f"img/p/{p['id']}-{i}"
            jobs.append((im["src"], base, (400, 800)))
            imgs.append({"b": base, "alt": im.get("alt") or ""})
        pr = p.get("prices") or {}
        rng = pr.get("price_range") or {}
        attrs = []
        for a in p.get("attributes", []):
            terms = [t["name"] for t in a.get("terms", [])]
            if terms:
                attrs.append({"name": a["name"], "terms": terms, "var": a.get("has_variations", False)})
        out.append({
            "id": p["id"],
            "slug": p["slug"],
            "name": clean_name(p["name"]),
            "orig": html.unescape(p["name"]),
            "price": int(pr.get("price") or 0),
            "reg": int(pr.get("regular_price") or 0),
            "min": int(rng["min_amount"]) if rng.get("min_amount") else None,
            "max": int(rng["max_amount"]) if rng.get("max_amount") else None,
            "sale": p.get("on_sale", False),
            "stock": p.get("is_in_stock", True),
            "low": p.get("low_stock_remaining"),
            "cats": [c["id"] for c in p.get("categories", [])],
            "short": text(p.get("short_description"), 220),
            "desc": text(p.get("description"), 1200),
            "attrs": attrs,
            "opts": p.get("has_options", False),
            "type": p.get("type"),
            "url": p.get("permalink"),
            "imgs": imgs,
        })

    with ThreadPoolExecutor(4) as ex:
        ok = list(ex.map(lambda j: save_webp(*j), jobs))
    print(sum(ok), "/", len(ok), "product images converted")
    # drop images that failed so the page never shows a broken image
    for p in out:
        p["imgs"] = [i for i in p["imgs"] if os.path.exists(os.path.join(OUT, i["b"] + "-400.webp"))]

    save_webp(LOGO, "img/logo", (300,))
    save_webp(HERO, "img/hero", (640, 1280))

    cat_out = [{"id": c["id"], "slug": c["slug"], "orig": html.unescape(c["name"]),
                "name": CAT_NAMES.get(c["slug"], clean_name(c["name"])),
                "parent": c["parent"], "count": c["count"]} for c in cats]
    with open(os.path.join(OUT, "data/products.json"), "w") as f:
        json.dump(out, f, separators=(",", ":"))
    with open(os.path.join(OUT, "data/categories.json"), "w") as f:
        json.dump(cat_out, f, separators=(",", ":"))


if __name__ == "__main__":
    main()
