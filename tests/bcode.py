"""177 MH कैंटीन — 🏷️ बारकोड पहरा की जाँच (डेमो):
बिना कंपनी बारकोड वाले सामान की सूची (बड़ी फोटो, स्टॉक) · लेबल लिस्ट में (स्टॉक जितने, छूट = MRP कटा) · "✅ लग गया" + स्कैन = पक्का ·
बिलिंग में दुकान-लेबल स्कैन = अपने-आप पक्का · पैकेट का बारकोड स्कैन = जुड़ जाए · स्कैन/हाथ की गिनती · हिसाब (छूट, हाथ से) · AI सुझाव · नया सामान।
उपयोग: python3 tests/bcode.py <www फ़ोल्डर> <स्क्रीनशॉट फ़ोल्डर>"""
import asyncio, os, sys, threading, http.server, functools
from playwright.async_api import async_playwright

WWW, SHOTS = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2])
os.makedirs(SHOTS, exist_ok=True)
H = os.path.dirname(os.path.abspath(__file__))
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 8773), functools.partial(http.server.SimpleHTTPRequestHandler, directory=WWW))
srv.RequestHandlerClass.log_message = lambda *a: None
threading.Thread(target=srv.serve_forever, daemon=True).start()
MOCK = open(os.path.join(H, "mock-firebase.js"), encoding="utf8").read() + "\n" + open(os.path.join(H, "..", "node_modules/jsbarcode/dist/JsBarcode.all.min.js"), encoding="utf8").read()
errs = []


def ean(s12):
    t = sum(int(c) * (3 if i % 2 else 1) for i, c in enumerate(s12)); return s12 + str((10 - t % 10) % 10)


CO, HINT = ean("890600000001"), ean("890172513397")


async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch()
        ctx = await br.new_context(viewport={"width": 400, "height": 860}, service_workers="block")
        pg = await ctx.new_page()
        pg.on("pageerror", lambda e: errs.append(str(e)+" @ "+str(e.stack)[:400]))
        pg.on("console", lambda m: m.type == "error" and "Failed to load resource" not in m.text and errs.append(m.text))
        await pg.add_init_script("window.__MOCK__={};window.__USERS__={};if(window===window.top)localStorage.clear();")
        await pg.route("**/lib/vendor.js", lambda r: r.fulfill(body=MOCK, content_type="application/javascript"))
        await pg.route("**/config.js", lambda r: r.fulfill(body="window.SE_CONFIG={};", content_type="application/javascript"))
        await pg.goto("http://127.0.0.1:8773/index.html"); await pg.wait_for_timeout(1500)
        await pg.evaluate("S.isOwner=true")
        # A, B, C, D: बिना कंपनी बारकोड · E: कंपनी बारकोड + छूट
        ids = await pg.evaluate("""()=>{const L=S.items.filter(i=>i.active!==false&&!i.virtual&&(i.unit==='pc')&&!['fast','mela'].includes(mcat(i))&&i.id!=='xyz').slice(0,6);
          L.forEach((i,k)=>{delete i.bcOk;delete i.bcAI;delete i.bcHint;delete i.noLbl;i.sale=i.sale>0?i.sale:50;i.code=i.code||String(7100+k);
            i.barcode=k!==4?ean13('2000000'+String(i.code).padStart(4,'0').slice(-4)+'0'):'"""+CO+"""';i.track=true;S.pstock[i.id]={qty:[12,3,7,0,9,4][k]}});
          L[0].mrp=L[0].sale+10;L[4].mrp=L[4].sale+5;return L.map(i=>i.id)}""")
        A, B, C, D, E, F = ids
        L = await pg.evaluate("SBC.list().map(i=>i.id)")
        assert all(x in L for x in (A, B, C, D, F)) and E not in L, L
        print("बारकोड चाहिए:", len(L))
        # सूची — बड़ी फोटो, स्टॉक
        await pg.evaluate("SBC.open()"); await pg.wait_for_timeout(500)
        c = await pg.query_selector(f'.sbc-c[data-sbcid="{A}"]'); assert c, "A का कार्ड"
        box = await (await c.query_selector(".sbc-ph .tile")).bounding_box(); assert box["height"] >= 100 and box["width"] >= 120, box
        t = await c.inner_text(); assert "12" in t and "स्टॉक" in t and "छूट" in t, t
        await pg.screenshot(path=f"{SHOTS}/b1-list.png")
        # 📄 20-11: A4 सूची — नाम, कोड, रैक, स्टॉक
        await pg.evaluate("window.__a4=null;SE._pa=SE.printA4;SE.printA4=async(t,h)=>{window.__a4=[t,h]}")
        await pg.click("[data-sbca4]"); await pg.wait_for_timeout(300)
        a4 = await pg.evaluate("window.__a4"); await pg.evaluate("SE.printA4=SE._pa")
        assert a4 and "सामान" in a4[0] and "<table>" in a4[1] and "📍 रैक" in a4[1] and "☐" in a4[1] and "कोड" in a4[1], (a4 or ["",""])[0]
        open(f"{SHOTS}/b1-a4.html","w").write(a4[1])
        # 📲 29-11: WhatsApp सूची — नया ऊपर, #कोड, लेबल = स्टॉक
        await pg.evaluate("window.__wa=null;SE._wa0=SE.wa;SE.wa=(p,t)=>{window.__wa=t;return true}")
        await pg.click("[data-sbcwa]"); await pg.wait_for_timeout(200)
        wa = await pg.evaluate("window.__wa"); await pg.evaluate("SE.wa=SE._wa0")
        assert wa and "1. #" in wa and "लेबल" in wa and "12 लेबल" in wa, wa
        # 🧾 01-12: वही सूची 2 इंच प्रिंटर पर (प्रिंटर हो तो सीधी छपाई, नहीं तो झलक)
        h = await pg.evaluate("SBC.slipCanvas().height"); assert h > 250, h
        await pg.evaluate("(()=>{const c=SBC.slipCanvas();c.id='slipShot';c.style.cssText='position:fixed;left:0;top:0;z-index:99999;border:1px solid #000';document.body.appendChild(c)})()")
        await pg.locator("#slipShot").screenshot(path=f"{SHOTS}/b1b-slip.png"); await pg.evaluate("document.getElementById('slipShot').remove()")
        await pg.evaluate("window.__raw=null;SE._cd=SE.canDirect;SE._rp=SE.rawPrint;SE.canDirect=()=>true;localStorage.setItem('se_prn','AA');SE.rawPrint=async(a,d)=>{window.__raw=d.length;return true};0")
        await pg.evaluate("localStorage.removeItem('sbc_slip');localStorage.removeItem('sbc_slog');SBC.SLIP_N=6;window.__rawN=0;const _r=SE.rawPrint;SE.rawPrint=async(a,d)=>{window.__rawN++;return _r(a,d)};0")
        tot = await pg.evaluate("SBC.slipList().length"); assert tot >= 8, tot
        # 🧾 दबाते ही पन्ना खुले: कुल / छपे / बाकी, अगली पर्ची क्रम 1–6, झलक
        await pg.click("[data-sbcslip]"); await pg.wait_for_timeout(500)
        t = await pg.inner_text("#sbcSheet .slp"); assert "अगली पर्ची: क्रम 1–6" in t and "बाकी" in t, t[:300]
        assert await pg.evaluate("document.getElementById('slpPrev').height") > 300 and await pg.evaluate("window.__rawN") == 0
        await pg.screenshot(path=f"{SHOTS}/b1d-slip-panel.png")
        await pg.click("[data-sbcslipgo]"); await pg.wait_for_timeout(600)
        assert await pg.evaluate("window.__rawN") == 1 and (await pg.evaluate("window.__raw") or 0) > 1000
        t = await pg.inner_text("#sbcSheet .slp"); assert "अगली पर्ची: क्रम 7–" in t and "छप चुकी पर्चियाँ (1)" in t, t[:400]
        while "अगली पर्ची: क्रम" in await pg.inner_text("#sbcSheet .slp"):
            await pg.click("[data-sbcslipgo]"); await pg.wait_for_timeout(500)
        assert "सब सामान पर्ची में छप चुके" in await pg.inner_text("#sbcSheet .slp")
        n0 = await pg.evaluate("window.__rawN")
        await pg.click("[data-sbcslipre]"); await pg.wait_for_timeout(200); await pg.click("[data-sbcslipre]"); await pg.wait_for_timeout(200)
        assert await pg.evaluate("window.__rawN") == n0, "दोबारा बिना 3 बार नहीं"
        await pg.click("[data-sbcslipre]"); await pg.wait_for_timeout(400)
        assert await pg.evaluate("window.__rawN") == n0 + 1, "3 बार पर दोबारा"
        await pg.click("[data-sbcslipback]"); await pg.wait_for_timeout(300); assert await pg.locator("#sbcSheet .slp").count() == 0
        await pg.evaluate("(()=>{const F=SBC.slipList();const c=SBC.slipCanvas(F.slice(6,12),F,{left:3});c.id='slipShot';c.style.cssText='position:fixed;left:0;top:0;z-index:99999;border:1px solid #000';document.body.appendChild(c)})()")
        await pg.locator("#slipShot").screenshot(path=f"{SHOTS}/b1c-slip-batch2.png"); await pg.evaluate("document.getElementById('slipShot').remove();SBC.SLIP_N=20")
        await pg.evaluate("SE.canDirect=SE._cd;SE.rawPrint=SE._rp;localStorage.removeItem('se_prn')")
        # 🏷️ 12 लेबल (स्टॉक जितने) + MRP चालू
        await pg.click(f'.sbc-c[data-sbcid="{A}"] [data-sbcadd]')
        q = await pg.evaluate(f"SL.list().find(r=>r.id==='{A}')"); assert q and q["n"] == 12 and q.get("mrp"), q
        assert await pg.evaluate(f"SL.dataOf(item('{A}'),SL.list().find(r=>r.id==='{A}')).mrpOn")
        # ✅ लग गया → गलत स्कैन पर नहीं, सही स्कैन पर पक्का
        await pg.click(f'.sbc-c[data-sbcid="{A}"] [data-sbcok]'); await pg.wait_for_timeout(200)
        assert await pg.query_selector(f'.sbc-c[data-sbcid="{A}"] .sbc-arm')
        await pg.evaluate(f"handleScan(SBC.ownCodes(item('{B}'))[0])"); await pg.wait_for_timeout(200)
        assert not await pg.evaluate(f"!!item('{A}').bcOk"), "दूसरे का लेबल = पक्का नहीं"
        await pg.evaluate(f"handleScan(SBC.ownCodes(item('{A}'))[0])"); await pg.wait_for_timeout(400)
        ok = await pg.evaluate(f"item('{A}').bcOk"); assert ok and ok["how"] == "scan", ok
        assert A not in await pg.evaluate("SBC.list().map(i=>i.id)")
        # 📷 कंपनी बारकोड है → पैकेट स्कैन = जुड़ जाए (पुराना बारकोड भी रहे)
        old = await pg.evaluate(f"item('{C}').barcode")
        await pg.click(f'.sbc-c[data-sbcid="{C}"] [data-sbcatt]'); await pg.wait_for_timeout(200)
        await pg.evaluate("handleScan('" + ean("890600000002") + "')"); await pg.wait_for_timeout(400)
        bc = await pg.evaluate(f"item('{C}').barcode"); assert bc.startswith(old + ",") and bc.endswith(ean("890600000002")), bc
        assert C not in await pg.evaluate("SBC.list().map(i=>i.id)")
        # 🤖 AI (नकली जवाब): D = कंपनी पैकेट + सुझाव → "AI वाला लगाएँ"
        await pg.evaluate("""([D,H])=>{SE.aiReady=()=>true;SE.ai=async p=>({ok:true,r:(p.items||[]).map(x=>({id:x.id,k:x.id===D?'pack':'loose',ean:x.id===D?H:'123'}))})}""", [D, HINT])
        await pg.click("[data-sbcai]"); await pg.wait_for_timeout(600)
        d = await pg.evaluate(f"({{k:item('{D}').bcAI,h:item('{D}').bcHint,b:item('{B}').bcAI,bh:item('{B}').bcHint||''}})"); assert d == {"k": "pack", "h": HINT, "b": "loose", "bh": ""}, d
        assert "कंपनी पैकेट" in await pg.inner_text("#sbcSheet")
        await pg.screenshot(path=f"{SHOTS}/b2-ai.png")
        await pg.click(f'.sbc-c[data-sbcid="{D}"] [data-sbchint]'); await pg.wait_for_timeout(300)
        assert HINT in await pg.evaluate(f"item('{D}').barcode")
        await pg.evaluate("closeSheet()")
        # बिलिंग: B का दुकान-लेबल स्कैन = बिल में + अपने-आप पक्का + sc
        await pg.evaluate("S.tab='bill';showTab()"); await pg.wait_for_timeout(200)
        await pg.evaluate(f"handleScan(SBC.ownCodes(item('{B}'))[0])"); await pg.wait_for_timeout(400)
        assert await pg.evaluate(f"item('{B}').bcOk.how") == "scan"
        assert await pg.evaluate(f"S.cart.find(l=>l.id==='{B}').sc") == 1
        # स्कैन/हाथ की गिनती
        await pg.evaluate(f"SBC.onBill([{{id:'{E}',unit:'pc',qty:3,sc:1}},{{id:'{E}',unit:'pc',qty:2}},{{id:'{B}',unit:'pc',qty:1,sc:1}}])")
        m = await pg.evaluate("SBC.mem[today()]"); assert m[f"s_{E}"] == 1 and m[f"t_{E}"] == 4 and m[f"s_{B}"] == 1, m
        # 📊 हिसाब
        await pg.evaluate("SBC.open('rep')"); await pg.wait_for_timeout(600)
        t = await pg.inner_text("#sbcSheet")
        assert "छूट वाले सामान" in t and "हाथ से जोड़े" in t and "स्कैन से" in t, t[:400]
        await pg.screenshot(path=f"{SHOTS}/b3-rep.png", full_page=True)
        await pg.click('[data-sbcadd][data-mrp]'); assert await pg.evaluate("SL.list().length") >= 1
        await pg.evaluate("closeSheet()")
        # नया सामान (बारकोड खाली) → पॉपअप
        await pg.evaluate(f"SBC.onNew('{F}')"); await pg.wait_for_timeout(300)
        assert await pg.query_selector("[data-nwatt]") and await pg.query_selector("#sbcSheet .sbc-ph .tile")
        await pg.screenshot(path=f"{SHOTS}/b4-new.png")
        await pg.click("[data-nwlbl]"); await pg.wait_for_timeout(200)
        assert not await pg.query_selector("#sbcSheet")
        # 🏷️ टैब पट्टी, ⚙️ कार्ड
        await pg.evaluate("S.tab='label';showTab()"); await pg.wait_for_timeout(300)
        assert await pg.query_selector("#p-label .sbc-bar")
        await pg.evaluate("S.tab='set';showTab()"); await pg.wait_for_selector("#sbcCard")
        # 🔗 दुकान का लेबल लग चुका, फिर कंपनी का बारकोड मिला → दोनों बारकोड से वही सामान (09-11-2026, 555 चाय वाला मामला)
        await pg.evaluate("closeSheet&&closeSheet()")
        own_id = await pg.evaluate("""(()=>{const i=S.items.find(i=>!i.virtual&&i.active!==false&&isPc(i.unit)&&!isTob(i));i.barcode='2000000107509';i.short='555 TOOFAN CHAI 250G';SL.markDone([{id:i.id,n:8}]);return i.id})()""")
        await pg.evaluate("handleScan('8939119455734')"); await pg.wait_for_timeout(300)
        assert await pg.locator(f'#nbHits [data-nbpick="{own_id}"]').count() == 1, "लेबल छपा सामान ऊपर दिखे"
        await pg.fill("#nbFind", "toofan"); await pg.wait_for_timeout(100)
        await pg.click(f'#nbHits [data-nbpick="{own_id}"]'); await pg.wait_for_timeout(300)
        assert await pg.evaluate(f"item('{own_id}').barcode") == "2000000107509,8939119455734"
        assert await pg.evaluate(f"[findByCode('8939119455734').id,findByCode('2000000107509').id]") == [own_id, own_id]
        assert await pg.evaluate(f"SF.itemCode(item('{own_id}'))") == "2000000107509", "लेबल पर दुकान वाला ही छपे"
        # ⚠️ एक कंपनी-बारकोड दो सामान पर → स्कैन पर "कौन सा?" पूछे, लेबल पर अपना कोड
        await pg.evaluate("closeSheet&&closeSheet()")
        ids = await pg.evaluate("""(()=>{const a=S.items.filter(i=>!i.virtual&&i.active!==false&&isPc(i.unit)&&!isTob(i)&&priceOf(i)>0).slice(1,3);a[0].barcode='8901111222233';S.settings.dupc={'8901111222233':[a[0].id,a[1].id]};return a.map(i=>i.id)})()""")
        await pg.evaluate("S.cart=[];S.tab='bill';showTab()")
        await pg.evaluate("handleScan('8901111222233')"); await pg.wait_for_timeout(300)
        assert await pg.locator("#sheet [data-dupk]").count() == 2, "दोनों सामान पूछे"
        await pg.click(f'#sheet [data-dupk="{ids[1]}"]'); await pg.wait_for_timeout(300)
        assert await pg.evaluate(f"S.cart.some(l=>l.id==='{ids[1]}')"), "चुना सामान बिल में"
        assert await pg.evaluate("findByCode('8901111222233')") is None
        assert await pg.evaluate(f"SF.itemCode(item('{ids[0]}'))") != "8901111222233", "लेबल पर अपना कोड"
        # ✏️ भाव बदलने का मोड: स्कैन = भाव की शीट, बिल में नहीं जुड़े
        await pg.evaluate("closeSheet&&closeSheet()")
        await pg.evaluate(f"item('{ids[1]}').barcode='8901111222240';S.cart=[];S.rateMode=true;renderBill()")
        await pg.evaluate("handleScan('8901111222240')"); await pg.wait_for_timeout(300)
        assert await pg.locator("#sheet #rnIn").count() == 1, "भाव की शीट खुले"
        assert await pg.evaluate("S.cart.length") == 0, "भाव-मोड में स्कैन से बिल न बने"
        await pg.evaluate("closeSheet();S.rateMode=false;renderBill()")
        # 🧪 मोड × रास्ता: भाव-मोड / लेबल-मोड / माल आया में कोई भी रास्ता बिल न बनाए
        it1 = ids[1]
        code1 = await pg.evaluate(f"item('{it1}').code||''")
        async def reset():
            await pg.evaluate("closeSheet&&closeSheet();S.cart=[];S.rateMode=false;S.lblMode=false;S.scanIn=false;SL.clear();S.tab='bill';showTab()")
        # भाव-मोड: खोज + Enter
        if code1:
            await reset(); await pg.evaluate("S.rateMode=true;renderBill()")
            await pg.fill("#q", code1); await pg.press("#q", "Enter"); await pg.wait_for_timeout(300)
            assert await pg.evaluate("S.cart.length") == 0, "भाव-मोड: खोज-Enter से बिल न बने"
        # भाव-मोड: दोहरा कंपनी-बारकोड → चुनो → भाव की शीट
        await reset(); await pg.evaluate("S.rateMode=true;renderBill()")
        await pg.evaluate("handleScan('8901111222233')"); await pg.wait_for_timeout(300)
        await pg.click(f'#sheet [data-dupk="{it1}"]'); await pg.wait_for_timeout(300)
        assert await pg.locator("#sheet #rnIn").count() == 1 and await pg.evaluate("S.cart.length") == 0, "भाव-मोड: दोहरा कोड"
        # लेबल-मोड: स्कैन, दोहरा कोड, खोज-Enter → लेबल +1, बिल नहीं
        await reset(); await pg.evaluate("S.lblMode=true;renderBill()")
        await pg.evaluate("handleScan('8901111222240')"); await pg.wait_for_timeout(300)
        await pg.evaluate("handleScan('8901111222233')"); await pg.wait_for_timeout(300)
        await pg.click(f'#sheet [data-dupk="{it1}"]'); await pg.wait_for_timeout(300)
        if code1:
            await pg.fill("#q", code1); await pg.press("#q", "Enter"); await pg.wait_for_timeout(300)
        n = await pg.evaluate("SL.count()")
        assert n >= 2 and await pg.evaluate("S.cart.length") == 0, f"लेबल-मोड: लेबल {n}, बिल न बने"
        # माल आया (scanIn): दोहरा कोड → चुनो → स्टॉक +1, बिल नहीं
        await reset()
        before = await pg.evaluate(f"+(S.pstock['{it1}']?.qty||0)")
        await pg.evaluate("S.tab='day';showTab();S.scanIn=true")
        await pg.evaluate("handleScan('8901111222233')"); await pg.wait_for_timeout(300)
        await pg.click(f'#sheet [data-dupk="{it1}"]'); await pg.wait_for_timeout(600)
        after = await pg.evaluate(f"+(S.pstock['{it1}']?.qty||0)")
        assert after == before + 1 and await pg.evaluate("S.cart.length") == 0, f"माल आया: {before}->{after}"
        # सामान्य: दोहरा कोड → चुनो → बिल में
        await reset()
        await pg.evaluate("handleScan('8901111222233')"); await pg.wait_for_timeout(300)
        await pg.click(f'#sheet [data-dupk="{it1}"]'); await pg.wait_for_timeout(300)
        assert await pg.evaluate(f"S.cart.some(l=>l.id==='{it1}')"), "सामान्य: बिल में जुड़े"
        await reset()
        print("मोड × रास्ता ok")
        # 12-12: दूर पड़ा / चौखटे से बाहर का बारकोड न जुड़े
        nr = await pg.evaluate("""()=>{const z={x0:100,y0:100,x1:300,y1:250,W:400};
          const B=(x,y,w,h)=>({rawValue:'8901',boundingBox:{x,y,width:w,height:h}});
          const C=(x,y,w,h)=>({rawValue:'8901',cornerPoints:[[x,y],[x+w,y],[x+w,y+h],[x,y+h]]});
          const dp=SE.boxCss(C(400,400,200,80),2);
          return {mid:SE.scanNear(B(150,150,100,40),z),small:SE.scanNear(B(180,160,16,8),z),out:SE.scanNear(B(320,300,60,30),z),
            big:SE.scanNear(B(250,240,150,60),z),cp:SE.scanNear(C(150,150,100,40),z),nobox:SE.scanNear({rawValue:'1'},z),
            css:[dp.boundingBox.x,dp.boundingBox.width],pick:SE.pickCenter([B(10,10,60,30),B(180,160,60,30)],200,175).boundingBox.x}}""")
        print("पास-दूर:", nr)
        assert nr["mid"] and nr["cp"] and nr["big"] and nr["nobox"], nr
        assert not nr["small"] and not nr["out"], nr
        assert nr["css"] == [200, 100] and nr["pick"] == 180, nr
        await pg.evaluate("localStorage.setItem('se_scfar','1')")
        assert await pg.evaluate("SE.scanNear({boundingBox:{x:0,y:0,width:5,height:2}},{x0:100,y0:100,x1:300,y1:250,W:400})"), "पहरा बंद"
        await pg.evaluate("localStorage.removeItem('se_scfar')")
        await br.close()
    assert not errs, errs
    print("✅ बारकोड-पहरा टेस्ट पास")

asyncio.run(main())
