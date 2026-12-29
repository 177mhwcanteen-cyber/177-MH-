#!/usr/bin/env python3
"""📸➕ नया सामान — फोटो से सीधे पक्की खेप (29-12-2026, विक्रम जी: "कोई भी गलत चीज़ न जाए, सीधी फोटो रहे, बारकोड सही रहे")

python3 scripts/naya_saman.py dekho <सूची.json> [--bhandar <हिसाब-रिपो>]   → जाँच + /tmp/naya/<खेप>.jpg (नमूना देखो), कुछ नहीं लिखता
python3 scripts/naya_saman.py chadhao <सूची.json> [--bhandar <हिसाब-रिपो>] → वही जाँच; ❌ एक भी हो तो रुके; फिर pack.py add + ऑर्डर-पेज फोटो
सूची = खेप जैसी {"id","date","by","note","items":[{...pack.py के खाने..., "_foto":फोटो, "_kona":[[x,y]×4 ऊपर-बायाँ से घड़ी की दिशा], "_ghuma":0|90|180|270, "_bc":बारकोड की फोटो}]}
`_kona` से टेढ़ा पैकेट सीधा होता है; जार/पाउच के लिए `_kaat` = किनारे के बिंदु (बाहर सफ़ेद)। `_ghuma` = सीधा करने के बाद घड़ी की दिशा में घुमाव।
जाँच: बारकोड का जोड़ · फोटो के बारकोड से मिलान (OpenCV खुद पढ़ता है) · वही बारकोड/नाम पहले से · भाव > MRP · नाम CAPITAL · short ≤24 · फोटो की सफ़ाई।
"""
import glob, io, json, os, re, subprocess, sys
import cv2, numpy as np
from PIL import Image, ImageDraw
R = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
OUT = "/tmp/naya"


def ean(b): return bool(re.fullmatch(r"\d{8}|\d{12,13}", b)) and (10 - sum(int(c) * (3 if i % 2 == 0 else 1) for i, c in enumerate(reversed(b[:-1]))) % 10) % 10 == int(b[-1])


def padho(p):
    """फोटो से बारकोड — कई नाप/घुमाव पर; जो जोड़ में सही हों वही"""
    a = cv2.imread(p); D = cv2.barcode.BarcodeDetector(); got = set()
    for s in (1, 1.6, 0.7):
        for rot in (None, cv2.ROTATE_90_CLOCKWISE, cv2.ROTATE_180):
            b = cv2.resize(a, None, fx=s, fy=s, interpolation=cv2.INTER_CUBIC); b = b if rot is None else cv2.rotate(b, rot)
            try: ok, info, *_ = D.detectAndDecodeMulti(b)
            except cv2.error: continue
            got |= {t for t in (info or []) if ean(t)}
        if got: break
    return got


def shabd(t): return {w[:5] for w in re.findall(r"[A-Z]{3,}|\d+", re.sub(r"(\d)\s*(GMS?|G|ML|KG|L)\b", r"\1", str(t).upper())) if w not in ("PACK", "PACKET", "POUCH", "BOX", "JAR", "THE", "PREMIUM")}


def milte(n, old):
    """मिलते-जुलते नाम (अलग बारकोड/बिना बारकोड वाला वही सामान)"""
    a = shabd(n); return [f"{o.get('name')} ₹{o.get('sale')}" for o in old.values() if o.get("active") is not False and a and len(a & shabd(o.get("name"))) / len(a | shabd(o.get("name"))) >= .6]


def seedha(x):
    a = cv2.imread(x["_foto"])
    if x.get("_kaat"):  # गोल/टेढ़ा पैकेट: किनारे के साथ काटो, बाहर सफ़ेद
        P = np.int32(x["_kaat"]); m = np.zeros(a.shape[:2], np.uint8); cv2.fillPoly(m, [P], 255); m = cv2.GaussianBlur(cv2.erode(cv2.medianBlur(m, 31), np.ones((3, 3), np.uint8)), (0, 0), 1.5)
        a = (a * (m[..., None] / 255.) + 255 * (1 - m[..., None] / 255.)).astype(np.uint8); X, Y, W, H = cv2.boundingRect(P); x["_kona"] = [[X, Y], [X + W, Y], [X + W, Y + H], [X, Y + H]]
    q = np.float32(x["_kona"]); d = lambda i, j: float(np.linalg.norm(q[i] - q[j]))
    w, h = (d(0, 1) + d(3, 2)) / 2, (d(0, 3) + d(1, 2)) / 2; k = 940 / max(w, h); W, H = round(w * k), round(h * k)
    b = cv2.warpPerspective(a, cv2.getPerspectiveTransform(q, np.float32([(0, 0), (W, 0), (W, H), (0, H)])), (W, H), flags=cv2.INTER_CUBIC, borderValue=(255, 255, 255))
    r = {90: cv2.ROTATE_90_CLOCKWISE, 180: cv2.ROTATE_180, 270: cv2.ROTATE_90_COUNTERCLOCKWISE}.get(x.get("_ghuma"))
    if r is not None: b = cv2.rotate(b, r)
    lab = cv2.cvtColor(b, cv2.COLOR_BGR2LAB); L = lab[:, :, 0]; lo, hi = np.percentile(L, (0.5, 99.5)); g = x.get("_chamak", 1.12)
    lab[:, :, 0] = cv2.LUT(L, (np.clip((np.arange(256) - lo) / max(1, hi - lo), 0, 1) ** (1 / g) * 250).astype(np.uint8)); b = cv2.cvtColor(lab, cv2.COLOR_LAB2BGR)
    b = cv2.addWeighted(b, 1.4, cv2.GaussianBlur(b, (0, 0), 1.6), -.4, 0); H, W = b.shape[:2]
    c = np.full((1000, 1000, 3), 255, np.uint8); y, z = (1000 - H) // 2, (1000 - W) // 2; c[y:y + H, z:z + W] = b
    p = f"{OUT}/{x['id']}.jpg"; cv2.imwrite(p, c, [1, 95]); return p, cv2.Laplacian(cv2.cvtColor(b, 6), cv2.CV_64F).var()


def purane(bh):
    o = {}
    for f in sorted(glob.glob(R + "/web/data/items/S-*.json")):
        for i in json.load(open(f, encoding="utf8")).get("items", []):
            if i.get("name"): o[i["id"]] = i
    if bh:
        for l in open(os.path.join(bh, "bhandar/items.jsonl"), encoding="utf8"): x = json.loads(l); o[x["id"]] = x["d"]
    return o


def main():
    kaam, f = sys.argv[1:3]; bh = sys.argv[sys.argv.index("--bhandar") + 1] if "--bhandar" in sys.argv else None
    d = json.load(open(f, encoding="utf8")); old = purane(bh); os.makedirs(OUT, exist_ok=True); bura = 0; tiles = []
    if not bh: print("⚠ --bhandar नहीं दिया: फ़ोन पर हाथ से जोड़ा सामान नहीं दिखेगा")
    for x in d["items"]:
        e, w = [], []; b = str(x.get("barcode") or "")
        x.setdefault("id", "b" + b if b else ""); n = x.get("name", "")
        if not x["id"]: e.append("id नहीं")
        if b:
            if not ean(b): e.append("बारकोड का जोड़ ग़लत")
            r = padho(x["_bc"]) if x.get("_bc") else set()
            if r and b not in r: e.append(f"फोटो का बारकोड {r} ≠ {b}")
            elif not r: w.append("फोटो से बारकोड मशीन न पढ़ पाई — आँख से मिलाओ")
            for i, o in old.items():
                if b in re.split(r"[,\s]+", str(o.get("barcode") or "")): e.append(f"यह बारकोड पहले से: {o.get('name')} ₹{o.get('sale')}")
        else: w.append("बारकोड नहीं")
        if x["id"] in old: e.append("id पहले से")
        if any(str(o.get("name")).upper() == n for o in old.values()): e.append("यही नाम पहले से")
        for t in milte(n, old)[:3]: w.append("🔎 मिलता नाम: " + t)
        if n != n.upper(): e.append("नाम CAPITAL नहीं")
        if not 0 < len(x.get("short", "")) <= 24: e.append("short 1-24 अक्षर")
        if not x.get("sale"): e.append("भाव नहीं")
        if x.get("mrp") and x["sale"] > x["mrp"]: e.append("भाव MRP से ऊपर")
        if not x.get("mrp"): w.append("MRP ख़ाली")
        p, s = seedha(x); x["photo"] = p
        if s < 60: w.append(f"फोटो धुंधली ({s:.0f})")
        bura += bool(e); print("❌" if e else "✅", n, "₹" + str(x.get("sale")), b, "·", "; ".join(e + w)); tiles.append((p, n, x.get("sale"), b))
    sh = Image.new("RGB", (500 * min(4, len(tiles)), 540 * ((len(tiles) + 3) // 4)), "white"); dr = ImageDraw.Draw(sh)
    for j, (p, n, s, b) in enumerate(tiles):
        X, Y = j % 4 * 500, j // 4 * 540; sh.paste(Image.open(p).resize((500, 500), Image.LANCZOS), (X, Y + 36)); dr.text((X + 6, Y + 6), f"{n[:60]}\nRs {s}  {b}", fill="black")
    sh.save(f"{OUT}/{d['id']}.jpg", quality=88); print("नमूना:", f"{OUT}/{d['id']}.jpg")
    if kaam != "chadhao": return
    if bura: sys.exit("⛔ ❌ वाले ठीक करो, कुछ नहीं चढ़ाया")
    k = dict(d, app="mh177-pack", org="mh177", items=[{a: v for a, v in x.items() if a[0] != "_"} for x in d["items"]]); t = f"{OUT}/{d['id']}.json"
    json.dump(k, open(t, "w", encoding="utf8"), ensure_ascii=False)
    subprocess.run([sys.executable, R + "/scripts/pack.py", "add", t], check=True, stdout=subprocess.DEVNULL)
    g = R + "/web/order/g/"; ix = json.load(open(g + "index.json"))
    for x in d["items"]:
        for s in (720, 640, 560, 500):
            im = Image.open(x["photo"]).convert("RGB").resize((s, s), Image.LANCZOS)
            for q in range(86, 74, -2):
                o = io.BytesIO(); im.save(o, "JPEG", quality=q, optimize=True, progressive=True)
                if o.tell() <= 40000: break
            if o.tell() <= 40000: break
        open(g + x["id"] + "_1.jpg", "wb").write(o.getvalue()); ix[x["id"]] = 1
    json.dump(dict(sorted(ix.items())), open(g + "index.json", "w"), separators=(",", ":")); print("✅ खेप", d["id"], len(d["items"]), "सामान")


if __name__ == "__main__": main()
