/* 177 वेट कैंटीन — 💾 पहले बिल सेव, फिर 💰 भुगतान (सेटल); ✏️ सेव के बाद बिल बदलना (सिर्फ़ मात्रा/नया सामान, भाव पक्के) + बदलाव का पूरा हिसाब */
(function(){
"use strict";
const SB=window.SB={};
const num=v=>{const n=parseFloat(String(v??"").replace(",","."));return isFinite(n)?n:0};
const FV=()=>window.firebase&&firebase.firestore&&firebase.firestore.FieldValue;
const outboxGet=()=>{try{return JSON.parse(localStorage.getItem("se_outbox")||"[]")}catch(e){return []}};
const outboxSet=o=>{try{localStorage.setItem("se_outbox",JSON.stringify(o))}catch(e){}};
const findBill=no=>(S.dayBills||[]).find(b=>b.no===no)||(SB._old||[]).find(b=>b.no===no);
/* ⏳ 11-12-2026 (ऑडिट-2 बात 14): पिछले 6 दिन के "भुगतान बाकी" बिल भी सूची में (पहले अगले दिन गायब) — हर दिन से सिर्फ़ settled==false वाले पढ़ता है */
const dAdd=(d,n)=>{const x=new Date(d+"T12:00:00");x.setDate(x.getDate()+n);return today(x)};
SB._old=[];SB._oldT=0;
SB.loadOld=async function(force){if(S.demo||!S.db)return;if(!force&&Date.now()-SB._oldT<10*60000)return;SB._oldT=Date.now();const L=[];
  await Promise.all([1,2,3,4,5,6].map(async k=>{const d=dAdd(today(),-k);try{const q=await S.db.collection("days/"+d+"/bills").where("settled","==",false).get();q.docs.forEach(x=>L.push({date:d,...x.data(),no:x.data().no||x.id}))}catch(e){}}));
  SB._old=L.filter(b=>!b.cancelled).sort((a,b)=>num(a.ts)-num(b.ts));try{SB.tick()}catch(e){}};
/* 23-11: जिस बिल की रद्द-अर्ज़ी विक्रम जी के पास है, वह "भुगतान बाकी" में नहीं (उसका फ़ैसला मालिक के पास) */
const crOf=no=>window.SF&&SF.crOf?SF.crOf(no):null;
const unpaid=()=>(SB._old||[]).filter(b=>b.date!==today()).concat(S.dayBills||[]).filter(b=>b.settled===false&&!b.cancelled&&!(SB._hold&&SB._hold.no===b.no)&&(b.date===today()||b.date>=dAdd(today(),-6))&&!crOf(b.no));
SB.unpaid=unpaid;
/* सर्वर पर या फोन (बिना नेट) में बिल बदलो */
SB.patchBill=(b,ch)=>patchBill(b,ch);
SB.inOutbox=no=>outboxGet().some(x=>x.bill.no===no&&!(x.done&&x.done.b));
SB.waNotice=(txt,ph)=>{try{if(window.SE&&SE.wa)SE.wa(ph,txt);else location.href=waLink(txt,ph)}catch(e){}};
async function patchBill(b,ch){
  Object.assign(b,ch);
  const o=outboxGet();const i=o.findIndex(x=>x.bill.no===b.no);
  if(i>-1&&!(o[i].done&&o[i].done.b)){Object.assign(o[i].bill,ch);
    /* 🏁 बिल अभी सर्वर पर जा ही रहा है → पुराना रूप पहुँचेगा; यह बदलाव उसके ठीक बाद (index.html lateOb) */
    if((S._inflight&&S._inflight[b.no])||(typeof flushing!=="undefined"&&flushing))o[i].late={...(o[i].late||{}),...ch};
    outboxSet(o);return}
  if(S.demo||!S.db)return;
  await S.db.doc("days/"+b.date+"/bills/"+b.no).update(ch);
}
const sumLines=L=>r2(L.reduce((a,l)=>a+num(l.amt),0));
const lineTxt=l=>l.name+" "+lq(l);

/* ================= 💰 भुगतान (सेटल) ================= */
SB.settleSheet=function(b,offline){
  if(!b)return;
  {const cr=crOf(b.no);if(cr&&!b.cancelled){if(S.isOwner&&window.SF&&SF.crSheet){SF.crSheet(cr.id);return}
    toast("⏳ इस बिल को रद्द करने की अर्ज़ी विक्रम जी के पास है — उनके फ़ैसले तक भुगतान/बदलाव नहीं");return}}
  const tot=num(b.total);
  /* 11-12-2026 (विक्रम जी, फ़ैसला 7): पहले से कुछ चुना न रहे — साथी नकद/UPI/उधार ख़ुद चुने (पहले "UPI" चुना रहता था, नकद बिल UPI में चढ़ जाता था) */
  const st={pay:b._np||(b.mode==="udhar"&&b.partyId)?"udhar":"",given:"",cashPart:"",partyId:b._np||b.partyId||"",q:"",ph:"",why:""};delete b._np;
  const draw=()=>{
    const party=S.parties.find(p=>p.id===st.partyId);
    const needParty=st.pay==="udhar"||st.pay==="split";
    let ui="";
    if(!st.pay)ui=upiId()?`<p class="note sb-upin">📱 UPI: पैसा आने का मैसेज देखकर ही दबाएँ · 💵 नकद मिले तो नकद ही दबाएँ</p>`:`<div class="warn">UPI ID सेटिंग में नहीं है</div>`;
    if(st.pay==="cash"){const g=num(st.given);ui=`<div class="sb-line">💵 दिए ₹<input class="inp" id="sbGiven" inputmode="decimal" value="${esc(st.given)}" placeholder="ज़रूरी नहीं" aria-label="ग्राहक ने कितने दिए"><span>→ लौटाने <b id="sbChg">${g>0?rs(Math.max(0,r2(g-tot))):"—"}</b></span></div>`}
    if(st.pay==="split")ui=`<div class="sb-line">💵 अभी नकद ₹<input class="inp" id="sbCash" inputmode="decimal" value="${esc(st.cashPart)}" aria-label="अभी कितना नकद मिला"><span>→ उधार <b style="color:var(--chili)">${rs(Math.max(0,r2(tot-num(st.cashPart))))}</b></span></div>`;
    if(needParty){
      const q=st.q.trim().toLowerCase();const L=S.parties.filter(p=>!q||(p.name||"").toLowerCase().includes(q)||String(p.phone||"").includes(q)||String(p.qtr||"").toLowerCase().includes(q)).slice(0,6);
      ui+=party?SB.udCheckHTML(party,SB.udAmt(b,st),st)
        :`<div class="udbox"><b>उधार किसके नाम?</b><input class="inp" id="sbPq" placeholder="नाम, यूनिट या मोबाइल से खोजें" value="${esc(st.q)}" autocomplete="off">
          <div class="udlist">${L.map(p=>`<button data-sbp="${esc(p.id)}"><div>${esc(p.name)}<br><span>${p.qtr?esc(p.qtr)+" · ":""}${esc(p.phone||"नंबर नहीं")}</span></div><span>${bal(p.id)>0?"बाकी "+rs(bal(p.id)):"साफ़"}</span></button>`).join("")||'<p class="note" style="margin:4px">कोई नहीं मिला</p>'}</div>
          <button class="big ghost" data-sbnewp>+ नया उधार खाता</button></div>`;
    }
    const ok=!!st.pay&&!(needParty&&!party);
    const udBtn=needParty&&party?"📒 "+rs(SB.udAmt(b,st))+" उधार पक्का करें — "+party.name:"";
    const big=udBtn?udBtn:st.pay==="split"?"✓ सेव + सेटल · नकद "+rs(Math.min(tot,num(st.cashPart)))+" + उधार":"✓ सेव + सेटल "+rs(tot);
    $("#sheet").innerHTML=`<div class="scrim" data-close><div class="sheet px sb1" role="dialog" aria-label="बिल और भुगतान"><div class="grab"></div>
    <div class="sh-head ppc-sh"><h3>🧾 बिल <small class="note">· ${esc(b.no)}</small> <span class="sb-ok">${offline||b.pending?"📴 फोन में सेव":"✓ सेव"}</span></h3>${(S.cancelReqs||[]).some(r=>r.no===b.no)?'<span class="sb-cx wait">⏳ रद्द अर्ज़ी गई</span>':'<button class="sb-cx" data-sbcancel>🚫 रद्द</button>'}<button class="x" data-close aria-label="बंद करें">✕</button></div>
    ${SF.compactPaperHTML(b,{qr:true,qrId:"sbqr",tap:true,hint:st.pay})}
    <div class="paym paym3" role="group" aria-label="भुगतान का दूसरा तरीका">${[["udhar","📒","उधार"],["split","🔀","नकद+उधार"],["cash","🧮","छुट्टा गिनें"]].map(([k,i,v])=>`<button data-sbpay="${k}" aria-pressed="${st.pay===k}"><i>${i}</i>${v}</button>`).join("")}</div>
    ${ui}
    <div class="sb-act4"><button data-sbedit2><i>✏️</i>एडिट</button><button data-sbphoto><i>📷</i>फोटो${b.photoN?" ("+b.photoN+")":""}</button><button data-sbshare class="wa" aria-label="WhatsApp पर भेजें"><i class="wa-i"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="#fff" d="M4 4h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9l-5 4v-4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z"/><path fill="#25d366" d="M7 9h10v1.6H7zM7 12h7v1.6H7z"/></svg></i>WhatsApp</button><button data-sbprint><i>🖨️</i>प्रिंट</button></div>
    ${st.pay?`<div class="sb-bot"><button class="big ghost" data-sbpay="">‹ वापस</button><button class="big" data-sbok ${ok?"":"disabled"}>${esc(big)}</button></div>`
      :`<div class="sb-bot sb-one"><button class="big ghost sb-nx" data-sblater aria-label="नया ग्राहक — इस बिल का भुगतान बाद में"><i>➕</i><small>नया ग्राहक</small></button><button class="sb-c" data-sbone="cash"><i>💵</i><span>नकद मिला<b>${rs(tot)}</b></span></button><button class="sb-u" data-sbone="upi" ${upiId()?"":"disabled"}><i>📱</i><span>UPI आ गया<b>${rs(tot)}</b></span></button></div>`}
    </div></div>`;
    if(window.SF&&SF.drawPaperQR)SF.drawPaperQR(b,"sbqr",240);
  };
  draw();
  const sh=$("#sheet");
  sh.oninput=e=>{if(e.target.id==="sbUph"){st.ph=e.target.value;return}if(e.target.id==="sbUwhy"){st.why=e.target.value;return}if(e.target.id==="sbPq"){st.q=e.target.value;const pos=e.target.selectionStart;draw();const f=$("#sbPq");if(f){f.focus();try{f.setSelectionRange(pos,pos)}catch(x){}}}};
  sh.onchange=e=>{if(e.target.id==="sbCash"){st.cashPart=e.target.value;draw()}};
  const _oi=sh.oninput;sh.oninput=e=>{if(e.target.id==="sbGiven"){st.given=e.target.value;const g=num(st.given),c=$("#sbChg");if(c)c.textContent=g>0?rs(Math.max(0,r2(g-tot))):"—";return}_oi(e)};
  sh.onclick=async e=>{
    if(e.target.matches("[data-close]")||e.target.closest("[data-sblater]")){closeSheet();if(e.target.closest("[data-sblater]"))toast("⏳ बिल "+b.no+" रुका है — ऊपर \"भुगतान बाकी\" में · नया ग्राहक शुरू करें");try{renderPane()}catch(x){}return}
    const rw=e.target.closest("[data-sbrow]");if(rw){SB.editSheet(b);return}
    if(e.target.closest("[data-sbcancel]")){SB.cancelSheet(b);return}
    if(e.target.closest("[data-sbphoto]")){if(window.SF&&SF.addBillPhoto)SF.addBillPhoto(b,()=>{const x=sh.querySelector("[data-sbphoto]");if(x)x.innerHTML="<i>📷</i>फोटो ("+b.photoN+")"});return}
    if(e.target.closest("[data-sbshare]")){const p=S.parties.find(x=>x.id===st.partyId);if(window.SF)SF.shareBill(b,(p&&p.phone)||b.custPhone,false);return}
    if(e.target.closest("[data-sbprint]")){if(typeof printBill==="function")printBill(b);return}
    const o1=e.target.closest("[data-sbone]");if(o1){if(!o1.disabled)SB.oneTap(b,o1.dataset.sbone);return}
    const p=e.target.closest("[data-sbpay]");if(p){st.pay=st.pay===p.dataset.sbpay?"":p.dataset.sbpay;draw();if(st.pay==="cash"){const g=$("#sbGiven");if(g)g.focus()}return}
    const pp=e.target.closest("[data-sbp]");if(pp){st.partyId=pp.dataset.sbp;draw();return}
    if(e.target.closest("[data-sbpch]")){st.partyId="";st.ph="";st.why="";draw();return}
    if(e.target.closest("[data-sbnewp]")){openNewParty(id=>{b._np=id;setTimeout(()=>SB.settleSheet(b),50)});return}
    if(e.target.closest("[data-sbedit2]")){SB.editSheet(b);return}
    if(e.target.closest("[data-sbok]")){
      if(!st.pay)return;
      const party=S.parties.find(p=>p.id===st.partyId);
      if((st.pay==="udhar"||st.pay==="split")&&party){const c=SB.udCheck(party,SB.udAmt(b,st));
        if(st.pay==="split"&&!(SB.udAmt(b,st)>0)){toast("नकद पूरा मिल गया — 💵 नकद चुनें");return}
        if(c.noPh&&SB.ph10(st.ph).length!==10){toast("📱 "+party.name+" का 10 अंक का मोबाइल नंबर डालें");const f=$("#sbUph");if(f)f.focus();return}
        if((c.over||c.stale)&&String(st.why).trim().length<3){toast("⚠ उधार क्यों दिया — वजह लिखें");const f=$("#sbUwhy");if(f)f.focus();return}}
      await doSettle(b,st)}
  };
};
/* ================= 📒 उधार का पक्का रास्ता ================= */
SB.ph10=v=>String(v||"").replace(/\D/g,"").slice(-10);
SB.udAmt=(b,st)=>st.pay==="udhar"?num(b.total):st.pay==="split"?Math.max(0,r2(num(b.total)-Math.min(num(b.total),num(st.cashPart)))):0;
SB.udLimit=p=>+p.limit>0?+p.limit:(+(S.settings&&S.settings.udLimit)>0?+S.settings.udLimit:2000);
SB.udCheck=function(p,amt){
  const L=(S.ledger||[]).filter(l=>l.partyId===p.id);const before=bal(p.id),after=r2(before+num(amt)),lim=SB.udLimit(p);
  const lj=L.filter(l=>l.type!=="udhar").sort((a,b)=>(b.ts||0)-(a.ts||0))[0];
  const first=L.filter(l=>l.type==="udhar").sort((a,b)=>(a.ts||0)-(b.ts||0))[0];
  const since=lj?lj.ts:(first?first.ts:0);const days=since?Math.floor((Date.now()-since)/864e5):0;
  return {before,after,lim,lastJama:lj||null,days,noPh:SB.ph10(p.phone).length!==10,over:after>lim,stale:before>0&&days>30};
};
SB.udCheckHTML=function(p,amt,st){
  const c=SB.udCheck(p,amt);
  return `<div class="ud-chk ${c.over||c.stale?"bad":""}">
    <div class="ud-h">📒 <b>${esc(p.name)}</b>${p.qtr?` <span class="note">· क्वार्टर ${esc(p.qtr)}</span>`:""}<button class="lnk" data-sbpch>बदलें</button></div>
    <div class="ud-g"><span>अभी बाकी<b>${rs(c.before)}</b></span><span>+ यह उधार<b>${rs(amt)}</b></span><span>बिल के बाद<b class="${c.over?"red":""}">${rs(c.after)}</b></span></div>
    <p class="note" style="margin:4px 0 0">💵 आख़िरी जमा: ${c.lastJama?`<b>${fdate(c.lastJama.date)}</b> (${c.days} दिन पहले) · ${rs(c.lastJama.amt)}`:`<b>कभी नहीं</b>${c.days?` · पहला उधार ${c.days} दिन पहले`:""}`} · सीमा ${rs(c.lim)}</p>
    ${c.noPh?`<label class="fld" style="margin-top:6px">📱 मोबाइल नंबर (ज़रूरी — पर्ची इसी पर जाएगी)<input class="inp" id="sbUph" inputmode="tel" maxlength="14" placeholder="10 अंक" value="${esc(st.ph)}" autocomplete="off"></label>`:`<p class="note" style="margin:2px 0 0">📱 ${esc(p.phone)}</p>`}
    ${c.over?`<p class="ud-w">⚠ बिल के बाद बाकी ${rs(c.after)} — सीमा ${rs(c.lim)} से ज़्यादा</p>`:""}
    ${c.stale?`<p class="ud-w">⚠ ${c.lastJama?c.days+" दिन से कुछ जमा नहीं हुआ":"इन्होंने आज तक कुछ जमा नहीं किया"} — ${rs(c.before)} पहले से बाकी</p>`:""}
    ${c.over||c.stale?`<label class="fld" style="margin-top:4px">फिर भी उधार क्यों दे रहे हैं? (विक्रम जी देखेंगे)<input class="inp" id="sbUwhy" placeholder="जैसे विक्रम जी ने हाँ कहा / कल पैसे देंगे" value="${esc(st.why)}" autocomplete="off"></label>`:""}
  </div>`;
};
SB.udSendHTML=function(b){
  const p=S.parties.find(x=>x.id===b.partyId);const ph=SB.ph10(p&&p.phone);
  if(!(num(b.pay&&b.pay.udhar)>0)||!p)return "";
  if(ph.length!==10)return `<div class="ud-send"><p class="ud-w" style="margin:0">⚠ ${esc(p.name)} का नंबर नहीं है — पर्ची नहीं जा सकती</p></div>`;
  return `<div class="ud-send">${b.udSent?`<p class="note" style="margin:0 0 6px;color:#0b7a35;font-weight:700">✓ उधार की पर्ची ${ftime(b.udSent)} पर भेजी गई</p>`:`<p class="ud-w" style="margin:0 0 6px">ग्राहक को पर्ची ज़रूर भेजें — यही उधार का सबूत है</p>`}
    <a class="big" data-udsend="${esc(b.no)}" style="background:#25d366;color:#04230f" target="_blank" rel="noopener" href="${waLink(receiptText(b),ph)}">💬 ${esc(p.name)} को उधार की पर्ची ${b.udSent?"फिर ":""}भेजें</a></div>`;
};
document.addEventListener("click",e=>{const a=e.target.closest("[data-udsend]");if(!a)return;const b=findBill(a.dataset.udsend)||SB._lastUd;if(b&&!b.udSent){patchBill(b,{udSent:Date.now()}).catch(()=>{})}});
SB.udharHTML=function(){
  if(!S.isOwner)return "";
  const L=(S.dayBills||[]).filter(b=>!b.cancelled&&num(b.pay&&b.pay.udhar)>0);if(!L.length)return "";
  const nos=L.filter(b=>!b.udSent).length,fl=L.filter(b=>b.udChk&&(b.udChk.over||b.udChk.stale)).length;
  return `<div class="card2" style="border:2px solid var(--chili)"><h3>📒 आज का उधार — जाँच (${L.length} बिल · ${rs(r2(L.reduce((a,b)=>a+num(b.pay.udhar),0)))})</h3>
  ${nos||fl?`<p class="ud-w" style="margin:0 0 6px">${nos?nos+" बिल की पर्ची ग्राहक को नहीं गई":""}${nos&&fl?" · ":""}${fl?fl+" बिल सीमा/पुराने बकाये के बाद भी दिए":""}</p>`:""}
  ${L.map(b=>{const c=b.udChk||{};return `<div class="creq-row" data-skob="${esc(b.no)}" data-skd="${esc(b.date||"")}" role="button" tabindex="0" style="cursor:pointer"><div><b>${esc(b.partyName||"")} · ${rs(b.pay.udhar)}</b><span class="note">${esc(b.no)} · ${ftime(b.ts)} · बिल ${esc(b.byName||"")}${c.after!=null?" · अब बाकी "+rs(c.after):""}</span>
    <span>${b.udSent?"✅ पर्ची गई":"❌ पर्ची नहीं गई"}${c.over?" · ⚠ सीमा "+rs(c.lim)+" पार":""}${c.stale?" · ⚠ "+(c.days||"")+" दिन से जमा नहीं":""}${c.newPh?" · 📱 नंबर अभी डाला":""}</span>${c.why?`<span>📝 ${esc(c.why)}</span>`:""}</div></div>`}).join("")}</div>`;
};
/* सेव होते ही: अलग रसीद वाली स्क्रीन नहीं — सीधे खाली बिलिंग, संदेश + बीप + कंपन; उधार हो तो सिर्फ़ "पर्ची भेजें" की छोटी पट्टी */
SB.afterSettle=function(b){
  const p=b.pay||{};const how=[p.upi?"UPI "+rs(p.upi):"",p.cash?"नकद "+rs(p.cash):"",p.udhar?"उधार "+rs(p.udhar):""].filter(Boolean).join(" + ");
  closeSheet();try{renderPane()}catch(x){}
  try{beep(true)}catch(x){}try{navigator.vibrate&&navigator.vibrate(60)}catch(x){}
  toast("✓ बिल "+b.no+" सेव · "+how+(b.pending?" · 📴 नेट आते ही जाएगा":""));
  if(num(p.udhar)>0)SB.udSlipSheet(b);
};
/* ⚡ एक दबाव में भुगतान (24-12 दौर 2). जड़ (14 दिन की गिनतियाँ, ब्योरा निजी रिपो में): गल्ले में दर्ज से ज़्यादा नकद मिलता था — ग्राहक नकद देता था और आदत से "UPI" दबता था।
   अब दो बराबर बड़े, अलग रंग के बटन: 💵 नकद मिला (हरा) · 📱 UPI आ गया (नीला) — एक ही दबाव (पहले दो)। ग़लत दब जाए तो 5 सेकंड "↩ बदलें"।
   नियमों में सेटल के बाद साथी भुगतान नहीं बदल सकता, इसलिए सर्वर पर 5 सेकंड बाद ही लिखता है: रुका भुगतान फ़ोन की याद (se_set1) में; अगला बिल/ऐप पीछे/बंद = उसी पल पक्का;
   ऐप बीच में मर जाए तो खुलते ही पक्का। ⛔ बिल पहले ही सेव है — इससे बिलिंग कभी नहीं रुकती। जाँच tests/ektap.py */
const IST=t=>new Date(+t+19800000).toISOString().slice(0,10);
const H1="se_set1";SB.HOLD=5000;SB._hold=null;
SB.oneTap=function(b,k){SB.holdNow();SB._hold={no:b.no,date:b.date||today(),k,ts:Date.now(),b};try{localStorage.setItem(H1,JSON.stringify({no:b.no,date:b.date||today(),k,ts:Date.now()}))}catch(e){}
  closeSheet();try{renderPane()}catch(x){}try{beep(true)}catch(x){}try{navigator.vibrate&&navigator.vibrate(60)}catch(x){}
  let el=document.getElementById("sbHold");if(!el){el=document.createElement("div");el.id="sbHold";el.setAttribute("role","status");document.body.appendChild(el)}
  el.className=k==="cash"?"c":"u";el.innerHTML=`<span>${k==="cash"?"💵 नकद":"📱 UPI"} <b>${rs(b.total)}</b> <small>${esc(b.no)}${b.pending?" · 📴":""}</small></span><button type="button" data-sbundo>↩ बदलें</button><i style="animation-duration:${SB.HOLD}ms"></i>`;
  clearTimeout(SB._ht);SB._ht=setTimeout(()=>SB.holdNow(),SB.HOLD)};
/* रुका भुगतान अभी पक्का करो */
SB.holdNow=function(){const h=SB._hold;clearTimeout(SB._ht);const el=document.getElementById("sbHold");if(el)el.remove();if(!h)return null;SB._hold=null;
  return doSettle(h.b,{pay:h.k,ts:h.ts},true).then(ok=>{if(ok!==false)try{const j=JSON.parse(localStorage.getItem(H1)||"null");if(j&&j.no===h.no)localStorage.removeItem(H1)}catch(e){}return ok})};
SB.holdUndo=function(){const h=SB._hold;clearTimeout(SB._ht);SB._hold=null;const el=document.getElementById("sbHold");if(el)el.remove();try{localStorage.removeItem(H1)}catch(e){}if(h)SB.settleSheet(h.b)};
/* ऐप बीच में बंद हुआ था → वही भुगतान अब पक्का (बिल अभी भी बाकी हो तभी) */
SB.holdOld=async function(){let j=null;try{j=JSON.parse(localStorage.getItem(H1)||"null")}catch(e){}if(!j||SB._hold||Date.now()-j.ts>3*864e5)return false;
  let b=findBill(j.no);if(!b&&S.db&&!S.demo)try{const g=await S.db.doc("days/"+j.date+"/bills/"+j.no).get();if(g.exists)b={date:j.date,...g.data()}}catch(e){return false}
  if(!b)return false;if(b.settled===false&&!b.cancelled){const ok=await doSettle(b,{pay:j.k,ts:j.ts},true);if(ok===false)return false}try{localStorage.removeItem(H1)}catch(e){}return true};
document.addEventListener("click",e=>{if(e.target.closest&&e.target.closest("[data-sbundo]"))SB.holdUndo()});
document.addEventListener("visibilitychange",()=>{if(document.hidden)SB.holdNow()});addEventListener("pagehide",()=>SB.holdNow());
/* अगला काम शुरू = पिछला भुगतान पक्का (पट्टी रास्ते में न रहे) */
document.addEventListener("pointerdown",e=>{const h=SB._hold;if(h&&Date.now()-h.ts>600&&!(e.target.closest&&e.target.closest("#sbHold")))setTimeout(()=>{if(SB._hold===h)SB.holdNow()},0)},{passive:true,capture:true});
{const c=document.createElement("style");c.textContent=`.paym.paym3{grid-template-columns:repeat(3,1fr);gap:6px;margin:8px 0}.paym3 button{display:flex;align-items:center;justify-content:center;gap:5px;min-height:44px;padding:4px 4px;font-size:13px;white-space:nowrap;border-radius:12px;line-height:1.15}.paym3 button i{font-style:normal;font-size:18px}
html body .sheet .sb-bot.sb-one{display:grid;grid-template-columns:62px 1fr 1fr;gap:8px;align-items:stretch}.sb-one .sb-nx{display:grid;align-content:center;justify-items:center;gap:2px;min-height:64px;padding:4px 2px;margin:0}.sb-one .sb-nx i{font-style:normal;font-size:18px;line-height:1}.sb-one .sb-nx small{font-size:11px;line-height:1.1;font-weight:700}
.sb-c,.sb-u{display:flex;align-items:center;justify-content:center;gap:9px;min-height:64px;border:0;border-radius:16px;color:#fff;font:800 16px/1.15 var(--f-body);cursor:pointer;padding:4px 8px;text-align:left}.sb-c{background:#15803d}.sb-u{background:#1d4ed8}.sb-c i,.sb-u i{font-style:normal;font-size:26px}.sb-c b,.sb-u b{display:block;font:800 20px/1.1 var(--f-display);font-variant-numeric:tabular-nums}.sb-c span,.sb-u span{white-space:nowrap}@media(max-width:385px){.sb-c,.sb-u{font-size:14px;gap:6px;padding:4px 5px}.sb-c i,.sb-u i{font-size:21px}}.sb-c:active,.sb-u:active{transform:scale(.97)}.sb-u:disabled{opacity:.45}
#sbHold{position:fixed;left:50%;transform:translateX(-50%);top:calc(env(safe-area-inset-top,0px) + var(--hdrH,120px) + 8px);z-index:70;display:flex;align-items:center;gap:10px;max-width:calc(100vw - 20px);padding:7px 8px 9px 14px;border-radius:14px;color:#fff;background:#1d4ed8;box-shadow:0 8px 24px rgba(0,0,0,.28);font-size:15.5px;overflow:hidden}#sbHold.c{background:#15803d}
#sbHold span{white-space:nowrap}#sbHold b{font-size:18px}#sbHold small{opacity:.92;font-size:12.5px}#sbHold button{white-space:nowrap;flex:none;min-height:38px;padding:0 14px;border:0;border-radius:10px;background:#fff;color:#14281d;font-weight:800;font-size:14.5px;cursor:pointer}#sbHold>i{position:absolute;left:0;bottom:0;height:3px;width:100%;background:rgba(255,255,255,.75);transform-origin:left;animation:sbh linear forwards}@keyframes sbh{to{transform:scaleX(0)}}`;document.head.appendChild(c)}
setTimeout(function w(){try{if(typeof S!=="undefined"&&S.db&&S.uid&&!S.demo){SB.holdOld();return}}catch(e){}setTimeout(w,4000)},6000);
SB.udSlipSheet=function(b){
  $("#sheet").innerHTML=`<div class="scrim" data-close><div class="sheet px" role="dialog" aria-label="उधार की पर्ची"><div class="grab"></div>
  <div class="sh-head"><div><h3>📒 ${rs(b.pay.udhar)} उधार चढ़ा</h3><span class="note">${esc(b.partyName||"")} · खाते में कुल बाकी ${rs(bal(b.partyId))}</span></div><button class="x" data-close aria-label="बंद करें">✕</button></div>
  ${SB.udSendHTML(b)}
  <button class="big ghost" data-close style="margin-top:8px">आगे बढ़ें → नया बिल</button></div></div>`;
  $("#sheet").onclick=e=>{if(e.target.matches("[data-close]"))closeSheet()};
};
async function doSettle(b,st,quiet){
  const tot=num(b.total);const pay={cash:0,upi:0,udhar:0};
  if(st.pay==="cash")pay.cash=tot;else if(st.pay==="upi")pay.upi=tot;else if(st.pay==="udhar")pay.udhar=tot;else{const cp=Math.min(tot,num(st.cashPart));pay.cash=r2(cp);pay.udhar=r2(tot-cp)}
  const party=S.parties.find(p=>p.id===st.partyId);
  const ch={pay,payMode:st.pay,settled:true,settleTs:+st.ts||Date.now()};/* st.ts = दबाने का असली पल (एक दबाव/ऐप बीच में बंद) — गल्ले का "होना चाहिए" इसी समय से */
  if(pay.udhar>0&&party){ch.mode="udhar";ch.partyId=party.id;ch.partyName=party.name;
    const c=SB.udCheck(party,pay.udhar),ph=SB.ph10(st.ph);
    ch.udChk={before:c.before,after:c.after,lim:c.lim,days:c.days,over:c.over,stale:c.stale,...(c.over||c.stale?{why:String(st.why||"").trim()}:{}),...(c.noPh&&ph.length===10?{newPh:ph}:{})};
    if(c.noPh&&ph.length===10){party.phone=ph;try{if(!S.demo&&S.db)await S.db.collection("parties").doc(party.id).update({phone:ph})}catch(x){}}}
  try{
    await patchBill(b,ch);
    if(pay.udhar>0&&party){const ent={ts:b.ts,date:b.date,partyId:party.id,partyName:party.name,type:"udhar",amt:pay.udhar,billNo:b.no,by:S.uid||"",byName:biller()};
      if(S.demo)S.ledger.push({id:b.no,...ent});else{const o=outboxGet();const inBox=o.some(x=>x.bill.no===b.no&&!(x.done&&x.done.l));if(!inBox)await S.db.collection("ledger").doc(b.no).set(ent);if(!S.ledger.find(x=>x.id===b.no))S.ledger.push({id:b.no,...ent})}}
    if(pay.udhar>0)SB._lastUd=b;
    if(b.date&&b.date<today()&&pay.cash>0&&!(st.ts&&IST(st.ts)===b.date))await SB.lateCash(b,pay.cash);
    if(quiet){try{if(!document.querySelector("#sheet>*"))renderPane()}catch(x){}return true}
    SB.afterSettle(b);
  }catch(err){toast("सेटल नहीं हुआ: "+(err.code||err.message||"")+(quiet?" — बिल "+b.no+" \"भुगतान बाकी\" में है":""));if(quiet){b.settled=false;try{renderPane()}catch(x){}}return false}
}

/* 💵 पिछले दिन का बिल आज नकद सेटल: पैसा आज के गल्ले में आया, उस दिन के गल्ले में नहीं —
   उस दिन: "📤 ⏳ बाद में मिला" (क्लियर, ok) ताकि उस दिन का "होना चाहिए" न बढ़े · आज: "📥 पैसा डाला" ताकि आज का बढ़े */
SB.lateCash=async function(b,amt){const ts=Date.now(),by=S.uid||"",byName=biller(),note="बिल "+b.no+" ("+fdate(b.date)+") का भुगतान "+fdate(today())+" को मिला";
  const out={kind:"out",to:"⏳ बाद में मिला",total:r2(amt),late:b.no,ok:1,okBy:"auto",note,ts,date:b.date,by,byName};
  const inn={kind:"in",person:"बिल "+b.no,total:r2(amt),late:b.no,note,ts,date:today(),by,byName};
  const id="lt"+String(b.no).replace(/[^\w-]/g,"");
  try{if(S.demo||!S.db){S.galla=S.galla||[];if(!S.galla.some(g=>g.id===id+"i"))S.galla.push({id:id+"i",...inn});return}
    await S.db.collection("days/"+b.date+"/galla").doc(id+"o").set(out);await S.db.collection("days/"+today()+"/galla").doc(id+"i").set(inn)}catch(e){toast("⚠ गल्ले में पुराने बिल का पैसा दर्ज नहीं हुआ — नेट देखें")}};
/* ================= 🚫 बिल रद्द — साथी: अर्ज़ी (मालिक की हाँ पर); मालिक: सीधे · माल स्टॉक में वापस, उधार खाते से हटे, बिल कभी नहीं मिटता ================= */
SB.cancelSheet=function(b){
  const own=S.isOwner&&!S.demo;
  $("#sheet").innerHTML=`<div class="scrim" data-close><div class="sheet px" role="dialog" aria-label="बिल रद्द"><div class="grab"></div>
  <div class="sh-head"><div><h3>🚫 बिल ${esc(b.no)} ${own?"रद्द करें":"— रद्द की अर्ज़ी"}</h3><span class="note">${rs(b.total)} · ${(b.lines||[]).map(l=>esc(l.name)).join(", ")}</span></div><button class="x" data-close aria-label="बंद करें">✕</button></div>
  <p class="note" style="margin:0 0 6px">${own?"रद्द होते ही माल स्टॉक में वापस जुड़ेगा, उधार हो तो खाते से हटेगा। बिल मिटेगा नहीं — \"रद्द\" का निशान रहेगा।":"अर्ज़ी विक्रम जी के पास जाएगी — वे मंज़ूर करें तो बिल रद्द होगा और माल स्टॉक में वापस। तब तक यह बिल आपकी \"भुगतान बाकी\" सूची से हट जाएगा।"}</p>
  <label class="fld">रद्द करने की वजह (ज़रूरी)<input class="inp" id="crWhy" placeholder="जैसे ग्राहक ने सामान नहीं लिया / गलत बिल बना" autocomplete="off"></label>${window.SF&&SF.crWhyHTML?SF.crWhyHTML():""}
  <button class="big" data-cxgo style="margin-top:8px;background:var(--chili);color:#fff">${own?"🚫 बिल रद्द करें":"📩 रद्द की अर्ज़ी विक्रम जी को भेजें"}</button>
  <button class="big ghost" data-cxback style="margin-top:8px">← वापस बिल पर</button></div></div>`;
  setTimeout(()=>{const f=$("#crWhy");if(f)f.focus()},100);
  $("#sheet").oninput=null;$("#sheet").onchange=null;
  $("#sheet").onclick=async e=>{
    if(e.target.matches("[data-close]")){closeSheet();return}
    if(e.target.closest("[data-cxback]")){SB.settleSheet(b);return}
    const go=e.target.closest("[data-cxgo]");if(!go)return;
    const why=($("#crWhy").value||"").trim();if(why.length<3){toast("पहले रद्द करने की वजह लिखें");$("#crWhy").focus();return}
    if(!own){if(window.SF){go.disabled=true;go.textContent="⏳ भेज रहे हैं…";try{await SF.sendCancelReq(b)}finally{if(go.isConnected){go.disabled=false;go.textContent="📩 रद्द की अर्ज़ी विक्रम जी को भेजें"}}}return}/* साथी: अर्ज़ी — एक दबाव (फ़ैसला मालिक करेंगे) */
    if(go.dataset.sure!=="1"){go.dataset.sure="1";go.textContent="पक्का रद्द करें? दोबारा दबाएँ";return}
    try{await SF.doCancel(b,why);closeSheet();try{renderPane()}catch(x){}toast("🚫 बिल "+b.no+" रद्द — माल स्टॉक में वापस")}catch(err){toast("रद्द नहीं हुआ: "+(err.code||err.message||""))}
  };
};
/* ================= ✏️ सेव के बाद बिल बदलें ================= */
SB.editSheet=function(b){
  if(!b||b.settled!==false){toast("भुगतान हो चुका है — अब बिल नहीं बदल सकते, रद्द की अर्ज़ी भेजें");return}
  if(crOf(b.no)&&!S.isOwner){toast("⏳ इस बिल की रद्द-अर्ज़ी विक्रम जी के पास है — अभी बदलाव नहीं");return}
  const E=(b.lines||[]).map(l=>({...l,board:l.board!=null?l.board:l.rate}));let q="",RI=-1;
  const WHY=["पुराना ग्राहक","थोक में","अफसर/जवान रियायत","MRP बदली","दूसरा"];
  const step=l=>l.unit==="kg"?0.25:1;
  const draw=()=>{
    const tot=Math.round(sumLines(E));
    let L=q?S.items.filter(i=>i.active!==false&&!i.virtual&&(+i.sale||0)>0&&((i.name+" "+(i.short||"")+" "+(i.hi||"")+" "+(i.alias||"")+" "+(window.SN?SN.en(i):"")+" "+i.id).toLowerCase().includes(q.toLowerCase())||String(i.code||"")===q.trim())).slice(0,12):[];if(q&&window.SKO)L=SKO.or(L,q,i=>!i.virtual&&(+i.sale||0)>0);/* 23-11: हिंदी नाम / 4 अंक कोड से भी */
    $("#sheet").innerHTML=`<div class="scrim" data-close><div class="sheet px" role="dialog" aria-label="बिल बदलें"><div class="grab"></div>
    <div class="sh-head ppc-sh"><h3>✏️ बिल बदलें <small class="note">· ${esc(b.no)}</small></h3><button class="x" data-close aria-label="बंद करें">✕</button></div>
    <p class="note" style="margin:0 0 8px">मात्रा बदलें, नया सामान जोड़ें, या <b>भाव पर दबाकर</b> सिर्फ़ इस बिल का भाव बदलें। हर बदलाव दर्ज होगा${S.isOwner?"":" और विक्रम जी को दिखेगा"}।</p>
    <div class="sbe-list">${E.map((l,i)=>`<div class="sbe-row ${l.qty<=0?"gone":""}"><div class="sbe-n"><b>${esc(l.name)}</b><button class="sbe-r${l.changed?" chg":""}" data-sbr="${i}" aria-label="${esc(l.name)} का भाव बदलें">₹${l.rate}/${UNITS[l.unit]||l.unit} ✏️${l.changed?` <s>₹${l.board}</s>`:""}</button></div>
      <div class="sbe-q"><button data-sbm="${i}" aria-label="कम">−</button><input data-sbq="${i}" inputmode="decimal" value="${+(+l.qty).toFixed(3)}" aria-label="${esc(l.name)} मात्रा"><button data-sbp2="${i}" aria-label="ज़्यादा">+</button></div>
      <b class="sbe-a">₹${r2(l.qty*l.rate)}</b></div>${RI===i?`<div class="sbe-rate"><label class="fld" style="margin:0">इस बिल में ${esc(l.name)} का भाव ₹ <small class="note">(पक्का भाव ₹${l.board})</small><input class="inp" id="sbrIn" inputmode="decimal" value="${l.rate}" autocomplete="off"></label>
        <div class="seg" style="margin:6px 0">${WHY.map(w=>`<button class="chip" data-sbw="${esc(w)}" aria-pressed="${l.why===w}">${esc(w)}</button>`).join("")}</div>
        <div class="row2" style="margin:0"><button class="big" data-sbrok="${i}">✓ भाव लगाएँ</button><button class="big ghost" data-sbrback="${i}">पक्का भाव ₹${l.board}</button></div></div>`:""}`).join("")}</div>
    <div class="sbe-add"><input class="inp" id="sbeQ" type="search" placeholder="➕ और सामान — खोजें (जैसे टमाटर)" value="${esc(q)}" autocomplete="off">
      ${L.length?`<div class="ppick" style="margin-top:6px">${L.map(i=>`<button data-sbadd="${esc(i.id)}">${tileHTML(i)}<span>${esc(i.name)} ₹${i.sale}</span></button>`).join("")}</div>`:""}</div>
    <div class="settle-sum" style="margin-top:10px"><span>पहले ${rs(b.total)} → अब</span><b>${rs(tot)}</b></div>
    <button class="big" data-sbsave>💾 बदलाव सेव करें · ${rs(tot)}</button>
    <button class="big ghost" data-sbback style="margin-top:8px">← बिना बदले वापस</button></div></div>`;
  };
  const setQ=(i,v)=>{const l=E[i];if(!l)return;l.qty=Math.max(0,Math.round(v*1000)/1000);l.amt=r2(l.qty*l.rate)};
  draw();
  const sh=$("#sheet");
  sh.oninput=e=>{
    if(e.target.id==="sbeQ"){q=e.target.value;draw();const f=$("#sbeQ");if(f){f.focus();try{f.setSelectionRange(q.length,q.length)}catch(x){}}return}
    const qi=e.target.closest("[data-sbq]");if(qi){setQ(+qi.dataset.sbq,num(qi.value));const row=qi.closest(".sbe-row");row.querySelector(".sbe-a").textContent="₹"+r2(E[+qi.dataset.sbq].amt);row.classList.toggle("gone",E[+qi.dataset.sbq].qty<=0);
      const t=Math.round(sumLines(E));sh.querySelector(".settle-sum b").textContent=rs(t);sh.querySelector("[data-sbsave]").textContent="💾 बदलाव सेव करें · "+rs(t)}
  };
  sh.onclick=async e=>{
    if(e.target.matches("[data-close]")){closeSheet();return}
    if(e.target.closest("[data-sbback]")){SB.settleSheet(b);return}
    const rb=e.target.closest("[data-sbr]");if(rb){RI=RI===+rb.dataset.sbr?-1:+rb.dataset.sbr;draw();setTimeout(()=>{const x=$("#sbrIn");if(x){x.focus();try{x.select()}catch(y){}}},40);return}
    const w=e.target.closest("[data-sbw]");if(w&&RI>-1){E[RI].why=w.dataset.sbw;sh.querySelectorAll("[data-sbw]").forEach(x=>x.setAttribute("aria-pressed",x===w));return}
    const rk=e.target.closest("[data-sbrok]");if(rk){const i=+rk.dataset.sbrok,l=E[i],v=r2(num(($("#sbrIn")||{}).value));
      if(!(v>0)){toast("भाव लिखें");return}
      const it=item(l.id),mrp=+(it&&it.mrp)||0;if(mrp>0&&v>mrp){toast("MRP ₹"+mrp+" से ज़्यादा भाव नहीं ले सकते");return}
      if(v!==num(l.board)&&!S.isOwner&&!l.why){toast("भाव क्यों बदला — एक वजह चुनें");return}
      l.rate=v;l.changed=v!==num(l.board);if(!l.changed)delete l.why;else if(!l.why)l.why="मालिक ने बदला";l.amt=r2(l.qty*l.rate);RI=-1;draw();toast(l.changed?"✏️ "+l.name+": ₹"+l.board+" → ₹"+v:"पक्का भाव वापस");return}
    const rbk=e.target.closest("[data-sbrback]");if(rbk){const l=E[+rbk.dataset.sbrback];l.rate=num(l.board);l.changed=false;delete l.why;l.amt=r2(l.qty*l.rate);RI=-1;draw();return}
    const m=e.target.closest("[data-sbm]");if(m){const i=+m.dataset.sbm;setQ(i,E[i].qty-step(E[i]));draw();return}
    const p=e.target.closest("[data-sbp2]");if(p){const i=+p.dataset.sbp2;setQ(i,E[i].qty+step(E[i]));draw();return}
    const a=e.target.closest("[data-sbadd]");if(a){const it=item(a.dataset.sbadd);if(!it)return;const ex=E.findIndex(l=>l.id===it.id&&!l.changed&&!l.free&&!l.pcs);
      if(ex>-1)setQ(ex,E[ex].qty+(it.unit==="kg"?0.5:1));else{const r=+it.sale||0,qty=it.unit==="kg"?0.5:1;E.push({id:it.id,name:(typeof billNm==="function"?billNm(it):(it.secret?"Misc Item "+it.secret:it.name)),realName:it.name,emoji:it.emoji||"",unit:it.unit,qty,rate:r,board:r,cost:(window.SF?SF.costOf(it):(+it.cost||0)),amt:r2(qty*r),changed:false,free:false,added:true})}
      q="";draw();toast("➕ "+it.name+" जुड़ा — मात्रा ठीक कर लें");return}
    if(e.target.closest("[data-sbsave]"))await saveEdit(b,E);
  };
};
/* 💸 11-12-2026 (विक्रम जी, फ़ैसला 8): साथी की छूट की सीमा = बोर्ड-भाव के जोड़ का 5% या ₹50, जो कम हो।
   छूट = (बोर्ड भाव − बिल भाव) × मात्रा (सिर्फ़ घटाया भाव) + मुफ़्त पंक्ति + बिल की सीधी छूट। संस्था, मालिक, XYZ/खुले भाव (flex) वाले बाहर।
   पहले: सीमा से ऊपर = बिल नहीं बनता था। अब (11-12 शाम): बिल बनता है, सिर्फ़ चेतावनी + रिपोर्ट (नीचे discOver)। */
SB.discCap=function(lines,extra,mode){
  let base=0,disc=num(extra);(lines||[]).forEach(l=>{const it=typeof item==="function"?item(l.id):null;if(l.id==="xyz"||(it&&it.flex))return;
    const bd=num(l.board!=null?l.board:l.rate),q=num(l.qty);if(!(bd>0)||!(q>0))return;base+=bd*q;
    if(l.free)disc+=bd*q;else if(num(l.rate)<bd)disc+=(bd-num(l.rate))*q});
  const cap=Math.min(50,Math.floor(base*0.05));return {disc:r2(disc),cap,base:r2(base),over:mode!=="inst"&&disc>cap+0.5}};
/* ⚖ 11-12 शाम (पत्थर का नियम "बिलिंग कभी न रुके", विक्रम जी): सीमा से ऊपर की छूट पर अब बिल नहीं रुकता —
   साथी को पीली पट्टी "यह छूट विक्रम जी की रिपोर्ट में जाएगी", बिल पर discOver {disc,cap} → ऑडिटर कार्ड में लाल।
   discBlock हमेशा false लौटाता है (पुराने बुलाने वाले न टूटें); discOver = साथी हो और सीमा पार हो तो {disc,cap}, नहीं तो null। */
SB.discOver=function(lines,extra,mode){if(typeof S!=="undefined"&&S.isOwner)return null;const d=SB.discCap(lines,extra,mode);return d.over?{disc:d.disc,cap:d.cap}:null};
SB.discBlock=function(lines,extra,mode){const d=SB.discOver(lines,extra,mode);if(d)SB.warnBar("💸 छूट "+rs(d.disc)+" (सीमा "+rs(d.cap)+") — यह छूट विक्रम जी की रिपोर्ट में जाएगी");return false};
/* 🟨 पीली चेतावनी-पट्टी: काम नहीं रुकता, सिर्फ़ बताती है (7 से. या टैप पर हटे) */
SB.warnBar=function(msg){try{let w=document.getElementById("sbWarn");if(!w){w=document.createElement("div");w.id="sbWarn";w.setAttribute("role","status");w.setAttribute("aria-live","polite");
    w.style.cssText="position:fixed;left:8px;right:8px;top:calc(env(safe-area-inset-top,0px) + 8px);z-index:10050;background:var(--warn-bg,#fef3c7);color:var(--warn-ink,#78350f);border:2px solid var(--haldi,#d97706);border-radius:12px;padding:10px 12px;font-size:14px;font-weight:700;box-shadow:0 6px 20px rgba(0,0,0,.18);min-height:38px";
    w.onclick=()=>w.remove();document.body.appendChild(w)}
  w.textContent="⚠️ "+msg;clearTimeout(SB._wbT);SB._wbT=setTimeout(()=>{try{w.remove()}catch(e){}},7000)}catch(e){}};
async function saveEdit(b,E){
  const before=(b.lines||[]).map(l=>({id:l.id,name:l.name,unit:l.unit,qty:l.qty,amt:l.amt,rate:l.rate}));
  const lines=E.filter(l=>l.qty>0).map(l=>{const o={...l};delete o.added;return o});
  if(!lines.length){toast("सारे सामान हटाने हैं तो बिल रद्द की अर्ज़ी भेजें");return}
  const _dov=SB.discOver(lines,b.disc,b.mode);if(_dov)SB.warnBar("💸 छूट "+rs(_dov.disc)+" (सीमा "+rs(_dov.cap)+") — यह छूट विक्रम जी की रिपोर्ट में जाएगी");
  const sig=L=>L.map(l=>l.id+":"+(+l.qty).toFixed(3)+":"+num(l.rate)).sort().join("|");
  if(sig(lines)===sig(before)){toast("कुछ नहीं बदला");SB.settleSheet(b);return}
  const subX=sumLines(lines),total=Math.round(subX),totalBefore=num(b.total);/* कुल रकम पूरे रुपये में — राउंड ऑफ = total − sub */
  const diff=[];const bm=new Map(before.map(l=>[l.id+"|"+l.name,l]));
  lines.forEach(l=>{const o=bm.get(l.id+"|"+l.name);if(!o)diff.push("+ "+lineTxt(l));else{if(Math.abs(o.qty-l.qty)>0.0005)diff.push(l.name+" "+fq(o.qty,l.unit)+" → "+lq(l));if(num(o.rate)!==num(l.rate))diff.push(l.name+" भाव ₹"+o.rate+" → ₹"+l.rate+(l.why?" ("+l.why+")":""))}bm.delete(l.id+"|"+l.name)});
  bm.forEach(o=>diff.push("− "+o.name+" "+fq(o.qty,o.unit)+" हटाया"));
  const ed={ts:Date.now(),by:S.uid||"",byName:biller(),before:before.map(lineTxt).join(", "),after:lines.map(lineTxt).join(", "),diff:diff.join("; "),totalBefore,totalAfter:total};
  const edits=[...(b.edits||[]),ed];
  const ch={lines,sub:subX,total,cost:r2(lines.reduce((a,l)=>a+num(l.cost)*num(l.qty),0)),rateChanged:lines.some(l=>l.changed),edits,editCount:edits.length,...(_dov?{discOver:_dov}:{})};
  try{
    // गिने हुए (पीस) सामान का स्टॉक: पुराना वापस, नया घटाओ
    const oldP=trackedPairs(b.lines||[],1),newP=trackedPairs(lines,-1);
    await patchBill(b,ch);
    if(!b.pending)try{await adjStock(oldP.concat(newP),"बिल बदला "+b.no)}catch(x){}
    toast("✏️ बदलाव दर्ज: "+rs(totalBefore)+" → "+rs(total));SB.settleSheet(b);
  }catch(err){toast("बदलाव सेव नहीं हुआ: "+(err.code||err.message||""))}
}

/* ✏️ मालिक: किसी और ने बिल में भाव बदला → तुरंत सूचना (एक बार) */
SB.rateWatch=function(bills){if(!S.isOwner)return;let seen={};try{seen=JSON.parse(localStorage.getItem("bh_rseen")||"{}")}catch(e){}
  const first=!SB._rw;SB._rw=1;let ch=false;
  for(const b of bills){if(b.cancelled||!b.rateChanged||b.by===S.uid)continue;const L=(b.lines||[]).filter(l=>l.changed);const k=b.no+"|"+L.map(l=>l.id+l.rate).join(",");if(seen[b.no]===k)continue;
    seen[b.no]=k;ch=true;if(first)continue;
    toast("✏️ "+(b.byName||"")+" ने बिल "+b.no+" में भाव बदला: "+L.map(l=>l.name+" ₹"+l.board+" → ₹"+l.rate+(l.why?" ("+l.why+")":"")).join(", "));try{beep(false)}catch(e){}}
  if(ch)try{localStorage.setItem("bh_rseen",JSON.stringify(seen))}catch(e){}};
SB.rateLine=function(bills){const B=(bills||[]).filter(b=>!b.cancelled&&b.rateChanged);if(!B.length)return "";
  let d=0;B.forEach(b=>(b.lines||[]).forEach(l=>{if(l.changed)d+=(num(l.board)-num(l.rate))*num(l.qty)}));
  return "✏️ भाव बदले: "+B.length+" बिल"+(d>0?" · ग्राहक को कुल ₹"+r2(d)+" कम":d<0?" · ₹"+r2(-d)+" ज़्यादा लिए":"")+"\n"+B.slice(0,5).map(b=>"   "+b.no+" ("+(b.byName||"")+"): "+(b.lines||[]).filter(l=>l.changed).map(l=>l.name+" ₹"+l.board+"→₹"+l.rate+(l.why?" "+l.why:"")).join(", ")).join("\n")+"\n"};
/* ================= जगह-जगह जुड़ाव ================= */
/* 04-12 शाम (विक्रम जी): सूचनाएँ 5 मिनट बिलिंग में, फिर 👤 गोले में — docs/सूचना-घंटी-प्रॉम्प्ट-04-12.txt */
SB.FRESH=5*60*1000;
const tsMs=b=>{const t=b&&b.ts;return typeof t==="number"?t:t&&t.toMillis?t.toMillis():t&&t.seconds?t.seconds*1000:0};
SB.isFresh=b=>{const t=tsMs(b);return !!t&&Date.now()-t<SB.FRESH};
SB.oldPend=()=>unpaid().filter(b=>!SB.isFresh(b));
SB.rmFresh=()=>{const L=SB.rmOpen();return L.length&&Date.now()-(+(L[0][1]||{}).ts||0)<SB.FRESH};
/* ✅ 11-12-2026 (फ़ैसले 6, 9): मालिक की मंज़ूरी बाकी — गिनती का बड़ा फ़र्क (SK.cntPend) + ₹200+ नकद वापसी (SV.pending) */
SB.aprList=()=>{if(typeof S==="undefined"||!S.isOwner)return [];const L=[];
  try{(window.SK&&SK.cntPend?SK.cntPend():[]).forEach(c=>L.push({k:"c",id:c.id,ts:c.ts,t:"🔢 गिनती ("+(c.byName||"")+"): "+c.held+" सामान में बड़ा फ़र्क",amt:num(c.heldVal)}))}catch(e){}
  try{(window.SV&&SV.pending?SV.pending():[]).forEach(r=>L.push({k:"r",id:r.id,ts:r.ts,t:"↩️ नकद वापसी ("+(r.byName||"")+"): बिल "+(r.billNo||"")+(r.why?" · "+r.why:""),amt:num(r.total)}))}catch(e){}
  return L.sort((a,b)=>b.ts-a.ts)};
SB.aprSheet=function(){const L=SB.aprList();
  $("#sheet").innerHTML=`<div class="scrim" data-close><div class="sheet px" role="dialog" aria-label="मंज़ूरी बाकी"><div class="grab"></div>
  <div class="sh-head"><div><h3>✅ आपकी मंज़ूरी बाकी (${L.length})</h3><span class="note">मंज़ूरी तक स्टॉक/गल्ला नहीं बदलता</span></div><button class="x" data-close aria-label="बंद करें">✕</button></div>
  ${L.length?L.map(x=>`<div class="creq-row"><div><b>${esc(x.t)}</b><span class="note">${rs(x.amt)} · ${ftime(x.ts)}</span></div>${x.k==="c"?`<button class="big" style="width:auto;padding:6px 14px" data-aprc="${esc(x.id)}">देखें</button>`
    :`<span style="display:flex;gap:6px"><button class="big" style="width:auto;padding:6px 12px" data-aprr="${esc(x.id)}" data-yes="1">✓ दें</button><button class="big ghost" style="width:auto;padding:6px 12px" data-aprr="${esc(x.id)}">✕ नहीं</button></span>`}</div>`).join("")
    :'<p class="note">सब साफ़ — कोई मंज़ूरी बाकी नहीं 👍</p>'}</div></div>`;
  $("#sheet").onclick=async e=>{if(e.target.matches("[data-close]")){closeSheet();return}
    const c=e.target.closest("[data-aprc]");if(c){const x=(S.counts||[]).find(y=>y.id===c.dataset.aprc);if(x&&window.SK&&SK.viewCount)SK.viewCount(x);return}
    const r=e.target.closest("[data-aprr]");if(r&&window.SV&&SV.approve){r.disabled=true;await SV.approve(r.dataset.aprr,!!r.dataset.yes);SB.aprSheet();try{SB.tick()}catch(x){}}}};
document.addEventListener("click",e=>{if(e.target.closest("[data-sbapr]"))SB.aprSheet()});
SB.whoCount=()=>SB.oldPend().length+(S.isOwner&&SB.rmOpen().length&&!SB.rmFresh()?1:0)+SB.aprList().length;
SB.chipsHTML=function(U){const ow=S.isOwner;
  const chip=(b,i)=>`<span style="display:inline-flex;gap:2px"><button data-sbopen="${esc(b.no)}"><i>${i+1}</i>${b.date&&b.date!==today()?"📅 "+fdate(b.date).slice(0,5)+" · ":""}${esc(b.partyName&&b.partyName!=="VIP ग्राहक"?b.partyName:b.no)} · ${rs(b.total)}</button>${ow?`<button class="spx" data-sbx="${esc(b.no)}" aria-label="बिल ${esc(b.no)} नकद सेटल">✕</button>`:""}</span>`;
  return U.map(chip).join("")};
SB.whoBoxHTML=function(){const U=unpaid(),L=S.isOwner?SB.rmOpen():[],AP=SB.aprList();
  if(!U.length&&!L.length&&!AP.length)return `<div class="sb-who"><p class="note" style="margin:0">🔔 कोई सूचना नहीं</p></div>`;
  return `<div class="sb-who"><h4>🔔 सूचनाएँ</h4>${U.length?`<div class="sb-pend sm sb-pin"><b>⏳ ${U.length} बिल का भुगतान बाकी · ${rs(U.reduce((a,b)=>a+num(b.total),0))}</b><div>${SB.chipsHTML(U)}</div>${S.isOwner?`<p class="note" style="margin:4px 0 0">✕ दो बार दबाएँ = पूरा नकद मिला मानकर सेटल</p>`:""}</div>`:""}
    ${L.length?`<button class="sb-rmchip" data-sbrm style="border:0;background:#fee2e2;color:#991b1b;font-weight:800;border-radius:999px;padding:6px 12px;margin:6px 0;font-size:13px">🗑️ आज ${L.length} सामान साथी ने बिल से हटाए — देखें</button>`:""}${AP.length?`<button data-sbapr style="border:0;background:#fef3c7;color:#92400e;font-weight:800;border-radius:999px;padding:6px 12px;margin:6px 0;font-size:13px">✅ ${AP.length} काम आपकी मंज़ूरी को — देखें</button>`:""}</div>`};
/* हर 30 s: नए→पुराने हुए तो बिलिंग दोबारा (लिखते/खोजते समय नहीं), गोले की गिनती हमेशा */
SB._sig="";SB.tick=function(){try{const n=SB.whoCount(),w=document.getElementById("who");if(w){if(n)w.dataset.n=n>99?"99+":String(n);else delete w.dataset.n}
  const sig=unpaid().filter(SB.isFresh).map(b=>b.no).join(",")+"|"+(SB.rmFresh()?1:0);if(sig===SB._sig)return;SB._sig=sig;
  const a=document.activeElement;if(S.tab!=="bill"||S.q||(a&&/INPUT|TEXTAREA|SELECT/.test(a.tagName))||document.querySelector("#sheet .scrim"))return;renderBill()}catch(e){}};
setInterval(()=>{SB.tick();try{SB.loadOld()}catch(e){}},30000);
if(window.SF){const _o=SF.onDb;SF.onDb=function(db){_o(db);setTimeout(()=>{try{SB.loadOld(true)}catch(e){}},4000)}}
SB.pendingHTML=function(){/* 27-11 (विक्रम जी): छोटी पट्टी, नंबर 1,2,3…; मालिक ✕ (दो बार) = सीधा नकद सेटल · 04-12: सिर्फ़ 5 मिनट से नए */
  const U=unpaid().filter(SB.isFresh);setTimeout(SB.tick,0);if(!U.length)return "";const ow=S.isOwner;
  const chip=(b,i)=>`<span style="display:inline-flex;gap:2px"><button data-sbopen="${esc(b.no)}"><i>${i+1}</i>${esc(b.partyName&&b.partyName!=="VIP ग्राहक"?b.partyName:b.no)} · ${rs(b.total)}</button>${ow?`<button class="spx" data-sbx="${esc(b.no)}" aria-label="बिल ${esc(b.no)} नकद सेटल">✕</button>`:""}</span>`;
  return `<details class="sb-pend sm"${SB._pOpen?" open":""}><summary>⏳ ${U.length} बिल का भुगतान बाकी · ${rs(U.reduce((a,b)=>a+num(b.total),0))} <small class="note">▾ खोलें</small></summary><div>${U.map(chip).join("")}</div>${ow?`<p class="note" style="margin:4px 0 0">✕ दो बार दबाएँ = पूरा नकद मिला मानकर सेटल</p>`:""}</details>`;
};
document.addEventListener("toggle",e=>{if(e.target.matches&&e.target.matches(".sb-pend.sm"))SB._pOpen=e.target.open},true);
/* 🗑️ 27-11 (विक्रम जी): साथी ने बिल बनाने से पहले ✕/− से जो हटाया वह मालिक के पास मंज़ूरी को (days/<आज>/meta/cartrm {e:{k:…}, ok:{k:ts}}) */
SB._rm={e:{},ok:{}};SB._rmT=0;
SB.rmLoad=function(force){if(!S.isOwner||S.demo||!S.db)return;if(!force&&Date.now()-SB._rmT<60000)return;SB._rmT=Date.now();
  S.db.doc("days/"+today()+"/meta/cartrm").get().then(d=>{const v=(d&&d.exists&&d.data())||{};const old=SB.rmOpen().length;SB._rm={e:v.e||{},ok:v.ok||{}};if(SB.rmOpen().length!==old)try{renderBill()}catch(x){}}).catch(()=>{})};
SB.rmOpen=function(){return Object.entries(SB._rm.e||{}).filter(([k])=>!(SB._rm.ok||{})[k]).sort((a,b)=>b[1].ts-a[1].ts)};
SB.rmHTML=function(){if(!S.isOwner)return "";SB.rmLoad();const L=SB.rmOpen();if(!L.length||!SB.rmFresh())return "";
  return `<button class="sb-rmchip" data-sbrm style="border:0;background:#fee2e2;color:#991b1b;font-weight:800;border-radius:999px;padding:5px 12px;margin:0 0 6px;font-size:13px">🗑️ आज ${L.length} सामान साथी ने बिल से हटाए — देखें</button>`};
SB.rmLine=function(){SB.rmLoad();const A=Object.values(SB._rm.e||{});if(!A.length)return "";const n=SB.rmOpen().length;
  return `🗑️ बिल बनने से पहले हटाए: ${A.length} सामान · ${rs(A.reduce((a,x)=>a+num(x.amt),0))}${n?` (⚠ ${n} पर आपका ✓ बाकी)`:""} — ${A.slice(0,6).map(x=>(x.name||x.id)+" ("+(x.byName||"")+")").join(", ")}\n`};
SB.rmSheet=function(){const L=SB.rmOpen();
  $("#sheet").innerHTML=`<div class="scrim" data-close><div class="sheet px" role="dialog" aria-label="हटाए सामान"><div class="grab"></div>
  <div class="sh-head"><div><h3>🗑️ बिल से हटाए सामान (आज)</h3><span class="note">स्कैन के बाद बिल बनने से पहले हटाए — ठीक हो तो ✓ दबाएँ</span></div><button class="x" data-close aria-label="बंद करें">✕</button></div>
  ${L.length?L.map(([k,x],i)=>`<div class="creq-row"><div><b>${i+1}. ${esc(x.name||x.id)} · ${esc(String(x.qty))} · ${rs(x.amt)}</b><span class="note">${esc(x.byName||"")} · ${ftime(x.ts)}</span></div><button class="big" style="width:auto;padding:6px 14px" data-sbrmok="${esc(k)}">✓ ठीक</button></div>`).join("")+`<button class="big" data-sbrmok="*" style="margin-top:8px">✓ सब ठीक है</button>`:`<p class="note">कुछ बाकी नहीं।</p>`}</div></div>`;
  $("#sheet").onclick=e=>{if(e.target.matches("[data-close]"))closeSheet()}};
document.addEventListener("click",e=>{if(e.target.closest("[data-sbrm]")){SB.rmSheet();return}
  const ok=e.target.closest("[data-sbrmok]");if(!ok||!S.isOwner)return;const ks=ok.dataset.sbrmok==="*"?SB.rmOpen().map(x=>x[0]):[ok.dataset.sbrmok];const m={};ks.forEach(k=>{m[k]=Date.now();SB._rm.ok[k]=m[k]});
  if(!S.demo&&S.db)S.db.doc("days/"+today()+"/meta/cartrm").set({ok:m},{merge:true}).catch(()=>toast("सेव नहीं हुआ — नेट देखें"));SB.rmSheet();try{renderBill()}catch(x){}});
SB.receiptActionsHTML=function(b){
  if(b.cancelled)return "";
  {const cr=crOf(b.no);if(cr)return S.isOwner&&window.SF&&SF.crBoxHTML?SF.crBoxHTML(cr):""/* साथी को नीचे "अर्ज़ी विक्रम जी के पास है" दिखता है */}
  if(b.mode==="inst")return `<div data-icb="${esc(b.no)}">${SB.instContactsHTML(b)}</div>`;
  if(b.settled!==false&&num(b.pay&&b.pay.udhar)>0)return SB.udSendHTML(b)+((b.edits&&b.edits.length&&S.isOwner)?`<div class="sb-ract"><p class="note" style="margin:0">✏️ सेव के बाद ${b.edits.length} बार बदला</p></div>`:"");
  if(b.settled===false)return `<div class="sb-ract"><span class="pill blue">⏳ भुगतान बाकी</span><div class="sb-row"><button class="big" data-sbopen="${esc(b.no)}">💰 सेटल करें</button><button class="big ghost" data-sbeditno="${esc(b.no)}">✏️ बिल बदलें</button></div></div>`;
  return (b.edits&&b.edits.length&&S.isOwner)?`<div class="sb-ract"><p class="note" style="margin:0">✏️ सेव के बाद ${b.edits.length} बार बदला: ${b.edits.map(x=>esc(x.byName)+" "+ftime(x.ts)+" · "+esc(x.diff)+" ("+rs(x.totalBefore)+" → "+rs(x.totalAfter)+")").join(" | ")}</p></div>`:"";
};
SB.editsHTML=function(){
  if(!S.isOwner)return "";const L=(S.dayBills||[]).filter(b=>b.edits&&b.edits.length);const U=unpaid();
  if(!L.length&&!U.length)return "";
  return `<div class="card2" style="border:2px solid #7c3aed">${L.length?`<h3>✏️ सेव के बाद बदले गए बिल (${L.length})</h3>${L.map(b=>`<div class="creq-row"><div><b>${esc(b.no)} · ${esc(b.partyName||"")} · अब ${rs(b.total)}</b>${b.edits.map(x=>`<span class="note">${esc(x.byName)} · ${ftime(x.ts)} · ${esc(x.diff)} · ${rs(x.totalBefore)} → ${rs(x.totalAfter)}</span>`).join("")}</div></div>`).join("")}`:""}
  ${U.length?`<p style="margin:8px 0 4px"><b>⏳ ${U.length} बिल का भुगतान अभी बाकी</b> <small class="note">— दबाकर खोलें</small></p><div class="sb-pend" style="margin:0;padding:2px 8px 8px"><div>${U.map(b=>`<button data-sbopen="${esc(b.no)}">${esc(b.no)} · ${rs(b.total)} · ${esc(b.byName||"")}</button>`).join("")}</div></div>`:""}</div>`;/* 23-11: पहले सिर्फ़ लिखा आता था, खुलता नहीं था */
};
document.addEventListener("click",e=>{
  const sx=e.target.closest("[data-sbx]");if(sx){if(!S.isOwner)return;if(!sx.classList.contains("cf")){document.querySelectorAll(".spx.cf").forEach(x=>{x.classList.remove("cf");x.textContent="✕"});sx.classList.add("cf");sx.textContent="✓ नकद?";setTimeout(()=>{sx.classList.remove("cf");sx.textContent="✕"},4000);return}
    const b=findBill(sx.dataset.sbx);if(!b)return;sx.disabled=true;doSettle(b,{pay:"cash"}).then(()=>{toast("✅ बिल "+b.no+" नकद सेटल");try{renderBill()}catch(x){}}).catch(()=>{sx.disabled=false;toast("सेटल नहीं हुआ — नेट देखें")});return}
  const o=e.target.closest("[data-sbopen]");if(o){const b=findBill(o.dataset.sbopen);if(b)SB.settleSheet(b);return}
  const ed=e.target.closest("[data-sbeditno]");if(ed){const b=findBill(ed.dataset.sbeditno);if(b)SB.editSheet(b);return}
});
/* ================= 💾 "बिल देखें" = बिल पक्का सेव ================= */
SB.autoSave=function(){
  if(S.saving)return;
  if(!(S.cart||[]).length){toast("पहले सामान चुनें");return}
  if(S.mode!=="inst"&&!(cartTotal()>0)){toast("बिल ₹0 का है — मात्रा देखें");return}
  if(S.mode==="inst"){const miss=S.cart.filter(l=>!l.free&&!(SB.instCost(l)>0));if(miss.length){SB.costAsk(miss);return}}
  saveBill();
};
/* संस्था: जिस सामान का खरीद भाव ऐप को नहीं पता, वह बिलर उसी समय लिखे — चालान कभी ₹0 या बिक्री भाव पर न बने */
SB.instCost=function(l){const it=item(l.id);let pr=it&&window.SF?num(SF.costOf(it)):0;if(!(pr>0))pr=num(l.cost);if(!(pr>0))pr=num(it&&it.cost);return pr};
SB.costAsk=function(miss){
  $("#sheet").innerHTML=`<div class="scrim" data-close><div class="sheet px" role="dialog" aria-label="खरीद भाव"><div class="grab"></div>
  <div class="sh-head"><div><h3>🏢 खरीद भाव लिखें</h3><span class="note">${esc(S.inst||"संस्था")} को माल खरीद भाव पर जाता है। इनका खरीद भाव ऐप में नहीं है:</span></div><button class="x" data-close aria-label="बंद करें">✕</button></div>
  <div class="sbe-list">${miss.map((l,i)=>`<div class="sbe-row"><div class="sbe-n"><b>${esc(l.name)}</b><span>${lq(l)} · बिक्री भाव ₹${l.rate}</span></div>
    <label class="ic-cost">₹<input class="inp" id="icc${i}" data-icc="${i}" inputmode="decimal" placeholder="खरीद" aria-label="${esc(l.name)} का खरीद भाव"> /${esc(UNITS[l.unit]||l.unit)}</label></div>`).join("")}</div>
  <button class="big" data-iccsave style="margin-top:10px">💾 चालान सेव करें</button></div></div>`;
  const f=$("#icc0");if(f)f.focus();
  $("#sheet").onclick=e=>{
    if(e.target.matches("[data-close]")){closeSheet();return}
    if(!e.target.closest("[data-iccsave]"))return;
    const vals=miss.map((l,i)=>num(($("#icc"+i)||{}).value));
    const bad=vals.findIndex(v=>!(v>0));if(bad>-1){toast(miss[bad].name+" का खरीद भाव लिखें");const x=$("#icc"+bad);if(x)x.focus();return}
    const over=miss.findIndex((l,i)=>vals[i]>num(l.rate));if(over>-1&&!e.target.dataset.sure){e.target.dataset.sure="1";e.target.textContent="⚠ "+miss[over].name+" का खरीद भाव बिक्री भाव से ज़्यादा — फिर भी सेव करें?";return}
    miss.forEach((l,i)=>{l.cost=vals[i];l.costTyped=biller()||"बिलर"});
    saveBill();
  };
};
/* सेव होते समय (या सेव न हो पाए तो) दिखने वाली खिड़की — इसमें कुछ हटाने/बदलने का बटन नहीं */
SB.savingHTML=function(b){
  const fail=!S.saving;
  return `${SF.compactPaperHTML(b,{qr:false})}
  ${fail?`<div class="warn">⚠ बिल अभी सेव नहीं हुआ — दोबारा दबाएँ</div><button class="big" data-billsave>💾 बिल सेव करें · ${rs(b.total)}</button>`:`<div class="sb-saving"><span class="sb-spin"></span><b>बिल सेव हो रहा है…</b></div>`}`;
};

/* ================= 🏢 संस्था: खरीद भाव पर चालान ================= */
/* चुनते समय बिक्री भाव दिखता है; सेव होते ही हर लाइन खरीद भाव पर (आज की माल खरीद का औसत → पिछली खरीद → सामान का खरीद भाव) */
SB.instReprice=function(bill){
  (bill.lines||[]).forEach(l=>{
    const it=item(l.id);const sale=r2(num(it&&it.sale)||num(l.board)||num(l.rate));
    let pr=it&&window.SF?num(SF.costOf(it)):0;if(l.costTyped&&num(l.cost)>0&&!(it&&num(it.cost)>0))pr=num(l.cost);if(!(pr>0))pr=num(l.cost);
    l.saleRate=sale;
    if(pr>0)l.rate=r2(pr);else{l.rate=sale;l.noCost=true}
    l.board=l.rate;l.cost=l.rate;l.changed=false;l.amt=l.free?0:r2(num(l.qty)*l.rate);
  });
  const L=bill.lines||[];
  bill.sub=bill.total=r2(L.reduce((a,l)=>a+num(l.amt),0));bill.cost=bill.total;bill.disc=0;
  bill.saleTotal=r2(L.reduce((a,l)=>a+(l.free?0:num(l.qty)*num(l.saleRate)),0));
  bill.rateChanged=false;bill.instRate="purchase";
};
const saleOf=l=>num(l.saleRate)||num((item(l.id)||{}).sale);
const qtxt=l=>lq(l).replace(" कि.ग्रा"," kg");
SB.challanHTML=function(b,o){
  o=o||{};const L=b.lines||[];const miss=L.filter(l=>l.noCost);
  return `<div class="paper pp-ch${o.anim?" pp-anim":""}">
  <div class="pp-head"><div class="pp-logo">🛒</div><b>177 वेट कैंटीन</b><small>माल चालान · बाड़मेर</small></div>
  <div class="pp-rule"></div>
  <div class="ch-to">🏢 ${esc(b.partyName||"संस्था")}</div>
  <div class="pp-meta"><span>चालान नं <b>${esc(b.no||"…")}</b></span><span>${fdate(b.date||today())} · ${ftime(b.ts||Date.now())}</span></div>
  <div class="pp-meta"><span>माल लाए: <b>${esc(b.byName||"")}</b></span><span>${L.length} सामान</span></div>
  <div class="pp-dash"></div>
  <table class="pp-t"><thead><tr><th>क्र.</th><th>सामान</th><th class="r">मात्रा</th><th class="r">खरीद भाव</th><th class="r">रकम</th></tr></thead><tbody>
  ${L.map((l,i)=>`<tr><td>${i+1}</td><td>${esc(l.name)}${l.noCost?' <span class="pp-chg">⚠ खरीद भाव नहीं मिला</span>':""}${l.costTyped?` <span class="pp-chg">✍️ भाव ${esc(l.costTyped)} ने लिखा</span>`:""}</td><td class="r">${qtxt(l)}</td><td class="r">₹${l.rate}</td><td class="r"><b>₹${l.amt}</b></td></tr>`).join("")}
  </tbody></table>
  <div class="pp-dash"></div>
  <div class="ch-tot"><span>${esc(b.partyName||"संस्था")} — कुल सामान</span><b>₹${b.total}</b><small>(खरीद भाव पर · कोई मुनाफ़ा नहीं)</small></div>
  ${miss.length?`<p class="ch-warn">⚠ ${miss.map(l=>esc(l.name)).join(", ")} — ऐप में खरीद भाव नहीं मिला, इसलिए बिक्री भाव लगा। विक्रम जी जाँच लें।</p>`:""}
  ${SB.editNoteHTML(b)}
  ${b.cancelled?`<div class="pp-stamp red">रद्द · ${esc(b.cancelReason||"")}</div>`:""}
  <div class="ch-sign"><span>माल देने वाले</span><span>माल लेने वाले ✍️</span></div>
  </div>`;
};
SB.editNoteHTML=function(b){
  const E=b.edits||[];if(!E.length)return "";const x=E[E.length-1];
  return `<div class="pp-edit">✏️ सेव के बाद ${E.length} बार बदला · आख़िरी: ${esc(x.byName||"")} ${ftime(x.ts)} · ${esc(x.diff||"")} (₹${x.totalBefore} → ₹${x.totalAfter})</div>`;
};

/* ---- 📇 संस्था के लोग: किसे कौन-सी रिपोर्ट ---- */
/* kind: chef = सिर्फ़ सामान+मात्रा · manager = मात्रा × खरीद भाव · resale = खरीद भाव + बेचने का भाव + पूरा बिकने पर मुनाफ़ा */
const KINDS={chef:"हलवाई/रसोइया — सिर्फ़ मात्रा",manager:"मैनेजर — मात्रा, भाव, रकम",resale:"आगे बेचने वाले — खरीद, बिक्री भाव, मुनाफ़ा"};
const DEF_PEOPLE=[
  [/मारवाड़|marwar/i,[{n:"गणेश भाई",role:"मुख्य हलवाई (शेफ)",ph:"",kind:"chef"},{n:"स्वरूप जी",role:"मैनेजर",ph:"9166753417",kind:"manager"}]],
  [/177|\bMH\b|एमएच/i,[{n:"मनोज सुमालिया जी",role:"मैनेजर, 177 वेट कैंटीन",ph:"8619845800",kind:"resale",place:"177 वेट कैंटीन"}]],
  [/डोसा|dosa/i,[{n:"रामू जी",role:"डोसा पॉइंट",ph:"8528629338",kind:"manager"}]],
  [/भैरव|bhairav/i,[{n:"दिनेश जी",role:"मैनेजर, 15 भैरव कैंटीन",ph:"8209593527",kind:"resale",place:"भैरव बटालियन"}]]
];
SB.peopleFor=function(inst){
  const cfg=S.settings&&S.settings.instPeople;
  if(cfg&&Array.isArray(cfg[inst]))return cfg[inst];
  const d=DEF_PEOPLE.find(x=>x[0].test(inst||""));return d?d[1].map(p=>({...p})):[];
};
SB.instText=function(b,p){
  const L=b.lines||[],LN="━━━━━━━━━━━━━━";const kind=p?p.kind:"manager";
  let t=`🙏 नमस्ते${p?" "+p.n:""},\n🛒 *177 वेट कैंटीन* से *${b.partyName}* के लिए सामान भेजा गया है।\n🧾 चालान: ${b.no}\n📅 ${fdate(b.date)} · ${ftime(b.ts)}\n🚚 माल लाए: ${b.byName||""}\n${LN}\n`;
  if(kind==="chef"){
    L.forEach((l,i)=>t+=`${i+1}. ${l.name} — *${qtxt(l)}*\n`);
    t+=`${LN}\nकुल ${L.length} सामान\n\n✅ कृपया तौलकर/गिनकर मिलान करें और *"मिल गई ✓"* लिखकर जवाब दें।\nकुछ कम, ज़्यादा या खराब हो तो अभी फोटो के साथ बताएँ।\n`;
  }else if(kind==="resale"){
    let st=0,pf=0;
    L.forEach((l,i)=>{const s=saleOf(l),m=r2((s-num(l.rate))*num(l.qty));st+=num(l.qty)*s;pf+=m;
      t+=`${i+1}. ${l.name} — *${qtxt(l)}*\n    खरीद ₹${l.rate} → बेचना *₹${s}*${m>0?" · मुनाफ़ा ₹"+m:" ⚠ मुनाफ़ा नहीं"}\n`});
    st=r2(st);pf=r2(pf);
    t+=`${LN}\n📦 माल की कीमत (खरीद भाव): *₹${b.total}*\n🏷️ 177 वेट कैंटीन के भाव से पूरी बिक्री: *₹${st}*\n💚 *${p?p.n+", ":""}यह सामान ${(p&&p.place)||b.partyName} में इन्हीं भाव पर पूरा बिक गया तो ₹${pf} का मुनाफ़ा होगा।*\n\n📌 बिक्री भाव वही रखें जो ऊपर लिखा है (177 वेट कैंटीन का भाव) — न कम, न ज़्यादा।\n🌙 रोज़ शाम बिका और बचा सामान बताएँ।\n✅ माल मिलान करके *"मिल गई ✓"* लिखकर जवाब दें।\n`;
  }else{
    L.forEach((l,i)=>t+=`${i+1}. ${l.name}\n    ${qtxt(l)} × ₹${l.rate} = *₹${l.amt}*\n`);
    t+=`${LN}\n💰 *कुल: ₹${b.total}* (खरीद भाव पर)\n\n✅ कृपया मिलान करके *"मिल गई ✓"* लिखकर जवाब दें। कुछ फर्क हो तो अभी बताएँ।\n`;
  }
  if((b.edits||[]).length)t+=`✏️ यह चालान सेव के बाद ${b.edits.length} बार बदला गया।\n`;
  return t+`— 177 वेट कैंटीन 🙏`;
};
const sentKey=b=>"se_isent_"+b.no;
const sentGet=b=>{try{return JSON.parse(localStorage.getItem(sentKey(b))||"{}")}catch(e){return {}}};
SB.instContactsHTML=function(b){
  if(b.mode!=="inst"||b.cancelled)return "";
  const P=SB.peopleFor(b.partyName),sent=sentGet(b);
  const own=S.isOwner?`<p class="note" style="margin:6px 0 0">🔐 बिक्री भाव से यही माल ₹${r2((b.lines||[]).reduce((a,l)=>a+num(l.qty)*saleOf(l),0))} का होता — संस्था को ₹${r2((b.lines||[]).reduce((a,l)=>a+num(l.qty)*saleOf(l),0)-num(b.total))} का फायदा (सिर्फ़ आपको दिखता है)</p>`:"";
  return `<div class="ic-box"><b>📤 ${esc(b.partyName)} के लोगों को रिपोर्ट भेजें</b>
  ${P.length?P.map((p,i)=>{const ph=String(p.ph||"").replace(/\D/g,"").slice(-10);
    return ph.length===10?`<a class="ic-btn" target="_blank" rel="noopener" data-icsent="${i}" href="${waLink(SB.instText(b,p),ph)}"><span>🟢 ${esc(p.n)}<small>${esc(p.role||"")} · ${esc((KINDS[p.kind]||"").split(" — ")[1]||"")}</small></span><i>${sent[i]?"✓ भेजा "+ftime(sent[i]):"भेजें"}</i></a>`
      :`<button class="ic-btn off" data-icnoph="1"><span>⚪ ${esc(p.n)}<small>${esc(p.role||"")} · नंबर नहीं है</small></span><i>नंबर डालें</i></button>`}).join(""):`<p class="note" style="margin:4px 0">इस संस्था के लोग अभी नहीं जुड़े</p>`}
  ${own}</div>`;
};
document.addEventListener("click",e=>{
  const a=e.target.closest("[data-icsent]");if(a){const bno=a.closest("[data-icb]")?.dataset.icb;if(!bno)return;const b={no:bno};const m=sentGet(b);m[a.dataset.icsent]=Date.now();try{localStorage.setItem(sentKey(b),JSON.stringify(m))}catch(x){}setTimeout(()=>{const i=a.querySelector("i");if(i)i.textContent="✓ भेजा "+ftime(Date.now())},300);return}
  if(e.target.closest("[data-icnoph]")){if(S.isOwner)SB.peopleSheet();else toast("इस व्यक्ति का नंबर विक्रम जी सेटिंग में डालेंगे");return}
  if(e.target.closest("[data-icpeople]")){SB.peopleSheet();return}
});
SB.peopleBtnHTML=function(){return S.isOwner?`<button class="big ghost" data-icpeople style="margin:6px 0 10px">📇 संस्था के लोग (किसे रिपोर्ट जाए) — नाम, नंबर</button>`:""};
SB.peopleSheet=function(){
  if(!S.isOwner)return;
  const IN=insts();const D={};IN.forEach(n=>D[n]=SB.peopleFor(n).map(p=>({...p})));
  const draw=()=>{
    $("#sheet").innerHTML=`<div class="scrim" data-close><div class="sheet px" role="dialog" aria-label="संस्था के लोग"><div class="grab"></div>
    <div class="sh-head"><div><h3>📇 संस्था के लोग</h3><span class="note">संस्था का चालान बनते ही इन्हें WhatsApp रिपोर्ट का बटन मिलेगा</span></div><button class="x" data-close aria-label="बंद करें">✕</button></div>
    ${IN.map((n,gi)=>`<div class="ic-grp"><b>🏢 ${esc(n)}</b>${D[n].map((p,i)=>`<div class="ic-row">
      <input class="inp" data-icf="n" data-g="${gi}" data-i="${i}" value="${esc(p.n||"")}" placeholder="नाम" aria-label="नाम">
      <input class="inp" data-icf="ph" data-g="${gi}" data-i="${i}" value="${esc(p.ph||"")}" inputmode="tel" placeholder="मोबाइल 10 अंक" aria-label="मोबाइल">
      <input class="inp" data-icf="role" data-g="${gi}" data-i="${i}" value="${esc(p.role||"")}" placeholder="पद (जैसे मैनेजर)" aria-label="पद">
      <select class="inp" data-icf="kind" data-g="${gi}" data-i="${i}" aria-label="रिपोर्ट किस तरह की">${Object.entries(KINDS).map(([k,v])=>`<option value="${k}" ${p.kind===k?"selected":""}>${v}</option>`).join("")}</select>
      ${p.kind==="resale"?`<input class="inp" data-icf="place" data-g="${gi}" data-i="${i}" value="${esc(p.place||"")}" placeholder="कहाँ बेचेंगे (जैसे भैरव बटालियन)" aria-label="कहाँ बेचेंगे">`:""}
      <button class="lnk" data-icdel="${gi}:${i}" style="color:var(--chili)">हटाएँ</button></div>`).join("")}
      <button class="lnk" data-icadd="${gi}">+ व्यक्ति जोड़ें</button></div>`).join("")}
    <button class="big" data-icsave>💾 सेव करें</button></div></div>`;
  };
  draw();const sh=$("#sheet");
  const set=e=>{const f=e.target.closest("[data-icf]");if(!f)return;const p=D[IN[+f.dataset.g]][+f.dataset.i];p[f.dataset.icf]=f.dataset.icf==="ph"?f.value.replace(/\D/g,"").slice(-10):f.value;return f.dataset.icf};
  sh.oninput=set;sh.onchange=e=>{if(set(e)==="kind"){const y=$("#sheet .sheet").scrollTop;draw();$("#sheet .sheet").scrollTop=y}};
  sh.onclick=async e=>{
    if(e.target.matches("[data-close]")){closeSheet();return}
    const a=e.target.closest("[data-icadd]");if(a){D[IN[+a.dataset.icadd]].push({n:"",role:"",ph:"",kind:"manager"});draw();return}
    const d=e.target.closest("[data-icdel]");if(d){const [g,i]=d.dataset.icdel.split(":").map(Number);D[IN[g]].splice(i,1);draw();return}
    if(e.target.closest("[data-icsave]")){
      const bad=Object.values(D).flat().find(p=>p.ph&&p.ph.length!==10);if(bad){toast(bad.n+" का नंबर 10 अंक का नहीं");return}
      const out={};IN.forEach(n=>out[n]=D[n].filter(p=>p.n.trim()).map(p=>({n:p.n.trim(),role:(p.role||"").trim(),ph:p.ph||"",kind:p.kind||"manager",...(p.place?{place:p.place.trim()}:{})})));
      await saveSetting({instPeople:out});S.settings.instPeople=out;closeSheet();
    }
  };
};

/* मालिक को सूचना: कोई बिल सेव के बाद बदला */
const seenEd={};let edInit=false;
setInterval(()=>{if(!S.isOwner)return;(S.dayBills||[]).forEach(b=>{const n=(b.edits||[]).length;if(edInit&&n>(seenEd[b.no]||0)){const x=b.edits[n-1];toast("✏️ "+x.byName+" ने बिल "+b.no+" बदला: "+rs(x.totalBefore)+" → "+rs(x.totalAfter)+" ("+x.diff+")")}seenEd[b.no]=n});edInit=true},15000);
})();
