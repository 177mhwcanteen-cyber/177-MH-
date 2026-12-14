#!/usr/bin/env python3
"""📸 खेप चढ़ाने से पहले फोटो-नाम मिलान (विक्रम जी, 12-12-2026 — कार कैंडी पर गुलाब जामुन की फोटो लग गई थी).
python3 scripts/photo_sheet.py <खेप.json> [बाहर.jpg]  → हर सामान की फोटो के नीचे उसका नाम; Claude इसे खुद देखे (Read), तभी pack.py add.
python3 scripts/photo_sheet.py --all               → web/p की सारी फोटो नाम के साथ /tmp/photo-audit/s*.jpg (पूरी जाँच)"""
import json, glob, os, sys, textwrap
from PIL import Image, ImageDraw, ImageFont
R = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
try: F = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 13)
except Exception: F = ImageFont.load_default()
def sheet(pairs, out, C=6, TW=190, TH=190):
    rows = (len(pairs) + C - 1) // C or 1
    W = Image.new("RGB", (C * TW, rows * (TH + 40)), "white"); d = ImageDraw.Draw(W)
    for j, (p, n) in enumerate(pairs):
        x, y = (j % C) * TW, (j // C) * (TH + 40)
        try: im = Image.open(p).convert("RGB"); im.thumbnail((TW - 6, TH - 6)); W.paste(im, (x + 3, y + 3))
        except Exception: d.text((x + 5, y + 80), "फोटो नहीं खुली", fill="red", font=F)
        for li, l in enumerate(textwrap.wrap(n, 24)[:2]): d.text((x + 3, y + TH + li * 16), l, fill="black", font=F)
    W.save(out, quality=82); print("📸", out, len(pairs))
if sys.argv[1:2] == ["--all"]:
    N = {k: v.get("name") or k for k, v in json.load(open(os.path.join(R, "web/migrate.json")))["items"].items()}
    for f in sorted(glob.glob(os.path.join(R, "web/data/items/S-*.json"))):
        for it in json.load(open(f)).get("items", []):
            if it.get("name"): N[it["id"]] = it["name"]
            if it.get("phid"): N.setdefault(it["phid"], it.get("name") or it["id"])
    fs = sorted(glob.glob(os.path.join(R, "web/p/*.jpg"))); os.makedirs("/tmp/photo-audit", exist_ok=True)
    for s in range(0, len(fs), 30):
        sheet([(f, f"{s+i}. " + N.get(os.path.basename(f)[:-4], "?")) for i, f in enumerate(fs[s:s + 30])], f"/tmp/photo-audit/s{s//30:02d}.jpg")
else:
    d = json.load(open(sys.argv[1])); items = [it for it in d["items"] if it.get("photo")]
    sheet([(it["photo"], it.get("name") or it["id"]) for it in items], sys.argv[2] if len(sys.argv) > 2 else "/tmp/photo-check.jpg")
