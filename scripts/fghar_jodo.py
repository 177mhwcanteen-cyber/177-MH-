#!/usr/bin/env python3
"""📸 फोटो-घर भरो — आँख से जाँची फोटो foto-gallery में जोड़ो (19-12-2026, विक्रम जी)

उपयोग: python3 scripts/fghar_jodo.py <foto-gallery worktree> <उम्मीदवार फ़ोल्डर (fghar-khoj-<run>)> <picks.json> <repo>
picks.json = {id: {"ok": {"1": "aage", "3": "peeche"}, "rej": {"2": "दूसरी कंपनी का पैकेट"}, "note": "..."}}
- ok वाली: g/<id>_<अगला ख़ाली n>.jpg (पुरानी फ़ाइल कभी नहीं बदलती/मिटती) + g/index.json में
  {f, url, page, host, w, h, kb, dh, sha, ts, by:"duet", side, note}
- rej वाली: docs/gallery-jaanch.json {id: {urls: {url: कारण}}} — ताकि दोबारा न आए
⛔ तम्बाकू कभी नहीं (fghar_khoj पहले ही छोड़ता है; यहाँ भी जाँच)। विक्रम जी का क्रम (pub/fotoGhar) नहीं छूता।
"""
import json, os, re, shutil, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from link_photos import load_items, is_tob  # noqa: E402


def main(fg, cdir, picks_p, repo):
    picks = json.load(open(picks_p, encoding="utf-8"))
    cand = json.load(open(os.path.join(cdir, "cand.json"), encoding="utf-8"))
    items = load_items(repo)
    gdir = os.path.join(fg, "g"); idx_p = os.path.join(gdir, "index.json")
    idx = json.load(open(idx_p, encoding="utf-8"))
    jp = os.path.join(repo, "docs/gallery-jaanch.json"); jaanch = json.load(open(jp, encoding="utf-8"))
    added = rejn = 0
    for pid, P in picks.items():
        it = items.get(pid, {})
        if pid.startswith("t-") or (it and is_tob(it)):
            print("⛔", pid, "तम्बाकू — छोड़ा"); continue
        C = {str(f["k"]): f for f in (cand.get(pid) or {}).get("files", [])}
        rec = idx.get(pid) or {"name": it.get("name", (cand.get(pid) or {}).get("name", "")), "files": [], "pages": {}, "rej": {}}
        rec.setdefault("files", [])
        for k, side in (P.get("ok") or {}).items():
            f = C.get(str(k))
            if not f:
                print("✖ नहीं मिली", pid, k); continue
            if any(x.get("url") == f["url"] for x in rec["files"]):
                continue
            n = 1
            used = {x.get("f") for x in rec["files"]}
            while os.path.exists(os.path.join(gdir, f"{pid}_{n}.jpg")) or f"{pid}_{n}.jpg" in used:
                n += 1
            fn = f"{pid}_{n}.jpg"
            shutil.copyfile(os.path.join(cdir, pid, f"k{k}.jpg"), os.path.join(gdir, fn))
            rec["files"].append({"f": fn, "url": f["url"], "page": f.get("page", ""), "host": f.get("host", ""), "w": f["w"], "h": f["h"],
                                 "kb": f["kb"], "dh": f["dh"], "sha": f["sha"], "ts": int(time.time()), "by": "duet", "side": side,
                                 "note": P.get("note", "")})
            added += 1
        rec["why"] = ""
        idx[pid] = rec
        for k, why in (P.get("rej") or {}).items():
            f = C.get(str(k))
            if f:
                jaanch.setdefault(pid, {}).setdefault("urls", {})[f["url"]] = why; rejn += 1
    json.dump(idx, open(idx_p, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    json.dump(jaanch, open(jp, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(f"✓ जोड़ीं {added} · रोकीं {rejn}")


if __name__ == "__main__":
    main(*sys.argv[1:5])
