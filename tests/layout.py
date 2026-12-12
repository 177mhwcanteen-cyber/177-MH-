"""🎨 डिज़ाइन-जाँच (06-12-2026): हर टैब/शीट 360+412px, उजली+अँधेरी — भिड़े बटन, कटा लिखा, छोटे बटन, बाहर निकला।\nउपयोग: python3 tests/layout.py <www> <shots> [--report out.md] [--strict]"""
import asyncio, json, os, sys, threading, http.server, functools, re
from playwright.async_api import async_playwright
H=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(H,".."); WWW=os.path.abspath(sys.argv[1]); SHOTS=os.path.abspath(sys.argv[2]); os.makedirs(SHOTS,exist_ok=True); PORT=8831
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
srv=http.server.ThreadingHTTPServer(("127.0.0.1",PORT),functools.partial(Q,directory=WWW));threading.Thread(target=srv.serve_forever,daemon=True).start()
MOCK=open(H+"/mock-firebase.js",encoding="utf8").read()+"\ntry{firebase.firestore.FieldValue.delete=firebase.firestore.FieldValue.delete||(()=>null)}catch(e){}\n"+open(os.path.join(R,"node_modules/jsbarcode/dist/JsBarcode.all.min.js"),encoding="utf8").read()
CFG="""window.SE_CONFIG={org:"mh177",firebase:{apiKey:"TEST",projectId:"t"},ownerHash:"465bf0ff70fca5f4025f1dab7dd7a1ad8298b39f1635f64b0ad3cfa0bb78c334",ownerName:"विक्रम जी",updateUrl:"",photoUrl:"",stores:{sabji:{pid:"x",key:"y",base:"https://ex.com/"}}};"""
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
AUDIT=r"""(name)=>{const out=[];const W=innerWidth;
  const sel='button,a[href],[role=button],input:not([type=hidden]),select,textarea,.chip,[data-tab]';
  const vis=e=>{const s=getComputedStyle(e);if(s.display==='none'||s.visibility==='hidden'||+s.opacity<0.05)return false;const r=e.getBoundingClientRect();return r.width>2&&r.height>2};
  const fixedUp=e=>{for(let x=e;x&&x!==document.body;x=x.parentElement){const p=getComputedStyle(x).position;if(p==='fixed'||p==='sticky')return x}return null};
  const clip=e=>{let r=e.getBoundingClientRect();let L=r.left,T=r.top,R=r.right,B=r.bottom;
    for(let x=e.parentElement;x&&x!==document.documentElement;x=x.parentElement){const s=getComputedStyle(x);if(s.display==='none')return null;
      if(/(hidden|auto|scroll|clip)/.test(s.overflowX+s.overflowY)){const q=x.getBoundingClientRect();L=Math.max(L,q.left);T=Math.max(T,q.top);R=Math.min(R,q.right);B=Math.min(B,q.bottom)}}
    return R-L>1&&B-T>1?{L,T,R,B}:null};
  const desc=e=>{const t=(e.innerText||e.value||e.getAttribute('aria-label')||e.placeholder||'').trim().replace(/\s+/g,' ').slice(0,28);
    const d=[...e.attributes].filter(a=>a.name.startsWith('data-')).map(a=>a.name).slice(0,2).join(',');return `${e.tagName.toLowerCase()}${e.id?'#'+e.id:''}${e.classList.length?'.'+[...e.classList].slice(0,2).join('.'):''}${d?'['+d+']':''} "${t}"`};
  const top=document.querySelector('#sheet .sheet,#sheet .qpop,#smnHome,.srx-sheet,#srxSheet');
  const root=top||document.body;
  const E=[...root.querySelectorAll(sel)].filter(vis).filter(e=>!e.closest('[hidden],[aria-hidden="true"]')&&!(e.closest('details:not([open])')&&!e.closest('summary')));
  const R=E.map(e=>({e,c:clip(e),f:fixedUp(e)})).filter(x=>x.c);
  for(const x of R){const r=x.e.getBoundingClientRect(),w=x.c.R-x.c.L,h=x.c.B-x.c.T;
    if(!x.e.closest('.lnk,label,[data-qo],.bx')&&x.e.tagName!=='A'&&Math.min(r.width,r.height)<28&&w>=r.width-1&&h>=r.height-1)out.push(['छोटा',desc(x.e),Math.round(r.width)+'×'+Math.round(r.height)]);
    if(x.c.R>W+1||x.c.L<-1)out.push(['बाहर',desc(x.e),Math.round(x.c.L)+'…'+Math.round(x.c.R)]);
    const s=getComputedStyle(x.e);if(/BUTTON|A/.test(x.e.tagName)||x.e.classList.contains('chip')){if(/hidden|clip/.test(s.overflowX)&&x.e.scrollWidth>x.e.clientWidth+3&&s.textOverflow!=='ellipsis'&&!x.e.querySelector('[style*=ellipsis]')){
      const kids=[...x.e.querySelectorAll('*')];if(!kids.some(k=>getComputedStyle(k).textOverflow==='ellipsis'))out.push(['कटा',desc(x.e),x.e.scrollWidth+'>'+x.e.clientWidth])}}}
  for(let i=0;i<R.length;i++)for(let j=i+1;j<R.length;j++){const a=R[i],b=R[j];if(a.e.contains(b.e)||b.e.contains(a.e))continue;if(a.f!==b.f)continue;
    const ix=Math.min(a.c.R,b.c.R)-Math.max(a.c.L,b.c.L),iy=Math.min(a.c.B,b.c.B)-Math.max(a.c.T,b.c.T);if(ix<=2||iy<=2)continue;
    const ar=Math.min((a.c.R-a.c.L)*(a.c.B-a.c.T),(b.c.R-b.c.L)*(b.c.B-b.c.T));if(ix*iy>=ar*0.25)out.push(['भिड़े',desc(a.e)+' ⟷ '+desc(b.e),Math.round(ix)+'×'+Math.round(iy)])}
  /* 🎨 पढ़ने लायक रंग: लिखावट बनाम पीछे का रंग (WCAG अनुपात < 2.8 = धुंधला) — एक किस्म (टैग+क्लास) एक बार */
  const rgb=c=>{const m=c.match(/rgba?\(([^)]+)\)/);if(!m)return null;const v=m[1].split(/[ ,\/]+/).filter(Boolean).map(Number);return {r:v[0],g:v[1],b:v[2],a:v.length>3?v[3]:1}};
  const lum=c=>{const f=x=>{x/=255;return x<=0.03928?x/12.92:Math.pow((x+0.055)/1.055,2.4)};return 0.2126*f(c.r)+0.7152*f(c.g)+0.0722*f(c.b)};
  const bgOf=e=>{let acc=null;for(let x=e;x;x=x.parentElement){const s=getComputedStyle(x);if(s.backgroundImage&&s.backgroundImage!=='none')return null;const c=rgb(s.backgroundColor);if(c&&c.a>0.6)return c}return {r:255,g:255,b:255}};
  const seen=new Set();
  [...root.querySelectorAll('b,span,small,p,h1,h2,h3,h4,em,strong,i,div,button,label,td,th,a,summary,li')].forEach(e=>{if(seen.size>400)return;
    const tx=[...e.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join('').replace(/[\s\p{Extended_Pictographic}\uFE0F\u200d＋+\-−✕✓·₹0-9.,:%()]/gu,'');if(tx.length<2)return;if(!vis(e)||e.closest('details:not([open])')&&!e.closest('summary'))return;
    const c=clip(e);if(!c)return;const s=getComputedStyle(e);const fg=rgb(s.color);const bg=bgOf(e);if(!fg||!bg||fg.a<0.5)return;
    const L1=lum(fg),L2=lum(bg),ratio=(Math.max(L1,L2)+0.05)/(Math.min(L1,L2)+0.05);
    const key=e.tagName+'.'+[...e.classList].slice(0,2).join('.')+'|'+(e.parentElement&&e.parentElement.className||'').toString().slice(0,20);
    if(ratio<2.8&&!seen.has(key)){seen.add(key);out.push(['रंग',desc(e),ratio.toFixed(1)+' '+s.color+' on rgb('+bg.r+','+bg.g+','+bg.b+')'])}});
  if(document.documentElement.scrollWidth>W+1){const wide=[...document.body.querySelectorAll('*')].filter(x=>{const r=x.getBoundingClientRect();if(r.right<=W+1||r.width<2)return false;const c=clip(x);return c&&c.R>W+1}).filter(x=>![...x.children].some(k=>{const c=clip(k);return c&&c.R>W+1}));
    out.push(['खिसकन','पन्ना बग़ल में खिसकता: '+wide.slice(0,3).map(x=>`${x.tagName.toLowerCase()}${x.id?'#'+x.id:''}.${[...x.classList].slice(0,2).join('.')} (${Math.round(x.getBoundingClientRect().width)}px)`).join(' | '),document.documentElement.scrollWidth+'>'+W])}
  return out}"""
SCREENS0=[("bill","S.tab='bill';showTab()"),("bill-cart","S.tab='bill';showTab();(()=>{const it=S.items.filter(i=>!i.virtual&&+i.sale>0&&isPc(i.unit)).slice(0,3);it.forEach(i=>quickAdd(i,1))})()"),
  ("bill-2tabs","newTab();(()=>{const it=S.items.find(i=>!i.virtual&&+i.sale>0&&isPc(i.unit));quickAdd(it,2)})()"),("bill-search","document.getElementById('q').value='bik';document.getElementById('q').dispatchEvent(new Event('input',{bubbles:true}))"),
  ("checkout","document.getElementById('q').value='';document.getElementById('q').dispatchEvent(new Event('input',{bubbles:true}));openCheckout()"),
  ("mkt","closeSheet();S.bt=[blankTab()];loadTab(0);S.tab='mkt';showTab()"),("kharid","S.tab='kharid';showTab()"),("stock","S.tab='stock';showTab()"),("udhar","S.tab='udhar';showTab()"),
  ("bills","S.tab='bills';showTab()"),("day","S.tab='day';showTab()"),("label","S.tab='label';showTab()"),("route","S.tab='route';showTab()"),("report","S.tab='report';S.repSel='';showTab()"),
  ("rep-full","S.repSel='full';renderReport()"),("rep-staff","S.repSel='staff';renderReport()"),("rep-items","S.repSel='items';renderReport()"),("rep-cldx","S.repSel='cldx';renderReport()"),("rep-sum","S.tab='report';showTab();S.repSel='sum';renderReport()"),("rep-hour","S.tab='report';showTab();S.repSel='hour';renderReport()"),("rep-flags","S.tab='report';showTab();S.repSel='flags';renderReport()"),("rep-rates","S.tab='report';showTab();S.repSel='rates';renderReport()"),("rep-cat","S.tab='report';showTab();S.repSel='cat';renderReport()"),("rep-cust","S.tab='report';showTab();S.repSel='cust';renderReport()"),("rep-aging","S.tab='report';showTab();S.repSel='aging';renderReport()"),("rep-ff","S.tab='report';showTab();S.repSel='ff';renderReport()"),("rep-pvs","S.tab='report';showTab();S.repSel='pvs';renderReport()"),("rep-speed","S.tab='report';showTab();S.repSel='speed';renderReport()"),("rep-night","S.tab='report';showTab();S.repSel='night';renderReport()"),("rep-galla","S.tab='report';showTab();S.repSel='galla';renderReport()"),("rep-rkacc","S.tab='report';showTab();S.repSel='rkacc';renderReport()"),("rep-charts","S.tab='report';showTab();S.repSel='charts';renderReport()"),("rep-profit","S.tab='report';showTab();S.repSel='profit';renderReport()"),("rep-fix","S.tab='report';showTab();S.repSel='fix';renderReport()"),("rep-rkchk","S.tab='report';showTab();S.repSel='rkchk';renderReport()"),("rep-topc","S.tab='report';showTab();S.repSel='topc';renderReport()"),("rep-sleep","S.tab='report';showTab();S.repSel='sleep';renderReport()"),("set","S.repSel='';S.tab='set';showTab()"),
  ("sh-pchk","S.tab='bill';showTab();SPC.open()"),("sh-edit","closeSheet();SR.rateSheet(S.items.find(i=>!i.virtual&&+i.sale>0))"),("sh-ff","closeSheet();window.SFF&&SFF.sheet&&SFF.sheet()"),("sh-disp","closeSheet();window.SDP&&SDP.sheet&&SDP.sheet()"),
  ("sh-rack","closeSheet();window.SRX&&SRX.open&&SRX.open(null,{tab:'jch'})"),("sh-menu","window.SRX&&SRX.close&&SRX.close();closeSheet();window.SMN&&SMN.home&&SMN.home()"),("sh-who","window.SMN&&SMN.closeHome&&SMN.closeHome();document.getElementById('who').click()")]
SCREENS=[x for x in SCREENS0 if x[0] in os.environ.get("ONLY","").split(",")] if os.environ.get("ONLY") else SCREENS0
async def main():
    rep=sys.argv[sys.argv.index("--report")+1] if "--report" in sys.argv else None
    users={"sabziexpress3600@gmail.com":{"uid":"own","pw":"secret123"}}
    res={}
    async with async_playwright() as p:
        b=await p.chromium.launch()
        pg=await page(b,{},users);await owner(pg)
        await pg.evaluate("S.tab='set';showTab()");await pg.wait_for_timeout(300);await pg.click("[data-migrate]");await pg.wait_for_timeout(2500)
        for vw in [int(x) for x in os.environ.get('VW','360,412').split(',')]:
          for th in os.environ.get('TH','light,dark').split(','):
            await pg.set_viewport_size({"width":vw,"height":800})
            await pg.evaluate(f"document.documentElement.dataset.theme='{th}';try{{localStorage.setItem('se_swhint','1')}}catch(e){{}}")
            for nm,js in SCREENS:
                try:
                    await pg.evaluate(f"(()=>{{try{{{js}}}catch(e){{console.log('scr',e)}}}})()");await pg.wait_for_timeout(450)
                    o=await pg.evaluate(AUDIT,nm)
                except Exception as ex:
                    o=[["गलती",str(ex)[:120],""]]
                key=f"{nm}"
                for k,d,m in o:res.setdefault(key,{}).setdefault((k,d+(' · '+m.split(' ',1)[1] if k=='रंग' and ' ' in m else '')),set()).add(f"{vw}{th[0]}")
                if vw==360: await pg.screenshot(path=os.path.join(SHOTS,f"L-{nm}-{th}.png"),full_page=True)
            await pg.evaluate("closeSheet();window.SMN&&SMN.closeHome&&SMN.closeHome();S.repSel='';S.tab='bill';showTab()")
        await b.close()
    lines=[];n=0
    for scr,D in res.items():
        if not D:continue
        lines.append(f"\n### {scr}")
        for (k,d),w in sorted(D.items()):
            n+=1;lines.append(f"- [{k}] {d}  ({', '.join(sorted(w))})")
    txt=f"# डिज़ाइन-जाँच — {n} बातें\n"+"\n".join(lines)
    print(txt)
    if rep:open(rep,"w",encoding="utf-8").write(txt)
    bad=[e for e in errs if "404" not in e]
    if bad:print("JS गलतियाँ:",bad[:5])
    if "--strict" in sys.argv and (n or bad):sys.exit(1)
    print("✅ डिज़ाइन-जाँच पूरी"+(" (बिना गड़बड़)" if not n else f" — {n} बातें देखनी हैं"))
asyncio.run(main())
