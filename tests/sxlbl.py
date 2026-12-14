"""🥬 सब्ज़ी एक्सप्रेस के पैकेट (मशरूम) का लेबल 177 के बारकोड मोड में (05-12-2026, विक्रम जी)।\nउपयोग: python3 tests/sxlbl.py <www> <shots>"""
import asyncio, json, os, sys, threading, http.server, functools, re
from playwright.async_api import async_playwright
H=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(H,".."); WWW=os.path.abspath(sys.argv[1]); SHOTS=os.path.abspath(sys.argv[2]); os.makedirs(SHOTS,exist_ok=True); PORT=8799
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
        r=await pg.evaluate("""async()=>{const msgs=[];const kt=window.toast;window.toast=m=>{msgs.push(String(m));try{kt(m)}catch(e){}};
          S.items.push({id:'sx-mushroom',name:'MUSHROOM (PACK) मशरूम',short:'MUSHROOM (PACK)',cat:'sabzi',sub:'sabzi',unit:'pk',sale:65,mrp:0,plu:0,barcode:'2000000123457',active:true,virtual:true,sx:true});
          S.items.push({id:'sx-corn',name:'SWEET CORN',short:'SWEET CORN',cat:'sabzi',sub:'sabzi',unit:'pk',sale:40,mrp:0,plu:0,barcode:'',active:true,virtual:true,sx:true});
          S.tab='bill';showTab();S.lblMode=true;renderBill();const c0=SL.count();
          SL.tap(item('sx-mushroom'),1);const c1=SL.count();
          SL.tap(item('sx-corn'),1);const c2=SL.count();
          const ok=SL.scan('2000000123457');const c3=SL.count();
          const d=SL.dataOf(item('sx-mushroom'));
          quickAdd(item('sx-mushroom'),1);const c4=SL.count();
          window.toast=kt;return {c0,c1,c2,c3,c4,bc:d.bc,price:d.price,msgs,cart:S.cart.length,st:SBC.cand(item('sx-mushroom'))}}""")
        print(r)
        assert r["c1"]==r["c0"]+1 and r["c2"]==r["c1"] and r["c3"]==r["c1"]+1 and r["c4"]==r["c3"]+1, r
        assert r["bc"]=="2000000123457" and r["price"]==65 and r["cart"]==0 and r["st"] is False, r
        assert any("SWEET CORN" in m and "बारकोड" in m for m in r["msgs"]), r
        assert not errs, errs
        print("✅ सब्ज़ी पैकेट लेबल टेस्ट पास")
        await b.close()
asyncio.run(main())
