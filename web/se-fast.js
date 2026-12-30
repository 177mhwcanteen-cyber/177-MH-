/* ⚡ 177 MH — फास्ट फूड (01-12-2026, विक्रम जी) — window.SFF
   "बाहर से कोई आए तो इंतज़ार न करे — टक से क्लिक, बिल, नीचे टोकन।" योजना: docs/फास्ट-फूड-और-बिल-नंबर-प्रॉम्प्ट.txt
   • बटन #ffBtn सर्च और कैमरे के बीच → शीट: आज की फास्ट फूड बिक्री (साथी + मालिक दोनों), बड़ी टाइलें — टैप = 1 फुल प्लेट, "½ हाफ" अलग छोटा।
   • बिल में फास्ट फूड हो तो सेव पर टोकन नंबर (days/<d>/meta/tok) → bill.tok → छपाई में बिल के नीचे ✂ + टोकन (se-slim.js SRc.kot)।
   • बाकी फास्ट फूड (डोसा, पिज़्ज़ा…) बिलिंग से छिपे (settings.ffOffOn !== false) — डेटा नहीं बदलता। */
(function(){
"use strict";
const SFF=window.SFF={};
SFF.LIST=[{id:"ff-chowmein",half:"ff-chowmein-h",en:"CHOWMEIN",hi:"चाउमीन"},{id:"ff-momos",half:"ff-momos-h",en:"MOMOS",hi:"मोमोज़"},
  {id:"ff-pav-bhaji",en:"PAV BHAJI",hi:"पाव भाजी"},{id:"ff-extra-pav",en:"EXTRA PAV",hi:"एक्स्ट्रा पाव",extra:true}];
/* 🍽️ 03-12 (विक्रम जी, नया मेन्यू-बोर्ड): पूरा फास्ट फूड हिस्सों में — डोसा · उत्तपम · चाइनीज़ & पाव भाजी · पिज़्ज़ा · स्नैक्स।
   Swiggy/Zomato/Petpooja जैसा: ऊपर हिस्सों की पट्टी (टैप = वहीं), हर हिस्से में फोटो-टाइल, सबसे ज़्यादा बिकने वाले पर 🔥।
   [id, खोज-पैटर्न] — id न मिले तो नाम से (जैसे ऐप में बना BURGER), नया सामान नहीं बनता। योजना: docs/फास्ट-फूड-मेन्यू-प्रॉम्प्ट-03-12.txt */
SFF.MENU=[
  {k:"dosa",t:"डोसा",e:"🥞",ids:[["ff-dosa-masala"],["ff-dosa-plain"],["ff-dosa-paneer"],["ff-dosa-mix"],["ff-dosa-onion"],["ff-dosa-cheese"]]},
  {k:"uttapam",t:"उत्तपम",e:"🫓",ids:[["ff-uttapam-onion"],["ff-uttapam-ot"],["ff-uttapam-otc"]]},
  {k:"chinese",t:"चाइनीज़ · पाव भाजी",e:"🍜",ids:[["ff-chowmein"],["ff-momos"],["ff-momos-fried"],["ff-pav-bhaji"],["ff-extra-pav"]]},
  {k:"pizza",t:"पिज़्ज़ा",e:"🍕",ids:[["ff-pizza-paneer"],["ff-pizza-onion"],["ff-pizza-marg"]]},
  {k:"snacks",t:"स्नैक्स",e:"🥪",ids:[["ff-aloo-tikki"],["ff-sandwich"],["ff-burger",/\bburger\b|बर्गर/i]]},
  /* 🧃 15-12 (विक्रम जी, नया मेन्यू-बोर्ड): जूस का अलग हिस्सा — गिलास ~250 ml, खेप S-20261215-15 */
  {k:"juice",t:"जूस",e:"🧃",ids:[["ff-juice-abc"],["ff-juice-carrot"],["ff-juice-orange"],["ff-juice-mausambi"],["ff-juice-mixfruit"],["ff-juice-mixveg"],["ff-juice-banana-shake"]]}];
/* मेन्यू से बाहर (बिलिंग-ग्रिड से छिपे, खोज में मिलते हैं) */
SFF.OFF=["ff-dabeli"];
const HALF=new Set(SFF.LIST.map(f=>f.half).filter(Boolean));
const IDS=new Set([...SFF.LIST.flatMap(f=>[f.id,f.half].filter(Boolean)),...SFF.MENU.flatMap(m=>m.ids.map(x=>x[0]))]);
/* हिस्से का असली सामान (id या नाम से) — सिर्फ़ चालू वाले */
SFF.secItems=function(m){const L=[];m.ids.forEach(([id,re])=>{let x=it(id);if(!x&&re)x=(S.items||[]).find(i=>i.active!==false&&!i.virtual&&re.test(String(i.name||"")+" "+String(i.hi||"")+" "+String(i.alias||"")));
  if(x&&x.active!==false&&!L.includes(x))L.push(x)});return L};
let _mk="",_ms=null;SFF.menuSet=function(){const k=(S.items||[]).length;if(!_ms||_mk!==k){_mk=k;_ms=new Set(SFF.MENU.flatMap(m=>SFF.secItems(m).map(i=>i.id)))}return _ms};
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const LS={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
const it=id=>typeof item==="function"?item(id):null;
const price=i=>i?(typeof priceOf==="function"?priceOf(i):+i.sale||0):0;
const rsf=n=>"₹"+(Math.round((+n||0)*100)/100).toLocaleString("en-IN");
/* 🎟️ 07-12 (विक्रम जी: "कोई भी एक फास्ट फूड आइटम हो तो नीचे टोकन कटे"): पहले टोकन सिर्फ़ मेन्यू-सूची वाले सामान पर था, पर बिल में
   "FAST FOOD" हिस्सा श्रेणी (नाश्ता/फास्ट/मेला) से बनता था → बाद में जोड़ा FF सामान अकेला हो तो टोकन नहीं। अब वही नियम: मेन्यू या श्रेणी fast/mela
   (या items.kot) = टोकन; किसी सामान पर टोकन न चाहिए तो items.kot=false */
/* 🎟️ टोकन का पक्का नियम (07-12, विक्रम जी): टोकन सिर्फ़ डोसा-पॉइंट के मेन्यू (SFF.MENU/LIST — डोसा, उत्तपम, चाइनीज़, पिज़्ज़ा, बर्गर, सैंडविच)
   पर अपने-आप। दुकान का नाश्ता (कचौरी, ढोकला…) श्रेणी से कभी नहीं — सिर्फ़ जब मालिक ⚡ शीट → 🎟️ टोकन में खुद चालू करें।
   चुनाव settings/main.kotSel {id:1|0} (1 = कटेगा, 0 = नहीं) — मेन्यू वाले को भी बंद कर सकते हैं। ब्योरा docs/टोकन-नियम-प्रॉम्प्ट-07-12.txt */
SFF.kotSel=()=>{try{return (S.settings&&S.settings.kotSel)||{}}catch(e){return {}}};
const kBase=id=>{const f=SFF.LIST.find(x=>x.half===id);return f?f.id:id};
SFF.kotDef=id=>IDS.has(id)||SFF.menuSet().has(id);
SFF.isKot=l=>{if(!l)return false;const id=kBase(typeof l==="string"?l:l.id);if(!id||String(id).startsWith("sx-")||(typeof l==="object"&&l.sx))return false;
  {const t0=it(id);if(t0&&typeof isTob==="function"&&isTob(t0))return false}/* 🔒 11-12 ऑडिट-2: तम्बाकू कभी रसोई-टोकन पर नहीं (असली नाम छप जाता) */
  {const m0=it(id);if(m0&&m0.cat==="mela"&&typeof S!=="undefined"&&(S.settings||{}).melaKot!==false)return true}/* 🎪 30-12 शाम (विक्रम जी): मेले के हर आइटम का अलग टोकन अपने-आप; मालिक मेला-शीट से बंद कर सकें */
  const v=SFF.kotSel()[id];if(v===1||v===true)return true;if(v===0||v===false)return false;
  const i=it(id)||{};if(i.kot===false)return false;if(i.kot===true)return true;return SFF.kotDef(id)};
/* चुनने की सूची: मेन्यू + दुकान का फास्ट/नाश्ता + जिन पर पहले से चुनाव है */
SFF.kotList=function(){const seen=new Set(),L=[],m=SFF.kotSel();const push=i=>{if(i&&i.id&&!seen.has(i.id)&&!HALF.has(i.id)){seen.add(i.id);L.push(i)}};
  SFF.MENU.forEach(x=>SFF.secItems(x).forEach(push));
  (S.items||[]).forEach(i=>{if(!i||i.active===false||i.virtual||String(i.id).startsWith("sx-"))return;let c=i.cat;try{if(typeof mcat==="function")c=mcat(i)}catch(e){}
    if(c==="fast"||c==="mela"||m[i.id]!=null||i.kot===true)push(i)});return L};
SFF.kotMode=false;
SFF.kotHTML=function(){const L=SFF.kotList(),on=L.filter(i=>SFF.isKot(i)),off=L.filter(i=>!SFF.isKot(i)),own=!!S.isOwner;
  const row=i=>{const k=SFF.isKot(i),ph=window.SE&&SE.photoSrc?SE.photoSrc(i):"",def=SFF.kotDef(i.id);
    return `<button type="button" class="kt-r${k?" on":""}" ${own?`data-kott="${esc(i.id)}"`:"disabled"} role="switch" aria-checked="${k}" aria-label="${esc(i.short||i.name)} — टोकन ${k?"कटेगा":"नहीं"}">
      <span class="kt-i">${ph?`<img src="${esc(ph)}" alt="" loading="lazy" onerror="this.remove()">`:esc(i.emoji||"🍽️")}</span><b>${esc(i.short||i.name)}${i.hi?`<small>${esc(i.hi)}</small>`:""}</b>
      <em>${def?"मेन्यू":"दुकान"}</em><span class="kt-sw" aria-hidden="true"></span></button>`};
  return `<div class="kt-h"><b>🎟️ किसका टोकन कटेगा?</b><button type="button" class="chip" data-ffkot>✓ हो गया</button></div>
  <p class="note kt-n">${own?"टैप करके चालू/बंद करें। हरा 🎟️ = बिल के नीचे रसोई का टोकन छपेगा।":"यह चुनाव सिर्फ़ विक्रम जी बदल सकते हैं।"} दुकान का नाश्ता (कचौरी, ढोकला…) अपने-आप कभी नहीं।</p>
  <h4 class="kt-g">🎟️ टोकन कटेगा <small>${on.length}</small></h4><div class="kt-l">${on.map(row).join("")||'<p class="note">कोई नहीं</p>'}</div>
  <h4 class="kt-g">बिना टोकन <small>${off.length}</small></h4><div class="kt-l">${off.map(row).join("")||'<p class="note">कोई नहीं</p>'}</div>`};
SFF.kotToggle=function(id){if(!S.isOwner||!id)return;const m={...SFF.kotSel()},nv=SFF.isKot(id)?0:1;m[id]=nv;
  S.settings=S.settings||{};S.settings.kotSel=m;try{saveSetting({kotSel:m,kotAt:Date.now()})}catch(e){}return nv};
SFF.isHalf=l=>!!l&&HALF.has(l.id||l);
SFF.plateTag=l=>{if(!l)return "";if(HALF.has(l.id))return "HALF PLATE";const i=it(l.id);const f=SFF.LIST.find(x=>x.id===l.id);if(f&&!f.extra&&(!i||i.unit==="pl"))return "FULL PLATE";return ""};
/* बिलिंग-ग्रिड से छिपाना: बंद फास्ट फूड हमेशा; हाफ प्लेट सिर्फ़ बिना खोज */
SFF.offOn=()=>{try{return !S.settings||S.settings.ffOffOn!==false}catch(e){return true}};
SFF.hide=function(i,q){if(!i)return false;if(SFF.offOn()&&SFF.OFF.includes(i.id))return true;if(q)return false;if(HALF.has(i.id))return true;
  /* 🍬 01-12 (विक्रम जी): मिठाई में सिर्फ़ काउंटर पर मौजूद (बाकी सिर्फ़ खोज में) — आदमी कन्फ्यूज़ न हो */
  /* लेबल/भाव-मोड और ⭐/कम-स्टॉक/एक्सपायरी फ़िल्टर में सब मिठाई दिखे */
  if(S.lblMode||S.rateMode||["fav","low","exp"].includes(S.flt))return false;
  return typeof mcat==="function"&&mcat(i)==="mithai"&&!SFF.ctrSet().has(i.id)};
/* ================= 🍬 मिठाई काउंटर (जो अभी काउंटर पर है) ================= */
/* 01-12 (2, विक्रम जी): काउंटर पर अभी — मिल्क केक, वाइट पेड़ा, चॉकलेट बर्फी, गुलाब जामुन, काजू कतली, मोतीचूर, बेसन लड्डू, वाइट बर्फी, केसर बर्फी,
   गोंद लड्डू + पेस्ट्री, केक; पहले वाले (कचौरी, ढोकला, जलेबी, पेड़ा, रसमलाई, पैटीज़, पनीर) भी रहें */
SFF.CTR_DEF=[["ms-milk-cake"],["ms-white-peda"],["ms-choco-barfi"],["ms-gulab-jamun"],["ms-kaju-katli"],["ms-motichoor"],["ms-besan-laddu"],
  ["ms-white-barfi",/white\s*barfi|milk\s*barfi|safed\s*barfi|सफ़?ेद\s*बर्फ|वाइट\s*बर्फ/i],["ms-kesar-barfi"],["ms-gond-laddu",/gond|गोंद/i],["ms-pastry"],["ms-cake-half"],["ms-cake-1kg"],
  ["ff-kachori"],["ff-dhokla"],["ms-jalebi"],["ms-kesar-peda"],["ms-rasmalai"],["ff-patties"],["ms-paneer"]];
SFF.CTR_V=2;SFF.CTR_NEW=["ms-white-peda","ms-choco-barfi","ms-white-barfi","ms-kesar-barfi","ms-gond-laddu","ms-pastry","ms-cake-half","ms-cake-1kg"];
SFF.ctrDef=function(){const L=[];SFF.CTR_DEF.forEach(([id,re])=>{let x=id&&it(id);if(!x&&re)x=(S.items||[]).find(i=>i.active!==false&&!i.virtual&&(typeof mcat!=="function"||mcat(i)==="mithai")&&re.test(String(i.name||"")+" "+String(i.hi||"")+" "+String(i.alias||"")));if(x&&!L.includes(x.id))L.push(x.id)});return L};
SFF.ctrIds=function(){let L=null;try{L=S.settings&&Array.isArray(S.settings.counter)?S.settings.counter.slice():null}catch(e){}
  if(!L)L=SFF.ctrDef();
  /* मालिक ने पहले काउंटर बदला हो तो भी नई मिठाई (CTR_NEW) एक बार जुड़ जाए — मालिक के फोन से settings में (ctrV) */
  else if((+(S.settings||{}).ctrV||0)<SFF.CTR_V){const add=SFF.CTR_NEW.filter(id=>it(id)&&!L.includes(id));if(add.length||S.isOwner){L=[...L,...add];if(S.isOwner&&!S.demo&&S.db&&SFF.CTR_NEW.every(id=>it(id))){/* खेप उतरने के बाद ही पक्का */try{S.db.doc("settings/main").set({counter:L,ctrV:SFF.CTR_V},{merge:true});S.settings.counter=L;S.settings.ctrV=SFF.CTR_V}catch(e){}}}}
  return L.filter(id=>{const x=it(id);return x&&x.active!==false})};
let _cs=null,_ck="";SFF.ctrSet=function(){const k=JSON.stringify((typeof S!=="undefined"&&S.settings&&S.settings.counter)||"")+"|"+((S.items||[]).length);if(!_cs||_ck!==k){_ck=k;_cs=new Set(SFF.ctrIds())}return _cs};
SFF.rank=i=>SFF.ctrSet().has(i.id)?1:0;
/* बिकने के हिसाब से ऊपर (पिछले 7 दिन — S.top7) */
SFF.ctrSorted=function(){const ids=SFF.ctrIds(),t=(typeof S!=="undefined"&&S.top7)||{};return ids.map((id,n)=>[id,n]).sort((a,b)=>((t[b[0]]||0)-(t[a[0]]||0))||a[1]-b[1]).map(x=>x[0])};
/* 🎟️ टोकन नंबर — दिन में 1 से, सब फोन एक क्रम (बिना नेट: इस फोन का अपना आगे) */
SFF.reserveTok=async function(){const d=today(),k="se_tok_"+d,loc=+LS.get(k)||0;
  if(!S.demo&&S.db&&navigator.onLine!==false){try{const ref=S.db.doc("days/"+d+"/meta/tok");
    const n=await Promise.race([S.db.runTransaction(async t=>{const g=await t.get(ref);const n=Math.max(g.exists?(+g.data().n||0):0,loc)+1;t.set(ref,{n,ts:Date.now()},{merge:true});return n}),new Promise((_,r)=>setTimeout(()=>r(new Error("t")),4000))]);
    if(n>=1){LS.set(k,String(n));return n}}catch(e){}}
  const n=Math.max(loc,(S.dayBills||[]).reduce((a,b)=>Math.max(a,+b.tok||0),0))+1;LS.set(k,String(n));return n};
/* 🔥 आज की फास्ट फूड बिक्री — सब साथियों की (हौसले के लिए), रद्द छोड़कर */
SFF.stats=function(){const r={amt:0,plates:0,full:0,half:0,bills:0,toks:0,by:{}};const d=today();
  (S.dayBills||[]).filter(b=>b&&!b.cancelled&&b.mode!=="inst"&&(b.date||d)===d).forEach(b=>{let has=0;(b.lines||[]).forEach(l=>{if(!SFF.isKot(l))return;has=1;r.amt+=+l.amt||0;
    const q=+l.qty||0;if(SFF.plateTag(l)){r.plates+=q;HALF.has(l.id)?r.half+=q:r.full+=q}r.by[l.id]=(r.by[l.id]||0)+q});if(has){r.bills++;if(b.tok)r.toks++}});
  r.amt=Math.round(r.amt);return r};

/* 🎯 08-12 (विक्रम जी): "रोज़ फास्ट फूड ₹10,000 और मिठाई-काउंटर ₹10,000 — आज और कल की बिक्री दिखे, साथी को भी, ताकि डोसा वाले पर दबाव रहे"।
   फास्ट फूड = ⚡ शीट का मेन्यू (SFF.kotDef), मिठाई = 🍬 मिठाई काउंटर (SFF.ctrSet: मिठाई, पनीर…)। लक्ष्य settings.segGoal {ff,mt} (मालिक बदले)।
   आज = S.dayBills (सबके फोन में पहले से); कल = days/<कल>/bills एक बार पढ़कर फोन में (LS se_seg_<तारीख>) — दिन में एक ही पढ़ाई।
   "कल इसी समय तक" से तुलना = सही दबाव (सुबह 10 बजे ₹10,000 से तुलना बेमानी)। ब्योरा docs/बिक्री-लक्ष्य-प्रॉम्प्ट-08-12.txt */
SFF.goal=()=>{const g=(typeof S!=="undefined"&&S.settings&&S.settings.segGoal)||{};return {ff:+g.ff||10000,mt:+g.mt||10000}};
const okBill=b=>b&&!b.cancelled&&b.mode!=="inst";
const minOf=ts=>{const t=new Date(+ts||0);return t.getHours()*60+t.getMinutes()};
/* एक बिल → [मिनट, फास्ट ₹, मिठाई ₹] */
SFF.segRow=function(b){let f=0,m=0;const cs=SFF.ctrSet();(b.lines||[]).forEach(l=>{if(!l||l.sx)return;const a=+l.amt||0;if(SFF.kotDef(l.id))f+=a;else if(cs.has(l.id))m+=a});return [minOf(b.ts||b.at||0),Math.round(f),Math.round(m)]};
SFF.segSum=(rows,upto)=>rows.reduce((r,x)=>{if(upto==null||x[0]<=upto){r.ff+=x[1];r.mt+=x[2];if(x[1])r.fb++;if(x[2])r.mb++}return r},{ff:0,mt:0,fb:0,mb:0});
SFF.segToday=function(){const d=today();return (S.dayBills||[]).filter(b=>okBill(b)&&(b.date||d)===d).map(SFF.segRow)};
SFF.yday=null;SFF._yl=0;
SFF.loadYday=async function(){const y=new Date();y.setDate(y.getDate()-1);const yd=today(y),k="se_seg_"+yd;
  try{const c=JSON.parse(localStorage.getItem(k)||"null");if(c&&Array.isArray(c.r)){SFF.yday=c.r;return}}catch(e){}
  if(SFF._yl||S.demo||!S.db)return;SFF._yl=1;
  try{const q=await S.db.collection("days/"+yd+"/bills").get();const r=q.docs.map(x=>x.data()).filter(okBill).map(SFF.segRow);SFF.yday=r;
    try{Object.keys(localStorage).filter(x=>x.startsWith("se_seg_")&&x!==k).forEach(x=>localStorage.removeItem(x));localStorage.setItem(k,JSON.stringify({r}))}catch(e){}
    SFF.redrawGoal()}catch(e){SFF._yl=0}};
const rsg=v=>"₹"+Math.round(+v||0).toLocaleString("en-IN");
/* 📏 08-12 (दूसरा रूप, विक्रम जी: "छोटी जगह, डेटा रिपीट न हो, सिर्फ़ अभी की बिक्री; मिठाई वाला मिठाई में, फास्ट फूड वाला फास्ट फूड में; कितने टोकन कटे, अगला नंबर")
   हर हिस्से की एक पतली पट्टी: ₹आज · 🎯% (लक्ष्य) · ▲▼ कल इसी समय से · (फास्ट फूड में) 🎟️ कटे · अगला # · नीचे 4px पट्टी + कल का निशान */
SFF.tokInfo=function(){const d=today();const T=(S.dayBills||[]).filter(b=>okBill(b)&&(b.date||d)===d&&+b.tok>0).map(b=>+b.tok);
  let last=T.length?Math.max(...T):0;try{last=Math.max(last,+LS.get("se_tok_"+d)||0)}catch(e){}return {n:new Set(T).size,last,next:last+1}};
SFF.stripHTML=function(k){try{if(!SFF.yday)setTimeout(()=>SFF.loadYday(),0)}catch(e){}
  const G=SFF.goal(),now=minOf(Date.now()),T=SFF.segSum(SFF.segToday()),Y=SFF.yday?SFF.segSum(SFF.yday):null,YN=SFF.yday?SFF.segSum(SFF.yday,now):null;
  const v=T[k],g=G[k],p=Math.round(v/g*100),pw=Math.min(100,p),df=YN?v-YN[k]:null,yp=Y?Math.min(100,Math.round(Y[k]/g*100)):null,cls=p>=100?"ok":p>=60?"mid":"low";
  const nm=k==="ff"?"फास्ट फूड":"मिठाई काउंटर",gk=rsg(g).replace(/^₹(\d+),000$/,"₹$1k").replace(/^₹(\d+),(\d)00$/,"₹$1.$2k");
  const dfH=df!=null?`<span class="sgs-d ${df>=0?"up":"dn"}" title="कल इसी समय से">${df>=0?"▲":"▼"} ${rsg(Math.abs(df))}<small> कल से</small></span>`:`<span class="sgs-d">कल का…</span>`;
  const gTag=S.isOwner?`button type="button" data-sgedit="${k}" aria-label="लक्ष्य बदलें"`:"div";
  let cells=`<div class="sgc"><i aria-hidden="true">📈</i><span>आज की बिक्री</span><b class="sgs-v">${rsg(v)}</b>${dfH}</div>
    <${gTag} class="sgc sgs-g"><i aria-hidden="true">🎯</i><span>लक्ष्य ${gk}</span><b>${p}%</b><em class="sgs-bar" aria-hidden="true"><u style="width:${pw}%"></u>${yp!=null?`<s style="left:${yp}%"></s>`:""}</em></${S.isOwner?"button":"div"}>`;
  if(k==="ff"){const t=SFF.tokInfo();cells+=`<div class="sgc sgs-t"><i aria-hidden="true">🎟️</i><span>टोकन कटे</span><b>${t.n}</b></div><div class="sgc sgs-t"><i aria-hidden="true">🔢</i><span>अगला टोकन</span><b>#${t.next}</b></div>`}
  return `<div class="sgs ${cls} sg${k}" id="${k==="ff"?"ffGoal":"mtGoal"}" role="group" aria-label="${nm}: आज ${rsg(v)}, लक्ष्य ${rsg(g)} का ${p}%${df!=null?(df>=0?", कल इसी समय से "+rsg(df)+" आगे":", कल इसी समय से "+rsg(-df)+" पीछे"):""}">${cells}</div>`};
SFF.goalHTML=()=>SFF.stripHTML("ff");
SFF.redrawGoal=function(){["ff","mt"].forEach(k=>{const e=document.getElementById(k==="ff"?"ffGoal":"mtGoal");if(e)e.outerHTML=SFF.stripHTML(k)})};
SFF.goalEdit=function(k){const g=SFF.goal(),b=document.getElementById(k==="mt"?"mtGoal":"ffGoal");if(!b||!S.isOwner)return;document.querySelectorAll(".sg-ed").forEach(x=>x.remove());
  b.insertAdjacentHTML("afterend",`<div class="sg-ed"><label>⚡ ₹<input id="sgF" inputmode="numeric" value="${g.ff}" aria-label="फास्ट फूड का रोज़ का लक्ष्य"></label><label>🍬 ₹<input id="sgM" inputmode="numeric" value="${g.mt}" aria-label="मिठाई का रोज़ का लक्ष्य"></label><button type="button" data-sggsave>✓ सेव</button></div>`)};
const inCart=id=>(S.cart||[]).filter(l=>l.id===id).reduce((a,l)=>a+(+l.qty||0),0);
SFF.html=function(){if(SFF.kotMode)return SFF.kotHTML();const st=SFF.stats(),fp=st.plates?Math.round(st.full/st.plates*100):0,t7=(typeof S!=="undefined"&&S.top7)||{};
  const tile=i=>{const f=SFF.LIST.find(x=>x.id===i.id),h=f&&f.half&&it(f.half),ph=window.SE&&SE.photoSrc?SE.photoSrc(i):"",n=inCart(i.id),nh=h?inCart(h.id):0;
    const nm=String(i.short||i.name||"").replace(/\s*PLATE\s*\(8PC\)/i," (8 PC)");
    return `<div class="ff-t${f&&f.extra?" ex":""}"><button type="button" class="ff-full" data-ffadd="${esc(i.id)}" aria-label="${esc(nm)} जोड़ें">
      <span class="ff-ph">${ph?`<img src="${esc(ph)}" alt="" loading="lazy" onerror="this.remove()">`:""}<i>${esc(i.emoji||"🍽️")}</i></span>${i._hot?`<em class="ff-hot">🔥 सबसे ज़्यादा</em>`:""}${SFF.isKot(i)?`<em class="ff-kt" title="इसका टोकन कटेगा" aria-label="टोकन">🎟️</em>`:""}
      <b>${esc(nm)}</b>${i.hi?`<small>${esc(i.hi)}</small>`:""}<span class="ff-p"><span class="ff-pr">${rsf(price(i))}</span>${n?"":""}</span></button>
      ${n?`<span class="ff-st" role="group" aria-label="${esc(nm)}: बिल में ${n}"><button type="button" data-ffdec="${esc(i.id)}" aria-label="${esc(nm)} एक कम">−</button><b>${n}</b><small>${rsf(n*price(i))}</small><button type="button" data-ffinc="${esc(i.id)}" aria-label="${esc(nm)} एक और">+</button></span>`:`<span class="ff-add" aria-hidden="true">+ Add</span>`}
      ${h&&h.active!==false?`<button type="button" class="ff-half" data-ffadd="${esc(h.id)}">½ हाफ ${rsf(price(h))}${nh?` · ${nh}`:""}</button>`:""}</div>`};
  const secs=SFF.MENU.map(m=>{const L=SFF.secItems(m);if(!L.length)return "";let top=null;L.forEach(i=>{i._hot=false;if((t7[i.id]||0)>0&&(!top||(t7[i.id]||0)>(t7[top.id]||0)))top=i});if(top&&L.length>2)top._hot=true;
    const sel=L.reduce((a,i)=>a+inCart(i.id)+(SFF.LIST.find(x=>x.id===i.id&&x.half)?inCart(SFF.LIST.find(x=>x.id===i.id).half):0),0);
    return `<section class="ff-sec" id="ffs-${m.k}"><h4><span aria-hidden="true">${m.e}</span>${esc(m.t)}<small>${L.length} आइटम${sel?` · बिल में ${sel}`:""}</small></h4><div class="ff-grid">${L.map(tile).join("")}</div></section>`}).join("");
  const nav=SFF.MENU.filter(m=>SFF.secItems(m).length).map(m=>`<button type="button" class="ff-nv" data-ffnav="${m.k}">${m.e} ${esc(m.t)}</button>`).join("")+`<button type="button" class="ff-nv mt" data-ffnav="mt">🍬 मिठाई</button>`;
  const cartN=(S.cart||[]).length,cartT=(S.cart||[]).reduce((a,l)=>a+(+l.amt||0),0);
  /* 📏 03-12 (4) (विक्रम जी: "थोड़ा छोटा, ज़्यादा तामझाम ना हो") — आँकड़े एक पतली पट्टी में, शाबाश-लाइन हटी; बिल-बटन + जुड़े सामान की पट्टी नीचे #ffFoot में */
  void cartN;void cartT;
  void fp;return SFF.goalHTML()+`
  <nav class="ff-nav" aria-label="मेन्यू के हिस्से">${nav}</nav>${secs}`};
SFF.moreHTML=function(){return `<h4 class="ff-mh">⚙️ और काम</h4><button type="button" class="big ghost ff-ktb" data-ffkot>🎟️ टोकन किसका कटे — चुनें</button><div class="row2" style="margin:8px 0 0"><button type="button" class="big ghost" data-ffcodes>🏷️ बारकोड छापें</button><button type="button" class="big ghost" data-prnsheet>🖨️ प्रिंटर</button></div>
  ${S.isOwner?`<div class="seg" style="margin-top:8px"><span class="note" style="align-self:center">मेन्यू से बाहर वाले (दाबेली)</span><button class="chip" data-ffoff="1" aria-pressed="${SFF.offOn()}">छिपे</button><button class="chip" data-ffoff="0" aria-pressed="${!SFF.offOn()}">दिखें</button></div>
  <p class="note" style="margin:4px 0 0">भाव बदलना: ✏️ भाव बदलें से (हाफ प्लेट भी) — हर बदलाव priceLog में। फोटो: सुधार → 📸 फोटो नहीं।</p>`:""}`};
/* 🧾 03-12 (4) (विक्रम जी): "ऐड होते ही नीचे दिखे… कम करने / हटाने का भी ऑप्शन" — शीट के नीचे चिपकी पट्टी:
   बिल का हर सामान हिस्सों में (⚡ फास्ट फूड / 🍬 मिठाई / 🥛 दूध-दही·अन्य / 🛒 किराना / 🥬 सब्ज़ी — billSegs, index.html), हर पंक्ति पर − गिनती + और ✕; नीचे "बिल बनाएँ" */
SFF.footHTML=function(){const C=(S.cart||[]).map((l,i)=>({...l,_i:i}));const N=C.length,T=C.reduce((a,l)=>a+(+l.amt||0),0);
  const G=N?(typeof billSegs==="function"?billSegs(C):[{k:"all",e:"🧾",t:"बिल",lines:C,sum:T}]):[];
  const nmOf=l=>String(typeof appNm==="function"?appNm(l):l.name||"").replace(/\s*PLATE\s*\(8PC\)/i," (8)");
  const row=l=>{const pc=l.unit!=="kg"&&!l.changed&&!l.free&&!l.pcs,i=it(l.id),ph=i&&window.SE&&SE.photoSrc?SE.photoSrc(i):"";
    return `<div class="ffc-r"><span class="ffc-i">${ph?`<img src="${esc(ph)}" alt="" loading="lazy" onerror="this.remove()">`:esc(l.emoji||"🍽️")}</span><b>${esc(nmOf(l))}${SFF.isKot(l)?` <i class="ff-kt2" title="टोकन कटेगा">🎟️</i>`:""}</b>
      ${pc?`<span class="ffc-q"><button type="button" data-ffdec="${esc(l.id)}" aria-label="एक कम">−</button><em>${l.qty}</em><button type="button" data-ffinc="${esc(l.id)}" aria-label="एक और">+</button></span>`:`<em class="ffc-w">${esc(typeof fq==="function"?fq(l.qty,l.unit):String(l.qty))}</em>`}
      <span class="ffc-a">${rsf(l.amt)}</span><button type="button" class="ffc-x" data-ffdel="${l._i}" aria-label="${esc(nmOf(l))} हटाएँ">✕</button></div>`};
  return `${N?`<div class="ff-cart" aria-label="बिल में जुड़ा सामान">${G.map(g=>`<div class="ffc-g ffc-${g.k}"><span class="ffc-h">${g.e} ${esc(g.t)} <small>${g.lines.length} · ${rsf(g.sum)}</small></span>${g.lines.map(row).join("")}</div>`).join("")}</div>`:""}
  <button type="button" class="big ff-go" data-ffgo ${N?"":"disabled"} aria-label="बिल बनाएँ${N?" — "+N+" सामान, "+rsf(T):""}"><span class="fg-c" aria-hidden="true">🛒${N?`<i>${N}</i>`:""}</span><span class="fg-t"><b>${N?N+" आइटम":"कुछ नहीं जुड़ा"}</b><small>${C.some(l=>SFF.isKot&&SFF.isKot(l))?"🎟️ टोकन भी कटेगा":N?"बिल देखें ऊपर":"टाइल दबाकर जोड़ें"}</small></span><span class="fg-a">${N?rsf(T):""}</span><span class="fg-b">🧾 बिल बनाएँ →</span></button>`};
/* 🍬 मिठाई काउंटर का हिस्सा — फास्ट फूड के नीचे (स्क्रॉल) और 🍬 बटन से सीधा यहीं */
SFF.edit=false;SFF.eq="";
const unitT=i=>i.unit==="kg"?"/kg":i.unit==="pl"?"/प्लेट":"/पीस";
SFF.mtHTML=function(){const ids=SFF.ctrSorted();
  const tiles=ids.map(id=>{const i=it(id);if(!i)return "";const ph=window.SE&&SE.photoSrc?SE.photoSrc(i):"",n=inCart(id);
    return `<div class="mt-t"><button type="button" class="mt-b" data-mtadd="${esc(id)}" aria-label="${esc(i.name)} जोड़ें">${ph?`<img src="${esc(ph)}" alt="" loading="lazy">`:`<i>${esc(i.emoji||"🍬")}</i>`}${n?`<em class="ff-n">${Math.round(n*100)/100}</em>`:`<span class="mt-pl" aria-hidden="true">+ Add</span>`}
      <b>${esc(String(i.short||i.name).replace(/^(DG|SHAHI|ALWAR|CRISPY|KESAR|KESARIYA|MARWARI|MALAI|VEG)\s+/i,""))}</b><span>${rsf(price(i))}${unitT(i)}${typeof pcRateOf==="function"&&pcRateOf(i)?" · "+rsf(pcRateOf(i))+"/पीस":""}</span></button>
      ${typeof pcRateOf==="function"&&pcRateOf(i)&&!SFF.edit?`<button type="button" class="mt-pc" data-mtpc="${esc(id)}" aria-label="${esc(i.name)} एक पीस जोड़ें">+1 पीस ${rsf(pcRateOf(i))}</button>`:""}
      ${SFF.edit?`<button type="button" class="mt-x" data-mtrm="${esc(id)}" aria-label="काउंटर से हटाएँ">✕</button>`:""}</div>`}).join("");
  let add="";if(SFF.edit){const q=SFF.eq.trim().toLowerCase(),have=new Set(ids);
    const R=q?(S.items||[]).filter(i=>i.active!==false&&!i.virtual&&!have.has(i.id)&&(String(i.name).toLowerCase().includes(q)||String(i.hi||"").includes(SFF.eq.trim())||String(i.alias||"").toLowerCase().includes(q))).slice(0,12):[];
    add=`<div class="mt-add"><input class="inp" id="mtQ" value="${esc(SFF.eq)}" placeholder="🔍 दुकान का सामान खोजें (जो सर्च में मिलता है) → ＋ से काउंटर में" autocomplete="off">
      ${R.map(i=>`<button type="button" class="mt-r" data-mtput="${esc(i.id)}">＋ ${esc(i.name)} <small>${rsf(price(i))}${unitT(i)}</small></button>`).join("")}${q&&!R.length?`<p class="note">दुकान में नहीं मिला — यहाँ सिर्फ़ ऐप में पहले से मौजूद सामान जुड़ता है</p>`:""}</div>`}
  return `<div class="mt-h" id="mtSec"><b>🍬 मिठाई काउंटर</b><span>${ids.length} आइटम · किलो वाली पर मात्रा पूछेगा</span>${S.isOwner?`<button type="button" class="chip" data-mtedit aria-pressed="${SFF.edit}">${SFF.edit?"✓ हो गया":"＋ जोड़ें / ✕ हटाएँ"}</button>`:""}</div>${SFF.stripHTML("mt")}
  ${add}<div class="mt-grid">${tiles||'<p class="note">काउंटर खाली — ✏️ से मिठाई जोड़ें</p>'}</div>
  <p class="note" style="margin:6px 2px 0">बाकी मिठाई बिलिंग में नहीं दिखती — सर्च में मिलती है (काउंटर वाली सबसे ऊपर)। मिठाई पर टोकन नहीं।</p>`};
SFF.saveCtr=function(ids){try{saveSetting({counter:ids})}catch(e){}if(S.settings)S.settings.counter=ids;_cs=null};
SFF.sheet=function(to){SFF.kotMode=false;const sh=document.getElementById("sheet");if(!sh)return;if(S.tab!=="bill"){S.tab="bill";try{showTab()}catch(e){}}
  sh.innerHTML=`<div class="scrim" data-close><div class="sheet px ff-sh" role="dialog" aria-label="फास्ट फूड और मिठाई"><div class="grab"></div>
  <div class="sh-head"><h3>⚡ फास्ट फूड · 🍬 मिठाई <small class="note">टैप = जोड़ें</small></h3><button class="x" data-close aria-label="बंद करें">✕</button></div><div id="ffBody">${SFF.html()}</div><div id="mtBody">${SFF.mtHTML()}</div><div id="ffMore">${SFF.moreHTML()}</div><div id="ffFoot" class="ff-foot">${SFF.footHTML()}</div></div></div>`;
  /* ✕ / बाहर दबाने पर बंद (01-12: पहले यह शीट बंद नहीं होती थी — onclick नहीं लगा था) */
  sh.onclick=e=>{if(e.target.matches("[data-close]")||e.target.closest(".x[data-close]")){closeSheet();return}};
  sh.oninput=e=>{if(e.target&&e.target.id==="mtQ"){SFF.eq=e.target.value;const pos=e.target.selectionStart;redrawMt();const q=document.getElementById("mtQ");if(q){q.focus();try{q.setSelectionRange(pos,pos)}catch(x){}}}};
  if(to==="mt")setTimeout(()=>{const m=document.getElementById("mtSec");if(m)m.scrollIntoView({block:"start",behavior:"smooth"})},60)};
const redrawMt=()=>{const b=document.getElementById("mtBody");if(b)b.innerHTML=SFF.mtHTML()};
const redrawFoot=()=>{const f=document.getElementById("ffFoot");if(f){const L=f.querySelector(".ff-cart"),st=L?L.scrollTop:0;f.innerHTML=SFF.footHTML();const L2=f.querySelector(".ff-cart");if(L2)L2.scrollTop=st}};
const redraw=()=>{const b=document.getElementById("ffBody");if(b)b.innerHTML=SFF.html();["mtBody","ffMore","ffFoot"].forEach(x=>{const e=document.getElementById(x);if(e)e.hidden=!!SFF.kotMode});redrawMt();redrawFoot();try{window.SDP&&SDP.redraw()}catch(e){}const m=document.getElementById("ffMore");if(m)m.innerHTML=SFF.moreHTML()};
SFF.redraw=()=>redraw();
SFF.add=function(id){const i=it(id);if(!i){toast&&toast("यह सामान अभी ऐप में नहीं आया — विक्रम जी एक बार ऐप अपडेट करें");return}
  try{quickAdd(i,1)}catch(e){}try{beep(true)}catch(e){}
  if(HALF.has(id)){const f=SFF.LIST.find(x=>x.half===id),fi=f&&it(f.id),d=fi?price(fi)-price(i):0;if(d>0&&typeof toast==="function")toast(`💡 फुल प्लेट सिर्फ़ ${rsf(d)} और — ग्राहक को फुल बताइए`)}
  redraw()};
/* 🏷️ फास्ट फूड के बारकोड — 2 इंच प्रिंटर पर, काउंटर पर चिपकाने को (स्कैन = वही सामान, 4 अंक कोड) */
SFF.codesCanvas=function(){const W=(window.SE&&SE.printer&&SE.printer.width)||384,k=W/384,px=n=>Math.round(n*k);const c=document.createElement("canvas");c.width=W;c.height=6000;const x=c.getContext("2d");
  x.fillStyle="#fff";x.fillRect(0,0,W,c.height);x.fillStyle="#000";x.textBaseline="top";let y=px(8);const F='"Baloo 2","Mukta",sans-serif';
  const C=(t,sz,w)=>{x.font=`${w||800} ${sz}px ${F}`;const tw=x.measureText(t).width;x.fillText(t,(W-tw)/2,y);y+=Math.round(sz*1.2)};
  C("177 MH · FAST FOOD CODES",px(18));y+=px(4);
  [...new Set([...SFF.MENU.flatMap(m=>SFF.secItems(m).flatMap(i=>{const f=SFF.LIST.find(x=>x.id===i.id);return [i.id,f&&f.half].filter(Boolean)}))])].map(it).filter(i=>i&&i.active!==false&&String(i.code||"").trim()).forEach(i=>{
    x.fillRect(px(10),y,W-px(20),px(2));y+=px(8);C(String(i.short||i.name).toUpperCase()+(HALF.has(i.id)?" · HALF":""),px(20));C(rsf(price(i)),px(16),700);
    if(window.JsBarcode){try{const bc=document.createElement("canvas");JsBarcode(bc,String(i.code),{format:"CODE128",width:3,height:px(60),displayValue:true,fontSize:px(18),margin:0,background:"#fff",lineColor:"#000"});x.imageSmoothingEnabled=false;x.drawImage(bc,Math.round((W-bc.width)/2),y);y+=bc.height+px(10)}catch(e){}}});
  y+=px(14);const out=document.createElement("canvas");out.width=W;out.height=y;out.getContext("2d").drawImage(c,0,0);return out};
SFF.printCodes=async function(){const cv=SFF.codesCanvas();
  try{if(SE.canDirect("bill")&&SE.printer.addr){await SE.rawPrint(SE.printer.addr,SE.printer.type==="tspl"?SE.tspl(cv,{gap:0}):SE.escpos(cv),"bill");toast("🏷️ बारकोड छप रहे हैं — काउंटर पर चिपकाएँ");return}}catch(e){toast(e.msg||("नहीं छपा: "+(e.message||"")));return}
  const sh=document.getElementById("sheet");sh.innerHTML=`<div class="scrim" data-close><div class="sheet px" role="dialog" aria-label="बारकोड"><div class="grab"></div><div class="sh-head"><h3>🏷️ फास्ट फूड बारकोड</h3><button class="x" data-close>✕</button></div><p class="note">प्रिंटर नहीं जुड़ा — यह तस्वीर छापें/स्क्रीनशॉट लें।</p><img src="${cv.toDataURL()}" style="width:100%;max-width:300px;display:block;margin:auto;background:#fff"></div></div>`;sh.onclick=e=>{if(e.target.matches("[data-close]")||e.target.closest(".x[data-close]"))closeSheet()}};
document.addEventListener("click",e=>{const t=e.target;let b;
  if(t.closest("#ffBtn")){SFF.sheet();return}
  if(t.closest("#mtBtn")){SFF.sheet("mt");return}
  if((b=t.closest("[data-mtadd]"))){const i=it(b.dataset.mtadd);if(!i)return;if(!(price(i)>0)){toast&&toast("इसका भाव ₹0 है — ✏️ भाव बदलें से भाव डालें");return}
    if(typeof isPc==="function"&&isPc(i.unit)){try{quickAdd(i,1)}catch(x){}try{beep(true)}catch(x){}redraw()}else{try{openQty(i)}catch(x){}}return}
  if((b=t.closest("[data-mtpc]"))){const i=it(b.dataset.mtpc);if(i&&typeof addPcs==="function"){addPcs(i,1,null,1);redraw()}return}
  if(t.closest("[data-mtedit]")&&S.isOwner){SFF.edit=!SFF.edit;SFF.eq="";redrawMt();return}
  if((b=t.closest("[data-mtrm]"))&&S.isOwner){SFF.saveCtr(SFF.ctrIds().filter(x=>x!==b.dataset.mtrm));redrawMt();try{renderBill()}catch(x){}return}
  if((b=t.closest("[data-mtput]"))&&S.isOwner){SFF.saveCtr([...SFF.ctrIds(),b.dataset.mtput]);SFF.eq="";redrawMt();try{renderBill()}catch(x){}return}
  if((b=t.closest("[data-ffadd]"))){SFF.add(b.dataset.ffadd);return}
  /* − / + / ✕ (03-12 (4)) — टाइल पर − और नीचे की पट्टी; हटाया = मालिक की मंज़ूरी (rmLog) */
  if((b=t.closest("[data-ffdec]"))){const id=b.dataset.ffdec,l=(S.cart||[]).find(x=>x.id===id&&!x.changed&&!x.free);if(l&&l.qty<=1&&typeof rmLog==="function")rmLog({...l});try{decItem(id)}catch(x){}redraw();return}
  if((b=t.closest("[data-ffinc]"))){SFF.add(b.dataset.ffinc);return}
  if((b=t.closest("[data-ffdel]"))){const k=+b.dataset.ffdel,l=(S.cart||[])[k];if(l){if(typeof rmLog==="function")rmLog({...l});S.cart.splice(k,1);try{refreshAfterCart()}catch(x){}try{toast("✕ "+(l.name||"")+" बिल से हटाया")}catch(x){}}redraw();return}
  if((b=t.closest("[data-ffnav]"))){const el=document.getElementById(b.dataset.ffnav==="mt"?"mtSec":"ffs-"+b.dataset.ffnav);if(el)el.scrollIntoView({block:"start",behavior:"smooth"});return}
  if(t.closest("[data-ffgo]")){if(typeof closeSheet==="function")closeSheet();try{openCheckout()}catch(x){}return}
  if((b=t.closest("[data-sgedit]"))){if(document.querySelector(".sg-ed"))document.querySelectorAll(".sg-ed").forEach(x=>x.remove());else SFF.goalEdit(b.dataset.sgedit);return}
  /* 11-12: पहले data-sgsave था — गल्ला-गिनती के "सेव" से टकराता था (हर गिनती पर गलती "reading value") */
  if(t.closest("[data-sggsave]")&&S.isOwner&&document.getElementById("sgF")){const f=+document.getElementById("sgF").value||10000,m=+((document.getElementById("sgM")||{}).value)||10000;S.settings=S.settings||{};S.settings.segGoal={ff:f,mt:m};try{saveSetting({segGoal:{ff:f,mt:m}})}catch(x){}document.querySelectorAll(".sg-ed").forEach(x=>x.remove());SFF.redrawGoal();return}
  if(t.closest("[data-ffkot]")){SFF.kotMode=!SFF.kotMode;redraw();const b2=document.getElementById("ffBody");if(b2)b2.scrollIntoView({block:"start"});return}
  if((b=t.closest("[data-kott]"))&&S.isOwner){const nv=SFF.kotToggle(b.dataset.kott);try{toast((nv?"🎟️ टोकन चालू — ":"टोकन बंद — ")+((it(b.dataset.kott)||{}).name||""))}catch(x){}redraw();return}
  if(t.closest("[data-ffcodes]")){SFF.printCodes();return}
  if((b=t.closest("[data-ffoff]"))&&S.isOwner){try{saveSetting({ffOffOn:b.dataset.ffoff==="1"})}catch(x){}setTimeout(()=>{redraw();try{renderBill()}catch(x){}},400);return}});
/* बटन: सर्च और कैमरे के बीच */
/* 01-12 (2, विक्रम जी): सर्च | 🍜 फास्ट | 🍬 मिठाई — और 📷 कैमरा ऊपर नाम (👤) के पास; नाम सिर्फ़ पहला अक्षर (छोटा) */
function mount(){const sb=document.getElementById("sbar"),cam=document.getElementById("scanBtn");if(!sb||!cam)return;
  if(!document.getElementById("ffBtn")){const b=document.createElement("button");b.type="button";b.id="ffBtn";b.className="ffbtn";b.setAttribute("aria-label","फास्ट फूड — चाउमीन, मोमोज़, पाव भाजी");
    b.innerHTML=`<span aria-hidden="true">🍜</span><small>फास्ट</small>`;sb.appendChild(b)}
  if(!document.getElementById("mtBtn")){const b=document.createElement("button");b.type="button";b.id="mtBtn";b.className="ffbtn mt";b.setAttribute("aria-label","मिठाई काउंटर");
    b.innerHTML=`<span aria-hidden="true">🍬</span><small>मिठाई</small>`;sb.appendChild(b)}
  const who=document.getElementById("who");if(who&&cam.parentNode!==who.parentNode){who.parentNode.insertBefore(cam,who);cam.classList.add("hdrcam");
    const sync=()=>{cam.hidden=!!sb.hidden};sync();try{new MutationObserver(sync).observe(sb,{attributes:true,attributeFilter:["hidden"]})}catch(e){}}}
mount();setTimeout(mount,1500);
const st=document.createElement("style");st.textContent=`
#sbar .ffbtn{flex:none;width:52px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0;border:0;border-radius:12px;cursor:pointer;
  background:linear-gradient(160deg,#dc2626,#ea580c);color:#fff;box-shadow:0 4px 12px rgba(220,38,38,.35);padding:2px 0}
#sbar .ffbtn span{font-size:22px;line-height:1.05}#sbar .ffbtn small{font-size:10.5px;font-weight:800;letter-spacing:.02em}
.sg{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:0 0 6px}
.sg-c{border-radius:12px;padding:7px 9px 6px;background:var(--card,#fff);border:1.5px solid #e2e8f0;display:flex;flex-direction:column;gap:3px;min-width:0}
.sg-c.low{border-color:#fca5a5;background:#fff7f7}.sg-c.mid{border-color:#fcd34d;background:#fffdf5}.sg-c.ok{border-color:#86efac;background:#f3fdf6}
.sg-h{display:flex;justify-content:space-between;align-items:baseline;gap:4px;font-size:12px;font-weight:700;color:#334155}.sg-h b{font-size:18px;color:#0f172a}
.sg-bar{position:relative;height:9px;border-radius:99px;background:#e2e8f0;overflow:visible}.sg-bar i{display:block;height:100%;border-radius:99px;background:#dc2626;transition:width .4s}
.sg-c.mid .sg-bar i{background:#d97706}.sg-c.ok .sg-bar i{background:#16a34a}
.sg-bar u{position:absolute;top:-3px;width:2px;height:15px;background:#0f172a;border-radius:2px;opacity:.55}
.sg-f{display:flex;justify-content:space-between;font-size:11px;color:#475569}.sg-f span:last-child{font-weight:800}
.sg-y{font-size:11px;color:#64748b;line-height:1.3}.sg-y b.up{color:#15803d}.sg-y b.dn{color:#b91c1c}
.sg-e{grid-column:1/-1;justify-self:end;border:0;background:none;color:#1e40af;font-weight:700;font-size:12px;min-height:30px;padding:0 6px}
.sg-ed{grid-column:1/-1;display:flex;gap:6px;align-items:center;flex-wrap:wrap}.sg-ed label{font-size:13px;font-weight:700}.sg-ed input{width:80px;min-height:38px;border:1px solid #cbd5e1;border-radius:8px;padding:0 6px;font:inherit}
.sg-ed button{min-height:38px;border:0;border-radius:10px;background:#16a34a;color:#fff;font-weight:800;padding:0 12px}
html.dark .sg-c,[data-theme=dark] .sg-c{background:#111827;border-color:#334155}html.dark .sg-h,html.dark .sg-h b,[data-theme=dark] .sg-h b{color:#f1f5f9}
/* 08-12 पतली पट्टी */
.sgs{position:relative;display:flex;white-space:nowrap;align-items:center;flex-wrap:wrap;gap:2px 8px;margin:0 0 6px;padding:5px 10px 9px;border-radius:12px;background:#fff;border:1.5px solid #fecaca;font-size:12px;color:#334155;overflow:hidden}
.sgs.mid{border-color:#fde68a}.sgs.ok{border-color:#86efac}
.sgs-v{font-size:17px;font-weight:900;color:#0f172a;letter-spacing:-.2px}
.sgs-g{border:0;background:none;padding:0;font:inherit;font-weight:800;color:#b91c1c;min-height:24px}.sgs.mid .sgs-g{color:#b45309}.sgs.ok .sgs-g{color:#15803d}
.sgs-g small,.sgs-d small{font-weight:600;color:#64748b}
.sgs-d{font-weight:800}.sgs-d.up{color:#15803d}.sgs-d.dn{color:#b91c1c}
.sgs-t{margin-left:auto;font-weight:600}.sgs-t b{color:#1e3a8a;font-weight:900}
.sgs-bar{position:absolute;left:0;right:0;bottom:0;height:4px;background:#f1f5f9}.sgs-bar u{position:absolute;left:0;top:0;bottom:0;background:#dc2626;border-radius:0 4px 4px 0;transition:width .4s}
.sgs.mid .sgs-bar u{background:#d97706}.sgs.ok .sgs-bar u{background:#16a34a}.sgs-bar s{position:absolute;top:-2px;bottom:0;width:2px;background:#0f172a;opacity:.5}
#mtSec+.sgs{margin-top:-2px}
html[data-theme="dark"] .sgs{background:#111827}html[data-theme="dark"] .sgs-v{color:#f8fafc}html[data-theme="dark"] .sgs{color:#cbd5e1}html[data-theme="dark"] .sgs-bar{background:#1f2937}
/* 08-12 ADD / − n + — फोटो के नीचे वाले किनारे पर (Swiggy जैसा), कोई नई जगह नहीं */
html .ff-sh .ff-p::after{display:none}html .ff-sh .ff-p{padding-right:6px}
html .ff-sh .ff-add,html .ff-sh .ff-st{position:absolute;left:50%;top:40px;transform:translateX(-50%);z-index:3;height:28px;border-radius:9px;background:#fff;box-shadow:0 2px 6px rgba(15,23,42,.22);display:flex;align-items:center;font-weight:900;color:#15803d}
html .ff-sh .ff-add{white-space:nowrap;padding:0 12px;font-size:13px;border:1px solid #bbf7d0;pointer-events:none;letter-spacing:.3px}
html .ff-sh .ff-st{background:#15803d;color:#fff;overflow:hidden;pointer-events:none}html .ff-sh .ff-st button{pointer-events:auto}html .ff-sh .ff-st b{pointer-events:none;min-width:22px;text-align:center;font-size:14px}
html .ff-sh .ff-st button{width:34px;height:38px;border:0;background:none;color:#fff;font-size:20px;font-weight:900;line-height:1;padding:0}
html body .ff-sh .ff-full > b{margin-top:17px}
.ff-stat{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;background:linear-gradient(135deg,#1e3a8a,#0f172a);color:#fff;border-radius:16px;padding:10px 6px}
.ff-stat div{display:flex;flex-direction:column;align-items:center}.ff-stat b{font-size:19px}.ff-stat span{font-size:11px;opacity:.85}
.ff-bar{height:8px;border-radius:99px;background:#fde68a;margin:8px 2px 0;overflow:hidden}.ff-bar i{display:block;height:100%;background:linear-gradient(90deg,#16a34a,#22c55e)}
.ff-cheer{margin:6px 2px 8px;font-size:13.5px;font-weight:700;color:#9a3412}
.ff-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,148px),1fr));gap:10px}
.ff-nav{position:sticky;top:-2px;z-index:3;display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;margin:6px -2px 2px;padding:8px 2px;background:var(--card,#fff)}
.ff-nav::-webkit-scrollbar{display:none}.ff-nv{flex:none;border:1.5px solid #fdba74;background:#fff7ed;color:#9a3412;border-radius:99px;padding:7px 12px;font-weight:800;font-size:13.5px;cursor:pointer;white-space:nowrap}
.ff-nv.mt{border-color:#f0abfc;background:#fdf4ff;color:#86198f}
.ff-sec{scroll-margin-top:52px;margin-top:12px}.ff-sec h4{display:flex;align-items:center;gap:8px;margin:0 0 8px;padding:8px 12px;border-radius:12px;background:linear-gradient(135deg,#c2410c,#9a3412);color:#fff;font-size:17px}
.ff-sec h4 small{margin-left:auto;font-size:12px;font-weight:600;opacity:.9}
.ff-ph{position:relative;display:block;width:100%;height:96px;background:#fff7ed;overflow:hidden}.ff-ph img{position:absolute;inset:0;z-index:1}
html .ff-sh .ff-kt{position:absolute;right:4px;top:4px;bottom:auto;z-index:2;font-style:normal;font-size:12px;line-height:1;background:#fff;border:1px solid #fcd34d;border-radius:99px;padding:2px 4px;box-shadow:0 1px 3px rgba(0,0,0,.15)}
html .ff-sh .ff-n~.ff-kt{top:32px}html .ff-sh .ff-kt{font-size:11px;padding:2px 3px;opacity:.95}
html .ff-sh .ff-kt2{font-style:normal;font-size:11px}
.ff-nv.kt{background:#fef3c7;color:#92400e;border-color:#fcd34d}
.kt-h{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:4px 2px}.kt-h b{font-size:16px}.kt-n{margin:2px 2px 6px}
.kt-g{margin:10px 2px 4px;font-size:14px}.kt-g small{color:var(--mut,#64748b);font-weight:600;margin-left:4px}
.kt-l{display:flex;flex-direction:column;gap:6px}
.kt-r{display:flex;align-items:center;gap:10px;min-height:48px;width:100%;text-align:left;padding:6px 10px;border-radius:12px;border:1px solid var(--line,#e2e8f0);background:var(--card,#fff);color:inherit;font:inherit}
.kt-r.on{border-color:#16a34a;background:rgba(22,163,74,.08)}.kt-r[disabled]{opacity:1}
.kt-i{flex:0 0 38px;width:38px;height:38px;border-radius:8px;overflow:hidden;display:grid;place-items:center;font-size:20px;background:var(--soft,#f1f5f9)}.kt-i img{width:100%;height:100%;object-fit:cover}
.kt-r b{flex:1;min-width:0;font-size:14px;display:flex;flex-direction:column}.kt-r b small{font-weight:500;color:var(--mut,#64748b)}
.kt-r em{font-style:normal;font-size:11px;color:var(--mut,#64748b)}
.kt-sw{flex:0 0 40px;height:24px;border-radius:99px;background:#cbd5e1;position:relative}.kt-sw:after{content:"";position:absolute;left:3px;top:3px;width:18px;height:18px;border-radius:50%;background:#fff;transition:left .15s}
.kt-r.on .kt-sw{background:#16a34a}.kt-r.on .kt-sw:after{left:19px}
.ff-hot{position:absolute;left:6px;top:6px;z-index:2;background:#dc2626;color:#fff;font-style:normal;font-size:11px;font-weight:800;border-radius:99px;padding:2px 8px;box-shadow:0 2px 6px rgba(0,0,0,.25)}
.ff-foot{position:sticky;bottom:-2px;z-index:3;background:var(--card,#fff);padding:6px 0 4px;margin-top:8px}
.ff-t{display:flex;flex-direction:column;gap:6px}.ff-full{position:relative;display:flex;flex-direction:column;align-items:stretch;border:2px solid #fdba74;border-radius:16px;overflow:hidden;background:#fff;padding:0 0 8px;cursor:pointer;color:inherit;font:inherit;text-align:center}
.ff-full img,.ff-full i{width:100%;height:96px;object-fit:cover;font-size:52px;font-style:normal;display:flex;align-items:center;justify-content:center;background:#fff7ed}
.ff-full b{line-height:1.2;padding:0 6px}.ff-n{z-index:2}
.ff-full b{font-size:16px;margin-top:6px}.ff-full small{font-size:12px;color:var(--muted,#64748b)}
.ff-p{margin:6px 8px 0;border-radius:10px;background:linear-gradient(135deg,#ea580c,#dc2626);color:#fff;font-weight:900;font-size:15px;padding:6px 4px}
.ff-n{position:absolute;top:6px;right:6px;min-width:28px;height:28px;border-radius:99px;background:#16a34a;color:#fff;font-style:normal;font-weight:900;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 6px rgba(0,0,0,.3)}
.ff-half{border:1.5px dashed #cbd5e1;background:#f8fafc;border-radius:10px;padding:5px;font-size:12.5px;font-weight:700;color:#64748b;cursor:pointer}
.ff-t.ex .ff-ph,.ff-t.ex .ff-full img,.ff-t.ex .ff-full i{height:64px}.ff-go{margin-top:0;font-size:18px;width:100%}
#sbar .ffbtn.mt{background:linear-gradient(160deg,#db2777,#9333ea);box-shadow:0 4px 12px rgba(147,51,234,.35)}
.brand .hdrcam{flex:none;width:40px;height:36px;padding:0;border:0;border-radius:12px;font-size:19px;display:flex;align-items:center;justify-content:center;background:var(--grad,linear-gradient(135deg,#fb923c,#ea580c));color:#fff;box-shadow:0 3px 10px rgba(0,0,0,.25);cursor:pointer}
.brand .hdrcam[aria-pressed="true"]{background:#22c55e}
html .brand .who{flex:none;width:36px;height:36px;max-width:36px;padding:0;border-radius:50%;font-size:16px;font-weight:900;display:flex;align-items:center;justify-content:center;text-overflow:clip}
.mt-h{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:16px 0 8px;padding:10px 12px;border-radius:14px;background:linear-gradient(135deg,#831843,#581c87);color:#fff;scroll-margin-top:10px}
.mt-h b{font-size:17px}.mt-h span{font-size:12px;opacity:.85;flex:1}.mt-h .chip{background:#fff;color:#581c87;border:0}
.mt-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.mt-t{position:relative}.mt-pc{display:block;width:100%;margin-top:4px;min-height:44px;border-radius:10px;border:2px dashed #c026d3;background:#fff;color:#581c87;font-weight:800;font-size:14px}.mt-b{position:relative;width:100%;display:flex;flex-direction:column;align-items:stretch;border:2px solid #f0abfc;border-radius:14px;overflow:hidden;background:#fff;padding:0 0 6px;cursor:pointer;color:inherit;font:inherit;text-align:center}
.mt-b img,.mt-b i{width:100%;height:66px;object-fit:cover;font-size:36px;font-style:normal;display:flex;align-items:center;justify-content:center;background:#fdf4ff}
.mt-b b{font-size:12.5px;line-height:1.15;margin:4px 4px 0;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;min-height:2.3em}
.mt-b span{font-size:12px;font-weight:900;color:#9d174d}
.mt-x{position:absolute;top:-6px;left:-6px;width:28px;height:28px;border-radius:50%;border:0;background:#dc2626;color:#fff;font-weight:900;cursor:pointer;box-shadow:0 2px 6px rgba(0,0,0,.3)}
.mt-add{display:grid;gap:6px;margin:0 0 8px}.mt-r{text-align:left;border:1.5px dashed #c084fc;background:#faf5ff;border-radius:10px;padding:8px 10px;font-weight:700;cursor:pointer;color:inherit}.mt-r small{color:#6b21a8}
/* 📏 03-12 (2, विक्रम जी: "फोटो बहुत बड़े, जगह ज़्यादा, स्क्रॉल करना पड़ता है") — छोटी टाइलें, एक लाइन में 3, एक नज़र में पूरा हिस्सा */
html .ff-sh .ff-grid{grid-template-columns:repeat(auto-fill,minmax(min(100%,100px),1fr));gap:6px}
html .ff-sh .ff-full{border-width:1.5px;border-radius:12px;padding:0 0 5px}
html .ff-sh .ff-ph,html .ff-sh .ff-full img,html .ff-sh .ff-full i{height:62px}html .ff-sh .ff-full i{font-size:30px}
html .ff-sh .ff-full b{font-size:12.5px;line-height:1.15;margin-top:4px;padding:0 4px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;min-height:2.3em}
html .ff-sh .ff-full small{display:none}
html .ff-sh .ff-p{margin:4px 5px 0;border-radius:8px;font-size:13.5px;padding:3px 2px}
html .ff-sh .ff-half{font-size:11.5px;padding:3px 2px;border-radius:8px}html .ff-sh .ff-t{gap:4px}
html .ff-sh .ff-hot{font-size:10px;padding:1px 6px;left:4px;top:4px}html .ff-sh .ff-n{min-width:24px;height:24px;top:4px;right:4px;font-size:13px}
html .ff-sh .ff-sec{margin-top:8px}html .ff-sh .ff-sec h4{padding:5px 10px;font-size:15px;margin:0 0 6px;border-radius:10px}
html .ff-sh .ff-nv{padding:5px 10px;font-size:13px}html .ff-sh .ff-t.ex .ff-ph,html .ff-sh .ff-t.ex .ff-full img,html .ff-sh .ff-t.ex .ff-full i{height:62px}

/* 🎨 03-12 (3, विक्रम जी: "सब लाल-लाल अच्छा नहीं") — शांत मेन्यू-कार्ड: सफ़ेद कार्ड, गहरी स्याही, नेवी मुख्य, केसरिया सिर्फ़ छोटे निशान।
   Swiggy/Zomato/Toast जैसा: फोटो ही रंग दे, बाकी सब हल्का; भाव सादा + नेवी "+" बटन; चुना सामान नेवी किनारी। */
html .ff-sh .ff-stat{padding:8px 4px;border-radius:14px;background:linear-gradient(135deg,#1e3a8a,#172554)}html .ff-sh .ff-stat b{font-size:17px}
html .ff-sh .ff-bar{height:5px;background:#e2e8f0}html .ff-sh .ff-cheer{font-size:12.5px;color:#334155;font-weight:700}
html .ff-sh .ff-nv,html .ff-sh .ff-nv.mt{background:#fff;border:1px solid #e2e8f0;color:#1e293b;font-weight:700;font-size:13px;box-shadow:0 1px 2px rgba(15,23,42,.06)}
html .ff-sh .ff-nv:active{background:#eff6ff;border-color:#1e3a8a}
html .ff-sh .ff-sec h4,html .ff-sh .mt-h{background:none;color:var(--ink,#0f172a);padding:2px 2px 6px;border-radius:0;border-bottom:2px solid var(--line,#f1f5f9);font-size:16px;font-weight:800;margin:0 0 8px}
html .ff-sh .ff-sec h4 small,html .ff-sh .mt-h span{color:#64748b;opacity:1;font-weight:600}html .ff-sh .mt-h b{font-size:16px}
html .ff-sh .mt-h .chip{background:#f1f5f9;color:#1e293b}
html .ff-sh .ff-full,html .ff-sh .mt-b{border:1px solid #e5e9f0;border-radius:12px;background:#fff;box-shadow:0 1px 3px rgba(15,23,42,.07);transition:transform .12s}
html .ff-sh .ff-full:active,html .ff-sh .mt-b:active{transform:scale(.97)}
html .ff-sh .ff-full:has(.ff-n){border-color:#1e3a8a;box-shadow:0 0 0 2px rgba(30,58,138,.18)}
html .ff-sh .ff-ph,html .ff-sh .ff-full i,html .ff-sh .mt-b i{background:#f8fafc}
html .ff-sh .ff-full b,html .ff-sh .mt-b b{color:#0f172a;font-weight:700;font-size:11.5px;text-transform:uppercase;letter-spacing:.2px}
html .ff-sh .ff-p{position:relative;background:none;color:#0f172a;text-align:left;font-weight:800;font-size:14px;padding:2px 30px 0 7px;margin:3px 0 0}
html .ff-sh .ff-p::after{content:"+";position:absolute;right:6px;top:50%;transform:translateY(-45%);width:22px;height:22px;border-radius:50%;background:#1e3a8a;color:#fff;font-size:17px;line-height:22px;text-align:center;font-weight:700}
html .ff-sh .mt-b span{color:#0f172a}
html .ff-sh .ff-n{background:#ea580c;box-shadow:0 1px 4px rgba(0,0,0,.25)}
html .ff-sh .ff-hot{background:#fef3c7;color:#92400e;box-shadow:none;border:1px solid #fcd34d}
html .ff-sh .ff-half{border:1px solid #e2e8f0;background:#f8fafc;color:#334155;font-weight:700}
html .ff-sh .ff-go{background:linear-gradient(135deg,#1e3a8a,#1d4ed8);color:#fff;border-radius:14px;box-shadow:0 6px 16px rgba(30,58,138,.28)}
html .ff-sh .ff-go:disabled{background:#e2e8f0;color:#64748b;box-shadow:none;opacity:1}

/* 📏🧾 03-12 (4, विक्रम जी: "थोड़ा छोटा… हर छोटी जगह का सही इस्तेमाल… ऐड होते ही नीचे दिखे, − और ✕ भी") */
html .ff-sh .sh-head h3{font-size:17px}html .ff-sh .sh-head h3 small{display:none}
html .ff-sh .ff-stat.ff-mini{display:flex;flex-wrap:wrap;justify-content:space-between;gap:2px 10px;padding:6px 10px;border-radius:10px;font-size:12px;color:#e0e7ff}
html .ff-sh .ff-stat.ff-mini span{display:inline;font-size:12px;opacity:1}html .ff-sh .ff-stat.ff-mini b{font-size:14px;color:#fff}
html .ff-sh .ff-nav{padding:5px 2px;margin:4px -2px 0}html .ff-sh .ff-nv,html .ff-sh .ff-nv.mt{padding:4px 9px;font-size:12px}
html .ff-sh .ff-sec{margin-top:6px;scroll-margin-top:44px}html .ff-sh .ff-sec h4{font-size:13.5px;padding:0 2px 4px;margin:0 0 5px}html .ff-sh .ff-sec h4 small{font-size:11px}
html .ff-sh .ff-grid{gap:5px}html .ff-sh .ff-ph,html .ff-sh .ff-full img,html .ff-sh .ff-full i{height:54px}
html .ff-sh .ff-full b{font-size:11px;margin-top:3px}html .ff-sh .ff-p{font-size:13px;padding:1px 28px 0 6px}html .ff-sh .ff-p::after{width:20px;height:20px;line-height:20px;font-size:15px;right:5px}
html .ff-sh .ff-t{position:relative}
html .ff-sh .ff-dec{position:absolute;left:3px;top:3px;z-index:4;width:28px;height:28px;border-radius:50%;border:0;background:#fff;color:#b91c1c;font-size:20px;font-weight:900;line-height:26px;padding:0;box-shadow:0 1px 5px rgba(0,0,0,.35);cursor:pointer}
html .ff-sh .ff-dec:active{transform:scale(.9)}html .ff-sh .ff-t:has(.ff-dec) .ff-hot{display:none}
html .ff-sh #ffFoot{position:sticky;bottom:-2px;z-index:5;background:var(--card,#fff);margin:6px -4px 0;padding:6px 4px 4px;border-top:1px solid var(--line,#e2e8f0);box-shadow:0 -8px 16px rgba(15,23,42,.10);border-radius:14px 14px 0 0}
html .ff-sh .ff-cart{max-height:min(30vh,210px);overflow:auto;overscroll-behavior:contain;margin:0 0 6px;display:flex;flex-direction:column;gap:4px}
html .ff-sh .ffc-g{border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;background:#fff}
html .ff-sh .ffc-h{display:flex;gap:6px;align-items:center;padding:3px 8px;font-size:12px;font-weight:800;color:#0f172a;background:#f1f5f9}html .ff-sh .ffc-h small{margin-left:auto;color:#475569;font-weight:700}
html .ff-sh .ffc-ff .ffc-h{background:#eff6ff;color:#1e3a8a}html .ff-sh .ffc-mithai .ffc-h{background:#fdf4ff;color:#86198f}html .ff-sh .ffc-other .ffc-h{background:#f0fdfa;color:#115e59}html .ff-sh .ffc-sabzi .ffc-h{background:#f0fdf4;color:#166534}html .ff-sh .ffc-shop .ffc-h{background:#fff7ed;color:#9a3412}
html .ff-sh .ffc-r{display:grid;grid-template-columns:30px 1fr auto auto 26px;align-items:center;gap:6px;padding:3px 6px;border-top:1px solid #f1f5f9}
html .ff-sh .ffc-i{width:30px;height:30px;border-radius:7px;overflow:hidden;background:#f8fafc;display:grid;place-items:center;font-size:16px}html .ff-sh .ffc-i img{width:100%;height:100%;object-fit:cover}
html .ff-sh .ffc-r b{font-size:11.5px;line-height:1.15;color:#0f172a;text-transform:uppercase;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
html .ff-sh .ffc-q{display:flex;align-items:center;border:1px solid #cbd5e1;border-radius:9px;overflow:hidden}
html .ff-sh .ffc-q button{width:28px;height:28px;border:0;background:#f8fafc;font-size:17px;font-weight:900;color:#1e3a8a;padding:0;cursor:pointer}html .ff-sh .ffc-q button:first-child{color:#b91c1c}
html .ff-sh .ffc-q em{min-width:22px;text-align:center;font-style:normal;font-weight:900;font-size:13px;color:#0f172a}
html .ff-sh .ffc-w{font-style:normal;font-size:12px;font-weight:800;color:#334155}
html .ff-sh .ffc-a{font-weight:900;font-size:13px;color:#0f172a;min-width:40px;text-align:right}
html .ff-sh .ffc-x{width:30px;height:30px;border:0;border-radius:50%;background:#fee2e2;color:#b91c1c;font-weight:900;font-size:13px;padding:0;cursor:pointer}
html .ff-sh .ff-go{min-height:44px;padding:8px 10px;font-size:15px;border-radius:12px}
html .ff-sh #ffMore .row2 .big{min-height:40px;font-size:13.5px}
/* ===== 🎨 08-12 नया रूप (docs/फास्ट-फूड-नया-रूप-प्रॉम्प्ट-08-12.txt) — नील = ऐप, केसरिया = पैसा, हरा = जोड़ें ===== */
.ff-sh:not(.dp-sh){--fv-bg:#f3f4fa;--fv-sf:#ffffff;--fv-ink:#14162b;--fv-mu:#696d86;--fv-ln:#e3e5f0;--fv-pri:#4338ca;--fv-pri2:#1e1b4b;--fv-ps:#eceafe;--fv-add:#15803d;--fv-addbg:#e3f3e8;--fv-hot:#c2410c;--fv-hotbg:#fff1e6;--fv-saf:#ff7a1a;--fv-saf-ink:#2a1200;--fv-sh:0 2px 10px rgba(30,27,75,.08)}
html[data-theme="dark"] .ff-sh:not(.dp-sh){--fv-bg:#0a0b14;--fv-sf:#161827;--fv-ink:#f1f2fb;--fv-mu:#9a9db6;--fv-ln:#2a2d43;--fv-pri:#8b85ff;--fv-pri2:#0f0d2e;--fv-ps:#1d1b3d;--fv-add:#46b97c;--fv-addbg:#163223;--fv-hot:#ffb35c;--fv-hotbg:#3a2a12;--fv-saf:#ff9440;--fv-saf-ink:#1f0d00;--fv-sh:0 2px 10px rgba(0,0,0,.4)}
html body .ff-sh.ff-sh:not(.dp-sh){background:var(--fv-bg)}
html body .ff-sh.ff-sh:not(.dp-sh) .sh-head{background:linear-gradient(135deg,#1e1b4b,#4338ca);color:#fff;border-radius:16px;padding:10px 12px;margin:0 0 8px}
html body .ff-sh.ff-sh:not(.dp-sh) .sh-head h3{color:#fff;font-size:17px}html body .ff-sh.ff-sh:not(.dp-sh) .sh-head h3 small{color:#c7d2fe;font-weight:600}html body .ff-sh.ff-sh:not(.dp-sh) .sh-head .x{background:rgba(255,255,255,.16);color:#fff}
/* आँकड़ा-कार्ड */
html body .ff-sh.ff-sh:not(.dp-sh) .sgs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:0;padding:0;border:1px solid var(--fv-ln);background:var(--fv-sf);box-shadow:var(--fv-sh);border-radius:16px;white-space:normal;margin:0 0 8px}
html body .ff-sh.ff-sh:not(.dp-sh) .sgs.sgmt{grid-template-columns:repeat(2,minmax(0,1fr))}
html body .ff-sh.ff-sh:not(.dp-sh) .sgc{display:flex;flex-direction:column;justify-content:flex-start;align-items:flex-start;gap:1px;padding:8px 8px 9px;min-width:0;border:0;border-right:1px solid var(--fv-ln);background:none;text-align:left;font:inherit;color:var(--fv-ink);position:relative}
html body .ff-sh.ff-sh:not(.dp-sh) .sgc:last-child{border-right:0}
html body .ff-sh.ff-sh:not(.dp-sh) .sgc i{font-style:normal;width:24px;height:24px;border-radius:8px;background:var(--fv-ps);display:grid;place-items:center;font-size:13px;margin-bottom:2px}
html body .ff-sh.ff-sh:not(.dp-sh) .sgc span{font-size:11px;color:var(--fv-mu);font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%}
html body .ff-sh.ff-sh:not(.dp-sh) .sgc b{font-size:17px;font-weight:900;color:var(--fv-ink);line-height:1.15;font-variant-numeric:tabular-nums}
html body .ff-sh.ff-sh:not(.dp-sh) .sgs-t:last-child b{color:var(--fv-pri)}
html body .ff-sh.ff-sh:not(.dp-sh) .sgs-d{font-size:11px;font-weight:800;white-space:nowrap}html body .ff-sh.ff-sh:not(.dp-sh) .sgs-d small{font-weight:600;color:var(--fv-mu)}html body .ff-sh.ff-sh:not(.dp-sh) .sgs-d.up{color:var(--fv-add)}html body .ff-sh.ff-sh:not(.dp-sh) .sgs-d.dn{color:#c42f28}
html[data-theme="dark"] body .ff-sh.ff-sh:not(.dp-sh) .sgs-d.dn{color:#f0675d}
html body .ff-sh.ff-sh:not(.dp-sh) .sgs-g{cursor:default}html body .ff-sh.ff-sh:not(.dp-sh) button.sgs-g{cursor:pointer;min-height:38px}
html body .ff-sh.ff-sh:not(.dp-sh) .sgs.low .sgs-g b{color:#c42f28}html body .ff-sh.ff-sh:not(.dp-sh) .sgs.mid .sgs-g b{color:#b45309}html body .ff-sh.ff-sh:not(.dp-sh) .sgs.ok .sgs-g b{color:var(--fv-add)}
html body .ff-sh.ff-sh:not(.dp-sh) .sgs-bar{position:relative;display:block;width:100%;height:5px;border-radius:9px;background:var(--fv-ln);margin-top:3px;left:auto;right:auto;bottom:auto}
html body .ff-sh.ff-sh:not(.dp-sh) .sgs-bar u{position:absolute;left:0;top:0;bottom:0;border-radius:9px;background:#dc2626}html body .ff-sh.ff-sh:not(.dp-sh) .sgs.mid .sgs-bar u{background:#d97706}html body .ff-sh.ff-sh:not(.dp-sh) .sgs.ok .sgs-bar u{background:var(--fv-add)}
html body .ff-sh.ff-sh:not(.dp-sh) .sgs-bar s{position:absolute;top:-2px;bottom:-2px;width:2px;background:var(--fv-ink);opacity:.5}
/* चिप्स */
html body .ff-sh.ff-sh:not(.dp-sh) .ff-nav{gap:6px;padding:2px 0 8px}
html body .ff-sh.ff-sh:not(.dp-sh) .ff-nv{background:var(--fv-sf);color:var(--fv-ink);border:1px solid var(--fv-ln);box-shadow:var(--fv-sh);border-radius:99px;font-weight:700;min-height:38px;padding:0 14px}
html body .ff-sh.ff-sh:not(.dp-sh) .ff-nv:active,html body .ff-sh.ff-sh:not(.dp-sh) .ff-nv:focus-visible{background:var(--fv-pri);color:#fff;border-color:var(--fv-pri)}
/* हिस्से का शीर्षक */
html body .ff-sh.ff-sh:not(.dp-sh) .ff-sec h4,html body .ff-sh.ff-sh:not(.dp-sh) .mt-h{display:flex;align-items:center;gap:8px;margin:12px 2px 8px;font-size:17px;font-weight:800;color:var(--fv-ink);border:0;padding:0}
html body .ff-sh.ff-sh:not(.dp-sh) .ff-sec h4::after{content:"";flex:1;order:2;border-top:2px dotted var(--fv-ln);min-width:12px}
html body .ff-sh.ff-sh:not(.dp-sh) .ff-sec h4 small{order:3;margin-left:0;background:var(--fv-pri2);color:#fff;font-size:11px;font-weight:700;padding:3px 9px;border-radius:99px;white-space:nowrap}
html[data-theme="dark"] body .ff-sh.ff-sh:not(.dp-sh) .ff-sec h4 small{background:var(--fv-pri);color:#0a0b14}
/* टाइल */
html body .ff-sh.ff-sh:not(.dp-sh) .ff-grid{gap:8px}
html body .ff-sh.ff-sh:not(.dp-sh) .ff-t{position:relative;gap:5px}
html body .ff-sh.ff-sh:not(.dp-sh) .ff-full{background:var(--fv-sf);border:1px solid var(--fv-ln);border-radius:16px;box-shadow:var(--fv-sh);padding:0 0 46px;overflow:hidden}
html body .ff-sh.ff-sh:not(.dp-sh) .ff-full:has(~.ff-st){border-color:var(--fv-add);box-shadow:0 0 0 2px var(--fv-addbg),var(--fv-sh)}
html body .ff-sh.ff-sh:not(.dp-sh) .ff-ph,html body .ff-sh.ff-sh:not(.dp-sh) .ff-full img,html body .ff-sh.ff-sh:not(.dp-sh) .ff-full i{height:84px}
html body .ff-sh.ff-sh:not(.dp-sh) .ff-full > b{margin-top:6px;padding:0 8px;font-size:12px;font-weight:800;color:var(--fv-ink);text-align:left;min-height:2.3em}
html body .ff-sh.ff-sh:not(.dp-sh) .ff-full small{display:block;padding:0 8px;font-size:11px;color:var(--fv-mu);text-align:left;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
html body .ff-sh.ff-sh:not(.dp-sh) .ff-p{position:absolute;left:0;bottom:0;height:42px;display:flex;align-items:center;margin:0;padding:0 8px;background:none;color:var(--fv-ink);font-size:15px;font-weight:900;border-radius:0}
html body .ff-sh.ff-sh:not(.dp-sh) .ff-p::after{display:none}
html body .ff-sh.ff-sh:not(.dp-sh) .ff-hot{background:var(--fv-hotbg);color:var(--fv-hot);border:0;font-weight:800;box-shadow:0 1px 4px rgba(0,0,0,.12)}
html body .ff-sh.ff-sh:not(.dp-sh) .ff-add{left:auto;right:6px;top:auto;bottom:6px;transform:none;height:30px;padding:0 10px;border-radius:10px;background:var(--fv-add);color:#fff;border:0;font-size:13px;box-shadow:0 2px 6px rgba(21,128,61,.3)}
html[data-theme="dark"] body .ff-sh.ff-sh:not(.dp-sh) .ff-add{color:#0a0b14}
html body .ff-sh.ff-sh:not(.dp-sh) .ff-st{left:6px;right:6px;top:auto;bottom:4px;transform:none;height:38px;border-radius:12px;background:var(--fv-add);justify-content:space-between;box-shadow:0 2px 6px rgba(21,128,61,.3)}
html body .ff-sh.ff-sh:not(.dp-sh) .ff-st b{font-size:15px;min-width:0}html body .ff-sh.ff-sh:not(.dp-sh) .ff-st small{font-size:11px;font-weight:700;opacity:.9;pointer-events:none;margin-right:auto;margin-left:3px}
html body .ff-sh.ff-sh:not(.dp-sh) .ff-st button{width:36px;height:38px}
html[data-theme="dark"] body .ff-sh.ff-sh:not(.dp-sh) .ff-st,html[data-theme="dark"] body .ff-sh.ff-sh:not(.dp-sh) .ff-st button{color:#0a0b14}
html body .ff-sh.ff-sh:not(.dp-sh) .ff-half{background:var(--fv-ps);color:var(--fv-pri);border:1px solid transparent;border-radius:10px;font-weight:800;min-height:32px}
html body .ff-sh.ff-sh:not(.dp-sh) .ff-kt{background:var(--fv-sf);border-color:var(--fv-ln)}
/* मिठाई */
html body .ff-sh.ff-sh:not(.dp-sh) .mt-h{flex-wrap:wrap}html body .ff-sh.ff-sh:not(.dp-sh) .mt-h span{font-size:11px;color:var(--fv-mu);font-weight:600}
html body .ff-sh.ff-sh:not(.dp-sh) .mt-b{position:relative;background:var(--fv-sf);border:1px solid var(--fv-ln);border-radius:16px;box-shadow:var(--fv-sh);overflow:hidden}
html body .ff-sh.ff-sh:not(.dp-sh) .mt-b > b{color:var(--fv-ink)}html body .ff-sh.ff-sh:not(.dp-sh) .mt-b > span:not(.mt-pl){display:block;text-align:left;padding:0 58px 6px 8px;color:var(--fv-ink);font-weight:900;white-space:nowrap}
html body .ff-sh.ff-sh:not(.dp-sh) .mt-pl{position:absolute;right:5px;bottom:5px;height:24px;padding:0 8px;border-radius:8px;background:var(--fv-add);color:#fff;font-size:11px;font-weight:900;display:flex;align-items:center;pointer-events:none}
html[data-theme="dark"] body .ff-sh.ff-sh:not(.dp-sh) .mt-pl{color:#0a0b14}
html body .ff-sh.ff-sh:not(.dp-sh) .mt-b .ff-n{background:var(--fv-pri);color:#fff}
/* नीचे की बिल-पट्टी */
html body .ff-sh.ff-sh:not(.dp-sh) .ff-go{display:flex;align-items:center;gap:10px;min-height:56px;padding:6px 6px 6px 12px;border-radius:16px;background:var(--fv-pri2);color:#fff;border:0;text-align:left;box-shadow:0 6px 18px rgba(30,27,75,.35)}
html body .ff-sh.ff-sh:not(.dp-sh) .ff-go[disabled]{opacity:.75}
html body .ff-sh.ff-sh:not(.dp-sh) .fg-c{position:relative;font-size:22px}html body .ff-sh.ff-sh:not(.dp-sh) .fg-c i{position:absolute;top:-6px;right:-10px;min-width:18px;height:18px;border-radius:99px;background:var(--fv-saf);color:var(--fv-saf-ink);font-style:normal;font-size:11px;font-weight:900;display:grid;place-items:center;padding:0 4px}
html body .ff-sh.ff-sh:not(.dp-sh) .fg-t{display:flex;flex-direction:column;min-width:0;flex:1}html body .ff-sh.ff-sh:not(.dp-sh) .fg-t b{font-size:15px}html body .ff-sh.ff-sh:not(.dp-sh) .fg-t small{font-size:11px;color:#c7d2fe;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
html body .ff-sh.ff-sh:not(.dp-sh) .fg-a{font-size:18px;font-weight:900;font-variant-numeric:tabular-nums;white-space:nowrap}
html body .ff-sh.ff-sh:not(.dp-sh) .fg-b{background:var(--fv-saf);color:var(--fv-saf-ink);font-weight:900;font-size:14px;padding:0 12px;height:44px;border-radius:12px;display:flex;align-items:center;white-space:nowrap}
html[data-theme="dark"] body .ff-sh.ff-sh:not(.dp-sh) .ff-go{background:#1d1b3d;border:1px solid var(--fv-ln)}
/* और काम */
html body .ff-sh.ff-sh:not(.dp-sh) .ff-mh{margin:16px 2px 6px;font-size:15px;font-weight:800;color:var(--fv-ink)}html body .ff-sh.ff-sh:not(.dp-sh) .ff-ktb{width:100%;min-height:42px}
/* 📐 08-12 कसा रूप (docs/कसा-हुआ-रूप-प्रॉम्प्ट-08-12.txt) */
html body .ff-sh.ff-sh:not(.dp-sh){overflow-x:hidden;overflow-x:clip}
html body .ff-sh.ff-sh:not(.dp-sh) .sgs{align-items:stretch}html body .ff-sh.ff-sh:not(.dp-sh) .sgc{margin:0!important;justify-content:flex-start}
html body .ff-sh.ff-sh:not(.dp-sh) .ff-grid{align-items:stretch}html body .ff-sh.ff-sh:not(.dp-sh) .ff-t{display:flex;flex-direction:column}
html body .ff-sh.ff-sh:not(.dp-sh) .ff-full{flex:1;display:flex;flex-direction:column;padding:0 0 6px}
html body .ff-sh.ff-sh:not(.dp-sh) .ff-ph{flex:none;height:84px}html body .ff-sh.ff-sh:not(.dp-sh) .ff-ph img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}html body .ff-sh.ff-sh:not(.dp-sh) .ff-ph i{position:absolute;inset:0;height:100%;display:grid;place-items:center}
html body .ff-sh.ff-sh:not(.dp-sh) .ff-full > b{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;line-height:1.2;height:2.4em;min-height:0;margin-top:6px}
html body .ff-sh.ff-sh:not(.dp-sh) .ff-full > small{display:block;height:1.35em;line-height:1.35em;margin-top:1px}
html body .ff-sh.ff-sh:not(.dp-sh) .ff-p{position:static;height:auto;min-height:38px;margin:auto 0 0;padding:4px 6px 0 8px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:4px}
html body .ff-sh.ff-sh:not(.dp-sh) .ff-pr{white-space:nowrap;font-size:15px;font-weight:900;color:var(--fv-ink);font-variant-numeric:tabular-nums}
html body .ff-sh.ff-sh:not(.dp-sh) .ff-p .ff-add{position:static;transform:none;height:30px;padding:0 9px;font-size:12.5px;flex:none}
html body .ff-sh.ff-sh:not(.dp-sh) .ff-st{position:relative;left:auto;right:auto;top:auto;bottom:auto;transform:none;margin:-45px 6px 7px;display:flex}
html body .ff-sh.ff-sh:not(.dp-sh) .ff-full:has(~.ff-st) .ff-p{visibility:hidden}
html body .ff-sh.ff-sh:not(.dp-sh) .ff-st{z-index:1}html body .ff-sh.ff-sh:not(.dp-sh) .ff-nav{z-index:6}
html body .ff-sh.ff-sh:not(.dp-sh) .ff-half{position:absolute;left:5px;top:48px;z-index:2;height:32px;min-height:32px;padding:0 9px;font-size:11.5px;border-radius:9px;background:var(--fv-sf);color:var(--fv-pri);border:1px solid var(--fv-ln);box-shadow:0 2px 6px rgba(30,27,75,.18);white-space:nowrap;max-width:calc(100% - 10px);overflow:hidden;text-overflow:ellipsis}
`;document.head.appendChild(st);
})();
