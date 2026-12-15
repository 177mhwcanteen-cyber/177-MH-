#!/usr/bin/env python3
"""📸 web/img की खाने की फोटो → ऑर्डर पेज के लिए web/img/w/<नाम>.jpg
14-12-2026: धुंधली-काली परत हटाकर साफ़ पट्टी हल्की ज़मीन पर बीच में रखी (300px)।
15-12-2026 (विक्रम जी, Perplexity जाँच): "ऊपर-नीचे क्रीम पट्टियाँ नहीं — पूरा चौकोर (1:1), कोई पट्टी नहीं"; "480×480, 40 KB सीमा का पूरा इस्तेमाल"।
अब: हर फोटो की साफ़ (धारदार) पट्टी कड़े किनारों से ढूँढी जाती है, फिर उसी में से खाने के बीच का पूरा चौकोर काटकर 480×480 (≤40 KB) बनता है —
कोई पट्टी/भराई नहीं। जिन फोटो में धुंधली पट्टी नहीं, वे सीधे 480 चौकोर। असली web/img वैसी ही रहती है (बिलिंग-ऐप वही देखता है)।
ध्यान: असली फोटो 220px की ही हैं, इसलिए बड़ी करने पर थोड़ी नरम दिखेंगी — दुकान में नई फोटो खिंचें तो web/img में रखकर यह स्क्रिप्ट दोबारा चलाओ।
उपयोग: python3 scripts/img_clean.py"""
import os, glob
from PIL import Image, ImageFilter, ImageStat, ImageChops

SRC, OUT, S, KB = "web/img", "web/img/w", 480, 40


def rowdiff(im):
    """हर पंक्ति का ऊपर वाली पंक्ति से औसत अंतर — चिपकाई गई साफ़ पट्टी के किनारे पर यह बहुत ऊँचा होता है।"""
    g = im.convert("L"); w, h = g.size
    return [0.0] + [ImageStat.Stat(ImageChops.difference(g.crop((0, y, w, y + 1)), g.crop((0, y - 1, w, y)))).mean[0] for y in range(1, h)]


def blurry(im, t, b):
    e = im.convert("L").filter(ImageFilter.FIND_EDGES); w = im.size[0]
    return ImageStat.Stat(e.crop((0, t, w, b))).mean[0] if b > t else 0


def band(im):
    """धुंधली ऊपर-नीचे भराई वाली फोटो की साफ़ पट्टी (t, b); न मिले तो (0, h)।"""
    w, h = im.size; d = rowdiff(im)
    t = max(range(int(h * .15), int(h * .5)), key=lambda y: d[y])
    b = max(range(int(h * .5), int(h * .85)), key=lambda y: d[y])
    if d[t] < 12 or d[b] < 12 or b - t < h * .25:
        return (0, h)
    mid, top, bot = blurry(im, t, b), blurry(im, 0, t), blurry(im, b, h)
    if not (top < mid * .5 and bot < mid * .5):
        return (0, h)
    return (t + 2, b - 2)


def center_x(part):
    """खाने का बीच (किनारों की ताक़त के हिसाब से) — चौकोर उसी पर टिके।"""
    e = part.convert("L").filter(ImageFilter.FIND_EDGES); w, h = e.size
    col = [ImageStat.Stat(e.crop((x, 0, x + 1, h))).mean[0] for x in range(w)]
    s = sum(col) or 1
    return sum(x * v for x, v in enumerate(col)) / s


def square(im):
    w, h = im.size; t, b = band(im); part = im.crop((0, t, w, b)); pw, ph = part.size
    if pw > ph:
        cx = center_x(part); x0 = int(min(max(cx - ph / 2, 0), pw - ph)); part = part.crop((x0, 0, x0 + ph, ph))
    elif ph > pw:
        y0 = (ph - pw) // 2; part = part.crop((0, y0, pw, y0 + pw))
    out = part.resize((S, S), Image.LANCZOS)
    if part.size[0] < S * .7:  # बहुत बड़ा करना पड़ा तो हल्की धार
        out = out.filter(ImageFilter.UnsharpMask(radius=2, percent=60, threshold=2))
    return out, (t, b)


def save(im, path):
    for q in (88, 84, 80, 76, 72, 68, 62, 56):
        im.save(path, "JPEG", quality=q, optimize=True, progressive=True)
        if os.path.getsize(path) <= KB * 1024: return q


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True); n = c = 0
    for f in sorted(glob.glob(os.path.join(SRC, "*.jpg"))):
        im = Image.open(f).convert("RGB"); out, tb = square(im); n += 1; c += tb != (0, im.size[1])
        save(out, os.path.join(OUT, os.path.basename(f)))
    print(f"✓ {n} फोटो → {OUT} ({S}×{S}, ≤{KB} KB; {c} में धुंधली पट्टी हटाकर चौकोर काटा)")
