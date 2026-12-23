#!/usr/bin/env python3
"""🔍 खेप-जाँच (23-12-2026, विक्रम जी: "जो भी चीज़ ऐड करूँ वह प्रॉपर ऐड हो जानी चाहिए बिना किसी गलती के")

हर खेप (web/data/items/S-*.json) में जो लिखा — नया सामान, बदला भाव/नाम — उसे फ़ोन की असली सूची
(web/order/rates.json, मालिक का फ़ोन pub/rates में रखता है, order-rank Action रोज़ लाता है) से मिलाता है।
जो चीज़ खेप में है पर फ़ोन पर नहीं चढ़ी / भाव अलग है, उसकी सूची docs/khep-jaanch.md में — अगला Claude खाता सबसे पहले यही देखे।

उपयोग:  python3 scripts/khep_jaanch.py [--days 30] [--out docs/khep-jaanch.md]
⚠ rates.json में सिर्फ़ ऑनलाइन दिखने वाला सामान होता है (तम्बाकू/छिपा/बंद नहीं) — वे "जाँच नहीं हो सकी" में।
⛔ इसमें कोई ख़रीद भाव/सप्लायर नहीं लिखा जाता (सार्वजनिक रिपो)।
"""
import datetime, json, os, re, sys

R = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
D = os.path.join(R, "web", "data", "items")


def arg(n, d):
    return sys.argv[sys.argv.index(n) + 1] if n in sys.argv else d


def main():
    days = int(arg("--days", "30")); out = arg("--out", os.path.join(R, "docs", "khep-jaanch.md"))
    rates = json.load(open(os.path.join(R, "web", "order", "rates.json"), encoding="utf8"))
    live = {x["id"]: x for x in rates.get("items", [])}
    ts = rates.get("ts") or 0
    rt = datetime.datetime.fromtimestamp(ts / 1000, datetime.timezone(datetime.timedelta(hours=5, minutes=30))) if ts else None
    since = (datetime.date.today() - datetime.timedelta(days=days)).strftime("%Y%m%d")
    want = {}  # id → {sale, name, pack, date, tob}
    for f in sorted(os.listdir(D)):
        m = re.match(r"S-(\d{8})-\d+\.json$", f)
        if not m: continue
        d = json.load(open(os.path.join(D, f), encoding="utf8"))
        for x in d.get("items", []):
            i = x.get("id")
            if not i: continue
            w = want.setdefault(i, {})
            u = x.get("upd") or {}
            s = (u.get("sale") or {}).get("to") if isinstance(u.get("sale"), dict) else None
            if s is None and "sale" in x and not w.get("sale"): s = x["sale"]   # पहली बार का भाव (बाद का सीधा भाव फ़ोन नहीं लगाता)
            if s is not None:
                if w.get("sale") is not None and w["sale"] not in w.setdefault("hist", []): w["hist"].append(w["sale"])
                w["sale"] = s; w["sp"] = f[:-5]
            if x.get("name") and not w.get("name"): w["name"] = x["name"]
            if isinstance(u.get("active"), dict) and u["active"].get("to") is False: w["off"] = True
            if x.get("sub") == "tob" or x.get("secret"): w["tob"] = True
            if x.get("find") or x.get("packOf"): w["skip"] = True
            w["last"] = m.group(1)
    miss, diff, nochk = [], [], []
    for i, w in want.items():
        if w.get("last", "0") < since or w.get("skip") or w.get("off"): continue
        L = live.get(i)
        if not L:
            (nochk if w.get("tob") else miss).append((i, w)); continue
        if w.get("sale") not in (None, "") and abs(float(L.get("s") or 0) - float(w["sale"])) > 0.01:
            old = any(abs(float(L.get("s") or 0) - float(h)) < 0.01 for h in w.get("hist", []) if h not in (None, ""))
            diff.append((i, w, L.get("s"), old))
    lines = [f"# 🔍 खेप-जाँच — {datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=5, minutes=30))).strftime('%d-%m-%Y %H:%M')} IST",
             f"पिछले {days} दिन की खेपें बनाम फ़ोन की असली सूची (rates.json, {rt.strftime('%d-%m %H:%M') if rt else '?'})।",
             "फ़ोन पर तभी चढ़ता है जब मालिक का फ़ोन ऐप खोले — rates.json रोज़ 03:20 आता है, इसलिए आज की खेप कल दिखेगी।", ""]
    A = [t for t in diff if t[3]]; B = [t for t in diff if not t[3]]
    lines.append(f"## ❌ खेप नहीं लगी ({len(A)}) — फ़ोन पर अब भी पुराना भाव (ठीक करना है: नई खेप, pack.py अपने-आप upd बनाता है)")
    for i, w, s, _ in sorted(A, key=lambda t: t[1].get("last", ""), reverse=True):
        lines.append(f"- `{i}` {w.get('name','')}: खेप {w['sp']} → ₹{w['sale']} · फ़ोन पर ₹{s}")
    lines.append(f"\n## ✏️ फ़ोन पर अलग भाव ({len(B)}) — शायद ऐप में हाथ से बदला (priceLog देखें) — विक्रम जी से पूछे बिना न बदलें")
    for i, w, s, _ in sorted(B, key=lambda t: t[1].get("last", ""), reverse=True):
        lines.append(f"- `{i}` {w.get('name','')}: खेप {w['sp']} → ₹{w['sale']} · फ़ोन पर ₹{s}")
    lines.append(f"\n## ⏳ फ़ोन पर नहीं मिला ({len(miss)}) — नया/छिपा/ऑनलाइन बंद या अभी चढ़ा नहीं")
    for i, w in sorted(miss, key=lambda t: t[1].get("last", ""), reverse=True)[:150]:
        lines.append(f"- `{i}` {w.get('name','')} (आख़िरी खेप {w.get('last')})")
    lines.append(f"\n## 🔒 जाँच नहीं हो सकी ({len(nochk)}) — तम्बाकू ऑनलाइन सूची में कभी नहीं")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    open(out, "w", encoding="utf8").write("\n".join(lines) + "\n")
    print(f"🔍 खेप नहीं लगी {len(A)} · फ़ोन पर अलग {len(B)} · फ़ोन पर नहीं {len(miss)} · जाँच नहीं {len(nochk)} → {os.path.relpath(out, R)}")
    for i, w, s, _ in A[:30]: print(f"  ❌ {w.get('name','')} खेप ₹{w['sale']} · फ़ोन ₹{s}")


if __name__ == "__main__":
    main()
