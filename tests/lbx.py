"""🏷️ बारकोड-मोड + और सामान डिब्बा (09-12-2026): SLX.\nउपयोग: python3 tests/lbx.py <www> <shots>"""
import asyncio, json, os, sys, threading, http.server, functools, re
from playwright.async_api import async_playwright
H=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(H,".."); WWW=os.path.abspath(sys.argv[1]); SHOTS=os.path.abspath(sys.argv[2]); os.makedirs(SHOTS,exist_ok=True); PORT=8835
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
        await pg.set_viewport_size({"width":412,"height":860})
        await pg.evaluate("S.tab='bill';showTab()");await pg.wait_for_timeout(300)
        await pg.evaluate("""S.items.push({id:'tkg',name:'CRISPY JALEBI',unit:'kg',sale:200,cat:'mithai',active:true},{id:'tk1',name:'MARWARI KACHORI',hi:'मारवाड़ी कचौरी',unit:'pc',sale:25,code:'2101',tag:1,cat:'fast',active:true},{id:'tnb',name:'LOOSE THING',unit:'pc',sale:30,cat:'kirana',active:true})""")
        # 1. बारकोड मोड + किलो = वज़न-पॉपअप नहीं
        await pg.evaluate("SL.clear();S.lblMode=true;renderBill();SL.syncBar()");await pg.wait_for_timeout(200)
        await pg.evaluate("openQty(item('tkg'))");await pg.wait_for_timeout(250)
        assert await pg.locator(".qpop").count()==0,"वज़न-पॉपअप नहीं"
        assert await pg.evaluate("JSON.parse(localStorage.getItem('se_lq')).some(r=>r.id==='tkg')"),"लेबल-लिस्ट में"
        # मिठाई शीट से (टाइल) भी
        await pg.evaluate("S.lblMode=false;SL.clear();SFF.sheet('mt')");await pg.wait_for_timeout(400)
        assert await pg.locator("#lxBox").count()==1,"नीचे वाला डिब्बा"
        assert await pg.locator('#lxBox [data-lxadd="tk1"]').count()==1,"टैग वाला सामान डिब्बे में"
        await pg.click('#lxBox [data-lxadd="tk1"]');await pg.wait_for_timeout(200)
        assert await pg.evaluate("SL.count()")==1 and await pg.evaluate("SLX._flown>0"),"जुड़ा + उड़ान"
        await pg.fill("#lxQ","loose thi");await pg.wait_for_timeout(100)
        assert await pg.locator('#lxF [data-lxadd="tnb"]').count()==1,"खोज"
        await pg.click('#lxF [data-lxadd="tnb"]');await pg.wait_for_timeout(200)
        assert await pg.evaluate("SL.count()")==2
        await pg.screenshot(path=os.path.join(SHOTS,"lbx-box.png"))
        # 2. बिना बारकोड = टैग छपे (मना नहीं)
        r=await pg.evaluate("""async()=>{let k=0;const o=SE.rawPrint;window.__pr=[];try{return await SL.print([{id:'tnb',n:1}])}catch(e){return 'ERR '+e.message}}""")
        print("print",r);assert r!=0,"बिना बारकोड पर मना नहीं"
        await pg.evaluate("closeSheet()")
        # 3. ट्रे चेतावनी 6 सेकंड बाद भी
        await pg.evaluate("SL.clear();S.lblMode=true;renderBill();SL.tap(item('tk1'),1);SL.doneOf=()=>({ts:Date.now()-86400000,n:'मुकेश'});SL.tray()");await pg.wait_for_timeout(200)
        await pg.click("[data-ltgo]");await pg.wait_for_timeout(6200)
        t=await pg.inner_text("[data-ltgo]");print(t);assert "फिर भी" in t,"चेतावनी बनी रही"
        await b.close()
    assert not errs, errs
    print("✅ पूरा टेस्ट पास — बारकोड-मोड और डिब्बा")
asyncio.run(main())
