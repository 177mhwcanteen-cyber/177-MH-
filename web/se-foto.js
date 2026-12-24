/* 📸 फ़ोटो लगाएँ (11-12-2026, विक्रम जी: "सामान की फ़ोटो लगाने का आसान तरीका + बिना फ़ोटो वाले सामान की सूची") — window.SFT
   ☰ → 📸 फ़ोटो लगाएँ:  ऊपर गिनती (बिना फ़ोटो · धुंधली · दुकान की खींची), खोज, फिर सूची (📍 रैक के क्रम में — रैक-दर-रैक घूमकर खींचें)।
   "📷 एक-एक करके" = कैमरा-घेरा: एक सामान दिखे (नाम, 📍, बारकोड, MRP) → 📷 खींचें → फ़ोटो लगे → अपने-आप अगला; ⏭ छोड़ें।
   हर फ़ोटो ≤20 KB (SPH.compress) और उसी रास्ते से जो 🛠️ सुधार में है (SUD.photo): मालिक = सीधी items/photos में,
   साथी = कतार (days/<d>/meta/fixph_*) → मालिक का फोन अपने-आप लगाता है। नए Firestore नियम नहीं, नई APK नहीं।
   तम्बाकू/छिपे/आभासी सामान सूची में नहीं (SPH.need)। कुछ मिटता नहीं। जाँच: tests/photo.py (SFT) */
window.SFT=(function(){const SFT={};
const E=s=>typeof esc==="function"?esc(s):String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const nm=i=>{const s=i.short||i.name||"";return window.SE&&SE.capNm?SE.capNm(s):String(s).toUpperCase()};
const rk=i=>String(i.rack||"").trim();
const rkKey=i=>{const m=rk(i).match(/^(\d+)(?:-(\d+))?/);return m?(+m[1])*1000+(+(m[2]||0)):999999};
const F={f:"none",q:"",i:0,skip:{}};
const KIND={none:"🚫 बिना फ़ोटो",bad:"🌫️ धुंधली",shop:"📱 दुकान की खींची"};
/* सूची: f = none | bad | shop | all (खोज के लिए सब सामान — फ़ोटो बदलनी हो) */
SFT.list=function(f){f=f||F.f;if(!window.SPH||!SPH.need||typeof S==="undefined")return [];
  let L;if(f==="all")L=S.items.filter(i=>i.active!==false&&!i.virtual&&!(typeof isTob==="function"&&isTob(i)));
  else{const w={none:0,bad:1,shop:2}[f];L=SPH.need().filter(x=>x.w===w).map(x=>x.i)}
  return L.slice().sort((a,b)=>rkKey(a)-rkKey(b)||nm(a).localeCompare(nm(b)))};
SFT.counts=function(){const c={none:0,bad:0,shop:0};if(!window.SPH||!SPH.need)return c;SPH.need().forEach(x=>{c[["none","bad","shop"][x.w]]++});return c};
const find=()=>{const q=F.q.trim().toLowerCase();const L=SFT.list(q?"all":F.f);if(!q)return L;
  const H=L.filter(i=>[i.name,i.short,i.hi,i.brand,i.code,i.barcode,i.bc,i.rack].some(v=>v&&String(v).toLowerCase().includes(q)));return window.SKO?SKO.or(H,q,i=>L.includes(i)):H};
const thumb=i=>{const s=window.SE&&SE.photoSrc?SE.photoSrc(i):"";return s?`<img class="sft-im" src="${E(s)}" alt="" loading="lazy">`:`<span class="sft-im sft-no" aria-hidden="true">📦</span>`};
const bc=i=>i.barcode||i.bc||i.code||"";
const rowsHTML=L=>L.length?`<div class="sft-l">${L.slice(0,150).map(i=>`<div class="sft-r" data-sftrow="${E(i.id)}">${thumb(i)}<div class="sft-m"><b>${E(nm(i))}</b><small>${rk(i)?"📍 "+E(rk(i))+" · ":""}${bc(i)?E(bc(i))+" · ":""}${i.mrp?"MRP ₹"+E(i.mrp):""}</small></div><button type="button" class="chip sft-cam" data-sftone="${E(i.id)}" aria-label="${E(nm(i))} की फ़ोटो खींचें">📷</button></div>`).join("")}${L.length>150?`<p class="note">और ${L.length-150} — खोज से ढूँढें</p>`:""}</div>`
  :`<p class="note" style="text-align:center;margin:18px 0">${F.q?"कोई सामान नहीं मिला":"🎉 इस सूची में कोई सामान नहीं"}</p>`;
/* 📷 कैमरा-घेरा: अभी वाला सामान */
const cur=()=>{const L=SFT.list(F.f).filter(i=>!F.skip[i.id]);return {L,it:L[0]||null}};
function loopHTML(){const {L,it}=cur();if(!it)return `<div class="sft-loop"><p style="font-size:18px;text-align:center;margin:20px 0">🎉 सब हो गया — इस सूची में कोई सामान बाकी नहीं</p><button class="big" data-sftstop>← सूची पर</button></div>`;
  return `<div class="sft-loop"><p class="note">बाकी ${L.length} · ${KIND[F.f]}</p>
   <div class="sft-cur">${thumb(it)}<div><b class="sft-big">${E(nm(it))}</b>${it.hi?`<span>${E(it.hi)}</span>`:""}
    <span>${rk(it)?"📍 रैक <b>"+E(rk(it))+"</b>":"📍 रैक नहीं लिखा"}${bc(it)?" · 🏷️ "+E(bc(it)):""}${it.mrp?" · MRP ₹"+E(it.mrp):""}</span></div></div>
   <button class="big sft-shoot" data-sftshoot="${E(it.id)}">📷 फ़ोटो खींचें</button>
   <div class="seg"><button type="button" class="chip" data-sftskip="${E(it.id)}">⏭ छोड़ें, अगला</button><button type="button" class="chip" data-sftstop>✕ घेरा बंद</button></div>
   <p class="note">पैकेट सामने से, सीधा, अच्छी रोशनी में — नाम पढ़ा जाए। फ़ोटो अपने-आप छोटी (≤20 KB) होकर लगती है।</p></div>`}
function draw(){if(typeof S==="undefined")return;const c=SFT.counts(),L=find();
  $("#sheet").innerHTML=`<div class="scrim" data-close><div class="sheet px sft-sh" role="dialog" aria-label="फ़ोटो लगाएँ"><div class="grab"></div>
  <div class="sh-head"><div><h3>📸 फ़ोटो लगाएँ</h3><span class="note">बिना फ़ोटो वाले सामान — रैक के क्रम में, एक-एक करके</span></div><button class="x" data-close aria-label="बंद करें">✕</button></div>
  ${F.loop?loopHTML():`<div class="seg sft-f">${["none","bad","shop"].map(k=>`<button type="button" class="chip" data-sftf="${k}" aria-pressed="${F.f===k&&!F.q}">${KIND[k]} <b>${c[k]}</b></button>`).join("")}</div>
  <button class="big" data-sftgo ${c[F.f]?"":"disabled"}>📷 एक-एक करके खींचें (${c[F.f]})</button>
  <label class="fld">🔍 कोई भी सामान खोजें (फ़ोटो बदलनी हो तो भी)<input class="inp" id="sftQ" value="${E(F.q)}" placeholder="नाम / बारकोड / रैक" autocomplete="off"></label>
  ${rowsHTML(L)}`}</div></div>`}
SFT.open=function(f){if(f)F.f=f;F.loop=0;F.skip={};draw()};
/* एक फ़ोटो: SUD.photo (मालिक सीधी, साथी कतार); SUD न हो तो सिर्फ़ मालिक SPH.save */
SFT.put=async function(it,blob){if(!it||!blob)return false;
  if(window.SUD&&SUD.photo)return await SUD.photo(it,blob);
  if(!S.isOwner&&!S.demo){toast("फ़ोटो लगाना अभी सिर्फ़ मालिक के फोन से");return false}
  try{const tag=await SPH.save(it.id,blob),p={photo:tag,photoBad:0,photoOk:0,photoSrc:"shop"};Object.assign(it,p);if(!S.demo&&S.db)await S.db.doc("items/"+it.id).update(p);return true}
  catch(e){toast("फ़ोटो सेव नहीं हुई — इंटरनेट देखें");return false}};
const IT=id=>(S.items||[]).find(i=>i.id===id);
function shoot(it,after){const fi=document.createElement("input");fi.type="file";fi.accept="image/*";fi.capture="environment";
  fi.onchange=async()=>{const f=fi.files&&fi.files[0];if(!f)return;toast("📸 फ़ोटो छोटी करके लग रही है…");
    if(await SFT.put(it,f)){toast("✓ "+nm(it)+" — फ़ोटो लग गई");if(navigator.vibrate)try{navigator.vibrate(30)}catch(e){}}after()};fi.click()}
let qt=0;
document.addEventListener("input",e=>{const t=e.target;if(t.id!=="sftQ")return;F.q=t.value;clearTimeout(qt);
  qt=setTimeout(()=>{const s=t.selectionStart;draw();const n=document.getElementById("sftQ");if(n){n.focus();try{n.setSelectionRange(s,s)}catch(x){}}},250)});
document.addEventListener("click",e=>{const t=e.target;if(!t.closest||!t.closest(".sft-sh"))return;let b;
  if(t.matches("[data-close]")){if(typeof closeSheet==="function")closeSheet();return}
  if((b=t.closest("[data-sftf]"))){F.f=b.dataset.sftf;F.q="";draw();return}
  if(t.closest("[data-sftgo]")){F.loop=1;F.q="";F.skip={};draw();return}
  if(t.closest("[data-sftstop]")){F.loop=0;draw();return}
  if((b=t.closest("[data-sftskip]"))){F.skip[b.dataset.sftskip]=1;draw();return}
  if((b=t.closest("[data-sftshoot]"))){const it=IT(b.dataset.sftshoot);if(it)shoot(it,()=>{F.skip[it.id]=1;if(document.querySelector(".sft-sh"))draw()});return}
  if((b=t.closest("[data-sftone]"))){const it=IT(b.dataset.sftone);if(it)shoot(it,()=>{if(document.querySelector(".sft-sh"))draw()});return}});
const css=document.createElement("style");css.textContent=`.sft-f{flex-wrap:wrap;margin:4px 0 8px}.sft-l{margin-top:8px}.sft-r{display:flex;align-items:center;gap:10px;padding:6px 2px;border-bottom:1px solid var(--line,#e5e7eb)}
.sft-im{width:48px;height:48px;border-radius:10px;object-fit:cover;flex:0 0 48px;background:var(--soft,#eef2ff)}.sft-no{display:flex;align-items:center;justify-content:center;font-size:22px}
.sft-m{flex:1;min-width:0}.sft-m b{display:block;font-size:14px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.sft-m small{display:block;font-size:12px;opacity:.8}
.sft-cam{min-width:44px;min-height:40px;font-size:18px}.sft-loop{padding:4px 0}.sft-cur{display:flex;gap:12px;align-items:center;margin:8px 0 12px}.sft-cur .sft-im{width:84px;height:84px;flex-basis:84px}
.sft-cur span{display:block;font-size:13px;margin-top:2px}.sft-big{font-size:19px;line-height:1.25}.sft-shoot{font-size:18px;min-height:56px}`;document.head.appendChild(css);
const reg=()=>{if(window.SMN&&SMN.ACTS&&!SMN.ACTS.some(a=>a.k==="sft")){SMN.ACTS.push({k:"sft",i:"📸",t:"फ़ोटो लगाएँ",d:"बिना फ़ोटो वाले सामान — रैक के क्रम में, एक-एक करके कैमरे से",g:"roz",run:()=>SFT.open(),need:"SFT",kw:"photo foto camera फोटो फ़ोटो कैमरा tasveer तस्वीर bina"});return true}return false};
if(!reg()){let t=0;const iv=setInterval(()=>{if(reg()||++t>40)clearInterval(iv)},250)}
return SFT})();
