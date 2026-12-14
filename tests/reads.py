"""🔥 पढ़ाई-मीटर (13-12-2026, se-reads.js = window.SRD): हर फ़ोन की Firebase पढ़ाई/लिखाई हिस्सा-वार गिनती, हाज़िरी (presence.rd) में सार,
मालिक को ☰ → 🔥 में सब फ़ोन मिलाकर + आधी सीमा पर पीली पट्टी (कभी रोक नहीं); हाज़िरी की लिखाई कुछ न बदले तो 2.5 मिनट में एक बार;
घंटी-सेवा का अंतराल बारी से (60/30 से.)। पुराना वाक्य: 🔥 कोटा-बचाव (07-12-2026): items/pstock/customers/ledger/parties की हर लिखाई में uts; मालिक का फोन अपने-आप चालू
(नए नियम + सब फोन नए + पुराने में uts); चालू होने पर ऐप फोन की याद से खुले और सिर्फ़ बदला पढ़े; मिटाया = निशान से हटे;
याद खाली = पूरा पढ़े; साथी की लिखाई में भी uts।  उपयोग: python3 tests/delta.py <www> <shots>"""
import asyncio, json, os, sys, threading, http.server, functools, re, time
from playwright.async_api import async_playwright
H=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(H,".."); WWW=os.path.abspath(sys.argv[1]); SHOTS=os.path.abspath(sys.argv[2]); os.makedirs(SHOTS,exist_ok=True); PORT=8797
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
        # 1️⃣ हिस्से के नाम
        nm=await pg.evaluate("['days/2026-12-13/bills','days/2026-12-13/bills/L13-7','presence/abc123xyz','settings/main','days/2026-12-13/meta/stock','pub/cx_2026-12-13','items/9876543210123','photos'].map(SRD.norm)")
        print("हिस्से:",nm)
        assert nm==['days/*/bills','days/*/bills/*','presence/*','settings/main','days/*/meta/stock','pub/cx_*','items/*','photos'], nm
        q=await pg.evaluate("SRD.qday()");assert len(q)==10 and q[4]=="-", q
        # 2️⃣ लिखाई/पढ़ाई गिनती (DocumentReference परत)
        await pg.evaluate("SRD.reset()")
        await pg.evaluate("(async()=>{await S.db.doc('settings/zz').set({a:1});await S.db.doc('settings/zz').get();const bt=S.db.batch();bt.set(S.db.doc('pstock/x1'),{qty:1},{merge:true});await bt.commit()})()")
        await pg.wait_for_timeout(200)
        c=await pg.evaluate("SRD.mine()");print("गिनती:",c["r"],c["w"],c["q"])
        assert c["w"]>=2 and c["r"]>=1 and c["q"].get("settings/zz",0)>=1 and c["q"].get("pstock/*",0)>=1, c
        # 3️⃣ हाज़िरी: rd सार जाता है; कुछ न बदला तो दोबारा नहीं लिखती; 2.5 मिनट बाद लिखती
        await pg.evaluate("beat._k='';beat._t=0")
        r1=await pg.evaluate("(async()=>{await beat();const v=Object.values(__MOCK__.presence||{})[0]||{};return {ts:v.ts,rd:v.rd}})()")
        assert r1["rd"] and r1["rd"]["w"]>=2, r1
        await pg.wait_for_timeout(30)
        r2=await pg.evaluate("(async()=>{await beat();return (Object.values(__MOCK__.presence||{})[0]||{}).ts})()")
        assert r2==r1["ts"], ("बिना बदलाव फिर लिखा",r1["ts"],r2)
        r3=await pg.evaluate("(async()=>{beat._t=Date.now()-200000;await beat();return (Object.values(__MOCK__.presence||{})[0]||{}).ts})()")
        assert r3>r1["ts"], ("2.5 मिनट बाद भी नहीं लिखा",r1["ts"],r3)
        # 4️⃣ सब फ़ोन मिलाकर + हिस्सा-वार
        await pg.evaluate("S.presence=[{name:'दिनेश जी न्यू',ts:Date.now(),rd:{d:SRD.qday(),r:12000,w:900,top:[['days/*/bills',7000],['photos',3000]],tw:[['presence/*',400]],ts:Date.now()}},{name:'पुराना',ts:Date.now()-3*864e5,rd:{d:'2020-01-01',r:99999,w:1,top:[],tw:[]}}]")
        t=await pg.evaluate("SRD.total()");print("कुल:",t["r"],t["n"]);assert t["r"]>=12000 and t["r"]<99999 and t["n"]==2, t
        await pg.evaluate("SDL.open()");await pg.wait_for_timeout(300)
        h=await pg.evaluate("document.querySelector('#sheet').innerText")
        assert "आज की पढ़ाई" in h and "दिन के बिल" in h and "दिनेश जी न्यू" in h and "50,000" in h, h[:600]
        await pg.screenshot(path=os.path.join(SHOTS,"reads-sheet.png"))
        await pg.evaluate("closeSheet()")
        # 4b पुराने ऐप वाला फ़ोन (आज चला, आज की गिनती नहीं) → नाम लाल + अंदाज़ा जुड़े
        sl=await pg.evaluate("(()=>{S.presence.push({name:'पुराना ऐप',ts:Date.now()});const L=SRD.silent().map(x=>x.name),se=SRD.total().se;S.presence.pop();return [L,se]})()")
        assert sl[0]==['पुराना ऐप'] and sl[1]>=3000, sl
        # 5️⃣ आधी सीमा → पीली पट्टी (एक बार), बिलिंग नहीं रुकती
        assert await pg.evaluate("SRD.check()")==0
        await pg.evaluate("S.presence[0].rd.r=30000")
        assert await pg.evaluate("SRD.check()")==50
        assert await pg.evaluate("document.querySelectorAll('#srdNag').length")==1
        await pg.evaluate("document.getElementById('srdNag').remove()");await pg.evaluate("SRD.check()")
        assert await pg.evaluate("document.querySelectorAll('#srdNag').length")==0
        assert await pg.evaluate("!document.querySelector('#sheet .scrim')")
        # 6️⃣ घंटी-सेवा का अंतराल (वेब पर भी हिसाब सही)
        ev=await pg.evaluate("[SRG.every(),(localStorage.setItem('srg_turn','2'),SRG.every()),(localStorage.setItem('srg_turn','1'),SRG.every())]")
        assert ev==[60,30,60], ev
        assert not errs, errs[:3]
        print("✅ पढ़ाई-मीटर टेस्ट पास")
        await b.close()
asyncio.run(main())
