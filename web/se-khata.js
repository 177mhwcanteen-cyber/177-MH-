/* 📒🏢 SKT — उधार · संस्था का बिल-रजिस्टर (177 MH, 02-12-2026, विक्रम जी)
   "किस दिन किस व्यक्ति/संस्था ने सामान लिया — ट्रेस हो; बिल पर टैप = बिल खुले (स्क्रीनशॉट/WhatsApp); तारीख से–तक, पार्टी खोज;
    संस्था ने कब पेमेंट दिया, कब उधार लिया; आज के बिल/रिपोर्ट/खाते में जहाँ भी बिल दिखे, टैप करते ही खुले।"
   • 177 MH का अपना मॉड्यूल — सब्ज़ी एक्सप्रेस में अलग (उसका अपना कोड), डेटा कभी नहीं मिलता।
   • बिल: days/<d>/bills (mode "inst" = 🏢 संस्था चालान, pay.udhar>0 = 📒 उधार) — दिन-वार कैश; जमा: S.ledger (type jama)।
   • कहीं भी <… data-skob="बिल नं" data-skd="तारीख"> = टैप पर बिल खुले (SKT.open)।
   ब्योरा: docs/उधार-संस्था-रजिस्टर-और-बिलिंग-सुधार-प्रॉम्प्ट-02-12.txt */
(function(){
"use strict";
if(window.SKT)return;
const SKT=window.SKT={seg:"khata",f:{from:"",to:"",kind:"all",q:"",who:""},days:{},busy:false};
const num=v=>{const n=parseFloat(String(v??"").replace(",","."));return isFinite(n)?n:0};
const T=()=>today(),D=(d,n)=>{const x=new Date(d+"T12:00:00");x.setDate(x.getDate()+n);return today(x)};
const LS={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
SKT.seg=LS.get("skt_seg")||"khata";
SKT.rng=function(){const f=SKT.f,to=f.to||T(),from=f.from||D(to,-6);return from<=to?[from,to]:[to,from]};
const dayList=(a,b)=>{const L=[];let d=a;for(let i=0;i<93&&d<=b;i++){L.push(d);d=D(d,1)}return L};
/* दिन-वार बिल (आज/चुना दिन = S.dayBills; बाकी Firestore, 3 मिनट कैश) */
SKT.load=async function(){const [a,b]=SKT.rng();const need=dayList(a,b).filter(d=>!(d===S.billsDate)&&!(SKT.days[d]&&Date.now()-SKT.days[d].t<180000));
  if(!need.length||SKT.busy||S.demo||!S.db)return false;SKT.busy=true;
  try{await Promise.all(need.map(async d=>{try{const q=await S.db.collection("days/"+d+"/bills").get();SKT.days[d]={t:Date.now(),b:q.docs.map(x=>({...x.data(),date:x.data().date||d}))}}catch(e){SKT.days[d]={t:Date.now(),b:[]}}}))}finally{SKT.busy=false}return true};
SKT.billsIn=function(a,b){let out=[];dayList(a,b).forEach(d=>{if(d===S.billsDate)out=out.concat((S.dayBills||[]).map(x=>({...x,date:x.date||d})));else if(SKT.days[d])out=out.concat(SKT.days[d].b)});return out};
const kindOf=b=>b.mode==="inst"?"inst":num(b.pay&&b.pay.udhar)>0?"ud":"";
const itemsTxt=b=>(b.lines||[]).map(l=>(l.realName||l.name||"")).join(" ");
SKT.rows=function(){const [a,b]=SKT.rng(),f=SKT.f,q=f.q.trim().toLowerCase();
  /* 🔒 11-12 (ऑडिट-2): साथी को सिर्फ़ अपने बिल/जमा — "साथी सिर्फ़ अपनी बिक्री देखें" */const mine=x=>S.isOwner||S.demo||!S.uid||x.by===S.uid;
  const R=SKT.billsIn(a,b).filter(x=>!x.cancelled&&kindOf(x)&&mine(x)).map(x=>({t:kindOf(x),ts:x.ts,date:x.date,party:x.partyName||x.custName||"",amt:x.mode==="inst"?num(x.total):num(x.pay.udhar),total:num(x.total),no:x.no,by:x.byName||"",n:(x.lines||[]).length,items:itemsTxt(x),pid:x.partyId||""}));
  (S.ledger||[]).filter(l=>l.type==="jama"&&l.date>=a&&l.date<=b&&mine(l)).forEach(l=>R.push({t:"jama",ts:l.ts,date:l.date,party:l.partyName||"",amt:num(l.amt),no:"",by:l.byName||"",mode:l.mode,pid:l.partyId||"",items:""}));
  return R.filter(r=>(f.kind==="all"||r.t===f.kind)&&(!f.who||r.by===f.who)&&(!q||[r.party,r.no,r.by,r.items].join(" ").toLowerCase().includes(q))).sort((x,y)=>y.ts-x.ts)};
const PILL={ud:'<span class="pill red">📒 उधार</span>',inst:'<span class="pill blue">🏢 संस्था</span>',jama:'<span class="pill green">💰 जमा</span>'};
const wd=d=>{try{return new Date(d+"T12:00:00").toLocaleDateString("hi-IN",{weekday:"short"})}catch(e){return ""}};
SKT.segHTML=()=>`<div class="skt-seg" role="tablist">${[["khata","👥 उधार खाते"],["reg","🧾 बिल-रजिस्टर (उधार · संस्था)"]].map(([k,t])=>`<button type="button" role="tab" data-sktseg="${k}" aria-selected="${SKT.seg===k}" aria-pressed="${SKT.seg===k}">${t}</button>`).join("")}</div>`;
SKT.html=function(){const [a,b]=SKT.rng(),f=SKT.f,multi=true;
  if(!S.demo&&S.db&&dayList(a,b).some(d=>d!==S.billsDate&&!SKT.days[d]))SKT.load().then(x=>{if(x&&S.tab==="udhar"&&SKT.seg==="reg")SKT.render()});
  const loading=dayList(a,b).some(d=>d!==S.billsDate&&!SKT.days[d])&&!S.demo&&!!S.db;
  const L=SKT.rows(),all=SKT.billsIn(a,b);const who=[...new Set(all.map(x=>x.byName).filter(Boolean))];
  const insts=[...new Set(all.filter(x=>x.mode==="inst"&&!x.cancelled).map(x=>x.partyName).filter(Boolean))].slice(0,8);
  const sm=k=>r2(L.filter(r=>r.t===k).reduce((s,r)=>s+r.amt,0)),y=D(T(),-1),m1=T().slice(0,8)+"01";
  const fy=(+T().slice(5,7)>=4?+T().slice(0,4):+T().slice(0,4)-1)+"-04-01";
  const qk=[[T(),T(),"आज"],[y,y,"कल"],[D(T(),-6),T(),"7 दिन"],[D(T(),-29),T(),"30 दिन"],[m1,T(),"इस महीने"],[fy,T(),"📅 वित्त वर्ष"]];
  let lastD="";const body=L.map(r=>{const hd=r.date!==lastD?(lastD=r.date,`<div class="skt-dh">📅 ${fdate(r.date)} · ${wd(r.date)}</div>`):"";
    return hd+`<button type="button" class="li skt-r ${r.t}" ${r.no?`data-skob="${esc(r.no)}" data-skd="${esc(r.date)}"`:`data-sktparty="${esc(r.pid)}"`}>
      <div class="mid"><b>${esc(r.party||"—")} ${PILL[r.t]}</b><span>${ftime(r.ts)}${r.no?" · बिल "+esc(r.no):r.mode?" · "+(r.mode==="upi"?"UPI":"नकद"):""}${r.by?" · "+esc(r.by):""}${r.n?" · "+r.n+" चीज़ें":""}</span>${r.items&&f.q?`<small class="skt-it">${esc(r.items.slice(0,90))}</small>`:""}</div>
      <div class="rt"><b>${rs(r.amt)}</b><small>${r.no?"🧾 खोलें ›":"खाता ›"}</small></div></button>`}).join("");
  return `<div class="bfbar skt-bar">
    <div class="bf-r">${qk.map(([x,z,t])=>`<button type="button" class="chip" data-sktq="${x}|${z}" aria-pressed="${a===x&&b===z}">${t}</button>`).join("")}
      <label class="bf-d">से<input type="date" id="sktFrom" value="${a}"></label><label class="bf-d">तक<input type="date" id="sktTo" value="${b}"></label></div>
    <div class="bf-r">${[["all","सब"],["ud","📒 उधार (व्यक्ति)"],["inst","🏢 अपनी संस्था"],["jama","💰 जमा / पेमेंट"]].map(([k,t])=>`<button type="button" class="chip" data-sktk="${k}" aria-pressed="${f.kind===k}">${t}</button>`).join("")}</div>
    ${insts.length&&(f.kind==="inst"||f.kind==="all")?`<div class="bf-r">${insts.map(n=>`<button type="button" class="chip skt-pn" data-sktp="${esc(n)}" aria-pressed="${f.q===n}">🏢 ${esc(n)}</button>`).join("")}</div>`:""}
    <div class="bf-r"><input class="inp bf-q" id="sktQ" type="search" value="${esc(f.q)}" placeholder="🔍 पार्टी / संस्था / बिल नं / सामान" autocomplete="off">${who.length>1?`<select class="inp bf-w" id="sktW" aria-label="किसने बिल बनाया"><option value="">👥 सब साथी</option>${who.map(w=>`<option ${w===f.who?"selected":""}>${esc(w)}</option>`).join("")}</select>`:""}</div></div>
  ${loading?`<p class="note">⏳ ${fdate(a)} से ${fdate(b)} तक के बिल आ रहे हैं…</p>`:""}
  ${window.SRP&&SRP.udSpark&&L.length?SRP.udSpark(L,a,b):""}
  ${S.isOwner?`<div class="kpis k4"><div class="kpi red"><span>📒 उधार दिया</span><b>${rs(sm("ud"))}</b></div><div class="kpi blue"><span>🏢 संस्था को माल</span><b>${rs(sm("inst"))}</b></div><div class="kpi"><span>💰 जमा मिला</span><b>${rs(sm("jama"))}</b></div><div class="kpi"><span>एंट्री</span><b>${L.length}</b></div></div>`:""}
  ${L.length&&S.isOwner?`<button type="button" class="big ghost skt-wa" data-sktwa>📲 यह सूची WhatsApp पर भेजें</button>`:""}
  <div class="list">${body||`<div class="empty"><b>इन तारीखों में कोई उधार/संस्था बिल नहीं</b>ऊपर तारीख या फ़िल्टर बदलें</div>`}</div>
  <p class="note" style="margin:8px 0 0">🧾 बिल पर टैप = पूरा बिल खुलेगा — वहीं से WhatsApp / PDF / प्रिंट। 💰 जमा पर टैप = उस पार्टी का पूरा खाता।</p>`};
SKT.render=function(){const el=document.getElementById("p-udhar");if(!el)return;el.innerHTML=`<h2 class="sec">उधार खाता</h2>`+SKT.segHTML()+SKT.html()};
SKT.waText=function(){const [a,b]=SKT.rng(),L=SKT.rows();const nm={ud:"उधार",inst:"संस्था",jama:"जमा"};
  return `*177 वेट कैंटीन — ${fdate(a)}${a!==b?" से "+fdate(b):""}*${SKT.f.q?"\n🔍 "+SKT.f.q:""}\n`+L.slice(0,60).map(r=>`${fdate(r.date).slice(0,5)} ${ftime(r.ts)} · ${r.party} · ${nm[r.t]} ₹${r.amt}${r.no?" · बिल "+r.no:""}`).join("\n")+(L.length>60?`\n…और ${L.length-60}`:"")};
/* 🔒 12-12 (विक्रम जी: "उधार मज़बूत हो, ऐप डिलीट हो जाए तो दिक्कत न हो"): उधार-खाते के ऊपर भरोसा-पट्टी +
   पूरी उधार-बही CSV (मालिक) + हर खाते का पूरा हिसाब WhatsApp पर। उधार/जमा Firebase बादल में — फोन नहीं, खाता असली जगह। */
SKT.book=function(){const P={};(S.parties||[]).forEach(p=>P[p.id]=p);const L=(S.ledger||[]).slice().sort((a,b)=>String(a.partyId).localeCompare(String(b.partyId))||(a.ts||0)-(b.ts||0));
  const out=[];let cur=null,run=0;L.forEach(l=>{if(l.partyId!==cur){cur=l.partyId;run=0}const a=num(l.amt);run=Math.round((run+(l.type==="udhar"?a:-a))*100)/100;
    const p=P[l.partyId]||{},d=l.ts?new Date(l.ts):null;out.push({pid:l.partyId,nm:p.name||l.partyName||"",ph:p.phone||"",qtr:p.qtr||"",date:l.date||(d?today(d):""),tm:d?d.toLocaleTimeString("hi-IN",{hour:"2-digit",minute:"2-digit"}):"",type:l.type==="udhar"?"उधार":"जमा",amt:a,bill:l.billNo||"",by:l.byName||"",note:l.note||"",bal:run})});return out};
SKT.csv=function(){const q=v=>{const x=String(v==null?"":v);return /[",\n]/.test(x)?'"'+x.replace(/"/g,'""')+'"':x};
  const R=SKT.book(),H=["खाता","मोबाइल","यूनिट","तारीख","समय","उधार/जमा","रकम","बिल नं","किसने","नोट","इसके बाद बाकी"];
  return "﻿"+[H].concat(R.map(r=>[r.nm,r.ph,r.qtr,r.date,r.tm,r.type,r.amt,r.bill,r.by,r.note,r.bal])).map(x=>x.map(q).join(",")).join("\n")};
SKT.stmtText=function(pid){const p=(S.parties||[]).find(x=>x.id===pid)||{},R=SKT.book().filter(r=>r.pid===pid),last=R.slice(-15),b=R.length?R[R.length-1].bal:0;
  return `🧾 ${p.name||""} जी — उधार का पूरा हिसाब\n${R.length>15?"(आख़िरी 15 लेन-देन)\n":""}`+last.map(r=>`${r.date?fdate(r.date):""} ${r.type} ₹${r.amt}${r.bill?" · बिल "+r.bill:""} → बाकी ₹${r.bal}`).join("\n")+`\n\nकुल बाकी: ₹${b}\n🙏 धन्यवाद`};
SKT.safeHTML=function(){const n=(S.ledger||[]).length,lastTs=(S.ledger||[]).reduce((m,l)=>Math.max(m,+l.ts||0),0),on=navigator.onLine!==false;
  return `<div class="skt-safe" role="note"><span class="ic" aria-hidden="true">🔒</span><div><b>उधार पक्का सुरक्षित</b><small>हर उधार और जमा Firebase बादल में — फोन खोए या ऐप हट जाए तब भी सब वापस मिलता है (वही लॉगिन)। ${n} लेन-देन${lastTs?" · आख़िरी "+new Date(lastTs).toLocaleString("hi-IN",{day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit"}):""}${on?"":" · 📶 नेट नहीं — जमा फोन में रखी है, नेट आते ही अपने-आप चढ़ेगी"}</small>
  ${S.isOwner?`<button type="button" class="chip" data-sktcsv>📥 पूरी उधार-बही (Excel)</button>`:""}</div></div>`};
SKT.dl=async function(){const txt=SKT.csv(),nm="udhar-bahi-"+T();SKT.lastCsv=txt;
  try{if(window.SX&&SX.shareBlob){await SX.shareBlob(new Blob([txt],{type:"text/csv"}),nm,"csv","text/csv","");return}}catch(x){}
  try{const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([txt],{type:"text/csv"}));a.download=nm+".csv";document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},500);toast("📥 "+nm+".csv")}catch(x){toast("फ़ाइल नहीं बनी")}};
/* 🧾 कहीं से भी बिल खोलो */
SKT.open=async function(no,date){if(!no)return;let b=(S.dayBills||[]).find(x=>x.no===no);
  if(!b)for(const d in SKT.days){b=(SKT.days[d].b||[]).find(x=>x.no===no);if(b)break}
  if(!b&&window.SF&&SF.rng&&Array.isArray(SF.rng.bills))b=SF.rng.bills.find(x=>x.no===no);
  if(!b&&date&&!S.demo&&S.db){try{const g=await S.db.doc("days/"+date+"/bills/"+no).get();if(g.exists)b={...g.data(),date:g.data().date||date}}catch(e){}}
  if(!b&&window.SF&&SF.decodeBill&&!S.demo&&S.db){const d=SF.decodeBill(no);if(d&&d.date){try{const g=await S.db.doc("days/"+d.date+"/bills/"+no).get();if(g.exists)b=g.data()}catch(e){}}}
  if(!b){toast("🧾 बिल "+no+" नहीं मिला"+(date?" ("+fdate(date)+")":""));return}
  if(typeof showReceipt==="function")showReceipt(b,false)};
SKT.go=function(o){o=o||{};SKT.seg="reg";LS.set("skt_seg","reg");Object.assign(SKT.f,o);S.tab="udhar";if(typeof showTab==="function")showTab();setTimeout(()=>window.scrollTo(0,0),50)};
/* 📈 रिपोर्ट "आज का उधार": आज के उधार + संस्था बिल, टैप = बिल */
SKT.todayHTML=function(){const L=(S.dayBills||[]).filter(b=>!b.cancelled&&kindOf(b)).sort((a,b)=>b.ts-a.ts);
  return `<div class="card2"><h3>📒 आज किसने उधार / संस्था में माल लिया (${L.length})</h3><div class="list">${L.length?L.map(b=>`<button type="button" class="li skt-r ${kindOf(b)}" data-skob="${esc(b.no)}" data-skd="${esc(b.date||S.billsDate)}"><div class="mid"><b>${esc(b.partyName||"—")} ${PILL[kindOf(b)]}</b><span>${ftime(b.ts)} · बिल ${esc(b.no)} · ${esc(b.byName||"")} · ${(b.lines||[]).length} चीज़ें</span></div><div class="rt"><b>${rs(b.mode==="inst"?b.total:b.pay.udhar)}</b><small>🧾 खोलें ›</small></div></button>`).join(""):'<div class="empty">आज कोई उधार / संस्था बिल नहीं</div>'}</div>
  <button type="button" class="big ghost" data-sktgo style="margin-top:8px">🧾 पूरा रजिस्टर — तारीख से–तक, पार्टी खोज ›</button></div>`};
document.addEventListener("click",e=>{const t=e.target;if(!t||!t.closest)return;let b;
  if((b=t.closest("[data-skob]"))){e.preventDefault();SKT.open(b.dataset.skob,b.dataset.skd);return}
  if((b=t.closest("[data-sktseg]"))){SKT.seg=b.dataset.sktseg;LS.set("skt_seg",SKT.seg);if(typeof renderUdhar==="function")renderUdhar();return}
  if((b=t.closest("[data-sktq]"))){const [x,z]=b.dataset.sktq.split("|");SKT.f.from=x;SKT.f.to=z;SKT.render();return}
  if((b=t.closest("[data-sktk]"))){SKT.f.kind=b.dataset.sktk;SKT.render();return}
  if((b=t.closest("[data-sktp]"))){SKT.f.q=SKT.f.q===b.dataset.sktp?"":b.dataset.sktp;SKT.render();return}
  if((b=t.closest("[data-sktparty]"))){if(b.dataset.sktparty&&typeof openParty==="function")openParty(b.dataset.sktparty);return}
  if(t.closest("[data-sktcsv]")){SKT.dl();return}
  if((b=t.closest("[data-sktst]"))){e.preventDefault();const pid=b.dataset.sktst,p=(S.parties||[]).find(x=>x.id===pid)||{};try{window.open(typeof waLink==="function"?waLink(SKT.stmtText(pid),p.phone):"https://wa.me/?text="+encodeURIComponent(SKT.stmtText(pid)),"_blank")}catch(x){}return}
  if(t.closest("[data-sktgo]")){SKT.go({from:T(),to:T(),kind:"all",q:""});return}
  if(t.closest("[data-sktwa]")){try{window.open("https://wa.me/?text="+encodeURIComponent(SKT.waText()),"_blank")}catch(x){}return}});
document.addEventListener("change",e=>{const t=e.target;if(t.id==="sktFrom"||t.id==="sktTo"){SKT.f[t.id==="sktFrom"?"from":"to"]=t.value||T();SKT.render();return}if(t.id==="sktW"){SKT.f.who=t.value;SKT.render()}});
document.addEventListener("input",e=>{if(e.target.id!=="sktQ")return;SKT.f.q=e.target.value;clearTimeout(SKT._t);SKT._t=setTimeout(()=>{const pos=e.target.selectionStart;SKT.render();const x=document.getElementById("sktQ");if(x){x.focus();try{x.setSelectionRange(pos,pos)}catch(y){}}},250)});
const st=document.createElement("style");st.textContent=`
.skt-seg{display:grid;grid-template-columns:1fr 1.6fr;gap:6px;margin:0 0 10px}.skt-seg button{min-height:44px;border-radius:12px;border:1.5px solid var(--line,#e5e7eb);background:var(--surface,#fff);color:inherit;font-weight:800;font-size:13.5px;padding:6px}
.skt-safe{display:flex;gap:10px;align-items:flex-start;margin:0 0 10px;padding:10px 12px;border-radius:14px;border:1.5px solid var(--leaf,#0f766e);background:color-mix(in srgb,var(--leaf,#0f766e) 9%,var(--surface,#fff))}
.skt-safe .ic{font-size:22px;line-height:1}.skt-safe b{display:block;font-size:14px;color:var(--leaf-ink,var(--leaf,#0f766e))}.skt-safe small{display:block;font-size:12px;color:var(--muted,#64748b);line-height:1.35;margin:2px 0 6px}
.skt-safe .chip{min-height:38px}
.skt-seg button[aria-pressed="true"]{background:linear-gradient(135deg,#f97316,#ea580c);color:#fff;border-color:#ea580c}
.skt-dh{font-weight:800;font-size:13px;color:#475569;margin:10px 2px 4px;position:sticky;top:calc(var(--hdrh,0px) + 2px);z-index:1}
.skt-r .rt{display:grid;justify-items:end;gap:1px}.skt-r .rt small{font-size:11.5px;color:#64748b;font-weight:700}
.skt-r.inst{border-left:4px solid #2563eb}.skt-r.ud{border-left:4px solid #dc2626}.skt-r.jama{border-left:4px solid #0f766e}
.skt-it{display:block;font-size:11.5px;color:#64748b;margin-top:2px}.skt-wa{margin:0 0 8px}
.pill.green{background:#ccfbf1;color:#0f766e}`;document.head.appendChild(st);
})();
