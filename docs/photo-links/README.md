# photo-links — सामान की फोटो के लिंक (हमेशा के लिए सुरक्षित)

## 📜 Permanent rule (Vikram ji, 15-12-2026)
Per product only 1-2 photos: the **front** (app + online) and the **back** (online only). Never more, so the GitHub limit is not crossed.

## ⛔ Permanent rule (Vikram ji, 15-12-2026): never another company's pack
A branded product must never show a photo of another company's pack (the customer would see the wrong product).
- Rows marked **DO NOT USE** or **WRONG LINK** in a Gemini CSV are skipped. Their photo will come later from the company or be taken in the shop.
- **SAME BRAND OTHER SIZE**: online gallery only. The app main photo (web/p) changes only if the pack design is exactly the same.
- **GENERIC**: only for unbranded loose items (paper cup, katori). An unbranded item also never gets a branded pack photo.
- App: `web/p/<id>.jpg` ≤20 KB, front only, changed only after Vikram ji's yes.
- Order page: `web/order/g/<id>_1.jpg` (front) and `_2.jpg` (back), each ≤40 KB, loaded only on tap, never in billing.
- Picks live in `docs/gallery-chunav.json`, applied by `scripts/gallery_apply.py`, guarded by `tests/gallery.py`.
- A pack whose size differs from ours: photo online only; app photo only if the pack design is exactly the same.
- Site status for Gemini/ChatGPT link lists: `site-status.md` in this folder.

विक्रम जी (14-12-2026): हर सूची यहाँ वैसी ही रखी जाती है, कोई फ़ाइल या पंक्ति कभी नहीं हटती।

- `photo-links-GEMINI-50.csv`: Gemini, 50 सामान (गैलरी की पहली खेप); इसकी पंक्तियाँ `docs/photo-links.csv` में भी जोड़ी गई हैं।
- `photo-links-BATCH-01-GEMINI.csv`: Gemini BATCH-01 (G0001-G0050), `page_url` + `backup_page_url`.
- `photo-links-BATCH-02-GEMINI.csv`: Gemini BATCH-02 (G0051-G0100). G0079, G0081, G0085: page weight differs from ours (company changed it), use only after checking the photo. IndiaMART pages (G0094-G0100): only photos of that exact product.
- `photo-links-BATCH-03-GEMINI.csv`: Gemini BATCH-03 (G0101-G0150). G0124, G0127, G0129, G0134, G0141, G0145, G0148: page size differs from our pack, photos online only; app main photo only if the pack design is exactly the same. G0150: foreign shop, check by eye.
- `photo-links-BATCH-04-GEMINI.csv`: Gemini BATCH-04 (G0151-G0200). G0170, G0171, G0182, G0190, G0191, G0192, G0200: page size may differ from our pack, change the app main photo only after checking by eye.
- `photo-links-B01-GEMINI.csv`: Gemini B01 (40 big-brand products, 40 pages). G0046, G0048, G0146, G0212, G0213, G0354, G0186: size differs, check by eye.
- `photo-links-SET02-GEMINI.csv`: Gemini SET-02 (50 pages). Size differs: G0014, G0026, G0278, G0245, G0417, G0285, G0286. G0075 link is the 950 g pack (ours 400 g); G0287 page is a 5-soap set: app main photo only after checking by eye. Unbranded G0242, G0378, G0394, G0409: online gallery only.
- `photo-links-SET03-GEMINI.csv`: Gemini SET-03 (39 pages). Size differs: G0470 (70 ml page), G0535 (26.4 g page), G0494 (50 g page): app main photo only after checking by eye. G0507: foreign shop.
- `photo-links-SET04-GEMINI.csv`: Gemini SET-04 (39 pages). ⛔ G0034: page is black-pepper cashew, ours is salted — never use its photos. Check by eye: G0028 (2×250 g pack), G0577 (different barcode on page), G0330 (shop in Bhutan).
- `photo-links-SET05-GEMINI.csv`: Gemini SET-05 (43 of 50 pages). Size differs, app main photo only after checking by eye: G0222 (1 kg page, ours 500 g), G0406 (2×500 g pack), G0426 (no weight shown), G0464 (40 g page, ours 10 g).
- `photo-links-SET06-GEMINI.csv`: Gemini SET-06 (42 of 50 pages). Size differs, app main photo only after checking by eye: G0199 (350 g page, ours 300 g), G0298 (6-pen pack), G0514 (different pack on page). G0485 Patel mamra, G0511/G0512 Roaven: company page, check size.
- `photo-links-SET07-GEMINI.csv`: Gemini SET-07 (37 pages). ⛔ G0340/G0341/G0345/G0349 are shop-made food: never a packet photo. Size differs: G0104, G0551, G0306, G0307, G0041, G0311, G0322, G0343, G0357. Generic: online gallery only.
- `photo-links-SET08-GEMINI.csv`: Gemini SET-08 (35/44 pages). ⛔ G0359 Crown oil page is a different variant: never use. Check by eye: G0401, G0369, G0370, G0399, G0439. Generic: online gallery only.
- `photo-links-SET09-GEMINI.csv`: Gemini SET-09 (31/45 pages). Check by eye: G0545, G0546, G0547, G0522, G0463, G0476, G0484, G0539, G0550. G0500 matka kulfi: no photo. Generic: online gallery only.
- `photo-links-SET10-GEMINI.csv`: Gemini SET-10, last (24/30 pages). ⛔ Tobacco (G0598-G0610, t-...): never in web/order/g, customer page or pub. Wikipedia pages are brand pages: use only if the pack is clearly visible. Size differs: G0563, G0572. Generic: online gallery only.
- `photo-links-RETRY01-GEMINI.csv`: Gemini RETRY-01, second try (20 of 34 pages). 11 "DO NOT USE" rows and 1 "WRONG LINK" row are skipped (other company's pack; photo later from the company or taken in the shop). "SAME BRAND OTHER SIZE": online gallery only. "GENERIC": only unbranded loose items. G0029: page is plain California almonds, not the blue-pink pouch, check by eye.
- `177_MH_FIRST_100_PHOTO_LINKS.csv`: ChatGPT की 626-सूची के पहले 100; पंक्तियाँ `docs/photo-links.csv` में भी।

Scripts `scripts/link_photos.py` (main photo candidates → branch foto-web) and `scripts/gallery_photos.py`
(order-page gallery → branch foto-gallery) read `docs/photo-links*.csv` and every `docs/photo-links/*.csv`.
Same URL in two files = one candidate. Nothing goes into the app or the order page without Vikram ji's yes.
