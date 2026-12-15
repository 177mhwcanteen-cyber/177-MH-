"""असली लाइव पेज पर एक TEST ऑर्डर (विक्रम जी 15-12 के कहने पर): ग्रोसरी + फ़ास्ट फ़ूड + रेस्टोरेंट, नाम "TEST — विक्रम"। सिर्फ़ शाखा पर, हाथ से चलाने के लिए।"""
import asyncio, json, os
from playwright.async_api import async_playwright
OUT = os.path.join(os.getcwd(), "out", "testorder"); os.makedirs(OUT, exist_ok=True)
URL = "https://177mhwcanteen-cyber.github.io/177-MH-/order/?t=" + str(os.getpid())
async def main():
    if not os.path.exists("tests/.testorder-go"): print("tests/.testorder-go नहीं — कुछ नहीं किया"); return
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={"width": 360, "height": 780}, device_scale_factor=2, service_workers="block")
        await ctx.add_init_script("if(!sessionStorage.getItem('x')){sessionStorage.setItem('x','1');localStorage.clear();localStorage.setItem('mh_seg','\"mh\"');localStorage.setItem('mh_veg','\"veg\"')}")
        pg = await ctx.new_page(); log = []
        pg.on("response", lambda r: log.append(f"{r.request.method} {r.status} {r.url[:120]}") if "firestore" in r.url and r.request.method == "POST" else None)
        pg.on("dialog", lambda d: asyncio.ensure_future(d.accept()))
        await pg.goto(URL); await pg.wait_for_selector("#m .t .add", timeout=30000); await pg.wait_for_timeout(1500)
        await pg.locator("#m .g .t .add").first.click(); await pg.wait_for_timeout(300)
        await pg.click('#stores [data-st="fast"]'); await pg.wait_for_timeout(800); await pg.locator("#m .t .add").first.click(); await pg.wait_for_timeout(300)
        await pg.click('#stores [data-st="rasoi"]'); await pg.wait_for_timeout(1200); await pg.locator("#m .t .add").first.click(); await pg.wait_for_timeout(500)
        await pg.screenshot(path=f"{OUT}/1-rasoi-roti-patti.png")
        await pg.click("#cbar"); await pg.wait_for_selector("#place"); await pg.wait_for_timeout(500)
        await pg.fill("#cnm", "TEST — विक्रम"); await pg.fill("#cph", "9509553600")
        if await pg.locator('[data-mode="p"]').count(): await pg.click('[data-mode="p"]'); await pg.wait_for_timeout(400)
        if await pg.locator('[data-pay="c"]').count(): await pg.click('[data-pay="c"]')
        await pg.fill("#nt", "TEST ORDER - please cancel, do not cook / टेस्ट ऑर्डर — बनाना नहीं, रद्द करें")
        await pg.screenshot(path=f"{OUT}/2-cart.png", full_page=True)
        await pg.click("#place"); await pg.wait_for_timeout(9000)
        await pg.screenshot(path=f"{OUT}/3-after-place.png")
        mine = await pg.evaluate("localStorage.getItem('mh_orders')")
        open(f"{OUT}/orders.txt", "w").write((mine or "") + "\n---\n" + "\n".join(log))
        await b.close()
    print("✅ testorder")
asyncio.run(main())
