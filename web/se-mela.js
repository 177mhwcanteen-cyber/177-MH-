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
const tkOn=()=>cfg().melaKot!==false;
const say=(m,t)=>{try{toast(m,t)}catch(e){}};
const cfg=()=>S.settings||{},at=()=>String(+cfg().melaAt||1),own=()=>!!(S.isOwner||S.demo);
const R=n=>"₹"+(Math.round((+n||0)*100)/100).toLocaleString("en-IN");
/* 02-01-2027 (विक्रम जी: "मेला ख़त्म, सब सामान्य कर दो"): यह वाला मेला ख़त्म — हर फ़ोन पर बंद, मालिक का फ़ोन खुलते ही सर्वर पर भी बंद।
   अगला मेला ☰ → 🎪 मेला → चालू से नए melaAt के साथ — उस पर इसका असर नहीं */
SML.OVER={at:1798633371469,end:1798818715780};
SML.norm=function(){const c=cfg();if(!c.melaOn||+c.melaAt!==SML.OVER.at)return false;const p={melaOn:false,melaEnd:SML.OVER.end};S.settings={...c,...p};
  if(own()&&!S.demo&&S.db&&!SML._nw){SML._nw=1;try{Promise.resolve(S.db.doc("settings/main").set(p,{merge:true})).catch(()=>{SML._nw=0})}catch(e){SML._nw=0}}return true};
SML.live=()=>!!cfg().melaOn&&SML.items().length>0;/* आइटम न हों तो मोड नहीं — ख़ाली स्क्रीन कभी नहीं */
SML.shop=()=>LS.get("se_mela_shop")===at();
SML.on=()=>SML.live()&&!SML.shop();
SML.items=()=>SML.sort((S.items||[]).filter(i=>i.cat==="mela"&&i.active!==false&&+i.sale>0));
SML.sort=L=>{const o=i=>{const k=SML.ORD.indexOf(i.id);return k<0?99:k};return L.slice().sort((a,b)=>o(a)-o(b))};
/* हर बिलिंग-चित्र से पहले (renderBill): मोड लगाओ */
let was=null,tk=0;
SML.tick=function(){let on=false;try{SML.norm();on=SML.on()}catch(e){}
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
SML.calc=function(bills){const r={amt:0,cash:0,upi:0,other:0,n:0,by:{}},T0=+cfg().melaAt||0,T1=cfg().melaOn?Infinity:+cfg().melaEnd||Infinity,me=S.uid,seen=new Set();
  (bills||[]).forEach(b=>{if(!b||b.cancelled||seen.has(b.no)||(+b.ts||0)<T0||(+b.ts||0)>T1||(!own()&&b.by!==me))return;seen.add(b.no);
    const L=(b.lines||[]).filter(l=>{const i=item(l.id);return i?i.cat==="mela":/^m(27)?-/.test(l.id)});if(!L.length)return;
    const a=L.reduce((x,l)=>x+(+l.amt||0),0),all=(b.lines||[]).reduce((x,l)=>x+(+l.amt||0),0)||1,k=a/all,net=a-(+b.disc||0)*k,p=b.pay||{};
    r.n++;r.amt+=net;const c=(+p.cash||0)*k,u=(+p.upi||0)*k;r.cash+=c;r.upi+=u;r.other+=net-c-u;
    L.forEach(l=>{const o=r.by[l.id]||(r.by[l.id]={q:0,a:0,n:l.name});o.q+=+l.qty||0;o.a+=+l.amt||0})});return r};
SML.bills=async function(){let L=(S.billsDate===today()?S.dayBills||[]:[]).slice();const T0=+cfg().melaAt||0;if(S.demo||!S.db||!T0)return L;
  const iso=t=>{const d=new Date(t);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")},D=[];
  for(let t=T0,k=0;k<4;t+=864e5,k++){const d=iso(t);if(d>today()||(!cfg().melaOn&&+cfg().melaEnd&&d>iso(+cfg().melaEnd)))break;if(d!==today()||S.billsDate!==today())D.push(d)}
  for(const d of D)try{let q=S.db.collection("days/"+d+"/bills");if(!own())q=q.where("by","==",S.uid||"");(await q.get()).docs.forEach(x=>L.push(x.data()))}catch(e){L._miss=1}return L};
SML.repHTML=function(r,miss){const rows=Object.entries(r.by).sort((a,b)=>b[1].a-a[1].a).map(([id,o])=>{const i=item(id)||{};return `<tr><td>${H(i.hi||o.n)}</td><td>${Math.round(o.q*100)/100}</td><td>${R(o.a)}</td></tr>`}).join("");
  return `<div class="ml-tot"><div><small>${own()?"मेले की बिक्री":"मेरी मेला-बिक्री"}</small><b>${R(r.amt)}</b></div><div><small>बिल</small><b>${r.n}</b></div><div><small>नकद</small><b>${R(r.cash)}</b></div><div><small>UPI</small><b>${R(r.upi)}</b></div></div>
  ${r.other>.5?`<p class="note">उधार / भुगतान बाकी: ${R(r.other)}</p>`:""}${miss?`<p class="note">⚠️ पिछले दिन के बिल नहीं आए — नेट देखकर दोबारा खोलें</p>`:""}
  ${rows?`<table class="ml-t"><thead><tr><th>आइटम</th><th>नग</th><th>₹</th></tr></thead><tbody>${rows}</tbody></table>`:`<p class="note">अभी मेले का कोई बिल नहीं बना</p>`}`};
SML.open=function(only){const sh=$("#sheet"),o=own()&&!only,on=!!cfg().melaOn,L=SML.items();if(!sh)return;
  sh.innerHTML=`<div class="scrim" data-close><div class="sheet px" role="dialog" aria-label="मेला"><div class="grab"></div><div class="sh-head"><h3>🎪 मेला ${on?"चालू है":"बंद है"}</h3><button class="x" data-close aria-label="बंद करें">✕</button></div>
  ${o?`<button type="button" class="big ${on?"ghost":""}" data-ml="${on?"stop":"start"}">${on?"⏹ मेला बंद करें — पूरी दुकान वापस":"🎪 मेला चालू करें"}</button>
  <p class="note" style="margin:6px 0">${on?"बंद करते ही सभी फ़ोनों पर पूरी दुकान लौट आएगी।":"चालू करते ही सभी फ़ोनों पर सिर्फ़ ये आइटम दिखेंगे। जिस फ़ोन पर दुकान भी बेचनी हो, वहाँ 🏪 दुकान दबाएँ।"}</p>
  <div class="ml-kt"><button type="button" class="chip" data-ml="kot" role="switch" aria-checked="${tkOn()}">🎟️ हर आइटम का अलग टोकन: ${tkOn()?"चालू":"बंद"}</button><button type="button" class="chip" data-ml="namuna">🖨️ नमूना छापें</button></div>`:""}
  ${on?`<div id="mlRep"><p class="note">हिसाब ला रहे हैं…</p></div>`:+cfg().melaAt&&+cfg().melaEnd&&o?`<div id="mlRep"><button type="button" class="chip" data-ml="last" style="min-height:38px;margin-top:8px">📊 पिछले मेले का हिसाब</button></div>`:""}
  ${o?`<h4 class="ml-h">मेले के रेट (${L.length})</h4><table class="ml-t"><tbody>${L.map(i=>`<tr><td>${H(i.hi||i.name)}</td><td>${R(i.sale)}</td></tr>`).join("")}</tbody></table>`:""}</div></div>`;
  sh.onclick=e=>{if(e.target.matches("[data-close]"))closeSheet()};
  if(on)SML.showRep()};
SML.showRep=()=>SML.bills().then(b=>{const x=$("#mlRep");if(x)x.innerHTML=SML.repHTML(SML.calc(b),b._miss)});
/* ================= 🎟️ हर आइटम का अलग टोकन (30-12 शाम) — docs/मेला-अलग-टोकन-प्रॉम्प्ट-30-12.txt ================= */
SML.isMl=l=>{if(!l)return false;const i=typeof item==="function"?item(l.id):null;return i?i.cat==="mela":/^m(27)?-/.test(String(l.id||""))};
SML.tokList=function(b){if(!b||!b.tok||!window.SFF)return [];const M=new Map();(b.lines||[]).forEach(l=>{if(!SML.isMl(l)||!SFF.isKot(l)||!(+l.qty>0))return;const o=M.get(l.id);if(o)o.qty+=+l.qty;else M.set(l.id,{id:l.id,name:l.realName||l.name,l,qty:+l.qty})});
  const L=SML.sort([...M.values()]);L.forEach(o=>{o.qty=Math.round(o.qty*100)/100;o.hi=(window.SRc&&SRc.hiName?SRc.hiName(o.l):"")||o.name});return L};
const cvs=(w,h)=>{const c=document.createElement("canvas");c.width=w;c.height=h;const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,w,h);x.fillStyle=x.strokeStyle="#000";x.textBaseline="middle";return {c,x}};
const TF='"Baloo 2","Mukta","Noto Sans Devanagari","Noto Sans",sans-serif';
/* ✂ + कटी लकीर (कैंची खुद बनी — हर फ़ोन के फ़ॉन्ट में ✂ एक-सी नहीं) */
SML.cutCanvas=function(W){const h=24,{c,x}=cvs(W,h),m=h/2;x.lineWidth=2.4;[[5.5],[18.5]].forEach(([y])=>{x.beginPath();x.arc(8,y,4,0,7);x.stroke()});
  x.beginPath();x.moveTo(11.5,7.5);x.lineTo(32,17.5);x.moveTo(11.5,16.5);x.lineTo(32,6.5);x.stroke();for(let i=40;i<W-6;i+=16)x.fillRect(i,m-1,10,3);return c};
/* 30-12 18:25 (विक्रम जी: "टोकन थोड़ा बड़ा, बीच में जगह, लंबा छपे तो दिक्कत नहीं"): नाम अपनी पंक्ति में जितना बड़ा आए, नीचे और बड़ी मात्रा।
   दो अलग कसी तस्वीरें = दाएँ का खाली हिस्सा प्रिंटर को नहीं जाता */
const word=(t,W,max,min,H)=>{const k=W/384,P=n=>Math.round(n*k),m=cvs(8,8).x,w=z=>{m.font=`800 ${z}px ${TF}`;return m.measureText(t).width};let z=P(max);while(z>P(min)&&w(z)>W-P(26))z--;
  const tw=w(z),x0=Math.max(0,Math.floor((W-tw)/16)*8),{c,x}=cvs(Math.min(W,Math.ceil((x0+tw+4)/8)*8),P(H));x.font=`800 ${z}px ${TF}`;x.fillText(t,x0,P(H/2+2));return c};
SML.nameCanvas=(o,W)=>word(o.hi,W,64,22,96);SML.qtyCanvas=(o,W)=>word("× "+o.qty,W,84,40,72);
const shopNm=()=>{try{return String((window.SRc&&SRc.slimCfg().shop)||"").toUpperCase()}catch(e){return ""}},BYE="Thank you! Enjoy your meal";
const tkNo=b=>"TOKEN #"+String(b.tok).padStart(2,"0"),tm=b=>{const d=new Date(b.ts||Date.now()),h=d.getHours();return (h%12||12)+":"+String(d.getMinutes()).padStart(2,"0")+(h<12?" AM":" PM")};
const foot=(b,i,n)=>"Bill "+(b.no||"")+(n>1?"  "+(i+1)+"/"+n:"");
/* तेज़ छपाई (se-fastprint): प्रिंटर के अक्षर + सिर्फ़ नाम और ✂ लकीर की छोटी तस्वीर */
SML.tokPrint=function(b,K){const L=SML.tokList(b);if(!L.length)return 0;const B=K.B,fd=n=>B.raw(0x1b,0x4a,n),cut=SML.cutCanvas(K.W);B.raw(0x1b,0x40,0x1b,0x74,0,0x1b,0x32);
  /* खाली जगह = ESC J (सिर्फ़ कागज़ आगे, डेटा नहीं); 8 डॉट = 1 मिमी */
  L.forEach((o,i)=>{K.raster(cut);fd(56);K.LN("=".repeat(K.COLS));fd(14);if(shopNm())K.C(shopNm(),0,1);fd(10);K.C(tkNo(b),0x11,1);fd(16);
    try{const n=SML.nameCanvas(o,K.W),q=SML.qtyCanvas(o,K.W);K.raster(n);fd(6);K.raster(q)}catch(e){K.C(o.name+" x "+o.qty,0x11,1)}
    fd(18);K.LN("-".repeat(K.COLS));K.LR(foot(b,i,L.length),tm(b));fd(8);K.C(BYE);fd(8);K.LN("=".repeat(K.COLS));fd(56)});K.raster(cut);return L.length};
/* झलक / तस्वीर वाली छपाई */
SML.tokCanvas=function(b,W){const L=SML.tokList(b);if(!L.length)return null;W=W||384;const k=W/384,P=n=>Math.round(n*k),cut=SML.cutCanvas(W),{c,x}=cvs(W,L.length*P(560)+P(60));let y=P(8);
  const ln=h=>{x.fillRect(P(6),y,W-P(12),h)},C=(t,z,w)=>{x.font=`${w} ${P(z)}px ${TF}`;x.fillText(t,(W-x.measureText(t).width)/2,y)};
  L.forEach((o,i)=>{const n=SML.nameCanvas(o,W),q=SML.qtyCanvas(o,W);x.drawImage(cut,0,y);y+=24+P(56);ln(P(3));y+=P(30);if(shopNm()){C(shopNm(),20,700);y+=P(38)}C(tkNo(b),32,800);y+=P(34);
    x.drawImage(n,0,y);y+=n.height+P(6);x.drawImage(q,0,y);y+=q.height+P(18);ln(1);y+=P(20);x.font=`700 ${P(19)}px ${TF}`;x.fillText(foot(b,i,L.length),P(8),y);const u=tm(b);x.fillText(u,W-P(8)-x.measureText(u).width,y);y+=P(32);C(BYE,18,600);y+=P(24);ln(P(3));y+=P(56)});
  x.drawImage(cut,0,y);y+=30;const o=cvs(W,y);o.x.drawImage(c,0,0);return o.c};
SML.sample=function(){const L=SML.items(),pick=["m27-msl-chicken","m-pnr-dosa","m-btr-roti"].map(id=>L.find(i=>i.id===id)).filter(Boolean),I=(pick.length?pick:L.slice(0,3)),Q=[4,3,15];
  const lines=I.map((i,n)=>({id:i.id,name:i.name,qty:Q[n],unit:i.unit||"pc",rate:+i.sale,amt:Q[n]*i.sale})),t=lines.reduce((a,l)=>a+l.amt,0),ts=Date.now();
  return {no:"NAMUNA-"+String(ts).slice(-4),date:today(),ts,tok:7,mode:"walk",lines,sub:t,total:t,disc:0,byName:"",pay:null,settled:false}};
SML.samplePrint=async function(){const b=SML.sample(),o={date:fdate(b.date)+"  "+ftime(b.ts),fq,paid:false};
  try{const h=await SE.printReceipt(b,{...(window.SRc&&SRc.slimOn&&SRc.slimOn()?SRc.slimOpts(b,o):o),qr:null,kot:true});say(h==="web"?"प्रिंट खुल गया":"🖨️ नमूना छप रहा है")}catch(e){say("प्रिंटर नहीं जुड़ा — चालू करके दोबारा दबाएँ",4000)}};
document.addEventListener("click",e=>{const b=e.target instanceof Element&&e.target.closest("[data-ml]");if(!b)return;const k=b.dataset.ml;
  if(k==="rep")SML.open(true);else if(k==="open")SML.open();
  else if(k==="shop"){LS.set("se_mela_shop",at());renderBill();say("🏪 इस फ़ोन पर पूरी दुकान — मेला बाकी फ़ोनों पर चालू है",3500)}
  else if(k==="back"){LS.set("se_mela_shop",null);renderBill()}
  else if(k==="kot"&&own()){save({melaKot:!tkOn()});SML.open()}
  else if(k==="last"){b.disabled=true;b.textContent="हिसाब ला रहे हैं…";SML.showRep()}
  else if(k==="namuna")SML.samplePrint()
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
.ml-kt{display:flex;flex-wrap:wrap;gap:6px}.ml-kt .chip{min-height:38px}
.ml-tot{display:grid;grid-template-columns:1.4fr .7fr 1fr 1fr;gap:6px;margin:10px 0}.ml-tot div{background:var(--bg);border-radius:12px;padding:8px}.ml-tot small{display:block;color:var(--muted);font-size:12px}.ml-tot b{font-size:17px}
.ml-t{width:100%;border-collapse:collapse;font-size:15px}.ml-t td,.ml-t th{padding:7px 4px;border-bottom:1px solid var(--line);text-align:left}.ml-t td:not(:first-child),.ml-t th:not(:first-child){text-align:right}.ml-h{margin:14px 0 4px}`;
document.head.appendChild(st);
})();
