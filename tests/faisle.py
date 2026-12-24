"""177 MH कैंटीन — विक्रम जी के फ़ैसले (11-12-2026) की जाँच
6) साथी की गिनती में ₹200 या 5 पीस से बड़ा फ़र्क = मालिक की मंज़ूरी तक स्टॉक नहीं बदले
7) सेटल-शीट में पहले से कुछ चुना नहीं — नकद/UPI/उधार ख़ुद चुनना
8) साथी की छूट 5% या ₹50 (जो कम) से ऊपर = बिल फिर भी बने (⚖ 11-12 शाम), पीली पट्टी + bill.discOver
9) साथी की ₹200+ नकद वापसी = तुरंत पूरी (big:1, गल्ले में घटे); पुराने ask:1 doc की मंज़ूरी वैसी ही
11) "पैसा निकाला" में किसे दिया खाली = फिर भी सेव, inc   12) बंदी पर "कल के लिए छोड़ा" खाली = फिर भी सेव, inc   15) XYZ का मुनाफ़ा 0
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
        # ⚖ 11-12 शाम: साथी की सीमा से ऊपर छूट पर भी बिल बनता है — पीली पट्टी "रिपोर्ट में जाएगी" + bill.discOver
        r = await pg.evaluate("""(()=>{let it=S.items.find(i=>i.active!==false&&!i.packOf&&+i.sale>0);if(!it){it={id:'fz1',name:'TEST ITEM',sale:100,mrp:100,unit:'pc',cat:'kirana',active:true};S.items.push(it)}const b=+it.sale;
          const ln=[{id:it.id,qty:10,board:b,rate:b*0.8}];const own=SB.discBlock(ln,0,'cash'),ownOv=SB.discOver(ln,0,'cash');
          S.isOwner=false;S.uid='u2';const sa=SB.discBlock(ln,0,'cash'),saOv=!!SB.discOver(ln,0,'cash');const sa2=SB.discOver([{id:it.id,qty:1,board:b,rate:b}],0,'cash');
          S.cart=ln.map(l=>({...l,name:it.name,unit:it.unit||'pc',amt:l.qty*l.rate,cost:0}));S.chk={pay:'cash',disc:0};const n0=(S.dayBills||[]).length;
          return saveBill().then(()=>{const B=S.dayBills||[];const n1=B.length;const nb=B.find(x=>x.discOver)||{};const w=(document.getElementById('sbWarn')||{}).textContent||'';
            S.isOwner=true;S.uid='own';S.cart=[];return {own,ownOv,sa,saOv,sa2,made:n1===n0+1,dov:!!nb.discOver,w}})})()""")
        assert r["own"] is False and r["ownOv"] is None and r["sa"] is False and r["saOv"] and r["sa2"] is None, r
        assert r["made"] and r["dov"] and "रिपोर्ट" in r["w"], r

        # 7) सेटल-शीट: पहले से कुछ चुना नहीं, बटन बंद → नकद चुनते ही चालू
        await pg.evaluate("""S.isOwner=false;S.uid='u2';SB.settleSheet({no:'L11-9',id:'b9',date:today(),ts:Date.now(),total:120,sub:120,mode:'cash',by:'u2',byName:'मनोहर',lines:[{id:'zz',name:'T',qty:1,rate:120,amt:120}]})""")
        await pg.wait_for_timeout(300)
        # 24-12 दौर 2: "पहले चुनें" वाला धुंधला बटन हटा — दो बराबर बटन: नकद मिला / UPI आ गया (एक दबाव, tests/ektap.py); पहले से कुछ चुना अब भी नहीं
        assert await pg.locator("[data-sbok]").count() == 0 and await pg.locator('[data-sbone="cash"]').is_visible() and await pg.locator('[data-sbone="upi"]').is_visible()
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
          S.returns.unshift({id:'v4',big:1,kind:'sale',billNo:'L11-4',date:d,ts:t,by:'u2',byName:'मनोहर',lines:[],total:300,refund:'cash',why:'ख़राब',good:false});
          const e=SV.cashAt(d,0,t+1),pn3=SV.pending().length;const R=SAU.rows(d);const m=R.find(x=>x.nm==='मनोहर')||{};
          S.returns=S.returns.filter(x=>!['v1','v2','v3','v4'].includes(x.id));return {a,pn,ap,sa,sh,b,pn2,c,vd:!!v3.void,e,pn3,bw:(m.why||[]).join(' '),lim:m.lim||0}})()""")
        assert r["a"] == -150 and r["pn"] == 1 and r["ap"] >= 1 and r["sa"] == 0 and r["sh"], r
        assert r["b"] == -450 and r["pn2"] == 0 and r["c"] == -450 and r["vd"], r
        assert r["e"] == -750 and r["pn3"] == 0 and "नकद वापसी" in r["bw"] and r["lim"] >= 1, r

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

        # 11) ⚖ 11-12 शाम: "पैसा निकाला" में किसे दिया खाली = फिर भी सेव, doc.inc + पीली पट्टी "अधूरा"
        await pg.evaluate("closeSheet();S.isOwner=false;S.uid='u2';S.staff='मनोहर जी';SG.sheet('out')"); await pg.wait_for_timeout(200)
        assert await pg.evaluate("[...document.querySelectorAll('[data-sgto]')].every(b=>b.getAttribute('aria-pressed')!=='true')")
        n0 = await pg.evaluate("(S.galla||[]).length")
        await pg.fill("#sgAmt", "300"); await pg.click("[data-sgsave]"); await pg.wait_for_timeout(300)
        r = await pg.evaluate("(()=>{const g=S.galla[S.galla.length-1]||{};return {n:S.galla.length,inc:g.inc||[],k:g.kind,w:(document.getElementById('sbWarn')||{}).textContent||''}})()")
        assert r["n"] == n0 + 1 and r["k"] == "out" and "किसे दिया" in r["inc"] and "अधूरा" in r["w"], r
        await pg.evaluate("S.galla.pop();closeSheet()")

        # 12) ⚖ 11-12 शाम: बंदी पर "कल के लिए छोड़ा" खाली = फिर भी सेव, inc:["कल के लिए छोड़ा"]
        await pg.evaluate("SG.sheet('close')"); await pg.wait_for_timeout(200)
        await pg.click('[data-sgkp="some"]'); await pg.wait_for_timeout(120)
        await pg.evaluate("document.querySelectorAll('.sheet input[inputmode]').forEach(i=>{if(i.id!=='sgKeep'){i.value='1';i.dispatchEvent(new Event('input',{bubbles:true}))}})")
        n0 = await pg.evaluate("(S.galla||[]).length")
        await pg.click("[data-sgsave]"); await pg.wait_for_timeout(300)
        r = await pg.evaluate("(()=>{const g=S.galla[S.galla.length-1]||{};return {n:S.galla.length,inc:g.inc||[],k:g.kind}})()")
        assert r["n"] == n0 + 1 and r["k"] == "close" and r["inc"] == ["कल के लिए छोड़ा"], r
        await pg.screenshot(path=os.path.join(SHOTS, "faisle-close.png"))
        await pg.evaluate("S.galla.pop();closeSheet();S.isOwner=true;S.uid='own'")

        # 14) पिछले दिन का "भुगतान बाकी" बिल भी सूची में (📅), आज नकद सेटल = आज के गल्ले में "📥" (उस दिन का नहीं)
        r = await pg.evaluate("""(async()=>{const x=new Date();x.setDate(x.getDate()-2);const d=today(x);
          SB._old=[{no:'L09-4',date:d,ts:x.getTime(),total:90,sub:90,mode:'cash',settled:false,by:'u2',byName:'मनोहर',pay:{cash:0,upi:0,udhar:0},lines:[{id:'zz',name:'T',qty:1,rate:90,amt:90}]},
                   {no:'L01-1',date:'2020-01-01',ts:1,total:50,settled:false,lines:[]}];
          const U=SB.unpaid().map(b=>b.no);const h=SB.chipsHTML(SB.unpaid());const g0=(S.galla||[]).length;
          const w=document.createElement('div');w.innerHTML=h;document.body.appendChild(w);
          const bx=w.querySelector('[data-sbx="L09-4"]');bx.click();await new Promise(r=>setTimeout(r,100));bx.click();await new Promise(r=>setTimeout(r,500));w.remove();closeSheet();
          const b=SB._old[0];const g=(S.galla||[]).filter(z=>z.late==='L09-4');SB._old=[];
          return {U,dt:h.includes('📅'),set:b.settled,cash:b.pay.cash,g:g.map(z=>[z.kind,z.total,z.date===today()]),still:SB.unpaid().some(z=>z.no==='L09-4')}})()""")
        assert "L09-4" in r["U"] and "L01-1" not in r["U"] and r["dt"], r
        assert r["set"] is True and r["cash"] == 90 and r["g"] == [["in", 90, True]] and not r["still"], r

        # 19) ऑडिटर में खराब माल + मंज़ूरी बाकी वापसी
        r = await pg.evaluate("""(()=>{const d=S.billsDate;S.stock=S.stock||{};const W=S.stock.wlog;S.stock.wlog=[{id:'zz',name:'BREAD',qty:3,cost:100,reason:'एक्सपायर',byName:'मुकेश',ts:Date.now()}];
          S.returns.unshift({id:'v9',ask:1,kind:'sale',billNo:'L11-8',date:d,ts:Date.now(),by:'u3',byName:'रविंद्र',lines:[],total:400,refund:'cash',why:'ख़राब',good:false});
          const R=SAU.rows(d);const h=SAU.html();S.stock.wlog=W;S.returns=S.returns.filter(x=>x.id!=='v9');
          const m=R.find(x=>x.nm==='मुकेश')||{},v=R.find(x=>x.nm==='रविंद्र')||{};return {w:m.wst,wa:m.wstAmt,vr:(v.why||[]).join(' '),h:h.includes('🗑️ खराब')}})()""")
        assert r["w"] == 1 and r["wa"] == 300 and "मंज़ूरी" in r["vr"] and r["h"], r

        # 21) खुले के डिब्बे की अंधी गिनती: साथी को नोट नहीं दिखते, फ़र्क सिर्फ़ मालिक को
        r = await pg.evaluate("""(async()=>{await SKH.init();S.isOwner=true;S.uid='own';await SKH.setBox({100:5,50:10,20:20,10:30},{100:5,50:10,20:20,10:30});
          S.isOwner=false;S.uid='u2';const h=SKH.cardHTML();const ok=await SKH.blindSave({100:5,50:10,20:20,10:20});
          const c=SKH.cntToday()[0];S.isOwner=true;S.uid='own';const ho=SKH.cardHTML();
          return {nums:/<b>(30|20|10|5|₹[0-9,]+)<\\/b>/.test(h),btn:h.includes('data-skh="cnt"'),ok,k:c&&c.kind,df:c&&c.df,exp:c&&c.exp,own:ho.includes('अंधी गिनती')&&ho.includes('100')}})()""")
        assert not r["nums"] and r["btn"] and r["ok"] is True and r["k"] == "kcnt" and r["df"] == -100 and r["exp"] == 1700 and r["own"], r

        # 5) चरण 1: खरीद भाव स्क्रीन पर सिर्फ़ मालिक को (हिसाब का lastRate वैसा ही)
        r = await pg.evaluate("""(()=>{const it=(S.items||[]).find(i=>!i.virtual)||{id:'fz5'};S.purchHist=S.purchHist||[];
          S.purchHist.push({id:'ph5',date:today(),ts:Date.now()+1e6,pay:'galla',lines:[{id:it.id,qty:1,rate:77,amt:77}]});
          const o=SF.seeLr(it.id),raw=SF.lastRate(it.id);S.isOwner=false;const sa=SF.seeLr(it.id);S.isOwner=true;
          S.purchHist=S.purchHist.filter(p=>p.id!=='ph5');return {o:o&&o.rate,raw:raw&&raw.rate,sa}})()""")
        assert r["o"] == 77 and r["raw"] == 77 and r["sa"] is None, r

        # 23) Bluetooth: सिर्फ़ जुड़ाव की गलती (कुछ नहीं छपा) पर एक बार दोबारा; आधा छपा (Broken pipe) पर नहीं
        r = await pg.evaluate("""[SE.btRetryable({message:'प्रिंटर से जुड़ नहीं पाए — प्रिंटर चालू है? read failed, socket might closed or timeout, read ret: -1'}),
          SE.btRetryable('प्रिंटर से जुड़ नहीं पाए — प्रिंटर चालू है? Broken pipe'),SE.btRetryable(new Error('फोन का Bluetooth चालू करें'))]""")
        assert r == [True, False, False], r

        # 22) तिजोरी की याद "दिन का हिसाब" पर ऊपर की पट्टी (toast) से शीर्षक न ढके
        r = await pg.evaluate("""(()=>{const T0=window.toast,L=[];window.toast=m=>L.push(m);localStorage.removeItem('se_tzN');const tb=S.tab;S.tab='day';
          try{STZ.tick()}catch(e){}const onDay=L.filter(m=>String(m).includes('🔐')).length;window.toast=T0;S.tab=tb;return {onDay,due:!!STZ.due()}})()""")
        assert r["onDay"] == 0, r

        # 13) एडवांस का खाता: "गल्ले से" खरीद/खर्च खुले एडवांस से जुड़े, गल्ले से दोबारा न घटे; 3 दिन+ बाकी = ऑडिटर में लाल
        r = await pg.evaluate("""(()=>{const now=Date.now(),old=new Date(now-4*864e5);S.galla=S.galla||[];S.purch=S.purch||[];S.kharch=S.kharch||[];
          S.galla.push({id:'a1',kind:'out',adv:true,to:'🛒 खरीद के लिए साथी को',total:1000,person:'मनोहर',date:today(),ts:now-36e5,byName:'विक्रम जी'});
          S.galla.push({id:'a2',kind:'out',adv:true,to:'🛒 खरीद के लिए साथी को',total:500,person:'रविंद्र',date:today(old),ts:old.getTime(),byName:'विक्रम जी'});
          const e0=SG.expAt(now).exp;
          const p={id:'pa1',date:today(),ts:now,pay:'galla',paid:700,total:700,supName:'राम किराना',byName:'मनोहर जी',lines:[{name:'X'}],photos:[]};const x1=SAD.linkPurch(p,'मनोहर जी');S.purch.push(p);
          const k={id:'ka1',what:'चाय',amt:300,mode:'cash',ts:now,byName:'मनोहर'};const x2=SAD.linkKh(k,'मनोहर');S.kharch.push(k);
          const e1=SG.expAt(now+1).exp;const A=SAD.acct(S.galla.find(g=>g.id==='a1'));const open=SG.openAdv().map(g=>g.id);
          const R=SAU.rows(S.billsDate);const rv=R.find(o=>o.nm==='रविंद्र')||{};SAD.sheet();const sh=document.querySelector('#sheet').innerText;closeSheet();
          S.galla=S.galla.filter(g=>!/^a[12]$/.test(g.id));S.purch=S.purch.filter(z=>z.id!=='pa1');S.kharch=S.kharch.filter(z=>z.id!=='ka1');
          return {pay:p.pay,adv:p.adv,kadv:k.adv,x1:!!x1,x2:!!x2,same:Math.abs(e0-e1)<0.01,left:A.left,closed:A.closed,open,red:(rv.why||[]).join(' '),sh}})()""")
        assert r["pay"] == "adv" and r["adv"] == "a1" and r["kadv"] == "a1" and r["x1"] and r["x2"], r
        assert r["same"] and r["left"] == 0 and r["closed"] and "a1" not in r["open"] and "a2" in r["open"], r
        assert "🔴" in r["red"] and "एडवांस" in r["red"] and "पूरे हुए (1)" in r["sh"] and "रविंद्र" in r["sh"], r

        await br.close()
    bad = [e for e in errs if "firebase" not in e.lower()]
    assert not bad, bad
    print("✅ फ़ैसलों की जाँच पास")

asyncio.run(main())
