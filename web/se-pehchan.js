/* 🗂️ 177 की पहचान-सूची (विक्रम जी 07-12-2026 — पक्की मंज़ूरी: "177 MH का सारा माल भैरव में जाता है")
   भैरव में कोई बारकोड स्कैन हो (कंपनी का या 177 का छपा 2000000… स्टिकर) और सामान लिस्ट में न हो →
   web/data/pehchan/index.json (scripts/pehchan_build.py, भैरव रिपो की GitHub मशीन रोज़ रात बनाती है) से
   अपने-आप नया सामान बनता है — नाम, हिंदी, कंपनी, साइज़, श्रेणी, MRP, बिक्री भाव, फोटो सहित — और सीधे बिल में।
   ⛔ सूची में स्टॉक/खरीद भाव/सप्लायर/रैक/तम्बाकू-कोड कभी नहीं। सूची फोन में भी रखी जाती है (बिना नेट भी काम)।
   177 MH के अपने ऐप में यह बंद रहता है (वहाँ सूची है ही नहीं)।
   साथी के फोन से बना सामान = pending (मालिक बाद में पास करें — नियम वही जो "नया बारकोड" का)। सामान का id = 177 वाला ही (चालान/मिलान में काम आएगा)। */
window.SPN=(function(){
  const SPN={map:null,byId:null,v:"",n:0,ts:0};
  const on=()=>window.SE&&SE.org&&SE.org!=="mh177";
  const LSK="spn_d",LST="spn_t";
  const url=p=>window.SPK&&SPK.url?SPK.url(p):p;
  SPN.set=function(j){if(!j||j._org!=="pehchan-mh177"||!Array.isArray(j.items))return false;
    const m=new Map(),b=new Map();j.items.forEach(x=>{b.set(x.id,x);(x.b||[]).forEach(c=>{if(!m.has(c))m.set(c,x)})});
    SPN.map=m;SPN.byId=b;SPN.v=j.v||"";SPN.n=j.items.length;SPN.ts=j.ts||0;return true};
  /* फोन में रखी सूची पहले (बिना नेट), फिर नेट से ताज़ा (6 घंटे में एक बार, या force) */
  SPN.load=async function(force){if(!on())return null;try{if(typeof S!=="undefined"&&S.isOwner&&window.SPC&&SPC.khAll)SPC.khAll()}catch(e){}/* 🔒 14-12: 177 का खरीद भाव ताले से (ppc) */
    if(!SPN.map){try{const c=localStorage.getItem(LSK);if(c)SPN.set(JSON.parse(c))}catch(e){}}
    const last=+(localStorage.getItem(LST)||0);
    if(force||!SPN.map||Date.now()-last>6*3600e3){
      try{const r=await fetch(url("data/pehchan/index.json")+"?t="+Date.now(),{cache:"no-store"});
        if(r.ok){const j=await r.json();if(j.v!==SPN.v&&SPN.set(j)){try{localStorage.setItem(LSK,JSON.stringify(j))}catch(e){/* जगह कम: सिर्फ़ याद में */}}}
        try{localStorage.setItem(LST,String(Date.now()))}catch(e){}}catch(e){}}
    return SPN.map};
  SPN.find=function(code){if(!SPN.map)return null;const V=window.SE&&SE.codeVariants?SE.codeVariants(code):[String(code||"").trim()];
    for(const v of V){const x=SPN.map.get(v);if(x)return x}return null};
  const r2=v=>Math.round((+v||0)*100)/100;
  SPN.toItem=function(x){const own=!!S.isOwner,cat=x.c||"kirana",sale=r2(x.s||x.m||0);
    const it={name:SE.capNm?SE.capNm(x.n):x.n,short:SE.capNm?SE.capNm(x.sh||x.n).slice(0,24):String(x.sh||x.n).slice(0,24),hi:x.hi||"",brand:x.br?SE.capNm?SE.capNm(x.br):x.br:"",size:x.sz||"",
      cat,sub:x.sb||"",unit:x.u||"pc",emoji:x.em||"📦",mrp:r2(x.m),sale,...((+x.pc||(own&&window.SPC&&SPC.ppcNow?SPC.ppcNow(x.id):0))>0?{cost:r2(+x.pc||SPC.ppcNow(x.id))}:{})/* 09-12: 177 का खरीद भाव (एक संस्था) */,perPack:+x.pp||0,...(x.pk?{packOf:x.pk}:{}),...(+x.pm>0?{packMrp:+x.pm}:{}),...(+x.ct>1?{ctn:+x.ct}:{}),
      barcode:(x.b||[]).join(","),code:typeof nextCode==="function"?nextCode(cat):"",hue:Math.floor(Math.random()*360),order:(S.items||[]).length+1,active:true,
      track:!x.pk,min:x.pk?0:2,alias:"",secret:"",from177:x.id,src:"pehchan:"+(SPN.v||""),
      ...(x.p?{ph:x.pv||"1",phid:x.id,phdir:"data/pehchan/p"}:{}),
      addedBy:S.uid||"",addedByName:typeof biller==="function"?biller():"",addedTs:Date.now(),pending:!own};
    return it};
  /* पहचान-सूची से सामान बनाओ (पैकेट हो तो उसका पीस वाला भी) — लौटाए सामान, या null */
  SPN.adopt=async function(x,depth){if(!x)return null;const ex=typeof item==="function"?item(x.id):null;
    if(ex){if(ex.active===false&&typeof reviveByCode==="function"){/* ♻️ 18-12: बंद = दुकान में है → चालू */ex.active=true;try{if(!S.demo&&S.db)await S.db.collection("items").doc(ex.id).set({active:true,revTs:Date.now(),revBy:typeof biller==="function"?biller():""},{merge:true})}catch(e){}try{window.SCX&&SCX.build&&SCX.build()}catch(e){}}return ex}
    if(x.pk&&!(depth>0)&&!item(x.pk)&&SPN.byId&&SPN.byId.get(x.pk))await SPN.adopt(SPN.byId.get(x.pk),1);
    const it=SPN.toItem(x);
    try{if(!S.demo&&S.db)await S.db.collection("items").doc(x.id).set(it);if(!item(x.id))S.items.push({id:x.id,...it});
      try{if(!S.demo&&S.db&&S.isOwner&&typeof logPrice==="function"&&it.sale>0)logPrice(x.id,"sale",0,it.sale)}catch(e){}
      return item(x.id)}catch(e){toast("पहचान-सूची से नहीं जुड़ा — "+(e.code||e.message||""));return null}};
  /* handleScan से: बारकोड लिस्ट में नहीं पर पहचान-सूची में है → बनाओ (true = बन गया, अब सामान्य स्कैन चले) */
  SPN.scan=async function(code){if(!on()||!SPN.map)return false;if(typeof findByCode==="function"&&findByCode(code))return false;
    const x=SPN.find(code);if(!x)return false;if(SPN._busy===code)return false;SPN._busy=code;
    try{const it=await SPN.adopt(x);if(it){toast("🗂️ "+SE.capNm(it.name)+" — 177 की पहचान से जुड़ा"+(it.sale>0?" · ₹"+it.sale:" · ⚠ भाव डालें")+(it.pending?" (मालिक पास करेंगे)":""));return true}}finally{SPN._busy=""}
    return false};
  /* शुरू में (थोड़ा रुककर) सूची लाओ */
  setTimeout(()=>{try{SPN.load(false)}catch(e){}},4000);
  setInterval(()=>{try{if(!document.hidden)SPN.load(false)}catch(e){}},30*60000);
  return SPN})();
