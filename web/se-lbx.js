/* 🏷️ बारकोड-मोड सुधार + "और सामान" डिब्बा + उड़ान (09-12-2026, विक्रम जी) — window.SLX
   • बिलिंग + बारकोड मोड: किलो वाला सामान दबाओ तो वज़न-पॉपअप नहीं, सीधा लेबल-लिस्ट (openQty पर परत)
   • SLX.fly: दबाई टाइल की फोटो उड़कर ऊपर लेबल-पट्टी/ट्रे में (SL.tap / SLX.add पर)
   • ⚡🍬 शीट में सबसे नीचे "🏷️ टैग/लेबल छापें" डिब्बा: टैग वाले सामान + 🔍 और सामान → लेबल-लिस्ट
   ब्योरा docs/लेबल-मोड-टैग-सामान-और-छपाई-प्रॉम्प्ट-09-12.txt; जाँच tests/lbx.py */
(function(){
if(window.SLX)return;
const SLX=window.SLX={q:""};
const H=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const RS=x=>"₹"+(Math.round((+x||0)*100)/100).toLocaleString("en-IN");
const nm=it=>(window.SE&&SE.capNm)?SE.capNm(it.short||it.name):(it.short||it.name);
let src=null;document.addEventListener("pointerdown",e=>{src=e.target instanceof Element?e.target:null},true);

/* ── उड़ान ── */
SLX.fly=function(el,it,n){try{
  if(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches)return;
  const tg=document.querySelector("#lblbar:not([hidden])")||document.querySelector("#ltray")||document.querySelector('[data-tab="label"]');
  const card=el&&el.closest?el.closest("[data-item],[data-mtadd],[data-ffadd],[data-dpadd],[data-lxadd],.card,.ff-card")||el:null;
  if(!card||!tg)return;const a=card.getBoundingClientRect(),b=tg.getBoundingClientRect();if(!a.width)return;
  const img=card.querySelector("img"),d=document.createElement("div");d.className="lx-fly";
  d.innerHTML=img&&img.src?`<img src="${H(img.currentSrc||img.src)}" alt="">`:`<span>🏷️</span>`;
  const S0=56,x0=a.left+a.width/2-S0/2,y0=a.top+Math.min(a.height,120)/2-S0/2,x1=b.left+b.width/2-S0/2,y1=b.top+b.height/2-S0/2;
  d.style.left=x0+"px";d.style.top=y0+"px";document.body.appendChild(d);
  const mx=(x1-x0)/2,my=Math.min(y0,y1)-90-y0;
  const an=d.animate([{transform:"translate(0,0) scale(1)",opacity:1},{transform:`translate(${mx}px,${my}px) scale(.9)`,opacity:1,offset:.45},{transform:`translate(${x1-x0}px,${y1-y0}px) scale(.35)`,opacity:.2}],{duration:650,easing:"cubic-bezier(.3,.7,.4,1)"});
  an.onfinish=()=>{d.remove();tg.classList.remove("lx-hit");void tg.offsetWidth;tg.classList.add("lx-hit");
    const p=document.createElement("b");p.className="lx-plus";p.textContent="+"+(n||1)+" 🏷️";const r=tg.getBoundingClientRect();p.style.left=(r.left+r.width/2)+"px";p.style.top=(r.top)+"px";document.body.appendChild(p);setTimeout(()=>p.remove(),900)};
  SLX._flown=(SLX._flown||0)+1}catch(e){}};

/* ── बारकोड मोड में किलो वाला: वज़न-पॉपअप नहीं ── */
const wrapQ=()=>{if(typeof openQty!=="function"||openQty._lx)return;const _o=openQty;
  openQty=function(it,idx){if(idx==null&&it&&typeof S!=="undefined"&&S.tab==="bill"&&S.lblMode&&window.SL&&SL.tap){SL.tap(it,1);return}return _o.apply(this,arguments)};openQty._lx=1};
const wrapT=()=>{if(!window.SL||!SL.tap||SL.tap._lx)return;const _t=SL.tap;
  SL.tap=function(it,n){const before=window.SL&&SL.count?SL.count():0;const r=_t.apply(this,arguments);try{const add=(SL.count?SL.count():0)-before;if(add>0)SLX.fly(src,it,add)}catch(e){}return r};SL.tap._lx=1};
wrapQ();wrapT();
if(document.readyState!=="complete")window.addEventListener("load",()=>{wrapQ();wrapT()});setTimeout(()=>{wrapQ();wrapT()},1200);

/* ── ⚡🍬 शीट का नीचे वाला डिब्बा ── */
const isTagIt=it=>!!it&&!it.virtual&&it.active!==false&&+it.tag===1;
SLX.tagItems=()=>(typeof S!=="undefined"&&S.items||[]).filter(isTagIt).sort((a,b)=>String(a.code||"9").localeCompare(String(b.code||"9")));
SLX.find=function(q){q=String(q||"").trim().toLowerCase();if(q.length<2)return [];
  const L=(S.items||[]).filter(i=>!i.virtual&&i.active!==false&&((i.name||"")+" "+(i.short||"")+" "+(i.hi||"")+" "+(i.alias||"")+" "+(i.code||"")+" "+(i.barcode||"")).toLowerCase().includes(q)).slice(0,12);return window.SKO?SKO.or(L,q,i=>!i.virtual):L};
const pic=it=>{try{const u=window.SE&&SE.photoSrc?SE.photoSrc(it):"";if(u)return `<img src="${H(u)}" alt="" loading="lazy">`}catch(e){}return `<span class="lx-em">${it.emoji||"🏷️"}</span>`};
const chip=(it,n)=>`<button type="button" class="lx-c" data-lxadd="${H(it.id)}" aria-label="${H(nm(it))} — लेबल-लिस्ट में जोड़ें">${pic(it)}<span class="lx-t"><b>${H(nm(it))}</b><small>${RS(it.sale)}${it.code?` · कोड ${H(it.code)}`:""} · ${(window.SMT&&SMT.auto&&SMT.auto(it))||!it.barcode?"🏷️ टैग":"▮▮ बारकोड"}</small></span>${n?`<em>${n}</em>`:""}</button>`;
const qn=id=>{try{const L=JSON.parse(localStorage.getItem("se_lq")||"[]");const r=(L||[]).find(x=>x.id===id);return r?+r.n||0:0}catch(e){return 0}};
SLX.boxHTML=function(){const T=SLX.tagItems(),F=SLX.find(SLX.q),n=window.SL&&SL.count?SL.count():0;
  return `<section class="lx-box" id="lxBox" aria-label="टैग और लेबल छापें"><div class="lx-h"><b>🏷️ टैग / लेबल छापें</b><small>टैप = लेबल-लिस्ट में · बिना बारकोड = कोड वाला टैग</small></div>
  ${T.length?`<div class="lx-row">${T.map(i=>chip(i,qn(i.id))).join("")}</div>`:`<p class="note">टैग वाले सामान अभी नहीं — खेप आने पर यहाँ दिखेंगे</p>`}
  <label class="lx-q"><span>🔍</span><input id="lxQ" autocomplete="off" placeholder="और सामान खोजें — नाम / कोड / बारकोड" value="${H(SLX.q)}"></label>
  <div id="lxF">${F.length?`<div class="lx-row lx-fr">${F.map(i=>chip(i,qn(i.id))).join("")}</div>`:(SLX.q.trim().length>1?`<p class="note">"${H(SLX.q)}" से कोई सामान नहीं मिला</p>`:"")}</div>
  <button type="button" class="big lx-go" data-lxopen ${n?"":"disabled"}>🖨️ लेबल-लिस्ट खोलें${n?` · ${n} लेबल`:""}</button></section>`};
SLX.redraw=function(){const b=document.getElementById("lxBox");if(b)b.outerHTML=SLX.boxHTML()};
const wrapM=()=>{if(!window.SFF||!SFF.moreHTML||SFF.moreHTML._lx)return;const _m=SFF.moreHTML;SFF.moreHTML=function(){return SLX.boxHTML()+_m.apply(this,arguments)};SFF.moreHTML._lx=1;
  const m=document.getElementById("ffMore");if(m&&!document.getElementById("lxBox"))m.insertAdjacentHTML("afterbegin",SLX.boxHTML())};
wrapM();setTimeout(wrapM,800);
SLX.add=function(id,el){const it=typeof item==="function"?item(id):null;if(!it||!window.SL)return;
  if(SL.okIt&&!SL.okIt(it)){try{SL.sxWhy(it)}catch(e){}return}
  SL.add(it.id,1);try{if(navigator.vibrate)navigator.vibrate(20)}catch(e){}SLX.fly(el,it,1);try{SL.syncBar(1);SL.marks()}catch(e){}SLX.redraw();
  try{toast("🏷️ "+nm(it)+" — लेबल-लिस्ट में ("+SL.count()+")")}catch(e){}};
document.addEventListener("click",e=>{const t=e.target;if(!(t instanceof Element))return;let b;
  if((b=t.closest("[data-lxadd]"))){e.stopPropagation();SLX.add(b.dataset.lxadd,b);return}
  if(t.closest("[data-lxopen]")){try{closeSheet()}catch(x){}S.tab="label";try{showTab()}catch(x){}return}},true);
document.addEventListener("input",e=>{if(e.target&&e.target.id==="lxQ"){SLX.q=e.target.value;const f=document.getElementById("lxF");if(!f)return;
  const F=SLX.find(SLX.q);f.innerHTML=F.length?`<div class="lx-row lx-fr">${F.map(i=>chip(i,qn(i.id))).join("")}</div>`:(SLX.q.trim().length>1?`<p class="note">"${H(SLX.q)}" से कोई सामान नहीं मिला</p>`:"")}},true);

const css=document.createElement("style");css.textContent=`
.lx-fly{position:fixed;z-index:99999;width:56px;height:56px;border-radius:50%;overflow:hidden;pointer-events:none;background:#fff;border:3px solid var(--saff,#f97316);box-shadow:0 8px 22px rgba(0,0,0,.3);display:grid;place-items:center}
.lx-fly img{width:100%;height:100%;object-fit:cover}.lx-fly span{font-size:28px}
.lx-hit{animation:lxHit .45s ease}@keyframes lxHit{0%{transform:scale(1)}40%{transform:scale(1.06)}100%{transform:scale(1)}}
.lx-plus{position:fixed;z-index:99999;transform:translate(-50%,-10px);pointer-events:none;font:900 16px system-ui;color:#fff;background:var(--saff,#f97316);padding:3px 10px;border-radius:99px;box-shadow:0 4px 12px rgba(0,0,0,.25);animation:lxUp .9s ease forwards}
@keyframes lxUp{from{opacity:0;margin-top:6px}20%{opacity:1}to{opacity:0;margin-top:-26px}}
@media (prefers-reduced-motion:reduce){.lx-hit,.lx-plus{animation:none}}
.lx-box{margin:12px 0 10px;padding:12px;border-radius:16px;border:1.5px solid var(--line,#e3e5f0);background:var(--surface,#fff)}
.lx-h{display:flex;flex-direction:column;gap:2px;margin-bottom:8px}.lx-h b{font-size:16px;font-weight:900;color:var(--ink)}.lx-h small{font-size:12.5px;color:var(--muted)}
.lx-row{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px}
.lx-c{position:relative;display:flex;align-items:center;gap:8px;min-height:52px;padding:5px 8px 5px 5px;border-radius:12px;border:1.5px solid var(--line,#e3e5f0);background:var(--bg,#f6f7fb);color:var(--ink);text-align:left;cursor:pointer}
.lx-c img,.lx-c .lx-em{flex:none;width:42px;height:42px;border-radius:9px;object-fit:cover;background:var(--surface);display:grid;place-items:center;font-size:22px}
.lx-t{min-width:0;display:flex;flex-direction:column}.lx-t b{font-size:12.5px;font-weight:800;line-height:1.2;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}.lx-t small{font-size:11px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lx-c em{position:absolute;top:-6px;right:-4px;font-style:normal;min-width:22px;height:22px;padding:0 5px;border-radius:99px;background:var(--saff,#f97316);color:#fff;font:900 12px/22px system-ui;text-align:center}
.lx-c:active{transform:scale(.97)}
.lx-q{display:flex;align-items:center;gap:6px;margin:10px 0 6px;padding:0 10px;min-height:44px;border-radius:12px;border:1.5px solid var(--line);background:var(--bg,#f6f7fb)}
.lx-q input{flex:1;min-width:0;border:0;outline:0;background:transparent;color:var(--ink);font:600 15px inherit}
.lx-fr{margin-bottom:6px}.lx-go{width:100%;margin-top:8px}
`;document.head.appendChild(css);
})();
