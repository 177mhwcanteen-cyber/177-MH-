#!/usr/bin/env python3
"""🍛 रसोई की डिश की जाँची हुई CSV फोटो लगाना (18-12-2026, विक्रम जी — 145 वाली फ़ाइल)।
फ़ैसला-फ़ाइल: {"rs-<id>": {"csv": "...", "main": "<g/ की फ़ाइल>", "gal": "<g/ की फ़ाइल या null>", "why": "..."}}
फोटो: gallery-csv दौर की शाखा (foto-csv-<run_id>) का g/ फ़ोल्डर।
  मुख्य (ऑर्डर पेज की टाइल): web/order/rasoi/<id>.jpg — 480px वर्ग, ≤40 KB; फिर scripts/rasoi_thumbs.py चलाओ (s/)।
  🗄️ पुरानी कभी नहीं मिटती: web/order/rasoi/<id>_old.jpg (पहले से हो तो वही रहती) + git इतिहास।
  गैलरी (फोटो पर टैप): web/order/g/<id>_1.jpg = मुख्य, _2.jpg = दूसरी (हर एक ≤40 KB, नियम 1-2)।
  rasoi.json में सिर्फ़ उस डिश का "p" (?v= नया, ताकि फ़ोन पुरानी फोटो न दिखाए)। HTML/CSS/JS नहीं छूता।
उपयोग: python3 scripts/rasoi_foto_apply.py <रिपो> <फ़ैसला.json> <फोटो-फ़ोल्डर> [--dry]"""
import io, json, os, shutil, sys, time
from PIL import Image, ImageFilter

S, KB = 480, 40


def square(src, dst, px=S, kb=KB):
    im = Image.open(src).convert("RGB")
    w, h = im.size; k = min(w, h)
    im = im.crop(((w - k) // 2, (h - k) // 2, (w - k) // 2 + k, (h - k) // 2 + k))
    if k != px:
        im = im.resize((px, px), Image.LANCZOS)
        if k < px:
            im = im.filter(ImageFilter.UnsharpMask(radius=1.5, percent=50, threshold=2))
    for q in (88, 84, 80, 76, 72, 68, 62, 56, 50):
        b = io.BytesIO(); im.save(b, "JPEG", quality=q, optimize=True, progressive=True)
        if b.tell() <= kb * 1024:
            break
    if b.tell() > kb * 1024:
        sys.exit(f"❌ {src} {kb} KB में नहीं आई")
    open(dst, "wb").write(b.getvalue())


def main():
    a = sys.argv[1:]
    repo, fp, gd, dry = a[0], os.path.abspath(a[1]), os.path.abspath(a[2]), "--dry" in a
    os.chdir(repo)
    plan = json.load(open(fp, encoding="utf-8"))
    rj_p = "web/order/rasoi.json"; rj = json.load(open(rj_p, encoding="utf-8"))
    dish = {i["id"]: i for i in rj["items"]}
    g = "web/order/g"; ip = os.path.join(g, "index.json"); gidx = json.load(open(ip, encoding="utf-8"))
    cr_p = "docs/photo-credits-web.json"; cr = json.load(open(cr_p, encoding="utf-8")) if os.path.exists(cr_p) else {}
    fi = json.load(open(os.path.join(gd, "g/index.json"), encoding="utf-8"))
    today, ver, n = time.strftime("%Y-%m-%d"), time.strftime("%m%d"), 0
    for rid, e in plan.items():
        if rid.startswith("_") or not e.get("main"):
            continue
        if rid not in dish:
            print("✖ रसोई में नहीं", rid); continue
        files = {f["f"]: f for f in fi.get(rid, {}).get("files", [])}
        M = files.get(e["main"]); G = files.get(e.get("gal") or "")
        if not M:
            print("✖ फोटो नहीं", rid, e["main"]); continue
        if dry:
            print("~", rid, M["f"], G and G["f"]); continue
        main_p = f"web/order/rasoi/{rid}.jpg"; old_p = f"web/order/rasoi/{rid}_old.jpg"
        if os.path.exists(main_p) and not os.path.exists(old_p):
            shutil.copyfile(main_p, old_p)
        square(os.path.join(gd, "g", M["f"]), main_p)
        shutil.copyfile(main_p, os.path.join(g, f"{rid}_1.jpg")); k = 1
        if G:
            square(os.path.join(gd, "g", G["f"]), os.path.join(g, f"{rid}_2.jpg")); k = 2
        gidx[rid] = k
        dish[rid]["p"] = f"order/rasoi/{rid}.jpg?v={ver}"
        cr[rid] = {"name": dish[rid].get("n", ""), "src": M.get("page", ""), "img": M.get("url", ""), "source": M.get("host", ""),
                   "kind": "csv-rasoi", "csv": e.get("csv", ""), "lic": e.get("lic", ""), "date": today}
        if G:
            cr[rid]["gal"] = {"src": G.get("page", ""), "img": G.get("url", ""), "source": G.get("host", ""), "lic": e.get("lic2", "")}
        n += 1
    if dry:
        return
    nl = "\n" if open(rj_p, encoding="utf-8").read().endswith("\n") else ""
    open(rj_p, "w", encoding="utf-8").write(json.dumps(rj, ensure_ascii=False, indent=1) + nl)
    json.dump(dict(sorted(gidx.items())), open(ip, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    json.dump(cr, open(cr_p, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"✅ रसोई की {n} डिश की फोटो लगीं — अब python3 scripts/rasoi_thumbs.py")


if __name__ == "__main__":
    main()
