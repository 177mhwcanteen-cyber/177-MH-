"""🔎 समझदार खोज (24-12-2026 दौर 2, web/se-khoj.js SKO): ग़लत वर्तनी / हिंदी-अंग्रेज़ी / जुड़े-टूटे शब्द → मिलता-जुलता सामान, सही खोज जस की तस,
Enter से अपने-आप कुछ नहीं, साथी की चुनी जोड़ी याद (सब फ़ोन), "500" = ग्राम/नाप (500 किलो/पीस नहीं), XYZ की शीट में असली सामान (रकम → वज़न),
पक्का मेल = एक बार पूछो, UDHARI = उधार खाता, 5000 सामान पर भी तेज़।
उपयोग: python3 tests/khojb.py <www> <shots>"""
import asyncio, functools, http.server, json, os, re, sys, threading
from playwright.async_api import async_playwright
H=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(H,".."); WWW=os.path.abspath(sys.argv[1]); SHOTS=os.path.abspath(sys.argv[2]); os.makedirs(SHOTS,exist_ok=True); PORT=8874
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(("127.0.0.1",PORT),functools.partial(Q,directory=WWW));threading.Thread(target=srv.serve_forever,daemon=True).start()
MOCK=open(H+"/mock-firebase.js",encoding="utf8").read()+"\ntry{firebase.firestore.FieldValue.delete=firebase.firestore.FieldValue.delete||(()=>null)}catch(e){}\n"+open(os.path.join(R,"node_modules/jsbarcode/dist/JsBarcode.all.min.js"),encoding="utf8").read()
CFG="""window.SE_CONFIG={org:"mh177",firebase:{apiKey:"TEST",projectId:"t"},ownerHash:"465bf0ff70fca5f4025f1dab7dd7a1ad8298b39f1635f64b0ad3cfa0bb78c334",ownerName:"विक्रम जी",updateUrl:"",photoUrl:""};"""
def it(id,name,hi,sale,unit="pc",alias="",size=""): return {"active":True,"name":name,"hi":hi,"alias":alias,"sale":sale,"mrp":sale,"unit":unit,"cat":"kirana","sub":"grocery","emoji":"📦","size":size,"track":False,"order":1}
IT={"elv":it("elv","SPICE VALLEY GREEN CARDAMOM ₹20","हरी इलायची पाउच",20,alias="elaichi"),"el500":it("el500","ROYAL DEEP ELAICHI 500G","इलायची 500 ग्राम",2600),
 "milk":it("milk","AMUL GOLD MILK 500ML","अमूल गोल्ड दूध",38),"mchoc":it("mchoc","AMUL MILK CHOCOLATE 35 G","अमूल मिल्क चॉकलेट",45),"katli":it("katli","SHAHI KAJU KATLI","काजू कतली",840,"kg"),
 "haj":it("haj","HAJMOLA MR AAM 1 PC","हाजमोला",1),"bis":it("bis","PRIYAGOLD MARIE LITE","बिस्कुट",10),"sug":it("sug","SUGAR CHEENI 1KG","चीनी",65),"kis":it("kis","KISMIS LOOSE","किशमिश खुला",400,"kg"),
 "mac":it("mac","MACHIS BOX","माचिस",1),"dhok":it("dhok","KHAMAN DHOKLA (2PC)","ढोकला",30),"star":it("star","CADBURY 5 STAR 20","5 स्टार",20),"nav":it("nav","NAVYA MAYONNAISE 1KG","नव्या",126)}
errs=[]
async def main():
    users={"sabziexpress3600@gmail.com":{"uid":"own","pw":"secret123"}}
    async with async_playwright() as p:
        b=await p.chromium.launch();ctx=await b.new_context(viewport={"width":400,"height":860},service_workers="block")
        pg=await ctx.new_page();pg.on("pageerror",lambda e: errs.append(str(e)))
        await pg.add_init_script(f"window.__MOCK__={json.dumps({'items':IT})};window.__USERS__={json.dumps(users)};window.print=()=>{{}};window.confirm=()=>true;window.alert=()=>{{}};")
        await pg.route("**/lib/vendor.js",lambda r: r.fulfill(body=MOCK,content_type="application/javascript"))
        await pg.route("**/config.js",lambda r: r.fulfill(body=CFG,content_type="application/javascript"))
        await pg.route("**/migrate.json",lambda r: r.fulfill(body='{"items":{}}',content_type="application/json"))
        await pg.route(re.compile(r"^(?!http://127\.0\.0\.1).*"),lambda r: r.abort())
        await pg.goto(f"http://127.0.0.1:{PORT}/index.html");await pg.wait_for_selector("#lock:not([hidden])")
        await pg.click('[data-lg="to-owner"]');await pg.fill("#lgEmail","sabziexpress3600@gmail.com");await pg.fill("#lgPass","secret123")
        await pg.click('[data-lg="owner-go"]');await pg.wait_for_selector("#lock",state="hidden");await pg.wait_for_timeout(1500)
        await pg.evaluate("S.tab='bill';showTab();document.querySelectorAll('.pinlock,#sgNag').forEach(x=>x.remove());window.__m=[];const t=window.toast;window.toast=(m,x)=>{__m.push(m);return t(m,x)}")
        async def q(t):
            await pg.fill("#q",t);await pg.wait_for_timeout(120);return await pg.evaluate("(()=>{const b=billList();return {ids:b.list.map(i=>i.id),fz:b.fz||0,qq:b.qq,tip:document.getElementById('qtip').textContent,grid:[...document.querySelectorAll('#grid [data-item]')].map(x=>x.dataset.item)}})()")
        # 1) ग़लत वर्तनी → सही सामान सबसे ऊपर, "≈" लिखा दिखे
        for t,want in [("ILAISHI",{"elv","el500"}),("HAJ MOLA",{"haj"}),("BISKUT",{"bis"}),("SUGAT",{"sug"}),("KHAMMAN DHOKLA",{"dhok"}),("MACHIC",{"mac"}),("5STAR",{"star"}),("चिनी",{"sug"})]:
            r=await q(t);assert r["ids"] and r["ids"][0] in want and r["grid"][:1]==r["ids"][:1],(t,r)
        r=await q("ILAISHI");assert r["fz"]==1 and r["tip"].startswith("≈") and set(r["ids"][:2])=={"elv","el500"},r;await pg.screenshot(path=SHOTS+"/khojb.png")
        # 2) मिलते-जुलते पर Enter से कुछ नहीं जुड़ता (एक ही हो तब भी)
        r=await q("MACHIC");await pg.press("#q","Enter");assert await pg.evaluate("S.cart.length")==0
        # 3) सही खोज जस की तस — SKO हो या न हो, वही नतीजा
        for t in ["amul","kaju","chee","mac","इलायची","हरी","38","20"]:
            a=(await q(t))["ids"];c=await pg.evaluate("(()=>{const k=window.SKO;window.SKO=null;const L=billList().list.map(i=>i.id);window.SKO=k;return L})()");assert a==c and not (await pg.evaluate("billList().fz||0")),(t,a,c)
        # 4) अलग-अलग शब्द: AMUL MILK → दूध भी (पहले सिर्फ़ चॉकलेट)
        r=await q("amul milk");assert set(r["ids"])=={"milk","mchoc"} and r["fz"]==0,r
        # 5) "500" नाप है, मात्रा नहीं; किलो वाले पर ग्राम
        r=await q("amul milk 500");assert r["ids"]==["milk"] and r["qq"]==0,r
        r=await q("kaju katli 500");assert "आधा किलो" in r["tip"] or "500 ग्राम" in r["tip"],r
        await pg.press("#q","Enter");c=await pg.evaluate("S.cart.map(l=>[l.id,l.qty,l.amt])");assert c==[["katli",0.5,420]],c
        r=await q("machis 3");await pg.press("#q","Enter");c=await pg.evaluate("S.cart.map(l=>[l.id,l.qty,l.amt])");assert c[1]==["mac",3,3],c;await pg.evaluate("S.cart.length=0;renderCart()")
        # 6) दबाया = याद: अगली बार वही सबसे ऊपर, और Firestore में (सब फ़ोन)
        r=await q("ILAISHI");await pg.evaluate("document.querySelector('#grid [data-item=\"el500\"] .tile, #grid [data-item=\"el500\"]').click()");await pg.wait_for_timeout(200)
        k=await pg.evaluate("[SKO.key('ILAISHI'),SKO.learned('ilaishi'),(__MOCK__['days/_xyz/meta']||{}).names]");assert k[1]=={"el500":1} and k[2]["al"][k[0]]["el500"]==1,k
        r=await q("ilaishi");assert r["ids"][0]=="el500",r
        await pg.evaluate("clearSearch();S.cart.length=0;renderBill();renderCart()")
        # 7) XYZ की शीट: नाम लिखते ही असली सामान; किलो वाला = रकम का वज़न, पूरे रुपये; पीस वाला = रकम ÷ भाव
        x=await pg.evaluate("""async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms)),set=(i,v)=>{const e=document.getElementById(i);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))},o={},cart=()=>S.cart.map(l=>[l.id,l.qty,l.amt]);
          SXY.sheet();set('xyAmt','100');set('xyNote','kaju katlee');await W(50);o.t=document.getElementById('xyReal').textContent;document.querySelector('[data-xyr="katli"]').click();await W(80);o.a=cart();S.cart.length=0;
          SXY.sheet();set('xyAmt','40');set('xyNote','ILAICHEE');await W(50);document.querySelector('[data-xyr="elv"]').click();await W(80);o.b=cart();S.cart.length=0;
          SXY.sheet();set('xyNote','kaju katli');await W(50);document.querySelector('[data-xyr="katli"]').click();await W(80);o.pop=!!document.querySelector('.qpop #qIn');closeSheet();o.b2=cart();
          /* पक्का मेल + XYZ दबाया → एक बार पूछे, दूसरी बार XYZ ही; उसी नाम पर फिर नहीं पूछे */
          __m.length=0;SXY.sheet();set('xyAmt','65');set('xyNote','SUGAR');await W(50);const s=()=>document.querySelector('[data-xysave]').click();s();await W(50);o.ask=cart().length;o.m=__m.join('|');s();await W(80);o.c=S.cart.map(l=>[l.id,l.name,l.amt]);
          S.cart.length=0;SXY.sheet();set('xyAmt','65');set('xyNote','SUGAR');s();await W(80);o.again=S.cart.length;S.cart.length=0;
          /* नाम ऐप में नहीं → सीधे XYZ (कोई सवाल नहीं) */SXY.sheet();set('xyAmt','20');set('xyNote','RIBBON GOLA PATTI');await W(50);o.none=document.getElementById('xyReal').textContent;s();await W(80);o.d=S.cart.map(l=>[l.id,l.amt]);
          /* पुरानी XYZ पंक्ति खोलकर असली सामान चुना → XYZ पंक्ति हटे */SXY.sheet(null,0);set('xyNote','machis');await W(50);document.querySelector('[data-xyr="mac"]').click();await W(80);o.e=cart();S.cart.length=0;
          SXY.sheet();set('xyNote','UDHARI');await W(50);o.u=document.getElementById('xyReal').textContent;document.querySelector('[data-xyud]').click();await W(150);o.tab=S.tab;S.tab='bill';showTab();return o}""")
        print({k:v for k,v in x.items() if k not in("t",)})
        assert "KAJU KATLI" in x["t"] and "119 ग्राम" in x["t"] and x["a"][0][0]=="katli" and x["a"][0][2]==100, x
        assert x["b"]==[["elv",2,40]] and x["pop"] and x["b2"]==[], x
        assert x["ask"]==0 and "ऐप में है" in x["m"] and x["c"]==[["xyz","XYZ: SUGAR",65]] and x["again"]==1 and x["none"]=="" and x["d"]==[["xyz",20]], x
        assert x["e"][0][0]=="mac" and len(x["e"])==1 and "उधार" in x["u"] and x["tab"]=="udhar", x
        # 8) बाकी खोज-डिब्बे: खाली नतीजे पर ही मदद
        o=await pg.evaluate("[SKO.or([], 'ILAISHI', i=>!i.virtual, 5).map(i=>i.id).slice(0,2).sort(), SKO.or([item('mac')],'ILAISHI').map(i=>i.id), SKO.or([],'ab').length, SRK&&typeof SRK.canon]");assert o[0]==["el500","elv"] and o[1]==["mac"] and o[2]==0,o
        # 9) 5000 सामान: एक खोज का समय (धीमे फ़ोन पर भी टाइपिंग न अटके)
        t=await pg.evaluate("""()=>{const W='AMUL GOLD ROYAL FRESH MASALA PREMIUM SPECIAL CLASSIC CREAM BUTTER ORANGE MANGO LEMON SILVER JUMBO KESAR'.split(' '),A=[];for(let i=0;i<5000;i++)A.push({id:'z'+i,name:W[i%15]+' '+W[(i*7)%15]+' '+String.fromCharCode(65+i%26,65+(i*3)%26,65+(i*5)%26,65+(i*11)%26)+' '+(i%900)+'G',active:true});
          let a=performance.now();SKO.index(A);const ix=performance.now()-a;const T=['ILAISHI','AMUL MASLA','DISPOJAL','KESHAR CRIM'].map(q=>{a=performance.now();SKO.search(q,{items:A});return performance.now()-a});SKO.index(S.items);return [ix,...T].map(x=>Math.round(x))}""")
        print("ms",t);assert t[0]<1500 and max(t[1:])<400,t
        assert not errs, errs
        await b.close();print("✅ समझदार खोज: ग़लत वर्तनी पर भी सामान मिले, सही खोज वैसी ही, XYZ से पहले असली सामान")
asyncio.run(main())
