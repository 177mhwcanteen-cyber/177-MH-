"""🔎 ग्राहक-पेज की समझदार खोज (24-12-2026 दौर 2): "dairymilk", "khajoor", "biskit" — कुछ न मिले तभी बिलिंग वाली खोज (../se-khoj.js, डिब्बा छूने पर ही आती है);
मिलते-जुलते हों तो शीर्षक साफ़ "≈ Similar to" + "Ask on WhatsApp"; "whisper" पर ताला/पापड़ नहीं; सही नाम पर पुराना क्रम वैसा ही; फ़ाइल न आए तो पुराना तरीका।
उपयोग: python3 tests/ordkhoj.py <www> <shots>"""
import asyncio, functools, http.server, json, os, sys, threading
from playwright.async_api import async_playwright
WWW, SHOTS = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2]); os.makedirs(SHOTS, exist_ok=True); PORT = 8877
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", PORT), functools.partial(Q, directory=WWW)); threading.Thread(target=srv.serve_forever, daemon=True).start()
def it(i, n, c, sb, s, r, **k): return dict(id=i, n=n, hi=k.pop("hi", ""), c=c, sb=sb, s=s, m=0, u="pc", k=1, r=r, **k)
I = [it("d1", "CADBURY DAIRY MILK 20", "kirana", "choco", 20, 1), it("m1", "AMUL GOLD MILK 500ML", "kirana", "dairy", 38, 2), it("k1", "GOLDEN DATES 500G", "kirana", "dry", 179, 3), it("k2", "SHAHI KAJU KATLI", "mithai", "mithai", 840, 4, hi="काजू कतली"),
     it("p1", "SENCO TOP PADLOCK 53MM", "kirana", "home", 150, 5), it("p2", "BIKAJI PAPAD 400G", "kirana", "namkeen", 110, 6), it("b1", "PRIYAGOLD MARIE LITE BISCUIT 70G", "kirana", "sweet", 10, 7), it("g1", "GULAB JAMUN", "mithai", "mithai", 300, 8, hi="गुलाब जामुन"),
     it("v1", "VIM BAR 275G", "kirana", "clean", 25, 9), it("s1", "MASALA DOSA", "fast", "dosa", 80, 1, hi="मसाला डोसा"), it("o1", "TILONI TIL OIL 500ML", "kirana", "oil", 180, 11), it("t1", "TOOR DAL 500G", "kirana", "dal", 80, 12)]
FEED = {"items": I, "cfg": {"on": True, "eta": 30}, "phone": "9509553600", "ts": 1}
CFG = "window.SE_CONFIG={firebase:{projectId:'mh177-canteen',apiKey:'k'},apk:{repo:'x/y'},wa:'9509553600',stores:{}};"
errs = []
async def page(b, khoj=True):
    import time
    ctx = await b.new_context(viewport={"width": 400, "height": 860}, service_workers="block"); req = []
    await ctx.route("https://**", lambda r: r.abort()); C = {"access-control-allow-origin": "*"}
    await ctx.route("https://raw.githubusercontent.com/x/y/order-feed/rates.json*", lambda r: r.fulfill(json=dict(FEED, at=int(time.time() * 1000)), headers=C))
    await ctx.route("**/config.js", lambda r: r.fulfill(body=CFG, content_type="application/javascript"))
    async def kh(r): req.append(1); await (r.continue_() if khoj else r.fulfill(status=404, body=""))
    await ctx.route("**/se-khoj.js", kh)
    for g in ("**/order/mukhya.json", "**/order/rank.json", "**/*.jpg*"): await ctx.route(g, lambda r: r.fulfill(status=404, body=""))
    pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e))); await pg.goto(f"http://127.0.0.1:{PORT}/order/"); await pg.wait_for_selector("#m .t", timeout=15000)
    return pg, req
async def ask(pg, q):
    await pg.fill("#q", ""); await pg.fill("#q", q); await pg.wait_for_timeout(420)
    return await pg.evaluate("()=>({n:[...document.querySelectorAll('#m .g .t .nm')].map(x=>x.textContent.trim().toUpperCase()),h:(document.querySelector('#m .sec')||{}).textContent||'',ask:!!document.querySelector('#m .ask'),none:!!document.querySelector('#m .empty')})")
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); pg, req = await page(b)
        assert not req, "पेज खुलने पर खोज-फ़ाइल नहीं आनी चाहिए"
        await pg.click("#q"); await pg.wait_for_function("!!window.SKO", timeout=8000); assert len(req) == 1, req
        r = await ask(pg, "dairymilk"); assert "DAIRY MILK" in r["n"][0] and "Similar" not in r["h"], r
        r = await ask(pg, "khajoor"); assert "DATES" in r["n"][0] and not any("KAJU" in x for x in r["n"]), r
        r = await ask(pg, "gulabjamun"); assert "GULAB" in r["n"][0], r
        r = await ask(pg, "vim liquid"); assert "VIM BAR" in r["n"][0] and "Similar" in r["h"] and r["ask"], r; await pg.screenshot(path=SHOTS + "/ordkhoj.png")
        r = await ask(pg, "whisper"); assert r["none"] and r["ask"] and not r["n"], r
        r = await ask(pg, "milk"); assert "AMUL GOLD MILK" in r["n"][0] and "result" in r["h"] and not r["ask"], r  # सही नाम: पहले दूध (Dairy), पुराना क्रम
        r = await ask(pg, "masla dosa"); assert "MASALA DOSA" in r["n"][0], r
        r = await ask(pg, "zzqq"); assert r["none"] and r["ask"], r
        pg2, _ = await page(b, False); await pg2.click("#q"); await pg2.wait_for_timeout(300)  # खोज-फ़ाइल न आए तब भी पेज और पुरानी खोज चलती रहे
        r = await ask(pg2, "masla dosa"); assert "MASALA DOSA" in r["n"][0] and "Similar" in r["h"], r
        r = await ask(pg2, "toor dal"); assert "TOOR DAL" in r["n"][0], r
        assert not errs, errs; await b.close(); print("✅ ग्राहक-पेज की खोज: जुड़े/ग़लत/हिंदी नाम, मिलते-जुलते साफ़ लिखे, ग़लत मेल नहीं, फ़ाइल न आए तब भी ठीक")
asyncio.run(main())
