"""📦 इन्वेंट्री-केंद्र + स्टॉक-ऑडिटर (11-12-2026 रात): SIV — हिसाब, रैक-वार, मँगाना, ABC, मरा माल, XYZ, कमी, सेहत अंक,
मालिक की गिनती = स्टॉक पक्का, साथी की अंधी गिनती → मालिक की मंज़ूरी, स्कैन से गिनती.
उपयोग: python3 tests/inv.py <www> <shots>"""
import asyncio, json, os, sys, threading, http.server, functools, re
from playwright.async_api import async_playwright
H=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(H,".."); WWW=os.path.abspath(sys.argv[1]); SHOTS=os.path.abspath(sys.argv[2]); os.makedirs(SHOTS,exist_ok=True); PORT=8861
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
    await pg.add_init_script("/* 🌙 रात 10 बजे का अपने-आप सार-पॉपअप जाँच के बटन न ढके (टेस्ट रात में भी चलें) */try{const d=new Date(),t=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');localStorage.setItem('se_night',t);localStorage.setItem('se_night_st',t)}catch(e){}")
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
        await pg.evaluate("S.tab='set';showTab()");await pg.wait_for_timeout(300)
        await pg.fill("#stName","दिनेश जी");await pg.fill("#stPhone","8209593527");await pg.fill("#stPin","482916");await pg.click("[data-staffadd]");await pg.wait_for_timeout(800)
        # ---- शुद्ध हिसाब ----
        r=await pg.evaluate("""async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));const o={};const A=item('k1001'),Bi=item('k1002'),C=item('k1003');
          [A,Bi,C].forEach(i=>{i.track=true;i.cost=80;i.rack='7-3'});Bi.rack='9-2';C.cost=0;
          S.pstock.k1001={qty:3};S.pstock.k1002={qty:10};S.pstock.k1003={qty:-2};
          const ln=(it,q)=>({id:it.id,name:it.name,unit:it.unit,qty:q,rate:+it.sale,amt:+it.sale*q});
          const B=[{no:'a',lines:[ln(A,28)]},{no:'b',lines:[ln(C,1),{id:'xyz',name:'XYZ',xn:'chai patti',qty:1,rate:200,amt:200}]},{no:'c',cancelled:true,lines:[ln(Bi,50)]},
            {no:'d',lines:[{id:'xyz',name:'XYZ',xn:'Chai Patti',qty:1,rate:100,amt:100}]}];
          const R=SIV.rows(B,14),ra=R.find(x=>x.id==='k1001'),rb=R.find(x=>x.id==='k1002'),rc=R.find(x=>x.id==='k1003');
          o.a=[ra.daily,ra.cover,ra.need,ra.abc,ra.rn];o.b=[rb.dead,rb.q,rb.val];o.c=rc.stock;
          const X=SIV.xyz(B);o.x=[X.amt,X.nb,X.names.length,X.names[0].n,X.names[0].c];
          const G=SIV.gaps();o.g=[G.cost.some(i=>i.id==='k1003'),G.neg.some(i=>i.id==='k1003'),G.cost.some(i=>i.id==='k1001')];
          const K=SIV.racks(R);const k7=K.find(k=>k.rn===7);o.k=[!!k7,k7&&k7.neg,k7&&k7.low];
          const SC=SIV.score(R,G,X);o.sc=[SC.n>=0&&SC.n<=100,SC.parts.length];
          o.cr=SIV.cntRows({log:[{ts:1,id:'k1001',d:-2},{ts:2,id:'k1001',d:1,own:1},{ts:3,id:'k1002',d:5}],ap:{1:9},no:{3:9}}).map(c=>c.st);
          return o}""")
        print(r)
        assert r["a"]==[2,1.5,25,"A",7], r
        assert r["b"]==[True,0,800], r
        assert r["x"][:3]==[300,2,1] and r["x"][3]=="CHAI PATTI" and r["x"][4]==2, r
        assert r["g"]==[True,True,False] and r["k"]==[True,1,2] and r["sc"]==[True,7], r
        assert r["cr"]==["no","ok","ok"], r
        # ---- ➖ 13-12 चरण 2: माइनस की जड़ (नई पढ़ाई नहीं, स्टॉक अपने-आप नहीं बदलता) ----
        r=await pg.evaluate("""async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));const o={};const Bi=item('k1002'),C=item('k1003'),bn=Bi.name;
          S.purchHist=[];S.purch=[];o.w1=SIV.negWhy(C).k;
          Bi.name=C.name+' (1 PC)';const w=SIV.negWhy(C);o.w2=[w.k,w.sib];Bi.name=bn;
          S.purchHist=[{id:'p1',date:today(),lines:[{id:'k1003',qty:5}]},{id:'p2',cancelled:true,lines:[{id:'k1003',qty:50}]}];S.purch=[{id:'p1',lines:[{id:'k1003',qty:5}]}];
          const w3=SIV.negWhy(C);o.w3=[w3.k,w3.b];S.purchHist=[];S.purch=[];
          const s0=S.pstock.k1003.qty;await SIV.open('gap');await W(300);document.querySelector('.siv-sh [data-sivg="neg"]').click();await W(150);
          o.row=!!document.querySelector('.siv-sh tr[data-negk="nobuy"]');o.why=(document.querySelector('.siv-sh .siv-why')||{}).innerText||'';
          document.querySelector('.siv-sh [data-sivcnt="k1003"]').click();await W(200);o.cnt=!!document.getElementById('sivN');o.same=S.pstock.k1003.qty===s0;
          if(typeof closeSheet==='function')closeSheet();await W(100);return o}""")
        print(r)
        assert r["w1"]=="nobuy" and r["w2"]==["link","k1002"] and r["w3"]==["more",5], r
        assert r["row"] and "खरीद" in r["why"] and r["cnt"] and r["same"], r
        print("✓ माइनस की जड़ (जुड़वाँ/खरीद नहीं/ज़्यादा बिका) + 🔢 गिनें")
        # ---- मालिक: शीट, सब टैब, गिनती + स्कैन ----
        r=await pg.evaluate("""async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));const o={};
          o.menu=!!(window.SMN&&SMN.ACTS.find(a=>a.k==='siv'));
          await SIV.open();await W(400);o.tabs=[...document.querySelectorAll('.siv-sh [data-sivtab]')].map(b=>b.dataset.sivtab);
          o.score=!!document.querySelector('.siv-sh .siv-ring');const seen={};
          for(const t of o.tabs){document.querySelector('.siv-sh [data-sivtab="'+t+'"]').click();await W(150);seen[t]=document.querySelector('.siv-sh .siv-body').innerText.length>10}
          /* 🧹 14-12 सफ़ाई 1/8/9: 📋 पुरानी स्टॉक-सूची चिप · मँगाना में 🛍 थैले में · आज में 🚀 तेज़ · पुराना "fast" = आज */
          o.old=!!document.querySelector('.siv-sh [data-sivold]');document.querySelector('.siv-sh [data-sivtab="buy"]').click();await W(150);
          o.bagCol=!(window.SDM&&SDM.bagAdd)||!!document.querySelector('.siv-sh [data-sivbago]');
          SIV.open('fast');await W(300);o.fastTo=(document.querySelector('.siv-sh [data-sivtab][aria-selected="true"]')||{}).dataset;o.fastTo=o.fastTo&&o.fastTo.sivtab;
          o.seen=seen;document.querySelector('.siv-sh [data-sivtab="rack"]').click();await W(100);const rc=document.querySelector('.siv-sh [data-sivrk="7"]');if(rc){rc.click();await W(100)}
          o.rackItems=document.querySelector('.siv-sh .siv-body').innerText.includes(SE.capNm(item('k1001').short||item('k1001').name));
          document.querySelector('.siv-sh [data-sivtab="cnt"]').click();await W(100);
          handleScan('R7-3');await W(100);o.rk=(document.querySelector('.siv-sh .siv-rk')||{}).innerText||'';o.rk73=(SRK.parse('7-3')||{}).code||'7-3';
          if(!item('k1001').bc)item('k1001').bc='2000000100104';handleScan('2000000100104');await W(150);const inp=document.getElementById('sivN');o.card=!!inp;inp.value='7';document.querySelector('.siv-sh [data-sivsave]').click();await W(600);
          o.stock=S.pstock.k1001.qty;const g=await S.db.doc('days/'+today()+'/meta/invc').get();const L=(g.data()||{}).log||[];o.log=L.map(e=>[e.id,e.cnt,e.app,e.d,e.own,e.rk]);
          const ps=await S.db.doc('pstock/k1001').get();o.dbq=(ps.data()||{}).qty;return o}""")
        print(r)
        assert r["menu"] and r["score"] and r["tabs"]==["aud","aaj","rack","buy","xyz","gap","slh","cnt"] and all(r["seen"].values()), r   # 14-12 सफ़ाई 9: 🚀 तेज़/धीमा → आज + 💡 सलाह
        assert r["rackItems"] and r["rk73"] in r["rk"] and r["card"], r
        assert r["old"] and r["bagCol"] and r["fastTo"]=="aaj", r
        assert r["stock"]==7 and r["log"] and r["log"][-1][:5]==["k1001",7,3,4,1] and r["log"][-1][5]==r["rk73"], r
        await pg.screenshot(path=os.path.join(SHOTS,"inv-owner.png"),full_page=False)
        # 🔟 14-12 सुझाव 4: रोज़ 10 बड़े सामान की अंधी गिनती (बारी-बारी, मालिक का फ़ोन सूची रखे)
        r=await pg.evaluate("""async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));const o={};const ids=[...Array(25)].map((_,i)=>'z'+i);
          const a=SIV.pick(ids,'2026-12-14'),b=SIV.pick(ids,'2026-12-15'),c=SIV.pick(ids,'2026-12-14');o.len=[a.length,b.length];o.same=JSON.stringify(a)===JSON.stringify(c);o.diff=a[0]!==b[0];
          const seen=new Set();for(let k=0;k<3;k++)SIV.pick(ids,'2026-12-'+(14+k)).forEach(x=>seen.add(x));o.cover=seen.size;o.small=SIV.pick(['x','y','x'],'2026-12-14');
          o.pool=SIV.pool([{id:'p1',abc:'A',stock:5,amt:10},{id:'p2',abc:'A',stock:null,amt:99},{id:'p3',abc:'B',stock:5,amt:50},{id:'p4',abc:'A',stock:3,amt:30,dead:true},{id:'p5',abc:'A',stock:0,amt:40}]);
          const g0=await S.db.doc('days/'+today()+'/meta/invc').get();o.top=((g0.data()||{}).top||{}).ids||null;
          o.topIn=o.top?o.top.every(id=>!!item(id)):false;o.card=!!document.querySelector('.siv-sh .siv-top');
          o.done=SIV.topDone().filter(x=>x.c).map(x=>x.id);return o}""")
        print("🔟",r)
        assert r["len"]==[10,10] and r["same"] and r["diff"] and r["cover"]==25 and r["small"]==["x","y"], r
        assert r["pool"]==["p5","p1"], r
        assert r["top"] is not None and r["topIn"] and r["card"], r
        print("✓ 🔟 रोज़ 10 बड़े सामान की गिनती: बारी-बारी, मालिक के फ़ोन से सूची")
        await pg.evaluate("closeSheet()")
        mock=await pg.evaluate("window.__MOCK__");users=await pg.evaluate("window.__USERS__");await pg.context.close()
        # ---- साथी: सिर्फ़ गिनती, अंधी, मालिक की कतार में ----
        pg=await page(b,mock,users);await staff(pg)
        r=await pg.evaluate("""async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));const o={};o.app=+(S.pstock.k1002||{}).qty||0;
          await SIV.open();await W(300);o.tabs=[...document.querySelectorAll('.siv-sh [data-sivtab]')].length;
          if(!item('k1002').bc)item('k1002').bc='2000000100203';handleScan('2000000100203');await W(150);const tx=document.querySelector('.siv-sh').innerText;o.blind=!tx.includes('ऐप का स्टॉक:');
          document.getElementById('sivN').value='6';document.querySelector('.siv-sh [data-sivsave]').click();await W(600);
          o.stock=+(S.pstock.k1002||{}).qty||0;const g=await S.db.doc('days/'+today()+'/meta/invc').get();const L=(g.data()||{}).log||[];const e=L.find(x=>x.id==='k1002');o.e=e&&[e.cnt,e.d,e.own];
          o.noAud=typeof SIV.approve==='function'&&!(await SIV.approve(e.ts,true));return o}""")
        print(r)
        assert r["tabs"]==0 and r["blind"] and r["stock"]==r["app"] and r["e"]==[6,round(6-r["app"],2),0] and r["noAud"], r
        await pg.screenshot(path=os.path.join(SHOTS,"inv-staff.png"),full_page=False)
        # ❓ 24-12 दौर 2: एक सवाल — ख़ाली काउंटर पर "कितने हैं?"; माइनस वाला पहले, लिखते ही स्टॉक ठीक (auto), सामान डालते ही ग़ायब, दिन में 5 से ज़्यादा नहीं
        q=await pg.evaluate("""async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms)),o={},it=item('k1003');closeSheet();S.tab='bill';showTab();S.cart.length=0;const g0=document.getElementById('sgNag');if(g0)g0.remove();it.track=true;it.unit='pc';await S.db.collection('pstock').doc('k1003').set({qty:-12},{merge:true});await W(150);S.pstock.k1003={qty:-12};
          S.dayBills=[{no:'a',ts:Date.now()-36e5,total:100,lines:[{id:'k1003',qty:2,amt:100}]}];o.first=SIV.askList()[0].id;o.show=SIV.askTick(true);o.txt=(document.getElementById('sivAsk')||{}).textContent;
          S.cart.push({id:'k1002',key:'q',name:'X',unit:'pc',qty:1,rate:1,amt:1});SIV.askTick();o.hide=!document.getElementById('sivAsk');S.cart.length=0;
          SIV.askTick(true);document.querySelector('[data-siva="ok"]').click();await W(60);o.empty=!!document.getElementById('sivAsk');document.getElementById('sivAskN').value='24';document.querySelector('[data-siva="ok"]').click();await W(600);
          o.gone=!document.getElementById('sivAsk');o.stock=S.pstock.k1003.qty;const g=await S.db.doc('days/'+today()+'/meta/invc').get(),e=((g.data()||{}).log||[]).find(x=>x.id==='k1003');o.e=e&&[e.cnt,e.app,e.auto,e.own];o.st=SIV.cntRows(g.data()).find(c=>c.id==='k1003').st;
          o.sw=await (async()=>{const own0=S.isOwner;S.isOwner=true;SIV.open('cnt');await W(200);const b=document.querySelector('[data-sivsw="0"]');if(!b){S.isOwner=own0;return 'नहीं'}b.click();await W(150);const off=S.settings.sawal===false&&document.querySelector('[data-sivsw="0"]').getAttribute('aria-pressed');document.querySelector('[data-sivsw="1"]').click();await W(150);const on=S.settings.sawal;closeSheet();S.isOwner=own0;return [off,on]})();
          o.again=SIV.askList().some(i=>i.id==='k1003');localStorage.setItem('siv_askd',JSON.stringify({d:today(),n:5,t:0}));document.dispatchEvent(new Event('pointerdown'));o.lim=SIV.askTick();o.tob=SIV.askList().some(i=>i.sub==='tob'||i.secret);return o}""")
        print("❓",q)
        assert q["first"]=="k1003" and q["show"] and "कितने हैं" in q["txt"] and q["hide"] and q["empty"] and q["gone"] and q["stock"]==24 and q["e"]==[24,-12,1,0] and q["st"]=="ok", q
        assert not q["again"] and q["lim"] is False and not q["tob"] and q["sw"]==["true",True], q
        mock=await pg.evaluate("window.__MOCK__");users=await pg.evaluate("window.__USERS__");await pg.context.close()
        # ---- मालिक: मंज़ूरी = स्टॉक ठीक ----
        pg=await page(b,mock,users);await owner(pg)
        r=await pg.evaluate("""async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));const o={};
          await SIV.open('cnt');await W(400);o.s0=+(S.pstock.k1002||{}).qty||0;const btn=document.querySelector('.siv-sh [data-sivap]');o.btn=!!btn;btn.click();await W(600);
          o.stock=+(S.pstock.k1002||{}).qty||0;const g=await S.db.doc('days/'+today()+'/meta/invc').get();o.ap=Object.keys((g.data()||{}).ap||{}).length;
          const e=SIV.cntRows(g.data()).find(c=>c.id==='k1002');o.st=e.st;o.d=e.d;return o}""")
        print(r)
        assert r["btn"] and abs(r["stock"]-(r["s0"]+r["d"]))<0.01 and r["ap"]==1 and r["st"]=="ok", r
        await b.close()
    assert not errs, errs
    print("✅ पूरा टेस्ट पास — इन्वेंट्री-केंद्र")
asyncio.run(main())
