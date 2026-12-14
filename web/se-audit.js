/* 🕵️ ऑडिटर की नज़र (11-12-2026, विक्रम जी: "गल्ला और हिसाब ऑडिटर की नज़र से") — window.SAU
   सिर्फ़ मालिक के फोन पर, रिपोर्ट की ⚠ ज़रूरी पट्टी के ऊपर एक कार्ड: हर साथी के नाम से उस दिन की जोखिम वाली घटनाएँ —
   रद्द बिल, सेव के बाद बदले बिल, छूट, भाव बदला, बिना स्टॉक बिका, माल वापसी (नकद लौटाया / दूसरे दिन का बिल), बिल से हटाया सामान,
   गल्ला: सुबह खुला ≠ कल रात छोड़ा, बंद पर कम, बिना हिसाब का "पैसा दिया"। कोई नई Firestore पढ़ाई नहीं — जो डेटा फोन में पहले से है वही।
   ये गिनती चोरी साबित नहीं करती — सिर्फ़ बताती है कहाँ पूछना है। जाँच: tests/galla.py (SAU) */
(function(){const SAU=window.SAU={};
const own=()=>typeof S!=="undefined"&&!!S.isOwner;const n=x=>+x||0;const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const RS=v=>(typeof rs==="function"?rs(v):"₹"+Math.round(v));
SAU.COLS=[["lim","🔴 सीमा पार"],["canc","🚫 रद्द"],["edit","✏️ बाद में बदला"],["disc","🏷️ छूट"],["rate","💲 भाव बदला"],["ns","📦 बिना स्टॉक"],["ret","↩️ वापसी"],["rm","✕ हटाया"],["gl","💵 गल्ला"],["maal","🎒 माल कम"],["pk","📦 पीस-फ़र्क"],["kp","🧾 बिना पर्ची"],["cnt","🔢 गिनती-कमी"],["wst","🗑️ खराब"],["khd","📅 पिछली तारीख़"]];
SAU.rows=function(d){if(!own())return [];d=d||S.repDate||S.billsDate;const M={};const g=k=>M[k||"—"]||(M[k||"—"]={nm:k||"—",lim:0,canc:0,edit:0,disc:0,discAmt:0,rate:0,ns:0,ret:0,retCash:0,rm:0,gl:0,maal:0,maalAmt:0,pk:0,pkAmt:0,kp:0,cnt:0,cntAmt:0,wst:0,wstAmt:0,khd:0,why:[]});
  const B=(S.dayBills||[]).filter(b=>(b.date||d)===d);
  B.forEach(b=>{const o=g(b.byName);if(b.cancelled){o.canc++;o.why.push("रद्द "+b.no);return}
    if(b.edits&&b.edits.length)b.edits.forEach(x=>{const e=g(x.byName||b.byName);e.edit++;e.why.push("बदला "+b.no+" "+RS(n(x.totalBefore))+"→"+RS(n(x.totalAfter)))});
    if(n(b.disc)>0){o.disc++;o.discAmt+=n(b.disc)}
    /* ⚖ 11-12 शाम (बिलिंग कभी न रुके): जो पहले रोकते थे, अब बिल पर निशान → यहाँ लाल */
    if(b.discOver){o.lim++;o.why.push("🔴 🏷️ "+b.no+" छूट "+RS(n(b.discOver.disc))+" (सीमा "+RS(n(b.discOver.cap))+")")}
    (b.warn||[]).filter(w=>/^(उधार सीमा पार|भाव )/.test(w)).forEach(w=>{o.lim++;o.why.push("🔴 "+b.no+" "+w)});
    if(b.saveErr){o.lim++;o.why.push("🔴 "+b.no+" सेव में गलती ("+b.saveErr+") — फोन की कतार से चढ़ा")}
    (b.lines||[]).forEach(l=>{if(l.changed)o.rate++;if(l.ns!=null)o.ns++})});
  try{(window.SV&&SV.day?SV.day(d):[]).filter(r=>r.kind==="sale").forEach(r=>{const o=g(r.byName);o.ret++;if(r.refund==="cash"){o.retCash+=n(r.total);/* 11-12 ऑडिट-2: UPI/उधार वाले बिल पर नकद लौटाया? */const ob=(S.dayBills||[]).find(x=>x.no===r.billNo);if(ob&&n(ob.pay&&ob.pay.cash)+0.5<n(r.total))o.why.push("↩️ "+r.billNo+" पर "+RS(n(r.total))+" नकद लौटाया, पर उस बिल में नकद सिर्फ़ "+RS(n(ob.pay&&ob.pay.cash)))}if(r.billDate&&r.billDate!==d)o.why.push("दूसरे दिन ("+r.billDate+") के बिल "+r.billNo+" की वापसी")})}catch(e){}
  try{(window.SV&&SV.day?SV.day(d):[]).filter(r=>r.kind==="sale"&&r.big).forEach(r=>{const o=g(r.byName);o.lim++;o.why.push("🔴 ↩️ "+RS(n(r.total))+" नकद वापसी (₹200+) बिल "+(r.billNo||""))})}catch(e){}
  /* 💲 भाव बदला जो पहले रुकता था (MRP से ऊपर · खरीद से नीचे · ज़्यादा छूट) — priceLog पर पहरे का निशान w */
  try{const dkp=t=>typeof today==="function"?today(new Date(t)):d;(S.priceLog||[]).filter(x=>x&&x.w&&x.ts&&dkp(x.ts)===d).forEach(x=>{const o=g(x.byName);o.lim++;o.why.push("🔴 💲 "+(x.name||"")+" "+RS(n(x.old))+"→"+RS(n(x.new))+" — "+x.w)})}catch(e){}
  /* 💵 अधूरी गल्ला-एंट्री (नाम/कारण/कल के लिए छोड़ा खाली) — सेव हुई, यहाँ लाल "अधूरा" */
  try{(S.galla||[]).filter(x=>!x.void&&(x.date||d)===d&&Array.isArray(x.inc)&&x.inc.some(k=>k!=="कल के लिए छोड़ा")).forEach(x=>{const o=g(x.byName);o.lim++;o.why.push("🔴 अधूरा: "+(x.kind==="out"?"📤 पैसा दिया "+RS(n(x.total)):x.kind==="in"?"📥 पैसा डाला "+RS(n(x.total)):"गल्ला")+" — "+x.inc.filter(k=>k!=="कल के लिए छोड़ा").join(", ")+" खाली")})}catch(e){}
  try{if(d===(typeof today==="function"?today():d)&&window.SB&&SB._rm)Object.values(SB._rm.e||{}).forEach(r=>{g(r.byName).rm++})}catch(e){}
  try{if(window.SG&&d===S.billsDate){const st=SG.state();const og=SG.openGap&&SG.openGap();if(og&&Math.abs(og.df)>20){const o=g(og.by);o.gl++;o.why.push("सुबह खोला "+RS(og.open)+", कल रात छोड़ा "+RS(og.keep)+" ("+(og.df<0?RS(-og.df)+" कम":"+"+RS(og.df))+")")}
    st.L.filter(x=>x.kind==="close"||x.kind==="count").forEach(x=>{const df=Math.round(n(x.total)-SG.expAt(x.ts).exp);if(df<-20){const o=g(x.byName);o.gl++;o.why.push((x.kind==="close"?"बंद":"गिनती")+" पर "+RS(-df)+" कम"+(x.note?" — "+x.note:" — कारण नहीं लिखा"))}});
    if(window.SAD&&SAD.late)SAD.late().forEach(x=>{const o=g(x.a.person||x.a.byName);o.gl++;o.adv=1;o.why.push("🔴 🛒 एडवांस "+RS(x.a.total)+" ("+fdate(x.a.date)+") "+x.days+" दिन से बाकी — बचा "+RS(Math.max(0,x.left))+" न लौटा, न खरीद में जुड़ा")});
    if(SG.handGaps)SG.handGaps(st.L).forEach(x=>{if(Math.abs(x.df)>20){const o=g(x.from);o.gl++;o.lim++;o.why.push("🔴 🔄 "+x.from+" ने "+x.to+" को गल्ला सौंपा "+RS(x.gave)+", "+x.to+" ने गिने "+RS(x.got)+" ("+(x.df<0?RS(-x.df)+" कम":"+"+RS(x.df))+")")}});
    (S.galla||[]).filter(x=>x.kind==="kcnt"&&!x.void&&x.date===d&&n(x.df)<-20).forEach(x=>{const o=g(x.byName);o.gl++;o.why.push("🪙 खुले के डिब्बे की अंधी गिनती में "+RS(-n(x.df))+" कम")});
    st.outs.filter(x=>!x.ok&&!x.note&&!(x.inc&&x.inc.length)).forEach(x=>{const o=g(x.byName);o.gl++;o.why.push("📤 "+RS(n(x.total))+" बिना कारण")})}}catch(e){}
  try{if(window.SDN)SDN.short(d).forEach(p=>{const o=g(p.who);o.maal+=p.n;o.maalAmt+=p.amt;o.why.push("🎒 "+p.why.join(", ")+" ("+RS(p.amt)+")")})}catch(e){}
  try{SAU.pk(d).forEach(x=>{const o=g(x.who);o.pk++;o.pkAmt+=x.amt||0;o.why.push("📦 "+x.why)})}catch(e){}
  /* 🕵️ 11-12 (ऑडिट-2): और रास्ते जहाँ पैसा/माल चुपचाप गायब हो सकता है */
  try{(S.counts||[]).filter(c=>c.date===d).forEach(c=>{const o=g(c.byName);if(n(c.short)>100){o.cnt++;o.cntAmt+=n(c.short);o.why.push("🔢 गिनती में "+RS(n(c.short))+" का माल कम ("+n(c.nDiff)+" सामान)")}
    if(n(c.extra)>100)o.why.push("🔢 गिनती में "+RS(n(c.extra))+" का माल ज़्यादा — कहीं पहले बिना बिल तो नहीं बिका/ग़लत चढ़ा?")})}catch(e){}
  /* 🗑️ 11-12 (ऑडिट-2 बात 19): खराब/एक्सपायर हटाया माल (meta/stock.wlog) + ⏳ मंज़ूरी बाकी नकद वापसी भी ऑडिटर में */
  try{if(d===S.billsDate)((S.stock&&S.stock.wlog)||[]).forEach(w=>{const o=g(w.byName);const v=n(w.qty)*n(w.cost);o.wst++;o.wstAmt+=v;o.why.push("🗑️ खराब "+(w.name||"")+" "+n(w.qty)+(w.reason?" ("+w.reason+")":"")+(v?" "+RS(v):""))})}catch(e){}
  try{(window.SV&&SV.pending?SV.pending():[]).filter(r=>r.date===d).forEach(r=>{const o=g(r.byName);o.ret++;o.why.push("⏳ "+RS(n(r.total))+" नकद वापसी आपकी मंज़ूरी को (बिल "+(r.billNo||"")+")")})}catch(e){}
  try{if(d===S.billsDate){const dk=t=>typeof today==="function"?today(new Date(t)):d;
    (S.kharch||[]).forEach(k=>{if(k.ts&&dk(k.ts)>d){const o=g(k.byName);o.khd++;o.why.push("📅 ख़र्च "+(k.what||"")+" "+RS(n(k.amt))+" "+dk(k.ts)+" को पिछली तारीख़ पर लिखा")}});
    const kt={};(S.kharch||[]).filter(k=>k.mode!=="upi").forEach(k=>{const nm=k.byName||"—";kt[nm]=(kt[nm]||0)+n(k.amt)});Object.keys(kt).forEach(nm=>{if(kt[nm]>=2000){const o=g(nm);o.why.push("💸 आज कुल नकद ख़र्च "+RS(kt[nm]))}})}}catch(e){}
  try{if(window.SG&&d===S.billsDate){const st=SG.state();
    if(st.close&&(st.close.keep==null||st.close.keep==="")){const o=g(st.close.byName);o.gl++;o.lim++;o.why.push("🔴 अधूरा: 💵 बंदी पर \"कल के लिए छोड़ा\" नहीं लिखा — सुबह मिलान नहीं होगा")}
    const t0=st.open?st.open.ts:0,t1=st.close?st.close.ts:0;if(t0||t1)(S.dayBills||[]).filter(b=>!b.cancelled&&b.mode!=="inst"&&n(b.pay&&b.pay.cash)>0).forEach(b=>{const t=b.settleTs||b.ts;if((t0&&t<t0)||(t1&&t>t1)){const o=g(b.byName);o.gl++;o.why.push("💵 बिल "+b.no+" नकद "+RS(n(b.pay.cash))+" गल्ला "+(t0&&t<t0?"खुलने से पहले":"बंद होने के बाद")+" — गल्ले के हिसाब में नहीं")}})}}catch(e){}
  try{if(window.SKP&&d===S.billsDate)SKP.miss().forEach(k=>{const o=g(k.byName);o.kp++;o.why.push("🧾 "+(k.what||"")+" "+RS(n(k.amt))+" बिना पर्ची")})}catch(e){}
  return Object.values(M).map(o=>({...o,score:o.lim*4+o.cnt*3+(o.wstAmt>200?2:o.wst?1:0)+o.khd*3+o.pk*3+o.kp*2+o.maal*4+o.canc*3+o.edit*3+o.gl*4+o.ns*2+o.ret*2+(o.retCash>0?2:0)+o.rate+o.disc+(o.rm>3?2:0)})).filter(o=>o.score>0).sort((a,b)=>b.score-a.score)};
/* 📦 11-12 (ऑडिट-सूची 10): खुले और कार्टून→पीस का फ़र्क — (1) खरीद में "1 कार्टून = N पीस" पिछली बार से अलग
   (पीस कम चढ़े तो माल कम दिखेगा/ज़्यादा तो कागज़ पर बढ़ेगा); (2) पैकेट उसके अंदर के खुले पीसों की खरीद से सस्ता बिका (घाटा)।
   सिर्फ़ मालिक (own()) — रकम/खरीद भाव साथी को नहीं। */
SAU.pk=function(d){if(!own())return [];d=d||S.repDate||S.billsDate;const out=[];
  const P=[...(S.purchHist||[]),...(S.purch||[])].filter((p,i,a)=>p&&!p.cancelled&&a.findIndex(x=>x.id===p.id)===i);
  P.filter(p=>p.date===d).forEach(p=>(p.lines||[]).forEach(l=>{if(!l.ctn||!(n(l.ctn.per)>0))return;
    let prev=null;P.forEach(q=>{if(q.ts>=p.ts)return;(q.lines||[]).forEach(m=>{if(m.id===l.id&&m.ctn&&n(m.ctn.per)>0&&(!prev||q.ts>prev.ts))prev={per:n(m.ctn.per),ts:q.ts,date:q.date}})});
    if(prev&&prev.per!==n(l.ctn.per)){const df=(n(l.ctn.per)-prev.per)*n(l.ctn.n);
      out.push({who:p.byName||p.by||"—",why:(l.name||l.id)+": 1 कार्टून = "+n(l.ctn.per)+" पीस (पिछली बार "+prev.date+" को "+prev.per+") — "+n(l.ctn.n)+" कार्टून में "+(df>0?"+":"")+df+" पीस का फ़र्क",amt:Math.abs(df)*n(l.rate)})}}));
  const IT=id=>(S.items||[]).find(x=>x.id===id);
  (S.dayBills||[]).filter(b=>(b.date||d)===d&&!b.cancelled).forEach(b=>(b.lines||[]).forEach(l=>{const it=IT(l.id);if(!it||!it.packOf||!(n(it.perPack)>1))return;
    const lo=IT(it.packOf);if(!lo)return;const pc=n(lo.cost);if(!(pc>0))return;const per=n(it.perPack),pkt=n(l.rate);
    if(pkt>0&&pkt<pc*per-0.5){const loss=(pc*per-pkt)*n(l.qty||1);
      out.push({who:b.byName||"—",why:(it.name||l.name)+" "+b.no+": पैकेट "+RS(pkt)+" में बिका, अंदर के "+per+" पीस की खरीद "+RS(pc*per),amt:loss})}}));
  return out};
/* 🔢 11-12 (विक्रम जी: "बिल 101, 102, 104 → 103 कहाँ गया?"): उस दिन के बिल-नंबरों में बीच से गायब क्रम।
   बिना नेट वाले (L11-P3-5) भी उसी दिन की गिनती में हैं — इसलिए क्रम सब फ़ोन मिलाकर देखा जाता है। रद्द बिल गायब नहीं (वे दिखते हैं)।
   गायब नंबर का आम मतलब: सामान ट्रे में आते ही नंबर ले लिया गया, फिर बिल बना ही नहीं — यानी पूछें कि वह सामान बिका या लौटा। */
SAU.gaps=function(d){d=d||S.repDate||S.billsDate;if(!window.SF||!SF.decodeBill)return [];const L=[];
  (S.dayBills||[]).filter(b=>(b.date||d)===d).forEach(b=>{const x=SF.decodeBill(b.no);if(x&&x.date===d&&x.serial>0)L.push({s:x.serial,b})});
  if(L.length<2)return [];L.sort((a,b)=>a.s-b.s);const have=new Set(L.map(x=>x.s)),out=[];
  for(let i=1;i<L.length;i++){const a=L[i-1],c=L[i];for(let k=a.s+1;k<c.s;k++){if(have.has(k))continue;out.push({s:k,prev:a.b,next:c.b});if(out.length>=60)return out}}
  return out};
SAU.gapHTML=function(d){let G;try{G=SAU.gaps(d)}catch(e){return ""}if(!G.length)return "";
  const tm=b=>typeof ftime==="function"?ftime(b.ts):"";const nm=b=>b.byName||"—";
  return `<div class="sau-gap"><b>🔢 बीच से गायब बिल-नंबर: ${G.length}</b> <small class="note">— नंबर ट्रे में सामान आते ही लिया जाता है; बिल न बने तो नंबर छूटता है। पूछें: वह सामान बिका, लौटा या बिना बिल गया?</small>
  <ul>${G.slice(0,12).map(g=>`<li><b>#${g.s}</b> — ${E(g.prev.no)} (${E(nm(g.prev))} ${tm(g.prev)}) और ${E(g.next.no)} (${E(nm(g.next))} ${tm(g.next)}) के बीच${nm(g.prev)===nm(g.next)?` → <b>${E(nm(g.prev))}</b> से पूछें`:""}</li>`).join("")}${G.length>12?`<li>+${G.length-12} और</li>`:""}</ul></div>`};
/* 🛟 12-12 (विक्रम जी: "अटके बिलों का सुधार", बिलिंग कभी न रुके): किस साथी के फोन में कितने बिल भेजने बाकी (presence.pending, पिछले 24 घंटे)
   + जो बचाए बिल (days/_obx) मालिक के फोन से भी नहीं चढ़े (OBR.left)। सिर्फ़ जानकारी + "अभी चढ़ाएँ" — कुछ नहीं रुकता, कुछ नहीं मिटता। */
SAU.stuck=function(){let me="";try{me=typeof biller==="function"?biller():""}catch(e){}/* अपना फोन नहीं — उसकी कतार वहीं ऊपर पट्टी पर दिखती है */
  const now=Date.now(),P=((typeof S!=="undefined"&&S.presence)||[]).filter(p=>p&&!p.owner&&(!me||p.name!==me)&&(+p.pending||0)>0&&now-(+p.ts||0)<864e5)
    .map(p=>({nm:p.name||"—",n:+p.pending||0,err:p.obErr||"",ts:+p.ts||0})).sort((a,b)=>b.n-a.n);
  const L=(window.OBR&&OBR.left)||[];return {P,L,n:P.reduce((s,p)=>s+p.n,0)+L.length}};
SAU.stuckHTML=function(){let X;try{X=SAU.stuck()}catch(e){return ""}if(!X.n)return "";const ago=t=>typeof agoTxt==="function"&&t?agoTxt(t):"";
  const why=c=>!c?"नेट मिलते ही अपने-आप जाएँगे":window.OBR&&OBR.hard(c)?"अनुमति/डेटा की रुकावट ("+c+") — 3 कोशिश के बाद आपके फोन से चढ़ेंगे":c==="resource-exhausted"?"Firebase की आज की सीमा भर गई":"नेट धीमा ("+c+")";
  return `<div class="sau-gap sau-stk" role="group" aria-label="अटके बिल"><b>🛟 भेजने बाकी / अटके बिल: ${X.n}</b> <small class="note">— बिलिंग चालू है, बिल फोन में सुरक्षित हैं; यह सिर्फ़ जानकारी है।</small>
  <ul>${X.P.map(p=>`<li><b>${E(p.nm)}</b> के फोन में ${p.n} बिल — ${E(why(p.err))}${p.ts?` <small class="note">(${E(ago(p.ts))})</small>`:""}</li>`).join("")}
  ${X.L.map(b=>`<li>बचाया बिल <b>${E(b.no)}</b> (${E(b.byName||"—")}${b.total?" · "+RS(b.total):""}) आपके फोन से भी नहीं चढ़ा — ${E(b.err)}</li>`).join("")}</ul>
  ${X.L.length?`<button type="button" class="chip" data-saustk>🛟 अभी फिर चढ़ाएँ</button>`:""}</div>`};
document.addEventListener("click",async e=>{if(!e.target.closest("[data-saustk]"))return;const b=e.target.closest("[data-saustk]");b.disabled=true;b.textContent="🛟 चढ़ा रहे हैं…";
  try{if(window.OBR)await OBR.owner()}catch(x){}try{if(typeof showTab==="function")showTab()}catch(x){}});
SAU.count=d=>SAU.rows(d).filter(o=>o.score>=3).length;
/* 🔔 14-12 (सुझाव 3, विक्रम जी): जोखिम की तुरंत घंटी — मालिक के फोन पर, जैसे ही ऊपर के 🔴 (सीमा पार, अधूरी गल्ला-एंट्री, बड़ी नकद वापसी,
   भाव पहरा, सेव-गलती…) में कुछ नया जुड़े: ऊपर लाल पट्टी + थरथराहट/घंटी। कोई नई Firestore पढ़ाई नहीं (फोन का डेटा), साथी को कुछ नहीं,
   बिलिंग कभी नहीं रुकती। "देख लिया" = फोन की याद se_saub_<दिन>। शुद्ध हिस्सा SAU.fresh — जाँच tests/galla.py */
SAU.reds=function(d){return SAU.rows(d).flatMap(o=>o.why.filter(w=>/^🔴/.test(w)).map(w=>o.nm+": "+w.replace(/^🔴\s*/,"")))};
SAU.fresh=(all,seen)=>{const S0=new Set(seen||[]);return (all||[]).filter(x=>!S0.has(x))};
const BL={k:d=>"se_saub_"+d,g(d){try{return JSON.parse(localStorage.getItem(BL.k(d))||"[]")}catch(e){return []}},s(d,v){try{localStorage.setItem(BL.k(d),JSON.stringify(v.slice(-300)))}catch(e){}}};
let bellBase=false;
SAU.bell=function(force){if(!own()||typeof S==="undefined"||!S.billsDate)return [];const d=S.billsDate;let all;try{all=SAU.reds(d)}catch(e){return []}
  const fr=SAU.fresh(all,BL.g(d));let el=document.getElementById("sauBell");
  if(!fr.length){if(el)el.remove();return []}
  if(!el){el=document.createElement("div");el.id="sauBell";el.className="sau-bell";el.setAttribute("role","alert");document.body.appendChild(el)}
  el.innerHTML=`<b>🔔 ${fr.length} नया जोखिम</b><span>${fr.slice(0,2).map(E).join(" · ")}${fr.length>2?" · +"+(fr.length-2):""}</span><div><button type="button" class="chip" data-saubgo>🕵️ देखें</button><button type="button" class="chip" data-saubok>✓ देख लिया</button></div>`;
  if(bellBase&&!force){try{navigator.vibrate&&navigator.vibrate([200,100,200])}catch(e){}try{if(typeof beep==="function")beep(true)}catch(e){}}
  bellBase=true;return fr};
document.addEventListener("click",e=>{const go=e.target.closest("[data-saubgo]"),ok=e.target.closest("[data-saubok]");if(!go&&!ok)return;
  try{const d=S.billsDate;BL.s(d,[...new Set([...BL.g(d),...SAU.reds(d)])])}catch(x){}const el=document.getElementById("sauBell");if(el)el.remove();
  if(go){try{S.tab="report";S.repDate=S.billsDate;showTab()}catch(x){}}});
setInterval(()=>{try{if(own()&&!document.hidden)SAU.bell()}catch(e){}},30000);
SAU.html=function(ctx){if(!own())return "";let R;try{R=SAU.rows()}catch(e){return ""}const GH=SAU.stuckHTML()+SAU.gapHTML();if(!R.length&&!GH)return "";
  const cell=(o,k)=>{const v=o[k];if(!v)return `<td class="sau-0">·</td>`;const red=k==="lim"||k==="canc"||k==="edit"||k==="gl"||k==="maal"||k==="pk"||k==="kp"||k==="cnt"||k==="khd"||(k==="ret"&&o.retCash>0)||(k==="rm"&&v>3)||(k==="ns"&&v>2);
    return `<td class="${red?"sau-r":"sau-y"}">${v}${k==="maal"&&o.maalAmt?`<small>${RS(o.maalAmt)}</small>`:""}${k==="cnt"&&o.cntAmt?`<small>${RS(o.cntAmt)}</small>`:""}${k==="wst"&&o.wstAmt?`<small>${RS(o.wstAmt)}</small>`:""}${k==="pk"&&o.pkAmt?`<small>${RS(o.pkAmt)}</small>`:""}${k==="disc"&&o.discAmt?`<small>${RS(o.discAmt)}</small>`:""}${k==="ret"&&o.retCash?`<small>नकद ${RS(o.retCash)}</small>`:""}</td>`};
  return `<div class="card2 sau" role="region" aria-label="ऑडिटर की नज़र"><h3>🕵️ ऑडिटर की नज़र — ${E(S.repDate||"")} <small class="note">(सिर्फ़ आपको)</small></h3>
  <p class="note" style="margin:0 0 6px">ये गिनती चोरी साबित नहीं करती — बस बताती है किससे क्या पूछना है। लाल = ज़रूर पूछें।</p>
  ${GH}${R.length?`<div class="sau-w"><table class="sau-t"><thead><tr><th>साथी</th>${SAU.COLS.map(c=>`<th>${c[1]}</th>`).join("")}</tr></thead><tbody>
  ${R.map(o=>`<tr><th>${E(o.nm)}</th>${SAU.COLS.map(c=>cell(o,c[0])).join("")}</tr>${o.why.length?`<tr class="sau-why"><td colspan="${SAU.COLS.length+1}">${o.why.slice(0,6).map(E).join(" · ")}${o.why.length>6?" · +"+(o.why.length-6):""}</td></tr>`:""}`).join("")}
  </tbody></table></div>`:""}</div>`};
const css=document.createElement("style");css.textContent=`.sau{border:2px solid var(--red,#dc2626)}.sau-bell{position:fixed;left:8px;right:8px;top:calc(env(safe-area-inset-top,0px) + 6px);z-index:9000;background:var(--chili-bg,var(--warn-bg));color:var(--ink);border:2px solid var(--red,#dc2626);border-radius:14px;padding:8px 10px;box-shadow:0 6px 20px rgba(0,0,0,.25);display:flex;flex-direction:column;gap:4px;font-size:13px}.sau-bell span{color:var(--ink)}.sau-bell div{display:flex;gap:8px}.sau-bell .chip{min-height:40px}.sau-w{overflow-x:auto}.sau-t{border-collapse:collapse;width:100%;font-size:13px}.sau-t th,.sau-t td{padding:5px 6px;border-bottom:1px solid var(--line,#e5e7eb);text-align:center;white-space:nowrap}.sau-t tbody th{text-align:left}.sau-t small{display:block;font-size:11px;opacity:.8}.sau-r{color:#fff;background:var(--red,#dc2626);font-weight:800;border-radius:6px}.sau-y{font-weight:700}.sau-0{opacity:.35}.sau-gap{margin:0 0 8px;padding:6px 8px;border-radius:8px;background:rgba(220,38,38,.08);font-size:13px}.sau-gap ul{margin:4px 0 0;padding-left:18px}.sau-gap li{margin:2px 0}.sau-why td{text-align:left;white-space:normal;font-size:12px;color:var(--muted,#6b7280)}`;document.head.appendChild(css);
const hook=()=>{if(!window.SRP||!SRP.alertHTML||SRP.alertHTML._sau)return false;const o=SRP.alertHTML;SRP.alertHTML=function(c){let h="";try{h=SAU.html(c)}catch(e){}return h+o(c)};SRP.alertHTML._sau=1;return true};
if(!hook()){let t=0;const iv=setInterval(()=>{if(hook()||++t>40)clearInterval(iv)},250)}
})();
