#!/usr/bin/env python3
"""📸 रसोई डिश-फोटो भंडार (18-12, DUET-RASOI-FOTO-KRAM-PROMPT-18-12.txt भाग 1)।

web/order/rasoi/c/<dish-id>/<n>.webp      लंबी तरफ़ 1200 (छोटी फोटो जैसी है वैसी), WebP q82
web/order/rasoi/c/<dish-id>/<n>-480.webp  480×480 बीच से (टाइल, बड़ी स्क्रीन)
web/order/rasoi/c/<dish-id>/<n>-240.webp  240×240 बीच से (टाइल, फ़ोन)
web/order/rasoi/c/o.json                  ग्राहक पेज की हल्की सूची (n, src, पहली 3 की झलक)
web/order/rasoi/c/index.json              {dish-id: [{n, src, w, h, kb, why, note, lic, by, page, b}]}

नियम: सिर्फ़ जोड़ता है — कोई फोटो, नंबर या पंक्ति कभी नहीं मिटती, पुराना क्रम नहीं बदलता।
सूची का क्रम = Claude का पहला सुझाव (पहली = ⭐ सुझाई मुख्य)। असली क्रम विक्रम जी ऐप से तय करते हैं
(Firestore hello/rasoiFoto), यह स्क्रिप्ट उसे कभी नहीं छूती।

चलाना: python3 scripts/rasoi_c_build.py <repo> <plan.json> <src-root>
plan.json = {dish-id: [{f: "<src-root के अंदर फ़ाइल>", src, lic, by, page, why, key}]}  (key = एक ही फोटो दोबारा न जुड़े)
जाँच:  python3 scripts/rasoi_c_build.py <repo> --check
"""
import base64, io, json, os, sys
from PIL import Image, ImageFilter, ImageOps

SRC_OK = {"pexels", "perplexity", "purani-ai", "dukan", "wikimedia", "openverse", "unsplash", "zomato", "swiggy"}


def sq(im, s):
    w, h = im.size; k = min(w, h)
    im = im.crop(((w - k) // 2, (h - k) // 2, (w - k) // 2 + k, (h - k) // 2 + k)).resize((s, s), Image.LANCZOS)
    return im.filter(ImageFilter.UnsharpMask(radius=1.0, percent=55, threshold=2))


def put(im, path, q):
    im.save(path, "WEBP", quality=q, method=6)
    return os.path.getsize(path)


def blur(im):
    b = io.BytesIO(); sq(im, 16).save(b, "WEBP", quality=40)
    return "data:image/webp;base64," + base64.b64encode(b.getvalue()).decode()


def lite(C, idx):
    """ग्राहक के ऑर्डर-पेज के लिए हल्की सूची o.json (तेज़ खुले): नंबर, स्रोत, और पहली 3 की धुंधली झलक।"""
    O = {}
    for d, L in idx.items():
        O[d] = []
        for k, x in enumerate(L):
            y = {"n": x["n"], "src": x["src"]}
            if x.get("by") and x["src"] not in ("perplexity", "purani-ai", "dukan"): y["by"] = x["by"][:40]; y["lic"] = x.get("lic", "")[:20]
            if k < 3: y["b"] = x["b"]
            O[d].append(y)
    json.dump(O, open(os.path.join(C, "o.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))


def check(repo):
    C = os.path.join(repo, "web", "order", "rasoi", "c"); bad = []
    idx = json.load(open(os.path.join(C, "index.json"), encoding="utf-8"))
    for d, L in idx.items():
        ns = [x["n"] for x in L]
        if len(ns) != len(set(ns)): bad.append(d + ": नंबर दोहराया")
        for x in L:
            if x.get("src") not in SRC_OK: bad.append("%s/%s: src %s" % (d, x["n"], x.get("src")))
            for suf, lim in (("", 400_000), ("-480", 80_000), ("-240", 30_000)):
                p = os.path.join(C, d, "%d%s.webp" % (x["n"], suf))
                if not os.path.exists(p): bad.append(p + " नहीं"); continue
                if os.path.getsize(p) > lim: bad.append("%s %d KB" % (p, os.path.getsize(p) // 1024))
            if not str(x.get("b", "")).startswith("data:image/webp;base64,") or len(x["b"]) > 600: bad.append("%s/%s: धुंधली झलक" % (d, x["n"]))
    print("rasoi/c:", len(idx), "डिश,", sum(map(len, idx.values())), "फोटो", "✓" if not bad else "✗")
    for b in bad: print("  ✗", b)
    return not bad


def main():
    repo = sys.argv[1]
    if sys.argv[2] == "--check": sys.exit(0 if check(repo) else 1)
    plan = json.load(open(sys.argv[2], encoding="utf-8")); root = sys.argv[3]
    C = os.path.join(repo, "web", "order", "rasoi", "c"); os.makedirs(C, exist_ok=True)
    ip = os.path.join(C, "index.json")
    idx = json.load(open(ip, encoding="utf-8")) if os.path.exists(ip) else {}
    add = 0
    for d, L in plan.items():
        if d.startswith("_"): continue
        cur = idx.setdefault(d, []); keys = {x.get("key") for x in cur}
        os.makedirs(os.path.join(C, d), exist_ok=True)
        for e in L:
            if e.get("key") and e["key"] in keys: continue
            if e.get("src") not in SRC_OK: raise SystemExit("src ग़लत: %s %s" % (d, e.get("src")))
            im = ImageOps.exif_transpose(Image.open(os.path.join(root, e["f"]))).convert("RGB")
            w, h = im.size
            if max(w, h) > 1200:
                k = 1200 / max(w, h); im = im.resize((round(w * k), round(h * k)), Image.LANCZOS)
            n = max([x["n"] for x in cur] + [0]) + 1
            kb = put(im, os.path.join(C, d, "%d.webp" % n), 82) // 1024
            put(sq(im, 480), os.path.join(C, d, "%d-480.webp" % n), 80)
            put(sq(im, 240), os.path.join(C, d, "%d-240.webp" % n), 80)
            cur.append({"n": n, "src": e["src"], "w": im.size[0], "h": im.size[1], "kb": kb, "why": e.get("why", ""), "note": "",
                        "lic": e.get("lic", ""), "by": e.get("by", ""), "page": e.get("page", ""), "key": e.get("key", ""), "b": blur(im)})
            keys.add(e.get("key")); add += 1
    json.dump(idx, open(ip, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    lite(C, idx); print("जोड़ी:", add); check(repo)


main()
