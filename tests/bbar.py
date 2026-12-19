"""🧾 बिलिंग पट्टी + कई ग्राहक + भाव-बदलाव (06-12-2026): SBB.\nउपयोग: python3 tests/bbar.py <www> <shots>"""
import asyncio, json, os, sys, threading, http.server, functools, re
from playwright.async_api import async_playwright
H=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(H,".."); WWW=os.path.abspath(sys.argv[1]); SHOTS=os.path.abspath(sys.argv[2]); os.makedirs(SHOTS,exist_ok=True); PORT=8815
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(("127.0.0.1",PORT),functools.partial(Q,directory=WWW));threading.Thread(target=srv.serve_forever,daemon=True).start()
MOCK=open(H+"/mock-firebase.js",encoding="utf8").read()+"\ntry{firebase.firestore.FieldValue.delete=firebase.firestore.FieldValue.delete||(()=>null)}catch(e){}\n"+open(os.path.join(R,"node_modules/jsbarcode/dist/JsBarcode.all.min.js"),encoding="utf8").read()
CFG="""window.SE_CONFIG={org:"mh177",firebase:{apiKey:"TEST",projectId:"t"},ownerHash:"465bf0ff70fca5f4025f1dab7dd7a1ad8298b39f1635f64b0ad3cfa0bb78c334",ownerName:"विक्रम जी",updateUrl:"",photoUrl:"",stores:{sabji:{pid:"x",key:"y",base:"https://ex.com/"}}};"""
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
        await pg.evaluate("S.tab='bill';showTab()");await pg.wait_for_timeout(400)
        r=await pg.evaluate("""async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));const o={};
          renderBillTabs();o.btns=[...document.querySelectorAll('#bcust .sbb-t')].map(x=>x.textContent.trim().slice(0,6));o.nocust=!document.querySelector('#btabs [data-sbbcust]');
          SBB.custPop();await W(100);const ph=document.getElementById('sbbPh');
          ph.value='9876543210';ph.dispatchEvent(new Event('input',{bubbles:true}));const nm=document.getElementById('sbbNm');nm.value='RAMESH';nm.dispatchEvent(new Event('input',{bubbles:true}));
          document.querySelector('.sbb-pop [data-close]').click();await W(100);o.cust=[S.cust.phone,S.cust.name,document.querySelector('#bts [aria-pressed="true"]').textContent.trim()];
          // कई ग्राहक
          const it=S.items.find(i=>!i.virtual&&i.active!==false&&+i.sale>0&&isPc(i.unit));
          o.empty=SBB.go(1);quickAdd(it,1);await W(50);o.n1=S.bt.length;o.cl=S.cart.length;o.toast=document.getElementById('toast').textContent;o.g1=SBB.go(1);await W(50);o.n2=S.bt.length;o.ai2=S.ai;o.cust2=S.cust.name;
          o.cnt=document.querySelectorAll('#bts .sbb-ch').length+'/'+S.bt.length;o.fx=[(document.getElementById('sbbFlash')||{}).className,!!document.querySelector('#sbbFlash .sbf-svg'),!!document.getElementById('sbbEmpty')];await W(500);o.hint=(document.getElementById('sbbHint')||{}).className;o.hint2=SBB.hint();o.flash=(document.getElementById('sbbFlash')||{}).textContent;
          o.g0=SBB.go(-1);await W(50);o.ai0=S.ai;o.back=S.cust.name;
          // स्वाइप (असली touch)
          const g=document.getElementById('grid');const T=(x)=>new Touch({identifier:1,target:g,clientX:x,clientY:300});
          g.dispatchEvent(new TouchEvent('touchstart',{bubbles:true,touches:[T(300)],changedTouches:[T(300)]}));
          g.dispatchEvent(new TouchEvent('touchend',{bubbles:true,touches:[],changedTouches:[T(150)]}));await W(80);o.swipe=S.ai;
          // बिल बनाते समय ग्राहक
          switchTab(0);await W(50);if(typeof openCheckout==='function')openCheckout();else document.querySelector('[data-checkout],#ckBtn,.ckbtn')?.click();await W(300);
          o.ck=!!document.querySelector('#sheet .sbb-ck');if(window.SB&&SB.settleSheet){const fb={no:'L06-9',date:today(),mode:'walk',total:50,lines:[],pay:{}};SB.settleSheet(fb);await W(200);const p2=document.getElementById('sbbPh2');o.st=!!p2;if(p2){p2.value='9123456780';p2.dispatchEvent(new Event('input',{bubbles:true}));o.stph=fb.custPhone}}closeSheet();
          // रैक जाँच (एक खाली बिल पर ही दिखे)
          S.bt=[blankTab()];loadTab(0);refreshAfterCart();await W(50);
          // 🔍 जाँच (12-12): एक बटन → छोटा पॉपअप → 📍 रैक जाँच / 💲 भाव जाँच
          const jb=document.querySelector('#btabs [data-sbbjp]');o.jp=[...jb.querySelectorAll('small')].map(x=>x.textContent.trim());jb.click();await W(120);
          o.jpop=document.querySelectorAll('#sheet .sbb-jpop [data-sbbjo]').length;document.querySelector('#sheet [data-sbbjo="rk"]').click();await W(300);o.rack=!!document.getElementById('srxSheet')&&!document.querySelector('#sheet .sbb-jpop');SRX.close();await W(100);
          document.querySelector('#btabs [data-sbbjp]').click();await W(120);document.querySelector('#sheet [data-sbbjo="pc"]').click();await W(250);o.pc=!!document.querySelector('#sheet .sheet.spc');closeSheet();
          document.querySelector('#btabs [data-sbbjp]').click();await W(120);document.querySelector('#sheet .qscrim').click();await W(60);o.jclose=!document.querySelector('#sheet .sbb-jpop');
          // 🥬 सब्ज़ी-फल: खोज साफ़ + सब्ज़ी बोर्ड
          const q0=document.getElementById('q');q0.value='xyz';q0.dispatchEvent(new Event('input',{bubbles:true}));await W(60);S.cat='all';
          document.querySelector('#btabs [data-sbbsx]').click();await W(150);o.sx=[S.cat,S.q||'',document.getElementById('q').value,document.querySelector('#btabs [data-sbbsx]').getAttribute('aria-pressed'),!!document.getElementById('sxbarw')];S.cat='all';renderBill();await W(60);
          // रिपोर्ट
          const a=S.items.find(i=>!i.virtual&&+i.sale>0);a.mrp=100;a.cost=80;
          S.priceLog=[{itemId:a.id,name:a.name,field:'sale',old:95,new:68,ts:Date.now()-3600e3,byName:'दिनेश जी'},{itemId:a.id,name:a.name,field:'sale',old:60,new:90,ts:Date.now()-7200e3,byName:'मनजीत भाई'}];
          S.tab='report';showTab();S.repSel='';renderReport();await W(200);
          const rc=document.querySelector('#p-report .sbb-rc');o.rc=rc&&[rc.classList.contains('bad'),rc.querySelectorAll('.sbb-rr').length,rc.innerText.includes('32% छूट'),rc.innerText.includes('घाटा')];
          S.repSel='rates';renderReport();await W(150);o.rl=document.querySelectorAll('#p-report .rp-body .sbb-rr').length;
          S.repSel='';renderReport();return o}""")
        print(r)
        assert len(r["btns"])==3 and r["btns"][0].startswith("＋") and r["btns"][1].startswith("🔍") and r["btns"][2].startswith("🥬") and r["nocust"], r
        assert r["cust"][0]=="9876543210" and r["cust"][1]=="RAMESH" and "RAMESH" in r["cust"][2], r
        assert r["empty"] is False and r["n1"]==1 and r["g1"] is True and r["n2"]==2 and r["ai2"]==1 and r["cust2"]=="", r
        assert r["fx"][0].startswith("on new") and r["fx"][1] and r["fx"][2], r["fx"]  # 🎨 नया बिल: रसीद-कार्ड + खाली पट्टी
        assert r["hint"]=="on" and r["hint2"] is False, r  # E3: पहली बार एक ही बार
        assert r["cnt"]=="2/2" and "2 / 2" in r["flash"], r
        assert r["g0"] is True and r["ai0"]==0 and r["back"]=="RAMESH" and r["swipe"]==1, r
        assert r["rack"] and r["ck"] and r["st"] and r["stph"]=="9123456780", r
        assert r["jp"]==["भाव जाँच","रैक जाँच"] and r["jpop"]==5 and r["pc"] and r["jclose"], r  # 🔍 एक बटन, दोनों नाम, पॉपअप (14-12: तीसरा 🏭 कंपनी / माँग, चौथा 📊 आज की रिपोर्ट — मालिक)  # 19-12: पाँचवाँ 📸 फोटो-घर (मालिक)
        assert r["sx"]==["sabzi","","","true",True], r["sx"]  # 🥬 बोर्ड खुले, खोज साफ़
        assert r["rc"]==[True,2,True,True] and r["rl"]==2, r
        g=await pg.evaluate("""async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));S.tab='bill';showTab();S.bt=[blankTab()];loadTab(0);refreshAfterCart();
          const it=S.items.find(i=>!i.virtual&&i.active!==false&&+i.sale>0&&isPc(i.unit));quickAdd(it,1);await W(30);SBB.go(1);await W(60);const o={e1:!!document.getElementById('sbbEmpty')};
          const q=document.getElementById('q');q.value='bik';q.dispatchEvent(new Event('input',{bubbles:true}));await W(80);o.e2=!!document.getElementById('sbbEmpty');q.value='';q.dispatchEvent(new Event('input',{bubbles:true}));
          quickAdd(it,1);await W(60);o.e3=!!document.getElementById('sbbEmpty');SBB.go(-1);await W(40);o.back=(document.getElementById('sbbFlash')||{}).className;
          SBB.doneFx({total:120,tok:7});await W(100);o.done=(document.getElementById('sbbDone')||{}).textContent;S.bt=[blankTab()];loadTab(0);refreshAfterCart();return o}""")
        print(g);assert g["e1"] and not g["e2"] and not g["e3"] and g["back"].startswith("on back") and "बिल" in g["done"] and "#7" in g["done"], g
        # 13-12 (विक्रम जी): चुनी श्रेणी दोबारा दबाएँ = "सब"; 🥬 दोबारा = "सब"; 2 मिनट बेकार = अपने-आप "सब"; 🥡 दोबारा = शीट बंद
        t=await pg.evaluate("""async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));S.tab='bill';showTab();S.cat='all';S.sub='all';S.flt='';renderBill();await W(80);const o={};
          const ch=[...document.querySelectorAll('#cats [data-cat]')].map(x=>x.dataset.cat).find(k=>k!=='all'&&k!=='mela');o.k=ch;
          document.querySelector('#cats [data-cat="'+ch+'"]').click();await W(80);o.c1=S.cat;document.querySelector('#cats [data-cat="'+ch+'"]').click();await W(80);o.c2=S.cat;
          document.querySelector('#cats [data-cat="all"]').click();await W(60);o.c3=S.cat;
          document.querySelector('#btabs [data-sbbsx]').click();await W(120);o.s1=S.cat;document.querySelector('#btabs [data-sbbsx]').click();await W(120);o.s2=S.cat;
          S.cat=ch;renderBill();SBB._t=Date.now()-60e3;o.i1=SBB.idleTick();o.i1c=S.cat;
          SBB._t=Date.now()-130e3;const q=document.getElementById('q');q.value='bik';q.dispatchEvent(new Event('input',{bubbles:true}));await W(80);SBB._t=Date.now()-130e3;o.i2=SBB.idleTick();
          q.value='';q.dispatchEvent(new Event('input',{bubbles:true}));await W(80);if(document.activeElement)document.activeElement.blur();S.cat=ch;renderBill();SBB._t=Date.now()-130e3;o.i3=SBB.idleTick();o.i3c=S.cat;
          return o}""")
        print("toggle",t)
        assert t["c1"]==t["k"] and t["c2"]=="all" and t["c3"]=="all", t
        assert t["s1"]=="sabzi" and t["s2"]=="all", t
        assert t["i1"] is False and t["i1c"]==t["k"] and t["i2"] is False and t["i3"] is True and t["i3c"]=="all", t
        if await pg.evaluate("!!document.getElementById('dpBtn')&&!document.getElementById('dpBtn').hidden"):
            await pg.click("#dpBtn");await pg.wait_for_timeout(250)
            assert await pg.evaluate("!!document.querySelector('#sheet .dp-sh')"),"🥡 शीट खुली"
            bx=await pg.evaluate("(()=>{const r=document.getElementById('dpBtn').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})()")
            await pg.mouse.click(bx[0],bx[1]);await pg.wait_for_timeout(250)
            assert await pg.evaluate("!document.querySelector('#sheet .dp-sh')"),"🥡 दोबारा दबाने पर शीट बंद"
            print("🥡 दोबारा = बंद ✓")
        await pg.screenshot(path=os.path.join(SHOTS,"bbar-rep.png"))
        # 🅰 भाग A: 1,2,4,6 बिल पर पट्टी एक ही लाइन (≤70px), 💲/📍 सिर्फ़ एक खाली बिल पर
        for vw in (360,400):
          await pg.set_viewport_size({"width":vw,"height":800})
          a=await pg.evaluate("""async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));S.tab='bill';showTab();S.bt=[blankTab()];loadTab(0);refreshAfterCart();await W(60);
            const it=S.items.find(i=>!i.virtual&&i.active!==false&&+i.sale>0&&isPc(i.unit));const vis=s=>{const e=document.querySelector(s);if(!e)return false;const r=e.getBoundingClientRect();return r.width>8&&getComputedStyle(e).opacity>0.5};
            const m=()=>{const b=document.getElementById('btabs').getBoundingClientRect(),ch=[...document.querySelectorAll('#bts .sbb-ch,#bcust .sbb-new,#xyBtn')].map(x=>{const r=x.getBoundingClientRect();return Math.round(r.top+r.height/2)});
              return {h:Math.round(b.height),row:Math.max(...ch)-Math.min(...ch),spc:vis('[data-sbbjp]'),rk:vis('[data-sbbjp]'),sx:vis('[data-sbbsx]'),dp:vis('#xyBtn'),wide:document.documentElement.scrollWidth<=innerWidth+1,
                small:[...document.querySelectorAll('#bcust .sbb-t,#xyBtn')].filter(x=>x.getBoundingClientRect().width>8&&getComputedStyle(x).opacity>0.5).map(x=>{const r=x.getBoundingClientRect();return Math.min(Math.round(r.width),Math.round(r.height))}).filter(v=>v<38)}};
            const o={one:m()};quickAdd(it,1);await W(40);o.cart=m();
            for(let k=2;k<=6;k++){document.querySelector('#btabs [data-btnew]').click();await W(40);quickAdd(it,1);await W(30);if(k===2||k===4||k===6)o['n'+k]=m()}
            document.querySelector('#btabs [data-btnew]').click();await W(40);o.max=S.bt.length;o.t=document.getElementById('toast').textContent;
            o.chip=document.querySelector('#bts [aria-pressed="true"]').innerText;
            S.bt=[blankTab()];loadTab(0);refreshAfterCart();await W(60);o.back=m();return o}""")
          print(vw,a)
          for k in ("one","cart","n2","n4","n6","back"):
            assert a[k]["h"]<=70 and a[k]["row"]<=2 and a[k]["dp"] and a[k]["wide"] and a[k]["sx"] and not a[k]["small"], (vw,k,a[k])  # 🥬 हमेशा, हर बटन ≥38px
          assert a["one"]["spc"] and a["one"]["rk"] and a["back"]["spc"] and a["back"]["rk"], a
          assert not a["cart"]["spc"] and not a["n4"]["spc"] and not a["n6"]["rk"], a
          assert a["max"]==6 and "6 बिल" in a["t"] and "₹" in a["chip"] and "सामान" in a["chip"], a
          await pg.evaluate("(()=>{const it=S.items.find(i=>!i.virtual&&+i.sale>0&&isPc(i.unit));for(let k=0;k<3;k++){quickAdd(it,1);newTab()}quickAdd(it,2)})()");await pg.wait_for_timeout(200)
          await pg.screenshot(path=os.path.join(SHOTS,f"bbar-A-{vw}.png"),clip={"x":0,"y":0,"width":vw,"height":260})
          await pg.evaluate("S.bt=[blankTab()];loadTab(0);refreshAfterCart()")
        await pg.evaluate("S.tab='bill';showTab()");await pg.wait_for_timeout(300);await pg.screenshot(path=os.path.join(SHOTS,"bbar-bill.png"))
        assert not [e for e in errs if "404" not in e], errs
        print("✅ बिलिंग पट्टी + कई ग्राहक + भाव-बदलाव टेस्ट पास")
        await b.close()
asyncio.run(main())
