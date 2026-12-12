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
        r=await pg.evaluate("""async()=>{SFP.TOK_WAIT=[60,60,60];const {b,o}=SRc.slimSample(true);const o2={...SRc.slimOpts(b,o),kot:true};
          const keep={rp:SE.rawPrint,cd:SE.canDirect};SE.canDirect=()=>true;localStorage.setItem('se_prn','AA:BB');localStorage.setItem('se_prn_t','escpos');
          const out={};
          /* 0) 09-12 ⚡ सादा टोकन (डिफ़ॉल्ट): बिल + टोकन एक ही काम, प्रिंटर के अक्षर, कोई काली भराई नहीं */
          {let calls=[];SE.rawPrint=async(a,d)=>{calls.push(atob(d))};b.no='TK0-'+Date.now();
           try{out.how0=await SE.printReceipt(b,o2)}catch(e){out.err0=String(e.message||e.msg)}
           const s=calls[0]||'',qr=s.indexOf('\x1dv0');out.t0={n:calls.length,kot:s.includes('KITCHEN TOKEN'),num:s.includes('# '+String(b.tok).padStart(2,'0')),inv:s.includes('\x1dB\x01'),
             can:s.charCodeAt(0)===0x18,len:s.length,rasters:(s.match(/\x1dv0/g)||[]).length,hi:SFP.lastTokHi||'',qrB:(()=>{const k=s.indexOf('KITCHEN TOKEN');let i=-1,n=0;while((i=s.indexOf('\x1dv0',i+1))>=0&&i<k){n+=8+(s.charCodeAt(i+4)+256*s.charCodeAt(i+5))*(s.charCodeAt(i+6)+256*s.charCodeAt(i+7))}return n})(),enRows:(s.slice(s.indexOf('KITCHEN TOKEN')).match(/\| \d+(\.\d+)? x /g)||[]).length,prev:(()=>{try{return SRc.kotTxtCanvas(b,o2,384).toDataURL()}catch(e){return ''}})(),afterTok:s.lastIndexOf('\x1dv0')>s.indexOf('KITCHEN TOKEN'),tok:SFP.lastTok,theme:SRc.tokTheme()}}
          SRc.saveSlim({tok2:'hi',tokRaster:1});
          /* 1) टोकन का पहला जुड़ना फेल (Bluetooth अभी छूटा नहीं) → दोबारा कोशिश, टोकन छपे, बिल एक बार */
          let calls=[],n=0;SE.rawPrint=async(a,d)=>{n++;if(n===2)throw new Error('busy');calls.push(atob(d).length)};b.no='TK1-'+Date.now();
          try{out.how1=await SE.printReceipt(b,o2)}catch(e){out.err1=String(e.message||e.msg)}out.c1=calls.length;out.tok1=SFP.lastTok;
          /* 2) टोकन तीनों बार फेल → बिल की छपाई फिर भी ठीक (गलती ऊपर नहीं), टोकन ok=0 */
          calls=[];n=0;SE.rawPrint=async(a,d)=>{n++;if(n>1)throw new Error('busy');calls.push(atob(d).length)};b.no='TK2-'+Date.now();
          try{out.how2=await SE.printReceipt(b,o2)}catch(e){out.err2=String(e.message||e.msg)}out.c2=calls.length;out.n2=n;out.tok2=SFP.lastTok;
          SRc.saveSlim({tok2:'txt',tokRaster:0});SE.rawPrint=keep.rp;SE.canDirect=keep.cd;localStorage.removeItem('se_prn');localStorage.removeItem('se_prn_t');return out}""")
        print({k:v for k,v in r.items() if k!="t0"})
        t0=r["t0"];import base64;pv=t0.pop("prev","");open(os.path.join(SHOTS,"tok-hindi.png"),"wb").write(base64.b64decode(pv.split(",")[1])) if pv else None;print("सादा टोकन:",t0)
        assert t0["n"]==1 and t0["kot"] and t0["num"] and not t0["inv"] and t0["can"] and t0["hi"] and t0["enRows"]==0 and t0["len"]-t0["qrB"]<5000 and t0["afterTok"] and t0["tok"]["txt"]==1 and t0["theme"]=="txt" and not r.get("err0"), t0
        assert r.get("c1")==2 and r["tok1"]["ok"]==1 and not r.get("err1"), r
        assert r.get("c2")==1 and r["n2"]==4 and r["tok2"]["ok"]==0 and not r.get("err2"), r
        # 🛡️ 06-12: बिल/टोकन के आगे-पीछे खाली बाइट (Bluetooth बंद होते आख़िरी बाइट न कटें); मालिक के फोन पर गल्ला-बज़र नहीं
        z=await pg.evaluate("""()=>{const raw=btoa('\x1b@HELLO'),p=atob(SE.padJob(raw));const L=SE.PAD.lead,T=SE.PAD.tail;
          const own=S.isOwner;S.isOwner=true;const go=SRG.gOpts().gOn;S.isOwner=false;const gs=SRG.gOpts().gOn;S.isOwner=own;
          return {len:p.length,mid:p.slice(L,L+7)==='\x1b@HELLO',lead:[...p.slice(0,L)].every(c=>c==='\x00'),tail:[...p.slice(L+7)].every(c=>c==='\x00'),T,L,rp:(SE._rawPrint||SE.rawPrint._orig||SE.rawPrint).toString().includes('padJob'),go,gs}}""")
        print(z)
        assert z["len"]==z["L"]+7+z["T"] and z["mid"] and z["lead"] and z["tail"] and z["rp"] and z["go"] is False, z
        # ⚡ 12-12: भेजने की रफ़्तार चुनना (🐢/⚖️/⚡) + पिछली पर्ची का समय (नया APK: जुड़ना/भेजना)
        y=await pg.evaluate("""()=>{const o={};o.def=SFP.pace();localStorage.setItem('se_prnPace','mid');o.mid=SE.prnPace().join(',');o.p2=SFP.pace();
          localStorage.setItem('se_prnPace','junk');o.junk=SE.prnPace().join(',');o.p3=SFP.pace();localStorage.removeItem('se_prnPace');
          localStorage.removeItem('se_prnLast');o.none=SFP.lastTxt();localStorage.setItem('se_prnLast',JSON.stringify({ms:3240,kb:6,conn:1100,send:2140}));o.last=SFP.lastTxt();
          localStorage.setItem('se_prnLast',JSON.stringify({ms:2500,kb:4}));o.old=SFP.lastTxt();localStorage.removeItem('se_prnLast');
          o.code=(SE._rawPrint||'').toString().includes('se_prnLast');return o}""")
        print(y)
        assert y["def"]=="safe" and y["mid"]=="192,20" and y["p2"]=="mid" and y["junk"]=="128,25" and y["p3"]=="safe" and "अभी कोई" in y["none"], y
        assert "3.2 से." in y["last"] and "जुड़ना 1.1 से." in y["last"] and "भेजना 2.1 से." in y["last"] and "जुड़ना" not in y["old"] and y["code"], y
        assert not errs, errs
        print("✅ टोकन-छपाई टेस्ट पास")
        await b.close()
asyncio.run(main())
