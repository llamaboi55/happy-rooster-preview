# Happy Rooster redesign – change log

Preview: https://llamaboi55.github.io/happy-rooster-preview/ (design preview only; the live store is untouched)

Full before/after report (Google Doc): https://docs.google.com/document/d/1dVHmS_w1erSUpfqeJp2XrX78PJO-Mfc7SprV_iPbtHg/edit

| # | Area | Change | Why (audit finding) |
|---|------|--------|---------------------|
| 1 | Speed | Product photos converted to WebP at 400/800px, lazy-loaded below the fold; hero image preloaded with fixed size | Live mobile PageSpeed 45–46, LCP 8.4–15.8s, page weight 4.9 MB |
| 2 | Speed | Every image and section has a reserved size | Live CLS 0.335–0.398 (target ≤ 0.1) |
| 3 | Mobile header | Cart (with item count) and search always visible next to the menu | Live phone header showed only "SHOP ☰" |
| 4 | Product page | Sticky "Add to cart" bar on phones once the main button scrolls away | Live Add to Cart sat ~1,356px down, not sticky |
| 5 | Product page | Floating Facebook/Instagram icons removed (social links moved to the footer) | They covered product photos on phones |
| 6 | Product page | Stock line, size guide, Details / Shipping / Returns sections, reviews block, related items with quick add | No stock, size guide, returns info or reviews |
| 7 | Category pages | Filters (size, color, price), sort, item count, short description, breadcrumbs, subcategory chips, "Load more" | Sort only; no description; no breadcrumbs |
| 8 | Category pages | Product cards: titles max 2 lines, one-line buttons, sold-out items moved to the end | Titles wrapped 5+ lines; "ADD TO CART" wrapped 3 lines; "Loading Done" text |
| 9 | Design system | 2 fonts (Montserrat + Work Sans) instead of 4; H1 > H2 > H3 scale; one primary + one secondary button | 4 fonts, H1 smaller than H2s, 8 button styles |
| 10 | Accessibility | Primary teal darkened to #00737F (5.59:1 with white); all tap targets ≥ 44px; alt text on every image | Teal #09ADBE was 2.72:1; 40/70 tap targets < 44px; 20/39 images without alt |
| 11 | Content | Supplier codes removed from product and category names (e.g. "SUB500", "CUT –", "RVF400"); "Trip-Flex" typo fixed; Key West keywords kept | Codes in titles, inconsistent spacing and case |
| 12 | Trust | Separate Shipping, Returns, FAQ, About, Contact, Accessibility, Privacy and Terms pages (owner placeholders where facts are needed) | All footer policy links went to one generated privacy page; no shipping/returns page |
| 13 | Store info | One phone number; tel: and mailto: links; all 4 stores listed the same way everywhere | "4 locations" but 3 listed; two phone numbers; phone linked to a Google search |
| 14 | Retention | Email signup ("Join the flock"), free-shipping progress bar in the cart, best sellers + new arrivals on home | No email capture, no reviews, no loyalty |
| 15 | SEO | Unique titles and meta descriptions on every page; Open Graph tags | No meta description on home or product pages |
| 16 | SEO | Structured data: Organization, 4 Store locations (with Google Maps links and coordinates), Product (price, stock), Breadcrumbs | No structured data found |
| 17 | Local SEO | A page per store (address, hours, phone, directions) linked from home, footer and contact; names match the Google Maps listings | Store pages missing; listing names differ from the site |
| 18 | Photos | Hero, About and signup use real Key West photos from Unsplash (free for commercial use, credited in the footer); storefront photo moved to the stores section | Owner didn't want AI-looking images |
| 19 | QA | Link check (13 pages, 0 broken), every menu category, search, 404, sold-out and variable products; all buttons ≥ 44px; preview PageSpeed 98 / 100 / 100 | Double check before reporting |
| 20 | Header rooster | Motion rewritten: he mostly stands, walks in short bursts at varied speeds (easing in and out), and randomly pecks (1–4 uneven pecks), scratches, looks around with quick head jerks, ruffles and stretches; slower turn-around | Owner: moved too robotically and quickly, too little variation and too few pauses |
| 21 | Home hero (phones) | Cropped to a ~1/3-screen banner instead of full screen; heading, text and buttons centered, buttons equal width | Owner: hero took up the whole phone screen and the text wasn't centered |
| 22 | Header rooster | Never freezes: fixed a planning bug when he ran out of room (crashed his loop, mostly on phones) and after pets on phones; loop now self-recovers. More behaviours: foraging, dashing at a bug, hopping, drinking, sitting down to rest, double-takes, an occasional crow; his energy drifts so pace changes over time; no back-to-back repeats | Owner: he stopped after a few seconds and needed more variation |
| 23 | Link previews | Pasting the link in iMessage and other apps now shows the Happy Rooster logo card (1200×630 PNG, absolute og:image) plus title and description; Apple touch icon added | Owner: wanted the real logo in iMessage previews |
| 24 | Header rooster | Redrawn as a realistic Key West rooster (golden hackles, black breast, dark green sickle tail, single comb, wattles, spurred legs). New crow: chest out, head back, beak opens, musical notes float from his beak, with a synthesized "cock-a-doodle-doo" (no audio file). Sound plays once per visit on its own (only after the visitor has tapped the page, as browsers require); every 4th pet makes him crow with sound | Owner request |
| 25 | Shipping | "Free shipping on orders over $200" everywhere (bar, trust strip, cart progress bar now counts to $200, product page, FAQ, shipping and terms pages); "2-day" dropped | Owner: threshold is $200 |
| 26 | Home trust strip | Phone shown as a "Phone" label with the tap-to-call number on its own line | Owner: number didn't fit on one line |
