#!/usr/bin/env python3
"""📸 web/img की खाने की फोटो साफ़ (14-12-2026, विक्रम जी: "मिठाई/पनीर की फोटो के पीछे धुंधली-काली परत हटाओ — साफ़ हल्का पीछा, फोटो बीच में पूरी").
पुरानी फोटो चौकोर बनाने के लिए ऊपर-नीचे धुंधली खिंची पट्टी से भरी थीं। यह स्क्रिप्ट हर फोटो की साफ़ (धारदार) पट्टी ढूँढकर
हल्की ज़मीन (#f7f7f4) वाले चौकोर में बीच में रखती है → web/img/w/<नाम>.jpg (≤20 KB)। असली web/img वैसी ही रहती है (बिलिंग-ऐप वही देखता है)।
उपयोग: python3 scripts/img_clean.py   (नई फोटो जुड़े तो दोबारा चलाओ)"""
import os, glob
from PIL import Image, ImageFilter, ImageStat

SRC, OUT, S, BG = "web/img", "web/img/w", 300, (247, 247, 244)


def band(im):
    g = im.convert("L").filter(ImageFilter.FIND_EDGES); w, h = g.size
    e = [ImageStat.Stat(g.crop((0, y, w, y + 1))).mean[0] for y in range(h)]
    q = h // 5; top, bot, mid = sum(e[:q]) / q, sum(e[-q:]) / q, sum(e[2 * q:3 * q]) / q
    if not (top < 6 and bot < 6 and top < mid * 0.3 and bot < mid * 0.3):
        return (0, h)  # धुंधली पट्टी वाली नहीं — फोटो जैसी है वैसी
    sm = [sum(e[max(0, y - 3):y + 4]) / len(e[max(0, y - 3):y + 4]) for y in range(h)]
    mx = max(sm) or 1; on = [v > max(2.2 * max(top, bot), mx * 0.2) for v in sm]
    best, cur = (0, h), None
    for y, o in enumerate(on + [False]):
        if o and cur is None: cur = y
        if not o and cur is not None:
            if y - cur > best[1] - best[0] or best == (0, h): best = (cur, y)
            cur = None
    t, b = best
    return (h // 4, h * 3 // 4) if b - t > h * 0.9 or b - t < h * 0.2 else (t + 4, b - 4)  # पट्टी न मिले तो बीच का आधा


def save(im, path):
    for q in (86, 80, 74, 68, 62, 56):
        im.save(path, "JPEG", quality=q, optimize=True, progressive=True)
        if os.path.getsize(path) <= 20 * 1024: return


os.makedirs(OUT, exist_ok=True); n = c = 0
for f in sorted(glob.glob(os.path.join(SRC, "*.jpg"))):
    im = Image.open(f).convert("RGB"); w, h = im.size; t, b = band(im); n += 1
    if (t, b) == (0, h):
        import shutil; shutil.copyfile(f, os.path.join(OUT, os.path.basename(f))); continue
    part = im.crop((0, t, w, b)) if (t, b) != (0, h) else im
    pw, ph = part.size; k = min(S / pw, S / ph); part = part.resize((max(1, round(pw * k)), max(1, round(ph * k))), Image.LANCZOS)
    can = Image.new("RGB", (S, S), BG); can.paste(part, ((S - part.size[0]) // 2, (S - part.size[1]) // 2))
    save(can, os.path.join(OUT, os.path.basename(f))); c += (t, b) != (0, h)
print(f"✓ {n} फोटो → {OUT} ({c} में धुंधली पट्टी हटी)")
