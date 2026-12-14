"""📊 रिपोर्ट-क्षेत्र कार्ड (06-12-2026, योजना भाग D): SRP.\nउपयोग: python3 tests/rpt.py <www> <shots>"""
import asyncio, json, os, sys, threading, http.server, functools, re
from playwright.async_api import async_playwright
import datetime as _dt
def _daytime():
    """रात 10 के बाद/सुबह 8 से पहले टेस्ट चले तो ब्राउज़र की घड़ी आज दोपहर 3 बजे (गल्ला-याद/रिपोर्ट दिन के समय वाले हैं) — 12-12"""
    n=_dt.datetime.now();return n.replace(hour=15,minute=0,second=0,microsecond=0) if (n.hour<8 or n.hour>=22) else None
H=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(H,".."); WWW=os.path.abspath(sys.argv[1]); SHOTS=os.path.abspath(sys.argv[2]); os.makedirs(SHOTS,exist_ok=True); PORT=8829
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(("127.0.0.1",PORT),functools.partial(Q,directory=WWW));threading.Thread(target=srv.serve_forever,daemon=True).start()
MOCK=open(H+"/mock-firebase.js",encoding="utf8").read()+"\ntry{firebase.firestore.FieldValue.delete=firebase.firestore.FieldValue.delete||(()=>null)}catch(e){}\n"+open(os.path.join(R,"node_modules/jsbarcode/dist/JsBarcode.all.min.js"),encoding="utf8").read()
CFG="""window.SE_CONFIG={org:"mh177",firebase:{apiKey:"TEST",projectId:"t"},ownerHash:"465bf0ff70fca5f4025f1dab7dd7a1ad8298b39f1635f64b0ad3cfa0bb78c334",ownerName:"विक्रम जी",updateUrl:"",photoUrl:""};"""
errs=[]
async def page(b,mock,users):
    ctx=await b.new_context(viewport={"width":400,"height":860},service_workers="block")
    if _daytime(): await ctx.clock.install(time=_daytime())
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
        r=await pg.evaluate("""async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));const o={};
          const L=S.items.filter(i=>!i.virtual&&i.active!==false&&+i.sale>0).slice(0,4);const d=today(),t0=new Date(d+'T10:15:00').getTime();
          const ln=(it,q,c)=>({id:it.id,name:it.name,unit:it.unit,qty:q,rate:+it.sale,amt:+it.sale*q,cost:c,board:+it.sale});
          S.dayBills=[{no:'L06-1',date:d,ts:t0,by:'own',byName:'दिनेश जी',mode:'walk',partyName:'VIP',custPhone:'9876543210',custName:'RAMESH',lines:[ln(L[0],2,+L[0].sale*0.8),ln(L[1],1,0)],total:+L[0].sale*2+ +L[1].sale,pay:{cash:+L[0].sale*2+ +L[1].sale,upi:0,udhar:0},saveMs:240,tok:3},
            {no:'L06-2',date:d,ts:t0+3600e3,by:'own',byName:'मनजीत भाई',mode:'walk',partyName:'VIP',lines:[ln(L[2],3,+L[2].sale*0.9)],total:+L[2].sale*3-5,disc:5,rateChanged:true,pay:{cash:0,upi:+L[2].sale*3-5,udhar:0},saveMs:1900},
            {no:'L06-3',date:d,ts:t0+7200e3,by:'own',byName:'दिनेश जी',mode:'walk',partyName:'VIP',lines:[ln(L[3],1,0)],total:+L[3].sale,pay:{cash:0,upi:0,udhar:+L[3].sale},cancelled:true}];
          for(const x of S.dayBills)await S.db.collection('days/'+d+'/bills').doc(x.no).set(x);const keep=S.dayBills;await W(300);if(S.dayBills.length<3)S.dayBills=keep;
          S.billsDate=d;S.repDate=d;S.customers=[{id:'9876543210',name:'RAMESH',visits:4,spent:900,firstTs:Date.now()-90*864e5,lastTs:Date.now()},{id:'9000000001',name:'SOYA',visits:3,spent:500,firstTs:Date.now()-120*864e5,lastTs:Date.now()-45*864e5}];
          S.priceLog=[{itemId:L[0].id,name:L[0].name,field:'sale',old:95,new:60,ts:Date.now()-3600e3,byName:'दिनेश जी'},{itemId:L[1].id,name:L[1].name,field:'rack',old:'',new:'11-3',ts:Date.now()-1800e3,byName:'मनजीत भाई'},{itemId:L[1].id,name:L[1].name,field:'mrp',old:0,new:50,ts:Date.now()-900e3,byName:'मनजीत भाई'}];
          for(const [i,l] of S.priceLog.entries())await S.db.collection('priceLog').doc('t'+i).set({...l,by:'own'});await W(200);
          L[0].mrp=100;L[0].cost=80;
          localStorage.setItem('se_srr',JSON.stringify({p:'today'}));
          S.tab='report';showTab();S.repSel='';renderReport();await W(200);
          o.alert=!!document.querySelector('#p-report .srp-al,#p-report .srp-ok');o.alertRates=!!document.querySelector('#p-report .srp-al [data-rsel="rates"]');
          o.rows=['sum','night','speed','cat','aging','cust','ff','pvs'].filter(k=>document.querySelector(`#p-report [data-rsel="${k}"]`));
          const res={};
          for(const k of ['sum','hour','staff','flags','rates','cat','cust','aging','ff','pvs','speed','night']){S.repSel=k;renderReport();await W(150);for(let i=0;i<25&&document.querySelector('#p-report .rp-body')?.innerText.includes('⏳');i++)await W(100);
            const body=document.querySelector('#p-report .rp-body');res[k]={card:!!body.querySelector('.srp-c'),k:body.querySelectorAll('.srp-k').length,tbl:body.querySelectorAll('.srp-t tbody tr').length,mean:!!body.querySelector('.srp-m'),ch:body.querySelectorAll('[data-srpch]').length,bar:!!body.querySelector('.srr-bar'),txt:body.innerText.slice(0,0)}}
          o.res=res;
          // R3 औज़ार: साथी-वार में खोज/छाँट/CSV/WA
          S.repSel='staff';renderReport();await W(300);const st=SRP.T.staff;o.st=st.rows.map(r=>[r.nm,r.n,r.canc,r.rate,r.ms]);
          o.csv=SRP.csv('staff').split('\\n').length;o.wa=SRP.waText('staff').includes('दिनेश');
          const sb=document.querySelector('[data-srps="staff:n"]');if(!sb)return {dbg:document.querySelector('#p-report').innerHTML.slice(0,3000),o};sb.click();await W(50);o.sk=SRP.T.staff.sk;
          // R8 फ़िल्टर
          S.repSel='rates';renderReport();await W(300);o.r8=document.querySelectorAll('#p-report .rp-body .sbb-rr').length;document.querySelector('[data-srpkind="rack"]').click();await W(200);o.r8rack=document.querySelectorAll('#p-report .rp-body .sbb-rr').length;
          document.querySelector('[data-srpkind="rack"]').click();await W(150);document.querySelector('[data-srpwho="मनजीत भाई"]').click();await W(200);o.r8who=document.querySelectorAll('#p-report .rp-body .sbb-rr').length;SRP.who='';
          // 7 दिन — तुलना पट्टी
          S.repSel='sum';renderReport();await W(100);document.querySelector('[data-srrp="d7"]').click();await W(400);for(let i=0;i<25&&document.querySelector('#p-report .rp-body')?.innerText.includes('⏳');i++)await W(100);
          o.d7=[document.querySelectorAll('#p-report .rp-body .srp-k').length,document.querySelector('#p-report .rp-body h3').textContent];
          document.querySelector('[data-srrp="today"]').click();await W(300);
          o.speed=SBB.speedStats(S.dayBills);o.k=[SRP.k(1250),SRP.k(150000),SRP.k(99)];o.age=SRP.agingRows().B.length;
          return o}""")
        print(r)
        assert r["alert"] and r["alertRates"], r
        assert len(r["rows"])==8, r
        for k,v in r["res"].items():
            assert v["card"], (k,v)
        for k in ("sum","hour","staff","flags","speed"):
            assert r["res"][k]["bar"] and r["res"][k]["mean"], (k,r["res"][k])
        assert r["res"]["sum"]["k"]>=5 and r["res"]["sum"]["ch"]==1, r["res"]["sum"]
        assert r["res"]["staff"]["tbl"]==2 and r["res"]["flags"]["tbl"]==1 and r["res"]["speed"]["tbl"]==2 and r["res"]["cat"]["ch"]==1, r["res"]
        st={x[0]:x for x in r["st"]}; assert st["दिनेश जी"][1]==1 and st["दिनेश जी"][2]==1 and st["दिनेश जी"][3]==1 and st["मनजीत भाई"][4]==1900, r["st"]
        assert r["csv"]==3 and r["wa"] and r["sk"]=="n", r
        assert r["r8"]>=3 and r["r8rack"]==1 and r["r8who"]==2, r
        assert r["d7"][0]>=5 and "7 दिन" in r["d7"][1], r
        assert r["speed"]["n"]==2 and r["speed"]["slow"]==1 and r["k"]==["₹1,250","₹1.5L","₹99"] and r["age"]==4, r
        # 🧾💰🎯🌙 पूरा हिसाब + गल्ला तारीख से–तक, रैक-सटीकता, रात का सार अपने-आप
        q=await pg.evaluate("""async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));const o={};const d=today(),y=(()=>{const x=new Date(d+'T12:00:00');x.setDate(x.getDate()-1);return today(x)})();
          const it=S.items.find(i=>!i.virtual&&+i.sale>0);
          await S.db.collection('days/'+y+'/bills').doc('L05-1').set({no:'L05-1',date:y,ts:new Date(y+'T11:00:00').getTime(),by:'own',byName:'दिनेश जी',mode:'walk',lines:[{id:it.id,name:it.name,qty:1,rate:300,amt:300,cost:200}],total:300,pay:{cash:300,upi:0,udhar:0}});
          await S.db.collection('days/'+y+'/galla').doc('g1').set({kind:'open',total:500,ts:new Date(y+'T08:00:00').getTime(),byName:'दिनेश जी'});
          await S.db.collection('days/'+y+'/galla').doc('g2').set({kind:'close',total:700,ts:new Date(y+'T22:00:00').getTime(),byName:'दिनेश जी'});
          await S.db.collection('days/'+y+'/kharch').doc('k1').set({amt:50,what:'चाय',ts:Date.now()});
          await S.db.doc('days/'+y+'/meta/rkchk').set({log:[{k:'11-3',ts:Date.now(),byName:'मनजीत भाई',rows:[{id:'a',st:'ok'},{id:'b',st:'ok'},{id:'c',st:'diff'},{id:'d',st:'ok'}]},{k:'7-2',ts:Date.now(),rows:[{id:'e',st:'gone'},{id:'f',st:'ok'}]}]});
          SRP._c={};SRP.D={};SRR.C={};S.repSel='full';renderReport();await W(150);o.fullToday=[!!document.querySelector('#p-report .rp-body .srr-bar'),!!document.querySelector('#p-report .rp-body [data-a4]')];
          document.querySelector('[data-srrp="d7"]').click();const wt=async()=>{for(let i=0;i<40&&document.querySelector('#p-report .rp-body')?.innerText.includes('⏳');i++)await W(100)};await W(200);await wt();
          const fr=SRP.T.full;o.full=[!!document.querySelector('#p-report [data-srpc="full"]'),fr&&fr.rows.length,fr&&(fr.rows.find(r=>r.d===y)||{}).kh,fr&&(fr.rows.find(r=>r.d===y)||{}).diff];
          S.repSel='galla';renderReport();await W(200);await wt();const g=SRP.T.galla;const gy=g&&g.rows.find(r=>r.d===y);o.galla=[!!document.querySelector('#p-report [data-srpc="galla"]'),gy&&[gy.open,gy.cash,gy.khc,gy.exp,gy.cnt,gy.diff]];
          S.repSel='rkacc';renderReport();await W(200);await wt();const rk=SRP.T.rk;o.rk=rk&&rk.rows.map(r=>[r.rk,r.pct]);o.rkCh=document.querySelectorAll('#p-report [data-srpch]').length;
          document.querySelector('[data-srrp="today"]').click();await W(200);S.repSel='';renderReport();
          localStorage.removeItem('se_night');closeSheet();o.n1=SRP.nightAuto(true);await W(150);o.ns=!!document.querySelector('#sheet .srp-ns [data-srpnight]');closeSheet();o.n2=SRP.nightAuto();
          return o}""")
        print(q)
        assert q["fullToday"]==[True,True] and q["full"][0] and q["full"][1]>=1 and q["full"][2]==50 and q["full"][3]==-50, q
        assert q["galla"][0] and q["galla"][1]==[500,300,50,750,700,-50], q
        assert q["rk"]==[["7",50],["11",75]] and q["rkCh"]==1, q
        assert q["n1"] and q["ns"], q
        # 🤖 Claude के लिए सारा बिल-डेटा: बटन → फ़ाइल → scripts/bill_report.py
        x=await pg.evaluate("""async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));S.repSel='cldx';renderReport();await W(150);const o={};o.btn=!!document.querySelector('[data-srpx="all"]');
          document.querySelector('[data-srpx="all"]').click();for(let i=0;i<80&&!SRP.X.res;i++)await W(100);const r=SRP.X.res;o.r=r&&{nb:r.nb,nl:r.nl,from:r.from};o.share=!!document.querySelector('[data-srpxs]');
          o.txt=r&&r.txt;S.repSel='';renderReport();return o}""")
        d=json.loads(x["txt"]);print({k:v for k,v in x.items() if k!="txt"},len(x["txt"]))
        assert x["btn"] and x["share"] and x["r"]["nb"]>=3 and x["r"]["nl"]>=4, x["r"]
        assert all(len(b)==20 for b in d["bills"]) and not any(any(ch.isdigit() and len(str(b[6]))>12 for ch in str(b[6])) for b in d["bills"]), "मोबाइल नंबर फ़ाइल में नहीं"
        assert "9876543210" not in x["txt"], "पूरा मोबाइल नंबर फ़ाइल में नहीं जाना चाहिए"
        fp=os.path.join(SHOTS,"bill-data.json");open(fp,"w",encoding="utf-8").write(x["txt"])
        import subprocess;out=subprocess.run([sys.executable,os.path.join(R,"scripts","bill_report.py"),fp],capture_output=True,text=True)
        print(out.stdout[:600]);assert out.returncode==0 and "एक नज़र में" in out.stdout and "साथ में क्या बिकता है" in out.stdout, out.stderr[-800:]
        # 📅 हर तारीख पर 7 दिन / वित्त वर्ष + चार्ट (रिपोर्ट-घर, आज के बिल, उधार रजिस्टर, गल्ला, चार्ट-घर)
        z=await pg.evaluate("""async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));const o={};S.tab='report';S.repSel='';showTab();await W(150);
          o.home=!!document.querySelector('#p-report .srp-home .srr-bar');document.querySelector('#p-report .srp-home [data-srrp="d7"]').click();for(let i=0;i<40&&!document.querySelector('#p-report .srp-home .srp-ks');i++)await W(100);
          o.homeK=document.querySelectorAll('#p-report .srp-home .srp-k').length;o.homeSp=document.querySelectorAll('#p-report .srp-home .srp-sp rect').length;document.querySelector('#p-report [data-srrp="today"]').click();await W(150);
          S.tab='bills';showTab();await W(200);o.bfFy=[...document.querySelectorAll('#p-bills [data-bfq]')].some(b=>b.textContent.includes('वित्त वर्ष'));o.bfSp=!!document.querySelector('#p-bills .srp-sp');
          S.tab='udhar';showTab();await W(100);if(window.SKT){SKT.seg='reg';SKT.render&&SKT.render()}await W(300);o.ktFy=[...document.querySelectorAll('[data-sktq]')].some(b=>b.textContent.includes('वित्त वर्ष'));
          S.tab='day';showTab();await W(200);o.sgFy=!!document.querySelector('[data-sgr="fy"]');
          o.sp=SRP.spark([{n:'a',v:[1,2,3],c:'#f00'}],['1','2','3'],{title:'t'}).includes('<rect');S.tab='report';showTab();return o}""")
        print(z);assert z["home"] and z["homeK"]>=3 and z["homeSp"]>=1 and z["bfFy"] and z["bfSp"] and z["ktFy"] and z["sgFy"] and z["sp"], z
        # 🔮 कल की तैयारी: मौसम (फोन की याद से — टेस्ट में नेट बंद) + त्योहार
        w=await pg.evaluate("""async()=>{const d=today(),t=(()=>{const x=new Date(d+'T12:00:00');x.setDate(x.getDate()+1);return today(x)})();
          localStorage.setItem('se_wx',JSON.stringify({d,day:t,max:41,min:24,rain:60}));const o={};o.f=SRP.festNext('2026-12-12').map(f=>[f.nm,f.in]);
          o.tips=SRP.wxTips({max:20,min:6,rain:0});o.txt=SRP.nightText();S.repSel='night';renderReport();await new Promise(r=>setTimeout(r,150));
          o.box=(document.querySelector('#p-report .srp-prep')||{}).innerText||'';S.repSel='';renderReport();localStorage.removeItem('se_wx');return o}""")
        print(w)
        assert w["f"]==[["विजय दिवस",4]] and "ठंड" in w["tips"][0], w
        assert "कल की तैयारी" in w["txt"] and "बहुत गर्मी" in w["txt"] and "बारिश" in w["txt"] and "41°" in w["box"], w
        # चार्ट असल में बने (ECharts) + 360px पर बग़ल में खिसकन नहीं, दोनों थीम
        for th in ("light","dark"):
          await pg.set_viewport_size({"width":360,"height":780})
          w=await pg.evaluate("""async th=>{document.documentElement.dataset.theme=th;S.repSel='staff';renderReport();await new Promise(r=>setTimeout(r,1500));
            const c=document.querySelector('#p-report [data-srpch]');return {wide:document.documentElement.scrollWidth<=innerWidth+1,ch:!!(c&&c.querySelector('canvas'))||!!(c&&c.innerText.includes('चार्ट'))}}""",th)
          print(th,w);assert w["wide"] and w["ch"], (th,w)
          await pg.screenshot(path=os.path.join(SHOTS,f"rpt-staff-{th}.png"),full_page=False)
        await pg.evaluate("document.documentElement.dataset.theme='light';S.repSel='sum';renderReport()");await pg.wait_for_timeout(1200);await pg.screenshot(path=os.path.join(SHOTS,"rpt-sum.png"))
        await pg.evaluate("S.repSel='';renderReport()");await pg.wait_for_timeout(300);await pg.screenshot(path=os.path.join(SHOTS,"rpt-list.png"))
        assert not [e for e in errs if "404" not in e], errs
        print("✅ रिपोर्ट-क्षेत्र (कार्ड, तारीख, तालिका-औज़ार, भाव बदले) टेस्ट पास")
        await b.close()
asyncio.run(main())
