/* 📷 SCX — स्कैनर: तुरंत और पक्का (14-12-2026, विक्रम जी — भाग B)
   B1 बारकोड-नक्शा: ऐप खुलते ही सारे सामान के बारकोड (items.barcode की हर चीज़ + 4 अंक कोड + खेप से आए सामान) → सामान का नक्शा (Map),
      फोन की याद (IndexedDB "se_scx") में भी — स्कैन पर O(1), बिना नेट भी। सूची बदली (नया/बदला सामान) → नक्शा अपने-आप दोबारा
      (हर 1.5 s देखो, खाली समय में 400ms रुककर एक बार; हर अक्षर पर नहीं)।
      findByCode (index.html) पहले यहीं पूछता है — पुराना नियम वैसा ही: SF.isDup → SF._force · कोड के रूप (SE.codeVariants) उसी क्रम में ·
      फिर 4 अंक कोड · दो सामान पर एक बारकोड = S.items में पहला। हर खोज पर सस्ती जाँच: वही सूची + हर सामान का id/barcode/code
      वही (बस तुलना) — कुछ बदला तो तुरंत नया नक्शा; नक्शा गड़बड़ लगे तो पुराना सीधा तरीका (findByCode0) — व्यवहार कभी पीछे नहीं जाता। जो पुराना तरीका भी न पकड़े
      (दुकान में 14 अंक/12 अंक/GS1 रूप में लिखा कोड, स्कैन 13 अंक) — सिर्फ़ तब सामान के कोड के रूप से मिलान (कार्टून ITF-14 → अंदर वाला कभी नहीं)।
      सूची अभी आई ही नहीं (ऐप खुलते ही स्कैन) पर कोड याद में है → "अनजान" शीट नहीं; सूची आते ही अपने-आप जुड़ता है (SCX.wait)।
   B3 अनजान बारकोड → days/<आज>/meta/scanx {L:[{ts,code,act:'link'|'new'|'skip',id,by,byName}]} (arrayUnion, सिर्फ़ लिखाई) — मालिक की रिपोर्ट।
   B5 नाप: हर स्कैन (कैमरा/गन → सामान मिला → बिल में पंक्ति) का समय, आख़िरी 200 (localStorage se_scxt); SCX.stats() = {n,avg,p95,max,favg};
      मालिक ☰ → 📷 स्कैन की रफ़्तार। औसत 300 ms से ऊपर = Sentry में दिन में एक बार (SEW.report)। कोई Firestore पढ़ाई नहीं।
   B2 कम रोशनी/धुंधला: कैमरा चालू, 2.5 s तक कुछ नहीं पढ़ा → 🔦 बटन 4 s धीरे चमके + वेब पर फोकस दोबारा (हर "सूखे" दौर में एक बार) — कभी रोक नहीं।
   ⚠ `S` index.html का const है — यहाँ हमेशा typeof S (नियम 11)। */
window.SCX=(function(){"use strict";
const SCX={};
const sOK=()=>typeof S!=="undefined"&&S&&Array.isArray(S.items);
const now=()=>(window.performance&&performance.now)?performance.now():Date.now();
const toks=it=>String(it.barcode||"").split(/[,\s]+/).filter(Boolean);/* = codes() (index.html) */
const VAR=c=>window.SE&&SE.codeVariants?SE.codeVariants(c):[String(c||"").trim()];
const NORM=c=>window.SE&&SE.normCode?SE.normCode(c):String(c||"").trim();
const OLD=c=>typeof findByCode0==="function"?findByCode0(c):undefined;
const STALE={};
/* ---------- B1 नक्शा ---------- */
let BI=new Map();/* 17-12: id "b"+कोड → सामान (वह सामान इसी बारकोड से बना) */
let A=null,N=-1,SIG="",M=new Map(),K=new Map(),MV=new Map(),IDS=[],BCS=[],CDS=[],bT=0,builds=0,lastMs=0;
/* फोन की याद के लिए पहचान: गिनती + दो 32-bit हैश (id, barcode, code) */
function sigOf(L){let a=0x811c9dc5|0,b=5381|0;const n=L.length;
  for(let k=0;k<n;k++){const it=L[k];const s=it?(it.id==null?"":it.id)+"\u0001"+(it.barcode==null?"":it.barcode)+"\u0001"+(it.code==null?"":it.code)+"\u0002":"~";
    for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,16777619);b=(Math.imul(b,33)^c)|0}}
  return n+":"+(a>>>0).toString(36)+":"+(b>>>0).toString(36)}
/* दुकान में लिखे कोड के "सुरक्षित" रूप: GS1/14 अंक (0…) → 13 · 12 ↔ 0+12। कार्टून ITF-14 → अंदर वाला और UPC-E यहाँ नहीं (ग़लत सामान का डर) */
function forms(t){const c=NORM(t),v=[c];if(/^\d{12}$/.test(c))v.push("0"+c);if(/^0\d{12}$/.test(c))v.push(c.slice(1));return v}
function build(L){const t0=now(),m=new Map(),k4=new Map(),mv=new Map(),n=L.length,ids=new Array(n),bcs=new Array(n),cds=new Array(n);
  for(let k=0;k<n;k++){const it=L[k];if(!it)continue;ids[k]=it.id;bcs[k]=it.barcode;cds[k]=it.code;for(const t of toks(it))if(!m.has(t))m.set(t,k);
    if(it.code){const c=String(it.code);if(!k4.has(c))k4.set(c,k)}}
  for(let k=0;k<n;k++){const it=L[k];if(!it)continue;for(const t of toks(it))for(const f of forms(t))if(f&&!m.has(f)&&!mv.has(f))mv.set(f,k)}
  const bi=new Map();for(let k=0;k<n;k++){const it=L[k];if(it&&typeof it.id==="string"&&it.id.charCodeAt(0)===98&&!bi.has(it.id))bi.set(it.id,k)}BI=bi;
  M=m;K=k4;MV=mv;A=L;N=n;IDS=ids;BCS=bcs;CDS=cds;SIG="";builds++;lastMs=Math.round((now()-t0)*10)/10;if(n){PRE=null;saveSoon()}return lastMs}
/* नक्शा अभी की सूची जैसा? — वही सूची, वही गिनती, हर सामान का id/barcode/code वही (सिर्फ़ तुलना, 1000 सामान ≈ 0.02 ms)।
   सीधा it.barcode=… (सामान में बारकोड जोड़ा/बदला) भी पकड़ में — पुराना findByCode यही तीन चीज़ें पढ़ता था, इसलिए नतीजा हमेशा वही */
function valid(L){if(L!==A||L.length!==N)return false;for(let k=0;k<N;k++){const it=L[k];if(!it){if(IDS[k]!==undefined||BCS[k]!==undefined)return false;continue}
  if(it.barcode!==BCS[k]||it.code!==CDS[k]||it.id!==IDS[k])return false}return true}
function fresh(L){if(!valid(L))build(L)}
/* कोड के रूप उसी क्रम में (पुराना नियम) → सामान · undefined = नहीं · STALE = नक्शा पुराना (जाँच में फ़र्क) */
function look(L,V){for(const v of V){const k=M.get(v);if(k===undefined)continue;const it=L[k];if(it&&toks(it).includes(v))return it;return STALE}
  const v0=V[0],k=K.get(v0);if(k!==undefined){const it=L[k];if(it&&it.code&&String(it.code)===v0)return it;return STALE}
  return undefined}
SCX.find=function(c){
  if(!sOK())return undefined;
  const V=VAR(c);if(window.SF&&SF.isDup&&SF.isDup(c))return SF._force||null;
  const L=S.items;fresh(L);
  /* 🔁 17-12 (विक्रम जी: ऑरेंज क्रीम बिस्किट स्कैन पर ₹50 चिक्की आई) — एक बारकोड दो सामानों पर हो (किसी फ़ोन से "बारकोड जोड़ें"
     से ग़लत सामान पर जुड़ गया) तो जिस सामान का id ही "b"+कोड है वही पहले — docs/बारकोड-गलत-सामान-प्रॉम्प्ट-17-12.txt */
  for(const v of V){const k=BI.get("b"+v);if(k!==undefined){const it=L[k];if(it&&it.id==="b"+v&&it.active!==false){if(CUR&&!CUR.tf)CUR.tf=now();return it}}}
  let r=look(L,V);if(r===STALE){build(L);r=look(L,V);if(r===STALE)return OLD(c)}
  /* पुराना नियम कुछ नहीं देता — तब ही दुकान में लिखे कोड के दूसरे रूप (14 अंक/GS1/12 अंक) से */
  if(r===undefined){for(const v of V){const k=MV.get(v);if(k!==undefined){const it=L[k];if(it&&toks(it).some(t=>forms(t).includes(v))){r=it;break}}}}
  if(r&&CUR&&!CUR.tf)CUR.tf=now();
  return r};
SCX.build=()=>sOK()?build(S.items):0;
SCX.size=()=>({codes:M.size,codes4:K.size,forms:MV.size,items:N<0?0:N,builds,ms:lastMs,pre:PRE?PRE.size:0,idb:idbOk});
/* खाली समय में पहले से तैयार — हर 1.5 s सिर्फ़ यह देखो कि सूची (S.items) बदली या नहीं; बदली तो 400ms रुककर एक बार नक्शा */
function idle(f){(window.requestIdleCallback||(g=>setTimeout(g,1)))(f)}
function warm(){if(!sOK()||!S.items.length)return;const L=S.items;if(valid(L))return;clearTimeout(bT);bT=setTimeout(()=>idle(()=>{try{if(sOK())fresh(S.items)}catch(e){}}),400)}
setInterval(warm,1500);setTimeout(warm,300);
/* ---------- फोन की याद (IndexedDB) ---------- */
let PRE=null,idbOk=false,svT=0;
const ORG=()=>{try{return (window.SE_CONFIG&&SE_CONFIG.org)||(window.SE&&SE.cfg&&SE.cfg.org)||"x"}catch(e){return "x"}};
function idb(){return new Promise(res=>{try{if(!window.indexedDB)return res(null);const r=indexedDB.open("se_scx",1);r.onupgradeneeded=()=>{try{r.result.createObjectStore("m")}catch(e){}};r.onsuccess=()=>res(r.result);r.onerror=()=>res(null);r.onblocked=()=>res(null)}catch(e){res(null)}})}
function saveSoon(){if(sOK()&&S.demo)return;/* डेमो का नक्शा असली याद में नहीं */clearTimeout(svT);svT=setTimeout(()=>idle(async()=>{try{if(!A)return;const db=await idb();if(!db)return;const ids=A.map(i=>i&&i.id);
  const m=[];M.forEach((k,c)=>m.push([c,ids[k]]));const k4=[];K.forEach((k,c)=>k4.push([c,ids[k]]));
  if(!SIG)SIG=sigOf(A);const tx=db.transaction("m","readwrite");tx.objectStore("m").put({sig:SIG,ts:Date.now(),org:ORG(),m,k:k4},"map_"+ORG());tx.oncomplete=()=>{idbOk=true;db.close()};tx.onerror=()=>db.close()}catch(e){}}),3000)}
(async()=>{try{const db=await idb();if(!db)return;const tx=db.transaction("m","readonly"),rq=tx.objectStore("m").get("map_"+ORG());
  rq.onsuccess=()=>{const d=rq.result;db.close();if(!d||d.org!==ORG()||!Array.isArray(d.m))return;idbOk=true;if(A&&A.length)return;/* नक्शा बन चुका — याद की ज़रूरत नहीं */
    const p=new Map();d.m.forEach(x=>{if(x&&x[0]&&!p.has(x[0]))p.set(x[0],x[1])});(d.k||[]).forEach(x=>{if(x&&x[0]&&!p.has("#"+x[0]))p.set("#"+x[0],x[1])});PRE=p};
  rq.onerror=()=>db.close()}catch(e){}})();
SCX._pre=m=>{PRE=m instanceof Map?m:null};/* जाँच (tests/scanfast.py) के लिए */
/* याद से: कोड → सामान id (सूची आने से पहले भी) */
SCX.idOf=function(c){const V=VAR(c);if(A&&A.length&&sOK()){const it=SCX.find(c);return it?it.id:""}
  if(!PRE)return "";for(const v of V){const x=PRE.get(v);if(x)return x}return PRE.get("#"+V[0])||""};
/* ऐप अभी खुला, सामान की सूची आई नहीं, पर यह बारकोड याद में है → "अनजान" शीट नहीं, सूची आते ही अपने-आप वही स्कैन (8 s तक) */
/* 14-12 (जाँच): एक कोड = एक इंतज़ार (W) — गन से वही कोड बार-बार आए तो सब नहीं जुड़ते; 8 s में सूची न आई = "अनजान" (beep + शीट), चुपचाप गुम नहीं */
const W={};
SCX.wait=function(code,again){code=String(code||"");if(W[code])return true;if(!sOK()||S.items.length||!SCX.idOf(code))return false;
  try{if(typeof toast==="function")toast("⏳ सामान की सूची आ रही है — अपने-आप जुड़ेगा")}catch(e){}
  const t0=Date.now();W[code]=setInterval(()=>{if(sOK()&&S.items.length){clearInterval(W[code]);delete W[code];try{(again||window.handleScan)(code)}catch(e){}}
    else if(Date.now()-t0>8000){clearInterval(W[code]);delete W[code];try{if(typeof beep==="function")beep(false);if(typeof unknownCode==="function")unknownCode(code)}catch(e){}}},150);return true};
/* ---------- B5 नाप ---------- */
let CUR=null,RING=null,rgT=0;
const ring=()=>{if(RING)return RING;try{RING=JSON.parse(localStorage.getItem("se_scxt")||"[]")}catch(e){RING=[]}if(!Array.isArray(RING))RING=[];return RING};
SCX.begin=function(code,src){CUR={c:String(code||""),src:src||"",t0:now(),tf:0};LAST=Date.now();if(nudged){nudged=false;nudge(false)}};
SCX.drop=()=>{CUR=null};
SCX.end=function(kind){const c=CUR;if(!c)return;CUR=null;const t=now()-c.t0;if(!(t>=0)||t>5000)return;
  const R=ring();R.push([Math.round(t),c.tf?Math.round(c.tf-c.t0):-1,(c.src||"?").slice(0,3),kind?String(kind).slice(0,6):"",Date.now()]);while(R.length>200)R.shift();
  clearTimeout(rgT);rgT=setTimeout(()=>{try{localStorage.setItem("se_scxt",JSON.stringify(R))}catch(e){}},2000);
  if(t>300){try{window.SEW&&SEW.crumb&&SEW.crumb("scan","धीमा स्कैन "+Math.round(t)+" ms ("+(kind||"")+")")}catch(e){}}
  slowDay()};
function slowDay(){try{const s=SCX.stats();if(s.n<30||s.avg<=300)return;const d=new Date().toISOString().slice(0,10);if(localStorage.getItem("se_scxs")===d)return;localStorage.setItem("se_scxs",d);
  window.SEW&&SEW.report&&SEW.report("स्कैन धीमा: औसत "+s.avg+" ms",{avg:s.avg,p95:s.p95,max:s.max,n:s.n,favg:s.favg,codes:M.size})}catch(e){}}
SCX.stats=function(){const R=ring().filter(x=>Array.isArray(x)&&x[0]>=0);const n=R.length;if(!n)return {n:0,avg:0,p95:0,max:0,favg:0};
  const T=R.map(x=>x[0]).sort((a,b)=>a-b),F=R.map(x=>x[1]).filter(x=>x>=0);
  return {n,avg:Math.round(T.reduce((a,x)=>a+x,0)/n),p95:T[Math.min(n-1,Math.ceil(n*.95)-1)],max:T[n-1],favg:F.length?Math.round(F.reduce((a,x)=>a+x,0)/F.length*10)/10:0}};
SCX.clearStats=()=>{RING=[];try{localStorage.removeItem("se_scxt")}catch(e){}};
/* ---------- B3 अनजान बारकोड का हिसाब ---------- */
const UX=[];let UXP=null;/* UXP = अभी खुली "यह किस सामान का है?" शीट का कोड */
let uxT=0;
SCX.uxOpen=function(code){if(UXP&&UXP!==String(code))SCX.ux(UXP,"skip");UXP=String(code||"");
  /* शीट किसी भी तरह बंद हुई (✕, पीछे का बटन, दूसरी शीट) और कुछ नहीं चुना = "छोड़ा" */
  clearInterval(uxT);uxT=setInterval(()=>{if(!UXP){clearInterval(uxT);return}if(!document.getElementById("nbName")){clearInterval(uxT);SCX.ux(UXP,"skip")}},1000)};
SCX.ux=function(code,act,id){code=String(code||"");if(!code)return;if(UXP===code)UXP=null;
  const by=(sOK()&&S.uid)||"",byName=(()=>{try{return typeof biller==="function"?biller():""}catch(e){return ""}})();
  const e={ts:Date.now(),code:code.slice(0,40),act:act||"skip",id:id||"",by,byName};UX.push(e);while(UX.length>50)UX.shift();
  try{if(!sOK()||S.demo||!S.db)return;const d=typeof today==="function"?today():new Date().toISOString().slice(0,10);
    const FV=window.firebase&&firebase.firestore&&firebase.firestore.FieldValue;
    S.db.doc("days/"+d+"/meta/scanx").set({L:FV?FV.arrayUnion(e):[e],ts:e.ts},{merge:true}).catch(()=>{})}catch(x){}};
SCX.uxClose=function(){if(UXP)SCX.ux(UXP,"skip")};
SCX.uxList=()=>UX.slice();
/* ---------- B2 कम रोशनी / धुंधला: हल्का इशारा ---------- */
let LAST=0,wT=0,nudged=false,nT=0;/* nudged = इस "सूखे" दौर में इशारा हो चुका — अगला सफल स्कैन ही नया दौर */
function nudge(on){clearTimeout(nT);const b=document.getElementById("camTorch");if(b)b.classList.toggle("scx-nudge",!!on);if(on){nudged=true;nT=setTimeout(()=>nudge(false),4000)}}
SCX.camOn=function(on){clearInterval(wT);wT=0;nudge(false);nudged=false;if(!on)return;LAST=Date.now();
  wT=setInterval(()=>{const C=window.SE&&SE.cam;if(!C||!C.on){clearInterval(wT);wT=0;nudge(false);return}if(document.hidden)return;
    if(Date.now()-LAST>2500&&!nudged){nudged=true;if(C.canTorch&&!C.torch)nudge(true);try{C.refocus&&C.refocus()}catch(e){}}},700)};
SCX.far=()=>{LAST=Math.max(LAST,Date.now()-1500)};/* दूर वाला दिखा = कोई स्कैन कर रहा है */
/* ---------- मालिक: ☰ → 📷 स्कैन की रफ़्तार ---------- */
const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
SCX.open=function(){const sh=document.getElementById("sheet");if(!sh||!sOK())return;if(!S.isOwner&&!S.demo){try{toast("सिर्फ़ विक्रम जी")}catch(e){}return}
  if(!A&&S.items.length)build(S.items);const s=SCX.stats(),z=SCX.size(),R=ring().slice(-20).reverse(),ok=s.n&&s.avg<=300;
  const bar=t=>`<span class="scx-bar"><i style="width:${Math.min(100,Math.round(t/6))}%" class="${t>300?"bad":""}"></i></span>`;
  sh.innerHTML=`<div class="scrim" data-close><div class="sheet px" role="dialog" aria-label="स्कैन की रफ़्तार"><div class="grab"></div>
  <div class="sh-head"><div><h3>📷 स्कैन की रफ़्तार</h3><span class="note">बारकोड दिखा → सामान बिल में · लक्ष्य 300 ms से कम</span></div><button class="x" data-close aria-label="बंद करें">✕</button></div>
  ${s.n?`<div class="scx-k"><div><b class="${ok?"ok":"bad"}">${s.avg} ms</b><small>औसत (${s.n} स्कैन)</small></div><div><b>${s.p95} ms</b><small>95% इससे कम</small></div><div><b>${s.favg} ms</b><small>सामान ढूँढना</small></div></div>`
    :`<p class="note">अभी कोई स्कैन नहीं नापा — बिलिंग में स्कैन करें, फिर यहाँ देखें।</p>`}
  <p class="note">🗺️ बारकोड-नक्शा: <b>${z.codes}</b> बारकोड · <b>${z.codes4}</b> चार अंक कोड · ${z.items} सामान · बना ${z.ms} ms में${z.idb?" · 📱 फोन की याद में ✓":""}</p>
  ${R.length?`<div class="scx-l">${R.map(x=>`<div><span>${x[2]==="cam"?"📷":x[2]==="gun"?"🔫":"⌨"} ${new Date(x[4]).toLocaleTimeString("hi-IN",{hour:"2-digit",minute:"2-digit"})}</span>${bar(x[0])}<b>${x[0]} ms</b></div>`).join("")}</div>`:""}
  ${UX.length?`<h4 style="margin:8px 0 4px">🆕 अनजान बारकोड (इस फोन पर)</h4>${UX.slice().reverse().slice(0,10).map(e=>`<p class="note" style="margin:2px 0">${E(e.code)} · ${e.act==="new"?"नया सामान":e.act==="link"?"🔗 जोड़ा":"छोड़ा"} · ${E(e.byName||"")}</p>`).join("")}`:""}
  <div class="row2"><button type="button" class="big ghost" data-scxre>🔄 नक्शा दोबारा</button><button type="button" class="big ghost" data-scxclr>🧹 नाप साफ़</button></div></div></div>`;
  sh.onclick=e=>{if(e.target.matches("[data-close]")){if(typeof closeSheet==="function")closeSheet();else sh.innerHTML="";return}
    if(e.target.closest("[data-scxre]")){A=null;SCX.build();SCX.open();return}
    if(e.target.closest("[data-scxclr]")){SCX.clearStats();SCX.open()}}};
const css=document.createElement("style");css.textContent=`
.scx-k{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:6px 0 10px}.scx-k div{background:var(--surface2,#f1f5f9);border:1px solid var(--line,#e5e7eb);border-radius:12px;padding:8px;text-align:center}
.scx-k b{display:block;font-size:20px}.scx-k b.ok{color:var(--leaf,#16a34a)}.scx-k b.bad{color:var(--chili,#dc2626)}.scx-k small{font-size:11.5px;color:var(--muted,#64748b)}
.scx-l div{display:grid;grid-template-columns:86px 1fr 64px;gap:6px;align-items:center;font-size:12.5px;min-height:22px}.scx-l b{text-align:right}
.scx-bar{height:8px;background:var(--line,#e5e7eb);border-radius:99px;overflow:hidden}.scx-bar i{display:block;height:100%;background:var(--leaf,#16a34a)}.scx-bar i.bad{background:var(--chili,#dc2626)}
#camTorch.scx-nudge{animation:scxn 1.2s ease-in-out infinite alternate;box-shadow:0 0 0 3px #facc15}
@keyframes scxn{from{transform:scale(1)}to{transform:scale(1.08)}}
@media (prefers-reduced-motion:reduce){#camTorch.scx-nudge{animation:none}}`;
(document.head||document.documentElement).appendChild(css);
const reg=()=>{if(window.SMN&&SMN.ACTS&&!SMN.ACTS.some(a=>a.k==="scx")){SMN.ACTS.push({k:"scx",i:"📷",t:"स्कैन की रफ़्तार",d:"बारकोड से सामान कितनी जल्दी · अनजान बारकोड",g:"nazar",o:1,run:()=>SCX.open(),need:"SCX",kw:"scan scanner barcode speed tez raftar fast ms स्कैन बारकोड रफ़्तार तेज़"});return true}return false};
if(!reg()){let t=0;const iv=setInterval(()=>{if(reg()||++t>40)clearInterval(iv)},250)}
return SCX})();
