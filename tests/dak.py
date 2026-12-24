"""🧾 बिल-डाक (24-12-2026, web/se-dak.js SDAK): बिलिंग वाले फ़ोन (साथी) से पूरे दिन के बिल ताले में, बीते दिन "पक्के", फ़ोन का हाल;
खुले में कोई गिनती/₹/नाम नहीं; Python से ताला खोलकर हर बिल मिले; GitHub वाला सिरा (scripts/claude_box.py fetch) भी।
उपयोग: python3 tests/dak.py <www> <shots>"""
import asyncio, base64, functools, gzip, http.server, importlib.util, json, os, re, sys, tempfile, threading
from datetime import datetime, timedelta
from playwright.async_api import async_playwright
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import rsa, padding
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
H=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(H,".."); WWW=os.path.abspath(sys.argv[1]); PORT=8861
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(("127.0.0.1",PORT),functools.partial(Q,directory=WWW));threading.Thread(target=srv.serve_forever,daemon=True).start()
MOCK=open(H+"/mock-firebase.js",encoding="utf8").read()+"\ntry{firebase.firestore.FieldValue.delete=firebase.firestore.FieldValue.delete||(()=>null)}catch(e){}\n"
KEY=rsa.generate_private_key(public_exponent=65537,key_size=2048)
PUB=base64.b64encode(KEY.public_key().public_bytes(serialization.Encoding.DER,serialization.PublicFormat.SubjectPublicKeyInfo)).decode()
OAEP=padding.OAEP(mgf=padding.MGF1(hashes.SHA256()),algorithm=hashes.SHA256(),label=None)
def unseal(o):
    K=KEY.decrypt(base64.b64decode(o["wk"]),OAEP);b=AESGCM(K).decrypt(base64.b64decode(o["iv"]),base64.b64decode(o["ct"]),None)
    return json.loads(gzip.decompress(b) if o.get("z") else b)
CFG="""window.SE_CONFIG={org:"mh177",firebase:{apiKey:"TEST",projectId:"t"},ownerHash:"465bf0ff70fca5f4025f1dab7dd7a1ad8298b39f1635f64b0ad3cfa0bb78c334",ownerName:"विक्रम जी",updateUrl:"",photoUrl:""};"""
errs=[]
def bill(no,ts,d,by,nm,lines,pay,**k):
    return dict(no=no,ts=ts,date=d,by=by,byName=nm,mode="walk",partyName="VIP ग्राहक",custPhone="9876543210",lines=lines,sub=sum(l["amt"] for l in lines),disc=0,total=sum(l["amt"] for l in lines),pay=pay,payMode="upi",cancelled=False,settled=True,saveMs=900,**k)
def ln(i,n,q,r,**k): return dict(id=i,name=n,unit="pc",qty=q,rate=r,board=r,cost=0,amt=q*r,mrp=0,changed=False,free=False,**k)
async def main():
    users={"sabziexpress3600@gmail.com":{"uid":"own","pw":"secret123"}}
    async with async_playwright() as p:
        b=await p.chromium.launch();ctx=await b.new_context(viewport={"width":400,"height":860},service_workers="block",timezone_id="Asia/Kolkata")
        pg=await ctx.new_page();pg.on("pageerror",lambda e: errs.append(str(e)))
        await pg.add_init_script(f"window.__MOCK__={{}};window.__USERS__={json.dumps(users)};window.print=()=>{{}};window.confirm=()=>true;window.alert=()=>{{}};")
        await pg.route("**/lib/vendor.js",lambda r: r.fulfill(body=MOCK,content_type="application/javascript"))
        await pg.route("**/config.js",lambda r: r.fulfill(body=CFG,content_type="application/javascript"))
        await pg.route("**/migrate.json",lambda r: r.fulfill(body=open(os.path.join(H,"fixture-migrate.json"),encoding="utf8").read(),content_type="application/json"))
        await pg.route(re.compile(r"^(?!http://127\.0\.0\.1).*"),lambda r: r.abort())
        await pg.goto(f"http://127.0.0.1:{PORT}/index.html");await pg.wait_for_selector("#lock:not([hidden])")
        await pg.click('[data-lg="to-owner"]');await pg.fill("#lgEmail","sabziexpress3600@gmail.com");await pg.fill("#lgPass","secret123")
        await pg.click('[data-lg="owner-go"]');await pg.wait_for_selector("#lock",state="hidden");await pg.wait_for_timeout(1500)
        T=await pg.evaluate("today()");y=lambda k:(datetime.strptime(T,"%Y-%m-%d")-timedelta(days=k)).strftime("%Y-%m-%d")
        now=await pg.evaluate("Date.now()")
        # साथी का फ़ोन (मालिक नहीं): आज 3 बिल — 2 इसके, 1 दूसरे साथी का; कल 2 बिल; परसों कुछ नहीं
        B=[bill("L24-1",now-9e5,T,"st1","दिनेश जी न्यू",[ln("a1","AMUL GOLD",2,38)],{"cash":0,"upi":76,"udhar":0}),
           bill("L24-2",now-8e5,T,"st2","मनजीत भाई",[ln("a2","DOSA",1,100),ln("xyz","XYZ",1,50,note="चावल")],{"cash":150,"upi":0,"udhar":0}),
           bill("L24-3",now-7e5,T,"st1","दिनेश जी न्यू",[ln("a1","AMUL GOLD",1,38)],{"cash":0,"upi":38,"udhar":0},tok=7)]
        Y=[bill("L23-1",now-864e5,y(1),"st1","दिनेश जी न्यू",[ln("a1","AMUL GOLD",1,38)],{"cash":38,"upi":0,"udhar":0}),
           bill("L23-2",now-863e5,y(1),"st1","दिनेश जी न्यू",[ln("a2","DOSA",2,100)],{"cash":0,"upi":200,"udhar":0})]
        r=await pg.evaluate("""async a=>{S.isOwner=false;S.uid="st1";SCL.getPub=async()=>({kid:"kT",pub:a.pub});SDAK.WAIT=1;SDAK.RW=30;
          for(const b of a.Y)await S.db.doc("days/"+b.date+"/bills/"+b.no).set(b);await S.db.doc("days/"+a.y1+"/galla/g1").set({kind:"open",total:1500,by:"st1",byName:"दिनेश जी न्यू",ts:5});await S.db.doc("days/"+a.y1+"/galla/g2").set({kind:"out",total:700,by:"st2",byName:"मनजीत भाई",to:"राजू",ts:9});
          S.galla=[{id:"x",kind:"open",total:2000,by:"st1",byName:"दिनेश जी न्यू",ts:11},{id:"y",kind:"out",total:300,by:"st1",byName:"दिनेश जी न्यू",to:"विक्रम जी",ts:12},{id:"z",kind:"out",total:99,void:true,by:"st1",ts:13}];S.dayBills=a.B;S.billsDate=today();localStorage.removeItem("mh_dakfin");
          const o={};o.t1=await SDAK.tick();o.t2=await SDAK.tick();/* कुछ नहीं बदला = दोबारा नहीं */
          S.dayBills=[...a.B,{...a.B[0],no:"L24-4",ts:Date.now()}];o.t3=await SDAK.tick();/* 12 मिनट से पहले नहीं */
          SDAK.st.sent=Date.now()-95e3;o.t4=await SDAK.tick(true);/* ऐप पीछे गया = 90 से. काफ़ी */
          S.dayBills=[...S.dayBills,{...a.B[0],no:"L24-5",ts:Date.now()+5}];SDAK.st.sent=Date.now()-13*60e3;S.saving=true;o.t5=await SDAK.tick();S.saving=false;/* बिल बनते समय नहीं */
          o.t6=await SDAK.tick();
          S.uid="st9";S.dayBills=[...a.B,{...a.B[0],no:"L24-6",ts:Date.now()+9}];SDAK.st.sent=0;o.t7=await SDAK.tick();S.uid="st1";/* जिसने बिल नहीं बनाया वह नहीं */
          o.back=await SDAK.back();o.back2=await SDAK.back();
          const k=today()+"_"+SDAK.sid();o.sid=SDAK.sid();o.doc=(await S.db.doc("pub/cs_"+k).get()).data();o.idx=(await S.db.doc("pub/cs_idx").get()).data();o.y=(await S.db.doc("pub/cs_"+a.y1+"_"+SDAK.sid()).get()).data();return o}""",{"B":B,"Y":Y,"pub":PUB,"y1":y(1)})
        assert [r["t%d"%k] for k in range(1,8)]==[True,False,False,True,False,True,False], [r["t%d"%k] for k in range(1,8)]
        assert r["back"]==14 and r["back2"]==0, (r["back"],r["back2"])
        # खुले में सिर्फ़ ताला + समय — कोई गिनती, ₹, नाम नहीं
        assert set(r["doc"])=={"v","kid","wk","iv","ct","z","ts","d"}, set(r["doc"])
        assert set(r["idx"])=={"d","fin","ts"} and all(isinstance(v,int) for v in list(r["idx"]["d"].values())+list(r["idx"]["fin"].values())), r["idx"]
        assert set(r["idx"]["fin"])=={y(k) for k in range(1,15)}, r["idx"]["fin"]
        o=unseal(r["doc"]);assert o["d"]==T and o["org"]=="mh177" and o["fin"]==0 and [x[0] for x in o["bills"]]==["L24-1","L24-2","L24-3","L24-4","L24-5"], o
        raw=json.dumps(o,ensure_ascii=False);assert "9876543210" not in raw, "मोबाइल नंबर नहीं जाना चाहिए"
        x=o["bills"][1];assert x[2]=="मनजीत भाई" and x[4]==150 and x[5]==150 and x[16][1][1]=="चावल", x
        assert o["bills"][2][12]==7 and o["it"]["a1"][0]=="AMUL GOLD" and o["ph"]["sid"]==r["sid"] and "out" in o["ph"], o["ph"]
        # 💵 गल्ला: आज की अपनी एंट्री (रद्द नहीं); बीते दिन की सिर्फ़ अपनी (नियम: साथी दूसरे की नहीं पढ़ता)
        assert o["gl"]==[["open",2000,"दिनेश जी न्यू","",11],["out",300,"दिनेश जी न्यू","विक्रम जी",12]], o["gl"]
        yy=unseal(r["y"]);assert yy["gl"]==[["open",1500,"दिनेश जी न्यू","",5]], yy["gl"]
        assert yy["fin"]==1 and len(yy["bills"])==2 and yy["d"]==y(1), yy
        # बीते दिन का बिल बाद में सेटल → वही दिन फिर पक्का
        z=await pg.evaluate("""async a=>{const b=a.Y[0];const t0=(await S.db.doc("pub/cs_idx").get()).data().fin[b.date];await new Promise(r=>setTimeout(r,20));
          await S.db.doc("days/"+b.date+"/bills/"+b.no).update({cancelled:true});SBD.mark(b.date);await new Promise(r=>setTimeout(r,1200));
          return {t0,t1:(await S.db.doc("pub/cs_idx").get()).data().fin[b.date],y:(await S.db.doc("pub/cs_"+b.date+"_"+SDAK.sid()).get()).data()}}""",{"Y":Y})
        assert z["t1"]>z["t0"] and unseal(z["y"])["bills"][0][11]==1, z
        # नेट/Firebase की गलती पर चुप (बिलिंग नहीं रुकती)
        q=await pg.evaluate("""async()=>{const d=S.db.doc.bind(S.db);S.db.doc=p=>/^pub\\/cs_/.test(p)?{set:async()=>{throw {code:"resource-exhausted"}},get:async()=>{throw {code:"resource-exhausted"}}}:d(p);
          S.dayBills=[...S.dayBills,{no:"L24-9",ts:Date.now(),by:"st1",total:5,lines:[],pay:{}}];SDAK.st.sent=0;const a=await SDAK.tick();localStorage.removeItem("mh_dakfin");const b=await SDAK.back();S.db.doc=d;return {a,b,e:SDAK.st.err}}""")
        assert q["a"] is False and q["b"]==0 and "resource-exhausted" in q["e"], q
        # मालिक के कार्ड में एक लाइन
        c=await pg.evaluate("()=>{S.isOwner=true;S.uid='own';return SCL.cardHTML()}");assert "बिल-डाक" in c and "पक्के" in c, c[:400]
        await b.close()
        # GitHub वाला सिरा: claude_box.fetch cs_idx से b_<दिन>_<फ़ोन>.json लाए, पुराना दोबारा नहीं
        sp=importlib.util.spec_from_file_location("cb",os.path.join(R,"scripts/claude_box.py"));cb=importlib.util.module_from_spec(sp);sp.loader.exec_module(cb)
        def f(v):
            if isinstance(v,bool): return {"booleanValue":v}
            if isinstance(v,int): return {"integerValue":str(v)}
            if isinstance(v,float): return {"doubleValue":v}
            if isinstance(v,dict): return {"mapValue":{"fields":{k:f(x) for k,x in v.items()}}}
            return {"stringValue":v}
        D={"cx_idx":{"d":{},"ts":1},"cs_idx":r["idx"],"cs_"+T+"_"+r["sid"]:r["doc"],"cs_"+y(1)+"_"+r["sid"]:r["y"]};calls=[]
        def rest(doc): calls.append(doc);return {"fields":{k:f(v) for k,v in D[doc].items()}} if doc in D else None
        rest.err="";cb.rest=rest;d=tempfile.mkdtemp();cb.fetch(d)
        fs=sorted(os.listdir(d+"/claude/in"));assert f"b_{T}_{r['sid']}.json" in fs and f"b_{y(1)}_{r['sid']}.json" in fs, fs
        g=json.load(open(f"{d}/claude/in/b_{T}_{r['sid']}.json"));assert unseal(g)["bills"][0][0]=="L24-1"
        assert json.load(open(d+"/claude/in/_dak.json"))["fin"]==r["idx"]["fin"]
        calls.clear();cb.fetch(d);assert calls==["cx_idx","cs_idx"], calls
    assert not errs, errs
    print("✅ बिल-डाक: साथी के फ़ोन से पूरे दिन के बिल, बीते दिन पक्के, खुले में कुछ नहीं, गलती पर चुप, GitHub वाला सिरा")
asyncio.run(main())
