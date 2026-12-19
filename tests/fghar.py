"""177 MH — 📸 फोटो-घर (SFG, 19-12-2026) + ऑर्डर-पेज पर मालिक का चुना फोटो-क्रम (fg.json) की जाँच (डेमो)।
- ☰ में सिर्फ़ मालिक को; रैक के क्रम में (रैक 1 → 2 → …); तम्बाकू कभी नहीं; हर कार्ड पर MRP · बिक्री · रैक · स्टॉक
- थंबनेल चुनकर ⭐ मुख्य / ➡ नीचे / 🙈 छिपाओ → pub/fotoGhar में; कुछ नहीं मिटता; ✅ ठीक = तय गिनती
- ऑर्डर-पेज: order-feed/fg.json का क्रम टाइल की मुख्य फोटो + गैलरी में; छिपी कभी नहीं
उपयोग: python3 tests/fghar.py <www फ़ोल्डर> <स्क्रीनशॉट फ़ोल्डर>"""
import asyncio, json, os, sys, threading, http.server, functools
from playwright.async_api import async_playwright

WWW, SHOTS = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2])
os.makedirs(SHOTS, exist_ok=True)
H = os.path.dirname(os.path.abspath(__file__))
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 8791), functools.partial(http.server.SimpleHTTPRequestHandler, directory=WWW))
srv.RequestHandlerClass.log_message = lambda *a: None
threading.Thread(target=srv.serve_forever, daemon=True).start()
MOCK = open(os.path.join(H, "mock-firebase.js"), encoding="utf8").read() + "\n" + open(os.path.join(H, "..", "node_modules/jsbarcode/dist/JsBarcode.all.min.js"), encoding="utf8").read()
errs = []
G = os.path.join(WWW, "order", "g")
if not os.path.exists(os.path.join(G, "index.json")):  # order/g सिर्फ़ dist (Pages) में — टेस्ट की नकल में ले आओ
    import shutil; shutil.copytree(os.path.join(H, "..", "web", "order", "g"), G)
GI = json.load(open(os.path.join(G, "index.json"), encoding="utf8"))


async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch()
        ctx = await br.new_context(viewport={"width": 360, "height": 800}, service_workers="block", permissions=["clipboard-read", "clipboard-write"])
        pg = await ctx.new_page()
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.on("console", lambda m: m.type == "error" and "Failed to load resource" not in m.text and errs.append(m.text))
        await pg.add_init_script("window.__MOCK__={};window.__USERS__={};if(window===window.top)localStorage.clear();")
        await pg.route("**/lib/vendor.js", lambda r: r.fulfill(body=MOCK, content_type="application/javascript"))
        await pg.route("**/config.js", lambda r: r.fulfill(body="window.SE_CONFIG={};", content_type="application/javascript"))
        await pg.route("https://raw.githubusercontent.com/**", lambda r: r.fulfill(status=404, body=""))
        await pg.goto("http://127.0.0.1:8791/index.html"); await pg.wait_for_timeout(1500)
        assert await pg.evaluate("typeof SFG==='object'&&typeof SFG.open==='function'"), "SFG नहीं"
        assert await pg.evaluate("SMN.ACTS.some(a=>a.k==='sfg'&&a.o===1)"), "☰ में मालिक वाला बटन नहीं"
        # एक सामान को ऐसी id दो जिसकी ऑनलाइन फोटो (g1) है, और रैक लगाओ
        gid = next(k for k, v in GI.items() if v >= 1)
        await pg.evaluate("""(gid)=>{S.isOwner=true;const L=S.items.filter(i=>!i.virtual&&!(typeof isTob==='function'&&isTob(i)));
          L[0].rack='3-2';L[1].rack='1-4';L[2].rack='12-1';L[1].id=gid;L[1].mrp=40;L[1].sale=38;S.pstock[gid]={qty:7}}""", gid)
        await pg.evaluate("SBB.jpPop()"); await pg.click("[data-sbbjo='fg']")  # 19-12: 🔍 जाँच पॉपअप से
        await pg.wait_for_selector(".sfg-sh .sfg-c")
        racks = await pg.evaluate("[...document.querySelectorAll('.sfg-rk')].map(h=>h.textContent)")
        nums = [int(''.join(c for c in r if c.isdigit()) or 9999) for r in racks if 'बिना' not in r]
        assert nums == sorted(nums) and nums[:3] == [1, 3, 12], f"रैक-क्रम गलत {racks[:5]}"
        assert await pg.evaluate("SFG.items().every(i=>!(typeof isTob==='function'&&isTob(i)))"), "तम्बाकू सूची में"
        card = f"#sfg-{gid}"
        info = await pg.inner_text(card + " .sfg-info")
        assert "1-4" in info and "40" in info and "38" in info and "7" in info, f"MRP/बिक्री/रैक/स्टॉक नहीं: {info}"
        keys = await pg.evaluate("(g)=>SFG.order(S.items.find(i=>i.id===g))", gid)
        assert "g1" in keys, f"ऑनलाइन फोटो की चाबी नहीं {keys}"
        await pg.screenshot(path=os.path.join(SHOTS, "fghar-360.png"))
        # आख़िरी थंबनेल चुनो → ⭐ मुख्य
        last = keys[-1]
        await pg.click(f"{card} [data-sfgsel='{last}']"); await pg.click(f"{card} [data-sfga='main']")
        assert (await pg.evaluate("(g)=>SFG.order(S.items.find(i=>i.id===g))", gid))[0] == last, "⭐ मुख्य नहीं बना"
        # 🙈 छिपाओ → फिर भी क्रम में बचा (मिटा नहीं)
        await pg.click(f"{card} [data-sfgsel='{last}']"); await pg.click(f"{card} [data-sfga='hide']")
        o2 = await pg.evaluate("(g)=>SFG.order(S.items.find(i=>i.id===g))", gid)
        assert last in o2 and len(o2) == len(keys), "छिपाने पर फोटो मिट गई"
        await pg.click(f"{card} [data-sfga='ok']")
        await pg.wait_for_timeout(1600)
        saved = await pg.evaluate("(window.__MOCK__||{})['pub/fotoGhar']||null")
        if saved is not None:
            j = json.loads(saved.get("j", "{}"))
            assert j[gid]["t"] == 1 and last in j[gid]["h"], f"pub/fotoGhar ग़लत {j.get(gid)}"
        assert "1</b> तय" in await pg.inner_html(".sfg-sh .sh-head .note"), "तय गिनती नहीं बढ़ी"
        # छाँट: सिर्फ़ बाकी में वह नहीं
        await pg.click("[data-sfgf='baki']")
        assert not await pg.query_selector(card), "तय सामान 'सिर्फ़ बाकी' में"
        await pg.evaluate("document.documentElement.classList.add('dark');document.body.classList.add('dark')")
        await pg.click("[data-sfgf='all']"); await pg.wait_for_timeout(700); await pg.screenshot(path=os.path.join(SHOTS, "fghar-360-dark.png"))
        # बटन छूने लायक (≥44px)
        small = await pg.evaluate("[...document.querySelectorAll('.sfg-sh .sfg-btn')].filter(b=>b.getBoundingClientRect().height<44).length")
        assert small == 0, f"{small} छोटे बटन"
        # साथी को नहीं खुलता
        await pg.evaluate("S.isOwner=false;S.demo=false;closeSheet()"); await pg.evaluate("SFG.open()")
        assert not await pg.query_selector(".sfg-sh .sfg-c"), "साथी को फोटो-घर खुल गया"
        # 🛵 ऑर्डर-पेज: fg.json का क्रम
        o = await ctx.new_page(); o.on("pageerror", lambda e: errs.append("order: " + str(e)))
        fg = {"j": {gid: {"o": ["g1", "a"], "h": ["a"]}}, "at": 1}
        await o.route("**/config.js", lambda r: r.fulfill(body="window.SE_CONFIG={apk:{repo:'x/y'}};", content_type="application/javascript"))
        await o.route("https://raw.githubusercontent.com/x/y/order-feed/fg.json", lambda r: r.fulfill(body=json.dumps(fg), content_type="application/json", headers={"access-control-allow-origin": "*"}))
        await o.route("https://raw.githubusercontent.com/**", lambda r: r.fallback() if r.request.url.endswith("fg.json") else r.fulfill(status=404, body=""))
        await o.goto("http://127.0.0.1:8791/order/index.html"); await o.wait_for_timeout(2500)
        u = await o.evaluate("(g)=>{const i={id:g,p:'p/'+g+'.jpg'};return [MHFG.photo(i), MHFG.list(i)]}", gid)
        assert u[0].endswith(f"g/{gid}_1.jpg") and u[1] == ["g1"], f"ऑर्डर-पेज ने क्रम नहीं माना {u}"
        await br.close()
    bad = [e for e in errs if "favicon" not in e]
    assert not bad, "JS गलती: " + " | ".join(bad[:5])
    print("✅ पूरा टेस्ट पास — फोटो-घर (रैक-वार, ⭐/🙈/✅, सिर्फ़ मालिक) + ऑर्डर-पेज क्रम")


asyncio.run(main())
