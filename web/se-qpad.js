/* 🔢 गिनती-पैड (08-12-2026 रात, विक्रम जी: "15 थैली = 15 बार + नहीं; बीच के अंक पर टैप करके सीधा 15") — window.SQP
   • टाइल का बीच वाला अंक [data-qo] और नीचे ट्रे का अंक [data-ctq] → छोटा पॉपअप: बड़ा अंक + 1-9 · ⌫ · 0 · ✓ + झटपट ×2…×24
   • सिर्फ़ पीस वाला सामान; किलो/वज़न पहले जैसा ⚖️ (openQty)। ✓ = setQty (0 = हटे, rmLog)। फ़ोन का कीबोर्ड नहीं खुलता।
   • − और + के बीच जगह, बीच का अंक चौड़ा (CSS नीचे)।
   ब्योरा docs/गिनती-पैड-और-छोटा-XYZ-प्रॉम्प्ट-08-12.txt; जाँच tests/qpad.py */
(function(){
if(window.SQP)return;
const SQP=window.SQP={};
const H=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const RS=x=>"₹"+(Math.round(x*100)/100).toLocaleString("en-IN");
const st={id:null,v:"",fresh:true,cur:0,rate:0};
SQP.QUICK=[2,5,10,12,24];
const line=id=>(S.cart||[]).find(l=>l.id===id&&!l.changed&&!l.free&&!l.pcs);
function draw(){const d=document.getElementById("qpNum");if(!d)return;const n=st.v===""?0:+st.v;
  d.textContent=st.v===""?"0":st.v;d.classList.toggle("ph",st.fresh);
  const t=document.getElementById("qpTot");if(t)t.textContent=n>0?`${n} × ${RS(st.rate)} = ${RS(n*st.rate)}`:"0 = सामान बिल से हटेगा";
  const ok=document.querySelector("[data-qpok]");if(ok)ok.classList.toggle("rm",!(n>0))}
SQP.open=function(id){const it=typeof item==="function"?item(id):null;if(!it)return false;
  const l=line(id),sh=document.getElementById("sheet");if(!sh)return false;
  st.id=id;st.cur=l?+l.qty:0;st.v=String(st.cur||"");st.fresh=true;st.rate=l?+l.rate:(+it.sale||+it.price||0);
  const nm=(window.SE&&SE.capNm)?SE.capNm(it.short||it.name):(it.short||it.name);
  sh.innerHTML=`<div class="scrim" data-close><div class="sheet px qp-sh" role="dialog" aria-label="${H(nm)} — गिनती लिखें"><div class="grab"></div>
  <div class="qp-h"><div class="qp-nm"><b>${H(nm)}</b><small>${RS(st.rate)} / ${H(it.unit||"pc")} · अभी ${st.cur||0}</small></div><button class="x" data-close aria-label="बंद करें">✕</button></div>
  <div class="qp-show"><span id="qpNum" aria-live="polite"></span><small id="qpTot"></small></div>
  <div class="qp-q">${SQP.QUICK.map(n=>`<button type="button" data-qpset="${n}">${n}</button>`).join("")}</div>
  <div class="qp-keys">${[1,2,3,4,5,6,7,8,9].map(n=>`<button type="button" data-qpk="${n}">${n}</button>`).join("")}<button type="button" data-qpb aria-label="एक अंक मिटाएँ">⌫</button><button type="button" data-qpk="0">0</button><button type="button" class="ok" data-qpok aria-label="पक्का">✓</button></div></div></div>`;
  sh.onclick=e=>{if(e.target.matches("[data-close]")||e.target.closest(".x[data-close]"))closeSheet()};
  draw();return true};
SQP.key=function(k){if(k==="b"){st.v=st.fresh?"":st.v.slice(0,-1);st.fresh=false}
  else{const s=(st.fresh?"":st.v)+k;st.v=String(Math.min(9999,parseInt(s,10)||0));if(st.v==="0")st.v="";st.fresh=false}draw()};
SQP.ok=function(){const n=st.v===""?0:Math.max(0,parseInt(st.v,10)||0),id=st.id;closeSheet();if(!id)return;
  if(n===st.cur){try{cartTouched(id)}catch(e){}return}
  if(!(n>0)){const l=line(id);if(l&&typeof rmLog==="function")rmLog({...l})}
  setQty(id,n);try{beep(true)}catch(e){}};
document.addEventListener("click",e=>{const t=e.target;if(!(t instanceof Element))return;let b;
  if((b=t.closest("#grid [data-qo]"))){const it=item(b.dataset.qo);if(it&&isPc(it.unit)){e.stopPropagation();e.preventDefault();SQP.open(it.id)}return}
  if((b=t.closest("#ctray [data-ctq]"))){e.stopPropagation();e.preventDefault();SQP.open(b.dataset.ctq);return}
  if(!t.closest(".qp-sh"))return;
  if((b=t.closest("[data-qpk]"))){SQP.key(b.dataset.qpk);return}
  if(t.closest("[data-qpb]")){SQP.key("b");return}
  if((b=t.closest("[data-qpset]"))){st.v=b.dataset.qpset;st.fresh=false;draw();return}
  if(t.closest("[data-qpok]")){SQP.ok();return}},true);
/* बाहरी कीबोर्ड/लैपटॉप पर भी */
document.addEventListener("keydown",e=>{if(!document.querySelector(".qp-sh"))return;
  if(/^[0-9]$/.test(e.key)){SQP.key(e.key);e.preventDefault()}else if(e.key==="Backspace"){SQP.key("b");e.preventDefault()}else if(e.key==="Enter"){SQP.ok();e.preventDefault()}},true);

const css=document.createElement("style");css.textContent=`
/* टाइल: [−]  [ अंक ]  [+] — बीच में जगह, अंक चौड़ा और साफ़ (टैप = पैड) */
html body #grid.grid .card .cstep{gap:3px;padding:0;margin-left:4px;margin-right:4px}
html body #grid .card .cstep button{width:30px!important;min-width:30px}
html body #grid .card .cstep b{flex:1 1 auto;min-width:28px;margin:0!important;border-radius:8px;background:#fff!important;color:#14532d!important;font-weight:900;font-size:17px!important;box-shadow:inset 0 -2px 0 rgba(20,83,45,.18);cursor:pointer;font-variant-numeric:tabular-nums}
html body #grid .card .cstep button{flex:none}
/* ट्रे: अंक डिब्बे में, − + से 4px दूर */
html body #ctray .ctr .ctq{gap:4px;padding:2px;overflow:visible}
html body #ctray .ctr .ctq b[data-ctq]{min-width:44px;height:30px;line-height:30px;border-radius:8px;border:1.5px solid var(--leaf,#16a34a);background:var(--surface,#fff);font-size:16px!important;font-weight:900;cursor:pointer;font-variant-numeric:tabular-nums}
html body #ctray .ctr .ctq button{border-radius:8px}
html body #ctray .ctr.ctbig .ctq b[data-ctq]{min-width:52px;height:34px;line-height:34px;font-size:18px!important}
/* पैड */
.qp-sh{padding-bottom:max(12px,env(safe-area-inset-bottom))}
.qp-h{display:flex;align-items:flex-start;gap:8px;margin:2px 0 6px}.qp-nm{flex:1;min-width:0}.qp-nm b{display:block;font-size:16px;font-weight:900;line-height:1.25;word-break:break-word}.qp-nm small{font-size:12.5px;color:var(--muted)}
.qp-show{display:flex;flex-direction:column;align-items:center;border-radius:14px;background:var(--bg,#f3f4fa);padding:6px 10px 8px;margin-bottom:8px}
.qp-show span{font:900 42px/1.1 "Baloo 2",system-ui;color:var(--ink);font-variant-numeric:tabular-nums;min-height:46px}
.qp-show span.ph{color:var(--muted)}.qp-show small{font-size:13px;font-weight:700;color:var(--muted)}
.qp-q{display:flex;gap:6px;margin-bottom:8px}.qp-q button{flex:1;min-height:40px;border-radius:10px;border:1.5px solid var(--line);background:var(--surface);color:var(--ink);font-weight:800;font-size:15px}
.qp-q button::before{content:"×";opacity:.55;margin-right:1px}
.qp-keys{display:grid;grid-template-columns:repeat(3,1fr);gap:7px}
.qp-keys button{min-height:50px;border-radius:12px;border:0;background:var(--surface);color:var(--ink);font:800 22px/1 system-ui;box-shadow:0 1px 0 var(--line),0 0 0 1px var(--line) inset}
.qp-keys button:active{transform:scale(.96)}
.qp-keys .ok{background:var(--leaf,#16a34a);color:#fff;box-shadow:none}.qp-keys .ok.rm{background:var(--danger,#c42f28)}
`;document.head.appendChild(css);
})();
