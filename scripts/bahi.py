#!/usr/bin/env python3
"""📒 खरीद-रजिस्टर — GitHub ही असली जगह (विक्रम जी, 10-12-2026). पूरा तरीका: निजी mh177-hisab/purana-docs/खरीद-रजिस्टर-GitHub-प्रॉम्प्ट-10-12.txt

  python3 scripts/bahi.py add <बिल.json> [और…]   नया बिल जाँचकर bills/ + fp/ में, फिर सब दोबारा बनाए
  python3 scripts/bahi.py build                  रजिस्टर (xlsx + csv + हालत.md) + web/data/kharid/bhav.json + sup.json (सप्लायर, बिना भाव) बनाए
  python3 scripts/bahi.py check                  सिर्फ़ जाँच (कुछ नहीं लिखता; गड़बड़ हो तो exit 1)

बिल.json (data/bills का ही ढाँचा): {"sup":"दुकान (पता, फोन)","no":"बिल नंबर","date":"YYYY-MM-DD","total":कुल,
  "buyer":"खरीदार","pay":"नकद/UPI/उधार…","gst":0,"freight":0,"note":"",
  "purana":true (📜 पुराना बिल: असली तारीख़ से, सिर्फ़ भाव-इतिहास के लिए),
  "baki":रकम  ← सिर्फ़ तब जब विक्रम जी ख़ुद कहें "यह पैसा बाकी है" (14-12-2026 का नियम; नहीं तो हर बिल चुकता),
  "lines":[{"nm":"सामान CAPITAL","qty":2,"u":"kg|pcs|pkt|box…","rate":भाव GST सहित 1 इकाई,"amt":रकम,
            "pp":1 पैकेट में पीस,"mrp":MRP,"bc":"बारकोड","iid":"ऐप का सामान id","fit":{"id":गुणा}}]}
"""
import csv, datetime, glob, json, os, re, sys

R = os.environ.get("BAHI_ROOT") or os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))  # जाँच के लिए अलग फ़ोल्डर
# 🔒 14-12-2026 (विक्रम जी: "हाँ, ले जाओ"): बही अब निजी हिसाब-रिपो (mh177-hisab / bhairav-hisab) की kharid-bahi/ में।
#   BAHI_DIR = बही का फ़ोल्डर (निजी रिपो में), BAHI_OUT = bhav.json/sup.json कहाँ लिखें (निजी; ऐप तक ताले में — scripts/kharid_lock.py)
BH = os.environ.get("BAHI_DIR") or os.path.join(R, "docs", "खरीद-बही")
BILLS, FP, OUT = os.path.join(BH, "data", "bills"), os.path.join(BH, "data", "fp"), os.path.join(BH, "रजिस्टर")
KOUT = os.environ.get("BAHI_OUT") or os.path.join(R, "web", "data", "kharid")
APPJ = os.path.join(KOUT, "bhav.json")


def org():
    try:
        return re.search(r'org:\s*"([a-z0-9]+)"', open(os.path.join(R, "web", "config.js"), encoding="utf8").read()).group(1)
    except Exception:
        return "mh177"


def N(v):
    try:
        return float(v)
    except Exception:
        return 0.0


def r2(v):
    return round(v + 1e-9, 2)


def an(s):
    return re.sub(r"[^A-Za-z0-9]", "", str(s or "")).upper()


ALIAS = {"?": "? (दुकान का नाम नहीं)"}
try:  # दुकानों के अलग-अलग लिखे नाम निजी फ़ाइल में (सप्लायर-नाम इस सार्वजनिक फ़ाइल में नहीं)
    ALIAS.update({k: v for k, v in json.load(open(os.path.join(BH, "sup-alias.json"), encoding="utf8")).items() if k != "_"})
except Exception:
    pass
SKIP = re.compile(r"WAGES|ROUND|मज़दूरी|मजदूरी|FREIGHT|भाड़ा|HAMALI|हमाली", re.I)


def shop(b):
    s = re.split(r"\s*[(\[]", str(b.get("sup") or "?"))[0].strip() or "?"
    return ALIAS.get(s, s)


def fpkey(b, bid=""):
    t = int(round(N(b.get("total"))))
    if an(b.get("no")):
        return f"B{an(b.get('no'))}-{t}"
    return f"{an(shop(b))[:16] or an(bid)}-{str(b.get('date') or '').replace('-', '')}-{t}"


def load():
    out = []
    for f in sorted(glob.glob(os.path.join(BILLS, "*.json"))):
        b = json.load(open(f, encoding="utf8"))
        if "lines" not in b and isinstance(b.get("data"), dict):
            b = b["data"]
        out.append((os.path.basename(f)[:-5], b))
    return out


def sumcheck(b):
    """लाइनों का जोड़ बिल के कुल से (मज़दूरी/GST/गोलाई के साथ भी) — सबसे पास वाला फ़र्क"""
    s = sum(N(l.get("amt")) if l.get("amt") not in (None, "") else N(l.get("qty")) * N(l.get("rate")) for l in b.get("lines", []))
    T = N(b.get("total"))
    c = [s, s + N(b.get("freight")), s + N(b.get("freight")) + N(b.get("gst")), s + N(b.get("gst"))]
    best = min(c, key=lambda x: abs(T - x))
    return r2(s), r2(T - best)


def lamt(l):
    return N(l.get("amt")) if l.get("amt") not in (None, "") else N(l.get("qty")) * N(l.get("rate"))


def key(l):
    if l.get("iid"):
        return l["iid"]
    if isinstance(l.get("fit"), dict) and l["fit"]:
        return "fit:" + next(iter(l["fit"]))
    return "nm:" + re.sub(r"\s+", " ", str(l.get("nm") or l.get("n") or "").upper()).strip()


def costs(l):
    """ऐप के सामान का 1 पीस का पड़ता: iid → uc या रेट; fit {id: गुणा} → रेट × गुणा"""
    o = {}
    if l.get("iid"):
        o[l["iid"]] = N(l.get("uc")) or N(l.get("rate"))
    if isinstance(l.get("fit"), dict):
        for k, m in l["fit"].items():
            o[k] = N(l.get("rate")) * N(m)
    return {k: r2(v) for k, v in o.items() if v > 0}


def rows(bills):
    """तारीख़ के क्रम में हर लाइन + पिछला रेट (उसी सामान का)"""
    L = []
    for bid, b in bills:
        for i, l in enumerate(b.get("lines", [])):
            L.append(dict(bid=bid, d=b.get("date") or "", shop=shop(b), no=b.get("no") or "", i=i, l=l, k=key(l)))
    L.sort(key=lambda x: (x["d"] or "9999", x["bid"], x["i"]))
    last = {}
    for x in L:
        p = last.get(x["k"])
        x["prev"] = p
        if N(x["l"].get("rate")) > 0:
            last[x["k"]] = (N(x["l"].get("rate")), x["d"], x["shop"])
    return L


PST_NOTE = "चुकता — विक्रम जी के अनुसार (14-12-2026)"


def pst(b):
    """💳 14-12-2026 (विक्रम जी): हर बिल चुकता। "बाकी" सिर्फ़ तब जब वे ख़ुद कहें (b.baki)। देनदारी की जाँच/याद कभी नहीं।"""
    bk = b.get("baki")
    if bk not in (None, "", 0, False):
        a = N(bk.get("amt") if isinstance(bk, dict) else bk)
        return f"बाकी ₹{a:,.0f} (विक्रम जी ने कहा)" if a > 0 else "बाकी (विक्रम जी ने कहा)"
    return b.get("pstNote") or PST_NOTE


def note_of(b):
    return ("📜 पुराना बिल · " if b.get("purana") else "") + str(b.get("note") or "")


def checks(bills, L):
    W = []
    seen = {}
    for bid, b in bills:
        s, df = sumcheck(b)
        if abs(df) > 1:
            W.append(("जोड़ नहीं मिलता", bid, f"लाइनों का जोड़ ₹{s:,.2f}, बिल का कुल ₹{N(b.get('total')):,.2f}, फ़र्क ₹{df:,.2f}"))
        if not b.get("date"):
            W.append(("तारीख़ नहीं", bid, "बिल पर तारीख़ लिखनी है"))
        # 💳 14-12: भुगतान की जाँच नहीं — हर बिल चुकता, बाकी सिर्फ़ विक्रम जी के कहने पर (pst)
        k = fpkey(b, bid)
        if k in seen:
            W.append(("दोहरा बिल?", bid, f"{seen[k]} जैसा ही (नंबर+कुल)"))
        seen[k] = bid
    for x in L:
        p, r = x["prev"], N(x["l"].get("rate"))
        if p and p[0] > 0 and r > p[0] * 1.05 and x["l"].get("u") not in ("", None) and not SKIP.search(str(x["l"].get("nm", ""))):
            W.append(("महँगा आया", x["bid"], f"{x['l'].get('nm')}: ₹{p[0]:g} ({p[1]} {p[2]}) → ₹{r:g} (+{(r / p[0] - 1) * 100:.1f}%)"))
        m = N(x["l"].get("mrp"))
        if m > 0 and r > m * 1.001 and (N(x["l"].get("pp")) or 1) == 1:
            W.append(("खरीद MRP से ऊपर", x["bid"], f"{x['l'].get('nm')}: रेट ₹{r:g}, MRP ₹{m:g}"))
    return W


def build(quiet=False):
    bills = load()
    L = rows(bills)
    W = checks(bills, L)
    os.makedirs(OUT, exist_ok=True)
    B = sorted(bills, key=lambda t: (t[1].get("date") or "9999", t[0]))
    # ── CSV (GitHub पर सीधी तालिका) ──
    with open(os.path.join(OUT, "बिल.csv"), "w", newline="", encoding="utf-8-sig") as fh:
        w = csv.writer(fh)
        w.writerow(["बिल id", "तारीख़", "दुकान", "बिल नंबर", "खरीदार", "भुगतान", "बिल का कुल ₹", "लाइनों का जोड़ ₹", "फ़र्क ₹", "लाइनें", "नोट"])
        for bid, b in B:
            s, df = sumcheck(b)
            w.writerow([bid, b.get("date", ""), shop(b), b.get("no", ""), b.get("buyer", ""), pst(b), N(b.get("total")), s, df, len(b.get("lines", [])), note_of(b)])
    with open(os.path.join(OUT, "लाइनें.csv"), "w", newline="", encoding="utf-8-sig") as fh:
        w = csv.writer(fh)
        w.writerow(["तारीख़", "दुकान", "बिल id", "सामान", "मात्रा", "इकाई", "रेट ₹ (1 इकाई)", "रकम ₹", "1 पैकेट में पीस", "1 पीस ₹", "MRP", "बारकोड", "ऐप सामान", "पिछला रेट", "बदलाव %"])
        for x in L:
            l, pp = x["l"], N(x["l"].get("pp")) or 1
            p = x["prev"]
            w.writerow([x["d"], x["shop"], x["bid"], l.get("nm") or l.get("n", ""), N(l.get("qty")), l.get("u", ""), N(l.get("rate")), r2(lamt(l)), pp,
                        r2(N(l.get("rate")) / pp), l.get("mrp", ""), l.get("bc", ""), " ".join(costs(l).keys()),
                        p[0] if p else "", (round((N(l.get("rate")) / p[0] - 1) * 100, 1) if p and p[0] else "")])
    # भाव-इतिहास
    H = {}
    for x in L:
        r = N(x["l"].get("rate"))
        if r <= 0:
            continue
        h = H.setdefault(x["k"], dict(nm=x["l"].get("nm") or x["l"].get("n", ""), n=0, lo=r, hi=r, last=None, prev=None, app=" ".join(costs(x["l"]).keys()), u=x["l"].get("u", "")))
        h["n"] += 1; h["lo"] = min(h["lo"], r); h["hi"] = max(h["hi"], r); h["prev"] = h["last"]; h["last"] = (r, x["d"], x["shop"], x["bid"])
    with open(os.path.join(OUT, "भाव.csv"), "w", newline="", encoding="utf-8-sig") as fh:
        w = csv.writer(fh)
        w.writerow(["सामान", "इकाई", "कितनी बार", "सबसे कम ₹", "सबसे ज़्यादा ₹", "आख़िरी रेट ₹", "आख़िरी तारीख़", "आख़िरी दुकान", "पिछला रेट ₹", "बदलाव %", "ऐप सामान"])
        for k, h in sorted(H.items(), key=lambda t: t[1]["nm"]):
            pv = h["prev"][0] if h["prev"] else ""
            w.writerow([h["nm"], h["u"], h["n"], h["lo"], h["hi"], h["last"][0], h["last"][1], h["last"][2], pv, round((h["last"][0] / pv - 1) * 100, 1) if pv else "", h["app"]])
    xlsx(B, L, H, W)
    # ── ऐप के लिए: हर जुड़े सामान का आख़िरी खरीद भाव + पूरा इतिहास (h) ──
    HI = {}
    A = {}
    BP = {bid: b for bid, b in bills}
    for x in L:
        b, l = BP.get(x["bid"]) or {}, x["l"]
        for iid, c in costs(l).items():
            # 📈 14-12 (विक्रम जी): हर सामान का पूरा ख़रीद-इतिहास — [तारीख़, 1 पीस ₹, दुकान, पुराना बिल?, स्कीम] (सिर्फ़ मालिक, ताले में)
            sc = ""
            if N(l.get("free")) > 0:
                sc = f"{N(l.get('free')):g} मुफ़्त ({N(l.get('qty')):g} पर)"
            elif l.get("sch") or b.get("sch"):
                sc = str(l.get("sch") or b.get("sch"))[:40]
            HI.setdefault(iid, []).append([x["d"], c, x["shop"], 1 if b.get("purana") else 0] + ([sc] if sc else []))
            o = A.get(iid)
            A[iid] = {"c": c, "d": x["d"], "s": x["shop"], "b": x["bid"], "n": (o["n"] + 1) if o else 1, **({"p": o["c"]} if o and o["c"] != c else ({"p": o["p"]} if o and "p" in o else {}))}
            # 📸 14-12: बिल पर छपा MRP (1 पीस) — ऐप का MRP अलग हो तो मालिक-फ़ोन उसे "📸 MRP पक्की करें" सूची में डालता है (SMR.khSync)
            mm = N(l.get("mrp"))
            if mm > 0 and not l.get("fit"):
                A[iid]["m"] = mm
            elif o and o.get("m"):
                A[iid]["m"] = o["m"]
    os.makedirs(os.path.dirname(APPJ), exist_ok=True)
    tot = r2(sum(N(b.get("total")) for _, b in bills))
    json.dump({"_org": org(), "v": 1, "bills": len(bills), "lines": len(L), "items": A, "h": {k: v[-60:] for k, v in HI.items()}}, open(APPJ, "w", encoding="utf8"), ensure_ascii=False, separators=(",", ":"), sort_keys=True)
    sup_json(L)
    # ── हालत.md ──
    S = {}
    for _, b in bills:
        s = S.setdefault(shop(b), [0, 0.0, "", ""]); s[0] += 1; s[1] += N(b.get("total"))
        d = b.get("date") or ""
        if d and (not s[2] or d < s[2]): s[2] = d
        if d and d > s[3]: s[3] = d
    md = ["# 📒 खरीद-रजिस्टर — अभी की हालत", "", "> ⚙️ यह फ़ाइल `scripts/bahi.py build` अपने-आप बनाता है — हाथ से न बदलें। असली बिल: `docs/खरीद-बही/data/bills/`。".replace("。", "."), "",
          f"- **{len(bills)} बिल · {len(L)} लाइनें · कुल खरीद ₹{tot:,.2f}** · ऐप से जुड़े सामान (भाव ऐप तक): **{len(A)}**",
          f"- 📜 पुराने बिल (असली तारीख़ से): **{sum(1 for _, b in bills if b.get('purana'))}** · 💳 भुगतान: सब चुकता (विक्रम जी के अनुसार, 14-12-2026); बाकी सिर्फ़ उनके कहने पर — अभी **{sum(1 for _, b in bills if b.get('baki'))}**",
          f"- 📊 पूरी एक्सेल: [`खरीद-रजिस्टर.xlsx`](खरीद-रजिस्टर.xlsx) · तालिकाएँ: [बिल](बिल.csv) · [लाइनें](लाइनें.csv) · [भाव](भाव.csv)", "",
          "## 🏪 दुकान-वार", "", "| दुकान | बिल | कुल ₹ | पहला | आख़िरी |", "|---|---:|---:|---|---|"]
    for k, s in sorted(S.items(), key=lambda t: -t[1][1]):
        md.append(f"| {k} | {s[0]} | {s[1]:,.0f} | {s[2]} | {s[3]} |")
    md += ["", f"## ⚠ जाँच ({len(W)})", ""]
    kinds = {}
    for k, b, t in W:
        kinds.setdefault(k, []).append(f"- `{b}` — {t}")
    for k, v in kinds.items():
        md += [f"### {k} ({len(v)})", *v, ""]
    # 🆔 14-12 (पक्की पहचान): हर ख़रीद-लाइन ऐप के सामान से जुड़े (iid/fit) — न जुड़ी लाइनें Claude भरे
    NO = [x for x in L if not costs(x["l"])]
    md += ["", f"## 🆔 ऐप के सामान से न जुड़ी लाइनें ({len(NO)} / {len(L)})", "",
           "> हर लाइन पर `iid` (ऐप का सामान id) या `fit` भरें — तभी भाव ऐप तक और सप्लायर-तुलना सही।", ""]
    for x in NO[:60]:
        md.append(f"- {x['d']} · {x['shop']} · `{x['bid']}` · {x['l'].get('nm') or x['l'].get('n', '')}")
    if len(NO) > 60:
        md.append(f"- …और {len(NO) - 60}")
    open(os.path.join(OUT, "हालत.md"), "w", encoding="utf8").write("\n".join(md) + "\n")
    if not quiet:
        print(f"✅ रजिस्टर बना: {len(bills)} बिल, {len(L)} लाइनें, ₹{tot:,.2f} · ऐप के {len(A)} सामान · जाँच {len(W)}")
    return bills, L, W


SUPJ = os.path.join(KOUT, "sup.json")


def pack_of(l, mult=1.0):
    """पेटी/डिब्बे में कितने (ऐप की इकाई में): uc हो तो रेट÷uc, नहीं तो pp; fit {id: गुणा} में 1÷गुणा (जैसे 500G = 2 प्रति किलो)"""
    r, uc, pp = N(l.get("rate")), N(l.get("uc")), N(l.get("pp"))
    if mult != 1.0:
        per = 1 / mult if mult > 0 else 0
        return int(round(per)) if per and abs(per - round(per)) < 0.05 and 2 <= round(per) <= 50 else 0
    if uc > 0 and r > 0:
        k = r / uc
        if abs(k - round(k)) < 0.05 and round(k) > 1:
            return int(round(k))
    return int(pp) if pp > 1 and abs(pp - round(pp)) < 0.01 else 0


def sup_json(L):
    """🏭 14-12-2026 (कंपनी-वार माँग, se-dem.js): हर सामान का आख़िरी सप्लायर + पेटी का नाप + आख़िरी मात्रा → web/data/kharid/sup.json.
    ⛔ इसमें कोई भाव नहीं (साथी के फोन भी पढ़ते हैं)। items = ऐप id (iid/fit), bc = बिल पर बारकोड, nm = बाकी लाइनें नाम से। _org ग़लत = ऐप नहीं मानता."""
    IT, BC, NM = {}, {}, {}
    for x in L:  # तारीख़ के क्रम में — आख़िरी वाला जीतता है
        l = x["l"]
        nm = re.sub(r"\s+", " ", str(l.get("nm") or l.get("n") or "").upper()).strip()
        if N(l.get("qty")) <= 0 or SKIP.search(nm) or re.search(r"ROUND|CLAIM|DISCOUNT|छूट", nm, re.I):
            continue
        base = {"s": x["shop"], "d": x["d"]}
        done = False
        if l.get("iid"):
            pk = pack_of(l)
            q = N(l.get("qty")) * (pk if N(l.get("uc")) > 0 and pk else 1)
            IT[l["iid"]] = {**base, **({"pk": pk} if pk > 1 else {}), "q": r2(q)}
            done = True
        if isinstance(l.get("fit"), dict):
            for k, m in l["fit"].items():
                if N(m) <= 0:
                    continue
                pk = pack_of(l, N(m))
                IT[k] = {**base, **({"pk": pk} if pk > 1 else {}), "q": r2(N(l.get("qty")) / N(m))}
                done = True
        if done:
            continue
        pk = pack_of(l)
        o = {**base, **({"pk": pk} if pk > 1 else {}), "q": r2(N(l.get("qty")))}
        bc = re.sub(r"\D", "", str(l.get("bc") or ""))
        if len(bc) >= 6:
            BC[bc] = o
        elif nm:
            NM[nm] = o
    os.makedirs(os.path.dirname(SUPJ), exist_ok=True)
    json.dump({"_org": org(), "v": 1, "items": IT, "bc": BC, "nm": NM}, open(SUPJ, "w", encoding="utf8"), ensure_ascii=False, separators=(",", ":"), sort_keys=True)
    return IT, BC, NM


def xlsx(B, L, H, W):
    from openpyxl import Workbook
    from openpyxl.styles import Alignment, Font, PatternFill
    from openpyxl.utils import get_column_letter
    wb = Workbook()
    HD = PatternFill("solid", fgColor="3730A3")
    HF = Font(bold=True, color="FFFFFF")
    RS = '₹#,##0.00'

    def sheet(ws, head, widths):
        ws.append(head)
        for c in ws[1]:
            c.fill, c.font, c.alignment = HD, HF, Alignment(wrap_text=True, vertical="center")
        ws.freeze_panes = "A2"
        ws.row_dimensions[1].height = 32
        for i, wd in enumerate(widths, 1):
            ws.column_dimensions[get_column_letter(i)].width = wd

    ws = wb.active; ws.title = "📋 बिल"
    sheet(ws, ["बिल id", "तारीख़", "दुकान", "बिल नंबर", "खरीदार", "भुगतान", "बिल का कुल", "लाइनों का जोड़", "फ़र्क (मज़दूरी के बाद)", "लाइनें", "मज़दूरी/भाड़ा", "GST", "नोट"], [24, 11, 26, 18, 16, 24, 13, 14, 10, 7, 9, 10, 50])
    for i, (bid, b) in enumerate(B, 2):
        ws.append([bid, b.get("date", ""), shop(b), b.get("no", ""), b.get("buyer", ""), pst(b), N(b.get("total")),
                   f"=SUMIFS('📦 लाइनें'!H:H,'📦 लाइनें'!C:C,A{i})", f"=G{i}-H{i}-K{i}", f"=COUNTIFS('📦 लाइनें'!C:C,A{i})", N(b.get("freight")), N(b.get("gst")), note_of(b)])
        for c in ("G", "H", "I", "K", "L"):
            ws[f"{c}{i}"].number_format = RS
    ws.auto_filter.ref = ws.dimensions
    ws2 = wb.create_sheet("📦 लाइनें")
    sheet(ws2, ["तारीख़", "दुकान", "बिल id", "सामान", "मात्रा", "इकाई", "रेट (1 इकाई)", "रकम", "1 पैकेट में पीस", "1 पीस", "MRP", "बारकोड", "ऐप सामान", "पिछला रेट", "बदलाव %"],
          [11, 22, 22, 40, 8, 7, 12, 12, 9, 10, 9, 15, 26, 11, 9])
    for i, x in enumerate(L, 2):
        l, p = x["l"], x["prev"]
        ws2.append([x["d"], x["shop"], x["bid"], l.get("nm") or l.get("n", ""), N(l.get("qty")), l.get("u", ""), N(l.get("rate")),
                    f"=E{i}*G{i}" if l.get("amt") in (None, "") or abs(lamt(l) - N(l.get("qty")) * N(l.get("rate"))) < 0.05 else r2(lamt(l)),
                    N(l.get("pp")) or 1, f"=IF(I{i}>0,G{i}/I{i},G{i})", N(l.get("mrp")) or None, str(l.get("bc", "") or ""), " ".join(costs(l).keys()),
                    p[0] if p else None, f'=IF(N{i}>0,G{i}/N{i}-1,"")'])
        for c in ("G", "H", "J", "K", "N"):
            ws2[f"{c}{i}"].number_format = RS
        ws2[f"O{i}"].number_format = "0.0%"
    ws2.auto_filter.ref = ws2.dimensions
    ws3 = wb.create_sheet("💲 भाव-इतिहास")
    sheet(ws3, ["सामान", "इकाई", "कितनी बार", "सबसे कम", "सबसे ज़्यादा", "आख़िरी रेट", "आख़िरी तारीख़", "आख़िरी दुकान", "पिछला रेट", "बदलाव %", "ऐप सामान"], [40, 7, 9, 11, 12, 11, 12, 22, 11, 9, 26])
    for i, (k, h) in enumerate(sorted(H.items(), key=lambda t: t[1]["nm"]), 2):
        ws3.append([h["nm"], h["u"], h["n"], h["lo"], h["hi"], h["last"][0], h["last"][1], h["last"][2], h["prev"][0] if h["prev"] else None, f'=IF(I{i}>0,F{i}/I{i}-1,"")', h["app"]])
        for c in ("D", "E", "F", "I"):
            ws3[f"{c}{i}"].number_format = RS
        ws3[f"J{i}"].number_format = "0.0%"
    ws3.auto_filter.ref = ws3.dimensions
    ws4 = wb.create_sheet("🏪 दुकानें")
    sheet(ws4, ["दुकान", "बिल", "कुल खरीद", "पहला बिल", "आख़िरी बिल"], [30, 8, 15, 12, 12])
    shops = sorted({shop(b) for _, b in B})
    for i, s in enumerate(shops, 2):
        ds = sorted(b.get("date") for _, b in B if shop(b) == s and b.get("date"))
        ws4.append([s, f"=COUNTIFS('📋 बिल'!C:C,A{i})", f"=SUMIFS('📋 बिल'!G:G,'📋 बिल'!C:C,A{i})", ds[0] if ds else "", ds[-1] if ds else ""])
        ws4[f"C{i}"].number_format = RS
    n = len(shops) + 2
    ws4.append(["कुल", f"=SUM(B2:B{n - 1})", f"=SUM(C2:C{n - 1})"]); ws4[f"C{n}"].number_format = RS
    for c in ws4[n]:
        c.font = Font(bold=True)
    ws5 = wb.create_sheet("⚠ जाँच")
    sheet(ws5, ["जाँच", "बिल id", "ब्योरा"], [20, 24, 90])
    for w in W:
        ws5.append(list(w))
    ws6 = wb.create_sheet("ℹ तरीका")
    for t in ["📒 177 MH खरीद-रजिस्टर — GitHub ही असली जगह (विक्रम जी, 10-12-2026)", "",
              "• यह फ़ाइल हाथ से न बदलें — हर बिल docs/खरीद-बही/data/bills/ में JSON है; scripts/bahi.py build से यह अपने-आप बनती है।",
              "• नया बिल: python3 scripts/bahi.py add <बिल.json>  (जोड़ मिलाना, दोहरा रोकना, फिर सब दोबारा बनाना)",
              "• बिल टैब में 'लाइनों का जोड़' और 'फ़र्क' फ़ॉर्मूले से हैं — फ़र्क ₹1 से ज़्यादा हो तो ⚠ जाँच देखें।",
              "• ऐप सामान वाला खाना भरा हो तो उसका आख़िरी खरीद भाव ऐप में (✏️ भाव-पॉपअप, सिर्फ़ मालिक) दिखता है।",
              f"• {len(B)} बिल · {len(L)} लाइनें · आख़िरी बिल की तारीख़ {max((b.get('date') or '') for _, b in B) if B else '—'}"]:
        ws6.append([t])
    ws6.column_dimensions["A"].width = 110
    ws6["A1"].font = Font(bold=True, size=14)
    fx = datetime.datetime(2026, 12, 10)  # एक ही डेटा = एक ही फ़ाइल (हर build पर बेकार बदलाव/commit नहीं)
    wb.properties.created = wb.properties.modified = fx
    import io, zipfile
    buf = io.BytesIO(); wb.save(buf); buf.seek(0)
    with zipfile.ZipFile(buf) as zi, zipfile.ZipFile(os.path.join(OUT, "खरीद-रजिस्टर.xlsx"), "w", zipfile.ZIP_DEFLATED) as zo:
        for n in zi.namelist():
            d = zi.read(n)
            if n == "docProps/core.xml":
                d = re.sub(rb"(<dcterms:modified[^>]*>)[^<]*", rb"\g<1>2026-12-10T00:00:00Z", d)
            zo.writestr(zipfile.ZipInfo(n, (2026, 12, 10, 0, 0, 0)), d, zipfile.ZIP_DEFLATED)


def add(paths):
    bills = load()
    have = {fpkey(b, bid): bid for bid, b in bills}
    fps = {f[:-5] for f in os.listdir(FP)} if os.path.isdir(FP) else set()
    bad = 0
    for p in paths:
        b = json.load(open(p, encoding="utf8"))
        for k in ("sup", "date", "total", "lines"):
            if not b.get(k):
                print(f"❌ {p}: '{k}' नहीं"); bad += 1; break
        else:
            if not re.match(r"^\d{4}-\d{2}-\d{2}$", b["date"]):
                print(f"❌ {p}: तारीख़ YYYY-MM-DD में लिखें ({b['date']})"); bad += 1; continue
            for l in b["lines"]:
                if l.get("amt") in (None, ""):
                    l["amt"] = r2(N(l.get("qty")) * N(l.get("rate")))
                if l.get("nm"):
                    l["nm"] = str(l["nm"]).upper()
            s, df = sumcheck(b)
            if abs(df) > 1 and not b.get("diffOk"):
                print(f"❌ {p}: लाइनों का जोड़ ₹{s:,.2f} ≠ कुल ₹{N(b['total']):,.2f} (फ़र्क ₹{df:,.2f}) — लाइनें दोबारा पढ़ें, या सच में फ़र्क हो तो \"diffOk\": \"कारण\" लिखें"); bad += 1; continue
            k = fpkey(b)
            if k in have or k in fps:
                print(f"⛔ दोहरा: {p} पहले से है ({have.get(k) or 'fp/' + k}) — नहीं जोड़ा"); continue
            bid = re.sub(r"[^a-z0-9-]", "", (an(shop(b))[:10].lower() or "bill")) + "-" + (an(b.get("no"))[-8:].lower() or b["date"].replace("-", ""))
            while os.path.exists(os.path.join(BILLS, bid + ".json")):
                bid += "x"
            b.setdefault("org", org()); b.setdefault("src", "chat"); b.setdefault("added", int(datetime.datetime.now().timestamp() * 1000))
            if not b.get("baki"):   # 💳 14-12: नया/पुराना बिल = चुकता, जब तक विक्रम जी ख़ुद "बाकी" न कहें
                b.setdefault("pst", "chukta"); b.setdefault("pstNote", ("📜 पुराना बिल — " if b.get("purana") else "") + PST_NOTE)
            b.setdefault("ask", []); b.setdefault("app", "new"); b.setdefault("buyer", ""); b.setdefault("gst", 0); b.setdefault("freight", 0)
            json.dump(b, open(os.path.join(BILLS, bid + ".json"), "w", encoding="utf8"), ensure_ascii=False, indent=1, sort_keys=True)
            json.dump({"bill": bid, "ts": b["added"]}, open(os.path.join(FP, k + ".json"), "w", encoding="utf8"), ensure_ascii=False, indent=1)
            have[k] = bid
            print(f"✅ {bid}: {shop(b)} · {b.get('no') or 'बिना नंबर'} · {b['date']} · ₹{N(b['total']):,.2f} · {len(b['lines'])} लाइनें")
    build()
    return bad


if __name__ == "__main__":
    a = sys.argv[1:]
    if a and a[0] in ("add", "build") and not os.path.isdir(os.path.join(BH, "data")):
        print("🔒 खरीद-बही अब निजी हिसाब-रिपो में है — चलाओ: python3 scripts/kharid_lock.py <हिसाब-रिपो> [add <बिल.json>…]"); sys.exit(2)
    if not a or a[0] not in ("add", "build", "check"):
        print(__doc__); sys.exit(1)
    if a[0] == "build":
        build()
    elif a[0] == "check":
        bills = load(); W = checks(bills, rows(bills))
        for w in W:
            print("⚠", *w)
        print(f"{len(bills)} बिल · {len(W)} चेतावनी")
    else:
        sys.exit(1 if add(a[1:]) else 0)
