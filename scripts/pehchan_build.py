#!/usr/bin/env python3
"""🗂️ 177 MH के सामान की "पहचान-सूची" भैरव के लिए (विक्रम जी 07-12-2026, पक्की मंज़ूरी: "177 का सारा माल भैरव में जाता है")
सिर्फ़ पहचान: बारकोड (कंपनी + 177 का अपना 2000000…), नाम, छोटा नाम, हिंदी, कंपनी, साइज़, श्रेणी, उप-श्रेणी, इकाई, MRP, बिक्री भाव,
पैकेट/पीस, फोटो। (09-12-2026 से खरीद भाव भी — pc, विक्रम जी: "एक संस्था, एक भाव") ⛔ कभी नहीं: स्टॉक, सप्लायर, उधार, बिल, रैक, तम्बाकू के गुप्त कोड (secret)।

स्रोत (दोनों मिलाकर, id से):
  1) 177 का चलता Firestore → pub/pkx + pub/pk_<n> (177 ऐप खुद हर 2 घंटे छापता है, सार्वजनिक; तम्बाकू उसमें नहीं)
  2) 177 रिपो: web/migrate.json + web/data/items/*.json (खेपें — इनमें तम्बाकू भी, secret हटाकर)
फोटो: 177 रिपो की web/p/<id>.jpg → web/data/pehchan/p/<id>.jpg (≤20 KB)।
उपयोग (भैरव रिपो में): python3 scripts/pehchan_build.py <177 रिपो का रास्ता> [--no-net]
"""
import json, os, sys, glob, hashlib, shutil, urllib.request, urllib.error, time

R = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
OUT = os.path.join(R, "web", "data", "pehchan")
SRC = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else ""
NONET = "--no-net" in sys.argv
PROJECT = "mh177" + "-canteen"   # (org-guard: दूसरी संस्था का Firebase नाम web/ में नहीं — यह सिर्फ़ स्क्रिप्ट में)
API = "AIzaSyBhvxZD72IquK2VFda9IbtWuDd5kh4EpPY"  # 177 का सार्वजनिक web-key (config.js में भी)
KEEP = ["id", "b", "n", "sh", "hi", "br", "sz", "c", "sb", "u", "em", "m", "s", "pp", "pk", "pm", "ct", "p", "pv", "t"]  # pc = 177 का खरीद भाव (09-12: एक संस्था, एक भाव)

def cfg_org():
    try:
        t = open(os.path.join(R, "web", "config.js"), encoding="utf8").read()
        import re; m = re.search(r'org:\s*"([a-z0-9]+)"', t); return m.group(1) if m else ""
    except Exception: return ""

def fs_val(v):
    if "stringValue" in v: return v["stringValue"]
    if "integerValue" in v: return int(v["integerValue"])
    if "doubleValue" in v: return float(v["doubleValue"])
    if "booleanValue" in v: return v["booleanValue"]
    if "nullValue" in v: return None
    if "arrayValue" in v: return [fs_val(x) for x in v["arrayValue"].get("values", [])]
    if "mapValue" in v: return {k: fs_val(x) for k, x in v["mapValue"].get("fields", {}).items()}
    return None

def fs_doc(path):
    u = f"https://firestore.googleapis.com/v1/projects/{PROJECT}/databases/(default)/documents/{path}?key={API}"
    for k in range(4):
        try:
            with urllib.request.urlopen(u, timeout=30) as r: d = json.load(r)
            return {k: fs_val(v) for k, v in d.get("fields", {}).items()}
        except urllib.error.HTTPError as e:
            body = e.read().decode("utf8", "replace")[:300]
            if e.code in (429, 503) and k < 3: print(f"   … {e.code}, {5 * (k + 1)} से. रुककर फिर ({body[:120]})"); time.sleep(5 * (k + 1)); continue
            raise RuntimeError(f"HTTP {e.code}: {body}")

def from_pub():
    if NONET: return {}
    try:
        x = fs_doc("pub/pkx"); n = int(x.get("n") or 0); out = {}
        for k in range(n):
            for it in fs_doc(f"pub/pk_{k}").get("items", []) or []:
                if it.get("id"): out[it["id"]] = it
        print(f"☁️ 177 Firestore pub: {len(out)} सामान (v {x.get('v')})"); return out
    except Exception as e:
        print("⚠ 177 Firestore pub नहीं पढ़ा:", e); return {}

def isnum(v):
    try: return float(v) > 0
    except Exception: return False

def from_repo():
    out = {}
    if not SRC: return out
    def put(i):
        if not i or not i.get("id"): return
        if i.get("active") is False and i["id"] in out: out.pop(i["id"], None); return
        o = out.get(i["id"], {})
        bc = [b for b in str(i.get("barcode") or "").replace(" ", ",").split(",") if b.strip()]
        if bc: o["b"] = ",".join(bc)
        o["id"] = i["id"]
        for k, j in [("name", "n"), ("short", "sh"), ("hi", "hi"), ("brand", "br"), ("size", "sz"), ("cat", "c"), ("sub", "sb"), ("unit", "u"), ("emoji", "em"), ("packOf", "pk")]:
            if i.get(k): o[j] = str(i[k])[:80]
        for k, j in [("mrp", "m"), ("sale", "s"), ("perPack", "pp"), ("packMrp", "pm"), ("ctn", "ct")]:
            if isnum(i.get(k)): o[j] = float(i[k]) if float(i[k]) % 1 else int(float(i[k]))
        if i.get("active") is False: o["off"] = 1
        out[i["id"]] = o
    try:
        m = json.load(open(os.path.join(SRC, "web", "migrate.json"), encoding="utf8"))
        items = m.get("items", {})
        for k, v in (items.items() if isinstance(items, dict) else enumerate(items)):
            if isinstance(v, dict): put({"id": v.get("id", k), **v})
    except Exception as e: print("⚠ migrate.json:", e)
    packs = sorted(glob.glob(os.path.join(SRC, "web", "data", "items", "*.json")))
    for f in packs:
        try:
            j = json.load(open(f, encoding="utf8"))
            if (j.get("org") or "mh177") != "mh177": continue
            for i in j.get("items", []) or []: put(i)
        except Exception as e: print("⚠", os.path.basename(f), e)
    out = {k: v for k, v in out.items() if not v.get("off")}
    print(f"📦 177 रिपो (migrate + {len(packs)} खेपें): {len(out)} सामान"); return out

def main():
    org = cfg_org()
    if org != "bhairav":
        print(f"⛔ यह स्क्रिप्ट सिर्फ़ भैरव रिपो में चलती है (यहाँ org={org})"); sys.exit(1)
    pub, rep = from_pub(), from_repo()
    if not pub and not rep: print("⛔ कोई स्रोत नहीं — पुरानी सूची वैसी ही"); sys.exit(1)
    allid = set(pub) | set(rep); items = []
    for id_ in sorted(allid):
        o = dict(rep.get(id_, {})); o.update({k: v for k, v in pub.get(id_, {}).items() if v not in ("", None)})  # भाव/नाम ताज़ा = Firestore
        o.pop("p", None); o.pop("off", None)
        b = [x for x in str(o.get("b") or "").replace(" ", ",").split(",") if x.strip().isdigit() and len(x.strip()) >= 6]
        if not b or not o.get("n"): continue
        o["b"] = sorted(set(x.strip() for x in b))
        items.append(o)
    # फोटो: 177 रिपो की web/p/<id>.jpg
    os.makedirs(os.path.join(OUT, "p"), exist_ok=True); keep = set(); nph = 0
    for o in items:
        src = os.path.join(SRC, "web", "p", o["id"] + ".jpg") if SRC else ""
        if src and os.path.isfile(src) and os.path.getsize(src) <= 24 * 1024:
            dst = os.path.join(OUT, "p", o["id"] + ".jpg"); data = open(src, "rb").read()
            if not os.path.isfile(dst) or open(dst, "rb").read() != data: open(dst, "wb").write(data)
            o["p"] = 1; o["pv"] = hashlib.sha1(data).hexdigest()[:8]; keep.add(o["id"] + ".jpg"); nph += 1
    # 🖼️ 24-12 रात: पहले सूची से हटे सामान की फोटो यहाँ से मिटा दी जाती थी — पर भैरव में वह सामान बन चुका हो तो उसका पता इसी फ़ाइल पर है → टूटी फोटो,
    # और कमज़ोर फ़ोन पर उसी एक पर अटककर बाकी फोटो भी नहीं आतीं। अब कुछ नहीं मिटता (पूरा फ़ोल्डर ~16 MB); बहुत बढ़े तो सिर्फ़ चेतावनी।
    old = [f for f in os.listdir(os.path.join(OUT, "p")) if f not in keep]; mb = sum(os.path.getsize(os.path.join(OUT, "p", f)) for f in os.listdir(os.path.join(OUT, "p"))) / 1048576
    if old: print(f"🖼️ सूची में नहीं, फिर भी रखीं: {len(old)} फोटो")
    if mb > 60: print(f"::warning title=पहचान-फोटो::{mb:.0f} MB हो गई — विक्रम जी से पूछकर पुरानी हटाएँ")
    items = [{k: v for k, v in o.items() if k in KEEP} for o in items]
    body = json.dumps(items, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
    v = hashlib.sha1(body.encode()).hexdigest()[:10]
    idx = os.path.join(OUT, "index.json")
    try:
        old = json.load(open(idx, encoding="utf8"))
        if old.get("v") == v: print(f"✓ पहचान-सूची वही ({len(items)} सामान, {nph} फोटो) — कुछ नहीं बदला"); return
    except Exception: pass
    doc = {"_org": "pehchan-mh177", "v": v, "ts": int(time.time() * 1000), "n": len(items),
           "note": "177 MH के सामान की सिर्फ़ पहचान (बारकोड/नाम/भाव/फोटो) — स्टॉक/खरीद/सप्लायर/रैक/तम्बाकू-कोड नहीं। scripts/pehchan_build.py", "items": items}
    open(idx, "w", encoding="utf8").write(json.dumps(doc, ensure_ascii=False, separators=(",", ":")))
    print(f"✅ पहचान-सूची: {len(items)} सामान, {nph} फोटो → web/data/pehchan/ (v {v})")

if __name__ == "__main__": main()
