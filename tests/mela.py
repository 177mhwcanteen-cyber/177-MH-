"""🎪 मेला-मोड (se-mela.js, 30-12-2026) — चालू होते ही सिर्फ़ मेले के आइटम, बाकी सब छिपा; 🏪 दुकान का रास्ता; हिसाब; टोकन।
docs/मेला-मोड-प्रॉम्प्ट-30-12.txt · उपयोग: python3 tests/mela.py <dist की नकल> <स्क्रीनशॉट फ़ोल्डर>"""
import asyncio, os, sys, threading, http.server, functools
from playwright.async_api import async_playwright

WWW, SHOTS = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2])
os.makedirs(SHOTS, exist_ok=True)
H = os.path.dirname(os.path.abspath(__file__))
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 8797), functools.partial(http.server.SimpleHTTPRequestHandler, directory=WWW))
srv.RequestHandlerClass.log_message = lambda *a: None
threading.Thread(target=srv.serve_forever, daemon=True).start()
MOCK = open(os.path.join(H, "mock-firebase.js"), encoding="utf8").read() + "\n" + open(os.path.join(H, "..", "node_modules/jsbarcode/dist/JsBarcode.all.min.js"), encoding="utf8").read()
errs = []
ITEMS = [["m-pnr-dosa", "PANEER DOSA", "पनीर डोसा", 140], ["m-msl-dosa", "MASALA DOSA", "मसाला डोसा", 100], ["m-manch", "MANCHURIAN", "मंचूरियन", 90], ["m-pavbhaji", "PAV BHAJI", "पाव भाजी", 90],
         ["m27-pln-dosa", "PLAIN DOSA", "प्लेन डोसा", 80], ["m-burger", "AALOO TIKKI BURGER", "आलू टिक्की बर्गर", 60], ["m-chowmein", "CHOWMEIN", "चाउमीन", 70],
         ["m27-msl-chicken", "MASALA CHICKEN", "मसाला चिकन", 220], ["m27-pnr-btr", "PANEER BUTTER MASALA", "पनीर बटर मसाला", 190], ["m-btr-roti", "TANDOORI BUTTER ROTI", "तंदूरी बटर रोटी", 15]]
HIDE = "#sbar,#cats,#cats2,#modes,#smnBtn,#scanBtn,#xyBtn".split(",")


async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch()
        pg = await (await br.new_context(viewport={"width": 393, "height": 851}, service_workers="block")).new_page()
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.add_init_script("window.__MOCK__={};window.__USERS__={};if(window===window.top)localStorage.clear();")
        await pg.route("**/lib/vendor.js", lambda r: r.fulfill(body=MOCK, content_type="application/javascript"))
        await pg.route("**/config.js", lambda r: r.fulfill(body="window.SE_CONFIG={};", content_type="application/javascript"))
        await pg.route("**/raw.githubusercontent.com/**", lambda r: r.fulfill(status=404, body=""))
        await pg.route("**/api.github.com/**", lambda r: r.fulfill(status=404, body=""))
        await pg.goto("http://127.0.0.1:8797/index.html"); await pg.wait_for_timeout(1500)
        await pg.evaluate("""L=>{S.isOwner=true;S.demo=false;S.db=firebase.firestore();S.uid='own';S.staff='विक्रम जी';S.billsDate=today();S.dayBills=[];S.settings={};
          S.items=S.items.filter(i=>i.cat!=='mela');L.slice().reverse().forEach(([id,name,hi,sale],k)=>S.items.push({id,name,short:name,hi,sale,cat:'mela',unit:'pc',code:String(7100+k),active:true,ph:'x'}));
          S.items.push({id:'m-pnr-kadhai',name:'PANEER KADHAI',cat:'mela',unit:'pc',sale:190,active:false},{id:'zz-shop',name:'ZZ SHOP SOAP',cat:'daily',unit:'pc',sale:33,code:'5999',barcode:'8901234567894',active:true});
          S.cart=[];S.tab='bill';S.cat='all';showTab();renderCart();renderBill()}""", ITEMS)
        await pg.wait_for_timeout(400)
        assert await pg.locator("#mlBar").count() == 0 and await pg.locator("#sbar").is_visible(), "मेला बंद: दुकान वैसी ही"
        n0 = await pg.locator("#tabs button").count()

        # चालू: दो दबाव
        await pg.evaluate("SML.open()"); await pg.wait_for_timeout(200); await pg.screenshot(path=f"{SHOTS}/1-off-sheet.png")
        await pg.click("[data-ml=start]"); assert not await pg.evaluate("!!S.settings.melaOn"), "एक दबाव से नहीं"
        await pg.click("[data-ml=start]"); await pg.wait_for_timeout(500)
        assert await pg.evaluate("S.settings.melaOn===true&&S.settings.melaAt>1e12&&SML.on()")
        ids = await pg.evaluate("[...document.querySelectorAll('#grid [data-item]')].map(x=>x.dataset.item)")
        assert ids == [x[0] for x in ITEMS], ("बोर्ड के क्रम में सिर्फ़ 10", ids)
        for h in HIDE: assert await pg.locator(h).count() == 0 or not await pg.locator(h).first.is_visible(), h + " छिपे"
        assert await pg.evaluate("tabsList().map(x=>x[0]).join()") == "bill,bills"
        await pg.screenshot(path=f"{SHOTS}/2-on.png")

        for w in (360, 1280, 393):
            await pg.set_viewport_size({"width": w, "height": 851}); await pg.wait_for_timeout(250)
            z = await pg.evaluate("(()=>{const b=document.getElementById('mlBar');return [b.scrollWidth-b.clientWidth,document.documentElement.scrollWidth-innerWidth,Math.min(...[...b.querySelectorAll('button')].map(x=>x.getBoundingClientRect().height))]})()")
            assert z[0] <= 0 and z[1] <= 0 and z[2] >= 38, (w, z); await pg.screenshot(path=f"{SHOTS}/2-{w}.png")

        # बिल: टाइल → सही रेट; दुकान का सामान नहीं
        await pg.click('#grid [data-item="m-pnr-dosa"] .tile'); await pg.click('#grid [data-item="m-pnr-dosa"] .tile'); await pg.click('#grid [data-item="m-btr-roti"] .tile'); await pg.wait_for_timeout(300)
        c = await pg.evaluate("S.cart.map(l=>[l.id,l.qty,l.amt])"); assert sorted(c) == [["m-btr-roti", 1, 15], ["m-pnr-dosa", 2, 280]], c
        await pg.evaluate("handleScan('8901234567894')"); await pg.wait_for_timeout(300)
        assert await pg.evaluate("S.cart.length") == 2, "दुकान का स्कैन नहीं जुड़े"
        await pg.screenshot(path=f"{SHOTS}/3-cart.png")

        # बिल सच में बने (भुगतान की शीट से)
        await pg.evaluate("document.activeElement&&document.activeElement.blur()")
        await pg.click("#cartbtn"); await pg.wait_for_timeout(500); await pg.screenshot(path=f"{SHOTS}/4-pay.png")
        await pg.evaluate("(()=>{const b=document.querySelector('[data-pay=\"cash\"]');if(b)b.click()})()"); await pg.wait_for_timeout(200)
        await pg.evaluate("(document.querySelector('#sheet [data-save]')||{click:()=>saveBill()}).click()"); await pg.wait_for_timeout(1500); await pg.screenshot(path=f"{SHOTS}/4b-bill.png")
        b = await pg.evaluate("Object.values(__MOCK__['days/'+today()+'/bills']||{})")
        assert len(b) == 1 and b[0]["total"] == 295, b
        assert b[0].get("tok", 0) >= 1, ("बिल पर टोकन नंबर अपने-आप", b)
        q = await pg.evaluate("(()=>{S.dayBills=Object.values(__MOCK__['days/'+today()+'/bills']);const r=SML.calc(S.dayBills);return [r.amt,r.n,r.by['m-pnr-dosa'].q]})()"); assert q == [295, 1, 2], ("असली बिल हिसाब में", q)
        await pg.evaluate("closeSheet()")

        # 🏪 इसी फ़ोन पर दुकान → वापस मेला
        await pg.click("[data-ml=shop]"); await pg.wait_for_timeout(300)
        assert await pg.locator("#sbar").is_visible() and await pg.locator("#tabs button").count() == n0 and await pg.evaluate("S.settings.melaOn")
        await pg.evaluate("S.cart=[];handleScan('8901234567894')"); await pg.wait_for_timeout(400); assert await pg.evaluate("S.cart.some(l=>l.id==='zz-shop')"), "दुकान में स्कैन चले"
        await pg.screenshot(path=f"{SHOTS}/5-shop.png"); await pg.evaluate("S.cart=[];renderCart();closeSheet()")
        await pg.click("[data-ml=back]"); await pg.wait_for_timeout(300); assert not await pg.locator("#sbar").is_visible()

        # 📊 हिसाब: दो दिन, रद्द नहीं, दुकान का सामान नहीं, साथी को सिर्फ़ अपना
        r = await pg.evaluate("""()=>{const T=S.settings.melaAt,L=(id,q,a)=>({id,name:id,qty:q,amt:a});const B=[
          {no:'1',ts:T+1,by:'own',lines:[L('m-pnr-dosa',2,280)],pay:{cash:280}},{no:'1',ts:T+1,by:'own',lines:[L('m-pnr-dosa',2,280)],pay:{cash:280}},
          {no:'2',ts:T+864e5,by:'u2',lines:[L('m-burger',1,60),L('zz-shop',1,60)],pay:{upi:120}},{no:'3',ts:T+5,by:'u2',cancelled:true,lines:[L('m-burger',9,540)],pay:{cash:540}},{no:'4',ts:T-5,by:'u2',lines:[L('m-burger',1,60)],pay:{cash:60}}];
          const a=SML.calc(B);S.isOwner=false;S.uid='u2';const m=SML.calc(B);S.isOwner=true;S.uid='own';return [a.amt,a.cash,a.upi,a.n,a.by['m-burger'].q,m.amt,m.n]}""")
        assert r == [340, 280, 60, 2, 1, 60, 1], r
        await pg.click("[data-ml=rep]"); await pg.wait_for_timeout(600); await pg.screenshot(path=f"{SHOTS}/6-report.png"); await pg.evaluate("closeSheet()")

        # 🎟️ हर आइटम का अलग टोकन, अपने-आप (30-12 शाम): एक ही छपाई-काम, आइटम-वार जोड़, बोर्ड का क्रम, बाइट कम
        z = await pg.evaluate("""async()=>{const L=(id,q)=>{const i=item(id);return {id,name:i.name,qty:q,unit:'pc',rate:i.sale,amt:q*i.sale}};
          const b={no:'L30-9',date:today(),ts:Date.now(),tok:7,mode:'walk',total:1335,disc:0,byName:'x',lines:[L('m-btr-roti',10),L('m27-msl-chicken',4),L('m-pnr-dosa',3),L('m-btr-roti',5)]};
          const k={c:SE.canDirect,r:SE.rawPrint},C=[];SE.canDirect=()=>true;SE.rawPrint=async(a,d)=>{C.push(atob(d))};localStorage.setItem('se_prn','AA:BB');localStorage.setItem('se_prn_t','escpos');
          const o={...SRc.slimOpts(b,{date:'30-12-2026',fq}),kot:true};let err='';const pr=async x=>{C.length=0;try{await SE.printReceipt(x,o)}catch(e){err=String(e.message||e)}return C.slice()};
          const one=await pr(b),s=one[0]||'';const no=await pr({...b,no:'L30-10',tok:0,lines:b.lines.slice()});
          S.settings.melaKot=false;const off=await pr({...b,no:'L30-11'});S.settings.melaKot=true;
          const mix=await pr({...b,no:'L30-12',lines:[L('m-burger',1),{id:'ff-dosa-masala',name:'MASALA DOSA',qty:1,unit:'pc',rate:100,amt:100}]});
          const cv=SRc.kot(b,o,384),sh=SE.receiptCanvas(b,o,384);SE.canDirect=k.c;SE.rawPrint=k.r;localStorage.removeItem('se_prn');localStorage.removeItem('se_prn_t');const n=x=>(String(x[0]).match(/TOKEN #07/g)||[]).length;
          const f=SML.tokList(b).map(x=>x.hi+' × '+x.qty);return {err,jobs:one.length,n:n(one),nNo:n(no),nOff:n(off),nMix:n(mix),kit:String(mix[0]).includes('KITCHEN TOKEN'),kitOne:s.includes('KITCHEN TOKEN'),bytes:s.length-String(off[0]).length,inv:s.includes('\x1dB\x01'),parts:['1/3','2/3','3/3'].every(t=>s.includes(t)),f,pv:sh.toDataURL()}}""")
        import base64; open(f"{SHOTS}/8-tokens.png", "wb").write(base64.b64decode(z.pop("pv").split(",")[1])); print("tokens", z)
        assert z["f"] == ["पनीर डोसा × 3", "मसाला चिकन × 4", "तंदूरी बटर रोटी × 15"], z
        assert not z["err"] and z["jobs"] == 1 and z["n"] == 3 and z["nNo"] == 0 and z["nOff"] == 0 and z["nMix"] == 1 and z["kit"] and not z["kitOne"] and not z["inv"] and z["parts"] and z["bytes"] < 25500, z
        await pg.evaluate("SML.open()"); await pg.wait_for_timeout(200); await pg.screenshot(path=f"{SHOTS}/7-on-sheet.png")
        await pg.click("[data-ml=kot]"); await pg.wait_for_timeout(200); assert not await pg.evaluate("SFF.isKot({id:'m-pnr-dosa'})")
        await pg.click("[data-ml=kot]"); assert await pg.evaluate("SFF.isKot({id:'m-pnr-dosa'})&&!SFF.isKot({id:'zz-shop'})")
        assert await pg.evaluate("(()=>{const n=S.dayBills.length;const b=SML.sample();return b.lines.length===3&&SML.tokList(b).length===3&&S.dayBills.length===n})()")
        await pg.evaluate("closeSheet()")

        # साथी: बंद का बटन नहीं, दुकान और हिसाब हैं
        await pg.evaluate("S.isOwner=false;renderBill()"); await pg.wait_for_timeout(200)
        assert await pg.locator("[data-ml=open]").count() == 0 and await pg.locator("[data-ml=shop]").count() == 1
        await pg.evaluate("SML.stop()"); assert await pg.evaluate("S.settings.melaOn"), "साथी बंद न कर सके"
        # ग्राहक-पेज पर मेले के नए आइटम नहीं
        assert await pg.evaluate("!SON.list().some(i=>/^m27-/.test(i.id))")
        # आइटम न हों तो मोड नहीं (ख़ाली स्क्रीन कभी नहीं)
        assert await pg.evaluate("(()=>{const K=S.items;S.items=K.filter(i=>i.cat!=='mela');const x=SML.on();S.items=K;return !x})()")

        # बंद → सब वापस
        await pg.evaluate("S.isOwner=true;renderBill();SML.open()"); await pg.wait_for_timeout(200); await pg.click("[data-ml=stop]"); await pg.click("[data-ml=stop]"); await pg.wait_for_timeout(400)
        assert await pg.locator("#sbar").is_visible() and await pg.locator("#mlBar").count() == 0 and await pg.locator("#tabs button").count() == n0
        assert await pg.locator('#grid [data-item^="m-"]').count() == 0, "बंद: मेला-आइटम दुकान में नहीं"
        # 02-01-2027: ख़त्म मेला अपने-आप बंद + मालिक का फ़ोन सर्वर पर भी; हिसाब सिर्फ़ उसी मेले का; नया मेला फिर चले
        v = await pg.evaluate("""async()=>{const O=SML.OVER;SML._nw=0;S.settings={melaOn:true,melaAt:O.at,melaKot:true};renderBill();await new Promise(r=>setTimeout(r,200));
          const m=(await S.db.doc('settings/main').get()).data()||{},L=(ts,no)=>({no,ts,by:'own',lines:[{id:'m-burger',name:'B',qty:1,amt:60}],pay:{upi:60}});
          const c=SML.calc([L(O.at+5,'a'),L(O.end+9e6,'b')]);SML.open();const last=!!document.querySelector('[data-ml=last]');closeSheet();
          const off=[S.settings.melaOn,SML.on(),m.melaOn,m.melaEnd===O.end,c.n,last];S.isOwner=false;S.settings={melaOn:true,melaAt:O.at};SML.tick();off.push(S.settings.melaOn);S.isOwner=true;
          SML.start();await new Promise(r=>setTimeout(r,200));off.push(SML.on());SML.stop();return off}""")
        assert v == [False, False, False, True, 1, True, False, True], v
        assert not errs, errs
        print("✅ मेला-मोड टेस्ट पास")


asyncio.run(main())
