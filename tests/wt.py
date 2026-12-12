"""⚖️ वज़न-पहरा (09-12-2026): SWT.\nउपयोग: python3 tests/wt.py <www> <shots>"""
import asyncio, json, os, sys, threading, http.server, functools, re
from playwright.async_api import async_playwright
H=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(H,".."); WWW=os.path.abspath(sys.argv[1]); SHOTS=os.path.abspath(sys.argv[2]); os.makedirs(SHOTS,exist_ok=True); PORT=8833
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
        await pg.set_viewport_size({"width":360,"height":800})
        await pg.evaluate("S.tab='bill';showTab()");await pg.wait_for_timeout(300)
        u=await pg.evaluate("[SWT.parse('250'),SWT.parse('1'),SWT.parse('1.5'),SWT.parse('1000'),SWT.parse('25000'),SWT.lbl(.5),SWT.lbl(.3),SWT.lbl(1.2)]")
        print(u);assert u[:5]==[0.25,1,1.5,1,25] and u[5]==["आधा किलो","500 ग्राम"] and u[6]==["300 ग्राम","0.300 किलो"] and u[7]==["1.2 किलो","1200 ग्राम"], u
        kg=await pg.evaluate("(S.items.find(x=>x.active!==false&&x.unit==='kg'&&priceOf(x)>0)||(S.items.push({id:'tkg',name:'SHAHI KAJU KATLI',unit:'kg',sale:840,cat:'mithai',active:true}),typeof rebuildIdx==='function'&&rebuildIdx(),item('tkg'))||{}).id")
        assert kg,"किलो वाला सामान"
        rate=await pg.evaluate(f"priceOf(item('{kg}'))")
        # 250 लिखो = 250 ग्राम
        await pg.evaluate(f"S.cart=[];refreshAfterCart();openQty(item('{kg}'))");await pg.wait_for_timeout(250)
        await pg.fill("#qIn","250");await pg.wait_for_timeout(80)
        say=await pg.inner_text("#wtSay");print(say);assert "पाव किलो" in say and "250 ग्राम" in say, say
        await pg.screenshot(path=os.path.join(SHOTS,"wt-pop.png"))
        await pg.click("[data-add]");await pg.wait_for_timeout(250)
        assert await pg.evaluate(f"S.cart.find(l=>l.id==='{kg}').qty")==0.25,"250 = 0.25 किलो"
        # ट्रे में दो लाइन
        await pg.evaluate("document.getElementById('ctray').classList.remove('min');ctray(true)");await pg.wait_for_timeout(200)
        t=await pg.inner_text("#ctray [data-ctedit]");print(t);assert "पाव किलो" in t and "250 ग्राम" in t, t
        # झटपट आधा किलो
        await pg.evaluate(f"S.cart=[];refreshAfterCart();openQty(item('{kg}'))");await pg.wait_for_timeout(250)
        await pg.click('.qpop [data-q="0.5"]');await pg.wait_for_timeout(200)
        assert await pg.evaluate(f"S.cart.find(l=>l.id==='{kg}').qty")==0.5
        # पुराना खुला = ग्राम में
        await pg.evaluate(f"openQty(item('{kg}'),0)");await pg.wait_for_timeout(250)
        assert await pg.input_value("#qIn")=="500","पहले से जुड़ा = ग्राम"
        await pg.evaluate("closeSheet()")
        # भारी = दो बार दबाना
        await pg.evaluate(f"S.cart=[];refreshAfterCart();openQty(item('{kg}'))");await pg.wait_for_timeout(250)
        await pg.fill("#qIn","25000");await pg.wait_for_timeout(80)
        assert await pg.evaluate("document.querySelector('.qpop [data-add]').classList.contains('wt-warn')"),"लाल बटन"
        await pg.click("[data-add]");await pg.wait_for_timeout(150)
        assert await pg.evaluate("S.cart.length")==0,"पहली दबाई पर नहीं जुड़ा"
        await pg.screenshot(path=os.path.join(SHOTS,"wt-warn.png"))
        await pg.click("[data-add]");await pg.wait_for_timeout(200)
        assert await pg.evaluate(f"S.cart.find(l=>l.id==='{kg}').qty")==25,"दूसरी दबाई पर जुड़ा"
        # बिल सेव पहरा (250 किलो)
        r=await pg.evaluate(f"[SWT.check([{{id:'{kg}',unit:'kg',qty:250,amt:210000,name:'X'}}]),SWT.check([{{id:'{kg}',unit:'kg',qty:250,amt:210000,name:'X'}}]),SWT.check([{{id:'{kg}',unit:'kg',qty:2,amt:1680}}])]")
        assert r==[False,True,True], r
        # 📦 12-12 मिठाई डिब्बों में: 250 ग्रा × 10 + 1 किलो × 3 + 500 ग्रा × 6 + खुला 120 ग्रा = 8.62 किलो
        await pg.evaluate("closeSheet();const i=document.createElement('input');i.id='mpkT';document.body.appendChild(i);document.body.insertAdjacentHTML('beforeend',SMP.btn(item('%s'),'#mpkT'))"%kg)
        assert await pg.locator("[data-mpkb]").count()==1, "डिब्बे गिनें बटन"
        await pg.evaluate("document.querySelector('[data-mpkb]').click()");await pg.wait_for_timeout(150)
        await pg.fill('[data-mpkn="250"]',"10")
        for _ in range(3): await pg.click('[data-mpkd="1000|1"]')
        await pg.fill('[data-mpkn="500"]',"6");await pg.fill("[data-mpkl]","120");await pg.wait_for_timeout(60)
        await pg.screenshot(path=os.path.join(SHOTS,"wt-mpk.png"))
        await pg.click(".mpk-p .mpk-tip");assert await pg.locator(".mpk-sc").count()==1, "अंदर दबाने पर बंद नहीं होना चाहिए"
        await pg.click("[data-mpkok]");await pg.wait_for_timeout(100)
        v=await pg.input_value("#mpkT");print("डिब्बे →",v);assert abs(float(v)-8.62)<1e-6 and await pg.locator(".mpk-sc").count()==0, v
        await b.close()
    assert not errs, errs
    print("✅ पूरा टेस्ट पास — वज़न-पहरा")
asyncio.run(main())
