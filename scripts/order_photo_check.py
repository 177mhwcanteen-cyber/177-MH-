#!/usr/bin/env python3
"""📸 ग्राहक-पेज की फोटो-जाँच → docs/फोटो-चाहिए-ऑनलाइन.md (14-12-2026)
pub/rates (सार्वजनिक) के हर सामान की फोटो देखो: नहीं है · बहुत छोटी · धुंधली (किनारे नरम) · बहुत अँधेरी/उजली · बिक्री-क्रम में ऊपर वाले पहले।
सिर्फ़ पढ़ता है; कोई फोटो नहीं बदलता। उपयोग: python3 scripts/order_photo_check.py web/config.js web/order/rank.json docs/फोटो-चाहिए-ऑनलाइन.md"""
import json, os, sys, datetime
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import order_rank as OR
from PIL import Image, ImageFilter, ImageStat


def look(path, food=False):
    im = Image.open(path).convert("L"); w, h = im.size
    small = im.resize((max(1, w * 256 // max(w, h)), max(1, h * 256 // max(w, h))))
    edge = ImageStat.Stat(small.filter(ImageFilter.FIND_EDGES)).var[0]
    br = ImageStat.Stat(small).mean[0]
    why = []
    if max(w, h) < 220: why.append(f"छोटी ({w}×{h})")
    if edge < 1100 and not food: why.append("धुंधली / नरम (शायद हाथ में पकड़ी)")
    if br < 55: why.append("अँधेरी")
    if br > 245: why.append("बहुत उजली / खाली")
    if w / h > 2.2 or h / w > 2.2: why.append("बहुत लंबी-पतली (टाइल में छोटी दिखे)")
    return why, (w, h, round(edge), round(br))


def main(cfg, rank, out):
    R = OR.fetch(cfg); rk = json.load(open(rank, encoding="utf-8")).get("r", {})
    rows = {"none": [], "bad": []}
    for i in R.get("items") or []:
        p = str(i.get("p") or ""); r = rk.get(i["id"]) or 99999
        if not p:
            rows["none"].append((r, i)); continue
        f = os.path.join("web", "p", p.split("/p/")[-1].split("?")[0]) if "/p/" in p else os.path.join("web", p)
        if not os.path.exists(f):
            rows["none"].append((r, i)); continue
        try:
            why, m = look(f, i.get("c") in ("mithai", "fast"))  # मिठाई/खाना चिकना होता है — धुंधलापन सिर्फ़ पैकेट पर
        except Exception:
            why, m = ["खुली नहीं"], None
        if why: rows["bad"].append((r, i, why, m))
    for k in rows: rows[k].sort(key=lambda x: x[0])
    d = (datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(hours=5, minutes=30)).strftime("%d-%m-%Y")
    L = [f"# 📸 ग्राहक-पेज के लिए फोटो चाहिए ({d})", "",
         "विक्रम जी, नीचे वाले सामान की **नई साफ़ फोटो** भेजें — पैकेट सामने से, सफ़ेद/सादी ज़मीन पर, पूरा पैकेट दिखे, हाथ में नहीं।",
         "क्रम = ग्राहक-पेज पर बिक्री-क्रम (ऊपर वाले ज़्यादा बिकते हैं, इसलिए पहले उनकी)। यह सूची `scripts/order_photo_check.py` से बनती है — मशीन ने देखा, आख़िरी फ़ैसला आँख से।", "",
         f"## ❌ फोटो नहीं ({len(rows['none'])})", "", "| क्रम | सामान | हिंदी |", "|---|---|---|"]
    L += [f"| {r if r < 99999 else '—'} | {i['n']} | {i.get('hi', '')} |" for r, i in rows["none"]]
    L += ["", f"## ⚠ फोटो ठीक नहीं ({len(rows['bad'])})", "", "| क्रम | सामान | कमी |", "|---|---|---|"]
    L += [f"| {r if r < 99999 else '—'} | {i['n']} | {', '.join(why)} |" for r, i, why, m in rows["bad"]]
    L += ["", "टेढ़ी/हाथ में पकड़ी फोटो मशीन हर बार नहीं पकड़ पाती — ग्राहक-पेज पर ऊपर के 50 सामान एक बार आँख से भी देखें।", ""]
    open(out, "w", encoding="utf-8").write("\n".join(L))
    print(f"✓ {out}: फोटो नहीं {len(rows['none'])}, ठीक नहीं {len(rows['bad'])}")


if __name__ == "__main__":
    main(*sys.argv[1:4])
