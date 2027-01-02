/* 📦 चालान: 177 MH → भैरव माल भेजना (विक्रम जी 07-12-2026, बड़ा काम चरण 5) — दोनों ऐप में यही फ़ाइल
   भेजने वाला (org mh177): ☰ → "📦 भैरव को भेजा" — सामान × गिनती (स्कैन/खोज) → सेव = 177 का स्टॉक घटे (adjStock),
     transfers/<no> (अपना, मालिक) + pub/tr_<no>_<टोकन> (सार्वजनिक, सिर्फ़ सामान-नाम-गिनती-भाव) + QR "BHC1|tr_…" (A4/WhatsApp)।
   लेने वाला (org bhairav): वही QR बिलिंग में स्कैन (या ☰ → "📥 177 MH से माल (चालान)" में कोड) → 177 का pub पढ़ो → हर सामान
     कितना पहुँचा (पहले से भरा = भेजा) → पक्का = भैरव का स्टॉक बढ़े (adjStock), सामान न हो तो पहचान-सूची से बने (SPN.adopt),
     transfersIn/<docId> (अपना) + pub/trin_<docId> (पावती, सार्वजनिक)। एक चालान एक ही बार।
   रिपोर्ट दोनों तरफ़: कितना गया / कितना पहुँचा / कम पहुँचा = लाल (भेजने वाला भैरव की pub/trin_ पावती पढ़ता है)।
   दूसरी दुकान का Firebase सिर्फ़ config.js → peer:{name,project,key} से (REST, सिर्फ़ pub/* पढ़ना)। ⛔ सप्लायर कभी नहीं।
   09-12-2026 (विक्रम जी): खरीद भाव (cost) भी जाता है — 177 और भैरव एक संस्था, एक बिक्री भाव + एक खरीद भाव; 177 का बिल नंबर डालकर चालान (STR.fromBill)। */
window.STR=(function(){
  const STR={cart:[],open:false};
  const CFG=window.SE_CONFIG||{},P=CFG.peer||null,ORG=(window.SE&&SE.org)||CFG.org||"mh177";
  const SEND=ORG==="mh177",RECV=ORG!=="mh177";
  const own=()=>typeof S!=="undefined"&&!!S.isOwner;
  const n=v=>{const x=parseFloat(v);return isFinite(x)?x:0},R2=v=>Math.round(n(v)*1000)/1000;
  const E=s=>typeof esc==="function"?esc(s):String(s==null?"":s);
  const RS=v=>typeof rs==="function"?rs(v):"₹"+Math.round(v);
  const T=()=>typeof today==="function"?today():new Date().toISOString().slice(0,10);
  const NM=it=>window.SE&&SE.capNm?SE.capNm(it.short||it.name||""):(it.short||it.name||"");
  const peerName=()=>(P&&P.name)||(SEND?"भैरव":"177"+" MH") /* "177"+" MH" — भैरव sync में नाम न बदले */;
  /* ---------- दूसरी दुकान का सार्वजनिक pub/* (REST) ---------- */
  const fv=v=>v==null?null:"stringValue" in v?v.stringValue:"integerValue" in v?+v.integerValue:"doubleValue" in v?+v.doubleValue:"booleanValue" in v?v.booleanValue:"arrayValue" in v?(v.arrayValue.values||[]).map(fv):"mapValue" in v?Object.fromEntries(Object.entries(v.mapValue.fields||{}).map(([k,x])=>[k,fv(x)])):null;
  STR.peerGet=async function(path){if(!P||!P.project||!P.key)throw new Error("config.js में peer नहीं");
    const r=await fetch(`https://firestore.googleapis.com/v1/projects/${P.project}/databases/(default)/documents/${path}?key=${P.key}`,{cache:"no-store"});
    if(r.status===404)return null;if(!r.ok)throw new Error("HTTP "+r.status+(r.status===429?" (उस दुकान का Firebase कोटा खत्म — थोड़ी देर बाद)":""));
    const j=await r.json();return Object.fromEntries(Object.entries(j.fields||{}).map(([k,x])=>[k,fv(x)]))};
  STR.mock=null;/* टेस्ट: {path:doc} */
  const peer=async p=>STR.mock?(STR.mock[p]||null):STR.peerGet(p);
  const tok=()=>Array.from({length:6},()=>"ABCDEFGHJKMNPQRSTUVWXYZ23456789"[Math.floor(Math.random()*31)]).join("");
  const newNo=()=>{const d=new Date(),p=x=>String(x).padStart(2,"0");return "BH"+String(d.getFullYear()).slice(2)+p(d.getMonth()+1)+p(d.getDate())+"-"+p(d.getHours())+p(d.getMinutes())};
  STR.payload=docId=>"BHC1|"+docId;
  STR.parse=code=>{const m=/^BHC1[|:-](tr_[A-Z0-9_-]{6,40})$/i.exec(String(code||"").trim());return m?m[1]:null};
  /* ---------- QR ---------- */
  STR.qrURL=function(text){try{if(!window.QRCode)return "";const box=document.createElement("div");new QRCode(box,{text,width:220,height:220,correctLevel:QRCode.CorrectLevel.M});
    const c=box.querySelector("canvas");if(c)return c.toDataURL("image/png");const im=box.querySelector("img");return im?im.src:""}catch(e){return ""}};
  /* ================= भेजना (177) ================= */
  const sheet=h=>{const sh=document.getElementById("sheet");if(sh)sh.innerHTML=`<div class="scrim" data-close><div class="sheet px str" role="dialog" aria-label="चालान">${h}</div></div>`};
  const lineOf=it=>({id:it.id,name:NM(it),unit:it.unit||"pc",mrp:n(it.mrp),sale:n(it.sale),cost:n(it.cost),b:String(it.barcode||"").split(/[,\s]+/).filter(Boolean)[0]||"",qty:1});
  STR.add=function(it,q){if(!it)return;const L=STR.cart.find(l=>l.id===it.id);if(L)L.qty=R2(L.qty+(q||1));else STR.cart.unshift({...lineOf(it),qty:q||1});STR.draw()};
  STR.scan=function(code){if(!STR.open||!document.querySelector("#sheet .str"))return false;
    if(SEND){const it=typeof findByCode==="function"?findByCode(code):null;if(typeof beep==="function")beep(!!it);if(!it){toast("यह बारकोड लिस्ट में नहीं");return true}STR.add(it,1);return true}
    return false};
  /* 🧾 09-12-2026 (विक्रम जी: "177 का बिल भैरव गया, उसका पूरा डेटा अपने-आप भैरव में चढ़ना था"): 177 का बना हुआ बिल (जैसे L08-221) → चालान।
     बिल की हर लाइन = वही सामान, वही बिक्री भाव (rate), वही खरीद भाव (cost) — एक संस्था, एक भाव। 177 का स्टॉक दोबारा नहीं घटता (बिल पर घट चुका)।
     XYZ/बिना-सामान वाली लाइन छूटती है (नाम बताए जाते हैं)। एक बिल का चालान एक ही बार (transfers.srcBill)। */
  STR.fromBill=async function(no){no=String(no||"").trim().toUpperCase();if(!no){toast("बिल नंबर लिखें");return}
    const d=window.SF&&SF.decodeBill?SF.decodeBill(window.SF.normBill?SF.normBill(no)||no:no):null;if(window.SF&&SF.normBill&&SF.normBill(no))no=SF.normBill(no);
    let b=(S.dayBills||[]).find(x=>x.no===no);
    if(!b&&d&&!S.demo&&S.db){try{const g=await S.db.doc("days/"+d.date+"/bills/"+no).get();if(g.exists)b=g.data()}catch(e){}}
    if(!b&&STR.mockBills)b=STR.mockBills[no];
    if(!b){toast("🧾 बिल "+no+" नहीं मिला");return}if(b.cancelled){toast("यह बिल रद्द है");return}
    if(!S.demo&&S.db){try{const q=await S.db.collection("transfers").where("srcBill","==",no).limit(1).get();if(q.docs.some(x=>(x.data()||{}).srcBill===no)){toast("⚠ बिल "+no+" का चालान पहले ही बन चुका");return}}catch(e){}}
    const skip=[];STR.cart=[];
    for(const l of (b.lines||[])){const it=typeof item==="function"?item(l.id):null;if(!it||it.virtual||!(n(l.qty)>0)){skip.push((l.name||l.id||"?")+" "+RS(n(l.amt)||n(l.qty)*n(l.rate)));continue}
      STR.cart.push({...lineOf(it),sale:n(l.rate)||n(it.sale),cost:n(l.cost)||n(it.cost),qty:R2(l.qty)})}
    STR.srcBill=no;STR.skip=skip;STR.open=true;STR.q="";STR.draw();
    toast("🧾 बिल "+no+" से "+STR.cart.length+" सामान भरे"+(skip.length?" · ⚠ छूटे: "+skip.join(", "):""))};
  STR.sendSheet=function(){if(!own()){toast("चालान सिर्फ़ मालिक");return}STR.open=true;STR.q="";STR.draw()};
  STR.draw=function(){if(!STR.open)return;const C=STR.cart,tot=R2(C.reduce((a,l)=>a+l.qty*l.sale,0)),pcs=R2(C.reduce((a,l)=>a+l.qty,0));
    const q=String(STR.q||"").trim().toLowerCase(),h0=q.length>=2?(S.items||[]).filter(i=>!i.virtual&&i.active!==false&&[i.name,i.short,i.hi,i.code,i.barcode].join(" ").toLowerCase().includes(q)).slice(0,8):[],hits=window.SKO?SKO.or(h0,q,i=>!i.virtual,8):h0;
    sheet(`<div class="grab"></div><div class="sh-head"><div><h3>📦 ${E(peerName())} को भेजा — चालान</h3><span class="note">स्कैन करें या नाम खोजें · सेव = यहाँ का स्टॉक घटेगा, ${E(peerName())} में QR स्कैन से बढ़ेगा</span></div><button class="x" data-close aria-label="बंद करें">✕</button></div>
      ${STR.srcBill?`<p class="note str-src">🧾 बिल ${E(STR.srcBill)} से भरा — 177 का स्टॉक दोबारा नहीं घटेगा${(STR.skip||[]).length?` · ⚠ छूटे (सामान नहीं): ${E(STR.skip.join(", "))}`:""}</p>`:`<div class="str-bill" style="display:flex;gap:6px;align-items:center"><input style="flex:1" class="inp" id="strBill" placeholder="🧾 177 का बिल नंबर (जैसे L08-221)" autocomplete="off"><button type="button" class="big ghost" data-strbill>बिल से भरें</button></div>`}
      <input class="inp" id="strQ" placeholder="🔍 सामान का नाम / कोड" value="${E(STR.q||"")}" autocomplete="off">
      ${hits.length?`<div class="str-hits">${hits.map(i=>`<button type="button" class="str-hit" data-stradd="${E(i.id)}">${E(NM(i))} <small>₹${n(i.sale)}</small></button>`).join("")}</div>`:""}
      <div class="str-list">${C.length?C.map((l,k)=>`<div class="str-row"><span>${E(l.name)}<small>₹${l.sale}</small></span><button type="button" class="str-b" data-strq="${k}" data-d="-1" aria-label="कम">−</button><input class="inp str-n" data-strn="${k}" inputmode="decimal" value="${l.qty}" aria-label="गिनती"><button type="button" class="str-b" data-strq="${k}" data-d="1" aria-label="ज़्यादा">＋</button><button type="button" class="str-b" data-strx="${k}" aria-label="हटाएँ">✕</button></div>`).join(""):`<p class="note">अभी कोई सामान नहीं — बारकोड स्कैन करें</p>`}</div>
      <div class="srp-btns"><button type="button" class="big" data-strsave ${C.length?"":"disabled"}>✓ चालान बनाएँ · ${pcs} पीस · ${RS(tot)}</button><button type="button" class="big ghost" data-strlist>📋 पुराने चालान</button></div>`);
    const i=document.getElementById("strQ");if(i&&STR._qf){i.focus();i.setSelectionRange(i.value.length,i.value.length)}};
  STR.save=async function(){if(STR._busy||!STR.cart.length)return;STR._busy=1;try{
    const no=newNo()+"-"+tok().slice(0,3),docId="tr_"+no.replace(/[^A-Z0-9-]/gi,"")+"_"+tok(),lines=STR.cart.map(l=>({id:l.id,name:l.name,unit:l.unit,mrp:l.mrp,sale:l.sale,cost:n(l.cost),b:l.b,qty:R2(l.qty)})).filter(l=>l.qty>0),src=STR.srcBill||"";
    if(!lines.length)return;const ts=Date.now(),by=S.uid||"",byName=typeof biller==="function"?biller():"",total=R2(lines.reduce((a,l)=>a+l.qty*l.sale,0));
    const doc={no,docId,ts,date:T(),by,byName,lines,total,pcs:R2(lines.reduce((a,l)=>a+l.qty,0)),to:peerName(),...(src?{srcBill:src}:{})};
    const pairs=!src&&typeof trackedPairs==="function"?trackedPairs(lines.map(l=>({id:l.id,qty:l.qty})),-1):[],why="📦 "+peerName()+" को भेजा "+no;
    /* 🧮 11-12 (ऑडिट-2 बात 18): चालान + स्टॉक घटना एक ही batch में (या सब, या कुछ नहीं) */
    if(!S.demo&&S.db){const SP=typeof stockPairs==="function"?stockPairs(pairs):pairs,w=S.db.batch();w.set(S.db.collection("transfers").doc(no),doc);w.set(S.db.collection("pub").doc(docId),{no,ts,date:doc.date,from:ORG,lines,total,...(src?{srcBill:src}:{})});
      if(SP.length&&typeof stockW==="function")stockW(w,SP,why,"to"+no);await w.commit();if(SP.length&&typeof stockW==="function")stockMem(SP);else if(pairs.length&&typeof adjStock==="function")await adjStock(pairs,why)}
    else if(pairs.length&&typeof adjStock==="function")await adjStock(pairs,why);
    STR.mem=STR.mem||{};STR.mem[no]=doc;
    STR.cart=[];STR.srcBill="";STR.skip=[];STR.open=false;STR.show(doc)}catch(e){toast("चालान नहीं बना — "+(e.code||e.message||""))}finally{STR._busy=0}};
  STR.text=d=>`📦 *चालान ${d.no}* — ${d.to||peerName()} को\n📅 ${typeof fdate==="function"?fdate(d.date):d.date} · ${d.pcs} पीस · ${RS(d.total)}\n━━━━━━━━━━━━\n`+d.lines.map((l,i)=>`${i+1}. ${l.name} × ${l.qty}`).join("\n")+`\n━━━━━━━━━━━━\nकोड: ${STR.payload(d.docId)}\n(${d.to||peerName()} ऐप में यह QR/कोड स्कैन करें)`;
  STR.a4=d=>{const qr=STR.qrURL(STR.payload(d.docId));return `<style>table{border-collapse:collapse;width:100%;font:11pt sans-serif}th,td{border:.2mm solid #999;padding:1.2mm 2mm}td.r{text-align:right}</style>
    <div style="display:flex;gap:6mm;align-items:center"><div><h2 style="font:800 16pt sans-serif;margin:0">📦 चालान ${E(d.no)}</h2><p style="font:11pt sans-serif;margin:1mm 0">${E(d.to||peerName())} को · ${E(d.date)} · ${d.pcs} पीस · ${E(RS(d.total))} · भेजा: ${E(d.byName||"")}</p><p style="font:10pt monospace">${E(STR.payload(d.docId))}</p></div>${qr?`<img src="${qr}" style="width:38mm;height:38mm">`:""}</div>
    <table><tr><th>#</th><th>सामान</th><th>गिनती</th><th>भाव</th><th>रकम</th><th>पहुँचा ✓</th></tr>${d.lines.map((l,i)=>`<tr><td>${i+1}</td><td>${E(l.name)}</td><td class="r">${l.qty}</td><td class="r">₹${l.sale}</td><td class="r">${E(RS(l.qty*l.sale))}</td><td></td></tr>`).join("")}</table>`};
  STR.show=function(d){const qr=STR.qrURL(STR.payload(d.docId));
    sheet(`<div class="grab"></div><div class="sh-head"><div><h3>✓ चालान ${E(d.no)}</h3><span class="note">${d.pcs} पीस · ${E(RS(d.total))} · यहाँ का स्टॉक घट गया</span></div><button class="x" data-close aria-label="बंद करें">✕</button></div>
      <div style="text-align:center">${qr?`<img src="${qr}" alt="चालान का QR" style="width:200px;height:200px;background:#fff;padding:8px;border-radius:12px">`:""}<p class="note code" style="user-select:all">${E(STR.payload(d.docId))}</p>
      <p class="note">${E(peerName())} ऐप में बिलिंग से यह QR स्कैन करें — वहाँ का स्टॉक बढ़ जाएगा</p></div>
      <div class="srp-btns"><button type="button" class="big" data-strwa="${E(d.no)}">💬 WhatsApp</button><button type="button" class="big ghost" data-stra4="${E(d.no)}">🖨️ A4 चालान</button></div>`);STR._last=d};
  /* पुराने चालान + पहुँचने की पावती (भैरव का pub/trin_) */
  STR.list=async function(){let L=[];
    try{if(!S.demo&&S.db){const q=await S.db.collection(SEND?"transfers":"transfersIn").orderBy("ts","desc").limit(30).get();L=q.docs.map(d=>d.data())}else L=Object.values(STR.mem||{}).concat(Object.values(STR.memIn||{}))}catch(e){}
    sheet(`<div class="grab"></div><div class="sh-head"><div><h3>📋 ${SEND?"भेजे":"आए"} चालान</h3><span class="note">${SEND?"कितना गया · कितना पहुँचा · कम पहुँचा = लाल":"177 MH से कितना भेजा · कितना पहुँचा"}</span></div><button class="x" data-close aria-label="बंद करें">✕</button></div><div id="strL"><p class="note">⏳…</p></div>`);
    const rows=[];for(const d of L){let rc=SEND?null:d;if(SEND){try{rc=await peer("pub/trin_"+d.docId)}catch(e){rc={err:e.message}}}
      const got={};((rc&&rc.lines)||[]).forEach(l=>got[l.id]=n(l.recv));const sent=R2(d.lines.reduce((a,l)=>a+n(l.qty||l.sent),0));
      const recv=rc&&rc.lines?R2(rc.lines.reduce((a,l)=>a+n(l.recv),0)):null;const short=recv!=null&&recv<sent-0.001;
      rows.push(`<details class="str-d${short?" bad":""}"><summary><b>${E(d.no)}</b> · ${E(d.date)} · गया ${sent} · ${recv==null?(rc&&rc.err?"⚠ "+E(rc.err):"⏳ अभी नहीं पहुँचा"):short?`<span class="str-red">पहुँचा ${recv} — कम ${R2(sent-recv)}</span>`:"✅ पूरा पहुँचा"}</summary>
        ${d.lines.map(l=>{const s=n(l.qty||l.sent),r=SEND?got[l.id]:n(l.recv);const bad=r!=null&&r!==undefined&&r<s-0.001;return `<div class="str-r2${bad?" bad":""}"><span>${E(l.name)}</span><b>${s}${r!=null&&r!==undefined?" → "+r:""}</b></div>`}).join("")}</details>`)}
    const el=document.getElementById("strL");if(el)el.innerHTML=rows.join("")||`<p class="note">अभी कोई चालान नहीं</p>`};
  /* ================= लेना (भैरव) ================= */
  STR.recvSheet=function(){if(!own()){toast("चालान सिर्फ़ मालिक चढ़ाएँ");return}
    sheet(`<div class="grab"></div><div class="sh-head"><div><h3>📥 177 MH से माल (चालान)</h3><span class="note">चालान का QR बिलिंग में स्कैन करें — या कोड यहाँ लिखें</span></div><button class="x" data-close aria-label="बंद करें">✕</button></div>
      <input class="inp" id="strCode" placeholder="BHC1|tr_…" autocomplete="off"><div class="srp-btns"><button type="button" class="big" data-strgo>खोलें</button><button type="button" class="big ghost" data-strlist>📋 आए चालान</button></div>`)};
  STR.receive=async function(docId){if(!own()){toast("चालान सिर्फ़ मालिक चढ़ाएँ — विक्रम जी को दें");return}
    try{if(!S.demo&&S.db){const g=await S.db.collection("transfersIn").doc(docId).get();if(g.exists){const v=g.data();toast("✓ चालान "+v.no+" पहले ही चढ़ चुका ("+(typeof fdate==="function"?fdate(v.date):v.date)+")");return}}
      const d=await peer("pub/"+docId);if(!d||!Array.isArray(d.lines)){toast("चालान नहीं मिला — कोड देखें / नेट देखें");return}
      STR.inc={docId,...d,lines:d.lines.map(l=>({...l,recv:n(l.qty)}))};STR.drawIn()}catch(e){toast("चालान नहीं खुला — "+(e.message||e))}};
  STR.drawIn=function(){const d=STR.inc;if(!d)return;const sent=R2(d.lines.reduce((a,l)=>a+n(l.qty),0)),recv=R2(d.lines.reduce((a,l)=>a+n(l.recv),0));
    sheet(`<div class="grab"></div><div class="sh-head"><div><h3>📥 चालान ${E(d.no)}</h3><span class="note">177 MH से · ${E(d.date)} · भेजा ${sent} पीस · कम पहुँचा तो गिनती बदलें</span></div><button class="x" data-close aria-label="बंद करें">✕</button></div>
      <div class="str-list">${d.lines.map((l,k)=>{const known=typeof item==="function"&&item(l.id);return `<div class="str-row${n(l.recv)<n(l.qty)-0.001?" bad":""}"><span>${E(l.name)}<small>भेजा ${l.qty}${known?"":" · 🆕 नया सामान बनेगा"}</small></span><input class="inp str-n" data-strr="${k}" inputmode="decimal" value="${l.recv}" aria-label="कितना पहुँचा"></div>`}).join("")}</div>
      <div class="srp-btns"><button type="button" class="big" data-strok>✓ पहुँचा — स्टॉक में जोड़ें (${recv} पीस)</button></div>`)};
  STR.accept=async function(){const d=STR.inc;if(!d||STR._busy)return;STR._busy=1;try{
      if(!S.demo&&S.db){const g=await S.db.collection("transfersIn").doc(d.docId).get();if(g.exists){toast("✓ पहले ही चढ़ चुका");return}}
      for(const l of d.lines){if(typeof item==="function"&&item(l.id))continue;let ok=null;
        if(window.SPN&&SPN.byId&&SPN.byId.get(l.id))ok=await SPN.adopt(SPN.byId.get(l.id));
        if(!ok&&window.SPN&&SPN.toItem){const x={id:l.id,n:l.name,u:l.unit,m:l.mrp,s:l.sale,pc:l.cost,b:l.b?[l.b]:[]};ok=await SPN.adopt(x)}}
      await STR.syncRates(d);
      const pairs=d.lines.filter(l=>n(l.recv)>0&&typeof item==="function"&&item(l.id)).map(l=>[l.id,n(l.recv)]);
      const P2=typeof trackedPairs==="function"?trackedPairs(pairs.map(([id,q])=>({id,qty:q})),1):pairs;
      const rec={docId:d.docId,no:d.no,date:T(),sentDate:d.date,ts:Date.now(),by:S.uid||"",byName:typeof biller==="function"?biller():"",lines:d.lines.map(l=>({id:l.id,name:l.name,sent:n(l.qty),recv:n(l.recv)}))};
      /* 🧮 11-12 (ऑडिट-2 बात 18): चढ़ा-निशान + स्टॉक एक ही batch में — बीच में टूटे तो "पहले ही चढ़ चुका" पर स्टॉक गायब नहीं */
      const why="📥 177 MH से चालान "+d.no,SP=typeof stockPairs==="function"?stockPairs(P2):P2;
      if(!S.demo&&S.db){const w=S.db.batch();w.set(S.db.collection("transfersIn").doc(d.docId),rec);w.set(S.db.collection("pub").doc("trin_"+d.docId),{no:d.no,ts:rec.ts,lines:rec.lines.map(l=>({id:l.id,recv:l.recv}))});
        if(SP.length&&typeof stockW==="function")stockW(w,SP,why,"ti"+d.docId);await w.commit();if(SP.length&&typeof stockMem==="function")stockMem(SP)}
      else if(P2.length&&typeof adjStock==="function")await adjStock(P2,why);
      STR.memIn=STR.memIn||{};STR.memIn[d.docId]=rec;
      try{await STR.purchase(d)}catch(e){}
      const short=rec.lines.filter(l=>l.recv<l.sent-0.001);STR.inc=null;if(typeof closeSheet==="function")closeSheet();
      toast("✓ चालान "+d.no+" चढ़ गया"+(short.length?" · ⚠ "+short.length+" सामान कम पहुँचे":""))}catch(e){toast("नहीं चढ़ा — "+(e.code||e.message||""))}finally{STR._busy=0}};
  /* ⚖️ 09-12-2026 पक्का नियम (विक्रम जी): 177 और भैरव एक ही संस्था — बिक्री भाव और खरीद भाव दोनों जगह एक। चालान आते ही भैरव में
     हर सामान का sale = 177 का भाव, cost = 177 का खरीद भाव (177 में खरीद भाव न हो तो भैरव का पुराना रहे)। हर बदलाव priceLog में। */
  STR.syncRates=async function(d){for(const l of d.lines||[]){const it=typeof item==="function"?item(l.id):null;if(!it)continue;const p={};
      if(n(l.sale)>0&&n(it.sale)!==n(l.sale))p.sale=n(l.sale);if(n(l.cost)>0&&n(it.cost)!==n(l.cost))p.cost=n(l.cost);if(!Object.keys(p).length)continue;
      const old={sale:n(it.sale),cost:n(it.cost)};Object.assign(it,p);
      if(!S.demo&&S.db)try{await S.db.collection("items").doc(it.id).set(p,{merge:true})}catch(e){}
      for(const k of Object.keys(p))try{if(typeof logPrice==="function")logPrice(it.id,k,old[k],p[k])}catch(e){}}};
  /* 🧾 चालान = भैरव की खरीद (purchases, noStock — स्टॉक ऊपर adjStock से एक बार ही), भाव = 177 का खरीद भाव */
  STR.purchase=async function(d,on){const L=(d.lines||[]).filter(l=>n(l.recv)>0).map(l=>{const r=n(l.cost)||n((item(l.id)||{}).cost)||(window.SPC&&SPC.ppcNow?n(SPC.ppcNow(l.id)):0)||0;return {id:l.id,name:l.name,unit:l.unit||"pc",qty:n(l.recv),rate:r,amt:R2(n(l.recv)*r),billAmt:R2(n(l.recv)*r),prev:0}});
    if(!L.length)return;const total=R2(L.reduce((a,l)=>a+l.amt,0)),id="p-177-"+String(d.no).replace(/[^A-Za-z0-9-]/g,"");
    const doc={date:on&&on.date||T(),ts:on&&+on.ts||Date.now(),by:S.uid||"",byName:typeof biller==="function"?biller():"",buyer:"",supId:"c-177-mh",supName:peerName()+" कैंटीन",supPhone:"",lines:L,total,pay:"internal",paid:0,due:0,src:"transfer",noStock:true,
      note:"📦 177 MH से "+(on?"बिल ":"चालान ")+d.no+(d.srcBill?" (177 बिल "+d.srcBill+")":"")+" · भाव = 177 का खरीद भाव · स्टॉक "+(on?"खेप":"चालान")+" से जुड़ा",photos:[],photoPending:0,cancelled:false,trDoc:d.docId};
    if(!S.demo&&S.db){const r=S.db.collection("purchases").doc(id);const g=await r.get();if(!g.exists)await r.set(doc)}STR.lastPur={id,...doc}};
  /* बिलिंग का स्कैन: QR "BHC1|tr_…" */
  STR.scanQR=function(code){const id=STR.parse(code);if(!id)return false;if(RECV){STR.receive(id);return true}toast("यह चालान "+peerName()+" ऐप में स्कैन करें");return true};
  /* ---------- क्लिक ---------- */
  document.addEventListener("click",async e=>{const t=e.target;if(!t||!t.closest)return;let b;
    const inStr=!!t.closest(".str"),scrimHit=t.matches(".scrim")&&!!(t.querySelector&&t.querySelector(".str"));
    if(scrimHit||(inStr&&(t.matches("[data-close]")||t.closest("button.x")))){STR.open=false;return}
    if(!inStr)return;
    if((b=t.closest("[data-stradd]"))){const it=item(b.dataset.stradd);STR.q="";STR.add(it,1);return}
    if((b=t.closest("[data-strq]"))){const L=STR.cart[+b.dataset.strq];if(L){L.qty=Math.max(0,R2(L.qty+ +b.dataset.d));STR.draw()}return}
    if((b=t.closest("[data-strx]"))){STR.cart.splice(+b.dataset.strx,1);STR.draw();return}
    if(t.closest("[data-strsave]")){await STR.save();return}
    if(t.closest("[data-strbill]")){await STR.fromBill((document.getElementById("strBill")||{}).value||"");return}
    if(t.closest("[data-strlist]")){STR.open=false;await STR.list();return}
    if((b=t.closest("[data-strwa]"))){const d=STR._last;if(d)try{window.open(typeof waLink==="function"?waLink(STR.text(d),""):"https://wa.me/?text="+encodeURIComponent(STR.text(d)),"_blank")}catch(x){}return}
    if((b=t.closest("[data-stra4]"))){const d=STR._last;if(d)try{await SE.printA4("चालान "+d.no,STR.a4(d))}catch(x){toast("प्रिंट नहीं हुआ")}return}
    if(t.closest("[data-strgo]")){const v=(document.getElementById("strCode")||{}).value||"";const id=STR.parse(v)||(/^tr_/.test(v.trim())?v.trim():null);if(!id){toast("कोड सही नहीं");return}await STR.receive(id);return}
    if(t.closest("[data-strok]")){await STR.accept();return}});
  document.addEventListener("input",e=>{const t=e.target;if(t.id==="strQ"){STR.q=t.value;STR._qf=1;STR.draw();return}
    if(t.dataset&&t.dataset.strn!=null){const L=STR.cart[+t.dataset.strn];if(L)L.qty=Math.max(0,n(t.value))}
    if(t.dataset&&t.dataset.strr!=null&&STR.inc){const L=STR.inc.lines[+t.dataset.strr];if(L)L.recv=Math.max(0,n(t.value))}});
  /* गिनती बदली: पूरी शीट दोबारा नहीं (बटन दबाते समय blur से टकराती थी) — सिर्फ़ बटन/लाल पट्टी */
  document.addEventListener("change",e=>{const t=e.target;if(!t.dataset)return;
    if(t.dataset.strn!=null){const C=STR.cart,b=document.querySelector("[data-strsave]");if(b)b.textContent=`✓ चालान बनाएँ · ${R2(C.reduce((a,l)=>a+l.qty,0))} पीस · ${RS(R2(C.reduce((a,l)=>a+l.qty*l.sale,0)))}`}
    if(t.dataset.strr!=null&&STR.inc){const L=STR.inc.lines[+t.dataset.strr],row=t.closest(".str-row");if(row&&L)row.classList.toggle("bad",n(L.recv)<n(L.qty)-0.001);
      const b=document.querySelector("[data-strok]");if(b)b.textContent=`✓ पहुँचा — स्टॉक में जोड़ें (${R2(STR.inc.lines.reduce((a,l)=>a+n(l.recv),0))} पीस)`}});
  /* ☰ सब काम में (सिर्फ़ मालिक) */
  try{Object.defineProperty(window,"STRO",{get:()=>own()?STR:null,configurable:true})}catch(e){}
  const addAct=()=>{if(!window.SMN||!SMN.ACTS||SMN.ACTS.some(a=>a.k==="chalan"))return;
    SMN.ACTS.push(SEND?{k:"chalan",i:"📦",t:peerName()+" को भेजा",d:"माल भेजने का चालान · QR · कितना पहुँचा",g:"maal",run:()=>STR.sendSheet(),need:"STRO",kw:"challan chalan transfer bhejna भेजना bhairav"}
      :{k:"chalan",i:"📥",t:"177 MH से माल (चालान)",d:"चालान का QR स्कैन — स्टॉक में जुड़े",g:"maal",run:()=>STR.recvSheet(),need:"STRO",kw:"challan chalan transfer aaya आया 177"})};
  addAct();setTimeout(addAct,800);
  try{const st=document.createElement("style");st.textContent=`.str .str-list{display:grid;gap:6px;margin:10px 0}.str-row{display:flex;align-items:center;gap:6px;padding:6px 8px;border-radius:12px;background:var(--surface2,#f3f4fa)}.str-row span{flex:1;min-width:0;font-weight:700}.str-row small{display:block;font-weight:400;color:var(--muted,#696d86)}.str-row.bad,.str-r2.bad{background:var(--danger-bg,#fde8e6)}.str-n{width:64px!important;text-align:center}.str-b{min-width:40px;min-height:40px;border-radius:10px;border:1.5px solid var(--line,#e3e5f0);background:var(--surface,#fff);color:var(--ink);font-weight:800}.str-hits{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}.str-hit{border:1.5px solid var(--line);border-radius:99px;padding:6px 12px;background:var(--surface);color:var(--ink);min-height:38px}.str-d{border:1.5px solid var(--line);border-radius:12px;padding:8px 10px;margin:6px 0}.str-d.bad{border-color:var(--danger,#c42f28)}.str-red{color:var(--danger,#c42f28);font-weight:800}.str-r2{display:flex;justify-content:space-between;gap:8px;padding:4px 6px;border-radius:8px}`;document.head.appendChild(st)}catch(e){}
  return STR})();
