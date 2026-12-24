"""🔢 गिनती-पैड (08-12-2026 रात): SQP.\nउपयोग: python3 tests/qpad.py <www> <shots>"""
import asyncio, json, os, sys, threading, http.server, functools, re
from playwright.async_api import async_playwright
H=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(H,".."); WWW=os.path.abspath(sys.argv[1]); SHOTS=os.path.abspath(sys.argv[2]); os.makedirs(SHOTS,exist_ok=True); PORT=8831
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
        id=await pg.evaluate("(S.items.find(x=>x.active!==false&&isPc(x.unit)&&(+x.sale>0)&&document.querySelector(`#grid [data-item=\"${CSS.escape(x.id)}\"]`))||{}).id")
        assert id, "पीस वाला सामान"
        await pg.evaluate(f"S.cart=[];quickAdd(item('{id}'),4);refreshAfterCart()");await pg.wait_for_timeout(700)  # कार्ड का उछाल (.38 से.) पूरा हो तब नापो
        g=await pg.evaluate(f"""()=>{{const c=document.querySelector('#grid [data-item="{id}"] .cstep');const [m,n,p]=[c.children[0],c.children[1],c.children[2]].map(x=>x.getBoundingClientRect());
          return {{nw:n.width,g1:n.left-m.right,g2:p.left-n.right}}}}""")
        print("टाइल",g);r=await pg.evaluate(f"""()=>{{const c=document.querySelector('#grid [data-item="{id}"]'),s=c.querySelector('.cstep');return [c.getBoundingClientRect().right,s.children[2].getBoundingClientRect().right]}}""")
        assert g["nw"]>=28 and g["g1"]>=2 and g["g2"]>=2 and r[1]<=r[0], (g,r)
        # टाइल अंक → पैड → 1,5 ✓ = 15
        await pg.click(f'#grid [data-item="{id}"] [data-qo]');await pg.wait_for_timeout(250)
        assert await pg.locator(".qp-sh").count()==1,"पैड खुला"
        assert (await pg.inner_text("#qpNum"))=="4"
        await pg.click('[data-qpk="1"]');await pg.click('[data-qpk="5"]')
        assert (await pg.inner_text("#qpNum"))=="15","पहली दबाई पुराना मिटाए"
        await pg.screenshot(path=os.path.join(SHOTS,"qpad.png"))
        await pg.click('[data-qpok]');await pg.wait_for_timeout(250)
        q=await pg.evaluate(f"S.cart.find(l=>l.id==='{id}').qty");assert q==15,q
        # ट्रे अंक → पैड → ×12
        await pg.evaluate("document.getElementById('ctray').classList.remove('min');ctray(true)");await pg.wait_for_timeout(200)
        t=await pg.evaluate(f"""()=>{{const b=document.querySelector('#ctray [data-ctq="{id}"]');const q=b.parentElement;const r=x=>x.getBoundingClientRect();
          return {{w:r(b).width,g1:r(b).left-r(q.children[0]).right,g2:r(q.children[2]).left-r(b).right}}}}""")
        print("ट्रे",t);assert t["w"]>=40 and t["g1"]>=3 and t["g2"]>=3, t
        await pg.click(f'#ctray [data-ctq="{id}"]');await pg.wait_for_timeout(250)
        await pg.click('[data-qpset="12"]');await pg.click('[data-qpok]');await pg.wait_for_timeout(250)
        assert await pg.evaluate(f"S.cart.find(l=>l.id==='{id}').qty")==12,"×12"
        # ⌫ और 0 = हटे
        await pg.click(f'#ctray [data-ctq="{id}"]');await pg.wait_for_timeout(250)
        await pg.click('[data-qpb]');await pg.click('[data-qpok]');await pg.wait_for_timeout(250)
        assert await pg.evaluate(f"S.cart.filter(l=>l.id==='{id}').length")==0,"0 = हटे"
        # किलो वाला पहले जैसा ⚖️
        kg=await pg.evaluate("(S.items.find(x=>x.active!==false&&!isPc(x.unit)&&(+x.sale>0)&&document.querySelector(`#grid [data-item=\"${CSS.escape(x.id)}\"]`))||{}).id")
        if kg:
            await pg.evaluate(f"quickAdd(item('{kg}'),1);refreshAfterCart()");await pg.wait_for_timeout(250)
            if await pg.locator(f'#grid [data-item="{kg}"] [data-qo]').count():
                await pg.click(f'#grid [data-item="{kg}"] [data-qo]');await pg.wait_for_timeout(250)
                assert await pg.locator(".qp-sh").count()==0,"किलो पर पैड नहीं"
            await pg.evaluate("closeSheet()")
        await b.close()
    assert not errs, errs
    print("✅ पूरा टेस्ट पास — गिनती-पैड")
asyncio.run(main())
