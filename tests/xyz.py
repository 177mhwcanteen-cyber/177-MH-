"""🅧 XYZ बटन + ऊपर की पट्टी (08-12-2026): SXY.\nउपयोग: python3 tests/xyz.py <www> <shots>"""
import asyncio, json, os, sys, threading, http.server, functools, re
from playwright.async_api import async_playwright
H=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(H,".."); WWW=os.path.abspath(sys.argv[1]); SHOTS=os.path.abspath(sys.argv[2]); os.makedirs(SHOTS,exist_ok=True); PORT=8827
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(("127.0.0.1",PORT),functools.partial(Q,directory=WWW));threading.Thread(target=srv.serve_forever,daemon=True).start()
MOCK=open(H+"/mock-firebase.js",encoding="utf8").read()+"\ntry{firebase.firestore.FieldValue.delete=firebase.firestore.FieldValue.delete||(()=>null)}catch(e){}\n"+open(os.path.join(R,"node_modules/jsbarcode/dist/JsBarcode.all.min.js"),encoding="utf8").read()
CFG="""window.SE_CONFIG={org:"mh177",firebase:{apiKey:"TEST",projectId:"t"},ownerHash:"465bf0ff70fca5f4025f1dab7dd7a1ad8298b39f1635f64b0ad3cfa0bb78c334",ownerName:"विक्रम जी",updateUrl:"",photoUrl:""};"""
errs=[]
async def page(b,mock,users):
    ctx=await b.new_context(viewport={"width":400,"height":860},service_workers="block")
    pg=await ctx.new_page();pg.on("pageerror",lambda e: errs.append(str(e)))
    await pg.add_init_script(f"window.__MOCK__={json.dumps(mock)};window.__USERS__={json.dumps(users)};window.print=()=>{{}};window.confirm=()=>true;window.alert=()=>{{}};window.open=()=>({{}});")
        await pg.add_init_script("/* 🌙 रात 10 बजे का अपने-आप सार-पॉपअप जाँच के बटन न ढके (टेस्ट रात में भी चलें) */try{const d=new Date(),t=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');localStorage.setItem('se_night',t);localStorage.setItem('se_night_st',t)}catch(e){}")
    await pg.route("**/lib/vendor.js",lambda r: r.fulfill(body=MOCK,content_type="application/javascript"))
    await pg.route("**/config.js",lambda r: r.fulfill(body=CFG,content_type="application/javascript"))
    await pg.route("**/migrate.json",lambda r: r.fulfill(body=open(os.path.join(H,"fixture-migrate.json"),encoding="utf8").read(),content_type="application/json"))
    await pg.route(re.compile(r"^(?!http://127\.0\.0\.1).*"),lambda r: r.abort())
    await pg.goto(f"http://127.0.0.1:{PORT}/index.html");await pg.wait_for_selector("#lock:not([hidden])")
    return pg
async def staff(pg):
    for d in "8209593527": await pg.click(f'#lock [data-k="{d}"]')
    for d in "482916": await pg.click(f'#lock [data-k="{d}"]')
    await pg.wait_for_selector("#lock",state="hidden");await pg.wait_for_timeout(1200)
    await pg.evaluate("document.querySelectorAll('.pinlock,#sgNag,.sgnag').forEach(x=>x.remove())")
async def owner(pg):
    await pg.click('[data-lg="to-owner"]');await pg.fill("#lgEmail","sabziexpress3600@gmail.com");await pg.fill("#lgPass","secret123")
    await pg.click('[data-lg="owner-go"]');await pg.wait_for_selector("#lock",state="hidden");await pg.wait_for_timeout(1200)
async def main():
    users={"sabziexpress3600@gmail.com":{"uid":"own","pw":"secret123"}}
    async with async_playwright() as p:
        b=await p.chromium.launch()
        pg=await page(b,{},users);await owner(pg)
        await pg.evaluate("S.tab='set';showTab()");await pg.wait_for_timeout(300);await pg.click("[data-migrate]");await pg.wait_for_timeout(2500)
        for vw in (360,412):
          for th in ("light","dark"):
            await pg.set_viewport_size({"width":vw,"height":800});await pg.emulate_media(color_scheme=th)
            await pg.evaluate("S.tab='bill';showTab();renderBillTabs()");await pg.wait_for_timeout(300)
            a=await pg.evaluate("""()=>{const sb=[...document.getElementById('sbar').children].filter(x=>x.offsetWidth).map(x=>x.id||x.className);
              const r=s=>document.querySelector(s).getBoundingClientRect();const bt=document.getElementById('btabs');
              const ys=[...bt.querySelectorAll('#bts .sbb-ch,#bcust .sbb-new,#xyBtn')].map(x=>{const q=x.getBoundingClientRect();return Math.round(q.top+q.height/2)});
              return {sb,last:bt.lastElementChild.id,search:Math.round(r('#sbar .search').width),xy:[Math.round(r('#xyBtn').width),Math.round(r('#xyBtn').height)],
                ff:[r('#ffBtn').width,r('#mtBtn').width,r('#dpBtn').width].map(Math.round),row:Math.max(...ys)-Math.min(...ys),wide:document.documentElement.scrollWidth<=innerWidth+1}}""")
            print(vw,th,a)
            i=a["sb"].index("dpBtn");assert a["sb"][i-1]=="mtBtn" and a["sb"][i-2]=="ffBtn", a
            assert a["last"]=="xyBtn" and a["xy"][0]>=54 and a["xy"][1]>=40 and a["row"]<=2 and a["wide"], a
            assert a["search"]>=150 and all(40<=w<=50 for w in a["ff"]), a
            await pg.screenshot(path=os.path.join(SHOTS,f"xyz-bar-{vw}-{th}.png"),clip={"x":0,"y":0,"width":vw,"height":200})
        await pg.emulate_media(color_scheme="light");await pg.set_viewport_size({"width":400,"height":860})
        # 🥡 ऊपर से भी खुले
        await pg.click("#dpBtn");await pg.wait_for_timeout(250);assert await pg.locator(".dp-sh").count()==1,"🥡 शीट";await pg.evaluate("closeSheet()")
        # 🅧 शीट: रकम + नाम
        await pg.evaluate("S.cart=[];refreshAfterCart();SXY.set({n:{},hide:{}})");await pg.click("#xyBtn");await pg.wait_for_timeout(300)
        assert await pg.locator(".xy-sh").count()==1,"XYZ शीट"
        await pg.click('[data-xysave]');await pg.wait_for_timeout(100);assert await pg.evaluate("S.cart.length")==0,"खाली रकम पर नहीं जुड़ा"
        await pg.fill("#xyAmt","20");await pg.fill("#xyNote","lollipop");await pg.wait_for_timeout(50)
        assert await pg.input_value("#xyNote")=="LOLLIPOP","CAPITAL"
        await pg.click('[data-xysave]');await pg.wait_for_timeout(200)
        c=await pg.evaluate("S.cart.map(l=>[l.id,l.name,l.qty,l.amt])");assert c==[["xyz","XYZ: LOLLIPOP",20,20]],c
        assert (await pg.inner_text("#xyBtn b"))=="1","बटन पर गिनती"
        # बिल पक्का → सूची (दोबारा चलने पर दोबारा नहीं)
        r=await pg.evaluate("""async()=>{const line={...S.cart[0]};const item={bill:{no:'XT1',date:today(),ts:Date.now(),by:S.uid||'own',byName:'विक्रम जी',lines:[line,{...line,key:'k2',name:'XYZ: थैली',note:'थैली',qty:2,amt:2}],pay:{udhar:0,cash:22},total:22,mode:'inst'}};
            await commitBill(item);await commitBill(item);const g=await S.db.doc('days/_xyz/meta/names').get();return g.data()}""")
        print(r);assert r["n"]["LOLLIPOP"]["c"]==1 and r["n"]["LOLLIPOP"]["s"]==20 and r["n"]["थैली"]["r"]==2, r
        # टाइल = एक टैप
        await pg.evaluate("S.cart=[];refreshAfterCart()");await pg.click("#xyBtn");await pg.wait_for_timeout(400)
        assert await pg.locator(".xy-tile").count()==2,"दो टाइल"
        h=await pg.evaluate("document.querySelector('.xy-sh').getBoundingClientRect().height");print("XYZ ऊँचाई",h);assert h<=330,("पॉपअप छोटा",h)
        await pg.click('[data-xyt="थैली"]');await pg.wait_for_timeout(200)
        assert await pg.evaluate("S.cart.map(l=>[l.name,l.amt])")==[["XYZ: थैली",2]],"टाइल टैप = बिल में"
        # छनना
        await pg.click("#xyBtn");await pg.wait_for_timeout(300);await pg.fill("#xyNote","LOL");await pg.wait_for_timeout(80)
        assert await pg.locator(".xy-tile").count()==1,"टाइप से छनी"
        # मालिक: पूरी सूची, कॉपी, छिपाना
        await pg.click("[data-xyfull]");await pg.wait_for_timeout(150);assert await pg.locator(".xy-rows li").count()==2
        await pg.click("[data-xycopy]");txt=await pg.evaluate("SXY._copied");assert "LOLLIPOP" in txt and "1 बार" in txt, txt
        await pg.click('[data-xyhide="LOLLIPOP"]');await pg.wait_for_timeout(150)
        assert await pg.locator(".xy-tile").count()==0 and await pg.evaluate("SXY.data.hide.LOLLIPOP")==1,"छिपा"
        await pg.screenshot(path=os.path.join(SHOTS,"xyz-sheet.png"))
        await pg.click('[data-xyhide="LOLLIPOP"]');await pg.wait_for_timeout(100)
        # ➕ सामान बनाएँ = नया सामान शीट नाम+भाव भरकर
        await pg.click('[data-xynew="LOLLIPOP"]');await pg.wait_for_timeout(250)
        assert await pg.input_value("#niName")=="LOLLIPOP" and await pg.input_value("#niRate")=="20","नया सामान भरा"
        await pg.evaluate("closeSheet()")
        # साथी को पूरी सूची नहीं
        await pg.evaluate("S.isOwner=false");await pg.click("#xyBtn");await pg.wait_for_timeout(300)
        assert await pg.locator("[data-xyfull]").count()==0,"साथी को सूची नहीं";await pg.evaluate("S.isOwner=true;closeSheet()")
        # पुराना रास्ता: बिल-पंक्ति टैप → यही शीट, बदलना
        await pg.evaluate("S.cart=[];refreshAfterCart();openQty(item('xyz'))");await pg.wait_for_timeout(250)
        assert await pg.locator(".xy-sh").count()==1,"पुराना रास्ता"
        await b.close()
    assert not errs, errs
    print("✅ पूरा टेस्ट पास — XYZ")
asyncio.run(main())
