/* 🍬 SMT — मिठाई की ट्रे का टैग (177 MH, 06-12-2026 शाम, विक्रम जी)
   "काउंटर पर हर मिठाई की ट्रे के आगे सुंदर टैग — बारकोड नहीं; अंग्रेज़ी में अच्छी लिखाई में नाम (GULAB JAMUN), नीचे हिंदी (गुलाब जामुन),
    बगल में भाव (₹440); 50×25 स्टिकर, लेबल प्रिंटर से; हर दिन ताज़ा छापकर लगाएँ।"
   • तीन डिज़ाइन: 👑 शाही (दोहरा फ्रेम + कोनों पर हीरा, भाव काले डिब्बे में) · ▮ पट्टी (ऊपर काली पट्टी में नाम) · ✨ सादा।
   • अंग्रेज़ी = Cinzel (मिठाई-दुकानों वाली शास्त्रीय लिखाई), हिंदी = Baloo 2 — थर्मल पर सिर्फ़ काला-सफ़ेद, किनारे 3 mm / 2 mm (docs/लेबल-प्रिंटर-प्रॉम्प्ट.txt)।
   • कहाँ से: 🏷️ लेबल टैब (ऊपर "🍬 मिठाई टैग" + खोज में मिठाई के आगे 🍬) · बिलिंग में 🍬 मिठाई श्रेणी के ऊपर पट्टी · ☰ सब काम।
   • डिज़ाइन/तारीख settings/main.mtag (मालिक; सब फोन पर एक जैसा) · छापने की सूची हर फोन की (se_mtq) · हर छपाई labelLog (batch "mtag")।
   पूरा नियम: docs/मिठाई-टैग-प्रॉम्प्ट-06-12.txt · जाँच: tests/mtag.py */
(function(){
"use strict";
if(window.SMT)return;
const SMT=window.SMT={q:"",sel:""};
const E=s=>typeof esc==="function"?esc(s):String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const LS={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
const FE='"Cinzel","Georgia",serif',FH='"Baloo 2","Mukta","Noto Sans Devanagari",sans-serif';
const SZ=()=>(window.SF&&SF.SIZES)||{"50x25":[50,25]};
const sizeKey=()=>{const k=LS.get("se_lsize")||"50x25";return SZ()[k]?k:"50x25"};
const own=()=>typeof S!=="undefined"&&!!S.isOwner;
SMT.STYLES=[["royal","👑 शाही"],["band","▮ पट्टी"],["clean","✨ सादा"]];
SMT.cfg=()=>{const c=(typeof S!=="undefined"&&S.settings&&S.settings.mtag)||{};return {style:SMT.STYLES.some(s=>s[0]===c.style)?c.style:"royal",date:c.date!==0,unit:c.unit!==0}};
SMT.save=async function(p){const c={...SMT.cfg(),...p};S.settings={...(S.settings||{}),mtag:c};
  try{if(!S.demo&&S.db&&own())await S.db.doc("settings/main").set({mtag:c},{merge:true})}catch(e){}SMT.redraw()};

/* ---------- सामान ---------- */
const mc=it=>typeof mcat==="function"?mcat(it):it.cat;
SMT.isMithai=it=>!!it&&!it.virtual&&it.active!==false&&mc(it)==="mithai";
/* खुली मिठाई (किलो/ग्राम) = लेबल की जगह टैग; डिब्बे वाली (पीस, कंपनी बारकोड) पर बारकोड ही */
/* 09-12 (विक्रम जी): कचौरी/ढोकला जैसे बिना बारकोड वाले सामान भी टैग पर — items.tag=1 (खेप से, मालिक की मंज़ूरी के बाद) */
SMT.isTagIt=it=>SMT.isMithai(it)||(!!it&&!it.virtual&&it.active!==false&&+it.tag===1);
SMT.auto=it=>(SMT.isMithai(it)&&(it.unit==="kg"||it.unit==="g")&&!it.tagBc)||(!!it&&+it.tag===1&&!it.barcode&&!it.tagBc);
SMT.items=()=>(S.items||[]).filter(SMT.isTagIt).sort((a,b)=>String(a.name).localeCompare(String(b.name)));
const SIZE_RE=/\s*[-–(]?\s*(?:\d+(?:[.,]\d+)?\s*(?:ml|ltr|lt|l|gms?|grm|g|kgs?|pcs?|nos)|per\s*kg|loose|खुला)\.?\s*\)?\s*$/i;
const HI_RE=/\s*[-–(]?\s*(?:\d+(?:[.,]\d+)?\s*(?:ग्राम|किलो|ग्रा\.?|कि\.?\s?ग्रा\.?|पीस)|प्रति\s*किलो|खुला)\s*\)?\s*$/;
const title=s=>String(s||"").toLowerCase().replace(/(^|[\s(\-/])([a-z])/g,(m,a,b)=>a+b.toUpperCase());
SMT.names=function(it){let en=String(it.tagEn||it.name||"").trim();for(let i=0;i<3;i++)en=en.replace(SIZE_RE,"").trim();en=en.replace(/\s*\([^)]*\)\s*$/,"").trim()||String(it.name||"");
  let hi=String(it.tagHi||it.hi||"").trim();for(let i=0;i<3;i++)hi=hi.replace(HI_RE,"").trim();hi=hi.replace(/\s*\([^)]*\)\s*$/,"").trim();
  return {en:title(en),hi}};
/* 🍬 16-12: किलो वाली मिठाई का पीस-भाव (items.pcRate) — टैग पर "1 पीस ₹15" भी */
SMT.pcTxt=it=>(it&&(it.unit==="kg"||it.unit==="g")&&+it.pcRate>0)?"1 पीस ₹"+fmtP(+it.pcRate):"";
SMT.per=it=>it.unit==="kg"||it.unit==="g"?"प्रति किलो":it.unit==="pl"?"प्रति प्लेट":"प्रति पीस";
const fmtP=v=>{v=Math.round((+v||0)*100)/100;return Number.isInteger(v)?String(v):v.toFixed(2)};
const MON=["जन.","फ़र.","मार्च","अप्रै.","मई","जून","जुला.","अग.","सित.","अक्टू.","नव.","दिस."];
SMT.dayTxt=(d)=>{d=d||new Date();return d.getDate()+" "+MON[d.getMonth()]};

/* ---------- चित्र (थर्मल: सिर्फ़ काला/सफ़ेद) ---------- */
SMT.draw=function(it,cfg,sk){cfg=cfg||SMT.cfg();sk=sk&&SZ()[sk]?sk:sizeKey();const [wmm,hmm]=SZ()[sk];
  const W=wmm*8,H=hmm*8,K=Math.min(W/400,H/200),PX=Math.round(24*W/400),PT=Math.round(16*H/200),PB=Math.round(14*H/200);
  const cv=document.createElement("canvas");cv.width=W;cv.height=H;const x=cv.getContext("2d");
  x.fillStyle="#fff";x.fillRect(0,0,W,H);x.fillStyle="#000";x.strokeStyle="#000";x.textBaseline="middle";
  const nm=SMT.names(it),price=+it.sale>0?"₹"+fmtP(it.sale):"₹ —",per=cfg.unit?SMT.per(it):"",pc=SMT.pcTxt(it),day=it.code?"कोड "+it.code+(cfg.date?" · "+SMT.dayTxt():""):(cfg.date?"आज ताज़ा · "+SMT.dayTxt():"");
  const fit=(t,px,maxW,font,w,min)=>{let s=Math.round(px);min=min||12;for(;s>min;s--){x.font=`${w} ${s}px ${font}`;if(x.measureText(t).width<=maxW)break}x.font=`${w} ${s}px ${font}`;return s};
  const put=(t,cx,cy,al)=>{const tw=x.measureText(t).width,tx=al==="l"?cx:al==="r"?cx-tw:cx-tw/2;x.fillText(t,Math.round(tx),Math.round(cy));return tw};
  const rr=(a,b,w,h,r)=>{r=Math.min(r,h/2,w/2);x.beginPath();x.moveTo(a+r,b);x.arcTo(a+w,b,a+w,b+h,r);x.arcTo(a+w,b+h,a,b+h,r);x.arcTo(a,b+h,a,b,r);x.arcTo(a,b,a+w,b,r);x.closePath()};
  const dia=(cx,cy,r)=>{x.beginPath();x.moveTo(cx,cy-r);x.lineTo(cx+r,cy);x.lineTo(cx,cy+r);x.lineTo(cx-r,cy);x.closePath();x.fill()};
  /* नाम: एक लाइन में आए तो बड़ा, नहीं तो दो लाइन (दोनों एक साइज़) */
  const enLines=(maxW,px,min,k)=>{const one=fit(nm.en,px,maxW,FE,900,min);if(one>=px*(k||0.72)||!/\s/.test(nm.en))return {L:[nm.en],s:one};
    const w=nm.en.split(/\s+/);let best=null;for(let i=1;i<w.length;i++){const a=w.slice(0,i).join(" "),b=w.slice(i).join(" ");const s=Math.min(fit(a,px*0.78,maxW,FE,900,min),fit(b,px*0.78,maxW,FE,900,min));if(!best||s>best.s)best={L:[a,b],s}}
    return best.s>one?best:{L:[nm.en],s:one}};
  const L=PX,R=W-PX,T=PT,B=H-PB;
  if(cfg.style==="royal"){
    /* दोहरा फ्रेम + कोनों पर हीरा */
    x.lineWidth=Math.max(3,Math.round(3*K));rr(L,T,R-L,B-T,10*K);x.stroke();x.lineWidth=Math.max(1,Math.round(1.5*K));rr(L+7*K,T+7*K,R-L-14*K,B-T-14*K,6*K);x.stroke();
    [[L+7*K,T+7*K],[R-7*K,T+7*K],[L+7*K,B-7*K],[R-7*K,B-7*K]].forEach(([a,b])=>{x.fillStyle="#fff";x.fillRect(a-7*K,b-7*K,14*K,14*K);x.fillStyle="#000";dia(a,b,6*K)});
    const pw=Math.round((R-L)*0.36),bx=R-14*K-pw,by=T+16*K,bh=B-T-32*K;
    rr(bx,by,pw,bh,9*K);x.fill();x.fillStyle="#fff";
    const ps=fit(price,62*K,pw-14*K,FH,800,18);const py=by+bh*(pc?0.32:per?0.42:0.52);put(price,bx+pw/2,py,"c");
    if(per){fit(per,20*K,pw-12*K,FH,700,11);put(per,bx+pw/2,py+ps*0.62,"c")}
    if(pc){fit(pc,22*K,pw-12*K,FH,800,11);put(pc,bx+pw/2,py+ps*0.62+(per?22*K:0),"c")}
    x.fillStyle="#000";const tl=L+18*K,tr=bx-10*K,tw=tr-tl;
    const en=enLines(tw,40*K,14,0.58);const lh=en.s*1.02;let y=T+18*K+lh/2;
    en.L.forEach(t=>{x.font=`900 ${en.s}px ${FE}`;put(t,tl,y,"l");y+=lh});
    const dy=y-lh/2+8*K;x.fillRect(tl,Math.round(dy),Math.round(tw*0.42),Math.max(2,Math.round(2*K)));dia(tl+tw*0.42+8*K,dy+1,4*K);x.fillRect(Math.round(tl+tw*0.42+16*K),Math.round(dy),Math.round(tw*0.18),Math.max(2,Math.round(2*K)));
    const dayY=B-14*K-8*K,hiTop=dy+6*K,hiBot=day?dayY-11*K:B-14*K;
    if(nm.hi){const hs=fit(nm.hi,Math.max(14,Math.min(38*K,(hiBot-hiTop)*0.9)),tw,FH,800,14);put(nm.hi,tl,(hiTop+hiBot)/2+hs*0.04,"l")}
    if(day){fit(day,(it.code?26:16)*K,tw,FH,800,11);put(day,tl,dayY,"l")}
  }else if(cfg.style==="band"){
    /* ऊपर काली पट्टी में अंग्रेज़ी नाम, नीचे हिंदी + दाएँ बड़ा भाव */
    const bh=Math.round((B-T)*0.44);rr(L,T,R-L,bh,9*K);x.fill();x.fillStyle="#fff";
    const en=enLines(R-L-24*K,46*K,14);const lh=en.s*1.0;let y=T+bh/2-(en.L.length-1)*lh/2;en.L.forEach(t=>{x.font=`900 ${en.s}px ${FE}`;put(t,(L+R)/2,y,"c");y+=lh});
    x.fillStyle="#000";const y0=T+bh+6*K,pw=Math.round((R-L)*0.42);
    const ps=fit(price,58*K,pw,FH,800,18);const py=y0+(B-y0)*(pc?0.3:0.4);put(price,R,py,"r");
    if(per){fit(per,18*K,pw,FH,700,10);put(per,R,py+ps*0.6,"r")}
    if(pc){fit(pc,19*K,pw,FH,800,10);put(pc,R,py+ps*0.6+(per?18*K:0),"r")}
    if(nm.hi){fit(nm.hi,40*K,R-L-pw-10*K,FH,800,14);put(nm.hi,L+4*K,y0+(B-y0)*(day?0.4:0.5),"l")}
    if(day){fit(day,(it.code?26:16)*K,R-L-pw-10*K,FH,800,11);put(day,L+4*K,B-9*K,"l")}
    x.fillRect(L,B-1,R-L,Math.max(2,Math.round(2*K)));
  }else{
    /* सादा: बीच में नाम, नीचे हिंदी, दाएँ नीचे भाव, ऊपर-नीचे पतली लाइन */
    const pw=Math.round((R-L)*0.34),tl=L+2*K,tw=R-L-pw-10*K;
    x.fillRect(L,T,R-L,Math.max(2,Math.round(2*K)));x.fillRect(L,B-2,R-L,Math.max(2,Math.round(2*K)));
    const en=enLines(tw,42*K,14),lh=en.s*1.02;let y=T+12*K+lh/2;en.L.forEach(t=>{x.font=`900 ${en.s}px ${FE}`;put(t,tl,y,"l");y+=lh});
    if(nm.hi){const top=y-lh/2+4*K,bot=B-8*K-(day?18*K:0);fit(nm.hi,Math.min(36*K,bot-top),tw,FH,800,14);put(nm.hi,tl,(top+bot)/2,"l")}
    if(day){fit(day,(it.code?24:15)*K,tw,FH,800,11);put(day,tl,B-16*K,"l")}
    const ps=fit(price,60*K,pw-14*K,FH,800,18);const py=(T+B)/2-(pc?20*K:per?8*K:0);put(price,R,py,"r");
    if(per){fit(per,18*K,pw-14*K,FH,700,10);put(per,R,py+ps*0.6,"r")}
    if(pc){fit(pc,19*K,pw-14*K,FH,800,10);put(pc,R,py+ps*0.6+(per?19*K:0),"r")}
    x.fillRect(R-pw,T+16*K,Math.max(2,Math.round(2*K)),B-T-32*K);
  }
  /* थर्मल जैसा: सिर्फ़ काला/सफ़ेद (धूसर किनारे साफ़) */
  const id=x.getImageData(0,0,W,H),d=id.data;for(let i=0;i<d.length;i+=4){const v=d[i]*.3+d[i+1]*.59+d[i+2]*.11<140?0:255;d[i]=d[i+1]=d[i+2]=v;d[i+3]=255}x.putImageData(id,0,0);
  return cv};

/* ---------- सूची (हर फोन की) ---------- */
const Q=()=>{try{return JSON.parse(LS.get("se_mtq")||"[]").filter(r=>r&&r.id)}catch(e){return []}};
const setQ=L=>LS.set("se_mtq",JSON.stringify(L.slice(0,120)));
SMT.Q=Q;
SMT.add=function(id,n){const L=Q(),r=L.find(x=>x.id===id);if(r)r.n=Math.max(0,(+r.n||0)+(n==null?1:n));else L.push({id,n:Math.max(1,n==null?1:n)});setQ(L.filter(r=>r.n>0));SMT.sel=id};
SMT.setN=function(id,n){const L=Q(),r=L.find(x=>x.id===id);n=Math.max(0,Math.min(99,Math.round(+n)||0));if(r)r.n=n;else if(n)L.push({id,n});setQ(L.filter(r=>r.n>0))};
SMT.allToday=function(){setQ(SMT.items().filter(i=>+i.sale>0).map(i=>({id:i.id,n:1})))};

/* ---------- छपाई ---------- */
let _smtRunB=0;
SMT.print=async function(rows){if(_smtRunB){toast("⏳ लेबल छप रहे हैं… पूरा होने दें");return 0}_smtRunB=1;try{return await _smtRun(rows)}finally{_smtRunB=0}};
const _smtRun=async function(rows){rows=(rows||Q()).map(r=>({...r,it:typeof item==="function"?item(r.id):null})).filter(r=>r.it&&r.n>0);
  if(!rows.length){toast("पहले मिठाई चुनें");return 0}const total=rows.reduce((a,r)=>a+r.n,0);if(total>300){toast("एक बार में 300 टैग तक");return 0}
  try{if(document.fonts){await Promise.all([document.fonts.load(`900 40px Cinzel`),document.fonts.load(`800 40px "Baloo 2"`,"गुलाब")]);await document.fonts.ready}}catch(e){}
  const sk=sizeKey(),[w,h]=SZ()[sk],cfg=SMT.cfg(),how=LS.get("se_lout")||"label";const jobs=rows.map(r=>({r,cv:SMT.draw(r.it,cfg,sk)}));
  try{
    if(how==="a4"||!(window.SE&&SE.canDirect&&SE.canDirect("label"))){const imgs=[];jobs.forEach(j=>{const u=j.cv.toDataURL("image/png");for(let i=0;i<j.r.n;i++)imgs.push(u)});
      if(how==="a4")await SE.printA4("मिठाई टैग · "+total,`<style>.lg{display:flex;flex-wrap:wrap;gap:2mm}.lg img{width:${w}mm;height:${h}mm;border:0.2mm dashed #bbb;image-rendering:pixelated}</style><div class="lg">${imgs.map(u=>`<img src="${u}">`).join("")}</div>`);
      else await SE.printA4("मिठाई टैग",`<style>@page{size:${w}mm ${h}mm;margin:0}body{margin:0}h1,.sub{display:none}img{width:${w}mm;height:${h}mm;display:block;page-break-after:always;image-rendering:pixelated}</style>${imgs.map(u=>`<img src="${u}">`).join("")}`)}
    else{const pr=SF.labelPrinter;if(!pr.addr)throw {msg:"इस फोन में लेबल प्रिंटर नहीं चुना — 👤 (नाम) → 🖨️ प्रिंटर"};let all="";
      if(pr.type!=="escpos")all=atob(SE.tsplMany(jobs.map(j=>({cv:j.cv,n:j.r.n})),{wmm:w,hmm:h}));/* 🧻 2UP में बाएँ-दाएँ जोड़ी */
      else for(const j of jobs){const one=atob(SE.escpos(j.cv));for(let i=0;i<j.r.n;i++)all+=one}
      await SE.rawPrint(pr.addr,btoa(all),"label")}
    toast("🍬 "+total+" मिठाई टैग छप रहे हैं");
    try{if(!S.demo&&S.db)S.db.collection("labelLog").doc("m"+Date.now().toString(36)+Math.random().toString(36).slice(2,5)).set({batch:"mtag",items:rows.map(r=>({id:r.id,name:r.it.name,n:r.n})),copies:total,style:cfg.style,size:sk,date:typeof today==="function"?today():"",ts:Date.now(),by:S.uid||"",byName:typeof biller==="function"?biller():""}).catch(()=>{})}catch(e){}
    LS.set("se_mt_last",String(Date.now()));return total}
  catch(e){toast(e.msg||("नहीं छपा: "+(e.message||"")));return 0}};

/* ---------- शीट ---------- */
const rowHTML=it=>{const r=Q().find(x=>x.id===it.id),n=r?r.n:0,nm=SMT.names(it),sel=SMT.sel===it.id;
  return `<div class="smt-r${n?" on":""}${sel?" sel":""}" data-smtrow="${E(it.id)}">
    <button type="button" class="smt-t" data-smtsel="${E(it.id)}" aria-label="${E(nm.en)} की झलक">${typeof tileHTML==="function"?tileHTML(it):""}<span><b>${E(nm.en)}</b><small>${E(nm.hi||"हिंदी नाम नहीं")} · ${+it.sale>0?"₹"+fmtP(it.sale)+"/"+(it.unit==="kg"?"किलो":"पीस"):"<em>भाव नहीं</em>"}</small></span></button>
    <div class="smt-n"><button type="button" data-smtm="${E(it.id)}" aria-label="एक कम">−</button><b aria-live="polite">${n}</b><button type="button" data-smtp="${E(it.id)}" aria-label="एक ज़्यादा">＋</button></div></div>`};
SMT.bodyHTML=function(){const all=SMT.items(),q=SMT.q.trim().toLowerCase();
  const other=q?(S.items||[]).filter(i=>!SMT.isTagIt(i)&&!i.virtual&&i.active!==false&&((i.name||"")+" "+(i.hi||"")+" "+(i.code||"")).toLowerCase().includes(q)).slice(0,6):[];
  const L=all.filter(i=>!q||((i.name||"")+" "+(i.hi||"")+" "+(i.alias||"")+" "+(i.code||"")).toLowerCase().includes(q)).concat(other);
  const Qn=Q().reduce((a,r)=>a+(+r.n||0),0),c=SMT.cfg(),selIt=(SMT.sel&&item(SMT.sel))||L[0]||null;
  return `<div class="smt-pv">${selIt?`<canvas id="smtPv" aria-label="${E(SMT.names(selIt).en)} टैग की झलक"></canvas>`:`<p class="note">कोई मिठाई नहीं मिली</p>`}</div>
    <div class="smt-st" role="radiogroup" aria-label="डिज़ाइन">${SMT.STYLES.map(([k,t])=>`<button type="button" class="chip" role="radio" aria-checked="${c.style===k}" data-smtst="${k}"${own()?"":" disabled"}>${t}</button>`).join("")}
      <button type="button" class="chip" aria-pressed="${c.date}" data-smtdt${own()?"":" disabled"}>📅 आज की तारीख</button></div>
    ${own()?"":`<p class="note" style="margin:-2px 0 6px">🔒 डिज़ाइन विक्रम जी चुनते हैं — सब फोन पर एक जैसा</p>`}
    <div class="smt-top"><input class="inp" id="smtQ" type="search" placeholder="🔍 मिठाई का नाम" value="${E(SMT.q)}" autocomplete="off" aria-label="मिठाई खोजें">
      <button type="button" class="chip" data-smtall>☑ सब ${all.length}</button>${Qn?`<button type="button" class="chip" data-smtclr>✕ खाली</button>`:""}</div>
    <div class="smt-l">${L.map(rowHTML).join("")||`<p class="note" style="text-align:center">"${E(SMT.q)}" नहीं मिली</p>`}</div>
    <div class="smt-ft"><button type="button" class="big" data-smtgo${Qn?"":" disabled"}>🖨️ ${Qn?Qn+" टैग छापें":"मिठाई चुनें (＋)"}</button></div>`};
SMT.drawPv=function(){const c=document.getElementById("smtPv");if(!c)return;const L=SMT.items();const it=(SMT.sel&&item(SMT.sel))||(Q()[0]&&item(Q()[0].id))||L[0];if(!it)return;
  const src=SMT.draw(it);c.width=src.width;c.height=src.height;c.getContext("2d").drawImage(src,0,0)};
SMT.open=function(id){const sh=document.getElementById("sheet");if(!sh)return;if(id){SMT.sel=id;if(!Q().some(r=>r.id===id))SMT.add(id,1)}
  sh.innerHTML=`<div class="scrim" data-close><div class="sheet smt" role="dialog" aria-label="मिठाई टैग"><div class="grab"></div>
    <div class="sh-head"><div><h3>🍬 मिठाई टैग</h3><span class="note">ट्रे के आगे लगाने वाला सुंदर टैग — बिना बारकोड, रोज़ ताज़ा</span></div><button class="x" data-close aria-label="बंद करें">✕</button></div>
    <div id="smtBody">${SMT.bodyHTML()}</div></div></div>`;
  sh.oninput=e=>{if(e.target.id==="smtQ"){SMT.q=e.target.value;const l=document.querySelector(".smt-l");if(l){const tmp=document.createElement("div");tmp.innerHTML=SMT.bodyHTML();l.replaceWith(tmp.querySelector(".smt-l"))}}};
  SMT.fontsThen(SMT.drawPv)};
SMT.fontsThen=f=>{try{if(document.fonts)Promise.all([document.fonts.load(`900 40px Cinzel`),document.fonts.load(`800 40px "Baloo 2"`,"गुलाब")]).then(f,f);else f()}catch(e){f()}};
SMT.redraw=function(){const b=document.getElementById("smtBody");if(!b)return;const l=b.querySelector(".smt-l"),y=l?l.scrollTop:0,sc=b.closest(".sheet"),sy=sc?sc.scrollTop:0;
  b.innerHTML=SMT.bodyHTML();const l2=b.querySelector(".smt-l");if(l2)l2.scrollTop=y;if(sc)sc.scrollTop=sy;SMT.fontsThen(SMT.drawPv)};
document.addEventListener("click",async e=>{let b;
  if((b=e.target.closest("[data-smtopen]"))){e.preventDefault();e.stopPropagation();SMT.open(b.dataset.smtopen||"");return}
  if(!e.target.closest(".smt"))return;
  if((b=e.target.closest("[data-smtp]"))){SMT.add(b.dataset.smtp,1);SMT.redraw();return}
  if((b=e.target.closest("[data-smtm]"))){SMT.add(b.dataset.smtm,-1);SMT.sel=b.dataset.smtm;SMT.redraw();return}
  if((b=e.target.closest("[data-smtsel]"))){SMT.sel=b.dataset.smtsel;SMT.redraw();return}
  if((b=e.target.closest("[data-smtst]"))){if(own())await SMT.save({style:b.dataset.smtst});return}
  if(e.target.closest("[data-smtdt]")){if(own())await SMT.save({date:SMT.cfg().date?0:1});return}
  if(e.target.closest("[data-smtall]")){SMT.allToday();SMT.redraw();return}
  if(e.target.closest("[data-smtclr]")){setQ([]);SMT.redraw();return}
  if((b=e.target.closest("[data-smtgo]"))){b.disabled=true;const n=await SMT.print();b.disabled=false;if(n)SMT.redraw();return}});

/* ---------- जोड़: लेबल टैब, लेबल-खोज, बिलिंग की 🍬 श्रेणी ---------- */
SMT.chip=(cls)=>`<button type="button" class="${cls||"chip"} smt-chip" data-smtopen>🍬 मिठाई टैग</button>`;
function hookLabel(){if(!window.SL||!SL.render||SL.render._smt)return !!(window.SL&&SL.render&&SL.render._smt);const o=SL.render;
  SL.render=function(){const r=o.apply(this,arguments);try{const p=document.querySelector("#p-label .paym");if(p&&!p.querySelector("[data-smtopen]"))p.insertAdjacentHTML("beforeend",`<button type="button" data-smtopen aria-pressed="false">🍬 मिठाई टैग</button>`);markHits()}catch(e){}return r};SL.render._smt=1;return true}
function markHits(){const h=document.getElementById("slHits");if(!h)return;h.querySelectorAll("[data-sladd]").forEach(b=>{const it=item(b.dataset.sladd);if(!SMT.isTagIt(it)||b.nextElementSibling&&b.nextElementSibling.matches("[data-smtopen]"))return;
  b.insertAdjacentHTML("afterend",`<button type="button" class="smt-hit" data-smtopen="${E(it.id)}" aria-label="${E(it.name)} का ट्रे टैग">🍬 ट्रे टैग</button>`)})}
document.addEventListener("input",e=>{if(e.target&&e.target.id==="slQ")setTimeout(markHits,0)});
function hookBill(){if(typeof renderBill!=="function"||renderBill._smt)return typeof renderBill==="function";const o=renderBill;
  window.renderBill=function(){const r=o.apply(this,arguments);try{if(S.tab==="bill"&&S.cat==="mithai"&&!(S.q&&S.q.trim())&&!S.lblMode){const g=document.getElementById("grid");
      if(g&&!g.querySelector(".smt-bar")&&SMT.items().length)g.insertAdjacentHTML("afterbegin",`<button type="button" class="smt-bar" data-smtopen style="grid-column:1/-1"><b>🍬 ट्रे के टैग छापें</b><span>नाम · हिंदी · भाव — बिना बारकोड, रोज़ ताज़ा</span><i aria-hidden="true">›</i></button>`)}}catch(e){}return r};window.renderBill._smt=1;return true}
let tries=0;(function boot(){tries++;const a=hookLabel(),b=hookBill();if((!a||!b)&&tries<60)setTimeout(boot,500)})();

const css=document.createElement("style");css.textContent=`
.smt-pv{display:flex;justify-content:center;margin:0 0 8px}.smt-pv canvas{width:min(100%,330px);height:auto;aspect-ratio:2/1;border-radius:10px;background:#fff;box-shadow:0 1px 0 var(--line,#e5e7eb),0 6px 18px rgba(0,0,0,.12);image-rendering:pixelated}
.smt-st{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 8px}.smt-st .chip{min-height:38px}.smt-st .chip[aria-checked="true"],.smt-st .chip[aria-pressed="true"]{background:var(--haldi,#f59e0b);color:var(--haldi-ink,#1c1300);border-color:transparent}
.smt-top{display:flex;gap:6px;align-items:center;margin:0 0 6px}.smt-top .inp{flex:1;min-width:0;margin:0}.smt-top .chip{flex:none;min-height:42px}
.smt-l{border:1px solid var(--line,#e5e7eb);border-radius:16px;background:var(--surface,#fff);overflow:hidden}
.smt-r{display:grid;grid-template-columns:1fr auto;align-items:center;gap:6px;border-bottom:1px solid var(--line,#eceef1);padding:0 8px 0 0}.smt-r:last-child{border-bottom:0}
.smt-r.on{background:color-mix(in srgb,var(--haldi,#f59e0b) 9%,transparent)}.smt-r.sel{box-shadow:inset 4px 0 0 var(--haldi,#f59e0b)}
.smt-t{display:grid;grid-template-columns:52px 1fr;gap:9px;align-items:center;min-height:64px;padding:6px 8px;border:0;background:transparent;color:var(--ink);text-align:left;font:inherit;cursor:pointer;min-width:0}
.smt-t .tile{width:52px;height:52px;border-radius:12px;aspect-ratio:1/1!important;margin:0;pointer-events:none}.smt-t span{display:grid;min-width:0}
.smt-t b{font-size:14.5px;line-height:1.2;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.smt-t small{font-size:12.5px;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.smt-t em{color:#dc2626;font-style:normal;font-weight:700}
.smt-n{display:flex;align-items:center;gap:2px}.smt-n button{width:42px;height:42px;border-radius:12px;border:1.5px solid var(--line,#ddd);background:var(--surface,#fff);color:var(--ink);font-size:20px;font-weight:800;cursor:pointer}
.smt-n b{min-width:26px;text-align:center;font-size:17px}
.smt-ft{position:sticky;bottom:0;padding:8px 0 4px;background:linear-gradient(transparent,var(--bg,#fff) 30%)}.smt-ft .big{width:100%;margin:0}
.smt-hit{margin:-4px 0 6px auto;display:block;min-height:36px;padding:0 12px;border-radius:99px;border:1.5px solid var(--haldi,#f59e0b);background:var(--warn-bg,#fff7e6);color:var(--ink);font-weight:800;font-size:13px;cursor:pointer}
.smt-bar{display:grid;grid-template-columns:1fr auto;grid-template-rows:auto auto;align-items:center;text-align:left;gap:0 8px;width:100%;min-height:56px;padding:8px 14px;border-radius:16px;cursor:pointer;
  border:1.5px solid color-mix(in srgb,#b45309 45%,transparent);background:linear-gradient(135deg,#fff7e6,#fde68a);color:#3b2400;font:inherit}
.smt-bar b{font-size:15.5px;font-weight:900}.smt-bar span{grid-row:2;font-size:12.5px;opacity:.8}.smt-bar i{grid-row:1/3;grid-column:2;font-style:normal;font-size:24px}
html[data-theme="dark"] .smt-bar{background:linear-gradient(135deg,#3b2a0a,#5c3d0a);color:#fde68a;border-color:#a16207}
html[data-theme="dark"] .smt-hit{background:color-mix(in srgb,#f59e0b 16%,var(--surface));color:var(--ink)}`;
document.head.appendChild(css);
})();
