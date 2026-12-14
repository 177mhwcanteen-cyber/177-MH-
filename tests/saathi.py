"""👀 साथी-निगरानी + 🗑️ खाता हटाना (10-12). पुराना: 🚨 बिल-कतार अटकी (10-12-2026, विक्रम जी: साथी के फोन पर "199 बिल भेजने बाकी"):
एक बिल पक्की गलती (permission-denied) से अटके तो बाकी बिल फिर भी जाएँ; 3 बार के बाद अटका बिल days/_obx में → मालिक का फोन चढ़ाए।
उपयोग: python3 tests/obq.py <www> <shots>"""
import asyncio, json, os, sys, threading, http.server, functools, re
from playwright.async_api import async_playwright
H=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(H,".."); WWW=os.path.abspath(sys.argv[1]); PORT=8812
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(("127.0.0.1",PORT),functools.partial(Q,directory=WWW));threading.Thread(target=srv.serve_forever,daemon=True).start()
MOCK=open(H+"/mock-firebase.js",encoding="utf8").read()+"\ntry{firebase.firestore.FieldValue.delete=firebase.firestore.FieldValue.delete||(()=>null)}catch(e){}\n"+open(os.path.join(R,"node_modules/jsbarcode/dist/JsBarcode.all.min.js"),encoding="utf8").read()
CFG="""window.SE_CONFIG={org:"mh177",firebase:{apiKey:"TEST",projectId:"t"},ownerHash:"465bf0ff70fca5f4025f1dab7dd7a1ad8298b39f1635f64b0ad3cfa0bb78c334",ownerName:"विक्रम जी",updateUrl:"",photoUrl:""};"""
errs=[]
async def main():
    users={"sabziexpress3600@gmail.com":{"uid":"own","pw":"secret123"}}
    async with async_playwright() as p:
        b=await p.chromium.launch();ctx=await b.new_context(viewport={"width":400,"height":860},service_workers="block")
        pg=await ctx.new_page();pg.on("pageerror",lambda e: errs.append(str(e)))
        await pg.add_init_script(f"window.__MOCK__={{}};window.__USERS__={json.dumps(users)};window.print=()=>{{}};window.confirm=()=>true;window.alert=()=>{{}};")
        await pg.route("**/lib/vendor.js",lambda r: r.fulfill(body=MOCK,content_type="application/javascript"))
        await pg.route("**/config.js",lambda r: r.fulfill(body=CFG,content_type="application/javascript"))
        await pg.route("**/migrate.json",lambda r: r.fulfill(body=open(os.path.join(H,"fixture-migrate.json"),encoding="utf8").read(),content_type="application/json"))
        await pg.route(re.compile(r"^(?!http://127\.0\.0\.1).*"),lambda r: r.abort())
        await pg.goto(f"http://127.0.0.1:{PORT}/index.html");await pg.wait_for_selector("#lock:not([hidden])")
        await pg.click('[data-lg="to-owner"]');await pg.fill("#lgEmail","sabziexpress3600@gmail.com");await pg.fill("#lgPass","secret123")
        await pg.click('[data-lg="owner-go"]');await pg.wait_for_selector("#lock",state="hidden");await pg.wait_for_timeout(1500)
        await pg.wait_for_function("window.SSW&&window.SSW_OWN",timeout=15000)
        r=await pg.evaluate("""async()=>{const now=Date.now();
          await S.db.collection('staff').doc('u1').set({name:'RAVI',phone:'7665326484',active:true,owner:false,ts:now-5*86400000});
          await S.db.collection('staff').doc('u2').set({name:'OLDMAN',phone:'8949761842',active:false,owner:false,ts:now-9*86400000,offWhy:'नया PIN'});
          await S.db.collection('staff').doc('u3').set({name:'MUKESH',phone:'8949761842',active:true,owner:false,ts:now-2*86400000});
          await S.db.collection('staffIndex').doc('7665326484').set({v:1,len:6});
          S.staffDocs=[{id:'u1',name:'RAVI',phone:'7665326484',active:true,ts:now-5*86400000},{id:'u2',name:'OLDMAN',phone:'8949761842',active:false,offWhy:'नया PIN'},{id:'u3',name:'MUKESH',phone:'8949761842',active:true}];
          S.presence=[{name:'RAVI',uid:'u1',ts:now-30000,day:(()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')})(),day1:now-3600000,ip:'49.36.1.2',dev:'SM-A12 · Android 12',ver:'x',acts:[{t:'📱 ऐप खुला',ts:now-3600000},{t:'🧾 बिल बनाया ₹50',ts:now-60000}],login:now-86400000,pending:0}];
          const out={};S.tab='set';showTab();await new Promise(r=>setTimeout(r,300));const p=document.getElementById('p-set');out.row=!!p.querySelector('[data-sswopen="u1"]');out.oldHidden=!p.querySelector('.staffrow [data-staffon="u2"]');out.old=(p.querySelector('.ssw-old')||{}).textContent||'';
          SSW.open('u1');await new Promise(r=>setTimeout(r,200));const sh=document.querySelector('.ssw-sh');out.sh=sh?sh.textContent:'';closeSheet();
          out.ex=Object.keys(SSW.extra()).join(',');
          await S.db.collection('staff').doc('u1').update({active:false});S.staffDocs[0].active=false;
          await SSW.remove('u1');const g=await S.db.collection('staff').doc('u1').get();out.rm=g.data().removed===true;const gi=await S.db.collection('staffIndex').doc('7665326484').get();out.idx=gi.exists;
          return out}""")
        print({k:(v[:160] if isinstance(v,str) else v) for k,v in r.items()})
        assert r["row"] and r["oldHidden"] and "OLDMAN" in r["old"], r
        assert "49.36.1.2" in r["sh"] and "बिल बनाया" in r["sh"] and "पिछले 5 काम" in r["sh"] and "ऑनलाइन" in r["sh"], r["sh"][:300]
        assert all(k in r["ex"] for k in ["ip","dev","day1","acts","login"]), r["ex"]
        assert r["rm"] and r["idx"]==False, r
        assert not errs, errs
        print("✅ साथी-निगरानी टेस्ट पास")
        await b.close()
asyncio.run(main())
