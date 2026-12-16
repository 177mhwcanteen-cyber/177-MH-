"""🔌 बिल छपाई तेज़ (13-12-2026, विक्रम जी — Sentry CANTEEN-1: 9-14 से., उसमें 5.9 से. सिर्फ़ Bluetooth जुड़ना): बिल-प्रिंटर का जुड़ाव
60 से. खुला (keep), आगे की खाली बाइट (lead) APK को, लेबल पर नहीं, se_prnKeep=0 = पुराना तरीका, सामान आते ही SE.prnWarm (20 से. में एक बार,
छपाई चलते नहीं, पुराना APK चुपचाप)। पर्ची कभी दो बार नहीं, बिलिंग कभी नहीं रुकती।
🤝 13-12 (विक्रम जी: बिलिंग दिनेश जी के फ़ोन से, कभी-कभी मालिक के फ़ोन से उसी प्रिंटर पर): मालिक का फ़ोन जुड़ाव नहीं पकड़ता;
प्रिंटर दूसरे फ़ोन से जुड़ा (APK "NOCONN" = कुछ नहीं छपा) → बिल कतार में, छोटा संदेश, अपने-आप दोबारा, एक ही बार छपे;
मालिक का फ़ोन settings/main.prnWant लिखता है → साथी-फ़ोन जुड़ाव छोड़ता है (SE.prnRelease)।"""
import asyncio, json, os, sys, threading, http.server, functools, re
from playwright.async_api import async_playwright
H=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(H,".."); WWW=os.path.abspath(sys.argv[1]); SHOTS=os.path.abspath(sys.argv[2]); os.makedirs(SHOTS,exist_ok=True); PORT=8851
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(("127.0.0.1",PORT),functools.partial(Q,directory=WWW));threading.Thread(target=srv.serve_forever,daemon=True).start()
MOCK=open(H+"/mock-firebase.js",encoding="utf8").read()+"\ntry{firebase.firestore.FieldValue.delete=firebase.firestore.FieldValue.delete||(()=>null)}catch(e){}\n"+open(os.path.join(R,"node_modules/jsbarcode/dist/JsBarcode.all.min.js"),encoding="utf8").read()
CFG="""window.SE_CONFIG={org:"mh177",firebase:{apiKey:"TEST",projectId:"t"},ownerHash:"465bf0ff70fca5f4025f1dab7dd7a1ad8298b39f1635f64b0ad3cfa0bb78c334",ownerName:"विक्रम जी",updateUrl:"",photoUrl:""};"""
errs=[]
async def page(b,mock,users):
    ctx=await b.new_context(viewport={"width":400,"height":860},service_workers="block")
    pg=await ctx.new_page();pg.on("pageerror",lambda e: errs.append(str(e)))
    await pg.add_init_script(f"window.__MOCK__={json.dumps(mock)};window.__USERS__={json.dumps(users)};window.print=()=>{{}};window.confirm=()=>true;window.alert=()=>{{}};window.open=()=>({{}});")
    await pg.route("**/lib/vendor.js",lambda r: r.fulfill(body=MOCK,content_type="application/javascript"))
    await pg.route("**/config.js",lambda r: r.fulfill(body=CFG,content_type="application/javascript"))
    await pg.route("**/migrate.json",lambda r: r.fulfill(body=open(os.path.join(H,"fixture-migrate.json"),encoding="utf8").read(),content_type="application/json"))
    await pg.route(re.compile(r"^(?!http://127\.0\.0\.1).*"),lambda r: r.abort())
    await pg.goto(f"http://127.0.0.1:{PORT}/index.html");await pg.wait_for_selector("#lock:not([hidden])")
    return pg
async def staff(pg):
    for d in "8209593527": await pg.click(f'#lock [data-k="{d}"]')
    for d in "482916": await pg.click(f'#lock [data-k="{d}"]')
    await pg.wait_for_selector("#lock",state="hidden");await pg.wait_for_timeout(1200)
    await pg.evaluate("document.querySelectorAll('.pinlock,#sgNag,.sgnag').forEach(x=>x.remove())")
async def owner(pg):
    await pg.click('[data-lg="to-owner"]');await pg.fill("#lgEmail","sabziexpress3600@gmail.com");await pg.fill("#lgPass","secret123")
    await pg.click('[data-lg="owner-go"]');await pg.wait_for_selector("#lock",state="hidden");await pg.wait_for_timeout(1200)
async def main():
    users={"sabziexpress3600@gmail.com":{"uid":"own","pw":"secret123"}}
    async with async_playwright() as p:
        b=await p.chromium.launch()
        pg=await page(b,{},users);await owner(pg)
        await pg.evaluate("S.tab='set';showTab()");await pg.wait_for_timeout(300);await pg.click("[data-migrate]");await pg.wait_for_timeout(2500)
        r=await pg.evaluate("""async()=>{const W=ms=>new Promise(z=>setTimeout(z,ms));const o={};const N=window.SENative;
          const pc=[],wc=[];let oldApk=false,failFirst=0;
          const rc=[];let noConn=0,broken=0;const ok=[];
          N.BtPrinter={print:async a=>{pc.push({...a,data:undefined});if(failFirst){failFirst--;throw new Error('read failed, socket might closed or timeout')}
              if(noConn){noConn--;const e=new Error('प्रिंटर से जुड़ नहीं पाए — प्रिंटर चालू है? read failed');e.code='NOCONN';throw e}
              if(broken){broken--;throw new Error('Broken pipe')}
              ok.push(a.data);
              return pc.length===1?{conn:5900,send:2700,insec:false,reuse:false,again:false}:{conn:0,send:900,insec:false,reuse:true,again:false}},
            warm:async a=>{wc.push(a);if(oldApk)throw new Error('"warm" is not implemented on android');return {ok:true,conn:5000}},
            release:async a=>{rc.push(a);return {ok:true,had:true}}};
          const was=SE.isNative;SE.isNative=true;localStorage.setItem('se_prn','AA:BB:CC');localStorage.setItem('se_prn_t','escpos');
          /* 0) मालिक का फ़ोन अपने-आप जुड़ाव नहीं पकड़ता (दिनेश जी के बिल न रुकें); साथी का फ़ोन 60 से. */
          localStorage.removeItem('se_prnKeep');o.ownK=SE.prnKeep();const wasO=S.isOwner;S.isOwner=false;o.stK=SE.prnKeep();S.isOwner=wasO;
          localStorage.setItem('se_prnKeep','60000');
          /* 1) बिल: जुड़ाव 60 से. खुला + आगे की खाली बाइट गिनती APK को */
          await SE.rawPrint('AA:BB:CC',btoa('\x1b@BILL'),'bill');o.k1=pc[0].keep;o.l1=pc[0].lead;o.L=SE.PAD.lead;
          /* 2) दूसरा बिल पुराने जुड़ाव पर — se_prnLast में "पहले से जुड़ा" */
          await SE.rawPrint('AA:BB:CC',btoa('\x1b@BILL2'),'bill');o.last=SFP.lastTxt();o.n2=pc.length;
          /* 3) लेबल (TSPL/label) पर keep नहीं — पहले जैसा छापो-बंद करो (अलग पता: बिल-प्रिंटर पर लेबल = प्रिंटर-पहरा SPG पूछता है) */
          await SE.rawPrint('DD:EE:FF',btoa('SIZE'),'label');o.k3=pc[2].keep;o.l3=pc[2].lead;
          /* 4) se_prnKeep=0 → पुराना तरीका */
          localStorage.setItem('se_prnKeep','0');await SE.rawPrint('AA:BB:CC',btoa('\x1b@B'),'bill');o.k4=pc[3].keep;o.w0=SE.prnWarm();localStorage.setItem('se_prnKeep','60000');
          /* 5) जुड़ना फेल (कुछ छपा नहीं) → एक बार दोबारा, वही keep — पर्ची एक ही बार */
          failFirst=1;const before=pc.length;await SE.rawPrint('AA:BB:CC',btoa('\x1b@B5'),'bill');o.n5=pc.length-before;o.k5=pc[pc.length-1].keep;
          /* 6) पहले से जोड़ना: 20 से. में एक ही बार, छपाई चलते नहीं */
          SE._warmAt=0;o.w1=SE.prnWarm();o.w2=SE.prnWarm();o.wc=wc.length;o.wk=wc[0]&&wc[0].keep;o.wa=wc[0]&&wc[0].address;
          SE._warmAt=0;SE.printBusy=1;o.wBusy=SE.prnWarm();SE.printBusy=0;
          /* 7) पुराना APK (warm नहीं) → चुपचाप, कोई गलती नहीं */
          oldApk=true;SE._warmAt=0;o.wOld=SE.prnWarm();await W(50);
          /* 8) बिल में सामान डालते ही अपने-आप पहले से जोड़ना (बिल बनते ही छापें चालू) */
          oldApk=false;SE._warmAt=0;const w8=wc.length;S.tab='bill';showTab();await W(300);
          const it=S.items.find(i=>i.active!==false&&+i.sale>0);S.cart=[];S.mode=S.mode==='inst'?'walk':S.mode;
          if(it){S.cart.push({key:'t',id:it.id,name:it.name,unit:it.unit||'pc',qty:1,rate:+it.sale,board:+it.sale,cost:0,changed:false,free:false,amt:+it.sale});renderCart()}
          await W(100);o.cartN=S.cart.length;o.w8=wc.length-w8;
          localStorage.setItem('se_autoprn','0');SE._warmAt=0;const w9=wc.length;renderCart();await W(100);o.w9=wc.length-w9;localStorage.removeItem('se_autoprn');
          /* 10) प्रिंटर दूसरे फ़ोन से जुड़ा (NOCONN ×2) → संदेश, कतार में रहकर अपने-आप छपा, एक ही बार; मालिक ने prnWant लिखा */
          o.rc0=rc.length;const msgs=[];const pm=SE.prnMsg;SE.prnMsg=m=>{msgs.push(m);pm(m)};SE.PRN_GAP=[100,100,100];SE._askAt=0;
          noConn=2;let b10=pc.length,k10=ok.length;const r10=await SE.rawPrint('AA:BB:CC',btoa('\x1b@B10'),'bill');
          o.c10=pc.length-b10;o.ok10=ok.length-k10;o.m10=msgs.slice();o.wait10=r10&&r10.wait>0;o.last10=JSON.parse(localStorage.getItem('se_prnLast')||'{}').tries;
          await W(200);const sd=await S.db.doc('settings/main').get();o.want=sd.exists&&sd.data().prnWant||null;o.uid=S.uid;
          o.rcSelf=rc.length;/* अपना ही prnWant → अपना फ़ोन कुछ न छोड़े */
          /* 11) छपाई शुरू होने के बाद की गलती (Broken pipe) → दोबारा नहीं (आधी पर्ची दो बार न छपे) */
          broken=1;let b11=pc.length,e11='';try{await SE.rawPrint('AA:BB:CC',btoa('\x1b@B11'),'bill')}catch(e){e11=String(e&&e.message||e)}o.c11=pc.length-b11;o.e11=e11;
          /* 12) प्रिंटर कभी न मिले → तय समय बाद गलती, कतार अगले बिल के लिए खुली */
          SE.PRN_WAIT=500;noConn=1000;let b12=pc.length,e12='';try{await SE.rawPrint('AA:BB:CC',btoa('\x1b@B12'),'bill')}catch(e){e12=e&&e.code||''}
          o.c12=pc.length-b12;o.e12=e12;noConn=0;SE.PRN_WAIT=90000;let k13=ok.length;await SE.rawPrint('AA:BB:CC',btoa('\x1b@B13'),'bill');o.ok13=ok.length-k13;
          /* 13) साथी-फ़ोन: मालिक ने माँगा → जुड़ाव छोड़ो (एक बार), कुछ देर पहले से न जोड़ो; दूसरा पता / वही माँग / अपनी माँग पर नहीं */
          const rc1=rc.length;SE._relSeen=null;o.r1=SE.prnRelease({a:'AA:BB:CC',ts:111,by:'dinesh'});await W(30);o.rcA=rc.length>rc1&&rc[rc.length-1].address;
          o.r2=SE.prnRelease({a:'AA:BB:CC',ts:111,by:'dinesh'});o.r3=SE.prnRelease({a:'ZZ:ZZ',ts:112,by:'dinesh'});o.r4=SE.prnRelease({a:'AA:BB:CC',ts:113,by:S.uid});
          o.rcN=rc.length-rc1;o.wAfter=SE.prnWarm();
          delete N.BtPrinter.release;o.r5=SE.prnRelease({a:'AA:BB:CC',ts:114,by:'dinesh'});SE.prnMsg=pm;SE.PRN_GAP=[1500,1500,3000];SE._warmAt=0;
          S.cart=[];renderCart();SE.isNative=was;localStorage.removeItem('se_prnKeep');localStorage.removeItem('se_prn');localStorage.removeItem('se_prn_t');localStorage.removeItem('se_prnLast');return o}""")
        print(r,flush=True)
        assert r["ownK"]==0 and r["stK"]==60000, r
        assert r["k1"]==60000 and r["l1"]==r["L"]==256, r
        assert r["n2"]==2 and "पहले से जुड़ा" in r["last"], r
        assert r["k3"]==0 and r["l3"]==0, r
        assert r["k4"]==0 and r["w0"] is False, r
        assert r["n5"]==2 and r["k5"]==60000, r
        assert r["w1"] is True and r["w2"] is False and r["wc"]>=1 and r["wk"]==60000 and r["wa"]=="AA:BB:CC" and r["wBusy"] is False, r
        assert r["wOld"] is True, r
        assert r["cartN"]>=1 and r["w8"]==1 and r["w9"]==0, r
        assert r["rc0"]==0 and r["c10"]==3 and r["ok10"]==1 and r["wait10"] and r["last10"]==2, r
        assert r["m10"] and r["m10"][0]=="प्रिंटर दूसरे फ़ोन से जुड़ा है, छप रहा है…" and "छप गया" in r["m10"][-1], r
        assert r["want"] and r["want"]["a"]=="AA:BB:CC" and r["want"]["by"]==r["uid"] and r["rcSelf"]==0, r
        assert r["c11"]==1 and "Broken pipe" in r["e11"], r
        assert r["e12"]=="NOCONN" and 2<=r["c12"]<=8 and r["ok13"]==1, r
        assert r["r1"] is True and r["rcA"]=="AA:BB:CC" and r["r2"] is False and r["r3"] is False and r["r4"] is False and r["rcN"]==1 and r["wAfter"] is False and r["r5"] is True, r
        # Java: जुड़ाव खुला, warm, टूटा पुराना जुड़ाव सिर्फ़ खाली बाइट के अंदर दोबारा (पर्ची दो बार नहीं)
        JD=os.path.join(R,"android/app/src/main/java/in"); j=open(os.path.join(JD,"bhairav" if os.path.isdir(os.path.join(JD,"bhairav")) else "mh"+"177","canteen","BtPrinterPlugin.java"),encoding="utf8").read()  # 🔁 16-12: mh-sync से भैरव में भी चले
        for k in ["public void warm(","holdLive(","SafeRetry","safeUpTo","ACTION_ACL_DISCONNECTED","call.getInt(\"keep\", 0)","call.getInt(\"lead\", 0)","public void release(","\"NOCONN\")","connecting = false"]:
            assert k in j, k
        # se-watch: फोन अटका रिपोर्ट में समय + पिछले निशान
        w=open(os.path.join(R,"web/se-watch.js"),encoding="utf8").read();assert "at:Math.round(e.startTime" in w and "last:crumbs" in w
        ih=open(os.path.join(R,"web/index.html"),encoding="utf8").read();assert "SE.prnRelease(S.settings.prnWant)" in ih
        assert not errs, errs
        print("✅ छपाई-जुड़ाव (prnkeep) टेस्ट पास")
        await b.close()
asyncio.run(main())
