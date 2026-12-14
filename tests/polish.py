"""✨ 04-12 पूरा सुधार (se-polish.js + मुनाफ़ा/नाम/स्टॉक सुधार) — python3 tests/polish.py www <shots>
जाँच: टैब (सिर्फ़ चुने का नाम) · बिलिंग पर एक स्कैन बटन · मोबाइल/नाम का लिखा पूरा · 🔒 सिर्फ़ असली कोड वाले नाम पर ·
ट्रे अँधेरी थीम में पढ़ने लायक · खरीद भाव न हो तो मुनाफ़ा ₹0 (बिक्री नहीं) · सेटिंग में एक शीर्षक · UPI अलग पंक्तियाँ ·
कम स्टॉक पहले 8 · 360px पर दाएँ-बाएँ खिसकन नहीं · कोई JS गलती नहीं"""
import asyncio, os, sys, threading, http.server, functools, json, base64
import cv2, numpy as np
from playwright.async_api import async_playwright
WWW = os.path.abspath(sys.argv[1]); SH = sys.argv[2] if len(sys.argv) > 2 else "/tmp/shots"; os.makedirs(SH, exist_ok=True)
H = os.path.dirname(os.path.abspath(__file__)); MOCK = open(H + "/mock-firebase.js", encoding="utf8").read()
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 8823), functools.partial(http.server.SimpleHTTPRequestHandler, directory=WWW))
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv.RequestHandlerClass = functools.partial(Q, directory=WWW)
threading.Thread(target=srv.serve_forever, daemon=True).start()
CFG = """window.SE_CONFIG={firebase:{apiKey:"TEST",projectId:"t"},ownerHash:"465bf0ff70fca5f4025f1dab7dd7a1ad8298b39f1635f64b0ad3cfa0bb78c334",ownerName:"विक्रम जी",updateUrl:""};"""
def ok(c, m):
    if not c: print("❌", m); sys.exit(1)
    print("✓", m)
LUM = """(c)=>{let m=c.replace(/^color\\(srgb/,'').match(/[\\d.]+/g).map(Number);if(c.startsWith('color('))m=m.map(v=>v*255);const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(m[0])+.7152*f(m[1])+.0722*f(m[2])}"""
async def main():
    errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for theme in ("light", "dark"):
            ctx = await b.new_context(viewport={"width": 360, "height": 780}, service_workers="block", color_scheme=theme)
            pg = await ctx.new_page()
            pg.on("pageerror", lambda e: errs.append(str(e)))
            await pg.add_init_script("window.__MOCK__={};window.__SET_FLAT__=false;window.__USERS__=%s;localStorage.clear();" % json.dumps({"sabziexpress3600@gmail.com": {"uid": "own", "pw": "secret123"}}))
            await pg.add_init_script("/* 🌙 रात 10 बजे का अपने-आप सार-पॉपअप जाँच के बटन न ढके (टेस्ट रात में भी चलें) */try{const d=new Date(),t=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');localStorage.setItem('se_night',t);localStorage.setItem('se_night_st',t)}catch(e){}")
            await pg.route("**/lib/vendor.js", lambda r: r.fulfill(body=MOCK, content_type="application/javascript"))
            await pg.route("**/config.js", lambda r: r.fulfill(body=CFG, content_type="application/javascript"))
            await pg.route("**/migrate.json", lambda r: r.fulfill(body=open(H + "/fixture-migrate.json", encoding="utf8").read(), content_type="application/json"))
            await pg.route("**/data/items/index.json*", lambda r: r.fulfill(body="[]", content_type="application/json"))
            await pg.route("https://**", lambda r: r.fulfill(status=204, body=b""))
            await pg.goto("http://127.0.0.1:8823/index.html"); await pg.wait_for_selector("#lock:not([hidden])")
            await pg.click('[data-lg="to-owner"]'); await pg.fill("#lgEmail", "sabziexpress3600@gmail.com"); await pg.fill("#lgPass", "secret123")
            await pg.click('[data-lg="owner-go"]'); await pg.wait_for_selector("#lock", state="hidden"); await pg.wait_for_timeout(500)
            await pg.evaluate("S.tab='set';showTab()"); await pg.wait_for_timeout(300)
            await pg.evaluate("document.querySelector('[data-migrate]').click()"); await pg.wait_for_timeout(2500)
            await pg.evaluate("S.tab='bill';showTab()"); await pg.wait_for_timeout(400)
            r = await pg.evaluate("""()=>{const v=e=>e&&e.getBoundingClientRect().width>0&&getComputedStyle(e).display!=='none';
              const tabs=[...document.querySelectorAll('#tabs [data-tab]')];
              return {sel:tabs.filter(t=>t.getAttribute('aria-selected')==='true').every(t=>v(t.querySelector('.tn'))),
                other:tabs.filter(t=>t.getAttribute('aria-selected')!=='true').every(t=>v(t.querySelector('.tn'))&&t.getAttribute('aria-label')),
                lg:v(document.getElementById('lgBtn')),ph:(document.getElementById('custPh')||document.querySelector('#btabs [data-sbbjp]')).getBoundingClientRect().width,nm:(document.getElementById('custNm')||(document.querySelector('#btabs [data-sbbsx]')||document.querySelector('#btabs [data-sbbjp]'))).getBoundingClientRect().width,
                wide:document.documentElement.scrollWidth<=innerWidth+1,css:!!document.getElementById('spl-css'),tab:document.documentElement.dataset.tab}}""")
            ok(r["sel"] and r["other"], f"[{theme}] टैब: हर टैब पर चिह्न + नाम (04-12 दोपहर)")
            ok(not r["lg"] and r["tab"] == "bill", f"[{theme}] स्कैनर-लोगो छिपा, टैब को जगह")
            ok(r["ph"] >= 42 and r["nm"] >= 30, f"[{theme}] (06-12: 💲भाव/📍रैक बटन) पढ़ने लायक {r['ph']:.0f}/{r['nm']:.0f}px")
            ok(r["wide"] and r["css"], f"[{theme}] 360px पर खिसकन नहीं")
            # 🔍 खोज-पॉपअप: छोटे फोन पर 3 कॉलम (>400px पर 4) छोटी टाइलें, VIP पट्टी छिपी; खोज हटाते ही वापस
            await pg.fill("#q", "bikaji"); await pg.wait_for_timeout(400)
            sq = await pg.evaluate("""()=>{const g=document.getElementById('grid');return [document.documentElement.classList.contains('spl-q'),getComputedStyle(g).gridTemplateColumns.split(' ').length,getComputedStyle(document.getElementById('modes')).display,document.querySelector('#grid .card .tile').getBoundingClientRect().height]}""")
            ok(sq[0] and sq[1] == 3 and sq[2] == "none" and sq[3] <= 76, f"[{theme}] खोज-पॉपअप: 360px पर 3 कॉलम (12-12: −/＋ अंदर, बड़ी फोटो), छोटी टाइल {sq}")
            await pg.click('#grid [data-item="k1001"] .tile'); await pg.wait_for_timeout(300)
            ok(await pg.evaluate("S.cart.some(l=>l.id==='k1001')"), f"[{theme}] खोज-पॉपअप में दबाते ही बिल में")
            await pg.evaluate("S.cart=[];refreshAfterCart()")
            await pg.fill("#q", ""); await pg.wait_for_timeout(300)
            ok(not await pg.evaluate("document.documentElement.classList.contains('spl-q')"), f"[{theme}] खोज हटाई = पुरानी जाली")
            # "क्या आपका मतलब…" — गलत लिखा (bikjai) तो BIKAJI सुझाव, दबाते ही वही खोज
            await pg.fill("#q", "bikjai"); await pg.wait_for_timeout(500)
            sg = await pg.evaluate("[...document.querySelectorAll('.spl-sug [data-splq]')].map(b=>b.textContent)")
            ok(any("BIKAJI" in x for x in sg), f"[{theme}] सुझाव: {sg[:3]}")
            await pg.click(".spl-sug [data-splq]"); await pg.wait_for_timeout(400)
            ok(await pg.evaluate("document.querySelectorAll('#grid [data-item]').length>0"), f"[{theme}] सुझाव दबाया = नतीजे")
            await pg.fill("#q", ""); await pg.wait_for_timeout(300)
            # फास्ट फूड शीट: ₹0 वाली पट्टी छिपी
            await pg.evaluate("SFF.sheet()"); await pg.wait_for_timeout(500)
            ok(await pg.evaluate("(()=>{const e=document.querySelector('.ff-stat');return !e||getComputedStyle(e).display==='none'})()"), f"[{theme}] फास्ट फूड: ₹0 पट्टी छिपी")
            await pg.evaluate("closeSheet()"); await pg.wait_for_timeout(300)
            if theme == "light":
                # 🖨️ मज़बूत QR: H स्तर, पूरे पिक्सल; बीच से आड़ी पट्टियाँ कटें (प्रिंटर की गलती जैसा) तब भी पढ़ा जाए
                q = await pg.evaluate("""()=>{const c=SF.qrCanvas(134,'L04-7');if(!c)return null;const W=384,s=SE.qrFit(c,Math.round(W*.66));const o=document.createElement('canvas');o.width=W;o.height=s+40;const x=o.getContext('2d');
                  x.fillStyle='#fff';x.fillRect(0,0,W,o.height);x.imageSmoothingEnabled=false;x.drawImage(c,(W-s)/2,20,s,s);const m=s/c.width;
                  x.fillStyle='#fff';[0.47,0.63].forEach(f=>x.fillRect(0,20+Math.round(s*f),W,Math.round(m*1.2)));
                  return {crisp:c.dataset.crisp,mods:+c.dataset.mods,s,m,text:c.dataset.text,png:o.toDataURL('image/png').split(',')[1]}}""")
                ok(q and q["crisp"] == "1" and q["s"] % (q["mods"] + 8) == 0, f"QR साफ़ पिक्सल में, नाप पूरा गुणज ({q and q['mods']} मॉड्यूल, {q and q['m']}px/मॉड्यूल)")
                g = cv2.imdecode(np.frombuffer(base64.b64decode(q["png"]), np.uint8), cv2.IMREAD_GRAYSCALE)
                g = cv2.resize(g, None, fx=2, fy=2, interpolation=cv2.INTER_NEAREST)
                v, _, _ = cv2.QRCodeDetector().detectAndDecode(g)
                ok(v == q["text"] and "am=134.00" in v and "Bill%20L04-7" in v, f"कटा QR भी पढ़ा गया: {v[:60]}")
                pc = await pg.evaluate("[SE.prnPace(),(SE._rawPrint||SE.rawPrint._orig||SE.rawPrint).toString().includes('chunk,delay')]")
                ok(pc[0] == [128, 25] and pc[1], f"छपाई धीमी-पक्की (टुकड़ा 128 B, विराम 25 ms): {pc}")
                # ⚡ तेज़ पर्ची: प्रिंटर के अक्षर — बिल का डेटा छोटा, टोकन अलग काम, बंद करो तो पुराना तरीका
                fp = await pg.evaluate("""async()=>{const {b,o}=SRc.slimSample(true);const o2={...SRc.slimOpts(b,o),kot:true};b.no='FP-'+Date.now();
                  const calls=[];const keep={rp:SE.rawPrint,cd:SE.canDirect};SE.rawPrint=async(a,d)=>{calls.push(atob(d))};SE.canDirect=()=>true;localStorage.setItem('se_prn','AA:BB');localStorage.setItem('se_prn_t','escpos');
                  try{await SE.printReceipt(b,o2)}catch(e){calls.push('ERR '+(e.message||e.msg))}
                  localStorage.setItem('se_fastprn','0');b.no=b.no+'x';const c2=[];SE.rawPrint=async(a,d)=>{c2.push(atob(d).length)};try{await SE.printReceipt(b,o2)}catch(e){}localStorage.removeItem('se_fastprn');
                  SE.rawPrint=keep.rp;SE.canDirect=keep.cd;localStorage.removeItem('se_prn');localStorage.removeItem('se_prn_t');
                  const raster=SE.receiptCanvas(b,{...o2,kot:false});return {n:calls.length,bill:calls[0]?(calls[0].indexOf('KITCHEN TOKEN')>0?calls[0].indexOf('KITCHEN TOKEN'):calls[0].length):0,/* 09-12: टोकन उसी काम में — तुलना सिर्फ़ बिल वाले हिस्से की */txt:(calls[0]||'').replace(/[^\\x20-\\x7e]/g,' '),old:c2,raster:Math.round(raster.width*raster.height/8)}}""")
                ok(fp["n"] == 1 and "KITCHEN TOKEN" in fp["txt"] and "TOTAL Rs.420" in fp["txt"] and "177 MH CANTEEN" in fp["txt"] and "CHOWMEIN" in fp["txt"], f"तेज़ पर्ची: बिल + टोकन एक ही काम (09-12 नियम 15), लिखा सही ({fp['n']})")
                ok(fp["bill"] < fp["raster"] * 0.4, f"तेज़ पर्ची का डेटा {fp['bill']} B बनाम तस्वीर {fp['raster']} B")
                ok(len(fp["old"]) == 1, f"तेज़ पर्ची बंद = पुरानी तस्वीर वाली छपाई {fp['old']}")
            # 🔒 सिर्फ़ असली कोड वाले नाम पर; नाम CAPITAL
            n = await pg.evaluate("[appNm({id:'k1009',name:'LAYS WAVY C&O 25',realName:'Lays Wavy C&O 25'}),appNm({id:'zz',name:'PAV BHAJI',realName:'Pav Bhaji (1 Plate, 2 Pav)'}),(S.items.push({id:'tb1',name:'GOLD FLAKE KINGS',sub:'tob'}),appNm({id:'tb1',name:'Misc Item 7',realName:'Gold Flake Kings'}))]")
            ok(n[0] == "LAYS WAVY C&O 25" and n[1] == "PAV BHAJI (1 PLATE, 2 PAV)" and n[2].endswith("🔒") and "GOLD" in n[2], f"[{theme}] 🔒 सिर्फ़ तम्बाकू पर, पूरा नाम CAPITAL: {n}")
            await pg.evaluate("S.items=S.items.filter(i=>i.id!=='tb1')")
            # ट्रे पढ़ने लायक
            for c in ["8908013982899", "8901491981682"]:
                await pg.evaluate(f"handleScan('{c}')"); await pg.wait_for_timeout(150)
            await pg.wait_for_timeout(2000)  # .hl की चमक (1.6s) खत्म होने दें
            cr = await pg.evaluate("""()=>{const L=%s;const rows=[...document.querySelectorAll('#ctray .ctr')];return rows.map(r=>{const b=r.querySelector('.ctn b');const fg=L(getComputedStyle(b).color),bg=L(getComputedStyle(r).backgroundColor.startsWith('rgba(0, 0, 0, 0)')?getComputedStyle(document.querySelector('#ctray')).backgroundColor:getComputedStyle(r).backgroundColor);return +((Math.max(fg,bg)+.05)/(Math.min(fg,bg)+.05)).toFixed(1)})}""" % LUM)
            ok(cr and min(cr) >= 4.5, f"[{theme}] ट्रे का लिखा साफ़ (contrast {cr})")
            th = await pg.evaluate("[...document.querySelectorAll('#ctray .ctr .cti')].map(e=>Math.round(e.getBoundingClientRect().height))")
            ok(th and max(th) <= 58, f"[{theme}] ट्रे छोटी: फोटो {th}px")
            await pg.evaluate("window.dispatchEvent(new Event('scroll'))"); await pg.wait_for_timeout(250)
            col = await pg.evaluate("document.querySelector('#ctray .ctl').getBoundingClientRect().height")
            await pg.wait_for_timeout(900)
            back = await pg.evaluate("document.querySelector('#ctray .ctl').getBoundingClientRect().height")
            ok(col < 5 and back > 40, f"[{theme}] स्क्रॉल पर ट्रे सिमटे ({col:.0f}px) और लौटे ({back:.0f}px)")
            # मुनाफ़ा: खरीद भाव न हो तो बिक्री मुनाफ़ा नहीं
            pr = await pg.evaluate("""()=>{const b={no:'T1',total:100,lines:[{id:'zz-nocost',name:'X',qty:1,rate:100,amt:100}],pay:{cash:100}};
              const x=SF.billProfit(b);const save=S.dayBills;S.dayBills=[b];const d=document.createElement('div');d.innerHTML=SA.dashHTML();S.dayBills=save;
              const k=[...d.querySelectorAll('.dk>div')].find(e=>/मुनाफ़ा/.test(e.textContent));return [x.p,x.missAmt,k?k.querySelector('b').textContent:'?']}""")
            ok(pr[0] == 0 and pr[1] == 100 and pr[2].replace(",", "") in ("₹0", "₹0.00"), f"[{theme}] खरीद भाव नहीं → मुनाफ़ा ₹0 (बिक्री नहीं) {pr}")
            # स्टॉक: कम स्टॉक पहले 8
            await pg.evaluate("S.tab='stock';showTab()"); await pg.wait_for_timeout(400)
            st = await pg.evaluate("(()=>{const d=document.querySelector('#p-stock details.spl-more');return [!!d,d?d.querySelectorAll('.li').length:0]})()")
            ok(st[0] and st[1] > 0, f"[{theme}] कम स्टॉक: पहले 8, बाकी 'देखें' में ({st[1]})")
            # सेटिंग: एक शीर्षक, UPI अलग पंक्तियाँ
            await pg.evaluate("S.tab='set';showTab();SMN.openSet('shop')"); await pg.wait_for_timeout(400)
            s = await pg.evaluate("""()=>{const h=document.querySelector('#p-set h2.sec[data-smn]');const l=document.querySelector('#p-set .lock>div');return [!h||getComputedStyle(h).display==='none',l?getComputedStyle(l).flexDirection:'?',getComputedStyle(document.querySelector('#s-insts')).fontFamily.includes('mono')]}""")
            ok(s[0] and s[1] == "column" and not s[2], f"[{theme}] सेटिंग: एक शीर्षक · UPI अलग पंक्तियाँ · सादे अक्षर {s}")
            # 🔔 04-12 शाम: बाकी बिल 5 मिनट बिलिंग में, फिर 👤 गोले में · 🧰 औज़ार शीट में
            await pg.evaluate("""S.toolsOpen=false;S.tab='bill';showTab();S.dayBills=(S.dayBills||[]).concat([
              {no:'TNEW1',ts:Date.now()-60000,date:today(),settled:false,total:140,lines:[],partyName:'VIP ग्राहक'},
              {no:'TOLD1',ts:Date.now()-9*60000,date:today(),settled:false,total:90,lines:[],partyName:'VIP ग्राहक'}]);renderBill();SB.tick()""")
            await pg.wait_for_timeout(300)
            nt = await pg.evaluate("""(()=>{const p=document.querySelector('#custbox .sb-pend');return [p?p.textContent:'',document.getElementById('who').dataset.n||'',
              !!document.querySelector('#cats [data-tools]'),getComputedStyle(document.getElementById('who'),'::before').content]})()""")
            ok("TNEW1" in nt[0] and "TOLD1" not in nt[0] and nt[1] == "1" and nt[2] and "1" in nt[3], f"[{theme}] बिलिंग में सिर्फ़ नया बाकी बिल · गोले पर 1 · 🧰 औज़ार पट्टी में पहले जैसा {nt}")
            await pg.screenshot(path=f"{SH}/polish-badge-{theme}.png", clip={"x":240,"y":0,"width":120,"height":60})
            await pg.click("#who"); await pg.wait_for_timeout(300)
            ws = await pg.evaluate("(()=>{const w=document.querySelector('#sheet .sb-who');return [w?w.textContent:'',!!document.querySelector('#sheet [data-sbopen=\"TOLD1\"]')]})()")
            ok("सूचनाएँ" in ws[0] and ws[1], f"[{theme}] 👤 शीट: सूचनाएँ + पुराना बिल")
            await pg.screenshot(path=f"{SH}/polish-who-{theme}.png")
            await pg.evaluate("closeSheet()")
            await pg.evaluate("S.toolsOpen=false;S.dayBills=S.dayBills.filter(b=>!/^T(NEW|OLD)1$/.test(b.no));renderBill();SB.tick()")
            await pg.evaluate("S.tab='bill';showTab()"); await pg.wait_for_timeout(300)
            await pg.screenshot(path=f"{SH}/polish-{theme}.png")
            await ctx.close()
        await b.close()
    ok(not errs, "JS error नहीं " + str(errs[:2]))
    print("✅ पूरा-सुधार टेस्ट पास")
asyncio.run(main())
