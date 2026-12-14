#!/usr/bin/env python3
"""📸 सबसे अच्छी सामने वाली फोटो चुनना (14-12-2026, विक्रम जी) — foto-off (Open Food Facts) + foto-web (कंपनी की साइट) से।

1) जाँच-शीट (Claude खुद देखे):
   python3 scripts/photo_pick.py sheet <foto-off फ़ोल्डर> <foto-web फ़ोल्डर> <बाहर-फ़ोल्डर> [--since <unix-ts>]
   हर लाइन: # | पुरानी ऐप फोटो (web/p) | OFF | वेब | नाम + साइज़ + बारकोड + स्रोत → <बाहर>/jaanch-NN.jpg + rows.json
   गलत सामान / गलत साइज़ / हाथ / पीछे का हिस्सा / वॉटरमार्क / भाव-निशान = छोड़ो (docs/photo-jaanch.json में कारण)।
2) चुनाव docs/photo-chunav-<तारीख>.json: {"<id>": {"from": "off"|"web", "file": "<foto-web की फ़ाइल>", "crop": [l,t,r,b], "src": "…", "why": "…"}}
   (crop = 0-1 हिस्से में, बगल की "साइज़ पट्टी" काटने को; हर नई फोटो सफ़ेद पृष्ठभूमि पर बीच में — clean())
3) विक्रम जी को दिखाने वाली शीट (पुरानी | नई):
   python3 scripts/photo_pick.py propose <चुनाव.json> <foto-off> <foto-web> <बाहर.jpg>
4) ⛔ विक्रम जी की "हाँ" के बाद ही:
   python3 scripts/photo_pick.py apply <चुनाव.json> <foto-off> <foto-web> <खेप-id> [--only id1,id2]
   → web/p/<id>.jpg (pack.photo, ≤20 KB) + खेप `upd ph {from,to}`; पुरानी फोटो foto-web की old/<id>-<ph>.jpg में (कभी न मिटे);
   OFF वाली docs/photo-credits-off.json में ("फोटो: Open Food Facts" CC BY-SA), कंपनी वाली docs/photo-credits-web.json में।
⛔ तम्बाकू कभी नहीं।
"""
import hashlib, json, os, sys, shutil, textwrap, time, glob
from PIL import Image, ImageDraw, ImageFont

R = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
sys.path.insert(0, os.path.join(R, "scripts"))
import link_photos as LP  # noqa: E402  (load_items, is_tob)


def font(sz, bold=False):
    for f in (f"/usr/share/fonts/truetype/freefont/FreeSans{'Bold' if bold else ''}.ttf",
              "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"):
        try:
            return ImageFont.truetype(f, sz)
        except Exception:
            pass
    return ImageFont.load_default()


F, FB, FS = font(17), font(19, True), font(15)


def jload(p, d=None):
    try:
        return json.load(open(p, encoding="utf-8"))
    except Exception:
        return {} if d is None else d


def cur_ph(iid):
    """ऐप में अभी का ph: web/p फ़ाइल का sha1[:8] + खेपों में आख़िरी ph/upd.ph.to"""
    out = []
    f = os.path.join(R, "web/p", iid + ".jpg")
    if os.path.exists(f):
        out.append(hashlib.sha1(open(f, "rb").read()).hexdigest()[:8])
    idx = jload(os.path.join(R, "web/data/items/index.json"), {"packs": []})
    last = None
    for p in idx.get("packs", []):
        for x in jload(os.path.join(R, "web/data/items", p["id"] + ".json")).get("items", []):
            if x.get("id") == iid:
                if x.get("ph"): last = x["ph"]
                u = (x.get("upd") or {}).get("ph")
                if isinstance(u, dict) and u.get("to"): last = u["to"]
    if last and last not in out:
        out.append(last)
    return out


def tile(W, d, path, x, y, s, label):
    d.rectangle([x, y, x + s, y + s], outline=(200, 200, 200))
    if path and os.path.exists(path):
        try:
            im = Image.open(path)
            if im.mode in ("P", "LA", "RGBA", "PA"):
                im = im.convert("RGBA"); bg = Image.new("RGB", im.size, (255, 255, 255)); bg.paste(im, mask=im.split()[3]); im = bg
            im = im.convert("RGB"); im.thumbnail((s - 8, s - 8))
            W.paste(im, (x + (s - im.width) // 2, y + (s - im.height) // 2))
            return
        except Exception:
            pass
    d.text((x + 10, y + s // 2 - 10), label, fill=(180, 0, 0), font=F)


def candidates(off_dir, web_dir, since=None):
    items = LP.load_items(R)
    offi = jload(os.path.join(off_dir, "off/index.json"))
    webi = jload(os.path.join(web_dir, "web/index.json"))
    done_off = jload(os.path.join(R, "docs/photo-credits-off.json"))
    rows = []
    for iid, it in items.items():
        if LP.is_tob(it):
            continue  # ⛔
        o, w = offi.get(iid) or {}, webi.get(iid) or {}
        news = []
        if o.get("ok") and iid not in done_off and (since is None or o.get("ts", 0) >= since):
            p = os.path.join(off_dir, "off", iid + ".jpg")
            if os.path.exists(p): news.append({"from": "off", "file": iid + ".jpg", "path": p, "src": f"OFF: {o.get('off_name', '')} {o.get('off_qty', '')}"})
        for c in w.get("cands", []):
            p = os.path.join(web_dir, "web", c.get("file", "") or "-")
            if c.get("ok") and os.path.exists(p):
                news.append({"from": "web", "file": c["file"], "path": p, "kind": c.get("kind", ""),
                             "src": f"{c.get('source', '')} ({ {'company': 'कंपनी', 'shop': 'दुकान', 'off': 'OFF'}.get(c.get('kind'), '') }) {c.get('w')}×{c.get('h')}"})
        if news:
            rows.append({"id": iid, "it": it, "news": news[:3], "n": w.get("n", "")})
    rows.sort(key=lambda r: (int(r["n"].split(",")[0]) if r["n"][:1].isdigit() else 999, r["it"].get("name", "")))
    return rows


def info(r):
    it = r["it"]
    t = [it.get("name", ""), f"साइज़: {it.get('size') or '-'}   बारकोड: {it.get('barcode') or '-'}" + (f"   सूची #{r['n']}" if r.get("n") else "")]
    for k, c in enumerate(r["news"]):
        t.append(f"{'ABC'[k]}: {c['src']}")
    return t


def sheet(off_dir, web_dir, out, since=None):
    rows = candidates(off_dir, web_dir, since)
    os.makedirs(out, exist_ok=True)
    S, TX, PER = 230, 470, 10
    for pg in range(0, len(rows), PER):
        part = rows[pg:pg + PER]
        W = Image.new("RGB", (60 + 4 * S + TX, 44 + len(part) * (S + 8)), "white"); d = ImageDraw.Draw(W)
        for k, h in enumerate(["पुरानी (ऐप)", "A", "B", "C"]):
            d.text((60 + k * S + 10, 10), h, fill="black", font=FB)
        for j, r in enumerate(part):
            y = 44 + j * (S + 8); n = pg + j + 1
            d.text((8, y + S // 2 - 10), str(n), fill="black", font=FB)
            tile(W, d, os.path.join(R, "web/p", r["id"] + ".jpg"), 60, y, S, "फोटो नहीं")
            for k in range(3):
                tile(W, d, r["news"][k]["path"] if k < len(r["news"]) else None, 60 + (k + 1) * S, y, S, "")
            ly = y + 8
            for li, line in enumerate(info(r)):
                for wl in textwrap.wrap(line, 40)[:2]:
                    d.text((60 + 4 * S + 10, ly), wl, fill="black" if li == 0 else (70, 70, 70), font=FB if li == 0 else FS); ly += 22
        p = os.path.join(out, f"jaanch-{pg // PER + 1:02d}.jpg"); W.save(p, quality=80); print("📸", p, len(part))
    json.dump({str(i + 1): {"id": r["id"], "c": [{k: c[k] for k in ("from", "file")} for c in r["news"]]} for i, r in enumerate(rows)},
              open(os.path.join(out, "rows.json"), "w"), ensure_ascii=False, indent=0)
    print(f"✅ {len(rows)} सामान जाँच-शीट में · {sum(len(r['news']) for r in rows)} नई फोटो")


def clean(path, crop=None):
    """सफ़ेद पृष्ठभूमि पर बीच में: crop=[l,t,r,b] (0-1 हिस्सा, जैसे बगल की साइज़-पट्टी काटना) → ख़ाली किनारा काटो → चौकोर सफ़ेद"""
    from PIL import ImageChops
    im = Image.open(path)
    im = im.convert("RGBA") if im.mode in ("P", "LA", "RGBA") else im.convert("RGB")
    if im.mode == "RGBA":
        bg = Image.new("RGB", im.size, (255, 255, 255)); bg.paste(im, mask=im.split()[3]); im = bg
    if crop:
        w, h = im.size; im = im.crop((int(crop[0] * w), int(crop[1] * h), int(crop[2] * w), int(crop[3] * h)))
    diff = ImageChops.difference(im, Image.new("RGB", im.size, (255, 255, 255))).convert("L").point(lambda v: 255 if v > 18 else 0)
    bb = diff.getbbox()
    if bb:
        im = im.crop(bb)
    w, h = im.size; side = int(max(w, h) * 1.08)
    sq = Image.new("RGB", (side, side), (255, 255, 255)); sq.paste(im, ((side - w) // 2, (side - h) // 2))
    return sq


def pick_path(iid, c, off_dir, web_dir):
    return os.path.join(off_dir, "off", iid + ".jpg") if c.get("from") == "off" else os.path.join(web_dir, "web", c.get("file") or iid + ".jpg")


def ready(iid, c, off_dir, web_dir):
    """चुनी फोटो → साफ़ (सफ़ेद, बीच, पट्टी कटी) /tmp/photo-ready/<id>.jpg"""
    os.makedirs("/tmp/photo-ready", exist_ok=True); q = f"/tmp/photo-ready/{iid}.jpg"
    clean(pick_path(iid, c, off_dir, web_dir), c.get("crop")).save(q, quality=92)
    return q


def propose(ch_p, off_dir, web_dir, outp):
    ch = jload(ch_p); items = LP.load_items(R); S, TX = 260, 470
    ids = [i for i in ch if i in items and not LP.is_tob(items[i])]
    pages = [ids[k:k + 10] for k in range(0, len(ids), 10)]
    for pn, pg in enumerate(pages):
        po = outp if len(pages) == 1 else outp.replace(".jpg", f"-{pn + 1}.jpg")
        _propose_page(pg, ids, ch, items, off_dir, web_dir, po, S, TX)


def _propose_page(pg, ids, ch, items, off_dir, web_dir, outp, S, TX):
    W = Image.new("RGB", (60 + 2 * S + TX, 48 + len(pg) * (S + 10)), "white"); d = ImageDraw.Draw(W)
    d.text((70, 10), "पुरानी (अभी ऐप में)", fill="black", font=FB); d.text((70 + S, 10), "नई (लगेगी)", fill=(0, 110, 0), font=FB)
    for j, iid in enumerate(pg):
        y = 48 + j * (S + 10); it = items[iid]
        d.text((10, y + S // 2 - 10), str(ids.index(iid) + 1), fill="black", font=FB)
        tile(W, d, os.path.join(R, "web/p", iid + ".jpg"), 60, y, S, "फोटो नहीं")
        tile(W, d, ready(iid, ch[iid], off_dir, web_dir), 60 + S, y, S, "?")
        ly = y + 10
        src = "Open Food Facts" if ch[iid].get("from") == "off" else ch[iid].get("src", "वेब")
        for li, line in enumerate([it.get("name", ""), f"साइज़: {it.get('size') or '-'}", f"बारकोड: {it.get('barcode') or '-'}", f"स्रोत: {src}", ch[iid].get("why", "")]):
            for wl in textwrap.wrap(line, 38)[:3]:
                d.text((70 + 2 * S, ly), wl, fill="black" if li == 0 else (70, 70, 70), font=FB if li == 0 else FS); ly += 23
    W.save(outp, quality=82); print("📸", outp, len(pg))


def apply(ch_p, off_dir, web_dir, pid, only=None):
    import pack
    ch = jload(ch_p); items = LP.load_items(R)
    offi = jload(os.path.join(off_dir, "off/index.json")); webi = jload(os.path.join(web_dir, "web/index.json"))
    cr_off_p, cr_web_p = os.path.join(R, "docs/photo-credits-off.json"), os.path.join(R, "docs/photo-credits-web.json")
    cr_off, cr_web = jload(cr_off_p), jload(cr_web_p)
    os.makedirs(os.path.join(web_dir, "old"), exist_ok=True)
    out, today = [], time.strftime("%Y-%m-%d")
    for iid, c in ch.items():
        if only and iid not in only: continue
        it = items.get(iid)
        if not it or LP.is_tob(it): print("⛔ छोड़ा", iid); continue
        if not os.path.exists(pick_path(iid, c, off_dir, web_dir)): print("❌ फोटो नहीं", iid); continue
        src = ready(iid, c, off_dir, web_dir)
        frm = cur_ph(iid)
        oldf = os.path.join(R, "web/p", iid + ".jpg")
        if os.path.exists(oldf) and frm:  # 🗄️ पुरानी फोटो कभी न मिटे
            shutil.copy(oldf, os.path.join(web_dir, "old", f"{iid}-{frm[0]}.jpg"))
        to, _ = pack.photo(src, iid)
        if to in frm: print("= वही फोटो", iid); continue
        out.append({"id": iid, "name": it.get("name", iid), "upd": {"ph": {"from": frm if len(frm) > 1 else (frm[0] if frm else None), "to": to}}})
        if c.get("from") == "off":
            o = offi.get(iid, {})
            cr_off[iid] = {"name": it.get("name", ""), "bc": o.get("bc", it.get("barcode", "")), "src": o.get("src", ""),
                           "license": "CC BY-SA 3.0 — Open Food Facts contributors", "date": today}
        else:
            w = next((x for x in webi.get(iid, {}).get("cands", []) if x.get("file") == c.get("file")), webi.get(iid, {}))
            cr_web[iid] = {"name": it.get("name", ""), "src": w.get("page_url") or w.get("url", ""), "img": w.get("url", ""), "source": w.get("source", ""),
                           "kind": w.get("kind", ""), "date": today}
    if not out:
        print("कुछ नहीं बदला"); return
    tmp = os.path.join("/tmp", pid + ".json")
    json.dump({"app": "mh177-pack", "id": pid, "date": today, "by": "विक्रम जी",
               "note": f"फोटो बदली {today}: OFF/कंपनी/दुकान की साफ़ सामने वाली पैकेट-फोटो (विक्रम जी की हाँ के बाद) — upd ph; पुरानी foto-web/old में", "items": out},
              open(tmp, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    pack.add(tmp)
    json.dump(cr_off, open(cr_off_p, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    if cr_web: json.dump(cr_web, open(cr_web_p, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"✅ {len(out)} फोटो web/p में — खेप {pid}")


if __name__ == "__main__":
    a = sys.argv[1:]
    if a[:1] == ["sheet"] and len(a) >= 4:
        sheet(a[1], a[2], a[3], float(a[a.index("--since") + 1]) if "--since" in a else None)
    elif a[:1] == ["propose"] and len(a) >= 5:
        propose(a[1], a[2], a[3], a[4])
    elif a[:1] == ["apply"] and len(a) >= 5:
        apply(a[1], a[2], a[3], a[4], set(a[a.index("--only") + 1].split(",")) if "--only" in a else None)
    else:
        print(__doc__)
