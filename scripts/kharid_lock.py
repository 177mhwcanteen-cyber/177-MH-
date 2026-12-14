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
import base64, glob, hashlib, json, os, re, subprocess, sys, time, urllib.request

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


def jload(f):
    return json.load(open(f, encoding="utf8"))


def jsave_like(f, j, raw):
    """उसी ढाँचे में वापस लिखो जैसा था (indent=1/बिना indent, आख़िरी नई लाइन) — ताकि git में बस हटी चीज़ें दिखें"""
    ind = 1 if raw.lstrip().startswith("{\n") else None
    t = json.dumps(j, ensure_ascii=False, indent=ind) if ind else json.dumps(j, ensure_ascii=False, separators=(",", ":")) if '":' in raw[:200] and '": ' not in raw[:200] else json.dumps(j, ensure_ascii=False)
    open(f, "w", encoding="utf8").write(t + ("\n" if raw.endswith("\n") else ""))
    return t


def strip_public(out):
    """🔒 14-12-2026: सार्वजनिक ऐप-रिपो के बाकी ख़रीद-हिस्से निजी फ़ाइलों में (पुराने के साथ जोड़कर, कभी कम नहीं) और खुले से हटाओ:
       • खेपें web/data/items/*.json: cost, upd.cost, bill (माल किस सप्लायर-बिल से) → app/pack-kharid.json {खेप: {क्रम: {id,cost,uc,bill}}}
       • web/migrate.json: purchases, suppliers, items.cost/supplier, _upd का cost → app/migrate-kharid.json
       • भैरव web/data/pehchan/index.json का pc (177 का ख़रीद भाव) → app/pehchan-pc.json
       फ़ोन पर मालिक ही वापस जोड़ता है (se-packs/index.html khMig/se-pehchan SPC.ppcNow)।"""
    pf, mf, cf = (os.path.join(out, x) for x in ("pack-kharid.json", "migrate-kharid.json", "pehchan-pc.json"))
    pkp = jload(pf) if os.path.exists(pf) else {}
    mig = jload(mf) if os.path.exists(mf) else {}
    ppc = jload(cf) if os.path.exists(cf) else {}
    D = os.path.join(APP, "web", "data", "items"); IDX = os.path.join(D, "index.json"); idx = jload(IDX) if os.path.exists(IDX) else None; ch = 0
    for f in sorted(glob.glob(os.path.join(D, "*.json"))):
        if os.path.basename(f) == "index.json": continue
        raw = open(f, encoding="utf8").read(); j = json.loads(raw); pid = j.get("id") or os.path.basename(f)[:-5]; hit = 0
        for i, x in enumerate(j.get("items") or []):
            if not isinstance(x, dict): continue
            q = {}
            if "cost" in x: q["cost"] = x.pop("cost")
            u = x.get("upd")
            if isinstance(u, dict) and "cost" in u:
                q["uc"] = u.pop("cost")
                if not u: x.pop("upd")
            if x.get("bill"): q["bill"] = x.pop("bill")
            if q:
                pkp.setdefault(pid, {}).setdefault(str(i), {"id": x.get("id")}).update(q); hit = 1
        if hit:
            t = jsave_like(f, j, raw); ch += 1
            if idx:
                for P in idx.get("packs", []):
                    if P.get("id") == pid: P["sha"] = hashlib.sha1(t.encode()).hexdigest()[:10]
    if ch and idx:
        raw = open(IDX, encoding="utf8").read(); jsave_like(IDX, idx, raw)
    mp = os.path.join(APP, "web", "migrate.json")
    if os.path.exists(mp):
        raw = open(mp, encoding="utf8").read(); m = json.loads(raw); hit = 0
        for col in ("purchases", "suppliers"):
            if m.get(col):
                mig.setdefault(col, {}).update(m[col]); m[col] = {}; hit = 1
        for iid, d in (m.get("items") or {}).items():
            q = {k: d.pop(k) for k in ("cost", "supplier") if k in d}
            if q: mig.setdefault("items", {}).setdefault(iid, {}).update(q); hit = 1
        for col, docs in (m.get("_upd") or {}).items():
            for iid, f in list(docs.items()):
                if isinstance(f, dict) and "cost" in f:
                    mig.setdefault("_upd", {}).setdefault(col, {}).setdefault(iid, {})["cost"] = f.pop("cost"); hit = 1
                    if not f: docs.pop(iid)
        if hit: jsave_like(mp, m, raw)
    pp = os.path.join(APP, "web", "data", "pehchan", "index.json")
    if os.path.exists(pp):
        raw = open(pp, encoding="utf8").read(); P = json.loads(raw); hit = 0
        for x in P.get("items") or []:
            if isinstance(x, dict) and "pc" in x:
                v = x.pop("pc"); hit = 1
                if v not in (None, "", 0): ppc[str(x.get("id"))] = v
        if hit: jsave_like(pp, P, raw)
    for f, v in ((pf, pkp), (mf, mig), (cf, ppc)):
        if v or os.path.exists(f): json.dump(v, open(f, "w", encoding="utf8"), ensure_ascii=False, indent=1, sort_keys=True)
    return pkp, mig, ppc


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
        opf = os.path.join(out, "pehchan-oldpur.json")
        op = json.load(open(opf, encoding="utf8")) if os.path.exists(opf) else {}
        for x in ph.get("items", []):   # 14-12: पुरानी पंक्तियों (old[]) का "pur" (ख़रीद भाव) भी खुले में था → निजी app/pehchan-oldpur.json
            for i, ol in enumerate(x.get("old") or []):
                if isinstance(ol, dict) and "pur" in ol:
                    if ol.get("pur") not in (None, "", 0): op.setdefault(str(x.get("id")), {}).setdefault(str(ol.get("row", i)), ol["pur"])
                    ol.pop("pur", None); n0 = -1
        json.dump(op, open(opf, "w", encoding="utf8"), ensure_ascii=False, separators=(",", ":"), sort_keys=True)
        for x in ph.get("items", []):
            if "lastPur" not in x: continue
            if x.get("lastPur") not in (None, "", 0): lp.setdefault(str(x.get("id")), x["lastPur"])
            x.pop("lastPur", None); n0 = -1
        json.dump(lp, open(lpf, "w", encoding="utf8"), ensure_ascii=False, separators=(",", ":"), sort_keys=True)
        if n0 < 0:
            json.dump(ph, open(php, "w", encoding="utf8"), ensure_ascii=False)
    pkp, mig, ppc = strip_public(out)
    kid, pk = owner_pub()
    os.makedirs(KD, exist_ok=True)
    json.dump(lock({"bhav": bh, "sup": sp, "lp": lp, "pk": pkp, "mig": mig, "ppc": ppc}, kid, pk, o), open(os.path.join(KD, "kh.vbe.json"), "w", encoding="utf8"), separators=(",", ":"))
    for f in ("bhav.json", "sup.json"):
        json.dump({"_org": o, "v": 2, "locked": 1, "items": {}}, open(os.path.join(KD, f), "w", encoding="utf8"), separators=(",", ":"))
    npk = sum(len(v) for v in pkp.values())
    print(f"🔒 kh.vbe.json बना (मालिक-चाबी {kid}) · {bh.get('bills', 0)} बिल · ऐप के {len(bh.get('items', {}))} भाव + {len(sp.get('items', {}))} सप्लायर + पहचान-सूची के {len(lp)} पुराने भाव"
          f" + खेपों की {npk} पंक्ति + migrate के {sum(len(v) for v in mig.values())} + 177-भाव {len(ppc)} — खुले में कुछ नहीं")


if __name__ == "__main__":
    main(sys.argv[1:])
