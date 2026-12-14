# photo-links — सामान की फोटो के लिंक (हमेशा के लिए सुरक्षित)

विक्रम जी (14-12-2026): हर सूची यहाँ वैसी ही रखी जाती है, कोई फ़ाइल या पंक्ति कभी नहीं हटती।

- `photo-links-GEMINI-50.csv`: Gemini, 50 सामान (गैलरी की पहली खेप); इसकी पंक्तियाँ `docs/photo-links.csv` में भी जोड़ी गई हैं।
- `photo-links-BATCH-01-GEMINI.csv`: Gemini BATCH-01 (G0001-G0050), `page_url` + `backup_page_url`.
- `177_MH_FIRST_100_PHOTO_LINKS.csv`: ChatGPT की 626-सूची के पहले 100; पंक्तियाँ `docs/photo-links.csv` में भी।

Scripts `scripts/link_photos.py` (main photo candidates → branch foto-web) and `scripts/gallery_photos.py`
(order-page gallery → branch foto-gallery) read `docs/photo-links*.csv` and every `docs/photo-links/*.csv`.
Same URL in two files = one candidate. Nothing goes into the app or the order page without Vikram ji's yes.
