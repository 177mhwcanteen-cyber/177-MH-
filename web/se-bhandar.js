/* 🗄️ पूरा भंडार (24-12-2026 दौर 2, विक्रम जी: "भविष्य की चुनौतियों को ध्यान में रखते हुए अभी से प्लानिंग") — window.SBH
   जड़: रोज़ की बिक्री निजी रिपो में जाती थी, पर सामान-सूची, भाव, उधार-खाता, ग्राहक, स्टॉक सिर्फ़ Firebase में थे — वह बिगड़े या मिटे तो कहीं दूसरी कॉपी नहीं।
   अब मालिक का फ़ोन दिन में एक बार सब कुछ ताले में भेजता है: pub/cb_a (सामान + स्टॉक) · pub/cb_b (खाते, उधार, ग्राहक, सप्लायर, सेटिंग)
   → निजी हिसाब-रिपो का bhandar/ (scripts/bhandar.py): हर दिन का फ़र्क git में, कुछ नहीं मिटता; गिनती अचानक घटे तो पुराना बचा रहता है + README में 🔴।
   • Firebase: 0 पढ़ाई (जो फ़ोन पहले ही सुन रहा है वही), दिन में 2 लिखाई · PIN/पासवर्ड/चाबी कभी नहीं · ऐप पर कोई बोझ नहीं (ख़ाली समय में)
   • वापसी: Claude निजी रिपो से फ़ाइल देगा → रिपोर्ट → 💾 → "📥 भंडार से वापस": सिर्फ़ ग़ायब चीज़ें जुड़ती हैं, जो मौजूद है उसे कभी नहीं छूता।
   जाँच tests/bhandar.py */
(function(){
"use strict";
if(window.SBH)return;
const SBH=window.SBH={COL:["items","pstock","parties","ledger","customers"],snap:{},st:{},EVERY:20*36e5};
const LS=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}};
try{SBH.st=JSON.parse(LS("mh_bhst")||"{}")||{}}catch(e){}
/* जो सूचियाँ ऐप वैसे भी सुनता है, उन्हीं का आख़िरी रूप पकड़ो */
(function(){const D=window.SDL;if(!D||!D.listen||D.listen._bh)return;const o=D.listen;D.listen=function(col,fn,err){return o.call(this,col,SBH.COL.includes(col)?s=>{SBH.snap[col]=s;return fn(s)}:fn,err)};D.listen._bh=1})();
const BAD=/^(_|pin$|pinhash|pass|pwd|token|fcm|gk$|apikey|secretkey|otp)/i;
SBH.clean=v=>{if(Array.isArray(v))return v.map(SBH.clean);if(v&&typeof v==="object"){if(typeof v.toMillis==="function")return v.toMillis();const o={};for(const k of Object.keys(v)){if(BAD.test(k)||typeof v[k]==="function"||v[k]===undefined)continue;o[k]=SBH.clean(v[k])}return o}return typeof v==="number"&&!isFinite(v)?0:v};
const docs=c=>{const s=SBH.snap[c],o={};s.docs.forEach(d=>{o[d.id]=SBH.clean(d.data())});return o};
SBH.ready=()=>{try{return typeof S!=="undefined"&&S.isOwner&&!S.demo&&!!S.db&&!!(window.SDAK&&SDAK.seal&&SDAK.ok())&&SBH.COL.every(c=>SBH.snap[c]&&SBH.snap[c].docs)&&SBH.snap.items.docs.length>0}catch(e){return false}};
SBH.head=p=>({v:1,p,org:(window.SE_CONFIG&&SE_CONFIG.org)||"",ts:Date.now(),ver:(window.SE&&SE.version)||""});
SBH.build=()=>[{...SBH.head("a"),c:{items:docs("items"),pstock:docs("pstock")}},{...SBH.head("b"),c:{parties:docs("parties"),ledger:docs("ledger"),customers:docs("customers"),suppliers:Object.fromEntries((S.suppliers||[]).filter(x=>x&&x.id).map(x=>[x.id,SBH.clean(x)])),settings:{main:SBH.clean(S.settings||{})}}}];
SBH.send=async function(loud){if(SBH._on)return false;if(!SBH.ready()){if(loud)toast("अभी सारा डेटा नहीं आया — एक मिनट बाद फिर दबाएँ");return false}SBH._on=1;
  try{const n={};for(const o of SBH.build()){const x=await SDAK.seal(o);if(x.ct.length>1000000)throw new Error("भंडार बहुत बड़ा ("+Math.round(x.ct.length/1024)+" KB)");x.ts=o.ts;await S.db.doc("pub/cb_"+o.p).set(x);Object.keys(o.c).forEach(k=>n[k]=Object.keys(o.c[k]).length)}
    SBH.st={ts:Date.now(),n};LS("mh_bhst",JSON.stringify(SBH.st));if(loud)toast("🗄️ पूरा डेटा सुरक्षित भेज दिया ✓");return true}
  catch(e){SBH.st.err=String(e&&(e.code||e.message)||e).slice(0,80);SBH.st.et=Date.now();LS("mh_bhst",JSON.stringify(SBH.st));if(loud)toast("भंडार नहीं गया — "+SBH.st.err);return false}finally{SBH._on=0}};
SBH.tick=function(){if(!SBH.ready()||document.hidden||S.saving||(S.cart||[]).length||document.querySelector(".scrim"))return false;if(Date.now()-(+SBH.st.ts||0)<SBH.EVERY||Date.now()-(+SBH.st.et||0)<36e5)return false;
  (window.requestIdleCallback||(f=>setTimeout(f,50)))(()=>SBH.send(false),{timeout:8000});return true};
/* ---------- वापसी ---------- */
SBH.plan=function(j){if(!j||!j.c)throw new Error("यह भंडार की फ़ाइल नहीं");const org=(window.SE_CONFIG&&SE_CONFIG.org)||"";if(j.org!==org)throw new Error("⛔ यह दूसरी दुकान ("+j.org+") का भंडार है");
  const P={};SBH.COL.concat("suppliers").forEach(c=>{const have=c==="suppliers"?new Set((S.suppliers||[]).map(x=>x.id)):new Set((SBH.snap[c]?SBH.snap[c].docs:[]).map(d=>d.id));P[c]=Object.keys(j.c[c]||{}).filter(id=>!have.has(id))});return P};
SBH.wapas=async function(j){if(!S.isOwner||!S.db)return 0;const P=SBH.plan(j);let n=0;for(const c of Object.keys(P))for(let i=0;i<P[c].length;i+=300){const w=S.db.batch();P[c].slice(i,i+300).forEach(id=>w.set(S.db.collection(c).doc(id),j.c[c][id]));await w.commit();n+=Math.min(300,P[c].length-i)}return n};
SBH.pick=function(){const f=document.createElement("input");f.type="file";f.accept=".json,application/json";f.onchange=async()=>{const x=f.files&&f.files[0];if(!x)return;
    try{const j=JSON.parse(await x.text()),P=SBH.plan(j),L=Object.entries(P).filter(([,a])=>a.length),N={items:"सामान",pstock:"स्टॉक",parties:"खाते",ledger:"उधार की एंट्री",customers:"ग्राहक",suppliers:"सप्लायर"};
      if(!L.length){toast("✅ कुछ भी ग़ायब नहीं — सब पहले से मौजूद है");return}
      if(!confirm("ये चीज़ें अभी ऐप में नहीं हैं, भंडार से वापस जुड़ेंगी:\n"+L.map(([c,a])=>N[c]+": "+a.length).join("\n")+"\n\nजो मौजूद है उसमें कुछ नहीं बदलेगा। जोड़ें?"))return;
      const n=await SBH.wapas(j);toast("✓ "+n+" चीज़ें वापस आ गईं")}catch(e){toast(String(e.message||e).slice(0,120))}};f.click()};
SBH.line=function(){const t=+SBH.st.ts||0,n=SBH.st.n||{},ok=t&&Date.now()-t<3*864e5;return `<p class="note" style="margin:6px 0 0">🗄️ पूरा भंडार (निजी GitHub): ${t?`<b>${new Date(t).toLocaleString("hi-IN",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"})}</b> ${ok?"✅":"⚠"} · सामान ${+n.items||0} · ग्राहक ${+n.customers||0} · उधार ${+n.ledger||0}`:"आज अपने-आप जाएगा"}${SBH.st.et>t?` · <span style="color:var(--chili)">${typeof esc==="function"?esc(SBH.st.err||""):""}</span>`:""} <button type="button" class="lnk" data-sbh="send">अभी भेजें</button> · <button type="button" class="lnk" data-sbh="pick">📥 भंडार से वापस</button></p>`};
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-sbh]");if(!b||typeof S==="undefined"||!S.isOwner)return;if(b.dataset.sbh==="send"){b.textContent="⏳ भेज रहे…";SBH.send(true).then(()=>{try{renderReport()}catch(x){}})}else SBH.pick()});
setTimeout(()=>{SBH.tick();setInterval(SBH.tick,5*60e3)},150e3);
})();
