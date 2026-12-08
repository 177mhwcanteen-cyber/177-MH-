/* 🅧 XYZ — लिस्ट से बाहर का सामान (08-12-2026, विक्रम जी) — window.SXY
   • नीचे की पट्टी (#btabs) में #xyBtn — जहाँ पहले 🥡 डिस्पोज़ल था (वह अब ऊपर #sbar में)।
   • शीट: रकम + नाम (ज़रूरी) + ⭐ अक्सर वाले नाम (एक टैप = बिल में) + मालिक की 📋 पूरी सूची (कॉपी / ➕ सामान बनाएँ / 🙈 छिपाएँ)।
   • सूची Firestore days/_xyz/meta/names {n:{चाबी:{n,r,c,s,ts,bn}},hide:{चाबी:1|0}} — लिखाई सिर्फ़ बिल पक्का होने पर (commitBill के बाद, done.x)।
   • बिल-पंक्ति पुराना ढाँचा ही: {id:"xyz",name:"XYZ: नाम",note,qty=रकम,rate:1,amt} — रिपोर्ट/चेतावनी जस की तस।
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
SXY.data=LSg("se_xyzn",{n:{},hide:{}})||{n:{},hide:{}};
const ref=()=>{try{return typeof S!=="undefined"&&S.db&&!S.demo?S.db.doc("days/_xyz/meta/names"):null}catch(e){return null}};
SXY.set=function(d){d=d||{};SXY.data={n:d.n||{},hide:d.hide||{}};LSs("se_xyzn",SXY.data)};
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
const st={idx:null,q:"",full:false};
function tilesHTML(){const q=SXY.cap(st.q),L=SXY.list().filter(x=>!q||x.n.includes(q)).slice(0,30);
  if(!L.length)return SXY.list().length?`<p class="xy-none">"${H(st.q)}" पहले कभी नहीं डाला — नीचे का बटन दबाएँ, अगली बार यहाँ टाइल बन जाएगी</p>`
    :`<p class="xy-none">अभी सूची खाली है — जो नाम आप XYZ में लिखेंगे, बिल सेव होते ही यहाँ टाइल बन जाएगी (अगली बार एक टैप)</p>`;
  return `<div class="xy-tiles">${L.map(x=>`<button type="button" class="xy-tile" data-xyt="${H(x.k)}" aria-label="${H(x.n)} ${RS(x.r)} बिल में जोड़ें"><b>${H(x.n)}</b><span><em>${RS(x.r)}</em><small>${x.c} बार</small></span></button>`).join("")}</div>`}
function fullHTML(){if(!own())return "";const L=SXY.list(true);if(!st.full)return `<button type="button" class="xy-more" data-xyfull>📋 पूरी सूची — क्या-क्या XYZ में बिका${L.length?` (${L.length})`:""}</button>`;
  const tot=L.reduce((a,x)=>a+x.s,0),cnt=L.reduce((a,x)=>a+x.c,0);
  return `<div class="xy-full"><div class="xy-fh"><b>📋 XYZ की पूरी सूची</b><span>${L.length} नाम · ${cnt} बार · ${RS(tot)}</span></div>
  ${L.length?`<div class="xy-fa"><button type="button" class="chip" data-xycopy>📋 सूची कॉपी करें</button><button type="button" class="chip" data-xyfull>▲ छोटा करें</button></div>
  <ol class="xy-rows">${L.map(x=>`<li class="${x.off?"off":""}"><div class="xy-rn"><b>${H(x.n)}</b><small>आख़िरी ${RS(x.r)} · ${x.c} बार · कुल ${RS(x.s)}${x.bn?` · ${H(x.bn)}`:""} ${when(x.ts)}</small></div>
    <div class="xy-ra"><button type="button" class="chip" data-xynew="${H(x.k)}" aria-label="${H(x.n)} को नया सामान बनाएँ">➕ सामान</button><button type="button" class="chip ghost" data-xyhide="${H(x.k)}">${x.off?"👁 दिखाएँ":"🙈 छिपाएँ"}</button></div></li>`).join("")}</ol>
  <p class="xy-tip">जो नाम बार-बार आए उसे "➕ सामान" से असली सामान बना लें — फिर XYZ की ज़रूरत नहीं।</p>`:`<p class="xy-none">अभी कुछ नहीं — बिल में XYZ डालते ही यहाँ दिखेगा।</p>`}</div>`}
function bodyHTML(){const ln=st.idx!=null&&S.cart[st.idx]&&S.cart[st.idx].id==="xyz"?S.cart[st.idx]:null;
  const a=document.getElementById("xyAmt"),amt=a?a.value:(ln?ln.qty:(st.amt||""));
  return `<div class="xy-amt"><label for="xyAmt">कितने रुपये?</label><div class="xy-in"><i>₹</i><input id="xyAmt" inputmode="decimal" autocomplete="off" value="${H(amt)}" placeholder="0"></div>
    <div class="xy-q">${SXY.QUICK.map(v=>`<button type="button" class="chip" data-xyq="${v}">₹${v}</button>`).join("")}</div></div>
  <label class="xy-nm"><span>किस चीज़ के पैसे? <em>(ज़रूरी)</em></span><input id="xyNote" autocomplete="off" value="${H(ln?ln.note||"":st.q)}" placeholder="जैसे LOLLIPOP, थैली, पुराना हिसाब"></label>
  <div class="xy-h">⭐ अक्सर डाले जाने वाले <small>टैप = सीधा बिल में</small></div>
  <div id="xyTiles">${tilesHTML()}</div>
  <div id="xyFull">${fullHTML()}</div>`}
SXY.sheet=function(amt,idx){const sh=document.getElementById("sheet");if(!sh)return;
  if(typeof S!=="undefined"&&S.tab!=="bill"){S.tab="bill";try{showTab()}catch(e){}}
  st.idx=idx!=null?idx:null;st.q="";st.full=false;st.amt=amt||"";
  sh.innerHTML=`<div class="scrim" data-close><div class="sheet px xy-sh" role="dialog" aria-label="XYZ — लिस्ट से बाहर का सामान"><div class="grab"></div>
  <div class="sh-head"><div><h3><span class="xy-ic" aria-hidden="true">XYZ</span> लिस्ट से बाहर का सामान</h3><span class="note">जिसका भाव ऐप में नहीं — रकम और नाम लिखें</span></div><button class="x" data-close aria-label="बंद करें">✕</button></div>
  <div id="xyBody">${bodyHTML()}</div>
  <div class="xy-foot"><button type="button" class="big" data-xysave>✓ बिल में जोड़ें<span id="xyTot"></span></button></div></div></div>`;
  sh.onclick=e=>{if(e.target.matches("[data-close]")||e.target.closest(".x[data-close]")){closeSheet();return}};
  sh.oninput=e=>{if(!e.target)return;
    if(e.target.id==="xyNote"){const p=e.target.selectionStart,v=e.target.value,c=v.replace(/[a-z]/g,x=>x.toUpperCase());if(c!==v){e.target.value=c;try{e.target.setSelectionRange(p,p)}catch(x){}}
      st.q=e.target.value;const t=document.getElementById("xyTiles");if(t)t.innerHTML=tilesHTML()}
    if(e.target.id==="xyAmt")tot()};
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
  if(t.closest("[data-xysave]")){SXY.add((document.getElementById("xyAmt")||{}).value,(document.getElementById("xyNote")||{}).value);return}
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
/* शीट — रंग सिर्फ़ चरों से (उजली/अँधेरी) */
.xy-sh{--xy-ac:#6d28d9;--xy-acs:#f1eafe;--xy-tile:var(--surface,#fff);--xy-line:var(--line,#e3e5f0)}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]) .xy-sh{--xy-ac:#c4a1ff;--xy-acs:#251a3d}}
:root[data-theme="dark"] .xy-sh{--xy-ac:#c4a1ff;--xy-acs:#251a3d}
.xy-sh .sh-head h3{display:flex;align-items:center;gap:8px}.xy-sh .sh-head h3 .xy-ic{font-size:12px;padding:5px 6px 4px}
.xy-amt{border-radius:14px;background:var(--xy-acs);padding:10px 12px 10px;margin:4px 0 10px}
.xy-amt label{display:block;font-size:13px;font-weight:700;color:var(--muted,#696d86);margin-bottom:2px}
.xy-in{display:flex;align-items:center;gap:4px;border-bottom:2px solid var(--xy-ac)}
.xy-in i{font-style:normal;font:800 28px/1 "Baloo 2",system-ui;color:var(--xy-ac)}
.xy-in input{flex:1;min-width:0;border:0;outline:0;background:transparent;color:var(--ink);font:800 30px/1.2 "Baloo 2",system-ui;padding:4px 0;font-variant-numeric:tabular-nums}
.xy-in input.bad,.xy-nm input.bad{box-shadow:0 0 0 2px var(--danger,#c42f28)}
.xy-q{display:flex;gap:6px;margin-top:9px;flex-wrap:wrap}.xy-q .chip{min-height:38px;min-width:52px;justify-content:center;font-weight:800;background:var(--surface);color:var(--ink);border:1.5px solid var(--xy-line)}
.xy-nm{display:block;margin:0 0 10px}.xy-nm span{display:block;font-size:13px;font-weight:700;color:var(--muted,#696d86);margin-bottom:4px}.xy-nm em{font-style:normal;color:var(--danger,#c42f28)}
.xy-nm input{width:100%;box-sizing:border-box;min-height:46px;border-radius:12px;border:1.5px solid var(--xy-line);background:var(--bg,#f3f4fa);color:var(--ink);font:700 17px inherit;padding:0 12px}
.xy-h{display:flex;justify-content:space-between;align-items:baseline;font-weight:800;font-size:14px;margin:2px 0 6px;color:var(--ink)}.xy-h small{font-weight:600;font-size:12px;color:var(--muted)}
.xy-tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(132px,1fr));gap:6px}
.xy-tile{display:flex;flex-direction:column;align-items:stretch;gap:4px;text-align:left;min-height:58px;padding:8px 10px;border-radius:12px;border:1.5px solid var(--xy-line);background:var(--xy-tile);color:var(--ink);cursor:pointer;box-shadow:var(--shadow,0 1px 2px rgba(0,0,0,.06))}
.xy-tile b{font-size:13.5px;font-weight:800;line-height:1.2;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;word-break:break-word}
.xy-tile span{display:flex;justify-content:space-between;align-items:baseline;margin-top:auto}.xy-tile em{font-style:normal;font-weight:900;font-size:15px;color:var(--xy-ac);font-variant-numeric:tabular-nums}.xy-tile small{font-size:11px;color:var(--muted)}
.xy-tile:active{transform:scale(.97)}
.xy-none{font-size:13px;color:var(--muted);margin:4px 2px 8px;line-height:1.45}
.xy-more{width:100%;min-height:44px;margin:12px 0 4px;border-radius:12px;border:1.5px dashed var(--xy-ac);background:transparent;color:var(--xy-ac);font:800 14px inherit;cursor:pointer}
.xy-full{margin:12px 0 4px;border-radius:14px;border:1.5px solid var(--xy-line);padding:10px;background:var(--surface)}
.xy-fh{display:flex;justify-content:space-between;align-items:baseline;gap:8px;flex-wrap:wrap}.xy-fh b{font-size:15px}.xy-fh span{font-size:12.5px;color:var(--muted);font-weight:700}
.xy-fa{display:flex;gap:6px;margin:8px 0}.xy-fa .chip,.xy-ra .chip{min-height:38px;font-weight:800}
.xy-rows{list-style:none;margin:0;padding:0}.xy-rows li{display:flex;gap:8px;align-items:center;padding:8px 0;border-top:1px solid var(--xy-line)}.xy-rows li.off{opacity:.6}
.xy-rn{flex:1;min-width:0}.xy-rn b{display:block;font-size:14px;word-break:break-word}.xy-rn small{display:block;font-size:12px;color:var(--muted);line-height:1.35}
.xy-ra{display:flex;gap:5px;flex:none}.xy-ra .chip{min-height:38px;padding:0 10px;font-size:12.5px}
.xy-tip{font-size:12.5px;color:var(--muted);margin:8px 0 0}
.xy-foot{position:sticky;bottom:0;padding:10px 0 2px;background:linear-gradient(transparent,var(--surface,#fff) 30%)}
.xy-foot .big{width:100%}
`;document.head.appendChild(css);
})();
