# Happy Rooster – design preview

A static **design preview** of a redesigned happyroosterkeywest.com. It is not the live store and changes nothing on it: checkout is off and the pages are set to `noindex`.

- Product data and photos are pulled read-only from the live store's public WooCommerce Store API at build time (`scripts/build_data.py`). Photos are converted to WebP at 400px and 800px.
- `scripts/render.py` injects the shared header and footer.
- The product snapshot is saved in `site/data` and `site/img`. To refresh it from the live store, delete `site/data/products.json` and push.
- GitHub Actions builds and deploys to GitHub Pages on every push (or run the workflow manually to refresh the data).
- Text in yellow `[OWNER: …]` boxes needs real details from the shop.
