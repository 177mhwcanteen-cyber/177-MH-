#!/usr/bin/env python3
"""📸 web/p/*.jpg — हर फोटो एक-एक करके साफ़ (02-12-2026, विक्रम जी)।
- अँधेरी/फीकी फोटो: रोशनी और कंट्रास्ट ठीक (autocontrast, हल्का), रंग थोड़े गहरे
- हल्की धार (unsharp) — धुंधलापन कम
- माप वही (300x400 आदि), हर फोटो ≤20 KB
- पुरानी फोटो git इतिहास में और शाखा foto-sangrah में रहती हैं (कुछ नहीं मिटता)
- दोबारा चलाने पर वही फोटो फिर नहीं छूती (docs/photo-fix.json में दर्ज)
चलाना: python3 scripts/photo_fix.py [--dry]
"""
import glob, io, json, os, sys
from PIL import Image, ImageEnhance, ImageFilter, ImageOps, ImageStat

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LOG = os.path.join(ROOT, "docs", "photo-fix.json")
MAXB = 20 * 1024


def sharp(im):
    g = im.convert("L").filter(ImageFilter.FIND_EDGES)
    return ImageStat.Stat(g).var[0]


def fix(im, light=False):
    im = im.convert("RGB")
    st = ImageStat.Stat(im.convert("L"))
    mean, sd = st.mean[0], st.stddev[0]
    a = ImageOps.autocontrast(im, cutoff=0.6)
    out = Image.blend(im, a, 0.6 if sd < 55 else 0.35)
    if mean < 105:
        out = ImageEnhance.Brightness(out).enhance(min(1.25, 115 / max(mean, 40)))
    out = ImageEnhance.Color(out).enhance(1.08)
    if not light:  # दाने वाली (दाल/बीज) फोटो में धार से फ़ाइल 20 KB से बड़ी — वहाँ धार नहीं
        out = out.filter(ImageFilter.UnsharpMask(radius=1.4, percent=70, threshold=3))
    return out, mean, sd


def enc(im):
    for q in range(84, 40, -4):
        b = io.BytesIO()
        im.save(b, "JPEG", quality=q, optimize=True, progressive=True)
        if b.tell() <= MAXB and q >= 52:
            return b.getvalue(), q
    return None, 0


def main():
    dry = "--dry" in sys.argv
    done = json.load(open(LOG)) if os.path.exists(LOG) else {}
    n = sk = 0
    for f in sorted(glob.glob(os.path.join(ROOT, "web", "p", "*.jpg"))):
        k = os.path.basename(f)
        if k in done:
            sk += 1; continue
        im = Image.open(f); im.load()
        s0 = sharp(im)
        out, mean, sd = fix(im)
        data, q = enc(out)
        if data is None:
            out, mean, sd = fix(im, light=True)
            data, q = enc(out)
        if data is None:  # 20 KB में अच्छी नहीं बनती — पुरानी ही रहे
            done[k] = {"m": round(mean), "c": round(sd), "keep": 1}
            n += 1
            continue
        if not dry:
            open(f, "wb").write(data)
        done[k] = {"m": round(mean), "c": round(sd), "s0": round(s0), "s1": round(sharp(Image.open(io.BytesIO(data)))), "kb": round(len(data) / 1024, 1), "q": q}
        n += 1
    if not dry:
        json.dump(done, open(LOG, "w"), ensure_ascii=False, separators=(",", ":"), sort_keys=True)
    print(f"साफ़ की: {n} · पहले से: {sk}")


if __name__ == "__main__":
    main()
