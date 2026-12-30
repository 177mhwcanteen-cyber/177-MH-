/* 177 वेट कैंटीन — 🛵 घर बैठे ऑर्डर: दुकान वाला हिस्सा (se-online.js, window.SON) · नियम: docs/ऑनलाइन-दुकान-प्रॉम्प्ट.txt
   • pub/rates: सार्वजनिक भाव-सूची — 🔒 तम्बाकू कभी नहीं, 🌐 छिपाए सामान नहीं, स्टॉक है/नहीं, MRP, श्रेणी, सेटिंग
   • ऑर्डर: तुरंत बीप, स्वीकार होने तक हर 45 सेकंड याद · स्वीकार → पैक → रास्ते में → पहुँचा · ग्राहक के फोन पर ट्रैकिंग (pub/ot_<id>)
   • ⚙️ 🛵 ऑनलाइन दुकान: चालू/बंद, सिर्फ़ स्टॉक वाले, कम से कम ऑर्डर, डिलीवरी शुल्क, मुफ़्त सीमा, समय, लिंक + QR */
(function(){
"use strict";
const SON=window.SON={};
const num=v=>{const n=parseFloat(String(v??"").replace(",","."));return isFinite(n)?n:0};
const LSx={get:k=>{try{return localStorage.getItem(k)||""}catch(e){return ""}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}}};
const base=()=>String((window.SE_CONFIG||{}).updateUrl||location.href.replace(/[^/]*$/,"")).replace(/\/?$/,"/");
SON.link=()=>base()+"order/";
const wa=(t,ph)=>"https://wa.me/"+(String(ph||"").replace(/\D/g,"").length===10?"91"+String(ph).replace(/\D/g,""):"")+"?text="+encodeURIComponent(t);
const DEF={on:true,stockOnly:true,min:0,fee:0,freeAbove:0,eta:30,open:"08:00",close:"21:00",del:true,pick:true};
SON.cfg=()=>({...DEF,...((S.settings&&S.settings.online)||{})});
SON.save=async function(p){const c={...SON.cfg(),...p};S.settings={...(S.settings||{}),online:c};
  try{if(!S.demo&&S.db)await S.db.doc("settings/main").set({online:c},{merge:true})}catch(e){toast("सेव नहीं हुआ — सिर्फ़ विक्रम जी बदल सकते हैं");return}SON.publish(true)};

/* ================= 📢 सार्वजनिक भाव-सूची (pub/rates) ================= */
/* 18-12: फोटो-तिजोरी का blob: पता सिर्फ़ इसी फ़ोन में चलता है — सार्वजनिक में असली पता, blob कभी नहीं */
SON.rawPh=i=>{let u="";try{u=String((SE.photoRaw||SE.photoSrc).call(SE,i)||"")}catch(e){}return /^blob:/.test(u)?"":u};
SON.inStock=it=>{const q=id=>+(S.pstock&&S.pstock[id]&&S.pstock[id].qty)||0;
  /* 23-11: पैकेट वाला सामान — पीस वाले में कम से कम एक पैकेट जितने पीस हों तभी "स्टॉक में" */
  if(!it.track&&it.packOf&&+it.perPack>0){const pa=typeof item==="function"?item(it.packOf):null;if(pa&&pa.track)return q(pa.id)>=+it.perPack||q(it.id)>0?1:0}/* पैकेट की अपनी गिनती हो तब भी "स्टॉक में" */
  /* 🛒 24-12 (महा-सुधार): गिनती माइनस में = ऐप में माल चढ़ा ही नहीं, पर दुकान में है और रोज़ बिक रहा है — पहले ऐसे 33 सबसे ज़्यादा बिकने वाले सामान (अमूल गोल्ड, स्प्राइट…) ग्राहक को दिखते ही नहीं थे।
     अब पिछले 3 दिन में बिका हो तो "स्टॉक में"। गिनती ठीक 0 (सच में ख़त्म / हाथ से 0 किया) = ख़त्म ही। */
  if(!it.track)return 1;const n=q(it.id);return n>0?1:n<0&&SON.selling(it.id)?1:0};
SON.selling=id=>{try{if(S.sold3&&S.sold3.has(id))return true;if(S.billsDate===(typeof today==="function"?today():""))return (S.dayBills||[]).some(b=>!b.cancelled&&(b.lines||[]).some(l=>l.id===id))}catch(e){}return false};
/* 🔥 14-12 (विक्रम जी): बिक्री-रैंक — जो सबसे ज़्यादा बिकता है वही ग्राहक-पेज पर सबसे ऊपर।
   मालिक का फोन दिन में एक बार (SON.rankDaily) पिछले 30 दिन की बिक्री (days/<d>/meta/dsale — SDM की याद, लगभग 0 नई पढ़ाई; आख़िरी 7 दिन ×2)
   + S.top7 (15 दिन में कितने बिलों में) से "बिक्री-अंक" गिनता है → settings/main.online.rk = {d, r:{id:क्रम}, nw:[नए]} → हर फोन pub/rates में।
   ⛔ सार्वजनिक में सिर्फ़ क्रम (r = 1, 2, 3…) — बिक्री की गिनती/रुपये/मुनाफ़ा कभी नहीं (पहले t = बिलों की गिनती जाती थी, अब बंद)।
   📌/⬇ मालिक का हाथ: settings.online.pin {id: 1 ऊपर | -1 नीचे} → pn। तम्बाकू सूची में है ही नहीं। */
SON.top7Rank=function(){const t=S.top7||{},r={};Object.keys(t).filter(id=>+t[id]>0).sort((a,b)=>t[b]-t[a]||String(a).localeCompare(b)).forEach((id,k)=>r[id]=k+1);return r};
SON.list=function(){const top=S.top7||{},oc=SON.cfg(),RK=(oc.rk&&oc.rk.r&&Object.keys(oc.rk.r).length)?oc.rk.r:SON.top7Rank(),PIN=oc.pin||{},NW=new Set((oc.rk&&oc.rk.nw)||[]);
  return S.items.filter(i=>i.active!==false&&!i.virtual&&!i.pending&&!i.noOnline&&!(i.cat==="mela"&&/^m27-/.test(i.id)&&i.noOnline!==false)/* 🎪 30-12: मेले के नए आइटम ग्राहक-पेज पर नहीं, जब तक मालिक 🌐 न दबाएँ */&&num(i.sale)>0&&i.id!=="xyz"&&!/^xyz\b/i.test(String(i.name||i.short||"").trim())/* 12-12 शाम (विक्रम जी): XYZ वाला कोई भी सामान ग्राहक-पेज पर नहीं */&&!(typeof noPub==="function"?noPub(i):(typeof isTob==="function"&&isTob(i)))&&!i.secret&&i.sub!=="tob")
    .map(i=>{const ps=SON.rawPh(i);const o={id:i.id,n:SE.capNm(i.short||i.name),u:i.unit||"pc",s:num(i.sale),c:i.cat||"",k:SON.inStock(i)};
      if(num(i.mrp)>num(i.sale))o.m=num(i.mrp);if(i.hi)o.hi=String(i.hi).slice(0,40);const en=window.SN&&SN.en?SN.en(i):"";if(en)o.e=en;if(i.sub)o.sb=i.sub;
      if(ps&&!/^data:/.test(ps))o.p=ps;if(i.emoji)o.em=i.emoji;if(num(i.hue))o.h=num(i.hue);if(i.size)o.sz=String(i.size).slice(0,16);const rk=+RK[i.id]||0;if(rk>0){o.r=rk;o.t=Math.max(1,3000-rk)/* पुराने खुले पेज के लिए — सिर्फ़ क्रम, गिनती नहीं */}if(+PIN[i.id])o.pn=+PIN[i.id]>0?1:-1;if(!rk&&NW.has(i.id))o.nw=1;return o})};
SON.rankCalc=async function(){const T0=typeof today==="function"?today():new Date().toISOString().slice(0,10),U={},sc={};(S.items||[]).forEach(i=>U[i.id]=String(i.unit||"pc"));
  let DS={};try{DS=JSON.parse(localStorage.getItem("sdm_ds")||"{}")||{}}catch(e){}/* 🔥 सिर्फ़ फोन की याद (SDM "🏭 माँग" ने जो दिन पढ़े) — यहाँ Firebase की कोई नई पढ़ाई नहीं; न हो तो S.top7 ही */
  const day=d=>Date.parse(d+"T12:00:00Z"),now=day(T0);
  Object.entries(DS).forEach(([d,x])=>{if(!x||!x.q)return;const age=Math.round((now-day(d))/864e5);if(!(age>=1&&age<=30))return;const w=age<=7?2:1;
    Object.entries(x.q).forEach(([id,q])=>{q=num(q);if(q<=0)return;const qn=Math.min(20,/^(kg|l|ltr|litre)$/i.test(U[id]||"")?q*4:q);sc[id]=(sc[id]||0)+w*qn})});
  const t7=S.top7||{};Object.keys(t7).forEach(id=>{if(num(t7[id])>0)sc[id]=(sc[id]||0)+num(t7[id])});
  const pub=SON.list().map(i=>i.id),ok=new Set(pub);/* सिर्फ़ ग्राहक-पेज वाले सामान — तम्बाकू/छिपे कभी नहीं */
  const ids=Object.keys(sc).filter(id=>ok.has(id)&&sc[id]>0).sort((a,b)=>sc[b]-sc[a]||String(a).localeCompare(b)),r={};ids.forEach((id,k)=>r[id]=k+1);
  const sx={};Object.keys(sc).filter(id=>/^sx-[a-z0-9_-]+$/i.test(id)&&sc[id]>0).sort((a,b)=>sc[b]-sc[a]||String(a).localeCompare(b)).slice(0,80).forEach((id,k)=>sx[id]=k+1);/* 🥬 177 की बिलिंग में बिकी सब्ज़ी का क्रम */
  let seen=null;try{seen=JSON.parse(localStorage.getItem("son_seen")||"null")}catch(e){}const first=!seen||typeof seen!=="object";seen=first?{}:seen;
  const cut=new Date(now-14*864e5).toISOString().slice(0,10),nw=[];pub.forEach(id=>{if(!seen[id])seen[id]=first?"2000-01-01":T0;if(!r[id]&&seen[id]>=cut)nw.push(id)});
  try{localStorage.setItem("son_seen",JSON.stringify(seen))}catch(e){}
  return {d:T0,v:1,r,sx,nw:nw.slice(0,60)}};
SON.rankDaily=async function(force){if(S.demo||!S.db||!S.isOwner||SON._rkb)return;const T0=typeof today==="function"?today():"",c=SON.cfg();
  if(!force&&c.rk&&c.rk.d===T0)return;if(!force&&Date.now()-(+LSx.get("son_rkt")||0)<3600e3)return;SON._rkb=1;LSx.set("son_rkt",String(Date.now()));
  try{const R=await SON.rankCalc();if(R&&Object.keys(R.r).length&&JSON.stringify(R)!==JSON.stringify(c.rk||{}))await SON.save({rk:R})}catch(e){}finally{SON._rkb=0}};
SON.publish=async function(force){if(S.demo||!S.db||!(S.isOwner||S.uid))return;
  if(!force&&!(S._itFirst&&S._pk1))return;/* 24-12: सामान और स्टॉक दोनों असली (Firebase) आ जाएँ तभी — अधूरी/पुरानी सूची ग्राहक-पेज पर नहीं */
  const {rk:_rk,pin:_pin,...c}=SON.cfg();try{if(typeof upiId==="function"&&upiId())c.upi=upiId()}catch(e){}/* 💳 21-12: ऑर्डर-पेज का UPI हमेशा ऐप का पक्का UPI_FIXED (पुरानी सेटिंग नहीं) */const L=SON.list(),cfg={...c,...(_rk&&_rk.sx&&Object.keys(_rk.sx).length?{sxr:_rk.sx}:{}),phone:String(S.settings.ownerPh||S.settings.shopPh||"").replace(/\D/g,"").slice(-10),upi:typeof upiId==="function"?upiId():""};
  /* 23-11: पूरी सूची की छाप (पहले सिर्फ़ आख़िरी 4000 अक्षर — शुरू के सामान का भाव/स्टॉक बदले तो 6 घंटे तक ग्राहक-पेज पर पुराना भाव) */
  const h=(s=>{let a=0x811c9dc5,b=5381;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,16777619)>>>0;b=(Math.imul(b,33)+c)>>>0}return s.length+":"+a.toString(36)+b.toString(36)})(JSON.stringify([cfg,L]));
  if(!force&&LSx.get("son_h")===h&&Date.now()-(+LSx.get("son_t")||0)<6*3600e3)return;
  try{await S.db.collection("pub").doc("rates").set({type:"rates",items:L,cfg,ts:Date.now(),phone:cfg.phone});LSx.set("son_h",h);LSx.set("son_t",String(Date.now()))}catch(e){}};
/* 📸 ग्राहक-पेज की फोटो: pub/phx {n,v} + pub/ph_<k> {m:{id:112px JPEG}} — 40-40 के टुकड़े, सिर्फ़ सार्वजनिक सूची वाले सामान */
const thumb=src=>new Promise(res=>{const im=new Image();im.onload=()=>{const S2=112,c=document.createElement("canvas");c.width=c.height=S2;const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,S2,S2);
  const sc=Math.min(S2/im.width,S2/im.height),w=im.width*sc,h=im.height*sc;x.drawImage(im,(S2-w)/2,(S2-h)/2,w,h);res(c.toDataURL("image/jpeg",.62))};im.onerror=()=>res("");im.src=src});
SON.publishPhotos=async function(force){if(S.demo||!S.db||!S.isOwner||SON._pp)return;
  const L=SON.list().filter(i=>SE.photos[i.id]),v=L.map(i=>i.id+":"+String(SE.photos[i.id]).length).join(",");const h=String(v.length)+":"+v.slice(-200)+L.length;
  if(!force&&LSx.get("son_ph")===h)return;SON._pp=1;
  try{const out={};for(const i of L){const t=await thumb(SE.photos[i.id]);if(t)out[i.id]=t}
    const ids=Object.keys(out),n=Math.ceil(ids.length/40);
    for(let k=0;k<n;k++){const m={};ids.slice(k*40,k*40+40).forEach(id=>m[id]=out[id]);await S.db.collection("pub").doc("ph_"+k).set({m,ts:Date.now()})}
    await S.db.collection("pub").doc("phx").set({n,v:String(Date.now()),count:ids.length,ts:Date.now()});LSx.set("son_ph",h)}catch(e){}finally{SON._pp=0}};
/* 🗂️ भैरव के लिए पहचान-सूची (विक्रम जी 17-11-2026): बारकोड वाला हर सामान — नाम, श्रेणी, MRP, बिक्री भाव, फोटो-लिंक।
   pub/pk_<k> (300-300) + pub/pkx {n,v,count}। खरीद भाव/स्टॉक/रैक/सप्लायर नहीं; 🔒 तम्बाकू कभी नहीं (pub/* सार्वजनिक है)।
   भैरव की GitHub मशीन (भैरव रिपो का pehchan.yml) यही पढ़कर भैरव के ऐप-अपडेट में डालती है। */
SON.pehList=function(){const tob=i=>(typeof noPub==="function"?noPub(i):(typeof isTob==="function"&&isTob(i)))||!!i.secret||i.sub==="tob";
  return S.items.filter(i=>i.active!==false&&!i.virtual&&!i.pending&&!tob(i)&&String(i.barcode||"").replace(/\D/g,"").length>=6)
    .map(i=>{const o={id:i.id,b:String(i.barcode),n:SE.capNm(i.name)};const ps=SON.rawPh(i);
      [["short","sh"],["hi","hi"],["brand","br"],["size","sz"],["cat","c"],["sub","sb"],["unit","u"],["emoji","em"]].forEach(([k,j])=>{if(i[k])o[j]=String(i[k]).slice(0,60)});
      [["mrp","m"],["sale","s"],["perPack","pp"],["packMrp","pm"],["ctn","ct"]].forEach(([k,j])=>{if(num(i[k])>0)o[j]=num(i[k])});
      if(ps&&/^https?:|^p\//.test(ps))o.p=ps.replace(/^p\//,"https://177mhwcanteen-cyber.github.io/177-MH-/p/");return o})};
SON.publishPehchan=async function(force){if(S.demo||!S.db||!S.isOwner||SON._pk)return;
  const L=SON.pehList(),h=L.length+":"+JSON.stringify(L.map(i=>[i.b,i.n,i.s||0,i.m||0,i.p||""])).replace(/[^0-9a-z]/gi,"").slice(-3000);
  if(!force&&LSx.get("son_pk")===h&&Date.now()-(+LSx.get("son_pkt")||0)<12*3600e3)return;SON._pk=1;
  try{const n=Math.ceil(L.length/300);for(let k=0;k<n;k++)await S.db.collection("pub").doc("pk_"+k).set({items:L.slice(k*300,k*300+300),ts:Date.now()});
    await S.db.collection("pub").doc("pkx").set({n,v:String(Date.now()),count:L.length,ts:Date.now(),org:"mh177"});LSx.set("son_pk",h);LSx.set("son_pkt",String(Date.now()))}catch(e){}finally{SON._pk=0}};
/* पुराना SX.pubRates भी अब यही (तम्बाकू वाली गलती पूरी तरह बंद) */
if(window.SX)SX.pubRates=SON.publish;

/* ================= 📥 ऑर्डर ================= */
const ACTIVE=["new","billing","acc","pack","out"];
SON.parse=function(o){const n=String(o.note||"");if(!n.includes("¦"))return {note:n};const [meta,rest]=n.split("¦");const p=meta.split("|");const r={note:rest||""};
  p.forEach(x=>{if(x==="🛵")r.mode="d";else if(x==="🏪")r.mode="p";else if(x==="💵")r.pay="नकद";else if(x==="📱")r.pay="UPI";else if(x.startsWith("⏰"))r.when=x.slice(1).trim();else if(x.startsWith("📍"))r.ll=x.slice(2);else if(x.startsWith("☎️"))r.alt=x.slice(2).replace(/\D/g,"");else if(x.startsWith("₹"))r.total=num(x.slice(1));else if(x.startsWith("🎟")){const m=x.slice(2).split("-₹");r.cpn=m[0];r.cpnOff=num(m[1])}else if(x.startsWith("🏬"))r.store=x.slice(2).trim();else if(x.startsWith("🧺"))r.grp=x.slice(2).trim();else if(x.startsWith("🔁RS"))r.rs=x.replace(/^🔁RS/,"").replace(/[^A-Za-z0-9]/g,"");else if(x.startsWith("🍛RK"))r.rk=x.replace(/^🍛RK/,"").replace(/[^A-Za-z0-9]/g,"")});return r};
/* 🔁 12-12 (विक्रम जी): रसोई के ऑर्डर की नकल 177 में ("🔁RS<रसोई id>") — असली ऑर्डर रसोई ऐप में; 1 मिनट तक वहाँ कोई न उठाए तो 177 कैंटीन फ़ोन पर घंटी */
SON.isRS=o=>!!SON.parse(o).rs;
/* 🍛→🛒 12-12 दोपहर: 177 के ऑर्डर की नकल स्वरूप जी के रसोई ऐप में ("🍛RK<नकल id>")। यहाँ सिर्फ़ पढ़ते हैं — नकल रसोई में अब भी "new"?
   SON.rkSt[177 id] = new / x177 (स्वरूप जी ने स्वीकार किया) … — घंटी (SRG.due) और कार्ड पर निशान इसी से। 177 का ऑर्डर कभी नहीं बदलता। */
SON.isRK=o=>!!SON.parse(o).rk;SON.rkSt={};SON._rkAt={};
SON.rkSync=async function(){const rc=((window.SE_CONFIG||{}).stores||{}).rasoi||{};if(!rc.pid||!rc.key)return;
  for(const o of (SX.orders||[]).filter(o=>o.status==="new"&&SON.isRK(o))){if(SON.rkSt[o.id]&&SON.rkSt[o.id]!=="new")continue;if(Date.now()-(SON._rkAt[o.id]||0)<20000)continue;SON._rkAt[o.id]=Date.now();
    try{const r=await fetch("https://firestore.googleapis.com/v1/projects/"+rc.pid+"/databases/(default)/documents/orders/"+encodeURIComponent(SON.parse(o).rk)+"?key="+rc.key,{cache:"no-store"});
      if(r.ok){const j=await r.json(),st=((j.fields||{}).status||{}).stringValue||"new",by=((j.fields||{}).aby||{}).stringValue||"";SON.rkSt[o.id]=st;if(by)SON.rkBy=Object.assign(SON.rkBy||{},{[o.id]:by})}}catch(e){}}
  try{if(SX.orderPill)SX.orderPill()}catch(e){}};
/* 🛍️ तीन दुकानें एक पेज पर (11-11-2026): 🛒 177 MH (यही) · 🥬 सब्ज़ी एक्सप्रेस · 🍛 मारवाड़ रसोई — हर दुकान का अलग ऑर्डर/बिल */
SON.STORES={mh:{i:"🛒",n:"177 वेट कैंटीन"},sabji:{i:"🥬",n:"सब्ज़ी एक्सप्रेस",ph:"6367183480"},rasoi:{i:"🍛",n:"मारवाड़ रसोई",ph:"8696283600",mgr:"9166753417",mgrN:"स्वरूप जी"}};
SON.storeOf=o=>{const s=String(o.src||"");return s.startsWith("web2:")?s.slice(5):(SON.parse(o).store||"mh")};
SON.storePh=k=>{const c=((SON.cfg().stores||{})[k])||{};return String(c.ph||(SON.STORES[k]||{}).ph||"").replace(/\D/g,"").slice(-10)};
SON.storeText=function(o){const p=SON.parse(o),k=SON.storeOf(o),st=SON.STORES[k]||{n:k};const items=(o.items||[]).map((x,i)=>`${i+1}. ${SE.capNm(x.n)} — *${fq(num(x.q),x.u||"pc")}*${num(x.s)?" × ₹"+num(x.s):""}`).join("\n");
  const est=p.total||(o.items||[]).reduce((a,x)=>a+num(x.q)*num(x.s),0);
  return `🛵 *नया ऑर्डर — ${st.n}*\n👤 ${o.name||"ग्राहक"} · 📞 ${o.phone||""}${p.alt?" / "+p.alt:""}\n${p.mode==="p"?"🏪 दुकान से लेंगे":"📍 "+(o.addr||"")}${p.ll?"\n🗺️ https://maps.google.com/?q="+p.ll:""}\n⏰ ${p.when||"अभी"} · ${p.pay==="UPI"?"📱 UPI":"💵 नकद"}\n\n${items}\n\n💰 लगभग ₹${Math.round(est)}${p.note?"\n📝 "+p.note:""}\n— 177 वेट कैंटीन ऑनलाइन (${new Date(num(o.ts)||Date.now()).toLocaleTimeString("hi-IN",{hour:"numeric",minute:"2-digit"})})`};
/* 📲 12-12: ग्रुप में भेजें — WhatsApp खुले, ग्रुप खुद चुनें (177 MH ग्रुप / सब्ज़ी एक्सप्रेस ग्रुप) */
SON.groupText=o=>SON.storeText(o)+(SON.isRS(o)?"\n⚠️ रसोई ऐप में 1 मिनट से किसी ने नहीं उठाया":"");
SON.billText=function(o){const p=SON.parse(o),k=SON.storeOf(o),st=SON.STORES[k]||{n:k};const L=(o.items||[]).map(x=>`${SE.capNm(x.n)} ${fq(num(x.q),x.u||"pc")} = ₹${Math.round(num(x.q)*num(x.s)*100)/100}`).join("\n");
  const sub=(o.items||[]).reduce((a,x)=>a+num(x.q)*num(x.s),0),tot=p.total||sub;
  return `🧾 *${st.n}* — बिल\n${o.name||""} जी\n\n${L}\n\nसामान ₹${Math.round(sub*100)/100}${tot>sub+0.5?"\nडिलीवरी ₹"+Math.round(tot-sub):""}\n*कुल ₹${Math.round(tot)}*\n🙏 धन्यवाद — 177 वेट कैंटीन ऑनलाइन`};
const ST={new:["🆕","नया"],billing:["🧾","बिल बन रहा"],acc:["✓","स्वीकार"],pack:["📦","पैक"],out:["🛵","रास्ते में"],done:["✅","पहुँचा"],cancel:["✕","रद्द"]};
SON.accts=[];
SON.watch=function(){if(S.demo||!S.db||SON._un)return;
  try{SON._un=S.db.collection("orders").where("status","in",ACTIVE).onSnapshot(s=>{const all=s.docs.map(d=>({id:d.id,...d.data()}));
    /* 👤 नया खाता / नंबर बदला — ऑर्डर नहीं: अलार्म नहीं, सूचना + "acct" */
    all.filter(o=>o.src==="signup"&&o.status==="new").forEach(o=>{SON.seenAcct(o);S.db.collection("orders").doc(o.id).update({status:"acct",seenTs:Date.now()}).catch(()=>{})});
    SX.orders=all.filter(o=>o.src!=="signup").sort((a,b)=>num(b.ts)-num(a.ts));SX.orderPill();SON.rsSync();SON.rkSync();if(!SON._rkT)SON._rkT=setInterval(()=>{if(!document.hidden)SON.rkSync()},20000);
    if($("#sheet .son-sheet"))SON.sheet()},()=>{});
    if(SON.acctNew())SON.acctLoad();
    else SON._ua=S.db.collection("orders").where("src","==","signup").onSnapshot(s=>{SON.accts=s.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>num(b.ts)-num(a.ts)).slice(0,200)},()=>{})}catch(e){}};
/* 🔥 15-12 (विक्रम जी की हाँ, शर्त: रात 11 के बाद, गड़बड़ हो तो पुराना तरीका): "👤 ऑनलाइन खाते" की सूची के लिए हर फ़ोन हर बार खुलते ही
   सारे साइन-अप doc पढ़ता था (हर doc = 1 पढ़ाई, लगातार सुनना)। अब: मालिक का फ़ोन 6 घंटे में एक बार पढ़कर फ़ोन में रखे; साथी के फ़ोन तभी पढ़ें
   जब ऑनलाइन-ऑर्डर की शीट खुले (एक बार)। नए साइन-अप ऑर्डर-पेज से अब बनते ही नहीं (15-12)। बिलिंग/ऑर्डर-घंटी से इसका कोई लेना-देना नहीं।
   पुराना तरीका: settings/main.sonAcctOld = true (या 15-12 रात 11 से पहले) */
SON.acctNew=function(){try{if((S.settings||{}).sonAcctOld)return false}catch(e){}return Date.now()>=Date.parse("2026-12-15T23:00:00+05:30")};
SON.acctLoad=async function(force){if(S.demo||!S.db||SON._acctBusy)return;const K="son_acct",own=!!S.isOwner;
  try{if(own){const c=JSON.parse(localStorage.getItem(K)||"null");if(c&&Array.isArray(c.a)&&!SON.accts.length)SON.accts=c.a;if(!force&&c&&Date.now()-(+c.ts||0)<6*36e5)return}
    else if(!force)return;/* साथी: शीट खुलने पर ही (force) */
    if(!own){if(SON._acctAt)return;SON._acctAt=Date.now()}SON._acctBusy=1;
    const s=await S.db.collection("orders").where("src","==","signup").get();SON.accts=s.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>num(b.ts)-num(a.ts)).slice(0,200);SON._acctAt=Date.now();
    if(own)try{localStorage.setItem(K,JSON.stringify({ts:Date.now(),a:SON.accts}))}catch(e){}}catch(e){}finally{SON._acctBusy=0}
  if(own&&!SON._acctT)SON._acctT=setInterval(()=>{if(!document.hidden)SON.acctLoad()},60*60e3)};
/* 🔁 रसोई-नकल: रसोई ऐप में ऑर्डर उठ गया (status "new" नहीं रहा) या 3 घंटे पुराना → 177 की नकल "rs" (सूची से हटे, घंटी चुप) */
SON._rsAt={};SON.rsSync=async function(){if(S.demo||!S.db)return;const rc=((window.SE_CONFIG||{}).stores||{}).rasoi||{};
  for(const o of (SX.orders||[]).filter(o=>o.status==="new"&&SON.isRS(o))){const id=SON.parse(o).rs;if(Date.now()-(SON._rsAt[o.id]||0)<30000)continue;SON._rsAt[o.id]=Date.now();
    let st="new";try{if(Date.now()-num(o.ts)>3*3600000)st="old";else if(rc.pid&&rc.key){const r=await fetch("https://firestore.googleapis.com/v1/projects/"+rc.pid+"/databases/(default)/documents/orders/"+encodeURIComponent(id)+"?key="+rc.key);
      if(r.status===404)st="gone";else if(r.ok){const j=await r.json();st=((j.fields||{}).status||{}).stringValue||"new";SON._rsBy=Object.assign(SON._rsBy||{},{[o.id]:((j.fields||{}).aby||{}).stringValue||""})}}}catch(e){}
    if(st!=="new")S.db.collection("orders").doc(o.id).update({status:"rs",rsSt:st,dts:Date.now(),...((SON._rsBy||{})[o.id]?{rsBy:String(SON._rsBy[o.id]).slice(0,30)}:{})}).catch(()=>{})}};
SON.old=o=>{const m=String(o.note||"").match(/old:(\d{10})/);return m?m[1]:""};
SON.seenAcct=function(o){const k="son_seen_"+o.id;if(LSx.get(k))return;LSx.set(k,"1");const old=SON.old(o);
  try{beep(true)}catch(e){}toast(old?`📱 ${o.name||"ग्राहक"} ने नंबर बदला: ${old} → ${o.phone}`:`👤 नया ऑनलाइन खाता: ${o.name||""} · ${o.phone}`)};
SON.acctHTML=function(max){const A=SON.accts||[];if(!A.length)return `<p class="note" style="margin:0">अभी कोई ऑनलाइन खाता नहीं बना।</p>`;
  const today0=new Date();today0.setHours(0,0,0,0);const nT=A.filter(o=>num(o.ts)>=today0.getTime()).length;
  return `<p class="note" style="margin:0 0 4px">कुल ${A.length} · आज ${nT} — इनसे फोन करके पूछ सकते हैं, ऑर्डर में कोई दिक्कत तो नहीं</p><div class="son-acl">${A.slice(0,max||30).map(o=>{const old=SON.old(o);
    return `<div class="son-ac"><div><b>${esc(o.name||"—")}</b><span>${old?`📱 नंबर बदला: <s>${esc(old)}</s> → `:"👤 नया खाता · "}${esc(o.phone)} · ${ago(o.ts)}</span></div>
    <a href="tel:+91${esc(o.phone)}" aria-label="कॉल">📞</a><a target="_blank" rel="noopener" href="${wa("🙏 नमस्ते "+(o.name||"")+" जी, 177 Wet Canteen में आपका स्वागत है! ऑर्डर में कोई मदद चाहिए तो बताइए।",o.phone)}" aria-label="WhatsApp">💬</a></div>`}).join("")}</div>`};
if(window.SX){SX.watchOrders=SON.watch;SX.ordersSheet=()=>SON.sheet()}
/* कदम: Firestore ऑर्डर + ग्राहक की ट्रैकिंग (pub/ot_<id>, सिर्फ़ स्थिति — कोई निजी जानकारी नहीं) */
SON.step=async function(id,st,extra){extra=extra||{};const o=(SX.orders||[]).find(x=>x.id===id)||{};const rom=t=>window.SRc&&SRc.roman?SRc.roman(String(t||"")):String(t||"");const by=rom(String(biller()||"").split(/\s+/)[0]);/* ग्राहक-पेज अंग्रेज़ी में — नाम रोमन (मनोहर → Manohar) */
  const etaTs=extra.mins?Date.now()+extra.mins*60000:(o.etaTs||0);
  const pubSt={new:"new",billing:"pack",acc:"acc",pack:"pack",out:"out",done:"done",cancel:"cancel"}[st]||st;
  const msg=extra.msg?rom(extra.msg):(st==="out"&&extra.rider?"🛵 "+rom(extra.rider)+" is bringing your order":st==="pack"?"Your items are being packed":"");
  /* 📍 डिलीवरी का सबूत: "भेज दिया"/"पहुँच गया" दबाते समय किसने, कब, फोन कहाँ था — मालिक लोकेशन टैब में ग्राहक के घर से दूरी देखें */
  const loc=(st==="out"||st==="done")&&window.SR&&SR.locNow?SR.locNow():null;if((st==="out"||st==="done")&&!loc&&window.SR&&SR.quickFix)SR.quickFix();
  const stamp=["acc","out","done","cancel"].includes(st)?{[st+"Ts"]:Date.now(),[st+"Uid"]:S.uid||"",...(loc?{[st+"Loc"]:loc}:{})}:{};
  try{if(!S.demo&&S.db){await S.db.collection("orders").doc(id).update({status:st,dts:Date.now(),byName:biller()||"",...stamp,...(etaTs?{etaTs}:{}),...(extra.rider?{rider:extra.rider}:{}),...(extra.billNo?{billNo:extra.billNo}:{}),...(extra.reason?{reason:extra.reason}:{})});
      const pp=window.SA&&SA.points&&o.phone?SA.points(String(o.phone).replace(/\D/g,"").slice(-10)):null;/* 🎁 ग्राहक को उसके पॉइंट दिखें (सिर्फ़ गिनती) */
      await S.db.collection("pub").doc("ot_"+id).set({st:pubSt,ts:Date.now(),by,...(pp?{pts:pp.left,ptsPer:+((S.settings&&S.settings.pts&&S.settings.pts.per)||100)}:{}),...(etaTs?{eta:etaTs}:{}),msg:msg||""/* 23-11: पुराना संदेश ("being packed") अगले कदम पर न दिखे */,...(extra.billNo?{billNo:extra.billNo}:{})},{merge:true})}}
  catch(e){toast("नहीं हुआ: "+(e.code||e.message||""));return false}
  toast(({acc:"✓ ऑर्डर स्वीकार — ग्राहक को दिख रहा",pack:"📦 पैक हो रहा",out:"🛵 रास्ते में",done:"✅ ऑर्डर पूरा",cancel:"✕ रद्द"})[st]||"✓");return true};
if(window.SX)SX.orderSet=(id,status,extra)=>SON.step(id,status,extra);
const ago=ts=>{const m=Math.floor((Date.now()-num(ts))/60000);return m<1?"अभी":m<60?m+" मि पहले":Math.floor(m/60)+" घं पहले"};
SON.sheet=function(){if(window.SRG)SRG.silence();if(!S.isOwner&&SON.acctNew()&&!SON._acctAt)SON.acctLoad(true).then(()=>{if(document.querySelector("#sheet .son-sheet"))SON.sheet()});const L=SX.orders||[];const link=SON.link();
  const card=o=>{const p=SON.parse(o),st=o.status||"new",[ic,tx]=ST[st]||["",st],old=st==="new"&&Date.now()-num(o.ts)>3*60000;
    const items=(window.SRK?SRK.sortItems(o.items||[]):(o.items||[])).map(x=>{const r=window.SRK?SRK.norm((item(x.id)||{}).rack):"",ff=(item(x.id)||{}).cat==="fast";/* 🍕 12-12: फास्ट फूड = डोसा पॉइंट पर बनाना */return `${r?`<i class="son-rk">📍${esc(r)}</i> `:""}${ff?"🍕 ":""}${esc(SE.capNm(x.n))} <b>${fq(num(x.q),x.u||"pc")}</b>`}).join(" · ");/* 📍 रैक के क्रम में — एक चक्कर में पूरा ऑर्डर */
    const est=p.total||(o.items||[]).reduce((a,x)=>a+num(x.q)*num(x.s),0);const eta=o.etaTs?new Date(o.etaTs).toLocaleTimeString("hi-IN",{hour:"numeric",minute:"2-digit"}):"";
    const sk=SON.storeOf(o),so=SON.STORES[sk]||{i:"🏬",n:sk},sph=sk!=="mh"?SON.storePh(sk):"",gp=p.grp?String(p.grp).split("/"):null;
    return `<div class="card2 son-o ${st}${old?" late":""} son-s-${esc(sk)}"><div class="son-sb"><span>${so.i} ${esc(so.n)}</span>${gp?`<i>🧺 एक ही ग्राहक के ${esc(gp[1]||"")} ऑर्डर</i>`:""}</div><div class="son-h"><span class="son-st">${ic} ${tx}</span><b>${esc(o.name||"ग्राहक")}</b><small>${ago(o.ts)}${eta?" · ⏱️ "+eta:""}</small></div>
    <div class="son-m">${p.mode==="p"?"🏪 दुकान से लेंगे":"🛵 घर पहुँचाना"} · ${p.pay?(p.pay==="UPI"?"📱 UPI":"💵 नकद"):""} · ⏰ ${esc(p.when||"अभी")} · <b>≈ ${rs(Math.round(est))}</b>${p.cpn?` · <b style="color:var(--chili)">🎟️ कूपन ${esc(p.cpn)} −${rs(p.cpnOff)} (बिल में छूट दें)</b>`:""}</div>
    ${o.addr&&p.mode!=="p"?`<div class="son-a">📍 ${esc(o.addr)}${p.ll?` · <a href="https://www.google.com/maps/search/?api=1&query=${esc(p.ll)}" target="_blank" rel="noopener">नक्शा ↗</a>`:""}</div>`:""}
    <div class="son-i">${items}</div>${p.note?`<div class="son-a">📝 ${esc(p.note)}</div>`:""}${p.alt?`<div class="son-a">☎️ कॉल के लिए: <a href="tel:+91${esc(p.alt)}">${esc(p.alt)}</a></div>`:""}${o.rider?`<div class="son-a">🛵 ${esc(o.rider)}</div>`:""}
    ${SON.isRS(o)?`<div class="son-a son-rs" style="background:#fff7ed;border-left:4px solid #d97706;border-radius:8px;padding:6px 8px">🍛 <b>यह ऑर्डर रसोई ऐप में है</b> — वहाँ 1 मिनट में किसी ने नहीं उठाया। ${esc(so.mgrN||"मैनेजर")} को कॉल करें या रसोई को भेजें, फिर "✓ रसोई को बता दिया" दबाएँ।</div>`:""}
    ${SON.isRK(o)&&st==="new"?(SON.rkSt[o.id]&&SON.rkSt[o.id]!=="new"?`<div class="son-a son-rkx" style="background:#f0fdf4;border-left:4px solid #16a34a;border-radius:8px;padding:6px 8px">✅ <b>${esc((SON.rkBy||{})[o.id]||"स्वरूप जी")}</b> ने रसोई ऐप में स्वीकार किया — अब सामान तैयार करें</div>`:`<div class="son-a son-rkx" style="background:#fffbeb;border-left:4px solid #d97706;border-radius:8px;padding:6px 8px">🍛 स्वरूप जी के रसोई ऐप में भी बज रहा है</div>`):""}
    <div class="son-b">${SON.isRS(o)?`${so.mgr?`<a class="g" href="tel:+91${esc(so.mgr)}">📞 ${esc(so.mgrN||"मैनेजर")}</a>`:""}<button data-sonrs="${esc(o.id)}">✓ रसोई को बता दिया</button>`:st==="new"?`<span class="son-l">स्वीकार:</span>${[15,30,45].map(m=>`<button data-sona="${esc(o.id)}" data-mins="${m}">✓ ${m} मि</button>`).join("")}`
      :st==="acc"||st==="billing"?`<button data-sonst="pack" data-id="${esc(o.id)}">📦 पैक हो गया</button>`
      :st==="pack"?(p.mode==="p"?`<button data-sonst="done" data-id="${esc(o.id)}">✅ ग्राहक ले गया</button>`:`<button data-sonout="${esc(o.id)}">🛵 भेज दिया</button>`)
      :st==="out"?`<button data-sonst="done" data-id="${esc(o.id)}">✅ पहुँच गया</button>`:""}
      <a class="g" target="_blank" rel="noopener" href="${wa(SON.groupText(o),"")}">📲 ग्रुप में भेजें</a>
      ${sk!=="mh"?`<a class="g" target="_blank" rel="noopener" href="${wa(SON.storeText(o),sph)}">📲 ${esc(so.n.split(" ")[0])} को भेजें</a><a class="g" target="_blank" rel="noopener" href="${wa(SON.billText(o),o.phone)}">🧾 बिल</a>`:st!=="billing"?`<button class="g" data-sxobill="${esc(o.id)}">🧾 बिल</button>`:""}
      <a class="g" href="tel:+91${esc(o.phone||"")}">📞</a><a class="g" target="_blank" rel="noopener" href="${wa(`🙏 नमस्ते ${o.name||""} जी, 177 वेट कैंटीन — आपका ऑर्डर ${st==="new"?"मिल गया":"तैयार हो रहा"} है।${eta?" लगभग "+eta+" तक।":""}`,o.phone)}">💬</a>
      <button class="g r" data-sonx="${esc(o.id)}">✕</button></div></div>`};
  $("#sheet").innerHTML=`<div class="scrim" data-close><div class="sheet px son-sheet" role="dialog" aria-label="ग्राहकों के ऑर्डर"><div class="grab"></div>
  <div class="sh-head"><div><h3>📥 घर बैठे ऑर्डर (${L.length})</h3><span class="note">नया ऑर्डर तुरंत स्वीकार करें — ग्राहक अपने फोन पर देख रहा है</span></div><button class="x" data-close aria-label="बंद करें">✕</button></div>
  ${L.length?L.map(card).join(""):'<div class="empty">अभी कोई ऑर्डर नहीं 🙂</div>'}
  <details class="card2 son-acc"><summary><b>👤 ऑनलाइन खाते (${(SON.accts||[]).length})</b></summary>${SON.acctHTML(30)}</details>
  ${S.isOwner||S.demo?`<button class="big ghost" data-sonrep="1" style="width:100%;margin:6px 0 0">📒 ऑनलाइन ऑर्डर का पूरा हिसाब (किसने कब उठाया)</button>`:""}<div class="son-ft"><button class="big ghost" data-srgopen>🔔 घंटी</button><button class="big ghost" data-sxolink>🔗 लिंक भेजें</button><button class="big ghost" data-sonqr>📲 QR कार्ड</button></div>
  <p class="note" style="text-align:center;margin:6px 0 0">${esc(link)}</p></div></div>`};
document.addEventListener("click",async e=>{const t=e.target;let b;
  if((b=t.closest("[data-sona]"))){b.disabled=true;const ok=await SON.step(b.dataset.sona,"acc",{mins:+b.dataset.mins});if(!ok)b.disabled=false;/* 23-11: नेट न हो तो बटन फिर दबे */SON.alarm();return}
  if((b=t.closest("[data-sonrs]"))){b.disabled=true;try{await S.db.collection("orders").doc(b.dataset.sonrs).update({status:"rs",rsSt:"told",byName:biller()||"",dts:Date.now()});toast("✓ ठीक — रसोई को बता दिया")}catch(x){b.disabled=false;toast("नहीं हुआ — नेट देखें")}return}
  if((b=t.closest("[data-sonst]"))){b.disabled=true;const ok=await SON.step(b.dataset.id,b.dataset.sonst);if(!ok)b.disabled=false;return}
  if((b=t.closest("[data-sonout]"))){const r=prompt("कौन ले जा रहा है? (नाम)",LSx.get("son_rider")||String(biller()||"").split(/\s+/)[0]);if(r===null)return;LSx.set("son_rider",r.trim());await SON.step(b.dataset.sonout,"out",{rider:r.trim().slice(0,20)});return}
  if((b=t.closest("[data-sonx]"))){const r=prompt("रद्द क्यों? (ग्राहक को अंग्रेज़ी में दिखेगा)","Item out of stock");if(r===null)return;await SON.step(b.dataset.sonx,"cancel",{reason:r.slice(0,60),msg:r.slice(0,60)});return}
  if((b=t.closest("[data-sonstore]"))){const k=b.dataset.sonstore,st={...(SON.cfg().stores||{})};st[k]={...(st[k]||{}),on:(st[k]||{}).on===false};SON.save({stores:st});try{renderSettings()}catch(x){}return}
  if(t.closest("[data-sonmenu]")){SON.menuSheet();return}
  if((b=t.closest("[data-soncpf]"))){const cp={...(SON.cfg().cpn||{})};cp.first=!cp.first;await SON.save({cpn:cp});try{renderSettings()}catch(x){}return}
  if((b=t.closest("[data-sompin]"))){const id=b.dataset.sompin,P={...(SON.cfg().pin||{})},v=+P[id]>0?-1:+P[id]<0?0:1;if(v)P[id]=v;else delete P[id];await SON.save({pin:P});toast(v>0?"📌 ग्राहक-पेज पर सबसे ऊपर":v<0?"⬇ ग्राहक-पेज पर नीचे":"↕ अपने-आप वाला क्रम (बिक्री से)");SON.menuSheet();return}
  if((b=t.closest("[data-somhide]"))){const id=b.dataset.somhide,h=SON.cfg().hide||{},I=new Set(h.i||[]);I.has(id)?I.delete(id):I.add(id);await SON.save({hide:{...h,i:[...I]}});toast(I.has(id)?"🚫 ग्राहक को नहीं दिखेगा":"👁 ग्राहक को दिखेगा");SON.menuSheet();return}
  if((b=t.closest("[data-somadd]"))){const n=String($("#somN").value||"").trim().toUpperCase().slice(0,40),sv=num($("#somS").value),veg=$("#somV").value==="1";if(n.length<3||!(sv>0)){toast("नाम और भाव दोनों लिखें");return}
    const rx=[...(SON.cfg().rx||[])];rx.push({id:"rs-x"+Date.now().toString(36),n,s:sv,veg});await SON.save({rx:rx.slice(-60)});toast("✓ "+n+" ₹"+sv+" जुड़ गया");SON.menuSheet();return}
  if((b=t.closest("[data-somdel]"))){await SON.save({rx:(SON.cfg().rx||[]).filter(x=>x.id!==b.dataset.somdel)});SON.menuSheet();return}
  if((b=t.closest("[data-somt]"))){SON._mt=b.dataset.somt;SON.menuSheet();return}
  if((b=t.closest("[data-somveg]"))){SON._mv=b.dataset.somveg;SON.menuSheet();return}
  if((b=t.closest("[data-sonon]"))){SON.save({[b.dataset.sonon]:!SON.cfg()[b.dataset.sonon]});try{renderSettings()}catch(x){}return}
  if((b=t.closest("[data-sonrep]"))){SON.report(+b.dataset.sonrep||1);return}
  if(t.closest("[data-sonqr]")){SON.qrSheet();return}
  if((b=t.closest("[data-sonqrsh]"))){SON.qrShare(b.dataset.sonqrsh);return}
  if(t.closest("[data-sonpub]")){await SON.publish(true);toast("✓ ग्राहक-पेज पर आज के भाव और स्टॉक भेज दिए");return}
  if((b=t.closest("[data-noonline]"))){const it=item(b.dataset.noonline);if(!it)return;const v=!it.noOnline;it.noOnline=v;
    try{if(!S.demo&&S.db)await S.db.collection("items").doc(it.id).update({noOnline:v})}catch(x){}b.setAttribute("aria-pressed",String(!v));toast(v?"🌐 ऑनलाइन से छिपाया":"🌐 ऑनलाइन दिखेगा");SON.publish(true)}});
/* बिल सेव हुआ (SX.checkOrderDone) → पहुँचा/पूरा, बिल नंबर ग्राहक को */


/* 📒 12-12 शाम (विक्रम जी): "मालिक को पता चलना चाहिए — कौन-से ऑर्डर आए, किसके पास गए, किसने कब क्या किया"।
   सिर्फ़ मालिक। orders संग्रह से (ts ≥ शुरू) — हर ऑर्डर: दुकान, ग्राहक, रकम, घंटी किस-किस पर, किसने कितने मिनट में उठाया, भेजा/पहुँचा/रद्द।
   🍛 रसोई का असली ऑर्डर रसोई ऐप में — यहाँ उसकी नकल ("🔁RS"): रसोई ऐप में उठा (rsSt acc/done, rsBy) या 177 फ़ोन से "रसोई को बता दिया" (told)। */
const mny=n=>"₹"+Math.round(num(n)).toLocaleString("en-IN");
SON.RING={rasoi:"स्वरूप जी (रसोई ऐप) → दिनेश जी न्यू → आप",mh:"दिनेश जी न्यू → आप",fast:"दिनेश जी न्यू → आप",sabji:"दिनेश जी न्यू → आप"};
SON.repRow=function(o,now){now=now||Date.now();const p=SON.parse(o),k=SON.storeOf(o),so=SON.STORES[k]||{i:"🏬",n:k},isRs=SON.isRS(o),st=o.status||"new";
  const mins=t=>t?Math.max(0,Math.round((num(t)-num(o.ts))/60000)):null,amt=Math.round(p.total||(o.items||[]).reduce((a,x)=>a+num(x.q)*num(x.s),0));
  let who="",acc=null,res="",bad=false;
  if(isRs){const r=o.rsSt||"";acc=st==="rs"?mins(o.dts):null;
    who=st!=="rs"?"":r==="told"?"177 फ़ोन से रसोई को बताया"+(o.byName?" — "+o.byName:""):["acc","pack","out","done"].includes(r)?(o.rsBy||"स्वरूप जी")+" (रसोई ऐप)":r==="cancel"?"रसोई ऐप में रद्द":r==="old"?"3 घंटे तक नहीं उठा":r==="gone"?"रसोई ऐप में मिटा":"";
    res=st==="new"?"⏳ अभी नहीं उठा":r==="done"?"✅ पहुँचा":r==="cancel"?"✕ रद्द":r==="told"?"📞 रसोई को बताया":"✓ रसोई ने उठाया";bad=st==="new"&&now-num(o.ts)>5*60000||r==="old"||r==="gone"}
  else{acc=mins(o.accTs||(st!=="new"&&st!=="cancel"?o.dts:0));who=st==="new"?"":(o.byName||"");
    res=st==="done"?"✅ पहुँचा"+(o.doneTs?" ("+mins(o.doneTs)+" मि)":""):st==="out"?"🛵 रास्ते में"+(o.rider?" · "+o.rider:""):st==="cancel"?"✕ रद्द"+(o.reason?" — "+o.reason:""):st==="pack"?"📦 पैक":st==="acc"||st==="billing"?"✓ स्वीकार":"⏳ अभी नहीं उठा";
    bad=st==="new"&&now-num(o.ts)>5*60000||acc!=null&&acc>5}
  return {id:o.id,ts:num(o.ts),k,shop:so.i+" "+so.n,name:o.name||"ग्राहक",ph:String(o.phone||"").slice(-10),amt,pay:p.pay||"",ring:SON.RING[k]||SON.RING.mh,who,acc,res,bad,st,bill:o.billNo||""}};
SON.repData=function(L,now){const R=(L||[]).filter(o=>o&&o.src!=="signup"&&o.status!=="acct").map(o=>SON.repRow(o,now)).sort((a,b)=>b.ts-a.ts);
  const by={};R.forEach(r=>{const b=by[r.k]=by[r.k]||{n:0,amt:0,cx:0};b.n++;if(r.st!=="cancel"&&!(r.st==="rs"&&/रद्द/.test(r.res)))b.amt+=r.amt;else b.cx++});
  const A=R.filter(r=>r.acc!=null);return {rows:R,by,n:R.length,amt:Object.values(by).reduce((a,b)=>a+b.amt,0),avg:A.length?Math.round(A.reduce((a,r)=>a+r.acc,0)/A.length*10)/10:null,late:R.filter(r=>r.bad).length,open:R.filter(r=>r.st==="new").length}};
SON.repHTML=function(D,days){const t=ts=>new Date(ts).toLocaleString("hi-IN",{day:"numeric",month:"short",hour:"numeric",minute:"2-digit"});
  return `<div class="seg" style="margin:0 0 8px">${[[1,"आज"],[7,"7 दिन"],[30,"30 दिन"]].map(([d,l])=>`<button type="button" class="chip" data-sonrep="${d}" aria-pressed="${days===d}">${l}</button>`).join("")}</div>
  <div class="son-k"><div><span>ऑर्डर</span><b>${D.n}</b></div><div><span>रकम</span><b>${mny(D.amt)}</b></div><div><span>उठाने में औसत</span><b>${D.avg==null?"—":D.avg+" मि"}</b></div><div><span>⚠ देर / छूटे</span><b style="color:${D.late?"var(--chili)":"inherit"}">${D.late}</b></div></div>
  <div class="son-rb">${Object.entries(D.by).map(([k,b])=>`<span>${(SON.STORES[k]||{i:"🏬"}).i} ${esc((SON.STORES[k]||{n:k}).n)} · <b>${b.n}</b> · ${mny(b.amt)}${b.cx?` · ✕${b.cx}`:""}</span>`).join("")||""}</div>
  ${D.rows.length?D.rows.map(r=>`<div class="card2 son-rr${r.bad?" bad":""}"><div class="son-h"><span>${esc(r.shop)}</span><b>${esc(r.name)}</b><small>${t(r.ts)} · ${mny(r.amt)}${r.pay?" · "+esc(r.pay):""}</small></div>
    <div class="son-a">🔔 घंटी: ${esc(r.ring)}</div>
    <div class="son-a">${r.who?`👤 <b>${esc(r.who)}</b>${r.acc!=null?` ने <b>${r.acc} मि</b> में उठाया`:""}`:r.st==="new"?"⚠ अभी तक किसी ने नहीं उठाया":"👤 —"} · ${esc(r.res)}${r.bill?` · 🧾 ${esc(r.bill)}`:""}</div></div>`).join(""):'<div class="empty">इस समय में कोई ऑनलाइन ऑर्डर नहीं</div>'}`};
SON.report=async function(days){if(!S.isOwner&&!S.demo){toast("यह हिसाब सिर्फ़ मालिक के लिए");return}days=days||1;const from=days===1?new Date(new Date().setHours(0,0,0,0)).getTime():Date.now()-days*864e5;
  const box=()=>$("#sheet .son-rep-b");
  $("#sheet").innerHTML=`<div class="scrim" data-close><div class="sheet px son-sheet" role="dialog" aria-label="ऑनलाइन ऑर्डर का हिसाब"><div class="grab"></div>
  <div class="sh-head"><div><h3>📒 ऑनलाइन ऑर्डर का हिसाब</h3><span class="note">कौन-सा ऑर्डर आया · घंटी किसके पास · किसने कितनी देर में उठाया</span></div><button class="x" data-close aria-label="बंद करें">✕</button></div>
  <div class="son-rep-b"><div class="empty">⏳ ला रहे हैं…</div></div></div></div>`;
  $("#sheet").onclick=e=>{if(e.target.matches("[data-close]")||e.target.closest(".x[data-close]"))closeSheet()};
  let L=[];try{if(S.db&&!S.demo){const q=await S.db.collection("orders").where("ts",">=",from).get();L=q.docs.map(d=>({id:d.id,...d.data()}))}else L=(SX.orders||[]).filter(o=>num(o.ts)>=from)}catch(e){if(box())box().innerHTML=`<div class="empty">नहीं आया — नेट देखें (${esc(e.code||"")})</div>`;return}
  if(box())box().innerHTML=SON.repHTML(SON.repData(L),days)};
/* 🔔 जब तक कोई स्वीकार न करे — हर 45 सेकंड बीप (दुकान में शोर हो तब भी छूटे नहीं) */
SON.alarm=function(){clearInterval(SON._al);SON._al=setInterval(()=>{const n=(SX.orders||[]).filter(o=>o.status==="new").length;if(!n){clearInterval(SON._al);SON._al=0;return}
  try{beep(true);setTimeout(()=>beep(true),300)}catch(e){}try{if(navigator.vibrate)navigator.vibrate([150,80,150])}catch(e){}},45000)};
const op=window.SX&&SX.orderPill;if(op)SX.orderPill=function(){op.apply(this,arguments);if((SX.orders||[]).some(o=>o.status==="new")&&!SON._al)SON.alarm()};

/* ================= 📲 घर-घर का QR कार्ड (छापकर हर घर पर — स्कैन करो, ऑर्डर करो) ================= */
SON.qrCanvas=async function(){const link=SON.link(),W=1240,H=1748,c=document.createElement("canvas");c.width=W;c.height=H;const x=c.getContext("2d");
  try{await document.fonts.load('800 60px "Baloo 2"');await document.fonts.load('700 40px "Mukta"')}catch(e){}
  const F=(w,px,f)=>`${w} ${px}px ${f||'"Baloo 2","Mukta",sans-serif'}`,ctr=(t,y,f,col)=>{x.font=f;x.fillStyle=col||"#14181c";x.textAlign="center";x.fillText(t,W/2,y)};
  const rr=(X,Y,w,h,r)=>{x.beginPath();x.moveTo(X+r,Y);x.arcTo(X+w,Y,X+w,Y+h,r);x.arcTo(X+w,Y+h,X,Y+h,r);x.arcTo(X,Y+h,X,Y,r);x.arcTo(X,Y,X+w,Y,r);x.closePath()};
  x.fillStyle="#fffdf5";x.fillRect(0,0,W,H);
  x.fillStyle="#f8cb46";x.fillRect(0,0,W,400);x.fillStyle="#0c831f";x.fillRect(0,400,W,16);
  try{const im=await new Promise((r,j)=>{const i=new Image();i.onload=()=>r(i);i.onerror=j;i.src="icon.png"});x.save();rr(W/2-70,40,140,140,30);x.clip();x.drawImage(im,W/2-70,40,140,140);x.restore()}catch(e){}
  ctr("177 Wet Canteen",262,F(800,92),"#1a1a1a");ctr("Barmer",330,F(700,40),"#3b3b2f");ctr("वेट कैंटीन",385,F(700,38),"#3b3b2f");
  ctr("घर बैठे ऑर्डर करें",520,F(800,96),"#0a6b19");ctr("Scan · Order · Get it at your door 🛵",590,F(700,44),"#14181c");
  x.fillStyle="#fff";x.strokeStyle="#0c831f";x.lineWidth=10;rr(W/2-410,640,820,820,48);x.fill();x.stroke();
  let m=null;try{const q=new QRCode(document.createElement("div"),{text:link,width:64,height:64,correctLevel:QRCode.CorrectLevel?QRCode.CorrectLevel.H:2});m=q&&q._oQRCode}catch(e){}
  if(!m)throw new Error("QR");const n=m.getModuleCount(),cs=Math.floor(720/n),o0=Math.round(W/2-cs*n/2),o1=Math.round(1050-cs*n/2);x.fillStyle="#0b3d14";
  for(let r=0;r<n;r++)for(let k=0;k<n;k++)if(m.isDark(r,k))x.fillRect(o0+k*cs,o1+r*cs,cs,cs);
  x.fillStyle="#fff";rr(W/2-76,974,152,152,28);x.fill();try{const im=await new Promise((r,j)=>{const i=new Image();i.onload=()=>r(i);i.onerror=j;i.src="icon.png"});x.drawImage(im,W/2-58,992,116,116)}catch(e){}
  ctr("📷 कैमरा खोलें → QR पर रखें → ऑर्डर करें",1530,F(700,44));
  ctr("🍬 मिठाई · 🥟 नाश्ता · 🛒 किराना · 🥛 दूध",1600,F(700,42),"#3b3b2f");
  const ph=String((S.settings&&(S.settings.ownerPh||S.settings.shopPh))||"").replace(/\D/g,"").slice(-10);
  x.fillStyle="#0c831f";x.fillRect(0,H-100,W,100);ctr((ph?"📞 "+ph+"  ·  ":"")+link.replace(/^https?:\/\//,""),H-36,F(700,36),"#fff");
  return c};
SON.qrSheet=async function(){toast("📲 QR कार्ड बन रहा है…");let c;try{c=await SON.qrCanvas()}catch(e){toast("QR नहीं बना");return}SON._qr=c;
  $("#sheet").innerHTML=`<div class="scrim" data-close><div class="sheet px" role="dialog" aria-label="QR कार्ड"><div class="grab"></div><div class="sh-head"><h3>📲 घर-घर का QR कार्ड</h3><button class="x" data-close aria-label="बंद करें">✕</button></div>
    <img src="${c.toDataURL("image/jpeg",.9)}" alt="QR कार्ड" style="width:100%;border-radius:14px;box-shadow:0 2px 10px rgba(0,0,0,.12)">
    <p class="note">इसे छपवाकर हर घर/क्वार्टर पर लगाएँ — ग्राहक कैमरे से स्कैन करके सीधा ऑर्डर पेज खोलेगा। आकार A6 (पोस्टकार्ड) — A4 पर 4 भी छप सकते हैं।</p>
    <div class="row2" style="margin:0"><button class="big" data-sonqrsh="share">📤 WhatsApp / शेयर</button><button class="big ghost" data-sonqrsh="save">⬇️ फोटो सेव</button></div></div></div>`;
  $("#sheet").onclick=e=>{if(e.target.matches("[data-close]")||e.target.closest(".x[data-close]"))closeSheet()}};
SON.qrShare=async function(how){const c=SON._qr||await SON.qrCanvas(),name="MH177_Order_QR.png",txt="🛵 177 Wet Canteen — घर बैठे ऑर्डर करें: "+SON.link();
  try{if(window.SENative&&SENative.isNative){await SENative.BtPrinter.shareBytes({name,data:c.toDataURL("image/png").split(",")[1],mime:"image/png"});return}
    const blob=await new Promise(r=>c.toBlob(r,"image/png")),f=new File([blob],name,{type:"image/png"});
    if(how==="share"&&navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],text:txt});return}
    const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},3000);toast("⬇️ QR कार्ड सेव हो गया")}
  catch(e){if(e&&e.name!=="AbortError")toast("शेयर नहीं हुआ")}};

/* ================= 🌐 ऑनलाइन मेन्यू — ग्राहक को अभी क्या दिख रहा (तीनों दुकानें) ================= */
SON.menus={};
SON.loadMenus=async function(){const sc=((window.SE_CONFIG||{}).stores||{}).sabji||{};
  try{if(sc.pid){const r=await fetch("https://firestore.googleapis.com/v1/projects/"+sc.pid+"/databases/(default)/documents/pub/rates?key="+sc.key,{cache:"no-store"});if(r.ok){const j=await r.json();const it=(((j.fields||{}).items||{}).arrayValue||{}).values||[];
      SON.menus.sabji=it.map(v=>{const f=(v.mapValue||{}).fields||{},g=k=>{const x=f[k]||{};return x.stringValue??(x.integerValue!=null?+x.integerValue:x.doubleValue)};const pp=String(g("p")||"");return {id:"sx-"+g("id"),n:String(g("e")||g("n")||"").toUpperCase(),hi:g("e")?g("n"):"",s:+g("s")||0,u:g("u")||"kg",c:g("c")||"sabzi",p:pp?(/^https?:/.test(pp)?pp:sc.base+pp.replace(/^\.?\//,"")):""}}).filter(x=>x.s>0)}}}catch(e){SON.menus.sabjiErr=1}
  try{const r=await fetch("order/rasoi.json",{cache:"no-store"});if(r.ok)SON.menus.rasoi=await r.json()}catch(e){}
  SON.menus.ts=Date.now()};
SON.menuSheet=async function(){const t=SON._mt||"mh",cfg=SON.cfg(),T=[["mh","🛒 177 कैंटीन"],["sabji","🥬 सब्ज़ी"],["rasoi","🍛 रसोई"],["rev","⭐ राय"]],HID=new Set((cfg.hide||{}).i||[]),RP=cfg.rp||{},RX=cfg.rx||[];
  if(!SON.menus.ts||Date.now()-SON.menus.ts>120000){$("#sheet").innerHTML=`<div class="scrim" data-close><div class="sheet px"><div class="empty">⏳ मेन्यू ला रहे हैं…</div></div></div>`;await SON.loadMenus()}
  let L=[],head="",cats=[];
  if(t==="rev"){let RV=[];try{if(S.db&&!S.demo){const q=await S.db.collection("reviews").orderBy("ts","desc").limit(60).get();RV=q.docs.map(d=>d.data())}}catch(e){RV=null}
    /* ⭐ दुकान-वार औसत + 🔥 सबसे ज़्यादा मँगाई चीज़ें → ग्राहक-पेज (cfg.rat, cfg.top) */
    try{if(RV&&S.isOwner){const rat={};RV.forEach(r=>{const k=r.store||"mh",a=rat[k]||(rat[k]=[0,0]);a[0]+=+r.stars||0;a[1]++});Object.keys(rat).forEach(k=>rat[k]=[Math.round(rat[k][0]/rat[k][1]*10)/10,rat[k][1]]);
      const cnt={};((window.SX&&SX.orders)||[]).forEach(o=>(o.items||[]).forEach(x=>{if(/^(rs|sx)-/.test(x.id))cnt[x.id]=(cnt[x.id]||0)+1}));const top=Object.entries(cnt).filter(e=>e[1]>=2).sort((a,b)=>b[1]-a[1]).slice(0,12).map(e=>e[0]);
      const c0=SON.cfg();if(JSON.stringify([c0.rat||{},c0.top||[]])!==JSON.stringify([rat,top]))await SON.save({rat,top})}}catch(e){}
    const avg=RV&&RV.length?(RV.reduce((a,r)=>a+(+r.stars||0),0)/RV.length).toFixed(1):"";
    $("#sheet").innerHTML=`<div class="scrim" data-close><div class="sheet px som" role="dialog" aria-label="ग्राहकों की राय"><div class="grab"></div><div class="sh-head"><div><h3>⭐ ग्राहकों की राय</h3><span class="note">${RV===null?"⚠ राय पढ़ने की इजाज़त नहीं — Firebase में नए नियम डालें (firestore.rules)":RV.length?`औसत ${avg} ⭐ · ${RV.length} राय`:"अभी कोई राय नहीं — ऑर्डर पहुँचने के बाद ग्राहक ⭐ देता है"}</span></div><button class="x" data-close aria-label="बंद करें">✕</button></div>
    <div class="seg" style="margin:0 0 8px">${T.map(([k,n])=>`<button type="button" class="chip" data-somt="${k}" aria-pressed="${t===k}">${n}</button>`).join("")}</div>
    <div class="som-l">${(RV||[]).map(r=>`<div class="som-r" style="grid-template-columns:1fr auto"><span class="som-n"><b>${"⭐".repeat(Math.max(1,Math.min(5,+r.stars||0)))} ${esc(r.name||"")}</b><small>${esc(r.text||"")}${r.text?" · ":""}${esc(r.phone||"")} · ${new Date(+r.ts||0).toLocaleDateString("hi-IN")}</small></span>${r.phone?`<a class="chip" href="https://wa.me/91${esc(String(r.phone).slice(-10))}" target="_blank" rel="noopener">💬</a>`:""}</div>`).join("")}</div></div></div>`;return}
  if(t==="mh"){L=SON.list().map(i=>({id:i.id,n:i.n,hi:i.hi,s:i.s,m:i.m,u:i.u,c:i.c,p:i.p,out:i.k===0,r:i.r||0,pn:i.pn||0})).sort((a,b)=>(b.pn-a.pn)||((a.r||1e6)-(b.r||1e6)));head=`${L.length} सामान · ${L.filter(x=>x.out).length} स्टॉक ख़त्म (${cfg.stockOnly?"ग्राहक को छिपे":"धूसर दिखते"}) · 🔒 तम्बाकू कभी नहीं · 🔥 क्रम रोज़ की बिक्री से (${cfg.rk&&cfg.rk.d?"आज का बना "+esc(cfg.rk.d):"अभी 15 दिन वाला"}) · ↕ दबाएँ: 📌 सबसे ऊपर → ⬇ नीचे → अपने-आप`}
  else if(t==="sabji"){L=SON.menus.sabji||[];head=SON.menus.sabjiErr?"⚠ सब्ज़ी एक्सप्रेस के भाव नहीं आए (इंटरनेट/उसका ऐप)":`${L.length} सब्ज़ी-फल · भाव सब्ज़ी एक्सप्रेस ऐप से अपने-आप (वहाँ भाव बदलें)`}
  else{const R=SON.menus.rasoi||{items:[],cats:[]};cats=R.cats||[];const v=SON._mv||"all";L=[...(R.items||[]),...RX.map(x=>({...x,rx:1,c:x.c||(x.veg?"veg":"nonveg")}))].filter(i=>v==="all"||(v==="veg"?i.veg:!i.veg)).map(i=>({...i,s0:i.s,s:+RP[i.id]>0?+RP[i.id]:i.s,vg:i.veg?"v":"nv"}));
    head=`${(R.items||[]).length} आइटम · 🟩 ${(R.items||[]).filter(i=>i.veg).length} वेज · 🟥 ${(R.items||[]).filter(i=>!i.veg).length} नॉन-वेज · समय ${((R.shop||{}).hours||[]).map(h=>h[0]+"–"+h[1]).join(", ")} · भाव के खाने में नया भाव लिखें — तुरंत ग्राहक-पेज पर`}
  const on=k=>k==="mh"?cfg.on!==false:((cfg.stores||{})[k]||{}).on!==false;
  const eye=x=>x.id?`<button type="button" class="chip som-eye" data-somhide="${esc(x.id)}" aria-pressed="${!HID.has(x.id)}" aria-label="ग्राहक को दिखाएँ/छिपाएँ">${HID.has(x.id)?"🚫":"👁"}</button>`:"";
  const PIN=cfg.pin||{},RKr=(cfg.rk&&cfg.rk.r)||{},pinB=x=>t==="mh"&&S.isOwner&&x.id?`<button type="button" class="chip som-eye" data-sompin="${esc(x.id)}" aria-pressed="${!!PIN[x.id]}" aria-label="ग्राहक-पेज पर ऊपर / नीचे रखें">${+PIN[x.id]>0?"📌":+PIN[x.id]<0?"⬇":"↕"}</button>`:"";
  const row=x=>`<div class="som-r som4${x.out||HID.has(x.id)?" out":""}"><span class="som-p" style="${x.p?`background-image:url('${esc(/^(https?:|data:)/.test(x.p)?x.p:x.p)}')`:""}">${x.p?"":(x.em||"🛍️")}</span><span class="som-n">${x.vg?`<i class="som-vd ${x.vg}"></i>`:""}<b>${esc(x.n)}</b>${x.hi?`<small>${esc(x.hi)}</small>`:""}</span><span class="som-s">${t==="rasoi"?`<input class="inp som-pi" inputmode="numeric" data-somrp="${esc(x.id)}" data-s0="${x.rx?0:x.s0}" value="${x.s}" aria-label="भाव">${x.rx?`<button type="button" class="chip" data-somdel="${esc(x.id)}" aria-label="हटाएँ">✕</button>`:""}`:`₹${x.s}${x.m>x.s?`<s>₹${x.m}</s>`:""}<small>/${esc(x.u||"")}</small>`}</span>${pinB(x)}${eye(x)}</div>`;
  const body=t==="rasoi"&&cats.length?cats.map(c=>{const G=L.filter(i=>i.c===c.k);return G.length?`<h4 class="som-h">${c.em} ${esc(c.n)} <small>${G.length}</small></h4>${G.map(row).join("")}`:""}).join(""):L.map(row).join("");
  $("#sheet").innerHTML=`<div class="scrim" data-close><div class="sheet px som" role="dialog" aria-label="ऑनलाइन मेन्यू"><div class="grab"></div>
  <div class="sh-head"><div><h3>🌐 ऑनलाइन मेन्यू</h3><span class="note">ग्राहक को ${esc(SON.link())} पर यही दिखता है</span></div><button class="x" data-close aria-label="बंद करें">✕</button></div>
  <div class="seg" style="margin:0 0 8px">${T.map(([k,n])=>`<button type="button" class="chip" data-somt="${k}" aria-pressed="${t===k}">${n}${on(k)?"":" ⛔"}</button>`).join("")}</div>
  ${!on(t)?`<div class="son-a" style="color:var(--chili);font-weight:800">⛔ यह दुकान अभी ग्राहकों को नहीं दिख रही — ⚙️ ऑनलाइन दुकान में ✅ करें</div>`:""}
  ${t==="rasoi"?`<div class="seg" style="margin:0 0 6px">${[["all","सब"],["veg","🟩 वेज"],["nv","🟥 नॉन-वेज"]].map(([k,n])=>`<button type="button" class="chip" data-somveg="${k}" aria-pressed="${(SON._mv||"all")===k}">${n}</button>`).join("")}</div>`:""}
  ${t==="rasoi"?`<div class="som-add"><input class="inp" id="somN" maxlength="40" placeholder="नई डिश का नाम (English)"><input class="inp" id="somS" inputmode="numeric" placeholder="₹"><select class="inp" id="somV"><option value="1">🟩 वेज</option><option value="0">🟥 नॉन-वेज</option></select><button type="button" class="big" data-somadd>➕ जोड़ें</button></div>`:""}
  <p class="note" style="margin:0 0 6px">${head} · 👁 दबाकर कोई भी चीज़ ग्राहक से छिपाएँ</p><div class="som-l">${body||'<div class="empty">कुछ नहीं</div>'}</div></div></div>`};

/* ================= ⚙️ 🛵 ऑनलाइन दुकान ================= */
SON.settingsHTML=function(){if(!S.isOwner&&!S.demo)return "";const c=SON.cfg(),L=SON.list(),out=L.filter(i=>i.k===0).length,tob=S.items.filter(i=>i.active!==false&&typeof isTob==="function"&&isTob(i)).length;
  const sw=(k,t)=>`<button type="button" class="chip" data-sonon="${k}" aria-pressed="${!!c[k]}">${c[k]?"✅":"⬜"} ${t}</button>`;
  return `<div class="card2 son-set" id="sonSet"><h3>🛵 ऑनलाइन दुकान (घर बैठे ऑर्डर)</h3>
  <div class="son-k"><div><span>ग्राहक को दिख रहे</span><b>${c.stockOnly?L.length-out:L.length}</b></div><div><span>स्टॉक ख़त्म</span><b>${out}</b></div><div><span>🔒 तम्बाकू (कभी नहीं)</span><b>${tob}</b></div></div>
  ${(()=>{const R=S.items.filter(i=>i.active!==false&&typeof tobRisk==="function"&&tobRisk(i));return R.length?`<div class="son-a son-tobw" style="color:var(--chili);font-weight:800">⚠ नाम तम्बाकू जैसा पर निशान नहीं — ग्राहक से रोके: ${R.map(i=>esc(i.name||i.id)).join(", ")} · सामान खोलकर "तम्बाकू" निशान लगाएँ</div>`:""})()}
  <div class="seg son-sw">${sw("on","ऑनलाइन ऑर्डर चालू")}${sw("stockOnly","सिर्फ़ स्टॉक वाले सामान दिखाएँ")}${sw("del","🛵 घर पहुँचाना")}${sw("pick","🏪 दुकान से लेना")}</div>
  <div class="son-f">${[["eta","पहुँचने का समय (मि)"]].map(([k,t])=>`<label class="fld">${t}<input class="inp" inputmode="numeric" data-sonf="${k}" value="${num(c[k])||""}" placeholder="0"></label>`).join("")}
    <label class="fld">दुकान खुलती<input class="inp" type="time" data-sonf="open" value="${esc(c.open)}"></label><label class="fld">बंद होती<input class="inp" type="time" data-sonf="close" value="${esc(c.close)}"></label></div>
  <p class="note" style="margin:0 0 8px">🛵 ग्राहक-पेज पर हमेशा <b>फ़्री डिलीवरी</b>, <b>कोई न्यूनतम ऑर्डर नहीं</b>, और "खाकर भुगतान" का विकल्प (विक्रम जी 12-12) · प्रचार-पट्टी नहीं दिखती</p>
  <div class="son-f">${(k=>[["code","🎟️ कूपन कोड (खाली = बंद)","text"],["pct","छूट %","numeric"],["flat","या सीधी छूट ₹","numeric"],["min","कम से कम ऑर्डर ₹","numeric"]].map(([f,t,m])=>`<label class="fld">${t}<input class="inp" inputmode="${m}" data-soncp="${f}" maxlength="12" value="${esc(String((c.cpn||{})[f]||""))}" placeholder="${f==="code"?"जैसे WELCOME10":"0"}"></label>`).join(""))()}
    <button type="button" class="chip" data-soncpf aria-pressed="${!!(c.cpn||{}).first}">${(c.cpn||{}).first?"✅":"⬜"} सिर्फ़ पहले ऑर्डर पर</button></div>
  <div class="son-ln"><code>${esc(SON.link())}</code></div>
  <div class="row2" style="margin:0"><a class="big ghost" href="${esc(SON.link())}" target="_blank" rel="noopener">👀 ग्राहक-पेज देखें</a><button class="big ghost" data-sxolink>💬 WhatsApp पर भेजें</button></div>
  <div class="son-shops"><b>🛍️ एक पेज पर तीन दुकानें</b>${["sabji","rasoi"].map(k=>{const v=(c.stores||{})[k]||{},m=SON.STORES[k];return `<div class="son-shop"><button type="button" class="chip" data-sonstore="${k}" aria-pressed="${v.on!==false}">${v.on!==false?"✅":"⬜"} ${m.i} ${m.n}</button><input class="inp" inputmode="tel" maxlength="10" placeholder="ऑर्डर भेजने का WhatsApp नंबर" data-sonsph="${k}" value="${esc(String(v.ph||m.ph||""))}"></div>`}).join("")}
    <button class="big ghost" data-sonmenu style="width:100%;margin:6px 0 0">🌐 ऑनलाइन मेन्यू देखें (तीनों दुकानें)</button></div>
  <button class="big ghost" data-srgopen style="width:100%;margin:0 0 6px">🔔 ऑर्डर की घंटी — ऐप बंद हो तब भी अलार्म</button><button class="big ghost" data-sonrep="1" style="width:100%;margin:0 0 6px">📒 ऑनलाइन ऑर्डर का पूरा हिसाब — किसने कब उठाया</button>
  <div class="row2" style="margin:0"><button class="big" data-sonqr>📲 घर-घर का QR कार्ड</button><button class="big ghost" data-sxposter>🖼️ भाव-पोस्टर</button></div><div class="row2" style="margin:0"><button class="big ghost" data-sonpub>🔄 भाव/स्टॉक अभी भेजें</button></div>
  <details class="son-acc"><summary><b>👤 ऑनलाइन खाते (${(SON.accts||[]).length})</b> <span class="note">— किसने खाता बनाया / नंबर बदला</span></summary>${SON.acctHTML(50)}</details>
  <p class="note" style="margin:0">हर सामान को ऑनलाइन से छिपाने के लिए नीचे सामान की पंक्ति में 🌐 दबाएँ। सिगरेट-तम्बाकू अपने-आप कभी नहीं दिखते।</p></div>`};
document.addEventListener("change",e=>{const t=e.target;
  if(t.dataset&&t.dataset.somrp){const id=t.dataset.somrp,v=num(t.value),s0=num(t.dataset.s0);if(!(v>0)){t.value=s0||"";return}
    if(!s0){SON.save({rx:(SON.cfg().rx||[]).map(x=>x.id===id?{...x,s:v}:x)})}else{const rp={...(SON.cfg().rp||{})};if(v===s0)delete rp[id];else rp[id]=v;SON.save({rp})}toast("✓ भाव ₹"+v+" — ग्राहक-पेज पर तुरंत");return}
  if(t.dataset&&t.dataset.soncp){const f=t.dataset.soncp,cp={...(SON.cfg().cpn||{})};cp[f]=f==="code"?String(t.value||"").toUpperCase().replace(/[^A-Z0-9]/g,"").slice(0,12):num(t.value);SON.save({cpn:cp});toast(cp.code?"🎟️ कूपन "+cp.code+" चालू":"कूपन बंद");return}
  if(t.dataset&&t.dataset.sonoffer!=null){SON.save({offer:String(t.value||"").trim().slice(0,120)});toast(t.value.trim()?"🎉 ऑफ़र की पट्टी चालू":"ऑफ़र की पट्टी हटाई");return}if(t.dataset&&t.dataset.sonsph){const k=t.dataset.sonsph,st={...(SON.cfg().stores||{})};st[k]={...(st[k]||{}),ph:String(t.value).replace(/\D/g,"").slice(-10)};SON.save({stores:st});toast("✓ नंबर याद");return}
  if(!t.dataset||!t.dataset.sonf)return;const k=t.dataset.sonf;SON.save({[k]:k==="open"||k==="close"?t.value:num(t.value)})});

const css=document.createElement("style");css.textContent=`
.son-o{display:grid;gap:5px;border-left:4px solid var(--line)}.son-o.new{border-left-color:var(--chili);animation:sonp 1.6s infinite}.son-o.acc,.son-o.billing{border-left-color:var(--haldi)}.son-o.pack{border-left-color:#3b82f6}.son-o.out{border-left-color:var(--leaf)}
@keyframes sonp{50%{box-shadow:0 0 0 3px rgba(239,68,68,.25)}}.son-o.late .son-h small{color:var(--chili);font-weight:800}
.son-h{display:flex;align-items:baseline;gap:8px}.son-h b{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:16px}.son-h small{font-size:12px;color:var(--muted)}
.son-st{font-size:12px;font-weight:900;padding:2px 8px;border-radius:99px;background:var(--bg)}.son-o.new .son-st{background:var(--chili);color:#fff}
.son-m,.son-a{font-size:13px;color:var(--muted)}.son-a a{color:var(--leaf);font-weight:800}.son-i{font-size:14px;line-height:1.5}.son-rk{font-style:normal;font:700 11px monospace;background:#0f766e1a;color:#0f766e;border-radius:6px;padding:0 4px}
.son-b{display:flex;gap:6px;flex-wrap:wrap;align-items:center}.son-l{font-size:12px;font-weight:800;color:var(--muted)}
.son-b button,.son-b a{border:0;border-radius:10px;padding:8px 11px;font-weight:900;font-size:14px;background:var(--leaf);color:#fff;text-decoration:none}
.son-b .g{background:var(--bg);color:var(--ink);border:1.5px solid var(--line);padding:7px 10px}.son-b .r{color:var(--chili)}.son-b button:disabled{opacity:.5}
.son-acc summary{cursor:pointer;list-style:none;padding:4px 0}.son-acc summary::-webkit-details-marker{display:none}.son-acl{display:grid;gap:4px;max-height:320px;overflow:auto}
.son-ac{display:flex;align-items:center;gap:8px;border-bottom:1px solid var(--line);padding:5px 0}.son-ac div{flex:1;min-width:0;display:grid}.son-ac b{font-size:14px}.son-ac span{font-size:12px;color:var(--muted)}.son-ac a{text-decoration:none;font-size:18px}
.son-sb{display:flex;justify-content:space-between;gap:6px;align-items:center;font-size:12.5px;font-weight:900;margin:-2px 0 4px}.son-sb span{padding:2px 9px;border-radius:99px;background:#f59e0b22;color:#92400e}.son-s-sabji .son-sb span{background:#16a34a22;color:#166534}.son-s-rasoi .son-sb span{background:#dc262622;color:#991b1b}.son-sb i{font-style:normal;color:var(--muted)}
.son-shops{display:grid;gap:6px;background:var(--bg);border-radius:12px;padding:10px}.son-shop{display:grid;grid-template-columns:auto 1fr;gap:6px;align-items:center}.son-shop .inp{min-width:0}
.som-l{display:grid}.som-r.som4{grid-template-columns:48px 1fr auto auto}.som-eye{min-width:40px;padding:6px 8px}.som-pi{width:70px;text-align:right;padding:6px 8px}.som-add{display:grid;grid-template-columns:1fr 64px 104px auto;gap:6px;margin:0 0 8px}.som-add .big{margin:0;padding:8px 10px}.som-r{display:grid;grid-template-columns:48px 1fr auto;gap:10px;align-items:center;padding:6px 0;border-bottom:1px solid var(--line)}.som-r.out{opacity:.45}
.som-p{width:48px;height:48px;border-radius:10px;background:var(--bg) center/cover;display:flex;align-items:center;justify-content:center;font-size:24px}.som-n{display:grid;min-width:0}.som-n b{font-size:14px}.som-n small{font-size:12px;color:var(--muted)}
.som-s{text-align:right;font-weight:900}.som-s s{display:block;font-weight:500;font-size:11px;color:var(--muted)}.som-s small{font-weight:500;font-size:11px;color:var(--muted)}.som-h{margin:10px 0 2px;font-size:15px}.som-h small{color:var(--muted)}
.som-vd{display:inline-block;width:11px;height:11px;border:1.5px solid #15803d;border-radius:2px;margin-right:4px;position:relative;vertical-align:-1px}.som-vd::after{content:"";position:absolute;inset:2px;border-radius:50%;background:#15803d}.som-vd.nv{border-color:#92400e}.som-vd.nv::after{background:#92400e}
.son-ft{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:8px}
.son-set{display:grid;gap:10px}.son-rb{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}.son-rb span{background:var(--bg);border-radius:999px;padding:4px 10px;font-size:12px}.son-rr{margin:0 0 8px;padding:10px;display:grid;gap:4px}.son-rr.bad{border-left:4px solid var(--chili)}.son-rr .son-h{display:flex;flex-wrap:wrap;gap:6px;align-items:baseline}.son-rr .son-h small{color:var(--muted);flex-basis:100%}.son-rr .son-a{font-size:13px;line-height:1.4}.son-k{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.son-k div{background:var(--bg);border-radius:10px;padding:6px;display:grid}.son-k span{font-size:11px;color:var(--muted)}.son-k b{font-size:18px}
.son-sw{display:flex;flex-wrap:wrap;gap:6px;margin:0}.son-f{display:grid;grid-template-columns:1fr 1fr;gap:6px}.son-ln code{display:block;font-size:12px;word-break:break-all;background:var(--bg);padding:8px;border-radius:8px}`;document.head.appendChild(css);

/* बदलाव पर अपने-आप दोबारा भेजो (हर 2 मिनट जाँच — सिर्फ़ बदला हो तब) */
setInterval(()=>{try{if(typeof S!=="undefined"&&S.db&&!S.demo&&S.items&&S.items.length){SON.publish(false);SON.publishPhotos(false);SON.publishPehchan(false);SON.rankDaily(false)}}catch(e){}},120000);
})();
