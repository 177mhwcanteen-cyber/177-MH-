/* 🧾 11-12-2026 (ऑडिट-सूची 7, विक्रम जी): ₹500 से ऊपर के ख़र्च पर पर्ची की फ़ोटो ज़रूरी = window.SKP
   - ख़र्च सेव होने से पहले SKP.gate(amt): ₹500 तक "" (फ़ोटो नहीं चाहिए); ऊपर हो तो कैमरा खुले → SPH.compress (≤20 KB) → data URL;
     फ़ोटो न दी = null → ⚖ 11-12 शाम (पत्थर का नियम "बिलिंग कभी न रुके"): ख़र्च फिर भी सेव (noPh:1), पीली पट्टी, ऑडिटर कार्ड में "🧾 बिना पर्ची" लाल।
   - फ़ोटो ख़र्च के doc में ही (ph) बनते समय जाती है — kharch का update सिर्फ़ मालिक कर सकता है (नियम), इसलिए बाद में नहीं जुड़ती।
   - सूची में 🧾 = पर्ची देखें; पुराने ₹500+ बिना पर्ची वाले पर मालिक को "⚠ पर्ची नहीं"; ऑडिटर कार्ड में "🧾 बिना पर्ची"।
   - SKP._test = data URL → टेस्ट में कैमरा नहीं खुलता। */
(function(){
const SKP=window.SKP={LIMIT:500,_test:null};
SKP.need=amt=>(+amt||0)>=SKP.LIMIT;/* 11-12 ऑडिट-2: ठीक ₹500 पर भी पर्ची (नियम "₹500+") */
SKP.gate=function(amt){
  if(!SKP.need(amt))return Promise.resolve("");
  if(SKP._test!==null)return Promise.resolve(SKP._test||null);
  return new Promise(res=>{
    const inp=document.createElement("input");inp.type="file";inp.accept="image/*";inp.setAttribute("capture","environment");inp.style.display="none";
    let done=false;const fin=v=>{if(done)return;done=true;try{inp.remove()}catch(e){}res(v)};
    inp.onchange=async()=>{const f=inp.files&&inp.files[0];if(!f){fin(null);return}
      try{const u=window.SPH&&SPH.compress?await SPH.compress(f):null;fin(u||null)}catch(e){fin(null)}};
    window.addEventListener("focus",()=>setTimeout(()=>{if(!done&&!(inp.files&&inp.files.length))fin(null)},1500),{once:true});
    document.body.appendChild(inp);
    if(typeof toast==="function")toast("🧾 ₹"+SKP.LIMIT+" या ज़्यादा — पर्ची की फ़ोटो लें");
    inp.click();
  });
};
SKP.MSG="पर्ची की फ़ोटो नहीं ली — ख़र्च सेव हुआ, पर यह विक्रम जी की रिपोर्ट में लाल दिखेगा";
/* सूची की पंक्ति में जोड़ने वाला छोटा हिस्सा */
SKP.tag=function(k,owner){if(!k)return "";if(k.ph)return ` <button class="lnk" data-khph="${String(k.id||"").replace(/"/g,"")}" aria-label="पर्ची देखें">🧾</button>`;
  return owner&&SKP.need(k.amt)&&!k.void?` <small class="sau-r" style="color:var(--red,#c62828)">⚠ पर्ची नहीं</small>`:""};
SKP.view=function(id){const k=(S.kharch||[]).find(x=>x.id===id);if(!k||!k.ph)return;
  const d=document.createElement("div");d.className="scrim";d.style.cssText="position:fixed;inset:0;z-index:9999;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.75)";
  d.innerHTML=`<div style="max-width:94vw;max-height:90vh;text-align:center"><img src="${k.ph}" alt="पर्ची" style="max-width:94vw;max-height:80vh;border-radius:8px;background:#fff"><div style="color:#fff;margin-top:8px">${(k.what||"").replace(/</g,"&lt;")} · ₹${k.amt} · ${(k.byName||"").replace(/</g,"&lt;")} <button class="lnk" style="color:#fff;min-height:38px">✕ बंद</button></div></div>`;
  d.onclick=()=>d.remove();document.body.appendChild(d)};
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-khph]");if(b){e.preventDefault();e.stopPropagation();SKP.view(b.dataset.khph)}},true);
/* ऑडिटर कार्ड: साथी-वार बिना पर्ची के ₹500+ ख़र्च (सिर्फ़ आज वाले दिन का S.kharch) */
SKP.miss=function(){return (S.kharch||[]).filter(k=>!k.void&&SKP.need(k.amt)&&!k.ph)};
})();
