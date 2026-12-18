#!/usr/bin/env python3
"""📎 Perplexity / Gemini CSV की जाँची हुई फोटो लगाना (15-12-2026, विक्रम जी)।
फ़ैसला-फ़ाइल (जैसे docs/photo-links/perplexity-faisla-15-12.json): {id: {csv, kya: main | main+back | gallery | ruko | hold, why}}
फोटो: gallery-csv दौर की शाखा (foto-csv-<run_id>) का g/ फ़ोल्डर — हर फ़ाइल पर kind (front/back), csv।

main / main+back:
  ऐप की मुख्य (web/p, ≤20 KB, खेप `upd ph`) = नई आगे वाली; ऑनलाइन गैलरी _1 = नई आगे वाली,
  _2 = नई पीछे वाली, नहीं तो पहले वाली गैलरी फोटो (जो ऐप की पुरानी से अलग हो)।
  पुरानी ऐप फोटो कभी नहीं मिटती: web/order/g/<id>_old.jpg (पहले से हो तो वही रहती) + git इतिहास।
gallery: ऐप की मुख्य वैसी ही। ऑनलाइन में नई फोटो दूसरे नंबर पर
  (गैलरी पहले से हो तो _2; न हो तो _1 + meta "pehle" → पहले ऐप वाली, फिर नई)।
ruko / hold: कुछ नहीं। ⛔ तम्बाकू कभी नहीं। हर सामान पर ज़्यादा से ज़्यादा 2 गैलरी फोटो (+ _old)।
docs/gallery-chunav.json में entry पर "csv" — gallery_apply.py उसे दोबारा नहीं छूता।
उपयोग: python3 scripts/csv_foto_apply.py <रिपो> <फ़ैसला.json> <फोटो-फ़ोल्डर> <खेप-id> [--dry]"""
import hashlib, json, os, shutil, sys, time
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from link_photos import load_items, is_tob  # noqa: E402
import photo_pick as PP  # noqa: E402

MAX_KB = 40


def sha(p):
    return hashlib.sha1(open(p, "rb").read()).hexdigest() if os.path.exists(p) else None


def small(src, dst):
    """गैलरी फोटो ≤40 KB (gallery_photos.py ने पहले ही छोटी की है — फिर भी जाँच)"""
    if os.path.getsize(src) <= MAX_KB * 1024:
        shutil.copyfile(src, dst); return
    im = Image.open(src).convert("RGB")
    for q in (80, 70, 60, 50):
        im.save(dst, "JPEG", quality=q, optimize=True)
        if os.path.getsize(dst) <= MAX_KB * 1024:
            return
        im = im.resize((int(im.width * .85), int(im.height * .85)))
    sys.exit(f"❌ {src} {MAX_KB} KB से बड़ी")


def main():
    a = sys.argv[1:]
    repo, fp, gd, kid, dry = a[0], a[1], a[2], a[3], "--dry" in a
    os.chdir(repo)
    import pack
    plan = json.load(open(fp, encoding="utf-8"))
    items = load_items(repo)
    # 18-12: फ़ोन पर बने सामान (रिपो की खेप में नहीं, सिर्फ़ web/order/rates.json में) — खेप का upd ph फ़ोन पर उन्हें भी बदलता है
    rph = {}
    try:
        import re
        for x in json.load(open("web/order/rates.json", encoding="utf-8")).get("items", []):
            if x.get("id") and x["id"] not in items:
                items[x["id"]] = {"id": x["id"], "name": x.get("n", ""), "hi": x.get("hi", "")}
                m = re.search(r"/p/" + re.escape(x["id"]) + r"\.jpg\?v=([\w-]+)", x.get("p", ""))
                rph[x["id"]] = [None] + ([m.group(1)] if m else [])
    except Exception:
        pass
    g = "web/order/g"
    ip, mp = os.path.join(g, "index.json"), os.path.join(g, "meta.json")
    gidx = json.load(open(ip, encoding="utf-8"))
    meta = json.load(open(mp, encoding="utf-8")) if os.path.exists(mp) else {"old": [], "pehle": []}
    old, pehle = set(meta.get("old", [])), set(meta.get("pehle", []))
    chp = "docs/gallery-chunav.json"; ch = json.load(open(chp, encoding="utf-8"))
    cr_p = "docs/photo-credits-web.json"; cr = json.load(open(cr_p, encoding="utf-8")) if os.path.exists(cr_p) else {}
    fi = json.load(open(os.path.join(gd, "g/index.json"), encoding="utf-8"))
    today, out, log = time.strftime("%Y-%m-%d"), [], []
    os.makedirs("/tmp/csvfoto", exist_ok=True)
    for iid, e in plan.items():
        if iid.startswith("_") or e.get("kya") not in ("main", "main+back", "gallery"):
            continue
        it = items.get(iid)
        if not it or is_tob(it):
            print("⛔ छोड़ा", iid); continue
        fs = [f for f in fi.get(iid, {}).get("files", []) if f.get("csv") == e["csv"]]
        F = next((f for f in fs if f.get("kind") == "front"), None)
        B = next((f for f in fs if f.get("kind") == "back"), None) if e["kya"] == "main+back" else None
        # 18-12: फ़ैसले में फ़ाइल का नाम दिया हो ("f" आगे, "b" पीछे) तो वही — आँख से चुनी हुई
        if e.get("f"):
            F = next((f for f in fs if f["f"] == e["f"]), None)
        if e.get("b") and e["kya"] == "main+back":
            B = next((f for f in fs if f["f"] == e["b"]), None)
        if not F:
            print("✖ फोटो नहीं", iid); continue
        fpath = os.path.join(gd, "g", F["f"])
        n0 = int(gidx.get(iid, 0) or 0)
        prev = [os.path.join(g, f"{iid}_{k}.jpg") for k in (1, 2) if k <= n0 and os.path.exists(os.path.join(g, f"{iid}_{k}.jpg"))]
        if dry:
            print("~", iid, e["kya"], F["f"], B and B["f"], "पहले:", len(prev)); continue
        if len(prev) == 2 and (ch.get(iid) or {}).get("peeche"):
            prev = prev[::-1]  # पहले वाली पीछे की फोटो (_2) को तरजीह — आगे वाली तो नई आ गई
        keep = [open(p, "rb").read() for p in prev]
        if e["kya"] == "gallery":
            if n0 >= 2:
                print("✋ पहले से 2 फोटो — नहीं लगाई", iid); continue
            if n0:
                small(fpath, os.path.join(g, f"{iid}_2.jpg")); gidx[iid] = 2
            else:
                small(fpath, os.path.join(g, f"{iid}_1.jpg")); gidx[iid] = 1
                if iid not in old:
                    pehle.add(iid)
            log.append((iid, "gallery"))
        else:
            oldf = os.path.join("web/p", iid + ".jpg")
            oldp = os.path.join(g, iid + "_old.jpg")
            if not os.path.exists(oldp) and os.path.exists(oldf):  # 🗄️ पुरानी ऐप फोटो कभी न मिटे
                shutil.copyfile(oldf, oldp)
            if os.path.exists(oldp):
                old.add(iid)
            pehle.discard(iid)
            olds = {sha(oldp), sha(oldf)}
            second = None
            if B:
                second = ("new", os.path.join(gd, "g", B["f"]))
            else:
                for b in keep:
                    if hashlib.sha1(b).hexdigest() not in olds:
                        second = ("old", b); break
            small(fpath, os.path.join(g, f"{iid}_1.jpg"))
            n = 1
            if second:
                d2 = os.path.join(g, f"{iid}_2.jpg")
                if second[0] == "new":
                    small(second[1], d2)
                else:
                    open(d2, "wb").write(second[1])
                n = 2
            gidx[iid] = n
            tmp = f"/tmp/csvfoto/{iid}.png"
            Image.open(fpath).convert("RGB").save(tmp)
            PP.clean(tmp).save(tmp)
            frm = PP.cur_ph(iid) or rph.get(iid, [])
            to, _ = pack.photo(tmp, iid)
            if to not in frm:
                out.append({"id": iid, "name": it.get("name", iid), "upd": {"ph": {"from": frm if len(frm) > 1 else (frm[0] if frm else None), "to": to}}})
            cr[iid] = {"name": it.get("name", ""), "src": F.get("page", ""), "img": F.get("url", ""), "source": F.get("host", ""), "kind": "csv", "csv": e["csv"], "date": today}
            log.append((iid, e["kya"]))
        c = ch.get(iid) or {"name": it.get("name", "")}
        c.update(csv=e["csv"], haan=c.get("haan") or f"{today} विक्रम जी: {e['csv']} (Claude ने जाँची)")
        ch[iid] = c
    if dry:
        return
    meta = {"old": sorted(old), "pehle": sorted(pehle - old)}
    json.dump(meta, open(mp, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    json.dump(dict(sorted(gidx.items())), open(ip, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    json.dump(ch, open(chp, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    json.dump(cr, open(cr_p, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    if out:
        kp = os.path.join("/tmp", kid + ".json")
        json.dump({"app": "mh177-pack", "id": kid, "date": today, "by": "विक्रम जी",
                   "note": f"फोटो बदली {today}: {os.path.basename(fp)} की जाँची हुई कंपनी फोटो अब मुख्य — upd ph; पुरानी web/order/g/<id>_old.jpg में",
                   "items": out}, open(kp, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
        pack.add(kp)
    print(f"✅ ऐप-फोटो बदली: {len(out)} (खेप {kid}) · सिर्फ़ ऑनलाइन: {sum(1 for _, k in log if k == 'gallery')} · कुल लगीं: {len(log)}")


if __name__ == "__main__":
    main()
