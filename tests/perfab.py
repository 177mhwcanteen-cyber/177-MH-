"""⚡ प्रीमियम रूप: गति की आमने-सामने जाँच (15-12-2026). एक ही मशीन पर perf.py बारी-बारी पुराना रूप / नया रूप (2-2 बार)।
उपयोग: python3 tests/perfab.py <www की नकल> <shots>   (कुछ नहीं बदलता; www की दो नकलें /tmp में)"""
import os, sys, shutil, subprocess, re, json
H = os.path.dirname(os.path.abspath(__file__)); WWW = os.path.abspath(sys.argv[1]); SH = os.path.abspath(sys.argv[2])
def mk(name, prem):
    d = f"/tmp/perfab-{name}"; shutil.rmtree(d, ignore_errors=True); shutil.copytree(WWW, d); n = 0
    for root, _, fs in os.walk(d):
        for f in fs:
            if not f.endswith(".js") and not f.endswith(".html"): continue
            p = os.path.join(root, f); s = open(p, encoding="utf8", errors="ignore").read()
            if 'getItem("se_prem")!=="0"' in s:
                s = s.replace('localStorage.getItem("se_prem")!=="0"', "true" if prem else "false"); open(p, "w", encoding="utf8").write(s); n += 1
    print(name, "बदली फ़ाइलें", n); assert n >= 1
    return d
A, B = mk("old", False), mk("new", True)
res = {"old": [], "new": []}
for nm, d in (("old", A), ("new", B), ("old", A), ("new", B)):
    r = subprocess.run([sys.executable, os.path.join(H, "perf.py"), d, os.path.join(SH, nm)], capture_output=True, text=True, env=dict(os.environ, PERF_STRICT="0"))
    m = re.search(r"नतीजा: (\{.*?\})", r.stdout); print(nm, m.group(1) if m else r.stdout[-800:] + r.stderr[-800:])
    for l in r.stdout.splitlines():
        if l.startswith(("स्कैन", "टाइप", "चेकआउट")): print("   ", l)
    if m: res[nm].append(json.loads(m.group(1)))
def avg(L, k): return round(sum(x[k] for x in L) / len(L)) if L else None
print("औसत", {k: (avg(res["old"], k), avg(res["new"], k)) for k in ("scan", "type", "checkout", "save", "tab")})
ok = all(res[k] for k in res) and all(avg(res["new"], k) <= avg(res["old"], k) * 1.25 + 40 for k in ("scan", "type", "checkout"))
print("✅ पूरा टेस्ट पास" if ok else "❌ नया रूप धीमा"); sys.exit(0 if ok else 1)
