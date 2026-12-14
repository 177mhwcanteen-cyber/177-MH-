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
/* 📦 12-12 (विक्रम जी): मिठाई डिब्बों में गिनें — "काजू कतली 250 ग्राम के 10 डिब्बे, गुलाब जामुन 1 किलो के 3 + आधा किलो के 6"
   किलो वाले सामान की गिनती के खाने के पास "📦 डिब्बे गिनें" → हर साइज़ का −/n/+ + खुला ग्राम → कुल किलो उसी खाने में।
   SMP.btn(it,"#खाने-का-selector") · साइज़: it.pks (ग्राम) या 250/500/1000 + फोन में जोड़े (se_mpk_<id>) */
const SMP=window.SMP={};
SMP.sizes=function(it){let L=[];try{L=(Array.isArray(it&&it.pks)?it.pks:[]).map(Number).filter(x=>x>0)}catch(e){}
  try{L=L.concat(JSON.parse(localStorage.getItem("se_mpk_"+(it&&it.id))||"[]"))}catch(e){}
  if(!L.length)L=[250,500,1000];return [...new Set(L.map(x=>Math.round(+x)))].filter(x=>x>=10&&x<=20000).sort((a,b)=>a-b).slice(0,6)};
SMP.total=(cnt,loose)=>R3(Object.entries(cnt||{}).reduce((a,[g,n])=>a+(+g)*(+n||0),0)/1000+(+loose||0)/1000);
SMP.btn=(it,sel)=>it&&it.unit==="kg"?`<button type="button" class="mpk-b" data-mpkb="${String(it.id).replace(/"/g,"")}" data-mpkt="${String(sel).replace(/"/g,"&quot;")}">📦 डिब्बे गिनें</button>`:"";
const gl=g=>g>=1000?(g%1000?(g/1000)+" किलो":(g/1000)+" किलो"):g+" ग्रा.";
SMP.open=function(it,target){if(!it)return;const sz=SMP.sizes(it),st={c:{},l:0};
  const o=document.createElement("div");o.className="mpk-sc";o.setAttribute("role","dialog");o.setAttribute("aria-label",(it.name||"")+" — डिब्बे गिनें");
  const nm=(typeof SE!=="undefined"&&SE.capNm)?SE.capNm(it.name||""):(it.name||"");const esc_=x=>String(x).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  const draw=()=>{const t=SMP.total(st.c,st.l);o.innerHTML=`<div class="mpk-p"><div class="mpk-h"><b>📦 ${esc_(nm)}</b><button type="button" class="mpk-x" data-mpkx aria-label="बंद करें">✕</button></div>
    <p class="mpk-tip">हर साइज़ के कितने डिब्बे हैं — दबाकर गिनें</p>
    ${sz.map(g=>`<div class="mpk-r"><span><b>${gl(g)}</b><small>का डिब्बा</small></span><button type="button" data-mpkd="${g}|-1" aria-label="${gl(g)} एक कम">−</button><input inputmode="numeric" data-mpkn="${g}" value="${st.c[g]||""}" placeholder="0" aria-label="${gl(g)} के कितने डिब्बे"><button type="button" data-mpkd="${g}|1" aria-label="${gl(g)} एक और">＋</button></div>`).join("")}
    <div class="mpk-r l"><span><b>खुला</b><small>ग्राम में</small></span><input inputmode="numeric" data-mpkl value="${st.l||""}" placeholder="0" aria-label="खुली मिठाई ग्राम में"></div>
    <details class="mpk-add"><summary>➕ दूसरा साइज़</summary><div class="mpk-r"><input inputmode="numeric" data-mpknew placeholder="जैसे 400 (ग्राम)" aria-label="नया डिब्बा साइज़ ग्राम में"><button type="button" data-mpkadd>जोड़ें</button></div></details>
    <div class="mpk-t" aria-live="polite">कुल <b>${t>0?SWT.text(t):"0"}</b></div>
    <button type="button" class="big" data-mpkok ${t>0||Object.keys(st.c).length?"":"disabled"}>✓ ${t>0?SWT.lbl(t)[0]+" भरें":"गिनती लिखें"}</button></div>`};
  const upd=()=>{const t=SMP.total(st.c,st.l),tb=o.querySelector(".mpk-t b"),ok=o.querySelector("[data-mpkok]");if(tb)tb.textContent=t>0?SWT.text(t):"0";if(ok){ok.disabled=false;ok.textContent="✓ "+(t>0?SWT.lbl(t)[0]+" भरें":"0 भरें")}};
  draw();document.body.appendChild(o);
  o.addEventListener("input",e=>{const x=e.target;if(x.dataset.mpkn){st.c[x.dataset.mpkn]=Math.max(0,parseInt(x.value)||0);upd()}if(x.hasAttribute("data-mpkl")){st.l=Math.max(0,parseFloat(x.value)||0);upd()}});
  o.addEventListener("click",e=>{if(e.target===o){o.remove();return}const b=e.target.closest("button");if(!b)return;
    if(b.hasAttribute("data-mpkx")){o.remove();return}
    if(b.dataset.mpkd){const [g,d]=b.dataset.mpkd.split("|");st.c[g]=Math.max(0,(st.c[g]||0)+(+d));const i=o.querySelector(`[data-mpkn="${g}"]`);if(i)i.value=st.c[g]||"";upd();return}
    if(b.hasAttribute("data-mpkadd")){const v=Math.round(parseFloat((o.querySelector("[data-mpknew]")||{}).value)||0);if(v>=10){try{const k="se_mpk_"+it.id,L=JSON.parse(localStorage.getItem(k)||"[]");L.push(v);localStorage.setItem(k,JSON.stringify(L.slice(-4)))}catch(x){}sz.splice(0,sz.length,...SMP.sizes(it));draw()}return}
    if(b.hasAttribute("data-mpkok")){const t=SMP.total(st.c,st.l);const el=typeof target==="string"?document.querySelector(target):target;
      if(el){el.value=String(t);el.dispatchEvent(new Event("input",{bubbles:true}));el.dispatchEvent(new Event("change",{bubbles:true}));try{el.focus()}catch(x){}}
      SMP.last={id:it.id,c:{...st.c},l:st.l,kg:t};o.remove();try{toast("📦 "+SWT.text(t)+" भरा")}catch(x){}}});
  setTimeout(()=>{const i=o.querySelector("[data-mpkn]");if(i)i.focus()},40)};
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-mpkb]");if(!b)return;e.preventDefault();e.stopPropagation();
  const it=(typeof S!=="undefined"&&S.items||[]).find(i=>i.id===b.dataset.mpkb);SMP.open(it,b.dataset.mpkt)},true);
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
/* 📦 डिब्बे गिनें */
.mpk-b{display:inline-flex;align-items:center;justify-content:center;min-height:40px;padding:4px 12px;border-radius:12px;border:1.5px solid var(--haldi,#ff7a1a);background:var(--surface,#fff);color:var(--ink);font:inherit;font-weight:800;font-size:14px;cursor:pointer}
.mpk-sc{position:fixed;inset:0;z-index:9998;background:rgba(10,20,50,.45);display:grid;place-items:end center}
.mpk-p{width:min(440px,100%);max-height:92vh;overflow:auto;background:var(--surface,#fff);color:var(--ink);border-radius:20px 20px 0 0;padding:14px 14px 18px;display:grid;gap:8px;box-shadow:0 -8px 30px rgba(0,0,0,.25)}
.mpk-h{display:flex;align-items:center;gap:8px}.mpk-h b{flex:1;font-size:17px}.mpk-x{min-width:40px;min-height:40px;border-radius:12px;border:1px solid var(--line);background:none;color:var(--ink);font-size:18px}
.mpk-tip{margin:0;font-size:13px;color:var(--muted)}
.mpk-r{display:grid;grid-template-columns:minmax(0,1fr) 46px 76px 46px;gap:6px;align-items:center}.mpk-r>span{display:grid;line-height:1.15}.mpk-r>span b{font-size:17px}.mpk-r>span small{font-size:12px;color:var(--muted)}
.mpk-r>button{min-height:46px;border-radius:12px;border:1.5px solid var(--line);background:var(--bg);color:var(--ink);font-size:22px;font-weight:800}
.mpk-r input{min-height:46px;width:100%;box-sizing:border-box;border-radius:12px;border:1.5px solid var(--line);background:var(--surface);color:var(--ink);text-align:center;font-size:20px;font-weight:800}
.mpk-r.l{grid-template-columns:minmax(0,1fr) 168px}.mpk-add .mpk-r{grid-template-columns:minmax(0,1fr) 90px}.mpk-add summary{min-height:38px;display:flex;align-items:center;font-weight:700;cursor:pointer}
.mpk-t{padding:8px 12px;border-radius:12px;background:var(--bg);font-size:15px}.mpk-t b{font-size:18px}
/* ट्रे का ⚖️ बटन: ऊपर नाम, नीचे ग्राम */
html body #ctray .ctq button.w.w2{display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1.1;gap:1px;padding:3px 8px;min-height:40px}
html body #ctray .ctq button.w.w2 b{font-size:14px;font-weight:900;white-space:nowrap}html body #ctray .ctq button.w.w2 small{font-size:11px;font-weight:700;opacity:.8;white-space:nowrap}
`;document.head.appendChild(css);
})();
