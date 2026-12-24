/* 🖨️ रुकी पर्ची (24-12-2026, विक्रम जी: "प्रिंटर वगैरह बिल्कुल स्मूथली काम करे … बिलिंग रुकनी नहीं चाहिए") — window.SPQ
   जड़ (भैरव, 19-12 शाम से): प्रिंटर जुड़ ही नहीं रहा था; हर बिल पर 106 से. का इंतज़ार, पीछे वाले बिलों की पर्ची भी अटकी, और संदेश ग़लत
   ("दूसरे फ़ोन से जुड़ा है")। अब:
   • अभी-अभी छपा था और अब नहीं जुड़ रहा = शायद दूसरा फ़ोन → पहले जैसा 90 से. तक अपने-आप कोशिश
   • लंबे समय से कुछ नहीं छपा = प्रिंटर बंद/दूर → 20 से. ही; एक बार नाकाम हो चुका = अगली पर्ची पर कोई इंतज़ार नहीं
   • जो पर्ची नहीं छपी वह "🖨️ रुकी पर्ची" में (कुछ नहीं खोता) — कोने में छोटा गोला, दबाओ → साफ़ 3 कदम, एक-एक या सब छापो
   • कोई पर्ची दो बार अपने-आप नहीं छपती: रुकी पर्ची सिर्फ़ बटन से; आधी छपी हो सकती है तो वही लिखा दिखे
   • पुराना APK (हर बिल पर प्रिंटर दोबारा जोड़ता है, 7–9 से.) → दिन में ज़्यादा से ज़्यादा 2 बार छोटी सलाह "नया ऐप डालें"
   ⛔ बिलिंग कभी नहीं रुकती: यह सब छपाई के बाद की बातें हैं। जाँच tests/prnq.py, tests/prnkeep.py */
(function(){
"use strict";
if(window.SPQ)return;
const KEY="se_prnq",EK="se_prnErr",LS=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v)}catch(e){return null}};
const J=(k,d)=>{try{const x=JSON.parse(LS(k)||"null");return x==null?d:x}catch(e){return d}};
const E=s=>typeof esc==="function"?esc(s):String(s==null?"":s),say=m=>{try{toast(m)}catch(e){}};
const TM=t=>{try{return new Date(t).toLocaleTimeString("hi-IN",{hour:"2-digit",minute:"2-digit"})}catch(e){return ""}};
const SPQ=window.SPQ={streak:0,HOURS:36,RECENT:30*60e3,SHORT:20e3,SLOW:6000};
SPQ.lastOk=()=>{const x=J("se_prnLast",null);return x&&x.r==="bill"?+x.ts||0:0};
{const e=J(EK,null);if(e&&+e.ts>SPQ.lastOk()&&Date.now()-e.ts<12*36e5)SPQ.streak=+e.n||0}/* ऐप दोबारा खुला — पिछली हालत याद */
SPQ.list=()=>{const c=Date.now()-SPQ.HOURS*36e5;return J(KEY,[]).filter(x=>x&&x.no&&x.ts>c)};
const save=L=>{LS(KEY,JSON.stringify(L.slice(-80)));SPQ.chip()};
/* ---------- कितना रुकें, क्या कहें ---------- */
SPQ.recent=()=>Date.now()-SPQ.lastOk()<SPQ.RECENT;
SPQ.wait=()=>SPQ.streak>0?0:SPQ.recent()?SE.PRN_WAIT:Math.min(SE.PRN_WAIT,SPQ.SHORT);
SPQ.waitMsg=()=>SPQ.recent()?"प्रिंटर दूसरे फ़ोन से जुड़ा है, छप रहा है…":"🖨️ प्रिंटर नहीं जुड़ रहा — कोशिश जारी, आप अगला बिल बनाएँ";
SPQ.ok=function(res,ms){const was=SPQ.streak;SPQ.streak=0;LS(EK,null);if(was&&SPQ.list().length)say("✓ प्रिंटर चालू — "+SPQ.list().length+" रुकी पर्ची नीचे 🖨️ से छापें");SPQ.chip();SPQ.tip(res,ms)};
SPQ.fail=function(e){const c=String(e&&e.code||""),m=String(e&&(e.msg||e.message)||c||e||"").slice(0,90);if(SE.prnNoConn(e)||SE.btRetryable(e))SPQ.streak++;/* "Broken pipe" = जुड़ा था, बीच में टूटा — यह "प्रिंटर बंद" नहीं */LS(EK,JSON.stringify({ts:Date.now(),c,m,n:SPQ.streak}))};
/* ---------- रोककर रखना ---------- */
SPQ.key=b=>(b.date||"")+"|"+b.no;
SPQ.hold=function(b,err,auto){if(!b||!b.no||!(window.SE&&SE.canDirect&&SE.canDirect("bill"))||!(SE.printer&&SE.printer.addr))return false;
  const nc=SE.prnNoConn(err),L=SPQ.list(),k=SPQ.key(b);if(!L.some(x=>x.k===k)){L.push({k,no:b.no,date:b.date||"",ts:Date.now(),bts:+b.ts||0,total:+b.total||0,by:b.byName||"",nm:b.partyName&&b.partyName!=="VIP ग्राहक"?String(b.partyName).slice(0,30):"",half:nc?0:1});save(L)}
  if(SPQ.streak<=1||!auto)say("🖨️ पर्ची "+b.no+" रुकी — "+(nc?"प्रिंटर नहीं जुड़ा":"छपाई बीच में टूटी")+" · बिल सेव है, बिलिंग चालू रखें");
  SPQ.chip();return true};
SPQ.done=function(b){if(!b||!b.no)return;const k=SPQ.key(b),L=SPQ.list();if(L.some(x=>x.k===k))save(L.filter(x=>x.k!==k))};
SPQ.drop=k=>save(SPQ.list().filter(x=>x.k!==k));
SPQ.find=async function(x){let b=((typeof S!=="undefined"&&S.dayBills)||[]).find(y=>y.no===x.no&&(!x.date||y.date===x.date));if(b)return b;
  try{const o=typeof outbox==="function"?outbox().find(y=>y.bill&&y.bill.no===x.no):null;if(o)return o.bill}catch(e){}
  try{const g=await S.db.doc("days/"+x.date+"/bills/"+x.no).get();if(g.exists)return g.data()}catch(e){}return null};
/* छापो: एक या सब (एक के बाद एक; पहली नाकामी पर रुको) */
SPQ.print=async function(k){if(SPQ._on)return 0;SPQ._on=1;let n=0;const L=SPQ.list().filter(x=>!k||x.k===k);
  try{SPQ.streak=0;for(const x of L){const b=await SPQ.find(x);if(!b){SPQ.drop(x.k);continue}SPQ.msg("⏳ "+x.no+" छप रही है…");SE._prnLast={};await printBill(b,false);if(SPQ.list().some(y=>y.k===x.k)){SPQ.msg("❌ नहीं छपी — ऊपर के 3 कदम देखें");break}n++}
    if(n)SPQ.msg("✓ "+n+" पर्ची छपी")}finally{SPQ._on=0;SPQ.redraw()}return n};
/* ---------- कोने का छोटा गोला (ट्रे खुली हो या खोज चालू हो तो नहीं) ---------- */
SPQ.chip=function(){try{let c=document.getElementById("spqChip");const n=SPQ.list().length,on=n>0&&typeof S!=="undefined"&&S.tab==="bill"&&!(S.cart||[]).length&&!String(S.q||"").trim();
  if(!on){if(c)c.remove();return}
  if(!c){c=document.createElement("button");c.id="spqChip";c.type="button";c.onclick=()=>SPQ.sheet();document.body.appendChild(c)}
  c.innerHTML="🖨️ <b>"+n+"</b>";c.className=SPQ.streak?"bad":"";c.setAttribute("aria-label",n+" पर्ची रुकी — दबाकर छापें")}catch(e){}};
SPQ.msg=m=>{const e=document.getElementById("spqMsg");if(e)e.textContent=m;else say(m)};
SPQ.body=function(){const L=SPQ.list().slice().reverse(),dn=SPQ.streak>0,e=J(EK,null);
  return `${dn?`<ol class="spq-st"><li><b>प्रिंटर चालू है?</b> बटन दबाकर देखें — बत्ती जले, बैटरी चार्ज हो, काग़ज़ लगा हो</li><li><b>फ़ोन का Bluetooth चालू है?</b> ऊपर की पट्टी नीचे खींचें → Bluetooth नीला हो; न चले तो एक बार बंद करके चालू करें</li><li><b>सही प्रिंटर चुना है?</b> <button type="button" class="lnk" data-spq="pick">🖨️ प्रिंटर चुनें</button></li></ol>`:`<p class="note" style="margin:0 0 8px">✅ प्रिंटर चल रहा है — जो पर्ची देनी हो वही छापें।</p>`}
  <p id="spqMsg" class="spq-msg" role="status" aria-live="polite">${dn&&e?"आख़िरी कोशिश "+E(TM(e.ts))+" — नहीं जुड़ा":""}</p>
  ${L.length?`<div class="spq-l">${L.map(x=>`<div class="spq-r"><div><b>${E(x.no)}</b> · ₹${E(Math.round(x.total))}${x.nm?" · "+E(x.nm):""}<small>${E(TM(x.bts||x.ts))}${x.by?" · "+E(x.by):""}${x.half?" · ⚠ आधी छपी हो सकती है":""}</small></div><button type="button" class="spq-p" data-spqp="${E(x.k)}">🖨️ छापें</button><button type="button" class="spq-x" data-spqx="${E(x.k)}" aria-label="${E(x.no)} सूची से हटाएँ">✕</button></div>`).join("")}</div>
  <div class="row2" style="margin:10px 0 0">${L.length>1?`<button type="button" class="big" data-spq="all">🖨️ सब ${L.length} छापें</button>`:""}<button type="button" class="big ghost" data-spq="clr">सूची साफ़ करें</button></div>`:`<p class="note">कोई पर्ची रुकी नहीं ✅</p>`}
  <p class="note" style="margin:8px 0 0">बिल सब सेव हैं — यहाँ सिर्फ़ काग़ज़ की पर्ची है। ग्राहक चाहे तो बिल WhatsApp पर भी भेज सकते हैं।</p>`};
SPQ.redraw=()=>{const b=document.getElementById("spqBody");if(b){const m=document.getElementById("spqMsg"),t=m?m.textContent:"";b.innerHTML=SPQ.body();if(t)SPQ.msg(t)}};
SPQ.sheet=function(){const sh=document.getElementById("sheet");if(!sh)return;
  sh.innerHTML=`<div class="scrim" data-close><div class="sheet px" role="dialog" aria-label="रुकी पर्ची"><div class="grab"></div><div class="sh-head"><div><h3>🖨️ रुकी पर्ची</h3><span class="note">जो बिल बना पर काग़ज़ पर नहीं छपा</span></div><button class="x" data-close aria-label="बंद करें">✕</button></div><div id="spqBody">${SPQ.body()}</div></div></div>`;
  sh.oninput=null;sh.onchange=null;sh.onclick=e=>{if(e.target.matches("[data-close]")){closeSheet();return}
    const p=e.target.closest("[data-spqp]");if(p){SPQ.print(p.dataset.spqp);return}const x=e.target.closest("[data-spqx]");if(x){SPQ.drop(x.dataset.spqx);SPQ.redraw();return}
    const a=e.target.closest("[data-spq]");if(!a)return;const k=a.dataset.spq;if(k==="all")SPQ.print();
    else if(k==="clr"){if(a.dataset.sure!=="1"){a.dataset.sure="1";a.textContent="पक्का? फिर दबाएँ";return}save([]);SPQ.redraw()}
    else if(k==="pick"){try{closeSheet();SRc.prnSheet()}catch(e){}}}};
/* ---------- पुराना APK = हर बिल पर दोबारा जुड़ना → छोटी सलाह, दिन में 2 बार, बिल के बीच में नहीं ---------- */
SPQ.tip=function(res,ms){try{if(!SE.isNative||!res||typeof res!=="object"||res.reuse!=null||!(ms>SPQ.SLOW)||S.isOwner)return;
  const d=new Date().toISOString().slice(0,10),t=J("se_prnTip",{});if(t.d===d&&(t.n>=2||Date.now()-t.ts<3*36e5))return;LS("se_prnTip",JSON.stringify({d,n:t.d===d?(+t.n||0)+1:1,ts:Date.now()}));
  if(document.getElementById("spqTip"))return;const b=document.createElement("div");b.id="spqTip";b.setAttribute("role","status");
  b.innerHTML=`<span>⏱️ पर्ची ${Math.round(ms/1000)} सेकंड में छपी। <b>नया ऐप</b> डालें तो 2–3 सेकंड।</span><button type="button" data-spqt="get">⬇️ नया ऐप</button><button type="button" data-spqt="x" aria-label="बाद में">✕</button>`;
  b.onclick=e=>{const k=e.target.closest("[data-spqt]");if(!k)return;b.remove();if(k.dataset.spqt==="get")try{SAK.open?SAK.open():SAK.get()}catch(x){}};document.body.appendChild(b);setTimeout(()=>b.remove(),20000)}catch(e){}};
const st=document.createElement("style");st.textContent=`#spqChip{position:fixed;left:8px;bottom:calc(env(safe-area-inset-bottom,0px) + 110px);z-index:59;min-width:44px;min-height:40px;padding:4px 12px;border-radius:20px;background:var(--surface);color:var(--ink);border:1px solid var(--line);font-size:14px;box-shadow:var(--shadow,0 2px 8px rgba(0,0,0,.18))}
#spqChip.bad{border-color:var(--chili);color:var(--chili)}html.spl-q #spqChip,body.sheet-open #spqChip{display:none}
.spq-st{margin:0 0 6px;padding:8px 10px 8px 28px;border-radius:12px;background:var(--chili-bg);font-size:14px;line-height:1.6}.spq-msg{min-height:20px;margin:4px 2px;font-weight:700;font-size:14px;color:var(--muted)}
.spq-l{display:grid;gap:6px;max-height:46vh;overflow:auto}.spq-r{display:flex;align-items:center;gap:8px;padding:8px 10px;border:1px solid var(--line);border-radius:12px;background:var(--surface)}.spq-r>div{flex:1;min-width:0}.spq-r small{display:block;color:var(--muted);font-size:12.5px}
.spq-p{min-height:40px;padding:0 14px;border:0;border-radius:10px;background:var(--ink);color:var(--bg);font-weight:800}.spq-x{min-width:38px;min-height:40px;border:0;background:none;color:var(--muted);font-size:16px}
#spqTip{position:fixed;left:8px;right:8px;bottom:calc(env(safe-area-inset-bottom,0px) + 72px);z-index:61;display:flex;align-items:center;gap:8px;padding:10px 12px;border-radius:14px;background:var(--surface);color:var(--ink);border:1px solid var(--line);box-shadow:var(--shadow,0 4px 16px rgba(0,0,0,.25));font-size:14px}#spqTip span{flex:1}#spqTip button{min-height:38px;border-radius:10px;border:1px solid var(--line);background:var(--bg);color:var(--ink);font-weight:800;padding:0 12px}`;
document.head.appendChild(st);setTimeout(SPQ.chip,3000);setInterval(SPQ.chip,30000);
})();
