"""🆔 पक्की पहचान (14-12-2026, विक्रम जी): किस्में (items.par) रिपोर्ट में मूल पर जुड़ें (SRR.roll), 👯 एक बारकोड दो सामान पर = 🛠️ सुधार में फ़िल्टर (SUD.dupBc)। चलाओ: python3 tests/pid.py <www> <shots>"""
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
        # 1) 🧬 किस्में मूल पर: SRR.roll शुद्ध जोड़
        r=await pg.evaluate("""()=>{const it=S.items.filter(i=>!i.virtual&&i.active!==false).slice(0,3);const [a,c,d]=it;c.par=a.id;d.par=a.id;
          const row=(i,q,amt,pf)=>({id:i.id,name:i.name,it:i,qty:q,amt,cost:0,miss:0,est:0,n:1,rates:{[amt/q]:q},pf,last:'2026-12-14',unit:'pc'});
          const R=SRR.roll([row(a,1,100,10),row(c,2,60,null),row(d,3,90,-5)]);delete c.par;delete d.par;
          return {n:R.length,id:R[0].id,qty:R[0].qty,amt:R[0].amt,pf:R[0].pf,kids:R[0].kids.length,avg:R[0].avg,nm:R[0].name===a.name}}""")
        print(r);assert r=={"n":1,"id":r["id"],"qty":6,"amt":250,"pf":5,"kids":2,"avg":41.67,"nm":True}, r
        # बिना मूल वाले: पहले वैसे ही
        r2=await pg.evaluate("""()=>{const [a,c]=S.items.filter(i=>!i.virtual&&i.active!==false).slice(0,2);const row=(i)=>({id:i.id,name:i.name,it:i,qty:1,amt:5,rates:{5:1},pf:null});
          return SRR.roll([row(a),row(c)]).map(x=>[x.id,x.kids.length])}""")
        assert len(r2)==2 and all(k==0 for _,k in r2), r2
        # 2) 👯 एक बारकोड दो सामान पर — सुधार में फ़िल्टर, सही लिखो तो हटे
        d=await pg.evaluate("""async()=>{const [a,c]=S.items.filter(i=>!i.virtual&&i.active!==false&&!i.sx).slice(0,2);a.barcode='8901111222333';c.barcode='8901111222333,8909999000011';SUD._bcm=null;
          const F=SUD.FL.find(x=>x.k==='dupbc');const before=[F.test(a),F.test(c),SUD.dupBc(c)];
          SUD.openSheet('dupbc');await new Promise(r=>setTimeout(r,300));const html=document.getElementById('sudSheet').innerHTML;
          await SUD.apply(c,{barcode:'8909999000011'});SUD._bcm=null;return {before,after:[F.test(a),F.test(c)],row:html.includes('पर भी')}}""")
        print(d);assert d["before"]==[True,True,["8901111222333"]] and d["after"]==[False,False] and d["row"], d
        # 3) खेप में "par" भरता है (FILL)
        f=await pg.evaluate("""()=>fetch('se-packs.js').then(r=>r.text()).then(t=>t.includes('"tag","par"'))""")
        assert f
        assert not [e for e in errs if "404" not in e], errs
        print("✅ पक्की पहचान (किस्में + दोहरा बारकोड) टेस्ट पास")
        await b.close()
asyncio.run(main())
