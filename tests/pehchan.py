"""🗂️ 177 की पहचान-सूची भैरव में (07-12-2026): अनजाना बारकोड स्कैन → पहचान-सूची से सामान अपने-आप बने (नाम/भाव/फोटो), सीधे बिल में;
177 का अपना 2000000… स्टिकर भी; पैकेट हो तो पीस वाला भी; साथी से बना = pending; बिना नेट (फोन में रखी सूची) भी; 177 MH (org mh177) में बंद।
उपयोग: python3 tests/pehchan.py <www> <shots>"""
import asyncio, json, os, sys, threading, http.server, functools, re
from playwright.async_api import async_playwright
H=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(H,".."); WWW=os.path.abspath(sys.argv[1]); SHOTS=os.path.abspath(sys.argv[2]); os.makedirs(SHOTS,exist_ok=True); PORT=8791
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(("127.0.0.1",PORT),functools.partial(Q,directory=WWW));threading.Thread(target=srv.serve_forever,daemon=True).start()
MOCK=open(H+"/mock-firebase.js",encoding="utf8").read()+"\ntry{firebase.firestore.FieldValue.delete=firebase.firestore.FieldValue.delete||(()=>null)}catch(e){}\n"+open(os.path.join(R,"node_modules/jsbarcode/dist/JsBarcode.all.min.js"),encoding="utf8").read()
def CFG(org): return 'window.SE_CONFIG={org:"%s",firebase:{apiKey:"TEST",projectId:"t"},ownerHash:"465bf0ff70fca5f4025f1dab7dd7a1ad8298b39f1635f64b0ad3cfa0bb78c334",ownerName:"विक्रम जी",updateUrl:"",photoUrl:""};'%org
PEH={"_org":"pehchan-mh177","v":"t1","ts":1,"n":4,"items":[
  {"id":"b8901063092303","b":["8901063092303"],"n":"BRITANNIA GOOD DAY CASHEW 200G","sh":"GOOD DAY CASHEW 200G","hi":"गुड डे काजू","br":"BRITANNIA","sz":"200g","c":"kirana","sb":"biscuit","u":"pc","m":50,"s":48,"p":1,"pv":"ab12"},
  {"id":"k177own","b":["2000000123459"],"n":"177 KA APNA NAMKEEN 400G","c":"nashta","u":"pc","m":120,"s":110},
  {"id":"pcPiece","b":["8900000000017"],"n":"FROOTI 125ML","c":"kirana","u":"pc","m":10,"s":10},
  {"id":"pkBox","b":["8900000000024"],"n":"FROOTI 125ML X 24 BOX","c":"kirana","u":"pk","m":240,"s":230,"pp":24,"pk":"pcPiece"}]}
errs=[]
async def page(b,mock,users,org="bhairav",peh=True,offline=False):
    ctx=await b.new_context(viewport={"width":400,"height":860},service_workers="block")
    pg=await ctx.new_page();pg.on("pageerror",lambda e: errs.append(str(e)))
    await pg.add_init_script(f"window.__MOCK__={json.dumps(mock)};window.__USERS__={json.dumps(users)};window.print=()=>{{}};window.confirm=()=>true;window.alert=()=>{{}};window.open=()=>({{}});")
    await pg.route("**/lib/vendor.js",lambda r: r.fulfill(body=MOCK,content_type="application/javascript"))
    await pg.route("**/config.js",lambda r: r.fulfill(body=CFG(org),content_type="application/javascript"))
    await pg.route("**/migrate.json",lambda r: r.fulfill(body=open(os.path.join(H,"fixture-migrate.json"),encoding="utf8").read(),content_type="application/json"))
    async def ph(r):
        if offline or not peh: await r.fulfill(status=404,body="")
        else: await r.fulfill(body=json.dumps(PEH,ensure_ascii=False),content_type="application/json")
    await pg.route("**/data/pehchan/index.json*",ph)
    await pg.route(re.compile(r"^(?!http://127\.0\.0\.1).*"),lambda r: r.abort())
    await pg.goto(f"http://127.0.0.1:{PORT}/index.html");await pg.wait_for_selector("#lock:not([hidden])")
    return ctx,pg
async def owner(pg):
    await pg.click('[data-lg="to-owner"]');await pg.fill("#lgEmail","sabziexpress3600@gmail.com");await pg.fill("#lgPass","secret123")
    await pg.click('[data-lg="owner-go"]');await pg.wait_for_selector("#lock",state="hidden");await pg.wait_for_timeout(1200)
async def staff(pg):
    for d in "8209593527": await pg.click(f'#lock [data-k="{d}"]')
    for d in "482916": await pg.click(f'#lock [data-k="{d}"]')
    await pg.wait_for_selector("#lock",state="hidden");await pg.wait_for_timeout(1200)
    await pg.evaluate("document.querySelectorAll('.pinlock,#sgNag,.sgnag').forEach(x=>x.remove())")
async def main():
    users={"sabziexpress3600@gmail.com":{"uid":"own","pw":"secret123"}}
    async with async_playwright() as p:
        b=await p.chromium.launch()
        ctx,pg=await page(b,{},users);await owner(pg)
        await pg.evaluate("S.tab='set';showTab()");await pg.wait_for_timeout(300);await pg.click("[data-migrate]");await pg.wait_for_timeout(2500)
        await pg.evaluate("S.tab='set';showTab()");await pg.wait_for_timeout(300)
        await pg.fill("#stName","दिनेश जी");await pg.fill("#stPhone","8209593527");await pg.fill("#stPin","482916");await pg.click("[data-staffadd]");await pg.wait_for_timeout(800)
        n=await pg.evaluate("SPN.load(true).then(()=>SPN.n)");print("पहचान-सूची:",n);assert n==4,n
        await pg.evaluate("S.tab='bill';showTab();document.querySelectorAll('.pinlock,#sgNag,.sgnag').forEach(x=>x.remove())")
        # 1) कंपनी बारकोड → सामान बना, सीधे बिल में, फोटो पहचान-फ़ोल्डर से
        await pg.evaluate("handleScan('8901063092303')");await pg.wait_for_timeout(700)
        r=await pg.evaluate("(()=>{const it=item('b8901063092303');return {it:it&&{n:it.name,s:it.sale,m:it.mrp,f:it.from177,pend:it.pending,code:it.code,bc:it.barcode,src:SE.photoSrc(it),cost:it.cost,rack:it.rack,secret:it.secret},cart:S.cart.map(l=>[l.id,l.qty,l.rate]),db:!!(window.__MOCK__.items||{})['b8901063092303']}})()")
        print("1:",r);assert r["it"] and r["it"]["s"]==48 and r["it"]["f"]=="b8901063092303" and not r["it"]["pend"],r
        assert "data/pehchan/p/b8901063092303.jpg" in r["it"]["src"],r["it"]["src"]
        assert r["cart"]==[["b8901063092303",1,48]],r["cart"];assert r["db"];assert not r["it"]["cost"] and not r["it"]["rack"] and not r["it"]["secret"]
        # दोबारा स्कैन = वही सामान, नया नहीं
        await pg.evaluate("handleScan('8901063092303')");await pg.wait_for_timeout(500)
        c=await pg.evaluate("[S.cart.map(l=>[l.id,l.qty]),S.items.filter(i=>i.from177==='b8901063092303').length]");print("2:",c);assert c[0]==[["b8901063092303",2]] and c[1]==1,c
        # 2) 177 का अपना छपा स्टिकर (2000000…)
        await pg.evaluate("handleScan('2000000123459')");await pg.wait_for_timeout(700)
        c=await pg.evaluate("S.cart.map(l=>l.id)");print("3:",c);assert "k177own" in c,c
        # 3) पैकेट → पीस वाला भी बने, पैकेट उसी से जुड़ा
        await pg.evaluate("handleScan('8900000000024')");await pg.wait_for_timeout(900)
        c=await pg.evaluate("(()=>{const a=item('pkBox'),b=item('pcPiece');return [!!a,!!b,a&&a.packOf,a&&a.perPack,b&&b.track,a&&a.track]})()");print("4:",c);assert c[:4]==[True,True,"pcPiece",24] and c[4] is True,c
        await pg.screenshot(path=os.path.join(SHOTS,"peh-1.png"))
        mock=await pg.evaluate("window.__MOCK__");users=await pg.evaluate("window.__USERS__");await ctx.close()
        # 4) साथी + बिना नेट (सूची फोन में): नया बारकोड → pending सामान
        ctx,pg=await page(b,mock,users);await staff(pg)
        await pg.evaluate("SPN.load(true)");await pg.wait_for_timeout(300);await ctx.close()
        ctx,pg=await page(b,mock,users,offline=True)
        await pg.evaluate("localStorage.getItem('spn_d')?1:0")
        await staff(pg)
        n=await pg.evaluate("SPN.load(false).then(()=>SPN.n)");print("बिना नेट सूची:",n)
        # localStorage अलग context में साझा नहीं — इसी context में सूची रखो, फिर नेट बंद मानो
        if not n:
            await pg.evaluate(f"localStorage.setItem('spn_d',{json.dumps(json.dumps(PEH,ensure_ascii=False))});localStorage.setItem('spn_t',String(Date.now()))")
            n=await pg.evaluate("SPN.map=null;SPN.load(false).then(()=>SPN.n)");print("फोन में रखी सूची:",n)
        assert n==4,n
        await pg.evaluate("S.tab='bill';showTab();document.querySelectorAll('.pinlock,#sgNag,.sgnag').forEach(x=>x.remove());delete window.__MOCK__.items['k177own'];S.items=S.items.filter(i=>i.id!=='k177own')")
        await pg.evaluate("handleScan('2000000123459')");await pg.wait_for_timeout(800)
        r=await pg.evaluate("(()=>{const it=item('k177own');return it&&{p:it.pending,by:it.addedBy,s:it.sale}})()");print("5 साथी:",r);assert r and r["p"] is True and r["by"],r
        await ctx.close()
        # 5) 177 MH में बंद
        ctx,pg=await page(b,{},users,org="mh177");await owner(pg)
        m=await pg.evaluate("SPN.load(true).then(m=>!!m)");print("177 में:",m);assert m is False,m
        await ctx.close()
        assert not errs, errs[:3]
        print("✅ पहचान-सूची टेस्ट पास")
        await b.close()
asyncio.run(main())
