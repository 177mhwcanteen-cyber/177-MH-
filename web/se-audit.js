/* 🕵️ ऑडिटर की नज़र (11-12-2026, विक्रम जी: "गल्ला और हिसाब ऑडिटर की नज़र से") — window.SAU
   सिर्फ़ मालिक के फोन पर, रिपोर्ट की ⚠ ज़रूरी पट्टी के ऊपर एक कार्ड: हर साथी के नाम से उस दिन की जोखिम वाली घटनाएँ —
   रद्द बिल, सेव के बाद बदले बिल, छूट, भाव बदला, बिना स्टॉक बिका, माल वापसी (नकद लौटाया / दूसरे दिन का बिल), बिल से हटाया सामान,
   गल्ला: सुबह खुला ≠ कल रात छोड़ा, बंद पर कम, बिना हिसाब का "पैसा दिया"। कोई नई Firestore पढ़ाई नहीं — जो डेटा फोन में पहले से है वही।
   ये गिनती चोरी साबित नहीं करती — सिर्फ़ बताती है कहाँ पूछना है। जाँच: tests/galla.py (SAU) */
(function(){const SAU=window.SAU={};
const own=()=>typeof S!=="undefined"&&!!S.isOwner;const n=x=>+x||0;const E=s=>String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const RS=v=>(typeof rs==="function"?rs(v):"₹"+Math.round(v));
SAU.COLS=[["canc","🚫 रद्द"],["edit","✏️ बाद में बदला"],["disc","🏷️ छूट"],["rate","💲 भाव बदला"],["ns","📦 बिना स्टॉक"],["ret","↩️ वापसी"],["rm","✕ हटाया"],["gl","💵 गल्ला"]];
SAU.rows=function(d){if(!own())return [];d=d||S.repDate||S.billsDate;const M={};const g=k=>M[k||"—"]||(M[k||"—"]={nm:k||"—",canc:0,edit:0,disc:0,discAmt:0,rate:0,ns:0,ret:0,retCash:0,rm:0,gl:0,why:[]});
  const B=(S.dayBills||[]).filter(b=>(b.date||d)===d);
  B.forEach(b=>{const o=g(b.byName);if(b.cancelled){o.canc++;o.why.push("रद्द "+b.no);return}
    if(b.edits&&b.edits.length)b.edits.forEach(x=>{const e=g(x.byName||b.byName);e.edit++;e.why.push("बदला "+b.no+" "+RS(n(x.totalBefore))+"→"+RS(n(x.totalAfter)))});
    if(n(b.disc)>0){o.disc++;o.discAmt+=n(b.disc)}
    (b.lines||[]).forEach(l=>{if(l.changed)o.rate++;if(l.ns!=null)o.ns++})});
  try{(window.SV&&SV.day?SV.day(d):[]).filter(r=>r.kind==="sale").forEach(r=>{const o=g(r.byName);o.ret++;if(r.refund==="cash"){o.retCash+=n(r.total)}if(r.billDate&&r.billDate!==d)o.why.push("दूसरे दिन ("+r.billDate+") के बिल "+r.billNo+" की वापसी")})}catch(e){}
  try{if(d===(typeof today==="function"?today():d)&&window.SB&&SB._rm)Object.values(SB._rm.e||{}).forEach(r=>{g(r.byName).rm++})}catch(e){}
  try{if(window.SG&&d===S.billsDate){const st=SG.state();const og=SG.openGap&&SG.openGap();if(og&&Math.abs(og.df)>20){const o=g(og.by);o.gl++;o.why.push("सुबह खोला "+RS(og.open)+", कल रात छोड़ा "+RS(og.keep)+" ("+(og.df<0?RS(-og.df)+" कम":"+"+RS(og.df))+")")}
    st.L.filter(x=>x.kind==="close"||x.kind==="count").forEach(x=>{const df=Math.round(n(x.total)-SG.expAt(x.ts).exp);if(df<-20){const o=g(x.byName);o.gl++;o.why.push((x.kind==="close"?"बंद":"गिनती")+" पर "+RS(-df)+" कम"+(x.note?" — "+x.note:" — कारण नहीं लिखा"))}});
    st.outs.filter(x=>!x.ok&&!x.note).forEach(x=>{const o=g(x.byName);o.gl++;o.why.push("📤 "+RS(n(x.total))+" बिना कारण")})}}catch(e){}
  return Object.values(M).map(o=>({...o,score:o.canc*3+o.edit*3+o.gl*4+o.ns*2+o.ret*2+(o.retCash>0?2:0)+o.rate+o.disc+(o.rm>3?2:0)})).filter(o=>o.score>0).sort((a,b)=>b.score-a.score)};
SAU.count=d=>SAU.rows(d).filter(o=>o.score>=3).length;
SAU.html=function(ctx){if(!own())return "";let R;try{R=SAU.rows()}catch(e){return ""}if(!R.length)return "";
  const cell=(o,k)=>{const v=o[k];if(!v)return `<td class="sau-0">·</td>`;const red=k==="canc"||k==="edit"||k==="gl"||(k==="ret"&&o.retCash>0)||(k==="rm"&&v>3)||(k==="ns"&&v>2);
    return `<td class="${red?"sau-r":"sau-y"}">${v}${k==="disc"&&o.discAmt?`<small>${RS(o.discAmt)}</small>`:""}${k==="ret"&&o.retCash?`<small>नकद ${RS(o.retCash)}</small>`:""}</td>`};
  return `<div class="card2 sau" role="region" aria-label="ऑडिटर की नज़र"><h3>🕵️ ऑडिटर की नज़र — ${E(S.repDate||"")} <small class="note">(सिर्फ़ आपको)</small></h3>
  <p class="note" style="margin:0 0 6px">ये गिनती चोरी साबित नहीं करती — बस बताती है किससे क्या पूछना है। लाल = ज़रूर पूछें।</p>
  <div class="sau-w"><table class="sau-t"><thead><tr><th>साथी</th>${SAU.COLS.map(c=>`<th>${c[1]}</th>`).join("")}</tr></thead><tbody>
  ${R.map(o=>`<tr><th>${E(o.nm)}</th>${SAU.COLS.map(c=>cell(o,c[0])).join("")}</tr>${o.why.length?`<tr class="sau-why"><td colspan="${SAU.COLS.length+1}">${o.why.slice(0,6).map(E).join(" · ")}${o.why.length>6?" · +"+(o.why.length-6):""}</td></tr>`:""}`).join("")}
  </tbody></table></div></div>`};
const css=document.createElement("style");css.textContent=`.sau{border:2px solid var(--red,#dc2626)}.sau-w{overflow-x:auto}.sau-t{border-collapse:collapse;width:100%;font-size:13px}.sau-t th,.sau-t td{padding:5px 6px;border-bottom:1px solid var(--line,#e5e7eb);text-align:center;white-space:nowrap}.sau-t tbody th{text-align:left}.sau-t small{display:block;font-size:11px;opacity:.8}.sau-r{color:#fff;background:var(--red,#dc2626);font-weight:800;border-radius:6px}.sau-y{font-weight:700}.sau-0{opacity:.35}.sau-why td{text-align:left;white-space:normal;font-size:12px;color:var(--muted,#6b7280)}`;document.head.appendChild(css);
const hook=()=>{if(!window.SRP||!SRP.alertHTML||SRP.alertHTML._sau)return false;const o=SRP.alertHTML;SRP.alertHTML=function(c){let h="";try{h=SAU.html(c)}catch(e){}return h+o(c)};SRP.alertHTML._sau=1;return true};
if(!hook()){let t=0;const iv=setInterval(()=>{if(hook()||++t>40)clearInterval(iv)},250)}
})();
