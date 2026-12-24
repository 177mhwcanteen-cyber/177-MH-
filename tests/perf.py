"""⚡ सस्ते फोन पर गति (07-12-2026, पूरी-जाँच): CPU 6 गुना धीमा (≈ ₹7-8 हज़ार वाला फोन), 1500 सामान।
स्कैन → बिल, खोज में टाइप, चेकआउट खुलना, बिल सेव, टैब बदलना — हर एक का समय (ms) + लंबे काम (longtask)।
उपयोग: python3 tests/perf.py <www> <shots>   (PERF_X=6 धीमापन, PERF_STRICT=1 तो सीमा पार = फेल)"""
import asyncio, json, os, sys, threading, http.server, functools, re
from playwright.async_api import async_playwright
H=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(H,".."); WWW=os.path.abspath(sys.argv[1]); SHOTS=os.path.abspath(sys.argv[2]); os.makedirs(SHOTS,exist_ok=True); PORT=8793
X=float(os.environ.get("PERF_X","6")); STRICT=os.environ.get("PERF_STRICT","1")=="1"
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(("127.0.0.1",PORT),functools.partial(Q,directory=WWW));threading.Thread(target=srv.serve_forever,daemon=True).start()
MOCK=open(H+"/mock-firebase.js",encoding="utf8").read()+"\ntry{firebase.firestore.FieldValue.delete=firebase.firestore.FieldValue.delete||(()=>null)}catch(e){}\n"+open(os.path.join(R,"node_modules/jsbarcode/dist/JsBarcode.all.min.js"),encoding="utf8").read()
CFG="""window.SE_CONFIG={org:"mh177",firebase:{apiKey:"TEST",projectId:"t"},ownerHash:"465bf0ff70fca5f4025f1dab7dd7a1ad8298b39f1635f64b0ad3cfa0bb78c334",ownerName:"विक्रम जी",updateUrl:"",photoUrl:""};"""
errs=[]
PROF=os.environ.get("PERF_PROF","")
async def prof_start(cdp):
    if PROF: await cdp.send("Profiler.enable");await cdp.send("Profiler.setSamplingInterval",{"interval":200});await cdp.send("Profiler.start")
async def prof_stop(cdp,name):
    if not PROF: return
    r=await cdp.send("Profiler.stop");pr=r["profile"];nodes={n["id"]:n for n in pr["nodes"]};self={}
    dt=pr.get("timeDeltas",[]);smp=pr.get("samples",[])
    for i,s in enumerate(smp):
        n=nodes[s];cf=n["callFrame"];k=f'{cf["functionName"] or "(anon)"} {cf["url"].split("/")[-1]}:{cf["lineNumber"]+1}'
        self[k]=self.get(k,0)+(dt[i] if i<len(dt) else 0)
    top=sorted(self.items(),key=lambda x:-x[1])[:14]
    print("🔬",name,"|"," · ".join(f"{k} {v//1000}ms" for k,v in top))
# सीमा (ms, 6× धीमे CPU पर) — इससे ज़्यादा = साथी को अटकता लगेगा
LIM={"scan":700,"type":700,"checkout":1500,"save":2500,"tab":4000}
# (मशीन का शोर ±50% — सीमा सिर्फ़ बड़ी गड़बड़ पकड़ती है: 07-12 से पहले दिन का हिसाब 16 से., चेकआउट 3.5 से., सेव 6 से. था)
# सेटिंग टैब टेस्ट में "पूरी लंबी" (__SET_FLAT__) बनती है — असली फोन पर मेन्यू वाली, इसलिए टैब-सीमा ढीली
async def main():
    users={"sabziexpress3600@gmail.com":{"uid":"own","pw":"secret123"}}
    async with async_playwright() as p:
        b=await p.chromium.launch()
        ctx=await b.new_context(viewport={"width":360,"height":780},service_workers="block")
        pg=await ctx.new_page();pg.on("pageerror",lambda e: errs.append(str(e)))
        await pg.add_init_script(f"window.__MOCK__={{}};window.__USERS__={json.dumps(users)};window.print=()=>{{}};window.confirm=()=>true;window.alert=()=>{{}};window.open=()=>({{}});")
        await pg.route("**/lib/vendor.js",lambda r: r.fulfill(body=MOCK,content_type="application/javascript"))
        await pg.route("**/config.js",lambda r: r.fulfill(body=CFG,content_type="application/javascript"))
        await pg.route("**/migrate.json",lambda r: r.fulfill(body=open(os.path.join(H,"fixture-migrate.json"),encoding="utf8").read(),content_type="application/json"))
        await pg.route(re.compile(r"^(?!http://127\.0\.0\.1).*"),lambda r: r.abort())
        await pg.goto(f"http://127.0.0.1:{PORT}/index.html");await pg.wait_for_selector("#lock:not([hidden])")
        await pg.click('[data-lg="to-owner"]');await pg.fill("#lgEmail","sabziexpress3600@gmail.com");await pg.fill("#lgPass","secret123")
        await pg.click('[data-lg="owner-go"]');await pg.wait_for_selector("#lock",state="hidden");await pg.wait_for_timeout(1200)
        await pg.evaluate("S.tab='set';showTab()");await pg.wait_for_timeout(300);await pg.click("[data-migrate]");await pg.wait_for_timeout(2500)
        # खेपें (SPK.apply, लॉगिन के 9 से. बाद) पूरी होने दो — नापते समय बीच में न चलें
        await pg.wait_for_timeout(7000);await pg.wait_for_function("!(window.SPK&&SPK._busy)",timeout=60000);await pg.wait_for_timeout(800)
        # 1500 सामान (असली दुकान जितना) — मौजूदा सामान की नकल, नए id/कोड
        n=await pg.evaluate("""(()=>{const base=S.items.filter(i=>!i.virtual&&i.active!==false);const add=[];let k=0;
          while(base.length+add.length<1500){const s=base[k%base.length];k++;add.push({...s,id:'pf'+k,code:String(2000009000000+k),name:(s.name||'')+' '+k,short:(s.short||s.name||'').slice(0,18)+' '+k})}
          S.items.push(...add);S.items.forEach(i=>{if(i.track&&!S.pstock[i.id])S.pstock[i.id]={qty:50}});S.tab='bill';showTab();return S.items.length})()""")
        print("सामान:",n)
        cdp=await ctx.new_cdp_session(pg);await cdp.send("Emulation.setCPUThrottlingRate",{"rate":X})
        await pg.evaluate("window.__LT=[];new PerformanceObserver(l=>l.getEntries().forEach(e=>__LT.push([e.name,Math.round(e.duration)]))).observe({entryTypes:['longtask']})")
        R_={}
        if os.environ.get("PERF_COUNT"):
            await pg.evaluate("""(()=>{window.__C={};const w=(o,n)=>{const f=o[n];if(typeof f!=='function')return;o[n]=function(){__C[n]=(__C[n]||0)+1;return f.apply(this,arguments)}};
              ['renderBillTabs','renderBill','renderTabs','renderBcust','drawCheckout','showTab','renderDay','renderReport'].forEach(n=>{try{const f=eval(n);if(typeof f==='function'){const g=function(){__C[n]=(__C[n]||0)+1;if(window.__ST&&n===(window.__STN||'renderBill')){const s=(new Error().stack||'').split('\\n').slice(2,5).map(x=>x.trim().replace(/http:\\/\\/[^/]+\\//,'')).join(' < ');__ST[s]=(__ST[s]||0)+1}const _t=performance.now();try{return f.apply(this,arguments)}finally{__C[n+'_ms']=Math.round((__C[n+'_ms']||0)+performance.now()-_t)}};eval(n+'=g')}}catch(e){}})})()""")
        # 1) स्कैन → बिल में (handleScan + रेंडर पूरा होने तक, अगले फ्रेम तक)
        codes=await pg.evaluate("S.items.filter(i=>i.code&&i.active!==false&&!i.virtual&&!i.kg&&i.unit!=='kg').slice(0,12).map(i=>i.code)")
        ts=[];await prof_start(cdp)
        for c in codes[:10]:
            t=await pg.evaluate(f"""new Promise(r=>{{const t0=performance.now();handleScan('{c}');requestAnimationFrame(()=>setTimeout(()=>r(performance.now()-t0),0))}})""")
            ts.append(t)
        await pg.wait_for_timeout(300);await prof_stop(cdp,"scan")
        if os.environ.get("PERF_COUNT"): print("गिनती",'10 स्कैन',":",await pg.evaluate("JSON.stringify(__C)"));await pg.evaluate("__C={}")
        R_["scan"]=sorted(ts)[len(ts)//2];print("स्कैन (ms):",[round(x) for x in ts])
        # 2) खोज में टाइप — हर अक्षर पर
        await pg.evaluate("document.querySelectorAll('.pinlock,#sgNag,.sgnag').forEach(x=>x.remove())")
        ts=[]
        for i,ch in enumerate("AMUL"):
            t=await pg.evaluate(f"""new Promise(r=>{{const q=document.querySelector('#q');const t0=performance.now();q.value=q.value+'{ch}';q.dispatchEvent(new Event('input',{{bubbles:true}}));requestAnimationFrame(()=>setTimeout(()=>r(performance.now()-t0),0))}})""")
            ts.append(t)
        await pg.wait_for_timeout(500)
        if os.environ.get("PERF_COUNT"): print("गिनती",'4 अक्षर',":",await pg.evaluate("JSON.stringify(__C)"));await pg.evaluate("__C={}")
        R_["type"]=max(ts);print("टाइप (ms):",[round(x) for x in ts])
        await pg.evaluate("clearSearch&&clearSearch();renderBill()");await pg.wait_for_timeout(300)
        if os.environ.get("PERF_COUNT"): await pg.evaluate("__C={};window.__ST={};window.__STN='renderBillTabs'")
        # 3) चेकआउट खुलना
        await prof_start(cdp)
        R_["checkout"]=await pg.evaluate("new Promise(r=>{const t0=performance.now();openCheckout();requestAnimationFrame(()=>setTimeout(()=>r(performance.now()-t0),0))})")
        print("चेकआउट (ms):",round(R_["checkout"]));await prof_stop(cdp,"checkout")
        if os.environ.get("PERF_COUNT"): print("गिनती चेकआउट:",await pg.evaluate("JSON.stringify(__C)"));print("ढेर:",await pg.evaluate("JSON.stringify(Object.entries(__ST).sort((a,b)=>b[1]-a[1]).slice(0,6))"));await pg.evaluate("__C={}")
        await pg.wait_for_timeout(600)
        # 4) बिल सेव (नकद) — बटन दबाने से कार्ट खाली होने तक
        await pg.evaluate("S.co=S.co||{};const b=document.querySelector('[data-pay=\"cash\"]');if(b)b.click()");await pg.wait_for_timeout(300)
        if os.environ.get("PERF_COUNT"): await pg.evaluate("__C={};window.__MOCK_LOG=[]")
        await prof_start(cdp);t0=await pg.evaluate("performance.now()")
        await pg.evaluate("(document.querySelector('#sheet [data-save]')||document.querySelector('#sheet [data-sbone],#sheet [data-sbok]')||{click:()=>saveBill()}).click()")
        await pg.wait_for_function("!S.saving&&S.cart.length===0",timeout=90000)
        R_["save"]=await pg.evaluate(f"performance.now()-{t0}");print("सेव (ms):",round(R_["save"]));
        if os.environ.get("PERF_COUNT"): await pg.wait_for_timeout(500);print("गिनती सेव:",await pg.evaluate("JSON.stringify(__C)"));print("लिखाई:",await pg.evaluate("JSON.stringify(__MOCK_LOG.reduce((a,p)=>(a[p]=(a[p]||0)+1,a),{}))"));await pg.evaluate("__C={}")
        await pg.wait_for_timeout(300);await prof_stop(cdp,"save")
        await pg.evaluate("closeSheet&&closeSheet()");await pg.wait_for_timeout(400)
        # 5) टैब बदलना
        tt={}
        for tab in ["day","report","udhar","set","bill"]:
            await prof_start(cdp)
            tt[tab]=await pg.evaluate(f"new Promise(r=>{{const t0=performance.now();S.tab='{tab}';showTab();requestAnimationFrame(()=>setTimeout(()=>r(performance.now()-t0),0))}})")
            await prof_stop(cdp,"tab "+tab);await pg.wait_for_timeout(400)
        R_["tab"]=max(tt.values());print("टैब (ms):",{k:round(v) for k,v in tt.items()})
        lt=await pg.evaluate("__LT");print("लंबे काम:",len(lt),"सबसे लंबा",max([x[1] for x in lt] or [0]),"ms")
        await cdp.send("Emulation.setCPUThrottlingRate",{"rate":1})
        await pg.screenshot(path=os.path.join(SHOTS,"perf.png"))
        bad=[f"{k} {round(v)}>{LIM[k]}" for k,v in R_.items() if v>LIM[k]]
        print("नतीजा:",json.dumps({k:round(v) for k,v in R_.items()},ensure_ascii=False),"सीमा",LIM)
        assert not errs, errs[:3]
        if bad and STRICT: raise AssertionError("धीमा: "+", ".join(bad))
        print("✅ गति टेस्ट पास" if not bad else "⚠ धीमा (सीमा पार, STRICT बंद): "+", ".join(bad))
        await b.close()
asyncio.run(main())
