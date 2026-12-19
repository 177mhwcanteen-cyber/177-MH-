"""📴 बिना नेट पूरा ऐप (17-12-2026): लिखाई नेट के इंतज़ार में न लटके; add तुरंत id दे; बाद की गलती दिखे; बिल सख़्त।
उपयोग: python3 tests/offline.py <www> <shots>"""
import asyncio, os
from playwright.async_api import async_playwright
H0=os.path.dirname(os.path.abspath(__file__))
_g={"__file__":os.path.join(H0,"health.py")};exec(open(os.path.join(H0,"health.py"),encoding="utf8").read().split("async def main")[0].replace("PORT=8833","PORT=8842"),_g)
JS="""async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));const o={};
  o.wrapped=!!SOF.on;
  o.bills=!!(window.commitBill&&commitBill._sof&&flushOutbox._sof);
  Object.defineProperty(navigator,'onLine',{get:()=>false,configurable:true});dispatchEvent(new Event('offline'));
  let t=Date.now();await SOF.guard(new Promise(()=>{}),'x');o.ms=Date.now()-t;
  o.bar=((document.getElementById('sofBar')||{}).title||'')+((document.getElementById('sofBar')||{}).textContent||'');
  let rj;const p=new Promise((a,b)=>rj=b);await SOF.guard(p,'y');const l0=SOF.late;rj({code:'permission-denied'});await W(50);o.late=SOF.late-l0;
  SOF.strict++;t=Date.now();await SOF.guard(W(800),'z');o.strictMs=Date.now()-t;SOF.strict--;
  const ref=await S.db.collection('testoff').add({a:1});o.id=!!(ref&&ref.id);
  Object.defineProperty(navigator,'onLine',{get:()=>true,configurable:true});return o}"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await _g["page"](b,{},{"sabziexpress3600@gmail.com":{"uid":"own","pw":"secret123"}});await _g["owner"](pg)
        o=await pg.evaluate(JS);print(o)
        assert o["wrapped"] and o["bills"] and o["ms"]<1500 and "बिना नेट" in o["bar"] and o["late"]==1 and o["strictMs"]>=750 and o["id"],o
        await b.close()
    bad=[e for e in _g["errs"] if "ERR_" not in e];assert not bad,bad
    print("✅ बिना-नेट टेस्ट पास")
asyncio.run(main())
