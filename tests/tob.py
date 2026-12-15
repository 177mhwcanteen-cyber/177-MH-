"""🔐 तम्बाकू-तिजोरी (09-12-2026): STZ — अंधी गिनती, होना चाहिए/कमी, पैकेट→पीस, इन/इस्तेमाल, XYZ चेतावनी, 360px.
उपयोग: python3 tests/tob.py <www> <shots>"""
import asyncio, json, os, sys, threading, http.server, functools, re, time, datetime
from playwright.async_api import async_playwright
H=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(H,".."); WWW=os.path.abspath(sys.argv[1]); SHOTS=os.path.abspath(sys.argv[2]); os.makedirs(SHOTS,exist_ok=True); PORT=8841
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(("127.0.0.1",PORT),functools.partial(Q,directory=WWW));threading.Thread(target=srv.serve_forever,daemon=True).start()
JB=os.path.join(R,"node_modules/jsbarcode/dist/JsBarcode.all.min.js")
MOCK=open(H+"/mock-firebase.js",encoding="utf8").read()+"\n"+(open(JB,encoding="utf8").read() if os.path.exists(JB) else "window.JsBarcode=function(){};")
CFG="""window.SE_CONFIG={org:"mh177",firebase:{apiKey:"TEST",projectId:"t"},ownerHash:"465bf0ff70fca5f4025f1dab7dd7a1ad8298b39f1635f64b0ad3cfa0bb78c334",ownerName:"विक्रम जी",updateUrl:"",photoUrl:""};"""
errs=[]
now=time.time()*1000
td=datetime.date.today(); yd=td-datetime.timedelta(days=1)
T,Y=td.isoformat(),yd.isoformat()
night=datetime.datetime.combine(yd,datetime.time(22,5)).timestamp()*1000
gdY=datetime.datetime.combine(yd,datetime.time(21,0)).timestamp()*1000
ITEMS={
 "t-vimal":{"id":"t-vimal","name":"VIMAL PAN MASALA (1 पाउच)","sub":"tob","secret":"S-20","cat":"kirana","unit":"pc","mrp":8,"sale":8,"perPack":22,"track":True},
 "t-vimal-pk":{"id":"t-vimal-pk","name":"VIMAL PAN MASALA पैकेट (22 पाउच)","sub":"tob","secret":"S-21","cat":"kirana","unit":"pc","mrp":176,"sale":176,"perPack":22,"packOf":"t-vimal","track":False},
 "t-gfpm":{"id":"t-gfpm","name":"GOLD FLAKE PREMIUM (1 पीस)","sub":"tob","secret":"S-03","cat":"kirana","unit":"pc","mrp":12.5,"sale":12.5,"perPack":10,"track":True},
 "g-kesar":{"id":"g-kesar","name":"KESAR 1G","cat":"kirana","unit":"pc","mrp":350,"sale":350,"tz":1},
 "g-maggi":{"id":"g-maggi","name":"MAGGI 70G","cat":"kirana","unit":"pc","mrp":14,"sale":14},
 "g-vscrub":{"id":"g-vscrub","name":"VIMAL BRITE SCRUBBER","cat":"daily","unit":"pc","mrp":10,"sale":10},
 "t-rajni":{"id":"t-rajni","name":"RAJNIGANDHA PAN MASALA (1 पाउच)","sub":"tob","secret":"S-30","cat":"kirana","unit":"pc","mrp":20,"sale":20}}
YEV={"ev":{
 "cY1":{"k":"count","loc":"dr","slot":"night","ts":night,"by":"s1","bn":"मनजीत भाई","c":{"t-vimal":50,"t-gfpm":10},"pk":{}},
 "cY2":{"k":"count","loc":"gd","slot":"night","ts":gdY,"by":"s1","bn":"मनजीत भाई","c":{"t-vimal":66,"t-gfpm":100,"g-kesar":10},"pk":{}}}}
BILLS={"L1":{"no":"L1","date":T,"ts":now-3600e3,"by":"s2","byName":"रोहित","lines":[{"id":"t-vimal-pk","qty":1,"amt":176},{"id":"t-vimal","qty":3,"amt":24}],"total":200,"pay":{"cash":200}},
 "L2":{"no":"L2","date":T,"ts":now-1800e3,"by":"s2","byName":"रोहित","lines":[{"id":"xyz","name":"XYZ: VIMAL","note":"VIMAL","qty":8,"rate":1,"amt":8}],"total":8,"pay":{"cash":8}},
 "L3":{"no":"L3","date":T,"ts":now-1700e3,"by":"s2","byName":"रोहित","cancelled":True,"lines":[{"id":"t-gfpm","qty":5,"amt":62.5}],"total":62.5}}
MOCKD={"items":ITEMS,"pstock":{"t-vimal":{"qty":40}},f"days/{Y}/meta":{"tobx":YEV},f"days/{T}/bills":BILLS,"settings":{"main":{"tz":{"ph":False,"hrs":4}}}}
async def main():
    users={"sabziexpress3600@gmail.com":{"uid":"own","pw":"secret123"}}
    async with async_playwright() as p:
        b=await p.chromium.launch()
        ctx=await b.new_context(viewport={"width":400,"height":860},service_workers="block")
        pg=await ctx.new_page();pg.on("pageerror",lambda e: errs.append(str(e)))
        await pg.add_init_script(f"window.__MOCK__={json.dumps(MOCKD)};window.__USERS__={json.dumps(users)};window.print=()=>{{}};window.confirm=()=>true;window.alert=()=>{{}};window.prompt=()=>'जाँच';window.open=()=>({{}});")
        await pg.route("**/lib/vendor.js",lambda r: r.fulfill(body=MOCK,content_type="application/javascript"))
        await pg.route("**/config.js",lambda r: r.fulfill(body=CFG,content_type="application/javascript"))
        await pg.route("**/migrate.json",lambda r: r.fulfill(body='{"_org":"mh177","items":{}}',content_type="application/json"))
        await pg.route(re.compile(r"^(?!http://127\.0\.0\.1).*"),lambda r: r.abort())
        await pg.goto(f"http://127.0.0.1:{PORT}/index.html");await pg.wait_for_selector("#lock:not([hidden])")
        await pg.click('[data-lg="to-owner"]');await pg.fill("#lgEmail","sabziexpress3600@gmail.com");await pg.fill("#lgPass","secret123")
        await pg.click('[data-lg="owner-go"]');await pg.wait_for_selector("#lock",state="hidden");await pg.wait_for_timeout(1500)
        await pg.evaluate("document.querySelectorAll('.pinlock,#sgNag,.sgnag').forEach(x=>x.remove())")
        L=await pg.evaluate("[STZ.items('dr').map(i=>i.id),STZ.items('gd').map(i=>i.id),STZ.per(item('t-vimal')),S.dayBills.length]")
        print("सूची",L);assert L[0]==["t-gfpm","t-vimal"] and L[1]==["t-gfpm","t-vimal","g-kesar"] and L[2]==22 and L[3]==3, L
        # 15-12 (विक्रम जी): तम्बाकू सिर्फ़ पक्के निशान से — VIMAL स्क्रबर/मोमबत्ती तम्बाकू नहीं; असली VIMAL पान मसाला हमेशा तम्बाकू
        V=await pg.evaluate("""[isTob(item('g-vscrub')),isTob({name:'VIMAL SURYA STAND CANDLES 4 PC'}),isTob(item('t-vimal')),isTob(item('t-vimal-pk')),isTob(item('g-kesar')),
          noPub(item('t-vimal')),noPub(item('g-vscrub')),noPub({name:'VIMAL PAN MASALA NEW'}),isTob({name:'VIMAL PAN MASALA NEW'}),tobRisk({name:'GUTKHA X'})]""")
        print("VIMAL",V);assert V==[False,False,True,True,False,True,False,True,False,True], V
        # ── (a) साथी: अंधी गिनती ──
        await pg.evaluate("S.isOwner=false;S.staff='रोहित';S.tab='day';showTab()");await pg.wait_for_timeout(400)
        card=await pg.inner_text("#tzCard");print("साथी कार्ड:",card.replace("\n"," | "))
        assert "कमी" not in card and "₹" not in card, card
        assert await pg.locator("[data-tzq]").count()==1,"दिन का हिसाब की ऊपर वाली पट्टी में 🔐 तिजोरी बटन"
        await pg.click("[data-tzq]");await pg.wait_for_timeout(300);assert await pg.locator(".tz-sh").count()==1,"🔐 तिजोरी = गिनती खुले";await pg.evaluate("closeSheet()")
        await pg.click('[data-tzcount="dr"]');await pg.wait_for_timeout(300)
        sh=await pg.inner_text(".tz-sh");assert "होना" not in sh and "पिछली" not in sh and "50" not in sh, sh
        assert await pg.locator(".tz-row").count()==2
        await pg.click("[data-tzsave]");await pg.wait_for_timeout(200)
        assert await pg.locator(".tz-row.miss").count()==2,"छूटी पंक्ति पर जमा रुका"
        assert await pg.locator('[data-tzv="t-vimal|l"]').count()==0,"खुले का खाना नहीं (सिर्फ़ पैकेट)"
        await pg.fill('[data-tzv="t-vimal|p"]',"1")
        await pg.click('[data-tzst="t-gfpm|p|1"]');await pg.wait_for_timeout(50)
        assert await pg.input_value('[data-tzv="t-gfpm|p"]')=="1"
        assert (await pg.inner_text("#tzN"))=="2/2"
        for vw in (360,412):
            await pg.set_viewport_size({"width":vw,"height":800})
            ov=await pg.evaluate("document.querySelector('.tz-sh').scrollWidth<=document.querySelector('.tz-sh').clientWidth+1");assert ov,("गिनती शीट आड़ी",vw)
            await pg.screenshot(path=os.path.join(SHOTS,f"tob-count-{vw}.png"))
        await pg.set_viewport_size({"width":400,"height":860})
        await pg.click("[data-tzsave]");await pg.wait_for_timeout(300)
        done=await pg.inner_text(".tz-sh");print("जमा:",done.replace("\n"," | "));assert "गिनती जमा" in done and "कम" not in done and "₹" not in done, done
        ev=await pg.evaluate(f"(async()=>{{const s=await S.db.doc('days/{T}/meta/tobx').get();return s.data().ev}})()")
        c=[v for v in ev.values() if v["k"]=="count"][0];assert c["c"]=={"t-vimal":22,"t-gfpm":10} and c["bn"]=="रोहित" and c["pk"]["t-vimal"]==[1,0], c
        await pg.evaluate("closeSheet()")
        # ── (c,d) इन + इस्तेमाल + गोदाम ──
        await pg.click('[data-tzmove="in"]');await pg.wait_for_timeout(250)
        await pg.fill('[data-tzv="t-vimal|p"]',"1");await pg.click("[data-tzmsave]");await pg.wait_for_timeout(200)
        await pg.click('[data-tzmove="use"]');await pg.wait_for_timeout(250)
        await pg.fill('[data-tzv="g-kesar|l"]',"2");await pg.click("[data-tzmsave]");await pg.wait_for_timeout(150)
        assert await pg.locator(".tz-sh").count()==1,"कारण बिना जमा नहीं"
        await pg.click('[data-tzwhy="मिठाई में"]');await pg.click("[data-tzmsave]");await pg.wait_for_timeout(200)
        await pg.evaluate("STZ.put({k:'count',loc:'gd',slot:'noon',ts:Date.now()+1000,by:'s2',bn:'रोहित',c:{'t-vimal':44,'t-gfpm':100,'g-kesar':7},pk:{}})")
        # ── (b) मालिक ──
        await pg.evaluate("S.isOwner=true;S.staff=''");await pg.evaluate("STZ.refreshOwner()");await pg.wait_for_timeout(600)
        x=await pg.evaluate("(()=>{const x=STZ._last;return {counts:x.counts.map(c=>({loc:c.loc,short:c.short,xyz:c.xyz.length,rows:c.rows.map(r=>[r.id,r.exp,r.got,r.diff,r.rs,r.sold])})),stock:x.stock.map(r=>[r.id,r.dr,r.gd]),st:x.shortToday}})()")
        print(json.dumps(x,ensure_ascii=False))
        dr=[c for c in x["counts"] if c["loc"]=="dr"][-1];rows={r[0]:r for r in dr["rows"]}
        assert rows["t-vimal"][1:6]==[25,22,-3,-24,25], rows   # रात 50 − बिका (1 पैकेट=22 + 3) = 25, मिला 1 पैकेट=22 → 3 कम ₹24
        assert rows["t-gfpm"][3]==0, rows                       # रद्द बिल नहीं गिना
        assert dr["xyz"]==1 and dr["short"]==24, dr
        gd=[c for c in x["counts"] if c["loc"]=="gd"][-1];g={r[0]:r for r in gd["rows"]}
        assert g["t-vimal"][1]==44 and g["t-vimal"][3]==0 and g["g-kesar"][1]==8 and g["g-kesar"][3]==-1, g   # 66−22 इन; केसर 10−2 इस्तेमाल = 8, मिला 7 → 1 कम
        st={r[0]:r for r in x["stock"]};assert st["t-vimal"][1]==44 and st["t-vimal"][2]==44, st
        await pg.evaluate("S.tab='day';showTab()");await pg.wait_for_timeout(500)
        oc=await pg.inner_text("#tzCard");print("मालिक कार्ड:",oc.replace("\n"," | "));assert "₹" in oc and "VIMAL" in oc.upper(), oc
        # ── रिपोर्ट शीट + टैब ──
        await pg.click(".tz-go2");await pg.wait_for_timeout(900)
        body=await pg.inner_text("#tzRepBody");assert "XYZ" in body and "होना" in body, body[:300]
        await pg.locator('[data-tzopen]').first.click();await pg.wait_for_timeout(150)
        body=await pg.inner_text("#tzRepBody");assert "होना" in body, body[:400]
        await pg.screenshot(path=os.path.join(SHOTS,"tob-rep-open.png"))
        await pg.evaluate("closeSheet()");await pg.locator(".tz-alert").last.click();await pg.wait_for_timeout(900)
        body=await pg.inner_text("#tzRepBody");assert "बिका" in body and "3 पाउच कम" in body, body[:600]
        for vw in (360,412):
            await pg.set_viewport_size({"width":vw,"height":800})
            for tab in ("line","item","day","low","ppl","set"):
                await pg.click(f'[data-tzrt="{tab}"]');await pg.wait_for_timeout(120)
                ok=await pg.evaluate("(()=>{const s=document.querySelector('.tz-rep');return s.scrollWidth<=s.clientWidth+1})()");assert ok,("आड़ी",vw,tab)
                if vw==360:await pg.screenshot(path=os.path.join(SHOTS,f"tob-rep-{tab}.png"))
        await pg.emulate_media(color_scheme="dark");await pg.click('[data-tzrt="line"]');await pg.wait_for_timeout(120);await pg.screenshot(path=os.path.join(SHOTS,"tob-rep-dark.png"));await pg.emulate_media(color_scheme="light")
        await pg.click("[data-tzwa]");wa=await pg.evaluate("STZ._copied");assert "5 कम" in wa or "कम)" in wa, wa;print(wa)
        await pg.click('[data-tzrt="item"]');await pg.wait_for_timeout(150);it=await pg.inner_text("#tzRepBody")
        assert "तिजोरी" in it and "ऐप का स्टॉक" in it and "SCRUBBER" not in it and "RAJNI" not in it.upper(), it[:500]
        assert await pg.locator("#tzRepBody .tz-it2 svg.tz-gr").count()>=1, "गिनतियों का ग्राफ़"
        pw=await pg.evaluate("document.querySelector('#tzRepBody .tz-it2 .tz-ph').getBoundingClientRect().width");assert pw>=130, pw
        # 📸 12-12: फोटो बदलने का बटन + 📅 हर सामान का दिन-वार हिसाब
        assert await pg.locator("#tzRepBody [data-tzchph]").count()>=1, "फोटो बदलें बटन नहीं"
        assert await pg.locator("#tzRepBody .tz-it2 .tz-hi .tz-hd").count()>=1 and "आज" in it, "दिन-वार हिसाब नहीं"
        hs=await pg.evaluate("STZ.hist('t-vimal').map(h=>[h.lbl,h.L.length,h.tot,h.ch])");print("दिन-वार VIMAL",hs);assert hs and hs[-1][0]=="आज" and hs[-1][1]>=2, hs
        await pg.click('[data-tzrt="day"]');await pg.wait_for_timeout(150);dt=await pg.inner_text("#tzRepBody")
        assert "2 दिन पहले" in dt and "कल" in dt and "आज" in dt and "VIMAL" in dt.upper(), dt[:400]
        await pg.locator("#tzRepBody .tz-drw summary").first.click();await pg.wait_for_timeout(100)
        assert await pg.locator("#tzRepBody .tz-drw[open] .tz-hd").count()>=1, "दिन-वार पंक्ति खोलने पर गिनती के समय नहीं"
        await pg.screenshot(path=os.path.join(SHOTS,"tob-day.png"))
        await pg.screenshot(path=os.path.join(SHOTS,"tob-items.png"))
        await pg.click('[data-tzrt="ppl"]');pp=await pg.inner_text("#tzRepBody");assert "मनजीत" in pp and "रोहित" in pp, pp
        # सेटिंग: कीमती जोड़ें
        await pg.click('[data-tzrt="set"]');await pg.fill("#tzSQ","magg");await pg.wait_for_timeout(100)
        await pg.click('[data-tzadd="g-maggi"]');await pg.wait_for_timeout(150)
        assert "g-maggi" in await pg.evaluate("STZ.items().map(i=>i.id)")
        await pg.click('[data-tzrm="g-maggi"]');await pg.wait_for_timeout(150)
        assert "g-maggi" not in await pg.evaluate("STZ.items().map(i=>i.id)")
        # समझ गया
        await pg.click('[data-tzrt="line"]');await pg.wait_for_timeout(100)
        await pg.locator("[data-tzok]").first.click();await pg.wait_for_timeout(200)
        assert await pg.evaluate("STZ._last.counts.filter(c=>c.ok).length")==1
        du=await pg.evaluate("STZ.due()");print("due",du)
        # ☰ में
        assert await pg.evaluate("SMN.acts().some(a=>a.k==='tz')&&SMN.acts().some(a=>a.k==='tzr')")
        await pg.evaluate("closeSheet()")
        await b.close()
    real=[e for e in errs if "echarts" not in e.lower()]
    print("JS गलतियाँ:",real);assert not real, real
    print("✅ tob पास")
asyncio.run(main())
