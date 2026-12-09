"""🎟️ बिल के साथ टोकन पक्का छपे (05-12-2026, विक्रम जी): टोकन का Bluetooth जुड़ना फेल हो तो दोबारा कोशिश; टोकन फेल से बिल दोबारा न छपे।\nउपयोग: python3 tests/tokprn.py <www> <shots>"""
import asyncio, json, os, sys, threading, http.server, functools, re
from playwright.async_api import async_playwright
H=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(H,".."); WWW=os.path.abspath(sys.argv[1]); SHOTS=os.path.abspath(sys.argv[2]); os.makedirs(SHOTS,exist_ok=True); PORT=8798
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
        r=await pg.evaluate("""async()=>{const out={};
          /* (a) TSPL: सफ़ेद बाइट + पट्टियाँ, तस्वीर वैसी ही */
          const c=document.createElement('canvas');c.width=400;c.height=200;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,400,200);x.fillStyle='#000';x.fillRect(10,10,120,30);x.fillRect(300,150,90,40);
          const s=atob(SE.tspl(c,{wmm:50,hmm:25,copies:2}));const wb=50;
          out.guard=s.charCodeAt(0)===255&&s.charCodeAt(wb*16)===13;
          const re=/BITMAP 0,(\\d+),(\\d+),(\\d+),0,/g;let m,bands=[],img=[];while((m=re.exec(s))){const y=+m[1],w=+m[2],h=+m[3];bands.push([y,w,h]);img.push(s.substr(m.index+m[0].length,w*h))}
          out.n=bands.length;out.sumH=bands.reduce((a,b)=>a+b[2],0);out.ys=bands.slice(0,3).map(b=>b[0]);
          const all=img.join('');const px=(X,Y)=>((all.charCodeAt(Y*wb+(X>>3))>>(7-(X&7)))&1)===0;
          out.pix=[px(20,20),px(200,100),px(350,170),px(5,5)];out.print=s.includes('PRINT 2,1');out.cls=s.indexOf('CLS')<s.indexOf('BITMAP');
          /* (b) कतार: दो rawPrint साथ */
          const log=[];SE._rawPrint=async(a,d,r)=>{log.push('s'+r);await new Promise(z=>setTimeout(z,r==='label'?120:10));log.push('e'+r)};
          await Promise.all([SE.rawPrint('A','x','label'),SE.rawPrint('A','y','bill')]);out.q=log.join(',');
          /* टूटी छपाई के बाद अगली चले */
          let k=0;SE._rawPrint=async()=>{if(!k++)throw {msg:'Broken pipe'}};let e1='';try{await SE.rawPrint('A','x','label')}catch(e){e1=e.msg}await SE.rawPrint('A','y','label');out.after=[e1,k];
          /* (c) दोहरी दबाई */
          const it={id:'g-t1',name:'TEST ITEM',short:'TEST ITEM',barcode:'8901262070843',unit:'pc',mrp:10,sale:10,cat:'kirana'};S.items.push(it);
          SF.labelPrinter={addr:'AA',type:'tspl'};SE.canDirect=()=>true;localStorage.setItem('se_lout','label');
          let calls=0;SE._rawPrint=async()=>{calls++;await new Promise(z=>setTimeout(z,300))};
          const toasts=[];const ot=window.toast;window.toast=t=>toasts.push(t);
          const p1=SL.print([{id:'g-t1',n:1}]),p2=SL.print([{id:'g-t1',n:1}]);const r1=await p1,r2=await p2;window.toast=ot;
          out.dbl=[r1,r2,calls,toasts.some(t=>t.includes('छप रहे'))];return out}""")
        print(r)
        assert r["guard"] and r["n"]==13 and r["sumH"]==200 and r["ys"]==[0,16,32] and r["pix"]==[True,False,True,False] and r["print"] and r["cls"], r
        assert r["q"]=="slabel,elabel,sbill,ebill", r["q"]
        assert r["after"]==["Broken pipe",2], r
        assert r["dbl"][0]==1 and r["dbl"][1]==0 and r["dbl"][2]==1 and r["dbl"][3], r
        print("✅ लेबल-पहरा टेस्ट पास")
        await b.close()
asyncio.run(main())
