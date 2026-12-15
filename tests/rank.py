"""🔥 ग्राहक-पेज (/order/) — बिक्री-क्रम + नाम-पहचान + खोज (14-12-2026, विक्रम जी: "जो सबसे ज़्यादा बिकता है वही सबसे ऊपर")
जाँच: (1) web/order/rank.json में सिर्फ़ क्रम — ₹/गिनती/तम्बाकू नहीं · (2) श्रेणी खोलते ही सबसे ज़्यादा बिकने वाला ऊपर, ख़त्म नीचे, 📌/⬇ मालिक का
· (3) खोज "तेल" / "aata" → नाम का मेल, उन्हीं में सबसे ज़्यादा बिकने वाला पहले · (4) टैब-वार नाम (177 Wet Canteen / Sabji Express / Marwar Rasoi)
· (5) 🔥 Bestseller / 🆕 New बिल्ले, बैनर, ↕ छाँटना · (6) r न हो तो rank.json से क्रम · (7) सार्वजनिक pub/rates (SON.list) में गिनती नहीं, सिर्फ़ r।
उपयोग: python3 tests/rank.py <www> <shots>   ·   python3 tests/rank.py --file web/order/rank.json  (सिर्फ़ फ़ाइल-पहरा, बिना ब्राउज़र)"""
import asyncio, json, os, re, sys, threading, http.server, functools
H = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(H)
sys.path.insert(0, os.path.join(ROOT, "scripts"))
import order_rank as OR

def file_check(path):
    doc = json.load(open(path, encoding="utf-8")); tob = OR.tob_ids(ROOT)
    OR.check(doc, tob)
    raw = open(path, encoding="utf-8").read()
    assert not re.search(r'"(t|q|a|n|cnt|amt|sale|cost|profit)"\s*:', raw), "rank.json में गिनती/रकम जैसा खाना"
    rp = os.path.join(os.path.dirname(path), "rates.json")
    if os.path.exists(rp):  # 🛟 स्थिर भाव-सूची: तम्बाकू नहीं, बिक्री-गिनती (t) नहीं
        R = json.load(open(rp, encoding="utf-8")); ids = [str(i.get("id")) for i in R.get("items", [])]
        assert ids and not [x for x in ids if x in tob], "rates.json में तम्बाकू"
        assert not any("t" in i for i in R["items"]) and "rk" not in R.get("cfg", {}), "rates.json में गिनती/rk"
        assert not [i for i in R["items"] if OR.TOB.search(str(i.get("n", "")) + " " + str(i.get("hi", "")))], "rates.json में तम्बाकू-नाम"
    print(f"✅ rank.json ठीक — {len(doc['r'])} सामान, सिर्फ़ क्रम"); return doc

if len(sys.argv) == 3 and sys.argv[1] == "--file":
    file_check(sys.argv[2]); sys.exit(0)

from playwright.async_api import async_playwright
WWW, SHOTS = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2]); os.makedirs(SHOTS, exist_ok=True)
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 8797), functools.partial(http.server.SimpleHTTPRequestHandler, directory=WWW))
srv.RequestHandlerClass.log_message = lambda *a: None
threading.Thread(target=srv.serve_forever, daemon=True).start()
SAMPLE = json.load(open(os.path.join(H, "data", "order-sample.json"), encoding="utf-8"))
SRC_P = os.path.join(ROOT, "web", "p")

def fsv(v):
    if isinstance(v, bool): return {"booleanValue": v}
    if isinstance(v, int): return {"integerValue": str(v)}
    if isinstance(v, float): return {"doubleValue": v}
    if isinstance(v, str): return {"stringValue": v}
    if isinstance(v, list): return {"arrayValue": {"values": [fsv(x) for x in v]}}
    if isinstance(v, dict): return {"mapValue": {"fields": {k: fsv(x) for k, x in v.items()}}}
    return {"nullValue": None}

def nz(t):  # पेज के nz() जैसा
    t = str(t or "").lower().replace("़", "").replace("ee", "i").replace("oo", "u").replace("ph", "f").replace("w", "v").replace("z", "j")
    t = re.sub(r"([kgcjtdpbs])h", r"\1", t); t = re.sub(r"([a-z])\1+", r"\1", t)
    return re.sub(r"[^a-z0-9ऀ-ॿ]+", "", t)

def words(i):
    return [nz(w) for w in re.split(r"[\s,()/+\-.&]+", f"{i['n']} {i.get('hi','')} {i.get('e','')} {i.get('sz','')}") if nz(w)]

def expect_first(alts):
    A = [nz(a) for a in alts]
    C = [i for i in SAMPLE["items"] if i.get("k") != 0 and any(w.startswith(a) for w in words(i) for a in A)]
    C.sort(key=lambda i: (-1e6 + i.get("r", 0) if i.get("pn") == 1 else 1e8 if i.get("pn") == -1 else i.get("r") or (12.5 if i.get("nw") else 1e7)))
    return C[0]["n"] if C else None

SX = {"items": [{"id": "tamatar", "n": "टमाटर", "e": "Tomato", "u": "kg", "s": 30, "c": "sabzi"}, {"id": "palak", "n": "पालक", "e": "Spinach", "u": "kg", "s": 40, "c": "patta"}], "cfg": {}}
CFG = "window.SE_CONFIG={firebase:{projectId:'mh177-canteen',apiKey:'k'},wa:'9509553600',stores:{rasoi:{pid:'marwar-rasoi-24d56',key:'r'},sabji:{pid:'sabji-express-9a8f0',key:'s',base:'http://127.0.0.1:8797/'}}};"
errs = []

async def main():
    file_check(os.path.join(WWW, "order", "rank.json"))
    async with async_playwright() as p:
        b = await p.chromium.launch()
        async def page(data, rankj=None, seg="mh"):
            ctx = await b.new_context(viewport={"width": 390, "height": 844}, service_workers="block", device_scale_factor=2)
            await ctx.add_init_script(f"localStorage.setItem('mh_seg',{json.dumps(json.dumps(seg))});localStorage.setItem('mh_acc',JSON.stringify({{nm:'Test',ph:'9876543210',ts:1}}));localStorage.setItem('mh_veg','\"nonveg\"')")
            async def fs(route):
                u = route.request.url
                if "/projects/sabji-express-9a8f0/" in u and "/pub/rates" in u: return await route.fulfill(json={"fields": {k: fsv(v) for k, v in SX.items()}})
                if "/pub/rates" in u: return await route.fulfill(json={"fields": {k: fsv(v) for k, v in data.items()}})
                return await route.fulfill(status=404, json={"error": {}})
            await ctx.route("https://firestore.googleapis.com/**", fs)
            await ctx.route("**/config.js", lambda r: r.fulfill(body=CFG, content_type="application/javascript"))
            async def ph(route):
                f = os.path.join(SRC_P, route.request.url.split("/p/")[-1].split("?")[0])
                if os.path.exists(f): return await route.fulfill(path=f, content_type="image/jpeg")
                return await route.fulfill(status=404, body="")
            await ctx.route("https://177mhwcanteen-cyber.github.io/177-MH-/p/**", ph)
            if rankj is not None: await ctx.route("**/order/rank.json", lambda r: r.fulfill(json=rankj))
            pg = await ctx.new_page()
            pg.on("pageerror", lambda e: errs.append(str(e)))
            pg.on("console", lambda m: errs.append(m.text) if m.type == "error" and "404" not in m.text and "Failed to load" not in m.text else None)
            await pg.goto("http://127.0.0.1:8797/order/"); await pg.wait_for_selector(".t", timeout=15000); await pg.wait_for_timeout(500)
            return ctx, pg
        names = lambda pg: pg.eval_on_selector_all("#m .g .t .nm", "e=>e.map(x=>x.textContent.trim().toUpperCase())")  # 15-12: Title Case में दिखते हैं

        # 1) होम: नाम-पहचान, बैनर, बेस्टसेलर पट्टी
        ctx, pg = await page(SAMPLE)
        top = await pg.inner_text(".top"); assert "177 Wet Canteen" in top and "Marwar Rasoi" not in top, top
        assert await pg.evaluate("document.body.dataset.seg") == "mh"
        assert await pg.locator("#bnr .bns").count() >= 1, "बैनर नहीं"
        assert await pg.locator("#s-best").count() == 1, "🔥 Bestsellers पट्टी नहीं"
        best = await pg.eval_on_selector_all("#s-best + .hs .t .nm", "e=>e.map(x=>x.textContent.trim().toUpperCase())")
        mh_in = sorted([i for i in SAMPLE["items"] if i.get("c") not in ("fast",) and i.get("k") != 0 and (i.get("r") or i.get("pn") == 1) and i.get("pn") != -1],
                       key=lambda i: (-1e6 + i.get("r", 0)) if i.get("pn") == 1 else i["r"])
        assert best[0] == mh_in[0]["n"], (best[:3], mh_in[0]["n"])
        assert await pg.locator(".bst").count() > 0 and "Bestseller" in await pg.inner_text("#m")
        await pg.screenshot(path=f"{SHOTS}/r1-home.png")
        # 2) श्रेणी "Oil & Ghee": सबसे ज़्यादा बिकने वाला ऊपर, ख़त्म नीचे
        await pg.click('#cats [data-c="oil"]'); await pg.wait_for_timeout(300)
        got = await names(pg); oil = [i for i in SAMPLE["items"] if i.get("sb") == "oil"]
        exp = [i["n"] for i in sorted([i for i in oil if i.get("k") != 0], key=lambda i: i.get("r") or 1e7)]
        assert got[:len(exp)] == exp, (got, exp)
        outs = [i["n"] for i in oil if i.get("k") == 0]; assert set(got[len(exp):]) == set(outs), (got, outs)
        assert await pg.locator(".srt [data-srt]").count() == 4
        await pg.screenshot(path=f"{SHOTS}/r2-grocery-oil.png")
        await pg.click('.srt [data-srt="lo"]'); await pg.wait_for_timeout(200)
        pr = await pg.eval_on_selector_all("#m .g .t:not(.out) .pp b", "e=>e.map(x=>+x.textContent.replace(/[^0-9.]/g,''))"); assert pr == sorted(pr), pr
        await pg.click('.srt [data-srt="pop"]')
        # 2b) 📌/⬇ मालिक का: dairy में pn=1 सबसे ऊपर, pn=-1 सबसे नीचे (स्टॉक वालों में)
        await pg.click('#cats [data-c="dairy"]'); await pg.wait_for_timeout(300)
        got = await names(pg); up = [i["n"] for i in SAMPLE["items"] if i.get("pn") == 1]; dn = [i["n"] for i in SAMPLE["items"] if i.get("pn") == -1]
        instock = [n for n in got if any(i["n"] == n and i.get("k") != 0 for i in SAMPLE["items"])]
        assert got[0] == up[0] and instock[-1] == dn[0], (got, up, dn)
        # 3) खोज: "तेल" और "aata"
        await pg.click('#cats [data-c="all"]')
        for q, alts in (("तेल", ["oil", "tel", "तेल"]), ("aata", ["atta", "flour", "आटा", "aata"])):
            await pg.fill("#q", q); await pg.wait_for_timeout(600)
            got = await names(pg); e1 = expect_first(alts)
            assert got and e1 and got[0] == e1, (q, got[:4], e1)
            if q == "तेल": await pg.screenshot(path=f"{SHOTS}/r3-search-tel.png")
        await pg.fill("#q", ""); await pg.wait_for_timeout(300)
        # 4) फ़ास्ट फ़ूड: नाम 177 Wet Canteen, 🟢 वेज, सबसे ज़्यादा मँगाया ऊपर
        await pg.click('#stores [data-st="fast"]'); await pg.wait_for_timeout(400)
        assert "177 Wet Canteen" in await pg.inner_text(".top") and await pg.locator(".vd.v").count() > 0
        assert "Most ordered" in await pg.inner_text("#m")
        await pg.screenshot(path=f"{SHOTS}/r4-fastfood.png")
        # 5) सब्ज़ी / रसोई: अपना नाम
        await pg.click('#stores [data-st="sabji"]'); await pg.wait_for_timeout(400)
        assert "Sabji Express" in await pg.inner_text(".top") and await pg.evaluate("document.body.dataset.seg") == "sabji"
        await pg.click('#stores [data-st="rasoi"]'); await pg.wait_for_timeout(400)
        assert "Marwar Rasoi" in await pg.inner_text("#ttl")
        await pg.click('#stores [data-st="mh"]'); await pg.wait_for_timeout(300)
        # 6) कार्ट
        adds = pg.locator("#m .t .add"); await adds.nth(0).click(); await adds.nth(1).click(); await pg.wait_for_timeout(200)
        assert await pg.is_visible("#cbar"); await pg.click("#cbar"); await pg.wait_for_timeout(500)
        assert "Your bill" in await pg.inner_text("#ov"); await pg.screenshot(path=f"{SHOTS}/r5-cart.png")
        await ctx.close()
        # 6b) 📐 चारों टैब, 360 और 412 — पेज आड़ा न खिसके
        for W in (360, 412):
            for seg in ("mh", "fast", "sabji", "rasoi"):
                ctx, pg = await page(SAMPLE, seg=seg); await pg.set_viewport_size({"width": W, "height": 800}); await pg.wait_for_timeout(500)
                sw = await pg.evaluate("document.documentElement.scrollWidth"); assert sw <= W + 1, (seg, W, sw)
                await ctx.close()
        # 7) r न हो → rank.json से क्रम
        noR = {**SAMPLE, "items": [{k: v for k, v in i.items() if k not in ("r", "pn", "nw")} for i in SAMPLE["items"]]}
        oil2 = [i for i in noR["items"] if i.get("sb") == "oil" and i.get("k") != 0]
        rj = {"v": 1, "d": "2026-12-14", "r": {i["id"]: k + 1 for k, i in enumerate(reversed(oil2))}}
        ctx, pg = await page(noR, rj); await pg.click('#cats [data-c="oil"]'); await pg.wait_for_timeout(300)
        got = await names(pg); assert got[:len(oil2)] == [i["n"] for i in reversed(oil2)], (got, rj)
        await ctx.close(); await b.close()
    # 8) ऐप का SON.list: सार्वजनिक में r (क्रम) — बिलों की गिनती नहीं
    js = open(os.path.join(ROOT, "web", "se-online.js"), encoding="utf-8").read()
    assert "o.t=Math.round(top[i.id])" not in js and "o.r=rk" in js and "const {rk:_rk,pin:_pin,...c}=SON.cfg()" in js
    assert not errs, errs
    if os.path.isdir("out"):  # GitHub की डिज़ाइन-जाँच: स्क्रीनशॉट design-jaanch शाखा में (विक्रम जी को भेजने के लिए)
        import shutil; os.makedirs("out/rank", exist_ok=True)
        for f in os.listdir(SHOTS):
            if f.startswith("r") and f.endswith(".png"): shutil.copy(os.path.join(SHOTS, f), "out/rank/" + f)
    print("✅ बिक्री-क्रम, खोज, नाम-पहचान, बैनर, छाँटना — पूरा पास")

asyncio.run(main())
