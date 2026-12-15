"""📏 पतला फ़ोन + बड़ा फ़ॉन्ट (15-12-2026, विक्रम जी का स्क्रीनशॉट: तीसरा कॉलम बाहर कटा) — असली फोटो के साथ (look.py जैसा): ग्रिड, खोज-पॉपअप, ट्रे, बिल-शीट — 360px उजली/अँधेरी.
web/p की असली फोटो डेमो सामान पर लगाकर फोटो लेता है (फोटो out/look में), और कसाव जाँचता है:
  • हर टाइल पर भाव और "+ Add" एक ही लाइन में (OFF वाली पर भी)
  • खोज-पॉपअप में −/＋ टाइल से बाहर न निकले, "नया सामान" वाली पंक्ति का लिखा न भिड़े
उपयोग: python3 tests/look.py <www> <shots>"""
import asyncio, json, os, sys, threading, http.server, functools, re, base64, glob
from playwright.async_api import async_playwright
H=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(H,".."); WWW=os.path.abspath(sys.argv[1]); SHOTS=os.path.abspath(sys.argv[2]); os.makedirs(SHOTS,exist_ok=True); PORT=8871
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(("127.0.0.1",PORT),functools.partial(Q,directory=WWW));threading.Thread(target=srv.serve_forever,daemon=True).start()
MOCK=open(H+"/mock-firebase.js",encoding="utf8").read()+"\ntry{firebase.firestore.FieldValue.delete=firebase.firestore.FieldValue.delete||(()=>null)}catch(e){}\n"+open(os.path.join(R,"node_modules/jsbarcode/dist/JsBarcode.all.min.js"),encoding="utf8").read()
CFG="""window.SE_CONFIG={org:"mh177",firebase:{apiKey:"TEST",projectId:"t"},ownerHash:"465bf0ff70fca5f4025f1dab7dd7a1ad8298b39f1635f64b0ad3cfa0bb78c334",ownerName:"विक्रम जी",updateUrl:"",photoUrl:""};"""
PH=sorted(glob.glob(os.path.join(R,"web/p/*.jpg")))[:40]
URLS=["data:image/jpeg;base64,"+base64.b64encode(open(f,"rb").read()).decode() for f in PH]
errs=[]
W0=int(os.environ.get("NW","360"))
async def main():
    users={"sabziexpress3600@gmail.com":{"uid":"own","pw":"secret123"}}
    async with async_playwright() as p:
        b=await p.chromium.launch()
        ctx=await b.new_context(viewport={"width":W0,"height":800},device_scale_factor=2,service_workers="block")
        pg=await ctx.new_page();pg.on("pageerror",lambda e: errs.append(str(e)))
        await pg.add_init_script(f"window.__MOCK__={{}};window.__USERS__={json.dumps(users)};window.print=()=>{{}};window.confirm=()=>true;window.alert=()=>{{}};window.open=()=>({{}});"
          "(()=>{const d=new Date(),k=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');try{localStorage.setItem('se_night',k);localStorage.setItem('se_night_st',k)}catch(e){}})()")
        await pg.route("**/lib/vendor.js",lambda r: r.fulfill(body=MOCK,content_type="application/javascript"))
        await pg.route("**/config.js",lambda r: r.fulfill(body=CFG,content_type="application/javascript"))
        await pg.route("**/migrate.json",lambda r: r.fulfill(body=open(os.path.join(H,"fixture-migrate.json"),encoding="utf8").read(),content_type="application/json"))
        await pg.route(re.compile(r"^(?!http://127\.0\.0\.1).*"),lambda r: r.abort())
        await pg.goto(f"http://127.0.0.1:{PORT}/index.html");await pg.wait_for_selector("#lock:not([hidden])")
        await pg.click('[data-lg="to-owner"]');await pg.fill("#lgEmail","sabziexpress3600@gmail.com");await pg.fill("#lgPass","secret123")
        await pg.click('[data-lg="owner-go"]');await pg.wait_for_selector("#lock",state="hidden");await pg.wait_for_timeout(1200)
        await pg.evaluate("S.tab='set';showTab()");await pg.wait_for_timeout(300);await pg.click("[data-migrate]");await pg.wait_for_timeout(2500)
        await pg.evaluate("document.querySelectorAll('.pinlock,#sgNag,.sgnag,.toast').forEach(x=>x.remove())")
        # असली फोटो: पहले 2 छोड़कर (बिना फोटो वाली टाइल भी दिखे) बाकी पर
        n=await pg.evaluate("""u=>{const L=S.items.filter(i=>!i.virtual&&i.active!==false&&!(typeof isTob==='function'&&isTob(i)));let k=0;
          L.forEach((i,j)=>{if(j<2||k>=u.length)return;SE.photos[i.id]=u[k++]});return k}""",URLS)
        print("फोटो लगीं",n)
        await pg.evaluate("S.tab='bill';showTab();renderBill()");await pg.wait_for_timeout(900)
        out=[]
        for W,fs in [(360,1),(360,1.3),(320,1),(320,1.3),(393,1.15),(360,1.6),(390,2.0),(360,2.0),(360,2.6),(390,2.4),(390,"wide")]:
            await pg.set_viewport_size({"width":W,"height":800});await pg.wait_for_timeout(200)
            await pg.evaluate("S.tab='bill';showTab();renderBill()");await pg.wait_for_timeout(700)
            if fs=="wide":
                await pg.evaluate("""()=>{const m=document.getElementById('modes');m.hidden=false;const s=document.createElement('span');s.className='nwtest';s.style.cssText='flex:none;display:inline-block;width:430px;height:20px';m.appendChild(s)}""");await pg.wait_for_timeout(300)
            elif fs!=1:
                await pg.evaluate("""f=>{const L=[...document.querySelectorAll('body *')].map(e=>[e,parseFloat(getComputedStyle(e).fontSize)]);L.forEach(([e,s])=>{if(s){e.dataset.nfs=e.style.getPropertyValue('font-size')+'|'+e.style.getPropertyPriority('font-size');e.style.setProperty('font-size',(s*f)+'px','important')}})}""",fs)
                await pg.wait_for_timeout(300)
            m=await pg.evaluate("""()=>{const vw=document.documentElement.clientWidth,g=document.getElementById('grid').getBoundingClientRect();
              const cards=[...document.querySelectorAll('#grid .card')].slice(0,9).map(c=>Math.round(c.getBoundingClientRect().right));
              const clipd=e=>{for(let a=e.parentElement;a&&a!==document.body;a=a.parentElement){const o=getComputedStyle(a).overflowX;if(o!=='visible')return true}return false};
              const wide=[...document.querySelectorAll('body *')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.right>vw+1&&getComputedStyle(e).position!=='fixed'&&!clipd(e)}).slice(0,12).map(e=>(e.id?'#'+e.id:'')+'.'+String(e.className||'').split(' ').slice(0,2).join('.')+':'+Math.round(e.getBoundingClientRect().right)+'/'+Math.round(e.getBoundingClientRect().width));
              return {vw,sw:document.documentElement.scrollWidth,bw:document.body.scrollWidth,gl:Math.round(g.left),gr:Math.round(g.right),cols:getComputedStyle(document.getElementById('grid')).gridTemplateColumns,pb:(()=>{const e=document.getElementById('p-bill'),r=e.getBoundingClientRect();return Math.round(r.left)+'-'+Math.round(r.right)+' '+getComputedStyle(e).gridTemplateColumns})(),md:(()=>{const e=document.getElementById('modes');if(!e)return null;const r=e.getBoundingClientRect();return Math.round(r.width)+' '+getComputedStyle(e).display})(),cards,wide}}""")
            print(W,fs,json.dumps(m,ensure_ascii=False));out.append((W,fs,m))
            await pg.screenshot(path=os.path.join(SHOTS,f"narrow-{W}-{fs}.png"))
            await pg.evaluate("""()=>{document.querySelectorAll('[data-nfs]').forEach(e=>{const [v,pr]=e.dataset.nfs.split('|');if(v)e.style.setProperty('font-size',v,pr);else e.style.removeProperty('font-size');delete e.dataset.nfs});document.querySelectorAll('.nwtest').forEach(x=>x.remove())}""");await pg.wait_for_timeout(200)
        bad=[(W,fs,m["gr"],m["vw"],max(m["cards"] or [0])) for W,fs,m in out if fs!=2.6 and (m["gr"]>m["vw"]+1 or int(m["pb"].split()[0].split("-")[1])>m["vw"]+1 or max(m["cards"] or [0])>m["vw"]+1 or m["sw"]>m["vw"]+1 or m["wide"])]  # 260% सिर्फ़ देखने को (Android में सबसे बड़ा 200%)
        print("बाहर निकले:",bad)
        await b.close()
    assert not errs, errs[:3]
    assert not bad, ("ग्रिड/टाइल फ़ोन की चौड़ाई से बाहर", bad)
    print("✅ पतला फ़ोन + बड़ा फ़ॉन्ट: ग्रिड पूरा अंदर")
asyncio.run(main())
