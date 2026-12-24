/* 🎒 साथी को दिया माल (11-12-2026, विक्रम जी: "साथियों को दिए सामान का हिसाब: कितना दिया, कितना बिका, कितना बचना चाहिए,
   गिनती में कितना मिला — कमी किसके नाम, कितने ₹") — window.SDN
   जैसे: स्टॉल/काउंटर/फेरी के लिए किसी साथी को 40 पैकेट दिए → वह अपने नाम से बिल बनाता है → शाम को बचा हुआ गिनकर लिखा जाता है।
   बिका = उसी दिन उसी साथी के नाम के बिल (रद्द छोड़कर, पैकेट → पीस), "दिया" के समय के बाद के।
   बचना चाहिए = दिया − वापस गोदाम में − बिका।  कमी = बचना चाहिए − गिनती में मिला  → ₹ = कमी × बिक्री भाव (₹ सिर्फ़ मालिक को)।
   डेटा: days/<d>/meta/dena {ev:{<id>:{k:give|back|count, who, iid, q, ts, bn}}} (set merge — नए Firestore नियम नहीं, जैसे तिजोरी)।
   कुछ मिटता नहीं: गलत एंट्री = void:true (सिर्फ़ मालिक)। साथी सिर्फ़ अपने नाम का हिसाब देखे। जाँच: tests/galla.py (SDN) */
window.SDN=(function(){const SDN={D:{},_ld:{}};
const n=v=>{const x=parseFloat(v);return isFinite(x)?x:0},R2=v=>Math.round(n(v)*1000)/1000;
const E=s=>typeof esc==="function"?esc(s):String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const RS=v=>typeof rs==="function"?rs(v):"₹"+Math.round(v);
const T=()=>typeof today==="function"?today():new Date().toISOString().slice(0,10);
const own=()=>typeof S!=="undefined"&&!!S.isOwner;
const me=()=>typeof biller==="function"?(biller()||""):"";
const IT=id=>typeof item==="function"?item(id):((S.items||[]).find(x=>x.id===id)||null);
const nm=it=>it?(window.SE&&SE.capNm?SE.capNm(it.short||it.name):(it.short||it.name)):"?";
const LG=(k,d)=>{try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch(e){return d}},LP=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const ref=d=>{try{return typeof S!=="undefined"&&!S.demo&&S.db?S.db.doc("days/"+d+"/meta/dena"):null}catch(e){return null}};
SDN.day=d=>{if(!SDN.D[d])SDN.D[d]=LG("se_dena_"+d,{ev:{}})||{ev:{}};return SDN.D[d]};
const merge=(d,ev)=>{const D=SDN.day(d);for(const [k,v] of Object.entries(ev||{}))D.ev[k]={...(D.ev[k]||{}),...v};LP("se_dena_"+d,D)};
SDN.load=async function(d,force){d=d||T();if(!force&&SDN._ld[d]&&Date.now()-SDN._ld[d]<60000)return SDN.day(d);const r=ref(d);
  if(r){try{const s=await r.get();if(s&&s.exists)merge(d,(s.data()||{}).ev);SDN._ld[d]=Date.now()}catch(e){}}return SDN.day(d)};
SDN.flush=function(){const q=LG("se_denaq",[]);if(!q.length)return;const rest=[],P=[];
  for(const x of q){const r=ref(x.d);if(!r){rest.push(x);continue}P.push(r.set({ev:{[x.id]:x.e}},{merge:true}).catch(()=>rest.push(x)))}Promise.all(P).then(()=>LP("se_denaq",rest))};
SDN.put=function(e,d){d=d||T();const id=e.id||("e"+Date.now().toString(36)+Math.random().toString(36).slice(2,6));const x={...e};delete x.id;merge(d,{[id]:x});
  const r=ref(d);if(r){const q=LG("se_denaq",[]);q.push({d,id,e:x});LP("se_denaq",q);r.set({ev:{[id]:x}},{merge:true}).then(()=>LP("se_denaq",LG("se_denaq",[]).filter(y=>y.id!==id))).catch(()=>{})}
  return id};
SDN.evs=d=>Object.entries(SDN.day(d||T()).ev||{}).map(([id,e])=>({id,...e})).filter(e=>e&&!e.void&&e.ts).sort((a,b)=>a.ts-b.ts);
const toPc=(id,q)=>typeof packMap==="function"?packMap(id,q):[id,q];
/* हिसाब: हर (साथी, सामान) की एक पंक्ति */
SDN.calc=function(d){d=d||T();const M={};const k=(w,i)=>w+"|"+i;
  for(const e of SDN.evs(d)){const o=M[k(e.who,e.iid)]||(M[k(e.who,e.iid)]={who:e.who,iid:e.iid,give:0,back:0,cnt:null,cntTs:0,t0:e.ts,sold:0});
    if(e.k==="give")o.give=R2(o.give+n(e.q));else if(e.k==="back")o.back=R2(o.back+n(e.q));else if(e.k==="count"&&e.ts>=o.cntTs){o.cnt=n(e.q);o.cntTs=e.ts}}
  const B=((typeof S!=="undefined"&&S.billsDate===d?S.dayBills:[])||[]).filter(b=>!b.cancelled&&!(b.pending&&!b.no));
  for(const o of Object.values(M)){for(const b of B){if((b.byName||"")!==o.who||(b.ts||0)<o.t0)continue;
      for(const l of b.lines||[]){if(!l.id)continue;const [p,q]=toPc(l.id,n(l.qty));if(p===o.iid)o.sold=R2(o.sold+q)}}
    o.exp=R2(o.give-o.back-o.sold);o.short=o.cnt==null?null:R2(o.exp-o.cnt);const it=IT(o.iid);o.nm=nm(it);o.rate=n(it&&(it.sale||it.mrp));o.amt=o.short>0?Math.round(o.short*o.rate):0}
  let L=Object.values(M);if(!own())L=L.filter(o=>o.who===me());return L.sort((a,b)=>a.who.localeCompare(b.who)||b.amt-a.amt)};
/* ऑडिटर कार्ड के लिए: साथी-वार कमी */
SDN.short=function(d){const P={};for(const o of SDN.calc(d))if(o.short>0){const p=P[o.who]||(P[o.who]={who:o.who,n:0,amt:0,why:[]});p.n++;p.amt+=o.amt;p.why.push(o.nm+" "+o.short+" कम")}return Object.values(P)};
const people=()=>{const s=new Set(((S.settings||{}).billers||[]).map(b=>b&&b.name||b).filter(x=>typeof x==="string"&&x));for(const e of SDN.evs())s.add(e.who);return [...s]};
const F={who:"",iid:"",q:"",qs:"",k:"give"};
function find(q){q=String(q||"").trim().toLowerCase();if(q.length<2)return [];const L=(S.items||[]).filter(it=>it&&it.active!==false&&((it.name||"")+" "+(it.short||"")+" "+(it.hi||"")+" "+(it.code||"")+" "+(it.bc||"")).toLowerCase().includes(q)).slice(0,8);return window.SKO?SKO.or(L,q,i=>!i.virtual,8):L}
function rowsHTML(){const L=SDN.calc();if(!L.length)return `<p class="note">आज किसी साथी को माल नहीं दिया गया।</p>`;const O=own();let last="";
  return `<div class="sdn-w"><table class="sdn-t"><thead><tr><th>सामान</th><th>दिया</th><th>बिका</th><th>बचना चाहिए</th><th>मिला</th><th>कमी</th></tr></thead><tbody>${L.map(o=>{const h=o.who!==last?`<tr class="sdn-p"><th colspan="6">👤 ${E(o.who)}</th></tr>`:"";last=o.who;
    const sh=o.short==null?`<td class="sdn-0">गिनती बाकी</td>`:o.short>0?`<td class="sdn-r">${o.short}${O&&o.amt?`<small>${RS(o.amt)}</small>`:""}</td>`:o.short<0?`<td>+${-o.short}</td>`:`<td class="sdn-g">✓</td>`;
    return h+`<tr><th>${E(o.nm)}</th><td>${o.give}${o.back?`<small>−${o.back} वापस</small>`:""}</td><td>${o.sold}</td><td><b>${o.exp}</b></td><td>${o.cnt==null?"—":o.cnt}</td>${sh}</tr>
      <tr class="sdn-a"><td colspan="6"><input class="inp" inputmode="decimal" data-sdnc="${E(o.who)}|${E(o.iid)}" placeholder="गिनकर लिखें" aria-label="${E(o.nm)} कितना मिला"><button type="button" class="chip" data-sdncs="${E(o.who)}|${E(o.iid)}">🔢 गिनती सेव</button><button type="button" class="chip" data-sdnb="${E(o.who)}|${E(o.iid)}">↩ वापस गोदाम</button></td></tr>`}).join("")}</tbody></table></div>${O?(()=>{const t=SDN.short().reduce((a,p)=>a+p.amt,0);return t?`<div class="warn" style="border-color:#dc2626;color:#b91c1c">कुल कमी ${RS(t)} — ${SDN.short().map(p=>E(p.who)+" "+RS(p.amt)).join(" · ")}</div>`:""})():""}`}
function draw(){const P=people(),R=find(F.qs);
  $("#sheet").innerHTML=`<div class="scrim" data-close><div class="sheet px sdn-sh" role="dialog" aria-label="साथी को दिया माल"><div class="grab"></div>
  <div class="sh-head"><div><h3>🎒 साथी को दिया माल</h3><span class="note">दिया → बिका → बचना चाहिए → गिनती में मिला</span></div><button class="x" data-close aria-label="बंद करें">✕</button></div>
  <details class="sdn-add"${SDN.evs().length?"":" open"}><summary>➕ माल दिया</summary>
    <div class="seg">${P.map(p=>`<button type="button" class="chip" data-sdnw="${E(p)}" aria-pressed="${F.who===p}">${E(p)}</button>`).join("")}</div>
    <label class="fld">किसको (नाम)<input class="inp" id="sdnWho" value="${E(F.who)}" placeholder="जैसे मुकेश भाई"></label>
    <label class="fld">कौन-सा सामान<input class="inp" id="sdnQ" value="${E(F.qs)}" placeholder="नाम / कोड लिखें" autocomplete="off"></label>
    ${R.length?`<div class="sdn-res">${R.map(it=>`<button type="button" class="chip" data-sdni="${E(it.id)}" aria-pressed="${F.iid===it.id}">${E(nm(it))}</button>`).join("")}</div>`:""}
    ${F.iid?`<p class="note">चुना: <b>${E(nm(IT(F.iid)))}</b></p>`:""}
    <label class="fld">कितने (पीस)<input class="inp" id="sdnN" inputmode="decimal" value="${E(F.q)}" placeholder="जैसे 40"></label>
    <button class="big" data-sdngive>✓ दिया — दर्ज करें</button></details>
  ${rowsHTML()}</div></div>`}
SDN.open=async function(){if(typeof S==="undefined")return;SDN.flush();F.who=own()?F.who:me();draw();await SDN.load(T(),true);if(document.querySelector(".sdn-sh"))draw()};
document.addEventListener("input",e=>{const t=e.target;if(!t.closest||!t.closest(".sdn-sh"))return;
  if(t.id==="sdnWho")F.who=t.value;if(t.id==="sdnN")F.q=t.value;if(t.id==="sdnQ"){F.qs=t.value;const p=t.selectionStart;draw();const x=$("#sdnQ");if(x){x.focus();try{x.setSelectionRange(p,p)}catch(_){}}}});
document.addEventListener("click",e=>{const t=e.target;if(!t.closest||!t.closest(".sdn-sh"))return;let b;
  if(t.matches("[data-close]")){if(typeof closeSheet==="function")closeSheet();return}
  if(b=t.closest("[data-sdnw]")){F.who=b.dataset.sdnw;draw();return}
  if(b=t.closest("[data-sdni]")){F.iid=b.dataset.sdni;draw();return}
  if(t.closest("[data-sdngive]")){const who=String(F.who).trim().slice(0,30),q=n(F.q);
    if(!who){toast("किसको दिया — नाम लिखें");return}if(!F.iid){toast("कौन-सा सामान — खोजकर चुनें");return}if(!(q>0)){toast("कितने — यह लिखें");return}
    SDN.put({k:"give",who,iid:F.iid,q,ts:Date.now(),bn:me()});toast("✓ "+who+" को "+q+" "+nm(IT(F.iid))+" दर्ज");F.iid="";F.q="";F.qs="";draw();return}
  const kc=t.closest("[data-sdncs]"),kb=t.closest("[data-sdnb]");if(!kc&&!kb)return;const key=(kc||kb).dataset[kc?"sdncs":"sdnb"],[who,iid]=key.split("|");
  const inp=document.querySelector(`[data-sdnc="${CSS.escape(key)}"]`),v=inp?String(inp.value).trim():"";
  if(v===""||!(n(v)>=0)){toast(kc?"कितना मिला — गिनकर लिखें (0 भी चलेगा)":"कितना वापस गोदाम में रखा — लिखें");return}
  if(kb&&!(n(v)>0)){toast("कितना वापस — लिखें");return}
  SDN.put({k:kc?"count":"back",who,iid,q:n(v),ts:Date.now(),bn:me()});toast(kc?"✓ गिनती दर्ज":"✓ वापस दर्ज");draw()});
const css=document.createElement("style");css.textContent=`.sdn-w{overflow-x:auto;margin-top:8px}.sdn-t{border-collapse:collapse;width:100%;font-size:13px}.sdn-t th,.sdn-t td{padding:5px 6px;border-bottom:1px solid var(--line,#e5e7eb);text-align:center}.sdn-t tbody th{text-align:left;font-weight:700}.sdn-t small{display:block;font-size:11px;opacity:.8}.sdn-p th{background:var(--soft,#eef2ff);text-align:left}.sdn-r{color:#fff;background:var(--red,#dc2626);font-weight:800;border-radius:6px}.sdn-g{color:var(--green,#16a34a);font-weight:800}.sdn-0{opacity:.6;font-size:12px}.sdn-a td{text-align:left;border-bottom:2px solid var(--line,#e5e7eb)}.sdn-a .inp{width:110px;display:inline-block;margin-right:6px}.sdn-a .chip{margin:2px}.sdn-res{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0}.sdn-add summary{font-weight:800;padding:8px 0;cursor:pointer}`;document.head.appendChild(css);
const reg=()=>{if(window.SMN&&SMN.ACTS&&!SMN.ACTS.some(a=>a.k==="sdn")){SMN.ACTS.push({k:"sdn",i:"🎒",t:"साथी को दिया माल",d:"दिया · बिका · बचना चाहिए · गिनती में मिला · कमी",g:"roz",run:()=>SDN.open(),need:"SDN",kw:"saathi maal diya stall counter pheri ginti kami स्टॉल काउंटर कमी"});return true}return false};
if(!reg()){let t=0;const iv=setInterval(()=>{if(reg()||++t>40)clearInterval(iv)},250)}
setTimeout(()=>{try{if(own())SDN.load(T())}catch(e){}},6000);
return SDN})();
