"""🏠 ग्राहक-पेज का होम (24-12-2026, महा-सुधार): होम पर लिखो तो चारों दुकानों में एक साथ खोज; 🧺 श्रेणी-टाइल एक टैप में वहीं; ADD पर सिर्फ़ वही कार्ड बदले
(पट्टी वापस शुरू पर न जाए, फोटो न झपके); पट्टी के कार्ड एक ऊँचाई (बीच में ख़ाली जगह नहीं); टाइल पर आगे वाली फोटो (mukhya.json), मालिक का क्रम ऊपर;
🛒 गिनती माइनस में पर रोज़ बिकता सामान ग्राहक को दिखे (SON.inStock), 0 = ख़त्म।
उपयोग: python3 tests/dukan.py <www> <shots>"""
import asyncio, json, os, sys, threading, http.server, functools, base64
H = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(H)
from playwright.async_api import async_playwright
WWW, SHOTS = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2]); os.makedirs(SHOTS, exist_ok=True); PORT = 8799
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", PORT), functools.partial(Q, directory=WWW)); threading.Thread(target=srv.serve_forever, daemon=True).start()
PNG = base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==")
def it(i, n, c, sb, s, r, **k): return dict(id=i, n=n, hi=k.pop("hi", "नाम"), c=c, sb=sb, s=s, m=k.pop("m", 0), u=k.pop("u", "pc"), k=k.pop("k", 1), r=r, p="p/%s.jpg" % i, **k)
I = [it("m1", "AMUL GOLD MILK 500ML", "kirana", "dairy", 34, 1), it("m2", "AMUL DAHI 200G", "kirana", "dairy", 20, 2), it("a1", "TAPARIA ATTA 5KG", "kirana", "rashan", 220, 3, m=260), it("a2", "TOOR DAL 500G", "kirana", "rashan", 80, 9, m=100),
     it("b1", "PARLE G BISCUIT 100G", "kirana", "sweet", 10, 4), it("b2", "GOOD DAY BISCUIT 75G", "kirana", "sweet", 20, 5), it("n1", "BIKAJI BHUJIA NAMKEEN 200G", "kirana", "namkeen", 60, 6, m=70), it("n2", "ALOO BHUJIA NAMKEEN WALA LAMBA NAAM 400G", "kirana", "namkeen", 110, 7, m=130),
     it("c1", "SPRITE 250ML", "kirana", "drinks", 20, 8), it("c2", "COCA COLA 250ML", "kirana", "drinks", 20, 10), it("k1", "MARWARI KACHORI", "fast", "nashta", 25, 1), it("k2", "MILK SHAKE", "fast", "nashta", 60, 2)]
RATES = {"items": I, "cfg": {"on": True, "eta": 30}, "phone": "9509553600", "ts": 1}
SX = {"items": [{"id": "tamatar", "n": "टमाटर", "e": "Tomato", "u": "kg", "s": 30, "c": "sabzi"}, {"id": "bhindi", "n": "भिंडी", "e": "Lady Finger (Okra)", "u": "kg", "s": 60, "c": "sabzi"}], "ts": 1}
CFG = "window.SE_CONFIG={firebase:{projectId:'mh177-canteen',apiKey:'k'},apk:{repo:'x/y'},wa:'9509553600',stores:{sabji:{pid:'sabji-express-9a8f0',key:'s',base:'http://127.0.0.1:%d/'}}};" % PORT
errs = []
def fsv(v):
    if isinstance(v, bool): return {"booleanValue": v}
    if isinstance(v, int): return {"integerValue": str(v)}
    if isinstance(v, float): return {"doubleValue": v}
    if isinstance(v, str): return {"stringValue": v}
    if isinstance(v, list): return {"arrayValue": {"values": [fsv(x) for x in v]}}
    if isinstance(v, dict): return {"mapValue": {"fields": {k: fsv(x) for k, x in v.items()}}}
    return {"nullValue": None}
async def store(b):
    ctx = await b.new_context(viewport={"width": 400, "height": 860}, service_workers="block", is_mobile=True, has_touch=True)
    async def fs(route):
        u = route.request.url
        if "/projects/sabji-express-9a8f0/" in u and "/pub/rates" in u: return await route.fulfill(json={"fields": {k: fsv(v) for k, v in SX.items()}})
        if "/projects/mh177-canteen/" in u and "/pub/rates" in u: return await route.fulfill(json={"fields": {k: fsv(v) for k, v in RATES.items()}})
        return await route.fulfill(status=404, json={"error": {}})
    await ctx.route("https://firestore.googleapis.com/**", fs)
    await ctx.route("**/config.js", lambda r: r.fulfill(body=CFG, content_type="application/javascript"))
    await ctx.route("https://raw.githubusercontent.com/**", lambda r: r.fulfill(status=404, body=""))
    await ctx.route("**/order/mukhya.json", lambda r: r.fulfill(json={"m": {"m1": "m1_1", "b1": "b1_1"}}))
    await ctx.route("**/order/rank.json", lambda r: r.fulfill(json={"r": {}}))
    for g in ("**/p/*.jpg*", "**/order/g/*.jpg"): await ctx.route(g, lambda r: r.fulfill(body=PNG, content_type="image/png"))
    pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
    await pg.goto(f"http://127.0.0.1:{PORT}/order/"); await pg.wait_for_selector("#h-best+.hs .t", timeout=15000); await pg.wait_for_timeout(900)
    # 1) होम: दुकानें + श्रेणियाँ + बेस्टसेलर (बारी-बारी), कार्ड एक ऊँचाई, नीचे ख़ाली जगह नहीं
    r = await pg.evaluate("""()=>{const h=document.querySelector('#h-best+.hs'),T=[...h.children];return {n:T.length,hs:[...new Set(T.map(x=>x.offsetHeight))],pad:h.offsetHeight-T[0].offsetHeight,nm:T.slice(0,4).map(x=>x.querySelector('.nm').textContent.trim().toUpperCase()),cats:[...document.querySelectorAll('.hc1')].map(x=>x.dataset.hc),w:document.documentElement.scrollWidth-innerWidth,ph:[...document.querySelectorAll('#h-best+.hs .ph')].map(x=>x.getAttribute('style')).join(' ')}}""")
    print({k: v for k, v in r.items() if k != "ph"})
    assert r["n"] >= 8 and len(r["hs"]) == 1 and r["pad"] <= 14 and r["w"] <= 0, r
    assert "GOLD" in r["nm"][0] and "KACHORI" in r["nm"][1], ("बारी-बारी", r["nm"]); assert 4 <= len(r["cats"]) <= 8, r["cats"]
    assert "g/m1_1.jpg" in r["ph"] and "p/m2.jpg" in r["ph"], r["ph"][:400]
    await pg.screenshot(path=f"{SHOTS}/dukan-1-home.png")
    # 2) ADD: सिर्फ़ वही कार्ड, पट्टी वहीं, फोटो का वही खाना
    r = await pg.evaluate("""async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms)),h=document.querySelector('#h-best+.hs');h._hold=Date.now()+1e6;h.dispatchEvent(new Event('touchstart'));h.style.scrollBehavior='auto';h.scrollLeft=300;await W(300);const s0=h.scrollLeft,k=h.children[2],ph=k.querySelector('.ph'),id=k.querySelector('[data-p]').dataset.p;
      document.querySelectorAll('#m .t').forEach(x=>x._o=1);k.querySelector('[data-p]').click();await W(120);const k2=h.children[2];const o={s0,s1:h.scrollLeft,same:document.querySelector('#h-best+.hs')===h,ph:k2.querySelector('.ph')===ph,q:(k2.querySelector('.stp span')||{}).textContent,
      others:[...document.querySelectorAll('#m .t')].filter(x=>!x._o&&!x.querySelector('[data-p="'+id+'"]')).length,cb:document.querySelector('#cbN').textContent};k2.querySelector('[data-m]').click();await W(120);o.back=!!h.children[2].querySelector('.add');o.hid=document.querySelector('#cbar').hidden;return o}""")
    print(r); assert r["s1"] == r["s0"] and r["same"] and r["ph"] and r["q"] and r["others"] == 0 and "1 item" in r["cb"] and r["back"] and r["hid"], r
    # 3) होम पर खोज — सब दुकानों में
    await pg.fill("#q", "milk"); await pg.wait_for_timeout(500); t = await pg.inner_text("#m"); assert "2 results" in t and "Amul Gold Milk" in t and "Milk Shake" in t and "Grocery (1)" in t, t[:400]
    await pg.screenshot(path=f"{SHOTS}/dukan-2-khoj.png")
    await pg.fill("#q", "bhindi"); await pg.wait_for_timeout(500); t = await pg.inner_text("#m"); assert "Lady Finger" in t and await pg.locator(".sch").count() == 0, t[:300]
    await pg.fill("#q", "zxqvw"); await pg.wait_for_timeout(500); assert await pg.locator(".ask a.wa").count() == 1
    await pg.fill("#q", ""); await pg.wait_for_timeout(500); assert await pg.locator(".st4").count() == 1
    # 4) श्रेणी-टाइल → सीधे वही श्रेणी
    c = await pg.evaluate("(()=>{const b=document.querySelector('.hc1');b.click();return b.dataset.hc})()"); await pg.wait_for_timeout(400)
    assert await pg.evaluate("document.body.dataset.seg") == "mh" and await pg.evaluate("document.querySelector('#cats [aria-pressed=true]').dataset.c") == c
    await ctx.close()
    # 5) मालिक ने फोटो-घर में "ऐप वाली" चुनी → mukhya.json नहीं
    ctx = await b.new_context(viewport={"width": 400, "height": 860}, service_workers="block")
    await ctx.add_init_script("localStorage.setItem('mh_fgc',JSON.stringify({m1:{o:['a','g1'],h:[]}}));localStorage.setItem('mh_mk',JSON.stringify({m1:'m1_1',b1:'b1_1'}))")
    await ctx.route("https://firestore.googleapis.com/**", fs); await ctx.route("**/config.js", lambda r: r.fulfill(body=CFG, content_type="application/javascript")); await ctx.route("https://raw.githubusercontent.com/**", lambda r: r.fulfill(status=404, body=""))
    await ctx.route("**/order/mukhya.json", lambda r: r.fulfill(status=404, body="")); pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
    await pg.goto(f"http://127.0.0.1:{PORT}/order/"); await pg.wait_for_selector("#h-best+.hs .t", timeout=15000); await pg.wait_for_timeout(500)
    r = await pg.evaluate("[MHFG.photo({id:'m1',p:'p/m1.jpg'}),MHFG.photo({id:'b1',p:'p/b1.jpg'}),MHFG.photo({id:'c1',p:'p/c1.jpg'})]"); assert r[0].endswith("p/m1.jpg") and r[1] == "g/b1_1.jpg" and r[2].endswith("p/c1.jpg"), r
    await ctx.close()
async def app(b):
    MOCK = open(H + "/mock-firebase.js", encoding="utf8").read(); ctx = await b.new_context(viewport={"width": 400, "height": 860}, service_workers="block"); pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
    C2 = """window.SE_CONFIG={org:"mh177",firebase:{apiKey:"TEST",projectId:"t"},ownerHash:"465bf0ff70fca5f4025f1dab7dd7a1ad8298b39f1635f64b0ad3cfa0bb78c334",ownerName:"विक्रम जी",updateUrl:"",photoUrl:""};"""
    await pg.add_init_script("window.__MOCK__={};window.__USERS__=%s;window.confirm=()=>true;window.alert=()=>{};" % json.dumps({"sabziexpress3600@gmail.com": {"uid": "own", "pw": "secret123"}}))
    await pg.route("**/lib/vendor.js", lambda r: r.fulfill(body=MOCK, content_type="application/javascript")); await pg.route("**/config.js", lambda r: r.fulfill(body=C2, content_type="application/javascript"))
    await pg.route("**/migrate.json", lambda r: r.fulfill(body=open(H + "/fixture-migrate.json", encoding="utf8").read(), content_type="application/json"))
    await pg.goto(f"http://127.0.0.1:{PORT}/index.html"); await pg.wait_for_selector("#lock:not([hidden])"); await pg.click('[data-lg="to-owner"]'); await pg.fill("#lgEmail", "sabziexpress3600@gmail.com"); await pg.fill("#lgPass", "secret123")
    await pg.click('[data-lg="owner-go"]'); await pg.wait_for_selector("#lock", state="hidden"); await pg.wait_for_timeout(1200)
    r = await pg.evaluate("""()=>{const k={id:'z1',name:'DOODH',track:1,active:true,sale:34},P=S.pstock||(S.pstock={}),o={};S.sold3=new Set(['z1']);P.z1={qty:-625};o.neg=SON.inStock(k);P.z1={qty:0};o.zero=SON.inStock(k);P.z1={qty:5};o.pos=SON.inStock(k);S.sold3=new Set();P.z1={qty:-3};o.dead=SON.inStock(k);
      S.billsDate=today();S.dayBills=[{lines:[{id:'z1'}]}];o.today=SON.inStock(k);delete P.z1;S.dayBills=[];o.none=SON.inStock(k);return o}""")
    print(r); assert r == {"neg": 1, "zero": 0, "pos": 1, "dead": 0, "today": 1, "none": 0}, r
    await ctx.close()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(); await store(b); await app(b); await b.close()
    assert not errs, errs[:5]; print("✅ होम-खोज, श्रेणी-टाइल, एक ही कार्ड बदले, आगे वाली फोटो, माइनस-गिनती वाला बिकता सामान दिखे")
asyncio.run(main())
