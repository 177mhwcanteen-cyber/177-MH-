"""177 MH — 📷 स्कैनर: तुरंत और पक्का (14-12-2026, भाग B) — SCX बारकोड-नक्शा की जाँच (डेमो):
1000 नकली सामान → findByCode p95 < 50 ms (13 अंक, 12 अंक UPC-A, 14 अंक GTIN, GS1 लिखाई, AIM उपसर्ग, 4 अंक कोड) · पुराने findByCode0 जैसा ही नतीजा ·
बिना नेट (कोई fetch नहीं) · बारकोड बदला = नक्शा अपने-आप नया · वही कोड 1.5 s में दोबारा नहीं, 1.6 s बाद +1 · अनजान कोड = "यह किस सामान का है?"
+ days/<आज>/meta/scanx · फालतू QR कभी बिल में नहीं · सूची आने से पहले स्कैन = रुककर जुड़े · 📦 गिनती में हर स्कैन +1 · नाप (SCX.stats) · कोई JS गलती नहीं।
उपयोग: python3 tests/scanfast.py <www फ़ोल्डर> <स्क्रीनशॉट फ़ोल्डर>"""
import asyncio, os, sys, threading, http.server, functools
from playwright.async_api import async_playwright

WWW, SHOTS = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2])
os.makedirs(SHOTS, exist_ok=True)
H = os.path.dirname(os.path.abspath(__file__))
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 8779), functools.partial(http.server.SimpleHTTPRequestHandler, directory=WWW))
srv.RequestHandlerClass.log_message = lambda *a: None
threading.Thread(target=srv.serve_forever, daemon=True).start()
MOCK = open(os.path.join(H, "mock-firebase.js"), encoding="utf8").read() + "\n" + open(os.path.join(H, "..", "node_modules/jsbarcode/dist/JsBarcode.all.min.js"), encoding="utf8").read()
errs = []
# 14-12 (जाँच): बिना नेट (set_offline) पर नेट वाली गलतियाँ असली JS गलती नहीं
NETERR = ("Failed to load resource", "Failed to fetch", "NetworkError", "net::ERR", "ERR_INTERNET_DISCONNECTED", "Load failed", "network error")
isnet = lambda t: any(x in str(t) for x in NETERR)

MAKE = """()=>{const ean=s=>{let t=0;for(let i=0;i<12;i++)t+=(+s[i])*(i%2?3:1);return s+((10-t%10)%10)};
  const used=new Set(S.items.map(i=>String(i.code||"")));let c=6000;const nc=()=>{while(used.has(String(c)))c++;used.add(String(c));return String(c++)};
  const F=[];for(let k=0;k<1000;k++){const b=ean("890"+String(7000000+k*13).padStart(9,"0"));
    const it={id:"fk"+k,name:"FAKE ITEM "+k,emoji:"📦",cat:"kirana",sub:"",unit:"pc",sale:10+k%50,cost:5,mrp:10+k%50,hue:200,code:nc(),barcode:k%4?b:b+","+ean("299000"+String(100000+k).slice(-6)),track:true,min:1,order:900+k,active:true,alias:""};
    S.items.push(it);F.push(it)}
  /* UPC-A (12 अंक) और 14 अंक GTIN दुकान में ऐसे ही लिखे */
  S.items.push({id:"fkupc",name:"UPC ITEM",emoji:"📦",cat:"kirana",unit:"pc",sale:20,code:nc(),barcode:"036000291452",track:true,active:true,order:2000});
  S.items.push({id:"fkg14",name:"GTIN14 ITEM",emoji:"📦",cat:"kirana",unit:"pc",sale:20,code:nc(),barcode:"08901786140503",track:true,active:true,order:2001});
  return F.map(i=>[i.id,i.barcode,i.code])}"""


async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch()
        ctx = await br.new_context(viewport={"width": 400, "height": 860}, service_workers="block")
        pg = await ctx.new_page()
        pg.on("pageerror", lambda e: isnet(e) or errs.append(str(e) + " @ " + str(e.stack)[:400]))
        pg.on("console", lambda m: m.type == "error" and not isnet(m.text) and errs.append(m.text))
        await pg.add_init_script("window.__MOCK__={};window.__USERS__={};if(window===window.top)localStorage.clear();")
        await pg.route("**/lib/vendor.js", lambda r: r.fulfill(body=MOCK, content_type="application/javascript"))
        await pg.route("**/config.js", lambda r: r.fulfill(body="window.SE_CONFIG={};", content_type="application/javascript"))
        await pg.goto("http://127.0.0.1:8779/index.html"); await pg.wait_for_timeout(1500)
        assert await pg.evaluate("typeof SCX==='object'&&typeof findByCode0==='function'"), "SCX लोड नहीं"
        rows = await pg.evaluate(MAKE)
        print("नकली सामान:", len(rows), "· कुल", await pg.evaluate("S.items.length"))

        # 🌐 बिना नेट: अब से कोई fetch/XHR नहीं होना चाहिए
        await pg.evaluate("window.__net=0;const _f=window.fetch;window.fetch=function(){window.__net++;return _f.apply(this,arguments)};const _o=XMLHttpRequest.prototype.open;XMLHttpRequest.prototype.open=function(){window.__net++;return _o.apply(this,arguments)};0")
        await ctx.set_offline(True)

        # ⚡ 1000 सामान: हर रूप से लुकअप — p95 < 50 ms, नतीजा पुराने जैसा
        r = await pg.evaluate("""()=>{const L=S.items.filter(i=>/^fk\\d/.test(i.id));const Q=[];
          for(const it of L){const c=String(it.barcode).split(',');const b=c[0];Q.push([b,it.id],["0"+b,it.id],["(01)0"+b+"(17)271231(10)AB1",it.id],["]E0"+b,it.id],[it.code,it.id]);if(c[1])Q.push([c[1],it.id])}
          Q.push(["036000291452","fkupc"],["0036000291452","fkupc"],["08901786140503","fkg14"],["8901786140503","fkg14"]);
          const T=[];let bad=[];const t00=performance.now(),n0=window.__net;
          for(const [q,id] of Q){const t=performance.now();const it=findByCode(q);T.push(performance.now()-t);if(!it||it.id!==id)bad.push([q,id,it&&it.id])}
          T.sort((a,b)=>a-b);
          /* पुराने तरीके से मिलान (जहाँ पुराना कुछ देता था, वहाँ वही) */
          let diff=[];for(const [q] of Q.slice(0,1500)){const a=findByCode0(q),b=findByCode(q);if(a&&(!b||a.id!==b.id))diff.push([q,a.id,b&&b.id])}
          return {net:window.__net-n0,n:Q.length,p95:T[Math.floor(T.length*.95)],max:T[T.length-1],all:performance.now()-t00,bad:bad.slice(0,5),nbad:bad.length,diff:diff.slice(0,5),size:SCX.size()}}""")
        print("लुकअप:", {k: r[k] for k in ("n", "p95", "max", "all", "nbad", "size")})
        assert r["net"] == 0, "बिना नेट: लुकअप में कोई fetch नहीं"
        assert r["nbad"] == 0, r["bad"]
        assert not r["diff"], r["diff"]
        assert r["p95"] < 50, r
        assert r["size"]["codes"] >= 1250 and r["size"]["codes4"] >= 1000, r["size"]

        # 🔁 बारकोड बदला → नक्शा अपने-आप (पुराना कोड अब उस सामान का नहीं)
        r = await pg.evaluate("""()=>{const it=item('fk7'),old=String(it.barcode).split(',')[0];const a=findByCode(old).id;it.barcode='8907777777771';
          const b=findByCode('8907777777771'),c=findByCode(old);S.items.push({id:'fknew',name:'NEW ONE',unit:'pc',sale:9,barcode:'8901111111114',active:true});
          const d=findByCode('8901111111114');return {a,b:b&&b.id,c:c?c.id:null,d:d&&d.id}}""")
        assert r == {"a": "fk7", "b": "fk7", "c": None, "d": "fknew"}, r
        # दो सामान पर एक ही बारकोड = पुराने जैसा पहला
        r = await pg.evaluate("""()=>{S.items.push({id:'fkdup1',name:'D1',unit:'pc',sale:5,barcode:'8902222222228',active:true},{id:'fkdup2',name:'D2',unit:'pc',sale:5,barcode:'8902222222228',active:true});
          return [findByCode('8902222222228').id,findByCode0('8902222222228').id]}""")
        assert r == ["fkdup1", "fkdup1"], r

        # 📷 वही कोड 1.5 s में दोबारा नहीं, 1.6 s बाद +1 (कैमरा-रास्ता: SE.cam._emit → onCamCode → handleScan)
        code = rows[3][1].split(",")[0]
        await pg.evaluate("closeSheet();S.cart=[];S.tab='bill';showTab();SCX.clearStats()")
        assert await pg.evaluate("SE.cam.GAP") == 1500
        await pg.evaluate(f"SE.cam._emit('{code}',onCamCode,'ean_13');SE.cam._emit('{code}',onCamCode,'ean_13')"); await pg.wait_for_timeout(300)
        q1 = await pg.evaluate(f"S.cart.filter(l=>l.id==='{rows[3][0]}').reduce((a,l)=>a+l.qty,0)")
        await pg.wait_for_timeout(1000)
        await pg.evaluate(f"SE.cam._emit('{code}',onCamCode,'ean_13')"); await pg.wait_for_timeout(200)
        q2 = await pg.evaluate(f"S.cart.filter(l=>l.id==='{rows[3][0]}').reduce((a,l)=>a+l.qty,0)")
        await pg.wait_for_timeout(1700)
        await pg.evaluate(f"SE.cam._emit('{code}',onCamCode,'ean_13')"); await pg.wait_for_timeout(300)
        q3 = await pg.evaluate(f"S.cart.filter(l=>l.id==='{rows[3][0]}').reduce((a,l)=>a+l.qty,0)")
        assert (q1, q2, q3) == (1, 1, 2), (q1, q2, q3)
        st = await pg.evaluate("SCX.stats()"); print("नाप:", st)
        # पूरा रास्ता (स्कैन → बिल में पंक्ति, render समेत) धीमे CI पर भी — 800 ms; शुद्ध लुकअप का कड़ा < 50 ms ऊपर अलग
        assert st["n"] >= 2 and st["avg"] < 800 and st["p95"] < 800, st

        # 🔁 15-12 (विक्रम जी: "एक स्कैन पर 2 आइटम"): एक पैकेट पर दो बारकोड / गन + कैमरा साथ = एक ही जुड़े; गन से वही कोड दो बार = असली 2
        r = await pg.evaluate("""async()=>{const sl=ms=>new Promise(r=>setTimeout(r,ms));const q=id=>S.cart.filter(l=>l.id===id).reduce((a,l)=>a+l.qty,0);
          S.cart=[];S._scLast=null;const [A,B]=String(item('fk20').barcode).split(',');SE.cam._seen={};SE.cam._lastE=null;
          SE.cam._emit(A,onCamCode,'ean_13');await sl(150);SE.cam._emit(B,onCamCode,'ean_13');await sl(300);const a=q('fk20');
          await sl(2700);S._scLast=null;S._scSrc='gun';await handleScan(A);S._scSrc='cam';await handleScan(A);const b=q('fk20');
          await sl(1700);S._scLast=null;S._scSrc='gun';await handleScan(A);S._scSrc='gun';await handleScan(A);const c=q('fk20');
          const c1=String(item('fk21').barcode).split(',')[0],c2=String(item('fk22').barcode).split(',')[0];SE.cam._lastE=null;
          SE.cam._emit(c1,onCamCode,'ean_13');await sl(100);SE.cam._emit(c2,onCamCode,'ean_13');await sl(300);const d=[q('fk21'),q('fk22')];
          await sl(900);SE.cam._seen={};SE.cam._emit(c2,onCamCode,'ean_13');await sl(300);const e=q('fk22');return {a,b,c,d,e,dup:S._scDup||0}}""")
        print("दोहरा स्कैन:", r)
        assert r["a"] == 1 and r["b"] == 2 and r["c"] == 4 and r["d"] == [1, 0] and r["e"] == 1, r
        # 🔁 17-12: एक बारकोड दो सामान पर (किसी फ़ोन से "बारकोड जोड़ें" से ग़लत सामान पर भी) → id "b"+कोड वाला ही आए
        r = await pg.evaluate("""()=>{const L=S.items.filter(i=>!i.virtual&&i.active!==false);const X=L[3],Y=L[4],code="8901652140231";
          const oy=Y.barcode,ox=X.barcode;Y.barcode=(oy?oy+",":"")+code;const B={id:"b"+code,name:"PRIYAGOLD ORANGE TEST",barcode:code,sale:10,unit:"pc",cat:"kirana"};
          S.items.push(B);const a=findByCode(code),b=findByCode0(code);S.items.splice(S.items.indexOf(B),1);const c=findByCode(code);Y.barcode=oy;
          return {a:a&&a.id,b:b&&b.id,c:c&&c.id,y:Y.id}}""")
        print("b-id पहले:", r)
        assert r["a"] == "b8901652140231" and r["b"] == "b8901652140231" and r["c"] == r["y"], r
        await pg.evaluate("S.cart=[];renderCart&&renderCart()")

        # 🛡️ फालतू QR / लिखाई कभी बिल में नहीं
        n0 = await pg.evaluate("S.cart.length")
        await pg.evaluate("for(const x of ['upi://pay?pa=a@b&am=10','https://example.com/p','WIFI:S:x;T:WPA;P:y;;','hello world 123'])SE.cam._emit(x,onCamCode,'qr_code')"); await pg.wait_for_timeout(300)
        assert await pg.evaluate("S.cart.length") == n0 and await pg.evaluate("$('#sheet').innerHTML.trim()") == "", "फालतू QR"

        # 🆕 अनजान बारकोड → "यह किस सामान का है?" + scanx (मालिक की रिपोर्ट)
        await pg.evaluate("window.__demo=S.demo;window.__db=S.db;S.demo=false;S.db=firebase.firestore()")
        await pg.evaluate("handleScan('8905555555559')"); await pg.wait_for_timeout(300)
        t = await pg.inner_text("#sheet")
        assert "यह किस सामान का है" in t and "8905555555559" in t, t[:200]
        await pg.screenshot(path=f"{SHOTS}/sf1-unknown.png")
        await pg.click("#sheet .sh-head [data-close]"); await pg.wait_for_timeout(300)
        L = await pg.evaluate("(async()=>{const g=await S.db.doc('days/'+today()+'/meta/scanx').get();return ((g.data()||{}).L||[]).map(e=>[e.code,e.act,e.id])})()")
        print("scanx:", L)
        assert ["8905555555559", "skip", ""] in L, L
        await pg.evaluate("S.demo=window.__demo;S.db=window.__db")
        # जोड़ना: खोजकर पहले से बने सामान में (डेमो — सिर्फ़ इस फोन की याद में दर्ज)
        await pg.evaluate("handleScan('8906666666665')"); await pg.wait_for_timeout(300)
        await pg.fill("#nbFind", "FAKE ITEM 11"); await pg.wait_for_timeout(150)
        await pg.click('#nbHits [data-nbpick="fk11"]'); await pg.wait_for_timeout(200)
        if await pg.locator("#nbHits").count():  # कंपनी-बारकोड वाला → दोबारा दबाएँ
            await pg.click('#nbHits [data-nbpick="fk11"]'); await pg.wait_for_timeout(500)
        L = await pg.evaluate("SCX.uxList().map(e=>[e.code,e.act,e.id])")
        assert any(e[0] == "8906666666665" and e[1] == "link" and e[2] == "fk11" for e in L), L
        assert await pg.evaluate("findByCode('8906666666665').id") == "fk11"
        await pg.evaluate("closeSheet()")

        # ⏳ सूची अभी आई नहीं (ऐप खुलते ही स्कैन) पर कोड याद में → अनजान शीट नहीं, सूची आते ही जुड़े
        code9 = rows[9][1].split(",")[0]
        await pg.evaluate(f"S.cart=[];window.__keep=S.items;SCX._pre(new Map([['{code9}','{rows[9][0]}']]));S.items=[];handleScan('{code9}')"); await pg.wait_for_timeout(200)
        assert await pg.evaluate("$('#sheet').innerHTML.trim()") == "", "सूची आने से पहले अनजान शीट नहीं"
        await pg.evaluate("S.items=window.__keep;SCX._pre(null)"); await pg.wait_for_timeout(500)
        assert await pg.evaluate(f"S.cart.some(l=>l.id==='{rows[9][0]}')"), "सूची आते ही जुड़ा"

        # 📦 गिनती-मोड: इन्वेंट्री-केंद्र की गिनती खुली → हर स्कैन +1, कैमरा चलता रहे
        code12 = rows[12][1].split(",")[0]
        await pg.evaluate("S.cart=[];renderCart&&renderCart();SIV.open('cnt')"); await pg.wait_for_timeout(500)
        assert await pg.evaluate("camBusy()") is False, "गिनती शीट पर कैमरा रुके नहीं"
        await pg.evaluate(f"handleScan('{code12}')"); await pg.wait_for_timeout(250)
        await pg.evaluate(f"handleScan('{code12}')"); await pg.wait_for_timeout(250)
        v = await pg.evaluate("(document.getElementById('sivN')||{}).value")
        assert v == "2", v
        assert await pg.evaluate("S.cart.length") == 0, "गिनती में स्कैन बिल में नहीं"
        await pg.screenshot(path=f"{SHOTS}/sf2-count.png")
        await pg.evaluate("closeSheet();SIV.close()")

        # 👑 मालिक: ☰ → 📷 स्कैन की रफ़्तार
        await pg.evaluate("SCX.open()"); await pg.wait_for_timeout(200)
        t = await pg.inner_text("#sheet"); assert "स्कैन की रफ़्तार" in t and "बारकोड-नक्शा" in t and "ms" in t, t[:300]
        await pg.screenshot(path=f"{SHOTS}/sf3-owner.png")
        await pg.evaluate("closeSheet()")
        assert await pg.evaluate("SMN.ACTS.some(a=>a.k==='scx'&&a.o===1)"), "☰ में (सिर्फ़ मालिक)"

        await ctx.set_offline(False)
        await br.close()
    assert not errs, errs
    print("✅ स्कैनर तेज़ (scanfast) टेस्ट पास")

asyncio.run(main())
