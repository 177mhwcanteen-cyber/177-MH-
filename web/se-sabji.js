/* 🥬 सब्ज़ी एक्सप्रेस की सब्ज़ी 177 MH में भी (28-11-2026, विक्रम जी) — window.SSX
   "जो सब्ज़ी सब्ज़ी एक्सप्रेस में बिकती है, उसमें से कुछ कैंटीन में भी रखी जाती है — कोई लेने आए तो यहीं से बिके,
    भाव वही जो सब्ज़ी एक्सप्रेस में; कोका-कोला के साथ 1 किलो आलू भी एक ही बिल में।"
   • भाव/नाम/फोटो: सब्ज़ी एक्सप्रेस Firebase का सार्वजनिक pub/rates (REST, बिना लॉगिन — config stores.sabji, वही जो ऑर्डर-पेज लेता है)।
   • यहाँ ये "आभासी" सामान हैं: id "sx-<id>", virtual:true, sx:true, cat "sabzi" — Firestore items में कभी नहीं लिखे जाते,
     इसलिए 177 का स्टॉक/रैक/बारकोड/लेबल/ऑनलाइन-भाव/रिपोर्ट-सूचियाँ इन्हें नहीं छूतीं (वे सब !i.virtual छाँटती हैं)।
   • बिल में आम सामान जैसे (किलो = मात्रा पूछे), बिल-पंक्ति id sx-… से; 08-12 से 177 का अपना भाव (✏️ से, SSX.ratePop → days/_sx/meta/rate), सब्ज़ी एक्सप्रेस का वैसा ही।
   • फोन पर कैश (se_sx) — नेट न हो तब भी आख़िरी भाव; हर 15 मिनट और 🥬 चिप दबाने पर ताज़ा।
   • 📦 01-12: पैकेट/पीस वाले सामान (मशरूम पैकेट…) का बारकोड pub/rates के `b` से — सब्ज़ी एक्सप्रेस का छपा लेबल यहाँ भी स्कैन होता है।
   ब्योरा: docs/सब्ज़ी-177-में-प्रॉम्प्ट.txt */
(function(){
const SSX=window.SSX={list:[],ts:0,at:0,old:0};
const SC=((window.SE_CONFIG||{}).stores||{}).sabji||{};
const LS={get:(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const V=v=>{if(!v)return null;if("stringValue"in v)return v.stringValue;if("integerValue"in v)return +v.integerValue;if("doubleValue"in v)return v.doubleValue;if("booleanValue"in v)return v.booleanValue;if("nullValue"in v)return null;if("arrayValue"in v)return (v.arrayValue.values||[]).map(V);if("mapValue"in v){const o={};Object.entries(v.mapValue.fields||{}).forEach(([k,x])=>o[k]=V(x));return o}return null};
const SUB={sabzi:"sabzi",patta:"patta",fal:"fruit",packed:"sabzi"};
const UNIT={kg:"kg",g:"kg",pc:"pc",pk:"pk",gaddi:"pc",gd:"pc",dz:"pc",dozen:"pc",l:"l",ltr:"l"};
/* 12-12: टाइल पर असली इकाई — "₹60 / दर्जन", "₹10 / गड्डी" (बिल में गिनती पीस की ही) */
const ULBL={kg:"किलो",g:"किलो",pc:"पीस",pk:"पैकेट",gaddi:"गड्डी",gd:"गड्डी",dz:"दर्जन",dozen:"दर्जन",l:"लीटर",ltr:"लीटर"};
const pic=p=>!p?"":/^(https?:|data:)/.test(p)?(/^data:/.test(p)?"":p):(SC.base||"")+String(p).replace(/^\.?\//,"");
function toItem(r,i){const id="sx-"+String(r.id).replace(/[^\w-]/g,"");const en=String(r.e||"").trim(),hi=String(r.n||"").trim();
  return {id,name:en&&hi?en.toUpperCase()+" "+hi:(en||hi).toUpperCase(),short:(en||hi).toUpperCase().slice(0,24),hi:en?hi:"",alias:[en,hi,r.id,"sabzi sabji सब्ज़ी"].join(" "),
    emoji:r.c==="fal"?"🍎":r.c==="patta"?"🌿":"🥬",cat:"sabzi",sub:SUB[r.c]||"sabzi",unit:UNIT[r.u]||r.u||"kg",uLbl:ULBL[r.u]||"",sale:+r.s||0,sxBase:+r.s||0,mrp:0,cost:0,
    hue:+r.h||120,plu:0,barcode:/^\d{8,14}$/.test(String(r.b||""))?String(r.b):"",active:true,virtual:true,sx:true,sxImg:pic(r.p),sxOut:r.o?1:0,order:5000+i}}/* 02-12: order 5000+ — सब में 177 के सामान से पहले कभी नहीं */
/* S.items में आभासी सब्ज़ी जोड़ो/ताज़ा करो (पुरानी sx- हटाकर) — items की हर snapshot के बाद भी */
SSX.merge=function(){if(typeof S==="undefined"||!Array.isArray(S.items))return;
  for(let k=S.items.length-1;k>=0;k--)if(S.items[k]&&S.items[k].sx)S.items.splice(k,1);
  if((S.settings||{}).sxOff)return;/* मालिक ने बंद किया हो */
  const own=new Set(S.items.filter(i=>i.active!==false&&!i.virtual).map(i=>String(i.name||"").toUpperCase()));
  SSX.list.forEach(it=>{const o=SSX.ovr[it.id];it.sale=o&&+o.s>0?+o.s:it.sxBase;it.sxLoc=o&&+o.s>0?1:0;it.sxLocBy=it.sxLoc?o.bn||"":"";
    if(it.sale>0&&!own.has(it.name)&&!own.has(it.short))S.items.push(it)})};
/* 🏪 08-12 (विक्रम जी): "MH कैंटीन में सब्ज़ी/मशरूम का भाव बदलें तो सिर्फ़ MH के लिए लागू — स्थानीय भाव; सब्ज़ी एक्सप्रेस के भाव ऊपर चलते रहें"।
   177 का अपना भाव: days/_sx/meta/rate {r:{"sx-…":{s,b,by,bn,ts}}} (meta नियम = हर साथी लिख सके, नया नियम नहीं चाहिए); s:0 = वापस सब्ज़ी एक्सप्रेस का।
   हर बदलाव priceLog (field sale, sx:1) → मालिक की रिपोर्ट। सब्ज़ी एक्सप्रेस का भाव/ऐप कभी नहीं छूता। */
SSX.ovr=LS.get("se_sxov",{})||{};
const ovRef=()=>{try{return S.db&&!S.demo?S.db.doc("days/_sx/meta/rate"):null}catch(e){return null}};
SSX.setOvr=function(r){SSX.ovr={};Object.entries(r||{}).forEach(([k,v])=>{if(v&&+v.s>0)SSX.ovr[k]=v});LS.set("se_sxov",SSX.ovr);SSX.merge();try{if(S.tab==="bill")renderBill()}catch(e){}};
SSX.watch=function(){if(SSX._w)return;const ref=ovRef();if(!ref)return;SSX._w=1;try{SSX._u=ref.onSnapshot(d=>{SSX.setOvr(d&&d.exists?(d.data()||{}).r:{})},()=>{SSX._w=0})}catch(e){SSX._w=0}};
SSX.saveRate=async function(it,v){v=Math.round((+v||0)*100)/100;if(!it||!it.sx)return false;const base=+it.sxBase||0,cur=+it.sale||0;
  if(v<0||(v>0&&base>0&&(v>base*3||v<base/3)&&SSX._sure!==it.id+":"+v)){SSX._sure=it.id+":"+v;toast&&toast("⚠️ "+rsx(base)+" → "+rsx(v)+" बहुत बड़ा बदलाव — सही है तो दोबारा दबाएँ");return false}
  SSX._sure="";if(v>0&&Math.abs(v-base)<0.004)v=0;/* सब्ज़ी एक्सप्रेस वाला ही = 177 का अलग भाव हटे */
  const now=Date.now(),uid=S.uid||"",bn=typeof biller==="function"?biller():"";const e={s:v,b:base,by:uid,bn,ts:now};
  try{const ref=ovRef();if(ref){await ref.set({r:{[it.id]:e}},{merge:true});
      await S.db.collection("priceLog").doc("r"+now.toString(36)+"s").set({itemId:it.id,name:it.name,field:"sale",old:cur,new:v>0?v:base,ts:now,by:uid,byName:bn,sx:1,note:v>0?"🥬 177 का अपना भाव":"🥬 वापस सब्ज़ी एक्सप्रेस का भाव"})}
  }catch(x){toast&&toast("सेव नहीं हुआ — नेट देखें");return false}
  const o={...SSX.ovr};if(v>0)o[it.id]=e;else delete o[it.id];SSX.setOvr(o);
  toast&&toast(v>0?"🥬 "+(it.short||it.name)+" — 177 में अब "+rsx(v):"🥬 "+(it.short||it.name)+" — फिर सब्ज़ी एक्सप्रेस का भाव "+rsx(base));return true};
const rsx=v=>"₹"+(Math.round((+v||0)*100)/100);
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
SSX.ratePop=function(it){const sh=document.getElementById("sheet");if(!sh||!it)return;SSX.watch();const u=it.unit==="kg"?"किलो":it.unit==="pk"?"पैकेट":"पीस";
  const hd=document.querySelector("header"),top=hd?Math.max(8,Math.round(hd.getBoundingClientRect().bottom)+6):60;
  sh.innerHTML=`<div class="qscrim" data-close></div><div class="qpop sx-rp" style="top:${top}px" role="dialog" aria-label="${E(it.name)} — 177 का भाव">
    <div class="qh">${typeof tileHTML==="function"?tileHTML(it):""}<div class="qn"><b>✏️ ${E(it.short||it.name)}</b><span>🥬 सब्ज़ी एक्सप्रेस ${rsx(it.sxBase)}/${u}${it.sxLoc?` · 🏪 177 में अभी ${rsx(it.sale)}`:""}</span></div><button class="x" data-close aria-label="बंद करें">✕</button></div>
    <div class="qrow"><label class="qf"><span>177 का भाव ₹</span><input id="sxRn" inputmode="decimal" autocomplete="off" placeholder="${+it.sale||""}" aria-label="177 का नया भाव"><span>/${u}</span></label></div>
    <button class="big" data-sxsave>✓ 177 में यह भाव लगाएँ</button>
    ${it.sxLoc?`<button type="button" class="big ghost" data-sxback>↩ सब्ज़ी एक्सप्रेस वाला भाव (${rsx(it.sxBase)})</button>`:""}
    <p class="note" style="margin:0;text-align:center">सिर्फ़ 177 MH के बिल में लगेगा — सब्ज़ी एक्सप्रेस का भाव नहीं बदलेगा। ${S.isOwner?"":"विक्रम जी की रिपोर्ट में आपके नाम से।"}</p></div>`;
  const go=async v=>{if(await SSX.saveRate(it,v)&&typeof closeSheet==="function")closeSheet()};
  sh.onclick=e=>{if(e.target.matches("[data-close]")){if(typeof closeSheet==="function")closeSheet();return}
    if(e.target.closest("[data-sxsave]")){const x=document.getElementById("sxRn");const v=+String(x&&x.value||"").replace(",",".");if(!(v>0)){toast&&toast("नया भाव लिखें");return}go(v);return}
    if(e.target.closest("[data-sxback]"))go(0)};
  sh.onkeydown=e=>{if(e.key==="Enter"&&e.target.id==="sxRn"){e.preventDefault();const v=+e.target.value;if(v>0)go(v)}};
  setTimeout(()=>{const f=document.getElementById("sxRn");if(f)f.focus()},50)};
function apply(rows,ts){SSX.list=(rows||[]).filter(r=>r&&r.id&&+r.s>0).map(toItem);SSX.ts=+ts||0;SSX.old=SSX.ts>0&&Date.now()-SSX.ts>36*3600e3?1:0;
  SSX.merge();try{if(S.tab==="bill")renderBill()}catch(e){}}
SSX.load=async function(force){if(!SC.pid||!SC.key)return;if(!force&&Date.now()-SSX.at<60e3)return;SSX.at=Date.now();
  try{const r=await fetch("https://firestore.googleapis.com/v1/projects/"+SC.pid+"/databases/(default)/documents/pub/rates?key="+SC.key,{cache:"no-store"});if(!r.ok)throw 0;
    const X=V({mapValue:{fields:(await r.json()).fields||{}}})||{};if(!Array.isArray(X.items)||!X.items.length)return;
    LS.set("se_sx",{items:X.items,ts:+X.ts||0});apply(X.items,X.ts)}catch(e){}};
/* 🥬 चिप पर ऊपर की पट्टी — 12-12 (विक्रम जी): साथी के लिए एक पतली लाइन "🥬 आज का भाव · 5:27 बजे" + 🔄;
   कितने सामान / 177 वाला भाव / स्रोत सिर्फ़ मालिक को, पंक्ति दबाने पर। तारीख़ हाथ से (toLocaleString "दिस०" तोड़ता था) */
const MON=["जनवरी","फ़रवरी","मार्च","अप्रैल","मई","जून","जुलाई","अगस्त","सितंबर","अक्टूबर","नवंबर","दिसंबर"];
SSX.when=function(ts){if(!ts)return "";const t=new Date(ts),n=new Date(),hm=(t.getHours()%12||12)+":"+String(t.getMinutes()).padStart(2,"0")+" बजे";
  if(t.toDateString()===n.toDateString())return {k:"आज का भाव",hm};const y=new Date(n);y.setDate(n.getDate()-1);
  return {k:t.toDateString()===y.toDateString()?"कल का भाव":"भाव "+t.getDate()+" "+MON[t.getMonth()],hm}};
SSX.info=false;
SSX.barHTML=function(){if(!SSX.list.length)return `<div class="sxbar"><b>🥬 सब्ज़ी के भाव अभी नहीं आए</b><button type="button" data-sxre aria-label="भाव लाएँ">🔄</button></div>`;
  const w=SSX.when(SSX.ts),own=typeof S!=="undefined"&&!!S.isOwner,nl=Object.keys(SSX.ovr).length;
  const ln=w?`🥬 ${w.k} · ${w.hm}`:"🥬 सब्ज़ी एक्सप्रेस का भाव";
  return `<div class="sxbar${SSX.old?" old":""}">${own?`<button type="button" class="sxln" data-sxinfo aria-expanded="${SSX.info}">${ln}${SSX.old?" · ⚠ पुराने":""} <i>${SSX.info?"▴":"▾"}</i></button>`:`<b>${ln}${SSX.old?" · ⚠ पुराने":""}</b>`}<button type="button" class="sxre" data-sxre aria-label="भाव ताज़ा करें">🔄</button></div>`+
    (own&&SSX.info?`<div class="sxinfo">${SSX.list.length} सब्ज़ी-फल · भाव सब्ज़ी एक्सप्रेस से${nl?` · 🏪 ${nl} का 177 वाला भाव`:""} · किलो वाली पर वज़न पूछेगा${SSX.old?" · ⚠ भाव 36 घंटे से पुराने, सब्ज़ी एक्सप्रेस का ऐप खोलें":""}</div>`:"")};
SSX.syncBar=function(){const g=document.getElementById("grid");if(!g)return;let b=document.getElementById("sxbarw");
  const on=typeof S!=="undefined"&&S.tab==="bill"&&S.cat==="sabzi"&&!String(S.q||"").trim();
  if(!on){if(b)b.remove();return}
  if(!b){b=document.createElement("div");b.id="sxbarw";g.parentNode.insertBefore(b,g)}b.innerHTML=SSX.barHTML()};
document.addEventListener("click",e=>{if(e.target.closest("[data-sxinfo]")){SSX.info=!SSX.info;SSX.syncBar();return}
  if(e.target.closest("[data-sxre]")){SSX.load(true).then(()=>{toast&&toast(SSX.list.length?"🥬 "+SSX.list.length+" सब्ज़ी के भाव ताज़ा":"भाव नहीं आए — नेट देखें")});return}
  const c=e.target.closest('[data-cat="sabzi"]');if(c)SSX.load()},true);
const st=document.createElement("style");st.textContent=`
.sxbar{display:flex;align-items:center;gap:4px;margin:0 0 6px;padding:0 0 0 10px;min-height:38px;border-radius:12px;background:color-mix(in srgb,var(--leaf,#16a34a) 9%,var(--surface,#fff));border:1px solid color-mix(in srgb,var(--leaf,#16a34a) 32%,transparent);color:var(--ink,#14532d)}
.sxbar b,.sxbar .sxln{flex:1;min-width:0;font-weight:700;font-size:13.5px;line-height:1.2;font-family:inherit;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:inherit}
.sxbar .sxln{border:0;background:none;padding:0;min-height:38px;text-align:left;cursor:pointer}.sxbar .sxln i{font-style:normal;color:var(--muted,#64748b);font-size:11px}
.sxbar .sxre{flex:none;border:0;background:none;color:inherit;min-width:42px;min-height:38px;border-radius:12px;font-size:16px;cursor:pointer}
.sxbar.old{background:color-mix(in srgb,#f59e0b 14%,var(--surface,#fff));border-color:color-mix(in srgb,#f59e0b 45%,transparent)}
.sxinfo{margin:-2px 2px 8px;font-size:12px;line-height:1.35;color:var(--muted,#64748b)}`;document.head.appendChild(st);
/* शुरू: कैश से तुरंत, फिर नेट से; हर 15 मिनट */
/* 🚫 config में sabji नहीं (भैरव, 07-12) = सब्ज़ी बिल्कुल नहीं — फोन की पुरानी याद भी साफ़ */
if(!SC.pid||!SC.key){try{localStorage.removeItem("se_sx")}catch(e){}}else try{const c=LS.get("se_sx",null);if(c&&Array.isArray(c.items))apply(c.items,c.ts)}catch(e){}
setTimeout(()=>{SSX.load(true);SSX.watch()},4000);setInterval(()=>SSX.watch(),60e3);setInterval(()=>SSX.load(true),15*60e3);
})();
