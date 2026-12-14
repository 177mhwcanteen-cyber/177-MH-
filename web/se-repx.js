/* 📅 SRR — रिपोर्ट में तारीख-से-तारीख + खोज (06-12-2026, विक्रम जी: "सामान-वार बिक्री में सिर्फ़ एक दिन आता है —
   वित्त वर्ष/तारीख के हिसाब से पूरा दिखे, फ़िल्टर सब जगह, आइटम बहुत हैं तो खोज")
   • SRR.barHTML() — साझा पट्टी: आज · कल · 7 दिन · 30 दिन · यह महीना · पिछला महीना · वित्त वर्ष (1 अप्रैल से) · से–तक तारीख
     (चुनाव फोन में याद, localStorage se_srr) — सामान-वार बिक्री और 🏆 सामान-वार मुनाफ़ा (SQ) दोनों इसी से।
   • SRR.itemsHTML() — सामान-वार बिक्री: खोज (नाम/कोड/बारकोड), छाँट (रकम/मात्रा/मुनाफ़ा/घाटा/नाम), 📉 सिर्फ़ घाटे वाले,
     हर सामान: कितना बिका · किस रेट पर · रकम · मुनाफ़ा (सिर्फ़ मालिक)। बिल में खरीद भाव न हो तो आज का खरीद भाव (*) —
     इसी से पुराने बिलों का घाटा भी दिखे (जैसे इंडिया गेट चावल)। साथी को सिर्फ़ अपने बिल, मुनाफ़ा नहीं।
   • बिल दिन-वार एक बार पढ़े (पुराने दिन फोन की याद में), 8-8 दिन एक साथ — वित्त वर्ष भी जल्दी।
   जाँच: tests/repx.py */
(function(){
"use strict";
const SRR=window.SRR={q:"",sort:"amt",loss:false,C:{},busy:false,res:null,prog:""};
const n=v=>{const x=parseFloat(v);return isFinite(x)?x:0};
const R2=v=>Math.round(v*100)/100;
const T=(d)=>typeof today==="function"?today(d):(d||new Date()).toISOString().slice(0,10);
const add=(d,k)=>{const x=new Date(d+"T12:00:00");x.setDate(x.getDate()+k);return T(x)};
const E=s=>typeof esc==="function"?esc(s):String(s==null?"":s);
const RS=v=>typeof rs==="function"?rs(v):"₹"+v;
const own=()=>typeof S!=="undefined"&&!!S.isOwner;
const fd=d=>typeof fdate==="function"?fdate(d):d;
/* ---------- तारीख की पट्टी ---------- */
SRR.fyStart=d=>{const [y,m]=d.split("-").map(Number);return (m>=4?y:y-1)+"-04-01"};
SRR.PRE=[["today","आज"],["yday","कल"],["d7","7 दिन"],["d30","30 दिन"],["mon","यह महीना"],["pmon","पिछला महीना"],["fy","वित्त वर्ष"]];
SRR.span=function(p,base){const t=base||T();
  switch(p){case"yday":return [add(t,-1),add(t,-1)];case"d7":return [add(t,-6),t];case"d30":return [add(t,-29),t];
    case"mon":return [t.slice(0,8)+"01",t];case"pmon":{const f=add(t.slice(0,8)+"01",-1);return [f.slice(0,8)+"01",f]}
    case"fy":return [SRR.fyStart(t),t];default:return [t,t]}};
let ST=(()=>{try{return JSON.parse(localStorage.getItem("se_srr")||"null")}catch(e){return null}})()||{p:"today"};
const save=()=>{try{localStorage.setItem("se_srr",JSON.stringify(ST))}catch(e){}};
SRR.range=function(){if(ST.p==="cus"&&ST.from&&ST.to)return ST.from<=ST.to?[ST.from,ST.to]:[ST.to,ST.from];
  if(ST.p==="today"&&typeof S!=="undefined"&&S.repDate)return [S.repDate,S.repDate];return SRR.span(ST.p)};
SRR.set=function(p,from,to){ST=p==="cus"?{p,from,to}:{p};save();SRR.res=null};
SRR.days=()=>{const [f,t]=SRR.range();return Math.round((new Date(t+"T12:00:00")-new Date(f+"T12:00:00"))/864e5)+1};
SRR.label=function(){const [f,t]=SRR.range();const p=SRR.PRE.find(x=>x[0]===ST.p);return (p&&ST.p!=="today"?p[1]+" · ":"")+(f===t?fd(f):fd(f)+" से "+fd(t))};
SRR.barHTML=function(){const [f,t]=SRR.range();
  return `<div class="srr-bar"><div class="srr-p">${SRR.PRE.map(([k,l])=>`<button type="button" class="chip" data-srrp="${k}" aria-pressed="${ST.p===k}">${k==="fy"?"📅 "+l+" "+SRR.fyStart(T()).slice(0,4)+"-"+String(+SRR.fyStart(T()).slice(2,4)+1):l}</button>`).join("")}</div>
    <div class="srr-d"><label>से <input type="date" data-srrf value="${f}" max="${T()}"></label><label>तक <input type="date" data-srrt value="${t}" max="${T()}"></label></div></div>`};
/* ---------- बिल पढ़ना ---------- */
SRR.dayBills=async function(d){const td=T();
  if(typeof S!=="undefined"&&d===S.billsDate&&Array.isArray(S.dayBills))return S.dayBills.map(b=>({...b,date:b.date||d}));
  const c=SRR.C[d];if(c&&(d<td||Date.now()-c.ts<120000))return c.b;
  if(typeof S==="undefined"||S.demo||!S.db)return [];
  try{const q=await S.db.collection("days/"+d+"/bills").get();const b=q.docs.map(x=>({...x.data(),date:x.data().date||d}));SRR.C[d]={b,ts:Date.now()};return b}catch(e){return c?c.b:[]}};
SRR.fetch=async function(from,to,onp){const L=[];for(let d=from;d<=to;d=add(d,1))L.push(d);let out=[],done=0;
  for(let i=0;i<L.length;i+=8){const part=await Promise.all(L.slice(i,i+8).map(SRR.dayBills));part.forEach(p=>out=out.concat(p));done+=part.length;if(onp)onp(done,L.length)}
  return out};
/* ---------- सामान-वार जोड़ (शुद्ध, टेस्ट इसे जाँचता है) ---------- */
SRR.agg=function(bills,mine){const M={};let nb=0;
  for(const b of bills){if(!b||b.cancelled||b.mode==="inst")continue;if(mine&&b.by&&b.by!==mine)continue;nb++;
    for(const l of b.lines||[]){const id=l.id||l.name;const it=typeof item==="function"?item(l.id):null;
      const o=M[id]||(M[id]={id,name:l.name||(it&&it.name)||id,unit:l.unit||(it&&it.unit)||"pc",it,qty:0,amt:0,cost:0,miss:0,est:0,rates:{},n:0,last:""});
      const q=n(l.qty),a=l.free?0:n(l.amt);o.qty+=q;o.amt+=a;o.n++;if(!l.free)o.rates[n(l.rate)]=(o.rates[n(l.rate)]||0)+q;if((b.date||"")>o.last)o.last=b.date||"";
      let c=n(l.cost);if(!(c>0)&&it){c=window.SF&&SF.costOf?n(SF.costOf(it)):n(it.cost);if(c>0)o.est+=q}
      if(c>0)o.cost+=c*q;else o.miss+=a}}
  const rows=Object.values(M).map(o=>{const known=o.amt-o.miss;const pf=o.cost>0||o.miss===0?R2(known-o.cost):null;
    return {...o,qty:R2(o.qty),amt:R2(o.amt),cost:R2(o.cost),pf:o.cost>0?pf:null,avg:o.qty>0?R2(o.amt/o.qty):0}});
  const tot={amt:R2(rows.reduce((a,r)=>a+r.amt,0)),pf:R2(rows.reduce((a,r)=>a+(r.pf||0),0)),loss:R2(rows.reduce((a,r)=>a+(r.pf<0?r.pf:0),0)),miss:R2(rows.reduce((a,r)=>a+r.miss,0)),nb};
  return {rows,tot}};
SRR.calc=async function(){const [f,t]=SRR.range(),key=f+"|"+t+"|"+(own()?"o":"s");if(SRR.res&&SRR.res.key===key&&(t<T()||Date.now()-SRR.res.ts<120000))return SRR.res;
  SRR.busy=key;const B=await SRR.fetch(f,t,(d,a)=>{SRR.prog=d+"/"+a+" दिन";const p=document.getElementById("srrProg");if(p)p.textContent="⏳ बिल पढ़े जा रहे हैं — "+SRR.prog});
  const r=SRR.agg(B,own()?"":(S.uid||"-"));SRR.res={key,ts:Date.now(),from:f,to:t,...r};SRR.busy=false;return SRR.res};
/* 🧬 14-12 (विक्रम जी, पक्की पहचान): किस्में (items.par = मूल सामान की id) रिपोर्ट में मूल पर जुड़ें — हर किस्म का अपना कोड रहता है।
   शुद्ध फ़ंक्शन: rows → मूल-वार जोड़ (kids = किस्मों के नाम)। टेस्ट tests/pid.py */
SRR.roll=function(rows){const G={},out=[];const P=r=>r.it&&r.it.par?String(r.it.par):"";
  for(const r of rows){const k=P(r)||r.id;const g=G[k];
    if(!g){const pit=P(r)&&typeof item==="function"?item(P(r)):null;
      const o=G[k]={...r,id:k,rates:{...r.rates},kids:P(r)?[r.name]:[],...(P(r)?{name:(pit&&(pit.short||pit.name))||r.name,it:pit||r.it}:{})};out.push(o);continue}
    if(P(r))g.kids.push(r.name);else{g.name=r.name;g.it=r.it}
    g.qty=R2(g.qty+r.qty);g.amt=R2(g.amt+r.amt);g.cost=R2((g.cost||0)+(r.cost||0));g.miss=R2((g.miss||0)+(r.miss||0));g.est=(g.est||0)+(r.est||0);g.n=(g.n||0)+(r.n||0);
    g.pf=g.pf==null&&r.pf==null?null:R2((g.pf||0)+(r.pf||0));for(const x in r.rates)g.rates[x]=(g.rates[x]||0)+r.rates[x];if((r.last||"")>(g.last||""))g.last=r.last}
  out.forEach(o=>{o.avg=o.qty>0?R2(o.amt/o.qty):0});return out};
SRR.grp=true;SRR.hasPar=()=>!!(SRR.res&&SRR.res.rows.some(r=>r.it&&r.it.par));
const SORT={amt:["रकम",(a,b)=>b.amt-a.amt],qty:["मात्रा",(a,b)=>b.qty-a.qty],pf:["मुनाफ़ा",(a,b)=>(b.pf??-1e9)-(a.pf??-1e9),1],loss:["घाटा पहले",(a,b)=>(a.pf??0)-(b.pf??0),1],name:["नाम",(a,b)=>String(a.name).localeCompare(String(b.name))]};
SRR.list=function(){const R=SRR.res;if(!R)return [];const q=SRR.q.trim().toLowerCase();
  let L=(SRR.grp&&SRR.hasPar()?SRR.roll(R.rows):R.rows).filter(r=>!q||[r.name,r.it&&r.it.hi,r.it&&r.it.alias,r.it&&r.it.code,r.it&&r.it.barcode,r.id].join(" ").toLowerCase().includes(q));
  if(SRR.loss&&own())L=L.filter(r=>r.pf!=null&&r.pf<0);return L.sort((SORT[SRR.sort]||SORT.amt)[1])};
const fqq=(q,u)=>typeof fq==="function"?fq(q,u):q+" "+u;
SRR.listHTML=function(){const L=SRR.list(),o=own();
  return `<div class="tblwrap"><table class="t srr-t"><thead><tr><th>सामान</th><th class="n">कितना बिका</th><th class="n">किस रेट पर</th><th class="n">रकम</th>${o?'<th class="n">मुनाफ़ा</th>':""}</tr></thead><tbody>
  ${L.length?L.slice(0,400).map(r=>{const rt=Object.keys(r.rates).map(Number).sort((a,b)=>a-b);
    return `<tr class="${r.pf<0?"flag":""}"><td>${E(typeof SE!=="undefined"&&SE.capNm?SE.capNm(r.name):r.name)}${r.it&&r.it.code?` <small>#${E(r.it.code)}</small>`:""}${r.kids&&r.kids.length?`<br><small>🧬 ${r.kids.length} किस्में: ${E(r.kids.slice(0,4).join(", "))}${r.kids.length>4?"…":""}</small>`:""}</td><td class="n">${fqq(r.qty,r.unit)}</td>
    <td class="n">${rt.length<=3?rt.map(x=>RS(x)).join(", "):"औसत "+RS(r.avg)}</td><td class="n">${RS(r.amt)}</td>${o?`<td class="n" style="color:${r.pf<0?"var(--chili,#dc2626)":"inherit"}">${r.pf==null?"—":RS(r.pf)+(r.est?"*":"")}</td>`:""}</tr>`}).join("")
    :`<tr><td colspan="${o?5:4}" class="note">${SRR.q?"“"+E(SRR.q)+"” नहीं मिला":"इन दिनों में कोई बिक्री नहीं"}</td></tr>`}</tbody></table></div>
  ${L.length>400?`<p class="note">और ${L.length-400} सामान — खोज से छाँटें</p>`:""}`};
SRR.itemsHTML=function(){const [f,t]=SRR.range(),key=f+"|"+t+"|"+(own()?"o":"s"),R=SRR.res&&SRR.res.key===key?SRR.res:null,o=own();
  if(!R&&SRR.busy!==key)SRR.calc().then(()=>{if(S.tab==="report"&&S.repSel==="items"&&typeof renderReport==="function")renderReport()}).catch(()=>{SRR.busy=false});
  return `<h3 style="margin:0 0 6px">📦 सामान-वार बिक्री</h3>${SRR.barHTML()}
  ${!R?`<p class="note" id="srrProg">⏳ बिल पढ़े जा रहे हैं${SRR.prog?" — "+SRR.prog:""}… (${SRR.days()} दिन)</p>`:`
  <div class="kpis" style="margin:6px 0"><div class="kpi"><span>बिक्री · ${R.tot.nb} बिल · ${SRR.days()} दिन</span><b>${RS(R.tot.amt)}</b></div>
   ${o?`<div class="kpi"><span>मुनाफ़ा</span><b style="color:var(--leaf)">${RS(R.tot.pf)}</b></div><div class="kpi ${R.tot.loss<0?"red":""}"><span>📉 घाटे वाले सामान पर घाटा</span><b>${RS(-R.tot.loss)}</b></div>`:""}</div>
  <input class="inp srr-q" id="srrQ" type="search" placeholder="🔍 सामान खोजें — नाम / कोड / बारकोड" value="${E(SRR.q)}" autocomplete="off" aria-label="सामान खोजें">
  <div class="srr-s">${Object.entries(SORT).filter(([,v])=>!v[2]||o).map(([k,v])=>`<button type="button" class="chip" data-srrs="${k}" aria-pressed="${SRR.sort===k}">${v[0]}</button>`).join("")}${o?`<button type="button" class="chip" data-srrl aria-pressed="${SRR.loss}">📉 सिर्फ़ घाटे वाले</button>`:""}${SRR.hasPar()?`<button type="button" class="chip" data-srrg aria-pressed="${SRR.grp}">🧬 किस्में मूल पर</button>`:""}</div>
  <div id="srrList">${SRR.listHTML()}</div>
  ${o&&R.tot.miss>0?`<p class="note">${RS(R.tot.miss)} की बिक्री ऐसे सामान की जिसका खरीद भाव नहीं डाला — उसका मुनाफ़ा नहीं जुड़ा।</p>`:""}
  ${o?`<p class="note">* = बिल में खरीद भाव नहीं था, आज का खरीद भाव लगाकर हिसाब।</p>`:""}`}`};
const rer=()=>{if(typeof renderReport==="function")renderReport()};
document.addEventListener("click",e=>{let b;
  if((b=e.target.closest("[data-srrp]"))){SRR.set(b.dataset.srrp);if(window.SQ)SQ.res=null;rer();return}
  if((b=e.target.closest("[data-srrs]"))){SRR.sort=b.dataset.srrs;const l=document.getElementById("srrList");if(l)l.innerHTML=SRR.listHTML();document.querySelectorAll("[data-srrs]").forEach(x=>x.setAttribute("aria-pressed",x.dataset.srrs===SRR.sort));return}
  if(e.target.closest("[data-srrl]")){SRR.loss=!SRR.loss;rer();return}
  if(e.target.closest("[data-srrg]")){SRR.grp=!SRR.grp;rer();return}});
document.addEventListener("change",e=>{const f=e.target.closest("[data-srrf],[data-srrt]");if(!f)return;const [a,b]=SRR.range();
  const nf=e.target.matches("[data-srrf]")?e.target.value:a,nt=e.target.matches("[data-srrt]")?e.target.value:b;if(!nf||!nt)return;SRR.set("cus",nf,nt);if(window.SQ)SQ.res=null;rer()});
document.addEventListener("input",e=>{if(e.target.id!=="srrQ")return;SRR.q=e.target.value;const l=document.getElementById("srrList");if(l)l.innerHTML=SRR.listHTML()});
const css=document.createElement("style");css.textContent=`
.srr-bar{display:grid;gap:6px;margin:0 0 8px}.srr-p{display:flex;flex-wrap:wrap;gap:5px}.srr-p .chip{padding:6px 10px;font-size:13px}
.srr-d{display:flex;gap:8px;flex-wrap:wrap}.srr-d label{display:flex;align-items:center;gap:5px;font-size:13px;color:var(--muted)}
.srr-d input{padding:6px 8px;border-radius:10px;border:1px solid var(--line,#ddd);background:var(--card,#fff);color:var(--ink);font-size:14px;min-width:0}
.srr-q{margin:4px 0 6px}.srr-s{display:flex;flex-wrap:wrap;gap:5px;margin:0 0 8px}.srr-s .chip{padding:5px 9px;font-size:12.5px}
.srr-t td small{color:var(--muted)}`;document.head.appendChild(css);
})();
