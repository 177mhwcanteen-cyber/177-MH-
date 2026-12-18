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
        o=await pg.evaluate("u=>({b:(SPV.url.get(u)||'').slice(0,5),src:SE.photoSrc({id:'x1',ph:'a1'})})",U)
        assert o["b"]=="blob:",o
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
