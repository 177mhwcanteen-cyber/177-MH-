"""📦 चालान 177 MH → भैरव (07-12-2026, बड़ा काम चरण 5): 177 में चालान → स्टॉक घटे + pub/tr_ + QR; भैरव में QR स्कैन → कितना पहुँचा →
स्टॉक बढ़े (सामान न हो तो बने) + पावती pub/trin_; दोबारा स्कैन = "पहले ही चढ़ चुका"; 177 की सूची में कम पहुँचा = लाल।
उपयोग: python3 tests/transfer.py <www> <shots>"""
import asyncio, json, os, sys, threading, http.server, functools, re
from playwright.async_api import async_playwright
H=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(H,".."); WWW=os.path.abspath(sys.argv[1]); SHOTS=os.path.abspath(sys.argv[2]); os.makedirs(SHOTS,exist_ok=True); PORT=8787
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(("127.0.0.1",PORT),functools.partial(Q,directory=WWW));threading.Thread(target=srv.serve_forever,daemon=True).start()
MOCK=open(H+"/mock-firebase.js",encoding="utf8").read()+"\ntry{firebase.firestore.FieldValue.delete=firebase.firestore.FieldValue.delete||(()=>null)}catch(e){}\n"+open(os.path.join(R,"node_modules/jsbarcode/dist/JsBarcode.all.min.js"),encoding="utf8").read()
def CFG(org,peer): return 'window.SE_CONFIG={org:"%s",firebase:{apiKey:"TEST",projectId:"t"},peer:{name:"%s",project:"p",key:"k"},ownerHash:"465bf0ff70fca5f4025f1dab7dd7a1ad8298b39f1635f64b0ad3cfa0bb78c334",ownerName:"विक्रम जी",updateUrl:"",photoUrl:""};'%(org,peer)
errs=[]
async def page(b,org,peer):
    ctx=await b.new_context(viewport={"width":400,"height":860},service_workers="block")
    pg=await ctx.new_page();pg.on("pageerror",lambda e: errs.append(str(e)))
    await pg.add_init_script("window.__MOCK__={};window.__USERS__={\"sabziexpress3600@gmail.com\":{\"uid\":\"own\",\"pw\":\"secret123\"}};window.print=()=>{};window.confirm=()=>true;window.alert=()=>{};window.open=()=>({});")
    await pg.route("**/lib/vendor.js",lambda r: r.fulfill(body=MOCK,content_type="application/javascript"))
    await pg.route("**/config.js",lambda r: r.fulfill(body=CFG(org,peer),content_type="application/javascript"))
    await pg.route("**/migrate.json",lambda r: r.fulfill(body=open(os.path.join(H,"fixture-migrate.json"),encoding="utf8").read(),content_type="application/json"))
    await pg.route(re.compile(r"^(?!http://127\.0\.0\.1).*"),lambda r: r.abort())
    await pg.goto(f"http://127.0.0.1:{PORT}/index.html");await pg.wait_for_selector("#lock:not([hidden])")
    await pg.click('[data-lg="to-owner"]');await pg.fill("#lgEmail","sabziexpress3600@gmail.com");await pg.fill("#lgPass","secret123")
    await pg.click('[data-lg="owner-go"]');await pg.wait_for_selector("#lock",state="hidden");await pg.wait_for_timeout(1200)
    await pg.evaluate("S.tab='set';showTab()");await pg.wait_for_timeout(300);await pg.click("[data-migrate]");await pg.wait_for_timeout(2500)
    await pg.evaluate("S.tab='bill';showTab();document.querySelectorAll('.pinlock,#sgNag,.sgnag').forEach(x=>x.remove())")
    return ctx,pg
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        # ---- 177 MH: चालान बनाओ ----
        c1,mh=await page(b,"mh177","भैरव कैंटीन")
        acts=await mh.evaluate("SMN.acts().filter(a=>a.k==='chalan').map(a=>a.t)");print("☰ 177:",acts);assert acts and "भेजा" in acts[0],acts
        it=await mh.evaluate("(()=>{const L=S.items.filter(i=>i.code&&i.active!==false&&!i.virtual&&i.unit!=='kg'&&!i.packOf&&+i.sale>0&&String(i.barcode||'').length>=8).slice(0,2);return L.map(i=>({id:i.id,bc:String(i.barcode).split(',')[0]}))})()")
        a,c=it
        await mh.evaluate(f"(async()=>{{for(const id of ['{a['id']}','{c['id']}']){{item(id).track=true;await S.db.collection('items').doc(id).set({{track:true}},{{merge:true}})}};await adjStock([['{a['id']}',10]],'शुरुआती')}})()");await mh.wait_for_timeout(400)
        s0=await mh.evaluate(f"+S.pstock['{a['id']}'].qty")
        await mh.evaluate("STR.sendSheet()");await mh.wait_for_timeout(300)
        await mh.evaluate(f"handleScan('{a['bc']}');handleScan('{a['bc']}');handleScan('{a['bc']}');handleScan('{c['bc']}')");await mh.wait_for_timeout(400)
        cart=await mh.evaluate("STR.cart.map(l=>[l.id,l.qty])");print("चालान:",cart);assert dict(cart)=={a["id"]:3,c["id"]:1},cart
        assert await mh.evaluate("S.cart.length")==0  # बिल में नहीं गया
        await mh.screenshot(path=os.path.join(SHOTS,"tr-1.png"))
        await mh.click("[data-strsave]");await mh.wait_for_timeout(900)
        d=await mh.evaluate("STR._last");print("बना:",d["no"],d["docId"])
        s1=await mh.evaluate(f"+S.pstock['{a['id']}'].qty");assert abs(s0-s1-3)<1e-6,(s0,s1)
        pub=await mh.evaluate(f"window.__MOCK__.pub['{d['docId']}']");assert pub and len(pub["lines"])==2 and all("cost" in l for l in pub["lines"]),pub  # 09-12: एक संस्था — खरीद भाव भी जाता है
        assert await mh.evaluate(f"!!window.__MOCK__.transfers['{d['no']}']")
        assert "BHC1|" in await mh.evaluate("document.querySelector('#sheet').innerText")
        assert await mh.evaluate(f"SE.scanOk('BHC1|{d['docId']}','qr_code')")
        await mh.screenshot(path=os.path.join(SHOTS,"tr-2.png"))
        # ---- भैरव: QR स्कैन → कम पहुँचा → स्टॉक ----
        c2,bh=await page(b,"bhairav","177"+" MH")
        await bh.evaluate(f"STR.mock={{'pub/{d['docId']}':{json.dumps(pub,ensure_ascii=False)}}};S.items=S.items.filter(i=>i.id!=='{c['id']}');if(window.__MOCK__.items)delete window.__MOCK__.items['{c['id']}']")
        acts=await bh.evaluate("SMN.acts().filter(a=>a.k==='chalan').map(a=>a.t)");print("☰ भैरव:",acts);assert acts and "177" in acts[0],acts
        b0=await bh.evaluate(f"+(S.pstock['{a['id']}']||{{}}).qty||0")
        await bh.evaluate(f"handleScan('BHC1|{d['docId']}')");await bh.wait_for_timeout(800)
        assert "चालान" in await bh.evaluate("document.querySelector('#sheet').innerText")
        ia=[l["id"] for l in pub["lines"]].index(a["id"])
        await bh.fill(f'[data-strr="{ia}"]',"2");await bh.dispatch_event(f'[data-strr="{ia}"]',"change");await bh.wait_for_timeout(200)
        await bh.screenshot(path=os.path.join(SHOTS,"tr-3.png"))
        await bh.click("[data-strok]");await bh.wait_for_timeout(1200)
        r=await bh.evaluate(f"({{a:+(S.pstock['{a['id']}']||{{}}).qty||0,c:!!item('{c['id']}'),cq:+(S.pstock['{c['id']}']||{{}}).qty||0,tin:window.__MOCK__.transfersIn&&window.__MOCK__.transfersIn['{d['docId']}'],trin:window.__MOCK__.pub&&window.__MOCK__.pub['trin_{d['docId']}']}})")
        print("भैरव:",{k:v for k,v in r.items() if k!="tin"})
        recv_a=2
        assert r["c"] and r["tin"] and r["trin"],r
        assert abs(r["a"]-b0-recv_a)<1e-6,(r["a"],b0,recv_a)
        # दोबारा स्कैन = पहले ही चढ़ चुका, स्टॉक नहीं बदला
        await bh.evaluate(f"handleScan('BHC1|{d['docId']}')");await bh.wait_for_timeout(600)
        r2=await bh.evaluate(f"+(S.pstock['{a['id']}']||{{}}).qty||0");assert r2==r["a"],(r2,r["a"])
        pur=await bh.evaluate(f"window.__MOCK__.purchases&&window.__MOCK__.purchases['p-177-{d['no']}']");assert pur and pur.get("noStock") and pur.get("supId")=="c-177-mh" and "भैरव" not in (pur.get("supName") or ""),pur  # 09-12: खरीद भी बनी
        trin=r["trin"];await c2.close()
        # ---- 09-12: 177 का बना बिल → चालान (स्टॉक दोबारा नहीं घटे, भाव/खरीद भाव बिल वाला) ----
        s2=await mh.evaluate(f"+S.pstock['{a['id']}'].qty")
        await mh.evaluate(f"closeSheet&&closeSheet();STR.mockBills={{'L08-221':{{no:'L08-221',lines:[{{id:'{a['id']}',name:'A',qty:2,rate:55,cost:40,amt:110}},{{id:'xyz-kurkure',name:'XYZ: KURKURE',qty:1,rate:2000,amt:2000}}]}}}}");
        await mh.evaluate("STR.fromBill('l08-221')");await mh.wait_for_timeout(400)
        cb=await mh.evaluate("STR.cart.map(l=>[l.id,l.qty,l.sale,l.cost])");print("बिल से:",cb);assert cb==[[a["id"],2,55,40]],cb
        assert "XYZ" in await mh.evaluate("document.querySelector('#sheet').innerText")
        await mh.screenshot(path=os.path.join(SHOTS,"tr-5.png"))
        await mh.click("[data-strsave]");await mh.wait_for_timeout(900)
        d2=await mh.evaluate("STR._last");s3=await mh.evaluate(f"+S.pstock['{a['id']}'].qty");assert s3==s2,(s2,s3)
        pub2=await mh.evaluate(f"window.__MOCK__.pub['{d2['docId']}']");assert pub2.get("srcBill")=="L08-221",pub2
        c3,bh2=await page(b,"bhairav","177"+" MH")
        await bh2.evaluate(f"STR.mock={{'pub/{d2['docId']}':{json.dumps(pub2,ensure_ascii=False)}}}")
        await bh2.evaluate(f"handleScan('BHC1|{d2['docId']}')");await bh2.wait_for_timeout(800);await bh2.click("[data-strok]");await bh2.wait_for_timeout(1200)
        rr=await bh2.evaluate(f"[item('{a['id']}').sale,item('{a['id']}').cost]");print("भैरव भाव:",rr);assert rr==[55,40],rr
        await c3.close()
        # ---- 177: पावती पढ़कर "कम पहुँचा" लाल ----
        await mh.evaluate(f"STR.mock={{'pub/trin_{d['docId']}':{json.dumps(trin,ensure_ascii=False)}}};closeSheet&&closeSheet()")
        await mh.evaluate("STR.list()");await mh.wait_for_timeout(800)
        txt=await mh.evaluate("document.querySelector('#strL').innerText");print("177 सूची:",txt[:160].replace("\n"," | "))
        assert "कम 1" in txt,txt
        await mh.screenshot(path=os.path.join(SHOTS,"tr-4.png"))
        assert not errs, errs[:3]
        print("✅ चालान टेस्ट पास")
        await b.close()
asyncio.run(main())
