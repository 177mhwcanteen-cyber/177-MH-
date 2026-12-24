/* 💲 SPC — भाव जाँच (06-12-2026, विक्रम जी)
   "इंडिया गेट पर साथी ने 32% छूट कर दी, जबकि हमें खुद 10% पर मिलता है" → एक जगह सब भाव की जाँच + गलत भाव लगने से पहले रोक।
   • दिन का हिसाब (सबसे ऊपर, मालिक + साथी) और रिपोर्ट में "💲 भाव जाँच" बटन → शीट:
     फ़िल्टर: ⛔ MRP से ज़्यादा · छूट 10%+ · 20%+ · 50%+ · 📉 खरीद से कम (सिर्फ़ मालिक) · ❓ MRP नहीं · ✏️ आज भाव बदले · खोज
     हर पंक्ति: फोटो · नाम · 📍रैक · MRP · बिक्री · छूट% · (मालिक: खरीद, मुनाफ़ा%) · किसने आख़िरी बार बदला · ✏️ भाव
     "MRP नहीं" में मालिक वहीं MRP भर दे; 🖨️ 2 इंच पर्ची (नाम · रैक · बिक्री · MRP: ____) साथी को देने के लिए।
   • पहरा SPC.guard(it,नया भाव) — ✏️ भाव बदलें (SR.rateSheet) और 💲 भाव पक्का करें (priceAsk) दोनों में:
     MRP से ज़्यादा = किसी के लिए नहीं · खरीद से कम = साथी के लिए बंद (खरीद का अंक नहीं दिखता), मालिक को दोबारा दबाना
     · MRP से 20%+ छूट (settings.pcMax) = साथी को दोबारा दबाना + रिपोर्ट में।
   जाँच: tests/pchk.py */
(function(){
"use strict";
const SPC=window.SPC={f:"bad",q:""};
const n=v=>{const x=parseFloat(String(v==null?"":v).replace(/[^\d.\-]/g,""));return isFinite(x)?x:0};
const E=s=>typeof esc==="function"?esc(s):String(s==null?"":s);
const RS=v=>typeof rs==="function"?rs(v):"₹"+Math.round(v);
const own=()=>typeof S!=="undefined"&&!!S.isOwner;
const NOMRP_CAT=new Set(["mithai","fast","sabzi","mela"]);
SPC.max=()=>{const v=n((S.settings||{}).pcMax);return v>0&&v<90?v:20};
const costOf=it=>{try{return window.SF&&SF.costOf?n(SF.costOf(it)):n(it.cost)}catch(e){return n(it.cost)}};
const tdy=(d)=>typeof today==="function"?today(d||new Date()):(d||new Date()).toISOString().slice(0,10);
/* हर सामान का हाल (शुद्ध — टेस्ट इसे जाँचता है) */
const hasPh=it=>{try{return window.SPH&&SPH.has?SPH.has(it):!!it.photo}catch(e){return !!it.photo}};
const isTobI=it=>{try{return typeof isTob==="function"&&isTob(it)}catch(e){return false}};
const NORACK_CAT=new Set(["fast","mela"]);
const mcOf=it=>typeof mcat==="function"?mcat(it):it.cat;
SPC.info=function(it){const mrp=n(it.mrp),sale=n(it.sale),cost=costOf(it);
  const disc=mrp>0&&sale>0?Math.round((mrp-sale)/mrp*1000)/10:null;
  const loose=it.unit==="kg"||NOMRP_CAT.has(mcOf(it));
  return {it,mrp,sale,cost,disc,over:mrp>0&&sale>mrp+0.009,loss:cost>0&&sale>0&&sale<cost-0.009,noMrp:!(mrp>0)&&!loose&&sale>0,
    margin:cost>0&&sale>0?Math.round((sale-cost)/cost*1000)/10:null,chToday:!!it.rateTs&&tdy()===tdy(new Date(it.rateTs)),rk:rkCode(it)}};
/* 06-12 शाम (v2): सब चालू सामान (भाव न हो वे भी — "💰 भाव नहीं" फ़िल्टर के लिए); भाव वाले फ़िल्टर खुद sale>0 देखते हैं */
SPC.all=()=>(S.items||[]).filter(i=>!i.virtual&&!i.sx&&i.active!==false&&i.id!=="xyz").map(SPC.info);
/* 🪞 13-12 महा-जाँच चरण 5 (शक वाली फोटो): दुकान में खींची एक ही फोटो दो अलग सामान पर = एक पर गलत लगी है। फोन की याद से, पढ़ाई नहीं, 4 से. याद */
const dupSet=()=>{const k=S.items||[],P=(window.SE&&SE.photos)||{},c=SPC._dp;if(c&&c.k===k&&c.p===P&&c.n===k.length&&Date.now()-c.t<4000)return c.v;
  const M=new Map();k.forEach(i=>{if(i.active===false||i.virtual||i.sx)return;let u="";try{u=window.SE&&SE.photoSrc?String((SE.photoRaw||SE.photoSrc)(i)||""):""}catch(e){}if(!/^data:image\//.test(u))return;const a=M.get(u);a?a.push(i.id):M.set(u,[i.id])});
  const v=new Set();M.forEach(a=>{if(a.length>1)a.forEach(id=>v.add(id))});SPC._dp={k,p:P,n:k.length,t:Date.now(),v};return v};
SPC.dupSet=dupSet;
const F={
  bad:["⚠ सब गड़बड़",x=>x.over||(x.disc!=null&&x.disc>=SPC.max())||(own()&&x.loss)],
  nomrp:["❓ MRP नहीं",x=>x.noMrp],
  norack:["📍 रैक नहीं",x=>!x.rk&&!NORACK_CAT.has(mcOf(x.it))],
  nophoto:["📸 फोटो नहीं",x=>!hasPh(x.it)&&!isTobI(x.it)],
  over:["⛔ MRP से ज़्यादा",x=>x.over],
  d10:["छूट 10%+",x=>x.disc!=null&&x.disc>=10],d20:["छूट 20%+",x=>x.disc!=null&&x.disc>=20],d50:["छूट 50%+",x=>x.disc!=null&&x.disc>=50],
  loss:["📉 खरीद से कम",x=>x.loss,1],
  nosale:["💰 भाव नहीं",x=>!(x.sale>0)],
  nocost:["🛒 खरीद नहीं",x=>x.sale>0&&!(x.cost>0),1],
  dupph:["🪞 एक फोटो कई सामान",x=>dupSet().has(x.it.id)],
  blur:["🌫️ फोटो खराब",x=>{try{return !!(window.SPH&&SPH.isBad&&SPH.isBad(x.it))}catch(e){return false}}],
  nohi:["✍️ हिंदी नाम नहीं",x=>!String(x.it.hi||"").trim()&&!isTobI(x.it)],
  nobc:["🔖 बारकोड नहीं",x=>{try{return !!(window.SBC&&SBC.need&&SBC.need(x.it))}catch(e){return false}}],
  today:["✏️ आज बदले",x=>x.chToday]};
SPC.F=F;
SPC.counts=()=>{const A=SPC.all(),o={};Object.entries(F).forEach(([k,[,fn,ow]])=>{if(!ow||own())o[k]=A.filter(fn).length});return o};
/* रैक का क्रम: बड़ा रैक (11) फिर खाना (11-8) — "रैक नहीं" सबसे ऊपर (पहले जगह तय हो) */
const rkKey=rk=>{const m=String(rk||"").match(/^(\d+)(?:-(\d+))?/);return m?[+m[1],+(m[2]||0)]:[1e6,0]};
SPC.rkMajor=rk=>{const m=String(rk||"").match(/^(\d+)/);return m?m[1]:""};
SPC.list=function(f,q){const fn=(F[f]||F.bad)[1];q=String(q||"").trim().toLowerCase();
  return SPC.all().filter(fn).filter(x=>!q||((x.it.name||"")+" "+(x.it.hi||"")+" "+(x.it.alias||"")+" "+(x.it.code||"")+" "+(x.it.barcode||"")+" "+x.rk).toLowerCase().includes(q))
    .sort((a,b)=>{const A=rkKey(a.rk),B=rkKey(b.rk);if(!a.rk!==!b.rk)return a.rk?1:-1;return (A[0]-B[0])||(A[1]-B[1])||(b.over-a.over)||((b.disc||0)-(a.disc||0))||String(a.it.name).localeCompare(String(b.it.name))})};
SPC.groups=function(L){const G=[],ix={};L.forEach(x=>{const k=x.rk?SPC.rkMajor(x.rk)||x.rk:"";if(!(k in ix)){ix[k]=G.length;G.push({k,L:[]})}G[ix[k]].L.push(x)});return G};
/* ⚡ 07-12 (पूरी-जाँच): हर स्कैन पर ऊपर की पट्टी यह गिनती 1500 सामान पर दोबारा करती थी (सस्ते फोन पर ~100ms) → सामान-सूची वही हो तो 4 से. तक याद */
/* ⚡ 24-12 (महा-सुधार): सिर्फ़ "गड़बड़" वाला एक हिसाब (पहले 17 तरह की गिनती, हर 4 से. में, ठीक बिल बनते समय — सस्ते फ़ोन पर 160 ms) और वह भी ख़ाली समय में; तब तक पिछला अंक */
SPC.badNow=()=>{const fn=F.bad[1];let v=0;for(const i of S.items||[])if(!i.virtual&&!i.sx&&i.active!==false&&i.id!=="xyz"&&fn(SPC.info(i)))v++;return v};
SPC.badCount=()=>{try{const k=S.items,c=SPC._bc,age=c?Date.now()-c.t:1e9;if(c&&c.k===k&&c.n===k.length&&age<4000)return c.v;
  if(!c||c.own!==own()||!(S.cart||[]).length&&!S.saving&&!document.querySelector("#sheet .scrim")&&age>20000){const v=SPC.badNow();SPC._bc={k,n:k.length,t:Date.now(),v,own:own()};return v}
  if(!SPC._bi){SPC._bi=1;const run=()=>{SPC._bi=0;try{const o=SPC._bc&&SPC._bc.v,v=SPC.badNow();SPC._bc={k:S.items,n:S.items.length,t:Date.now(),v,own:own()};if(o!==v&&typeof renderBcust==="function"&&S.tab==="bill")renderBcust()}catch(e){}};
    window.requestIdleCallback?requestIdleCallback(run,{timeout:3000}):setTimeout(run,1200)}
  return c.v}catch(e){return 0}};
/* 📊 13-12 (महा-जाँच चरण 4, विक्रम जी "बिना रैक सूची घटती दिखे, रैक-वार प्रगति"): तैयारी — जगह · MRP · फोटो।
   सिर्फ़ फोन में पहले से मौजूद सामान से (नई Firebase पढ़ाई नहीं); 4 से. याद। रैक-वार = उस रैक के कितने सामान में MRP + फोटो दोनों पूरे। */
SPC.prog=function(){try{const k=S.items,c=SPC._pg;if(c&&c.k===k&&c.n===k.length&&Date.now()-c.t<4000)return c.v}catch(e){}
  const A=SPC.all(),loose=x=>x.it.unit==="kg"||NOMRP_CAT.has(mcOf(x.it));
  const R=A.filter(x=>!NORACK_CAT.has(mcOf(x.it))),M=A.filter(x=>x.sale>0&&!loose(x)),P=A.filter(x=>!isTobI(x.it)),G={};
  A.forEach(x=>{if(!x.rk)return;const k=SPC.rkMajor(x.rk)||x.rk,g=G[k]||(G[k]={k,n:0,ok:0});g.n++;if(!x.noMrp&&(isTobI(x.it)||hasPh(x.it)))g.ok++});
  const v={rk:[R.filter(x=>x.rk).length,R.length],mrp:[M.filter(x=>x.mrp>0).length,M.length],ph:[P.filter(x=>hasPh(x.it)).length,P.length],
    racks:Object.values(G).sort((a,b)=>(a.ok/a.n-b.ok/b.n)||(b.n-a.n)||(+a.k-+b.k))};
  try{SPC._pg={k:S.items,n:S.items.length,t:Date.now(),v}}catch(e){}return v};
const pc=a=>a[1]?Math.round(a[0]/a[1]*100):100,tone=p=>p>=90?"g":p>=50?"y":"r";
SPC.progHTML=function(){const p=SPC.prog();
  const bar=(ic,t,a,f)=>`<button type="button" class="spc-pb ${tone(pc(a))}" data-spcf="${f}" aria-label="${t}: ${a[1]} में से ${a[0]} — बाकी देखें"><span>${ic} ${t}</span><i aria-hidden="true"><s style="width:${pc(a)}%"></s></i><b>${pc(a)}%</b><small>${a[1]-a[0]} बाकी</small></button>`;
  const rk=p.racks.map(g=>{const q=Math.round(g.ok/g.n*100);return `<span class="spc-rb ${tone(q)}" title="रैक ${E(g.k)}: ${g.n} में ${g.ok} पूरे"><i aria-hidden="true"><s style="height:${Math.max(4,q)}%"></s></i><small>${E(g.k)}</small></span>`}).join("");
  return `<details class="spc-prog"${SPC.pgOpen?" open":""}><summary data-spcpg>📊 तैयारी · 📍 ${pc(p.rk)}% · 🏷️ ${pc(p.mrp)}% · 📸 ${pc(p.ph)}%</summary>
    <div class="spc-pbs">${bar("📍","जगह",p.rk,"norack")}${bar("🏷️","MRP",p.mrp,"nomrp")}${bar("📸","फोटो",p.ph,"nophoto")}</div>
    ${rk?`<p class="spc-pn">रैक-वार (MRP + फोटो दोनों पूरे) — सबसे कम बाएँ</p><div class="spc-prk" role="img" aria-label="रैक-वार तैयारी">${rk}</div>`:""}</details>`};
document.addEventListener("click",e=>{if(e.target.closest&&e.target.closest("[data-spcpg]"))SPC.pgOpen=!SPC.pgOpen});

/* ---------- पहरा: भाव लगाने से पहले ---------- */
let SURE="";
/* ⚖ 11-12 शाम (पत्थर का नियम "बिलिंग कभी न रुके", विक्रम जी): भाव बदलना कभी नहीं रुकता — पहरा अब हमेशा ok:true,
   गड़बड़ हो तो warn (छोटा कारण, priceLog में "w" बनकर ऑडिटर कार्ड में लाल) + साथी को पीली पट्टी "विक्रम जी को रिपोर्ट जाएगी"।
   मालिक के फोन पर भी पट्टी, पर उनके बदलाव रिपोर्ट में लाल नहीं (ऑडिटर कार्ड साथी-वार है)। */
SPC.guard=function(it,v){if(!it||!(v>0))return {ok:true};const mrp=n(it.mrp),cost=costOf(it);let w="";
  if(mrp>0&&v>mrp+0.009)w="MRP "+RS(mrp)+" से ज़्यादा";
  else if(cost>0&&v<cost-0.009)w="खरीद से कम (घाटा)";
  else if(mrp>0&&!own()){const d=(mrp-v)/mrp*100;if(d>=SPC.max())w="MRP से "+Math.round(d)+"% छूट"}
  if(!w)return {ok:true};
  try{const m="💲 "+RS(v)+": "+w+(own()?"":" — विक्रम जी को रिपोर्ट जाएगी");if(window.SB&&SB.warnBar)SB.warnBar(m);else if(typeof toast==="function")toast("⚠️ "+m)}catch(e){}
  return {ok:true,warn:own()?"":w,msg:w}};

/* ---------- शीट ---------- */
SPC.chipHTML=()=>{const c=SPC.badCount();return `<button type="button" class="chip spc-chip${c?" bad":""}" data-spcopen>💲 भाव जाँच${c?` <b>${c}</b>`:""}</button>`};
/* ---------- v2 पंक्ति (iPhone जैसी): फोटो · नाम · 📍 · MRP · बिक्री · कमी के बिल्ले · › — टैप = वहीं खुले ---------- */
const tags=x=>{const it=x.it,T=[];
  if(x.over)T.push(["r","⛔ MRP से "+RS(x.sale-x.mrp)+" ज़्यादा"]);else if(x.disc!=null&&x.disc>0.05)T.push([x.disc>=50?"r":x.disc>=20?"o":x.disc>=10?"y":"g",x.disc+"% छूट"]);
  if(own()&&x.loss)T.push(["r","📉 घाटा"]);if(x.noMrp)T.push(["n","MRP नहीं"]);if(!(x.sale>0))T.push(["r","भाव नहीं"]);
  if(!x.rk&&!NORACK_CAT.has(mcOf(it)))T.push(["b","रैक नहीं"]);if(!hasPh(it)&&!isTobI(it))T.push(["b","फोटो नहीं"]);
  return T.slice(0,4).map(([c,t])=>`<em class="${c}">${t}</em>`).join("")};
function editHTML(x){const it=x.it,cost=x.cost,f=SPC.f;
  return `<div class="spc-x" data-spcx="${E(it.id)}">
    <div class="spc-eg${own()?" own":""}">
      <label class="qf"><span>MRP ₹</span><input id="rnMrp" inputmode="decimal" autocomplete="off" value="${x.mrp>0?x.mrp:""}" placeholder="MRP" aria-label="MRP"></label>
      <label class="qf"><span>बिक्री ₹</span><input id="rnIn" inputmode="decimal" autocomplete="off" placeholder="${x.sale||"भाव"}" aria-label="नया बिक्री भाव"></label>
      <label class="qf"><span>📍 रैक</span><input id="rnRk" list="spcRkL" autocomplete="off" value="${E(x.rk)}" placeholder="11-3" aria-label="रैक का खाना"></label>
      ${own()?`<label class="qf"><span>खरीद ₹</span><input id="rnCost" inputmode="decimal" autocomplete="off" value="${cost>0?cost:""}" placeholder="खरीद" aria-label="खरीद भाव"></label>`:""}</div>
    <p class="spc-pv" id="rnPv">${SPC.preview(it,it.mrp,it.sale,cost)}</p>
    ${own()?`<p class="spc-kh" id="rnKh">${SPC.kh?SPC.khHTML(it):"📒 खरीद-रजिस्टर देखा जा रहा है…"}</p>`:""}
    <div class="spc-xb"><label class="spc-ph" role="button" tabindex="0">📸 ${hasPh(it)?"फोटो बदलें":"फोटो लें"}<input type="file" accept="image/*" capture="environment" data-spcph="${E(it.id)}" hidden></label>
      <button type="button" class="big spc-sv" data-spcsave="${E(it.id)}">✓ सेव करें</button></div>
    ${it.rateByName&&it.ratePrev!=null?`<small class="spc-by">✏️ ${E(it.rateByName)} ने ${RS(it.ratePrev)} → ${RS(x.sale)}${it.rateTs?" · "+(typeof fdate==="function"?fdate(tdy(new Date(it.rateTs))):"")+" "+(typeof ftime==="function"?ftime(it.rateTs):""):""}</small>`:""}</div>`}
function rowHTML(x){const it=x.it,op=SPC.openId===it.id;
  const quick=SPC.f==="nomrp"&&x.noMrp&&!op?`<div class="spc-mrp"><input inputmode="decimal" data-spcmrp="${E(it.id)}" placeholder="MRP ₹" aria-label="${E(it.short||it.name)} का MRP"><button type="button" class="chip" data-spcmrpgo="${E(it.id)}">✓</button></div>`:"";
  return `<div class="spc-r${x.over||(own()&&x.loss)?" bad":""}${op?" op":""}" data-spcrow="${E(it.id)}">
    <button type="button" class="spc-t" data-spctap="${E(it.id)}" aria-expanded="${op}" aria-label="${E(it.short||it.name)} — बदलें">
      ${typeof tileHTML==="function"?tileHTML(it):""}
      <span class="spc-m"><b>${E(SE.capNm(it.short||it.name))}</b>
        <small>${x.rk?`<i class="rk">📍${E(x.rk)}</i>`:""}MRP <strong>${x.mrp>0?RS(x.mrp):"—"}</strong> · बिक्री <strong>${x.sale>0?RS(x.sale):"—"}</strong>${own()&&x.cost>0?` · खरीद ${RS(x.cost)}`:""}</small>
        <span class="spc-tg">${tags(x)}</span></span><i class="spc-cv" aria-hidden="true">›</i></button>
    ${quick}${op?editHTML(x):""}</div>`}
const fdone=()=>{try{return myChg().length+(window.SUD&&SUD.log?SUD.log.filter(e=>e.by===(S.uid||"")&&typeof today==="function"&&tdy(new Date(e.ts))===tdy()).length:0)}catch(e){return 0}};
SPC.bodyHTML=function(){const c=SPC.counts(),L=SPC.list(SPC.f,SPC.q),G=SPC.groups(L),MAXR=220;let shown=0;
  const chips=Object.entries(F).filter(([k,[,,ow]])=>!ow||own()).map(([k,[t]])=>`<button type="button" class="chip${c[k]?"":" z"}" data-spcf="${k}" aria-pressed="${SPC.f===k}">${t} <b>${c[k]||0}</b></button>`).join("");
  const rks=G.length>1?`<div class="spc-rks" role="navigation" aria-label="रैक पर जाएँ">${G.map(g=>`<button type="button" class="chip" data-spcrk="${E(g.k||"none")}">${g.k?"📍"+E(g.k):"❔ बिना रैक"} <b>${g.L.length}</b></button>`).join("")}</div>`:"";
  const dn=fdone();
  const body=G.map(g=>{if(shown>=MAXR)return "";const rows=g.L.slice(0,Math.max(0,MAXR-shown));shown+=rows.length;
    return `<section class="spc-g" id="spcg-${E(g.k||"none")}"><h4 class="spc-gh">${g.k?`📍 रैक ${E(g.k)}`:"❔ रैक नहीं — पहले जगह लिखें"}<span>${g.L.length} सामान</span></h4>${rows.map(rowHTML).join("")}</section>`}).join("");
  return `<div class="spc-f" role="toolbar" aria-label="फ़िल्टर">${chips}</div>
    <div class="spc-top"><input class="inp spc-q" id="spcQ" placeholder="🔍 नाम / कोड / बारकोड / रैक" value="${E(SPC.q)}" autocomplete="off" aria-label="सामान खोजें">
      ${L.length?`<button type="button" class="spc-pr" data-spcprn aria-label="${L.length} सामान की 2 इंच पर्ची छापें">🖨️</button>`:""}</div>
    ${SPC.progHTML()}
    ${dn?`<div class="spc-dn">✅ आज आपने <b>${dn}</b> सुधार किए — विक्रम जी की रिपोर्ट में</div>`:""}
    ${rks}
    <datalist id="spcRkL">${SPC.cells().map(c=>`<option value="${c}">`).join("")}</datalist>
    <div class="spc-l">${L.length?body+(L.length>MAXR?`<p class="note">और ${L.length-MAXR} — ऊपर रैक चुनें या खोजें</p>`:""):`<p class="spc-empty">✅ इस फ़िल्टर में कोई सामान नहीं</p>`}</div>`};
SPC.open=function(f){if(f)SPC.f=f;const sh=document.getElementById("sheet");if(!sh)return;SPC.openId="";
  sh.innerHTML=`<div class="scrim" data-close><div class="sheet px spc" role="dialog" aria-label="भाव जाँच"><div class="grab"></div>
    <div class="sh-head"><div><h3>💲 भाव जाँच · सुधार</h3><span class="note">रैक-वार — एक रैक पर खड़े होकर सब ठीक करें</span></div><button class="x" data-close aria-label="बंद करें">✕</button></div>
    <div id="spcBody">${SPC.bodyHTML()}</div></div></div>`;
  sh.oninput=e=>{if(e.target.id==="spcQ"){SPC.q=e.target.value;SPC.openId="";const b=document.getElementById("spcBody");if(b){const pos=e.target.selectionStart;b.innerHTML=SPC.bodyHTML();const q=document.getElementById("spcQ");if(q){q.focus();try{q.setSelectionRange(pos,pos)}catch(x){}}}return}
    if(e.target.closest(".spc-x")){const it=item(SPC.openId),$i=id=>document.getElementById(id),pv=$i("rnPv");if(it&&pv)pv.innerHTML=SPC.preview(it,$i("rnMrp").value||it.mrp,$i("rnIn").value||it.sale,$i("rnCost")?$i("rnCost").value:costOf(it))}};
  sh.onkeydown=e=>{if(e.key==="Enter"&&e.target.closest(".spc-x")){e.preventDefault();const it=item(SPC.openId);if(it)SPC.saveEdit(it,{inline:1})}};
  sh.onchange=async e=>{const f=e.target.closest("[data-spcph]");if(!f||!f.files||!f.files[0])return;const it=item(f.dataset.spcph);if(!it||!window.SUD){toast("फोटो नहीं लगी");return}
    toast("📸 फोटो लग रही है…");if(await SUD.photo(it,f.files[0])){toast("📸 "+(it.short||it.name)+" की फोटो लगी");myAdd({id:it.id,name:it.short||it.name,f:"photo",o:"",v:"📸"});SPC.after(it.id)}}};
/* सेव/फोटो के बाद: पंक्ति उसी फ़िल्टर में अब भी कमी वाली है तो खुली रहे, ठीक हो गई तो हटे और अगली खुले (लगातार काम) */
SPC.after=function(id){const L=SPC.list(SPC.f,SPC.q),i=L.findIndex(x=>x.it.id===id);
  if(i<0){const was=document.querySelector(`[data-spcrow="${CSS.escape(id)}"]`);const R=[...document.querySelectorAll(".spc-l [data-spcrow]")].map(r=>r.dataset.spcrow),k=R.indexOf(id);
    const nx=k>=0&&R.slice(k+1).find(r=>L.some(x=>x.it.id===r));SPC.openId=SPC.openId===id&&nx?nx:"";if(was){was.classList.add("gone")}setTimeout(()=>{SPC.redraw();SPC.pop(id)},was?350:0)}
  else{SPC.openId="";SPC.redraw()}};
SPC.redraw=()=>{const b=document.getElementById("spcBody");if(!b)return;const sc=b.closest(".sheet"),y=sc?sc.scrollTop:0;b.innerHTML=SPC.bodyHTML();if(sc)sc.scrollTop=y;
  if(SPC.openId){const r=document.querySelector(`[data-spcrow="${CSS.escape(SPC.openId)}"]`);if(r){const bx=r.getBoundingClientRect();if(bx.bottom>innerHeight-20||bx.top<60)r.scrollIntoView({block:"center"})}}};

/* ---------- 2 इंच पर्ची: MRP भरवाने की सूची ---------- */
SPC.slipCanvas=function(L){const W=384,pad=10,lh=26,rows=L.slice(0,60);const c=document.createElement("canvas");c.width=W;c.height=110+rows.length*(lh*3+8)+40;
  const g=c.getContext("2d");g.fillStyle="#fff";g.fillRect(0,0,W,c.height);g.fillStyle="#000";g.textBaseline="top";
  const F2=(s,b)=>`${b?"700 ":""}${s}px "Mukta","Noto Sans Devanagari",sans-serif`;
  g.font=F2(26,1);g.fillText((SPC.f==="nomrp"?"MRP भरें":(F[SPC.f]||F.bad)[0].replace(/^\S+\s/,""))+" — "+L.length+" सामान",pad,10);g.font=F2(18);g.fillText((typeof fdate==="function"?fdate(tdy()):tdy())+" · विक्रम जी को लौटाएँ",pad,44);
  let y=78;g.fillRect(pad,y,W-2*pad,2);y+=8;
  rows.forEach((x,i)=>{const it=x.it,rk=typeof rkOf==="function"?rkOf(it):String(it.rack||"");
    g.font=F2(21,1);let nm=(i+1)+". "+String(it.short||it.name||"");while(g.measureText(nm).width>W-2*pad&&nm.length>4)nm=nm.slice(0,-2);g.fillText(nm,pad,y);y+=lh;
    g.font=F2(19);g.fillText((rk?"📍 "+rk+"   ":"")+"बिक्री ₹"+Math.round(x.sale*100)/100+(it.code?"   #"+it.code:""),pad,y);y+=lh;
    g.font=F2(21,1);g.fillText("MRP ₹ ____________",pad,y);y+=lh+4;g.fillRect(pad,y,W-2*pad,1);y+=4});
  g.font=F2(16);g.fillText("177 MH · भाव जाँच",pad,y+6);return c};
SPC.print=async function(){const L=SPC.list(SPC.f,SPC.q);if(!L.length){toast("इस फ़िल्टर में कोई सामान नहीं ✅");return}
  try{if(document.fonts&&document.fonts.ready)await document.fonts.ready}catch(e){}
  const cv=SPC.slipCanvas(L);
  try{if(SE.canDirect&&SE.canDirect("bill")&&SE.printer&&SE.printer.addr&&SE.printer.type!=="tspl"){await SE.rawPrint(SE.printer.addr,SE.escpos(cv),"bill");toast("🖨️ "+Math.min(60,L.length)+" सामान की पर्ची छपी");return}
    await SE.printA4("MRP भरें — "+L.length+" सामान",`<img src="${cv.toDataURL("image/png")}" style="width:58mm">`)}catch(e){toast("🖨️ पर्ची नहीं छपी — "+(e&&(e.msg||e.message)||"प्रिंटर देखें"))}};

/* ---------- MRP भरना (सिर्फ़ मालिक) ---------- */
SPC.setMrp=async function(id,v){const it=typeof item==="function"?item(id):null;if(!it)return false;/* v2: साथी भी (fixTs/fixBy के साथ) */v=Math.round(n(v)*100)/100;
  if(!(v>0)){toast("MRP लिखें");return false}if(v<n(it.sale)){toast("⚠ MRP "+RS(v)+" बिक्री भाव "+RS(it.sale)+" से कम — पहले भाव ठीक करें");return false}
  const old=n(it.mrp),now=Date.now(),by=typeof biller==="function"?biller():"";try{if(!S.demo&&S.db)await S.db.collection("items").doc(id).update({mrp:v,fixTs:now,fixBy:S.uid||"",fixByName:by});if(typeof logPrice==="function")logPrice(id,"mrp",old,v)}catch(e){toast("सेव नहीं हुआ — नेट देखें");return false}
  it.mrp=v;myAdd({id,name:it.short||it.name,f:"mrp",o:old,v});try{window.SUD&&SUD.logFix&&SUD.logFix({id,name:it.name,k:"mrp",from:old||"",to:v})}catch(e){}toast("✓ "+(it.short||it.name)+" MRP "+RS(v));return true};

document.addEventListener("click",async e=>{let b;
  if(e.target.closest("[data-spcopen]")){e.preventDefault();SPC.open();return}
  if(!e.target.closest(".spc"))return;
  if((b=e.target.closest("[data-spcf]"))){SPC.f=b.dataset.spcf;SPC.openId="";SPC.redraw();const sc=document.querySelector(".sheet.spc");if(sc)sc.scrollTop=0;b=document.querySelector(`[data-spcf="${SPC.f}"]`);if(b)b.scrollIntoView({inline:"center",block:"nearest"});return}
  if((b=e.target.closest("[data-spcrk]"))){const g=document.getElementById("spcg-"+b.dataset.spcrk);try{localStorage.setItem("se_spcrk",b.dataset.spcrk)}catch(x){}if(g)g.scrollIntoView({block:"start",behavior:"smooth"});return}
  if((b=e.target.closest("[data-spctap]"))){const id=b.dataset.spctap;SPC.openId=SPC.openId===id?"":id;SPC.redraw();if(SPC.openId)setTimeout(()=>{const x=SPC.info(item(id)),f=document.getElementById(x.noMrp?"rnMrp":!x.rk?"rnRk":"rnIn");if(f&&!(SPC.f==="nophoto"||SPC.f==="blur"))f.focus()},60);return}
  if((b=e.target.closest("[data-spcsave]"))){const it=item(b.dataset.spcsave);if(it)await SPC.saveEdit(it,{inline:1});return}
  if((b=e.target.closest("[data-spced]"))){const it=item(b.dataset.spced);if(it&&window.SR&&SR.rateSheet){SPC._back=1;SR.rateSheet(it)}return}
  if((b=e.target.closest("[data-spcmrpgo]"))){const id=b.dataset.spcmrpgo,i=document.querySelector(`[data-spcmrp="${CSS.escape(id)}"]`);if(await SPC.setMrp(id,i&&i.value)){SPC.after(id)}return}
  if(e.target.closest("[data-spcprn]")){await SPC.print();return}});
/* भाव बदलने के बाद (✏️ से) — भाव जाँच वापस खुले */
document.addEventListener("click",e=>{if(SPC._back&&e.target.closest("[data-close]"))setTimeout(()=>{if(SPC._back&&!document.querySelector(".qpop")){SPC._back=0;SPC.open()}},700)},true);

/* ---------- ✏️ एक पॉपअप में सब: MRP · बिक्री · 📍 रैक (· खरीद सिर्फ़ मालिक) — योजना भाग C, 06-12 ----------
   भाव जाँच की हर पंक्ति, रिपोर्ट "भाव बदले", बिलिंग का भाव-मोड, पुराना SR.rateSheet — सब यही खोलते हैं।
   साथी भी MRP/बिक्री/रैक बदल सकें (पहरा SPC.guard वही) · हर बदलाव priceLog (field sale/mrp/cost/rack) · साथी के फोन में "📜 आपके आज के बदलाव" (se_mychg)।
   Firestore नियम: बिक्री = {sale,rateTs,rateBy,rateByName,ratePrev} · MRP/रैक/खरीद = {mrp,rack,cost,fixTs,fixBy,fixByName} (दोनों पहले से चालू)। */
const r2=v=>Math.round(n(v)*100)/100;
const rkCode=it=>{try{return typeof rkOf==="function"?String(rkOf(it)||""):String(it.rack||"")}catch(e){return String(it.rack||"")}};
const myChg=()=>{try{const d=tdy();return JSON.parse(localStorage.getItem("se_mychg")||"[]").filter(x=>x&&x.d===d)}catch(e){return []}};
const myAdd=o=>{try{const L=myChg();L.unshift({...o,d:tdy(),ts:Date.now()});localStorage.setItem("se_mychg",JSON.stringify(L.slice(0,40)))}catch(e){}};
SPC.myChg=myChg;
const FLD={sale:"बिक्री",mrp:"MRP",cost:"खरीद",rack:"रैक"};
SPC.cells=function(){const o=[];try{if(window.SRK&&SRK.chk){SRK.chk();(SRK.RL||[]).forEach(r=>{for(let k=1;k<=r.n;k++)o.push(r.r+"-"+k)})}}catch(e){}return o};
SPC.preview=function(it,mrp,sale,cost){mrp=n(mrp);sale=n(sale);cost=own()?n(cost):0;const P=[];
  if(mrp>0)P.push("MRP "+RS(mrp));if(sale>0)P.push("बिक्री "+RS(sale));
  if(mrp>0&&sale>0){if(sale>mrp+0.009)P.push(`<b class="r">⛔ MRP से ${RS(sale-mrp)} ज़्यादा</b>`);else{const d=Math.round((mrp-sale)/mrp*100);P.push(`<b class="${d>=SPC.max()?"r":d>=10?"o":"g"}">→ ${d}% छूट</b>`)}}
  if(cost>0&&sale>0)P.push(sale<cost-0.009?`खरीद ${RS(cost)} → <b class="r">📉 घाटा</b>`:`खरीद ${RS(cost)} → <b class="g">${Math.round((sale-cost)/cost*100)}% मुनाफ़ा</b>`);
  return P.join(" · ")};
/* 📒 10-12-2026: GitHub खरीद-रजिस्टर (scripts/bahi.py → data/kharid/bhav.json) — हर जुड़े सामान का आख़िरी खरीद भाव; सिर्फ़ मालिक को */
SPC.kh=null;SPC._khP=null;
/* 🔒 14-12-2026 (विक्रम जी): बही निजी हिसाब-रिपो में — ऐप-रिपो में सिर्फ़ data/kharid/kh.vbe.json (मालिक की चाबी का ताला, scripts/kharid_lock.py)।
   SPC.khAll() = {bhav,sup} सिर्फ़ मालिक के फ़ोन पर (SBK.openChunk); साथी को कुछ नहीं। पुराना खुला bhav.json/sup.json अब ठूँठ (locked) — हो तो पीछे का रास्ता। */
const kURL=f=>(window.SPK&&SPK.url?SPK.url("data/kharid/"+f):"data/kharid/"+f)+"?h="+Math.floor(Date.now()/36e5);
const kOrg=()=>((window.SE_CONFIG||{}).org)||"mh177";
SPC.khErr="";SPC._kaP=null;
SPC.khAll=function(){if(!own())return Promise.resolve(null);if(SPC._kaP)return SPC._kaP;
  SPC._kaP=fetch(kURL("kh.vbe.json"),{cache:"no-cache"}).then(r=>r.ok?r.json():null).then(async j=>{
    if(!j||j.t!=="vbe-kh"||j.org!==kOrg()||!window.SBK||!SBK.openChunk)return null;
    try{const J=await SBK.openChunk(j);SPC.khErr="";if(J&&typeof J==="object"){SPC._lp=J.lp||{};SPC._ppc=J.ppc||{};return J}return null}catch(e){SPC.khErr=String((e&&e.message)||e);return null}})
    .catch(()=>{SPC._kaP=null;return null});return SPC._kaP};
/* 🗂️ पुरानी पहचान-सूची का ख़रीद भाव (lastPur) अब ताले में "lp" — सिर्फ़ मालिक; SPC.lp(x) = वादा, SPC.lpNow(x) = अभी याद में हो तो */
SPC._lp=null;SPC.lp=function(x){if(!own()||!x)return Promise.resolve(0);return SPC.khAll().then(J=>{SPC._lp=(J&&J.lp)||{};return +(SPC._lp[x.id]||x.lastPur||0)}).catch(()=>+(x.lastPur||0))};
SPC.lpNow=x=>own()&&x?+((SPC._lp||{})[x.id]||x.lastPur||0):0;
/* 🔒 14-12: भैरव — 177 का खरीद भाव (पहचान-सूची का pc) अब ताले में "ppc"; SPC.ppcNow(id) सिर्फ़ मालिक, अभी याद में हो तो */
SPC._ppc=null;SPC.ppcNow=id=>own()&&id?+((SPC._ppc||{})[id]||0):0;
SPC.khPlain=f=>fetch(kURL(f),{cache:"no-cache"}).then(r=>r.ok?r.json():null).catch(()=>null);
SPC.khLoad=function(){if(SPC.kh)return Promise.resolve(SPC.kh);if(SPC._khP)return SPC._khP;
  SPC._khP=SPC.khAll().then(J=>J&&J.bhav&&J.bhav._org===kOrg()&&J.bhav.items?J.bhav:SPC.khPlain("bhav.json"))
    .then(j=>{SPC.kh=j&&j._org===kOrg()&&j.items?j:{items:{}};return SPC.kh}).catch(()=>{SPC._khP=null;return {items:{}}});return SPC._khP};
SPC.khOf=it=>it&&SPC.kh&&SPC.kh.items?SPC.kh.items[it.id]||null:null;
/* 📋 14-12: सामान-पत्री (se-patri.js = SPT) — भाव का इतिहास, सस्ता सप्लायर, बिक्री, कब मँगाना; सिर्फ़ मालिक */
const ptB=()=>window.SPT&&own()?` <button type="button" class="spc-khb" data-sptopen>📋 सामान-पत्री</button>`:"";
SPC.khHTML=function(it){const k=SPC.khOf(it);if(!k)return `<span class="spc-khn">📒 खरीद-रजिस्टर में इसका बिल नहीं जुड़ा</span>${ptB()}`;
  const dd=String(k.d||"").split("-").reverse().join("-");
  return `📒 आख़िरी खरीद <b>${RS(k.c)}</b> · ${E(k.s||"")} · ${E(dd)}${k.p?` <small>(पहले ${RS(k.p)} ${k.c>k.p?"▲":"▼"})</small>`:""} <button type="button" class="spc-khb" data-khfill="${k.c}">खरीद में भरें</button>${ptB()}`};
SPC.editPop=function(it){if(!it)return;if(it.sx){if(window.SSX&&SSX.ratePop)SSX.ratePop(it);return}if(it.virtual)return;
  const sh=document.getElementById("sheet");if(!sh)return;const u=(typeof UNITS!=="undefined"&&UNITS[it.unit])||it.unit||"";const rk=rkCode(it),cost=costOf(it);
  const hd=document.querySelector("header"),top=hd?Math.max(8,Math.round(hd.getBoundingClientRect().bottom)+6):60;const mine=own()?[]:myChg();
  sh.innerHTML=`<div class="qscrim" data-close></div><div class="qpop spc-ep" style="top:${top}px" role="dialog" aria-label="${E(it.name)} — MRP, भाव, रैक">
    <div class="qh">${typeof tileHTML==="function"?tileHTML(it):""}<div class="qn"><b>✏️ ${E(it.short||it.name)}</b><span>${it.code?"#"+E(it.code)+" · ":""}अभी ${RS(n(it.sale))}/${E(u)}${n(it.mrp)>0?" · MRP "+RS(n(it.mrp)):""}${rk?" · 📍"+E(rk):""}</span></div><button class="x" data-close aria-label="बंद करें">✕</button></div>
    <div class="spc-eg${own()?" own":""}">
      <label class="qf"><span>MRP ₹</span><input id="rnMrp" inputmode="decimal" autocomplete="off" value="${n(it.mrp)>0?n(it.mrp):""}" placeholder="MRP" aria-label="MRP"></label>
      <label class="qf"><span>बिक्री ₹</span><input id="rnIn" inputmode="decimal" autocomplete="off" placeholder="${n(it.sale)}" aria-label="नया बिक्री भाव"></label>
      <label class="qf"><span>📍 रैक</span><input id="rnRk" list="spcRkL" autocomplete="off" value="${E(rk)}" placeholder="11-3" aria-label="रैक का खाना"></label>
      ${own()?`<label class="qf"><span>खरीद ₹</span><input id="rnCost" inputmode="decimal" autocomplete="off" value="${cost>0?cost:""}" placeholder="खरीद" aria-label="खरीद भाव"></label>`:""}
    </div><datalist id="spcRkL">${SPC.cells().map(c=>`<option value="${c}">`).join("")}</datalist>
    <p class="spc-pv" id="rnPv">${SPC.preview(it,it.mrp,it.sale,cost)}</p>
    ${own()?`<p class="spc-kh" id="rnKh">${SPC.kh?SPC.khHTML(it):"📒 खरीद-रजिस्टर देखा जा रहा है…"}</p>`:""}
    <button class="big" data-rnsave>✓ बदलें</button>
    ${own()?"":`<p class="note" style="margin:0;text-align:center">आपके नाम से विक्रम जी की रिपोर्ट में जाएगा</p>`}
    ${mine.length?`<details class="spc-my"><summary>📜 आपके आज के बदलाव (${mine.length})</summary>${mine.slice(0,10).map(x=>`<div>${E(x.name)} · ${FLD[x.f]||x.f} ${x.f==="rack"?E(x.o||"—"):RS(x.o)} → <b>${x.f==="rack"?E(x.v):RS(x.v)}</b> <small>${typeof ftime==="function"?ftime(x.ts):""}</small></div>`).join("")}</details>`:""}</div>`;
  const $i=id=>document.getElementById(id);
  sh.oninput=()=>{const pv=$i("rnPv");if(pv)pv.innerHTML=SPC.preview(it,$i("rnMrp").value||it.mrp,$i("rnIn").value||it.sale,$i("rnCost")?$i("rnCost").value:cost)};
  sh.onkeydown=e=>{if(e.key==="Enter"){e.preventDefault();SPC.saveEdit(it)}};
  sh.onclick=e=>{if(e.target.matches("[data-close]")){if(typeof closeSheet==="function")closeSheet();return}if(e.target.closest("[data-rnsave]"))SPC.saveEdit(it);
    if(e.target.closest("[data-sptopen]")&&window.SPT){SPT.open(it);return}
    const kf=e.target.closest("[data-khfill]");if(kf&&$i("rnCost")){$i("rnCost").value=kf.dataset.khfill;sh.oninput()}};
  if(own()&&!SPC.kh)SPC.khLoad().then(()=>{const k=$i("rnKh");if(k)k.innerHTML=SPC.khHTML(it)});
  setTimeout(()=>{const f=$i("rnIn");if(f)f.focus()},50)};
let SURE2="";
SPC.saveEdit=async function(it,opt){opt=opt||{};const $i=id=>document.getElementById(id);if(!$i("rnIn"))return;
  const ov={sale:n(it.sale),mrp:n(it.mrp),cost:costOf(it),rack:rkCode(it)};
  const sale=$i("rnIn").value.trim()?r2($i("rnIn").value):ov.sale,mrp=$i("rnMrp").value.trim()?r2($i("rnMrp").value):ov.mrp,
    rack=window.SRK&&SRK.canon?SRK.canon($i("rnRk").value):String($i("rnRk").value||"").trim().toUpperCase(),cost=$i("rnCost")&&$i("rnCost").value.trim()?r2($i("rnCost").value):ov.cost;
  const ch={};if(sale>0&&Math.abs(sale-ov.sale)>0.004)ch.sale=sale;if(mrp>0&&Math.abs(mrp-ov.mrp)>0.004)ch.mrp=mrp;if(rack!==ov.rack&&(rack||ov.rack))ch.rack=rack;if(own()&&cost>0&&Math.abs(cost-ov.cost)>0.004)ch.cost=cost;
  const bad=m=>{try{beep(false)}catch(x){}toast(m);return false};
  if(!Object.keys(ch).length){if(opt.inline){SPC.openId="";SPC.redraw()}else if(typeof closeSheet==="function")closeSheet();return true}
  if(ch.rack&&window.SRK&&SRK.parse){const p=SRK.parse(ch.rack);if(!p||!p.known)return bad("📍 "+ch.rack+" — ऐसा खाना नहीं है (जैसे 11-3)")}
  /* MRP बदले और बिक्री उससे ऊपर रह जाए → ⚖ 11-12 शाम: रोक नहीं, सिर्फ़ चेतावनी + रिपोर्ट */
  let gw="";if(mrp>0&&sale>mrp+0.009&&!ch.sale){gw="बिक्री "+RS(sale)+" नए MRP "+RS(mrp)+" से ज़्यादा";try{if(window.SB&&SB.warnBar)SB.warnBar("💲 "+gw+(own()?"":" — विक्रम जी को रिपोर्ट जाएगी"))}catch(e){}if(own())gw=""}
  if(ch.sale){const g=SPC.guard({...it,mrp,cost:own()?cost:it.cost},sale);gw=g.warn||gw;
    if(ov.sale>0&&(sale>ov.sale*3||sale<ov.sale/3)&&SURE2!==it.id+":"+sale){SURE2=it.id+":"+sale;return bad("⚠️ "+RS(ov.sale)+" → "+RS(sale)+" बहुत बड़ा बदलाव है — सही है तो दोबारा दबाएँ")}}
  SURE2="";const now=Date.now(),by=typeof biller==="function"?biller():"",uid=(S.uid||"");
  const log=(f,o,v)=>({itemId:it.id,name:it.name,field:f,old:o,new:v,ts:now,by:uid,byName:by});const logs=Object.keys(ch).map(f=>log(f,ov[f],ch[f]));if(gw){const lg=logs.find(x=>x.field==="sale")||logs.find(x=>x.field==="mrp");if(lg)lg.w=gw}
  try{if(!S.demo&&S.db){const ref=S.db.collection("items").doc(it.id);
      if(ch.sale)await ref.update({sale:ch.sale,rateTs:now,rateBy:uid,rateByName:by,ratePrev:ov.sale});
      const fx={};["mrp","rack","cost"].forEach(f=>{if(f in ch)fx[f]=ch[f]});if(Object.keys(fx).length)await ref.update({...fx,fixTs:now,fixBy:uid,fixByName:by});
      for(let i=0;i<logs.length;i++)await S.db.collection("priceLog").doc("r"+(now+i).toString(36)+(i?"x"+i:"")).set(logs[i])}
  }catch(e){return bad("सेव नहीं हुआ — नेट देखें "+(e&&e.code||""))}
  if(ch.sale){it.sale=ch.sale;it.rateTs=now;it.rateByName=by;it.ratePrev=ov.sale;
    try{const rp=L=>(L||[]).forEach(l=>{if(l.id===it.id&&!l.changed&&!l.free&&!l.pcs&&S.mode!=="inst"){l.rate=ch.sale;l.board=ch.sale;l.amt=r2(n(l.qty)*ch.sale)}});rp(S.cart);(S.bt||[]).forEach(b=>{if(b.cart!==S.cart&&b.mode!=="inst")rp(b.cart)});if(typeof syncTab==="function")syncTab()}catch(x){}}
  ["mrp","rack","cost"].forEach(f=>{if(f in ch)it[f]=ch[f]});if(own()&&S.priceLog)S.priceLog=logs.concat(S.priceLog).slice(0,200);
  logs.forEach(l=>myAdd({id:it.id,name:it.short||it.name,f:l.field,o:l.old,v:l.new}));
  const wasNoMrp=!(ov.mrp>0)&&ch.mrp;
  /* v2: MRP/रैक/खरीद "🛠️ आज के सुधार" रिपोर्ट में भी (भाव पहले से "भाव बदले" में) */
  try{if(window.SUD&&SUD.logFix)logs.filter(l=>l.field!=="sale").forEach(l=>SUD.logFix({id:it.id,name:it.name,k:l.field,from:l.old||"",to:l.new}))}catch(x){}
  if(opt.inline){try{refreshAfterCart()}catch(x){}toast("✓ "+(it.short||it.name)+": "+logs.map(l=>FLD[l.field]+" "+(l.field==="rack"?(l.old||"—")+" → "+l.new:RS(l.old)+" → "+RS(l.new))).join(" · "));SPC.after(it.id);SPC.last={id:it.id,ch,logs};return true}
  if(typeof closeSheet==="function")closeSheet();try{refreshAfterCart()}catch(x){}
  toast("✏️ "+(it.short||it.name)+": "+logs.map(l=>FLD[l.field]+" "+(l.field==="rack"?(l.old||"—")+" → "+l.new:RS(l.old)+" → "+RS(l.new))).join(" · "));
  if(SPC._back){SPC._back=0;SPC.open();if(wasNoMrp)SPC.pop(it.id)}
  SPC.last={id:it.id,ch,logs};return true};
/* "MRP नहीं" से हटते ही हरा ✓ उछाल */
SPC.pop=function(id){const b=document.getElementById("spcBody");if(!b)return;const d=document.createElement("div");d.className="spc-ok";d.textContent="✓ MRP भरा — सूची से हटा";b.prepend(d);setTimeout(()=>d.remove(),1400)};
/* ---------- E1: सेटिंग → 💲 भाव जाँच → छूट की सीमा (settings.pcMax, 5-80%, पहले से 20) ---------- */
SPC.settingsHTML=function(){if(!own())return "";const v=SPC.max();return `<div class="card2" id="spcSet"><h3 style="margin:0 0 4px">💲 भाव जाँच</h3>
  <p class="note" style="margin:0 0 8px">MRP से इतने % से ज़्यादा छूट पर साथी को दोबारा दबाना पड़ेगा, भाव जाँच में "⚠ गड़बड़" और आपकी रिपोर्ट में लाल। अभी: <b>${v}%</b></p>
  <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">${[10,15,20,25,30].map(x=>`<button type="button" class="chip" data-spcmax="${x}" aria-pressed="${v===x}">${x}%</button>`).join("")}
  <input class="inp" id="spcMaxIn" inputmode="numeric" style="width:76px" placeholder="%" aria-label="छूट की सीमा %"><button type="button" class="chip" data-spcmax="in">✓</button></div></div>`};
SPC.setMax=async function(v){v=Math.round(n(v));if(!(v>=5&&v<=80)){toast("5 से 80 के बीच % लिखें");return false}
  S.settings=S.settings||{};S.settings.pcMax=v;if(typeof saveSetting==="function")await saveSetting({pcMax:v});const c=document.getElementById("spcSet");if(c)c.outerHTML=SPC.settingsHTML();return true};
document.addEventListener("click",e=>{const b=e.target.closest("[data-spcmax]");if(!b||!own())return;const v=b.dataset.spcmax==="in"?(document.getElementById("spcMaxIn")||{}).value:b.dataset.spcmax;SPC.setMax(v)});
if(window.SR){SR._rateSheetOld=SR.rateSheet;SR.rateSheet=function(it){return SPC.editPop(it)}}
const css=document.createElement("style");css.textContent=`
.spc-ep .spc-eg{display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;margin:2px 0 4px}.spc-ep .spc-eg.own{grid-template-columns:1fr 1fr}
.spc-ep .spc-eg .qf{display:flex;flex-direction:column;align-items:stretch;gap:2px;padding:6px 8px;border:1.5px solid var(--line,#ddd);border-radius:12px;background:var(--surface,#fff);min-width:0}
.spc-ep .spc-eg .qf span{font-size:12px;font-weight:800;color:var(--muted)}.spc-ep .spc-eg input{width:100%;min-width:0;border:0;outline:0;background:transparent;color:var(--ink);font:800 19px inherit;padding:2px 0}
.spc-ep .spc-eg .qf:focus-within{border-color:var(--haldi,#f59e0b)}
.spc-kh{margin:0 0 8px;padding:7px 9px;border-radius:10px;background:var(--surface2,#f3f4ff);font-size:13px;line-height:1.5;color:var(--ink)}.spc-kh small,.spc-khn{color:var(--muted)}.spc-khb{margin-left:6px;min-height:38px;padding:0 10px;border-radius:9px;border:1.5px solid var(--accent,#4338ca);background:transparent;color:var(--accent,#4338ca);font-weight:800;font-size:12.5px}
.spc-pv{margin:2px 0 6px;font-size:13px;line-height:1.4;color:var(--muted)}.spc-pv b.r{color:#dc2626}.spc-pv b.o{color:#c2410c}.spc-pv b.g{color:#15803d}
.spc-my{font-size:12.5px;margin-top:4px}.spc-my summary{cursor:pointer;font-weight:700;color:#7c3aed}.spc-my div{padding:3px 0;border-top:1px solid var(--line,#eee)}.spc-my small{color:var(--muted)}
.spc-ok{background:#16a34a;color:#fff;font-weight:800;border-radius:12px;padding:8px 12px;margin:0 0 8px;text-align:center;animation:spcB .5s}
@keyframes spcB{0%{transform:scale(.7);opacity:0}60%{transform:scale(1.06)}100%{transform:scale(1);opacity:1}}
.spc-chip{font-weight:700}.spc-chip b{display:inline-block;min-width:20px;padding:0 6px;border-radius:99px;background:#dc2626;color:#fff;font-size:12px;margin-left:3px}
.spc-f{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 8px}.spc-f .chip{padding:6px 10px;font-size:13px}.spc-f .chip b{opacity:.75;margin-left:2px}
.spc-q{margin:0 0 8px}.spc-l{display:grid;gap:7px;padding-bottom:10px}
.spc-r{display:grid;grid-template-columns:58px 1fr 44px;gap:9px;align-items:start;border:1.5px solid var(--line,#e5e7eb);border-radius:14px;padding:7px;background:var(--card,#fff)}
.spc-r.bad{border-color:#dc2626;background:#fff5f5}.spc-r .tile{width:58px;border-radius:11px;aspect-ratio:1/1!important}
.spc-m{display:grid;gap:3px;min-width:0}.spc-m b{font-size:14.5px;line-height:1.2}.spc-m small{font-size:12px;color:var(--muted)}.spc-m small strong{color:var(--ink)}
.spc-m em{justify-self:start;font-style:normal;font-size:12px;font-weight:800;padding:2px 8px;border-radius:99px}
.spc-m em.r{background:#fee2e2;color:#b91c1c}.spc-m em.o{background:#ffedd5;color:#c2410c}.spc-m em.y{background:#fef9c3;color:#854d0e}.spc-m em.g{background:#dcfce7;color:#15803d}.spc-m em.n{background:#e5e7eb;color:#374151}
.spc-by{color:#7c3aed!important}.spc-ed{border:0;border-radius:12px;height:44px;font-size:19px;background:var(--chip-bg,#eef2ff)}
.spc-mrp{display:flex;gap:6px;margin-top:3px}.spc-mrp input{width:96px;padding:7px 8px;border-radius:10px;border:1px solid var(--line,#ddd);font-size:16px;background:var(--card,#fff);color:var(--ink)}
/* ---- v2 (06-12 शाम): रैक-वार, iPhone जैसी सूची ---- */
.sheet.spc{padding-top:6px}
.spc-prog{margin:0 0 6px;border:1px solid var(--line,#e5e7eb);border-radius:14px;background:var(--surface,#fff);padding:0 10px}
.spc-prog summary{cursor:pointer;font-size:13.5px;font-weight:800;padding:8px 0;list-style:none;min-height:24px}.spc-prog summary::-webkit-details-marker{display:none}
.spc-prog summary::after{content:" ▾";color:var(--muted)}.spc-prog[open] summary::after{content:" ▴"}
.spc-pbs{display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px;margin:0 0 6px}
.spc-pb{display:grid;grid-template-columns:1fr auto;gap:2px 4px;align-items:center;min-width:0;padding:6px 8px;border:1.5px solid var(--line,#e5e7eb);border-radius:12px;background:var(--surface,#fff);color:var(--ink);font:inherit;text-align:left;cursor:pointer}
.spc-pb span{font-size:12px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.spc-pb b{font-size:15px}
.spc-pb i{grid-column:1/-1;display:block;height:6px;border-radius:99px;background:var(--line,#e5e7eb);overflow:hidden}.spc-pb i s{display:block;height:100%;border-radius:99px;background:currentColor}
.spc-pb small{grid-column:1/-1;font-size:11px;color:var(--muted)}
.spc-pb.g i s,.spc-rb.g i s{background:#16a34a}.spc-pb.y i s,.spc-rb.y i s{background:#f59e0b}.spc-pb.r i s,.spc-rb.r i s{background:#dc2626}
.spc-pn{font-size:11.5px;color:var(--muted);margin:2px 0 4px}
.spc-prk{display:flex;gap:4px;overflow-x:auto;scrollbar-width:none;padding:0 0 8px}.spc-prk::-webkit-scrollbar{display:none}
.spc-rb{flex:none;display:flex;flex-direction:column;align-items:center;gap:2px;width:24px}.spc-rb i{display:flex;align-items:flex-end;width:14px;height:40px;border-radius:5px;background:var(--line,#e5e7eb);overflow:hidden}
.spc-rb i s{display:block;width:100%}.spc-rb small{font-size:11px;font-weight:800;color:var(--muted)}
.spc .spc-f{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;margin:2px 0 6px;padding:2px 0;scroll-snap-type:x proximity}.spc .spc-f::-webkit-scrollbar{display:none}
.spc .spc-f .chip{flex:none;white-space:nowrap;min-height:38px;scroll-snap-align:start}.spc .spc-f .chip.z{opacity:.5}
.spc .spc-f .chip[aria-pressed="true"]{background:var(--haldi,#f59e0b);color:var(--haldi-ink,#1c1300);border-color:transparent;opacity:1}
.spc-top{display:flex;gap:6px;align-items:center;margin:0 0 6px}.spc-top .spc-q{flex:1;margin:0;min-width:0}
.spc-pr{flex:none;width:46px;height:46px;border-radius:14px;border:1.5px solid var(--line,#e5e7eb);background:var(--surface,#fff);font-size:20px;cursor:pointer}
.spc-dn{font-size:13px;font-weight:700;color:#15803d;background:#dcfce7;border-radius:12px;padding:6px 10px;margin:0 0 6px}
.spc-rks{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;margin:0 0 6px;padding:0}.spc-rks::-webkit-scrollbar{display:none}
.spc-rks .chip{flex:none;min-height:36px;font-size:13px;padding:4px 10px}.spc-rks .chip b{opacity:.7;margin-left:2px}
.spc .spc-l{display:block;gap:0;padding-bottom:12px}
.spc-g{margin:0 0 10px;border-radius:18px;background:var(--surface,#fff);border:1px solid var(--line,#e5e7eb);overflow:clip}
.spc-gh{position:sticky;top:0;z-index:2;display:flex;justify-content:space-between;align-items:center;margin:0;padding:8px 12px;font-size:14.5px;font-weight:900;
  background:color-mix(in srgb,var(--surface2,#f2f2f5) 88%,transparent);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);border-bottom:1px solid var(--line,#e5e7eb)}
.spc-gh span{font-size:12px;font-weight:700;color:var(--muted)}
.spc .spc-r{display:block;border:0;border-radius:0;padding:0;background:transparent;border-bottom:1px solid var(--line,#eceef1);transition:opacity .3s,transform .3s}
.spc .spc-r:last-child{border-bottom:0}.spc .spc-r.gone{opacity:0;transform:translateX(40px)}
.spc .spc-r.bad{background:color-mix(in srgb,#dc2626 6%,transparent)}.spc .spc-r.op{background:color-mix(in srgb,var(--haldi,#f59e0b) 9%,transparent)}
.spc-t{display:grid;grid-template-columns:64px 1fr 18px;gap:10px;align-items:center;width:100%;min-height:76px;padding:7px 10px;border:0;background:transparent;color:var(--ink);text-align:left;cursor:pointer;font:inherit}
.spc-t .tile{width:64px;height:64px;border-radius:14px;aspect-ratio:1/1!important;margin:0;pointer-events:none}
.spc-t .spc-m{gap:2px}.spc-t .spc-m b{font-size:14.5px;line-height:1.22;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.spc-t .spc-m small{font-size:12.5px}.spc-t .rk{font-style:normal;font-weight:800;color:var(--ink);margin-right:6px}
.spc-tg{display:flex;flex-wrap:wrap;gap:4px}.spc-tg em{font-style:normal;font-size:11.5px;font-weight:800;padding:1px 7px;border-radius:99px}
.spc-tg em.r{background:#fee2e2;color:#b91c1c}.spc-tg em.o{background:#ffedd5;color:#c2410c}.spc-tg em.y{background:#fef9c3;color:#854d0e}.spc-tg em.g{background:#dcfce7;color:#15803d}.spc-tg em.n{background:#e5e7eb;color:#374151}.spc-tg em.b{background:#e0e7ff;color:#3730a3}
.spc-cv{font-style:normal;font-size:24px;color:var(--muted);transition:transform .2s}.spc-r.op .spc-cv{transform:rotate(90deg)}
.spc .spc-mrp{margin:-4px 10px 8px 84px}.spc .spc-mrp input{flex:1;min-width:0;width:auto;background:var(--surface,#fff);color:var(--ink)}.spc .spc-mrp .chip{min-width:52px;font-size:17px}
.spc-x{padding:0 10px 10px}.spc-x .spc-eg{display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px}.spc-x .spc-eg.own{grid-template-columns:1fr 1fr}
.spc-x .qf{display:flex;flex-direction:column;gap:2px;padding:6px 8px;border:1.5px solid var(--line,#ddd);border-radius:12px;background:var(--surface,#fff);min-width:0}
.spc-x .qf span{font-size:12px;font-weight:800;color:var(--muted)}.spc-x .qf input{width:100%;min-width:0;border:0;outline:0;background:transparent;color:var(--ink);font:800 19px inherit;padding:2px 0}
.spc-x .qf:focus-within{border-color:var(--haldi,#f59e0b)}
.spc-xb{display:grid;grid-template-columns:auto 1fr;gap:8px}.spc-ph{display:flex;align-items:center;justify-content:center;min-height:48px;padding:0 12px;border-radius:14px;border:1.5px dashed var(--line,#cbd5e1);font-weight:800;font-size:14px;cursor:pointer;background:var(--surface,#fff)}
.spc-xb .spc-sv{margin:0;min-height:48px}
.spc-empty{text-align:center;margin:30px 0;font-weight:700;color:#15803d}
html[data-theme="dark"] .spc-dn{background:color-mix(in srgb,#16a34a 22%,var(--surface));color:#86efac}
html[data-theme="dark"] .spc-tg em.r{background:#7f1d1d;color:#fecaca}html[data-theme="dark"] .spc-tg em.o{background:#7c2d12;color:#fed7aa}html[data-theme="dark"] .spc-tg em.y{background:#713f12;color:#fef08a}
html[data-theme="dark"] .spc-tg em.g{background:#14532d;color:#bbf7d0}html[data-theme="dark"] .spc-tg em.n{background:#374151;color:#e5e7eb}html[data-theme="dark"] .spc-tg em.b{background:#312e81;color:#c7d2fe}
html[data-theme="dark"] body .spc .spc-r{background:transparent!important}html[data-theme="dark"] body .spc .spc-r.bad{background:color-mix(in srgb,#dc2626 12%,transparent)!important}
html[data-theme="dark"] body .spc .spc-r.op{background:color-mix(in srgb,#f59e0b 12%,transparent)!important}
@media (prefers-reduced-motion:reduce){.spc .spc-r,.spc-cv{transition:none}}`;
document.head.appendChild(css);
})();
