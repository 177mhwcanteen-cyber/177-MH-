"""177 MH कैंटीन — 💵 गल्ला-प्रबंधन + 🪙 खुले का डिब्बा + 🚫 बिना स्टॉक बिक्री + 📦 कार्टून खरीद + 🔢 4 अंक कोड + 🧮 बिल पर गिनती + 📋 खरीद-नकल
उपयोग: python3 tests/galla.py <www फ़ोल्डर> <स्क्रीनशॉट फ़ोल्डर>"""
import asyncio, os, sys, json, threading, http.server, functools
from playwright.async_api import async_playwright
import datetime as _dt
def _daytime():
    """रात 10 के बाद/सुबह 8 से पहले टेस्ट चले तो ब्राउज़र की घड़ी आज दोपहर 3 बजे (गल्ला-याद/रिपोर्ट दिन के समय वाले हैं) — 12-12"""
    n=_dt.datetime.now();return n.replace(hour=15,minute=0,second=0,microsecond=0) if (n.hour<8 or n.hour>=22) else None

WWW, SHOTS = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2])
os.makedirs(SHOTS, exist_ok=True)
H = os.path.dirname(os.path.abspath(__file__))
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 8785), functools.partial(http.server.SimpleHTTPRequestHandler, directory=WWW))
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
        await pg.goto("http://127.0.0.1:8785/index.html"); await pg.wait_for_timeout(1500)
        await pg.evaluate("S.isOwner=true;S.demo=false;S.db=firebase.firestore();S.uid='own';S.staff='विक्रम जी';S.billsDate=today()")

        # 🔢 4 अंक कोड: हर किस्म में 4 अंक, कभी दोहरा नहीं, भरा हिस्सा हो तो अगला
        r = await pg.evaluate("""(()=>{const a=nextCode('kirana'),b=nextCode('mithai'),c=nextCode('stationery');
          const used=[];for(let n=1001;n<=1999;n++)used.push(String(n));const d=nextCode('kirana',used);return [a,b,c,d]})()""")
        assert all(len(x) == 4 for x in r) and r[1].startswith("5") and r[2].startswith("8") and not r[3].startswith("1"), r
        assert await pg.evaluate("(()=>{const u=new Set(S.items.map(i=>String(i.code)));return !u.has(nextCode('kirana'))})()")

        # 🪙 खुले का डिब्बा: सेट → ₹500 के खुले दिए (रकम वही) → ग़लत (बराबर नहीं) रुके → कम खुले की चेतावनी → रिफिल
        ok = await pg.evaluate("SKH.init().then(()=>SKH.setBox({100:30,50:60,20:100,10:20,5:60,2:50,1:100},{100:30,50:60,20:100,10:150,5:60,2:50,1:100}))")
        assert ok and await pg.evaluate("SKH.total()") == 8700, await pg.evaluate("SKH.total()")
        low = await pg.evaluate("SKH.low().map(x=>x.v)"); assert low == [10], low  # 20 < 150×30%
        assert await pg.evaluate("SKH.move({500:1},{50:10},'khula','ग्राहक')") is True
        c = await pg.evaluate("SKH.cur()"); assert c["500"] == 1 and c["50"] == 50 and await pg.evaluate("SKH.total()") == 8700, c
        assert await pg.evaluate("SKH.move({500:1},{50:9},'khula','')") is False  # 500 ≠ 450
        assert await pg.evaluate("SKH.move({100:1},{1:200},'khula','')") is False  # डिब्बे में इतने नहीं
        mk = await pg.evaluate("window.__MOCK__['days/'+today()+'/meta']['khula']"); assert mk["n50"] == 50 and mk["n500"] == 1, mk
        assert await pg.evaluate("SKH.move({10:100},{500:1,100:5},'krefill','SBI')") is True
        assert await pg.evaluate("SKH.low().length") == 0 and await pg.evaluate("SKH.total()") == 8700
        # शीट: एक-टैप ₹500 → 5×₹100, बराबर दिखे, सेव
        await pg.evaluate("SKH.sheet('give')"); await pg.wait_for_timeout(200)
        await pg.click("[data-skq]"); await pg.wait_for_timeout(100)
        assert "✅ बराबर" in await pg.inner_text(".skh-sh")
        await pg.screenshot(path=f"{SHOTS}/1-khula-sheet.png")
        await pg.click("[data-skhsave]"); await pg.wait_for_timeout(300)
        assert await pg.evaluate("SKH.total()") == 8700
        kh = await pg.evaluate("S.galla.filter(g=>g.kind==='khula'||g.kind==='krefill'||g.kind==='kset').length")
        assert kh >= 1 or len(await pg.evaluate("Object.keys(window.__MOCK__['days/'+today()+'/galla']||{})")) >= 4

        # 📤 निकासी: नाम + काम ज़रूरी, मालिक "✓ क्लियर", 30 दिन की सूची
        await pg.evaluate("closeSheet();S.staff='मनोहर जी';S.isOwner=false;S.uid='u2'")
        await pg.evaluate("SG.sheet('out')"); await pg.wait_for_timeout(200)
        await pg.click('[data-sgto="🙋 साथी ने अपने लिए लिया"]'); await pg.wait_for_timeout(100)
        # ⚖ 11-12 शाम: नाम/काम खाली हो तो भी सेव (रोक नहीं) — inc में "अधूरा", पीली पट्टी
        g0 = await pg.evaluate("S.galla.length")
        await pg.fill("#sgAmt", "500"); await pg.click("[data-sgsave]"); await pg.wait_for_timeout(300)
        inc = await pg.evaluate("(S.galla[S.galla.length-1]||{}).inc||[]")
        assert await pg.evaluate("S.galla.length") == g0 + 1 and inc, (g0, inc)
        assert "अधूरा" in await pg.evaluate("(document.getElementById('sbWarn')||{}).textContent||''")
        await pg.evaluate("S.galla.pop();const M=window.__MOCK__['days/'+today()+'/galla']||{};for(const k of Object.keys(M))if(M[k].kind==='out'&&!M[k].person)delete M[k]")
        await pg.evaluate("SG.sheet('out')"); await pg.wait_for_timeout(200)
        await pg.click('[data-sgto="🙋 साथी ने अपने लिए लिया"]'); await pg.wait_for_timeout(100)
        await pg.fill("#sgAmt", "500"); await pg.fill("#sgPer", "मुकेश भाई"); await pg.fill("#sgNote", "घर का काम"); await pg.click("[data-sgsave]"); await pg.wait_for_timeout(400)
        G = await pg.evaluate("window.__MOCK__['days/'+today()+'/galla']")
        o = [g for g in G.values() if g.get("kind") == "out"]; assert o and o[0]["person"] == "मुकेश भाई" and o[0]["note"] == "घर का काम", o
        await pg.evaluate("S.galla=Object.entries(window.__MOCK__['days/'+today()+'/galla']).map(([id,v])=>({id,...v}));S.isOwner=true;S.uid='own'")
        assert "क्लियर बाकी: मुकेश भाई" in await pg.evaluate("SG.ownerLine()")
        assert "क्लियर बाकी" in await pg.evaluate("SG.pingText()")
        assert await pg.evaluate("SG.ownerPing(true)") is True
        # 💵 नोट-वार बंदी (12-12: ₹2000 नहीं) + 📱 UPI का मिलान
        await pg.evaluate("closeSheet();window._dbk=S.dayBills;S.dayBills=[{no:'U1',ts:Date.now()-60000,pay:{upi:300,cash:0},items:[]}];S.staff='मनोहर जी';S.isOwner=false;S.uid='u2'")
        await pg.evaluate("SG.sheet('count')"); await pg.wait_for_timeout(200)
        assert await pg.locator('[data-sgn="2000"]').count() == 0 and await pg.locator('[data-sgn="500"]').count() == 1 and await pg.locator("#sgUpi").count() == 1
        # ⚡ 24-12 दौर 2: नोट दो-दो की पंक्ति में, बटन हमेशा स्क्रीन पर; "सीधे कुल" और UPI भी वहीं
        assert await pg.locator('[data-sgn="500"]').is_visible() and await pg.locator("#sgAll").is_visible() and await pg.evaluate("(()=>{const b=document.querySelector('[data-sgsave]').getBoundingClientRect();return b.bottom<=innerHeight&&document.querySelector('.sg-sh').scrollHeight<620})()")
        await pg.fill("#sgAll", "77"); assert "77" in await pg.text_content("#sgTot")
        await pg.evaluate("document.querySelector('.sg-dt').open=true")
        await pg.fill('[data-sgn="500"]', "4"); await pg.fill('[data-sgn="10"]', "3"); assert await pg.input_value("#sgAll") == ""; await pg.fill("#sgUpi", "250")
        assert "2,030" in await pg.text_content("#sgTot") or "2030" in await pg.text_content("#sgTot")
        await pg.click("[data-sgsave]"); await pg.wait_for_timeout(400)
        G = await pg.evaluate("window.__MOCK__['days/'+today()+'/galla']")
        c = [g for g in G.values() if g.get("kind") == "count" and g.get("upi") == 250]; assert c and c[0]["notes"]["500"] == 4 and c[0]["total"] == 2030, c
        r = await pg.evaluate("S.isOwner=true;SG.upiRow(S.galla.find(g=>g.upi===250))")
        assert "ऐप में" in r and "50" in r and "कम" in r, r
        # 🔒 24-12 दौर 2: 10 सेकंड वाली बंदी — एक रकम + एक बटन; keep = सब, कोई सवाल नहीं; याद का समय पिछले दिनों के आख़िरी बिल से
        q = await pg.evaluate("""async()=>{S.isOwner=false;S.uid='u2';S.staff='मनोहर जी';let asked=0;const c=window.confirm;window.confirm=()=>{asked++;return true};SG.sheet('close');await new Promise(r=>setTimeout(r,150));const i=document.getElementById('sgAll');i.value='2280';i.dispatchEvent(new Event('input',{bubbles:true}));
          const b=document.querySelector('[data-sgsave]'),t=b.textContent,n=S.galla.length;b.click();await new Promise(r=>setTimeout(r,500));const g=S.galla[S.galla.length-1],m=S.galla.length-n;window.confirm=c;S.galla.pop();const G=__MOCK__['days/'+today()+'/galla'];Object.keys(G).forEach(k=>{if(G[k].kind==='close')delete G[k]});
          const day=n=>{const x=new Date();x.setDate(x.getDate()-n);return today(x)};localStorage.removeItem('sg_lb');const d0=SG.closeAt();localStorage.setItem('sg_lb',JSON.stringify({[day(1)]:20.5,[day(2)]:20.9,[day(3)]:21.4,[day(4)]:13}));const d1=SG.closeAt();localStorage.setItem('sg_lb',JSON.stringify({[day(1)]:23,[day(2)]:23,[day(3)]:23}));const d2=SG.closeAt();localStorage.removeItem('sg_lb');S.isOwner=true;S.uid='own';return {t,m,asked,g,d0,d1,d2}}""")
        assert "2,280" in q["t"] and q["m"] == 1 and q["asked"] == 0 and q["g"]["kind"] == "close" and q["g"]["total"] == 2280 and q["g"]["keep"] == 2280 and q["g"]["quick"] == 1 and not q["g"].get("inc"), q
        # 🔒 रात की आख़िरी गिनती = उसी शीट से बंद (दिनेश जी गिनते थे पर बंद नहीं दबाते थे)
        z = await pg.evaluate("""async()=>{S.isOwner=false;S.uid='u2';S.staff='मनोहर जी';const f=SG.closeAt;SG.closeAt=()=>23.9+.75;SG.sheet('count');const no=!!document.querySelector('[data-sgsave="close"]');closeSheet();SG.closeAt=()=>0;SG.sheet('count');await new Promise(r=>setTimeout(r,150));const b=document.querySelector('[data-sgsave="close"]');
          const i=document.querySelector('[data-sgn="200"]');i.value='7';i.dispatchEvent(new Event('input',{bubbles:true}));b.click();await new Promise(r=>setTimeout(r,500));const g=S.galla.pop();const G=__MOCK__['days/'+today()+'/galla'];Object.keys(G).forEach(k=>{if(G[k].kind==='close')delete G[k]});SG.closeAt=f;S.isOwner=true;S.uid='own';return {no,b:!!b,g}}""")
        assert z["no"] is False and z["b"] and z["g"]["kind"] == "close" and z["g"]["total"] == 1400 and z["g"]["keep"] == 1400 and z["g"]["notes"]["200"] == 7 and "quick" not in z["g"], z
        assert q["d0"] == 21 and abs(q["d1"] - (20.9 - 1 / 3)) < .01 and q["d2"] == 21.75, q
        # 🔢 11-12: बीच से गायब बिल-नंबर (101,102,104 → 103) — बिना नेट वाला P3 भी गिना, रद्द गायब नहीं
        gp = await pg.evaluate("""(()=>{const d=today(),E=(n,p)=>SF.encodeBill(d,n,p||0);const k=S.repDate;S.repDate=d;
          S.dayBills=[1,2,4,7].map(n=>({no:E(n),date:d,ts:Date.now()-n*1000,byName:'मनोहर जी',pay:{cash:10},items:[]})).concat([{no:E(5,3),date:d,ts:1,byName:'दिनेश जी',pay:{}},{no:E(6),date:d,ts:2,cancelled:true,byName:'दिनेश जी',pay:{}}]);
          const g=SAU.gaps(d).map(x=>x.s),h=SAU.html();S.repDate=k;return {g,h}})()""")
        assert gp["g"] == [3], gp["g"]
        assert "गायब बिल-नंबर" in gp["h"] and "#3" in gp["h"] and "मनोहर जी</b> से पूछें" in gp["h"], gp["h"][:400]
        await pg.evaluate("S.dayBills=window._dbk")
        # 🎒 11-12: साथी को दिया माल — दिया 10, बिका 3, वापस 1, मिला 4 → कमी 2 (₹ सिर्फ़ मालिक), ऑडिटर कार्ड में
        dn = await pg.evaluate("""(()=>{let it=S.items.find(x=>x.id==='t-dn');if(!it){it={id:'t-dn',name:'TEST DENA ITEM',short:'TEST DENA',unit:'pc',cat:'kirana',sale:10,mrp:10,code:'1997',active:true};S.items.push(it)}const d=today(),t0=Date.now();S.isOwner=true;S.repDate=d;
          SDN.D[d]={ev:{}};SDN.put({k:'give',who:'मनोहर जी',iid:it.id,q:10,ts:t0-5000,bn:'x'});
          S.dayBills=[{no:SF.encodeBill(d,1,0),date:d,ts:t0-3000,byName:'मनोहर जी',pay:{cash:1},lines:[{id:it.id,qty:3,amt:3}]},{no:SF.encodeBill(d,2,0),date:d,ts:t0-2000,byName:'दिनेश जी',pay:{cash:1},lines:[{id:it.id,qty:5}]}];
          SDN.put({k:'back',who:'मनोहर जी',iid:it.id,q:1,ts:t0-1000,bn:'x'});SDN.put({k:'count',who:'मनोहर जी',iid:it.id,q:4,ts:t0,bn:'x'});
          const r=SDN.calc(d)[0];SDN.open();const ui=!!document.querySelector('.sdn-sh .sdn-t');closeSheet();
          const h=SAU.html();S.isOwner=false;S.staff='दिनेश जी';const st=SDN.calc(d).length;S.isOwner=true;return {r,amt:2*Math.round(+it.sale*100)/100,ui,h:h.includes('माल कम'),st}})()""")
        r = dn["r"]; assert r["give"] == 10 and r["sold"] == 3 and r["back"] == 1 and r["exp"] == 6 and r["cnt"] == 4 and r["short"] == 2, r
        assert abs(r["amt"] - dn["amt"]) <= 1 and dn["ui"] and dn["h"] and dn["st"] == 0, dn
        await pg.evaluate("S.dayBills=window._dbk")
        # 🧾 11-12: ₹500+ ख़र्च पर पर्ची की फ़ोटो — ⚖ शाम: फ़ोटो न दी = फिर भी सेव (noPh) + लाल; दी = doc में ph; ऑडिटर में "बिना पर्ची"
        kp = await pg.evaluate("""(async()=>{const dm=S.demo;S.demo=true;S.isOwner=true;S.tab='day';showTab();await new Promise(r=>setTimeout(r,300));const n0=S.kharch.length;
          SKP._test='';document.querySelector('#kName').value='TEST BHADA';document.querySelector('#kAmt').value='800';document.querySelector('[data-addkh]').click();await new Promise(r=>setTimeout(r,400));const n1=S.kharch.length,np=!!(S.kharch[S.kharch.length-1]||{}).noPh;
          SKP._test='data:image/jpeg;base64,/9j/4AAQ';document.querySelector('#kName').value='TEST BHADA';document.querySelector('#kAmt').value='800';document.querySelector('[data-addkh]').click();await new Promise(r=>setTimeout(r,400));
          const k=S.kharch[S.kharch.length-1];S.kharch.push({id:'kold',what:'OLD',amt:900,ts:Date.now(),byName:'मनोहर जी'});
          SKP._test=null;const small=await SKP.gate(300);const h=SAU.html();const miss=SKP.miss().length;S.kharch.pop();S.kharch.splice(n0,1);S.demo=dm;return {n0,n1,np,n2:S.kharch.length,ph:!!k.ph,small,h:h.includes('बिना पर्ची'),miss}})()""")
        assert kp["n1"] == kp["n0"] + 1 and kp["np"] and kp["ph"] and kp["small"] == "" and kp["h"] and kp["miss"] == 2, kp
        # 📦 11-12: कार्टून→पीस का फ़र्क (पिछली बार 24, आज 20) + पैकेट पीसों की खरीद से सस्ता बिका
        pk = await pg.evaluate("""(()=>{const d=today(),t=Date.now();const lo={id:'t-pkl',name:'TEST LOOSE',unit:'pc',cost:5,sale:6,active:true},pt={id:'t-pkp',name:'TEST PACKET',unit:'pc',packOf:'t-pkl',perPack:10,sale:60,active:true};
          S.items.push(lo,pt);const ph=S.purchHist;S.purchHist=[{id:'pA',date:'2000-01-01',ts:t-3*864e5,byName:'दिनेश जी',lines:[{id:'t-pkl',name:'TEST LOOSE',qty:48,rate:5,ctn:{n:2,per:24}}]},{id:'pB',date:d,ts:t,byName:'मनोहर जी',lines:[{id:'t-pkl',name:'TEST LOOSE',qty:40,rate:5,ctn:{n:2,per:20}}]}];
          const db=S.dayBills;S.dayBills=[{no:'X1',date:d,ts:t,byName:'दिनेश जी',lines:[{id:'t-pkp',qty:1,rate:40,amt:40}]}];const r=SAU.pk(d);const row=SAU.rows(d);
          S.isOwner=false;const st=SAU.pk(d).length;S.isOwner=true;S.purchHist=ph;S.dayBills=db;S.items=S.items.filter(x=>x.id!=='t-pkl'&&x.id!=='t-pkp');return {r,st,row:row.map(o=>[o.nm,o.pk])}})()""")
        assert len(pk["r"]) == 2 and "पिछली बार" in pk["r"][0]["why"] and pk["r"][0]["who"] == "मनोहर जी" and pk["r"][1]["who"] == "दिनेश जी" and pk["st"] == 0, pk
        # 🔔 14-12 जोखिम की तुरंत घंटी (सुझाव 3): नया 🔴 → ऊपर पट्टी; "देख लिया" → हटे; दोबारा वही → नहीं; साथी को कभी नहीं
        bl = await pg.evaluate("""()=>{const d=S.billsDate;localStorage.removeItem('se_saub_'+d);const db=S.dayBills;
          S.dayBills=[...(db||[]),{no:'BELL1',date:d,ts:Date.now(),byName:'दिनेश जी',lines:[],discOver:{disc:90,cap:50}}];
          const f=SAU.fresh(['a','b'],['a']);const n1=SAU.bell(true).length;const has=!!document.getElementById('sauBell');
          document.querySelector('[data-saubok]').click();const gone=!document.getElementById('sauBell');const n2=SAU.bell(true).length;
          S.isOwner=false;const st=SAU.bell(true).length;S.isOwner=true;S.dayBills=db;return {f,n1,has,gone,n2,st}}""")
        assert bl["f"] == ["b"] and bl["n1"] >= 1 and bl["has"] and bl["gone"] and bl["n2"] == 0 and bl["st"] == 0, bl
        print("✓ 🔔 जोखिम की घंटी: नया 🔴 ऊपर, देख लिया = हटे, साथी को नहीं")
        # 🔄 14-12 गल्ला सौंपना नोट-वार (सुझाव 10)
        hd = await pg.evaluate("""async()=>{const d=today(),t=Date.now(),g0=S.galla.length;
          SG.sheet('hand');await new Promise(r=>setTimeout(r,300));const form=!!document.querySelector('#sheet #sgPer')&&!!document.querySelector('#sheet [data-sgn="500"]');closeSheet();
          S.galla.push({id:'hA',kind:'count',total:5000,notes:{500:10},ts:t-60000,date:d,byName:'मनोज जी',hand:{to:'मनोहर जी'}});
          const p1=SG.handPending().map(x=>x.id);S.isOwner=false;S.staff='मनोहर जी';const sh=SG.dayHTML();S.isOwner=true;
          S.galla.push({id:'hB',kind:'count',total:4800,notes:{500:9,100:3},ts:t-30000,date:d,byName:'मनोहर जी',recv:{id:'hA',from:'मनोज जी'}});
          const p2=SG.handPending().length,gp=SG.handGaps().map(x=>[x.from,x.to,x.df]);const au=SAU.rows(d).some(o=>o.why.some(w=>w.includes('सौंपा')));const oh=SG.dayHTML();
          S.galla.splice(g0);return {form,p1,staffBtn:sh.includes('गिनकर मिला'),staffRs:/सौंपा[^<]*₹/.test(sh),p2,gp,au,own:oh.includes('से लिया')}}""")
        assert hd["form"] and hd["p1"] == ["hA"] and hd["staffBtn"] and not hd["staffRs"] and hd["p2"] == 0 and hd["gp"] == [["मनोज जी", "मनोहर जी", -200]] and hd["au"] and hd["own"], hd
        print("✓ 🔄 गल्ला सौंपना: नोट-वार, अगला साथी ✅ मिला, फ़र्क मालिक के ऑडिटर में, साथी को रकम नहीं")
        await pg.evaluate("S.tab='day';showTab()"); await pg.wait_for_timeout(500)
        await pg.screenshot(path=f"{SHOTS}/2-galla-day.png", full_page=True)
        dh = await pg.evaluate("SG.dayHTML()"); assert "खुले का डिब्बा" in dh and "data-sgwho" in dh and "data-sgok" in dh
        await pg.evaluate("SG.whoSheet()"); await pg.wait_for_timeout(600)
        t = await pg.inner_text("#sgWho"); assert "मुकेश भाई" in t and "क्लियर बाकी" in t, t[:300]
        await pg.screenshot(path=f"{SHOTS}/3-who.png")
        await pg.click("#sgWho [data-sgok]"); await pg.wait_for_timeout(600)
        assert all(g.get("ok") for g in (await pg.evaluate("window.__MOCK__['days/'+today()+'/galla']")).values() if g.get("kind") == "out")
        await pg.evaluate("closeSheet()")

        # 🚫 बिना स्टॉक बिक्री: बिल बनता है, लाइन पर ns, रिपोर्ट में
        await pg.evaluate("""(()=>{const it={id:'t-ns',name:'TEST NS ITEM',short:'TEST NS',unit:'pc',cat:'kirana',sale:10,mrp:10,cost:8,code:'1999',active:true};S.items.push(it);it.track=true;S.pstock[it.id]={qty:1};S.settings.live={ts:1};window.__it=it.id})()""")
        await pg.evaluate("S.tab='bill';showTab()"); await pg.wait_for_timeout(300)
        await pg.evaluate("(()=>{const it=item(window.__it);S.cart=[{id:it.id,name:it.name,unit:it.unit,qty:3,rate:+it.sale,board:+it.sale,cost:+it.cost||0,amt:3*it.sale}];})()")
        await pg.evaluate("renderCart()"); await pg.click("#cartbtn"); await pg.wait_for_timeout(1500)
        B = await pg.evaluate("Object.values(window.__MOCK__['days/'+today()+'/bills']||{})")
        ln = [l for b in B for l in b.get("lines", []) if l.get("id") == await pg.evaluate("window.__it")]
        assert ln and ln[0].get("ns") == 1, ln
        await pg.evaluate("S.dayBills=Object.values(window.__MOCK__['days/'+today()+'/bills']);S.repDate=today();S.tab='report';showTab()"); await pg.wait_for_timeout(400)
        await pg.evaluate("document.querySelectorAll('#p-report .rp-g.shut [data-rgrp]').forEach(x=>x.click())")  # चरण 3: मुड़े समूह खोलो
        assert "बिना स्टॉक बिके" in await pg.inner_text("#p-report")

        # 🧮 बिल पर "कुल सामान · कुल नग" (पुरानी बंद सेटिंग भी एक बार चालू)
        await pg.evaluate("S.settings.rcpt={show:{count:0}}")
        assert await pg.evaluate("SRc.cfg().show.count") == 1
        await pg.evaluate("S.settings.rcpt={show:{count:0},cnt9:1}")
        assert await pg.evaluate("SRc.cfg().show.count") == 0
        await pg.evaluate("delete S.settings.rcpt")

        # 📦 कार्टून खरीद: 5 कार्टून × 24, ₹480/कार्टून → 120 पीस @ ₹20
        await pg.evaluate("S.tab='kharid';showTab()"); await pg.wait_for_timeout(400)
        pid = await pg.evaluate("(S.items.push({id:'t-ct',name:'TEST COLD DRINK 250ML',unit:'pc',cat:'kirana',sale:20,mrp:20,cost:0,code:'1998',active:true}),'t-ct')")
        await pg.evaluate("closeSheet()"); await pg.evaluate(f"SF.scanAdd(item('{pid}'))"); await pg.wait_for_timeout(300)
        assert await pg.locator("[data-pict='1']").count(), "कार्टून बटन नहीं"
        await pg.click("[data-pict='1']"); await pg.fill("#piC", "24"); await pg.fill("#piQ", "5"); await pg.fill("#piR", "480"); await pg.wait_for_timeout(100)
        bt = await pg.inner_text("[data-pisave]"); assert "120 पीस" in bt and "₹20/पीस" in bt and "₹2,400" in bt, bt
        await pg.screenshot(path=f"{SHOTS}/4-carton.png")
        await pg.click("[data-pisave]"); await pg.wait_for_timeout(300)
        L = await pg.evaluate("JSON.parse(localStorage.getItem('se_pdraft')).lines")
        assert L[-1]["qty"] == 120 and L[-1]["rate"] == 20 and L[-1]["ctn"]["per"] == 24, L[-1]
        assert await pg.evaluate(f"localStorage.getItem('mk_per_{pid}')") == "24"

        # 📋 ऐप की खरीद → Claude (कोड)
        await pg.evaluate("S.purch=[{id:'p1',date:today(),ts:Date.now(),supName:'X',total:2400,byName:'मनोहर जी',lines:[{id:'"+pid+"',name:'Y',qty:120,rate:20,amt:2400,unit:'pc',ctn:{n:5,per:24,rm:'ctn',r:480}}]}]")
        j = json.loads(await pg.evaluate("SKJ.appCode(7)"))
        assert j["app"] == "mh177-appbuys" and j["org"] == await pg.evaluate("SE.org") and j["n"] >= 1 and j["buys"][0]["ln"][0]["c"]["per"] == 24, j

        # ⏰ 20-11: हर घंटे की गिनती — खाने, छूटे घंटे, ग्राफ़ (कल की तारीख़ = सब घंटे बीत चुके)
        r = await pg.evaluate("""()=>{const y=new Date();y.setDate(y.getDate()-1);const at=h=>{const d=new Date(y);d.setHours(h,10,0,0);return d.getTime()};
          const keep=[S.galla,S.billsDate];S.billsDate=today(y);
          S.galla=[{id:'a',kind:'open',total:500,ts:at(7),byName:'दिनेश जी'},{id:'b',kind:'count',total:800,ts:at(8),byName:'दिनेश जी'},{id:'c',kind:'count',total:700,ts:at(10),byName:'दिनेश जी'},{id:'d',kind:'close',total:2000,ts:at(21),byName:'दिनेश जी'}];
          const sl=SG.slots(),g=SG.graphHTML(true),ln=SG.ownerLine();[S.galla,S.billsDate]=keep;
          return [sl.length,sl.filter(x=>x.st==='ok').length,sl.filter(x=>x.st==='miss').map(x=>x.h),g.includes('<svg')&&g.includes('+300')&&g.includes('-100'),ln.includes('छूटी')]}""")
        assert r[0] == 15 and r[1] == 4 and r[2][:2] == [9, 11] and len(r[2]) == 11 and r[3] and r[4], r
        await pg.evaluate("S.tab='day';showTab()"); await pg.wait_for_timeout(300)
        await pg.screenshot(path=f"{SHOTS}/5-hourly.png", full_page=True)
        print("hourly galla ok")
        # 📊 02-12: पहरा-लॉग + ECharts पहरा-चार्ट (मालिक) — कल: 8 बजे घंटी→12 मि. में गिनती, 10 बजे 2 बार टाला→45 मि., 9 बजे छूटा
        r = await pg.evaluate("""()=>{const y=new Date();y.setDate(y.getDate()-1);const d=today(y),at=(h,m)=>{const x=new Date(y);x.setHours(h,m,0,0);return x.getTime()};
          const log=[{ev:'ring',h:8,ts:at(8,5)},{ev:'ring',h:9,ts:at(9,5)},{ev:'ring',h:10,ts:at(10,0)},{ev:'snz',h:10,ts:at(10,1)},{ev:'snz',h:10,ts:at(10,21)}];
          const cnt=[{ts:at(7,10),amt:500},{ts:at(8,17),amt:800},{ts:at(10,45),amt:700}];
          const R=GTK.rows(d,log,cnt,[7,8,9,10]),s=GTK.sum(R);return [R.map(x=>x.st),R.map(x=>x.delay),R[2].rings,R[3].snz,s.pct,s.snz]}""")
        assert r[0] == ["self", "late", "miss", "vlate"] and r[1] == [0, 12, None, 45] and r[3] == 2 and r[4] == 25 and r[5] == 2, r
        await pg.evaluate("S.isOwner=true;S.tab='day';showTab()"); await pg.wait_for_timeout(1800)
        if await pg.locator(".gtk-card").count():
            for _ in range(20):  # 11-12: ECharts धीमे CI पर देर से बनता है — 6 से. तक रुको
                if await pg.locator(".gtk-card .gtk-ch canvas").count(): break
                await pg.wait_for_timeout(300)
            if not await pg.locator(".gtk-card .gtk-ch canvas").count():
                dbg = await pg.evaluate("()=>{const c=document.querySelector('.gtk-card');return [!!window.echarts,!!window.GTK,c?c.innerHTML.slice(0,600):'',document.querySelectorAll('.gtk-card').length]}")
                print("GTKDBG", dbg, [c for c in cons if 'gtk' in c or 'echarts' in c.lower() or c.startswith('warn') or c.startswith('error')][-12:])
            assert await pg.locator(".gtk-card .gtk-ch canvas").count() >= 1, "ECharts चार्ट नहीं बना"
            await pg.evaluate("document.querySelector('.gtk-card').scrollIntoView()"); await pg.wait_for_timeout(300); await pg.screenshot(path=f"{SHOTS}/6-gtk.png")
        # घंटी की पट्टी: "20 मिनट बाद" + लॉग में ring/snz
        await pg.evaluate("S.isOwner=false")
        print("gtk chart ok")
        # ⏳ 06-12: साथी के फोन पर "20 मिनट बाद" = नाम के पास उल्टी गिनती + APK को gSnz; हर बार अलग धुन; मालिक पर कुछ नहीं
        r = await pg.evaluate("""async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));const o={};const played=[];const kp=SRG.play;SRG.play=t=>played.push(t);
          document.querySelectorAll('.sgnag').forEach(x=>x.remove());S.demo=false;
          const ks=Object.keys(localStorage).filter(k=>k.startsWith('sg_snz_'));ks.forEach(k=>localStorage.removeItem(k));
          const st0=SG.state;SG.state=()=>({open:null,close:null,last:null,L:[]});const bl=window.biller;
          o.n1=SG.nag();document.getElementById('sgNag')&&document.getElementById('sgNag').remove();ks.forEach(k=>localStorage.removeItem(k));Object.keys(localStorage).filter(k=>k.startsWith('sg_snz_')).forEach(k=>localStorage.removeItem(k));
          o.n2=SG.nag();o.tones=played.slice();o.top=(document.querySelector('#sgNag span')||{}).textContent||'';
          document.querySelector('[data-sgnag="later"]').click();await W(1200);const cd=document.getElementById('sgCd');o.cd=cd?cd.textContent:'';
          o.g=SRG.gOpts();o.gs=o.g.gSnz&&o.g.gSnz>Date.now()+19*60000;
          localStorage.setItem('sg_cd',String(Date.now()+60000));SG.cdDraw();o.hot=document.getElementById('sgCd').classList.contains('hot');
          S.isOwner=true;SG.cdDraw();o.own=!!document.getElementById('sgCd');o.ownG=SRG.gOpts().gOn;S.isOwner=false;
          localStorage.setItem('sg_cd','0');SG._cdOn=false;SG.cdDraw();o.gone=!document.getElementById('sgCd');
          SG.state=st0;SRG.play=kp;S.demo=false;document.querySelectorAll('.sgnag').forEach(x=>x.remove());return o}""")
        print(r)
        assert r["n1"] and r["n2"] and len(r["tones"]) == 2 and r["tones"][0] != r["tones"][1], r
        assert "19:5" in r["cd"] and r["gs"] and r["hot"] and not r["own"] and r["ownG"] is False and r["gone"], r
        await pg.evaluate("S.tab='bill';showTab();localStorage.setItem('sg_cd',String(Date.now()+SG.CD-30000));SG.cdDraw()");await pg.wait_for_timeout(600)
        await pg.screenshot(path=f"{SHOTS}/7-cd.png",clip={"x":0,"y":0,"width":400,"height":140})
        await pg.evaluate("localStorage.setItem('sg_cd','0');SG._cdOn=false;SG.cdDraw()")
    srv.shutdown()
    assert not errs, errs
    print("✅ गल्ला-प्रबंधन टेस्ट पास")

asyncio.run(main())
