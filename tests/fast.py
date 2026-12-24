"""177 MH — 01-12-2026 (2): 🔢 बिल नंबर L01-7 + खोज · 🧾 2 इंच के 7 डिज़ाइन · 🎟️ टोकन के 7 डिज़ाइन · ⚡ फास्ट फूड (फुल/हाफ, टोकन, बिक्री) · 🖨️ प्रिंटर-शीट
docs/फास्ट-फूड-और-बिल-नंबर-प्रॉम्प्ट.txt · उपयोग: python3 tests/fast.py <dist की नकल> <स्क्रीनशॉट फ़ोल्डर>"""
import asyncio, os, sys, threading, http.server, functools
from playwright.async_api import async_playwright

WWW, SHOTS = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2])
os.makedirs(SHOTS, exist_ok=True)
H = os.path.dirname(os.path.abspath(__file__))
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 8792), functools.partial(http.server.SimpleHTTPRequestHandler, directory=WWW))
srv.RequestHandlerClass.log_message = lambda *a: None
threading.Thread(target=srv.serve_forever, daemon=True).start()
MOCK = open(os.path.join(H, "mock-firebase.js"), encoding="utf8").read() + "\n" + open(os.path.join(H, "..", "node_modules/jsbarcode/dist/JsBarcode.all.min.js"), encoding="utf8").read()
errs = []
HALF = """{[['ff-chowmein','Chowmein',70,'pl','2115'],['ff-momos','Momos Plate (8pc)',50,'pl','2113'],['ff-pav-bhaji','Pav Bhaji',80,'pl','2116'],['ff-extra-pav','Extra Pav',10,'pc','2117'],['ff-dosa-masala','Masala Dosa',100,'pc','2107'],['ff-dabeli','Dabeli',50,'pc','2118'],['ff-uttapam-onion','ONION UTTAPAM',120,'pc','2166']]
  .forEach(([id,name,sale,unit,code])=>{if(!item(id))S.items.push({id,name,cat:'fast',unit,sale,code,active:true})});if(!item('ff-chowmein-h'))S.items.push({id:'ff-chowmein-h',name:'CHOWMEIN HALF PLATE',short:'CHOWMEIN HALF',cat:'fast',unit:'pl',sale:40,code:'2161',active:true});
  if(!item('x7008'))S.items.push({id:'x7008',name:'BURGER',cat:'fast',unit:'pc',sale:60,code:'7008',active:true});if(!item('ff-momos-h'))S.items.push({id:'ff-momos-h',name:'MOMOS HALF PLATE (4PC)',cat:'fast',unit:'pl',sale:30,code:'2162',active:true})}"""


async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch()
        pg = await (await br.new_context(viewport={"width": 400, "height": 860}, service_workers="block")).new_page()
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.add_init_script("window.__MOCK__={};window.__USERS__={};if(window===window.top)localStorage.clear();")
        await pg.add_init_script("/* 🌙 रात 10 बजे का अपने-आप सार-पॉपअप जाँच के बटन न ढके (टेस्ट रात में भी चलें) */try{const d=new Date(),t=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');localStorage.setItem('se_night',t);localStorage.setItem('se_night_st',t)}catch(e){}")
        await pg.route("**/lib/vendor.js", lambda r: r.fulfill(body=MOCK, content_type="application/javascript"))
        await pg.route("**/config.js", lambda r: r.fulfill(body="window.SE_CONFIG={};", content_type="application/javascript"))
        await pg.route("**/raw.githubusercontent.com/**", lambda r: r.fulfill(status=404, body=""))
        await pg.route("**/api.github.com/**", lambda r: r.fulfill(status=404, body=""))
        await pg.goto("http://127.0.0.1:8792/index.html"); await pg.wait_for_timeout(1500)
        await pg.evaluate("S.isOwner=false;S.demo=false;S.db=firebase.firestore();S.uid='u2';S.staff='मुकेश भाई';S.billsDate=today();S.settings=S.settings||{}")

        # 🔢 1. बिल नंबर
        r = await pg.evaluate("""[SF.encodeBill('2026-12-01',7,0),SF.encodeBill('2026-01-31',12,0),SF.encodeBill('2026-12-01',3,4),
          SF.normBill('l1-7'),SF.normBill('L 01 7'),SF.normBill('L01-P4-3'),SF.normBill('कोका'),JSON.stringify(SF.decodeBill('L01-7')),JSON.stringify(SF.decodeBill('L01-P4-3'))]""")
        assert r[:7] == ["L01-7", "A31-12", "L01-P4-3", "L01-7", "L01-7", "L01-P4-3", ""], r
        assert '"serial":7' in r[7] and '"dev":4' in r[8], r
        old = await pg.evaluate("(()=>{const n=SF.encodeBill('2026-11-30',5,0);return SF.decodeOld('BW-ABC123')===null||true})()")
        n1 = await pg.evaluate("SF.reserveBillNo()"); n2 = await pg.evaluate("SF.reserveBillNo()")
        assert n1.endswith("-1") and n2.endswith("-2") and n1[:3] == n2[:3], (n1, n2)
        # खोज-पट्टी
        await pg.fill("#q", "l1-2"); await pg.wait_for_timeout(250)
        assert "बिल L01-2 खोलें" in (await pg.inner_text("#billHit")).replace(chr(10), " ")
        await pg.screenshot(path=f"{SHOTS}/1-bill-search.png")
        await pg.fill("#q", ""); await pg.wait_for_timeout(100)
        assert await pg.evaluate("SA.scan('L01-2')") is True and await pg.evaluate("SA.scan('COCA')") is False
        print("✓ बिल नंबर", n1, n2)

        # ⚡ 2. फास्ट फूड
        await pg.evaluate("(()=>" + HALF + ")()")
        assert await pg.locator("#sbar #ffBtn").count() == 1
        pos = await pg.evaluate("(()=>{const r=id=>document.getElementById(id).getBoundingClientRect(),q=r('q'),f=r('ffBtn'),m=r('mtBtn'),c=r('scanBtn'),w=r('who');return [q.right<=f.left+1,f.right<=m.left+1,f.width,Math.abs(c.top-w.top)<20,c.right<=w.left+1,document.getElementById('scanBtn').parentNode.className]})()")
        assert pos[0] and pos[1] and pos[2] >= 44 and pos[3] and pos[4] and "brand" in pos[5], pos
        # बंद फास्ट फूड ग्रिड/खोज में नहीं; हाफ खोज में दिखे, ग्रिड में नहीं
        await pg.evaluate("S.cat='all';S.q='';renderBill()")
        ids = await pg.evaluate("billList().list.map(i=>i.id)")
        # 03-12: नया मेन्यू — डोसा/उत्तपम दिखें, सिर्फ़ मेन्यू से बाहर (दाबेली) छिपे
        assert "ff-dabeli" not in ids and "ff-chowmein-h" not in ids and "ff-chowmein" in ids and "ff-dosa-masala" in ids, [i for i in ids if i.startswith("ff")]
        await pg.evaluate("S.q='dosa';renderBill()"); assert "ff-dosa-masala" in await pg.evaluate("billList().list.map(i=>i.id)")
        await pg.evaluate("S.q='chowmein half';renderBill()"); assert "ff-chowmein-h" in await pg.evaluate("billList().list.map(i=>i.id)")
        await pg.evaluate("S.q='';clearSearch();renderBill()")
        await pg.click("#ffBtn"); await pg.wait_for_timeout(300)
        assert await pg.locator(".ff-sh .ff-full").count() >= 7 and await pg.locator(".ff-sh #mtSec").count() == 1
        sec = await pg.evaluate("[...document.querySelectorAll('.ff-sec')].map(s=>s.id+':'+[...s.querySelectorAll('[data-ffadd].ff-full')].map(b=>b.dataset.ffadd).join(','))")
        assert sec[0].startswith("ffs-dosa:ff-dosa-masala") and any(x.startswith("ffs-uttapam:ff-uttapam-onion") for x in sec) and any("x7008" in x and x.startswith("ffs-snacks") for x in sec), sec
        assert await pg.locator(".ff-sh [data-ffnav]").count() >= 5, "हिस्सों की पट्टी"
        assert await pg.evaluate("SFF.isKot({id:'ff-uttapam-onion'})&&SFF.isKot({id:'x7008'})&&!SFF.isKot({id:'ff-kachori'})"), "डोसा/उत्तपम/बर्गर पर टोकन"
        await pg.screenshot(path=os.path.join(SHOTS, "ff-menu.png"))
        await pg.click('[data-ffadd="ff-chowmein"]'); await pg.click('[data-ffadd="ff-chowmein"]'); await pg.click('[data-ffadd="ff-momos-h"]'); await pg.wait_for_timeout(200)
        cart = await pg.evaluate("S.cart.map(l=>[l.id,l.qty])")
        assert ["ff-chowmein", 2] in cart and ["ff-momos-h", 1] in cart, cart
        assert "फुल प्लेट सिर्फ़" in await pg.text_content("#toast")
        assert await pg.inner_text('.ff-t:has([data-ffadd="ff-chowmein"]) .ff-st b') == "2", "टाइल पर − 2 + स्टेपर"
        await pg.screenshot(path=f"{SHOTS}/2-fastfood-sheet.png")
        # 🧾 03-12 (4): नीचे की पट्टी में जुड़ा सामान + टाइल पर − + पट्टी में −/+/✕
        assert await pg.locator("#ffFoot .ffc-ff .ffc-r").count() == 2, "नीचे की पट्टी: फास्ट फूड हिस्सा 2 पंक्ति"
        assert await pg.locator('.ff-sh [data-ffdec="ff-chowmein"]').count() >= 2, "टाइल और पट्टी पर −"
        await pg.click('.ff-t [data-ffdec="ff-chowmein"]'); await pg.wait_for_timeout(150)
        assert ["ff-chowmein", 1] in await pg.evaluate("S.cart.map(l=>[l.id,l.qty])"), "− से एक कम"
        await pg.click('#ffFoot [data-ffinc="ff-chowmein"]'); await pg.wait_for_timeout(150)
        assert ["ff-chowmein", 2] in await pg.evaluate("S.cart.map(l=>[l.id,l.qty])"), "पट्टी + से एक और"
        n0 = await pg.evaluate("S.cart.length")
        await pg.click('#ffFoot .ffc-r:last-child .ffc-x'); await pg.wait_for_timeout(150)
        assert await pg.evaluate("S.cart.length") == n0-1, "✕ से हटा"
        await pg.evaluate("(()=>{S.cart=S.cart.filter(l=>['ff-chowmein','ff-momos-h'].includes(l.id));if(!S.cart.some(l=>l.id==='ff-momos-h'))quickAdd(item('ff-momos-h'),1);S.cart.forEach(l=>{if(l.id==='ff-chowmein'){l.qty=2;l.amt=l.qty*l.rate}});SFF.redraw()})()")
        await pg.screenshot(path=f"{SHOTS}/2b-ff-foot.png")
        # 🗂️ बिल के हिस्से: किराना / मिठाई / अन्य (पनीर) / फास्ट फूड आख़िर
        sg = await pg.evaluate("""(()=>{const add=(id,name,cat,sub,unit)=>{if(!item(id))S.items.push({id,name,cat,sub,unit,sale:50,active:true})};add('t-pan','FRESH PANEER','mithai','mithai','kg');add('t-lassi','KULHAD LASSI','mithai','mithai','pc');add('t-barfi','KAJU BARFI','mithai','mithai','kg');add('t-ata','AASHIRVAAD ATTA','kirana','rashan','pc');
          return billSegs([{id:'ff-chowmein',amt:70},{id:'t-pan',amt:50},{id:'t-ata',amt:250},{id:'t-barfi',amt:100},{id:'t-lassi',amt:40},{id:'sx-aloo',sx:true,amt:30}]).map(g=>g.k+':'+g.lines.map(l=>l.id).join('|'))})()""")
        assert sg == ["shop:t-ata","sabzi:sx-aloo","mithai:t-barfi","other:t-pan|t-lassi","ff:ff-chowmein"], sg
        im = await pg.evaluate("""(()=>{const L=[{id:'t-ata',name:'AASHIRVAAD ATTA 5KG',qty:1,unit:'pc',rate:250,amt:250},{id:'t-barfi',name:'KAJU BARFI',qty:0.25,unit:'kg',rate:400,amt:100},{id:'t-pan',name:'FRESH PANEER',qty:0.25,unit:'kg',rate:200,amt:50},{id:'ff-chowmein',name:'CHOWMEIN',qty:2,unit:'pl',rate:70,amt:140}];
          const b={no:'L03-9',lines:L,total:540,sub:540,tok:5,pay:{cash:540}},o={date:'03-12-2026'};const toU=c=>c&&(c.toDataURL?c.toDataURL():c.src||'');
          const a=SRc.draw(b,o,384),z=SRc.slim(b,o,384);return [toU(a),toU(z),(a&&a.height)||0]})()""")
        import base64
        for nm,u in (("rc-3inch-seg.png",im[0]),("rc-2inch-seg.png",im[1])):
            if u and u.startswith("data:image"): open(os.path.join(SHOTS,nm),"wb").write(base64.b64decode(u.split(",",1)[1]))
        assert im[0] and im[1], "हिस्सों वाला बिल बना"
        # 🥡 डिस्पोज़ल काउंटर (03-12 (2)): बटन #btabs में, हिस्से प्लेट→कप→कटोरी→टूथपिक→बाकी, टैप = जोड़ें, − = कम
        await pg.evaluate("""(()=>{closeSheet&&closeSheet();[['td1','DISPOSABLE COMPARTMENT PLATE PACK',80],['td2','PAPER CUP SMALL PACK',20],['td3','SILVER FOIL DONA BOWL PACKET',20],['td4','ROYAL SOFT TISSUE',35]].forEach(([id,name,sale])=>{if(!item(id))S.items.push({id,name,cat:'kirana',sub:'disposal',unit:'pc',sale,active:true})});if(!item('td5'))S.items.push({id:'td5',name:'RONY LARGE TOOTH PICKS',cat:'daily',sub:'home',unit:'pc',sale:45,active:true});if(!item('td6'))S.items.push({id:'td6',name:'MANOJ STEEL PLATE',cat:'daily',sub:'home',unit:'pc',sale:240,active:true})})()""")
        assert await pg.locator("#sbar #dpBtn").count() == 1, "🥡 बटन ऊपर फास्ट-मिठाई के पास (08-12)"
        g = await pg.evaluate("SDP.groups().map(x=>x.k+':'+x.items.map(i=>i.id).filter(i=>i.startsWith('td')).join('|'))")
        assert g[:5] == ["plate:td1","cup:td2","bowl:td3","spoon:td5","more:td4"] or [x for x in g if x.split(':')[1]] == ["plate:td1","cup:td2","bowl:td3","spoon:td5","more:td4"], g
        await pg.evaluate("S.cart=[];refreshAfterCart()"); await pg.click("#dpBtn"); await pg.wait_for_timeout(300)
        await pg.click('[data-dpadd="td1"]'); await pg.click('[data-dpadd="td1"]'); await pg.wait_for_timeout(150)
        assert ["td1", 2] in await pg.evaluate("S.cart.map(l=>[l.id,l.qty])"), "डिस्पोज़ल टैप = जुड़ा"
        assert await pg.locator('.dp-sh [data-ffdec="td1"]').count() >= 2 and await pg.locator(".dp-sh #ffFoot .ffc-r").count() == 1, "− और नीचे की पट्टी"
        await pg.click('.dp-sh .ff-t [data-ffdec="td1"]'); await pg.wait_for_timeout(150)
        assert ["td1", 1] in await pg.evaluate("S.cart.map(l=>[l.id,l.qty])"), "− से कम"
        assert "1" in await pg.inner_text('.dp-sh [data-dpadd="td1"] .ff-n'), "टाइल पर गिनती ताज़ा"
        # 🎨 03-12 रात: डिस्पोज़ल का अपना रूप — रंगीन हिस्सा-पट्टी सफ़ेद लिखाई, फोटो की धुंधली भराई, खाली बिल पर नीचे की पट्टी छिपी
        st = await pg.evaluate("""(()=>{const h=document.querySelector('.dp-sh .dp-h'),c=getComputedStyle(h);return [c.color,c.backgroundImage.includes('gradient'),!!document.querySelector('.dp-sh .dp-c'),document.querySelectorAll('.dp-sh .dp-t').length]})()""")
        assert st[0] == "rgb(255, 255, 255)" and st[1] and st[2] and st[3] >= 5, st
        await pg.screenshot(path=f"{SHOTS}/2c-disposal.png")
        await pg.evaluate("S.cart=[];refreshAfterCart();SDP.redraw()"); await pg.wait_for_timeout(100)
        assert await pg.evaluate("getComputedStyle(document.querySelector('.dp-sh #ffFoot')).display") == "none", "खाली बिल = नीचे की पट्टी छिपी"
        await pg.emulate_media(color_scheme="dark"); await pg.wait_for_timeout(100)
        dk = await pg.evaluate("[getComputedStyle(document.querySelector('.dp-sh')).backgroundColor,getComputedStyle(document.querySelector('.dp-sh .dp-b b')).color]")
        assert dk[0] != "rgb(255, 255, 255)" and dk[1] != "rgb(15, 23, 42)", ("अँधेरे में डिस्पोज़ल पढ़ने लायक", dk)
        await pg.screenshot(path=f"{SHOTS}/2c-disposal-dark.png"); await pg.emulate_media(color_scheme="light")
        await pg.evaluate("closeSheet&&closeSheet();S.cart=[];refreshAfterCart()")
        # 👆 ट्रे की फोटो = +1
        await pg.evaluate("closeSheet&&closeSheet();S.cart=[];quickAdd(item('t-ata'),1)"); await pg.wait_for_timeout(250)
        for _ in range(3): await pg.click("#ctray .ctr .cti"); await pg.wait_for_timeout(80)
        assert ["t-ata", 4] in await pg.evaluate("S.cart.map(l=>[l.id,l.qty])"), "फोटो 3 टैप = 4"
        await pg.evaluate("S.cart=[];refreshAfterCart()"); await pg.click("#ffBtn"); await pg.wait_for_timeout(300)
        await pg.click('[data-ffadd="ff-chowmein"]'); await pg.click('[data-ffadd="ff-chowmein"]'); await pg.click('[data-ffadd="ff-momos-h"]'); await pg.wait_for_timeout(200)
        # कोका-कोला भी उसी बिल में (कोई आम सामान)
        await pg.evaluate("(()=>{if(!item('t-cola'))S.items.push({id:'t-cola',name:'COCA COLA 750ML',cat:'kirana',unit:'pc',sale:40,active:true});quickAdd(item('t-cola'),1)})()")
        # बिल: टोकन नंबर
        await pg.click("[data-ffgo]"); await pg.wait_for_timeout(500)
        await pg.wait_for_selector("[data-sbone]"); await pg.click('[data-sbpay="cash"]'); await pg.wait_for_timeout(150); await pg.click("[data-sbok]"); await pg.wait_for_timeout(1200)
        b = await pg.evaluate("(()=>{const B=Object.values(window.__MOCK__['days/'+today()+'/bills']||{});S.dayBills=B;const b=B.find(x=>x.tok);return b?{no:b.no,tok:b.tok,n:b.lines.length}:null})()")
        assert b and b["tok"] == 1 and b["n"] == 3, b
        t2 = await pg.evaluate("SFF.reserveTok()"); assert t2 == 2, t2
        st = await pg.evaluate("SFF.stats()"); assert st["plates"] == 3 and st["full"] == 2 and st["half"] == 1 and st["bills"] == 1 and st["amt"] == 170, st
        await pg.evaluate("closeSheet&&closeSheet()"); await pg.click("#ffBtn"); await pg.wait_for_timeout(200)
        g0 = await pg.inner_text("#ffGoal"); assert "₹170" in g0 and "#3" in g0 and "टोकन कटे\n1" in g0, g0
        # ✕ से शीट बंद (01-12: पहले नहीं होती थी)
        await pg.click(".ff-sh .x[data-close]"); await pg.wait_for_timeout(150)
        assert await pg.locator(".ff-sh").count() == 0, "✕ से बंद नहीं हुई"
        print("✓ फास्ट फूड + टोकन", b)
        # 🍬 मिठाई काउंटर: डिफ़ॉल्ट सूची, बाकी मिठाई ग्रिड में नहीं, खोज में काउंटर वाली ऊपर, किलो पर मात्रा-खिड़की
        await pg.evaluate("""(()=>{[['ms-jalebi','Crispy Jalebi','कुरकुरी जलेबी',200],['ms-kaju-katli','Shahi Kaju Katli','काजू कतली',840],['ms-kaju-roll','Kaju Roll','काजू रोल',940],['ms-rasmalai','Kesar Rasmalai','रसमलाई',520],['t-white','WHITE BARFI','सफेद बर्फी',400]]
          .forEach(([id,name,hi,sale])=>{if(!item(id))S.items.push({id,name,hi,cat:'mithai',sub:'mithai',unit:'kg',sale,active:true})});
          if(!item('ff-kachori'))S.items.push({id:'ff-kachori',name:'Marwari Kachori',cat:'fast',sub:'nashta',unit:'pc',sale:25,active:true});SFF.saveCtr&&delete S.settings.counter})()""")
        ids = await pg.evaluate("SFF.ctrIds()")
        assert ids.index("ff-kachori") < ids.index("ms-jalebi") and "t-white" in ids and "ms-kaju-katli" in ids and "ms-kaju-roll" not in ids, ids
        await pg.evaluate("S.cat='all';S.q='';renderBill()"); g = await pg.evaluate("billList().list.map(i=>i.id)")
        assert "ms-kaju-roll" not in g and "ms-kaju-katli" in g, "grid"
        await pg.evaluate("S.q='kaju';renderBill()"); g = await pg.evaluate("billList().list.map(i=>i.id)")
        assert g.index("ms-kaju-katli") < g.index("ms-kaju-roll"), g
        await pg.evaluate("S.q='';clearSearch();renderBill()")
        await pg.click("#mtBtn"); await pg.wait_for_timeout(400)
        assert await pg.locator("#mtSec").count() == 1 and await pg.locator(".mt-b").count() >= 5
        await pg.screenshot(path=f"{SHOTS}/2b-mithai.png")
        await pg.click('[data-mtadd="ff-kachori"]'); await pg.wait_for_timeout(150)
        assert ["ff-kachori", 1] in await pg.evaluate("S.cart.map(l=>[l.id,l.qty])")
        await pg.click('[data-mtadd="ms-rasmalai"]'); await pg.wait_for_timeout(300)
        assert await pg.locator("#qIn").count() == 1, "किलो पर मात्रा-खिड़की"
        await pg.evaluate("closeSheet();S.cart=[];renderCart&&renderCart()")
        # मालिक: काउंटर बदलें — हटाएँ / जोड़ें
        await pg.evaluate("S.isOwner=true;S.uid='own'"); await pg.click("#mtBtn"); await pg.wait_for_timeout(300)
        await pg.click("[data-mtedit]"); await pg.wait_for_timeout(100)
        await pg.click('[data-mtrm="ms-jalebi"]'); await pg.wait_for_timeout(100)
        await pg.fill("#mtQ", "kaju roll"); await pg.wait_for_timeout(150)
        await pg.click('[data-mtput="ms-kaju-roll"]'); await pg.wait_for_timeout(600)
        c = await pg.evaluate("S.settings.counter"); assert "ms-jalebi" not in c and "ms-kaju-roll" in c, c
        await pg.screenshot(path=f"{SHOTS}/2c-mithai-edit.png")
        await pg.click(".ff-sh .x[data-close]"); await pg.wait_for_timeout(150); assert await pg.locator(".ff-sh").count() == 0
        await pg.evaluate("S.isOwner=false;S.uid='u2'")
        print("✓ मिठाई काउंटर")

        # 🧾 3. 7 पर्ची डिज़ाइन + 7 टोकन डिज़ाइन — हर एक बने, 384 चौड़ा, टोकन साथ
        r = await pg.evaluate("""(()=>{const {b,o}=SRc.slimSample(true);const out={};
          SRc.SLIM_THEMES.forEach(([k])=>{const c=SRc.slim(b,SRc.slimOpts(b,o),384,{...SRc.slimCfg(),theme:k});out[k]=[c.width,c.height]});
          SRc.TOK_THEMES.forEach(([k])=>{const c=SRc.kot(b,o,384,k);out['t-'+k]=c?[c.width,c.height]:null});
          const full=SE.receiptCanvas(b,{...SRc.slimOpts(b,o),kot:true},384),noK=SE.receiptCanvas(b,SRc.slimOpts(b,o),384);out.stack=[full.height,noK.height];return out})()""")
        assert len(r) == 17 and all(v and v[0] == 384 and v[1] > 150 for k, v in r.items() if k != "stack"), r
        assert r["stack"][0] > r["stack"][1] + 150, r["stack"]
        assert r["mini"][1] < r["classic"][1] and r["bigqr"][1] > r["mini"][1], r
        # हर डिज़ाइन की तस्वीर
        for k in ["classic", "bold", "vip", "mart"]:
            await pg.evaluate(f"""(()=>{{const {{b,o}}=SRc.slimSample(true);const c=SE.receiptCanvas(b,{{...SRc.slimOpts(b,o),kot:true}},384);const s=SRc.slimCfg();
              const c2=SRc.slim(b,SRc.slimOpts(b,o),384,{{...s,theme:'{k}'}});c2.id='shot';c2.style.cssText='position:fixed;left:0;top:0;z-index:99999;border:1px solid #000';document.body.appendChild(c2)}})()""")
            await pg.locator("#shot").screenshot(path=f"{SHOTS}/3-slim-{k}.png"); await pg.evaluate("document.getElementById('shot').remove()")
        for k in ["hi", "box", "ticket", "band", "vip"]:
            await pg.evaluate(f"""(()=>{{const {{b,o}}=SRc.slimSample(true);const c=SRc.kot(b,o,384,'{k}');c.id='shot';c.style.cssText='position:fixed;left:0;top:0;z-index:99999;border:1px solid #000';document.body.appendChild(c)}})()""")
            await pg.locator("#shot").screenshot(path=f"{SHOTS}/4-tok-{k}.png"); await pg.evaluate("document.getElementById('shot').remove()")
        # मालिक का सेटिंग कार्ड: चुनें → settings में
        await pg.evaluate("S.isOwner=true;S.uid='own'")
        await pg.evaluate("(()=>{const d=document.createElement('div');d.id='tmpSet';d.innerHTML=SRc.slimSettingsHTML();document.body.prepend(d)})()"); await pg.wait_for_timeout(300)
        assert await pg.locator("#tmpSet [data-slth]").count() == 7 and await pg.locator("#tmpSet [data-sltok]").count() == 9
        # 🧹 14-12 सफ़ाई 18: सामने 2-2 (+ चुना हुआ), बाकी "➕ और डिज़ाइन" में — सब DOM में, छपाई वही
        sv = await pg.evaluate("(()=>{const c=SRc.slimCfg(),top=s=>[...document.querySelectorAll('#tmpSet [data-slpane=\"'+s+'\"] > .sl2-grid .sl2-c')].map(b=>b.dataset.slth||b.dataset.sltok);return {b:top('bill'),t:top('tok'),th:c.theme,tk:SRc.tokTheme(),more:document.querySelectorAll('#tmpSet details.sl2-more').length}})()")
        assert sv["more"] == 2 and set(["classic", "mini"]) <= set(sv["b"]) and sv["th"] in sv["b"] and len(sv["b"]) <= 3, sv
        assert set(["txt", "box"]) <= set(sv["t"]) and sv["tk"] in sv["t"] and len(sv["t"]) <= 3, sv
        await pg.evaluate("document.querySelectorAll('#tmpSet details.sl2-more').forEach(d=>d.open=true)")
        await pg.click('#tmpSet [data-slth="vip"]'); await pg.click('#tmpSet [data-sltab="tok"]'); await pg.click('#tmpSet [data-sltok="ticket"]'); await pg.wait_for_timeout(700)
        # 🎟️ 02-12: टोकन के बटन + "बिल + टोकन" झलक; 📄 2 इंच चालान + उसके बटन
        assert await pg.locator("#tmpSet [data-tkshow]").count() == 8 and await pg.evaluate("document.getElementById('slTkPrev').height") > 600
        h1 = await pg.evaluate("document.getElementById('slTkPrev').height")
        await pg.click('#tmpSet label:has([data-tkshow="plates"])'); await pg.wait_for_timeout(300)
        assert await pg.evaluate("SRc.slimCfg().tk.plates") == 0 and await pg.evaluate("document.getElementById('slTkPrev').height") < h1
        await pg.locator("#tmpSet").screenshot(path=f"{SHOTS}/5-token-tab.png")
        await pg.click('#tmpSet [data-sltab="ch"]'); await pg.wait_for_timeout(300)
        assert await pg.locator("#tmpSet [data-chshow]").count() == 9 and await pg.evaluate("document.getElementById('slChPrev').height") > 300
        c1 = await pg.evaluate("document.getElementById('slChPrev').height")
        await pg.click('#tmpSet label:has([data-chshow="sign"])'); await pg.wait_for_timeout(300)
        assert await pg.evaluate("SRc.slimCfg().ch.sign") == 0 and await pg.evaluate("document.getElementById('slChPrev').height") < c1
        ch = await pg.evaluate("(()=>{const {b,o}=SRc.chSample();const c=SE.receiptCanvas(b,{...o,slim:true},384),f=SE.receiptCanvas(b,o,384);return [c.width,c.height>200,c.height!==f.height]})()")
        assert ch[0] == 384 and ch[1] and ch[2], ch
        await pg.locator("#tmpSet").screenshot(path=f"{SHOTS}/5-challan-tab.png")
        await pg.click('#tmpSet [data-sltab="bill"]'); await pg.wait_for_timeout(200)
        assert await pg.locator("#tmpSet [data-slshow]").count() == 14
        sc = await pg.evaluate("SRc.slimCfg()"); assert sc["theme"] == "vip" and sc["tok2"] == "ticket", sc
        await pg.locator("#tmpSet").screenshot(path=f"{SHOTS}/5-design-card.png"); await pg.evaluate("document.getElementById('tmpSet').remove()")
        print("✓ 7+7 डिज़ाइन")

        # 🖨️ 4. प्रिंटर-शीट (साथी) + टेस्ट पर्ची
        await pg.evaluate("S.isOwner=false;prnGo()"); await pg.wait_for_timeout(400)
        assert await pg.locator(".prn-sh [data-prntest2]").count() == 1 and await pg.evaluate("document.getElementById('slimPrev2').height") > 600
        await pg.evaluate("window._n=0;SE._printReceipt=async(b,o)=>{window._n++;window._o=!!o.kot;return 'bt'};0")
        await pg.click(".prn-sh [data-prntest2]"); await pg.wait_for_timeout(300)
        assert await pg.evaluate("[window._n,window._o]") == [1, True]
        await pg.screenshot(path=f"{SHOTS}/6-prn-sheet.png")
        # फास्ट फूड बारकोड कैनवस
        h = await pg.evaluate("(()=>{" + HALF + ";return SFF.codesCanvas().height})()"); assert h > 400, h
        print("✓ प्रिंटर-शीट + बारकोड")
        assert not errs, errs
        # 🎟️ 07-12 पक्का नियम: टोकन सिर्फ़ डोसा-पॉइंट मेन्यू पर; दुकान का नाश्ता (कचौरी) नहीं — जब तक मालिक 🎟️ में चालू न करें
        kz = await pg.evaluate("""()=>{S.settings=S.settings||{};S.settings.kotSel={};
          const x={id:'ff-new-test',name:'MARWARI KACHORI',cat:'fast',unit:'pc',sale:25,active:true};S.items.push(x);
          const r=[SFF.isKot({id:x.id}),SFF.isKot({id:'ff-dosa-masala'}),SFF.isKot({id:'ff-chowmein-h'}),billSeg({id:x.id})];
          S.settings.kotSel={'ff-new-test':1,'ff-dosa-masala':0};r.push(SFF.isKot({id:x.id}),SFF.isKot({id:'ff-dosa-masala'}));
          S.settings.kotSel={};return r}""")
        print("kot rule", kz); assert kz == [False, True, True, "ff", True, False], kz
        # मालिक: ⚡ शीट → 🎟️ टोकन → कचौरी पर टैप = चालू, टाइल/सूची में 🎟️ निशान
        await pg.evaluate("S.isOwner=true;S.uid='own';SFF.sheet()"); await pg.wait_for_timeout(300)
        assert await pg.locator("#ffBody .ff-kt").count() > 0, "मेन्यू टाइल पर 🎟️ निशान"
        await pg.click("[data-ffkot]"); await pg.wait_for_timeout(200)
        assert await pg.locator("[data-kott='ff-new-test']").count() == 1, "चुनने की सूची में कचौरी"
        assert await pg.get_attribute("[data-kott='ff-new-test']", "aria-checked") == "false"
        await pg.click("[data-kott='ff-new-test']"); await pg.wait_for_timeout(300)
        assert await pg.get_attribute("[data-kott='ff-new-test']", "aria-checked") == "true"
        assert await pg.evaluate("SFF.isKot({id:'ff-new-test'})&&S.settings.kotSel['ff-new-test']===1")
        await pg.evaluate("S.isOwner=false"); await pg.evaluate("SFF.sheet();SFF.kotMode=true;SFF.redraw()")
        assert await pg.locator("[data-kott]").count() == 0 and await pg.locator(".kt-r[disabled]").count() > 0, "साथी बदल नहीं सकते"
        await pg.evaluate("S.items=S.items.filter(i=>i.id!=='ff-new-test');S.settings.kotSel={};closeSheet()")
        assert not errs, errs
        print("✓ 🎟️ टोकन का चुनाव")
        # 🎯 08-12: फास्ट फूड / मिठाई-काउंटर की आज की बिक्री बनाम ₹10,000 लक्ष्य + कल इसी समय से तुलना (साथी को भी)
        g = await pg.evaluate("""()=>{const mt=SFF.ctrIds()[0],d=today(),now=Date.now();
          S.dayBills=[{no:'G1',date:d,ts:now-60000,tok:7,lines:[{id:'ff-dosa-masala',amt:2500,qty:25},{id:mt,amt:1500,qty:3},{id:'zz-kirana',amt:999,qty:1}]},
                      {no:'G2',date:d,ts:now,cancelled:true,lines:[{id:'ff-dosa-masala',amt:9999,qty:1}]}];
          localStorage.removeItem('se_tok_'+d);SFF.yday=[[0,4000,500],[1439,3000,300]];S.isOwner=false;const h=SFF.stripHTML('ff'),m=SFF.stripHTML('mt'),T=SFF.segSum(SFF.segToday());
          return [T.ff,T.mt,h.includes('₹2,500'),h.includes('25%'),h.includes('▼ ₹1,500'),h.includes('<b>#8</b>'),m.includes('▲ ₹1,000'),m.includes('🎟️'),h.includes('data-sgedit')]}""")
        print("goal", g); assert g == [2500, 1500, True, True, True, True, True, False, False], g
        await pg.evaluate("S.isOwner=true;SFF.sheet()"); await pg.wait_for_timeout(300)
        assert await pg.locator("#ffGoal.sgs").count() == 1 and await pg.locator("#mtSec + #mtGoal").count() == 1, "⚡ में पट्टी, 🍬 मिठाई में अपनी पट्टी"
        assert await pg.locator(".ff-stat").count() == 0, "पुरानी दोहराई पट्टी हटी"
        await pg.click("#ffGoal [data-sgedit]"); await pg.fill("#sgF","12000"); await pg.click("[data-sggsave]"); await pg.wait_for_timeout(200)
        assert await pg.evaluate("SFF.goal().ff===12000"), "मालिक लक्ष्य बदल सके"
        await pg.screenshot(path=f"{SHOTS}/ff-goal.png"); await pg.evaluate("S.settings.segGoal=null;S.dayBills=[];closeSheet()")
        assert not errs, errs
        print("✓ 🎯 बिक्री-लक्ष्य")
        print("✅ फास्ट फूड + बिल नंबर टेस्ट पास")


asyncio.run(main())
