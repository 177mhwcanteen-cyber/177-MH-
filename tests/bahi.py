"""📒 खरीद-रजिस्टर (10-12-2026): scripts/bahi.py add/build (जोड़ मिलाना, दोहरा रोकना, xlsx+csv+bhav.json) + ऐप ✏️ पॉपअप में "आख़िरी खरीद" (सिर्फ़ मालिक).
उपयोग: python3 tests/bahi.py <www> <shots>"""
import asyncio, json, os, sys, threading, http.server, functools, re, time, datetime
from playwright.async_api import async_playwright
H=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(H,".."); WWW=os.path.abspath(sys.argv[1]); SHOTS=os.path.abspath(sys.argv[2]); os.makedirs(SHOTS,exist_ok=True); PORT=8853
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(("127.0.0.1",PORT),functools.partial(Q,directory=WWW));threading.Thread(target=srv.serve_forever,daemon=True).start()
JB=os.path.join(R,"node_modules/jsbarcode/dist/JsBarcode.all.min.js")
MOCK=open(H+"/mock-firebase.js",encoding="utf8").read()+"\n"+(open(JB,encoding="utf8").read() if os.path.exists(JB) else "window.JsBarcode=function(){};")
CFG="""window.SE_CONFIG={org:"mh177",firebase:{apiKey:"TEST",projectId:"t"},ownerHash:"465bf0ff70fca5f4025f1dab7dd7a1ad8298b39f1635f64b0ad3cfa0bb78c334",ownerName:"विक्रम जी",updateUrl:"",photoUrl:""};"""
errs=[]
now=time.time()*1000
td=datetime.date.today(); yd=td-datetime.timedelta(days=1)
T,Y=td.isoformat(),yd.isoformat()
night=datetime.datetime.combine(yd,datetime.time(22,5)).timestamp()*1000
gdY=datetime.datetime.combine(yd,datetime.time(21,0)).timestamp()*1000
ITEMS={
 "t-vimal":{"id":"t-vimal","name":"VIMAL PAN MASALA (1 पाउच)","sub":"tob","secret":"S-20","cat":"kirana","unit":"pc","mrp":8,"sale":8,"perPack":22,"track":True},
 "t-vimal-pk":{"id":"t-vimal-pk","name":"VIMAL PAN MASALA पैकेट (22 पाउच)","sub":"tob","secret":"S-21","cat":"kirana","unit":"pc","mrp":176,"sale":176,"perPack":22,"packOf":"t-vimal","track":False},
 "t-gfpm":{"id":"t-gfpm","name":"GOLD FLAKE PREMIUM (1 पीस)","sub":"tob","secret":"S-03","cat":"kirana","unit":"pc","mrp":12.5,"sale":12.5,"perPack":10,"track":True},
 "g-kesar":{"id":"g-kesar","name":"KESAR 1G","cat":"kirana","unit":"pc","mrp":350,"sale":350,"tz":1},
 "g-maggi":{"id":"g-maggi","name":"MAGGI 70G","cat":"kirana","unit":"pc","mrp":14,"sale":14},
 "g-vscrub":{"id":"g-vscrub","name":"VIMAL BRITE SCRUBBER","cat":"daily","unit":"pc","mrp":10,"sale":10},
 "t-rajni":{"id":"t-rajni","name":"RAJNIGANDHA PAN MASALA (1 पाउच)","sub":"tob","secret":"S-30","cat":"kirana","unit":"pc","mrp":20,"sale":20}}
YEV={"ev":{
 "cY1":{"k":"count","loc":"dr","slot":"night","ts":night,"by":"s1","bn":"मनजीत भाई","c":{"t-vimal":50,"t-gfpm":10},"pk":{}},
 "cY2":{"k":"count","loc":"gd","slot":"night","ts":gdY,"by":"s1","bn":"मनजीत भाई","c":{"t-vimal":66,"t-gfpm":100,"g-kesar":10},"pk":{}}}}
BILLS={"L1":{"no":"L1","date":T,"ts":now-3600e3,"by":"s2","byName":"रोहित","lines":[{"id":"t-vimal-pk","qty":1,"amt":176},{"id":"t-vimal","qty":3,"amt":24}],"total":200,"pay":{"cash":200}},
 "L2":{"no":"L2","date":T,"ts":now-1800e3,"by":"s2","byName":"रोहित","lines":[{"id":"xyz","name":"XYZ: VIMAL","note":"VIMAL","qty":8,"rate":1,"amt":8}],"total":8,"pay":{"cash":8}},
 "L3":{"no":"L3","date":T,"ts":now-1700e3,"by":"s2","byName":"रोहित","cancelled":True,"lines":[{"id":"t-gfpm","qty":5,"amt":62.5}],"total":62.5}}
MOCKD={"items":ITEMS,"pstock":{"t-vimal":{"qty":40}},f"days/{Y}/meta":{"tobx":YEV},f"days/{T}/bills":BILLS,"settings":{"main":{"tz":{"ph":False,"hrs":4}}}}
import subprocess, tempfile, shutil
def cli():
    T=tempfile.mkdtemp();B=os.path.join(T,"docs","खरीद-बही","data")
    os.makedirs(os.path.join(B,"bills"));os.makedirs(os.path.join(B,"fp"));os.makedirs(os.path.join(T,"web"))
    open(os.path.join(T,"web","config.js"),"w").write('window.SE_CONFIG={org:"mh177"}')
    json.dump({"sup":"GOPALDAS VISHANDAS (कृषि मंडी)","no":"GV/1/26-27","date":"2026-11-19","total":8225,"freight":5,"gst":0,"pay":"नकद","lines":[{"nm":"KAJU","qty":3,"u":"kg","rate":800,"amt":2400},{"nm":"SINGDANA","qty":10,"u":"kg","rate":150,"amt":1500},{"nm":"FUL MAKHANA","qty":3,"u":"kg","rate":690,"amt":2070},{"nm":"KAJU (KTC)","qty":2,"u":"kg","rate":1125,"amt":2250}]},open(os.path.join(B,"bills","gopaldas-1.json"),"w"),ensure_ascii=False)  # भैरव में भी चले (177 का डेटा नहीं)
    env={**os.environ,"BAHI_ROOT":T};run=lambda *a:subprocess.run(["python3",os.path.join(R,"scripts/bahi.py"),*a],env=env,capture_output=True,text=True)
    nb={"sup":"TEST TRADERS (बाड़मेर)","no":"T-77","date":"2026-12-10","total":530,"pay":"नकद","lines":[{"nm":"jeera 100g","qty":10,"u":"pcs","rate":30,"iid":"g-jeera"},{"nm":"SAUNF","qty":10,"u":"pcs","rate":23}]}
    p=os.path.join(T,"nb.json");json.dump(nb,open(p,"w"),ensure_ascii=False)
    r=run("add",p);print(r.stdout.strip());assert r.returncode==0 and "✅" in r.stdout, r.stdout+r.stderr
    r=run("add",p);assert "दोहरा" in r.stdout, r.stdout
    bad={**nb,"no":"T-78","total":999};json.dump(bad,open(p,"w"),ensure_ascii=False);r=run("add",p);assert r.returncode==1 and "जोड़" in r.stdout, r.stdout
    assert len(os.listdir(os.path.join(B,"bills")))==2
    nbf=[f for f in os.listdir(os.path.join(B,"bills")) if f.startswith("test")][0];j=json.load(open(os.path.join(B,"bills",nbf)))
    assert j["lines"][0]["nm"]=="JEERA 100G" and j["lines"][0]["amt"]==300, j
    import openpyxl;wb=openpyxl.load_workbook(os.path.join(T,"docs/खरीद-बही/रजिस्टर/खरीद-रजिस्टर.xlsx"))
    assert wb.sheetnames==["📋 बिल","📦 लाइनें","💲 भाव-इतिहास","🏪 दुकानें","⚠ जाँच","ℹ तरीका"], wb.sheetnames
    assert str(wb["📋 बिल"]["H2"].value).startswith("=SUMIFS"), wb["📋 बिल"]["H2"].value
    k=json.load(open(os.path.join(T,"web/data/kharid/bhav.json")));assert k["_org"]=="mh177" and k["items"]["g-jeera"]["c"]==30 and k["bills"]==2, k
    for f in ("बिल.csv","लाइनें.csv","भाव.csv","हालत.md"):assert os.path.exists(os.path.join(T,"docs/खरीद-बही/रजिस्टर",f)),f
    shutil.rmtree(T);print("✓ bahi.py add/दोहरा/जोड़/xlsx/bhav.json")
KH={"_org":"mh177","v":1,"bills":1,"lines":1,"items":{"t-vimal":{"c":9.5,"d":"2026-12-09","s":"PANKAJ AGENCY","b":"pankaj-x","n":2,"p":8}}}
async def main():
    cli()
    users={"sabziexpress3600@gmail.com":{"uid":"own","pw":"secret123"}}
    async with async_playwright() as p:
        b=await p.chromium.launch()
        ctx=await b.new_context(viewport={"width":360,"height":800},service_workers="block")
        pg=await ctx.new_page();pg.on("pageerror",lambda e: errs.append(str(e)))
        await pg.add_init_script(f"window.__MOCK__={json.dumps(MOCKD)};window.__USERS__={json.dumps(users)};window.print=()=>{{}};window.confirm=()=>true;window.alert=()=>{{}};window.open=()=>({{}});")
        await pg.route("**/lib/vendor.js",lambda r: r.fulfill(body=MOCK,content_type="application/javascript"))
        await pg.route("**/config.js",lambda r: r.fulfill(body=CFG,content_type="application/javascript"))
        await pg.route("**/migrate.json",lambda r: r.fulfill(body='{"_org":"mh177","items":{}}',content_type="application/json"))
        await pg.route("**/data/kharid/bhav.json*",lambda r: r.fulfill(body=json.dumps(KH),content_type="application/json"))
        await pg.route(re.compile(r"^(?!http://127\.0\.0\.1).*"),lambda r: r.abort())
        await pg.goto(f"http://127.0.0.1:{PORT}/index.html");await pg.wait_for_selector("#lock:not([hidden])")
        await pg.click('[data-lg="to-owner"]');await pg.fill("#lgEmail","sabziexpress3600@gmail.com");await pg.fill("#lgPass","secret123")
        await pg.click('[data-lg="owner-go"]');await pg.wait_for_selector("#lock",state="hidden");await pg.wait_for_timeout(1200)
        await pg.evaluate("document.querySelectorAll('.pinlock,#sgNag,.sgnag').forEach(x=>x.remove())")
        await pg.evaluate("SPC.editPop(item('t-vimal'))");await pg.wait_for_timeout(600)
        t=await pg.inner_text("#rnKh");print("मालिक:",t);assert "आख़िरी खरीद" in t and "PANKAJ" in t and "09-12-2026" in t, t
        await pg.click("[data-khfill]");assert await pg.input_value("#rnCost")=="9.5"
        await pg.screenshot(path=os.path.join(SHOTS,"bahi-pop.png"))
        await pg.evaluate("closeSheet();SPC.editPop(item('t-gfpm'))");await pg.wait_for_timeout(200)
        assert "नहीं जुड़ा" in await pg.inner_text("#rnKh")
        await pg.evaluate("closeSheet();S.isOwner=false;S.staff='रोहित';SPC.editPop(item('t-vimal'))");await pg.wait_for_timeout(200)
        assert await pg.locator("#rnKh").count()==0,"साथी को खरीद भाव नहीं"
        await b.close()
    assert not errs, errs
    print("✅ bahi पास")
asyncio.run(main())
