"""177 MH कैंटीन — 🕵️ ऑडिट-2 (11-12-2026) के सुधारों की जाँच
1) गिनती: गिनते समय का ऐप-स्टॉक याद (बीच की बिक्री स्टॉक से न मिटे)  2) ₹500 ठीक पर भी पर्ची
3) उधार-रजिस्टर में साथी को सिर्फ़ अपने बिल  4) तम्बाकू कभी रसोई-टोकन पर नहीं  5) 🔥 Firebase पढ़ाई सिर्फ़ मालिक
6) सप्लायर को गल्ले से दिया = गल्ले के "होना चाहिए" में घटे  7) ऑडिटर कार्ड: गिनती-कमी, पिछली तारीख़ का ख़र्च, बंदी बिना "छोड़ा"
उपयोग: python3 tests/audit2.py <www फ़ोल्डर> <स्क्रीनशॉट फ़ोल्डर>"""
import asyncio, os, sys, threading, http.server, functools
from playwright.async_api import async_playwright

WWW, SHOTS = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2])
os.makedirs(SHOTS, exist_ok=True)
H = os.path.dirname(os.path.abspath(__file__))
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 8831), functools.partial(http.server.SimpleHTTPRequestHandler, directory=WWW))
srv.RequestHandlerClass.log_message = lambda *a: None
threading.Thread(target=srv.serve_forever, daemon=True).start()
MOCK = open(os.path.join(H, "mock-firebase.js"), encoding="utf8").read() + "\n" + open(os.path.join(H, "..", "node_modules/jsbarcode/dist/JsBarcode.all.min.js"), encoding="utf8").read()
errs = []


async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch()
        pg = await (await br.new_context(viewport={"width": 400, "height": 860}, service_workers="block")).new_page()
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.add_init_script("window.__MOCK__={};window.__USERS__={};if(window===window.top)localStorage.clear();")
        await pg.route("**/lib/vendor.js", lambda r: r.fulfill(body=MOCK, content_type="application/javascript"))
        await pg.route("**/config.js", lambda r: r.fulfill(body="window.SE_CONFIG={};", content_type="application/javascript"))
        await pg.goto("http://127.0.0.1:8831/index.html"); await pg.wait_for_timeout(1500)
        await pg.evaluate("S.isOwner=true;S.demo=true;S.uid='own';S.staff='विक्रम जी';S.billsDate=today()")

        # 1) 🔢 गिनती: 10 थे, 3 गिने, फिर 3 बिके (ऐप 7) → पूरी करें → सही स्टॉक 0 (पुराना तरीका 3 कर देता)
        r = await pg.evaluate("""(async()=>{let it=S.items.find(i=>i.track&&!i.packOf&&i.active!==false);if(!it){it=S.items.find(i=>!i.packOf);it.track=true}
          S.pstock[it.id]={qty:10};S.tab='stock';showTab();await new Promise(r=>setTimeout(r,200));
          document.querySelector('[data-skstart]').click();await new Promise(r=>setTimeout(r,200));
          SK.scanCount(it);SK.scanCount(it);SK.scanCount(it);
          S.pstock[it.id]={qty:7};
          for(let k=0;k<3&&SK.counting();k++){const b=document.querySelector('[data-ckdone]');if(b)b.click();await new Promise(r=>setTimeout(r,300))}
          const c=S.counts[0]||{};const l=(c.lines||[]).find(x=>x.id===it.id)||{};
          return {q:S.pstock[it.id].qty,sys:l.sys,now:l.now,diff:l.diff,open:SK.counting()}})()""")
        assert r["q"] == 0 and r["sys"] == 10 and r["now"] == 7 and r["diff"] == -7 and not r["open"], r
        await pg.screenshot(path=os.path.join(SHOTS, "audit2-count.png"))
        await pg.evaluate("closeSheet&&closeSheet()")

        # 2) 🧾 ₹500 ठीक पर भी पर्ची
        assert await pg.evaluate("SKP.need(500)===true&&SKP.need(499)===false")

        # 3) 📒 बिल-रजिस्टर: साथी को सिर्फ़ अपने उधार-बिल
        r = await pg.evaluate("""(()=>{const B=S.dayBills;const d=S.billsDate;
          S.dayBills=[{no:'L1',ts:Date.now(),date:d,by:'a',byName:'मुकेश',mode:'udhar',pay:{udhar:100},total:100,lines:[]},{no:'L2',ts:Date.now(),date:d,by:'b',byName:'मनोहर',mode:'udhar',pay:{udhar:50},total:50,lines:[]}];
          SKT.f.from=d;SKT.f.to=d;SKT.f.kind='all';SKT.f.who='';SKT.f.q='';
          const own=SKT.rows().length;S.isOwner=false;S.demo=false;S.uid='a';const sa=SKT.rows().map(x=>x.no);S.isOwner=true;S.demo=true;S.uid='own';S.dayBills=B;return {own,sa}})()""")
        assert r["own"] == 2 and r["sa"] == ["L1"], r

        # 4) 🔒 तम्बाकू कभी टोकन पर नहीं, भले मालिक ने चुना हो
        r = await pg.evaluate("""(()=>{const t={id:'tobx1',name:'GOLD FLAKE CIGARETTE',cat:'fast',sub:'tob',kot:true,active:true,sale:20};S.items.push(t);
          const v=SFF.isKot('tobx1');S.items.pop();return v})()""")
        assert r is False, r

        # 5) 🔥 Firebase पढ़ाई का बटन सिर्फ़ मालिक को
        r = await pg.evaluate("(()=>{const a=!!window.SDL_OWN;S.isOwner=false;S.demo=false;const b=!!window.SDL_OWN;const m=SMN.acts().some(x=>x.k==='sdl');S.isOwner=true;S.demo=true;return [a,b,m]})()")
        assert r == [True, False, False], r

        # 6) 💵 सप्लायर को गल्ले से ₹300 = गल्ला "होना चाहिए" 300 कम
        r = await pg.evaluate("""(()=>{const t=Date.now()+5;const a=SG.expAt(t+10).exp;S.supPay=S.supPay||[];
          S.supPay.push({id:'sp1',supId:'x',supName:'TEST',amt:300,mode:'galla',date:S.billsDate,ts:t});S.supPay.push({id:'tmp',supId:'x',supName:'TEST',amt:300,mode:'galla',date:S.billsDate,ts:t});
          const b=SG.expAt(t+10).exp;S.supPay=S.supPay.filter(x=>x.supName!=='TEST');return [a,b]})()""")
        assert round(r[0] - r[1]) == 300, r

        # 7) 🕵️ ऑडिटर कार्ड: गिनती में ₹ कमी + पिछली तारीख़ का ख़र्च
        r = await pg.evaluate("""(()=>{const d=S.billsDate,K=S.kharch,Cn=S.counts;S.repDate=d;
          S.counts=[{date:d,byName:'मुकेश',short:450,extra:0,nDiff:2}];
          const y=new Date();y.setDate(y.getDate()+1);S.kharch=[{what:'चाय',amt:60,mode:'cash',ts:y.getTime(),byName:'मनोहर'}];
          const R=SAU.rows(d);const h=SAU.html();S.kharch=K;S.counts=Cn;
          const m=R.find(x=>x.nm==='मुकेश')||{},n=R.find(x=>x.nm==='मनोहर')||{};return {cnt:m.cnt,amt:m.cntAmt,khd:n.khd,h:h.includes('गिनती-कमी')&&h.includes('पिछली तारीख़')}})()""")
        assert r["cnt"] == 1 and r["amt"] == 450 and r["khd"] == 1 and r["h"], r

        await br.close()
    bad = [e for e in errs if "firebase" not in e.lower()]
    assert not bad, bad
    print("✅ ऑडिट-2 जाँच पास")

asyncio.run(main())
