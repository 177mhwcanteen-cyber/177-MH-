/* 🎨 SCK — चार्ट-किट (14-12-2026, विक्रम जी: "हर जगह साफ़, सुंदर, एक जैसे रंग वाले चार्ट — नील = ऐप, केसरिया = पैसा,
   उजली और अँधेरी दोनों थीम, 360px पर बड़े अक्षर, हर चार्ट के ऊपर एक लाइन 'इसका मतलब'")
   ⚠ यह किट se-charts.js के ऊपर है (नई फ़ाइल नहीं — index.html/build.mjs छुए बिना हर स्क्रीन को मिले)।
   • रंग: 6 पक्के खाने (क्रम कभी नहीं बदलता, घुमाकर दोबारा नहीं) — 1 नील (ऐप/गिनती) · 2 केसरिया (पैसा) · 3 फ़िरोज़ी · 4 सुनहरा · 5 गुलाबी · 6 हरा;
     7वाँ+ = "अन्य" (धूसर)। जाँचा: dataviz validate_palette.js — उजली (#ffffff) और अँधेरी (#1c1c1e) दोनों में ALL PASS
     (पास-पास CVD ΔE ≥ 9.4 / 10.1, सामान्य ΔE ≥ 18.5 / 19.0, हर रंग ≥ 3:1; पहले 3 खाने --pairs all भी पास)।
   • नाम से पक्का रंग (SCK.ENT): UPI/खरीद = 1, नकद/बिक्री = 2, उधार/मुनाफ़ा = 3, संस्था = 4 — छाँटने/छिपाने पर रंग नहीं बदलता।
   • स्थिति-रंग (ठीक/ध्यान/ख़राब/जानकारी) अलग, हमेशा शब्द/निशान के साथ। मात्रा (heatmap) = एक ही रंग (नील) हल्के→गहरा।
   • SCK.base(opt) = हर ECharts सेटिंग पर एक जैसी परत: Mukta 13px, धीमी ग्रिड, 2px लकीर, 4px गोल खंभे, थीम के रंग, tooltip।
     पुराने सीधे लिखे रंग (#16a34a हरा, #dc2626 लाल…) भी यहीं किट के रंग में बदलते हैं (SCK.LEG)।
   • SCK.draw(el, fn) — ECharts ज़रूरत पर (GTK.ec), resize अपने-आप, बंद/हटे चार्ट dispose (SCK.sweep), थीम बदले तो फिर से रंग।
   • SCK.mean(t) = "💡 इसका मतलब: …" लाइन · SCK.table(...) = 📋 तालिका (चार्ट न दिखे/पढ़ना हो तो) · SCK.top(L,n) = 6 से ज़्यादा → "अन्य"।
   ⛔ कोई Firebase पढ़ाई नहीं — किट सिर्फ़ रंग/बनावट है; डेटा हर स्क्रीन की याद (S.dayBills, SCH._c, SDM DS, SPC.kh) से। बिलिंग पर कभी लोड नहीं।
   जाँच: tests/charts.py (क्रम, दोनों थीम, इसका मतलब, साथी को मालिक वाले चार्ट नहीं) */
(function(){
"use strict";
if(window.SCK)return;
const SCK=window.SCK={};
const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
SCK.FONT='"Mukta","Baloo 2",system-ui,sans-serif';
/* पक्के रंग — दोनों थीम अलग चुने (अँधेरी = उसी रंग के अँधेरे-लायक कदम, उल्टा नहीं) */
SCK.PAL={
  light:{s:["#4f46e5","#ea580c","#00a383","#b98500","#d6408a","#1f8a3c"],other:"#9a9caf",
    ink:"#14162b",muted:"#5f6379",grid:"#eceef5",axis:"#c9ccd9",surface:"#ffffff",
    good:"#1d6a44",warn:"#b45309",bad:"#c42f28",info:"#2563eb",
    seq:["#eef0ff","#c9cbfb","#9c99f3","#7069ea","#4f46e5","#332c9e"]},
  dark:{s:["#8b85ff","#e76624","#00a888","#c08a10","#e24d8b","#0aac23"],other:"#6e7083",
    ink:"#f1f2fb",muted:"#a3a6bd",grid:"#2a2b33",axis:"#45475a",surface:"#1c1c1e",
    good:"#46b97c",warn:"#ffb35c",bad:"#f0675d",info:"#7aa8ff",
    seq:["#23233a","#302d63","#453f99","#615ad0","#8b85ff","#bdb9ff"]}};
SCK.APP=0;SCK.MONEY=1;
/* नाम → खाना (रंग इकाई के साथ रहता है, क्रम/रैंक के साथ नहीं) */
SCK.ENT={"UPI":0,"खरीद":0,"माल खरीद":0,"ख़रीद":0,"बिल":0,"नकद":1,"बिक्री":1,"बिक्री ₹":1,"इस हफ़्ते":1,"आज":1,"उधार":2,"मुनाफ़ा":2,"मुनाफ़ा ₹":2,"संस्था":3,"टोकन":3,
  "पिछला हफ़्ता":"other","कल":"other","अन्य":"other"};
/* पुराने सीधे लिखे रंग → किट (अर्थ वही: हरा = ठीक, लाल = ख़राब, पीला = ध्यान) */
const LEG0={good:["#16a34a","#15803d","#22a06b","#1f8a4c","#0f766e","#30d158","#86efac"],bad:["#dc2626","#ef4444","#d64545","#b91c1c","#dc3c3d","#ff6961"],
  warn:["#f59e0b","#eab308","#f0a500","#fbbf24","#fde68a"],info:["#2563eb","#3b82f6","#2f6fdb","#257de0","#64a8ff"],money:["#f97316","#ea580c","#ff7a1a","#c2410c"],
  app:["#6366f1","#4f46e5","#7c3aed","#1e3a8a","#8a63d2","#8b85ff"],other:["#cbd5e1","#64748b","#9ca3af","#6b7280","#e5e7eb","#666","#666666"]};
SCK.LEG={};Object.entries(LEG0).forEach(([k,L])=>L.forEach(h=>SCK.LEG[h]=k));
SCK.dark=function(){try{const h=document.documentElement,t=h.dataset.theme;if(t==="dark")return true;if(t==="light")return false;return !!(window.matchMedia&&matchMedia("(prefers-color-scheme: dark)").matches)}catch(e){return false}};
SCK.tok=function(){const P=SCK.PAL[SCK.dark()?"dark":"light"];return {...P,s:P.s.slice(),dark:SCK.dark(),app:P.s[0],money:P.s[1]}};
/* रंग: खाना-नंबर (0-5) | नाम (ENT) | भूमिका (app/money/good/warn/bad/info/other) */
SCK.c=function(k){const t=SCK.tok();if(typeof k==="number")return k>=0&&k<6?t.s[k]:t.other;if(k==null)return t.s[0];
  if(Object.prototype.hasOwnProperty.call(SCK.ENT,k)){const v=SCK.ENT[k];return v==="other"?t.other:t.s[v]}
  if(t[k]&&typeof t[k]==="string")return t[k];const m=SCK.LEG[String(k).toLowerCase()];return m?SCK.c(m):k};
SCK.seq=()=>SCK.tok().seq.slice();
/* 6 से ज़्यादा हिस्से → पहले 5 + "अन्य" (कभी नया रंग नहीं बनता) */
SCK.top=function(L,n,val,nm){n=n||6;val=val||(x=>+x.v||0);nm=nm||"अन्य";if(!Array.isArray(L)||L.length<=n)return (L||[]).slice();
  const a=L.slice(0,n-1),rest=L.slice(n-1),s=rest.reduce((x,y)=>x+val(y),0);return a.concat([{nm,name:nm,v:s,value:s,other:1,n:rest.length}])};
SCK.mean=function(t){return t?`<p class="sck-m"><b>💡 इसका मतलब:</b> ${t}</p>`:""};
SCK.table=function(cols,rows,o){o=o||{};if(!rows||!rows.length)return "";
  return `<details class="sck-tb"><summary>📋 ${E(o.title||"आँकड़े तालिका में")}</summary><div class="sck-tw"><table><thead><tr>${cols.map(c=>`<th${c.n?' class="n"':""}>${E(c.l)}</th>`).join("")}</tr></thead>
    <tbody>${rows.map(r=>`<tr>${cols.map(c=>{const v=typeof c.f==="function"?c.f(r):r[c.k];return `<td${c.n?' class="n"':""}>${E(v==null?"—":v)}</td>`}).join("")}</tr>`).join("")}</tbody></table></div></details>`};
SCK.box=function(id,h,label){return `<div class="sck-ch" data-sck="${E(id)}" style="height:${+h||220}px" role="img" aria-label="${E(label||"चार्ट")}"></div>`};
const k1=v=>{v=+v||0;const a=Math.abs(v);return a>=1e5?(v/1e5).toFixed(1).replace(/\.0$/,"")+"L":a>=1000?(v/1000).toFixed(1).replace(/\.0$/,"")+"k":String(Math.round(v))};
SCK.k=k1;
/* ---------- एक जैसी परत ---------- */
const arr=v=>v==null?[]:Array.isArray(v)?v:[v];
const mapCol=(c,t)=>{if(typeof c!=="string")return c;const m=SCK.LEG[c.toLowerCase()];if(!m)return c;return m==="app"?t.app:m==="money"?t.money:t[m]};
const fixAxis=(a,t)=>{if(!a)return;a.axisLine={show:a.type!=="value",...(a.axisLine||{}),lineStyle:{...((a.axisLine||{}).lineStyle||{}),color:t.axis}};
  a.axisTick={show:false,...(a.axisTick||{})};const L=a.axisLabel||{};a.axisLabel={hideOverlap:true,...L,color:t.muted,fontSize:Math.max(12,+L.fontSize||13),fontFamily:SCK.FONT};
  a.nameTextStyle={...(a.nameTextStyle||{}),color:t.muted,fontSize:12};
  const sl=a.splitLine||{};if(sl.show!==false)a.splitLine={...sl,lineStyle:{...(sl.lineStyle||{}),color:t.grid,type:"solid",width:1}}};
SCK.base=function(o,x){x=x||{};const t=SCK.tok();o=o||{};
  o.backgroundColor="transparent";o.color=t.s.concat([t.other]);o.animationDuration=o.animationDuration||350;
  o.textStyle={...(o.textStyle||{}),fontFamily:SCK.FONT,fontSize:13,color:t.ink};
  if(o.grid&&!Array.isArray(o.grid)&&o.grid.containLabel==null){/* बाएँ जगह अपने-आप — 13px के अंक कटें नहीं */}
  arr(o.tooltip).forEach(tp=>{tp.confine=true;tp.backgroundColor=t.surface;tp.borderColor=t.axis;tp.borderWidth=1;tp.padding=[8,10];
    tp.textStyle={...(tp.textStyle||{}),color:t.ink,fontSize:13,fontFamily:SCK.FONT};tp.extraCssText="border-radius:10px;box-shadow:0 6px 18px rgba(0,0,0,.18);max-width:78vw;white-space:normal"});
  arr(o.legend).forEach(lg=>{lg.textStyle={...(lg.textStyle||{}),color:t.muted,fontSize:13,fontFamily:SCK.FONT};lg.itemWidth=lg.itemWidth||12;lg.itemHeight=lg.itemHeight||10;lg.icon=lg.icon||"roundRect";lg.inactiveColor=t.axis});
  arr(o.xAxis).forEach(a=>fixAxis(a,t));arr(o.yAxis).forEach(a=>fixAxis(a,t));
  arr(o.visualMap).forEach(v=>{v.textStyle={...(v.textStyle||{}),color:t.muted,fontSize:12};if(x.seq!==false&&v.inRange&&!v.keepColor)v.inRange={...v.inRange,color:SCK.seq()}});
  arr(o.dataZoom).forEach(z=>{if(z.type==="slider"){z.borderColor=t.axis;z.fillerColor="rgba(128,128,160,.16)";z.textStyle={color:t.muted}}});
  arr(o.series).forEach(s=>{if(!s)return;const ent=s.name!=null&&Object.prototype.hasOwnProperty.call(SCK.ENT,s.name)&&!s.keepColor?SCK.c(s.name):null;
    const is=s.itemStyle=s.itemStyle||{};if(ent)is.color=ent;else if(is.color)is.color=mapCol(is.color,t);
    if(s.type==="line"){const ls=s.lineStyle=s.lineStyle||{};ls.width=s.thick?3:2;ls.color=ent||mapCol(ls.color,t)||is.color;if(s.areaStyle&&typeof s.areaStyle.color==="string"&&!/^rgba/.test(s.areaStyle.color))s.areaStyle.color=mapCol(s.areaStyle.color,t)}
    if(s.type==="bar"){if(is.borderRadius==null)is.borderRadius=s.stack?0:[4,4,0,0];if(s.barMaxWidth==null)s.barMaxWidth=28;if(s.stack){is.borderColor=t.surface;is.borderWidth=1}}
    if(s.type==="pie"){is.borderColor=t.surface;is.borderWidth=2;s.label={...(s.label||{}),color:t.ink,fontSize:13}}
    if(s.type==="scatter"&&is.borderColor&&/^#fff/i.test(is.borderColor))is.borderColor=t.surface;
    if(s.label&&s.label.show&&!s.label.color&&s.type!=="pie")s.label.color=t.ink;if(s.label&&s.label.fontSize&&s.label.fontSize<12)s.label.fontSize=12;
    if(s.markLine){const ml=s.markLine;ml.lineStyle={...(ml.lineStyle||{}),color:mapCol((ml.lineStyle||{}).color,t)||t.muted};ml.label={...(ml.label||{}),color:t.muted,fontSize:12};
      (ml.data||[]).forEach(d=>{if(d&&d.lineStyle&&d.lineStyle.color)d.lineStyle.color=mapCol(d.lineStyle.color,t);if(d&&d.label&&d.label.color)d.label.color=mapCol(d.label.color,t)})}
    if(Array.isArray(s.data))s.data.forEach(d=>{if(d&&typeof d==="object"&&!Array.isArray(d)&&d.itemStyle){if(d.itemStyle.color)d.itemStyle.color=mapCol(d.itemStyle.color,t);if(d.itemStyle.borderColor&&/^#fff/i.test(d.itemStyle.borderColor))d.itemStyle.borderColor=t.surface}})});
  return o};
/* ---------- बनाना / साफ़ करना ---------- */
const LIVE=new Set();let RO=null;
SCK.ec=function(){if(window.echarts)return Promise.resolve(window.echarts);if(window.GTK&&GTK.ec)return GTK.ec();return Promise.reject(new Error("echarts"))};
SCK.sweep=function(){LIVE.forEach(el=>{if(!el.isConnected){try{const i=window.echarts&&echarts.getInstanceByDom(el);i&&i.dispose()}catch(e){}try{RO&&RO.unobserve(el)}catch(e){}LIVE.delete(el)}})};
SCK.live=()=>LIVE.size;
/* fn = (tok)=>ECharts सेटिंग; el का पुराना चार्ट रहे तो उसी पर नई सेटिंग */
SCK.draw=async function(el,fn,o){o=o||{};if(!el)return null;SCK.sweep();
  try{await SCK.ec()}catch(e){el.innerHTML='<p class="note" style="margin:6px">चार्ट लोड नहीं हुआ — ऐप अपडेट करें (ऊपर का हिसाब सही है)</p>';return null}
  if(!el.isConnected)return null;
  try{const ec=window.echarts;let c=ec.getInstanceByDom(el);if(!c){c=ec.init(el,null,{renderer:"canvas"});
      try{if(!RO&&window.ResizeObserver)RO=new ResizeObserver(es=>es.forEach(z=>{try{const i=window.echarts.getInstanceByDom(z.target);i&&i.resize()}catch(_){}}));RO&&RO.observe(el)}catch(_){}}
    const opt=SCK.base(typeof fn==="function"?fn(SCK.tok()):fn,o);el._sck=fn;LIVE.add(el);c.setOption(opt,true);try{c.resize()}catch(_){}
    if(o.click&&c.on){try{c.off&&c.off("click")}catch(_){}c.on("click",p=>{try{o.click(p)}catch(_){}})}return c}
  catch(err){console.warn("sck",err);el.innerHTML='<p class="note" style="margin:6px">चार्ट नहीं बना — ऊपर का हिसाब सही है</p>';return null}};
/* [data-sck] वाले खाने — SCK.put(id, fn) से रजिस्टर, SCK.mount(root) से एक साथ बनें */
SCK.REG={};SCK.put=(id,fn,o)=>{SCK.REG[id]={fn,o:o||{}};return id};
SCK.mount=async function(root){root=root||document;const L=[...root.querySelectorAll("[data-sck]")].filter(el=>SCK.REG[el.dataset.sck]&&!el.closest("details:not([open])"));
  for(const el of L){const r=SCK.REG[el.dataset.sck];await SCK.draw(el,r.fn,r.o)}return L.length};
/* थीम बदली (उजली ↔ अँधेरी) → खुले चार्ट नए रंग में */
SCK.repaint=function(){SCK.sweep();LIVE.forEach(el=>{if(el._sck)SCK.draw(el,el._sck)})};
try{new MutationObserver(()=>SCK.repaint()).observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]})}catch(e){}
try{const mq=matchMedia("(prefers-color-scheme: dark)");(mq.addEventListener?mq.addEventListener.bind(mq,"change"):mq.addListener.bind(mq))(()=>SCK.repaint())}catch(e){}
document.addEventListener("toggle",ev=>{const d=ev.target;if(d&&d.open&&d.querySelector&&d.querySelector("[data-sck]"))SCK.mount(d)},true);
/* ---------- CSS चर: SVG/CSS वाले छोटे चार्ट भी यही रंग लें (var(--ck-1) …) ---------- */
const vars=P=>P.s.map((c,i)=>`--ck-${i+1}:${c}`).concat([`--ck-app:${P.s[0]}`,`--ck-money:${P.s[1]}`,`--ck-other:${P.other}`,`--ck-good:${P.good}`,`--ck-warn:${P.warn}`,`--ck-bad:${P.bad}`,
  `--ck-info:${P.info}`,`--ck-grid:${P.grid}`,`--ck-axis:${P.axis}`,`--ck-ink:${P.ink}`,`--ck-muted:${P.muted}`]).join(";");
const css=document.createElement("style");css.id="sckCss";css.textContent=`
:root{${vars(SCK.PAL.light)}}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){${vars(SCK.PAL.dark)}}}
:root[data-theme="dark"]{${vars(SCK.PAL.dark)}}
.sck-m{margin:2px 0 6px;font-size:14px;line-height:1.45;color:var(--ink)}.sck-m b{color:var(--ck-app);font-weight:800}
.sck-ch{width:100%;min-width:0;margin:4px 0 6px}
.sck-tb{margin:2px 0 8px;font-size:13px}.sck-tb summary{cursor:pointer;min-height:38px;display:flex;align-items:center;font-weight:700;color:var(--muted)}
.sck-tw{overflow-x:auto}.sck-tb table{width:100%;border-collapse:collapse}.sck-tb th,.sck-tb td{padding:6px 5px;border-bottom:1px solid var(--line);text-align:left;color:var(--ink);white-space:nowrap}
.sck-tb .n{text-align:right;font-variant-numeric:tabular-nums}.sck-tb thead th{color:var(--muted);font-size:12px}
.sck-lg{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:13px;color:var(--muted);margin:2px 0 4px}.sck-lg i{display:inline-block;width:11px;height:11px;border-radius:3px;margin-right:4px;vertical-align:-1px}`;
document.head.appendChild(css);
})();

/* 📊 SCH — चार्ट-घर (06-12-2026, विक्रम जी: "पूरे ऐप को छान मारो, जहाँ चार्ट/ग्राफ़िक्स चाहिए वहाँ डालो, मालिक को पता चले")
   रिपोर्ट → 🗓️ लंबा हिसाब → "📊 चार्ट-घर"। सिर्फ़ मालिक। Apache ECharts (GTK.ec — ज़रूरत पर लोड), रंग/बनावट ऊपर की किट SCK से।
   खाने (हर एक के ऊपर "💡 इसका मतलब" + नीचे 📋 तालिका):
     📅 बिक्री का रुझान · 💳 नकद / UPI · 🗂️ श्रेणी-वार · 🔝 टॉप सामान · 🔥 भीड़ का समय (heatmap, एक ही नील रंग)
     💰 मुनाफ़ा किससे (Pareto — 14-12 से एक ही अक्ष, 80% छायादार) · 📈 मुनाफ़ा रोज़ · 📦 स्टॉक कितने दिन · 👥 साथी-वार
     🔴 महँगा आया · 🏪 सप्लायर तुलना (ताले वाली ख़रीद-बही SPC.khAll/khLoad — सिर्फ़ मालिक, SCH.OWN)
   डेटा: days/<d>/bills (मालिक पढ़ सकता है), 7/14/30 दिन/वित्त वर्ष; पिछले दिन इसी फोन में याद (SCH._c) — हर खाना उसी याद से, नई पढ़ाई नहीं।
   ब्योरा: docs/गल्ला-लाइव-और-रैक-जाँच-v2-प्रॉम्प्ट-06-12.txt (भाग 3) · जाँच: tests/charts.py */
(function(){
"use strict";
const SCH=window.SCH={tab:"din",n:14,_c:{}};
const num=v=>{const x=+v;return isFinite(x)?x:0};
const R0=v=>Math.round(v);
const E=s=>typeof esc==="function"?esc(s):String(s==null?"":s);
const RS=v=>typeof rs==="function"?rs(v):"₹"+R0(v);
const own=()=>typeof S!=="undefined"&&!!S.isOwner;
const dAdd=(d,k)=>{const x=new Date(d+"T12:00:00");x.setDate(x.getDate()+k);return typeof today==="function"?today(x):x.toISOString().slice(0,10)};
const DN=["रवि","सोम","मंगल","बुध","गुरु","शुक्र","शनि"];
const hl=h=>(h%12||12)+(h<12?"am":"pm");
const dl=d=>+d.slice(8)+"/"+(+d.slice(5,7));
const K=v=>window.SCK?SCK.k(v):(v>=1000?Math.round(v/100)/10+"k":v);
const C=k=>window.SCK?SCK.c(k):"#4f46e5";
const MEAN=t=>window.SCK?SCK.mean(t):`<p class="sch-x">${t}</p>`;
/* 14-12 (चार्ट-किट): नए खाने — नकद/UPI · श्रेणी-वार · टॉप सामान · मुनाफ़ा रोज़ · सप्लायर तुलना। o:1 = सिर्फ़ मालिक (मुनाफ़ा/खरीद/सप्लायर) */
const TABS=[["din","📅","बिक्री का रुझान"],["pay","💳","नकद / UPI"],["cat","🗂️","श्रेणी-वार"],["top","🔝","टॉप सामान"],["heat","🔥","भीड़ का समय"],
  ["pareto","💰","मुनाफ़ा किससे",1],["pday","📈","मुनाफ़ा रोज़",1],["cover","📦","स्टॉक कितने दिन"],["staff","👥","साथी-वार"],["bhav","🔴","महँगा आया",1],["sup","🏪","सप्लायर तुलना",1]];
SCH.OWN=TABS.filter(t=>t[3]).map(t=>t[0]);
SCH.tabs=()=>TABS.filter(t=>!t[3]||own());

/* ---------- डेटा ---------- */
/* ⚠ पढ़ाई: चार्ट-घर खुलते ही "बिक्री का रुझान" n दिन के बिल एक बार पढ़ता है (पुराने दिन SCH._c याद में) — बाकी सब खाने उसी याद से, नई पढ़ाई नहीं */
SCH.load=async function(n){const end=typeof today==="function"?today():new Date().toISOString().slice(0,10),out=[];
  for(let k=0;k<n;k++){const d=dAdd(end,-k);let L=d===S.billsDate?S.dayBills:SCH._c[d];
    if(!L){try{L=S.demo||!S.db?[]:(await S.db.collection("days/"+d+"/bills").get()).docs.map(x=>x.data())}catch(e){L=[]}if(d!==end)SCH._c[d]=L}
    out.push(...(L||[]).filter(b=>b&&!b.cancelled&&b.mode!=="inst").map(b=>({...b,_d:d})))}
  return out};
const days=(n,end)=>{end=end||(typeof today==="function"?today():new Date().toISOString().slice(0,10));const L=[];for(let k=n-1;k>=0;k--)L.push(dAdd(end,-k));return L};
/* हर चार्ट का हिसाब — शुद्ध फ़ंक्शन (टेस्ट इन्हीं को जाँचता है) */
/* 📅 14-12 (डेटा ही ताक़त है, भाग 6): रोज़ की बिक्री — हिसाब-रिपो के reports/dashboard.md जैसा, ऐप में */
SCH.daily=function(bills,n,end){const M={};
  bills.forEach(b=>{const d=b._d||"";if(d)M[d]=(M[d]||0)+num(b.total)});const ds=days(n,end);
  const tot=ds.map(d=>R0(M[d]||0)),on=tot.filter(v=>v>0),avg=on.length?R0(on.reduce((a,v)=>a+v,0)/on.length):0;let bi=-1;tot.forEach((v,i)=>{if(bi<0||v>tot[bi])bi=i});
  return {days:ds,tot,avg,sum:tot.reduce((a,v)=>a+v,0),best:bi>=0&&tot[bi]>0?{d:ds[bi],v:tot[bi]}:null,nd:on.length}};
/* 💳 नकद बनाम UPI (+ उधार) रोज़-वार */
SCH.pay=function(bills,n,end){const ds=days(n,end),M={};ds.forEach(d=>M[d]={cash:0,upi:0,ud:0});
  bills.forEach(b=>{const m=M[b._d];if(!m)return;const p=b.pay||{};m.cash+=num(p.cash);m.upi+=num(p.upi);m.ud+=num(p.udhar)});
  const tot={cash:0,upi:0,ud:0};ds.forEach(d=>{["cash","upi","ud"].forEach(k=>{M[d][k]=R0(M[d][k]);tot[k]+=M[d][k]})});const all=tot.cash+tot.upi+tot.ud;
  return {days:ds,cash:ds.map(d=>M[d].cash),upi:ds.map(d=>M[d].upi),ud:ds.map(d=>M[d].ud),tot,all,pc:{cash:all?R0(tot.cash/all*100):0,upi:all?R0(tot.upi/all*100):0,ud:all?R0(tot.ud/all*100):0}}};
/* 🗂️ श्रेणी-वार — SAJ.cat (आज की रिपोर्ट वाली श्रेणियाँ), न हो तो बिल-हिस्से */
SCH.cat=function(bills){const M={};const CATS=window.SAJ&&SAJ.CATS?SAJ.CATS.map(c=>[c[0],c[1]+" "+c[2]]):[["kirana","🛒 किराना"]];
  const nm=Object.fromEntries(CATS);
  bills.forEach(b=>(b.lines||[]).forEach(l=>{if(l.free)return;let k="kirana";try{k=window.SAJ&&SAJ.cat?SAJ.cat(l):(typeof billSeg==="function"?billSeg(l):"kirana")}catch(e){}M[k]=(M[k]||0)+num(l.amt)}));
  const L=Object.entries(M).map(([k,v])=>({k,nm:nm[k]||k,v:R0(v)})).filter(x=>x.v>0).sort((a,b)=>b.v-a.v),tot=L.reduce((a,x)=>a+x.v,0);
  L.forEach(x=>x.pc=tot?R0(x.v/tot*100):0);return {L,tot}};
/* 🔝 सबसे ज़्यादा बिके (₹ से) */
SCH.top=function(bills,n){const M={};bills.forEach(b=>(b.lines||[]).forEach(l=>{if(l.free||l.id==="xyz")return;const id=l.id||("n:"+l.name),o=M[id]||(M[id]={id,nm:l.realName||l.name||id,v:0,q:0,u:l.unit||""});o.v+=num(l.amt);o.q+=num(l.qty)}));
  const all=Object.values(M).sort((a,b)=>b.v-a.v),tot=all.reduce((a,x)=>a+x.v,0),L=all.slice(0,n||10).map(x=>({...x,v:R0(x.v),q:Math.round(x.q*100)/100}));
  const share=tot?R0(L.reduce((a,x)=>a+x.v,0)/tot*100):0;return {L,n:all.length,tot:R0(tot),share}};
/* 📈 मुनाफ़ा रोज़ — SF.billProfit (खरीद भाव न हो तो वह बिक्री मुनाफ़े में नहीं) */
SCH.pday=function(bills,n,end){const ds=days(n,end),P={},MS={},SA={};
  bills.forEach(b=>{const d=b._d;if(!d)return;let x=null;try{x=window.SF&&SF.billProfit?SF.billProfit(b):null}catch(e){}
    if(!x){x={p:0,missAmt:0};(b.lines||[]).forEach(l=>{if(num(l.cost)>0)x.p+=(num(l.rate)-num(l.cost))*num(l.qty);else x.missAmt+=num(l.amt)})}
    P[d]=(P[d]||0)+num(x.p);MS[d]=(MS[d]||0)+num(x.missAmt);SA[d]=(SA[d]||0)+num(b.total)});
  const p=ds.map(d=>R0(P[d]||0)),s=ds.map(d=>R0(SA[d]||0)),sum=p.reduce((a,v)=>a+v,0),sale=s.reduce((a,v)=>a+v,0);
  return {days:ds,p,sale:s,sum,pct:sale?R0(sum/sale*100):0,miss:R0(ds.reduce((a,d)=>a+(MS[d]||0),0)),loss:p.filter(v=>v<0).length}};
/* 🔴 महँगा आया — ताले वाली ख़रीद-बही (SPC.khAll → bhav.items {iid:{c,p,s,d}}) से: पिछली ख़रीद से 3%+ महँगा। सिर्फ़ मालिक। */
SCH.rise=function(items){const L=[];let down=0;Object.entries(items||{}).forEach(([id,o])=>{if(!o||!(num(o.p)>0)||!(num(o.c)>0))return;const ch=Math.round((num(o.c)-num(o.p))/num(o.p)*1000)/10;
    if(ch>3){const it=typeof item==="function"?item(id):null;L.push({id,nm:it?(it.short||it.name):id,c:num(o.c),p:num(o.p),ch,s:o.s||"",d:o.d||""})}else if(ch<-3)down++});
  return {L:L.sort((a,b)=>b.ch-a.ch),down}};
/* 🏪 सप्लायर तुलना — बही का इतिहास bhav.h[iid]=[[तारीख़,1 पीस ₹,दुकान,…]]: जो सामान 2+ दुकानों से आया, उस पर हर दुकान का आख़िरी भाव
   सबसे सस्ते से कितना % ऊपर → दुकान-वार औसत। सिर्फ़ मालिक (SPC.khLoad, साथी के फ़ोन पर बही खुलती ही नहीं)। */
SCH.sup=function(kh){const H=(kh&&kh.h)||{},S={};let items=0;
  Object.entries(H).forEach(([id,rows])=>{const last={};(rows||[]).forEach(r=>{const d=String(r&&r[0]||""),c=num(r&&r[1]),s=String(r&&r[2]||"").trim();if(!s||!(c>0)||!d)return;if(!last[s]||d>=last[s].d)last[s]={d,c}});
    const sh=Object.keys(last);if(sh.length<2)return;items++;const lo=Math.min(...sh.map(s=>last[s].c));
    sh.forEach(s=>{const o=S[s]||(S[s]={s,n:0,cheap:0,over:0});o.n++;const pct=(last[s].c-lo)/lo*100;o.over+=pct;if(pct<0.5)o.cheap++})});
  const L=Object.values(S).map(o=>({s:o.s,n:o.n,cheap:o.cheap,avg:Math.round(o.over/o.n*10)/10})).sort((a,b)=>a.avg-b.avg||b.n-a.n);
  return {L,items}};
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
    const perDay=sold/n,dd=perDay>0?Math.max(0,st)/perDay:null;if(dd==null)return;
    L.push({id:it.id,name:it.short||it.name,st:Math.round(st*100)/100,perDay:Math.round(perDay*100)/100,days:Math.round(dd*10)/10,need:Math.max(0,Math.ceil(perDay*7-Math.max(0,st)))})});
  L.sort((a,b)=>a.days-b.days);return {L,red:L.filter(x=>x.days<3).length,amber:L.filter(x=>x.days>=3&&x.days<7).length}};
SCH.staff=function(bills){const M={};bills.forEach(b=>{const k=b.byName||"—",o=M[k]||(M[k]={name:k,n:0,cash:0,upi:0,ud:0,tot:0,rc:0});o.n++;
    o.cash+=num(b.pay&&b.pay.cash);o.upi+=num(b.pay&&b.pay.upi);o.ud+=num(b.pay&&b.pay.udhar);o.tot+=num(b.total);if(b.rateChanged||b.disc)o.rc++});
  return Object.values(M).map(o=>({...o,cash:R0(o.cash),upi:R0(o.upi),ud:R0(o.ud),tot:R0(o.tot),avg:o.n?R0(o.tot/o.n):0})).sort((a,b)=>b.tot-a.tot)};

/* ---------- रिपोर्ट का हिस्सा ---------- */
SCH.html=function(){if(!own()&&!(typeof S!=="undefined"&&S.demo))return `<p class="note">🔒 चार्ट-घर सिर्फ़ मालिक के फ़ोन पर</p>`;
  if(!SCH.tabs().some(t=>t[0]===SCH.tab))SCH.tab="din";setTimeout(SCH.draw,30);
  return `<div class="sch"><div class="sch-t" role="tablist">${SCH.tabs().map(([k,e,t])=>`<button type="button" role="tab" class="chip" data-scht="${k}" aria-pressed="${SCH.tab===k}">${e} ${t}</button>`).join("")}</div>
    <div class="sch-n">${[7,14,30,"fy"].map(n=>`<button type="button" class="chip" data-schn="${n}" aria-pressed="${SCH.n===n||(n==="fy"&&SCH.fy)}">${n==="fy"?"📅 वित्त वर्ष":n+" दिन"}</button>`).join("")}</div>
    <div class="sch-i" id="schInfo"><p class="note">लोड हो रहा है…</p></div><div class="sch-c" id="schCh" role="img" aria-label="चार्ट"></div><div id="schList"></div></div>`};
const ax=(o)=>({type:"value",axisLabel:{formatter:v=>K(v),...(o||{})}});
const tipAx=f=>({trigger:"axis",axisPointer:{type:"shadow"},formatter:f});
const TB=(cols,rows,t)=>window.SCK?SCK.table(cols,rows,{title:t}):"";
SCH.draw=async function(){const box=document.getElementById("schCh");if(!box)return;const info=document.getElementById("schInfo"),list=document.getElementById("schList");
  const tab=SCH.tab,n=SCH.n;let bills=[];
  if(SCH.OWN.includes(tab)&&!own()){info.innerHTML=MEAN("🔒 यह चार्ट सिर्फ़ मालिक के फ़ोन पर");box.innerHTML="";list.innerHTML="";return}
  let opt=null;box.style.height="";
  if(tab==="bhav"||tab==="sup"){let J=null;try{J=tab==="bhav"?(window.SPC&&SPC.khAll?await SPC.khAll():null):(window.SPC&&SPC.khLoad?await SPC.khLoad():null)}catch(e){}
    if(!document.getElementById("schCh")||SCH.tab!==tab)return;list.innerHTML="";
    if(tab==="bhav"){const X=SCH.rise(J&&J.bhav&&J.bhav.items);
      if(!J){info.innerHTML='<p class="sch-x o">🔒 ख़रीद-बही नहीं खुली (सिर्फ़ मालिक के फ़ोन पर, ऐप अपडेट के बाद)</p>';box.innerHTML="";return}
      info.innerHTML=MEAN(X.L.length?`🔴 <b>${X.L.length} सामान</b> पिछली ख़रीद से 3% से ज़्यादा महँगे आए${X.down?` · ${X.down} सस्ते हुए`:""} — दुकान से बात करें या दूसरी दुकान देखें।`:`✅ जुड़े सामान में कोई महँगा नहीं आया${X.down?` · ${X.down} सस्ते हुए`:""}`);
      if(!X.L.length){box.innerHTML="";return}const L=X.L.slice(0,15);box.style.height=Math.max(200,L.length*30+40)+"px";
      opt=t=>({tooltip:tipAx(ps=>{const o=L[ps[0].dataIndex];return `<b>${E(o.nm)}</b><br>${RS(o.p)} → <b>${RS(o.c)}</b> (+${o.ch}%)<br>${E(o.s)} · ${E(o.d)}`}),
        grid:{left:8,right:52,top:8,bottom:24,containLabel:true},xAxis:{type:"value",axisLabel:{formatter:"{value}%"}},yAxis:{type:"category",inverse:true,data:L.map(o=>String(o.nm).slice(0,16))},
        series:[{type:"bar",barMaxWidth:18,itemStyle:{color:t.bad,borderRadius:[0,4,4,0]},data:L.map(o=>o.ch),label:{show:true,position:"right",formatter:p=>"+"+L[p.dataIndex].ch+"%"}}]});
      list.innerHTML=TB([{l:"सामान",k:"nm"},{l:"पहले",f:r=>RS(r.p),n:1},{l:"अब",f:r=>RS(r.c),n:1},{l:"%",f:r=>"+"+r.ch,n:1},{l:"दुकान",k:"s"}],X.L,"सब महँगे सामान तालिका में")}
    else{const X=SCH.sup(J);
      if(!X.L.length){info.innerHTML=MEAN(J&&J.items?"अभी कोई सामान 2+ दुकानों से नहीं आया — तुलना तब बनेगी जब एक ही सामान दो दुकानों के बिल में हो।":"🔒 ख़रीद-बही नहीं खुली (सिर्फ़ मालिक के फ़ोन पर)");box.innerHTML="";return}
      const best=X.L[0],worst=X.L[X.L.length-1];
      info.innerHTML=MEAN(`${X.items} सामान 2+ दुकानों से आए। सबसे सस्ता अक्सर <b>${E(best.s)}</b> (औसत ${best.avg}% ऊपर)${X.L.length>1&&worst.avg>2?` · सबसे महँगा <b>${E(worst.s)}</b> — सबसे सस्ते से औसत <b>${worst.avg}%</b> ज़्यादा`:""}। बड़ा माल पहले सस्ती दुकान से पूछें।`);
      const L=X.L.slice(0,12);box.style.height=Math.max(180,L.length*34+40)+"px";
      opt=t=>({tooltip:tipAx(ps=>{const o=L[ps[0].dataIndex];return `<b>${E(o.s)}</b><br>${o.n} साझा सामान · ${o.cheap} में सबसे सस्ता<br>सबसे सस्ते से औसत ${o.avg}% ऊपर`}),
        grid:{left:8,right:52,top:8,bottom:24,containLabel:true},xAxis:{type:"value",axisLabel:{formatter:"{value}%"}},yAxis:{type:"category",inverse:true,data:L.map(o=>String(o.s).slice(0,16))},
        series:[{type:"bar",barMaxWidth:18,itemStyle:{color:t.money,borderRadius:[0,4,4,0]},data:L.map(o=>o.avg),label:{show:true,position:"right",formatter:p=>{const o=L[p.dataIndex];return o.avg<0.5?"✓ सस्ता":"+"+o.avg+"%"}}}]});
      list.innerHTML=TB([{l:"दुकान",k:"s"},{l:"साझा सामान",k:"n",n:1},{l:"सबसे सस्ता",k:"cheap",n:1},{l:"औसत % ऊपर",k:"avg",n:1}],X.L,"दुकान-वार तालिका")}}
  else{try{bills=await SCH.load(n)}catch(e){}
    if(!document.getElementById("schCh")||SCH.tab!==tab||SCH.n!==n)return;/* बीच में टैब बदल गया */
    if(!bills.length){info.innerHTML='<p class="note">इन दिनों का कोई बिल नहीं मिला</p>';box.innerHTML="";list.innerHTML="";return}}
  if(tab==="din"){const Dy=SCH.daily(bills,n);
    info.innerHTML=MEAN(`${n} दिन की बिक्री <b>${RS(Dy.sum)}</b> · बिक्री वाले ${Dy.nd} दिन का औसत <b>${RS(Dy.avg)}</b>${Dy.best?` · सबसे ज़्यादा <b>${dl(Dy.best.d)}</b> को ${RS(Dy.best.v)}`:""}। डैश-लकीर से नीचे वाले दिन कम बिके।`);
    opt=t=>({tooltip:tipAx(ps=>`<b>${Dy.days[ps[0].dataIndex]}</b><br>बिक्री ${RS(Dy.tot[ps[0].dataIndex])}`),grid:{left:8,right:12,top:18,bottom:8,containLabel:true},
      xAxis:{type:"category",data:Dy.days.map(dl)},yAxis:ax(),
      series:[{name:"बिक्री",type:"bar",data:Dy.tot,markLine:Dy.avg?{silent:true,symbol:"none",lineStyle:{type:"dashed",color:t.muted},label:{formatter:"औसत",position:"insideEndTop"},data:[{yAxis:Dy.avg}]}:undefined}]});
    list.innerHTML=TB([{l:"तारीख़",f:r=>r.d},{l:"बिक्री",f:r=>RS(r.v),n:1}],Dy.days.map((d,i)=>({d,v:Dy.tot[i]})).reverse(),"दिन-वार तालिका")}
  else if(tab==="pay"){const P=SCH.pay(bills,n);
    info.innerHTML=MEAN(P.all?`${n} दिन में <b>${P.pc.cash}% नकद</b>, <b>${P.pc.upi}% UPI</b>${P.tot.ud?`, ${P.pc.ud}% उधार`:""} — ${P.tot.upi>P.tot.cash?"UPI ज़्यादा: गल्ले में नकद कम आएगा, बैंक में मिलान करें":"नकद ज़्यादा: गल्ला-गिनती समय पर कराएँ"}।`:"इन दिनों में कोई भुगतान नहीं");
    opt=t=>({tooltip:tipAx(ps=>{const i=ps[0].dataIndex;return `<b>${P.days[i]}</b><br>${ps.map(p=>`${p.marker}${p.seriesName} ${RS(p.value)}`).join("<br>")}`}),legend:{top:0},grid:{left:8,right:12,top:30,bottom:8,containLabel:true},
      xAxis:{type:"category",data:P.days.map(dl)},yAxis:ax(),
      series:[["UPI","upi"],["नकद","cash"],["उधार","ud"]].filter(([,k])=>P.tot[k]>0).map(([nm,k])=>({name:nm,type:"bar",stack:"p",barMaxWidth:28,data:P[k]}))});
    list.innerHTML=TB([{l:"तारीख़",k:"d"},{l:"नकद",f:r=>RS(r.c),n:1},{l:"UPI",f:r=>RS(r.u),n:1},{l:"उधार",f:r=>RS(r.ud),n:1}],P.days.map((d,i)=>({d,c:P.cash[i],u:P.upi[i],ud:P.ud[i]})).reverse(),"दिन-वार नकद / UPI")}
  else if(tab==="cat"){const X=SCH.cat(bills),L=X.L;
    info.innerHTML=MEAN(L.length?`सबसे ज़्यादा पैसा <b>${E(L[0].nm)}</b> से (${L[0].pc}%)${L[1]?`, फिर ${E(L[1].nm)} (${L[1].pc}%)`:""} — इन्हीं का माल कभी खत्म न हो।`:"कोई बिक्री नहीं");
    box.style.height=Math.max(180,L.length*36+40)+"px";
    opt=t=>({tooltip:tipAx(ps=>{const o=L[ps[0].dataIndex];return `<b>${E(o.nm)}</b><br>${RS(o.v)} · ${o.pc}%`}),grid:{left:8,right:64,top:8,bottom:8,containLabel:true},
      xAxis:ax(),yAxis:{type:"category",inverse:true,data:L.map(o=>o.nm)},
      series:[{name:"बिक्री",type:"bar",barMaxWidth:20,itemStyle:{borderRadius:[0,4,4,0]},data:L.map(o=>o.v),label:{show:true,position:"right",formatter:p=>L[p.dataIndex].pc+"%"}}]});
    list.innerHTML=TB([{l:"श्रेणी",k:"nm"},{l:"बिक्री",f:r=>RS(r.v),n:1},{l:"%",k:"pc",n:1}],L,"श्रेणी-वार तालिका")}
  else if(tab==="top"){const X=SCH.top(bills,10),L=X.L;
    info.innerHTML=MEAN(L.length?`सबसे ज़्यादा बिका <b>${E(L[0].nm)}</b> (${RS(L[0].v)}) — ये ${L.length} सामान कुल बिक्री का <b>${X.share}%</b> हैं (कुल ${X.n} बिके)। इन्हें आगे-सामने और भरा रखें।`:"कोई बिक्री नहीं");
    box.style.height=Math.max(200,L.length*32+40)+"px";
    opt=t=>({tooltip:tipAx(ps=>{const o=L[ps[0].dataIndex];return `<b>${E(o.nm)}</b><br>${RS(o.v)} · ${o.q} ${E(o.u||"")}`}),grid:{left:8,right:60,top:8,bottom:8,containLabel:true},
      xAxis:ax(),yAxis:{type:"category",inverse:true,data:L.map(o=>String(o.nm).slice(0,16))},
      series:[{name:"बिक्री",type:"bar",barMaxWidth:18,itemStyle:{borderRadius:[0,4,4,0]},data:L.map(o=>o.v),label:{show:true,position:"right",formatter:p=>K(L[p.dataIndex].v)}}]});
    list.innerHTML=TB([{l:"सामान",k:"nm"},{l:"गिनती",k:"q",n:1},{l:"बिक्री",f:r=>RS(r.v),n:1}],L,"टॉप सामान तालिका")}
  else if(tab==="heat"){const H=SCH.heat(bills);
    info.innerHTML=MEAN(`सबसे ज़्यादा बिक्री <b>${H.topH.map(hl).join(" और ")}</b> के घंटे में${H.topD!=null?`, और <b>${DN[H.topD]}वार</b> को`:""} — उस समय काउंटर पर पूरा साथी और भरा रैक रखें।${bills.length<15?` <small class="note">(अभी सिर्फ़ ${bills.length} बिल — 2-3 दिन बाद तस्वीर साफ़ बनेगी)</small>`:""}${H.lowH!=null?` सबसे सुस्त: ${hl(H.lowH)}.`:""}`);
    const X=[];for(let h=H.h0;h<=H.h1;h++)X.push(hl(h));
    opt=t=>({tooltip:{position:"top",formatter:p=>`<b>${DN[p.value[1]]} · ${X[p.value[0]]}</b><br>${RS(p.value[2])} · ${p.value[3]} बिल`},grid:{left:8,right:8,top:8,bottom:60,containLabel:true},
      xAxis:{type:"category",data:X,splitArea:{show:false},splitLine:{show:false},axisLabel:{interval:0,rotate:45}},yAxis:{type:"category",data:DN,splitArea:{show:false},splitLine:{show:false}},
      visualMap:{min:0,max:Math.max(1,H.mx),calculable:false,orient:"horizontal",left:"center",bottom:0,itemHeight:120,itemWidth:10,text:["ज़्यादा","कम"],inRange:{color:t.seq}},
      series:[{type:"heatmap",data:H.data,label:{show:false},itemStyle:{borderColor:t.surface,borderWidth:2},emphasis:{itemStyle:{borderColor:t.ink,borderWidth:1}}}]});list.innerHTML=""}
  else if(tab==="pareto"){const P=SCH.pareto(bills),L=P.L.slice(0,20);
    info.innerHTML=P.L.length?MEAN(`${n} दिन का मुनाफ़ा <b>${RS(P.tot)}</b> — इसका 80% सिर्फ़ <b>${P.k80} सामान</b> से (छायादार हिस्सा; कुल ${P.n} बिके)। इन्हें कभी खत्म न होने दें, आगे-सामने रखें।`)+(P.noCost?`<p class="sch-x o">⚠ ${RS(P.noCost)} की बिक्री का खरीद भाव ऐप में नहीं — उनका मुनाफ़ा नहीं गिना (🛠️ सुधार से भरें)</p>`:"")
      :`<p class="sch-x o">⚠ किसी बिके सामान का खरीद भाव नहीं — मुनाफ़ा नहीं बन सकता</p>`;
    /* 14-12: दो y-अक्ष हटाए (एक चार्ट = एक पैमाना) — "जोड़ %" अब tooltip में, 80% वाले सामान छायादार पट्टी में */
    opt=L.length?t=>({tooltip:tipAx(ps=>{const o=L[ps[0].dataIndex];return `<b>${E(o.name)}</b><br>मुनाफ़ा ${RS(o.p)} · बिक्री ${RS(o.amt)}<br>यहाँ तक कुल मुनाफ़े का ${o.cum}%`}),
      grid:{left:8,right:12,top:24,bottom:8,containLabel:true},xAxis:{type:"category",data:L.map(o=>String(o.name).slice(0,12)),axisLabel:{interval:0,rotate:55}},yAxis:ax(),
      series:[{name:"मुनाफ़ा ₹",type:"bar",data:L.map(o=>R0(o.p)),/* रंग नाम से (SCK.ENT: मुनाफ़ा = हरा-नीला खाना 3, हर चार्ट में वही) */
        markArea:P.k80?{silent:true,itemStyle:{color:t.dark?"rgba(160,160,190,.12)":"rgba(90,90,130,.07)"},label:{show:true,position:"insideTop",color:t.muted,fontSize:12,formatter:"80% मुनाफ़ा"},data:[[{xAxis:0},{xAxis:Math.min(P.k80,L.length)-1}]]}:undefined}]}):null;
    list.innerHTML=(P.loss.length?`<h4 class="sch-h">📉 घाटे में बिके (बिक्री भाव < खरीद भाव)</h4><div class="list">${P.loss.map(o=>`<div class="li"><div class="mid"><b>${E(o.name)}</b><span>बिक्री ${RS(o.amt)}</span></div><div class="rt" style="color:var(--ck-bad)">${RS(o.p)}</div></div>`).join("")}</div>`:"")
      +TB([{l:"सामान",k:"name"},{l:"मुनाफ़ा",f:r=>RS(R0(r.p)),n:1},{l:"जोड़ %",k:"cum",n:1}],L,"मुनाफ़ा तालिका")}
  else if(tab==="pday"){const X=SCH.pday(bills,n);
    info.innerHTML=MEAN(`${n} दिन में मुनाफ़ा <b>${RS(X.sum)}</b> (बिक्री का ${X.pct}%)${X.loss?` · <b>${X.loss} दिन घाटा</b> — उस दिन के बिल देखें`:""}।`)+(X.miss?`<p class="sch-x o">⚠ ${RS(X.miss)} की बिक्री का खरीद भाव नहीं — मुनाफ़े में नहीं गिना</p>`:"");
    opt=t=>({tooltip:tipAx(ps=>{const i=ps[0].dataIndex;return `<b>${X.days[i]}</b><br>मुनाफ़ा ${RS(X.p[i])}<br>बिक्री ${RS(X.sale[i])}`}),grid:{left:8,right:12,top:18,bottom:8,containLabel:true},
      xAxis:{type:"category",data:X.days.map(dl)},yAxis:ax(),
      series:[{name:"मुनाफ़ा ₹",type:"bar",data:X.p.map(v=>v<0?{value:v,itemStyle:{color:t.bad,borderRadius:[0,0,4,4]}}:v)}]});
    list.innerHTML=TB([{l:"तारीख़",k:"d"},{l:"मुनाफ़ा",f:r=>RS(r.p),n:1},{l:"बिक्री",f:r=>RS(r.s),n:1}],X.days.map((d,i)=>({d,p:X.p[i],s:X.sale[i]})).reverse(),"दिन-वार मुनाफ़ा")}
  else if(tab==="cover"){const Cv=SCH.cover(bills,n),L=Cv.L.slice(0,20);
    info.innerHTML=Cv.L.length?MEAN(`पिछले ${n} दिन की बिक्री-गति से: <b style="color:var(--ck-bad)">🔴 ${Cv.red} सामान 3 दिन से पहले खत्म</b>${Cv.amber?`, 🟡 ${Cv.amber} एक हफ़्ते में`:""}। नीचे "7 दिन के लिए खरीदें" की गिनती।`)
      :`<p class="sch-x o">स्टॉक वाले बिके सामान नहीं मिले (स्टॉक गिनती चालू हो तभी यह चार्ट बनता है)</p>`;
    opt=L.length?t=>({tooltip:tipAx(ps=>{const o=L[ps[0].dataIndex];return `<b>${E(o.name)}</b><br>स्टॉक ${o.st} · रोज़ ~${o.perDay} बिकता<br>≈ ${o.days} दिन चलेगा${o.need?`<br>7 दिन के लिए ${o.need} और लें`:""}`}),
      grid:{left:8,right:40,top:8,bottom:8,containLabel:true},xAxis:{type:"value",name:"दिन"},
      yAxis:{type:"category",inverse:true,data:L.map(o=>String(o.name).slice(0,16))},
      series:[{type:"bar",barMaxWidth:18,data:L.map(o=>({value:Math.min(o.days,30),itemStyle:{color:o.days<3?t.bad:o.days<7?t.warn:t.good,borderRadius:[0,4,4,0]}})),label:{show:true,position:"right",formatter:p=>{const d=L[p.dataIndex].days;return (d<3?"🔴 ":d<7?"🟡 ":"")+d+"d"}}}]}):null;
    box.style.height=L.length?Math.max(200,L.length*30+40)+"px":"";
    list.innerHTML=Cv.L.filter(x=>x.need>0).length?`<h4 class="sch-h">🛒 7 दिन के लिए खरीदें</h4><div class="list">${Cv.L.filter(x=>x.need>0).slice(0,25).map(o=>`<div class="li"><div class="mid"><b>${E(o.name)}</b><span>स्टॉक ${o.st} · रोज़ ~${o.perDay} · ${o.days} दिन</span></div><div class="rt"><b>+${o.need}</b></div></div>`).join("")}</div>`:""}
  else if(tab==="staff"){const L=SCH.staff(bills);
    info.innerHTML=MEAN(`${n} दिन: ${L.map(o=>`<b>${E(o.name)}</b> ${RS(o.tot)} (${o.n} बिल)`).join(" · ")}`);
    opt=t=>({tooltip:tipAx(ps=>{const o=L[ps[0].dataIndex];return `<b>${E(o.name)}</b> · ${o.n} बिल · औसत ${RS(o.avg)}<br>नकद ${RS(o.cash)} · UPI ${RS(o.upi)} · उधार ${RS(o.ud)}${o.rc?`<br>⚠ भाव बदला/छूट: ${o.rc} बिल`:""}`}),
      legend:{top:0},grid:{left:8,right:12,top:30,bottom:8,containLabel:true},xAxis:{type:"category",data:L.map(o=>o.name)},yAxis:ax(),
      series:[["नकद","cash"],["UPI","upi"],["उधार","ud"]].map(([nm,k])=>({name:nm,type:"bar",stack:"s",barMaxWidth:44,data:L.map(o=>o[k])}))});
    list.innerHTML=L.some(o=>o.rc)?`<p class="sch-x o">⚠ भाव बदले / छूट वाले बिल: ${L.filter(o=>o.rc).map(o=>E(o.name)+" "+o.rc).join(" · ")} — रिपोर्ट "रेट बदले / छूट" में देखें</p>`:""}
  if(!opt){box.innerHTML="";return}
  if(!document.getElementById("schCh"))return;
  if(window.SCK){SCH._ch=await SCK.draw(box,opt);return}
  /* किट न हो (पुराना कैश) — सीधे */
  try{await GTK.ec()}catch(e){box.innerHTML='<p class="note" style="margin:6px">चार्ट लोड नहीं हुआ — ऐप अपडेट करें (ऊपर का हिसाब सही है)</p>';return}
  try{const ec=window.echarts;let c=ec.getInstanceByDom(box);if(!c)c=ec.init(box,null,{renderer:"canvas"});c.setOption(opt({s:[],seq:["#eee","#4f46e5"],money:"#ea580c",app:"#4f46e5",bad:"#c42f28",warn:"#b45309",good:"#1d6a44",muted:"#666",surface:"#fff",ink:"#111"}),true);SCH._ch=c}catch(err){console.warn("sch",err)}};
const dispose=()=>{const c=document.getElementById("schCh");if(c){c.style.height="";try{const i=window.echarts&&echarts.getInstanceByDom(c);i&&i.dispose()}catch(x){}}};
document.addEventListener("click",e=>{let b;
  if((b=e.target.closest("[data-scht]"))){SCH.tab=b.dataset.scht;document.querySelectorAll("[data-scht]").forEach(x=>x.setAttribute("aria-pressed",x===b));dispose();SCH.draw();return}
  if((b=e.target.closest("[data-schn]"))){const v=b.dataset.schn;SCH.fy=v==="fy";if(SCH.fy){const t=typeof today==="function"?today():new Date().toISOString().slice(0,10),y=+t.slice(0,4),m=+t.slice(5,7);SCH.n=Math.round((new Date(t+"T12:00:00")-new Date(((m>=4?y:y-1)+"-04-01")+"T12:00:00"))/864e5)+1}else SCH.n=+v;document.querySelectorAll("[data-schn]").forEach(x=>x.setAttribute("aria-pressed",x===b));SCH.draw()}});
const css=document.createElement("style");css.textContent=`
.sch-t,.sch-n{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 8px}.sch-t .chip{font-weight:700;min-height:38px}.sch-n .chip{padding:5px 11px;font-size:13px;min-height:38px}
.sch-x{margin:0 0 6px;font-size:14px;line-height:1.45}.sch-x.o{color:var(--warn-ink,#92400e);background:var(--warn-bg,#fef3c7);border-radius:10px;padding:6px 9px}
.sch-c{height:300px;margin:4px -4px 6px;min-width:0}.sch-h{margin:12px 0 6px;font-size:14.5px}`;
document.head.appendChild(css);
})();
