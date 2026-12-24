/* 🅧 XYZ — लिस्ट से बाहर का सामान (08-12-2026, विक्रम जी) — window.SXY
   • नीचे की पट्टी (#btabs) में #xyBtn — जहाँ पहले 🥡 डिस्पोज़ल था (वह अब ऊपर #sbar में)।
   • शीट: रकम + नाम (ज़रूरी) + ⭐ अक्सर वाले नाम (एक टैप = बिल में) + मालिक की 📋 पूरी सूची (कॉपी / ➕ सामान बनाएँ / 🙈 छिपाएँ)।
   • सूची Firestore days/_xyz/meta/names {n:{चाबी:{n,r,c,s,ts,bn}},hide:{चाबी:1|0}} — लिखाई सिर्फ़ बिल पक्का होने पर (commitBill के बाद, done.x)।
   • बिल-पंक्ति पुराना ढाँचा ही: {id:"xyz",name:"XYZ: नाम",note,qty=रकम,rate:1,amt} — रिपोर्ट/चेतावनी जस की तस।
   • 24-12 दौर 2: नाम लिखते ही "👇 यह सामान ऐप में है" (SKO, se-khoj.js) — दबाओ = असली सामान बिल में (रकम लिखी हो तो उतने का वज़न), XYZ नहीं।
     पक्का मेल हो और फिर भी XYZ दबे = एक बार पूछे, दूसरी दबाई पर XYZ (उस नाम पर दोबारा नहीं पूछे)। "UDHARI" = 📒 उधार खाता। al = साथी की चुनी जोड़ियाँ।
   ब्योरा docs/XYZ-बटन-और-ऊपर-की-पट्टी-प्रॉम्प्ट-08-12.txt; जाँच tests/xyz.py */
(function(){
if(window.SXY)return;
const SXY=window.SXY={};
const LSg=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},LSs=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const H=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const N=v=>{const x=parseFloat(String(v==null?"":v).replace(",","."));return isFinite(x)?x:0};
const R2=x=>Math.round(x*100)/100;
const RS=x=>"₹"+(Number.isInteger(R2(x))?R2(x).toLocaleString("en-IN"):R2(x).toFixed(2));
const own=()=>typeof S!=="undefined"&&!!S.isOwner;
SXY.QUICK=[5,10,20,50,100];
SXY.cap=s=>String(s||"").replace(/\s+/g," ").trim().replace(/[a-z]/g,c=>c.toUpperCase());
SXY.key=s=>SXY.cap(s).replace(/[.\/\[\]*~`#$]/g,"_").slice(0,40);
SXY.data=LSg("se_xyzn",{n:{},hide:{}})||{n:{},hide:{}};SXY.data.al=SXY.data.al||{};
const ref=()=>{try{return typeof S!=="undefined"&&S.db&&!S.demo?S.db.doc("days/_xyz/meta/names"):null}catch(e){return null}};
SXY.set=function(d){d=d||{};SXY.data={n:d.n||{},hide:d.hide||{},al:d.al||{}};LSs("se_xyzn",SXY.data)};
/* 🔎 साथी ने इस नाम पर कौन-सा असली सामान चुना (खोज और XYZ दोनों से) — सब फ़ोन सीखें */
SXY.saveAl=function(k,id,c){LSs("se_xyzn",SXY.data);const r=ref();if(!r)return;const inc=typeof SE!=="undefined"&&SE.inc?SE.inc:null;try{r.set({al:{[k]:{[id]:inc?inc(1):c}}},{merge:true}).catch(()=>{})}catch(e){}};
SXY.load=async function(){const r=ref();if(!r)return SXY.data;try{const g=await r.get();if(g&&g.exists)SXY.set(g.data()||{})}catch(e){}return SXY.data};
/* सूची — कितनी बार के हिसाब से (बराबर हो तो नया पहले); छिपे वाले सिर्फ़ मालिक की पूरी सूची में */
SXY.list=function(all){const D=SXY.data,h=D.hide||{};return Object.entries(D.n||{}).map(([k,v])=>({k,n:v.n||k,r:N(v.r),c:N(v.c),s:N(v.s),ts:N(v.ts),bn:v.bn||"",off:!!h[k]}))
  .filter(x=>x.n&&(all||!x.off)).sort((a,b)=>b.c-a.c||b.ts-a.ts)};
SXY.cartN=()=>{try{return (S.cart||[]).filter(l=>l.id==="xyz").length}catch(e){return 0}};
/* बिल पक्का → सूची में गिनती (मालिक/साथी दोनों का फोन लिखता है; नियम days/<d>/meta पहले से) */
SXY.record=function(bill){const L=((bill&&bill.lines)||[]).filter(l=>l.id==="xyz"&&N(l.amt)>0);if(!L.length)return;
  const by=bill.byName||"",ts=bill.ts||Date.now(),up={};
  L.forEach(l=>{const nm=SXY.cap(l.note||String(l.name||"").replace(/^XYZ:\s*/,""));if(nm.length<2)return;const k=SXY.key(nm),a=R2(N(l.amt));
    const o=SXY.data.n[k]||{};SXY.data.n[k]={n:nm,r:a,c:N(o.c)+1,s:R2(N(o.s)+a),ts,bn:by};
    const inc=typeof SE!=="undefined"&&SE.inc?SE.inc:null;up[k]={n:nm,r:a,c:inc?inc(1):SXY.data.n[k].c,s:inc?inc(a):SXY.data.n[k].s,ts,bn:by}});
  LSs("se_xyzn",SXY.data);const r=ref();if(r&&Object.keys(up).length){try{r.set({n:up},{merge:true}).catch(()=>{})}catch(e){}}};
SXY.hide=function(k,on){SXY.data.hide=SXY.data.hide||{};SXY.data.hide[k]=on?1:0;LSs("se_xyzn",SXY.data);const r=ref();if(r){try{r.set({hide:{[k]:on?1:0}},{merge:true}).catch(()=>{})}catch(e){}}};
/* 📋 कॉपी-लायक लिखाई (मालिक) */
SXY.copyText=function(){const L=SXY.list(true);const d=new Date();
  return `🅧 XYZ में डाले गए सामान — 177 MH (${d.toLocaleDateString("en-IN")})\n`+L.map((x,i)=>`${i+1}. ${x.n} — आख़िरी ${RS(x.r)} · ${x.c} बार · कुल ${RS(x.s)}${x.off?" (छिपा)":""}`).join("\n")};
const when=ts=>{if(!ts)return "";const d=new Date(ts),t=new Date();const same=d.toDateString()===t.toDateString();
  return same?d.toLocaleTimeString("en-IN",{hour:"numeric",minute:"2-digit"}):d.toLocaleDateString("en-IN",{day:"numeric",month:"short"})};

/* ── शीट ── */
const st={idx:null,q:"",full:false,ask:""};
/* 👇 असली सामान (24-12 दौर 2) */
const PR=it=>typeof priceOf==="function"?N(priceOf(it)):N(it.sale);
SXY.real=function(q,max){if(!window.SKO||SXY.cap(q).length<2)return [];try{return SKO.search(q,{max:(max||8)+4,min:.7,ok:i=>i.id!=="xyz"&&!i.pending&&!(window.SFF&&SFF.hide&&SFF.hide(i,q))}).filter(x=>PR(x.it)>0).slice(0,max||8)}catch(e){return []}};
const amtNow=()=>R2(N((document.getElementById("xyAmt")||{}).value));
const kgQ=(it,a)=>Math.round(a/PR(it)*100000)/100000;
function realHTML(){const q=SXY.cap(st.q);if(q.length<2)return "";
  if(window.SKO&&SKO.isUdhar(q))return `<button type="button" class="xy-ud" data-xyud><b>📒 उधार की वसूली है?</b><span>यहाँ दबाकर उस ग्राहक के खाते में जमा करें — XYZ में डालने से उधार कम नहीं होता</span></button>`;
  const L=SXY.real(q);if(!L.length)return "";const a=amtNow();
  return `<div class="xy-real"><p>👇 ऐप में है — XYZ की जगह इसे दबाएँ</p><div class="xy-rl" role="list">${L.map(({it})=>{const p=PR(it),kg=it.unit==="kg",ph=window.SE&&SE.photoSrc?SE.photoSrc(it):"",w=kg&&a>0?(window.SWT&&SWT.lbl?SWT.lbl(kgQ(it,a))[0]:kgQ(it,a)+" kg"):"";
    return `<button type="button" class="xy-rt" role="listitem" data-xyr="${H(it.id)}" aria-label="${H(it.name)} बिल में जोड़ें"><span class="xy-ri">${ph?`<img src="${H(ph)}" alt="" onerror="this.remove()">`:H(it.emoji||"🛒")}</span><span class="xy-rx"><b>${H(SXY.cap(it.short||it.name))}</b><em>${RS(p)}${kg?"/किलो":""}${w?` · ${RS(a)} = ${H(w)}`:""}</em></span></button>`}).join("")}</div></div>`}
const reReal=()=>{const e=document.getElementById("xyReal");if(!e)return;const h=realHTML();if(e._h!==h){e._h=h;e.innerHTML=h}};
SXY.addReal=function(id){const it=typeof item==="function"?item(id):null;if(!it)return false;const a=amtNow(),p=PR(it),kg=it.unit==="kg";if(!(p>0))return false;
  try{window.SKO&&SKO.learn(st.q,id)}catch(e){}
  if(st.idx!=null&&S.cart[st.idx]&&S.cart[st.idx].id==="xyz")S.cart.splice(st.idx,1);/* पुरानी XYZ पंक्ति की जगह असली सामान */
  closeSheet();st.idx=null;
  if(kg&&!(a>0)){setTimeout(()=>openQty(it),0);return true}/* वही टैप नई खिड़की बंद न कर दे */
  const n=kg?kgQ(it,a):a>0&&Math.abs(a/p-Math.round(a/p))<.001?Math.max(1,Math.round(a/p)):1;
  quickAdd(it,n);if(!kg&&a>0&&Math.abs(n*p-a)>.5)toast("ऐप का भाव "+RS(p)+" लगा — अलग लेना हो तो बिल की पंक्ति दबाकर बदलें");
  try{refreshAfterCart();SXY.btn()}catch(e){}return true};
function tilesHTML(){const q=SXY.cap(st.q),L=SXY.list().filter(x=>!q||x.n.includes(q)).slice(0,20);
  if(!L.length)return "";
  return `<div class="xy-tiles" role="list">${L.map(x=>`<button type="button" class="xy-tile" role="listitem" data-xyt="${H(x.k)}" aria-label="${H(x.n)} ${RS(x.r)} बिल में जोड़ें"><b>${H(x.n)}</b><em>${RS(x.r)}</em></button>`).join("")}</div>`}
function fullHTML(){if(!own()||!st.full)return "";const L=SXY.list(true);
  const tot=L.reduce((a,x)=>a+x.s,0),cnt=L.reduce((a,x)=>a+x.c,0);
  return `<div class="xy-full"><div class="xy-fh"><b>📋 XYZ की पूरी सूची</b><span>${L.length} नाम · ${cnt} बार · ${RS(tot)}</span></div>
  ${L.length?`<div class="xy-fa"><button type="button" class="chip" data-xycopy>📋 सूची कॉपी करें</button><button type="button" class="chip" data-xyfull>▲ छोटा करें</button></div>
  <ol class="xy-rows">${L.map(x=>`<li class="${x.off?"off":""}"><div class="xy-rn"><b>${H(x.n)}</b><small>आख़िरी ${RS(x.r)} · ${x.c} बार · कुल ${RS(x.s)}${x.bn?` · ${H(x.bn)}`:""} ${when(x.ts)}</small></div>
    <div class="xy-ra"><button type="button" class="chip" data-xynew="${H(x.k)}" aria-label="${H(x.n)} को नया सामान बनाएँ">➕ सामान</button><button type="button" class="chip ghost" data-xyhide="${H(x.k)}">${x.off?"👁 दिखाएँ":"🙈 छिपाएँ"}</button></div></li>`).join("")}</ol>
  <p class="xy-tip">जो नाम बार-बार आए उसे "➕ सामान" से असली सामान बना लें — फिर XYZ की ज़रूरत नहीं।</p>`:`<p class="xy-none">अभी कुछ नहीं — बिल में XYZ डालते ही यहाँ दिखेगा।</p>`}</div>`}
function bodyHTML(){const ln=st.idx!=null&&S.cart[st.idx]&&S.cart[st.idx].id==="xyz"?S.cart[st.idx]:null;
  return `<div class="xy-row"><label class="xy-in" for="xyAmt"><i>₹</i><input id="xyAmt" inputmode="decimal" autocomplete="off" value="${H(ln?ln.qty:(st.amt||""))}" placeholder="रकम" aria-label="कितने रुपये"></label>
    <input id="xyNote" class="xy-nmi" autocomplete="off" value="${H(ln?ln.note||"":"")}" placeholder="किस चीज़ के? (नाम)" aria-label="किस चीज़ के पैसे — नाम"></div>
  <div id="xyReal">${realHTML()}</div>
  <div id="xyTiles">${tilesHTML()}</div>
  <div id="xyFull">${fullHTML()}</div>`}
SXY.sheet=function(amt,idx){const sh=document.getElementById("sheet");if(!sh)return;
  if(typeof S!=="undefined"&&S.tab!=="bill"){S.tab="bill";try{showTab()}catch(e){}}
  st.idx=idx!=null?idx:null;st.q=st.idx!=null&&S.cart[st.idx]?S.cart[st.idx].note||"":"";st.full=false;st.amt=amt||"";st.ask="";
  sh.innerHTML=`<div class="scrim" data-close><div class="sheet px xy-sh" role="dialog" aria-label="XYZ — लिस्ट से बाहर का सामान"><div class="grab"></div>
  <div class="xy-hd"><span class="xy-ic" aria-hidden="true">XYZ</span><b>लिस्ट से बाहर का सामान</b>${own()?`<button type="button" class="xy-lb" data-xyfull aria-label="XYZ की पूरी सूची">📋</button>`:""}<button class="x" data-close aria-label="बंद करें">✕</button></div>
  <div id="xyBody">${bodyHTML()}</div>
  <div class="xy-foot"><button type="button" class="big" data-xysave>✓ बिल में जोड़ें<span id="xyTot"></span></button></div></div></div>`;
  sh.onclick=e=>{if(e.target.matches("[data-close]")||e.target.closest(".x[data-close]")){closeSheet();return}};
  sh.oninput=e=>{if(!e.target)return;
    if(e.target.id==="xyNote"){const p=e.target.selectionStart,v=e.target.value,c=v.replace(/[a-z]/g,x=>x.toUpperCase());if(c!==v){e.target.value=c;try{e.target.setSelectionRange(p,p)}catch(x){}}
      st.q=e.target.value;const t=document.getElementById("xyTiles");if(t)t.innerHTML=tilesHTML();reReal()}
    if(e.target.id==="xyAmt"){tot();reReal()}};
  tot();SXY.load().then(()=>{const t=document.getElementById("xyTiles");if(t)t.innerHTML=tilesHTML();const f=document.getElementById("xyFull");if(f)f.innerHTML=fullHTML()});
  setTimeout(()=>{const x=document.getElementById("xyAmt");if(x&&!x.value)x.focus()},140)};
function tot(){const a=R2(N((document.getElementById("xyAmt")||{}).value)),t=document.getElementById("xyTot");if(t)t.textContent=a>0?" · "+RS(a):""}
SXY.add=function(a,n){a=R2(N(a));n=SXY.cap(n);
  if(!(a>0)){toast("रकम लिखें");const x=document.getElementById("xyAmt");if(x){x.focus();x.classList.add("bad")}return false}
  if(n.length<2){toast("किस चीज़ के पैसे — यह लिखना ज़रूरी है");const x=document.getElementById("xyNote");if(x){x.focus();x.classList.add("bad")}return false}
  const ln=st.idx!=null&&S.cart[st.idx]&&S.cart[st.idx].id==="xyz"?S.cart[st.idx]:null;
  const line={key:ln?ln.key:Math.random().toString(36).slice(2),id:"xyz",name:"XYZ: "+n,note:n,emoji:"🅧",unit:"pc",qty:a,rate:1,board:1,cost:1,changed:false,free:false,amt:a};
  if(ln)S.cart[st.idx]=line;else S.cart.push(line);
  closeSheet();refreshAfterCart();try{beep(true)}catch(e){}try{if(typeof addFx==="function")addFx(a);else toast("✓ XYZ "+RS(a)+" · "+n)}catch(e){}
  try{SXY.btn()}catch(e){}return true};
document.addEventListener("click",e=>{const t=e.target;if(!(t instanceof Element))return;let b;
  if(t.closest("#xyBtn")){SXY.sheet();return}
  if(!t.closest(".xy-sh"))return;
  if((b=t.closest("[data-xyq]"))){const x=document.getElementById("xyAmt");if(x){x.value=b.dataset.xyq;x.classList.remove("bad");tot()}const n=document.getElementById("xyNote");if(n&&!n.value)n.focus();return}
  if((b=t.closest("[data-xyr]"))){SXY.addReal(b.dataset.xyr);return}
  if(t.closest("[data-xyud]")){closeSheet();S.tab="udhar";try{showTab()}catch(x){}return}
  if(t.closest("[data-xysave]")){/* पक्का मेल सामने है → एक बार पूछो (रोक नहीं: दोबारा दबाया = XYZ ही, इस नाम पर आगे नहीं पूछेगा) */
    const nm=(document.getElementById("xyNote")||{}).value||"",k=window.SKO?SKO.key(nm):"",sk=LSg("se_xyok",{})||{};
    if(k&&amtNow()>0&&!sk[k]&&st.ask!==k){const top=SXY.real(nm,1)[0];if(top&&top.full&&top.sc>=.93){st.ask=k;const e=document.getElementById("xyReal");if(e){e.classList.remove("ask");void e.offsetWidth;e.classList.add("ask")}toast("👆 “"+SXY.cap(top.it.short||top.it.name)+"” ऐप में है — उसे दबाएँ। फिर भी XYZ चाहिए तो दोबारा दबाएँ");return}}
    if(k&&st.ask===k){sk[k]=1;LSs("se_xyok",sk)}
    SXY.add((document.getElementById("xyAmt")||{}).value,(document.getElementById("xyNote")||{}).value);return}
  if((b=t.closest("[data-xyt]"))){const x=(SXY.data.n||{})[b.dataset.xyt];if(!x)return;const typed=R2(N((document.getElementById("xyAmt")||{}).value));SXY.add(typed>0?typed:x.r,x.n);return}
  if(t.closest("[data-xyfull]")&&own()){st.full=!st.full;const f=document.getElementById("xyFull");if(f)f.innerHTML=fullHTML();if(st.full&&f)f.scrollIntoView({block:"start",behavior:"smooth"});return}
  if(t.closest("[data-xycopy]")&&own()){const txt=SXY.copyText();SXY._copied=txt;
    const ok=()=>toast("📋 सूची कॉपी हो गई — WhatsApp/नोट में चिपकाएँ");
    try{navigator.clipboard.writeText(txt).then(ok,()=>{try{SE.share?SE.share(txt):ok()}catch(x){ok()}})}catch(x){ok()}return}
  if((b=t.closest("[data-xyhide]"))&&own()){const k=b.dataset.xyhide;SXY.hide(k,!(SXY.data.hide||{})[k]);const f=document.getElementById("xyFull");if(f)f.innerHTML=fullHTML();const tl=document.getElementById("xyTiles");if(tl)tl.innerHTML=tilesHTML();return}
  if((b=t.closest("[data-xynew]"))&&own()){const x=(SXY.data.n||{})[b.dataset.xynew];if(!x||!window.SR||!SR.newItemSheet)return;closeSheet();SR.newItemSheet(x.n);
    setTimeout(()=>{const r=document.getElementById("niRate");if(r&&!r.value)r.value=x.r},60);return}
},true);

/* ── बटन: नीचे की पट्टी के आख़िर में (डिस्पोज़ल वाली जगह) ── */
SXY.btn=function(){const bt=document.getElementById("btabs");if(!bt)return;let b=document.getElementById("xyBtn");
  if(!b){b=document.createElement("button");b.type="button";b.id="xyBtn";b.className="sbb-t xybtn";b.setAttribute("aria-label","XYZ — लिस्ट से बाहर का सामान, रकम और नाम लिखकर");bt.appendChild(b)}
  const n=SXY.cartN(),h=`<span class="xy-ic" aria-hidden="true">XYZ</span><small>अन्य ₹</small>${n?`<b>${n}</b>`:""}`;if(b._h!==h){b._h=h;b.innerHTML=h}
  if(b.parentElement!==bt||bt.lastElementChild!==b)bt.appendChild(b)};
SXY.btn();setTimeout(SXY.btn,1500);
/* renderBillTabs को se-bbar.js (बाद में लोड) बदलता है — इसलिए सब स्क्रिप्ट के बाद लपेटो */
const wrapR=()=>{if(typeof renderBillTabs!=="function"||renderBillTabs._xy)return;const _r=renderBillTabs;renderBillTabs=function(){const r=_r.apply(this,arguments);try{SXY.btn()}catch(e){}return r};renderBillTabs._xy=1};
if(document.readyState==="complete")setTimeout(wrapR,0);else window.addEventListener("load",()=>setTimeout(wrapR,0));setTimeout(wrapR,1200);
/* पुराना रास्ता (XYZ टाइल / बिल-पंक्ति टैप) भी यही शीट */
if(window.SR)SR.xyzSheet=function(amt,idx){SXY.sheet(amt,idx)};
/* बिल पक्का → सूची (कतार से दोबारा चले तो दोबारा न गिने) */
if(typeof commitBill==="function"){const _c=commitBill;commitBill=async function(item){const r=await _c.apply(this,arguments);
  try{const f=item.done||(item.done={});if(!f.x){f.x=1;SXY.record(item.bill)}}catch(e){}return r}}

const css=document.createElement("style");css.textContent=`
/* 🅧 बटन — डिस्पोज़ल वाला नाप/रूप (.sbb-t), निशान = बैंगनी "XYZ" पट्टी */
html body #btabs #xyBtn{flex:none;width:58px;align-self:stretch;margin:0}
.xy-ic{display:inline-block;font:900 10.5px/1 system-ui,sans-serif;letter-spacing:.04em;padding:4px 5px 3px;border-radius:6px;color:#fff;background:linear-gradient(150deg,#a855f7,#7c3aed);box-shadow:0 1px 0 rgba(0,0,0,.25)}
html body #btabs #xyBtn .xy-ic{margin:2px 0 3px}
html body #btabs #xyBtn small{font-size:11px;font-weight:800}
@media (max-width:380px){html body #sbar .search::placeholder{font-size:14.5px}}
/* शीट — छोटी (08-12 रात: "बस रकम, नाम, सेव"); रंग सिर्फ़ चरों से (उजली/अँधेरी) */
.xy-sh{--xy-ac:#6d28d9;--xy-acs:#f1eafe;--xy-line:var(--line,#e3e5f0);padding-bottom:max(10px,env(safe-area-inset-bottom))}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]) .xy-sh{--xy-ac:#c4a1ff;--xy-acs:#251a3d}}
:root[data-theme="dark"] .xy-sh{--xy-ac:#c4a1ff;--xy-acs:#251a3d}
.xy-hd{display:flex;align-items:center;gap:8px;margin:0 0 8px}.xy-hd b{flex:1;font-size:15.5px;font-weight:900}.xy-hd .xy-ic{font-size:12px;padding:5px 6px 4px}
.xy-lb{min-width:40px;min-height:40px;border-radius:10px;border:1.5px solid var(--xy-line);background:var(--surface);font-size:18px;cursor:pointer}
.xy-row{display:flex;gap:8px;align-items:stretch}
html body .xy-sh .xy-in{flex:0 0 40%;width:40%;max-width:40%;display:flex;align-items:center;gap:2px;border-radius:12px;background:var(--xy-acs);padding:0 10px;border:2px solid var(--xy-ac);min-height:52px;box-sizing:border-box}
.xy-in i{font-style:normal;font:800 24px/1 "Baloo 2",system-ui;color:var(--xy-ac)}
.xy-in input{flex:1;min-width:0;border:0;outline:0;background:transparent;color:var(--ink);font:800 24px/1.2 "Baloo 2",system-ui;padding:4px 0;font-variant-numeric:tabular-nums}
.xy-in input::placeholder{font-size:15px;font-weight:700}
.xy-nmi{flex:1;min-width:0;box-sizing:border-box;min-height:52px;border-radius:12px;border:1.5px solid var(--xy-line);background:var(--bg,#f3f4fa);color:var(--ink);font:700 16px inherit;padding:0 10px}
.xy-in input.bad,.xy-nmi.bad{box-shadow:0 0 0 2px var(--danger,#c42f28)}
.xy-tiles{display:flex;gap:6px;overflow-x:auto;padding:8px 1px 2px;scrollbar-width:none;overscroll-behavior-x:contain}.xy-tiles::-webkit-scrollbar{display:none}
.xy-tile{flex:none;display:flex;align-items:center;gap:6px;min-height:40px;max-width:190px;padding:0 12px;border-radius:999px;border:1.5px solid var(--xy-line);background:var(--surface,#fff);color:var(--ink);cursor:pointer}
.xy-tile b{font-size:13px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.xy-tile em{font-style:normal;font-weight:900;font-size:13.5px;color:var(--xy-ac)}
.xy-tile:active{transform:scale(.96)}
.xy-real{margin:8px 0 2px;padding:7px 8px 8px;border-radius:14px;background:var(--ok-bg);border:1.5px solid var(--leaf)}.xy-real p{margin:0 0 6px;font-size:13px;font-weight:800;color:var(--ink)}
.xy-rl{display:grid;grid-template-columns:1fr 1fr;gap:6px;max-height:212px;overflow:auto;overscroll-behavior:contain}
.xy-rt{display:flex;align-items:center;gap:7px;min-width:0;min-height:50px;padding:4px 7px;border-radius:12px;border:1px solid var(--xy-line);background:var(--surface);color:var(--ink);text-align:left;cursor:pointer}.xy-rt:active{transform:scale(.97)}
.xy-ri{flex:none;width:38px;height:38px;border-radius:9px;overflow:hidden;display:grid;place-items:center;background:#fff;font-size:20px}.xy-ri img{width:100%;height:100%;object-fit:contain}
.xy-rx{min-width:0}.xy-rx b{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:12.5px;line-height:1.2;font-weight:800}.xy-rx em{display:block;font-style:normal;font-size:12.5px;font-weight:800;color:var(--ink);font-variant-numeric:tabular-nums}
#xyReal.ask .xy-real{animation:xyask .5s ease 2}@keyframes xyask{0%,100%{transform:none}30%{transform:translateY(-3px) scale(1.012)}60%{transform:translateY(2px)}}@media (prefers-reduced-motion:reduce){#xyReal.ask .xy-real{animation:none;outline:3px solid var(--leaf)}}
.xy-ud{display:block;width:100%;margin:8px 0 2px;padding:10px 12px;border-radius:14px;border:1.5px solid var(--xy-ac);background:var(--xy-acs);color:var(--ink);text-align:left;cursor:pointer}.xy-ud b{display:block;font-size:15px}.xy-ud span{font-size:13px;color:var(--muted)}
.xy-none{font-size:13px;color:var(--muted);margin:4px 2px 8px;line-height:1.45}
.xy-full{margin:10px 0 4px;border-radius:14px;border:1.5px solid var(--xy-line);padding:10px;background:var(--surface);max-height:42vh;overflow:auto}
.xy-fh{display:flex;justify-content:space-between;align-items:baseline;gap:8px;flex-wrap:wrap}.xy-fh b{font-size:15px}.xy-fh span{font-size:12.5px;color:var(--muted);font-weight:700}
.xy-fa{display:flex;gap:6px;margin:8px 0}.xy-fa .chip,.xy-ra .chip{min-height:38px;font-weight:800}
.xy-rows{list-style:none;margin:0;padding:0}.xy-rows li{display:flex;gap:8px;align-items:center;padding:8px 0;border-top:1px solid var(--xy-line)}.xy-rows li.off{opacity:.6}
.xy-rn{flex:1;min-width:0}.xy-rn b{display:block;font-size:14px;word-break:break-word}.xy-rn small{display:block;font-size:12px;color:var(--muted);line-height:1.35}
.xy-ra{display:flex;gap:5px;flex:none}.xy-ra .chip{min-height:38px;padding:0 10px;font-size:12.5px}
.xy-tip{font-size:12.5px;color:var(--muted);margin:8px 0 0}
.xy-foot{padding:10px 0 0}.xy-foot .big{width:100%;min-height:48px}
`;document.head.appendChild(css);
})();
