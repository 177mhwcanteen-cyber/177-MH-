/* 🛒 एडवांस का खाता (window.SAD) — 11-12-2026, विक्रम जी का फ़ैसला 13:
   "हाँ, और साथ में: हर एडवांस का खाता अलग दिखे — किसे दिया, कितना, उससे क्या-क्या खरीदा (बिल के साथ), कितना बचा।
    बचा पैसा लौटाने या अगली खरीद में जुड़ने तक साथी के नाम "बाकी" में दिखे, और 3 दिन से ज़्यादा बाकी रहे तो ऑडिटर कार्ड में लाल।"
   - एडवांस = गल्ला "📤 पैसा दिया" में "🛒 खरीद के लिए एडवांस" (galla doc kind:"out", adv:true) — उसी समय गल्ले से घटता है।
   - जिस साथी के नाम खुला एडवांस है, वह "गल्ले से" भुगतान वाली खरीद/नकद खर्च दर्ज करे → ऐप ख़ुद उसे एडवांस से जोड़ देता है
     (pay:"adv", adv:<एडवांस id>) — गल्ले से दोबारा नहीं घटता (पहले दो बार घटता था, असली कमी छिप जाती थी)।
   - बचा = दिया − जुड़ी खरीद − जुड़ा खर्च − "🔁 वापस" में लौटा। बचा ≤ ₹1 या 🔁 हिसाब दर्ज = एडवांस बंद।
   जाँच: tests/faisle.py (13) */
(function(){
const n=v=>+v||0,r2=v=>Math.round(n(v)*100)/100,RS=v=>"₹"+r2(v).toLocaleString("en-IN");
const E=s=>typeof esc==="function"?esc(s):String(s==null?"":s);
const nm=s=>String(s||"").trim().toLowerCase().replace(/\s+/g," ").replace(/\s*(जी|भाई|ji|bhai)$/,"");
const SAD=window.SAD={};
SAD.outs=()=>(window.SG&&SG.advAll?SG.advAll():(S.galla||[])).filter(g=>g.kind==="out"&&g.adv&&!g.void);
const purch=()=>{const m=new Map();[...(S.purchHist||[]),...(S.purch||[])].forEach(p=>{if(p&&p.id)m.set(p.id,p)});return [...m.values()].filter(p=>!p.cancelled)};
/* एक एडवांस का पूरा हिसाब */
SAD.acct=function(a){const buys=purch().filter(p=>p.adv===a.id).sort((x,y)=>x.ts-y.ts),khs=(S.kharch||[]).filter(k=>k.adv===a.id);
  const backs=(window.SG&&SG.advAll?SG.advAll():[]).filter(g=>g.kind==="back"&&g.ref===a.id);
  const bt=r2(buys.reduce((s,p)=>s+n(p.paid!=null?p.paid:p.total),0)),kt=r2(khs.reduce((s,k)=>s+n(k.amt),0)),ret=r2(backs.reduce((s,g)=>s+n(g.total),0));
  const left=r2(n(a.total)-bt-kt-ret),closed=backs.length>0||left<=1,days=Math.floor((Date.now()-n(a.ts))/864e5);
  return {a,buys,khs,backs,bt,kt,ret,left,closed,days,late:!closed&&days>=3}};
SAD.spent=a=>SAD.acct(a).closed;
SAD.all=()=>SAD.outs().map(SAD.acct).sort((x,y)=>y.a.ts-x.a.ts);
/* जिसके नाम खुला एडवांस (सबसे पुराना पहले) */
SAD.openFor=function(name){const k=nm(name);if(!k)return null;return SAD.all().filter(x=>!x.closed&&x.left>1&&nm(x.a.person)===k).sort((x,y)=>x.a.ts-y.a.ts)[0]||null};
/* "गल्ले से" भुगतान → खुले एडवांस से जोड़ो (doc बदलता है); जुड़ा तो हिसाब लौटाता है */
SAD.link=function(doc,name){try{const x=SAD.openFor(name||doc.byName);if(!x)return null;doc.adv=x.a.id;doc.advPerson=x.a.person||"";doc.advTs=x.a.ts;return x}catch(e){return null}};
SAD.linkPurch=function(doc,name){if(!doc||doc.pay!=="galla")return null;const x=SAD.link(doc,name);if(x)doc.pay="adv";return x};
SAD.linkKh=function(k,name){if(!k||k.mode==="upi")return null;return SAD.link(k,name)};
SAD.note=x=>x?" · 🛒 "+(x.a.person||"")+" के एडवांस से जुड़ा (बचा "+RS(Math.max(0,x.left))+" से)":"";
/* ऑडिटर: 3 दिन से ज़्यादा बाकी = लाल */
SAD.late=()=>SAD.all().filter(x=>x.late);
/* खाता-शीट: मालिक को सब, साथी को सिर्फ़ अपने नाम के */
SAD.rowHTML=function(x){const a=x.a,own=S.isOwner;
  const L=[...x.buys.map(p=>`<div class="li"><div class="mid"><b>🧾 ${E(p.supName||"दुकान")}</b><span>${typeof fdate==="function"?fdate(p.date):p.date} ${typeof ftime==="function"?ftime(p.ts):""} · ${(p.lines||[]).length} सामान · ${(p.photos||[]).length?"📷 बिल "+(p.photos||[]).length:n(p.photoPending)>0?"📷 बिल भेजना बाकी":"⚠ बिल की फ़ोटो नहीं"}</span></div><div class="rt">${RS(p.paid!=null?p.paid:p.total)}${own?`<small><button class="lnk" data-sadp="${E(p.id)}">देखें</button></small>`:""}</div></div>`),
    ...x.khs.map(k=>`<div class="li"><div class="mid"><b>💸 ${E(k.what||"खर्च")}</b><span>${typeof ftime==="function"?ftime(k.ts):""}</span></div><div class="rt">${RS(k.amt)}</div></div>`),
    ...x.backs.map(g=>`<div class="li"><div class="mid"><b>🔁 गल्ले में लौटाए</b><span>${typeof ftime==="function"?ftime(g.ts):""} · ${E(g.byName||"")}</span></div><div class="rt">${RS(g.total)}</div></div>`)].join("");
  const st=x.closed?`<span class="pill green">✓ पूरा</span>`:`<span class="pill${x.late?" red":""}">बाकी ${RS(x.left)}${x.late?" · "+x.days+" दिन":""}</span>`;
  return `<div class="card" style="margin:8px 0;padding:10px${x.late?";border:2px solid var(--chili,#b91c1c)":""}"><div style="display:flex;justify-content:space-between;gap:8px;align-items:center"><b>🛒 ${E(a.person||"साथी")} · ${RS(a.total)}</b>${st}</div>
    <p class="note" style="margin:2px 0 6px">${typeof fdate==="function"?fdate(a.date):a.date} ${typeof ftime==="function"?ftime(a.ts):""} · दिया: ${E(a.byName||"")}${a.note?" · "+E(a.note):""}</p>
    ${L?`<div class="list" style="margin:0">${L}</div>`:`<p class="note" style="margin:0">अभी कोई खरीद नहीं जुड़ी।</p>`}
    <div class="amtline" style="margin-top:6px"><span>दिया ${RS(a.total)} − खरीद ${RS(x.bt+x.kt)} − लौटाए ${RS(x.ret)}</span><b style="color:${x.closed?"inherit":"var(--chili,#b91c1c)"}">बचा ${RS(Math.max(0,x.left))}</b></div>
    ${!x.closed?`<button class="big ghost" data-sadback="${E(a.id)}" style="margin-top:6px">🔁 बचा पैसा गल्ले में लौटाया</button>`:""}</div>`};
SAD.sheet=function(){const me=nm(typeof biller==="function"?biller():"");let L=SAD.all();if(!S.isOwner)L=L.filter(x=>nm(x.a.person)===me);
  const open=L.filter(x=>!x.closed),done=L.filter(x=>x.closed).slice(0,10),due=r2(open.reduce((s,x)=>s+Math.max(0,x.left),0));
  $("#sheet").innerHTML=`<div class="scrim" data-close><div class="sheet px" role="dialog" aria-label="एडवांस का खाता"><div class="grab"></div>
    <div class="sh-head"><div><h3>🛒 एडवांस का खाता</h3><span class="note">${open.length?open.length+" खुले · बाकी "+RS(due):"कोई एडवांस बाकी नहीं ✅"}</span></div><button class="x" data-close aria-label="बंद करें">✕</button></div>
    <p class="note" style="margin:4px 0">खरीद "गल्ले से" दर्ज करते ही ऐप उसे आपके एडवांस में जोड़ देता है — गल्ले से दोबारा नहीं घटता।</p>
    ${open.map(SAD.rowHTML).join("")||""}${done.length?`<details><summary class="note">✓ पूरे हुए (${done.length})</summary>${done.map(SAD.rowHTML).join("")}</details>`:""}</div></div>`;
  $("#sheet").onclick=e=>{if(e.target.matches("[data-close]")){closeSheet();return}
    const b=e.target.closest("[data-sadback]");if(b&&window.SG&&SG.backSheet){SG.backSheet(b.dataset.sadback);return}
    const p=e.target.closest("[data-sadp]");if(p&&window.SF&&SF.viewPurchase){const P=purch().find(z=>z.id===p.dataset.sadp);if(P)SF.viewPurchase(P);return}}};
/* गल्ला कार्ड की छोटी पट्टी */
SAD.stripHTML=function(){const me=nm(typeof biller==="function"?biller():"");let L=SAD.all().filter(x=>!x.closed);if(!S.isOwner)L=L.filter(x=>nm(x.a.person)===me);if(!L.length)return "";
  return `<button type="button" class="warn" data-sadopen style="display:block;width:100%;text-align:left;cursor:pointer">🛒 एडवांस बाकी: ${L.map(x=>E(x.a.person||"साथी")+" "+RS(Math.max(0,x.left))+(x.late?" 🔴 "+x.days+" दिन":"")).join(" · ")} — खाता देखें ›</button>`};
document.addEventListener("click",e=>{if(e.target.closest&&e.target.closest("[data-sadopen]")){e.preventDefault();SAD.sheet()}});
})();
