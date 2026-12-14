#!/usr/bin/env python3
"""177 MH — बिल-डेटा का पूरा विश्लेषण (06-12-2026)।
ऐप: रिपोर्ट → 🤖 "Claude के लिए सारा बिल-डेटा" → फ़ाइल 177MH-bill-data-<से>-to-<तक>.json
उपयोग: python3 scripts/bill_report.py <फ़ाइल.json> [--md out.md] [--json out.json]
बिना किसी बाहरी लाइब्रेरी के। हर हिस्सा अलग फ़ंक्शन — Claude ज़रूरत हो तो इन्हें खुद भी बुला सकता है।
नियम: मुनाफ़ा सिर्फ़ उन पंक्तियों का जिनमें खरीद भाव हो (बाकी "खरीद भाव नहीं"); रद्द और संस्था (inst) बिक्री में नहीं जुड़ते।"""
import json, sys, math, itertools
from collections import defaultdict, Counter
from datetime import date

WD = ["सोम", "मंगल", "बुध", "गुरु", "शुक्र", "शनि", "रवि"]


def rs(v):
    v = float(v or 0)
    s = "-" if v < 0 else ""
    v = abs(v)
    if v >= 1e5:
        return f"{s}₹{v/1e5:.2f}L"
    return f"{s}₹{v:,.0f}"


def load(path):
    with open(path, encoding="utf-8") as f:
        D = json.load(f)
    C = D["cols"]
    bi = {k: i for i, k in enumerate(C["bill"])}
    li = {k: i for i, k in enumerate(C["line"])}
    ii = {k: i for i, k in enumerate(C["item"])}
    items = {k: {c: v[i] for c, i in ii.items()} for k, v in D.get("items", {}).items()}
    bills = []
    for row in D["bills"]:
        b = {c: row[i] for c, i in bi.items() if c != "lines"}
        b["lines"] = [{c: l[i] for c, i in li.items()} for l in row[bi["lines"]]]
        bills.append(b)
    return D, bills, items


def sale_bills(bills):
    return [b for b in bills if not b["cancelled"] and b["mode"] != "inst"]


def line_profit(l):
    if l["free"] or not (l["cost"] or 0) > 0:
        return None
    return (l["rate"] - l["cost"]) * l["qty"]


def overview(bills):
    S = sale_bills(bills)
    tot = sum(b["total"] for b in S)
    days = sorted({b["date"] for b in S})
    lines = sum(len(b["lines"]) for b in S)
    pf = [line_profit(l) for b in S for l in b["lines"]]
    known = [p for p in pf if p is not None]
    nocost_amt = sum(l["amt"] for b in S for l in b["lines"] if line_profit(l) is None and not l["free"])
    return dict(days=len(days), first=days[0] if days else "", last=days[-1] if days else "", bills=len(S), sales=tot,
                avg=tot / len(S) if S else 0, per_day=tot / len(days) if days else 0, lines_per_bill=lines / len(S) if S else 0,
                cash=sum(b["cash"] for b in S), upi=sum(b["upi"] for b in S), udhar=sum(b["udhar"] for b in S),
                disc=sum(b["disc"] or 0 for b in S), cancelled=sum(1 for b in bills if b["cancelled"]),
                inst=sum(b["total"] for b in bills if b["mode"] == "inst" and not b["cancelled"]),
                profit=sum(known) - sum(b["disc"] or 0 for b in S), nocost_amt=nocost_amt,
                with_cust=sum(1 for b in S if b["cust"]))


def daily(bills):
    M = defaultdict(lambda: dict(n=0, s=0.0, cash=0.0, upi=0.0, ud=0.0))
    for b in sale_bills(bills):
        o = M[b["date"]]
        o["n"] += 1; o["s"] += b["total"]; o["cash"] += b["cash"]; o["upi"] += b["upi"]; o["ud"] += b["udhar"]
    return dict(sorted(M.items()))


def weekday(bills):
    M = defaultdict(lambda: [0.0, set()])
    for b in sale_bills(bills):
        wd = date.fromisoformat(b["date"]).weekday()
        M[wd][0] += b["total"]; M[wd][1].add(b["date"])
    return {WD[k]: (v[0] / len(v[1]), len(v[1])) for k, v in sorted(M.items())}


def hourly(bills):
    S = sale_bills(bills)
    nd = len({b["date"] for b in S}) or 1
    H = defaultdict(lambda: [0.0, 0])
    for b in S:
        h = int((b["time"] or "0:0").split(":")[0])
        H[h][0] += b["total"]; H[h][1] += 1
    return {h: (v[0] / nd, v[1] / nd) for h, v in sorted(H.items())}


def item_stats(bills, items):
    M = {}
    for b in sale_bills(bills):
        for l in b["lines"]:
            o = M.setdefault(l["id"], dict(id=l["id"], name=(items.get(l["id"]) or {}).get("name") or l["name"], qty=0.0, amt=0.0, pf=0.0, pfk=0, bills=set(), rates=Counter(), below=0, over=0, free=0))
            o["qty"] += l["qty"]; o["amt"] += l["amt"]; o["bills"].add(b["no"])
            if l["free"]:
                o["free"] += 1
            else:
                o["rates"][l["rate"]] += l["qty"]
            p = line_profit(l)
            if p is not None:
                o["pf"] += p; o["pfk"] += 1
                if l["rate"] < l["cost"]:
                    o["below"] += 1
            it = items.get(l["id"]) or {}
            if (it.get("mrp") or 0) > 0 and l["rate"] > it["mrp"] + 0.01:
                o["over"] += 1
    for o in M.values():
        o["nb"] = len(o.pop("bills"))
    return M


def abc(M):
    L = sorted(M.values(), key=lambda o: -o["amt"])
    tot = sum(o["amt"] for o in L) or 1
    c, out = 0, {"A": [], "B": [], "C": []}
    for o in L:
        c += o["amt"]
        out["A" if c / tot <= 0.8 or not out["A"] else "B" if c / tot <= 0.95 else "C"].append(o)
    return out


def baskets(bills, items, min_sup=3):
    """कौन-से सामान साथ में बिकते हैं: जोड़ी, कितने बिलों में साथ (support), lift = संयोग से कितना ज़्यादा।"""
    S = [b for b in sale_bills(bills) if len(b["lines"]) >= 1]
    N = len(S) or 1
    cnt = Counter(); pair = Counter()
    for b in S:
        ids = sorted({l["id"] for l in b["lines"] if l["id"] != "xyz"})
        cnt.update(ids)
        if len(ids) > 1:
            pair.update(itertools.combinations(ids, 2))
    out = []
    for (a, c), k in pair.items():
        if k < min_sup:
            continue
        lift0 = (k / N) / ((cnt[a] / N) * (cnt[c] / N))
        if lift0 < 1.2:
            continue  # संयोग से ज़्यादा साथ नहीं — काम की जोड़ी नहीं
        lift = (k / N) / ((cnt[a] / N) * (cnt[c] / N))
        out.append(dict(a=a, b=c, n=k, lift=lift, conf_ab=k / cnt[a], conf_ba=k / cnt[c]))
    out.sort(key=lambda x: (-x["n"] * min(x["lift"], 5), -x["lift"]))
    size = Counter(min(len({l["id"] for l in b["lines"]}), 6) for b in S)
    return out, size, N


def customers(bills, D):
    S = sale_bills(bills)
    M = defaultdict(lambda: dict(n=0, s=0.0, days=set(), items=Counter(), last=""))
    for b in S:
        if not b["cust"]:
            continue
        o = M[b["cust"]]
        o["n"] += 1; o["s"] += b["total"]; o["days"].add(b["date"]); o["last"] = max(o["last"], b["date"])
        for l in b["lines"]:
            o["items"][l["id"]] += 1
    C = D.get("cust", {})
    rows = []
    for k, o in M.items():
        c = C.get(k) or ["", 0, 0, 0, 0]
        rows.append(dict(key=k, name=c[0] or "", n=o["n"], s=o["s"], vdays=len(o["days"]), last=o["last"], top=[i for i, _ in o["items"].most_common(3)], all_visits=c[1], all_spent=c[2]))
    rows.sort(key=lambda r: -r["s"])
    return rows


def staff(bills, D):
    M = defaultdict(lambda: dict(n=0, s=0.0, disc=0.0, canc=0, chg=0, ms=[], free=0))
    for b in bills:
        o = M[b["by"] or "—"]
        if b["cancelled"]:
            o["canc"] += 1; continue
        if b["mode"] == "inst":
            continue
        o["n"] += 1; o["s"] += b["total"]; o["disc"] += b["disc"] or 0
        o["chg"] += sum(1 for l in b["lines"] if l["changed"]); o["free"] += sum(1 for l in b["lines"] if l["free"])
        if b.get("saveMs") is not None:
            o["ms"].append(b["saveMs"])
    rc = Counter(p[5] for p in D.get("plog", []))
    for k, o in M.items():
        o["rate"] = rc.get(k, 0)
        o["avg_ms"] = sum(o["ms"]) / len(o["ms"]) if o["ms"] else None
        o.pop("ms")
    return dict(sorted(M.items(), key=lambda x: -x[1]["s"]))


def stock_cover(M, items, ndays):
    out = []
    for iid, it in items.items():
        st = it.get("stockNow")
        if st is None or not it.get("active"):
            continue
        sold = (M.get(iid) or {}).get("qty", 0)
        rate = sold / max(ndays, 1)
        cover = st / rate if rate > 0 else None
        out.append(dict(id=iid, name=it["name"], stock=st, perday=rate, cover=cover, cost=it.get("cost") or 0))
    low = sorted([o for o in out if o["cover"] is not None and o["cover"] < 4], key=lambda o: o["cover"])
    dead = sorted([o for o in out if o["perday"] == 0 and o["stock"] > 0], key=lambda o: -(o["stock"] * (o["cost"] or 0)))
    return low, dead


def report(path):
    D, bills, items = load(path)
    O = overview(bills)
    M = item_stats(bills, items)
    nm = lambda i: (items.get(i) or {}).get("name") or (M.get(i) or {}).get("name") or i
    W = []
    w = W.append
    w(f"# 177 MH वेट कैंटीन — बिक्री का पूरा विश्लेषण\n{D['from']} से {D['to']} · फ़ाइल बनी {D['made'][:16]}\n")
    w("## 1. एक नज़र में")
    w(f"- {O['days']} दिन · {O['bills']} बिल · कुल बिक्री **{rs(O['sales'])}** · रोज़ औसत {rs(O['per_day'])} · औसत बिल {rs(O['avg'])} · एक बिल में औसत {O['lines_per_bill']:.1f} सामान")
    tot = O['sales'] or 1
    w(f"- भुगतान: नकद {rs(O['cash'])} ({O['cash']/tot:.0%}) · UPI {rs(O['upi'])} ({O['upi']/tot:.0%}) · उधार {rs(O['udhar'])} ({O['udhar']/tot:.0%})")
    w(f"- अनुमानित मुनाफ़ा {rs(O['profit'])} (छूट {rs(O['disc'])} घटाकर) · खरीद भाव नहीं वाली बिक्री {rs(O['nocost_amt'])} — उसका मुनाफ़ा नहीं जुड़ा")
    w(f"- रद्द बिल {O['cancelled']} · संस्थाओं को {rs(O['inst'])} · ग्राहक का नंबर {O['with_cust']} बिलों में ({O['with_cust']/max(O['bills'],1):.0%})\n")
    w("## 2. दिन-वार")
    w("| तारीख | बिल | बिक्री | नकद | UPI | उधार |\n|---|---:|---:|---:|---:|---:|")
    for d, o in daily(bills).items():
        w(f"| {d} ({WD[date.fromisoformat(d).weekday()]}) | {o['n']} | {rs(o['s'])} | {rs(o['cash'])} | {rs(o['upi'])} | {rs(o['ud'])} |")
    wk = weekday(bills)
    if len(wk) > 1:
        w("\nहफ़्ते का दिन (औसत): " + " · ".join(f"{k} {rs(v[0])} ({v[1]} दिन)" for k, v in wk.items()))
    w("\n## 3. घंटे-वार (रोज़ का औसत)")
    H = hourly(bills)
    mx = max((v[0] for v in H.values()), default=1) or 1
    for h, (s, n) in H.items():
        w(f"- {h:02d}:00  {'█' * max(1, round(s / mx * 20))} {rs(s)} · {n:.1f} बिल")
    w("\n## 4. सामान — सबसे ज़्यादा बिक्री / मुनाफ़ा")
    L = sorted(M.values(), key=lambda o: -o["amt"])
    w("| # | सामान | मात्रा | बिक्री | मुनाफ़ा | बिलों में |\n|---:|---|---:|---:|---:|---:|")
    for i, o in enumerate(L[:25], 1):
        w(f"| {i} | {o['name']} | {o['qty']:g} | {rs(o['amt'])} | {rs(o['pf']) if o['pfk'] else '—'} | {o['nb']} |")
    P = sorted([o for o in M.values() if o["pfk"]], key=lambda o: -o["pf"])[:10]
    if P:
        w("\nसबसे ज़्यादा मुनाफ़ा: " + " · ".join(f"{o['name']} {rs(o['pf'])}" for o in P))
    A = abc(M)
    w(f"\nABC: A = {len(A['A'])} सामान ≈ 80% बिक्री (कभी खत्म न हों) · B = {len(A['B'])} · C = {len(A['C'])} (धीमे)")
    loss = [o for o in M.values() if o["below"]]
    over = [o for o in M.values() if o["over"]]
    if loss:
        w("\n⚠ खरीद से कम पर बिके: " + " · ".join(f"{o['name']} ({o['below']} बार)" for o in loss[:15]))
    if over:
        w("⚠ MRP से ऊपर बिके: " + " · ".join(f"{o['name']} ({o['over']} बार)" for o in over[:15]))
    w("\n## 5. श्रेणी-वार")
    seg = defaultdict(lambda: [0.0, 0.0])
    for b in sale_bills(bills):
        for l in b["lines"]:
            s = (items.get(l["id"]) or {}).get("seg") or (items.get(l["id"]) or {}).get("cat") or "?"
            seg[s][0] += l["amt"]; seg[s][1] += line_profit(l) or 0
    for s, (a, p) in sorted(seg.items(), key=lambda x: -x[1][0]):
        w(f"- {s}: {rs(a)} ({a/tot:.0%}) · मुनाफ़ा {rs(p)}")
    w("\n## 6. साथ में क्या बिकता है (टोकरी)")
    pairs, size, N = baskets(bills, items)
    w("बिल में कितने अलग सामान: " + " · ".join(f"{k if k < 6 else '6+'}: {v} ({v/N:.0%})" for k, v in sorted(size.items())))
    if pairs:
        w("\n| जोड़ी | साथ में (बिल) | lift | A लिया तो B भी |\n|---|---:|---:|---:|")
        for p in pairs[:25]:
            w(f"| {nm(p['a'])} + {nm(p['b'])} | {p['n']} | {p['lift']:.1f} | {p['conf_ab']:.0%} / {p['conf_ba']:.0%} |")
        w("\n(lift 2 = संयोग से दोगुना साथ — इन्हें पास-पास रखें / कॉम्बो बनाएँ)")
    else:
        w("अभी कोई जोड़ी 3+ बिलों में साथ नहीं — कुछ दिन और बिलिंग के बाद दोबारा देखें।")
    w("\n## 7. ग्राहक")
    C = customers(bills, D)
    if C:
        rep = sum(1 for c in C if c["vdays"] >= 2)
        w(f"- नंबर वाले ग्राहक {len(C)} · 2+ अलग दिन आए {rep} ({rep/len(C):.0%}) · औसत खर्च {rs(sum(c['s'] for c in C)/sum(c['n'] for c in C))}/बिल")
        w("| ग्राहक | बिल | दिन | खर्च | पसंद |\n|---|---:|---:|---:|---|")
        for c in C[:20]:
            w(f"| {c['name'] or c['key']} | {c['n']} | {c['vdays']} | {rs(c['s'])} | {', '.join(nm(i) for i in c['top'])} |")
    else:
        w("- किसी बिल में ग्राहक का नंबर नहीं — नंबर डलवाएँ तो आदत/वापसी पता चलेगी (🎁 पॉइंट से बढ़ावा)।")
    w("\n## 8. साथी-वार")
    w("| साथी | बिल | बिक्री | औसत बिल | छूट | भाव बदली पंक्ति | मुफ़्त | रद्द | भाव बदले | ⚡ बिल-समय |\n|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|")
    for k, o in staff(bills, D).items():
        w(f"| {k} | {o['n']} | {rs(o['s'])} | {rs(o['s']/o['n']) if o['n'] else '—'} | {rs(o['disc'])} | {o['chg']} | {o['free']} | {o['canc']} | {o['rate']} | {round(o['avg_ms']) if o['avg_ms'] is not None else '—'} ms |")
    if D.get("plog"):
        w(f"\nभाव-बदलाव (priceLog): {len(D['plog'])} — " + " · ".join(f"{nm(p[1])} {p[2]} {p[3]}→{p[4]} ({p[5]})" for p in D["plog"][:12]))
    w("\n## 9. गल्ला · खर्चा")
    for d, x in sorted(D.get("days", {}).items()):
        df = x.get("diff")
        w(f"- {d}: खोला {rs(x['open']) if x.get('open') is not None else '—'} · बंद {rs(x['close']) if x.get('close') is not None else '—'} · फ़र्क {('✓' if df is not None and abs(df) <= 5 else rs(df)) if df is not None else 'गिना नहीं'} · खर्चा {rs(x.get('kharch'))}")
    w("\n## 10. स्टॉक — क्या मँगवाएँ / क्या रुका है")
    low, dead = stock_cover(M, items, O["days"])
    if low:
        w("जल्दी खत्म (4 दिन से कम): " + " · ".join(f"{o['name']} ({o['stock']:g} बचा, {o['perday']:.1f}/दिन → {o['cover']:.1f} दिन)" for o in low[:25]))
    if dead:
        w("\nस्टॉक है पर इस अवधि में एक भी नहीं बिका: " + " · ".join(f"{o['name']} ({o['stock']:g})" for o in dead[:30]))
    never = [it["name"] for i, it in items.items() if it.get("active") and i not in M]
    w(f"\nचालू सामान जो एक बार भी नहीं बिका: {len(never)} (कुल {sum(1 for it in items.values() if it.get('active'))} में से)")
    return "\n".join(W), dict(overview=O, pairs=pairs[:50])


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print(__doc__); sys.exit(1)
    md, js = report(sys.argv[1])
    if "--md" in sys.argv:
        open(sys.argv[sys.argv.index("--md") + 1], "w", encoding="utf-8").write(md)
    if "--json" in sys.argv:
        json.dump(js, open(sys.argv[sys.argv.index("--json") + 1], "w", encoding="utf-8"), ensure_ascii=False, indent=1, default=str)
    print(md)
