"""⚖ पत्थर का नियम (विक्रम जी, 11-12-2026 शाम): "बिलिंग कभी न रुके" — साथी हर हाल में बिल बना सकता है।
साथी के असली फोन (मॉक Firebase, साथी लॉगिन) पर:
 1) सीमा से ज़्यादा छूट → बिल बने + सर्वर पर discOver + पीली पट्टी "रिपोर्ट"
 2) 3 गुना कम भाव → बिल बने + warn में "भाव"
 3) Firebase "permission-denied" दे → बिल फिर भी फोन की कतार (outbox) में, बिल-सूची में, saveErr; "अनुमति नहीं" का रोक-संदेश नहीं
 4) नेट बंद → बिल कतार में, नेट आते ही सर्वर पर
 5) MRP से ऊपर भाव → SPC.guard ok (सिर्फ़ चेतावनी)
 6) "पैसा निकाला" बिना नाम → सेव (inc)   7) ₹500+ ख़र्च बिना पर्ची-फ़ोटो → सेव (noPh)
 8) मालिक के ऑडिटर कार्ड में लाल कारण   0) लोकेशन/GPS बंद → पीली पट्टी, ताला नहीं (24-12)
उपयोग: python3 tests/kabhi.py <www> <shots>"""
import asyncio, json, os, sys, threading, http.server, functools, re
from playwright.async_api import async_playwright
H=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(H,".."); WWW=os.path.abspath(sys.argv[1]); SHOTS=os.path.abspath(sys.argv[2]); os.makedirs(SHOTS,exist_ok=True); PORT=8836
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
CODE="2000000100104"
async def bill(pg,rate_fn=None):
    """एक बिल बनाओ (साथी के फोन पर) — rate_fn = JS जो S.cart[0] का भाव बदले; बिल नंबर लौटाए"""
    await pg.evaluate("closeSheet();S.cart=[];S.tab='bill';showTab()");await pg.wait_for_timeout(150)
    await pg.evaluate(f"handleScan('{CODE}')");await pg.wait_for_timeout(250)
    if rate_fn: await pg.evaluate(rate_fn)
    n0=await pg.evaluate("(S.dayBills||[]).length");old=await pg.evaluate("(S.dayBills||[]).map(b=>b.no)")
    await pg.evaluate("openCheckout()");await pg.wait_for_timeout(900)
    if await pg.query_selector("[data-sblater]"): await pg.click("[data-sblater]")
    else:
        b=await pg.query_selector("[data-save],[data-cosave],#coSave")
        if b: await b.click()
    await pg.wait_for_function("!S.saving&&S.cart.length===0",timeout=8000)
    await pg.wait_for_timeout(300)
    n1=await pg.evaluate("(S.dayBills||[]).length")
    assert n1==n0+1, ("बिल नहीं बना", n0, n1, await pg.text_content("#toast"))
    nos=[x for x in await pg.evaluate("(S.dayBills||[]).map(b=>b.no)") if x not in old]
    assert len(nos)==1, ("नया बिल नंबर", nos)
    return nos[0]
async def main():
    users={"sabziexpress3600@gmail.com":{"uid":"own","pw":"secret123"}}
    async with async_playwright() as p:
        b=await p.chromium.launch()
        pg=await page(b,{},users);await owner(pg)
        await pg.evaluate("S.tab='set';showTab()");await pg.wait_for_timeout(300);await pg.click("[data-migrate]");await pg.wait_for_timeout(2500)
        await pg.evaluate("S.tab='set';showTab()");await pg.wait_for_timeout(300)
        await pg.fill("#stName","दिनेश जी");await pg.fill("#stPhone","8209593527");await pg.fill("#stPin","482916");await pg.click("[data-staffadd]");await pg.wait_for_timeout(800)
        mock=await pg.evaluate("window.__MOCK__");users=await pg.evaluate("window.__USERS__");await pg.context.close()
        pg=await page(b,mock,users);await staff(pg)
        assert await pg.evaluate("!S.isOwner"), "साथी लॉगिन नहीं हुआ"
        D=await pg.evaluate("today()")
        srv=lambda no: pg.evaluate(f"(window.__MOCK__['days/{D}/bills']||{{}})['{no}']||null")

        # 0) 24-12: फ़ोन की लोकेशन/GPS बंद (या अनुमति नहीं) → पूरी स्क्रीन का ताला नहीं, सिर्फ़ पीली पट्टी; बिल बनता है
        for st in ("perm=true;SR.st.gps=false","perm=false;SR.st.gps=true"):
            await pg.evaluate(f"SR.st.native=true;SR.st.unsupported=false;SR.st.running=false;SR.st.{st};SR.banner()")
            g=await pg.evaluate("({bar:!document.getElementById('locbar').hidden,t:document.getElementById('locbar').textContent,lock:[...document.querySelectorAll('body>*')].some(e=>{const c=getComputedStyle(e);return c.position==='fixed'&&c.display!=='none'&&e.offsetHeight>innerHeight*.9&&e.offsetWidth>innerWidth*.9&&c.pointerEvents!=='none'})})")
            assert g["bar"] and "📍" in g["t"] and not g["lock"], g
            await bill(pg)
        await pg.evaluate("SR.st.perm=true;SR.st.gps=true;SR.st.running=true;SR.banner()");assert await pg.evaluate("document.getElementById('locbar').hidden"), "GPS चालू होते ही पट्टी नहीं हटी"
        await pg.evaluate("SR.st.native=false;SR.st.gps=null;SR.st.perm=null")

        # 0ख) बिल सेव होने के बाद किसी और हिस्से में गलती → अगला बिल फिर भी; पिछली सेव अटकी रह गई हो तो ताला खुद खुले
        await pg.evaluate("window._rp=rasoiPush;rasoiPush=()=>{throw new Error('जाँच: रसोई टूटी')};0");await bill(pg);assert not await pg.evaluate("S.saving"), "सेव के बाद S.saving अटका"
        await bill(pg);await pg.evaluate("rasoiPush=window._rp;0")
        r=await pg.evaluate("(()=>{S.saving=true;const a=S.saving,d=Date.now;Date.now=()=>d()+21000;const b=S.saving;Date.now=d;return [a,b,S.saving]})()");assert r==[True,False,False], ("अटका ताला खुद नहीं खुला", r)
        await bill(pg)

        # 0ग) 12 घंटे वाला PIN ग्राहक के बिल के बीच में नहीं, बिल पूरा होते ही
        await pg.evaluate(f"closeSheet();S.cart=[];S.tab='bill';showTab();handleScan('{CODE}')");await pg.wait_for_timeout(300)
        r=await pg.evaluate("(()=>{const o=localStorage.getItem('bh_pin_ts'),h=localStorage.getItem('se_pinh');if(!h)localStorage.setItem('se_pinh','x');if(!localStorage.getItem('se_pinph'))localStorage.setItem('se_pinph','8209593527');localStorage.setItem('bh_pin_ts',String(Date.now()-13*36e5));const n=()=>document.querySelectorAll('.pinlock').length;const c=S.cart.length;pinGate();const a=n();S.cart=[];pinGate();const b=n();document.querySelectorAll('.pinlock').forEach(x=>x.remove());localStorage.setItem('bh_pin_ts',String(Date.now()));if(!h)localStorage.removeItem('se_pinh');clearTimeout(pinGate.t);return [c>0,a,b]})()")
        assert r==[True,0,1], ("PIN का समय", r)

        # 1) सीमा से ज़्यादा छूट (भाव आधा) → बिल बने, सर्वर पर discOver, पीली पट्टी
        no=await bill(pg,"(()=>{const l=S.cart[0];l.qty=4;l.board=l.board||l.rate;l.rate=Math.round(l.board*0.6*100)/100;l.amt=Math.round(l.qty*l.rate*100)/100;l.changed=true})()")
        await pg.wait_for_function(f"!!(window.__MOCK__['days/{D}/bills']||{{}})['{no}']",timeout=8000)
        sb=await srv(no); w=await pg.evaluate("(document.getElementById('sbWarn')||{}).textContent||''")
        assert sb.get("discOver") and "रिपोर्ट" in w, (sb.get("discOver"), w)
        print("1 छूट-सीमा पार: बिल", no, "सर्वर पर ✓", sb["discOver"])

        # 2) 3 गुना कम भाव → बिल बने, warn में "भाव"
        no=await bill(pg,"(()=>{const l=S.cart[0];l.board=l.board||l.rate;l.rate=Math.round(l.board/4*100)/100;l.amt=l.rate*l.qty;l.changed=true})()")
        await pg.wait_for_function(f"!!(window.__MOCK__['days/{D}/bills']||{{}})['{no}']",timeout=8000)
        sb=await srv(no); assert any(x.startswith("भाव") for x in sb.get("warn",[])), sb.get("warn")
        print("2 भाव 4 गुना कम: बिल", no, "✓")

        # 3) Firebase permission-denied → बिल कतार में, बिल-सूची में, saveErr; रोक-संदेश नहीं
        await pg.evaluate("window._rt=S.db.runTransaction.bind(S.db);S.db.runTransaction=async()=>{throw {code:'permission-denied',message:'Missing or insufficient permissions.'}};0")
        no=await bill(pg)
        r=await pg.evaluate(f"(()=>{{const b=S.dayBills.find(x=>x.no==='{no}')||{{}};return {{ob:outbox().map(x=>x.bill.no),err:b.saveErr||'',t:document.getElementById('toast').textContent}}}})()")
        assert no in r["ob"] and r["err"]=="permission-denied" and "अनुमति नहीं" not in r["t"], r
        print("3 permission-denied: बिल", no, "कतार में ✓")
        # 22-12: उधार मोड + खाता नहीं → बिल-शीट में खाता-खोज, रोक/अपने-आप नकद नहीं
        await pg.evaluate("S.db.runTransaction=window._rt;closeSheet();S.cart=[];S.tab='bill';showTab()");await pg.wait_for_timeout(150)
        await pg.evaluate(f"handleScan('{CODE}')");await pg.wait_for_timeout(250)
        n0=await pg.evaluate("(S.dayBills||[]).length")
        await pg.evaluate("S.mode='udhar';S.partyId='';openCheckout()");await pg.wait_for_timeout(500)
        u=await pg.evaluate("({q:!!document.getElementById('udQ'),n:(S.dayBills||[]).length,pick:S.chk&&S.chk.udPick})")
        assert u["q"] and u["pick"]=="udhar" and u["n"]==n0, ("उधार बिना खाता", u)
        await pg.evaluate("closeSheet();S.mode='walk';S.cart=[]")
        print("  ✓ उधार मोड बिना खाता: बिल-शीट में खाता खोजें (रुका नहीं)")
        await pg.evaluate("S.db.runTransaction=window._rt;0");await pg.evaluate("flushOutbox()")
        await pg.wait_for_function(f"!!(window.__MOCK__['days/{D}/bills']||{{}})['{no}']",timeout=10000)
        print("  अनुमति लौटते ही बिल सर्वर पर ✓")

        # 4) नेट बंद → बिल कतार में, नेट आते ही सर्वर पर
        await pg.context.set_offline(True)
        no=await bill(pg)
        assert no in await pg.evaluate("outbox().map(x=>x.bill.no)"), "नेट बंद पर बिल कतार में नहीं"
        await pg.context.set_offline(False);await pg.evaluate("flushOutbox()")
        await pg.wait_for_function(f"!!(window.__MOCK__['days/{D}/bills']||{{}})['{no}']",timeout=10000)
        print("4 नेट बंद: बिल", no, "कतार → सर्वर ✓")

        # 5) MRP से ऊपर भाव = सिर्फ़ चेतावनी
        g=await pg.evaluate("SPC.guard({id:'t',mrp:50,sale:45,cost:30},60)")
        assert g["ok"] is True and "MRP" in g["warn"], g
        g=await pg.evaluate("SPC.guard({id:'t',mrp:50,sale:45,cost:30},20)")
        assert g["ok"] is True and "खरीद" in g["warn"], g
        print("5 भाव-पहरा: रोक नहीं ✓")

        # 6) पैसा निकाला — किसे दिया खाली → फिर भी सेव (inc)
        await pg.evaluate("closeSheet();SG.sheet('out')");await pg.wait_for_timeout(200)
        await pg.fill("#sgAmt","200");await pg.click("[data-sgsave]");await pg.wait_for_timeout(500)
        gl=await pg.evaluate(f"Object.values(window.__MOCK__['days/{D}/galla']||{{}}).filter(x=>x.kind==='out')")
        assert gl and "किसे दिया" in (gl[-1].get("inc") or []), gl
        print("6 पैसा निकाला बिना नाम: सेव ✓", gl[-1]["inc"])

        # 7) ₹800 ख़र्च बिना पर्ची-फ़ोटो → सेव (noPh)
        await pg.evaluate("closeSheet();S.tab='day';showTab()");await pg.wait_for_timeout(400)
        await pg.evaluate("SKP._test=''")
        await pg.fill("#kName","TEST BHADA");await pg.fill("#kAmt","800");await pg.click("[data-addkh]");await pg.wait_for_timeout(600)
        kh=await pg.evaluate(f"Object.values(window.__MOCK__['days/{D}/kharch']||{{}})")
        assert any(k.get("noPh") and k.get("amt")==800 for k in kh), kh
        await pg.evaluate("SKP._test=null")
        print("7 ₹800 ख़र्च बिना पर्ची: सेव ✓")
        await pg.screenshot(path=os.path.join(SHOTS,"kabhi-staff.png"))

        # 8) मालिक के ऑडिटर कार्ड में लाल कारण   0) लोकेशन/GPS बंद → पीली पट्टी, ताला नहीं (24-12)
        why=await pg.evaluate("(()=>{S.isOwner=true;const R=SAU.rows(today());S.isOwner=false;return R.map(o=>[o.lim,(o.why||[]).join(' | ')])})()")
        allw=" ".join(x[1] for x in why)
        assert any(x[0]>=1 for x in why) and "छूट" in allw, why
        print("8 ऑडिटर कार्ड:", why)
        assert not errs, errs
        print("✅ पूरा टेस्ट पास — साथी हर हाल में बिल बना सकता है")
        await b.close()
asyncio.run(main())
