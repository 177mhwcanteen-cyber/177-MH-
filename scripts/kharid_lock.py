#!/usr/bin/env python3
"""🔒 खरीद-बही निजी रिपो में + ऐप तक ताले में (विक्रम जी, 14-12-2026: "ख़रीद भाव और सप्लायर कभी सार्वजनिक नहीं" · "हाँ, ले जाओ")

  python3 scripts/kharid_lock.py <हिसाब-रिपो>                     बही से रजिस्टर बनाओ + ऐप का ताले वाला kh.vbe.json
  python3 scripts/kharid_lock.py <हिसाब-रिपो> add <बिल.json> […]  नया ख़रीद-बिल जोड़ो (bahi.py add), फिर वही

  बही: <हिसाब-रिपो>/kharid-bahi/  (data/bills, data/fp, रजिस्टर/ — सब निजी)
  खुला भाव/सप्लायर: <हिसाब-रिपो>/kharid-bahi/app/{bhav,sup}.json (निजी)
  ऐप-रिपो (सार्वजनिक) में सिर्फ़: web/data/kharid/kh.vbe.json — मालिक के फ़ोन की खुली चाबी (Firestore pub/obk) से ताला
     (RSA-OAEP-SHA256 + AES-GCM, se-bkp.js SBK.openChunk वाला ढाँचा) → सिर्फ़ मालिक का फ़ोन खोल सकता है (ownerCfg/obk)।
     bhav.json / sup.json = खाली ठूँठ {"_org","v":2,"locked":1} (पुराने फ़ोन को कुछ नहीं मिलता, org-guard ठीक)।
  ⛔ कभी नहीं: खुला भाव/सप्लायर ऐप-रिपो में, दूसरी संस्था की चाबी, पुराना बिल मिटाना।
"""
import base64, json, os, re, subprocess, sys, time, urllib.request

H = os.path.dirname(os.path.abspath(__file__))
APP = os.environ.get("KH_APP") or os.path.abspath(os.path.join(H, ".."))  # जाँच के लिए अलग फ़ोल्डर
KD = os.path.join(APP, "web", "data", "kharid")


def org():
    return re.search(r'org:\s*"([a-z0-9]+)"', open(os.path.join(APP, "web", "config.js"), encoding="utf8").read()).group(1)


def owner_pub():
    """मालिक के फ़ोन की खुली चाबी — Firestore pub/obk (सार्वजनिक get; मालिक का फ़ोन लिखता है)"""
    from cryptography.hazmat.primitives import serialization
    if os.environ.get("KH_PUB"):  # जाँच के लिए: "kid:base64-spki"
        kid, pub = os.environ["KH_PUB"].split(":", 1)
        return kid, serialization.load_der_public_key(base64.b64decode(pub))
    C = open(os.path.join(APP, "web", "config.js"), encoding="utf8").read(); F = C[C.index("firebase:"):]
    proj = re.search(r'projectId:\s*"([^"]+)"', F).group(1); api = re.search(r'apiKey:\s*"([^"]+)"', F).group(1)
    u = f"https://firestore.googleapis.com/v1/projects/{proj}/databases/(default)/documents/pub/obk?key={api}"
    rq = urllib.request.Request(u, headers={"Referer": "https://177mhwcanteen-cyber.github.io/"})
    f = json.load(urllib.request.urlopen(rq, timeout=30)).get("fields", {})
    return f["kid"]["stringValue"], serialization.load_der_public_key(base64.b64decode(f["pub"]["stringValue"]))


def lock(J, kid, pk, o):
    from cryptography.hazmat.primitives import hashes
    from cryptography.hazmat.primitives.asymmetric import padding
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM
    K, iv = os.urandom(32), os.urandom(12)
    ct = AESGCM(K).encrypt(iv, json.dumps(J, ensure_ascii=False, separators=(",", ":")).encode(), None)
    b = lambda x: base64.b64encode(x).decode()
    wk = pk.encrypt(K, padding.OAEP(mgf=padding.MGF1(hashes.SHA256()), algorithm=hashes.SHA256(), label=None))
    return {"t": "vbe-kh", "v": 1, "org": o, "ts": int(time.time() * 1000), "k": [{"to": "owner", "kid": kid, "wk": b(wk)}], "iv": b(iv), "ct": b(ct)}


def main(a):
    if not a:
        print(__doc__); sys.exit(1)
    hisab = os.path.abspath(a[0]); o = org()
    if o not in ("mh177", "bhairav"):
        sys.exit("❌ संस्था पता नहीं")
    want = "mh177" if "mh177" in os.path.basename(hisab) else ("bhairav" if "bhairav" in os.path.basename(hisab) else "")
    if want and want != o:
        sys.exit(f"⛔ संस्था-पहरा: ऐप {o}, हिसाब-रिपो {os.path.basename(hisab)} — कभी नहीं मिलाते")
    bd, out = os.path.join(hisab, "kharid-bahi"), os.path.join(hisab, "kharid-bahi", "app")
    if not os.path.isdir(os.path.join(bd, "data")):
        sys.exit(f"❌ {bd}/data नहीं — बही अभी निजी रिपो में नहीं आई")
    env = {**os.environ, "BAHI_DIR": bd, "BAHI_OUT": out, "BAHI_ROOT": APP}
    cmd = ["python3", os.path.join(H, "bahi.py")] + (a[1:] if len(a) > 1 else ["build"])
    r = subprocess.run(cmd, env=env)
    if r.returncode not in (0,):
        sys.exit(r.returncode)
    bh = json.load(open(os.path.join(out, "bhav.json"), encoding="utf8"))
    sp = json.load(open(os.path.join(out, "sup.json"), encoding="utf8"))
    if bh.get("_org") != o or sp.get("_org") != o:
        sys.exit("⛔ संस्था-पहरा: बही का _org अलग")
    # 🗂️ पुरानी पहचान-सूची (web/pehchan.json, Vyapar) का "lastPur" (ख़रीद भाव) भी सार्वजनिक था → निजी app/pehchan-kharid.json + ताले में "lp"
    lpf, php = os.path.join(out, "pehchan-kharid.json"), os.path.join(APP, "web", "pehchan.json")
    lp = json.load(open(lpf, encoding="utf8")) if os.path.exists(lpf) else {}
    if os.path.exists(php):
        ph = json.load(open(php, encoding="utf8")); n0 = len(lp)
        for x in ph.get("items", []):
            if "lastPur" not in x: continue
            if x.get("lastPur") not in (None, "", 0): lp.setdefault(str(x.get("id")), x["lastPur"])
            x.pop("lastPur", None); n0 = -1
        json.dump(lp, open(lpf, "w", encoding="utf8"), ensure_ascii=False, separators=(",", ":"), sort_keys=True)
        if n0 < 0:
            json.dump(ph, open(php, "w", encoding="utf8"), ensure_ascii=False)
    kid, pk = owner_pub()
    os.makedirs(KD, exist_ok=True)
    json.dump(lock({"bhav": bh, "sup": sp, "lp": lp}, kid, pk, o), open(os.path.join(KD, "kh.vbe.json"), "w", encoding="utf8"), separators=(",", ":"))
    for f in ("bhav.json", "sup.json"):
        json.dump({"_org": o, "v": 2, "locked": 1, "items": {}}, open(os.path.join(KD, f), "w", encoding="utf8"), separators=(",", ":"))
    print(f"🔒 kh.vbe.json बना (मालिक-चाबी {kid}) · {bh.get('bills', 0)} बिल · ऐप के {len(bh.get('items', {}))} भाव + {len(sp.get('items', {}))} सप्लायर + पहचान-सूची के {len(lp)} पुराने भाव — खुले में कुछ नहीं")


if __name__ == "__main__":
    main(sys.argv[1:])
