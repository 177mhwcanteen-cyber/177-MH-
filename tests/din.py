"""🏪 एक व्यस्त घंटा (24-12-2026 दौर 2) — साथी के लॉगिन से असली बटन दबाकर 18 बिल लगातार: तेज़ नेट → धीमा नेट → नेट बंद → वापस → ऐप बीच में बंद।
आख़िर में: हर बिल सर्वर पर एक ही बार, हर एक का भुगतान वही जो दबाया (नकद/UPI/उलटकर बदला), कुल जोड़ मिले, स्टॉक ठीक उतना ही घटे, कतार ख़ाली, कोई बिल "बाकी" नहीं, कोई JS गलती नहीं।
उपयोग: python3 tests/din.py <www> <shots>"""
import asyncio, functools, http.server, json, os, re, sys, threading
from playwright.async_api import async_playwright
H=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(H,".."); WWW=os.path.abspath(sys.argv[1]); SHOTS=os.path.abspath(sys.argv[2]); os.makedirs(SHOTS,exist_ok=True); PORT=8878
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(("127.0.0.1",PORT),functools.partial(Q,directory=WWW));threading.Thread(target=srv.serve_forever,daemon=True).start()
MOCK=open(H+"/mock-firebase.js",encoding="utf8").read()+"\ntry{firebase.firestore.FieldValue.delete=firebase.firestore.FieldValue.delete||(()=>null)}catch(e){}\n"+open(os.path.join(R,"node_modules/jsbarcode/dist/JsBarcode.all.min.js"),encoding="utf8").read()
CFG="""window.SE_CONFIG={org:"mh177",firebase:{apiKey:"TEST",projectId:"t"},ownerHash:"465bf0ff70fca5f4025f1dab7dd7a1ad8298b39f1635f64b0ad3cfa0bb78c334",ownerName:"विक्रम जी",updateUrl:"",photoUrl:""};"""
errs=[]
async def page(ctx,mock,users):
    pg=await ctx.new_page();pg.on("pageerror",lambda e: errs.append(str(e)))
    await pg.add_init_script(f"window.__MOCK__={json.dumps(mock)};window.__USERS__={json.dumps(users)};window.print=()=>{{}};window.confirm=()=>true;window.alert=()=>{{}};window.open=()=>({{}});")
    await pg.route("**/lib/vendor.js",lambda r: r.fulfill(body=MOCK,content_type="application/javascript"))
    await pg.route("**/config.js",lambda r: r.fulfill(body=CFG,content_type="application/javascript"))
    await pg.route("**/migrate.json",lambda r: r.fulfill(body=open(os.path.join(H,"fixture-migrate.json"),encoding="utf8").read(),content_type="application/json"))
    await pg.route(re.compile(r"^(?!http://127\.0\.0\.1).*"),lambda r: r.abort())
    await pg.goto(f"http://127.0.0.1:{PORT}/index.html");return pg
CLR="document.querySelectorAll('.pinlock,#sgNag,.sgnag,#sivAsk').forEach(x=>x.remove())"
async def staff(pg):
    await pg.wait_for_selector("#lock:not([hidden])")
    for d in "8209593527482916": await pg.click(f'#lock [data-k="{d}"]')
    await pg.wait_for_selector("#lock",state="hidden");await pg.wait_for_timeout(1200);await pg.evaluate(CLR)
async def main():
    users={"sabziexpress3600@gmail.com":{"uid":"own","pw":"secret123"}}
    async with async_playwright() as p:
        b=await p.chromium.launch();c0=await b.new_context(viewport={"width":400,"height":860},service_workers="block");pg=await page(c0,{},users)
        await pg.wait_for_selector("#lock:not([hidden])");await pg.click('[data-lg="to-owner"]');await pg.fill("#lgEmail","sabziexpress3600@gmail.com");await pg.fill("#lgPass","secret123");await pg.click('[data-lg="owner-go"]');await pg.wait_for_selector("#lock",state="hidden");await pg.wait_for_timeout(1200)
        await pg.evaluate("S.tab='set';showTab()");await pg.wait_for_timeout(300);await pg.click("[data-migrate]");await pg.wait_for_timeout(2500);await pg.evaluate("S.tab='set';showTab()");await pg.wait_for_timeout(300)
        await pg.fill("#stName","दिनेश जी");await pg.fill("#stPhone","8209593527");await pg.fill("#stPin","482916");await pg.click("[data-staffadd]");await pg.wait_for_timeout(700)
        await pg.evaluate("(async()=>{await S.db.doc('settings/main').set({upi:'x@upi'},{merge:true});const L=S.items.filter(i=>i.active!==false&&i.unit!=='kg'&&(+i.sale||0)>0&&!i.packOf&&!i.secret).slice(0,6);window.__ids=L.map(i=>i.id);for(const i of L){await S.db.collection('items').doc(i.id).update({track:true});await S.db.collection('pstock').doc(i.id).set({qty:500})}})()");await pg.wait_for_timeout(500)
        ids=await pg.evaluate("__ids");mock=await pg.evaluate("window.__MOCK__");users=await pg.evaluate("window.__USERS__");await c0.close();assert len(ids)>=4,ids
        ctx=await b.new_context(viewport={"width":400,"height":860},service_workers="block");pg=await page(ctx,mock,users);await staff(pg)
        NET="""m=>{const D=S.db;if(!window.__rt)window.__rt=D.runTransaction.bind(D);window.__on=m!=='off';if(!window.__pn){window.__pn=1;Object.defineProperty(navigator,'onLine',{configurable:true,get:()=>window.__on})}
          D.runTransaction=m==='fast'?__rt:m==='slow'?f=>new Promise(r=>setTimeout(()=>r(__rt(f)),900)):()=>Promise.reject({code:'unavailable',message:'offline'})}"""
        want={};tot=0;sold={i:0 for i in ids};ms=[]
        async def bill(k,pay,undo=False):
            nonlocal tot
            n=1+k%3
            for j in range(n):
                i=ids[(k+j)%len(ids)];await pg.evaluate("id=>{addItem?addItem(id):0}" if await pg.evaluate("typeof addItem==='function'") else "id=>document.querySelector(`[data-item=\"${id}\"]`).click()",i);sold[i]+=1
            await pg.wait_for_timeout(60);t=await pg.evaluate("[S.cart.reduce((a,l)=>a+l.qty*l.rate,0),S.cart.length]");assert t[1]>=1,(k,t)
            t0=await pg.evaluate("performance.now()");await pg.click("#cartbtn");await pg.wait_for_selector("[data-sbone]",timeout=8000)
            r=await pg.evaluate("(()=>{const m=document.querySelector('[data-sbone=\"cash\"] b').textContent.replace(/[^\\d.]/g,'');const no=(document.querySelector('.sheet .sh-head')||document.querySelector('.sheet')).textContent.match(/[A-L]\\d{2}-(?:P?\\w+-)?\\d+/);return [+m,no&&no[0]]})()")
            assert r[1],(k,"बिल नंबर नहीं");want[r[1]]=(pay,r[0]);tot+=r[0]
            if undo: await pg.click(f'[data-sbone="{"cash" if pay=="upi" else "upi"}"]');await pg.click("[data-sbundo]");await pg.wait_for_selector("[data-sbone]")
            await pg.click(f'[data-sbone="{pay}"]');ms.append(await pg.evaluate("performance.now()")-t0);assert await pg.evaluate("!document.querySelector('#sheet>*')&&S.cart.length===0"),k
        await pg.evaluate(NET,"fast")
        for k in range(5): await bill(k,"cash" if k%2 else "upi",undo=k==3)
        await pg.evaluate(NET,"slow")
        for k in range(5,10): await bill(k,"upi" if k%3 else "cash")
        await pg.evaluate(NET,"off")
        for k in range(10,14): await bill(k,"cash" if k%2 else "upi")
        await pg.screenshot(path=SHOTS+"/din-offline.png");q=await pg.evaluate("outbox().length");assert q>=3,q  # नेट बंद: बिल फ़ोन में सुरक्षित
        await pg.evaluate(NET,"fast");await pg.evaluate("SB.holdNow()");await pg.evaluate("flushOutbox()");await pg.wait_for_function("outbox().length===0&&!Object.keys(S._inflight||{}).length",timeout=20000)
        for k in range(14,17): await bill(k,"cash" if k%2 else "upi")
        await pg.wait_for_timeout(700);await bill(17,"cash")  # भुगतान दबाया और उसी पल ऐप मर गया
        dead=await pg.evaluate("JSON.parse(JSON.stringify(window.__MOCK__))");hold=await pg.evaluate("localStorage.getItem('se_set1')");assert hold,"रुका भुगतान फ़ोन में लिखा नहीं"
        await pg.close();await ctx.new_page()
        pg=await page(ctx,dead,users);await pg.wait_for_timeout(1500)
        if await pg.locator("#lock:not([hidden])").count(): await staff(pg)
        await pg.evaluate("h=>{localStorage.setItem('se_set1',h);return SB.holdOld()}",hold);await pg.wait_for_function("outbox().length===0",timeout=20000);await pg.wait_for_timeout(500)
        db=await pg.evaluate("window.__MOCK__");B={}
        for key,docs in db.items():
            if re.match(r"^days/.*/bills$",key): B.update(docs)
        assert set(want)<=set(B),("सर्वर पर नहीं",set(want)-set(B));assert len(B)==len(want)==18,(len(B),len(want))
        bad=[(n,w,B[n].get("settled"),B[n].get("pay")) for n,w in want.items() if not B[n].get("settled") or abs(float((B[n].get("pay") or {}).get(w[0]) or 0)-w[1])>.01 or abs(sum(float(v or 0) for v in B[n]["pay"].values())-w[1])>.01];assert not bad,bad
        assert abs(sum(float(x["total"]) for x in B.values())-tot)<.01
        st={i:500-float((db.get("pstock") or {}).get(i,{}).get("qty",500)) for i in ids};assert all(abs(st[i]-sold[i])<.001 for i in ids),(st,sold)
        assert await pg.evaluate("SB.unpaid().length")==0 and not errs,errs
        print("बिल → भुगतान (ms, हर बिल):",[round(x) for x in ms]);await b.close();print("✅ एक व्यस्त घंटा: 18 बिल, 3 तरह का नेट, ऐप बीच में बंद — हर रुपया और हर पीस मिला")
asyncio.run(main())
