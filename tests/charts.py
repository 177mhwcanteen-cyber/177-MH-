"""📊 चार्ट-घर (06-12-2026): भीड़ heatmap, मुनाफ़ा Pareto, स्टॉक कितने दिन, साथी-वार — हिसाब + नकली ECharts से सेटिंग।\nउपयोग: python3 tests/charts.py <www> <shots>"""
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
          const tabs={};for(const k of ['heat','pareto','cover','staff','bhav']){opt=null;document.querySelector(`[data-scht="${k}"]`).click();await new Promise(r=>setTimeout(r,250));tabs[k]=opt?opt.series.map(s=>s.type).join(','):null}
          out.tabs=tabs;return out}""")
        print(r)
        assert r["n"]==4 and r["topH"]==[9,18] and r["mx"]==500, r
        assert r["ptot"]==130 and r["k80"]==1 and r["loss"]==[] and r["noCost"]==200, r   # c 120 + a (20−10)=10 ; d का खरीद भाव नहीं → noCost
        assert r["st"][0][0]=="मनजीत भाई" and r["st"][0][1]==500 and r["st"][0][3]==1, r
        assert r["cov"] and r["cov"][0][0]==2 and r["cov"][0][1]==3 and r["cov"][0][3]==19, r
        assert r["dinSeries"]=="bar" and r["tabs"]["heat"]=="heatmap" and {k:r["tabs"][k] for k in ("pareto","cover","staff")}=={"pareto":"bar,line","cover":"bar","staff":"bar,bar,bar"}, r
        assert r["daily"]==[3,660,1,660], r   # 📅 14-12: रोज़ की बिक्री (4 बिल ₹660 आज)
        assert r["rise"]==[[["a1",10]],1], r   # 🔴 महँगा आया: 3%+ ही, सस्ते गिने
        assert "भीड़" in r["info"] or "बिक्री" in r["info"], r
        assert not [e for e in errs if "404" not in e], errs
        print("✅ चार्ट-घर टेस्ट पास")
        await b.close()
asyncio.run(main())
