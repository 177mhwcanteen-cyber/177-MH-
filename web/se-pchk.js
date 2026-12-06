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
SPC.info=function(it){const mrp=n(it.mrp),sale=n(it.sale),cost=costOf(it);
  const disc=mrp>0&&sale>0?Math.round((mrp-sale)/mrp*1000)/10:null;
  const loose=it.unit==="kg"||NOMRP_CAT.has(typeof mcat==="function"?mcat(it):it.cat);
  return {it,mrp,sale,cost,disc,over:mrp>0&&sale>mrp+0.009,loss:cost>0&&sale>0&&sale<cost-0.009,noMrp:!(mrp>0)&&!loose&&sale>0,
    margin:cost>0&&sale>0?Math.round((sale-cost)/cost*1000)/10:null,chToday:!!it.rateTs&&tdy()===tdy(new Date(it.rateTs))}};
SPC.all=()=>(S.items||[]).filter(i=>!i.virtual&&i.active!==false&&n(i.sale)>0).map(SPC.info);
const F={
  bad:["⚠ सब गड़बड़",x=>x.over||(x.disc!=null&&x.disc>=SPC.max())||(own()&&x.loss)],
  over:["⛔ MRP से ज़्यादा",x=>x.over],
  d10:["छूट 10%+",x=>x.disc!=null&&x.disc>=10],d20:["छूट 20%+",x=>x.disc!=null&&x.disc>=20],d50:["छूट 50%+",x=>x.disc!=null&&x.disc>=50],
  loss:["📉 खरीद से कम",x=>x.loss,1],
  nomrp:["❓ MRP नहीं",x=>x.noMrp],
  today:["✏️ आज भाव बदले",x=>x.chToday]};
SPC.counts=()=>{const A=SPC.all(),o={};Object.entries(F).forEach(([k,[,fn,ow]])=>{if(!ow||own())o[k]=A.filter(fn).length});return o};
SPC.list=function(f,q){const fn=(F[f]||F.bad)[1];q=String(q||"").trim().toLowerCase();
  return SPC.all().filter(fn).filter(x=>!q||((x.it.name||"")+" "+(x.it.hi||"")+" "+(x.it.alias||"")+" "+(x.it.code||"")+" "+(x.it.barcode||"")).toLowerCase().includes(q))
    .sort((a,b)=>(b.over-a.over)||(own()?(b.loss-a.loss):0)||((b.disc||0)-(a.disc||0))||String(a.it.name).localeCompare(String(b.it.name)))};
SPC.badCount=()=>{try{return SPC.counts().bad||0}catch(e){return 0}};

/* ---------- पहरा: भाव लगाने से पहले ---------- */
let SURE="";
SPC.guard=function(it,v){if(!it||!(v>0))return {ok:true};const mrp=n(it.mrp),cost=costOf(it),key=it.id+":"+v;
  if(mrp>0&&v>mrp+0.009)return {ok:false,msg:"⛔ MRP "+RS(mrp)+" से ज़्यादा भाव नहीं लग सकता"};
  if(cost>0&&v<cost-0.009){if(!own())return {ok:false,msg:"📉 इस भाव पर दुकान को घाटा है — यह भाव विक्रम जी से ही बदलवाएँ"};
    if(SURE!==key){SURE=key;return {ok:false,msg:"📉 खरीद "+RS(cost)+" से कम ("+RS(v)+") — सच में यही भाव है तो दोबारा दबाएँ"}}}
  else if(mrp>0&&!own()){const d=(mrp-v)/mrp*100;if(d>=SPC.max()&&SURE!==key){SURE=key;return {ok:false,msg:"⚠ MRP "+RS(mrp)+" से "+Math.round(d)+"% छूट — सही है तो दोबारा दबाएँ (विक्रम जी की रिपोर्ट में जाएगा)"}}}
  SURE="";return {ok:true}};

/* ---------- शीट ---------- */
SPC.chipHTML=()=>{const c=SPC.badCount();return `<button type="button" class="chip spc-chip${c?" bad":""}" data-spcopen>💲 भाव जाँच${c?` <b>${c}</b>`:""}</button>`};
const pill=x=>x.over?`<em class="r">⛔ MRP से ${RS(x.sale-x.mrp)} ज़्यादा</em>`:x.disc!=null&&x.disc>0.05?`<em class="${x.disc>=50?"r":x.disc>=20?"o":x.disc>=10?"y":"g"}">${x.disc}% छूट</em>`:x.mrp>0?`<em class="g">MRP पर</em>`:`<em class="n">MRP नहीं</em>`;
function rowHTML(x){const it=x.it,rk=typeof rkOf==="function"?rkOf(it):String(it.rack||"");
  const by=it.rateByName&&it.ratePrev!=null?`<small class="spc-by">✏️ ${E(it.rateByName)} ने ${RS(it.ratePrev)} → ${RS(x.sale)}${it.rateTs?" · "+(typeof fdate==="function"?fdate(tdy(new Date(it.rateTs))):"")+" "+(typeof ftime==="function"?ftime(it.rateTs):""):""}</small>`:"";
  return `<div class="spc-r${x.over||(own()&&x.loss)?" bad":""}" data-spcrow="${E(it.id)}">${typeof tileHTML==="function"?tileHTML(it):""}
    <div class="spc-m"><b>${E(it.short||it.name)}</b><small>${rk?"📍"+E(rk)+" · ":""}${it.code?"#"+E(it.code)+" · ":""}MRP <strong>${x.mrp>0?RS(x.mrp):"—"}</strong> · बिक्री <strong>${RS(x.sale)}</strong></small>
      ${own()&&x.cost>0?`<small>खरीद ${RS(x.cost)} · मुनाफ़ा <strong style="color:${x.loss?"#dc2626":"#15803d"}">${x.margin}%</strong>${x.loss?" · 📉 घाटा":""}</small>`:""}${pill(x)}${by}
      ${x.noMrp&&own()?`<div class="spc-mrp"><input inputmode="decimal" data-spcmrp="${E(it.id)}" placeholder="MRP ₹" aria-label="MRP"><button type="button" class="chip" data-spcmrpgo="${E(it.id)}">✓ MRP</button></div>`:""}</div>
    <button type="button" class="spc-ed" data-spced="${E(it.id)}" aria-label="भाव बदलें">✏️</button></div>`}
SPC.bodyHTML=function(){const c=SPC.counts(),L=SPC.list(SPC.f,SPC.q);
  return `<div class="spc-f">${Object.entries(F).filter(([k,[,,ow]])=>!ow||own()).map(([k,[t]])=>`<button type="button" class="chip" data-spcf="${k}" aria-pressed="${SPC.f===k}">${t} <b>${c[k]||0}</b></button>`).join("")}</div>
    <input class="inp spc-q" id="spcQ" placeholder="🔍 नाम / कोड / बारकोड" value="${E(SPC.q)}" autocomplete="off" aria-label="सामान खोजें">
    ${SPC.f==="nomrp"&&L.length?`<button type="button" class="big ghost" data-spcprn>🖨️ ${L.length} सामान की 2 इंच पर्ची छापें (नाम · रैक · बिक्री · MRP लिखने की जगह)</button>`:""}
    ${SPC.f==="bad"?`<p class="note" style="margin:4px 0">MRP से ज़्यादा, ${SPC.max()}%+ छूट${own()?", खरीद से कम":""} — ऊपर से ठीक करते जाएँ। ✏️ = नया भाव।</p>`:""}
    <div class="spc-l">${L.length?L.slice(0,150).map(rowHTML).join("")+(L.length>150?`<p class="note">और ${L.length-150} — खोज से छाँटें</p>`:""):`<p class="note" style="text-align:center;margin:18px 0">✅ इस फ़िल्टर में कोई सामान नहीं</p>`}</div>`};
SPC.open=function(f){if(f)SPC.f=f;const sh=document.getElementById("sheet");if(!sh)return;
  sh.innerHTML=`<div class="scrim" data-close><div class="sheet spc" role="dialog" aria-label="भाव जाँच"><div class="grab"></div>
    <div class="sh-head"><div><h3>💲 भाव जाँच</h3><span class="note">MRP, छूट${own()?", खरीद":""} — सब एक जगह</span></div><button class="x" data-close aria-label="बंद करें">✕</button></div>
    <div id="spcBody">${SPC.bodyHTML()}</div></div></div>`;
  sh.oninput=e=>{if(e.target.id==="spcQ"){SPC.q=e.target.value;const l=document.querySelector(".spc-l"),b=document.getElementById("spcBody");if(b){const pos=e.target.selectionStart;b.innerHTML=SPC.bodyHTML();const q=document.getElementById("spcQ");if(q){q.focus();try{q.setSelectionRange(pos,pos)}catch(x){}}}}}};
SPC.redraw=()=>{const b=document.getElementById("spcBody");if(b)b.innerHTML=SPC.bodyHTML()};

/* ---------- 2 इंच पर्ची: MRP भरवाने की सूची ---------- */
SPC.slipCanvas=function(L){const W=384,pad=10,lh=26,rows=L.slice(0,60);const c=document.createElement("canvas");c.width=W;c.height=110+rows.length*(lh*3+8)+40;
  const g=c.getContext("2d");g.fillStyle="#fff";g.fillRect(0,0,W,c.height);g.fillStyle="#000";g.textBaseline="top";
  const F2=(s,b)=>`${b?"700 ":""}${s}px "Mukta","Noto Sans Devanagari",sans-serif`;
  g.font=F2(26,1);g.fillText("MRP भरें — "+L.length+" सामान",pad,10);g.font=F2(18);g.fillText((typeof fdate==="function"?fdate(tdy()):tdy())+" · विक्रम जी को लौटाएँ",pad,44);
  let y=78;g.fillRect(pad,y,W-2*pad,2);y+=8;
  rows.forEach((x,i)=>{const it=x.it,rk=typeof rkOf==="function"?rkOf(it):String(it.rack||"");
    g.font=F2(21,1);let nm=(i+1)+". "+String(it.short||it.name||"");while(g.measureText(nm).width>W-2*pad&&nm.length>4)nm=nm.slice(0,-2);g.fillText(nm,pad,y);y+=lh;
    g.font=F2(19);g.fillText((rk?"📍 "+rk+"   ":"")+"बिक्री ₹"+Math.round(x.sale*100)/100+(it.code?"   #"+it.code:""),pad,y);y+=lh;
    g.font=F2(21,1);g.fillText("MRP ₹ ____________",pad,y);y+=lh+4;g.fillRect(pad,y,W-2*pad,1);y+=4});
  g.font=F2(16);g.fillText("177 MH · भाव जाँच",pad,y+6);return c};
SPC.print=async function(){const L=SPC.list("nomrp","");if(!L.length){toast("MRP वाला कोई सामान बाकी नहीं ✅");return}
  try{if(document.fonts&&document.fonts.ready)await document.fonts.ready}catch(e){}
  const cv=SPC.slipCanvas(L);
  try{if(SE.canDirect&&SE.canDirect("bill")&&SE.printer&&SE.printer.addr&&SE.printer.type!=="tspl"){await SE.rawPrint(SE.printer.addr,SE.escpos(cv),"bill");toast("🖨️ "+Math.min(60,L.length)+" सामान की पर्ची छपी");return}
    await SE.printA4("MRP भरें — "+L.length+" सामान",`<img src="${cv.toDataURL("image/png")}" style="width:58mm">`)}catch(e){toast("🖨️ पर्ची नहीं छपी — "+(e&&(e.msg||e.message)||"प्रिंटर देखें"))}};

/* ---------- MRP भरना (सिर्फ़ मालिक) ---------- */
SPC.setMrp=async function(id,v){const it=typeof item==="function"?item(id):null;if(!it||!own())return false;v=Math.round(n(v)*100)/100;
  if(!(v>0)){toast("MRP लिखें");return false}if(v<n(it.sale)){toast("⚠ MRP "+RS(v)+" बिक्री भाव "+RS(it.sale)+" से कम — पहले भाव ठीक करें");return false}
  const old=n(it.mrp);try{if(!S.demo&&S.db)await S.db.collection("items").doc(id).update({mrp:v});if(typeof logPrice==="function")logPrice(id,"mrp",old,v)}catch(e){toast("सेव नहीं हुआ — नेट देखें");return false}
  it.mrp=v;toast("✓ "+(it.short||it.name)+" MRP "+RS(v));return true};

document.addEventListener("click",async e=>{let b;
  if(e.target.closest("[data-spcopen]")){e.preventDefault();SPC.open();return}
  if(!e.target.closest(".spc"))return;
  if((b=e.target.closest("[data-spcf]"))){SPC.f=b.dataset.spcf;SPC.redraw();return}
  if((b=e.target.closest("[data-spced]"))){const it=item(b.dataset.spced);if(it&&window.SR&&SR.rateSheet){SPC._back=1;SR.rateSheet(it)}return}
  if((b=e.target.closest("[data-spcmrpgo]"))){const id=b.dataset.spcmrpgo,i=document.querySelector(`[data-spcmrp="${CSS.escape(id)}"]`);if(await SPC.setMrp(id,i&&i.value))SPC.redraw();return}
  if(e.target.closest("[data-spcprn]")){await SPC.print();return}});
/* भाव बदलने के बाद (✏️ से) — भाव जाँच वापस खुले */
document.addEventListener("click",e=>{if(SPC._back&&e.target.closest("[data-close],[data-rnsave]"))setTimeout(()=>{if(SPC._back&&!document.querySelector(".qpop")){SPC._back=0;SPC.open()}},700)},true);

const css=document.createElement("style");css.textContent=`
.spc-chip{font-weight:700}.spc-chip b{display:inline-block;min-width:20px;padding:0 6px;border-radius:99px;background:#dc2626;color:#fff;font-size:12px;margin-left:3px}
.spc-f{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0 8px}.spc-f .chip{padding:6px 10px;font-size:13px}.spc-f .chip b{opacity:.75;margin-left:2px}
.spc-q{margin:0 0 8px}.spc-l{display:grid;gap:7px;padding-bottom:10px}
.spc-r{display:grid;grid-template-columns:58px 1fr 44px;gap:9px;align-items:start;border:1.5px solid var(--line,#e5e7eb);border-radius:14px;padding:7px;background:var(--card,#fff)}
.spc-r.bad{border-color:#dc2626;background:#fff5f5}.spc-r .tile{width:58px;border-radius:11px;aspect-ratio:1/1!important}
.spc-m{display:grid;gap:3px;min-width:0}.spc-m b{font-size:14.5px;line-height:1.2}.spc-m small{font-size:12px;color:var(--muted)}.spc-m small strong{color:var(--ink)}
.spc-m em{justify-self:start;font-style:normal;font-size:12px;font-weight:800;padding:2px 8px;border-radius:99px}
.spc-m em.r{background:#fee2e2;color:#b91c1c}.spc-m em.o{background:#ffedd5;color:#c2410c}.spc-m em.y{background:#fef9c3;color:#854d0e}.spc-m em.g{background:#dcfce7;color:#15803d}.spc-m em.n{background:#e5e7eb;color:#374151}
.spc-by{color:#7c3aed!important}.spc-ed{border:0;border-radius:12px;height:44px;font-size:19px;background:var(--chip-bg,#eef2ff)}
.spc-mrp{display:flex;gap:6px;margin-top:3px}.spc-mrp input{width:96px;padding:7px 8px;border-radius:10px;border:1px solid var(--line,#ddd);font-size:16px;background:var(--card,#fff);color:var(--ink)}`;
document.head.appendChild(css);
})();
