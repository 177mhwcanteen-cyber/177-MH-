#!/usr/bin/env python3
"""🔐 रुके बिलों की ताले वाली फ़ाइल (.vbe) को चढ़ाना (13-12-2026, विक्रम जी: "कोई बिल कभी न अटके") — web/se-bkp.js का दूसरा सिरा।
फ़ोन रुके बिल Downloads/VBE-बिल-बैकअप/ruke-bill-<संस्था>.vbe में रखता है; "📤 रुके बिल मालिक को भेजें" से WhatsApp (9509553600)।
कोई भी Claude वह फ़ाइल पाए तो:
  python3 scripts/obk.py <फ़ाइल.vbe> [--hisab <हिसाब-रिपो का फ़ोल्डर>]
  python3 scripts/obk.py --from-hisab <हिसाब-रिपो का फ़ोल्डर>   (हिसाब-Action के दोबारा-ताले वाले टुकड़े → मालिक का फ़ोन)
1) फ़ाइल जाँचो (VBE बिल-बैकअप? इसी संस्था की? — 177 और भैरव कभी न मिलें; दूसरी संस्था की = मना)।
2) शाखा claude-data/claude/obk/<नाम>.vbe + index.json → push। मालिक (विक्रम जी) का फ़ोन ऐप खोलते ही / 30 मिनट में
   इसे खींचकर अपनी चाबी से खोलता है और हर बिल Firebase में चढ़ाता है — बिल-नंबर पहले से हो तो छोड़ देता है (दोहराव कभी नहीं)।
   (फ़ाइल ताले में है, इसलिए सार्वजनिक शाखा में रखना सुरक्षित; फ़ोन में GitHub की कोई चाबी नहीं — फ़ोन सिर्फ़ पढ़ता है।)
3) --hisab दिया तो वही फ़ाइल हिसाब-रिपो (mh177-hisab / bhairav-hisab) की bill-backup/aaye/ में → push → वहाँ का Action (bkp.yml)
   हिसाब-चाबी से खोलकर reports/ruke-bill.md बनाता है (बिल-नंबर से दोहराव-जाँच: bill-backup/chadhe.json)।
यह स्क्रिप्ट कुछ नहीं खोलती, कोई चाबी नहीं माँगती, Firebase को सीधे नहीं छूती।"""
import hashlib, json, os, re, shutil, subprocess, sys, time

REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
ORG = (re.search(r'org:\s*"([a-z0-9]+)"', open(os.path.join(REPO, "web", "config.js"), encoding="utf8").read()) or [None, "mh177"])[1]


def git(*a, cwd=REPO):
    return subprocess.run(["git", *a], cwd=cwd, check=True, capture_output=True, text=True).stdout


def check(path):
    try: F = json.load(open(path, encoding="utf8"))
    except Exception: sys.exit("❌ यह फ़ाइल पढ़ी नहीं गई (JSON नहीं) — WhatsApp से पूरी फ़ाइल (दस्तावेज़) लो, फ़ोटो/संदेश नहीं")
    if F.get("t") != "vbe-bkp" or not isinstance(F.get("chunks"), list): sys.exit("❌ यह VBE बिल-बैकअप फ़ाइल नहीं")
    if F.get("org") and F["org"] != ORG: sys.exit(f"⛔ यह {F['org']} की फ़ाइल है, यह रिपो {ORG} का — 177 और भैरव कभी न मिलें। सही रिपो में चलाओ।")
    for c in F["chunks"]:
        if not (c.get("k") and c.get("iv") and c.get("ct")): sys.exit("❌ फ़ाइल का कोई टुकड़ा ताले में नहीं — रोक दिया")
    n = sum(int(c.get("n") or 0) for c in F["chunks"]); s = sum(int(c.get("sum") or 0) for c in F["chunks"])
    nos = sorted({x for c in F["chunks"] for x in (c.get("nos") or [])})
    return F, n, s, nos


def worktree():
    wt = f"/tmp/{ORG}-claude-data"
    git("fetch", "-q", "origin", "+claude-data:refs/remotes/origin/claude-data")
    if not os.path.exists(wt): git("worktree", "add", "-f", wt, "origin/claude-data")
    else: git("checkout", "-q", "--detach", "origin/claude-data", cwd=wt); git("reset", "-q", "--hard", "origin/claude-data", cwd=wt)
    return wt


def main(path, hisab=None):
    F, n, s, nos = check(path)
    if push_app(path, F, n, s) and hisab: to_hisab(path, hisab, n)
    print("बिल-नंबर:", ", ".join(nos[:30]) + (" …" if len(nos) > 30 else ""))


def push_app(path, F, n, s):
    raw = open(path, "rb").read(); h = hashlib.sha256(raw).hexdigest()[:10]
    name = f"{ORG}-{time.strftime('%d%m-%H%M')}-{h}.vbe"
    print(f"✓ फ़ाइल ठीक: {ORG} · {n} बिल · ₹{s} · {len(F['chunks'])} टुकड़े")
    wt = worktree(); d = f"{wt}/claude/obk"; os.makedirs(d, exist_ok=True)
    ip = f"{d}/index.json"; ix = json.load(open(ip)) if os.path.exists(ip) else {"files": []}
    old = next((x for x in ix["files"] if x.get("h") == h), None); push_app.last = name
    if old: print("• यही फ़ाइल पहले से भेजी हुई — दोबारा नहीं"); push_app.last = old["name"]
    else:
        open(f"{d}/{name}", "wb").write(raw)
        ix["files"].append({"name": name, "ts": int(time.time() * 1000), "h": h, "n": n}); ix["files"] = ix["files"][-60:]
        json.dump(ix, open(ip, "w"), ensure_ascii=False)
        git("add", "-A", cwd=wt); git("commit", "-qm", f"रुके बिल ({n}) मालिक के फ़ोन के लिए", cwd=wt); git("push", "-q", "origin", "HEAD:claude-data", cwd=wt)
        print(f"✓ claude-data/claude/obk/{name} — विक्रम जी का फ़ोन ऐप खोलते ही / 30 मिनट में चढ़ाएगा (बिल-नंबर से दोहराव-जाँच)")
    return name


def hisab_ok(hisab):
    cfg = open(os.path.join(hisab, ".github", "workflows", "hisab.yml"), encoding="utf8").read()
    want = "177-MH-" if ORG == "mh177" else "bhairav-canteen-app"
    if want not in cfg: sys.exit(f"⛔ {hisab} इस संस्था ({ORG}) का हिसाब-रिपो नहीं लगता — रोक दिया")


def to_hisab(path, hisab, n):
    name = os.path.basename(push_app.last)
    hisab_ok(hisab); git("pull", "-q", "--rebase", cwd=hisab)
    aa = os.path.join(hisab, "bill-backup", "aaye"); os.makedirs(aa, exist_ok=True)
    if os.path.exists(os.path.join(hisab, "bill-backup", "padhe", name)) or os.path.exists(os.path.join(aa, name)):
        print("• हिसाब-रिपो में पहले से"); return
    shutil.copy(path, os.path.join(aa, name))
    git("add", f"bill-backup/aaye/{name}", cwd=hisab)
    git("commit", "-qm", f"रुके बिल की ताले वाली फ़ाइल ({n} बिल)", cwd=hisab); git("push", "-q", cwd=hisab)
    print("✓ हिसाब-रिपो में रखी — वहाँ का Action खोलकर reports/ruke-bill.md बनाएगा;"
          " जो टुकड़े मालिक की चाबी से पहले के हैं वे bill-backup/owner/ में आएँगे → फिर: python3 scripts/obk.py --from-hisab " + hisab)


def from_hisab(hisab):
    """हिसाब-रिपो का Action जो टुकड़े मालिक की चाबी से दोबारा ताले में रखता है (bill-backup/owner/) → claude-data/claude/obk/"""
    hisab_ok(hisab); git("pull", "-q", "--rebase", cwd=hisab)
    d = os.path.join(hisab, "bill-backup", "owner")
    fs = sorted(f for f in os.listdir(d) if f.endswith(".vbe")) if os.path.isdir(d) else []
    if not fs: print("हिसाब-रिपो में मालिक के लिए कोई फ़ाइल नहीं (Action चला? Actions → bkp देखो)"); return
    for f in fs:
        F, n, s, nos = check(os.path.join(d, f)); push_app(os.path.join(d, f), F, n, s)


if __name__ == "__main__":
    a = sys.argv[1:]
    if not a or (a[0].startswith("-") and a[0] != "--from-hisab") or (a[0] == "--from-hisab" and len(a) < 2): sys.exit(__doc__)
    if a[0] == "--from-hisab": from_hisab(a[1]); sys.exit(0)
    hz = a[a.index("--hisab") + 1] if "--hisab" in a else None
    main(a[0], hz)
