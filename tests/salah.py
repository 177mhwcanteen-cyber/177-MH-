"""💡 सलाह (फेज़-2 के 7 सुझाव, 14-12-2026): SSL — पहले बेचो, मरा माल, साथ बिकते, फिर से मँगाओ, कल कितना बनाना, सोए ग्राहक, आयोजन.\nउपयोग: python3 tests/salah.py <www> <shots>"""
import asyncio, json, os, sys, threading, http.server, functools, re
from playwright.async_api import async_playwright
H=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(H,".."); WWW=os.path.abspath(sys.argv[1]); SHOTS=os.path.abspath(sys.argv[2]); os.makedirs(SHOTS,exist_ok=True); PORT=8877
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
        r=await pg.evaluate("""()=>{const o={};const d=today(),add=k=>{const x=new Date(d+'T12:00:00Z');x.setUTCDate(x.getUTCDate()+k);return x.toISOString().slice(0,10)};
          const A=item('k1001'),Bi=item('k1002'),C=item('k1003'),M=item('k1004');
          A.pexp=add(5);Bi.pexp=add(-2);C.pexp=add(20);M.pexp=add(90);[A,Bi,C].forEach(i=>i.track=true);
          S.pstock.k1001={qty:3};S.pstock.k1002={qty:2};S.pstock.k1003={qty:0};
          o.exp=SSL.expList([A,Bi,C,M],d).map(r=>[r.id,r.b]);
          const ln=(it,q)=>({id:it.id,name:it.name,unit:it.unit,qty:q,rate:+it.sale,amt:+it.sale*q});
          const B=[{lines:[ln(A,1),ln(Bi,1)]},{lines:[ln(A,1),ln(Bi,2),ln(C,1)]},{lines:[ln(Bi,1),ln(A,3)]},{cancelled:true,lines:[ln(A,1),ln(C,1)]},{lines:[ln(A,1),ln(C,1)]}];
          o.pairs=SSL.pairs(B,3).map(p=>[p.a,p.b,p.c,p.pa,p.pb]);
          M.cat='mithai';M.unit='kg';const tom=add(1),w=k=>{const x=new Date(tom+'T12:00:00Z');x.setUTCDate(x.getUTCDate()-7*k);return x.toISOString().slice(0,10)};
          const MB=[{date:w(1),lines:[ln(M,2)]},{date:w(2),lines:[ln(M,1.5)]},{date:w(3),lines:[ln(M,2.5)]},{date:add(0),lines:[ln(M,9)]},{date:w(1),lines:[ln(A,4)]}];
          const m1=SSL.make(MB,d,[]),m2=SSL.make(MB,d,[{d:tom,t:'दिवाली',x:2}]);
          o.make=[m1.L.map(x=>[x.id,x.q]),m1.x,m2.L.map(x=>[x.id,x.q]),m2.x];
          const now=Date.now();
          o.sleep=SSL.sleepy([{id:'9876543210',name:'RAM',visits:3,lastTs:now-40*864e5,spent:900,lastCart:[{id:'k1002',qty:1}]},
            {id:'9876500000',visits:1,lastTs:now-40*864e5},{id:'9876511111',visits:5,lastTs:now-3*864e5}],now).map(c=>[c.ph,c.days,c.fav,c.msg.includes('RAM जी')&&c.msg.includes(NM2(item('k1002')))]);
          function NM2(it){return SE.capNm?SE.capNm(it.short||it.name):(it.short||it.name)}
          o.again=SSL.again([{id:'k1001',nm:'A',need:5,cover:1},{id:'k1002',nm:'B',need:2,cover:3},{id:'k1003',nm:'C',need:0,cover:9}],{k1001:12,k1003:4}).map(r=>[r.id,r.q]);
          o.up=SSL.upcoming([{d:add(3),t:'x'},{d:add(-5),t:'old'},{d:add(60),t:'far'},{d:add(-1),to:add(2),t:'mela'}],d).map(e=>e.t);
          o.turn=SSL.turns([{id:'k1001',amt:100,valS:100,dead:false},{id:'k1002',amt:0,valS:50,dead:true}],28).length>=0;
          return o}""")
        print(r)
        assert r["exp"]==[["k1002","x"],["k1001","7"]], r
        assert r["pairs"]==[["k1001","k1002",3,75,100]], r
        assert r["make"]==[[["k1004",1.5]],1,[["k1004",3]],2], r
        assert r["sleep"]==[["9876543210",40,"k1002",True]], r
        assert r["again"]==[["k1001",12]], r
        assert r["up"]==["mela","x"], r
        # ---- टैब खुले, डिब्बे दिखें, आयोजन जुड़े ----
        await pg.evaluate("S.customers=[{id:'9876543210',name:'RAM',visits:3,lastTs:Date.now()-40*864e5,spent:900,lastCart:[{id:'k1002',qty:1}]}]")
        await pg.evaluate("SIV.open('slh')");await pg.wait_for_timeout(2500)
        n=await pg.evaluate("document.querySelectorAll('.siv-sh .ssl-box').length")
        assert n==7, n
        await pg.evaluate("document.querySelector('[data-sslsec=\"ev\"]').open=true");await pg.wait_for_timeout(200)
        await pg.fill("#sslEvT","दिवाली");await pg.click("[data-sslevadd]");await pg.wait_for_timeout(800)
        ev=await pg.evaluate("(S.settings.ev||[]).map(e=>[e.t,e.x])")
        assert ev==[["दिवाली",1.5]], ev
        await pg.evaluate("document.querySelector('[data-sslsec=\"sleep\"]').open=true");await pg.wait_for_timeout(200)
        msg=await pg.evaluate("(document.querySelector('.ssl-msg')||{}).textContent||''")
        assert "RAM" in msg and "9876543210" not in await pg.evaluate("document.querySelector('.ssl').textContent"), msg
        await pg.screenshot(path=SHOTS+"/salah-owner.png",full_page=False)
        # साथी को टैब नहीं
        tabs=await pg.evaluate("S.isOwner=false;SIV.open();[...document.querySelectorAll('[data-sivtab]')].map(b=>b.dataset.sivtab)")
        assert "slh" not in tabs, tabs
        await b.close()
    assert not errs, errs
    print("✅ 💡 सलाह टेस्ट पास")
asyncio.run(main())
