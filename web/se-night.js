/* 🌙 रात का पक्का हिसाब (विक्रम जी 07-12-2026, बड़ा काम चरण 4) — 177 MH + भैरव दोनों
   पुराना "रात का एक पन्ना" (se-rpt.js SRP.night*) + अब: सामान-वार बिक्री, हर सामान का स्टॉक "सुबह → आया → बिका → अभी",
   कम स्टॉक, स्टॉक में गड़बड़ (बिका पर स्टॉक नहीं घटा · उल्टा/माइनस स्टॉक), गल्ला मिलान — A4 पर तालिका, WhatsApp पर छोटा।
   रात 10 बजे (SRP.NIGHT_H) मालिक के फोन पर अपने-आप; साथी को सिर्फ़ उनकी अपनी बिक्री (मुनाफ़ा/कुल नहीं)।
   स्टॉक की हलचल = आज का stockLog (बिल, खरीद/खेप/माल आया, गिनती, रद्द, खराब) — सुबह = अभी − आज की कुल हलचल। */
window.SNT=(function(){
  const SNT={log:null,logD:"",logTs:0};
  const n=v=>{const x=parseFloat(v);return isFinite(x)?x:0},R2=v=>Math.round(n(v)*1000)/1000;
  const E=s=>typeof esc==="function"?esc(s):String(s==null?"":s);
  const RS=v=>typeof rs==="function"?rs(v):"₹"+Math.round(v);
  const T=()=>typeof today==="function"?today():new Date().toISOString().slice(0,10);
  const fd=d=>typeof fdate==="function"?fdate(d):d;
  const own=()=>typeof S!=="undefined"&&!!S.isOwner;
  const nm=it=>it?(window.SE&&SE.capNm?SE.capNm(it.short||it.name):(it.short||it.name)):"";
  const fq=(q,u)=>typeof window.fq==="function"?window.fq(q,u):(R2(q)+(u==="kg"?" कि.":""));
  /* आज का stockLog (सिर्फ़ मालिक — साथी के लिए नियम नहीं, ज़रूरत भी नहीं) */
  SNT.load=async function(force){const d=T();if(!own()||S.demo||!S.db)return SNT.log;
    if(!force&&SNT.logD===d&&Date.now()-SNT.logTs<60000)return SNT.log;
    /* 🔥 14-12: पहले हर मिनट आज का पूरा stockLog दोबारा (13-12: 3,252 पढ़ाई) — अब पूरा 3 घंटे में एक बार, बीच में सिर्फ़ नया (ts > आख़िरी − 30 मिनट) */
    const full=force||SNT.logD!==d||!SNT._ids||Date.now()-(SNT._fullTs||0)>3*36e5;
    try{if(full){const q=await S.db.collection("stockLog").where("date","==",d).get();SNT._ids={};SNT.log=[];
        q.docs.forEach(x=>{SNT._ids[x.id]=1;SNT.log.push(x.data())});SNT._fullTs=Date.now()}
      else{const mx=SNT.log.reduce((m,r)=>Math.max(m,+r.ts||0),0);const q=await S.db.collection("stockLog").where("ts",">",Math.max(mx,SNT._fullTs||0,new Date(d+"T00:00:00+05:30").getTime())-30*60e3).get();
        q.docs.forEach(x=>{if(SNT._ids[x.id])return;const v=x.data();if(v.date!==d)return;SNT._ids[x.id]=1;SNT.log.push(v)})}
      SNT.logD=d;SNT.logTs=Date.now()}catch(e){SNT._failTs=Date.now()}
    return SNT.log};
  const pid=(id,q)=>typeof packMap==="function"?packMap(id,q):[id,q];
  const tracked=id=>{const it=typeof item==="function"?item(id):null;return !!(it&&(it.track||(it.packOf&&typeof item==="function"&&(item(it.packOf)||{}).track)))};
  SNT.calc=function(){const d=T(),mine=own()?(b=>true):(b=>!b.by||b.by===(S.uid||""));
    const bills=((S.billsDate===d?S.dayBills:[])||[]).filter(b=>!b.pending||b.no).filter(mine);
    const ok=bills.filter(b=>!b.cancelled);
    /* सामान-वार बिक्री (जैसा बिका, पैकेट अलग) */
    const sale={};for(const b of ok)for(const l of b.lines||[]){if(l.free&&!(+l.amt>0))continue;const k=l.id||l.name;const s=sale[k]||(sale[k]={id:l.id,name:l.name,unit:l.unit,qty:0,amt:0,bills:0});s.qty=R2(s.qty+n(l.qty));s.amt=R2(s.amt+n(l.amt));s.bills++}
    const items=Object.values(sale).sort((a,b)=>b.amt-a.amt);
    /* पीस में बिका (स्टॉक से मिलाने के लिए) */
    const soldP={};for(const b of ok)for(const l of b.lines||[]){if(!l.id||!tracked(l.id))continue;const [p,q]=pid(l.id,n(l.qty));soldP[p]=R2((soldP[p]||0)+q)}
    const res={d,bills:bills.length,ok:ok.length,items,stock:[],bad:[],low:[],hasLog:!!SNT.log&&SNT.logD===d};
    if(!own())return res;
    const mv={};const add=(id,k,v)=>{const m=mv[id]||(mv[id]={bill:0,in:0,oth:0});m[k]=R2(m[k]+v)};
    for(const g of (res.hasLog?SNT.log:[])){const why=String(g.why||""),v=n(g.d);if(!g.itemId||!v)continue;
      if(/^बिल /.test(why))add(g.itemId,"bill",v);else if(v>0&&!/रद्द|गिनती|सुधार|ओपनिंग|जाँच|वापसी बिल/.test(why))add(g.itemId,"in",v);else add(g.itemId,"oth",v)}
    const ids=new Set([...Object.keys(mv),...Object.keys(soldP)]);
    for(const id of ids){const it=typeof item==="function"?item(id):null;const now=n(((S.pstock||{})[id]||{}).qty),m=mv[id]||{bill:0,in:0,oth:0};
      const morning=R2(now-m.bill-m.in-m.oth),sold=soldP[id]||0,cut=R2(-m.bill);
      const row={id,name:nm(it)||id,unit:(it||{}).unit,morning,in:m.in,sold,oth:m.oth,now:R2(now),cut};res.stock.push(row);
      if(res.hasLog&&sold>0&&Math.abs(sold-cut)>0.01)res.bad.push({...row,why:cut<0.01?"बिका पर स्टॉक नहीं घटा":"बिका "+fq(sold,row.unit)+", स्टॉक से घटा "+fq(cut,row.unit)});
      if(now<-0.001)res.bad.push({...row,why:"स्टॉक माइनस (उल्टा) — गिनती/खरीद चढ़ाएँ"})}
    /* 11-12 ऑडिट-2: जो सामान आज हिला ही नहीं पर पहले से माइनस है, वह भी दिखे (पहले छूट जाता था) */
    {const old=(S.items||[]).filter(i=>i.track&&i.active!==false&&!i.virtual&&!ids.has(i.id)&&S.pstock&&S.pstock[i.id]&&n(S.pstock[i.id].qty)<-0.001);res.negOld=old.length;
      old.slice(0,15).forEach(i=>{const q=R2(n(S.pstock[i.id].qty));res.bad.push({id:i.id,name:nm(i)||i.id,unit:i.unit,morning:q,in:0,sold:0,oth:0,now:q,cut:0,why:"पहले से स्टॉक माइनस (उल्टा) — गिनती/खरीद चढ़ाएँ"})})}
    res.stock.sort((a,b)=>b.sold-a.sold||a.name.localeCompare(b.name));
    res.low=(S.items||[]).filter(i=>i.track&&i.active!==false&&!i.virtual&&S.pstock&&S.pstock[i.id]&&n(S.pstock[i.id].qty)<=n(i.min||2)&&n(S.pstock[i.id].qty)>=0).map(i=>({name:nm(i),now:n(S.pstock[i.id].qty),min:n(i.min||2),unit:i.unit}));
    return res};
  /* WhatsApp के लिए छोटा (पुराने पन्ने के नीचे जुड़ता है) */
  SNT.text=function(x){x=x||SNT.calc();let t="";
    if(x.items.length)t+="\n━━━━━━━━━━━━\n*📦 सामान-वार बिक्री (ऊपर के "+Math.min(12,x.items.length)+")*\n"+x.items.slice(0,12).map((s,i)=>`${i+1}. ${s.name} — ${fq(s.qty,s.unit)} · ${RS(s.amt)}`).join("\n");
    if(own()){
      if(x.stock.length)t+="\n━━━━━━━━━━━━\n*📊 स्टॉक (सुबह → आया → बिका → अभी)*\n"+x.stock.slice(0,12).map(r=>`${r.name}: ${R2(r.morning)} → +${R2(r.in)} → −${R2(r.sold)} → ${R2(r.now)}`).join("\n")+(x.stock.length>12?`\n… और ${x.stock.length-12} (A4 पर पूरी)`:"");
      t+="\n⚠ स्टॉक गड़बड़: "+(x.hasLog?(x.bad.length?x.bad.slice(0,8).map(b=>b.name+" ("+b.why+")").join(", "):"कोई नहीं ✅"):"(स्टॉक-लॉग नहीं आया — नेट)")}
    return t};
  /* A4: पूरी तालिकाएँ */
  SNT.a4=function(x){x=x||SNT.calc();const td=(v,c)=>`<td${c?` class="${c}"`:""}>${v}</td>`;let h=`<style>table{border-collapse:collapse;width:100%;margin:2mm 0 5mm;font:10pt sans-serif}th,td{border:0.2mm solid #999;padding:1mm 1.5mm;text-align:left}th{background:#eee}td.r{text-align:right}tr.bad td{background:#ffe4e1}h3{font:800 12pt sans-serif;margin:4mm 0 1mm}</style>`;
    h+=`<h3>📦 सामान-वार बिक्री (${x.items.length})</h3><table><tr><th>#</th><th>सामान</th><th>मात्रा</th><th>बिल</th><th>रकम</th></tr>${x.items.map((s,i)=>`<tr>${td(i+1)}${td(E(s.name))}${td(E(fq(s.qty,s.unit)),"r")}${td(s.bills,"r")}${td(E(RS(s.amt)),"r")}</tr>`).join("")}</table>`;
    if(own()){const bad=new Set(x.bad.map(b=>b.id));
      h+=`<h3>📊 स्टॉक — सुबह → आया → बिका → अभी (${x.stock.length})</h3>${x.hasLog?"":"<p>⚠ आज का स्टॉक-लॉग नहीं आया (नेट) — सुबह/आया अधूरे</p>"}<table><tr><th>सामान</th><th>सुबह</th><th>आया</th><th>बिका</th><th>दूसरा</th><th>अभी</th></tr>${x.stock.map(r=>`<tr${bad.has(r.id)?' class="bad"':""}>${td(E(r.name))}${td(R2(r.morning),"r")}${td("+"+R2(r.in),"r")}${td("−"+R2(r.sold),"r")}${td(r.oth?(r.oth>0?"+":"")+R2(r.oth):"","r")}${td("<b>"+R2(r.now)+"</b>","r")}</tr>`).join("")}</table>`;
      h+=`<h3>⚠ स्टॉक में गड़बड़ (${x.bad.length})</h3>${x.bad.length?`<table><tr><th>सामान</th><th>क्या</th></tr>${x.bad.map(b=>`<tr class="bad">${td(E(b.name))}${td(E(b.why))}</tr>`).join("")}</table>`:"<p>कोई नहीं ✅</p>"}`;
      h+=`<h3>📉 कम स्टॉक (${x.low.length})</h3>${x.low.length?`<table><tr><th>सामान</th><th>अभी</th><th>कम से कम</th></tr>${x.low.map(l=>`<tr>${td(E(l.name))}${td(R2(l.now),"r")}${td(R2(l.min),"r")}</tr>`).join("")}</table>`:"<p>कोई नहीं</p>"}`}
    return h};
  /* कार्ड में: सामान-वार + स्टॉक का छोटा रूप */
  SNT.cardHTML=function(x){x=x||SNT.calc();const top=x.items.slice(0,8);
    let h=`<div class="snt"><h4 style="margin:10px 0 4px">📦 सामान-वार बिक्री <small class="note">(${x.items.length})</small></h4>${top.length?`<div class="snt-l">${top.map(s=>`<div class="snt-r"><span>${E(s.name)}</span><b>${E(fq(s.qty,s.unit))} · ${E(RS(s.amt))}</b></div>`).join("")}</div>`:`<p class="note">आज अभी कोई बिक्री नहीं</p>`}`;
    if(own()){h+=`<h4 style="margin:10px 0 4px">📊 स्टॉक: सुबह → आया → बिका → अभी <small class="note">(${x.stock.length} सामान में हलचल)</small></h4>`+(x.hasLog?"":`<p class="note">⏳ आज का स्टॉक-लॉग ला रहे हैं…</p>`)+
      `<div class="snt-l">${x.stock.slice(0,8).map(r=>`<div class="snt-r"><span>${E(r.name)}</span><b>${R2(r.morning)} → +${R2(r.in)} → −${R2(r.sold)} → ${R2(r.now)}</b></div>`).join("")}</div>`+
      `<p class="${x.bad.length?"snt-bad":"note"}" style="margin:6px 0 0">${x.bad.length?"⚠ स्टॉक गड़बड़: "+x.bad.slice(0,6).map(b=>E(b.name)+" — "+E(b.why)).join(" · "):x.hasLog?"✅ स्टॉक में कोई गड़बड़ नहीं":""}</p>`}
    return h+`</div>`};
  /* पुराने पन्ने में जोड़ो */
  const hook=()=>{if(!window.SRP||SRP._snt)return;SRP._snt=1;
    const t0=SRP.nightText,a0=SRP.nightA4,h0=SRP.nightHTML,au=SRP.nightAuto;
    SRP.nightText=function(){return t0()+SNT.text()};
    SRP.nightA4=function(){return a0()+SNT.a4()};
    SRP.nightHTML=function(){const h=h0();return h.replace(/(<div class="srp-btns">)/,SNT.cardHTML()+"$1")};
    SRP.nightAuto=function(force){/* 07-12: पढ़ाई फेल हो (कोटा) तो हर मिनट नहीं, 10 मिनट बाद */if(own()&&!S.demo&&SNT.logD!==T()){if(!force&&Date.now()-(SNT._failTs||0)<10*60e3)return false;SNT.load(true).then(()=>{try{au(force)}catch(e){}});return false}return au(force)}};
  hook();setTimeout(hook,500);
  /* 👤 साथी: रात 10 बजे सिर्फ़ अपनी बिक्री (एक बार) */
  SNT.busy=()=>{try{return !!((S.cart||[]).length||String(S.q||"").trim()||S.saving||(window.SB&&SB._hold)||document.documentElement.classList.contains("camon")||document.querySelector("#sheet>*"))}catch(e){return false}};
  SNT.staffAuto=function(){try{if(typeof S==="undefined"||own()||!S.uid||S.demo)return;const d=T(),H=window.SRP&&SRP.NIGHT_H!=null?SRP.NIGHT_H:22;
    if(new Date().getHours()<H||localStorage.getItem("se_night_st")===d)return;
    /* 🟢 24-12: रात 10 बजे बिल बनाते-बनाते यह पन्ना बिलिंग के ऊपर खुल जाता था — ट्रे में सामान/खोज/कैमरा/कोई शीट हो तो अभी नहीं, अगले मिनट फिर देखो */
    if(SNT.busy())return;localStorage.setItem("se_night_st",d);
    const ok=((S.billsDate===d?S.dayBills:[])||[]).filter(b=>!b.cancelled&&b.by===S.uid);let c=0,u=0,ud=0,tot=0;ok.forEach(b=>{const p=b.pay||{};c+=n(p.cash);u+=n(p.upi);ud+=n(p.udhar);tot+=n(b.total)});
    const nmv=typeof biller==="function"?biller():"";const txt=`🌙 ${nmv} — आज आपकी बिक्री ${RS(tot)} (${ok.length} बिल) · नकद ${RS(c)} · UPI ${RS(u)} · उधार ${RS(ud)}`+(tot-c-u-ud>0.5?` · ⏳ भुगतान बाकी ${RS(tot-c-u-ud)}`:"");
    const sh=document.getElementById("sheet");if(sh&&!sh.querySelector(".sheet,.qpop")){sh.innerHTML=`<div class="scrim" data-close><div class="sheet px" role="dialog" aria-label="आज की आपकी बिक्री"><div class="grab"></div>
      <div class="sh-head"><div><h3>🌙 आज आपकी बिक्री — ${fd(d)}</h3><span class="note">सिर्फ़ आपके बिल</span></div><button class="x" data-close aria-label="बंद करें">✕</button></div>
      <p style="font:700 17px/1.6 inherit">${E(txt)}</p>${SNT.cardHTML()}<div class="srp-btns"><button type="button" class="big" data-sntwa>💬 WhatsApp पर भेजें</button></div></div></div>`}else toast(txt);
    SNT._st=txt}catch(e){}};
  document.addEventListener("click",e=>{if(e.target.closest("[data-sntwa]")){const t=(SNT._st||"")+SNT.text();try{window.open(typeof waLink==="function"?waLink(t,""):"https://wa.me/?text="+encodeURIComponent(t),"_blank")}catch(x){}}});
  setInterval(()=>SNT.staffAuto(),60000);setTimeout(()=>SNT.staffAuto(),9000);
  /* रूप */
  try{const st=document.createElement("style");st.textContent=`.snt-l{display:grid;gap:3px}.snt-r{display:flex;justify-content:space-between;gap:8px;padding:5px 8px;border-radius:10px;background:var(--surface2,#f3f4fa);font-size:14px}.snt-r span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.snt-r b{white-space:nowrap;font-variant-numeric:tabular-nums}.snt-bad{color:var(--danger,#c42f28);font-weight:700}`;document.head.appendChild(st)}catch(e){}
  return SNT})();
