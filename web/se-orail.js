/* 177 MH — 🛵 ऑनलाइन ऑर्डर की दाएँ पट्टी + ऑर्डर की पर्ची (12-12-2026 रात, विक्रम जी) — window.SOR
   "बिलिंग स्क्रीन पर हर ऑनलाइन ऑर्डर तब तक दिखे जब तक बिल बनकर, डिलीवर होकर ✅ सेटल न दब जाए; 10 आएँ तो 10 दिखें, पुराना ऊपर।"
   "पर्ची: ऊपर 🛵 ऑनलाइन ऑर्डर + नंबर + समय, ग्राहक (नाम, मोबाइल बड़ा, पता, कहाँ देना है), सामान-भाव-रकम, कुल, नीचे भुगतान का QR —
    छापकर सामान के साथ स्टेपल करें; 2 इंच और 3 इंच दोनों पर साफ़ (नियम 15: तेज़, कोई काली भराई नहीं, तस्वीर सिर्फ़ QR)।"
   • पट्टी: बिलिंग टैब पर दाएँ (#sorRail), फोन पर पतली (नाम·जगह·₹·समय), चौड़ी स्क्रीन पर चौड़ी; खोज चालू (S.q) हो तो छिपे (नियम 13);
     ऊपर "🛵 n" दबाओ = सिमटे/खुले (se_sorMin)। कार्ड दबाओ = पूरा विवरण + 🧾 बिल बनाएँ + 🖨 प्रिंट + ✅ सेटल।
   • कौन से ऑर्डर: पिछले 36 घंटे के (अपनी सुनवाई orders.ts ≥) + SX.orders (चालू वाले) — रद्द/खाता/रसोई-नकल ("rs", 🔁RS) नहीं,
     settled:true नहीं; "पहुँचा" (done) भी तब तक दिखे जब तक सेटल न हो (पर SOR.FROM से पहले पहुँचे पुराने नहीं)।
   • ✅ सेटल = orders doc में {settled:true,setTs,setBy} (+ अभी पहुँचा न हो तो SON.step "done") — नियम orders update = active(), नया Firebase नियम नहीं।
     बिल न बना हो तो बटन पहले "फिर भी सेटल? दोबारा दबाएँ" — रोक नहीं (नियम 16)।
   • पर्ची: SFP.U (se-fastprint) के औज़ार — प्रिंटर के अपने अक्षर, GS ! से बड़ा, ESC E मोटा, उल्टा रंग (GS B) कभी नहीं; QR = SF.qrCanvas (177 का UPI)।
     जुड़ा प्रिंटर (SE.canDirect) हो तो सीधी छपाई, नहीं तो झलक-शीट (फ़ोन से छापें / प्रिंटर चुनें)। कुछ भी गड़बड़ = सिर्फ़ toast, बिलिंग कभी नहीं रुकती।
   ब्योरा: docs/ऑनलाइन-ऑर्डर-पर्ची-पट्टी-योजना-12-12.md · जाँच: tests/orail.py */
(function(){"use strict";
const SOR=window.SOR={L:[],own:[],FROM:Date.UTC(2026,11,12,12,30)};
const N=v=>{const n=parseFloat(String(v??"").replace(",","."));return isFinite(n)?n:0};
const E=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const ls={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}}};
const R2=v=>Math.round((+v||0)*100)/100;
const money=v=>"₹"+(Number.isInteger(R2(v))?R2(v):R2(v).toFixed(2));
const P=o=>{try{return window.SON&&SON.parse?SON.parse(o):{}}catch(e){return {}}};
const cap=t=>{try{return window.SE&&SE.capNm?SE.capNm(String(t||"")):String(t||"").toUpperCase()}catch(e){return String(t||"")}};
const bil=()=>{try{return typeof biller==="function"?biller()||"":""}catch(e){return ""}};
const ref=o=>String(o.id||"").replace(/^(sx-|rs-)/,"").slice(-6).toUpperCase();
SOR.ref=ref;
SOR.ago=function(ts){const m=Math.max(0,Math.floor((Date.now()-N(ts))/60000));if(m<1)return "अभी";if(m<60)return m+" मि";const h=Math.floor(m/60);return h+" घं"+(m%60?" "+(m%60)+" मि":"")};
const hhmm=ts=>{const d=new Date(N(ts)||Date.now());return String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0")};
const ddmm=ts=>{const d=new Date(N(ts)||Date.now());return String(d.getDate()).padStart(2,"0")+"-"+String(d.getMonth()+1).padStart(2,"0")};

/* ---------- हिसाब ---------- */
SOR.calc=function(o){const p=P(o);const items=(o.items||[]).map(x=>{const q=N(x.q),s=N(x.s);return {id:x.id,n:cap(x.n),q,u:x.u||"pc",s,a:R2(q*s)}}).filter(x=>x.q>0);
  const sub=R2(items.reduce((a,x)=>a+x.a,0)),off=N(p.cpnOff),tot=N(p.total)||R2(sub-off);const fee=R2(Math.max(0,tot-sub+off));
  return {p,items,sub,off,fee,tot:R2(tot)}};
SOR.place=o=>{const a=String(o.addr||"").replace(/\s+/g," ").trim();return P(o).mode==="p"?"दुकान से लेंगे":a};

/* ---------- कौन से ऑर्डर पट्टी में ---------- */
SOR.show=function(o){if(!o||!o.id||o.settled)return false;if(o.src==="signup")return false;
  const st=String(o.status||"new");if(["cancel","acct","rs"].includes(st))return false;
  try{if(window.SON&&SON.isRS&&SON.isRS(o))return false}catch(e){}
  if(st==="done")return N(o.dts||o.doneTs||o.ts)>=SOR.FROM;
  return true};
SOR.list=function(){const m=new Map();(SOR.own||[]).forEach(o=>m.set(o.id,o));((window.SX&&SX.orders)||[]).forEach(o=>{if(!m.has(o.id))m.set(o.id,o);else m.set(o.id,Object.assign({},m.get(o.id),o))});
  SOR.L=[...m.values()].filter(SOR.show).sort((a,b)=>N(a.ts)-N(b.ts));return SOR.L};
SOR.get=id=>SOR.list().find(o=>o.id===id)||((window.SX&&SX.orders)||[]).find(o=>o.id===id)||(SOR.own||[]).find(o=>o.id===id)||null;
SOR.watch=function(){try{if(SOR._un||typeof S==="undefined"||S.demo||!S.db||!S.uid)return;
  SOR._un=S.db.collection("orders").where("ts",">=",Date.now()-36*3600e3).onSnapshot(s=>{SOR.own=s.docs.map(d=>({id:d.id,...d.data()}));SOR.render()},()=>{SOR._un=null})}catch(e){SOR._un=null}};

/* ---------- दाएँ पट्टी ---------- */
const ICON={new:"🆕",billing:"🧾",acc:"✓",pack:"📦",out:"🛵",done:"✅"};
SOR.css=function(){if(document.getElementById("sorCss"))return;const st=document.createElement("style");st.id="sorCss";st.textContent=`
#sorRail{position:fixed;right:0;z-index:5;width:var(--sorw,78px);display:none;flex-direction:column;gap:6px;padding:6px 5px;box-sizing:border-box;
  background:var(--surface,#fff);border-left:1px solid var(--line,#e2e8f0);box-shadow:-4px 0 14px rgba(15,23,42,.08);overflow:hidden}
html.sor-on #sorRail{display:flex}
html.sor-on body:not(.hasside) main{padding-right:calc(var(--sorw,78px) + 4px)}
html.sor-on body.hasside #sorRail{right:360px}
html.sor-on body.hasside main{padding-right:calc(var(--sorw,78px) + 4px)}
#sorRail .sor-h{all:unset;box-sizing:border-box;cursor:pointer;min-height:38px;display:flex;align-items:center;justify-content:center;gap:4px;border-radius:10px;
  background:var(--leaf,#4f46e5);color:var(--leaf-ink,#fff);font-weight:800;font-size:14px;text-align:center}
#sorRail .sor-l{flex:1;overflow-y:auto;display:flex;flex-direction:column;gap:6px;overscroll-behavior:contain}
#sorRail .sor-c{all:unset;box-sizing:border-box;cursor:pointer;display:block;min-height:38px;padding:6px 6px;border-radius:10px;border:1px solid var(--line,#e2e8f0);
  background:var(--bg,#f8fafc);color:var(--ink,#0f172a);font-size:12px;line-height:1.25;text-align:left;overflow:hidden}
#sorRail .sor-c.st-new{border-color:var(--chili,#dc2626);border-width:2px}
#sorRail .sor-c .t{display:flex;justify-content:space-between;gap:2px;color:var(--muted,#64748b);font-size:11px;font-weight:700;white-space:nowrap}
#sorRail .sor-c b{display:block;font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#sorRail .sor-c .pl{display:block;color:var(--muted,#64748b);font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#sorRail .sor-c .am{display:block;font-weight:800;color:var(--haldi-ink,#9a3412);font-size:13px}
#sorRail.min .sor-l{display:none}
#sorRail.min .sor-h{flex-direction:column;gap:0;font-size:13px;padding:4px 0}
@media(min-width:700px){#sorRail .sor-c{font-size:13px;padding:8px}#sorRail .sor-c b{font-size:14px}}
.sor-sh .sor-g{display:grid;grid-template-columns:1fr auto auto;gap:4px 10px;font-size:14px;margin:6px 0}
.sor-sh .sor-g .r{text-align:right;font-variant-numeric:tabular-nums}
.sor-sh .sor-ph{font-size:22px;font-weight:800;letter-spacing:.5px}
.sor-sh .sor-tot{display:flex;justify-content:space-between;font-size:18px;font-weight:800;border-top:1px dashed var(--line,#e2e8f0);padding-top:6px;margin-top:4px}
.sor-sh .sor-btns{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-top:10px}
.sor-sh .sor-btns button{min-height:46px}
.sor-sh .sor-pre{font:12px/1.35 ui-monospace,Menlo,Consolas,monospace;white-space:pre;overflow-x:auto;background:var(--bg,#f8fafc);color:var(--ink,#0f172a);border:1px solid var(--line,#e2e8f0);border-radius:10px;padding:8px;margin:6px 0}
.sor-sh .sor-qr{display:block;margin:6px auto;width:160px;height:160px;image-rendering:pixelated;background:#fff;padding:6px;border-radius:8px}
`;document.head.appendChild(st)};
SOR.el=function(){let r=document.getElementById("sorRail");if(r)return r;SOR.css();r=document.createElement("aside");r.id="sorRail";r.setAttribute("aria-label","ऑनलाइन ऑर्डर");document.body.appendChild(r);
  r.addEventListener("click",e=>{const h=e.target.closest(".sor-h");if(h){const m=ls.get("se_sorMin")==="1"?"0":"1";ls.set("se_sorMin",m);SOR.render();return}
    const c=e.target.closest("[data-sor]");if(c)SOR.open(c.getAttribute("data-sor"))});return r};
SOR.place2=function(){const r=document.getElementById("sorRail");if(!r)return;try{const h=document.querySelector("header");const H=innerHeight;let top=h?Math.max(0,h.getBoundingClientRect().bottom):0;
  const cb=document.getElementById("cartbar");let bot=0;if(cb&&getComputedStyle(cb).display!=="none"){const q=cb.getBoundingClientRect();if(q.height>0&&q.top>H*.5&&q.top<H)bot=H-q.top}
  if(top>H*.4)top=0;if(H-top-bot<120){bot=0;if(H-top<120)top=0}
  r.style.top=top+"px";r.style.bottom=bot+"px"}catch(e){}};
SOR.render=function(){try{if(typeof S==="undefined"||!document.body)return;const L=SOR.list(),root=document.documentElement;
  const on=S.tab==="bill"&&L.length>0&&!String(S.q||"").trim()&&!S.lblMode;
  if(!on){root.classList.remove("sor-on","sor-min");const r0=document.getElementById("sorRail");if(r0)r0.innerHTML="";return}
  const r=SOR.el(),min=ls.get("se_sorMin")==="1";r.classList.toggle("min",min);root.classList.add("sor-on");root.classList.toggle("sor-min",min);
  root.style.setProperty("--sorw",min?"44px":innerWidth>=700?"196px":"78px");
  r.innerHTML=`<button type="button" class="sor-h" aria-label="ऑनलाइन ऑर्डर ${L.length} — पट्टी ${min?"खोलें":"सिमटाएँ"}">🛵 ${L.length}</button><div class="sor-l">${L.map(o=>{const c=SOR.calc(o),st=String(o.status||"new"),nm=String(o.name||"ग्राहक").trim();
    return `<button type="button" class="sor-c st-${E(st)}" data-sor="${E(o.id)}" aria-label="${E(nm)} — ${E(SOR.place(o))} — ${E(money(c.tot))}"><span class="t"><span>${ICON[st]||"🆕"}${o.billNo?"🧾":""}</span><span>${E(SOR.ago(o.ts))}</span></span><b>${E(nm)}</b><span class="pl">${E(SOR.place(o)||"—")}</span><span class="am">${E(money(c.tot))}</span></button>`}).join("")}</div>`;
  SOR.place2()}catch(e){console.warn("SOR.render",e)}};

/* ---------- पूरा विवरण ---------- */
SOR.open=function(id){const o=SOR.get(id),sh=document.getElementById("sheet");if(!o||!sh)return;SOR.css();const c=SOR.calc(o),p=c.p,st=String(o.status||"new");
  const ph=String(o.phone||"").replace(/\D/g,"").slice(-10),alt=String(p.alt||"").replace(/\D/g,"").slice(-10);
  const qf=x=>typeof fq==="function"?fq(x.q,x.u):x.q+" "+x.u;
  sh.innerHTML=`<div class="scrim" data-close><div class="sheet px sor-sh" role="dialog" aria-label="ऑनलाइन ऑर्डर ${E(ref(o))}"><div class="grab"></div>
  <div class="sh-head"><h3>🛵 ऑनलाइन ऑर्डर #${E(ref(o))}</h3><button class="x" data-close aria-label="बंद करें">✕</button></div>
  <p class="note" style="margin:0">${E(ddmm(o.ts))} · ${E(hhmm(o.ts))} · ${E(SOR.ago(o.ts))} पहले · ${E((ICON[st]||"")+" "+st)}${o.billNo?" · 🧾 बिल "+E(o.billNo):""}${o.byName?" · "+E(o.byName):""}</p>
  <div style="margin:8px 0"><b style="font-size:17px">👤 ${E(o.name||"ग्राहक")}</b>
   <div class="sor-ph">📞 <a href="tel:${E(ph)}">${E(ph.slice(0,5)+" "+ph.slice(5))}</a>${alt?` <span style="font-size:15px">/ <a href="tel:${E(alt)}">${E(alt)}</a></span>`:""}</div>
   <div>📍 ${E(SOR.place(o)||"—")}</div>${p.note?`<div>📝 <b>कहाँ देना है:</b> ${E(p.note)}</div>`:""}
   <div class="note">${p.mode==="p"?"🏪 दुकान से लेंगे":"🛵 घर पर डिलीवरी"} · ${E(p.pay||"")} ${p.when?"· ⏰ "+E(p.when):""}</div></div>
  <div class="sor-g"><b>सामान</b><b class="r">मात्रा × भाव</b><b class="r">रकम</b>
   ${c.items.map(x=>`<span>${E(x.n)}</span><span class="r">${E(qf(x))} × ${E(money(x.s))}</span><span class="r">${E(money(x.a))}</span>`).join("")}</div>
  ${c.off?`<div class="note">🎟️ कूपन ${E(p.cpn||"")} −${E(money(c.off))}</div>`:""}${c.fee?`<div class="note">🛵 डिलीवरी ${E(money(c.fee))}</div>`:""}
  <div class="sor-tot"><span>कुल</span><span>${E(money(c.tot))}</span></div>
  <div class="sor-btns"><button type="button" class="big${o.billNo?" ghost":""}" data-sorb="${E(o.id)}">🧾 ${o.billNo?"फिर बिल":"बिल बनाएँ"}</button>
   <button type="button" class="big ghost" data-sorp="${E(o.id)}">🖨 प्रिंट</button>
   <button type="button" class="big${o.billNo?"":" ghost"}" data-sors="${E(o.id)}">✅ सेटल</button></div>
  ${window.SON&&SON.sheet?`<button type="button" class="big ghost" data-sorall style="margin-top:8px;width:100%">📋 सारे ऑनलाइन ऑर्डर (भेजा / रद्द)</button>`:""}
  </div></div>`;
  sh.onclick=async e=>{if(e.target.matches("[data-close]")){closeSheet();return}
    const b=e.target.closest("[data-sorb]");if(b){SOR.bill(b.getAttribute("data-sorb"));return}
    const pr=e.target.closest("[data-sorp]");if(pr){SOR.print(pr.getAttribute("data-sorp"));return}
    const s=e.target.closest("[data-sors]");if(s){SOR.settle(s.getAttribute("data-sors"),s);return}
    if(e.target.closest("[data-sorall]")){try{SON.sheet()}catch(x){}}}};

SOR.bill=async function(id){const o=SOR.get(id);if(!o)return;try{if(window.SX){SX.orders=SX.orders||[];if(!SX.orders.find(x=>x.id===id))SX.orders.push(o);await SX.orderBill(id)}}catch(e){if(typeof toast==="function")toast("बिल नहीं खुला: "+(e.message||e))}};
SOR.settle=async function(id,btn){const o=SOR.get(id);if(!o)return;
  if(!o.billNo&&btn&&!btn.dataset.sure){btn.dataset.sure="1";btn.textContent="बिल नहीं बना — फिर भी सेटल? दोबारा दबाएँ";return}
  const upd={settled:true,setTs:Date.now(),setBy:bil()};
  try{if(typeof S!=="undefined"&&!S.demo&&S.db)await S.db.collection("orders").doc(id).update(upd)}catch(e){if(typeof toast==="function")toast("सेटल नहीं हुआ: "+(e.code||e.message||""));return}
  Object.assign(o,upd);[(window.SX&&SX.orders)||[],SOR.own||[]].forEach(A=>A.forEach(x=>{if(x.id===id)Object.assign(x,upd)}));
  if(String(o.status)!=="done"){try{if(window.SON&&SON.step)await SON.step(id,"done");else if(window.SX&&SX.orderSet)await SX.orderSet(id,"done")}catch(e){}}
  try{closeSheet()}catch(e){}if(typeof toast==="function")toast("✅ ऑर्डर #"+ref(o)+" सेटल — पट्टी से हटा");SOR.render()};

/* ---------- पर्ची (2 इंच 32 अक्षर / 3 इंच 48 अक्षर) ---------- */
const en=t=>{t=String(t??"");if(/[A-Za-z]/.test(t))return t;try{return window.SRc&&SRc.en?SRc.en(t):t}catch(e){return t}};
const qtx=x=>{const q=+x.q||0;if(x.u==="kg"||x.u==="g")return q>0&&q<1?Math.round(q*1000)+"g":R2(q)+"kg";return R2(q)+(x.u==="pc"||x.u==="pl"?"":x.u==="l"?"L":x.u==="pk"?"pk":"")};
/* पर्ची का ढाँचा: [{t,c:बीच,b:मोटा,z:बड़ा(GS ! 0x11),d:लकीर,lr:[बायाँ,दायाँ]}] — इसी से बाइट भी और झलक भी */
SOR.slipRows=function(o,cols){const U=(window.SFP&&SFP.U)||{},asc=U.asc||(t=>String(t)),wrap=U.wrapTxt||(t=>[String(t)]),pad=U.pad||((t,n)=>String(t).padEnd(n).slice(0,n));
  const COLS=cols||32,c=SOR.calc(o),p=c.p,rows=[],L=t=>rows.push({t:asc(t)}),D=()=>rows.push({d:1,t:"-".repeat(COLS)});
  const LR=(l,r)=>{l=asc(l);r=asc(r);rows.push({t:pad(l,Math.max(0,COLS-r.length-1))+" "+r})};
  const mny=v=>"Rs."+(Number.isInteger(R2(v))?R2(v):R2(v).toFixed(2));
  rows.push({t:"ONLINE ORDER",c:1,b:1,z:1});rows.push({t:"177 MH CANTEEN",c:1});D();
  LR("Order #"+ref(o),ddmm(o.ts)+" "+hhmm(o.ts));D();
  rows.push({t:asc(en(o.name||"Customer")).toUpperCase()||"CUSTOMER",b:1});
  const ph=String(o.phone||"").replace(/\D/g,"").slice(-10);if(ph)rows.push({t:"Mob "+ph,b:1,z:1});
  const alt=String(p.alt||"").replace(/\D/g,"").slice(-10);if(alt)L("Alt: "+alt);
  if(p.mode==="p")rows.push({t:"PICKUP FROM SHOP",b:1});else wrap("Addr: "+en(o.addr||""),COLS).forEach(L);
  if(p.note)wrap("Deliver at: "+en(p.note),COLS).forEach(t=>rows.push({t,b:1}));
  L([p.mode==="p"?"Pickup":"Home delivery",p.pay==="UPI"?"UPI":p.pay?"Cash":"",p.when?en(p.when):""].filter(Boolean).join(" | "));D();
  const AW=8,QW=COLS>=48?14:12,NW=COLS-AW-QW-1;
  if(COLS>=48)rows.push({t:pad("ITEM",NW)+" "+pad("QTY x RATE",QW,true)+pad("AMT",AW,true),b:1});else rows.push({t:pad("ITEM",COLS-AW)+pad("AMT",AW,true),b:1});
  c.items.forEach((x,i)=>{const nm=(i+1)+". "+asc(en(x.n)).replace(/\s{2,}/g," ").trim(),qr=qtx(x)+" x "+mny(x.s).replace("Rs.",""),am=mny(x.a).replace("Rs.","");
    if(COLS>=48&&nm.length<=NW)rows.push({t:pad(nm,NW)+" "+pad(asc(qr),QW,true)+pad(am,AW,true)});
    else{wrap(nm,COLS).slice(0,2).forEach(L);rows.push({t:pad("   "+asc(qr),COLS-AW)+pad(am,AW,true)})}});
  D();LR("Items ("+c.items.length+")",mny(c.sub));if(c.off)LR("Coupon "+asc(p.cpn||""),"-"+mny(c.off));LR("Delivery",c.fee?mny(c.fee):"FREE");
  rows.push({t:"TOTAL "+mny(c.tot),c:2,b:1,z:1});
  if(o.billNo)L("Bill No: "+asc(o.billNo));
  return rows};
SOR.qr=function(o){try{const c=SOR.calc(o);return window.SF&&SF.qrCanvas?SF.qrCanvas(c.tot,"OL-"+ref(o)):null}catch(e){return null}};
SOR.slipBytes=function(o,W){const U=window.SFP&&SFP.U;if(!U)return null;W=W||((window.SE&&SE.printer&&SE.printer.width)||384);const COLS=W>=576?48:32,B=U.Buf();
  const ESC=0x1b,GS=0x1d,rows=SOR.slipRows(o,COLS),c=SOR.calc(o);
  B.raw(0x18,ESC,0x40,ESC,0x74,0,ESC,0x32);   /* CAN + रीसेट, अंग्रेज़ी अक्षर, सामान्य लाइन-दूरी (नियम 15) */
  rows.forEach(r=>{B.raw(ESC,0x61,r.c===1?1:r.c===2?2:0);if(r.b)B.raw(ESC,0x45,1);if(r.z)B.raw(GS,0x21,0x11);
    const w=r.z?Math.floor(COLS/2):COLS;(r.z?U.wrapTxt(r.t,w):[r.t]).forEach(t=>{B.txt(t);B.raw(0x0a)});if(r.z)B.raw(GS,0x21,0);if(r.b)B.raw(ESC,0x45,0)});
  B.raw(ESC,0x61,0);B.txt("-".repeat(COLS));B.raw(0x0a);
  const qr=SOR.qr(o),body=B.a.length;
  if(qr){B.raw(ESC,0x61,1,ESC,0x45,1);B.txt("SCAN & PAY "+U.mny(c.tot));B.raw(0x0a,ESC,0x45,0);const qm=window.SFP.qrMode?SFP.qrMode():"img";
    if(qm==="native"&&qr.dataset&&qr.dataset.text){B.raw(U.qrNative(qr.dataset.text,W));B.raw(0x0a)}
    else if(qr.dataset&&qr.dataset.crisp)B.raw(U.qrRaster(qr,W,qm==="img4"));
    B.raw(ESC,0x61,1);B.txt("UPI - 177 Wet Canteen");B.raw(0x0a)}
  B.raw(ESC,0x61,1);B.txt("Thank you! - 177 Canteen");B.raw(0x0a,ESC,0x61,0);
  B.raw(ESC,0x64,4,GS,0x56,0x42,0);
  const u8=new Uint8Array(B.a);u8.textBytes=body;return u8};
SOR.print=async function(id){const o=SOR.get(id);if(!o)return;
  try{const direct=window.SE&&SE.canDirect&&SE.canDirect("bill")&&SE.printer&&SE.printer.addr&&SE.printer.type!=="tspl";
    if(direct){const u8=SOR.slipBytes(o);if(u8){if(typeof toast==="function")toast("🖨 पर्ची छप रही है…");await SE.rawPrint(SE.printer.addr,SFP.b64(u8),"bill");return}}
    SOR.preview(o)}catch(e){if(typeof toast==="function")toast("🖨 पर्ची नहीं छपी: "+String(e&&(e.message||e.msg)||e).slice(0,60));try{SOR.preview(o)}catch(x){}}};
SOR.preview=function(o){const sh=document.getElementById("sheet");if(!sh)return;SOR.css();const W=(window.SE&&SE.printer&&SE.printer.width)||384,COLS=W>=576?48:32;
  const rows=SOR.slipRows(o,COLS),txt=rows.map(r=>r.c===1?" ".repeat(Math.max(0,Math.floor((COLS-r.t.length)/2)))+r.t:r.c===2?" ".repeat(Math.max(0,COLS-r.t.length))+r.t:r.t).join("\n");
  const qr=SOR.qr(o);let src="";try{if(qr){const c=document.createElement("canvas"),n=qr.width,m=Math.max(2,Math.floor(320/n));c.width=c.height=n*m;const x=c.getContext("2d");x.imageSmoothingEnabled=false;x.drawImage(qr,0,0,n*m,n*m);src=c.toDataURL("image/png")}}catch(e){}
  sh.innerHTML=`<div class="scrim" data-close><div class="sheet px sor-sh" role="dialog" aria-label="ऑर्डर की पर्ची"><div class="grab"></div>
  <div class="sh-head"><h3>🖨 पर्ची #${E(ref(o))}</h3><button class="x" data-close aria-label="बंद करें">✕</button></div>
  <p class="note" style="margin:0">ब्लूटूथ प्रिंटर नहीं जुड़ा — नीचे पर्ची की झलक। प्रिंटर जोड़कर फिर "🖨 प्रिंट" दबाएँ।</p>
  <pre class="sor-pre" id="sorPre">${E(txt)}</pre>${src?`<img class="sor-qr" src="${src}" alt="भुगतान का QR">`:""}
  <div class="sor-btns" style="grid-template-columns:1fr 1fr"><button type="button" class="big ghost" data-sorprn>🔵 प्रिंटर चुनें</button><button type="button" class="big ghost" data-sorback="${E(o.id)}">◁ ऑर्डर पर वापस</button></div></div></div>`;
  sh.onclick=e=>{if(e.target.matches("[data-close]")){closeSheet();return}if(e.target.closest("[data-sorprn]")){try{if(window.SRc&&SRc.prnSheet)SRc.prnSheet();else if(typeof toast==="function")toast("सेटिंग → प्रिंटर से जोड़ें")}catch(x){}return}
    const bk=e.target.closest("[data-sorback]");if(bk)SOR.open(bk.getAttribute("data-sorback"))}};

/* ---------- चालू करना ---------- */
SOR.start=function(){if(SOR._st)return;SOR._st=1;SOR.css();
  const tick=()=>{try{SOR.watch();if(!document.hidden)SOR.render()}catch(e){}};
  setInterval(tick,20000);setTimeout(tick,1500);
  /* टैब बदलना, खोज टाइप करना, नया ऑर्डर — सस्ते में फिर से बनाओ */
  try{if(typeof showTab==="function"&&!showTab._sor){const f=showTab;window.showTab=function(){const r=f.apply(this,arguments);try{SOR.render()}catch(e){}return r};window.showTab._sor=1}}catch(e){}
  document.addEventListener("input",e=>{if(e.target&&e.target.id==="q")setTimeout(SOR.render,0)},true);
  addEventListener("resize",()=>SOR.place2());addEventListener("scroll",()=>{if(document.documentElement.classList.contains("sor-on"))SOR.place2()},{passive:true});
  try{if(window.SX&&SX.orderPill&&!SX.orderPill._sor){const g=SX.orderPill;SX.orderPill=function(){const r=g.apply(this,arguments);try{SOR.render()}catch(e){}return r};SX.orderPill._sor=1}}catch(e){}};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>setTimeout(SOR.start,0));else setTimeout(SOR.start,0);
})();
