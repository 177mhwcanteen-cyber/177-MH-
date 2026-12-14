/* 📋 सामान-पत्री + 📈 भाव का इतिहास (14-12-2026, विक्रम जी: "हर सामान पर नज़र — ख़रीद भाव, MRP, बिक्री, सबसे सस्ता सप्लायर,
   स्कीम, कब मँगाना — सब एक-दूसरे से जुड़ा"; "हर सामान पर 📈 भाव का इतिहास ग्राफ़ (सिर्फ़ मालिक)") — window.SPT
   ⛔ सिर्फ़ मालिक: ख़रीद भाव/सप्लायर ताले वाली बही (SPC.khLoad → bhav.items + bhav.h) से — साथी के फ़ोन पर कभी नहीं।
   bhav.h[iid] = [[तारीख़, 1 पीस ₹, दुकान, पुराना बिल 0/1, स्कीम?], …] (scripts/bahi.py build)। पुराने बिल (purana) ग्राफ़ पर खोखले गोले।
   बिक्री: पिछले 28 दिन SRR.fetch (दिन-वार याद) → SIV.stat; स्टॉक S.pstock; मँगाना = 7 दिन से कम चले तो 14 दिन का माल (SIV जैसा)।
   ⚠ नियम 16: यहाँ सिर्फ़ सलाह — कोई रोक नहीं। खुलता है: ✏️ भाव-पॉपअप (SPC.editPop) की 📒 पंक्ति → "📋 सामान-पत्री"। जाँच: tests/patri.py */
window.SPT=(function(){"use strict";const SPT={};
const n=v=>{const x=parseFloat(String(v==null?"":v).replace(",","."));return isFinite(x)?x:0},R2=v=>Math.round(n(v)*100)/100;
const E=s=>typeof esc==="function"?esc(s):String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const RS=v=>typeof rs==="function"?rs(v):"₹"+R2(v);
const T=()=>typeof today==="function"?today():new Date().toISOString().slice(0,10);
const own=()=>typeof S!=="undefined"&&!!S.isOwner;
const IT=id=>typeof item==="function"?item(id):null;
const NM=it=>!it?"":(window.SE&&SE.capNm?SE.capNm(it.short||it.name||""):(it.short||it.name||""));
const dAdd=(d,k)=>{const x=new Date(d+"T12:00:00Z");x.setUTCDate(x.getUTCDate()+k);return x.toISOString().slice(0,10)};
const dDiff=(a,b)=>Math.round((Date.parse(a+"T12:00:00Z")-Date.parse(b+"T12:00:00Z"))/864e5);
const DD=d=>String(d||"").split("-").reverse().join("-");
SPT.DAYS=28;SPT.COVER=7;SPT.BUY=14;
SPT.stat=function(bills,id){let q=0,amt=0,nb=0;for(const b of bills||[]){if(!b||b.cancelled||b.mode==="inst")continue;
    for(const l of b.lines||[]){if(!l||!l.id)continue;let k=l.id,x=n(l.qty);const it=IT(k);if(it&&it.packOf&&n(it.perPack)>0){k=it.packOf;x*=n(it.perPack)}
      if(k!==id)continue;q+=x;amt+=n(l.amt!=null?l.amt:x*n(l.rate));nb++}}return {q:R2(q),amt:R2(amt),nb}};

/* ---------- शुद्ध हिसाब (टेस्ट सीधा जाँचता है) ---------- */
SPT.calc=function(it,kh,bills,o){o=o||{};kh=kh||{};const id=it&&it.id;const d0=o.d||T(),days=Math.max(1,n(o.days)||SPT.DAYS);
  const H=((kh.h||{})[id]||[]).map(r=>({d:String(r[0]||""),c:n(r[1]),s:String(r[2]||""),old:!!r[3],sch:r[4]?String(r[4]):""})).filter(r=>r.c>0&&r.d).sort((a,b)=>a.d<b.d?-1:a.d>b.d?1:0);
  const k=(kh.items||{})[id]||null,last=H.length?H[H.length-1]:(k?{d:k.d||"",c:n(k.c),s:k.s||"",old:false,sch:""}:null);
  let prev=null;if(H.length>1){for(let i=H.length-2;i>=0;i--)if(Math.abs(H[i].c-last.c)>0.004){prev=H[i];break}}else if(k&&n(k.p)>0)prev={c:n(k.p),d:"",s:""};
  /* दुकान-वार: आख़िरी भाव, सबसे कम, कितनी बार */
  const SM={};H.forEach(r=>{const x=SM[r.s]||(SM[r.s]={s:r.s,n:0,lo:r.c,hi:r.c,c:r.c,d:r.d});x.n++;x.lo=Math.min(x.lo,r.c);x.hi=Math.max(x.hi,r.c);if(r.d>=x.d){x.c=r.c;x.d=r.d}});
  const sup=Object.values(SM).sort((a,b)=>a.c-b.c||(a.d<b.d?1:-1));
  const best=sup.length?sup[0]:null;
  const cost=last?last.c:n(it.cost),sale=n(it.sale),mrp=n(it.mrp);
  const mPct=cost>0&&sale>0?Math.round((sale-cost)/cost*1000)/10:null,mRs=cost>0&&sale>0?R2(sale-cost):null;
  const st=SPT.stat(bills,id),daily=st.q/days;
  const stock=it.track?(o.stock!=null?n(o.stock):((typeof S!=="undefined"&&S.pstock&&S.pstock[id])?n(S.pstock[id].qty):0)):null;
  const cover=stock==null?null:daily>0?R2(stock/daily):(stock>0?999:0);
  const low=n(it.min)>0?n(it.min):5;
  let need=0;if(stock!=null&&(daily>0||stock<=low)&&((cover!=null&&cover<SPT.COVER)||stock<=low))need=Math.max(Math.ceil(daily*SPT.BUY-stock),stock<=low&&daily>0?Math.ceil(low*2-stock):0,0);
  const sch=H.filter(r=>r.sch).slice(-5).reverse();
  /* 💡 सलाह — जुड़ी हुई बातें, सबसे ज़रूरी पहले */
  const A=[];
  if(cost>0&&sale>0&&sale<cost-0.009)A.push(["r",`📉 बिक्री ${RS(sale)} ख़रीद ${RS(cost)} से कम — हर पीस पर ${RS(cost-sale)} घाटा`]);
  if(mrp>0&&sale>mrp+0.009)A.push(["r",`⛔ बिक्री ${RS(sale)} MRP ${RS(mrp)} से ज़्यादा`]);
  if(last&&prev&&last.c>prev.c+0.004)A.push(["r",`🔴 पिछली बार से ${RS(last.c-prev.c)} (${Math.round((last.c/prev.c-1)*100)}%) महँगा आया — ${E(last.s)}, ${DD(last.d)}`]);
  if(best&&last&&best.s!==last.s&&best.c<last.c*0.98)A.push(["g",`🟢 ${E(best.s)} से ${RS(best.c)} में आया था (${DD(best.d)}) — अभी वाले से ${RS(last.c-best.c)} सस्ता; अगली बार वहाँ से भी भाव पूछें`]);
  if(mPct!=null&&mPct>=0&&mPct<5)A.push(["o",`🟠 मुनाफ़ा सिर्फ़ ${mPct}% (${RS(mRs)} प्रति ${E(it.unit||"पीस")})`]);
  if(mrp>0&&cost>0&&sale>0&&sale<mrp-0.009&&mPct!=null&&mPct<8)A.push(["o",`💡 MRP ${RS(mrp)} तक भाव रखा जा सकता है — अभी ${RS(mrp-sale)} नीचे`]);
  if(need>0)A.push(["o",`🛒 ${cover!=null&&cover<999?R2(cover)+" दिन का माल बचा":"माल कम"} — ${need} ${E(it.unit||"")} मँगाएँ (${SPT.BUY} दिन का)`]);
  if(stock!=null&&stock>0&&st.q===0)A.push(["n",`🪦 ${days} दिन में एक भी नहीं बिका — अभी और न मँगाएँ`]);
  if(sch.length)A.push(["g",`🎁 स्कीम: ${E(sch[0].sch)} (${E(sch[0].s)}, ${DD(sch[0].d)})`]);
  if(!H.length&&!k)A.push(["n","📒 ख़रीद-बही में अभी इसका कोई बिल नहीं जुड़ा — बिल की फोटो दें तो भाव का इतिहास बनेगा"]);
  if(!A.length)A.push(["g","✅ सब ठीक — भाव, MRP और स्टॉक में कोई गड़बड़ नहीं"]);
  return {id,H,last,prev,sup,best,cost,sale,mrp,mPct,mRs,q:st.q,amt:st.amt,nb:st.nb,days,daily:R2(daily),stock,cover,need,sch,A,old:H.filter(r=>r.old).length}};

/* ---------- दिखाना ---------- */
const V={it:null,bills:null,ts:0};
SPT.isOpen=()=>!!document.querySelector(".spt");
SPT.load=async function(){if(V.bills&&Date.now()-V.ts<5*60e3)return V.bills;const to=T(),from=dAdd(to,-(SPT.DAYS-1));
  try{V.bills=window.SRR&&SRR.fetch?await SRR.fetch(from,to):((typeof S!=="undefined"&&S.dayBills)||[]);V.ts=Date.now()}catch(e){V.bills=V.bills||[]}return V.bills};
const kpi=(l,v,c)=>`<div class="spt-k${c?" "+c:""}"><small>${l}</small><b>${v}</b></div>`;
SPT.html=function(it,R){const u=E(it.unit||"");
  return `<div class="spt-kp">${kpi("ख़रीद",R.cost>0?RS(R.cost):"—",R.prev&&R.last&&R.last.c>R.prev.c?"r":"")}${kpi("बिक्री",R.sale>0?RS(R.sale):"—")}${kpi("MRP",R.mrp>0?RS(R.mrp):"—")}${kpi("मुनाफ़ा",R.mPct==null?"—":R.mPct+"%",R.mPct==null?"":R.mPct<0?"r":R.mPct<5?"o":"g")}</div>
  <div class="spt-a">${R.A.map(([c,t])=>`<p class="${c}">${t}</p>`).join("")}</div>
  <h4 class="spt-h">📈 भाव का इतिहास <small>${R.H.length} बार${R.old?` · ${R.old} पुराने बिल (खोखले गोले)`:""}</small></h4>
  ${R.H.length?SPT.meanH(R)+`<div class="spt-ch" id="sptCh" role="img" aria-label="ख़रीद भाव का ग्राफ़"></div>`:`<p class="note">अभी इतिहास नहीं — पुराने बिल की फोटो दें तो यहाँ ग्राफ़ बनेगा।</p>`}
  ${R.sup.length?`<h4 class="spt-h">🏪 किस दुकान से कितने में</h4>${R.sup.length>1?SPT.meanS(R)+`<div class="spt-ch s" id="sptSup" style="height:${Math.min(240,R.sup.length*34+36)}px" role="img" aria-label="दुकान-वार आख़िरी भाव"></div>`:""}<div class="siv-w"><table class="spt-t"><thead><tr><th>दुकान</th><th>आख़िरी</th><th>सबसे कम</th><th>बार</th><th>कब</th></tr></thead><tbody>${R.sup.map((x,i)=>`<tr${i===0&&R.sup.length>1?' class="g"':""}><th>${i===0&&R.sup.length>1?"🟢 ":""}${E(x.s||"—")}</th><td>${RS(x.c)}</td><td>${RS(x.lo)}</td><td>${x.n}</td><td>${E(DD(x.d))}</td></tr>`).join("")}</tbody></table></div>`:""}
  ${R.sch.length>1?`<h4 class="spt-h">🎁 स्कीम</h4><ul class="spt-l">${R.sch.map(x=>`<li>${E(x.sch)} <small>${E(x.s)} · ${E(DD(x.d))}</small></li>`).join("")}</ul>`:""}
  <h4 class="spt-h">🧾 बिक्री और स्टॉक <small>पिछले ${R.days} दिन</small></h4>
  <div class="spt-kp">${kpi("बिका",`${R2(R.q)} ${u}`)}${kpi("रोज़",R2(R.daily))}${kpi("अभी स्टॉक",R.stock==null?"गिनती नहीं":R2(R.stock))}${kpi("चलेगा",R.cover==null?"—":R.cover>=999?"बहुत":R2(R.cover)+" दिन",R.cover!=null&&R.cover<SPT.COVER?"o":"")}</div>
  <div class="spt-b">${R.need>0&&window.SDM&&SDM.bagAdd?`<button type="button" class="big" data-sptbag="${R.need}">🛍 ${R.need} ${u} माँग-थैले में</button>`:""}<button type="button" class="chip" data-sptedit>✏️ भाव बदलें</button></div>`};
SPT.open=async function(it){if(!it||!own())return;const sh=document.getElementById("sheet");if(!sh)return;V.it=it;
  const hd=document.querySelector("header"),top=hd?Math.max(8,Math.round(hd.getBoundingClientRect().bottom)+6):60;
  sh.innerHTML=`<div class="qscrim" data-close></div><div class="qpop spt" style="top:${top}px;max-height:calc(100dvh - ${top+10}px)" role="dialog" aria-label="${E(NM(it))} — सामान-पत्री">
    <div class="qh">${typeof tileHTML==="function"?tileHTML(it):""}<div class="qn"><b>📋 ${E(NM(it))}</b><span>सामान-पत्री · सिर्फ़ आपको दिखती है</span></div><button class="x" data-close aria-label="बंद करें">✕</button></div>
    <div id="sptBody"><p class="note">⏳ ख़रीद-बही और ${SPT.DAYS} दिन की बिक्री देख रहे हैं…</p></div></div>`;
  sh.onclick=e=>{const t=e.target;if(t.closest("[data-close]")){if(typeof closeSheet==="function")closeSheet();return}
    if(t.closest("[data-sptedit]")){if(window.SPC&&SPC.editPop)SPC.editPop(it);return}
    const b=t.closest("[data-sptbag]");if(b&&window.SDM&&SDM.bagAdd){b.disabled=true;SDM.bagAdd(it.id,n(b.dataset.sptbag)).then(r=>{b.textContent=r?"✓ थैले में जुड़ा":"दोबारा दबाएँ";if(!r)b.disabled=false})}};
  sh.oninput=null;sh.onkeydown=null;
  const [kh,bills]=await Promise.all([window.SPC&&SPC.khLoad?SPC.khLoad():Promise.resolve({}),SPT.load()]);
  if(V.it!==it||!SPT.isOpen())return;const R=SPT.calc(it,kh,bills);SPT.last=R;
  const body=document.getElementById("sptBody");if(!body)return;body.innerHTML=SPT.html(it,R);if(R.H.length)SPT.draw(R)};
/* 💡 इसका मतलब (14-12 चार्ट-किट) — ग्राफ़ के ऊपर एक लाइन */
const MN=t=>window.SCK?SCK.mean(t):`<p class="note">💡 ${t}</p>`;
SPT.meanH=function(R){const L=R.last,P=R.prev;let t="";
  if(L&&P&&P.c>0){const ch=Math.round((L.c-P.c)/P.c*1000)/10;t=ch>0?`पिछली बार से <b>${ch}% महँगा</b> (${RS(P.c)} → ${RS(L.c)})`:ch<0?`पिछली बार से <b>${-ch}% सस्ता</b> (${RS(P.c)} → ${RS(L.c)})`:`भाव वही ${RS(L.c)}`}
  else if(L)t=`आख़िरी ख़रीद ${RS(L.c)}`;
  if(R.mPct!=null)t+=` · बिक्री पर मुनाफ़ा <b>${R.mPct}%</b>`;
  return MN(t+`। केसरिया = ख़रीद भाव, नील डैश = बिक्री, धूसर = MRP${R.old?"; खोखले गोले = पुराने बिल":""}।`)};
SPT.meanS=function(R){const a=R.sup[0],z=R.sup[R.sup.length-1];const pc=a&&a.c>0?Math.round((z.c-a.c)/a.c*1000)/10:0;
  return MN(`अभी सबसे सस्ता <b>${E(a.s||"—")}</b> (${RS(a.c)})${pc>0?` — <b>${E(z.s||"—")}</b> ${pc}% महँगा`:""}। अगली बार पहले सस्ती दुकान से पूछें।`)};
/* 📈 ECharts: ख़रीद भाव (केसरिया = पैसा) तारीख़ पर; पुराने बिल खोखले; बिक्री (नील) और MRP (धूसर) सीधी डैश-लकीर — रंग/अक्षर किट SCK से */
SPT.opt=function(R,t){const pts=R.H.map(r=>({value:[r.d,r.c],r,symbol:r.old?"emptyCircle":"circle",symbolSize:r.old?9:8}));
  const ml=[];if(R.sale>0)ml.push({yAxis:R.sale,name:"बिक्री",lineStyle:{color:t.app,type:"dashed",width:1.5},label:{formatter:"बिक्री ₹"+R2(R.sale),color:t.app,fontSize:12,position:"insideEndTop"}});
  if(R.mrp>0)ml.push({yAxis:R.mrp,name:"MRP",lineStyle:{color:t.other,type:"dotted",width:1.5},label:{formatter:"MRP ₹"+R2(R.mrp),color:t.muted,fontSize:12,position:"insideEndBottom"}});
  const ys=R.H.map(r=>r.c).concat(R.sale>0?[R.sale]:[],R.mrp>0?[R.mrp]:[]),lo=Math.min(...ys),hi=Math.max(...ys),pad=Math.max(1,(hi-lo)*0.15);
  return {animationDuration:300,grid:{left:8,right:12,top:14,bottom:8,containLabel:true},
    tooltip:{trigger:"item",confine:true,formatter:p=>{const r=p.data&&p.data.r;if(!r)return "";return `<b>₹${R2(r.c)}</b> · ${E(DD(r.d))}<br>${E(r.s)}${r.old?"<br>📜 पुराना बिल":""}${r.sch?"<br>🎁 "+E(r.sch):""}`}},
    xAxis:{type:"time",axisLabel:{fontSize:13,formatter:"{dd}-{MM}"},splitLine:{show:false}},
    yAxis:{type:"value",min:Math.max(0,Math.floor(lo-pad)),max:Math.ceil(hi+pad),axisLabel:{fontSize:13}},
    series:[{name:"ख़रीद",type:"line",step:"end",data:pts,keepColor:1,lineStyle:{color:t.money,width:2},itemStyle:{color:t.money,borderColor:t.money,borderWidth:2},
      markLine:ml.length?{symbol:"none",silent:true,data:ml}:undefined}]}};
SPT.supOpt=function(R,t){const L=R.sup.slice(0,8);
  return {grid:{left:8,right:64,top:6,bottom:6,containLabel:true},tooltip:{trigger:"axis",axisPointer:{type:"shadow"},formatter:ps=>{const x=L[ps[0].dataIndex];return `<b>${E(x.s||"—")}</b><br>आख़िरी ${RS(x.c)} · सबसे कम ${RS(x.lo)}<br>${x.n} बार · ${E(DD(x.d))}`}},
    xAxis:{type:"value",show:false},yAxis:{type:"category",inverse:true,data:L.map(x=>String(x.s||"—").slice(0,14))},
    series:[{name:"आख़िरी भाव",type:"bar",barMaxWidth:18,keepColor:1,itemStyle:{color:t.money,borderRadius:[0,4,4,0]},data:L.map(x=>x.c),
      label:{show:true,position:"right",formatter:p=>"₹"+R2(L[p.dataIndex].c)+(p.dataIndex===0?" ✓":"")}}]}};
SPT.draw=async function(R){const box=document.getElementById("sptCh");if(!box)return;
  if(window.SCK){SPT._ch=await SCK.draw(box,t=>SPT.opt(R,t));const sb=document.getElementById("sptSup");if(sb&&R.sup.length>1)SPT._sup=await SCK.draw(sb,t=>SPT.supOpt(R,t));return}
  try{await (window.GTK&&GTK.ec?GTK.ec():Promise.reject(0))}catch(e){box.outerHTML='<p class="note">ग्राफ़ लोड नहीं हुआ — ऐप अपडेट करें (ऊपर की बातें सही हैं)</p>';return}
  if(!document.getElementById("sptCh"))return;
  try{const ec=window.echarts;let c=ec.getInstanceByDom(box);if(!c){c=ec.init(box,null,{renderer:"canvas"});try{new ResizeObserver(()=>c.resize()).observe(box)}catch(x){}}
    c.setOption(SPT.opt(R,{app:"#4f46e5",money:"#ea580c",other:"#9a9caf",muted:"#5f6379"}),true);c.resize();SPT._ch=c}catch(e){}};
const css=document.createElement("style");css.textContent=`
.qpop.spt{overflow-y:auto;overscroll-behavior:contain;gap:8px}
.spt-kp{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
.spt-k{min-width:0;padding:6px 7px;border:1.5px solid var(--line,#e5e7eb);border-radius:12px;background:var(--surface2,#f3f4ff)}
.spt-k small{display:block;font-size:11.5px;font-weight:800;color:var(--muted)}.spt-k b{display:block;font-size:15px;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.spt-k.r b{color:#dc2626}.spt-k.o b{color:#c2410c}.spt-k.g b{color:#15803d}
.spt-a{display:grid;gap:5px}.spt-a p{margin:0;padding:7px 9px;border-radius:10px;font-size:13.5px;line-height:1.45;color:var(--ink);background:var(--surface2,#f3f4ff);border-left:4px solid #9ca3af}
.spt-a p.r{border-left-color:#dc2626}.spt-a p.o{border-left-color:#ea580c}.spt-a p.g{border-left-color:#16a34a}
.spt-h{margin:6px 0 0;font-size:14.5px}.spt-h small{font-weight:600;color:var(--muted);font-size:12px}
.spt-ch{height:210px;width:100%;border:1px solid var(--line,#e5e7eb);border-radius:12px;background:var(--surface,#fff)}
.spt-t{width:100%;border-collapse:collapse;font-size:13px}.spt-t th,.spt-t td{padding:6px 5px;border-bottom:1px solid var(--line,#e5e7eb);text-align:right;white-space:nowrap;color:var(--ink)}
.spt-t th{text-align:left;font-weight:700;white-space:normal}.spt-t thead th{font-size:12px;color:var(--muted)}.spt-t tr.g th,.spt-t tr.g td{color:#15803d;font-weight:800}
.spt-l{margin:0;padding-left:18px;font-size:13px}.spt-l small{color:var(--muted)}
.spt-b{display:flex;gap:8px;flex-wrap:wrap;align-items:center}.spt-b .big{flex:1;min-height:44px}.spt-b .chip{min-height:44px}
@media (max-width:380px){.spt-kp{grid-template-columns:repeat(2,1fr)}}`;
document.head.appendChild(css);
return SPT})();
