"""177 MH कैंटीन — 🏠 सब काम (☰) + ⚙️ सेटिंग का साफ़ मेन्यू + ◁ वापस-बटन (se-menu.js = SMN) की जाँच (डेमो):
☰ से हर काम एक टैप (नाम + एक लाइन), खोज · सेटिंग 11,000px की जगह छोटा मेन्यू, टैप = सिर्फ़ वही हिस्सा, ‹ वापस, खोज (अंदर के शब्द भी),
कोई पुराना हिस्सा/बटन ग़ायब नहीं · साथी को मालिक वाले काम नहीं · वापस-बटन का क्रम
उपयोग: python3 tests/menu.py <www फ़ोल्डर> <स्क्रीनशॉट फ़ोल्डर>"""
import asyncio, os, sys, threading, http.server, functools
from playwright.async_api import async_playwright

WWW, SHOTS = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2])
os.makedirs(SHOTS, exist_ok=True)
H = os.path.dirname(os.path.abspath(__file__))
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 8788), functools.partial(http.server.SimpleHTTPRequestHandler, directory=WWW))
srv.RequestHandlerClass.log_message = lambda *a: None
threading.Thread(target=srv.serve_forever, daemon=True).start()
MOCK = open(os.path.join(H, "mock-firebase.js"), encoding="utf8").read()
errs = []


async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch()
        ctx = await br.new_context(viewport={"width": 400, "height": 860}, service_workers="block")
        pg = await ctx.new_page()
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.on("console", lambda m: m.type == "error" and "Failed to load resource" not in m.text and errs.append(m.text))
        await pg.add_init_script("window.__SET_FLAT__=false;window.__MOCK__={};window.__USERS__={};localStorage.clear();")
        await pg.route("**/lib/vendor.js", lambda r: r.fulfill(body=MOCK, content_type="application/javascript"))
        await pg.route("**/config.js", lambda r: r.fulfill(body="window.SE_CONFIG={};", content_type="application/javascript"))
        await pg.goto("http://127.0.0.1:8788/index.html"); await pg.wait_for_timeout(1500)
        await pg.evaluate("S.isOwner=true;S.tab='bill';showTab()"); await pg.wait_for_timeout(300)

        # ---- 🏠 सब काम ----
        assert await pg.is_visible("#smnBtn")
        await pg.click("#smnBtn"); await pg.wait_for_selector("#smnHome")
        n = await pg.locator("#hmMain .hm-t").count(); assert n >= 12, n   # 14-12 सफ़ाई: 10 बटन मिले (पहले ≥14)
        # 📍 क्या कहाँ गया — पहली बार ☰ खुलते ही सबसे ऊपर (एक बार), बिलिंग पर कुछ नहीं
        assert await pg.locator("#hmMain .smn-kkg").count() == 1 and await pg.evaluate("document.querySelector('#hmMain').firstElementChild.classList.contains('smn-kkg')")
        assert await pg.locator("#hmMain .smn-kkg .kk-r").count() >= 8 and await pg.locator("#sheet .scrim").count() == 0
        # हर टाइल पर नाम + "यह क्या करता है" वाली लाइन
        assert await pg.evaluate("[...document.querySelectorAll('#hmMain .hm-t')].every(t=>t.querySelector('b').textContent.trim()&&t.querySelector('small').textContent.trim().length>8)")
        assert await pg.evaluate("document.getElementById('hmMain').scrollWidth<=document.getElementById('hmMain').clientWidth+1")
        await pg.screenshot(path=f"{SHOTS}/m1-home.png")
        # 🧩 12-12: काम के हिसाब से घर — पैसा · निगरानी; ऑडिटर/भाव जाँच/सुधार/चार्ट-घर एक जगह; ⚠ आज ध्यान दें
        hh = await pg.evaluate("[...document.querySelectorAll('#hmMain .hm-h')].map(h=>h.textContent)")
        assert any("पैसा और गिनती" in h for h in hh) and any("निगरानी और जाँच" in h for h in hh), hh
        # 🧹 14-12 सफ़ाई: मिले बटन जाली में, पुराने बटन जाली में नहीं (पर ACTS में + खोज में)
        for k in ["xfix", "xrep", "xapp", "xlbl", "xstk", "xrack", "khula"]:
            assert await pg.locator(f'#hmMain .hm-grid [data-hmgo="{k}"]').count() >= 1, k
        for k in ["sau", "spc", "sud", "sch", "stock", "label", "rkx", "mtag", "sbc", "health"]:
            assert await pg.locator(f'#hmMain .hm-grid [data-hmgo="{k}"]').count() == 0, k
        r = await pg.evaluate("""(async()=>{const W=t=>new Promise(r=>setTimeout(r,t));const o={};
          S.presence=[{uid:'zz',name:'मुकेश',pending:2,obErr:'permission-denied',ts:Date.now()}];
          SMN.closeHome();SMN.home();await W(150);o.att=!!document.querySelector('#hmMain .smn-attn[data-hmgo="sau"]');
          o.attTxt=(document.querySelector('#hmMain .smn-attn')||{}).textContent||'';
          SMN.go('sch');await W(400);o.tab=S.tab;o.sel=S.repSel;
          S.repSel='';S.presence=[];S.tab='bill';showTab();return o})()""")
        assert r["att"] and "2 बिल अटके" in r["attTxt"] and r["tab"] == "report" and r["sel"] == "charts", r
        # 🏛️ 13-12 महा-जाँच चरण 6: मालिक का केंद्र (☰ में सबसे ऊपर, 6 खाने, घंटे-वार चार्ट, कोई नई पढ़ाई नहीं) + छिपे काम सिर्फ़ खोज में
        r = await pg.evaluate("""(async()=>{const W=t=>new Promise(r=>setTimeout(r,t));const o={};const old=S.dayBills;const t0=new Date();t0.setHours(11,5,0,0);
          S.dayBills=[{id:'h1',total:120,ts:+t0,lines:[],pay:{cash:120}},{id:'h2',total:80,ts:+t0+60000,lines:[],pay:{cash:80}},{id:'h3',total:50,ts:+t0+3*3600000,lines:[],pay:{cash:50}},{id:'h4',total:999,ts:+t0,cancelled:true,lines:[],pay:{cash:999}}];
          window.__RD__=0;const fs=window.firebase&&firebase.firestore&&firebase.firestore();
          SMN.closeHome();SMN.home();await W(150);o.row=!!document.querySelector('#hmMain .smn-hub[data-hmgo="hub"]');o.first=document.querySelector('#hmMain').firstElementChild.classList.contains('smn-hub');
          document.querySelector('#hmMain .smn-hub').click();await W(700);
          o.open=!!document.querySelector('#sheet .sheet.hub');o.home=!!document.getElementById('smnHome');
          o.tiles=[...document.querySelectorAll('#sheet .hub-t')].map(b=>b.dataset.hubgo);
          o.aaj=(document.querySelector('#sheet [data-hubgo="aaj"] b')||{}).textContent||'';o.aajS=(document.querySelector('#sheet [data-hubgo="aaj"] small')||{}).textContent||'';
          o.info=(document.getElementById('hubInfo')||{}).textContent||'';const D=SMN.hubData();o.n=D.n;o.sale=D.sale;o.h11=D.hours[11];o.h14=D.hours[14];
          const sh=document.querySelector('#sheet .sheet.hub');o.ovf=sh.scrollWidth<=sh.clientWidth+1;
          o.tileOvf=[...document.querySelectorAll('#sheet .hub-t')].every(b=>b.scrollWidth<=b.clientWidth+1);
          o.links=[...document.querySelectorAll('#sheet .hub-l [data-hubgo]')].map(b=>b.dataset.hubgo).slice(0,3);o.links2=[...document.querySelectorAll('#sheet .hub-l [data-hubgo]')].map(b=>b.dataset.hubgo).slice(3);
          document.querySelector('#sheet [data-hubgo="stock"]').click();await W(400);o.siv=!!(window.SIV&&SIV.isOpen&&SIV.isOpen());try{SIV.close&&SIV.close()}catch(e){}closeSheet();
          SMN.hub();await W(100);document.querySelector('#sheet [data-hubgo="rack"]').click();await W(300);o.spc=SPC.f;closeSheet();
          SMN.hub();await W(100);document.querySelector('#sheet .hub .x').click();await W(100);o.closed=!document.querySelector('#sheet .sheet.hub');
          /* छिपाना: ☰ में नहीं, खोज में हाँ, ACTS में रहता है */
          SMN.home();await W(120);o.hidGrid=['rkv','rki','sbcslip'].some(k=>!!document.querySelector('#hmMain [data-hmgo="'+k+'"]'));o.rkx=!!document.querySelector('#hmMain .hm-grid [data-hmgo="xrack"]');
          o.orIcon=(document.querySelector('#hmMain [data-hmgo="oreport"] i')||{textContent:'🛵'}).textContent;o.udIcon=(document.querySelector('#hmMain [data-hmgo="udhar"] i')||{}).textContent;
          const q=document.getElementById('hmQ');q.value='रैक देखें';q.dispatchEvent(new Event('input',{bubbles:true}));await W(120);o.hidSearch=!!document.querySelector('#hmMain [data-hmgo="rkv"]');
          q.value='';q.dispatchEvent(new Event('input',{bubbles:true}));SMN.closeHome();
          const dm=S.demo;S.isOwner=false;S.demo=false;SMN.home();await W(120);o.staffHub=!!document.querySelector('#hmMain .smn-hub, #hmMain [data-hmgo="hub"]');SMN.closeHome();S.isOwner=true;S.demo=dm;
          S.dayBills=old;S.tab='bill';showTab();return o})()""")
        assert r["row"] and r["first"] and r["open"] and not r["home"], r   # first = 🏛️ (📍 कार्ड एक बार दिख चुका)
        assert r["tiles"] == ["aaj", "galla", "stock", "gadbad", "mangana", "rack"], r
        assert r["n"] == 3 and r["sale"] == 250 and r["h11"] == 200 and r["h14"] == 50 and "250" in r["aaj"] and "3 बिल" in r["aajS"], r
        assert "11–12" in r["info"] and r["ovf"] and r["tileOvf"] and r["links"] == ["sch", "report", "sau"], r
        assert set(r["links2"]) <= {"sivaud", "saj"}, r   # 🧹 14-12 सफ़ाई 3: इन्वेंट्री की सेहत · आज की रिपोर्ट केंद्र में
        assert r["siv"] and r["spc"] == "norack" and r["closed"], r
        assert not r["hidGrid"] and r["hidSearch"] and r["rkx"] and r["orIcon"] == "🛵" and r["udIcon"] == "📒" and not r["staffHub"], r
        print("  ✓ 🏛️ मालिक का केंद्र (6 खाने, घंटे-वार, टैप = वही स्क्रीन) + छिपे काम सिर्फ़ खोज में")
        await pg.click("#smnBtn"); await pg.wait_for_selector("#smnHome")
        # खोज: काम + सेटिंग के हिस्से (अंदर लिखे शब्द से भी)
        await pg.fill("#hmQ", "उधार"); await pg.wait_for_timeout(150)
        assert await pg.locator('#hmMain [data-hmgo="udhar"]').count() == 1 and await pg.locator("#hmMain .hm-t").count() <= 3
        await pg.fill("#hmQ", "प्रिंटर"); await pg.wait_for_timeout(150)
        assert await pg.locator('#hmMain [data-hmset="printer"]').count() == 1 and await pg.locator('#hmMain [data-hmset="lblp"]').count() == 1
        await pg.fill("#hmQ", "GSTIN"); await pg.wait_for_timeout(150)   # सिर्फ़ बिल-डिज़ाइन के अंदर लिखा है
        assert await pg.locator('#hmMain [data-hmset="rc"]').count() == 1
        await pg.click('#hmMain [data-hmset="rc"]'); await pg.wait_for_timeout(300)
        assert await pg.evaluate("S.tab") == "set" and (await pg.evaluate("SMN.setState().cur")) == "rc" and await pg.locator("#smnHome").count() == 0
        assert await pg.is_visible("#rcDesign") and not await pg.is_visible("#slDesign")
        # टाइल = सीधा काम · 🧹 14-12: मिला बटन = छोटी चुनाव-शीट → पुरानी स्क्रीन
        await pg.click("#smnBtn"); await pg.click('#hmMain .hm-grid [data-hmgo="xstk"]'); await pg.wait_for_timeout(250)
        assert await pg.locator("#smnHome").count() == 0 and await pg.locator('#sheet .smn-pk [data-smnpk="stock"]').count() == 1
        assert await pg.locator('#sheet .smn-pk [data-smnpk="siv"]').count() == (1 if await pg.evaluate("!!window.SIV") else 0)
        await pg.screenshot(path=f"{SHOTS}/m2-pick.png")
        await pg.click('#sheet [data-smnpk="stock"]'); await pg.wait_for_timeout(300)
        assert await pg.evaluate("S.tab") == "stock" and await pg.locator("#smnHome").count() == 0 and await pg.locator("#sheet .smn-pk").count() == 0
        # हर मिला बटन: शीट में उतनी ही पंक्तियाँ जितने काम इस आदमी के; हर पुराना काम खोज में पुराने नाम से
        r = await pg.evaluate("""(async()=>{const W=t=>new Promise(r=>setTimeout(r,t));const o={bad:[],miss:[],groups:0};
          for(const a of SMN.acts().filter(a=>a.kids)){const L=SMN.kidsOf(a);o.groups++;SMN.go(a.k);await W(120);
            const rows=[...document.querySelectorAll('#sheet .smn-pk [data-smnpk]')].map(b=>b.dataset.smnpk);
            if(L.length>1&&rows.join()!==L.map(c=>c.k).join())o.bad.push([a.k,rows,L.map(c=>c.k)]);try{if(window.SIV&&SIV.close)SIV.close();if(window.SRX&&SRX.isOpen&&SRX.isOpen())SRX.close()}catch(e){}closeSheet();S.tab='bill';showTab()}
          const H=SMN.hidKeys();for(const a of SMN.acts().filter(a=>H.has(a.k))){SMN.home();const q=document.getElementById('hmQ');q.value=a.t;q.dispatchEvent(new Event('input',{bubbles:true}));await W(40);
            if(!document.querySelector('#hmMain [data-hmgo="'+a.k+'"]'))o.miss.push(a.k)}
          SMN.closeHome();return o})()""")
        assert r["groups"] >= 6 and not r["bad"] and not r["miss"], r
        print("  ✓ 🧹 सफ़ाई: मिले बटन → चुनाव-शीट, हर पुराना काम खोज में")
        # 📍 क्या कहाँ गया: दोबारा ☰ पर नहीं; खोज "क्या कहाँ गया" से शीट
        await pg.click("#smnBtn"); await pg.wait_for_timeout(100)
        assert await pg.locator("#hmMain .smn-kkg").count() == 0
        await pg.fill("#hmQ", "क्या कहाँ गया"); await pg.wait_for_timeout(150)
        await pg.click('#hmMain [data-hmgo="kkg"]'); await pg.wait_for_timeout(200)
        assert await pg.locator("#sheet .kk-r").count() >= 8
        await pg.click("#sheet .smn-pk .x"); await pg.wait_for_timeout(100)
        await pg.click("#smnBtn"); await pg.fill("#hmQ", "रैक देखें"); await pg.wait_for_timeout(150); await pg.click('#hmMain [data-hmgo="rkv"]'); await pg.wait_for_timeout(300)  # 13-12: ☰ में छिपा, खोज से
        assert await pg.evaluate("SRX.isOpen()") and (await pg.locator("#rxMain .rx-rack").count() > 5 or "नक्शा अभी नहीं बना" in await pg.inner_text("#rxMain"))
        assert await pg.evaluate("SMN.back()") == "srx" and not await pg.evaluate("SRX.isOpen()")
        # ⭐ ज़्यादा इस्तेमाल वाले ऊपर
        for _ in range(2):
            await pg.click("#smnBtn"); await pg.click('#hmMain .hm-grid [data-hmgo="udhar"]'); await pg.wait_for_timeout(150)
        await pg.click("#smnBtn"); await pg.click('#hmMain .hm-grid [data-hmgo="xstk"]'); await pg.wait_for_timeout(150); await pg.click('#sheet [data-smnpk="stock"]'); await pg.wait_for_timeout(150)
        await pg.click("#smnBtn"); await pg.wait_for_timeout(150)
        assert "ज़्यादा यही करते हैं" in await pg.inner_text("#hmMain")
        await pg.click("[data-hmclose]")

        # ---- ⚙️ सेटिंग मेन्यू ----
        await pg.evaluate("S.tab='set';showTab()"); await pg.wait_for_timeout(1500)
        st = await pg.evaluate("SMN.setState()")
        for k in ["items", "new", "photo", "sbc", "rack", "plog", "shop", "staff", "online", "printer", "rc", "lblp", "sl", "upd", "bk", "skj", "ai", "old", "zero"]:
            assert k in st["keys"], (k, st["keys"])
        assert st["cur"] == "" and await pg.locator("#p-set .smn-row").count() == len(st["keys"])
        h = await pg.evaluate("document.documentElement.scrollHeight"); assert h < 2400, h   # पहले ~11,700px
        assert await pg.evaluate("[...document.querySelectorAll('#p-set > [data-smn]')].every(e=>e.offsetParent===null)"), "मेन्यू में कोई हिस्सा खुला नहीं"
        assert "undefined" not in await pg.inner_text("#p-set .smn")
        # 🧹 14-12 सफ़ाई 11-12: खरीद-जाँच नीचे "🗃️ पुराना तरीका" में (हटी नहीं)
        assert await pg.evaluate("(()=>{const h=[...document.querySelectorAll('#p-set .smn-gh')];const o=h.find(x=>x.textContent.includes('पुराना तरीका'));return !!o&&o===h[h.length-1]&&!!o.nextElementSibling.querySelector('[data-smnopen=\"skj\"]')})()")
        await pg.screenshot(path=f"{SHOTS}/m3-set.png")
        # हर हिस्सा खुले, सिर्फ़ वही दिखे, ‹ से वापस — और किसी हिस्से का कोई बटन/खाना ग़ायब नहीं
        tot = await pg.evaluate("[...document.querySelectorAll('#p-set > [data-smn]:not(.snav)')].reduce((a,e)=>a+e.querySelectorAll('button,input,select').length,0)")
        seen = 0
        for k in st["keys"]:
            await pg.click(f'[data-smnopen="{k}"]'); await pg.wait_for_timeout(60)
            vis = await pg.evaluate("[...document.querySelectorAll('#p-set > [data-smn]')].filter(e=>!e.classList.contains('smn-h')).map(e=>e.dataset.smn)")
            assert vis and set(vis) == {k}, (k, vis)
            assert await pg.is_visible("#p-set .smn-bar [data-smnback]") and await pg.locator("#p-set > .smn").count() == 0
            seen += await pg.evaluate("[...document.querySelectorAll('#p-set > [data-smn]:not(.smn-h)')].reduce((a,e)=>a+e.querySelectorAll('button,input,select').length,0)")
            await pg.click("[data-smnback]"); await pg.wait_for_timeout(40)
        assert seen == tot and tot > 100, (seen, tot)
        # खोज
        await pg.fill("#smnQ", "PIN"); await pg.wait_for_timeout(150)
        assert await pg.locator('#smnBody [data-smnopen="staff"]').count() == 1 and await pg.locator("#smnBody .smn-row").count() <= 4
        assert await pg.evaluate("document.activeElement.id") == "smnQ", "लिखते समय की-बोर्ड न हटे"
        await pg.fill("#smnQ", "")
        # खुला हिस्सा दोबारा बनने (Firebase से बदलाव) पर भी वही खुला रहे; नया सामान सेव जैसा काम चलता रहे
        await pg.click('[data-smnopen="shop"]'); await pg.evaluate("renderSettings()"); await pg.wait_for_timeout(300)
        assert (await pg.evaluate("SMN.setState().cur")) == "shop" and await pg.is_visible("#p-set .smn-bar")
        await pg.screenshot(path=f"{SHOTS}/m5-shop.png")
        # लेबल टैब का "डिज़ाइन बदलें" → सीधे वही हिस्सा
        assert await pg.evaluate("SMN.openSet('slDesign')") and (await pg.evaluate("SMN.setState().cur")) == "sl" and await pg.is_visible("#slDesign")
        # ◁ वापस-बटन: हिस्सा → मेन्यू → बिलिंग → (कुछ नहीं = ऐप छोटा)
        assert await pg.evaluate("SMN.back()") == "set" and (await pg.evaluate("SMN.setState().cur")) == ""
        assert await pg.evaluate("SMN.back()") == "tab" and await pg.evaluate("S.tab") == "bill"
        assert await pg.evaluate("SMN.back()") == ""
        # शीट खुली हो तो पहले वही बंद
        await pg.evaluate("document.getElementById('sheet').innerHTML='<div class=\"sheet\">x</div>'")
        assert await pg.evaluate("SMN.back()") == "sheet" and await pg.evaluate("document.getElementById('sheet').innerHTML") == ""
        # दूसरे टैब से लौटने पर सेटिंग मेन्यू से शुरू
        await pg.evaluate("SMN.openSet('rc')"); await pg.evaluate("S.tab='report';showTab()"); await pg.wait_for_timeout(200)
        await pg.evaluate("S.tab='set';showTab()"); await pg.wait_for_timeout(400)
        assert (await pg.evaluate("SMN.setState().cur")) == "" and await pg.is_visible("#p-set .smn")
        # ---------- दाएँ तैरता "बिलिंग" बटन (नीचे की पट्टी हटी, ऊपर सब टैब) ----------
        assert await pg.locator("#bnav").count() == 0
        await pg.evaluate("S.tab='stock';showTab()"); await pg.wait_for_timeout(200)
        assert await pg.locator('#tabs [data-tab]').count() >= 8 and await pg.is_visible("#bfab")
        bx = await pg.locator("#bfab").bounding_box(); vw = await pg.evaluate("innerWidth"); assert bx["x"] > vw/2 and bx["x"]+bx["width"] <= vw, bx
        await pg.click("#bfab"); await pg.wait_for_timeout(300)
        assert await pg.evaluate("S.tab") == "bill" and not await pg.is_visible("#bfab")

        # ---- साथी: मालिक वाले काम नहीं ----
        await pg.evaluate("S.isOwner=false;S.demo=false;S.tab='bill';showTab()"); await pg.wait_for_timeout(200)
        acts = await pg.evaluate("SMN.acts().map(a=>a.k)")
        assert "bill" in acts and "set" not in acts and "report" not in acts, acts
        assert "sau" not in acts and "sch" not in acts, acts   # ऑडिटर/चार्ट सिर्फ़ मालिक
        assert "xrep" not in acts and "hub" not in acts and "sivbuy" not in acts and "sivrack" not in acts, acts   # 🧹 मिले बटन से कोई नया अधिकार नहीं
        r = await pg.evaluate("""(async()=>{const W=t=>new Promise(r=>setTimeout(r,t));S.uid='saathi-test';SMN.home();await W(120);const K=new Set(SMN.acts().map(a=>a.k));
          const rows=[...document.querySelectorAll('#hmMain .smn-kkg .kk-r')].map(b=>b.dataset.hmgo);const o={card:!!document.querySelector('#hmMain .smn-kkg'),rows,ok:rows.every(k=>K.has(k))};
          o.own=rows.filter(k=>['hub','set','report','xrep'].includes(k));
          o.kids=SMN.acts().filter(a=>a.kids).map(a=>[a.k,SMN.kidsOf(a).map(c=>c.k)]);o.kidsOk=o.kids.every(([g,L])=>L.every(k=>K.has(k)));
          document.querySelector('#hmMain [data-kkgok]').click();await W(50);o.gone=!document.querySelector('#hmMain .smn-kkg');SMN.closeHome();SMN.home();await W(80);o.again=!!document.querySelector('#hmMain .smn-kkg');SMN.closeHome();return o})()""")
        assert r["card"] and r["ok"] and not r["own"] and r["kidsOk"] and r["gone"] and not r["again"], r
        assert await pg.evaluate("SMN.openSet('rc')") is False
        await pg.click("#smnBtn"); await pg.fill("#hmQ", "प्रिंटर"); await pg.wait_for_timeout(150)
        assert await pg.locator("#hmMain [data-hmset]").count() == 0
        # 🖨️ साथी भी अपने फोन में प्रिंटर जोड़ सके (19-11-2026): ☰ → प्रिंटर जोड़ें → लेबल टैब में बिल + लेबल प्रिंटर का कार्ड
        assert await pg.locator('#hmMain [data-hmgo="prn"]').count() == 1, "साथी को प्रिंटर जोड़ें"
        await pg.click('#hmMain [data-hmgo="prn"]'); await pg.wait_for_timeout(300)
        # 01-12: पहले प्रिंटर-शीट (2 इंच खोजें, टेस्ट पर्ची) → "लेबल प्रिंटर" से पुराना लेबल-टैब कार्ड
        assert await pg.locator(".prn-sh [data-prntest2]").count() == 1 and await pg.locator(".prn-sh [data-prnopt]").count() == 2
        await pg.screenshot(path=f"{SHOTS}/menu-staff-prn-sheet.png")
        await pg.click(".prn-sh [data-prnlabel]"); await pg.wait_for_timeout(300)
        assert await pg.evaluate("S.tab") == "label" and await pg.locator("#p-label details.sl-prn[open]").count() == 1
        t = await pg.inner_text("#p-label .sl-prn"); assert "बारकोड लेबल प्रिंटर" in t and "ब्लूटूथ प्रिंटर" in t, t[:300]
        await pg.screenshot(path=f"{SHOTS}/menu-staff-printer.png")
        await br.close()
    assert not errs, errs
    print("✅ मेन्यू टेस्ट पास")


asyncio.run(main())
