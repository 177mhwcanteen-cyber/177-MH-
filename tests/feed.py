"""🛟 ऑर्डर-पेज का मेन्यू कभी बंद न हो (15-12-2026, विक्रम जी) — order-feed शाखा की स्थिर सूची बनाम Firebase 429.
जाँच: (A) GitHub की सूची ताज़ा → Firebase पढ़ा ही नहीं, सामान दिखे · (B) सूची पुरानी + Firebase 429 → वही सूची + "Prices as of …" पट्टी
· (C) सब बंद (सूची नहीं, 429, rates.json नहीं) → "Menu is refreshing" + दोबारा + WhatsApp, फ़ास्ट फ़ूड टैब ग़ायब नहीं
· (D) फ़ोन में रखी आख़िरी सूची + सब बंद → वही सूची + समय-पट्टी · (E) सब्ज़ी भी GitHub की सूची से · scripts/order_feed.py --test
उपयोग: python3 tests/feed.py <www> <shots>"""
import asyncio, json, os, sys, threading, http.server, functools, time, subprocess
H = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(H)
from playwright.async_api import async_playwright
WWW, SHOTS = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2]); os.makedirs(SHOTS, exist_ok=True)
assert subprocess.run([sys.executable, os.path.join(ROOT, "scripts", "order_feed.py"), "--test"]).returncode == 0
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 8796), functools.partial(http.server.SimpleHTTPRequestHandler, directory=WWW))
srv.RequestHandlerClass.log_message = lambda *a: None
threading.Thread(target=srv.serve_forever, daemon=True).start()
SAMPLE = json.load(open(os.path.join(H, "data", "order-sample.json"), encoding="utf-8"))
SX = {"items": [{"id": "tamatar", "n": "टमाटर", "e": "Tomato", "u": "kg", "s": 30, "c": "sabzi"}, {"id": "palak", "n": "पालक", "e": "Spinach", "u": "kg", "s": 40, "c": "patta"}], "ts": 1}
CFG = "window.SE_CONFIG={firebase:{projectId:'mh177-canteen',apiKey:'k'},wa:'9509553600',apk:{repo:'o/r'},stores:{rasoi:{pid:'marwar-rasoi-24d56',key:'r'},sabji:{pid:'sabji-express-9a8f0',key:'s',base:'http://127.0.0.1:8796/'}}};"
NOW = int(time.time() * 1000)
errs = []

def fsv(v):
    if isinstance(v, bool): return {"booleanValue": v}
    if isinstance(v, int): return {"integerValue": str(v)}
    if isinstance(v, float): return {"doubleValue": v}
    if isinstance(v, str): return {"stringValue": v}
    if isinstance(v, list): return {"arrayValue": {"values": [fsv(x) for x in v]}}
    if isinstance(v, dict): return {"mapValue": {"fields": {k: fsv(x) for k, x in v.items()}}}
    return {"nullValue": None}

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        async def page(feed=None, fs_ok=False, local=True, sxfeed=None, cache=None, seg="mh", wait=".t", clock=False):
            hits = {"fs": 0, "sxfs": 0, "ok": fs_ok}
            ctx = await b.new_context(viewport={"width": 360, "height": 780}, service_workers="block", device_scale_factor=2)
            init = f"localStorage.setItem('mh_seg',{json.dumps(json.dumps(seg))});localStorage.setItem('mh_acc',JSON.stringify({{nm:'Test',ph:'9876543210',ts:1}}));"
            if cache: init += f"localStorage.setItem('mh_rates',{json.dumps(json.dumps(cache))});localStorage.setItem('mh_rat','{cache['at']}');"
            await ctx.add_init_script(init)
            async def fs(route):
                u = route.request.url
                if "/projects/sabji-express-9a8f0/" in u: hits["sxfs"] += 1; return await route.fulfill(status=429, json={"error": {}})
                if "/pub/rates" in u: hits["fs"] += 1
                if "/pub/rates" in u and hits["ok"]: return await route.fulfill(json={"fields": {k: fsv(v) for k, v in SAMPLE.items()}})
                return await route.fulfill(status=429, json={"error": {"code": 429}})
            async def raw(route):
                u = route.request.url
                if u.endswith("/o/r/order-feed/rates.json") and feed: return await route.fulfill(json=feed)
                if u.endswith("/o/r/order-feed/sx.json") and sxfeed: return await route.fulfill(json=sxfeed)
                return await route.fulfill(status=404, body="404")
            await ctx.route("https://firestore.googleapis.com/**", fs)
            await ctx.route("https://raw.githubusercontent.com/**", raw)
            await ctx.route("**/config.js", lambda r: r.fulfill(body=CFG, content_type="application/javascript"))
            if not local: await ctx.route("**/order/rates.json", lambda r: r.fulfill(status=404, body=""))
            pg = await ctx.new_page()
            if clock: await pg.clock.install()
            pg.on("pageerror", lambda e: errs.append(str(e)))
            await pg.goto("http://127.0.0.1:8796/order/"); await pg.wait_for_selector(wait, timeout=15000); await pg.wait_for_timeout(700)
            return ctx, pg, hits

        # A) ताज़ा सूची → Firebase नहीं
        ctx, pg, h = await page(feed={**SAMPLE, "at": NOW - 5 * 60e3})
        assert h["fs"] == 0, f"ताज़ा सूची होते भी Firebase पढ़ा: {h}"
        assert "Prices as of" not in await pg.inner_text("#closed")
        assert await pg.locator("#m .t").count() > 5
        await ctx.close()
        # B) पुरानी सूची + 429 → पुरानी सूची + समय (पतली लाइन) · फिर Firebase खुले → 5 मिनट में पट्टी अपने-आप हटे
        ctx, pg, h = await page(feed={**SAMPLE, "at": NOW - 3 * 3600e3}, clock=True)
        assert h["fs"] >= 1, h
        t = await pg.inner_text("#closed"); assert "Prices as of" in t and "बजे के" in t, t
        assert (await pg.eval_on_selector(".ratl", "e=>e.getBoundingClientRect().height")) <= 22, "भाव-पट्टी पतली लाइन"
        await pg.screenshot(path=f"{SHOTS}/feed-b-purani-suchi.png")
        h["ok"] = True; await pg.clock.fast_forward("05:05"); await pg.wait_for_timeout(800)
        assert "Prices as of" not in await pg.inner_text("#closed"), "Firebase खुलते ही समय-पट्टी हटे"
        await ctx.close()
        # C) सब बंद → Menu is refreshing, फ़ास्ट फ़ूड टैब रहे
        ctx, pg, h = await page(feed=None, local=False, wait=".lerr")
        tx = await pg.inner_text("#m"); assert "Menu is refreshing" in tx and "WhatsApp" in tx, tx
        assert await pg.locator('#stores [data-st="fast"]').count() == 1, "फ़ास्ट फ़ूड टैब ग़ायब"
        assert "wa.me/919509553600" in (await pg.get_attribute(".lerr a.wa", "href") or "")
        await pg.click('#stores [data-st="fast"]'); await pg.wait_for_timeout(300)
        assert "Menu is refreshing" in await pg.inner_text("#m")
        await pg.screenshot(path=f"{SHOTS}/feed-c-sab-band.png"); await ctx.close()
        # D) फ़ोन में रखी आख़िरी सूची + सब बंद
        ctx, pg, h = await page(feed=None, local=False, cache={**SAMPLE, "at": NOW - 2 * 3600e3})
        assert await pg.locator("#m .t").count() > 5 and "Prices as of" in await pg.inner_text("#closed")
        await ctx.close()
        # E) सब्ज़ी GitHub की सूची से (सब्ज़ी का Firebase न छुए)
        ctx, pg, h = await page(feed={**SAMPLE, "at": NOW}, sxfeed={**SX, "at": NOW}, seg="sabji")
        assert h["sxfs"] == 0 and "Tomato".upper() in (await pg.inner_text("#m")).upper(), h
        await ctx.close()
        # F) 15-12 काम 8: सब्ज़ी — भाव का समय, ▲▼ कल से, चिप पर भाव, पत्ते 100g, कार्ट में "Tomorrow 7-9 AM"
        ctx, pg, h = await page(feed={**SAMPLE, "at": NOW}, sxfeed={**SX, "ts": NOW - 3600e3, "at": NOW, "y": {"tamatar": 25, "palak": 50}}, seg="sabji")
        m = await pg.inner_text("#m")
        assert "Rates updated" in m and "बजे के भाव" not in m and "भाव" in m and "▲▼ vs yesterday" in m, m[:300]
        assert "▲₹5" in m and "▼₹10/kg" in m, "कल से भाव बदला ▲▼"
        assert "/100g" in m and "₹4 per kg" not in m and "₹40 per kg" in m, "पत्ते 100g के भाव से"
        t = pg.locator('#m .t:has([data-wi="sx-palak"])').first
        assert "100g" in await t.inner_text() and "₹4" in await t.inner_text()
        await pg.screenshot(path=f"{SHOTS}/feed-f-sabji.png")
        await pg.click('#m [data-w="0.1"][data-wi="sx-palak"]'); await pg.wait_for_timeout(200)
        assert (await pg.evaluate("JSON.parse(localStorage.mh_cart)"))["sx-palak"] == 0.1
        await pg.click('#m [data-w="0.25"][data-wi="sx-tamatar"]'); await pg.wait_for_timeout(200)
        await pg.click("#cbar"); await pg.wait_for_timeout(500)
        w = await pg.eval_on_selector_all("[data-when]", "a=>a.map(x=>x.dataset.when)")
        assert "Tomorrow 7-9 AM" in w, w
        # 15-12 काम 10: वज़न वाले भाव "≈ ₹8" (₹7.5 नहीं) · नोट के झटपट बटन
        ct = await pg.inner_text("#ov")
        assert "≈ ₹8" in ct and "₹7.5" not in ct, "₹7.5 → ≈ ₹8"
        await pg.click('[data-ntc="🔔 Ring the bell"]'); await pg.click('[data-ntc="📞 Call on arrival"]'); await pg.click('[data-ntc="🔔 Ring the bell"]')
        assert await pg.input_value("#nt") == "Ring the bell · Call on arrival", await pg.input_value("#nt")
        await pg.screenshot(path=f"{SHOTS}/feed-f-cart.png"); await ctx.close()
        # G) 15-12 काम 9: Half/Full एक कार्ड, ⏱ 15 min, मेला वाले फ़ास्ट फ़ूड में (दोहरे छिपे), तीखापन नोट में
        MELA = [{"id": "m-msl-dosa", "n": "MASALA DOSA", "s": 100, "c": "mela", "u": "pc", "k": 1}, {"id": "m-chk-kadhai", "n": "CHICKEN KADHAI", "s": 220, "c": "mela", "u": "pc", "k": 1},
                {"id": "ff-chowmein-x", "n": "TEST NOODLES", "s": 60, "c": "fast", "sb": "chinese", "u": "pl", "k": 1}, {"id": "ff-chowmein-x-h", "n": "TEST NOODLES HALF", "s": 35, "c": "fast", "sb": "chinese", "u": "pl", "k": 1}]  # 16-12: असली मोमो/चाउमीन हाफ हटे — Full/Half का ढाँचा नकली जोड़े से जाँचते हैं
        ctx, pg, h = await page(feed={**SAMPLE, "items": SAMPLE["items"] + MELA, "at": NOW}, seg="fast")
        m = await pg.inner_text("#m")
        assert "⏱ 15 min" in m and "Chowmein Half" not in m and "Momos Half" not in m, "Half अलग कार्ड नहीं"
        assert await pg.locator('#m [data-p="m-msl-dosa"]').count() == 0, "मेला का दोहरा मसाला डोसा नहीं"
        assert await pg.locator('#m [data-p="m-chk-kadhai"]').count() >= 1, "मेला की कढ़ाई फ़ास्ट फ़ूड में"
        await pg.click('#cats [data-c="fchin"]'); await pg.wait_for_timeout(400)
        hb = pg.locator('#m [data-hf="ff-chowmein-x"][data-hv="h"]').first
        assert await hb.count() and "₹35" in await hb.inner_text()
        await hb.click(); await pg.wait_for_timeout(200)
        await pg.locator('#m .t:has([data-hf="ff-chowmein-x"]) .add').first.click(); await pg.wait_for_timeout(200)
        cq = await pg.evaluate("JSON.parse(localStorage.mh_cart)")
        assert cq.get("ff-chowmein-x-h") == 1 and not cq.get("ff-chowmein-x"), cq
        assert await pg.locator('#m [data-hf="ff-momos"]').count() == 0 and await pg.locator('#m [data-p="ff-momos-h"]').count() == 0, "16-12: मोमो की हाफ प्लेट हटी"
        assert await pg.locator('#m [data-hf="ff-chowmein"]').count() == 0 and await pg.locator('#m [data-p="ff-chowmein-h"]').count() == 0, "16-12 रात: चाउमीन की हाफ प्लेट हटी"
        await pg.screenshot(path=f"{SHOTS}/feed-g-fast.png")
        await pg.click("#cbar"); await pg.wait_for_timeout(500)
        await pg.click('[data-spc="ff-chowmein-x-h"][data-sv="x"]'); await pg.wait_for_timeout(100)
        assert (await pg.evaluate("JSON.parse(localStorage.mh_spice||'{}')")).get("ff-chowmein-x-h") == "x"
        assert await pg.locator('[data-spc="ff-chowmein-x-h"][data-sv="x"].on').count() == 1
        await pg.screenshot(path=f"{SHOTS}/feed-g-cart.png"); await ctx.close()
        ctx, pg, h = await page(feed={**SAMPLE, "items": SAMPLE["items"] + MELA, "at": NOW}, seg="mh")
        assert await pg.locator('#m [data-p="m-chk-kadhai"]').count() == 0 and "Chicken Kadhai" not in await pg.inner_text("#m"), "ग्रोसरी में मेला वाले नहीं"
        await ctx.close()
        await b.close()
    bad = [e for e in errs if "429" not in e]
    assert not bad, bad
    print("✅ मेन्यू कभी बंद न हो — पूरी जाँच पास")

asyncio.run(main())
