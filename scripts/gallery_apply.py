#!/usr/bin/env python3
"""🖼️ ऑनलाइन गैलरी लगाना (15-12-2026, विक्रम जी)।
📜 पक्का नियम: हर सामान की सिर्फ़ 1-2 फोटो — आगे की (ऐप + ऑनलाइन) और पीछे की (सिर्फ़ ऑनलाइन)। ज़्यादा कभी नहीं (GitHub की सीमा)।
docs/gallery-chunav.json {id: {aage, peeche?}} (foto-gallery शाखा के फ़ाइल-नाम, विक्रम जी की हाँ के बाद ही) →
web/order/g/<id>_1.jpg (आगे), <id>_2.jpg (पीछे) + web/order/g/index.json {id: गिनती}।
web/p (ऐप की मुख्य फोटो) को यह कभी नहीं छूता। तम्बाकू कभी नहीं। हर फोटो ≤40 KB।
15-12 (विक्रम जी): आगे वाली फोटो ऐप की मुख्य बनी (scripts/mukhya_foto.py) → पुरानी ऐप फोटो <id>_old.jpg (गैलरी में आख़िरी);
web/order/g/meta.json {"old": [_old वाले], "pehle": [अपवाद — ऑर्डर पेज पर पहले ऐप वाली मुख्य फोटो]}।
उपयोग: python3 scripts/gallery_apply.py <रिपो> <foto-gallery फ़ोल्डर> [--check]"""
import json, os, shutil, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from link_photos import load_items, is_tob  # noqa: E402

MAX_PHOTOS, MAX_KB = 2, 40


def check(repo):
    """web/order/g में नियम टूटा हो तो गड़बड़ियों की सूची (ख़ाली = ठीक)।"""
    g = os.path.join(repo, "web/order/g"); bad = []
    idx = json.load(open(os.path.join(g, "index.json"), encoding="utf-8"))
    items = load_items(repo)
    mp = os.path.join(g, "meta.json")
    meta = json.load(open(mp, encoding="utf-8")) if os.path.exists(mp) else {}
    olds = set(meta.get("old", []))
    for pid in olds | set(meta.get("pehle", [])):
        if pid not in idx:
            bad.append(f"meta.json: {pid} गैलरी में नहीं")
    for pid in olds:
        if not os.path.exists(os.path.join(g, f"{pid}_old.jpg")):
            bad.append(f"{pid}_old.jpg नहीं है")
    for f in os.listdir(g):
        if f in ("index.json", "meta.json"):
            continue
        pid, _, n = f.rpartition("_")
        if n == "old.jpg" and pid in olds:
            pass  # 15-12: पुरानी ऐप फोटो, गैलरी में आख़िरी
        elif n not in ("1.jpg", "2.jpg"):
            bad.append(f"{f}: सिर्फ़ _1 (आगे) और _2 (पीछे) चलते हैं")
        if os.path.getsize(os.path.join(g, f)) > MAX_KB * 1024:
            bad.append(f"{f}: {MAX_KB} KB से बड़ी")
        if pid not in idx:
            bad.append(f"{f}: index.json में नहीं")
    for pid, n in idx.items():
        if not (1 <= int(n) <= MAX_PHOTOS):
            bad.append(f"{pid}: {n} फोटो — नियम 1-2")
        for k in range(1, int(n) + 1):
            if not os.path.exists(os.path.join(g, f"{pid}_{k}.jpg")):
                bad.append(f"{pid}_{k}.jpg नहीं है")
        it = items.get(pid)
        if it and is_tob(it):
            bad.append(f"{pid}: ⛔ तम्बाकू")
    return bad


def main():
    a = sys.argv[1:]
    repo = a[0]
    if "--check" in a:
        bad = check(repo); print("\n".join(bad) or "✅ गैलरी नियम ठीक (हर सामान 1-2 फोटो, ≤40 KB)"); sys.exit(1 if bad else 0)
    gd = a[1]
    ch = json.load(open(os.path.join(repo, "docs/gallery-chunav.json"), encoding="utf-8"))
    items = load_items(repo)
    try:
        jn = json.load(open(os.path.join(repo, "docs/gallery-jaanch.json"), encoding="utf-8"))
    except Exception:
        jn = {}
    g = os.path.join(repo, "web/order/g"); os.makedirs(g, exist_ok=True)
    ip = os.path.join(g, "index.json")
    idx = json.load(open(ip, encoding="utf-8")) if os.path.exists(ip) else {}
    for pid, e in ch.items():
        if pid.startswith("_") or not e.get("haan"):
            continue
        if e.get("csv"):
            continue  # 15-12: CSV (Perplexity) वाली फोटो scripts/csv_foto_apply.py ने लगाई — यहाँ दोबारा नहीं  # सिर्फ़ विक्रम जी की हाँ वाले (haan भरा) — बाकी जाँच-शीट के लिए चुने हुए
        it = items.get(pid)
        if it and is_tob(it):
            print("⛔ तम्बाकू, छोड़ा:", pid); continue
        if (jn.get(pid) or {}).get("skip"):
            print("✋ जाँच में छोड़ा:", pid); continue
        src = [e.get("aage"), e.get("peeche")]
        src = [s for s in src if s][:MAX_PHOTOS]
        for k, s in enumerate(src, 1):
            p = os.path.join(gd, "g", s)
            if os.path.getsize(p) > MAX_KB * 1024:
                sys.exit(f"❌ {s} {MAX_KB} KB से बड़ी")
            shutil.copyfile(p, os.path.join(g, f"{pid}_{k}.jpg"))
        idx[pid] = len(src)
        print("🖼️", pid, len(src))
    json.dump(dict(sorted(idx.items())), open(ip, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    bad = check(repo)
    if bad:
        sys.exit("❌ " + "; ".join(bad))
    print("✅", len(idx), "सामान,", sum(idx.values()), "फोटो")


if __name__ == "__main__":
    main()
