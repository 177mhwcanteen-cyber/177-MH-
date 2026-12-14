/* 💡 सलाह — फेज़-2 के 7 सुझाव (14-12-2026, विक्रम जी: "इन सबके लिए मेरी हाँ है"; docs/सुझाव-14-12.md) — window.SSL
   नया पन्ना नहीं: 📦 इन्वेंट्री-केंद्र (SIV) में मालिक का एक टैब "💡 सलाह", सात डिब्बे, बड़े बटन:
   ⏳ पहले बेचो (सुझाव 2, खेप की pexp) · 🧹 मरा माल + कंपनी कितनी बार घूमी (9) · 🤝 अक्सर साथ बिकते हैं (12) ·
   🔁 फिर से वही मँगाओ (13, माँग-थैले में) · 🍬 कल कितना बनाना है (7, हफ़्ते का वही दिन × आयोजन) ·
   😴 सोए ग्राहक को उसकी पसंद (5, संदेश पहले दिखे, भेजना मालिक खुद WhatsApp में) · 📅 आयोजन-कैलेंडर (11, settings/main.ev)।
   ⚠ नियम 16: कोई रोक नहीं, सिर्फ़ सलाह। तम्बाकू (isTob) कभी किसी संदेश/जोड़ी में नहीं। ख़रीद भाव यहाँ नहीं दिखता।
   Firebase पढ़ाई: 28 दिन के बिल SRR.fetch से (दिन-वार याद, SIV वाले 14 दिन पहले से याद में) — टैब खोलने पर ही। जाँच: tests/salah.py */
window.SSL=(function(){"use strict";const SSL={};
const n=v=>{const x=parseFloat(String(v==null?"":v).replace(",","."));return isFinite(x)?x:0},R2=v=>Math.round(n(v)*100)/100;
const E=s=>typeof esc==="function"?esc(s):String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const T=()=>typeof today==="function"?today():new Date().toISOString().slice(0,10);
const own=()=>typeof S!=="undefined"&&!!S.isOwner;
const IT=id=>typeof item==="function"?item(id):null;
const NM=it=>!it?"":(window.SE&&SE.capNm?SE.capNm(it.short||it.name||""):(it.short||it.name||""));
const TOB=it=>!!it&&(typeof isTob==="function"?isTob(it):(it.secret||it.sub==="tob"));
const CAT=it=>typeof mcat==="function"?mcat(it):(it&&it.cat)||"";
const STK=id=>{const p=typeof S!=="undefined"&&S.pstock&&S.pstock[id];return p?n(p.qty):0};
const dAdd=(d,k)=>{const x=new Date(d+"T12:00:00Z");x.setUTCDate(x.getUTCDate()+k);return x.toISOString().slice(0,10)};
const dDiff=(a,b)=>Math.round((Date.parse(a+"T12:00:00Z")-Date.parse(b+"T12:00:00Z"))/864e5);
const WD=["रविवार","सोमवार","मंगलवार","बुधवार","गुरुवार","शुक्रवार","शनिवार"];
SSL.DAYS=28;
const ok=b=>b&&!b.cancelled&&b.mode!=="inst";
const base=id=>{const it=IT(id);return it&&it.packOf&&IT(it.packOf)?it.packOf:id};

/* ---------- शुद्ध हिसाब (टेस्ट इन्हें सीधा जाँचता है) ---------- */
/* ⏳ 2: खेप की एक्सपायरी (pexp) ≤ 30 दिन और स्टॉक बचा — 7/15/30 दिन के डिब्बे, जो ख़त्म हो चुका वह सबसे ऊपर */
SSL.expList=function(items,d,stk){d=d||T();stk=stk||STK;const ne=window.SPK&&SPK.normExp?SPK.normExp:(s=>/^\d{4}-\d{2}-\d{2}$/.test(String(s||""))?String(s):"");
  return (items||[]).filter(it=>it&&it.active!==false&&!it.virtual).map(it=>{const e=ne(it.pexp);if(!e)return null;const left=dDiff(e,d),s=it.track?stk(it.id):1;
      if(left>30||!(s>0))return null;return {id:it.id,nm:NM(it),rk:it.rack||"",e,left,stock:it.track?R2(s):null,b:left<0?"x":left<=7?"7":left<=15?"15":"30"}})
    .filter(Boolean).sort((a,b)=>a.left-b.left)};
/* 🧹 9: मरा माल (SIV.rows का dead) + कंपनी-वार "कितनी बार घूमा" = (दिनों की बिक्री × 365/दिन) ÷ स्टॉक की बिक्री-क़ीमत */
SSL.brand=it=>window.SDM&&SDM.brandOf?SDM.brandOf(it):String(it&&it.brand||"").trim().toUpperCase();
SSL.turns=function(rows,days){days=Math.max(1,n(days)||SSL.DAYS);const M={};
  for(const r of rows||[]){const it=IT(r.id),b=SSL.brand(it)||"—",o=M[b]||(M[b]={b,sold:0,val:0,dead:0,items:0});o.items++;o.sold=R2(o.sold+n(r.amt));o.val=R2(o.val+n(r.valS));if(r.dead)o.dead++}
  return Object.values(M).filter(o=>o.val>0&&o.b!=="—").map(o=>({...o,t:R2(o.sold*365/days/o.val)})).sort((a,b)=>a.t-b.t)};
/* 🤝 12: एक ही बिल में साथ — जोड़ी कितने बिलों में (कम से कम minN), पहला सामान कितने % बिलों में दूसरे के साथ */
SSL.pairs=function(bills,minN){minN=minN||3;const C={},P={};
  for(const b of bills||[]){if(!ok(b))continue;const ids=[...new Set((b.lines||[]).filter(l=>l&&l.id&&l.id!=="xyz"&&!l.free).map(l=>base(l.id)))].filter(id=>!TOB(IT(id))).sort();
    ids.forEach(id=>C[id]=(C[id]||0)+1);for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){const k=ids[i]+"|"+ids[j];P[k]=(P[k]||0)+1}}
  return Object.entries(P).filter(([,c])=>c>=minN).map(([k,c])=>{const [a,b]=k.split("|");return {a,b,c,pa:Math.round(c*100/C[a]),pb:Math.round(c*100/C[b])}})
    .sort((x,y)=>y.c-x.c||Math.max(y.pa,y.pb)-Math.max(x.pa,x.pb))};
/* 🔁 13: जो सामान पहले मँगाया/आया (थैला/खरीद) और अब 7 दिन से कम चलेगा — पिछली बार जितना फिर से थैले में */
SSL.again=function(rows,lastQ){const Q=lastQ||{};return (rows||[]).filter(r=>r.need>0&&n(Q[r.id])>0).map(r=>({id:r.id,nm:r.nm,need:r.need,q:Math.max(n(Q[r.id]),r.need),cover:r.cover,b:SSL.brand(IT(r.id))||""}))
  .sort((a,b)=>(a.cover==null?99:a.cover)-(b.cover==null?99:b.cover))};
SSL.lastQ=function(){const M={};const add=L=>(L||[]).filter(p=>p&&!p.cancelled).sort((a,b)=>n(a.ts)-n(b.ts)).forEach(p=>(p.lines||[]).forEach(l=>{if(l&&l.id&&n(l.qty)>0)M[base(l.id)]=n(l.qty)}));
  if(typeof S!=="undefined"){add(S.purchHist);add(S.purch)}return M};
/* 🍬 7: कल कितना बनाना — किलो मिठाई + फास्ट-फूड/नाश्ता: पिछले 4 हफ़्ते के उसी दिन का औसत × आयोजन का गुणा */
SSL.makeOk=it=>!!it&&!TOB(it)&&((it.unit==="kg"&&(CAT(it)==="mithai"||/मिठ|sweet|mith/i.test(String(it.cat||"")+" "+String(it.sub||""))))||["fast","mela"].includes(CAT(it))||!!(window.SFF&&SFF.isKot&&SFF.isKot(it)));
SSL.evOn=function(ev,d){return (ev||[]).filter(e=>e&&e.d&&(e.d===d||(e.to&&e.d<=d&&d<=e.to)))};
SSL.make=function(bills,d,ev){const tom=dAdd(d||T(),1),wd=new Date(tom+"T12:00:00Z").getUTCDay(),days=[1,2,3,4].map(k=>dAdd(tom,-7*k)),M={};
  for(const b of bills||[]){if(!ok(b))continue;const bd=String(b.date||"").slice(0,10);const w=days.indexOf(bd);if(w<0)continue;
    for(const l of b.lines||[]){if(!l||!l.id)continue;const id=base(l.id),it=IT(id);if(!SSL.makeOk(it))continue;const o=M[id]||(M[id]={id,nm:NM(it),unit:it.unit||"",w:[0,0,0,0]});o.w[w]=R2(o.w[w]+n(l.qty))}}
  const E0=SSL.evOn(ev,tom),x=E0.reduce((a,e)=>Math.max(a,n(e.x)||1),1);
  const L=Object.values(M).map(o=>{const seen=o.w.filter(v=>v>0).length,avg=o.w.reduce((a,v)=>a+v,0)/4,top=Math.max(...o.w);
    const q=R2(avg*x);return {...o,seen,avg:R2(avg),top,q:o.unit==="kg"?Math.ceil(q*2)/2:Math.ceil(q)}}).filter(o=>o.q>0).sort((a,b)=>b.q-a.q);
  return {d:tom,wd:WD[wd],x,ev:E0,L}};
/* 😴 5: 2+ बार आए, 30 दिन से नहीं आए — उसका पिछला सामान (customers.lastCart, तम्बाकू नहीं) + संदेश */
SSL.shop=()=>{const o=window.SE_CONFIG&&SE_CONFIG.org;return o==="bhairav"?"भैरव कैंटीन":"177 MH कैंटीन"};
SSL.msg=(c,it)=>"नमस्ते "+(c.name?String(c.name).trim()+" जी":"जी")+", "+SSL.shop()+" में आपका "+(it?NM(it):"रोज़ का सामान")+" आ गया है। कभी भी आइए — आपका इंतज़ार है। 🙏";
SSL.sleepy=function(C,now){now=now||Date.now();return (C||[]).filter(c=>c&&String(c.id||c.phone||"").replace(/\D/g,"").length>=10&&n(c.visits)>=2&&n(c.lastTs)>0&&now-n(c.lastTs)>30*864e5)
  .map(c=>{const fav=(c.lastCart||[]).map(x=>IT(base(x.id))).find(it=>it&&it.active!==false&&!TOB(it)&&it.id!=="xyz"&&!/^sx-/.test(it.id))||null;
    return {ph:String(c.id||c.phone).replace(/\D/g,"").slice(-10),name:c.name||"",days:Math.floor((now-n(c.lastTs))/864e5),visits:n(c.visits),spent:n(c.spent),fav:fav&&fav.id,msg:SSL.msg(c,fav)}})
  .sort((a,b)=>b.spent-a.spent||b.visits-a.visits)};
/* 📅 11: आयोजन — आज से 45 दिन तक के */
SSL.ev=()=>((typeof S!=="undefined"&&S.settings&&S.settings.ev)||[]).filter(e=>e&&e.d);
SSL.upcoming=function(ev,d){d=d||T();const to=dAdd(d,45);return (ev||[]).filter(e=>(e.to||e.d)>=d&&e.d<=to).sort((a,b)=>a.d<b.d?-1:1)};

/* ---------- डेटा + दिखाना ---------- */
const V={bills:null,ts:0,busy:false,sec:"",msg:{}};
SSL.load=async function(force){if(!force&&V.bills&&Date.now()-V.ts<5*60e3)return V.bills;if(V.busy)return V.bills||[];V.busy=true;
  try{const to=T(),from=dAdd(to,-(SSL.DAYS));V.bills=window.SRR&&SRR.fetch?await SRR.fetch(from,to):(S.dayBills||[]);V.ts=Date.now()}catch(e){V.bills=V.bills||[]}finally{V.busy=false}
  if(window.SIV&&SIV.redraw)SIV.redraw();return V.bills};
const RS=v=>typeof rs==="function"?rs(v):"₹"+Math.round(n(v));
const box=(k,ic,t,sub,body,cnt)=>`<details class="ssl-box"${V.sec===k?" open":""} data-sslsec="${k}"><summary><span class="ssl-ic">${ic}</span><b>${t}</b>${cnt!=null?`<em class="ssl-n">${cnt}</em>`:""}<small>${sub}</small></summary><div class="ssl-in">${body}</div></details>`;
const it2=id=>{const it=IT(id);return it?E(NM(it)):E(id)};
SSL.html=function(){if(!own())return `<p class="note">यह हिस्सा सिर्फ़ मालिक के लिए है।</p>`;
  if(!V.bills){SSL.load();return `<p class="note">⏳ पिछले ${SSL.DAYS} दिन की बिक्री ला रहे हैं…</p>`}
  const B=V.bills,items=(S.items||[]),rows=window.SIV&&SIV.rows?SIV.rows(B,SSL.DAYS+1):[];
  /* ⏳ */
  const X=SSL.expList(items),bl={x:"❌ ख़त्म हो चुका",7:"🔴 7 दिन में",15:"🟠 15 दिन में",30:"🟡 30 दिन में"};
  const expB=X.length?["x","7","15","30"].map(k=>{const L=X.filter(r=>r.b===k);return L.length?`<h5 class="ssl-h">${bl[k]} (${L.length})</h5>`+L.slice(0,25).map(r=>`<div class="ssl-row"><span><b>${E(r.nm)}</b><small>${r.rk?"📍"+E(r.rk)+" · ":""}${r.left<0?"तारीख़ "+E(r.e)+" निकल गई":r.left+" दिन बचे"}${r.stock!=null?" · स्टॉक "+r.stock:""}</small></span><button type="button" class="chip" data-sive="${E(r.id)}">🏷️ छूट/भाव</button></div>`).join(""):""}).join("")+`<p class="note">रैक में इन्हें आगे रखें। छूट देनी हो तो 🏷️ दबाकर बिक्री भाव बदलें (पुराना भाव priceLog में रहेगा)।</p>`
    :`<p class="note">30 दिन में कोई एक्सपायरी नहीं — या खेप में तारीख़ नहीं भरी।</p>`;
  /* 🧹 */
  const D=rows.filter(r=>r.dead).sort((a,b)=>b.valS-a.valS),Tn=SSL.turns(rows,SSL.DAYS+1);
  const deadB=(D.length?`<p class="note">${SSL.DAYS} दिन में एक भी नहीं बिका, स्टॉक में ${RS(D.reduce((a,r)=>a+r.valS,0))} का माल (बिक्री भाव पर)। हर एक के 3 रास्ते: ↩ सप्लायर को वापस · 🏷️ छूट पर निकालो · 🚫 दोबारा मत मँगाओ।</p>`+
      D.slice(0,20).map(r=>`<div class="ssl-row"><span><b>${E(r.nm)}</b><small>${r.rk?"📍"+E(r.rk)+" · ":""}स्टॉक ${r.stock} · ${RS(r.valS)}</small></span><button type="button" class="chip" data-sive="${E(r.id)}">🏷️ छूट</button></div>`).join("")
      +`<button type="button" class="big ssl-wide" data-sslcp="dead">📋 वापसी/न मँगाने की सूची कॉपी करें</button>`:`<p class="note">कोई मरा माल नहीं 👍</p>`)
    +(Tn.length?`<h5 class="ssl-h">🔄 कंपनी-वार: साल में कितनी बार माल घूमता (कम = पैसा फँसा)</h5><div class="ssl-w"><table class="ssl-t"><thead><tr><th>कंपनी</th><th>बार/साल</th><th>स्टॉक ₹</th><th>मरे</th></tr></thead><tbody>${Tn.slice(0,12).map(o=>`<tr><th>${E(o.b)}</th><td class="${o.t<4?"ssl-r":""}">${o.t}</td><td>${RS(o.val)}</td><td>${o.dead||""}</td></tr>`).join("")}</tbody></table></div><p class="note">4 से कम = धीमी कंपनी — उसकी जगह तेज़ बिकने वाली कंपनी का माल रखें।</p>`:"");
  /* 🤝 */
  const P=SSL.pairs(B,3);
  const pairB=P.length?P.slice(0,15).map(p=>`<div class="ssl-row"><span><b>${it2(p.a)} + ${it2(p.b)}</b><small>${p.c} बिलों में साथ · ${Math.max(p.pa,p.pb)}% बार</small></span></div>`).join("")+`<p class="note">इन्हें रैक में पास-पास रखें, और एक ख़रीदे तो साथी दूसरा याद दिलाए।</p>`:`<p class="note">अभी कम बिल हैं — 3+ बार साथ बिके जोड़े यहाँ आएँगे।</p>`;
  /* 🔁 */
  const A=SSL.again(rows,SSL.lastQ());
  const agB=A.length?A.slice(0,20).map(r=>`<div class="ssl-row"><span><b>${E(r.nm)}</b><small>${r.b?E(r.b)+" · ":""}${r.cover!=null?r.cover+" दिन चलेगा":"ख़त्म"} · पिछली बार ${r.q}</small></span><button type="button" class="chip" data-sslbag="${E(r.id)}" data-q="${r.q}">🛍 थैले में ${r.q}</button></div>`).join("")+`<button type="button" class="big ssl-wide" data-sslbagall>🛍 सब ${A.length} थैले में डालें</button>`:`<p class="note">पहले मँगाया कोई सामान अभी कम नहीं हुआ 👍</p>`;
  /* 🍬 */
  const ev=SSL.ev(),M=SSL.make(B,T(),ev);
  const mkB=`<p class="note">कल ${E(M.wd)} (${E(M.d)}) — पिछले 4 ${E(M.wd)} का औसत${M.x>1?` × ${M.x} (📅 ${M.ev.map(e=>E(e.t)).join(", ")})`:""}।</p>`+(M.L.length?`<div class="ssl-w"><table class="ssl-t"><thead><tr><th>सामान</th><th>बनाएँ</th><th>4 हफ़्ते</th></tr></thead><tbody>${M.L.slice(0,25).map(o=>`<tr><th>${E(o.nm)}</th><td><b>${o.q}${o.unit==="kg"?" किलो":""}</b></td><td><small>${o.w.join(" · ")}</small></td></tr>`).join("")}</tbody></table></div><button type="button" class="big ssl-wide" data-sslcp="make">📋 कल की सूची कॉपी (रसोई/हलवाई को)</button>`:`<p class="note">पिछले ${E(M.wd)} की बिक्री नहीं मिली।</p>`);
  /* 😴 */
  const Z=SSL.sleepy(S.customers||[]);
  const slB=Z.length?`<p class="note">संदेश पहले पढ़ें — "WhatsApp" दबाने पर WhatsApp में लिखा हुआ खुलेगा, भेजना आपके हाथ में।</p>`+Z.slice(0,15).map(c=>`<div class="ssl-row ssl-col"><span><b>${E(c.name||"ग्राहक")} · ${E(c.ph.slice(0,2)+"xxxxxx"+c.ph.slice(-2))}</b><small>${c.days} दिन से नहीं आए · ${c.visits} बार आए · ${RS(c.spent)}</small></span><p class="ssl-msg">${E(c.msg)}</p><button type="button" class="chip" data-sslwa="${E(c.ph)}">💬 WhatsApp में खोलें</button></div>`).join(""):`<p class="note">कोई सोया ग्राहक नहीं (2+ बार आए, 30 दिन से नहीं आए)।</p>`;
  /* 📅 */
  const U=SSL.upcoming(ev);
  const evB=(U.length?U.map(e=>`<div class="ssl-row"><span><b>${E(e.t)}</b><small>${E(e.d)}${e.to&&e.to!==e.d?" से "+E(e.to):""} · बिक्री × ${n(e.x)||1}</small></span><button type="button" class="chip" data-sslevdel="${E(e.d+"|"+e.t)}" aria-label="आयोजन हटाएँ">✕</button></div>`).join(""):`<p class="note">आगे का कोई आयोजन दर्ज नहीं।</p>`)
    +`<div class="ssl-add"><input id="sslEvD" class="inp" type="date" aria-label="आयोजन की तारीख़" value="${E(dAdd(T(),1))}"><input id="sslEvT" class="inp" placeholder="जैसे: दिवाली / यूनिट का खाना" aria-label="आयोजन का नाम"><select id="sslEvX" class="inp" aria-label="बिक्री कितनी गुना"><option value="1.5">× 1.5</option><option value="2">× 2</option><option value="3">× 3</option><option value="1.25">× 1.25</option></select><button type="button" class="big" data-sslevadd>➕ जोड़ें</button></div><p class="note">आयोजन वाले दिन "🍬 कल कितना बनाना" उतना गुना बढ़कर आएगा।</p>`;
  return `<div class="ssl"><p class="note">पिछले ${SSL.DAYS} दिन की बिक्री से — सब सिर्फ़ सलाह, बिलिंग पर कोई असर नहीं।</p>
    ${box("make","🍬","कल कितना बनाना है","मिठाई · डोसा · फास्ट-फूड",mkB,M.L.length)}
    ${box("exp","⏳","पहले बेचो","30/15/7 दिन में एक्सपायरी",expB,X.length)}
    ${box("again","🔁","फिर से वही मँगाओ","पिछली बार जितना — एक टैप में थैले में",agB,A.length)}
    ${box("dead","🧹","मरा माल निकालो","+ कंपनी कितनी बार घूमी",deadB,D.length)}
    ${box("pair","🤝","अक्सर साथ बिकते हैं","पास-पास रखें",pairB,P.length)}
    ${box("sleep","😴","सोए ग्राहक को उसकी पसंद","WhatsApp संदेश",slB,Z.length)}
    ${box("ev","📅","आयोजन-कैलेंडर","त्योहार / यूनिट का कार्यक्रम",evB,U.length)}</div>`};
const redraw=()=>{if(window.SIV&&SIV.redraw)SIV.redraw()};
async function saveEv(L){if(typeof S==="undefined")return false;S.settings=S.settings||{};S.settings.ev=L;if(S.demo||!S.db)return true;
  try{await S.db.doc("settings/main").set({ev:L},{merge:true});return true}catch(e){if(typeof toast==="function")toast("सेव नहीं हुआ — नेट देखें");return false}}
SSL.addEv=async function(d,t,x){d=String(d||"").slice(0,10);t=String(t||"").replace(/\s+/g," ").trim().slice(0,40);if(!/^\d{4}-\d{2}-\d{2}$/.test(d)||!t)return false;
  const L=SSL.ev().filter(e=>!(e.d===d&&e.t===t)).concat([{d,t,x:n(x)||1.5,by:S.uid||"",ts:Date.now()}]);return saveEv(L)};
SSL.delEv=async function(k){const L=SSL.ev().filter(e=>e.d+"|"+e.t!==k);return saveEv(L)};
document.addEventListener("toggle",e=>{const t=e.target;if(t&&t.matches&&t.matches(".ssl-box")&&t.open)V.sec=t.dataset.sslsec},true);
document.addEventListener("click",async e=>{const t=e.target;if(!t.closest||!t.closest(".ssl"))return;let b;const g=s=>(b=t.closest(s));
  const toastS=m=>{if(typeof toast==="function")toast(m)};
  if(g("[data-sslwa]")){const ph=b.dataset.sslwa,c=SSL.sleepy(S.customers||[]).find(x=>x.ph===ph);if(c&&window.SE&&SE.wa)SE.wa(ph,c.msg);return}
  if(g("[data-sslbag]")){if(window.SDM&&SDM.bagAdd){const r=await SDM.bagAdd(b.dataset.sslbag,n(b.dataset.q));toastS(r?"✓ थैले में डाला":"नहीं डला")}return}
  if(g("[data-sslbagall]")){if(!window.SDM||!SDM.bagAdd)return;const L=SSL.again(SIV.rows(V.bills||[],SSL.DAYS+1),SSL.lastQ());let k=0;for(const r of L){if(await SDM.bagAdd(r.id,r.q))k++}toastS("✓ "+k+" सामान थैले में");return}
  if(g("[data-sslcp]")){const k=b.dataset.sslcp;let s="";
    if(k==="make"){const M=SSL.make(V.bills||[],T(),SSL.ev());s="🍬 कल "+M.wd+" ("+M.d+") बनाना:\n"+M.L.map((o,i)=>(i+1)+". "+o.nm+" — "+o.q+(o.unit==="kg"?" किलो":"")).join("\n")}
    else{const D=SIV.rows(V.bills||[],SSL.DAYS+1).filter(r=>r.dead);s="🧹 "+SSL.DAYS+" दिन में नहीं बिका ("+T()+"):\n"+D.map((r,i)=>(i+1)+". "+r.nm+" — स्टॉक "+r.stock).join("\n")}
    try{await navigator.clipboard.writeText(s);toastS("✓ सूची कॉपी")}catch(x){toastS("कॉपी नहीं हुई")}return}
  if(g("[data-sslevadd]")){const d=document.getElementById("sslEvD"),tt=document.getElementById("sslEvT"),x=document.getElementById("sslEvX");
    if(!tt||!String(tt.value).trim()){toastS("आयोजन का नाम लिखें");return}V.sec="ev";if(await SSL.addEv(d&&d.value,tt.value,x&&x.value))toastS("✓ आयोजन जुड़ा");redraw();return}
  if(g("[data-sslevdel]")){V.sec="ev";if(await SSL.delEv(b.dataset.sslevdel))toastS("✓ हटाया");redraw();return}});
const css=document.createElement("style");css.textContent=`.ssl-box{border:2px solid var(--line,#e5e7eb);border-radius:12px;margin:8px 0;padding:0 10px}
.ssl-box summary{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;min-height:48px;padding:6px 0;cursor:pointer}.ssl-box summary small{flex-basis:100%;font-size:12px;opacity:.8;padding-left:34px}
.ssl-ic{font-size:22px;width:26px;text-align:center}.ssl-box summary b{font-size:15px}.ssl-n{font-style:normal;font-weight:800;min-width:24px;padding:0 7px;border-radius:12px;background:var(--brand,#1e40af);color:#fff;text-align:center}
.ssl-in{padding:0 0 10px}.ssl-h{margin:10px 0 4px;font-size:14px}.ssl-row{display:flex;align-items:center;gap:8px;justify-content:space-between;padding:6px 0;border-bottom:1px solid var(--line,#e5e7eb)}
.ssl-row>span{min-width:0;flex:1}.ssl-row small{display:block;font-size:12px;opacity:.8}.ssl-row .chip{flex:0 0 auto;min-height:40px}.ssl-col{flex-direction:column;align-items:stretch}
.ssl-msg{margin:4px 0;padding:8px;border-radius:10px;background:var(--soft,#eef2ff);font-size:13px}.ssl-wide{width:100%;min-height:44px;margin-top:8px}
.ssl-w{overflow-x:auto}.ssl-t{border-collapse:collapse;width:100%;font-size:13px}.ssl-t th,.ssl-t td{padding:6px;border-bottom:1px solid var(--line,#e5e7eb);text-align:center}.ssl-t tbody th{text-align:left;font-weight:600}.ssl-r{color:var(--red,#dc2626);font-weight:700}
.ssl-add{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}.ssl-add .inp{flex:1;min-width:120px;min-height:42px}.ssl-add .big{min-height:42px}`;document.head.appendChild(css);
return SSL})();
