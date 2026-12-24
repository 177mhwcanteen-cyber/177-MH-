"""⚡ एक दबाव में भुगतान (24-12-2026 दौर 2, web/se-bill.js SB.oneTap): 💵 नकद मिला / 📱 UPI आ गया — एक दबाव, 5 से. "↩ बदलें", अगला काम छूते ही / ऐप पीछे जाते ही पक्का,
ऐप बीच में बंद हो तो खुलते ही पक्का; उधार, नकद+उधार, छुट्टा वाला रास्ता पहले जैसा; रुके बिल "भुगतान बाकी" में नहीं दिखते।
उपयोग: python3 tests/ektap.py <www> <shots>"""
import asyncio, functools, http.server, json, os, re, sys, threading
from playwright.async_api import async_playwright
H=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(H,".."); WWW=os.path.abspath(sys.argv[1]); SHOTS=os.path.abspath(sys.argv[2]); os.makedirs(SHOTS,exist_ok=True); PORT=8876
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
        MK="""()=>{S.tab='bill';showTab();S.settings=S.settings||{};S.settings.upi='x@upi';document.querySelectorAll('.pinlock,#sgNag').forEach(x=>x.remove());window.__m=[];if(!window.__t){window.__t=window.toast;window.toast=(m,x)=>{__m.push(m);return __t(m,x)}}
          window.__mk=async(no,t)=>{const b={no,ts:Date.now(),date:today(),by:S.uid,byName:'दिनेश जी',mode:'walk',partyName:'VIP ग्राहक',lines:[{id:'k1001',name:'TEST',unit:'pc',qty:1,rate:t,amt:t,board:t}],sub:t,disc:0,total:t,settled:false};await S.db.doc('days/'+today()+'/bills/'+no).set(b);S.dayBills=S.dayBills.filter(x=>x.no!==no).concat([b]);return b};
          window.__p=no=>((__MOCK__['days/'+today()+'/bills']||{})[no]||{})}"""
        await login();await pg.evaluate(MK)
        # 1) दो बराबर बड़े बटन; एक दबाव = शीट बंद, पट्टी; सर्वर पर 5 सेकंड बाद; "भुगतान बाकी" में नहीं
        await pg.evaluate("(async()=>{SB.settleSheet(await __mk('T1',55))})()");await pg.wait_for_selector('[data-sbone="cash"]')
        await pg.wait_for_timeout(450);g=await pg.evaluate("(()=>{const a=document.querySelector('[data-sbone=cash]').getBoundingClientRect(),b=document.querySelector('[data-sbone=upi]').getBoundingClientRect();return [Math.round(a.width),Math.round(b.width),Math.round(a.height),b.bottom<=innerHeight,!document.querySelector('[data-sbok]')]})()")
        assert abs(g[0]-g[1])<=1 and g[2]>=60 and g[3] and g[4],g;await pg.screenshot(path=SHOTS+"/ektap.png")
        await pg.evaluate("SB.HOLD=700");await pg.click('[data-sbone="cash"]');await pg.wait_for_timeout(150)
        r=await pg.evaluate("[!document.querySelector('#sheet>*'),(document.getElementById('sbHold')||{}).textContent,__p('T1').settled,SB.unpaid().some(b=>b.no==='T1'),!!localStorage.getItem('se_set1')]")
        assert r[0] and "नकद" in r[1] and "₹55" in r[1] and r[2] is False and r[3] is False and r[4],r;await pg.screenshot(path=SHOTS+"/ektap-hold.png")
        await pg.wait_for_timeout(900);r=await pg.evaluate("[__p('T1').settled,__p('T1').pay,__p('T1').payMode,!document.getElementById('sbHold'),localStorage.getItem('se_set1')]")
        assert r[0] is True and r[1]=={"cash":55,"upi":0,"udhar":0} and r[2]=="cash" and r[3] and r[4] is None,r
        # 2) ↩ बदलें: कुछ नहीं लिखा, शीट वापस; फिर UPI; अगला सामान छूते ही पक्का
        r=await pg.evaluate("""async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms)),o={};SB.HOLD=5000;const b=await __mk('T2',80);SB.settleSheet(b);document.querySelector('[data-sbone="cash"]').click();await W(50);document.querySelector('[data-sbundo]').click();await W(80);o.s=__p('T2').settled;o.open=!!document.querySelector('[data-sbone="upi"]');o.ls=localStorage.getItem('se_set1');
          document.querySelector('[data-sbone="upi"]').click();await W(700);o.h=__p('T2').settled;document.body.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));await W(150);o.p=__p('T2');o.bar=!!document.getElementById('sbHold');return o}""")
        assert r["s"] is False and r["open"] and r["ls"] is None and r["h"] is False and r["p"]["settled"] is True and r["p"]["pay"]["upi"]==80 and r["p"]["pay"]["cash"]==0 and not r["bar"],r
        # 3) दो ग्राहक लगातार: दूसरा दबाते ही पहला पक्का, किसी का भुगतान अदला-बदली नहीं; खुली शीट बंद न हो
        r=await pg.evaluate("""async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms)),o={};const a=await __mk('T3',10),b=await __mk('T4',20);SB.settleSheet(a);document.querySelector('[data-sbone="upi"]').click();SB.settleSheet(b);await W(30);SB.oneTap(b,'cash');await W(150);o.a=__p('T3').pay;o.b=__p('T4').settled;SXY.sheet();await SB.holdNow();await W(100);o.bp=__p('T4').pay;o.sheet=!!document.querySelector('.xy-sh');closeSheet();return o}""")
        assert r["a"]["upi"]==10 and r["b"] is False and r["bp"]["cash"]==20 and r["sheet"],r
        # 4) ऐप बीच में बंद → खुलते ही वही भुगतान पक्का
        await pg.evaluate("(async()=>{const b=await __mk('T5',99);localStorage.setItem('se_set1',JSON.stringify({no:'T5',date:today(),k:'upi',ts:Date.now()-60000}));SB._hold=null;b.settled=false;window.__ok=await SB.holdOld()})()");await pg.wait_for_timeout(300)
        r=await pg.evaluate("[__ok,__p('T5').pay,__p('T5').settled,localStorage.getItem('se_set1')]");assert r[0] and r[1]["upi"]==99 and r[2] and r[3] is None,r
        # 4ख) कल रात नकद दबाया, ऐप बंद, आज खुला → पैसा कल के ही गल्ले का (समय दबाने वाला; "बाद में मिला" वाली उलटी एंट्री नहीं)
        r=await pg.evaluate("""async()=>{const y=today(new Date(Date.now()-864e5)),ts=new Date(y+'T15:30:00Z').getTime();const b={no:'Y1',ts:ts-6e4,date:y,by:S.uid,byName:'दिनेश जी',mode:'walk',lines:[],total:60,settled:false};await S.db.doc('days/'+y+'/bills/Y1').set(b);localStorage.setItem('se_set1',JSON.stringify({no:'Y1',date:y,k:'cash',ts}));const ok=await SB.holdOld();await new Promise(r=>setTimeout(r,200));const x=(__MOCK__['days/'+y+'/bills']||{}).Y1||{},g=Object.values(__MOCK__['days/'+today()+'/galla']||{});return [ok,x.settled,x.pay&&x.pay.cash,x.settleTs===ts,g.filter(q=>q.late==='Y1').length]}""")
        assert r==[True,True,60,True,0],r
        # 4ग) 🏁 बिल अभी सर्वर पर जा रहा है (धीमा नेट) और भुगतान दब गया → पहले खो जाता था; अब बिल के ठीक बाद वही भुगतान भी; उधार हो तो खाते की एंट्री भी; पहली बार न जाए तो कतार में, अगली बार
        r=await pg.evaluate("""async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms)),o={},rt=S.db.runTransaction.bind(S.db);S.settings.pinEvery=false;
          S.db.runTransaction=async f=>{const L=[];await f({get:r=>r.get(),set:(r,d,x)=>L.push([r,d&&d.lines?JSON.parse(JSON.stringify(d)):d,x])});await W(1400);for(const [r,d,x] of L)await r.set(d,x)};
          const mk=(no,t)=>({no,ts:Date.now(),date:today(),by:S.uid,byName:'दिनेश जी',mode:'walk',partyName:'VIP ग्राहक',lines:[{id:'k1001',name:'TEST',unit:'pc',qty:1,rate:t,amt:t,board:t}],sub:t,disc:0,total:t,settled:false,pay:{cash:0,upi:0,udhar:0},payMode:''});
          const send=b=>{S.dayBills=S.dayBills.filter(x=>x.no!==b.no).concat([b]);const it={bill:JSON.parse(JSON.stringify(b)),done:{},localStock:true};bgCommit(it,commitBill(it))};
          const a=mk('F1',40);send(a);await W(150);SB.oneTap(a,'cash');await SB.holdNow();await W(2300);const s1=__p('F1');o.a=[s1.settled,(s1.pay||{}).cash,s1.stk,outbox().length];
          const c=mk('F2',90);send(c);await W(150);S.parties=(S.parties||[]).concat([{id:'pp1',name:'रमेश'}]);await SB.patchBill(c,{pay:{cash:0,upi:0,udhar:90},payMode:'udhar',settled:true,settleTs:Date.now(),mode:'udhar',partyId:'pp1',partyName:'रमेश'});await W(2300);const s2=__p('F2');o.c=[s2.settled,(s2.pay||{}).udhar,((__MOCK__.ledger||{}).F2||{}).amt,outbox().length];
          const d=mk('F3',70);send(d);await W(150);const od=S.db.doc.bind(S.db);let bad=1;S.db.doc=p=>{const r=od(p);if(bad&&/bills\/F3$/.test(p))r.update=()=>Promise.reject({code:'unavailable'});return r};SB.oneTap(d,'upi');await SB.holdNow();await W(2300);o.d1=[__p('F3').settled,outbox().length];
          bad=0;S.db.runTransaction=rt;await flushOutbox();await W(300);const s3=__p('F3');o.d2=[s3.settled,(s3.pay||{}).upi,outbox().length];S.db.doc=od;return o}""")
        assert r["a"]==[True,40,1,0] and r["c"]==[True,90,90,0] and r["d1"]==[False,1] and r["d2"]==[True,70,0],r
        # 5) छुट्टा गिनें (पुराना नकद रास्ता), दोबारा दबाओ = वापस; नकद+उधार वही
        r=await pg.evaluate("""async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms)),o={};const b=await __mk('T6',70);SB.settleSheet(b);document.querySelector('[data-sbpay="cash"]').click();await W(40);const g=document.getElementById('sbGiven');g.value='100';g.dispatchEvent(new Event('input',{bubbles:true}));o.chg=document.getElementById('sbChg').textContent;
          document.querySelector('[data-sbpay=""]').click();await W(40);o.back=!!document.querySelector('[data-sbone="cash"]');document.querySelector('[data-sbpay="cash"]').click();await W(40);document.querySelector('[data-sbok]').click();await W(250);o.p=__p('T6').pay;
          SB.settleSheet(await __mk('T7',50));document.querySelector('[data-sbpay="split"]').click();await W(40);o.sp=document.querySelector('[data-sbok]').disabled;closeSheet();return o}""")
        assert "30" in r["chg"] and r["back"] and r["p"]["cash"]==70 and r["sp"] is True,r
        # 6) 🔔 "नहीं हुआ" पर मामूली सूचना नहीं चढ़ती, बाद में दिखती है; "⚠" पर नई सूचना तुरंत; अपने-आप वाली याद (soft) रुकती है
        r=await pg.evaluate("""async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms)),t=()=>document.getElementById('toast').textContent,T=__t,o=[];document.getElementById('toast').hidden=true;T._imp=false;T('सेव नहीं हुआ: नेट');T('✓ जुड़ा');o.push(t());await W(3500);o.push(t());T('⚠ तारीख देख लें');T('✓ दूसरा');o.push(t());T.soft('🔐 गिनती बाकी');o.push(t());await W(3200);o.push(t());return o}""")
        assert r==['सेव नहीं हुआ: नेट','✓ जुड़ा','✓ दूसरा','✓ दूसरा','🔐 गिनती बाकी'],r
        assert not errs, errs
        await b.close();print("✅ एक दबाव में भुगतान: नकद/UPI बराबर बड़े, 5 से. में बदलें, कुछ नहीं खोता")
asyncio.run(main())
