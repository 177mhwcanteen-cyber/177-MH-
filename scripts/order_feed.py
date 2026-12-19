#!/usr/bin/env python3
"""🛟 ऑर्डर-पेज की स्थिर भाव-सूची — हर 30 मिनट (15-12-2026, विक्रम जी: "मेन्यू कभी बंद न हो")

15-12 को 11:17 पर Firebase की रोज़ की मुफ़्त सीमा (50,000 पढ़ाई) भर गई → ग्राहक-पेज "Loading…" पर अटका, फ़ास्ट फ़ूड गायब।
अब GitHub Action (order-feed.yml) हर 30 मिनट Firebase से *एक बार* सार्वजनिक pub/rates पढ़कर शाखा `order-feed` में रखता है;
ग्राहक-पेज पहले यही फ़ाइल पढ़ता है (raw.githubusercontent.com), ताज़ा हो तो Firebase छूता ही नहीं।

बनती फ़ाइलें (सब सार्वजनिक — वही जो pub/rates में पहले से सबके लिए खुला है):
  rates.json  177 की दुकान + फ़ास्ट फ़ूड: items, cfg (rk/pin बिना), ts (दुकान के फ़ोन का समय), at (कब पढ़ा, ms) — बिना t, 🔒 तम्बाकू कभी नहीं
  sx.json     सब्ज़ी एक्सप्रेस (उसका अपना Firebase) — config में stores.sabji हो तभी (भैरव में नहीं)
  phx.json    सिर्फ़ उन सामान की Firebase-फोटो जिनकी Pages वाली फोटो नहीं — हर 3 घंटे में एक बार (≈20 पढ़ाई)
⛔ बिक्री-गिनती, ₹ मुनाफ़ा, ख़रीद भाव कभी नहीं। पढ़ाई न मिले (429/नेट) तो पुरानी फ़ाइल वैसी ही — कुछ नहीं मिटता।
उपयोग:  python3 scripts/order_feed.py web/config.js <आउट-फ़ोल्डर>        जाँच:  python3 scripts/order_feed.py --test
"""
import json, os, re, sys, time, urllib.request
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import order_rank as OR

BAD = re.compile(r'"(t|rk|pin|cost|buy|cp|pur|sup)"\s*:')


def cfg(cfg_js):
    t = open(cfg_js, encoding="utf-8").read()
    pid = re.search(r'projectId:\s*"([^"]+)"', t).group(1)
    key = re.search(r'apiKey:\s*"([^"]+)"', t).group(1)
    m = re.search(r'sabji:\s*\{\s*pid:\s*"([^"]+)",\s*key:\s*"([^"]+)"', t)
    return pid, key, (m.group(1), m.group(2)) if m else None


def doc(pid, key, path):
    u = f"https://firestore.googleapis.com/v1/projects/{pid}/databases/(default)/documents/{path}?key={key}"
    d = json.load(urllib.request.urlopen(u, timeout=30))
    return OR.fsv({"mapValue": {"fields": d.get("fields", {})}})


def guard(txt, tob):
    """सार्वजनिक फ़ाइल का पहरा।"""
    assert not BAD.search(txt), "गिनती/ख़रीद का खाना"
    j = json.loads(txt)
    for i in j.get("items") or []:
        assert str(i.get("id")) not in tob and i.get("sb") != "tob", f"🔒 तम्बाकू: {i.get('id')}"
        assert not OR.TOB.search(str(i.get("n", "")) + " " + str(i.get("hi", ""))), f"🔒 तम्बाकू-नाम: {i.get('n')}"
    return True


def write(path, obj, tob):
    txt = json.dumps(obj, ensure_ascii=False, separators=(",", ":"))
    guard(txt, tob)
    open(path, "w", encoding="utf-8").write(txt)


KEY = re.compile(r"^(a|old|g\d|c\d{1,2})$")


def fghar(D, tob):
    """pub/fotoGhar.j (JSON) → सिर्फ़ फोटो-क्रम {id: {o, h}} — नोट/समय/किसने सार्वजनिक नहीं; तम्बाकू कभी नहीं।"""
    try: j = json.loads((D or {}).get("j") or "{}")
    except Exception: return None
    o = {}
    for k, v in (j or {}).items():
        if str(k) in tob or not isinstance(v, dict) or not isinstance(v.get("o"), list): continue
        oo = [x for x in v["o"] if isinstance(x, str) and KEY.match(x)][:12]
        hh = [x for x in (v.get("h") or []) if isinstance(x, str) and KEY.match(x)][:12]
        if oo: o[str(k)] = {"o": oo, "h": hh} if hh else {"o": oo}
    return o


def rates(R, tob, at):
    items = [{k: v for k, v in i.items() if k != "t"} for i in (R.get("items") or []) if isinstance(i, dict) and i.get("id")
             and str(i["id"]) not in tob and i.get("sb") != "tob" and not OR.TOB.search(str(i.get("n", "")) + " " + str(i.get("hi", "")))]
    if len(items) < 50: return None
    c = {k: v for k, v in (R.get("cfg") or {}).items() if k not in ("rk", "pin")}
    return {"items": items, "cfg": c, "phone": R.get("phone", ""), "ts": R.get("ts", 0), "at": at, "snap": 1}


def sabji(X, at, hist=None):
    items = [{k: v for k, v in i.items() if k in ("id", "n", "e", "u", "s", "c", "p", "h", "o", "r", "b")} for i in (X.get("items") or [])
             if isinstance(i, dict) and i.get("id") and not OR.TOB.search(str(i.get("n", "")) + " " + str(i.get("e", "")))]
    if not items: return None
    o = {"items": items, "ts": X.get("ts", 0), "at": at}
    if hist is not None: o["y"] = yday(hist, o)
    return o


def ist_day(ms):
    return time.strftime("%Y-%m-%d", time.gmtime(int(ms or 0) / 1000 + 5.5 * 3600))


def yday(hist, o):
    """📈 15-12 काम 8: सब्ज़ी का कल का भाव (▲▼) — sx-hist.json में हर दिन (भारत की तारीख़, भाव बनने के समय से) का आख़िरी भाव, 5 दिन।
    y = सिर्फ़ जिनका भाव पिछले दिन से अलग है। सार्वजनिक भाव ही (बिक्री भाव), कोई गिनती/ख़रीद नहीं।"""
    d = ist_day(o.get("ts") or o["at"])
    hist[d] = {str(i["id"]): i["s"] for i in o["items"] if isinstance(i.get("s"), (int, float)) and i["s"] > 0}
    for k in sorted(hist)[:-5]: hist.pop(k, None)
    prev = [k for k in sorted(hist) if k < d]
    if not prev: return {}
    P = hist[prev[-1]]
    return {k: P[k] for k, v in hist[d].items() if k in P and P[k] != v}


def main(a):
    if a[:1] == ["--test"]: return test()
    if len(a) != 2: print(__doc__); return 2
    cfg_js, out = a
    os.makedirs(out, exist_ok=True)
    pid, key, sx = cfg(cfg_js)
    tob, at, ok = OR.tob_ids(), int(time.time() * 1000), True
    try:
        R = doc(pid, key, "pub/rates")
        o = rates(R, tob, at)
        if o: write(os.path.join(out, "rates.json"), o, tob); print(f"✓ rates.json: {len(o['items'])} सामान")
        else: print("⚠ बहुत कम सामान — rates.json वैसी ही")
    except Exception as e:
        R, ok = None, False; print("⚠ 177 का pub/rates नहीं मिला (पुरानी फ़ाइल वैसी ही):", str(e)[:120])
        rp, seed = os.path.join(out, "rates.json"), os.path.join(os.path.dirname(cfg_js), "order", "rates.json")
        if not os.path.exists(rp) and os.path.exists(seed):  # पहली बार: रोज़ वाली Pages-नकल से शुरू, at = उसका असली समय (पेज "भाव … बजे के" दिखाए)
            S = json.load(open(seed, encoding="utf-8")); o = rates(S, tob, int(S.get("ts") or 0))
            if o: write(rp, o, tob); print(f"✓ rates.json (रोज़ वाली नकल से): {len(o['items'])} सामान")
    if sx:
        try:
            hp = os.path.join(out, "sx-hist.json")
            try: hist = json.load(open(hp, encoding="utf-8"))
            except Exception: hist = {}
            o = sabji(doc(sx[0], sx[1], "pub/rates"), at, hist)
            if o:
                write(os.path.join(out, "sx.json"), o, tob); write(hp, hist, tob)
                print(f"✓ sx.json: {len(o['items'])} सब्ज़ी · कल से बदले भाव {len(o.get('y') or {})}")
        except Exception as e:
            print("⚠ सब्ज़ी का pub/rates नहीं मिला:", str(e)[:120])
    # 📸 19-12 फोटो-घर: मालिक का चुना फोटो-क्रम (pub/fotoGhar) → fg.json — ग्राहक-पेज यहीं से पढ़े (docs/फोटो-घर-प्रॉम्प्ट-19-12.txt)
    try:
        fg = fghar(doc(pid, key, "pub/fotoGhar"), tob)
        if fg is not None: write(os.path.join(out, "fg.json"), {"j": fg, "at": at}, tob); print(f"✓ fg.json: {len(fg)} सामान का फोटो-क्रम")
    except Exception as e:
        print("⚠ फोटो-घर का क्रम नहीं मिला (पुरानी fg.json वैसी ही):", str(e)[:120])
    # 📸 फोटो: सिर्फ़ बिना Pages-फोटो वाले सामान, हर 3 घंटे में एक बार
    need = {str(i["id"]) for i in ((R or {}).get("items") or []) if isinstance(i, dict) and i.get("id") and not i.get("p")} - tob
    pp = os.path.join(out, "phx.json")
    try: old = json.load(open(pp, encoding="utf-8"))
    except Exception: old = {}
    if R and need and at - int(old.get("at", 0)) > 3 * 3600e3:
        try:
            x = doc(pid, key, "pub/phx")
            n, v, m = int(x.get("n") or 0), str(x.get("v") or ""), {}
            if v and v == old.get("v") and set(old.get("m") or {}) >= need & set(old.get("m") or {}):
                m = {k: s for k, s in (old.get("m") or {}).items() if k in need}
            else:
                for k in range(min(n, 60)):
                    try: m.update({i: s for i, s in ((doc(pid, key, f"pub/ph_{k}") or {}).get("m") or {}).items() if i in need})
                    except Exception: pass
            write(pp, {"v": v, "m": m, "at": at}, tob); print(f"✓ phx.json: {len(m)} फोटो")
        except Exception as e:
            print("⚠ फोटो नहीं मिलीं:", str(e)[:120])
    return 0 if ok else 0


def test():
    R = {"items": [{"id": f"x{k}", "n": f"ITEM {k}", "s": 10, "t": 99, "r": k + 1} for k in range(60)] +
         [{"id": "g1", "n": "GOLD FLAKE CIGARETTE", "s": 20}, {"id": "g2", "n": "RAJNIGANDHA", "s": 5}, {"id": "g3", "n": "X", "sb": "tob", "s": 1}],
         "cfg": {"on": True, "rk": {"a": 1}, "pin": {"b": 1}}, "ts": 5}
    o = rates(R, {"g9"}, 123)
    assert o and len(o["items"]) == 60 and o["at"] == 123 and "rk" not in o["cfg"] and "pin" not in o["cfg"]
    assert not any("t" in i for i in o["items"])
    guard(json.dumps(o), set())
    try: guard(json.dumps({"items": [{"id": "a", "n": "B", "t": 3}]}), set()); raise SystemExit("❌ t पकड़ा नहीं")
    except AssertionError: pass
    try: guard(json.dumps({"items": [{"id": "a", "n": "VIMAL PAN MASALA"}]}), set()); raise SystemExit("❌ तम्बाकू पकड़ा नहीं")
    except AssertionError: pass
    assert rates({"items": R["items"][:10]}, set(), 1) is None
    s = sabji({"items": [{"id": "tamatar", "n": "टमाटर", "e": "Tomato", "s": 30, "zz": 1}], "ts": 9}, 7)
    assert s["items"][0] == {"id": "tamatar", "n": "टमाटर", "e": "Tomato", "s": 30} and s["at"] == 7
    H = {}
    d1 = int(time.mktime(time.strptime("2026-12-14 04:00", "%Y-%m-%d %H:%M")) * 1000)
    o1 = sabji({"items": [{"id": "tamatar", "s": 30}, {"id": "aloo", "s": 25}], "ts": d1}, d1, H)
    assert o1["y"] == {}
    o2 = sabji({"items": [{"id": "tamatar", "s": 35}, {"id": "aloo", "s": 25}, {"id": "kela", "s": 50}], "ts": d1 + 864e5}, d1 + 864e5, H)
    assert o2["y"] == {"tamatar": 30} and len(H) == 2, o2
    o3 = sabji({"items": [{"id": "tamatar", "s": 32}], "ts": d1 + 864e5 + 3600e3}, d1, H)
    assert o3["y"] == {"tamatar": 30} and len(H) == 2
    print("✅ order_feed जाँच पास"); return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
