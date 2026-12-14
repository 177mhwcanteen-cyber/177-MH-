#!/usr/bin/env python3
"""🌐 लिंक से सामान की फोटो → शाखा foto-web (14-12-2026, विक्रम जी: "ऑनलाइन पेज + ऐप के लिए अच्छी फोटो इंटरनेट से, पूरा अपने-आप")

सिर्फ़ GitHub Actions में चलता है (workflow .github/workflows/photo-link.yml) — docs/photo-links.csv बदलते ही।
CSV कॉलम: number,product_id,url,source,barcode_matched — या (14-12 ChatGPT सूची) number,product_id,product_name,pack_size,
image_url,backup_image_url,page_url,source,barcode_matched,size_matched,notes (image_url न चले तो backup_image_url)
हर url से फोटो उतारता है (ब्राउज़र जैसा User-Agent, 3 बार कोशिश), असली फ़ाइल `web/<product_id>.jpg` + `web/index.json`
{id: {url, source, ok, why, w, h, kb, ts, ...}} शाखा foto-web में रखता है।
⛔ web/p को कभी नहीं छूता — Claude जाँच-शीट (scripts/photo_pick.py) बनाकर विक्रम जी को दिखाता है, उनकी "हाँ" के बाद ही web/p।
अपने-आप ok:false: 200px से छोटी · फोटो न खुले · ऐप में ऐसा सामान नहीं · ⛔ तम्बाकू।
14-12 (विक्रम जी के दूसरे/तीसरे संदेश): docs/photo-links*.csv सारी फ़ाइलें, हर अलग लिंक एक उम्मीदवार (`cands`) —
web/<id>.<ext> (पहला), web/<id>-2.<ext>… (बाकी); jpg/png/webp अपने ext से। हर उम्मीदवार पर kind = off/company/shop (दुकान वाली
फोटो भी उतरती है — जाँच-शीट पर विक्रम जी तय करें)। docs/photo-jaanch.json: {id: {skip:1, why}} = उतारो ही नहीं;
{id: {urls: {url: कारण}}} = आँख से जाँच में नहीं चली।
वॉटरमार्क/गलत सामान आँख से दिखता है → Claude docs/photo-jaanch.json में {id: {url, why}} लिखता है, यह स्क्रिप्ट उसे ok:false कर देती है।
14-12 (विक्रम जी: "page_url से फोटो निकालो"): जिस सामान का सीधा फोटो-लिंक न हो या न चले, उसके page_url (दुकान-पेज) की HTML से
og:image / twitter:image / JSON-LD image निकालकर पहली 2 उतारता है (`from_page`, फ़ाइल web/<id>-p<लिंक-पहचान>.<ext>);
docs/photo-jaanch.json में {id: {pages: {page_url: कारण}}} = वह पेज मत खोलो।
Open Food Facts की फोटो पर credit = "फोटो: Open Food Facts (CC BY-SA)"।
उपयोग: python3 scripts/link_photos.py <रिपो> <foto-web फ़ोल्डर> [--force]
"""
import csv, hashlib, io, json, os, re, sys, time, glob, urllib.request, urllib.error, urllib.parse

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


GET_TIMEOUT = 40  # गैलरी 20 करती है (धीमी साइटें पूरा दौर न खा जाएँ)


def get(url, tries=3, accept="image/avif,image/webp,image/apng,image/*,*/*;q=0.8", timeout=None):
    """(bytes, कारण) — ब्राउज़र जैसा, 3 बार"""
    host = urllib.parse.urlsplit(url)
    hdr = {"User-Agent": UA, "Accept": accept, "Accept-Language": "en-IN,en;q=0.9,hi;q=0.8",
           "Referer": f"{host.scheme}://{host.netloc}/"}
    why = "डाउनलोड नहीं हुई"
    for k in range(tries):
        try:
            r = urllib.request.urlopen(urllib.request.Request(url, headers=hdr), timeout=timeout or GET_TIMEOUT)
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


IMG_META = [r'<meta[^>]+(?:property|name)=["\'](?:og:image(?::secure_url|:url)?|twitter:image(?::src)?)["\'][^>]*content=["\']([^"\']+)',
            r'<meta[^>]+content=["\']([^"\']+)["\'][^>]*(?:property|name)=["\'](?:og:image(?::secure_url|:url)?|twitter:image(?::src)?)["\']',
            r'<link[^>]+rel=["\']image_src["\'][^>]*href=["\']([^"\']+)']


def page_imgs(page):
    """14-12 (विक्रम जी: "page_url से फोटो निकालो"): दुकान-पेज की HTML → प्रोडक्ट-फोटो के लिंक (og:image, twitter:image,
    JSON-LD "image", image_src) — क्रम से, बिना दोहराव। (लिंक, कारण)"""
    data, why = get(page, accept="text/html,application/xhtml+xml,*/*;q=0.8")
    if not data:
        return [], why
    html = data[:3_000_000].decode("utf-8", "ignore")
    found = []
    for pat in IMG_META:
        found += re.findall(pat, html, re.I)
    for blk in re.findall(r'<script[^>]+application/ld\+json[^>]*>(.*?)</script>', html, re.I | re.S):
        for m in re.findall(r'"image"\s*:\s*(\[[^\]]*\]|"[^"]+")', blk):
            found += re.findall(r'"(https?:[^"]+)"', m)
    out = []
    for u in found:
        u = u.replace("&amp;", "&").replace("\\/", "/").strip()
        u = urllib.parse.urljoin(page, u)
        if re.match(r"https?://", u) and not re.search(r"logo|favicon|placeholder|default[-_]?image|sprite", u, re.I) and u not in out:
            out.append(u)
    return out[:6], ("" if out else "पेज पर फोटो का लिंक नहीं मिला")


EXT = {"JPEG": "jpg", "PNG": "png", "WEBP": "webp"}


def to_file(data):
    """असली फ़ाइल जैसी है वैसी (jpg/png/webp अपने ext से; बाकी → jpg) → (bytes, ext, w, h, कारण)"""
    from PIL import Image
    try:
        im = Image.open(io.BytesIO(data)); fmt = im.format; im.load()
    except Exception:
        return None, "", 0, 0, "फोटो नहीं खुली (HTML/टूटी फ़ाइल?)"
    w, h = im.size
    if min(w, h) < MIN_SIDE:
        return None, "", w, h, f"{MIN_SIDE}px से छोटी ({w}×{h})"
    if fmt in EXT:
        return data, EXT[fmt], w, h, ""
    j, w, h, why = to_jpg(data)
    return j, "jpg", w, h, why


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


def read_rows(repo):
    """docs/photo-links*.csv — सारी फ़ाइलें (विक्रम जी 14-12: "दोनों पर काम करना है")"""
    rows = []
    for f in sorted(glob.glob(os.path.join(repo, "docs/photo-links*.csv")) + glob.glob(os.path.join(repo, "docs/photo-links/*.csv"))):
        for r in csv.DictReader(open(f, encoding="utf-8-sig", newline="")):
            r = {(k or "").strip().lower(): (v or "").strip() for k, v in r.items()}
            r["_csv"] = os.path.basename(f); rows.append(r)
    return rows


def main():
    repo, out = sys.argv[1], sys.argv[2]
    force = "--force" in sys.argv
    jaanch = jl(os.path.join(repo, "docs/photo-jaanch.json"))
    os.makedirs(os.path.join(out, "web"), exist_ok=True)
    idx_p = os.path.join(out, "web", "index.json")
    old_idx = jl(idx_p)
    rows = read_rows(repo)
    if not rows:
        print("ℹ docs/photo-links*.csv नहीं — कुछ नहीं"); return
    items = load_items(repo)
    # एक ही नंबर+नाम की लाइन दूसरी फ़ाइल में ऐप वाले id से हो तो वही id (फ़ाइल नहीं बदलते)
    known = {(r.get("number"), r.get("product_name", "").upper()): r["product_id"] for r in rows if r.get("product_id") in items}
    groups = {}
    for r in rows:
        pid = r.get("product_id", "")
        if pid and pid not in items:
            alt = known.get((r.get("number"), r.get("product_name", "").upper()))
            if alt:
                r["_alias"] = pid; pid = alt
        if not pid:
            continue
        g = groups.setdefault(pid, {"rows": [], "urls": [], "pages": []})
        g["rows"].append(r)
        for pu in (r.get("page_url", ""), r.get("backup_page_url", "")):
            if re.match(r"https?://", pu, re.I) and pu not in [x[0] for x in g["pages"]]:
                g["pages"].append((pu, r))
        for u in (r.get("image_url", ""), r.get("backup_image_url", ""), r.get("url", "")):
            if re.match(r"https?://", u, re.I) and u not in [x[0] for x in g["urls"]]:
                g["urls"].append((u, r))
    idx = {}
    got = bad = 0
    for pid, g in groups.items():
        it = items.get(pid)
        r0 = g["rows"][0]
        rec = {"n": ",".join(sorted({r.get("number", "") for r in g["rows"]})), "name": (it or {}).get("name", r0.get("product_name", "")),
               "size": (it or {}).get("size", ""), "bc": str((it or {}).get("barcode") or ""), "ts": int(time.time()), "ok": False, "why": "", "cands": []}
        if any(r.get("_alias") for r in g["rows"]):
            rec["alias"] = sorted({r["_alias"] for r in g["rows"] if r.get("_alias")})
        if not re.fullmatch(r"[A-Za-z0-9_-]{2,60}", pid):
            continue
        j = jaanch.get(pid) or {}
        if not it:
            rec["why"] = "ऐप में यह सामान नहीं"
        elif is_tob(it):
            rec = {"ok": False, "why": "⛔ तम्बाकू — कभी नहीं", "ts": rec["ts"], "cands": []}
            for f in glob.glob(os.path.join(out, "web", pid + "*")): os.remove(f)
        elif j.get("skip"):
            rec["why"] = j.get("why") or "छोड़ा (विक्रम जी)"
        elif not g["urls"] and not g["pages"]:
            rec["why"] = "फोटो का लिंक नहीं"
        else:
            oldc = {c.get("url"): c for c in (old_idx.get(pid) or {}).get("cands", [])}
            todo = [(u, r, 0) for u, r in g["urls"]]
            k = -1
            pages_done = False
            while True:
                if not todo and not pages_done and g["pages"] and not any(x.get("ok") for x in rec["cands"]):
                    # 14-12 (विक्रम जी: "page_url से फोटो निकालो"): सीधा फोटो-लिंक न हो/न चले → दुकान-पेज से (हर पेज की पहली 2 फोटो)
                    pages_done = True
                    for pu, pr in g["pages"]:
                        pj = ((jaanch.get(pid) or {}).get("pages") or {}).get(pu)
                        if pj:
                            rec.setdefault("pages", []).append({"page": pu, "why": pj, "manual": 1}); continue
                        imgs, pwhy = page_imgs(pu)
                        rec.setdefault("pages", []).append({"page": pu, "imgs": imgs, "why": pwhy})
                        for iu in imgs[:2]:
                            if iu not in [x.get("url") for x in rec["cands"]] + [x[0] for x in todo]:
                                todo.append((iu, {**pr, "source": (pr.get("source", "") or "दुकान") + " (पेज से)"}, pu))
                        time.sleep(0.4)
                if not todo:
                    break
                u, r, frompage = todo.pop(0); k += 1
                c = {"url": u, "source": r.get("source", ""), "csv": r["_csv"], "n": r.get("number", ""), "kind": kind(u, it),
                     "bc_match": r.get("barcode_matched", ""), "size_matched": r.get("size_matched", ""),
                     "page_url": r.get("page_url", ""), "notes": r.get("notes", "")[:300]}
                if frompage: c["from_page"] = frompage
                if is_off(u, c["source"]):
                    c["credit"] = "फोटो: Open Food Facts (CC BY-SA)"; c["license"] = "CC BY-SA 3.0 — Open Food Facts contributors"
                oc = oldc.get(u)
                if oc and not force and (oc.get("ok") and os.path.exists(os.path.join(out, "web", oc.get("file", ""))) or (oc.get("why") and not oc.get("retry"))):
                    c.update({kk: oc[kk] for kk in ("ok", "why", "file", "w", "h", "kb", "ts", "retry") if kk in oc})
                else:
                    data, why = get(u)
                    b, ext, w, h, why2 = to_file(data) if data else (None, "", 0, 0, why)
                    if b:
                        stem = (f"{pid}-p{hashlib.sha1(u.encode()).hexdigest()[:6]}" if frompage  # पेज से निकली: लिंक-पहचान से नाम (क्रम बदले तो भी न टकराए)
                                else pid if k == 0 else f"{pid}-{k + 1}")
                        fn = f"{stem}.{ext}"
                        for f in glob.glob(os.path.join(out, "web", stem + ".*")): os.remove(f)
                        open(os.path.join(out, "web", fn), "wb").write(b)
                        c.update(ok=True, why="", file=fn, w=w, h=h, kb=round(len(b) / 1024, 1), ts=int(time.time()))
                    else:
                        c.update(ok=False, why=why2 or why or "डाउनलोड नहीं हुई", w=w, h=h, ts=int(time.time()))
                        if why.startswith("HTTP 5") or why in ("URLError", "TimeoutError", "timeout", "RemoteDisconnected"): c["retry"] = 1
                    time.sleep(0.4)
                jm = (jaanch.get(pid) or {}).get("urls", {}).get(u) or ((jaanch.get(pid) or {}).get("why") if (jaanch.get(pid) or {}).get("url") == u else None)
                if c.get("ok") and jm:
                    c.update(ok=False, why=jm, manual=1)
                rec["cands"].append(c)
            best = next((c for c in rec["cands"] if c.get("ok")), None)
            if best:
                rec.update({kk: best.get(kk) for kk in ("url", "source", "file", "w", "h", "kb", "kind", "credit")}, ok=True, why="")
            else:
                if rec["cands"]:
                    c0 = rec["cands"][0]; rec.update(url=c0["url"], source=c0["source"], why=c0.get("why", ""))
                else:
                    pg = (rec.get("pages") or [{}])[0]; rec.update(url=pg.get("page", ""), why="पेज से: " + (pg.get("why") or "फोटो नहीं मिली"))
        idx[pid] = rec
        if rec.get("ok"): got += 1
        else: bad += 1
        nok = sum(1 for c in rec.get("cands", []) if c.get("ok"))
        print(f"{'✅' if rec.get('ok') else '✖'} {pid} {str(rec.get('name', ''))[:30]} · {nok}/{len(rec.get('cands', []))} फोटो {rec.get('why', '')}", flush=True)
    for pid, r in old_idx.items():  # पुराने रिकॉर्ड कभी न मिटें
        idx.setdefault(pid, r)
    json.dump(idx, open(idx_p, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    nf = sum(sum(1 for c in v.get("cands", []) if c.get("ok")) for v in idx.values())
    print(f"✅ पूरा: {len(rows)} लाइन ({len(groups)} सामान) · फोटो वाले सामान {got} · बिना {bad} · कुल फोटो-फ़ाइलें {nf}")


def jl(p):
    try:
        return json.load(open(p, encoding="utf-8"))
    except Exception:
        return {}


if __name__ == "__main__":
    main()
