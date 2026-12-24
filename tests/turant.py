"""⚡ ऐप तुरंत खुले (24-12-2026, महा-सुधार): (1) इसी फ़ोन पर पहले खुला खाता सर्वर का इंतज़ार न करे (se_role) — खाता बंद/हटा मिले तो बाहर;
(2) सामान+स्टॉक की छोटी नकल (SDL.fastLoad) से सूची तुरंत, असली सूची आते ही उसकी जगह, नकल से कोई लिखाई/ग्राहक-पेज नहीं, दूसरे खाते की नकल नहीं;
(3) मिटाए-सामान की खबर पहले आए तो भी "0 सामान" वाली खाली सूची कभी नहीं (Sentry MH177-CANTEEN-9); (4) अपडेट पर फोटो-तिजोरी न मिटे।
उपयोग: python3 tests/turant.py <www> <shots>"""
import asyncio, functools, http.server, json, os, re, sys, threading
from playwright.async_api import async_playwright
H=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(H,".."); WWW=os.path.abspath(sys.argv[1]); SHOTS=os.path.abspath(sys.argv[2]); os.makedirs(SHOTS,exist_ok=True); PORT=8864
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(("127.0.0.1",PORT),functools.partial(Q,directory=WWW));threading.Thread(target=srv.serve_forever,daemon=True).start()
M0=open(H+"/mock-firebase.js",encoding="utf8").read();a="const main=mkAuth();";assert M0.count(a)==1
# लॉगिन फ़ोन में याद (असली Firebase जैसा) + सर्वर की देरी: window.__SLOW__ ms (staff doc, items/pstock का सुनना)
MOCK=M0.replace(a,a+"if(window.__LOGGED__)main.currentUser={...window.__LOGGED__,emailVerified:true,reload:async()=>{},getIdToken:f=>f?new Promise(r=>setTimeout(()=>{window.__tok=1;r('t')},window.__SLOW__||0)):Promise.resolve('t')};")+"""
(()=>{const w=window.__SLOW__||0;if(!w)return;const db=firebase.firestore(),D0=db.doc,C0=db.collection;window.__W=[];
 db.doc=p=>{const r=D0(p);if(/^staff\\//.test(p)){const g=r.get.bind(r);r.get=o=>new Promise(k=>setTimeout(()=>k(g(o)),w))}return r};
 db.collection=p=>{const c=C0(p);if(p==='items'||p==='pstock'){const s=c.onSnapshot.bind(c),g=c.get.bind(c);c.onSnapshot=(f,e)=>{setTimeout(()=>s(f,e),w)};c.get=o=>new Promise(k=>setTimeout(()=>k(g(o)),w))}return c};
 const P=firebase.firestore.DocumentReference.prototype,S0=P.set,U0=P.update;P.set=function(d,o){window.__W.push([this.path,Object.keys(d||{})]);return S0.apply(this,arguments)};P.update=function(d){window.__W.push([this.path,Object.keys(d||{})]);return U0.apply(this,arguments)}})();
try{firebase.firestore.FieldValue.delete=firebase.firestore.FieldValue.delete||(()=>null)}catch(e){}"""
CFG="""window.SE_CONFIG={org:"mh177",firebase:{apiKey:"TEST",projectId:"t"},ownerHash:"465bf0ff70fca5f4025f1dab7dd7a1ad8298b39f1635f64b0ad3cfa0bb78c334",ownerName:"विक्रम जी",updateUrl:"",photoUrl:""};"""
errs=[]
def items(rate): return {"d1":{"name":"AMUL GOLD 500ML","unit":"pc","sale":rate,"cat":"kirana","sub":"dairy","active":True,"order":1,"track":True,"plu":101},"d2":{"name":"SPRITE 250ML","unit":"pc","sale":20,"cat":"kirana","sub":"drinks","active":True,"order":2,"track":True},"d3":{"name":"KACHORI","unit":"pc","sale":25,"cat":"fast","active":False,"rev":1,"revTs":5,"order":3}}
async def page(ctx,mock,logged,slow,ls=None):
    pg=await ctx.new_page();pg.on("pageerror",lambda e: errs.append(str(e)[:300]))
    await pg.add_init_script(f"window.__MOCK__={json.dumps(mock)};window.__USERS__={{}};window.__LOGGED__={json.dumps(logged)};window.__SLOW__={slow};window.confirm=()=>true;window.alert=()=>{{}};window.print=()=>{{}};"
       +("(()=>{if(sessionStorage.getItem('__ls1'))return;sessionStorage.setItem('__ls1','1');const L=%s;for(const k in L)localStorage.setItem(k,L[k])})();"%json.dumps(ls) if ls else ""))
    await pg.route("**/lib/vendor.js",lambda r: r.fulfill(body=MOCK,content_type="application/javascript"));await pg.route("**/config.js",lambda r: r.fulfill(body=CFG,content_type="application/javascript"))
    await pg.route("**/migrate.json",lambda r: r.fulfill(json={"_org":"mh177","items":{}}));await pg.route(re.compile(r"^(?!http://127\.0\.0\.1).*"),lambda r: r.abort())
    await pg.goto(f"http://127.0.0.1:{PORT}/index.html");return pg
async def main():
    own={"uid":"own","email":"sabziexpress3600@gmail.com"};st={"uid":"st1","email":"9509000001@staff.mh177canteen.in"}
    PS={"d1":{"qty":-600},"d2":{"qty":12}}
    async with async_playwright() as p:
        b=await p.chromium.launch();ctx=await b.new_context(viewport={"width":400,"height":860},service_workers="block")
        # 1) साथी, पहली बार: पहचान सर्वर से (पहले जैसा) → role + नकल बने
        m={"items":items(34),"pstock":PS,"staff":{"st1":{"name":"दिनेश जी","phone":"9509000001","active":True}},"settings":{"main":{}}}
        pg=await page(ctx,m,st,0);await pg.wait_for_function("typeof S!=='undefined'&&S._itFirst&&S._pk1",timeout=20000);await pg.wait_for_timeout(300)
        r=await pg.evaluate("(async()=>({who:S.staff,ok:await SDL.fastSave(),role:JSON.parse(localStorage.getItem('se_role')).uid,n:S.items.filter(i=>!i.virtual).length}))()")
        assert r["ok"] and r["role"]=="st1" and r["n"]==3,r;await pg.close()
        # 2) दोबारा, सर्वर 4 से. देर से: नाम और सूची तुरंत, असली आते ही नया भाव; नकल से कोई लिखाई नहीं, ग्राहक-पेज नहीं
        m["items"]=items(36)
        pg=await page(ctx,m,st,4000);await pg.wait_for_function("typeof S!=='undefined'&&S.items&&S.items.length>1",timeout=3500)
        r=await pg.evaluate("(async()=>{S.tab='bill';showTab();await SON.publish(false);await new Promise(r=>setTimeout(r,250));return {t:Math.round(performance.now()),who:S.staff,own:S.isOwner,fast:!!S._fast,real:!!S._itFirst,sale:item('d1').sale,qty:S.pstock.d1&&S.pstock.d1.qty,rev:item('d3').active,w:__W.map(x=>x[0]),grid:document.querySelector('#grid').textContent.includes('AMUL GOLD'),boot:JSON.parse(localStorage.getItem('se_boot')).pop()}})()")
        print(r);assert r["t"]<3900 and r["who"]=="दिनेश जी" and not r["own"] and r["fast"] and not r["real"] and r["sale"]==34 and r["qty"]==-600 and r["rev"] and r["grid"] and r["boot"]["f"]==1,r
        assert not any(x.startswith("items/") or x=="pub/rates" for x in r["w"]),r["w"]
        # बिल में सामान डला हो और असली भाव आए → कार्ट का भाव भी नया
        await pg.evaluate("S.cart.push({id:'d1',key:'d1',name:'AMUL GOLD 500ML',unit:'pc',qty:2,rate:34,board:34,amt:68});renderCart()")
        await pg.wait_for_function("S._itFirst&&S._pk1",timeout=9000);await pg.wait_for_timeout(200)
        r=await pg.evaluate("({sale:item('d1').sale,amt:S.cart[0].amt,r:JSON.parse(localStorage.getItem('se_boot')).pop().r})");assert r["sale"]==36 and r["amt"]==72 and r["r"]>=4000,r
        await pg.close()
        # 3) दूसरे खाते (मालिक) को साथी की नकल नहीं; मालिक की पहचान भी याद → टिकट का इंतज़ार नहीं
        pg=await page(ctx,m,own,0);await pg.wait_for_function("typeof S!=='undefined'&&S._itFirst",timeout=20000);r=await pg.evaluate("({f:S._fast||0,own:S.isOwner,role:JSON.parse(localStorage.getItem('se_role')).uid})");assert r=={"f":0,"own":True,"role":"own"},r;await pg.close()
        pg=await page(ctx,m,own,4000);await pg.wait_for_function("typeof S!=='undefined'&&S.isOwner",timeout=3000);assert not await pg.evaluate("window.__tok||0");await pg.close()
        # 4) साथी का खाता मालिक ने बंद/हटाया → अगली बार अंदर नहीं टिकता
        ctx2=await b.new_context(viewport={"width":400,"height":860},service_workers="block");m2={**m,"staff":{}};import time
        pg=await page(ctx2,m2,st,200,{"se_role":json.dumps({"uid":"st1","name":"दिनेश जी","isOwner":False,"ts":int(time.time()*1000)})})
        await pg.wait_for_function("typeof S!=='undefined'&&S.uid==='st1'",timeout=5000);await pg.wait_for_function("!localStorage.getItem('se_role')",timeout=12000);await pg.close();await ctx2.close()
        # 5) "मिटाया" की खबर सूची से पहले → खाली सूची नहीं
        ctx3=await b.new_context(viewport={"width":400,"height":860},service_workers="block")
        pg=await page(ctx3,{**m,"settings":{"main":{"sdl":{"on":True}},"sdlDel":{"x":{"c":"items","i":"zz","t":1}}}},own,0,{"sdl_on":"1","sdl_n_items":"3","sdl_f_items":str(int(time.time()*1000))})
        await pg.wait_for_function("typeof S!=='undefined'&&S._itFirst",timeout=20000)
        r=await pg.evaluate("""async()=>{const got=[];const c=S.db.collection('items'),g0=S.db.collection;S.db.collection=p=>{const q=g0(p);if(p==='items'){const g=q.get.bind(q);q.get=o=>new Promise(k=>setTimeout(()=>k(g(o)),300))}return q};
          SDL.listen('items',s=>got.push(s.docs.length));await new Promise(r=>setTimeout(r,60));SDL._emit.items();const a=got.slice();await new Promise(r=>setTimeout(r,700));S.db.collection=g0;return {a,b:got,mode:SDL.mode.items}}""")
        print(r);assert r["a"]==[] and r["b"] and min(r["b"])==3,r;await ctx3.close()
        # 6) वेब-अपडेट फोटो-तिजोरी/तुरंत-सूची नहीं मिटाता
        src=open(R+"/web/se-platform.js",encoding="utf8").read();assert "se-(pvault|fast)" in src
        assert not errs,errs;await b.close();print("✅ ऐप तुरंत खुला: पहचान याद, सामान+स्टॉक की नकल, असली सूची बाद में, खाली सूची कभी नहीं")
asyncio.run(main())
