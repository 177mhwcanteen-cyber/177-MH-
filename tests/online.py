"""177 MH कैंटीन — 🛵 घर बैठे ऑर्डर की जाँच:
दुकान: तम्बाकू/छिपाए सामान सार्वजनिक सूची में कभी नहीं · स्टॉक है/नहीं · ऑर्डर शीट के कदम · सेटिंग।
ग्राहक-पेज (/order/): भाव आएँ · खोज/श्रेणी · ADD/[−+] · कार्ट · पता/लोकेशन · ऑर्डर भेजें (Firestore नियम के अंदर) · ट्रैकिंग।
उपयोग: python3 tests/online.py <www फ़ोल्डर> <स्क्रीनशॉट फ़ोल्डर>"""
import asyncio, json, os, sys, threading, http.server, functools
from playwright.async_api import async_playwright

WWW, SHOTS = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2])
if os.environ.get("GITHUB_ACTIONS") and os.path.isdir("out"): SHOTS = os.path.abspath(os.path.join("out", "online"))  # GitHub पर स्क्रीनशॉट नतीजे में
os.makedirs(SHOTS, exist_ok=True)
os.makedirs(SHOTS, exist_ok=True)
H = os.path.dirname(os.path.abspath(__file__))
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 8770), functools.partial(http.server.SimpleHTTPRequestHandler, directory=WWW))
srv.RequestHandlerClass.log_message = lambda *a: None
threading.Thread(target=srv.serve_forever, daemon=True).start()
MOCK = open(os.path.join(H, "mock-firebase.js"), encoding="utf8").read() + "\n" + open(os.path.join(H, "..", "node_modules/jsbarcode/dist/JsBarcode.all.min.js"), encoding="utf8").read()
errs = []


def fsv(v):  # Python → Firestore REST value
    if isinstance(v, bool): return {"booleanValue": v}
    if isinstance(v, int): return {"integerValue": str(v)}
    if isinstance(v, float): return {"doubleValue": v}
    if isinstance(v, str): return {"stringValue": v}
    if isinstance(v, list): return {"arrayValue": {"values": [fsv(x) for x in v]}}
    if isinstance(v, dict): return {"mapValue": {"fields": {k: fsv(x) for k, x in v.items()}}}
    return {"nullValue": None}


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={"width": 390, "height": 844}, service_workers="block", geolocation={"latitude": 25.7461, "longitude": 71.3926}, permissions=["geolocation"])
        pg = await ctx.new_page()
        pg.on("pageerror", lambda e: errs.append("app: " + str(e)))
        pg.on("console", lambda m: m.type == "error" and "Failed to load resource" not in m.text and errs.append("app: " + m.text))
        await pg.add_init_script("window.__MOCK__={};window.__USERS__={};localStorage.clear();window.prompt=()=>'मनोहर';")
        await pg.route("**/lib/vendor.js", lambda r: r.fulfill(body=MOCK, content_type="application/javascript"))
        await pg.route("**/config.js", lambda r: r.fulfill(body="window.SE_CONFIG={};", content_type="application/javascript"))
        await pg.goto("http://127.0.0.1:8770/index.html"); await pg.wait_for_timeout(1500)
        await pg.evaluate("S.isOwner=true")

        # ---------- दुकान: सार्वजनिक सूची ----------
        r = await pg.evaluate("""()=>{const A=S.items.filter(i=>i.active!==false&&!i.virtual);
          A.slice(5,25).forEach((x,k)=>{x.sale=20+k;delete x.track});
          A[0].sale=50;A[0].mrp=60;A[0].unit='pc';A[0].name='Parle-G Biscuit 100g';A[0].cat='kirana';A[0].track=true;S.pstock[A[0].id]={qty:12};
          A[1].sale=40;A[1].track=true;S.pstock[A[1].id]={qty:0};A[1].cat='kirana';
          A[2].sale=30;A[2].noOnline=true;
          A[3].sale=24;A[3].sub='tob';A[3].name='Gold Flake Kings';
          A[4].sale=10;A[4].name='Classic Cigarette';A[4].secret='S-07';
          const X=A[A.length-1];X.sale=15;X.name='XYZ: Gutka mix';delete X.track;X.active=true;
          const L=SON.list();return {xyz:X.id,ids:L.map(i=>i.id),a0:L.find(i=>i.id===A[0].id),a1:L.find(i=>i.id===A[1].id),hide:A[2].id,t1:A[3].id,t2:A[4].id,n:L.length}}""")
        assert r["t1"] not in r["ids"] and r["t2"] not in r["ids"], "🔒 तम्बाकू सार्वजनिक सूची में नहीं"
        assert r["hide"] not in r["ids"], "🌐 छिपाया सामान नहीं"
        assert r["xyz"] not in r["ids"], "🅧 XYZ वाला सामान ग्राहक-पेज पर नहीं (12-12 शाम)"
        assert r["a0"]["k"] == 1 and r["a1"]["k"] == 0 and r["a0"]["m"] == 60 and r["a0"]["n"] == "PARLE-G BISCUIT 100G", r["a0"]
        rates = await pg.evaluate("({items:SON.list(),cfg:{...SON.cfg(),phone:'9829000000',freeAbove:200,fee:20,min:0},ts:Date.now(),phone:'9829000000'})")
        print("public list ok", r["n"], "items, tobacco & hidden excluded")
        # 🗂️ भैरव की पहचान-सूची: बारकोड वाला सामान, बिक्री भाव साथ, तम्बाकू/cost कभी नहीं
        pk = await pg.evaluate("""()=>{const A=S.items.filter(i=>i.active!==false&&!i.virtual);A[0].barcode='8901063010024';A[3].barcode='8901725135812';A[4].barcode='8901725000011';A[0].cost=33;
          const L=SON.pehList();return {n:L.length,a0:L.find(i=>i.id===A[0].id),tob:L.some(i=>i.id===A[3].id||i.id===A[4].id),cost:L.some(i=>'cost' in i||'cs' in i),nob:L.every(i=>/\\d{6}/.test(i.b))}}""")
        assert pk["a0"] and pk["a0"]["s"] == 50 and pk["a0"]["m"] == 60 and pk["a0"]["b"] == "8901063010024", pk
        assert not pk["tob"] and not pk["cost"] and pk["nob"], pk
        await pg.evaluate("SON.publishPehchan(true)"); await pg.wait_for_timeout(400)
        print("pehchan list ok", pk["n"])

        # ---------- दुकान: ऑर्डर शीट ----------
        await pg.evaluate("""()=>{SX.orders=[{id:'o1',name:'रमेश जी',phone:'9876543210',addr:'12/B JCO लाइन',note:'🛵|📱|⏰ अभी|📍25.74610,71.39260|₹170¦गेट पर फोन करें',status:'new',ts:Date.now()-5*60000,items:[{id:'x',n:'parle-g',q:2,u:'pc',s:50}]},
          {id:'o2',name:'सीमा जी',phone:'9876500000',addr:'दुकान से लेंगे',note:'🏪|💵|⏰ शाम 6-8|₹90¦',status:'pack',ts:Date.now()-20*60000,items:[{id:'y',n:'Besan Laddu',q:0.5,u:'kg',s:400}]}];SON.sheet()}""")
        txt = await pg.text_content("#sheet")
        assert "PARLE-G" in txt and "नक्शा" in txt and "गेट पर फोन करें" in txt and "📱 UPI" in txt and "✓ 15 मि" in txt and "ग्राहक ले गया" in txt, txt[:400]
        p0 = await pg.evaluate("SON.parse({note:'🛵|📱|⏰ अभी|📍25.7,71.3|₹170¦हाय'})")
        assert p0 == {"note": "हाय", "mode": "d", "pay": "UPI", "when": "अभी", "ll": "25.7,71.3", "total": 170}, p0
        h = await pg.evaluate("""(()=>{SON.accts=[{id:'a1',name:'Ramesh',phone:'9000012345',note:'👤|old:9876543210|ua:x',ts:Date.now()},{id:'a2',name:'Seema',phone:'9876500000',note:'👤|ua:x',ts:Date.now()-3600e3}];return SON.acctHTML()})()""")
        assert "नंबर बदला" in h and "9876543210" in h and "नया खाता" in h, h[:300]
        assert (await pg.evaluate("SON.parse({note:'🛵|💵|☎️9829011111|₹90¦'})"))["alt"] == "9829011111"
        await pg.screenshot(path=f"{SHOTS}/o1-shop-orders.png")
        # 📒 12-12 शाम: मालिक का ऑनलाइन-ऑर्डर हिसाब — किसके पास गया, किसने कितनी देर में उठाया
        D = await pg.evaluate("""(()=>{const n=Date.now();return SON.repData([
          {id:'r1',name:'A',note:'🛵|💵|₹200¦',src:'web2:mh',status:'done',ts:n-60*60000,accTs:n-58*60000,doneTs:n-30*60000,byName:'दिनेश जी न्यू',items:[]},
          {id:'r2',name:'B',note:'🛵|📱|🔁RSabc|₹300¦',src:'web2:rasoi',status:'rs',rsSt:'acc',rsBy:'स्वरूप जी',ts:n-40*60000,dts:n-39*60000,items:[]},
          {id:'r3',name:'C',note:'🛵|💵|₹90¦',src:'web2:sabji',status:'new',ts:n-9*60000,items:[]},
          {id:'r4',name:'D',note:'',src:'signup',status:'acct',ts:n}],n)})()""")
        assert D["n"] == 3 and D["amt"] == 590 and D["late"] == 1 and D["open"] == 1 and D["avg"] == 1.5, D
        r2 = [r for r in D["rows"] if r["id"] == "r2"][0]
        assert "स्वरूप जी" in r2["who"] and "स्वरूप जी" in r2["ring"] and r2["acc"] == 1, r2
        r1 = [r for r in D["rows"] if r["id"] == "r1"][0]
        assert r1["who"] == "दिनेश जी न्यू" and r1["acc"] == 2 and "स्वरूप" not in r1["ring"], r1
        # 🔥 15-12: "👤 ऑनलाइन खाते" — लगातार सुनने की जगह मालिक का फ़ोन 6 घंटे में एक बार (फ़ोन में रखे); पुराना तरीका settings.sonAcctOld से
        A1 = await pg.evaluate("""async()=>{const db0=S.db,dm=S.demo;let gets=0;S.demo=false;
          S.db={collection:()=>({where:()=>({get:async()=>{gets++;return {docs:[{id:'Su1',data:()=>({name:'X',phone:'9000000001',src:'signup',status:'acct',ts:Date.now()})}]}}})})};
          try{SON.accts=[];SON._acctAt=0;localStorage.removeItem('son_acct');await SON.acctLoad(true);const n1=SON.accts.length,g1=gets;await SON.acctLoad();
            const o=(S.settings||{}).sonAcctOld;S.settings=S.settings||{};S.settings.sonAcctOld=true;const off=SON.acctNew();S.settings.sonAcctOld=o;
            return {n1,g1,g2:gets,cached:!!localStorage.getItem('son_acct'),off}}finally{S.db=db0;S.demo=dm;clearInterval(SON._acctT);SON._acctT=0}}""")
        assert A1["n1"] == 1 and A1["g1"] == 1 and A1["g2"] == 1 and A1["cached"] and A1["off"] is False, A1
        await pg.evaluate("closeSheet()"); await pg.evaluate("SON.report(7)"); await pg.wait_for_timeout(300)
        rt = await pg.text_content("#sheet")
        assert "ऑनलाइन ऑर्डर का हिसाब" in rt and "घंटी" in rt and "रमेश जी" in rt, rt[:300]
        await pg.screenshot(path=f"{SHOTS}/o1b-order-report.png")
        await pg.evaluate("closeSheet()")
        await pg.evaluate("S.tab='set';showTab()"); await pg.wait_for_timeout(200)
        await pg.click("#p-set [data-sopen]"); await pg.wait_for_timeout(100)
        assert await pg.locator("#sonSet").count() == 1 and await pg.locator("#p-set [data-noonline]").count() > 0
        el = await pg.query_selector("#sonSet"); await el.screenshot(path=f"{SHOTS}/o2-settings.png")
        # 📲 घर-घर का QR कार्ड: स्कैन करने पर ऑर्डर पेज
        await pg.click("#sonSet [data-sonqr]"); await pg.wait_for_selector("#sheet img[alt='QR कार्ड']", timeout=8000); await pg.wait_for_timeout(600)
        await pg.screenshot(path=f"{SHOTS}/o2b-qr-sheet.png")
        b64 = await pg.evaluate("SON._qr.toDataURL('image/png').split(',')[1]")
        import base64, numpy as np, cv2
        img = cv2.imdecode(np.frombuffer(base64.b64decode(b64), np.uint8), cv2.IMREAD_COLOR)
        cv2.imwrite(f"{SHOTS}/o2c-qr-card.png", img)
        val, _, _ = cv2.QRCodeDetector().detectAndDecode(img)
        link = await pg.evaluate("SON.link()")
        assert val == link, (val, link)
        await pg.evaluate("closeSheet()")
        print("shop orders + settings + QR ok")

        # ---------- ग्राहक-पेज ----------
        posted = {}
        signups = []
        track = {"st": "new"}

        async def fs(route):
            u, m = route.request.url, route.request.method
            if "/documents/pub/rates" in u:
                return await route.fulfill(json={"fields": {k: fsv(v) for k, v in rates.items()}})
            if m == "POST" and "/documents/orders" in u:
                body = json.loads(route.request.post_data)
                if body["fields"]["src"]["stringValue"] == "signup":
                    signups.append(body["fields"]); return await route.fulfill(json={"name": "projects/x/databases/(default)/documents/orders/Sg" + str(len(signups)), "fields": body["fields"]})
                posted.update(body)
                return await route.fulfill(json={"name": "projects/x/databases/(default)/documents/orders/AbCdEf123456", "fields": posted["fields"]})
            if "/documents/pub/ot_AbCdEf123456" in u:
                if track["st"] == "new": return await route.fulfill(status=404, json={})
                return await route.fulfill(json={"fields": {"st": fsv(track["st"]), "eta": fsv(1893456000000), "by": fsv("Manohar"), **({"pts": fsv(25), "ptsPer": fsv(100)} if track["st"] == "done" else {})}})
            return await route.fulfill(status=404, json={})
        c = await ctx.new_page()
        c.on("pageerror", lambda e: errs.append("page: " + str(e)))
        c.on("console", lambda m: m.type == "error" and "Failed to load resource" not in m.text and errs.append("page: " + m.text))
        await c.route("https://firestore.googleapis.com/**", fs)
        await c.add_init_script("if(!localStorage.getItem('mh_seg'))localStorage.setItem('mh_seg','\"mh\"')")  # 🛍️ यह टेस्ट सिर्फ़ 177 MH दुकान का (तीन दुकानें: tests/stores.py)
        await c.route("**/config.js", lambda r: r.fulfill(body="window.SE_CONFIG={firebase:{projectId:'mh177-canteen',apiKey:'k'},updateUrl:'https://177mhwcanteen-cyber.github.io/177-MH-/'};", content_type="application/javascript"))
        await c.goto("http://127.0.0.1:8770/order/"); await c.wait_for_selector(".t")
        # 🚪 15-12 (विक्रम जी): पहले देखो, बाद में नाम — Welcome शीट पेज नहीं रोकती, नाम-मोबाइल सिर्फ़ "Place order" पर; नकली "New account" ऑर्डर नहीं
        assert not await c.evaluate("document.body.classList.contains('locked')") and await c.locator("#wgo").count() == 0, "पहले देखो"
        await c.screenshot(path=f"{SHOTS}/o0-pehle-dekho.png")
        tiles = await c.locator(".t").count(); assert tiles > 3, tiles
        assert "GOLD FLAKE" not in (await c.text_content("#m")).upper() and "CLASSIC" not in (await c.text_content("#m")).upper()
        assert await c.locator(".t.out").count() == 0, "सिर्फ़ स्टॉक वाले चालू — ख़त्म वाला न दिखे"
        assert "Free delivery" in await c.text_content("#eta") and await c.locator("#trust").count() == 0, "12-12 शाम: प्रचार-पट्टी नहीं, वादा ⚡ समय के नीचे"
        assert await c.locator("#mnu").count() == 0 and await c.locator(".waf").count() == 0, "तैरते बटन ADD को न ढकें"
        await c.screenshot(path=f"{SHOTS}/o3-page.png")
        # खोज + ADD + स्टेपर
        await c.fill("#q", "parle"); await c.wait_for_timeout(350)
        assert await c.locator(".t").count() == 1
        await c.click(".t .add"); await c.click(".t [data-p]")
        assert "2" in await c.text_content(".t .stp span")
        assert not await c.locator("#cbar").is_hidden() and "₹100" in await c.text_content("#cbN")
        await c.fill("#q", ""); await c.wait_for_timeout(100)
        await c.screenshot(path=f"{SHOTS}/o4-added.png")
        # कार्ट
        await c.click("#cbar"); await c.wait_for_selector("#place")
        assert "FREE" in await c.text_content(".sheet") and "Delivery fee" in await c.text_content(".sheet") and "Minimum order" not in await c.text_content(".sheet"), "12-12 शाम: हमेशा फ़्री डिलीवरी, कोई न्यूनतम नहीं (cfg में fee 20 हो तब भी)"
        assert "Pay after delivery" in await c.text_content(".sheet"), "खाकर भुगतान का विकल्प"
        await c.screenshot(path=f"{SHOTS}/o5-cart.png", full_page=False)
        assert await c.locator("#cnm").count() == 1 and await c.locator("#cph").count() == 1, "नाम-मोबाइल कार्ट में"
        await c.click("#place"); await c.wait_for_timeout(150)
        assert not posted, "बिना नाम ऑर्डर नहीं"
        await c.fill("#cnm", "Ramesh"); await c.fill("#cph", "12345"); await c.click("#place"); await c.wait_for_timeout(150)
        assert not posted and not signups, "गलत नंबर पर ऑर्डर नहीं"
        await c.fill("#cph", "98765 43210"); await c.click("#place"); await c.wait_for_timeout(150)
        assert not posted, "बिना पता/लोकेशन ऑर्डर नहीं जाना चाहिए"
        assert await c.evaluate("JSON.parse(localStorage.getItem('mh_acc')).ph") == "9876543210"
        await c.fill("#qt", "12/B"); await c.fill("#un", "177 MH"); await c.fill("#ad", "JCO Lines"); await c.fill("#alt", "9829011111")
        await c.click('[data-pay="u"]')
        await c.click("#place"); await c.wait_for_selector(".trk")
        f = posted["fields"]
        assert f["addr"]["stringValue"] == "Qtr 12/B · Unit 177 MH · JCO Lines", f["addr"]
        assert "☎️9829011111" in f["note"]["stringValue"] and f["phone"]["stringValue"] == "9876543210"
        assert set(f) <= {"name", "phone", "addr", "note", "items", "ts", "status", "src"}, set(f)
        assert f["status"]["stringValue"] == "new" and f["phone"]["stringValue"] == "9876543210"
        assert len(f["note"]["stringValue"]) <= 200 and len(f["addr"]["stringValue"]) <= 80 and 0 < len(f["items"]["arrayValue"]["values"]) <= 40
        assert "📍" not in f["note"]["stringValue"] and "📱" in f["note"]["stringValue"], f["note"]
        await c.screenshot(path=f"{SHOTS}/o6-track.png")
        # दुकान ने स्वीकार किया → ट्रैकिंग में दिखे
        track["st"] = "acc"
        await c.click(".sheet .x"); await c.click("#myo"); await c.click("#ov [data-trk]"); await c.wait_for_timeout(400)
        assert "Manohar" in await c.text_content(".trk") and await c.locator(".st.done").count() >= 1
        await c.screenshot(path=f"{SHOTS}/o7-track-acc.png")
        # फिर से मँगाएँ
        await c.click(".sheet .x"); await c.click("#myo"); await c.click("[data-again]"); await c.wait_for_timeout(150)
        assert not await c.locator("#cbar").is_hidden()
        # ✏️ नंबर बदला → दुकान को दोनों नंबर
        await c.click("#me"); await c.click("#ov [data-chacc2]"); await c.fill("#wph", "9000012345"); await c.click("#wgo"); await c.wait_for_timeout(300)
        assert not signups and await c.evaluate("JSON.parse(localStorage.getItem('mh_acc')).ph") == "9000012345", "नंबर बदला — नकली ऑर्डर नहीं"
        # 🟢 चालू ऑर्डर: पॉप-अप नहीं, ऊपर पट्टी · 👤 ऊपर खाते का बटन
        await c.reload(); await c.wait_for_timeout(1800)
        assert not await c.locator("#ov .sheet").count(), "पुराना ऑर्डर अपने-आप न खुले"
        assert "Track" in await c.text_content("#livebar") and "Ramesh" in await c.text_content("#me")
        await c.screenshot(path=f"{SHOTS}/o8-live.png")
        # ✅ पहुँच गया → पट्टी गायब, पॉइंट ऊपर, My orders में Delivered
        track["st"] = "done"; await c.reload(); await c.wait_for_timeout(1800)
        assert not await c.locator("#ov .sheet").count() and not (await c.text_content("#livebar")).strip()
        assert "25 pts" in await c.text_content("#me"), await c.text_content("#me")
        await c.click("#me"); await c.wait_for_selector(".ptsb")
        assert "25" in await c.text_content(".ptsb") and "Delivered" in await c.text_content(".sheet")
        await c.screenshot(path=f"{SHOTS}/o9-myorders-pts.png"); await c.click(".sheet .x")
        assert not await c.evaluate("document.body.classList.contains('locked')")
        # 👴 पुराना ग्राहक (खाते से पहले ऑर्डर किया): दोबारा नाम-नंबर न पूछे
        await c.evaluate("localStorage.removeItem('mh_acc');localStorage.setItem('mh_me',JSON.stringify({nm:'Old Singh',ph:'9414000000'}))")
        await c.reload(); await c.wait_for_timeout(1500)
        assert not await c.evaluate("document.body.classList.contains('locked')") and not await c.locator("#wgo").count()
        assert "Old" in await c.text_content("#me")
        # नया ग्राहक: Welcome अपने-आप नहीं; ऊपर "Sign in" से खुले, ✕ से बंद; शीर्षक इसी दुकान का
        await c.evaluate("localStorage.clear()"); await c.reload(); await c.wait_for_selector(".t")
        assert await c.locator("#wgo").count() == 0 and "Sign in" in await c.text_content("#me")
        await c.click("#me"); await c.wait_for_selector("#wgo"); h2 = await c.text_content("#ov h2")
        assert "Marwar Rasoi" not in h2, h2
        await c.click("#ov .x"); await c.wait_for_timeout(150); assert await c.locator("#wgo").count() == 0
        assert not signups, "कोई नकली साइन-अप ऑर्डर नहीं"
        print("account/live/points ok")
        # पुराना लिंक नए पेज पर
        o = await ctx.new_page(); await o.route("**/config.js", lambda r: r.fulfill(body="window.SE_CONFIG={};", content_type="application/javascript"))
        await o.goto("http://127.0.0.1:8770/o.html"); await o.wait_for_timeout(600)
        assert o.url.endswith("/order/"), o.url
        print("customer page ok")
        await b.close()
    assert not errs, errs
    print("✅ ऑनलाइन दुकान टेस्ट पास")

asyncio.run(main())
