/* 📦 इन्वेंट्री-केंद्र + स्टॉक-ऑडिटर (11-12-2026 रात, विक्रम जी: "बढ़िया से बढ़िया ऑडिटर ऊपर बैठे — आज कितना गया, कितना बचा, रैक के हिसाब से;
   क्या ख़त्म होने वाला, क्या मँगाना, सबसे तेज़ कौन; XYZ के नाम; हर चीज़ का खरीद-बिक्री भाव; मालिक और साथी स्कैन करके गिनती डालें —
   जैसे DMart/Amazon अपनी इन्वेंट्री सँभालते हैं") — window.SIV
   पूरा ब्योरा: docs/इन्वेंट्री-केंद्र-और-स्टॉक-ऑडिटर-प्रॉम्प्ट-11-12.txt · जाँच: tests/inv.py
   ⚠ पत्थर का नियम 16: यहाँ कोई रोक नहीं — सिर्फ़ दिखाना, गिनना, मालिक की मंज़ूरी से स्टॉक।
   गिनती: days/<d>/meta/invc {log:[{ts,id,nm,cnt,app,d,rk,by,byName,own}], ap:{ts:समय}, no:{ts:समय}} — ap/no सिर्फ़ मालिक (firestore.rules metaOk)। */
window.SIV=(function(){"use strict";const SIV={};
const n=v=>{const x=parseFloat(String(v==null?"":v).replace(",","."));return isFinite(x)?x:0},R2=v=>Math.round(n(v)*100)/100;
const E=s=>typeof esc==="function"?esc(s):String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const RS=v=>typeof rs==="function"?rs(v):"₹"+Math.round(n(v));
const T=()=>typeof today==="function"?today():new Date().toISOString().slice(0,10);
const own=()=>typeof S!=="undefined"&&!!S.isOwner;
const IT=id=>typeof item==="function"?item(id):null;
const NM=it=>!it?"":(window.SE&&SE.capNm?SE.capNm(it.short||it.name||""):(it.short||it.name||""));
const CAT=it=>typeof mcat==="function"?mcat(it):(it&&it.cat)||"";
const STK=id=>{const p=typeof S!=="undefined"&&S.pstock&&S.pstock[id];return p?n(p.qty):0};
const CANON=r=>window.SRK&&SRK.canon?SRK.canon(r||""):String(r||"").trim().toUpperCase();
const RNO=c=>{const p=window.SRK&&SRK.parse?SRK.parse(c):null;if(p&&p.rack)return p.rack;const m=/^(\d{1,2})/.exec(c||"");return m?+m[1]:0};
const dAdd=(d,k)=>{const x=new Date(d+"T12:00:00");x.setDate(x.getDate()+k);return x.toISOString().slice(0,10)};
SIV.DAYS=14;SIV.COVER=7;SIV.DEAD=30;
/* कौन-से सामान गिने जाएँ: असली, चालू, स्टॉक वाले (फास्ट-फूड/सब्ज़ी/XYZ/पैकेट नहीं — पैकेट का स्टॉक पीस वाले में) */
SIV.real=it=>!!it&&it.active!==false&&!it.virtual&&it.id!=="xyz"&&!/^sx-/.test(it.id)&&!it.packOf&&!["fast","mela"].includes(CAT(it));
SIV.items=()=>(typeof S!=="undefined"&&S.items||[]).filter(SIV.real);
/* ---------- शुद्ध हिसाब ---------- */
/* बिक्री → सामान-वार (पैकेट → पीस वाले में, रद्द और संस्था-चालान छोड़कर) */
SIV.stat=function(bills){const M={};for(const b of bills||[]){if(!b||b.cancelled||b.mode==="inst")continue;
    for(const l of b.lines||[]){if(!l||!l.id||l.id==="xyz")continue;let id=l.id,q=n(l.qty);const it=IT(id);
      if(it&&it.packOf&&n(it.perPack)>0&&IT(it.packOf)){id=it.packOf;q=q*n(it.perPack)}
      const o=M[id]||(M[id]={q:0,amt:0,cost:0,nb:0});o.q=R2(o.q+q);o.amt=R2(o.amt+n(l.amt!=null?l.amt:q*n(l.rate)));o.nb++}}
  return M};
/* हर सामान: स्टॉक, रोज़ की बिक्री, कितने दिन चलेगा, ABC, मरा माल, कितना मँगाएँ */
SIV.rows=function(bills,days){days=Math.max(1,n(days)||SIV.DAYS);const st=SIV.stat(bills),L=SIV.items().map(it=>{const s=st[it.id]||{q:0,amt:0,nb:0};
    const stock=it.track?STK(it.id):null,daily=s.q/days,cover=stock==null?null:daily>0?R2(stock/daily):(stock>0?999:0);
    const low=n(it.min)>0?n(it.min):(typeof lowOf==="function"?lowOf(it):5);
    let need=0;if(stock!=null&&(daily>0||stock<=low)&&((cover!=null&&cover<SIV.COVER)||stock<=low))need=Math.max(Math.ceil(daily*SIV.DAYS-stock),stock<=low?Math.ceil(low*2-stock):0,0);
    const c=n(it.cost),sale=n(it.sale);
    return {id:it.id,nm:NM(it),rk:CANON(it.rack),rn:RNO(CANON(it.rack)),unit:it.unit||"",stock,q:s.q,amt:s.amt,daily:R2(daily),cover,need,low,cost:c,sale,
      val:stock>0?R2(stock*(c||sale)):0,valS:stock>0?R2(stock*sale):0,dead:stock>0&&s.q===0,abc:"C"}});
  const tot=L.reduce((a,r)=>a+r.amt,0);let run=0;[...L].filter(r=>r.amt>0).sort((a,b)=>b.amt-a.amt).forEach(r=>{run+=r.amt;r.abc=run<=tot*0.8||run-r.amt<tot*0.8?"A":run<=tot*0.95?"B":"C"});
  return L};
/* मास्टर-डेटा की कमी (DMart का "item master" — हर सामान पूरा भरा हो) */
SIV.GAP=[["cost","खरीद भाव नहीं"],["sale","बिक्री भाव नहीं"],["rack","रैक/खाना नहीं"],["bc","बारकोड नहीं"],["neg","स्टॉक माइनस"],["loss","खरीद > बिक्री"],["mrp","बिक्री > MRP"],["notrk","स्टॉक नहीं गिना जाता"]];
SIV.gaps=function(){const G={};SIV.GAP.forEach(([k])=>G[k]=[]);for(const it of SIV.items()){const c=n(it.cost),s=n(it.sale),m=n(it.mrp);
    if(!(c>0))G.cost.push(it);if(!(s>0))G.sale.push(it);if(!CANON(it.rack))G.rack.push(it);
    if(!String(it.bc||it.barcode||"").trim()&&!(n(it.tag)>0)&&it.unit!=="kg")G.bc.push(it);
    if(it.track&&STK(it.id)<-0.001)G.neg.push(it);if(c>0&&s>0&&c>s)G.loss.push(it);if(m>0&&s>m+0.001)G.mrp.push(it);if(!it.track)G.notrk.push(it)}
  return G};
/* ➖ 13-12 महा-जाँच चरण 2 (विक्रम जी): माइनस स्टॉक की जड़ — हर सामान का कारण, कोई नई Firebase पढ़ाई नहीं
   (S.purchHist = मालिक के फोन में पहले से 20 दिन की खरीद, S.pstock.last = आख़िरी बदलाव)। स्टॉक यहाँ कभी अपने-आप नहीं बदलता —
   "🔢 गिनें" = मालिक की अपनी गिनती (SIV.count), "🔗" = जुड़वाँ सामान खोलकर मालिक खुद देखे। */
const BASE=s=>String(s||"").toUpperCase().replace(/\([^)]*\)/g," ").replace(/\b(1\s*PC|1PC|PCS?|PKT\d*|PACKET|BOX|POUCH|BUNDLE|STRIP|PACK)\b/g," ").replace(/[^A-Z0-9\u0900-\u097F]+/g," ").trim();
SIV.bought=function(id){let q=0;const add=L=>(L||[]).filter(p=>!p.cancelled).forEach(p=>(p.lines||[]).forEach(l=>{if(!l||!l.id)return;
    if(l.id===id){q+=n(l.qty);return}const x=IT(l.id);if(x&&x.packOf===id&&n(x.perPack)>0)q+=n(l.qty)*n(x.perPack)}));
  const seen=new Set(),H=(S.purchHist||[]).filter(p=>{if(seen.has(p.id))return false;seen.add(p.id);return true});
  add(H);add((S.purch||[]).filter(p=>!seen.has(p.id)));return R2(q)};
SIV.negWhy=function(it){if(!it)return null;const b=SIV.bought(it.id),bs=BASE(it.name),last=String((S.pstock&&S.pstock[it.id]&&S.pstock[it.id].last)||"");
  const sib=bs.length>=5?(S.items||[]).filter(x=>x&&x.id!==it.id&&x.active!==false&&!x.virtual&&x.packOf!==it.id&&it.packOf!==x.id&&x.id!=="xyz"&&BASE(x.name)===bs)
    .map(x=>({it:x,stk:x.track?STK(x.id):null,b:SIV.bought(x.id)})).sort((a,c)=>(c.b-a.b)||(n(c.stk)-n(a.stk)))[0]:null;
  if(sib&&(sib.b>0||n(sib.stk)>0))return {k:"link",b,sib:sib.it.id,t:"खरीद/स्टॉक शायद “"+NM(sib.it)+"” में चढ़ा ("+(sib.b>0?"20 दिन में "+sib.b+" आया":"स्टॉक "+R2(sib.stk))+") — दोनों जुड़े नहीं (पैकेट↔पीस)"};
  if(!(b>0))return {k:"nobuy",b,t:"20 दिन में ऐप में खरीद नहीं चढ़ी"+(/गिनती/.test(last)?"":" · शुरू की गिनती भी नहीं")+" — माल आया पर लिखा नहीं"};
  return {k:"more",b,t:"20 दिन में "+b+" आया, उससे ज़्यादा बिका — गिनकर ठीक करें (बिल में गलत सामान/पुरानी गिनती)"}};
/* रैक-वार जोड़ */
SIV.racks=function(rows){const M={};for(const r of rows){const k=r.rn||0,o=M[k]||(M[k]={rn:k,items:0,pcs:0,val:0,valS:0,neg:0,out:0,sold:0,low:0,L:[]});
    o.items++;o.L.push(r);if(r.stock!=null){o.pcs=R2(o.pcs+Math.max(0,r.stock));if(r.stock<-0.001)o.neg++;else if(r.stock<=0)o.out++}o.val=R2(o.val+r.val);o.valS=R2(o.valS+r.valS);o.sold=R2(o.sold+r.q);if(r.need>0)o.low++}
  return Object.values(M).sort((a,b)=>(a.rn||999)-(b.rn||999))};
/* XYZ: बिक्री में हिस्सा + नाम-वार */
SIV.xyz=function(bills){let x=0,all=0,nb=0;const M={};for(const b of bills||[]){if(!b||b.cancelled)continue;for(const l of b.lines||[]){const a=n(l.amt);all+=a;
      if(l.id==="xyz"){x+=a;nb++;const k=String(l.xn||l.name||"XYZ").trim().toUpperCase(),o=M[k]||(M[k]={n:k,c:0,r:0});o.c++;o.r=R2(o.r+a)}}}
  return {amt:R2(x),all:R2(all),share:all>0?R2(x*100/all):0,nb,names:Object.values(M).sort((a,b)=>b.c-a.c||b.r-a.r)}};
/* सेहत अंक 0-100 */
SIV.score=function(rows,G,X){const N=Math.max(1,rows.length),trk=rows.filter(r=>r.stock!=null),A=rows.filter(r=>r.abc==="A"&&r.stock!=null);
  const sv=rows.reduce((a,r)=>a+r.val,0),dv=rows.filter(r=>r.dead).reduce((a,r)=>a+r.val,0);
  const P=[["💰 खरीद भाव भरा",20,1-G.cost.length/N],["📍 रैक तय",15,1-G.rack.length/N],["➖ माइनस स्टॉक नहीं",15,trk.length?1-G.neg.length/trk.length:1],
    ["🅰️ तेज़ माल भरा",15,A.length?A.filter(r=>r.cover==null||r.cover>=3).length/A.length:1],["🅧 XYZ कम",15,1-Math.min(1,n(X&&X.share)/10)],
    ["🪦 मरा माल कम",10,sv>0?1-Math.min(1,dv/sv):1],["🏷️ बारकोड लगा",10,1-G.bc.length/N]].map(([t,w,f])=>({t,w,f:Math.max(0,Math.min(1,f)),p:Math.round(w*Math.max(0,Math.min(1,f)))}));
  return {n:P.reduce((a,x)=>a+x.p,0),parts:P}};
/* गिनती का लॉग → पंक्तियाँ (मंज़ूर/✕/बाकी) */
SIV.cntRows=function(D){D=D||{};const ap=D.ap||{},no=D.no||{};return (D.log||[]).map(e=>{const it=IT(e.id),c=it?n(it.cost)||n(it.sale):0;
    return {...e,st:e.own||e.auto?"ok":ap[e.ts]?"ok":no[e.ts]?"no":"wait",amt:R2(n(e.d)*c)}}).sort((a,b)=>b.ts-a.ts)};
/* 🔢 14-12 (सुझाव 4): रोज़ 10 बड़े सामान की अंधी गिनती — A-श्रेणी (80% बिक्री) बारी-बारी, हर दिन अलग 10।
   सूची मालिक का फ़ोन बनाकर invc.top में रखता है (सब फ़ोन वही देखें); न हो तो महँगे गिने-जाने वाले सामान से। */
SIV.TOPN=10;
SIV.pool=function(R){return (R||[]).filter(r=>r.abc==="A"&&r.stock!=null&&!r.dead).sort((a,b)=>b.amt-a.amt).slice(0,80).map(r=>r.id)};
SIV.pick=function(ids,d,k){ids=(ids||[]).filter((x,i,a)=>x&&a.indexOf(x)===i);k=k||SIV.TOPN;if(ids.length<=k)return ids.slice();
  const day=Math.floor(Date.parse((d||T())+"T00:00:00Z")/864e5),st=((day*k)%ids.length+ids.length)%ids.length,o=[];
  for(let i=0;i<k;i++)o.push(ids[(st+i)%ids.length]);return o};
SIV.fallPool=()=>SIV.items().filter(i=>i.track).sort((a,b)=>n(b.sale)-n(a.sale)).slice(0,40).map(i=>i.id);
SIV.top=function(D){D=D||CN.D;const t=D&&D.top;return t&&t.ids&&t.ids.length?t.ids.filter(IT):SIV.pick(SIV.fallPool(),T())};
SIV.topDone=function(D){D=D||CN.D;const L=D.log||[];return SIV.top(D).map(id=>({id,c:L.filter(e=>e.id===id).sort((a,b)=>b.ts-a.ts)[0]||null}))};
SIV.saveTop=async function(R){if(!own()||(CN.D.top&&CN.D.top.ids&&CN.D.top.ids.length))return false;const P=SIV.pool(R),ids=SIV.pick(P.length>=3?P:SIV.fallPool(),T());if(!ids.length)return false;
  return cput({top:{ids,ts:Date.now(),by:"own"}},()=>{CN.D.top={ids,ts:Date.now(),by:"own"}})};
/* ---------- डेटा लाना ---------- */
let B={bills:null,ts:0,days:0},CN={d:"",D:{log:[],ap:{},no:{}},ts:0};
SIV.loadBills=async function(days,force){days=days||SIV.DAYS;if(!force&&B.bills&&B.days===days&&Date.now()-B.ts<5*60e3)return B.bills;const to=T(),from=dAdd(to,-(days-1));
  let L=[];try{if(window.SRR&&SRR.fetch)L=await SRR.fetch(from,to);else if(S.billsDate===to)L=S.dayBills||[]}catch(e){L=S.billsDate===to?(S.dayBills||[]):[]}
  B={bills:L,ts:Date.now(),days};return L};
const cref=()=>{try{return !S.demo&&S.db?S.db.doc("days/"+T()+"/meta/invc"):null}catch(e){return null}};
SIV.loadCnt=async function(force){const d=T();if(CN.d!==d)CN={d,D:{log:[],ap:{},no:{}},ts:0};if(!force&&Date.now()-CN.ts<30e3)return CN.D;const r=cref();if(!r)return CN.D;
  try{const g=await r.get();const x=g&&g.exists?g.data():{};CN.D={log:x.log||[],ap:x.ap||{},no:x.no||{},top:x.top||null};CN.ts=Date.now()}catch(e){}return CN.D};
const cput=async(obj,mem)=>{mem();const r=cref();if(!r)return true;try{await r.set(obj,{merge:true});return true}catch(e){toast("गिनती सेव नहीं हुई — नेट देखें, दोबारा दबाएँ");return false}};
/* गिनती सेव — मालिक = स्टॉक उसी समय पक्का; साथी = दर्ज, मालिक की मंज़ूरी से।
   24-12 दौर 2: ऐप का स्टॉक माइनस हो तो साथी की गिनती भी उसी समय लगती है (auto:1) — माइनस अपने-आप में ग़लत है, उसमें छिपाने को कुछ नहीं; पुराना अंक stockLog में रहता है */
SIV.count=async function(id,cnt,rk){const it=IT(id);if(!it||!(cnt>=0))return null;const app=it.track?STK(id):0,d=R2(cnt-app),O=own();
  const e={ts:Date.now(),id,nm:NM(it),cnt:R2(cnt),app:R2(app),d,rk:rk||"",by:S.uid||"",byName:typeof biller==="function"?biller():"",own:O?1:0};if(!O&&it.track&&app<-0.001)e.auto=1;
  const FV=window.firebase&&firebase.firestore&&firebase.firestore.FieldValue;
  const ok=await cput({log:FV?FV.arrayUnion(e):[e],ts:e.ts},()=>{CN.D.log=(CN.D.log||[]).concat([e])});if(!ok)return null;
  if(e.auto&&typeof adjStock==="function")await adjStock([[id,d]],"गिनती ("+(e.byName||"साथी")+") · पहले "+e.app);
  if(O&&d&&typeof adjStock==="function"){if(!it.track&&S.db&&!S.demo){try{await S.db.collection("items").doc(id).set({track:true},{merge:true});it.track=true}catch(x){}}await adjStock([[id,d]],"गिनती (इन्वेंट्री)"+(rk?" "+rk:""))}
  return e};
SIV.approve=async function(ts,yes){if(!own())return false;const e=(CN.D.log||[]).find(x=>x.ts===+ts);if(!e)return false;
  if(yes&&e.d&&typeof adjStock==="function")await adjStock([[e.id,n(e.d)]],"साथी की गिनती "+(e.byName||"")+(e.rk?" "+e.rk:""));
  const k=yes?"ap":"no";return cput({[k]:{[e.ts]:Date.now()}},()=>{CN.D[k]={...(CN.D[k]||{}),[e.ts]:Date.now()}})};
/* ---------- शीट ---------- */
const V={open:false,tab:"aud",rk:"",id:"",q:"",list:"",gap:"cost",rack:null,days:14,busy:false,sc:{}};/* sc = 📷 14-12: स्कैन से गिने (सेव से पहले, सिर्फ़ इस फोन की याद) */
SIV.isOpen=()=>V.open&&!!document.querySelector(".siv-sh");
/* 🧹 14-12 सफ़ाई 9 (विक्रम जी): "🚀 तेज़/धीमा" टैब-पट्टी से छिपा — तेज़ बिकने वाले "📅 आज" में (fastTopHTML), मरा/धीमा माल सिर्फ़ 💡 सलाह में;
   fastHTML मिटाया नहीं (V.tab "fast" आए तो "आज" खुले) · सफ़ाई 1: पुरानी स्टॉक-सूची यहीं "📋" चिप से */
const TABS=()=>own()?[["aud","🩺 ऑडिटर"],["aaj","📅 आज · तेज़"],["rack","🗄️ रैक"],["buy","🛒 मँगाना"],["xyz","🅧 XYZ"],["gap","🧹 कमी"],["slh","💡 सलाह"],["cnt","🔢 गिनती"]]:[["cnt","🔢 गिनती"]];
const FAST_TAB=()=>own()&&!window.SSL?"fast":"aaj";/* सलाह न हो (पुराना ऐप) तो पुराना टैब ही */
const fq=(v,u)=>v==null?"—":R2(v)+(u==="kg"?" कि.":"");
const cov=c=>c==null?"—":c>=999?"∞":c<1?"<1 दिन":Math.round(c)+" दिन";
const btn=(a,t,x)=>`<button type="button" class="chip" ${a}${x?' style="'+x+'"':""}>${t}</button>`;
function audHTML(){if(!B.bills)return `<p class="note">⏳ ${V.days} दिन के बिल पढ़ रहे हैं…</p>`;const R=SIV.rows(B.bills,V.days),G=SIV.gaps(),X=SIV.xyz(B.bills),S0=SIV.score(R,G,X);
  const C=SIV.cntRows(CN.D),wait=C.filter(c=>c.st==="wait"),cnLoss=C.filter(c=>c.st!=="no"&&c.d<0).reduce((a,c)=>a+c.amt,0);
  const A0=R.filter(r=>r.abc==="A"&&r.stock!=null&&r.cover!=null&&r.cover<3),dead=R.filter(r=>r.dead),dv=dead.reduce((a,r)=>a+r.val,0);
  const col=S0.n>=80?"var(--green,#16a34a)":S0.n>=60?"#d97706":"var(--red,#dc2626)";
  const todo=[[G.neg.length,`➖ ${G.neg.length} सामान का स्टॉक माइनस — गिनती करें`,"gap","neg"],[A0.length,`🅰️ ${A0.length} तेज़ बिकने वाले 3 दिन में ख़त्म`,"buy"],
    [wait.length,`🔢 ${wait.length} साथी-गिनती आपकी मंज़ूरी में`,"cnt"],(()=>{const t=SIV.topDone(),k=t.filter(x=>!x.c).length;return [k,`🔟 आज के ${t.length} बड़े सामान में ${k} की गिनती बाकी`,"cnt"]})(),[cnLoss<0?1:0,`📉 आज की गिनती में कमी ${RS(-cnLoss)}`,"cnt"],
    [X.share>=3?1:0,`🅧 बिक्री का ${X.share}% XYZ में (${X.nb} बार) — नाम सामान बनाएँ`,"xyz"],[G.cost.length,`💰 ${G.cost.length} सामान पर खरीद भाव नहीं — मुनाफ़ा अधूरा`,"gap","cost"],
    [dead.length,`🪦 ${dead.length} सामान ${SIV.DEAD>V.days?V.days:SIV.DEAD}+ दिन से नहीं बिका — ${RS(dv)} अटका`,window.SSL?"slh":"fast"]].filter(x=>x[0]);
  return `<div class="siv-score"><div class="siv-ring" style="--p:${S0.n};--c:${col}"><b>${S0.n}</b><small>/100</small></div><div><h4>इन्वेंट्री की सेहत</h4>
    ${S0.parts.map(p=>`<div class="siv-pt"><span>${E(p.t)}</span><i style="--f:${Math.round(p.f*100)}%"></i><b>${p.p}/${p.w}</b></div>`).join("")}</div></div>
  <h4 class="siv-h">⚠ आज ज़रूरी</h4>${todo.length?todo.map(x=>`<button type="button" class="siv-todo" data-sivt="${x[2]}"${x[3]?` data-sivg="${x[3]}"`:""}>${E(x[1])} ›</button>`).join(""):`<p class="note">✅ सब ठीक — कोई ज़रूरी बात नहीं</p>`}
  <div class="siv-kpi"><div><small>स्टॉक (खरीद भाव)</small><b>${RS(R.reduce((a,r)=>a+r.val,0))}</b></div><div><small>स्टॉक (बिक्री भाव)</small><b>${RS(R.reduce((a,r)=>a+r.valS,0))}</b></div>
    <div><small>${V.days} दिन की बिक्री</small><b>${RS(R.reduce((a,r)=>a+r.amt,0)+X.amt)}</b></div><div><small>सामान (चालू)</small><b>${R.length}</b></div></div>`}
function fastTopHTML(){if(!own()||!B.bills)return "";const R=SIV.rows(B.bills,V.days),F=R.filter(r=>r.q>0).sort((a,b)=>b.amt-a.amt);if(!F.length)return "";
  return `<details class="siv-top siv-fast" open><summary>🚀 सबसे तेज़ बिकने वाले (${V.days} दिन)</summary><div class="siv-w"><table class="siv-t"><thead><tr><th>सामान</th><th></th><th>बिका</th><th>₹</th><th>बचा</th></tr></thead><tbody>${F.slice(0,15).map(r=>`<tr data-sive="${E(r.id)}"><th>${E(r.nm)}</th><td><em class="siv-abc ${r.abc}">${r.abc}</em></td><td>${fq(r.q,r.unit)}</td><td>${RS(r.amt)}</td><td>${fq(r.stock,r.unit)}</td></tr>`).join("")}</tbody></table></div>
  <div class="siv-row">${[7,14,30].map(d=>btn(`data-sivd="${d}" aria-pressed="${V.days===d}"`,d+" दिन")).join("")}${window.SSL?btn('data-sivtab="slh"',"🪦 मरा / धीमा माल → 💡 सलाह"):""}</div></details>`}
function aajHTML(){const ft=fastTopHTML();if(!window.SNT)return ft+`<p class="note">आज का हिसाब नहीं मिला</p>`;const x=SNT.calc();if(!x.hasLog)return ft+`<p class="note">⏳ आज का स्टॉक-लॉग पढ़ रहे हैं…</p>`;
  return ft+`<p class="note">सुबह = अभी − आज आया − बिल से घटा − बाकी बदलाव · ${x.ok} बिल</p>${x.bad.length?`<div class="warn siv-bad">⚠ ${x.bad.slice(0,8).map(b=>E(b.name)+" — "+E(b.why)).join("<br>")}</div>`:`<p class="note">✅ जितना बिका उतना ही स्टॉक घटा</p>`}
  <div class="siv-w"><table class="siv-t"><thead><tr><th>सामान</th><th>सुबह</th><th>आया</th><th>बिका</th><th>अभी</th></tr></thead><tbody>${x.stock.slice(0,80).map(r=>`<tr${r.now<0?' class="siv-neg"':""}><th>${E(r.name)}</th><td>${R2(r.morning)}</td><td>${r.in?"+"+R2(r.in):"—"}</td><td>${r.sold?"−"+R2(r.sold):"—"}</td><td><b>${R2(r.now)}</b></td></tr>`).join("")}</tbody></table></div>`}
function rackHTML(){if(!B.bills)return `<p class="note">⏳ पढ़ रहे हैं…</p>`;const K=SIV.racks(SIV.rows(B.bills,V.days));
  if(V.rack!=null){const o=K.find(k=>k.rn===V.rack)||{L:[]},L=[...o.L].sort((a,b)=>(a.rk||"").localeCompare(b.rk||"",void 0,{numeric:true}));
    return `<div class="siv-row">${btn('data-sivrk=""',"‹ सब रैक")}${V.rack?btn(`data-sivcr="${V.rack}"`,"🔢 यह रैक गिनें")+btn("data-sivrx","↔ ट्रांसफ़र / नक्शा"):""}</div>
    <h4 class="siv-h">${V.rack?"🗄️ रैक "+V.rack:"📍 जगह तय नहीं"} · ${L.length} सामान · ${RS(o.val)}</h4>
    <div class="siv-w"><table class="siv-t"><thead><tr><th>सामान</th><th>खाना</th><th>स्टॉक</th><th>${V.days} दिन बिका</th><th>चलेगा</th></tr></thead><tbody>${L.map(r=>`<tr${r.stock!=null&&r.stock<0?' class="siv-neg"':r.need?' class="siv-low"':""} data-sive="${E(r.id)}"><th>${E(r.nm)}</th><td>${E(r.rk||"—")}</td><td>${fq(r.stock,r.unit)}</td><td>${fq(r.q,r.unit)}</td><td>${cov(r.cover)}</td></tr>`).join("")}</tbody></table></div>`}
  return `<p class="note">रैक दबाएँ = उसका हर सामान · लाल = माइनस, पीला = मँगाना</p><div class="siv-rg">${K.map(k=>`<button type="button" class="siv-rc" data-sivrk="${k.rn}"><b>${k.rn?"रैक "+k.rn:"📍 बिना जगह"}</b>
    <span>${k.items} सामान · ${R2(k.pcs)} पीस</span><span>${RS(k.val)}</span><span>${k.neg?`<em class="r">➖${k.neg}</em>`:""}${k.out?`<em>0:${k.out}</em>`:""}${k.low?`<em class="y">🛒${k.low}</em>`:""}</span></button>`).join("")}</div>
    <div class="siv-row">${btn("data-sivrx","🗄️ रैक का नक्शा · ↔ ट्रांसफ़र · रैक जोड़ें")}</div>`}
function buyHTML(){if(!B.bills)return `<p class="note">⏳ पढ़ रहे हैं…</p>`;const L=SIV.rows(B.bills,V.days).filter(r=>r.need>0).sort((a,b)=>(a.abc<b.abc?-1:a.abc>b.abc?1:0)||(a.cover==null?99:a.cover)-(b.cover==null?99:b.cover));
  return `<p class="note">${V.days} दिन की बिक्री से: ${SIV.COVER} दिन से कम चलेगा या न्यूनतम से कम → ${SIV.DAYS} दिन का माल। A = सबसे ज़रूरी।</p>
  <div class="siv-row">${btn("data-sivsod","🏪 दुकान-वार ऑर्डर (WhatsApp)")}${btn("data-sivcp","📋 सूची कॉपी")}${BAGOK()?btn("data-sivbago","🏭 माँग-थैला खोलें"):""}</div>
  ${BAGOK()?`<p class="note">🛍 = उस सामान को माँग-थैले में डालें — थैला ही एक माँग-सूची (🏭 कंपनी / माँग में सप्लायर-पर्ची)।</p>`:""}
  ${L.length?`<div class="siv-w"><table class="siv-t"><thead><tr><th>सामान</th><th></th><th>अभी</th><th>रोज़</th><th>चलेगा</th><th>मँगाएँ</th>${BAGOK()?"<th></th>":""}</tr></thead><tbody>${L.map(r=>`<tr data-sive="${E(r.id)}"><th>${E(r.nm)}<small>${E(r.rk||"")}</small></th><td><em class="siv-abc ${r.abc}">${r.abc}</em></td><td>${fq(r.stock,r.unit)}</td><td>${R2(r.daily)}</td><td>${cov(r.cover)}</td><td><b>${r.need}</b></td>${BAGOK()?`<td>${btn(`data-sivbag="${E(r.id)}" data-q="${r.need}"`,"🛍 थैले में")}</td>`:""}</tr>`).join("")}</tbody></table></div>`:`<p class="note">✅ अभी कुछ मँगाना नहीं है</p>`}`}
/* 🧹 14-12 सफ़ाई 8: मँगाना → माँग-थैला (SDM) — कोई नई पढ़ाई नहीं, वही थैले की लिखाई जो 💡 सलाह/📋 सामान-पत्री करते हैं */
const BAGOK=()=>!!(window.SDM&&SDM.bagAdd);
function fastHTML(){if(!B.bills)return `<p class="note">⏳ पढ़ रहे हैं…</p>`;const R=SIV.rows(B.bills,V.days),F=R.filter(r=>r.q>0).sort((a,b)=>b.amt-a.amt),D=R.filter(r=>r.dead).sort((a,b)=>b.val-a.val);
  const ca=k=>R.filter(r=>r.abc===k&&r.q>0).length;
  return `<div class="siv-kpi"><div><small>🅰️ 80% बिक्री</small><b>${ca("A")} सामान</b></div><div><small>🅱️ अगली 15%</small><b>${ca("B")}</b></div><div><small>🅲 बाकी बिकने वाले</small><b>${ca("C")}</b></div><div><small>🪦 नहीं बिके</small><b>${D.length}</b></div></div>
  <h4 class="siv-h">🚀 सबसे तेज़ (${V.days} दिन)</h4><div class="siv-w"><table class="siv-t"><thead><tr><th>सामान</th><th></th><th>बिका</th><th>₹</th><th>बचा</th></tr></thead><tbody>${F.slice(0,20).map(r=>`<tr data-sive="${E(r.id)}"><th>${E(r.nm)}</th><td><em class="siv-abc ${r.abc}">${r.abc}</em></td><td>${fq(r.q,r.unit)}</td><td>${RS(r.amt)}</td><td>${fq(r.stock,r.unit)}</td></tr>`).join("")}</tbody></table></div>
  <h4 class="siv-h">🪦 मरा माल — ${V.days} दिन में एक भी नहीं बिका · ${RS(D.reduce((a,r)=>a+r.val,0))} अटका</h4>${D.length?`<div class="siv-w"><table class="siv-t"><thead><tr><th>सामान</th><th>खाना</th><th>पड़ा</th><th>₹</th></tr></thead><tbody>${D.slice(0,40).map(r=>`<tr data-sive="${E(r.id)}"><th>${E(r.nm)}</th><td>${E(r.rk||"—")}</td><td>${fq(r.stock,r.unit)}</td><td>${RS(r.val)}</td></tr>`).join("")}</tbody></table></div>`:`<p class="note">✅ कोई नहीं</p>`}
  <div class="siv-row">${[7,14,30].map(d=>btn(`data-sivd="${d}" aria-pressed="${V.days===d}"`,d+" दिन")).join("")}</div>`}
function xyzHTML(){if(!B.bills)return `<p class="note">⏳ पढ़ रहे हैं…</p>`;const X=SIV.xyz(B.bills);let L=X.names;
  if(window.SXY&&SXY.list){const M={};SXY.list(true).forEach(x=>M[x.n.toUpperCase()]=x);L=L.map(x=>({...x,k:(M[x.n]||{}).k}));
    if(!L.length)L=SXY.list(true).map(x=>({n:x.n,c:x.c,r:x.r,k:x.k}))}
  return `<div class="siv-kpi"><div><small>${V.days} दिन XYZ</small><b>${RS(X.amt)}</b></div><div><small>कुल बिक्री में</small><b class="${X.share>=3?"r":""}">${X.share}%</b></div><div><small>कितनी बार</small><b>${X.nb}</b></div></div>
  <p class="note">लक्ष्य: XYZ 1% से कम। बार-बार वाले नाम को "➕ सामान" बनाएँ — फिर उसका खरीद भाव, स्टॉक, रैक सब ऐप में।</p>
  ${L.length?`<div class="siv-w"><table class="siv-t"><thead><tr><th>XYZ में लिखा नाम</th><th>बार</th><th>₹</th><th></th></tr></thead><tbody>${L.slice(0,60).map(x=>`<tr><th>${E(x.n)}</th><td>${x.c}</td><td>${RS(x.r)}</td><td>${btn(`data-sivnew="${E(x.n)}"`,"➕ सामान")}</td></tr>`).join("")}</tbody></table></div>`:`<p class="note">✅ XYZ में कोई नाम नहीं</p>`}`}
function negHTML(L){const W=L.map(it=>({it,s:STK(it.id),w:SIV.negWhy(it)||{}})).sort((a,c)=>a.s-c.s),K={link:0,nobuy:0,more:0};W.forEach(x=>{if(K[x.w.k]!=null)K[x.w.k]++});
  return `<p class="note">➖ जड़: 🔗 जुड़वाँ नाम में ${K.link} · 📦 खरीद नहीं चढ़ी ${K.nobuy} · 🔢 ज़्यादा बिका ${K.more}। स्टॉक अपने-आप नहीं बदलता — "🔢 गिनें" से आप खुद गिनती डालें।</p>
  <div class="siv-w"><table class="siv-t siv-negt"><thead><tr><th>सामान</th><th>अभी</th><th>20 दिन आया</th><th>जड़</th><th></th></tr></thead><tbody>${W.slice(0,150).map(x=>`<tr class="siv-neg" data-negk="${E(x.w.k||"")}"><th>${E(NM(x.it))}<small>${E(CANON(x.it.rack)||"")}</small></th><td>${R2(x.s)}</td><td>${R2(x.w.b||0)}</td><td class="siv-why">${E(x.w.t||"")}</td><td>${btn(`data-sivcnt="${E(x.it.id)}"`,"🔢 गिनें")}${x.w.sib?btn(`data-sive="${E(x.w.sib)}"`,"🔗 जुड़वाँ"):""}</td></tr>`).join("")}</tbody></table></div>${W.length>150?`<p class="note">+${W.length-150} और</p>`:""}`}
function gapHTML(){const G=SIV.gaps(),L=G[V.gap]||[];if(V.gap==="neg"&&L.length&&own())return `<div class="siv-row siv-wrap">${SIV.GAP.map(([k,t])=>btn(`data-sivg="${k}" aria-pressed="${V.gap===k}"`,`${E(t)} <b>${G[k].length}</b>`)).join("")}</div>`+negHTML(L);
  return `<div class="siv-row siv-wrap">${SIV.GAP.map(([k,t])=>btn(`data-sivg="${k}" aria-pressed="${V.gap===k}"`,`${E(t)} <b>${G[k].length}</b>`)).join("")}</div>
  <p class="note">पंक्ति दबाएँ = ✏️ वहीं ठीक करें (MRP · बिक्री · खरीद · रैक)</p>
  ${L.length?`<div class="siv-w"><table class="siv-t"><thead><tr><th>सामान</th><th>खाना</th><th>खरीद</th><th>बिक्री</th><th>MRP</th><th>स्टॉक</th></tr></thead><tbody>${L.slice(0,150).map(it=>`<tr data-sive="${E(it.id)}"><th>${E(NM(it))}</th><td>${E(CANON(it.rack)||"—")}</td><td>${n(it.cost)?R2(it.cost):"—"}</td><td>${n(it.sale)?R2(it.sale):"—"}</td><td>${n(it.mrp)?R2(it.mrp):"—"}</td><td>${it.track?R2(STK(it.id)):"—"}</td></tr>`).join("")}</tbody></table></div>${L.length>150?`<p class="note">+${L.length-150} और</p>`:""}`:`<p class="note">✅ इसमें कोई नहीं</p>`}`}
function cntHTML(){const O=own(),it=V.id?IT(V.id):null,q=V.q.trim().toLowerCase();
  let R=q.length>=2?SIV.items().filter(i=>((i.name||"")+" "+(i.short||"")+" "+(i.hi||"")+" "+(i.code||"")+" "+(i.bc||"")).toLowerCase().includes(q)).slice(0,8):[];if(window.SKO)R=SKO.or(R,q,SIV.real,8);
  const camOn=document.documentElement.classList.contains("camon");
  let h=`<p class="note">${O?"आपकी गिनती = स्टॉक उसी समय पक्का।":"गिनकर लिखें — ऐप का स्टॉक नहीं दिखेगा (अंधी गिनती), फ़र्क मालिक देखेंगे।"} खाने का स्टिकर स्कैन = उस खाने में गिनती।</p>
  <div class="siv-row">${btn("data-sivcam",camOn?"📷 कैमरा बंद":"📷 स्कैन करें")}${V.rk?`<span class="chip siv-rk">📍 खाना ${E(V.rk)} ${btn("data-sivrk0","✕","padding:0 6px")}</span>`:""}</div>
  ${topHTML()}
  <label class="fld">सामान खोजें / बारकोड<input class="inp" id="sivQ" value="${E(V.q)}" placeholder="नाम / कोड / बारकोड" autocomplete="off"></label>
  ${R.length?`<div class="siv-res">${R.map(i=>btn(`data-sivi="${E(i.id)}"`,E(NM(i))+(i.rack?` <small>📍${E(CANON(i.rack))}</small>`:""))).join("")}</div>`:""}`;
  if(it){const rk=CANON(it.rack);h+=`<div class="siv-card"><b>${E(NM(it))}</b><span class="note">📍 ऐप में: ${E(rk||"जगह नहीं")}${V.rk&&rk&&V.rk!==rk?` · गिन रहे: ${E(V.rk)} ${btn(`data-sivmv="${E(it.id)}"`,"↔ यहाँ भेजें")}`:""}${O?` · ऐप का स्टॉक: <b>${it.track?R2(STK(it.id)):"गिना नहीं जाता"}</b>`:""}</span>
    ${V.sc[it.id]?`<span class="note">📷 स्कैन से गिने: <b>${R2(V.sc[it.id])}</b> · हर स्कैन +1</span>`:""}
    <div class="siv-row"><input class="inp" id="sivN" inputmode="decimal" value="${V.sc[it.id]!=null?R2(V.sc[it.id]):""}" placeholder="${it.unit==="kg"?"कितने किलो मिले":"कितने मिले (पीस)"}" aria-label="कितने मिले"><button type="button" class="big" data-sivsave>✓ सेव</button></div>${window.SMP?SMP.btn(it,"#sivN"):""}</div>`}
  h+=`<details class="siv-list"${V.list?" open":""}><summary>🗄️ पूरा रैक/खाना एक साथ गिनें</summary><div class="siv-row"><input class="inp" id="sivL" value="${E(V.list)}" placeholder="जैसे 7 या 7-3" style="max-width:120px">${btn("data-sivlg","खोलें")}</div>${listHTML()}</details>`;
  const C=SIV.cntRows(CN.D).filter(c=>O||c.by===(S.uid||""));
  if(O){const on=(S.settings||{}).sawal!==false;h+=`<div class="siv-row"><span class="note" style="align-self:center;flex:1">❓ साथी से ख़ाली समय में "यह कितने हैं?" पूछें (दिन में ${SIV.ASK.n} तक, भीड़ में नहीं)</span>${btn(`data-sivsw="1" aria-pressed="${on}"`,"चालू")}${btn(`data-sivsw="0" aria-pressed="${!on}"`,"बंद")}</div>`}
  h+=`<h4 class="siv-h">🕘 आज की गिनती (${C.length})</h4>${C.length?`<div class="siv-w"><table class="siv-t"><thead><tr><th>सामान</th><th>मिला</th>${O?"<th>ऐप</th><th>फ़र्क</th><th>₹</th><th></th>":"<th>खाना</th>"}</tr></thead><tbody>${C.slice(0,60).map(c=>`<tr class="${c.d<0&&O?"siv-neg":""}"><th>${E(c.nm)}<small>${E(c.byName||"")}${c.rk?" · "+E(c.rk):""}</small></th><td>${R2(c.cnt)}</td>${O?`<td>${R2(c.app)}</td><td><b>${c.d>0?"+":""}${R2(c.d)}</b></td><td>${c.amt?RS(c.amt):"—"}</td><td>${c.st==="wait"?btn(`data-sivap="${c.ts}"`,"✓ मानें")+btn(`data-sivno="${c.ts}"`,"✕"):c.st==="ok"?"✅":"✕"}</td>`:`<td>${E(c.rk||"—")}</td>`}</tr>`).join("")}</tbody></table></div>`:`<p class="note">आज अभी कोई गिनती नहीं</p>`}`;
  return h}
function topHTML(){const t=SIV.topDone();if(!t.length)return "";const k=t.filter(x=>x.c).length;
  return `<details class="siv-top"${k<t.length?" open":""}><summary>🔟 आज के ${t.length} बड़े सामान — ${k}/${t.length} गिने</summary><p class="note">रोज़ अलग 10 (सबसे ज़्यादा बिकने वाले) — टैप करें, गिनकर लिखें।</p><div class="siv-res">${t.map(x=>{const i=IT(x.id);return i?btn(`data-sivi="${E(x.id)}"`,(x.c?"✅ ":"⬜ ")+E(NM(i))+(i.rack?` <small>📍${E(CANON(i.rack))}</small>`:"")):""}).join("")}</div></details>`}
function listHTML(){if(!V.list)return "";const code=CANON(V.list);let L=window.SRK&&SRK.of?SRK.of(code):[];L=L.filter(SIV.real);if(!L.length)return `<p class="note">${E(code)} में कोई सामान नहीं मिला</p>`;
  return `<div class="siv-w"><table class="siv-t"><tbody>${L.map(i=>`<tr><th>${E(NM(i))}<small>📍${E(CANON(i.rack))}${own()&&i.track?" · ऐप "+R2(STK(i.id)):""}</small></th><td><input class="inp siv-li" inputmode="decimal" data-sivli="${E(i.id)}" placeholder="गिनती" aria-label="${E(NM(i))} कितने"></td></tr>`).join("")}</tbody></table></div><button type="button" class="big" data-sivlsave>✓ सब सेव (${L.length})</button>`}
function draw(){const sh=document.getElementById("sheet");if(!sh)return;if(V.tab==="fast")V.tab=FAST_TAB();const T0=TABS();if(!T0.some(t=>t[0]===V.tab)&&!(V.tab==="fast"&&own()))V.tab=T0[0][0];
  let hasStk=false;try{hasStk=typeof tabsList==="function"&&tabsList().some(t=>t[0]==="stock")}catch(e){}
  const oldB=hasStk?`<button type="button" class="chip siv-old" data-sivold>📋 पुरानी स्टॉक-सूची</button>`:"";
  const body={aud:audHTML,aaj:aajHTML,rack:rackHTML,buy:buyHTML,fast:fastHTML,xyz:xyzHTML,gap:gapHTML,slh:()=>window.SSL?SSL.html():"",cnt:cntHTML}[V.tab]();
  sh.innerHTML=`<div class="scrim" data-close><div class="sheet px siv-sh" role="dialog" aria-label="इन्वेंट्री-केंद्र"${V.tab==="cnt"?" data-camscan":""}><div class="grab"></div>
  <div class="sh-head"><div><h3>📦 इन्वेंट्री-केंद्र</h3><span class="note">${own()?"ऑडिटर · रैक · मँगाना · गिनती":"स्कैन करके गिनती डालें"}</span></div><button class="x" data-close aria-label="बंद करें">✕</button></div>
  ${T0.length>1?`<div class="siv-tabs" role="tablist">${T0.map(([k,t])=>`<button type="button" role="tab" class="chip" data-sivtab="${k}" aria-selected="${V.tab===k}" aria-pressed="${V.tab===k}">${t}</button>`).join("")}${oldB}</div>`:oldB?`<div class="siv-tabs">${oldB}</div>`:""}
  <div class="siv-body">${body}</div></div></div>`;V.open=true}
SIV.open=async function(tab){if(typeof S==="undefined")return;V.open=true;V.tab=tab||(own()?"aud":"cnt");V.rack=null;V.sc={};/* 14-12: हर बार नई स्कैन-गिनती */draw();
  const jobs=[SIV.loadCnt(true)];if(own()){jobs.push(SIV.loadBills(V.days));if(window.SNT&&SNT.load)jobs.push(SNT.load())}
  try{await Promise.all(jobs)}catch(e){}if(own()&&B.bills){try{await SIV.saveTop(SIV.rows(B.bills,V.days))}catch(e){}}if(SIV.isOpen())draw()};
SIV.close=()=>{V.open=false};
SIV.redraw=()=>{if(SIV.isOpen())draw()};/* 💡 14-12: सलाह-टैब (se-salah.js) डेटा आने पर */
/* 📷 स्कैन (index.html handleScan → SIV.scan) — सिर्फ़ गिनती टैब खुला हो तब */
SIV.scan=function(code){if(!SIV.isOpen()||V.tab!=="cnt")return false;const c=String(code||"").trim().toUpperCase();
  const m=/^R?(\d{1,2}[-–]\d{1,2})$/.exec(c);if(m&&window.SRK){const p=SRK.parse(m[1]);if(p&&p.info){if(V.rk!==p.code)V.sc={};/* 14-12: नया खाना = नई स्कैन-गिनती */V.rk=p.code;if(typeof beep==="function")beep(true);draw();return true}}
  let it=typeof findByCode==="function"?findByCode(code):null,add=1;if(it&&it.packOf&&IT(it.packOf)){add=n(it.perPack)>0?n(it.perPack):1;toast("📦 पैकेट का बारकोड = "+add+" पीस "+NM(IT(it.packOf)));it=IT(it.packOf)}
  if(typeof beep==="function")beep(!!it);if(!it){toast("यह बारकोड किसी सामान पर नहीं — नाम से खोजें");return true}
  /* 📷 14-12 (विक्रम जी, भाग B4): गिनती में हर स्कैन = +1 (कैमरा 1.5 s में वही कोड दोबारा नहीं गिनता) — खाने में संख्या अपने-आप बढ़े,
     साथी चाहे तो खुद बदल दे; ✓ सेव से ही दर्ज (पहले की तरह)। दूसरा सामान स्कैन करो तो पहले वाले की स्कैन-गिनती याद रहती है। */
  const x0=document.getElementById("sivN"),typed=V.id===it.id&&x0&&String(x0.value).trim()!==""&&n(x0.value)>=0?n(x0.value):null;
  V.sc[it.id]=R2((typed!=null?typed:(V.sc[it.id]||0))+add);
  V.id=it.id;V.q="";draw();const x=document.getElementById("sivN");if(x){x.value=V.sc[it.id];setTimeout(()=>{try{x.focus();x.select()}catch(_){}},60)}
  if(add===1)toast("✓ "+NM(it)+" · स्कैन से गिने: "+V.sc[it.id]+" — ✓ सेव दबाएँ");return true};
async function saveOne(){const x=document.getElementById("sivN"),v=x?String(x.value).trim():"";if(v===""||!(n(v)>=0)){toast("कितने मिले — गिनकर लिखें (0 भी चलेगा)");return}
  if(V.busy)return;V.busy=true;try{const e=await SIV.count(V.id,n(v),V.rk);if(e){delete V.sc[V.id];toast(own()?(e.d?"✓ स्टॉक "+(e.d>0?"+":"")+e.d+" पक्का":"✓ गिनती बराबर"):"✓ गिनती दर्ज — मालिक देखेंगे");V.id="";draw()}}finally{V.busy=false}}
async function saveList(){const L=[...document.querySelectorAll("[data-sivli]")].filter(i=>String(i.value).trim()!==""&&n(i.value)>=0);if(!L.length){toast("कम से कम एक गिनती लिखें");return}
  if(V.busy)return;V.busy=true;let k=0;try{for(const i of L){if(await SIV.count(i.dataset.sivli,n(i.value),CANON(V.list)))k++}}finally{V.busy=false}toast("✓ "+k+" सामान की गिनती सेव");draw()}
document.addEventListener("input",e=>{const t=e.target;if(!t.closest||!t.closest(".siv-sh"))return;
  if(t.id==="sivQ"){V.q=t.value;const p=t.selectionStart;const it=t.value.length>=6&&/^\d+$/.test(t.value)&&typeof findByCode==="function"?findByCode(t.value):null;if(it){SIV.scan(t.value);return}draw();const x=document.getElementById("sivQ");if(x){x.focus();try{x.setSelectionRange(p,p)}catch(_){}}}
  if(t.id==="sivL")V.list=t.value});
document.addEventListener("keydown",e=>{const t=e.target;if(e.key!=="Enter"||!t.closest||!t.closest(".siv-sh"))return;if(t.id==="sivN"){e.preventDefault();saveOne()}if(t.id==="sivL"){e.preventDefault();V.list=t.value;draw()}});
document.addEventListener("click",async e=>{const t=e.target;if(!t.closest||!t.closest(".siv-sh"))return;let b;const g=s=>(b=t.closest(s));
  if(t.matches("[data-close]")){V.open=false;if(typeof closeSheet==="function")closeSheet();return}
  if(g("[data-sivbag]")){if(!BAGOK())return;b.disabled=true;const r=await SDM.bagAdd(b.dataset.sivbag,n(b.dataset.q));b.textContent=r?"✓ थैले में":"दोबारा दबाएँ";if(!r)b.disabled=false;return}
  if(g("[data-sivbago]")){V.open=false;if(typeof closeSheet==="function")closeSheet();if(window.SDM&&SDM.open)SDM.open("bag");return}
  if(g("[data-sivold]")){V.open=false;if(typeof closeSheet==="function")closeSheet();try{S.tab="stock";showTab()}catch(x){}return}
  if(g("[data-sivsw]")){if(own()){const v=b.dataset.sivsw==="1";S.settings={...(S.settings||{}),sawal:v};saveSetting({sawal:v});draw()}return}
  if(g("[data-sivtab]")){V.tab=b.dataset.sivtab;V.rack=null;draw();return}
  if(g("[data-sivt]")){V.tab=b.dataset.sivt;if(b.dataset.sivg)V.gap=b.dataset.sivg;draw();return}
  if(g("[data-sivg]")){V.gap=b.dataset.sivg;draw();return}
  if(g("[data-sivrk]")){V.rack=b.dataset.sivrk===""?null:+b.dataset.sivrk;draw();return}
  if(g("[data-sivcr]")){V.tab="cnt";V.list=b.dataset.sivcr;draw();return}
  if(g("[data-sivrx]")){V.open=false;if(typeof closeSheet==="function")closeSheet();if(window.SRX)SRX.open("",{tab:"rack"});return}
  if(g("[data-sivmv]")){const id=b.dataset.sivmv;V.open=false;if(typeof closeSheet==="function")closeSheet();if(window.SRX)SRX.open(id);return}
  if(g("[data-sivd]")){V.days=+b.dataset.sivd;draw();await SIV.loadBills(V.days);if(SIV.isOpen())draw();return}
  if(g("[data-sivsod]")){V.open=false;if(typeof closeSheet==="function")closeSheet();if(window.SOD&&SOD.open)SOD.open();return}
  if(g("[data-sivcp]")){const L=SIV.rows(B.bills||[],V.days).filter(r=>r.need>0);const s="🛒 मँगाना है ("+T()+")\n"+L.map((r,i)=>(i+1)+". "+r.nm+" — "+r.need).join("\n");
    try{await navigator.clipboard.writeText(s);toast("✓ सूची कॉपी")}catch(x){toast("कॉपी नहीं हुई")}return}
  if(g("[data-sivnew]")){if(!own()||!window.SR||!SR.newItemSheet)return;V.open=false;if(typeof closeSheet==="function")closeSheet();SR.newItemSheet(b.dataset.sivnew);return}
  if(g("[data-sivcnt]")){V.tab="cnt";V.id=b.dataset.sivcnt;V.q="";draw();setTimeout(()=>{const x=document.getElementById("sivN");if(x)x.focus()},60);return}
  if(g("[data-sive]")){if(V.tab==="cnt")return;const it=IT(b.dataset.sive);if(it&&own()&&window.SPC&&SPC.editPop){V.open=false;SPC.editPop(it)}return}
  if(g("[data-sivcam]")){try{if(document.documentElement.classList.contains("camon")){if(typeof camOff==="function")await camOff(true)}else if(typeof camOn==="function")await camOn()}catch(x){}draw();return}
  if(g("[data-sivrk0]")){V.rk="";V.sc={};draw();return}
  if(g("[data-sivi]")){V.id=b.dataset.sivi;V.q="";draw();setTimeout(()=>{const x=document.getElementById("sivN");if(x)x.focus()},60);return}
  if(g("[data-sivsave]")){saveOne();return}
  if(g("[data-sivlg]")){const x=document.getElementById("sivL");V.list=x?x.value:V.list;draw();return}
  if(g("[data-sivlsave]")){saveList();return}
  if(g("[data-sivap]")||g("[data-sivno]")){const yes=!!b.dataset.sivap;await SIV.approve(yes?b.dataset.sivap:b.dataset.sivno,yes);toast(yes?"✓ स्टॉक ठीक किया":"✕ नहीं माना");draw();return}});
const css=document.createElement("style");css.textContent=`.siv-sh .siv-tabs{display:flex;gap:6px;overflow-x:auto;padding:2px 0 8px;scrollbar-width:none}.siv-sh .siv-tabs .chip{flex:0 0 auto;min-height:38px}
.siv-sh .siv-tabs .chip[aria-selected="true"],.siv-sh .chip[aria-pressed="true"]{background:var(--brand,#1e40af);color:#fff;border-color:var(--brand,#1e40af)}
.siv-score{display:flex;gap:14px;align-items:center;margin:6px 0 10px}.siv-score h4{margin:0 0 4px}.siv-score>div:last-child{flex:1;min-width:0}
.siv-ring{flex:0 0 92px;height:92px;border-radius:50%;display:grid;place-content:center;text-align:center;background:conic-gradient(var(--c) calc(var(--p)*1%),var(--line,#e5e7eb) 0);position:relative}
.siv-ring::before{content:"";position:absolute;inset:10px;border-radius:50%;background:var(--card,#fff)}.siv-ring b,.siv-ring small{position:relative;line-height:1}.siv-ring b{font-size:28px}.siv-ring small{font-size:11px;opacity:.75}
.siv-pt{display:grid;grid-template-columns:1fr 60px 38px;gap:6px;align-items:center;font-size:12px;margin:2px 0}.siv-pt i{height:6px;border-radius:3px;background:linear-gradient(90deg,var(--brand,#1e40af) var(--f),var(--line,#e5e7eb) 0)}.siv-pt b{text-align:right}
.siv-h{margin:12px 0 6px;font-size:15px}.siv-todo{display:block;width:100%;text-align:left;min-height:42px;padding:8px 10px;margin:0 0 6px;border-radius:10px;border:1px solid var(--line,#e5e7eb);border-left:4px solid var(--red,#dc2626);background:var(--card,#fff);color:inherit;font:inherit;font-size:14px}
.siv-kpi{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;margin:10px 0}.siv-kpi>div{border:1px solid var(--line,#e5e7eb);border-radius:10px;padding:8px}.siv-kpi small{display:block;font-size:12px;opacity:.8}.siv-kpi b{font-size:18px}.siv-kpi b.r{color:var(--red,#dc2626)}
.siv-w{overflow-x:auto;margin:6px 0}.siv-t{border-collapse:collapse;width:100%;font-size:13px}.siv-t th,.siv-t td{padding:6px;border-bottom:1px solid var(--line,#e5e7eb);text-align:center;white-space:nowrap}.siv-t tbody th{text-align:left;font-weight:600;white-space:normal}.siv-t small{display:block;font-size:11px;opacity:.75;font-weight:400}
.siv-t tr[data-sive]{cursor:pointer}.siv-negt .siv-why{color:var(--text,inherit);font-size:13px;white-space:normal;min-width:160px}.siv-negt td .chip{white-space:nowrap;margin:2px}.siv-neg th,.siv-neg td{color:var(--red,#dc2626)}.siv-low{background:rgba(217,119,6,.10)}.siv-abc{font-style:normal;font-weight:800;padding:1px 6px;border-radius:6px;border:1px solid currentColor}.siv-abc.A{color:var(--red,#dc2626)}.siv-abc.B{color:#d97706}
.siv-rg{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}.siv-rc{display:flex;flex-direction:column;gap:2px;text-align:left;padding:10px;min-height:80px;border-radius:12px;border:1px solid var(--line,#e5e7eb);background:var(--card,#fff);color:inherit;font:inherit;font-size:13px}.siv-rc b{font-size:16px}
.siv-rc em{font-style:normal;margin-right:6px}.siv-rc em.r{color:var(--red,#dc2626)}.siv-rc em.y{color:#b45309}.siv-row{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:6px 0}.siv-wrap .chip{min-height:38px}
.siv-card{border:2px solid var(--brand,#1e40af);border-radius:12px;padding:10px;margin:8px 0;display:flex;flex-direction:column;gap:6px}.siv-card .inp{flex:1;min-width:120px;font-size:20px}.siv-res{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0}.siv-rk{background:var(--soft,#eef2ff)}
.siv-list{margin:10px 0}.siv-sh .siv-tabs .siv-old{background:var(--surface2,#f2f2f5);color:var(--ink)}.siv-t td .chip{white-space:nowrap}
.siv-top{margin:8px 0;border:2px solid var(--line);border-radius:12px;padding:0 8px}.siv-top summary{min-height:40px;line-height:40px;font-weight:700;cursor:pointer}.siv-list summary{min-height:40px;line-height:40px;font-weight:700;cursor:pointer}.siv-li{width:100px}.siv-bad{border-color:var(--red,#dc2626)}
html.camon .siv-sh{max-height:56vh}
.siv-ask{display:flex;align-items:center;gap:8px;margin:8px 0 10px;padding:7px 8px;border-radius:14px;background:var(--sky-bg);border:1px solid var(--sky);color:var(--ink)}html.camon .siv-ask,html.spl-q .siv-ask{display:none}
.siv-ai{flex:none;width:42px;height:42px;border-radius:10px;overflow:hidden;background:#fff;display:grid;place-items:center;font-size:22px}.siv-ai img{width:100%;height:100%;object-fit:contain}.siv-at{flex:1;min-width:0}.siv-at small{display:block;font-size:12.5px;color:var(--muted);font-weight:700}.siv-at b{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:13.5px;line-height:1.2}
html body .siv-ask input{flex:none;width:62px;min-height:44px;box-sizing:border-box;text-align:center;font:800 20px/1 var(--f-display);border-radius:10px;border:1.5px solid var(--line);background:var(--surface);color:var(--ink);padding:0 4px}.siv-ask input.bad{border-color:var(--chili)}
.siv-ask button{flex:none;min-width:40px;min-height:44px;border-radius:10px;border:0;background:none;color:var(--muted);font-size:17px;font-weight:800;cursor:pointer}.siv-ask button.ok{background:var(--sky);color:var(--surface);min-width:46px;font-size:20px}`;document.head.appendChild(css);
/* ❓ एक सवाल (24-12 दौर 2): 60 से ज़्यादा सामान का स्टॉक माइनस था — गिनती का पन्ना कोई खोलता नहीं। अब जब काउंटर ख़ाली हो (4 मिनट से बिल नहीं, ट्रे ख़ाली,
   फ़ोन हाथ में) तो बिलिंग पर एक छोटी पट्टी: "यह दुकान में अभी कितने हैं?" — अंक, ✓, बस। दिन में ज़्यादा से ज़्यादा 5, आधे घंटे में एक, 10–20 बजे,
   45 से. में अपने-आप हटे, सामान डालते ही ग़ायब। पहले वे जो बिक रहे हैं और माइनस हैं, फिर आज के 10 बड़े। तम्बाकू नहीं (तिजोरी की अपनी गिनती)। ⛔ कोई रोक नहीं। */
const LJ=(k,d)=>{try{return JSON.parse(localStorage.getItem(k)||"null")||d}catch(e){return d}},LW=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
SIV.ASK={n:5,gap:30*60e3,quiet:4*60e3,show:45e3,again:7*864e5};
SIV.askList=function(){const now=Date.now(),A=LJ("siv_ask",{}),tob=i=>i.secret||i.sub==="tob"||(typeof isTob==="function"&&isTob(i)),ok=i=>i&&SIV.real(i)&&i.track&&!tob(i)&&i.unit!=="kg"&&!(now-(+A[i.id]||0)<SIV.ASK.again),sold={};
  ((typeof S!=="undefined"&&S.dayBills)||[]).forEach(b=>{if(b&&!b.cancelled)(b.lines||[]).forEach(l=>{if(l&&l.id!=="xyz"){const x=IT(l.id),k=x&&x.packOf||l.id;sold[k]=(sold[k]||0)+n(l.amt)}})});
  const neg=SIV.items().filter(i=>ok(i)&&STK(i.id)<-0.001).sort((a,b)=>(sold[b.id]||0)-(sold[a.id]||0)||STK(a.id)-STK(b.id)),top=SIV.topDone().filter(x=>!x.c).map(x=>IT(x.id)).filter(i=>ok(i)&&!neg.includes(i));return neg.concat(top)};
let touch=0;if(typeof document!=="undefined")document.addEventListener("pointerdown",()=>{touch=Date.now()},{passive:true,capture:true});
const askOff=()=>{const e=document.getElementById("sivAsk");if(e)e.remove()};
SIV.askTick=function(force){try{const el=document.getElementById("sivAsk"),busy=(S.cart||[]).length||String(S.q||"").trim()||S.tab!=="bill"||document.hidden||document.querySelector("#sheet>*");
    if(el){if(busy)askOff();return false}if(busy||document.getElementById("sgNag")||document.documentElement.classList.contains("camon"))return false;
    const d=T(),st=LJ("siv_askd",{});if(st.d!==d){st.d=d;st.n=0;st.t=0}
    if(!force){if(own()||S.demo||!S.db||(S.settings||{}).sawal===false||S.billsDate!==d)return false;const h=new Date().getHours();if(h<10||h>=20||st.n>=SIV.ASK.n||Date.now()-st.t<SIV.ASK.gap||Date.now()-touch>2*60e3)return false;
      const lb=(S.dayBills||[]).reduce((a,b)=>Math.max(a,+b.ts||0),0);if(Date.now()-lb<SIV.ASK.quiet)return false}
    const it=SIV.askList()[0];if(!it)return false;st.n++;st.t=Date.now();LW("siv_askd",st);const ph=window.SE&&SE.photoSrc?SE.photoSrc(it):"";
    const b=document.createElement("div");b.id="sivAsk";b.className="siv-ask";b.dataset.id=it.id;b.setAttribute("role","group");b.setAttribute("aria-label","एक सवाल — "+NM(it)+" कितने हैं");
    b.innerHTML=`<span class="siv-ai">${ph?`<img src="${E(ph)}" alt="">`:E(it.emoji||"📦")}</span><div class="siv-at"><small>❓ दुकान में अभी कितने हैं?</small><b>${E(NM(it))}</b></div><input id="sivAskN" inputmode="numeric" enterkeyhint="done" autocomplete="off" placeholder="0" aria-label="कितने हैं"><button type="button" class="ok" data-siva="ok" aria-label="लिखें">✓</button><button type="button" data-siva="no" aria-label="बाद में">✕</button>`;
    const m=document.getElementById("main");if(m)m.prepend(b);else document.body.appendChild(b);clearTimeout(SIV._at);SIV._at=setTimeout(()=>{const i=document.getElementById("sivAskN");if(i&&(document.activeElement===i||i.value))return;askOff()},SIV.ASK.show);return true}catch(e){return false}};
SIV.askSave=async function(){const e=document.getElementById("sivAsk"),i=document.getElementById("sivAskN");if(!e||!i||e.dataset.busy)return;const v=String(i.value).trim();if(!/^\d{1,5}$/.test(v)){i.focus();i.classList.add("bad");return}
  e.dataset.busy=1;const x=await SIV.count(e.dataset.id,+v,"");if(!x){delete e.dataset.busy;return}const A=LJ("siv_ask",{});A[e.dataset.id]=Date.now();LW("siv_ask",A);askOff();toast("✅ लिख लिया — धन्यवाद 🙏")};
if(typeof document!=="undefined"){document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-siva]");if(!b)return;if(b.dataset.siva==="ok"){SIV.askSave();return}const el=document.getElementById("sivAsk"),A=LJ("siv_ask",{});if(el){A[el.dataset.id]=Date.now()-SIV.ASK.again+864e5;LW("siv_ask",A)}askOff()});
  document.addEventListener("keydown",e=>{if(e.key==="Enter"&&e.target&&e.target.id==="sivAskN"){e.preventDefault();SIV.askSave()}});setInterval(()=>SIV.askTick(),20000)}
const reg=()=>{if(window.SMN&&SMN.ACTS&&!SMN.ACTS.some(a=>a.k==="siv")){SMN.ACTS.push({k:"siv",i:"📦",t:"इन्वेंट्री-केंद्र",d:"ऑडिटर · रैक-वार स्टॉक · मँगाना · तेज़/धीमा · XYZ · स्कैन-गिनती",g:"roz",run:()=>SIV.open(),need:"SIV",kw:"inventory stock audit ginti count rack mangana reorder xyz dmart स्टॉक गिनती रैक मँगाना ऑडिटर"});return true}return false};
if(!reg()){let t=0;const iv=setInterval(()=>{if(reg()||++t>40)clearInterval(iv)},250)}
return SIV})();
