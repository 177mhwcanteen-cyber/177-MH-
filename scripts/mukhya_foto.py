#!/usr/bin/env python3
"""📸 ऑनलाइन गैलरी की आगे वाली फोटो = ऐप की मुख्य फोटो (15-12-2026, विक्रम जी का फ़ैसला)।
docs/mukhya-foto-15-12.json: {id: {badlo: true, nayi: "<foto-gallery फ़ाइल>", strip?: px} | {apvad: कोड, why}}; "_haan" भरा = विक्रम जी की हाँ।
⛔ "_haan" खाली हो तो कुछ नहीं चढ़ता।
हर badlo सामान: foto-gallery की फोटो → (BigBasket साइज़-पट्टी कटी) सफ़ेद, बीच में, चौकोर → pack.photo (≤20 KB) web/p/<id>.jpg
  + खेप `upd ph {from,to}` (ऐप में बिलिंग टाइल, सामान-कार्ड, लेबल-लिस्ट, भाव-पॉपअप सब में नई)।
पुरानी web/p फोटो कभी नहीं मिटती: web/order/g/<id>_old.jpg (ऑर्डर पेज पर गैलरी में आख़िरी) + git इतिहास।
अपवाद (apvad): मुख्य पुरानी ही; ऑर्डर पेज गैलरी में पहले मुख्य फोटो, फिर नई (web/order/g/meta.json "pehle")।
⛔ तम्बाकू कभी नहीं (web/order/g में कभी नहीं)।
उपयोग: python3 scripts/mukhya_foto.py <रिपो> <foto-gallery फ़ोल्डर> <खेप-id> [--dry]"""
import hashlib, json, os, shutil, sys, time
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from link_photos import load_items, is_tob  # noqa: E402
import photo_pick as PP  # noqa: E402


def cut_strip(im, x):
    return im.crop((0, 0, x, im.height)) if x else im


def main():
    a = sys.argv[1:]
    repo, gd, pid, dry = a[0], a[1], a[2], "--dry" in a
    os.chdir(repo)
    import pack
    plan = json.load(open("docs/mukhya-foto-15-12.json", encoding="utf-8"))
    if not plan.get("_haan") and not dry:
        sys.exit("⛔ विक्रम जी की हाँ नहीं (_haan खाली) — कुछ नहीं चढ़ा")
    items = load_items(repo)
    g = "web/order/g"; mp = os.path.join(g, "meta.json")
    meta = json.load(open(mp, encoding="utf-8")) if os.path.exists(mp) else {"old": [], "pehle": []}
    old, pehle = set(meta.get("old", [])), set(meta.get("pehle", []))
    gidx = json.load(open(os.path.join(g, "index.json"), encoding="utf-8"))
    cr_p = "docs/photo-credits-web.json"; cr = json.load(open(cr_p, encoding="utf-8")) if os.path.exists(cr_p) else {}
    fi = json.load(open(os.path.join(gd, "g/index.json"), encoding="utf-8"))
    out, today = [], time.strftime("%Y-%m-%d")
    os.makedirs("/tmp/mukhya", exist_ok=True)
    for iid, e in plan.items():
        if iid.startswith("_"):
            continue
        it = items.get(iid)
        if not it or is_tob(it) or iid not in gidx:
            print("⛔ छोड़ा", iid); continue
        if e.get("apvad"):
            pehle.add(iid); continue
        if not e.get("badlo"):
            continue
        src = os.path.join(gd, "g", e["nayi"])
        im = cut_strip(Image.open(src).convert("RGB"), e.get("strip"))
        tmp = f"/tmp/mukhya/{iid}.png"; im.save(tmp)
        PP.clean(tmp).save(tmp)
        frm = PP.cur_ph(iid)
        oldf = os.path.join("web/p", iid + ".jpg")
        if dry:
            print("~", iid, frm); continue
        if os.path.exists(oldf):  # 🗄️ पुरानी फोटो कभी न मिटे → ऑर्डर पेज गैलरी में आख़िरी
            shutil.copyfile(oldf, os.path.join(g, iid + "_old.jpg")); old.add(iid)
        to, _ = pack.photo(tmp, iid)
        if to in frm:
            print("= वही फोटो", iid); continue
        out.append({"id": iid, "name": it.get("name", iid), "upd": {"ph": {"from": frm if len(frm) > 1 else (frm[0] if frm else None), "to": to}}})
        f = next((x for x in fi.get(iid, {}).get("files", []) if x.get("f") == e["nayi"]), {})
        cr[iid] = {"name": it.get("name", ""), "src": f.get("page", ""), "img": f.get("url", ""), "source": f.get("host", ""), "kind": "gallery", "date": today}
    if dry:
        return
    meta = {"old": sorted(old), "pehle": sorted(pehle - old)}
    json.dump(meta, open(mp, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    if out:
        kp = os.path.join("/tmp", pid + ".json")
        json.dump({"app": "mh177-pack", "id": pid, "date": today, "by": "विक्रम जी",
                   "note": f"फोटो बदली {today}: ऑनलाइन गैलरी की कंपनी वाली आगे की फोटो अब मुख्य (विक्रम जी की हाँ के बाद) — upd ph; पुरानी web/order/g/<id>_old.jpg में",
                   "items": out}, open(kp, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
        pack.add(kp)
        json.dump(cr, open(cr_p, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"✅ {len(out)} सामान की ऐप-फोटो बदली — खेप {pid}; पुरानी _old: {len(meta['old'])}; अपवाद (पहले पुरानी): {len(meta['pehle'])}")


if __name__ == "__main__":
    main()
