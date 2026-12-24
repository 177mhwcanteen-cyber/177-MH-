/* 📊 SRP — रिपोर्ट-क्षेत्र, अंतरराष्ट्रीय ऐप जैसा (06-12-2026, विक्रम जी — योजना भाग D, docs/योजना-बिलिंग-ऊपर-ढाँचा-भाव-पॉपअप-रिपोर्ट-06-12.txt)
   R1 हर रिपोर्ट = कार्ड: शीर्षक + 1 लाइन मतलब → 3-4 KPI टाइल (बड़ा अंक, ▲/▼ % पिछली बराबर अवधि से) → चार्ट (ECharts, GTK.ec) → सिमटी तालिका।
   R2 "दिन" वाली रिपोर्ट तारीख-पट्टी (SRR.barHTML/SRR.range) पर: 📅 बिक्री का सार · ⏰ घंटे-वार · 🧑‍💼 साथी-वार · ⚠️ छूट/भाव वाले बिल।
   R3 हर तालिका: 🔍 खोज · छाँट · ⬇ CSV · 💬 WhatsApp · 🖨️ A4 (SRP.table) · 360px पर पंक्ति = कार्ड।
   R5 तुलना: हर KPI के नीचे पिछली बराबर अवधि से ▲▼।   R6 चार्ट: उधार कितना पुराना · फास्ट फूड टोकन घंटे-वार · खरीद बनाम बिक्री (महीना)।
   R7 साथी-वार कार्ड (बिल, औसत, भाव बदले, रद्द, ✕ हटाए आज, ⚡ बिल-समय)।   R8 ✏️ भाव बदले — पूरी (तारीख + साथी + किस्म फ़िल्टर, priceLog ts≥से)।
   R9 श्रेणी-वार डोनट (BSEG)।   R10 ग्राहक: नए/पुराने/बार-बार/औसत/सोए।   R11 🌙 रात का एक पन्ना (A4/WhatsApp)।   R12 हर कार्ड में "इसका मतलब" + खाली हो तो "क्या करें"।
   D0 सबसे ऊपर ⚠ ज़रूरी पट्टी (रद्द अर्ज़ी · भाव गड़बड़ · गल्ला फ़र्क · बिना स्टॉक) — टैप = वही रिपोर्ट।  ⚡ बिल कितनी जल्दी बना (भाग B5)।
   जुड़ाव: index.html renderReport → SRP.patch(REP,R,ctx) (रिपोर्ट बदले/जोड़े) + SRP.alertHTML(ctx); चार्ट SRP.mount() (renderReport के बाद)।
   जाँच: tests/rpt.py */
(function(){
"use strict";
const SRP=window.SRP={T:{},_ch:{},_c:{},kind:"",who:""};
const n=v=>{const x=parseFloat(v);return isFinite(x)?x:0};
const R2=v=>Math.round(n(v)*100)/100;
const E=s=>typeof esc==="function"?esc(s):String(s==null?"":s);
const RS=v=>typeof rs==="function"?rs(v):"₹"+Math.round(v);
const own=()=>typeof S!=="undefined"&&!!S.isOwner;
const T=d=>typeof today==="function"?today(d):(d||new Date()).toISOString().slice(0,10);
const add=(d,k)=>{const x=new Date(d+"T12:00:00");x.setDate(x.getDate()+k);return T(x)};
const fd=d=>typeof fdate==="function"?fdate(d):d;
const sum=(a,f)=>R2(a.reduce((x,b)=>x+n(f(b)),0));
/* ₹ बड़े अंक: 1.2K / 1.5L */
SRP.k=function(v){const a=Math.abs(n(v)),s=v<0?"−":"";if(a>=1e7)return s+"₹"+(a/1e7).toFixed(1).replace(/\.0$/,"")+"Cr";if(a>=1e5)return s+"₹"+(a/1e5).toFixed(1).replace(/\.0$/,"")+"L";if(a>=1e4)return s+"₹"+(a/1e3).toFixed(1).replace(/\.0$/,"")+"K";return s+"₹"+Math.round(a).toLocaleString("en-IN")};
SRP.delta=function(cur,prev){if(prev==null||!(n(prev)!==0))return null;return Math.round((n(cur)-n(prev))/Math.abs(n(prev))*100)};
/* ---------- R1 कार्ड ---------- */
const FMT={rs:v=>SRP.k(v),n:v=>Math.round(n(v)).toLocaleString("en-IN"),ms:v=>Math.round(n(v))+" ms",p:v=>Math.round(n(v))+"%"};
SRP.kpi=function(k){const d=SRP.delta(k.v,k.prev),good=k.good||"up";
  const dc=d==null?"":d===0?"z":((d>0)===(good==="up")?"g":"r");
  return `<div class="srp-k ${k.tone||""}"><span>${E(k.l)}</span><b>${(FMT[k.fmt||"rs"]||FMT.rs)(k.v)}</b>${d==null?(k.sub?`<small>${E(k.sub)}</small>`:""):`<small class="${dc}">${d>0?"▲":d<0?"▼":"="} ${Math.abs(d)}% <em>${E(k.vs||"पिछली अवधि से")}</em></small>`}</div>`};
SRP.card=function(o){const id=o.id||("c"+Math.random().toString(36).slice(2,7));if(o.chart)SRP._ch[id]=o.chart;
  return `<section class="srp-c${o.warn?" warn":""}" data-srpc="${E(id)}"><div class="srp-h"><h3>${o.ic?o.ic+" ":""}${E(o.title)}</h3>${o.mean?`<p class="srp-m">💡 ${o.mean}</p>`:""}</div>
    ${o.kpis&&o.kpis.length?`<div class="srp-ks">${o.kpis.map(SRP.kpi).join("")}</div>`:""}
    ${o.chart?`<div class="srp-ch" id="srpch-${E(id)}" data-srpch="${E(id)}" style="height:${o.chart.h||220}px" role="img" aria-label="${E(o.title)} चार्ट"></div>`:""}
    ${o.body||""}${o.empty?`<div class="srp-e">${o.empty}</div>`:""}</section>`};
SRP.mount=async function(){const L=[...document.querySelectorAll("#p-report [data-srpch]")];if(!L.length)return;
  try{if(!window.GTK||!GTK.ec)throw 0;await GTK.ec()}catch(e){L.forEach(el=>el.innerHTML='<p class="note" style="margin:6px">चार्ट लोड नहीं हुआ — ऐप अपडेट करें (नीचे का हिसाब सही है)</p>');return}
  const dark=document.documentElement.dataset.theme==="dark"||(!document.documentElement.dataset.theme&&matchMedia&&matchMedia("(prefers-color-scheme:dark)").matches);
  L.forEach(el=>{const c=SRP._ch[el.dataset.srpch];if(!c||!el.isConnected)return;try{const old=echarts.getInstanceByDom(el);if(old)old.dispose();
    const ch=echarts.init(el,null,{renderer:"canvas"});const opt=c.opt(dark);opt.textStyle=Object.assign({fontFamily:"Mukta, sans-serif",color:dark?"#e5e7eb":"#334155"},opt.textStyle||{});
    opt.animationDuration=opt.animationDuration||400;ch.setOption(window.SCK&&SCK.base?SCK.base(opt):opt);/* 14-12 चार्ट-किट: एक जैसे रंग/अक्षर */if(c.click)ch.on("click",p=>{try{c.click(p)}catch(x){}});el._srp=1}catch(x){el.innerHTML='<p class="note" style="margin:6px">चार्ट नहीं बना</p>'}})};
const AX=dark=>({axisLine:{lineStyle:{color:dark?"#475569":"#cbd5e1"}},axisLabel:{color:dark?"#cbd5e1":"#475569",fontSize:11},splitLine:{lineStyle:{color:dark?"#1f2937":"#eef2f7"}}});
SRP.bars=function(labels,series,o){o=o||{};return {h:o.h||210,click:o.click,opt:dark=>({grid:{left:44,right:10,top:o.legend?28:14,bottom:28},tooltip:{trigger:"axis",valueFormatter:v=>o.fmt==="n"?v:SRP.k(v)},
  ...(o.legend?{legend:{top:0,textStyle:{color:dark?"#e5e7eb":"#334155",fontSize:11}}}:{}),
  xAxis:{type:"category",data:labels,...AX(dark)},yAxis:{type:"value",...AX(dark),axisLabel:{...AX(dark).axisLabel,formatter:v=>o.fmt==="n"?v:SRP.k(v).replace("₹","")}},
  series:series.map(s=>({type:s.type||"bar",name:s.name,data:s.data,stack:s.stack,smooth:true,barMaxWidth:26,itemStyle:{color:s.color,borderRadius:s.type==="line"?0:[4,4,0,0]},lineStyle:s.type==="line"?{width:2.5,color:s.color}:undefined}))})}};
SRP.donut=function(data,o){o=o||{};return {h:o.h||230,click:o.click,opt:dark=>({tooltip:{trigger:"item",valueFormatter:v=>SRP.k(v)},legend:{bottom:0,type:"scroll",textStyle:{color:dark?"#e5e7eb":"#334155",fontSize:11}},
  series:[{type:"pie",radius:["45%","72%"],center:["50%","44%"],avoidLabelOverlap:true,label:{formatter:"{d}%",color:dark?"#e5e7eb":"#334155"},itemStyle:{borderColor:dark?"#111827":"#fff",borderWidth:2},data}]})}};
/* ---------- R3 तालिका + औज़ार ---------- */
SRP.table=function(id,cols,rows,o){o=o||{};const st=SRP.T[id]||(SRP.T[id]={q:"",sk:o.sort||(cols.find(c=>c.num)||cols[0]).k,sd:-1});st.cols=cols;st.rows=rows;st.title=o.title||id;
  return `<div class="srp-tt" data-srpt="${E(id)}">${rows.length>6?`<input class="inp srp-q" type="search" data-srpq="${E(id)}" placeholder="🔍 खोजें" value="${E(st.q)}" aria-label="तालिका में खोजें">`:""}
    <div class="srp-tb"><span class="srp-sl">छाँटें:</span>${cols.filter(c=>c.sort!==false).map(c=>`<button type="button" class="chip" data-srps="${E(id)}:${E(c.k)}" aria-pressed="${st.sk===c.k}">${E(c.l)}${st.sk===c.k?(st.sd<0?" ↓":" ↑"):""}</button>`).join("")}
      <span class="srp-act"><button type="button" class="chip" data-srpcsv="${E(id)}" aria-label="CSV फ़ाइल">⬇ CSV</button><button type="button" class="chip" data-srpwa="${E(id)}" aria-label="WhatsApp पर भेजें">💬</button><button type="button" class="chip" data-srpa4="${E(id)}" aria-label="A4 छापें">🖨️ A4</button></span></div>
    <div class="tblwrap srp-tw" id="srptw-${E(id)}">${SRP.tbody(id)}</div></div>`};
const cell=(c,r)=>{const v=r[c.k];return c.fmt==="rs"?RS(R2(v)):c.fmt==="k"?SRP.k(v):c.fmt==="n"?(v==null?"—":Math.round(n(v)*100)/100):c.html?c.html(r):E(v==null?"—":v)};
SRP.view=function(id){const st=SRP.T[id];if(!st)return [];const q=String(st.q||"").trim().toLowerCase();
  let L=st.rows.filter(r=>!q||st.cols.some(c=>String(r[c.k]==null?"":r[c.k]).toLowerCase().includes(q))||String(r._s||"").toLowerCase().includes(q));
  const c=st.cols.find(x=>x.k===st.sk);if(c)L=L.slice().sort((a,b)=>{const A=a[c.k],B=b[c.k];return (c.num?(n(A)-n(B)):String(A||"").localeCompare(String(B||""),"hi"))*st.sd*(c.num?1:-1)});return L};
SRP.tbody=function(id){const st=SRP.T[id],L=SRP.view(id);if(!L.length)return `<p class="note" style="text-align:center;margin:12px 0">${st.q?"इस खोज में कुछ नहीं":"कोई पंक्ति नहीं"}</p>`;
  return `<table class="t srp-t"><thead><tr>${st.cols.map(c=>`<th${c.num?' class="n"':""}>${E(c.l)}</th>`).join("")}</tr></thead><tbody>${L.map(r=>`<tr${r._cls?` class="${r._cls}"`:""}${r._tap?` ${r._tap}`:""}>${st.cols.map(c=>`<td${c.num?' class="n"':""} data-l="${E(c.l)}">${cell(c,r)}</td>`).join("")}</tr>`).join("")}</tbody></table>`};
const plain=(c,r)=>{const v=r[c.k];return c.fmt==="rs"||c.fmt==="k"?R2(v):v==null?"":String(c.txt?c.txt(r):v)};
SRP.csv=function(id){const st=SRP.T[id];if(!st)return "";const q=v=>{const s=String(v==null?"":v);return /[",\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s};
  return "﻿"+[st.cols.map(c=>q(c.l)).join(",")].concat(SRP.view(id).map(r=>st.cols.map(c=>q(plain(c,r))).join(","))).join("\n")};
SRP.waText=function(id){const st=SRP.T[id];const L=SRP.view(id).slice(0,30);
  return `*177 वेट कैंटीन · ${st.title}*\n${window.SRR?SRR.label():""}\n━━━━━━━━━━━━\n`+L.map((r,i)=>(i+1)+". "+st.cols.map(c=>{const v=plain(c,r);return c.fmt==="rs"||c.fmt==="k"?"₹"+v:v}).join(" · ")).join("\n")+(SRP.view(id).length>30?`\n…और ${SRP.view(id).length-30}`:"")};
document.addEventListener("input",e=>{const q=e.target.closest("[data-srpq]");if(!q)return;const id=q.dataset.srpq;if(!SRP.T[id])return;SRP.T[id].q=q.value;const w=document.getElementById("srptw-"+id);if(w)w.innerHTML=SRP.tbody(id)});
document.addEventListener("click",async e=>{let b;
  if((b=e.target.closest("[data-srps]"))){const [id,k]=b.dataset.srps.split(":");const st=SRP.T[id];if(!st)return;if(st.sk===k)st.sd=-st.sd;else{st.sk=k;st.sd=-1}
    const w=document.getElementById("srptw-"+id);if(w)w.innerHTML=SRP.tbody(id);b.closest(".srp-tb").querySelectorAll("[data-srps]").forEach(x=>{const kk=x.dataset.srps.split(":")[1],c=st.cols.find(c=>c.k===kk);x.setAttribute("aria-pressed",kk===st.sk);x.textContent=c.l+(kk===st.sk?(st.sd<0?" ↓":" ↑"):"")});return}
  if((b=e.target.closest("[data-srpcsv]"))){const id=b.dataset.srpcsv,txt=SRP.csv(id),nm=(SRP.T[id].title||id).replace(/[^\wऀ-ॿ]+/g,"-")+"-"+T()+".csv";SRP.lastCsv=txt;
    try{if(window.SX&&SX.shareBlob){await SX.shareBlob(new Blob([txt],{type:"text/csv"}),nm.replace(/\.csv$/,""),"csv","text/csv","");return}}catch(x){}
    try{const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([txt],{type:"text/csv"}));a.download=nm;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500);toast("⬇ "+nm)}catch(x){toast("CSV नहीं बनी")}return}
  if((b=e.target.closest("[data-srpwa]"))){const t=SRP.waText(b.dataset.srpwa);SRP.lastWa=t;try{window.open(typeof waLink==="function"?waLink(t,""):"https://wa.me/?text="+encodeURIComponent(t),"_blank")}catch(x){}return}
  if((b=e.target.closest("[data-srpa4]"))){const id=b.dataset.srpa4,st=SRP.T[id];try{await SE.printA4(st.title,`<h2 style="font:800 15pt sans-serif;margin:0 0 2mm">${E(st.title)}</h2><p style="margin:0 0 3mm;font:11pt sans-serif">${E(window.SRR?SRR.label():"")}</p><style>table{border-collapse:collapse;width:100%;font:10.5pt sans-serif}td,th{border:.3mm solid #444;padding:1.2mm 2mm;text-align:left}td.n,th.n{text-align:right}th{background:#eee}</style>`+SRP.tbody(id))}catch(x){toast("प्रिंट नहीं हुआ")}return}
  if((b=e.target.closest("[data-srpkind]"))){SRP.kind=b.dataset.srpkind===SRP.kind?"":b.dataset.srpkind;rer();return}
  if((b=e.target.closest("[data-srpwho]"))){SRP.who=b.dataset.srpwho===SRP.who?"":b.dataset.srpwho;rer();return}
  if((b=e.target.closest("[data-srpnight]"))){const t=SRP.nightText();try{window.open(typeof waLink==="function"?waLink(t,""):"https://wa.me/?text="+encodeURIComponent(t),"_blank")}catch(x){}return}
  if(e.target.closest("[data-srpnighta4]")){try{await SE.printA4("रात का सार "+fd(T()),SRP.nightA4())}catch(x){toast("प्रिंट नहीं हुआ")}return}});
const rer=()=>{if(typeof S!=="undefined"&&S.tab==="report"&&typeof renderReport==="function")renderReport()};
/* ---------- डेटा: चुनी अवधि + पिछली बराबर अवधि ---------- */
SRP.prevSpan=function(f,t){const d=Math.round((new Date(t+"T12:00:00")-new Date(f+"T12:00:00"))/864e5)+1;return [add(f,-d),add(f,-1)]};
SRP.load=function(key,fn){const c=SRP._c[key];if(c&&c.v&&(Date.now()-c.ts<90000))return c.v;if(c&&c.p)return null;
  const p=Promise.resolve().then(fn).then(v=>{SRP._c[key]={v,ts:Date.now()};rer();return v},e=>{SRP._c[key]={v:{err:1},ts:Date.now()};rer()});SRP._c[key]={p,v:c&&c.v,ts:c?c.ts:0};return c&&c.v||null};
SRP.range=()=>window.SRR?SRR.range():[T(),T()];
SRP.bills=function(){const [f,t]=SRP.range(),[pf,pt]=SRP.prevSpan(f,t),key="b|"+f+"|"+t+"|"+(own()?"o":"s");
  return SRP.load(key,async()=>{const [cur,prev]=await Promise.all([SRR.fetch(f,t),SRR.fetch(pf,pt)]);return {f,t,pf,pt,cur:cur.filter(Boolean),prev:prev.filter(Boolean)}})};
const wait=`<div class="srp-e">⏳ बिल पढ़े जा रहे हैं…</div>`;
const mineOnly=L=>own()?L:L.filter(b=>!b.by||b.by===(S.uid||""));
SRP.stats=function(bills){const all=mineOnly(bills),ok=all.filter(b=>!b.cancelled),sale=ok.filter(b=>b.mode!=="inst");
  const total=sum(sale,b=>b.total),pf=own()&&window.SF&&SF.billProfit?sum(sale,b=>SF.billProfit(b)):null;
  return {all,ok,sale,total,n:sale.length,avg:sale.length?R2(total/sale.length):0,cash:sum(sale,b=>(b.pay||{}).cash),upi:sum(sale,b=>(b.pay||{}).upi),ud:sum(sale,b=>(b.pay||{}).udhar),
    disc:sum(sale,b=>b.disc),pf,inst:sum(ok.filter(b=>b.mode==="inst"),b=>b.total),canc:all.filter(b=>b.cancelled).length}};
const bar=()=>window.SRR?SRR.barHTML():"";
const vs=()=>{const [f,t]=SRP.range();return f===t?"पिछले दिन से":"पिछली "+(Math.round((new Date(t+"T12:00:00")-new Date(f+"T12:00:00"))/864e5)+1)+" दिन से"};
/* ---------- R2: बिक्री का सार ---------- */
SRP.sumHTML=function(){const D=SRP.bills();if(!D)return bar()+wait;const a=SRP.stats(D.cur),p=SRP.stats(D.prev),one=D.f===D.t,V=vs();
  const kp=[{l:"कुल बिक्री",v:a.total,prev:p.total,vs:V},{l:"बिल",v:a.n,prev:p.n,fmt:"n",vs:V},{l:"औसत बिल",v:a.avg,prev:p.avg,vs:V}];
  if(a.pf!=null)kp.push({l:"मुनाफ़ा (अनुमान)",v:a.pf,prev:p.pf,vs:V,tone:"g"});kp.push({l:"नई उधारी",v:a.ud,prev:p.ud,vs:V,good:"down",tone:"r"},{l:"छूट दी",v:a.disc,prev:p.disc,vs:V,good:"down"});
  let chart=null,rows=[];
  if(one){const H=Array(24).fill(0);a.sale.forEach(b=>{H[new Date(b.ts||0).getHours()]+=n(b.total)});const i0=Math.max(0,H.findIndex(v=>v>0)),i1=23-[...H].reverse().findIndex(v=>v>0);
    if(a.n)chart=SRP.bars(H.slice(i0,i1+1).map((v,k)=>(i0+k)+":00"),[{name:"बिक्री",data:H.slice(i0,i1+1).map(Math.round),color:"#f97316"}])}
  const byD={};a.sale.forEach(b=>{const d=b.date||D.t;const o=byD[d]||(byD[d]={d,n:0,sale:0,cash:0,upi:0,ud:0,pf:0});o.n++;o.sale+=n(b.total);o.cash+=n((b.pay||{}).cash);o.upi+=n((b.pay||{}).upi);o.ud+=n((b.pay||{}).udhar);if(own()&&window.SF&&SF.billProfit)o.pf+=n(SF.billProfit(b))});
  rows=Object.values(byD).map(o=>({...o,dl:fd(o.d),_s:o.d}));
  if(!one&&rows.length){const ds=[];for(let d=D.f;d<=D.t;d=add(d,1))ds.push(d);chart=SRP.bars(ds.map(d=>+d.slice(8)+"/"+(+d.slice(5,7))),[{name:"बिक्री",data:ds.map(d=>Math.round((byD[d]||{}).sale||0)),color:"#f97316"},...(own()?[{name:"मुनाफ़ा",type:"line",data:ds.map(d=>Math.round((byD[d]||{}).pf||0)),color:"#16a34a"}]:[])],{legend:own()})}
  const best=rows.slice().sort((x,y)=>y.sale-x.sale)[0];const d=SRP.delta(a.total,p.total);
  const mean=!a.n?"":(d==null?"":`बिक्री ${V} <b>${d>=0?"▲ "+d+"% ज़्यादा":"▼ "+Math.abs(d)+"% कम"}</b>। `)+(best&&!one?`सबसे अच्छा दिन ${fd(best.d)} (${SRP.k(best.sale)})। `:"")+(a.ud>a.total*0.25?"उधार बिक्री का ¼ से ज़्यादा — वसूली पर ध्यान दें।":"")+(d==null&&a.n?`${a.n} बिल · औसत ${SRP.k(a.avg)} · नकद ${Math.round(a.cash/Math.max(1,a.total)*100)}% · UPI ${Math.round(a.upi/Math.max(1,a.total)*100)}%`+(p.n?"":" (पिछली अवधि में बिक्री नहीं — तुलना नहीं)"):"");
  return bar()+SRP.card({id:"sum",ic:"📅",title:"बिक्री का सार · "+(window.SRR?SRR.label():""),mean,kpis:kp,chart:a.n?chart:null,
    body:rows.length>1?SRP.table("sumd",[{k:"dl",l:"तारीख",sort:false},{k:"n",l:"बिल",num:1,fmt:"n"},{k:"sale",l:"बिक्री",num:1,fmt:"rs"},{k:"cash",l:"नकद",num:1,fmt:"rs"},{k:"upi",l:"UPI",num:1,fmt:"rs"},{k:"ud",l:"उधार",num:1,fmt:"rs"},...(own()?[{k:"pf",l:"मुनाफ़ा",num:1,fmt:"rs"}]:[])],rows,{title:"बिक्री का सार"}):"",
    empty:a.n?"":"इस अवधि में कोई बिक्री नहीं — ऊपर से दूसरी तारीख चुनें।"})};
/* ---------- R2: घंटे-वार ---------- */
SRP.hourHTML=function(){const D=SRP.bills();if(!D)return bar()+wait;const a=SRP.stats(D.cur),days=new Set(a.sale.map(b=>b.date)).size||1;
  const H=Array(24).fill(0),N=Array(24).fill(0);a.sale.forEach(b=>{const h=new Date(b.ts||0).getHours();H[h]+=n(b.total);N[h]++});
  if(!a.n)return bar()+SRP.card({ic:"⏰",title:"घंटे-वार बिक्री",empty:"इस अवधि में कोई बिक्री नहीं।"});
  const i0=H.findIndex(v=>v>0),i1=23-[...H].reverse().findIndex(v=>v>0),pk=H.indexOf(Math.max(...H)),lo=H.map((v,i)=>[v,i]).filter(x=>x[0]>0).sort((a,b)=>a[0]-b[0])[0];
  const rows=H.slice(i0,i1+1).map((v,k)=>({h:(i0+k)+":00–"+(i0+k+1)+":00",v:R2(v),n:N[i0+k],avg:R2(v/days),_s:String(i0+k)}));
  return bar()+SRP.card({id:"hour",ic:"⏰",title:"घंटे-वार बिक्री (कब भीड़)",mean:`सबसे ज़्यादा भीड़ <b>${pk}:00–${pk+1}:00</b> (${SRP.k(H[pk])})${lo?` · सबसे कम ${lo[1]}:00 — इस समय सफ़ाई/गिनती करवाएँ`:""}। भीड़ के समय ज़्यादा साथी और तैयार माल रखें।`,
    kpis:[{l:"सबसे भीड़ वाला घंटा",v:H[pk],sub:pk+":00 बजे"},{l:"बिल",v:a.n,fmt:"n",sub:days+" दिन"},{l:"रोज़ औसत",v:a.total/days}],
    chart:SRP.bars(rows.map(r=>r.h.split("–")[0]),[{name:"बिक्री",data:rows.map(r=>Math.round(r.v)),color:"#6366f1"}]),
    body:SRP.table("hour",[{k:"h",l:"घंटा",sort:false},{k:"n",l:"बिल",num:1,fmt:"n"},{k:"v",l:"बिक्री",num:1,fmt:"rs"},{k:"avg",l:"रोज़ औसत",num:1,fmt:"rs"}],rows,{title:"घंटे-वार बिक्री",sort:"v"})})};
/* ---------- R7: साथी-वार ---------- */
SRP.staffRows=function(bills,plog,rm){const M={};const g=k=>M[k]||(M[k]={nm:k||"—",n:0,sale:0,cash:0,upi:0,ud:0,canc:0,rate:0,rm:0,ms:0,mn:0});
  (bills||[]).forEach(b=>{const o=g(b.byName);if(b.cancelled){o.canc++;return}if(b.mode==="inst")return;o.n++;o.sale+=n(b.total);o.cash+=n((b.pay||{}).cash);o.upi+=n((b.pay||{}).upi);o.ud+=n((b.pay||{}).udhar);if(b.saveMs!=null&&n(b.saveMs)>=0){o.ms+=n(b.saveMs);o.mn++}});
  (plog||[]).forEach(l=>{g(l.byName).rate++});(rm||[]).forEach(r=>{g(r.byName).rm++});
  return Object.values(M).map(o=>({...o,sale:R2(o.sale),avg:o.n?R2(o.sale/o.n):0,ms:o.mn?Math.round(o.ms/o.mn):null,_cls:o.canc||o.rm>3?"flag":""})).sort((a,b)=>b.sale-a.sale)};
SRP.staffHTML=function(){const D=SRP.bills();if(!D)return bar()+wait;const [f,t]=[D.f,D.t];const PL=own()?SRP.plog():[];
  const rm=t===T()&&window.SB&&SB._rm?Object.values(SB._rm.e||{}):[];const rows=SRP.staffRows(mineOnly(D.cur),(PL||[]).filter(l=>l.ts>=new Date(f+"T00:00:00").getTime()),rm);
  if(!rows.length)return bar()+SRP.card({ic:"🧑‍💼",title:"साथी-वार",empty:"इस अवधि में किसी साथी ने बिल नहीं बनाया।"});
  const top=rows[0],slow=rows.filter(r=>r.ms!=null).sort((a,b)=>b.ms-a.ms)[0];
  return bar()+SRP.card({id:"staff",ic:"🧑‍💼",title:"साथी-वार हिसाब",mean:`सबसे ज़्यादा बिक्री <b>${E(top.nm)}</b> (${SRP.k(top.sale)}, ${top.n} बिल)।${rows.some(r=>r.canc)?" लाल = रद्द बिल या बहुत सामान हटाया — पूछें।":""}${slow&&slow.ms>800?` ⚡ ${E(slow.nm)} के फोन पर बिल धीमा (${slow.ms} ms) — नेट/फोन देखें।`:""}`,
    chart:rows.length>1?SRP.bars(rows.map(r=>r.nm),[{name:"नकद",data:rows.map(r=>Math.round(r.cash)),stack:"a",color:"#16a34a"},{name:"UPI",data:rows.map(r=>Math.round(r.upi)),stack:"a",color:"#2563eb"},{name:"उधार",data:rows.map(r=>Math.round(r.ud)),stack:"a",color:"#dc2626"}],{legend:1}):null,
    body:SRP.table("staff",[{k:"nm",l:"साथी"},{k:"n",l:"बिल",num:1,fmt:"n"},{k:"sale",l:"बिक्री",num:1,fmt:"rs"},{k:"avg",l:"औसत बिल",num:1,fmt:"rs"},{k:"cash",l:"नकद",num:1,fmt:"rs"},{k:"upi",l:"UPI",num:1,fmt:"rs"},{k:"ud",l:"उधार",num:1,fmt:"rs"},
      ...(own()?[{k:"rate",l:"✏️ भाव बदले",num:1,fmt:"n"}]:[]),{k:"canc",l:"रद्द",num:1,fmt:"n"},{k:"rm",l:"✕ हटाए (आज)",num:1,fmt:"n"},{k:"ms",l:"⚡ बिल-समय",num:1,html:r=>r.ms==null?"—":r.ms+" ms"}],rows,{title:"साथी-वार हिसाब",sort:"sale"})})};
/* ---------- R2: छूट / भाव बदले बिल ---------- */
SRP.flagsHTML=function(){const D=SRP.bills();if(!D)return bar()+wait;const L=mineOnly(D.cur).filter(b=>!b.cancelled&&(b.rateChanged||n(b.disc)>0));
  const rows=L.map(b=>({no:b.no,dl:fd(b.date)+" "+(typeof ftime==="function"?ftime(b.ts):""),nm:b.byName||"",pty:b.partyName||"",tot:n(b.total),disc:n(b.disc),ch:(b.lines||[]).filter(l=>l.changed).length,_tap:`data-skob="${E(b.no)}" data-skd="${E(b.date||"")}"`,_s:b.no}));
  return bar()+SRP.card({id:"flags",ic:"⚠️",title:"छूट / भाव बदले वाले बिल",warn:rows.length>0,mean:rows.length?`${rows.length} बिल में छूट दी या भाव बदला — कुल छूट ${SRP.k(sum(rows,r=>r.disc))}। पंक्ति दबाकर बिल देखें।`:"",
    kpis:rows.length?[{l:"बिल",v:rows.length,fmt:"n"},{l:"कुल छूट",v:sum(rows,r=>r.disc),tone:"r"},{l:"भाव बदली पंक्तियाँ",v:sum(rows,r=>r.ch),fmt:"n"}]:[],
    body:rows.length?SRP.table("flags",[{k:"no",l:"बिल"},{k:"dl",l:"कब",sort:false},{k:"nm",l:"साथी"},{k:"tot",l:"रकम",num:1,fmt:"rs"},{k:"disc",l:"छूट",num:1,fmt:"rs"},{k:"ch",l:"भाव बदले",num:1,fmt:"n"}],rows,{title:"छूट / भाव बदले बिल",sort:"disc"}):"",
    empty:rows.length?"":"इस अवधि में किसी बिल में छूट या भाव-बदलाव नहीं 👍"})};
/* ---------- R8: ✏️ भाव बदले — पूरी ---------- */
SRP.plog=function(){if(!own())return [];const [f]=SRP.range(),from=new Date(f+"T00:00:00").getTime(),key="pl|"+f;
  const v=SRP.load(key,async()=>{if(S.demo||!S.db)return S.priceLog||[];const q=await S.db.collection("priceLog").where("ts",">=",from).get();return q.docs.map(d=>d.data())});
  const base=v&&!v.err?v:[];const seen=new Set(base.map(l=>l.itemId+"|"+l.ts+"|"+l.field));return base.concat((S.priceLog||[]).filter(l=>!seen.has(l.itemId+"|"+l.ts+"|"+l.field)))};
SRP.ratesHTML=function(){if(!own())return window.SBB?SBB.ratesHTML():"";const [f,t]=SRP.range(),from=new Date(f+"T00:00:00").getTime(),to=new Date(t+"T23:59:59").getTime();
  const all=window.SBB?SBB.rateRows(SRP.plog(),from,to):[];const who=[...new Set(all.map(r=>r.byName||"—"))];
  const L=all.filter(r=>(!SRP.kind||r.field===SRP.kind)&&(!SRP.who||(r.byName||"—")===SRP.who));const C=k=>all.filter(r=>r.field===k).length,bad=L.filter(r=>r.bad).length;
  const KN=[["sale","बिक्री"],["mrp","MRP"],["rack","📍 रैक"],["cost","खरीद"]];
  return bar()+SRP.card({id:"rates",ic:"✏️",title:"भाव बदले — किसने, कब, पुराना → नया",warn:bad>0,
    mean:all.length?`${all.length} बदलाव${bad?` · <b style="color:#dc2626">⚠ ${bad} पर ध्यान दें</b> (खरीद से कम / MRP से ऊपर / ${window.SPC?SPC.max():20}%+ छूट)`:""}। ✏️ = वहीं ठीक करें।`:"",
    kpis:all.length?[{l:"बिक्री भाव",v:C("sale"),fmt:"n",tone:"v"},{l:"MRP",v:C("mrp"),fmt:"n"},{l:"रैक",v:C("rack"),fmt:"n"},{l:"⚠ गड़बड़",v:all.filter(r=>r.bad).length,fmt:"n",tone:"r"}]:[],
    body:all.length?`<div class="srp-f">${KN.map(([k,l])=>`<button type="button" class="chip" data-srpkind="${k}" aria-pressed="${SRP.kind===k}">${l} <b>${C(k)}</b></button>`).join("")}</div>
      ${who.length>1?`<div class="srp-f">${who.map(w=>`<button type="button" class="chip" data-srpwho="${E(w)}" aria-pressed="${SRP.who===w}">👤 ${E(w)} <b>${all.filter(r=>(r.byName||"—")===w).length}</b></button>`).join("")}</div>`:""}
      <div class="sbb-rl">${L.map(SBB.rowHTML).join("")||`<p class="note">इस फ़िल्टर में कुछ नहीं</p>`}</div>`:"",
    empty:all.length?"":"इस अवधि में किसी ने भाव नहीं बदला 👍"})};
/* ---------- R9: श्रेणी-वार डोनट ---------- */
SRP.catRows=function(bills){const M={};const SEG=typeof BSEG!=="undefined"?BSEG:[["shop","🛒","किराना"]];
  bills.filter(b=>!b.cancelled&&b.mode!=="inst").forEach(b=>(b.lines||[]).forEach(l=>{if(l.free)return;const k=typeof billSeg==="function"?billSeg(l):"shop";const o=M[k]||(M[k]={k,amt:0,pf:0,qty:0,nc:0});o.amt+=n(l.amt);o.qty++;
    if(n(l.cost)>0)o.pf+=(n(l.rate)-n(l.cost))*n(l.qty);else o.nc+=n(l.amt)}));
  return Object.values(M).map(o=>{const s=SEG.find(x=>x[0]===o.k)||[o.k,"•",o.k];return {...o,nm:s[1]+" "+s[2],amt:R2(o.amt),pf:R2(o.pf),mg:o.amt-o.nc>0?Math.round(o.pf/(o.amt-o.nc)*100):null}}).sort((a,b)=>b.amt-a.amt)};
const CC={shop:"#f97316",sabzi:"#16a34a",mithai:"#db2777",other:"#0ea5e9",ff:"#eab308"};
SRP.catHTML=function(){const D=SRP.bills();if(!D)return bar()+wait;const rows=SRP.catRows(mineOnly(D.cur));
  if(!rows.length)return bar()+SRP.card({ic:"🍩",title:"श्रेणी-वार बिक्री",empty:"इस अवधि में कोई बिक्री नहीं।"});const tot=sum(rows,r=>r.amt),top=rows[0],bm=own()?rows.filter(r=>r.mg!=null).sort((a,b)=>b.mg-a.mg)[0]:null;
  return bar()+SRP.card({id:"cat",ic:"🍩",title:"श्रेणी-वार बिक्री"+(own()?" / मुनाफ़ा":""),mean:`सबसे ज़्यादा बिक्री <b>${E(top.nm)}</b> (${Math.round(top.amt/tot*100)}%)${bm?` · सबसे अच्छा मुनाफ़ा % <b>${E(bm.nm)}</b> (${bm.mg}%) — इसे आगे रखें`:""}।`,
    chart:SRP.donut(rows.map(r=>({name:r.nm,value:Math.round(r.amt),itemStyle:{color:CC[r.k]}}))),
    body:SRP.table("cat",[{k:"nm",l:"श्रेणी"},{k:"amt",l:"बिक्री",num:1,fmt:"rs"},...(own()?[{k:"pf",l:"मुनाफ़ा",num:1,fmt:"rs"},{k:"mg",l:"मुनाफ़ा %",num:1,html:r=>r.mg==null?"—":r.mg+"%"}]:[]),{k:"qty",l:"पंक्तियाँ",num:1,fmt:"n"}],rows,{title:"श्रेणी-वार बिक्री",sort:"amt"})})};
/* ---------- R10: ग्राहक ---------- */
SRP.custHTML=function(){const D=SRP.bills();if(!D)return bar()+wait;const from=new Date(D.f+"T00:00:00").getTime();
  const sale=mineOnly(D.cur).filter(b=>!b.cancelled&&b.mode!=="inst"),withPh=sale.filter(b=>(b.custPhone||"").length===10);const C=S.customers||[];
  const ph=new Set(withPh.map(b=>b.custPhone)),nw=[...ph].filter(p=>{const c=C.find(x=>x.id===p);return !c||!c.firstTs||c.firstTs>=from}).length,old=ph.size-nw;
  const rep=C.filter(c=>(c.visits||0)>=3).length,sleep=C.filter(c=>c.lastTs&&Date.now()-c.lastTs>30*864e5&&(c.visits||0)>=2);
  const rows=[...ph].map(p=>{const B=withPh.filter(b=>b.custPhone===p),c=C.find(x=>x.id===p)||{};return {nm:c.name||B[0].custName||p,ph:p,n:B.length,amt:R2(sum(B,b=>b.total)),all:R2(n(c.spent)),v:c.visits||B.length,_s:p}}).sort((a,b)=>b.amt-a.amt);
  return bar()+SRP.card({id:"cust",ic:"👥",title:"ग्राहक — नए, पुराने, बार-बार",mean:ph.size?`${ph.size} ग्राहकों ने नंबर दिया (${Math.round(withPh.length/Math.max(1,sale.length)*100)}% बिल) — ${nw} नए, ${old} पुराने। ${sleep.length?sleep.length+" पुराने ग्राहक 30 दिन से नहीं आए — 😴 सोए ग्राहक से WhatsApp करें।":""}`:"बिल बनाते समय ग्राहक का नंबर डलवाएँ — तभी नए/पुराने पता चलेंगे।",
    kpis:[{l:"नए ग्राहक",v:nw,fmt:"n",tone:"g"},{l:"पुराने लौटे",v:old,fmt:"n"},{l:"औसत खर्च (नंबर वाले)",v:withPh.length?sum(withPh,b=>b.total)/withPh.length:0},{l:"सोए ग्राहक",v:sleep.length,fmt:"n",tone:"r",sub:"3+ बार आने वाले: "+rep}],
    chart:ph.size?SRP.donut([{name:"नए",value:nw,itemStyle:{color:"#16a34a"}},{name:"पुराने",value:old,itemStyle:{color:"#6366f1"}},{name:"बिना नंबर",value:sale.length-withPh.length,itemStyle:{color:"#cbd5e1"}}],{h:200}):null,
    body:rows.length?SRP.table("cust",[{k:"nm",l:"ग्राहक"},{k:"ph",l:"मोबाइल",sort:false},{k:"n",l:"बिल",num:1,fmt:"n"},{k:"amt",l:"इस अवधि",num:1,fmt:"rs"},{k:"all",l:"कुल खर्च",num:1,fmt:"rs"},{k:"v",l:"कुल बार",num:1,fmt:"n"}],rows,{title:"ग्राहक",sort:"amt"}):""})};
/* ---------- R6: उधार कितना पुराना ---------- */
SRP.agingRows=function(){const P=(S.parties||[]).map(p=>{const b=typeof bal==="function"?R2(bal(p.id)):0;if(!(b>0.5))return null;const d=typeof udharAge==="function"?udharAge(p.id):null;return {nm:p.name,b,d:d==null?0:d,ph:p.phone||"",_s:p.name}}).filter(Boolean);
  const B=[["0-7 दिन",0,7,"#16a34a"],["8-30 दिन",8,30,"#eab308"],["31-60 दिन",31,60,"#f97316"],["60+ दिन",61,1e9,"#dc2626"]].map(([l,a,z,c])=>({l,c,v:R2(sum(P.filter(x=>x.d>=a&&x.d<=z),x=>x.b)),n:P.filter(x=>x.d>=a&&x.d<=z).length}));
  return {P:P.map(x=>({...x,_cls:x.d>60?"flag":""})),B}};
SRP.agingHTML=function(){const {P,B}=SRP.agingRows(),tot=sum(P,x=>x.b);
  if(!P.length)return SRP.card({ic:"⏳",title:"उधार कितना पुराना",empty:"किसी का उधार बाकी नहीं 👍"});
  return SRP.card({id:"aging",ic:"⏳",title:"उधार कितना पुराना (aging)",warn:B[3].v>0,mean:`कुल बाकी ${SRP.k(tot)} · ${B[3].v>0?`<b style="color:#dc2626">${SRP.k(B[3].v)} दो महीने से पुराना</b> — पहले इनसे वसूली करें`:"60 दिन से पुराना कोई नहीं 👍"}।`,
    kpis:B.map(b=>({l:b.l,v:b.v,sub:b.n+" खाते",tone:b.l.startsWith("60")?"r":""})),
    chart:SRP.bars(B.map(b=>b.l),[{name:"बाकी",data:B.map(b=>({value:Math.round(b.v),itemStyle:{color:b.c}}))}],{h:190}),
    body:SRP.table("aging",[{k:"nm",l:"खाता"},{k:"b",l:"बाकी",num:1,fmt:"rs"},{k:"d",l:"कितने दिन से",num:1,fmt:"n"},{k:"ph",l:"मोबाइल",sort:false}],P,{title:"उधार कितना पुराना",sort:"d"})})};
/* ---------- R6: फास्ट फूड टोकन घंटे-वार ---------- */
SRP.ffHTML=function(){const D=SRP.bills();if(!D)return bar()+wait;const isK=l=>window.SFF&&SFF.isKot?SFF.isKot(l):false;
  const L=mineOnly(D.cur).filter(b=>!b.cancelled&&b.mode!=="inst"&&(b.tok||(b.lines||[]).some(isK)));const H=Array(24).fill(0),A=Array(24).fill(0);
  L.forEach(b=>{const h=new Date(b.ts||0).getHours();H[h]++;A[h]+=sum((b.lines||[]).filter(isK),l=>l.amt)});
  if(!L.length)return bar()+SRP.card({ic:"🎟️",title:"फास्ट फूड टोकन घंटे-वार",empty:"इस अवधि में कोई फास्ट फूड टोकन नहीं।"});
  const i0=H.findIndex(v=>v>0),i1=23-[...H].reverse().findIndex(v=>v>0),pk=H.indexOf(Math.max(...H));const rows=H.slice(i0,i1+1).map((v,k)=>({h:(i0+k)+":00",n:v,a:R2(A[i0+k]),_s:String(i0+k)}));
  return bar()+SRP.card({id:"ff",ic:"🎟️",title:"फास्ट फूड टोकन घंटे-वार",mean:`सबसे ज़्यादा टोकन <b>${pk}:00–${pk+1}:00</b> (${H[pk]}) — इससे पहले डोसा/पिज़्ज़ा का घोल-माल तैयार रखें।`,
    kpis:[{l:"टोकन",v:L.length,fmt:"n"},{l:"फास्ट फूड बिक्री",v:sum(A,x=>x)},{l:"सबसे भीड़",v:H[pk],fmt:"n",sub:pk+":00 बजे"}],
    chart:SRP.bars(rows.map(r=>r.h),[{name:"टोकन",data:rows.map(r=>r.n),color:"#eab308"}],{fmt:"n"}),
    body:SRP.table("ff",[{k:"h",l:"घंटा",sort:false},{k:"n",l:"टोकन",num:1,fmt:"n"},{k:"a",l:"बिक्री",num:1,fmt:"rs"}],rows,{title:"फास्ट फूड टोकन",sort:"n"})})};
/* ---------- R6: खरीद बनाम बिक्री (महीना) ---------- */
SRP.pvsHTML=function(){if(!own())return "";const D=SRP.bills();const [f,t]=SRP.range();
  const P=SRP.load("pu|"+f+"|"+t,async()=>{if(S.demo||!S.db)return [];const q=await S.db.collection("purchases").where("date",">=",f).get();return q.docs.map(d=>d.data()).filter(p=>p.date<=t&&!p.cancelled)});
  if(!D||!P)return bar()+wait;const M={};const g=m=>M[m]||(M[m]={m,sale:0,buy:0,pf:0});
  D.cur.filter(b=>!b.cancelled&&b.mode!=="inst").forEach(b=>{const o=g(String(b.date||t).slice(0,7));o.sale+=n(b.total);if(window.SF&&SF.billProfit)o.pf+=n(SF.billProfit(b))});
  (P.err?[]:P).forEach(p=>{g(String(p.date).slice(0,7)).buy+=n(p.total)});
  const rows=Object.values(M).sort((a,b)=>a.m<b.m?-1:1).map(o=>({...o,ml:o.m.slice(5)+"/"+o.m.slice(2,4),sale:R2(o.sale),buy:R2(o.buy),pf:R2(o.pf),gap:R2(o.sale-o.buy),_s:o.m}));
  const ts=sum(rows,r=>r.sale),tb=sum(rows,r=>r.buy);
  return bar()+SRP.card({id:"pvs",ic:"🔁",title:"खरीद बनाम बिक्री (महीना-वार)",mean:rows.length?(tb>ts?`इस अवधि में खरीद (${SRP.k(tb)}) बिक्री (${SRP.k(ts)}) से ज़्यादा — माल रुक रहा है, धीमे सामान की खरीद घटाएँ।`:`बिक्री ${SRP.k(ts)}, खरीद ${SRP.k(tb)} — खरीद बिक्री के ${ts?Math.round(tb/ts*100):0}% पर।`):"",
    kpis:[{l:"बिक्री",v:ts},{l:"खरीद",v:tb,tone:"v"},{l:"अनुमानित मुनाफ़ा",v:sum(rows,r=>r.pf),tone:"g"}],
    chart:rows.length?SRP.bars(rows.map(r=>r.ml),[{name:"बिक्री",data:rows.map(r=>Math.round(r.sale)),color:"#f97316"},{name:"खरीद",data:rows.map(r=>Math.round(r.buy)),color:"#7c3aed"},{name:"मुनाफ़ा",type:"line",data:rows.map(r=>Math.round(r.pf)),color:"#16a34a"}],{legend:1}):null,
    body:rows.length?SRP.table("pvs",[{k:"ml",l:"महीना",sort:false},{k:"sale",l:"बिक्री",num:1,fmt:"rs"},{k:"buy",l:"खरीद",num:1,fmt:"rs"},{k:"gap",l:"फ़र्क",num:1,fmt:"rs"},{k:"pf",l:"मुनाफ़ा",num:1,fmt:"rs"}],rows,{title:"खरीद बनाम बिक्री"}):"",
    empty:rows.length?"":"इस अवधि में कुछ नहीं — ऊपर 📅 वित्त वर्ष चुनें।"})};
/* ---------- B5: ⚡ बिल कितनी जल्दी बना ---------- */
SRP.speedHTML=function(){const D=SRP.bills();if(!D)return bar()+wait;const L=mineOnly(D.cur).filter(b=>!b.cancelled&&b.saveMs!=null);
  if(!L.length)return bar()+SRP.card({ic:"⚡",title:"बिल कितनी जल्दी बना",empty:"इस अवधि के बिलों में समय दर्ज नहीं (06-12 के बाद के बिलों में आता है)।"});
  const st=window.SBB&&SBB.speedStats?SBB.speedStats(L):{n:L.length,avg:0,max:0,p90:0,slow:0};const slowest=L.slice().sort((a,b)=>b.saveMs-a.saveMs).slice(0,40).map(b=>({no:b.no,nm:b.byName||"",ms:Math.round(n(b.saveMs)),off:/-P\d/.test(b.no)?"बिना नेट":"",dl:fd(b.date)+" "+(typeof ftime==="function"?ftime(b.ts):""),_tap:`data-skob="${E(b.no)}" data-skd="${E(b.date||"")}"`,_cls:b.saveMs>800?"flag":"",_s:b.no}));
  const B=[["≤300 ms",0,300,"#16a34a"],["0.3-0.8 s",301,800,"#eab308"],["0.8-2 s",801,2000,"#f97316"],["2 s+",2001,1e9,"#dc2626"]].map(([l,a,z,c])=>({l,c,v:L.filter(b=>b.saveMs>=a&&b.saveMs<=z).length}));
  return bar()+SRP.card({id:"speed",ic:"⚡",title:"बिल कितनी जल्दी बना (बटन से शीट तक)",warn:st.avg>800,mean:`औसत ${st.avg} ms · ${Math.round((L.length-st.slow)/L.length*100)}% बिल 0.8 सेकंड से जल्दी।${st.slow?` ${st.slow} बिल धीमे — ज़्यादातर नेट कमज़ोर होने पर।`:" सब तेज़ 👍"}`,
    kpis:[{l:"औसत",v:st.avg,fmt:"ms"},{l:"90% बिल इतने में",v:st.p90,fmt:"ms"},{l:"सबसे धीमा",v:st.max,fmt:"ms",tone:st.max>2000?"r":""},{l:"धीमे (0.8 s+)",v:st.slow,fmt:"n",tone:st.slow?"r":""}],
    chart:SRP.bars(B.map(b=>b.l),[{name:"बिल",data:B.map(b=>({value:b.v,itemStyle:{color:b.c}}))}],{fmt:"n",h:180}),
    body:SRP.table("speed",[{k:"no",l:"बिल"},{k:"nm",l:"साथी"},{k:"ms",l:"समय (ms)",num:1,fmt:"n"},{k:"off",l:"",sort:false},{k:"dl",l:"कब",sort:false}],slowest,{title:"सबसे धीमे बिल",sort:"ms"})})};
/* ---------- 🔮 कल की तैयारी: मौसम (Open-Meteo, मुफ़्त, बिना चाबी — public-apis सूची से) + त्योहार (06-12, विक्रम जी "हाँ") ----------
   बाड़मेर का कल का अधिकतम/न्यूनतम तापमान और बारिश की संभावना → स्टॉक का सुझाव; अगले 7 दिन के त्योहार → क्या पहले से मँगवाएँ।
   मौसम दिन में एक बार (फोन में se_wx); नेट न हो तो यह हिस्सा चुपचाप छूटे। ≈ = चाँद/पंचांग वाली तारीख, एक दिन आगे-पीछे हो सकती है। */
SRP.LOC={lat:25.75,lng:71.39,nm:"बाड़मेर"};
SRP.FEST=[["2026-12-16","विजय दिवस","यूनिट में कार्यक्रम — मिठाई के डिब्बे, नमकीन, ठंडा पेय"],["2026-12-25","क्रिसमस","केक, चॉकलेट, गिफ़्ट पैक"],["2026-12-31","नया साल (31 दिसंबर रात)","केक, कोल्ड ड्रिंक, चिप्स-नमकीन, डिस्पोज़ल"],
  ["2027-01-01","नया साल","मिठाई, केक, गिफ़्ट"],["2027-01-13","लोहड़ी","मूँगफली, रेवड़ी, गजक, पॉपकॉर्न"],["2027-01-14","मकर संक्रांति","तिल-गुड़, गजक, पतंग-डोर (हो तो)"],["2027-01-15","सेना दिवस","यूनिट के ऑर्डर — मिठाई के डिब्बे, नमकीन, ठंडा पेय, डिस्पोज़ल"],
  ["2027-01-26","गणतंत्र दिवस","मिठाई (लड्डू), तिरंगा सामान, यूनिट के ऑर्डर"],["2027-03-10","ईद-उल-फ़ित्र","सेवइयाँ, सूखे मेवे, खजूर",1],["2027-03-21","होलिका दहन","",1],["2027-03-22","होली","गुलाल-रंग, गुझिया, मिठाई, ठंडाई, नमकीन, पिचकारी",1],
  ["2027-05-17","ईद-उल-अज़हा","सूखे मेवे, सेवइयाँ",1],["2027-08-15","स्वतंत्रता दिवस","लड्डू, तिरंगा सामान, यूनिट के ऑर्डर"],["2027-08-17","रक्षा बंधन","राखी, मिठाई के डिब्बे, चॉकलेट गिफ़्ट पैक, सूखे मेवे",1],
  ["2027-08-25","जन्माष्टमी","माखन-मिश्री, पंजीरी, फल, व्रत का सामान",1],["2027-09-04","गणेश चतुर्थी","मोदक, लड्डू",1],["2027-09-30","नवरात्रि शुरू","व्रत का सामान — साबूदाना, कुट्टू/सिंघाड़ा आटा, सेंधा नमक, मूँगफली, फल",1],
  ["2027-10-09","दशहरा","मिठाई, जलेबी-फाफड़ा, नमकीन",1],["2027-10-27","धनतेरस","बर्तन/स्टील, गिफ़्ट, सूखे मेवे",1],["2027-10-29","दीवाली","मिठाई-सूखे मेवे के डिब्बे, दीये-मोमबत्ती, गिफ़्ट पैक, नमकीन, पूजा का सामान",1],
  ["2027-10-31","भाई दूज","मिठाई के डिब्बे, गिफ़्ट",1],["2027-12-25","क्रिसमस","केक, चॉकलेट, गिफ़्ट पैक"]];
SRP.festNext=function(base,days){base=base||T();days=days||7;const to=add(base,days);return SRP.FEST.filter(f=>f[0]>base&&f[0]<=to).map(([d,nm,tip,ap])=>({d,nm,tip,ap:!!ap,in:Math.round((new Date(d+"T12:00:00")-new Date(base+"T12:00:00"))/864e5)}))};
SRP.wx=function(){try{const o=JSON.parse(localStorage.getItem("se_wx")||"null");return o&&o.d===T()?o:null}catch(e){return null}};
SRP.wxLoad=async function(){if(SRP.wx()||SRP._wxP)return SRP.wx();if(typeof S!=="undefined"&&S.demo)return null;
  SRP._wxP=1;try{const u=`https://api.open-meteo.com/v1/forecast?latitude=${SRP.LOC.lat}&longitude=${SRP.LOC.lng}&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia%2FKolkata&forecast_days=3`;
    const r=await Promise.race([fetch(u),new Promise((_,j)=>setTimeout(()=>j(0),8000))]);const j=await r.json(),D=j&&j.daily;if(!D||!D.time)throw 0;
    const i=D.time.indexOf(add(T(),1));if(i<0)throw 0;const o={d:T(),day:D.time[i],max:Math.round(D.temperature_2m_max[i]),min:Math.round(D.temperature_2m_min[i]),rain:Math.round(n((D.precipitation_probability_max||[])[i]))};
    localStorage.setItem("se_wx",JSON.stringify(o));rer();return o}catch(e){return null}finally{SRP._wxP=0}};
SRP.wxTips=function(w){if(!w)return [];const L=[];
  if(w.max>=40)L.push("🥵 बहुत गर्मी — ठंडा पेय, पानी की बोतल, छाछ-लस्सी, आइसक्रीम, ग्लूकोज़/ORS ज़्यादा रखें; फ्रिज भरे रखें");
  else if(w.max>=34)L.push("☀️ गर्मी — ठंडा पेय, पानी, छाछ, आइसक्रीम थोड़ा ज़्यादा");
  if(w.min<=8)L.push("🥶 ठंड — चाय-कॉफ़ी, दूध, गरम नाश्ता, सूप, ड्राई फ्रूट ज़्यादा; आइसक्रीम कम");
  else if(w.min<=14)L.push("🧥 सुबह-रात ठंडी — चाय-कॉफ़ी और गरम नाश्ता का माल तैयार");
  if(w.rain>=50)L.push("🌧️ बारिश की "+w.rain+"% संभावना — पकौड़े/चाय ज़्यादा, ग्राहक कम आ सकते हैं, दूध-ब्रेड ज़्यादा न मँगवाएँ");
  if(!L.length)L.push("🌤️ मौसम सामान्य — रोज़ जैसी खरीद");return L};
SRP.prepLines=function(){const w=SRP.wx(),F=SRP.festNext(),L=[];
  if(w)L.push(`🌡️ कल ${SRP.LOC.nm}: ${w.max}° / ${w.min}°${w.rain?` · बारिश ${w.rain}%`:""}`,...SRP.wxTips(w));
  F.forEach(f=>L.push(`🎉 ${f.in===1?"कल":f.in+" दिन बाद"} ${f.nm}${f.ap?" (≈)":""} (${fd(f.d)})${f.tip?" — पहले से: "+f.tip:""}`));return L};
SRP.prepHTML=function(){SRP.wxLoad();const L=SRP.prepLines();if(!L.length)return "";
  return `<div class="srp-prep"><b>🔮 कल की तैयारी</b>${L.map(x=>`<div>${E(x)}</div>`).join("")}<small>मौसम: Open-Meteo · ≈ = चाँद/पंचांग की तारीख, एक दिन आगे-पीछे</small></div>`};
/* ---------- R11: रात का एक पन्ना ---------- */
SRP.night=function(){const d=T(),bills=(S.billsDate===d?S.dayBills:[])||[],a=SRP.stats(bills);const cc=typeof cashCalc==="function"?cashCalc(d):{};
  const rates=window.SBB?SBB.rates(1).filter(r=>T(new Date(r.ts))===d):[];
  const low=(S.items||[]).filter(i=>i.track&&i.active!==false&&!i.virtual&&S.pstock&&S.pstock[i.id]&&n(S.pstock[i.id].qty)<=n(i.min||2)&&n(S.pstock[i.id].qty)>=0).slice(0,15);
  return {d,a,cc,rates,low,kh:n(cc.khAll),net:a.pf!=null?R2(a.pf-n(cc.khAll)):null}};
SRP.nightText=function(){const x=SRP.night();return `*177 वेट कैंटीन · रात का सार · ${fd(x.d)}*\n━━━━━━━━━━━━\n🧾 बिक्री: ${RS(x.a.total)} (${x.a.n} बिल, औसत ${RS(x.a.avg)})\n💵 नकद ${RS(x.a.cash)} · UPI ${RS(x.a.upi)} · उधार ${RS(x.a.ud)}\n`+
  (x.a.pf!=null?`💰 मुनाफ़ा (अनुमान): ${RS(x.a.pf)} · खर्चा ${RS(x.kh)} · बचा ${RS(x.net)}\n`:"")+`🪙 गल्ला: ${x.cc.diff==null?"गिना नहीं":Math.abs(x.cc.diff)<=5?"पूरा मिला ✅":"फ़र्क "+RS(x.cc.diff)}\n✏️ भाव बदले: ${x.rates.length}${x.rates.filter(r=>r.bad).length?" (⚠ "+x.rates.filter(r=>r.bad).length+" गड़बड़)":""}\n`+
  `🚫 रद्द बिल: ${x.a.canc}\n📦 कम स्टॉक: ${x.low.length?x.low.map(i=>window.SE&&SE.capNm?SE.capNm(i.short||i.name):(i.short||i.name)).slice(0,8).join(", "):"कोई नहीं"}`+(SRP.prepLines().length?"\n━━━━━━━━━━━━\n*🔮 कल की तैयारी*\n"+SRP.prepLines().join("\n"):"")};
SRP.nightA4=function(){return `<div style="font:12pt sans-serif;white-space:pre-wrap;line-height:1.55">${E(SRP.nightText()).replace(/\*/g,"")}</div>`};
SRP.nightHTML=function(){const x=SRP.night();return SRP.card({id:"night",ic:"🌙",title:"रात का एक पन्ना · "+fd(x.d),mean:"दिन खत्म होते ही (रात 10 बजे) यही एक पन्ना देखें या WhatsApp/A4 पर भेजें — बिक्री, मुनाफ़ा, गल्ला, भाव बदले, कम स्टॉक + 🔮 कल का मौसम और आने वाले त्योहार की तैयारी।",
  kpis:[{l:"बिक्री",v:x.a.total,sub:x.a.n+" बिल"},...(x.a.pf!=null?[{l:"मुनाफ़ा − खर्चा",v:x.net,tone:x.net>=0?"g":"r"}]:[]),{l:"गल्ला फ़र्क",v:x.cc.diff==null?0:x.cc.diff,sub:x.cc.diff==null?"गिना नहीं":"",tone:x.cc.diff&&Math.abs(x.cc.diff)>5?"r":""},{l:"भाव बदले",v:x.rates.length,fmt:"n",tone:x.rates.some(r=>r.bad)?"r":""}],
  body:`${SRP.prepHTML()}<pre class="srp-pre">${E(SRP.nightText()).replace(/\*/g,"")}</pre><div class="srp-btns"><button type="button" class="big" data-srpnight>💬 WhatsApp पर भेजें</button><button type="button" class="big ghost" data-srpnighta4>🖨️ A4 / PDF</button></div>`})};
/* ---------- 06-12 दोपहर (विक्रम जी: "कर दो"): पूरा हिसाब + गल्ला तारीख से–तक, रैक-सटीकता, रात 10 बजे अपने-आप ----------
   हर पुराने दिन का गल्ला (days/<d>/galla) + खर्चा (days/<d>/kharch) + रैक जाँच (days/<d>/meta/rkchk) एक बार पढ़कर फोन में याद (आज का 2 मिनट)। */
SRP.D={};
SRP.day=async function(d){const c=SRP.D[d];if(c&&(d<T()||Date.now()-c.ts<120000))return c;
  const o={ts:Date.now(),g:[],k:[],rk:[]};
  if(typeof S!=="undefined"&&d===S.billsDate){o.g=(S.galla||[]).slice();o.k=(S.kharch||[]).slice()}
  if(typeof S!=="undefined"&&!S.demo&&S.db){const get=async(f)=>{try{return await f()}catch(e){return null}};
    const [g,k,r]=await Promise.all([d===S.billsDate?null:get(async()=>(await S.db.collection("days/"+d+"/galla").get()).docs.map(x=>({id:x.id,...x.data()}))),
      d===S.billsDate?null:get(async()=>(await S.db.collection("days/"+d+"/kharch").get()).docs.map(x=>({id:x.id,...x.data()})).filter(x=>!x.void)),
      get(async()=>{const x=await S.db.doc("days/"+d+"/meta/rkchk").get();return x.exists?(x.data().log||[]):[]})]);
    if(g)o.g=g;if(k)o.k=k;if(r)o.rk=r}
  o.g=(o.g||[]).filter(x=>!x.void).sort((a,b)=>a.ts-b.ts);SRP.D[d]=o;return o};
SRP.days=function(){const [f,t]=SRP.range(),key="dx|"+f+"|"+t;
  return SRP.load(key,async()=>{const L=[];for(let d=f;d<=t;d=add(d,1))L.push(d);const out={};for(let i=0;i<L.length;i+=8){const P=await Promise.all(L.slice(i,i+8).map(SRP.day));P.forEach((v,j)=>out[L[i+j]]=v)}return out})};
/* एक दिन का गल्ला-हिसाब (शुद्ध): खोला + नकद बिक्री + नकद वसूली − नकद खर्चा − दिया(📤 − 🔁) = होना चाहिए; 🔒 बंद की गिनती से फ़र्क */
SRP.gday=function(d,bills,x){const sale=(bills||[]).filter(b=>!b.cancelled&&b.mode!=="inst"&&(b.date||d)===d);const G=(x&&x.g)||[];
  const op=G.find(g=>g.kind==="open"),cl=G.slice().reverse().find(g=>g.kind==="close");
  const out=G.filter(g=>g.kind==="out").reduce((a,g)=>a+n(g.total),0)-G.filter(g=>g.kind==="back").reduce((a,g)=>a+n(g.total),0);
  const cash=sum(sale,b=>(b.pay||{}).cash),jama=sum((S.ledger||[]).filter(l=>l.date===d&&l.type==="jama"&&l.mode!=="upi"&&l.mode!=="return"),l=>l.amt);
  const K=(x&&x.k)||[],khc=sum(K.filter(k=>k.mode!=="upi"),k=>k.amt),kh=sum(K,k=>k.amt);
  const fl=op?n(op.total):null,exp=R2((fl||0)+cash+jama-khc-out),cnt=cl?n(cl.total):null;
  return {d,dl:fd(d),open:fl,cash,jama,khc,kh,out:R2(out),exp,cnt,diff:cnt==null||fl==null?null:R2(cnt-exp),by:cl?cl.byName||"":"",n:G.length}};
const isToday=()=>{const [f,t]=SRP.range();return f===t&&f===(S.repDate||T())};
/* 🧾 पूरा हिसाब — तारीख से–तक */
SRP.fullRangeHTML=function(){const D=SRP.bills(),X=SRP.days();if(!D||!X)return bar()+wait;const a=SRP.stats(D.cur),p=SRP.stats(D.prev),V=vs();
  const ds=[];for(let d=D.f;d<=D.t;d=add(d,1))ds.push(d);
  const rows=ds.map(d=>{const B=mineOnly(D.cur).filter(b=>(b.date||d)===d),st=SRP.stats(B),g=SRP.gday(d,B,X[d]);
    const jama=sum((S.ledger||[]).filter(l=>l.date===d&&l.type==="jama"),l=>l.amt);
    return {d,dl:fd(d),n:st.n,sale:st.total,cash:st.cash,upi:st.upi,ud:st.ud,jama,kh:g.kh,pf:st.pf,net:st.pf==null?null:R2(st.pf-g.kh),diff:g.diff,_cls:g.diff!=null&&Math.abs(g.diff)>5?"flag":"",_s:d}}).filter(r=>r.n||r.kh||r.jama);
  const kh=sum(rows,r=>r.kh),jama=sum(rows,r=>r.jama),net=a.pf==null?null:R2(a.pf-kh),gd=rows.filter(r=>r.diff!=null),gbad=gd.filter(r=>Math.abs(r.diff)>5);
  const kp=[{l:"कुल बिक्री",v:a.total,prev:p.total,vs:V,sub:a.n+" बिल"},{l:"नकद",v:a.cash,prev:p.cash,vs:V},{l:"UPI",v:a.upi,prev:p.upi,vs:V},{l:"नई उधारी",v:a.ud,prev:p.ud,vs:V,good:"down",tone:"r"},
    {l:"उधार वसूली",v:jama,tone:"g"},{l:"खर्चा",v:kh,tone:"r"},...(a.pf!=null?[{l:"मुनाफ़ा (अनुमान)",v:a.pf,prev:p.pf,vs:V,tone:"g"},{l:"खर्चे के बाद",v:net,tone:net>=0?"g":"r"}]:[]),
    {l:"छूट दी",v:a.disc,good:"down"},{l:"संस्थाओं को",v:a.inst,tone:"v"},{l:"गल्ला फ़र्क वाले दिन",v:gbad.length,fmt:"n",tone:gbad.length?"r":"",sub:gd.length+" दिन गिना"}];
  return bar()+SRP.card({id:"full",ic:"🧾",title:"पूरा हिसाब · "+(window.SRR?SRR.label():""),warn:gbad.length>0,
    mean:a.n?`${rows.length} दिन में ${SRP.k(a.total)} बिक्री${net!=null?`, खर्चे के बाद ${SRP.k(net)} बचा`:""}। ${gbad.length?`<b style="color:#dc2626">${gbad.length} दिन गल्ला नहीं मिला</b> — लाल दिन देखें।`:gd.length?"जितने दिन गल्ला गिना, सब मिला 👍":"गल्ला गिना नहीं गया — रोज़ बंद करते समय गिनवाएँ।"}`:"",
    kpis:kp,chart:rows.length>1?SRP.bars(rows.map(r=>+r.d.slice(8)+"/"+(+r.d.slice(5,7))),[{name:"नकद",data:rows.map(r=>Math.round(r.cash)),stack:"s",color:"#16a34a"},{name:"UPI",data:rows.map(r=>Math.round(r.upi)),stack:"s",color:"#2563eb"},{name:"उधार",data:rows.map(r=>Math.round(r.ud)),stack:"s",color:"#dc2626"},{name:"खर्चा",type:"line",data:rows.map(r=>Math.round(r.kh)),color:"#7c3aed"}],{legend:1}):null,
    body:rows.length?SRP.table("full",[{k:"dl",l:"तारीख",sort:false},{k:"n",l:"बिल",num:1,fmt:"n"},{k:"sale",l:"बिक्री",num:1,fmt:"rs"},{k:"cash",l:"नकद",num:1,fmt:"rs"},{k:"upi",l:"UPI",num:1,fmt:"rs"},{k:"ud",l:"उधार",num:1,fmt:"rs"},{k:"jama",l:"वसूली",num:1,fmt:"rs"},{k:"kh",l:"खर्चा",num:1,fmt:"rs"},
      ...(own()?[{k:"net",l:"बचा",num:1,html:r=>r.net==null?"—":RS(r.net)}]:[]),{k:"diff",l:"गल्ला",num:1,html:r=>r.diff==null?"—":Math.abs(r.diff)<=5?"✓":(r.diff<0?"−":"+")+RS(Math.abs(r.diff)),txt:r=>r.diff==null?"":r.diff}],rows,{title:"पूरा हिसाब"}):"",
    empty:a.n?"":"इस अवधि में कोई बिक्री नहीं — ऊपर से दूसरी तारीख चुनें।"})};
/* 💰 गल्ला — तारीख से–तक */
SRP.gallaRangeHTML=function(){const D=SRP.bills(),X=SRP.days();if(!D||!X)return bar()+wait;const ds=[];for(let d=D.f;d<=D.t;d=add(d,1))ds.push(d);
  const rows=ds.map(d=>{const g=SRP.gday(d,mineOnly(D.cur),X[d]);return {...g,st:g.n?g.diff==null?(g.open==null?"खोला नहीं":"बंद नहीं"):Math.abs(g.diff)<=5?"✓ मिला":g.diff<0?"कम":"ज़्यादा":"एंट्री नहीं",_cls:g.diff!=null&&Math.abs(g.diff)>5?"flag":"",_s:d}});
  const cnt=rows.filter(r=>r.diff!=null),bad=cnt.filter(r=>Math.abs(r.diff)>5),less=sum(bad.filter(r=>r.diff<0),r=>r.diff),miss=rows.filter(r=>r.diff==null).length;
  return bar()+SRP.card({id:"galla",ic:"💰",title:"गल्ला मिलान · "+(window.SRR?SRR.label():""),warn:bad.length>0,
    mean:cnt.length?(bad.length?`${cnt.length} दिन में से <b style="color:#dc2626">${bad.length} दिन फ़र्क</b> (कुल कम ${SRP.k(-less)}) — उस दिन बंद करने वाले से पूछें।`:`${cnt.length} दिन गिना — सब मिला 👍`)+(miss?` ${miss} दिन गल्ला पूरा गिना नहीं।`:""):"इस अवधि में गल्ला खोला/बंद नहीं किया गया।",
    kpis:[{l:"दिन गिना",v:cnt.length,fmt:"n",sub:"कुल "+rows.length+" दिन"},{l:"फ़र्क वाले दिन",v:bad.length,fmt:"n",tone:bad.length?"r":"g"},{l:"कुल कम",v:-less,tone:less<0?"r":""},{l:"गिना नहीं",v:miss,fmt:"n",tone:miss?"r":""}],
    chart:cnt.length?SRP.bars(rows.map(r=>+r.d.slice(8)+"/"+(+r.d.slice(5,7))),[{name:"फ़र्क",data:rows.map(r=>r.diff==null?0:{value:Math.round(r.diff),itemStyle:{color:Math.abs(r.diff)<=5?"#16a34a":r.diff<0?"#dc2626":"#2563eb"}})}],{h:190}):null,
    body:SRP.table("galla",[{k:"dl",l:"तारीख",sort:false},{k:"open",l:"🌅 खोला",num:1,html:r=>r.open==null?"—":RS(r.open)},{k:"cash",l:"नकद बिक्री",num:1,fmt:"rs"},{k:"jama",l:"वसूली",num:1,fmt:"rs"},{k:"khc",l:"खर्चा",num:1,fmt:"rs"},{k:"out",l:"📤 दिया",num:1,fmt:"rs"},
      {k:"exp",l:"होना चाहिए",num:1,fmt:"rs"},{k:"cnt",l:"🔒 गिना",num:1,html:r=>r.cnt==null?"—":RS(r.cnt)},{k:"diff",l:"फ़र्क",num:1,html:r=>r.diff==null?"—":(r.diff>0?"+":"")+RS(r.diff),txt:r=>r.diff==null?"":r.diff},{k:"st",l:"हाल",sort:false},{k:"by",l:"बंद किया"}],rows,{title:"गल्ला मिलान"})+
      `<p class="note">होना चाहिए = 🌅 खोला + नकद बिक्री + नकद वसूली − नकद खर्चा − 📤 दिया (+ 🔁 वापस)। आज का पूरा हिसाब (वापसी/खुले का डिब्बा समेत) "आज" चुनकर देखें।</p>`})};
/* 📍 रैक-सटीकता — रैक जाँच बनाम ऐप */
SRP.rkRows=function(X){const R={},Dd={};Object.entries(X||{}).forEach(([d,x])=>((x&&x.rk)||[]).forEach(e=>{const rk=String(e.k||"").split("-")[0]||"?";const o=R[rk]||(R[rk]={rk,ok:0,diff:0,gone:0,nw:0,khane:new Set(),last:0});
  const dd=Dd[d]||(Dd[d]={d,ok:0,all:0});(e.rows||[]).forEach(r=>{const k=r.st==="ok"?"ok":r.st==="gone"?"gone":r.st==="new"?"nw":"diff";o[k]++;dd.all++;if(k==="ok")dd.ok++});o.khane.add(e.k);o.last=Math.max(o.last,e.ts||0)}));
  const rows=Object.values(R).map(o=>{const all=o.ok+o.diff+o.gone+o.nw;return {rk:o.rk,rkl:"रैक "+o.rk,kh:o.khane.size,all,ok:o.ok,diff:o.diff,gone:o.gone,nw:o.nw,pct:all?Math.round(o.ok/all*100):null,_cls:all&&o.ok/all<0.8?"flag":"",_s:o.rk}}).sort((a,b)=>(a.pct??101)-(b.pct??101));
  return {rows,days:Object.values(Dd).sort((a,b)=>a.d<b.d?-1:1).map(x=>({...x,pct:x.all?Math.round(x.ok/x.all*100):null}))}};
SRP.rkHTML=function(){const X=SRP.days();if(!X)return bar()+wait;const {rows,days}=SRP.rkRows(X);
  if(!rows.length)return bar()+SRP.card({ic:"📍",title:"रैक-सटीकता",empty:"इस अवधि में रैक जाँच नहीं हुई — औज़ार → 📍 रैक जाँच से रोज़ 1-2 रैक गिनवाएँ।"});
  const all=sum(rows,r=>r.all),ok=sum(rows,r=>r.ok),pct=all?Math.round(ok/all*100):0,worst=rows[0];
  return bar()+SRP.card({id:"rk",ic:"📍",title:"रैक-सटीकता (रैक जाँच बनाम ऐप)",warn:pct<80,mean:`${all} सामान गिने — <b>${pct}%</b> ऐप से मिले।${worst&&worst.pct<100?` सबसे कम सही: <b>रैक ${E(worst.rk)}</b> (${worst.pct}%) — वहाँ माल गलत खाने में या बिना बिल निकल रहा है।`:" सब रैक सही 👍"}`,
    kpis:[{l:"सही मिले",v:pct,fmt:"p",tone:pct>=90?"g":pct>=80?"":"r"},{l:"गिने सामान",v:all,fmt:"n",sub:rows.length+" रैक"},{l:"गिनती अलग",v:sum(rows,r=>r.diff),fmt:"n",tone:"r"},{l:"खाने में नहीं",v:sum(rows,r=>r.gone),fmt:"n"}],
    chart:SRP.bars(rows.map(r=>r.rkl),[{name:"सही %",data:rows.map(r=>({value:r.pct,itemStyle:{color:r.pct>=90?"#16a34a":r.pct>=80?"#eab308":"#dc2626"}})),color:"#16a34a"}],{fmt:"n",h:200}),
    body:(days.length>1?`<p class="note" style="margin:0 0 6px">दिन-वार: ${days.map(x=>fd(x.d).slice(0,5)+" "+(x.pct==null?"—":x.pct+"%")).join(" · ")}</p>`:"")+
      SRP.table("rk",[{k:"rkl",l:"रैक"},{k:"kh",l:"खाने",num:1,fmt:"n"},{k:"all",l:"सामान",num:1,fmt:"n"},{k:"pct",l:"सही %",num:1,html:r=>r.pct==null?"—":r.pct+"%"},{k:"diff",l:"गिनती अलग",num:1,fmt:"n"},{k:"gone",l:"नहीं मिला",num:1,fmt:"n"},{k:"nw",l:"नया मिला",num:1,fmt:"n"}],rows,{title:"रैक-सटीकता",sort:"pct"})})};
/* 🌙 रात 10 बजे अपने-आप (मालिक का फोन, ऐप खुला/पीछे चालू हो तो) — दिन में एक बार सार की शीट + फोन की सूचना */
SRP.NIGHT_H=22;
SRP.nightAuto=function(force){try{if(typeof S==="undefined"||!S.isOwner||S.demo&&!force)return false;const d=T(),h=new Date().getHours();
  if(!force&&(h<SRP.NIGHT_H||localStorage.getItem("se_night")===d||(window.SNT&&SNT.busy&&SNT.busy())))return false;localStorage.setItem("se_night",d);/* 24-12: बिल के बीच में नहीं — ट्रे ख़ाली होने पर */
  const x=SRP.night(),txt=`बिक्री ${RS(x.a.total)} (${x.a.n} बिल)`+(x.net!=null?` · बचा ${RS(x.net)}`:"")+` · गल्ला ${x.cc.diff==null?"गिना नहीं":Math.abs(x.cc.diff)<=5?"✓":RS(x.cc.diff)}`;
  try{if(window.Notification&&Notification.permission==="granted")new Notification("🌙 177 MH — आज का सार",{body:txt,tag:"night-"+d})}catch(e){}
  try{const P=window.Capacitor&&Capacitor.Plugins;if(P&&P.LocalNotifications&&P.LocalNotifications.schedule)P.LocalNotifications.schedule({notifications:[{id:2200,title:"🌙 177 MH — आज का सार",body:txt}]}).catch(()=>{})}catch(e){}
  const sh=document.getElementById("sheet");if(sh&&!sh.querySelector(".sheet,.qpop")){sh.innerHTML=`<div class="scrim" data-close><div class="sheet px srp-ns" role="dialog" aria-label="रात का सार"><div class="grab"></div>
    <div class="sh-head"><div><h3>🌙 आज का सार — ${fd(d)}</h3><span class="note">रात ${SRP.NIGHT_H} बजे अपने-आप · रिपोर्ट → 🌙 रात का एक पन्ना</span></div><button class="x" data-close aria-label="बंद करें">✕</button></div>
    ${SRP.nightHTML()}</div></div>`}
  else{try{toast("🌙 "+txt+" — रिपोर्ट → रात का एक पन्ना")}catch(e){}}
  return true}catch(e){return false}};
setInterval(()=>{try{if(typeof S!=="undefined"&&S.isOwner&&new Date().getHours()>=21)SRP.wxLoad()}catch(e){}SRP.nightAuto()},60000);setTimeout(()=>SRP.nightAuto(),8000);
document.addEventListener("visibilitychange",()=>{if(!document.hidden)setTimeout(()=>SRP.nightAuto(),1500)});
/* ---------- 🤖 Claude के लिए सारा बिल-डेटा — एक फ़ाइल (06-12, विक्रम जी: "हर बिल एक क्लिक में, ताकि आप पूरा रिसर्च करके बताओ") ----------
   रिपोर्ट → 🤖 → "🟢 बिलिंग शुरू से" (पीछे जाकर पहला बिल वाला दिन; 10 खाली दिन लगातार = वहीं से शुरू) या ऊपर चुनी तारीख →
   एक JSON फ़ाइल: हर बिल + हर पंक्ति + सामान-सूची + ग्राहक (मोबाइल नहीं — सिर्फ़ आख़िरी 4 अंक + छोटा निशान) + भाव-बदलाव + रोज़ का गल्ला/खर्चा + अभी का स्टॉक।
   📤 भेजें = फोन का शेयर (Claude ऐप / WhatsApp / Drive) · Claude: scripts/bill_report.py <फ़ाइल> → पूरी रिपोर्ट (docs/बिक्री-विश्लेषण-प्रॉम्प्ट.txt)। सिर्फ़ मालिक। */
SRP.X={busy:0,res:null,prog:""};
SRP.firstDay=async function(maxBack){maxBack=maxBack||400;let d=T(),first=null,empty=0;
  for(let k=0;k<maxBack;k++){const B=await SRR.dayBills(d);if((B||[]).some(b=>b&&!b.cancelled)){first=d;empty=0}else if(first&&++empty>=10)break;
    if(k%5===0){SRP.X.prog="पीछे के दिन देख रहे हैं: "+fd(d);const p=document.getElementById("srpxProg");if(p)p.textContent="⏳ "+SRP.X.prog}d=add(d,-1)}return first||T()};
const hh=ts=>{const x=new Date(ts||0);return String(x.getHours()).padStart(2,"0")+":"+String(x.getMinutes()).padStart(2,"0")};
SRP.custKey=async function(ph){ph=String(ph||"").replace(/\D/g,"").slice(-10);if(ph.length!==10)return "";
  try{const h=await crypto.subtle.digest("SHA-256",new TextEncoder().encode("mh177|"+ph));return "c"+ph.slice(-4)+"-"+[...new Uint8Array(h)].slice(0,3).map(b=>b.toString(16).padStart(2,"0")).join("")}catch(e){return "c"+ph.slice(-4)}};
SRP.exportData=async function(from,to,onp){const P=x=>{SRP.X.prog=x;if(onp)onp(x)};
  P("बिल पढ़ रहे हैं…");const bills=(await SRR.fetch(from,to,(d,a)=>P("बिल: "+d+"/"+a+" दिन"))).filter(Boolean).sort((a,b)=>(a.ts||0)-(b.ts||0));
  P("गल्ला/खर्चा पढ़ रहे हैं…");const days={};for(let d=from;d<=to;d=add(d,1)){const x=await SRP.day(d),B=bills.filter(b=>(b.date||d)===d),g=SRP.gday(d,B,x);
    if(B.length||x.g.length||x.k.length)days[d]={open:g.open,close:g.cnt,exp:g.exp,diff:g.diff,out:g.out,kharch:g.kh,kh:x.k.map(k=>[hh(k.ts),R2(k.amt),String(k.what||k.note||k.cat||""),k.mode||""])}}
  const ids=new Set();bills.forEach(b=>(b.lines||[]).forEach(l=>ids.add(l.id)));
  const ITEM={};(S.items||[]).filter(i=>!i.virtual&&(i.active!==false||ids.has(i.id))).forEach(i=>{ITEM[i.id]=[i.short||i.name||"",i.hi||"",typeof mcat==="function"?mcat(i):i.cat||"",typeof billSeg==="function"?billSeg({id:i.id}):"",i.unit||"pc",n(i.mrp),n(i.sale),n(window.SF&&SF.costOf?SF.costOf(i):i.cost),String(i.rack||""),String(i.brand||""),i.active===false?0:1,(S.pstock&&S.pstock[i.id]&&i.track)?n(S.pstock[i.id].qty):null]});
  const CK={},CU={};const ck=async ph=>{if(!ph)return "";if(CK[ph]==null)CK[ph]=await SRP.custKey(ph);return CK[ph]};
  const out=[];for(const b of bills){const p=b.pay||{},k=await ck(b.custPhone);
    if(k&&!CU[k]){const c=(S.customers||[]).find(x=>x.id===String(b.custPhone).slice(-10))||{};CU[k]=[c.name||b.custName||"",n(c.visits),n(c.spent),c.firstTs||0,c.lastTs||0]}
    out.push([b.no,b.date,hh(b.ts),b.byName||"",b.mode||"walk",b.mode==="walk"?"":String(b.partyName||""),k,b.custName||"",n(b.sub),n(b.disc),n(b.total),n(p.cash),n(p.upi),n(p.udhar),b.payMode||"",b.settled===false?0:1,b.cancelled?1:0,b.saveMs==null?null:n(b.saveMs),n(b.tok)||0,
      (b.lines||[]).map(l=>[l.id,l.name||"",n(l.qty),l.unit||"",n(l.rate),n(l.amt),n(l.cost),l.free?1:0,l.changed?1:0,l.ns==null?null:n(l.ns),l.rk||""])])}
  const f0=new Date(from+"T00:00:00").getTime(),t0=new Date(to+"T23:59:59").getTime();
  const PL=(SRP.plog()||[]).filter(l=>l.ts>=f0&&l.ts<=t0).map(l=>[l.ts,l.itemId,l.field,l.old,l.new,l.byName||""]);
  return {_what:"177 MH वेट कैंटीन (बाड़मेर) — बिल-डेटा, Claude के विश्लेषण के लिए",_how:"177-MH- रिपो: python3 scripts/bill_report.py <यह फ़ाइल> · docs/बिक्री-विश्लेषण-प्रॉम्प्ट.txt",
    v:1,org:"mh177",made:new Date().toISOString(),from,to,
    cols:{bill:["no","date","time","by","mode","party","cust","custName","sub","disc","total","cash","upi","udhar","payMode","settled","cancelled","saveMs","tok","lines"],
      line:["id","name","qty","unit","rate","amt","cost","free","changed","noStockHad","rack"],item:["name","hi","cat","seg","unit","mrp","sale","cost","rack","brand","active","stockNow"],
      cust:["name","visitsAll","spentAll","firstTs","lastTs"],plog:["ts","itemId","field","old","new","by"],day:["open","close","expected","diff","out","kharch","kh:[time,amt,what,mode]"]},
    items:ITEM,bills:out,cust:CU,plog:PL,days};
};
SRP.cldxHTML=function(){if(!own())return `<div class="srp-e">यह सिर्फ़ विक्रम जी के फोन पर</div>`;const X=SRP.X,r=X.res;
  return bar()+`<p class="note srp-old">🗃️ पुराना तरीका — बिल-डेटा अब अपने-आप (claude-data शाखा से) हर घंटे निजी हिसाब-रिपो में पहुँचता है। यह फ़ाइल सिर्फ़ तब, जब Claude अलग से माँगे।</p>`+SRP.card({id:"cldx",ic:"🤖",title:"Claude के लिए सारा बिल-डेटा — एक फ़ाइल",
    mean:"एक दबाव में आज तक का हर बिल, हर सामान, समय, साथी, भुगतान, ग्राहक (नंबर छिपाकर), भाव-बदलाव, गल्ला-खर्चा — एक फ़ाइल में। उसे Claude को भेजें: किस दिन/घंटे क्या बिकता है, कौन-से सामान साथ में बिकते हैं, ग्राहकों की आदत, क्या मँगवाएँ, क्या बंद करें — पूरी योजना बनेगी।",
    body:`<ol class="srp-steps"><li><b>🟢 बिलिंग शुरू से</b> दबाएँ (या ऊपर तारीख चुनकर 📅)</li><li>फ़ाइल बनते ही <b>📤 भेजें</b> → <b>Claude</b> ऐप चुनें (या WhatsApp/Drive में अपने पास)</li><li>Claude की चैट में लिखें: <i>"यह 177 का बिल-डेटा है, पूरा विश्लेषण करो"</i></li></ol>
      <div class="srp-btns"><button type="button" class="big" data-srpx="all"${X.busy?" disabled":""}>🟢 बिलिंग शुरू से — फ़ाइल बनाएँ</button><button type="button" class="big ghost" data-srpx="rng"${X.busy?" disabled":""}>📅 ऊपर चुनी तारीख (${E(window.SRR?SRR.label():"")})</button></div>
      <p class="note" id="srpxProg">${X.busy?"⏳ "+E(X.prog):""}</p>
      ${r?`<div class="srp-prep"><b>✅ फ़ाइल तैयार — ${E(r.name)}</b><div>${fd(r.from)} से ${fd(r.to)} · ${r.nb} बिल · ${r.nl} पंक्तियाँ · ${r.ni} सामान · ${r.nc} ग्राहक · ${r.kb} KB</div>
        <div class="srp-btns"><button type="button" class="big" data-srpxs>📤 भेजें (Claude / WhatsApp / Drive)</button>${r.kb<900?`<button type="button" class="big ghost" data-srpxc>📋 कॉपी करें (चैट में चिपकाने के लिए)</button>`:""}</div></div>`:""}`})};
document.addEventListener("click",async e=>{let b;
  if((b=e.target.closest("[data-srpx]"))){if(SRP.X.busy||!own())return;SRP.X.busy=1;SRP.X.res=null;rer();
    try{const all=b.dataset.srpx==="all";let [f,t]=SRP.range();if(all){f=await SRP.firstDay();t=T()}
      const data=await SRP.exportData(f,t,x=>{const p=document.getElementById("srpxProg");if(p)p.textContent="⏳ "+x});const txt=JSON.stringify(data);
      SRP.X.res={txt,name:"177MH-bill-data-"+f+"-to-"+t,from:f,to:t,nb:data.bills.length,nl:data.bills.reduce((a,x)=>a+x[19].length,0),ni:Object.keys(data.items).length,nc:Object.keys(data.cust).length,kb:Math.round(txt.length/1024)};
      try{if(window.SEW&&SEW.crumb)SEW.crumb("export","बिल-डेटा "+SRP.X.res.nb+" बिल")}catch(x){}}
    catch(x){toast("फ़ाइल नहीं बनी — नेट देखें ("+(x&&x.message||"")+")")}SRP.X.busy=0;rer();return}
  if(e.target.closest("[data-srpxs]")){const r=SRP.X.res;if(!r)return;const bl=new Blob([r.txt],{type:"application/json"});
    try{if(window.SX&&SX.shareBlob){await SX.shareBlob(bl,r.name,"json","application/json","177 MH बिल-डेटा "+fd(r.from)+" से "+fd(r.to)+" — Claude, पूरा विश्लेषण करो");return}}catch(x){}
    const a=document.createElement("a");a.href=URL.createObjectURL(bl);a.download=r.name+".json";document.body.appendChild(a);a.click();a.remove();toast("⬇️ "+r.name+".json");return}
  if(e.target.closest("[data-srpxc]")){const r=SRP.X.res;if(!r)return;try{await navigator.clipboard.writeText(r.txt);toast("📋 कॉपी हो गया — Claude की चैट में चिपकाएँ")}catch(x){toast("कॉपी नहीं हुआ — 📤 भेजें से फ़ाइल भेजें")}}});
/* ---------- 📈 हल्का चार्ट (SVG, बिना ECharts — हल्के मोड/सस्ते फोन में भी) — हर तारीख वाली जगह (06-12, विक्रम जी) ----------
   SRP.spark(series,labels,{h,stack,title}) — series=[{n,v:[…],c}] · आज के बिल टैब (SRP.billsSpark), उधार बिल-रजिस्टर (SRP.udSpark), रिपोर्ट-घर (SRP.homeHTML) */
SRP.spark=function(series,labels,o){o=o||{};const N=labels.length;if(!N)return "";const H=o.h||84,W=Math.max(N*14,300),pad=16,bw=Math.max(3,Math.min(22,(W-8)/N*0.7));
  const tot=i=>series.reduce((a,s)=>a+Math.max(0,n(s.v[i])),0),mx=Math.max(1,...labels.map((_,i)=>o.stack?tot(i):Math.max(...series.map(s=>n(s.v[i])))));
  const x=i=>4+(W-8)*(i+0.5)/N;let bars="";
  labels.forEach((_,i)=>{let base=H-pad;series.forEach((s,k)=>{const v=Math.max(0,n(s.v[i]));if(!v)return;const h=Math.max(1.5,v/mx*(H-pad-10));
    const bx=o.stack?x(i)-bw/2:x(i)-bw/2+(k-(series.length-1)/2)*(bw/series.length);const w=o.stack?bw:bw/series.length;
    bars+=`<rect x="${bx.toFixed(1)}" y="${(base-h).toFixed(1)}" width="${w.toFixed(1)}" height="${h.toFixed(1)}" rx="${Math.min(3,w/2).toFixed(1)}" fill="${s.c}"><title>${E(labels[i])}: ${E(s.n)} ${RS(Math.round(v))}</title></rect>`;if(o.stack)base-=h})});
  const step=Math.ceil(N/8);const lbl=labels.map((l,i)=>i%step===0||i===N-1?`<text x="${x(i).toFixed(1)}" y="${H-3}" text-anchor="middle" font-size="9" fill="currentColor" opacity=".7">${E(l)}</text>`:"").join("");
  return `<div class="srp-sp">${o.title?`<div class="srp-sph"><b>${E(o.title)}</b><span>${series.map(s=>`<i style="background:${s.c}"></i>${E(s.n)}`).join(" ")}</span></div>`:""}
    <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" width="100%" height="${H}" role="img" aria-label="${E(o.title||"चार्ट")}"><line x1="0" x2="${W}" y1="${H-pad}" y2="${H-pad}" stroke="currentColor" opacity=".15"/>${bars}${lbl}</svg>
    <small>सबसे ऊँचा: ${RS(Math.round(mx))}</small></div>`};
const dl=(f,t)=>{const L=[];for(let d=f;d<=t;d=add(d,1))L.push(d);return L};
const dlab=d=>+d.slice(8)+"/"+(+d.slice(5,7));
SRP.billsSpark=function(bills,from,to){const sale=(bills||[]).filter(b=>!b.cancelled&&b.mode!=="inst");if(!sale.length)return "";
  if(from===to){const H={};sale.forEach(b=>{const h=new Date(b.ts||0).getHours();H[h]=(H[h]||0)+n(b.total)});const hs=Object.keys(H).map(Number),a=Math.min(...hs),z=Math.max(...hs),L=[];for(let h=a;h<=z;h++)L.push(h);
    return SRP.spark([{n:"बिक्री",v:L.map(h=>H[h]||0),c:"#f97316"}],L.map(h=>h+":00"),{title:"⏰ घंटे-वार बिक्री"})}
  const D=dl(from,to);if(D.length>400)return "";const M={};sale.forEach(b=>{const k=b.date||to,o=M[k]||(M[k]={c:0,u:0,d:0});const p=b.pay||{};o.c+=n(p.cash);o.u+=n(p.upi);o.d+=n(p.udhar)});
  if(D.length>62){/* वित्त वर्ष: महीने-वार */const MM={};D.forEach(d=>{const m=d.slice(0,7),o=MM[m]||(MM[m]={c:0,u:0,d:0}),x=M[d];if(x){o.c+=x.c;o.u+=x.u;o.d+=x.d}});const ks=Object.keys(MM);
    return SRP.spark([{n:"नकद",v:ks.map(k=>MM[k].c),c:"#16a34a"},{n:"UPI",v:ks.map(k=>MM[k].u),c:"#2563eb"},{n:"उधार",v:ks.map(k=>MM[k].d),c:"#dc2626"}],ks.map(k=>k.slice(5)+"/"+k.slice(2,4)),{title:"📅 महीने-वार बिक्री",stack:1,h:96})}
  return SRP.spark([{n:"नकद",v:D.map(d=>(M[d]||{}).c||0),c:"#16a34a"},{n:"UPI",v:D.map(d=>(M[d]||{}).u||0),c:"#2563eb"},{n:"उधार",v:D.map(d=>(M[d]||{}).d||0),c:"#dc2626"}],D.map(dlab),{title:"📈 दिन-वार बिक्री",stack:1,h:96})};
SRP.udSpark=function(rows,from,to){const D=dl(from,to);if(D.length<2||D.length>400)return "";const M={};(rows||[]).forEach(r=>{const o=M[r.date]||(M[r.date]={ud:0,inst:0,jama:0});o[r.t]=(o[r.t]||0)+n(r.amt)});
  const keys=D.length>62?[...new Set(D.map(d=>d.slice(0,7)))]:D,get=(k,t)=>D.length>62?D.filter(d=>d.startsWith(k)).reduce((a,d)=>a+((M[d]||{})[t]||0),0):((M[k]||{})[t]||0);
  return SRP.spark([{n:"उधार दिया",v:keys.map(k=>get(k,"ud")),c:"#dc2626"},{n:"संस्था",v:keys.map(k=>get(k,"inst")),c:"#7c3aed"},{n:"जमा मिला",v:keys.map(k=>get(k,"jama")),c:"#16a34a"}],keys.map(k=>k.length===7?k.slice(5)+"/"+k.slice(2,4):dlab(k)),{title:"📒 उधार बनाम जमा",h:90})};
/* रिपोर्ट-घर: चुनी अवधि का छोटा सार + चार्ट (आज चुना हो तो नहीं — "आज एक नज़र में" पहले से) */
SRP.homeHTML=function(){if(!window.SRR)return "";const [f,t]=SRP.range();const bar0=`<div class="srp-home">${SRR.barHTML()}`;
  if(f===t&&f===(S.repDate||T()))return bar0+`<p class="note" style="margin:0 0 8px">ऊपर से 7 दिन / वित्त वर्ष चुनें — नीचे की हर तारीख वाली रिपोर्ट उसी अवधि की बनेगी।</p></div>`;
  const D=SRP.bills();if(!D)return bar0+wait+"</div>";const a=SRP.stats(D.cur),p=SRP.stats(D.prev),V=vs();
  return bar0+`<div class="srp-ks">${[{l:"बिक्री",v:a.total,prev:p.total,vs:V},{l:"बिल",v:a.n,prev:p.n,fmt:"n",vs:V},...(a.pf!=null?[{l:"मुनाफ़ा",v:a.pf,prev:p.pf,vs:V,tone:"g"}]:[]),{l:"उधार",v:a.ud,prev:p.ud,vs:V,good:"down",tone:"r"}].map(SRP.kpi).join("")}</div>${SRP.billsSpark(mineOnly(D.cur),D.f,D.t)}</div>`};
/* ---------- D0: ⚠ ज़रूरी पट्टी ---------- */
SRP.alerts=function(ctx){ctx=ctx||{};const A=[];const cr=(S.cancelReqs||[]).length;if(cr)A.push(["cancel","🚫",cr+" रद्द अर्ज़ी",""]);
  const rb=window.SBB?SBB.rates(7).filter(r=>r.bad).length:0;if(rb)A.push(["rates","✏️",rb+" भाव गड़बड़","rates"]);
  const cc=ctx.cc||(typeof cashCalc==="function"&&S.repDate?cashCalc(S.repDate):null);if(cc&&cc.diff!=null&&Math.abs(cc.diff)>5)A.push(["galla","💰","गल्ला "+RS(cc.diff),"galla"]);
  const ns=ctx.ns||0;if(ns)A.push(["ns","🚫",ns+" बिना स्टॉक","nostock"]);const ag=SRP.agingRows().B[3];if(ag.v>0)A.push(["aging","⏳",SRP.k(ag.v)+" उधार 60+ दिन","aging"]);return A};
SRP.alertHTML=function(ctx){if(!own())return "";const A=SRP.alerts(ctx);if(!A.length)return `<div class="srp-ok">✅ आज कोई ज़रूरी चेतावनी नहीं</div>`;
  return `<div class="srp-al" role="region" aria-label="ज़रूरी"><b>⚠ ज़रूरी</b>${A.map(([k,ic,t,sel])=>sel?`<button type="button" data-rsel="${sel}">${ic} ${E(t)}</button>`:`<span>${ic} ${E(t)}</span>`).join("")}</div>`};
/* ---------- जुड़ाव: renderReport के REP में ---------- */
SRP.MEAN={sum:"किसी भी तारीख/महीने/वित्त वर्ष की बिक्री, मुनाफ़ा — पिछली अवधि से तुलना",hour:"कब भीड़ — तारीख से–तक",staff:"हर साथी: बिल, औसत, भाव बदले, रद्द, बिल-समय",flags:"छूट या भाव बदले बिल — तारीख से–तक",rates:"MRP · बिक्री · रैक बदलाव — साथी/किस्म फ़िल्टर",
  cat:"किराना/मिठाई/फास्ट फूड/सब्ज़ी/दूध — हिस्सा और मुनाफ़ा",cust:"नए बनाम पुराने, बार-बार आने वाले, सोए",aging:"किसका उधार कितने दिन से — पहले किससे वसूलें",ff:"फास्ट फूड टोकन किस घंटे ज़्यादा",pvs:"माल खरीदा बनाम बेचा — महीना-वार",speed:"बटन दबाने से बिल-शीट तक कितना समय",cldx:"हर बिल, हर सामान, ग्राहक की आदत — एक दबाव में फ़ाइल, Claude पूरी योजना बनाए",night:"रात 10 बजे एक पन्ने का सार — WhatsApp/A4",rkacc:"हर रैक में कितना माल ऐप से मिला — कहाँ गड़बड़"};
SRP.patch=function(REP,R){try{const rep=(id,f)=>{const r=REP.find(x=>x.id===id);if(r){f(r)}};
  rep("hour",r=>{r.html=SRP.hourHTML;r.t="घंटे-वार बिक्री (कब भीड़) · तारीख से–तक"});
  rep("staff",r=>{r.html=SRP.staffHTML;r.t="साथी-वार हिसाब (बिल · भाव · रद्द · ⚡)"});
  rep("flags",r=>{r.html=SRP.flagsHTML});
  rep("rates",r=>{r.html=SRP.ratesHTML});
  rep("full",r=>{const o=r.html;r.html=()=>isToday()?bar()+o():SRP.fullRangeHTML();r.t="पूरा हिसाब (आज · तारीख से–तक)"});
  rep("galla",r=>{const o=r.html;r.html=()=>isToday()?bar()+o():SRP.gallaRangeHTML();r.t="गल्ला मिलान (आज · तारीख से–तक)"});
  const at=REP.findIndex(r=>r.id==="full");
  const D=[R("sum","day","📅","बिक्री का सार (तारीख से–तक · तुलना)",window.SRR?SRR.label():"",SRP.sumHTML),R("night","day","🌙","रात का एक पन्ना (WhatsApp / A4)","",SRP.nightHTML),R("speed","day","⚡","बिल कितनी जल्दी बना","",SRP.speedHTML)];
  REP.splice(at+1,0,...D);
  const ik=REP.findIndex(r=>r.id==="rkchk");if(ik>=0)REP.splice(ik+1,0,R("rkacc","item","🎯","रैक-सटीकता — रैक जाँच बनाम ऐप (तारीख से–तक)","",SRP.rkHTML));
  const ip=REP.findIndex(r=>r.id==="profit");REP.splice(ip+1,0,R("cat","item","🍩","श्रेणी-वार बिक्री / मुनाफ़ा (डोनट)","",SRP.catHTML));
  const ia=REP.findIndex(r=>r.id==="ledger");const ag=SRP.agingRows();REP.splice(ia+1,0,R("aging","party","⏳","उधार कितना पुराना (0-7 / 8-30 / 31-60 / 60+)",ag.B[3].v>0?SRP.k(ag.B[3].v)+" 60+":"",SRP.agingHTML,ag.B[3].v>0));
  const it=REP.findIndex(r=>r.id==="topc");REP.splice(it,0,R("cust","party","👥","ग्राहक — नए · पुराने · बार-बार","",SRP.custHTML));
  const ch=REP.findIndex(r=>r.id==="charts");REP.splice(ch+1,0,R("ff","long","🎟️","फास्ट फूड टोकन घंटे-वार","",SRP.ffHTML),...(own()?[R("pvs","long","🔁","खरीद बनाम बिक्री (महीना-वार)","",SRP.pvsHTML)]:[]));
  /* 🧹 14-12 सफ़ाई 12 (विक्रम जी): Claude तक डेटा का मुख्य रास्ता = claude-data शाखा (हिसाब-रिपो हर घंटे) — यह फ़ाइल "🗃️ पुराना तरीका", सबसे नीचे; काम वैसा ही */
  REP.push(R("cldx","long","🗃️","पुराना तरीका · 🤖 Claude के लिए बिल-डेटा फ़ाइल","",SRP.cldxHTML));
  }catch(e){try{window.SEW&&SEW.report("SRP.patch "+(e&&e.message))}catch(x){}}};
const _rr=typeof renderReport==="function"?renderReport:null;
if(_rr){renderReport=function(){const r=_rr.apply(this,arguments);try{const p=document.getElementById("p-report");if(p&&S.repSel)SRP.mount();
    else if(p&&own()){const h=p.querySelector(".daterow");if(h&&!p.querySelector(".srp-home")){h.insertAdjacentHTML("afterend",SRP.homeHTML())}
      /* 🧹 14-12 सफ़ाई 5: 📊 चार्ट-घर रिपोर्ट के ऊपर एक पट्टी (☰ का अलग बटन "📈 रिपोर्ट और चार्ट" में मिला) — नई पढ़ाई नहीं, सिर्फ़ रास्ता */
      if(window.SCH&&!p.querySelector(".srp-chs")){const at=p.querySelector(".srp-home")||h;const x=`<button type="button" class="srp-chs" data-srpchs><i aria-hidden="true">📊</i><span><b>चार्ट-घर</b><small>भीड़ का समय · मुनाफ़ा · स्टॉक कितने दिन · साथी-वार</small></span><u aria-hidden="true">›</u></button>`;
        if(at)at.insertAdjacentHTML("beforebegin",x);else p.insertAdjacentHTML("afterbegin",x)}}}catch(e){}return r}}
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-srpchs]");if(!b||typeof S==="undefined")return;S.repSel="charts";try{renderReport()}catch(x){}try{window.scrollTo(0,0)}catch(x){}});
const css=document.createElement("style");css.textContent=`
.srp-chs{display:flex;align-items:center;gap:10px;width:100%;min-height:52px;margin:0 0 10px;padding:8px 12px;border:0;border-radius:14px;background:var(--surface,#fff);color:var(--ink);text-align:left;box-shadow:var(--shadow);font:inherit}
.srp-chs i{font-style:normal;font-size:22px;flex:none}.srp-chs span{flex:1;min-width:0}.srp-chs b{display:block;font-size:15px}.srp-chs small{display:block;font-size:12px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.srp-chs u{text-decoration:none;color:var(--muted);font-size:22px}
.srp-old{margin:0 0 8px;padding:8px 10px;border-radius:12px;background:var(--warn-bg,#fef3c7);color:var(--warn-ink,#92400e)}
.srp-c{background:var(--surface,#fff);border:1px solid var(--line,#e5e7eb);border-radius:16px;padding:12px;margin:0 0 12px;box-shadow:0 1px 3px rgba(15,23,42,.06)}
.srp-c.warn{border-color:#fca5a5;box-shadow:0 0 0 2px rgba(220,38,38,.08)}
.srp-c .srp-h h3{margin:0;font-size:16px;line-height:1.25}.srp-m{margin:4px 0 8px;font-size:13px;line-height:1.45;color:var(--muted)}.srp-m b{color:var(--ink)}
.srp-ks{display:grid;grid-template-columns:repeat(auto-fit,minmax(104px,1fr));gap:7px;margin:0 0 10px}
.srp-k{border-radius:12px;padding:8px 10px;background:color-mix(in srgb,#3b82f6 7%,var(--surface,#fff));border:1px solid color-mix(in srgb,#3b82f6 16%,transparent);min-width:0}
.srp-k.g{background:color-mix(in srgb,#16a34a 9%,var(--surface,#fff));border-color:color-mix(in srgb,#16a34a 22%,transparent)}.srp-k.r{background:color-mix(in srgb,#dc2626 8%,var(--surface,#fff));border-color:color-mix(in srgb,#dc2626 22%,transparent)}
.srp-k.v{background:color-mix(in srgb,#7c3aed 8%,var(--surface,#fff));border-color:color-mix(in srgb,#7c3aed 22%,transparent)}
.srp-k span{display:block;font-size:11.5px;font-weight:700;color:var(--muted);line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.srp-k b{display:block;font-size:20px;font-weight:900;line-height:1.15;font-variant-numeric:tabular-nums;color:var(--ink);white-space:nowrap}
.srp-k small{display:block;font-size:11px;font-weight:800;color:var(--muted)}.srp-k small.g{color:#15803d}.srp-k small.r{color:#dc2626}.srp-k small em{font-style:normal;font-weight:600;opacity:.8}
.srp-ch{width:100%;margin:0 0 8px}.srp-e{padding:14px;text-align:center;color:var(--muted);font-weight:700;background:var(--chip-bg,#f3f4f6);border-radius:12px}
.srp-tb{display:flex;flex-wrap:wrap;gap:5px;align-items:center;margin:4px 0 6px}.srp-tb .chip{padding:5px 9px;font-size:12px}.srp-sl{font-size:12px;color:var(--muted)}.srp-act{margin-left:auto;display:flex;gap:5px}
.srp-q{margin:2px 0 6px}.srp-t td.n,.srp-t th.n{text-align:right;font-variant-numeric:tabular-nums}.srp-t tr.flag td{color:#b91c1c}.srp-t tr[data-skob]{cursor:pointer}
.srp-f{display:flex;flex-wrap:wrap;gap:5px;margin:0 0 6px}.srp-f .chip{padding:5px 9px;font-size:12.5px}.srp-f .chip b{opacity:.7}
.srp-al{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:0 0 10px;padding:8px 10px;border-radius:14px;background:#fef2f2;border:1.5px solid #fca5a5}
.srp-al b{color:#b91c1c;font-size:13.5px}.srp-al button,.srp-al span{border:0;border-radius:99px;padding:5px 10px;font:700 12.5px inherit;background:#fff;color:#991b1b;box-shadow:0 1px 2px rgba(0,0,0,.08)}
.srp-ok{margin:0 0 10px;padding:7px 10px;border-radius:12px;background:#f0fdf4;color:#15803d;font-weight:700;font-size:13px}
.srp-prep{display:grid;gap:4px;margin:0 0 10px;padding:10px 12px;border-radius:14px;background:color-mix(in srgb,#0ea5e9 9%,var(--surface,#fff));border:1px solid color-mix(in srgb,#0ea5e9 25%,transparent);font-size:13.5px;line-height:1.45}.srp-prep b{font-size:14.5px}.srp-prep small{color:var(--muted);font-size:11px}
.srp-sp{margin:4px 0 10px;padding:8px 10px;border-radius:14px;background:var(--surface,#fff);border:1px solid var(--line,#e5e7eb);color:var(--ink)}.srp-sp svg{display:block}
.srp-sph{display:flex;justify-content:space-between;gap:8px;align-items:center;margin:0 0 4px;font-size:13px}.srp-sph span{font-size:11px;color:var(--muted);display:flex;gap:6px;align-items:center;flex-wrap:wrap}
.srp-sph i{display:inline-block;width:9px;height:9px;border-radius:3px;margin-right:2px}.srp-sp small{font-size:11px;color:var(--muted)}
.srp-home{margin:0 0 10px}
.srp-steps{margin:0 0 10px;padding-left:22px;display:grid;gap:4px;font-size:14px;line-height:1.45}
.srp-pre{white-space:pre-wrap;font:600 13.5px/1.55 inherit;background:var(--chip-bg,#f8fafc);border-radius:12px;padding:10px;margin:0 0 8px}.srp-btns{display:grid;gap:6px}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]) .srp-al{background:#3b1111;border-color:#7f1d1d}:root:not([data-theme="light"]) .srp-al b{color:#fecaca}:root:not([data-theme="light"]) .srp-ok{background:#052e16;color:#86efac}}
html[data-theme="dark"] .srp-al{background:#3b1111;border-color:#7f1d1d}html[data-theme="dark"] .srp-al b{color:#fecaca}html[data-theme="dark"] .srp-ok{background:#052e16;color:#86efac}
/* 360px: तालिका बग़ल में न खिसके — हर पंक्ति एक कार्ड */
@media (max-width:420px){.srp-t thead{display:none}table.srp-t{min-width:0!important}.srp-t,.srp-t tbody,.srp-t tr,.srp-t td{display:block;width:100%;box-sizing:border-box}
  .srp-t tr{border:1px solid var(--line,#e5e7eb);border-radius:12px;padding:6px 9px;margin:0 0 6px;background:var(--surface,#fff)}
  .srp-t td{display:flex;justify-content:space-between;gap:10px;padding:2px 0!important;border:0!important;text-align:right}.srp-t td:before{content:attr(data-l);color:var(--muted);font-weight:700;font-size:12px;text-align:left}
  .srp-t td:first-child{font-weight:800;font-size:14px}.srp-tw{overflow:visible!important}}`;
document.head.appendChild(css);
})();
