#!/usr/bin/env python3
"""📸 Open Food Facts से सामान की फोटो (08-12-2026, विक्रम जी: "ग्राहक को बढ़िया फोटो")

सिर्फ़ GitHub Actions में चलता है (सैंडबॉक्स से OFF नहीं खुलता) — workflow .github/workflows/photo-off.yml।
हर बारकोड वाले सामान (web/data/items खेपें + migrate.json) के लिए OFF API से सामने वाली फोटो लाता है,
400px तक छोटी, ≤20 KB JPEG बनाकर शाखा `foto-off` में `off/<id>.jpg` + `off/index.json` रखता है।
web/p को कभी नहीं छूता — Claude हर फोटो आँख से जाँचकर ही web/p में लगाता है (docs/फोटो-सुधार-प्रॉम्प्ट-08-12.txt)।
लाइसेंस: Open Food Facts की फोटो CC BY-SA — ऐप में "फोटो: Open Food Facts" लिखा रहना ज़रूरी।
उपयोग: python3 scripts/off_photos.py <रिपो> <बाहर-फ़ोल्डर> [--only id1,id2] [--new]  (--new = सिर्फ़ नए बारकोड)
"""
import io, json, os, re, sys, time, glob, urllib.request, urllib.error

# ⛔ 14-12 (विक्रम जी): तम्बाकू/सिगरेट/गुटखा की फोटो कभी नहीं — sub tob / secret / नाम से
TOB = re.compile(r"CIGAR|BIDI|BEEDI|GUTKA|GUTKHA|TOBAC|KHAINI|ZARDA|PAN ?MASALA|VIMAL|RAJNIGANDHA|TULSI ?MIX|NEVLA|COOL ?LIP|तम्बाकू|गुटखा|बीड़ी|सिगरेट|पान मसाला", re.I)


def is_tob(i):
    return i.get("sub") == "tob" or bool(i.get("secret")) or bool(TOB.search(f"{i.get('name', '')} {i.get('hi', '')} {i.get('brand', '')}"))

UA = "MH177-Canteen-App/1.0 (+https://github.com/177mhwcanteen-cyber/177-MH-)"
HOSTS = ["https://world.openfoodfacts.org", "https://in.openfoodfacts.org"]
MAXKB = 20 * 1024


def load_items(repo):
    items = {}
    for f in sorted(glob.glob(os.path.join(repo, "web/data/items/S-*.json"))):
        try:
            d = json.load(open(f, encoding="utf-8"))
        except Exception:
            continue
        for i in d.get("items", []):
            if i.get("id"):
                items.setdefault(i["id"], {}).update({k: v for k, v in i.items() if v not in (None, "")})
    try:
        m = json.load(open(os.path.join(repo, "web/migrate.json"), encoding="utf-8")).get("items", {})
        for k, i in m.items():
            items.setdefault(k, {"id": k}).update({kk: v for kk, v in i.items() if v not in (None, "")})
    except Exception:
        pass
    out = []
    for i in items.values():
        if is_tob(i):
            continue
        bc = str(i.get("barcode") or i.get("code") or "").strip()
        if re.fullmatch(r"\d{8,14}", bc) and not bc.startswith(("2", "02")):  # 2… = दुकान का अपना बारकोड
            out.append({"id": i["id"], "bc": bc, "name": i.get("name", ""), "brand": i.get("brand", ""), "size": i.get("size", "")})
    return out


def get(url, tries=3):
    for k in range(tries):
        try:
            r = urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=30)
            return r.read()
        except urllib.error.HTTPError as e:
            if e.code == 404:
                return None
            time.sleep(3 + 5 * k)
        except Exception:
            time.sleep(3 + 5 * k)
    return None


def product(bc):
    for h in HOSTS:
        raw = get(f"{h}/api/v2/product/{bc}.json?fields=code,product_name,product_name_en,brands,quantity,image_front_url,image_url")
        time.sleep(0.7)  # OFF: 100 पढ़ाई/मिनट
        if not raw:
            continue
        try:
            d = json.loads(raw)
        except Exception:
            continue
        p = d.get("product") or {}
        if d.get("status") == 1 and (p.get("image_front_url") or p.get("image_url")):
            return p
    return None


def shrink(data):
    from PIL import Image
    im = Image.open(io.BytesIO(data))
    im = im.convert("RGBA") if im.mode in ("P", "LA", "RGBA") else im.convert("RGB")
    if im.mode == "RGBA":
        bg = Image.new("RGB", im.size, (255, 255, 255)); bg.paste(im, mask=im.split()[3]); im = bg
    w, h = im.size
    if min(w, h) < 120:
        return None, (w, h)
    for side in (400, 340, 300, 260, 220):
        t = im.copy(); t.thumbnail((side, side))
        for q in (82, 74, 66, 58, 50):
            b = io.BytesIO(); t.save(b, "JPEG", quality=q, optimize=True, progressive=True)
            if b.tell() <= MAXKB:
                return b.getvalue(), (w, h)
    return None, (w, h)


def main():
    repo, out = sys.argv[1], sys.argv[2]
    only = None
    if "--only" in sys.argv:
        only = set(sys.argv[sys.argv.index("--only") + 1].split(","))
    os.makedirs(os.path.join(out, "off"), exist_ok=True)
    idx_p = os.path.join(out, "off", "index.json")
    idx = json.load(open(idx_p, encoding="utf-8")) if os.path.exists(idx_p) else {}
    items = load_items(repo)
    if "--new" in sys.argv:  # 14-12: सिर्फ़ वे बारकोड जो index में कभी नहीं आए
        items = [i for i in items if i["id"] not in idx]
        print(f"🆕 नए बारकोड: {len(items)}", flush=True)
    if only:
        items = [i for i in items if i["id"] in only]
    found = miss = 0
    t0 = time.time(); LIMIT = float(os.environ.get("OFF_MIN", "40")) * 60
    for n, it in enumerate(items, 1):
        if time.time() - t0 > LIMIT:
            print(f"⏸ समय पूरा — {n-1}/{len(items)} तक; अगली बार यहीं से आगे", flush=True); break
        if it["id"] in idx and not only and idx[it["id"]].get("why") == "OFF में नहीं" and time.time() - idx[it["id"]].get("ts", 0) < 7 * 864e2 * 100:
            continue
        if it["id"] in idx and idx[it["id"]].get("ok") and not only:
            continue
        p = product(it["bc"])
        rec = {"bc": it["bc"], "name": it["name"], "brand": it["brand"], "size": it["size"], "ts": int(time.time())}
        if p:
            url = p.get("image_front_url") or p.get("image_url")
            big = url.replace(".400.jpg", ".full.jpg")
            data = get(big) or get(url)
            jpg, dim = shrink(data) if data else (None, None)
            rec.update({"off_name": p.get("product_name") or p.get("product_name_en") or "", "off_brand": p.get("brands", ""),
                        "off_qty": p.get("quantity", ""), "url": url, "src": f"https://world.openfoodfacts.org/product/{it['bc']}",
                        "license": "CC BY-SA 3.0 — Open Food Facts contributors", "dim": dim})
            if jpg:
                open(os.path.join(out, "off", it["id"] + ".jpg"), "wb").write(jpg)
                rec.update({"ok": True, "kb": round(len(jpg) / 1024, 1)}); found += 1
            else:
                rec["ok"] = False; rec["why"] = "छोटी/ख़राब फोटो"; miss += 1
        else:
            rec["ok"] = False; rec["why"] = "OFF में नहीं"; miss += 1
        idx[it["id"]] = rec
        if n % 10 == 0:
            json.dump(idx, open(idx_p, "w", encoding="utf-8"), ensure_ascii=False, indent=0)
            print(f"{n}/{len(items)} मिली {found} नहीं {miss}", flush=True)
    json.dump(idx, open(idx_p, "w", encoding="utf-8"), ensure_ascii=False, indent=0)
    print(f"✅ पूरा: {len(items)} सामान · मिली {found} · नहीं {miss} · कुल फोटो {sum(1 for v in idx.values() if v.get('ok'))}")


if __name__ == "__main__":
    main()
