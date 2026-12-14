"""📅 रिपोर्ट तारीख से–तक + खोज (06-12-2026): SRR पट्टी, सामान-वार बिक्री, घाटा (आज का खरीद भाव), SQ भी उसी तारीख से।\nउपयोग: python3 tests/repx.py <www> <shots>"""
import asyncio, json, os, sys, threading, http.server, functools, re
from playwright.async_api import async_playwright
H=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(H,".."); WWW=os.path.abspath(sys.argv[1]); SHOTS=os.path.abspath(sys.argv[2]); os.makedirs(SHOTS,exist_ok=True); PORT=8814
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
          a.name='INDIA GATE ROZZANA 5KG';a.cost=479.5;c.cost=50;d.cost=0;
          const td=today(),y=SRR.span('yday')[0],old=SRR.span('d30')[0];
          const L=(i,q,rate,cost)=>({id:i.id,name:i.name,qty:q,rate,amt:q*rate,cost,unit:'pc'});
          S.billsDate=td;S.repDate=td;S.dayBills=[{no:'1',total:460,pay:{cash:460},by:'own',lines:[L(a,1,460,0)]}];
          SRR.C[y]={ts:Date.now(),b:[{no:'2',date:y,total:920,by:'own',lines:[L(a,2,460,0),L(c,1,60,40)]},{no:'x',date:y,cancelled:true,lines:[L(a,9,460,0)]}]};
          SRR.C[old]={ts:Date.now(),b:[{no:'3',date:old,total:300,by:'st1',lines:[L(d,3,100,0)]}]};
          const fy=SRR.fyStart('2026-12-06'),fy2=SRR.fyStart('2027-02-10'),fy3=SRR.fyStart('2027-04-01'),pm=SRR.span('pmon','2026-12-06');
          const ag=SRR.agg([...S.dayBills,...SRR.C[y].b],'');const ra=ag.rows.find(o=>o.id===a.id);
          S.tab='report';showTab();S.repSel='items';renderReport();await new Promise(r=>setTimeout(r,500));
          const t0=document.querySelector('#p-report .srr-bar')!=null,k0=SRR.res&&SRR.res.tot.nb;
          document.querySelector('[data-srrp="d30"]').click();await new Promise(r=>setTimeout(r,700));
          const k30=SRR.res.tot.nb,amt30=SRR.res.tot.amt,loss30=SRR.res.tot.loss;
          const q=document.getElementById('srrQ');q.value='rozzana';q.dispatchEvent(new Event('input',{bubbles:true}));await new Promise(r=>setTimeout(r,100));
          const qrows=document.querySelectorAll('#srrList tbody tr').length,qtxt=document.getElementById('srrList').innerText;
          q.value='';q.dispatchEvent(new Event('input',{bubbles:true}));
          document.querySelector('[data-srrl]').click();await new Promise(r=>setTimeout(r,300));
          const lrows=[...document.querySelectorAll('#srrList tbody tr')].map(t=>t.innerText.slice(0,30));
          const f=document.querySelector('[data-srrf]');f.value=y;f.dispatchEvent(new Event('change',{bubbles:true}));await new Promise(r=>setTimeout(r,600));
          const cus=[SRR.range(),SRR.res.tot.nb];
          S.repSel='profit';SQ.open=true;SQ.res=null;renderReport();await new Promise(r=>setTimeout(r,800));
          const sq=SQ.res&&[SQ.res.from,SQ.res.to],sqbar=!!document.querySelector('#p-report .srr-bar');
          S.repSel='items';SRR.set('today');renderReport();
          return {fy,fy2,fy3,pm,raq:ra.qty,rapf:ra.pf,raest:ra.est,nb:ag.tot.nb,t0,k0,k30,amt30,loss30,qrows,qtxt,lrows,cus,sq,sqbar,y}}""")
        print(r)
        assert r["fy"]=="2026-04-01" and r["fy2"]=="2026-04-01" and r["fy3"]=="2027-04-01" and r["pm"]==["2026-11-01","2026-11-30"], r
        assert r["raq"]==3 and r["rapf"]==-58.5 and r["raest"]==3 and r["nb"]==2, r   # रद्द बिल नहीं; 3×(460−479.5)
        assert r["t0"] and r["k0"]==1 and r["k30"]==3 and r["amt30"]==1740 and r["loss30"]==-58.5, r
        assert r["qrows"]==1 and "ROZZANA" in r["qtxt"], r
        assert len(r["lrows"])==1 and "ROZZANA" in r["lrows"][0], r
        assert r["cus"][0][0]==r["y"] and r["cus"][1]==2, r
        assert r["sq"]==r["cus"][0] and r["sqbar"], r
        await pg.screenshot(path=os.path.join(SHOTS,"repx.png"),full_page=False)
        assert not [e for e in errs if "404" not in e], errs
        print("✅ रिपोर्ट तारीख+खोज टेस्ट पास")
        await b.close()
asyncio.run(main())
