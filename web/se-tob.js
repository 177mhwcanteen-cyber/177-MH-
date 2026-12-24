/* 🔐 तम्बाकू-तिजोरी — window.STZ (09-12-2026, विक्रम जी)
   गल्ले के नीचे की दराज़ (dr) + गोदाम (gd) में तम्बाकू/कीमती सामान की हर ~4 घंटे "अंधी" गिनती।
   साथी सिर्फ़ गिनकर लिखते हैं (पैकेट + खुले) — "होना चाहिए" कभी नहीं दिखता।
   मालिक: होना चाहिए = पिछली गिनती + इन/आया − बिका (बिलों से) − इस्तेमाल → फ़र्क, ₹ कमी, किसकी दो गिनतियों के बीच, कब खत्म होगा।
   डेटा: days/<d>/meta/tobx {ev:{<id>:{k,loc,ts,by,bn,c:{id:पीस},…}}} (set merge — नए Firestore नियम नहीं) · फोटो days/<d>/meta/tobph_<id>
   ब्योरा docs/तम्बाकू-तिजोरी-गिनती-प्रॉम्प्ट-09-12.txt · जाँच tests/tob.py */
(function(){
if(window.STZ)return;
const STZ=window.STZ={};
const H=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const N=v=>{const x=parseFloat(String(v==null?"":v).replace(",","."));return isFinite(x)?x:0};
const R3=x=>Math.round(N(x)*1000)/1000;
const RS=x=>"₹"+Math.round(N(x)).toLocaleString("en-IN");
const own=()=>typeof S!=="undefined"&&!!S.isOwner;
const T=()=>typeof today==="function"?today():new Date().toISOString().slice(0,10);
const dayAdd=(d,n)=>{const x=new Date(d+"T12:00:00");x.setDate(x.getDate()+n);return typeof today==="function"?today(x):x.toISOString().slice(0,10)};
const tmd=ts=>{const x=dd(ts);return (x==="आज"?"":x+" ")+tm(ts)};
const tm=ts=>{const d=new Date(ts);let h=d.getHours(),m=d.getMinutes();const ap=h<12?"सुबह":h<16?"दोपहर":h<20?"शाम":"रात";h=h%12||12;return ap+" "+h+":"+String(m).padStart(2,"0")};
const dd=ts=>{const d=new Date(ts),t=new Date();if(d.toDateString()===t.toDateString())return "आज";const y=new Date();y.setDate(y.getDate()-1);if(d.toDateString()===y.toDateString())return "कल";return d.toLocaleDateString("en-IN",{day:"numeric",month:"short"})};
const LSg=(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},LSs=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
const it_=id=>{try{return typeof item==="function"?item(id):(S.items||[]).find(x=>x.id===id)}catch(e){return null}};
const nm=it=>it?(window.SE&&SE.capNm?SE.capNm(it.short||it.name):String(it.short||it.name||"")):"";
const who=()=>{try{return typeof biller==="function"?biller():""}catch(e){return ""}};
const LOC={dr:["🗄️","गल्ले की दराज़"],gd:["🏬","गोदाम"]};
const SLOT={am:["🌅","सुबह खोलते"],noon:["☀️","दोपहर"],eve:["🌆","शाम"],night:["🌙","रात बंद"]};
const KIND={count:["🔢","गिनती"],in:["📥","गोदाम से इन"],buy:["📦","माल आया"],use:["🍳","इस्तेमाल/खराब"],ok:["✓","समझ गया"]};
const USE_WHY=["मिठाई में","रसोई में","खराब / टूटा","ग्राहक को उधार (बिल बाद में)","दूसरा"];
const VAULT=`<svg class="tz-vault" viewBox="0 0 40 40" aria-hidden="true"><rect x="3" y="5" width="34" height="30" rx="5" fill="currentColor" opacity=".18"/><rect x="3" y="5" width="34" height="30" rx="5" fill="none" stroke="currentColor" stroke-width="2.6"/><circle cx="20" cy="20" r="7.5" fill="none" stroke="currentColor" stroke-width="2.6"/><path d="M20 12.5v3M20 24.5v3M12.5 20h3M24.5 20h3" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><circle cx="20" cy="20" r="2.2" fill="currentColor"/><path d="M8 35v2.5M32 35v2.5" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>`;

/* ───────── सेटिंग + सूची ───────── */
STZ.cfg=()=>{const c=((typeof S!=="undefined"&&S.settings)||{}).tz||{};return {hrs:[3,4,5].includes(+c.hrs)?+c.hrs:4,ph:c.ph!==false,loose:c.loose===true}};
/* 10-12-2026 विक्रम जी: तिजोरी में खुला नहीं रखते — पैकेट वाले सामान की गिनती/इन/आया सिर्फ़ पैकेट में (मालिक ⚙️ से खुला वापस चालू कर सकते हैं) */
STZ.pkOnly=it=>STZ.per(it)>1&&it.unit!=="kg"&&!STZ.cfg().loose;
const tobOf=it=>{try{return typeof isTob==="function"&&isTob(it)}catch(e){return false}};
/* सूची (10-12-2026 रात, विक्रम जी): सिर्फ़ उनके दिए सामान (STZ.DEF) + मालिक के ⚙️ से जोड़े (items.tz=1); tz=-1 = हटे।
   ⛔ नाम-मिलान (isTob/TOBRX) से अपने-आप कभी नहीं — "vimal" से विमल स्क्रब/मोमबत्ती आ गए थे। पैकेट वाले (packOf) नहीं — गिनती पीस में */
STZ.DEF=["t-nevla","t-tansen","t-vimal","t-clcn","t-cldb","t-gfss","t-gfpm","t-502"];
STZ.items=function(loc){const L=((typeof S!=="undefined"&&S.items)||[]).filter(i=>i&&i.active!==false&&!i.virtual&&!i.packOf&&i.id!=="xyz"&&(+i.tz===1||(STZ.DEF.includes(i.id)&&+i.tz!==-1)));
  const lc=i=>i.tzLoc||(tobOf(i)?"both":"gd");
  return L.filter(i=>!loc||lc(i)==="both"||lc(i)===loc).sort((a,b)=>(tobOf(a)?0:1)-(tobOf(b)?0:1)||nm(a).localeCompare(nm(b)))};
STZ.locOf=i=>i.tzLoc||(tobOf(i)?"both":"gd");
/* 1 पैकेट = कितने पीस: मुख्य सामान का perPack, नहीं तो सबसे छोटे पैकेट-सामान का */
STZ.per=function(it){if(!it||it.unit==="kg")return 0;if(+it.perPack>1)return +it.perPack;
  const P=((S&&S.items)||[]).filter(x=>x.packOf===it.id&&+x.perPack>1).map(x=>+x.perPack).sort((a,b)=>a-b);return P[0]||0};
STZ.price=it=>N(it&&(it.sale||it.mrp));
STZ.fq=(it,q)=>{q=R3(q);if(it&&it.unit==="kg")return q>=1?R3(q)+" कि.":Math.round(q*1000)+" ग्रा.";const p=STZ.per(it);
  if(p>1&&Math.abs(q)>=p){const s=q<0?"−":"",a=Math.abs(q),pk=Math.floor(a/p),l=R3(a-pk*p);return s+pk+" पैकेट"+(l?" + "+l:"")}return String(q)};
const pu=it=>it&&it.unit==="kg"?"":(/बीड़ी|biri|bidi|बंडल/i.test((it.name||"")+(it.hi||""))?"बंडल":/सिगरेट|cigar|gold flake|classic|connect|burst/i.test((it.name||"")+(it.alias||""))?"तीली":/पाउच|pouch|masala|tambaku|tamba|vimal|nevla|tansen|rajni|siggn|ganesh/i.test((it.name||"")+(it.alias||""))?"पाउच":"पीस");
STZ.pu=pu;

/* ───────── डेटा: घटनाएँ ───────── */
STZ.D={};STZ._sub="";STZ._ld={};
const ref=d=>{try{return !S.demo&&S.db?S.db.doc("days/"+d+"/meta/tobx"):null}catch(e){return null}};
const lsKey=d=>"se_tobx_"+d;
STZ.day=d=>{if(!STZ.D[d])STZ.D[d]=LSg(lsKey(d),{ev:{}})||{ev:{}};return STZ.D[d]};
const merge=(d,ev)=>{const D=STZ.day(d);for(const [k,v] of Object.entries(ev||{}))D.ev[k]={...(D.ev[k]||{}),...v};LSs(lsKey(d),D)};
STZ.listen=function(){const d=T();if(typeof S==="undefined"||STZ._sub===d)return;const r=ref(d);if(!r)return;STZ._sub=d;STZ.flush();
  try{r.onSnapshot(s=>{try{if(s&&s.exists)merge(d,(s.data()||{}).ev);STZ._fresh=Date.now();STZ.redraw()}catch(e){}},()=>{STZ._sub=""})}catch(e){STZ._sub=""}};
STZ.load=async function(d){if(d===T()&&STZ._sub===d)return STZ.day(d);if(STZ._ld[d]&&Date.now()-STZ._ld[d]<120000)return STZ.day(d);const r=ref(d);
  if(r){try{const s=await r.get();if(s&&s.exists)merge(d,(s.data()||{}).ev);STZ._ld[d]=Date.now()}catch(e){}}return STZ.day(d)};
/* कतार: बिना नेट भी गिनती न खोए */
STZ.flush=function(){const q=LSg("se_tobq",[]);if(!q.length)return;const rest=[];const P=[];
  for(const x of q){const r=ref(x.d);if(!r){rest.push(x);continue}P.push(r.set({ev:{[x.id]:x.e}},{merge:true}).catch(()=>rest.push(x)))}
  Promise.all(P).then(()=>LSs("se_tobq",rest))};
STZ.put=function(e,d){d=d||T();const id=e.id||("e"+Date.now().toString(36)+Math.random().toString(36).slice(2,6));const x={...e};delete x.id;
  merge(d,{[id]:x});const r=ref(d);
  if(r){const q=LSg("se_tobq",[]);q.push({d,id,e:x});LSs("se_tobq",q);r.set({ev:{[id]:x}},{merge:true}).then(()=>{LSs("se_tobq",LSg("se_tobq",[]).filter(y=>y.id!==id))}).catch(()=>{})}
  STZ.redraw();return id};
STZ.evs=function(days){const out=[];for(const d of days){const D=STZ.day(d);for(const [id,e] of Object.entries(D.ev||{}))if(e&&!e.void&&e.ts)out.push({id,d,...e})}return out.sort((a,b)=>a.ts-b.ts)};
STZ.lastCount=(loc,days)=>{const L=STZ.evs(days||[T()]).filter(e=>e.k==="count"&&e.loc===loc);return L[L.length-1]||null};

/* ───────── बिल (बिका) ───────── */
STZ.B={};
STZ.bills=async function(d){if(typeof S==="undefined")return [];if(d===T()&&S.billsDate===d)return S.dayBills||[];
  if(STZ.B[d]&&(d!==T()||Date.now()-(STZ.B[d]._ts||0)<60000))return STZ.B[d];if(S.demo||!S.db||!own())return STZ.B[d]||[];
  try{const q=await S.db.collection("days/"+d+"/bills").get();STZ.B[d]=q.docs.map(x=>x.data());STZ.B[d]._ts=Date.now()}catch(e){return STZ.B[d]||[]}return STZ.B[d]};
const billsSync=d=>d===T()&&S.billsDate===d?(S.dayBills||[]):(STZ.B[d]||[]);
const TOB=s=>{try{return typeof TOBRX!=="undefined"&&TOBRX.test(s)}catch(e){return /vimal|विमल|gold ?flake|classic|tambak|तम्बाकू|गुटखा|बीड़ी|bidi|cigar|सिगरेट|rajni|nevla|tansen/i.test(s)}};
/* t1 < बिल.ts ≤ t2 में बिका — पीस में (पैकेट वाली पंक्ति packMap से) + XYZ में तम्बाकू जैसा */
STZ.soldIn=function(days,t1,t2){const sold={},xyz=[];
  for(const d of days)for(const b of billsSync(d)){if(!b||b.cancelled||(b.pending&&!b.no))continue;const ts=+b.ts||0;if(!(ts>t1&&ts<=t2))continue;
    for(const l of b.lines||[]){if(!l||!(N(l.qty)>0))continue;
      if(l.id==="xyz"){if(TOB(String(l.note||"")+" "+String(l.name||"")))xyz.push({no:b.no,ts,amt:N(l.amt),n:l.note||l.name,bn:b.byName||""});continue}
      let [p,q]=typeof packMap==="function"?packMap(l.id,N(l.qty)):[l.id,N(l.qty)];sold[p]=R3((sold[p]||0)+q)}}
  return {sold,xyz}};

/* ───────── मालिक का हिसाब ───────── */
/* पुराने दिन लाओ, जब तक दोनों जगह की कोई गिनती न मिले (ज़्यादा से ज़्यादा 7 दिन) */
STZ.prep=async function(){const t=T();await STZ.load(t);const days=[t];const need={dr:STZ.items("dr").length>0,gd:STZ.items("gd").length>0};
  for(let i=1;i<=7&&(need.dr||need.gd||i<=2);i++)/* 12-12: कम से कम 3 दिन — दिन-वार हिसाब */{const d=dayAdd(t,-i);await STZ.load(d);days.unshift(d);const E=STZ.evs([d]).filter(e=>e.k==="count");if(E.some(e=>e.loc==="dr"))need.dr=false;if(E.some(e=>e.loc==="gd"))need.gd=false}
  /* बिल: जिन दिनों के बीच गिनतियाँ हैं + औसत बिक्री के लिए पिछले 3 दिन */
  const bd=new Set(days);for(let i=1;i<=3;i++)bd.add(dayAdd(t,-i));await Promise.all([...bd].map(d=>STZ.bills(d)));
  STZ._days=days;STZ._bdays=[...bd].sort();STZ._prepTs=Date.now();return days};
STZ.calc=function(days){days=days||STZ._days||[T()];const bdays=STZ._bdays||days;const E=STZ.evs(days),L=STZ.items(),ids=new Set(L.map(i=>i.id));
  const st={dr:{},gd:{}};/* id → {base,ts,by,acc,inn,buy,use} */
  const S0=(loc,id)=>st[loc][id]||(st[loc][id]={base:null,ts:0,bn:"",inn:0,buy:0,use:0});
  const counts=[],moves=[],oks={};
  for(const e of E){const c=e.c||{};
    if(e.k==="ok"){oks[e.ref]=e;continue}
    if(e.k==="in"){for(const [id,q] of Object.entries(c)){S0("dr",id).inn+=N(q);S0("gd",id).inn-=N(q)}moves.push(e);continue}
    if(e.k==="buy"){for(const [id,q] of Object.entries(c))S0(e.loc||"gd",id).buy+=N(q);moves.push(e);continue}
    if(e.k==="use"){for(const [id,q] of Object.entries(c))S0(e.loc||"gd",id).use+=N(q);moves.push(e);continue}
    if(e.k!=="count")continue;
    const rows=[];let short=0,extra=0,soldAll={};const prevTs={};
    for(const [id,q] of Object.entries(c)){const s=S0(e.loc,id),it=it_(id),got=N(q);let row={id,got,name:nm(it)||id};
      if(s.base!=null){const so=e.loc==="dr"?(STZ.soldIn(bdays,s.ts,e.ts).sold[id]||0):0;const exp=R3(s.base+s.inn+s.buy-s.use-so),diff=R3(got-exp);
        Object.assign(row,{prev:s.base,prevTs:s.ts,prevBn:s.bn,inn:R3(s.inn),buy:R3(s.buy),use:R3(s.use),sold:R3(so),exp,diff,rs:Math.round(diff*STZ.price(it))});
        if(diff<-0.001)short+=-row.rs;else if(diff>0.001)extra+=row.rs;prevTs[s.ts]=s.bn}
      rows.push(row);st[e.loc][id]={base:got,ts:e.ts,bn:e.bn||"",inn:0,buy:0,use:0}}
    const pts=Object.keys(prevTs).map(Number).filter(Boolean),p0=pts.length?Math.max(...pts):0;
    const x=e.loc==="dr"?STZ.soldIn(bdays,p0||e.ts,e.ts).xyz:[];
    rows.sort((a,b)=>(a.diff||0)-(b.diff||0)||a.name.localeCompare(b.name));
    counts.push({...e,rows,short,extra,prevTs:p0,prevBn:p0?prevTs[p0]:"",xyz:x,ok:null,miss:L.filter(i=>(STZ.locOf(i)==="both"||STZ.locOf(i)===e.loc)&&!(i.id in c)).map(i=>i.id)})}
  counts.forEach(c=>c.ok=oks[c.id]||null);
  /* अभी का अंदाज़ा + कब खत्म: आख़िरी गिनती + बाद में आया − बाद में बिका */
  const now=Date.now(),bdl=bdays.length?bdays:[T()];
  const span=Math.max(1,(now-new Date(bdl[0]+"T00:00:00").getTime())/864e5);
  const allSold=STZ.soldIn(bdl,0,now).sold;
  const stock=L.map(it=>{const id=it.id;const r={id,it,name:nm(it),dr:null,gd:null,drTs:0,gdTs:0};
    for(const loc of ["dr","gd"]){const s=st[loc][id];if(!s||s.base==null)continue;const so=loc==="dr"?(STZ.soldIn(bdays,s.ts,now).sold[id]||0):0;
      r[loc]=R3(s.base+s.inn+s.buy-s.use-so);r[loc+"Ts"]=s.ts}
    r.tot=R3((r.dr||0)+(r.gd||0));r.known=r.dr!=null||r.gd!=null;r.perDay=R3((allSold[id]||0)/span);
    r.days=r.perDay>0&&r.known?Math.floor(r.tot/r.perDay*10)/10:null;r.min=N(it.min);
    r.low=r.known&&((r.days!=null&&r.days<=2)||(r.min>0&&r.tot<=r.min));return r});
  const tt=T(),todayC=counts.filter(c=>c.d===tt);
  /* साथी-वार: कमी दो गिनतियों के बीच — दोनों नाम */
  const ppl={};for(const c of counts){const a=ppl[c.bn||"?"]||(ppl[c.bn||"?"]={n:0,short:0,links:0});a.n++;if(c.short>0){a.short+=c.short;a.links++;if(c.prevBn&&c.prevBn!==c.bn){const b=ppl[c.prevBn]||(ppl[c.prevBn]={n:0,short:0,links:0});b.short+=c.short;b.links++}}}
  return {days,counts,moves,stock,todayC,shortToday:todayC.reduce((a,c)=>a+(c.ok?0:c.short),0),ppl,ids}};

/* ───────── गिनती का समय (घंटी) ───────── */
STZ.due=function(){if(typeof S==="undefined")return null;const now=new Date(),h=now.getHours();let w=[7,22];try{if(window.SG&&SG.win)w=SG.win()}catch(e){}
  const lc=STZ.lastCount("dr"),hrs=STZ.cfg().hrs;
  let closeTs=0;try{const st=window.SG&&SG.state?SG.state():null;closeTs=st&&st.close?st.close.ts:0}catch(e){}
  if(closeTs&&(!lc||lc.ts<closeTs))return {k:"night",t:"🌙 गल्ला बंद — तम्बाकू गिनकर जाएँ",late:true};
  if(h<w[0]||h>=w[1])return null;
  if(!lc)return {k:"am",t:"🌅 आज की पहली तम्बाकू गिनती बाकी",late:h>=w[0]+1};
  const nx=lc.ts+hrs*36e5,left=nx-Date.now();
  if(left<=0)return {k:"due",t:"⏰ तम्बाकू गिनती का समय — "+Math.round(-left/6e4)+" मिनट ऊपर",late:left<-30*6e4};
  return {k:"next",t:"अगली गिनती "+tm(nx),next:nx}};
STZ.slotNow=function(){const h=new Date().getHours(),lc=STZ.lastCount("dr");let closed=false;try{closed=!!(window.SG&&SG.state&&SG.state().close)}catch(e){}
  if(closed||h>=20)return "night";if(!lc||h<11)return "am";if(h<16)return "noon";return "eve"};

/* ───────── दिन के हिसाब में कार्ड ───────── */
STZ.cardHTML=function(){try{STZ.listen()}catch(e){}if(!STZ.items().length&&!own())return "";
  const du=STZ.due(),lc=STZ.lastCount("dr"),lg=STZ.lastCount("gd"),nC=STZ.evs([T()]).filter(e=>e.k==="count").length;
  const hot=du&&du.k!=="next";
  let ownBit="";
  if(own()){const x=STZ._last;if(x){const al=x.todayC.filter(c=>c.short>0&&!c.ok).slice(-2).reverse();
      const lowN=x.stock.filter(r=>r.low).length;
      ownBit=`<div class="tz-kpi"><div class="${x.shortToday>0?"bad":"ok"}"><small>आज की कमी</small><b>${x.shortToday>0?RS(x.shortToday):"₹0 ✓"}</b></div><div><small>गिनतियाँ आज</small><b>${nC}</b></div><div class="${lowN?"warn":""}"><small>खत्म होने वाले</small><b>${lowN}</b></div></div>`+
      al.map(c=>{const r=c.rows.filter(r=>r.diff<0).slice(0,2).map(r=>`${H(r.name)} ${H(STZ.fq(it_(r.id),-r.diff))} ${H(pu(it_(r.id)))} कम`).join(" · ");
        return `<button type="button" class="tz-alert" data-tzrep="${H(c.id)}">⚠ ${r} <small>${c.prevTs?H(tmd(c.prevTs))+(c.prevBn?" ("+H(c.prevBn)+")":"")+" → ":""}${H(tmd(c.ts))} (${H(c.bn||"")}) · ${RS(c.short)}</small></button>`}).join("")}
    else ownBit=`<p class="tz-mut">हिसाब बन रहा है…</p>`;
    if(!STZ._calcBusy&&(!STZ._lastTs||Date.now()-STZ._lastTs>45000))STZ.refreshOwner()}
  return `<div class="card2 tz-card${hot?" hot":""}${du&&du.late?" late":""}" id="tzCard" data-ds="${own()?"sar":"paisa"}">
    <div class="tz-h">${VAULT}<div><b>तम्बाकू-तिजोरी</b><small>${lc?"दराज़: "+H(dd(lc.ts))+" "+H(tm(lc.ts))+" · "+H(lc.bn||""):"दराज़ की गिनती आज नहीं हुई"}${lg?" · गोदाम: "+H(dd(lg.ts)):""}</small></div>${own()?`<button type="button" class="tz-ib" data-tzset aria-label="तिजोरी की सूची और सेटिंग">⚙️</button>`:""}</div>
    ${du?`<div class="tz-due ${du.k}">${H(du.t)}</div>`:""}
    ${ownBit}
    <div class="tz-acts"><button type="button" class="tz-go" data-tzcount="dr">🔢 दराज़ गिनें</button><button type="button" class="tz-b" data-tzcount="gd">🏬 गोदाम गिनें</button>
      <button type="button" class="tz-b" data-tzmove="in">📥 गोदाम से इन</button><button type="button" class="tz-b" data-tzmove="buy">📦 माल आया</button><button type="button" class="tz-b" data-tzmove="use">🍳 इस्तेमाल</button>
      ${own()?`<button type="button" class="tz-go2" data-tzrep>📊 पूरा हिसाब</button>`:""}</div></div>`};
STZ.refreshOwner=async function(){if(!own()||STZ._calcBusy)return;STZ._calcBusy=true;try{await STZ.prep();STZ._last=STZ.calc();STZ._lastTs=Date.now()}catch(e){}STZ._calcBusy=false;STZ.redraw(true)};
STZ.redraw=function(noCalc){try{const c=document.getElementById("tzCard");if(c){const t=document.createElement("div");t.innerHTML=STZ.cardHTML();if(t.firstElementChild)c.replaceWith(t.firstElementChild)}
  if(!noCalc&&own()&&STZ._last&&!STZ._calcBusy){STZ._last=STZ.calc();}
  const r=document.getElementById("tzRepBody");if(r&&own()&&STZ._last&&!noCalc){r.innerHTML=repBody()}}catch(e){}};

/* ───────── शीट: गिनती (अंधी) ───────── */
const CS={loc:"dr",slot:"am",v:{},ph:null,phUrl:"",done:null};
/* 10-12: खेप वाली साफ़ फोटो (p/<id>.jpg) पहले — पुरानी Firestore फोटो (photos संग्रह) बाद में */
const photo=it=>{let s="";try{if(window.SE&&SE.photoSrc){if(it&&it.photoSrc==="shop")s=SE.photoSrc(it);/* 12-12: मालिक ने बदली फोटो सबसे पहले */if(!s&&it&&it.ph&&it.photo!=="none")s=SE.photoSrc({ph:it.ph,phid:it.phid||it.id,phdir:it.phdir,id:"_tz_"+it.id});if(!s)s=SE.photoSrc(it)}}catch(e){}
  return s?`<img src="${H(s)}" alt="" loading="lazy" onerror="this.remove()">`:`<i aria-hidden="true">${tobOf(it)?(/cigar|सिगरेट|flake|classic|connect|burst/i.test(it.name+(it.alias||""))?"🚬":"🌿"):"💎"}</i>`};
const rowHTML=(it,v,mode)=>{const p=STZ.per(it),kg=it.unit==="kg",u=pu(it),f=v&&(v.p!==""||v.l!=="")&&v!=null;
  const box=(k,lbl,val)=>`<label class="tz-in"><small>${lbl}</small><span><button type="button" data-tzst="${H(it.id)}|${k}|-1" aria-label="${H(nm(it))} ${lbl} एक कम">−</button><input inputmode="${kg?"decimal":"numeric"}" data-tzv="${H(it.id)}|${k}" value="${H(val==null?"":val)}" placeholder="${mode==="count"?"?":"0"}" aria-label="${H(nm(it))} ${lbl}"><button type="button" data-tzst="${H(it.id)}|${k}|1" aria-label="${H(nm(it))} ${lbl} एक और">+</button></span></label>`;
  return `<div class="tz-row${f?" fill":""}" data-tzrow="${H(it.id)}"><div class="tz-ph">${photo(it)}</div><div class="tz-nm"><b>${H(nm(it))}</b><small>${kg?"ग्राम में लिखें":p>1?"1 पैकेट = "+p+" "+u:"पीस में लिखें"}</small>${mode==="count"?`<button type="button" class="tz-zero" data-tzzero="${H(it.id)}">खत्म = 0</button>`:""}</div>
    <div class="tz-ins">${kg?box("l","ग्राम",v&&v.l):STZ.pkOnly(it)?box("p","पैकेट",v&&v.p):p>1?box("p","पैकेट",v&&v.p)+box("l","खुले "+u,v&&v.l):box("l",u,v&&v.l)}</div></div>`};
const qOf=(it,v)=>{if(!v)return null;if(v.p===""&&v.l==="")return null;const p=STZ.per(it);if(it.unit==="kg"){const g=N(v.l);return R3(g>=10?g/1000:g)}return R3(N(v.p)*(p>1?p:0)+N(v.l))};
STZ.count=function(loc){if(typeof biller==="function"&&!biller()&&typeof openBiller==="function"){openBiller(()=>STZ.count(loc));return}
  CS.loc=loc==="gd"?"gd":"dr";CS.slot=STZ.slotNow();CS.v={};CS.ph=null;CS.phUrl="";CS.done=null;drawCount()};
function drawCount(){const sh=document.getElementById("sheet");if(!sh)return;const L=STZ.items(CS.loc),cfg=STZ.cfg();
  if(CS.done){const c=CS.done;sh.innerHTML=`<div class="scrim" data-close><div class="sheet px tz-sh" role="dialog" aria-label="गिनती जमा"><div class="grab"></div>
      <div class="tz-okbig">${VAULT}<b>✅ गिनती जमा</b><span>${H(LOC[c.loc][1])} · ${Object.keys(c.c).length} सामान · ${H(tm(c.ts))} · ${H(c.bn||"")}</span><small>${own()?"नीचे इसी गिनती का हिसाब":"विक्रम जी देखेंगे — धन्यवाद 🙏"}</small></div>
      ${own()?`<div id="tzDoneRep">${STZ._last?doneRep(c.id):"<p class='tz-mut'>हिसाब बन रहा है…</p>"}</div>`:""}
      <div class="tz-foot"><button type="button" class="big" data-close>ठीक है</button></div></div></div>`;
    sh.onclick=e=>{if(e.target.matches("[data-close]"))closeSheet()};return}
  const filled=L.filter(it=>qOf(it,CS.v[it.id])!=null).length;
  sh.innerHTML=`<div class="scrim" data-close><div class="sheet px tz-sh" role="dialog" aria-label="तम्बाकू गिनती"><div class="grab"></div>
    <div class="tz-sh-h">${VAULT}<b>तम्बाकू-तिजोरी · गिनती</b><button class="x" data-close aria-label="बंद करें">✕</button></div>
    <div class="tz-tabs" role="tablist">${Object.entries(LOC).map(([k,[i,t]])=>`<button type="button" role="tab" aria-selected="${CS.loc===k}" data-tzloc="${k}">${i} ${t}</button>`).join("")}</div>
    <div class="tz-slots">${Object.entries(SLOT).map(([k,[i,t]])=>`<button type="button" class="chip${CS.slot===k?" on":""}" data-tzslot="${k}" aria-pressed="${CS.slot===k}">${i} ${t}</button>`).join("")}</div>
    <p class="tz-tip">ℹ हर सामान के बंद पैकेट गिनकर लिखें (खुला तिजोरी में नहीं रखते)। जो खत्म है उस पर "खत्म = 0" दबाएँ।</p>
    <div class="tz-list">${L.length?L.map(it=>rowHTML(it,CS.v[it.id],"count")).join(""):`<p class="tz-mut">इस जगह की सूची खाली है${own()?" — ⚙️ से सामान चुनें":""}</p>`}</div>
    <div class="tz-phbox${CS.phUrl?" has":""}">${CS.phUrl?`<img src="${H(CS.phUrl)}" alt="दराज़ की फोटो">`:""}<label class="tz-b tz-phb" role="button" tabindex="0">📸 ${CS.phUrl?"फोटो बदलें":CS.loc==="dr"&&cfg.ph?"दराज़ की फोटो (ज़रूरी)":"फोटो (चाहें तो)"}<input type="file" accept="image/*" capture="environment" data-tzph hidden></label></div>
    <div class="tz-foot"><button type="button" class="big" data-tzsave>✓ गिनती जमा <span id="tzN">${filled}/${L.length}</span></button></div></div></div>`;
  sh.onclick=e=>{if(e.target.matches("[data-close]"))closeSheet()}}
STZ.saveCount=async function(){const L=STZ.items(CS.loc);const miss=L.filter(it=>qOf(it,CS.v[it.id])==null);
  if(!L.length)return false;
  if(miss.length){document.querySelectorAll(".tz-row").forEach(r=>r.classList.toggle("miss",miss.some(m=>m.id===r.dataset.tzrow)));
    const f=document.querySelector(".tz-row.miss");if(f)f.scrollIntoView({block:"center",behavior:"smooth"});toast("⚠ "+miss.length+" सामान की गिनती बाकी — हर पंक्ति भरें (खत्म हो तो 0)");return false}
  if(CS.loc==="dr"&&STZ.cfg().ph&&!CS.phUrl&&!S.demo){toast("📸 दराज़ की फोटो लें — फिर जमा");const b=document.querySelector(".tz-phb");if(b)b.classList.add("bad");return false}
  const c={},pk={};L.forEach(it=>{const v=CS.v[it.id];c[it.id]=qOf(it,v);pk[it.id]=[N(v.p),N(v.l)]});
  const ts=Date.now(),id="c"+ts.toString(36)+Math.random().toString(36).slice(2,5);
  let ph="";if(CS.phUrl){ph="tobph_"+id;try{const r=!S.demo&&S.db?S.db.doc("days/"+T()+"/meta/"+ph):null;if(r)r.set({u:CS.phUrl,ts,bn:who()}).catch(()=>{});else STZ._ph=Object.assign(STZ._ph||{},{[ph]:CS.phUrl})}catch(e){}}
  const e={id,k:"count",loc:CS.loc,slot:CS.slot,ts,by:(S.uid||""),bn:who(),c,pk,ph};STZ.put(e);
  CS.done={...e};if(own()){STZ._lastTs=0;STZ.refreshOwner().then(()=>{const r=document.getElementById("tzDoneRep");if(r)r.innerHTML=doneRep(id)})}
  drawCount();try{beep(true)}catch(x){}return true};

/* ───────── शीट: इन / माल आया / इस्तेमाल ───────── */
const MS={k:"in",loc:"gd",v:{},why:"",q:""};
STZ.move=function(k){if(typeof biller==="function"&&!biller()&&typeof openBiller==="function"){openBiller(()=>STZ.move(k));return}
  MS.k=k;MS.loc=k==="buy"?"gd":k==="use"?"gd":"dr";MS.v={};MS.why="";MS.q="";drawMove()};
function drawMove(){const sh=document.getElementById("sheet");if(!sh)return;const [ic,tt]=KIND[MS.k];
  const L=STZ.items(MS.k==="in"?null:MS.loc).filter(it=>!MS.q||(nm(it)+" "+(it.hi||"")+" "+(it.alias||"")).toLowerCase().includes(MS.q.toLowerCase()));
  const n=Object.keys(MS.v).filter(id=>{const it=it_(id);return it&&N(qOf(it,MS.v[id]))>0}).length;
  sh.innerHTML=`<div class="scrim" data-close><div class="sheet px tz-sh" role="dialog" aria-label="${H(tt)}"><div class="grab"></div>
    <div class="tz-sh-h">${VAULT}<b>${ic} ${H(tt)}</b><button class="x" data-close aria-label="बंद करें">✕</button></div>
    ${MS.k==="in"?`<p class="tz-tip">🏬 गोदाम से → 🗄️ गल्ले की दराज़ में कितना लाए — सिर्फ़ वही सामान भरें</p>`:
      `<div class="tz-tabs" role="tablist">${Object.entries(LOC).map(([k,[i,t]])=>`<button type="button" role="tab" aria-selected="${MS.loc===k}" data-tzmloc="${k}">${i} ${t}</button>`).join("")}</div>`}
    ${MS.k==="use"?`<div class="tz-slots">${USE_WHY.map(w=>`<button type="button" class="chip${MS.why===w?" on":""}" data-tzwhy="${H(w)}" aria-pressed="${MS.why===w}">${H(w)}</button>`).join("")}</div>`:""}
    <label class="tz-q"><span aria-hidden="true">🔍</span><input id="tzQ" value="${H(MS.q)}" placeholder="सामान खोजें" aria-label="सामान खोजें" autocomplete="off"></label>
    <div class="tz-list">${L.map(it=>rowHTML(it,MS.v[it.id],"move")).join("")||`<p class="tz-mut">कोई सामान नहीं</p>`}</div>
    <div class="tz-foot"><button type="button" class="big" data-tzmsave>✓ जमा करें <span id="tzN">${n} सामान</span></button></div></div></div>`;
  sh.onclick=e=>{if(e.target.matches("[data-close]"))closeSheet()}}
STZ.saveMove=function(){const c={};for(const [id,v] of Object.entries(MS.v)){const it=it_(id);const q=it?qOf(it,v):0;if(N(q)>0)c[id]=q}
  if(!Object.keys(c).length){toast("कम से कम एक सामान की गिनती लिखें");return false}
  if(MS.k==="use"&&!MS.why){toast("⚠ किस काम में लिया — कारण चुनें");return false}
  STZ.put({k:MS.k,loc:MS.k==="in"?"dr":MS.loc,ts:Date.now(),by:(S.uid||""),bn:who(),c,note:MS.why||""});
  closeSheet();toast("✓ "+KIND[MS.k][1]+" — "+Object.keys(c).length+" सामान दर्ज");if(own()){STZ._lastTs=0;STZ.refreshOwner()}return true};

/* ───────── मालिक: पूरा हिसाब ───────── */
const RP={tab:"line",open:""};
const diffChip=r=>r.diff==null?`<em class="tz-d na">पहली</em>`:r.diff<-0.001?`<em class="tz-d bad">−${H(STZ.fq(it_(r.id),-r.diff))}</em>`:r.diff>0.001?`<em class="tz-d up">+${H(STZ.fq(it_(r.id),r.diff))}</em>`:`<em class="tz-d ok">✓</em>`;
const chain=r=>{if(r.diff==null)return `पहली गिनती — मिला ${H(STZ.fq(it_(r.id),r.got))}`;const it=it_(r.id);
  return `पिछली ${H(STZ.fq(it,r.prev))} <small>(${H(dd(r.prevTs))} ${H(tm(r.prevTs))}${r.prevBn?" · "+H(r.prevBn):""})</small>${r.inn?` ${r.inn>0?"+":"−"} इन ${H(STZ.fq(it,Math.abs(r.inn)))}`:""}${r.buy?` + आया ${H(STZ.fq(it,r.buy))}`:""}${r.sold?` − बिका ${H(STZ.fq(it,r.sold))}`:""}${r.use?` − इस्तेमाल ${H(STZ.fq(it,r.use))}`:""} = होना <b>${H(STZ.fq(it,r.exp))}</b> → मिला <b>${H(STZ.fq(it,r.got))}</b>${r.diff<-0.001?` → <b class="bad">${H(STZ.fq(it,-r.diff))} ${H(pu(it))} कम · ${RS(-r.rs)}</b>`:r.diff>0.001?` → <b class="up">${H(STZ.fq(it,r.diff))} ज़्यादा</b>`:" ✓"}`};
function doneRep(id){const x=STZ._last;const c=x&&x.counts.find(c=>c.id===id);if(!c)return "<p class='tz-mut'>हिसाब नहीं मिला</p>";return countHTML(c,true)}
function countHTML(c,open){const bad=c.rows.filter(r=>r.diff!=null&&Math.abs(r.diff)>0.001);
  return `<div class="tz-cnt${c.short>0&&!c.ok?" bad":""}" id="tzc-${H(c.id)}"><div class="tz-ch"><b>${H(LOC[c.loc][0])} ${H(SLOT[c.slot]?SLOT[c.slot][1]:"गिनती")} · ${H(dd(c.ts))} ${H(tm(c.ts))}</b><small>${H(c.bn||"")}${c.prevTs?" · पिछली "+H(tmd(c.prevTs))+(c.prevBn?" ("+H(c.prevBn)+")":""):""}</small>
    ${c.short>0?`<em class="tz-rs">−${RS(c.short)}</em>`:c.rows.some(r=>r.diff!=null)?`<em class="tz-rs ok">✓ ठीक</em>`:""}</div>
    ${c.xyz&&c.xyz.length?`<p class="tz-warn">⚠ इस बीच XYZ में तम्बाकू जैसा ${c.xyz.length} बार (${RS(c.xyz.reduce((a,b)=>a+b.amt,0))}) — सामान से नहीं जुड़ा, इसलिए कमी झूठी हो सकती है: ${c.xyz.slice(0,3).map(z=>H(z.n)+" #"+H(z.no||"")).join(", ")}</p>`:""}
    ${c.miss&&c.miss.length?`<p class="tz-warn">⚠ ${c.miss.length} सामान गिने नहीं गए</p>`:""}
    <ul class="tz-rows">${(open?c.rows:bad.length?bad:c.rows.slice(0,0)).map(r=>`<li>${diffChip(r)}<span><b>${H(r.name)}</b><small>${chain(r)}</small></span></li>`).join("")}</ul>
    ${!open&&!bad.length?`<p class="tz-mut">सब ${c.rows.length} सामान ठीक${c.rows.some(r=>r.diff==null)?" (कुछ की पहली गिनती)":""}</p>`:""}
    <div class="tz-cact">${c.ph?`<button type="button" class="tz-b" data-tzph2="${H(c.ph)}|${H(c.d)}">📸 फोटो</button>`:""}${c.short>0?(c.ok?`<span class="tz-okn">✓ ${H(c.ok.note||"समझ गया")}</span>`:`<button type="button" class="tz-b" data-tzok="${H(c.id)}">✓ समझ गया</button>`):""}<button type="button" class="tz-b" data-tzvoid="${H(c.id)}|${H(c.d)}" aria-label="यह गिनती रद्द">✕ रद्द</button>${open?"":`<button type="button" class="tz-b" data-tzopen="${H(c.id)}">पूरा ›</button>`}</div></div>`}
function lineSVG(C){if(!C.length)return "";const W=Math.max(320,C.length*86+30);
  return `<div class="tz-tl" role="img" aria-label="गिनतियों की समय-रेखा"><svg viewBox="0 0 ${W} 108" width="${W}" height="108">${C.map((c,i)=>{const x=36+i*86,col=c.rows.every(r=>r.diff==null)?"var(--tz-mut)":c.short>0&&!c.ok?"var(--tz-bad)":"var(--tz-ok)";
    const mv=i?STZ.evs(STZ._days||[T()]).filter(e=>e.k!=="count"&&e.k!=="ok"&&e.ts>C[i-1].ts&&e.ts<c.ts).length:0;
    return `${i?`<line x1="${x-86+15}" y1="40" x2="${x-15}" y2="40" stroke="var(--tz-line)" stroke-width="3" stroke-dasharray="${mv?"0":"5 4"}"/>${mv?`<text x="${x-43}" y="32" text-anchor="middle" font-size="10" fill="var(--tz-mut)">${mv} हलचल</text>`:""}`:""}
      <circle cx="${x}" cy="40" r="14" fill="${col}"/><text x="${x}" y="45" text-anchor="middle" font-size="13" fill="#fff" font-weight="800">${c.loc==="dr"?"द":"गो"}</text>
      <text x="${x}" y="72" text-anchor="middle" font-size="11" font-weight="700" fill="var(--tz-ink)">${H(dd(c.ts))} ${H(tm(c.ts).replace(/^\S+ /,""))}</text>
      <text x="${x}" y="88" text-anchor="middle" font-size="10" fill="var(--tz-mut)">${H(String(c.bn||"").slice(0,10))}</text>
      ${c.short>0?`<text x="${x}" y="104" text-anchor="middle" font-size="11" font-weight="800" fill="var(--tz-bad)">−${H(RS(c.short))}</text>`:""}`}).join("")}</svg></div>`}
/* 📦 सामान-कार्ड (10-12 रात): बड़ी फोटो + 🔐 तिजोरी · 🏪 ऐप का स्टॉक · फ़र्क + गिनतियों का बार-ग्राफ़ */
const appQ=id=>{try{const v=S.pstock&&S.pstock[id];return v&&v.qty!=null?N(v.qty):null}catch(e){return null}};
function barsSVG(r,C){const P=C.map(c=>{const rr=c.rows.find(z=>z.id===r.id);return rr?{q:N(rr.got),t:c.ts,bad:rr.diff!=null&&rr.diff<-0.001}:null}).filter(Boolean).slice(-8);
  if(!P.length)return `<div class="tz-gr0">📊 गिनती होते ही यहाँ ग्राफ़ बनेगा</div>`;
  const mx=Math.max(...P.map(p=>p.q),1),W=P.length*38+8,Hh=74;
  return `<svg class="tz-gr" viewBox="0 0 ${W} ${Hh+28}" width="100%" height="${Hh+28}" preserveAspectRatio="xMinYMid meet" role="img" aria-label="${H(r.name)} की गिनतियाँ">${P.map((p,i)=>{const h=Math.max(3,Math.round(p.q/mx*Hh)),x0=6+i*38;
    return `<rect x="${x0}" y="${Hh-h+12}" width="28" height="${h}" rx="5" fill="${p.bad?"var(--tz-bad)":"var(--tz-ac)"}" opacity="${i===P.length-1?1:.55}"/><text x="${x0+14}" y="${Hh-h+8}" text-anchor="middle" font-size="10" font-weight="800" fill="var(--tz-ink)">${H(STZ.per(r.it)>1&&p.q>=STZ.per(r.it)?R3(p.q/STZ.per(r.it))+"प":String(R3(p.q)))}</text><text x="${x0+14}" y="${Hh+24}" text-anchor="middle" font-size="9" fill="var(--tz-mut)">${H(dd(p.t).replace(/\s.*$/,""))}</text>`}).join("")}</svg>`}
/* 📅 12-12 (विक्रम जी): दिन-वार — 2 दिन पहले / कल / आज, हर गिनती का समय और मात्रा, दिन के आख़िर में कितना घटा-बढ़ा */
const dLbl=d=>{const t=T();return d===t?"आज":d===dayAdd(t,-1)?"कल":d===dayAdd(t,-2)?"2 दिन पहले":d.slice(8,10)+"-"+d.slice(5,7)};
STZ.hist=function(id,x){x=x||STZ._last;if(!x)return [];const by={};for(const c of x.counts){if(!c.c||!(id in c.c))continue;(by[c.d]=by[c.d]||[]).push({ts:c.ts,loc:c.loc,q:N(c.c[id]),bn:c.bn||"",diff:(c.rows.find(r=>r.id===id)||{}).diff})}
  const D=Object.keys(by).sort();let prev=null;return D.map(d=>{const L=by[d].sort((a,b)=>a.ts-b.ts);const end={};L.forEach(z=>end[z.loc]=z.q);const tot=R3((end.dr||0)+(end.gd||0));
    const ch=prev==null?null:R3(tot-prev);prev=tot;return {d,lbl:dLbl(d),L,tot,ch}})};
const histHTML=(r,x)=>{const Hs=STZ.hist(r.id,x).slice(-4);if(!Hs.length)return "";
  return `<div class="tz-hi" aria-label="${H(r.name)} — दिन-वार गिनती">${Hs.map(h=>`<div class="tz-hd"><b>${H(h.lbl)}</b><span class="tz-hc">${h.L.map(z=>`<em class="${z.diff!=null&&z.diff<-0.001?"bad":""}">${H(tm(z.ts))} · ${z.loc==="dr"?"द":"गो"} ${H(STZ.fq(r.it,z.q))}</em>`).join("")}</span>
    <i class="${h.ch==null?"":h.ch<0?"dn":h.ch>0?"up":"eq"}">${h.ch==null?"":h.ch<0?"▼ "+H(STZ.fq(r.it,-h.ch))+" घटा":h.ch>0?"▲ "+H(STZ.fq(r.it,h.ch))+" बढ़ा":"= बराबर"}</i></div>`).join("")}</div>`};
function dayTab(x){const t=T(),D=[dayAdd(t,-2),dayAdd(t,-1),t];
  const rows=x.stock.map(r=>{const Hm={};STZ.hist(r.id,x).forEach(h=>Hm[h.d]=h);return {r,c:D.map(d=>Hm[d]||null)}});
  return `<p class="tz-tip">ℹ हर दिन की <b>आख़िरी गिनती</b> (दराज़ + गोदाम) और पिछले दिन से कितना घटा/बढ़ा। सामान दबाएँ = उस दिन की हर गिनती का समय।</p>
  <div class="tz-dt" role="table"><div class="tz-dr h" role="row"><span role="columnheader">सामान</span>${D.map(d=>`<span role="columnheader">${H(dLbl(d))}</span>`).join("")}</div>
  ${rows.map(({r,c})=>`<details class="tz-drw"><summary class="tz-dr" role="row"><span class="nm" role="cell"><b>${H(r.name)}</b></span>${c.map(h=>`<span role="cell">${h?`<b>${H(STZ.fq(r.it,h.tot))}</b>${h.ch!=null&&h.ch!==0?`<small class="${h.ch<0?"dn":"up"}">${h.ch<0?"▼":"▲"}${H(STZ.fq(r.it,Math.abs(h.ch)))}</small>`:""}<small>${h.L.length} बार</small>`:`<small>—</small>`}</span>`).join("")}</summary>${histHTML(r,x)}</details>`).join("")}</div>`}
function itemCard(r,x){const C=x.counts.filter(c=>c.c&&r.id in c.c),aq=appQ(r.id),vq=r.known?r.tot:null,df=aq!=null&&vq!=null?R3(vq-aq):null,p=STZ.per(r.it);
  const box=(cls,ic,lb,q,sm)=>`<div class="tz-k ${cls}"><small>${ic} ${lb}</small><b>${q==null?"—":H(STZ.fq(r.it,q))}</b><i>${H(sm||"")}</i></div>`;
  return `<div class="tz-it2${r.low?" low":""}"><div class="tz-phw"><button type="button" class="tz-ph lg" data-tzbig="${H(r.id)}" aria-label="${H(r.name)} की बड़ी फोटो">${photo(r.it)}</button><label class="tz-chph" role="button" tabindex="0">📸 फोटो बदलें<input type="file" accept="image/*" capture="environment" data-tzchph="${H(r.id)}" hidden></label></div><div class="tz-itb"><b>${H(r.name)}</b><small>${p>1?"1 पैकेट = "+p+" "+H(pu(r.it)):""}${r.days!=null?` · ≈ <b>${r.days}</b> दिन चलेगा`:""}</small></div>
    <div class="tz-k3">${box("v","🔐","तिजोरी",vq,r.known?"दराज़ "+(r.dr==null?"—":STZ.fq(r.it,r.dr))+" · गोदाम "+(r.gd==null?"—":STZ.fq(r.it,r.gd)):"गिनती नहीं")}${box("a","🏪","ऐप का स्टॉक",aq,aq==null?"स्टॉक नहीं डला":"बिल/खरीद से")}${df==null?box("d","⚖️","फ़र्क",null,"दोनों चाहिए"):box(df<-0.001?"d bad":df>0.001?"d up":"d ok","⚖️","फ़र्क",Math.abs(df),df<-0.001?"तिजोरी में कम":df>0.001?"तिजोरी में ज़्यादा":"बराबर ✓")}</div>
    ${barsSVG(r,C)}${histHTML(r,x)}</div>`}
function repBody(){const x=STZ._last;if(!x)return `<p class="tz-mut">हिसाब बन रहा है…</p>`;
  if(RP.tab==="line"){const C=x.counts.slice().reverse();
    const ins=x.moves.slice().reverse().slice(0,12);
    return `${lineSVG(x.counts.slice(-12))}${C.length?C.map(c=>countHTML(c,RP.open===c.id)).join(""):`<p class="tz-mut">अभी कोई गिनती नहीं — 🔢 दराज़ गिनें से शुरू करें</p>`}
      ${ins.length?`<h4 class="tz-h4">📥 हलचल</h4><ul class="tz-rows">${ins.map(m=>`<li><em class="tz-d na">${KIND[m.k][0]}</em><span><b>${H(KIND[m.k][1])}${m.note?" · "+H(m.note):""}</b><small>${H(dd(m.ts))} ${H(tm(m.ts))} · ${H(m.bn||"")} · ${Object.entries(m.c||{}).map(([id,q])=>H(nm(it_(id))||id)+" "+H(STZ.fq(it_(id),q))).join(", ")}</small></span><button type="button" class="tz-x" data-tzvoid="${H(m.id)}|${H(m.d)}" aria-label="रद्द">✕</button></li>`).join("")}</ul>`:""}`}
  if(RP.tab==="item"){return `<p class="tz-tip">ℹ 🔐 तिजोरी = दराज़ + गोदाम की आख़िरी गिनती · 🏪 ऐप = बिल/खरीद से ऐप का स्टॉक · ग्राफ़ = आख़िरी गिनतियाँ</p><div class="tz-items">${x.stock.map(r=>itemCard(r,x)).join("")}</div>`}
  if(RP.tab==="day")return dayTab(x);
  if(RP.tab==="low"){const L=x.stock.filter(r=>r.known).sort((a,b)=>(a.days==null?999:a.days)-(b.days==null?999:b.days));
    return `<p class="tz-tip">ℹ पिछले ${(STZ._bdays||[]).length} दिन की बिक्री से रोज़ की औसत — दराज़ + गोदाम मिलाकर।</p>
      <ul class="tz-rows">${L.map(r=>`<li class="${r.low?"low":""}"><em class="tz-d ${r.low?"bad":"ok"}">${r.days==null?"—":r.days+" दिन"}</em><span><b>${H(r.name)}</b><small>अभी ≈ ${H(STZ.fq(r.it,r.tot))} ${H(pu(r.it))} · रोज़ ≈ ${H(R3(r.perDay))}${r.min?" · कम से कम "+H(r.min):""}</small></span></li>`).join("")||"<p class='tz-mut'>पहले गिनती करें</p>"}</ul>
      <button type="button" class="big ghost" data-tzorder>📋 मँगाने की सूची (कॉपी)</button>`}
  if(RP.tab==="ppl"){const P=Object.entries(x.ppl).sort((a,b)=>b[1].short-a[1].short);
    return `<p class="tz-tip">ℹ कमी हमेशा <b>दो गिनतियों के बीच</b> होती है — पहली और दूसरी गिनती करने वाले, दोनों के नाम पर दिखती है। किसी एक पर सीधा दोष नहीं।</p>
      <ul class="tz-rows">${P.map(([n,a])=>`<li><em class="tz-d ${a.short>0?"bad":"ok"}">${a.short>0?RS(a.short):"✓"}</em><span><b>${H(n)}</b><small>${a.n} गिनती · ${a.links} बार कमी वाली कड़ी में</small></span></li>`).join("")||"<p class='tz-mut'>अभी कोई गिनती नहीं</p>"}</ul>`}
  if(RP.tab==="set")return setHTML();return ""}
function setHTML(){const c=STZ.cfg(),L=STZ.items(),q=(RP.sq||"").toLowerCase();
  const add=q?(S.items||[]).filter(i=>i&&!i.virtual&&!i.packOf&&i.active!==false&&!L.includes(i)&&(nm(i)+" "+(i.hi||"")+" "+(i.alias||"")).toLowerCase().includes(q)).slice(0,6):[];
  return `<div class="tz-set"><div class="tz-sr"><b>⏰ हर कितने घंटे गिनती</b><span>${[3,4,5].map(h=>`<button type="button" class="chip${c.hrs===h?" on":""}" data-tzhrs="${h}" aria-pressed="${c.hrs===h}">${h} घंटे</button>`).join("")}</span></div>
    <div class="tz-sr"><b>📦 गिनती में खुले पीस भी</b><span><button type="button" class="chip${c.loose?" on":""}" data-tzloose="1" aria-pressed="${c.loose}">हाँ</button><button type="button" class="chip${!c.loose?" on":""}" data-tzloose="0" aria-pressed="${!c.loose}">नहीं, सिर्फ़ पैकेट</button></span></div>
    <div class="tz-sr"><b>📸 दराज़ की फोटो ज़रूरी</b><span><button type="button" class="chip${c.ph?" on":""}" data-tzphreq="1" aria-pressed="${c.ph}">हाँ</button><button type="button" class="chip${!c.ph?" on":""}" data-tzphreq="0" aria-pressed="${!c.ph}">नहीं</button></span></div>
    <h4 class="tz-h4">🔐 तिजोरी की सूची (${L.length})</h4>
    <ul class="tz-rows">${L.map(it=>{const lc=STZ.locOf(it);return `<li class="tz-srow"><div class="tz-ph sm">${photo(it)}</div><span><b>${H(nm(it))}</b>
      <small><label>1 पैकेट = <input class="tz-mini" inputmode="numeric" data-tzper="${H(it.id)}" value="${STZ.per(it)||""}" aria-label="${H(nm(it))} एक पैकेट में पीस"> ${H(pu(it))}</label> · <label>कम से कम <input class="tz-mini" inputmode="numeric" data-tzmin="${H(it.id)}" value="${N(it.min)||""}" aria-label="${H(nm(it))} कम से कम"></label></small>
      <small>${[["both","दोनों"],["dr","दराज़"],["gd","गोदाम"]].map(([k,t])=>`<button type="button" class="chip sm${lc===k?" on":""}" data-tzlc="${H(it.id)}|${k}" aria-pressed="${lc===k}">${t}</button>`).join("")}</small></span>
      <button type="button" class="tz-x" data-tzrm="${H(it.id)}" aria-label="${H(nm(it))} सूची से हटाएँ">🙈</button></li>`}).join("")}</ul>
    <h4 class="tz-h4">➕ कीमती सामान जोड़ें (मगज, केसर, चाँदी वर्क…)</h4>
    <label class="tz-q"><span aria-hidden="true">🔍</span><input id="tzSQ" value="${H(RP.sq||"")}" placeholder="नाम लिखें" aria-label="कीमती सामान खोजें" autocomplete="off"></label>
    <ul class="tz-rows">${add.map(i=>`<li><div class="tz-ph sm">${photo(i)}</div><span><b>${H(nm(i))}</b><small>${H(i.hi||"")}</small></span><button type="button" class="tz-b" data-tzadd="${H(i.id)}">➕ जोड़ें</button></li>`).join("")}</ul>
    ${(S.items||[]).some(i=>+i.tz===-1)?`<p class="tz-mut">🙈 हटाए: ${(S.items||[]).filter(i=>+i.tz===-1).map(i=>`<button type="button" class="chip sm" data-tzadd="${H(i.id)}">${H(nm(i))} ↩</button>`).join(" ")}</p>`:""}</div>`}
STZ.report=async function(tab,open){if(!own())return;RP.tab=tab||"line";RP.open=open||"";const sh=document.getElementById("sheet");if(!sh)return;
  const draw=()=>{sh.innerHTML=`<div class="scrim" data-close><div class="sheet px tz-sh tz-rep" role="dialog" aria-label="तम्बाकू-तिजोरी का हिसाब"><div class="grab"></div>
    <div class="tz-sh-h">${VAULT}<b>तिजोरी का हिसाब</b><button type="button" class="tz-ib" data-tzwa aria-label="WhatsApp सार">📤</button><button class="x" data-close aria-label="बंद करें">✕</button></div>
    <div class="tz-rtabs" role="tablist">${[["line","🧭 गिनतियाँ"],["item","📦 सामान"],["day","📅 दिन-वार"],["low","📉 खत्म"],["ppl","👤 साथी"],["set","⚙️ सूची"]].map(([k,t])=>`<button type="button" role="tab" aria-selected="${RP.tab===k}" data-tzrt="${k}">${t}</button>`).join("")}</div>
    <div id="tzRepBody">${repBody()}</div></div></div>`;sh.onclick=e=>{if(e.target.matches("[data-close]"))closeSheet()}};
  draw();STZ._lastTs=0;await STZ.refreshOwner();const b=document.getElementById("tzRepBody");if(b){b.innerHTML=repBody();if(RP.open){const el=document.getElementById("tzc-"+RP.open);if(el)el.scrollIntoView({block:"start"})}}};
STZ.waText=function(){const x=STZ._last;if(!x)return "";const t=new Date();let s=`🔐 तम्बाकू-तिजोरी — ${t.toLocaleDateString("en-IN")}\nआज की कमी: ${x.shortToday>0?RS(x.shortToday):"₹0 ✓"} · गिनतियाँ: ${x.todayC.length}\n`;
  for(const c of x.todayC){s+=`\n${LOC[c.loc][0]} ${tm(c.ts)} · ${c.bn||""}${c.short>0?" · −"+RS(c.short):" ✓"}`;c.rows.filter(r=>r.diff!=null&&r.diff<-0.001).forEach(r=>{s+=`\n   − ${r.name}: होना ${STZ.fq(it_(r.id),r.exp)}, मिला ${STZ.fq(it_(r.id),r.got)} (${STZ.fq(it_(r.id),-r.diff)} कम)`})}
  const low=x.stock.filter(r=>r.low);if(low.length)s+=`\n\n📉 मँगाना है: `+low.map(r=>r.name+(r.days!=null?" ("+r.days+" दिन)":"")).join(", ");return s};
STZ.orderText=function(){const x=STZ._last;if(!x)return "";const L=x.stock.filter(r=>r.low||(r.days!=null&&r.days<=4));
  return `📋 मँगाने की सूची — ${new Date().toLocaleDateString("en-IN")}\n`+L.map((r,i)=>`${i+1}. ${r.name} — अभी ≈ ${STZ.fq(r.it,r.tot)} · ${r.days!=null?"≈"+r.days+" दिन":""}`).join("\n")};
const copy=(t,m)=>{STZ._copied=t;try{navigator.clipboard.writeText(t).then(()=>toast(m),()=>{try{SE.share?SE.share(t):toast(m)}catch(x){toast(m)}})}catch(x){toast(m)}};
const updItem=async(id,p)=>{const it=it_(id);if(it)Object.assign(it,p);try{if(!S.demo&&S.db)await S.db.collection("items").doc(id).set(p,{merge:true})}catch(e){toast("सेव नहीं हुआ — नेट देखें")}};
const setCfg=async p=>{S.settings.tz={...(S.settings.tz||{}),...p};try{if(!S.demo&&S.db)await S.db.doc("settings/main").set({tz:S.settings.tz},{merge:true})}catch(e){}};

/* ───────── क्लिक / टाइपिंग ───────── */
document.addEventListener("click",async e=>{const tq=e.target instanceof Element&&e.target.closest("[data-tzq]");if(tq){e.preventDefault();e.stopPropagation();
    if(own()){const c=document.getElementById("tzCard");if(c&&c.offsetParent){c.scrollIntoView({behavior:"smooth",block:"start"});c.classList.add("tz-flash");setTimeout(()=>c.classList.remove("tz-flash"),1600)}else STZ.report("line")}else STZ.count("dr");return}
  const t=e.target;if(!(t instanceof Element))return;let b;
  if((b=t.closest("[data-tzcount]"))){STZ.count(b.dataset.tzcount);return}
  if((b=t.closest("[data-tzmove]"))){STZ.move(b.dataset.tzmove);return}
  if((b=t.closest("[data-tzrep]"))&&own()){STZ.report("line",b.dataset.tzrep||"");return}
  if(t.closest("[data-tzset]")&&own()){STZ.report("set");return}
  if(!t.closest(".tz-sh"))return;
  if((b=t.closest("[data-tzloc]"))){CS.loc=b.dataset.tzloc;drawCount();return}
  if((b=t.closest("[data-tzslot]"))){CS.slot=b.dataset.tzslot;document.querySelectorAll("[data-tzslot]").forEach(x=>{const on=x===b;x.classList.toggle("on",on);x.setAttribute("aria-pressed",on)});return}
  if((b=t.closest("[data-tzmloc]"))){MS.loc=b.dataset.tzmloc;drawMove();return}
  if((b=t.closest("[data-tzwhy]"))){MS.why=b.dataset.tzwhy;document.querySelectorAll("[data-tzwhy]").forEach(x=>{const on=x===b;x.classList.toggle("on",on);x.setAttribute("aria-pressed",on)});return}
  if((b=t.closest("[data-tzst]"))){const [id,k,d]=b.dataset.tzst.split("|");const box=t.closest(".tz-sh").querySelector(`[data-tzv="${CSS.escape(id+"|"+k)}"]`);if(!box)return;
    const v=Math.max(0,N(box.value)+N(d));box.value=String(v);box.dispatchEvent(new Event("input",{bubbles:true}));return}
  if((b=t.closest("[data-tzzero]"))){const id=b.dataset.tzzero;t.closest(".tz-sh").querySelectorAll(`[data-tzv^="${CSS.escape(id)}|"]`).forEach(x=>{x.value="0";x.dispatchEvent(new Event("input",{bubbles:true}))});return}
  if(t.closest("[data-tzsave]")){STZ.saveCount();return}
  if(t.closest("[data-tzmsave]")){STZ.saveMove();return}
  if(!own())return;
  if((b=t.closest("[data-tzbig]"))){const it=it_(b.dataset.tzbig);const im=b.querySelector("img");if(!im)return;const o=document.createElement("div");o.className="tz-big";o.setAttribute("role","dialog");o.setAttribute("aria-label",nm(it)+" की फोटो");
    o.innerHTML=`<img src="${H(im.src)}" alt="${H(nm(it))}"><b>${H(nm(it))}</b><button type="button" class="tz-b">✕ बंद</button>`;o.onclick=()=>o.remove();document.body.appendChild(o);return}
  if((b=t.closest("[data-tzrt]"))){RP.tab=b.dataset.tzrt;document.querySelectorAll("[data-tzrt]").forEach(x=>x.setAttribute("aria-selected",x===b));const r=document.getElementById("tzRepBody");if(r)r.innerHTML=repBody();return}
  if((b=t.closest("[data-tzopen]"))){RP.open=RP.open===b.dataset.tzopen?"":b.dataset.tzopen;const r=document.getElementById("tzRepBody");if(r)r.innerHTML=repBody();return}
  if((b=t.closest("[data-tzok]"))){const note=(typeof prompt==="function"?prompt("नोट (चाहें तो) — जैसे: ग्राहक को उधार दिया","")||"":"");STZ.put({k:"ok",ref:b.dataset.tzok,ts:Date.now(),by:S.uid||"",bn:who(),note:note.slice(0,80)});STZ._last=STZ.calc();const r=document.getElementById("tzRepBody");if(r)r.innerHTML=repBody();return}
  if((b=t.closest("[data-tzvoid]"))){const [id,d]=b.dataset.tzvoid.split("|");if(typeof confirm==="function"&&!confirm("यह गिनती/हलचल रद्द करें? (मिटेगी नहीं, बस हिसाब से हटेगी)"))return;
    STZ.put({id,void:true,voidTs:Date.now(),voidBy:who()},d);STZ._last=STZ.calc();const r=document.getElementById("tzRepBody");if(r)r.innerHTML=repBody();return}
  if((b=t.closest("[data-tzph2]"))){const [ph,d]=b.dataset.tzph2.split("|");let u=(STZ._ph||{})[ph]||"";
    if(!u&&!S.demo&&S.db){try{const s=await S.db.doc("days/"+d+"/meta/"+ph).get();u=s&&s.exists?(s.data()||{}).u:""}catch(x){}}
    if(!u){toast("फोटो नहीं मिली");return}const w=document.createElement("div");w.className="tz-phv";w.innerHTML=`<img src="${H(u)}" alt="दराज़ की फोटो"><button type="button" aria-label="बंद करें">✕</button>`;w.onclick=()=>w.remove();document.body.appendChild(w);return}
  if(t.closest("[data-tzwa]")){copy(STZ.waText(),"📋 सार कॉपी — WhatsApp में चिपकाएँ");return}
  if(t.closest("[data-tzorder]")){copy(STZ.orderText(),"📋 मँगाने की सूची कॉपी");return}
  if((b=t.closest("[data-tzhrs]"))){await setCfg({hrs:+b.dataset.tzhrs});const r=document.getElementById("tzRepBody");if(r)r.innerHTML=repBody();return}
  if((b=t.closest("[data-tzloose]"))){await setCfg({loose:b.dataset.tzloose==="1"});const r=document.getElementById("tzRepBody");if(r)r.innerHTML=repBody();return}
  if((b=t.closest("[data-tzphreq]"))){await setCfg({ph:b.dataset.tzphreq==="1"});const r=document.getElementById("tzRepBody");if(r)r.innerHTML=repBody();return}
  if((b=t.closest("[data-tzlc]"))){const [id,k]=b.dataset.tzlc.split("|");await updItem(id,{tzLoc:k});const r=document.getElementById("tzRepBody");if(r)r.innerHTML=repBody();return}
  if((b=t.closest("[data-tzrm]"))){await updItem(b.dataset.tzrm,{tz:-1});const r=document.getElementById("tzRepBody");if(r)r.innerHTML=repBody();return}
  if((b=t.closest("[data-tzadd]"))){await updItem(b.dataset.tzadd,{tz:1});RP.sq="";const r=document.getElementById("tzRepBody");if(r)r.innerHTML=repBody();toast("✓ तिजोरी की सूची में जुड़ा");return}
},true);
document.addEventListener("input",e=>{const t=e.target;if(!(t instanceof Element)||!t.closest(".tz-sh"))return;
  if(t.matches("[data-tzv]")){const [id,k]=t.dataset.tzv.split("|");const moving=!!document.querySelector("[data-tzmsave]");const V=moving?MS.v:CS.v;
    const v=V[id]||(V[id]={p:"",l:""});v[k]=String(t.value).replace(/[^\d.]/g,"");if(t.value!==v[k])t.value=v[k];
    const row=t.closest(".tz-row");if(row){row.classList.toggle("fill",v.p!==""||v.l!=="");row.classList.remove("miss")}
    const n=document.getElementById("tzN");if(n){if(moving)n.textContent=Object.keys(MS.v).filter(x=>{const it=it_(x);return it&&N(qOf(it,MS.v[x]))>0}).length+" सामान";else{const L=STZ.items(CS.loc);n.textContent=L.filter(it=>qOf(it,CS.v[it.id])!=null).length+"/"+L.length}}return}
  if(t.id==="tzQ"){MS.q=t.value;const p=t.selectionStart;drawMove();const q=document.getElementById("tzQ");if(q){q.focus();try{q.setSelectionRange(p,p)}catch(x){}}return}
  if(t.id==="tzSQ"&&own()){RP.sq=t.value;const p=t.selectionStart;const r=document.getElementById("tzRepBody");if(r)r.innerHTML=repBody();const q=document.getElementById("tzSQ");if(q){q.focus();try{q.setSelectionRange(p,p)}catch(x){}}return}
});
document.addEventListener("change",async e=>{const t=e.target;if(!(t instanceof Element))return;
  if(t.matches("[data-tzph]")){const f=t.files&&t.files[0];if(!f)return;try{CS.phUrl=window.SPH&&SPH.compress?await SPH.compress(f):await new Promise(r=>{const fr=new FileReader();fr.onload=()=>r(fr.result);fr.readAsDataURL(f)})}catch(x){toast("फोटो नहीं बनी");return}drawCount();return}
  if(t.matches("[data-tzchph]")&&own()){const f=t.files&&t.files[0],it=it_(t.dataset.tzchph);if(!f||!it)return;
    if(!(window.SUD&&SUD.photo)){toast("फोटो बदलना अभी नहीं हो पाया — ऐप अपडेट करें");return}
    toast("📸 फोटो लग रही है…");const ok=await SUD.photo(it,f);if(ok){it.photoSrc="shop";toast("✓ नई फोटो लग गई");const r=document.getElementById("tzRepBody");if(r)r.innerHTML=repBody()}return}
  if(t.matches("[data-tzper]")&&own()){const v=Math.round(N(t.value));await updItem(t.dataset.tzper,{perPack:v>1?v:0});toast("✓ 1 पैकेट = "+(v>1?v:"—"));return}
  if(t.matches("[data-tzmin]")&&own()){await updItem(t.dataset.tzmin,{min:N(t.value)});toast("✓ कम से कम "+N(t.value));return}
});

/* ───────── जुड़ाव: दिन का हिसाब, ☰ सब काम, याद ───────── */
const hook=()=>{if(window.SR&&SR.quickStripHTML&&!SR.quickStripHTML._tz){const q=SR.quickStripHTML;SR.quickStripHTML=function(){let h=q.apply(this,arguments);try{const du=STZ.due(),hot=du&&du.k!=="next";
      h=h.replace('<div class="qstrip">','<div class="qstrip qs5">').replace(/<\/div>\s*$/,`<button type="button" data-tzq class="tz-qb${hot?" hot":""}" aria-label="तम्बाकू-तिजोरी">${hot?"<i class=\"tz-dot\"></i>":""}🔐<span>तिजोरी</span></button></div>`)}catch(e){}return h};SR.quickStripHTML._tz=1}
  if(window.SG&&SG.dayHTML&&!SG.dayHTML._tz){const o=SG.dayHTML;SG.dayHTML=function(){let a="";try{a=STZ.cardHTML()}catch(e){}return a+o.apply(this,arguments)};SG.dayHTML._tz=1}
  if(window.SMN&&SMN.ACTS&&!SMN.ACTS.some(a=>a.k==="tz")){SMN.ACTS.push({k:"tz",i:"🔐",t:"तम्बाकू गिनती",d:"दराज़ / गोदाम के पैकेट गिनें · इन · माल आया",g:"roz",run:()=>STZ.count("dr"),need:"STZ",kw:"tambaku tobacco cigarette sigret gutkha vimal bidi tijori ginti गिनती तम्बाकू सिगरेट विमल केसर kesar magaj"});
    SMN.ACTS.push({k:"tzr",i:"📊",t:"तिजोरी का हिसाब",d:"तम्बाकू/कीमती — कमी, किसके समय, कब खत्म",g:"malik",run:()=>STZ.report("line"),need:"STZO",kw:"tambaku hisab kami chori tijori report"})}};
Object.defineProperty(window,"STZO",{get:()=>own()?STZ:undefined,configurable:true});
hook();setTimeout(hook,800);window.addEventListener("load",()=>setTimeout(hook,0));
/* याद: ऐप खुला हो तो हर 5 मिनट — समय पर एक बार toast (हर खाने में एक बार) */
STZ.tick=function(){try{if(typeof S==="undefined"||!S.db&&!S.demo||(typeof biller==="function"&&!biller()&&!own()))return;STZ.listen();const du=STZ.due();
  const c=document.getElementById("tzCard");if(c){c.classList.toggle("hot",!!du&&du.k!=="next");c.classList.toggle("late",!!du&&!!du.late)}
  if(!du||du.k==="next")return;const key=T()+"|"+du.k+"|"+(STZ.lastCount("dr")||{}).ts;if(LSg("se_tzN","")===key)return;LSs("se_tzN",key);
  if(document.querySelector(".tz-sh"))return;/* ऑडिट-2 बात 22: तिजोरी-कार्ड स्क्रीन पर दिख रहा हो तो ऊपर की पट्टी (toast) नहीं — वह "दिन का हिसाब" का शीर्षक ढक देती थी, कार्ड पहले से बताता है */if(S.tab==="day"||c&&c.offsetParent)return;(toast.soft||toast)("🔐 "+du.t.replace(/^\S+\s/,"")+" — 2 मिनट लगेंगे",4500)}catch(e){}};
setInterval(STZ.tick,5*60000);setTimeout(STZ.tick,9000);window.addEventListener("online",()=>{try{STZ.flush()}catch(e){}});

const css=document.createElement("style");css.textContent=`
.tz-card,.tz-sh,.tz-phv{--tz-ac:#4338ca;--tz-acs:#eef0ff;--tz-bad:#c42f28;--tz-badb:#fdecea;--tz-ok:#15803d;--tz-okb:#e7f6ec;--tz-up:#a16207;--tz-upb:#fdf6dd;--tz-ink:var(--ink,#14162b);--tz-mut:var(--muted,#696d86);--tz-line:var(--line,#e3e5f0);--tz-sf:var(--surface,#fff)}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]) :is(.tz-card,.tz-sh,.tz-phv){--tz-ac:#a5b4fc;--tz-acs:#1b1d3a;--tz-bad:#ff8a80;--tz-badb:#3a1514;--tz-ok:#6ee7a0;--tz-okb:#0f2a1a;--tz-up:#fcd34d;--tz-upb:#33290a}}
:root[data-theme="dark"] :is(.tz-card,.tz-sh,.tz-phv){--tz-ac:#a5b4fc;--tz-acs:#1b1d3a;--tz-bad:#ff8a80;--tz-badb:#3a1514;--tz-ok:#6ee7a0;--tz-okb:#0f2a1a;--tz-up:#fcd34d;--tz-upb:#33290a}
html body .qstrip.qs5{grid-template-columns:repeat(5,1fr);gap:6px}html body .qstrip.qs5 button span{font-size:11.5px;line-height:1.15;text-align:center}
.tz-qb{position:relative}.tz-qb .tz-dot{position:absolute;top:6px;right:8px;width:9px;height:9px;border-radius:50%;background:var(--chili,#c42f28)}
.tz-flash{outline:3px solid var(--tz-ac);outline-offset:2px;transition:outline-color 1.5s}
.tz-it2{display:grid;grid-template-columns:136px 1fr;gap:10px 12px;padding:12px;border-radius:16px;border:1.5px solid var(--tz-line);background:var(--tz-sf);margin:0 0 10px}
.tz-it2.low{border-color:var(--tz-bad)}
.tz-it2 .tz-itb b{display:block;font-size:15px;line-height:1.25}.tz-it2 .tz-itb small{color:var(--tz-mut);font-size:12.5px}
.tz-it2 .tz-ph.lg{grid-area:auto;width:136px;height:136px;border-radius:16px;padding:0;border:1.5px solid var(--tz-line);cursor:zoom-in}.tz-it2 .tz-ph.lg img{width:100%;height:100%;object-fit:contain;background:#fff}
.tz-phw{display:grid;gap:6px;align-content:start}.tz-chph{display:flex;align-items:center;justify-content:center;min-height:38px;border-radius:10px;border:1.5px solid var(--tz-line);background:var(--tz-sf);font-size:12.5px;font-weight:700;cursor:pointer}
.tz-big{position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.88);display:grid;place-items:center;align-content:center;gap:10px;padding:16px}.tz-big img{max-width:96vw;max-height:76vh;object-fit:contain;border-radius:14px;background:#fff}.tz-big b{color:#fff;font-size:17px;text-align:center}
.tz-hi{grid-column:1/-1;display:grid;gap:4px;margin-top:2px}.tz-hd{display:grid;grid-template-columns:78px minmax(0,1fr) auto;gap:6px;align-items:center;border-top:1px dashed var(--tz-line);padding-top:4px}
.tz-hd>b{font-size:12.5px}.tz-hc{display:flex;flex-wrap:wrap;gap:4px}.tz-hc em{font-style:normal;font-size:11.5px;font-weight:700;padding:2px 6px;border-radius:8px;background:var(--tz-acs);white-space:nowrap}.tz-hc em.bad{background:var(--tz-bad);color:#fff}
.tz-hd>i,.tz-dr small.dn,.tz-dr small.up{font-style:normal;font-size:11.5px;font-weight:800;white-space:nowrap}.tz-hd>i.dn,.tz-dr .dn{color:var(--tz-bad)}.tz-hd>i.up,.tz-dr .up{color:var(--tz-ok)}.tz-hd>i.eq{color:var(--tz-mut)}
.tz-dt{display:grid;gap:4px}.tz-dr{display:grid;grid-template-columns:minmax(0,1.5fr) repeat(3,minmax(0,1fr));gap:4px;align-items:center;padding:6px 8px;border-radius:10px;background:var(--tz-sf);border:1px solid var(--tz-line);list-style:none;cursor:pointer;min-height:44px}
.tz-dr::-webkit-details-marker{display:none}.tz-dr.h{background:none;border:0;font-size:12px;font-weight:800;color:var(--tz-mut);cursor:default;min-height:0}.tz-dr>span{display:grid;text-align:center;min-width:0}.tz-dr>span.nm{text-align:left}.tz-dr .nm b{font-size:13px;line-height:1.2;overflow-wrap:anywhere}
.tz-dr>span>b{font-size:13.5px}.tz-dr small{font-size:10.5px;color:var(--tz-mut)}.tz-drw[open]>.tz-dr{border-color:var(--tz-ac)}.tz-drw>.tz-hi{padding:4px 6px 8px}
.tz-k3{grid-column:1/-1;display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
.tz-k{border-radius:12px;padding:7px 8px;background:var(--tz-acs);display:grid;gap:1px;min-width:0}
.tz-k small{font-size:11.5px;font-weight:800;color:var(--tz-mut)}.tz-k b{font-size:17px;line-height:1.2;color:var(--tz-ink)}.tz-k i{font-style:normal;font-size:10.5px;color:var(--tz-mut);overflow-wrap:anywhere}
.tz-k.a{background:var(--tz-upb)}.tz-k.d.ok{background:var(--tz-okb)}.tz-k.d.ok b{color:var(--tz-ok)}.tz-k.d.bad{background:var(--tz-badb)}.tz-k.d.bad b{color:var(--tz-bad)}.tz-k.d.up b{color:var(--tz-up)}
.tz-gr{grid-column:1/-1;display:block;max-width:100%}.tz-gr0{grid-column:1/-1;font-size:12px;color:var(--tz-mut);padding:8px;border:1.5px dashed var(--tz-line);border-radius:10px;text-align:center}
.tz-vault{width:34px;height:34px;flex:none;color:var(--tz-ac)}
html body .tz-card{border:1.5px solid var(--tz-line);border-left:5px solid var(--tz-ac);overflow:hidden}
html body .tz-card.hot{border-left-color:#d97706;animation:tzPulse 1.6s ease-in-out 3}
html body .tz-card.late{border-left-color:var(--tz-bad)}
@keyframes tzPulse{50%{box-shadow:0 0 0 4px rgba(217,119,6,.25)}}
.tz-h,.tz-sh-h{display:flex;align-items:center;gap:10px}.tz-h>div{flex:1;min-width:0}.tz-h b,.tz-sh-h b{font-size:16px;font-weight:900;color:var(--tz-ink)}.tz-sh-h b{flex:1}
.tz-h small{display:block;font-size:12.5px;color:var(--tz-mut);line-height:1.35}
.tz-ib{min-width:40px;min-height:40px;border-radius:10px;border:1.5px solid var(--tz-line);background:var(--tz-sf);color:var(--tz-ink);font-size:17px;cursor:pointer}
.tz-due{margin:8px 0 0;padding:8px 10px;border-radius:10px;font-weight:800;font-size:13.5px;background:var(--tz-acs);color:var(--tz-ac)}
.tz-due.due,.tz-due.am{background:var(--tz-upb);color:var(--tz-up)}.tz-card.late .tz-due,.tz-due.night{background:var(--tz-badb);color:var(--tz-bad)}
.tz-kpi{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:8px 0 0}.tz-kpi>div{border-radius:10px;background:var(--tz-acs);padding:7px 8px;min-width:0}
.tz-kpi small{display:block;font-size:11.5px;color:var(--tz-mut);font-weight:700}.tz-kpi b{font:800 18px/1.2 "Baloo 2",system-ui;color:var(--tz-ink);font-variant-numeric:tabular-nums}
.tz-kpi .bad{background:var(--tz-badb)}.tz-kpi .bad b{color:var(--tz-bad)}.tz-kpi .ok b{color:var(--tz-ok)}.tz-kpi .warn{background:var(--tz-upb)}
.tz-alert{display:block;width:100%;text-align:left;margin:6px 0 0;padding:8px 10px;border-radius:10px;border:0;background:var(--tz-badb);color:var(--tz-bad);font-weight:800;font-size:13.5px;line-height:1.35;cursor:pointer;min-height:40px}
.tz-alert small{display:block;font-weight:700;font-size:12px;opacity:.9}
.tz-acts{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0 0}
.tz-go,.tz-go2,.tz-b{min-height:40px;padding:0 12px;border-radius:10px;font-weight:800;font-size:13.5px;cursor:pointer;border:1.5px solid var(--tz-line);background:var(--tz-sf);color:var(--tz-ink)}
.tz-go{background:var(--tz-ac);border-color:var(--tz-ac);color:#fff;flex:1 1 100%;min-height:46px;font-size:15px}
:root[data-theme="dark"] .tz-go{color:#0b0c1a}@media (prefers-color-scheme:dark){:root:not([data-theme="light"]) .tz-go{color:#0b0c1a}}
.tz-go2{background:var(--tz-acs);color:var(--tz-ac);border-color:transparent}
.tz-b.bad{box-shadow:0 0 0 2px var(--tz-bad)}
.tz-mut{font-size:13px;color:var(--tz-mut);margin:6px 2px}
.tz-sh{padding-bottom:max(10px,env(safe-area-inset-bottom))}
.tz-tabs,.tz-rtabs{display:flex;gap:4px;margin:10px 0 6px;padding:3px;border-radius:12px;background:var(--tz-acs)}
.tz-tabs button,.tz-rtabs button{flex:1;min-height:40px;border:0;border-radius:9px;background:transparent;color:var(--tz-mut);font-weight:800;font-size:13.5px;cursor:pointer;white-space:nowrap;padding:0 4px}
.tz-rtabs button{font-size:12.5px}
.tz-rtabs{display:grid;grid-template-columns:repeat(3,minmax(0,1fr))}.tz-rtabs button{font-size:13px}
.tz-tabs [aria-selected="true"],.tz-rtabs [aria-selected="true"]{background:var(--tz-sf);color:var(--tz-ac);box-shadow:0 1px 3px rgba(0,0,0,.12)}
.tz-slots{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding:2px 1px 4px}.tz-slots::-webkit-scrollbar{display:none}.tz-slots .chip{flex:none;min-height:38px;font-weight:800}
.tz-tip{font-size:12.5px;color:var(--tz-mut);margin:6px 2px;line-height:1.45}
.tz-list{display:flex;flex-direction:column;gap:6px;margin:4px 0}
.tz-row{display:grid;grid-template-columns:84px 1fr;grid-template-areas:"ph nm" "in in";gap:6px 10px;padding:8px;border-radius:14px;border:1.5px solid var(--tz-line);background:var(--tz-sf)}
@media (min-width:520px){.tz-row{grid-template-columns:84px 1fr auto;grid-template-areas:"ph nm in"}}
.tz-row.fill{border-color:var(--tz-ok);background:linear-gradient(90deg,var(--tz-okb),var(--tz-sf) 40%)}
.tz-row.miss{border-color:var(--tz-bad);box-shadow:0 0 0 2px var(--tz-badb)}
.tz-ph{grid-area:ph;width:84px;height:84px;border-radius:14px;overflow:hidden;background:var(--tz-acs);display:grid;place-items:center;flex:none}
.tz-ph.sm{width:56px;height:56px;border-radius:12px}.tz-ph img{width:100%;height:100%;object-fit:contain;background:#fff}.tz-ph i{font-style:normal;font-size:40px}.tz-ph.sm i{font-size:26px}
.tz-nm{grid-area:nm;min-width:0;display:flex;flex-direction:column;justify-content:center}.tz-nm b{font-size:14.5px;font-weight:800;color:var(--tz-ink);word-break:break-word}
.tz-nm small{font-size:12px;color:var(--tz-mut);font-weight:700}
.tz-zero{align-self:flex-start;margin-top:3px;min-height:30px;padding:0 9px;border-radius:999px;border:1px dashed var(--tz-mut);background:transparent;color:var(--tz-mut);font-size:12px;font-weight:800;cursor:pointer}
.tz-ins{grid-area:in;display:flex;gap:6px}
.tz-in{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}.tz-in small{font-size:11.5px;font-weight:800;color:var(--tz-mut);padding-left:2px}
.tz-in span{display:flex;align-items:stretch;border-radius:12px;border:2px solid var(--tz-ac);background:var(--tz-acs);overflow:hidden;min-height:52px}
.tz-in button{flex:none;width:42px;border:0;background:transparent;color:var(--tz-ac);font:900 22px/1 system-ui;cursor:pointer}
.tz-in input{flex:1;min-width:0;width:100%;border:0;outline:0;background:transparent;text-align:center;color:var(--tz-ink);font:800 24px/1.1 "Baloo 2",system-ui;font-variant-numeric:tabular-nums;padding:0}
.tz-in input::placeholder{color:var(--tz-mut);opacity:.6}
.tz-phbox{display:flex;align-items:center;gap:10px;margin:8px 0 0}.tz-phbox img{width:64px;height:64px;border-radius:12px;object-fit:cover}
.tz-phb{display:inline-flex;align-items:center;flex:1;justify-content:center}
.tz-q{display:flex;align-items:center;gap:6px;min-height:44px;margin:6px 0;padding:0 10px;border-radius:12px;border:1.5px solid var(--tz-line);background:var(--tz-sf)}
.tz-q input{flex:1;min-width:0;border:0;outline:0;background:transparent;color:var(--tz-ink);font:700 15px inherit;min-height:40px}
.tz-foot{position:sticky;bottom:0;padding:10px 0 0;background:linear-gradient(transparent,var(--tz-sf) 30%)}.tz-foot .big{width:100%;min-height:50px}
.tz-foot .big span{opacity:.85;font-weight:700;margin-left:4px}
.tz-okbig{display:flex;flex-direction:column;align-items:center;text-align:center;gap:4px;padding:16px 8px}.tz-okbig .tz-vault{width:56px;height:56px;color:var(--tz-ok)}
.tz-okbig b{font-size:20px;color:var(--tz-ok)}.tz-okbig span{font-size:13.5px;color:var(--tz-ink);font-weight:700}.tz-okbig small{font-size:13px;color:var(--tz-mut)}
.tz-tl{overflow-x:auto;margin:6px -2px 8px;padding:4px 0;border-radius:12px;background:var(--tz-acs);scrollbar-width:thin}
.tz-tl svg{display:block}
.tz-cnt{border:1.5px solid var(--tz-line);border-radius:14px;padding:10px;margin:0 0 8px;background:var(--tz-sf)}
.tz-cnt.bad{border-color:var(--tz-bad);background:linear-gradient(180deg,var(--tz-badb),var(--tz-sf) 60px)}
.tz-ch{display:grid;grid-template-columns:1fr auto;gap:0 8px}.tz-ch b{font-size:14px;color:var(--tz-ink)}.tz-ch small{grid-column:1;font-size:12px;color:var(--tz-mut)}
.tz-rs{grid-row:1/span 2;grid-column:2;align-self:center;font-style:normal;font:800 17px "Baloo 2",system-ui;color:var(--tz-bad)}.tz-rs.ok{color:var(--tz-ok);font-size:14px}
.tz-warn{margin:6px 0 0;padding:6px 8px;border-radius:9px;background:var(--tz-upb);color:var(--tz-up);font-size:12.5px;font-weight:700;line-height:1.4}
.tz-rows{list-style:none;margin:6px 0 0;padding:0}.tz-rows li{display:flex;gap:8px;align-items:center;padding:7px 0;border-top:1px solid var(--tz-line)}
.tz-rows li>span{flex:1;min-width:0}.tz-rows li b{display:block;font-size:13.5px;color:var(--tz-ink);word-break:break-word}.tz-rows li small{display:block;font-size:12px;color:var(--tz-mut);line-height:1.45}
.tz-rows li small b{display:inline;font-size:12px}.tz-rows b.bad{color:var(--tz-bad)}.tz-rows b.up{color:var(--tz-up)}
.tz-d{flex:none;min-width:54px;text-align:center;font-style:normal;font-weight:900;font-size:12.5px;padding:5px 6px;border-radius:8px}
.tz-d.bad{background:var(--tz-badb);color:var(--tz-bad)}.tz-d.ok{background:var(--tz-okb);color:var(--tz-ok)}.tz-d.up{background:var(--tz-upb);color:var(--tz-up)}.tz-d.na{background:var(--tz-acs);color:var(--tz-ac)}
.tz-cact{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 0}.tz-cact .tz-b{min-height:38px;font-size:12.5px}.tz-okn{font-size:12.5px;font-weight:800;color:var(--tz-ok);align-self:center}
.tz-x{flex:none;min-width:40px;min-height:40px;border-radius:10px;border:1px solid var(--tz-line);background:transparent;color:var(--tz-mut);cursor:pointer;font-size:15px}
.tz-h4{font-size:14px;margin:12px 2px 2px;color:var(--tz-ink)}
.tz-items{display:flex;flex-direction:column;gap:6px}.tz-it{display:flex;gap:10px;padding:8px;border-radius:12px;border:1.5px solid var(--tz-line);background:var(--tz-sf)}
.tz-it.low{border-color:var(--tz-bad)}.tz-itb{flex:1;min-width:0}.tz-itb b{font-size:14px;color:var(--tz-ink)}.tz-itb small{display:block;font-size:12px;color:var(--tz-mut)}
.tz-chain{display:flex;flex-wrap:wrap;gap:3px;align-items:center;margin-top:4px}.tz-chain u{text-decoration:none;color:var(--tz-mut)}
.tz-cc{font-size:11.5px;font-weight:800;padding:3px 6px;border-radius:7px;background:var(--tz-acs);color:var(--tz-ink);font-variant-numeric:tabular-nums}.tz-cc i{font-style:normal}
.tz-cc.bad{background:var(--tz-badb);color:var(--tz-bad)}.tz-cc.ok{background:var(--tz-okb)}.tz-cc.up{background:var(--tz-upb);color:var(--tz-up)}
.tz-rows li.low b{color:var(--tz-bad)}
.tz-set .tz-sr{display:flex;flex-wrap:wrap;gap:6px;align-items:center;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--tz-line)}.tz-sr b{font-size:13.5px;color:var(--tz-ink)}
.tz-sr span{display:flex;gap:5px}.tz-sr .chip{min-height:38px;font-weight:800}
.tz-srow small{display:flex!important;flex-wrap:wrap;gap:4px;align-items:center;margin-top:3px}
.tz-mini{width:52px;min-height:38px;border-radius:8px;border:1.5px solid var(--tz-line);background:var(--tz-acs);color:var(--tz-ink);text-align:center;font:800 15px inherit}
.chip.sm{min-height:38px;padding:0 10px;font-size:12px}
.tz-phv{position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.88);display:grid;place-items:center}.tz-phv img{max-width:96vw;max-height:86vh;border-radius:12px}
.tz-phv button{position:absolute;top:14px;right:14px;min-width:44px;min-height:44px;border-radius:50%;border:0;background:#fff;font-size:18px}
`;document.head.appendChild(css);
})();
