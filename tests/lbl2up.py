"""🧻 2UP लेबल रोल (11-12-2026): SE.tsplMany — बाएँ-दाएँ जोड़ी, एक जैसी पंक्ति PRINT k, विषम = दायाँ खाली, 102 mm SIZE, नाप पूरी पंक्ति से, बिल (gap:0) पर असर नहीं, 1 लाइन पहले जैसा. docs/लेबल-2UP-रोल-प्रॉम्प्ट-11-12.txt"""
import asyncio, json, os, sys, threading, http.server, functools, re
from playwright.async_api import async_playwright
H=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(H,".."); WWW=os.path.abspath(sys.argv[1]); SHOTS=os.path.abspath(sys.argv[2]); os.makedirs(SHOTS,exist_ok=True); PORT=8861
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
        r=await pg.evaluate("""()=>{const out={};const mk=(c)=>{const v=document.createElement('canvas');v.width=400;v.height=200;const x=v.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,400,200);x.fillStyle='#000';x.fillRect(c,20,40,40);return v};
          const A=mk(20),B=mk(300);const dec=b=>atob(b);
          localStorage.setItem('se_lcols','1');let s=dec(SE.tsplMany([{cv:A,n:3},{cv:B,n:2}],{wmm:50,hmm:25}));
          out.one=[(s.match(/SIZE 50 mm,25 mm/g)||[]).length,s.includes('PRINT 3,1'),s.includes('PRINT 2,1')];
          localStorage.setItem('se_lcols','2');localStorage.setItem('se_lcg','2');
          s=dec(SE.tsplMany([{cv:A,n:3},{cv:B,n:2}],{wmm:50,hmm:25}));out.two=SE._last2up;out.size=(s.match(/SIZE 102 mm,25 mm/g)||[]).length;
          out.pr=(s.match(/PRINT (\\d+),1/g)||[]);
          /* पहली पंक्ति A|A — दाएँ लेबल में भी A का काला खाना (x=gx+20) */
          const re=/BITMAP 0,(\\d+),(\\d+),(\\d+),0,/g;let m,img=[],wb=0;while((m=re.exec(s))){wb=+m[2];img.push(s.substr(m.index+m[0].length,+m[2]*+m[3]));if(+m[1]+ +m[3]>=200)break}
          const all=img.join('');const px=(X,Y)=>((all.charCodeAt(Y*wb+(X>>3))>>(7-(X&7)))&1)===0;out.wb=wb;out.px=[px(30,40),px(416+30,40),px(416+320,40)];
          out.single=SE._last2up&&dec(SE.tspl(A,{wmm:50,hmm:25,copies:4})).includes('PRINT 2,1');
          out.bill=dec(SE.tspl(A,{gap:0})).includes('SIZE 50 mm');
          out.cal=dec(SE.tsplCalib(50,25)).includes('SIZE 102 mm,25 mm');
          out.big=SE.lcols(100);localStorage.setItem('se_lcols','1');out.cal1=dec(SE.tsplCalib(50,25)).includes('SIZE 50 mm,25 mm');return out}""")
        print(r)
        assert r["one"]==[2,True,True], r
        assert r["two"]["labels"]==5 and r["two"]["rows"]==3 and r["two"]["prints"]==[1,1,1] and r["size"]==3, r   # A|A, A|B, B|— 
        assert r["wb"]==int((102*8+7)/8) and r["px"]==[True,True,False], r
        assert r["single"] and r["bill"] and r["cal"] and r["big"]==1 and r["cal1"], r
        # 4 एक जैसे = 2 पंक्ति एक PRINT
        k=await pg.evaluate("()=>{localStorage.setItem('se_lcols','2');const v=document.createElement('canvas');v.width=400;v.height=200;atob(SE.tsplMany([{cv:v,n:4}],{wmm:50,hmm:25}));return SE._last2up}")
        assert k["rows"]==1 and k["prints"]==[2], k
        # सेटिंग में 🧻 बटन
        await pg.evaluate("localStorage.setItem('se_lcols','1');S.tab='label';showTab()");await pg.wait_for_timeout(400)
        await pg.evaluate("(document.querySelector('#p-label details')||{}).open=true;const n=SE.isNative;SE.isNative=true;document.body.insertAdjacentHTML('beforeend','<div id=lt>'+SF.labelSettingsHTML(1)+'</div>');SE.isNative=n")
        await pg.click('#lt [data-lcols="2"]');await pg.wait_for_timeout(200)
        assert await pg.evaluate("localStorage.getItem('se_lcols')")=="2" and await pg.evaluate("S.settings.lblCfg.se_lcols")=="2"
        await pg.evaluate("const n=SE.isNative;SE.isNative=true;document.getElementById('lt').outerHTML='<div id=lt>'+SF.labelSettingsHTML(1)+'</div>';SE.isNative=n")
        assert await pg.locator("#lt #lCg").count()==1
        await b.close()
    assert not errs, errs
    print("✅ 2UP पास")
asyncio.run(main())
