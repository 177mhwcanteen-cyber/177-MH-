/* 🔥 कोटा-बचाव (07-12-2026, विक्रम जी) — window.SDL
   समस्या: Spark (फ्री) प्लान में रोज़ 50,000 पढ़ाई। हर फोन हर बार खुलने/30 मिनट बाद लौटने पर
   items·pstock·customers·ledger·parties पूरे दोबारा पढ़ता था (हर doc = 1 पढ़ाई) → रोज़ कोटा खत्म।
   इलाज:
   1. इन 5 संग्रहों की हर लिखाई में अपने-आप `uts` (ms, सुधरा हुआ समय) — DocumentReference/WriteBatch/Transaction/add पर परत।
   2. सुनना: पहले फोन की याद (Firestore का अपना कैश, 0 पढ़ाई) → फिर सिर्फ़ `uts > (सबसे नया − 15 मिनट)` वाले doc।
   3. सुरक्षा-जाल: याद खाली/कम (<90%)/3 दिन पुरानी → एक बार पूरा पढ़ो। मिटाए doc → settings/sdlDel (सिर्फ़ मालिक मिटाता है)।
   4. चालू कब: मालिक का फोन अपने-आप — (क) नए नियम चढ़े (rulesv/uts1 पढ़ा जा सके), (ख) पिछले 3 दिन बिल बनाने वाले
      सारे फोन नया ऐप (presence.dv≥1), (ग) पुराने doc में uts भरा (रोज़ ≤6000 लिखाई) → settings/main.sdl.on।
      तब तक सब पहले जैसा (पूरा पढ़ना) — कुछ भी टूटता नहीं। बंद: settings/main.sdl.off = true।
   ⛔ बिलिंग पर कोई रोक नहीं; स्टॉक/भाव का हर बदलाव uts के साथ ही जाता है। जाँच: tests/delta.py */
(()=>{if(window.SDL)return;
/* 📸 13-12 महा-जाँच चरण 7: photos भी — पहले हर फ़ोन हर बार खुलने पर सारी फोटो (हर doc = 1 पढ़ाई) पढ़ता था (SE.watchPhotos का सीधा onSnapshot)।
   photos के नियम खुले (हर सक्रिय साथी लिख सकता है) → FREE: हर लिखाई में uts। बंद हो तो पहले जैसा पूरा। */
const SDL=window.SDL={COLS:["items","pstock","customers","ledger","parties","photos"],FREE:{pstock:1,customers:1,photos:1},
  MARGIN:15*60e3,FULLDAYS:3,CAP:6000,off:0,raw:{},mode:{},st:"",reads:{}};
const LS={g:k=>{try{return localStorage.getItem(k)}catch(e){return null}},s:(k,v)=>{try{localStorage.setItem(k,String(v))}catch(e){}},d:k=>{try{localStorage.removeItem(k)}catch(e){}}};
const hasS=()=>typeof S!=="undefined";
const today=()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
SDL.now=()=>Date.now()+SDL.off;
/* चालू? — settings आने से पहले फोन की याद (sdl_on) से */
SDL.flag=()=>{const st=hasS()&&S.settings;if(st&&st.sdl){if(st.sdl.off)return false;if(st.sdl.on)return true}return LS.g("sdl_on")==="1"};
SDL.useDelta=()=>{if(!hasS()||S.demo||!S.db)return false;const st=S.settings&&S.settings.sdl;if(st&&st.off)return false;return LS.g("sdl_on")==="1"};
const colOf=r=>{const p=r&&typeof r.path==="string"?r.path:"";const m=/^([a-z]+)\/[^/]+$/i.exec(p);return m&&SDL.COLS.includes(m[1])?m[1]:""};
const plain=o=>o&&typeof o==="object"&&!Array.isArray(o)&&Object.getPrototypeOf(o)===Object.prototype;
/* किसकी लिखाई में uts: मालिक (नियम में छूट) · pstock/customers (नियम खुले) · बाकी सिर्फ़ चालू होने पर (नए नियम) */
SDL.stamp=(col,d)=>{if(!col||!plain(d)||"uts" in d)return d;const own=hasS()&&S.isOwner;if(!(own||SDL.FREE[col]||SDL.flag()))return d;return {...d,uts:SDL.now()}};

/* ---------- 1. लिखाई पर परत ---------- */
SDL.patch=function(){try{const F=window.firebase&&firebase.firestore;if(!F)return;
  const wrap=(P,m,pos)=>{if(!P||!P[m]||P[m]._sdl)return;const f=P[m];P[m]=function(){const a=[...arguments];const r=pos?a[0]:this;const c=colOf(r);if(c&&a[pos])a[pos]=SDL.stamp(c,a[pos]);return f.apply(this,a)};P[m]._sdl=1};
  const del=(P,pos)=>{if(!P||!P.delete||P.delete._sdl)return;const f=P.delete;P.delete=function(){const r=pos?arguments[0]:this;try{const c=colOf(r);if(c)SDL.tomb(c,r.id)}catch(e){}return f.apply(this,arguments)};P.delete._sdl=1};
  if(F.DocumentReference){const P=F.DocumentReference.prototype;wrap(P,"set",0);wrap(P,"update",0);del(P,0)}
  if(F.WriteBatch){const P=F.WriteBatch.prototype;wrap(P,"set",1);wrap(P,"update",1);del(P,1)}
  if(F.Transaction){const P=F.Transaction.prototype;wrap(P,"set",1);wrap(P,"update",1);del(P,1)}
  if(F.CollectionReference){const P=F.CollectionReference.prototype;if(P.add&&!P.add._sdl){const f=P.add;P.add=function(d){const c=SDL.COLS.includes(this.id)&&!/\//.test(this.path||this.id)?this.id:"";return f.call(this,c?SDL.stamp(c,d):d)};P.add._sdl=1}}
}catch(e){}};
SDL.patch();

/* मिटाया doc → settings/sdlDel में निशान (दूसरे फोन अपनी याद से हटाएँ); सिर्फ़ मालिक मिटाता है (नियम) */
SDL.tomb=function(col,id){if(!hasS()||!S.isOwner||S.demo||!S.db)return;const k=col+"/"+id;SDL.dels[k]=SDL.now();
  try{S.db.doc("settings/sdlDel").set({[k.replace(/[./]/g,"~")]:{c:col,i:id,t:SDL.now()}},{merge:true}).catch(()=>{})}catch(e){}};
SDL.dels={};
SDL.watchDel=function(){if(SDL._wd||!hasS()||!S.db||S.demo)return;SDL._wd=1;
  try{S.db.doc("settings/sdlDel").onSnapshot(s=>{const d=s.exists?s.data()||{}:{},o={},old=SDL.now()-10*864e5;
    for(const v of Object.values(d))if(v&&v.c&&v.i&&+v.t>old)o[v.c+"/"+v.i]=+v.t;SDL.dels=o;for(const c in SDL._emit)try{SDL._emit[c]()}catch(e){}},()=>{})}catch(e){}};
SDL._emit={};

/* पढ़ाई-गिनती (सिर्फ़ सर्वर से आए doc) */
SDL.count=function(col,n){if(!n)return;const d=today();let o={};try{o=JSON.parse(LS.g("sdl_r")||"{}")}catch(e){}if(o.d!==d)o={d};o[col]=(o[col]||0)+n;SDL.reads=o;LS.s("sdl_r",JSON.stringify(o))};
const served=s=>{if(!s||(s.metadata&&s.metadata.fromCache))return 0;try{if(typeof s.docChanges==="function")return s.docChanges().length}catch(e){}return (s.docs||[]).length};

/* ---------- 2. सुनना ---------- */
SDL.listen=function(col,fn0,err){const db=S.db;let un=null,dead=0;
  /* 🐢 13-12: डेटा आने पर स्क्रीन बनाने में 0.3 से.+ लगे तो निशान (se-watch "फोन अटका" रिपोर्ट में दिखे कौन-सा संग्रह) */
  const fn=s=>{const t=performance.now();try{return fn0(s)}finally{const d=performance.now()-t;if(d>300)try{window.SEW&&SEW.crumb&&SEW.crumb("data",col+" "+((s&&s.size)||0)+" · "+Math.round(d)+" ms")}catch(e){}}};
  const full=why=>{SDL.mode[col]="पूरा"+(why?" ("+why+")":"");return db.collection(col).onSnapshot(s=>{
      SDL.raw[col]=s.docs;SDL.count(col,served(s));if(!(s.metadata&&s.metadata.fromCache)){LS.s("sdl_f_"+col,Date.now());LS.s("sdl_n_"+col,s.docs.length)}fn(s)},err)};
  if(!SDL.useDelta())return full("");
  const M=new Map();let fell=0,base=0;/* 24-12: फ़ोन की याद पूरी पढ़े बिना कभी खाली सूची न भेजो — sdlDel की खबर पहले आ जाए तो ऐप "0 सामान" के साथ खुलता था (Sentry MH177-CANTEEN-9: items 0) */
  const emit=meta=>{if(!base)return;const del=SDL.dels,docs=[];M.forEach((d,id)=>{if(!del[col+"/"+id])docs.push(d)});SDL.raw[col]=docs;
    fn({docs,size:docs.length,empty:!docs.length,metadata:meta||{fromCache:false,hasPendingWrites:false},docChanges:()=>[],forEach:f=>docs.forEach(f),_sdl:1})};
  SDL._emit[col]=()=>emit();
  Promise.resolve().then(()=>db.collection(col).get({source:"cache"})).then(c=>{if(dead)return;
    const docs=(c&&c.docs)||[],n=+LS.g("sdl_n_"+col)||0,f=+LS.g("sdl_f_"+col)||0;
    if(!docs.length||docs.length<n*0.9||Date.now()-f>SDL.FULLDAYS*864e5){un=full(!docs.length?"याद खाली":docs.length<n*0.9?"याद कम":"3 दिन");return}
    let mx=0;docs.forEach(d=>{M.set(d.id,d);const u=+((d.data()||{}).uts)||0;if(u>mx)mx=u});
    SDL.mode[col]="बदला ही";base=1;emit({fromCache:true,hasPendingWrites:false});
    un=db.collection(col).where("uts",">",Math.max(0,mx-SDL.MARGIN)).onSnapshot(s=>{
      (s.docs||[]).forEach(d=>M.set(d.id,d));SDL.count(col,served(s));LS.s("sdl_n_"+col,Math.max(n,M.size));emit(s.metadata)},e=>{if(!dead&&!fell){fell=1;un=full("गलती")}});
  }).catch(()=>{if(!dead)un=full("याद नहीं")});
  return ()=>{dead=1;try{un&&un()}catch(e){}}};

/* ---------- 3. घड़ी (फोन का समय गलत हो तो uts सुधरे) — दिन में एक बार, 1 लिखाई + 1 पढ़ाई ---------- */
SDL.clock=async function(){try{if(!hasS()||S.demo||!S.db||!S.uid||!firebase.firestore.FieldValue.serverTimestamp)return;
  const k="sdl_clk",o=JSON.parse(LS.g(k)||"{}");if(o.d===today()){SDL.off=+o.off||0;return}
  const ref=S.db.doc("days/"+today()+"/meta/clk_"+S.uid),t0=Date.now();await ref.set({t:firebase.firestore.FieldValue.serverTimestamp(),c:t0});
  const s=await ref.get({source:"server"}),t1=Date.now(),st=s.exists&&s.data().t;if(!st||!st.toMillis)return;
  let off=st.toMillis()-(t0+t1)/2;if(Math.abs(off)<30e3)off=0;SDL.off=Math.round(off);LS.s(k,JSON.stringify({d:today(),off:SDL.off}))}catch(e){}};

/* ---------- 4. मालिक का फोन: अपने-आप चालू ---------- */
SDL.tryOn=async function(){if(!hasS()||!S.isOwner||S.demo||!S.db||SDL._busy)return;const st=(S.settings||{}).sdl||{};
  if(st.off){SDL.st="⏸️ बंद (settings)";return}if(st.on){LS.s("sdl_on","1");SDL.st="✅ चालू";return}
  SDL._busy=1;try{
    try{await S.db.doc("rulesv/uts1").get()}catch(e){SDL.st="⏳ नए Firebase नियम चिपकाने बाकी";return}
    const old=(S.presence||[]).filter(p=>p&&!p.owner&&+p.ts>Date.now()-3*864e5&&!(+p.dv>=1)).map(p=>p.name||"?");
    if(old.length){SDL.st="⏳ इन फोन में ऐप अपडेट बाकी: "+old.join(", ");return}
    const d=today();let used=0;try{const o=JSON.parse(LS.g("sdl_bf")||"{}");if(o.d===d)used=+o.n||0}catch(e){}
    let left=0;for(const col of SDL.COLS){const docs=SDL.raw[col];if(!docs){SDL.st="⏳ सूची आ रही है";return}
      const need=docs.filter(x=>{const v=x.data()||{};return !(+v.uts)&&(col!=="photos"||(typeof v.d==="string"&&v.d.length<60000))});/* photos: नियम d माँगता है — बिना d वाला छोड़ो, वरना पूरा batch रुके */left+=need.length;
      for(let i=0;i<need.length&&used<SDL.CAP;i+=400){const b=S.db.batch(),part=need.slice(i,i+400).slice(0,SDL.CAP-used);
        part.forEach(x=>b.set(S.db.doc(col+"/"+x.id),{uts:SDL.now()},{merge:true}));await b.commit();used+=part.length;left-=part.length;LS.s("sdl_bf",JSON.stringify({d,n:used}))}}
    if(left>0){SDL.st="⏳ पुराने सामान में निशान भर रहे — बाकी "+left+" (कल पूरे)";return}
    await S.db.doc("settings/main").set({sdl:{on:true,ts:Date.now()}},{merge:true});LS.s("sdl_on","1");SDL.st="✅ चालू (अगली बार ऐप खुलने से)";
  }catch(e){SDL.st="⚠ "+(e&&e.code||e&&e.message||e)}finally{SDL._busy=0}};

/* settings में चालू/बंद → फोन की याद */
SDL.sync=function(){if(!hasS())return;const st=(S.settings||{}).sdl;if(!st)return;if(st.off)LS.d("sdl_on");else if(st.on)LS.s("sdl_on","1")};
/* पूरा ताज़ा (अगली बार खुलने पर पूरा पढ़े) */
SDL.fresh=function(){SDL.COLS.forEach(c=>LS.d("sdl_f_"+c));toast("🔄 अगली बार ऐप खुलते ही सारा सामान पूरा ताज़ा होगा");setTimeout(()=>location.reload(),900)};

SDL.text=function(){const r=SDL.reads||{},tot=SDL.COLS.reduce((a,c)=>a+(+r[c]||0),0);
  return SDL.COLS.map(c=>`${c}: ${SDL.mode[c]||"—"} · आज ${+r[c]||0}`).join("\n")+`\nकुल (इस फोन, आज): ${tot}`};
const sheet=h=>{const sh=document.getElementById("sheet");if(sh)sh.innerHTML=`<div class="scrim" data-close><div class="sheet px sdl" role="dialog" aria-label="Firebase पढ़ाई">${h}</div></div>`};
SDL.open=function(){try{const r=SDL.reads||{};const rows=SDL.COLS.map(c=>`<tr><td>${c}</td><td>${SDL.mode[c]||"—"}</td><td style="text-align:right">${+r[c]||0}</td></tr>`).join("");
  const on=SDL.flag();sheet(`<div class="grab"></div><div class="sh-head"><div><h3>🔥 Firebase पढ़ाई (कोटा-बचाव)</h3><span class="note">फ्री प्लान: रोज़ 50,000 पढ़ाई · 20,000 लिखाई, सब फोन मिलाकर</span></div><button class="x" aria-label="बंद" onclick="closeSheet()">✕</button></div>
  <div style="padding:10px 2px"><b>${on?"✅ चालू — फोन की याद + सिर्फ़ बदला सामान":"⏸️ अभी पहले जैसा (पूरा पढ़ना)"}</b><div class="note">${SDL.st||""}</div></div>
  <table style="width:100%;border-collapse:collapse;font-size:14px"><tr><th style="text-align:left">संग्रह</th><th style="text-align:left">तरीका</th><th style="text-align:right">आज पढ़ा</th></tr>${rows}</table>${window.SRD&&SRD.html?SRD.html():""}
  <div class="srp-btns" style="margin-top:12px"><button class="big ghost" onclick="SDL.fresh()">🔄 सामान पूरा ताज़ा करें</button>${S.isOwner?`<button class="big" onclick="SDL.tryOn().then(()=>SDL.open())">🔁 फिर जाँचें</button>`:""}</div>`)}catch(e){}};

/* शुरू: listeners index.html से (SDL.listen); यहाँ — मिटाए-निशान, घड़ी, मालिक की जाँच हर 30 मिनट */
/* ---------- 4. ⚡ तुरंत खुलना (24-12-2026, महा-सुधार) ----------
   नापा: 177 का बिलिंग फ़ोन (2 GB) 8–19 सेकंड में सामान दिखाता था — Firebase की अपनी याद से 1,550 सामान + स्टॉक + फोटो पढ़ना सस्ते फ़ोन पर धीमा है।
   अब सामान + स्टॉक की एक छोटी नकल (Cache Storage में एक फ़ाइल, सिर्फ़ इसी खाते की) ख़ाली समय में रखी जाती है और खुलते ही वही दिखे;
   Firebase की असली सूची आते ही उसकी जगह ले लेती है। नकल सिर्फ़ दिखाने/बिल बनाने के लिए — उससे कोई लिखाई (PLU, ग्राहक-पेज) नहीं होती। */
SDL.FAST="se-fast-1";const FU="/__se_fast.json",fOk=()=>!!(window.caches&&caches.open);
SDL.fastLoad=async function(uid){try{if(!fOk()||!uid)return null;const c=await caches.open(SDL.FAST),r=await c.match(FU);if(!r)return null;const j=await r.json();
    if(!j||j.v!==1||j.uid!==uid||j.org!==((window.SE_CONFIG||{}).org||"")||!(Date.now()-j.ts<14*864e5)||!Array.isArray(j.items)||!j.items.length)return null;return j}catch(e){return null}};
let fT=0,fAt=0,fDirty=0;
SDL.fastSave=async function(){fT=0;try{if(!fOk()||!hasS()||S.demo||!S.uid||!S._itFirst||!S._pk1||!(S.items||[]).length)return false;
    const items=S.items.filter(i=>i&&i.id&&!i.virtual&&!i.sx).map(i=>{const {_oc,...o}=i;return o}),c=await caches.open(SDL.FAST);
    await c.put(FU,new Response(JSON.stringify({v:1,uid:S.uid,org:(window.SE_CONFIG||{}).org||"",ts:Date.now(),items,pstock:S.pstock||{}}),{headers:{"Content-Type":"application/json"}}));fAt=Date.now();fDirty=0;return true}catch(e){return false}};
/* बदलाव के बाद: 5 मिनट में ज़्यादा से ज़्यादा एक बार, जब बिल न बन रहा हो; ऐप पीछे जाए तो तुरंत */
SDL.fastSoon=function(){fDirty=1;if(fT)return;fT=setTimeout(()=>{fT=0;const busy=hasS()&&(S.saving||(S.cart||[]).length);if(busy){SDL.fastSoon();return}(window.requestIdleCallback||(f=>setTimeout(f,50)))(()=>SDL.fastSave(),{timeout:4000})},Math.max(20e3,3e5-(Date.now()-fAt)))};
document.addEventListener("visibilitychange",()=>{if(document.hidden&&fDirty&&Date.now()-fAt>60e3)SDL.fastSave()});

SDL.boot=function(){if(SDL._boot||!hasS()||!S.db||S.demo)return;SDL._boot=1;SDL.watchDel();setTimeout(SDL.clock,6000);
  setTimeout(()=>SDL.tryOn(),45000);setInterval(()=>{if(!document.hidden)SDL.tryOn()},30*60e3)};
const addAct=()=>{if(!window.SMN||!SMN.ACTS||SMN.ACTS.some(a=>a.k==="sdl"))return;
  /* 🔒 11-12 ऑडिट-2: Firebase पढ़ाई सिर्फ़ मालिक को (साथी "पूरा ताज़ा" दबाकर कोटा न खाएँ) */try{if(!("SDL_OWN" in window))Object.defineProperty(window,"SDL_OWN",{get:()=>typeof S!=="undefined"&&(S.isOwner||S.demo)?window.SDL:undefined,configurable:true})}catch(e){}
  SMN.ACTS.push({k:"sdl",i:"🔥",t:"Firebase पढ़ाई (कोटा)",d:"आज कितना पढ़ा · फोन की याद · पूरा ताज़ा",g:"aur",run:()=>SDL.open(),need:"SDL_OWN",kw:"firebase quota kota padhai reads cache yaad"})};
addAct();setTimeout(addAct,1500);
})();
