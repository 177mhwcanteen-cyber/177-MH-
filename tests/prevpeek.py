"""शाखा का ऑर्डर-पेज (web/order/index.html) असली लाइव डेटा के साथ — 360px "बाद" वाले स्क्रीनशॉट (कुछ नहीं लिखता, हर non-GET रोका)। out/prev में।"""
import asyncio, os
from playwright.async_api import async_playwright
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(os.getcwd(), "out", "prev"); os.makedirs(OUT, exist_ok=True)
URL = "https://177mhwcanteen-cyber.github.io/177-MH-/order/"
HTML = open(os.path.join(ROOT, "web", "order", "index.html"), encoding="utf-8").read()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for name, seg in (("sabji", "sabji"), ("fast", "fast"), ("mh", "mh")):
            ctx = await b.new_context(viewport={"width": 360, "height": 780}, device_scale_factor=2, service_workers="block")
            await ctx.add_init_script("localStorage.setItem('mh_seg',JSON.stringify('" + seg + "'));localStorage.setItem('mh_acc',JSON.stringify({nm:'Test',ph:'9000000000',ts:1}))")
            async def block(route):
                if route.request.method != "GET": return await route.abort()
                u = route.request.url.split("?")[0]
                if u in (URL, URL + "index.html"): return await route.fulfill(body=HTML, content_type="text/html")
                return await route.continue_()
            await ctx.route("**/*", block)
            pg = await ctx.new_page(); errs = []
            pg.on("pageerror", lambda e: errs.append(str(e)[:300])); pg.on("console", lambda m: errs.append("c:" + m.text[:200]) if m.type == "error" else None)
            await pg.goto(URL + "?v=" + str(os.getpid())); await pg.wait_for_timeout(9000)
            await pg.screenshot(path=f"{OUT}/{name}-360.png")
            if seg == "sabji":
                lf = pg.locator('#m .wq [data-w="0.1"]').first
                if await lf.count():
                    await lf.scroll_into_view_if_needed(); await pg.evaluate("window.scrollBy(0,-120)"); await pg.wait_for_timeout(400)
                    await pg.screenshot(path=f"{OUT}/{name}-patta-360.png")
                    await lf.click(); await pg.wait_for_timeout(300)
                t = pg.locator('#m .wq [data-w="0.5"]').first
                if await t.count(): await t.click(); await pg.wait_for_timeout(300)
            open(f"{OUT}/{name}.txt", "w").write("\n".join(errs) + "\nhv=" + str(await pg.locator("[data-hv]").count()) + " hf=" + str(await pg.locator(".wq.hf").count()) + "\n" + str(await pg.eval_on_selector_all("#m [data-p]", "a=>a.map(x=>x.dataset.p).filter(x=>/ff-/.test(x)).join(' ')")))
            if seg == "fast":
                await pg.evaluate("(()=>{const e=document.querySelector('#cats [data-c=fchin]');if(e)e.click()})()"); await pg.wait_for_timeout(800)
                hb = pg.locator('#m [data-hv="h"]').first
                if await hb.count():
                    await hb.scroll_into_view_if_needed(); await pg.evaluate("window.scrollBy(0,-160)"); await hb.click(); await pg.wait_for_timeout(300)
                    await pg.screenshot(path=f"{OUT}/{name}-half-360.png")
                    await pg.locator('#m .t:has([data-hv="h"].on) .add').first.click(); await pg.wait_for_timeout(300)
            if seg in ("sabji", "fast") and await pg.locator("#cbar:not([hidden])").count():
                await pg.click("#cbar"); await pg.wait_for_timeout(800)
                await pg.screenshot(path=f"{OUT}/{name}-cart-360.png")
                w = pg.locator("[data-when]").first
                if await w.count():
                    await w.scroll_into_view_if_needed(); await pg.wait_for_timeout(300); await pg.screenshot(path=f"{OUT}/{name}-slot-360.png")
            await ctx.close()
        await b.close()
    print("✅ prev")
asyncio.run(main())
