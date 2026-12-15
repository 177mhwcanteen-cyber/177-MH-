"""असली लाइव ऑर्डर-पेज के 360px स्क्रीनशॉट (सिर्फ़ देखने के लिए, कुछ नहीं लिखता; ऑर्डर/साइन-अप की हर लिखाई रोकी)। out/live में।"""
import asyncio, os, sys
from playwright.async_api import async_playwright
OUT = os.path.join(os.getcwd(), "out", "live"); os.makedirs(OUT, exist_ok=True)
URL = "https://177mhwcanteen-cyber.github.io/177-MH-/order/"
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for name, seg, veg in (("home", "", "veg"), ("mh", "mh", "veg"), ("fast", "fast", "veg"), ("sabji", "sabji", "veg"), ("rasoi-veg", "rasoi", "veg"), ("rasoi-nv", "rasoi", "nonveg")):
            ctx = await b.new_context(viewport={"width": 360, "height": 780}, device_scale_factor=2, service_workers="block")
            sg = "localStorage.removeItem('mh_seg');" if not seg else "localStorage.setItem('mh_seg',JSON.stringify('" + seg + "'));"
            await ctx.add_init_script(sg + "localStorage.setItem('mh_veg',JSON.stringify('" + veg + "'));localStorage.setItem('mh_acc',JSON.stringify({nm:'Test',ph:'9000000000',ts:1}))")
            async def block(route):
                if route.request.method != "GET": return await route.abort()
                return await route.continue_()
            await ctx.route("**/*", block)
            pg = await ctx.new_page(); log = []
            pg.on("response", lambda r: log.append(f"{r.status} {r.url[:110]}") if ("firestore" in r.url or "raw.githubusercontent" in r.url) else None)
            await pg.goto(URL + "?v=" + str(os.getpid())); await pg.wait_for_timeout(9000)
            await pg.screenshot(path=f"{OUT}/{name}-360.png")
            if seg == "rasoi":
                dish = "rs-kadai-paneer" if veg == "veg" else "rs-fish-curry"
                if await pg.locator(f'#m [data-p="{dish}"]').count():
                    await pg.locator(f'#m [data-p="{dish}"]').first.click(); await pg.wait_for_timeout(1500)
                    await pg.screenshot(path=f"{OUT}/{name}-saath-360.png")
                if veg == "veg":
                    await pg.evaluate("window.scrollTo(0,0)"); await pg.wait_for_timeout(300)
                    await pg.evaluate("(()=>{const e=document.getElementById('c-bread');if(e)e.scrollIntoView({block:'start'})})()"); await pg.wait_for_timeout(1200)
                    await pg.screenshot(path=f"{OUT}/{name}-roti-360.png")
            open(f"{OUT}/{name}.txt", "w").write((await pg.inner_text("#closed") if await pg.locator("#closed").count() else "") + "\n---\n" + "\n".join(log))
            await ctx.close()
        await b.close()
    print("✅ live")
asyncio.run(main())
