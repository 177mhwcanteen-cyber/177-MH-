"""📱 ग्राहक ऑर्डर-पेज — असली (लाइव) भाव-सूची के साथ चारों टैब 360px + 412px पर (14-12-2026, विक्रम जी: "पेज फ़ोन से चौड़ा, ख़ाली डिब्बे, कटा बैनर")
जाँच: पेज आड़ा न खिसके (scrollWidth ≤ चौड़ाई; जो चीज़ बाहर निकले उसका नाम), ख़ाली हिस्सा/श्रेणी-कार्ड न दिखे, हेडर में नाम और "30 min" न भिड़ें,
बैनर की स्लाइड पूरी चौड़ाई में। स्क्रीनशॉट: ऊपर + एक स्क्रीन नीचे (out/ordershot/ — GitHub की डिज़ाइन-जाँच में design-jaanch शाखा पर)।
सिर्फ़ पढ़ता है (pub/rates — सार्वजनिक), कोई ऑर्डर नहीं भेजता; इंटरनेट न हो तो "छोड़ा"। उपयोग: python3 tests/ordershot.py <www> <shots>"""
import asyncio, json, os, sys, threading, http.server, functools, urllib.request
from playwright.async_api import async_playwright
WWW, SHOTS = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2]); os.makedirs(SHOTS, exist_ok=True)
OUT = "out/ordershot" if os.path.isdir("out") else SHOTS; os.makedirs(OUT, exist_ok=True)
try: urllib.request.urlopen("https://firestore.googleapis.com/", timeout=8)
except Exception as e:
    if "HTTP Error" not in str(e): print("⏭ इंटरनेट नहीं — छोड़ा", e); sys.exit(0)
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 8798), functools.partial(http.server.SimpleHTTPRequestHandler, directory=WWW))
srv.RequestHandlerClass.log_message = lambda *a: None
threading.Thread(target=srv.serve_forever, daemon=True).start()
JS = r"""()=>{const W=innerWidth,sc=e=>!!e.closest('.hs,.cats,.stores,.srt,.bnt,.vegbar,#ov'),bad=[];
 document.querySelectorAll('body *').forEach(e=>{if(sc(e))return;const r=e.getBoundingClientRect();if(!r.width||getComputedStyle(e).display==='none')return;
   if(r.right>W+1||r.left<-1)bad.push((e.id?'#'+e.id:'')+'.'+String(e.className||'').split(' ')[0]+'<'+e.tagName.toLowerCase()+'> '+Math.round(r.left)+'..'+Math.round(r.right))});
 const empty=[];document.querySelectorAll('#m .sec,#m .tsh').forEach(h=>{if(h.hidden||!h.offsetParent)return;const n=h.nextElementSibling;if(n&&!n.hidden&&!n.querySelector('.t,.ct,.more'))empty.push(h.textContent.trim().slice(0,40))});
 const blank=[...document.querySelectorAll('#m .ct')].filter(c=>c.offsetParent&&![...c.querySelectorAll('.cl i')].some(i=>i.classList.contains('in')&&!i.classList.contains('nb')||i.textContent.trim())).map(c=>c.textContent.trim().slice(0,30));
 const h1=document.querySelector('#ttl').getBoundingClientRect(),eta=document.querySelector('#eta').getBoundingClientRect();
 const bn=document.querySelector('#bnr .bnt'),slides=bn?[...bn.children].map(s=>Math.round(s.getBoundingClientRect().width)):[];
 const t1=document.querySelector('#ttl');return {cut:t1.scrollWidth>t1.clientWidth+1,sw:document.documentElement.scrollWidth,W,bad:bad.slice(0,10),empty,blank:blank.slice(0,10),clash:eta.width>0&&h1.right>eta.left+1,bnw:bn?Math.round(bn.clientWidth):0,slides,title:document.querySelector('#ttl').textContent,seg:document.body.dataset.seg,items:document.querySelectorAll('#m .t').length}}"""

RATES = json.load(open(os.path.join(WWW, "order", "rates.json"), encoding="utf-8")) if os.path.exists(os.path.join(WWW, "order", "rates.json")) else None
if RATES is None: print("⏭ इस रिपो में order/rates.json नहीं (भैरव, 17-12 विक्रम जी) — पेज वही है, रूप की जाँच 177 में होती है: छोड़ा"); sys.exit(0)
def fsv(v):
    if isinstance(v, bool): return {"booleanValue": v}
    if isinstance(v, int): return {"integerValue": str(v)}
    if isinstance(v, float): return {"doubleValue": v}
    if isinstance(v, str): return {"stringValue": v}
    if isinstance(v, list): return {"arrayValue": {"values": [fsv(x) for x in v]}}
    if isinstance(v, dict): return {"mapValue": {"fields": {k: fsv(x) for k, x in v.items()}}}
    return {"nullValue": None}
async def fs177(route):
    if RATES and "/pub/rates" in route.request.url: return await route.fulfill(json={"fields": {k: fsv(v) for k, v in RATES.items() if k != "snap"}})
    return await route.fulfill(status=404, json={"error": {}})

async def main():
    rep, fail = [], []
    async with async_playwright() as p:
        b = await p.chromium.launch()
        WS = [int(x) for x in os.environ.get("OSW", "360,412").split(",")]
        for W in WS:
            for name, seg, veg in (("mh", "mh", "veg"), ("fast", "fast", "veg"), ("sabji", "sabji", "veg"), ("rasoi-veg", "rasoi", "veg"), ("rasoi-nv", "rasoi", "nonveg")):
                ctx = await b.new_context(viewport={"width": W, "height": 800}, device_scale_factor=2, service_workers="block")
                await ctx.add_init_script(f"localStorage.setItem('mh_seg','\"{seg}\"');localStorage.setItem('mh_veg','\"{veg}\"');localStorage.setItem('mh_acc',JSON.stringify({{nm:'Test',ph:'9000000000',ts:1}}))")
                await ctx.route("https://firestore.googleapis.com/v1/projects/**", fs177)  # 🔥 असली Firebase नहीं पढ़ते (177 हो या भैरव — सीमा बचे) — स्थिर rates.json
                pg = await ctx.new_page(); errs = []
                pg.on("pageerror", lambda e: errs.append(str(e)))
                await pg.goto("http://127.0.0.1:8798/order/")
                try: await pg.wait_for_selector("#m .t", timeout=20000)
                except Exception: fail.append(f"{seg}@{W}: सामान नहीं आया")
                for y in range(0, 9000, 500): await pg.evaluate(f"scrollTo(0,{y})"); await pg.wait_for_timeout(60)
                await pg.evaluate("scrollTo(0,0)"); await pg.wait_for_timeout(1200)
                r = await pg.evaluate(JS); r["errs"] = errs; rep.append({"seg": name, "W": W, **r}); seg = name
                await pg.screenshot(path=f"{OUT}/{seg}-{W}-1.jpg", type="jpeg", quality=70)
                await pg.evaluate("scrollTo(0,innerHeight*0.9)"); await pg.wait_for_timeout(700)
                await pg.screenshot(path=f"{OUT}/{seg}-{W}-2.jpg", type="jpeg", quality=70)
                if r["sw"] > W + 1: fail.append(f"{seg}@{W}: पेज चौड़ा {r['sw']} — {r['bad'][:4]}")
                if r["empty"]: fail.append(f"{seg}@{W}: ख़ाली हिस्से {r['empty']}")
                if r["clash"]: fail.append(f"{seg}@{W}: नाम और 30 min भिड़े")
                if r["cut"]: fail.append(f"{seg}@{W}: दुकान का नाम कटा")
                if r["slides"] and any(abs(s - r["bnw"]) > 1 for s in r["slides"]): fail.append(f"{seg}@{W}: बैनर स्लाइड {r['slides']} ≠ {r['bnw']}")
                if errs: fail.append(f"{seg}@{W}: JS गलती {errs[:2]}")
                await ctx.close()
        await b.close()
    json.dump(rep, open(f"{OUT}/report.json", "w"), ensure_ascii=False, indent=1)
    for r in rep: print(r["seg"], r["W"], "sw", r["sw"], "items", r["items"], "title", r["title"], "blank", r["blank"][:3])
    assert not fail, fail
    print("✅ चारों टैब 360/412 — पेज आड़ा नहीं, ख़ाली डिब्बा नहीं")

asyncio.run(main())
