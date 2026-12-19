#!/usr/bin/env python3
"""🖼️ ऑनलाइन ऑर्डर पेज की फोटो-गैलरी (14-12-2026 रात, विक्रम जी का पक्का फ़ैसला)

1. ऐप में सिर्फ़ 1 मुख्य फोटो (web/p, ≤20 KB) — यह स्क्रिप्ट उसे कभी नहीं छूती।
2. ऑर्डर पेज पर हर सामान की 4-5 फोटो: docs/photo-links*.csv + docs/photo-links/*.csv के हर page_url/backup_page_url (और image_url/backup_image_url) से
   gallery / JSON-LD / og:image की सारी फोटो → <out>/g/<product_id>_1.jpg … _5.jpg (हर एक ≤40 KB, सफ़ेद पृष्ठभूमि)।
3. पहले BigBasket, JioMart, StarQuik, कंपनी की साइट; Amazon/Flipkart/Blinkit सिर्फ़ जब और न मिले (5 से कम)।
   हर पेज के बीच 2-3 सेकंड रुको, 3 बार कोशिश, रुकावट हो तो छोड़कर index में लिखो (blocked)।
4. अपने-आप छोड़ो: 300px से छोटी, एक जैसी दोहरी फोटो (dHash), लोगो/बैनर जैसे नाम, ⛔ तम्बाकू।
   दाम/ऑफ़र/दुकान का लोगो/वॉटरमार्क/दूसरा सामान = आँख से जाँच → docs/gallery-jaanch.json {id: {urls: {url: कारण}}}
   (वह लिंक फिर कभी नहीं उतरता) या {id: {skip: 1, why}}।
5. पुरानी फोटो कभी नहीं मिटती — नई फोटो अगले खाली नंबर पर; index.json में हर फ़ाइल का स्रोत।
सिर्फ़ GitHub Actions में (workflow gallery.yml) → शाखा foto-gallery। विक्रम जी की हाँ के बाद ही Claude web/order/g में लगाता है।
उपयोग: python3 scripts/gallery_photos.py <रिपो> <foto-gallery फ़ोल्डर> [--limit 50] [--offset 0] [--ids a,b] [--off]  (--off = बिना लिंक वाले बारकोड-सामान Open Food Facts से, 19-12)
"""
import hashlib, io, json, os, re, sys, time, random, urllib.parse

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import link_photos  # noqa: E402
from link_photos import get, read_rows, load_items, is_tob, jl, IMG_META  # noqa: E402
link_photos.GET_TIMEOUT = 20  # 3 कोशिशें वही, बस अटकी साइट पर कम इंतज़ार

PER = 3  # 📜 15-12 पक्का नियम (विक्रम जी): ऑनलाइन सिर्फ़ 1-2 फोटो (आगे + पीछे) — यहाँ चुनने लायक 3 उम्मीदवार ही रखते हैं, ताकि शाखा भी हल्की रहे
MIN_SIDE = 300
MAX_KB = 40
BIG = 800
PRIO = [r"bigbasket|bbassets", r"jiomart", r"starquik", r"__company__"]
LAST = re.compile(r"amazon|amzn|flipkart|flixcart|rukminim|blinkit|grofers", re.I)
COMPANY = re.compile(r"(^|\.)(amul\.com|amul\.coop|banasdairy\.coop|bikaji\.com|haldirams\.com|britannia\.co\.in|parleproducts\.com|"
                     r"nestle\.in|everestspices\.com|domsindia\.com|tataconsumer\.com|dabur\.com|cadbury\.co\.in|coca-colaindia\.com)$", re.I)
JUNK = re.compile(r"logo|favicon|placeholder|default[-_]?image|sprite|banner|icon|badge|offer|sale|promo|payment|app[-_]?store|play[-_]?store", re.I)
STOP = {"pack", "pouch", "gram", "grams", "carton", "bottle", "premium", "quality", "box", "with", "free", "pieces", "jar", "retail", "old", "plain"}
HTML = "text/html,application/xhtml+xml,*/*;q=0.8"


def host(u):
    return (urllib.parse.urlsplit(u).hostname or "").lower()


def rank(u):
    h = host(u)
    if LAST.search(h):
        return 9
    for k, p in enumerate(PRIO):
        if p == "__company__":
            if COMPANY.search(h):
                return k
        elif re.search(p, h):
            return k
    return 5


def pause():
    time.sleep(5 + random.random())  # 15-12 विक्रम जी: हर साइट पर 5 सेकंड रुककर


def bb_cdn(page):
    """BigBasket पेज 403 देता है (14-12): पेज की जगह उसकी फोटो सीधे bbassets CDN से (विक्रम जी 15-12) — pd नंबर लिंक में है।"""
    m = re.search(r"bigbasket\.com/pd/(\d+)/([^/?#]+)", page)
    if not m:
        return []
    pd, slug = m.groups()
    return [f"https://www.bbassets.com/media/uploads/p/l/{pd}_{k}-{slug}.jpg" for k in (1, 2, 3)] + \
           [f"https://www.bbassets.com/media/uploads/p/l/{pd}_{k}.jpg" for k in (1, 2)]


def off_imgs(bc):
    """Open Food Facts (बारकोड से): सामने की फोटो + बाकी असली फोटो (पीछे/सामग्री वाली भी) — जब दुकानों से कम मिलें।"""
    if not re.fullmatch(r"\d{8,14}", bc or ""):
        return []
    data, _ = get(f"https://world.openfoodfacts.org/api/v2/product/{bc}.json?fields=selected_images,images", accept="application/json")
    if not data:
        return []
    try:
        p = json.loads(data).get("product") or {}
    except Exception:
        return []
    out = []
    fr = ((p.get("selected_images") or {}).get("front") or {}).get("display") or {}
    out += [u for u in fr.values()][:1]
    path = "/".join([bc[0:3], bc[3:6], bc[6:9], bc[9:]]) if len(bc) > 8 else bc
    for k in sorted((k for k in (p.get("images") or {}) if k.isdigit()), key=int)[:4]:
        out.append(f"https://images.openfoodfacts.org/images/products/{path}/{k}.jpg")
    return out


def gallery_links(page, name=""):
    """पेज की HTML → (प्रोडक्ट-गैलरी के फोटो-लिंक, कारण)। og/twitter/JSON-LD + दुकान के हिसाब से gallery।"""
    data, why = get(page, accept=HTML)
    if not data:
        return [], why or "पेज नहीं खुला"
    html = data[:4_000_000].decode("utf-8", "ignore")
    if re.search(r"captcha|access denied|are you a robot|cf-chl|px-captcha", html[:20000], re.I) and len(html) < 60000:
        return [], "रुकावट (captcha/access denied)"
    h = host(page); found = []
    # JSON-LD Product image (सूची भी)
    for blk in re.findall(r'<script[^>]+application/ld\+json[^>]*>(.*?)</script>', html, re.I | re.S):
        for m in re.findall(r'"image"\s*:\s*(\[[^\]]*\]|"[^"]+"|\{[^}]*\})', blk):
            found += [x for x in re.findall(r'"([^"]+)"', m) if re.match(r"(https?:)?/", x)]
    for pat in IMG_META:
        found += re.findall(pat, html, re.I)
    # WooCommerce gallery (domsindia आदि)
    found += re.findall(r'data-large_image=["\']([^"\']+)', html, re.I)
    found += re.findall(r'woocommerce-product-gallery__image[^>]*>\s*<a[^>]+href=["\']([^"\']+)', html, re.I)
    if "bigbasket" in h:
        pid = (re.search(r"/pd/(\d+)", page) or [None, ""])[1]
        if pid:
            found += re.findall(r'(https://www\.bbassets\.com/media/uploads/p/(?:l|xl|xxl)/' + pid + r'[^"\'\s\\]+)', html)
    if "jiomart" in h:
        pid = (re.search(r"/(\d{6,})(?:[/?#]|$)", page) or [None, ""])[1]
        for u in re.findall(r'(https://www\.jiomart\.com/images/product/original/[^"\'\s\\]+\.(?:jpe?g|png|webp))', html, re.I):
            if not pid or pid in u:
                found.append(u)
    if "amazon" in h:
        found += re.findall(r'"hiRes"\s*:\s*"(https://[^"]+)"', html)
        found += re.findall(r'"large"\s*:\s*"(https://m\.media-amazon\.com/[^"]+)"', html)
    # Shopify: /products/<handle>.json में सारी फोटो
    if "/products/" in page and re.search(r"cdn\.shopify\.com|Shopify\.shop|shopify", html[:200000], re.I):
        pause()
        j, _ = get(page.split("?")[0].split("#")[0].rstrip("/") + ".json", accept="application/json")
        try:
            found += [x.get("src") for x in json.loads(j.decode("utf-8", "ignore"))["product"]["images"] if x.get("src")]
        except Exception:
            pass
    # 14-12: पेज JS से फोटो भरता हो तो — <img> src/data-src/srcset/zoom में वही फोटो जिसके फ़ाइल-नाम में सामान के नाम के 2+ शब्द हों
    toks = [t for t in re.findall(r"[a-z]{4,}", name.lower()) if t not in STOP]
    if len(found) < 3 and len(toks) >= 2:
        for u in re.findall(r'(?:src|data-src|data-lazy-src|data-zoom-image|data-original|href|srcset)=["\']([^"\'\s]+\.(?:jpe?g|png|webp)[^"\'\s]*)', html, re.I):
            fn = urllib.parse.unquote(urllib.parse.urlsplit(u).path.rsplit("/", 1)[-1]).lower()
            if sum(t in fn for t in toks) >= 2:
                found.append(u)
    out = []
    for u in found:
        u = u.replace("&amp;", "&").replace("\\/", "/").replace("\\u002F", "/").strip()
        u = urllib.parse.urljoin(page, u)
        if u.startswith("//"):
            u = "https:" + u
        if re.match(r"https?://", u) and not JUNK.search(urllib.parse.urlsplit(u).path) and u not in out:
            out.append(u)
    return out[:12], ("" if out else "पेज पर गैलरी-फोटो नहीं मिली")


def dhash(im):
    g = im.convert("L").resize((9, 8))
    px = list(g.tobytes())
    return sum(1 << i for i in range(64) if px[(i // 8) * 9 + i % 8] > px[(i // 8) * 9 + i % 8 + 1])


def same(a, b):
    return bin(a ^ b).count("1") <= 6


def ready(data, cover=False):
    """फोटो → (≤40 KB JPEG, w, h, dhash, कारण): पारदर्शी → सफ़ेद, किनारे का खाली हिस्सा काटो, 800px वर्ग में बीच में।
    cover=True (18-12, रसोई की डिश): सफ़ेद भराई नहीं — फोटो के बीच का वर्ग।"""
    from PIL import Image, ImageChops
    try:
        im = Image.open(io.BytesIO(data)); im.load()
    except Exception:
        return None, 0, 0, 0, "फोटो नहीं खुली"
    w, h = im.size
    if min(w, h) < MIN_SIDE:
        return None, w, h, 0, f"{MIN_SIDE}px से छोटी ({w}×{h})"
    im = im.convert("RGBA")
    bg = Image.new("RGB", im.size, (255, 255, 255)); bg.paste(im, mask=im.split()[3]); im = bg
    diff = ImageChops.difference(im, Image.new("RGB", im.size, (255, 255, 255))).convert("L").point(lambda v: 255 if v > 18 else 0)
    bb = diff.getbbox()
    if cover:
        side = min(im.size)
        sq = im.crop(((im.width - side) // 2, (im.height - side) // 2, (im.width - side) // 2 + side, (im.height - side) // 2 + side))
        bb = None
    if bb:
        im = im.crop(bb)
    if not cover:
        side = int(max(im.size) * 1.06)
        sq = Image.new("RGB", (side, side), (255, 255, 255)); sq.paste(im, ((side - im.width) // 2, (side - im.height) // 2))
    dh = dhash(sq)
    for px in (BIG, 680, 560, 480):
        t = sq.resize((px, px), Image.LANCZOS) if side > px else sq
        for q in (82, 74, 66, 58, 50):
            b = io.BytesIO(); t.save(b, "JPEG", quality=q, optimize=True, progressive=True)
            if b.tell() <= MAX_KB * 1024:
                return b.getvalue(), w, h, dh, ""
    return None, w, h, dh, f"{MAX_KB} KB में नहीं आई"


def main():
    a = sys.argv[1:]
    repo, out = a[0], a[1]
    opt = lambda k, d: a[a.index(k) + 1] if k in a and a.index(k) + 1 < len(a) else d
    limit, offset = int(opt("--limit", "50")), int(opt("--offset", "0"))
    only = [x for x in opt("--ids", "").split(",") if x]
    gdir = os.path.join(out, "g"); os.makedirs(gdir, exist_ok=True)
    idx_p = os.path.join(gdir, "index.json")
    idx = jl(idx_p)
    jaanch = jl(os.path.join(repo, "docs/gallery-jaanch.json"))
    items = load_items(repo)
    order, links = [], {}
    for r in read_rows(repo):
        pid = r.get("product_id", "")
        if pid not in items:
            continue
        L = links.setdefault(pid, {"img": [], "page": []})
        if pid not in order:
            order.append(pid)
        for u in (r.get("image_url", ""), r.get("backup_image_url", ""), r.get("url", "")):
            if re.match(r"https?://", u) and u not in L["img"]:
                L["img"].append(u)
        for pu in (r.get("page_url", ""), r.get("backup_page_url", "")):
            if re.match(r"https?://", pu) and pu not in L["page"]:
                L["page"].append(pu)
    pids = [p for p in order if links[p]["img"] or links[p]["page"]]
    offm = "--off" in a  # 19-12 फोटो-घर (विक्रम जी: "GitHub और फोटो लाए"): बिना लिंक वाले बारकोड-सामान भी — Open Food Facts से (बारकोड = वही सामान)
    if offm and not only:
        pids = [p for p in sorted(items) if re.fullmatch(r"b\d{8,14}", p) and not is_tob(items[p])
                and len([f for f in (idx.get(p) or {}).get("files", []) if os.path.exists(os.path.join(gdir, f["f"]))]) < PER]
    pids = only or pids[offset:offset + limit]
    again = "--again" in a  # 15-12: जो पहले रुके (HTTP 429/403, समय ख़त्म) उन्हें दोबारा आज़माओ
    for p in pids:
        links.setdefault(p, {"img": [], "page": []})
    print(f"🖼️ {len(pids)} सामान (कुल लिंक वाले {len([p for p in order if links[p]['img'] or links[p]['page']])})")
    for n, pid in enumerate(pids, 1):
        it = items.get(pid, {})
        rec = idx.get(pid) or {"name": it.get("name", ""), "files": [], "pages": {}, "rej": {}}
        rec["name"] = it.get("name", rec.get("name", ""))
        j = jaanch.get(pid) or {}
        if is_tob(it):
            rec.update(files=[], why="⛔ तम्बाकू — कभी नहीं")
            for f in os.listdir(gdir):
                if f.startswith(pid + "_"):
                    os.remove(os.path.join(gdir, f))
            idx[pid] = rec; continue
        if j.get("skip"):
            rec["why"] = j.get("why") or "छोड़ा"; idx[pid] = rec; continue
        bad = j.get("urls", {})
        if again:
            rec["rej"] = {u: w for u, w in rec.get("rej", {}).items() if not re.match(r"HTTP|URLError|timed out|Remote|Connection", w)}
        have = [f for f in rec["files"] if os.path.exists(os.path.join(gdir, f["f"]))]
        rec["files"] = have
        done_urls = {f["url"] for f in have} | set(rec.get("rej", {}))
        hashes = [int(f["dh"], 16) for f in have if f.get("dh")]
        # उम्मीदवार: सीधे लिंक + हर पेज की गैलरी — पहले BigBasket/JioMart/StarQuik/कंपनी, आख़िर में Amazon/Flipkart/Blinkit
        cands = [(rank(u), u, "") for u in links[pid]["img"]]
        pages = sorted(links[pid]["page"], key=rank)
        for pg in pages:
            if len(have) >= PER:
                break
            if rank(pg) == 9 and len(have) + len([c for c in cands if c[0] < 9]) >= PER:
                rec["pages"][pg] = "छोड़ा — दूसरी जगह से काफ़ी फोटो"; continue
            pause()
            gl, why = gallery_links(pg, it.get("name", ""))
            rec["pages"][pg] = why or f"{len(gl)} फोटो-लिंक"
            cands += [(rank(pg), u, pg) for u in gl]
        # BigBasket: पेज रुके तो उसकी फोटो सीधे CDN से; फिर भी कम हों तो Open Food Facts
        for pg in pages:
            if "bigbasket" in pg and not re.search(r"\d+ फोटो-लिंक", rec["pages"].get(pg, "")):
                cands += [(0, u, pg) for u in bb_cdn(pg)]
        if len(have) + len(cands) < (PER if offm else 2):
            bc = str(it.get("bc") or it.get("barcode") or (pid[1:] if re.fullmatch(r"b\d{8,14}", pid) else ""))
            pause()
            cands += [(8, u, f"https://world.openfoodfacts.org/product/{bc}") for u in off_imgs(bc)]
        cands.sort(key=lambda c: c[0])
        for _, u, pg in cands:
            if len(have) >= PER:
                break
            if u in done_urls or u in bad:
                continue
            done_urls.add(u)
            pause()
            data, why = get(u)
            if not data:
                rec["rej"][u] = why; continue
            jpg, w, h, dh, why = ready(data)
            if not jpg:
                rec["rej"][u] = why; continue
            if any(same(dh, x) for x in hashes):
                rec["rej"][u] = "दोहरी फोटो"; continue
            k = 1
            while os.path.exists(os.path.join(gdir, f"{pid}_{k}.jpg")):
                k += 1
            fn = f"{pid}_{k}.jpg"
            open(os.path.join(gdir, fn), "wb").write(jpg)
            hashes.append(dh)
            have.append({"f": fn, "url": u, "page": pg, "host": host(pg or u), "w": w, "h": h, "kb": round(len(jpg) / 1024, 1),
                         "dh": format(dh, "016x"), "sha": hashlib.sha1(jpg).hexdigest()[:8], "ts": int(time.time())})
        if not have and not any("openfoodfacts" in (pg or "") for _, _, pg in cands):  # 15-12: बाकी सब रुका तो Open Food Facts
            bc = str(it.get("bc") or it.get("barcode") or (pid[1:] if re.fullmatch(r"b\d{8,14}", pid) else ""))
            if bc:
                pause()
                for u in off_imgs(bc):
                    if len(have) >= PER or u in done_urls or u in bad:
                        continue
                    done_urls.add(u); pause()
                    data, why = get(u)
                    jpg, w, h, dh, why2 = ready(data) if data else (None, 0, 0, 0, why)
                    if not jpg:
                        rec["rej"][u] = why2; continue
                    k = 1
                    while os.path.exists(os.path.join(gdir, f"{pid}_{k}.jpg")):
                        k += 1
                    fn = f"{pid}_{k}.jpg"; open(os.path.join(gdir, fn), "wb").write(jpg); hashes.append(dh)
                    have.append({"f": fn, "url": u, "page": f"https://world.openfoodfacts.org/product/{bc}", "host": "world.openfoodfacts.org", "w": w, "h": h,
                                 "kb": round(len(jpg) / 1024, 1), "dh": format(dh, "016x"), "sha": hashlib.sha1(jpg).hexdigest()[:8], "ts": int(time.time())})
        rec["files"] = have
        rec["why"] = "" if have else "कोई फोटो नहीं मिली"
        idx[pid] = rec
        print(f"{'✅' if have else '✖'} {n:>3} {pid} {rec['name'][:34]} · {len(have)} फोटो · " +
              " | ".join(f"{host(p)}: {v}" for p, v in rec["pages"].items())[:300])
        json.dump(idx, open(idx_p, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    tot = sum(os.path.getsize(os.path.join(gdir, f)) for f in os.listdir(gdir) if f.endswith(".jpg"))
    nf = len([f for f in os.listdir(gdir) if f.endswith(".jpg")])
    print(f"✅ पूरा: {nf} फोटो · {tot / 1048576:.1f} MB · फोटो वाले सामान {sum(1 for v in idx.values() if v.get('files'))}")


def extra_items(repo):
    """18-12 (विक्रम जी, 145 वाली फ़ाइल): फ़ोन पर बने सामान (web/order/rates.json, रिपो की खेप में नहीं) और
    रसोई की डिश (web/order/rasoi.json) — इनकी भी CSV फोटो उतरें। ⛔ तम्बाकू वैसे भी इन फ़ाइलों में नहीं आता।"""
    ex = {}
    for f, key in (("web/order/rates.json", "rates"), ("web/order/rasoi.json", "rasoi")):
        try:
            for x in json.load(open(os.path.join(repo, f), encoding="utf-8")).get("items", []):
                if x.get("id"):
                    ex[x["id"]] = {"id": x["id"], "name": x.get("n", ""), "hi": x.get("hi", ""), "_" + key: 1}
        except Exception:
            pass
    return ex


def csv_mode(repo, out, name):
    """📎 15-12 (विक्रम जी, Perplexity-01/02): सिर्फ़ इस एक CSV के लिंक — notes की शुरुआत OK-MAIN / GALLERY-ONLY / CHECK-VS-OLD (P05, पुरानी फोटो से मिलान) वाली पंक्तियाँ।
    HOLD या खाली image_url = कुछ नहीं। आगे की फोटो: image_url (न चले तो notes का दूसरा openfoodfacts लिंक, फिर पेज)।
    notes में BACK=<लिंक> = पीछे की फोटो। हर सामान पर ज़्यादा से ज़्यादा 2 नई फोटो (आगे + पीछे), पहले वाली फोटो वैसी ही रहती हैं।
    index.json में हर नई फ़ाइल पर kind (front/back), csv, tag (OK-MAIN/GALLERY-ONLY) — लगाना विक्रम जी की हाँ के बाद।"""
    gdir = os.path.join(out, "g"); os.makedirs(gdir, exist_ok=True)
    idx_p = os.path.join(gdir, "index.json")
    idx = jl(idx_p)
    items = {**extra_items(repo), **load_items(repo)}
    rows = [r for r in read_rows(repo) if r["_csv"] == name]
    if not rows:
        print(f"✖ {name} नहीं मिली"); return
    for n, r in enumerate(rows, 1):
        pid, notes, img = r.get("product_id", ""), r.get("notes", ""), r.get("image_url", "")
        tag = notes.split("|")[0].strip().split(" ")[0].upper()
        if tag not in ("OK-MAIN", "GALLERY-ONLY", "CHECK-VS-OLD") or not re.match(r"https?://", img):
            continue
        it = items.get(pid)
        if not it:
            print(f"✖ {n:>3} {pid} ऐप में नहीं"); continue
        if is_tob(it):
            print(f"⛔ {pid} तम्बाकू — कभी नहीं"); continue
        rec = idx.get(pid) or {"name": it.get("name", ""), "files": [], "pages": {}, "rej": {}}
        rec.setdefault("rej", {}); rec.setdefault("pages", {})
        have = [f for f in rec.get("files", []) if os.path.exists(os.path.join(gdir, f["f"]))]
        hashes = [int(f["dh"], 16) for f in have if f.get("dh")]
        back = re.findall(r"BACK=(https?://\S+)", notes)
        # notes के बाकी लिंक (दूसरा openfoodfacts / "backup image <लिंक>") = बैकअप — पहला न चले तभी
        offs = [u.rstrip(").,;") for u in re.findall(r"https?://\S+", notes) if u not in back]
        page = r.get("page_url", "")
        got = []
        for kind, urls in (("front", [img, r.get("backup_image_url", "")] + offs), ("back", back[:1])):
            urls = [u for u in urls if re.match(r"https?://", u)]
            if kind == "front":  # पेज की पहली फोटो: page_url, फिर backup_page_url (DEEP229, विक्रम जी 15-12)
                urls += [("PAGE", pu) for pu in dict.fromkeys((page, r.get("backup_page_url", ""))) if re.match(r"https?://", pu)]
            for u in urls:
                pg = page
                if isinstance(u, tuple):
                    pg = u[1]
                    pause(); gl, why = gallery_links(pg, it.get("name", "")); rec["pages"][pg] = why or f"{len(gl)} फोटो-लिंक"
                    if not gl:
                        rec.setdefault("csvrej", {})[pg] = why or "पेज पर फोटो नहीं"; continue
                    u = gl[0]
                old = next((f for f in have if f["url"] == u), None)
                if old:
                    old.update(kind=kind, csv=name, tag=tag); got.append(kind); break
                pause()
                data, why = get(u)
                if not data:
                    rec["rej"][u] = why; rec.setdefault("csvrej", {})[u] = why; continue
                jpg, w, h, dh, why = ready(data, cover=bool(it.get("_rasoi")))
                if not jpg:
                    rec["rej"][u] = why; rec.setdefault("csvrej", {})[u] = why; continue
                if any(same(dh, x) for x in hashes):
                    rec["rej"][u] = "दोहरी फोटो (पहले से है)"; rec.setdefault("csvrej", {})[u] = "दोहरी फोटो (पहले से है)"; continue
                k = 1
                while os.path.exists(os.path.join(gdir, f"{pid}_{k}.jpg")):
                    k += 1
                fn = f"{pid}_{k}.jpg"
                open(os.path.join(gdir, fn), "wb").write(jpg); hashes.append(dh)
                have.append({"f": fn, "url": u, "page": pg, "host": host(pg or u), "w": w, "h": h, "kb": round(len(jpg) / 1024, 1),
                             "dh": format(dh, "016x"), "sha": hashlib.sha1(jpg).hexdigest()[:8], "ts": int(time.time()),
                             "kind": kind, "csv": name, "tag": tag})
                got.append(kind); break
        if not got:
            rec.setdefault("csvrej", {})["_"] = f"{name}: कोई फोटो नहीं"
        rec["files"] = have; rec["why"] = "" if have else "कोई फोटो नहीं मिली"
        idx[pid] = rec
        print(f"{'✅' if got else '✖'} {n:>3} {pid} {rec['name'][:34]} · {tag} · नई: {','.join(got) or '—'}")
        json.dump(idx, open(idx_p, "w", encoding="utf-8"), ensure_ascii=False, indent=1)


if __name__ == "__main__":
    if "--csv" in sys.argv:
        a = sys.argv
        for c in a[a.index("--csv") + 1].split(","):  # कई CSV कॉमा से
            csv_mode(a[1], a[2], c)
    else:
        main()
