"""📸 MRP पक्की करें (14-12-2026, विक्रम जी): SMR — भाव कभी अपने-आप नहीं बदलता, तम्बाकू सूची में नहीं, साथी फोटो+MRP भेजे, मालिक मंज़ूर करे;\nआज की रिपोर्ट + ऑडिटर में गिनती; 15-12 से नया सामान अपने-आप सूची में. उपयोग: python3 tests/mrp.py <www> <shots>"""
import asyncio, json, os, sys, threading, http.server, functools, re
from playwright.async_api import async_playwright
H=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(H,".."); WWW=os.path.abspath(sys.argv[1]); SHOTS=os.path.abspath(sys.argv[2]); os.makedirs(SHOTS,exist_ok=True); PORT=8893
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
PNG="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="
async def main():
    users={"sabziexpress3600@gmail.com":{"uid":"own","pw":"secret123"}}
    async with async_playwright() as p:
        b=await p.chromium.launch()
        pg=await page(b,{},users);await owner(pg)
        await pg.evaluate("S.tab='set';showTab()");await pg.wait_for_timeout(300);await pg.click("[data-migrate]");await pg.wait_for_timeout(2500)
        await pg.evaluate("""async()=>{const u=(id,o)=>S.db.collection('items').doc(id).update(o);const S0=SMR.START+3600e3;
          await u('k1001',{sale:140,mrp:120});await u('k1002',{sale:140,mrp:120,sub:'tob',name:'GOLD FLAKE MINT'});
          await u('k1003',{addedTs:S0});await u('k1004',{addedTs:S0,mrpOk:S0+3600e3});await u('k1005',{unit:'kg',sale:200,mrp:100});
          await u('k1010',{addedTs:1})}""");await pg.wait_for_timeout(800)
        r=await pg.evaluate("""async()=>{await SMR.load(true);const A=item('k1001'),B=item('k1002'),C=item('k1003'),D=item('k1004'),K=item('k1005');
          // A: बिक्री MRP से ऊपर → सूची · B: तम्बाकू → कभी नहीं · C: 15-12 के बाद नया, mrpOk नहीं → सूची · D: खेप में पैकेट से पक्का → नहीं · K: किलो → नहीं
          const kd=SMR.khDiff(S.items,{items:{k1009:{m:30,d:'2026-12-10'},k1006:{m:150,d:'2026-12-10'}}},SMR.Q);
          return {a:SMR.why(A),b:SMR.why(B),c:SMR.why(C),d:SMR.why(D),k:SMR.why(K),kd:Object.keys(kd),kw:(kd.k1009||{}).why,sale:[A.sale,B.sale]}}""")
        print(r)
        assert r["a"] and not r["b"] and r["c"] and not r["d"] and not r["k"], r
        assert r["kd"]==["k1009"] and "30" in r["kw"], r
        # 📒 ख़रीद-बिल का MRP अलग → झंडा → सूची में
        await pg.evaluate("SMR.Q.f.k1009={ts:Date.now(),m:30,why:'ख़रीद-बिल पर MRP ₹30'}")
        assert await pg.evaluate("SMR.why(item('k1009')).length>0")
        # ---- आज की रिपोर्ट + ऑडिटर ----
        c=await pg.evaluate("({n:SMR.count().n,w:(SAJ.warn().find(x=>x.k==='mrp')||{}).t||'',au:SAU.html({})})")
        assert c["n"]>=3 and "MRP पक्का करना बाकी" in c["w"] and "MRP पक्का करना बाकी" in c["au"], c
        # ---- 💲 भाव जाँच → 📸 MRP पक्की करें ----
        await pg.evaluate("closeSheet();SMR.open()");await pg.wait_for_selector(".smr-r",timeout=6000);await pg.wait_for_timeout(400)
        u=await pg.evaluate("({chip:!!document.querySelector('[data-spcf=mrpok]'),rows:[...document.querySelectorAll('.smr-r')].map(r=>r.dataset.spcrow),t:document.querySelector('.spc').textContent})")
        assert u["chip"] and "k1001" in u["rows"] and "k1002" not in u["rows"] and "GOLD FLAKE" not in u["t"], u
        await pg.screenshot(path=SHOTS+"/mrp-owner.png")
        # ---- साथी: बिना फोटो नहीं, फोटो + MRP → कतार, भाव/MRP नहीं बदले ----
        s=await pg.evaluate("""async(P)=>{S.isOwner=false;const a=await SMR.send('k1001',125);SMR.ph.k1001=P;const ok=await SMR.send('k1001',125);
          const it=item('k1001'),d=(await S.db.doc('days/_mrp/meta/q').get()).data()||{},p=(d.p||{}).k1001||{};
          const ph=p.ph?(await S.db.doc('days/_mrp/meta/'+p.ph).get()).data():null;
          return {a,ok,mrp:it.mrp,sale:it.sale,ok2:+it.mrpOk||0,v:p.v,st:p.st||null,ph:!!(ph&&ph.d),pend:!!SMR.pend('k1001')}}""",PNG)
        print(s)
        assert s["a"] is False and s["ok"] is True and s["mrp"]==120 and s["sale"]==140 and not s["ok2"] and s["v"]==125 and s["st"] is None and s["ph"] and s["pend"], s
        await pg.evaluate("SPC.redraw()");await pg.wait_for_timeout(200)
        assert await pg.evaluate("document.querySelector('[data-spcrow=k1001]').textContent.includes('मंज़ूरी बाकी')")
        await pg.screenshot(path=SHOTS+"/mrp-saathi.png")
        # ---- मालिक: फोटो देखे, ✓ मंज़ूर → MRP बदले, बिक्री भाव वही ----
        await pg.evaluate("S.isOwner=true;SPC.redraw()");await pg.wait_for_timeout(200)
        await pg.click('[data-spcrow=k1001] [data-smrsee]');await pg.wait_for_selector('#smrImg-k1001 img',timeout=4000)
        await pg.click('[data-smrok=k1001]');await pg.wait_for_timeout(600)
        o=await pg.evaluate("""async()=>{const it=item('k1001'),d=(await S.db.doc('days/_mrp/meta/q').get()).data()||{};
          return {mrp:it.mrp,sale:it.sale,ok:+it.mrpOk>0,st:d.p.k1001.st,h:Object.keys(d.h||{}).length,why:SMR.why(it),row:!!document.querySelector('[data-spcrow=k1001]'),
            log:(S.priceLog||[]).some(l=>l.id==='k1001'&&l.field==='mrp')}}""")
        print(o)
        assert o["mrp"]==125 and o["sale"]==140 and o["ok"] and o["st"]=="ok" and o["h"]>=1 and not o["why"] and not o["row"], o
        # ---- ✕ फिर से फोटो: सामान सूची में ही रहे ----
        x=await pg.evaluate("""async(P)=>{S.isOwner=false;SMR.ph.k1003=P;await SMR.send('k1003',110);S.isOwner=true;await SMR.reject('k1003');
          const d=(await S.db.doc('days/_mrp/meta/q').get()).data();return {st:d.p.k1003.st,why:SMR.why(item('k1003')).length,mrp:item('k1003').mrp,ok:+item('k1003').mrpOk||0}}""",PNG)
        assert x["st"]=="no" and x["why"]>0 and x["mrp"]==110 and not x["ok"], x
        # ---- ✏️ पॉपअप: मालिक "MRP पक्की करवाएँ" ----
        await pg.evaluate("closeSheet();SPC.editPop(item('k1010'))");await pg.wait_for_timeout(300)
        await pg.click('[data-smrflag=k1010]');await pg.wait_for_timeout(300)
        assert await pg.evaluate("SMR.why(item('k1010')).length>0&&!!((SMR.Q.f||{}).k1010)")
        await pg.evaluate("closeSheet();SMR.open()");await pg.wait_for_selector(".smr-r",timeout=6000)
        await pg.evaluate("document.documentElement.dataset.theme='dark';document.body.classList.add('dark')");await pg.wait_for_timeout(200)
        await pg.screenshot(path=SHOTS+"/mrp-dark.png")
        await b.close()
    assert not errs, errs
    print("✅ 📸 MRP पक्की करें टेस्ट पास")
asyncio.run(main())
