/* 🧾 SBB — बिलिंग की ऊपर वाली पट्टी + कई ग्राहक एक साथ + भाव-बदलाव सबसे ऊपर (06-12-2026, विक्रम जी)
   "ग्राहक का नाम-नंबर वाली जगह कोई इस्तेमाल नहीं करता — वहाँ जाँच के बटन; नाम-नंबर बिल बनाते समय बिल के ऊपर;
    ज़्यादा लोग आएँ तो साथी घबराता है — स्वाइप से नया बिल, ऊपर सब बिल दिखें; साथी ने भाव बदला तो रिपोर्ट में सबसे ऊपर ग्राफ़िक्स से;
    लंबी रिपोर्ट नहीं — छोटी, पूरा खोलें दबाकर"
   1) पट्टी (#bcust, सिर्फ़ walk): [＋] [🔍 जाँच (💲 भाव / 📍 रैक, गिनती)] [🥬 सब्ज़ी-फल] (12-12) — renderBcust की जगह SBB.bcustHTML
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
/* ---------- 1) ऊपर की पट्टी — एक ही लाइन (06-12 दोपहर, योजना भाग A; विक्रम जी: "4 ग्राहक पर पट्टी 3 लाइन — ⛔ ऐसा कभी नहीं")
   [बिल-चिप्स (बग़ल में खिसके)] [＋] [🔍 जाँच] [🥬 सब्ज़ी-फल] [🅧 XYZ] (12-12) · 👤 ऊपर से हटा (नाम/मोबाइल बिल बनते समय शीट पर)
   एक से ज़्यादा बिल या चालू बिल में सामान → 🔍 छिपे (चिप्स फैलें; 🥬 रहे — सब्ज़ी उसी बिल में जुड़े); एक खाली बिल बचे → वापस। ---------- */
SBB.busy=()=>typeof S!=="undefined"&&((S.bt||[]).length>1||(S.cart||[]).length>0);
SBB.chipLabel=function(t,i){const p=(S.parties||[]).find(x=>x.id===t.partyId);
  if(t.mode==="udhar")return p?"📒 "+p.name:"📒 खाता चुनें";if(t.mode==="inst")return "🏠 "+(t.inst||"संस्था");
  const c=t.cust||{};return c.name?String(c.name).slice(0,8):c.phone?String(c.phone).slice(-5):"ग्राहक "+(i+1)};
SBB.chipsHTML=function(){const many=S.bt.length>1;return S.bt.map((t,i)=>{const cart=i===S.ai?S.cart:(t.cart||[]),tot=cart.reduce((a,l)=>a+n(l.amt),0),cn=cart.length;
  const ago=cn&&many&&window.SA&&SA.ago?SA.ago(t.ts):"";
  return `<div class="btab sbb-ch" role="button" tabindex="0" data-bt="${i}" aria-pressed="${i===S.ai}" aria-label="${E(SBB.chipLabel(t,i))} ${RS(tot)}"><span>${E(SBB.chipLabel(t,i))}</span><small><b>${RS(Math.round(tot))}</b><i>${cn?cn+" सामान":"खाली"}${ago?" · "+E(ago):""}</i></small>${many?`<button type="button" class="bx" data-btx="${i}" aria-label="यह बिल बंद करें">✕</button>`:""}</div>`}).join("")};
/* 🏭 14-12 (विक्रम जी): पॉपअप में तीसरा खाना "🏭 कंपनी / माँग" (पूरी चौड़ाई) → SDM.open() — se-dem.js, जाँच tests/dem.py
   🔍🥬 12-12 (विक्रम जी): 💲 भाव जाँच + 📍 रैक जाँच = एक "🔍 जाँच" बटन (दोनों नाम छोटे, लाल गिनती वहीं; दबाते ही छोटा पॉपअप SBB.jpPop);
   खाली जगह पर "🥬 सब्ज़ी-फल" (SBB.sxGo → सब्ज़ी एक्सप्रेस वाला SSX बोर्ड, सीधे बिल में) — मॉकअप docs/बिलिंग-पट्टी-जाँच-और-सब्ज़ी-बटन-मॉकअप-12-12.md */
SBB.sxOn=function(){const sc=((window.SE_CONFIG||{}).stores||{}).sabji||{};return !!(window.SSX&&sc.pid&&sc.key&&typeof S!=="undefined"&&!(S.settings||{}).sxOff)};
SBB.bcustHTML=function(){const pc=window.SPC&&SPC.badCount?SPC.badCount():0,hide=SBB.busy(),sx=SBB.sxOn(),sxp=sx&&S.cat==="sabzi"&&!S.flt&&!String(S.q||"").trim();
  return `<button type="button" class="sbb-t sbb-new" data-btnew aria-label="नया ग्राहक" title="नया ग्राहक"><span aria-hidden="true">＋</span></button>
    <button type="button" class="sbb-t sbb-jp${hide?" sbb-off":""}" data-sbbjp aria-haspopup="dialog" aria-label="जाँच — भाव जाँच या रैक जाँच${pc?", "+pc+" भाव गड़बड़":""}"${hide?' tabindex="-1" aria-hidden="true"':""}><span aria-hidden="true">🔍</span><small>भाव जाँच</small><small>रैक जाँच</small>${pc?`<b>${pc>999?"999+":pc}</b>`:""}</button>
    ${sx?`<button type="button" class="sbb-t sbb-sx" data-sbbsx aria-pressed="${sxp}" aria-label="सब्ज़ी-फल बोर्ड — सब्ज़ी एक्सप्रेस के भाव पर सीधे बिल में"><span aria-hidden="true">🥬</span><small>सब्ज़ी-फल</small></button>`:""}`};
SBB.jpPop=function(){const sh=document.getElementById("sheet");if(!sh)return;const pc=window.SPC&&SPC.badCount?SPC.badCount():0;
  const bt=document.getElementById("btabs"),top=bt?Math.max(8,Math.round(bt.getBoundingClientRect().bottom)+6):80;
  sh.innerHTML=`<div class="qscrim" data-close></div><div class="qpop sbb-jpop" style="top:${top}px" role="dialog" aria-label="क्या जाँचना है">
    <div class="sbb-jh"><b>🔍 क्या जाँचना है?</b><button type="button" class="x" data-close aria-label="बंद करें">✕</button></div>
    <div class="sbb-jg"><button type="button" class="sbb-jo" data-sbbjo="pc"><span aria-hidden="true">💲</span><b>भाव जाँच</b><small>MRP से ऊपर · छूट · MRP नहीं</small>${pc?`<em aria-label="${pc} गड़बड़">${pc>999?"999+":pc}</em>`:""}</button>
      <button type="button" class="sbb-jo rk" data-sbbjo="rk"><span aria-hidden="true">📍</span><b>रैक जाँच</b><small>खाना स्कैन करें · गिनती</small></button>
      <button type="button" class="sbb-jo dm" data-sbbjo="dm"><span aria-hidden="true">🏭</span><b>कंपनी / माँग</b><small>कंपनी-वार स्टॉक · क्या मँगाना · पर्ची</small></button>${typeof S!=="undefined"&&S.isOwner&&window.SAJ?`
      <button type="button" class="sbb-jo aj" data-sbbjo="aj"><span aria-hidden="true">📊</span><b>आज की रिपोर्ट</b><small>बिक्री · श्रेणी · गल्ला · गड़बड़ · 2 इंच पर्ची</small></button>`:""}${typeof S!=="undefined"&&S.isOwner&&window.SFG?`
      <button type="button" class="sbb-jo fg" data-sbbjo="fg"><span aria-hidden="true">📸</span><b>फोटो-घर</b><small>रैक-वार फोटो चुनें · MRP · भाव · रैक (19-12)</small></button>`:""}</div></div>`;
  sh.oninput=null;sh.onchange=null;sh.onkeydown=null;
  sh.onclick=e=>{const o=e.target.closest("[data-sbbjo]");const cl=()=>{if(typeof closeSheet==="function")closeSheet();else{sh.innerHTML="";sh.onclick=null}};
    if(o){const k=o.dataset.sbbjo;cl();if(k==="fg"){if(window.SFG&&SFG.open)SFG.open();else toast("ऐप अपडेट करें");return}if(k==="pc"){if(window.SPC&&SPC.open)SPC.open();else toast("ऐप अपडेट करें")}else if(k==="aj"){/* 📊 14-12: मालिक की आज की रिपोर्ट (se-aaj.js) — साथी पर SAJ.open खुद मना करता है */try{if(window.SAJ&&SAJ.open)SAJ.open();else toast("ऐप अपडेट करें")}catch(x){}}else if(k==="dm"){/* 🏭 14-12: कंपनी-वार माँग (se-dem.js) */try{if(window.SDM&&SDM.open)SDM.open();else toast("ऐप अपडेट करें")}catch(x){}}else{if(window.SRX&&SRX.open)SRX.open(null,{tab:"jch"});else toast("ऐप अपडेट करें")}return}
    if(e.target.closest("[data-close]"))cl()};
  setTimeout(()=>{const f=sh.querySelector("[data-sbbjo]");if(f)try{f.focus({preventScroll:true})}catch(x){}},30)};
SBB.sxGo=function(){if(typeof S==="undefined")return;const hadQ=!!String(S.q||"").trim();
  if(typeof clearSearch==="function")clearSearch();else if(S.q){S.q="";const q=document.getElementById("q");if(q)q.value=""}
  /* 13-12 (विक्रम जी): सब्ज़ी खुली हो तो दोबारा दबाने पर बंद = "सब" */
  const back=S.cat==="sabzi"&&!S.flt&&!hadQ;S.cat=back?"all":"sabzi";S.sub="all";S.flt="";try{if(window.SSX&&SSX.load)SSX.load()}catch(e){}
  try{renderBill()}catch(e){}
  const g=document.getElementById("grid");if(g&&g.getBoundingClientRect().top<0)try{g.scrollIntoView({block:"start"})}catch(e){}};
/* 13-12 (विक्रम जी): "सब" पर लौटते ही सामान सबसे ऊपर से दिखे — नीचे स्क्रॉल करके ढूँढना न पड़े */
SBB.toTop=function(){const g=document.getElementById("grid");if(g&&g.getBoundingClientRect().top<0)try{g.scrollIntoView({block:"start"})}catch(e){}};
/* 13-12: 🍜 फास्ट · 🍬 मिठाई · 🥡 डिस्पोज़ल — शीट खुली हो और वही बटन दोबारा दबे तो शीट बंद (window पर capture = se-fast/se-disp से पहले) */
SBB.SHT={dpBtn:".dp-sh",ffBtn:".ff-sh:not(.dp-sh)",mtBtn:".ff-sh:not(.dp-sh)"};
window.addEventListener("click",e=>{const t=e.target instanceof Element?e.target.closest("#dpBtn,#ffBtn,#mtBtn"):null;if(!t)return;
  const sh=document.getElementById("sheet");if(!sh||!sh.querySelector(SBB.SHT[t.id]))return;
  e.preventDefault();e.stopImmediatePropagation();try{closeSheet()}catch(x){sh.innerHTML=""}},true);
/* 13-12: कुछ देर (2 मिनट) फ़ोन न छुआ जाए तो बिलिंग अपने-आप "सब" श्रेणी पर — बिल/ट्रे/खोज/खुली शीट को कभी नहीं छूता */
SBB.IDLE=120e3;SBB._t=Date.now();
["pointerdown","keydown","input","wheel"].forEach(ev=>window.addEventListener(ev,()=>{SBB._t=Date.now()},{capture:true,passive:true}));
SBB.idleTick=function(){if(typeof S==="undefined"||S.tab!=="bill"||Date.now()-SBB._t<SBB.IDLE)return false;
  if(S.cat==="all"&&S.sub==="all"&&!S.flt)return false;if(String(S.q||"").trim()||S.toolsOpen)return false;
  const sh=document.getElementById("sheet");if(sh&&sh.children.length)return false;
  const a=document.activeElement;if(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))return false;
  S.cat="all";S.sub="all";S.flt="";try{renderBill()}catch(e){}SBB.toTop();return true};
setInterval(()=>{try{SBB.idleTick()}catch(e){}},10e3);
const _old=typeof renderBcust==="function"?renderBcust:null;
if(_old){renderBcust=function(){const b=document.getElementById("bcust");if(!b||b.contains(document.activeElement)&&b.querySelector("input"))return;
  b.className="bcust sbb";const h=SBB.bcustHTML();if(b._h!==h||!b.innerHTML.length){b._h=h;b.innerHTML=h}}}
SBB.barHTML=function(){return SBB.chipsHTML()};
SBB.shade=function(){const bt=document.getElementById("bts");if(!bt)return;const w=document.getElementById("btabs");if(!w)return;
  w.classList.toggle("sbb-l",bt.scrollLeft>4);w.classList.toggle("sbb-r",bt.scrollLeft+bt.clientWidth<bt.scrollWidth-4)};
const _rbt=typeof renderBillTabs==="function"?renderBillTabs:null;
if(_rbt){renderBillTabs=function(){const el=document.getElementById("btabs");if(!el)return _rbt();
  el.hidden=S.tab!=="bill";const sb=document.getElementById("sbar");if(sb)sb.hidden=S.tab!=="bill";if(el.hidden)return;
  el.classList.remove("few");el.classList.add("sbb-bar");el.classList.toggle("sbb-busy",SBB.busy());
  renderBcust();const bt=document.getElementById("bts");{const h=SBB.barHTML();if(bt._h!==h||!bt.innerHTML.length){bt._h=h;bt.innerHTML=h}}/* ⚡ 07-12: वही हो तो दोबारा नहीं */
  /* 08-12: आख़िर वाला बटन अब 🅧 XYZ (se-xyz.js SXY.btn) — 🥡 ऊपर #sbar में */
  if(S.bt.length>1&&!SBB._hinted){SBB._hinted=1;setTimeout(()=>{try{SBB.hint()}catch(e){}},400)}
  if(!bt._sbb){bt._sbb=1;bt.addEventListener("scroll",SBB.shade,{passive:true})}
  /* ⚡ 24-12 (महा-सुधार): नापना (offsetLeft/scrollWidth) सिर्फ़ जब पट्टी सच में बदली हो, और फ़्रेम में एक बार — पहले हर स्कैन/टैप पर पूरा पन्ना नपता था */
  const k=S.ai+"|"+S.bt.length+"|"+bt._h;if(bt._k!==k&&!bt._raf){bt._raf=1;requestAnimationFrame(()=>{bt._raf=0;bt._k=S.ai+"|"+S.bt.length+"|"+bt._h;const a=bt.querySelector('[aria-pressed="true"]');
    if(a){const L=a.offsetLeft-bt.offsetLeft,R=L+a.offsetWidth;if(L<bt.scrollLeft)bt.scrollLeft=L-4;else if(R>bt.scrollLeft+bt.clientWidth)bt.scrollLeft=R-bt.clientWidth+4}SBB.shade()})}}}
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
document.addEventListener("click",e=>{if(e.target.closest("#btabs [data-btnew]")&&typeof S!=="undefined"&&S.bt.length>=SBB.MAXT){e.preventDefault();e.stopPropagation();toast("एक साथ "+SBB.MAXT+" बिल — पहले किसी को पूरा करें")}},true);
document.addEventListener("click",e=>{
  if(e.target.closest("[data-sbbcust]")){e.preventDefault();SBB.custPop();return}
  if(e.target.closest("#btabs [data-sbbjp]")){e.preventDefault();SBB.jpPop();return}
  if(e.target.closest("#btabs [data-sbbsx]")){e.preventDefault();SBB.sxGo();return}
  if(e.target.closest("[data-sbbrack]")){e.preventDefault();if(window.SRX&&SRX.open)SRX.open(null,{tab:"jch"});else toast("ऐप अपडेट करें");return}
});
/* ---------- 2) कई ग्राहक — स्वाइप ---------- */
SBB.go=function(dir){if(typeof S==="undefined"||S.tab!=="bill")return false;
  if(dir>0){if(S.ai<S.bt.length-1)switchTab(S.ai+1);else{if(!S.cart.length){toast("यह बिल खाली है — पहले इसमें सामान जोड़ें");return false}if(S.bt.length>=SBB.MAXT){toast("एक साथ "+SBB.MAXT+" बिल — पहले किसी को पूरा करें");return false}newTab()}}
  else{if(S.ai<=0)return false;switchTab(S.ai-1)}
  SBB.flash(dir>0&&S.ai===S.bt.length-1&&!(S.cart||[]).length?"new":"back");SBB.emptyBar(dir>0&&!(S.cart||[]).length);return true};
/* 🎨 06-12 (योजना भाग 3, विक्रम जी: "साथी स्वाइप से नया बिल खोले तो ग्राफ़िक्स, कोई फ़ील हो"):
   नया बिल = बीच में कार्ड — रसीद प्रिंटर से निकलती (SVG), "ग्राहक 3 · नया बिल"; पुराने बिल पर लौटे = "↩ ग्राहक 2 · ₹240 · 3 सामान" झलक;
   खाली बिल = पतली पट्टी "सामान स्कैन करें / नाम लिखें" (पहला सामान जुड़ते ही गायब; खोज चालू हो तो छिपी — नियम 13);
   बिल सेव = ✓ गोला + "आज का 12वाँ बिल"। चाल सिर्फ़ prefers-reduced-motion न हो तो (और 🪶 हल्का मोड में नहीं)। */
const RCPT=`<svg class="sbf-svg" viewBox="0 0 120 96" width="120" height="96" aria-hidden="true"><rect x="14" y="8" width="92" height="30" rx="9" fill="#1e293b"/><rect x="24" y="30" width="72" height="6" rx="3" fill="#0f172a"/>
  <circle cx="92" cy="20" r="4" fill="#22c55e"/><g class="sbf-paper"><path d="M30 33h60v52l-6-4-6 4-6-4-6 4-6-4-6 4-6-4-6 4-6-4z" fill="#fff"/><rect x="38" y="44" width="34" height="5" rx="2.5" fill="#f97316"/>
  <rect x="38" y="54" width="44" height="4" rx="2" fill="#cbd5e1"/><rect x="38" y="62" width="28" height="4" rx="2" fill="#cbd5e1"/><rect x="38" y="71" width="44" height="5" rx="2.5" fill="#0f172a"/></g></svg>`;
SBB.flash=function(kind){/* 06-12 डिज़ाइन-जाँच: खोज चालू हो तो कार्ड नहीं (नियम 13 — नतीजे न ढके) */if(typeof S!=="undefined"&&S.q)return;let f=document.getElementById("sbbFlash");if(!f){f=document.createElement("div");f.id="sbbFlash";f.setAttribute("aria-live","polite");document.body.appendChild(f)}
  const t=S.bt[S.ai]||{},cart=S.cart||[],tot=cart.reduce((a,l)=>a+n(l.amt),0),lbl=SBB.chipLabel?SBB.chipLabel(t,S.ai):"";
  const isNew=kind==="new"||(!cart.length&&S.ai===S.bt.length-1&&kind!=="back");
  f.innerHTML=isNew?`${RCPT}<b>${E(lbl)} · नया बिल</b><small>बिल ${S.ai+1} / ${S.bt.length} · सामान स्कैन करें या नाम लिखें</small>`
    :`<span class="sbf-ic">↩</span><b>${E(lbl)}${cart.length?" · "+RS(Math.round(tot)):""}</b><small>बिल ${S.ai+1} / ${S.bt.length}${cart.length?" · "+cart.length+" सामान":" · खाली"}</small>`;
  f.className="on "+(isNew?"new":"back");clearTimeout(SBB._ft);SBB._ft=setTimeout(()=>f.className="",isNew?1300:900);
  const a=document.querySelector('#bts [aria-pressed="true"]');if(a){a.classList.remove("sbb-pop");void a.offsetWidth;a.classList.add("sbb-pop")}};
/* नया बिल: पुराना toast नहीं, कार्ड */
const _nt=typeof newTab==="function"?newTab:null;
if(_nt){newTab=function(){const t0=window.toast;try{window.toast=()=>{}}catch(e){}try{_nt.apply(this,arguments)}finally{try{window.toast=t0}catch(e){}}try{SBB.flash("new");SBB.emptyBar(true)}catch(e){}}}
/* खाली बिल की पतली पट्टी */
SBB.emptyBar=function(force){const g=document.getElementById("grid");if(!g||typeof S==="undefined")return;let b=document.getElementById("sbbEmpty");
  const show=S.tab==="bill"&&!(S.cart||[]).length&&!S.q&&S.bt.length>1&&(force||SBB._ebOn);
  if(!show){if(b)b.remove();SBB._ebOn=false;return}SBB._ebOn=true;
  if(!b){b=document.createElement("div");b.id="sbbEmpty";b.setAttribute("role","status")}
  const t=S.bt[S.ai]||{};b.innerHTML=`<svg viewBox="0 0 48 48" width="34" height="34" aria-hidden="true"><rect x="6" y="10" width="36" height="28" rx="6" fill="none" stroke="currentColor" stroke-width="3"/><path d="M12 18v12M17 18v12M22 18v12M27 18v12M32 18v12M37 18v12" stroke="currentColor" stroke-width="2.4"/><path class="sbe-ln" d="M4 24h40" stroke="#ef4444" stroke-width="2.4"/></svg>
    <span><b>${E(SBB.chipLabel?SBB.chipLabel(t,S.ai):"")} का बिल खाली है</b><small>सामान स्कैन करें, नाम लिखें या नीचे टाइल दबाएँ</small></span>`;
  if(b.parentElement!==g.parentElement||b.nextElementSibling!==g)g.before(b)};
const _rac2=typeof refreshAfterCart==="function"?refreshAfterCart:null;
if(_rac2){refreshAfterCart=function(){const r=_rac2.apply(this,arguments);try{SBB.emptyBar()}catch(e){}return r}}
document.addEventListener("input",e=>{if(e.target&&e.target.id==="q")try{SBB.emptyBar()}catch(x){}});
/* बिल सेव: ✓ + "आज का N वाँ बिल" */
SBB.doneFx=function(b){try{const d=typeof today==="function"?today():"",k="se_bcnt_"+d;let c=(+localStorage.getItem(k)||0)+1;localStorage.setItem(k,String(c));
  const mine=(S.dayBills||[]).filter(x=>x&&!x.cancelled&&(x.date||d)===d).length;c=Math.max(c,mine);
  let f=document.getElementById("sbbDone");if(!f){f=document.createElement("div");f.id="sbbDone";f.setAttribute("aria-live","polite");document.body.appendChild(f)}
  f.innerHTML=`<i>✓</i><b>${RS(Math.round(n(b.total)))}</b><small>आज का ${c===1?"पहला":c+"वाँ"} बिल</small>${b.tok?`<small>🎟️ टोकन #${b.tok}</small>`:""}`;f.className="on";clearTimeout(SBB._dt);SBB._dt=setTimeout(()=>f.className="",1100)}catch(e){}};
const noSwipe=el=>{for(let x=el;x&&x!==document.body;x=x.parentElement){if(x.matches&&x.matches("input,textarea,select,#sheet *,.cats,#btabs,#ctray,#tabs,.qpop,.ff-sh,.sbb-nosw"))return true;
  if(x.scrollWidth>x.clientWidth+4){const s=getComputedStyle(x).overflowX;if(s==="auto"||s==="scroll")return true}}return false};
let T=null;
document.addEventListener("touchstart",e=>{if(typeof S==="undefined"||S.tab!=="bill"||e.touches.length!==1||document.querySelector("#sheet .sheet,#sheet .qpop")){T=null;return}
  const t=e.touches[0];T=noSwipe(e.target)?null:{x:t.clientX,y:t.clientY,ts:Date.now()}},{passive:true});
document.addEventListener("touchend",e=>{if(!T)return;const t=e.changedTouches[0],dx=t.clientX-T.x,dy=t.clientY-T.y,dt=Date.now()-T.ts;T=null;
  if(Math.abs(dx)>80&&Math.abs(dy)<45&&dt<700)SBB.go(dx<0?1:-1)},{passive:true});
/* E3 (06-12): स्वाइप का पहली बार संकेत — दूसरा बिल खुलते ही एक बार (फोन में se_swhint) */
SBB.hint=function(){try{if(localStorage.getItem("se_swhint"))return false;localStorage.setItem("se_swhint","1")}catch(e){return false}
  let h=document.getElementById("sbbHint");if(!h){h=document.createElement("div");h.id="sbbHint";h.setAttribute("role","status");document.body.appendChild(h)}
  h.innerHTML=`<b>👆 टिप</b> ← उँगली बाएँ खिसकाएँ = अगला / नया ग्राहक · → दाएँ = पिछला बिल<button type="button" aria-label="ठीक है">ठीक है</button>`;h.className="on";
  h.querySelector("button").onclick=()=>{h.className=""};clearTimeout(SBB._ht);SBB._ht=setTimeout(()=>{h.className=""},6000);return true};
/* ---------- 2ख) ⚡ तेज़ बिल-सेव (योजना भाग B, 06-12) ----------
   पहला सामान जुड़ते ही चालू टैब का बिल नंबर (और फास्ट फूड हो तो टोकन) पीछे से आरक्षित — t.no/t.noDate, t.tok/t.tokDate।
   ✕ से टैब बंद हो तो नंबर फोन की "बचे नंबर" सूची (se_spare_no) में — अगला बिल वही लेता है (क्रम में खाली नंबर न बने)।
   बटन दबाने पर नंबर न आया हो तो 800 ms बाद बिना-नेट वाला (SF.offBillNo); देर से आया नंबर फिर "बचे नंबर" में। */
SBB.WAIT=800;
const day=()=>typeof today==="function"?today():"";
/* 🔢 24-12 (महा-सुधार): नंबर की तारीख़ नंबर से ही (L20-174 = 20 तारीख़) — रात में माँगा नंबर सुबह आए तो आज का नहीं माना जाए (21-12 को "L20-174" बन गया था) */
const noDay=no=>{try{const x=window.SF&&SF.decodeBill&&SF.decodeBill(no);return (x&&x.date)||day()}catch(e){return day()}};
const spare=()=>{try{return JSON.parse(localStorage.getItem("se_spare_no")||"[]").filter(x=>x&&x.date===day())}catch(e){return []}};
const spareSet=L=>{try{localStorage.setItem("se_spare_no",JSON.stringify(L.slice(-20)))}catch(e){}};
SBB.spare=spare;
SBB.putSpare=function(no){if(!no)return;const L=spare();if(noDay(no)!==day())return;if(!L.some(x=>x.no===no)){L.push({no,date:day()});spareSet(L)}};
const takeSpare=()=>{const L=spare();const x=L.shift();spareSet(L);return x?x.no:""};
const live=t=>typeof S!=="undefined"&&(S.bt||[]).includes(t);
const keepTabs=()=>{try{localStorage.setItem("se_tabs",JSON.stringify(S.bt))}catch(e){}};
SBB.pre=function(){if(typeof S==="undefined"||S.demo||!window.SF||!SF.reserveBillNo)return null;const t=S.bt[S.ai];if(!t)return null;
  if(t.no&&t.noDate===day())return Promise.resolve(t.no);if(t._noP&&t._noD===day())return t._noP;
  const sp=takeSpare();if(sp){t.no=sp;t.noDate=day();keepTabs();return Promise.resolve(sp)}
  t._noD=day();const p=t._noP=SF.reserveBillNo().then(no=>{delete t._noP;if(noDay(no)!==day())return "";/* कल का नंबर — छोड़ो, नया माँगो */
    if(live(t)&&!t._used&&!t.no){t.no=no;t.noDate=day();keepTabs()}else SBB.putSpare(no);return no},()=>{delete t._noP;return ""});
  Object.defineProperty(t,"_noP",{value:p,enumerable:false,writable:true,configurable:true});return p};
SBB.preTok=function(){if(typeof S==="undefined"||S.demo||!window.SFF||!SFF.reserveTok||S.mode==="inst")return;const t=S.bt[S.ai];if(!t||t.tok&&t.tokDate===day()||t._tokP)return;
  if(!(S.cart||[]).some(l=>SFF.isKot(l)))return;
  const p=SFF.reserveTok().then(n=>{if(live(t)&&!t._tused&&!t.tok){t.tok=n;t.tokDate=day();keepTabs()}return n},()=>0).finally(()=>{try{delete t._tokP}catch(e){}});
  Object.defineProperty(t,"_tokP",{value:p,enumerable:false,writable:true,configurable:true})};
const wait=ms=>new Promise(r=>setTimeout(()=>r(null),ms));
SBB.noFast=async function(){const t=S.bt[S.ai];if(t&&t.no&&t.noDate===day()){t._used=1;return t.no}
  const p=SBB.pre()||SF.reserveBillNo();const no=await Promise.race([p,wait(SBB.WAIT)]);
  if(t){t._used=1;if(no&&t.no===no)return no}if(no){if(t&&t.no&&t.no!==no)SBB.putSpare(t.no);return no}
  /* देर: बिना-नेट नंबर; आरक्षण बाद में आए तो "बचे नंबर" में (t._used) */
  try{if(window.SEW&&SEW.crumb)SEW.crumb("bill","नंबर "+SBB.WAIT+"ms में नहीं — बिना-नेट नंबर")}catch(e){}
  return SF.offBillNo?SF.offBillNo():SF.reserveBillNo()};
SBB.tokFast=async function(){const t=S.bt[S.ai];if(t&&t.tok&&t.tokDate===day()){t._tused=1;return t.tok}
  const p=(t&&t._tokP)||SFF.reserveTok();const n=await Promise.race([p,wait(SBB.WAIT)]);if(t)t._tused=1;if(n)return n;
  const loc=+((window.LS&&LS.get)?LS.get("se_tok_"+day()):localStorage.getItem("se_tok_"+day()))||0,m=Math.max(loc,(S.dayBills||[]).reduce((a,b)=>Math.max(a,+b.tok||0),0))+1;
  try{if(window.LS&&LS.set)LS.set("se_tok_"+day(),String(m));else localStorage.setItem("se_tok_"+day(),String(m))}catch(e){}return m};
/* ✕ से बंद टैब का नंबर — बचे नंबर में */
document.addEventListener("click",e=>{if(!e.target.closest("#btabs [data-btx]")||typeof S==="undefined")return;
  const before=S.bt.map(t=>t.no&&t.noDate===day()&&!t._used?t.no:"").filter(Boolean);
  setTimeout(()=>{const now=new Set(S.bt.map(t=>t.no));before.forEach(no=>{if(!now.has(no))SBB.putSpare(no)})},0)},true);
const _rac=typeof refreshAfterCart==="function"?refreshAfterCart:null;
if(_rac){refreshAfterCart=function(){const r=_rac.apply(this,arguments);try{if(S.tab==="bill"&&(S.cart||[]).length){SBB.pre();SBB.preTok()}}catch(e){}return r}}
/* माप: बटन से शीट तक (bill.saveMs) — फोन में आख़िरी 50 + Sentry पगडंडी */
SBB.speed=function(b,t0){const ms=Date.now()-t0;setTimeout(()=>SBB.doneFx(b),60);try{const L=JSON.parse(localStorage.getItem("se_savems")||"[]");L.push([b.no,ms,Date.now()]);localStorage.setItem("se_savems",JSON.stringify(L.slice(-50)))}catch(e){}
  try{if(window.SEW&&SEW.crumb)SEW.crumb("bill","बिल "+b.no+" · "+ms+" ms"+(b.pending?" · बिना नेट":""));if(ms>3000&&window.SEW&&SEW.report)SEW.report("बिल धीमा सेव "+Math.round(ms/1000)+" से."+(b.pending?" (बिना नेट)":""),{ms,lines:(b.lines||[]).length,online:navigator.onLine})}catch(e){}return ms};
SBB.speedStats=function(bills){const L=(bills||[]).filter(b=>b&&+b.saveMs>=0&&b.saveMs!=null&&!b.cancelled).map(b=>+b.saveMs);if(!L.length)return null;
  const s=L.slice().sort((a,b)=>a-b);return {n:L.length,avg:Math.round(L.reduce((a,x)=>a+x,0)/L.length),max:s[s.length-1],p90:s[Math.min(s.length-1,Math.floor(s.length*.9))],slow:L.filter(x=>x>800).length}};
/* ---------- 3) रिपोर्ट: भाव बदले ---------- */
SBB.rates=function(days){return SBB.rateRows(S.priceLog||[],Date.now()-(days||7)*864e5)};
SBB.rateRows=function(list,since,until){return (list||[]).filter(l=>(l.field==="sale"||l.field==="mrp"||l.field==="rack"||l.field==="cost")&&l.ts>=(since||0)&&(!until||l.ts<=until)).map(l=>{const it=typeof item==="function"?item(l.itemId):null;
    if(l.field==="rack")return {...l,it,rk:1,nw:String(l.new||""),od:String(l.old||""),bad:false};
    const mrp=n(it&&it.mrp),cost=it?(window.SF&&SF.costOf?n(SF.costOf(it)):n(it.cost)):0,nw=n(l.new),od=n(l.old);
    const disc=l.field==="sale"&&mrp>0&&nw>0?Math.round((mrp-nw)/mrp*100):null;
    return {...l,it,mrp,cost,nw,od,disc,ch:od>0?Math.round((nw-od)/od*100):null,bad:l.field==="sale"&&((cost>0&&nw<cost)||(disc!=null&&disc>=20)||(mrp>0&&nw>mrp))}}).sort((a,b)=>(b.bad-a.bad)||(b.ts-a.ts))};
const rowR=r=>{const ph=r.it&&typeof SE!=="undefined"&&SE.photoSrc?SE.photoSrc(r.it):"";
  return `<div class="sbb-rr${r.bad?" bad":""}"><span class="sbb-ri">${ph?`<img src="${E(ph)}" alt="" loading="lazy">`:E((r.it&&r.it.emoji)||"🛒")}</span>
  <div class="sbb-rm"><b>${E(typeof SE!=="undefined"&&SE.capNm?SE.capNm(r.name||""):r.name)}</b><small><em class="sbb-fc ${r.field}">${r.field==="mrp"?"MRP":r.field==="rack"?"📍 रैक":r.field==="cost"?"खरीद":"बिक्री"}</em> ${r.rk?`<s>${E(r.od||"—")}</s> → <strong>${E(r.nw)}</strong>`:`<s>${RS(r.od)}</s> → <strong>${RS(r.nw)}</strong>${r.ch!=null?` <i class="${r.ch<0?"dn":"up"}">${r.ch>0?"▲":"▼"}${Math.abs(r.ch)}%</i>`:""}`}</small>
  <small>${r.mrp>0&&r.field==="sale"?`MRP ${RS(r.mrp)} · <u class="${r.disc>=20?"r":""}">${r.disc}% छूट</u> · `:""}${r.cost>0&&r.field==="sale"?`खरीद ${RS(r.cost)}${r.nw<r.cost?" · <u class=\"r\">📉 घाटा</u>":""} · `:""}✏️ ${E(r.byName||"")} · ${typeof fdate==="function"&&typeof today==="function"?fdate(today(new Date(r.ts))):""} ${typeof ftime==="function"?ftime(r.ts):""}</small></div>
  ${r.it?`<button type="button" class="sbb-re" data-sbbre="${E(r.itemId)}" aria-label="भाव बदलें">✏️</button>`:""}</div>`};
SBB.rowHTML=rowR;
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
/* भाग A: एक लाइन, 64px — पुराने .few/flex-wrap नियम यहाँ बेअसर */
html body #btabs.sbb-bar{display:grid!important;grid-template-columns:minmax(0,1fr) auto auto;align-items:stretch;gap:6px!important;flex-wrap:nowrap!important;height:64px;padding:4px 0 6px!important;position:relative;overflow:visible}
html body #btabs.sbb-bar[hidden]{display:none!important}
html body #btabs.sbb-bar #bts{display:flex!important;flex-wrap:nowrap!important;gap:6px!important;overflow-x:auto!important;overflow-y:hidden;scrollbar-width:none;max-width:none!important;min-width:0;flex:none!important;align-items:stretch;padding:6px 3px 2px;scroll-behavior:smooth;
  -webkit-mask-image:linear-gradient(90deg,transparent 0,#000 0,#000 100%,transparent 100%);mask-image:none}
html body #btabs.sbb-bar #bts::-webkit-scrollbar{display:none}
html body #btabs.sbb-l #bts{-webkit-mask-image:linear-gradient(90deg,transparent 0,#000 18px);mask-image:linear-gradient(90deg,transparent 0,#000 18px)}
html body #btabs.sbb-r #bts{-webkit-mask-image:linear-gradient(90deg,#000 calc(100% - 22px),transparent);mask-image:linear-gradient(90deg,#000 calc(100% - 22px),transparent)}
html body #btabs.sbb-l.sbb-r #bts{-webkit-mask-image:linear-gradient(90deg,transparent 0,#000 18px,#000 calc(100% - 22px),transparent);mask-image:linear-gradient(90deg,transparent 0,#000 18px,#000 calc(100% - 22px),transparent)}
html body #btabs.sbb-bar .sbb-ch{position:relative;flex:0 0 78px!important;width:78px;min-width:0!important;max-width:84px;display:flex!important;flex-direction:column;justify-content:center;align-items:flex-start;gap:1px;padding:3px 7px!important;border-radius:12px!important;border:1.5px solid rgba(255,255,255,.55)!important;background:rgba(255,255,255,.08)!important;color:#fff!important;text-align:left;overflow:visible}
html body #btabs.sbb-bar .sbb-ch>span{font-size:11.5px!important;font-weight:700!important;line-height:1.15;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;opacity:.92}
html body #btabs.sbb-bar .sbb-ch>small{display:flex!important;flex-direction:column;font-size:inherit!important;line-height:1.05;min-width:0;max-width:100%}
html body #btabs.sbb-bar .sbb-ch>small b{font-size:16px;font-weight:900;font-variant-numeric:tabular-nums;white-space:nowrap}
html body #btabs.sbb-bar .sbb-ch>small i{font-style:normal;font-size:10px;font-weight:700;opacity:.85;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
html body #btabs.sbb-bar .sbb-ch[aria-pressed="true"]{background:linear-gradient(160deg,#fb923c,#ea580c)!important;border-color:#fdba74!important;box-shadow:0 3px 10px rgba(234,88,12,.4)}
html body #btabs.sbb-bar .sbb-ch .bx{position:absolute;top:-6px;right:-5px;width:20px!important;height:20px!important;border-radius:50%;background:#111827!important;color:#fff!important;opacity:1!important;font-size:10px!important;line-height:20px;padding:0;border:1.5px solid #fff!important;z-index:2}
html body #btabs.sbb-bar #bcust{display:flex!important;flex-wrap:nowrap!important;gap:6px!important;background:transparent!important;box-shadow:none!important;padding:0!important;flex:none!important;min-width:0;border-radius:0}
html body #btabs.sbb-bar .sbb-t{position:relative;flex:none;width:58px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;border-radius:12px;border:1.5px solid rgba(255,255,255,.28);background:rgba(255,255,255,.16);color:#fff;padding:2px;cursor:pointer;
  transition:opacity .2s,width .25s,margin .25s,padding .25s,border-width .25s}
html body #btabs.sbb-bar .sbb-t span{font-size:19px;line-height:1.05}
html body #btabs.sbb-bar .sbb-t small{font-size:11px;font-weight:800;line-height:1.05;text-align:center;white-space:normal}
html body #btabs.sbb-bar .sbb-t b{position:absolute;top:-6px;right:-4px;min-width:19px;height:19px;padding:0 4px;border-radius:99px;background:#dc2626;color:#fff;font-size:11px;line-height:19px;font-weight:900;border:1.5px solid #fff}
html body #btabs.sbb-bar .sbb-new{width:40px;border-style:dashed;background:transparent}html body #btabs.sbb-bar .sbb-new span{font-size:24px;font-weight:800}
html body #btabs.sbb-bar .sbb-jp{gap:0;padding:2px 1px}html body #btabs.sbb-bar .sbb-jp span{font-size:15px;line-height:1.1;margin-bottom:1px}
html body #btabs.sbb-bar .sbb-jp small{font-size:10px;font-weight:800;line-height:1.12;white-space:nowrap}
html body #btabs.sbb-bar .sbb-sx{border-color:rgba(134,239,172,.75);background:rgba(34,197,94,.24)}
html body #btabs.sbb-bar .sbb-sx small{font-size:10.5px;line-height:1.05;word-break:keep-all}
html body #btabs.sbb-bar .sbb-sx[aria-pressed="true"]{background:#15803d;border-color:#bbf7d0;box-shadow:0 3px 10px rgba(21,128,61,.45)}
.sbb-jpop{max-width:420px}.sbb-jh{display:flex;align-items:center;justify-content:space-between;gap:8px}.sbb-jh b{font-size:16px;color:var(--ink)}
.sbb-jh .x{min-width:40px;min-height:40px}
.sbb-jg{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.sbb-jo{position:relative;display:grid;justify-items:center;align-content:center;gap:2px;min-height:96px;padding:10px 6px;border-radius:14px;border:1.5px solid var(--line,#e3e5f0);background:var(--surface,#fff);color:var(--ink);text-align:center;cursor:pointer;font:inherit}
.sbb-jo span{font-size:26px;line-height:1.1}.sbb-jo b{font-size:15.5px;font-weight:800}.sbb-jo small{font-size:12px;color:var(--muted);line-height:1.25}
.sbb-jo.dm{grid-column:1/-1;min-height:64px;grid-template-columns:auto 1fr;justify-items:start;text-align:left;column-gap:10px}.sbb-jo.dm span{grid-row:1/3}.sbb-jo.dm b,.sbb-jo.dm small{grid-column:2}
.sbb-jo:active{transform:scale(.97)}.sbb-jo:focus-visible{outline:3px solid var(--accent,#ff7a1a);outline-offset:2px}
.sbb-jo em{position:absolute;top:6px;right:6px;min-width:24px;height:22px;padding:0 6px;border-radius:99px;background:#c42f28;color:#fff;font:900 12px/22px inherit;font-style:normal}
html body #btabs.sbb-bar .sbb-t.sbb-off{opacity:0;width:0;padding:0;border-width:0;margin-left:-6px;pointer-events:none;overflow:hidden}
html body #btabs.sbb-bar .ptsp{align-self:center}
html body #btabs.sbb-bar #xyBtn{width:58px!important;min-height:0!important;margin:0!important;align-self:stretch}
html body #btabs.sbb-bar .sbb-t:active,html body #btabs.sbb-bar .sbb-ch:active{transform:scale(.96)}
#sbbHint{position:fixed;left:12px;right:12px;bottom:90px;z-index:98;background:#111827;color:#fff;border-radius:16px;padding:12px 14px;font:600 14.5px/1.4 inherit;box-shadow:0 8px 24px rgba(0,0,0,.35);display:none;gap:8px;align-items:center}
#sbbHint.on{display:flex;animation:spcB .3s}#sbbHint b{flex:none;color:#fbbf24}#sbbHint button{margin-left:auto;flex:none;border:0;border-radius:10px;padding:7px 12px;background:#f97316;color:#fff;font:800 13px inherit}
.sbb-cf{display:grid;gap:6px;margin:4px 0 8px}.sbb-cf label{display:flex;align-items:center;gap:6px;border:1px solid var(--line,#ddd);border-radius:12px;padding:0 10px;background:var(--surface,#fff)}
.sbb-cf input{flex:1;min-width:0;border:0;outline:0;background:transparent;color:var(--ink);font:700 17px inherit;padding:11px 0}
.sbb-ck{margin:0 0 8px;border:1.5px dashed var(--line,#ccc);border-radius:12px;padding:6px 10px}.sbb-ck summary{cursor:pointer;font-weight:700;list-style:none}.sbb-ck summary em{float:right;font-style:normal;color:var(--muted);font-size:12.5px}
#sbbFlash.new,#sbbFlash.back{display:grid;justify-items:center;gap:2px;min-width:250px;max-width:86vw}#sbbFlash b{font-size:20px}
#sbbFlash .sbf-svg{margin:-4px 0 2px}#sbbFlash.on.new .sbf-paper{animation:sbfOut .7s cubic-bezier(.2,.8,.2,1) both}
@keyframes sbfOut{from{transform:translateY(-34px);clip-path:inset(0 0 100% 0)}to{transform:none;clip-path:inset(0 0 0 0)}}
#sbbFlash .sbf-ic{font-size:30px;line-height:1}
#bts .sbb-pop{animation:sbbPop .45s ease-out}@keyframes sbbPop{0%{transform:scale(.85)}60%{transform:scale(1.08)}100%{transform:none}}
#sbbEmpty{display:flex;align-items:center;gap:10px;margin:6px 0 8px;padding:9px 12px;border-radius:14px;border:1.5px dashed color-mix(in srgb,var(--accent,#f97316) 55%,transparent);background:color-mix(in srgb,var(--accent,#f97316) 7%,var(--surface,#fff));color:var(--ink)}
#sbbEmpty svg{flex:none;color:var(--accent,#f97316)}#sbbEmpty b{display:block;font-size:14px}#sbbEmpty small{font-size:12px;color:var(--muted)}
#sbbEmpty .sbe-ln{animation:sbeScan 1.6s ease-in-out infinite}@keyframes sbeScan{0%,100%{transform:translateY(-9px)}50%{transform:translateY(9px)}}
#sbbDone{position:fixed;left:50%;top:38%;transform:translate(-50%,-50%) scale(.85);opacity:0;pointer-events:none;z-index:99;display:grid;justify-items:center;gap:2px;background:rgba(22,101,52,.95);color:#fff;border-radius:22px;padding:14px 26px;transition:.2s}
#sbbDone.on{opacity:1;transform:translate(-50%,-50%) scale(1)}#sbbDone i{font-style:normal;font-size:34px;line-height:1;width:52px;height:52px;border-radius:50%;display:grid;place-items:center;background:#22c55e;animation:sbbPop .5s}
#sbbDone b{font-size:22px}#sbbDone small{font-size:13px;opacity:.9}
@media (prefers-reduced-motion:reduce){#sbbFlash .sbf-paper,#sbbEmpty .sbe-ln,#bts .sbb-pop,#sbbDone i{animation:none!important}}
#sbbFlash{position:fixed;left:50%;top:40%;transform:translate(-50%,-50%) scale(.9);opacity:0;pointer-events:none;z-index:99;background:rgba(17,24,39,.92);color:#fff;border-radius:18px;padding:14px 22px;font:800 22px inherit;text-align:center;transition:.18s}
#sbbFlash small{display:block;font-size:13px;font-weight:600;opacity:.85;margin-top:3px}#sbbFlash.on{opacity:1;transform:translate(-50%,-50%) scale(1)}
.sbb-rc{margin:0 0 10px;border:2px solid #a78bfa}.sbb-rc.bad{border-color:#dc2626}.sbb-rh{display:flex;justify-content:space-between;gap:8px;align-items:baseline;margin:0 0 6px}.sbb-rh span{font-size:12.5px;color:var(--muted)}.sbb-rh em{color:#dc2626;font-style:normal;font-weight:800}
.sbb-rr{display:grid;grid-template-columns:44px 1fr 40px;gap:8px;align-items:center;padding:6px 0;border-top:1px solid var(--line,#eee)}.sbb-rr.bad .sbb-rm b{color:#dc2626}
.sbb-ri{width:44px;height:44px;border-radius:10px;overflow:hidden;display:grid;place-items:center;background:var(--chip-bg,#f3f4f6);font-size:22px}.sbb-ri img{width:100%;height:100%;object-fit:cover}
.sbb-rm{display:grid;gap:2px;min-width:0}.sbb-rm b{font-size:13.5px;line-height:1.2}.sbb-rm small{font-size:12px;color:var(--muted)}.sbb-rm strong{color:var(--ink);font-size:14px}.sbb-rm s{opacity:.7}
.sbb-rm i{font-style:normal;font-weight:800;padding:0 5px;border-radius:6px}.sbb-rm i.dn{background:#fee2e2;color:#b91c1c}.sbb-rm i.up{background:#dcfce7;color:#15803d}.sbb-rm u{text-decoration:none;font-weight:700}.sbb-rm u.r{color:#dc2626}
.sbb-fc{font-style:normal;font-size:10.5px;font-weight:900;padding:1px 6px;border-radius:6px;margin-right:2px;background:#ede9fe;color:#6d28d9}.sbb-fc.mrp{background:#dbeafe;color:#1d4ed8}.sbb-fc.rack{background:#ccfbf1;color:#0f766e}.sbb-fc.cost{background:#fef3c7;color:#92400e}
.sbb-re{border:0;border-radius:10px;height:38px;background:var(--chip-bg,#eef2ff);font-size:17px}.sbb-all{margin-top:4px}
.sbb-clip{max-height:420px;overflow:hidden;position:relative}.sbb-clip:after{content:"";position:absolute;left:0;right:0;bottom:0;height:56px;background:linear-gradient(transparent,var(--bg,#fff));pointer-events:none}
.sbb-clip.open{max-height:none}.sbb-clip.open:after{display:none}.sbb-more{display:block;width:100%;margin:4px 0 12px;border:1.5px solid var(--line,#ddd);background:var(--surface,#fff);color:var(--ink);border-radius:12px;padding:9px;font:700 14px inherit}`;
document.head.appendChild(css);
})();
