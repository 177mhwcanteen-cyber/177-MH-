/* 📦 SPK — GitHub से सामान की खेपें (5000 सामान, फोटो, रैक, गिनती) अपने-आप ऐप में
   • खेपें: (Pages) data/items/index.json → data/items/<खेप>.json  (ढाँचा: docs/सामान-चढ़ाना-प्रॉम्प्ट.txt, "mh177-pack" v5)
   • फोटो: (Pages) p/<id>.jpg?v=<ph> — OTA ज़िप में नहीं, हर फोन सिर्फ़ दिखने वाली फोटो लेता है (SE.photoSrc)
   • सिर्फ़ मालिक के फोन पर चलता है; हर खेप एक बार (settings/packs.done)। पुराना कुछ नहीं मिटता:
     नया सामान जुड़ता है, पहले से मौजूद में सिर्फ़ खाली खाने भरते हैं।
   • गिनती स्टॉक नहीं बनती — openings/cnt_<id> में रुकती है; "▶ बिलिंग चालू / गिनती को स्टॉक बनाओ" दबाने पर ही pstock + stockLog। */
(function(){
"use strict";
const SPK=window.SPK={};
const own=()=>typeof S!=="undefined"&&S&&S.isOwner&&!S.demo&&S.db;
const base=()=>{const u=(window.SE&&SE.cfg&&SE.cfg.updateUrl)||"";return (window.SE&&SE.isNative&&u)?u.replace(/\/?$/,"/"):""};
SPK.url=p=>base()+p;
const empty=v=>v==null||v===""||v===0||v==="0";
const FILL=["offer","packMrp","subtitle","mfr","ctn","rack","mrp","sale","cost","barcode","ph","hi","brand","size","alias","emoji","sub","secret","perPack","packOf","unit","phid","tag","par","pcRate","pcWt"];/* 🍬 16-12: मिठाई पीस-भाव (pcRate ₹) + एक पीस का वज़न (pcWt ग्राम) */
const PRICE=["mrp","sale","cost"];
/* ⏰ 23-11: खेप की एक्सपायरी (open.exp) → सामान का pexp ("खेप की तारीख" — सिर्फ़ जानकारी/चेतावनी, बिल कभी नहीं रोकती)।
   "2027-12" (सिर्फ़ महीना) = उस महीने का आख़िरी दिन। ⚠ exp में मत डालना: exp निकलते ही बिल रुक जाता है — दूध/दही/ब्रेड की
   एक दिन की फोटो वाली तारीख से रोज़ का माल बिकना बंद हो गया था (23-11 सुबह की गलती, दोपहर में ठीक)। */
const normExp=s=>{s=String(s||"").trim();const m=/^(\d{4})-(\d{1,2})$/.exec(s);if(m){const y=+m[1],mo=+m[2];if(mo<1||mo>12)return "";return y+"-"+String(mo).padStart(2,"0")+"-"+String(new Date(y,mo,0).getDate()).padStart(2,"0")}return /^\d{4}-\d{2}-\d{2}$/.test(s)?s:""};SPK.normExp=normExp;
const say=m=>{try{toast(m)}catch(e){}};
/* कोड: index.html का nextCode (4 अंक, किस्म-वार) — यह सिर्फ़ बचाव */
function nextPkCode(){return String(Math.max(10000,...(S.items||[]).map(i=>+i.code||0).filter(c=>c>=10000))+1)}
function match(x){
  let it=(S.items||[]).find(i=>i.id===x.id);if(it)return it;
  if(x.barcode&&typeof findByCode==="function"){it=findByCode(String(x.barcode));if(it)return it}
  /* 03-12: ऐप में बना सामान (id पता नहीं) — 4 अंक कोड + नाम दोनों मिलें तभी {find:{code:"7008",name:"BURGER"}} */
  if(x.find&&x.find.code&&x.find.name){const nm=String(x.find.name).toUpperCase();it=(S.items||[]).find(i=>String(i.code||"")===String(x.find.code)&&String(i.name||"").toUpperCase().includes(nm));if(it)return it}
  return null}
/* एक सामान: नया बनाओ या खाली खाने भरो */
/* 📍 वही सामान दूसरे खाने में भी (विक्रम जी, 10-11-2026: "रोकिए मत, यह अलग खाने में है") — खेप में {id/appId, xloc:{"6-15":10}}:
   स्टॉक में +गिनती (stockLog) और खाने-वार हिसाब items.rkx (SRX)। एक खेप एक बार ही (done), इसलिए दोबारा नहीं जुड़ता। */
async function xloc(it,X,pk,R){if(!own())return;const nm=typeof biller==="function"?biller():"",ts=Date.now();
  const mark="xl_"+pk+"_"+it.id;try{const g=await S.db.collection("openings").doc(mark).get();if(g.exists){R.same++;return}}catch(e){}
  let add=0;const rk={...(it.rkx||{})},main=String(it.rack||"").toUpperCase();
  for(const [k0,q0] of Object.entries(X)){const k=window.SRK&&SRK.canon?SRK.canon(k0):String(k0).toUpperCase(),q=+q0||0;if(!k||!(q>0))continue;add+=q;if(k!==main)rk[k]=Math.round(((+rk[k]||0)+q)*1000)/1000}
  if(!add)return;const cur=(S.pstock||{})[it.id];let base=cur&&isFinite(+cur.qty)?+cur.qty:0;
  if(!cur){/* पहली खेप की गिनती अभी स्टॉक नहीं बनी (एक साथ चढ़ीं) → वह भी जोड़ो, ताकि कुछ न छूटे */
    try{const o=await S.db.collection("openings").where("itemId","==",it.id).get();for(const d of o.docs){const v=d.data()||{};if(v.kind==="count"&&!v.done){base+=+v.qty||0;await d.ref.update({done:true,doneTs:ts,auto:true})}}}catch(e){}}
  const q=base+add;
  await S.db.collection("pstock").doc(it.id).set({qty:q,ts,by:S.uid||"",byName:nm,last:"📦 दूसरे खाने की गिनती"},{merge:true});
  S.db.collection("stockLog").doc("x"+ts.toString(36)+it.id.slice(-4)).set({itemId:it.id,d:add,why:"📦 दूसरे खाने की गिनती ("+pk+") · 📍 "+Object.keys(X).join(", "),ts,date:today(),by:S.uid||"",byName:nm}).catch(()=>{});
  await S.db.doc("items/"+it.id).update({rkx:rk,rkxTs:ts});it.rkx=rk;it.rkxTs=ts;S.pstock=S.pstock||{};S.pstock[it.id]={...(cur||{}),qty:q,ts};
  await S.db.collection("openings").doc(mark).set({kind:"xloc",itemId:it.id,pack:pk,x:X,add,ts,done:true});R.cnt++}
/* 🧾 खरीद-बिल का माल आया (22-11-2026, विक्रम जी: "स्टॉक में चला दो") — खेप में {id, inq:48, bill:"lakecity-2813"}:
   मौजूदा स्टॉक में +inq (गिनती नहीं, जोड़)। हर खेप-सामान एक बार ही (openings/in_<खेप>_<id>), stockLog में बिल का नाम। */
/* 📅 02-01-2027 (विक्रम जी: "जिस तारीख को सामान गया उसी में एंट्री"): खेप पर aaya:{no,date,ts} → stockLog की तारीख़ वही (सच में कब चढ़ा = uts);
   सामान पर biq:{q,why} = उसके बाद XYZ जैसे दूसरे नाम से बिका → स्टॉक से घटे (निशान bq_, एक बार) */
async function inq(it,q,bill,pk,R,tz,A,cut){if(!own()||!(q>0)&&!cut)return;const nm=typeof biller==="function"?biller():"",ts=Date.now();
  const mark=(cut?"bq_":"in_")+pk+"_"+it.id;try{const g=await S.db.collection("openings").doc(mark).get();if(g.exists){R.same++;return}}catch(e){return}
  const cur=(S.pstock||{})[it.id];let base=cur&&isFinite(+cur.qty)?+cur.qty:0;
  if(!cur){try{const o=await S.db.collection("openings").where("itemId","==",it.id).get();for(const d of o.docs){const v=d.data()||{};if(v.kind==="count"&&!v.done){base+=+v.qty||0;await d.ref.update({done:true,doneTs:ts,auto:true})}}}catch(e){}}
  const nq=Math.round((base+q)*1000)/1000;
  await S.db.collection("openings").doc(mark).set({kind:"in",itemId:it.id,pack:pk,bill:bill||"",add:q,before:base,ts,done:true});
  await S.db.collection("pstock").doc(it.id).set({qty:nq,ts,by:S.uid||"",byName:nm,last:cut?"🅧 दूसरे नाम से बिका":"🧾 खरीद-बिल का माल"},{merge:true});
  S.db.collection("stockLog").doc((cut?"q":"i")+ts.toString(36)+it.id.slice(-4)).set({itemId:it.id,d:q,why:cut?"🅧 "+cut.why+" ("+pk+") · पहले "+base:"🧾 माल आया"+(bill?" · बिल "+bill:A&&A.no?" · 177 बिल "+A.no:"")+" ("+pk+") · पहले "+base,ts:A&&+A.ts||ts,date:A&&A.date||today(),...(A?{uts:ts}:{}),by:S.uid||"",byName:nm}).catch(()=>{});
  S.pstock=S.pstock||{};S.pstock[it.id]={...(cur||{}),qty:nq,ts};if(cut)return;R.inq=(R.inq||0)+1
  /* 🔐 16-12 (विक्रम जी): खेप में tzIn ("gd"/"dr") = तिजोरी में उसी दिन "📦 माल आया" (पीस में) — अगली अंधी गिनती का "होना चाहिए" सही रहे; id पक्का = दोहराव नहीं */
  if(tz==="gd"||tz==="dr"){const d=typeof today==="function"?today():"";if(d){const id="pk_"+String(pk).replace(/[^\w-]/g,"_")+"_"+it.id,e={k:"buy",loc:tz,ts,by:S.uid||"",bn:"📦 खेप "+pk,c:{[it.id]:q},note:bill?"बिल "+bill:""};
    try{await S.db.doc("days/"+d+"/meta/tobx").set({ev:{[id]:e}},{merge:true});R.tz=(R.tz||0)+1;if(window.STZ&&STZ.day){const D=STZ.day(d);D.ev[id]=e;STZ.redraw&&STZ.redraw()}}catch(e2){}}}}
/* 🔗 02-01-2027 (विक्रम जी की हाँ): एक सामान दो नाम से बना हो → खेप में असली सामान पर jodo:["दोहरा id"] — दोहरे का पूरा स्टॉक (माइनस भी) असली में, दोहरा 0।
   छिपाना और बारकोड उसी खेप में upd से। पुराने बिल/बिक्री वैसी ही, कुछ नहीं मिटता; निशान jd_ = एक ही बार */
async function jodo(it,ids,pk){if(!own()||!it)return;const nm=typeof biller==="function"?biller():"";
  for(const d of ids){if(!d||d===it.id)continue;const mk=S.db.collection("openings").doc("jd_"+pk+"_"+d);if((await mk.get()).exists)continue;
    const g=await S.db.collection("pstock").doc(d).get(),q=Math.round((g.exists&&+(g.data()||{}).qty||0)*1000)/1000,ts=Date.now(),w=S.db.batch(),dn=(item(d)||{}).name||d;
    w.set(mk,{kind:"jodo",itemId:it.id,from:d,pack:pk,add:q,ts,done:true});
    if(q){const P=(id,v,why)=>{w.set(S.db.collection("pstock").doc(id),{qty:SE.inc(v),ts,by:S.uid||"",byName:nm,last:"🔗 दोहरा नाम एक किया"},{merge:true});
        w.set(S.db.collection("stockLog").doc("j_"+pk.replace(/[^\w-]/g,"_")+"_"+id+"_"+d),{itemId:id,d:v,why,ts,date:today(),by:S.uid||"",byName:nm})};
      P(it.id,q,"🔗 "+dn+" का स्टॉक यहाँ जुड़ा ("+pk+")");P(d,-q,"🔗 स्टॉक "+it.name+" में गया ("+pk+")")}
    await w.commit();
    if(q){S.pstock=S.pstock||{};const m=S.pstock[it.id],o=S.pstock[d];if(!m||+m.ts!==ts)S.pstock[it.id]={...(m||{}),qty:Math.round(((m&&+m.qty||0)+q)*1000)/1000,ts};if(!o||+o.ts!==ts)S.pstock[d]={...(o||{}),qty:0,ts}}}}
async function one(x,pk,R,A){
  if(!x||!x.id||!x.name){R.bad++;return}
  const name=window.SE&&SE.capNm?SE.capNm(x.name):String(x.name).toUpperCase();
  const ex=match(x),ts=Date.now();
  if(ex&&x.xloc&&typeof x.xloc==="object"){await xloc(ex,x.xloc,pk,R);return}
  if(!ex&&x.find){R.bad=(R.bad||0)+1;return}/* find वाला सामान न मिले तो नया मत बनाओ */
  /* 22-11: सिर्फ़ बदलाव वाली पंक्ति (माल/भाव/रैक) का सामान ऐप में न मिले तो नया ₹0 वाला सामान मत बनाओ — गलती गिनो, खेप दोबारा आज़माई जाए */
  if(!ex&&(x.inq||x.upd||x.xloc)&&!(+x.sale||+x.mrp)){R.bad++;R.miss=(R.miss||[]).concat(x.id);return}
  if(!ex){
    const d={name,short:String(x.short?SE.capNm(x.short):name).slice(0,24),hi:x.hi||"",brand:x.brand||"",size:x.size||"",alias:x.alias||"",
      emoji:x.emoji||(x.sub==="tob"?"🚬":"🛒"),cat:x.cat||"kirana",sub:x.sub||"",unit:x.unit||"pc",
      code:String(x.code&&!(S.items||[]).some(i=>String(i.code)===String(x.code))?x.code:(typeof nextCode==="function"?nextCode(x.cat||"kirana"):nextPkCode())),barcode:String(x.barcode||""),mrp:+x.mrp||0,sale:+x.sale||+x.mrp||0,cost:+x.cost||0,
      perPack:+x.perPack||0,...(x.packOf?{packOf:x.packOf}:{}),track:x.track!=null?!!x.track:!x.packOf,min:+x.min||(x.packOf?0:2),
      rack:x.rack||"",secret:x.secret||"",ph:x.ph||"",...(normExp((x.open||{}).exp||x.exp)?{pexp:normExp((x.open||{}).exp||x.exp)}:{}),...(x.mfr?{mfr:x.mfr}:{}),...(+x.ctn>1?{ctn:+x.ctn}:{}),...(+x.pcRate>0?{pcRate:+x.pcRate}:{}),...(+x.pcWt>0?{pcWt:+x.pcWt}:{}),hue:Math.floor(Math.random()*360),active:true,
      order:(S.items||[]).length+1,src:"pack:"+pk,addedTs:ts,addedBy:S.uid||"",...(x.mrpOk?{mrpOk:ts,mrpBy:"पैकेट की फोटो (Claude)"}:{})};/* 📸 14-12: MRP पैकेट से पक्का — वरना "📸 MRP पक्की करें" सूची में (SMR) */
    if(!d.barcode&&typeof ean13==="function")d.barcode=ean13((SE.OWNPFX.slice(0,6)+d.code.padStart(5,"0")).slice(0,11)+"0");
    await S.db.collection("items").doc(x.id).set(d);/* 19-11: set के बाद onSnapshot पहले ही जोड़ देता है → push से टाइल दो बार दिखती थी */if(!item(x.id))S.items.push({id:x.id,...d});R.add++;x._id=x.id;if(!x.barcode&&!x.packOf)R.lbl++}
  else{
    const p={};for(const k of FILL){const v=x[k];if(v==null||v==="")continue;if(empty(ex[k])&&!empty(v))p[k]=k==="perPack"||k==="pcRate"||k==="pcWt"||PRICE.includes(k)?+v:v}
    {const e0=normExp((x.open||{}).exp||x.exp);if(e0&&(empty(ex.pexp)||String(ex.pexp)<e0))p.pexp=e0}/* नई खेप में आगे की तारीख = नया माल → वही दिखे */
    /* 🏷️ कंपनी का बारकोड बाद में मिला (22-11): सामान पर अभी सिर्फ़ दुकान वाला (20…) कोड हो तो कंपनी वाला साथ में जोड़ो — पुराना कोड नहीं हटता */
    {const bc=String(x.barcode||"").trim(),cur=String(ex.barcode||"");if(bc&&!p.barcode&&cur&&!cur.split(",").includes(bc)&&cur.split(",").every(c=>/^2\d{12}$/.test(c.trim()))){
      const other=typeof findByCode==="function"?findByCode(bc):null;if(!other||other.id===ex.id)p.barcode=cur+","+bc}}
    if(Object.keys(p).length){await S.db.collection("items").doc(ex.id).set(p,{merge:true});
      for(const k of PRICE)if(k in p&&typeof logPrice==="function")logPrice(ex.id,k,ex[k]||0,p[k]);
      Object.assign(ex,p);R.fill++}else R.same++;x._id=ex.id}
  if(+x.inq>0){const it2=item(x._id)||ex;if(it2){await inq(it2,+x.inq,x.bill||"",pk,R,x.tzIn,A);if(x.biq&&+x.biq.q>0)await inq(it2,-x.biq.q,"",pk,R,"",A,x.biq)}}
  if(Array.isArray(x.jodo)&&ex)await jodo(ex,x.jodo,pk);
  /* ✏️ भाव/रैक बदलना (22-11): {upd:{sale:{from:[249,280],to:255}}} — अभी का मान from हो तभी (applyUpd, priceLog में)। खेप Pages से आती है, इसलिए ऐप का बंडल पुराना हो तब भी पहुँचे */
  if(ex&&x.upd&&typeof x.upd==="object"&&typeof applyUpd==="function"){try{const n=await applyUpd({_upd:{items:{[ex.id]:x.upd}}});if(n)R.upd=(R.upd||0)+n}catch(e){}}
  /* गिनती → सिर्फ़ ओपनिंग गिनती (स्टॉक नहीं) */
  const o=x.open;if(o&&o.qty!=null&&o.qty!==""){
    await S.db.collection("openings").doc("cnt_"+x._id).set({kind:"count",itemId:x._id,qty:+o.qty||0,exp:o.exp||"",batchNo:o.batchNo||"",rack:x.rack||"",pack:pk,ts,by:S.uid||"",done:false},{merge:true});R.cnt++;SPK._cnt=null}}
/* 🏭 कंपनी (निर्माता/वितरक) — सीधा कंपनी से मंगाने के लिए। suppliers/<id> kind:"company"; पहले से हो तो सिर्फ़ खाली खाने भरो */
const CF=["name","phone","care","email","web","addr","city","fssai","gst","brands","dist","note"];
async function company(c,pk,R){
  if(!c||!c.id||!c.name||!/^c-[a-z0-9-]{2,40}$/.test(c.id)){R.bad++;return}
  const ex=(S.suppliers||[]).find(s=>s.id===c.id);const p={};
  for(const k of CF){const v=c[k];if(v==null||v===""||(Array.isArray(v)&&!v.length))continue;if(!ex||empty(ex[k]))p[k]=k==="phone"?String(v).replace(/\D/g,"").slice(-10):v}
  if(!ex)Object.assign(p,{kind:"company",src:"pack:"+pk,lastTs:0,addedTs:Date.now()});
  if(!Object.keys(p).length)return;
  await S.db.collection("suppliers").doc(c.id).set(p,{merge:true});
  if(ex)Object.assign(ex,p);else S.suppliers&&S.suppliers.push({id:c.id,...p});R.co++}
/* सारी नई खेपें */
/* 🩹 12-11-2026 की रात टेस्ट की नकली खेप (S-TEST-01/02) ~10 घंटे GitHub पर रह गई थी। अगर मालिक के फोन ने उसे चढ़ा लिया हो तो:
   नकली सामान बंद (active:false — मिटाना नहीं), EVEREST कंपनी के नकली नंबर खाली, नकली गिनती "हो गई"। सिर्फ़ वही छूता है जिस पर src/pack = S-TEST लिखा है। */
SPK.cleanTest=async function(){if(!own()||S.demo||!S.db)return 0;try{if(localStorage.getItem("spk_tclean")==="1")return 0}catch(e){}let n=0;
  try{for(const id of ["g-test-pc","g-test-pk","p0162"]){const ref=S.db.collection("items").doc(id),g=await ref.get();if(g.exists&&/^pack:S-TEST/.test(g.data().src||"")&&g.data().active!==false){await ref.update({active:false,testJunk:true});const it=(S.items||[]).find(i=>i.id===id);if(it)it.active=false;n++}}
    const cr=S.db.collection("suppliers").doc("c-everest"),cg=await cr.get();if(cg.exists){const d=cg.data(),p={};if(d.phone==="9876543210")p.phone="";if(d.care==="18002091234")p.care="";if(d.email==="care@everest.test")p.email="";
      if(/^pack:S-TEST/.test(d.src||""))p.active=false;if(Object.keys(p).length){await cr.update(p);n++}}
    const os=await S.db.collection("openings").where("pack","in",["S-TEST-01","S-TEST-02"]).get();for(const d of os.docs)if(!d.data().done){await d.ref.update({done:true,doneTs:Date.now(),testJunk:true});n++}
    try{localStorage.setItem("spk_tclean","1")}catch(e){}if(n)say("🩹 टेस्ट की "+n+" नकली चीज़ें बंद कर दीं (असली डेटा नहीं छुआ)")}catch(e){}return n};
/* 🆕 नई शुरुआत (06-12-2026, भैरव — विक्रम जी: "पुराने ऐप के सामान पर भरोसा नहीं"): config.js में freshTs हो तो मालिक के फोन पर एक बार —
   उस समय से पहले के सारे चालू सामान छिपते हैं (active:false + hiddenBy, मिटते नहीं; पुराने बिल/उधार वैसे ही)। उसके बाद जुड़े सामान (खेप/स्कैन) चालू रहते हैं।
   settings/main.fresh = {id,n,ts} — एक ही बार। 177 MH की config में freshTs नहीं, इसलिए वहाँ कुछ नहीं होता। */
SPK.fresh=async function(){const F=+((window.SE_CONFIG||{}).freshTs)||0;if(!F||!own()||S.demo||!S.db)return 0;
  const id="fresh-"+F,st=(S.settings||{}).fresh;if(st&&st.id===id)return 0;if(!(S.items||[]).length)return 0;
  const L=(S.items||[]).filter(i=>!i.virtual&&i.active!==false&&!(+(i.addedTs||i.createdTs||0)>=F));let n=0;
  for(let k=0;k<L.length;k+=25){await Promise.all(L.slice(k,k+25).map(i=>S.db.collection("items").doc(i.id).set({active:false,hiddenBy:id,hidTs:Date.now()},{merge:true})));n+=Math.min(25,L.length-k)}
  L.forEach(i=>{i.active=false;i.hiddenBy=id});
  await S.db.doc("settings/main").set({fresh:{id,n,ts:Date.now(),by:typeof biller==="function"?biller():""}},{merge:true});S.settings={...(S.settings||{}),fresh:{id,n}};
  if(n)say("🆕 नई शुरुआत: पुराने "+n+" सामान छिपाए (मिटे नहीं) — अब सिर्फ़ नए चढ़ाए सामान दिखेंगे");return n};
/* ♻️ वापस दिखाओ (07-12-2026, विक्रम जी — भैरव): "नई शुरुआत" ने किराना का सामान भी छिपा दिया था — config.js में unfresh:"fresh-…" हो तो
   मालिक के फोन पर एक बार उसी नई शुरुआत से छिपे सामान फिर चालू (फास्ट फूड/मेला/सब्ज़ी छिपे ही रहें)। settings/main.unfresh = {id,n,ts}। 177 में unfresh नहीं = कुछ नहीं। */
SPK.unfresh=async function(){const id=String((window.SE_CONFIG||{}).unfresh||"");if(!id||!own()||S.demo||!S.db)return 0;
  const st=(S.settings||{}).unfresh;if(st&&st.id===id)return 0;if(!(S.items||[]).length)return 0;const skip=["fast","mela","sabzi"];
  const L=(S.items||[]).filter(i=>!i.virtual&&i.active===false&&i.hiddenBy===id&&!i.mergedInto&&!skip.includes(typeof mcat==="function"?mcat(i):i.cat));let n=0;
  for(let k=0;k<L.length;k+=25){await Promise.all(L.slice(k,k+25).map(i=>S.db.collection("items").doc(i.id).set({active:true,hiddenBy:"",unhidTs:Date.now()},{merge:true})));n+=Math.min(25,L.length-k)}
  L.forEach(i=>{i.active=true;i.hiddenBy=""});
  await S.db.doc("settings/main").set({unfresh:{id,n,ts:Date.now(),by:typeof biller==="function"?biller():""}},{merge:true});S.settings={...(S.settings||{}),unfresh:{id,n}};
  if(n){say("♻️ किराना का पुराना "+n+" सामान फिर से दिखने लगा");try{if(typeof renderBill==="function")renderBill()}catch(e){}}return n};
/* ↩️ फिर छिपाओ (07-12-2026 रात, विक्रम जी: "वह गलती से लिखा था — पहले वाला कर दो"): config.js में rehide:"fresh-…" हो तो
   मालिक के फोन पर एक बार — SPK.unfresh ने जो सामान वापस खोला था (unhidTs वाला) वह फिर छिपे (active:false, hiddenBy उसी नई शुरुआत का; मिटता नहीं)। settings/main.rehide = {id,n,ts}। */
SPK.rehide=async function(){const id=String((window.SE_CONFIG||{}).rehide||"");if(!id||!own()||S.demo||!S.db)return 0;
  const st=(S.settings||{}).rehide;if(st&&st.id===id)return 0;if(!(S.items||[]).length)return 0;
  const L=(S.items||[]).filter(i=>!i.virtual&&i.active!==false&&+i.unhidTs>0);let n=0;
  for(let k=0;k<L.length;k+=25){await Promise.all(L.slice(k,k+25).map(i=>S.db.collection("items").doc(i.id).set({active:false,hiddenBy:id,hidTs:Date.now()},{merge:true})));n+=Math.min(25,L.length-k)}
  L.forEach(i=>{i.active=false;i.hiddenBy=id});
  await S.db.doc("settings/main").set({rehide:{id,n,ts:Date.now(),by:typeof biller==="function"?biller():""}},{merge:true});S.settings={...(S.settings||{}),rehide:{id,n}};
  if(n){say("🆕 पुराना "+n+" सामान फिर छिपा (मिटा नहीं) — अब सिर्फ़ नया सामान");try{if(typeof renderBill==="function")renderBill()}catch(e){}}return n};
/* 🧹 सारा स्टॉक एक बार शून्य (17-12-2026, विक्रम जी — भैरव): config.js में zero:{id:"Z-…",ts:<ms>} हो तो मालिक के फोन पर सिर्फ़ एक बार —
   pstock में ts से पुराना हर स्टॉक (घटा हुआ भी) 0; पहले का स्टॉक settings/zero_<id>.q (सामान → गिनती) और हर सामान की stockLog पंक्ति ("पहले 12", was) में।
   जो गिनती अभी स्टॉक में नहीं जुड़ी (openings, done:false, ts से पुरानी) वह "हो गया" (zero:<id>; गिनती settings/zero_<id>.cnt में), ताकि बाद में फिर न जुड़े। ts के बाद का स्टॉक/गिनती नहीं छूता।
   क्रम: पहले सुरक्षित नकल (सर्वर की पक्की हाँ) → फिर 200-200 के batch (pstock.z0 = निशान) → आख़िर में done। बीच में नेट टूटे तो अगली बार वहीं से; पुरानी नकल नहीं बदलती।
   177 MH की config में zero नहीं = कुछ नहीं। वापस लाना हो तो settings/zero_<id>.q से। */
const sure=f=>{let t;const p=window.SOF&&SOF.strictRun?SOF.strictRun(f,null,[]):Promise.resolve(f());/* बिना-नेट परत (SOF) की जल्दी वाली हाँ नहीं — असली हाँ, 60 से. तक */
  return Promise.race([p,new Promise((_,no)=>{t=setTimeout(()=>no(new Error("नेट धीमा")),60e3)})]).finally(()=>clearTimeout(t))};
SPK.zero=async function(){const Z=(window.SE_CONFIG||{}).zero||{},id=String(Z.id||""),T=+Z.ts||0;
  if(!/^[\w-]{3,40}$/.test(id)||!(T>0)||!own()||S.demo||!S.db||navigator.onLine===false)return 0;
  const st=(S.settings||{}).zero;if(st&&st.id===id)return 0;
  const nm=typeof biller==="function"?biller():"",by=S.uid||"",SV={source:"server"},ref=S.db.doc("settings/zero_"+id);
  const fin=async(n,c)=>{await S.db.doc("settings/main").set({zero:{id,n,cnt:c,ts:Date.now(),by:nm}},{merge:true});S.settings={...(S.settings||{}),zero:{id,n,cnt:c}}};
  const g=await ref.get(SV),old=(g.exists&&g.data())||{};if(old.done){await fin(+old.n||0,+old.nc||0);return 0}
  const ps=await S.db.collection("pstock").get(SV),L=[],q={},cnt={};let skip=0;
  for(const d of ps.docs){const v=d.data()||{},n=+v.qty||0;if(v.z0===id||!n)continue;if(+v.ts>=T){skip++;continue}L.push([d.id,n]);if(!(d.id in (old.q||{})))q[d.id]=n}
  const os=await S.db.collection("openings").where("done","==",false).get(SV);
  const C=os.docs.filter(d=>{const v=d.data()||{};return v.kind==="count"&&!(+v.ts>=T)});C.forEach(d=>{cnt[d.id]=+d.data().qty||0});
  await sure(()=>ref.set({id,before:T,q,cnt,startTs:old.startTs||Date.now(),by,byName:nm,done:0},{merge:true}));
  for(let k=0;k<L.length;k+=200){const b=S.db.batch(),ts=Date.now(),dt=today(),part=L.slice(k,k+200);
    for(const [i,n] of part){b.set(S.db.collection("pstock").doc(i),{qty:0,ts,by,byName:nm,last:"🧹 स्टॉक शून्य",z0:id},{merge:true});
      b.set(S.db.collection("stockLog").doc("z_"+id+"_"+i),{itemId:i,d:-n,was:n,why:"🧹 स्टॉक शून्य — नई गिनती ("+id+") · पहले "+n/* "गिनती" शब्द ज़रूरी: रात का हिसाब (se-night) घटा हुआ स्टॉक 0 होने को "माल आया" न माने */,ts,date:dt,by,byName:nm})}
    await sure(()=>b.commit());S.pstock=S.pstock||{};for(const [i] of part)S.pstock[i]={...(S.pstock[i]||{}),qty:0,ts,z0:id}}
  for(let k=0;k<C.length;k+=400){const b=S.db.batch(),ts=Date.now();C.slice(k,k+400).forEach(d=>b.update(S.db.collection("openings").doc(d.id),{done:true,doneTs:ts,zero:id}));await sure(()=>b.commit())}
  SPK._cnt=null;const n=Object.keys({...(old.q||{}),...q}).length,nc=Object.keys({...(old.cnt||{}),...cnt}).length;
  await sure(()=>ref.set({done:Date.now(),n,nc,skip},{merge:true}));await fin(n,nc);
  say("🧹 "+n+" सामान का स्टॉक शून्य हुआ — पहले की गिनती सुरक्षित है"+(nc?" · "+nc+" बाकी गिनती बंद":"")+(skip?" · "+skip+" नए स्टॉक नहीं छुए":""));
  try{if(typeof renderBill==="function")renderBill()}catch(e){}return n};
SPK.apply=async function(force){
  if(!own()||SPK._busy)return null;SPK._busy=1;try{await SPK.cleanTest()}catch(e){}try{await SPK.fresh()}catch(e){}try{await SPK.unfresh()}catch(e){}try{await SPK.rehide()}catch(e){}try{await SPK.zero()}catch(e){}const out={packs:0,add:0,fill:0,same:0,cnt:0,co:0,lbl:0,bad:0,inq:0,upd:0,tz:0};
  try{
    const r=await fetch(SPK.url("data/items/index.json")+"?t="+Date.now(),{cache:"no-store"});if(!r.ok)return null;
    const idx=await r.json();if(idx&&!SE.orgOk(idx.org)){say(SE.orgErr(idx.org));return null}const list=(idx&&idx.packs)||[];if(!list.length){out.stock=await SPK.autoStock();return out}
    const ref=S.db.collection("settings").doc("packs");const g=await ref.get();const done=(g.exists&&g.data().done)||{};
    for(const P of list){if(!P||!P.id||(done[P.id]&&!force))continue;
      const rr=await fetch(SPK.url("data/items/"+P.id+".json")+"?v="+encodeURIComponent(P.sha||""),{cache:"no-store"});if(!rr.ok)continue;
      const pk=await rr.json();if(!pk||pk.app!=="mh177-pack"||!Array.isArray(pk.items))continue;
      if(!SE.orgOk(pk.org)){say(SE.orgErr(pk.org)+" (खेप "+P.id+")");continue}
      /* 22-11: नई तरह की खेप (inq/upd/बारकोड जोड़ना) पुराने ऐप-कोड से चढ़ी तो अधूरी रह गई → "min" से नया ऐप होने तक रुको (done नहीं) */
      if(pk.min&&/^1\.\d+/.test(SE.version||"")&&+String(SE.version).split(".")[1]<+String(pk.min).split(".")[1]){say("📦 खेप "+P.id+" के लिए पहले 🔄 ऐप अपडेट करें");continue}
      /* 🔒 14-12-2026: खेप में ख़रीद भाव (cost, upd.cost) और बिल का नाम अब खुले नहीं — मालिक की ताले वाली फ़ाइल kh.vbe.json "pk"[खेप][क्रम] से वापस (scripts/kharid_lock.py) */
      try{const K=window.SPC&&SPC.khAll?await SPC.khAll():null,Q=K&&K.pk&&K.pk[P.id];if(Q)pk.items.forEach((x,i)=>{const q=Q[i];if(!x||!q||q.id!==x.id)return;
        if(q.cost!=null&&x.cost==null)x.cost=q.cost;if(q.uc)x.upd={...(x.upd||{}),cost:q.uc};if(q.bill&&!x.bill)x.bill=q.bill})}catch(e){}
      const R={add:0,fill:0,same:0,cnt:0,co:0,lbl:0,bad:0,inq:0,upd:0,tz:0};
      for(const c of (Array.isArray(pk.companies)?pk.companies:[]))try{await company(c,P.id,R)}catch(e){R.bad++}
      /* पहले पीस वाले, फिर पैकेट (packOf को पीस मिल जाए) */
      /* 03-12: जिस सामान से बारकोड हटाना है (upd.barcode) वह सबसे पहले — वरना दूसरे सामान पर वही बारकोड जोड़ते समय "पहले से किसी और का" मानकर छूट जाता था (सरप्राइज़ एग: जार से हटा, एक पीस पर लगा ही नहीं) */
      const L=[...pk.items].sort((a,b)=>((a.upd&&a.upd.barcode)?0:1)-((b.upd&&b.upd.barcode)?0:1)||(a.packOf?1:0)-(b.packOf?1:0));
      for(const x of L)try{await one(x,P.id,R,pk.aaya||null)}catch(e){R.bad++}
      /* 22-11: किसी सामान में गलती हो तो खेप "चढ़ गई" मत लिखो — अगली बार फिर आज़माओ (हर कदम दोहराने पर सुरक्षित: नया नहीं बनता, माल/गिनती का निशान) */
      if(R.bad){say("⚠ खेप "+P.id+": "+R.bad+" सामान नहीं चढ़े"+(R.miss?" ("+R.miss.join(", ")+")":"")+" — अगली बार फिर कोशिश");out.packs++;for(const k in R)if(typeof R[k]==="number")out[k]+=R[k];continue}
      /* 📦 177 से आया बिल: भैरव की ख़रीद में उसी तारीख़ पर (p-177-<बिल>, स्टॉक ऊपर जुड़ चुका → noStock) */
      if(pk.aaya&&pk.aaya.no&&window.STR&&STR.purchase)try{await STR.purchase({no:pk.aaya.no,docId:"pk_"+P.id,lines:pk.items.filter(x=>+x.inq>0).map(x=>({id:x.id,name:x.name,unit:x.unit,qty:+x.inq,recv:+x.inq}))},pk.aaya)}catch(e){}
      await ref.set({done:{[P.id]:{ts:Date.now(),by:S.uid||"",n:L.length,...R}}},{merge:true});
      out.packs++;for(const k in R)if(typeof R[k]==="number")out[k]+=R[k]}
    out.stock=await SPK.autoStock();try{await SPK.fillExp()}catch(e){}
    if(out.packs){try{typeof setSoon==="function"&&setSoon()}catch(e){}
      say(`📦 ${out.packs} खेप: ${out.add} नए सामान, ${out.fill} में भाव/रैक/फोटो भरे${out.cnt?`, ${out.cnt} की गिनती (अभी स्टॉक नहीं)`:""}${out.co?`, 🏭 ${out.co} कंपनी`:""}${out.inq?`, 🧾 ${out.inq} सामान का माल स्टॉक में जुड़ा`:""}${out.upd?`, ✏️ ${out.upd} सामान के भाव/रैक बदले`:""}${out.lbl?` · 🏷️ ${out.lbl} का अपना बारकोड तैयार — "बारकोड पहरा" में रैक चुनकर छापें`:""}${out.bad?` · ⚠ ${out.bad} अधूरे`:""}`)}
    return out}
  catch(e){return null}finally{SPK._busy=0}};
/* 📦→📊 गिनती अपने-आप स्टॉक (विक्रम जी, 09-11-2026: "जो मैं स्टॉक दे रहा हूँ वो ऑटोमेटिक स्टॉक अपडेट कर दो"):
   जिस सामान का ऐप में अभी कोई स्टॉक-खाता नहीं, उसकी खेप वाली गिनती सीधे स्टॉक (pstock + stockLog)। जिसका स्टॉक पहले से है,
   उसका स्टॉक नहीं बदलते — गिनती "बाकी" में रहती है, ▶ से या 🔢 स्टॉक-गिनती (रैक-वार) से मिलाएँ। बिलिंग का "चालू" (settings.live) अलग है। */
SPK.autoStock=async function(){if(!own())return 0;let L=[];try{L=await SPK.counts()}catch(e){return 0}const ts=Date.now(),nm=typeof biller==="function"?biller():"";let n=0;
  for(const c of L){if((S.pstock||{})[c.itemId])continue;const q=+c.qty||0;
    try{await S.db.collection("pstock").doc(c.itemId).set({qty:q,ts,by:S.uid||"",byName:nm,last:"📦 खेप की गिनती"},{merge:true});
      S.db.collection("stockLog").doc("a"+ts.toString(36)+n).set({itemId:c.itemId,d:q,why:"📦 खेप की गिनती ("+(c.pack||"")+")"+(c.rack?" · 📍 "+c.rack:""),ts,date:today(),by:S.uid||"",byName:nm}).catch(()=>{});
      await S.db.collection("openings").doc(c.id).update({done:true,doneTs:ts,auto:true});c.done=true;
      S.pstock=S.pstock||{};S.pstock[c.itemId]={qty:q,ts};n++}catch(e){}}
  if(n)say("📦 "+n+" सामान की गिनती स्टॉक में जुड़ गई — 🔢 स्टॉक → गिनती (रैक चुनकर) से कभी भी मिलाएँ");
  return n};
/* ⏰ 23-11: पहले चढ़ी खेपों की एक्सपायरी (openings/cnt_* में पड़ी) — जिस सामान में एक्सपायरी खाली है, उसमें भरो (सिर्फ़ खाली खाना; एक बार) */
SPK.fillExp=async function(){if(!own()||!(S.items||[]).length)return 0;/* सामान लोड न हुए हों तो अगली बार */try{if(localStorage.getItem("spk_exp2")==="1")return 0}catch(e){}let n=0,u=0;
  try{const s=await S.db.collection("openings").where("kind","==","count").get();const seen={};
    for(const d of s.docs){const v=d.data()||{},e0=normExp(v.exp),it=item(v.itemId);if(!e0||!it||seen[it.id])continue;seen[it.id]=1;const p={};
      if(empty(it.pexp))p.pexp=e0;
      /* 23-11 सुबह का कोड यही तारीख exp में भर गया था → बिल रुकने लगा (दूध, दही, छाछ, ब्रेड…) — वह भराई वापस (exp फिर खाली) */
      if(String(it.exp||"")===e0){p.exp="";u++}
      if(Object.keys(p).length){try{await S.db.collection("items").doc(it.id).set(p,{merge:true});Object.assign(it,p);n++}catch(e){}}}
    try{localStorage.setItem("spk_exp2","1")}catch(e){}if(u)say("✅ "+u+" सामान फिर से बिल में जुड़ेंगे — खेप की तारीख अब सिर्फ़ चेतावनी है, बिल नहीं रोकती")}catch(e){}return n};
/* ▶ बिलिंग चालू / गिनती को स्टॉक बनाओ */
/* 🔥 14-12 (Firebase पढ़ाई): पहले हर ऐप-खुलने पर सारी गिनतियाँ (पूरी हुई भी) पढ़ी जाती थीं (13-12: 7,142 पढ़ाई) — अब सिर्फ़ बाकी (done==false), 5 मिनट याद */
SPK._cnt=null;
SPK.counts=async function(force){if(!own())return [];const c=SPK._cnt;if(!force&&c&&Date.now()-c.ts<5*60e3)return c.L.filter(x=>!x.done&&item(x.itemId));
  const s=await S.db.collection("openings").where("kind","==","count").where("done","==",false).get();
  const L=s.docs.map(d=>({id:d.id,...d.data()})).filter(x=>x.kind==="count"&&!x.done);SPK._cnt={ts:Date.now(),L};return L.filter(x=>item(x.itemId))};
SPK.goLive=async function(){
  if(!own())return 0;const L=await SPK.counts(true);const ts=Date.now(),nm=typeof biller==="function"?biller():"";let n=0;
  let stale=0;SPK._cnt=null;
  for(const c of L){const ps=(S.pstock||{})[c.itemId],old=+(ps||{}).qty||0,q=+c.qty||0;
    /* 22-11: स्टॉक गिनती के बाद बदल चुका (बिक्री/खरीद हुई) तो पुरानी गिनती से स्टॉक मत बदलो — वह बिक्री मिट जाती */
    if(ps&&+ps.ts>+(c.ts||0)){stale++;try{await S.db.collection("openings").doc(c.id).update({done:true,doneTs:Date.now(),stale:true})}catch(e){}continue}
    try{await S.db.collection("pstock").doc(c.itemId).set({qty:q,ts,by:S.uid||"",byName:nm,last:"▶ ओपनिंग गिनती"},{merge:true});
      S.db.collection("stockLog").doc("o"+ts.toString(36)+n).set({itemId:c.itemId,d:q-old,why:"▶ ओपनिंग गिनती ("+(c.pack||"")+") · पहले "+old,ts,date:today(),by:S.uid||"",byName:nm}).catch(()=>{});
      await S.db.collection("openings").doc(c.id).update({done:true,doneTs:ts});
      S.pstock[c.itemId]={...(S.pstock[c.itemId]||{}),qty:q,ts};n++}catch(e){}}
  const st=S.settings||{};if(!st.live){try{await S.db.collection("settings").doc("main").set({live:{ts,by:S.uid||"",byName:nm}},{merge:true});st.live={ts}}catch(e){}}
  if(stale)say("⏭ "+stale+" पुरानी गिनती छोड़ी — स्टॉक उसके बाद बदल चुका था (बिक्री/खरीद)");return n};
SPK.html=()=>{if(!own())return "";const live=(S.settings||{}).live;
  return `<div class="card2" id="spkCard"><h3 style="margin:0 0 4px">📦 GitHub से सामान ${live?"· ✅ बिलिंग चालू":"· ⏸ बिलिंग अभी बंद"}</h3>
  <p class="note" style="margin:0 0 8px">Claude जो सामान (फोटो, भाव, रैक, गिनती) GitHub में रखता है, वह "ऐप अपडेट करें" पर अपने-आप आता है। नए सामान की गिनती अपने-आप स्टॉक बनती है; जिसका स्टॉक पहले से है उसकी गिनती नीचे "बाकी" में रुकती है।</p>
  <div id="spkInfo" class="note">⏳ देख रहे हैं…</div>
  <button type="button" class="big ghost" data-spkapply style="margin-top:6px">🔄 अभी नई खेपें लाओ</button>
  <input class="inp" id="spkConf" placeholder='बाकी गिनती से पुराना स्टॉक बदलने के लिए लिखें: चालू' autocomplete="off" style="margin-top:8px">
  <button type="button" class="big" data-spklive style="margin-top:6px">▶ ${live?"बाकी गिनती को स्टॉक बनाओ":"बिलिंग चालू — बाकी गिनती को स्टॉक बनाओ"}</button></div>`};
SPK.info=async function(){const el=document.getElementById("spkInfo");if(!el||!own())return;
  try{const g=await S.db.collection("settings").doc("packs").get();const d=(g.exists&&g.data().done)||{};const ks=Object.keys(d).sort();
    const nItems=(S.items||[]).filter(i=>String(i.src||"").startsWith("pack:")).length;const L=await SPK.counts();
    const real=ks.filter(k=>!/^S-TEST/.test(k));
    el.innerHTML=`खेपें चढ़ीं: <b>${real.length||ks.length}</b>${(real.length||ks.length)?` (आख़िरी ${real.length?real[real.length-1]:ks[ks.length-1]})`:""} · GitHub वाले सामान: <b>${nItems}</b> · बाकी गिनती (स्टॉक पहले से था): <b>${L.length}</b>`+await SPK.diag(d,real)}catch(e){el.textContent="— "+(e&&e.message||"")}};
/* 🔍 पिछली 3 खेपों की जाँच (22-11, "ऐप में कुछ नहीं आ रहा"): हर खेप का नतीजा + हर सामान का ऐप में अभी का भाव/रैक/स्टॉक — स्क्रीनशॉट Claude को */
SPK.diag=async function(d,real){let h="";try{const r=await fetch(SPK.url("data/items/index.json")+"?t="+Date.now(),{cache:"no-store"});const idx=r.ok?await r.json():{packs:[]};
    const ids=(idx.packs||[]).map(p=>p.id).filter(k=>!/^S-TEST/.test(k)),miss=ids.filter(k=>!d[k]);
    h+=`<div class="note" style="margin-top:6px">GitHub पर खेपें: <b>${ids.length}</b>${miss.length?` · ⚠ अभी नहीं चढ़ीं: ${miss.join(", ")}`:" · ✅ सब चढ़ गईं"}</div>`;
    for(const id of ids.slice(-3).reverse()){const R=d[id]||{};const rr=await fetch(SPK.url("data/items/"+id+".json")+"?t="+Date.now(),{cache:"no-store"});const pk=rr.ok?await rr.json():{items:[]};
      h+=`<div class="note" style="margin-top:6px;border-top:1px dashed var(--line);padding-top:4px"><b>${esc(id)}</b> ${R.ts?new Date(R.ts).toLocaleString("hi-IN"):"(नहीं चढ़ी)"} · नए ${R.add||0} · भरे ${R.fill||0} · भाव ${R.upd||0} · माल ${R.inq||0} · गलती ${R.bad||0}</div>`;
      for(const x of (pk.items||[])){const it=item(x.id)||(x.barcode&&typeof findByCode==="function"?findByCode(String(x.barcode)):null);const st=it&&(S.pstock||{})[it.id];
        h+=`<div class="note" style="font-size:12px">• ${esc(String(x.name||x.id).slice(0,34))}: ${it?`₹${it.sale} · 📍${esc(it.rack||"—")} · स्टॉक ${st?st.qty:"—"}${it.id!==x.id?" · id "+esc(it.id):""}`:"❌ ऐप में नहीं"}</div>`}}}catch(e){h+=`<div class="note">जाँच नहीं हो पाई: ${esc(e&&e.message||"")}</div>`}return h};
document.addEventListener("click",async e=>{
  if(e.target.closest("[data-spkapply]")){const b=e.target.closest("[data-spkapply]");b.disabled=true;const r=await SPK.apply();b.disabled=false;if(r&&!r.packs)say("✅ कोई नई खेप नहीं");SPK.info();return}
  const g=e.target.closest("[data-spklive]");if(!g||!own())return;const c=document.getElementById("spkConf");if(!c||c.value.trim()!=="चालू"){say('ऊपर "चालू" लिखें, फिर दबाएँ');return}
  g.disabled=true;const n=await SPK.goLive();g.disabled=false;c.value="";say("▶ "+n+" सामान की गिनती स्टॉक बनी — हर बदलाव स्टॉक-हिसाब में");SPK.info()});
})();
