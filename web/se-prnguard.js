/* 🛡️ SPG — प्रिंटर-पहरा (177 MH, 06-12-2026 शाम, विक्रम जी)
   "गलती से लेबल वाला काम बिल वाले प्रिंटर पर चला गया — बहुत सारा कागज़ बर्बाद। पक्का पूछो कि सही प्रिंटर है या नहीं।"
   1. चुनते समय: लेबल प्रिंटर में बिल (रसीद) प्रिंटर चुना — या बिल प्रिंटर में लेबल प्रिंटर (नाम से पहचान, या दोनों का एक ही पता) → साफ़ सवाल, "हाँ" पर ही सेव।
   2. छापते समय (SE.rawPrint पर परत): लेबल का काम बिल-प्रिंटर के पते पर / बिल का काम लेबल-प्रिंटर के पते पर / नाम उलटा लगे → रुककर पूछो।
      "हाँ, यही सही है" दबाया तो उस प्रिंटर+काम के लिए याद (se_prnok) — दोबारा नहीं पूछेगा। "नहीं" = कुछ नहीं छपेगा, प्रिंटर चुनने का रास्ता।
   पूरा नियम: docs/मिठाई-टैग-प्रॉम्प्ट-06-12.txt (भाग 2) · जाँच: tests/mtag.py */
(function(){
"use strict";
if(window.SPG)return;
const SPG=window.SPG={};
const LS={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
/* नाम से अंदाज़ा: लेबल (स्टिकर) या बिल (रसीद) — पक्का न हो तो "" */
SPG.kind=function(name){const n=String(name||"").toUpperCase();if(!n)return "";
  if(/D46\d\d|XP-?D\d{3}|XP-?(?:3|4)\d{2}B|XP-?(?:236|237|360|365|420|460|470|490)|TSC|TSPL|LABEL|LBL|HPRT|NIIMBOT|ZEBRA|GODEX|BARCODE|TTP-?\d|DL-?[0-9]/.test(n))return "label";
  if(/POS|RECEIPT|RPP|MTP|MPT|BT-?58|XP-?58|XP-?80|XP-?P\d|PT-?2\d\d|T58|T80|58MM|80MM|INNERPRINTER|PRINTER001|GOOJPRT|MINI ?PRINTER|THERMAL|^PT\d|58H|80H|-58|-80/.test(n))return "bill";
  return ""};
const billP=()=>({addr:LS.get("se_prn")||"",name:LS.get("se_prn_n")||""});
const lblP=()=>({addr:LS.get("se_lbl")||"",name:LS.get("se_lbl_n")||""});
const okKey=(addr,route)=>String(addr||"")+"|"+route;
const okSet=()=>{try{return JSON.parse(LS.get("se_prnok")||"{}")}catch(e){return {}}};
SPG.isOk=(addr,route)=>!!okSet()[okKey(addr,route)];
SPG.markOk=(addr,route)=>{const o=okSet();o[okKey(addr,route)]=Date.now();LS.set("se_prnok",JSON.stringify(o))};
SPG.forget=(addr)=>{const o=okSet();Object.keys(o).forEach(k=>{if(k.startsWith(String(addr)+"|"))delete o[k]});LS.set("se_prnok",JSON.stringify(o))};

/* क्या गड़बड़ है? route = "label" | "bill" (जिस काम के लिए छप रहा/चुना जा रहा) */
SPG.problem=function(route,addr,name){if(!addr)return "";const b=billP(),l=lblP(),k=SPG.kind(name);
  if(route==="label"){if(b.addr&&addr===b.addr)return "same";if(k==="bill")return "kind"}
  else if(route==="bill"){if(l.addr&&addr===l.addr)return "same";if(k==="label")return "kind"}
  return ""};
SPG.msg=function(route,name,why){const nm=E(name||"यह प्रिंटर");
  return route==="label"
    ?`<b>⚠ रुकिए — "${nm}" बिल (रसीद) वाला प्रिंटर लगता है</b><span>${why==="same"?"यही प्रिंटर इस फोन में <u>बिल प्रिंटर</u> भी चुना हुआ है।":"इसका नाम रसीद-प्रिंटर जैसा है।"} इस पर लेबल/टैग छापे तो लंबा कागज़ बेकार निकलेगा।</span>`
    :`<b>⚠ रुकिए — "${nm}" लेबल (स्टिकर) वाला प्रिंटर लगता है</b><span>${why==="same"?"यही प्रिंटर इस फोन में <u>लेबल प्रिंटर</u> भी चुना हुआ है।":"इसका नाम स्टिकर-प्रिंटर जैसा है।"} इस पर बिल छापे तो स्टिकर बेकार होंगे।</span>`};
/* पूछने वाला डिब्बा — #sheet को नहीं छेड़ता (उसमें खुला काम बचा रहे) */
SPG.ask=function(html,yes,no){return new Promise(res=>{const old=document.getElementById("spgAsk");if(old)old.remove();
  const d=document.createElement("div");d.id="spgAsk";d.className="spg";d.setAttribute("role","alertdialog");d.setAttribute("aria-modal","true");
  d.innerHTML=`<div class="spg-b"><div class="spg-i" aria-hidden="true">🖨️</div><div class="spg-t">${html}</div>
    <button type="button" class="big spg-no" data-spg="0">${no||"✋ नहीं — दूसरा प्रिंटर चुनूँगा"}</button>
    <button type="button" class="big ghost spg-yes" data-spg="1">${yes||"हाँ, यही सही है"}</button></div>`;
  d.addEventListener("click",e=>{const b=e.target.closest("[data-spg]");if(!b&&e.target!==d)return;const v=b?b.dataset.spg==="1":false;d.remove();res(v)});
  document.body.appendChild(d);try{if(navigator.vibrate)navigator.vibrate([120,80,120])}catch(e){}setTimeout(()=>{const n=d.querySelector(".spg-no");if(n)n.focus()},30)})};

/* 1) छापते समय */
function hookPrint(){if(!window.SE||!SE.rawPrint||SE.rawPrint._spg)return !!(window.SE&&SE.rawPrint&&SE.rawPrint._spg);const orig=SE.rawPrint;
  const f=async function(addr,data,r){const route=r==="bill"?"bill":"label";/* बिना r वाले पुराने लेबल-काम (सब्ज़ी लेबल, रैक स्टिकर) = लेबल */
    if(route&&SE.isNative){const name=route==="label"?(addr===lblP().addr?lblP().name:addr===billP().addr?billP().name:""):(addr===billP().addr?billP().name:addr===lblP().addr?lblP().name:"");
      const why=SPG.problem(route,addr,name);
      if(why&&!SPG.isOk(addr,route)){const ok=await SPG.ask(SPG.msg(route,name,why),route==="label"?"हाँ, इसी पर लेबल छापें":"हाँ, इसी पर बिल छापें");
        if(!ok){setTimeout(()=>{try{if(typeof prnGo==="function")prnGo()}catch(e){}},250);throw {code:"wrongprn",msg:"🖨️ छपाई रोकी — सही प्रिंटर चुनें ("+(route==="label"?"लेबल":"बिल")+" प्रिंटर)"}}
        SPG.markOk(addr,route)}}
    return orig.apply(this,arguments)};
  f._spg=1;f._orig=orig;SE.rawPrint=f;return true}
/* 2) चुनते समय (पकड़ने वाला click, असली हैंडलर से पहले) */
document.addEventListener("click",async e=>{const s=e.target.closest("[data-lprnset],[data-prnset]");if(!s||s.dataset.spgok)return;
  const route=s.matches("[data-lprnset]")?"label":"bill",addr=route==="label"?s.dataset.lprnset:s.dataset.prnset,name=s.dataset.n||"";
  const why=SPG.problem(route,addr,name);if(!why)return;
  e.preventDefault();e.stopImmediatePropagation();
  const ok=await SPG.ask(route==="label"?`<b>⚠ "${E(name)}" बिल (रसीद) प्रिंटर लगता है</b><span>${why==="same"?"यही इस फोन का <u>बिल प्रिंटर</u> है। ":""}लेबल प्रिंटर में इसे चुना तो लेबल/मिठाई-टैग रसीद-कागज़ पर छपेंगे और कागज़ बर्बाद होगा।</span>`
    :`<b>⚠ "${E(name)}" लेबल (स्टिकर) प्रिंटर लगता है</b><span>${why==="same"?"यही इस फोन का <u>लेबल प्रिंटर</u> है। ":""}बिल प्रिंटर में इसे चुना तो बिल स्टिकर पर छपेंगे।</span>`,
    "हाँ, फिर भी यही चुनें","✋ नहीं, दूसरा चुनूँगा");
  if(!ok)return;SPG.markOk(addr,route);s.dataset.spgok="1";s.click();delete s.dataset.spgok},true);
let tries=0;(function boot(){tries++;if(!hookPrint()&&tries<80)setTimeout(boot,250)})();

const css=document.createElement("style");css.textContent=`
.spg{position:fixed;inset:0;z-index:2147483000;display:grid;place-items:center;padding:18px;background:rgba(15,23,42,.55);backdrop-filter:blur(3px)}
.spg-b{width:min(420px,100%);background:var(--surface,#fff);color:var(--ink,#111);border-radius:22px;padding:18px 16px 14px;box-shadow:0 20px 60px rgba(0,0,0,.35);display:grid;gap:10px;border-top:6px solid #dc2626}
.spg-i{font-size:34px;text-align:center}.spg-t{display:grid;gap:6px}.spg-t b{font-size:17px;line-height:1.35;color:#b91c1c}.spg-t span{font-size:14.5px;line-height:1.5}
.spg .big{margin:0;width:100%}.spg-no{background:#16a34a!important;color:#fff!important}
html[data-theme="dark"] .spg-t b{color:#fca5a5}`;
document.head.appendChild(css);
})();
