/* 📆 हफ़्ता/महीना सार (11-12-2026, ऑडिट-2 बात 20) — window.SSR
   रिपोर्ट → "📆 हफ़्ता / महीना सार": ऊपर की तारीख-पट्टी (7 दिन · 30 दिन · यह महीना…) से एक पन्ना —
   बिक्री · मुनाफ़ा · बिल · छूट · रद्द (पिछली अवधि से तुलना), सबसे ज़्यादा बिके 5,
   🕵️ साथी-वार गड़बड़ी (30 दिन चुनें = 30 दिन का ऑडिटर — सिर्फ़ बिलों से: रद्द, सेव के बाद बदला, छूट, भाव बदला, बिना स्टॉक),
   🔁 दोबारा मँगाओ (इस अवधि की बिक्री की रफ़्तार से 3 दिन से कम का माल + 7 दिन के लिए कितना)।
   सिर्फ़ मालिक। कोई नई लिखाई नहीं; पढ़ाई वही SRP.bills() (SRR.fetch) जो बाकी रिपोर्टें करती हैं। जाँच: tests/sar.py */
(function(){const SSR=window.SSR={};
const own=()=>typeof S!=="undefined"&&!!S.isOwner;const n=x=>+x||0;const R2=x=>Math.round(n(x)*100)/100;
const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const RS=v=>(typeof rs==="function"?rs(v):"₹"+Math.round(v));
/* साथी-वार गड़बड़ी — सिर्फ़ बिलों से (कई दिन के लिए; गल्ला/माल वाला हिस्सा रोज़ का ऑडिटर कार्ड दिखाता है) */
SSR.audit=function(bills){const M={};const g=k=>M[k||"—"]||(M[k||"—"]={nm:k||"—",n:0,sale:0,canc:0,cancAmt:0,edit:0,disc:0,discAmt:0,rate:0,ns:0,sc:0});
  (bills||[]).forEach(b=>{const o=g(b.byName);if(b.cancelled){o.canc++;o.cancAmt+=n(b.total);return}
    if(b.mode!=="inst"){o.n++;o.sale+=n(b.total)}
    (b.edits||[]).forEach(x=>{g(x.byName||b.byName).edit++});
    if(n(b.disc)>0){o.disc++;o.discAmt+=n(b.disc)}
    (b.lines||[]).forEach(l=>{if(l.changed)o.rate++;if(l.ns!=null)o.ns++})});
  /* अंक: रद्द और सेव के बाद बदला सबसे भारी — वही पहले पूछने लायक */
  return Object.values(M).map(o=>{o.sale=R2(o.sale);o.cancAmt=R2(o.cancAmt);o.discAmt=R2(o.discAmt);o.sc=o.canc*3+o.edit*3+o.disc+o.rate+o.ns;o._cls=o.canc>=3||o.edit>=3||o.sc>=10?"flag":"";return o}).sort((a,b)=>b.sc-a.sc||b.sale-a.sale)};
/* सबसे ज़्यादा बिके (रकम से) */
SSR.top=function(bills,k){const M={};(bills||[]).forEach(b=>{if(b.cancelled||b.mode==="inst")return;(b.lines||[]).forEach(l=>{const id=l.id||l.name;const o=M[id]||(M[id]={id,nm:l.realName||l.name||id,q:0,amt:0});o.q+=n(l.qty);o.amt+=n(l.amt!=null?l.amt:n(l.qty)*n(l.rate))})});
  return Object.values(M).map(o=>({...o,q:R2(o.q),amt:R2(o.amt)})).sort((a,b)=>b.amt-a.amt).slice(0,k||5)};
/* दोबारा मँगाओ: इस अवधि की रफ़्तार से 3 दिन से कम का माल */
SSR.reorder=function(bills,days){if(!window.SCH||!SCH.cover)return [];let L=[];try{const C=SCH.cover((bills||[]).filter(b=>!b.cancelled&&b.mode!=="inst"),Math.max(1,days||1));L=Array.isArray(C)?C:(C&&Array.isArray(C.L)?C.L:[])}catch(e){return []}
  return L.filter(x=>x.days!=null&&x.days<3&&x.need>0).sort((a,b)=>a.days-b.days).slice(0,40)};
SSR.days=function(){if(!window.SRR)return 1;try{return SRR.days()}catch(e){return 1}};
SSR.html=function(){const bar=()=>window.SRR?SRR.barHTML():"";
  if(!own())return `<div class="srp-e">यह सिर्फ़ विक्रम जी के फोन पर</div>`;
  if(!window.SRP||!SRP.bills)return bar();
  const D=SRP.bills();if(!D)return bar()+`<p class="note" style="text-align:center;margin:16px 0">⏳ बिल आ रहे हैं…</p>`;
  const a=SRP.stats(D.cur),p=SRP.stats(D.prev),nd=SSR.days(),V=D.f===D.t?"पिछले दिन से":"पिछले "+nd+" दिन से";
  const A=SSR.audit(D.cur),T5=SSR.top(D.cur,5),RO=SSR.reorder(D.cur,nd);
  const kp=[{l:"कुल बिक्री",v:a.total,prev:p.total,vs:V},{l:"बिल",v:a.n,prev:p.n,fmt:"n",vs:V}];
  if(a.pf!=null)kp.push({l:"मुनाफ़ा (अनुमान)",v:a.pf,prev:p.pf,vs:V,tone:"g"});
  kp.push({l:"छूट दी",v:a.disc,prev:p.disc,vs:V,good:"down"},{l:"रद्द बिल",v:a.canc,prev:p.canc,fmt:"n",vs:V,good:"down",tone:"r"});
  const worst=A.find(o=>o.sc>0);
  const mean=(nd<7?`ऊपर <b>7 दिन</b> या <b>30 दिन</b> चुनें — हफ़्ते/महीने का सार। `:"")+`बिक्री ${SRP.k(a.total)} (${a.n} बिल)${a.pf!=null?", मुनाफ़ा लगभग "+SRP.k(a.pf):""}.`+
    (worst?` सबसे पहले पूछें: <b>${E(worst.nm)}</b> (${[worst.canc?worst.canc+" रद्द":"",worst.edit?worst.edit+" बाद में बदले":"",worst.disc?worst.disc+" छूट":"",worst.rate?worst.rate+" भाव बदले":"",worst.ns?worst.ns+" बिना स्टॉक":""].filter(Boolean).join(", ")}).`:" साथियों के बिलों में कोई गड़बड़ी नहीं।")+
    (RO.length?` 🔁 ${RO.length} सामान 3 दिन में खत्म होंगे।`:"");
  const topHTML=T5.length?`<h4 style="margin:6px 0 4px">🏆 सबसे ज़्यादा बिके</h4><ol class="ssr-top">${T5.map(o=>`<li><span>${E(typeof SE!=="undefined"&&SE.capNm?SE.capNm(o.nm):o.nm)}</span><b>${RS(o.amt)}</b></li>`).join("")}</ol>`:"";
  const audHTML=`<h4 style="margin:10px 0 4px">🕵️ साथी-वार गड़बड़ी ${nd>=28?"(30 दिन का ऑडिटर)":""}</h4>`+(A.length?SRP.table("ssr-aud",[{k:"nm",l:"साथी"},{k:"n",l:"बिल",num:1,fmt:"n"},{k:"sale",l:"बिक्री",num:1,fmt:"rs"},{k:"canc",l:"🚫 रद्द",num:1,fmt:"n"},{k:"edit",l:"✏️ बाद में बदला",num:1,fmt:"n"},{k:"disc",l:"🏷️ छूट",num:1,fmt:"n"},{k:"discAmt",l:"छूट ₹",num:1,fmt:"rs"},{k:"rate",l:"💲 भाव बदला",num:1,fmt:"n"},{k:"ns",l:"📦 बिना स्टॉक",num:1,fmt:"n"}],A,{title:"साथी-वार गड़बड़ी "+(window.SRR?SRR.label():""),sort:"sc"}):`<p class="note">इस अवधि में कोई बिल नहीं।</p>`);
  const roHTML=`<h4 style="margin:10px 0 4px">🔁 दोबारा मँगाओ (3 दिन से कम माल)</h4>`+(RO.length?SRP.table("ssr-ro",[{k:"name",l:"सामान",html:r=>E(typeof SE!=="undefined"&&SE.capNm?SE.capNm(r.name):r.name)},{k:"st",l:"अभी",num:1},{k:"perDay",l:"रोज़ बिके",num:1},{k:"days",l:"कितने दिन",num:1},{k:"need",l:"7 दिन के लिए मँगाएँ",num:1}],RO,{title:"दोबारा मँगाओ",sort:"days"}):`<p class="note">✅ कोई माल 3 दिन में खत्म नहीं हो रहा (या स्टॉक की गिनती नहीं है)।</p>`);
  return bar()+SRP.card({id:"sar",ic:"📆",title:"हफ़्ता / महीना सार · "+(window.SRR?SRR.label():""),mean,kpis:kp,body:topHTML+audHTML+roHTML})};
/* रिपोर्ट-सूची में सबसे ऊपर ("बिक्री का सार" के ठीक बाद) */
if(window.SRP&&SRP.patch){const _p=SRP.patch;SRP.patch=function(REP,R){const r=_p.apply(this,arguments);
  try{if(own()&&!REP.some(x=>x.id==="sar")){const i=REP.findIndex(x=>x.id==="sum");REP.splice(i>=0?i+1:0,0,R("sar","day","📆","हफ़्ता / महीना सार — बिक्री · मुनाफ़ा · गड़बड़ी · दोबारा मँगाओ","",SSR.html));
    if(SRP.MEAN&&!SRP.MEAN.sar)SRP.MEAN.sar="7 दिन / 30 दिन का एक पन्ना: बिक्री, मुनाफ़ा, साथी-वार गड़बड़ी, कौन-सा माल मँगाना है"}}catch(e){}return r}}
const css=document.createElement("style");css.textContent=`.ssr-top{margin:0 0 6px;padding-left:22px;display:grid;gap:3px;font-size:14px}.ssr-top li span{display:inline-block;max-width:70%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;vertical-align:bottom}.ssr-top li b{float:right;font-variant-numeric:tabular-nums}`;
document.head.appendChild(css);
})();
