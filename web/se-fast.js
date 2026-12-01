/* ⚡ 177 MH — फास्ट फूड (01-12-2026, विक्रम जी) — window.SFF
   "बाहर से कोई आए तो इंतज़ार न करे — टक से क्लिक, बिल, नीचे टोकन।" योजना: docs/फास्ट-फूड-और-बिल-नंबर-प्रॉम्प्ट.txt
   • बटन #ffBtn सर्च और कैमरे के बीच → शीट: आज की फास्ट फूड बिक्री (साथी + मालिक दोनों), बड़ी टाइलें — टैप = 1 फुल प्लेट, "½ हाफ" अलग छोटा।
   • बिल में फास्ट फूड हो तो सेव पर टोकन नंबर (days/<d>/meta/tok) → bill.tok → छपाई में बिल के नीचे ✂ + टोकन (se-slim.js SRc.kot)।
   • बाकी फास्ट फूड (डोसा, पिज़्ज़ा…) बिलिंग से छिपे (settings.ffOffOn !== false) — डेटा नहीं बदलता। */
(function(){
"use strict";
const SFF=window.SFF={};
SFF.LIST=[{id:"ff-chowmein",half:"ff-chowmein-h",en:"CHOWMEIN",hi:"चाउमीन"},{id:"ff-momos",half:"ff-momos-h",en:"MOMOS",hi:"मोमोज़"},
  {id:"ff-pav-bhaji",en:"PAV BHAJI",hi:"पाव भाजी"},{id:"ff-extra-pav",en:"EXTRA PAV",hi:"एक्स्ट्रा पाव",extra:true}];
SFF.OFF=["ff-dosa-plain","ff-dosa-masala","ff-dosa-mix","ff-dosa-paneer","ff-pizza-marg","ff-pizza-onion","ff-pizza-paneer","ff-momos-fried","ff-dabeli","ff-sandwich"];
const IDS=new Set(SFF.LIST.flatMap(f=>[f.id,f.half].filter(Boolean))),HALF=new Set(SFF.LIST.map(f=>f.half).filter(Boolean));
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const LS={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
const it=id=>typeof item==="function"?item(id):null;
const price=i=>i?(typeof priceOf==="function"?priceOf(i):+i.sale||0):0;
const rsf=n=>"₹"+(Math.round((+n||0)*100)/100).toLocaleString("en-IN");
SFF.isKot=l=>!!l&&(IDS.has(l.id)||!!(it(l.id)||{}).kot);
SFF.isHalf=l=>!!l&&HALF.has(l.id||l);
SFF.plateTag=l=>{if(!l)return "";if(HALF.has(l.id))return "HALF PLATE";const i=it(l.id);const f=SFF.LIST.find(x=>x.id===l.id);if(f&&!f.extra&&(!i||i.unit==="pl"))return "FULL PLATE";return ""};
/* बिलिंग-ग्रिड से छिपाना: बंद फास्ट फूड हमेशा; हाफ प्लेट सिर्फ़ बिना खोज */
SFF.offOn=()=>{try{return !S.settings||S.settings.ffOffOn!==false}catch(e){return true}};
SFF.hide=function(i,q){if(!i)return false;if(SFF.offOn()&&SFF.OFF.includes(i.id))return true;return !q&&HALF.has(i.id)};
/* 🎟️ टोकन नंबर — दिन में 1 से, सब फोन एक क्रम (बिना नेट: इस फोन का अपना आगे) */
SFF.reserveTok=async function(){const d=today(),k="se_tok_"+d,loc=+LS.get(k)||0;
  if(!S.demo&&S.db&&navigator.onLine!==false){try{const ref=S.db.doc("days/"+d+"/meta/tok");
    const n=await Promise.race([S.db.runTransaction(async t=>{const g=await t.get(ref);const n=Math.max(g.exists?(+g.data().n||0):0,loc)+1;t.set(ref,{n,ts:Date.now()},{merge:true});return n}),new Promise((_,r)=>setTimeout(()=>r(new Error("t")),4000))]);
    if(n>=1){LS.set(k,String(n));return n}}catch(e){}}
  const n=Math.max(loc,(S.dayBills||[]).reduce((a,b)=>Math.max(a,+b.tok||0),0))+1;LS.set(k,String(n));return n};
/* 🔥 आज की फास्ट फूड बिक्री — सब साथियों की (हौसले के लिए), रद्द छोड़कर */
SFF.stats=function(){const r={amt:0,plates:0,full:0,half:0,bills:0,toks:0,by:{}};const d=today();
  (S.dayBills||[]).filter(b=>b&&!b.cancelled&&b.mode!=="inst"&&(b.date||d)===d).forEach(b=>{let has=0;(b.lines||[]).forEach(l=>{if(!SFF.isKot(l))return;has=1;r.amt+=+l.amt||0;
    const q=+l.qty||0;if(SFF.plateTag(l)){r.plates+=q;HALF.has(l.id)?r.half+=q:r.full+=q}r.by[l.id]=(r.by[l.id]||0)+q});if(has){r.bills++;if(b.tok)r.toks++}});
  r.amt=Math.round(r.amt);return r};
const inCart=id=>(S.cart||[]).filter(l=>l.id===id).reduce((a,l)=>a+(+l.qty||0),0);
SFF.html=function(){const st=SFF.stats(),fp=st.plates?Math.round(st.full/st.plates*100):0;
  const tiles=SFF.LIST.map(f=>{const i=it(f.id);if(!i||i.active===false)return "";const h=f.half&&it(f.half),ph=window.SE&&SE.photoSrc?SE.photoSrc(i):"",n=inCart(f.id),nh=f.half?inCart(f.half):0;
    return `<div class="ff-t${f.extra?" ex":""}"><button type="button" class="ff-full" data-ffadd="${f.id}" aria-label="${esc(f.en)} फुल प्लेट जोड़ें">
      ${ph?`<img src="${esc(ph)}" alt="" loading="lazy">`:`<i>${esc(i.emoji||"🍜")}</i>`}${n?`<em class="ff-n">${n}</em>`:""}
      <b>${esc(f.en)}</b><small>${esc(f.hi)}</small><span class="ff-p">${f.extra?"1 पाव":"⭐ FULL"} · ${rsf(price(i))}</span></button>
      ${h&&h.active!==false?`<button type="button" class="ff-half" data-ffadd="${f.half}">½ हाफ ${rsf(price(h))}${nh?` · ${nh}`:""}</button>`:""}</div>`}).join("");
  const cartN=(S.cart||[]).length,cartT=(S.cart||[]).reduce((a,l)=>a+(+l.amt||0),0);
  return `<div class="ff-stat"><div><b>${rsf(st.amt)}</b><span>आज फास्ट फूड</span></div><div><b>${Math.round(st.plates)}</b><span>प्लेट</span></div><div><b>${st.bills}</b><span>बिल / टोकन</span></div><div><b>${fp}%</b><span>फुल प्लेट</span></div></div>
  ${st.plates?`<div class="ff-bar" aria-label="फुल बनाम हाफ"><i style="width:${fp}%"></i></div><p class="ff-cheer">${fp>=80?"🔥 शाबाश! ज़्यादातर फुल प्लेट बिक रही है":"💡 ग्राहक को पहले फुल प्लेट बताइए — स्वाद भी पूरा, पेट भी भरा"}</p>`:`<p class="ff-cheer">🚀 आज की पहली प्लेट का इंतज़ार — टक से बेचिए!</p>`}
  <div class="ff-grid">${tiles}</div>
  <button type="button" class="big ff-go" data-ffgo ${cartN?"":"disabled"}>🧾 बिल बनाएँ + 🎟️ टोकन${cartN?` · ${cartN} सामान · ${rsf(cartT)}`:""}</button>
  <div class="row2" style="margin:8px 0 0"><button type="button" class="big ghost" data-ffcodes>🏷️ बारकोड छापें</button><button type="button" class="big ghost" data-prnsheet>🖨️ प्रिंटर</button></div>
  ${S.isOwner?`<div class="seg" style="margin-top:8px"><span class="note" style="align-self:center">बाकी फास्ट फूड (डोसा, पिज़्ज़ा, फ्राई मोमोज़, दाबेली, सैंडविच)</span><button class="chip" data-ffoff="1" aria-pressed="${SFF.offOn()}">छिपे</button><button class="chip" data-ffoff="0" aria-pressed="${!SFF.offOn()}">दिखें</button></div>
  <p class="note" style="margin:4px 0 0">भाव बदलना: ✏️ भाव बदलें से (हाफ प्लेट भी) — हर बदलाव priceLog में।</p>`:""}`};
SFF.sheet=function(){const sh=document.getElementById("sheet");if(!sh)return;if(S.tab!=="bill"){S.tab="bill";try{showTab()}catch(e){}}
  sh.innerHTML=`<div class="scrim" data-close><div class="sheet px ff-sh" role="dialog" aria-label="फास्ट फूड"><div class="grab"></div>
  <div class="sh-head"><h3>⚡ फास्ट फूड <small class="note">टैप = 1 फुल प्लेट</small></h3><button class="x" data-close aria-label="बंद करें">✕</button></div><div id="ffBody">${SFF.html()}</div></div></div>`};
const redraw=()=>{const b=document.getElementById("ffBody");if(b)b.innerHTML=SFF.html()};
SFF.add=function(id){const i=it(id);if(!i){toast&&toast("यह सामान अभी ऐप में नहीं आया — विक्रम जी एक बार ऐप अपडेट करें");return}
  try{quickAdd(i,1)}catch(e){}try{beep(true)}catch(e){}
  if(HALF.has(id)){const f=SFF.LIST.find(x=>x.half===id),fi=f&&it(f.id),d=fi?price(fi)-price(i):0;if(d>0&&typeof toast==="function")toast(`💡 फुल प्लेट सिर्फ़ ${rsf(d)} और — ग्राहक को फुल बताइए`)}
  redraw()};
/* 🏷️ फास्ट फूड के बारकोड — 2 इंच प्रिंटर पर, काउंटर पर चिपकाने को (स्कैन = वही सामान, 4 अंक कोड) */
SFF.codesCanvas=function(){const W=(window.SE&&SE.printer&&SE.printer.width)||384,k=W/384,px=n=>Math.round(n*k);const c=document.createElement("canvas");c.width=W;c.height=6000;const x=c.getContext("2d");
  x.fillStyle="#fff";x.fillRect(0,0,W,c.height);x.fillStyle="#000";x.textBaseline="top";let y=px(8);const F='"Baloo 2","Mukta",sans-serif';
  const C=(t,sz,w)=>{x.font=`${w||800} ${sz}px ${F}`;const tw=x.measureText(t).width;x.fillText(t,(W-tw)/2,y);y+=Math.round(sz*1.2)};
  C("177 MH · FAST FOOD CODES",px(18));y+=px(4);
  SFF.LIST.flatMap(f=>[f.id,f.half].filter(Boolean)).map(it).filter(i=>i&&i.active!==false&&String(i.code||"").trim()).forEach(i=>{
    x.fillRect(px(10),y,W-px(20),px(2));y+=px(8);C(String(i.short||i.name).toUpperCase()+(HALF.has(i.id)?" · HALF":""),px(20));C(rsf(price(i)),px(16),700);
    if(window.JsBarcode){try{const bc=document.createElement("canvas");JsBarcode(bc,String(i.code),{format:"CODE128",width:3,height:px(60),displayValue:true,fontSize:px(18),margin:0,background:"#fff",lineColor:"#000"});x.imageSmoothingEnabled=false;x.drawImage(bc,Math.round((W-bc.width)/2),y);y+=bc.height+px(10)}catch(e){}}});
  y+=px(14);const out=document.createElement("canvas");out.width=W;out.height=y;out.getContext("2d").drawImage(c,0,0);return out};
SFF.printCodes=async function(){const cv=SFF.codesCanvas();
  try{if(SE.canDirect("bill")&&SE.printer.addr){await SE.rawPrint(SE.printer.addr,SE.printer.type==="tspl"?SE.tspl(cv,{gap:0}):SE.escpos(cv),"bill");toast("🏷️ बारकोड छप रहे हैं — काउंटर पर चिपकाएँ");return}}catch(e){toast(e.msg||("नहीं छपा: "+(e.message||"")));return}
  const sh=document.getElementById("sheet");sh.innerHTML=`<div class="scrim" data-close><div class="sheet px" role="dialog" aria-label="बारकोड"><div class="grab"></div><div class="sh-head"><h3>🏷️ फास्ट फूड बारकोड</h3><button class="x" data-close>✕</button></div><p class="note">प्रिंटर नहीं जुड़ा — यह तस्वीर छापें/स्क्रीनशॉट लें।</p><img src="${cv.toDataURL()}" style="width:100%;max-width:300px;display:block;margin:auto;background:#fff"></div></div>`};
document.addEventListener("click",e=>{const t=e.target;let b;
  if(t.closest("#ffBtn")){SFF.sheet();return}
  if((b=t.closest("[data-ffadd]"))){SFF.add(b.dataset.ffadd);return}
  if(t.closest("[data-ffgo]")){if(typeof closeSheet==="function")closeSheet();try{openCheckout()}catch(x){}return}
  if(t.closest("[data-ffcodes]")){SFF.printCodes();return}
  if((b=t.closest("[data-ffoff]"))&&S.isOwner){try{saveSetting({ffOffOn:b.dataset.ffoff==="1"})}catch(x){}setTimeout(()=>{redraw();try{renderBill()}catch(x){}},400);return}});
/* बटन: सर्च और कैमरे के बीच */
function mount(){const sb=document.getElementById("sbar"),cam=document.getElementById("scanBtn");if(!sb||!cam||document.getElementById("ffBtn"))return;
  const b=document.createElement("button");b.type="button";b.id="ffBtn";b.className="ffbtn";b.setAttribute("aria-label","फास्ट फूड — चाउमीन, मोमोज़, पाव भाजी");
  b.innerHTML=`<span aria-hidden="true">🍜</span><small>फास्ट</small>`;sb.insertBefore(b,cam)}
mount();setTimeout(mount,1500);
const st=document.createElement("style");st.textContent=`
#sbar .ffbtn{flex:none;width:52px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0;border:0;border-radius:12px;cursor:pointer;
  background:linear-gradient(160deg,#dc2626,#ea580c);color:#fff;box-shadow:0 4px 12px rgba(220,38,38,.35);padding:2px 0}
#sbar .ffbtn span{font-size:22px;line-height:1.05}#sbar .ffbtn small{font-size:10.5px;font-weight:800;letter-spacing:.02em}
.ff-stat{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;background:linear-gradient(135deg,#1e3a8a,#0f172a);color:#fff;border-radius:16px;padding:10px 6px}
.ff-stat div{display:flex;flex-direction:column;align-items:center}.ff-stat b{font-size:19px}.ff-stat span{font-size:11px;opacity:.85}
.ff-bar{height:8px;border-radius:99px;background:#fde68a;margin:8px 2px 0;overflow:hidden}.ff-bar i{display:block;height:100%;background:linear-gradient(90deg,#16a34a,#22c55e)}
.ff-cheer{margin:6px 2px 8px;font-size:13.5px;font-weight:700;color:#9a3412}
.ff-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.ff-t{display:flex;flex-direction:column;gap:6px}.ff-full{position:relative;display:flex;flex-direction:column;align-items:stretch;border:2px solid #fdba74;border-radius:16px;overflow:hidden;background:#fff;padding:0 0 8px;cursor:pointer;color:inherit;font:inherit;text-align:center}
.ff-full img,.ff-full i{width:100%;height:96px;object-fit:cover;font-size:52px;font-style:normal;display:flex;align-items:center;justify-content:center;background:#fff7ed}
.ff-full b{font-size:16px;margin-top:6px}.ff-full small{font-size:12px;color:var(--muted,#64748b)}
.ff-p{margin:6px 8px 0;border-radius:10px;background:linear-gradient(135deg,#ea580c,#dc2626);color:#fff;font-weight:900;font-size:15px;padding:6px 4px}
.ff-n{position:absolute;top:6px;right:6px;min-width:28px;height:28px;border-radius:99px;background:#16a34a;color:#fff;font-style:normal;font-weight:900;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 6px rgba(0,0,0,.3)}
.ff-half{border:1.5px dashed #cbd5e1;background:#f8fafc;border-radius:10px;padding:5px;font-size:12.5px;font-weight:700;color:#64748b;cursor:pointer}
.ff-t.ex .ff-full img,.ff-t.ex .ff-full i{height:64px}.ff-go{margin-top:12px;font-size:18px}`;document.head.appendChild(st);
})();
