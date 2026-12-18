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
/* ऐप खुलते ही: तिजोरी की हर फोटो का blob URL (डिस्क से, नेट नहीं) */
SPV.boot=async function(){if(!ok()){SPV.ready=true;return}
  try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist().catch(()=>{})}catch(e){}
  try{const c=await caches.open(SPV.NAME),K=await c.keys();
    for(const k of K)SPV.known.add(k.url);
    const B=weak()?8:40;for(let i=0;i<K.length;i+=B){await Promise.all(K.slice(i,i+B).map(async k=>{try{const b=await blobOf(c,k);if(b)SPV.url.set(k.url,URL.createObjectURL(b))}catch(e){}}))}
    SPV.n=SPV.url.size}catch(e){}
  SPV.ready=true;if(SPV.url.size)repaint();setTimeout(SPV.fill,5000)};/* 17-12 दोपहर: 5 से. बाद ही भराई — रिचार्ज ख़त्म होने से पहले ज़्यादा फोटो फ़ोन में */
/* एक फोटो नेट से → तिजोरी */
SPV.get=async function(u){if(!ok()||SPV.busy.has(u)||SPV.url.has(u)||navigator.onLine===false)return;SPV.busy.add(u);
  try{const r=await fetch(u,{mode:"cors",cache:"no-store"});if(r.ok){const b=await r.clone().blob();
      if(b&&b.size&&/^image\//.test(b.type||"image/")){const c=await caches.open(SPV.NAME);await c.put(u,r);SPV.known.add(u);
        SPV.url.set(u,URL.createObjectURL(b));SPV.n=SPV.url.size;SPV.prune(u,c);if(SPV.vis.delete(u))repaint()}}}catch(e){}
  SPV.busy.delete(u)};
/* उसी फोटो का पुराना संस्करण (दूसरा ?v=) — नया आ चुका तभी हटे */
SPV.prune=function(u,c){try{const base=u.split("?")[0];for(const k of Array.from(SPV.known))if(k!==u&&k.split("?")[0]===base){SPV.known.delete(k);c.delete(k);const o=SPV.url.get(k);if(o){URL.revokeObjectURL(o);SPV.url.delete(k)}}}catch(e){}};
/* धीमी कतार — एक बार में 2, बिलिंग धीमी न हो */
let run=0;function pump(){while(run<2&&SPV.q.length){const u=SPV.q.shift();if(SPV.url.has(u))continue;run++;SPV.get(u).finally(()=>{run--;setTimeout(pump,150)})}}
SPV.want=function(u){if(!ok()||SPV.url.has(u)||SPV.busy.has(u)||SPV.q.includes(u))return;SPV.q.push(u);if(SPV.ready)setTimeout(pump,1500)};
/* 📥 पीछे से पूरी भराई: चालू सामान की हर बाहर वाली फोटो */
SPV.fill=function(){if(weak()){setTimeout(SPV.fill,30*60000);return}try{if(navigator.onLine===false||typeof S==="undefined"||!S.items)return;
  for(const it of S.items){if(!it||it.active===false)continue;const u=SPV.raw?SPV.raw(it):"";if(ext(u)&&!SPV.url.has(u))SPV.want(u)}}catch(e){}
  pump();setTimeout(SPV.fill,10*60000)};
SPV.stat=()=>({have:SPV.url.size,want:(()=>{let n=0;try{for(const it of (S.items||[])){if(it&&it.active!==false&&ext(SPV.raw(it)))n++}}catch(e){}return n})()});
/* SE.photoSrc पर परत */
function wrap(){if(!window.SE||!SE.photoSrc||SE.photoSrc._pv)return false;const o=SE.photoSrc;SPV.raw=o;SE.photoRaw=function(){return o.apply(SE,arguments)};/* 18-12: सार्वजनिक/Firebase में हमेशा असली पता — blob कभी नहीं (pub/rates में 777 blob गए थे) */
  const f=function(it){const u=o.apply(this,arguments);if(!ext(u))return u;const b=SPV.url.get(u);if(b)return b;SPV.vis.add(u);SPV.want(u);return u};
  f._pv=1;SE.photoSrc=f;return true}
if(!wrap())document.addEventListener("DOMContentLoaded",wrap);
window.addEventListener("online",()=>setTimeout(pump,3000));
SPV.boot();
})();
