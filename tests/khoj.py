"""🔎 ग्राहक-पेज की खोज (15-12-2026, विक्रम जी + Perplexity की 54 शब्दों की जाँच) — असली भाव-सूची (web/order/rates.json) और रसोई-मेन्यू पर।
जाँच: ग़लत वर्तनी (paner, chiken, biriyani), Hinglish (bhindi → सब्ज़ी), सही क्रम (milk → पहले दूध, maggi → नूडल्स), दुकान-वार गिनती,
0 पर "WhatsApp पर माँगें", हिंट में "Parle" नहीं और हर 3 सेकंड घूमे, बॉक्स दबाते ही Recent + Popular, वेज मोड में नॉन-वेज छिपा।
उपयोग: python3 tests/khoj.py <www> <shots>"""
import asyncio, json, os, sys, threading, http.server, functools
H = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(H)
from playwright.async_api import async_playwright
WWW, SHOTS = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2]); os.makedirs(SHOTS, exist_ok=True)
if os.environ.get("GITHUB_ACTIONS") and os.path.isdir("out"): SHOTS = os.path.abspath(os.path.join("out", "khoj"))  # GitHub पर स्क्रीनशॉट नतीजे में
os.makedirs(SHOTS, exist_ok=True)
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 8795), functools.partial(http.server.SimpleHTTPRequestHandler, directory=WWW))
srv.RequestHandlerClass.log_message = lambda *a: None
threading.Thread(target=srv.serve_forever, daemon=True).start()
_RP = os.path.join(ROOT, "web", "order", "rates.json")
if not os.path.exists(_RP): print("⏭ छोड़ा — यह जाँच 177 की भाव-सूची (rates.json) पर है; भैरव रिपो में वह फ़ाइल नहीं रहती (17-12)"); os._exit(0)
RATES = json.load(open(_RP, encoding="utf-8"))
SX = {"items": [{"id": "tamatar", "n": "टमाटर", "e": "Tomato", "u": "kg", "s": 30, "c": "sabzi"}, {"id": "bhindi", "n": "भिंडी", "e": "Lady Finger (Okra)", "u": "kg", "s": 60, "c": "sabzi"}], "ts": 1}
CFG = "window.SE_CONFIG={firebase:{projectId:'mh177-canteen',apiKey:'k'},wa:'9509553600',stores:{rasoi:{pid:'marwar-rasoi-24d56',key:'r'},sabji:{pid:'sabji-express-9a8f0',key:'s',base:'http://127.0.0.1:8795/'}}};"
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
        ctx = await b.new_context(viewport={"width": 360, "height": 780}, service_workers="block", device_scale_factor=2)
        await ctx.add_init_script("if(!sessionStorage.getItem('k')){sessionStorage.setItem('k','1');localStorage.clear();localStorage.setItem('mh_seg','\"mh\"')}")
        async def fs(route):
            u = route.request.url
            if "/projects/sabji-express-9a8f0/" in u and "/pub/rates" in u: return await route.fulfill(json={"fields": {k: fsv(v) for k, v in SX.items()}})
            if "/projects/mh177-canteen/" in u and "/pub/rates" in u: return await route.fulfill(json={"fields": {k: fsv(v) for k, v in RATES.items() if k in ("items", "cfg", "phone", "ts")}})
            return await route.fulfill(status=404, json={"error": {}})
        await ctx.route("https://firestore.googleapis.com/**", fs)
        await ctx.route("**/config.js", lambda r: r.fulfill(body=CFG, content_type="application/javascript"))
        await ctx.route("https://177mhwcanteen-cyber.github.io/**", lambda r: r.fulfill(status=404, body=""))
        pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.goto("http://127.0.0.1:8795/order/"); await pg.wait_for_selector("#m .t", timeout=15000); await pg.wait_for_timeout(600)
        nm = lambda: pg.eval_on_selector_all("#m .g .t .nm", "e=>e.map(x=>x.textContent.trim().toUpperCase())")
        ph0 = await pg.get_attribute("#q", "placeholder"); assert "PARLE" not in ph0.upper(), ph0
        await pg.wait_for_timeout(3300); ph1 = await pg.get_attribute("#q", "placeholder"); assert ph1 != ph0 and "Search" in ph1, (ph0, ph1)
        async def q(t, w=500):
            await pg.fill("#q", t); await pg.wait_for_timeout(w)
        for t, want in (("paner", "PANEER"), ("biriyani", "BIRYANI"), ("chiken", "CHICKEN"), ("maggi", "NOODLE")):
            await q(t); g = await nm(); assert g and want in g[0], (t, g[:4])
        await q("milk"); g = await nm(); assert g and "CAKE" not in g[0] and ("MILK" in g[0] or "DOODH" in g[0]), g[:4]
        await pg.screenshot(path=f"{SHOTS}/k1-milk.png")
        await q("bhindi"); t = await pg.inner_text("#m"); assert "Vegetables (1)" in t, t[:300]
        await pg.screenshot(path=f"{SHOTS}/k2-bhindi.png")
        await pg.click('[data-sst="sabji"]'); await pg.wait_for_timeout(400)
        assert await pg.input_value("#q") == "bhindi" and "LADY FINGER" in (await pg.inner_text("#m")).upper()
        await pg.click('#stores [data-st="mh"]'); await pg.wait_for_timeout(300)
        await q("zxqvw"); assert await pg.locator(".ask a.wa").count() == 1 and "please%20arrange" in (await pg.get_attribute(".ask a.wa", "href")).lower()
        assert "zxqvw" in await pg.evaluate("localStorage.getItem('mh_miss')")
        await pg.screenshot(path=f"{SHOTS}/k3-nahi-mila.png")
        await q("", 300); await pg.evaluate("document.activeElement.blur()"); await pg.click("#q"); await pg.wait_for_timeout(300)
        t = await pg.inner_text("#qp"); assert "Recent" in t and "Popular" in t and "bhindi" in t, t
        await pg.screenshot(path=f"{SHOTS}/k4-recent-popular.png")
        await pg.click('#qp [data-qw]'); await pg.wait_for_timeout(400); assert await pg.input_value("#q")
        # 🍛 वेज मोड: नॉन-वेज खोज पर छिपा, बताए
        await q("", 200); await pg.click('#stores [data-st="rasoi"]'); await pg.wait_for_timeout(500)
        await q("chicken"); t = await pg.inner_text("#m"); assert await pg.locator("#m .vd.nv").count() == 0 and "hidden" in t, t[:300]
        await pg.click('#m [data-veg="nonveg"]'); await pg.wait_for_timeout(400); assert await pg.locator("#m .vd.nv").count() > 0
        await b.close()
    assert not errs, errs
    print("✅ खोज की पूरी जाँच पास")
asyncio.run(main())
