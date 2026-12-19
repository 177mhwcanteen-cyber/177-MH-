#!/usr/bin/env python3
"""📸 फोटो-घर की सूची (19-12-2026, विक्रम जी — docs/फोटो-घर-प्रॉम्प्ट-19-12.txt)

foto-gallery शाखा में जो उम्मीदवार फोटो पड़ी हैं (GitHub ने लाईं) पर अभी ऑर्डर-पेज (web/order/g) में नहीं लगीं,
उनकी हल्की सूची web/order/fghar.json = {id: [n, ...]} बनाती है — मालिक के ऐप का "📸 फोटो-घर" इन्हें
raw.githubusercontent से (सिर्फ़ मालिक, सिर्फ़ खुलने पर, lazy) दिखाता है ताकि विक्रम जी चुन सकें।

छोड़ता है: ⛔ तम्बाकू, docs/gallery-jaanch.json में skip / aankh (आँख से रोकी — दूसरी कंपनी का पैकेट) / urls में रोका लिंक,
और वह फोटो जो web/order/g में पहले से हू-ब-हू लगी है (git blob एक जैसा)। कुछ नहीं मिटाता, कोई फोटो नहीं बदलता।

चलाना: git fetch origin +foto-gallery:refs/remotes/origin/foto-gallery && python3 scripts/fghar_list.py .
"""
import json, os, re, subprocess, sys


def git(repo, *a):
    return subprocess.run(["git", "-C", repo, *a], capture_output=True, text=True, check=True).stdout


def main(repo):
    ref = "origin/foto-gallery"
    idx = json.loads(git(repo, "show", ref + ":g/index.json"))
    tree = {}
    for ln in git(repo, "ls-tree", "-r", ref, "g/").splitlines():
        meta, path = ln.split("\t", 1)
        tree[os.path.basename(path)] = meta.split()[2]
    web = {}
    for ln in git(repo, "ls-files", "-s", "web/order/g/").splitlines():
        meta, path = ln.split("\t", 1)
        web[meta.split()[1]] = os.path.basename(path)
    jaanch = json.load(open(os.path.join(repo, "docs/gallery-jaanch.json"), encoding="utf-8"))
    tob = set()
    try:
        R = json.load(open(os.path.join(repo, "web/order/rates.json"), encoding="utf-8"))
        tob = {str(i.get("id")) for i in (R.get("items") or []) if isinstance(i, dict) and (i.get("tob") or i.get("secret"))}
    except Exception:
        pass
    out = {}
    for pid, rec in idx.items():
        j = jaanch.get(pid) or {}
        if pid in tob or j.get("skip") or j.get("aankh") or re.match(r"t-", pid):
            continue
        bad = set((j.get("urls") or {}).keys())
        ns = []
        for f in rec.get("files") or []:
            fn = f.get("f", "")
            m = re.fullmatch(re.escape(pid) + r"_(\d+)\.jpg", fn)
            if not m or fn not in tree or f.get("url") in bad:
                continue
            if tree[fn] in web:  # हू-ब-हू पहले से ऑर्डर-पेज पर
                continue
            ns.append(int(m.group(1)))
        if ns:
            out[pid] = sorted(set(ns))
    p = os.path.join(repo, "web/order/fghar.json")
    json.dump(out, open(p, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print(f"✓ fg.json: {len(out)} सामान, {sum(len(v) for v in out.values())} नई चुनने लायक फोटो")


if __name__ == "__main__":
    sys.exit(main(sys.argv[1] if len(sys.argv) > 1 else "."))
