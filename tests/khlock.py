"""🔒 ख़रीद-बही निजी रिपो में + ऐप तक ताले में (14-12-2026, विक्रम जी: "हाँ, ले जाओ"):
scripts/kharid_lock.py → web/data/kharid/kh.vbe.json (मालिक की चाबी) + खाली ठूँठ bhav/sup.json; फ़ोन पर सिर्फ़ मालिक खोले (SPC.khAll),
साथी को कोई भाव/सप्लायर नहीं; दूसरी संस्था का ताला नहीं खुलता; org-guard ठूँठ में खुला भाव पकड़े।
उपयोग: python3 tests/khlock.py <www फ़ोल्डर> <स्क्रीनशॉट फ़ोल्डर>"""
import asyncio, base64, json, os, shutil, subprocess, sys, tempfile, threading, http.server, functools
from playwright.async_api import async_playwright
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import rsa

WWW, SHOTS = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2])
os.makedirs(SHOTS, exist_ok=True)
H = os.path.dirname(os.path.abspath(__file__)); R = os.path.abspath(os.path.join(H, ".."))
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 8799), functools.partial(http.server.SimpleHTTPRequestHandler, directory=WWW))
srv.RequestHandlerClass.log_message = lambda *a: None
threading.Thread(target=srv.serve_forever, daemon=True).start()
MOCK = open(os.path.join(H, "mock-firebase.js"), encoding="utf8").read() + "\n" + open(os.path.join(R, "node_modules/jsbarcode/dist/JsBarcode.all.min.js"), encoding="utf8").read()
errs = []
b64 = lambda x: base64.b64encode(x).decode()
KEY = rsa.generate_private_key(public_exponent=65537, key_size=2048)
PUB = b64(KEY.public_key().public_bytes(serialization.Encoding.DER, serialization.PublicFormat.SubjectPublicKeyInfo))
PRIV = b64(KEY.private_bytes(serialization.Encoding.DER, serialization.PrivateFormat.PKCS8, serialization.NoEncryption()))
KID = "otest1"


def cli():
    """बही (निजी रिपो की नकल) → ताला; ऐप की नकल में खुला कुछ नहीं"""
    T = tempfile.mkdtemp(); APP = os.path.join(T, "app"); HS = os.path.join(T, "mh177-hisab"); B = os.path.join(HS, "kharid-bahi", "data")
    for d in ("bills", "fp"): os.makedirs(os.path.join(B, d))
    os.makedirs(os.path.join(APP, "web", "data", "kharid"))
    open(os.path.join(APP, "web", "config.js"), "w").write('window.SE_CONFIG={org:"mh177",firebase:{projectId:"mh177-canteen",apiKey:"x"}}')
    json.dump({"_org": "mh177", "v": 1, "items": {"old": {"c": 9}}}, open(os.path.join(APP, "web/data/kharid/bhav.json"), "w"))
    bill = {"sup": "RAMESH SALES", "no": "A1", "date": "2026-12-10", "total": 480, "pay": "नकद",
            "lines": [{"nm": "CADBURY 10", "qty": 2, "u": "box", "rate": 240, "pp": 24, "iid": "g-cad", "bc": "8901233000000"}]}
    json.dump(bill, open(os.path.join(B, "bills", "a1.json"), "w"), ensure_ascii=False)
    json.dump({"version": 1, "items": [{"id": "p1", "bill": "PARLE G", "lastPur": 8.5, "barcodes": [{"code": "111"}], "old": [{"row": 4, "old": "PARLE", "mrp": 10, "sale": 10, "pur": 8.2}]}, {"id": "p2", "bill": "X", "lastPur": "", "barcodes": [], "flags": ["खरीद ₹96 > बिक्री ₹90", "नाम अलग"]}]},
              open(os.path.join(APP, "web", "pehchan.json"), "w"), ensure_ascii=False)
    # 🔒 14-12: खेप / migrate / भैरव-पहचान के खुले ख़रीद हिस्से
    ID = os.path.join(APP, "web", "data", "items"); os.makedirs(ID)
    pk = {"app": "mh177-pack", "org": "mh177", "v": 5, "id": "S-T1", "note": "13-12 साथी: CADBURY (रमेश cost 24 + 30)", "companies": [{"id": "c-cad", "name": "CADBURY", "dist": "ख़रीद: RAMESH (बिल A1)", "phone": "1800"}], "items": [{"id": "g-cad", "name": "CADBURY", "sale": 30, "cost": 24, "bill": "RAMESH A1", "upd": {"cost": {"from": [0], "to": 25}}}, {"id": "g-x", "name": "X", "sale": 5}]}
    open(os.path.join(ID, "S-T1.json"), "w").write(json.dumps(pk, ensure_ascii=False, indent=1))
    json.dump({"app": "mh177-packs", "org": "mh177", "v": 5, "packs": [{"id": "S-T1", "n": 2, "sha": "old", "date": "2026-12-14"}]}, open(os.path.join(ID, "index.json"), "w"), indent=1)
    mg = {"_org": "mh177", "items": {"m1": {"name": "M1", "sale": 9, "cost": 7.5, "supplier": "KINJAL", "src": "KINJAL बिल SH-09508/26-27 (30-10-2026)"}}, "purchases": {"pu1": {"supName": "KINJAL", "total": 100}},
          "suppliers": {"s-k": {"name": "KINJAL"}}, "_upd": {"items": {"m1": {"cost": {"from": 7, "to": 7.5}, "sale": {"from": 8, "to": 9}}}}}
    open(os.path.join(APP, "web", "migrate.json"), "w").write(json.dumps(mg, ensure_ascii=False, indent=1))
    os.makedirs(os.path.join(APP, "web", "data", "pehchan"))
    json.dump({"_org": "pehchan-mh177", "items": [{"id": "q1", "n": "Q", "pc": 11}]}, open(os.path.join(APP, "web/data/pehchan/index.json"), "w"), separators=(",", ":"))
    env = {**os.environ, "KH_APP": APP, "KH_PUB": KID + ":" + PUB}
    r = subprocess.run(["python3", os.path.join(R, "scripts/kharid_lock.py"), HS], env=env, capture_output=True, text=True)
    assert r.returncode == 0, r.stdout + r.stderr
    kd = os.path.join(APP, "web", "data", "kharid")
    lk = json.load(open(os.path.join(kd, "kh.vbe.json")))
    raw = json.dumps(lk) + open(os.path.join(kd, "bhav.json")).read() + open(os.path.join(kd, "sup.json")).read()
    assert lk["t"] == "vbe-kh" and lk["org"] == "mh177" and lk["k"][0]["kid"] == KID, lk
    assert "RAMESH" not in raw and "240" not in raw.replace(lk["ct"], "") and "g-cad" not in raw, "खुले में भाव/सप्लायर"
    assert "lastPur" not in open(os.path.join(APP, "web", "pehchan.json")).read(), "पहचान-सूची में ख़रीद भाव बचा"
    assert json.load(open(os.path.join(HS, "kharid-bahi", "app", "pehchan-kharid.json"))) == {"p1": 8.5}
    ph = json.load(open(os.path.join(APP, "web", "pehchan.json")))
    assert ph["items"][0]["old"] == [{"row": 4, "old": "PARLE", "mrp": 10, "sale": 10}], ph["items"][0]
    assert json.load(open(os.path.join(HS, "kharid-bahi", "app", "pehchan-oldpur.json"))) == {"p1": {"4": 8.2}}
    pub = open(os.path.join(ID, "S-T1.json")).read() + open(os.path.join(APP, "web", "migrate.json")).read() + open(os.path.join(APP, "web/data/pehchan/index.json")).read()
    assert "cost" not in pub and "RAMESH" not in pub and "KINJAL" not in pub and '"pc"' not in pub, ("खेप/migrate/पहचान में ख़रीद बचा", pub)
    assert json.load(open(os.path.join(APP, "web/migrate.json")))["_upd"]["items"]["m1"] == {"sale": {"from": 8, "to": 9}}, "_upd का बिक्री भाव भी हट गया"
    assert json.load(open(os.path.join(ID, "index.json")))["packs"][0]["sha"] != "old", "खेप का sha नहीं बदला"
    AP = os.path.join(HS, "kharid-bahi", "app")
    # 🔒 24-12: शब्दों में लिखा ख़रीद-ब्योरा (note, dist, src, flags) भी निजी; बाकी जानकारी वैसी ही
    tx = json.load(open(os.path.join(AP, "text-kharid.json"))); t1 = json.load(open(os.path.join(ID, "S-T1.json")))
    assert tx["packs"]["S-T1"]["note"].endswith("(रमेश cost 24 + 30)") and tx["packs"]["S-T1"]["co"]["c-cad"]["dist"].startswith("ख़रीद") and tx["migrate"]["m1"]["src"].startswith("KINJAL") and tx["pehchanFlags"]["p2"] == ["खरीद ₹96 > बिक्री ₹90"], tx
    assert "निजी" in t1["note"] and t1["companies"][0] == {"id": "c-cad", "name": "CADBURY", "phone": "1800"} and ph["items"][1]["flags"] == ["नाम अलग"], (t1, ph["items"][1])
    assert json.load(open(os.path.join(AP, "pack-kharid.json")))["S-T1"]["0"] == {"id": "g-cad", "cost": 24, "uc": {"from": [0], "to": 25}, "bill": "RAMESH A1"}
    assert json.load(open(os.path.join(AP, "migrate-kharid.json")))["purchases"]["pu1"]["total"] == 100
    assert json.load(open(os.path.join(AP, "pehchan-pc.json"))) == {"q1": 11}
    r9 = subprocess.run(["python3", os.path.join(R, "scripts/kharid_lock.py"), HS], env=env, capture_output=True, text=True)
    assert r9.returncode == 0 and json.load(open(os.path.join(AP, "pack-kharid.json")))["S-T1"]["0"]["cost"] == 24, "दूसरी बार चलाने पर निजी भाव मिट गया"
    lk = json.load(open(os.path.join(kd, "kh.vbe.json")))
    st = json.load(open(os.path.join(kd, "bhav.json")))
    assert st.get("locked") == 1 and not st["items"], st
    assert os.path.exists(os.path.join(HS, "kharid-bahi", "रजिस्टर", "खरीद-रजिस्टर.xlsx")), "रजिस्टर निजी रिपो में नहीं बना"
    assert json.load(open(os.path.join(HS, "kharid-bahi", "app", "bhav.json")))["items"]["g-cad"]["c"] == 240, "निजी भाव"
    # संस्था-पहरा: भैरव का हिसाब-रिपो 177 ऐप में नहीं
    r2 = subprocess.run(["python3", os.path.join(R, "scripts/kharid_lock.py"), os.path.join(T, "bhairav-hisab")], env=env, capture_output=True, text=True)
    assert r2.returncode != 0 and "संस्था" in (r2.stdout + r2.stderr), r2.stdout + r2.stderr
    # बही ऐप-रिपो में न हो तो bahi.py साफ़ बताए
    r3 = subprocess.run(["python3", os.path.join(R, "scripts/bahi.py"), "build"], env={**os.environ, "BAHI_ROOT": APP}, capture_output=True, text=True)
    assert r3.returncode == 2 and "निजी" in r3.stdout, r3.stdout
    # org-guard: ताला हो और ठूँठ में खुला भाव → रुके
    W = os.path.join(T, "w"); shutil.copytree(os.path.join(APP, "web"), os.path.join(W, "web")); shutil.rmtree(os.path.join(W, "web", "data", "pehchan"))  # पहचान-सूची सिर्फ़ भैरव में (यहाँ ऐप 177 की नकल)
    og = ["node", "--input-type=module", "-e", f"import {{orgGuard}} from 'file://{R}/scripts/org-guard.mjs';orgGuard(process.argv[1])", W]
    genv = {**os.environ, "GITHUB_REPOSITORY": ""}
    ok = subprocess.run(og, capture_output=True, text=True, env=genv)
    json.dump({"_org": "mh177", "items": {"x": {"c": 1}}}, open(os.path.join(W, "web/data/kharid/sup.json"), "w"))
    bad = subprocess.run(og, capture_output=True, text=True, env=genv)
    json.dump({"_org": "mh177", "v": 2, "locked": 1, "items": {}}, open(os.path.join(W, "web/data/kharid/sup.json"), "w"))
    open(os.path.join(W, "web/data/items/S-T1.json"), "w").write(json.dumps(pk, ensure_ascii=False, indent=1))
    bad2 = subprocess.run(og, capture_output=True, text=True, env=genv)
    assert bad2.returncode != 0 and "खेप" in (bad2.stdout + bad2.stderr), ("खेप में खुला भाव org-guard ने नहीं पकड़ा", bad2.stdout + bad2.stderr)
    print("org-guard:", ok.returncode, bad.returncode, (bad.stdout + bad.stderr).strip()[-120:])
    shutil.rmtree(T)
    print("✓ kharid_lock.py: ताला, ठूँठ, निजी रजिस्टर, संस्था-पहरा")
    return lk, ok.returncode, bad.returncode


async def main():
    lk, gok, gbad = cli()
    async with async_playwright() as p:
        br = await p.chromium.launch()
        cx = await br.new_context(viewport={"width": 400, "height": 860}, service_workers="block")
        pg = await cx.new_page()
        pg.on("pageerror", lambda e: errs.append(str(e)))
        M = {"ownerCfg": {"obk": {"kid": KID, "pub": PUB, "priv": PRIV, "ts": 1}}}
        await pg.add_init_script(f"window.__MOCK__={json.dumps(M)};window.__USERS__={{}};if(window===window.top)localStorage.clear();")
        await pg.route("**/lib/vendor.js", lambda r: r.fulfill(body=MOCK, content_type="application/javascript"))
        await pg.route("**/config.js", lambda r: r.fulfill(body="window.SE_CONFIG={};", content_type="application/javascript"))
        LK = {"v": json.dumps(lk)}
        await pg.route("**/data/kharid/kh.vbe.json*", lambda r: r.fulfill(body=LK["v"], content_type="application/json"))
        stub = json.dumps({"_org": "mh177", "v": 2, "locked": 1, "items": {}})
        await pg.route("**/data/kharid/bhav.json*", lambda r: r.fulfill(body=stub, content_type="application/json"))
        await pg.route("**/data/kharid/sup.json*", lambda r: r.fulfill(body=stub, content_type="application/json"))
        await pg.goto("http://127.0.0.1:8799/index.html"); await pg.wait_for_timeout(1500)
        await pg.evaluate("S.isOwner=true;S.demo=false;S.db=firebase.firestore();S.uid='own';S.staff='विक्रम जी'")
        R1 = """async()=>{SPC.kh=null;SPC._khP=null;SPC._kaP=null;SDM.supReset();SBK._pk=null;const k=await SPC.khLoad();const s=await SDM.supLoad();
          const lp=await SPC.lp({id:'p1'});return {k:(k.items['g-cad']||{}).c||0,s:(s.items['g-cad']||{}).s||'',lp,err:SPC.khErr}}"""
        o = await pg.evaluate(R1)
        o2 = await pg.evaluate("""async()=>{const J=await SPC.khAll();const m=await khMig({_org:'mh177',items:{m1:{name:'M1'}},_upd:{items:{m1:{sale:{from:8,to:9}}}}});
          return {pk:J.pk['S-T1']['0'].cost,uc:J.pk['S-T1']['0'].uc.to,bill:J.pk['S-T1']['0'].bill,mc:m.items.m1.cost,mn:m.items.m1.name,pu:Object.keys(m.purchases||{}).length,ux:m._upd.items.m1.cost.to,us:m._upd.items.m1.sale.to,pp:SPC.ppcNow('q1')}}""")
        print("मालिक (खेप/migrate/पहचान):", o2)
        assert o2 == {"pk": 24, "uc": 25, "bill": "RAMESH A1", "mc": 7.5, "mn": "M1", "pu": 1, "ux": 7.5, "us": 9, "pp": 11}, ("मालिक को खेप/migrate का ख़रीद भाव वापस नहीं", o2)
        print("मालिक:", o)
        assert o["k"] == 240 and o["s"] == "RAMESH SALES" and o["lp"] == 8.5, ("मालिक को ताले वाली बही नहीं खुली", o)
        await pg.evaluate("S.isOwner=false;S.uid='u2'")
        s = await pg.evaluate(R1)
        print("साथी:", s)
        assert s["k"] == 0 and s["s"] == "" and s["lp"] == 0, ("साथी को भाव/सप्लायर मिला", s)
        s2 = await pg.evaluate("async()=>{const m=await khMig({_org:'mh177',items:{m1:{name:'M1'}}});return {mc:m.items.m1.cost||0,pu:Object.keys(m.purchases||{}).length,pp:SPC.ppcNow('q1')}}")
        assert s2 == {"mc": 0, "pu": 0, "pp": 0}, ("साथी को migrate/पहचान का ख़रीद भाव मिला", s2)
        # दूसरी संस्था का ताला / पुरानी चाबी: कुछ नहीं, बिना गलती
        await pg.evaluate("S.isOwner=true;S.uid='own'")
        LK["v"] = json.dumps({**lk, "org": "bhairav"})
        x = await pg.evaluate(R1)
        LK["v"] = json.dumps({**lk, "k": [{**lk["k"][0], "kid": "oold"}]})
        y = await pg.evaluate(R1)
        print("दूसरी संस्था:", x, "पुरानी चाबी:", y)
        assert x["k"] == 0 and x["s"] == "" and y["k"] == 0 and "पहले" in y["err"], (x, y)
    srv.shutdown()
    assert gok == 0 and gbad != 0, ("org-guard", gok, gbad)
    assert not errs, errs
    print("✅ ख़रीद-बही ताला टेस्ट पास")

asyncio.run(main())
