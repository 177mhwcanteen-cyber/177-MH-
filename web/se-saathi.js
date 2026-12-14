/* 👀 साथी-निगरानी + 🗑️ खाता हमेशा के लिए हटाना (10-12-2026, विक्रम जी) — window.SSW
   ब्योरा docs/साथी-निगरानी-और-खाता-हटाना-प्रॉम्प्ट-10-12.txt
   ⛔ साथी के पुराने बिल/हिसाब कभी नहीं मिटते — सिर्फ़ लॉगिन रास्ता (staffIndex) और लाइव डिब्बा (presence) हटता है। */
(function(){
"use strict";
const SSW=window.SSW={};
const H=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const RS=n=>"₹"+(Math.round((+n||0)*100)/100).toLocaleString("en-IN");
const TM=ts=>{try{return new Date(ts).toLocaleTimeString("hi-IN",{hour:"2-digit",minute:"2-digit"})}catch(e){return ""}};
const DT=ts=>{try{return new Date(ts).toLocaleDateString("hi-IN",{day:"numeric",month:"short"})}catch(e){return ""}};
const TODAY=()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
SSW.ago=ts=>{if(!ts)return "—";const m=Math.round((Date.now()-ts)/60000);if(m<1)return "अभी";if(m<60)return m+" मिनट पहले";const h=Math.round(m/60);if(h<24)return h+" घंटे पहले";return Math.round(h/24)+" दिन पहले"};
const own=()=>typeof S!=="undefined"&&!!S.isOwner;
const db=()=>typeof S!=="undefined"?S.db:null;

/* ---------------- साथी के फोन पर: काम का लेखा ---------------- */
const AK=()=>"se_act_"+((typeof S!=="undefined"&&S.uid)||"x");
SSW.acts=()=>{try{return JSON.parse(localStorage.getItem(AK())||"[]")}catch(e){return []}};
SSW.log=function(t){try{const a=SSW.acts();const last=a[a.length-1];if(last&&last.t===t&&Date.now()-last.ts<20000)return;a.push({t:String(t).slice(0,70),ts:Date.now()});while(a.length>30)a.shift();localStorage.setItem(AK(),JSON.stringify(a))}catch(e){}};
SSW.day1=()=>{const k="se_day1_"+TODAY();try{let v=+localStorage.getItem(k)||0;if(!v){v=Date.now();localStorage.setItem(k,String(v))}return v}catch(e){return Date.now()}};
let IP={v:"",ts:0};try{IP=JSON.parse(localStorage.getItem("se_ip")||"{}")||IP}catch(e){}
SSW.ip=async function(force){if(!force&&IP.v&&Date.now()-IP.ts<30*60000)return IP.v;if(navigator.onLine===false)return IP.v||"";
  try{const c=new AbortController(),t=setTimeout(()=>c.abort(),5000);const r=await fetch("https://api.ipify.org?format=json",{signal:c.signal,cache:"no-store"});clearTimeout(t);const j=await r.json();if(j&&j.ip){IP={v:String(j.ip),ts:Date.now()};try{localStorage.setItem("se_ip",JSON.stringify(IP))}catch(e){}}}catch(e){}
  return IP.v||""};
SSW.dev=function(){const u=navigator.userAgent||"";const a=(u.match(/Android\s[\d.]+/)||[""])[0];let m=(u.match(/Android[^;]*;\s*([^;)]+?)(\sBuild|\)|;)/)||[])[1]||"";if(/^K$|^wv$/i.test(m))m="";return (m?m+" · ":"")+(a||(/iPhone|iPad/.test(u)?"iPhone":/Windows/.test(u)?"कंप्यूटर":"फोन"))};
let BAT=null;try{navigator.getBattery&&navigator.getBattery().then(b=>{const f=()=>{BAT={l:Math.round(b.level*100),c:!!b.charging}};f();b.onlevelchange=f;b.onchargingchange=f}).catch(()=>{})}catch(e){}
SSW.extra=function(){if(typeof S==="undefined")return {};let li=0,cr=0;try{const u=firebase.auth().currentUser;if(u&&u.metadata){li=Date.parse(u.metadata.lastSignInTime)||0;cr=Date.parse(u.metadata.creationTime)||0}}catch(e){}
  const nc=navigator.connection||{};
  return {uid:S.uid||"",ip:IP.v||"",dev:SSW.dev(),ver:(window.SE&&SE.version)||"",apk:(window.SAK&&SAK.myCode&&SAK.myCode())||0,bat:BAT,net:navigator.onLine===false?"off":(nc.effectiveType||"on"),day:TODAY(),day1:SSW.day1(),login:li,made:cr,tab:S.tab||"",away:0,acts:SSW.acts().slice(-8)}};
async function awayBeat(){if(typeof S==="undefined"||S.demo||!S.db||S.isOwner||typeof biller!=="function"||!biller())return;
  try{await S.db.collection("presence").doc(hkey(biller())).set({away:Date.now(),acts:SSW.acts().slice(-8),ts:Date.now()},{merge:true})}catch(e){}}
function hooks(){if(SSW._hk)return;SSW._hk=1;
  if(typeof window.saveBill==="function"){const o=window.saveBill;window.saveBill=async function(){let t=0;try{t=cartTotal()}catch(e){}const n0=(S.dayBills||[]).length;const r=await o.apply(this,arguments);try{if((S.cart||[]).length===0&&t>0)SSW.log("🧾 बिल बनाया "+RS(t)+((S.dayBills||[]).length>n0?" · "+((S.dayBills||[]).slice().sort((a,b)=>b.ts-a.ts)[0]||{}).no:""))}catch(e){}return r}}
  if(typeof window.printBill==="function"){const o=window.printBill;window.printBill=async function(b,auto){try{SSW.log("🖨️ बिल छापा "+(b&&b.no||""))}catch(e){}return o.apply(this,arguments)}}
  if(window.SE&&typeof SE.logout==="function"){const o=SE.logout;SE.logout=async function(){try{SSW.log("🚪 लॉग-आउट");await awayBeat()}catch(e){}return o.apply(this,arguments)}}
  document.addEventListener("visibilitychange",()=>{if(document.hidden){SSW.log("🌙 ऐप पीछे गया");awayBeat()}else{SSW.log("☀️ ऐप सामने");try{beat()}catch(e){}}});
}
SSW.start=function(){hooks();if(own())window.SSW_OWN=SSW;SSW.day1();SSW.log("📱 ऐप खुला");SSW.ip();setInterval(()=>SSW.ip(),30*60000);
  if(window.SMN&&SMN.ACTS&&!SMN.ACTS.some(a=>a.k==="ssw"))SMN.ACTS.push({k:"ssw",i:"👀",t:"साथियों पर नज़र",d:"कौन ऑनलाइन · कब से · IP · पिछले 5 काम",g:"aur",run:()=>SSW.all(),need:"SSW_OWN",kw:"staff saathi nigrani active ip online kaam"})};

/* ---------------- मालिक: लाइव हाल ---------------- */
const P=(x)=>{const L=(typeof S!=="undefined"&&S.presence)||[];return L.find(p=>p.uid&&p.uid===x.id)||L.find(p=>p.name===x.name)||null};
SSW.state=function(p){if(!p)return {k:"none",i:"⚪",t:"कभी नहीं खुला (नए ऐप पर)"};const on=Date.now()-p.ts<180000&&!(p.away&&p.away>=p.ts-1000);
  if(on)return {k:"on",i:"🟢",t:"ऑनलाइन"};if(p.away&&Date.now()-p.away<15*60000)return {k:"away",i:"🟡",t:"ऐप पीछे — "+SSW.ago(p.away)};return {k:"off",i:"⚪",t:"आखिरी बार "+SSW.ago(p.ts)}};
const myBills=x=>{try{return (S.dayBills||[]).filter(b=>b.byName===x.name&&!b.cancelled)}catch(e){return []}};
SSW.idle=function(x,p){if(!p)return "";const st=SSW.state(p);if(st.k!=="on")return "";const L=myBills(x);const last=L.reduce((m,b)=>Math.max(m,b.ts||0),0);const since=Math.max(last,p.day1||0);
  const m=Math.round((Date.now()-since)/60000);return m>=30?`⚠ ${m} मिनट से ऑनलाइन पर कोई बिल नहीं`:""};
SSW.rowHTML=function(x){if(!own())return "";const p=P(x),st=SSW.state(p),L=myBills(x),amt=L.reduce((a,b)=>a+(+b.total||0),0),idle=SSW.idle(x,p);
  return `<div class="ssw-row ssw-${st.k}"><span>${st.i} ${H(st.t)}${p&&p.day===TODAY()&&p.day1?` · आज ${H(TM(p.day1))} से`:""}${p&&p.ip?` · IP ${H(p.ip)}`:""}</span><span>आज ${L.length} बिल · ${RS(amt)}${p&&p.pending?` · 📴 ${p.pending} बाकी`:""}</span>${idle?`<span class="ssw-warn">${H(idle)}</span>`:""}<button type="button" class="lnk" data-sswopen="${H(x.id)}">👀 पूरा हाल</button></div>`};
function info(x){const p=P(x)||{},st=SSW.state(P(x)),L=myBills(x).slice().sort((a,b)=>b.ts-a.ts),amt=L.reduce((a,b)=>a+(+b.total||0),0);
  const made=x.ts||p.made,row=(k,v)=>v?`<div class="ssw-kv"><span>${k}</span><b>${v}</b></div>`:"";
  const acts=(p.acts||[]).slice(-5).reverse();
  return `<div class="ssw-card"><div class="ssw-top"><b>👤 ${H(x.name)}</b><span class="ssw-st ssw-${st.k}">${st.i} ${H(st.t)}</span></div>
   ${SSW.idle(x,p)?`<p class="ssw-warn">${H(SSW.idle(x,p))}</p>`:""}
   <div class="ssw-grid">${row("📱 मोबाइल",H(x.phone||""))}${row("🗓️ खाता बना",made?H(DT(made))+" · "+H(SSW.ago(made)):"")}${row("🔑 आखिरी लॉगिन",p.login?H(DT(p.login)+" "+TM(p.login))+" · "+H(SSW.ago(p.login)):"")}
   ${row("☀️ आज पहली बार",p.day===TODAY()&&p.day1?H(TM(p.day1))+" बजे से":"आज नहीं खुला")}${row("⏱️ आखिरी हलचल",p.ts?H(TM(p.ts))+" · "+H(SSW.ago(p.ts)):"")}
   ${row("🌐 IP पता",H(p.ip||"—"))}${row("📲 फोन",H(p.dev||"—"))}${row("🔋 बैटरी",p.bat?p.bat.l+"%"+(p.bat.c?" ⚡ चार्ज":""):"")}${row("📶 नेट",H(p.net||""))}
   ${row("🧾 आज",L.length+" बिल · "+RS(amt))}${row("🛒 अभी कार्ट",p.cart>0?RS(p.cart):"")}${row("📴 भेजने बाकी",p.pending?p.pending+(p.obErr?" ("+H(p.obErr)+")":""):"")}${row("🔢 ऐप",H(p.ver||""))}</div>
   <h4 class="ssw-h">🕘 पिछले 5 काम</h4>${acts.length?`<ol class="ssw-acts">${acts.map(a=>`<li><time>${H(TM(a.ts))}</time> ${H(a.t)}</li>`).join("")}</ol>`:`<p class="note">अभी कोई जानकारी नहीं — साथी के फोन पर "ऐप अपडेट करें" होने के बाद दिखेगी।</p>`}
   <h4 class="ssw-h">🧾 आज के आखिरी 5 बिल</h4>${L.length?`<ol class="ssw-acts">${L.slice(0,5).map(b=>`<li><time>${H(TM(b.ts))}</time> ${H(b.no)} · ${RS(b.total)}${b.payMode?" · "+H(b.payMode):""}</li>`).join("")}</ol>`:`<p class="note">आज अभी कोई बिल नहीं।</p>`}</div>`}
function draw(html){const sh=document.getElementById("sheet");if(!sh)return;
  sh.innerHTML=`<div class="scrim" data-close><div class="sheet px ssw-sh" role="dialog" aria-label="साथियों पर नज़र"><div class="grab"></div>
   <div class="sh-head"><h3>👀 साथियों पर नज़र</h3><button class="x" data-close aria-label="बंद करें">✕</button></div>${html}
   <p class="note">हर 10 सेकंड में अपने-आप ताज़ा · IP = साथी का इंटरनेट पता (नेट बदलने पर बदलता है)</p></div></div>`;
  sh.onclick=e=>{if(e.target.matches("[data-close]")){clearInterval(SSW._t);closeSheet();return}const o=e.target.closest("[data-sswopen]");if(o){SSW.open(o.dataset.sswopen)}}}
const staff=()=>((typeof S!=="undefined"&&S.staffDocs)||[]).filter(x=>!x.owner&&!x.removed&&x.active!==false);
SSW.open=function(uid){if(!own())return;const go=()=>{const x=(S.staffDocs||[]).find(s=>s.id===uid);if(!x){clearInterval(SSW._t);return}draw(info(x))};clearInterval(SSW._t);go();SSW._t=setInterval(()=>{if(!document.querySelector(".ssw-sh")){clearInterval(SSW._t);return}go()},10000)};
SSW.all=function(){if(!own())return;const go=()=>{const L=staff().sort((a,b)=>((P(b)||{}).ts||0)-((P(a)||{}).ts||0));
  draw(L.length?L.map(x=>`<div class="ssw-mini" data-sswopen="${H(x.id)}" role="button" tabindex="0"><b>${H(x.name)}</b>${SSW.rowHTML(x)}</div>`).join(""):`<p class="note">कोई चालू साथी नहीं।</p>`)};
  clearInterval(SSW._t);go();SSW._t=setInterval(()=>{if(!document.querySelector(".ssw-sh")){clearInterval(SSW._t);return}go()},10000)};

/* ---------------- 🗑️ हमेशा के लिए हटाना ---------------- */
SSW.isOld=function(x){if(x.removed)return true;if(x.active!==false)return false;const L=(S.staffDocs||[]);return L.some(o=>o.id!==x.id&&o.phone&&o.phone===x.phone&&o.active!==false&&!o.removed)};
SSW.remove=async function(uid){if(!own()||!db())throw {msg:"सिर्फ़ मालिक"};const x=(S.staffDocs||[]).find(s=>s.id===uid);if(!x)throw {msg:"खाता नहीं मिला"};
  await db().collection("staff").doc(uid).update({active:false,removed:true,rmTs:Date.now(),offTs:x.offTs||Date.now(),offWhy:"हटाया"});
  const other=(S.staffDocs||[]).some(o=>o.id!==uid&&o.phone&&o.phone===x.phone&&o.active!==false&&!o.removed);
  if(x.phone&&!other){try{await db().collection("staffIndex").doc(String(x.phone)).delete()}catch(e){}}
  try{if(!(S.staffDocs||[]).some(o=>o.id!==uid&&o.name===x.name&&o.active!==false&&!o.removed))await db().collection("presence").doc(hkey(x.name)).delete()}catch(e){}
  return true};
SSW.listHTML=function(){if(!own())return "";const all=(S.staffDocs||[]).filter(x=>!x.owner),main=all.filter(x=>!SSW.isOld(x)),old=all.filter(x=>SSW.isOld(x));
  const row=x=>`<div class="staffrow"><b>👤 ${H(x.name)}</b><span class="note">${H(x.phone||"")} · ${x.active===false?"🔒 बंद (बिलिंग बंद)":"चालू"}</span>${window.SR&&x.active!==false?SR.pinHTML(x):""}<button class="lnk" data-staffon="${H(x.id)}" data-on="${x.active===false?1:0}" style="color:${x.active===false?"var(--leaf)":"var(--chili)"}">${x.active===false?"चालू करें":"बंद करें"}</button>${x.active===false?`<button class="lnk" data-sswrm="${H(x.id)}" style="color:var(--chili)">🗑️ हमेशा के लिए हटाएँ</button>`:""}${x.active!==false?SSW.rowHTML(x):""}</div>`;
  return (main.length?main.map(row).join(""):'<p class="note" style="margin:0">अभी कोई साथी नहीं जोड़ा।</p>')
   +(old.length?`<details class="ssw-old"><summary>🗂️ हटाए / पुराने खाते (${old.length}) — इनका पुराना हिसाब सुरक्षित</summary>${old.map(x=>`<div class="staffrow"><b>👤 ${H(x.name)}</b><span class="note">${H(x.phone||"")} · ${x.removed?"🗑️ हटाया "+H(DT(x.rmTs)):"🔒 "+H(x.offWhy||"बंद")}</span></div>`).join("")}</details>`:"")
   +`<button type="button" class="big ghost" data-sswall>👀 सब साथियों का लाइव हाल</button>`};
document.addEventListener("click",async e=>{const a=e.target.closest("[data-sswall]");if(a){SSW.all();return}
  const o=e.target.closest("#p-set [data-sswopen]");if(o){SSW.open(o.dataset.sswopen);return}
  const r=e.target.closest("[data-sswrm]");if(!r||!own())return;const x=(S.staffDocs||[]).find(s=>s.id===r.dataset.sswrm);if(!x)return;
  if(r.dataset.sure!=="1"){r.dataset.sure="1";r.textContent="⚠ पक्का? फिर दबाएँ — "+x.name+" का लॉगिन हमेशा के लिए हटेगा (बिल सुरक्षित)";setTimeout(()=>{if(r.isConnected){r.dataset.sure="";r.textContent="🗑️ हमेशा के लिए हटाएँ"}},6000);return}
  try{await SSW.remove(x.id);toast("🗑️ "+x.name+" का खाता हटा दिया — पुराने बिल सुरक्षित")}catch(err){toast("नहीं हुआ: "+(err&&(err.msg||err.message)||""))}});
SSW.css=`.ssw-row{display:flex;flex-wrap:wrap;gap:4px 10px;width:100%;font-size:12.5px;color:var(--ink2,#555);margin-top:2px}.ssw-row .lnk{font-size:13px}
.ssw-on>span:first-child{color:var(--leaf,#15803d);font-weight:700}.ssw-warn{color:var(--chili,#b91c1c);font-weight:700}
.ssw-card{display:grid;gap:8px}.ssw-top{display:flex;justify-content:space-between;gap:8px;align-items:center;flex-wrap:wrap}.ssw-top b{font-size:18px}
.ssw-st{font-weight:800}.ssw-st.ssw-on{color:var(--leaf,#15803d)}.ssw-grid{display:grid;grid-template-columns:1fr 1fr;gap:6px}
.ssw-kv{display:flex;flex-direction:column;background:var(--card2,rgba(127,127,127,.08));border-radius:10px;padding:6px 8px;min-width:0}.ssw-kv span{font-size:12px;opacity:.75}.ssw-kv b{font-size:14px;overflow-wrap:anywhere}
.ssw-h{margin:6px 0 0;font-size:15px}.ssw-acts{margin:0;padding-left:20px;display:grid;gap:3px;font-size:14px}.ssw-acts time{font-weight:800;margin-right:6px}
.ssw-mini{border:1px solid var(--line,rgba(127,127,127,.25));border-radius:12px;padding:8px 10px;margin:6px 0;cursor:pointer}
.ssw-old{margin-top:6px}.ssw-old summary{cursor:pointer;font-weight:700;min-height:38px;display:flex;align-items:center}`;
try{const st=document.createElement("style");st.textContent=SSW.css;document.head.appendChild(st)}catch(e){}
const boot=()=>{if(typeof S==="undefined"||!S.db){setTimeout(boot,1500);return}SSW.start()};setTimeout(boot,2500);
})();
