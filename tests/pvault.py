"""🖼️ फोटो-तिजोरी (17-12-2026): बाहर वाली फोटो एक बार आए → Cache Storage → दोबारा खुलने पर बिना नेट blob: से; 🧹 कैश-साफ़ से न मिटे; रुके-बिल पट्टी छोटी।
उपयोग: python3 tests/pvault.py <www> <shots>"""
import asyncio, os, sys, re, base64
H0=os.path.dirname(os.path.abspath(__file__))
class _NS:pass
HT=_NS();_g={"__file__":os.path.join(H0,"health.py")};exec(open(os.path.join(H0,"health.py"),encoding="utf8").read().split("async def main")[0].replace("PORT=8833","PORT=8841"),_g)
HT.page=_g["page"];HT.errs=_g["errs"]
from playwright.async_api import async_playwright
JPG=base64.b64decode("/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wgALCAABAAEBAREA/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxA=")
net={"on":True,"hits":0}
async def img(r):
    if not net["on"]: return await r.abort()
    net["hits"]+=1;await r.fulfill(body=JPG,content_type="image/jpeg",headers={"Access-Control-Allow-Origin":"*"})
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch()
        pg=await HT.page(b,{},{});await pg.route("https://pv.test/**",img)
        U="https://pv.test/p/x1.jpg?v=a1"
        o=await pg.evaluate("""async u=>{await SPV.get(u);const c=await caches.open(SPV.NAME);return {blob:(SPV.url.get(u)||'').slice(0,5),inC:!!(await c.match(u))}}""",U)
        assert o["blob"]=="blob:" and o["inC"],o
        net["on"]=False
        await pg.reload();await pg.wait_for_function("window.SPV&&SPV.ready",timeout=15000)
        # 24-12: खुलते ही सिर्फ़ सूची (known) — फोटो स्क्रीन पर माँगते ही डिस्क से, बिना नेट; तब तक पारदर्शी बिंदु, नेट वाला पता कभी नहीं
        h0=net["hits"]
        o=await pg.evaluate("""async u=>{const W=ms=>new Promise(r=>setTimeout(r,ms));SPV.raw=(f=>it=>it&&it.id==='x1'?u:f(it))(SPV.raw);const k=SPV.need(u),d=document.createElement('div');d.innerHTML='<i class="phbg"></i><img src="'+k+'">';document.body.appendChild(d);
          const o={known:SPV.known.has(u),eager:SPV.url.has(u),k:k.slice(0,22)};await W(500);const im=d.querySelector('img');o.src=im.src.slice(0,5);o.nat=im.naturalWidth;o.bg=d.querySelector('.phbg').style.backgroundImage.slice(5,10);o.src2=(await SPV.src({id:'x1'})).slice(0,5);d.remove();return o}""",U)
        assert o["known"] and not o["eager"] and o["k"]=="data:image/gif;base64," and o["src"]=="blob:" and o["nat"]>0 and o["bg"]=="blob:" and o["src2"]=="blob:" and net["hits"]==h0,o
        # 24-12: कमज़ोर फ़ोन पर भी पूरी भराई — एक-एक, ज़्यादा बिकने वाली पहले; बिल बन रहा हो या स्क्रीन छू रहे हों तो नहीं
        net["on"]=True
        o=await pg.evaluate("""async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms)),o={},D=Date.now;SHL.weak=()=>true;SPV.STEP=40;const raw=SPV.raw;SPV.raw=it=>it&&/^wk/.test(it.id)?'https://pv.test/p/'+it.id+'.jpg?v=1':'';const I=S.items;S.items=[1,2,3].map(k=>({id:'wk'+k,name:'W'+k,active:true}));S.top7={wk2:9,wk1:3};S._itFirst=1;const got=[],g=SPV.get;SPV.get=u=>{got.push(u.split('/').pop().slice(0,3));return g(u)};
          S.cart.push({id:'q',name:'Q',unit:'pc',qty:1,rate:1,amt:1});SPV.fill();await W(300);o.busy=got.length;S.cart.length=0;await W(300);o.touch=got.length;Date.now=()=>D()+20000;await W(700);o.got=got.slice();o.st=SPV.stat();Date.now=D;S.items=I;SPV.raw=raw;SPV.get=g;SPV.STEP=1e9;return o}""")
        assert o["busy"]==0 and o["got"][:3]==["wk2","wk1","wk3"] and o["st"]=={"have":3,"want":3},o
        # 24-12 रात: सूची की पहली फोटो सर्वर पर है ही नहीं (404) → उसी पर अटके नहीं, बाकी सब आएँ; न आई id रिपोर्ट में
        await pg.route("https://pv.test/p/zz1.jpg*",lambda r: r.fulfill(status=404,body="",headers={"Access-Control-Allow-Origin":"*"}))
        o=await pg.evaluate("""async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms)),o={},D=Date.now;SHL.weak=()=>true;SPV.STEP=40;const raw=SPV.raw;SPV.raw=it=>it&&/^zz/.test(it.id)?'https://pv.test/p/'+it.id+'.jpg?v=1':'';const I=S.items;S.items=[1,2,3,4].map(k=>({id:'zz'+k,name:'Z'+k,active:true}));S.top7={zz1:99,zz2:5};S._itFirst=1;S.cart.length=0;let n1=0;const g=SPV.get;SPV.get=u=>{if(/zz1/.test(u))n1++;return g(u)};
          Date.now=()=>D()+60000;SPV.fill();await W(1200);o.st=SPV.stat();o.miss=SPV.missIds();o.n1=n1;Date.now=D;S.items=I;SPV.raw=raw;SPV.get=g;SPV.STEP=1e9;return o}""")
        assert o["st"]=={"have":3,"want":4} and o["miss"]==["zz1!"] and o["n1"]==1,o
        net["on"]=False
        # 18-12: सार्वजनिक सूची (pub/rates) में blob: कभी नहीं — असली पता
        r=await pg.evaluate("""()=>{const it=(S.items||[]).find(i=>i&&i.active!==false&&/^https?:/.test(String((SE.photoRaw||SE.photoSrc)(i)||"")));if(!it)return null;const u=SE.photoRaw(it);SPV.url.set(u,"blob:https://x/1");return {app:SE.photoSrc(it),pub:SON.rawPh(it)}}""")
        if r: assert r["app"].startswith("blob:") and not r["pub"].startswith("blob:") and r["pub"], r
        await pg.evaluate("SHL.webClean&&SHL.webClean()");await pg.wait_for_timeout(800)
        k=await pg.evaluate("caches.keys()");assert "se-pvault-1" in k,k
        # पुराना संस्करण नया आने पर हटे
        net["on"]=True;U2="https://pv.test/p/x1.jpg?v=b2"
        o=await pg.evaluate("""async([u,u2])=>{await SPV.get(u2);await new Promise(r=>setTimeout(r,300));const c=await caches.open(SPV.NAME);return {old:!!(await c.match(u)),nw:!!(await c.match(u2))}}""",[U,U2])
        assert o=={"old":False,"nw":True},o
        h=await pg.evaluate("SBK.barHTML(39)")
        assert "39 बिल फ़ोन में सुरक्षित" in h and "nbk-1" in h,h[:200]
        await b.close()
    bad=[e for e in HT.errs if "ERR_" not in e];assert not bad,bad
    print("✅ फोटो-तिजोरी टेस्ट पास")
asyncio.run(main())
