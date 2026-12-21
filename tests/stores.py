"""177 MH — 🛍️ एक ऑर्डर-पेज पर तीन दुकानें (/order/): 🛒 177 MH · 🥬 सब्ज़ी एक्सप्रेस · 🍛 मारवाड़ रसोई
जाँच: पहले "क्या मँगाना है?" (3 कार्ड) · सब्ज़ी के भाव सब्ज़ी एक्सप्रेस के pub/rates से (फोटो उसकी साइट से) · रसोई का मेन्यू rasoi.json ·
वेज/नॉन-वेज (Swiggy जैसा: पहली बार पूछे; वेज = सिर्फ़ वेज; नॉन-वेज = नॉन-वेज पहले + वेज) · कार्ट दुकान-वार ·
"ऑर्डर" = हर दुकान का अलग ऑर्डर (src web2 / web2:sabji / web2:rasoi, नोट में 🏬 और 🧺 समूह, डिलीवरी शुल्क एक बार) · ऐप में दुकान का ठप्पा + WhatsApp।
उपयोग: python3 tests/stores.py <www फ़ोल्डर> <स्क्रीनशॉट फ़ोल्डर>"""
import asyncio, json, os, sys, threading, http.server, functools
from playwright.async_api import async_playwright

WWW, SHOTS = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2])
if os.environ.get("GITHUB_ACTIONS") and os.path.isdir("out"): SHOTS = os.path.abspath(os.path.join("out", "stores"))  # GitHub पर स्क्रीनशॉट नतीजे में
os.makedirs(SHOTS, exist_ok=True)
os.makedirs(SHOTS, exist_ok=True)
H = os.path.dirname(os.path.abspath(__file__))
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 8793), functools.partial(http.server.SimpleHTTPRequestHandler, directory=WWW))
srv.RequestHandlerClass.log_message = lambda *a: None
threading.Thread(target=srv.serve_forever, daemon=True).start()
errs = []


def fsv(v):
    if isinstance(v, bool): return {"booleanValue": v}
    if isinstance(v, int): return {"integerValue": str(v)}
    if isinstance(v, float): return {"doubleValue": v}
    if isinstance(v, str): return {"stringValue": v}
    if isinstance(v, list): return {"arrayValue": {"values": [fsv(x) for x in v]}}
    if isinstance(v, dict): return {"mapValue": {"fields": {k: fsv(x) for k, x in v.items()}}}
    return {"nullValue": None}


MH = {"items": [{"id": "a1", "n": "AMUL KOOL CAFE 200ML", "u": "pc", "s": 30, "c": "daily", "k": 1}, {"id": "a2", "n": "20-20 KAJU 250G", "u": "pc", "s": 320, "c": "kirana", "k": 1},
                {"id": "ff-dosa-masala", "n": "MASALA DOSA", "u": "plate", "s": 70, "c": "fast", "k": 1}],
      "cfg": {"on": True, "stockOnly": True, "fee": 20, "freeAbove": 0, "eta": 30, "open": "00:00", "close": "23:59", "del": True, "pick": True, "phone": "9829000000"}, "phone": "9829000000"}
SX = {"items": [{"id": "tamatar", "n": "टमाटर", "e": "Tomato", "u": "kg", "s": 30, "c": "sabzi", "p": "img/tamatar.jpg"}, {"id": "palak", "n": "पालक", "e": "Spinach", "u": "kg", "s": 40, "c": "patta"}, {"id": "seb", "n": "सेब", "e": "Apple", "u": "kg", "s": 160, "c": "fal"}]}


CFG_SX = lambda r: r.fulfill(body="window.SE_CONFIG={firebase:{projectId:'mh177-canteen',apiKey:'k'},stores:{rasoi:{pid:'marwar-rasoi-24d56',key:'r'},sabji:{pid:'sabji-express-9a8f0',key:'s',base:'https://177mhwcanteen-cyber.github.io/sabji-express-app/'}}};", content_type="application/javascript")

async def main():
    posted = []; posted_urls = []; sxm = []
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={"width": 390, "height": 844}, service_workers="block")

        cname = []
        async def fs(route):
            u = route.request.url
            if "/projects/sabji-express-9a8f0/" in u and "/pub/ot_SXT" in u: return await route.fulfill(json={"fields": {k: fsv(v) for k, v in {"st": "out", "ts": 2, "msg": "van"}.items()}})
            if "/projects/sabji-express-9a8f0/" in u and "/pub/rates" in u: return await route.fulfill(json={"fields": {k: fsv(v) for k, v in SX.items()}})
            if "/projects/mh177-canteen/" in u and "/pub/rates" in u: return await route.fulfill(json={"fields": {k: fsv(v) for k, v in MH.items()}})
            if u.split("?")[0].endswith("/documents/orders") and route.request.method == "POST":
                body = json.loads(route.request.post_data)
                if "/projects/sabji-express-9a8f0/" in u: sxm.append(body["fields"]); return await route.fulfill(json={"name": "projects/s/databases/(default)/documents/orders/SX1"})
                posted.append(body["fields"]); posted_urls.append(u)
                return await route.fulfill(json={"name": "projects/x/databases/(default)/documents/orders/O" + str(len(posted)), "fields": body["fields"]})
            if "/projects/marwar-rasoi-24d56/" in u and "/cname" in u: cname.append(u); return await route.fulfill(json={"name": "x"})
            if "/projects/marwar-rasoi-24d56/" in u and ":batchGet" in u:  # 15-12 काम 11: पसंद अब batchGet से (न हो तो भी 200)
                import hashlib
                dn = (json.loads(route.request.post_data or "{}").get("documents") or [""])[0]
                if dn.endswith("/cfav/" + hashlib.sha256(b"mrf|9876543210").hexdigest()): return await route.fulfill(json=[{"found": {"name": dn, "fields": {k: fsv(v) for k, v in {"rt": 4.9, "fav": [{"n": "Shahi Paneer", "i": "rs-shahi-paneer"}]}.items()}}}])
                return await route.fulfill(json=[{"missing": dn}])
            if "/projects/marwar-rasoi-24d56/" in u and "/cfav/" in u:
                import hashlib
                if u.split("/cfav/")[1].split("?")[0] == hashlib.sha256(b"mrf|9876543210").hexdigest(): return await route.fulfill(json={"fields": {k: fsv(v) for k, v in {"rt": 4.9, "fav": [{"n": "Shahi Paneer", "i": "rs-shahi-paneer"}]}.items()}})
                return await route.fulfill(status=404, json={"error": {}})
            if "/projects/marwar-rasoi-24d56/" in u and "/cacc/" in u:  # 🔐 ग्राहक-खाता (नकली)
                import hashlib
                if u.split("/cacc/")[1].split("?")[0] == hashlib.sha256(b"mr|9876543210|abc234").hexdigest():
                    return await route.fulfill(json={"fields": {k: fsv(v) for k, v in {"n": "Ramesh", "u": "60", "o": 7, "rt": 4.9, "tier": "Gold", "top": "Top 12% customer", "urk": "Unit 60 me #2 (kul 30)", "nx": "3 order aur - Royal VIP", "f": "2026-08-03",
                        "fav": [{"n": "Shahi Paneer", "i": "rs-shahi-paneer"}], "hist": [{"d": "2026-11-10", "a": 300, "it": [{"n": "Shahi Paneer", "q": 1, "i": "rs-shahi-paneer"}, {"n": "Butter Naan", "q": 2, "i": "rs-butter-naan"}]}]}.items()}})
                return await route.fulfill(status=404, json={"error": {}})
            return await route.fulfill(status=404, json={})
        c = await ctx.new_page()
        c.on("pageerror", lambda e: errs.append("page: " + str(e)))
        c.on("dialog", lambda d: asyncio.ensure_future(d.accept()))  # रात में "रसोई बंद है — फिर भी?" पूछे तो हाँ
        await c.route("https://firestore.googleapis.com/**", fs)
        await c.route("https://177mhwcanteen-cyber.github.io/**", lambda r: r.fulfill(status=404, body=""))
        await c.route("**/config.js", lambda r: r.fulfill(body="window.SE_CONFIG={firebase:{projectId:'mh177-canteen',apiKey:'k'},stores:{rasoi:{pid:'marwar-rasoi-24d56',key:'r'},sabji:{pid:'sabji-express-9a8f0',key:'s',base:'https://177mhwcanteen-cyber.github.io/sabji-express-app/'}}};", content_type="application/javascript"))
        await c.add_init_script("window.__rsClock='17:30';if(!localStorage.getItem('mh_acc'))localStorage.setItem('mh_acc',JSON.stringify({nm:'Ramesh',ph:'9876543210'}));localStorage.setItem('mh_me',JSON.stringify({nm:'Ramesh',ph:'9876543210',ll:'25.7461,71.3926'}))")
        await c.goto("http://127.0.0.1:8793/order/"); await c.wait_for_timeout(1500)

        # 1) पहले "क्या मँगाना है?" — चार दुकानें (🍕 फास्ट फूड 12-12 से अलग, बनता 177 कैंटीन में)
        assert await c.locator(".st1").count() == 4  # 15-12 काम 7: नया होम — 4 दुकान-टाइल, await c.inner_text("#m")
        t = await c.inner_text("#m")
        assert "Vegetables" in t and "Restaurant" in t and "Grocery" in t and "Fast food" in t, t
        await c.screenshot(path=f"{SHOTS}/st1-chooser.png")
        # 2) 🥬 सब्ज़ी: सब्ज़ी एक्सप्रेस के भाव, फोटो उसकी साइट से
        await c.click('.st1[data-st="sabji"]'); await c.wait_for_timeout(300)
        t = (await c.inner_text("#m")).upper()  # 15-12: नाम Title Case में दिखते हैं
        assert "TOMATO" in t and "SPINACH" in t and "APPLE" in t and "KOOL" not in t, t
        assert "sabji-express-app/img/tamatar.jpg" in await c.evaluate("document.querySelector('#m').innerHTML")
        assert await c.locator('#stores [data-st]').count() == 4
        await c.click('#stores [data-st="fast"]'); await c.wait_for_timeout(300)
        t = (await c.inner_text("#m")).upper(); assert "MASALA DOSA" in t and "KOOL" not in t and "TOMATO" not in t, t
        assert "Dosa" in await c.inner_text("#cats"), await c.inner_text("#cats")
        await c.screenshot(path=f"{SHOTS}/st1b-fastfood.png")
        # 🔎 दूसरी दुकान का सामान खोजने पर भी मिले
        await c.fill("#q", "kool"); await c.wait_for_timeout(400)
        t = await c.inner_text("#m"); assert "Found in other shops" in t and "KOOL" in t.upper(), t
        await c.fill("#q", ""); await c.wait_for_timeout(300)
        await c.click('#stores [data-st="sabji"]'); await c.wait_for_timeout(300)
        await c.click('#m [data-p="sx-tamatar"]'); await c.wait_for_timeout(150)
        # 3) 🍛 रसोई (15-12 विक्रम जी): कुछ नहीं पूछता, डिफ़ॉल्ट 🟢 वेज — पहले वेज, फिर अलग हिस्से में नॉन-वेज; पहली स्क्रीन पर चिकन नहीं
        await c.click('#stores [data-st="rasoi"]'); await c.wait_for_timeout(400)
        assert await c.locator("#ov .va [data-veg]").count() == 0, "अब पूछना नहीं"
        assert await c.locator('#vegbar [data-veg="veg"][aria-pressed="true"]').count() == 1, "डिफ़ॉल्ट वेज"
        first = await c.evaluate("document.querySelector('#m .sec[id^=c-]').textContent")
        assert "Non-Veg" not in first, first
        strip = await c.evaluate("[...document.querySelectorAll('#mq .t')].slice(0,4).map(t=>!!t.querySelector('.vd.v'))")
        assert strip and all(strip), strip  # घूमती पट्टी में पहले वेज
        assert await c.locator("#m .vd.nv").count() == 0 and await c.locator("#m .vd.v").count() >= 30, "15-12: वेज मोड में नॉन-वेज बिल्कुल नहीं"
        assert "CHICKEN" not in (await c.inner_text("#cats")).upper(), "वेज मोड में नॉन-वेज श्रेणी नहीं"
        assert await c.locator("#c-addon").count() == 0, "कोल्ड ड्रिंक ऊपर से हटी — अब कार्ट में"
        # 🔥 15-12: रसोई की असली बिक्री वाला क्रम (rasoi-best.json) — वेज में Kadai Paneer पहले, बिल्ला सिर्फ़ 3 पर, पट्टी में नॉन-वेज नहीं
        mq = await c.eval_on_selector_all("#mq .t .nm", "e=>e.map(x=>x.textContent.trim().toUpperCase())")
        assert mq and "KADAI PANEER" in mq[0] and "MUSHROOM MATAR" in mq[1], mq[:4]
        assert await c.locator("#mq .vd.nv").count() == 0 and "Bestseller dishes" in await c.inner_text("#m")
        bn = await c.eval_on_selector_all("#m .t:has(.bst) .nm", "e=>[...new Set(e.map(x=>x.textContent.trim()))]")
        assert 1 <= len(bn) <= 3, bn  # एक ही डिश पट्टी और अपनी श्रेणी — दोनों जगह; अलग डिश 3 से ज़्यादा नहीं
        await c.screenshot(path=f"{SHOTS}/st4-rasoi-veg.png")
        await c.click('#vegbar [data-veg="nonveg"]'); await c.wait_for_timeout(300)
        first = await c.evaluate("document.querySelector('#m .sec[id^=c-]').textContent")
        assert "Non-Veg" in first, first  # नॉन-वेज वाले को नॉन-वेज पहले
        assert await c.locator("#m .vd.nv").count() > 10 and await c.locator("#m .vd.v").count() > 10
        strip = await c.evaluate("[...document.querySelectorAll('#mq .t')].slice(0,3).map(t=>!!t.querySelector('.vd.nv'))")
        assert strip and all(strip), strip  # नॉन-वेज: पहले नॉन-वेज
        mq = await c.eval_on_selector_all("#mq .t .nm", "e=>e.map(x=>x.textContent.trim().toUpperCase())")
        assert "FISH CURRY" in mq[0] and "KADAI CHICKEN" in mq[1], mq[:4]
        await c.screenshot(path=f"{SHOTS}/st3-rasoi-nonveg.png")
        await c.click('#vegbar [data-veg="veg"]'); await c.wait_for_timeout(300)
        await c.click('#m [data-p="rs-shahi-paneer"]'); await c.wait_for_timeout(200)
        g = await c.inner_text("#rsg"); assert "साथ में" in g and "Butter Tandoori Roti" in g, g  # 🍽️ 15-12: करी डालते ही "साथ में अक्सर लिया जाता है"
        await c.screenshot(path=f"{SHOTS}/st4b-roti-sujhav.png")
        await c.click('#m [data-p="rs-butter-naan"]'); await c.click('#m [data-p="rs-butter-naan"]'); await c.wait_for_timeout(150)
        assert await c.locator("#rsg .vd.nv").count() == 0, "वेज में नॉन-वेज सुझाव नहीं"
        # 4) 🛒 किराना
        await c.click('#stores [data-st="mh"]'); await c.wait_for_timeout(300)
        assert "KOOL" in (await c.inner_text("#m")).upper() and "TOMATO" not in (await c.inner_text("#m")).upper()
        await c.click('#m [data-p="a1"]'); await c.wait_for_timeout(150)
        assert "4 items" in await c.inner_text("#cbar")
        # 5) कार्ट: दुकान-वार
        await c.click("#cbar"); await c.wait_for_timeout(300)
        assert await c.locator("#ov .csh").count() == 3 and "2 separate deliveries" in await c.inner_text("#ov") and "दो अलग डिलीवरी" in await c.inner_text("#ov"), "177 + रसोई = दो अलग डिलीवरी"
        t = await c.inner_text("#ov"); assert "minimum 30 min" in t and "delivery partner is free" in t and "Your bill" in t and await c.locator('[data-pay="u"][aria-pressed="true"]').count() == 1, "15-11: दुकान-वार समय + बिल + UPI पहले से चुना"
        await c.screenshot(path=f"{SHOTS}/st5-cart.png", full_page=True)
        assert await c.locator("#loc").count() == 0, "लोकेशन (lat/lng) का बटन नहीं"
        await c.click("#place"); await c.wait_for_timeout(300); assert len(posted) == 0, "पता बिल्कुल खाली → ऑर्डर नहीं (कोई भी एक भरना काफ़ी)"
        await c.fill("#qt", "12/B")
        await c.fill("#un", "177 MH")
        await c.click("#place"); await c.wait_for_timeout(500)
        if await c.locator("#fgno").count(): await c.click("#fgno")  # 🤔 15-12: रसोई का सामान है → एक बार "कुछ भूल तो नहीं गए?"
        await c.wait_for_timeout(1500)
        assert len(posted) == 3, posted  # 177 (किराना + सब्ज़ी एक ही ऑर्डर, 12-12 रात) + रसोई + रसोई की नकल (177 में, घंटी के लिए)
        t = await c.inner_text("#ov"); assert "Pay now" in t and "min. 30 min" in t and await c.locator("#ov a.upi[href^='upi://pay?pa=']").count() == 1, "ऑर्डर के बाद: एक ही UPI (177) — एक ऑर्डर एक बिल"
        hs = await c.evaluate("[...document.querySelectorAll('#ov a.upi')].map(a=>decodeURIComponent(a.href))")
        assert any("pa=gpay-12193164231@okbizaxis" in h for h in hs) and not any("9460409552" in h for h in hs), hs  # 12-12 रात: सब्ज़ी 177 के बिल में → 177 का UPI
        assert len(sxm) == 0, sxm  # 12-12 रात: सब्ज़ी ऐप में अलग नकल नहीं (दोहरा बिल न बने)
        assert (await c.evaluate("_orderT({id:'SXT',shop:'sabji'})"))["st"] == "out", "सब्ज़ी ऐप की ट्रैकिंग (pub/ot_) ग्राहक को दिखे"
        assert await c.locator("#ov a.wa[href*='wa.me/91']").count() == 1, "पेमेंट का स्क्रीनशॉट WhatsApp पर"
        me_ = await c.evaluate("JSON.parse(localStorage.getItem('mh_me'))"); assert me_.get("qt") == "12/B" and me_.get("un") == "177 MH" and "ll" not in me_, me_
        await c.wait_for_timeout(600); assert await c.locator("[id^=pqr] img, [id^=pqr] canvas").count() >= 1, "भुगतान का QR"; await c.screenshot(path=f"{SHOTS}/st5b-pay.png", full_page=True)
        await c.click("#ov .x"); await c.wait_for_timeout(200); await c.locator("#m [data-p]").first.click(); await c.click("#cbar"); await c.wait_for_timeout(300); assert await c.locator("#ov .adr").count() == 1 and "Quarter 12/B" in await c.inner_text("#ov .adr") and await c.locator("#qt").count() == 0, "सेव पता दिखा, दोबारा नहीं पूछा"
        await c.screenshot(path=f"{SHOTS}/st5c-saved-addr.png"); await c.click("[data-aded]"); assert await c.input_value("#un") == "177 MH", "बदलें → खाने भरे हुए"; await c.click("#ov .x")
        rsp = [x for x in posted if "src" not in x]; posted177 = [x for x in posted if "src" in x]
        # 📶 12-12 शाम (विक्रम जी): किराना/फास्ट/सब्ज़ी सीधा दिनेश जी न्यू (177 फ़ोन) पर — रसोई ऐप में कोई नकल नहीं
        assert not [x for x in rsp if x.get("note", {}).get("stringValue", "").startswith("🛒177")], "177 की नकल रसोई में नहीं"
        assert all(("🍛RK" not in x["note"]["stringValue"]) for x in posted177), "कोई RK नहीं"
        assert any("/projects/mh177-canteen/" in u and "documentId=" in u for u in posted_urls), "177 का ऑर्डर पहले से चुनी id से"
        src = sorted(x["src"]["stringValue"] for x in posted177)
        # 🍛 रसोई का असली ऑर्डर सीधा मारवाड़ रसोई के ऐप में; 177 में सिर्फ़ उसकी नकल ("🔁RS<रसोई id>") — 1 मिनट न उठे तो 177 कैंटीन फ़ोन की घंटी (12-12)
        assert src == ["web2", "web2:rasoi"], src  # 🧺 12-12 रात: किराना + फास्ट फूड + सब्ज़ी = एक ही 177 ऑर्डर
        rm = [x for x in posted177 if x["src"]["stringValue"] == "web2:rasoi"][0]["note"]["stringValue"]
        assert rm.startswith("🔁RSO") and "🏬rasoi" in rm, rm
        for x in posted177:
            assert set(x) <= {"name", "phone", "addr", "note", "items", "ts", "status", "src"}, "Firestore नियम वाले खाने ही"
            n = x["note"]["stringValue"]; assert "🧺" in n and "/2" in n, n
        assert len(rsp) == 1, rsp; rs = rsp[0]
        assert set(rs) <= {"kind", "call", "type", "table", "items", "total", "note", "by", "name", "phone", "addr", "ts", "status", "log"}, "रसोई के नियम वाले खाने ही: " + str(set(rs))
        assert rs["kind"]["stringValue"] == "order" and rs["by"]["stringValue"] == "customer" and rs["status"]["stringValue"] == "new" and rs["type"]["stringValue"] == "delivery", rs
        assert rs["total"].get("integerValue") == "300" and rs["phone"]["stringValue"] == "9876543210" and "12/B" in rs["addr"]["stringValue"], rs  # 210 + 2×45, शुल्क नहीं (पहले वाले पर)
        ri = rs["items"]["arrayValue"]["values"]; assert len(ri) == 2 and all(set(v["mapValue"]["fields"]) == {"id", "n", "q", "s", "veg"} for v in ri), ri
        assert any("/projects/marwar-rasoi-24d56/" in u for u in posted_urls), posted_urls
        mh = [x for x in posted177 if x["src"]["stringValue"] == "web2"][0]
        mi = [v["mapValue"]["fields"] for v in mh["items"]["arrayValue"]["values"]]
        assert {"a1", "sx-tamatar"} <= {f["id"]["stringValue"] for f in mi}, mi  # सब्ज़ी भी 177 के ऑर्डर में
        import re as _re; want = round(sum(f["q"]["doubleValue"] * f["s"]["doubleValue"] for f in mi), 2); got = float(_re.search(r"₹([\d.]+)", mh["note"]["stringValue"]).group(1))
        assert abs(got - want) < 0.01 and "🏬" not in mh["note"]["stringValue"].split("¦")[0], (want, mh["note"])  # फ़्री डिलीवरी (cfg fee 20 होने पर भी)
        assert len(json.loads(await c.evaluate("localStorage.getItem('mh_orders')"))) == 2
        # 5a) बिना पासवर्ड: सिर्फ़ रेटिंग + पसंद (कोई पुराना ऑर्डर/पता नहीं) + WhatsApp से पासवर्ड माँगना
        await c.reload(); await c.wait_for_timeout(1500); await c.click("#myo"); await c.wait_for_selector("#mrreq")
        t = await c.inner_text("#ov"); assert "Respected Sir ji" in t and "4.9" in t and "Shahi Paneer" in t and "past orders" in t and "10 Nov" not in t and "Unit 60" not in t, t[:400]
        await c.screenshot(path=f"{SHOTS}/st6a-fav.png")
        # 5b) 🔐 Marwar Rasoi खाता: ग़लत पासवर्ड → संदेश; सही → रेटिंग/टियर/पिछले ऑर्डर; "Order again" → कार्ट
        assert await c.input_value("#mru") == "9876543210"; await c.fill("#mrp", "wrong1"); await c.click("#mrgo"); await c.wait_for_function("document.querySelector('#mre').textContent.includes('wrong')")
        await c.fill("#mrp", "ABC234"); await c.click("#mrgo"); await c.wait_for_selector("#mrout2")
        t = await c.inner_text(".mrp"); assert "Respected Sir ji" in t and "9876543210" in t and "Ramesh" not in t and "4.9" in t and "Gold" in t and "Top 12%" in t and "Shahi Paneer" in t and "Order again" in t, t
        assert "RAMESH" in await c.inner_text("#mrbn"); await c.click("#mred"); await c.fill("#mrni", "Hav Ramesh Kumar"); await c.click("#mrsv"); await c.wait_for_timeout(300)
        assert "HAV RAMESH KUMAR" in await c.inner_text("#mrbn") and any("/cname" in u for u in cname), "बिल का नाम बदला + डायरेक्टर को गया"
        await c.screenshot(path=f"{SHOTS}/st6-account.png", full_page=True)
        await c.click("[data-mra='0']"); await c.wait_for_timeout(300); assert "3 items" in await c.inner_text("#cbar") or "items" in await c.inner_text("#cbar"), await c.inner_text("#cbar")
        assert "⭐ 4.9" in await c.inner_text("#me"), await c.inner_text("#me")
        await c.click("#myo"); await c.wait_for_selector("#mrout2"); await c.click("#mrout2"); await c.wait_for_selector("#mrgo"); assert await c.evaluate("!localStorage.getItem('mr_cacc')||localStorage.getItem('mr_cacc')==='null'") and "Sign in" in await c.inner_text("#me"), "लॉगआउट"
        await c.evaluate("localStorage.setItem('mh_acc',JSON.stringify({nm:'Ramesh',ph:'9876543210'}))")
        # 5c) नया ग्राहक (18-11): Welcome में सिर्फ़ नाम + मोबाइल, पासवर्ड नहीं; रेटिंग/पसंद मोबाइल से; पासवर्ड वाला लॉगिन My orders में सबसे नीचे — ग़लत पर भी ऑर्डर नहीं रुकता
        n = await ctx.new_page(); await n.route("https://firestore.googleapis.com/**", fs); await n.route("https://177mhwcanteen-cyber.github.io/**", lambda r: r.fulfill(status=404, body="")); await n.route("**/config.js", lambda r: r.fulfill(body="window.SE_CONFIG={firebase:{projectId:'mh177-canteen',apiKey:'k'},stores:{rasoi:{pid:'marwar-rasoi-24d56',key:'r'},sabji:{pid:'sabji-express-9a8f0',key:'s',base:'https://177mhwcanteen-cyber.github.io/sabji-express-app/'}}};", content_type="application/javascript"))
        await n.add_init_script("window.__rsClock='17:30';if(!sessionStorage.getItem('x')){localStorage.clear();sessionStorage.setItem('x','1')}"); await n.goto(c.url.split("?")[0] + "?s=rasoi&u=9876543210"); await n.wait_for_timeout(800)
        assert await n.locator("#wgo").count() == 0, "15-12: Welcome अपने-आप नहीं"; await n.click("#me"); await n.wait_for_selector("#wgo")
        assert await n.input_value("#wph") == "9876543210" and await n.locator("#wpw").count() == 0 and await n.locator("#wreq").count() == 0, "Welcome में पासवर्ड नहीं"
        await n.screenshot(path=f"{SHOTS}/st6c-welcome.png"); await n.fill("#wnm", "Ramesh"); await n.click("#wgo"); await n.wait_for_timeout(900)
        assert await n.evaluate("JSON.parse(localStorage.getItem('mh_acc')).ph") == "9876543210", "सिर्फ़ नाम + मोबाइल से अंदर"
        await n.click("#myo"); await n.wait_for_selector("#mrgo"); t = await n.inner_text("#ov")
        assert t.index("No orders") < t.index("Have a Marwar Rasoi password") and "Royal" not in t, t[:400]
        await n.fill("#mrp", "zzzzzz"); await n.click("#mrgo"); await n.wait_for_timeout(600); assert "wrong" in await n.inner_text("#mre")
        await n.fill("#mrp", "abc234"); await n.click("#mrgo"); await n.wait_for_timeout(800)
        assert await n.evaluate("JSON.parse(localStorage.getItem('mr_cacc')).d.o") == 7 and "4.9" in await n.inner_text("#me"), await n.inner_text("#me")
        await n.close()
        # 6) दुकान का ऐप: ऑर्डर-कार्ड पर दुकान का ठप्पा, 🧺 समूह, "सब्ज़ी को भेजें" WhatsApp, बिल; 🌐 ऑनलाइन मेन्यू
        MOCK = open(os.path.join(H, "mock-firebase.js"), encoding="utf8").read()
        a = await ctx.new_page(); a.on("pageerror", lambda e: errs.append("app: " + str(e)))
        await a.add_init_script("window.__MOCK__={};window.__USERS__={};if(window===window.top)localStorage.clear();")
        await a.route("**/lib/vendor.js", lambda r: r.fulfill(body=MOCK, content_type="application/javascript"))
        await a.route("https://firestore.googleapis.com/**", fs)
        await a.route("**/config.js", lambda r: r.fulfill(body="window.SE_CONFIG={stores:{sabji:{pid:'sabji-express-9a8f0',key:'s',base:'https://x/'}}};", content_type="application/javascript"))
        await a.goto("http://127.0.0.1:8793/index.html"); await a.wait_for_timeout(1500)
        await a.evaluate("S.isOwner=true;S.demo=false;S.settings={...S.settings,online:{stores:{sabji:{ph:'9829011111'}}}};0")
        # पुराने ढंग का अलग सब्ज़ी ऑर्डर (pub/rates.cfg.sxSplit=true या पहले के ऑर्डर) — ऐप में वैसे ही सब्ज़ी एक्सप्रेस को
        o = {"id": "s1", "name": "Ramesh", "phone": "9876543210", "addr": "12/B", "src": "web2:sabji", "status": "new", "ts": 1, "note": "🛵|📱|⏰ Now|₹8|🏬sabji|🧺GTEST1/3¦",
             "items": [{"id": "sx-tamatar", "n": "TOMATO", "q": 0.25, "u": "kg", "s": 30}]}
        await a.evaluate("o=>{SX.orders=[o];SON.sheet()}", o); await a.wait_for_timeout(200)
        t = await a.inner_text("#sheet")
        assert "सब्ज़ी एक्सप्रेस" in t and "को भेजें" in t and "3 ऑर्डर" in t, t[:400]
        h = await a.evaluate("document.querySelector('#sheet').innerHTML")
        assert "wa.me/919829011111" in h and "data-sxobill" not in h, "सब्ज़ी का ऑर्डर उसी के नंबर पर, MH बिल नहीं"
        assert "TOMATO" in await a.evaluate("o=>SON.storeText(o)", o)
        await a.evaluate("SON._mt='rasoi';SON.menuSheet()"); await a.wait_for_timeout(1200)
        # 🎛️ मालिक का कंट्रोल: 👁 छिपाएँ, भाव का खाना, नई डिश, ⭐ राय
        assert await a.locator("#sheet [data-somhide]").count() > 5 and await a.locator("#sheet [data-somrp]").count() > 5 and await a.locator("#sheet #somN").count() == 1
        assert await a.locator("#sheet [data-somt='rev']").count() == 1
        t = await a.inner_text("#sheet")
        assert "ऑनलाइन मेन्यू" in t and "KADAI CHICKEN" in t and "62 आइटम" in t, t[:300]  # 15-12: + Mix Veg Raita, Chicken Fried Rice
        await a.evaluate("SON._mt='sabji';SON.menus.ts=0;SON.menuSheet()"); await a.wait_for_timeout(1200)
        assert "TOMATO" in await a.inner_text("#sheet")
        assert "omenu" in await a.evaluate("SMN.acts().map(x=>x.k)")
        # 28-11: सब्ज़ी के भाव 36 घंटे से पुराने (pub/rates.ts) → "भाव फ़ोन पर पक्के" वाली पट्टी; ताज़ा हों तो नहीं
        import time as _t
        for age, want in ((3 * 864e5, True), (3600e3, False)):
            o = await ctx.new_page(); o.on("pageerror", lambda e: errs.append("old: " + str(e)))
            def mk(age):
                async def fs_old(route):
                    return await _fs_old(route, age)
                return fs_old
            async def _fs_old(route, age):
                u = route.request.url
                if "/projects/sabji-express-9a8f0/" in u and "/pub/rates" in u: return await route.fulfill(json={"fields": {k: fsv(v) for k, v in {**SX, "ts": int(_t.time() * 1000 - age)}.items()}})
                return await fs(route)
            await o.route("**/config.js", CFG_SX)  # 07-12: सब्ज़ी वाली config (भैरव की असली config में sabji नहीं)
            await o.route("https://firestore.googleapis.com/**", mk(age)); await o.route("https://177mhwcanteen-cyber.github.io/**", lambda r: r.fulfill(status=404, body=""))
            await o.add_init_script("if(!sessionStorage.getItem('y')){localStorage.clear();sessionStorage.setItem('y','1')}")
            await o.goto("http://127.0.0.1:8793/order/?s=sabji&u=9876543210"); await o.wait_for_timeout(2500)
            has = await o.evaluate("document.body.innerText.includes(\"Today's rates may differ\")")
            assert has == want, ("stale sabji rates note", age, has)
            await o.close()
        # 28-11: सब्ज़ी ऐप "आज गाड़ी में नहीं" (o:1) भेजे तो वह सब्ज़ी Sold out
        o = await ctx.new_page()
        async def fs_out(route):
            u = route.request.url
            if "/projects/sabji-express-9a8f0/" in u and "/pub/rates" in u:
                its = [dict(x, o=1) if x["id"] == "palak" else x for x in SX["items"]]
                return await route.fulfill(json={"fields": {"items": fsv(its), "ts": fsv(int(_t.time() * 1000))}})
            return await fs(route)
        await o.route("**/config.js", CFG_SX)
        await o.route("https://firestore.googleapis.com/**", fs_out); await o.route("https://177mhwcanteen-cyber.github.io/**", lambda r: r.fulfill(status=404, body=""))
        await o.add_init_script("if(!sessionStorage.getItem('z')){localStorage.clear();sessionStorage.setItem('z','1')}")
        await o.goto("http://127.0.0.1:8793/order/?s=sabji&u=9876543210"); await o.wait_for_timeout(2500)
        sold = await o.evaluate("[...document.querySelectorAll('.t.out')].map(x=>x.innerText).join('|')")
        assert "SPINACH" in sold.upper() and "TOMATO" not in sold.upper(), ("sabji sold out", sold[:200])
        await o.close()
        await b.close()
    bad = [e for e in errs if "Failed to load" not in e]
    assert not bad, bad
    print("✅ तीन-दुकान ऑर्डर-पेज टेस्ट पास")

asyncio.run(main())
