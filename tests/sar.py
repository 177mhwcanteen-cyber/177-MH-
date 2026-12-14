"""📆 हफ़्ता/महीना सार (11-12-2026, ऑडिट-2 बात 20): SSR — सार, 30 दिन का ऑडिटर, दोबारा मँगाओ.\nउपयोग: python3 tests/sar.py <www> <shots>"""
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
        r=await pg.evaluate("""async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));const o={};
          const L=S.items.filter(i=>!i.virtual&&i.active!==false&&+i.sale>0).slice(0,3);const d=today(),t0=Date.now()-3600e3;
          const ln=(it,q,x)=>({id:it.id,name:it.name,unit:it.unit,qty:q,rate:+it.sale,amt:+it.sale*q,board:+it.sale,...(x||{})});
          const B=[{no:'L11-1',date:d,ts:t0,byName:'दिनेश जी',mode:'walk',lines:[ln(L[0],5)],total:+L[0].sale*5,pay:{cash:+L[0].sale*5}},
            {no:'L11-2',date:d,ts:t0+60e3,byName:'मनजीत भाई',mode:'walk',lines:[ln(L[1],1,{changed:1}),ln(L[2],1,{ns:0})],total:+L[1].sale+ +L[2].sale-5,disc:5,pay:{upi:+L[1].sale+ +L[2].sale-5},edits:[{byName:'मनजीत भाई',totalBefore:100,totalAfter:90}]},
            {no:'L11-3',date:d,ts:t0+120e3,byName:'मनजीत भाई',mode:'walk',lines:[ln(L[2],1)],total:+L[2].sale,cancelled:true}];
          const A=SSR.audit(B);o.aud=A.map(x=>[x.nm,x.n,x.canc,x.edit,x.disc,x.rate,x.ns]);o.top=SSR.top(B,2).map(x=>x.id);
          S.pstock=S.pstock||{};S.pstock[L[0].id]={qty:1};const SL0=window.stockLeft;window.stockLeft=id=>id===L[0].id?1:null;o.ro=SSR.reorder(B,1).map(x=>[x.id,x.days,x.need]);window.stockLeft=SL0;o.l0=L[0].id;
          S.isOwner=false;o.staff=SSR.html().includes('सिर्फ़ विक्रम जी');S.isOwner=true;
          for(const x of B)await S.db.collection('days/'+d+'/bills').doc(x.no).set({...x,by:'own'});const keep=S.dayBills;S.dayBills=B;S.billsDate=d;S.repDate=d;
          S.tab='report';showTab();S.repSel='';renderReport();await W(200);o.inList=!!document.querySelector('#p-report [data-rsel="sar"]');
          S.repSel='sar';renderReport();await W(150);for(let i=0;i<40&&document.querySelector('#p-report .rp-body')?.innerText.includes('⏳');i++)await W(100);
          const tx=document.querySelector('#p-report').innerText;o.card=!!document.querySelector('#p-report [data-srpc="sar"]');o.has=['साथी-वार गड़बड़ी','दोबारा मँगाओ','सबसे ज़्यादा बिके'].map(k=>tx.includes(k));
          S.repSel='';renderReport();S.dayBills=keep;return o}""")
        print(r)
        assert r["aud"][0][0] == "मनजीत भाई" and r["aud"][0][2:] == [1, 1, 1, 1, 1], r
        assert any(a[0] == "दिनेश जी" and a[1] == 1 for a in r["aud"]), r
        assert r["top"][0] == r["l0"], r
        assert r["ro"] and r["ro"][0][0] == r["l0"] and r["ro"][0][2] > 0, r
        assert r["staff"] and r["inList"] and r["card"] and all(r["has"]), r
        await pg.screenshot(path=os.path.join(SHOTS,"sar.png"),full_page=False)
        await b.close()
    assert not errs, errs
    print("✅ पूरा टेस्ट पास — हफ़्ता/महीना सार")
asyncio.run(main())
