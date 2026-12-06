# 🛰️ Sentry गलती-बही (177 MH) — हर Claude खाता यहाँ लिखे
पहले पढ़ें: docs/Sentry-गलतियाँ-प्रॉम्प्ट.txt · org `vbe-46` · project `mh177-canteen`

| तारीख | issue | कारण | क्या ठीक किया | commit |
|---|---|---|---|---|
| 17-11-2026 | MH177-CANTEEN-2 "TAB is not defined" (पुराना org vbe-tt; पूरे खाते में कुल 2 गलतियाँ आई थीं) | ⚠ यह 177 की नहीं, **मारवाड़ रसोई ऐप** की थी (release rasoi@1.56.1117, store.js:129, ग्राहक, Oppo CPH2767) — रसोई ऐप भी पुराना vbe-tt DSN इस्तेमाल करता था | 177 के कोड में `TAB` नहीं; रसोई ऐप में देखना + उसका DSN vbe-46 में अपने project पर ले जाना बाकी | — |
| 06-12-2026 | — | Claude का Sentry vikram7charan वाला, ऐप vbe-tt में भेज रहा था | DSN vbe-46/mh177-canteen पर | 59c7490 |
