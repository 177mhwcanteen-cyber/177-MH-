"""💲 भाव जाँच (06-12-2026): फ़िल्टर, पहरा (इंडिया गेट जैसी गलती), MRP नहीं की 2 इंच पर्ची।\nउपयोग: python3 tests/pchk.py <www> <shots>"""
import asyncio, json, os, sys, threading, http.server, functools, re
from playwright.async_api import async_playwright
H=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(H,".."); WWW=os.path.abspath(sys.argv[1]); SHOTS=os.path.abspath(sys.argv[2]); os.makedirs(SHOTS,exist_ok=True); PORT=8813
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
        r=await pg.evaluate("""async()=>{const L=S.items.filter(i=>!i.virtual&&i.active!==false&&i.cat==='kirana').slice(0,5);const [a,b,c,d,e]=L;
          for(const i of S.items){if(!i.virtual){i.mrp=+i.sale||0}}
          Object.assign(a,{name:'INDIA GATE RICE 1KG',mrp:100,sale:68,cost:90,unit:'pc'});   // 32% छूट, खरीद से कम
          Object.assign(b,{mrp:50,sale:55,cost:40,unit:'pc'});    // MRP से ज़्यादा
          Object.assign(c,{mrp:100,sale:85,cost:70,unit:'pc'});   // 15%
          Object.assign(d,{mrp:0,sale:30,cost:20,unit:'pc',cat:'kirana',rack:'5-3'});    // MRP नहीं
          Object.assign(e,{mrp:200,sale:90,cost:0,unit:'pc'});    // 55%
          const info=SPC.info(a);const cnt=SPC.counts();const ids=f=>SPC.list(f).map(x=>x.it.id);
          const out={disc:info.disc,loss:info.loss,cnt,over:ids('over').includes(b.id),d10:[a,c,e].every(i=>ids('d10').includes(i.id)),d20:!ids('d20').includes(c.id)&&ids('d20').includes(a.id),
            d50:ids('d50'),nomrp:ids('nomrp').includes(d.id),bad:[a.id,b.id,e.id].every(i=>ids('bad').includes(i)),loss_:ids('loss')};
          out.e_id=e.id;out.a_id=a.id;
          // पहरा — मालिक
          out.g_ow_over=SPC.guard(b,60).ok;out.g_ow_loss1=SPC.guard(a,70).ok;out.g_ow_loss2=SPC.guard(a,70).ok;out.g_ow_ok=SPC.guard(c,80).ok;
          // पहरा — साथी
          S.isOwner=false;out.st_cnt_loss=('loss' in SPC.counts());const g1=SPC.guard(a,68);out.g_st_loss=[g1.ok,/घाटा/.test(g1.msg),/90/.test(g1.msg)];
          out.g_st_32=SPC.guard({id:'x',mrp:100,cost:60},68).ok;out.g_st_32b=SPC.guard({id:'x',mrp:100,cost:60},68).ok;out.g_st_10=SPC.guard({id:'x',mrp:100,cost:60},90).ok;out.g_st_32w=SPC.guard({id:'x',mrp:100,cost:60},68).warn||'';out.g_bar=(document.getElementById('sbWarn')||{}).textContent||'';
          S.tab='day';showTab();await new Promise(r=>setTimeout(r,300));out.chip_st=!!document.querySelector('#p-day [data-spcopen]');
          S.isOwner=true;renderDay();await new Promise(r=>setTimeout(r,200));
          document.querySelector('#p-day [data-spcopen]').click();await new Promise(r=>setTimeout(r,250));
          out.rows_bad=document.querySelectorAll('.spc [data-spcrow]').length;
          document.querySelector('[data-spcf="nomrp"]').click();await new Promise(r=>setTimeout(r,200));
          out.prnBtn=!!document.querySelector('[data-spcprn]');out.mrpIn=!!document.querySelector(`[data-spcmrp="${d.id}"]`);
          const cv=SPC.slipCanvas(SPC.list('nomrp'));out.cv=[cv.width,cv.height>150];
          let sent=null;SE.canDirect=()=>true;localStorage.setItem('se_prn','AA');SE.rawPrint=async(ad,data,k)=>{sent=[ad,k,typeof data]};
          document.querySelector('[data-spcprn]').click();await new Promise(r=>setTimeout(r,600));out.sent=sent||document.getElementById('toast').textContent;
          document.querySelector(`[data-spcmrp="${d.id}"]`).value='35';document.querySelector(`[data-spcmrpgo="${d.id}"]`).click();await new Promise(r=>setTimeout(r,300));
          out.mrpSet=d.mrp;out.nomrpAfter=SPC.list('nomrp').some(x=>x.it.id===d.id);
          document.querySelector('[data-spcf="bad"]').click();await new Promise(r=>setTimeout(r,200));
          return out}""")
        print(r)
        assert r["disc"]==32 and r["loss"], r
        assert r["over"] and r["d10"] and r["d20"] and r["e_id"] in r["d50"] and r["nomrp"] and r["bad"] and r["a_id"] in r["loss_"], r
        # ⚖ 11-12 शाम (पत्थर का नियम "बिलिंग कभी न रुके"): पहरा कभी नहीं रोकता — सिर्फ़ चेतावनी (warn) + पीली पट्टी
        assert r["g_ow_over"] is True and r["g_ow_loss1"] is True and r["g_ow_loss2"] is True and r["g_ow_ok"] is True, r
        assert r["st_cnt_loss"] is False and r["g_st_loss"]==[True,True,False], r   # साथी को खरीद का अंक नहीं
        assert r["g_st_32"] is True and r["g_st_32b"] is True and r["g_st_10"] is True and "छूट" in r["g_st_32w"] and "रिपोर्ट" in r["g_bar"], r
        assert r["chip_st"] and r["rows_bad"]>=3 and r["prnBtn"] and r["mrpIn"] and r["cv"]==[384,True], r
        assert r["sent"]==["AA","bill","string"], r
        assert r["mrpSet"]==35 and not r["nomrpAfter"], r
        await pg.screenshot(path=os.path.join(SHOTS,"pchk.png"))
        # ✏️ भाव बदलें में पहरा (साथी): 40% छूट → ⚖ 11-12 शाम: भाव बदल जाए, पीली पट्टी + priceLog में w
        t=await pg.evaluate("""async()=>{S.isOwner=false;const it=S.items.find(i=>i.id===%s);it.cost=0;it.mrp=100;it.sale=68;closeSheet();SR.rateSheet(it);await new Promise(r=>setTimeout(r,100));
          document.getElementById('rnIn').value='60';document.querySelector('[data-rnsave]').click();await new Promise(r=>setTimeout(r,200));
          const t1=(document.getElementById('sbWarn')||{}).textContent||'',s1=it.sale;const pl=Object.values(window.__MOCK__['priceLog']||{}).filter(x=>x.itemId===it.id&&x.new===60);it.sale=68;S.isOwner=true;return [t1,s1,pl.map(x=>x.w||'')]}""" % json.dumps(r["a_id"]))
        print(t); assert "छूट" in t[0] and "रिपोर्ट" in t[0] and t[1]==60 and t[2] and "छूट" in t[2][0], t
        # 🅲 भाग C: एक पॉपअप — साथी MRP+रैक बदले → priceLog 2 (mrp, rack); बिक्री > नया MRP पर रोक; मालिक कार्ड में तीनों चिप
        c=await pg.evaluate("""async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));const o={};const it=S.items.find(i=>i.id===%s);it.cost=50;it.mrp=100;it.sale=90;it.rack='';
          S.isOwner=false;closeSheet();SR.rateSheet(it);await W(100);o.pop=!!document.querySelector('.spc-ep')&&!!document.getElementById('rnMrp')&&!!document.getElementById('rnRk')&&!document.getElementById('rnCost');
          document.getElementById('rnMrp').value='80';document.querySelector('[data-rnsave]').click();await W(250);o.t1=(document.getElementById('sbWarn')||{}).textContent||'';o.m1=it.mrp;
          closeSheet();SR.rateSheet(it);await W(100);const n0=Object.values(window.__MOCK__['priceLog']||{}).length;
          document.getElementById('rnMrp').value='120';document.getElementById('rnRk').value='11-3';document.querySelector('[data-rnsave]').click();await W(400);
          const pl=Object.values(window.__MOCK__['priceLog']||{});o.pl=pl.length-n0;o.f=pl.slice(-2).map(x=>x.field).sort();o.it=[it.mrp,it.rack];
          const db=(window.__MOCK__['items']||{})[it.id]||{};o.db=[db.mrp,db.rack,db.fixByName];o.my=SPC.myChg().length;
          SR.rateSheet(it);await W(100);o.myList=!!document.querySelector('.spc-my');closeSheet();
          S.isOwner=true;S.priceLog=pl.map(x=>({...x})).concat([{itemId:it.id,name:it.name,field:'sale',old:95,new:68,ts:Date.now(),byName:'दिनेश जी'}]);
          S.tab='report';showTab();S.repSel='';renderReport();await W(200);const rc=document.querySelector('#p-report .sbb-rc');
          o.chips=rc?[...new Set([...rc.querySelectorAll('.sbb-fc')].map(x=>x.className.split(' ').pop()))].sort():[];
          SR.rateSheet(it);await W(80);o.ownCost=!!document.getElementById('rnCost');closeSheet();S.tab='bill';showTab();return o}""" % json.dumps(r["a_id"]))
        print(c)
        assert c["pop"] and "MRP" in c["t1"] and "रिपोर्ट" in c["t1"] and c["m1"]==80, c   # ⚖ 11-12 शाम: रोक नहीं, चेतावनी
        assert c["pl"]==2 and c["f"]==["mrp","rack"] and c["it"]==[120,"11-3"] and c["db"][0]==120 and c["db"][1]=="11-3" and c["db"][2], c
        assert c["my"]>=2 and c["myList"] and c["ownCost"] and set(c["chips"])>={"mrp","sale"}, c   # कार्ड पर ऊपर के 3 (पहली MRP भी अब दर्ज); rack ऊपर c["f"] में
        # 🅴 E1 सीमा सेटिंग + E2 सुधार में भाव-पहरा
        e=await pg.evaluate("""async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));const o={};S.tab='set';showTab();await W(300);o.card=!!document.getElementById('spcSet');
          document.querySelector('[data-spcmax="30"]').click();await W(300);o.max=SPC.max();o.db=(window.__MOCK__['settings']||{}).main&&window.__MOCK__['settings'].main.pcMax;
          const it=S.items.find(i=>!i.virtual&&+i.sale>0);it.mrp=100;it.sale=90;o.sud=window.SUD?await SUD.apply(it,{sale:150},'t'):null;o.sale=it.sale;it.sale=90;
          document.querySelector('[data-spcmax="20"]').click();await W(200);S.tab='bill';showTab();return o}""")
        print(e); assert e["card"] and e["max"]==30 and e["db"]==30 and e["sud"] and e["sale"]==150, e   # ⚖ 11-12 शाम: MRP से ऊपर भी सेव (चेतावनी + रिपोर्ट)
        # 💲 v2 (06-12 शाम): रैक-वार समूह ("रैक नहीं" ऊपर), नए फ़िल्टर, टैप = वहीं बदलें, साथी MRP+रैक सेव → सूची से हटे + सुधार-लॉग
        v=await pg.evaluate("""async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));const o={};S.isOwner=false;
          const L=S.items.filter(i=>!i.virtual&&i.active!==false&&i.cat==='kirana').slice(10,16);
          L.forEach((it,i)=>{const P={mrp:0,sale:20+i,unit:'pc',rack:['11-8','5-4','','11-2','5-1',''][i]};Object.assign(it,P);const M=(window.__MOCK__.items||{})[it.id];if(M)Object.assign(M,P)});
          SPC.open('nomrp');await W(200);
          o.chips=[...document.querySelectorAll('.spc-f [data-spcf]')].map(b=>b.dataset.spcf);
          o.groups=[...document.querySelectorAll('.spc-g h4')].map(h=>h.textContent.trim().slice(0,12));
          const ids=[...document.querySelectorAll('.spc-l [data-spcrow]')].map(r=>r.dataset.spcrow);
          o.order=L.map(it=>ids.indexOf(it.id));
          o.rks=document.querySelectorAll('[data-spcrk]').length;
          const t=L[2];document.querySelector(`[data-spctap="${t.id}"]`).click();await W(150);
          o.open=!!document.querySelector(`[data-spcrow="${t.id}"] .spc-x`)&&!!document.getElementById('rnRk')&&!!document.querySelector('[data-spcph]');
          document.getElementById('rnMrp').value='30';document.getElementById('rnRk').value='11-3';document.querySelector(`[data-spcsave="${t.id}"]`).click();await W(700);
          {const t1=item(t.id);o.saved=[t1.mrp,t1.rack]}/* 24-12: सूची ताज़ा हो जाए तो t पुराना object */o.gone=!document.querySelector(`[data-spcrow="${t.id}"]`);o.next=SPC.openId;
          o.fix=(window.SUD&&SUD.log||[]).filter(e=>e.id===t.id).map(e=>e.k).sort();
          o.dn=(document.querySelector('.spc-dn')||{}).textContent||'';
          const q=L[0];const qi=document.querySelector(`[data-spcmrp="${q.id}"]`);o.quick=!!qi;
          SPC.f='norack';SPC.openId='';SPC.redraw();await W(100);o.norackFirst=(document.querySelector('.spc-g h4')||{}).textContent||'';
          document.querySelector('[data-spcf="nophoto"]').click();await W(100);o.ph=document.querySelector('[data-spcf="nophoto"]').getAttribute('aria-pressed');
          SPC.f='nomrp';SPC.redraw();await W(100);return o}""")
        print(v)
        assert {"nomrp","norack","nophoto","nosale","nohi","nobc","blur"}<=set(v["chips"]), v
        assert v["groups"][0].startswith("❔") and v["order"][2]<v["order"][4]<v["order"][1]<v["order"][3]<v["order"][0], v
        assert v["rks"]>=3 and v["open"] and v["saved"]==[30,"11-3"] and v["gone"] and v["fix"]==["mrp","rack"] and "आज आपने" in v["dn"] and v["quick"], v
        assert v["norackFirst"].startswith("❔") and v["ph"]=="true", v
        # 📊 13-12 महा-जाँच चरण 4: तैयारी (जगह · MRP · फोटो) + रैक-वार
        pg4=await pg.evaluate("""async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));const it=S.items.find(i=>!i.virtual&&i.active!==false&&i.cat==='kirana'&&i.sale>0);const was=it.rack;
          it.rack='';SPC._pg=null;const p1=SPC.prog();it.rack='11-5';SPC._pg=null;const p2=SPC.prog();it.rack=was;SPC._pg=null;
          closeSheet();SPC.pgOpen=false;SPC.open('bad');await W(250);const s=document.querySelector('.spc-prog summary');const sum=s?s.textContent:'';if(s)s.click();await W(150);
          const b=document.querySelector('.spc-pb[data-spcf="norack"]');if(b)b.click();await W(250);
          return {sum,p:[p1.rk[0]+1===p2.rk[0],p1.rk[1]===p2.rk[1],p2.racks.some(g=>g.k==='11')],bars:document.querySelectorAll('.spc-pb').length,rb:document.querySelectorAll('.spc-rb').length,f:SPC.f,open:!!document.querySelector('.spc-prog[open]')}}""")
        print(pg4)
        assert "तैयारी" in pg4["sum"] and "%" in pg4["sum"] and pg4["p"]==[True,True,True], pg4
        assert pg4["bars"]==3 and pg4["rb"]>=1 and pg4["f"]=="norack" and pg4["open"], pg4
        print("✓ तैयारी (रैक-वार प्रगति)")
        for th,vw in (("light",360),("dark",412)):
            await pg.set_viewport_size({"width":vw,"height":820})
            await pg.evaluate(f"document.documentElement.dataset.theme='{th}';SPC.pgOpen=true;SPC.open('nomrp');SPC.openId=document.querySelector('.spc-l [data-spcrow]').dataset.spcrow;SPC.redraw()");await pg.wait_for_timeout(400)
            await pg.screenshot(path=os.path.join(SHOTS,f"pchk-v2-{th}.png"))
            ov=await pg.evaluate("(()=>{const s=document.querySelector('.sheet.spc');if(s.scrollWidth<=s.clientWidth+1)return false;const W=s.getBoundingClientRect().right;return [...s.querySelectorAll('*')].filter(e=>e.getBoundingClientRect().right>W+1).slice(0,4).map(e=>e.className+'|'+e.tagName+'|'+Math.round(e.getBoundingClientRect().right))})()")
            assert not ov, ("भाव जाँच चौड़ाई से बाहर",ov)
        await pg.evaluate("document.documentElement.dataset.theme='light';closeSheet()")
        assert not [e for e in errs if "404" not in e], errs
        print("✅ भाव जाँच टेस्ट पास")
        await b.close()
asyncio.run(main())
