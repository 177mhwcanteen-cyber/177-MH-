"""177 MH कैंटीन — 📸 असली फोटो की जाँच (डेमो):
बड़ी HD फोटो (3000px, किनारे पर खाली जगह) → ≤20 KB, खाली किनारा कटे, चौकोर · ZIP (deflate) से एक साथ, नाम से सही सामान (id/कोड/बारकोड/नाम) ·
10/15/20 का प्रॉम्प्ट (असली फोटो, फाइल-नाम = id) · ⚙️ कार्ड · ग्राहक-पेज वाली छोटी फोटो (112px)।
उपयोग: python3 tests/photo.py <www फ़ोल्डर> <स्क्रीनशॉट फ़ोल्डर>"""
import asyncio, io, os, sys, zipfile, threading, http.server, functools
from PIL import Image, ImageDraw, ImageFilter
from playwright.async_api import async_playwright

WWW, SHOTS = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2])
os.makedirs(SHOTS, exist_ok=True)
H = os.path.dirname(os.path.abspath(__file__))
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 8772), functools.partial(http.server.SimpleHTTPRequestHandler, directory=WWW))
srv.RequestHandlerClass.log_message = lambda *a: None
threading.Thread(target=srv.serve_forever, daemon=True).start()
MOCK = open(os.path.join(H, "mock-firebase.js"), encoding="utf8").read() + "\n" + open(os.path.join(H, "..", "node_modules/jsbarcode/dist/JsBarcode.all.min.js"), encoding="utf8").read()
errs = []


def pack_img(seed, w=3000, h=2400):
    """HD फोटो: सफ़ेद पृष्ठभूमि, बीच में रंगीन 'पैकेट' + शोर (भारी JPEG)"""
    im = Image.new("RGB", (w, h), (255, 255, 255)); d = ImageDraw.Draw(im)
    x0, y0 = int(w * .35), int(h * .2); d.rectangle([x0, y0, int(w * .65), int(h * .85)], fill=(200 - seed * 30, 40 + seed * 40, 30))
    for k in range(0, 600, 7): d.line([x0, y0 + k, int(w * .65), y0 + (k * 3) % 900], fill=(255, 220, 0), width=3)
    d.text((x0 + 40, y0 + 60), "EVEREST", fill=(255, 255, 255))
    b = io.BytesIO(); im.save(b, "JPEG", quality=95); return b.getvalue()


async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch()
        ctx = await br.new_context(viewport={"width": 400, "height": 860}, service_workers="block", permissions=["clipboard-read", "clipboard-write"])
        pg = await ctx.new_page()
        pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.on("console", lambda m: m.type == "error" and "Failed to load resource" not in m.text and errs.append(m.text))
        await pg.add_init_script("window.__MOCK__={};window.__USERS__={};if(window===window.top)localStorage.clear();")
        await pg.route("**/lib/vendor.js", lambda r: r.fulfill(body=MOCK, content_type="application/javascript"))
        await pg.route("**/config.js", lambda r: r.fulfill(body="window.SE_CONFIG={};", content_type="application/javascript"))
        await pg.goto("http://127.0.0.1:8772/index.html"); await pg.wait_for_timeout(1500)
        await pg.evaluate("S.isOwner=true")
        it = await pg.evaluate("S.items.filter(i=>!i.virtual).slice(0,4).map((i,k)=>{i.photo='';if(k===1)i.code='7777';if(k===2)i.barcode='8901786140503';return {id:i.id,name:i.name}})")
        # ZIP: id से, कोड से, बारकोड से, नाम से + एक बेकार फाइल
        zb = io.BytesIO()
        with zipfile.ZipFile(zb, "w", zipfile.ZIP_DEFLATED) as z:
            z.writestr(f"photos/{it[0]['id']}.jpg", pack_img(0))
            z.writestr("photos/7777.jpg", pack_img(1))
            z.writestr("8901786140503.png", pack_img(2))
            z.writestr(it[3]["name"].upper().replace(" ", "_") + ".jpg", pack_img(3))
            z.writestr("unknown-thing.jpg", pack_img(1))
            z.writestr("__MACOSX/._x.jpg", b"junk")
        zp = os.path.join(SHOTS, "photos.zip"); open(zp, "wb").write(zb.getvalue())
        print("zip", round(len(zb.getvalue()) / 1024), "KB, HD images 3000px")

        await pg.evaluate("S.tab='set';showTab()"); await pg.wait_for_selector("#sphCard")
        miss0 = await pg.evaluate("SPH.missing().length")
        # 📋 प्रॉम्प्ट
        await pg.click('[data-sphb="10"]'); await pg.wait_for_timeout(300)
        t = await pg.evaluate("SPH._last")
        assert t and "ORIGINAL photo" in t and "Never invent" in t and ".jpg" in t and t.count("| product:") == min(10, miss0), t[:300]
        clip = await pg.evaluate("navigator.clipboard.readText().catch(()=>'')")
        assert clip == t or clip == "", "प्रॉम्प्ट कॉपी हुआ"
        await pg.evaluate("closeSheet()")
        t2 = await pg.evaluate("SPH.batch(10).then(()=>SPH._last)")
        assert t2 != t or miss0 <= 10, "अगली बार अगले 10 सामान"
        await pg.evaluate("closeSheet()")
        # 📥 ZIP डालो
        await pg.set_input_files("#sphFile", zp); await pg.wait_for_timeout(4000)
        # 🖐️ नाम न मिला → फोटो दिखाकर सामान चुनवाओ
        assert "किस सामान" in await pg.text_content("#sheet"), "हाथ से चुनने की शीट"
        await pg.screenshot(path=f"{SHOTS}/p1b-pick.png")
        free = await pg.evaluate("SPH.need().map(x=>x.i).find(i=>!i.photo).id")
        await pg.fill("#sphQ", ""); await pg.click(f'#sheet [data-sphto="{free}"]'); await pg.wait_for_timeout(800)
        assert await pg.evaluate(f"!!item('{free}').photo"), "हाथ से चुनी फोटो लगी"
        miss0 -= 1
        # 🍛 दुकान का खाना: अलग प्रॉम्प्ट — AI फोटो बनाए, ZIP न बने तो चैट में दिखाए
        ft = await pg.evaluate("(()=>{const L=S.items.filter(i=>['mithai','fast'].includes(i.cat)).slice(0,3);return SPH.prompt(L)})()")
        assert "CREATE (generate)" in ft and "CANNOT make a ZIP" in ft and "Never invent" not in ft, ft[:200]
        r = await pg.evaluate("""ids=>ids.map(id=>{const u=SE.photos[id]||'';return {id,kb:Math.round(u.length*.75/1024*10)/10,ok:u.startsWith('data:image/jpeg'),photo:!!item(id).photo}})""", [x["id"] for x in it])
        print(r)
        assert all(x["ok"] and x["photo"] and 0 < x["kb"] <= 20 for x in r), r
        assert await pg.evaluate("SPH.missing().length") == miss0 - 4
        # खाली किनारा कटा: पैकेट (रंगीन) चौकोर फोटो का बड़ा हिस्सा भरे
        fill = await pg.evaluate("""id=>new Promise(res=>{const im=new Image();im.onload=()=>{const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const x=c.getContext('2d');x.drawImage(im,0,0);
          const d=x.getImageData(0,0,c.width,c.height).data;let n=0;for(let i=0;i<d.length;i+=4)if(d[i]+d[i+1]+d[i+2]<600)n++;res({w:im.width,h:im.height,fill:n/(c.width*c.height)})};im.src=SE.photos[id]})""", it[0]["id"])
        assert fill["w"] == fill["h"] and fill["w"] >= 200 and fill["fill"] > 0.35, fill
        print("crop ok", fill)
        el = await pg.query_selector("#sphCard"); await el.screenshot(path=f"{SHOTS}/p1-card.png")
        # 🔍 धुंधली फोटो: अपने-आप सूची में, नई फोटो लगते ही बाहर
        im = Image.open(io.BytesIO(pack_img(2, 1200, 1200))).filter(ImageFilter.GaussianBlur(10)); bb = io.BytesIO(); im.save(bb, "JPEG", quality=90)
        zb2 = io.BytesIO()
        with zipfile.ZipFile(zb2, "w") as z: z.writestr(f"{it[1]['id']}.jpg", bb.getvalue())
        zp2 = os.path.join(SHOTS, "blur.zip"); open(zp2, "wb").write(zb2.getvalue())
        await pg.set_input_files("#sphFile", zp2); await pg.wait_for_timeout(2000)
        n0 = await pg.evaluate("SPH.need().length")
        await pg.click("[data-sphscan]"); await pg.wait_for_timeout(2500)
        bad = await pg.evaluate("ids=>ids.map(id=>SPH.isBad(item(id)))", [x["id"] for x in it])
        assert bad == [False, True, False, False], bad
        assert await pg.evaluate("SPH.need().length") == n0 + 1
        t3 = await pg.evaluate("SPH.prompt(SPH.need().filter(x=>x.w===1).map(x=>x.i))")
        assert "blurry" in t3, "धुंधली फोटो प्रॉम्प्ट में"
        # 👀 जाली: टैप = ठीक है / बदलवानी है
        await pg.click("[data-sphview]"); await pg.wait_for_selector(".sphg .sphc")
        await pg.screenshot(path=f"{SHOTS}/p2-grid.png")
        await pg.click(f'[data-sphmk="{it[1]["id"]}"]'); await pg.wait_for_timeout(200)
        assert not await pg.evaluate(f"SPH.isBad(item('{it[1]['id']}'))"), "ठीक है"
        await pg.click(f'[data-sphmk="{it[0]["id"]}"]'); await pg.wait_for_timeout(200)
        assert await pg.evaluate(f"SPH.isBad(item('{it[0]['id']}'))"), "बदलवानी है"
        await pg.evaluate("closeSheet()")
        # नई फोटो लगी → सूची से अपने-आप बाहर
        await pg.set_input_files("#sphFile", zp); await pg.wait_for_timeout(4000)
        assert not await pg.evaluate(f"SPH.isBad(item('{it[0]['id']}'))"), "नई फोटो से सूची पूरी"
        await pg.evaluate("closeSheet()")
        # 🌫️ 12-12: आँख से देखी धुंधली खेप-फोटो (SPH.BLUR) "धुंधली" सूची में, दुकान की नई फोटो (SE.photos) लगते ही बाहर
        bl = await pg.evaluate("""(()=>{const i=S.items.find(x=>!x.virtual&&x.id!==%r);const id0=i.id;i.id='b8906187421497';i.ph='abc';i.photo='';delete SE.photos[i.id];
          const a=SPH.isBad(i);SE.photos[i.id]='data:image/jpeg;base64,AAAA';const b=SPH.isBad(i);delete SE.photos[i.id];i.id=id0;delete i.ph;return [a,b]})()""" % it[0]["id"])
        assert bl == [True, False], bl
        # 📝 STEP 2 सुधार: सिर्फ़ नाम-जानकारी, भाव/स्टॉक नहीं
        before = await pg.evaluate(f"(i=>({{sale:i.sale,stock:i.stock}}))(item('{it[2]['id']}'))")
        await pg.click("[data-sphfix]"); await pg.wait_for_selector("#sphFixT")
        await pg.fill("#sphFixT", '```json\n{"app":"mh177","mode":"fix","items":[{"barcode":"8901786140503","name":"everest biryani masala 50g","hi":"एवरेस्ट बिरयानी मसाला","brand":"everest","size":"50g","sale":999},{"barcode":"0000","name":"x"}]}\n```')
        await pg.click("[data-sphfixgo]"); await pg.wait_for_timeout(200); assert "1 सामान" in await pg.text_content("[data-sphfixgo]")
        await pg.click("[data-sphfixgo]"); await pg.wait_for_timeout(400)
        after = await pg.evaluate(f"(i=>({{name:i.name,hi:i.hi,brand:i.brand,sale:i.sale,stock:i.stock}}))(item('{it[2]['id']}'))")
        assert after["name"] == "EVEREST BIRYANI MASALA 50G" and after["brand"] == "EVEREST" and after["hi"].startswith("एवरेस्ट"), after
        assert after["sale"] == before["sale"] and after["stock"] == before["stock"], (before, after)
        # 🎨 हर सामान का अपना प्रॉम्प्ट: AI के "img" से सेव, सूची में एक टैप = कॉपी
        await pg.evaluate("""(()=>{const P=SPH.fix('{"app":"mh177","mode":"fix","items":[{"barcode":"8901786140503","imgKind":"ref","img":"Use my attached photo of EVEREST BIRYANI MASALA 50G as the only reference."}]}');P.forEach(x=>x.it&&Object.assign(x.it,x.p))})()""")
        assert "EVEREST BIRYANI" in await pg.evaluate(f"item('{it[2]['id']}').aiPrompt")
        sab = await pg.evaluate("SPH.makePrompt({name:'tomato',hi:'टमाटर',cat:'sabzi'})"); assert "cut in half" in sab and "TOMATO" in sab
        await pg.click("[data-sphpl]"); await pg.wait_for_selector("#sheet [data-sphpc]"); await pg.wait_for_timeout(700)
        await pg.screenshot(path=f"{SHOTS}/p3-prompts.png")
        await pg.locator("#sheet [data-sphpc]").first.click(); await pg.wait_for_timeout(200)
        assert "कॉपी" in await pg.text_content("#sheet [data-sphpc]")
        await pg.evaluate("closeSheet()")
        src = await pg.evaluate("fetch('se-intake.js').then(r=>r.text())"); assert '"imgKind":"ref","img"' in src and "cut in half" in src
        print("blur/grid/fix ok")
        # 📦 फोटो से माल → ZIP (READ-ME + items.csv + फोटो), दो कदम वाला निर्देश
        z = await pg.evaluate("""async()=>{SI.open();const B={};return 1}""")
        zr = await pg.evaluate("""async()=>{const f=[{name:'a.txt',data:new TextEncoder().encode('hello')},{name:'01-front.jpg',data:new Uint8Array([1,2,3,4])}];
          const b=SI.zipBlob(f);const u=new Uint8Array(await b.arrayBuffer());return Array.from(u)}""")
        zf = zipfile.ZipFile(io.BytesIO(bytes(zr))); assert zf.namelist() == ["a.txt", "01-front.jpg"] and zf.read("a.txt") == b"hello" and zf.testzip() is None
        pr = await pg.evaluate("(()=>{localStorage.setItem('bh_intake',JSON.stringify({open:true,id:'F1106-TEST',src:'opening',entries:[]}));return 1})()")
        print("zip writer ok")
        # ग्राहक-पेज वाली छोटी कॉपी
        th = await pg.evaluate("""id=>new Promise(res=>{const im=new Image();im.onload=()=>{const c=document.createElement('canvas');c.width=c.height=112;c.getContext('2d').drawImage(im,0,0,112,112);res(c.toDataURL('image/jpeg',.62).length*.75/1024)};im.src=SE.photos[id]})""", it[0]["id"])
        assert th < 8, th
        # 📸 11-12: फ़ोटो लगाएँ (SFT) — बिना फ़ोटो की सूची, कैमरा-घेरा, एक फ़ोटो लगाते ही अगला
        await pg.evaluate("closeSheet&&closeSheet()")
        await pg.evaluate("S.items.filter(i=>!i.virtual).slice(0,3).forEach((i,k)=>{delete SE.photos[i.id];i.photo='';i.img='';i.rack=['5-2','1-1','12-4'][k]})")
        c0 = await pg.evaluate("SFT.counts()")
        L = await pg.evaluate("SFT.list('none').map(i=>i.id)")
        assert c0["none"] == len(L) and len(L) >= 1, (c0, len(L))
        assert await pg.evaluate("SMN.ACTS.some(a=>a.k==='sft')"), "☰ में 📸 फ़ोटो लगाएँ नहीं"
        assert await pg.evaluate("SFT.list('none').every(i=>!(typeof isTob==='function'&&isTob(i)))"), "तम्बाकू सूची में"
        await pg.evaluate("SFT.open('none')"); await pg.wait_for_selector(".sft-sh [data-sftrow]")
        await pg.screenshot(path=f"{SHOTS}/p9-sft-list.png")
        await pg.fill("#sftQ", await pg.evaluate(f"(i=>(i.short||i.name).slice(0,5))(item('{L[0]}'))")); await pg.wait_for_timeout(500)
        assert await pg.locator(f".sft-sh [data-sftrow='{L[0]}']").count() == 1, "खोज में सामान नहीं"
        await pg.fill("#sftQ", ""); await pg.wait_for_timeout(400)
        await pg.click("[data-sftgo]"); await pg.wait_for_selector(".sft-sh [data-sftshoot]")
        first = await pg.get_attribute(".sft-sh [data-sftshoot]", "data-sftshoot")
        assert first == L[0], (first, L[0])
        await pg.screenshot(path=f"{SHOTS}/p9-sft-loop.png")
        ok = await pg.evaluate("""async id=>{const c=document.createElement('canvas');c.width=c.height=300;const x=c.getContext('2d');x.fillStyle='#c00';x.fillRect(0,0,300,300);x.fillStyle='#fff';x.fillRect(60,60,180,180);
          const b=await new Promise(r=>c.toBlob(r,'image/jpeg',.9));return await SFT.put(item(id),b)}""", first)
        assert ok and await pg.evaluate(f"SPH.has(item('{first}'))"), "फ़ोटो नहीं लगी"
        kb = await pg.evaluate(f"Math.round(SE.photos['{first}'].length*.75/1024)"); assert kb <= 20, kb
        assert await pg.evaluate("SFT.counts().none") == c0["none"] - 1
        await pg.click("[data-sftskip]"); await pg.wait_for_timeout(200)
        nxt = await pg.get_attribute(".sft-sh [data-sftshoot]", "data-sftshoot") if await pg.locator(".sft-sh [data-sftshoot]").count() else None
        assert nxt != first, nxt
        await pg.click("[data-sftstop]"); await pg.wait_for_selector(".sft-sh [data-sftf]")
        await pg.evaluate("closeSheet()")
        print("📸 फ़ोटो लगाएँ ok", c0)
        # 🕘 13-12 महा-जाँच चरण 5: पुरानी फोटो बचती है + ↩ वापस, 🪞 एक फोटो कई सामान
        h = await pg.evaluate("""async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));const L=S.items.filter(i=>i.active!==false&&!i.virtual&&!i.sx&&!SE.photos[i.id]).slice(0,2);const [a,b]=L;
          const mk=async col=>{const c=document.createElement('canvas');c.width=c.height=200;const x=c.getContext('2d');x.fillStyle=col;x.fillRect(0,0,200,200);x.fillStyle='#fff';x.fillRect(50,50,100,100);return await new Promise(r=>c.toBlob(r,'image/jpeg',.9))};
          SPH._old=[];const n0=(await SPH.olds()).length;await SPH.save(a.id,await mk('#c00'));await W(80);const first=SE.photos[a.id];await SPH.save(a.id,await mk('#00c'));await W(150);
          const L1=(await SPH.olds()).filter(e=>e.id===a.id);const o={n0,kept:L1.length,same:!!L1[0]&&L1[0].d===first,newer:SE.photos[a.id]!==first};
          o.back=await SPH.restore(L1[0]);await W(150);o.isFirst=SE.photos[a.id]===first;o.kept2=(await SPH.olds()).filter(e=>e.id===a.id).length;
          SE.photos[b.id]=SE.photos[a.id];SPC._dp=null;o.dup=SPC.dupSet().has(a.id)&&SPC.dupSet().has(b.id);o.cnt=SPC.counts().dupph>=2;
          delete SE.photos[b.id];SPC._dp=null;o.dup2=SPC.dupSet().has(a.id);
          const wo=S.isOwner;S.isOwner=true;SPH.view('all');await W(200);const bt=document.querySelector('[data-spholdv]');o.btn=!!bt;if(bt)bt.click();await W(400);o.rows=document.querySelectorAll('[data-sphold]').length;S.isOwner=wo;closeSheet();return o}""")
        print(h)
        assert h["kept"] == 1 and h["same"] and h["newer"] and h["back"] and h["isFirst"] and h["kept2"] == 2, h
        assert h["dup"] and h["cnt"] and h["dup2"] is False and h["btn"] and h["rows"] >= 2, h
        print("✓ पुरानी फोटो बचती है + 🪞 एक फोटो कई सामान")
        await br.close()
    assert not errs, errs
    print("✅ फोटो टेस्ट पास")

asyncio.run(main())
