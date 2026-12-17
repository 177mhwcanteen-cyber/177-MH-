"""📱 फोन की सेहत (06-12-2026): SHL — नकली APK प्लगइन; कैश साफ़ में बिल-कतार/खुले बिल/क्रम कभी न मिटें।\nउपयोग: python3 tests/health.py <www> <shots>"""
import asyncio, json, os, sys, threading, http.server, functools, re
from playwright.async_api import async_playwright
H=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(H,".."); WWW=os.path.abspath(sys.argv[1]); SHOTS=os.path.abspath(sys.argv[2]); os.makedirs(SHOTS,exist_ok=True); PORT=8833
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
WHO="""async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));const o={};let ram=200e6;
  window.Capacitor={Plugins:{BtPrinter:{deviceHealth:async()=>({ramFree:ram,ramTotal:2e9,diskFree:800e6,diskTotal:16e9,cache:320e6,battery:40,files:true}),
    clearCache:async()=>({before:320e6,after:5e6,freed:315e6}),openCleaner:async()=>({how:'files-clean'}),restartApp:async()=>({}),powerMenu:async()=>({ok:false,need:'a11y'})}}};SE.isNative=true;
  if(typeof closeSheet==='function')closeSheet();document.getElementById('who').click();await W(700);
  const box=document.querySelector('#sheet #shlWho');o.box=!!box;o.rings=box?box.querySelectorAll('.shl-g svg').length:0;o.btn=box?box.querySelectorAll('.shl-mini button').length:0;
  const all=[...document.querySelectorAll('#sheet button,#sheet .big')].map(x=>x.textContent);o.prn=all.some(t=>t.includes('प्रिंटर'));
  o.t1=box.innerText;ram=900e6;await W(4600);o.t2=document.querySelector('#shlWhoBody').innerText;o.live=o.t1!==o.t2;
  SHL.lastClean=null;document.querySelector('#shlWho [data-shl="clean"]').click();await W(50);for(let i=0;i<30&&!document.querySelector('#shlWho .shl-done');i++)await W(100);o.done=(document.querySelector('#shlWho .shl-done')||{}).textContent||'';for(let i=0;i<30&&document.querySelector('#shlWho button:disabled');i++)await W(100);
  document.querySelector('#shlWho [data-shl="power"]').click();await W(300);const hh=document.querySelector('#shlWho #shlHelp');o.help=hh?(hh.hidden?'HID:':'')+hh.textContent:'NONE';o.nh=document.querySelectorAll('#shlHelp').length;
  const r=document.querySelector('#shlWho').getBoundingClientRect();o.w=r.width;o.over=document.querySelector('#sheet .sheet').scrollWidth>document.querySelector('#sheet .sheet').clientWidth+1;
  document.querySelector('#shlWho [data-shl="open"]').click();await W(500);o.full=!!document.querySelector('#sheet .shl');return o}"""
async def main():
    users={"sabziexpress3600@gmail.com":{"uid":"own","pw":"secret123"}}
    async with async_playwright() as p:
        b=await p.chromium.launch()
        pg=await page(b,{},users);await owner(pg)
        await pg.evaluate("S.tab='set';showTab()");await pg.wait_for_timeout(300);await pg.click("[data-migrate]");await pg.wait_for_timeout(2500)
        r=await pg.evaluate("""async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));const o={};const calls=[];
          // बचने वाली चीज़ें
          localStorage.setItem('se_outbox',JSON.stringify([{bill:{no:'L06-P1-1',date:today(),ts:Date.now(),mode:'walk',lines:[],total:0,pay:{cash:0,upi:0,udhar:0}},done:{}}]));localStorage.setItem('se_tabs',JSON.stringify([{cart:[{id:'x'}]}]));
          localStorage.setItem('se_cnt_'+today(),'7');localStorage.setItem('se_spare_no','[]');localStorage.setItem('se_wx',JSON.stringify({d:today(),max:30}));
          await caches.open('test-sw').then(c=>c.put('/x',new Response('x')));SRR.C={'2026-01-01':{b:[],ts:1}};
          // नकली APK
          window.Capacitor={Plugins:{BtPrinter:{deviceHealth:async()=>(calls.push('h'),{ramFree:200e6,ramTotal:2e9,ramLow:false,diskFree:800e6,diskTotal:16e9,cache:320e6,powerSave:true,battery:40,files:true,a11y:false,model:'Itel A',sdk:30}),
            clearCache:async()=>(calls.push('c'),{before:320e6,after:5e6,freed:315e6}),openCleaner:async()=>(calls.push('f'),{how:'files-clean'}),restartApp:async()=>(calls.push('r'),{}),powerMenu:async()=>(calls.push('p'),{ok:false,need:'a11y'})}}};
          SE.isNative=true;
          // ☰ में टाइल
          /* 🧹 14-12 सफ़ाई 10: ☰ → 🔧 फ़ोन और ऐप → 📱 फोन की सेहत */
          SMN.home();await W(150);const gx=document.querySelector('#smnHome .hm-grid [data-hmgo="xapp"]');gx.click();await W(200);const pk=document.querySelector('#sheet [data-smnpk="health"]');o.tile=!!pk||!!document.querySelector('#sheet .shl');if(pk)pk.click();await W(400);
          o.sheet=!!document.querySelector('#sheet .shl');o.warn=(document.querySelector('.shl-w')||{}).textContent||'';o.rings=document.querySelectorAll('.shl-g svg').length;
          document.querySelector('[data-shl="clean"]').click();for(let i=0;i<30&&!document.querySelector('.shl-done');i++)await W(100);o.done=(document.querySelector('.shl-done')||{}).textContent||'';
          o.kept=['se_outbox','se_tabs','se_cnt_'+today(),'se_spare_no'].map(k=>localStorage.getItem(k)!=null);o.wx=localStorage.getItem('se_wx');o.sw=(await caches.keys()).filter(k=>!/^se-pvault/.test(k)).length;o.srr=Object.keys(SRR.C).length;
          document.querySelector('[data-shl="files"]').click();await W(200);document.querySelector('[data-shl="power"]').click();await W(200);o.help=(document.getElementById('shlHelp')||{}).innerText||'';
          document.querySelector('[data-shl="lite"]').click();await W(250);o.lite=document.documentElement.classList.contains('se-lite');document.querySelector('[data-shl="lite"]').click();await W(250);o.lite2=document.documentElement.classList.contains('se-lite');
          closeSheet();document.getElementById('who').click();await W(150);o.who=!!document.querySelector('#sheet [data-shl="open"]');closeSheet();
          // हल्का मोड: चार्ट बटन से
          SHL.setLite(true);S.tab='report';showTab();S.repSel='sum';renderReport();await W(200);SRP._ch.tt={h:120,opt:()=>({})};document.querySelector('#p-report').insertAdjacentHTML('beforeend','<div data-srpch="tt" style="height:120px"></div>');await SRP.mount();await W(100);o.liteCh=!!document.querySelector('[data-shlch]');SHL.setLite(false);S.repSel='';renderReport();
          // बिना APK: restart = reload का रास्ता, power = मदद
          o.calls=calls.join('');return o}""")
        print(r)
        assert r["tile"] and r["sheet"] and r["rings"]==3 and "बैटरी-बचत" in r["warn"] and "कैश" in r["warn"], r
        assert "300 MB" in r["done"] and "→ 5 MB" in r["done"], r
        assert r["kept"]==[True,True,True,True] and r["wx"] is None and r["sw"]==0 and r["srr"]==0, r
        # 🪶 12-12: कमज़ोर फोन पर हल्का मोड अपने-आप (सिर्फ़ पहली बार; "0" चुना हो तो कभी नहीं)
        w=await pg.evaluate("""()=>{const o={},k=localStorage.getItem('se_lite'),wk=SHL.weak;SHL.weak=()=>true;
          localStorage.removeItem('se_lite');o.a=SHL.autoLite();o.on=document.documentElement.classList.contains('se-lite');
          o.b=SHL.autoLite();SHL.setLite(false);o.c=SHL.autoLite();o.off=!document.documentElement.classList.contains('se-lite');
          SHL.weak=()=>false;localStorage.removeItem('se_lite');o.d=SHL.autoLite();SHL.weak=wk;
          const css=[...document.styleSheets].map(s=>{try{return [...s.cssRules].map(r=>r.cssText).join('')}catch(e){return ''}}).join('');o.css=css.includes('se-lite')&&css.includes('phbg');
          if(k==null)localStorage.removeItem('se_lite');else localStorage.setItem('se_lite',k);SHL.setLite(SHL.lite());return o}""")
        print("auto-lite",w)
        assert w["a"] and w["on"] and not w["b"] and not w["c"] and w["off"] and not w["d"] and w["css"], w
        assert "सुलभता" in r["help"] and r["lite"] and not r["lite2"] and r["who"] and r["liteCh"], r
        assert r["calls"].startswith("h") and "c" in r["calls"] and "f" in r["calls"] and "p" in r["calls"], r
        w=await pg.evaluate(WHO);print("मालिक 👤",{k:v for k,v in w.items() if k not in("t1","t2")})
        assert w["box"] and w["rings"]==3 and w["btn"]==6 and w["prn"] and w["live"] and "300 MB" in w["done"] and "सुलभता" in w["help"] and not w["over"] and w["full"], w
        for th in ("light","dark"):
            await pg.evaluate(f"document.documentElement.dataset.theme='{th}';closeSheet();document.getElementById('who').click()");await pg.wait_for_timeout(700)
            await pg.screenshot(path=os.path.join(SHOTS,f"health-who-{th}.png"))
        await pg.evaluate("document.documentElement.dataset.theme='light';closeSheet();S.tab='set';showTab()");await pg.wait_for_timeout(300)
        await pg.fill("#stName","दिनेश जी");await pg.fill("#stPhone","8209593527");await pg.fill("#stPin","482916");await pg.click("[data-staffadd]");await pg.wait_for_timeout(800)
        mock=await pg.evaluate("window.__MOCK__");users=await pg.evaluate("window.__USERS__")
        pg2=await page(b,mock,users);await staff(pg2)
        w=await pg2.evaluate(WHO);print("साथी 👤",{k:v for k,v in w.items() if k not in("t1","t2")})
        assert w["box"] and w["rings"]==3 and w["btn"]==6 and w["prn"] and w["live"] and "300 MB" in w["done"] and not w["over"] and w["full"], w
        await pg2.evaluate("closeSheet();document.getElementById('who').click()");await pg2.wait_for_timeout(700)
        await pg2.screenshot(path=os.path.join(SHOTS,"health-who-saathi.png"));await pg2.context.close()
        for th in ("light","dark"):
            await pg.evaluate(f"document.documentElement.dataset.theme='{th}';SHL.open()");await pg.wait_for_timeout(600)
            await pg.screenshot(path=os.path.join(SHOTS,f"health-{th}.png"))
        await pg.evaluate("document.documentElement.dataset.theme='light';closeSheet()")
        assert not [e for e in errs if "404" not in e], errs
        print("✅ फोन की सेहत टेस्ट पास")
        await b.close()
asyncio.run(main())
