/* 📴 बिना नेट पूरा ऐप (17-12-2026, विक्रम जी: "रिचार्ज ख़त्म हो तो भी काम चलता रहे … नेट आते ही अपने-आप सूचनाएँ चली जाएँ") — window.SOF
   Firestore की हर लिखाई पहले फ़ोन की पक्की कतार (enablePersistence) में जाती है; पर उसका वादा सर्वर की हाँ तक लटकता था →
   बिना नेट हर "सेव" बटन अटकता था। यह परत: वादा = race(असली हाँ, छोटा समय) — काम आगे, असली हाँ बाद में अपने-आप।
   ⛔ बिल (commitBill/flushOutbox) SOF.strict में — वहाँ असली हाँ का पूरा इंतज़ार (outbox वही रास्ता)। runTransaction नहीं छुआ।
   ब्योरा docs/बिना-नेट-पूरा-ऐप-प्रॉम्प्ट-17-12.txt */
(function(){
const SOF=window.SOF={strict:0,pending:0,late:0,OFF_MS:300,SLOW_MS:2500};
const wait=ms=>new Promise(r=>setTimeout(r,ms));
let lastT=0;function lateErr(er,what){SOF.late++;const c=(er&&er.code)||"गलती";
  try{if(Date.now()-lastT>8000&&typeof toast==="function"){lastT=Date.now();toast("⚠ एक सूचना सर्वर पर नहीं गई ("+c+") — दोबारा करें","bad")}}catch(x){}
  try{window.SEW&&SEW.report&&SEW.report("बिना-नेट लिखाई बाद में फ़ेल: "+c+" — "+what,{c})}catch(x){}}
/* एक लिखाई का वादा → जल्दी लौटने वाला */
SOF.guard=function(p,what){if(!p||typeof p.then!=="function"||SOF.strict>0)return p;
  SOF.pending++;let done=false;const fin=()=>{if(!done){done=true;SOF.pending=Math.max(0,SOF.pending-1);SOF.bar()}};
  let early=false;
  p.then(fin,er=>{fin();if(early)lateErr(er,what||"")});
  const ms=navigator.onLine===false?SOF.OFF_MS:SOF.SLOW_MS;
  return Promise.race([p,wait(ms).then(()=>{early=true;SOF.bar();return undefined})])};
/* सख़्त हिस्सा (बिल) — असली इंतज़ार */
SOF.strictRun=async function(fn,self,args){SOF.strict++;try{return await fn.apply(self,args)}finally{SOF.strict--}};
SOF.patch=function(){try{const F=window.firebase&&firebase.firestore;if(!F)return;
  const w=(P,m,name)=>{if(!P||!P[m]||P[m]._sof)return;const f=P[m];P[m]=function(){return SOF.guard(f.apply(this,arguments),name+":"+((this&&this.path)||""))};P[m]._sof=1};
  if(F.DocumentReference){const P=F.DocumentReference.prototype;w(P,"set","set");w(P,"update","update");w(P,"delete","delete")}
  if(F.WriteBatch)w(F.WriteBatch.prototype,"commit","batch");SOF.on=!!(F.DocumentReference&&F.DocumentReference.prototype.set);
  if(F.CollectionReference){const P=F.CollectionReference.prototype;if(P.add&&!P.add._sof){const f=P.add;
    P.add=function(d){if(SOF.strict>0||typeof this.doc!=="function")return f.apply(this,arguments);const ref=this.doc();return Promise.resolve(ref.set(d)).then(()=>ref)};P.add._sof=1}}
}catch(e){}};
/* बिल के रास्ते सख़्त */
SOF.wrapBills=function(){try{for(const n of ["commitBill","flushOutbox"]){const f=window[n];if(typeof f==="function"&&!f._sof){const g=function(){return SOF.strictRun(f,this,arguments)};g._sof=1;window[n]=g}}}catch(e){}};
/* शांत गोला (19-12, विक्रम जी की फोटो: पूरी पट्टी टाइलें ढकती थी) — कोने में छोटा, नेट हो तो सिर्फ़ 45 से.+ अटकी सूचना पर */
let since=0,tmr=0;
SOF.msg=function(){const off=navigator.onLine===false,n=SOF.pending,long=since&&Date.now()-since>180000;
  return off?"📴 बिना नेट — सब फ़ोन में सेव है"+(n?" ("+n+" सूचना)":"")+"। कुछ नहीं करना, नेट आते ही अपने-आप जाएगा। बिलिंग चालू रखें।"
    :"⏳ "+n+" सूचना फ़ोन में सुरक्षित — "+(long?"Firebase की रोज़ की सीमा या धीमा नेट; ":"")+"सर्वर मिलते ही अपने-आप जाएँगी। कुछ नहीं करना, बिलिंग चालू रखें।"};
SOF.bar=function(){try{let b=document.getElementById("sofBar");const off=navigator.onLine===false,n=SOF.pending;
  if(!n){since=0}else if(!since)since=Date.now();
  const show=off||(n&&Date.now()-since>45000);
  if(!show){if(b)b.remove();if(n&&!tmr)tmr=setTimeout(()=>{tmr=0;SOF.bar()},46000);return}
  if(!b){b=document.createElement("button");b.id="sofBar";b.type="button";b.className="sof-chip";b.setAttribute("role","status");
    b.onclick=()=>{try{typeof toast==="function"?toast(SOF.msg()):alert(SOF.msg())}catch(e){}};document.body.appendChild(b)}
  b.textContent=(off?"📴":"⏳")+(n?" "+n:"");b.title=SOF.msg();b.setAttribute("aria-label",SOF.msg())}catch(e){}};
const st=document.createElement("style");st.textContent="#sofBar.sof-chip{position:fixed;left:8px;bottom:calc(env(safe-area-inset-bottom,0px) + 66px);z-index:60;min-width:38px;min-height:38px;padding:4px 10px;border-radius:19px;background:var(--surface,#fff);color:var(--ink,#123);border:1px solid var(--line,#ccd);font-size:13px;font-weight:700;box-shadow:0 2px 6px rgba(0,0,0,.15);opacity:.92}html.spl-q #sofBar,body.sheet-open #sofBar{display:none}";
document.head.appendChild(st);
addEventListener("online",()=>{SOF.bar();try{typeof flushOutbox==="function"&&setTimeout(flushOutbox,1500)}catch(e){}try{window.SPV&&setTimeout(SPV.fill,4000)}catch(e){}});
addEventListener("offline",()=>SOF.bar());
SOF.patch();
document.addEventListener("DOMContentLoaded",()=>{SOF.patch();SOF.wrapBills();SOF.bar()});
setTimeout(()=>{SOF.wrapBills()},0);
})();
