#!/usr/bin/env python3
"""📸 फोटो-घर भरो — उम्मीदवार फोटो (19-12-2026, विक्रम जी: docs/photo-links/DUET-FOTO-GHAR-PROMPT-19-12.txt)

सिर्फ़ GitHub Actions में (fghar-khoj.yml)। बैच-फ़ाइल docs/photo-links/fghar/Bxx.json = [{id, pages:[दुकान-पेज...]}]
(पेज Claude ने खोज से चुने — वही कंपनी/सामान/साइज़)। हर पेज की प्रोडक्ट-फोटो (JioMart गैलरी, BigBasket की bbassets CDN,
Instamart/कंपनी साइट का og/JSON-LD) + बारकोड हो तो Open Food Facts → <out>/<id>/k<n>.jpg + <out>/cand.json।
foto-gallery / web/order को नहीं छूता — Claude हर फोटो आँख से देखकर ही scripts/fghar_jodo.py से जोड़ता है।

फोटो बनाना (🌟 19-12 पक्का नियम): सफ़ेद पृष्ठभूमि, पूरा पैकेट (किनारे का ख़ाली काटकर 6% हाशिया), लंबी तरफ़ 800px
(छोटी को बड़ा नहीं, 480 से कम = छोड़ो), LANCZOS + UnsharpMask(1, 55%), रंग जस-के-तस, JPEG 86 → 75 तक, ≤40 KB; फिर भी भारी = छोड़ो।
⛔ तम्बाकू कभी नहीं। दोहरी (dHash) नहीं — शाखा foto-gallery और web/order/g की फोटो से भी मिलान।
उपयोग: python3 scripts/fghar_khoj.py <repo> <out> --batch docs/photo-links/fghar/B01.json
"""
import hashlib, io, json, os, re, subprocess, sys, time, random, urllib.parse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from link_photos import load_items, is_tob, get  # noqa: E402
import link_photos  # noqa: E402
link_photos.GET_TIMEOUT = 25
from gallery_photos import gallery_links, bb_cdn, off_imgs, dhash, same, host  # noqa: E402

MAXN = 8      # हर सामान पर ज़्यादा से ज़्यादा उम्मीदवार
MIN_LONG = 480
BIG = 800
MAX_KB = 40
HTML = "text/html,application/xhtml+xml,*/*;q=0.8"


def make(data):
    from PIL import Image, ImageChops, ImageFilter
    try:
        im = Image.open(io.BytesIO(data)); im.load()
    except Exception:
        return None, 0, 0, 0, "फोटो नहीं खुली"
    w, h = im.size
    if max(w, h) < MIN_LONG:
        return None, w, h, 0, f"{MIN_LONG}px से छोटी ({w}×{h})"
    im = im.convert("RGBA")
    bg = Image.new("RGB", im.size, (255, 255, 255)); bg.paste(im, mask=im.split()[3]); im = bg
    diff = ImageChops.difference(im, Image.new("RGB", im.size, (255, 255, 255))).convert("L").point(lambda v: 255 if v > 18 else 0)
    bb = diff.getbbox()
    if bb:
        im = im.crop(bb)
    side = int(max(im.size) * 1.06)
    sq = Image.new("RGB", (side, side), (255, 255, 255)); sq.paste(im, ((side - im.width) // 2, (side - im.height) // 2))
    if side < MIN_LONG:
        return None, w, h, 0, f"सामान का हिस्सा {side}px — छोटा"
    if side > BIG:
        sq = sq.resize((BIG, BIG), Image.LANCZOS)
    sq = sq.filter(ImageFilter.UnsharpMask(radius=1, percent=55, threshold=2))
    dh = dhash(sq)
    for q in (86, 82, 78, 75):
        b = io.BytesIO(); sq.save(b, "JPEG", quality=q, optimize=True, progressive=True)
        if b.tell() <= MAX_KB * 1024:
            return b.getvalue(), w, h, dh, ""
    return None, w, h, dh, f"75 गुणवत्ता पर भी {MAX_KB} KB से भारी"


def jio_imgs(page):
    data, why = get(page, accept=HTML)
    if not data:
        return [], why or "पेज नहीं खुला"
    s = data[:3_000_000].decode("utf-8", "ignore")
    pid = (re.search(r"/(\d{6,})(?:[/?#]|$)", page) or [None, ""])[1]
    out = []
    for u in re.findall(r'(https://www\.jiomart\.com/images/product/original/[^"\'\s\\]+?\.(?:jpe?g|png|webp))', s, re.I):
        u = u.split("?")[0]
        if pid and pid not in u:
            continue
        if u not in out:
            out.append(u)
    return out, ("" if out else "पेज पर फोटो नहीं")


def pause():
    time.sleep(3 + random.random() * 2)


def known_hashes(repo):
    """foto-gallery की हर सामान की dh + web/order/g की फोटो की dh (दोहरी न आए)"""
    H = {}
    try:
        idx = json.loads(subprocess.run(["git", "-C", repo, "show", "origin/foto-gallery:g/index.json"], capture_output=True, text=True).stdout or "{}")
        for pid, rec in idx.items():
            H[pid] = [int(f["dh"], 16) for f in rec.get("files", []) if f.get("dh")]
    except Exception:
        pass
    return H


def web_hashes(repo, pid):
    from PIL import Image
    out = []
    for d, pat in (("web/order/g", pid + "_"), ("web/p", pid + ".")):
        p = os.path.join(repo, d)
        if not os.path.isdir(p):
            continue
        for f in os.listdir(p):
            if f.startswith(pat):
                try:
                    out.append(dhash(Image.open(os.path.join(p, f)).convert("RGB")))
                except Exception:
                    pass
    return out


def main():
    a = sys.argv[1:]
    repo, out = a[0], a[1]
    batch = json.load(open(os.path.join(repo, a[a.index("--batch") + 1]), encoding="utf-8"))
    items = load_items(repo)
    try:
        for x in json.load(open(os.path.join(repo, "web/order/rates.json"), encoding="utf-8")).get("items", []):
            items.setdefault(x["id"], {"id": x["id"], "name": x.get("n", ""), "tob": x.get("tob"), "secret": x.get("secret")})
    except Exception:
        pass
    jaanch = json.load(open(os.path.join(repo, "docs/gallery-jaanch.json"), encoding="utf-8"))
    H = known_hashes(repo)
    cand = {}
    for n, row in enumerate(batch, 1):
        pid = row["id"]; it = items.get(pid, {})
        if not it or is_tob(it) or it.get("tob") or it.get("secret") or pid.startswith("t-"):
            print(f"⛔ {pid} तम्बाकू/नहीं मिला — छोड़ा"); continue
        bad = set(((jaanch.get(pid) or {}).get("urls") or {}).keys())
        hashes = H.get(pid, []) + web_hashes(repo, pid)
        urls = []  # (url, page)
        notes = {}
        for pg in row.get("pages", []):
            h = host(pg)
            if "bigbasket" in h:
                urls += [(u, pg) for u in bb_cdn(pg)]; notes[pg] = "bbassets CDN"; continue
            pause()
            gl, why = jio_imgs(pg) if "jiomart" in h else gallery_links(pg, it.get("name", ""))
            notes[pg] = why or f"{len(gl)} फोटो-लिंक"
            urls += [(u, pg) for u in gl[:8]]
        for u in row.get("imgs", []):
            urls.append((u, row.get("pages", [""])[0] if row.get("pages") else ""))
        bc = str(it.get("barcode") or (pid[1:] if re.fullmatch(r"b\d{8,14}", pid) else ""))
        if row.get("off", True) and re.fullmatch(r"\d{8,14}", bc):
            pause(); urls += [(u, f"https://world.openfoodfacts.org/product/{bc}") for u in off_imgs(bc)]
        d = os.path.join(out, pid); os.makedirs(d, exist_ok=True)
        got, rej, seen = [], {}, set()
        for u, pg in urls:
            if len(got) >= MAXN:
                break
            if u in seen or u in bad:
                continue
            seen.add(u); pause()
            data, why = get(u)
            if not data:
                rej[u] = why or "नहीं उतरी"; continue
            jpg, w, h, dh, why = make(data)
            if not jpg:
                rej[u] = why; continue
            if any(same(dh, x) for x in hashes):
                rej[u] = "दोहरी (पहले से है)"; continue
            hashes.append(dh)
            k = len(got) + 1
            open(os.path.join(d, f"k{k}.jpg"), "wb").write(jpg)
            got.append({"k": k, "url": u, "page": pg, "host": host(pg or u), "w": w, "h": h, "kb": round(len(jpg) / 1024, 1),
                        "dh": format(dh, "016x"), "sha": hashlib.sha1(jpg).hexdigest()[:8]})
        cand[pid] = {"name": it.get("name", ""), "files": got, "rej": rej, "pages": notes}
        print(f"{'✅' if got else '✖'} {n:>3} {pid} {it.get('name', '')[:40]} · {len(got)} उम्मीदवार · " + " | ".join(f"{host(p)}: {v}" for p, v in notes.items())[:250])
        json.dump(cand, open(os.path.join(out, "cand.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"✅ पूरा: {sum(len(v['files']) for v in cand.values())} उम्मीदवार, {len(cand)} सामान")


if __name__ == "__main__":
    main()
