/* 📊 SCH — चार्ट-घर (06-12-2026, विक्रम जी: "पूरे ऐप को छान मारो, जहाँ चार्ट/ग्राफ़िक्स चाहिए वहाँ डालो, मालिक को पता चले")
   रिपोर्ट → 🗓️ लंबा हिसाब → "📊 चार्ट-घर"। सिर्फ़ मालिक। Apache ECharts (GTK.ec — ज़रूरत पर लोड)।
   4 चार्ट, हर एक के ऊपर 1-2 लाइन "इससे क्या पता चला" (सीधी भाषा):
     🔥 भीड़ — दिन × घंटा बिक्री (heatmap): कब ज़्यादा साथी/माल चाहिए
     💰 मुनाफ़ा — Pareto: कौन-से सामान कुल मुनाफ़े का 80% देते हैं (+ जिनका खरीद भाव नहीं)
     📦 स्टॉक कितने दिन — पिछले दिनों की बिक्री-गति से (लाल = 3 दिन से कम) → खरीद सूची
     👥 साथी — हर साथी की बिक्री नकद/UPI/उधार + बिल गिनती
   डेटा: days/<d>/bills (मालिक पढ़ सकता है), 7/14/30 दिन; पिछले दिन इसी फोन में याद (आज का नहीं)।
   ब्योरा: docs/गल्ला-लाइव-और-रैक-जाँच-v2-प्रॉम्प्ट-06-12.txt (भाग 3) · जाँच: tests/charts.py */
(function(){
"use strict";
const SCH=window.SCH={tab:"din",n:14,_c:{}};
const num=v=>{const x=+v;return isFinite(x)?x:0};
const R0=v=>Math.round(v);
const E=s=>typeof esc==="function"?esc(s):String(s==null?"":s);
const RS=v=>typeof rs==="function"?rs(v):"₹"+R0(v);
const dAdd=(d,k)=>{const x=new Date(d+"T12:00:00");x.setDate(x.getDate()+k);return typeof today==="function"?today(x):x.toISOString().slice(0,10)};
const DN=["रवि","सोम","मंगल","बुध","गुरु","शुक्र","शनि"];
const hl=h=>(h%12||12)+(h<12?"am":"pm");
const TABS=[["din","📅","रोज़ की बिक्री"],["heat","🔥","भीड़ का समय"],["pareto","💰","मुनाफ़ा किससे"],["cover","📦","स्टॉक कितने दिन"],["staff","👥","साथी-वार"],["bhav","🔴","महँगा आया"]];

/* ---------- डेटा ---------- */
SCH.load=async function(n){const end=typeof today==="function"?today():new Date().toISOString().slice(0,10),out=[];
  for(let k=0;k<n;k++){const d=dAdd(end,-k);let L=d===S.billsDate?S.dayBills:SCH._c[d];
    if(!L){try{L=S.demo||!S.db?[]:(await S.db.collection("days/"+d+"/bills").get()).docs.map(x=>x.data())}catch(e){L=[]}if(d!==end)SCH._c[d]=L}
    out.push(...(L||[]).filter(b=>b&&!b.cancelled&&b.mode!=="inst").map(b=>({...b,_d:d})))}
  return out};
/* हर चार्ट का हिसाब — शुद्ध फ़ंक्शन (टेस्ट इन्हीं को जाँचता है) */
/* 📅 14-12 (डेटा ही ताक़त है, भाग 6): रोज़ की बिक्री — हिसाब-रिपो के reports/dashboard.md जैसा, ऐप में */
SCH.daily=function(bills,n,end){end=end||(typeof today==="function"?today():new Date().toISOString().slice(0,10));const M={};
  bills.forEach(b=>{const d=b._d||"";if(d)M[d]=(M[d]||0)+num(b.total)});const days=[];for(let k=n-1;k>=0;k--)days.push(dAdd(end,-k));
  const tot=days.map(d=>R0(M[d]||0)),on=tot.filter(v=>v>0),avg=on.length?R0(on.reduce((a,v)=>a+v,0)/on.length):0;let bi=-1;tot.forEach((v,i)=>{if(bi<0||v>tot[bi])bi=i});
  return {days,tot,avg,sum:tot.reduce((a,v)=>a+v,0),best:bi>=0&&tot[bi]>0?{d:days[bi],v:tot[bi]}:null,nd:on.length}};
/* 🔴 महँगा आया — ताले वाली ख़रीद-बही (SPC.khAll → bhav.items {iid:{c,p,s,d}}) से: पिछली ख़रीद से 3%+ महँगा। सिर्फ़ मालिक। */
SCH.rise=function(items){const L=[];let down=0;Object.entries(items||{}).forEach(([id,o])=>{if(!o||!(num(o.p)>0)||!(num(o.c)>0))return;const ch=Math.round((num(o.c)-num(o.p))/num(o.p)*1000)/10;
    if(ch>3){const it=typeof item==="function"?item(id):null;L.push({id,nm:it?(it.short||it.name):id,c:num(o.c),p:num(o.p),ch,s:o.s||"",d:o.d||""})}else if(ch<-3)down++});
  return {L:L.sort((a,b)=>b.ch-a.ch),down}};
SCH.heat=function(bills){const M={},cnt={};let mx=0;
  bills.forEach(b=>{const t=new Date(b.ts||0),k=t.getDay()+"_"+t.getHours();M[k]=(M[k]||0)+num(b.total);cnt[k]=(cnt[k]||0)+1});
  const hs=Object.keys(M).map(k=>+k.split("_")[1]);const h0=Math.min(hs.length?Math.min(...hs):7,9),h1=Math.max(hs.length?Math.max(...hs):22,21);/* 06-12 डिज़ाइन-जाँच: कम बिल पर भी सुबह 9–रात 9 पूरा दिखे (एक ही खंभा नहीं) */
  const data=[];for(let d=0;d<7;d++)for(let h=h0;h<=h1;h++){const v=R0(M[d+"_"+h]||0);mx=Math.max(mx,v);data.push([h-h0,d,v,cnt[d+"_"+h]||0])}
  const byH={},byD={};data.forEach(([x,d,v])=>{byH[x+h0]=(byH[x+h0]||0)+v;byD[d]=(byD[d]||0)+v});
  const topH=Object.entries(byH).sort((a,b)=>b[1]-a[1]).slice(0,2).map(x=>+x[0]).sort((a,b)=>a-b),topD=Object.entries(byD).sort((a,b)=>b[1]-a[1])[0];
  const lowH=Object.entries(byH).filter(x=>x[1]>0).sort((a,b)=>a[1]-b[1])[0];
  return {h0,h1,data,mx,topH,topD:topD?+topD[0]:null,lowH:lowH?+lowH[0]:null}};
SCH.pareto=function(bills){const P={};let noCost=0;
  bills.forEach(b=>(b.lines||[]).forEach(l=>{if(l.free)return;const o=P[l.id]||(P[l.id]={id:l.id,name:l.name||l.id,p:0,amt:0,qty:0});o.amt+=num(l.amt);o.qty+=num(l.qty);
    if(num(l.cost)>0)o.p+=(num(l.rate)-num(l.cost))*num(l.qty);else{o.nc=1;noCost+=num(l.amt)}}));
  const L=Object.values(P).filter(o=>o.p>0).sort((a,b)=>b.p-a.p),tot=L.reduce((a,o)=>a+o.p,0);let c=0,k80=0;
  L.forEach((o,i)=>{c+=o.p;o.cum=tot?Math.round(c/tot*1000)/10:0;if(!k80&&o.cum>=80)k80=i+1});
  const loss=Object.values(P).filter(o=>o.p<0).sort((a,b)=>a.p-b.p).slice(0,5);
  return {L,tot:R0(tot),k80,n:Object.keys(P).length,noCost:R0(noCost),loss}};
SCH.cover=function(bills,n){const Q={};bills.forEach(b=>(b.lines||[]).forEach(l=>{Q[l.id]=(Q[l.id]||0)+num(l.qty)}));
  const L=[];(S.items||[]).forEach(it=>{if(it.virtual||it.active===false)return;const sold=Q[it.id]||0;if(!(sold>0))return;
    let st=null;try{st=window.SBC&&SBC.stock?SBC.stock(it):(typeof stockLeft==="function"?stockLeft(it.id):null)}catch(e){}if(st==null)return;
    const perDay=sold/n,days=perDay>0?Math.max(0,st)/perDay:null;if(days==null)return;
    L.push({id:it.id,name:it.short||it.name,st:Math.round(st*100)/100,perDay:Math.round(perDay*100)/100,days:Math.round(days*10)/10,need:Math.max(0,Math.ceil(perDay*7-Math.max(0,st)))})});
  L.sort((a,b)=>a.days-b.days);return {L,red:L.filter(x=>x.days<3).length,amber:L.filter(x=>x.days>=3&&x.days<7).length}};
SCH.staff=function(bills){const M={};bills.forEach(b=>{const k=b.byName||"—",o=M[k]||(M[k]={name:k,n:0,cash:0,upi:0,ud:0,tot:0,rc:0});o.n++;
    o.cash+=num(b.pay&&b.pay.cash);o.upi+=num(b.pay&&b.pay.upi);o.ud+=num(b.pay&&b.pay.udhar);o.tot+=num(b.total);if(b.rateChanged||b.disc)o.rc++});
  return Object.values(M).map(o=>({...o,cash:R0(o.cash),upi:R0(o.upi),ud:R0(o.ud),tot:R0(o.tot),avg:o.n?R0(o.tot/o.n):0})).sort((a,b)=>b.tot-a.tot)};

/* ---------- रिपोर्ट का हिस्सा ---------- */
SCH.html=function(){setTimeout(SCH.draw,30);
  return `<div class="sch"><div class="sch-t" role="tablist">${TABS.map(([k,e,t])=>`<button type="button" role="tab" class="chip" data-scht="${k}" aria-pressed="${SCH.tab===k}">${e} ${t}</button>`).join("")}</div>
    <div class="sch-n">${[7,14,30,"fy"].map(n=>`<button type="button" class="chip" data-schn="${n}" aria-pressed="${SCH.n===n||(n==="fy"&&SCH.fy)}">${n==="fy"?"📅 वित्त वर्ष":n+" दिन"}</button>`).join("")}</div>
    <div class="sch-i" id="schInfo"><p class="note">लोड हो रहा है…</p></div><div class="sch-c" id="schCh" role="img" aria-label="चार्ट"></div><div id="schList"></div></div>`};
SCH.draw=async function(){const box=document.getElementById("schCh");if(!box)return;const info=document.getElementById("schInfo"),list=document.getElementById("schList");
  const tab=SCH.tab,n=SCH.n;let bills=[];
  if(tab==="bhav"){let J=null;try{J=window.SPC&&SPC.khAll?await SPC.khAll():null}catch(e){}if(!document.getElementById("schCh")||SCH.tab!==tab)return;
    const X=SCH.rise(J&&J.bhav&&J.bhav.items);list.innerHTML="";
    if(!J){info.innerHTML='<p class="sch-x o">🔒 ख़रीद-बही नहीं खुली (सिर्फ़ मालिक के फ़ोन पर, ऐप अपडेट के बाद)</p>';box.innerHTML="";return}
    info.innerHTML=X.L.length?`<p class="sch-x">🔴 <b>${X.L.length} सामान</b> पिछली ख़रीद से 3% से ज़्यादा महँगे आए${X.down?` · ${X.down} सस्ते हुए`:""} — दुकान से बात करें या दूसरी दुकान देखें। (पूरा हिसाब निजी हिसाब-रिपो की ख़रीद-रिपोर्ट में)</p>`:`<p class="sch-x">✅ जुड़े सामान में कोई महँगा नहीं आया${X.down?` · ${X.down} सस्ते हुए`:""}</p>`;
    if(!X.L.length){box.innerHTML="";return}const L=X.L.slice(0,15);box.style.height=Math.max(200,L.length*26+40)+"px";
    var opt0={tooltip:{trigger:"axis",confine:true,axisPointer:{type:"shadow"},formatter:ps=>{const o=L[ps[0].dataIndex];return `<b>${E(o.nm)}</b><br>${RS(o.p)} → <b>${RS(o.c)}</b> (+${o.ch}%)<br>${E(o.s)} · ${E(o.d)}`}},
      grid:{left:118,right:44,top:8,bottom:24},xAxis:{type:"value",axisLabel:{fontSize:10,formatter:"{value}%"}},yAxis:{type:"category",inverse:true,data:L.map(o=>String(o.nm).slice(0,18)),axisLabel:{fontSize:10}},
      series:[{type:"bar",barMaxWidth:18,data:L.map(o=>({value:o.ch,itemStyle:{color:"#dc3c3d",borderRadius:[0,4,4,0]}})),label:{show:true,position:"right",fontSize:10,formatter:p=>"+"+L[p.dataIndex].ch+"%"}}]}}
  else{try{bills=await SCH.load(n)}catch(e){}}
  if(!document.getElementById("schCh")||SCH.tab!==tab||SCH.n!==n)return;/* बीच में टैब बदल गया */
  if(tab!=="bhav"&&!bills.length){info.innerHTML='<p class="note">इन दिनों का कोई बिल नहीं मिला</p>';box.innerHTML="";list.innerHTML="";return}
  let opt=tab==="bhav"?opt0:null;
  if(tab==="din"){const Dy=SCH.daily(bills,n);
    info.innerHTML=`<p class="sch-x">📅 ${n} दिन की बिक्री <b>${RS(Dy.sum)}</b> · बिक्री वाले ${Dy.nd} दिन का औसत <b>${RS(Dy.avg)}</b>${Dy.best?` · सबसे ज़्यादा <b>${E(Dy.best.d.slice(8))}/${E(Dy.best.d.slice(5,7))}</b> को ${RS(Dy.best.v)}`:""}</p>`;
    opt={tooltip:{trigger:"axis",confine:true,axisPointer:{type:"shadow"},formatter:ps=>`<b>${Dy.days[ps[0].dataIndex]}</b><br>${RS(Dy.tot[ps[0].dataIndex])}`},grid:{left:44,right:10,top:16,bottom:30},
      xAxis:{type:"category",data:Dy.days.map(d=>+d.slice(8)+"/"+(+d.slice(5,7))),axisLabel:{fontSize:10}},yAxis:{type:"value",axisLabel:{fontSize:10,formatter:v=>v>=1000?Math.round(v/100)/10+"k":v}},
      series:[{type:"bar",barMaxWidth:28,data:Dy.tot.map(v=>({value:v,itemStyle:{color:"#257de0",borderRadius:[4,4,0,0]}})),markLine:Dy.avg?{silent:true,symbol:"none",lineStyle:{type:"dashed",color:"#666"},label:{formatter:"औसत",fontSize:9},data:[{yAxis:Dy.avg}]}:undefined}]};list.innerHTML=""}
  else if(tab==="heat"){const H=SCH.heat(bills);
    info.innerHTML=`<p class="sch-x">🔥 सबसे ज़्यादा बिक्री <b>${H.topH.map(hl).join(" और ")}</b> के घंटे में${H.topD!=null?`, और <b>${DN[H.topD]}वार</b> को`:""} — उस समय काउंटर पर पूरा साथी और भरा रैक रखें।${bills.length<15?` <small class="note">(अभी सिर्फ़ ${bills.length} बिल — 2-3 दिन बाद तस्वीर साफ़ बनेगी)</small>`:""}${H.lowH!=null?` सबसे सुस्त: ${hl(H.lowH)}.`:""}</p>`;
    const X=[];for(let h=H.h0;h<=H.h1;h++)X.push(hl(h));
    opt={tooltip:{position:"top",confine:true,formatter:p=>`<b>${DN[p.value[1]]} · ${X[p.value[0]]}</b><br>${RS(p.value[2])} · ${p.value[3]} बिल`},grid:{left:44,right:8,top:8,bottom:60},
      xAxis:{type:"category",data:X,splitArea:{show:false},axisLabel:{fontSize:9,interval:0,rotate:45}},yAxis:{type:"category",data:DN,splitArea:{show:false},axisLabel:{fontSize:11}},
      visualMap:{min:0,max:Math.max(1,H.mx),calculable:false,orient:"horizontal",left:"center",bottom:0,itemHeight:120,itemWidth:10,text:["ज़्यादा","कम"],textStyle:{fontSize:10},inRange:{color:["#f8fafc","#fde68a","#f97316","#b91c1c"]}},
      series:[{type:"heatmap",data:H.data,label:{show:false},emphasis:{itemStyle:{borderColor:"#111",borderWidth:1}}}]};list.innerHTML=""}
  else if(tab==="pareto"){const P=SCH.pareto(bills),L=P.L.slice(0,20);
    info.innerHTML=P.L.length?`<p class="sch-x">💰 ${n} दिन का मुनाफ़ा <b>${RS(P.tot)}</b> — इसका 80% सिर्फ़ <b>${P.k80} सामान</b> से (कुल ${P.n} बिके)। इन्हें कभी खत्म न होने दें, आगे-सामने रखें।</p>${P.noCost?`<p class="sch-x o">⚠ ${RS(P.noCost)} की बिक्री का खरीद भाव ऐप में नहीं — उनका मुनाफ़ा नहीं गिना (🛠️ सुधार से भरें)</p>`:""}`
      :`<p class="sch-x o">⚠ किसी बिके सामान का खरीद भाव नहीं — मुनाफ़ा नहीं बन सकता</p>`;
    opt={tooltip:{trigger:"axis",confine:true,axisPointer:{type:"shadow"},formatter:ps=>{const o=L[ps[0].dataIndex];return `<b>${E(o.name)}</b><br>मुनाफ़ा ${RS(o.p)} · बिक्री ${RS(o.amt)}<br>यहाँ तक कुल का ${o.cum}%`}},
      grid:{left:40,right:36,top:24,bottom:86},legend:{top:0,textStyle:{fontSize:10},data:["मुनाफ़ा ₹","जोड़ %"]},
      xAxis:{type:"category",data:L.map(o=>String(o.name).slice(0,14)),axisLabel:{fontSize:9,interval:0,rotate:55}},
      yAxis:[{type:"value",axisLabel:{fontSize:10,formatter:v=>v>=1000?Math.round(v/100)/10+"k":v}},{type:"value",max:100,axisLabel:{fontSize:10,formatter:"{value}%"},splitLine:{show:false}}],
      series:[{name:"मुनाफ़ा ₹",type:"bar",data:L.map((o,i)=>({value:R0(o.p),itemStyle:{color:i<P.k80?"#15803d":"#86efac",borderRadius:[4,4,0,0]}}))},
        {name:"जोड़ %",type:"line",yAxisIndex:1,data:L.map(o=>o.cum),smooth:true,symbolSize:5,lineStyle:{color:"#1e3a8a"},itemStyle:{color:"#1e3a8a"},markLine:{silent:true,symbol:"none",lineStyle:{type:"dashed",color:"#dc2626"},label:{formatter:"80%",fontSize:9},data:[{yAxis:80}]}}]};
    list.innerHTML=P.loss.length?`<h4 class="sch-h">📉 घाटे में बिके (बिक्री भाव < खरीद भाव)</h4><div class="list">${P.loss.map(o=>`<div class="li"><div class="mid"><b>${E(o.name)}</b><span>बिक्री ${RS(o.amt)}</span></div><div class="rt" style="color:#dc2626">${RS(o.p)}</div></div>`).join("")}</div>`:""}
  else if(tab==="cover"){const C=SCH.cover(bills,n),L=C.L.slice(0,20);
    info.innerHTML=C.L.length?`<p class="sch-x">📦 पिछले ${n} दिन की बिक्री-गति से: <b style="color:#dc2626">${C.red} सामान 3 दिन से पहले खत्म</b>${C.amber?`, ${C.amber} एक हफ़्ते में`:""}। नीचे "7 दिन के लिए खरीदें" की गिनती।</p>`
      :`<p class="sch-x o">स्टॉक वाले बिके सामान नहीं मिले (स्टॉक गिनती चालू हो तभी यह चार्ट बनता है)</p>`;
    opt=L.length?{tooltip:{trigger:"axis",confine:true,axisPointer:{type:"shadow"},formatter:ps=>{const o=L[ps[0].dataIndex];return `<b>${E(o.name)}</b><br>स्टॉक ${o.st} · रोज़ ~${o.perDay} बिकता<br>≈ ${o.days} दिन चलेगा${o.need?`<br>7 दिन के लिए ${o.need} और लें`:""}`}},
      grid:{left:118,right:30,top:8,bottom:24},xAxis:{type:"value",name:"दिन",nameTextStyle:{fontSize:10},axisLabel:{fontSize:10}},
      yAxis:{type:"category",inverse:true,data:L.map(o=>String(o.name).slice(0,18)),axisLabel:{fontSize:10}},
      series:[{type:"bar",data:L.map(o=>({value:Math.min(o.days,30),itemStyle:{color:o.days<3?"#dc2626":o.days<7?"#f59e0b":"#16a34a",borderRadius:[0,4,4,0]}})),label:{show:true,position:"right",fontSize:10,formatter:p=>L[p.dataIndex].days+"d"}}]}:null;
    box.style.height=L.length?Math.max(200,L.length*24+40)+"px":"";
    list.innerHTML=C.L.filter(x=>x.need>0).length?`<h4 class="sch-h">🛒 7 दिन के लिए खरीदें</h4><div class="list">${C.L.filter(x=>x.need>0).slice(0,25).map(o=>`<div class="li"><div class="mid"><b>${E(o.name)}</b><span>स्टॉक ${o.st} · रोज़ ~${o.perDay} · ${o.days} दिन</span></div><div class="rt"><b>+${o.need}</b></div></div>`).join("")}</div>`:""}
  else if(tab==="staff"){const L=SCH.staff(bills);
    info.innerHTML=`<p class="sch-x">👥 ${n} दिन: ${L.map(o=>`<b>${E(o.name)}</b> ${RS(o.tot)} (${o.n} बिल)`).join(" · ")}</p>`;
    opt={tooltip:{trigger:"axis",confine:true,axisPointer:{type:"shadow"},formatter:ps=>{const o=L[ps[0].dataIndex];return `<b>${E(o.name)}</b> · ${o.n} बिल · औसत ${RS(o.avg)}<br>नकद ${RS(o.cash)} · UPI ${RS(o.upi)} · उधार ${RS(o.ud)}${o.rc?`<br>⚠ भाव बदला/छूट: ${o.rc} बिल`:""}`}},
      legend:{top:0,textStyle:{fontSize:10}},grid:{left:44,right:10,top:28,bottom:30},xAxis:{type:"category",data:L.map(o=>o.name),axisLabel:{fontSize:11}},
      yAxis:{type:"value",axisLabel:{fontSize:10,formatter:v=>v>=1000?Math.round(v/100)/10+"k":v}},
      series:[["नकद","cash","#16a34a"],["UPI","upi","#2563eb"],["उधार","ud","#dc2626"]].map(([nm,k,c])=>({name:nm,type:"bar",stack:"s",barMaxWidth:44,itemStyle:{color:c},data:L.map(o=>o[k])}))};
    list.innerHTML=L.some(o=>o.rc)?`<p class="sch-x o">⚠ भाव बदले / छूट वाले बिल: ${L.filter(o=>o.rc).map(o=>E(o.name)+" "+o.rc).join(" · ")} — रिपोर्ट "रेट बदले / छूट" में देखें</p>`:""}
  if(!opt){box.innerHTML="";return}
  try{await GTK.ec()}catch(e){box.innerHTML='<p class="note" style="margin:6px">चार्ट लोड नहीं हुआ — ऐप अपडेट करें (ऊपर का हिसाब सही है)</p>';return}
  if(!document.getElementById("schCh"))return;
  try{const ec=window.echarts;let c=ec.getInstanceByDom(box);if(!c){c=ec.init(box,null,{renderer:"canvas"});try{new ResizeObserver(()=>c.resize()).observe(box)}catch(x){}}
    c.setOption({animationDuration:400,textStyle:{fontFamily:'"Mukta","Baloo 2",sans-serif'},...opt},true);c.resize();SCH._ch=c}
  catch(err){console.warn("sch",err);box.innerHTML='<p class="note" style="margin:6px">चार्ट नहीं बना — ऊपर का हिसाब सही है</p>'}};
document.addEventListener("click",e=>{let b;
  if((b=e.target.closest("[data-scht]"))){SCH.tab=b.dataset.scht;document.querySelectorAll("[data-scht]").forEach(x=>x.setAttribute("aria-pressed",x===b));const c=document.getElementById("schCh");if(c){c.style.height="";try{const i=window.echarts&&echarts.getInstanceByDom(c);i&&i.dispose()}catch(x){}}SCH.draw();return}
  if((b=e.target.closest("[data-schn]"))){const v=b.dataset.schn;SCH.fy=v==="fy";if(SCH.fy){const t=typeof today==="function"?today():new Date().toISOString().slice(0,10),y=+t.slice(0,4),m=+t.slice(5,7);SCH.n=Math.round((new Date(t+"T12:00:00")-new Date(((m>=4?y:y-1)+"-04-01")+"T12:00:00"))/864e5)+1}else SCH.n=+v;document.querySelectorAll("[data-schn]").forEach(x=>x.setAttribute("aria-pressed",x===b));SCH.draw()}});
const css=document.createElement("style");css.textContent=`
.sch-t,.sch-n{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 8px}.sch-t .chip{font-weight:700}.sch-n .chip{padding:5px 11px;font-size:13px}
.sch-x{margin:0 0 6px;font-size:14px;line-height:1.45}.sch-x.o{color:#9a3412;background:#fff7ed;border-radius:10px;padding:6px 9px}
.sch-c{height:300px;margin:4px -4px 6px;min-width:0}.sch-h{margin:12px 0 6px;font-size:14.5px}`;
document.head.appendChild(css);
})();
