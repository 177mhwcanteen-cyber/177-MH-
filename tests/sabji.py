"""🥬 सब्ज़ी एक्सप्रेस की सब्ज़ी 177 के बिल में (se-sabji.js) — python3 tests/sabji.py www <shots>"""
import asyncio, os, sys, threading, http.server, functools, json, time
from playwright.async_api import async_playwright
WWW=os.path.abspath(sys.argv[1]);SH=sys.argv[2] if len(sys.argv)>2 else "/tmp/shots";os.makedirs(SH,exist_ok=True)
H=os.path.dirname(os.path.abspath(__file__));MOCK=open(H+"/mock-firebase.js").read()
srv=http.server.ThreadingHTTPServer(("127.0.0.1",8811),functools.partial(http.server.SimpleHTTPRequestHandler,directory=WWW));srv.RequestHandlerClass.log_message=lambda *a:None
threading.Thread(target=srv.serve_forever,daemon=True).start()
R={"items":[{"id":"aalu","n":"आलू","e":"Potato","u":"kg","s":30,"c":"sabzi","p":"img/aalu.jpg"},{"id":"dhaniya","n":"धनिया","e":"Coriander","u":"kg","s":200,"c":"patta"},{"id":"kela","n":"केला","e":"Banana","u":"kg","s":50,"c":"fal"},{"id":"methi","n":"मेथी","e":"Methi","u":"gaddi","s":10,"c":"patta"}],"ts":int(time.time()*1000)}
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
    await pg.goto("http://127.0.0.1:8811/index.html");await pg.wait_for_timeout(1800)
    r=await pg.evaluate("""async()=>{S.tab='bill';showTab();await new Promise(r=>setTimeout(r,200));document.querySelector('[data-cat="sabzi"]').click();await new Promise(r=>setTimeout(r,300));
      return {ids:S.items.filter(i=>i.sx).map(i=>i.id),tiles:[...document.querySelectorAll('#grid [data-item^="sx-"]')].length,bar:!!document.querySelector('#sxbarw .sxbar'),
        ph:SE.photoSrc(item('sx-aalu')),virt:S.items.filter(i=>i.sx).every(i=>i.virtual&&i.cat==='sabzi'),patta:item('sx-dhaniya').sub,fal:item('sx-kela').sub}}""")
    ok(r["ids"]==["sx-aalu","sx-dhaniya","sx-kela","sx-methi"],"4 सब्ज़ी आभासी सामान बनीं");ok(r["tiles"]==4 and r["bar"],"🥬 चिप पर 4 टाइल + भाव-पट्टी")
    ok(r["ph"]=="https://ex.com/img/aalu.jpg","फोटो सब्ज़ी एक्सप्रेस की साइट से");ok(r["virt"] and r["patta"]=="patta" and r["fal"]=="fruit","virtual + श्रेणी")
    # 🥬 12-12 रात (विक्रम जी का स्क्रीनशॉट): 360px पर हर टाइल पर पूरा भाव "₹40 / किलो", कभी "…/⁝" नहीं; पतली पट्टी; "सब" एक बार; चुनी चिप पूरी
    for th in ("light","dark"):
      await pg.set_viewport_size({"width":360,"height":800});await pg.evaluate("t=>{document.documentElement.setAttribute('data-theme',t);S.cat='all';renderBill();document.querySelector('[data-cat=\"sabzi\"]').click()}",th);await pg.wait_for_timeout(400)
      t=await pg.evaluate("""()=>[...document.querySelectorAll('#grid [data-item^="sx-"]')].map(c=>{const pr=c.querySelector('.pr'),b=pr.querySelector('b'),u=pr.querySelector('.pu'),cr=c.getBoundingClientRect(),
        pa=getComputedStyle(pr,'::after');return {id:c.dataset.item,b:b?b.textContent:'',bc:b?b.scrollWidth-b.clientWidth:9,pu:u?u.textContent:'',ov:pr.scrollWidth-pr.clientWidth,txt:pr.textContent,
        add:pa.content,w:Math.round(cr.width),fit:b?Math.round(cr.right-b.getBoundingClientRect().right):-1}})""")
      print(th,t)
      ok(all(x["b"].startswith("₹") and x["bc"]<=1 and x["ov"]<=1 and "…" not in x["txt"] and "⁝" not in x["txt"] for x in t),th+": 360px पर हर सब्ज़ी-टाइल पर पूरा भाव, कुछ कटा नहीं")
      ok([x["pu"] for x in t]==["/ किलो","/ किलो","/ किलो","/ गड्डी"],th+": इकाई — किलो / गड्डी (सब्ज़ी एक्सप्रेस की असली इकाई)")
      ok(all("तौलें" in x["add"] for x in t if x["id"]!="sx-methi"),th+": किलो वाली पर उसी सीध में ⚖ तौलें")
      g=await pg.evaluate("""()=>{const c=document.getElementById('cats'),a=c.querySelector('[data-cat="sabzi"]'),r=a.getBoundingClientRect(),cr=c.getBoundingClientRect(),
        bar=document.querySelector('#sxbarw .sxbar');return {cut:Math.round(r.right-cr.right),subs:[...document.querySelectorAll('#cats2 .chip')].map(x=>x.textContent.trim()),
        bh:Math.round(bar.getBoundingClientRect().height),bt:bar.textContent,small:[...bar.querySelectorAll('button')].filter(x=>{const q=x.getBoundingClientRect();return q.height<38||q.width<38}).length}}""")
      print(th,g)
      ok(g["cut"]<=0,th+": चुनी 🥬 श्रेणी-चिप पट्टी में पूरी दिखे (आधी नहीं कटी)")
      ok("सब" not in g["subs"] and len(g["subs"])==3,th+": नीचे की पट्टी में 'सब' दोबारा नहीं")
      ok(g["bh"]<=44 and "आज का भाव" in g["bt"] and "बजे" in g["bt"] and "दिस" not in g["bt"] and g["small"]==0,th+": भाव-पट्टी एक पतली लाइन 'आज का भाव · … बजे', बटन ≥38px")
      await pg.screenshot(path=SH+"/sabji-board-%s.png"%th)
    await pg.evaluate("document.documentElement.setAttribute('data-theme','light')")
    # उप-श्रेणी: दबाओ = चुनी (✕), फिर दबाओ = सब
    await pg.click('#cats2 [data-sub="patta"]');await pg.wait_for_timeout(200)
    a=await pg.evaluate("[S.sub,document.querySelectorAll('#grid [data-item^=\"sx-\"]').length]");ok(a==["patta",2],"🌿 पत्तेदार चुनी: 2 टाइल %s"%a)
    await pg.click('#cats2 .chip[aria-pressed="true"]');await pg.wait_for_timeout(200)
    ok(await pg.evaluate("S.sub==='all'&&document.querySelectorAll('#grid [data-item^=\"sx-\"]').length===4"),"चुनी चिप दोबारा दबाई = सब (4 टाइल)")
    # मालिक: पट्टी दबाने पर ब्योरा; साथी: ब्योरा-बटन नहीं
    o=await pg.evaluate("""async()=>{const W=t=>new Promise(r=>setTimeout(r,t));S.isOwner=true;SSX.syncBar();const b=document.querySelector('#sxbarw [data-sxinfo]');if(!b)return 'no-btn';b.click();await W(80);
      const i=document.querySelector('#sxbarw .sxinfo');const t=i?i.textContent:'';S.isOwner=false;SSX.info=false;SSX.syncBar();return [t,!!document.querySelector('#sxbarw [data-sxinfo]'),!!document.querySelector('#sxbarw .sxinfo')]}""")
    print(o);ok(isinstance(o,list) and "4 सब्ज़ी-फल" in o[0] and "सब्ज़ी एक्सप्रेस" in o[0] and not o[1] and not o[2],"मालिक को दबाने पर ब्योरा, साथी को सिर्फ़ पतली लाइन")
    # ⚖ तौलें → वज़न-पैड में भाव, 500 = ₹15
    await pg.evaluate("S.cart=[];refreshAfterCart();S.cat='sabzi';renderBill()");await pg.wait_for_timeout(200)
    await pg.click('#grid [data-item="sx-aalu"] .pr');await pg.wait_for_timeout(350)
    hd=await pg.evaluate("(document.querySelector('.qpop .qrt')||{}).textContent||''");print("पैड",hd);ok(hd.startswith("₹30 / किलो"),"वज़न-पैड में भाव '₹30 / किलो'")
    await pg.fill("#qIn","500");await pg.wait_for_timeout(100);await pg.screenshot(path=SH+"/sabji-pad.png");await pg.click("[data-add]");await pg.wait_for_timeout(300)
    c=await pg.evaluate("S.cart.map(l=>[l.id,l.qty,l.rate,l.amt])");ok(c==[["sx-aalu",0.5,30,15]],"तौलें → 500 ग्राम आलू = ₹15 बिल में %s"%c)
    await pg.evaluate("S.cart=[];refreshAfterCart()");await pg.set_viewport_size({"width":390,"height":844})
    await pg.evaluate("S.cat='all';renderBill()");await pg.fill("#q","potato 1.5");await pg.wait_for_timeout(400)
    await pg.click('#grid [data-item="sx-aalu"] .tile');await pg.wait_for_timeout(400)
    c=await pg.evaluate("S.cart.map(l=>[l.id,l.qty,l.rate,l.amt])");ok(c==[["sx-aalu",1.5,30,45]],"खोज 'potato 1.5' → 1.5 किलो ₹45")
    # 🏪 08-12: 177 का अपना भाव (सिर्फ़ 177 में; सब्ज़ी एक्सप्रेस का वैसा ही) — साथी भी
    await pg.evaluate("S.demo=false;S.db=firebase.firestore();S.uid='u2';S.isOwner=false;SR.rateSheet(item('sx-kela'))")
    ok(await pg.evaluate("!!document.querySelector('.sx-rp #sxRn')"),"🥬 भाव-मोड: सब्ज़ी पर 177 का भाव-पॉपअप")
    await pg.fill("#sxRn","60");await pg.click("[data-sxsave]");await pg.wait_for_timeout(400)
    r=await pg.evaluate("""async()=>{const d=await firebase.firestore().doc('days/_sx/meta/rate').get();const it=item('sx-kela');
      const pl=await firebase.firestore().collection('priceLog').get();return [it.sale,it.sxBase,it.sxLoc,(d.data().r['sx-kela']||{}).s,pl.docs.map(x=>x.data()).filter(x=>x.sx&&x.itemId==='sx-kela').length]}""")
    ok(r==[60,50,1,60,1],"177 में केला ₹60 (सब्ज़ी एक्सप्रेस ₹50 वैसा ही), priceLog में दर्ज: %s"%r)
    await pg.evaluate("SPC.editPop(item('sx-kela'))");await pg.click("[data-sxback]");await pg.wait_for_timeout(400)
    ok(await pg.evaluate("item('sx-kela').sale===50&&!item('sx-kela').sxLoc&&!Object.keys(SSX.ovr).length"),"↩ वापस सब्ज़ी एक्सप्रेस का भाव")
    await pg.evaluate("S.settings.sxOff=true;SSX.merge()");ok(await pg.evaluate("!S.items.some(i=>i.sx)"),"मालिक बंद करे (settings.sxOff) तो हट जाएँ")
    await pg.screenshot(path=SH+"/sabji.png")
    ok(not errs,"JS error नहीं "+str(errs[:2]))
  print("✅ सब्ज़ी-177 टेस्ट पास")
asyncio.run(main())
