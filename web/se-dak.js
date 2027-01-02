/* 🧾 बिल-डाक (24-12-2026, विक्रम जी: "जो पर डे की रिपोर्ट आ रही है वो सही है या नहीं … कहाँ-कहाँ लूप-होल है") — window.SDAK
   जड़: रोज़ का हिसाब सिर्फ़ मालिक के फ़ोन से जाता था और तभी जब उनका ऐप सामने खुला हो — शाम को न खोला तो शाम की सारी बिक्री रिपोर्ट से ग़ायब।
   अब जिस फ़ोन पर बिल बनते हैं वही फ़ोन दिन के सारे बिल ताले में भेजता है:
     आज     → हर 12 मिनट (रात 8 के बाद 5), सिर्फ़ जब कुछ बदला हो; ऐप पीछे जाते ही भी
     बीते दिन → अगली बार ऐप खुलते ही पिछले 14 दिन में जो "पक्का" नहीं, उसके सारे बिल एक बार (fin) — फिर वह दिन पूरा
   रास्ता: pub/cs_<दिन>_<फ़ोन> + pub/cs_idx (सिर्फ़ समय, कोई गिनती/₹ खुले में नहीं) → claude-in → claude-data/claude/in/b_<दिन>_<फ़ोन>.json
           → निजी हिसाब-रिपो scripts/bill_dak.py बिल-नंबर से जोड़ता है (दोहराव कभी नहीं)।
   ताला वही जो मालिक के पैक का (SCL: AES-GCM, चाबी हिसाब-रिपो की RSA से बंद)। ग्राहक का मोबाइल नंबर इसमें नहीं जाता।
   ⛔ बिलिंग इससे कभी नहीं रुकती: सब पीछे, हर गलती चुप (SDAK.st में)। जाँच tests/dak.py */
(function(){
"use strict";
if(window.SDAK)return;
const SDAK=window.SDAK={GAP:12*60e3,NIGHT:5*60e3,HIDE:90e3,BACK:14,st:{sent:0,fin:0,err:""},_sig:"",_busy:0,_redo:new Set()};
const LS=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}};
const N=v=>{const x=+v;return isFinite(x)?Math.round(x*1000)/1000:0};
const T=()=>typeof today==="function"?today():new Date().toISOString().slice(0,10);
const back=(d,k)=>{const x=new Date(d+"T12:00:00Z");x.setUTCDate(x.getUTCDate()-k);return x.toISOString().slice(0,10)};
SDAK.sid=()=>{let s=LS("mh_sid");if(!/^[a-z0-9]{4}$/.test(s||"")){s=(Math.random().toString(36)+"0000").slice(2,6);LS("mh_sid",s)}return s};
SDAK.ok=()=>{try{return typeof S!=="undefined"&&!S.demo&&!!S.db&&!!S.uid&&!!(window.SCL&&SCL.key&&SCL.getPub)&&!!(window.crypto&&crypto.subtle)&&navigator.onLine!==false}catch(e){return false}};
/* एक बिल की कसी पंक्ति — क्रम हिसाब-रिपो के bill_dak.py (COL) जैसा ही; बदलो तो दोनों में */
SDAK.row=function(b){const p=b.pay||{};return [String(b.no||""),+b.ts||0,b.byName||"",b.mode==="inst"?"i":b.mode==="udhar"?"u":"w",N(b.total),N(p.cash),N(p.upi),N(p.udhar),N(b.disc),
  b.settled===false?0:1,+b.settleTs||0,b.cancelled?1:0,+b.tok||0,+b.saveMs||0,b.mode==="walk"||!b.mode?"":String(b.partyName||"").slice(0,40),(b.edits||[]).length,
  (b.lines||[]).map(l=>[l.id||"",String(l.id==="xyz"?(l.note||l.name||""):l.name||"").slice(0,60),l.unit||"",N(l.qty),N(l.rate),N(l.board),N(l.cost),N(l.amt),N(l.mrp),(l.changed?1:0)|(l.free?2:0)|(l.ns!=null?4:0)])]};
/* फ़ोन का हाल — कौन-सा फ़ोन पुराना APK, फोटो कितनी, प्रिंटर कैसा, घंटी चालू या नहीं (हिसाब-रिपो में "📱 फ़ोनों का हाल") */
SDAK.phone=function(){const o={sid:SDAK.sid()};const t=(k,f)=>{try{const v=f();if(v!==undefined&&v!==null&&v!=="")o[k]=v}catch(e){}};
  t("n",()=>typeof biller==="function"?biller():"");t("own",()=>S.isOwner?1:0);t("ver",()=>(window.SE&&SE.version)||"");t("nat",()=>window.SE&&SE.isNative?1:0);
  t("apk",()=>window.SAK&&SAK.myCode?SAK.myCode():0);t("new",()=>window.SAK&&SAK.rel&&SAK.rel.code||0);t("dev",()=>window.SSW&&SSW.dev?SSW.dev():"");
  t("mem",()=>+navigator.deviceMemory||0);t("cpu",()=>+navigator.hardwareConcurrency||0);t("net",()=>(navigator.connection||{}).effectiveType||"");
  t("ph",()=>{const s=window.SPV&&SPV.stat?SPV.stat():null;return s?[s.have,s.want]:null});t("phm",()=>{const L=window.SPV&&SPV.missIds?SPV.missIds(12):[];return L.length?L:null});t("out",()=>typeof outbox==="function"?outbox().length:0);
  t("heal",()=>{const L=JSON.parse(LS("se_heal")||"[]");return L.length?L.slice(-4):null});t("prn",()=>JSON.parse(LS("se_prnLast")||"null"));t("perr",()=>JSON.parse(LS("se_prnErr")||"null"));t("pq",()=>window.SPQ&&SPQ.list?SPQ.list().length:0);
  t("ring",()=>{const r=window.SRG&&SRG.st;return r?{on:r.on&&!SRG.off()?1:0,run:r.running?1:0,turn:SRG.turn(),gap:SRG.gaps(r).map(g=>g[0])}:null});
  t("lite",()=>document.documentElement.classList.contains("se-lite")?1:0);return o};
/* 💵 गल्ले की एंट्री भी (इस फ़ोन की अपनी — खोला/गिना/दिया/बंद), ताकि हिसाब-रिपो "गल्ले में होना चाहिए" सही समय से जोड़े */
SDAK.gl=L=>(L||[]).filter(g=>g&&!g.void&&g.ts).map(g=>[g.kind||"",N(g.total),g.byName||"",String(g.to||g.person||"").slice(0,40),+g.ts]);
SDAK.build=function(d,bills,fin,gl){const it={};bills.forEach(b=>(b.lines||[]).forEach(l=>{if(!l.id||it[l.id]||l.id==="xyz")return;let x=null;try{x=typeof item==="function"?item(l.id):null}catch(e){}
    let c="";try{c=x?(typeof mcat==="function"?mcat(x):x.cat)||"":""}catch(e){}it[l.id]=[(x&&x.name)||l.name||"",(x&&x.unit)||l.unit||"",c]}));
  return {v:1,org:(window.SE_CONFIG&&SE_CONFIG.org)||"",d,ts:Date.now(),ver:(window.SE&&SE.version)||"",fin:fin?1:0,bills:bills.map(SDAK.row),it,gl:SDAK.gl(gl),ph:SDAK.phone()}};
/* ताला: gzip → AES-GCM (फ़ोन की चाबी) → चाबी हिसाब-रिपो की RSA से बंद */
const b64=u=>{let s="";const a=new Uint8Array(u);for(let i=0;i<a.length;i+=8192)s+=String.fromCharCode.apply(null,a.subarray(i,i+8192));return btoa(s)};
const unb=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
SDAK.gz=async function(t){const raw=new TextEncoder().encode(t);try{if(typeof CompressionStream==="undefined")return {b:raw,z:0};
    return {b:new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream("gzip"))).arrayBuffer()),z:1}}catch(e){return {b:raw,z:0}}};
SDAK.seal=async function(o){const P=await SCL.getPub(),K=await SCL.key(),iv=crypto.getRandomValues(new Uint8Array(12)),g=await SDAK.gz(JSON.stringify(o));
  const ct=await crypto.subtle.encrypt({name:"AES-GCM",iv},K.k,g.b),pk=await crypto.subtle.importKey("spki",unb(P.pub),{name:"RSA-OAEP",hash:"SHA-256"},false,["encrypt"]);
  return {v:1,kid:P.kid,wk:b64(await crypto.subtle.encrypt({name:"RSA-OAEP"},pk,K.raw)),iv:b64(iv),ct:b64(ct),z:g.z}};
SDAK.put=async function(d,bills,fin,gl){const x=await SDAK.seal(SDAK.build(d,bills,fin,gl)),ts=Date.now(),k=d+"_"+SDAK.sid();x.ts=ts;x.d=d;
  await S.db.doc("pub/cs_"+k).set(x);await S.db.doc("pub/cs_idx").set({d:{[k]:ts},...(fin?{fin:{[d]:ts}}:{}),ts},{merge:true});return ts};
/* आज के बिल बदले? (नया बिल, सेटल, रद्द, बदलाव — किसी भी फ़ोन से) */
SDAK.sig=function(L){let a=0,m=0,c=0,s=0,e=0;L.forEach(b=>{a+=+b.total||0;m=Math.max(m,+b.ts||0,+b.settleTs||0);if(b.cancelled)c++;if(b.settled===false)s++;e+=(b.edits||[]).length});return [T(),L.length,Math.round(a*100),m,c,s,e,(S.galla||[]).length].join("|")};
/* सिर्फ़ वही फ़ोन भेजे जिसने आज बिल बनाया (या मालिक) — हर फ़ोन नहीं */
SDAK.mine=L=>!!S.isOwner||L.some(b=>b.by===S.uid);
SDAK.today=()=>{try{return S.billsDate===T()&&Array.isArray(S.dayBills)?S.dayBills:null}catch(e){return null}};
SDAK.tick=async function(now){if(SDAK._busy||!SDAK.ok())return false;const L=SDAK.today();if(!L||!L.length||!SDAK.mine(L))return false;
  if(!now&&(S.saving||document.querySelector(".scrim")))return false;/* बिल बन रहा/शीट खुली — अगले मिनट */
  const g=SDAK.sig(L);if(g===(SDAK._sig||LS("mh_daksig")||""))return false;
  const h=new Date().getHours(),gap=now?SDAK.HIDE:(h>=20||h<6)?SDAK.NIGHT:SDAK.GAP;if(Date.now()-SDAK.st.sent<gap)return false;
  SDAK._busy=1;try{SDAK.st.sent=await SDAK.put(T(),L,false,S.galla);SDAK._sig=g;LS("mh_daksig",g);SDAK.st.err="";return true}
  catch(e){SDAK.st.err=String(e&&(e.code||e.message)||e).slice(0,80);SDAK.st.sent=Date.now()-gap+3*60e3;return false}finally{SDAK._busy=0}};
/* 📌 बीते दिन पक्के: जो पहला फ़ोन खुले वही भेजे (हर दिन से पहले सूची दोबारा देखो — दो फ़ोन दोहरी पढ़ाई न करें) */
SDAK.idx=async function(){const g=await S.db.doc("pub/cs_idx").get();return (g&&g.exists?g.data():null)||{}};
SDAK.fin=async function(d){const q=await S.db.collection("days/"+d+"/bills").get(),L=q.docs.map(x=>x.data()).filter(b=>b&&b.no);
  let G=[];if(L.length)try{const c=S.db.collection("days/"+d+"/galla"),g=await(S.isOwner?c:c.where("by","==",S.uid)).get();G=g.docs.map(x=>x.data())}catch(e){}
  if(L.length)await SDAK.put(d,L,true,G);else await S.db.doc("pub/cs_idx").set({fin:{[d]:Date.now()}},{merge:true});SDAK.st.fin=Date.now();return L.length};
SDAK.back=async function(){if(SDAK._bk||!SDAK.ok())return 0;const t=T();if(LS("mh_dakfin")===t)return 0;SDAK._bk=1;let n=0;
  try{let I=await SDAK.idx();SDAK.st.idx=I;for(let k=1;k<=SDAK.BACK;k++){const d=back(t,k);if((I.fin||{})[d])continue;if(n){await new Promise(r=>setTimeout(r,SDAK.WAIT||4000));I=await SDAK.idx();if((I.fin||{})[d])continue}
      if(!SDAK.ok())return n;await SDAK.fin(d);n++}
    LS("mh_dakfin",t)}catch(e){SDAK.st.err=String(e&&(e.code||e.message)||e).slice(0,80)}finally{SDAK._bk=0}return n};
/* बीते दिन का बिल बाद में बदला/चढ़ा (outbox, सेटल, रद्द) → वह दिन फिर पक्का */
SDAK.redo=function(d){if(!d||d>=T()||d<back(T(),40))return;SDAK._redo.add(d);clearTimeout(SDAK._rt);SDAK._rt=setTimeout(async()=>{const L=[...SDAK._redo];SDAK._redo.clear();for(const x of L){try{if(SDAK.ok())await SDAK.fin(x);else SDAK._redo.add(x)}catch(e){SDAK._redo.add(x)}}},SDAK.RW||120e3)};
(function(){try{const B=window.SBD;if(B&&typeof B.mark==="function"&&!B.mark._dak){const o=B.mark;B.mark=function(d){try{SDAK.redo(d)}catch(e){}return o.apply(this,arguments)};B.mark._dak=1}}catch(e){}})();
/* मालिक के "🧑‍💼 Claude का ऑडिट" कार्ड में एक लाइन: आज कहाँ तक, कौन-से दिन पक्के */
SDAK.line=function(){const I=SDAK.st.idx||{},t=T(),D=I.d||{},f=I.fin||{};const ts=Math.max(0,...Object.keys(D).filter(k=>k.startsWith(t)).map(k=>+D[k]||0),SDAK.st.sent&&LS("mh_daksig")?+SDAK.st.sent:0);
  let n=0;for(let k=1;k<=SDAK.BACK;k++)if(f[back(t,k)])n++;const tm=x=>new Date(x).toLocaleTimeString("hi-IN",{hour:"2-digit",minute:"2-digit"});
  return `<p class="note" style="margin:6px 0 0">🧾 बिल-डाक: आज <b>${ts?tm(ts)+" तक":"अभी नहीं"}</b> · पिछले ${SDAK.BACK} दिन में <b>${n}</b> पक्के${n>=SDAK.BACK?" ✅":""}</p>`};
SDAK.peek=async function(){if(!S.isOwner||!SDAK.ok()||Date.now()-(SDAK._pk||0)<5*60e3)return;SDAK._pk=Date.now();try{SDAK.st.idx=await SDAK.idx();if(S.tab==="day"&&typeof renderDay==="function"&&!document.querySelector(".scrim"))renderDay()}catch(e){}};
(function(){const C=window.SCL;if(!C||!C.cardHTML||C.cardHTML._dak)return;const o=C.cardHTML;C.cardHTML=function(){const h=o.apply(this,arguments);if(!h)return h;setTimeout(SDAK.peek,400);return h.replace('<div class="row2" style="margin:8px 0 0"><button class="big" data-sclsend>',m=>SDAK.line()+m)};C.cardHTML._dak=1})();
SDAK.start=function(){if(SDAK._on)return;SDAK._on=1;SDAK._sig=LS("mh_daksig")||"";
  setInterval(()=>{SDAK.tick()},60e3);setTimeout(()=>{SDAK.tick()},45e3);
  setTimeout(()=>{SDAK.back()},60e3+Math.random()*60e3);setInterval(()=>{SDAK.back()},3*36e5);
  document.addEventListener("visibilitychange",()=>{if(document.hidden)SDAK.tick(true)});addEventListener("pagehide",()=>{SDAK.tick(true)})};
setTimeout(function w(){try{if(typeof S!=="undefined"&&S.db&&S.uid&&!S.demo)return SDAK.start()}catch(e){}setTimeout(w,5000)},5000);
})();
