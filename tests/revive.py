"""♻️ बंद सामान स्कैन पर चालू (18-12-2026): active:false वाले का बारकोड स्कैन → चालू + बिल में।\nउपयोग: python3 tests/revive.py <www> <shots>"""
import asyncio, json, os, sys, threading, http.server, functools, re
from playwright.async_api import async_playwright
H=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(H,".."); WWW=os.path.abspath(sys.argv[1]); SHOTS=os.path.abspath(sys.argv[2]); os.makedirs(SHOTS,exist_ok=True); PORT=8858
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
        r=await pg.evaluate("""async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));const o={};
          const it=S.items.find(i=>i.id==='k1001');it.active=false;try{SCX.build()}catch(e){}S.tab='bill';showTab();renderBill();await W(200);
          o.before=!!findByCode('2000000100104');const n0=(S.cart||[]).length;await handleScan('2000000100104');await W(500);
          o.active=it.active;o.inCart=(S.cart||[]).some(l=>l.id==='k1001');o.n=(S.cart||[]).length-n0;o.rev=!!it.revTs;
          const d=await S.db.collection('items').doc('k1001').get();o.db=d.exists?d.data().active:null;return o}""")
        print(r)
        assert r["active"] is True and r["inCart"] and r["rev"] and r["db"] is True, r
        # ♻️ 24-12: साथी का फ़ोन active नहीं लिख सकता → rev:1 निशान; हर फ़ोन उसे चालू माने; मालिक का फ़ोन पक्का करे; बाद में छिपाया = बंद ही
        q=await pg.evaluate("""async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms)),o={},C=S.db.collection('items'),real=C.constructor;
          await C.doc('k1001').set({active:false,rev:0,revTs:1},{merge:true});await W(200);const it=S.items.find(i=>i.id==='k1001');o.off=it.active;
          S.isOwner=false;const w=[];const od=S.db.collection.bind(S.db);S.db.collection=n=>{const c=od(n);if(n!=='items')return c;return {doc:id=>{const d=c.doc(id);return {set:(x,y)=>{w.push(x);if('active' in x)return Promise.reject({code:'permission-denied'});return d.set(x,y)},get:()=>d.get(),update:x=>d.update(x)}}}};
          try{SCX.build()}catch(e){}await handleScan('2000000100104');await W(300);S.db.collection=od;o.w=w;o.db=(await C.doc('k1001').get()).data();o.mem=S.items.find(i=>i.id==='k1001').active;
          /* दूसरे साथी का फ़ोन: सूची दोबारा आई */const f=revFix({id:'zz',active:false,rev:1,revTs:5});o.other=f.active;o.hid=revFix({id:'zy',active:false,rev:1,revTs:5,hidTs:9}).active;o.plain=revFix({id:'zx',active:false,revTs:5}).active;
          /* मालिक का फ़ोन */S.isOwner=true;revFix.d=new Set();const x=(await C.doc('k1001').get()).data();revFix({id:'k1001',...x});await W(200);o.db2=(await C.doc('k1001').get()).data();return o}""")
        print({k:v for k,v in q.items() if k not in('db','db2')})
        assert q["off"] is False and q["mem"] is True and q["db"]["active"] is False and q["db"]["rev"]==1 and q["db"]["revUid"], q
        assert all("active" not in x for x in q["w"]) and q["other"] is True and q["hid"] is False and q["plain"] is False, q
        assert q["db2"]["active"] is True and q["db2"]["rev"]==0, q["db2"]
        await b.close()
    assert not errs, errs
    print("✅ revive पास")
asyncio.run(main())
