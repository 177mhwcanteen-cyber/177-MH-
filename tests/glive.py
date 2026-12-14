"""💹 गल्ला लाइव (06-12-2026, विक्रम जी): होना चाहिए, गिनती का फ़र्क, पैसा दिया का डॉट/सूची, दिन के हिसाब में सबसे ऊपर।\nउपयोग: python3 tests/glive.py <www> <shots>"""
import asyncio, json, os, sys, threading, http.server, functools, re
from playwright.async_api import async_playwright
H=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(H,".."); WWW=os.path.abspath(sys.argv[1]); SHOTS=os.path.abspath(sys.argv[2]); os.makedirs(SHOTS,exist_ok=True); PORT=8800
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(("127.0.0.1",PORT),functools.partial(Q,directory=WWW));threading.Thread(target=srv.serve_forever,daemon=True).start()
MOCK=open(H+"/mock-firebase.js",encoding="utf8").read()+"\ntry{firebase.firestore.FieldValue.delete=firebase.firestore.FieldValue.delete||(()=>null)}catch(e){}\n"+open(os.path.join(R,"node_modules/jsbarcode/dist/JsBarcode.all.min.js"),encoding="utf8").read()
CFG="""window.SE_CONFIG={org:"mh177",firebase:{apiKey:"TEST",projectId:"t"},ownerHash:"465bf0ff70fca5f4025f1dab7dd7a1ad8298b39f1635f64b0ad3cfa0bb78c334",ownerName:"विक्रम जी",updateUrl:"",photoUrl:""};"""
errs=[]
async def page(b,mock,users):
    ctx=await b.new_context(viewport={"width":400,"height":860},service_workers="block")
    pg=await ctx.new_page();pg.on("pageerror",lambda e: errs.append(str(e)))
    await pg.add_init_script(f"window.__MOCK__={json.dumps(mock)};window.__USERS__={json.dumps(users)};window.print=()=>{{}};window.confirm=()=>true;window.alert=()=>{{}};window.open=()=>({{}});")
    await pg.route("**/lib/vendor.js",lambda r: r.fulfill(body=MOCK,content_type="application/javascript"))
    await pg.route("**/config.js",lambda r: r.fulfill(body=CFG,content_type="application/javascript"))
    await pg.route("**/migrate.json",lambda r: r.fulfill(body=open(os.path.join(H,"fixture-migrate.json"),encoding="utf8").read(),content_type="application/json"))
    await pg.route(re.compile(r"^(?!http://127\.0\.0\.1).*"),lambda r: r.abort())
    await pg.goto(f"http://127.0.0.1:{PORT}/index.html");await pg.wait_for_selector("#lock:not([hidden])")
    return pg
async def staff(pg):
    for d in "8209593527": await pg.click(f'#lock [data-k="{d}"]')
    for d in "482916": await pg.click(f'#lock [data-k="{d}"]')
    await pg.wait_for_selector("#lock",state="hidden");await pg.wait_for_timeout(1200)
    await pg.evaluate("document.querySelectorAll('.pinlock,#sgNag,.sgnag').forEach(x=>x.remove())")
async def owner(pg):
    await pg.click('[data-lg="to-owner"]');await pg.fill("#lgEmail","sabziexpress3600@gmail.com");await pg.fill("#lgPass","secret123")
    await pg.click('[data-lg="owner-go"]');await pg.wait_for_selector("#lock",state="hidden");await pg.wait_for_timeout(1200)
async def main():
    users={"sabziexpress3600@gmail.com":{"uid":"own","pw":"secret123"}}
    async with async_playwright() as p:
        b=await p.chromium.launch()
        pg=await page(b,{},users);await owner(pg)
        r=await pg.evaluate("""()=>{const t=Date.now(),H=36e5;S.billsDate=today();
          S.galla=[{id:'o',kind:'open',ts:t-5*H,total:2000,byName:'दिनेश जी'},
                   {id:'c1',kind:'count',ts:t-3*H,total:2400,byName:'दिनेश जी'},
                   {id:'x1',kind:'out',ts:t-2*H,total:300,to:'विक्रम जी को दिए',byName:'दिनेश जी'},
                   {id:'c2',kind:'count',ts:t-1*H,total:2500,byName:'मनजीत भाई'}];
          S.dayBills=[{no:'A',ts:t-4*H,pay:{cash:500},mode:'cash'},{no:'B',ts:t-90*60e3,pay:{cash:500},mode:'cash'},{no:'C',ts:t-30*60e3,pay:{cash:200},mode:'cash'},{no:'D',ts:t-20*60e3,pay:{cash:0,upi:999},mode:'upi'}];
          S.kharch=[];S.ledger=[];
          const D=SG.liveData(t),ST=SG.storyData(D);S.tab='day';showTab();renderDay();const h=document.querySelector('.glv');
          const first=document.querySelector('#p-day').innerHTML.indexOf('class="glv');const sar=document.querySelector('#p-day').innerHTML.indexOf('data-ds="sar"');
          return {exp:D.now.exp,outTot:D.outTot,c1:D.counts[1].diff,c2:D.counts[2].diff,since:D.since,outs:D.outs.length,hasCard:!!h,top:first>-1&&first<sar,
            txt:h?h.innerText:'',rows:document.querySelectorAll('[data-glvo]').length,oy:D.outs[0].y,
            st:ST.map(e=>[e.k,e.amt,e.bal,e.df||0]),sr:document.querySelectorAll('.gs-r').length}}""")
        print({k:v for k,v in r.items() if k!='txt'})
        # ECharts की जगह नकली (यहाँ build नहीं) — चार्ट को मिली हर सेटिंग जाँचो
        c=await pg.evaluate("""async()=>{let opt=null,acts=[];window.echarts={getInstanceByDom:()=>null,init:()=>({setOption:o=>{opt=o},resize(){},dispatchAction:a=>acts.push(a.type)})};
          await SG.liveDraw();const skip=opt===null;document.querySelector('.glv-gd').open=true;await SG.liveDraw();const s=opt&&opt.series||[];document.querySelector('[data-glvo]').click();
          const ok=v=>Array.isArray(v)&&v.length===2&&isFinite(v[0])&&isFinite(v[1]);
          return {skip,n:s.length,names:s.map(x=>x.name),line:s[0].data.length,lineOk:s[0].data.every(ok),cnt:s[1].data.map(d=>d.itemStyle.color),ck:window.SCK?(t=>[t.other,t.bad,t.bad])(SCK.tok()):["#64748b","#dc2626","#dc2626"],cntOk:s[1].data.every(d=>ok(d.value)),
            out:s[2].data.map(d=>d.value),lbl:s[2].label.formatter({data:s[2].data[0]}),tip:opt.tooltip.formatter({seriesName:'📤 पैसा दिया',data:s[2].data[0],value:s[2].data[0].value}),
            tipC:opt.tooltip.formatter({seriesName:'💵 गिनती',data:s[1].data[2],value:s[1].data[2].value}),xmin:opt.xAxis.min,xmax:opt.xAxis.max,acts}}""")
        print({k:v for k,v in c.items() if k not in('tip','tipC')})
        assert c["skip"], "ग्राफ़ बंद होने पर भी बना (सस्ते फोन पर भारी)"
        assert c["n"]==5 and c["lineOk"] and c["cntOk"] and c["line"]>=6, c
        assert c["cnt"]==c["ck"] and c["out"][0][1]==2200 and c["lbl"]=="−300", c
        assert "विक्रम जी को दिए" in c["tip"] and "300" in c["tip"] and "200" in c["tipC"] and "कम" in c["tipC"], c
        try:await pg.locator('.glv').screenshot(path=SHOTS+'/glv.png',timeout=4000)
        except Exception:await pg.screenshot(path=SHOTS+'/glv.png',full_page=True)
        assert c["xmin"]<c["xmax"] and c["acts"]==["showTip","highlight"], c
        # खुला 2000 + नकद 500 = 2500 होना था, गिना 2400 → −100 ; फिर +500 नकद −300 दिया = 2700, गिना 2500 → −200 ; अब +200 नकद → 2900
        assert r["exp"]==2900 and r["outTot"]==300 and r["c1"]==-100 and r["c2"]==-200, r
        assert r["since"]["cash"]==200 and r["since"]["should"]==2700, r
        assert r["hasCard"] and r["top"] and r["rows"]==1 and r["oy"]==2200, r
        # 📖 12-12 गल्ले की कहानी: खुला 2000 → +500 → गिना 2400 (−100) → −300 दिया → … → अभी 2900
        st=r["st"];print("कहानी",st)
        assert st[0][:3]==["open",2000,2000] and ["out",300,2200,0] in st and any(e[0]=="cnt" and e[3]==-100 for e in st) and st[-1][2]==2900 and r["sr"]==len(st), st
        assert "गल्ले की कहानी" in r["txt"] and "100 कम" in r["txt"], r["txt"]
        assert "200 कम" in r["txt"] and "विक्रम जी को दिए" in r["txt"], r["txt"]
        # 📱 13-12 चरण 3: लाइव कार्ड में UPI मिलान (ऐप बनाम साथी का लिखा)
        u=await pg.evaluate("""()=>{const t=Date.now();const a=SG.upiLiveHTML();S.galla.push({id:'c3',kind:'count',ts:t,total:2900,upi:999,byName:'दिनेश जी'});const b=SG.upiLiveHTML();
          S.galla.find(g=>g.id==='c3').upi=500;const c=SG.upiLiveHTML();S.galla=S.galla.filter(g=>g.id!=='c3');renderDay();
          return {a,b,c,card:(document.querySelector('.glv')||{}).innerHTML||''}}""")
        print("UPI",u["a"][-90:],"|",u["c"][-60:])
        assert "999" in u["a"] and "अभी UPI नहीं लिखा" in u["a"] and "मिला" in u["b"] and "499 कम" in u["c"] and "glv-upi" in u["card"], u
        assert not [e for e in errs if "404" not in e], errs
        print("✅ गल्ला-लाइव टेस्ट पास")
        await b.close()
asyncio.run(main())
