"""Link-preview images (iMessage, Facebook, Slack…): the Happy Rooster logo on the shop's cream.
Uses the biggest logo file the live store has; falls back to the saved 300px copy."""
import io, pathlib, sys
from PIL import Image
site = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "site")
BASE = "https://happyroosterkeywest.com/wp-content/uploads/2023/08/"
CREAM = (247, 240, 198)

def best_logo():
    try:
        import requests
        for name in ("Happy-Rooster-logo.png", "Happy-Rooster-logo-scaled.png", "Happy-Rooster-logo-300.png"):
            r = requests.get(BASE + name, timeout=20)
            if r.ok and r.headers.get("content-type", "").startswith("image"):
                im = Image.open(io.BytesIO(r.content)).convert("RGBA")
                print("logo from", name, im.size); return im
    except Exception as e:
        print("live logo not reachable:", e)
    return Image.open(site / "img/logo-300.webp").convert("RGBA")

def card(logo, w, h, fill):
    c = Image.new("RGB", (w, h), CREAM)
    s = min(w * fill / logo.width, h * fill / logo.height)
    lg = logo.resize((round(logo.width * s), round(logo.height * s)), Image.LANCZOS)
    c.paste(lg, ((w - lg.width) // 2, (h - lg.height) // 2), lg)
    return c

logo = best_logo()
card(logo, 1200, 630, .78).save(site / "img/og-logo.png")
card(logo, 180, 180, .86).save(site / "img/apple-touch-icon.png")
print("wrote og-logo.png and apple-touch-icon.png")
