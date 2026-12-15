#!/usr/bin/env python3
"""🔥 ग्राहक-पेज का बिक्री-क्रम → web/order/rank.json (14-12-2026, विक्रम जी: "जो सबसे ज़्यादा बिकता है वही सबसे ऊपर")

क्रम असल में दुकान का (मालिक का) फोन रोज़ एक बार गिनता है — पिछले 30 दिन की बिक्री, आख़िरी 7 दिन ×2 (web/se-online.js SON.rankCalc) —
और सार्वजनिक pub/rates के हर सामान में सिर्फ़ उसका क्रम `r` (1 = सबसे ज़्यादा) रखता है। यह स्क्रिप्ट (GitHub Actions: order-rank.yml, रोज़)
वही क्रम पढ़कर स्थिर फ़ाइल बनाती है, ताकि ग्राहक-पेज को Firebase से कुछ न पढ़ना पड़े तब भी क्रम रहे।

⛔ फ़ाइल में सिर्फ़ {सामान-id: क्रम} — बिक्री की गिनती, ₹, मुनाफ़ा, ख़रीद भाव कभी नहीं (रिपो सार्वजनिक है)। 🔒 तम्बाकू कभी नहीं।
उपयोग:
  python3 scripts/order_rank.py --fetch web/config.js web/order/rank.json     # pub/rates (सार्वजनिक, बिना लॉगिन) से
  python3 scripts/order_rank.py --file rates.json web/order/rank.json          # सादे JSON (items[]) से — जाँच/हाथ से
"""
import json, os, re, sys, urllib.request, datetime, glob

TOB = re.compile(r"CIGAR|BIDI|BEEDI|GUTKA|GUTKHA|TOBAC|KHAINI|ZARDA|PAN ?MASALA|VIMAL|RAJNIGANDHA|TULSI ?MIX|NEVLA|COOL ?LIP|तम्बाकू|गुटखा|बीड़ी|सिगरेट|पान मसाला", re.I)


def tob_ids(root="."):
    s = set()
    for f in glob.glob(os.path.join(root, "web/data/items/*.json")):
        try:
            d = json.load(open(f, encoding="utf-8"))
        except Exception:
            continue
        for i in (d.get("items") or []) if isinstance(d, dict) else []:
            if isinstance(i, dict) and (i.get("sub") == "tob" or i.get("secret")):
                s.add(str(i.get("id")))
    return s


def fsv(v):
    if v is None: return None
    for k in ("stringValue", "booleanValue"):
        if k in v: return v[k]
    if "integerValue" in v: return int(v["integerValue"])
    if "doubleValue" in v: return v["doubleValue"]
    if "nullValue" in v: return None
    if "arrayValue" in v: return [fsv(x) for x in v["arrayValue"].get("values", [])]
    if "mapValue" in v: return {k: fsv(x) for k, x in v["mapValue"].get("fields", {}).items()}
    return None


def fetch(cfg_js):
    t = open(cfg_js, encoding="utf-8").read()
    pid = re.search(r'projectId:\s*"([^"]+)"', t).group(1)
    key = re.search(r'apiKey:\s*"([^"]+)"', t).group(1)
    u = f"https://firestore.googleapis.com/v1/projects/{pid}/databases/(default)/documents/pub/rates?key={key}"
    d = json.load(urllib.request.urlopen(u, timeout=30))
    return fsv({"mapValue": {"fields": d.get("fields", {})}})


def build(R, tob=frozenset()):
    """सिर्फ़ क्रम: फोन का r हो तो वही (उसी क्रम में दोबारा 1, 2, 3…), नहीं तो पुराना t (बिलों की गिनती) → क्रम।"""
    items = [i for i in (R.get("items") or []) if isinstance(i, dict) and i.get("id")]
    ok = [i for i in items if str(i["id"]) not in tob and i.get("sb") != "tob" and not TOB.search(str(i.get("n", "")) + " " + str(i.get("hi", "")))]
    has_r = [i for i in ok if isinstance(i.get("r"), (int, float)) and i["r"] > 0]
    if has_r:
        L = sorted(has_r, key=lambda i: (i["r"], str(i["id"])))
    else:
        L = sorted([i for i in ok if isinstance(i.get("t"), (int, float)) and i["t"] > 0], key=lambda i: (-i["t"], str(i["id"])))
    return {str(i["id"]): k + 1 for k, i in enumerate(L)}


def check(doc, tob=frozenset()):
    """सार्वजनिक फ़ाइल का पहरा — कुछ गड़बड़ हो तो फ़ाइल नहीं लिखी जाती।"""
    assert set(doc) <= {"v", "d", "note", "r"}, f"अनजान खाने: {set(doc)}"
    r = doc["r"]
    assert isinstance(r, dict)
    vals = sorted(r.values())
    assert all(isinstance(v, int) and not isinstance(v, bool) for v in vals), "क्रम पूरे अंक हों"
    assert vals == list(range(1, len(vals) + 1)), "क्रम 1, 2, 3… लगातार हो (गिनती नहीं)"
    txt = json.dumps(doc, ensure_ascii=False)
    assert "₹" not in txt and "Rs" not in txt, "₹ नहीं"
    bad = [k for k in r if k in tob or TOB.search(k)]
    assert not bad, f"🔒 तम्बाकू: {bad[:5]}"
    return True


def snapshot(R, tob, path):
    """🛟 स्थिर भाव-सूची (Firebase की सीमा भरे तो ग्राहक-पेज इसी से): pub/rates जैसी ही (वह भी सार्वजनिक), बिना t; तम्बाकू कभी नहीं।"""
    items = [{k: v for k, v in i.items() if k != "t"} for i in (R.get("items") or []) if isinstance(i, dict) and i.get("id")
             and str(i["id"]) not in tob and i.get("sb") != "tob" and not TOB.search(str(i.get("n", "")) + " " + str(i.get("hi", "")))]
    if len(items) < 50: return False
    cfg = {k: v for k, v in (R.get("cfg") or {}).items() if k not in ("rk", "pin")}
    json.dump({"items": items, "cfg": cfg, "phone": R.get("phone", ""), "ts": R.get("ts", 0), "snap": 1}, open(path, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    return True


def main(a):
    if len(a) >= 5 and a[3] == "--rates":
        R0 = fetch(a[1]) if a[0] == "--fetch" else json.load(open(a[1], encoding="utf-8"))
        print("🛟 rates.json", "✓" if snapshot(R0, tob_ids(), a[4]) else "— बहुत कम सामान, नहीं बदली")
        a = a[:3]
        globals()["_R0"] = R0
    if len(a) != 3 or a[0] not in ("--fetch", "--file"):
        print(__doc__); return 2
    R = globals().get("_R0") or (fetch(a[1]) if a[0] == "--fetch" else json.load(open(a[1], encoding="utf-8")))
    tob = tob_ids()
    r = build(R, tob)
    if not r:
        print("⚠ क्रम नहीं मिला — पुरानी फ़ाइल वैसी ही"); return 0
    try:
        old = json.load(open(a[2], encoding="utf-8"))
    except Exception:
        old = {}
    if old.get("r") == r:
        print(f"= क्रम वही ({len(r)} सामान) — फ़ाइल नहीं बदली"); return 0
    ist = datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(hours=5, minutes=30)
    doc = {"v": 1, "d": ist.strftime("%Y-%m-%d"), "note": "Order of items on the order page: 1 = sells most. Ranks only - no counts, no prices.", "r": r}
    check(doc, tob)
    json.dump(doc, open(a[2], "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print(f"✓ {a[2]}: {len(r)} सामान का क्रम")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
