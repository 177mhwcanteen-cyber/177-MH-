#!/usr/bin/env python3
"""🆔 14-12-2026 (विक्रम जी, "डेटा ही ताक़त है" — पक्की पहचान): ख़रीद-बही की हर लाइन ऐप के सामान से जुड़े।

  python3 scripts/bahi_link.py <हिसाब-रिपो>            → सिर्फ़ देखो (क्या जुड़ेगा, क्या सुझाव)
  python3 scripts/bahi_link.py <हिसाब-रिपो> --apply    → बारकोड पक्का मिले तो लाइन में iid भरो (+ "lk":"bc")
  python3 scripts/bahi_link.py --test                  → अपनी जाँच

नियम:
- 🔒 अपने-आप सिर्फ़ बारकोड से — और सिर्फ़ तब जब ठीक एक ही सामान मिले। पहले से भरा iid/fit कभी नहीं बदलता।
- 🔤 नाम से मिलान सिर्फ़ **सुझाव** — kharid-bahi/jodna.md में लिखा जाता है; Claude/विक्रम जी देखकर iid भरें।
- सामान की सूची: ऐप-रिपो की खेपें (web/data/items/*.json) + web/migrate.json। इसमें कोई भाव नहीं लिखा जाता।
- कुछ नहीं मिटता — सिर्फ़ खाली iid भरता है (बही की पुरानी बात वैसी ही)।
"""
import glob, json, os, re, sys

APP = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
STOP = {"THE", "AND", "OF", "NEW", "PKT", "PC", "PCS", "NOS", "BOX", "X", "WITH", "PACK", "FREE"}


def bc_keys(v):
    d = re.sub(r"\D", "", str(v or ""))
    if len(d) < 6:
        return set()
    k = {d, d.lstrip("0")}
    if len(d) == 12:
        k.add("0" + d)
    if len(d) == 13 and d.startswith("0"):
        k.add(d[1:])
    return {x for x in k if x}


def toks(s):
    s = str(s or "").upper()
    s = re.sub(r"(\d+)\s*(G|GM|GMS|GRAM|KG|ML|L|LTR)\b", lambda m: m.group(1) + {"GM": "G", "GMS": "G", "GRAM": "G", "LTR": "L"}.get(m.group(2), m.group(2)), s)
    return {t for t in re.findall(r"[A-Z0-9]+", s) if len(t) > 1 and t not in STOP}


def items(app=APP):
    """ऐप का सामान: {id: {id,nm,bc:set,t:set}} — खेपें + migrate (बाद वाली खेप जीतती है)"""
    I = {}

    def put(it):
        if not isinstance(it, dict) or not it.get("id") or it.get("active") is False:
            return
        o = I.setdefault(it["id"], {"id": it["id"], "nm": "", "bc": set(), "t": set()})
        nm = it.get("short") or it.get("name") or o["nm"]
        o["nm"] = nm
        for k in ("bc", "bc2", "bcs", "codes"):
            v = it.get(k)
            for x in (v if isinstance(v, list) else [v]):
                o["bc"] |= bc_keys(x)
        m = re.fullmatch(r"b(\d{8,14})", str(it["id"]))  # खेप में बारकोड वाले सामान की id = b<बारकोड>
        if m:
            o["bc"] |= bc_keys(m.group(1))
        o["t"] = toks(it.get("name")) | toks(it.get("short")) | toks(it.get("brand"))

    try:
        m = json.load(open(os.path.join(app, "web/migrate.json"), encoding="utf8"))
        for k, v in (m.get("items") or {}).items():
            if isinstance(v, dict):
                put({"id": k, **v})
    except Exception:
        pass
    for f in sorted(glob.glob(os.path.join(app, "web/data/items/*.json"))):
        if os.path.basename(f) == "index.json":
            continue
        try:
            d = json.load(open(f, encoding="utf8"))
        except Exception:
            continue
        L = d.get("items") or []
        for it in (L.values() if isinstance(L, dict) else L):
            put(it)
    return I


def match(line, I, BC):
    """→ ("bc", id) पक्का | ("nm", [(अंक,id),…]) सुझाव | (None, None)"""
    for k in bc_keys(line.get("bc")) | bc_keys(line.get("bcOuter")):
        ids = BC.get(k)
        if ids and len(ids) == 1:
            return "bc", next(iter(ids))
    t = toks(line.get("nm"))
    if len(t) < 2:
        return None, None
    S = []
    for o in I.values():
        if not o["t"]:
            continue
        j = len(t & o["t"]) / len(t | o["t"])
        if j >= 0.4 and len(t & o["t"]) >= 2:
            S.append((round(j, 2), o["id"]))
    S.sort(reverse=True)
    return ("nm", S[:3]) if S else (None, None)


def bc_index(I):
    BC = {}
    for o in I.values():
        for k in o["bc"]:
            BC.setdefault(k, set()).add(o["id"])
    return BC


NOTITEM = re.compile(r"WAGE|MAZDOOR|मज़दूर|मजदूर|ROUND|FREIGHT|भाड़ा|भाडा|LABOU?R|DISCOUNT|छूट|GST|CGST|SGST|IGST|TCS", re.I)


def run(hisab, apply=False, app=APP, quiet=False):
    I = items(app)
    BC = bc_index(I)
    files = sorted(glob.glob(os.path.join(hisab, "kharid-bahi/data/bills/*.json")))
    tot = linked = auto = 0
    sug = []
    for f in files:
        b = json.load(open(f, encoding="utf8"))
        ch = False
        for i, l in enumerate(b.get("lines") or []):
            if NOTITEM.search(str(l.get("nm") or "")):
                continue
            tot += 1
            if l.get("iid") or l.get("fit"):
                linked += 1
                continue
            how, r = match(l, I, BC)
            if how == "bc":
                auto += 1
                if apply:
                    l["iid"] = r
                    l["lk"] = "bc"
                    ch = True
            elif how == "nm":
                sug.append((os.path.basename(f)[:-5], i, l.get("nm"), [(s, x, I[x]["nm"]) for s, x in r]))
        if ch:
            with open(f, "w", encoding="utf8") as w:
                json.dump(b, w, ensure_ascii=False, indent=1)
                w.write("\n")
    md = ["# 🆔 ख़रीद-लाइन ↔ ऐप का सामान — नाम से सुझाव (अपने-आप नहीं भरे)", "",
          f"कुल सामान-लाइनें **{tot}** · पहले से जुड़ी **{linked}** · बारकोड से पक्की **{auto}**{' (भर दीं)' if apply else ''} · नाम से सुझाव **{len(sug)}**", "",
          "> सुझाव ठीक लगे तो बिल की उस लाइन में `\"iid\": \"<id>\"` भरें (scripts/bahi_link.py ऐप-रिपो में)। 🔒 इसमें कोई भाव नहीं।", "",
          "| बिल | लाइन | बिल पर नाम | सुझाव (अंक · id · ऐप में नाम) |", "|---|---|---|---|"]
    for bid, i, nm, r in sug:
        md.append(f"| {bid} | {i + 1} | {str(nm).replace('|', '/')} | " + "<br>".join(f"{s} · `{x}` · {str(n).replace('|', '/')}" for s, x, n in r) + " |")
    if hisab and os.path.isdir(os.path.join(hisab, "kharid-bahi")):
        p = os.path.join(hisab, "kharid-bahi/jodna.md")
        txt = "\n".join(md) + "\n"
        if not os.path.exists(p) or open(p, encoding="utf8").read() != txt:
            open(p, "w", encoding="utf8").write(txt)
    if not quiet:
        print(f"सामान {len(I)} · लाइनें {tot} · जुड़ी {linked} · बारकोड से {auto} · सुझाव {len(sug)}")
    return {"tot": tot, "linked": linked, "auto": auto, "sug": len(sug)}


def test():
    import tempfile
    T = tempfile.mkdtemp()
    A = os.path.join(T, "app")
    H = os.path.join(T, "his")
    os.makedirs(A + "/web/data/items")
    os.makedirs(H + "/kharid-bahi/data/bills")
    json.dump({"_org": "x", "items": {"m1": {"name": "TATA SALT 1KG", "bc": "8901058000177"}}}, open(A + "/web/migrate.json", "w"))
    json.dump({"items": [{"id": "p1", "name": "PARLE G BISCUIT 100GM", "short": "PARLE G 100G", "bc": "089010719"},
                         {"id": "p2", "name": "DUP ONE", "bc": "8900000000011"}, {"id": "p3", "name": "DUP TWO", "bc": "8900000000011"},
                         {"id": "p4", "name": "OLD", "bc": "8901111111111", "active": False}]}, open(A + "/web/data/items/S-1.json", "w"))
    bill = {"lines": [{"nm": "TATA NAMAK", "bc": "8901058000177"},           # बारकोड → m1
                      {"nm": "PARLE-G 100 gm biscuit"},                     # नाम → सुझाव p1
                      {"nm": "X", "bc": "8900000000011"},                   # दो सामान पर एक बारकोड → नहीं
                      {"nm": "Y", "bc": "8901111111111"},                   # बंद सामान → नहीं
                      {"nm": "Z", "bc": "8901058000177", "iid": "keep"},    # पहले से भरा → वैसा ही
                      {"nm": "ROUND OFF"}]}
    json.dump(bill, open(H + "/kharid-bahi/data/bills/b1.json", "w"))
    r = run(H, apply=False, app=A, quiet=True)
    assert r == {"tot": 5, "linked": 1, "auto": 1, "sug": 1}, r
    assert "iid" not in json.load(open(H + "/kharid-bahi/data/bills/b1.json"))["lines"][0]
    run(H, apply=True, app=A, quiet=True)
    L = json.load(open(H + "/kharid-bahi/data/bills/b1.json"))["lines"]
    assert L[0]["iid"] == "m1" and L[0]["lk"] == "bc", L[0]
    assert "iid" not in L[1] and "iid" not in L[2] and "iid" not in L[3] and L[4]["iid"] == "keep", L
    j = open(H + "/kharid-bahi/jodna.md", encoding="utf8").read()
    assert "`p1`" in j and "rate" not in j, j
    assert bc_keys("089010719") == {"089010719", "89010719"} and bc_keys("123") == set()
    print("✅ bahi_link जाँच पास")


if __name__ == "__main__":
    a = sys.argv[1:]
    if "--test" in a:
        test()
    elif a:
        run(a[0], apply="--apply" in a)
    else:
        print(__doc__)
