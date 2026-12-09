/* ⚖️ वज़न की गलती का पहरा (09-12-2026, विक्रम जी — बिल L08-P4-9: "250kg × 840 = ₹2,10,000") — window.SWT
   • वज़न-खाना ग्राम में: "250" = 250 ग्राम, छोटा अंक (<10) = किलो ("1.5" = डेढ़ किलो)  — SWT.parse
   • नाम: पाव/आधा/पौना/1/डेढ़/2/ढाई किलो + नीचे ग्राम — SWT.lbl (ट्रे का ⚖️ बटन, वज़न-पॉपअप की पट्टी)
   • पहरा: 5 किलो+ या ₹5,000+ की पंक्ति = दोबारा दबाना (index.html openQty); बिल सेव से पहले 20 किलो+ = रुककर पूछे (SWT.check)
   ब्योरा docs/वज़न-गलती-पहरा-प्रॉम्प्ट-09-12.txt; जाँच tests/wt.py */
(function(){
if(window.SWT)return;
const SWT=window.SWT={BIG_KG:5,BIG_AMT:5000,STOP_KG:20};
const R3=x=>Math.round(x*1000)/1000;
const NM={0.25:"पाव किलो",0.5:"आधा किलो",0.75:"पौना किलो",1:"1 किलो",1.5:"डेढ़ किलो",2:"2 किलो",2.5:"ढाई किलो"};
/* लिखा हुआ → किलो: 10 या ज़्यादा = ग्राम, उससे कम = किलो */
SWT.parse=function(v){const x=parseFloat(String(v==null?"":v).replace(",","."));if(!(x>0))return 0;return R3(x>=10?x/1000:x)};
SWT.grams=q=>Math.round((+q||0)*1000);
/* [बड़ा, छोटा] */
SWT.lbl=function(q){q=R3(+q||0);if(!(q>0))return ["0","0 ग्राम"];const g=SWT.grams(q);
  if(NM[q])return [NM[q],g+" ग्राम"];
  if(q<1)return [g+" ग्राम",q.toFixed(3)+" किलो"];
  return [(+q.toFixed(3))+" किलो",g+" ग्राम"]};
SWT.text=q=>{const [a,b]=SWT.lbl(q);return a+" · "+b};
SWT.big=(q,amt)=>(+q||0)>SWT.BIG_KG||(+amt||0)>SWT.BIG_AMT;
/* बिल सेव से पहले: बहुत भारी किलो-पंक्ति = एक बार रोको (8 सेकंड में फिर दबाएँ तो जाने दो) */
SWT.check=function(lines){const L=(lines||[]).filter(l=>l&&l.unit==="kg"&&(+l.qty||0)>SWT.STOP_KG);if(!L.length)return true;
  const key=L.map(l=>l.id+":"+l.qty).join("|");if(SWT._ok&&SWT._ok.k===key&&Date.now()-SWT._ok.t<8000){SWT._ok=null;return true}
  SWT._ok={k:key,t:Date.now()};const l=L[0];
  const msg=`⚠ ${(l.realName||l.name||"")} — ${(+l.qty)} किलो = ₹${Math.round(+l.amt||0).toLocaleString("en-IN")} — बहुत ज़्यादा! ग्राम तो नहीं था? ठीक करें, या सही है तो 8 सेकंड में फिर दबाएँ`;
  try{toast(msg)}catch(e){}try{if(typeof beep==="function")beep(false)}catch(e){}return false};
if(typeof saveBill==="function"){const _s=saveBill;saveBill=async function(){try{if(!SWT.check(S.cart))return}catch(e){}return _s.apply(this,arguments)}}
const css=document.createElement("style");css.textContent=`
/* वज़न-पॉपअप: नीचे बड़ी पट्टी "= आधा किलो · 500 ग्राम · ₹420" */
.wt-say{display:flex;align-items:baseline;flex-wrap:wrap;gap:4px 8px;margin:2px 0 0;padding:8px 12px;border-radius:12px;background:var(--wt-bg,#e7f6ec);color:var(--wt-ink,#14532d);font-weight:800}
.wt-say b{font-size:20px;font-weight:900}.wt-say small{font-size:14px;font-weight:700;opacity:.85}.wt-say em{font-style:normal;margin-left:auto;font-size:17px;font-weight:900}
.wt-say.warn{background:#fde8e6;color:#8f1d16}.wt-say.idle{background:var(--bg,#f3f4fa);color:var(--muted);font-weight:700;font-size:13.5px}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]) .wt-say{background:#123321;color:#b9f2cd}:root:not([data-theme="light"]) .wt-say.warn{background:#3d1512;color:#ffc9c2}}
:root[data-theme="dark"] .wt-say{background:#123321;color:#b9f2cd}:root[data-theme="dark"] .wt-say.warn{background:#3d1512;color:#ffc9c2}
/* झटपट वज़न: दो लाइन */
html body .qpop .qchips2.one:has(.wt2){flex-wrap:wrap;overflow:visible}
html body .qpop .qchips2.one:has(.wt2)>button{flex:1 1 22%;min-width:0}
html body .qpop .qchips2 .wt2{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;line-height:1.1;padding:6px 2px!important;min-height:46px}
.qchips2 .wt2 b{font-size:14px;font-weight:900;white-space:nowrap}.qchips2 .wt2 small{font-size:11.5px;font-weight:700;color:var(--muted)}
html body .qpop [data-add].wt-warn{background:var(--danger,#c42f28)!important;color:#fff!important}
/* ट्रे का ⚖️ बटन: ऊपर नाम, नीचे ग्राम */
html body #ctray .ctq button.w.w2{display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1.1;gap:1px;padding:3px 8px;min-height:40px}
html body #ctray .ctq button.w.w2 b{font-size:14px;font-weight:900;white-space:nowrap}html body #ctray .ctq button.w.w2 small{font-size:11px;font-weight:700;opacity:.8;white-space:nowrap}
`;document.head.appendChild(css);
})();
