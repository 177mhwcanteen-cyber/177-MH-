"""🖨️ रुकी पर्ची (24-12-2026, web/se-prnq.js SPQ): प्रिंटर न जुड़े → पहली बार 20 से. तक कोशिश, फिर पर्ची "रुकी" में (बिलिंग आगे, अगली पर तुरंत),
कोने का गोला (कार्ट भरी/खोज पर छिपे), शीट में सही कारण + एक कदम (Bluetooth बंद / pair नहीं / अनुमति / प्रिंटर बंद), एक-एक/सब छापना (दो बार कभी नहीं), अभी-अभी छपा था = 90 से. वाला पुराना तरीका,
आधी छपी = चेतावनी, ऐप दोबारा खुला तो हालत याद, पुराने APK पर धीमी छपाई की सलाह (दिन में 2 बार, मालिक को नहीं)।
उपयोग: python3 tests/prnq.py <www> <shots>"""
import asyncio, functools, http.server, json, os, re, sys, threading
from playwright.async_api import async_playwright
H=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(H,".."); WWW=os.path.abspath(sys.argv[1]); SHOTS=os.path.abspath(sys.argv[2]); os.makedirs(SHOTS,exist_ok=True); PORT=8862
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(("127.0.0.1",PORT),functools.partial(Q,directory=WWW));threading.Thread(target=srv.serve_forever,daemon=True).start()
MOCK=open(H+"/mock-firebase.js",encoding="utf8").read()+"\ntry{firebase.firestore.FieldValue.delete=firebase.firestore.FieldValue.delete||(()=>null)}catch(e){}\n"+open(os.path.join(R,"node_modules/jsbarcode/dist/JsBarcode.all.min.js"),encoding="utf8").read()
CFG="""window.SE_CONFIG={org:"mh177",firebase:{apiKey:"TEST",projectId:"t"},ownerHash:"465bf0ff70fca5f4025f1dab7dd7a1ad8298b39f1635f64b0ad3cfa0bb78c334",ownerName:"विक्रम जी",updateUrl:"",photoUrl:""};"""
errs=[]
async def main():
    users={"sabziexpress3600@gmail.com":{"uid":"own","pw":"secret123"}}
    async with async_playwright() as p:
        b=await p.chromium.launch();ctx=await b.new_context(viewport={"width":400,"height":860},service_workers="block")
        pg=await ctx.new_page();pg.on("pageerror",lambda e: errs.append(str(e)))
        await pg.add_init_script(f"window.__MOCK__={{}};window.__USERS__={json.dumps(users)};window.print=()=>{{}};window.confirm=()=>true;window.alert=()=>{{}};")
        await pg.route("**/lib/vendor.js",lambda r: r.fulfill(body=MOCK,content_type="application/javascript"))
        await pg.route("**/config.js",lambda r: r.fulfill(body=CFG,content_type="application/javascript"))
        await pg.route("**/migrate.json",lambda r: r.fulfill(body=open(os.path.join(H,"fixture-migrate.json"),encoding="utf8").read(),content_type="application/json"))
        await pg.route(re.compile(r"^(?!http://127\.0\.0\.1).*"),lambda r: r.abort())
        async def login():
            await pg.goto(f"http://127.0.0.1:{PORT}/index.html");await pg.wait_for_selector("#lock:not([hidden])")
            await pg.click('[data-lg="to-owner"]');await pg.fill("#lgEmail","sabziexpress3600@gmail.com");await pg.fill("#lgPass","secret123")
            await pg.click('[data-lg="owner-go"]');await pg.wait_for_selector("#lock",state="hidden");await pg.wait_for_timeout(1200)
        FAKE="""()=>{const N=window.SENative;window.__c=[];window.__down=1;window.__half=0;window.__old=0;N.BtPrinter={print:async a=>{__c.push(Date.now());if(__half){__half=0;throw new Error('Broken pipe')}
            if(window.__bt===0){const e=new Error('प्रिंटर से जुड़ नहीं पाए — प्रिंटर चालू है? फोन का Bluetooth चालू करें');e.code='NOCONN';throw e}if(__down){const e=new Error('प्रिंटर से जुड़ नहीं पाए — read failed');e.code='NOCONN';throw e}if(__old){await new Promise(r=>setTimeout(r,80));return {conn:7000,send:2700}}return {conn:0,send:900,reuse:true}},warm:async()=>window.__bt===0?{ok:false,err:'फोन का Bluetooth चालू करें'}:__down?{ok:false,err:'read failed'}:{ok:true},release:async()=>({ok:true}),list:async()=>{if(window.__bt===0)throw new Error('फोन का Bluetooth चालू करें');return {devices:window.__dev||[{address:'AA:BB:CC',name:'P58'}]}},btOn:async()=>{window.__on=(window.__on||0)+1;window.__bt=1;window.__down=0;return {on:true}}};
          SE.isNative=true;localStorage.setItem('se_prn','AA:BB:CC');localStorage.setItem('se_prn_t','escpos');localStorage.setItem('se_autoprn','1');SE.PRN_GAP=[60,60,60];SPQ.SHORT=400;S.isOwner=false;S.staff='दिनेश जी';
          window.__m=[];const t=window.toast;window.toast=(m,x)=>{__m.push(m);return t(m,x)};
          window.__b=(no,t)=>({no,ts:Date.now(),date:today(),by:S.uid,byName:'दिनेश जी',mode:'walk',partyName:'VIP ग्राहक',lines:[{id:'k1',name:'TEST',unit:'pc',qty:1,rate:t,amt:t,board:t}],sub:t,disc:0,total:t,pay:{cash:t,upi:0,udhar:0},payMode:'cash',settled:true})}"""
        await login();await pg.evaluate("S.tab='bill';showTab()");await pg.evaluate(FAKE)
        # 1) प्रिंटर बंद: पहली पर्ची थोड़ी देर कोशिश, फिर रुकी; अगली दो पर कोई इंतज़ार नहीं — कतार आगे वालों को नहीं रोकती
        r=await pg.evaluate("""async()=>{localStorage.removeItem('se_prnLast');const o={},B=[__b('T1',10),__b('T2',20),__b('T3',30)];S.dayBills=B.slice();
          let t=Date.now();await printBill(B[0],true);o.t1=Date.now()-t;o.c1=__c.length;t=Date.now();await printBill(B[1],true);await printBill(B[2],true);o.t2=Date.now()-t;o.c2=__c.length;
          o.list=SPQ.list().map(x=>[x.no,x.total,x.half]);o.streak=SPQ.streak;o.msg=__m.slice();o.chip=(document.getElementById('spqChip')||{}).textContent;o.cls=(document.getElementById('spqChip')||{}).className;
          S.cart.push({id:'k1',key:'z',name:'TEST',unit:'pc',qty:1,rate:5,amt:5});renderCart();o.hid=!document.getElementById('spqChip');S.cart.length=0;renderCart();o.back=!!document.getElementById('spqChip');return o}""")
        print({k:v for k,v in r.items() if k!="msg"},r["msg"])
        assert r["c1"]>=3 and r["t1"]<2500 and r["c2"]==r["c1"]+2 and r["t2"]<900, r
        assert [x[0] for x in r["list"]]==["T1","T2","T3"] and all(x[2]==0 for x in r["list"]) and r["streak"]==3, r
        assert any("प्रिंटर नहीं जुड़ रहा" in m for m in r["msg"]) and any("रुकी" in m and "बिलिंग चालू" in m for m in r["msg"]) and not any("दूसरे फ़ोन" in m for m in r["msg"]), r["msg"]
        assert sum("रुकी" in m for m in r["msg"])==1, "हर बिल पर वही संदेश नहीं"
        assert "3" in r["chip"] and r["cls"]=="bad" and r["hid"] and r["back"], r
        # 2) शीट: 3 कदम + सूची; प्रिंटर चालू → एक छापो (एक ही बार), फिर सब
        await pg.click("#spqChip");await pg.wait_for_timeout(200);t=await pg.inner_text("#spqBody");assert "प्रिंटर बंद है या दूर है" in t and "फिर देखें" in t and "T1" in t and "सब 3 छापें" in t, t
        await pg.screenshot(path=SHOTS+"/prnq.png")
        q=await pg.evaluate("""async()=>{__down=0;const W=ms=>new Promise(r=>setTimeout(r,ms)),o={};const n0=__c.length;document.querySelector('[data-spqp$="|T2"]').click();await W(500);o.one=__c.length-n0;o.l1=SPQ.list().map(x=>x.no);o.t=document.getElementById('spqBody').textContent;
          document.querySelector('[data-spq="all"]').click();await W(900);o.all=__c.length-n0;o.l2=SPQ.list().length;o.chip=!!document.getElementById('spqChip');o.streak=SPQ.streak;closeSheet();return o}""")
        print({k:v for k,v in q.items() if k!="t"})
        assert q["one"]==1 and q["l1"]==["T1","T3"] and "छपी" in q["t"] and q["all"]==3 and q["l2"]==0 and not q["chip"] and q["streak"]==0, q
        # 3) अभी-अभी छपा था और अब नहीं जुड़ रहा = दूसरा फ़ोन → पुराना लंबा इंतज़ार, अपने-आप छपे
        w=await pg.evaluate("""async()=>{__m.length=0;__down=1;setTimeout(()=>{__down=0},500);const B=__b('T5',50);S.dayBills.push(B);const n=__c.length;await printBill(B,true);return {n:__c.length-n,l:SPQ.list().length,m:__m.slice(),w:SPQ.wait()}}""")
        assert w["n"]>=3 and w["l"]==0 and w["m"][0].startswith("प्रिंटर दूसरे फ़ोन") and w["w"]==90000, w
        # 4) बीच में टूटी (Broken pipe) = रुकी सूची में चेतावनी के साथ, अपने-आप दोबारा नहीं
        h=await pg.evaluate("""async()=>{__half=1;const B=__b('T6',60);S.dayBills.push(B);const n=__c.length;await printBill(B,true);const o={n:__c.length-n,l:SPQ.list(),b:SPQ.body()};SPQ.drop(o.l[0].k);return o}""")
        assert h["n"]==1 and h["l"][0]["half"]==1 and "आधी छपी" in h["b"], h
        # 5) पुराना APK: धीमी छपाई पर सलाह; दोबारा तुरंत नहीं; मालिक को नहीं
        s=await pg.evaluate("""async()=>{const o={};localStorage.removeItem('se_prnTip');SPQ.tip({conn:7000,send:2700},9700);o.a=!!document.getElementById('spqTip');o.t=(document.getElementById('spqTip')||{}).textContent;document.querySelector('[data-spqt="x"]').click();
          SPQ.tip({conn:7000,send:2700},9700);o.b=!!document.getElementById('spqTip');localStorage.removeItem('se_prnTip');SPQ.tip({conn:0,send:900,reuse:true},9700);o.c=!!document.getElementById('spqTip');S.isOwner=true;SPQ.tip({conn:7000,send:2700},9700);o.d=!!document.getElementById('spqTip');return o}""")
        assert s["a"] and "10 सेकंड" in s["t"] and not s["b"] and not s["c"] and not s["d"], s
        # 6) 🩺 सही कारण: Bluetooth बंद → कोई इंतज़ार नहीं, एक बटन, चालू होते ही वही पर्ची अपने-आप एक बार
        d=await pg.evaluate("""async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms)),o={};S.isOwner=false;SPQ.streak=0;localStorage.setItem('se_prnLast',JSON.stringify({r:'bill',ts:Date.now()}));window.__down=0;window.__bt=0;__m.length=0;const B=__b('T7',70);S.dayBills.push(B);
          let n=__c.length,t=Date.now();await printBill(B,true);await W(100);o.ms=Date.now()-t;o.n=__c.length-n;o.why=SPQ.why;o.msg=__m.join('|');SPQ.sheet();o.t=document.getElementById('spqBody').textContent;n=__c.length;
          document.querySelector('[data-spq="bton"]').click();await W(2200);o.p=__c.length-n;o.l=SPQ.list().length;o.on=window.__on;o.w2=SPQ.why;closeSheet();
          /* 🔗 pair: सूची में यह प्रिंटर नहीं */window.__down=1;window.__dev=[{address:'ZZ',name:'दूसरा'}];const C=__b('T8',80);S.dayBills.push(C);localStorage.removeItem('se_prnLast');await printBill(C,true);await W(100);o.pair=SPQ.why;o.pt=SPQ.body().replace(/<[^>]+>/g,' ');
          /* 🔌 off + "फिर देखें" */window.__dev=null;await SPQ.test();o.off=SPQ.why;window.__down=0;SPQ.sheet();n=__c.length;o.tst=await SPQ.test();o.tn=__c.length-n;o.st=SPQ.streak;SPQ.drop(SPQ.list().map(x=>x.k)[0]);closeSheet();
          /* 📵 पहला सामान डालते ही पट्टी, 10 मिनट में एक बार */window.__bt=0;SE._warmAt=0;SPQ._pre=0;SE.prnWarm();await W(60);o.pre=(document.getElementById('spqPre')||{}).textContent;document.querySelector('[data-spqb="x"]').click();SE._warmAt=0;SE.prnWarm();await W(60);o.pre2=!!document.getElementById('spqPre');window.__bt=1;
          /* पुराना APK (btOn नहीं) = रास्ता लिखा दिखे, कुछ न टूटे */const k=SENative.BtPrinter.btOn;SENative.BtPrinter.btOn=async()=>{throw new Error('"BtPrinter.btOn()" is not implemented on android')};SPQ.why='bt';SPQ.streak=1;SPQ.sheet();o.old=await SPQ.btOn();o.ot=document.getElementById('spqMsg').textContent;SENative.BtPrinter.btOn=k;closeSheet();SPQ.streak=0;return o}""")
        print({k:v for k,v in d.items() if k not in("t","pt")})
        assert d["n"]==1 and d["ms"]<900 and d["why"]=="bt" and "Bluetooth बंद है" in d["msg"], d
        assert "इस फ़ोन का Bluetooth बंद है" in d["t"] and "प्रिंटर बंद है" not in d["t"] and d["p"]==1 and d["l"]==0 and d["on"]==1 and d["w2"]=="", d
        assert d["pair"]=="pair" and "जुड़ा नहीं रहा" in d["pt"] and d["off"]=="off" and d["tst"] is True and d["tn"]==0 and d["st"]==0, d
        assert "Bluetooth बंद है" in d["pre"] and d["pre2"] is False and d["old"] is False and "पट्टी नीचे खींचें" in d["ot"], d
        # 6) ऐप दोबारा खुला: पिछली बार नहीं जुड़ा था → इंतज़ार नहीं
        await pg.evaluate("localStorage.setItem('se_prnErr',JSON.stringify({ts:Date.now()+1000,c:'NOCONN',n:2}))");await login()
        assert await pg.evaluate("SPQ.streak")==2 and await pg.evaluate("SPQ.wait()")==0
        assert not errs, errs
        await b.close();print("✅ रुकी पर्ची: बिलिंग नहीं रुकती, साफ़ कदम, एक-एक/सब, दो बार कभी नहीं, पुराने APK की सलाह")
asyncio.run(main())
