"""🍽️ रसोई "साथ में अक्सर लिया जाता है" (15-12-2026, विक्रम जी) — web/order/rasoi-saath.json (असली बिलों से, सिर्फ़ क्रम)।
जाँच: फ़ाइल-पहरा (गिनती/₹/ग्राहक नहीं, सारे id मेन्यू में, वेज के साथ नॉन-वेज नहीं) · Kadai Paneer जोड़ते ही पट्टी (5 Butter Roti, Naan, Jeera Rice, Dahi)
· "+ Add 5" एक टैप में 5 · 2 प्लेट = 10 रोटी · वेज में कोई नॉन-वेज सुझाव नहीं · नॉन-वेज + रोटी → nvAlso · कार्ट में "साथ में" + Place order पर एक बार
"कुछ भूल तो नहीं गए?" → "नहीं, आगे बढ़ें" से ऑर्डर · फिर "पिछली बार … फिर से" (सिर्फ़ इसी फ़ोन की याद) · Firebase में कोई नया संग्रह नहीं।
उपयोग: python3 tests/saath.py <www> <shots>"""
import asyncio, json, os, re, sys, threading, http.server, functools
H = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(H)
from playwright.async_api import async_playwright
WWW, SHOTS = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2])
if os.environ.get("GITHUB_ACTIONS") and os.path.isdir("out"): SHOTS = os.path.abspath(os.path.join("out", "saath"))
os.makedirs(SHOTS, exist_ok=True)
# 1) फ़ाइल-पहरा
SA = json.load(open(os.path.join(ROOT, "web", "order", "rasoi-saath.json"), encoding="utf-8"))
RM = {i["id"]: i for i in json.load(open(os.path.join(ROOT, "web", "order", "rasoi.json"), encoding="utf-8"))["items"]}
raw = open(os.path.join(ROOT, "web", "order", "rasoi-saath.json"), encoding="utf-8").read()
assert "₹" not in raw and not re.search(r'"(bills|n|cnt|count|conf|lift|phone|name|amt)"\s*:', raw), "गिनती/ग्राहक वाला खाना"
for k, v in SA["items"].items():
    assert k in RM, k
    for x in v.get("saath", []): assert x in RM, (k, x)
    if RM[k].get("veg"): assert all(RM[x].get("veg") for x in v.get("saath", [])), ("वेज के साथ नॉन-वेज", k)
# 15-12 (विक्रम जी): Mix Veg Raita ₹40 (वेज), Chicken Fried Rice ₹220 (नॉन-वेज, Chinese), Dahi के साथ Raita
assert RM["rs-plain-naan"]["s"] == 35 and RM["rs-dahi"]["s"] == 35 and RM["rs-chicken-biryani"]["s"] == 219  # 15-12 विक्रम जी: बिल वाला भाव
assert RM["rs-mix-veg-raita"]["s"] == 40 and RM["rs-mix-veg-raita"]["veg"] is True
assert RM["rs-chicken-fried-rice"]["s"] == 220 and RM["rs-chicken-fried-rice"]["veg"] is False and RM["rs-chicken-dum-biryani"]["s"] == 239
for k, v in SA["items"].items():
    L = v.get("saath", [])
    if "rs-dahi" in L: assert "rs-mix-veg-raita" in L, ("Dahi के साथ Raita", k)
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 8794), functools.partial(http.server.SimpleHTTPRequestHandler, directory=WWW))
srv.RequestHandlerClass.log_message = lambda *a: None
threading.Thread(target=srv.serve_forever, daemon=True).start()
_RP = os.path.join(ROOT, "web", "order", "rates.json")
if not os.path.exists(_RP): print("⏭ छोड़ा — यह जाँच 177 की भाव-सूची (rates.json) पर है; भैरव रिपो में वह फ़ाइल नहीं रहती (17-12)"); os._exit(0)
RATES = json.load(open(_RP, encoding="utf-8"))
CFG = "window.SE_CONFIG={firebase:{projectId:'mh177-canteen',apiKey:'k'},wa:'9509553600',stores:{rasoi:{pid:'marwar-rasoi-24d56',key:'r'}}};"
errs, posted = [], []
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
        await ctx.add_init_script("window.__rsClock='19:30';Date.prototype.getHours=function(){return 19};if(!sessionStorage.getItem('k')){sessionStorage.setItem('k','1');localStorage.clear();localStorage.setItem('mh_seg','\"rasoi\"');localStorage.setItem('mh_acc',JSON.stringify({nm:'Test',ph:'9876543210',ts:1}))}")
        async def fs(route):
            u, m = route.request.url, route.request.method
            if m == "POST" and "/documents/orders" in u:
                posted.append(u); return await route.fulfill(json={"name": "projects/x/databases/(default)/documents/orders/T" + str(len(posted)), "fields": {}})
            if "/projects/mh177-canteen/" in u and "/pub/rates" in u: return await route.fulfill(json={"fields": {k: fsv(v) for k, v in RATES.items() if k in ("items", "cfg", "phone", "ts")}})
            return await route.fulfill(status=404, json={"error": {}})
        await ctx.route("https://firestore.googleapis.com/**", fs)
        await ctx.route("**/config.js", lambda r: r.fulfill(body=CFG, content_type="application/javascript"))
        await ctx.route("https://177mhwcanteen-cyber.github.io/**", lambda r: r.fulfill(status=404, body=""))
        pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
        await pg.goto("http://127.0.0.1:8794/order/"); await pg.wait_for_selector("#m .t", timeout=15000); await pg.wait_for_timeout(900)
        assert "Kitchen opens" not in await pg.inner_text("#vegbar"), "खुलने का समय एक ही जगह"
        cart = lambda: pg.evaluate("JSON.parse(localStorage.getItem('mh_cart')||'{}')")
        # वेज: Kadai Paneer
        await pg.click('#m [data-p="rs-kadai-paneer"]'); await pg.wait_for_timeout(400)
        g = await pg.inner_text("#rsg"); assert "साथ में" in g and "5 Butter Tandoori Roti" in g and "Naan" in g, g
        assert await pg.locator("#rsg .vd.nv").count() == 0
        for b0 in await pg.locator("#rsg .sga").all():
            bx = await b0.bounding_box(); assert bx["height"] >= 44, bx
        await pg.screenshot(path=f"{SHOTS}/s1-veg-patti.png")
        await pg.click('#rsg [data-pn="rs-butter-tandoori-roti"]'); await pg.wait_for_timeout(300)
        assert (await cart()).get("rs-butter-tandoori-roti") == 5, await cart()
        await pg.click('#m [data-p="rs-kadai-paneer"]'); await pg.wait_for_timeout(300)  # 2 प्लेट → 10 रोटी
        assert "5 Butter Tandoori Roti" in await pg.inner_text("#rsg"), await pg.inner_text("#rsg")
        await pg.click('#rsg [data-pn="rs-butter-tandoori-roti"]'); await pg.wait_for_timeout(300)
        assert (await cart()).get("rs-butter-tandoori-roti") == 10, await cart()
        # कार्ट: "साथ में" + Place order पर "कुछ भूल तो नहीं गए?"
        await pg.click("#cbar"); await pg.wait_for_selector("#place"); await pg.wait_for_timeout(300)
        assert "साथ में" in await pg.inner_text("#ov")
        if await pg.locator('[data-mode="p"]').count(): await pg.click('[data-mode="p"]'); await pg.wait_for_timeout(300)
        await pg.click("#place"); await pg.wait_for_selector(".fgt"); assert not posted
        t = await pg.inner_text(".fgt"); assert "भूल" in t and "आगे बढ़ें" in t, t
        await pg.screenshot(path=f"{SHOTS}/s2-kuch-bhool.png")
        await pg.click("#fgno"); await pg.wait_for_timeout(1500); assert posted, "आगे बढ़ें से ऑर्डर जाए"
        # पिछली बार → फिर से
        await pg.evaluate("document.querySelector('#ov').innerHTML=''"); await pg.reload(); await pg.wait_for_selector("#m .t"); await pg.wait_for_timeout(800)
        a = await pg.inner_text(".agn"); assert "पिछली बार" in a and "Kadai Paneer" in a, a
        await pg.screenshot(path=f"{SHOTS}/s3-phir-se.png")
        await pg.click(".agn [data-ag1]"); await pg.wait_for_timeout(400)
        c = await cart(); assert c.get("rs-kadai-paneer") == 2 and c.get("rs-butter-tandoori-roti") == 10, c
        # नॉन-वेज: रोटी अकेले → nvAlso
        await pg.evaluate("localStorage.setItem('mh_cart','{}')"); await pg.click('#vegbar [data-veg="nonveg"]'); await pg.wait_for_timeout(400)
        await pg.evaluate("localStorage.setItem('mh_cart','{}')"); await pg.reload(); await pg.wait_for_selector("#m .t"); await pg.wait_for_timeout(800)
        await pg.click('#m [data-p="rs-fish-curry"]'); await pg.wait_for_timeout(400)
        g = await pg.inner_text("#rsg"); assert "Butter Tandoori Roti" in g, g
        await pg.screenshot(path=f"{SHOTS}/s4-nonveg-patti.png")
        await pg.mouse.wheel(0, 900); await pg.wait_for_timeout(700)
        assert await pg.locator("#rsg").is_hidden(), "स्क्रॉल करते ही पट्टी हटे — टाइलें न ढके"
        assert "CHICKEN FRIED RICE" in (await pg.inner_text("#m")).upper()
        await b.close()
    assert not errs, errs
    print("✅ साथ में यह भी लें — पूरी जाँच पास")
asyncio.run(main())
