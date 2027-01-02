#!/usr/bin/env python3
"""📦 सामान की खेप बनाओ (Claude के लिए) — docs/सामान-चढ़ाना-प्रॉम्प्ट.txt देखें।

उपयोग:
  python3 scripts/pack.py add  <खेप.json>       # mh177-pack (v5) या mh177-stock (ZIP v4.8) — दोनों चलते हैं
  python3 scripts/pack.py check                 # सारी खेपों की जाँच (दोहरा id/बारकोड, बिना भाव/फोटो, ग़लत रैक…)

खेप.json में हर सामान के साथ "photo": "<फोटो फ़ाइल का रास्ता>" दे सकते हैं — यह उसे 400px, ≤20 KB करके
web/p/<id>.jpg में रखेगा और "ph" (फोटो-संस्करण) भर देगा। बिक्री/स्टॉक कभी नहीं छूता; गिनती "open.qty" में जाती है।
"""
import hashlib, io, json, os, re, sys

R = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
D = os.path.join(R, "web", "data", "items")
P = os.path.join(R, "web", "p")
IDX = os.path.join(D, "index.json")
ORG = (re.search(r'org:\s*"([a-z0-9]+)"', open(os.path.join(R, "web", "config.js"), encoding="utf8").read()) or [None, "mh177"])[1]  # 🏢 संस्था
KEEP = ["id", "name", "short", "hi", "brand", "size", "alias", "emoji", "cat", "sub", "unit", "code", "barcode", "mrp", "sale", "cost",
        "perPack", "packOf", "track", "min", "rack", "secret", "ph", "mfr", "fotos", "ctn", "open", "offer", "packMrp", "subtitle", "xloc", "inq", "bill", "upd", "find", "phid", "tag", "mrpOk", "pcRate", "pcWt", "tzIn", "biq", "jodo"]
CKEEP = ["id", "name", "phone", "care", "email", "web", "addr", "city", "fssai", "gst", "brands", "dist", "note"]


def cap(s):
    return re.sub(r"[a-z]+", lambda m: m.group(0).upper(), str(s or "")).strip()


def slug(s):
    return re.sub(r"[^a-z0-9]+", "-", str(s or "").lower()).strip("-")[:40]


def make_id(x):
    bc = re.sub(r"\D", "", str(x.get("barcode") or ""))
    if len(bc) >= 8 and not bc.startswith("2"):
        return "b" + bc  # कंपनी का बारकोड = पक्की पहचान
    return "g-" + slug(x.get("name"))


def photo(src, iid):
    from PIL import Image
    im = Image.open(src).convert("RGB")
    im.thumbnail((400, 400))
    for q in (78, 70, 62, 55, 48, 42, 36):
        b = io.BytesIO()
        im.save(b, "JPEG", quality=q, optimize=True, progressive=True)
        if b.tell() <= 20 * 1024:
            break
    if b.tell() > 20 * 1024:
        im.thumbnail((300, 300)); b = io.BytesIO(); im.save(b, "JPEG", quality=45, optimize=True)
    os.makedirs(P, exist_ok=True)
    open(os.path.join(P, iid + ".jpg"), "wb").write(b.getvalue())
    return hashlib.sha1(b.getvalue()).hexdigest()[:8], b.tell()


def from_stock(it):
    """ZIP v4.8 (mh177-stock) का एक सामान → एक या दो (पीस + पैकेट) mh177-pack सामान"""
    pp = int(it.get("perPack") or 0)
    base = {"name": cap(it.get("name")), "hi": it.get("hi", ""), "brand": cap(it.get("brand")), "size": it.get("size", ""),
            "cat": it.get("cat") or "kirana", "sub": it.get("sub", ""), "unit": it.get("unit") or "pc", "barcode": it.get("barcode", ""),
            "mrp": it.get("mrp") or 0, "sale": it.get("sale") or 0, "cost": it.get("cost") or 0, "rack": it.get("rack", ""),
            "secret": it.get("secret", ""), "alias": " ".join(it.get("searchWords") or []) if isinstance(it.get("searchWords"), list) else it.get("searchWords", ""),
            "short": cap(it.get("short", "")), "mfr": it.get("mfrId", ""), "fotos": it.get("fotos") or [], "ctn": int(it.get("caseQty") or 0) or "",
            "offer": it.get("offer") or "", "packMrp": it.get("packMrp") or "", "subtitle": it.get("subtitle") if it.get("offer") else ""}
    ph = (it.get("photoFile") or (it.get("photos") or [None])[0])
    op = {"qty": it.get("qty"), "exp": it.get("exp", ""), "batchNo": it.get("batchNo", "")} if it.get("qty") not in (None, "") else None
    if pp > 1 and it.get("sell") in ("both", "pack") and (it.get("packSale") or 0) > 0:
        # 📦 किट/ZIP का पक्का नियम (5घ): sale/cost = खुले 1 पीस का, packSale = पूरे पैकेट का, qty पहले से पीस में —
        # यहाँ ÷ perPack या × perPack कभी नहीं (12-11-2026: पेंसिल ₹6 → ₹0.60 और 110 → 1100 बन रही थी)
        nm = cap(it.get("name")); one = re.sub(r"\s+\d+\s*(PCS?|SHEETS?)(\s+(PACK|BOX|PKT))?$", "", nm) or nm
        sh0 = cap(it.get("short") or one)
        packLevel = not it.get("packMrp") and (base["mrp"] or 0) > (base["sale"] or 0) * 1.5  # पुरानी ZIP: mrp/barcode डिब्बे के
        pc = dict(base, name=one + " 1 PC", barcode="" if packLevel else base["barcode"], mrp=base["sale"] if packLevel else base["mrp"], perPack=pp)
        pc["id"] = it.get("appId") or (make_id(pc) if make_id(pc).startswith("b") else make_id(dict(pc, barcode="")) + "-pc")
        pc["short"] = sh0[:24] if re.search(r"1 ?PC$", sh0) else sh0[:19] + " 1 PC"
        pk = dict(base, name=nm if nm != one else f"{nm} PACK ({pp} PC)", barcode=it.get("packBarcode") or (base["barcode"] if packLevel else ""),
                  mrp=it.get("packMrp") or (base["mrp"] if packLevel else round((base["mrp"] or 0) * pp, 2)), sale=it["packSale"],
                  cost=round((base["cost"] or 0) * pp, 2), perPack=pp, packOf=pc["id"], track=False)
        pk["short"] = re.sub(r"\s*1 ?PC$", "", sh0)[:18] + f" {pp}PC"
        pk["id"] = make_id(pk) if make_id(pk) != pc["id"] else make_id(dict(pk, barcode="")) + "-pk"
        if op: pc["open"] = op
        return [dict(pc, photo=ph), dict(pk, photo=ph)]
    if pp > 1 and it.get("sell") in ("both", "pack"):
        pc = dict(base, name=cap(it.get("name")) + " 1 PC", barcode="", mrp=round((base["mrp"] or 0) / pp, 2),
                  sale=it.get("saleOne") or round((base["sale"] or 0) / pp, 2), cost=round((base["cost"] or 0) / pp, 2), perPack=pp)
        pc["id"] = it.get("appId") or (make_id(dict(pc, barcode="")) + "-pc")
        pc["short"] = cap((it.get("short") or base["name"])[:19] + " 1 PC")
        pk = dict(base, perPack=pp, packOf=pc["id"], track=False)
        pk["id"] = make_id(pk)
        if op: pc["open"] = {**op, "qty": (op["qty"] or 0) * pp}
        return [dict(pc, photo=ph), dict(pk, photo=ph)]
    x = dict(base, perPack=pp)
    x["id"] = it.get("appId") or it.get("id") or make_id(x)  # appId = ऐप में पहले से (किट v6)
    if op: x["open"] = op
    return [dict(x, photo=ph)]


# 🔁 23-12-2026 (विक्रम जी: "यह मैंने कई बार दिया, ऐड नहीं हुआ … अलग-अलग खातों से ऐड करूँ तो भी प्रॉपर ऐड हो"): मालिक का फ़ोन खेप का
# सामान सिर्फ़ तब बनाता है जब ऐप में पहले से न हो — पहले से है तो sale/mrp/rack/फोटो सीधे लिखे हों तो चुपचाप छोड़ देता है, सिर्फ़ upd लगता है।
# इसलिए: पहले से मौजूद (किसी पुरानी खेप / migrate.json / फ़ोन की असली सूची web/order/rates.json में) सामान के बदले खाने अपने-आप upd में
# — from = अब तक का हर जाना हुआ मान (फ़ोन पर जो भी हो, लग जाए), at = इस खेप की id (पहले लगा मान दोबारा भी लगे)। जाँच: scripts/khep_jaanch.py
AUTO = ["sale", "mrp", "rack", "ph", "name", "short", "hi", "active", "pcRate", "packSale", "perPack", "barcode", "sub", "cat"]
RMAP = {"sale": "s", "name": "n", "hi": "hi", "sub": "sb", "cat": "c", "mrp": "m"}


def known(iid, pid):
    vals, exists = {}, False
    def put(k, v):
        if v is None or v == "": return
        vals.setdefault(k, [])
        if v not in vals[k]: vals[k].append(v)
    try:
        for f in sorted(os.listdir(D)):
            if not f.startswith("S-") or not f.endswith(".json") or f[:-5] == pid: continue
            for x in json.load(open(os.path.join(D, f), encoding="utf8")).get("items", []):
                if x.get("id") != iid: continue
                exists = True
                for k in AUTO:
                    put(k, x.get(k))
                    u = (x.get("upd") or {}).get(k)
                    if isinstance(u, dict):
                        put(k, u.get("to"))
                        fr = u.get("from"); [put(k, v) for v in (fr if isinstance(fr, list) else [fr]) if not isinstance(v, (list, dict))] if not (isinstance(fr, list) and len(fr) > 50) else None
    except Exception: pass
    try:
        it = (json.load(open(os.path.join(R, "web", "migrate.json"), encoding="utf8")).get("items") or {}).get(iid)
        if it: exists = True; [put(k, it.get(k)) for k in AUTO]
    except Exception: pass
    try:
        for x in json.load(open(os.path.join(R, "web", "order", "rates.json"), encoding="utf8")).get("items", []):
            if x.get("id") == iid:
                exists = True
                for k, rk in RMAP.items(): put(k, x.get(rk))
    except Exception: pass
    return exists, vals


def auto_upd(x, pid):
    ex, vals = known(x["id"], pid)
    if not ex: return []
    u = dict(x.get("upd") or {}); done = []
    for k in AUTO:
        if k not in x or k in u: continue
        if k == "active" and x[k] is not False: continue
        fr = [v for v in vals.get(k, []) if v != x[k]]
        if k != "ph" and not fr: continue  # वही मान = कुछ बदलना नहीं
        u[k] = {"from": fr + [None, "", 0] if k in ("mrp", "rack", "ph", "hi", "pcRate", "packSale", "perPack", "barcode") else fr, "to": x[k]}
        done.append(k)
    for k, v in u.items():
        if isinstance(v, dict) and "at" not in v: v["at"] = pid
    if u: x["upd"] = u
    return done


def add(path):
    src = json.load(open(path, encoding="utf8"))
    items = []
    if src.get("app") == "mh177-stock":
        for it in src.get("items", []): items += from_stock(it)
        pid = src.get("batch") or os.path.basename(path)[:-5]
    elif src.get("app") == "mh177-pack":
        items = src.get("items", []); pid = src.get("id") or os.path.basename(path)[:-5]
    else:
        sys.exit("❌ app = mh177-pack या mh177-stock होना चाहिए")
    here = os.path.dirname(os.path.abspath(path)); out = []; kb = 0
    for x in items:
        if not str(x.get("name") or "").strip(): sys.exit(f"❌ {x.get('id')}: name ज़रूरी (सिर्फ़ upd वाली पंक्ति में भी) — बिना नाम फ़ोन पंक्ति छोड़ देता है और auto_upd नाम ख़ाली कर देता (24-12)")
        x = dict(x); x["name"] = cap(x.get("name")); x["short"] = cap(x.get("short") or x["name"])[:24]
        x["id"] = x.get("id") or make_id(x)
        ph = x.pop("photo", None)
        if ph:
            f = ph if os.path.isabs(ph) else os.path.join(here, ph)
            if os.path.exists(f):
                x["ph"], n = photo(f, x["id"]); kb += n
        au = auto_upd(x, pid)
        if au: print(f"🔁 {x['id']} ऐप में पहले से है → {', '.join(au)} अपने-आप upd में (सीधा लिखा तो फ़ोन छोड़ देता)")
        out.append({k: x[k] for k in KEEP if k in x and x[k] not in (None, "")})
    os.makedirs(D, exist_ok=True)
    # ⛔ 22-12 (विक्रम जी: "चीज़ें छूट गईं"): एक ही खेप-id दो बार = मालिक का फ़ोन id देखकर दूसरी को "हो चुकी" मान लेता है (settings/packs.done)
    # और नया सामान कभी नहीं चढ़ता। पुरानी id पर लिखना मना; सुधार हमेशा नई id से (--same सिर्फ़ उसी खेप को बिना छपे फिर लिखने के लिए)
    if os.path.exists(os.path.join(D, pid + ".json")) and "--same" not in sys.argv:
        sys.exit(f"⛔ खेप {pid} पहले से है — नई id लो (ls web/data/items | tail). दूसरी खेप उसी id पर कभी नहीं चढ़ती।")
    if src.get("org") and src["org"] != ORG: sys.exit(f"⛔ यह खेप {src['org']} की है, यह रिपो {ORG} का है — नहीं चढ़ेगी")
    cos = [{k: c[k] for k in CKEEP if c.get(k) not in (None, "", [])} for c in src.get("companies", [])]
    for c in cos:
        c["name"] = cap(c["name"])
        if not re.fullmatch(r"c-[a-z0-9-]{2,40}", c.get("id", "")): sys.exit(f"❌ कंपनी id ग़लत (c-<नाम>): {c}")
    doc = {"app": "mh177-pack", "org": ORG, "v": 5, "id": pid, "date": src.get("date", ""), "by": src.get("by", ""), "note": src.get("note", ""), "items": out, **({"min": src["min"]} if src.get("min") else {}), **({"aaya": src["aaya"]} if src.get("aaya") else {})}
    if cos: doc["companies"] = cos
    txt = json.dumps(doc, ensure_ascii=False, indent=1)
    open(os.path.join(D, pid + ".json"), "w", encoding="utf8").write(txt + "\n")
    idx = json.load(open(IDX, encoding="utf8")) if os.path.exists(IDX) else {"app": "mh177-packs", "org": ORG, "v": 5, "packs": []}
    idx["org"] = ORG
    sha = hashlib.sha1(txt.encode()).hexdigest()[:10]
    idx["packs"] = [p for p in idx["packs"] if p["id"] != pid] + [{"id": pid, "n": len(out), "sha": sha, "date": doc["date"]}]
    json.dump(idx, open(IDX, "w", encoding="utf8"), ensure_ascii=False, indent=1)
    print(f"✅ खेप {pid}: {len(out)} सामान, फोटो {kb // 1024} KB")
    # 📸 14-12 (विक्रम जी): हर नए सामान/नई खेप पर पैकेट के MRP की फोटो ज़रूरी — Claude ने पैकेट की फोटो से MRP पढ़ा हो तो "mrpOk":"packet-photo";
    # बाकी नए सामान ऐप की "📸 MRP पक्की करें" सूची में जाते हैं (साथी फोटो लें, विक्रम जी मंज़ूर करें) — बिलिंग नहीं रुकती
    nm = [x["name"] for x in out if (x.get("mrp") or x.get("sale")) and not x.get("mrpOk") and not x.get("find") and not x.get("inq") and not x.get("upd")
          and x.get("sub") != "tob" and x.get("unit", "pc") != "kg" and x.get("cat") not in ("mithai", "fast", "sabzi", "mela")]
    if nm:
        print(f"📸 {len(nm)} सामान पर पैकेट के MRP की फोटो पक्की नहीं (mrpOk नहीं) — ऐप में '📸 MRP पक्की करें' सूची में जाएँगे: " + ", ".join(nm[:12]) + (" …" if len(nm) > 12 else ""))
    if os.path.exists(os.path.join(os.path.dirname(D), "kharid", "kh.vbe.json")) and any("cost" in x or x.get("bill") or "cost" in (x.get("upd") or {}) for x in out):
        print("🔒 इस खेप में ख़रीद भाव/बिल है — push से पहले: python3 scripts/kharid_lock.py <हिसाब-रिपो> (खुले से हटाकर ताले में; वरना org-guard build रोकेगा)")
    check()


def check():
    idx = json.load(open(IDX, encoding="utf8")) if os.path.exists(IDX) else {"packs": []}
    seen, bcs, warn = {}, {}, []
    cids = {c["id"] for p in idx["packs"] for c in json.load(open(os.path.join(D, p["id"] + ".json"), encoding="utf8")).get("companies", [])}
    for p in idx["packs"]:
        for x in json.load(open(os.path.join(D, p["id"] + ".json"), encoding="utf8"))["items"]:
            i = x["id"]
            if i in seen and seen[i] != p["id"]: warn.append(f"दोहरा id {i} ({seen[i]}, {p['id']})")
            seen[i] = p["id"]
            b = x.get("barcode")
            if b:
                if b in bcs and bcs[b] != i: warn.append(f"एक बारकोड दो सामान: {b} → {bcs[b]}, {i}")
                bcs[b] = i
            if not x.get("packOf") and not (x.get("sale") or x.get("mrp")): warn.append(f"भाव नहीं: {x['name']}")
            if x.get("sale") and x.get("mrp") and float(x["sale"]) > float(x["mrp"]): warn.append(f"MRP से ऊपर: {x['name']} {x['sale']} > {x['mrp']}")
            if x.get("cost") and x.get("sale") and float(x["sale"]) < float(x["cost"]): warn.append(f"खरीद से कम: {x['name']}")
            if x.get("rack") and not re.fullmatch(r"\d{1,2}-\d{1,2}", str(x["rack"])): warn.append(f"रैक ग़लत: {x['name']} '{x['rack']}'")
            if not x.get("ph"): warn.append(f"फोटो नहीं: {x['name']}")
            elif not x.get("phid") and not os.path.exists(os.path.join(P, x["id"] + ".jpg")):  # 24-12: पैकेट पर पीस वाली फोटो का निशान था पर फ़ाइल नहीं → टाइल टूटी रहती थी
                pc = os.path.join(P, str(x.get("packOf") or "") + ".jpg")
                if x.get("packOf") and os.path.exists(pc): open(os.path.join(P, x["id"] + ".jpg"), "wb").write(open(pc, "rb").read()); print("🖼️", x["id"], "← पीस वाली फोटो")
                else: warn.append(f"फोटो का निशान है पर फ़ाइल नहीं: {x['name']}")
            if len(x["name"]) > 24 and x.get("short", "") == x["name"][:24]: warn.append(f"छोटा नाम (short) कटा हुआ — खुद लिखो: {x['name']}")
            if x.get("mfr") and x["mfr"] not in cids: warn.append(f"🏭 कंपनी {x['mfr']} किसी खेप की companies में नहीं: {x['name']}")
            if x.get("sub") == "tob" and not x.get("secret"): warn.append(f"🔒 तम्बाकू पर secret कोड नहीं: {x['name']}")
    print(f"🔍 {len(seen)} सामान, {len(idx['packs'])} खेप · {len(warn)} चेतावनी")
    for w in warn[:60]: print("  ⚠", w)
    return warn


if __name__ == "__main__":
    if len(sys.argv) >= 3 and sys.argv[1] == "add": add(sys.argv[2])
    elif len(sys.argv) >= 2 and sys.argv[1] == "check": check()
    else: print(__doc__)
