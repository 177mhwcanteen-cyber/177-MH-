/* 💵 SG — गल्ला: सुबह खोलना, हर 2-3 घंटे नोट गिनती, पैसा देना/निकालना, रात को बंद करना
   साथी सिर्फ़ गिनकर लिखते हैं — "होना चाहिए" कभी नहीं दिखता।
   मालिक को हर गिनती पर उसी समय का "होना चाहिए" और फर्क दिखता है। डेटा: days/{date}/galla/{id} */
(function(){
"use strict";
const SG=window.SG={};
const NOTES=[500,200,100,50,20,10];/* 12-12 (विक्रम जी): ₹2000 का नोट बंद हो चुका — गिनती में नहीं (पुरानी गिनती का total वैसा ही) */
const KIND={open:["🌅","गल्ला खोला"],count:["💵","गिनती"],out:["📤","पैसा दिया/निकाला"],close:["🔒","गल्ला बंद"],in:["📥","पैसा डाला"],back:["🔁","खरीद का हिसाब मिला"],
  khula:["🪙","खुले दिए (डिब्बा)"],krefill:["🪙","खुले का रिफिल"],kset:["🪙","खुले का डिब्बा सेट"],kcnt:["🙈","खुले का डिब्बा गिना"]};
const KH=k=>k==="khula"||k==="krefill"||k==="kset"||k==="kcnt";
const khTxt=g=>{const f=o=>Object.entries(o||{}).sort((a,b)=>b[0]-a[0]).map(([v,c])=>c+"×₹"+v).join(" + ");return g.kind==="kset"?(S.isOwner?"डिब्बा "+rs(g.amt||0):"डिब्बा सेट"):g.kind==="kcnt"?(S.isOwner?"गिना "+rs(g.amt||0):"गिना")+(S.isOwner?(Math.abs(+g.df||0)<=0.5?" · ✅ पूरा मिला":" · "+((+g.df)<0?rs(-g.df)+" कम":"+"+rs(g.df)+" ज़्यादा")):""):f(g.in)+" डाले → "+f(g.out)+" निकाले"};
const ADV="🛒 खरीद के लिए साथी को";
const SELF="🙋 साथी ने अपने लिए लिया";
const OUT_TO=[ADV,"विक्रम जी को दिए",SELF,"बैंक में जमा","दूसरी दुकान को","दूसरा काम"];
/* 11-12-2026 (विक्रम जी, फ़ैसला 11): किसे दिया हमेशा लिखा जाए — सिर्फ़ "विक्रम जी को दिए" में नाम नहीं (नाम वही है); बैंक में भी "किसने जमा कराया" ज़रूरी */
const NOPER=t=>t==="विक्रम जी को दिए";const NONOTE=t=>t==="विक्रम जी को दिए"||t==="बैंक में जमा";
const num=v=>{const n=parseFloat(String(v==null?"":v).replace(/[^\d.\-]/g,""));return isFinite(n)?n:0};
const r2=v=>Math.round(v*100)/100;
const dayAdd=(d,n)=>{const x=new Date(d+"T12:00:00");x.setDate(x.getDate()+n);return today(x)};
const LSg={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
S.galla=[];

SG.hrs=()=>{const h=+((S.settings||{}).gallaHrs);return h>=1&&h<=8?h:1};
/* ⏰ 20-11-2026 (विक्रम जी): हर घंटे गल्ले की गिनती — सुबह 7 से रात 10 तक (settings gallaFrom/gallaTo), हर घंटे का "खाना" (slot)।
   गिनती होते ही days/{date}/meta/gh = {d,h,ts,by,closed} → APK की घंटी-सेवा (OrderRingService) इसी 1 doc को देखकर
   साथी के फोन पर अलार्म बजाती है, 15 मिनट बाद भी न हो तो मालिक के फोन पर। */
SG.win=()=>{const st=S.settings||{},f=+st.gallaFrom,t=+st.gallaTo;return [f>=0&&f<=23?f:7,t>=1&&t<=24&&t>(f>=0?f:7)?t:22]};
SG.slots=function(){const [f,t]=SG.win(),L=SG.list().filter(g=>g.kind==="open"||g.kind==="count"||g.kind==="close"),out=[];const now=new Date(),isT=S.billsDate===today(),H=now.getHours();
  const closeTs=(L.find(g=>g.kind==="close")||{}).ts||0;
  for(let h=f;h<t;h++){const e=L.filter(g=>new Date(g.ts).getHours()===h);const last=e[e.length-1]||null;
    const past=!isT||h<H,cur=isT&&h===H,afterClose=closeTs&&new Date(closeTs).getHours()<h;
    out.push({h,e:last,n:e.length,st:last?"ok":afterClose?"off":past?"miss":cur?"now":"later"})}
  return out};
/* 01-12: ऐप खुलते ही आज की आख़िरी गिनती/खुला/बंद से meta/gh पक्का (पुराने दिनों में छूटी हो तो भी) */
SG.ghSync=function(){try{if(S.demo||!S.db||!Array.isArray(S.galla))return;const L=S.galla.filter(g=>g&&g.date===today()&&/^(open|count|close)$/.test(g.kind)&&g.ts).sort((a,b)=>a.ts-b.ts);const g=L[L.length-1];if(g&&!(SG.gh&&+SG.gh.ts>=g.ts))SG.ghMark(g)}catch(e){}};
/* 🙈 14-12 (विक्रम जी, भाग 5): meta/gh में कोई रकम नहीं — सिर्फ़ कब खुला/गिना/बंद हुआ और खुले एडवांस (किसे, कितना) — साथी का फ़ोन गल्ले की बाकी एंट्री नहीं पढ़ सकता */
SG.ghMark=function(doc){try{if(S.demo||!S.db)return;if(SG.gh&&+SG.gh.ts>doc.ts)return;const h=new Date(doc.ts).getHours();S.db.doc("days/"+today()+"/meta/gh").set({d:today(),h,ts:doc.ts,by:doc.byName||"",closed:doc.kind==="close",hs:{[h]:{ts:doc.ts,by:doc.byName||""}},...(doc.kind==="open"?{o:doc.ts,oBy:doc.byName||""}:{})},{merge:true}).catch(()=>{})}catch(e){}};
SG.ghAdv=function(id,doc,done){try{if(S.demo||!S.db)return;const d=done?(doc.refDate||today()):today();S.db.doc("days/"+d+"/meta/gh").set({adv:{[done?doc.ref:id]:done?{done:1}:{p:doc.person||"",t:num(doc.total),ts:doc.ts,by:doc.byName||""}}},{merge:true}).catch(()=>{})}catch(e){}};
/* साथी के फ़ोन पर: अपनी एंट्री + meta/gh से बिना रकम के निशान (कब खुला/आख़िरी गिनती/बंद) + खुले एडवांस */
const ghStub=(gh,d,own)=>{const R=[];if(!gh)return R;const has=ts=>own.some(g=>g.ts===ts);
  if(gh.o&&!own.some(g=>g.kind==="open"))R.push({id:"_go"+d,kind:"open",ts:+gh.o,date:d,byName:gh.oBy||"",_s:1});
  /* हर घंटे की गिनती का निशान (hs) — सिर्फ़ समय + नाम, रकम नहीं */
  Object.entries(gh.hs||{}).forEach(([h,x])=>{if(!x||!x.ts||+x.ts===+gh.o||+x.ts===+gh.ts||has(+x.ts))return;R.push({id:"_gh"+h,kind:"count",ts:+x.ts,date:d,byName:x.by||"",_s:1})});
  if(gh.ts&&+gh.ts!==+gh.o&&!has(+gh.ts))R.push({id:"_gl"+d,kind:gh.closed?"close":"count",ts:+gh.ts,date:d,byName:gh.by||"",_s:1});
  Object.entries(gh.adv||{}).forEach(([id,a])=>{if(!a||!a.ts||own.some(g=>g.id===id))return;R.push({id,kind:"out",adv:true,to:ADV,person:a.p||"",total:num(a.t),ts:+a.ts,date:d,byName:a.by||"",_s:1});if(a.done)R.push({id:"_gb"+id,kind:"back",ref:id,ts:+a.ts+1,date:d,_s:1})});
  return R};
const hh=h=>{const a=h%12||12;return a+(h<12?" AM":" PM")};
/* 📈 हर घंटे का ग्राफ़ — बार = उस घंटे गिना पैसा; मालिक को "होना चाहिए" की लाइन भी; छूटे घंटे लाल */
SG.staffStatus=function(){const st=SG.state(),isT=S.billsDate===today();if(!isT)return null;
  if(st.close)return {k:"close",t:"🔒 आज का गल्ला बंद हो गया",s:ftime(st.close.ts)+(st.close.byName?" · "+st.close.byName:"")};
  if(!st.open)return {k:"due",t:"❌ अभी गिनती बाकी — आज गल्ला खोलना है",s:""};
  const now=SG.hrs()===1?SG.slots().find(x=>x.st==="now"):null,last=st.last;
  const due=SG.hrs()===1?!!(now&&!now.e):!!(last&&Date.now()-last.ts>=SG.hrs()*36e5);
  if(due)return {k:"due",t:"❌ अभी गिनती बाकी",s:last?"पिछली गिनती "+ftime(last.ts):""};
  const mine=(S.galla||[]).filter(g=>!g.void&&g.by===S.uid&&/^(open|count|close)$/.test(g.kind)).sort((a,b)=>b.ts-a.ts)[0];
  return mine&&last&&mine.ts>=last.ts?{k:"ok",t:"✅ आपकी गिनती दर्ज हो गई",s:ftime(mine.ts)}:{k:"ok",t:"✅ इस बार की गिनती दर्ज हो गई",s:last?ftime(last.ts)+(last.byName?" · "+last.byName:""):""}};
/* 🔄 सौंपा पर अभी "✅ मिला" नहीं हुआ (आज) — सबको दिखे, रकम किसी को नहीं */
SG.handPending=function(){try{const st=SG.state();return st.L.filter(g=>g.kind==="count"&&g.hand&&!g.void&&!st.L.some(x=>x.recv&&x.recv.id===g.id))}catch(e){return []}};
/* 🔄 सौंपने में फ़र्क (शुद्ध, मालिक के लिए): सौंपा कुल vs लेने वाले की गिनती */
SG.handGaps=function(L){L=L||(SG.state().L);return L.filter(g=>g.recv&&g.recv.id).map(r=>{const h=L.find(x=>x.id===r.recv.id);if(!h)return null;
  return {from:h.byName||"",to:r.byName||"",gave:num(h.total),got:num(r.total),df:r2(num(r.total)-num(h.total)),ts:r.ts,hand:h,recv:r}}).filter(Boolean)};
SG.handHTML=function(){const P=SG.handPending();if(!P.length||S.billsDate!==today())return "";
  return P.map(h=>`<div class="sg-st warn" role="status"><b>🔄 ${esc(h.byName||"साथी")} ने ${ftime(h.ts)} पर गल्ला सौंपा${h.hand&&h.hand.to?" → "+esc(h.hand.to):""}</b><span>लेने वाले: बिना देखे नोट गिनें और ✅ दबाएँ</span><button type="button" class="big" data-sg="recv:${esc(h.id)}">✅ गिनकर मिला</button></div>`).join("")};
SG.staffStatusHTML=function(){const x=SG.staffStatus();if(!x)return "";return `<div class="sg-st ${x.k}" role="status"><b>${esc(x.t)}</b>${x.s?`<span>${esc(x.s)}</span>`:""}</div>`};
SG.graphHTML=function(own){const sl=SG.slots();if(!sl.length)return "";const vals=sl.map(x=>x.e?(own?num(x.e.total):1):0);/* 🙈 14-12: साथी के चार्ट में रकम नहीं — सिर्फ़ गिना/छूटा */
  const ex=own?sl.map(x=>x.e?SG.expAt(x.e.ts).exp:null):[];const mx=Math.max(100,...vals,...ex.filter(v=>v!=null));
  const W=sl.length*30+30,H=150,bh=v=>Math.round(v/mx*(H-40));
  let prev=null;const bars=sl.map((x,i)=>{const X=20+i*30,v=vals[i],c=x.st==="ok"?"#16a34a":x.st==="miss"?"#dc2626":x.st==="now"?"#f59e0b":"#d1d5db";
    const d=x.e&&prev!=null?v-prev:null;if(x.e)prev=v;
    return `<g><rect x="${X}" y="${H-20-(x.e?bh(v):6)}" width="22" height="${x.e?Math.max(2,bh(v)):6}" rx="4" fill="${c}"><title>${hh(x.h)} · ${x.e?(own?rs(v)+" · ":"गिना · ")+esc(x.e.byName||""):x.st==="miss"?"गिनती नहीं हुई":""}</title></rect>
      <text x="${X+11}" y="${H-6}" font-size="9" text-anchor="middle" fill="#6b7280">${x.h%12||12}</text>
      ${x.e&&own?`<text x="${X+11}" y="${H-24-bh(v)}" font-size="8.5" text-anchor="middle" fill="${d==null?"#374151":d<0?"#dc2626":"#15803d"}">${d==null?Math.round(v/100)/10+"k":(d>=0?"+":"")+Math.round(d)}</text>`:x.st==="miss"?`<text x="${X+11}" y="${H-30}" font-size="11" text-anchor="middle">✗</text>`:""}</g>`}).join("");
  const exL=own&&ex.some(v=>v!=null)?`<polyline fill="none" stroke="#2563eb" stroke-width="2" stroke-dasharray="4 3" points="${sl.map((x,i)=>ex[i]==null?null:(31+i*30)+","+(H-20-bh(ex[i]))).filter(Boolean).join(" ")}"/>`:"";
  const miss=sl.filter(x=>x.st==="miss"),ok=sl.filter(x=>x.st==="ok").length;
  return `<div class="sg-graph"><div class="sg-gh"><b>⏰ हर घंटे की गिनती</b><span>${ok}/${sl.filter(x=>x.st!=="later"&&x.st!=="off").length} हुई${miss.length?` · <b style="color:#dc2626">${miss.length} छूटी</b>`:""}</span></div>
    <div class="sg-gw"><svg viewBox="0 0 ${W} ${H}" width="100%" preserveAspectRatio="xMidYMid meet" style="display:block;max-height:${H}px" role="img" aria-label="हर घंटे का गल्ला">${bars}${exL}</svg></div>
    <div class="sg-leg"><span><i style="background:#16a34a"></i>गिना</span><span><i style="background:#dc2626"></i>छूटा</span><span><i style="background:#f59e0b"></i>अभी</span>${own?`<span><i style="background:#2563eb"></i>होना चाहिए</span>`:""}${own?"<span>ऊपर का अंक = पिछली गिनती से बढ़ा/घटा</span>":""}</div>
    ${miss.length?`<div class="warn" style="margin-top:6px">✗ गिनती नहीं हुई: ${miss.map(x=>hh(x.h)).join(", ")}</div>`:""}</div>`};
SG.list=()=>{const L=(S.galla||[]).filter(g=>!g.void);return (!S.isOwner&&SG.gh&&S.billsDate===today()?L.concat(ghStub(SG.gh,today(),L)):L.slice()).sort((a,b)=>a.ts-b.ts)};
SG.state=function(){const L=SG.list();const open=L.find(g=>g.kind==="open")||null;const closes=L.filter(g=>g.kind==="close");
  const counts=L.filter(g=>g.kind==="open"||g.kind==="count"||g.kind==="close");const last=counts.length?counts[counts.length-1]:null;
  /* 💵 24-12 (महा-सुधार): सुबह गल्ला खोलने से पहले वाली "बंद" गिनती कल रात की है — आज की नहीं (पहले वह हो तो रात का 🔒 "गल्ला बंद" बटन दिन भर छिप जाता और हज़ारों का झूठा फ़र्क दिखता) */
  const cl=open?closes.filter(g=>g.ts>open.ts):closes;
  return {L,open,close:cl.length?cl[cl.length-1]:null,last,outs:L.filter(g=>g.kind==="out"),ins:L.filter(g=>g.kind==="in")}};
/* 🕵️ 11-12: सुबह खुला ≠ कल रात "कल के लिए छोड़ा" — मालिक को लाल (कौन खोला, कौन बंद किया) */
SG.openGap=function(){const st=SG.state();if(!st.open)return null;const C=OLD.filter(g=>g.kind==="close"&&!g.void&&g.date!==st.open.date).sort((a,b)=>b.ts-a.ts)[0];if(!C)return null;
  const keep=C.keep!=null?num(C.keep):null;if(keep==null)return null;return {open:num(st.open.total),keep,df:r2(num(st.open.total)-keep),by:st.open.byName||"",closeBy:C.byName||"",cdate:C.date||""}};

/* उसी समय गल्ले में कितना होना चाहिए (सिर्फ़ मालिक के फ़ोन पर गिना जाता है) */
SG.expAt=function(t){
  const st=SG.state();const base=st.open?num(st.open.total):num((S.settings||{}).float);const t0=st.open?st.open.ts:0;
  const at=x=>x>t0&&x<=t;
  const bills=(S.dayBills||[]).filter(b=>!b.cancelled&&b.mode!=="inst");
  const cash=bills.reduce((a,b)=>a+(at(b.settleTs||b.ts)?num(b.pay&&b.pay.cash):0),0);
  const jama=(S.ledger||[]).filter(l=>l.date===S.billsDate&&l.type==="jama"&&l.mode!=="upi"&&l.mode!=="return"&&at(l.ts)).reduce((a,l)=>a+num(l.amt),0);
  const kh=(S.kharch||[]).filter(k=>k.mode!=="upi"&&!k.adv&&at(k.ts)).reduce((a,k)=>a+num(k.amt),0);
  const pu=(window.SF&&SF.livePurch?SF.livePurch():[]).filter(p=>p.pay==="galla"&&at(p.ts)).reduce((a,p)=>a+num(p.paid),0);
  const out=st.outs.filter(o=>at(o.ts)).reduce((a,o)=>a+num(o.total),0)-SG.list().filter(g=>(g.kind==="back"||g.kind==="in")&&at(g.ts)).reduce((a,g)=>a+num(g.total),0);
  const rv=window.SV?SV.cashAt(S.billsDate,t0,t):0;
  const sp=window.SF&&SF.gallaSupPay?SF.gallaSupPay(S.billsDate,t0,t):0;/* 11-12 ऑडिट-2: सप्लायर को गल्ले से दिया */
  return {base,cash:r2(cash),jama:r2(jama),kh:r2(kh),pu:r2(pu+sp),sp:r2(sp),out:r2(out),rv,exp:r2(base+cash+jama-kh-pu-sp-out+rv)};
};
/* 📱 11-12: UPI का मिलान — ऐप के बिलों/उधारी-वसूली में आया UPI (समय t तक) बनाम साथी ने QR/बैंक ऐप देखकर लिखा */
SG.upiApp=function(t){t=t||Date.now();const b=(S.dayBills||[]).filter(b=>!b.cancelled&&b.mode!=="inst"&&(b.settleTs||b.ts)<=t).reduce((a,b)=>a+num(b.pay&&b.pay.upi),0);
  const j=(S.ledger||[]).filter(l=>l.date===S.billsDate&&l.type==="jama"&&l.mode==="upi"&&l.ts<=t).reduce((a,l)=>a+num(l.amt),0);return {bill:r2(b),jama:r2(j),tot:r2(b+j)}};
SG.upiRow=function(g){if(g.upi==null)return "";const a=SG.upiApp(g.ts).tot,df=r2(num(g.upi)-a);return ` · 📱 UPI लिखा ${rs(g.upi)}, ऐप में ${rs(a)}${Math.abs(df)>20?` <b style="color:#b91c1c">(${df<0?rs(-df)+" कम":"+"+rs(df)+" ज़्यादा"} — ${esc(g.byName||"")})</b>`:" ✓"}`};
/* सुबह की खुलाई में लिखा "कल का UPI बैंक में" बनाम कल रात बंदी में लिखा UPI */
SG.upiOpenRow=function(g){if(g.upiY==null)return "";const C=OLD.filter(x=>x.kind==="close"&&!x.void&&x.date!==g.date&&x.upi!=null).sort((a,b)=>b.ts-a.ts)[0];
  return ` · 📱 कल का UPI बैंक में ${rs(g.upiY)}${C?`, कल रात बंदी में लिखा ${rs(C.upi)}${Math.abs(r2(num(g.upiY)-num(C.upi)))>20?` <b style="color:#b91c1c">(फ़र्क ${rs(Math.abs(r2(num(g.upiY)-num(C.upi))))})</b>`:" ✓"}`:""}`};
/* 🛒 खरीद के लिए गल्ले से दिया पैसा = "हिसाब बाकी" जब तक "🔁 हिसाब मिला" (बिल कितने का + कितने वापस) न दर्ज हो — 3 दिन तक पीछा */
let OLD=[];SG.loadOld=async function(){if(S.demo||!S.db)return;const L=[],own=!S.isOwner;for(const k of [1,2,3,4,5,6,7]){/* 11-12: एडवांस 3 दिन+ बाकी = लाल, इसलिए 7 दिन */const d=dayAdd(today(),-k);
  try{const c=S.db.collection("days/"+d+"/galla");const q=await (own?c.where("by","==",S.uid):c).get();const M=q.docs.map(x=>({id:x.id,...x.data()}));M.forEach(x=>L.push(x));
    /* 🙈 14-12: साथी दूसरों की गल्ला-एंट्री नहीं पढ़ता — दूसरे दिनों के खुले एडवांस meta/gh से */
    if(own){const g=await S.db.doc("days/"+d+"/meta/gh").get();if(g.exists)ghStub({adv:(g.data()||{}).adv},d,M).forEach(x=>L.push(x))}}catch(e){}}OLD=L};
SG.advAll=()=>{const T=(S.galla||[]).filter(g=>!g.void);return [...OLD,...T,...(!S.isOwner&&SG.gh?ghStub({adv:SG.gh.adv},today(),T):[])].filter(g=>!g.void)};
SG.openAdv=function(){const A=SG.advAll(),done=new Set(A.filter(g=>g.kind==="back").map(g=>g.ref));return A.filter(g=>g.kind==="out"&&g.adv&&!done.has(g.id)&&!(window.SAD&&SAD.spent(g))).sort((a,b)=>a.ts-b.ts)};
SG.backSheet=function(ref){if(!biller()){openBiller(()=>SG.backSheet(ref));return}const L=SG.openAdv();if(!L.length){toast("कोई हिसाब बाकी नहीं ✅");return}
  let sel=L.find(x=>x.id===ref)||L[0],buy="",back="",note="";
  /* 🛒 11-12: एडवांस से जुड़ी खरीद पहले से भरी */const pre=()=>{const x=window.SAD?SAD.acct(sel):null;buy=x&&x.bt+x.kt>0?String(x.bt+x.kt):""};pre();
  const draw=()=>{const f=r2(num(sel.total)-num(buy)-num(back));
    $("#sheet").innerHTML=`<div class="scrim" data-close><div class="sheet px sg-sh" role="dialog" aria-label="खरीद का हिसाब"><div class="grab"></div>
    <div class="sh-head"><div><h3>🔁 खरीद का हिसाब</h3><span class="note">${esc(biller())} · ${ftime(Date.now())}</span></div><button class="x" data-close aria-label="बंद करें">✕</button></div>
    <div class="seg">${L.map(x=>`<button class="chip" data-sgref="${esc(x.id)}" aria-pressed="${x.id===sel.id}">${esc(x.person||"साथी")} · ${rs(x.total)} · ${x.date!==today()?fdate(x.date)+" ":""}${ftime(x.ts)}</button>`).join("")}</div>
    <p class="note" style="margin:6px 0">${esc(sel.person||"")} को ${rs(sel.total)} दिए थे${sel.note?" — "+esc(sel.note):""}। बिल देखकर लिखें:</p>
    <label class="fld">🧾 खरीद हुई (बिल कुल) ₹<input class="inp" id="sgBuy" inputmode="decimal" value="${esc(buy)}"></label>
    <label class="fld">💵 बचे पैसे गल्ले में वापस ₹<input class="inp" id="sgBack" inputmode="decimal" value="${esc(back)}"></label>
    <label class="fld">नोट<input class="inp" id="sgNote2" value="${esc(note)}" placeholder="दुकान का नाम / बिल नंबर"></label>
    <div class="amtline sg-tot"><span>फ़र्क</span><b id="sgF" style="color:${Math.abs(f)<=1?"inherit":"#b91c1c"}">${Math.abs(f)<=1?"✅ पूरा":rs(f)+(f>0?" कम लौटे":" ज़्यादा")}</b></div>
    <button class="big" data-sgbsave>✓ हिसाब पक्का करें</button></div></div>`};
  draw();const sh=$("#sheet");
  sh.oninput=e=>{const t=e.target;if(t.id==="sgBuy")buy=t.value;if(t.id==="sgBack")back=t.value;if(t.id==="sgNote2")note=t.value;const f=r2(num(sel.total)-num(buy)-num(back)),F=$("#sgF");if(F){F.textContent=Math.abs(f)<=1?"✅ पूरा":rs(f)+(f>0?" कम लौटे":" ज़्यादा");F.style.color=Math.abs(f)<=1?"inherit":"#b91c1c"}};
  sh.onclick=async e=>{if(e.target.matches("[data-close]")){closeSheet();return}const c=e.target.closest("[data-sgref]");if(c){sel=L.find(x=>x.id===c.dataset.sgref)||sel;pre();draw();return}
    if(!e.target.closest("[data-sgbsave]"))return;if(!(num(buy)>0)&&!(num(back)>0)){toast("खरीद या वापस — कम से कम एक लिखें");return}
    const doc={kind:"back",total:r2(num(back)),buy:r2(num(buy)),ref:sel.id,refDate:sel.date||today(),person:sel.person||"",given:num(sel.total),fark:r2(num(sel.total)-num(buy)-num(back)),note:String(note).trim().slice(0,120),ts:Date.now(),date:today(),by:S.uid||"",byName:biller()};
    const id="g"+doc.ts.toString(36)+Math.random().toString(36).slice(2,5);
    const bb=e.target.closest("[data-sgbsave]");if(bb.dataset.busy)return;bb.dataset.busy="1";bb.disabled=true;/* 23-11: दो बार दबने पर दो एंट्री नहीं — रोक सिर्फ़ इसी बटन पर (24-11: नेट न हो तो बाकी गल्ला-काम न रुके) */
    try{if(!S.demo)await S.db.collection("days/"+today()+"/galla").doc(id).set(doc);S.galla.push({id,...doc});SG.ghAdv(id,doc,true);closeSheet();beep(Math.abs(doc.fark)<=1);
      toast(Math.abs(doc.fark)<=1?"✓ हिसाब पूरा — "+esc(doc.person):"⚠ हिसाब में "+rs(doc.fark)+" फ़र्क — विक्रम जी को दिखेगा");if(S.tab==="day"&&typeof renderDay==="function")renderDay();const nb=document.getElementById("sgNag");if(nb)nb.remove()}
    catch(err){delete bb.dataset.busy;bb.disabled=false;toast("सेव नहीं हुआ — नेट देखें")}}};
/* cashCalc (दिन का हिसाब) के लिए: खोला/बंद/दिया */
/* 💵 24-12 (महा-सुधार): जोड़-घटाव सिर्फ़ गल्ला खुलने (t0) के बाद का — पहले सुबह खोलने से पहले दिया पैसा भी घटता था (22-12: "होना चाहिए" माइनस में)।
   खुलने से पहले की बातें अलग: pre = कल रात वाली गिनती − दिया + बीच की नकद = इतने से खुलना चाहिए था; df = असल में कितना ज़्यादा/कम खुला */
SG.mv=L=>r2(L.filter(g=>g.kind==="out").reduce((a,g)=>a+num(g.total),0)-L.filter(g=>g.kind==="back"||g.kind==="in").reduce((a,g)=>a+num(g.total),0));
SG.pre=function(st){st=st||SG.state();if(!st.open)return null;const P=st.L.filter(g=>g.ts<st.open.ts),c=P.filter(g=>g.kind==="close"||g.kind==="count").pop();if(!c)return null;
  const cash=r2((S.dayBills||[]).filter(b=>!b.cancelled&&b.mode!=="inst"&&(b.settleTs||b.ts)>c.ts&&(b.settleTs||b.ts)<=st.open.ts).reduce((a,b)=>a+num(b.pay&&b.pay.cash),0)),out=SG.mv(P.filter(g=>g.ts>=c.ts)),exp=r2(num(c.total)+cash-out);
  return {ts:c.ts,close:num(c.total),out,cash,exp,open:num(st.open.total),df:r2(num(st.open.total)-exp),by:c.byName||""}};
SG.forCalc=function(){const st=SG.state();if(!st.open&&!st.close&&!st.outs.length)return null;const t0=st.open?st.open.ts:0;
  return {t0,t1:st.close?st.close.ts:0,float:st.open?num(st.open.total):null,counted:st.close?num(st.close.total):null,out:SG.mv(st.L.filter(g=>g.ts>t0)),closeBy:st.close?st.close.byName:"",pre:SG.pre(st)}};

SG.listen=function(d){S.galla=[];SG.gh=null;if(S.demo||!S.db)return ()=>{};let first=true;
  /* 🙈 14-12 (विक्रम जी, भाग 5): साथी का फ़ोन सिर्फ़ अपनी गल्ला-एंट्री पढ़ता है (Firebase नियम भी यही) + meta/gh (बिना रकम) */
  const own=!S.isOwner,c=S.db.collection("days/"+d+"/galla");let u2=()=>{};
  if(own)u2=S.db.doc("days/"+d+"/meta/gh").onSnapshot(s=>{SG.gh=s.exists?s.data():null;if(S.tab==="day"&&typeof renderDay==="function")renderDay()},()=>{});
  const u1=(own?c.where("by","==",S.uid):c).onSnapshot(s=>{
    const prev=new Set((S.galla||[]).map(g=>g.id));S.galla=s.docs.map(x=>({id:x.id,...x.data()}));
    if(S.isOwner&&!first)S.galla.filter(g=>!prev.has(g.id)&&g.by!==S.uid&&g.kind!=="open").forEach(alertOwner);
    if(first&&d===today())SG.ghSync();first=false;if(S.tab==="day"&&typeof renderDay==="function")renderDay();SG.nag();
  },()=>{});return ()=>{try{u1()}catch(e){}try{u2()}catch(e){}}};
function alertOwner(g){setTimeout(()=>{try{
  if(KH(g.kind)){toast("🪙 "+(g.byName||"")+": "+khTxt(g));return}
  if(g.kind==="out"){toast("📤 "+(g.byName||"")+": "+rs(g.total)+" — "+(g.to||"दिए")+(g.person?" · "+g.person:"")+(g.note?" · "+g.note:"")+" · ✓ क्लियर करें");try{beep(false)}catch(x){}return}
  if(g.kind==="in"){toast("📥 "+(g.byName||"")+": गल्ले में "+rs(g.total)+" डाले"+(g.person?" · "+g.person:"")+(g.note?" · "+g.note:""));return}
  if(g.kind==="back"){toast((Math.abs(g.fark||0)>1?"🚨 ":"🔁 ")+(g.person||"")+" का हिसाब: खरीद "+rs(g.buy)+" + वापस "+rs(g.total)+(Math.abs(g.fark||0)>1?" · "+rs(g.fark)+" फ़र्क!":" · ✅ पूरा"));if(Math.abs(g.fark||0)>1)try{beep(false)}catch(x){}return}
  const e=SG.expAt(g.ts).exp,df=r2(num(g.total)-e),bad=df<-5;
  toast((bad?"🚨 ":"💵 ")+(g.byName||"")+" ने गल्ला "+(g.kind==="close"?"बंद किया":"गिना")+": "+rs(g.total)+" · होना चाहिए "+rs(e)+" → "+(Math.abs(df)<=5?"✅ ठीक":df>0?"+"+rs(df)+" ज़्यादा":rs(-df)+" कम"));
  /* 06-12: मालिक के फोन पर बीप नहीं — सिर्फ़ संदेश */}catch(x){}},900)}

/* ---------- नोट गिनने वाली शीट ---------- */
SG.sheet=function(kind){
  if(!biller()){openBiller(()=>SG.sheet(kind));return}
  if(S.billsDate!==today()){toast("गल्ला सिर्फ़ आज की तारीख पर — ऊपर तारीख आज करें");return}
  const st=SG.state();
  if(kind==="open"&&st.open){toast("आज गल्ला पहले ही खुल चुका — अब ‘गिनती’ करें");kind="count"}
  /* 🔄 14-12 (सुझाव 10, विक्रम जी): गल्ला सौंपना नोट-वार — "hand" = जाने वाला गिनकर अगले का नाम लिखे; "recv:<id>" = आने वाला ख़ुद (बिना देखे) गिनकर ✅ मिला।
     दोनों असल में kind "count" ही हैं (होना-चाहिए/ग्राफ़/घंटी पहले जैसे), ऊपर से hand:{to} / recv:{id,from}। रकम साथी को कभी नहीं (भाग 5)। */
  let HM=null;if(kind==="hand"){HM={hand:1};kind="count"}else if(/^recv:/.test(kind)){const h=st.L.find(x=>x.id===kind.slice(5));HM={recv:h||null};kind="count"}
  const [ic,tt0]=KIND[kind];const tt=HM?(HM.hand?"गल्ला सौंपें — नोट गिनकर":"गल्ला लें — ख़ुद गिनकर ✅ मिला"):tt0;const n={};let coins="",amt="",to="",note="",keep="",per="",upi="";
  const AM=kind==="out"||kind==="in";
  /* ⚡ 24-12 दौर 2: 13 दिन में एक बार भी "गल्ला बंद" नहीं हुआ — शीट में 10 खाने थे और बटन स्क्रीन से नीचे। अब बंद/गिनती = एक रकम + एक बटन (10 सेकंड);
     नोट-वार, UPI, नोट — सब वहीं, पर "चाहें तो" में। सुबह खोलना, सौंपना, लेना = पहले जैसा नोट-वार। */
  const QK=(kind==="close"||kind==="count")&&!HM;let all="",kp="all",dt="";
  const nsum=()=>r2(NOTES.reduce((a,v)=>a+v*num(n[v]),0)+num(coins));const tot=()=>AM?num(amt):QK&&!(nsum()>0)?num(all):nsum();
  const gridH=()=>`<div class="sg-grid">${NOTES.map(v=>`<label class="sg-row"><span class="sg-n">₹${v}</span><span class="sg-x">×</span><input class="inp" data-sgn="${v}" inputmode="numeric" value="${esc(n[v]||"")}" placeholder="0" aria-label="₹${v} के कितने नोट"><b data-sgr="${v}">${n[v]?rs(v*num(n[v])):""}</b></label>`).join("")}
      <label class="sg-row"><span class="sg-n">🪙 सिक्के</span><span class="sg-x">₹</span><input class="inp" id="sgCoin" inputmode="numeric" value="${esc(coins)}" placeholder="0" aria-label="सिक्कों के कुल रुपये"><b></b></label></div>`;
  const quickH=()=>`<label class="sg-all"><span>गल्ले में अभी कुल नकद</span><div><i>₹</i><input id="sgAll" inputmode="numeric" enterkeyhint="done" autocomplete="off" value="${esc(nsum()>0?String(nsum()):all)}" placeholder="0" aria-label="गल्ले में कुल नकद रुपये"></div></label>
    ${kind==="close"?`<div class="sg-kp"><span>रात को गल्ले में</span><button type="button" class="chip" data-sgkp="all" aria-pressed="${kp==="all"}">सब छोड़ा</button><button type="button" class="chip" data-sgkp="some" aria-pressed="${kp==="some"}">कुछ निकाल लिया</button></div>${kp==="some"?`<label class="fld">गल्ले में कितना छोड़ा ₹<input class="inp" id="sgKeep" inputmode="numeric" value="${esc(keep)}" placeholder="जैसे 1000"></label>`:""}`:""}
    <button class="big" data-sgsave>${kind==="close"?"🔒 गल्ला बंद करें":"✓ गिनती सेव करें"} · <b id="sgTot">${rs(tot())}</b></button>
    <details class="sg-dt" data-sgdt="n"${dt==="n"?" open":""}><summary>🧮 नोट-वार गिनना हो तो</summary>${gridH()}</details>
    <details class="sg-dt" data-sgdt="u"${dt==="u"?" open":""}><summary>📱 UPI / कुछ बताना हो तो</summary><label class="fld">UPI में आज कितना आया ₹ <small class="note">(बैंक ऐप में दिखे तो)</small><input class="inp" id="sgUpi" inputmode="numeric" value="${esc(upi)}" placeholder="जैसे 4350"></label>
      <label class="fld">कम/ज़्यादा का कारण<input class="inp" id="sgNote" value="${esc(note)}" placeholder="जैसे: 200 खुले के डिब्बे में डाले"></label></details>`;
  const draw=()=>{
    $("#sheet").innerHTML=`<div class="scrim" data-close><div class="sheet px sg-sh" role="dialog" aria-label="${tt}"><div class="grab"></div>
    <div class="sh-head"><div><h3>${ic} ${tt}</h3><span class="note">${esc(biller())} · ${ftime(Date.now())}</span></div><button class="x" data-close aria-label="बंद करें">✕</button></div>
    ${kind==="in"?`<label class="fld">कितने रुपये गल्ले में डाले? ₹<input class="inp" id="sgAmt" inputmode="numeric" value="${esc(amt)}" autocomplete="off"></label>
      <label class="fld">कहाँ से आए / किसने दिए (नाम)<input class="inp" id="sgPer" value="${esc(per)}" placeholder="जैसे विक्रम जी, बैंक से, खुले के लिए"></label>
      <label class="fld">किस लिए<input class="inp" id="sgNote" value="${esc(note)}" placeholder="जैसे: छुट्टे के लिए, कल का बचा"></label>`
    :kind==="out"?`<label class="fld">कितने रुपये? ₹<input class="inp" id="sgAmt" inputmode="numeric" value="${esc(amt)}" autocomplete="off"></label>
      <div class="seg">${OUT_TO.map(x=>`<button class="chip" data-sgto="${esc(x)}" aria-pressed="${x===to}">${esc(x)}</button>`).join("")}</div>
      ${!to?`<p class="note" style="margin:6px 0 0;font-weight:700">👆 पहले चुनें — पैसा किसे दिया / कहाँ गया</p>`:""}${to&&!NOPER(to)?`<label class="fld">${to==="बैंक में जमा"?"किसने बैंक में जमा कराया (नाम)":"कौन ले गया / किसको दिए (नाम)"}<input class="inp" id="sgPer" value="${esc(per)}" placeholder="जैसे रविंद्र जी" list="sgPerL"></label><datalist id="sgPerL">${[...new Set(SG.advAll().filter(g=>g.person).map(g=>g.person).concat(((S.settings||{}).billers||[]).map(b=>b&&b.name||b).filter(x=>typeof x==="string")))].map(n=>`<option value="${esc(n)}">`).join("")}</datalist>`:""}
      <label class="fld">किस लिए${NONOTE(to)?" (चाहें तो)":""}<input class="inp" id="sgNote" value="${esc(note)}" placeholder="${to===ADV?"जैसे: मजीशा से डिस्पोज़ल":to===SELF?"जैसे: घर का काम, एडवांस":"जैसे: शाम को विक्रम जी आए थे"}"></label>`
    :QK?quickH():`${HM&&HM.hand?`<label class="fld">🔄 गल्ला किसे सौंप रहे हैं (अगले साथी का नाम)<input class="inp" id="sgPer" value="${esc(per)}" placeholder="जैसे मनोहर जी"></label>`:""}${HM&&HM.recv?`<p class="note" style="margin:0 0 6px;font-weight:700">🔄 ${esc(HM.recv.byName||"साथी")} ने ${ftime(HM.recv.ts)} पर गल्ला सौंपा — उनकी गिनती देखे बिना ख़ुद गिनें</p>`:""}<p class="note" style="margin:0 0 8px">${kind==="open"?"सुबह गल्ले में जो नोट हैं, गिनकर लिखें":kind==="close"?"दुकान बंद करते समय पूरे नोट गिनकर लिखें":"अभी गल्ले के नोट गिनकर लिखें"} — कितने-कितने नोट हैं:</p>
    ${gridH()}
    ${kind==="close"?`<label class="fld" style="margin-top:8px">इसमें से कल के लिए गल्ले में छोड़ा ₹ (ज़रूरी, कुछ नहीं तो 0)<input class="inp" id="sgKeep" inputmode="numeric" value="${esc(keep)}" placeholder="जैसे 1000"></label>`:""}
    ${kind==="close"||kind==="count"?`<label class="fld" style="margin-top:8px">📱 UPI में आज अब तक कितना आया? ₹ <small class="note">(QR / बैंक ऐप में देखकर${kind==="close"?" — रात की बंदी में ज़रूर":", चाहें तो"})</small><input class="inp" id="sgUpi" inputmode="numeric" value="${esc(upi)}" placeholder="जैसे 4350"></label>`:kind==="open"?`<label class="fld" style="margin-top:8px">📱 कल का पूरा UPI बैंक में कितना दिखा? ₹ <small class="note">(चाहें तो)</small><input class="inp" id="sgUpi" inputmode="numeric" value="${esc(upi)}" placeholder="जैसे 6200"></label>`:""}
    ${kind!=="open"?`<label class="fld" style="margin-top:8px">कुछ बताना हो — कम/ज़्यादा का कारण (चाहें तो)<input class="inp" id="sgNote" value="${esc(note)}" placeholder="जैसे: 200 खुले के डिब्बे में डाले"></label>`:""}`}
    ${QK?"":`<div class="amtline sg-tot"><span>कुल</span><b id="sgTot">${rs(tot())}</b></div>
    <button class="big" data-sgsave>✓ सेव करें</button>`}</div></div>`;
    const f=AM?$("#sgAmt"):QK?$("#sgAll"):document.querySelector('[data-sgn="500"]');if(f)setTimeout(()=>f.focus(),60);
  };
  draw();const sh=$("#sheet");
  sh.oninput=e=>{const t=e.target;
    if(t.id==="sgAll"){all=t.value.replace(/[^\d.]/g,"");if(nsum()>0){NOTES.forEach(v=>{delete n[v]});coins="";sh.querySelectorAll("[data-sgn],#sgCoin").forEach(x=>x.value="");sh.querySelectorAll("[data-sgr]").forEach(x=>x.textContent="")}}/* रकम सीधी लिखी = वही चले */
    if(t.dataset.sgn){n[t.dataset.sgn]=t.value.replace(/\D/g,"");const r=sh.querySelector(`[data-sgr="${t.dataset.sgn}"]`);if(r)r.textContent=n[t.dataset.sgn]?rs(+t.dataset.sgn*num(n[t.dataset.sgn])):""}
    if(t.id==="sgCoin")coins=t.value;if(t.id==="sgAmt")amt=t.value;if(t.id==="sgNote")note=t.value;if(t.id==="sgPer")per=t.value;if(t.id==="sgKeep")keep=t.value;if(t.id==="sgUpi")upi=t.value.replace(/[^\d.]/g,"");
    const T=$("#sgTot");if(T)T.textContent=rs(tot());if(QK&&(t.dataset.sgn||t.id==="sgCoin")){const A=$("#sgAll");if(A)A.value=nsum()>0?String(nsum()):all}};
  sh.onkeydown=e=>{if(e.key!=="Enter")return;const I=[...sh.querySelectorAll("input")];const i=I.indexOf(e.target);if(i>-1&&i<I.length-1){e.preventDefault();I[i+1].focus()}};
  sh.onchange=null;
  sh.onclick=async e=>{
    if(e.target.matches("[data-close]")){closeSheet();return}
    const kb=e.target.closest("[data-sgkp]");if(kb){kp=kb.dataset.sgkp;const D=sh.querySelector("details[open]");dt=D?D.dataset.sgdt:"";draw();if(kp==="some")setTimeout(()=>{const k=$("#sgKeep");if(k)k.focus()},80);return}
    const o=e.target.closest("[data-sgto]");if(o){to=o.dataset.sgto;draw();return}
    if(!e.target.closest("[data-sgsave]"))return;
    const total=tot();
    if(kind==="out"&&!(total>0)){toast("कितने रुपये — यह लिखें");return}
    /* ⚖ 11-12 शाम (पत्थर का नियम "बिलिंग कभी न रुके", विक्रम जी): नाम / किस लिए / किसे दिया / कल के लिए छोड़ा — खाली हो तो भी सेव,
       doc पर inc:[खाली खाने] → साथी को पीली पट्टी, ऑडिटर कार्ड में लाल "अधूरा"। सिर्फ़ रकम ज़रूरी (₹0 का "पैसा दिया" कुछ नहीं होता)। */
    const inc=[];if(QK&&kind==="close"&&kp==="all")keep=String(total);
    if(kind==="out"&&!to)inc.push("किसे दिया");
    if(kind==="out"&&to&&!NOPER(to)&&!String(per).trim())inc.push(to==="बैंक में जमा"?"किसने जमा कराया":"कौन ले गया");
    if(kind==="out"&&!NONOTE(to)&&!String(note).trim())inc.push("किस लिए");
    if(kind==="in"&&!(total>0)){toast("कितने रुपये — यह लिखें");return}
    if(kind==="in"&&!String(per).trim())inc.push("कहाँ से आए");
    if(kind==="close"&&String(keep).trim()==="")inc.push("कल के लिए छोड़ा");
    if(HM&&HM.hand&&!String(per).trim())inc.push("किसे सौंपा");
    if(inc.length){try{if(window.SB&&SB.warnBar)SB.warnBar("अधूरा सेव हो रहा है ("+inc.join(", ")+" खाली) — यह विक्रम जी की रिपोर्ट में लाल दिखेगा")}catch(x){}}
    if(!AM&&!(total>0)&&!confirm("गल्ले में कुछ नहीं है — फिर भी सेव करें?"))return;
    const notes={};NOTES.forEach(v=>{if(num(n[v])>0)notes[v]=num(n[v])});
    const doc={kind,total,ts:Date.now(),date:today(),by:S.uid||"",byName:biller(),
      ...(kind==="in"?{person:String(per).trim().slice(0,30),note:String(note).trim().slice(0,120)}:kind==="out"?{to:to||"",note:String(note).trim().slice(0,120),...(String(per).trim()&&!NOPER(to)?{person:String(per).trim().slice(0,30)}:{}),...(to===ADV?{adv:true}:{})}:{notes,coins:num(coins),...(QK&&!(nsum()>0)?{quick:1}:{}),...(String(note).trim()?{note:String(note).trim().slice(0,120)}:{})}),...(kind==="close"&&String(keep).trim()!==""?{keep:num(keep)}:{}),...(inc.length?{inc}:{}),...(HM&&HM.hand?{hand:{to:String(per).trim().slice(0,30)}}:{}),...(HM&&HM.recv?{recv:{id:HM.recv.id,from:HM.recv.byName||""}}:{}),...(!AM&&String(upi).trim()!==""?(kind==="open"?{upiY:num(upi)}:{upi:num(upi)}):{})};
    const id="g"+doc.ts.toString(36)+Math.random().toString(36).slice(2,5);
    const sb=e.target.closest("[data-sgsave]");if(sb.dataset.busy)return;sb.dataset.busy="1";sb.disabled=true;/* 23-11: "पैसा दिया"/गिनती दो बार दबने पर दो एंट्री नहीं (गल्ला कम दिखता था) — 24-11: रोक सिर्फ़ इसी बटन पर */
    try{if(S.demo)S.galla.push({id,...doc});else{/* 🐢 17-12 (विक्रम जी: "यह भी सेव नहीं हो रहा"): धीमे नेट पर set() का वादा सर्वर की हाँ तक लटका रहता था → बटन धुंधला, शीट बंद नहीं।
        अब Firestore पहले फ़ोन में लिखता है (कतार), हम 1.5 से. से ज़्यादा नहीं रुकते; नेट आते ही अपने-आप सर्वर पर। असली गलती (अनुमति) बाद में आए तो सिर्फ़ बताना। */
        const wp=S.db.collection("days/"+today()+"/galla").doc(id).set(doc);let bad=null;wp.catch(er=>{bad=er;try{toast("⚠ गल्ला सर्वर पर नहीं गया ("+((er&&er.code)||"गलती")+") — दोबारा गिनकर सेव करें")}catch(x){}});
        await Promise.race([wp,new Promise(r=>setTimeout(r,1500))]);if(bad)throw bad}
      if(!S.galla.some(g=>g.id===id))S.galla.push({id,...doc});
      if(!AM)SG.ghMark(doc);if(doc.adv)SG.ghAdv(id,doc,false);/* ⏰ 01-12: फोन की घंटी-सेवा को "इस घंटे की गिनती हो गई" — इसके बिना घंटी गिनने के बाद भी बजती रहती थी (docs/चार-काम-01-12-प्रॉम्प्ट.txt) */
      LSg.set("sg_last_"+today(),String(doc.ts));if(!AM){LSg.set("sg_cd","0");SG.cdDraw();if(window.SRG&&SRG.start&&SE.isNative)setTimeout(()=>{try{SRG.start(false)}catch(x){}},300)}closeSheet();beep(true);
      toast(kind==="in"?"✓ गल्ले में "+rs(total)+" डाले — दर्ज":kind==="out"?"✓ "+rs(total)+" दर्ज हुए"+(doc.adv?" — लौटने पर 🔁 हिसाब ज़रूर दर्ज करें":""):S.isOwner?"✓ गल्ला "+(kind==="open"?"खुला":kind==="close"?"बंद हुआ":"गिनती सेव")+" · कुल "+rs(total)+" — धन्यवाद 🙏":"✅ आपकी गिनती दर्ज हो गई — धन्यवाद 🙏");
      if(kind==="close"&&doc.keep!=null&&S.isOwner)saveSetting({float:doc.keep});
      if(S.tab==="day")renderDay();const nb=document.getElementById("sgNag");if(nb)nb.remove();
    }catch(err){delete sb.dataset.busy;sb.disabled=false;toast("सेव नहीं हुआ — नेट देखें और दोबारा दबाएँ")}
  };
};

/* ---------- दिन का हिसाब: गल्ला कार्ड ---------- */
SG.dayHTML=function(){
  const st=SG.state(),isT=S.billsDate===today();
  const btns=isT?`<div class="sg-btns">${!st.open?`<button class="big" data-sg="open">🌅 गल्ला खोलें</button>`:`<button class="big" data-sg="count">💵 अभी गिनें</button>`}
    <button class="big ghost" data-sg="out">📤 पैसा दिया</button><button class="big ghost" data-sg="in">📥 पैसा डाला</button>${window.SAD&&SAD.all().length?`<button class="big ghost" data-sadopen>🛒 एडवांस खाता</button>`:""}${SG.openAdv().length?`<button class="big" data-sgback>🔁 खरीद का हिसाब (${SG.openAdv().length} बाकी)</button>`:""}${st.open&&!st.close?`<button class="big ghost" data-sg="hand">🔄 गल्ला सौंपें</button>`:""}${st.open&&!st.close?`<button class="big ghost" data-sg="close">🔒 गल्ला बंद</button>`:""}</div>`:"";
  const advL=SG.openAdv(),advH=window.SAD&&SAD.stripHTML?SAD.stripHTML():advL.length?`<div class="warn">🛒 हिसाब बाकी: ${advL.map(x=>`${esc(x.person||"साथी")} ${rs(x.total)} (${x.date!==today()?fdate(x.date)+" ":""}${ftime(x.ts)})`).join(" · ")}</div>`:"";
  const rowsStaff=st.L.filter(g=>KIND[g.kind]&&!(g._s&&g.kind==="back")).map(g=>`<div class="li"><div class="mid"><b>${KIND[g.kind][0]} ${KIND[g.kind][1]}${g.hand?" · 🔄 सौंपा"+(g.hand.to?" → "+esc(g.hand.to):""):g.recv?" · 🔄 "+esc(g.recv.from||"")+" से लिया":""}${g.kind==="out"&&g.to?" · "+esc(g.to):""}${g.person?" · "+esc(g.person):""}${KH(g.kind)?" · "+esc(khTxt(g)):""}</b><span>${ftime(g.ts)} · ${esc(g.byName||"")}</span></div><div class="rt">${g.kind==="out"&&g.adv&&g.total?rs(g.total):g.by===S.uid&&/^(open|count|close)$/.test(g.kind)?"✅":""}</div></div>`).join("");
  const kh=window.SKH?SKH.cardHTML():"";
  /* 🙈 14-12 (विक्रम जी, भाग 5): साथी को गल्ले की कोई रकम नहीं — न होना चाहिए, न पहले की गिनती/जमा/फ़र्क — सिर्फ़ ✅ दर्ज / ❌ बाकी */
  if(!S.isOwner)return `<div class="card2" data-ds="paisa"><h3>💵 गल्ला</h3>${SG.staffStatusHTML()}${SG.handHTML()}
    <p class="note" style="margin:0 0 8px">सुबह खोलें, ${SG.hrs()===1?"हर घंटे":"हर "+SG.hrs()+" घंटे में"} एक बार नोट गिनें, रात को बंद करें — बस इतना। गल्ले से कोई पैसा ले जाए तो "📤 पैसा दिया" में नाम और काम लिखें। खुले का डिब्बा गिनती में नहीं गिनें।</p>${advH}${btns}${kh}
    ${isT&&st.open?SG.graphHTML(false):""}${rowsStaff?`<div class="list" style="margin:8px 0 0">${rowsStaff}</div>`:""}</div>`;
  const rows=st.L.map(g=>{if(g.kind==="back")return `<div class="li"><div class="mid"><b>🔁 ${esc(g.person||"")} · खरीद ${rs(g.buy)} + वापस ${rs(g.total)}</b><span>${ftime(g.ts)} · ${esc(g.byName||"")} · दिए थे ${rs(g.given)}${g.note?" · "+esc(g.note):""}</span></div><div class="rt">${Math.abs(g.fark||0)<=1?'<span class="pill green">✓ पूरा</span>':`<span class="pill red">${rs(g.fark)} फ़र्क</span>`}</div></div>`;
    if(KH(g.kind))return `<div class="li"><div class="mid"><b>${KIND[g.kind][0]} ${KIND[g.kind][1]}</b><span>${ftime(g.ts)} · ${esc(g.byName||"")} · ${esc(khTxt(g))}${g.note?" · "+esc(g.note):""}</span></div><div class="rt">${g.amt?rs(g.amt):""}</div></div>`;
    if(g.kind==="out")return `<div class="li"><div class="mid"><b>📤 ${rs(g.total)} · ${esc(g.to||"दिए")}${g.person?" · "+esc(g.person):""}</b><span>${ftime(g.ts)} · ${esc(g.byName||"")}${g.note?" · "+esc(g.note):""}</span></div><div class="rt">${g.ok?'<span class="pill green">✓ क्लियर</span>':`<button type="button" class="chip" data-sgok="${esc(g.id)}" data-d="${esc(g.date||S.billsDate)}">✓ क्लियर करें</button>`}</div></div>`;
    if(g.kind==="in")return `<div class="li"><div class="mid"><b>📥 ${rs(g.total)} डाले${g.person?" · "+esc(g.person):""}</b><span>${ftime(g.ts)} · ${esc(g.byName||"")}${g.note?" · "+esc(g.note):""}</span></div><div class="rt"></div></div>`;
    if(g.kind==="open")return `<div class="li"><div class="mid"><b>🌅 गल्ला खोला</b><span>${ftime(g.ts)} · ${esc(g.byName||"")}${notesTxt(g)}${SG.upiOpenRow(g)}</span></div><div class="rt">${rs(g.total)}</div></div>`;
    if(!KIND[g.kind])return "";const x=SG.expAt(g.ts),df=r2(num(g.total)-x.exp);
    const hx=g.hand?" · 🔄 सौंपा"+(g.hand.to?" → "+esc(g.hand.to):""):g.recv?(()=>{const h=st.L.find(y=>y.id===g.recv.id),d2=h?r2(num(g.total)-num(h.total)):0;return " · 🔄 "+esc(g.recv.from||"")+" से लिया"+(h?(Math.abs(d2)<=5?" ✅ मिला":" ⚠ सौंपे "+rs(h.total)+" से "+(d2<0?rs(-d2)+" कम":"+"+rs(d2))):"")})():"";
    return `<div class="li"><div class="mid"><b>${KIND[g.kind][0]} ${KIND[g.kind][1]}${hx} · ${rs(g.total)}</b><span>${ftime(g.ts)} · ${esc(g.byName||"")} · होना चाहिए ${rs(x.exp)}${notesTxt(g)}${SG.upiRow(g)}${g.keep!=null?" · कल के लिए छोड़ा "+rs(g.keep):""}${g.note?" · 💬 "+esc(g.note):df<-20?" · ⚠ कारण नहीं लिखा":""}</span></div><div class="rt">${pill(df)}</div></div>`}).join("");
  if(SG.rng!=="t")return `<div class="card2" data-ds="paisa"><h3>💵 गल्ला <small class="note">(सिर्फ़ आपको)</small></h3>${SG.fltHTML()}${SG.rangeHTML()}</div>`;
  const now=SG.expAt(Date.now()),lastC=st.last,gap=lastC?Math.round((Date.now()-lastC.ts)/36e5*10)/10:null;
  return `<div class="card2" data-ds="paisa"><h3>💵 गल्ला — दिन भर <small class="note">(सिर्फ़ आपको)</small></h3>${SG.fltHTML()}${SG.handHTML()}
    ${(()=>{const p=SG.pre(st);return p&&(p.out||Math.abs(p.df)>5)?`<div class="sg-pre${Math.abs(p.df)>20?" bad":""}">🌙 खुलने से पहले: ${ftime(p.ts)} पर ${rs(p.close)} गिने${p.out?" − "+rs(p.out)+" दिए":""}${p.cash?" + "+rs(p.cash)+" नकद":""} = ${rs(p.exp)} · खुला ${rs(p.open)}${Math.abs(p.df)>5?` <b>(${p.df>0?"+"+rs(p.df)+" ज़्यादा":rs(-p.df)+" कम"})</b>`:" ✓"}</div>`:""})()}
    <div class="stkmeta"><span>${st.open?"सुबह खुला ("+ftime(st.open.ts)+")":"सुबह खुला पैसा (सेटिंग से)"}</span><b>${rs(now.base)}</b></div>
    <div class="stkmeta"><span>+ नकद बिक्री</span><b>${rs(now.cash)}</b></div>
    ${now.jama?`<div class="stkmeta"><span>+ उधारी वसूली (नकद)</span><b>${rs(now.jama)}</b></div>`:""}
    ${now.kh||now.pu?`<div class="stkmeta"><span>− नकद खर्चा / गल्ले से खरीद</span><b>${rs(now.kh+now.pu)}</b></div>`:""}
    ${now.out?`<div class="stkmeta"><span>− दिया / निकाला</span><b>${rs(now.out)}</b></div>`:""}
    ${now.rv?`<div class="stkmeta"><span>${now.rv<0?"− वापसी में नकद लौटाया":"+ लौटाए माल का नकद मिला"}</span><b>${rs(Math.abs(now.rv))}</b></div>`:""}
    <div class="amtline" style="margin:0"><span>अभी गल्ले में होना चाहिए</span><b>${rs(now.exp)}</b></div>
    ${(()=>{const u=SG.upiApp(),lw=[...st.L].reverse().find(g=>g.upi!=null);return u.tot||lw?`<div class="stkmeta"><span>📱 UPI — ऐप में (बिल ${rs(u.bill)}${u.jama?" + वसूली "+rs(u.jama):""})${lw?` · ${esc(lw.byName||"")} ने ${ftime(lw.ts)} पर लिखा ${rs(lw.upi)}`:""}</span><b>${lw?pill(r2(num(lw.upi)-SG.upiApp(lw.ts).tot)):rs(u.tot)}</b></div>`:""})()}
    ${isT&&st.open&&!st.close&&gap!=null&&gap>=SG.hrs()?`<div class="warn">⏰ आख़िरी गिनती ${gap} घंटे पहले हुई थी</div>`:""}
    ${isT&&!st.open?`<div class="warn">🌅 आज अभी तक गल्ला नहीं खोला गया</div>`:""}${(()=>{const og=isT&&SG.openGap();return og&&Math.abs(og.df)>20?`<div class="warn" style="border-color:#dc2626;color:#b91c1c">🚨 सुबह ${esc(og.by)} ने ${rs(og.open)} से खोला, पर ${og.cdate?fdate(og.cdate)+" रात ":""}${esc(og.closeBy)} ने कल के लिए ${rs(og.keep)} छोड़े थे → ${og.df<0?rs(-og.df)+" कम":"+"+rs(og.df)+" ज़्यादा"}। दोनों से पूछें।</div>`:""})()}
    ${SG.graphHTML(true)}${window.GTK?GTK.cardHTML(S.billsDate,true):""}${advH}${(()=>{const u=st.outs.filter(o=>!o.ok);return u.length?`<div class="warn">📤 क्लियर बाकी: ${u.map(o=>esc(o.person||o.to||"")+" "+rs(o.total)).join(" · ")}</div>`:""})()}${rows?`<div class="list" style="margin:8px 0">${rows}</div>`:""}
    ${btns}${kh}
    <button type="button" class="lnk" data-sgwho style="margin-top:8px">📤 किसने कितना ले गया (30 दिन) ›</button>
    <div class="seg" style="margin-top:8px"><span class="note" style="align-self:center">साथी को गिनती की याद हर</span>${[1,2,3].map(h=>`<button class="chip" data-sghrs="${h}" aria-pressed="${SG.hrs()===h}">${h} घंटे</button>`).join("")}</div>
    <div class="seg" style="margin-top:6px"><span class="note" style="align-self:center">⏰ फोन पर घंटी (${hh(SG.win()[0])}–${hh(SG.win()[1])})</span><button class="chip" data-sgal="1" aria-pressed="${(S.settings||{}).gallaAlarm!==false}">चालू</button><button class="chip" data-sgal="0" aria-pressed="${(S.settings||{}).gallaAlarm===false}">बंद</button></div>
    ${(S.settings||{}).gallaAlarm!==false&&SG.hrs()>1?`<div class="warn">🔕 फोन की घंटी सिर्फ़ "1 घंटे" चुनने पर बजती है — अभी ${SG.hrs()} घंटे चुना है, इसलिए साथी के फोन पर घंटी नहीं बजेगी</div>`:""}
    ${window.SRG&&SRG.teamHTML?SRG.teamHTML():""}
    <div class="seg" style="margin-top:6px"><span class="note" style="align-self:center">🎲 बीच में अचानक भी याद (हर घंटे किसी भी मिनट)</span><button class="chip" data-sgrnd="1" aria-pressed="${!!(S.settings||{}).gallaRand}">चालू</button><button class="chip" data-sgrnd="0" aria-pressed="${!(S.settings||{}).gallaRand}">बंद</button></div>
  </div>`;
};
const notesTxt=g=>{const N=g.notes||{};const k=Object.keys(N).sort((a,b)=>b-a);return k.length?" · "+k.map(v=>v+"×"+N[v]).join(", ")+(g.coins?" + सिक्के "+g.coins:""):""};
const pill=df=>Math.abs(df)<=5?'<span class="pill green">✓ ठीक</span>':df<0?`<span class="pill red">${rs(-df)} कम</span>`:`<span class="pill blue">+${rs(df)}</span>`;

/* ---------- 📅 24-11 (विक्रम जी): गल्ले में तारीख का फ़िल्टर — आज · कल · 2 दिन · 7 दिन · कोई तारीख ----------
   "आज" = पहले जैसा पूरा लाइव हिसाब। बाकी = उन दिनों की हर एंट्री days/{d}/galla से (सिर्फ़ पढ़ना), दिन-वार सार + किस्म-वार सूची। */
SG.rng="t";SG.kf="all";SG._rc=null;
const RNG=[["t","आज"],["y","कल"],["2","2 दिन"],["7","7 दिन"],["30","30 दिन"],["fy","📅 वित्त वर्ष"]];
SG.rDays=function(){const t=S.billsDate||today();if(SG.rng==="y")return [dayAdd(t,-1)];if(/^d:/.test(SG.rng))return [SG.rng.slice(2)];
  const fyN=()=>{const y=+t.slice(0,4),m=+t.slice(5,7),f=(m>=4?y:y-1)+"-04-01";return Math.round((new Date(t+"T12:00:00")-new Date(f+"T12:00:00"))/864e5)+1};
  const n=SG.rng==="fy"?fyN():(+SG.rng||1),L=[];for(let k=0;k<n;k++)L.push(dayAdd(t,-k));return L};
SG.fltHTML=function(){const cd=/^d:/.test(SG.rng)?SG.rng.slice(2):"";
  return `<div class="sg-flt" role="group" aria-label="गल्ले की तारीख">${RNG.map(([k,v])=>`<button type="button" class="chip" data-sgr="${k}" aria-pressed="${SG.rng===k}">${v}</button>`).join("")}<label class="chip sg-dt" aria-pressed="${!!cd}">📅<input type="date" data-sgrd value="${cd}" max="${today()}" aria-label="तारीख चुनें"></label></div>`};
SG.loadRange=async function(){const ds=SG.rDays(),key=SG.rng+"|"+ds.join(",");if(SG._rc&&SG._rc.key===key&&Date.now()-SG._rc.ts<60000)return SG._rc;
  const rc={key,ts:Date.now(),days:{},busy:1};SG._rc=rc;
  await Promise.all(ds.map(async d=>{let L=[];try{if(S.demo||!S.db)L=d===S.billsDate?(S.galla||[]).slice():[];else{const q=await S.db.collection("days/"+d+"/galla").get();L=q.docs.map(x=>({id:x.id,date:d,...x.data()}))}}catch(e){L=null}
    rc.days[d]=L?L.filter(g=>!g.void).sort((a,b)=>a.ts-b.ts):null}));
  rc.busy=0;if(SG._rc===rc&&S.tab==="day"&&typeof renderDay==="function")renderDay();return rc};
SG.rangeHTML=function(){const ds=SG.rDays(),key=SG.rng+"|"+ds.join(","),rc=SG._rc;
  if(!rc||rc.key!==key){SG.loadRange();return `<p class="note">⏳ ${ds.length>1?ds.length+" दिन":fdate(ds[0])} का गल्ला ला रहे हैं…</p>`}
  if(rc.busy)return `<p class="note">⏳ ला रहे हैं…</p>`;
  const all=[];let tOut=0,tUn=0,nC=0,nMiss=0;
  const rows=ds.map(d=>{const L=rc.days[d];if(L==null)return `<div class="li"><div class="mid"><b>${fdate(d)}</b><span>नेट नहीं — फिर खोलें</span></div></div>`;
    L.forEach(g=>all.push({...g,date:d}));const op=L.find(g=>g.kind==="open"),cl=L.slice().reverse().find(g=>g.kind==="close"),cs=L.filter(g=>g.kind==="count"),
      os=L.filter(g=>g.kind==="out"),o=os.reduce((a,g)=>a+num(g.total),0),un=os.filter(g=>!g.ok).reduce((a,g)=>a+num(g.total),0);
    tOut+=o;tUn+=un;nC+=cs.length;if(!L.length)nMiss++;
    if(!L.length)return `<div class="li sg-dr sg-e"><div class="mid"><b>${fdate(d)}</b><span>— कोई एंट्री नहीं (गल्ला खोला/गिना नहीं)</span></div></div>`;
    const last=cs[cs.length-1];
    return `<div class="li sg-dr"><div class="mid"><b>${fdate(d)}${d===today()?" (आज)":""}</b><span>${op?"🌅 "+rs(op.total)+" ("+ftime(op.ts)+")":"🌅 खोला नहीं"} · 💵 ${cs.length} बार${last?" (आख़िरी "+rs(last.total)+")":""} · ${cl?"🔒 "+rs(cl.total)+" ("+ftime(cl.ts)+")":"⚠ बंद नहीं"}${o?" · 📤 "+rs(o):""}${un?` · <b style="color:var(--chili)">क्लियर बाकी ${rs(un)}</b>`:""}</span></div></div>`}).join("");
  const KF=[["all","सब"],["out","📤 दिया"],["count","💵 गिनती"],["open","🌅 खोला"],["close","🔒 बंद"],["back","🔁 हिसाब"],["kh","🪙 खुले"]];
  const f=all.filter(g=>SG.kf==="all"||(SG.kf==="kh"?KH(g.kind):g.kind===SG.kf)).sort((a,b)=>b.ts-a.ts);
  const one=g=>{const k=KIND[g.kind]||["•",g.kind];const amt=KH(g.kind)?(g.amt?rs(g.amt):""):rs(g.total);
    const det=g.kind==="out"?[g.to,g.person,g.note].filter(Boolean).map(esc).join(" · "):g.kind==="back"?esc((g.person||"")+" · खरीद "+rs(g.buy)+(Math.abs(g.fark||0)>1?" · फ़र्क "+rs(g.fark):"")):KH(g.kind)?esc(khTxt(g)):notesTxt(g).replace(/^ · /,"");
    return `<div class="li"><div class="mid"><b>${k[0]} ${k[1]}${amt?" · "+amt:""}</b><span>${ds.length>1?fdate(g.date)+" ":""}${ftime(g.ts)} · ${esc(g.byName||"")}${det?" · "+det:""}</span></div><div class="rt">${g.kind==="out"?(g.ok?'<span class="pill green">✓</span>':`<button type="button" class="chip" data-sgok="${esc(g.id)}" data-d="${esc(g.date)}">✓ क्लियर</button>`):""}</div></div>`};
  return `<div class="kpis sg-k"><div class="kpi"><span>${ds.length>1?ds.length+" दिन":"दिन"} · गिनती</span><b>${nC}</b></div><div class="kpi"><span>📤 कुल दिया</span><b>${rs(tOut)}</b></div><div class="kpi ${tUn?"red":""}"><span>क्लियर बाकी</span><b>${rs(tUn)}</b></div></div>
    <div class="list" style="margin:8px 0">${rows}</div>
    <div class="sg-flt" role="group" aria-label="किस्म">${KF.map(([k,v])=>`<button type="button" class="chip" data-sgkf="${k}" aria-pressed="${SG.kf===k}">${v}</button>`).join("")}</div>
    ${f.length?`<div class="list" style="margin:6px 0">${f.slice(0,200).map(one).join("")}</div>${f.length>200?`<p class="note">पहली 200 दिखाई — फ़िल्टर छोटा करें</p>`:""}`:`<div class="empty">इन दिनों में ऐसी कोई एंट्री नहीं</div>`}
    <p class="note">"होना चाहिए" और फ़र्क उसी दिन का पूरा हिसाब है — ऊपर "आज" चुनें, या दिन का हिसाब में ऊपर तारीख बदलें।</p>`};

/* रात की रिपोर्ट (मालिक) के लिए एक लाइन */
SG.ownerLine=function(){const st=SG.state();if(!st.L.length)return "";const c=st.L.filter(g=>g.kind==="count").length;
  let t="💵 गल्ला: "+(st.open?"खुला "+rs(st.open.total):"खोला नहीं")+(c?" · "+c+" बार गिना":"");
  if(st.close){const df=r2(num(st.close.total)-SG.expAt(st.close.ts).exp);t+=" · बंद "+rs(st.close.total)+" ("+(Math.abs(df)<=5?"✅ ठीक":df<0?"🚨 "+rs(-df)+" कम":"+"+rs(df)+" ज़्यादा")+")"}else t+=" · ⚠ बंद नहीं किया";
  const o=st.outs.reduce((a,x)=>a+num(x.total),0);if(o)t+=" · दिया "+rs(o);
  const un=st.outs.filter(x=>!x.ok);if(un.length)t+="\n   📤 क्लियर बाकी: "+un.map(x=>(x.person||x.to||"")+" "+rs(x.total)+(x.note?" ("+x.note+")":"")).join(", ");
  if(window.SKH&&SKH.cur()){const L=SKH.low();t+="\n   🪙 खुले का डिब्बा "+rs(SKH.total())+(L.length?" · कम: "+L.map(x=>"₹"+x.v+"×"+x.have).join(", "):"")}
  const oa=SG.openAdv();if(oa.length)t+="\n   🛒 खरीद का हिसाब बाकी: "+oa.map(x=>(x.person||"साथी")+" "+rs(x.total)).join(", ");
  const fk=st.L.filter(g=>g.kind==="back"&&Math.abs(g.fark||0)>1);if(fk.length)t+="\n   🚨 हिसाब में फ़र्क: "+fk.map(g=>(g.person||"")+" "+rs(g.fark)).join(", ");
  {const m=SG.slots().filter(x=>x.st==="miss");if(m.length)t+="\n   ⏰ घंटे की गिनती छूटी: "+m.map(x=>hh(x.h)).join(", ")}
  const bad=st.L.filter(g=>g.kind==="count").map(g=>r2(num(g.total)-SG.expAt(g.ts).exp)).filter(d=>d<-5);if(bad.length)t+="\n   🚨 "+bad.length+" गिनती में कमी मिली";
  return t+"\n"};

/* ---------- 📤 किसने कितना ले गया (मालिक, 30 दिन) — हॉटस्पॉट ---------- */
SG.who=async function(days){days=days||30;if(!S.isOwner)return [];const L=[];
  if(S.demo||!S.db)L.push(...(S.galla||[]).filter(g=>g.kind==="out"));
  else{const ds=[];for(let k=0;k<days;k++)ds.push(dayAdd(today(),-k));
    await Promise.all(ds.map(async d=>{try{const q=await S.db.collection("days/"+d+"/galla").where("kind","==","out").get();q.docs.forEach(x=>L.push({id:x.id,date:d,...x.data()}))}catch(e){}}))}
  return L.filter(g=>!g.void&&!g.late).sort((a,b)=>b.ts-a.ts)};
SG.whoSheet=async function(){if(!S.isOwner)return;
  $("#sheet").innerHTML=`<div class="scrim" data-close><div class="sheet px" role="dialog" aria-label="किसने कितना ले गया"><div class="grab"></div><div class="sh-head"><h3>📤 गल्ले से किसने कितना ले गया · 30 दिन</h3><button class="x" data-close aria-label="बंद करें">✕</button></div><div id="sgWho"><p class="note">⏳…</p></div></div></div>`;
  $("#sheet").onclick=async e=>{if(e.target.matches("[data-close]"))closeSheet()};
  const L=await SG.who(30),M={};L.forEach(g=>{const k=g.person||g.to||"—";const o=M[k]||(M[k]={n:0,t:0,un:0,to:new Set()});o.n++;o.t+=num(g.total);if(!g.ok)o.un+=num(g.total);o.to.add(g.to||"")});
  const P=Object.entries(M).sort((a,b)=>b[1].t-a[1].t),T=L.reduce((a,g)=>a+num(g.total),0),U=L.filter(g=>!g.ok).reduce((a,g)=>a+num(g.total),0);
  const el=document.getElementById("sgWho");if(!el)return;
  el.innerHTML=L.length?`<div class="kpis"><div class="kpi"><span>कुल निकाला</span><b>${rs(T)}</b></div><div class="kpi ${U?"red":""}"><span>क्लियर बाकी</span><b>${rs(U)}</b></div></div>
    <h4 style="margin:8px 0 4px">व्यक्ति-वार (सबसे ज़्यादा ऊपर)</h4><div class="list">${P.map(([k,o])=>`<div class="li"><div class="mid"><b>${esc(k)}</b><span>${o.n} बार · ${esc([...o.to].filter(Boolean).join(", "))}${o.un?` · <b style="color:var(--chili)">${rs(o.un)} क्लियर बाकी</b>`:""}</span></div><div class="rt">${rs(o.t)}</div></div>`).join("")}</div>
    <h4 style="margin:10px 0 4px">हर निकासी</h4><div class="list">${L.slice(0,150).map(g=>`<div class="li"><div class="mid"><b>${rs(g.total)} · ${esc(g.person||g.to||"")}</b><span>${fdate(g.date||today())} ${ftime(g.ts)} · ${esc(g.to||"")}${g.note?" · "+esc(g.note):""} · लिखा ${esc(g.byName||"")}</span></div><div class="rt">${g.ok?'<span class="pill green">✓</span>':`<button type="button" class="chip" data-sgok="${esc(g.id)}" data-d="${esc(g.date||today())}">✓ क्लियर</button>`}</div></div>`).join("")}</div>`:`<div class="empty">30 दिन में गल्ले से कोई निकासी नहीं</div>`};
SG.clear=async function(id,d){if(!S.isOwner)return;const up={ok:true,okTs:Date.now(),okBy:S.uid||""};
  try{if(!S.demo&&S.db)await S.db.doc("days/"+d+"/galla/"+id).update(up);const g=(S.galla||[]).find(x=>x.id===id);if(g)Object.assign(g,up);toast("✓ क्लियर");if(S.tab==="day"&&typeof renderDay==="function")renderDay()}catch(e){toast("सेव नहीं हुआ")}};
/* ---------- 💵 मालिक को हर 2-3 घंटे गल्ले का हाल (ऐप खुला हो तो पट्टी + WhatsApp) ---------- */
SG.pingText=function(){const n=SG.expAt(Date.now()),st=SG.state(),un=st.outs.filter(o=>!o.ok);
  let t="💵 "+ftime(Date.now())+" गल्ला · होना चाहिए "+rs(n.exp)+"\nनकद बिक्री "+rs(n.cash)+(n.jama?" · उधारी वसूली "+rs(n.jama):"")+(n.out?" · दिया/निकाला "+rs(n.out):"")+(n.kh||n.pu?" · खर्चा/खरीद "+rs(n.kh+n.pu):"");
  if(st.last&&st.last.kind!=="open"){const df=r2(num(st.last.total)-SG.expAt(st.last.ts).exp);t+="\nआख़िरी गिनती "+ftime(st.last.ts)+" "+rs(st.last.total)+" ("+(Math.abs(df)<=5?"✅ ठीक":df<0?"🚨 "+rs(-df)+" कम":"+"+rs(df))+")"}
  if(un.length)t+="\n📤 क्लियर बाकी: "+un.map(o=>(o.person||o.to||"")+" "+rs(o.total)).join(", ");
  if(window.SKH&&SKH.cur()&&SKH.low().length)t+="\n🪙 खुले कम: "+SKH.low().map(x=>"₹"+x.v+"×"+x.have).join(", ");return t};
SG.ownerPing=function(force){if(!S.isOwner||S.demo&&!force||S.billsDate!==today()||document.getElementById("sgPing"))return false;
  const st=SG.state();if(!st.open&&!force)return false;const h=new Date().getHours();if(!force&&(h<8||h>=23))return false;
  const k="sg_ping_"+today();if(!force&&Date.now()-(+LSg.get(k)||0)<Math.max(3,SG.hrs())*36e5)return false;LSg.set(k,String(Date.now()));
  const t=SG.pingText(),el=document.createElement("div");el.id="sgPing";el.className="sgnag";el.setAttribute("role","status");
  el.innerHTML=`<b style="white-space:pre-line">${esc(t)}</b><div><button class="nag-go" data-sgping="day">देखें</button><a class="nag-go" style="flex:1;text-align:center;border-radius:12px;padding:10px;font-weight:700;text-decoration:none" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(t)}">📲 WhatsApp</a><button data-sgping="x">ठीक</button></div>`;
  const m=document.getElementById("main");if(m)m.prepend(el);return true};
/* ---------- ⏰ मालिक: घंटे की गिनती 15 मिनट तक न हो तो पट्टी + आवाज़ ---------- */
SG.ownerMiss=function(){if(!S.isOwner||S.demo||S.billsDate!==today()||document.getElementById("sgMiss"))return false;const d=new Date();if(d.getMinutes()<15)return false;
  const st=SG.state();if(st.close)return false;const c=SG.slots().find(x=>x.st==="now");if(!c||c.e)return false;
  const k="sg_miss_"+today()+"_"+c.h;if(LSg.get(k))return false;LSg.set(k,"1");
  const el=document.createElement("div");el.id="sgMiss";el.className="sgnag";el.setAttribute("role","alert");
  el.innerHTML=`<b>⏰ ${hh(c.h)} की गल्ला गिनती अभी तक नहीं हुई${st.last?" · आख़िरी: "+ftime(st.last.ts)+" ("+esc(st.last.byName||"")+")":""}</b><div><button class="nag-go" data-sgping="day">गल्ला देखें</button><button data-sgping="x" onclick="this.closest('.sgnag').remove()">ठीक</button></div>`;
  /* 06-12 (विक्रम जी): मालिक के फोन पर आवाज़ नहीं — सिर्फ़ पट्टी */
  const m=document.getElementById("main");if(m)m.prepend(el);return true};
/* ---------- ⏳ 06-12 (विक्रम जी): "20 मिनट बाद" दबाया तो नाम-गोले (#who) के पास 20:00 की उल्टी गिनती — सिर्फ़ साथी के फोन पर।
   APK को भी बताते हैं (gSnz) ताकि वह 20 मिनट चुप रहे और सूचना में उल्टी घड़ी दिखाए; APK की सूचना से टाला तो वहाँ से भी पढ़ते हैं। */
SG.NAGTOP=["📢 विक्रम जी ने बोला है: गल्ला गिनकर डालना है","🧮 एक मिनट का काम — नोट गिनें, ऐप में लिखें","✅ गिनती लिखते ही यह पट्टी हट जाएगी","🙏 हिसाब साफ़ रहे — अभी गिन लें","⏰ गल्ला गिनती का समय हो गया"];
SG.CD=20*60000;
SG.cdUntil=function(){let u=+LSg.get("sg_cd")||0;try{const z=window.SRG&&SRG.st&&+SRG.st.gSnz;if(z>u&&z-Date.now()<=SG.CD+60000)u=z}catch(e){}return u};
SG.cdStart=function(){const u=Date.now()+SG.CD;LSg.set("sg_cd",String(u));SG.cdDraw();
  try{if(window.SRG&&SRG.native&&SRG.native()&&!S.isOwner)SRG.start(false)}catch(e){}};
SG.cdDraw=function(){let el=document.getElementById("sgCd");const u=SG.cdUntil(),left=u-Date.now();
  if(typeof S==="undefined"||S.isOwner||S.demo||left<=0||left>SG.CD+60000){if(el)el.remove();if(SG._cdOn&&left<=0){SG._cdOn=false;LSg.set("sg_cd","0");try{SG.nag()}catch(e){}}return}
  SG._cdOn=true;const w=document.getElementById("who");if(!w)return;
  if(!el){el=document.createElement("button");el.type="button";el.id="sgCd";el.className="sg-cd";el.setAttribute("aria-label","गल्ला गिनती का बचा समय — दबाकर अभी गिनें");el.onclick=()=>{try{SG.sheet("count")}catch(e){}};w.insertAdjacentElement("beforebegin",el)}
  const m=Math.floor(left/60000),sec=Math.floor(left%60000/1000),p=Math.max(0,Math.min(1,left/SG.CD));
  el.classList.toggle("hot",left<3*60000);el.style.setProperty("--p",String(p));
  el.innerHTML=`<i>💵</i><b>${m}:${String(sec).padStart(2,"0")}</b>`};
setInterval(()=>{try{SG.cdDraw()}catch(e){}},1000);
/* 🕘 गल्ला बंद की याद कब: पिछले दिनों के आख़िरी बिल के समय से (बीच वाला, 20 मिनट पहले), 19:30–21:45 के बीच; अनजान = 21:00। पहले पक्का 21:30 था — दुकान तब तक बंद */
SG.closeAt=function(){const v=+((S.settings||{}).gallaCloseH);if(v>=18&&v<=23.5)return v;let o={};try{o=JSON.parse(LSg.get("sg_lb")||"{}")}catch(e){}
  const t=today(),L=Object.keys(o).filter(d=>d<t).sort().slice(-9).map(d=>+o[d]).filter(x=>x>=18.5).sort((a,b)=>a-b);if(L.length<3)return 21;return Math.max(19.5,Math.min(21.75,L[Math.floor(L.length/2)]-1/3))};
SG.lastBill=function(){try{if(S.billsDate!==today())return;const m=(S.dayBills||[]).reduce((a,b)=>Math.max(a,!b.cancelled&&+b.ts||0),0);if(!m)return;const d=new Date(m),h=Math.round((d.getHours()+d.getMinutes()/60)*100)/100;if(today(d)!==today())return;
  let o={};try{o=JSON.parse(LSg.get("sg_lb")||"{}")}catch(e){}if(o[today()]===h)return;o[today()]=h;const K=Object.keys(o).sort();while(K.length>12)delete o[K.shift()];LSg.set("sg_lb",JSON.stringify(o))}catch(e){}};
/* ---------- साथी को याद (बिलिंग पर छोटी पट्टी) ---------- */
SG.nag=function(force){
  if(S.isOwner||S.demo&&!force||!biller()||S.billsDate!==today())return false;
  if(document.getElementById("sgNag"))return false;
  const h=new Date().getHours()+new Date().getMinutes()/60;SG.lastBill();if(!force&&(h<7||h>=23.5))return false;
  const st=SG.state();let msg="",k="";
  if(SG.openAdv().some(x=>Date.now()-x.ts>=2*36e5)){const x=SG.openAdv()[0];msg=`🛒 ${x.person||"साथी"} को ${rs(x.total)} खरीद के लिए दिए थे (${x.date!==today()?fdate(x.date)+" ":""}${ftime(x.ts)}) — बिल और बचे पैसे लेकर हिसाब दर्ज करें`;k="back"}
  else if(!st.open){msg="🌅 आज का गल्ला खोलें — सुबह गल्ले में कितने नोट हैं, गिनकर लिखें";k="open"}
  else if(!st.close&&h>=SG.closeAt()){msg="🔒 दुकान बंद करने से पहले — गल्ले की कुल रकम लिख दें (10 सेकंड)";k="close"}
  else if(!st.close&&SG.hrs()===1&&(()=>{const c=SG.slots().find(x=>x.st==="now");return c&&!c.e})()){msg="⏰ "+hh(new Date().getHours())+" — इस घंटे की गल्ला गिनती बाकी है। नोट गिनकर लिख दें (1 मिनट)";k="count"}
  else if(!st.close&&SG.hrs()>1&&st.last&&Date.now()-st.last.ts>=SG.hrs()*36e5){msg="💵 गल्ला गिनती का समय — नोट गिनकर लिख दें (1 मिनट)";k="count"}
  /* 🎲 27-11 (विक्रम जी): "रैंडमली" — हर घंटे एक अनजान मिनट (तारीख+घंटे से, 5–50), पिछली गिनती 25 मिनट से पुरानी हो तो */
  if(!k&&!st.close&&st.open&&(S.settings||{}).gallaRand){const d=new Date(),hr=d.getHours();let x=0;for(const c of today()+"|"+hr)x=(x*31+c.charCodeAt(0))%997;const rm=5+x%46,mn=d.getMinutes();
    if(mn>=rm&&mn<rm+10&&(!st.last||Date.now()-st.last.ts>=25*60000)&&LSg.get("sg_rnd")!==today()+"|"+hr){LSg.set("sg_rnd",today()+"|"+hr);msg="🎲 अचानक जाँच — अभी गल्ला गिनकर लिखें (1 मिनट)";k="count"}}
  if(!k)return false;
  const sk="sg_snz_"+today()+"_"+k;if(!force&&Date.now()-(+LSg.get(sk)||0)<20*60000)return false;/* 02-12 (विक्रम जी): बिज़ी हो तो 20 मिनट आगे */
  const el=document.createElement("div");el.id="sgNag";el.className="sgnag";el.setAttribute("role","status");
  el.dataset.k=k;el.innerHTML=`<b>${msg}</b><div><button class="nag-go" data-sgnag="${k}">अभी करें</button><button data-sgnag="later">⏰ 20 मिनट बाद</button></div>`;
  /* 📊 02-12: पहरा-लॉग (se-gtk.js) — घंटी कब बजी, साथी ने कितनी देर में/कितनी बार टालकर गिना → मालिक का चार्ट */
  if((k==="count"||k==="open")&&!force&&window.GTK)try{GTK.log("ring",{h:new Date().getHours(),snd:"sg"})}catch(e){}
  /* 📢 27-11 (विक्रम जी): गल्ला गिनने की याद = ऑर्डर वाली घंटी (छोटी, ~2.5 से.) + कंपन + "विक्रम जी ने बोला है" */
  if(k==="count"||k==="open"||k==="close"){const nn=(+LSg.get("sg_nagn")||0)+1;LSg.set("sg_nagn",String(nn));
    el.querySelector("b").insertAdjacentHTML("afterbegin",`<span style="display:block;color:#b91c1c">${SG.NAGTOP[nn%SG.NAGTOP.length]}</span>`);
    /* 06-12 (विक्रम जी): हर बार अलग धुन (t1..t10 घूमे) — एक ही धुन से चिढ़ न हो */
    try{if(!force){const R=window.SRG;if(R&&R.play){R.play("t"+(1+(nn*3+new Date().getHours())%10));setTimeout(()=>{try{R.hush()}catch(x){}},2500)}else if(typeof beep==='function'){beep(true);setTimeout(()=>beep(true),700);setTimeout(()=>beep(true),1400)}navigator.vibrate&&navigator.vibrate([300,150,300])}}catch(e){}}
  const m=document.getElementById("main");if(m)m.prepend(el);else document.body.appendChild(el);return true;
};
document.addEventListener("change",e=>{const d=e.target.closest&&e.target.closest("[data-sgrd]");if(!d)return;
  if(/^\d{4}-\d{2}-\d{2}$/.test(d.value)){SG.rng=d.value===(S.billsDate||today())?"t":"d:"+d.value;SG.kf="all";if(typeof renderDay==="function")renderDay()}});
document.addEventListener("click",e=>{
  const g=e.target.closest("[data-sg]");if(g){SG.sheet(g.dataset.sg);return}
  const rd=e.target.closest("[data-sgrnd]");if(rd&&S.isOwner){saveSetting({gallaRand:rd.dataset.sgrnd==="1"});return}
  const h=e.target.closest("[data-sghrs]");if(h&&S.isOwner){saveSetting({gallaHrs:+h.dataset.sghrs});return}
  const al=e.target.closest("[data-sgal]");if(al&&S.isOwner){saveSetting({gallaAlarm:al.dataset.sgal==="1"});setTimeout(()=>{try{window.SRG&&SRG.start&&SRG.start(false)}catch(x){}},800);return}
  const n=e.target.closest("[data-sgnag]");if(n){const el=document.getElementById("sgNag");const k=el?el.dataset.k:"count";
    if(el)el.remove();const lg=(k==="count"||k==="open")&&window.GTK;if(n.dataset.sgnag==="later"){LSg.set("sg_snz_"+today()+"_"+k,String(Date.now()));SG.cdStart();if(lg)try{GTK.log("snz")}catch(x){}return}if(lg)try{GTK.log("go")}catch(x){}if(n.dataset.sgnag==="back"){SG.backSheet();return}SG.sheet(n.dataset.sgnag)}
  if(e.target.closest("[data-sgback]")){SG.backSheet();return}
  const ok=e.target.closest("[data-sgok]");if(ok){ok.disabled=true;SG.clear(ok.dataset.sgok,ok.dataset.d).then(()=>{if(document.getElementById("sgWho"))SG.whoSheet();if(SG.rng!=="t"){SG._rc=null;if(typeof renderDay==="function")renderDay()}});return}
  if(e.target.closest("[data-sgwho]")){SG.whoSheet();return}
  const rg=e.target.closest("[data-sgr]");if(rg){SG.rng=rg.dataset.sgr;SG.kf="all";if(typeof renderDay==="function")renderDay();return}
  const kf=e.target.closest("[data-sgkf]");if(kf){SG.kf=kf.dataset.sgkf;if(typeof renderDay==="function")renderDay();return}
  const pg=e.target.closest("[data-sgping]");if(pg){const el=document.getElementById("sgPing");if(el)el.remove();if(pg.dataset.sgping==="day"){S.tab="day";if(typeof showTab==="function")showTab()}return}
});
setTimeout(()=>{try{SG.loadOld().then(()=>{if(S.tab==="day"&&typeof renderDay==="function")renderDay()})}catch(e){}},8000);setTimeout(()=>{try{SG.nag()}catch(e){}},25000);setInterval(()=>{try{SG.nag();SG.ownerPing();SG.ownerMiss()}catch(e){}},60000);

const css=document.createElement("style");css.textContent=`
.sg-all{display:block;margin:2px 0 10px}.sg-all>span{display:block;font-size:15px;font-weight:800;margin:0 2px 5px}.sg-all>div{display:flex;align-items:center;gap:6px;padding:4px 14px;border-radius:16px;border:2px solid var(--sky);background:var(--sky-bg)}.sg-all i{font-style:normal;font:800 30px/1 var(--f-display);color:var(--sky)}
html body .sg-all input{flex:1;min-width:0;border:0;outline:0;background:none;color:var(--ink);font:800 34px/1.25 var(--f-display);font-variant-numeric:tabular-nums;padding:4px 0;box-shadow:none}
.sg-kp{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:0 0 10px}.sg-kp>span{font-size:14px;font-weight:700;color:var(--muted);margin-right:2px}.sg-kp .chip{min-height:40px}
.sg-dt{display:inline-block;margin:8px 6px 0 0;border:1px solid var(--line);border-radius:12px;padding:0 12px;background:var(--surface)}.sg-dt[open]{display:block;margin-right:0}.sg-dt summary{min-height:44px;display:flex;align-items:center;font-weight:700;font-size:14px;color:var(--muted);cursor:pointer;list-style:none}.sg-dt summary::after{content:"›";margin-left:auto;padding-left:8px;font-size:20px;transition:transform .15s}.sg-dt[open] summary::after{transform:rotate(90deg)}.sg-dt[open]{padding-bottom:10px}
.sg-grid{display:grid;gap:6px}.sg-row{display:grid;grid-template-columns:72px 16px 1fr 84px;align-items:center;gap:6px}
.sg-row .sg-n{font-weight:800;font-size:17px}.sg-row .sg-x{color:var(--muted);text-align:center}.sg-row .inp{margin:0;font-size:20px;text-align:center;padding:8px}
.sg-row b{text-align:right;font-size:15px;color:var(--muted)}.sg-tot{margin:10px 0}.sg-tot b{font-size:26px}
.sg-btns{display:grid;grid-template-columns:1fr 1fr;gap:8px}.sg-btns .big:first-child{grid-column:1/-1}
html.camon .sgnag{display:none}
.sg-flt{display:flex;flex-wrap:wrap;gap:6px;margin:2px 0 8px}.sg-flt .chip{padding:6px 11px;font-size:13px}
.sg-dt{position:relative;display:inline-flex;align-items:center;gap:4px}.sg-dt input{border:0;background:transparent;font:inherit;color:inherit;width:9.2em;min-width:0;padding:0}
.kpis.sg-k{grid-template-columns:repeat(3,minmax(0,1fr))}.kpis.sg-k .kpi b{font-size:17px}.sg-e{opacity:.6}.sg-e .mid b{font-size:14px}.sg-dr .mid span{line-height:1.5}
.sg-pre{font-size:13px;line-height:1.45;color:var(--muted);background:var(--bg);border:1px dashed var(--line);border-radius:10px;padding:7px 10px;margin:0 0 6px}.sg-pre.bad b{color:var(--chili)}
.sg-st{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:4px 10px;min-height:44px;padding:10px 12px;margin:0 0 8px;border-radius:12px;font-size:15px;border:1px solid var(--line,#e5e7eb);background:var(--card,#fff)}.sg-st span{font-size:13px;color:var(--muted)}.sg-st.ok{border-color:var(--ok,#16a34a)}.sg-st.due{border-color:var(--bad,#dc2626)}.sg-st.due b{color:var(--bad,#dc2626)}.sg-st.ok b{color:var(--ok,#16a34a)}
.sg-graph{min-width:0;max-width:100%;overflow:hidden;margin:8px 0;border:1px solid var(--line,#e5e7eb);border-radius:14px;padding:8px 10px;background:var(--card,#fff)}
.sg-gh{display:flex;justify-content:space-between;gap:8px;font-size:13px;margin-bottom:4px}.sg-gh span{color:var(--muted)}
.sg-leg{display:flex;flex-wrap:wrap;gap:4px 10px;font-size:11px;color:var(--muted)}.sg-leg i{display:inline-block;width:9px;height:9px;border-radius:3px;margin-right:3px;vertical-align:-1px}
.sgnag{position:relative;margin:8px 0 10px;background:var(--warn-bg,#fff7e6);color:var(--ink);border:2px solid var(--haldi,#f59e0b);border-radius:16px;padding:12px 14px;display:grid;gap:8px;animation:pulse .5s ease}
.sgnag b{font-size:15px;line-height:1.35}.sgnag div{display:flex;gap:8px}.sgnag button{flex:1;border:0;border-radius:12px;padding:10px;font-weight:700;background:var(--chip-bg,#eee);color:var(--ink)}
.sgnag .nag-go{background:var(--haldi);color:var(--haldi-ink)}
.sg-cd{position:relative;flex:none;display:inline-flex;align-items:center;gap:3px;min-height:36px;padding:0 9px 0 7px;margin-right:6px;border-radius:999px;border:2px solid var(--haldi,#f59e0b);
  background:conic-gradient(var(--haldi,#f59e0b) calc(var(--p,1)*360deg),var(--warn-bg,#fff7e6) 0);color:var(--ink,#111);font-weight:900;font-size:14px;cursor:pointer;font-variant-numeric:tabular-nums}
.sg-cd i{font-style:normal;font-size:15px}.sg-cd b{background:var(--surface,#fff);border-radius:999px;padding:1px 6px;color:var(--ink,#111)}
.sg-cd.hot{border-color:#dc2626;animation:sgcdp 1s ease-in-out infinite}.sg-cd.hot b{color:#dc2626}
@keyframes sgcdp{50%{transform:scale(1.07)}}@media (prefers-reduced-motion:reduce){.sg-cd.hot{animation:none}}`;
document.head.appendChild(css);
})();

/* 📊 02-12: साझा पहरा-मॉड्यूल (web/se-gtk.js) — 177 में घंटी SG.nag + APK की; GTK सिर्फ़ लॉग + मालिक का ECharts चार्ट */
if(window.GTK){/* 11-12: यह हिस्सा ऊपर के (function) के बाहर है — num/r2 यहाँ अपने (पहले गिनती होते ही चार्ट नहीं बनता था) */
  const num=v=>{const n=parseFloat(String(v==null?"":v).replace(/[^\d.\-]/g,""));return isFinite(n)?n:0},r2=v=>Math.round(v*100)/100;
  const cnt=L=>L.filter(g=>!g.void&&/^(open|count|close)$/.test(g.kind)&&g.ts).map(g=>({ts:g.ts,amt:S.isOwner?num(g.total):0,by:g.byName||"",diff:(()=>{if(g.kind==="open"||!S.isOwner)return null;try{const e=SG.expAt(g.ts);return e&&e.exp!=null?r2(num(g.total)-num(e.exp)):null}catch(x){return null}})()}));
  const old={};GTK.use({app:"mh177",wins:()=>[SG.win()],who:()=>typeof biller==="function"?biller():"",openCount:()=>SG.sheet("count"),canRing:()=>false,
    counts:d=>d===S.billsDate?cnt(S.galla||[]):(old[d]||[]),
    countsAsync:async d=>{if(d===S.billsDate)return cnt(S.galla||[]);if(old[d])return old[d];if(S.demo||!S.db)return [];
      try{const c=S.db.collection("days/"+d+"/galla"),q=await (S.isOwner?c:c.where("by","==",S.uid)).get();/* 🙈 14-12: साथी सिर्फ़ अपनी */old[d]=cnt(q.docs.map(x=>x.data()))}catch(e){old[d]=[]}return old[d]}})}

/* ======================================================================================================
   💹 06-12-2026 (विक्रम जी): "गल्ला लाइव" — दिन के हिसाब में सबसे ऊपर (सिर्फ़ मालिक)
   • चार्ट (Apache ECharts, GTK.ec से): समय-रेखा पर "होना चाहिए" की सीढ़ी-लाइन (नकद बिक्री से ऊपर, पैसा देने/खर्च से नीचे),
     💵 गिनती के डॉट (हरा = ठीक, लाल = कम, नीला = ज़्यादा), 📤 पैसा ले गए/दिए के लाल डॉट (उसी समय, रकम + किसको),
     🔁 खरीद का हिसाब मिला (हरा), 🛒 गल्ले से खर्च/खरीद (नारंगी)। डॉट दबाओ = पूरा ब्योरा।
   • ऊपर 4 आँकड़े: अभी होना चाहिए · आख़िरी गिनती (फ़र्क) · आज नकद बिक्री · आज दिया/निकाला।
   • अपने-आप जाँच: आख़िरी गिनती कम/ज़्यादा थी तो लाल/नीली पट्टी; गिनती के बाद कितनी नकद बिक्री/कितना दिया → "अब गिनें तो ₹X मिलना चाहिए"।
   • ठीक नीचे "📤 आज किसने पैसा लिया" — हर पंक्ति दबाओ = चार्ट पर वही डॉट चमके।
   जाँच: tests/glive.py
   ====================================================================================================== */
(function(){
"use strict";
if(!window.SG)return;
const n=v=>{const x=parseFloat(String(v==null?"":v).replace(/[^\d.\-]/g,""));return isFinite(x)?x:0};
const R=v=>Math.round(v);
const esc2=s=>typeof esc==="function"?esc(s):String(s==null?"":s);
const tm=ts=>typeof ftime==="function"?ftime(ts):new Date(ts).toTimeString().slice(0,5);
const ru=v=>typeof rs==="function"?rs(v):"₹"+R(v);
/* पूरे दिन का डेटा — चार्ट और आँकड़े दोनों यहीं से (टेस्ट भी इसी को जाँचता है) */
SG.liveData=function(now){now=now||Date.now();const st=SG.state(),isT=S.billsDate===today();
  const t0=st.open?st.open.ts:0,tEnd=st.close?st.close.ts:(isT?now:Math.max(t0,...(S.dayBills||[]).map(b=>b.settleTs||b.ts||0)));
  const cashB=(S.dayBills||[]).filter(b=>!b.cancelled&&b.mode!=="inst"&&n(b.pay&&b.pay.cash)>0).map(b=>b.settleTs||b.ts).filter(t=>t>t0);
  const ev=[...cashB,...st.L.map(g=>g.ts),...(S.kharch||[]).filter(k=>k.mode!=="upi").map(k=>k.ts),...(S.ledger||[]).filter(l=>l.date===S.billsDate&&l.type==="jama").map(l=>l.ts)]
    .filter(t=>t&&t>=t0&&t<=tEnd);
  const T=[...new Set([t0||Math.min(...ev,tEnd),...ev,tEnd])].filter(Boolean).sort((a,b)=>a-b);
  const line=T.map(t=>[t,R(SG.expAt(t).exp)]);
  const counts=st.L.filter(g=>g.kind==="count"||g.kind==="close"||g.kind==="open").map(g=>{const e=g.kind==="open"?n(g.total):R(SG.expAt(g.ts).exp);
    return {ts:g.ts,amt:n(g.total),exp:e,diff:g.kind==="open"?0:R(n(g.total)-e),by:g.byName||"",kind:g.kind}});
  const outs=st.outs.map(g=>({id:g.id,ts:g.ts,amt:n(g.total),to:g.to||"",person:g.person||"",by:g.byName||"",note:g.note||"",ok:!!g.ok,adv:!!g.adv,y:R(SG.expAt(g.ts).exp)}));
  const backs=st.L.filter(g=>g.kind==="back").map(g=>({ts:g.ts,amt:n(g.total),person:g.person||"",y:R(SG.expAt(g.ts).exp)}));
  const spends=[...(S.kharch||[]).filter(k=>k.mode!=="upi"&&!k.adv&&k.ts>t0&&k.ts<=tEnd).map(k=>({ts:k.ts,amt:n(k.amt),what:k.what||"खर्चा"})),
    ...(window.SF&&SF.livePurch?SF.livePurch():[]).filter(p=>p.pay==="galla"&&p.ts>t0&&p.ts<=tEnd).map(p=>({ts:p.ts,amt:n(p.paid),what:"🛒 "+(p.vendor||p.party||"खरीद")}))].map(x=>({...x,y:R(SG.expAt(x.ts).exp)}));
  const nowE=SG.expAt(tEnd),last=counts.filter(c=>c.kind!=="open").slice(-1)[0]||null;
  let since=null;if(last&&!st.close){const a=SG.expAt(last.ts);since={cash:R(nowE.cash-a.cash+nowE.jama-a.jama),out:R(nowE.out-a.out+nowE.kh-a.kh+nowE.pu-a.pu),
    should:R(last.amt+(nowE.exp-a.exp))}}
  return {isT,open:!!st.open,closed:!!st.close,t0,tEnd,line,counts,outs,backs,spends,now:nowE,last,since,outTot:R(outs.reduce((a,o)=>a+o.amt,0))}};
/* 📖 12-12 (विक्रम जी: "ग्राफ़ कुछ समझ नहीं आता"): गल्ले की कहानी — समय-क्रम में हर बात एक लाइन, साथ में "उस समय गल्ले में कितना" */
SG.storyData=function(D){D=D||SG.liveData();const st=SG.state(),t0=D.t0,tEnd=D.tEnd,E=[];
  if(st.open)E.push({ts:st.open.ts,k:"open",ic:"🌅",t:`गल्ला खुला${st.open.byName?" · "+st.open.byName:""}`,amt:n(st.open.total),sg:0});
  const hb={};(S.dayBills||[]).filter(b=>!b.cancelled&&b.mode!=="inst"&&n(b.pay&&b.pay.cash)>0).forEach(b=>{const t=b.settleTs||b.ts;if(!t||t<=t0||t>tEnd)return;
    const h=new Date(t);h.setMinutes(0,0,0);const k=+h;(hb[k]=hb[k]||{n:0,a:0,ts:0});hb[k].n++;hb[k].a+=n(b.pay.cash);hb[k].ts=Math.max(hb[k].ts,t)});
  (S.ledger||[]).filter(l=>l.date===S.billsDate&&l.type==="jama"&&l.mode!=="upi"&&l.mode!=="return"&&l.ts>t0&&l.ts<=tEnd).forEach(l=>{const h=new Date(l.ts);h.setMinutes(0,0,0);const k=+h;
    (hb[k]=hb[k]||{n:0,a:0,ts:0});hb[k].j=(hb[k].j||0)+n(l.amt);hb[k].ts=Math.max(hb[k].ts,l.ts)});
  const hh=x=>{const d=new Date(+x),H=d.getHours();return (H%12||12)+(H<12?" बजे सुबह":H<16?" बजे दोपहर":H<19?" बजे शाम":" बजे रात")};
  Object.keys(hb).forEach(k=>{const g=hb[k];E.push({ts:g.ts,k:"sale",ic:"🧾",t:`${hh(k)} का घंटा: ${g.n?g.n+" नकद बिल":""}${g.j?(g.n?" + ":"")+"उधार जमा "+ru(g.j):""}`,amt:R(g.a+(g.j||0)),sg:1})});
  D.outs.forEach(o=>E.push({ts:o.ts,k:"out",ic:"📤",t:`${o.to||"पैसा दिया"}${o.person?" · "+o.person:""}${o.by?" (दर्ज: "+o.by+")":""}`,amt:o.amt,sg:-1}));
  D.backs.forEach(o=>E.push({ts:o.ts,k:"back",ic:"🔁",t:`${o.person||"किसी"} ने लौटाए`,amt:o.amt,sg:1}));
  D.spends.forEach(o=>E.push({ts:o.ts,k:"sp",ic:"🧺",t:o.what||"खर्च",amt:o.amt,sg:-1}));
  D.counts.filter(c=>c.kind!=="open").forEach(c=>E.push({ts:c.ts,k:"cnt",ic:c.kind==="close"?"🌙":"💵",t:`${c.by||"किसी"} ने गिना — होना था ${ru(c.exp)}`,amt:c.amt,sg:0,df:c.diff,cl:c.kind==="close"}));
  E.sort((a,b)=>a.ts-b.ts||(a.k==="cnt")-(b.k==="cnt"));
  E.forEach(e=>{e.bal=e.k==="open"?e.amt:R(SG.expAt(e.ts).exp)});
  return E};
SG.storyHTML=function(D){let E;try{E=SG.storyData(D)}catch(e){return ""}if(!E.length)return "";
  const mx=Math.max(1,...E.map(e=>e.bal),...E.filter(e=>e.k==="cnt").map(e=>e.amt));
  const row=e=>{const bad=e.k==="cnt"&&Math.abs(e.df)>5,cls=e.k==="cnt"?(bad?(e.df<0?"r":"b"):"g"):e.sg<0?"m":e.sg>0?"p":"";
    const amt=e.k==="cnt"?`<b class="sv ${cls}">गिना ${ru(e.amt)}</b><small class="${cls}">${bad?(e.df<0?"⚠ ":"")+ru(Math.abs(e.df))+(e.df<0?" कम":" ज़्यादा"):"✓ ठीक"}</small>`
      :`<b class="sv ${cls}">${e.sg<0?"−":e.sg>0?"+":""}${ru(e.amt)}</b>`;
    return `<li class="gs-r ${e.k} ${cls}"><time>${tm(e.ts)}</time><i>${e.ic}</i><span class="gs-t">${esc2(e.t)}</span><span class="gs-a">${amt}</span>
      <span class="gs-b" aria-label="उस समय गल्ले में ${ru(e.bal)} होना चाहिए"><em style="width:${Math.max(3,Math.round(e.bal/mx*100))}%"></em><small>गल्ले में ${ru(e.bal)}</small></span></li>`};
  const K=8,old=E.length>K?E.slice(0,E.length-K):[],nw=E.slice(-K);
  return `<div class="gs" aria-label="गल्ले की कहानी"><h4 class="glv-oh">📖 आज गल्ले की कहानी <small>ऊपर सुबह · नीचे अभी</small></h4>
    ${old.length?`<details class="gs-old"><summary>⬆ सुबह से देखें (${old.length} और)</summary><ol class="gs-l">${old.map(row).join("")}</ol></details>`:""}
    <ol class="gs-l">${nw.map(row).join("")}</ol></div>`};
/* 📱 13-12 महा-जाँच चरण 3 (विक्रम जी: "गल्ला एक कार्ड में — UPI मिलान भी"): लाइव कार्ड में UPI — ऐप के बिल बनाम साथी का लिखा (कोई नई पढ़ाई नहीं) */
SG.upiLiveHTML=function(){try{const st=SG.state(),u=SG.upiApp(),lw=[...st.L].reverse().find(g=>g.upi!=null);if(!u.tot&&!lw)return "";
  const df=lw?R(n(lw.upi)-SG.upiApp(lw.ts).tot):null,cls=df==null?"":Math.abs(df)<=5?"g":df<0?"r":"b";
  return `<div class="glv-sn glv-upi ${cls}">📱 UPI — ऐप में <b>${ru(u.tot)}</b>${lw?` · ${esc2(lw.byName||"साथी")} ने ${tm(lw.ts)} पर लिखा <b>${ru(n(lw.upi))}</b> → ${Math.abs(df)<=5?"✓ मिला":(df<0?"⚠ "+ru(-df)+" कम":ru(df)+" ज़्यादा")}`:" · साथी ने अभी UPI नहीं लिखा"}</div>`}catch(e){return ""}};
SG.liveHTML=function(){if(!S.isOwner)return "";let D;try{D=SG.liveData()}catch(e){return ""}
  if(!D.open&&!D.counts.length&&!D.outs.length&&!(D.now.cash>0))return "";
  const L=D.last,df=L?L.diff:null;
  const alarm=L&&Math.abs(df)>5?`<div class="glv-al ${df<0?"r":"b"}">${df<0?"🚨":"ℹ️"} ${tm(L.ts)} की गिनती में <b>${ru(Math.abs(df))} ${df<0?"कम":"ज़्यादा"}</b> था — होना चाहिए ${ru(L.exp)}, गिना ${ru(L.amt)}${L.by?" ("+esc2(L.by)+")":""}</div>`
    :L?`<div class="glv-al g">✅ ${tm(L.ts)} की गिनती ठीक थी (${ru(L.amt)})</div>`:D.open?`<div class="glv-al o">⏳ आज अभी तक गिनती नहीं हुई</div>`:"";
  const sn=D.since&&(D.since.cash||D.since.out)?`<div class="glv-sn">आख़िरी गिनती के बाद: <b>+${ru(D.since.cash)}</b> नकद आया${D.since.out?` · <b>−${ru(D.since.out)}</b> दिया/खर्च`:""} → अब गिनें तो <b>${ru(D.since.should)}</b> मिलना चाहिए${L&&Math.abs(df)>5?` <small>(पिछली ${ru(Math.abs(df))} ${df<0?"कमी":"बढ़त"} अलग — कुल हिसाब से ${ru(D.now.exp)})</small>`:""}</div>`:"";
  const rows=D.outs.slice().reverse().map(o=>`<button type="button" class="glv-o" data-glvo="${o.ts}"><i>📤</i><span><b>${ru(o.amt)} · ${esc2(o.to||"दिए")}${o.person?" · "+esc2(o.person):""}</b><small>${tm(o.ts)}${o.by?" · "+esc2(o.by):""}${o.note?" · "+esc2(o.note):""}</small></span>${o.ok?'<em class="g">✓ क्लियर</em>':o.adv?'<em class="o">🛒 हिसाब बाकी</em>':'<em class="o">बाकी</em>'}</button>`).join("");
  return `<section class="glv card2" aria-label="गल्ला लाइव"><div class="glv-h"><b>💹 गल्ला लाइव</b><small>${D.isT?(D.closed?"बंद":"अभी "+tm(Date.now())):"इस दिन"}</small></div>
    <div class="glv-k"><div class="g1"><span>अभी होना चाहिए</span><b>${ru(D.now.exp)}</b></div>
      <div class="${df==null?"":Math.abs(df)<=5?"g":df<0?"r":"b"}"><span>आख़िरी गिनती${L?" · "+tm(L.ts):""}</span><b>${L?ru(L.amt):"—"}</b>${L&&Math.abs(df)>5?`<small>${df<0?"−":"+"}${ru(Math.abs(df))}</small>`:""}</div>
      <div><span>नकद बिक्री</span><b>${ru(D.now.cash)}</b></div><div class="${D.outTot?"o":""}"><span>दिया / निकाला</span><b>${ru(D.outTot)}</b>${D.outs.length?`<small>${D.outs.length} बार</small>`:""}</div></div>
    ${alarm}${sn}${SG.upiLiveHTML()}${SG.storyHTML(D)}
    <h4 class="glv-oh">📤 आज किसने पैसा लिया ${D.outs.length?`<small>${D.outs.length} बार · ${ru(D.outTot)}</small>`:""}</h4>
    ${rows?`<div class="glv-ol">${rows}</div>`:`<p class="note" style="margin:2px 0">आज गल्ले से अभी तक कोई पैसा नहीं दिया गया</p>`}
    <details class="glv-gd"><summary>📈 ग्राफ़ में देखें</summary>${window.SCK?SCK.mean("नील सीढ़ी = गल्ले में अभी कितना होना चाहिए; हर गिनती का गोला उसी लकीर पर होना चाहिए — लाल गोला नीचे = उस समय पैसा कम था, लाल तिकोन = किसी ने पैसा लिया।"):""}<div class="glv-ch" role="img" aria-label="गल्ला — होना चाहिए, गिनती और पैसा ले जाने का समय"></div>
    <div class="glv-lg"><span><i class="ln"></i>होना चाहिए</span><span><i style="background:var(--ck-good,#16a34a)"></i>गिनती ठीक</span><span><i style="background:var(--ck-bad,#dc2626)"></i>गिनती कम</span><span><i class="tri"></i>📤 पैसा दिया</span><span><i style="background:var(--ck-warn,#f59e0b)"></i>गल्ले से खर्च/खरीद</span></div></details></section>`};
SG.liveDraw=async function(){const el=document.querySelector(".glv-ch");if(!el||!window.GTK||!GTK.ec)return;if(el.closest("details:not([open])"))return;/* 12-12: ग्राफ़ सिर्फ़ खोलने पर — सस्ते फोन पर हल्का */let D;try{D=SG.liveData()}catch(e){return}
  try{await GTK.ec()}catch(e){el.innerHTML='<p class="note" style="margin:6px">चार्ट लोड नहीं हुआ — ऐप अपडेट करें</p>';return}
  const e=window.echarts;let c=e.getInstanceByDom(el);if(!c){c=e.init(el,null,{renderer:"canvas"});try{new ResizeObserver(()=>c.resize()).observe(el)}catch(x){}}
  const dot=(x,col,sym,sz)=>({value:[x.ts,x.y!=null?x.y:x.amt],x,itemStyle:{color:col,borderColor:"#fff",borderWidth:2},symbol:sym||"circle",symbolSize:sz||12});
  const cnt=D.counts.map(k=>({value:[k.ts,k.amt],x:k,symbolSize:k.kind==="open"?10:14,itemStyle:{color:k.kind==="open"?"#64748b":Math.abs(k.diff)<=5?"#16a34a":k.diff<0?"#dc2626":"#2563eb",borderColor:"#fff",borderWidth:2}}));
  const tip=p=>{const x=p.data&&p.data.x;if(!x)return `${tm(p.value[0])}<br>होना चाहिए <b>${ru(p.value[1])}</b>`;
    if(p.seriesName==="📤 पैसा दिया")return `<b>📤 ${ru(x.amt)}</b> · ${esc2(x.to||"दिए")}${x.person?" · "+esc2(x.person):""}<br>${tm(x.ts)}${x.by?" · दर्ज: "+esc2(x.by):""}${x.note?"<br>"+esc2(x.note):""}<br>${x.ok?"✓ क्लियर":x.adv?"🛒 खरीद का हिसाब बाकी":"क्लियर बाकी"}`;
    if(p.seriesName==="💵 गिनती")return x.kind==="open"?`<b>🌅 गल्ला खुला ${ru(x.amt)}</b><br>${tm(x.ts)} · ${esc2(x.by)}`:`<b>💵 गिना ${ru(x.amt)}</b> · ${tm(x.ts)}<br>होना चाहिए ${ru(x.exp)}<br>${Math.abs(x.diff)<=5?"✅ ठीक":`<b style="color:${x.diff<0?"var(--ck-bad,#dc2626)":"var(--ck-info,#2563eb)"}">${x.diff<0?"कम":"ज़्यादा"} ${ru(Math.abs(x.diff))}</b>`}${x.by?"<br>"+esc2(x.by):""}`;
    if(p.seriesName==="🔁 हिसाब मिला")return `<b>🔁 ${esc2(x.person)}</b> ने ${ru(x.amt)} लौटाए<br>${tm(x.ts)}`;
    return `<b>${esc2(x.what)}</b> ${ru(x.amt)}<br>${tm(x.ts)}`};
  /* 14-12 चार्ट-किट: पुराने सीधे रंग SCK.base में किट के रंग बनते हैं (उजली/अँधेरी), अक्षर 13px — पैसे का हिसाब (D) वैसा ही */
  const BAD=window.SCK?SCK.tok().bad:"#b91c1c";
  try{const O={animationDuration:400,textStyle:{fontFamily:'"Mukta","Baloo 2",sans-serif'},grid:{left:8,right:12,top:14,bottom:52,containLabel:true},
    tooltip:{trigger:"item",confine:true,formatter:tip},
    dataZoom:[{type:"inside",filterMode:"none"},{type:"slider",height:16,bottom:6,filterMode:"none",showDetail:false}],
    xAxis:{type:"time",min:D.t0||undefined,max:D.tEnd,axisLabel:{fontSize:13,formatter:v=>{const d=new Date(v);return (d.getHours()%12||12)+(d.getMinutes()?":"+String(d.getMinutes()).padStart(2,"0"):"")+(d.getHours()<12?"a":"p")}},splitLine:{show:true,lineStyle:{color:"#f1f5f9"}}},
    yAxis:{type:"value",scale:true,axisLabel:{fontSize:13,formatter:v=>v>=1000?Math.round(v/100)/10+"k":v},splitLine:{lineStyle:{type:"dashed",color:"#e5e7eb"}}},
    series:[{name:"होना चाहिए",type:"line",step:"end",data:D.line,symbol:"none",lineStyle:{width:2.5,color:"#1e3a8a"},areaStyle:{color:"rgba(30,58,138,.07)"},tooltip:{trigger:"axis"},z:1},
      {name:"💵 गिनती",type:"scatter",data:cnt,z:4,label:{show:true,position:"top",fontSize:12,fontWeight:700,formatter:p=>{const x=p.data.x;return x.kind==="open"||Math.abs(x.diff)<=5?"":(x.diff<0?"−":"+")+Math.abs(x.diff)}}},
      {name:"📤 पैसा दिया",type:"scatter",data:D.outs.map(o=>dot(o,"#dc2626","triangle",16)),symbolRotate:180,z:5,label:{show:true,position:"bottom",fontSize:12,fontWeight:700,color:BAD,formatter:p=>"−"+R(p.data.x.amt)}},
      {name:"🔁 हिसाब मिला",type:"scatter",data:D.backs.map(o=>dot(o,"#0f766e","diamond",13)),z:4},
      {name:"खर्च/खरीद",type:"scatter",data:D.spends.map(o=>dot(o,"#f59e0b","circle",9)),z:3}]};c.setOption(window.SCK?SCK.base(O):O,true)}
  catch(err){console.warn("glv chart",err);el.innerHTML='<p class="note" style="margin:6px">चार्ट नहीं बना — ऊपर के आँकड़े सही हैं</p>';return}
  SG._lvc=c};
/* सूची की पंक्ति दबाओ = चार्ट पर वही 📤 डॉट दिखे */
document.addEventListener("toggle",ev=>{const d=ev.target;if(d&&d.classList&&d.classList.contains("glv-gd")&&d.open)SG.liveDraw()},true);
document.addEventListener("click",ev=>{const b=ev.target.closest("[data-glvo]");if(!b)return;const gd=document.querySelector(".glv-gd");if(gd&&!gd.open){gd.open=true;return}if(!SG._lvc)return;const ts=+b.dataset.glvo;
  try{const D=SG.liveData(),i=D.outs.findIndex(o=>o.ts===ts);if(i<0)return;SG._lvc.dispatchAction({type:"showTip",seriesIndex:2,dataIndex:i});SG._lvc.dispatchAction({type:"highlight",seriesIndex:2,dataIndex:i});
    const ch=document.querySelector(".glv-ch");if(ch&&ch.scrollIntoView)ch.scrollIntoView({block:"nearest",behavior:"smooth"})}catch(e){}});
const css=document.createElement("style");css.textContent=`
.glv{border:2px solid var(--line,#e5e7eb)}.glv-h{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:6px}.glv-h b{font-size:17px}.glv-h small{color:var(--muted)}
.glv-k{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}.glv-k>div{border:1px solid var(--line,#e5e7eb);border-radius:12px;padding:7px 9px;background:var(--card,#fff);min-width:0}
.glv-k span{display:block;font-size:11.5px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.glv-k b{font-size:19px;font-weight:800}.glv-k small{margin-left:5px;font-weight:700;font-size:12px}
.glv-k .g1{background:#1e3a8a;color:#fff;border-color:#1e3a8a}.glv-k .g1 span{color:#dbeafe}.glv-k .g b,.glv-k .g small{color:#15803d}.glv-k .r b,.glv-k .r small{color:#dc2626}.glv-k .b small{color:#2563eb}.glv-k .o b{color:#c2410c}
.glv-al{margin:8px 0 0;padding:8px 10px;border-radius:12px;font-size:13.5px;line-height:1.4}.glv-al.r{background:#fee2e2;color:#7f1d1d}.glv-al.b{background:#dbeafe;color:#1e3a8a}.glv-al.g{background:#dcfce7;color:#14532d}.glv-al.o{background:#ffedd5;color:#7c2d12}
.glv-sn{margin:6px 0 0;font-size:13px;color:var(--ink)}.glv-upi.r{color:var(--red,#dc2626)}.glv-ch{height:230px;margin:6px -4px 0}
.glv-lg{display:flex;flex-wrap:wrap;gap:4px 10px;font-size:11px;color:var(--muted)}.glv-lg i{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:3px;vertical-align:-1px}
.glv-lg i.ln{width:14px;height:3px;border-radius:2px;background:#1e3a8a;vertical-align:2px}.glv-lg i.tri{width:0;height:0;border-radius:0;border-left:5px solid transparent;border-right:5px solid transparent;border-top:9px solid #dc2626}
.glv-oh{margin:10px 0 4px;font-size:14.5px}.glv-oh small{color:var(--muted);font-weight:600;margin-left:4px}
.gs{margin:8px 0 4px}.gs-l{list-style:none;margin:0;padding:0;display:grid;gap:4px}
.gs-r{display:grid;grid-template-columns:42px 22px minmax(0,1fr) auto;column-gap:6px;row-gap:2px;align-items:center;border:1px solid var(--line);border-radius:12px;padding:6px 9px;background:var(--surface)}
.gs-r time{font-size:12px;font-weight:700;color:var(--muted)}.gs-r>i{font-style:normal;font-size:16px;text-align:center}
.gs-t{font-size:13.5px;font-weight:600;line-height:1.25;min-width:0;overflow-wrap:anywhere}.gs-a{text-align:right;line-height:1.15}.gs-a b{font-size:15px;font-weight:800;white-space:nowrap}.gs-a small{display:block;font-size:11.5px;font-weight:700}
.gs-b{grid-column:2/-1;display:flex;align-items:center;gap:6px}.gs-b em{display:block;height:6px;border-radius:4px;background:var(--hdr2,var(--leaf));opacity:.55;flex:none;max-width:60%}.gs-b small{font-size:11.5px;color:var(--muted);white-space:nowrap}
.gs-r .p{color:var(--leaf)}.gs-r .m{color:var(--chili)}.gs-r .g{color:var(--leaf)}.gs-r .r{color:var(--chili)}.gs-r .b{color:var(--sky)}
.gs-r.cnt.r{border-color:var(--chili);border-width:2px}.gs-r.out{border-left:4px solid var(--chili)}.gs-r.cnt{border-left:4px solid var(--leaf)}.gs-r.open{border-left:4px solid var(--muted)}
.gs-old>summary,.glv-gd>summary{cursor:pointer;min-height:38px;display:flex;align-items:center;font-weight:700;color:var(--hdr2,var(--ink));padding:2px 4px}
.gs-old[open]>summary{margin-bottom:4px}.glv-gd{margin-top:8px;border-top:1px dashed var(--line);padding-top:4px}
.glv-ol{display:grid;gap:5px}.glv-o{display:flex;align-items:center;gap:8px;width:100%;text-align:left;border:1px solid var(--line,#e5e7eb);background:var(--card,#fff);color:var(--ink);border-radius:12px;padding:8px 10px;font:inherit}
.glv-o i{font-style:normal;font-size:18px}.glv-o span{flex:1;min-width:0}.glv-o b{display:block;font-size:14.5px}.glv-o small{color:var(--muted);font-size:12px}
.glv-o em{font-style:normal;font-size:11.5px;font-weight:700;padding:3px 8px;border-radius:99px;white-space:nowrap}.glv-o em.g{background:#dcfce7;color:#15803d}.glv-o em.o{background:#ffedd5;color:#c2410c}
@media(min-width:700px){.glv-k{grid-template-columns:repeat(4,minmax(0,1fr))}.glv-ch{height:280px}}`;
document.head.appendChild(css);
})();
