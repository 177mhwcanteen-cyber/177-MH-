/* 📸 फोटो-घर (19-12-2026, विक्रम जी — docs/फोटो-घर-प्रॉम्प्ट-19-12.txt) — window.SFG, सिर्फ़ मालिक
   ☰ → 📸 फोटो-घर: हर सामान रैक के क्रम में (रैक 1, 2, 3 …), रसोई के "डिश-फोटो का क्रम" जैसा कार्ड:
   नाम · 📍 रैक · MRP · बिक्री · स्टॉक → बड़ी मुख्य फोटो (= ऑनलाइन नंबर 1) → नीचे सारी फोटो की पट्टी →
   ⭐ मुख्य बनाओ · ⬅ ऊपर · ➡ नीचे · 🙈 छिपाओ/↩ · 📱 ऐप में भी यही · 📷 नई फोटो · ✏️ भाव/MRP/रैक · ✅ ठीक।
   फोटो कहाँ से: a = ऐप वाली (SE.photoSrc) · g1/g2 = ऑर्डर-पेज की आगे/पीछे · old = पुरानी ऐप फोटो ·
   c<n> = GitHub की लाई चुनने लायक (foto-gallery शाखा, सूची order/fghar.json — scripts/fghar_list.py)।
   विक्रम जी का क्रम एक ही doc में: pub/fotoGhar {j: JSON {id:{o:[चाबी],h:[छिपी],t:1 तय,nt:नोट,at}}, at} — खोलने पर 1 पढ़ाई,
   बदलाव 1.2 से. बाद एक लिखाई। ऑर्डर-पेज इसे order-feed/fg.json से पढ़ता है (order_feed.py, हर 30 मि) — कोई नई ग्राहक-पढ़ाई नहीं।
   ⛔ कोई फोटो कभी नहीं मिटती (छिपाना = h) · तम्बाकू/छिपे/आभासी सामान नहीं · ऐप धीमा न हो: 12-12 कार्ड टुकड़ों में, फोटो lazy।
   जाँच: tests/fghar.py */
window.SFG=(function(){const SFG={};
const E=s=>typeof esc==="function"?esc(s):String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const nm=i=>{const s=i.short||i.name||"";return window.SE&&SE.capNm?SE.capNm(s):String(s).toUpperCase()};
const rk=i=>String(i.rack||"").trim();
const rkNo=i=>{const m=rk(i).match(/^(\d+)/);return m?+m[1]:0};
const rkKey=i=>{const m=rk(i).match(/^(\d+)(?:-(\d+))?/);return m?(+m[1])*1000+(+(m[2]||0)):999999};
const RS=n=>typeof rs==="function"?rs(n):"₹"+(+n||0);
const REPO=(((window.SE_CONFIG||{}).apk||{}).repo)||"177mhwcanteen-cyber/177-MH-";
const CB="https://raw.githubusercontent.com/"+REPO+"/foto-gallery/g/";
const PB=()=>{const u=(window.SE_CONFIG||{}).updateUrl||"";return /^https?:/.test(u)&&!(location.href.indexOf(u)===0)?u.replace(/\/?$/,"/"):""};/* order/g सिर्फ़ वेबसाइट (Pages) पर है, APK के अंदर नहीं */
const SRC={a:"ऐप वाली",g1:"ऑनलाइन आगे",g2:"ऑनलाइन पीछे",old:"पुरानी ऐप",c:"GitHub नई"};
let FG={},GI=null,GM=null,FGL=null,MKF=null,loaded=0,saveT=0,dirty=0;
const F={f:"all",q:"",rack:"",shown:12,sel:{},back:null};
SFG.ok=()=>typeof S!=="undefined"&&(S.isOwner||S.demo);
/* सामान-सूची (रैक के क्रम में) */
SFG.items=function(){if(typeof S==="undefined")return [];
  return (S.items||[]).filter(i=>i&&i.active!==false&&!i.virtual&&!i.sx&&!(typeof isTob==="function"&&isTob(i)))
    .slice().sort((a,b)=>rkKey(a)-rkKey(b)||nm(a).localeCompare(nm(b)))};
/* किसी सामान की सारी फोटो-चाबियाँ (पहला सुझाव-क्रम) */
SFG.keys=function(i){const id=i.id,K=[];
  if(window.SE&&SE.photoSrc&&SE.photoSrc(i))K.push("a");
  const n=Math.min(+((GI||{})[id])||0,2);for(let k=1;k<=n;k++)K.push("g"+k);
  if(GM&&Array.isArray(GM.old)&&GM.old.includes(id))K.push("old");
  ((FGL||{})[id]||[]).forEach(n=>K.push("c"+n));
  /* 24-12: ⭐ वही जो ग्राहक की टाइल पर सच में दिखती है — order/mukhya.json (नहीं तो ऐप वाली); सूची न मिले तो पुराना नियम */
  if(n&&(MKF?!!MKF[id]:!(GM&&Array.isArray(GM.pehle)&&GM.pehle.includes(id)))&&K[0]==="a"&&K.includes("g1")){/* 15-12: आगे वाली ऑनलाइन मुख्य, ऐप वाली बाद में (अपवाद "pehle") */K.splice(0,1);K.splice(1,0,"a")}
  return K};
SFG.url=function(i,k,big){const id=encodeURIComponent(i.id);
  if(k==="a")return window.SE&&SE.photoSrc?SE.photoSrc(i):"";
  if(/^g\d$/.test(k))return PB()+"order/g/"+id+"_"+k.slice(1)+".jpg";
  if(k==="old")return PB()+"order/g/"+id+"_old.jpg";
  if(/^c\d+$/.test(k))return CB+id+"_"+k.slice(1)+".jpg";return ""};
/* विक्रम जी का क्रम (नई चाबियाँ अपने-आप आख़िर में जुड़ती हैं, कोई कभी नहीं हटती) */
SFG.order=function(i){const all=SFG.keys(i),c=FG[i.id];if(!c||!Array.isArray(c.o))return all;
  const o=c.o.filter(k=>all.includes(k));all.forEach(k=>{if(!o.includes(k))o.push(k)});return o};
const hid=(i,k)=>!!(FG[i.id]&&Array.isArray(FG[i.id].h)&&FG[i.id].h.includes(k));
const vis=i=>SFG.order(i).filter(k=>!hid(i,k));
const tay=i=>!!(FG[i.id]&&FG[i.id].t);
const stk=i=>{const q=S.pstock&&S.pstock[i.id];return q&&q.qty!=null?+q.qty:null};
async function load(){if(loaded)return;loaded=1;
  const gj=async u=>{try{const r=await fetch(u,{cache:"no-cache"});return r.ok?await r.json():null}catch(e){return null}};
  const [a,b,c,m]=await Promise.all([gj(PB()+"order/g/index.json"),gj(PB()+"order/g/meta.json"),gj(PB()+"order/fghar.json"),gj(PB()+"order/mukhya.json")]);GI=a||{};GM=b||{};FGL=c||{};MKF=m&&m.m||null;
  try{const L=JSON.parse(localStorage.getItem("sfg_j")||"null");if(L)FG=L}catch(e){}
  if(!S.demo&&S.db)try{const d=await S.db.doc("pub/fotoGhar").get();const j=d.exists&&d.data().j;if(j)FG=Object.assign({},FG,JSON.parse(j))}catch(e){}}
function save(){dirty=1;try{localStorage.setItem("sfg_j",JSON.stringify(FG))}catch(e){}clearTimeout(saveT);saveT=setTimeout(async()=>{dirty=0;if(S.demo||!S.db)return;
  try{await S.db.doc("pub/fotoGhar").set({j:JSON.stringify(FG),at:Date.now(),by:S.user&&S.user.uid||""})}catch(e){toast("📸 क्रम फ़ोन में रखा — नेट आते ही फिर दबाएँ")}},1200)}
const rec=i=>FG[i.id]||(FG[i.id]={o:SFG.order(i),h:[]});
const touch=i=>{const r=rec(i);r.o=SFG.order(i).slice();r.at=Date.now();return r};
/* छाँट */
function list(){let L=SFG.items();const q=F.q.trim().toLowerCase();
  if(q)L=L.filter(i=>[i.name,i.short,i.hi,i.brand,i.barcode,i.bc,i.code,i.rack].some(v=>v&&String(v).toLowerCase().includes(q)));
  if(F.rack)L=L.filter(i=>String(rkNo(i)||"—")===F.rack);
  if(F.f==="baki")L=L.filter(i=>!tay(i));else if(F.f==="nai")L=L.filter(i=>((FGL||{})[i.id]||[]).length);
  else if(F.f==="nahi")L=L.filter(i=>!vis(i).length);else if(F.f==="note")L=L.filter(i=>FG[i.id]&&FG[i.id].nt);
  return L}
const srcTag=k=>SRC[k[0]==="c"?"c":k]||k;
function card(i){const V=vis(i),O=SFG.order(i),sel=F.sel[i.id]&&O.includes(F.sel[i.id])?F.sel[i.id]:V[0]||O[0],main=V[0];
  const s=stk(i),nt=FG[i.id]&&FG[i.id].nt;
  return `<div class="sfg-c" id="sfg-${E(i.id)}" data-sfgid="${E(i.id)}">
   <div class="sfg-h"><b>${E(nm(i))}</b>${i.hi?`<small>${E(i.hi)}</small>`:""}${tay(i)?`<span class="sfg-ok">✔ तय</span>`:""}</div>
   <div class="sfg-info"><span>📍 ${rk(i)?"रैक <b>"+E(rk(i))+"</b>":"रैक नहीं"}</span><span>MRP <b>${i.mrp?RS(i.mrp):"—"}</b></span><span>बिक्री <b>${i.sale?RS(i.sale):"—"}</b></span><span>स्टॉक <b>${s==null?"—":E(s)}</b></span></div>
   ${main?`<button type="button" class="sfg-big" data-sfgzoom="${E(main)}" aria-label="बड़ी फोटो"><img src="${E(SFG.url(i,main))}" alt="${E(nm(i))}" loading="lazy" decoding="async"><span class="sfg-cap">⭐ नंबर 1 — ऑनलाइन मुख्य · ${E(srcTag(main))}</span></button>`
     :`<div class="sfg-big sfg-none">📦 कोई फोटो नहीं — 📷 नई फोटो खींचें</div>`}
   ${O.length?`<div class="sfg-strip">${O.map(k=>{const n=V.indexOf(k)+1;return `<button type="button" class="sfg-t${k===sel?" on":""}${hid(i,k)?" hd":""}" data-sfgsel="${E(k)}" aria-label="फोटो ${n||"छिपी"} चुनें"><img src="${E(SFG.url(i,k))}" alt="" loading="lazy" decoding="async"><span class="sfg-n">${hid(i,k)?"🙈":n===1?"⭐":n}</span><small>${E(srcTag(k))}</small></button>`}).join("")}</div>`:""}
   <div class="sfg-b">
    <button type="button" class="sfg-btn pri" data-sfga="main" ${sel===main?"disabled":""}>⭐ मुख्य बनाओ</button>
    <button type="button" class="sfg-btn" data-sfga="up">⬅ ऊपर</button>
    <button type="button" class="sfg-btn" data-sfga="dn">➡ नीचे</button>
    <button type="button" class="sfg-btn" data-sfga="hide">${sel&&hid(i,sel)?"↩ वापस लाओ":"🙈 छिपाओ"}</button>
    <button type="button" class="sfg-btn" data-sfga="app" ${!sel||sel==="a"?"disabled":""}>📱 ऐप में भी यही</button>
    <button type="button" class="sfg-btn" data-sfga="cam">📷 नई फोटो</button>
    <button type="button" class="sfg-btn" data-sfga="edit">✏️ भाव·MRP·रैक</button>
    <button type="button" class="sfg-btn" data-sfga="note">📝 नोट${nt?" ✓":""}</button>
    <button type="button" class="sfg-btn ${tay(i)?"":"gr"}" data-sfga="ok">${tay(i)?"↩ फिर देखना":"✅ ठीक है"}</button>
   </div>${nt?`<p class="sfg-nt">📝 ${E(nt)}</p>`:""}</div>`}
function body(){const L=list();let h="",last=null,c=0;
  for(const i of L.slice(0,F.shown)){const r=rkNo(i)||"—";if(r!==last){last=r;h+=`<h4 class="sfg-rk">📍 ${r==="—"?"बिना रैक":"रैक "+r}</h4>`}h+=card(i);c++}
  if(!L.length)h=`<p class="note" style="text-align:center;margin:20px 0">${F.q?"कोई सामान नहीं मिला":"🎉 इस छाँट में कोई सामान नहीं"}</p>`;
  if(L.length>F.shown)h+=`<button type="button" class="big sfg-more" data-sfgmore>और दिखाओ (${L.length-F.shown} बाकी)</button>`;return h}
function racks(){const s=new Set(SFG.items().map(i=>String(rkNo(i)||"—")));return [...s].sort((a,b)=>(a==="—")-(b==="—")||+a-+b)}
function draw(keep){if(typeof S==="undefined")return;const all=SFG.items(),n=all.length,t=all.filter(tay).length;
  const sh=document.querySelector(".sfg-sh .sfg-body"),top=sh?sh.closest(".sheet").scrollTop:0;
  $("#sheet").innerHTML=`<div class="scrim" data-close><div class="sheet px sfg-sh" role="dialog" aria-label="फोटो-घर"><div class="grab"></div>
  <div class="sh-head"><div><h3>📸 फोटो-घर</h3><span class="note"><b>${n}</b> सामान · <b>${t}</b> तय · <b>${n-t}</b> बाकी — रैक के क्रम में</span></div><button class="x" data-close aria-label="बंद करें">✕</button></div>
  <div class="seg sfg-f">${[["all","सब"],["baki","सिर्फ़ बाकी"],["nai","🆕 नई फोटो आई"],["nahi","बिना फोटो"],["note","📝 नोट वाले"]].map(([k,v])=>`<button type="button" class="chip" data-sfgf="${k}" aria-pressed="${F.f===k}">${v}</button>`).join("")}</div>
  <div class="sfg-rks">${["",...racks()].map(r=>`<button type="button" class="chip" data-sfgr="${E(r)}" aria-pressed="${F.rack===r}">${r===""?"सब रैक":r==="—"?"बिना रैक":"रैक "+E(r)}</button>`).join("")}</div>
  <input class="inp" id="sfgQ" value="${E(F.q)}" placeholder="🔍 नाम / बारकोड / रैक" autocomplete="off">
  <button type="button" class="sfg-cl" data-sfgcl>📋 Claude के लिए (सारे नोट कॉपी)</button>
  <p class="note sfg-hint">फोटो दबाएँ = बड़ी · नीचे की छोटी फोटो चुनें, फिर बटन · ⭐ नंबर 1 = ग्राहक के ऑर्डर-पेज पर मुख्य (30 मिनट में पहुँचती है)</p>
  <div class="sfg-body">${body()}</div></div></div>`;
  if(keep){const s2=document.querySelector(".sfg-sh");if(s2)s2.scrollTop=top}
  watchMore()}
let io=null;function watchMore(){try{if(io)io.disconnect();const b=document.querySelector("[data-sfgmore]");if(!b||!window.IntersectionObserver)return;
  io=new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting)){io.disconnect();more()}},{root:document.querySelector(".sfg-sh"),rootMargin:"400px"});io.observe(b)}catch(e){}}
function more(){F.shown+=12;const bd=document.querySelector(".sfg-sh .sfg-body");if(bd){bd.innerHTML=body();watchMore()}}
function redrawCard(i){const c=document.getElementById("sfg-"+i.id);if(c){c.outerHTML=card(i)}const h=document.querySelector(".sfg-sh .sh-head .note");if(h){const all=SFG.items(),t=all.filter(tay).length;h.innerHTML=`<b>${all.length}</b> सामान · <b>${t}</b> तय · <b>${all.length-t}</b> बाकी — रैक के क्रम में`}}
SFG.open=async function(o){if(!SFG.ok()){toast("📸 फोटो-घर सिर्फ़ मालिक के लिए");return}if(o&&o.rack!=null)F.rack=String(o.rack);
  if(!loaded){$("#sheet").innerHTML=`<div class="scrim" data-close><div class="sheet px sfg-sh"><div class="grab"></div><p class="note" style="text-align:center;margin:24px 0">📸 फोटो-घर खुल रहा है…</p></div></div>`;await load()}
  draw();if(F.back){const el=document.getElementById("sfg-"+F.back);F.back=null;if(el)el.scrollIntoView({block:"center"})}};
/* बटन */
const IT=id=>(S.items||[]).find(i=>i.id===id);
function move(i,k,d){const r=touch(i),o=r.o,p=o.indexOf(k);if(p<0)return;const q=p+d;if(q<0||q>=o.length)return;o.splice(p,1);o.splice(q,0,k)}
async function toApp(i,k){const u=SFG.url(i,k);if(!u)return;toast("📱 फोटो ऐप में लग रही है…");
  try{const r=await fetch(u,{cache:"no-cache"});if(!r.ok)throw 0;const b=await r.blob();
    if(window.SFT&&SFT.put&&await SFT.put(i,b))toast("✓ "+nm(i)+" — ऐप में भी यही फोटो");else toast("फोटो नहीं लगी — नेट देखें")}catch(e){toast("फोटो नहीं आई — नेट देखें")}}
function shoot(i){const fi=document.createElement("input");fi.type="file";fi.accept="image/*";fi.capture="environment";
  fi.onchange=async()=>{const f=fi.files&&fi.files[0];if(!f)return;toast("📸 फ़ोटो छोटी करके लग रही है…");
    if(window.SFT&&SFT.put&&await SFT.put(i,f)){toast("✓ फ़ोटो लग गई — ऐप + ऑनलाइन");const r=touch(i);r.o=["a",...r.o.filter(k=>k!=="a")];r.h=(r.h||[]).filter(k=>k!=="a");save()}
    redrawCard(i)};fi.click()}
function zoom(i,k){const u=SFG.url(i,k);if(!u)return;const d=document.createElement("div");d.className="sfg-zm";d.innerHTML=`<img src="${E(u)}" alt=""><button type="button" aria-label="बंद करें">✕</button>`;
  d.onclick=()=>d.remove();document.body.appendChild(d)}
function editBack(i){F.back=i.id;if(!(window.SPC&&SPC.editPop)){toast("✏️ भाव बदलें अभी नहीं खुला");return}SPC.editPop(i);
  let n=0;const iv=setInterval(()=>{const sh=document.getElementById("sheet");if(++n>1500){clearInterval(iv);return}if(sh&&!sh.innerHTML.trim()){clearInterval(iv);SFG.open()}},400)}
let qt=0;
document.addEventListener("input",e=>{const t=e.target;if(t.id!=="sfgQ")return;F.q=t.value;F.shown=12;clearTimeout(qt);
  qt=setTimeout(()=>{const bd=document.querySelector(".sfg-sh .sfg-body");if(bd){bd.innerHTML=body();watchMore()}},250)});
document.addEventListener("click",e=>{const t=e.target;if(!t.closest||!t.closest(".sfg-sh"))return;let b;
  if(t.matches("[data-close]")){if(typeof closeSheet==="function")closeSheet();return}
  if((b=t.closest("[data-sfgf]"))){F.f=b.dataset.sfgf;F.shown=12;draw();return}
  if((b=t.closest("[data-sfgr]"))){F.rack=b.dataset.sfgr;F.shown=12;draw();return}
  if(t.closest("[data-sfgmore]")){more();return}
  if(t.closest("[data-sfgcl]")){const L=SFG.items().filter(i=>FG[i.id]&&FG[i.id].nt).map(i=>`${i.id} · ${nm(i)} · 📍${rk(i)||"-"} — ${FG[i.id].nt}`);
    const txt="📸 177 फोटो-घर — विक्रम जी के सुधार-नोट ("+L.length+")\n"+L.join("\n");
    (navigator.clipboard?navigator.clipboard.writeText(txt):Promise.reject()).then(()=>toast("📋 "+L.length+" नोट कॉपी — Claude को भेजें"),()=>prompt("कॉपी करें:",txt));return}
  const c=t.closest("[data-sfgid]");if(!c)return;const i=IT(c.dataset.sfgid);if(!i)return;
  if((b=t.closest("[data-sfgsel]"))){F.sel[i.id]=b.dataset.sfgsel;redrawCard(i);return}
  if((b=t.closest("[data-sfgzoom]"))){zoom(i,b.dataset.sfgzoom);return}
  if(!(b=t.closest("[data-sfga]")))return;const a=b.dataset.sfga,O=SFG.order(i),k=F.sel[i.id]&&O.includes(F.sel[i.id])?F.sel[i.id]:vis(i)[0]||O[0];
  if(a==="cam")return shoot(i);if(a==="edit")return editBack(i);
  if(a==="note"){const r=rec(i),v=prompt("📝 इस सामान की फोटो में क्या सुधार चाहिए? (Claude के लिए)",r.nt||"");if(v==null)return;r.nt=v.trim();r.at=Date.now();save();redrawCard(i);return}
  if(a==="ok"){const r=touch(i);r.t=r.t?0:1;save();redrawCard(i);if(navigator.vibrate)try{navigator.vibrate(20)}catch(x){}return}
  if(!k)return;
  if(a==="app")return toApp(i,k);
  if(a==="main"){const r=touch(i);r.o=[k,...r.o.filter(x=>x!==k)];r.h=(r.h||[]).filter(x=>x!==k)}
  else if(a==="up")move(i,k,-1);else if(a==="dn")move(i,k,1);
  else if(a==="hide"){const r=touch(i);r.h=r.h||[];r.h=r.h.includes(k)?r.h.filter(x=>x!==k):[...r.h,k]}
  save();redrawCard(i)});
const css=document.createElement("style");css.textContent=`.sfg-sh{--sg-card:var(--card,#fff);--sg-line:var(--line,#e5e7eb);--sg-soft:var(--soft,#f1f5f9)}
html body .sheet.sfg-sh{background:var(--card,#fff);-webkit-backdrop-filter:none;backdrop-filter:none}
html body .sfg-sh .sfg-f,html body .sfg-sh .sfg-rks{display:flex;flex-wrap:nowrap!important;gap:6px;overflow-x:auto;flex-wrap:nowrap;margin:4px 0 8px;padding-bottom:2px}.sfg-f .chip,.sfg-rks .chip{flex:0 0 auto;min-height:40px}
.sfg-cl{display:block;width:100%;min-height:46px;margin:8px 0 4px;border:1px solid var(--sg-line);border-radius:14px;background:var(--sg-card);color:#b4232c;font-weight:700;font-size:15px}
.sfg-hint{margin:6px 2px 10px}.sfg-rk{margin:16px 2px 8px;font-size:20px}
.sfg-c{background:var(--sg-card);border:1px solid var(--sg-line);border-radius:18px;padding:12px;margin:0 0 14px;box-shadow:0 1px 3px rgba(0,0,0,.06)}
.sfg-h{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap}.sfg-h b{font-size:18px;line-height:1.25}.sfg-h small{opacity:.7;font-size:13px}
.sfg-ok{margin-left:auto;background:#dcfce7;color:#166534;border-radius:999px;padding:3px 10px;font-weight:700;font-size:13px}
.sfg-info{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin:8px 0;font-size:12px}.sfg-info span{background:var(--sg-soft);border-radius:10px;padding:6px;text-align:center;line-height:1.3}.sfg-info b{display:block;font-size:14px}
.sfg-big{position:relative;display:block;width:100%;aspect-ratio:4/3;border:0;padding:0;border-radius:16px;overflow:hidden;background:var(--sg-soft)}.sfg-big img{width:100%;height:100%;object-fit:contain;background:#fff}
.sfg-none{display:flex;align-items:center;justify-content:center;font-size:15px;opacity:.8}
.sfg-cap{position:absolute;left:10px;bottom:10px;background:rgba(0,0,0,.72);color:#fff;border-radius:12px;padding:6px 12px;font-weight:700;font-size:14px}
.sfg-strip{display:flex;gap:10px;overflow-x:auto;margin:10px 0;padding:2px}.sfg-t{flex:0 0 88px;border:2px solid transparent;border-radius:14px;padding:3px;background:none;position:relative}
.sfg-t img{width:100%;aspect-ratio:1;object-fit:contain;background:#fff;border-radius:10px;display:block}.sfg-t.on{border-color:#15803d}.sfg-t.hd img{opacity:.35}
.sfg-n{position:absolute;left:6px;top:6px;min-width:24px;height:24px;border-radius:12px;background:rgba(0,0,0,.65);color:#fff;font-size:13px;line-height:24px;text-align:center;padding:0 4px}
.sfg-t small{display:block;font-size:11px;opacity:.7;text-align:center;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sfg-b{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.sfg-btn{min-height:48px;border-radius:14px;border:1px solid var(--sg-line);background:var(--sg-card);font-size:14px;font-weight:600;color:inherit;padding:4px}
.sfg-btn.pri{background:#86efac;border-color:#86efac;color:#14532d}.sfg-btn.gr{background:#dcfce7;color:#166534}.sfg-btn:disabled{opacity:.45}
.sfg-nt{margin:8px 2px 0;font-size:13px;background:#fef9c3;color:#713f12;border-radius:10px;padding:6px 10px}.sfg-more{margin:6px 0 20px}
.sfg-zm{position:fixed;inset:0;z-index:99999;background:rgba(0,0,0,.92);display:flex;align-items:center;justify-content:center}.sfg-zm img{max-width:100%;max-height:100%;object-fit:contain}
.sfg-zm button{position:absolute;top:14px;right:14px;width:48px;height:48px;border-radius:24px;border:0;font-size:20px}`;document.head.appendChild(css);
const reg=()=>{if(window.SMN&&SMN.ACTS&&!SMN.ACTS.some(a=>a.k==="sfg")){SMN.ACTS.push({k:"sfg",i:"📸",t:"फोटो-घर (रैक-वार)",d:"हर सामान की सारी फोटो — कौन-सी ऑनलाइन मुख्य, ऐप में कौन-सी · MRP, भाव, रैक एक जगह",g:"malik",o:1,run:()=>SFG.open(),need:"SFG",kw:"photo foto ghar फोटो घर online mukhya मुख्य rack रैक gallery गैलरी chunav चुनाव"});return true}return false};
if(!reg()){let t=0;const iv=setInterval(()=>{if(reg()||++t>40)clearInterval(iv)},250)}
return SFG})();
