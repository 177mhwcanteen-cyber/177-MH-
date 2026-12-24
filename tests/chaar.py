"""177 MH — 01-12-2026 के चार काम की जाँच (docs/चार-काम-01-12-प्रॉम्प्ट.txt)
⏰ गल्ला गिनती/खुला/बंद पर meta/gh (घंटी-सेवा यही देखती है), "पैसा दिया" पर नहीं · साथी के फोन पर "बंद" से गल्ला-घंटी न रुके
🧾 2 इंच छोटी पर्ची: अंग्रेज़ी नाम, VIP, बाकी हो तो QR, पैसा मिला तो नहीं, पूरी रसीद से छोटी · छपाई-कतार (वही बिल दोबारा नहीं) · अपने-आप छपाई
🧑‍💼 Claude-डिब्बा: ताले में पैक (RSA+AES) खुलता है, मालिक को कार्ड · 🥬 सब्ज़ी एक्सप्रेस पैकेट का बारकोड 177 में स्कैन से मिले
उपयोग: python3 tests/chaar.py <dist की नकल> <स्क्रीनशॉट फ़ोल्डर>"""
import asyncio, os, sys, threading, http.server, functools
from playwright.async_api import async_playwright

WWW, SHOTS = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2])
os.makedirs(SHOTS, exist_ok=True)
H = os.path.dirname(os.path.abspath(__file__))
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 8791), functools.partial(http.server.SimpleHTTPRequestHandler, directory=WWW))
srv.RequestHandlerClass.log_message = lambda *a: None
threading.Thread(target=srv.serve_forever, daemon=True).start()
MOCK = open(os.path.join(H, "mock-firebase.js"), encoding="utf8").read() + "\n" + open(os.path.join(H, "..", "node_modules/jsbarcode/dist/JsBarcode.all.min.js"), encoding="utf8").read()
errs = []


async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch()
        pg = await (await br.new_context(viewport={"width": 400, "height": 860}, service_workers="block")).new_page()
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.add_init_script("window.__MOCK__={};window.__USERS__={};if(window===window.top)localStorage.clear();")
        await pg.route("**/lib/vendor.js", lambda r: r.fulfill(body=MOCK, content_type="application/javascript"))
        await pg.route("**/config.js", lambda r: r.fulfill(body="window.SE_CONFIG={stores:{sabji:{pid:'x',key:'y',base:'https://ex.com/'}}};", content_type="application/javascript"))
        await pg.route("**/raw.githubusercontent.com/**", lambda r: r.fulfill(status=404, body=""))
        await pg.route("**/api.github.com/**", lambda r: r.fulfill(status=404, body=""))
        await pg.goto("http://127.0.0.1:8791/index.html"); await pg.wait_for_timeout(1500)
        await pg.evaluate("S.isOwner=false;S.demo=false;S.db=firebase.firestore();S.uid='u2';S.staff='मुकेश भाई';S.billsDate=today();S.settings=S.settings||{}")

        # ⏰ 1. गल्ला खोला / गिना → meta/gh (h, closed:false); पैसा दिया → gh नहीं बदलता
        gh = "window.__MOCK__['days/'+today()+'/meta']&&window.__MOCK__['days/'+today()+'/meta']['gh']"
        await pg.evaluate("SG.sheet('open')"); await pg.wait_for_timeout(200)
        await pg.fill('[data-sgn="100"]', "5"); await pg.click("[data-sgsave]"); await pg.wait_for_timeout(400)
        g1 = await pg.evaluate(gh); assert g1 and g1["d"] and g1["h"] == await pg.evaluate("new Date().getHours()") and g1["closed"] is False, g1
        await pg.evaluate("SG.sheet('count')"); await pg.wait_for_timeout(200)
        await pg.fill('[data-sgn="100"]', "6"); await pg.click("[data-sgsave]"); await pg.wait_for_timeout(400)
        g2 = await pg.evaluate(gh); assert g2["ts"] >= g1["ts"] and g2["by"] == "मुकेश भाई", g2
        await pg.evaluate("SG.sheet('out')"); await pg.wait_for_timeout(200)
        await pg.click('[data-sgto="🙋 साथी ने अपने लिए लिया"]'); await pg.fill("#sgAmt", "50"); await pg.fill("#sgPer", "मुकेश भाई")
        await pg.fill("#sgNote", "चाय"); await pg.click("[data-sgsave]"); await pg.wait_for_timeout(400)
        assert (await pg.evaluate(gh))["ts"] == g2["ts"], "पैसा दिया पर gh नहीं बदलना चाहिए"
        await pg.evaluate("closeSheet&&closeSheet()")
        # ghSync: आज की आख़िरी गिनती से (ऐप खुलते ही)
        await pg.evaluate("delete window.__MOCK__['days/'+today()+'/meta']['gh'];SG.ghSync()"); await pg.wait_for_timeout(200)
        assert (await pg.evaluate(gh))["ts"] == g2["ts"]
        print("✓ गल्ला → meta/gh")
        # साथी के फोन पर "बंद" से गल्ला-घंटी न रुके; मालिक के फोन पर रुके; मालिक ने गल्ला-घंटी बंद की हो तो साथी भी बंद कर सके
        r = await pg.evaluate("""(()=>{localStorage.setItem('srg_off','1');const a=SRG.off();S.isOwner=true;const b=SRG.off();S.isOwner=false;
          S.settings.gallaAlarm=false;const c=SRG.off();delete S.settings.gallaAlarm;localStorage.removeItem('srg_off');return [a,b,c]})()""")
        assert r == [False, True, True], r
        print("✓ साथी के फोन पर घंटी बंद नहीं होती")

        # 🧾 2. छोटी पर्ची
        await pg.evaluate("S.isOwner=true;S.uid='own';S.staff='विक्रम जी'")
        r = await pg.evaluate("""(()=>{const lines=[{id:'a',name:'MUSHROOM मशरूम (PACK)',qty:1,unit:'pc',rate:70,amt:70},{id:'b',name:'काजू कतली',qty:.5,unit:'kg',rate:840,amt:420},
            {id:'c',name:'Misc Item 7',qty:2,unit:'pc',rate:10,amt:20}];
          const b={no:'MH-0112-5',date:today(),ts:Date.now(),lines,sub:510,total:510,mode:'cash',pay:null,settled:false,byName:'मुकेश भाई'};
          const full=SE.receiptCanvas(b,SF.rcptOpts(b,true),384);const o=SRc.slimOpts(b,SF.rcptOpts(b,true));const s=SE.receiptCanvas(b,o,384);
          const paid={...b,pay:{upi:510},settled:true};const op=SRc.slimOpts(paid,SF.rcptOpts(paid,false));const s2=SE.receiptCanvas(paid,op,384);
          return {fh:full.height,sh:s.height,w:s.width,qr:!!o.qr,vip:!!o.vip,qr2:!!op.qr,ph:s2.height,n:[SRc.slimName(lines[0].name),SRc.slimName(lines[1].name),SRc.slimName(lines[2].name)]}})()""")
        assert r["w"] == 384 and r["sh"] < r["fh"] * 0.85 and r["qr"] and r["vip"] and not r["qr2"] and r["ph"] < r["sh"], r
        assert r["n"][0] == "MUSHROOM (PACK)" and not any("ऀ" <= ch <= "ॿ" for ch in "".join(r["n"])) and r["n"][2] == "MISC ITEM 7", r["n"]
        await pg.evaluate("""(()=>{const lines=[{id:'a',name:'MUSHROOM मशरूम (PACK)',qty:1,unit:'pc',rate:70,amt:70}];const b={no:'BW-JJT9MY',date:today(),ts:Date.now(),lines,sub:70,total:70,mode:'cash',pay:null,settled:false};
          const c=SE.receiptCanvas(b,SRc.slimOpts(b,SF.rcptOpts(b,true)),384);c.id='slimShot';c.style.cssText='position:fixed;left:0;top:0;z-index:99999;background:#fff;border:1px solid #000';document.body.appendChild(c)})()""")
        await pg.locator("#slimShot").screenshot(path=f"{SHOTS}/1-slim-58mm.png"); await pg.evaluate("document.getElementById('slimShot').remove()")
        # कतार: वही बिल 10 सेकंड में दोबारा = dup; अपने-आप छपाई सिर्फ़ प्रिंटर हो तो
        r = await pg.evaluate("""(async()=>{let n=0;SE._printReceipt=async()=>{n++;return 'bt'};const b={no:'Q1',lines:[],total:1,pay:null};
          const a=await SE.printReceipt(b,{slim:true}),c=await SE.printReceipt(b,{slim:true});const d=await SE.printReceipt({...b,pay:{cash:1}},{slim:true});return [a,c,d,n]})()""")
        assert r == ["bt", "dup", "bt", 2], r
        assert await pg.evaluate("SRc.slimOn()") is True  # 58mm पर पहले से चालू
        await pg.evaluate("localStorage.setItem('se_prn_w','80')"); assert await pg.evaluate("SRc.slimOn()") is False
        await pg.evaluate("localStorage.setItem('se_slim','1')"); assert await pg.evaluate("SRc.slimOn()") is True
        await pg.evaluate("localStorage.removeItem('se_prn_w');localStorage.removeItem('se_slim')")
        # प्रिंटर कार्ड में विकल्प + झलक
        await pg.evaluate("prnGo()"); await pg.wait_for_timeout(600)
        assert await pg.locator('.prn-sh [data-prnopt="se_autoprn"]').count() >= 1 and await pg.locator('[data-prnopt="se_slim"]').count() >= 1
        assert await pg.evaluate("(document.getElementById('slimPrev2')||{}).height||0") > 300
        await pg.locator(".prn-sh").screenshot(path=f"{SHOTS}/2-prn-sheet.png")
        print("✓ 2 इंच पर्ची")

        # 🧑‍💼 3. Claude-डिब्बा: इस टेस्ट की चाबी से ताला → खोलें, कार्ड
        r = await pg.evaluate("""(async()=>{const kp=await crypto.subtle.generateKey({name:'RSA-OAEP',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['encrypt','decrypt']);
          const spki=new Uint8Array(await crypto.subtle.exportKey('spki',kp.publicKey));let s='';spki.forEach(c=>s+=String.fromCharCode(c));
          const o=await SCL.pack('नमस्ते 177',{kid:'t',pub:btoa(s)});const un=x=>Uint8Array.from(atob(x),c=>c.charCodeAt(0));
          const raw=await crypto.subtle.decrypt({name:'RSA-OAEP'},kp.privateKey,un(o.wk));const k=await crypto.subtle.importKey('raw',raw,'AES-GCM',false,['decrypt']);
          const t=new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:un(o.iv)},k,un(o.ct)));return [t,o.kid,!!SCL.cardHTML()]})()""")
        assert r == ["नमस्ते 177", "t", True], r
        S_ok = await pg.evaluate("(async()=>{const t=await SF.auditPack();return t.length>200&&!t.includes('3b नहीं बना')&&t.includes('## 4. माल खरीद')})()"); assert S_ok, "ऑडिट पैक (3b गिने माल का हिसाब) टूटा"
        # 🔎 13-12 महा-जाँच: गल्ला की "पैसा दिया"/वापसी लाइनें, मुनाफ़ा "अनजान", मशीन-डेटा JSON
        J = await pg.evaluate("""(async()=>{const t=await SF.auditPack();const m=t.match(/<!--JSON\\n([\\s\\S]*?)\\nJSON-->/);if(!m)return ['नहीं',t.slice(-300)];
          const o=JSON.parse(m[1]);return [o.v,typeof o.sale.tot,!!o.hrs,!!o.items,!!o.flags,t.includes('## 2. गल्ला मिलान'),typeof SF.boardSale,!!(o.prep&&o.prep.rk.length===2&&o.prep.mrp[1]>=o.prep.mrp[0]),('fb' in o)&&(o.fb===null||typeof o.fb.r==='number')]})()""")
        assert J == [1, "number", True, True, True, True, "function", True, True], J
        print("✓ ऑडिट पैक मशीन-डेटा")
        print("✓ Claude-डिब्बा")

        # 🥬 4. सब्ज़ी एक्सप्रेस पैकेट का बारकोड
        await pg.evaluate("""(()=>{const rows=[{id:'mushroom',n:'मशरूम',e:'Mushroom',u:'pc',s:70,c:'sabzi',b:'2000101000006'},{id:'aloo',n:'आलू',e:'Potato',u:'kg',s:30,c:'sabzi'}];
          localStorage.setItem('se_sx',JSON.stringify({items:rows,ts:Date.now()}))})()""")
        found = await pg.evaluate("""(()=>{/* se-sabji.js दोबारा — कैश (se_sx) से सामान बनाता है */return new Promise(res=>{const s=document.createElement('script');s.src='se-sabji.js?x='+Date.now();s.onload=()=>{const it=findByCode('2000101000006');res(it?[it.id,it.unit,it.sale]:null)};document.head.appendChild(s)})})()""")
        assert found == ["sx-mushroom", "pc", 70], found
        print("✓ सब्ज़ी पैकेट का बारकोड 177 में")

        bad = [e for e in errs if "github" not in e.lower()]
        assert not bad, bad
        print("✅ चार-काम टेस्ट पास")


asyncio.run(main())
