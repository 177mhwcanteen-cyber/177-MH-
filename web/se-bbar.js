/* 🧾 SBB — बिलिंग की ऊपर वाली पट्टी + कई ग्राहक एक साथ + भाव-बदलाव सबसे ऊपर (06-12-2026, विक्रम जी)
   "ग्राहक का नाम-नंबर वाली जगह कोई इस्तेमाल नहीं करता — वहाँ जाँच के बटन; नाम-नंबर बिल बनाते समय बिल के ऊपर;
    ज़्यादा लोग आएँ तो साथी घबराता है — स्वाइप से नया बिल, ऊपर सब बिल दिखें; साथी ने भाव बदला तो रिपोर्ट में सबसे ऊपर ग्राफ़िक्स से;
    लंबी रिपोर्ट नहीं — छोटी, पूरा खोलें दबाकर"
   1) पट्टी (#bcust, सिर्फ़ walk): [👤 ग्राहक] [💲 भाव जाँच (गिनती)] [📍 रैक जाँच] — renderBcust की जगह SBB.bcustHTML
      👤 = छोटा पॉपअप (मोबाइल + नाम, 10 अंक पर पुराना ग्राहक खुद भरे) · बिल बनाते समय शीट के ऊपर भी यही दो खाने (SBB.ckBox)
   2) कई ग्राहक: बिलिंग में बाएँ स्वाइप ← = अगला बिल (आख़िरी हो तो नया ग्राहक, 6 तक), दाएँ स्वाइप → = पिछला बिल;
      ऊपर टैब पर "1/3" गिनती, बदलते ही बड़ी पर्ची "🧾 बिल 2 / 3"। स्क्रॉल होने वाली पट्टियों/ट्रे/इनपुट/खुली शीट पर स्वाइप नहीं।
   3) रिपोर्ट: सबसे ऊपर "✏️ भाव बदले" कार्ड (फोटो, पुराना → नया, MRP, छूट%, कौन, कब; खरीद से कम / 20%+ छूट लाल) + R("rates") पूरी सूची
      + हर रिपोर्ट में लंबी सूची/तालिका 420px पर सिमटी, "⬇ पूरा खोलें"।
   जाँच: tests/bbar.py */
(function(){
"use strict";
const SBB=window.SBB={MAXT:6};
const E=s=>typeof esc==="function"?esc(s):String(s==null?"":s);
const RS=v=>typeof rs==="function"?rs(v):"₹"+v;
const n=v=>{const x=parseFloat(v);return isFinite(x)?x:0};
const own=()=>typeof S!=="undefined"&&!!S.isOwner;
/* ---------- 1) ऊपर की पट्टी ---------- */
SBB.bcustHTML=function(){const c=S.cust||{},has=(c.phone||"").length===10||c.name;
  const pc=window.SPC&&SPC.badCount?SPC.badCount():0;
  return `<button type="button" class="sbb-b sbb-cu${has?" on":""}" data-sbbcust aria-label="ग्राहक का नाम और मोबाइल">${has?"⭐ "+E((c.name||c.phone).slice(0,8)):"👤"}</button>
    <button type="button" class="sbb-b" data-spcopen aria-label="भाव जाँच">💲 भाव${pc?` <b>${pc}</b>`:""}</button>
    <button type="button" class="sbb-b" data-sbbrack aria-label="रैक जाँच">📍 रैक</button>`};
const _old=typeof renderBcust==="function"?renderBcust:null;
if(_old){renderBcust=function(){const b=document.getElementById("bcust");if(!b)return;
  if(S.mode!=="walk"||b.contains(document.activeElement)){if(S.mode!=="walk")return _old();return}
  b.className="bcust sbb";b.innerHTML=SBB.bcustHTML()}}
SBB.custPop=function(){const sh=document.getElementById("sheet");if(!sh)return;const c=S.cust||{phone:"",name:""};
  sh.innerHTML=`<div class="qscrim" data-close></div><div class="qpop sbb-pop" style="top:80px" role="dialog" aria-label="ग्राहक">
    <div class="qh"><div class="qn"><b>👤 ग्राहक का नाम / मोबाइल</b><span>ज़रूरी नहीं — ग्राहक कहे तो ही। बिल बनाते समय भी भर सकते हैं।</span></div><button class="x" data-close aria-label="बंद करें">✕</button></div>
    ${SBB.custFields(c)}<button class="big" data-close>✓ ठीक है</button></div>`;
  sh.oninput=null;sh.onchange=null;sh.onkeydown=null;sh.onclick=e=>{if(e.target.closest("[data-close]")){if(typeof closeSheet==="function")closeSheet();else sh.innerHTML="";setTimeout(()=>{try{renderBcust()}catch(x){}},30)}};
  setTimeout(()=>{const i=document.getElementById("sbbPh");if(i)i.focus()},60)};
SBB.custFields=c=>`<div class="sbb-cf"><label>📱<input id="sbbPh" inputmode="tel" autocomplete="off" placeholder="मोबाइल नंबर" value="${E(c.phone||"")}" aria-label="ग्राहक का मोबाइल"></label>
    <label>🙂<input id="sbbNm" autocomplete="off" placeholder="ग्राहक का नाम" value="${E(c.name||"")}" aria-label="ग्राहक का नाम"></label></div>`;
const custIn=e=>{const t=e.target;if(t.id!=="sbbPh"&&t.id!=="sbbNm")return;
  if(t.id==="sbbPh"){S.cust.phone=t.value.replace(/\D/g,"").slice(-10);if(S.cust.phone.length===10){const k=(S.customers||[]).find(x=>x.id===S.cust.phone);if(k&&!S.cust.name){S.cust.name=k.name||"";const nm=document.getElementById("sbbNm");if(nm)nm.value=S.cust.name}}}
  else S.cust.name=t.value.trim();
  try{syncTab();if(typeof renderBillTabsOnly==="function")renderBillTabsOnly()}catch(x){}
  const h=document.querySelector(".sbb-ck small");if(h)h.textContent=S.cust.name||S.cust.phone||"VIP ग्राहक"};
document.addEventListener("input",custIn);
document.addEventListener("keydown",e=>{if(e.key==="Enter"&&(e.target.id==="sbbPh"||e.target.id==="sbbNm")){e.preventDefault();if(e.target.id==="sbbPh"){const nm=document.getElementById("sbbNm");if(nm)nm.focus()}else e.target.blur()}});
/* बिल बनाते समय शीट के ऊपर */
SBB.ckBox=function(){if(S.mode!=="walk")return;const sh=document.querySelector("#sheet .sheet");if(!sh||sh.querySelector(".sbb-ck"))return;const hd=sh.querySelector(".sh-head");
  const d=document.createElement("details");d.className="sbb-ck";if((S.cust.phone||"").length===10||S.cust.name)d.open=false;
  d.innerHTML=`<summary>👤 ग्राहक: <small>${E(S.cust.name||S.cust.phone||"VIP ग्राहक")}</small> <em>नाम/नंबर डालें ›</em></summary>${SBB.custFields(S.cust)}`;
  if(hd)hd.after(d);else sh.prepend(d)};
const wrapCk=()=>{if(!window.SF||!SF.drawCheckout||SF.drawCheckout._sbb)return;const f=SF.drawCheckout;SF.drawCheckout=function(){const r=f.apply(this,arguments);try{SBB.ckBox()}catch(e){}return r};SF.drawCheckout._sbb=1};
wrapCk();setTimeout(wrapCk,0);
/* बिल सेव होते ही (SB.settleSheet — एक दबाव में सेव) उसी बिल के ऊपर नाम/मोबाइल: बिल-doc + ग्राहक खाता (SR.keepPhone) */
SBB.saved=null;
const wrapSt=()=>{if(!window.SB||!SB.settleSheet||SB.settleSheet._sbb)return;const f=SB.settleSheet;SB.settleSheet=function(b){SBB.saved=b||null;const r=f.apply(this,arguments);try{SBB.stBox()}catch(e){}return r};SB.settleSheet._sbb=1};
wrapSt();setTimeout(wrapSt,0);
SBB.stBox=function(){const b=SBB.saved;if(!b||b.mode!=="walk")return;const sh=document.querySelector("#sheet .sheet.sb1");if(!sh||sh.querySelector(".sbb-ck"))return;const hd=sh.querySelector(".sh-head");
  const d=document.createElement("details");d.className="sbb-ck sbb-st";
  d.innerHTML=`<summary>👤 ग्राहक: <small>${E(b.custName||b.custPhone||"VIP ग्राहक")}</small> <em>नाम/नंबर डालें ›</em></summary>${SBB.custFields({phone:b.custPhone||"",name:b.custName||""}).replace('id="sbbPh"','id="sbbPh2"').replace('id="sbbNm"','id="sbbNm2"')}`;
  if(hd)hd.after(d);else sh.prepend(d)};
new MutationObserver(()=>{try{SBB.stBox()}catch(e){}}).observe(document.getElementById("sheet")||document.body,{childList:true});
let stT=null;
document.addEventListener("input",e=>{const t=e.target;if(t.id!=="sbbPh2"&&t.id!=="sbbNm2")return;const b=SBB.saved;if(!b)return;
  if(t.id==="sbbPh2"){const ph=t.value.replace(/\D/g,"").slice(-10);if(ph.length===10&&ph!==b.custPhone){const k=(S.customers||[]).find(x=>x.id===ph);if(k&&!b.custName){b.custName=k.name||"";const nm=document.getElementById("sbbNm2");if(nm)nm.value=b.custName}
      if(window.SR&&SR.keepPhone)SR.keepPhone(b,ph,true);else b.custPhone=ph;toast("✓ "+ph+" बिल "+b.no+" पर जुड़ा")}}
  else b.custName=t.value.trim();
  const h=document.querySelector(".sbb-st small");if(h)h.textContent=b.custName||b.custPhone||"VIP ग्राहक";
  clearTimeout(stT);stT=setTimeout(async()=>{if(S.demo||!S.db||!b.no||!b.date)return;try{await S.db.doc("days/"+b.date+"/bills/"+b.no).update({custName:b.custName||"",custPhone:b.custPhone||"",...(b.custName?{partyName:b.custName}:{})})}catch(x){}},800)});
document.addEventListener("click",e=>{
  if(e.target.closest("[data-sbbcust]")){e.preventDefault();SBB.custPop();return}
  if(e.target.closest("[data-sbbrack]")){e.preventDefault();if(window.SRX&&SRX.open)SRX.open(null,{tab:"jch"});else toast("ऐप अपडेट करें");return}
});
/* ---------- 2) कई ग्राहक — स्वाइप ---------- */
SBB.go=function(dir){if(typeof S==="undefined"||S.tab!=="bill")return false;
  if(dir>0){if(S.ai<S.bt.length-1)switchTab(S.ai+1);else{if(!S.cart.length){toast("यह बिल खाली है — पहले इसमें सामान जोड़ें");return false}if(S.bt.length>=SBB.MAXT){toast("एक साथ "+SBB.MAXT+" बिल — पहले किसी को पूरा करें");return false}newTab()}}
  else{if(S.ai<=0)return false;switchTab(S.ai-1)}
  SBB.flash();return true};
SBB.flash=function(){let f=document.getElementById("sbbFlash");if(!f){f=document.createElement("div");f.id="sbbFlash";f.setAttribute("aria-live","polite");document.body.appendChild(f)}
  const t=S.bt[S.ai]||{};f.innerHTML=`🧾 बिल ${S.ai+1} / ${S.bt.length}<small>${E(typeof tabLabel==="function"?tabLabel(t,S.ai):"")}</small>`;f.className="on";clearTimeout(SBB._ft);SBB._ft=setTimeout(()=>f.className="",900)};
const noSwipe=el=>{for(let x=el;x&&x!==document.body;x=x.parentElement){if(x.matches&&x.matches("input,textarea,select,#sheet *,.cats,#btabs,#ctray,#tabs,.qpop,.ff-sh,.sbb-nosw"))return true;
  if(x.scrollWidth>x.clientWidth+4){const s=getComputedStyle(x).overflowX;if(s==="auto"||s==="scroll")return true}}return false};
let T=null;
document.addEventListener("touchstart",e=>{if(typeof S==="undefined"||S.tab!=="bill"||e.touches.length!==1||document.querySelector("#sheet .sheet,#sheet .qpop")){T=null;return}
  const t=e.touches[0];T=noSwipe(e.target)?null:{x:t.clientX,y:t.clientY,ts:Date.now()}},{passive:true});
document.addEventListener("touchend",e=>{if(!T)return;const t=e.changedTouches[0],dx=t.clientX-T.x,dy=t.clientY-T.y,dt=Date.now()-T.ts;T=null;
  if(Math.abs(dx)>80&&Math.abs(dy)<45&&dt<700)SBB.go(dx<0?1:-1)},{passive:true});
/* टैब पर "1/3" */
const _rbt=typeof renderBillTabs==="function"?renderBillTabs:null;
if(_rbt){renderBillTabs=function(){_rbt();try{const el=document.getElementById("bts");if(el&&S.bt.length>1&&!el.querySelector(".sbb-cnt")){const s=document.createElement("span");s.className="sbb-cnt";s.textContent=(S.ai+1)+"/"+S.bt.length;s.title="← → स्वाइप से बिल बदलें";el.prepend(s)}}catch(e){}}}
/* ---------- 3) रिपोर्ट: भाव बदले ---------- */
SBB.rates=function(days){const since=Date.now()-(days||7)*864e5;
  return (S.priceLog||[]).filter(l=>(l.field==="sale"||l.field==="mrp")&&l.ts>=since).map(l=>{const it=typeof item==="function"?item(l.itemId):null;
    const mrp=n(it&&it.mrp),cost=it?(window.SF&&SF.costOf?n(SF.costOf(it)):n(it.cost)):0,nw=n(l.new),od=n(l.old);
    const disc=l.field==="sale"&&mrp>0&&nw>0?Math.round((mrp-nw)/mrp*100):null;
    return {...l,it,mrp,cost,nw,od,disc,ch:od>0?Math.round((nw-od)/od*100):null,bad:l.field==="sale"&&((cost>0&&nw<cost)||(disc!=null&&disc>=20)||(mrp>0&&nw>mrp))}}).sort((a,b)=>(b.bad-a.bad)||(b.ts-a.ts))};
const rowR=r=>{const ph=r.it&&typeof SE!=="undefined"&&SE.photoSrc?SE.photoSrc(r.it):"";
  return `<div class="sbb-rr${r.bad?" bad":""}"><span class="sbb-ri">${ph?`<img src="${E(ph)}" alt="" loading="lazy">`:E((r.it&&r.it.emoji)||"🛒")}</span>
  <div class="sbb-rm"><b>${E(typeof SE!=="undefined"&&SE.capNm?SE.capNm(r.name||""):r.name)}</b><small>${r.field==="mrp"?"MRP ":""}<s>${RS(r.od)}</s> → <strong>${RS(r.nw)}</strong>${r.ch!=null?` <i class="${r.ch<0?"dn":"up"}">${r.ch>0?"▲":"▼"}${Math.abs(r.ch)}%</i>`:""}</small>
  <small>${r.mrp>0&&r.field==="sale"?`MRP ${RS(r.mrp)} · <u class="${r.disc>=20?"r":""}">${r.disc}% छूट</u> · `:""}${r.cost>0&&r.field==="sale"?`खरीद ${RS(r.cost)}${r.nw<r.cost?" · <u class=\"r\">📉 घाटा</u>":""} · `:""}✏️ ${E(r.byName||"")} · ${typeof fdate==="function"&&typeof today==="function"?fdate(today(new Date(r.ts))):""} ${typeof ftime==="function"?ftime(r.ts):""}</small></div>
  ${r.it?`<button type="button" class="sbb-re" data-sbbre="${E(r.itemId)}" aria-label="भाव बदलें">✏️</button>`:""}</div>`};
SBB.ratesCardHTML=function(){if(!own())return "";const L=SBB.rates(7);if(!L.length)return "";const bad=L.filter(r=>r.bad).length;
  return `<div class="card2 sbb-rc${bad?" bad":""}"><div class="sbb-rh"><b>✏️ भाव बदले — 7 दिन</b><span>${L.length} बदलाव${bad?` · <em>⚠ ${bad} ध्यान दें</em>`:""}</span></div>
  ${L.slice(0,3).map(rowR).join("")}${L.length>3?`<button type="button" class="lnk sbb-all" data-rsel="rates">सब ${L.length} देखें ›</button>`:""}</div>`};
SBB.ratesHTML=function(){const L=SBB.rates(30);return L.length?`<p class="note" style="margin:0 0 8px">पिछले 30 दिन (आख़िरी 30 बदलाव) · लाल = खरीद से कम / MRP से ऊपर / 20%+ छूट · ✏️ = वहीं ठीक करें</p><div class="sbb-rl">${L.map(rowR).join("")}</div>`:`<div class="empty">पिछले 30 दिन में किसी ने भाव नहीं बदला 👍</div>`};
document.addEventListener("click",e=>{const b=e.target.closest("[data-sbbre]");if(!b)return;const it=typeof item==="function"?item(b.dataset.sbbre):null;if(it&&window.SR&&SR.rateSheet)SR.rateSheet(it)});
/* रिपोर्ट: ऊपर कार्ड + लंबी सूची सिमटे */
const _rr=typeof renderReport==="function"?renderReport:null;
if(_rr){renderReport=function(){_rr();try{const p=document.getElementById("p-report");if(!p)return;
    if(!S.repSel){const h=p.querySelector(".daterow");const c=SBB.ratesCardHTML();if(c&&h){const d=document.createElement("div");d.innerHTML=c;h.before(d.firstElementChild)}}
    SBB.clip(p.querySelector(".rp-body"))}catch(e){}}}
SBB.clip=function(root){if(!root)return;root.querySelectorAll(".list,.tblwrap,.sbb-rl,.srr-l").forEach(el=>{if(el.closest(".sbb-clip")||el.dataset.sbbok)return;
  if(el.scrollHeight<=460)return;el.dataset.sbbok=1;const w=document.createElement("div");w.className="sbb-clip";el.before(w);w.appendChild(el);
  const rows=el.querySelectorAll("tbody tr,.li,.sbb-rr").length;const b=document.createElement("button");b.type="button";b.className="sbb-more";b.textContent="⬇ पूरा खोलें"+(rows?" ("+rows+")":"");
  b.onclick=()=>{const o=w.classList.toggle("open");b.textContent=o?"⬆ छोटा करें":"⬇ पूरा खोलें"+(rows?" ("+rows+")":"")};w.after(b)})};
const css=document.createElement("style");css.textContent=`
html body #bcust.sbb{display:flex!important;flex-wrap:nowrap!important;gap:5px!important;background:transparent;box-shadow:none;padding:0}
.sbb-b{flex:1 1 auto;min-width:0;border:0;border-radius:11px;padding:8px 6px;font:700 13.5px/1.1 inherit;background:var(--surface);color:var(--ink);box-shadow:0 2px 8px rgba(0,0,0,.15);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sbb-b b{display:inline-block;min-width:18px;padding:0 5px;border-radius:99px;background:#dc2626;color:#fff;font-size:11.5px}
.sbb-cu{flex:0 1 auto;min-width:40px}.sbb-cu.on{background:color-mix(in srgb,var(--haldi,#f59e0b) 28%,var(--surface))}
.sbb-cf{display:grid;gap:6px;margin:4px 0 8px}.sbb-cf label{display:flex;align-items:center;gap:6px;border:1px solid var(--line,#ddd);border-radius:12px;padding:0 10px;background:var(--surface,#fff)}
.sbb-cf input{flex:1;min-width:0;border:0;outline:0;background:transparent;color:var(--ink);font:700 17px inherit;padding:11px 0}
.sbb-ck{margin:0 0 8px;border:1.5px dashed var(--line,#ccc);border-radius:12px;padding:6px 10px}.sbb-ck summary{cursor:pointer;font-weight:700;list-style:none}.sbb-ck summary em{float:right;font-style:normal;color:var(--muted);font-size:12.5px}
.sbb-cnt{flex:none;align-self:center;font:800 12px inherit;padding:3px 7px;border-radius:99px;background:#111827;color:#fff}
#sbbFlash{position:fixed;left:50%;top:40%;transform:translate(-50%,-50%) scale(.9);opacity:0;pointer-events:none;z-index:99;background:rgba(17,24,39,.92);color:#fff;border-radius:18px;padding:14px 22px;font:800 22px inherit;text-align:center;transition:.18s}
#sbbFlash small{display:block;font-size:13px;font-weight:600;opacity:.85;margin-top:3px}#sbbFlash.on{opacity:1;transform:translate(-50%,-50%) scale(1)}
.sbb-rc{margin:0 0 10px;border:2px solid #a78bfa}.sbb-rc.bad{border-color:#dc2626}.sbb-rh{display:flex;justify-content:space-between;gap:8px;align-items:baseline;margin:0 0 6px}.sbb-rh span{font-size:12.5px;color:var(--muted)}.sbb-rh em{color:#dc2626;font-style:normal;font-weight:800}
.sbb-rr{display:grid;grid-template-columns:44px 1fr 40px;gap:8px;align-items:center;padding:6px 0;border-top:1px solid var(--line,#eee)}.sbb-rr.bad .sbb-rm b{color:#dc2626}
.sbb-ri{width:44px;height:44px;border-radius:10px;overflow:hidden;display:grid;place-items:center;background:var(--chip-bg,#f3f4f6);font-size:22px}.sbb-ri img{width:100%;height:100%;object-fit:cover}
.sbb-rm{display:grid;gap:2px;min-width:0}.sbb-rm b{font-size:13.5px;line-height:1.2}.sbb-rm small{font-size:12px;color:var(--muted)}.sbb-rm strong{color:var(--ink);font-size:14px}.sbb-rm s{opacity:.7}
.sbb-rm i{font-style:normal;font-weight:800;padding:0 5px;border-radius:6px}.sbb-rm i.dn{background:#fee2e2;color:#b91c1c}.sbb-rm i.up{background:#dcfce7;color:#15803d}.sbb-rm u{text-decoration:none;font-weight:700}.sbb-rm u.r{color:#dc2626}
.sbb-re{border:0;border-radius:10px;height:38px;background:var(--chip-bg,#eef2ff);font-size:17px}.sbb-all{margin-top:4px}
.sbb-clip{max-height:420px;overflow:hidden;position:relative}.sbb-clip:after{content:"";position:absolute;left:0;right:0;bottom:0;height:56px;background:linear-gradient(transparent,var(--bg,#fff));pointer-events:none}
.sbb-clip.open{max-height:none}.sbb-clip.open:after{display:none}.sbb-more{display:block;width:100%;margin:4px 0 12px;border:1.5px solid var(--line,#ddd);background:var(--surface,#fff);color:var(--ink);border-radius:12px;padding:9px;font:700 14px inherit}`;
document.head.appendChild(css);
})();
