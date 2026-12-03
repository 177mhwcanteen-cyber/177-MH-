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
SDP.SEC=[
  {k:"plate",e:"🍽️",t:"प्लेट · थाली",re:/PLATE|THALI|प्लेट|थाली/i},
  {k:"cup",e:"🥤",t:"कप · गिलास",re:/CUP|GLASS|GILAS|TUMBLER|कप|गिलास/i},
  {k:"bowl",e:"🥣",t:"कटोरी · दोना",re:/KATORI|BOWL|DONA|कटोरी|दोना/i},
  {k:"spoon",e:"🥢",t:"चम्मच · टूथपिक · स्ट्रॉ",re:/SPOON|TOOTH ?PICK|STRAW|FORK|STIRRER|चम्मच|टूथपिक|स्ट्रॉ/i},
  {k:"more",e:"🧻",t:"फॉयल · टिशू · थैली · डिब्बे",re:/./}];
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
  return `<div class="ff-t"><button type="button" class="ff-full" data-dpadd="${esc(i.id)}" aria-label="${esc(nmOf(i))} जोड़ें">
    <span class="ff-ph">${ph?`<img src="${esc(ph)}" alt="" loading="lazy" onerror="this.remove()">`:""}<i>${esc(i.emoji||"🥡")}</i></span>${n?`<em class="ff-n">${n}</em>`:""}
    <b>${esc(nmOf(i))}</b><span class="ff-p">${p>0?rsf(p):"भाव ?"}</span></button>
    ${n?`<button type="button" class="ff-dec" data-ffdec="${esc(i.id)}" aria-label="${esc(nmOf(i))} एक कम">−</button>`:""}
    ${SDP.edit?`<button type="button" class="mt-x dp-x" data-dprm="${esc(i.id)}" aria-label="डिस्पोज़ल से हटाएँ">✕</button>`:""}</div>`};
SDP.html=function(){const G=SDP.groups(),N=G.reduce((a,g)=>a+g.items.length,0);
  const nav=G.map(g=>`<button type="button" class="ff-nv" data-dpnav="${g.k}">${g.e} ${esc(g.t.split(" · ")[0])}</button>`).join("");
  let add="";if(SDP.edit){const q=SDP.eq.trim().toLowerCase(),have=new Set(SDP.list().map(i=>i.id));
    const R=q?((typeof S!=="undefined"&&S.items)||[]).filter(i=>i.active!==false&&!i.virtual&&!have.has(i.id)&&i.sub!=="tob"&&(String(i.name).toLowerCase().includes(q)||String(i.hi||"").includes(SDP.eq.trim())||String(i.alias||"").toLowerCase().includes(q))).slice(0,12):[];
    add=`<div class="mt-add"><input class="inp" id="dpQ" value="${esc(SDP.eq)}" placeholder="🔍 दुकान का कोई भी सामान खोजें → ＋ से डिस्पोज़ल में" autocomplete="off">
      ${R.map(i=>`<button type="button" class="mt-r" data-dpput="${esc(i.id)}">＋ ${esc(i.name)} <small>${rsf(price(i))}</small></button>`).join("")}${q&&!R.length?`<p class="note">नहीं मिला — पहले सामान ऐप में जुड़े</p>`:""}</div>`}
  const secs=G.map(g=>{const sel=g.items.reduce((a,i)=>a+inCart(i.id),0);
    return `<section class="ff-sec" id="dps-${g.k}"><h4><span aria-hidden="true">${g.e}</span>${esc(g.t)}<small>${g.items.length} चीज़ें${sel?` · बिल में ${sel}`:""}</small></h4><div class="ff-grid">${g.items.map(SDP.tile).join("")}</div></section>`}).join("");
  return `<div class="dp-top"><span>🥡 ${N} चीज़ें · टैप = जोड़ें · − = कम</span>${typeof S!=="undefined"&&S.isOwner?`<button type="button" class="chip" data-dpedit aria-pressed="${SDP.edit}">${SDP.edit?"✓ हो गया":"＋ जोड़ें / ✕ हटाएँ"}</button>`:""}</div>
    ${add}${N?`<nav class="ff-nav" aria-label="डिस्पोज़ल के हिस्से">${nav}</nav>${secs}`:`<p class="note">अभी कोई डिस्पोज़ल सामान नहीं — ✏️ से जोड़ें</p>`}`};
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
html .dp-sh .dp-top{display:flex;align-items:center;gap:8px;justify-content:space-between;padding:6px 10px;border-radius:10px;background:linear-gradient(135deg,#0f766e,#134e4a);color:#ccfbf1;font-size:12.5px;font-weight:800}
html .dp-sh .dp-top .chip{background:#ccfbf1;color:#134e4a}
html .dp-sh .ff-t .dp-x{position:absolute;right:3px;top:3px;z-index:5}
`;document.head.appendChild(st);
})();
