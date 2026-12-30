/* 🎪 मेला-मोड (window.SML) — विक्रम जी, 30-12-2026: "मेले की व्यवस्था चालू हो तो बाकी सारे फंक्शन बंद, और मेले के रेट से बिल बने।"
   मालिक: ☰ → 🎪 मेला → चालू (settings/main {melaOn,melaAt,melaKot}) → हर फ़ोन की बिलिंग में सिर्फ़ मेले के आइटम; खोज/श्रेणी/औज़ार/बाकी टैब छिपे।
   ⚖ नियम 16 (बिलिंग कभी न रुके): हर फ़ोन पर "🏪 दुकान" = सिर्फ़ उसी फ़ोन पर पूरी दुकान वापस (LS se_mela_shop = melaAt)।
   कोई बिल/डेटा नहीं बदलता, बिल वही पुराने रास्ते से बनता है। योजना docs/मेला-मोड-प्रॉम्प्ट-30-12.txt · जाँच tests/mela.py */
(function(){
"use strict";
if(window.SML)return;
const SML=window.SML={};
/* बोर्ड का क्रम ("New Year Celebration Mela 2027") — सूची से बाहर वाले मेला-आइटम इनके बाद */
SML.ORD=["m-pnr-dosa","m-msl-dosa","m-manch","m-pavbhaji","m27-pln-dosa","m-burger","m-chowmein","m27-msl-chicken","m27-pnr-btr","m-btr-roti"];
const $=s=>document.querySelector(s),H=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const LS={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){}}};
const say=(m,t)=>{try{toast(m,t)}catch(e){}};
const cfg=()=>S.settings||{},at=()=>String(+cfg().melaAt||1),own=()=>!!(S.isOwner||S.demo);
const R=n=>"₹"+(Math.round((+n||0)*100)/100).toLocaleString("en-IN");
SML.live=()=>!!cfg().melaOn&&SML.items().length>0;/* आइटम न हों तो मोड नहीं — ख़ाली स्क्रीन कभी नहीं */
SML.shop=()=>LS.get("se_mela_shop")===at();
SML.on=()=>SML.live()&&!SML.shop();
SML.items=()=>SML.sort((S.items||[]).filter(i=>i.cat==="mela"&&i.active!==false&&+i.sale>0));
SML.sort=L=>{const o=i=>{const k=SML.ORD.indexOf(i.id);return k<0?99:k};return L.slice().sort((a,b)=>o(a)-o(b))};
/* हर बिलिंग-चित्र से पहले (renderBill): मोड लगाओ */
let was=null,tk=0;
SML.tick=function(){let on=false;try{on=SML.on()}catch(e){}
  document.documentElement.classList.toggle("mela-on",on);
  if(on){S.cat="mela";S.sub="all";S.flt="";S.rateMode=false;S.lblMode=false;S.toolsOpen=false;S.view=S.view==="list"?"grid":S.view;
    if(S.q){S.q="";const q=$("#q");if(q)q.value=""}
    if(S.mode!=="walk"&&!(S.cart||[]).length)S.mode="walk"}
  else if(was&&S.cat==="mela")S.cat="all";
  if(on!==was){const first=was===null;was=on;if(on||!first){clearTimeout(tk);tk=setTimeout(()=>{try{if(on){if(window.SMN&&SMN.closeHome)SMN.closeHome();if(S.tab!=="bill"&&S.tab!=="bills")S.tab="bill"}showTab()}catch(e){}},0)}}
  bar();return on};
/* दुकान के सामान का स्कैन: बिल में नहीं, रास्ता बताओ */
SML.block=function(code){if(!SML.on())return false;let it=null;try{it=findByCode(code)}catch(e){}if(it&&it.cat==="mela")return false;
  try{beep(false)}catch(e){}say("🎪 मेला चालू है — दुकान का सामान बेचना हो तो ऊपर 🏪 दुकान दबाएँ",4500);return true};
function bar(){const p=$("#p-bill");if(!p)return;let b=$("#mlBar");if(!SML.live()){if(b)b.remove();return}
  if(!b){b=document.createElement("div");b.id="mlBar";p.insertBefore(b,p.firstChild)}
  const on=SML.on(),h=on?`<b>🎪 मेला</b><button type="button" data-ml="rep">📊 हिसाब</button><button type="button" data-ml="shop">🏪 दुकान</button>${own()?`<button type="button" data-ml="open">⚙️ बंद करें</button>`:""}`
    :`<b>🎪 मेला चालू है</b><span>इस फ़ोन पर दुकान</span><button type="button" data-ml="back">🎪 मेले पर लौटें</button>`;
  if(b._h!==h){b._h=h;b.innerHTML=h;b.className=on?"":"sh"}}
/* 💾 सेटिंग: फ़ोन पर तुरंत, सर्वर पीछे (नेट का इंतज़ार नहीं) */
function save(p){S.settings={...cfg(),...p};try{if(!S.demo&&S.db)Promise.resolve(S.db.doc("settings/main").set(p,{merge:true})).catch(()=>say("⚠️ बाकी फ़ोनों तक नहीं पहुँचा — नेट देखकर दोबारा करें",5000))}catch(e){}renderBill()}
SML.start=function(){if(!own())return;if(!SML.items().length){say("मेले के आइटम अभी इस फ़ोन में नहीं आए — ऐप एक बार बंद करके खोलें",5000);return}
  LS.set("se_mela_shop",null);S.tab="bill";save({melaOn:true,melaAt:Date.now()});say("🎪 मेला चालू — सभी फ़ोनों पर सिर्फ़ मेले के आइटम",3500)};
SML.stop=function(){if(!own())return;save({melaOn:false,melaEnd:Date.now()});say("🏪 मेला बंद — पूरी दुकान वापस",3000)};
/* 📊 melaAt से अब तक (रात 12 के बाद भी); साथी को सिर्फ़ अपने बिल */
SML.calc=function(bills){const r={amt:0,cash:0,upi:0,other:0,n:0,by:{}},T0=+cfg().melaAt||0,me=S.uid,seen=new Set();
  (bills||[]).forEach(b=>{if(!b||b.cancelled||seen.has(b.no)||(+b.ts||0)<T0||(!own()&&b.by!==me))return;seen.add(b.no);
    const L=(b.lines||[]).filter(l=>{const i=item(l.id);return i?i.cat==="mela":/^m(27)?-/.test(l.id)});if(!L.length)return;
    const a=L.reduce((x,l)=>x+(+l.amt||0),0),all=(b.lines||[]).reduce((x,l)=>x+(+l.amt||0),0)||1,k=a/all,net=a-(+b.disc||0)*k,p=b.pay||{};
    r.n++;r.amt+=net;const c=(+p.cash||0)*k,u=(+p.upi||0)*k;r.cash+=c;r.upi+=u;r.other+=net-c-u;
    L.forEach(l=>{const o=r.by[l.id]||(r.by[l.id]={q:0,a:0,n:l.name});o.q+=+l.qty||0;o.a+=+l.amt||0})});return r};
SML.bills=async function(){let L=(S.billsDate===today()?S.dayBills||[]:[]).slice();const T0=+cfg().melaAt||0;if(S.demo||!S.db||!T0)return L;
  const iso=t=>{const d=new Date(t);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")},D=[];
  for(let t=T0,k=0;k<4;t+=864e5,k++){const d=iso(t);if(d>today())break;if(d!==today()||S.billsDate!==today())D.push(d)}
  for(const d of D)try{let q=S.db.collection("days/"+d+"/bills");if(!own())q=q.where("by","==",S.uid||"");(await q.get()).docs.forEach(x=>L.push(x.data()))}catch(e){L._miss=1}return L};
SML.repHTML=function(r,miss){const rows=Object.entries(r.by).sort((a,b)=>b[1].a-a[1].a).map(([id,o])=>{const i=item(id)||{};return `<tr><td>${H(i.hi||o.n)}</td><td>${Math.round(o.q*100)/100}</td><td>${R(o.a)}</td></tr>`}).join("");
  return `<div class="ml-tot"><div><small>${own()?"मेले की बिक्री":"मेरी मेला-बिक्री"}</small><b>${R(r.amt)}</b></div><div><small>बिल</small><b>${r.n}</b></div><div><small>नकद</small><b>${R(r.cash)}</b></div><div><small>UPI</small><b>${R(r.upi)}</b></div></div>
  ${r.other>.5?`<p class="note">उधार / भुगतान बाकी: ${R(r.other)}</p>`:""}${miss?`<p class="note">⚠️ पिछले दिन के बिल नहीं आए — नेट देखकर दोबारा खोलें</p>`:""}
  ${rows?`<table class="ml-t"><thead><tr><th>आइटम</th><th>नग</th><th>₹</th></tr></thead><tbody>${rows}</tbody></table>`:`<p class="note">अभी मेले का कोई बिल नहीं बना</p>`}`};
SML.open=function(only){const sh=$("#sheet"),o=own()&&!only,on=!!cfg().melaOn,L=SML.items();if(!sh)return;
  sh.innerHTML=`<div class="scrim" data-close><div class="sheet px" role="dialog" aria-label="मेला"><div class="grab"></div><div class="sh-head"><h3>🎪 मेला ${on?"चालू है":"बंद है"}</h3><button class="x" data-close aria-label="बंद करें">✕</button></div>
  ${o?`<button type="button" class="big ${on?"ghost":""}" data-ml="${on?"stop":"start"}">${on?"⏹ मेला बंद करें — पूरी दुकान वापस":"🎪 मेला चालू करें"}</button>
  <p class="note" style="margin:6px 0">${on?"बंद करते ही सभी फ़ोनों पर पूरी दुकान लौट आएगी।":"चालू करते ही सभी फ़ोनों पर सिर्फ़ ये आइटम दिखेंगे। जिस फ़ोन पर दुकान भी बेचनी हो, वहाँ 🏪 दुकान दबाएँ।"}</p>
  <button type="button" class="chip" data-ml="kot" role="switch" aria-checked="${!!cfg().melaKot}">🎟️ बिल के नीचे टोकन: ${cfg().melaKot?"चालू":"बंद"}</button>`:""}
  ${on?`<div id="mlRep"><p class="note">हिसाब ला रहे हैं…</p></div>`:""}
  ${o?`<h4 class="ml-h">मेले के रेट (${L.length})</h4><table class="ml-t"><tbody>${L.map(i=>`<tr><td>${H(i.hi||i.name)}</td><td>${R(i.sale)}</td></tr>`).join("")}</tbody></table>`:""}</div></div>`;
  sh.onclick=e=>{if(e.target.matches("[data-close]"))closeSheet()};
  if(on)SML.bills().then(b=>{const x=$("#mlRep");if(x)x.innerHTML=SML.repHTML(SML.calc(b),b._miss)})};
document.addEventListener("click",e=>{const b=e.target instanceof Element&&e.target.closest("[data-ml]");if(!b)return;const k=b.dataset.ml;
  if(k==="rep")SML.open(true);else if(k==="open")SML.open();
  else if(k==="shop"){LS.set("se_mela_shop",at());renderBill();say("🏪 इस फ़ोन पर पूरी दुकान — मेला बाकी फ़ोनों पर चालू है",3500)}
  else if(k==="back"){LS.set("se_mela_shop",null);renderBill()}
  else if(k==="kot"&&own()){save({melaKot:!cfg().melaKot});SML.open()}
  else if(k==="start"||k==="stop"){if(b.dataset.sure!=="1"){b.dataset.sure="1";b.textContent=k==="start"?"✓ पक्का? दोबारा दबाएँ — मेला चालू":"✓ पक्का? दोबारा दबाएँ — मेला बंद";return}closeSheet();SML[k]()}});
const reg=()=>{if(window.SMN&&SMN.ACTS&&!SMN.ACTS.some(a=>a.k==="mela"))SMN.ACTS.push({k:"mela",i:"🎪",t:"मेला",d:"मेला चालू/बंद · मेले के रेट · बिक्री",g:"roz",o:1,run:()=>SML.open(),need:"SML",kw:"mela fair new year मेला"})};
reg();setTimeout(reg,1500);
const st=document.createElement("style");st.textContent=`
html.mela-on body #sbar#sbar#sbar,html.mela-on body #cats#cats#cats,html.mela-on body #cats2#cats2#cats2,html.mela-on body #modes#modes#modes,html.mela-on body #greet#greet#greet,html.mela-on body #smnBtn#smnBtn#smnBtn,html.mela-on body #scanBtn#scanBtn#scanBtn,html.mela-on body #sxbarw#sxbarw#sxbarw,html.mela-on body #xyBtn#xyBtn#xyBtn,html.mela-on body #btabs#btabs#btabs .sbb-jp,html.mela-on #grid .addnew{display:none!important}
#mlBar{display:flex;align-items:center;gap:6px;padding:6px 10px;margin:0 0 8px;border-radius:14px;background:linear-gradient(120deg,#c2410c,#be185d);color:#fff}
#mlBar b{flex:1;font-size:16px;white-space:nowrap}#mlBar span{font-size:13px;white-space:nowrap}
#mlBar button{min-height:38px;padding:0 10px;border:0;border-radius:10px;background:#fff;color:#7c2d12;font:inherit;font-size:13px;font-weight:700;white-space:nowrap;cursor:pointer}
#mlBar.sh{background:var(--surface);color:var(--ink);border:1px solid #ea580c}
html.mela-on body #grid#grid.grid{grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:7px!important}
html.mela-on body #grid#grid .tile{aspect-ratio:3/2!important}
@media(min-width:700px){html.mela-on body #grid#grid.grid{grid-template-columns:repeat(5,minmax(0,1fr))!important}}
.ml-tot{display:grid;grid-template-columns:1.4fr .7fr 1fr 1fr;gap:6px;margin:10px 0}.ml-tot div{background:var(--bg);border-radius:12px;padding:8px}.ml-tot small{display:block;color:var(--muted);font-size:12px}.ml-tot b{font-size:17px}
.ml-t{width:100%;border-collapse:collapse;font-size:15px}.ml-t td,.ml-t th{padding:7px 4px;border-bottom:1px solid var(--line);text-align:left}.ml-t td:not(:first-child),.ml-t th:not(:first-child){text-align:right}.ml-h{margin:14px 0 4px}`;
document.head.appendChild(st);
})();
