"""📊 चार्ट-घर (06-12-2026): भीड़ heatmap, मुनाफ़ा Pareto, स्टॉक कितने दिन, साथी-वार — हिसाब + नकली ECharts से सेटिंग।
🎨 14-12 चार्ट-किट SCK: रंगों का पक्का क्रम (उजली/अँधेरी), --ck-* चर थीम से बदलें, "इसका मतलब" हर चार्ट पर, एक ही y-अक्ष,
   नए खाने (नकद/UPI · श्रेणी · टॉप · मुनाफ़ा रोज़ · सप्लायर तुलना), मालिक वाले चार्ट साथी को नहीं।\nउपयोग: python3 tests/charts.py <www> <shots>"""
import asyncio, json, os, sys, threading, http.server, functools, re
from playwright.async_api import async_playwright
H=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(H,".."); WWW=os.path.abspath(sys.argv[1]); SHOTS=os.path.abspath(sys.argv[2]); os.makedirs(SHOTS,exist_ok=True); PORT=8801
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
        r=await pg.evaluate("""async()=>{const it=S.items.filter(i=>!i.virtual&&i.active!==false).slice(0,3);const [a,c,d]=it;
          const T=h=>{const x=new Date();x.setHours(h,10,0,0);return x.getTime()};S.billsDate=today();
          const L=(i,q,rate,cost)=>({id:i.id,name:i.name,qty:q,rate,amt:q*rate,cost,unit:'pc'});
          S.dayBills=[{no:'1',ts:T(9),total:100,pay:{cash:100},byName:'दिनेश जी',lines:[L(a,2,50,40)]},
            {no:'2',ts:T(18),total:300,pay:{upi:300},byName:'मनजीत भाई',lines:[L(c,3,100,60)]},
            {no:'3',ts:T(18),total:200,pay:{udhar:200},byName:'मनजीत भाई',lines:[L(d,1,200,0)],disc:5},
            {no:'4',ts:T(19),total:60,pay:{cash:60},byName:'दिनेश जी',lines:[L(a,1,60,70)]}];
          for(const k of Object.keys(SCH._c))delete SCH._c[k];const B=await SCH.load(1);
          const H=SCH.heat(B),P=SCH.pareto(B),St=SCH.staff(B);
          S.pstock=S.pstock||{};a.track=true;S.pstock[a.id]={qty:2};const C=SCH.cover(B,1);
          let opt=null;window.echarts={getInstanceByDom:()=>null,init:()=>({setOption:o=>{opt=o},resize(){},dispose(){}})};
          S.tab='report';showTab();S.repSel='charts';renderReport();await new Promise(r=>setTimeout(r,300));
          const out={n:B.length,topH:H.topH,mx:H.mx,ptot:P.tot,k80:P.k80,loss:P.loss.map(o=>o.p),noCost:P.noCost,st:St.map(o=>[o.name,o.tot,o.n,o.rc]),
            cov:C.L.map(o=>[o.st,o.perDay,o.days,o.need]),dinSeries:opt&&opt.series[0].type,info:(document.getElementById('schInfo')||{}).innerText};
          const Dy=SCH.daily(B,3);out.daily=[Dy.days.length,Dy.sum,Dy.nd,Dy.tot[2]];
          const Rz=SCH.rise({a1:{c:110,p:100,s:'X',d:'2026-12-01'},a2:{c:102,p:100},a3:{c:80,p:100},a4:{c:50}});out.rise=[Rz.L.map(o=>[o.id,o.ch]),Rz.down];
          const tabs={},ylen={},mean={};for(const k of ['pay','cat','top','heat','pareto','pday','cover','staff','bhav','sup']){opt=null;const bt=document.querySelector(`[data-scht="${k}"]`);if(!bt){tabs[k]='—';continue}bt.click();await new Promise(r=>setTimeout(r,250));
            tabs[k]=opt?opt.series.map(s=>s.type).join(','):null;ylen[k]=opt?[].concat(opt.yAxis||[]).length:0;mean[k]=(document.getElementById('schInfo')||{}).innerText||''}
          out.tabs=tabs;out.ylen=ylen;out.mean=mean;
          /* 🎨 किट */
          const PL=SCK.PAL;out.pal=[PL.light.s,PL.dark.s,PL.light.other,PL.dark.other];
          const ck=th=>{document.documentElement.dataset.theme=th;return getComputedStyle(document.documentElement).getPropertyValue('--ck-1').trim().toLowerCase()};
          out.ck=[ck('light'),ck('dark')];out.tokDark=SCK.tok().money;document.documentElement.dataset.theme='light';out.tokLight=SCK.tok().money;
          const bo=SCK.base({xAxis:{type:'category',axisLabel:{fontSize:9}},yAxis:{type:'value'},series:[{name:'नकद',type:'line',data:[1,2]},{name:'UPI',type:'bar',data:[1]},{type:'bar',itemStyle:{color:'#dc2626'},data:[1]}]});
          out.base=[bo.series[0].lineStyle.width,bo.series[0].lineStyle.color,bo.series[1].itemStyle.color,bo.series[2].itemStyle.color,bo.xAxis.axisLabel.fontSize,bo.textStyle.fontSize,bo.backgroundColor];
          out.tok=[SCK.c('नकद'),SCK.c('UPI'),SCK.tok().bad,SCK.c('money'),SCK.c('app')];
          out.topN=SCK.top([1,2,3,4,5,6,7,8].map(v=>({nm:'x'+v,v})),6).map(x=>x.nm);out.mfn=SCK.mean('क');
          /* नए शुद्ध हिसाब */
          const Pa=SCH.pay(B,3);out.pay=[Pa.days.length,Pa.tot.cash,Pa.tot.upi,Pa.tot.ud,Pa.pc.cash+Pa.pc.upi+Pa.pc.ud];
          const Tp=SCH.top(B,2);out.top=[Tp.L.length,Tp.L[0].v,Tp.n,Tp.tot];const Ct=SCH.cat(B);out.cat=[Ct.tot,Ct.L.length>0];
          const Pd=SCH.pday(B,3);out.pday=[Pd.days.length,Pd.sale.reduce((a,v)=>a+v,0),typeof Pd.sum];
          const Su=SCH.sup({h:{i1:[['2026-12-01',10,'A'],['2026-12-05',11,'B']],i2:[['2026-12-02',20,'A'],['2026-12-03',22,'B'],['2026-12-04',19,'B']],i3:[['2026-12-01',5,'C']]}});
          out.sup=[Su.items,Su.L.map(o=>[o.s,o.n,o.cheap,o.avg])];
          out.own=SCH.OWN;return out}""")
        print(r)
        assert r["n"]==4 and r["topH"]==[9,18] and r["mx"]==500, r
        assert r["ptot"]==130 and r["k80"]==1 and r["loss"]==[] and r["noCost"]==200, r   # c 120 + a (20−10)=10 ; d का खरीद भाव नहीं → noCost
        assert r["st"][0][0]=="मनजीत भाई" and r["st"][0][1]==500 and r["st"][0][3]==1, r
        assert r["cov"] and r["cov"][0][0]==2 and r["cov"][0][1]==3 and r["cov"][0][3]==19, r
        assert r["dinSeries"]=="bar" and r["tabs"]["heat"]=="heatmap" and {k:r["tabs"][k] for k in ("pareto","cover","staff")}=={"pareto":"bar","cover":"bar","staff":"bar,bar,bar"}, r
        # 🎨 14-12 नए खाने + एक ही y-अक्ष + हर खाने पर "इसका मतलब"
        assert r["tabs"]["pay"]=="bar,bar,bar" and r["tabs"]["cat"]=="bar" and r["tabs"]["top"]=="bar" and r["tabs"]["pday"]=="bar", r["tabs"]
        assert all(v<=1 for v in r["ylen"].values()), r["ylen"]   # दो y-अक्ष कभी नहीं
        for k in ("pay","cat","top","heat","pareto","pday","staff"): assert "इसका मतलब" in r["mean"][k], (k,r["mean"][k])
        assert r["pal"][0]==["#4f46e5","#ea580c","#00a383","#b98500","#d6408a","#1f8a3c"] and r["pal"][1]==["#8b85ff","#e76624","#00a888","#c08a10","#e24d8b","#0aac23"], r["pal"]   # validate_palette.js से पास — क्रम कभी न बदलें
        assert r["ck"]==["#4f46e5","#8b85ff"] and r["tokLight"]=="#ea580c" and r["tokDark"]=="#e76624", r   # उजली/अँधेरी अलग चर
        assert r["base"][0]==2 and r["base"][1]==r["tok"][0]=="#ea580c" and r["base"][2]==r["tok"][1]=="#4f46e5" and r["base"][3]==r["tok"][2] and r["base"][4]>=12 and r["base"][5]>=13 and r["base"][6]=="transparent", r["base"]
        assert r["tok"][3]=="#ea580c" and r["tok"][4]=="#4f46e5", r["tok"]   # केसरिया = पैसा, नील = ऐप
        assert r["topN"]==["x1","x2","x3","x4","x5","अन्य"] and "इसका मतलब" in r["mfn"], r
        assert r["pay"][:4]==[3,160,300,200] and 99<=r["pay"][4]<=101 and r["top"][0]==2 and r["top"][1]==300 and r["top"][3]==660 and r["cat"][0]==660 and r["cat"][1], r
        assert r["pday"][0]==3 and r["pday"][1]==660 and r["pday"][2]=="number", r
        assert r["sup"][0]==2 and r["sup"][1][0][0]=="A" and r["sup"][1][0][2]==1 and r["sup"][1][-1][0]=="B", r["sup"]   # C एक ही दुकान → गिनती में नहीं
        assert set(r["own"])=={"pareto","pday","bhav","sup"}, r["own"]
        assert r["daily"]==[3,660,1,660], r   # 📅 14-12: रोज़ की बिक्री (4 बिल ₹660 आज)
        assert r["rise"]==[[["a1",10]],1], r   # 🔴 महँगा आया: 3%+ ही, सस्ते गिने
        assert "भीड़" in r["info"] or "बिक्री" in r["info"], r
        # ---- 👤 साथी: मालिक वाले चार्ट (मुनाफ़ा/ख़रीद/सप्लायर) कभी नहीं ----
        await pg.evaluate("S.tab='set';showTab()");await pg.wait_for_timeout(300)
        await pg.fill("#stName","दिनेश जी");await pg.fill("#stPhone","8209593527");await pg.fill("#stPin","482916");await pg.click("[data-staffadd]");await pg.wait_for_timeout(800)
        mock=await pg.evaluate("window.__MOCK__");users=await pg.evaluate("window.__USERS__");await pg.context.close()
        pg=await page(b,mock,users);await staff(pg)
        z=await pg.evaluate("""()=>({own:S.isOwner,tabs:SCH.tabs().map(t=>t[0]),html:SCH.html(),kit:!!window.SCK,sdm:window.SDM&&SDM.coWeek?1:0,pt:typeof SPT!=='undefined'&&SPT.open?String(SPT.open).includes('own()'):true})""")
        print(z)
        assert not z["own"] and z["kit"], z
        assert not set(z["tabs"])&{"pareto","pday","bhav","sup"}, z["tabs"]
        assert "🔒" in z["html"] and "data-scht" not in z["html"], z["html"][:200]
        assert z["pt"], "सामान-पत्री साथी के लिए खुली"
        assert not [e for e in errs if "404" not in e], errs
        print("✅ चार्ट-घर टेस्ट पास (🎨 किट, नए खाने, साथी को मालिक वाले चार्ट नहीं)")
        await b.close()
asyncio.run(main())
