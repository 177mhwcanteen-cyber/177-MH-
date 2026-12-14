/* =====================================================================================================
   📊 14-12-2026 (विक्रम जी, भाग 4 — "आज ही चाहिए"): मालिक की "आज की रिपोर्ट" = window.SAJ
   • बिलिंग पट्टी के 🔍 पॉपअप में चौथा खाना (सिर्फ़ मालिक के फ़ोन पर — साथी के फ़ोन पर न बटन, न शीट, न छपाई)
   • एक टैप = 2 इंच पर्ची (नियम 15: प्रिंटर के सादे अक्षर, कोई काली भराई/तस्वीर नहीं, CAN + ESC @ से शुरू)
   • फ़ोन पर वही कार्ड + ग्राफ़ (हल्का SVG, कोई लाइब्रेरी नहीं — तेज़)
   • कोई नई Firebase पढ़ाई नहीं, सिवाय कल के बिलों के एक बार (SRR.dayBills, फ़ोन की याद में)
   • सिगरेट-तम्बाकू: पर्ची पर नाम नहीं — "MISC <कोड>" (नियम 7)
   ===================================================================================================== */
(function(){
const SAJ=window.SAJ={};
const n=v=>+v||0,r2=v=>Math.round(n(v)*100)/100;
const E=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const T=()=>typeof today==="function"?today():new Date().toISOString().slice(0,10);
const dAdd=(d,k)=>{if(typeof dayAdd==="function")return dayAdd(d,k);const x=new Date(d+"T12:00:00");x.setDate(x.getDate()+k);return x.toISOString().slice(0,10)};
const own=()=>typeof S!=="undefined"&&!!S.isOwner;
const rs=v=>"₹"+Math.round(n(v)).toLocaleString("en-IN");

/* श्रेणियाँ — विक्रम जी के कहे क्रम में */
SAJ.CATS=[["dry","🥜","ड्राई फ्रूट","DRY FRUIT"],["mithai","🍬","मिठाई","SWEETS"],["ff","⚡","फास्ट फूड","FAST FOOD"],["kirana","🛒","किराना","GROCERY"],
  ["dudh","🥛","दूध","MILK/DAIRY"],["sabzi","🥬","सब्ज़ी","VEG/FRUIT"],["tob","🚬","तम्बाकू-सिगरेट","TOBACCO"]];
SAJ.cat=function(l){try{const id=String(l&&l.id||"");if(l&&(l.sx||id.startsWith("sx-")))return "sabzi";
  const it=typeof item==="function"&&id?item(id):null;
  if(it&&typeof isTob==="function"&&isTob(it))return "tob";if(l&&l.secret)return "tob";
  if(it&&(it.sub==="dryfruit"||it.cat==="dryfruit"))return "dry";
  const s=typeof billSeg==="function"?billSeg(l):"shop";
  return s==="sabzi"?"sabzi":s==="ff"?"ff":s==="mithai"?"mithai":s==="other"?"dudh":"kirana"}catch(e){return "kirana"}};

/* ---------- हिसाब (शुद्ध — टेस्ट इसे जाँचता है) ---------- */
SAJ.sum=function(bills){const B=(bills||[]).filter(b=>b&&!b.cancelled&&b.mode!=="inst");
  const o={n:B.length,tot:0,cash:0,upi:0,ud:0,disc:[0,0],cat:{},items:{},hrs:{}};
  B.forEach(b=>{o.tot+=n(b.total);const p=b.pay||{};o.cash+=n(p.cash);o.upi+=n(p.upi);o.ud+=n(p.udhar);
    if(n(b.disc)>0){o.disc[0]++;o.disc[1]+=n(b.disc)}
    const h=new Date(n(b.ts)||Date.now()).getHours();o.hrs[h]=(o.hrs[h]||0)+n(b.total);
    (b.lines||[]).forEach(l=>{if(l.id==="xyz"){o.cat.kirana=(o.cat.kirana||0)+n(l.amt);return}const a=l.free?0:n(l.amt),k=SAJ.cat(l);o.cat[k]=(o.cat[k]||0)+a;
      const id=l.id||("n:"+l.name),x=o.items[id]||(o.items[id]={id,nm:l.realName||l.name||id,q:0,a:0,u:l.unit||"",k});x.q+=n(l.qty);x.a+=a})});
  ["tot","cash","upi","ud"].forEach(k=>o[k]=r2(o[k]));Object.keys(o.cat).forEach(k=>o.cat[k]=r2(o.cat[k]));o.disc[1]=r2(o.disc[1]);
  o.top=Object.values(o.items).sort((a,b)=>b.a-a.a).slice(0,10);return o};

SAJ.warn=function(){const W=[],d=T();if(typeof S==="undefined")return W;
  try{const P=(S.priceLog||[]).filter(l=>l&&l.field!=="cost"&&(typeof dOf==="function"?dOf(l.ts):new Date(l.ts).toISOString().slice(0,10))===d);
    if(P.length)W.push({k:"price",t:"✏️ भाव बदले: "+P.length,e:"PRICE CHANGED: "+P.length,x:P.slice(0,5).map(l=>[l.name,n(l.old),n(l.new),l.byName||""])})}catch(e){}
  try{const B=(S.dayBills||[]).filter(b=>!b.cancelled&&n(b.disc)>0);if(B.length)W.push({k:"disc",t:"🏷️ छूट: "+B.length+" बिल · "+rs(B.reduce((a,b)=>a+n(b.disc),0)),e:"DISCOUNT: "+B.length+" bills Rs."+Math.round(B.reduce((a,b)=>a+n(b.disc),0))})}catch(e){}
  try{const R=window.SB&&SB.rmOpen?SB.rmOpen():[];if(R.length)W.push({k:"rm",t:"🗑️ बिल से हटाया सामान: "+R.length+" · "+rs(R.reduce((a,[,v])=>a+n(v&&v.amt),0)),e:"REMOVED ITEMS: "+R.length})}catch(e){}
  try{const O=typeof outbox==="function"?outbox():[];if(O.length)W.push({k:"stuck",t:"⏳ रुके बिल (फ़ोन में): "+O.length,e:"STUCK BILLS: "+O.length})}catch(e){}
  try{const C=(S.dayBills||[]).filter(b=>b.cancelled);if(C.length)W.push({k:"cancel",t:"❌ रद्द बिल: "+C.length+" · "+rs(C.reduce((a,b)=>a+n(b.total),0)),e:"CANCELLED: "+C.length})}catch(e){}
  try{const U=(S.dayBills||[]).filter(b=>!b.cancelled&&b.settled===false);if(U.length)W.push({k:"due",t:"💳 भुगतान बाकी: "+U.length+" बिल",e:"PAYMENT DUE: "+U.length})}catch(e){}
  return W};

SAJ.galla=function(){try{if(typeof cashCalc!=="function")return null;const C=cashCalc(T());if(!C)return null;
  return {exp:C.expected!=null?r2(C.expected):null,cnt:C.counted!=null&&C.counted!==""?r2(C.counted):null,diff:C.diff!=null&&C.counted!=null&&C.counted!==""?r2(C.diff):null}}catch(e){return null}};

/* कल इसी समय तक (बराबर की तुलना) */
SAJ.load=async function(){const d=T(),y=dAdd(d,-1);let tb=[],yb=[];
  try{tb=typeof S!=="undefined"&&S.billsDate===d&&Array.isArray(S.dayBills)?S.dayBills:(window.SRR&&SRR.dayBills?await SRR.dayBills(d):[])}catch(e){}
  try{yb=window.SRR&&SRR.dayBills?await SRR.dayBills(y):[]}catch(e){}
  const now=new Date(),cut=new Date(y+"T00:00:00");cut.setHours(now.getHours(),now.getMinutes(),59,999);
  const t=SAJ.sum(tb),ya=SAJ.sum(yb),yc=SAJ.sum(yb.filter(b=>n(b.ts)<=cut.getTime()));
  return SAJ.R={d,y,ts:Date.now(),t,ya,yc,g:SAJ.galla(),w:SAJ.warn()}};

const arr=(a,b)=>{if(!b)return a>0?"▲ नया":"";const p=Math.round((a-b)/b*100);return p>0?"▲ "+p+"%":p<0?"▼ "+(-p)+"%":"= बराबर"};
const arrE=(a,b)=>{if(!b)return "";const p=Math.round((a-b)/b*100);return p>0?"UP "+p+"%":p<0?"DOWN "+(-p)+"%":"SAME"};
const tobNm=x=>{try{const it=typeof item==="function"&&x.id?item(x.id):null;return it&&typeof billNm==="function"?billNm(it):"Misc Item"}catch(e){return "Misc Item"}};

/* ---------- 🖨️ 2 इंच पर्ची: लाइनें (शुद्ध) ---------- */
SAJ.lines=function(R){R=R||SAJ.R;if(!R)return [];const t=R.t,yc=R.yc,L=[],cfg=window.SE_CONFIG||{};const dt=new Date(R.ts);
  const hm=dt.toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit",hour12:true}),df=R.d.split("-").reverse().join("-");
  L.push([(cfg.org==="bhairav"?"BHAIRAV":"177 MH")+" CANTEEN",1,1],["TODAY REPORT (OWNER)",1,1],[df+"  "+hm,1,0],["-"]);
  L.push(["TOTAL SALE : Rs."+Math.round(t.tot),0,1],["Yesterday same time: Rs."+Math.round(yc.tot)+" "+arrE(t.tot,yc.tot),0,0],
    ["CASH Rs."+Math.round(t.cash)+"  UPI Rs."+Math.round(t.upi),0,0],["UDHAR Rs."+Math.round(t.ud)+"  BILLS "+t.n+(yc.n?" (Y "+yc.n+")":""),0,0],["-"]);
  L.push(["CATEGORY",0,1]);SAJ.CATS.forEach(([k,,,en])=>{const a=t.cat[k]||0,b=yc.cat[k]||0;if(!a&&!b)return;L.push([SAJ.pad(en,11)+SAJ.pad("Rs."+Math.round(a),10,1)+" "+(arrE(a,b)||""),0,0])});
  L.push(["-"],["TOP 10 ITEMS",0,1]);t.top.forEach((x,i)=>{const nm=x.k==="tob"?tobNm(x):x.nm;L.push([(i+1)+". "+String(nm).slice(0,18)+" x"+(Math.round(x.q*100)/100)+" Rs."+Math.round(x.a),0,0])});
  if(!t.top.length)L.push(["(no sale yet)",0,0]);
  L.push(["-"],["GALLA (CASH DRAWER)",0,1]);const g=R.g;
  if(g){L.push(["Should be : "+(g.exp!=null?"Rs."+Math.round(g.exp):"-"),0,0],["Counted   : "+(g.cnt!=null?"Rs."+Math.round(g.cnt):"not counted"),0,0]);
    if(g.diff!=null)L.push(["Difference: "+(g.diff>0?"+":"")+"Rs."+Math.round(g.diff)+(Math.abs(g.diff)>50?"  !!":""),0,1])}else L.push(["-",0,0]);
  L.push(["-"],["WARNINGS",0,1]);if(R.w.length)R.w.forEach(w=>{L.push(["! "+w.e,0,0]);(w.x||[]).forEach(p=>L.push(["  "+String(p[0]||"").slice(0,16)+" "+Math.round(p[1])+">"+Math.round(p[2]),0,0]))});else L.push(["None - all OK",0,0]);
  L.push(["-"],["Vikram ji - only for owner",1,0]);return L};
SAJ.pad=(t,w,right)=>{t=String(t);return t.length>=w?t.slice(0,w):right?" ".repeat(w-t.length)+t:t+" ".repeat(w-t.length)};
SAJ.text=R=>SAJ.lines(R).map(x=>x[0]==="-"?"-".repeat(32):x[0]).join("\n");
SAJ.bytes=function(R){const U=window.SFP&&SFP.U;if(!U)return null;const W=(window.SE&&SE.printer&&SE.printer.width)||384,COLS=W>=576?48:32,B=U.Buf(),ESC=0x1b,GS=0x1d;
  B.raw(0x18,ESC,0x40,ESC,0x74,0,ESC,0x32);
  SAJ.lines(R).forEach(([t,c,b])=>{if(t==="-"){B.raw(ESC,0x61,0);B.txt("-".repeat(COLS));B.raw(0x0a);return}B.raw(ESC,0x61,c?1:0);if(b)B.raw(ESC,0x45,1);U.wrapTxt(t,COLS).forEach(x=>{B.txt(x);B.raw(0x0a)});if(b)B.raw(ESC,0x45,0)});
  B.raw(ESC,0x61,0,ESC,0x64,4,GS,0x56,0x42,0);return new Uint8Array(B.a)};
SAJ.print=async function(){if(!own())return "";const toastS=m=>{try{toast(m)}catch(e){}};
  try{const R=SAJ.R&&Date.now()-SAJ.R.ts<60000?SAJ.R:await SAJ.load();
    if(window.SE&&SE.canDirect&&SE.canDirect("bill")&&SE.printer&&SE.printer.addr&&SE.printer.type!=="tspl"&&window.SFP){const u8=SAJ.bytes(R);if(u8){toastS("🖨 आज की रिपोर्ट छप रही है…");await SE.rawPrint(SE.printer.addr,SFP.b64(u8),"bill");return "bt"}}
    if(typeof printHTMLWeb==="function"){printHTMLWeb(`<!doctype html><html><head><meta charset="utf-8"><style>@page{size:58mm auto;margin:0}body{margin:0;font:12px/1.3 monospace;white-space:pre-wrap;padding:2mm}</style></head><body>${E(SAJ.text(R))}</body></html>`);return "web"}
    toastS("प्रिंटर नहीं जुड़ा");return ""}catch(e){toastS("पर्ची नहीं छपी — "+(e&&(e.msg||e.message)||"प्रिंटर देखें"));return ""}};

/* ---------- 📱 फ़ोन का कार्ड + ग्राफ़ ---------- */
const hourSvg=(t,y)=>{const H=[];for(let h=7;h<=22;h++)H.push(h);let at=0,ay=0;const ct=H.map(h=>at+=n(t.hrs[h])),cy=H.map(h=>ay+=n(y.hrs[h]));
  const mx=Math.max(1,...ct,...cy),Wd=320,Ht=110,x=i=>8+i*(Wd-16)/(H.length-1),yy=v=>Ht-14-v/mx*(Ht-26);
  const nowH=new Date().getHours(),lt=ct.map((v,i)=>H[i]<=nowH?`${x(i).toFixed(1)},${yy(v).toFixed(1)}`:null).filter(Boolean).join(" "),ly=cy.map((v,i)=>`${x(i).toFixed(1)},${yy(v).toFixed(1)}`).join(" ");
  return `<svg class="saj-svg" viewBox="0 0 ${Wd} ${Ht}" role="img" aria-label="घंटे-वार बिक्री: आज बनाम कल"><polyline points="${ly}" fill="none" stroke="var(--ck-other,var(--muted,#888))" stroke-width="2" stroke-dasharray="4 3"/>
    <polyline points="${lt}" fill="none" stroke="var(--ck-money,var(--sky,#3b5bdb))" stroke-width="3" stroke-linejoin="round"/>
    ${[8,12,16,20].map(h=>`<text x="${x(H.indexOf(h))}" y="${Ht-2}" font-size="13" text-anchor="middle" fill="var(--ck-muted,var(--muted,#888))">${h%12||12}${h<12?"am":"pm"}</text>`).join("")}</svg>
    <div class="saj-lg"><span><i class="a"></i>आज</span><span><i class="b"></i>कल (पूरा दिन)</span></div>`};
SAJ.html=function(R){R=R||SAJ.R;if(!R)return `<p class="note">⏳ आज की रिपोर्ट बन रही है…</p>`;const t=R.t,yc=R.yc,g=R.g;
  const pm=t.tot?Math.round(t.cash/t.tot*100):0,pu=t.tot?Math.round(t.upi/t.tot*100):0,pd=Math.max(0,100-pm-pu);
  const cmax=Math.max(1,...SAJ.CATS.map(([k])=>n(t.cat[k])));
  /* 💡 14-12 चार्ट-किट: हर ग्राफ़ के ऊपर एक लाइन "इसका मतलब" */
  const MN=x=>window.SCK?SCK.mean(x):"",ct=SAJ.CATS.map(([k,ic,hi])=>[ic+" "+hi,n(t.cat[k])]).sort((a,b)=>b[1]-a[1])[0];
  return `<div class="saj-k"><div><small>कुल बिक्री</small><b>${rs(t.tot)}</b><em class="${t.tot>=yc.tot?"up":"dn"}">${arr(t.tot,yc.tot)} <span>कल इसी समय ${rs(yc.tot)}</span></em></div>
      <div><small>बिल</small><b>${t.n}</b><em>${yc.n?"कल "+yc.n:""}</em></div></div>
    ${t.tot?MN(pu>pm?`आज <b>UPI ज़्यादा (${pu}%)</b> — गल्ले में नकद कम आएगा, शाम को UPI ऐप से मिलान करें।`:`आज <b>नकद ज़्यादा (${pm}%)</b> — गल्ले की गिनती समय पर कराएँ।`):""}
    <div class="saj-pay" role="img" aria-label="नकद ${pm}%, UPI ${pu}%, उधार ${pd}%"><i class="c" style="width:${pm}%"></i><i class="u" style="width:${pu}%"></i><i class="d" style="width:${pd}%"></i></div>
    <div class="saj-pl"><span><i class="c"></i>नकद ${rs(t.cash)}</span><span><i class="u"></i>UPI ${rs(t.upi)}</span><span><i class="d"></i>उधार ${rs(t.ud)}</span></div>
    <h4>📈 घंटे-वार (आज बनाम कल)</h4>${MN(t.tot>=yc.tot?`अभी तक कल इसी समय से <b>${rs(t.tot-yc.tot)} ज़्यादा</b> बिका — केसरिया लकीर (आज) धूसर (कल) से ऊपर है।`:`अभी तक कल इसी समय से <b>${rs(yc.tot-t.tot)} कम</b> बिका — केसरिया लकीर (आज) धूसर (कल) से नीचे है।`)}${hourSvg(t,R.ya)}
    <h4>🗂️ श्रेणी-वार</h4>${ct&&ct[1]>0?MN(`आज सबसे ज़्यादा पैसा <b>${E(ct[0])}</b> से (${t.tot?Math.round(ct[1]/t.tot*100):0}%) — ▲▼ कल इसी समय से तुलना।`):""}<div class="saj-cat">${SAJ.CATS.map(([k,ic,hi])=>{const a=n(t.cat[k]),b=n(yc.cat[k]);if(!a&&!b)return "";return `<div class="r"><span>${ic} ${hi}</span><i style="width:${Math.max(2,Math.round(a/cmax*100))}%"></i><b>${rs(a)}</b><em class="${a>=b?"up":"dn"}">${arr(a,b)}</em></div>`}).join("")||`<p class="note">अभी कोई बिक्री नहीं</p>`}</div>
    <h4>🔝 सबसे ज़्यादा बिके 10</h4>${t.top.length?MN(`आज सबसे ज़्यादा <b>${E(t.top[0].nm)}</b> बिका (${rs(t.top[0].a)}) — इनका माल भरा रखें।`):""}<ol class="saj-top">${t.top.map(x=>`<li><span>${E(x.nm)}</span><em>× ${Math.round(x.q*100)/100}</em><b>${rs(x.a)}</b></li>`).join("")||"<li>—</li>"}</ol>
    <h4>💵 गल्ला</h4>${g?`<div class="saj-g"><div><small>होना चाहिए</small><b>${g.exp!=null?rs(g.exp):"—"}</b></div><div><small>गिना</small><b>${g.cnt!=null?rs(g.cnt):"अभी नहीं"}</b></div><div class="${g.diff!=null&&Math.abs(g.diff)>50?"bad":""}"><small>फ़र्क</small><b>${g.diff!=null?(g.diff>0?"+":"")+rs(g.diff).replace("₹-","-₹"):"—"}</b></div></div>`:`<p class="note">गल्ले का हिसाब नहीं मिला</p>`}
    <h4>🚨 ध्यान दें</h4>${R.w.length?`<ul class="saj-w">${R.w.map(w=>`<li>${E(w.t)}${(w.x||[]).length?`<small>${w.x.map(p=>E(p[0])+" "+Math.round(p[1])+"→"+Math.round(p[2])+(p[3]?" ("+E(p[3])+")":"")).join(" · ")}</small>`:""}</li>`).join("")}</ul>`:`<p class="saj-ok">✅ आज कोई गड़बड़ नहीं</p>`}`};
SAJ.open=async function(){if(!own()){try{toast("यह रिपोर्ट सिर्फ़ मालिक के फ़ोन पर है")}catch(e){}return}
  const sh=document.getElementById("sheet");if(!sh)return;
  const draw=()=>{sh.innerHTML=`<div class="scrim" data-close><div class="sheet px saj-sh" role="dialog" aria-label="आज की रिपोर्ट"><div class="grab"></div>
    <div class="sh-head"><div><h3>📊 आज की रिपोर्ट</h3><span class="note">सिर्फ़ आपके फ़ोन पर · ${SAJ.R?new Date(SAJ.R.ts).toLocaleTimeString("hi-IN",{hour:"numeric",minute:"2-digit"}):""}</span></div><button class="x" data-close aria-label="बंद करें">✕</button></div>
    <div class="saj-act"><button type="button" class="btn pri saj-pr" data-saj="print">🖨️ 2 इंच पर्ची छापें</button><button type="button" class="btn" data-saj="re" aria-label="ताज़ा करें">🔄</button></div>
    <div class="saj-body">${SAJ.html()}</div></div></div>`};
  sh.oninput=null;sh.onchange=null;sh.onkeydown=null;
  sh.onclick=async e=>{const b=e.target.closest("[data-saj]");if(b){e.preventDefault();if(b.dataset.saj==="print")await SAJ.print();else{SAJ.R=null;draw();await SAJ.load();if(document.querySelector(".saj-sh"))draw()}return}
    if(e.target.closest("[data-close]")&&(e.target.matches("[data-close]")||e.target.closest("button[data-close]")))try{closeSheet()}catch(x){sh.innerHTML=""}};
  draw();try{await SAJ.load()}catch(e){}if(document.querySelector(".saj-sh"))draw()};

/* ---------- रूप (सिर्फ़ CSS चर) ---------- */
const st=document.createElement("style");st.textContent=`
.saj-sh .saj-act{display:flex;gap:8px;margin:4px 0 10px}.saj-sh .saj-act .saj-pr{flex:1;min-height:48px;font-size:16px}.saj-sh .saj-act .btn{min-height:48px;min-width:48px}
.saj-sh h4{margin:14px 0 6px;font-size:15px}
.saj-k{display:grid;grid-template-columns:2fr 1fr;gap:8px}.saj-k>div{border:1px solid var(--line);border-radius:14px;padding:10px 12px;background:var(--surface)}
.saj-k small{display:block;color:var(--muted);font-size:12px}.saj-k b{display:block;font-size:24px;line-height:1.2}.saj-k em{font-style:normal;font-size:13px}.saj-k em span{color:var(--muted)}
.saj-sh .up{color:var(--leaf-ink,var(--leaf))}.saj-sh .dn{color:var(--chili)}
.saj-pay{display:flex;height:14px;border-radius:7px;overflow:hidden;margin:10px 0 4px;background:var(--line)}.saj-pay i,.saj-pl i{display:inline-block}
.saj-pay .c,.saj-pl .c{background:var(--ck-2,var(--leaf))}.saj-pay .u,.saj-pl .u{background:var(--ck-1,var(--sky))}.saj-pay .d,.saj-pl .d{background:var(--ck-3,var(--haldi))}
.saj-pay i+i{box-shadow:-2px 0 0 var(--surface)}
.saj-pl{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:13px}.saj-pl i,.saj-lg i{width:10px;height:10px;border-radius:3px;margin-right:4px;vertical-align:middle}
.saj-svg{width:100%;height:auto;max-height:150px;display:block}.saj-lg{display:flex;gap:14px;font-size:13px;color:var(--muted)}.saj-lg .a{background:var(--ck-money,var(--sky))}.saj-lg .b{background:var(--ck-other,var(--muted))}
.saj-cat .r{display:grid;grid-template-columns:118px 1fr auto auto;align-items:center;gap:6px;min-height:30px;font-size:14px}
.saj-cat .r i{height:12px;border-radius:0 4px 4px 0;background:var(--ck-money,var(--sky));display:block}.saj-cat .r em{font-style:normal;font-size:12px;min-width:46px;text-align:right}
.saj-top{margin:0;padding-left:22px}.saj-top li{display:grid;grid-template-columns:1fr auto auto;gap:8px;font-size:14px;padding:3px 0;border-bottom:1px dashed var(--line)}.saj-top em{font-style:normal;color:var(--muted)}
.saj-top li span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.saj-g{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.saj-g>div{border:1px solid var(--line);border-radius:12px;padding:8px;background:var(--surface)}.saj-g small{display:block;color:var(--muted);font-size:12px}.saj-g b{font-size:17px}
.saj-g .bad{border-color:var(--chili)}.saj-g .bad b{color:var(--chili)}
.saj-w{margin:0;padding:0;list-style:none}.saj-w li{padding:8px 10px;margin:0 0 6px;border-radius:10px;background:var(--chili-bg);color:var(--chili);font-size:14px}.saj-w small{display:block;color:var(--ink);margin-top:2px}
.saj-ok{padding:8px 10px;border-radius:10px;background:var(--ok-bg);margin:0}
.sbb-jo.aj{grid-column:1/-1;min-height:64px;grid-template-columns:auto 1fr;justify-items:start;text-align:left;column-gap:10px}.sbb-jo.aj span{grid-row:1/3}.sbb-jo.aj b,.sbb-jo.aj small{grid-column:2}`;
document.head.appendChild(st);
})();
