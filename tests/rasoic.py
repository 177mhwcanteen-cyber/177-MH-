"""📸 रसोई डिश-फोटो भंडार + मालिक का तय क्रम (18-12-2026, विक्रम जी: DUET-RASOI-FOTO-KRAM-PROMPT-18-12.txt)
जाँच: (1) web/order/rasoi/c: हर फोटो की 1200/480/240 + धुंधली झलक, नंबर दोहराए नहीं (rasoi_c_build.py --check)
· (2) ग्राहक-पेज मालिक का क्रम (Firestore hello/rasoiFoto) मानता है: ⭐ नंबर 1 = टाइल की फोटो, 🙈 छिपी गैलरी में नहीं
· (3) टाइल में धुंधली झलक (--q) और फ़ोन के हिसाब से 240/480 · (4) गैलरी: srcset 480w/1200w, पहली तुरंत, बाकी lazy
· (5) फोटो-सूची न आए तो पुरानी फोटो (rasoi.json का p) ही दिखे — पेज न टूटे।
उपयोग: python3 tests/rasoic.py <www> <shots>"""
import asyncio, json, os, subprocess, sys, threading, http.server, functools, base64
H = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(H)
if os.path.exists(os.path.join(ROOT, "web", "order", "rasoi", "c", "index.json")):
    r = subprocess.run([sys.executable, os.path.join(ROOT, "scripts", "rasoi_c_build.py"), ROOT, "--check"], capture_output=True, text=True); print(r.stdout.strip())
    assert r.returncode == 0, r.stdout + r.stderr
from playwright.async_api import async_playwright
WWW, SHOTS = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2]); os.makedirs(SHOTS, exist_ok=True)
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 8812), functools.partial(http.server.SimpleHTTPRequestHandler, directory=WWW))
srv.RequestHandlerClass.log_message = lambda *a: None
threading.Thread(target=srv.serve_forever, daemon=True).start()
CFG = "window.SE_CONFIG={firebase:{projectId:'mh177-canteen',apiKey:'k'},wa:'9509553600',stores:{rasoi:{pid:'marwar-rasoi-24d56',key:'r'}}};"
B = "data:image/webp;base64,UklGRjQAAABXRUJQVlA4ICgAAACQAQCdASoQABAAA4BaJaACdLoAA5gA/tom/jebzWtb/8EFxT8U9QAA"
O = {"rs-butter-chicken": [{"n": 1, "src": "perplexity", "b": B}, {"n": 2, "src": "pexels", "by": "Test Photographer", "lic": "Pexels License", "b": B}, {"n": 3, "src": "purani-ai", "b": B}]}
ORD = {"rs-butter-chicken": {"o": [2, 1, 3], "h": [1], "ok": 1}}
PNG = base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==")
errs = []
async def run(pg_ctx, with_list):
    ctx = pg_ctx
    async def fs(route):
        u = route.request.url
        if "/projects/marwar-rasoi-24d56/" in u and "/hello/rasoiFoto" in u and with_list:
            return await route.fulfill(json={"fields": {"j": {"stringValue": json.dumps(ORD)}}})
        return await route.fulfill(status=404, json={"error": {}})
    await ctx.route("https://firestore.googleapis.com/**", fs)
    await ctx.route("**/config.js", lambda r: r.fulfill(body=CFG, content_type="application/javascript"))
    await ctx.route("https://177mhwcanteen-cyber.github.io/**", lambda r: r.fulfill(status=404, body=""))
    async def rc(route):
        u = route.request.url
        if u.endswith("/rasoi/c/o.json"): return await (route.fulfill(json=O) if with_list else route.fulfill(status=404, body=""))
        return await route.fulfill(body=PNG, content_type="image/png")
    await ctx.route("**/order/rasoi/c/**", rc)
    pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
    await pg.goto("http://127.0.0.1:8812/order/?s=rasoi"); await pg.wait_for_selector("#m .t", timeout=15000); await pg.wait_for_timeout(1200)
    T = '#m .t:has([data-fav="rs-butter-chicken"]) .ph'
    await pg.locator(T).first.scroll_into_view_if_needed(); await pg.wait_for_timeout(500)
    st = await pg.get_attribute(T, "style")
    return pg, T, st
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={"width": 360, "height": 780}, service_workers="block", device_scale_factor=2)
        await ctx.add_init_script("if(!sessionStorage.getItem('k')){sessionStorage.setItem('k','1');localStorage.clear()};localStorage.setItem('mh_seg','\"rasoi\"');localStorage.setItem('mh_veg','\"nonveg\"')")
        pg, T, st = await run(ctx, True)
        assert "rasoi/c/rs-butter-chicken/2-480.webp" in st, "⭐ मालिक की नंबर 1 (फोटो 2) टाइल पर, फ़ोन 2x → 480: " + st
        assert "--q:url('data:image/webp;base64," in st, "धुंधली झलक: " + st
        await pg.click(T); await pg.wait_for_selector(".gal img"); im = pg.locator(".gal img")
        assert await im.count() == 2, "गैलरी में छिपी (1) नहीं — 2 फोटो: %d" % await im.count()
        ss = await im.first.get_attribute("srcset"); assert "2-480.webp 480w" in ss and "/2.webp 1200w" in ss, ss
        assert await im.first.get_attribute("loading") == "eager" and await im.nth(1).get_attribute("loading") == "lazy"
        assert "3-480.webp" in (await im.nth(1).get_attribute("src")), "दूसरी = 3 (क्रम 2,1,3 में 1 छिपी)"
        t = await pg.inner_text("#sheet") if await pg.locator("#sheet").count() else await pg.inner_text("body")
        assert "Test Photographer" in t, "मुफ़्त फोटो का श्रेय: " + t[-200:]
        await pg.screenshot(path=f"{SHOTS}/rc1-gallery.png"); await b.close()
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={"width": 360, "height": 780}, service_workers="block", device_scale_factor=1)
        await ctx.add_init_script("if(!sessionStorage.getItem('k')){sessionStorage.setItem('k','1');localStorage.clear()};localStorage.setItem('mh_seg','\"rasoi\"');localStorage.setItem('mh_veg','\"nonveg\"')")
        pg, T, st = await run(ctx, False)
        assert "rasoi/c/" not in st and "rs-butter-chicken" in st, "सूची नहीं → पुरानी फोटो: " + st
        await pg.screenshot(path=f"{SHOTS}/rc2-fallback.png"); await b.close()
    assert not errs, errs
    print("✅ rasoic PASS")
asyncio.run(main())
