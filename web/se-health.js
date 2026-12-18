/* 📱 SHL — फोन की सेहत (06-12-2026, विक्रम जी: "सस्ता फोन धीमा पड़ता है — कैश सच में साफ़ हो (Google Files से), ऐप/फोन रीस्टार्ट का बटन, दिखावा नहीं")
   सच्चाई (Android जितना करने देता है वही वादा):
   • 🧹 ऐप का कैश = सच में: APK (BtPrinter.clearCache) WebView का HTTP कैश + cache/ + code_cache/ + बाहरी cache मिटाता है, पहले/बाद के MB लौटाता है;
     वेब-परत: पुराना ऑफ़लाइन कैश (Cache Storage) + रिपोर्ट/चार्ट की दिन-याद (दोबारा बन जाती है)। ⛔ कभी नहीं: बिल-कतार (se_outbox + IndexedDB), खुले बिल (se_tabs),
     बिल/टोकन क्रम (se_cnt_*, se_tok_*, se_spare_no), लॉगिन, सेटिंग, प्रिंटर, Firestore का ऑफ़लाइन डेटा, ऐप-बंडल।
   • 📂 पूरे फोन का कचरा = Google Files का "साफ़ करें" (openCleaner; न हो तो फोन का Storage) — दूसरे ऐप्स का कैश सिर्फ़ वही मिटा सकता है।
   • 🔄 ऐप दोबारा शुरू (restartApp: प्रोसेस बंद → नया) · ⏻ फोन रीस्टार्ट = पावर-मेन्यू (PowerA11yService, एक बार सुलभता चालू) · 🔌 नेट दोबारा जोड़ें (Firestore बंद-चालू + कतार भेजो)
   • 🪶 हल्का मोड (html.se-lite): चालें/छाया/धुंधलापन बंद, चार्ट सिर्फ़ दबाने पर — सस्ते फोन पर तेज़। फोन में याद se_lite।
   जाँच: tests/health.py (नकली प्लगइन; कतार/खुले बिल बचे रहें) */
(function(){
"use strict";
const SHL=window.SHL={};
const E=s=>typeof esc==="function"?esc(s):String(s==null?"":s);
const T=m=>{try{toast(m)}catch(e){}};
const MB=b=>b==null?"—":b>=1073741824?(b/1073741824).toFixed(1)+" GB":Math.max(0,Math.round(b/1048576))+" MB";
const P=()=>{try{return window.Capacitor&&Capacitor.Plugins&&Capacitor.Plugins.BtPrinter}catch(e){return null}};
const has=f=>{const p=P();return !!(p&&typeof p[f]==="function"&&window.SE&&SE.isNative)};
/* कभी न मिटने वाली चाबियाँ (फोन-याद) */
SHL.KEEP=/^(se_outbox|se_bkp_|sak_me|se_tabs|se_cnt_|se_tok_|se_spare_no|se_dev|se_prn|se_printer|se_auth|se_pin|se_user|se_biller|se_settings|firebase|se_night|se_lite|se_prem|se_hinm|se_srr|rep_|smn_|se_swhint)/;
SHL.SAFE=["se_wx"];/* दोबारा बन जाने वाली */
SHL.lite=()=>{try{return localStorage.getItem("se_lite")==="1"}catch(e){return false}};
SHL.setLite=function(on){try{localStorage.setItem("se_lite",on?"1":"0")}catch(e){}document.documentElement.classList.toggle("se-lite",!!on)};
/* 12-12 (विक्रम जी: "सस्ता मोबाइल भी स्मूद चले"): कमज़ोर फोन (RAM ≤4 GB, navigator.deviceMemory) पर हल्का मोड अपने-आप चालू — सिर्फ़ पहली बार,
   जब फोन में कोई चुनाव न हो; साथी/मालिक ने बंद किया ("0") तो कभी दोबारा नहीं। सिर्फ़ दिखावट हल्की, कोई काम नहीं रुकता। */
SHL.weak=()=>{const m=+navigator.deviceMemory||0;return m>0&&m<=4&&!navigator.webdriver};
SHL.autoLite=function(){let v=null;try{v=localStorage.getItem("se_lite")}catch(e){}if(v!=null||!SHL.weak())return false;
  SHL.setLite(true);try{localStorage.setItem("se_lite_auto","1")}catch(e){}
  setTimeout(()=>{try{typeof toast==="function"&&toast("🪶 यह फोन हल्का है — हल्का मोड अपने-आप चालू (👤 → 📱 फोन की सेहत से बंद कर सकते हैं)")}catch(e){}},4000);return true};
SHL.setLite(SHL.lite());SHL.autoLite();
/* ---------- जानकारी ---------- */
SHL.info=async function(){const o={native:false};
  if(has("deviceHealth")){try{Object.assign(o,await P().deviceHealth(),{native:true})}catch(e){}}
  try{if(navigator.storage&&navigator.storage.estimate){const e=await navigator.storage.estimate();o.webUsed=e.usage;o.webQuota=e.quota}}catch(e){}
  try{if(!o.ramTotal&&navigator.deviceMemory)o.ramTotalGB=navigator.deviceMemory}catch(e){}
  try{const c=navigator.connection;if(c)o.net=(c.effectiveType||"")+(c.downlink?" · "+c.downlink+" Mbps":"")}catch(e){}
  o.online=navigator.onLine!==false;o.cores=o.cores||navigator.hardwareConcurrency||null;
  try{let n=0;for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);n+=(k.length+(localStorage.getItem(k)||"").length)*2}o.ls=n}catch(e){}
  try{o.outbox=typeof outbox==="function"?outbox().length:0}catch(e){o.outbox=0}
  o.warn=[];if(o.ramTotal&&o.ramFree/o.ramTotal<0.15)o.warn.push("RAM बहुत कम खाली ("+MB(o.ramFree)+")");if(o.ramLow)o.warn.push("फोन ने 'RAM कम' बताया");
  if(o.diskTotal&&o.diskFree<1073741824)o.warn.push("फोन में जगह 1 GB से कम ("+MB(o.diskFree)+")");if(o.cache>150*1048576)o.warn.push("ऐप का कैश "+MB(o.cache));
  if(o.powerSave)o.warn.push("बैटरी-बचत चालू — ऐप धीमा/सूचना देर से");SHL.last=o;return o};
/* ---------- 🧹 ऐप का कैश (सच में) ---------- */
SHL.webClean=async function(){const r={sw:0,mem:0,ls:[]};
  /* ऑफ़लाइन कैश तभी मिटाओ जब नेट हो — वरना बिना नेट ऐप न खुले */
  try{if(navigator.onLine!==false&&window.caches&&caches.keys){const K=await caches.keys();for(const k of K){if(/^se-pvault/.test(k))continue;/* 🖼️ 17-12: फोटो-तिजोरी कभी नहीं मिटे */if(await caches.delete(k))r.sw++}}}catch(e){}
  try{if(window.SRR){SRR.C={};SRR.res=null}if(window.SCH)SCH._c={};if(window.SRP){SRP._c={};SRP.D={};SRP.X.res=null}if(window.SG)SG._rc=null;if(window.SQ)SQ.res=null;r.mem=1}catch(e){}
  try{SHL.SAFE.forEach(k=>{if(localStorage.getItem(k)!=null&&!SHL.KEEP.test(k)){localStorage.removeItem(k);r.ls.push(k)}})}catch(e){}
  return r};
SHL.clean=async function(){const before=await SHL.info();let nat=null;
  if(has("clearCache")){try{nat=await P().clearCache()}catch(e){nat={err:String(e&&e.message||e)}}}
  const web=await SHL.webClean();const after=await SHL.info();
  const freed=(nat&&nat.freed>0?nat.freed:0)+Math.max(0,(before.webUsed||0)-(after.webUsed||0));
  SHL.lastClean={ts:Date.now(),nat,web,freed,before:nat&&nat.before!=null?nat.before:before.cache,after:nat&&nat.after!=null?nat.after:after.cache};
  try{localStorage.setItem("se_clean",JSON.stringify({ts:Date.now(),freed}))}catch(e){}
  try{if(window.SEW&&SEW.crumb)SEW.crumb("health","कैश साफ़ "+MB(freed))}catch(e){}
  return SHL.lastClean};
/* 🧹 09-12 (विक्रम जी: "फोन का फालतू कचरा अपने-आप साफ़ होता रहे") — दिन में एक बार, ऐप खुलने के 3 मिनट बाद, बिल खाली हो तब:
   ऐप का कैश 120 MB+ हो तो सिर्फ़ APK clearCache (WebView का HTTP कैश) — ऑफ़लाइन कैश/outbox/लॉगिन/बिल कभी नहीं */
SHL.AUTO_MB=120;
SHL.autoClean=async function(force){try{const last=+((JSON.parse(localStorage.getItem("se_clean")||"{}")).ts||0);if(!force&&Date.now()-last<20*3600e3)return null;
    if(typeof S!=="undefined"&&((S.cart||[]).length||S.saving))return null;if(!has("clearCache"))return null;
    const o=await SHL.info();if(!force&&!(o.cache>SHL.AUTO_MB*1048576))return null;
    const r=await P().clearCache();try{localStorage.setItem("se_clean",JSON.stringify({ts:Date.now(),freed:r&&r.freed||0,auto:1}))}catch(e){}
    try{if(window.SEW&&SEW.crumb)SEW.crumb("health","अपने-आप कैश साफ़ "+MB(r&&r.freed||0))}catch(e){}return r}catch(e){return null}};
setTimeout(()=>SHL.autoClean(),3*60000);setInterval(()=>SHL.autoClean(),2*3600e3);
/* ⏻ का अक्षर कई फोन के फ़ॉन्ट में नहीं (☒ दिखता था, 06-12) — इसलिए अपना SVG निशान */
const PWR='<svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true" style="vertical-align:-.12em"><path d="M12 3v8"/><path d="M6.4 6.6a8 8 0 1 0 11.2 0"/></svg>';
/* ---------- 📂 Google Files / 🔄 / पावर / 🔌 ---------- */
SHL.cleaner=async function(){if(has("openCleaner")){try{const r=await P().openCleaner({});
      T(r.how==="files-clean"||r.how==="files"?"📂 Google Files खुला — 'साफ़ करें / Clean' दबाएँ":r.how==="manage"?"📂 फोन का 'जगह खाली करें' खुला":"⚙️ फोन का Storage खुला — 'Free up space' दबाएँ");return r}catch(e){}}
  SHL.help("files");return null};
SHL.restart=async function(){try{if(typeof flushOutbox==="function")await Promise.race([flushOutbox(),new Promise(r=>setTimeout(r,2500))])}catch(e){}
  try{if(typeof syncTab==="function")syncTab()}catch(e){}
  if(has("restartApp")){try{await P().restartApp();return true}catch(e){}}
  location.reload();return false};
SHL.power=async function(){if(has("powerMenu")){try{const r=await P().powerMenu();if(r&&r.ok)return true;SHL.help("a11y");return false}catch(e){}}SHL.help("power");return false};
SHL.net=async function(){try{if(typeof S!=="undefined"&&S.db&&S.db.disableNetwork){await S.db.disableNetwork();await new Promise(r=>setTimeout(r,600));await S.db.enableNetwork()}}catch(e){}
  try{if(typeof flushOutbox==="function")flushOutbox()}catch(e){}try{if(typeof netbar==="function")netbar()}catch(e){}T(navigator.onLine===false?"📴 फोन में नेट नहीं — वाई-फ़ाई/डेटा चालू करें":"🔌 नेट दोबारा जोड़ा — बाकी बिल भेजे जा रहे हैं");return true};
const HELP={
  files:["📂 पूरे फोन का कचरा साफ़","Play Store से <b>Files by Google</b> (मुफ़्त) डालें → खोलें → नीचे <b>साफ़ करें / Clean</b> → 'कचरा फ़ाइलें / Junk files' पर <b>साफ़ करें</b>।","यह ऐप पुराने ऐप (APK) में यह बटन सीधा नहीं खोल पाता — नया APK डालें।"],
  a11y:["📱 फोन रीस्टार्ट — एक बार की अनुमति","अभी सुलभता (Accessibility) की सेटिंग खुली है →<br>1) <b>डाउनलोड किए गए ऐप / Installed apps</b> में <b>177 MH — फोन रीस्टार्ट बटन</b> →<br>2) चालू करें → 'अनुमति दें'।<br>फिर वापस आकर <b>फोन रीस्टार्ट</b> दोबारा दबाएँ — पावर-मेन्यू खुलेगा, <b>Restart</b> दबाएँ।",
    "⚠ Android 13+ में 'प्रतिबंधित सेटिंग / Restricted setting' लिखा आए तो: फोन की सेटिंग → ऐप → <b>177 MH</b> → ऊपर ⋮ → <b>प्रतिबंधित सेटिंग की अनुमति दें</b> → फिर ऊपर वाला तरीका। यह सेवा स्क्रीन का कुछ भी पढ़ती/भेजती नहीं — सिर्फ़ पावर-मेन्यू खोलती है।"],
  power:["📱 फोन रीस्टार्ट","फोन का <b>पावर बटन</b> 2-3 सेकंड दबाए रखें → <b>Restart / रीस्टार्ट</b>।","नया APK डालने पर यह बटन सीधे पावर-मेन्यू खोलेगा।"]};
SHL.help=function(k){const h=HELP[k];if(!h)return;const b=document.getElementById("shlHelp");if(b){b.innerHTML=`<b>${h[0]}</b><p>${h[1]}</p><small>${h[2]}</small>`;b.hidden=false;b.scrollIntoView({block:"nearest"})}else T(h[0]+" — "+h[1].replace(/<[^>]+>/g,""))};
/* ---------- शीट ---------- */
const ring=(pct,lbl,val,sub,bad)=>{const p=Math.max(0,Math.min(100,pct==null?0:pct)),r=26,c=2*Math.PI*r,col=bad?"#dc2626":p>70?"#16a34a":p>35?"#eab308":"#f97316";
  return `<div class="shl-g"><svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true"><circle cx="32" cy="32" r="${r}" fill="none" stroke="var(--line,#e5e7eb)" stroke-width="7"/>
    <circle cx="32" cy="32" r="${r}" fill="none" stroke="${col}" stroke-width="7" stroke-linecap="round" stroke-dasharray="${(c*p/100).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 32 32)"/>
    <text x="32" y="36" text-anchor="middle" font-size="14" font-weight="800" fill="currentColor">${pct==null?"—":Math.round(p)+"%"}</text></svg><b>${E(lbl)}</b><span>${E(val)}</span>${sub?`<small>${E(sub)}</small>`:""}</div>`};
SHL.bodyHTML=function(o){o=o||SHL.last||{};const lc=SHL.lastClean;
  const ram=o.ramTotal?Math.round(o.ramFree/o.ramTotal*100):null,disk=o.diskTotal?Math.round(o.diskFree/o.diskTotal*100):null;
  const pv=window.SPV&&SPV.stat?SPV.stat():null;/* 🖼️ 17-12 फोटो-तिजोरी */
  return `${pv&&pv.want?`<div class="note" style="margin:0 0 6px">🖼️ फोटो फ़ोन में: <b>${pv.have}/${pv.want}</b>${pv.have<pv.want?" · बाकी नेट पर अपने-आप आएँगी":" · सब पक्की ✓"}</div>`:""}${o.warn&&o.warn.length?`<div class="shl-w">⚠ फोन धीमा हो सकता है: ${o.warn.map(E).join(" · ")} — नीचे <b>🧹</b> और <b>📂</b> दबाएँ</div>`:`<div class="shl-ok">✅ फोन ठीक लग रहा है${o.native?"":" (पूरी जानकारी नए APK में)"}</div>`}
    <div class="shl-gs">${ring(ram,"RAM खाली",o.ramTotal?MB(o.ramFree)+" / "+MB(o.ramTotal):o.ramTotalGB?"कुल ~"+o.ramTotalGB+" GB":"—",o.lowRamDevice?"कम-RAM फोन":"",o.ramLow||(ram!=null&&ram<15))}
      ${ring(disk,"जगह खाली",o.diskTotal?MB(o.diskFree)+" / "+MB(o.diskTotal):"—","",o.diskTotal&&o.diskFree<1073741824)}
      ${ring(o.cache!=null?Math.max(0,100-Math.min(100,o.cache/(300*1048576)*100)):null,"ऐप का कैश",o.cache!=null?MB(o.cache):o.webUsed!=null?MB(o.webUsed):"—",o.battery!=null?"🔋 "+o.battery+"%"+(o.powerSave?" · बचत चालू":""):"",o.cache>150*1048576)}</div>
    ${lc?`<div class="shl-done">✓ साफ़ हुआ: <b>${MB(lc.freed)}</b>${lc.before!=null?` (ऐप कैश ${MB(lc.before)} → ${MB(lc.after)})`:""}${lc.web&&lc.web.sw?` · ${lc.web.sw} पुराने ऑफ़लाइन कैश`:""}</div>`:""}
    <div class="shl-acts">
      <button type="button" class="shl-a" data-shl="clean"><i>🧹</i><b>ऐप का कैश साफ़</b><small>बिल/लॉगिन सुरक्षित</small></button>
      <button type="button" class="shl-a" data-shl="files"><i>📂</i><b>पूरे फोन का कचरा</b><small>${o.files===false?"Files by Google डालें":"Google Files से"}</small></button>
      <button type="button" class="shl-a" data-shl="restart"><i>🔄</i><b>ऐप दोबारा शुरू</b><small>अटके तो</small></button>
      <button type="button" class="shl-a" data-shl="power"><i>${PWR}</i><b>फोन रीस्टार्ट</b><small>${o.a11y?"पावर-मेन्यू":"एक बार अनुमति"}</small></button>
      <button type="button" class="shl-a" data-shl="net"><i>🔌</i><b>नेट दोबारा जोड़ें</b><small>${o.online===false?"📴 नेट नहीं":E(o.net||"ऑनलाइन")}${o.outbox?" · "+o.outbox+" बिल बाकी":""}</small></button>
      <button type="button" class="shl-a${SHL.lite()?" on":""}" data-shl="lite" aria-pressed="${SHL.lite()}"><i>🪶</i><b>हल्का मोड</b><small>${SHL.lite()?"चालू — तेज़":"सस्ते फोन के लिए"}</small></button>
      ${window.SE&&SE.setHiNm?`<button type="button" class="shl-a shl-wide${SE.hiNm()?" on":""}" data-shl="hinm" aria-pressed="${SE.hiNm()}"><i>अ</i><b>सामान के नाम हिंदी में</b><small>${SE.hiNm()?"चालू — सिर्फ़ इस फ़ोन में · दबाएँ = अंग्रेज़ी":"सिर्फ़ इस फ़ोन में (छपा बिल वैसा ही)"}</small></button>`:""}
      ${window.SPL&&SPL.setPrem?`<button type="button" class="shl-a shl-wide${SPL.prem()?"":" on"}" data-shl="prem" aria-pressed="${!SPL.prem()}"><i>🎨</i><b>पुराना रूप</b><small>${SPL.prem()?"अभी नया प्रीमियम रूप — दबाएँ = पुराना":"चालू — दबाएँ = नया रूप"}</small></button>`:""}
    </div>
    <div class="shl-help" id="shlHelp" hidden></div>
    <p class="note" style="margin:6px 0 0">${E(o.model||"")}${o.sdk?" · Android SDK "+o.sdk:""}${o.cores?" · "+o.cores+" कोर":""} · फोन-याद ${MB(o.ls)} · हफ़्ते में एक बार 🧹 + 📂 और रोज़ रात फोन रीस्टार्ट = सस्ता फोन भी तेज़।</p>`};
SHL.open=async function(){const sh=document.getElementById("sheet");if(!sh)return;
  sh.innerHTML=`<div class="scrim" data-close><div class="sheet shl" role="dialog" aria-label="फोन की सेहत"><div class="grab"></div>
    <div class="sh-head"><div><h3>📱 फोन की सेहत</h3><span class="note">धीमा लगे तो यहीं से ठीक करें</span></div><button class="x" data-close aria-label="बंद करें">✕</button></div>
    <div id="shlBody"><p class="note">⏳ फोन की जाँच…</p></div></div></div>`;
  const o=await SHL.info();const b=document.getElementById("shlBody");if(b)b.innerHTML=SHL.bodyHTML(o)+(window.SAK&&S.isOwner?`<div class="card2" style="margin-top:10px"><h3>📲 सब फ़ोन के संस्करण</h3>${SAK.phonesHTML()}</div>`:"")};
const redraw=async()=>{const b=document.getElementById("shlBody"),w=document.getElementById("shlWhoBody");if(!b&&!w)return;const o=await SHL.info();if(b)b.innerHTML=SHL.bodyHTML(o);if(w)w.innerHTML=SHL.whoBodyHTML(o)};
SHL.redraw=redraw;
document.addEventListener("click",async e=>{const b=e.target.closest("[data-shl]");if(!b)return;e.preventDefault();const k=b.dataset.shl;
  if(k==="open"){SHL.open();return}
  b.disabled=true;const sm=b.querySelector("small"),old=sm?sm.textContent:"";if(sm)sm.textContent="⏳ …";
  try{if(k==="clean"){const r=await SHL.clean();T("🧹 साफ़ — "+MB(r.freed)+" खाली हुआ");await redraw();return}
    if(k==="files"){await SHL.cleaner()}else if(k==="restart"){T("🔄 ऐप दोबारा शुरू हो रहा है…");await SHL.restart();return}
    else if(k==="power"){await SHL.power()}else if(k==="net"){await SHL.net();await redraw();return}
    else if(k==="lite"){SHL.setLite(!SHL.lite());T(SHL.lite()?"🪶 हल्का मोड चालू":"हल्का मोड बंद");await redraw();return}
    else if(k==="hinm"&&window.SE&&SE.setHiNm){SE.setHiNm(!SE.hiNm());T(SE.hiNm()?"अ इस फ़ोन में सामान के नाम हिंदी में":"सामान के नाम अंग्रेज़ी में");try{typeof renderBill==="function"&&renderBill()}catch(e){}await redraw();return}
    else if(k==="prem"&&window.SPL){SPL.setPrem(!SPL.prem());T(SPL.prem()?"🎨 नया प्रीमियम रूप चालू":"🎨 पुराना रूप चालू");await redraw();return}}
  finally{if(b.isConnected){b.disabled=false;if(sm&&sm.textContent==="⏳ …")sm.textContent=old}}});
/* 👤 नाम वाली शीट में सीधा (06-12 शाम, विक्रम जी: "साथी के लिए सेटिंग नहीं खुलती — नाम वाले बटन में ही फोन की सेहत ग्राफ़िक्स के साथ, वहीं से सब काम, लाइव दिखे")
   मालिक और हर साथी — गोले (RAM · जगह · कैश) हर 4 सेकंड ताज़ा जब तक शीट खुली, नीचे 6 बटन; पूरा पन्ना = "पूरा देखें ›" */
SHL.whoBodyHTML=function(o){o=o||SHL.last||{};const ram=o.ramTotal?Math.round(o.ramFree/o.ramTotal*100):null,disk=o.diskTotal?Math.round(o.diskFree/o.diskTotal*100):null,lc=SHL.lastClean;
  const bad=o.warn&&o.warn.length;
  return `<div class="shl-wh${bad?" bad":""}"><b>📱 फोन की सेहत</b><span>${bad?"⚠ "+E(o.warn[0]):o.ramTotal||o.diskTotal?"✅ ठीक":"⏳ जाँच…"}</span><button type="button" class="lnk" data-shl="open">पूरा देखें ›</button></div>
    <div class="shl-gs sm">${ring(ram,"RAM खाली",o.ramTotal?MB(o.ramFree):o.ramTotalGB?"~"+o.ramTotalGB+" GB":"—","",o.ramLow||(ram!=null&&ram<15))}
      ${ring(disk,"जगह खाली",o.diskTotal?MB(o.diskFree):"—","",o.diskTotal&&o.diskFree<1073741824)}
      ${ring(o.cache!=null?Math.max(0,100-Math.min(100,o.cache/(300*1048576)*100)):null,"ऐप कैश",o.cache!=null?MB(o.cache):o.webUsed!=null?MB(o.webUsed):"—",o.battery!=null?"🔋 "+o.battery+"%":"",o.cache>150*1048576)}</div>
    ${lc&&Date.now()-lc.ts<600000?`<div class="shl-done">✓ अभी साफ़ हुआ: <b>${MB(lc.freed)}</b></div>`:""}
    <div class="shl-mini">
      <button type="button" data-shl="clean"><i>🧹</i><small>कैश साफ़</small></button><button type="button" data-shl="files"><i>📂</i><small>फोन का कचरा</small></button>
      <button type="button" data-shl="restart"><i>🔄</i><small>ऐप दोबारा</small></button><button type="button" data-shl="power"><i>${PWR}</i><small>फोन रीस्टार्ट</small></button>
      <button type="button" data-shl="net"><i>🔌</i><small>${o.online===false?"📴 नेट नहीं":"नेट दोबारा"}${o.outbox?" · "+o.outbox:""}</small></button>
      <button type="button" data-shl="lite" aria-pressed="${SHL.lite()}" class="${SHL.lite()?"on":""}"><i>🪶</i><small>हल्का ${SHL.lite()?"चालू":"मोड"}</small></button></div>
    <div class="shl-help" id="shlHelp" hidden></div>`};
SHL.whoBoxHTML=function(){setTimeout(SHL.whoLive,0);return `<div class="shl-who" id="shlWho"><div id="shlWhoBody">${SHL.whoBodyHTML(SHL.last)}</div></div>`};
SHL.whoLive=async function(){clearInterval(SHL._wt);const tick=async()=>{const w=document.getElementById("shlWhoBody");if(!w){clearInterval(SHL._wt);return}
    if(w.querySelector("button:disabled")||!document.getElementById("shlHelp")?.hidden)return;/* बटन चल रहा या मदद खुली हो तो नहीं छेड़ो */
    try{const o=await SHL.info();const w2=document.getElementById("shlWhoBody");if(w2&&!w2.querySelector("button:disabled")&&document.getElementById("shlHelp")?.hidden!==false)w2.innerHTML=SHL.whoBodyHTML(o)}catch(e){}};
  await tick();SHL._wt=setInterval(tick,4000)};
SHL.whoBtnHTML=()=>`<button class="big ghost" data-shl="open">📱 फोन की सेहत — कैश साफ़ · रीस्टार्ट${SHL.last&&SHL.last.warn&&SHL.last.warn.length?" ⚠":""}</button>`;
/* दिन में एक बार चुपचाप जाँच — फोन बहुत भरा/धीमा हो तो एक बार बताओ */
setTimeout(async()=>{try{const d=new Date().toISOString().slice(0,10);if(localStorage.getItem("se_hchk")===d)return;localStorage.setItem("se_hchk",d);
  const o=await SHL.info();if(o.warn.length)T("📱 फोन धीमा हो सकता है ("+o.warn[0]+") — ☰ → 📱 फोन की सेहत")}catch(e){}},25000);
/* हल्का मोड में चार्ट सिर्फ़ दबाने पर */
if(window.SRP&&SRP.mount){const m=SRP.mount;SRP.mount=function(){if(!SHL.lite())return m.apply(this,arguments);
  document.querySelectorAll("#p-report [data-srpch]:not([data-shlok])").forEach(el=>{el.dataset.shlok=1;el.style.height="auto";el.innerHTML='<button type="button" class="chip" data-shlch>📈 चार्ट देखें (हल्का मोड)</button>'})}
  document.addEventListener("click",e=>{const b=e.target.closest("[data-shlch]");if(!b)return;const el=b.closest("[data-srpch]");const c=SRP._ch[el.dataset.srpch];el.style.height=(c&&c.h||220)+"px";el.innerHTML="";delete el.dataset.shlok;el.removeAttribute("data-shlok");
    const lite=SHL.lite;SHL.lite=()=>false;try{m()}finally{SHL.lite=lite}})}
const css=document.createElement("style");css.textContent=`
.shl-who{margin:8px 0 10px;padding:10px;border-radius:18px;background:var(--surface2,#f2f2f5);border:1px solid var(--line,#e5e7eb)}
.shl-wh{display:flex;align-items:center;gap:8px;margin:0 0 6px}.shl-wh b{font-size:15px;flex:none}.shl-wh span{flex:1;min-width:0;font-size:12px;font-weight:700;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.shl-wh.bad span{color:#dc2626}.shl-wh .lnk{flex:none;font-size:12.5px;min-height:32px}
.shl-gs.sm{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:0 0 8px}.shl-gs.sm .shl-g{background:var(--surface,#fff);padding:6px 2px}.shl-gs.sm svg{width:54px;height:54px}
.shl-mini{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
.shl-mini button{display:grid;justify-items:center;gap:2px;min-height:58px;border:1.5px solid var(--line);background:var(--surface,#fff);color:var(--ink);border-radius:14px;padding:6px 2px;cursor:pointer}
.shl-mini button i{font-style:normal;font-size:21px;line-height:1.1}.shl-mini button small{font-size:11.5px;font-weight:800;line-height:1.15;text-align:center}
.shl-mini button.on{border-color:var(--leaf,#16a34a);background:var(--leaf-bg,#e7f5ec)}.shl-mini button:disabled{opacity:.6}.shl-mini button:active{transform:scale(.96)}
.shl .shl-gs{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:6px 0 10px}
.shl-g{display:grid;justify-items:center;text-align:center;gap:1px;padding:8px 4px;border-radius:16px;background:var(--surface2,#f2f2f5);color:var(--ink)}
.shl-g b{font-size:12.5px}.shl-g span{font-size:11.5px;font-weight:700;color:var(--muted)}.shl-g small{font-size:10.5px;color:var(--muted)}
.shl-acts{display:grid;grid-template-columns:1fr 1fr;gap:8px}.shl-acts .shl-wide{grid-column:1/-1}
.shl-a{display:grid;grid-template-columns:40px 1fr;grid-template-rows:auto auto;column-gap:8px;align-items:center;text-align:left;border:1.5px solid var(--line);background:var(--surface);color:var(--ink);border-radius:16px;padding:10px;min-height:64px;cursor:pointer}
.shl-a i{grid-row:1/3;font-style:normal;font-size:24px;width:40px;height:40px;border-radius:12px;display:grid;place-items:center;background:var(--accent-bg,#fff1e6)}
.shl-a b{font-size:14px;line-height:1.2}.shl-a small{font-size:11.5px;color:var(--muted);line-height:1.2}.shl-a.on{border-color:var(--leaf,#16a34a);background:var(--leaf-bg,#e7f5ec)}
.shl-a:disabled{opacity:.6}.shl-a:active{transform:scale(.97)}
.shl-w{margin:2px 0 8px;padding:9px 11px;border-radius:14px;background:#fef2f2;color:#991b1b;font-size:13.5px;line-height:1.4;border:1.5px solid #fca5a5}
.shl-ok{margin:2px 0 8px;padding:8px 11px;border-radius:14px;background:var(--leaf-bg,#e7f5ec);color:var(--ink);font-size:13.5px;font-weight:700}
.shl-done{margin:0 0 8px;padding:8px 11px;border-radius:14px;background:var(--leaf-bg,#e7f5ec);color:var(--ink);font-size:13.5px}
.shl-help{margin:10px 0 0;padding:10px 12px;border-radius:14px;background:var(--surface2,#f2f2f5);color:var(--ink);font-size:13.5px;line-height:1.5}.shl-help p{margin:4px 0}.shl-help small{color:var(--muted)}
html[data-theme="dark"] .shl-w{background:#3b1111;color:#fecaca;border-color:#7f1d1d}
@media (prefers-color-scheme:dark){html:not([data-theme="light"]) .shl-w{background:#3b1111;color:#fecaca;border-color:#7f1d1d}}
/* 🪶 हल्का मोड — सस्ता फोन */
html.se-lite *,html.se-lite *::before,html.se-lite *::after{animation:none!important;transition:none!important;scroll-behavior:auto!important}
html.se-lite body *{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}
html.se-lite body .card,html.se-lite body .card2,html.se-lite body .srp-c,html.se-lite body .sheet{box-shadow:none!important}
html.se-lite .confetti{display:none!important}
/* 12-12: हर टाइल के पीछे धुंधली फोटो (blur) सस्ते फोन पर स्क्रॉल भारी करती है — हल्के मोड में सादी हल्की भराई */
html.se-lite body #grid .card .tile .phbg,html.se-lite body .dp-sh .dp-b .dp-bl{filter:none!important;opacity:.14!important;transform:none!important}`;
document.head.appendChild(css);
})();
