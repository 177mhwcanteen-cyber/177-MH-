"""🏭 कंपनी-वार माँग (14-12-2026, विक्रम जी): SDM — A2 हिसाब (वज़न, उछाल-काट, lead+3, पेटी, माइनस = पहले गिनती, मरा माल),
🔍 पॉपअप का तीसरा खाना, कंपनी-समूह (+ 🏷 लोकल), माँग-थैला (days/_mang/meta/thaila, किसने), 🧠 सुझाव सब डालो, सप्लायर-वार पर्ची
(साथी को कोई भाव नहीं), dsale एक बार लिखा (दोबारा बिल नहीं पढ़े), मिलान (✅ ⚠ ❌ ➕), साथी को हफ़्ते का ₹ नहीं, कंपनी भरें, sup.json (bahi.py)।
उपयोग: python3 tests/dem.py <www> <shots>"""
import asyncio, json, os, sys, threading, http.server, functools, re, subprocess, tempfile, shutil
from playwright.async_api import async_playwright
H=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(H,".."); WWW=os.path.abspath(sys.argv[1]); SHOTS=os.path.abspath(sys.argv[2]); os.makedirs(SHOTS,exist_ok=True); PORT=8871
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(("127.0.0.1",PORT),functools.partial(Q,directory=WWW));threading.Thread(target=srv.serve_forever,daemon=True).start()
MOCK=open(H+"/mock-firebase.js",encoding="utf8").read()+"\ntry{firebase.firestore.FieldValue.delete=firebase.firestore.FieldValue.delete||(()=>null)}catch(e){}\n"+open(os.path.join(R,"node_modules/jsbarcode/dist/JsBarcode.all.min.js"),encoding="utf8").read()
CFG="""window.SE_CONFIG={org:"mh177",firebase:{apiKey:"TEST",projectId:"t"},ownerHash:"465bf0ff70fca5f4025f1dab7dd7a1ad8298b39f1635f64b0ad3cfa0bb78c334",ownerName:"विक्रम जी",updateUrl:"",photoUrl:""};"""
SUP={"_org":"mh177","v":1,"items":{"k1001":{"s":"RAMESH SALES","d":"2026-12-10","pk":12,"q":24}},"bc":{},"nm":{}}
errs=[]
def cli():
    """bahi.py build → web/data/kharid/sup.json: आख़िरी सप्लायर, पेटी, कोई भाव नहीं, _org"""
    T=tempfile.mkdtemp();B=os.path.join(T,"docs","खरीद-बही","data")
    os.makedirs(os.path.join(B,"bills"));os.makedirs(os.path.join(B,"fp"));os.makedirs(os.path.join(T,"web"))
    open(os.path.join(T,"web","config.js"),"w").write('window.SE_CONFIG={org:"mh177"}')
    bl=lambda nm,d,sup,lines:json.dump({"sup":sup,"no":nm,"date":d,"total":sum(l["qty"]*l["rate"] for l in lines),"pay":"नकद","lines":lines},open(os.path.join(B,"bills",nm+".json"),"w"),ensure_ascii=False)
    bl("a1","2026-12-01","GOPAL DAS BISHAN DAS (कृषि मंडी)",[{"nm":"CADBURY 10","qty":2,"u":"box","rate":240,"uc":10,"iid":"g-cad"},{"nm":"TUAR DAL","qty":10,"u":"kg","rate":120,"fit":{"g-toor":0.5}}])
    bl("a2","2026-12-05","RAMESH SALES",[{"nm":"CADBURY 10","qty":24,"u":"pcs","rate":10,"pp":24,"iid":"g-cad"},{"nm":"WAGES","qty":1,"u":"pcs","rate":10},{"nm":"PARLE G","qty":5,"u":"pkt","rate":50,"bc":"8901719110047"}])
    r=subprocess.run(["python3",os.path.join(R,"scripts/bahi.py"),"build"],env={**os.environ,"BAHI_ROOT":T},capture_output=True,text=True);assert r.returncode==0, r.stdout+r.stderr
    j=json.load(open(os.path.join(T,"web/data/kharid/sup.json")));s=json.dumps(j,ensure_ascii=False)
    assert j["_org"]=="mh177" and j["items"]["g-cad"]["s"]=="RAMESH SALES" and j["items"]["g-cad"]["pk"]==24 and j["items"]["g-toor"]["pk"]==2 and j["items"]["g-toor"]["q"]==20, j
    assert "8901719110047" in j["bc"] and "WAGES" not in s and '"rate"' not in s and '"c"' not in s, j
    shutil.rmtree(T);print("✓ bahi.py → sup.json (सप्लायर, पेटी, बिना भाव)")
async def page(b,mock,users,org="mh177"):
    ctx=await b.new_context(viewport={"width":360,"height":800},service_workers="block")
    pg=await ctx.new_page();pg.on("pageerror",lambda e: errs.append(str(e)))
    await pg.add_init_script(f"window.__MOCK__={json.dumps(mock)};window.__USERS__={json.dumps(users)};window.print=()=>{{}};window.confirm=()=>true;window.alert=()=>{{}};window.open=()=>({{}});")
    await pg.add_init_script("try{const d=new Date(),t=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');localStorage.setItem('se_night',t);localStorage.setItem('se_night_st',t)}catch(e){}")
    await pg.route("**/lib/vendor.js",lambda r: r.fulfill(body=MOCK,content_type="application/javascript"))
    await pg.route("**/config.js",lambda r: r.fulfill(body=CFG,content_type="application/javascript"))
    await pg.route("**/migrate.json",lambda r: r.fulfill(body=open(os.path.join(H,"fixture-migrate.json"),encoding="utf8").read(),content_type="application/json"))
    await pg.route("**/data/kharid/sup.json*",lambda r: r.fulfill(body=json.dumps({**SUP,"_org":org}),content_type="application/json"))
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
    cli()
    users={"sabziexpress3600@gmail.com":{"uid":"own","pw":"secret123"}}
    async with async_playwright() as p:
        b=await p.chromium.launch()
        pg=await page(b,{},users);await owner(pg)
        await pg.evaluate("S.tab='set';showTab()");await pg.wait_for_timeout(300);await pg.click("[data-migrate]");await pg.wait_for_timeout(2500)
        await pg.evaluate("S.tab='set';showTab()");await pg.wait_for_timeout(300)
        await pg.fill("#stName","दिनेश जी");await pg.fill("#stPhone","8209593527");await pg.fill("#stPin","482916");await pg.click("[data-staffadd]");await pg.wait_for_timeout(800)
        # ---- A2 शुद्ध हिसाब ----
        r=await pg.evaluate("""()=>{const o={},c=(s,st,x)=>SDM.calc(s,st,x||{}),F=(k,v)=>Array(k).fill(v);
          let x=c(F(28,2),10);o.a=[x.avg,x.dl,x.need,x.st];x=c(F(28,2),9);o.b=[x.need,x.sugg];o.pk=c(F(28,2),9,{pk:12}).sugg;
          o.w=c([...F(21,1),...F(7,3)],100).avg;x=c([...F(27,1),100],100);o.sp=[x.cap,x.clip,x.avg];
          o.lead=[c(F(28,1),6,{lead:4}).need,c(F(28,1),7,{lead:4}).need];x=c(F(28,1),-3);o.neg=[x.st,x.sugg,x.need];o.nt=c(F(28,1),null);o.nt=[o.nt.st,o.nt.need,o.nt.sugg];o.cl2=c([...F(26,0),1,5],100);o.cl2=[o.cl2.cap,o.cl2.clip];
          x=c(F(30,0),5);o.dead=[x.st,x.need];o.young=c(F(10,0),5).st;x=c(F(28,1),0);o.out=[x.st,x.sugg];const ov=(...a)=>SDM.over(...a);o.ov=[ov(10,5,1),ov(40,5,1),ov(40,5,1,{pk:48}),ov(5,0,0,{dead:true}),ov(3,0,0)];o.ov=o.ov.map(v=>v?[v.dead,v.days,/ज़्यादा|बिक नहीं/.test(v.txt)]:null);return o}""")
        print(r)
        assert r["a"]==[2,5,False,"low"] and r["b"]==[True,19] and r["pk"]==24 and r["w"]==1.8, r
        assert r["sp"][0]==3 and r["sp"][1]==1 and abs(r["sp"][2]-39/35)<0.002 and r["lead"]==[True,False], r
        assert r["neg"]==["count",0,False] and r["nt"]==["nt",False,0] and r["cl2"]==[3,1] and r["dead"]==["dead",False] and r["young"]!="dead" and r["out"]==["out",14], r
        assert r["ov"]==[None,[False,45,True],None,[True,None,True],None], r["ov"]
        print("✓ A2: वज़न, उछाल-काट (2 बिक्री-दिन पर भी), lead+3, पेटी, माइनस = पहले गिनती, गिना नहीं जाता = अलग, मरा माल, ख़त्म")
        # ---- डेटा: 30 दिन के बिल (हर दिन k1001 ×2, k1004 ×1), एक दिन का dsale पहले से ----
        r=await pg.evaluate("""async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));const o={};const da=k=>{const x=new Date();x.setDate(x.getDate()-k);return today(x)};
          const P={k1001:{brand:'BIKAJI'},k1004:{brand:'bikaji '},k1002:{brand:'',name:'HALDIRAMS ALOO BHUJIA'},k1003:{brand:'-',name:'MOONG DAL 1KG'}},Q={k1001:3,k1004:40,k1002:-2,k1003:4};
          for(const [id,x] of Object.entries(P)){Object.assign(item(id),x);await S.db.doc('items/'+id).set(x,{merge:true})}
          for(const [id,q] of Object.entries(Q)){S.pstock[id]={qty:q};await S.db.doc('pstock/'+id).set({qty:q},{merge:true})}await W(300);
          for(const [id,x] of Object.entries(P))Object.assign(item(id),x);for(const [id,q] of Object.entries(Q))S.pstock[id]={...(S.pstock[id]||{}),qty:q};
          for(let k=1;k<=30;k++){const d=da(k);await S.db.doc('days/'+d+'/bills/T'+k).set({no:'T'+k,date:d,by:'own',lines:[{id:'k1001',qty:2,rate:120,amt:240},{id:'k1004',qty:1,rate:120,amt:120}],total:360})}
          await S.db.doc('days/'+da(3)+'/meta/dsale').set({v:1,q:{k1001:2,k1004:1},a:{k1001:240,k1004:120},n:1,keep:1});
          window.__MOCK_READS=[];localStorage.removeItem('sdm_ds');localStorage.removeItem('sdm_y');Object.assign(SDM.reads,{dsale:0,bills:0});/* 24-12: ऐप खुलते ही बेस्टसेलर-क्रम (loadTop7) भी यही सार पढ़ता है — यहाँ सिर्फ़ माँग-सूची की पढ़ाई गिनो */
          /* 🔍 पॉपअप → तीसरा खाना */
          S.tab='bill';showTab();await W(300);document.querySelector('#btabs [data-sbbjp]').click();await W(150);
          o.jo=[...document.querySelectorAll('#sheet .sbb-jpop [data-sbbjo]')].map(b=>b.dataset.sbbjo);document.querySelector('#sheet [data-sbbjo="dm"]').click();
          for(let i=0;i<40&&(!document.querySelector('.sdm-sh')||SDM.prog);i++)await W(150);await W(300);
          o.sheet=!!document.querySelector('.sdm-sh');o.menu=!!(window.SMN&&SMN.ACTS.find(a=>a.k==='sdm'));
          o.reads={...SDM.reads};o.w=SDM.writes.dsale;o.keep=(await S.db.doc('days/'+da(3)+'/meta/dsale').get()).data().keep;
          const ds=(await S.db.doc('days/'+da(2)+'/meta/dsale').get()).data();o.ds=[ds.v,ds.q.k1001,ds.n,!!ds.byName,JSON.stringify(ds).includes('cost')];
          const d1=await S.db.doc('days/'+da(1)+'/meta/dsale').get();o.d1=!!(d1&&d1.exists);const ls=JSON.parse(localStorage.getItem('sdm_ds')||'{}');o.ls=[!!ls[da(1)],!!ls[da(2)]];
          o.cos=[...document.querySelectorAll('.sdm-sh .sdm-co b')].map(b=>b.textContent);o.wk=!!document.querySelector('.sdm-sh .sdm-co .w');
          const rw=SDM.rows(true),ra=rw.find(r=>r.id==='k1001'),rb=rw.find(r=>r.id==='k1002');o.ra=[ra.br,ra.avg,ra.need,ra.sugg,ra.pk,ra.sup,ra.st];o.rb=[rb.st,rb.gs];
          o.fill=SDM.fillList().map(r=>r.id).filter(i=>['k1002','k1003'].includes(i)).sort();
          document.querySelector('.sdm-sh [data-sdmco="BIKAJI"]').click();await W(200);o.cards=document.querySelectorAll('.sdm-sh .sdm-card').length;
          const ph=document.querySelector('.sdm-sh .sdm-card .sdm-ph');o.phw=ph?Math.round(ph.getBoundingClientRect().width):0;o.vw=innerWidth;o.wkc=document.querySelector('.sdm-sh .sdm-coh').innerText.includes('हफ़्ते की बिक्री');
          o.sw=document.querySelector('.sdm-sh').scrollWidth<=document.querySelector('.sdm-sh').clientWidth+1;
          document.querySelector('.sdm-sh [data-sdma="k1001"]').click();await W(400);let L=(await S.db.doc('days/_mang/meta/thaila').get()).data().L;o.add=[L.k1001.q,L.k1001.byName];
          document.querySelector('.sdm-sh [data-sdms="k1001"][data-d="1"]').click();await W(300);document.querySelector('.sdm-sh [data-sdms="k1001"][data-d="-1"]').click();await W(300);
          document.querySelector('.sdm-sh [data-sdms="k1001"][data-d="1"]').click();await W(300);L=(await S.db.doc('days/_mang/meta/thaila').get()).data().L;o.step=L.k1001.q;
          await SDM.open('co','_local');for(let i=0;i<20&&SDM.prog;i++)await W(100);await W(300);o.local=document.querySelectorAll('.sdm-sh .sdm-card').length;o.lh=[...document.querySelectorAll('.sdm-sh .sdm-h')].map(h=>h.textContent);
          return o}""")
        print(r)
        assert r["jo"]==["pc","rk","dm","aj","fg"] and r["sheet"] and r["menu"], r
        # 14-12: कल (da1) = बिल पढ़कर गिना पर dsale न पढ़ा, न लिखा, न याद में; dsale सिर्फ़ ≤ आज−2 (28 लिखे, 29 पढ़े)
        assert r["reads"]["bills"]==29 and r["reads"]["dsale"]==29 and r["w"]==28 and r["keep"]==1 and r["ds"]==[1,2,1,True,False] and not r["d1"] and r["ls"]==[False,True], r
        assert "BIKAJI" in r["cos"] and "🏷 लोकल / खुला" in r["cos"] and r["cos"].count("BIKAJI")==1 and r["wk"], r
        assert r["ra"][0]=="BIKAJI" and r["ra"][1]==2 and r["ra"][2] and r["ra"][4]==12 and r["ra"][3]==36 and r["ra"][5]=="RAMESH SALES" and r["ra"][6]=="low", r
        assert r["rb"]==["count","HALDIRAM"] and r["fill"]==["k1002","k1003"], r
        assert r["cards"]==2 and r["phw"]*2>=r["vw"]-2 and r["wkc"] and r["sw"], r
        assert r["add"]==[36,"विक्रम जी"] or r["add"][0]==36, r
        assert r["step"]==37 and r["local"]>=1 and any("·" in h for h in r["lh"]), r
        await pg.screenshot(path=os.path.join(SHOTS,"dem-owner.png"),full_page=False)
        # ---- दोबारा खोलें: बिल नहीं पढ़े, सिर्फ़ याद ----
        r=await pg.evaluate("""async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));closeSheet();const b0=SDM.reads.bills,d0=SDM.reads.dsale;await SDM.open();await W(500);
          const o={b:SDM.reads.bills-b0,d:SDM.reads.dsale-d0};
          /* 🧠 सुझाव सब डालो + थैला → सप्लायर → कंपनी + पर्ची */
          await SDM.open('bag');await W(300);document.querySelector('.sdm-sh [data-sdmallg]').click();await W(400);
          const L=(await S.db.doc('days/_mang/meta/thaila').get()).data().L;o.all=Object.keys(L).filter(k=>L[k]).sort();o.k4=L.k1004&&L.k1004.q;
          o.sups=[...document.querySelectorAll('.sdm-sh .sdm-suph h4')].map(h=>h.textContent);
          document.getElementById('sdmNq').value='GUR KI PATTI';document.getElementById('sdmNq').dispatchEvent(new Event('input',{bubbles:true}));await W(200);
          document.querySelector('.sdm-sh [data-sdmnew]').click();await W(400);const L2=(await S.db.doc('days/_mang/meta/thaila').get()).data().L;o.nw=Object.values(L2).filter(x=>x&&x.new).map(x=>x.nm);
          const i=[...document.querySelectorAll('.sdm-sh .sdm-suph h4')].findIndex(h=>h.textContent.includes('RAMESH'));document.querySelectorAll('.sdm-sh [data-sdmslip]')[i].click();await W(700);
          const ms=(await S.db.doc('days/'+today()+'/meta/mslip').get()).data().L;o.slip=[ms.length,ms[0].sup,ms[0].items.map(x=>x.id).sort().join(),JSON.stringify(ms).includes('cost')];
          const L3=(await S.db.doc('days/_mang/meta/thaila').get()).data().L;o.left=Object.keys(L3).filter(k=>L3[k]&&L3[k].q>0).length;
          o.pre=(document.querySelector('.sdm-sh .sdm-pre')||{}).innerText||'';o.u8=SDM.slipBytes(ms[0]);o.u8=o.u8?[o.u8.length,o.u8[0],o.u8[1],o.u8[2],[...o.u8].every(b=>b<128)]:null;
          return o}""")
        print(r)
        assert r["b"]==0 and r["d"]==0, r
        assert "k1001" in r["all"] and "k1004" not in r["all"] and r["sups"] and any("RAMESH" in s for s in r["sups"]), r
        assert r["nw"]==["GUR KI PATTI"] and r["slip"][0]==1 and r["slip"][1]=="RAMESH SALES" and r["slip"][2]=="k1001" and not r["slip"][3], r
        assert r["left"]>=1 and "☐" in r["pre"] and "पेटी" in r["pre"] and r["u8"][1:4]==[0x18,0x1b,0x40] and r["u8"][4] and r["u8"][0]<2000, r
        print("✓ थैला: सुझाव सब, नया सामान, सप्लायर-वार पर्ची (सादे अक्षर, CAN+ESC @), थैले से हटा, पर्ची बची")
        mock=await pg.evaluate("window.__MOCK__");users=await pg.evaluate("window.__USERS__");await pg.context.close()
        # ---- साथी: ₹ नहीं, सार/मिलान नहीं, भाव नहीं, कंपनी भरें ----
        pg=await page(b,mock,users);await staff(pg)
        r=await pg.evaluate("""async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));const o={};const A=item('k1001');A.brand='BIKAJI';A.cost=99;S.pstock.k1001={qty:3};
          await SDM.open();for(let i=0;i<40&&SDM.prog;i++)await W(150);await W(300);
          o.tabs=[...document.querySelectorAll('.sdm-sh .sdm-tabs [data-sdmtab]')].map(b=>b.dataset.sdmtab);o.rbills=SDM.reads.bills;o.lsa=Object.values(JSON.parse(localStorage.getItem('sdm_ds')||'{}')).filter(x=>x&&x.a).length;o.wk=!!document.querySelector('.sdm-sh .sdm-co .w');
          const bk=document.querySelector('.sdm-sh [data-sdmco="BIKAJI"]');if(bk){bk.click();await W(200)}o.wkc=document.querySelector('.sdm-sh').innerText.includes('हफ़्ते की बिक्री');
          o.txt=SDM.slipText({d:today(),ts:Date.now(),sup:'X',items:[{id:'k1001',nm:'A',q:2,pk:1}]},{price:true});
          localStorage.setItem('sdm_prc','1');o.prc=SDM.prcOn();
          await SDM.open('bag');await W(400);o.bag=document.querySelector('.sdm-sh').innerText.includes('GUR KI PATTI');
          await SDM.bagAdd('k1003',2);const L=(await S.db.doc('days/_mang/meta/thaila').get()).data().L;o.by=L.k1003&&L.k1003.byName;
          await SDM.open('fill');await W(300);const bt=document.querySelector('.sdm-sh [data-sdmbr="k1002"]');o.gs=bt&&bt.dataset.b;if(bt){bt.click();await W(500)}
          o.brand=(await S.db.doc('items/k1002').get()).data().brand;const bl=(await S.db.doc('days/_mang/meta/brand').get()).data().L.k1002;o.bl=[bl.b,bl.byName];
          return o}""")
        print(r)
        assert r["tabs"]==["co","bag","slip","fill"] and not r["wk"] and not r["wkc"] and r["rbills"]==1 and r["lsa"]==0, r  # दूसरा फोन: dsale (≤ आज−2) + सिर्फ़ कल का 1 बिल; याद में ₹ नहीं
        assert "@" not in r["txt"] and "₹" not in r["txt"] and not r["prc"] and r["bag"] and r["by"]=="दिनेश जी", r
        assert r["gs"]=="HALDIRAM" and r["brand"]=="HALDIRAM" and r["bl"]==["HALDIRAM","दिनेश जी"], r
        await pg.screenshot(path=os.path.join(SHOTS,"dem-staff.png"),full_page=False)
        mock=await pg.evaluate("window.__MOCK__");users=await pg.evaluate("window.__USERS__");await pg.context.close()
        # ---- मालिक: मिलान + सार ----
        pg=await page(b,mock,users);await owner(pg)
        r=await pg.evaluate("""async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));const o={};
          const ms=(await S.db.doc('days/'+today()+'/meta/mslip').get()).data().L;const q=ms[0].items[0].q;
          o.m=SDM.match(ms,[{id:'p1',date:today(),supName:'RAMESH SALES',lines:[{id:'k1001',qty:q-1},{id:'k1004',qty:5}]}]);o.m={st:o.m.rows.map(r=>r.st),ex:o.m.extra.map(x=>x.id)};
          o.m2=SDM.match([{ts:1,d:today(),items:[{id:'k1001',nm:'A',q:5},{id:'k1003',nm:'C',q:2}]}],[{date:today(),lines:[{id:'k1001',qty:5}]}]).rows.map(r=>r.st);
          S.purchHist=[{id:'p1',date:today(),supName:'RAMESH SALES',lines:[{id:'k1001',qty:q},{id:'k1004',qty:5}]}];
          await SDM.open('co');for(let i=0;i<40&&SDM.prog;i++)await W(150);await W(300);document.querySelector('.sdm-sh .sdm-tabs [data-sdmtab="mil"]').click();await W(600);o.mil=document.querySelector('.sdm-sh').innerText;o.milok=!!document.querySelector('.sdm-sh tr.m-ok');
          document.querySelector('.sdm-sh .sdm-tabs [data-sdmtab="sar"]').click();await W(600);o.sar=document.querySelector('.sdm-sh').innerText;
          o.sum=SDM.summary(SDM.rows(true));o.sum={tot:o.sum.tot,fast:o.sum.fast&&o.sum.fast.nm};return o}""")
        print({k:(v[:200] if isinstance(v,str) else v) for k,v in r.items()})
        assert r["m"]["st"]==["short"] and r["m"]["ex"]==["k1004"] and r["m2"]==["ok","none"], r
        assert r["milok"] and "➕ बिना माँग" in r["mil"], r["mil"][:300]
        assert "आज क्या मँगाना है" in r["sar"] and "HALDIRAM" in r["sar"] and "दिनेश जी" in r["sar"] and r["sum"]["fast"]=="BIKAJI", r
        await pg.screenshot(path=os.path.join(SHOTS,"dem-sar.png"),full_page=False)
        await pg.context.close()
        # ---- भैरव का sup.json 177 में नहीं चढ़ता ----
        pg=await page(b,mock,users,org="bhairav");await owner(pg)
        r=await pg.evaluate("async()=>{SDM.supReset();const j=await SDM.supLoad();return Object.keys(j.items||{}).length}")
        assert r==0, r
        await b.close()
    assert not errs, errs
    print("✅ पूरा टेस्ट पास — कंपनी-वार माँग")
asyncio.run(main())
