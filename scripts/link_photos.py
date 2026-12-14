#!/usr/bin/env python3
"""🌐 लिंक से सामान की फोटो → शाखा foto-web (14-12-2026, विक्रम जी: "ऑनलाइन पेज + ऐप के लिए अच्छी फोटो इंटरनेट से, पूरा अपने-आप")

सिर्फ़ GitHub Actions में चलता है (workflow .github/workflows/photo-link.yml) — docs/photo-links.csv बदलते ही।
CSV कॉलम: number,product_id,url,source,barcode_matched — या (14-12 ChatGPT सूची) number,product_id,product_name,pack_size,
image_url,backup_image_url,page_url,source,barcode_matched,size_matched,notes (image_url न चले तो backup_image_url)
⛔ नियम 08-12 (विक्रम जी): सिर्फ़ कंपनी की अपनी साइट या Open Food Facts — दूसरी दुकान (BigBasket, JioMart, Blinkit, Instamart,
Walmart…) की फोटो उतारी ही नहीं जाती (ok:false "दूसरी दुकान")। विक्रम जी नियम बदलें तभी: --shops (workflow input shops=yes)।
हर url से फोटो उतारता है (ब्राउज़र जैसा User-Agent, 3 बार कोशिश), असली फ़ाइल `web/<product_id>.jpg` + `web/index.json`
{id: {url, source, ok, why, w, h, kb, ts, ...}} शाखा foto-web में रखता है।
⛔ web/p को कभी नहीं छूता — Claude जाँच-शीट (scripts/photo_pick.py) बनाकर विक्रम जी को दिखाता है, उनकी "हाँ" के बाद ही web/p।
अपने-आप ok:false: 200px से छोटी · फोटो न खुले · ऐप में ऐसा सामान नहीं · दुकान/प्लेटफ़ॉर्म (Blinkit, Amazon…) की फोटो · ⛔ तम्बाकू।
वॉटरमार्क/गलत सामान आँख से दिखता है → Claude docs/photo-jaanch.json में {id: {url, why}} लिखता है, यह स्क्रिप्ट उसे ok:false कर देती है।
Open Food Facts की फोटो पर credit = "फोटो: Open Food Facts (CC BY-SA)"।
उपयोग: python3 scripts/link_photos.py <रिपो> <foto-web फ़ोल्डर> [--force]
"""
import csv, io, json, os, re, sys, time, glob, urllib.request, urllib.error, urllib.parse

UA = ("Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) "
      "Chrome/131.0.0.0 Mobile Safari/537.36")
MIN_SIDE = 200
MAX_BYTES = 15 * 1024 * 1024
TOB = re.compile(r"CIGAR|BIDI|BEEDI|GUTKA|GUTKHA|TOBAC|KHAINI|ZARDA|PAN ?MASALA|VIMAL|RAJNIGANDHA|TULSI ?MIX|NEVLA|COOL ?LIP|तम्बाकू|गुटखा|बीड़ी|सिगरेट|पान मसाला", re.I)
# ⛔ 08-12 नियम: दूसरी दुकानों/प्लेटफ़ॉर्म की खिंची फोटो कभी नहीं
SHOPS = re.compile(r"(^|\.)(blinkit|grofers|zepto|zeptonow|amazon|amzn|media-amazon|ssl-images-amazon|bigbasket|bbassets|flipkart|flixcart|"
                   r"rukminim\d*|jiomart|swiggy|instamart|dmart|meesho|myntra|nykaa|snapdeal|indiamart|dunzo|bbdaily|1mg|netmeds|pharmeasy)\.", re.I)


def is_tob(i):
    return i.get("sub") == "tob" or bool(i.get("secret")) or bool(TOB.search(f"{i.get('name', '')} {i.get('hi', '')} {i.get('brand', '')}"))


def load_items(repo):
    items = {}
    try:
        for k, i in json.load(open(os.path.join(repo, "web/migrate.json"), encoding="utf-8")).get("items", {}).items():
            items.setdefault(k, {"id": k}).update({kk: v for kk, v in i.items() if v not in (None, "")})
    except Exception:
        pass
    for f in sorted(glob.glob(os.path.join(repo, "web/data/items/S-*.json"))):
        try:
            d = json.load(open(f, encoding="utf-8"))
        except Exception:
            continue
        for i in d.get("items", []):
            if i.get("id"):
                items.setdefault(i["id"], {"id": i["id"]}).update({k: v for k, v in i.items() if v not in (None, "") and k != "upd"})
    return items


# कंपनी की अपनी साइटें (नाम से न पहचानी जाएँ तो यहाँ जोड़ो)
OFFICIAL = re.compile(r"(^|\.)(openfoodfacts\.org|amul\.com|amul\.coop|banasdairy\.coop|bikaji\.com|haldirams\.com|britannia\.co\.in|"
                      r"parleproducts\.com|nestle\.in|coca-colaindia\.com|cadbury\.co\.in|mondelezinternational\.com|itcportal\.com|"
                      r"everestspices\.com|tatasalt\.com|tataconsumer\.com|patanjaliayurved\.net|dabur\.com|fortunefoods\.com)$", re.I)
GENERIC = {"www", "shop", "store", "cdn", "img", "images", "media", "static", "assets", "com", "in", "co", "net", "org", "site", "app", "online"}


def kind(url, it):
    """off / company / shop — होस्ट से (कंपनी = ऊपर की सूची, या होस्ट का नाम सामान के नाम/ब्रांड में)"""
    host = (urllib.parse.urlsplit(url).hostname or "").lower()
    if "openfoodfacts" in host:
        return "off"
    if OFFICIAL.search(host):
        return "company"
    nm = f"{it.get('name', '')} {it.get('brand', '')}".lower()
    labels = [l for l in host.split(".")[:-1] if len(l) >= 4 and l not in GENERIC]
    if labels and any(re.search(r"\b" + re.escape(l) + r"\b", nm) for l in labels[-1:]):
        return "company"
    return "shop"


def is_off(url, source):
    return "openfoodfacts" in (url or "").lower() or "open food facts" in (source or "").lower() or "openfoodfacts" in (source or "").lower()


def get(url, tries=3):
    """(bytes, कारण) — ब्राउज़र जैसा, 3 बार"""
    host = urllib.parse.urlsplit(url)
    hdr = {"User-Agent": UA, "Accept": "image/avif,image/webp,image/apng,image/*,*/*;q=0.8", "Accept-Language": "en-IN,en;q=0.9,hi;q=0.8",
           "Referer": f"{host.scheme}://{host.netloc}/"}
    why = "डाउनलोड नहीं हुई"
    for k in range(tries):
        try:
            r = urllib.request.urlopen(urllib.request.Request(url, headers=hdr), timeout=40)
            data = r.read(MAX_BYTES + 1)
            if len(data) > MAX_BYTES:
                return None, "15 MB से बड़ी"
            return data, ""
        except urllib.error.HTTPError as e:
            why = f"HTTP {e.code}"
            if e.code in (404, 410):
                return None, why
        except Exception as e:
            why = type(e).__name__
        time.sleep(3 + 5 * k)
    return None, why


def to_jpg(data):
    """असली नाप में JPEG (पहले से JPEG हो तो वही बाइट) → (bytes, w, h, कारण)"""
    from PIL import Image
    try:
        im = Image.open(io.BytesIO(data)); im.load()
    except Exception:
        return None, 0, 0, "फोटो नहीं खुली (HTML/टूटी फ़ाइल?)"
    w, h = im.size
    if min(w, h) < MIN_SIDE:
        return None, w, h, f"{MIN_SIDE}px से छोटी ({w}×{h})"
    if im.format == "JPEG" and im.mode in ("RGB", "L"):
        return data, w, h, ""
    im = im.convert("RGBA") if im.mode in ("P", "LA", "RGBA") else im.convert("RGB")
    if im.mode == "RGBA":
        bg = Image.new("RGB", im.size, (255, 255, 255)); bg.paste(im, mask=im.split()[3]); im = bg
    b = io.BytesIO(); im.save(b, "JPEG", quality=92, optimize=True)
    return b.getvalue(), w, h, ""


def main():
    repo, out = sys.argv[1], sys.argv[2]
    force = "--force" in sys.argv
    shops = "--shops" in sys.argv
    csv_p = os.path.join(repo, "docs/photo-links.csv")
    jaanch = {}
    try:
        jaanch = json.load(open(os.path.join(repo, "docs/photo-jaanch.json"), encoding="utf-8"))
    except Exception:
        pass
    os.makedirs(os.path.join(out, "web"), exist_ok=True)
    idx_p = os.path.join(out, "web", "index.json")
    idx = json.load(open(idx_p, encoding="utf-8")) if os.path.exists(idx_p) else {}
    if not os.path.exists(csv_p):
        print("ℹ docs/photo-links.csv नहीं — कुछ नहीं"); return
    items = load_items(repo)
    rows = list(csv.DictReader(open(csv_p, encoding="utf-8-sig", newline="")))
    got = bad = skip = 0
    won = set()  # एक सामान की कई लाइनें: पहली ठीक फोटो जीते, बाकी "alt" में
    for row in rows:
        row = {(k or "").strip().lower(): (v or "").strip() for k, v in row.items()}
        pid, src = row.get("product_id", ""), row.get("source", "")
        urls = [u for u in (row.get("image_url", ""), row.get("backup_image_url", ""), row.get("url", "")) if re.match(r"https?://", u, re.I)]
        url = urls[0] if urls else (row.get("image_url") or row.get("url") or "")
        if not pid:
            continue
        it = items.get(pid)
        rec = {"n": row.get("number", ""), "url": url, "source": src, "bc_match": row.get("barcode_matched", ""), "ts": int(time.time())}
        for k in ("page_url", "size_matched", "notes"):
            if row.get(k): rec[k] = row[k][:300]
        if it:
            rec.update({"name": it.get("name", ""), "size": it.get("size", ""), "bc": str(it.get("barcode") or "")})
        old = idx.get(pid) or {}
        if pid in won and old.get("url") != url:
            if not any(a.get("url") == url for a in old.get("alt", [])):
                old.setdefault("alt", []).append({"url": url, "source": src, "n": rec["n"], "why": "उसी सामान की पहली ठीक फोटो पहले से"})
            continue
        if not force and old.get("url") == url and (old.get("ok") or old.get("why")) and not (pid in jaanch):
            skip += 1; continue
        f = os.path.join(out, "web", pid + ".jpg")
        if not re.fullmatch(r"[A-Za-z0-9_-]{2,60}", pid):
            continue  # अजीब id = फ़ाइल-नाम में गड़बड़ नहीं
        if not it:
            rec.update(ok=False, why="ऐप में यह सामान नहीं")
        elif is_tob(it):
            rec = {"ok": False, "why": "⛔ तम्बाकू — कभी नहीं", "ts": rec["ts"]}
            if os.path.exists(f): os.remove(f)  # तम्बाकू की फोटो शाखा में भी न रहे
        elif not urls:
            rec.update(ok=False, why="फोटो का लिंक नहीं" + (f" ({url})" if url else ""))
        else:
            jpg = None; why2 = ""; w = h = 0
            for u in urls:
                kd = kind(u, it); rec.update(url=u, kind=kd)
                if SHOPS.search(urllib.parse.urlsplit(u).netloc or "") and not shops:
                    why2 = "दूसरी दुकान/प्लेटफ़ॉर्म की फोटो — नियम 08-12 से नहीं"; continue
                if kd == "shop" and not shops:
                    why2 = "दूसरी दुकान की फोटो (" + (src or urllib.parse.urlsplit(u).hostname or "")[:40] + ") — नियम 08-12: सिर्फ़ कंपनी/OFF"; continue
                data, why = get(u)
                jpg, w, h, why2 = to_jpg(data) if data else (None, 0, 0, why)
                if jpg:
                    if is_off(u, src):
                        rec["credit"] = "फोटो: Open Food Facts (CC BY-SA)"; rec["license"] = "CC BY-SA 3.0 — Open Food Facts contributors"
                    break
            if jpg:
                open(f, "wb").write(jpg)
                rec.update(ok=True, why="", w=w, h=h, kb=round(len(jpg) / 1024, 1))
            else:
                rec.update(ok=False, why=why2 or "डाउनलोड नहीं हुई", w=w, h=h)
        j = jaanch.get(pid)
        if rec.get("ok") and j and (not j.get("url") or j.get("url") == url):
            rec.update(ok=False, why=j.get("why") or "आँख से जाँच में नहीं चली", manual=1)
        if old.get("ok") and not rec.get("ok") and old.get("url") != url and not old.get("manual"):
            old.setdefault("alt", []).append({"url": url, "source": src, "n": rec["n"], "why": rec.get("why", "")})
            won.add(pid); bad += 1; continue  # पुरानी ठीक फोटो पर नई ख़राब लाइन न चढ़े
        idx[pid] = rec
        if rec.get("ok") or rec.get("manual"): won.add(pid)
        if rec.get("ok"): got += 1
        else: bad += 1
        print(f"{'✅' if rec.get('ok') else '✖'} {pid} {rec.get('name', '')[:30]} {rec.get('why', '')}", flush=True)
        time.sleep(0.5)
    # 📝 आँख वाली जाँच पुराने (छोड़े गए) रिकॉर्ड पर भी लगे
    for pid, j in jaanch.items():
        r = idx.get(pid)
        if r and r.get("ok") and (not j.get("url") or j.get("url") == r.get("url")):
            r.update(ok=False, why=j.get("why") or "आँख से जाँच में नहीं चली", manual=1)
    json.dump(idx, open(idx_p, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"✅ पूरा: {len(rows)} लाइन · नई ठीक {got} · नहीं {bad} · पहले से {skip} · कुल ठीक {sum(1 for v in idx.values() if v.get('ok'))}")


if __name__ == "__main__":
    main()
