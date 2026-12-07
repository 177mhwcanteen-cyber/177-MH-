#!/usr/bin/env python3
"""📥 भैरव में स्टॉक चढ़ाना — विक्रम जी का आसान तरीका (07-12-2026). पूरा तरीका: docs/भैरव-स्टॉक-चढ़ाना.txt

विक्रम जी भेजते हैं: बारकोड/नाम + गिनती ("8901063092303 5", "आटा 5 पैकेट", "गुड डे काजू 12")।
यह स्क्रिप्ट 177 की पहचान-सूची (web/data/pehchan/index.json) से सामान पहचानकर भैरव की खेप का कच्चा रूप बनाती है:
  हर पहचाना सामान = पहचान (नाम/भाव/बारकोड/फोटो) + "inq": गिनती  → ऐप में मौजूदा स्टॉक में जुड़ता है (एक खेप-सामान एक ही बार)।
जो पक्का न पहचाना जाए (कई मिलते-जुलते / कुछ नहीं) — वह "पूछना है" में; अंदाज़े से कभी नहीं।

उपयोग (भैरव रिपो में):
  python3 scripts/stock_add.py "8901063092303 5" "आटा 5 पैकेट" ...      # या  -f लाइनें.txt
     → /tmp/bhairav-stock-<समय>.json (कच्ची खेप) + स्क्रीन पर: पहचाना / पूछना है
  python3 scripts/pack.py add /tmp/bhairav-stock-<समय>.json            # खेप web/data/items में (org bhairav)
  फिर build → टेस्ट → push → विक्रम जी "ऐप अपडेट करें" (मालिक के फोन पर अपने-आप चढ़ती है)
"""
import json, os, re, sys, time, unicodedata

R = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
PEH = os.path.join(R, "web", "data", "pehchan", "index.json")
UNITW = r"(पैकेट|पैकिट|पीस|पिस|डिब्बे?|डिब्बा|बॉक्स|किलो|kg|किग्रा|pcs?|pkt|packets?|nos?|ग्राम|लीटर|बोतल|कार्टून)"

def org():
    t = open(os.path.join(R, "web", "config.js"), encoding="utf8").read()
    m = re.search(r'org:\s*"([a-z0-9]+)"', t); return m.group(1) if m else ""

def norm(s):
    s = unicodedata.normalize("NFC", str(s or "").lower())
    s = s.replace("़", "")  # नुक़्ता
    return re.sub(r"[^\wऀ-ॿ]+", " ", s).strip()

def parse(line):
    """'आटा 5 पैकेट' → ('आटा', 5.0, 'पैकेट')"""
    s = line.strip()
    m = re.search(r"(\d+(?:\.\d+)?)\s*" + UNITW + r"?\s*$", s, re.I)
    if not m:
        return s, None, ""
    q = float(m.group(1)); u = m.group(2) or ""
    what = s[:m.start()].strip(" -:=x×,")
    if not what and re.fullmatch(r"\d{8,14}", s):  # सिर्फ़ बारकोड, गिनती नहीं
        return s, None, ""
    return what, q, u

def score(x, words):
    hay = norm(" ".join(str(x.get(k) or "") for k in ("n", "sh", "hi", "br", "sz")))
    hit = sum(1 for w in words if w and w in hay)
    return hit / max(1, len(words))

def find(what, items, by_bc):
    w = what.strip()
    if re.fullmatch(r"\d{8,14}", w):
        x = by_bc.get(w) or by_bc.get(w.lstrip("0")) or by_bc.get("0" + w)
        return ([x] if x else []), "बारकोड"
    words = [t for t in norm(w).split() if len(t) > 1 or t.isdigit()]
    if not words:
        return [], "नाम"
    sc = sorted(((score(x, words), x) for x in items), key=lambda z: -z[0])
    best = [x for s, x in sc if s >= 0.999]
    if len(best) == 1:
        return best, "नाम"
    if len(best) > 1:
        return best[:6], "नाम"
    good = [x for s, x in sc if s >= 0.5][:6]
    return good, "नाम (आधा मेल)"

def main():
    if org() != "bhairav":
        sys.exit("⛔ यह स्क्रिप्ट भैरव रिपो के लिए है (web/config.js में org \"bhairav\")")
    args = sys.argv[1:]
    lines = []
    if args[:1] == ["-f"]:
        lines = [l for l in open(args[1], encoding="utf8").read().splitlines() if l.strip()]
    else:
        lines = [a for a in args if a.strip()]
    if not lines:
        sys.exit(__doc__)
    peh = json.load(open(PEH, encoding="utf8"))
    items = peh["items"]; by_bc = {}
    for x in items:
        for b in x.get("b", []): by_bc.setdefault(b, x)
    ok, ask = [], []
    for ln in lines:
        what, q, u = parse(ln)
        if q is None or q <= 0:
            ask.append((ln, "गिनती नहीं मिली — कितने?", [])); continue
        hits, how = find(what, items, by_bc)
        if len(hits) == 1 and how != "नाम (आधा मेल)":
            x = hits[0]
            if x.get("pk") and re.search(r"पीस|pcs?|nos?", u, re.I):
                p = next((y for y in items if y["id"] == x["pk"]), None)
                if p: x = p
            ok.append((ln, x, q, u, how))
        else:
            ask.append((ln, "कई मिलते-जुलते — कौन-सा?" if hits else "पहचान-सूची में नहीं — फोटो भेजें / नाम-MRP बताएँ", hits))
    ts = time.strftime("%Y%m%d-%H%M")
    bill = "vikram-" + ts
    out = {"org": "bhairav", "date": time.strftime("%Y-%m-%d"), "by": "Claude (विक्रम जी की सूची)", "note": "📥 स्टॉक चढ़ाना " + ts + " — 177 की पहचान-सूची से", "items": []}
    seen = {}
    for ln, x, q, u, how in ok:
        if x["id"] in seen:
            seen[x["id"]]["inq"] += q; continue
        it = {"id": x["id"], "name": x["n"], "short": x.get("sh") or x["n"][:24], "hi": x.get("hi", ""), "brand": x.get("br", ""), "size": x.get("sz", ""),
              "cat": x.get("c", "kirana"), "sub": x.get("sb", ""), "unit": x.get("u", "pc"), "barcode": ",".join(x.get("b", [])),
              "mrp": x.get("m", 0), "sale": x.get("s") or x.get("m", 0), "perPack": x.get("pp", 0), "inq": q, "bill": bill}
        if x.get("pk"): it["packOf"] = x["pk"]
        if x.get("p"):
            f = os.path.join(R, "web", "data", "pehchan", "p", x["id"] + ".jpg")
            if os.path.isfile(f): it["photo"] = f
        if x.get("em"): it["emoji"] = x["em"]
        out["items"].append(it); seen[x["id"]] = it
    path = f"/tmp/bhairav-stock-{ts}.json"
    json.dump(out, open(path, "w", encoding="utf8"), ensure_ascii=False, indent=1)
    print(f"✅ पहचाना: {len(out['items'])} सामान")
    for ln, x, q, u, how in ok:
        print(f"   • {ln}  →  {x['n']} (₹{x.get('s') or x.get('m')}) +{q:g}  [{how}]")
    if ask:
        print(f"❓ पूछना है ({len(ask)}):")
        for ln, why, hits in ask:
            print(f"   • {ln}  —  {why}")
            for h in hits[:6]: print(f"        - {h['n']}  (MRP ₹{h.get('m', '?')}, बारकोड {','.join(h.get('b', []))})")
    print(f"\nखेप का कच्चा रूप: {path}\nअगला: python3 scripts/pack.py add {path}")

if __name__ == "__main__":
    main()
