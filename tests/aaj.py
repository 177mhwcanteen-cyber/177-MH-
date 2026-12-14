"""📊 आज की रिपोर्ट (14-12-2026, विक्रम जी भाग 4): सिर्फ़ मालिक, 🔍 पॉपअप से, 2 इंच सादी पर्ची (नियम 15) + फ़ोन पर कार्ड/ग्राफ़
उपयोग: python3 tests/aaj.py <www फ़ोल्डर> <स्क्रीनशॉट फ़ोल्डर>"""
import asyncio, os, sys, json, threading, http.server, functools
from playwright.async_api import async_playwright
import datetime as _dt
def _daytime():
    """रात 10 के बाद/सुबह 8 से पहले टेस्ट चले तो ब्राउज़र की घड़ी आज दोपहर 3 बजे (गल्ला-याद/रिपोर्ट दिन के समय वाले हैं) — 12-12"""
    n=_dt.datetime.now();return n.replace(hour=15,minute=0,second=0,microsecond=0) if (n.hour<8 or n.hour>=22) else None

WWW, SHOTS = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2])
os.makedirs(SHOTS, exist_ok=True)
H = os.path.dirname(os.path.abspath(__file__))
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 8798), functools.partial(http.server.SimpleHTTPRequestHandler, directory=WWW))
srv.RequestHandlerClass.log_message = lambda *a: None
threading.Thread(target=srv.serve_forever, daemon=True).start()
MOCK = open(os.path.join(H, "mock-firebase.js"), encoding="utf8").read() + "\n" + open(os.path.join(H, "..", "node_modules/jsbarcode/dist/JsBarcode.all.min.js"), encoding="utf8").read()
errs = []


async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch()
        _cx = await br.new_context(viewport={"width": 400, "height": 860}, service_workers="block")
        if _daytime(): await _cx.clock.install(time=_daytime())
        pg = await _cx.new_page()
        pg.on("pageerror", lambda e: errs.append(str(e)))
        cons = []
        pg.on("console", lambda m: cons.append(m.type + ": " + m.text[:200]))
        await pg.add_init_script("window.__MOCK__={};window.__USERS__={};if(window===window.top)localStorage.clear();")
        await pg.route("**/lib/vendor.js", lambda r: r.fulfill(body=MOCK, content_type="application/javascript"))
        await pg.route("**/config.js", lambda r: r.fulfill(body="window.SE_CONFIG={};", content_type="application/javascript"))
        await pg.goto("http://127.0.0.1:8798/index.html"); await pg.wait_for_timeout(1500)
        await pg.evaluate("S.isOwner=true;S.demo=false;S.db=firebase.firestore();S.uid='own';S.staff='विक्रम जी';S.billsDate=today()")



        # 📊 14-12 (विक्रम जी, भाग 4): मालिक की आज की रिपोर्ट — 🔍 पॉपअप में, साथी को कभी नहीं
        r = await pg.evaluate("""async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));const o={},now=Date.now();
          const f=p=>S.items.find(p);const mk=(x)=>{S.items.push({unit:'pc',sale:100,active:true,...x});return x.id};
          /* सामान-सूची में न मिले तो नकली सामान (CI में सूची छोटी हो सकती है) */
          if(!f(i=>i.sub==='dryfruit'))mk({id:'t-dry',name:'KAJU W240 250G',cat:'grocery',sub:'dryfruit'});
          if(!f(i=>isTob(i)))mk({id:'t-tob',name:'GOLD FLAKE KINGS',cat:'grocery',sub:'tob',secret:'101'});
          if(!f(i=>billSeg({id:i.id})==='mithai'))mk({id:'t-mi',name:'KAJU KATLI',cat:'mithai',unit:'kg'});
          if(!f(i=>billSeg({id:i.id})==='shop'&&!isTob(i)&&i.sub!=='dryfruit'))mk({id:'t-ki',name:'TATA SALT 1KG',cat:'grocery',sub:'salt'});
          const dry=f(i=>i.sub==='dryfruit'),tob=f(i=>isTob(i)),mi=f(i=>billSeg({id:i.id})==='mithai'),ki=f(i=>billSeg({id:i.id})==='shop'&&!isTob(i)&&i.sub!=='dryfruit');
          o.have=[!!dry,!!tob,!!mi,!!ki];
          const L=(it,q,a)=>({id:it.id,name:it.name,qty:q,rate:a/q,amt:a,unit:it.unit||'pc'});
          S.dayBills=[{no:'L14-1',ts:now-3600e3,total:500,pay:{cash:500},lines:[L(dry,1,300),L(mi,1,200)]},
            {no:'L14-2',ts:now-1800e3,total:240,pay:{upi:240},disc:20,lines:[L(tob,2,140),L(ki,1,100)]},
            {no:'L14-3',ts:now-60e3,total:100,pay:{udhar:100},lines:[L(ki,1,100)]},
            {no:'L14-4',ts:now-50e3,total:999,cancelled:true,pay:{cash:999},lines:[L(ki,1,999)]}];
          const s=SAJ.sum(S.dayBills);o.s=[s.n,s.tot,s.cash,s.upi,s.ud,s.cat.dry,s.cat.tob,s.cat.mithai,s.cat.kirana];o.top=s.top.map(x=>x.a);
          /* मालिक: पॉपअप में बटन → शीट */
          S.isOwner=true;SBB.jpPop();await W(50);o.btnOwn=!!document.querySelector('[data-sbbjo="aj"]');
          document.querySelector('[data-sbbjo="aj"]').click();await W(600);
          const sh=document.querySelector('.saj-sh');o.sheet=!!sh;o.txt=sh?sh.innerText.replace(/\\s+/g,' ').slice(0,400):'';
          o.svg=!!document.querySelector('.saj-svg polyline');o.warn=document.querySelectorAll('.saj-w li').length;
          /* पर्ची: सादे अक्षर, कोई तस्वीर नहीं, CAN+ESC@ से शुरू */
          const R=SAJ.R,u8=SAJ.bytes(R),b=Array.from(u8);o.len=b.length;o.start=b.slice(0,3).join(',');
          const has=(seq)=>{for(let i=0;i+seq.length<=b.length;i++){if(seq.every((x,j)=>b[i+j]===x))return true}return false};
          o.raster=has([0x1d,0x76,0x30]);o.inv=has([0x1d,0x42,1]);o.esck=has([0x1b,0x2a]);
          const t=SAJ.text(R);o.t=t;o.tobName=t.includes(String(tob.name).slice(0,10).toUpperCase())||t.includes(String(tob.name).slice(0,10));o.misc=/Misc Item/.test(t);
          o.cats=/DRY FRUIT/.test(t)&&/SWEETS/.test(t)&&/TOBACCO/.test(t)&&/GROCERY/.test(t);o.galla=/Should be/.test(t)&&/Counted/.test(t);o.yest=/Yesterday/.test(t);
          closeSheet();
          /* साथी: बटन नहीं, शीट नहीं, छपाई नहीं */
          S.isOwner=false;SBB.jpPop();await W(50);o.btnSt=!!document.querySelector('[data-sbbjo="aj"]');closeSheet();
          await SAJ.open();await W(200);o.sheetSt=!!document.querySelector('.saj-sh');o.prSt=await SAJ.print();
          S.isOwner=true;S.dayBills=[];closeSheet();return o}""")
        print({k: v for k, v in r.items() if k != "t"}); print(r["t"])
        assert all(r["have"]), r["have"]
        assert r["s"] == [3, 840, 500, 240, 100, 300, 140, 200, 200], r["s"]
        assert r["top"][0] == 300, r["top"]
        assert r["btnOwn"] and r["sheet"] and r["svg"] and "आज की रिपोर्ट" in r["txt"] and r["warn"] >= 1, r
        assert r["start"] == "24,27,64" and not r["raster"] and not r["inv"] and not r["esck"], r
        assert r["len"] <= 2600, ("पर्ची बहुत बड़ी", r["len"])
        assert r["misc"] and not r["tobName"], "तम्बाकू का असली नाम पर्ची पर"
        assert r["cats"] and r["galla"] and r["yest"], r
        assert not r["btnSt"] and not r["sheetSt"] and r["prSt"] == "", "साथी को रिपोर्ट दिखी"
        await pg.evaluate("S.isOwner=true")
    srv.shutdown()
    assert not errs, errs
    print("✅ आज की रिपोर्ट टेस्ट पास")

asyncio.run(main())
