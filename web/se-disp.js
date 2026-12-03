/* 🥡 डिस्पोज़ल काउंटर (03-12-2026, विक्रम जी) — window.SDP
   "मिठाई के ठीक नीचे डिस्पोज़ल का बटन… अंदर प्लेट ऊपर, फिर कप, फिर कटोरी, टूथपिक… स्टोर की सारी चीज़ें… फास्ट फूड जैसा कम-ज़्यादा।"
   • बटन #dpBtn = बिल-टैब/ग्राहक वाली पंक्ति के दाएँ कोने में (🍬 मिठाई के ठीक नीचे)।
   • सामान अपने-आप: sub "disposal" + घरेलू (home) में टूथपिक/थैली/फॉयल/टिशू/स्ट्रॉ; मालिक ✏️ से कोई भी सामान जोड़/हटा सके
     (settings.disp = जोड़े, settings.dispOff = हटाए)। हिस्से SDP.SEC (नाम से): प्लेट → कप·गिलास → कटोरी·दोना → चम्मच·टूथपिक → फॉयल·टिशू·थैली।
   • रूप/बटन फास्ट फूड शीट वाले (ff-sh, ff-full, ff-dec, #ffFoot = SFF.footHTML) — टाइल पर −, नीचे हिस्सों में −/+/✕ + बिल बनाएँ।
   ब्योरा docs/डिस्पोज़ल-काउंटर-और-बिल-सुधार-प्रॉम्प्ट-03-12.txt · जाँच tests/fast.py */
(function(){
"use strict";
const SDP=window.SDP={};
const it=id=>(typeof S!=="undefined"&&S.items||[]).find(i=>i.id===id);
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const rsf=n=>"₹"+(Math.round((+n||0)*100)/100).toLocaleString("en-IN");
const price=i=>{try{return typeof priceOf==="function"?priceOf(i):(+i.sale||0)}catch(e){return +i.sale||0}};
const inCart=id=>((typeof S!=="undefined"&&S.cart)||[]).filter(l=>l.id===id).reduce((a,l)=>a+(+l.qty||0),0);
SDP.SEC=[ /* ac = हिस्से का रंग (03-12 रात: हर हिस्सा अपने रंग में, अँधेरे/उजले दोनों थीम में साफ़) */
  {k:"plate",e:"🍽️",t:"प्लेट · थाली",ac:"#f59e0b",re:/PLATE|THALI|प्लेट|थाली/i},
  {k:"cup",e:"🥤",t:"कप · गिलास",ac:"#0ea5e9",re:/CUP|GLASS|GILAS|TUMBLER|कप|गिलास/i},
  {k:"bowl",e:"🥣",t:"कटोरी · दोना",ac:"#8b5cf6",re:/KATORI|BOWL|DONA|कटोरी|दोना/i},
  {k:"spoon",e:"🥢",t:"चम्मच · टूथपिक · स्ट्रॉ",ac:"#f43f5e",re:/SPOON|TOOTH ?PICK|STRAW|FORK|STIRRER|चम्मच|टूथपिक|स्ट्रॉ/i},
  {k:"more",e:"🧻",t:"फॉयल · टिशू · थैली · डिब्बे",ac:"#14b8a6",re:/./}];
const HOME_RE=/TOOTH ?PICK|GARBAGE|FOIL|STRAW|NAPKIN|TISSUE|PAPER (CUP|PLATE|GLASS)|BUTTER PAPER|ZIP ?LOCK|CLING|DISPOSABLE (PLATE|GLASS|CUP|BOWL|SPOON)/i;
const cfg=()=>{try{return (typeof S!=="undefined"&&S.settings)||{}}catch(e){return {}}};
SDP.auto=i=>{if(!i||i.active===false||i.virtual||i.sx)return false;if(i.sub==="tob"||i.secret)return false;
  if(i.sub==="disposal")return true;if((i.sub==="home"||i.sub==="clean"||!i.sub)&&HOME_RE.test(String(i.name||"")))return true;return false};
SDP.list=function(){const C=cfg(),add=new Set(Array.isArray(C.disp)?C.disp:[]),off=new Set(Array.isArray(C.dispOff)?C.dispOff:[]);
  return ((typeof S!=="undefined"&&S.items)||[]).filter(i=>!off.has(i.id)&&(add.has(i.id)&&i.active!==false||SDP.auto(i)))};
SDP.secOf=i=>{const n=String(i.name||"")+" "+String(i.hi||"");return (SDP.SEC.find(s=>s.re.test(n))||SDP.SEC[SDP.SEC.length-1]).k};
SDP.groups=function(){const t7=(typeof S!=="undefined"&&S.top7)||{},G={};SDP.list().forEach(i=>{(G[SDP.secOf(i)]=G[SDP.secOf(i)]||[]).push(i)});
  return SDP.SEC.filter(s=>G[s.k]).map(s=>({...s,items:G[s.k].sort((a,b)=>((t7[b.id]||0)-(t7[a.id]||0))||String(a.name).localeCompare(String(b.name)))}))};
SDP.edit=false;SDP.eq="";
const nmOf=i=>String(i.short||i.name||"").replace(/^DISPOSABLE\s+/i,"");
SDP.tile=function(i){const ph=window.SE&&SE.photoSrc?SE.photoSrc(i):"",n=inCart(i.id),p=price(i);
  return `<div class="ff-t dp-t${n?" on":""}"><button type="button" class="ff-full dp-b" data-dpadd="${esc(i.id)}" aria-label="${esc(nmOf(i))} जोड़ें">
    <span class="ff-ph dp-ph">${ph?`<img class="dp-bl" src="${esc(ph)}" alt="" aria-hidden="true" loading="lazy" decoding="async" onerror="this.remove()"><img class="dp-im" src="${esc(ph)}" alt="" loading="lazy" decoding="async" onerror="this.remove()">`:""}<i aria-hidden="true">${esc(i.emoji||"🥡")}</i></span>${n?`<em class="ff-n">${n}</em>`:""}
    <b>${esc(nmOf(i))}</b><span class="dp-pr">${p>0?rsf(p):"भाव ?"}<i aria-hidden="true">+</i></span></button>
    ${n?`<button type="button" class="ff-dec" data-ffdec="${esc(i.id)}" aria-label="${esc(nmOf(i))} एक कम">−</button>`:""}
    ${SDP.edit?`<button type="button" class="mt-x dp-x" data-dprm="${esc(i.id)}" aria-label="डिस्पोज़ल से हटाएँ">✕</button>`:""}</div>`};
SDP.html=function(){const G=SDP.groups(),N=G.reduce((a,g)=>a+g.items.length,0),ids=new Set(SDP.list().map(i=>i.id));
  const C=((typeof S!=="undefined"&&S.cart)||[]).filter(l=>ids.has(l.id)),selN=C.reduce((a,l)=>a+(+l.qty||0),0),selA=C.reduce((a,l)=>a+(+l.amt||0),0);
  const nav=G.map(g=>{const sel=g.items.reduce((a,i)=>a+inCart(i.id),0);return `<button type="button" class="ff-nv dp-c${sel?" on":""}" style="--ac:${g.ac}" data-dpnav="${g.k}"><span aria-hidden="true">${g.e}</span>${esc(g.t.split(" · ")[0])}<em>${sel||g.items.length}</em></button>`}).join("");
  let add="";if(SDP.edit){const q=SDP.eq.trim().toLowerCase(),have=ids;
    const R=q?((typeof S!=="undefined"&&S.items)||[]).filter(i=>i.active!==false&&!i.virtual&&!have.has(i.id)&&i.sub!=="tob"&&(String(i.name).toLowerCase().includes(q)||String(i.hi||"").includes(SDP.eq.trim())||String(i.alias||"").toLowerCase().includes(q))).slice(0,12):[];
    add=`<div class="mt-add dp-add"><input class="inp" id="dpQ" value="${esc(SDP.eq)}" placeholder="🔍 दुकान का कोई भी सामान खोजें → ＋ से डिस्पोज़ल में" autocomplete="off">
      ${R.map(i=>`<button type="button" class="mt-r" data-dpput="${esc(i.id)}">＋ ${esc(i.name)} <small>${rsf(price(i))}</small></button>`).join("")}${q&&!R.length?`<p class="note">नहीं मिला — पहले सामान ऐप में जुड़े</p>`:""}</div>`}
  const secs=G.map(g=>{const sel=g.items.reduce((a,i)=>a+inCart(i.id),0);
    return `<section class="ff-sec dp-s" id="dps-${g.k}" style="--ac:${g.ac}"><h4 class="dp-h"><i aria-hidden="true">${g.e}</i><span>${esc(g.t)}</span><small>${sel?`✓ ${sel} बिल में`:`${g.items.length} चीज़ें`}</small></h4><div class="ff-grid dp-grid">${g.items.map(SDP.tile).join("")}</div></section>`}).join("");
  return `<div class="dp-top"><span>${selN?`🧾 बिल में <b>${selN}</b> · <b>${rsf(selA)}</b>`:`<b>${N}</b> चीज़ें · टैप = ＋1 · − = कम`}</span>${typeof S!=="undefined"&&S.isOwner?`<button type="button" class="chip" data-dpedit aria-pressed="${SDP.edit}">${SDP.edit?"✓ हो गया":"✏️ जोड़ें/हटाएँ"}</button>`:""}</div>
    ${add}${N?`<nav class="ff-nav dp-nav" aria-label="डिस्पोज़ल के हिस्से">${nav}</nav>${secs}`:`<p class="note">अभी कोई डिस्पोज़ल सामान नहीं — ✏️ से जोड़ें</p>`}`};
SDP.redraw=function(){const b=document.getElementById("dpBody");if(!b)return;b.innerHTML=SDP.html();const f=document.getElementById("ffFoot");if(f&&window.SFF&&SFF.footHTML)f.innerHTML=SFF.footHTML()};
SDP.sheet=function(){const sh=document.getElementById("sheet");if(!sh)return;if(typeof S!=="undefined"&&S.tab!=="bill"){S.tab="bill";try{showTab()}catch(e){}}
  sh.innerHTML=`<div class="scrim" data-close><div class="sheet px ff-sh dp-sh" role="dialog" aria-label="डिस्पोज़ल"><div class="grab"></div>
  <div class="sh-head"><h3>🥡 डिस्पोज़ल</h3><button class="x" data-close aria-label="बंद करें">✕</button></div><div id="dpBody">${SDP.html()}</div><div id="ffFoot" class="ff-foot">${window.SFF&&SFF.footHTML?SFF.footHTML():""}</div></div></div>`;
  sh.onclick=e=>{if(e.target.matches("[data-close]")||e.target.closest(".x[data-close]")){closeSheet();return}};
  sh.oninput=e=>{if(e.target&&e.target.id==="dpQ"){SDP.eq=e.target.value;const pos=e.target.selectionStart;SDP.redraw();const q=document.getElementById("dpQ");if(q){q.focus();try{q.setSelectionRange(pos,pos)}catch(x){}}}}};
const save=(patch)=>{try{saveSetting(patch)}catch(e){}if(typeof S!=="undefined"){S.settings={...(S.settings||{}),...patch}}};
document.addEventListener("click",e=>{const t=e.target;if(!(t instanceof Element))return;let b;
  if(t.closest("#dpBtn")){SDP.sheet();return}
  if(!t.closest(".dp-sh"))return;
  if((b=t.closest("[data-dpadd]"))){const i=it(b.dataset.dpadd);if(!i)return;if(!(price(i)>0)){toast&&toast("इसका भाव ₹0 है — ✏️ भाव बदलें से भाव डालें");return}
    if(typeof isPc==="function"&&!isPc(i.unit)){try{openQty(i)}catch(x){}return}try{quickAdd(i,1)}catch(x){}SDP.redraw();return}
  if((b=t.closest("[data-dpnav]"))){const el=document.getElementById("dps-"+b.dataset.dpnav);if(el)el.scrollIntoView({block:"start",behavior:"smooth"});return}
  if(t.closest("[data-dpedit]")&&S.isOwner){SDP.edit=!SDP.edit;SDP.eq="";SDP.redraw();return}
  if((b=t.closest("[data-dpput]"))&&S.isOwner){const id=b.dataset.dpput,C=cfg();save({disp:[...new Set([...(C.disp||[]),id])],dispOff:(C.dispOff||[]).filter(x=>x!==id)});SDP.redraw();return}
  if((b=t.closest("[data-dprm]"))&&S.isOwner){const id=b.dataset.dprm,C=cfg();save({disp:(C.disp||[]).filter(x=>x!==id),dispOff:[...new Set([...(C.dispOff||[]),id])]});SDP.redraw();return}
},true);
/* 🥡 बटन — बिल-टैब/ग्राहक वाली पंक्ति के दाएँ कोने में, 🍬 मिठाई के ठीक नीचे */
function mount(){const bt=document.getElementById("btabs");if(!bt||document.getElementById("dpBtn"))return;const b=document.createElement("button");b.type="button";b.id="dpBtn";b.className="dpbtn";
  b.setAttribute("aria-label","डिस्पोज़ल — प्लेट, कप, कटोरी, टूथपिक");b.innerHTML=`<span aria-hidden="true">🥡</span><small>डिस्पोज़ल</small>`;bt.appendChild(b)}
mount();setTimeout(mount,1500);
const st=document.createElement("style");st.textContent=`
#btabs #dpBtn{flex:none;width:52px;align-self:stretch;min-height:44px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0;border:0;border-radius:12px;cursor:pointer;
  background:linear-gradient(160deg,#0d9488,#0f766e);color:#fff;box-shadow:0 4px 12px rgba(13,148,136,.35);padding:2px 0;margin-left:auto}
#btabs #dpBtn span{font-size:20px;line-height:1.05}#btabs #dpBtn small{font-size:9.5px;font-weight:800;letter-spacing:.01em}
#btabs #dpBtn:active{transform:scale(.95)}
/* 🎨 03-12 रात (विक्रम जी: "सब कुछ वाइट… फोटो साफ़ नहीं… हर छोटी जगह का सही इस्तेमाल") — डिस्पोज़ल का अपना रूप।
   ब्योरा docs/डिस्पोज़ल-डिज़ाइन-प्रॉम्प्ट-03-12.txt। सब रंग चरों (--dp-*) से — उजले/अँधेरे फोन दोनों में पढ़ने लायक;
   हर हिस्से का रंग --ac (SDP.SEC), लिखाई का रंग color-mix से अपने-आप (उजले में गहरा, अँधेरे में हल्का)। */
.dp-sh{--dp-bg:#f2f4f7;--dp-card:#ffffff;--dp-ink:#0f172a;--dp-mut:#64748b;--dp-line:#e2e8f0;--dp-sh:0 1px 3px rgba(15,23,42,.08)}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]) .dp-sh{--dp-bg:#101214;--dp-card:#1c2024;--dp-ink:#eef2f6;--dp-mut:#a3adb9;--dp-line:#2d3339;--dp-sh:0 1px 3px rgba(0,0,0,.5)}}
:root[data-theme="dark"] .dp-sh{--dp-bg:#101214;--dp-card:#1c2024;--dp-ink:#eef2f6;--dp-mut:#a3adb9;--dp-line:#2d3339;--dp-sh:0 1px 3px rgba(0,0,0,.5)}
html body .dp-sh{background:var(--dp-bg);color:var(--dp-ink)}
html body .dp-sh .sh-head h3{color:var(--dp-ink)}
html body .dp-sh .dp-s,html body .dp-sh .dp-c{--act:color-mix(in srgb,var(--ac) 62%,var(--dp-ink))}
/* ऊपर की पतली पट्टी: बिल में कितने/कितने ₹ + मालिक का ✏️ */
html body .dp-sh .dp-top{display:flex;align-items:center;gap:8px;justify-content:space-between;min-height:34px;padding:4px 6px 4px 10px;border-radius:10px;background:linear-gradient(135deg,#0f766e,#115e59);color:#e6fffb;font-size:12.5px;font-weight:700}
html body .dp-sh .dp-top b{color:#fff;font-weight:900}
html body .dp-sh .dp-top .chip{min-height:28px;padding:3px 10px;border:0;background:rgba(255,255,255,.92);color:#115e59;font-size:12px;font-weight:800}
/* हिस्सों की चिप — अपने रंग में, गिनती के गोले के साथ; पट्टी शीट के रंग की (सफ़ेद पट्टी नहीं) */
html body .dp-sh .dp-nav{top:-8px;background:var(--dp-bg);padding:12px 2px 6px;margin:2px -2px 0;gap:5px;box-shadow:0 6px 8px -8px rgba(0,0,0,.35)}
html body .dp-sh .dp-c{display:inline-flex;align-items:center;gap:4px;min-height:32px;padding:3px 5px 3px 9px;border:1.5px solid color-mix(in srgb,var(--ac) 55%,transparent);background:color-mix(in srgb,var(--ac) 14%,var(--dp-card));color:var(--act);font-size:12.5px;font-weight:800;box-shadow:none}
html body .dp-sh .dp-c em{font-style:normal;min-width:20px;height:20px;padding:0 5px;border-radius:99px;background:color-mix(in srgb,var(--ac) 28%,var(--dp-card));color:var(--act);font-size:11px;line-height:20px;text-align:center}
html body .dp-sh .dp-c.on{background:var(--ac);border-color:var(--ac);color:#fff}html body .dp-sh .dp-c.on em{background:#fff;color:#0f172a}
/* हिस्से का सिर — रंगीन पट्टी, सफ़ेद लिखाई (किसी भी थीम में दिखे) */
html body .dp-sh .dp-s{margin-top:10px;scroll-margin-top:48px}
html body .dp-sh .dp-h{display:flex;align-items:center;gap:7px;margin:0 0 6px;padding:4px 8px 4px 4px;min-height:32px;border:0;border-radius:10px;background:linear-gradient(135deg,var(--ac),color-mix(in srgb,var(--ac) 70%,#000));color:#fff;font-size:14px;font-weight:800;box-shadow:0 2px 6px color-mix(in srgb,var(--ac) 35%,transparent)}
html body .dp-sh .dp-h i{font-style:normal;width:26px;height:26px;border-radius:8px;display:grid;place-items:center;background:rgba(255,255,255,.25);font-size:16px}
html body .dp-sh .dp-h span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;text-shadow:0 1px 1px rgba(0,0,0,.2)}
html body .dp-sh .dp-h small{flex:none;margin:0;padding:2px 8px;border-radius:99px;background:rgba(0,0,0,.22);color:#fff;font-size:11px;font-weight:800;opacity:1}
/* टाइल: फोटो की सफ़ेद खिड़की (पूरा पैकेट दिखे, कटे नहीं), नाम 2 लाइन, नीचे भाव + रंगीन "+" */
html body .dp-sh .dp-grid{grid-template-columns:repeat(auto-fill,minmax(min(100%,100px),1fr));gap:6px}
html body .dp-sh .dp-b{border:1px solid var(--dp-line);border-top:3px solid var(--ac);border-radius:12px;background:var(--dp-card);box-shadow:var(--dp-sh);padding:0 0 5px;color:var(--dp-ink)}
html body .dp-sh .dp-ph{height:92px;background:#fff;border-bottom:1px solid var(--dp-line);isolation:isolate}
/* फोटो: पीछे उसी फोटो की धुंधली भराई (खाली सफ़ेद किनारे नहीं), आगे पूरी साफ़ फोटो — पैकेट कटे नहीं */
html body .dp-sh .dp-b .dp-bl{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;transform:scale(1.6);filter:blur(12px) saturate(1.4) brightness(.97);opacity:.95;z-index:0}
html body .dp-sh .dp-b .dp-im{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;padding:3px;z-index:1;background:transparent;filter:contrast(1.07) saturate(1.12) drop-shadow(0 2px 4px rgba(0,0,0,.28))}
html body .dp-sh .dp-b i{height:92px;font-size:34px;background:color-mix(in srgb,var(--ac) 12%,#fff)}
html body .dp-sh .dp-b b{color:var(--dp-ink);font-size:11px;font-weight:800;line-height:1.18;margin-top:4px;padding:0 5px;text-transform:uppercase;letter-spacing:.15px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;min-height:2.36em}
html body .dp-sh .dp-pr{display:flex;align-items:center;justify-content:space-between;gap:4px;margin:4px 5px 0 7px;font-weight:900;font-size:13.5px;color:var(--act)}
html body .dp-sh .dp-pr i{font-style:normal;width:22px;height:22px;border-radius:50%;background:var(--ac);color:#fff;font-size:17px;line-height:22px;text-align:center;font-weight:800;box-shadow:0 1px 3px rgba(0,0,0,.25)}
html body .dp-sh .dp-t.on .dp-b{border-color:var(--ac);border-top-width:3px;box-shadow:0 0 0 2px color-mix(in srgb,var(--ac) 40%,transparent)}
html body .dp-sh .dp-t .ff-n{background:#16a34a;border:2px solid #fff;min-width:26px;height:26px;font-size:13px}
html body .dp-sh .dp-b:active{transform:scale(.97)}
html body .dp-sh .ff-t .dp-x{position:absolute;right:3px;top:3px;left:auto;z-index:5}html body .dp-sh .ff-t:has(.dp-x) .ff-n{display:none}
html body .dp-sh .dp-add .mt-r{background:var(--dp-card);border-color:#14b8a6;color:var(--dp-ink)}html body .dp-sh .dp-add .mt-r small{color:var(--dp-mut)}
/* नीचे की पट्टी — शीट के रंग में; बिल खाली हो तो पूरी छिपी (खाली धूसर बटन जगह न घेरे) */
html body .dp-sh #ffFoot{bottom:calc(-18px - env(safe-area-inset-bottom,0px));padding-bottom:calc(8px + 18px + env(safe-area-inset-bottom,0px));background:var(--dp-card);border-top:1px solid var(--dp-line);box-shadow:0 -8px 16px rgba(0,0,0,.18)}
html body .dp-sh #ffFoot:not(:has(.ffc-r)){display:none}
html body .dp-sh .ffc-g{background:var(--dp-card);border-color:var(--dp-line)}
html body .dp-sh .ffc-g{--sc:#64748b}html body .dp-sh .ffc-g .ffc-h{background:color-mix(in srgb,var(--sc) 16%,var(--dp-card));color:color-mix(in srgb,var(--sc) 60%,var(--dp-ink))}html body .dp-sh .ffc-h small{color:var(--dp-mut)}
html body .dp-sh .ffc-shop{--sc:#ea580c}html body .dp-sh .ffc-sabzi{--sc:#16a34a}html body .dp-sh .ffc-mithai{--sc:#c026d3}html body .dp-sh .ffc-other{--sc:#0d9488}html body .dp-sh .ffc-ff{--sc:#2563eb}
html body .dp-sh .ffc-r{border-top-color:var(--dp-line)}html body .dp-sh .ffc-r b,html body .dp-sh .ffc-a,html body .dp-sh .ffc-q em{color:var(--dp-ink)}html body .dp-sh .ffc-w{color:var(--dp-mut)}
html body .dp-sh .ffc-i{background:#fff}html body .dp-sh .ffc-q{border-color:var(--dp-line)}
html body .dp-sh .ffc-q button{background:color-mix(in srgb,var(--dp-ink) 6%,var(--dp-card));color:color-mix(in srgb,#2563eb 70%,var(--dp-ink))}html body .dp-sh .ffc-q button:first-child{color:#ef4444}
`;document.head.appendChild(st);
})();
