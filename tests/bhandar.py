"""🗄️ पूरा भंडार (24-12-2026 दौर 2, web/se-bhandar.js SBH): मालिक का फ़ोन दिन में एक बार पूरा डेटा ताले में भेजे — 0 पढ़ाई, 2 लिखाई, PIN/चाबी कभी नहीं,
बिल के बीच नहीं, साथी के फ़ोन से नहीं; वापसी सिर्फ़ ग़ायब चीज़ें जोड़े (मौजूद को न छुए), दूसरी दुकान की फ़ाइल नहीं।
उपयोग: python3 tests/bhandar.py <www> <shots>"""
import asyncio, base64, functools, gzip, http.server, json, os, re, sys, threading
from playwright.async_api import async_playwright
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import rsa, padding
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
H=os.path.dirname(os.path.abspath(__file__)); WWW=os.path.abspath(sys.argv[1]); PORT=8875
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(("127.0.0.1",PORT),functools.partial(Q,directory=WWW));threading.Thread(target=srv.serve_forever,daemon=True).start()
MOCK=open(H+"/mock-firebase.js",encoding="utf8").read()+"\ntry{firebase.firestore.FieldValue.delete=firebase.firestore.FieldValue.delete||(()=>null)}catch(e){}\n"
KEY=rsa.generate_private_key(public_exponent=65537,key_size=2048)
PUB=base64.b64encode(KEY.public_key().public_bytes(serialization.Encoding.DER,serialization.PublicFormat.SubjectPublicKeyInfo)).decode()
def kholo(o):
    K=KEY.decrypt(base64.b64decode(o["wk"]),padding.OAEP(mgf=padding.MGF1(hashes.SHA256()),algorithm=hashes.SHA256(),label=None));b=AESGCM(K).decrypt(base64.b64decode(o["iv"]),base64.b64decode(o["ct"]),None)
    return json.loads(gzip.decompress(b) if o.get("z") else b)
CFG="""window.SE_CONFIG={org:"mh177",firebase:{apiKey:"TEST",projectId:"t"},ownerHash:"465bf0ff70fca5f4025f1dab7dd7a1ad8298b39f1635f64b0ad3cfa0bb78c334",ownerName:"विक्रम जी",updateUrl:"",photoUrl:""};"""
M={"items":{"k1":{"active":True,"name":"AMUL MILK","sale":38,"cost":33.5,"unit":"pc","cat":"daily"},"k2":{"active":False,"name":"OLD THING","sale":5,"unit":"pc","cat":"kirana"}},
   "pstock":{"k1":{"qty":-7}},"parties":{"p1":{"name":"सूबेदार जी","phone":"9000000001","pin":"4321"}},"ledger":{"l1":{"partyId":"p1","type":"udhar","amt":250}},"customers":{"9000000002":{"name":"ग्राहक","visits":3}},
   "suppliers":{"s1":{"name":"जाँच सप्लायर"}},"settings":{"main":{"shopName":"177","ownerPin":"9999","token":"T","ai":{"gk":"SECRET"}}}}
errs=[]
async def main():
    users={"sabziexpress3600@gmail.com":{"uid":"own","pw":"secret123"}}
    async with async_playwright() as p:
        b=await p.chromium.launch();ctx=await b.new_context(viewport={"width":400,"height":860},service_workers="block")
        pg=await ctx.new_page();pg.on("pageerror",lambda e: errs.append(str(e)))
        await pg.add_init_script(f"window.__MOCK__={json.dumps(M)};window.__USERS__={json.dumps(users)};window.print=()=>{{}};window.confirm=()=>true;window.alert=()=>{{}};")
        await pg.route("**/lib/vendor.js",lambda r: r.fulfill(body=MOCK,content_type="application/javascript"))
        await pg.route("**/config.js",lambda r: r.fulfill(body=CFG,content_type="application/javascript"))
        await pg.route("**/migrate.json",lambda r: r.fulfill(body='{"items":{}}',content_type="application/json"))
        await pg.route(re.compile(r"^(?!http://127\.0\.0\.1).*"),lambda r: r.abort())
        await pg.goto(f"http://127.0.0.1:{PORT}/index.html");await pg.wait_for_selector("#lock:not([hidden])")
        await pg.click('[data-lg="to-owner"]');await pg.fill("#lgEmail","sabziexpress3600@gmail.com");await pg.fill("#lgPass","secret123")
        await pg.click('[data-lg="owner-go"]');await pg.wait_for_selector("#lock",state="hidden");await pg.wait_for_timeout(1800)
        # 1) तैयार + भेजो: 2 लिखाई, 0 पढ़ाई; खुले में कोई नाम/₹/गिनती नहीं
        r=await pg.evaluate("""async pub=>{SCL.getPub=async()=>({kid:"kT",pub});document.querySelectorAll('.pinlock').forEach(x=>x.remove());const o={ready:SBH.ready(),w:[],g:0};
          const D=S.db.doc.bind(S.db);S.db.doc=p=>{const r=D(p),s=r.set.bind(r),g=r.get.bind(r);r.set=(v,m)=>{if(/^pub\\/cb/.test(p))o.w.push(p);return s(v,m)};r.get=(...a)=>{o.g++;return g(...a)};return r};
          o.ok=await SBH.send(false);const P=__MOCK__.pub||{};o.a=P.cb_a;o.b=P.cb_b;o.keys=Object.keys(P.cb_a).sort();o.st=SBH.st.n;o.line=SBH.line().replace(/<[^>]+>/g,'');o.again=SBH.tick();return o}""",PUB)
        assert r["ready"] and r["ok"] and r["w"]==["pub/cb_a","pub/cb_b"] and r["g"]==0, {k:v for k,v in r.items() if k not in("a","b")}
        assert r["keys"]==["ct","iv","kid","ts","v","wk","z"] and r["again"] is False and "सामान" in r["line"], r["keys"]
        a,c=kholo(r["a"]),kholo(r["b"]);t=json.dumps([a,c],ensure_ascii=False)
        assert a["org"]=="mh177" and a["c"]["items"]["k1"]["cost"]==33.5 and a["c"]["items"]["k2"]["active"] is False and a["c"]["pstock"]["k1"]["qty"]==-7, a
        assert c["c"]["parties"]["p1"]["name"]=="सूबेदार जी" and c["c"]["ledger"]["l1"]["amt"]==250 and "9000000002" in c["c"]["customers"] and c["c"]["settings"]["main"]["shopName"]=="177", c
        assert "4321" not in t and "SECRET" not in t and '"T"' not in t, "PIN/चाबी भंडार में नहीं जानी चाहिए"
        # 2) बिल बन रहा हो / साथी का फ़ोन = नहीं
        q=await pg.evaluate("""()=>{const o={};SBH.st={};S.cart.push({id:'k1',key:'z',name:'A',unit:'pc',qty:1,rate:1,amt:1});o.cart=SBH.tick();S.cart.length=0;S.isOwner=false;o.staff=SBH.ready();S.isOwner=true;return o}""")
        assert q["cart"] is False and q["staff"] is False, q
        # 3) वापसी: ग़ायब ही जुड़े, मौजूद जस का तस; दूसरी दुकान की फ़ाइल नहीं
        w=await pg.evaluate("""async()=>{const o={},j={org:'mh177',c:{items:{k1:{name:'बदला हुआ',sale:1},k9:{name:'LOST ITEM',sale:12,active:true}},ledger:{l1:{amt:1},l2:{partyId:'p1',amt:99,type:'udhar'}},parties:{},customers:{},pstock:{},suppliers:{s1:{name:'x'}}}};
          o.plan=SBH.plan(j);o.n=await SBH.wapas(j);o.k1=__MOCK__.items.k1.name;o.k9=(__MOCK__.items.k9||{}).name;o.l=[__MOCK__.ledger.l1.amt,(__MOCK__.ledger.l2||{}).amt];try{SBH.plan({org:'bhairav',c:{}});o.x='खुल गई'}catch(e){o.x=e.message}return o}""")
        assert w["plan"]["items"]==["k9"] and w["plan"]["ledger"]==["l2"] and w["plan"]["suppliers"]==[] and w["n"]==2 and w["k1"]=="AMUL MILK" and w["k9"]=="LOST ITEM" and w["l"]==[250,99] and "दूसरी दुकान" in w["x"], w
        assert not errs, errs
        await b.close();print("✅ पूरा भंडार: ताले में, 0 पढ़ाई, PIN नहीं, वापसी सिर्फ़ ग़ायब की")
asyncio.run(main())
