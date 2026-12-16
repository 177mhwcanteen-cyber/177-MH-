"""🔹📦 खुला पीस और पूरा पैकेट भाव + 🍬 मिठाई पीस-भाव (16-12-2026).\nउपयोग: python3 tests/pcpack.py <www> <shots>
जाँच: पीस स्कैन ₹10 · पैकेट स्कैन ₹100 (स्टॉक पीस में −N) · "दो भाव" लेबल (दोनों भाव + इसी सामान का बारकोड) ·
मिठाई pcRate: टाइल, टैग, वज़न-पॉपअप में "पीस में", बिल लाइन "2 पीस", ⚡🍬 पट्टी पर +1 पीस · पुराना किलो रास्ता वैसा ही"""
import asyncio, json, os, sys, threading, http.server, functools, re
from playwright.async_api import async_playwright
H=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(H,".."); WWW=os.path.abspath(sys.argv[1]); SHOTS=os.path.abspath(sys.argv[2]); os.makedirs(SHOTS,exist_ok=True); PORT=8897
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(("127.0.0.1",PORT),functools.partial(Q,directory=WWW));threading.Thread(target=srv.serve_forever,daemon=True).start()
MOCK=open(H+"/mock-firebase.js",encoding="utf8").read()+"\ntry{firebase.firestore.FieldValue.delete=firebase.firestore.FieldValue.delete||(()=>null)}catch(e){}\n"+open(os.path.join(R,"node_modules/jsbarcode/dist/JsBarcode.all.min.js"),encoding="utf8").read()
CFG="""window.SE_CONFIG={org:"mh177",firebase:{apiKey:"TEST",projectId:"t"},ownerHash:"465bf0ff70fca5f4025f1dab7dd7a1ad8298b39f1635f64b0ad3cfa0bb78c334",ownerName:"विक्रम जी",updateUrl:"",photoUrl:""};"""
errs=[]
async def page(b,mock,users):
    ctx=await b.new_context(viewport={"width":412,"height":860},service_workers="block")
    pg=await ctx.new_page();pg.on("pageerror",lambda e: errs.append(str(e)))
    await pg.add_init_script(f"window.__MOCK__={json.dumps(mock)};window.__USERS__={json.dumps(users)};window.print=()=>{{}};window.confirm=()=>true;window.alert=()=>{{}};window.open=()=>({{}});")
    await pg.route("**/lib/vendor.js",lambda r: r.fulfill(body=MOCK,content_type="application/javascript"))
    await pg.route("**/config.js",lambda r: r.fulfill(body=CFG,content_type="application/javascript"))
    await pg.route("**/migrate.json",lambda r: r.fulfill(body=open(os.path.join(H,"fixture-migrate.json"),encoding="utf8").read(),content_type="application/json"))
    await pg.route(re.compile(r"^(?!http://127\.0\.0\.1).*"),lambda r: r.abort())
    await pg.goto(f"http://127.0.0.1:{PORT}/index.html");await pg.wait_for_selector("#lock:not([hidden])")
    return pg
async def owner(pg):
    await pg.click('[data-lg="to-owner"]');await pg.fill("#lgEmail","sabziexpress3600@gmail.com");await pg.fill("#lgPass","secret123")
    await pg.click('[data-lg="owner-go"]');await pg.wait_for_selector("#lock",state="hidden");await pg.wait_for_timeout(1200)
async def main():
    users={"sabziexpress3600@gmail.com":{"uid":"own","pw":"secret123"}}
    async with async_playwright() as p:
        b=await p.chromium.launch()
        pg=await page(b,{},users);await owner(pg)
        await pg.evaluate("S.tab='set';showTab()");await pg.wait_for_timeout(300);await pg.click("[data-migrate]");await pg.wait_for_timeout(2500)
        await pg.evaluate("S.tab='bill';showTab()");await pg.wait_for_timeout(300)
        await pg.evaluate("""(()=>{S.items.push(
          {id:'tpc',name:'PINK SWISS ROLL CAKE 1 PC',short:'SWISS ROLL CAKE 1 PC',hi:'स्विस रोल केक (खुला पीस)',cat:'bakery',sub:'cake',unit:'pc',sale:10,mrp:10,code:'9101',barcode:ean13('200000091010'),track:true,active:true,emoji:'🍰'},
          {id:'tpk',name:'PINK SWISS ROLL CAKE PACKET (10 PC)',short:'SWISS ROLL CAKE PKT',hi:'स्विस रोल केक (पूरा पैकेट)',cat:'bakery',sub:'cake',unit:'pc',sale:100,mrp:100,packOf:'tpc',perPack:10,code:'9102',barcode:ean13('200000091020'),track:false,active:true,emoji:'🍰'},
          {id:'tkk',name:'KAJU KATLI',hi:'काजू कतली',cat:'mithai',unit:'kg',sale:560,pcRate:15,pcWt:20,code:'9103',active:true,emoji:'🍬'},
          {id:'tkn',name:'MILK CAKE',hi:'मिल्क केक',cat:'mithai',unit:'kg',sale:440,code:'9104',active:true,emoji:'🍬'});
          S.pstock.tpc={qty:40};S.cart.length=0;refreshAfterCart()})()""")
        # 1. स्कैन: पीस ₹10, पैकेट ₹100
        await pg.evaluate("handleScan(item('tpc').barcode)");await pg.wait_for_timeout(300)
        await pg.evaluate("handleScan(item('tpk').barcode)");await pg.wait_for_timeout(300)
        c=await pg.evaluate("S.cart.map(l=>[l.id,l.qty,l.amt])");print("cart",c)
        assert ['tpc',1,10] in c and ['tpk',1,100] in c, c
        pairs=await pg.evaluate("trackedPairs(S.cart,-1)");print("stock",pairs)
        assert sum(q for i,q in pairs if i=='tpc')==-11, pairs
        # 2. "दो भाव" लेबल — दोनों सामान पर, बारकोड अपना-अपना
        for sk in ["50x25","40x30"]:
            r=await pg.evaluate(f"""(()=>{{const o={{}};for(const id of ['tpc','tpk']){{const it=item(id),P=SL.pairOf(it);const cv=SL.canvasFor(it,{{}},null,'{sk}');
              o[id]={{pc:P&&P.pc.id,pk:P&&P.pk.id,n:P&&P.n,me:cv._pair,bc:!!cv._bc,top:cv._top,bcY:cv._bc&&cv._bc.y,w:cv.width,h:cv.height,code:SL.dataOf(it,{{}}).bc,u:cv.toDataURL()}}}}return o}})()""")
            for id_,me in [('tpc','pc'),('tpk','pk')]:
                x=r[id_];assert x['pc']=='tpc' and x['pk']=='tpk' and x['n']==10 and x['me']==me and x['bc'], (sk,id_,{k:v for k,v in x.items() if k!='u'})
                assert x['top']<=x['bcY'], ("लिखाई बारकोड पर चढ़ी",sk,id_,x['top'],x['bcY'])
                import base64;open(os.path.join(SHOTS,f"pcpack-label-{id_}-{sk}.png"),"wb").write(base64.b64decode(x['u'].split(",")[1]))
            assert r['tpc']['code']!=r['tpk']['code']
        # ड्रॉ के अंदर दोनों भाव लिखे गए (canvas fillText पकड़ो)
        txt=await pg.evaluate("""(()=>{const T=[],o=CanvasRenderingContext2D.prototype.fillText;CanvasRenderingContext2D.prototype.fillText=function(t,...a){T.push(String(t));return o.call(this,t,...a)};
          try{SL.canvasFor(item('tpk'),{},null,'50x25')}finally{CanvasRenderingContext2D.prototype.fillText=o}return T})()""")
        print("label",txt);assert "₹10" in txt and "₹100" in txt and any("खुला पीस" in t for t in txt) and any("पूरा पैकेट" in t and "10 पीस" in t for t in txt), txt
        # जोड़ी न हो तो पुराना लेबल ही
        assert await pg.evaluate("SL.pairOf(item('tkn'))") is None
        assert await pg.evaluate("SL.canvasFor(item('tpc'),{},Object.assign(SL.cfg()),'50x25')._pair")=="pc"
        # छापने की लिस्ट में अलग-अलग पंक्ति + "दो भाव"
        await pg.evaluate("SL.clear();SL.tap(item('tpc'),2);SL.tap(item('tpk'),1)");await pg.wait_for_timeout(150)
        q=await pg.evaluate("JSON.parse(localStorage.getItem('se_lq')).map(r=>[r.id,r.n])");print("lq",q)
        assert sorted(r[0] for r in q)==['tpc','tpk'] and all(r[1]>=1 for r in q), q  # पीस और पैकेट अलग-अलग पंक्ति
        # 3. मिठाई पीस-भाव: टाइल
        await pg.evaluate("S.q='katli';$('#q').value='katli';renderBill()");await pg.wait_for_timeout(300)
        t=await pg.evaluate("cardHTML(item('tkk'))");assert "1 पीस ₹15" in t, t
        assert "1 पीस ₹" not in (await pg.evaluate("cardHTML(item('tkn'))")), "pcRate नहीं = टाइल पुरानी"
        # टैग
        txt=await pg.evaluate("""(()=>{const T=[],o=CanvasRenderingContext2D.prototype.fillText;CanvasRenderingContext2D.prototype.fillText=function(t,...a){T.push(String(t));return o.call(this,t,...a)};
          try{for(const st of ['royal','band','clean'])SMT.draw(item('tkk'),{...SMT.cfg(),style:st},'50x25')}finally{CanvasRenderingContext2D.prototype.fillText=o}return T})()""")
        assert txt.count("1 पीस ₹15")==3 and "₹560" in txt, txt
        txt2=await pg.evaluate("""(()=>{const T=[],o=CanvasRenderingContext2D.prototype.fillText;CanvasRenderingContext2D.prototype.fillText=function(t,...a){T.push(String(t));return o.call(this,t,...a)};
          try{SMT.draw(item('tkn'),null,'50x25')}finally{CanvasRenderingContext2D.prototype.fillText=o}return T})()""")
        assert not any("पीस ₹" in t for t in txt2), txt2
        cv=await pg.evaluate("SMT.draw(item('tkk'),null,'50x25').toDataURL()");open(os.path.join(SHOTS,"pcpack-mtag.png"),"wb").write(base64.b64decode(cv.split(",")[1]))
        # वज़न-पॉपअप: पीस में − 2 + = ₹30
        await pg.evaluate("S.cart.length=0;refreshAfterCart();openQty(item('tkk'))");await pg.wait_for_timeout(250)
        assert await pg.locator(".qpop .qpc").count()==1,"पीस वाला हिस्सा"
        await pg.click(".qpc [data-pcp]");await pg.wait_for_timeout(80)
        assert (await pg.inner_text("#pcA")).strip()=="= ₹30", await pg.inner_text("#pcA")
        await pg.screenshot(path=os.path.join(SHOTS,"pcpack-popup.png"))
        await pg.click(".qpc [data-pcadd]");await pg.wait_for_timeout(250)
        L=await pg.evaluate("S.cart.map(l=>({id:l.id,pcs:l.pcs,amt:l.amt,qty:l.qty,unit:l.unit,name:l.name,q:lq(l),r:lr(l)}))");print(L)
        assert len(L)==1 and L[0]['pcs']==2 and L[0]['amt']==30 and abs(L[0]['qty']-0.04)<1e-9 and L[0]['unit']=='kg' and L[0]['q']=="2 पीस" and L[0]['r']==15 and "@₹15" in L[0]['name'], L
        # किलो रास्ता वैसा ही, पीस लाइन से अलग
        await pg.evaluate("openQty(item('tkk'))");await pg.wait_for_timeout(200)
        await pg.click('.qpop [data-q="0.5"]');await pg.wait_for_timeout(250)
        L=await pg.evaluate("S.cart.map(l=>[l.id,l.qty,l.amt,l.pcs||0])");print(L)
        assert ['tkk',0.5,280,0] in L and len(L)==2, L
        await pg.evaluate("openQty(item('tkn'))");await pg.wait_for_timeout(200)
        assert await pg.locator(".qpop .qpc").count()==0,"pcRate नहीं = पुराना पॉपअप"
        await pg.evaluate("closeSheet()")
        # पीस लाइन दबाओ → सिर्फ़ गिनती बदलो
        i=await pg.evaluate("S.cart.findIndex(l=>l.pcs)")
        await pg.evaluate(f"openQty(item('tkk'),{i})");await pg.wait_for_timeout(200)
        assert await pg.locator(".qpop #qIn").count()==0 and await pg.locator(".qpop .qpc").count()==1
        await pg.click(".qpc [data-pcp]");await pg.click(".qpc [data-pcadd]");await pg.wait_for_timeout(200)
        assert await pg.evaluate("S.cart.find(l=>l.pcs).pcs")==3 and await pg.evaluate("S.cart.find(l=>l.pcs).amt")==45
        # ⚡🍬 पट्टी: "₹560/किलो · ₹15/पीस" + पीस बटन
        await pg.evaluate("SFF.saveCtr&&SFF.saveCtr([...SFF.ctrIds(),'tkk']);SFF.sheet('mt')");await pg.wait_for_timeout(400)
        if await pg.locator('[data-mtpc="tkk"]').count()==0:
            await pg.evaluate("SFF.ctrSorted=()=>['tkk'];SFF.sheet('mt')");await pg.wait_for_timeout(300)
        assert await pg.locator('[data-mtpc="tkk"]').count()==1,"पीस बटन"
        tt=await pg.inner_text('[data-mtadd="tkk"]');assert "₹15/पीस" in tt.replace(" ",""), tt
        await pg.click('[data-mtpc="tkk"]');await pg.wait_for_timeout(250)
        assert await pg.evaluate("S.cart.find(l=>l.pcs).pcs")==4,"+1 पीस"
        assert await pg.locator("#mtBody").count()==1,"शीट खुली रहे"
        await pg.screenshot(path=os.path.join(SHOTS,"pcpack-mt.png"))
        await pg.evaluate("closeSheet()")
        # रसीद में "4 pc" × ₹15
        rc=await pg.evaluate("""(()=>{const T=[],o=CanvasRenderingContext2D.prototype.fillText;CanvasRenderingContext2D.prototype.fillText=function(t,...a){T.push(String(t));return o.call(this,t,...a)};
          try{const b={no:1,lines:S.cart.slice(),total:S.cart.reduce((a,l)=>a+l.amt,0),ts:Date.now(),date:today(),mode:'cash'};SE.receiptCanvas(b,{fq})}catch(e){T.push('ERR '+e.message)}finally{CanvasRenderingContext2D.prototype.fillText=o}return T})()""")
        print("receipt", [t for t in rc if "pc" in t or "ERR" in t][:6])
        assert any("4 pc" in t for t in rc) and not any(t.startswith("ERR") for t in rc), rc
        await b.close()
    assert not errs, errs
    print("✅ पूरा टेस्ट पास — खुला पीस / पूरा पैकेट भाव और मिठाई पीस-भाव")
asyncio.run(main())
