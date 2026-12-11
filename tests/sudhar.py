"""🛠️ सुधार (se-sudhar.js) + 📍 रैक जाँच (se-rkx.js "jch") + ट्रे में ⚖️/₹ (02-12) — python3 tests/sudhar.py www <shots>"""
import asyncio, os, sys, threading, http.server, functools, json
from playwright.async_api import async_playwright
WWW=os.path.abspath(sys.argv[1]);SH=sys.argv[2] if len(sys.argv)>2 else "/tmp/shots";os.makedirs(SH,exist_ok=True)
H=os.path.dirname(os.path.abspath(__file__));MOCK=open(H+"/mock-firebase.js").read()
srv=http.server.ThreadingHTTPServer(("127.0.0.1",8814),functools.partial(http.server.SimpleHTTPRequestHandler,directory=WWW));srv.RequestHandlerClass.log_message=lambda *a:None
threading.Thread(target=srv.serve_forever,daemon=True).start()
def ok(c,m):
  if not c: print("❌",m);sys.exit(1)
  print("✓",m)
async def main():
  errs=[]
  async with async_playwright() as p:
    b=await p.chromium.launch();pg=await (await b.new_context(viewport={"width":390,"height":844},service_workers="block")).new_page()
    pg.on("pageerror",lambda e:errs.append(str(e)))
    await pg.add_init_script("window.__MOCK__={};window.__USERS__={};if(window===window.top)localStorage.clear();")
    await pg.route("**/lib/vendor.js",lambda r:r.fulfill(body=MOCK,content_type="application/javascript"))
    await pg.route("**/config.js",lambda r:r.fulfill(body="window.SE_CONFIG={};",content_type="application/javascript"))
    await pg.route("**/firestore.googleapis.com/**",lambda r:r.fulfill(status=503,body=""))
    await pg.route("**/migrate.json",lambda r:r.fulfill(body=open(H+"/fixture-migrate.json").read(),content_type="application/json"))
    await pg.goto("http://127.0.0.1:8814/index.html");await pg.wait_for_timeout(1800)
    await pg.evaluate("""(()=>{S.isOwner=true;S.staff='मुकेश भाई';const P=S.items.filter(i=>!i.virtual&&i.unit==='pc'&&i.id!=='xyz'&&!['fast','mela','mithai'].includes(mcat(i))).slice(0,4);window._P=P;
      P[0].sale=0;P[0].mrp=50;P[0].cost=10;/* 06-12 E2: सुधार में भी भाव-पहरा — साफ़ MRP/खरीद */P[1].mrp=0;P[1].sale=20;P[1].cat='kirana';P[2].rack='';P[2].sale=15;P[3].sale=12;P[3].rack='7-4';P[3].code='7777';P[0].rack='7-4';P[0].code='7778';
      S.tab='bill';S.toolsOpen=true;showTab()})()""");await pg.wait_for_timeout(300)
    ok(await pg.locator("[data-sudopen]").count()==1,"🧰 औज़ार में 🛠️ सुधार")
    await pg.click("[data-sudopen]");await pg.wait_for_timeout(300)
    ok(await pg.locator("#sudSheet .sd-f").count()>=9,"सुधार: कमियों के फ़िल्टर-खाने")
    await pg.screenshot(path=SH+"/s1-sudhar.png")
    # बिक्री भाव
    await pg.click('[data-sdf="sale"]');await pg.wait_for_timeout(200)
    pid=await pg.evaluate("_P[0].id")
    await pg.fill("#sdQ",await pg.evaluate("_P[0].code"));await pg.wait_for_timeout(500)
    await pg.fill(f'[data-sdin="{pid}"]',"60");await pg.click(f'[data-sdok="{pid}"]');await pg.wait_for_timeout(500)
    ok(await pg.evaluate("_P[0].sale")==0 and "MRP" in (await pg.text_content("#toast") or ""),"E2: MRP ₹50 से ऊपर ₹60 — सुधार में भी रुका")
    await pg.fill(f'[data-sdin="{pid}"]',"25");await pg.click(f'[data-sdok="{pid}"]');await pg.wait_for_timeout(600)
    ok(await pg.evaluate("_P[0].sale")==25 and await pg.locator(f'#sudSheet [data-sdrow="{pid}"]').count()==0,"भाव लिखा → सामान में लगा, सूची से हटा")
    # MRP
    await pg.click('[data-sdf="mrp"]');await pg.wait_for_timeout(200);p1=await pg.evaluate("_P[1].id");await pg.evaluate("_P[1].code=_P[1].code||'7776'");await pg.fill("#sdQ",await pg.evaluate("_P[1].code"));await pg.wait_for_timeout(500)
    await pg.fill(f'[data-sdin="{p1}"]',"25");await pg.click(f'[data-sdok="{p1}"]');await pg.wait_for_timeout(600)
    ok(await pg.evaluate("_P[1].mrp")==25,"MRP लगा")
    # रैक
    await pg.click('[data-sdf="rack"]');await pg.wait_for_timeout(200);p2=await pg.evaluate("_P[2].id");await pg.evaluate("_P[2].code='7779'");await pg.fill("#sdQ","7779");await pg.wait_for_timeout(500)
    await pg.fill(f'[data-sdin="{p2}"]',"6-5");await pg.click(f'[data-sdok="{p2}"]');await pg.wait_for_timeout(600)
    ok(await pg.evaluate("_P[2].rack")=="6-5","रैक लगा")
    # बारकोड → लेबल सूची
    await pg.click('[data-sdf="bc"]');await pg.wait_for_timeout(200)
    if await pg.locator("#sudSheet [data-sdlbl]").count():
      await pg.locator("#sudSheet [data-sdlbl]").first.click();await pg.wait_for_timeout(200)
      ok(await pg.evaluate("SL.count()")>=1,"बारकोड नहीं → 🏷️ लेबल-सूची में जुड़ा")
    await pg.screenshot(path=SH+"/s2-fix.png")
    L=await pg.evaluate("SUD.log.map(e=>[e.k,e.to])");ok(len(L)>=3 and ["sale",25] in L,"सुधार-लॉग "+str(L[:4]))
    h=await pg.evaluate("SUD.repHTML()");ok("आज के सुधार" in h and "बाकी कमियाँ" in h,"मालिक की रिपोर्ट: आज के सुधार + बाकी कमियाँ")
    ok("सुधार" in await pg.evaluate("SUD.auditText()"),"Claude के दिन-पैक में सुधार")
    await pg.click("[data-sdclose]");await pg.wait_for_timeout(200)
    # 📍 रैक जाँच
    await pg.evaluate("SRX.open()");await pg.wait_for_timeout(300)
    ok("रैक जाँच" in await pg.inner_text("#srxSheet .rx-bar"),"📍 रैक जाँच टैब पहले")
    # 📅 11-12: रोज़ 3 खानों की बारी — तय क्रम, अगला दिन अलग, आज की पट्टी दिखे
    bb=await pg.evaluate("(()=>{const a=SRX.baari('2026-12-11'),b=SRX.baari('2026-12-11'),c=SRX.baari('2026-12-12');return {a,b,c,h:document.querySelector('#srxSheet .rx-baari')?document.querySelector('#srxSheet .rx-baari').innerText:''}})()")
    ok(len(bb["a"])>=1 and bb["a"]==bb["b"] and (len(bb["a"])<3 or bb["a"]!=bb["c"]),"📅 रोज़ की बारी: "+str(bb["a"])+" → "+str(bb["c"]))
    ok("आज की बारी" in bb["h"],"📅 जाँच टैब में 'आज की बारी' पट्टी")
    await pg.evaluate("SRX.scan('7777')");await pg.wait_for_timeout(250)
    ok(await pg.locator("#rxMain .jrow").count()>=2 and "7-4" in await pg.inner_text("#rxMain"),"सामान स्कैन → उसका खाना 7-4 खुला, वहाँ का सारा सामान")
    await pg.evaluate("SRX.scan('7777')");await pg.wait_for_timeout(200)
    p3=await pg.evaluate("_P[3].id");ok(await pg.input_value(f'[data-jcn="{p3}"]')=="2","दोबारा स्कैन = +1 (2)")
    p2c=await pg.evaluate("_P[2].code||(_P[2].code='7779')");await pg.evaluate(f"SRX.scan('{p2c}')");await pg.wait_for_timeout(200)
    ok(await pg.locator(f'#rxMain .jrow.nw[data-jrow="{p2}"]').count()==1,"दूसरे खाने का सामान स्कैन = ➕ इसी खाने में नया")
    ok(await pg.locator(f'[data-jlq="{p2}"]').count()==1,"06-12: नया सामान स्कैन = उसी पंक्ति में 'कितने हैं?' पट्टी खुली")
    ok(await pg.locator(f'.jsw[data-jgone="{pid}"]').count()==1,"06-12: हर पंक्ति पर ⏻ है/नहीं स्विच")
    await pg.click(f'[data-jgone="{pid}"]');await pg.wait_for_timeout(150)
    await pg.screenshot(path=SH+"/s3-rack.png",full_page=True)
    await pg.click("[data-jdone]");await pg.wait_for_timeout(500)
    rep=await pg.evaluate("SRX.chkRepHTML()")
    ok("पहले" in rep and "नया इस खाने" in rep and "यहाँ नहीं मिला" in rep,"रिपोर्ट: पहले बनाम गिना, नया, नहीं मिला")
    ok("7-4" in json.dumps(await pg.evaluate("SRX.locs(_P[2]).map(l=>l.k)")),"नया सामान 7-4 में दर्ज")
    ok("7-4" not in json.dumps(await pg.evaluate(f"SRX.locs(item('{pid}')).map(l=>l.k)")) and await pg.evaluate(f"item('{pid}').active!==false"),"06-12: ⏻ 'यहाँ नहीं' = जाँच पूरी पर 7-4 से जगह हटी, सामान चालू")
    # 🏷️ गिनती + बारकोड + पंक्ति छिपे
    await pg.evaluate("SRX.scan('7777')");await pg.wait_for_timeout(250)
    await pg.evaluate("window.__pr=[];window.__slp=SL.print;SL.print=async r=>{__pr.push(r);return 1};0")
    ok(await pg.locator(f'[data-jlq="{p3}"]').count()==1,"06-12: खुले खाने (7-5) में स्कैन = यहाँ नया, 'कितने?' पट्टी अपने-आप")
    await pg.fill(f'[data-jlq="{p3}"]',"5");await pg.click(f'[data-jlgo="{p3}"][data-p="1"]');await pg.wait_for_timeout(250)
    pr=await pg.evaluate("__pr");ok(pr==[[{"id":p3,"n":5}]],f"06-12: 🏷️ 5 लिखा = 5 बारकोड छपे {pr}")
    ok(await pg.locator(f'#rxMain .jrow[data-jrow="{p3}"]').count()==0 and await pg.locator("[data-jshow]").count()==1,"06-12: छपते ही पंक्ति छिपी + 'पूरे (छिपे) — दिखाएँ'")
    await pg.click("[data-jshow]");await pg.wait_for_timeout(150)
    ok(await pg.input_value(f'[data-jcn="{p3}"]')=="5" and await pg.locator(f'#rxMain .jrow.hid[data-jrow="{p3}"]').count()==1,"06-12: दिखाएँ = छिपी पंक्ति, गिनती 5 दर्ज")
    await pg.evaluate("SL.print=window.__slp")
    await pg.evaluate("SRX.close()")
    # ट्रे: किलो वाले पर ⚖️ वज़न + ₹ बटन
    r=await pg.evaluate("""(()=>{const it=S.items.find(i=>!i.virtual&&i.unit==='kg');if(!it)return null;it.sale=it.sale||400;S.cart=[];quickAdd(it,.25);return it.id})()""");await pg.wait_for_timeout(300)
    if r:
      ok(await pg.locator("#ctray [data-ctamt]").count()==1 and await pg.locator("#ctray [data-ctedit]").count()==1,"ट्रे: किलो वाले पर ⚖️ वज़न और ₹ दोनों बटन")
      await pg.click("#ctray [data-ctamt]");await pg.wait_for_timeout(300)
      ok(await pg.evaluate("document.activeElement&&document.activeElement.id")=="aIn","₹ बटन = रुपये वाला खाना खुला")
      await pg.evaluate("closeSheet()")
      # 🔍 03-12: खोज लिखते ही ट्रे की सूची छिपे (नतीजे न ढके), खोज साफ़ = ट्रे वापस
      await pg.fill("#q","a");await pg.wait_for_timeout(300)
      ok(await pg.evaluate("document.querySelector('#ctray').classList.contains('qmin')&&getComputedStyle(document.querySelector('#ctray .ctl')).display==='none'"),"खोज चालू = ट्रे-सूची छिपी")
      ok("खोज चालू" in await pg.inner_text("#ctray .cth"),"पट्टी पर 'खोज चालू'")
      await pg.click("#ctray [data-ctmin]");await pg.wait_for_timeout(200)
      ok(await pg.evaluate("!document.querySelector('#ctray').classList.contains('qmin')"),"▴ दिखाएँ = खोज में भी ट्रे खुले")
      await pg.fill("#q","");await pg.wait_for_timeout(300)
      ok(await pg.evaluate("!document.querySelector('#ctray').classList.contains('qmin')&&getComputedStyle(document.querySelector('#ctray .ctl')).display!=='none'"),"खोज साफ़ = ट्रे वापस")
    r=await pg.evaluate("""(()=>{const F=SUD.FL.find(f=>f.k==='photo');const it=S.items.find(i=>!i.virtual&&!SE.photoSrc(i));if(!it)return null;const was=F.test(it);it.ph='abc12345';it.photo='';const now=F.test(it);delete it.ph;return [was,now]})()""")
    if r: ok(r==[True,False],"GitHub खेप वाली फोटो (ph) = फोटो है — 'फोटो नहीं' में नहीं "+str(r))
    ok(not errs,"JS error नहीं "+str(errs[:2]))
  print("✅ सुधार + रैक जाँच टेस्ट पास")
asyncio.run(main())
