/* 📸 SMR — MRP पक्की करें (14-12-2026, विक्रम जी)
   "भाव अभी मत बदलो। साथी पैकेट पर छपा MRP देखकर उसकी फोटो लें और नया MRP भरें (MRP समय के साथ बदलता है)। मंज़ूरी मैं दूँगा —
    तब तक बिक्री भाव न बदले। यही सूची मेरी आज की रिपोर्ट और ऑडिटर में भी दिखे। आगे से हर नए सामान/नई खेप पर पैकेट के MRP की फोटो ज़रूरी।"
   • सूची में कौन (तम्बाकू-सिगरेट कभी नहीं — उनके भाव विक्रम जी का फ़ैसला; खुला/किलो/मिठाई/फास्ट फूड नहीं):
       ⛔ बिक्री भाव MRP से ऊपर · 📒 ख़रीद-बिल का MRP ऐप से अलग (मालिक के फ़ोन पर ताले वाली बही से, SMR.khSync) ·
       🆕 15-12 के बाद जुड़ा नया सामान (खेप में "mrpOk" न हो) · 🚩 विक्रम जी ने ✏️ पॉपअप से "MRP पक्की करवाएँ" दबाया
     — जब तक सामान पर mrpOk (मंज़ूरी का समय) कारण से नया न हो।
   • साथी: 📸 पैकेट के MRP की फोटो + नया MRP → ✓ भेजें = days/_mrp/meta/q.p.<id> (+ फोटो ph_<id>_<समय>), सामान का MRP/भाव नहीं बदलता।
   • मालिक: फोटो देखकर ✓ मंज़ूर = items.mrp (+ mrpOk, priceLog) — बिक्री भाव कभी अपने-आप नहीं बदलता; ✕ = फिर से फोटो।
     कुछ नहीं मिटता: हर फ़ैसला q.h में, हर फोटो अपनी अलग doc में।
   • गिनती: 💲 भाव जाँच का फ़िल्टर "📸 MRP पक्की करें", आज की रिपोर्ट (SAJ.warn) और ऑडिटर (SAU.html) में "N सामान का MRP पक्का करना बाकी"।
   • पढ़ाई: एक doc, 5 मिनट की याद (सिर्फ़ भाव जाँच/रिपोर्ट खुलने पर)। बिलिंग कभी नहीं रुकती (नियम 16)।
   जाँच: tests/mrp.py */
(function(){
"use strict";
const SMR=window.SMR={Q:null,qts:0,ph:{}};
const n=v=>{const x=parseFloat(String(v==null?"":v).replace(/[^\d.\-]/g,""));return isFinite(x)?x:0};
const r2=v=>Math.round(n(v)*100)/100;
const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const RS=v=>typeof rs==="function"?rs(v):"₹"+Math.round(n(v));
const own=()=>typeof S!=="undefined"&&!!S.isOwner;
const tst=m=>{try{toast(m)}catch(e){}};
const by=()=>{try{return typeof biller==="function"?biller():""}catch(e){return ""}};
/* "आगे से" = 15-12-2026 से जुड़ा हर नया सामान */
SMR.START=Date.parse("2026-12-15T00:00:00+05:30");
const LOOSE=new Set(["mithai","fast","sabzi","mela"]);
const isTobI=it=>{try{return (typeof isTob==="function"&&!!isTob(it))||it.sub==="tob"}catch(e){return it.sub==="tob"}};
const mcOf=it=>{try{return typeof mcat==="function"?mcat(it):it.cat}catch(e){return it.cat}};
SMR.skip=it=>!it||it.virtual||it.sx||it.active===false||it.id==="xyz"||isTobI(it)||it.sub==="tob"||!!it.secret||it.unit==="kg"||LOOSE.has(mcOf(it))||it.cat==="fast";
const REF=()=>{try{return typeof S!=="undefined"&&S.db&&!S.demo?S.db.doc("days/_mrp/meta/q"):null}catch(e){return null}};
const PHREF=k=>{try{return typeof S!=="undefined"&&S.db&&!S.demo?S.db.doc("days/_mrp/meta/"+k):null}catch(e){return null}};
/* कतार: {f:{id:{ts,why,m?,off?}}, p:{id:{v,old,sale,ts,by,byName,ph,st?}}, h:{<id>_<ts>:{...}}} */
SMR.load=async function(force){if(!force&&SMR.Q&&Date.now()-SMR.qts<5*60e3)return SMR.Q;
  const r=REF();if(!r){SMR.Q=SMR.Q||{f:{},p:{},h:{}};return SMR.Q}
  try{const s=await r.get();const d=(s&&s.exists&&s.data())||{};SMR.Q={f:d.f||{},p:d.p||{},h:d.h||{}};SMR.qts=Date.now()}catch(e){SMR.Q=SMR.Q||{f:{},p:{},h:{}}}
  if(own())SMR.khSync().catch(()=>{});return SMR.Q};
const Qx=()=>SMR.Q||{f:{},p:{},h:{}};
/* शुद्ध: सामान को MRP पक्की करवानी है? कारण की सूची लौटाए (खाली = नहीं) — tests/mrp.py */
SMR.why=function(it,Q){if(SMR.skip(it))return [];Q=Q||Qx();const ok=n(it.mrpOk),W=[],mrp=n(it.mrp),sale=n(it.sale);
  if(!ok&&mrp>0&&sale>mrp+0.009)W.push("बिक्री "+RS(sale)+" MRP "+RS(mrp)+" से ज़्यादा");
  if(!ok&&!(mrp>0)&&sale>0&&n(it.addedTs)>=SMR.START)W.push("MRP नहीं लिखा");
  const f=(Q.f||{})[it.id];if(f&&n(f.ts)>ok&&!(n(f.off)>=n(f.ts)))W.push(f.why||"विक्रम जी ने जाँच माँगी");
  if(!ok&&n(it.addedTs)>=SMR.START&&!W.length)W.push("नया सामान — पैकेट का MRP पक्का करें");
  return W};
SMR.pend=(id,Q)=>{const p=((Q||Qx()).p||{})[id];return p&&!p.st?p:null};
SMR.list=function(Q){Q=Q||Qx();const rk=it=>{try{return typeof rkOf==="function"?String(rkOf(it)||""):String(it.rack||"")}catch(e){return ""}};
  return (typeof S!=="undefined"&&S.items||[]).map(it=>({it,why:SMR.why(it,Q),p:SMR.pend(it.id,Q),rk:rk(it)})).filter(x=>x.why.length)
    .sort((a,b)=>(!!b.p-!!a.p)||String(a.rk||"~").localeCompare(String(b.rk||"~"),"en",{numeric:true})||String(a.it.name).localeCompare(String(b.it.name)))};
SMR.ids=()=>new Set(SMR.list().map(x=>x.it.id));
SMR.count=()=>{try{const L=SMR.list();return {n:L.length,p:L.filter(x=>x.p).length}}catch(e){return {n:0,p:0}}};
/* 📒 मालिक के फ़ोन पर: ख़रीद-बिल का MRP (bhav.json items[id].m, ताले में) ≠ ऐप का MRP → सूची में (एक बार; मंज़ूरी के बाद फिर नहीं) */
SMR.khDiff=function(items,kh,Q){const out={};Q=Q||Qx();const K=(kh&&kh.items)||{};
  (items||[]).forEach(it=>{if(SMR.skip(it))return;const k=K[it.id];if(!k||!(n(k.m)>0)||!(n(it.mrp)>0))return;if(Math.abs(n(k.m)-n(it.mrp))<0.5)return;
    const f=(Q.f||{})[it.id];if(f&&n(f.m)===n(k.m))return;const bd=Date.parse((k.d||"")+"T23:59:59+05:30")||0;if(n(it.mrpOk)>=bd&&bd)return;
    out[it.id]={ts:Date.now(),m:n(k.m),why:"ख़रीद-बिल पर MRP "+RS(k.m)+", ऐप में "+RS(it.mrp)}});return out};
SMR._ks=0;SMR.khSync=async function(){if(!own()||!window.SPC||!SPC.khLoad||Date.now()-SMR._ks<10*60e3)return;SMR._ks=Date.now();
  const kh=await SPC.khLoad();const add=SMR.khDiff(S.items,kh,Qx());if(!Object.keys(add).length)return;
  const Q=Qx();Q.f=Object.assign({},Q.f,add);const r=REF();if(r)try{await r.set({f:add},{merge:true})}catch(e){}};

/* ---------- साथी: फोटो + नया MRP → कतार ---------- */
SMR.takePhoto=async function(id,file){try{const u=window.SPH&&SPH.compress?await SPH.compress(file):await new Promise((ok,no)=>{const fr=new FileReader();fr.onload=()=>ok(fr.result);fr.onerror=no;fr.readAsDataURL(file)});
    SMR.ph[id]=u;return u}catch(e){tst("📸 फोटो नहीं बनी — फिर से लें");return ""}};
SMR.send=async function(id,v){const it=typeof item==="function"?item(id):null;if(!it)return false;v=r2(v);
  if(!SMR.ph[id]){tst("📸 पहले पैकेट पर छपे MRP की फोटो लें");return false}
  if(!(v>0)){tst("पैकेट पर छपा MRP लिखें");return false}
  if(n(it.mrp)>0&&(v>n(it.mrp)*3||v<n(it.mrp)/3)&&SMR._sure!==id+":"+v){SMR._sure=id+":"+v;tst("⚠️ "+RS(it.mrp)+" → "+RS(v)+" बहुत बड़ा फ़र्क — सही है तो दोबारा दबाएँ");return false}
  SMR._sure="";const now=Date.now(),phk="ph_"+String(id).replace(/[^\w-]/g,"_")+"_"+now.toString(36);
  const p={v,old:n(it.mrp),sale:n(it.sale),ts:now,by:(S.uid||""),byName:by(),ph:phk,st:null};
  try{const pr=PHREF(phk);if(pr)await pr.set({d:SMR.ph[id],id,v,ts:now,by:p.by,byName:p.byName});const r=REF();if(r)await r.set({p:{[id]:p}},{merge:true})}
  catch(e){tst("भेजा नहीं — नेट देखें "+(e&&e.code||""));return false}
  const Q=Qx();Q.p=Object.assign({},Q.p,{[id]:p});SMR.Q=Q;SMR.phView=Object.assign(SMR.phView||{},{[phk]:SMR.ph[id]});delete SMR.ph[id];
  if(own())return SMR.approve(id);
  tst("✓ "+(it.short||it.name)+": MRP "+RS(v)+" विक्रम जी की मंज़ूरी को गया — बिक्री भाव वही रहेगा");return true};

/* ---------- मालिक: ✓ मंज़ूर / ✕ फिर से ---------- */
SMR.approve=async function(id){if(!own())return false;const it=typeof item==="function"?item(id):null,p=SMR.pend(id);if(!it||!p)return false;
  const now=Date.now(),v=r2(p.v),old=n(it.mrp),sale=n(it.sale);
  try{if(!S.demo&&S.db){await S.db.collection("items").doc(id).update({...(Math.abs(v-old)>0.004?{mrp:v}:{}),mrpOk:now,mrpBy:p.byName||"",fixTs:now,fixBy:S.uid||"",fixByName:by()});
      if(Math.abs(v-old)>0.004&&typeof logPrice==="function")await logPrice(id,"mrp",old,v);
      const r=REF();if(r)await r.set({p:{[id]:{st:"ok",okTs:now}},h:{[String(id)+"_"+now.toString(36)]:{...p,st:"ok",okTs:now,okBy:by()}}},{merge:true})}}
  catch(e){tst("मंज़ूरी सेव नहीं हुई — नेट देखें");return false}
  if(Math.abs(v-old)>0.004)it.mrp=v;it.mrpOk=now;it.mrpBy=p.byName||"";const Q=Qx();Q.p[id]={...p,st:"ok",okTs:now};
  try{window.SUD&&SUD.logFix&&Math.abs(v-old)>0.004&&SUD.logFix({id,name:it.name,k:"mrp",from:old||"",to:v})}catch(e){}
  const hi=sale>v+0.009;tst("✓ "+(it.short||it.name)+": MRP "+RS(v)+" पक्का"+(hi?" · बिक्री "+RS(sale)+" अब MRP से ज़्यादा — ✏️ से भाव देखें":" · बिक्री भाव वही"));
  if(hi)try{window.SB&&SB.warnBar&&SB.warnBar("💲 "+(it.short||it.name)+": बिक्री "+RS(sale)+" पक्के MRP "+RS(v)+" से ज़्यादा — भाव आप तय करें")}catch(e){}
  return true};
SMR.reject=async function(id){if(!own())return false;const p=SMR.pend(id);if(!p)return false;const now=Date.now();
  try{const r=REF();if(r)await r.set({p:{[id]:{st:"no",noTs:now}},h:{[String(id)+"_"+now.toString(36)]:{...p,st:"no",noTs:now,noBy:by()}}},{merge:true})}catch(e){tst("सेव नहीं हुआ — नेट देखें");return false}
  Qx().p[id]={...p,st:"no",noTs:now};tst("✕ फिर से फोटो माँगी — सामान सूची में ही रहेगा");return true};
/* मालिक का ✏️ पॉपअप: "📸 MRP पक्की करवाएँ" (सूची में डालो) */
SMR.flag=async function(id,on){if(!own())return false;const now=Date.now(),f=on?{ts:now,why:"विक्रम जी ने जाँच माँगी"}:{off:now};
  try{const r=REF();if(r)await r.set({f:{[id]:f}},{merge:true})}catch(e){return false}const Q=Qx();Q.f[id]={...(Q.f[id]||{}),...f};return true};
SMR.photo=async function(k){if(SMR.phView&&SMR.phView[k])return SMR.phView[k];const r=PHREF(k);if(!r)return "";
  try{const s=await r.get();const u=s&&s.exists?String((s.data()||{}).d||""):"";SMR.phView=Object.assign(SMR.phView||{},{[k]:u});return u}catch(e){return ""}};

/* ---------- 💲 भाव जाँच की पंक्ति (SPC.bodyHTML इसी को बुलाता है जब फ़िल्टर "mrpok" हो) ---------- */
const ago=t=>{try{return typeof agoTxt==="function"?agoTxt(t):""}catch(e){return ""}};
SMR.rowHTML=function(x){const it=x.it,id=E(it.id),W=SMR.why(it),p=SMR.pend(it.id),mine=SMR.ph[it.id];
  const nm=E(window.SE&&SE.capNm?SE.capNm(it.short||it.name):(it.short||it.name));
  const rk=x.rk?`<i class="rk">📍${E(x.rk)}</i>`:"";
  const head=`<div class="spc-t smr-t">${typeof tileHTML==="function"?tileHTML(it):""}<span class="spc-m"><b>${nm}</b>
      <small>${rk}ऐप में MRP <strong>${n(it.mrp)>0?RS(it.mrp):"—"}</strong> · बिक्री <strong>${n(it.sale)>0?RS(it.sale):"—"}</strong></small>
      <span class="spc-tg">${W.slice(0,2).map(w=>`<em class="${/ज़्यादा/.test(w)?"r":"y"}">${E(w)}</em>`).join("")}</span></span></div>`;
  let pend="";
  if(p)pend=own()
    ?`<div class="smr-p"><button type="button" class="smr-pv" data-smrsee="${E(p.ph)}" aria-label="${nm} — भेजी फोटो देखें">📷</button>
       <span><b>${E(p.byName||"साथी")}</b> ने पैकेट पर MRP <b>${RS(p.v)}</b> बताया <small>(ऐप में ${n(p.old)>0?RS(p.old):"—"} · ${E(ago(p.ts))})</small></span>
       <div class="smr-pb"><button type="button" class="big smr-ok" data-smrok="${id}">✓ MRP ${RS(p.v)} मंज़ूर</button><button type="button" class="chip smr-no" data-smrno="${id}">✕ फिर से फोटो</button></div>
       <div class="smr-img" id="smrImg-${id}" hidden></div></div>`
    :`<p class="smr-wait">⏳ ${E(p.byName||"साथी")} ने MRP <b>${RS(p.v)}</b> भेजा — विक्रम जी की मंज़ूरी बाकी</p>`;
  const form=`<div class="smr-f"><label class="smr-cam${mine?" got":""}" role="button" tabindex="0">${mine?`<img src="${E(mine)}" alt="">✓ फोटो`:"📸 पैकेट का MRP"}<input type="file" accept="image/*" capture="environment" data-smrph="${id}" hidden></label>
      <input class="smr-v" inputmode="decimal" autocomplete="off" data-smrv="${id}" placeholder="छपा MRP ₹" aria-label="${nm} — पैकेट पर छपा MRP">
      <button type="button" class="chip smr-go" data-smrgo="${id}">${own()?"✓ पक्का":"✓ भेजें"}</button></div>`;
  return `<div class="spc-r smr-r${p?" pend":""}" data-spcrow="${id}">${head}<div class="smr-b">${pend}${p&&!own()?"":form}
    ${own()?"":`<small class="note smr-n">बिक्री भाव नहीं बदलेगा — विक्रम जी मंज़ूरी देंगे</small>`}</div></div>`};

/* ---------- रिपोर्ट + ऑडिटर ---------- */
SMR.repLine=function(){const c=SMR.count();if(!c.n)return null;return {k:"mrp",t:"📸 "+c.n+" सामान का MRP पक्का करना बाकी"+(c.p?" · "+c.p+" आपकी मंज़ूरी को":""),e:"MRP CHECK PENDING: "+c.n+(c.p?" ("+c.p+" to approve)":"")}};
SMR.audHTML=function(){if(!own())return "";const c=SMR.count();if(!c.n)return "";
  return `<div class="sau-gap smr-aud" role="group" aria-label="MRP पक्की करें"><b>📸 ${c.n} सामान का MRP पक्का करना बाकी</b>${c.p?` <small>— ${c.p} की फोटो आ गई, आपकी मंज़ूरी बाकी</small>`:` <small class="note">— साथी पैकेट की फोटो लें</small>`}
    <button type="button" class="chip" data-smropen>📸 सूची खोलें</button></div>`};
SMR.open=function(){if(!window.SPC||!SPC.open)return;SMR.load(true).then(()=>{try{SPC.redraw()}catch(e){}});SPC.open("mrpok")};

/* ---------- 💲 भाव जाँच में जोड़ना ---------- */
function hook(){if(!window.SPC||!SPC.F||SPC.F.mrpok)return !!(window.SPC&&SPC.F&&SPC.F.mrpok);
  const F={};Object.keys(SPC.F).forEach(k=>{F[k]=SPC.F[k];if(k==="bad")F.mrpok=["📸 MRP पक्की करें",x=>SMR.why(x.it).length>0]});if(!F.mrpok)F.mrpok=["📸 MRP पक्की करें",x=>SMR.why(x.it).length>0];
  Object.keys(SPC.F).forEach(k=>delete SPC.F[k]);Object.assign(SPC.F,F);
  const ob=SPC.bodyHTML;SPC.bodyHTML=function(){const h=ob.apply(this,arguments);if(SPC.f!=="mrpok")return h;
    const q=String(SPC.q||"").trim().toLowerCase(),L=SMR.list().filter(x=>!q||((x.it.name||"")+" "+(x.it.hi||"")+" "+(x.it.code||"")+" "+(x.it.barcode||"")+" "+x.rk).toLowerCase().includes(q)),rows=L.map(x=>SMR.rowHTML(x)).join("");const c=SMR.count();
    const top=`<p class="smr-top">${own()?`📸 पैकेट पर छपा MRP देखकर फोटो लें — आपकी मंज़ूरी से ही MRP बदलेगा, <b>बिक्री भाव कभी अपने-आप नहीं</b>। तम्बाकू-सिगरेट इसमें नहीं।${c.p?` <b>${c.p} की फोटो आ गई — मंज़ूर करें।</b>`:""}`:`📸 पैकेट पर छपे MRP की फोटो लें, MRP लिखें, ✓ भेजें। बिक्री भाव नहीं बदलेगा — विक्रम जी मंज़ूरी देंगे।`}</p>`;
    return h.replace(/<div class="spc-l">[\s\S]*$/,`<div class="spc-l">${top}${L.length?`<section class="spc-g">${rows}</section>`:`<p class="spc-empty">✅ सब सामान का MRP पक्का है</p>`}</div>`)};
  const oo=SPC.open;SPC.open=function(f){const r=oo.apply(this,arguments);SMR.load().then(()=>{try{if(document.getElementById("spcBody"))SPC.redraw()}catch(e){}});return r};
  /* ✏️ पॉपअप (मालिक): "📸 MRP पक्की करवाएँ" बटन */
  const oe=SPC.editPop;SPC.editPop=function(it){const r=oe.apply(this,arguments);try{if(own()&&it&&!SMR.skip(it)){const q=document.querySelector(".qpop.spc-ep [data-rnsave]");
      if(q&&!document.querySelector("[data-smrflag]")){const on=SMR.why(it).length>0;q.insertAdjacentHTML("afterend",`<button type="button" class="chip smr-fl" data-smrflag="${E(it.id)}" aria-pressed="${on}">${on?"📸 MRP पक्की करें सूची में है":"📸 MRP पक्की करवाएँ (साथी फोटो लें)"}</button>`)}}}catch(e){}return r};
  return true}
if(!hook()){let k=0;const t=setInterval(()=>{if(hook()||++k>40)clearInterval(t)},250)}
/* आज की रिपोर्ट (SAJ.warn) + ऑडिटर (SAU.html) */
function hook2(){let a=0,b=0;
  if(window.SAJ&&SAJ.warn&&!SAJ.warn._smr){const o=SAJ.warn;SAJ.warn=function(){const W=o.apply(this,arguments);try{const x=SMR.repLine();if(x)W.push(x)}catch(e){}return W};SAJ.warn._smr=1}
  if(window.SAJ&&SAJ.warn&&SAJ.warn._smr)a=1;
  if(window.SAU&&SAU.html&&!SAU.html._smr){const o=SAU.html;SAU.html=function(){const h=o.apply(this,arguments);let m="";try{m=SMR.audHTML()}catch(e){}
      if(!m)return h;if(!h)return `<div class="card2 sau" role="region" aria-label="ऑडिटर की नज़र"><h3>🕵️ ऑडिटर की नज़र <small class="note">(सिर्फ़ आपको)</small></h3>${m}</div>`;
      return h.replace(/(<p class="note"[^>]*>[^<]*<\/p>)/,"$1"+m)};SAU.html._smr=1}
  if(window.SAU&&SAU.html&&SAU.html._smr)b=1;return a&&b}
if(!hook2()){let k=0;const t=setInterval(()=>{if(hook2()||++k>40)clearInterval(t)},250)}
/* मालिक का फ़ोन: ऐप खुलने के कुछ देर बाद एक बार कतार पढ़े (रिपोर्ट/ऑडिटर की गिनती के लिए; फिर 5 मिनट की याद) */
setTimeout(()=>{try{if(own()&&!document.hidden)SMR.load()}catch(e){}},20000);

document.addEventListener("change",async e=>{const f=e.target.closest&&e.target.closest("[data-smrph]");if(!f||!f.files||!f.files[0])return;const id=f.dataset.smrph;
  tst("📸 फोटो बन रही है…");if(await SMR.takePhoto(id,f.files[0])){try{SPC.redraw()}catch(x){}const v=document.querySelector(`[data-smrv="${CSS.escape(id)}"]`);if(v)v.focus()}});
document.addEventListener("click",async e=>{let b;const t=e.target;if(!t.closest)return;
  if(t.closest("[data-smropen]")){e.preventDefault();SMR.open();return}
  if((b=t.closest("[data-smrgo]"))){const id=b.dataset.smrgo,i=document.querySelector(`[data-smrv="${CSS.escape(id)}"]`);b.disabled=true;
    try{if(await SMR.send(id,i&&i.value))SPC.redraw()}finally{b.disabled=false}return}
  if((b=t.closest("[data-smrok]"))){b.disabled=true;if(await SMR.approve(b.dataset.smrok))SPC.redraw();else b.disabled=false;return}
  if((b=t.closest("[data-smrno]"))){if(await SMR.reject(b.dataset.smrno))SPC.redraw();return}
  if((b=t.closest("[data-smrsee]"))){const row=b.closest(".smr-r"),box=row&&row.querySelector(".smr-img");if(!box)return;if(!box.hidden){box.hidden=true;return}
    box.hidden=false;box.innerHTML=`<p class="note">📷 फोटो आ रही है…</p>`;const u=await SMR.photo(b.dataset.smrsee);box.innerHTML=u?`<img src="${E(u)}" alt="पैकेट पर छपा MRP">`:`<p class="note">फोटो नहीं मिली</p>`;return}
  if((b=t.closest("[data-smrflag]"))){const id=b.dataset.smrflag,on=b.getAttribute("aria-pressed")!=="true";if(await SMR.flag(id,on)){b.setAttribute("aria-pressed",String(on));b.textContent=on?"📸 MRP पक्की करें सूची में है":"📸 MRP पक्की करवाएँ (साथी फोटो लें)";tst(on?"📸 सूची में डाला — साथी पैकेट की फोटो लेंगे":"सूची से हटाया")}return}});

const css=document.createElement("style");css.textContent=`
.smr-top{margin:0 0 8px;padding:8px 10px;border-radius:12px;background:var(--surface2,#f3f4ff);font-size:13px;line-height:1.45;color:var(--ink)}
.spc .smr-r{padding:0 0 8px}.spc .smr-r.pend{background:color-mix(in srgb,var(--haldi,#f59e0b) 8%,transparent)}
.smr-t{cursor:default}.smr-b{display:grid;gap:6px;padding:0 10px}
.smr-f{display:grid;grid-template-columns:auto 1fr auto;gap:6px;align-items:stretch}
.smr-cam{display:flex;align-items:center;justify-content:center;gap:4px;min-height:46px;padding:0 10px;border-radius:12px;border:1.5px dashed var(--line,#cbd5e1);background:var(--surface,#fff);color:var(--ink);font-weight:800;font-size:13.5px;cursor:pointer;white-space:nowrap}
.smr-cam.got{border-style:solid;border-color:#16a34a;color:#15803d}.smr-cam img{width:34px;height:34px;object-fit:cover;border-radius:8px}
.smr-v{min-width:0;min-height:46px;padding:0 10px;border-radius:12px;border:1.5px solid var(--line,#ddd);background:var(--surface,#fff);color:var(--ink);font:800 18px inherit}
.smr-go{min-height:46px;min-width:76px;font-weight:800}
.smr-n{margin:0}.smr-wait{margin:0;font-size:13px;color:#854d0e;background:#fef9c3;border-radius:10px;padding:6px 9px}
.smr-p{display:grid;grid-template-columns:46px 1fr;gap:6px 8px;align-items:center;padding:8px;border-radius:12px;border:1.5px solid var(--haldi,#f59e0b);background:var(--surface,#fff)}
.smr-p>span{font-size:13.5px;line-height:1.4;color:var(--ink)}.smr-p small{color:var(--muted)}
.smr-pv{width:46px;height:46px;border-radius:12px;border:1.5px solid var(--line,#ddd);background:var(--surface2,#f3f4ff);font-size:20px;cursor:pointer}
.smr-pb{grid-column:1/-1;display:grid;grid-template-columns:1fr auto;gap:6px}.smr-pb .big{margin:0;min-height:46px}.smr-pb .chip{min-height:46px}
.smr-img{grid-column:1/-1}.smr-img img{display:block;width:100%;max-height:320px;object-fit:contain;border-radius:10px;background:#000}
.smr-fl{display:block;width:100%;margin-top:6px;min-height:42px;font-weight:800}.smr-fl[aria-pressed="true"]{background:#fef9c3;color:#854d0e;border-color:#f59e0b}
.smr-aud{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.smr-aud .chip{min-height:38px}
html[data-theme="dark"] .smr-wait{background:#713f12;color:#fef08a}html[data-theme="dark"] .smr-cam.got{color:#86efac;border-color:#22c55e}
html[data-theme="dark"] .smr-fl[aria-pressed="true"]{background:#713f12;color:#fef08a}`;
document.head.appendChild(css);
})();
