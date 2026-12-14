"""📋 सामान-पत्री + 📈 भाव का इतिहास (14-12-2026, विक्रम जी): SPT — ख़रीद-इतिहास, सस्ता सप्लायर, स्कीम, बिक्री, कब मँगाना; सिर्फ़ मालिक.\nउपयोग: python3 tests/patri.py <www> <shots>"""
import asyncio, json, os, sys, threading, http.server, functools, re
from playwright.async_api import async_playwright
H=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(H,".."); WWW=os.path.abspath(sys.argv[1]); SHOTS=os.path.abspath(sys.argv[2]); os.makedirs(SHOTS,exist_ok=True); PORT=8879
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
KH={"_org":"mh177","items":{"k1001":{"c":12,"d":"2026-11-07","s":"किंजल","b":"x","n":4,"p":10}},
  "h":{"k1001":[["2026-03-18",9.5,"मीनाक्षी",1],["2026-10-19",10,"गोपालदास",0,"10+1"],["2026-10-30",11,"किंजल",0],["2026-11-07",12,"किंजल",0]]}}
async def main():
    users={"sabziexpress3600@gmail.com":{"uid":"own","pw":"secret123"}}
    async with async_playwright() as p:
        b=await p.chromium.launch()
        pg=await page(b,{},users);await owner(pg)
        await pg.evaluate("S.tab='set';showTab()");await pg.wait_for_timeout(300);await pg.click("[data-migrate]");await pg.wait_for_timeout(2500)
        r=await pg.evaluate("""(KH)=>{const A=item('k1001');A.sale=13;A.mrp=15;A.track=true;S.pstock.k1001={qty:4};
          const d=today(),ln=(q)=>({id:'k1001',qty:q,rate:13,amt:13*q});
          const B=[{lines:[ln(10)]},{lines:[ln(18)]},{cancelled:true,lines:[ln(50)]}];
          const R=SPT.calc(A,KH,B,{days:28});
          const E=SPT.calc(item('k1002'),KH,[],{days:28});
          return {sup:R.sup.map(x=>[x.s,x.c,x.n]),best:R.best.s,last:R.last.c,prev:R.prev.c,q:R.q,need:R.need,mPct:R.mPct,old:R.old,
            a:R.A.map(x=>x[1]),e:E.A.map(x=>x[1]),sch:R.sch.map(x=>x.sch)}}""",KH)
        print(r)
        assert r["sup"]==[["मीनाक्षी",9.5,1],["गोपालदास",10,1],["किंजल",12,2]], r
        assert r["best"]=="मीनाक्षी" and r["last"]==12 and r["prev"]==11 and r["q"]==28 and r["old"]==1, r
        assert r["need"]==10, r   # रोज़ 1 → 4 दिन का माल → 14 दिन का = 10
        assert r["mPct"]==8.3, r
        assert any("महँगा" in a for a in r["a"]) and any("मीनाक्षी" in a and "सस्ता" in a for a in r["a"]) and any("मँगाएँ" in a for a in r["a"]), r
        assert r["sch"]==["10+1"] and any("स्कीम" in a for a in r["a"]), r
        assert any("ख़रीद-बही में अभी" in a for a in r["e"]), r
        # ---- ✏️ पॉपअप → 📋 सामान-पत्री → ग्राफ़ ----
        await pg.evaluate("(KH)=>{SPC.kh=KH;SPT.load=async()=>[{lines:[{id:'k1001',qty:28,rate:13,amt:364}]}];SPC.editPop(item('k1001'))}",KH)
        await pg.wait_for_timeout(400)
        await pg.click("[data-sptopen]");await pg.wait_for_selector(".spt .spt-kp",timeout=8000);await pg.wait_for_timeout(2500)
        u=await pg.evaluate("({t:document.querySelector('.spt').textContent,cv:!!document.querySelector('#sptCh canvas'),bag:!!document.querySelector('[data-sptbag]'),rows:document.querySelectorAll('.spt-t tbody tr').length})")
        assert u["cv"] and u["rows"]==3 and "भाव का इतिहास" in u["t"] and "पुराने बिल" in u["t"] and "मीनाक्षी" in u["t"], u
        # 🎨 14-12 चार्ट-किट: दोनों ग्राफ़ पर "इसका मतलब", दुकान-तुलना का चार्ट (3 दुकान), ख़रीद = केसरिया
        k=await pg.evaluate("({m:document.querySelectorAll('.spt .sck-m').length,sup:!!document.querySelector('#sptSup canvas'),col:SPT.opt(SPT.last,SCK.tok()).series[0].lineStyle.color,money:SCK.tok().money})")
        assert k["m"]>=2 and k["sup"] and k["col"]==k["money"], k
        await pg.screenshot(path=SHOTS+"/patri-owner.png",full_page=False)
        await pg.evaluate("document.documentElement.dataset.theme='dark';document.body.classList.add('dark')");await pg.screenshot(path=SHOTS+"/patri-dark.png",full_page=False)
        await pg.click("[data-sptedit]");await pg.wait_for_timeout(300)
        assert await pg.evaluate("!!document.querySelector('.spc-ep')&&!document.querySelector('.spt')")
        # ---- साथी: कुछ नहीं ----
        s=await pg.evaluate("closeSheet();S.isOwner=false;SPT.open(item('k1001'));SPC.editPop(item('k1001'));[!!document.querySelector('.spt'),!!document.querySelector('[data-sptopen]'),document.querySelector('#sheet').textContent.includes('किंजल')]")
        assert s==[False,False,False], s
        await b.close()
    assert not errs, errs
    print("✅ 📋 सामान-पत्री टेस्ट पास")
asyncio.run(main())
