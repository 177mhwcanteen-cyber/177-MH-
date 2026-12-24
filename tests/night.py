"""🌙 रात का पक्का हिसाब (07-12-2026, बड़ा काम चरण 4): सामान-वार बिक्री, स्टॉक सुबह→आया→बिका→अभी, गड़बड़ (बिका पर स्टॉक नहीं घटा,
माइनस स्टॉक), A4/WhatsApp में यह सब; साथी को रात 10 बजे सिर्फ़ अपनी बिक्री।  उपयोग: python3 tests/night.py <www> <shots>"""
import asyncio, json, os, sys, threading, http.server, functools, re
from playwright.async_api import async_playwright
H=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(H,".."); WWW=os.path.abspath(sys.argv[1]); SHOTS=os.path.abspath(sys.argv[2]); os.makedirs(SHOTS,exist_ok=True); PORT=8789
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
    return ctx,pg
async def bill(pg,code,n=1):
    for _ in range(n): await pg.evaluate(f"handleScan('{code}')");await pg.wait_for_timeout(150)
    await pg.evaluate("openCheckout()");await pg.wait_for_timeout(400)
    await pg.evaluate("const b=document.querySelector('[data-pay=\"cash\"]');if(b)b.click()");await pg.wait_for_timeout(200)
    await pg.evaluate("(document.querySelector('#sheet [data-save]')||{click:()=>saveBill()}).click()")
    await pg.wait_for_function("!S.saving&&S.cart.length===0",timeout=10000);await pg.evaluate("closeSheet&&closeSheet()");await pg.wait_for_timeout(500)
async def main():
    users={"sabziexpress3600@gmail.com":{"uid":"own","pw":"secret123"}}
    async with async_playwright() as p:
        b=await p.chromium.launch()
        ctx,pg=await page(b,{},users)
        await pg.click('[data-lg="to-owner"]');await pg.fill("#lgEmail","sabziexpress3600@gmail.com");await pg.fill("#lgPass","secret123")
        await pg.click('[data-lg="owner-go"]');await pg.wait_for_selector("#lock",state="hidden");await pg.wait_for_timeout(1200)
        await pg.evaluate("S.tab='set';showTab()");await pg.wait_for_timeout(300);await pg.click("[data-migrate]");await pg.wait_for_timeout(2500)
        await pg.evaluate("S.tab='set';showTab()");await pg.wait_for_timeout(300)
        await pg.fill("#stName","दिनेश जी");await pg.fill("#stPhone","8209593527");await pg.fill("#stPin","482916");await pg.click("[data-staffadd]");await pg.wait_for_timeout(800)
        await pg.evaluate("S.tab='bill';showTab();document.querySelectorAll('.pinlock,#sgNag,.sgnag').forEach(x=>x.remove())")
        it=await pg.evaluate("(()=>{const L=S.items.filter(i=>i.code&&i.active!==false&&!i.virtual&&i.unit!=='kg'&&!i.packOf&&+i.sale>0&&String(i.barcode||'').length>=8).slice(0,2);L.forEach(i=>{i.track=true});return L.map(i=>({id:i.id,bc:String(i.barcode).split(',')[0]}))})()")
        a,c=it[0],it[1];print("सामान:",a,c)
        await pg.evaluate(f"(async()=>{{for(const id of ['{a['id']}','{c['id']}'])await S.db.collection('items').doc(id).set({{track:true}},{{merge:true}});await adjStock([['{a['id']}',10]],'🧾 खरीद-बिल का माल')}})()");await pg.wait_for_timeout(500)
        await bill(pg,a["bc"],2)
        await pg.evaluate(f"S.pstock['{c['id']}']={{qty:-1}}")
        # ✋ नकली गड़बड़: बिल में बिका पर स्टॉक-लॉग नहीं (पुराने ऐप / आधा बिल)
        await pg.evaluate(f"S.dayBills=[{{no:'X1',date:today(),by:'own',byName:'विक्रम जी',total:30,pay:{{cash:30}},mode:'walk',lines:[{{id:'{c['id']}',name:'C',unit:'pc',qty:1,rate:30,amt:30}}]}},...S.dayBills]")
        x=await pg.evaluate("SNT.load(true).then(()=>SNT.calc())")
        ra=[r for r in x["stock"] if r["id"]==a["id"]][0];print("स्टॉक A:",ra)
        assert ra["in"]==10 and ra["sold"]==2 and ra["cut"]==2 and abs(ra["now"]-(ra["morning"]+10-2))<1e-6, ra
        bad={b_["id"]:b_["why"] for b_ in x["bad"]};print("गड़बड़:",bad)
        assert c["id"] in bad and a["id"] not in bad, bad
        assert any(s["id"]==a["id"] and s["qty"]==2 for s in x["items"]), x["items"][:3]
        t=await pg.evaluate("SRP.nightText()");assert "सामान-वार बिक्री" in t and "सुबह → आया → बिका → अभी" in t and "स्टॉक गड़बड़" in t, t[-400:]
        h=await pg.evaluate("SRP.nightA4()");assert "<table" in h and "स्टॉक में गड़बड़" in h
        card=await pg.evaluate("SRP.nightHTML()");assert "snt-l" in card
        await pg.evaluate("SRP.NIGHT_H=0;localStorage.removeItem('se_night');SRP.nightAuto(true)");await pg.wait_for_timeout(1200)
        sh=await pg.evaluate("document.querySelector('#sheet').innerText");assert "सामान-वार बिक्री" in sh, sh[:300]
        await pg.screenshot(path=os.path.join(SHOTS,"night-owner.png"),full_page=True)
        mock=await pg.evaluate("window.__MOCK__");users=await pg.evaluate("window.__USERS__");await ctx.close()
        # 👤 साथी: अपनी बिक्री ही
        ctx,pg=await page(b,mock,users)
        for d in "8209593527": await pg.click(f'#lock [data-k="{d}"]')
        for d in "482916": await pg.click(f'#lock [data-k="{d}"]')
        await pg.wait_for_selector("#lock",state="hidden");await pg.wait_for_timeout(1200)
        await pg.evaluate("document.querySelectorAll('.pinlock,#sgNag,.sgnag').forEach(x=>x.remove());S.tab='bill';showTab()")
        await bill(pg,a["bc"],1)
        # 🟢 24-12: ट्रे में सामान हो तो बिल के ऊपर कुछ नहीं खुलता, निशान भी नहीं लगता; ट्रे ख़ाली होते ही खुलता है
        r=await pg.evaluate("(()=>{closeSheet&&closeSheet();S.tab='bill';SRP.NIGHT_H=0;localStorage.removeItem('se_night_st');S.cart.push({id:'zz',key:'zz',name:'X',unit:'pc',qty:1,rate:1,amt:1});SNT.staffAuto();const a=[!!document.querySelector('#sheet>*'),localStorage.getItem('se_night_st')];S.cart.length=0;return a})()")
        assert r==[False,None],r
        await pg.evaluate("closeSheet&&closeSheet();SRP.NIGHT_H=0;localStorage.removeItem('se_night_st');SNT.staffAuto()");await pg.wait_for_timeout(400)
        txt=await pg.evaluate("SNT._st||''");print("साथी:",txt)
        if not txt: print("डीबग:",await pg.evaluate("JSON.stringify({own:!!S.isOwner,uid:S.uid,demo:S.demo,h:SRP.NIGHT_H,ls:localStorage.getItem('se_night_st')})"))
        mine=await pg.evaluate("S.dayBills.filter(b=>!b.cancelled&&b.by===S.uid).reduce((a,b)=>a+b.total,0)")
        assert "(1 बिल)" in txt and txt.find(str(round(mine)))>0, (txt,mine)
        y=await pg.evaluate("SNT.calc()");assert not y["stock"] and not y["bad"], y  # साथी को स्टॉक/गड़बड़ नहीं
        await pg.screenshot(path=os.path.join(SHOTS,"night-staff.png"))
        assert not errs, errs[:3]
        print("✅ रात का हिसाब टेस्ट पास")
        await b.close()
asyncio.run(main())
