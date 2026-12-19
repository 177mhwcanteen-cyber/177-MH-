"""📲 ग्राहक ऑर्डर-पेज "ऐप की तरह सेव करें" (19-12, विक्रम जी) — SAV: Android-Chrome (prompt), Samsung/दूसरा Android, iPhone Safari,
iPhone Chrome, WhatsApp के अंदर, पहले से सेव — हर एक में सही शीट/कुछ नहीं; पट्टी कार्ट-पट्टी न ढके; manifest पक्का.
उपयोग: python3 tests/a2hs.py <www> <shots>"""
import asyncio, json, os, sys, threading, http.server, functools
from playwright.async_api import async_playwright
WWW, SHOTS = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2]); os.makedirs(SHOTS, exist_ok=True)
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 8851), functools.partial(http.server.SimpleHTTPRequestHandler, directory=WWW))
srv.RequestHandlerClass.log_message = lambda *a: None
threading.Thread(target=srv.serve_forever, daemon=True).start()
UA = {"chrome": "Mozilla/5.0 (Linux; Android 13; SM-A145F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Mobile Safari/537.36",
      "samsung": "Mozilla/5.0 (Linux; Android 13; SM-A145F) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/23.0 Chrome/115.0 Mobile Safari/537.36",
      "ios": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Mobile/15E148 Safari/604.1",
      "iosc": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/120.0 Mobile/15E148 Safari/604.1",
      "wa": "Mozilla/5.0 (Linux; Android 13; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/120.0 Mobile Safari/537.36 WhatsApp/2.23"}
async def main():
    m = json.load(open(os.path.join(WWW, "order", "manifest.webmanifest"), encoding="utf-8"))
    assert m.get("display") == "standalone" and m.get("id") and any(i.get("purpose") == "maskable" for i in m["icons"]) and any("512" in i["sizes"] for i in m["icons"]), m
    errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for k, ua in UA.items():
            for saved in ([False, True] if k == "ios" else [False]):
                c = await b.new_context(user_agent=ua, viewport={"width": 360, "height": 740}, is_mobile=True, has_touch=True)
                await c.route("**/*", lambda r: r.continue_() if r.request.url.startswith("http://127.0.0.1") else r.abort())
                if saved: await c.add_init_script("Object.defineProperty(navigator,'standalone',{get:()=>true})")
                pg = await c.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
                await pg.goto("http://127.0.0.1:8851/order/"); await pg.wait_for_timeout(1500)
                if k == "chrome":
                    await pg.evaluate("""()=>{const e=new Event('beforeinstallprompt');e.prompt=()=>{window._pr=1};e.userChoice=Promise.resolve({outcome:'accepted'});dispatchEvent(e)}""")
                kind = await pg.evaluate("SAV.kind()")
                want = {"chrome": "prompt", "samsung": "android", "ios": "saved" if saved else "ios", "iosc": "iosother", "wa": "inapp"}[k]
                assert kind == want, (k, kind)
                foot = await pg.evaluate("!document.getElementById('svf').hidden")
                assert foot == (not saved), (k, "footer", foot)
                await pg.evaluate("SAV.bar(true)")
                has = await pg.evaluate("!!document.getElementById('a2hs')")
                assert has == (not saved), (k, "bar")
                if has:
                    await pg.click("#a2hs [data-a2=y]"); await pg.wait_for_timeout(300)
                    if k == "chrome":
                        assert await pg.evaluate("window._pr===1&&JSON.parse(localStorage.mh_a2ok||0)===1"), "prompt"
                        assert await pg.evaluate("document.getElementById('svf').hidden"), "footer after install"
                    else:
                        t = await pg.evaluate("(document.querySelector('#ov .sheet')||{}).innerText||''")
                        need = {"samsung": "होम स्क्रीन", "ios": "Add to Home Screen", "iosc": "Copy link", "wa": "Open in"}[k]
                        assert need in t, (k, t[:200])
                        await pg.screenshot(path=os.path.join(SHOTS, f"a2hs-{k}.png"))
                await c.close()
        await b.close()
    assert not errs, errs[:3]
    print("✅ ऐप-की-तरह-सेव टेस्ट पास (Android/Samsung/iPhone/WhatsApp/पहले से सेव)")
asyncio.run(main())
