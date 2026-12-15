"""Inject shared head/header/footer partials into every page (build step)."""
import pathlib, sys
site = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "site")
parts = {k: (site / "partials" / f"{k}.html").read_text() for k in ("head", "header", "footer")}
for page in site.glob("*.html"):
    s = page.read_text()
    for k, v in parts.items():
        s = s.replace(f"<!--{k.upper()}-->", v)
    page.write_text(s)
print("rendered", len(list(site.glob('*.html'))), "pages")
