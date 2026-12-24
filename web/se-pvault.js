/* 🖼️ फोटो-तिजोरी (17-12-2026, विक्रम जी: "फ़ोटो स्थायी रूप से ऐप के अंदर रख दो") — window.SPV
   APK में सामान की फोटो GitHub Pages (दूसरा पता) से आती थी; sw.js उसे नहीं रखता, WebView कैश छोटा → धीमे नेट पर रंगीन डिब्बा।
   अब: हर बाहर वाली फोटो एक बार आए → Cache Storage "se-pvault-1" (पक्की) → आगे हमेशा फ़ोन से (blob URL)।
   ⛔ यह तिजोरी 🧹 कैश-साफ़ (se-health) से कभी नहीं मिटती। ब्योरा docs/फोटो-तिजोरी-और-रुके-बिल-पट्टी-प्रॉम्प्ट-17-12.txt */
(function(){
const SPV=window.SPV={NAME:"se-pvault-1",url:new Map(),known:new Set(),busy:new Set(),q:[],ready:false,n:0};
const ok=()=>!!(window.caches&&caches.open&&window.URL&&URL.createObjectURL);
/* 🌡 18-12 (मनोज जी का फ़ोन: "हैंग, गरम, स्क्रीन नहीं मान रही"): कमज़ोर फ़ोन / हल्का मोड = पीछे की पूरी भराई नहीं, सिर्फ़ दिखी फोटो; पूरा पन्ना बार-बार नहीं बनता */
const weak=()=>{try{return document.documentElement.classList.contains("se-lite")||(window.SHL&&SHL.weak&&SHL.weak())||(+navigator.hardwareConcurrency>0&&+navigator.hardwareConcurrency<=4)}catch(e){return false}};
SPV.vis=new Set();
const ext=u=>/^https?:\/\//i.test(u||"")&&u.indexOf(location.origin+"/")!==0;
let rT=0,rP=false;const paint=()=>{try{typeof renderPane==="function"&&typeof S!=="undefined"&&S.tab==="bill"&&renderPane(true)}catch(e){}};
const repaint=()=>{if(rT){rP=true;return}rT=setTimeout(()=>{paint();rT=setTimeout(()=>{rT=0;if(rP){rP=false;repaint()}},2500)},400)};/* 🌡 18-12: ज़्यादा से ज़्यादा 3 से. में एक बार */
async function blobOf(c,u){const r=await c.match(u);if(!r)return null;const b=await r.blob();return b&&b.size?b:null}
/* 🪟 24-12 (महा-सुधार): खुलते ही 900 फोटो एक साथ डिस्क से उठाना सस्ते फ़ोन पर भारी था (उसी समय सामान की सूची भी पढ़ी जाती है)।
   अब: खुलते ही सिर्फ़ सूची (कौन-सी फोटो फ़ोन में है); जो फोटो स्क्रीन पर चाहिए वह उसी पल डिस्क से (बिना नेट), बाकी ताक़तवर फ़ोन पर ख़ाली समय में।
   जब तक आए, 1 बिंदु की पारदर्शी तस्वीर — नेट वाला पता नहीं, इसलिए बिना नेट भी टूटी फोटो/इमोजी नहीं झपकता। */
const PH0="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7#pv",ix=new Map();let nq=[],nr=0;
const key=u=>{if(!ix.has(u))ix.set(u,ix.size+1);return PH0+ix.get(u)+"_"};
const put=(k,v)=>{document.querySelectorAll('img[src="'+k+'"]').forEach(i=>{const g=i.previousElementSibling;i.src=v;if(g&&g.classList&&g.classList.contains("phbg"))g.style.backgroundImage="url('"+v+"')"})};
async function runNeed(){if(nr)return;nr=1;try{const c=await caches.open(SPV.NAME);while(nq.length){const B=nq.splice(-12);/* सबसे नई माँग (जो अभी स्क्रीन पर) पहले */
    await Promise.all(B.map(async u=>{if(!SPV.url.has(u)){let b=null;try{b=await blobOf(c,u)}catch(e){}if(b)SPV.url.set(u,URL.createObjectURL(b));else{SPV.known.delete(u);SPV.vis.add(u);SPV.want(u);put(key(u),u);return}}put(key(u),SPV.url.get(u))}))}}catch(e){}nr=0;if(nq.length)runNeed()}
SPV.need=function(u){const k=key(u);if(!nq.includes(u))nq.push(u);if(!nr)queueMicrotask(runNeed);return k};
/* canvas/छपाई जैसी जगह: पक्का पता (तिजोरी से उठाकर) */
SPV.src=async function(it){const u=SPV.raw?SPV.raw(it):"";if(!ext(u))return u;if(!SPV.url.has(u)&&SPV.known.has(u))try{const b=await blobOf(await caches.open(SPV.NAME),u);if(b)SPV.url.set(u,URL.createObjectURL(b))}catch(e){}return SPV.url.get(u)||u};
/* ऐप खुलते ही: तिजोरी में क्या-क्या है (डिस्क से, नेट नहीं) */
SPV.boot=async function(){if(!ok()){SPV.ready=true;return}
  try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist().catch(()=>{})}catch(e){}
  try{const c=await caches.open(SPV.NAME),K=await c.keys();
    for(const k of K)SPV.known.add(k.url);
    SPV.n=SPV.known.size;
    if(!weak())setTimeout(async()=>{for(let i=0;i<K.length;i+=12){if(document.hidden)await new Promise(r=>setTimeout(r,3000));await Promise.all(K.slice(i,i+12).map(async k=>{if(SPV.url.has(k.url)||!SPV.known.has(k.url))return;try{const b=await blobOf(c,k);if(b&&!SPV.url.has(k.url))SPV.url.set(k.url,URL.createObjectURL(b))}catch(e){}}));await new Promise(r=>setTimeout(r,120))}},9000)}catch(e){}
  SPV.ready=true;if(SPV.known.size&&SPV.vis.size)repaint();setTimeout(SPV.fill,5000)};/* 17-12 दोपहर: 5 से. बाद ही भराई — रिचार्ज ख़त्म होने से पहले ज़्यादा फोटो फ़ोन में */
/* 🚫 न आने वाली फोटो पर अटको मत (24-12 रात): धीमी भराई हमेशा सूची की पहली फोटो उठाती थी — वह एक न मिले (404) तो हर 5 से. में वही दोबारा, उसके पीछे की सारी फोटो कभी नहीं आतीं
   (भैरव के बिलिंग फ़ोन पर 21, 177 पर 9)। अब न आई फोटो को कुछ देर छोड़ो (नहीं है = 6 घंटे, नेट की गलती = 10, 20, 40, 60 मिनट), बाकी आती रहें। */
SPV.bad=new Map();const skip=u=>{const b=SPV.bad.get(u);return !!(b&&Date.now()<b[1])},fail=(u,gone)=>{const n=((SPV.bad.get(u)||[0])[0])+1;SPV.bad.set(u,[n,Date.now()+(gone?6*3600e3:Math.min(60,5*Math.pow(2,n))*60e3)])};
/* जो फ़ोन में नहीं पहुँचीं — id (हिसाब-रिपो के 📱 फ़ोनों का हाल में, ताकि असली कारण दिखे) */
SPV.missIds=n=>{const L=[];try{for(const it of (S.items||[])){if(!it||it.active===false)continue;const u=SPV.raw?SPV.raw(it):"";if(ext(u)&&!SPV.known.has(u)&&!SPV.url.has(u)){L.push(it.id+(SPV.bad.has(u)?"!":""));if(L.length>=(n||12))break}}}catch(e){}return L};
/* एक फोटो नेट से → तिजोरी */
SPV.get=async function(u){if(!ok()||SPV.busy.has(u)||SPV.url.has(u)||navigator.onLine===false)return;SPV.busy.add(u);
  try{const r=await fetch(u,{mode:"cors",cache:"no-store"});if(r.ok){const b=await r.clone().blob();
      if(b&&b.size&&/^image\//.test(b.type||"image/")){const c=await caches.open(SPV.NAME);await c.put(u,r);SPV.known.add(u);
        SPV.bad.delete(u);SPV.url.set(u,URL.createObjectURL(b));SPV.n=SPV.known.size;SPV.prune(u,c);if(SPV.vis.delete(u))repaint()}else fail(u,true)}else fail(u,r.status===404||r.status===410)}catch(e){if(navigator.onLine!==false)fail(u)}
  SPV.busy.delete(u)};
/* उसी फोटो का पुराना संस्करण (दूसरा ?v=) — नया आ चुका तभी हटे */
SPV.prune=function(u,c){try{const base=u.split("?")[0];for(const k of Array.from(SPV.known))if(k!==u&&k.split("?")[0]===base){SPV.known.delete(k);c.delete(k);const o=SPV.url.get(k);if(o){URL.revokeObjectURL(o);SPV.url.delete(k)}}}catch(e){}};
/* धीमी कतार — एक बार में 2, बिलिंग धीमी न हो */
let run=0;function pump(){while(run<2&&SPV.q.length){const u=SPV.q.shift();if(SPV.url.has(u))continue;run++;SPV.get(u).finally(()=>{run--;setTimeout(pump,150)})}}
SPV.want=function(u){if(!ok()||SPV.url.has(u)||SPV.known.has(u)||SPV.busy.has(u)||SPV.q.includes(u)||skip(u))return;SPV.q.push(u);if(SPV.ready)setTimeout(pump,1500)};
/* 📥 पीछे से पूरी भराई: चालू सामान की हर बाहर वाली फोटो */
const miss=()=>{const T=(typeof S!=="undefined"&&S.top7)||{},L=[];for(const it of (S.items||[])){if(!it||it.active===false)continue;const u=SPV.raw?SPV.raw(it):"";if(ext(u)&&!SPV.known.has(u)&&!SPV.url.has(u))L.push([+T[it.id]||0,u])}return L.sort((a,b)=>b[0]-a[0]).map(x=>x[1])};
/* 🐢 24-12: कमज़ोर फ़ोन (177 का बिलिंग फ़ोन भी) पर पहले पूरी भराई होती ही नहीं थी → बिना नेट आधे सामान की फोटो नहीं। अब वहाँ भी, पर बहुत धीरे: एक-एक फोटो, हर 5 से.,
   सबसे ज़्यादा बिकने वाली पहले, सिर्फ़ जब बिल न बन रहा हो और 12 से. से स्क्रीन न छुई हो (≈900 फोटो = 13 MB, एक ही बार) */
let touch=0;["pointerdown","keydown"].forEach(e=>document.addEventListener(e,()=>{touch=Date.now()},{passive:true,capture:true}));
let sT=0;SPV.STEP=5000;const slow=()=>{clearTimeout(sT);sT=setTimeout(async()=>{try{const c=navigator.connection||{};if(!document.hidden&&navigator.onLine!==false&&!c.saveData&&!/2g/.test(c.effectiveType||"")&&typeof S!=="undefined"&&S.items&&S._itFirst&&!S.saving&&!(S.cart||[]).length&&Date.now()-touch>12000){
      const m=miss().filter(u=>!skip(u));if(!m.length){sT=setTimeout(slow,30*60000);return}await SPV.get(m[0])}}catch(e){}slow()},SPV.STEP)};
SPV.fill=function(){if(weak()){slow();return}try{if(navigator.onLine===false||typeof S==="undefined"||!S.items)return;miss().forEach(SPV.want)}catch(e){}
  pump();setTimeout(SPV.fill,10*60000)};
SPV.stat=()=>{let want=0,have=0;try{for(const it of (S.items||[])){if(!it||it.active===false)continue;const u=SPV.raw(it);if(ext(u)){want++;if(SPV.known.has(u)||SPV.url.has(u))have++}}}catch(e){}return {have:want?have:SPV.known.size,want}};
/* SE.photoSrc पर परत */
function wrap(){if(!window.SE||!SE.photoSrc||SE.photoSrc._pv)return false;const o=SE.photoSrc;SPV.raw=o;SE.photoRaw=function(){return o.apply(SE,arguments)};/* 18-12: सार्वजनिक/Firebase में हमेशा असली पता — blob कभी नहीं (pub/rates में 777 blob गए थे) */
  const f=function(it){const u=o.apply(this,arguments);if(!ext(u))return u;const b=SPV.url.get(u);if(b)return b;if(SPV.known.has(u))return SPV.need(u);SPV.vis.add(u);SPV.want(u);return u};
  f._pv=1;SE.photoSrc=f;return true}
if(!wrap())document.addEventListener("DOMContentLoaded",wrap);
window.addEventListener("online",()=>setTimeout(pump,3000));
SPV.boot();
})();
