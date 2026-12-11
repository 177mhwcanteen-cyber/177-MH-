"""177 MH कैंटीन — विक्रम जी के फ़ैसले (11-12-2026) की जाँच
6) साथी की गिनती में ₹200 या 5 पीस से बड़ा फ़र्क = मालिक की मंज़ूरी तक स्टॉक नहीं बदले
7) सेटल-शीट में पहले से कुछ चुना नहीं — नकद/UPI/उधार ख़ुद चुनना
8) साथी की छूट 5% या ₹50 (जो कम) तक, उससे ऊपर बिल नहीं बनता
9) साथी की ₹200+ नकद वापसी = मालिक की मंज़ूरी तक न गल्ले में घटे, न स्टॉक में लौटे
11) "पैसा निकाला" में किसे दिया ज़रूरी   12) बंदी पर "कल के लिए छोड़ा" ज़रूरी   15) XYZ का मुनाफ़ा 0
उपयोग: python3 tests/faisle.py <www फ़ोल्डर> <स्क्रीनशॉट फ़ोल्डर>"""
import asyncio, os, sys, threading, http.server, functools
from playwright.async_api import async_playwright

WWW, SHOTS = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2])
os.makedirs(SHOTS, exist_ok=True)
H = os.path.dirname(os.path.abspath(__file__))
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 8832), functools.partial(http.server.SimpleHTTPRequestHandler, directory=WWW))
srv.RequestHandlerClass.log_message = lambda *a: None
threading.Thread(target=srv.serve_forever, daemon=True).start()
MOCK = open(os.path.join(H, "mock-firebase.js"), encoding="utf8").read() + "\n" + open(os.path.join(H, "..", "node_modules/jsbarcode/dist/JsBarcode.all.min.js"), encoding="utf8").read()
errs = []
W = "new Promise(r=>setTimeout(r,250))"


async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch()
        pg = await (await br.new_context(viewport={"width": 400, "height": 860}, service_workers="block")).new_page()
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.add_init_script("window.__MOCK__={};window.__USERS__={};if(window===window.top)localStorage.clear();")
        await pg.route("**/lib/vendor.js", lambda r: r.fulfill(body=MOCK, content_type="application/javascript"))
        await pg.route("**/config.js", lambda r: r.fulfill(body="window.SE_CONFIG={};", content_type="application/javascript"))
        await pg.goto("http://127.0.0.1:8832/index.html"); await pg.wait_for_timeout(1500)
        await pg.evaluate("S.isOwner=true;S.demo=true;S.uid='own';S.staff='विक्रम जी';S.billsDate=today()")

        # 15) XYZ का मुनाफ़ा 0, बाकी सामान का मुनाफ़ा वैसा ही
        r = await pg.evaluate("""(()=>{const b={no:'X1',date:today(),mode:'cash',total:600,disc:0,lines:[{id:'xyz',name:'XYZ',qty:1,rate:500,amt:500,cost:0},{id:'zz',name:'T',qty:1,rate:100,amt:100,cost:80}]};
          return SF.billProfit(b).p})()""")
        assert r == 20, r

        # 8) छूट की सीमा: 5% या ₹50, जो कम
        r = await pg.evaluate("""(()=>{const L=q=>[{id:'a1',qty:1,board:1000,rate:q}];
          return [SB.discCap(L(960),0,'cash'),SB.discCap(L(940),0,'cash'),SB.discCap([{id:'a2',qty:2,board:100,rate:100}],15,'cash'),SB.discCap(L(500),0,'inst'),SB.discCap([{id:'xyz',qty:1,board:300,rate:100}],0,'cash')]})()""")
        assert r[0]["cap"] == 50 and not r[0]["over"], r[0]
        assert r[1]["disc"] == 60 and r[1]["over"], r[1]
        assert r[2]["cap"] == 10 and r[2]["over"], r[2]
        assert not r[3]["over"] and not r[4]["over"], r
        # साथी: सीमा से ऊपर बिल नहीं बनता; मालिक: बनता (discBlock false)
        r = await pg.evaluate("""(()=>{const it=S.items.find(i=>i.active!==false&&!i.packOf&&+i.sale>0);const b=+it.sale;
          const ln=[{id:it.id,qty:10,board:b,rate:b*0.8}];const own=SB.discBlock(ln,0,'cash');
          S.isOwner=false;S.uid='u2';const sa=SB.discBlock(ln,0,'cash');const sa2=SB.discBlock([{id:it.id,qty:1,board:b,rate:b}],0,'cash');
          const tst=document.getElementById('toast').textContent;
          S.cart=ln.map(l=>({...l,name:it.name,unit:it.unit||'pc',amt:l.qty*l.rate,cost:0}));S.chk={pay:'cash',disc:0};const n0=(S.dayBills||[]).length;
          return saveBill().then(()=>{const n1=(S.dayBills||[]).length;S.isOwner=true;S.uid='own';S.cart=[];return {own,sa,sa2,tst,same:n0===n1}})})()""")
        assert r["own"] is False and r["sa"] is True and r["sa2"] is False and "💸" in r["tst"] and r["same"], r

        # 7) सेटल-शीट: पहले से कुछ चुना नहीं, बटन बंद → नकद चुनते ही चालू
        await pg.evaluate("""S.isOwner=false;S.uid='u2';SB.settleSheet({no:'L11-9',id:'b9',date:today(),ts:Date.now(),total:120,sub:120,mode:'cash',by:'u2',byName:'मनोहर',lines:[{id:'zz',name:'T',qty:1,rate:120,amt:120}]})""")
        await pg.wait_for_timeout(300)
        assert await pg.evaluate("document.querySelector('[data-sbok]').disabled") is True
        assert "पहले चुनें" in await pg.inner_text("[data-sbok]")
        assert await pg.evaluate("[...document.querySelectorAll('[data-sbpay]')].every(b=>b.getAttribute('aria-pressed')!=='true')")
        await pg.screenshot(path=os.path.join(SHOTS, "faisle-settle.png"))
        await pg.click('[data-sbpay="cash"]'); await pg.wait_for_timeout(200)
        assert await pg.evaluate("document.querySelector('[data-sbok]').disabled") is False
        await pg.evaluate("closeSheet();S.isOwner=true;S.uid='own'")

        # 9) ₹200+ नकद वापसी: साथी की = मंज़ूरी बाकी (गल्ले में नहीं घटे), मालिक ✓ = घटे
        r = await pg.evaluate("""(async()=>{const d=today(),t=Date.now();S.returns=S.returns||[];
          S.returns.unshift({id:'v1',ask:1,kind:'sale',billNo:'L11-1',date:d,ts:t,by:'u2',byName:'मनोहर',lines:[],total:300,refund:'cash',why:'ख़राब',good:false});
          S.returns.unshift({id:'v2',kind:'sale',billNo:'L11-2',date:d,ts:t,by:'u2',byName:'मनोहर',lines:[],total:150,refund:'cash',why:'ख़राब',good:false});
          const a=SV.cashAt(d,0,t+1),pn=SV.pending().length,ap=SB.aprList().length;
          S.isOwner=false;const sa=SB.aprList().length;S.isOwner=true;
          SB.aprSheet();await new Promise(r=>setTimeout(r,200));const sh=document.querySelector('[data-aprr][data-yes]')!=null;
          document.querySelector('[data-aprr][data-yes]').click();await new Promise(r=>setTimeout(r,300));
          const b=SV.cashAt(d,0,t+1),pn2=SV.pending().length;closeSheet();
          S.returns.unshift({id:'v3',ask:1,kind:'sale',billNo:'L11-3',date:d,ts:t,by:'u2',byName:'मनोहर',lines:[],total:250,refund:'cash',why:'ख़राब',good:false});
          await SV.approve('v3',false);const c=SV.cashAt(d,0,t+1);const v3=S.returns.find(x=>x.id==='v3');
          S.returns=S.returns.filter(x=>!['v1','v2','v3'].includes(x.id));return {a,pn,ap,sa,sh,b,pn2,c,vd:!!v3.void}})()""")
        assert r["a"] == -150 and r["pn"] == 1 and r["ap"] >= 1 and r["sa"] == 0 and r["sh"], r
        assert r["b"] == -450 and r["pn2"] == 0 and r["c"] == -450 and r["vd"], r

        # 6) साथी की गिनती: बड़ा फ़र्क (8 पीस) रुके, छोटा (2 पीस) लगे; मालिक ✓ के बाद बड़ा भी लगे
        r = await pg.evaluate("""(async()=>{const T=S.items.filter(i=>i.track&&!i.packOf&&i.active!==false).slice(0,2);
          while(T.length<2){const it=S.items.find(i=>!i.packOf&&!T.includes(i));it.track=true;T.push(it)}
          const [a,b]=T;S.pstock[a.id]={qty:20};S.pstock[b.id]={qty:20};
          S.isOwner=false;S.uid='u2';S.tab='stock';showTab();await new Promise(r=>setTimeout(r,200));
          document.querySelector('[data-skstart]').click();await new Promise(r=>setTimeout(r,200));
          for(let k=0;k<12;k++)SK.scanCount(a);for(let k=0;k<18;k++)SK.scanCount(b);
          for(let k=0;k<4&&SK.counting();k++){const x=document.querySelector('[data-ckdone]');if(x)x.click();await new Promise(r=>setTimeout(r,300))}
          const c=S.counts[0]||{};const qa=S.pstock[a.id].qty,qb=S.pstock[b.id].qty;
          S.isOwner=true;S.uid='own';const pend=SK.cntPend().length,apr=SB.aprList().some(x=>x.k==='c');
          SK.viewCount(c);await new Promise(r=>setTimeout(r,200));const btn=!!document.querySelector('[data-skap]');
          document.querySelector('[data-skap]').click();await new Promise(r=>setTimeout(r,300));
          const qa2=S.pstock[a.id].qty;closeSheet();return {held:c.held,qa,qb,pend,apr,btn,qa2,pend2:SK.cntPend().length}})()""")
        assert r["held"] == 1 and r["qa"] == 20 and r["qb"] == 18, r
        assert r["pend"] == 1 and r["apr"] and r["btn"] and r["qa2"] == 12 and r["pend2"] == 0, r

        # 11) पैसा निकाला: किसे दिया ज़रूरी (पहले से कुछ चुना नहीं)
        await pg.evaluate("closeSheet();S.isOwner=false;S.uid='u2';S.staff='मनोहर जी';SG.sheet('out')"); await pg.wait_for_timeout(200)
        assert await pg.evaluate("[...document.querySelectorAll('[data-sgto]')].every(b=>b.getAttribute('aria-pressed')!=='true')")
        await pg.fill("#sgAmt", "300"); await pg.click("[data-sgsave]"); await pg.wait_for_timeout(200)
        assert "किसे दिया" in await pg.text_content("#toast")
        await pg.click('[data-sgto="बैंक में जमा"]'); await pg.wait_for_timeout(150)
        await pg.click("[data-sgsave]"); await pg.wait_for_timeout(200)
        assert "बैंक" in await pg.text_content("#toast")
        await pg.evaluate("closeSheet()")

        # 12) बंदी: "कल के लिए छोड़ा" ज़रूरी
        await pg.evaluate("SG.sheet('close')"); await pg.wait_for_timeout(200)
        await pg.evaluate("document.querySelectorAll('.sheet input[inputmode]').forEach(i=>{if(i.id!=='sgKeep'&&i.id!=='sgUpi'){i.value='1';i.dispatchEvent(new Event('input',{bubbles:true}))}})")
        await pg.click("[data-sgsave]"); await pg.wait_for_timeout(200)
        assert "कल के लिए" in await pg.text_content("#toast"), await pg.text_content("#toast")
        await pg.screenshot(path=os.path.join(SHOTS, "faisle-close.png"))
        await pg.evaluate("closeSheet();S.isOwner=true;S.uid='own'")

        await br.close()
    bad = [e for e in errs if "firebase" not in e.lower()]
    assert not bad, bad
    print("✅ फ़ैसलों की जाँच पास")

asyncio.run(main())
