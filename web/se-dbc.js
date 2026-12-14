/* 🗄️ पुराने दिनों के बिल फ़ोन की याद में (window.SBD) — 14-12-2026, विक्रम जी: "177 की Reads आज 54K … पूरे संग्रह पढ़ने की जगह
   फ़ोन की याद + सिर्फ़ बदला हुआ पढ़ो … लक्ष्य: हर ऐप 25K/दिन से कम"।
   असली कारण (☰ → 🔥, 13-12): 🧾 दिन के बिल 15,816 पढ़ाई — 💡 सलाह, 📦 इन्वेंट्री, 📋 सामान-पत्री, चार्ट, कंपनी-माँग हर बार
   पिछले 28 दिन के सारे बिल Firebase से दोबारा पढ़ते थे (ऐप खोलते ही याद खाली)।
   • `days/<बीता दिन>/bills` का पूरा `.get()` (कोई where नहीं) — पहली बार Firebase से, फिर फ़ोन की IndexedDB याद से (0 पढ़ाई)।
   • याद तभी जब दिन ख़त्म हुए 36 घंटे हो चुके (देर से चढ़े/अटके बिल पहले आ जाएँ); आज-कल के बिल हमेशा ताज़े।
   • किसी फ़ोन ने बीते दिन का बिल लिखा/बदला/रद्द किया (outbox से देर से चढ़ा बिल भी) → `days/_bc/meta/m` में उस दिन का
     निशान (सर्वर-समय) → बाकी फ़ोन की याद अपने-आप पुरानी मानी जाती है और वह दिन फिर एक बार पढ़ा जाता है। निशान 3 मिनट में एक बार पढ़ा जाता है।
   • सिर्फ़ पढ़ाई बचती है — बिल बनाना/सेव/छपाई कहीं नहीं रुकती (हर परत try में; गलती = पुराना रास्ता)। 120 दिन से पुरानी याद अपने-आप हटे।
   जाँच: tests/dbc.py */
(function(){
"use strict";
if(window.SBD)return;
const SBD=window.SBD={HOLD:36*36e5,SLACK:10*60e3,KEEP:120,hit:0,miss:0};
const RE=/^days\/(\d{4}-\d{2}-\d{2})\/bills$/,RW=/^days\/(\d{4}-\d{2}-\d{2})\/bills\/[^/]+$/;
/* भारत की तारीख */
/* सही घड़ी (फ़ोन की घड़ी आगे-पीछे हो तो भी — SDL.now सर्वर से मिली) */
const NOW=()=>{try{return window.SDL&&typeof SDL.now==="function"?SDL.now():Date.now()}catch(e){return Date.now()}};SBD.now=NOW;
SBD.today=function(now){return new Date((now||NOW())+5.5*36e5).toISOString().slice(0,10)};
SBD.eod=function(d){return new Date(d+"T00:00:00+05:30").getTime()+864e5};
/* याद की पंक्ति सही है? (शुद्ध — टेस्ट) */
SBD.valid=function(e,d,mk,now){if(!e||!+e.ts)return false;now=now||NOW();
  if(+e.ts<SBD.eod(d)+SBD.HOLD)return false;            /* दिन ख़त्म होने के 36 घंटे बाद ही */
  const m=+(mk&&mk[d])||0;if(m&&+e.ts<m+SBD.SLACK)return false;  /* बाद में कोई बिल बदला */
  return true};
SBD.cacheable=function(d,now){return !!d&&d<SBD.today(now)&&(now||NOW())>SBD.eod(d)+SBD.HOLD};
/* याद तभी जब सब बिल बनाने वाले फ़ोन नया ऐप चला रहे (पुराना ऐप बीते दिन का बिल बदले तो निशान नहीं लिखता) —
   सिर्फ़ मालिक का फ़ोन presence देख पाता है; पिछले 7 दिन में चला कोई फ़ोन dbc:1 के बिना हो तो याद नहीं */
SBD.ok=function(){try{if(typeof S==="undefined"||!S.isOwner)return false;const ps=S.presence;if(!Array.isArray(ps))return false;const old=NOW()-7*864e5;
    return !ps.some(p=>p&&!p.owner&&+p.ts>old&&!(+p.dbc>=1))}catch(e){return false}};
const org=()=>{try{return (window.SE_CONFIG&&SE_CONFIG.org)||""}catch(e){return ""}};
const uid=()=>{try{return (typeof S!=="undefined"&&S.uid)||(window.firebase&&firebase.auth&&firebase.auth().currentUser||{}).uid||""}catch(e){return ""}};
const key=d=>org()+"|"+uid()+"|"+d;
/* ---------- IndexedDB (न खुले तो सिर्फ़ याद में) ---------- */
let dbp=null;const MEM=new Map();
function idb(){if(dbp)return dbp;dbp=new Promise(res=>{try{if(!window.indexedDB)return res(null);const r=indexedDB.open("se_dbc",1);
    r.onupgradeneeded=()=>{try{r.result.createObjectStore("b")}catch(e){}};r.onsuccess=()=>res(r.result);r.onerror=()=>res(null);r.onblocked=()=>res(null)}catch(e){res(null)}});return dbp}
async function iget(k){if(MEM.has(k))return MEM.get(k);const db=await idb();if(!db)return null;
  return new Promise(res=>{try{const q=db.transaction("b","readonly").objectStore("b").get(k);q.onsuccess=()=>{const v=q.result||null;if(v)MEM.set(k,v);res(v)};q.onerror=()=>res(null)}catch(e){res(null)}})}
async function iput(k,v){MEM.set(k,v);const db=await idb();if(!db)return;try{db.transaction("b","readwrite").objectStore("b").put(v,k)}catch(e){}}
async function idel(k){MEM.delete(k);const db=await idb();if(!db)return;try{db.transaction("b","readwrite").objectStore("b").delete(k)}catch(e){}}
SBD.prune=async function(){try{const db=await idb();if(!db)return;const cut=SBD.today(Date.now()-SBD.KEEP*864e5);
    const st=db.transaction("b","readwrite").objectStore("b");const c=st.openCursor();c.onsuccess=()=>{const cu=c.result;if(!cu)return;const d=String(cu.key).split("|").pop();if(d<cut)cu.delete();cu.continue()}}catch(e){}};
/* ---------- बदलाव का निशान ---------- */
let MK={v:{},ts:0,p:null};
SBD.marks=async function(){if(Date.now()-MK.ts<3*60e3)return MK.v;if(MK.p)return MK.p;
  MK.p=(async()=>{try{const g=await firebase.firestore().doc("days/_bc/meta/m").get();const x=g&&g.exists?g.data()||{}:{};const v={};
      for(const k in x){const t=x[k];v[k]=t&&typeof t.toMillis==="function"?t.toMillis():(t&&t.seconds?t.seconds*1e3:+t||0)}MK={v,ts:Date.now(),p:null};return v}
    catch(e){MK.ts=Date.now()-2*60e3;MK.p=null;return MK.v}})();return MK.p};
const PEND=new Set();let ptm=0;
function flush(){if(ptm){clearTimeout(ptm);ptm=0}if(!PEND.size)return;try{const o={};const sv=firebase.firestore.FieldValue.serverTimestamp();PEND.forEach(x=>o[x]=sv);PEND.clear();
    firebase.firestore().doc("days/_bc/meta/m").set(o,{merge:true}).catch(()=>{})}catch(e){}}
SBD.flush=flush;
/* 300 ms में (कई बिल एक साथ = एक लिखाई); ऐप पीछे जाए/बंद हो तो तुरंत */
SBD.mark=function(d){try{if(!d||d>=SBD.today())return;idel(key(d));MK.v[d]=NOW();PEND.add(d);
    if(!ptm)ptm=setTimeout(flush,300)}catch(e){}};
try{addEventListener("pagehide",flush);document.addEventListener("visibilitychange",()=>{if(document.visibilityState==="hidden")flush()})}catch(e){}
/* ---------- याद से नकली snapshot (बिल पढ़ने वाले कोड को फ़र्क नहीं) ---------- */
const cp=v=>{try{return typeof structuredClone==="function"?structuredClone(v):JSON.parse(JSON.stringify(v))}catch(e){return v}};
SBD.snap=function(e,ref){const meta={fromCache:true,hasPendingWrites:false,sbd:1};
  const docs=(e.docs||[]).map(([id,data])=>{const o={id,exists:true,metadata:meta,data:()=>cp(data),get:f=>data&&data[f]};
    Object.defineProperty(o,"ref",{get(){try{return ref&&ref.doc?ref.doc(id):null}catch(x){return null}}});return o});
  return {docs,size:docs.length,empty:!docs.length,forEach:(f,t)=>docs.forEach(f,t),docChanges:()=>[],metadata:meta,query:ref}};
/* मुख्य: एक बीते दिन के बिल (fetch = असली Firebase पढ़ाई) */
SBD.get=async function(d,fetch,ref){const now=NOW();
  if(SBD.cacheable(d,now)&&SBD.ok()){try{const e=await iget(key(d));if(e&&SBD.valid(e,d,await SBD.marks(),now)){SBD.hit++;return SBD.snap(e,ref)}}catch(x){}}
  const s=await fetch();SBD.miss++;
  try{if(SBD.cacheable(d,now)&&SBD.ok()&&s&&!(s.metadata&&s.metadata.fromCache)){const docs=(s.docs||[]).map(x=>[x.id,cp(x.data())]);iput(key(d),{ts:now,docs})}}catch(x){}
  return s};
/* ---------- परत ---------- */
function dayOf(q,opt){try{if(opt&&opt.source)return "";  /* cache/server किसी ने खुद माँगा = वैसा ही */const F=firebase.firestore;if(!F.CollectionReference||!(q instanceof F.CollectionReference))return "";
    const m=RE.exec(String(q.path||""));return m&&m[1]<SBD.today()?m[1]:""}catch(e){return ""}}
function wrapGet(P){if(!P||typeof P.get!=="function"||P.get._sbd)return;const o=P.get;
  const w=function(opt){const d=dayOf(this,opt);if(!d)return o.apply(this,arguments);const self=this,a=arguments;
    return SBD.get(d,()=>o.apply(self,a),self)};
  w._sbd=1;if(o._srd)w._srd=o._srd;P.get=w}
const wpath=(ref)=>{try{const m=RW.exec(String(ref&&ref.path||""));return m?m[1]:""}catch(e){return ""}};
function wrapW(P,names,self){if(!P)return;names.forEach(nm=>{const o=P[nm];if(typeof o!=="function"||o._sbdw)return;
  const w=function(...a){try{const d=wpath(self?this:a[0]);if(d)SBD.mark(d)}catch(e){}return o.apply(this,a)};w._sbdw=1;
  if(o._srdw)w._srdw=o._srdw;if(o._sdl)w._sdl=o._sdl;P[nm]=w})}
SBD.hook=function(){try{const F=window.firebase&&firebase.firestore;if(!F||!F.Query)return false;
    wrapGet(F.Query.prototype);
    if(F.CollectionReference&&Object.prototype.hasOwnProperty.call(F.CollectionReference.prototype,"get"))wrapGet(F.CollectionReference.prototype);
    if(F.DocumentReference)wrapW(F.DocumentReference.prototype,["set","update","delete"],true);
    if(F.WriteBatch)wrapW(F.WriteBatch.prototype,["set","update","delete"],false);
    if(F.Transaction)wrapW(F.Transaction.prototype,["set","update","delete"],false);
    SBD.hooked=true;return true}catch(e){return false}};
SBD.hook();setTimeout(SBD.hook,1600);setTimeout(SBD.prune,20000);
SBD.html=function(){return SBD.hit+SBD.miss?`<div class="note">🗄️ पुराने दिनों के बिल: ${SBD.hit} बार फ़ोन की याद से (0 पढ़ाई), ${SBD.miss} बार Firebase से</div>`:""};
})();
