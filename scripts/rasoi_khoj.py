#!/usr/bin/env python3
"""🍛 18-12 (विक्रम जी, DUET-RASOI-FOTO-KRAM-PROMPT-18-12.txt): रसोई की हर डिश की नई फोटो खोजो — सिर्फ़ मुफ़्त लाइसेंस वाली
(Unsplash License, Openverse/Wikimedia की CC0 / CC BY / CC BY-SA), साथ में 145 वाली CSV (Perplexity) की R फोटो।
Zomato/Swiggy वगैरह दूसरे रेस्टोरेंट की फोटो कभी नहीं (उनकी अपनी फोटो हैं, ग्राहक को ग़लत खाना दिखे)।
सिर्फ़ GitHub Action में चलता है: python3 scripts/rasoi_khoj.py <repo> <out> [ids,कॉमा]
out/cand/<id>/NN.webp (लंबी तरफ़ 1200, WebP q82) + out/cand/index.json — कुछ लगता नहीं; चुनना Claude करता है, आँख से जाँचकर।"""
import csv, io, json, os, sys, time, urllib.parse, urllib.request
from PIL import Image, ImageOps
REPO, OUT = sys.argv[1], sys.argv[2]
ONLY = set(filter(None, (sys.argv[3] if len(sys.argv) > 3 else "").split(",")))
UA = {"User-Agent": "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36"}
UAW = {"User-Agent": "RasoiFotoKhoj/1.0 (python-urllib; photo search for a small restaurant menu)"}  # Wikimedia को साफ़ नाम चाहिए
Q = {  # डिश → खोज के शब्द (अंग्रेज़ी, रेस्टोरेंट जैसी फोटो)
 "rs-dal-tadka": ["dal tadka", "yellow dal"], "rs-dal-fry": ["dal fry", "dal makhani"],
 "rs-mushroom-masala": ["mushroom masala curry", "mushroom curry indian"], "rs-mushroom-paneer": ["mushroom paneer curry"],
 "rs-mushroom-matar": ["mushroom peas curry", "matar mushroom"], "rs-mushroom-kaju-masala": ["mushroom cashew curry"],
 "rs-kaju-masala": ["kaju masala", "cashew curry"], "rs-kaju-paneer-masala": ["kaju paneer", "paneer cashew curry"],
 "rs-kaju-curry": ["kaju curry", "cashew curry indian"], "rs-matar-paneer": ["matar paneer", "mutter paneer"],
 "rs-shahi-paneer": ["shahi paneer", "paneer korma"], "rs-paneer-butter-masala": ["paneer butter masala", "paneer makhani"],
 "rs-paneer-lababdar": ["paneer lababdar", "paneer makhani"], "rs-paneer-bhurji": ["paneer bhurji"],
 "rs-paneer-handi": ["paneer handi", "paneer curry"], "rs-paneer-masala": ["paneer masala", "paneer curry"],
 "rs-kadai-paneer": ["kadai paneer", "karahi paneer"], "rs-mix-veg": ["mix veg curry", "mixed vegetable curry indian"],
 "rs-sev-tamatar": ["sev tamatar", "sev tameta nu shaak"], "rs-manchurian-gravy": ["veg manchurian gravy", "manchurian"],
 "rs-manchurian-dry": ["veg manchurian dry", "gobi manchurian"], "rs-paneer-tikka": ["paneer tikka"],
 "rs-chilli-paneer-gravy": ["chilli paneer gravy", "chilli paneer"], "rs-chilli-paneer-dry": ["chilli paneer"],
 "rs-paneer-malai-tikka": ["malai paneer tikka", "paneer tikka"], "rs-paneer-hariyali-tikka": ["hariyali paneer tikka", "green paneer tikka"],
 "rs-kadai-chicken": ["kadai chicken", "chicken karahi"], "rs-chicken-curry": ["chicken curry indian", "chicken curry"],
 "rs-chicken-handi": ["chicken handi", "chicken curry clay pot"], "rs-masala-chicken": ["chicken masala", "chicken tikka masala"],
 "rs-garlic-chicken": ["garlic chicken indian", "garlic chicken curry"], "rs-butter-chicken": ["butter chicken", "murgh makhani"],
 "rs-desi-chicken-half": ["desi chicken curry", "country chicken curry"], "rs-desi-chicken-full": ["desi chicken curry", "chicken curry bowl"],
 "rs-chilli-chicken-dry": ["chilli chicken", "chili chicken indo chinese"], "rs-chicken-chilli-gravy": ["chilli chicken gravy", "chilli chicken"],
 "rs-tandoori-chicken-plate": ["tandoori chicken", "tandoori chicken plate"], "rs-tandoori-chicken-half": ["tandoori chicken", "tandoori chicken legs"],
 "rs-tandoori-chicken-full": ["tandoori chicken whole", "tandoori chicken"], "rs-chicken-tikka": ["chicken tikka"],
 "rs-chicken-hariyali-tikka": ["hariyali chicken tikka", "green chicken tikka"], "rs-chicken-fried-rice": ["chicken fried rice"],
 "rs-plain-tandoori-roti": ["tandoori roti", "roti indian bread"], "rs-butter-tandoori-roti": ["butter roti", "tandoori roti"],
 "rs-plain-naan": ["naan bread", "plain naan"], "rs-butter-naan": ["butter naan", "naan"], "rs-garlic-naan": ["garlic naan"],
 "rs-lachha-paratha": ["lachha paratha", "laccha paratha"], "rs-jeera-rice": ["jeera rice", "cumin rice"],
 "rs-fried-rice": ["veg fried rice", "vegetable fried rice"], "rs-veg-pulao": ["veg pulao", "vegetable pulao"],
 "rs-plain-rice": ["steamed basmati rice", "white rice bowl"], "rs-veg-biryani": ["veg biryani", "vegetable biryani"],
 "rs-chicken-biryani": ["chicken biryani"], "rs-hyderabadi-chicken-biryani": ["hyderabadi biryani", "chicken biryani"],
 "rs-chicken-dum-biryani": ["dum biryani", "chicken dum biryani handi"], "rs-fish-curry": ["fish curry indian", "fish curry"],
 "rs-fish-masala": ["fish masala", "fish curry masala"], "rs-green-salad": ["green salad indian", "kachumber salad"],
 "rs-dahi": ["curd bowl", "dahi yogurt bowl"], "rs-mix-veg-raita": ["vegetable raita", "raita"],
}
def get(url, tries=2, js=True, lim=25_000_000):
    err = None
    for t in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UAW if "wikimedia.org" in url else UA), timeout=40) as r:
                b = r.read(lim)
                return json.loads(b) if js else b
        except Exception as e:
            err = e; time.sleep(2 + 3 * t)
    print("  ✗", url[:110], err); return None
def unsplash(q):
    j = get("https://unsplash.com/napi/search/photos?per_page=12&query=" + urllib.parse.quote(q)) or {}
    out = []
    for p in j.get("results", []):
        if p.get("premium") or p.get("plus"): continue  # Unsplash+ = पैसे वाली, नहीं
        raw = (p.get("urls") or {}).get("raw")
        if not raw: continue
        out.append({"u": raw + ("&" if "?" in raw else "?") + "w=1600&q=85&fm=jpg", "page": (p.get("links") or {}).get("html", ""),
                    "src": "unsplash", "lic": "Unsplash License", "by": (p.get("user") or {}).get("name", ""), "w": p.get("width"), "h": p.get("height"),
                    "t": (p.get("alt_description") or p.get("description") or "")[:120]})
    return out
def pexels(q):  # Pexels License (मुफ़्त, बिना नाम के भी) — खोज-पेज से photo id, फिर images.pexels.com की असली फोटो
    import re
    b = get("https://www.pexels.com/search/" + urllib.parse.quote(q) + "/", js=False, tries=1)
    out, seen = [], set()
    for slug, pid in re.findall(rb'/photo/([a-z0-9-]+)-(\d{5,9})/', b or b""):
        pid = pid.decode()
        if pid in seen: continue
        seen.add(pid); out.append(px(pid, slug.decode()))
    return out[:12]
def px(pid, slug=""):
    return {"u": "https://images.pexels.com/photos/%s/pexels-photo-%s.jpeg?auto=compress&cs=tinysrgb&w=1600" % (pid, pid), "page": "https://www.pexels.com/photo/%s/" % pid,
            "src": "pexels", "lic": "Pexels License", "by": "", "w": None, "h": None, "t": slug.replace("-", " ")[:120]}
def openverse(q):
    j = get("https://api.openverse.org/v1/images/?page_size=12&license_type=commercial&mature=false&q=" + urllib.parse.quote(q)) or {}
    out = []
    for p in j.get("results", []):
        if (p.get("license") or "") not in ("cc0", "pdm", "by", "by-sa"): continue
        out.append({"u": p.get("url"), "page": p.get("foreign_landing_url", ""), "src": "openverse:" + (p.get("source") or ""),
                    "lic": ("CC " + p["license"].upper() + " " + (p.get("license_version") or "")).strip(), "by": p.get("creator") or "",
                    "w": p.get("width"), "h": p.get("height"), "t": (p.get("title") or "")[:120]})
    return out
def commons(q):
    u = ("https://commons.wikimedia.org/w/api.php?action=query&format=json&generator=search&gsrnamespace=6&gsrlimit=8&prop=imageinfo"
         "&iiprop=url|size|extmetadata&iiurlwidth=1600&gsrsearch=" + urllib.parse.quote(q + " filetype:bitmap"))
    j = get(u) or {}
    out = []
    for p in ((j.get("query") or {}).get("pages") or {}).values():
        ii = (p.get("imageinfo") or [{}])[0]; m = ii.get("extmetadata") or {}
        lic = (m.get("LicenseShortName") or {}).get("value", "")
        if not any(x in lic.upper() for x in ("CC0", "CC BY", "PUBLIC DOMAIN", "CC-BY")): continue
        if "NC" in lic.upper() or "ND" in lic.upper(): continue
        out.append({"u": ii.get("thumburl") or ii.get("url"), "page": ii.get("descriptionurl", ""), "src": "wikimedia", "lic": lic,
                    "by": __import__("re").sub("<[^>]+>", "", (m.get("Artist") or {}).get("value", ""))[:80], "w": ii.get("width"), "h": ii.get("height"),
                    "t": p.get("title", "")[:120]})
    return out
def csv_rows():
    R = {}
    for fn in ("photo-links-SAB-EK-SAATH-18-12-TAIYAR.csv",):
        p = os.path.join(REPO, "docs", "photo-links", fn)
        if not os.path.exists(p): continue
        for r in csv.DictReader(open(p, encoding="utf-8")):
            if not (r.get("product_id") or "").startswith("rs-"): continue
            R.setdefault(r["product_id"], []).append({"u": r.get("image_url") or r.get("page_url"), "page": r.get("page_url", ""), "src": "perplexity",
                     "lic": r.get("license", ""), "by": r.get("source", ""), "w": None, "h": None, "t": r.get("number", "")})
    return R
def save(data, path):
    im = Image.open(io.BytesIO(data)); im = ImageOps.exif_transpose(im).convert("RGB")
    w, h = im.size
    if max(w, h) < 700 or min(w, h) < 450: return None, (w, h)
    if max(w, h) > 1200:
        k = 1200 / max(w, h); im = im.resize((round(w * k), round(h * k)), Image.LANCZOS)
    im.save(path, "WEBP", quality=82, method=6)
    return im.size, (w, h)
def main():
    items = json.load(open(os.path.join(REPO, "web", "order", "rasoi.json"), encoding="utf-8"))["items"]
    os.makedirs(os.path.join(OUT, "cand"), exist_ok=True); IDX = {}; CR = csv_rows()
    for it in items:
        iid = it["id"]
        if iid not in Q or (ONLY and iid not in ONLY): continue
        PX = json.load(open(os.path.join(REPO, "docs", "photo-links", "rasoi-pexels-18-12.json"), encoding="utf-8")) if os.path.exists(os.path.join(REPO, "docs", "photo-links", "rasoi-pexels-18-12.json")) else {}
        L = [px(str(x)) for x in PX.get(iid, []) if str(x).isdigit()]  # Claude ने Pexels पर देखकर चुनी (सबसे पहले)
        for q in Q[iid][:1]: L += pexels(q); time.sleep(1.5)
        L += list(CR.get(iid, []))
        for q in Q[iid]:
            for fn in (openverse, commons):
                try: L += fn(q)[:5]
                except Exception as e: print("  ✗", fn.__name__, e)
                time.sleep(2.5)
        seen, n, rec = set(), 0, []
        d = os.path.join(OUT, "cand", iid); os.makedirs(d, exist_ok=True)
        for c in L:
            u = c.get("u")
            if not u or u in seen or n >= 24: continue
            seen.add(u)
            if c.get("w") and c.get("h") and (max(c["w"], c["h"]) < 700 or min(c["w"], c["h"]) < 450): continue
            b = get(u, js=False)
            if not b: continue
            n += 1; f = "%02d.webp" % n
            try: sz, orig = save(b, os.path.join(d, f))
            except Exception as e: print("  ✗ फोटो", e); n -= 1; continue
            if not sz: n -= 1; continue
            rec.append({**c, "f": f, "W": sz[0], "H": sz[1], "ow": orig[0], "oh": orig[1], "kb": os.path.getsize(os.path.join(d, f)) // 1024})
            time.sleep(0.4)
        IDX[iid] = {"n": it.get("n"), "hi": it.get("hi", ""), "files": rec}
        print(iid, len(rec), "फोटो", flush=True)
        json.dump(IDX, open(os.path.join(OUT, "cand", "index.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
main()
