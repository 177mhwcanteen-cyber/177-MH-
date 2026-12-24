"""177 MH — 🖼️ ऑनलाइन गैलरी का पक्का नियम (विक्रम जी, 15-12-2026):
हर सामान की सिर्फ़ 1-2 फोटो — आगे की (ऐप + ऑनलाइन) और पीछे की (सिर्फ़ ऑनलाइन), हर एक ≤40 KB, तम्बाकू नहीं;
ऑर्डर पेज 2 से ज़्यादा कभी न दिखाए; ऐप (बिलिंग) web/order/g कभी न खोले।
उपयोग: python3 tests/gallery.py [www] [shots]"""
import os, re, subprocess, sys

R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
r = subprocess.run([sys.executable, os.path.join(R, "scripts/gallery_apply.py"), R, "--check"], capture_output=True, text=True)
print(r.stdout.strip(), r.stderr.strip())
assert r.returncode == 0, "गैलरी नियम टूटा"
html = open(os.path.join(R, "web/order/index.html"), encoding="utf-8").read()
assert "Math.min(+G[id]||0,2)" in html, "ऑर्डर पेज 2 से ज़्यादा फोटो दिखा सकता है"
for f in os.listdir(os.path.join(R, "web")):
    if f == "se-fghar.js": continue  # 📸 19-12 फोटो-घर: सिर्फ़ मालिक की चुनाव-शीट, खोलने पर ही (बिलिंग कभी नहीं)
    if f.endswith((".js", ".html")) and os.path.isfile(os.path.join(R, "web", f)):
        assert not re.search(r"order/g/", open(os.path.join(R, "web", f), encoding="utf-8", errors="ignore").read()), f"ऐप की फ़ाइल {f} गैलरी फोटो खोलती है"
b = open(os.path.join(R, "scripts/build.mjs"), encoding="utf-8").read()
# ⚖️ 24-12: भारी फोटो सिर्फ़ वेबसाइट पर (build.mjs WEB_ONLY) — सूची, हटाना (OUT) और वेबसाइट पर रखना (DIST) तीनों चाहिए
m = re.search(r"const WEB_ONLY = \[([^\]]*)\]", b)
only = re.findall(r'"([^"]+)"', m.group(1)) if m else []
assert {"g", "rasoi"} <= set(only), f"build: गैलरी/रसोई की फोटो ऐप के कैश/ज़िप में जा सकती हैं {only}"
assert re.search(r"for \(const d of WEB_ONLY\) rm\(path\.join\(OUT, \"order\", d\)\)", b), "build: WEB_ONLY ऐप से हटती नहीं"
assert re.search(r"of WEB_ONLY\)[^\n]*cp\([^\n]*DIST, \"order\", d\)", b), "build: WEB_ONLY की फोटो वेबसाइट पर नहीं पहुँचतीं"
assert re.search(r"zipMB > ZIP_MAX\) throw", b), "build: अपडेट की सीमा का पहरा नहीं"
www = os.path.join(R, "www")
if os.path.exists(os.path.join(www, "order", "index.html")):  # build हो चुका (GitHub पर हमेशा) → असली नतीजा भी देखो
    for d in only:
        assert not os.path.exists(os.path.join(www, "order", d)), f"build: order/{d} ऐप के अंदर मिला"
    print("असली build में भी नहीं:", ", ".join("order/" + d for d in only))
print("✅ गैलरी टेस्ट पास")
