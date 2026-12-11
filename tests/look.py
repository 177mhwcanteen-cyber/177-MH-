"""👀 बिलिंग का रूप असली फोटो के साथ (12-12-2026): ग्रिड, खोज-पॉपअप, ट्रे, बिल-शीट — 360px उजली/अँधेरी.
web/p की असली फोटो डेमो सामान पर लगाकर फोटो लेता है (फोटो out/look में), और कसाव जाँचता है:
  • हर टाइल पर भाव और "+ Add" एक ही लाइन में (OFF वाली पर भी)
  • खोज-पॉपअप में −/＋ टाइल से बाहर न निकले, "नया सामान" वाली पंक्ति का लिखा न भिड़े
उपयोग: python3 tests/look.py <www> <shots>"""
import asyncio, json, os, sys, threading, http.server, functools, re, base64, glob
from playwright.async_api import async_playwright
H=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(H,".."); WWW=os.path.abspath(sys.argv[1]); SHOTS=os.path.abspath(sys.argv[2]); os.makedirs(SHOTS,exist_ok=True); PORT=8863
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(("127.0.0.1",PORT),functools.partial(Q,directory=WWW));threading.Thread(target=srv.serve_forever,daemon=True).start()
MOCK=open(H+"/mock-firebase.js",encoding="utf8").read()+"\ntry{firebase.firestore.FieldValue.delete=firebase.firestore.FieldValue.delete||(()=>null)}catch(e){}\n"+open(os.path.join(R,"node_modules/jsbarcode/dist/JsBarcode.all.min.js"),encoding="utf8").read()
CFG="""window.SE_CONFIG={org:"mh177",firebase:{apiKey:"TEST",projectId:"t"},ownerHash:"465bf0ff70fca5f4025f1dab7dd7a1ad8298b39f1635f64b0ad3cfa0bb78c334",ownerName:"विक्रम जी",updateUrl:"",photoUrl:""};"""
PH=sorted(glob.glob(os.path.join(R,"web/p/*.jpg")))[:40]
URLS=["data:image/jpeg;base64,"+base64.b64encode(open(f,"rb").read()).decode() for f in PH]
errs=[]
async def main():
    users={"sabziexpress3600@gmail.com":{"uid":"own","pw":"secret123"}}
    async with async_playwright() as p:
        b=await p.chromium.launch()
        ctx=await b.new_context(viewport={"width":360,"height":800},device_scale_factor=2,service_workers="block")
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
        top=await pg.evaluate("(()=>{const c=document.querySelector('#grid .card');return c?Math.round(c.getBoundingClientRect().top+scrollY):0})()")
        print("पहली टाइल ऊपर से",top,"px")
        await pg.screenshot(path=os.path.join(SHOTS,"look-grid-light.png"))
        # भाव और + Add एक लाइन (OFF वाली टाइल भी)
        chk="""()=>[...document.querySelectorAll('#grid .card:not(.off):not(.addnew)')].slice(0,30).map(c=>{const pr=c.querySelector('.pr'),b=pr&&pr.querySelector('b');if(!pr||!b)return null;
          const a=getComputedStyle(pr,'::after');const r=pr.getBoundingClientRect(),br=b.getBoundingClientRect();
          return {id:c.dataset.item,off:!!c.querySelector('.offr,.offp'),h:Math.round(r.height),bt:Math.round(br.top-r.top),bb:Math.round(r.bottom-br.bottom),add:a.content}}).filter(Boolean)"""
        rows=await pg.evaluate(chk)
        bad=[r for r in rows if r["add"] not in ("none","normal") and r["h"]>44]
        print("भाव-पंक्ति",len(rows),"ऊँची:",bad[:6])
        await pg.evaluate("document.documentElement.setAttribute('data-theme','dark')");await pg.wait_for_timeout(300)
        await pg.screenshot(path=os.path.join(SHOTS,"look-grid-dark.png"))
        await pg.evaluate("document.documentElement.setAttribute('data-theme','light')")
        # ट्रे
        ids=await pg.evaluate("S.items.filter(i=>!i.virtual&&i.active!==false&&isPc(i.unit)&&+i.sale>0&&SE.photos[i.id]).slice(0,3).map(i=>i.id)")
        await pg.evaluate("ids=>{S.cart=[];ids.forEach((id,k)=>quickAdd(item(id),k+1));refreshAfterCart()}",ids);await pg.wait_for_timeout(500)
        await pg.evaluate("document.querySelectorAll('.toast').forEach(x=>x.remove())")
        await pg.screenshot(path=os.path.join(SHOTS,"look-cart-light.png"))
        # खोज-पॉपअप
        q=await pg.evaluate("(item(%s).name||'').slice(0,3)"%json.dumps(ids[0]))
        await pg.fill("#q",q);await pg.wait_for_timeout(600)
        await pg.evaluate("document.querySelectorAll('.toast').forEach(x=>x.remove())")
        await pg.screenshot(path=os.path.join(SHOTS,"look-search-light.png"))
        sp=await pg.evaluate("""()=>[...document.querySelectorAll('#grid .card')].map(c=>{const r=c.getBoundingClientRect(),s=c.querySelector('.cstep');if(!s)return null;
          const l=[...s.children].map(x=>x.getBoundingClientRect());return {out:Math.round(Math.max(r.left-l[0].left,l[l.length-1].right-r.right))}}).filter(Boolean)""")
        an=await pg.evaluate("""()=>{const c=document.querySelector('#grid .card.addnew');if(!c)return null;const a=c.querySelector('.nm').getBoundingClientRect(),b=c.querySelector('.pr').getBoundingClientRect();
          return {ov:Math.round(Math.min(a.right,b.right)-Math.max(a.left,b.left))>0&&Math.round(Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top))>0}}""")
        print("खोज −/＋ बाहर",sp,"नया-सामान भिड़ा",an)
        await pg.evaluate("document.documentElement.setAttribute('data-theme','dark')");await pg.wait_for_timeout(300)
        await pg.screenshot(path=os.path.join(SHOTS,"look-search-dark.png"))
        await pg.evaluate("document.documentElement.setAttribute('data-theme','light')")
        await pg.fill("#q","");await pg.wait_for_timeout(400)
        assert not errs, errs
        assert all(x["out"]<=0 for x in sp), ("खोज-पॉपअप में −/＋ टाइल से बाहर", sp)
        assert not (an and an["ov"]), ("नया सामान पंक्ति भिड़ी", an)
        assert not bad, ("भाव और + Add अलग लाइन में", bad)
        print("✅ पूरा टेस्ट पास")
asyncio.run(main())
