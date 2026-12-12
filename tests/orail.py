"""177 MH — 🛵 ऑनलाइन ऑर्डर की दाएँ पट्टी + ऑर्डर की पर्ची (se-orail.js = window.SOR, 12-12-2026 रात)
जाँच: पट्टी बिलिंग टैब पर, पुराना ऊपर · रद्द/सेटल/रसोई-नकल नहीं · खोज चालू = छिपे (नियम 13) · कार्ड पर नाम/जगह/₹/समय ·
कार्ड दबाओ = पूरा विवरण + 🧾 बिल बनाएँ / 🖨 प्रिंट / ✅ सेटल · बिल बना = ऑर्डर पर बिल नंबर (पैक), सेटल = पट्टी से हटे ·
पर्ची: 2 इंच (32) और 3 इंच (48) अक्षर, कोई उल्टा रंग (GS B) नहीं, QR छोड़कर ≤ 3 KB, मोबाइल बड़ा, QR साथ · प्रिंटर न हो = झलक।
उपयोग: python3 tests/orail.py <www फ़ोल्डर> <स्क्रीनशॉट फ़ोल्डर>"""
import asyncio, os, sys, threading, http.server, functools
from playwright.async_api import async_playwright

WWW, SHOTS = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2])
os.makedirs(SHOTS, exist_ok=True)
H = os.path.dirname(os.path.abspath(__file__))
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 8797), functools.partial(http.server.SimpleHTTPRequestHandler, directory=WWW))
srv.RequestHandlerClass.log_message = lambda *a: None
threading.Thread(target=srv.serve_forever, daemon=True).start()
MOCK = open(os.path.join(H, "mock-firebase.js"), encoding="utf8").read()
errs = []

ORDERS = """(()=>{const n=Date.now();if(S.items.filter(i=>i.active!==false&&!i.virtual&&+i.sale>0).length<2)S.items.push({id:'t-ola',name:'PARLE G 70G',short:'PARLE G 70G',sale:10,mrp:10,unit:'pc',cat:'shop',sub:'biscuit'},{id:'t-olb',name:'AMUL TAAZA 500ML',short:'AMUL TAAZA 500ML',sale:28,mrp:28,unit:'pc',cat:'dairy'});const A=S.items.filter(i=>i.active!==false&&!i.virtual&&+i.sale>0);const a=A[0],b=A[1];
  window.__it={a:a.id,an:a.name,b:b.id};
  SX.orders=[
   {id:'o2',name:'Sunita ji',phone:'9876500002',addr:'Qtr 4 · JCO Line',note:'🛵|💵|⏰ Now|₹'+(2*a.sale)+'¦',status:'new',ts:n-6*60000,src:'web2',items:[{id:a.id,n:a.name,q:2,u:a.unit||'pc',s:+a.sale}]},
   {id:'o1',name:'रविंद्र जी',phone:'9876500001',addr:'शरत लाइन, क्वार्टर 12',note:'🛵|📱|⏰ Now|₹'+(+a.sale+ +b.sale)+'¦गेट पर फोन करें',status:'pack',ts:n-25*60000,src:'web2',
     items:[{id:'zz-gone',n:a.name,q:1,u:a.unit||'pc',s:+a.sale},{id:b.id,n:b.name,q:1,u:b.unit||'pc',s:+b.sale}]},
   {id:'o3',name:'Settled',phone:'9876500003',addr:'X',note:'',status:'done',settled:true,ts:n-50*60000,dts:n,items:[]},
   {id:'o4',name:'Cancel',phone:'9876500004',addr:'X',note:'',status:'cancel',ts:n-40*60000,items:[]},
   {id:'o5',name:'RasoiCopy',phone:'9876500005',addr:'X',note:'🛵|📱|🔁RSabc|₹300¦',src:'web2:rasoi',status:'new',ts:n-30*60000,items:[]},
   {id:'o6',name:'OldDone',phone:'9876500006',addr:'X',note:'',status:'done',ts:Date.UTC(2026,10,1),dts:Date.UTC(2026,10,1),items:[]}];
  S.tab='bill';showTab();SOR.render();return 1})()"""


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for vw in (360, 1280):
            ctx = await b.new_context(viewport={"width": vw, "height": 800}, service_workers="block")
            pg = await ctx.new_page()
            pg.on("pageerror", lambda e: errs.append("app: " + str(e)))
            await pg.add_init_script("window.__MOCK__={};window.__USERS__={};localStorage.clear();")
            await pg.route("**/lib/vendor.js", lambda r: r.fulfill(body=MOCK, content_type="application/javascript"))
            await pg.route("**/config.js", lambda r: r.fulfill(body="window.SE_CONFIG={};", content_type="application/javascript"))
            await pg.goto("http://127.0.0.1:8797/index.html"); await pg.wait_for_timeout(1500)
            await pg.evaluate("S.isOwner=true;S.demo=true;0")
            assert await pg.evaluate("typeof SOR==='object'&&!!(window.SFP&&SFP.U)"), "SOR + SFP.U"
            await pg.evaluate(ORDERS); await pg.wait_for_timeout(200)
            # 1) पट्टी: 2 ऑर्डर, पुराना (रविंद्र जी) ऊपर; सेटल/रद्द/रसोई-नकल/पुराना पहुँचा नहीं
            names = await pg.evaluate("[...document.querySelectorAll('#sorRail [data-sor]')].map(b=>b.getAttribute('data-sor'))")
            assert names == ["o1", "o2"], names
            assert await pg.evaluate("document.documentElement.classList.contains('sor-on')")
            t = await pg.inner_text("#sorRail")
            assert "रविंद्र जी" in t and "शरत लाइन" in t and "₹" in t and "मि" in t and "🛵 2" in t, t
            box = await pg.evaluate("(()=>{const r=document.querySelector('#sorRail').getBoundingClientRect(),h=document.querySelector('header').getBoundingClientRect();return {l:r.left,r:r.right,w:r.width,t:r.top,hb:h.bottom,vw:innerWidth,sw:document.documentElement.scrollWidth}})()")
            assert abs(box["r"] - box["vw"]) < 2 or box["r"] <= box["vw"] - 300, box  # दाएँ किनारे (या चौड़ी स्क्रीन पर बिल-पट्टी के बगल)
            assert box["t"] >= box["hb"] - 1 and box["sw"] <= box["vw"] + 1, box
            await pg.screenshot(path=f"{SHOTS}/or1-rail-{vw}.png")
            # 2) खोज चालू = पट्टी छिपे (नियम 13); दूसरा टैब = छिपे
            await pg.evaluate("S.q='parle';SOR.render()")
            assert not await pg.evaluate("document.documentElement.classList.contains('sor-on')"), "खोज के समय पट्टी छिपे"
            await pg.evaluate("S.q='';SOR.render();S.tab='day';showTab()")
            assert not await pg.evaluate("document.documentElement.classList.contains('sor-on')"), "दूसरे टैब पर नहीं"
            await pg.evaluate("S.tab='bill';showTab()")
            assert await pg.evaluate("document.documentElement.classList.contains('sor-on')"), "बिलिंग पर वापस"
            # 3) सिमटना
            await pg.evaluate("scrollTo(0,0);SOR.place2()"); await pg.wait_for_timeout(100)
            print(vw, await pg.evaluate("(()=>{const r=document.querySelector('#sorRail').getBoundingClientRect(),c=document.getElementById('cartbar');return {t:r.top,b:r.bottom,h:innerHeight,st:document.getElementById('sorRail').style.cssText,cb:c?c.getBoundingClientRect().top:null}})()"))
            print("h", await pg.evaluate("(()=>{const b=document.querySelector('#sorRail .sor-h'),r=b.getBoundingClientRect(),e=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return {l:r.left,t:r.top,w:r.width,h:r.height,hit:e&&(e.id||e.className||e.tagName),n:document.querySelectorAll('#sorRail').length,vv:[visualViewport.width,visualViewport.offsetLeft,innerWidth]}})()"))
            JC = "s=>document.querySelector(s).click()"
            await pg.evaluate(JC, "#sorRail .sor-h"); assert await pg.locator("#sorRail [data-sor]").count() == 2 and not await pg.locator("#sorRail [data-sor]").first.is_visible()
            await pg.evaluate(JC, "#sorRail .sor-h"); assert await pg.locator("#sorRail [data-sor]").first.is_visible()
            if vw != 360:
                await ctx.close(); continue
            # 4) कार्ड = पूरा विवरण
            await pg.evaluate(JC, '#sorRail [data-sor="o1"]'); await pg.wait_for_selector("#sheet .sor-sh")
            t = await pg.inner_text("#sheet")
            assert "98765 00001" in t and "शरत लाइन" in t and "गेट पर फोन करें" in t and "कहाँ देना है" in t and "कुल" in t, t[:500]
            for s in ("[data-sorb]", "[data-sorp]", "[data-sors]"):
                assert await pg.locator("#sheet " + s).count() == 1, s
            await pg.screenshot(path=f"{SHOTS}/or2-detail.png")
            # 5) पर्ची: 2 इंच + 3 इंच
            r = await pg.evaluate("""(()=>{const o=SOR.get('o1'),u2=SOR.slipBytes(o,384),u3=SOR.slipBytes(o,576);const s=x=>String.fromCharCode(...x);
              const bad=u=>{for(let i=0;i<u.length-2;i++)if(u[i]===0x1d&&u[i+1]===0x42&&u[i+2]===1)return true;return false};
              const rows2=SOR.slipRows(o,32),rows3=SOR.slipRows(o,48);
              return {t2:u2.textBytes,n2:u2.length,t3:u3.textBytes,s2:s(u2.slice(0,u2.textBytes)),bad:bad(u2)||bad(u3),w2:Math.max(...rows2.map(r=>r.t.length)),w3:Math.max(...rows3.map(r=>r.t.length)),
                qr:u2.length>u2.textBytes+500,start:[...u2.slice(0,3)],cut:[...u2.slice(-3)]}})()""")
            assert not r["bad"], "उल्टा रंग (GS B) नहीं — नियम 15"
            assert r["t2"] <= 3000 and r["t3"] <= 3000, r  # QR छोड़कर ≤ 3 KB
            assert r["w2"] <= 32 and r["w3"] <= 48, r
            assert r["qr"], "पर्ची में भुगतान का QR"
            assert r["start"] == [0x18, 0x1b, 0x40] and r["cut"] == [0x56, 0x42, 0], r
            s2 = r["s2"]
            assert "ONLINE ORDER" in s2 and "9876500001" in s2 and "TOTAL" in s2 and "Order #O1" in s2 and "Deliver at" in s2, s2
            assert "ऀ" not in s2 and all(ord(ch) < 128 for ch in s2 if ch not in "\x00"), "प्रिंटर के अक्षर — सिर्फ़ ASCII"
            # 6) प्रिंटर नहीं जुड़ा → झलक
            await pg.click("#sheet [data-sorp]"); await pg.wait_for_selector("#sorPre")
            pre = await pg.inner_text("#sorPre"); assert "ONLINE ORDER" in pre and "TOTAL" in pre and "Mob 9876500001" in pre, pre
            assert await pg.locator("#sheet img.sor-qr").count() == 1
            await pg.screenshot(path=f"{SHOTS}/or3-slip-preview.png", full_page=True)
            await pg.click("#sheet [data-sorback]"); await pg.wait_for_selector("#sheet [data-sorb]")
            # 7) 🧾 बिल बनाएँ — id न मिले तो नाम से (zz-gone → a), फिर बिल सेव = बिल नंबर + पैक
            await pg.click("#sheet [data-sorb]"); await pg.wait_for_timeout(500)
            c = await pg.evaluate("(S.cart||[]).map(l=>l.id)")
            it = await pg.evaluate("__it")
            assert it["a"] in c and it["b"] in c, (c, it)
            assert await pg.evaluate("S.sxOrder&&S.sxOrder.id") == "o1"
            await pg.evaluate("S.dayBills=(S.dayBills||[]).concat([{no:'L12-9',ts:Date.now()+5,custPhone:'9876500001'}]);SX.checkOrderDone();SOR.render()"); await pg.wait_for_timeout(200)
            o1 = await pg.evaluate("SOR.get('o1')")
            assert o1["billNo"] == "L12-9" and o1["status"] == "pack", o1  # पहले सीधा "done" हो जाता था — अब सेटल तक पट्टी में
            assert "🧾" in await pg.inner_text('#sorRail [data-sor="o1"]')
            # 8) ✅ सेटल: बिना बिल = दोबारा दबाना; सेटल = पट्टी से हटे
            await pg.evaluate(JC, '#sorRail [data-sor="o2"]'); await pg.wait_for_selector("#sheet [data-sors]")
            await pg.click("#sheet [data-sors]"); assert "दोबारा दबाएँ" in await pg.inner_text("#sheet [data-sors]")
            await pg.click("#sheet [data-sors]"); await pg.wait_for_timeout(300)
            ids = await pg.evaluate("[...document.querySelectorAll('#sorRail [data-sor]')].map(b=>b.getAttribute('data-sor'))")
            assert ids == ["o1"], ids
            await pg.evaluate(JC, '#sorRail [data-sor="o1"]'); await pg.wait_for_selector("#sheet [data-sors]"); await pg.click("#sheet [data-sors]"); await pg.wait_for_timeout(300)
            assert not await pg.evaluate("document.documentElement.classList.contains('sor-on')"), "सब सेटल = पट्टी गायब"
            await pg.screenshot(path=f"{SHOTS}/or4-settled.png")
            await ctx.close()
        await b.close()
    bad = [e for e in errs if "Failed to load" not in e]
    assert not bad, bad
    print("✅ ऑनलाइन ऑर्डर पट्टी + पर्ची टेस्ट पास")

asyncio.run(main())
