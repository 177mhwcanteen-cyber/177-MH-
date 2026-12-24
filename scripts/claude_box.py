#!/usr/bin/env python3
"""🧑‍💼 177 MH ↔ Claude का ताले वाला डिब्बा (01-12-2026, सब्ज़ी एक्सप्रेस से) — web/se-claude.js का दूसरा सिरा।
  fetch <dir>                 (GitHub Action) pub/cx_idx + pub/cx_<दिन> → <dir>/claude/in/<दिन>.json  (ताले में ही)
  inbox [--key PEM]           (Claude) शाखा claude-data खींचो, खोलो → /tmp/mh177-in/<दिन>.md + key.txt (फोन की चाबी)
  newkey                      (Claude, हर नई चैट में पहले) नई चाबी-जोड़ी → निजी /tmp/mh177-claude/key.pem (कहीं सहेजी नहीं जाती),
                              सार्वजनिक claude-data/claude/pub.json → फोन अगली बार (≤30 मिनट / ऐप खोलते ही) नई चाबी से भेजेगा
  send <दिन> <audit.json> [--key PEM]  (Claude) ऑडिट ताले में → claude-data/claude/out/<दिन>.json + index.json → push
audit.json: {"verdict":"एक लाइन", "rows":[["कुल बिक्री","₹10,325"],…], "issues":[{"t":"…","amt":"1,150","lvl":"पक्का|शक|नोट","why":"…"}],
             "ask":["साथियों से सवाल…"], "note":"…"}
निजी चाबी सिर्फ़ चल रहे सत्र में (/tmp/mh177-claude/key.pem) — GitHub पर कभी नहीं; नई चैट = newkey।"""
import base64, json, os, subprocess, sys, time, urllib.request

import re
# 🏢 11-12-2026: संस्था-वार (भैरव रिपो में भी यही फ़ाइल चलती है) — Firebase प्रोजेक्ट/चाबी इसी रिपो की web/config.js से
REPO = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
_C = open(os.path.join(REPO, "web", "config.js"), encoding="utf8").read()
ORG = (re.search(r'org:\s*"([a-z0-9]+)"', _C) or [None, "mh177"])[1]
_F = _C[_C.index("firebase:"):]
PROJ = re.search(r'projectId:\s*"([^"]+)"', _F).group(1)
API = re.search(r'apiKey:\s*"([^"]+)"', _F).group(1)
PEM = f"/tmp/{ORG}-claude/key.pem"
OUT = f"/tmp/{ORG}-in"


def rest(doc):
    u = f"https://firestore.googleapis.com/v1/projects/{PROJ}/databases/(default)/documents/pub/{doc}?key={API}"
    rq = urllib.request.Request(u, headers={"Referer": "https://177mhwcanteen-cyber.github.io/"})
    try:
        return json.load(urllib.request.urlopen(rq, timeout=30))
    except Exception as e:
        print("नहीं मिला", doc, e); rest.err = f"{doc}: {e}"[:160]; return None


def val(v):
    if "stringValue" in v: return v["stringValue"]
    if "integerValue" in v: return int(v["integerValue"])
    if "doubleValue" in v: return v["doubleValue"]
    if "mapValue" in v: return {k: val(x) for k, x in v["mapValue"].get("fields", {}).items()}
    return None


def raasta(d, err, newest=None):
    """13-12 महा-जाँच (f): रास्ते की हालत claude/in/_raasta.json में — सिर्फ़ हालत बदले तब लिखो (हर 15 मिनट commit नहीं)।
    Firebase सीमा (429) या कोई गलती = Actions पर ⚠ ; हिसाब-रिपो इसे पढ़कर reports/raasta.md में लाल दिखाता है।"""
    p = f"{d}/claude/in/_raasta.json"; os.makedirs(os.path.dirname(p), exist_ok=True)
    old = json.load(open(p)) if os.path.exists(p) else {}
    now = int(time.time() * 1000)
    if err:
        print(f"::warning title=ऐप से हिसाब नहीं आया::{err}")
        if "429" in err: print("::warning::Firebase की आज की मुफ़्त सीमा भर गई — पैक नहीं पढ़ पाए (सीमा दोपहर 1:30 बजे IST खुलती है)")
        if old.get("err") and old.get("errKind") == ("429" if "429" in err else "x"): return
        o = {"ok": False, "err": err, "errKind": "429" if "429" in err else "x", "since": now, "lastOk": old.get("lastOk"), "newest": old.get("newest")}
    else:
        if old.get("ok") and old.get("newest") == newest: return
        o = {"ok": True, "lastOk": now, "newest": newest}
    json.dump(o, open(p, "w"), ensure_ascii=False)


def fetch(d):
    rest.err = ""
    ix = rest("cx_idx")
    if not ix: raasta(d, rest.err or "cx_idx खाली"); return
    dates = val({"mapValue": {"fields": ix.get("fields", {})}}).get("d", {}) or {}
    os.makedirs(f"{d}/claude/in", exist_ok=True)
    for day, ts in sorted(dates.items())[-15:]:
        p = f"{d}/claude/in/{day}.json"
        if os.path.exists(p) and json.load(open(p)).get("ts") == ts: continue
        doc = rest("cx_" + day)
        if not doc: continue
        o = {k: val(v) for k, v in doc.get("fields", {}).items()}
        json.dump(o, open(p, "w"), ensure_ascii=False); print("नया:", day)
    dk = dak(d)
    raasta(d, rest.err, max([*dates.values(), *dk]) if (dates or dk) else None)


def dak(d):
    """🧾 24-12 बिल-डाक (web/se-dak.js): बिलिंग वाले फ़ोन के ताले वाले बिल pub/cs_<दिन>_<फ़ोन> → claude/in/b_<दिन>_<फ़ोन>.json।
    सूची pub/cs_idx = {d:{<दिन>_<फ़ोन>: समय}, fin:{<दिन>: समय}}; "पक्के" दिन claude/in/_dak.json में। पिछले 15 दिन के ही।"""
    ix = rest("cs_idx")
    if not ix: rest.err = "" if "404" in rest.err else rest.err; return []  # डाक वाला ऐप अभी किसी फ़ोन में नहीं
    I = val({"mapValue": {"fields": ix.get("fields", {})}}) or {}
    K, fin = I.get("d") or {}, I.get("fin") or {}
    days = sorted({k[:10] for k in K if re.fullmatch(r"\d{4}-\d{2}-\d{2}_[a-z0-9]{4}", k)})[-15:]
    for k, ts in sorted(K.items()):
        if k[:10] not in days or not re.fullmatch(r"\d{4}-\d{2}-\d{2}_[a-z0-9]{4}", k): continue
        p = f"{d}/claude/in/b_{k}.json"
        if os.path.exists(p) and json.load(open(p)).get("ts") == ts: continue
        doc = rest("cs_" + k)
        if not doc: continue
        json.dump({a: val(v) for a, v in doc.get("fields", {}).items()}, open(p, "w"), ensure_ascii=False); print("बिल-डाक:", k)
    p = f"{d}/claude/in/_dak.json"; o = {"fin": fin}
    if not os.path.exists(p) or json.load(open(p)) != o: json.dump(o, open(p, "w"))
    return [t for t in K.values() if isinstance(t, int)]


def keys(pem):
    from cryptography.hazmat.primitives import serialization
    return serialization.load_pem_private_key(open(pem, "rb").read(), None)


def git(*a, cwd=REPO):
    return subprocess.run(["git", *a], cwd=cwd, check=True, capture_output=True, text=True).stdout


def worktree():
    wt = f"/tmp/{ORG}-claude-data"
    git("fetch", "-q", "origin", "+claude-data:refs/remotes/origin/claude-data")
    if not os.path.exists(wt): git("worktree", "add", "-f", wt, "origin/claude-data")
    else: git("checkout", "-q", "--detach", "origin/claude-data", cwd=wt); git("reset", "-q", "--hard", "origin/claude-data", cwd=wt)
    return wt


def newkey(pem):
    from cryptography.hazmat.primitives.asymmetric import rsa
    from cryptography.hazmat.primitives import serialization
    k = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    os.makedirs(os.path.dirname(pem), exist_ok=True)
    open(pem, "wb").write(k.private_bytes(serialization.Encoding.PEM, serialization.PrivateFormat.PKCS8, serialization.NoEncryption())); os.chmod(pem, 0o600)
    pub = base64.b64encode(k.public_key().public_bytes(serialization.Encoding.DER, serialization.PublicFormat.SubjectPublicKeyInfo)).decode()
    wt = worktree(); kid = "k" + str(int(time.time()))
    json.dump({"kid": kid, "pub": pub, "ts": int(time.time() * 1000)}, open(f"{wt}/claude/pub.json", "w"))
    git("add", "-A", cwd=wt); git("commit", "-qm", "Claude की नई सार्वजनिक चाबी", cwd=wt); git("push", "-q", "origin", "HEAD:claude-data", cwd=wt)
    print("✓ नई चाबी", kid, "— फोन ऐप खोलते ही / 30 मिनट में इसी से भेजेगा")


def inbox(pem):
    from cryptography.hazmat.primitives.asymmetric import padding
    from cryptography.hazmat.primitives import hashes
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM
    k, wt = keys(pem), worktree()
    os.makedirs(OUT, exist_ok=True); last = (0, None)
    for f in sorted(os.listdir(f"{wt}/claude/in")):
        if not f.endswith(".json"): continue
        o = json.load(open(f"{wt}/claude/in/{f}"))
        try: K = k.decrypt(base64.b64decode(o["wk"]), padding.OAEP(mgf=padding.MGF1(hashes.SHA256()), algorithm=hashes.SHA256(), label=None))
        except Exception: print(f[:-5], "— पुरानी चाबी का (नहीं खुला; फोन नई चाबी से फिर भेजेगा)"); continue
        t = AESGCM(K).decrypt(base64.b64decode(o["iv"]), base64.b64decode(o["ct"]), None).decode()
        open(f"{OUT}/{f[:-5]}.md", "w").write(t)
        if o.get("ts", 0) > last[0]: last = (o["ts"], K)
        print(f[:-5], "·", time.strftime("%d-%m %H:%M", time.localtime(o.get("ts", 0) / 1000)), "·", len(t), "अक्षर")
    if last[1]: open(f"{OUT}/key.txt", "w").write(base64.b64encode(last[1]).decode())


def send(day, path):
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM
    K = base64.b64decode(open(f"{OUT}/key.txt").read())
    body = json.dumps(json.load(open(path)), ensure_ascii=False).encode()
    iv = os.urandom(12); ts = int(time.time() * 1000)
    wt = worktree(); os.makedirs(f"{wt}/claude/out", exist_ok=True)
    json.dump({"iv": base64.b64encode(iv).decode(), "ct": base64.b64encode(AESGCM(K).encrypt(iv, body, None)).decode(), "ts": ts}, open(f"{wt}/claude/out/{day}.json", "w"))
    ip = f"{wt}/claude/out/index.json"; ix = json.load(open(ip)) if os.path.exists(ip) else {"d": {}}
    ix["d"][day] = ts; json.dump(ix, open(ip, "w"))
    git("add", "-A", cwd=wt); git("commit", "-qm", f"Claude का ऑडिट {day}", cwd=wt); git("push", "-q", "origin", "HEAD:claude-data", cwd=wt)
    print("✓ भेजा", day)


if __name__ == "__main__":
    a = sys.argv[1:]; pem = a[a.index("--key") + 1] if "--key" in a else PEM
    if a[0] == "fetch": fetch(a[1])
    elif a[0] == "newkey": newkey(pem)
    elif a[0] == "inbox": inbox(pem)
    elif a[0] == "send": send(a[1], a[2])
