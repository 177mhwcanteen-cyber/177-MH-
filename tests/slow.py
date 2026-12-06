"""⚡ धीमे नेट पर बिल (05-12-2026, मनजीत भाई): सेव 1.5 सेकंड में खत्म, बिल पीछे से सर्वर पर, स्टॉक एक बार ही कटे।\nउपयोग: python3 tests/slow.py <www> <shots>"""
import asyncio, json, os, sys, threading, http.server, functools, re
from playwright.async_api import async_playwright
H=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(H,".."); WWW=os.path.abspath(sys.argv[1]); SHOTS=os.path.abspath(sys.argv[2]); os.makedirs(SHOTS,exist_ok=True); PORT=8797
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
        await pg.evaluate("S.tab='set';showTab()");await pg.wait_for_timeout(300)
        await pg.fill("#stName","दिनेश जी");await pg.fill("#stPhone","8209593527");await pg.fill("#stPin","482916");await pg.click("[data-staffadd]");await pg.wait_for_timeout(800)
        mock=await pg.evaluate("window.__MOCK__");users=await pg.evaluate("window.__USERS__");await pg.context.close()
        pg=await page(b,mock,users);await staff(pg)
        # धीमा नेट: बिल की हर set() 4 सेकंड
        await pg.evaluate(r"""(()=>{const orig=S.db.collection.bind(S.db);S.db.collection=p=>{const c=orig(p);if(/^days\/.*\/bills$/.test(p)){const od=c.doc;c.doc=id=>{const r=od(id);const os=r.set.bind(r);r.set=(d,o)=>new Promise(res=>setTimeout(()=>res(os(d,o)),4000));return r}}return c}})()""")
        code="2000000100104"
        await pg.evaluate(f"S.tab='bill';showTab();handleScan('{code}')");await pg.wait_for_timeout(300)
        iid=await pg.evaluate("S.cart[0].id");st0=await pg.evaluate(f"+(S.pstock['{iid}']||{{}}).qty||0")
        await pg.evaluate("openCheckout()");await pg.wait_for_timeout(900)
        t0=await pg.evaluate("Date.now()");await pg.click("[data-sblater]")
        await pg.wait_for_function("!S.saving&&S.cart.length===0",timeout=6000);t1=await pg.evaluate("Date.now()")
        ms=t1-t0;print("सेव में लगा (ms):",ms);assert ms<1000,ms  # 06-12 भाग B: 3 s → 1 s
        pre=await pg.evaluate("JSON.parse(localStorage.getItem('se_savems')||'[]').slice(-1)[0]");print("नंबर पहले से:",pre);assert pre and pre[1]<1000, pre
        ob=await pg.evaluate("outbox().length");inf=await pg.evaluate("Object.keys(S._inflight||{}).length");print("कतार:",ob,"पीछे चल रहे:",inf);assert ob==1 and inf==1
        await pg.evaluate("flushOutbox()")  # पीछे चल रहे बिल को दोबारा न भेजे
        await pg.wait_for_function("outbox().length===0&&!Object.keys(S._inflight||{}).length",timeout=12000)
        bills=await pg.evaluate(r"Object.keys(window.__MOCK__).filter(k=>/^days\/.*\/bills$/.test(k)).map(k=>Object.keys(window.__MOCK__[k]).length).reduce((a,b)=>a+b,0)")
        st1=await pg.evaluate(f"+(S.pstock['{iid}']||{{}}).qty||0");print("बिल सर्वर पर:",bills,"स्टॉक",st0,"→",st1)
        assert bills>=1
        assert abs((st0-st1))<=1.0001, (st0,st1)  # स्टॉक एक बार ही कटा (या ट्रैक नहीं)
        # ⚡ भाग B2: बिल-नंबर का transaction भी धीमा (4 s) → 800 ms बाद बिना-नेट नंबर, देर से आया नंबर "बचे नंबर" में
        await pg.evaluate(r"""(()=>{const o=S.db.runTransaction.bind(S.db);S.db.runTransaction=f=>new Promise(r=>setTimeout(()=>r(o(f)),4000))})()""")
        await pg.evaluate(f"handleScan('{code}')");await pg.wait_for_timeout(200)
        await pg.evaluate("openCheckout()");await pg.wait_for_timeout(300)
        t0=await pg.evaluate("Date.now()");await pg.click("[data-sblater]")
        await pg.wait_for_function("!S.saving&&S.cart.length===0",timeout=6000);t1=await pg.evaluate("Date.now()")
        no2=await pg.evaluate("JSON.parse(localStorage.getItem('se_savems')).slice(-1)[0][0]");print("धीमा नंबर: सेव",t1-t0,"ms · नंबर",no2);assert t1-t0<1300 and "-P" in no2,(t1-t0,no2)
        await pg.wait_for_timeout(4500);sp=await pg.evaluate("SBB.spare().map(x=>x.no)");print("बचे नंबर:",sp);assert len(sp)==1 and sp[0]!=no2, sp
        await pg.evaluate(f"handleScan('{code}')");await pg.wait_for_timeout(200)
        tno=await pg.evaluate("S.bt[S.ai].no");assert tno==sp[0], (tno,sp)  # अगला बिल बचा नंबर लेता है
        assert not errs, errs
        print("✅ धीमा-नेट बिल टेस्ट पास")
        await b.close()
asyncio.run(main())
