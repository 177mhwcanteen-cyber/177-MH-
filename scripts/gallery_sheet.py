#!/usr/bin/env python3
"""🖼️ गैलरी जाँच-शीट (14-12-2026 रात, विक्रम जी): हर पंक्ति = पुरानी फोटो (web/p) | आगे | पीछे | नाम+साइज़+बारकोड।
📜 15-12 पक्का नियम: हर सामान की सिर्फ़ 1-2 फोटो (आगे + पीछे) — आँख से चुनी फोटो docs/gallery-chunav.json से दिखती हैं।
10 सामान एक पन्ने पर → <बाहर>/gallery-1.jpg, -2.jpg …
उपयोग: python3 scripts/gallery_sheet.py <रिपो> <foto-gallery फ़ोल्डर> <बाहर> [--ids a,b,…] [--skip a,b]"""
import json, os, sys
from PIL import Image, ImageDraw, ImageFont

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from link_photos import load_items  # noqa: E402


def font(sz):
    for p in ("/usr/share/fonts/truetype/noto/NotoSansDevanagari-Regular.ttf", "/usr/share/fonts/truetype/lohit-devanagari/Lohit-Devanagari.ttf",
              "/usr/share/fonts/truetype/freefont/FreeSans.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"):
        if os.path.exists(p):
            return ImageFont.truetype(p, sz)
    return ImageFont.load_default()


def tile(p, s):
    t = Image.new("RGB", (s, s), "white")
    if p and os.path.exists(p):
        im = Image.open(p).convert("RGBA"); bg = Image.new("RGBA", im.size, "white"); bg.alpha_composite(im)
        im = bg.convert("RGB"); im.thumbnail((s - 6, s - 6)); t.paste(im, ((s - im.width) // 2, (s - im.height) // 2))
    else:
        ImageDraw.Draw(t).text((s // 2 - 20, s // 2 - 8), "—", fill="#999", font=font(18))
    return t


def main():
    a = sys.argv[1:]
    repo, gd, out = a[0], a[1], a[2]
    opt = lambda k: [x for x in (a[a.index(k) + 1] if k in a else "").split(",") if x]
    idx = json.load(open(os.path.join(gd, "g", "index.json"), encoding="utf-8"))
    items = load_items(repo)
    try:
        jn = json.load(open(os.path.join(repo, "docs/gallery-jaanch.json"), encoding="utf-8"))
    except Exception:
        jn = {}
    ids = opt("--ids") or list(idx)
    skip = set(opt("--skip"))
    ids = [i for i in ids if i not in skip and not (jn.get(i) or {}).get("skip")]
    try:
        ch = json.load(open(os.path.join(repo, "docs/gallery-chunav.json"), encoding="utf-8"))
    except Exception:
        ch = {}
    ids = [i for i in ids if i in ch]
    os.makedirs(out, exist_ok=True)
    B, S, TW, H = 190, 128, 330, 200
    W = 50 + B * 3 + 30 + TW
    f1, f2, fh = font(17), font(14), font(20)
    pages = [ids[k:k + 10] for k in range(0, len(ids), 10)]
    n = 0
    for pn, pg in enumerate(pages, 1):
        im = Image.new("RGB", (W, 40 + H * len(pg)), "white"); d = ImageDraw.Draw(im)
        for x, t in ((50, "पुरानी (ऐप में)"), (50 + B, "आगे (ऐप+ऑनलाइन)"), (50 + 2 * B, "पीछे (ऑनलाइन)"), (50 + 3 * B + 30, "नाम · साइज़ · बारकोड · स्रोत")):
            d.text((x, 8), t, fill="#0a6", font=fh)
        for r, pid in enumerate(pg):
            n += 1; y = 40 + r * H
            d.line([(0, y), (W, y)], fill="#ddd")
            d.text((8, y + H // 2 - 10), str(n), fill="black", font=fh)
            it = items.get(pid, {}); rec = idx.get(pid) or {}
            bad = (jn.get(pid) or {}).get("urls", {})
            fs = [os.path.join(gd, "g", f["f"]) for f in rec.get("files", []) if f.get("url") not in bad]
            im.paste(tile(os.path.join(repo, "web/p", pid + ".jpg"), B - 10), (50, y + 5))
            e = ch[pid]
            fs = [os.path.join(gd, "g", e[k]) for k in ("aage", "peeche") if e.get(k)]
            im.paste(tile(fs[0], B - 10), (50 + B, y + 5))
            im.paste(tile(fs[1] if len(fs) > 1 else None, B - 10), (50 + 2 * B, y + 5))
            tx = 50 + 3 * B + 30
            nm = it.get("name") or rec.get("name") or pid
            lines = [nm[k:k + 30] for k in range(0, min(len(nm), 60), 30)]
            for k, l in enumerate(lines):
                d.text((tx, y + 8 + k * 22), l, fill="black", font=f1)
            yy = y + 10 + len(lines) * 22
            bc = str(it.get("barcode") or (pid[1:] if pid.startswith("b") else "—"))
            hosts = sorted({f.get("host", "") for f in rec.get("files", [])})
            for l in (f"साइज़: {it.get('size') or '—'}", f"बारकोड: {bc}", f"फोटो: {len(fs)} · " + ", ".join(hosts)[:34],
                      ("" if fs else "क्यों नहीं: " + (rec.get("why") or "")[:30])):
                if l:
                    d.text((tx, yy), l, fill="#555", font=f2); yy += 20
            if (jn.get(pid) or {}).get("note"):
                d.text((tx, yy), jn[pid]["note"][:42], fill="#b00", font=f2); yy += 20
            blk = [h for p, h in (rec.get("pages") or {}).items() if not h.endswith("फोटो-लिंक")]
            if blk:
                d.text((tx, yy), ("पेज: " + blk[0])[:40], fill="#b00", font=f2)
        p = os.path.join(out, f"gallery-{pn}.jpg"); im.save(p, quality=82); print("📸", p, len(pg))


if __name__ == "__main__":
    main()
