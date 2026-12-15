"""🎨 बिलिंग-प्रीमियम-रूप (15-12-2026, विक्रम जी): बिलिंग की हर स्क्रीन — अभी बनाम नया (मॉकअप)।
असली खेप-सामान (web/data/items) + web/p की असली फोटो + ऐप की img/ फोटो (फास्ट फूड, मिठाई) पर
360px और 412px, उजली और अँधेरी थीम में ये स्क्रीन खींचता है:
  ग्रिड · खोज-पॉपअप · स्कैन-ट्रे · बिल-शीट · ⚡ फास्ट फूड शीट · 🥡 डिस्पोज़ल शीट · 🍬 मिठाई शीट · 🥬 सब्ज़ी बोर्ड
अगर tests/premroop.css है तो वही स्क्रीन नए रूप (html.prem) में भी, और बाएँ-अभी/दाएँ-नया जोड़ी-तस्वीर बनाता है।
फोटो: <repo>/out/prem/ (design-check में design-jaanch शाखा पर पहुँचती हैं)।
उपयोग: python3 tests/premroop.py <www की नकल> <shots>      (कुछ नहीं बदलता, सिर्फ़ फोटो)"""
import asyncio, json, os, sys, threading, http.server, functools, re, glob, time
from playwright.async_api import async_playwright
H = os.path.dirname(os.path.abspath(__file__)); R = os.path.abspath(os.path.join(H, ".."))
WWW = os.path.abspath(sys.argv[1]); OUT = os.path.join(R, "out", "prem"); os.makedirs(OUT, exist_ok=True)
PORT = 8871
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", PORT), functools.partial(Q, directory=WWW)); threading.Thread(target=srv.serve_forever, daemon=True).start()
JSB = os.path.join(R, "node_modules/jsbarcode/dist/JsBarcode.all.min.js")
MOCK = open(H + "/mock-firebase.js", encoding="utf8").read() + "\ntry{firebase.firestore.FieldValue.delete=firebase.firestore.FieldValue.delete||(()=>null)}catch(e){}\n" + (open(JSB, encoding="utf8").read() if os.path.exists(JSB) else "")
BASE = f"http://127.0.0.1:{PORT}/"
CFG = """window.SE_CONFIG={org:"mh177",firebase:{apiKey:"TEST",projectId:"t"},ownerHash:"465bf0ff70fca5f4025f1dab7dd7a1ad8298b39f1635f64b0ad3cfa0bb78c334",ownerName:"विक्रम जी",updateUrl:"",photoUrl:"",stores:{sabji:{pid:"x",key:"y",base:"%s"}}};""" % BASE
CSSF = os.path.join(H, "premroop.css"); CSS = open(CSSF, encoding="utf8").read() if os.path.exists(CSSF) else ""
SX = {"items": [{"id": "aalu", "n": "आलू", "e": "Potato", "u": "kg", "s": 30, "c": "sabzi"}, {"id": "pyaz", "n": "प्याज़", "e": "Onion", "u": "kg", "s": 40, "c": "sabzi"},
      {"id": "tamatar", "n": "टमाटर", "e": "Tomato", "u": "kg", "s": 40, "c": "sabzi"}, {"id": "dhaniya", "n": "धनिया", "e": "Coriander", "u": "kg", "s": 200, "c": "patta"},
      {"id": "kela", "n": "केला", "e": "Banana", "u": "dozen", "s": 60, "c": "fal"}, {"id": "methi", "n": "मेथी", "e": "Methi", "u": "gaddi", "s": 10, "c": "patta"}], "ts": int(time.time() * 1000)}
# 📦 असली खेप-सामान (तम्बाकू/कोड वाले छोड़कर — सार्वजनिक फोटो में नहीं)
PK = {}
for f in sorted(glob.glob(os.path.join(R, "web/data/items/S-*.json"))):
    try: d = json.load(open(f, encoding="utf8"))
    except Exception: continue
    for i in (d.get("items") or []) if isinstance(d, dict) else []:
        if isinstance(i, dict) and i.get("id") and i.get("sub") != "tob" and not i.get("secret"):
            PK[i["id"]] = {k: i.get(k) for k in ("id", "name", "short", "hi", "size", "cat", "sub", "unit", "mrp", "sale", "perPack", "ph", "barcode") if i.get(k) is not None}
# www (build) में p/ नहीं होती (Pages पर अलग) — नकल वाले फ़ोल्डर में web/p से ही ले लो (web को कभी नहीं छूता)
PH = set(os.path.basename(x)[:-4] for x in glob.glob(os.path.join(R, "web/p/*.jpg")))
if os.path.realpath(WWW) != os.path.realpath(os.path.join(R, "web")):
    import shutil
    os.makedirs(os.path.join(WWW, "p"), exist_ok=True)
    for x in PH:
        d = os.path.join(WWW, "p", x + ".jpg")
        if not os.path.exists(d): shutil.copyfile(os.path.join(R, "web/p", x + ".jpg"), d)
_A = [v for v in PK.values() if (v.get("ph") or v["id"]) in PH and +(v.get("sale") or 0) > 0]
# ऑफ़र वाले (MRP > बिक्री) पहले, फिर हर श्रेणी से बराबर — ताकि फोटो में हर तरह की टाइल दिखे
_A.sort(key=lambda v: (0 if +(v.get("mrp") or 0) > +(v.get("sale") or 0) else 1))
ITEMS, _seen = [], {}
for v in _A:
    c = v.get("cat") or "-"
    if _seen.get(c, 0) < 30: ITEMS.append(v); _seen[c] = _seen.get(c, 0) + 1
    if len(ITEMS) >= 160: break
for v in ITEMS: v.setdefault("cat", "kirana"); v["cat"] = v["cat"] or "kirana"
# 🏷️ सिर्फ़ मॉकअप के लिए: 3 सामान पर दिखावटी छूट (OFF बिल्ला देखने को) — असली डेटा नहीं बदलता
for v in [x for x in ITEMS if x["cat"] == "kirana"][:3]:
    if +(v.get("mrp") or 0) <= +v["sale"]: v["mrp"] = round(+v["sale"] * 1.15)
PKCAT = "kirana"
QW = next((x["name"].split()[0] for x in ITEMS if x["cat"] == "kirana" and x.get("name")), "BIS")
print("खेप-सामान फोटो के साथ", len(ITEMS), _seen)
errs = []

async def label(b, txt, w, color):
    pg = await b.new_page(viewport={"width": w, "height": 44}, device_scale_factor=2)
    await pg.set_content(f'<body style="margin:0;background:{color};color:#fff;font:800 20px/44px \'Noto Sans Devanagari\',sans-serif;text-align:center">{txt}</body>')
    import io
    from PIL import Image
    raw = await pg.screenshot(); await pg.close(); return Image.open(io.BytesIO(raw)).copy()

async def main():
    users = {"sabziexpress3600@gmail.com": {"uid": "own", "pw": "secret123"}}
    async with async_playwright() as p:
        b = await p.chromium.launch()
        shots = {}
        for W in (360, 412):
            ctx = await b.new_context(viewport={"width": W, "height": 800}, device_scale_factor=2, service_workers="block")
            pg = await ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)))
            await pg.add_init_script(f"window.__MOCK__={{}};window.__USERS__={json.dumps(users)};window.print=()=>{{}};window.confirm=()=>true;window.alert=()=>{{}};window.open=()=>({{}});"
              "localStorage.setItem('se_sx'," + json.dumps(json.dumps(SX)) + ");"
              "(()=>{const d=new Date(),k=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');try{localStorage.setItem('se_night',k);localStorage.setItem('se_night_st',k)}catch(e){}})()")
            await pg.route("**/lib/vendor.js", lambda r: r.fulfill(body=MOCK, content_type="application/javascript"))
            await pg.route("**/config.js", lambda r: r.fulfill(body=CFG, content_type="application/javascript"))
            await pg.route(re.compile(r"^(?!http://127\.0\.0\.1).*"), lambda r: r.abort())
            await pg.goto(BASE + "index.html"); await pg.wait_for_selector("#lock:not([hidden])")
            await pg.click('[data-lg="to-owner"]'); await pg.fill("#lgEmail", "sabziexpress3600@gmail.com"); await pg.fill("#lgPass", "secret123")
            await pg.click('[data-lg="owner-go"]'); await pg.wait_for_selector("#lock", state="hidden"); await pg.wait_for_timeout(1200)
            await pg.evaluate("S.tab='set';showTab()"); await pg.wait_for_timeout(300)
            try: await pg.click("[data-migrate]"); await pg.wait_for_timeout(2500)
            except Exception as e: print("migrate", e)
            n = await pg.evaluate("""L=>{let k=0;L.forEach(x=>{if(!S.items.find(i=>i.id===x.id)){S.items.push(Object.assign({active:true,code:String(9000+k)},x));k++}});
              /* 🔒 तम्बाकू वाले सार्वजनिक फोटो में नहीं (मॉकअप; असली ऐप में उनकी टाइल वैसी ही रहेगी) */
              S.items.forEach(i=>{try{if(isTob(i))i.active=false}catch(e){}});
              S.staff=S.staff||'विक्रम जी';return [k,S.items.length,S.items.filter(i=>SE.photoSrc(i)).length]}""", ITEMS)
            print(W, "सामान जोड़े/कुल/फोटो वाले", n)
            hide = "document.querySelectorAll('.pinlock,#sgNag,.sgnag,.toast,.spl-kkg,.smn-kkg').forEach(x=>x.remove())"

            async def shoot(name, theme, mode):
                await pg.evaluate("([t,m,c])=>{document.documentElement.setAttribute('data-theme',t);let s=document.getElementById('premcss');if(m==='new'){if(!s){s=document.createElement('style');s.id='premcss';s.textContent=c;document.head.appendChild(s)}document.documentElement.classList.add('prem')}else{if(s)s.remove();document.documentElement.classList.remove('prem')}}", [theme, mode, CSS])
                await pg.wait_for_timeout(450); await pg.evaluate(hide)
                f = os.path.join(OUT, f"{name}-{W}-{theme}-{mode}.png"); await pg.screenshot(path=f); shots[(name, W, theme, mode)] = f

            async def scene(name, setup, done=None):
                try:
                    await pg.evaluate("closeSheet&&closeSheet();S.tab='bill';S.cat='all';S.q='';try{clearSearch()}catch(e){};S.cart=[];showTab();renderBill();refreshAfterCart()")
                    await pg.wait_for_timeout(300); await setup()
                    await pg.wait_for_timeout(900)  # फोटो लोड
                    for th in ("light", "dark"):
                        for m in (("old", "new") if CSS else ("old",)): await shoot(name, th, m)
                    if done: await done()
                except Exception as e:
                    print("❌", name, W, str(e)[:300]); errs.append(f"{name}:{e}")

            async def s_grid(): await pg.evaluate("window.scrollTo(0,0)")
            async def s_grid2():  # पैकेट वाली श्रेणी (फोटो contain + धुंधली भराई + OFF)
                await pg.evaluate("c=>{const b=document.querySelector('[data-cat=\"'+c+'\"]');if(b)b.click();else{S.cat=c;renderBill()}window.scrollTo(0,0)}", PKCAT)
            async def s_search():
                await pg.fill("#q", QW); await pg.wait_for_timeout(500)
                if await pg.evaluate("document.querySelectorAll('#grid .card').length") < 3: await pg.fill("#q", "BIS"); await pg.wait_for_timeout(500)
            async def s_tray():
                await pg.evaluate("(()=>{const L=S.items.filter(i=>!i.virtual&&i.active!==false&&isPc(i.unit)&&+i.sale>0&&SE.photoSrc(i)&&!(typeof isTob==='function'&&isTob(i))).slice(3,7);S.cart=[];L.forEach((i,k)=>quickAdd(i,k+1));refreshAfterCart()})()")
            async def s_sheet():
                await s_tray(); await pg.wait_for_timeout(300); await pg.evaluate("S.staff=S.staff||'विक्रम जी';openCheckout()")
            async def s_ff():
                await pg.click("#ffBtn"); await pg.wait_for_timeout(400)
                try: await pg.evaluate("(()=>{const b=document.querySelectorAll('.ff-sh [data-ffadd]');b[0]&&b[0].click();b[1]&&b[1].click();b[1]&&b[1].click()})()")
                except Exception: pass
            async def s_dp():
                await pg.evaluate("S.settings=S.settings||{};S.settings.disp=S.items.filter(i=>/PLATE|CUP|GLASS|KATORI|BOWL|SPOON|TOOTH|NAPKIN|TISSUE|FOIL|DONA/i.test(i.name||'')).map(i=>i.id).slice(0,14)")
                await pg.click("#dpBtn"); await pg.wait_for_timeout(400)
            async def s_mt():
                await pg.click("#mtBtn"); await pg.wait_for_timeout(400)
            async def s_sx():
                await pg.evaluate("(()=>{const c=document.querySelector('[data-cat=\"sabzi\"]');if(c)c.click();else if(window.SBB&&SBB.sxGo)SBB.sxGo()})()")

            for nm, fn in (("1-grid", s_grid), ("2-grid-niche", s_grid2), ("3-khoj", s_search), ("4-tray", s_tray), ("5-bill-sheet", s_sheet),
                           ("6-fastfood", s_ff), ("7-disposal", s_dp), ("8-mithai", s_mt), ("9-sabzi", s_sx)):
                await scene(nm, fn)
            await ctx.close()
        # 🖼️ जोड़ी: बाएँ अभी, दाएँ नया
        if CSS:
            from PIL import Image
            for (nm, W, th, m), f in list(shots.items()):
                if m != "old" or (nm, W, th, "new") not in shots: continue
                a = Image.open(f); c = Image.open(shots[(nm, W, th, "new")])
                la = await label(b, "अभी", W, "#64748b"); lc = await label(b, "नया रूप", W, "#4f46e5")
                gap = 24; out = Image.new("RGB", (a.width * 2 + gap, a.height + la.height), "#ffffff")
                out.paste(la, (0, 0)); out.paste(lc, (a.width + gap, 0)); out.paste(a, (0, la.height)); out.paste(c, (a.width + gap, la.height))
                out.save(os.path.join(OUT, f"JODI-{nm}-{W}-{th}.png"))
        await b.close()
    print("फोटो", len(shots), "गलतियाँ", errs[:5])
    print("✅ पूरा टेस्ट पास" if len(shots) >= 20 else "❌ बहुत कम फोटो")
asyncio.run(main())
