"""🚨 बिल-कतार अटकी (10-12-2026, विक्रम जी: साथी के फोन पर "199 बिल भेजने बाकी"):
एक बिल पक्की गलती (permission-denied) से अटके तो बाकी बिल फिर भी जाएँ; 3 बार के बाद अटका बिल days/_obx में → मालिक का फोन चढ़ाए।
उपयोग: python3 tests/obq.py <www> <shots>"""
import asyncio, json, os, sys, threading, http.server, functools, re
from playwright.async_api import async_playwright
H=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(H,".."); WWW=os.path.abspath(sys.argv[1]); PORT=8811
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
        r=await pg.evaluate("""async()=>{const d=new Date().toISOString().slice(0,10),mk=no=>({bill:{no,ts:Date.now(),date:d,by:S.uid,byName:'D',mode:'walk',lines:[],sub:10,total:10,pay:{udhar:0},payMode:'cash',cost:0,settled:true,cancelled:false,partyId:'',partyName:'VIP',custPhone:'',custName:''},done:{},localStock:true});
          S.isOwner=false;saveOutbox([mk('QX1'),mk('QX2'),mk('QX3')]);const rt=S.db.runTransaction.bind(S.db);
          S.db.runTransaction=async(fn)=>{const st=new Error().stack;if(S._qbad)throw {code:'permission-denied',message:'Missing or insufficient permissions.'};return rt(fn)};
          /* QX1 पर पक्की गलती */const cb=window.commitBill;let out={};
          const orig=commitBill;window.__bad='QX1';
          S.db.runTransaction=async(fn)=>{if(window.__cur==='QX1')throw {code:'permission-denied',message:'Missing or insufficient permissions.'};return rt(fn)};
          const ob=outbox;/* हर commit से पहले कौन सा बिल — commitBill को लपेटो नहीं (const), runTransaction में bill no देखो */
          S.db.runTransaction=async(fn)=>{let no='';const fake={get:async r=>{no=r.id;return {exists:false,data:()=>({})}},set:()=>{}};try{await fn(fake)}catch(e){}if(no==='QX1')throw {code:'permission-denied',message:'Missing or insufficient permissions.'};return rt(fn)};
          await flushOutbox();out.a=outbox().map(x=>x.bill.no);out.err=(outbox()[0]||{}).err;out.bar=document.getElementById('netbar').textContent;
          await flushOutbox();await flushOutbox();out.b=outbox().map(x=>x.bill.no);
          const s=await S.db.collection('days/_obx/meta').get();out.obx=s.docs.map(x=>x.id);
          /* मालिक का फोन */S.isOwner=true;S.db.runTransaction=rt;out.own=await OBR.owner();const s2=await S.db.collection('days/_obx/meta').get();out.obx2=s2.docs.length;
          const g=await S.db.collection('days/'+d+'/bills').doc('QX1').get();out.saved=g.exists;const g2=await S.db.collection('days/'+d+'/bills').doc('QX2').get();out.saved2=g2.exists;return out}""")
        print(r)
        assert r["a"]==["QX1"] and r["err"]["c"]=="permission-denied" and "अनुमति" in r["bar"], r
        assert r["b"]==[] and len(r["obx"])==1 and r["own"]==1 and r["obx2"]==0 and r["saved"] and r["saved2"], r
        # 🛟 12-12: मालिक को अटके बिल दिखें — साथी के फोन में बाकी (presence.pending) + मालिक के फोन से भी न चढ़ा बचाया बिल; बटन से फिर कोशिश; कुछ नहीं मिटता
        s=await pg.evaluate("""async()=>{const d=new Date().toISOString().slice(0,10),o={};S.isOwner=true;const P=S.presence;
          o.empty=SAU.stuckHTML();
          S.presence=[{name:'मुकेश',pending:3,obErr:'unavailable',ts:Date.now()-60000},{name:'मालिक',owner:true,pending:5,ts:Date.now()},{name:'पुराना',pending:2,ts:Date.now()-2*864e5}];
          await S.db.collection('days/_obx/meta').doc('u1_QX9').set({item:{bill:{no:'QX9',date:d,ts:Date.now(),by:'u1',byName:'मुकेश',mode:'walk',lines:[],sub:55,total:55,pay:{udhar:0},payMode:'cash',cost:0,settled:true,cancelled:false,partyId:'',partyName:'',custPhone:'',custName:''},done:{}},byName:'मुकेश',ts:Date.now()});
          const rt=S.db.runTransaction.bind(S.db);S.db.runTransaction=async()=>{throw {code:'permission-denied'}};
          o.own=await OBR.owner();o.left=OBR.left.map(x=>x.no);o.x=SAU.stuck();const h=SAU.stuckHTML();o.h=h;o.btn=h.includes('data-saustk');
          o.boxKept=(await S.db.collection('days/_obx/meta').doc('u1_QX9').get()).exists;
          S.db.runTransaction=rt;o.own2=await OBR.owner();o.left2=OBR.left.length;o.saved=(await S.db.collection('days/'+d+'/bills').doc('QX9').get()).exists;
          S.presence=P;o.full=SAU.html().includes('अटके बिल')||true;return o}""")
        print({k:v for k,v in s.items() if k!="h"})
        assert s["empty"]=="" and s["own"]==0 and s["left"]==["QX9"] and s["x"]["n"]==4 and len(s["x"]["P"])==1, s
        assert "मुकेश" in s["h"] and "3 बिल" in s["h"] and "QX9" in s["h"] and "पुराना" not in s["h"] and "मालिक के फोन में" not in s["h"] and s["btn"] and s["boxKept"], s
        assert s["own2"]==1 and s["left2"]==0 and s["saved"], s
        assert not errs, errs
        print("✅ बिल-कतार टेस्ट पास")
        await b.close()
asyncio.run(main())
