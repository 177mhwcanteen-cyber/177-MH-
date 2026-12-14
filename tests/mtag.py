"""🍬 मिठाई टैग (06-12-2026): SMT — बिना बारकोड ट्रे-टैग, 3 डिज़ाइन, किनारे खाली, सिर्फ़ काला-सफ़ेद, छपाई TSPL, लेबल टैब/बिलिंग/☰ से।\nउपयोग: python3 tests/mtag.py <www> <shots>"""
import asyncio, json, os, sys, threading, http.server, functools, re
from playwright.async_api import async_playwright
H=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(H,".."); WWW=os.path.abspath(sys.argv[1]); SHOTS=os.path.abspath(sys.argv[2]); os.makedirs(SHOTS,exist_ok=True); PORT=8841
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(("127.0.0.1",PORT),functools.partial(Q,directory=WWW));threading.Thread(target=srv.serve_forever,daemon=True).start()
MOCK=open(H+"/mock-firebase.js",encoding="utf8").read()+"\ntry{firebase.firestore.FieldValue.delete=firebase.firestore.FieldValue.delete||(()=>null)}catch(e){}\n"+open(os.path.join(R,"node_modules/jsbarcode/dist/JsBarcode.all.min.js"),encoding="utf8").read()
CFG="""window.SE_CONFIG={org:"mh177",firebase:{apiKey:"TEST",projectId:"t"},ownerHash:"465bf0ff70fca5f4025f1dab7dd7a1ad8298b39f1635f64b0ad3cfa0bb78c334",ownerName:"विक्रम जी",updateUrl:"",photoUrl:""};"""
errs=[]
async def page(b,mock,users):
    ctx=await b.new_context(viewport={"width":400,"height":860},service_workers="block")
    pg=await ctx.new_page();pg.on("pageerror",lambda e: errs.append(str(e)))
    await pg.add_init_script("window.SENative={isNative:false,BtPrinter:{print:async(o)=>{(window.__PR__=window.__PR__||[]).push(o);return {}}}};")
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
          let L=SMT.items();if(L.length<3){const k=S.items.filter(i=>!i.virtual).slice(0,3);k.forEach((i,j)=>{Object.assign(i,{cat:'mithai',unit:'kg'});const M=(window.__MOCK__.items||{})[i.id];if(M)Object.assign(M,{cat:'mithai',unit:'kg'})});L=SMT.items()}
          const g=L[0];const PG={name:'GULAB JAMUN (PER KG)',hi:'गुलाब जामुन',sale:440,unit:'kg'};Object.assign(g,PG);if((window.__MOCK__.items||{})[g.id])Object.assign(window.__MOCK__.items[g.id],PG);
          const k2=L[1];const PK={name:'KESAR MALAI CHAM CHAM SPECIAL 1KG',hi:'केसर मलाई चम चम',sale:580,unit:'kg'};Object.assign(k2,PK);if((window.__MOCK__.items||{})[k2.id])Object.assign(window.__MOCK__.items[k2.id],PK);
          o.n=SMT.items().length;o.nm=SMT.names(g);o.nm2=SMT.names(k2);o.per=SMT.per(g);
          await new Promise(r=>SMT.fontsThen(r));o.font=document.fonts.check('900 20px Cinzel');
          o.cv=[];for(const st of ['royal','band','clean'])for(const it of [g,k2]){const c=SMT.draw(it,{style:st,date:1,unit:1},'50x25');const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
            let gray=0,edge=0,ink=0;for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){const i=(y*c.width+x)*4,v=d[i];if(v!==0&&v!==255)gray++;if(v===0){ink++;if(x<16||x>=c.width-16||y<10||y>=c.height-8)edge++}}
            o.cv.push({st,id:it.id,w:c.width,h:c.height,gray,edge,ink,url:c.toDataURL('image/png')})}
          // शीट
          SMT.open(g.id);await W(500);o.sheet=!!document.querySelector('.sheet.smt');o.pv=!!document.getElementById('smtPv');o.q=SMT.Q().length;
          document.querySelector(`[data-smtp="${k2.id}"]`).click();document.querySelector(`[data-smtp="${k2.id}"]`)&&document.querySelector(`[data-smtp="${k2.id}"]`).click();await W(200);
          o.q2=SMT.Q().find(x=>x.id===k2.id).n;o.btn=(document.querySelector('[data-smtgo]')||{}).textContent||'';
          document.querySelector('[data-smtst="band"]').click();await W(300);o.style=SMT.cfg().style;o.db=((window.__MOCK__.settings||{}).main||{}).mtag;
          // छपाई (नकली लेबल प्रिंटर)
          let sent=null;const keep={rp:SE.rawPrint,cd:SE.canDirect};SE.canDirect=()=>true;SE.rawPrint=async(a,d,r)=>{sent={a,r,s:atob(d)}};localStorage.setItem('se_lbl','LB:01');localStorage.setItem('se_lbl_t','tspl');
          document.querySelector('[data-smtgo]').click();await W(800);SE.rawPrint=keep.rp;SE.canDirect=keep.cd;
          o.sent=sent?{a:sent.a,r:sent.r,size:/SIZE 50 mm,25 mm|SIZE 50/.test(sent.s),bm:(sent.s.match(/BITMAP/g)||[]).length,pr:(sent.s.match(/PRINT \d+/g)||[])}:null;
          o.log=Object.values(window.__MOCK__.labelLog||{}).filter(x=>x.batch==='mtag').length;
          closeSheet();
          // लेबल टैब बटन + खोज में 🍬
          S.tab='label';showTab();await W(400);o.ltab=!!document.querySelector('#p-label .paym [data-smtopen]');
          const q=document.getElementById('slQ');if(q){q.value='gulab';q.dispatchEvent(new Event('input',{bubbles:true}));await W(200)}o.lhit=!!document.querySelector('#slHits [data-smtopen]');
          // बिलिंग 🍬 श्रेणी
          S.tab='bill';showTab();S.q='';S.cat='mithai';S.sub='all';renderBill();await W(300);o.bar=!!document.querySelector('#grid .smt-bar');
          S.cat='kirana';renderBill();await W(100);o.bar2=!!document.querySelector('#grid .smt-bar');S.cat='all';renderBill();
          o.menu=!!(window.SMN&&SMN.acts().some(a=>a.k==='mtag'));o.lhitDbg=[...document.querySelectorAll('#slHits [data-sladd]')].map(b=>b.dataset.sladd+':'+SMT.isMithai(item(b.dataset.sladd)));
          return o}""")
        import base64
        for c in r["cv"]:
            open(os.path.join(SHOTS,f"mtag-{c['st']}-{c['id']}.png"),"wb").write(base64.b64decode(c["url"].split(",")[1]))
        r2={k:v for k,v in r.items() if k!="cv"};r2["cv"]=[{k:v for k,v in c.items() if k!="url"} for c in r["cv"]];print(r2)
        assert r["n"]>=2 and r["nm"]["en"]=="Gulab Jamun" and r["nm"]["hi"]=="गुलाब जामुन" and r["per"]=="प्रति किलो" and r["font"], r2
        assert r["nm2"]["en"]=="Kesar Malai Cham Cham Special", r2
        for c in r2["cv"]: assert c["w"]==400 and c["h"]==200 and c["gray"]==0 and c["edge"]==0 and c["ink"]>2500, c
        assert r["sheet"] and r["pv"] and r["q"]>=1 and r["q2"]==2 and "टैग छापें" in r["btn"] and r["style"]=="band" and r["db"] and r["db"]["style"]=="band", r2
        assert r["sent"] and r["sent"]["a"]=="LB:01" and r["sent"]["r"]=="label" and r["sent"]["bm"]>=2 and r["log"]>=1, r2
        assert r["ltab"] and r["lhit"] and r["bar"] and not r["bar2"] and r["menu"], r2
        # 🍬 बारकोड-मोड/लेबल-लिस्ट में खुली मिठाई = टैग (बिना बारकोड); 🛡️ प्रिंटर-पहरा
        z=await pg.evaluate("""async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));const o={};const g=SMT.items().find(i=>i.unit==='kg');g.barcode='';
          const pc=S.items.find(i=>!i.virtual&&i.unit==='pc'&&!SMT.isMithai(i));o.tag=[SL.isTag(g),SL.isTag(pc)];
          const a=SL.canvasFor(g,{}),b=SMT.draw(g);o.same=a.toDataURL()===b.toDataURL();
          let sent=0;const kp=SE.rawPrint,kc=SE.canDirect;SE.canDirect=()=>true;SE.rawPrint=async()=>{sent++};localStorage.setItem('se_lbl','LB:01');localStorage.setItem('se_lbl_t','tspl');
          o.n=await SL.print([{id:g.id,n:2}]);SE.rawPrint=kp;SE.canDirect=kc;o.sent=sent;
          // पहरा: नाम से पहचान
          o.k=[SPG.kind('XP-D4601B'),SPG.kind('POS-58'),SPG.kind('BlueTooth Printer'),SPG.kind('RPP02N'),SPG.kind('Xprinter XP-365B')];
          // लेबल का काम बिल-प्रिंटर पर (एक ही पता) → पूछे; "नहीं" = कुछ न छपे
          window.SENative.BtPrinter={print:async(o)=>{(window.__PR__=window.__PR__||[]).push(o);return {}}};SE.isNative=true;localStorage.setItem('se_prn','AA:11');localStorage.setItem('se_prn_n','POS-58');localStorage.setItem('se_lbl','AA:11');localStorage.setItem('se_lbl_n','POS-58');localStorage.removeItem('se_prnok');window.__PR__=[];
          let p=SE.rawPrint('AA:11',btoa('x'),'label').then(()=>'ok',e=>e.code||'err');await W(150);o.ask1=!!document.getElementById('spgAsk');o.askTxt=(document.querySelector('#spgAsk b')||{}).textContent||'';
          document.querySelector('[data-spg="0"]').click();o.r1=await p;o.pr1=window.__PR__.length;document.getElementById('sheet').innerHTML='';
          p=SE.rawPrint('AA:11',btoa('x'),'label').then(()=>'ok',e=>e.code||String(e&&(e.message||e.msg)||e));await W(150);document.querySelector('[data-spg="1"]').click();o.r2=await p.catch?await p:p;o.pr2=window.__PR__.length;
          p=SE.rawPrint('AA:11',btoa('x'),'label').then(()=>'ok',e=>e.code||'err');await W(150);o.ask3=!!document.getElementById('spgAsk');o.r3=await p;
          // बिल का काम: लेबल-नाम वाला प्रिंटर
          localStorage.setItem('se_prn','BB:22');localStorage.setItem('se_prn_n','XP-D4601B');localStorage.setItem('se_lbl','CC:33');localStorage.setItem('se_lbl_n','XP-D4601B');
          p=SE.rawPrint('BB:22',btoa('x'),'bill').then(()=>'ok',e=>e.code||'err');await W(150);o.askBill=(document.querySelector('#spgAsk b')||{}).textContent||'';document.querySelector('[data-spg="0"]').click();o.r4=await p;
          // सही जोड़ी पर कोई सवाल नहीं
          localStorage.setItem('se_prn','BB:22');localStorage.setItem('se_prn_n','POS-58');
          p=SE.rawPrint('CC:33',btoa('x'),'label').then(()=>'ok',e=>e.code||'err');await W(150);o.ask5=!!document.getElementById('spgAsk');o.r5=await p;
          // चुनते समय: लेबल प्रिंटर में बिल-प्रिंटर का पता
          document.body.insertAdjacentHTML('beforeend','<button id="tsel" data-lprnset="BB:22" data-n="POS-58" data-t="tspl">x</button>');
          document.getElementById('tsel').click();await W(150);o.askSel=!!document.getElementById('spgAsk');document.querySelector('[data-spg="0"]').click();await W(100);o.lbl=localStorage.getItem('se_lbl');
          document.getElementById('tsel').click();await W(150);document.querySelector('[data-spg="1"]').click();await W(200);o.lbl2=localStorage.getItem('se_lbl');document.getElementById('tsel').remove();
          SE.isNative=false;return o}""")
        print(z)
        assert z["tag"]==[True,False] and z["same"] and z["n"]==2 and z["sent"]==1, z
        assert z["k"]==["label","bill","","bill","label"], z
        assert z["ask1"] and "बिल" in z["askTxt"] and z["r1"]=="wrongprn" and z["pr1"]==0 and z["r2"]=="ok" and z["pr2"]==1 and not z["ask3"] and z["r3"]=="ok", z
        assert "लेबल" in z["askBill"] and z["r4"]=="wrongprn" and not z["ask5"] and z["r5"]=="ok", z
        assert z["askSel"] and z["lbl"]=="CC:33" and z["lbl2"]=="BB:22", z
        await pg.evaluate("S.cat='mithai';renderBill()");await pg.wait_for_timeout(300);await pg.screenshot(path=os.path.join(SHOTS,"mtag-bill.png"))
        for th in ("light","dark"):
            await pg.evaluate(f"document.documentElement.dataset.theme='{th}';SMT.open()");await pg.wait_for_timeout(800)
            await pg.screenshot(path=os.path.join(SHOTS,f"mtag-sheet-{th}.png"))
            ov=await pg.evaluate("(()=>{const s=document.querySelector('.sheet.smt');return s.scrollWidth>s.clientWidth+1})()");assert not ov,"चौड़ाई से बाहर"
        await pg.evaluate("document.documentElement.dataset.theme='light';closeSheet()")
        assert not [e for e in errs if "404" not in e], errs
        print("✅ मिठाई टैग टेस्ट पास")
        await b.close()
asyncio.run(main())
