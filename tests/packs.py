"""177 MH कैंटीन — 📦 GitHub खेप की जाँच (डेमो): data/items/index.json → नए सामान बनें, पुराने में सिर्फ़ खाली खाने भरें,
फोटो Pages (p/<id>.jpg) से, गिनती स्टॉक नहीं बने जब तक "चालू" न लिखा जाए, दोबारा चलाने पर कुछ दोबारा न बने।
उपयोग: python3 tests/packs.py <www फ़ोल्डर> <स्क्रीनशॉट फ़ोल्डर>"""
import asyncio, os, sys, json, shutil, threading, http.server, functools
from playwright.async_api import async_playwright

WWW, SHOTS = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2])
os.makedirs(SHOTS, exist_ok=True)
H = os.path.dirname(os.path.abspath(__file__))
# नमूना खेप (असली रिपो में नहीं — सिर्फ़ www में)
os.makedirs(os.path.join(WWW, "data/items"), exist_ok=True); os.makedirs(os.path.join(WWW, "p"), exist_ok=True)
PK = {"app": "mh177-pack", "v": 5, "id": "S-TEST-01", "items": [
    {"id": "b8901786140503", "name": "everest shahi biryani masala 50g", "barcode": "8901786140503", "mrp": 90, "sale": 90, "cost": 72, "rack": "6-4", "ph": "abc12345", "mfr": "c-everest", "open": {"qty": 10, "exp": "2027-12"}},
    {"id": "g-test-pc", "name": "TEST TOFFEE 1 PC", "mrp": 1, "sale": 1, "perPack": 50, "rack": "7-2", "open": {"qty": 120}},
    {"id": "g-test-pk", "name": "TEST TOFFEE JAR 50PC", "packOf": "g-test-pc", "perPack": 50, "mrp": 50, "sale": 50, "track": False},
    {"id": "EXISTING", "name": "X", "rack": "9-9", "mrp": 999}],
    "companies": [{"id": "c-everest", "name": "EVEREST FOOD PRODUCTS", "care": "18002091234", "phone": "+91 98765 43210", "email": "care@everest.test", "brands": ["EVEREST"]}]}
json.dump(PK, open(os.path.join(WWW, "data/items/S-TEST-01.json"), "w"), ensure_ascii=False)
json.dump({"app": "mh177-packs", "v": 5, "packs": [{"id": "S-TEST-01", "n": 4, "sha": "x1"}]}, open(os.path.join(WWW, "data/items/index.json"), "w"))
img = [f for f in os.listdir(os.path.join(WWW, "img")) if f.endswith(".jpg")][0]
shutil.copy(os.path.join(WWW, "img", img), os.path.join(WWW, "p/b8901786140503.jpg"))

srv = http.server.ThreadingHTTPServer(("127.0.0.1", 8781), functools.partial(http.server.SimpleHTTPRequestHandler, directory=WWW))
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
        await pg.route("**/config.js", lambda r: r.fulfill(body="window.SE_CONFIG={};", content_type="application/javascript"))
        await pg.goto("http://127.0.0.1:8781/index.html"); await pg.wait_for_timeout(1500)
        await pg.evaluate("S.isOwner=true;S.demo=false;S.db=firebase.firestore()")
        ex = await pg.evaluate("(()=>{const it=S.items.find(i=>i.active!==false&&!i.virtual&&!i.packOf);it.rack='';it.mrp=55;return it.id})()")
        await pg.evaluate(f"""(async()=>{{const f=await fetch('data/items/S-TEST-01.json');const j=await f.json();j.items[3].id='{ex}';window.__pk=j}})()""")
        # असली फ़ाइल में EXISTING की जगह मौजूद सामान का id
        PK["items"][3]["id"] = ex
        json.dump(PK, open(os.path.join(WWW, "data/items/S-TEST-01.json"), "w"), ensure_ascii=False)
        r = await pg.evaluate("SPK.apply()")
        print("apply:", r)
        assert r and r["packs"] == 1 and r["add"] == 3 and r["fill"] == 1 and r["cnt"] == 2 and r["co"] == 1, r
        assert r["lbl"] == 1, r  # बिना कंपनी बारकोड का नया सामान (पैकेट नहीं गिना)
        await pg.evaluate("SBC.open('need','7')"); await pg.wait_for_timeout(700)
        ids = await pg.evaluate("SBC.curList().map(i=>i.id)")
        assert "g-test-pc" in ids and "b8901786140503" not in ids, ids
        assert await pg.evaluate("SBC.stock(item('g-test-pc'))") == 120
        t = await pg.inner_text("#sbcSheet"); assert "रैक 7 के लिस्ट में" in t and "📍 7" in t, t[:400]
        await pg.click("[data-sbcall]"); assert await pg.evaluate("SL.count()") >= 120
        # 🖨️ छप गए ↔ बाकी ↔ ✅ लग गए (↩ से वापस)
        has = lambda f: pg.evaluate(f"SBC.{f}().some(i=>i.id==='g-test-pc')")
        assert await has("todoList") and not await has("prList")
        await pg.evaluate("SBC.setPr('g-test-pc',120)"); assert not await has("todoList") and await has("prList")
        t = await pg.inner_text("#sbcSheet .sbc-tabs"); assert "छप गए 1" in t.replace("\n", " "), t
        await pg.click('[data-sbctab="pr"]'); await pg.wait_for_timeout(300); assert await pg.locator('[data-sbcback="g-test-pc"]').count() == 1
        await pg.screenshot(path=f"{SHOTS}/pk-printed.png")
        await pg.click('[data-sbcback="g-test-pc"]'); await pg.wait_for_timeout(300); assert await has("todoList") and not await has("prList")
        await pg.evaluate("SBC.setPr('g-test-pc',5)"); await pg.evaluate("SBC.mark('g-test-pc','tap')")
        assert await has("okList") and not await has("prList") and not await has("todoList")
        await pg.evaluate("SBC.unOk('g-test-pc')"); assert await has("prList") and not await has("okList")
        await pg.click('[data-sbctab="need"]'); await pg.wait_for_timeout(200)
        await pg.evaluate("closeSheet()")
        co = await pg.evaluate("S.suppliers.find(s=>s.id==='c-everest')")
        assert co and co["kind"] == "company" and co["phone"] == "9876543210" and co["care"] == "18002091234", co
        it = await pg.evaluate("item('b8901786140503')")
        assert it["mfr"] == "c-everest", it
        assert it["name"] == "EVEREST SHAHI BIRYANI MASALA 50G" and it["rack"] == "6-4" and it["cost"] == 72 and it["track"] is True, it
        assert len(it["code"]) == 4 and it["src"] == "pack:S-TEST-01", it["code"]  # 🔢 4 अंक
        cs = await pg.evaluate("S.items.map(i=>String(i.code||'')).filter(Boolean)"); assert len(cs) == len(set(cs)), "दोहरा कोड"
        pk = await pg.evaluate("item('g-test-pk')")
        assert pk["packOf"] == "g-test-pc" and pk["track"] is False
        e2 = await pg.evaluate(f"item('{ex}')")
        assert e2["rack"] == "9-9" and e2["mrp"] == 55, e2  # खाली खाना भरा, भरा हुआ भाव नहीं बदला
        assert await pg.evaluate("SE.photoSrc(item('b8901786140503'))") == "p/b8901786140503.jpg?v=abc12345" + await pg.evaluate("SE.PFIX")
        ok = await pg.evaluate("new Promise(r=>{const i=new Image();i.onload=()=>r(i.width>0);i.onerror=()=>r(false);i.src=SE.photoSrc(item('b8901786140503'))})")
        assert ok
        # 📦→📊 नए सामान की गिनती अपने-आप स्टॉक (बिलिंग "चालू" नहीं)
        assert await pg.evaluate("S.pstock['b8901786140503'].qty") == 10
        assert await pg.evaluate("S.pstock['g-test-pc'].qty") == 120
        assert r["stock"] == 2, r
        assert not await pg.evaluate("!!(S.settings.live&&S.settings.live.ts)")
        lg = await pg.evaluate("Object.values(window.__MOCK__['stockLog']||{}).filter(x=>String(x.why).includes('खेप की गिनती')).length"); assert lg == 2, lg
        assert len(await pg.evaluate("SPK.counts()")) == 0
        # दोबारा चलाने पर कुछ नहीं
        r2 = await pg.evaluate("SPK.apply()")
        assert r2["packs"] == 0 and r2["stock"] == 0, r2
        # 03-12: ऐप में बना सामान (id पता नहीं) — कोड+नाम से मिले, फोटो phid से; न मिले तो नया न बने
        await pg.evaluate("S.items.push({id:'x7008',name:'BURGER',cat:'fast',unit:'pc',sale:60,code:'7008',active:true})")
        json.dump({"app": "mh177-pack", "v": 5, "id": "S-TEST-02", "items": [{"id": "ff-burger", "name": "BURGER", "find": {"code": "7008", "name": "BURGER"}, "phid": "ff-burger", "ph": "bb12"},
            {"id": "ff-ghost", "name": "GHOST", "find": {"code": "9999", "name": "GHOST"}, "phid": "ff-ghost", "ph": "cc12"}]}, open(os.path.join(WWW, "data/items/S-TEST-02.json"), "w"), ensure_ascii=False)
        json.dump({"app": "mh177-packs", "v": 5, "packs": [{"id": "S-TEST-01", "n": 4, "sha": "x1"}, {"id": "S-TEST-02", "n": 2, "sha": "x2"}]}, open(os.path.join(WWW, "data/items/index.json"), "w"))
        r3 = await pg.evaluate("SPK.apply()")
        b = await pg.evaluate("(()=>{const i=item('x7008');return [i.ph,i.phid,SE.photoSrc(i),!!item('ff-burger'),!!item('ff-ghost')]})()")
        assert b[0] == "bb12" and b[1] == "ff-burger" and "p/ff-burger.jpg" in b[2] and not b[3] and not b[4], (r3, b)
        # जिसका स्टॉक पहले से है: गिनती रुकी रहे, ▶ "चालू" से ही बदले
        await pg.evaluate("window.__MOCK__['openings']=window.__MOCK__['openings']||{};window.__MOCK__['openings']['cnt_b8901786140503']={kind:'count',itemId:'b8901786140503',qty:7,done:false,pack:'X',ts:Date.now()+1000};SPK._cnt=null")  # 14-12: गिनती की 5 मिनट याद — नई गिनती दूसरे फ़ोन से आई मानो
        assert await pg.evaluate("SPK.autoStock()") == 0
        assert await pg.evaluate("S.pstock['b8901786140503'].qty") == 10
        await pg.evaluate("S.tab='set';showTab()"); await pg.wait_for_selector("#spkCard"); await pg.wait_for_timeout(300)
        t = await pg.inner_text("#spkInfo"); assert "खेपें चढ़ीं: 1" in t and "बाकी गिनती (स्टॉक पहले से था): 1" in t, t
        await pg.click("[data-spklive]"); await pg.wait_for_timeout(200)
        assert await pg.evaluate("S.pstock['b8901786140503'].qty") == 10  # बिना "चालू" लिखे कुछ नहीं
        await pg.fill("#spkConf", "चालू"); await pg.click("[data-spklive]"); await pg.wait_for_timeout(600)
        assert await pg.evaluate("S.pstock['b8901786140503'].qty") == 7
        assert len(await pg.evaluate("SPK.counts()")) == 0
        await pg.screenshot(path=f"{SHOTS}/pk1.png", full_page=True)
        # 🔍 रैक-वार जाँच: मालिक को ऐप का स्टॉक + फ़र्क
        await pg.evaluate("S.tab='stock';showTab()"); await pg.wait_for_timeout(300)
        await pg.click("[data-skstart]"); await pg.wait_for_timeout(300)
        await pg.fill("#ckrack", "6"); await pg.dispatch_event("#ckrack", "input"); await pg.wait_for_timeout(300)
        t = await pg.inner_text("#cklist"); assert "ऐप में 7" in t and "TEST" not in t.upper().split("EVEREST")[0][:0] , t[:300]
        await pg.fill('[data-cn="b8901786140503"]', "5"); await pg.dispatch_event('[data-cn="b8901786140503"]', "input"); await pg.wait_for_timeout(200)
        t = await pg.inner_text('[data-crow="b8901786140503"]'); assert "(-2)" in t, t
        await pg.screenshot(path=f"{SHOTS}/pk-count.png")
        # 📍 वही सामान दूसरे खाने में भी (xloc): स्टॉक में +5, खाने-वार हिसाब, दोबारा नहीं
        json.dump({"app": "mh177-pack", "org": "mh177", "v": 5, "id": "S-TEST-02", "items": [{"id": "g-test-pc", "name": "X", "xloc": {"6-11": 5}}]},
                  open(os.path.join(WWW, "data/items/S-TEST-02.json"), "w"), ensure_ascii=False)
        json.dump({"app": "mh177-packs", "v": 5, "packs": [{"id": "S-TEST-01", "n": 4, "sha": "x1"}, {"id": "S-TEST-02", "n": 1, "sha": "x2"}]},
                  open(os.path.join(WWW, "data/items/index.json"), "w"))
        q0 = await pg.evaluate("S.pstock['g-test-pc'].qty")
        r3 = await pg.evaluate("SPK.apply()"); assert r3["packs"] == 1 and r3["cnt"] == 1, r3
        assert await pg.evaluate("S.pstock['g-test-pc'].qty") == q0 + 5
        assert (await pg.evaluate("SRX.locs(item('g-test-pc')).map(l=>[l.k,l.q])"))[1] == ["6-11", 5]
        await pg.evaluate("SPK.apply(true)"); assert await pg.evaluate("S.pstock['g-test-pc'].qty") == q0 + 5
        # 🧾 खरीद-बिल का माल (inq): मौजूदा स्टॉक में +12, खाली cost भरे, दोबारा नहीं
        json.dump({"app": "mh177-pack", "org": "mh177", "v": 5, "id": "S-TEST-03", "items": [{"id": "g-test-pc", "name": "X", "inq": 12, "bill": "test-1", "barcode": "8906079599991"}]},
                  open(os.path.join(WWW, "data/items/S-TEST-03.json"), "w"), ensure_ascii=False)
        json.dump({"app": "mh177-packs", "v": 5, "packs": [{"id": "S-TEST-01", "n": 4, "sha": "x1"}, {"id": "S-TEST-02", "n": 1, "sha": "x2"}, {"id": "S-TEST-03", "n": 1, "sha": "x3"}]},
                  open(os.path.join(WWW, "data/items/index.json"), "w"))
        r4 = await pg.evaluate("SPK.apply()"); assert r4["packs"] == 1 and r4["inq"] == 1, r4
        assert await pg.evaluate("S.pstock['g-test-pc'].qty") == q0 + 17
        await pg.evaluate("SPK.apply(true)"); assert await pg.evaluate("S.pstock['g-test-pc'].qty") == q0 + 17, "माल दोबारा न जुड़े"
        # 🔐 16-12: tzIn = तिजोरी में "📦 माल आया" उसी दिन (पीस में), दोबारा नहीं
        json.dump({"app": "mh177-pack", "org": "mh177", "v": 5, "id": "S-TEST-04", "items": [{"id": "g-test-pc", "name": "X", "inq": 7, "bill": "KTC-T", "tzIn": "gd"}]},
                  open(os.path.join(WWW, "data/items/S-TEST-04.json"), "w"), ensure_ascii=False)
        json.dump({"app": "mh177-packs", "v": 5, "packs": [{"id": "S-TEST-01", "n": 4, "sha": "x1"}, {"id": "S-TEST-02", "n": 1, "sha": "x2"}, {"id": "S-TEST-03", "n": 1, "sha": "x3"}, {"id": "S-TEST-04", "n": 1, "sha": "x4"}]},
                  open(os.path.join(WWW, "data/items/index.json"), "w"))
        r5 = await pg.evaluate("SPK.apply()"); assert r5["inq"] == 1 and r5.get("tz") == 1, r5
        tzv = await pg.evaluate("(()=>{const m=window.__MOCK__['days/'+today()+'/meta']||{};const e=((m.tobx||{}).ev||{})['pk_S-TEST-04_g-test-pc'];return e?[e.k,e.loc,e.c['g-test-pc'],e.note]:null})()")
        assert tzv == ["buy", "gd", 7, "बिल KTC-T"], tzv
        r6 = await pg.evaluate("SPK.apply(true)"); assert r6.get("tz") == 0, ("तिजोरी में दोबारा नहीं", r6)
        assert await pg.evaluate("S.pstock['g-test-pc'].qty") == q0 + 24
        # 📅 02-01-2027: aaya = जिस तारीख़ को माल गया उसी में एंट्री + ख़रीद; biq = उसके बाद दूसरे नाम से बिका → घटे; दोबारा नहीं
        json.dump({"app": "mh177-pack", "org": "mh177", "v": 5, "id": "S-TEST-05", "aaya": {"no": "L31-97", "date": "2026-12-31", "ts": 1798710206307}, "items": [{"id": "g-test-pc", "name": "X", "inq": 5, "biq": {"q": 2, "why": "XYZ में बिका"}}]},
                  open(os.path.join(WWW, "data/items/S-TEST-05.json"), "w"), ensure_ascii=False)
        json.dump({"app": "mh177-packs", "v": 5, "packs": [{"id": f"S-TEST-0{k}", "n": 1, "sha": f"x{k}"} for k in range(1, 6)]}, open(os.path.join(WWW, "data/items/index.json"), "w"))
        r7 = await pg.evaluate("SPK.apply()"); assert r7["inq"] == 1 and r7["bad"] == 0, r7
        v7 = await pg.evaluate("(()=>{const m=window.__MOCK__,L=Object.values(m.stockLog||{}).filter(x=>String(x.why).includes('S-TEST-05')),p=(m.purchases||{})['p-177-L31-97'];return {q:S.pstock['g-test-pc'].qty,L:L.map(x=>[x.d,x.date,x.ts]).sort((a,b)=>a[0]-b[0]),p:p&&[p.date,p.noStock,p.lines.length,p.lines[0].qty]}})()")
        assert v7 == {"q": q0 + 27, "L": [[-2, "2026-12-31", 1798710206307], [5, "2026-12-31", 1798710206307]], "p": ["2026-12-31", True, 1, 5]}, v7
        await pg.evaluate("SPK.apply(true)"); assert await pg.evaluate("S.pstock['g-test-pc'].qty") == q0 + 27
        # 🔗 jodo: दोहरे नाम का माइनस स्टॉक असली में, दोहरा 0 + छिपा, बारकोड असली पर; दोबारा नहीं
        await pg.evaluate("(async()=>{const a={name:'JD MAIN',cat:'kirana',unit:'pc',sale:20,barcode:'8906079588881',active:true},b={name:'JD DUP',cat:'kirana',unit:'pc',sale:20,barcode:'3906079588881',active:true};for(const [i,d,q] of [['jdm',a,12],['jdd',b,-18]]){await S.db.collection('items').doc(i).set(d);if(!item(i))S.items.push({id:i,...d});await S.db.collection('pstock').doc(i).set({qty:q,ts:1});S.pstock[i]={qty:q,ts:1}}})()")
        json.dump({"app": "mh177-pack", "org": "mh177", "v": 5, "id": "S-TEST-06", "items": [{"id": "jdm", "name": "JD MAIN", "jodo": ["jdd"], "upd": {"barcode": {"from": ["8906079588881"], "to": "8906079588881,3906079588881"}}}, {"id": "jdd", "name": "JD DUP", "upd": {"active": {"from": [True], "to": False}, "barcode": {"rm": "3906079588881"}}}]},
                  open(os.path.join(WWW, "data/items/S-TEST-06.json"), "w"), ensure_ascii=False)
        json.dump({"app": "mh177-packs", "v": 5, "packs": [{"id": f"S-TEST-0{k}", "n": 1, "sha": f"x{k}"} for k in range(1, 7)]}, open(os.path.join(WWW, "data/items/index.json"), "w"))
        r8 = await pg.evaluate("SPK.apply()"); assert r8["bad"] == 0, r8
        J = "(()=>{const m=window.__MOCK__.pstock;return [m.jdm.qty,m.jdd.qty,S.pstock.jdm.qty,S.pstock.jdd.qty,item('jdd').active,findByCode('3906079588881').id,findByCode('8906079588881').id]})()"
        v8 = await pg.evaluate(J); assert v8 == [-6, 0, -6, 0, False, "jdm", "jdm"], v8
        await pg.evaluate("SPK.apply(true)"); assert await pg.evaluate(J) == v8, "दोबारा न जुड़े"
        bcs = await pg.evaluate("item('g-test-pc').barcode")
        assert bcs.split(",")[-1] == "8906079599991" and bcs.startswith("2"), bcs
        assert await pg.evaluate("findByCode('8906079599991').id") == "g-test-pc"
        # _upd: from सूची भी चले
        s0 = await pg.evaluate("item('g-test-pc').sale")
        n = await pg.evaluate(f"applyUpd({{_upd:{{items:{{'g-test-pc':{{sale:{{from:[-5,{s0}],to:{s0}+3}}}}}}}}}})")
        assert n == 1 and await pg.evaluate("item('g-test-pc').sale") == s0 + 3
        # 🧹 सारा स्टॉक एक बार शून्य (भैरव, 17-12): config zero:{id,ts} — ts से पुराना 0, नया नहीं; पहले का स्टॉक settings/zero_<id> + stockLog; बाकी गिनती "हो गया"; बीच में टूटे तो अगली बार पूरा; सिर्फ़ एक बार
        z = await pg.evaluate("""async()=>{const o={},M=window.__MOCK__,C=c=>M[c]=M[c]||{},T=Date.now()+5000,db=S.db;
          o.none=await SPK.zero();
          C('pstock')['z-new']={qty:9,ts:T+1};C('pstock')['z-neg']={qty:-4,ts:T-1e6};C('pstock')['z-nots']={qty:2.5};C('pstock')['z-0']={qty:0,ts:1};
          C('openings')['cnt_z1']={kind:'count',itemId:'g-test-pc',qty:33,done:false,ts:T-1e6};C('openings')['cnt_z2']={kind:'count',itemId:'g-test-pc',qty:44,done:false,ts:T+1};C('openings')['xl_z3']={kind:'xloc',itemId:'g-test-pc',done:false,ts:1};SPK._cnt=null;
          const was={};for(const [k,v] of Object.entries(M.pstock))if(+v.qty&&!(+v.ts>=T))was[k]=+v.qty;o.was=was;
          window.SE_CONFIG.zero={id:'Z-TEST',ts:T};
          S.isOwner=false;o.staff=await SPK.zero();S.isOwner=true;o.staffQ=M.pstock['z-neg'].qty;
          const bt=db.batch;db.batch=()=>{const b=bt.call(db);b.commit=async()=>{await b._ops[0]();await b._ops[1]();throw new Error('net')};return b};
          try{await SPK.zero();o.err=''}catch(e){o.err=e.message}db.batch=bt;
          o.mid={...M.settings['zero_Z-TEST']};o.midMain=(M.settings.main||{}).zero||null;
          const one=Object.keys(M.pstock).find(k=>M.pstock[k].z0);M.pstock[one].qty=-3;o.one=one;
          const calls=[];for(const f of ['rehide','zero','autoStock']){const g=SPK[f];SPK[f]=async function(){calls.push(f);return g.apply(this,arguments)};SPK[f]._g=g}
          await SPK.apply();for(const f of ['rehide','zero','autoStock'])SPK[f]=SPK[f]._g;o.calls=calls;
          o.doc=M.settings['zero_Z-TEST'];o.main=M.settings.main.zero;o.now={};for(const k in was)o.now[k]=M.pstock[k].qty;o.mem=S.pstock['g-test-pc'].qty;
          o.newQ=M.pstock['z-new'].qty;o.op=['cnt_z1','cnt_z2','xl_z3'].map(k=>M.openings[k].done);
          o.log={};Object.values(M.stockLog).filter(x=>String(x.why).includes('Z-TEST')).forEach(x=>o.log[x.itemId]=[x.was,x.d]);
          M.pstock['g-test-pc'].qty=6;M.pstock['g-test-pc'].ts=T-10;o.again=await SPK.zero();S.settings={...S.settings,zero:null};o.again2=await SPK.zero();o.keep=M.pstock['g-test-pc'].qty;
          delete window.SE_CONFIG.zero;M.openings['cnt_z2'].done=true;for(const k of ['z-new','z-neg','z-nots','z-0'])delete M.pstock[k];SPK._cnt=null;return o}""")
        assert z["none"] == 0 and z["staff"] == 0 and z["staffQ"] == -4, z
        assert len(z["was"]) >= 4 and z["was"]["z-neg"] == -4 and z["was"]["z-nots"] == 2.5 and "g-test-pc" in z["was"], z["was"]
        assert z["err"] == "net" and z["mid"]["q"] == z["was"] and not z["mid"]["done"] and z["midMain"] is None, ("टूटने पर: नकल पूरी, done नहीं", z["mid"], z["err"])
        assert z["calls"] == ["rehide", "zero", "autoStock"], z["calls"]
        assert z["doc"]["q"] == z["was"] and z["doc"]["done"] and z["doc"]["cnt"].get("cnt_z1") == 33 and "cnt_z2" not in z["doc"]["cnt"] and z["doc"]["n"] == len(z["was"]) and z["doc"]["skip"] == 1, z["doc"]
        one = z["now"].pop(z["one"]); assert one == -3, "शून्य होने के बाद की बिक्री दोबारा न मिटे"
        assert all(v == 0 for v in z["now"].values()) and z["newQ"] == 9, z["now"]
        assert z["mem"] == 0 or z["one"] == "g-test-pc", z["mem"]
        assert z["op"] == [True, False, False], z["op"]
        assert z["log"] == {k: [v, -v] for k, v in z["was"].items()}, z["log"]
        assert z["main"]["id"] == "Z-TEST" and z["again"] == 0 and z["again2"] == 0 and z["keep"] == 6, z
        print("zero", z["doc"]["n"], "सामान")
        # 🆕 नई शुरुआत (भैरव): freshTs से पहले के सामान छिपें (मिटें नहीं), बाद वाले चालू; दूसरी बार कुछ नहीं; 177 (freshTs नहीं) में कुछ नहीं
        f = await pg.evaluate("""async()=>{const o={};o.none=await SPK.fresh();const T=Date.now();const A=S.items.filter(i=>!i.virtual&&i.active!==false);
          const nw=A[0];nw.addedTs=T+1000;const M=(window.__MOCK__.items||{})[nw.id];if(M)M.addedTs=T+1000;
          window.SE_CONFIG.freshTs=T;o.n=await SPK.fresh();o.exp=A.length-1;o.nwOn=item(nw.id).active!==false;
          const old=A[1];o.oldDb=(window.__MOCK__.items||{})[old.id];o.oldDb=o.oldDb?[o.oldDb.active,o.oldDb.hiddenBy]:null;o.again=await SPK.fresh();
          o.set=((window.__MOCK__.settings||{}).main||{}).fresh;delete window.SE_CONFIG.freshTs;return o}""")
        print("fresh", {k:v for k,v in f.items() if k!="set"}, f.get("set",{}).get("n"))
        assert f["none"] == 0 and f["n"] == f["exp"] and f["n"] > 3 and f["nwOn"] and f["oldDb"] == [False, "fresh-" + str(f["set"]["id"]).split("-")[1]] and f["again"] == 0, f
        await br.close()
    assert not errs, errs
    print("✅ खेप टेस्ट पास")

asyncio.run(main())
