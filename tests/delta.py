"""🔥 कोटा-बचाव (07-12-2026): items/pstock/customers/ledger/parties की हर लिखाई में uts; मालिक का फोन अपने-आप चालू
(नए नियम + सब फोन नए + पुराने में uts); चालू होने पर ऐप फोन की याद से खुले और सिर्फ़ बदला पढ़े; मिटाया = निशान से हटे;
याद खाली = पूरा पढ़े; साथी की लिखाई में भी uts।  उपयोग: python3 tests/delta.py <www> <shots>"""
import asyncio, json, os, sys, threading, http.server, functools, re, time
from playwright.async_api import async_playwright
H=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(H,".."); WWW=os.path.abspath(sys.argv[1]); SHOTS=os.path.abspath(sys.argv[2]); os.makedirs(SHOTS,exist_ok=True); PORT=8793
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(("127.0.0.1",PORT),functools.partial(Q,directory=WWW));threading.Thread(target=srv.serve_forever,daemon=True).start()
MOCK=open(H+"/mock-firebase.js",encoding="utf8").read()+"\ntry{firebase.firestore.FieldValue.delete=firebase.firestore.FieldValue.delete||(()=>null)}catch(e){}\n"+open(os.path.join(R,"node_modules/jsbarcode/dist/JsBarcode.all.min.js"),encoding="utf8").read()
CFG="""window.SE_CONFIG={org:"mh177",firebase:{apiKey:"TEST",projectId:"t"},ownerHash:"465bf0ff70fca5f4025f1dab7dd7a1ad8298b39f1635f64b0ad3cfa0bb78c334",ownerName:"विक्रम जी",updateUrl:"",photoUrl:""};"""
errs=[]
OWN="sabziexpress3600@gmail.com"
async def page(ctx,mock,users,extra=""):
    pg=await ctx.new_page();pg.on("pageerror",lambda e: errs.append(str(e)))
    await pg.add_init_script(f"window.__MOCK__={json.dumps(mock)};window.__USERS__={json.dumps(users)};window.__MOCK_READS=[];window.print=()=>{{}};window.confirm=()=>true;window.alert=()=>{{}};window.open=()=>({{}});{extra}")
    await pg.route("**/lib/vendor.js",lambda r: r.fulfill(body=MOCK,content_type="application/javascript"))
    await pg.route("**/config.js",lambda r: r.fulfill(body=CFG,content_type="application/javascript"))
    await pg.route("**/migrate.json",lambda r: r.fulfill(body=open(os.path.join(H,"fixture-migrate.json"),encoding="utf8").read(),content_type="application/json"))
    await pg.route(re.compile(r"^(?!http://127\.0\.0\.1).*"),lambda r: r.abort())
    await pg.goto(f"http://127.0.0.1:{PORT}/index.html");await pg.wait_for_selector("#lock:not([hidden])")
    return pg
async def owner(pg):
    await pg.click('[data-lg="to-owner"]');await pg.fill("#lgEmail",OWN);await pg.fill("#lgPass","secret123")
    await pg.click('[data-lg="owner-go"]');await pg.wait_for_selector("#lock",state="hidden");await pg.wait_for_timeout(1500)
    await pg.evaluate("document.querySelectorAll('.pinlock,#sgNag,.sgnag').forEach(x=>x.remove())")
async def main():
    users={OWN:{"uid":"own","pw":"secret123"}}
    async with async_playwright() as p:
        b=await p.chromium.launch()
        ctx=await b.new_context(viewport={"width":400,"height":860},service_workers="block")
        pg=await page(ctx,{},users);await owner(pg)
        await pg.evaluate("S.tab='set';showTab()");await pg.wait_for_timeout(300);await pg.click("[data-migrate]");await pg.wait_for_timeout(2500)
        await pg.evaluate("S.tab='set';showTab()");await pg.wait_for_timeout(300)
        await pg.fill("#stName","दिनेश जी");await pg.fill("#stPhone","8209593527");await pg.fill("#stPin","482916");await pg.click("[data-staffadd]");await pg.wait_for_timeout(800)
        n_items=await pg.evaluate("Object.keys(__MOCK__.items||{}).length");print("सामान:",n_items);assert n_items>20
        # 1️⃣ मालिक की लिखाई में uts (update, set, batch, transaction, add)
        iid=await pg.evaluate("S.items.find(i=>!i.virtual&&i.active!==false).id")
        await pg.evaluate(f"(async()=>{{await S.db.doc('items/{iid}').update({{sale:77}});const b=S.db.batch();b.set(S.db.doc('pstock/{iid}'),{{qty:SE.inc(5)}},{{merge:true}});await b.commit();await S.db.runTransaction(async t=>{{t.set(S.db.doc('customers/9999999999'),{{name:'राम'}},{{merge:true}})}});await S.db.collection('ledger').add({{party:'x',amt:10,ts:Date.now()}});await S.db.doc('days/2026-01-01/meta/x').set({{a:1}})}})()")
        u=await pg.evaluate(f"[__MOCK__.items['{iid}'].uts,__MOCK__.pstock['{iid}'].uts,__MOCK__.customers['9999999999'].uts,Object.values(__MOCK__.ledger).every(l=>l.uts>0),('uts' in (__MOCK__['days/2026-01-01/meta']||{{}}).x)]")
        print("uts:",u);assert all(isinstance(x,(int,float)) and x>0 for x in u[:3]) and u[3] is True and u[4] is False, u
        # 📸 13-12 महा-जाँच चरण 7: photos भी कोटा-बचाव में — हर फोटो-लिखाई में uts
        await pg.evaluate("S.db.doc('photos/p1').set({d:'data:image/jpeg;base64,AAAA',ts:1})");await pg.wait_for_timeout(200)
        pu=await pg.evaluate("[(__MOCK__.photos&&__MOCK__.photos.p1||{}).uts,SDL.COLS.includes('photos'),!!SE.photos.p1]");print("photos:",pu)
        assert isinstance(pu[0],(int,float)) and pu[0]>0 and pu[1] and pu[2], pu
        # 2️⃣ पुराना ऐप वाला फोन → चालू नहीं
        await pg.evaluate("S.presence=[{name:'पुराना फोन',ts:Date.now(),owner:false}];SDL.raw.items&&0")
        await pg.evaluate("SDL.tryOn()");st=await pg.evaluate("SDL.st");print("जाँच 1:",st);assert "अपडेट बाकी" in st and "पुराना फोन" in st
        assert not await pg.evaluate("!!(__MOCK__.settings.main.sdl)")
        # 3️⃣ सब नए → पुराने doc में uts भरे, settings.sdl.on
        await pg.evaluate("S.presence=[{name:'दिनेश जी',ts:Date.now(),owner:false,dv:1}]")
        await pg.evaluate("SDL.tryOn()");await pg.wait_for_timeout(500);st=await pg.evaluate("SDL.st");print("जाँच 2:",st)
        ok=await pg.evaluate("({on:!!(__MOCK__.settings.main.sdl&&__MOCK__.settings.main.sdl.on),miss:['items','pstock','customers','ledger','parties','photos'].map(c=>Object.values(__MOCK__[c]||{}).filter(d=>!(d.uts>0)).length),ls:localStorage.getItem('sdl_on')})")
        print(ok);assert ok["on"] and sum(ok["miss"])==0 and ok["ls"]=="1", ok
        # ⏪ समय बीता: सारे uts 2 घंटे पीछे (ताकि "बदला ही" में 0 आए)
        await pg.evaluate("for(const c of SDL.COLS)Object.values(__MOCK__[c]||{}).forEach((d,i)=>{d.uts=Date.now()-2*3600e3-i*20*60e3})")
        mock=await pg.evaluate("window.__MOCK__");users=await pg.evaluate("window.__USERS__");await pg.close()
        # 4️⃣ दोबारा खुला (वही फोन, वही याद) → याद से पूरा सामान, सर्वर से 0
        pg=await page(ctx,mock,users,"window.__B=JSON.parse(JSON.stringify(window.__MOCK__.items||{}));");await owner(pg)
        r=await pg.evaluate("({mode:SDL.mode,n:S.items.filter(i=>!i.virtual).length,reads:__MOCK_READS.filter(x=>x[0]==='items')})")
        print("दोबारा:",r["mode"].get("items"),r["n"],r["reads"][:3])
        ch=await pg.evaluate("(()=>{const o=[];for(const [id,d] of Object.entries(__MOCK__.items)){const a=window.__B[id]||{};const k=Object.keys(d).filter(k=>JSON.stringify(d[k])!==JSON.stringify(a[k]));if(k.length)o.push(id+':'+k.join(','))}return o.slice(0,8)})()")
        print("बदले:",ch)
        assert r["mode"]["items"]=="बदला ही" and r["n"]>=n_items-1, r
        assert all(x[2]<=1 for x in r["reads"] if x[1].startswith("uts")), r["reads"]  # सबसे नया 1 (15 मिनट की छूट) ही
        assert not any(x[1]=="" for x in r["reads"]), ("पूरा पढ़ा!",r["reads"])
        ph=await pg.evaluate("({m:SDL.mode.photos,full:__MOCK_READS.filter(x=>x[0]==='photos'&&x[1]==='').length,has:!!SE.photos.p1})");print("photos दोबारा:",ph)
        assert ph["m"]=="बदला ही" and ph["full"]==0 and ph["has"], ph
        # 5️⃣ बदलाव पहुँचे (भाव) + बिल (pstock) + मिटाया उधार हटे
        await pg.evaluate(f"S.db.doc('items/{iid}').update({{sale:91}})");await pg.wait_for_timeout(400)
        assert await pg.evaluate(f"item('{iid}').sale")==91
        code=await pg.evaluate("(S.items.find(i=>!i.virtual&&i.active!==false&&i.code&&+i.sale>0&&i.unit!=='kg'&&!i.packOf)||{}).code")
        lid=await pg.evaluate("Object.keys(__MOCK__.ledger)[0]");await pg.evaluate(f"S.db.doc('ledger/{lid}').delete()");await pg.wait_for_timeout(500)
        assert await pg.evaluate(f"!S.ledger.some(l=>l.id==='{lid}')"), "मिटाया उधार दिखा"
        assert await pg.evaluate(f"!!(__MOCK__.settings.sdlDel)")
        await pg.evaluate("SDL.open()");await pg.wait_for_timeout(300)
        t=await pg.evaluate("document.querySelector('#sheet').innerText");assert "Firebase पढ़ाई" in t and "बदला ही" in t, (t[:300],errs)
        await pg.screenshot(path=os.path.join(SHOTS,"delta-owner.png"))
        mock=await pg.evaluate("window.__MOCK__");await pg.close()
        # 6️⃣ याद खाली (नया फोन/कैश साफ़) → पूरा पढ़े
        pg=await page(ctx,mock,users,"window.__MOCK_NOCACHE__=true;");await owner(pg)
        m=await pg.evaluate("SDL.mode.items");print("याद खाली:",m);assert m.startswith("पूरा"), m
        assert await pg.evaluate("S.items.filter(i=>!i.virtual).length")>=n_items-1
        mock=await pg.evaluate("window.__MOCK__");await pg.close()
        # 7️⃣ साथी (चालू के बाद) की रैक-लिखाई में uts
        ctx2=await b.new_context(viewport={"width":400,"height":860},service_workers="block")
        pg=await page(ctx2,mock,users)
        for d in "8209593527": await pg.click(f'#lock [data-k="{d}"]')
        for d in "482916": await pg.click(f'#lock [data-k="{d}"]')
        await pg.wait_for_selector("#lock",state="hidden");await pg.wait_for_timeout(1200)
        await pg.evaluate(f"(async()=>{{const old=__MOCK__.items['{iid}'].uts;await S.db.doc('items/{iid}').update({{rack:'5-1'}});window.__o=old}})()");await pg.wait_for_timeout(200)
        x=await pg.evaluate(f"[__MOCK__.items['{iid}'].uts,window.__o,S.isOwner]");print("साथी:",x);assert x[0]>x[1] and x[2] is False, x
        pres=await pg.evaluate("(async()=>{try{await beat()}catch(e){}return Object.values(__MOCK__.presence||{})})()")
        assert not errs, errs[:3]
        print("✅ कोटा-बचाव टेस्ट पास")
        await b.close()
asyncio.run(main())
