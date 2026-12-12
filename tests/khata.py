"""📒🏢 उधार·संस्था बिल-रजिस्टर (se-khata.js) + श्रेणी-पट्टी क्रम + सब्ज़ी-पहले बग + स्कैनर बटन + ट्रे (02-12)
python3 tests/khata.py www <shots>"""
import asyncio, os, sys, threading, http.server, functools, json
from playwright.async_api import async_playwright
WWW=os.path.abspath(sys.argv[1]);SH=sys.argv[2] if len(sys.argv)>2 else "/tmp/shots";os.makedirs(SH,exist_ok=True)
H=os.path.dirname(os.path.abspath(__file__));MOCK=open(H+"/mock-firebase.js").read()
srv=http.server.ThreadingHTTPServer(("127.0.0.1",8813),functools.partial(http.server.SimpleHTTPRequestHandler,directory=WWW));srv.RequestHandlerClass.log_message=lambda *a:None
threading.Thread(target=srv.serve_forever,daemon=True).start()
R={"items":[{"id":"aalu","n":"आलू","e":"Potato","u":"kg","s":30,"c":"sabzi"},{"id":"tamatar","n":"टमाटर","e":"Tomato","u":"kg","s":40,"c":"sabzi"}],"ts":0}
def ok(c,m):
  if not c: print("❌",m);sys.exit(1)
  print("✓",m)
async def main():
  errs=[]
  async with async_playwright() as p:
    b=await p.chromium.launch();pg=await (await b.new_context(viewport={"width":390,"height":844},service_workers="block")).new_page()
    pg.on("pageerror",lambda e:errs.append(str(e)))
    await pg.add_init_script("window.__MOCK__={};window.__USERS__={};localStorage.clear();localStorage.setItem('se_sx',JSON.stringify(%s));"%json.dumps(R))
    await pg.route("**/lib/vendor.js",lambda r:r.fulfill(body=MOCK,content_type="application/javascript"))
    await pg.route("**/config.js",lambda r:r.fulfill(body="window.SE_CONFIG={stores:{sabji:{pid:'x',key:'y',base:'https://ex.com/'}}};",content_type="application/javascript"))
    await pg.route("**/firestore.googleapis.com/**",lambda r:r.fulfill(status=503,body=""))
    await pg.route("**/migrate.json",lambda r:r.fulfill(body=open(H+"/fixture-migrate.json").read(),content_type="application/json"))
    await pg.goto("http://127.0.0.1:8813/index.html");await pg.wait_for_timeout(1800)
    # 🥬 बग: "सब" में सब्ज़ी सबसे पहले नहीं; श्रेणी-क्रम; ⭐ फ़ेवरेट आख़िर; बाएँ स्कैनर
    r=await pg.evaluate("""async()=>{S.tab='bill';S.cat='all';showTab();await new Promise(r=>setTimeout(r,300));
      const ids=[...document.querySelectorAll('#grid [data-item]')].map(x=>x.dataset.item);const cats=[...document.querySelectorAll('#cats [data-cat],#cats [data-flt="fav"]')].map(x=>x.dataset.cat||'fav');
      return {first:ids[0]||'',sxAt:ids.findIndex(i=>i.startsWith('sx-')),n:ids.length,cats,scan:!!document.querySelector('#lgBtn svg.lgscan')}}""")
    ok(r["n"]>2 and not r["first"].startswith("sx-") and r["sxAt"]>r["n"]-3,"ऐप खुलते ही 'सब' में सब्ज़ी सबसे पहले नहीं (आख़िर में) "+str(r["first"]))
    ok(r["cats"][:3]==["all","sabzi","fast"] and r["cats"][-1]=="fav","श्रेणी: सब · सब्ज़ी · नाश्ता … ⭐ फ़ेवरेट आख़िर "+str(r["cats"]))
    ok(r["scan"],"बाएँ कोने का बटन = स्कैनर निशान")
    await pg.evaluate("S.top7={'sx-tamatar':9,'sx-aalu':2};S.cat='sabzi';renderBill()");await pg.wait_for_timeout(200)
    ok(await pg.evaluate("document.querySelector('#grid [data-item]').dataset.item")=="sx-tamatar","🥬 सब्ज़ी: सबसे ज़्यादा बिकी (टमाटर) सबसे पहले")
    # 🔝 ट्रे: नया जोड़ा ऊपर बड़ा
    await pg.evaluate("S.cat='all';renderBill();const L=S.items.filter(i=>!i.sx&&!i.virtual&&i.active!==false&&isPc(i.unit)).slice(0,2);L.forEach(i=>{if(!(+i.sale>0))i.sale=10});quickAdd(L[0],1);window._t=L")
    await pg.wait_for_timeout(200);await pg.evaluate("quickAdd(_t[1],1)");await pg.wait_for_timeout(250)
    t=await pg.evaluate("[...document.querySelectorAll('#ctray .ctr')].map(x=>[x.classList.contains('ctbig'),S.cart[+x.dataset.cti].id])")
    ok(len(t)==2 and t[0][0] and t[0][1]==await pg.evaluate("_t[1].id") and not t[1][0],"ट्रे: आख़िरी जोड़ा सबसे ऊपर बड़ा, पहला नीचे छोटा")
    await pg.evaluate("quickAdd(_t[0],1)");await pg.wait_for_timeout(250)
    ok(await pg.evaluate("S.cart[+document.querySelector('#ctray .ctr.ctbig').dataset.cti].id===_t[1].id"),"ट्रे: पुराना सामान बढ़ाया तो वह ऊपर नहीं कूदता (अपनी जगह)")
    c=await pg.evaluate("getComputedStyle(document.querySelector('#ctray .ctr.ctbig .ctn b')).color");ok(c in ("rgb(17, 24, 39)",),"बड़ी पंक्ति की लिखावट गहरी "+c)
    await pg.screenshot(path=SH+"/k1-tray.png")
    await pg.evaluate("S.cart=[];refreshAfterCart()")
    # 📒🏢 रजिस्टर: आज 1 उधार + 1 संस्था, कल (कैश) 1 संस्था, जमा
    await pg.evaluate("""(()=>{const t=today(),y=(()=>{const x=new Date();x.setDate(x.getDate()-1);return today(x)})();S.isOwner=true;S.billsDate=t;
      const ln=[{id:'a',name:'PARLE-G 70G',qty:2,unit:'pc',rate:10,amt:20}];
      S.dayBills=[{no:'L02-1',ts:Date.now()-6e5,date:t,mode:'udhar',partyId:'p1',partyName:'रमेश जी',lines:ln,total:20,pay:{udhar:20},byName:'मुकेश भाई'},
        {no:'L02-2',ts:Date.now()-3e5,date:t,mode:'inst',partyName:'मारवाड़ रसोई',lines:ln.concat([{id:'b',name:'AMUL GOLD 500ML',qty:4,unit:'pc',rate:33,amt:132}]),total:152,byName:'मनोहर जी'},
        {no:'L02-3',ts:Date.now()-1e5,date:t,mode:'walk',partyName:'VIP',lines:ln,total:20,pay:{cash:20},byName:'मुकेश भाई'}];
      SKT.days[y]={t:Date.now(),b:[{no:'L01-9',ts:Date.now()-864e5,date:y,mode:'inst',partyName:'मारवाड़ रसोई',lines:ln,total:20,byName:'मुकेश भाई'}]};
      S.parties=[{id:'p1',name:'रमेश जी',phone:'9999999999'}];S.ledger=[{id:'L02-1',ts:Date.now()-6e5,date:t,partyId:'p1',partyName:'रमेश जी',type:'udhar',amt:20,billNo:'L02-1',byName:'मुकेश भाई'},
        {id:'j1',ts:Date.now()-2e5,date:t,partyId:'p1',partyName:'रमेश जी',type:'jama',amt:10,mode:'upi',byName:'मुकेश भाई'}];
      SKT.f={from:y,to:t,kind:'all',q:'',who:''};SKT.seg='reg';S.tab='udhar';showTab()})()""");await pg.wait_for_timeout(400)
    txt=await pg.inner_text("#p-udhar")
    ok(await pg.locator("#p-udhar .skt-r").count()==4 and "मारवाड़ रसोई" in txt and "रमेश जी" in txt and "L02-3" not in txt,"रजिस्टर: 2 दिन के उधार+संस्था+जमा (नकद बिल नहीं)")
    await pg.screenshot(path=SH+"/k2-register.png",full_page=True)
    await pg.click('[data-sktk="inst"]');await pg.wait_for_timeout(200)
    ok(await pg.locator("#p-udhar .skt-r").count()==2,"🏢 संस्था फ़िल्टर: दोनों दिन के चालान")
    await pg.fill("#sktQ","amul");await pg.wait_for_timeout(500)
    ok(await pg.locator("#p-udhar .skt-r").count()==1,"सामान के नाम से खोज (amul) → 1 चालान")
    await pg.click("#p-udhar .skt-r");await pg.wait_for_timeout(400)
    ok(await pg.evaluate("!!document.querySelector('#sheet .scrim')") and "L02-2" in await pg.inner_text("#sheet"),"टैप = वही बिल खुला (WhatsApp/PDF वहीं)")
    await pg.screenshot(path=SH+"/k3-open.png")
    await pg.evaluate("closeSheet();SKT.f.q='';SKT.f.kind='jama';SKT.render()");await pg.wait_for_timeout(200)
    ok(await pg.locator("#p-udhar .skt-r.jama").count()==1,"💰 जमा/पेमेंट फ़िल्टर")
    # पार्टी के खाते की उधार पंक्ति = बिल खुले
    await pg.evaluate("closeSheet();openParty('p1')");await pg.wait_for_timeout(300)
    await pg.click('#sheet [data-skob="L02-1"]');await pg.wait_for_timeout(400)
    ok("L02-1" in await pg.inner_text("#sheet") and await pg.locator("#sheet [data-sharepdf]").count()==1,"खाते की 'उधार · बिल' पंक्ति → बिल खुला")
    # रिपोर्ट: आज का उधार · संस्था
    await pg.evaluate("closeSheet()");h=await pg.evaluate("SKT.todayHTML()")
    ok("L02-1" in h and "L02-2" in h and "L02-3" not in h and "data-skob" in h,"रिपोर्ट: आज के उधार/संस्था बिल, टैप पर खुलें")
    # साथी: रजिस्टर दिखे, रकम-जोड़ नहीं
    await pg.evaluate("S.isOwner=false;SKT.f.kind='all';SKT.render()");await pg.wait_for_timeout(200)
    ok(await pg.locator("#p-udhar .skt-r").count()>=3 and await pg.locator("#p-udhar .kpis").count()==0,"साथी: सूची + बिल खुलना, कुल रकम नहीं")
    await pg.evaluate("S.isOwner=true;SKT.seg='khata';renderUdhar()");ok(await pg.locator("#p-udhar [data-party]").count()>=1,"👥 खाते वाला पुराना दृश्य वैसा ही")
    # 🔒 12-12: उधार भरोसा-पट्टी + पूरी बही CSV + खाते का पूरा हिसाब
    ok(await pg.locator("#p-udhar .skt-safe").count()==1 and await pg.locator("#p-udhar [data-sktcsv]").count()==1,"🔒 उधार सुरक्षित पट्टी + 📥 बही (मालिक)")
    csv=await pg.evaluate("SKT.csv()")
    ok("रमेश जी" in csv and "उधार" in csv and "जमा" in csv and csv.strip().split("\n")[-1].endswith(",10"),"CSV: हर लेन-देन + चलता बाकी (20-10=10)")
    st=await pg.evaluate("SKT.stmtText('p1')")
    ok("कुल बाकी: ₹10" in st and "L02-1" in st,"WhatsApp पूरा हिसाब")
    await pg.evaluate("openParty('p1')");await pg.wait_for_timeout(300)
    ok(await pg.locator("#sheet [data-sktst]").count()==1,"खाते में 📄 पूरा हिसाब बटन")
    await pg.evaluate("closeSheet();S.isOwner=false;renderUdhar()");await pg.wait_for_timeout(200)
    ok(await pg.locator("#p-udhar .skt-safe").count()==1 and await pg.locator("#p-udhar [data-sktcsv]").count()==0,"साथी: पट्टी दिखे, बही-डाउनलोड नहीं")
    await pg.evaluate("S.isOwner=true;renderUdhar()")
    await pg.screenshot(path=SH+"/k4-safe.png")
    ok(not errs,"JS error नहीं "+str(errs[:2]))
  print("✅ उधार·संस्था रजिस्टर टेस्ट पास")
asyncio.run(main())
