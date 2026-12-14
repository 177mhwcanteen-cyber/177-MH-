# photo-links — सामान की फोटो के लिंक (हमेशा के लिए सुरक्षित)

## 📜 Permanent rule (Vikram ji, 15-12-2026)
Per product only 1-2 photos: the **front** (app + online) and the **back** (online only). Never more, so the GitHub limit is not crossed.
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
- `177_MH_FIRST_100_PHOTO_LINKS.csv`: ChatGPT की 626-सूची के पहले 100; पंक्तियाँ `docs/photo-links.csv` में भी।

Scripts `scripts/link_photos.py` (main photo candidates → branch foto-web) and `scripts/gallery_photos.py`
(order-page gallery → branch foto-gallery) read `docs/photo-links*.csv` and every `docs/photo-links/*.csv`.
Same URL in two files = one candidate. Nothing goes into the app or the order page without Vikram ji's yes.
