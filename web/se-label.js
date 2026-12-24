/* 177 वेट कैंटीन — 🏷️ बारकोड छपाई (se-label.js)
   • छापने की लिस्ट: नाम/कोड लिखो या पुराना लेबल/पैकेट स्कैन करो → हर सामान के आगे संख्या → एक बटन से सब छपें
   • बिलिंग में "✏️ भाव बदलें" के पास "🏷️ बारकोड छापें": सामान दबाओ → कितने → "अभी छापें" या "लिस्ट में जोड़ें"
   • सामान की सेटिंग और बाज़ार खरीद में भी 🏷️ बटन
   • ⚙️ सेटिंग → 🎨 लेबल डिज़ाइन: दुकान का नाम, 6 डिज़ाइन, हर चीज़ चालू/बंद (बारकोड हमेशा), लाइव झलक — सब फोन पर एक जैसा
   • बारकोड: पूरे-पूरे डॉट (2-4 डॉट मॉड्यूल), दोनों तरफ़ खाली जगह (quiet zone), लंबी बार, मोटे अंक — गन/कैमरा झट से पढ़ें
   नियम: docs/बारकोड-छपाई-प्रॉम्प्ट.txt
   मुख्य ऐप (index.html) के S, $, esc, rs, item, toast, tileHTML, findByCode, beep… और SF (se-features) इस्तेमाल करता है। */
(function(){
"use strict";
const SL=window.SL={};
const LSl={get:k=>{try{return localStorage.getItem(k)||""}catch(e){return ""}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}}};
const num=v=>{const n=parseFloat(String(v??"").replace(",","."));return isFinite(n)?n:0};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const F='"Baloo 2","Mukta","Noto Sans Devanagari",sans-serif';
const SZ=()=>(window.SF&&SF.SIZES)||{"50x25":[50,25]};
const sizeKey=()=>{const k=LSl.get("se_lsize")||"50x25";return SZ()[k]?k:"50x25"};
const fmtP=n=>{n=Math.round(n*100)/100;return Number.isInteger(n)?String(n):n.toFixed(2)};
const sd=s=>{if(!s)return "";const p=String(s).split("-");return p.length===3?p[2]+"/"+p[1]+"/"+p[0].slice(2):String(s)};

/* ================= सेटिंग (settings/main.lbl — सब फोन पर एक जैसी) ================= */
const STYLES=[["pro","⭐ व्यवस्थित"],["classic","क्लासिक"],["band","काली पट्टी"],["tag","प्राइस टैग"],["frame","फ्रेम"],["bigprice","बड़ा भाव"],["minimal","सादा"]];
const SHOW=[["shop","🏪 दुकान का नाम"],["name","📝 सामान का नाम"],["price","₹ भाव"],["rack","📍 रैक-खाना"],["mrp","MRP (कटा हुआ)"],["size","⚖️ मात्रा / ml"],["code","# सामान कोड"],["brand","🏭 कंपनी का नाम"],["mfg","📅 पैकिंग तारीख"],["exp","⏳ एक्सपायरी"],["digits","🔢 बारकोड के अंक"],["qr","📱 QR कोड भी"],["extra","💬 नीचे की लाइन"],["caps","🔠 नाम CAPITAL में"]];
const DEF={shop:"177 वेट कैंटीन · बाड़मेर",style:"pro",extra:"धन्यवाद · फिर पधारें",
  show:{shop:1,name:1,price:1,rack:1,mrp:0,size:0,code:0,brand:0,mfg:0,exp:0,digits:1,qr:0,extra:0,caps:0}};
SL.STYLES=STYLES;SL.SHOW=SHOW;
SL.cfg=function(){const s=(S.settings&&S.settings.lbl)||{};return {...DEF,...s,show:{...DEF.show,...(s.show||{})}}};
let saveT=0;
SL.save=function(patch){
  const cur=SL.cfg(),c={...cur,...patch,show:{...cur.show,...(patch.show||{})}};
  S.settings={...(S.settings||{}),lbl:c};
  clearTimeout(saveT);saveT=setTimeout(async()=>{try{if(!S.demo&&S.db)await S.db.doc("settings/main").set({lbl:c},{merge:true});toast("✓ लेबल डिज़ाइन सेव — सब फोन पर यही छपेगा")}
    catch(e){toast("सेव नहीं हुआ — डिज़ाइन सिर्फ़ विक्रम जी बदल सकते हैं")}},450);
};

/* ================= सामान → लेबल की बातें ================= */
/* नाम के आख़िर का साइज़ (240ml, 1kg…) अलग — "मात्रा" चालू हो तभी छपे */
const SIZE_RE=/\s*[-–(]?\s*\d+(?:[.,]\d+)?\s*(?:ml|ltr|lt|l|gms?|grm|g|kgs?|pcs?|nos|मि\.?\s?ली\.?|ली\.?|ग्राम|किलो|पीस)\.?\s*\)?\s*$/i;
function nameParts(it){
  const nm=SE.capNm(String(it.short||it.name||"").trim());/* 🔠 CAPITAL *//* पूरा नाम — लंबा हो तो लेबल पर 2 लाइन में */const m=nm.match(SIZE_RE);
  const plain=m&&nm.replace(SIZE_RE,"").trim()?nm.replace(SIZE_RE,"").trim():nm;
  const size=String(it.size||it.pack||"").trim()||(m?m[0].replace(/[()\-–]/g,"").trim():"");
  return {plain,size};
}
SL.dataOf=function(it,o){o=o||{};const p=nameParts(it);
  return {it,name:p.plain,size:p.size,price:num(o.price)||+it.sale||0,mrp:+it.mrp||0,code:String(it.code||""),brand:String(it.brand||"").trim(),
    offer:String(it.offer||""),pmrp:+it.packMrp||0,rack:String(it.rack||"").trim().toUpperCase(),mrpOn:!!o.mrp,mfg:o.mfg||today(),exp:o.exp||it.exp||"",bc:window.SF&&SF.itemCode?SF.itemCode(it):String(it.barcode||"").split(",")[0].trim()}};

/* ================= बारकोड (स्कैन होने लायक पक्का) ================= */
function ean13ok(c){if(!/^\d{13}$/.test(c))return false;let s=0;for(let i=0;i<12;i++)s+=(+c[i])*(i%2?3:1);return (10-s%10)%10===+c[12]}
function ean8ok(c){if(!/^\d{8}$/.test(c))return false;let s=0;for(let i=0;i<7;i++)s+=(+c[i])*(i%2?1:3);return (10-s%10)%10===+c[7]}
const barFmt=c=>ean13ok(c)?"EAN13":(/^\d{12}$/.test(c)&&ean13ok("0"+c))?"UPC":ean8ok(c)?"EAN8":"CODE128";
SL.barFmt=barFmt;
/* मॉड्यूल = पूरे डॉट (4→1, जो चौड़ाई में आए उनमें सबसे मोटा) + नियम वाली खाली जगह (quiet zone) दोनों तरफ़:
   EAN-13 बाएँ 11 / दाएँ 7 · UPC-A 9/9 · EAN-8 7/7 · Code-128 10/10 मॉड्यूल — कभी खिंचाव/धुंधलापन नहीं, गन पहली बार में पढ़े */
const QZ={EAN13:[11,7],UPC:[9,9],EAN8:[7,7],CODE128:[10,10]};
SL.barCanvas=function(code,maxW,barH,digits,fontPx,maxM){
  if(!window.JsBarcode||!code)return null;const fmt=barFmt(code),[qL,qR]=QZ[fmt];
  const mk=(m,ml,mr)=>{const c=document.createElement("canvas");
    JsBarcode(c,code,{format:fmt,width:m,height:Math.max(16,Math.round(barH)),displayValue:!!digits,font:"monospace",fontOptions:"bold",fontSize:fontPx,
      textMargin:Math.max(1,Math.round(fontPx*.1)),margin:0,marginLeft:ml,marginRight:mr,background:"#ffffff",lineColor:"#000000",flat:!digits});return c};
  const edges=c=>{const x=c.getContext("2d"),W=c.width,d=x.getImageData(0,0,W,Math.min(c.height,8)).data;let a=W,b=-1;
    for(let y=0;y<Math.min(c.height,8);y++)for(let i=0;i<W;i++)if(d[(y*W+i)*4]<128){if(i<a)a=i;if(i>b)b=i}return [a,W-1-b]};
  for(let m=maxM||4;m>=1;m--){let c;try{c=mk(m,0,0);const [l,r]=edges(c);/* लाइब्रेरी अंकों के लिए जो जगह खुद छोड़ती है, उसे गिनकर बाकी जोड़ो */
      const ml=Math.max(0,qL*m-l),mr=Math.max(0,qR*m-r);if(ml||mr)c=mk(m,ml,mr)}catch(e){return null}
    if(c.width<=maxW||m===1)return {c,m,fmt}}
  return null};
function qrMatrix(text){if(!window.QRCode||!text)return null;
  try{const d=document.createElement("div");const q=new QRCode(d,{text,width:64,height:64,correctLevel:QRCode.CorrectLevel.M});const m=q&&q._oQRCode;if(!m)return null;
    return {n:m.getModuleCount(),dark:(r,c)=>m.isDark(r,c)}}catch(e){return null}}

/* ================= लेबल बनाना (थर्मल: सिर्फ़ काला-सफ़ेद, 8 डॉट = 1 mm) ================= */
SL.draw=function(d,cfg,sk){
  cfg=cfg||SL.cfg();sk=sk&&SZ()[sk]?sk:sizeKey();const [wmm,hmm]=SZ()[sk];
  const st=cfg.style,sh=cfg.show,frame=st==="frame";
  const W=wmm*8,H=hmm*8,U=Math.min(H/200,W/400*1.25);
  const PX=frame?28:24,PT=frame?26:16,PB=frame?22:13;/* 3 mm बाएँ-दाएँ, 2 mm ऊपर — कुछ भी किनारे से न कटे */
  const cv=document.createElement("canvas");cv.width=W;cv.height=H;const x=cv.getContext("2d");
  x.fillStyle="#fff";x.fillRect(0,0,W,H);x.fillStyle="#000";x.textBaseline="middle";
  const shop=sh.shop&&cfg.shop?SE.nm177(cfg.shop).trim():"",brand=sh.brand&&d.brand?d.brand:"",extra=sh.extra&&cfg.extra?String(cfg.extra).trim():"";
  const name=sh.name&&d.name?(sh.caps?d.name.toLocaleUpperCase("en-IN"):d.name):"";
  const meta=[sh.rack&&d.rack&&"रैक "+d.rack,sh.size&&d.size,sh.code&&d.code&&"#"+d.code].filter(Boolean).join("  ·  ");
  const price=sh.price&&d.price>0?"₹"+fmtP(d.price):"",mrp=d.offer&&d.pmrp>0?d.offer+" · पैक MRP ₹"+fmtP(d.pmrp)+" (2 पीस)":(sh.mrp||d.mrpOn)&&d.mrp>d.price?"MRP ₹"+fmtP(d.mrp):"";/* 🎁 Buy 1 Get 1: सिंगल पीस का भाव, पैक MRP दो पीस का */
  const dates=[sh.mfg&&d.mfg?"पैक: "+sd(d.mfg):"",sh.exp&&d.exp?"एक्सपायरी: "+sd(d.exp):""].filter(Boolean).join("    ");
  const X0=PX;let X1=W-PX;
  const fitF=(t,px,maxW,w)=>{let s=Math.max(9,Math.round(px));for(;s>9;s--){x.font=`${w} ${s}px ${F}`;if(x.measureText(t).width<=maxW)break}x.font=`${w} ${s}px ${F}`;return s};
  const txt=(t,yc,px,w,a,b,al)=>{const s=fitF(t,px,b-a,w),tw=x.measureText(t).width,tx=al==="l"?a:al==="r"?b-tw:(a+b-tw)/2;x.fillText(t,Math.round(tx),Math.round(yc));return {s,tw,tx}};
  const strike=(r,yc)=>x.fillRect(Math.round(r.tx),Math.round(yc),Math.round(r.tw),Math.max(2,Math.round(r.s/11)));
  const rr=(a,b,w,h,r)=>{r=Math.min(r,h/2,w/2);x.beginPath();x.moveTo(a+r,b);x.arcTo(a+w,b,a+w,b+h,r);x.arcTo(a+w,b+h,a,b+h,r);x.arcTo(a,b+h,a,b,r);x.arcTo(a,b,a+w,b,r);x.closePath()};
  const two=(t,px,w,maxW)=>{x.font=`${w} ${Math.round(px)}px ${F}`;if(x.measureText(t).width<=maxW*1.15||!/\s/.test(t))return [t];
    const ws=t.split(/\s+/);let best=null;for(let i=1;i<ws.length;i++){const a=ws.slice(0,i).join(" "),b=ws.slice(i).join(" ");const m=Math.max(x.measureText(a).width,x.measureText(b).width);if(!best||m<best.m)best={a,b,m}}return [best.a,best.b]};
  /* --- पंक्तियाँ: {h, draw(y,h)} — जगह कम हो तो सब एक साथ छोटी होती हैं, बारकोड को हमेशा पूरी जगह --- */
  const R={
    text:(t,px,w,al,o)=>({h:px,draw(y,h){const yc=y+h/2,r=txt(t,yc,h*.96,w,X0,X1,al||"c");if(o&&o.strike)strike(r,yc)}}),
    rule:()=>({h:Math.max(3,Math.round(4*U)),fixed:1,draw(y,h){x.fillRect(X0,Math.round(y+h/2-1),X1-X0,2)}}),
    name:(px,al)=>{const L=two(name,px,800,X1-X0);return {h:L.length>1?px*1.62:px,draw(y,h){const lh=h/L.length;L.forEach((l,i)=>txt(l,y+lh*(i+.5),L.length>1?lh*1.02:lh*.97,800,X0,X1,al||"c"))}}},
    price:(px,al)=>({h:px,draw(y,h){const yc=y+h/2;let s=Math.round(h*.98);const ms=()=>Math.round(s*.46);
      const wid=()=>{x.font=`800 ${s}px ${F}`;let w=x.measureText(price).width;if(mrp){x.font=`700 ${ms()}px ${F}`;w+=x.measureText(mrp).width+s*.35}return w};
      while(s>10&&wid()>X1-X0)s--;const tw=wid();let a=al==="l"?X0:al==="r"?X1-tw:(X0+X1-tw)/2;
      if(mrp){x.font=`700 ${ms()}px ${F}`;const mw=x.measureText(mrp).width,my=yc+s*.12;x.fillText(mrp,Math.round(a),Math.round(my));x.fillRect(Math.round(a),Math.round(my),Math.round(mw),Math.max(2,Math.round(ms()/10)));a+=mw+s*.35}
      x.font=`800 ${s}px ${F}`;x.fillText(price,Math.round(a),Math.round(yc))}}),
    split:(a,b,px,wa,wb,o)=>({h:px,draw(y,h){const yc=y+h/2;let bw=0;
      if(b){const s=fitF(b,h*.97,(X1-X0)*.5,wb);bw=x.measureText(b).width;const bx=X1-bw;x.fillText(b,Math.round(bx),Math.round(yc));if(o&&o.strikeB)strike({tx:bx,tw:bw,s},yc)}
      if(a)txt(a,yc,(o&&o.ha?o.ha:1)*h*.97,wa,X0,X1-bw-(b?Math.round(10*U):0),"l")}}),
    band:(t,px)=>({h:px,draw(y,h){x.save();rr(X0-6,y,X1-X0+12,h,Math.round(h*.3));x.fill();x.fillStyle="#fff";txt(t,y+h/2,h*.72,800,X0+6,X1-6,"c");x.restore()}}),
    tag:(px)=>({h:px,draw(y,h){let cx=X0;
      if(price){let s=Math.round(h*(mrp?.5:.6));x.font=`800 ${s}px ${F}`;while(s>10&&x.measureText(price).width>(X1-X0)*.4){s--;x.font=`800 ${s}px ${F}`}
        const pw=x.measureText(price).width,bw=Math.round(pw+s*.55);x.save();rr(X0,y,bw,h,Math.round(h*.2));x.fill();x.fillStyle="#fff";
        x.fillText(price,Math.round(X0+(bw-pw)/2),Math.round(y+(mrp?h*.4:h/2)));
        if(mrp){const r=txt(mrp,y+h*.8,h*.22,700,X0+4,X0+bw-4,"c");x.fillRect(Math.round(r.tx),Math.round(y+h*.8),Math.round(r.tw),2)}x.restore();cx=X0+bw+Math.round(10*U)}
      const col=[];if(brand)col.push({t:[brand],p:.22,w:600});if(name){const L=two(name,h*.36,800,X1-cx);col.push({t:L,p:L.length>1?.6:.42,w:800})}if(meta)col.push({t:[meta],p:.22,w:700});
      const tot=col.reduce((a,c)=>a+c.p,0)||1;let yy=y;col.forEach(c=>{const ch=h*c.p/tot,lh=ch/c.t.length;c.t.forEach((l,i)=>txt(l,yy+lh*(i+.5),Math.min(lh*.98,h*(col.length===1&&c.t.length===1?.5:.4)),c.w,cx,X1,"l"));yy+=ch})}}),
  };
  /* ⭐ व्यवस्थित (24-11-2026, विक्रम जी: "बारकोड थोड़ा छोटा, नाम बढ़िया, भाव अच्छा लिखा, हर चीज़ व्यवस्थित, फिर पधारें वाली लाइन भी"):
     ऊपर दुकान | काली पट्टी में रैक · बीच में बाएँ सामान का नाम (2 लाइन तक) + दाएँ काले डिब्बे में बड़ा ₹ भाव (MRP कटा हुआ ऊपर) ·
     नीचे बारकोड — चौड़ाई वही (मॉड्यूल 3 डॉट: पतला करने पर गन/कैमरा अटकते हैं, OpenCV जाँच में 2 डॉट धुंधले में नहीं पढ़ा गया),
     पर ऊँचाई आधी (~7.5 mm, पहले ~15 mm) · सबसे नीचे तारीखें / "धन्यवाद · फिर पधारें"। */
  if(st==="pro"){
    const G=Math.max(3,Math.round(4*U)),avail=H-PT-PB;
    const rackT=sh.rack&&d.rack?"रैक "+d.rack:"",codeT=sh.code&&d.code?"#"+d.code:"",hdrR=rackT||codeT;
    const offer=d.offer&&d.pmrp>0,mrpT=!offer&&(sh.mrp||d.mrpOn)&&d.mrp>d.price&&price?"MRP ₹"+fmtP(d.mrp):"";
    const subR=[offer?d.offer+" · पैक MRP ₹"+fmtP(d.pmrp)+" (2 पीस)":"",brand,sh.size&&d.size].filter(Boolean).join(" · ");
    const hasSub=!!(mrpT||subR);
    /* नीचे की लाइन: तारीखें + धन्यवाद — जगह हो तो एक ही लाइन में */
    let foot=[dates,extra].filter(Boolean);
    if(foot.length>1){x.font=`700 ${Math.round(14*U)}px ${F}`;if(x.measureText(foot.join("   ·   ")).width<=X1-X0)foot=[foot.join("   ·   ")]}
    const digPx=sh.digits?Math.max(13,Math.round(16*U)):0,digH=digPx?digPx+Math.max(1,Math.round(digPx*.1)):0;
    let hdrH=(shop||hdrR)?Math.round(22*U):0;const ruleH=hdrH?2:0;let footH=foot.length?Math.round(16*U):0;
    const bT=Math.min(Math.round(44*U),76),bMax=Math.min(Math.round(56*U),88),bMin=Math.min(Math.max(40,Math.round(40*U)),56);
    const hasMid=!!(name||price);
    /* भाव का डिब्बा पहले नापो (नाम को बाकी चौड़ाई) */
    const pW=s0=>{x.font=`800 ${s0}px ${F}`;return Math.round(x.measureText(price).width+s0*.5)};
    const nW0=X1-X0-(price?Math.min((X1-X0)*.45,pW(Math.round(36*U)))+Math.round(8*U):0);
    /* नाम: एक लाइन में ठीक-ठाक बड़ा (≥27) आए तो एक लाइन, नहीं तो 2 लाइन */
    const lines=w=>{if(!name)return [];let s1=Math.round(36*U);x.font=`800 ${s1}px ${F}`;while(s1>12&&x.measureText(name).width>w){s1--;x.font=`800 ${s1}px ${F}`}
      return s1>=Math.round(27*U)||!/\s/.test(name)?[name]:two(name,Math.round(30*U),800,w)};
    const L=lines(nW0);
    const subH0=hasSub?Math.round(19*U):0;
    let midH=hasMid?Math.round((L.length>1?46:34)*U)+subH0:0;const midMax=hasMid?Math.round((L.length>1?56:44)*U)+subH0:0;
    let barH=bT;const blocks=[hdrH,hasMid,d.bc,foot.length].filter(Boolean).length;
    const need=()=>hdrH+ruleH+midH+(d.bc?barH+digH:0)+footH*foot.length+G*Math.max(0,blocks-1);
    /* जगह कम: पहले बार (कम से कम ~5.5 mm), फिर लिखाई थोड़ी छोटी */
    if(need()>avail&&d.bc)barH=Math.max(bMin,barH-(need()-avail));
    if(need()>avail){/* रैक वाली ऊपर की पट्टी छोटी नहीं होती (सामान कहाँ रखा है — साफ़ दिखे) */const fixed=(d.bc?barH+digH:0)+ruleH+hdrH+G*Math.max(0,blocks-1),fl=midH+footH*foot.length,f=Math.max(.5,(avail-fixed)/Math.max(1,fl));
      midH=Math.round(midH*f);footH=Math.max(Math.round(12*U),Math.round(footH*f))}
    /* जगह बची: पहले नाम/भाव बड़ा, फिर बार थोड़ी (ज़्यादा से ज़्यादा ~7 mm) — बाकी खाली जगह हिस्सों के बीच बराबर */
    if(need()<avail&&hasMid)midH=Math.min(midMax,midH+(avail-need()));
    if(need()<avail&&d.bc)barH=Math.min(bMax,barH+(avail-need()));
    const spare=Math.max(0,avail-need()),gx=blocks>1?Math.min(Math.round(8*U),Math.floor(spare/(blocks+1))):0;
    let y=PT+Math.round((spare-gx*Math.max(0,blocks-1))/2);
    /* 1) ऊपर: दुकान का नाम (बाएँ) + रैक/कोड (दाएँ, काली पट्टी) */
    if(hdrH){const yc=y+hdrH/2;let lx=X0,rx=X1;
      /* 📍 रैक — सबसे पहले, काली पट्टी में मोटा (सामान कहाँ रखा है, तुरंत दिखे) */
      if(rackT){fitF(rackT,Math.round(hdrH*.92),(X1-X0)*.5,800);const tw=x.measureText(rackT).width,pw=Math.round(tw+hdrH*.8);
        x.save();rr(X0,y,pw,hdrH,Math.round(hdrH*.3));x.fill();x.fillStyle="#fff";x.fillText(rackT,Math.round(X0+(pw-tw)/2),Math.round(yc+hdrH*.05));x.restore();lx=X0+pw+Math.round(8*U)}
      if(codeT){const r=txt(codeT,yc+hdrH*.05,hdrH*.86,800,lx,X1,"r");rx=Math.round(r.tx)-Math.round(8*U)}
      if(shop)txt(shop,yc+hdrH*.04,hdrH*.85,700,lx,rx,rackT?"c":"l");
      y+=hdrH+1;x.fillRect(X0,y,X1-X0,ruleH);y+=ruleH+G+gx}
    /* 2) बीच: बाएँ नाम (+ MRP/कंपनी/मात्रा की छोटी लाइन), दाएँ काले डिब्बे में बड़ा भाव */
    let midEnd=y;
    if(hasMid){let ax=X0,bx=X1;const subH=hasSub?Math.round(Math.min(19*U,midH*.36)):0,nh=midH-subH;
      /* QR (चालू हो तो): सबसे दाएँ, पूरे डॉट — भाव का डिब्बा उसके बाएँ */
      if(sh.qr&&d.bc){const M=qrMatrix(d.bc),ms=M?Math.floor(midH/(M.n+2)):0;if(M&&ms>=2){const qs=ms*M.n,qx=X1-qs,qy=y+Math.round((midH-qs)/2);
        for(let r=0;r<M.n;r++)for(let c=0;c<M.n;c++)if(M.dark(r,c))x.fillRect(qx+c*ms,qy+r*ms,ms,ms);cv._qr=1;bx=qx-ms-Math.round(6*U)}}
      if(price){const ph=Math.min(midH,Math.round(64*U));let s=Math.round(ph*.8);const maxW=name?(bx-ax)*.42:(bx-ax)*.8;
        while(s>12&&pW(s)>maxW)s--;const pw=pW(s);
        const px0=name?bx-pw:Math.round((ax+bx-pw)/2),py0=y+Math.round((midH-ph)/2);
        x.save();rr(px0,py0,pw,ph,Math.round(Math.min(ph,pw)*.18));x.fill();x.fillStyle="#fff";x.font=`800 ${s}px ${F}`;
        const tw=x.measureText(price).width;x.fillText(price,Math.round(px0+(pw-tw)/2),Math.round(py0+ph/2+s*.05));x.restore();
        bx=name?px0-Math.round(9*U):bx}
      if(name){const L2=lines(bx-ax),lh=nh/L2.length,p0=L2.length>1?Math.min(lh*1.02,Math.round(30*U)):Math.min(lh*.9,Math.round(36*U));
        let sC=Math.round(p0);L2.forEach(l=>{sC=Math.min(sC,fitF(l,p0,bx-ax,800))});/* दोनों लाइन एक ही साइज़ में */
        L2.forEach((l,i)=>txt(l,y+lh*(i+.5)+lh*.04,sC,800,ax,bx,"l"))}
      if(hasSub){const yc=y+nh+subH/2;let sx=ax;
        if(mrpT){const r=txt(mrpT,yc,subH*.95,700,ax,bx,"l");x.fillRect(Math.round(r.tx),Math.round(yc),Math.round(r.tw),Math.max(2,Math.round(r.s/9)));sx=ax+r.tw+Math.round(10*U)}
        if(subR&&bx-sx>40)txt(subR,yc,subH*.9,700,sx,bx,"l")}
      midEnd=y+midH;y=midEnd+G+gx}
    cv._top=midEnd;
    /* 3) बारकोड: बीच में, कभी स्केल नहीं (बार धारदार); ऊँचाई कम */
    const fy=H-PB-footH*foot.length;
    if(d.bc){const bm=SL.barCanvas(d.bc,W-2*PX,barH,digPx>0,digPx,3);
      if(bm){x.imageSmoothingEnabled=false;const bx2=Math.round((W-bm.c.width)/2),by=Math.max(midEnd+2,fy-(foot.length?G+Math.round(gx/2):0)-bm.c.height);x.drawImage(bm.c,bx2,by);cv._bc={x:bx2,y:by,w:bm.c.width,h:bm.c.height,m:bm.m,fmt:bm.fmt}}
      else{x.font=`700 ${Math.round(14*U)}px ${F}`;x.fillText(d.bc,X0,Math.round(fy-barH/2))}}
    /* 4) सबसे नीचे: तारीखें / "धन्यवाद · फिर पधारें" */
    foot.forEach((t,i)=>txt(t,fy+footH*(i+.5),footH*.92,i===foot.length-1&&extra?700:700,X0,X1,"c"));
    return cv;
  }
  const rows=[];
  if(st==="band"){
    if(shop)rows.push(R.band(shop,24*U));if(brand)rows.push(R.text(brand,13*U,600,"l"));
    let mrpDone=false;
    if(name&&price){x.font=`800 ${Math.round(30*U)}px ${F}`;if(x.measureText(name).width<(X1-X0)*.8)rows.push(R.split(name,price,30*U,800,800));else{rows.push(R.name(28*U,"l"));rows.push(R.price(28*U,"r"));mrpDone=true}}
    else if(name)rows.push(R.name(30*U,"l"));else if(price){rows.push(R.price(30*U,"r"));mrpDone=true}
    if(meta||(mrp&&!mrpDone))rows.push(R.split(meta,mrpDone?"":mrp,14*U,700,700,{strikeB:1}));
  }else if(st==="tag"){
    if(shop){rows.push(R.text(shop,15*U,700,"l"));rows.push(R.rule())}
    if(name||price||brand||meta)rows.push(R.tag((brand||meta?50:44)*U));
  }else if(st==="minimal"){
    if(shop)rows.push(R.text(shop,13*U,600,"c"));
    if(name||price)rows.push(R.split(name,price,26*U,800,800));
    if(brand||meta||mrp)rows.push(R.split([brand,meta].filter(Boolean).join("  ·  "),mrp,13*U,700,700,{strikeB:1}));
  }else if(st==="bigprice"){
    if(shop)rows.push(R.text(shop,14*U,700,"c"));if(brand)rows.push(R.text(brand,12*U,600,"c"));
    if(name)rows.push(R.name(21*U,"c"));if(meta)rows.push(R.text(meta,13*U,700,"c"));if(price)rows.push(R.price(50*U,"c"));
  }else{/* classic / frame */
    if(shop){rows.push(R.text(frame?"✦ "+shop+" ✦":shop,(frame?16:17)*U,700,"c"));if(!frame)rows.push(R.rule())}
    if(brand)rows.push(R.text(brand,13*U,600,"c"));if(name)rows.push(R.name(30*U,"c"));if(meta)rows.push(R.text(meta,14*U,700,"c"));
    if(price)rows.push(R.price(30*U,"c"));
  }
  if(dates)rows.push(R.text(dates,14*U,700,"c"));if(extra)rows.push(R.text(extra,13*U,600,"c"));
  /* --- जगह बाँटो --- */
  const avail=H-PT-PB;let gap=Math.max(2,Math.round(3*U));
  const digPx=sh.digits?Math.max(15,Math.round(19*U)):0,digH=digPx?digPx+Math.max(1,Math.round(digPx*.1)):0;
  const barMin=Math.max(40,Math.round(54*U)),barMax=Math.round(118*U);
  const want=rows.reduce((a,r)=>a+r.h,0)+gap*rows.length;
  /* बहुत कुछ चालू हो तो: पहले लिखाई छोटी (कम से कम ~1.3 mm), फिर ही बार थोड़ी छोटी (कम से कम 5 mm) — कुछ भी एक-दूसरे पर न चढ़े */
  const fixedH=rows.filter(r=>r.fixed).reduce((a,r)=>a+r.h,0)+gap*rows.length,flex=Math.max(1,want-fixedH);
  const barFloor=Math.max(40,Math.round(40*U));
  let f=Math.min(1,(avail-(d.bc?barMin+digH+2:0)-fixedH)/flex);
  if(f<.5){gap=1;const fx=rows.filter(r=>r.fixed).reduce((a,r)=>a+r.h,0)+gap*rows.length;f=Math.max(.3,(avail-(d.bc?barFloor+digH+2:0)-fx)/flex)}
  f=Math.min(1,f);
  rows.forEach(r=>{if(!r.fixed)r.h=Math.max(10,Math.round(r.h*f))});
  let used=rows.reduce((a,r)=>a+r.h,0)+gap*rows.length;
  const bcBlock=d.bc?Math.max(Math.min(barFloor+digH,avail-used),30+digH,Math.min(barMax+digH,avail-used)):0;
  const topH=avail-bcBlock;
  /* 24-11: बारकोड की कम से कम जगह के बाद लिखाई न समाए तो और छोटी (पहले "नीचे की लाइन" बारकोड पर चढ़ जाती थी — प्राइस टैग) */
  if(used>topH-2&&rows.length){const fl=rows.filter(r=>!r.fixed),fs=fl.reduce((a,r)=>a+r.h,0),k=Math.max(.35,(topH-2-(used-fs))/Math.max(1,fs));
    fl.forEach(r=>{r.h=Math.max(8,Math.floor(r.h*k))});used=rows.reduce((a,r)=>a+r.h,0)+gap*rows.length;if(used>topH-2){gap=1;used=rows.reduce((a,r)=>a+r.h,0)+rows.length}}
  /* --- QR (चालू हो तो): ऊपर दाएँ, पूरे डॉट --- */
  let qrDrawn=0;
  if(sh.qr&&d.bc&&topH>40){const M=qrMatrix(d.bc);if(M){const side=Math.min(topH-4,Math.round((W-2*PX)*.3));const ms=Math.floor(side/(M.n+2));
    if(ms>=2){const qs=ms*M.n,qx=X1-qs-ms,qy=PT+Math.round((topH-qs)/2);X1=qx-Math.round(8*U);
      for(let r=0;r<M.n;r++)for(let c=0;c<M.n;c++)if(M.dark(r,c))x.fillRect(qx+c*ms,qy+r*ms,ms,ms);qrDrawn=1}}}
  /* --- ऊपर की लिखाई --- */
  const spare=Math.max(0,topH-used),sp=rows.length?Math.min(spare/(rows.length+1),12*U):0;
  let y=PT+sp+(rows.length?Math.max(0,spare-sp*(rows.length+1))/2:0);
  /* बड़ी लिखाई में हिंदी की मात्रा/शिरोरेखा अक्षर-डिब्बे से ऊपर निकलती है — पहली पंक्ति को उतना नीचे रखो (बड़े लेबल पर ऊपर से न कटे) */
  if(rows.length)y=Math.max(y,PT+Math.min(Math.round(rows[0].h*.16),Math.max(0,topH-used)));
  let topEnd=PT;rows.forEach(r=>{r.draw(Math.round(y),r.h);topEnd=Math.round(y+r.h);y+=r.h+gap+sp});cv._top=topEnd;
  /* --- बारकोड: बीच में, नीचे, कभी स्केल नहीं (बार साफ़-धारदार) --- */
  if(d.bc){const bm=SL.barCanvas(d.bc,W-2*PX,bcBlock-digH,digPx>0,digPx,4);
    if(bm){x.imageSmoothingEnabled=false;const bx=Math.round((W-bm.c.width)/2),by=H-PB-bm.c.height;x.drawImage(bm.c,bx,by);cv._bc={x:bx,y:by,w:bm.c.width,h:bm.c.height,m:bm.m,fmt:bm.fmt}}
    else{x.font=`700 ${Math.round(14*U)}px ${F}`;x.fillText(d.bc,X0,H-PB-bcBlock/2)}}
  if(frame){x.lineWidth=3;rr(17,16,W-34,H-32,Math.round(14*U));x.stroke()}/* फ्रेम 2 mm अंदर, पतली पक्की लाइन */
  cv._qr=qrDrawn;return cv;
};
/* 🍬 06-12 (विक्रम जी: "काजू कतली का बारकोड वाला लेबल क्यों छपा? वादा मिठाई-टैग का था"): खुली (किलो वाली) मिठाई = हमेशा ट्रे-टैग (SMT.draw, बिना बारकोड) — लेबल टैब, बिलिंग का बारकोड-मोड, ट्रे, सब जगह */
const isTag=it=>!!(window.SMT&&SMT.auto&&SMT.auto(it));SL.isTag=isTag;
/* 🔹📦 16-12 "दो भाव" लेबल (विक्रम जी: खुला पीस ₹10 · पूरा पैकेट ₹100 — एक ही लेबल पर दोनों भाव):
   पीस-सामान का कोई पैकेट (packOf+perPack) हो, या यह खुद पैकेट हो — तो ऊपर नाम (CAPITAL) + हिंदी,
   बीच में दो डिब्बे [खुला पीस ₹] (रेखा वाला) [पूरा पैकेट ₹] (बड़ा, काला), नीचे इसी सामान का बारकोड + 4 अंक कोड */
SL.pairOf=function(it){try{if(!it||it.active===false||isTag(it))return null;const ok=(pc,pk)=>pc&&pk&&pc.id!==pk.id&&+pc.sale>0&&+pk.sale>0&&+pk.perPack>0;
  if(it.packOf){const pc=item(it.packOf);return ok(pc,it)?{pc,pk:it,n:+it.perPack,me:"pk"}:null}
  const pk=(S.items||[]).filter(p=>p&&p.active!==false&&p.packOf===it.id&&+p.perPack>0).sort((a,b)=>(+a.perPack||0)-(+b.perPack||0))[0];
  return ok(it,pk)?{pc:it,pk,n:+pk.perPack,me:"pc"}:null}catch(e){return null}};
SL.drawPair=function(d,P,cfg,sk){
  sk=sk&&SZ()[sk]?sk:sizeKey();const [wmm,hmm]=SZ()[sk],W=wmm*8,H=hmm*8,U=Math.min(H/200,W/400*1.25);
  const PX=Math.round(20*U),PT=Math.round(12*U),PB=Math.round(10*U),X0=PX,X1=W-PX,G=Math.max(3,Math.round(4*U));
  const cv=document.createElement("canvas");cv.width=W;cv.height=H;const x=cv.getContext("2d");
  x.fillStyle="#fff";x.fillRect(0,0,W,H);x.fillStyle="#000";x.textBaseline="middle";
  const fit=(t,px,maxW,w)=>{let s=Math.max(9,Math.round(px));for(;s>9;s--){x.font=`${w} ${s}px ${F}`;if(x.measureText(t).width<=maxW)break}x.font=`${w} ${s}px ${F}`;return s};
  const put=(t,yc,px,w,a,b)=>{fit(t,px,b-a,w);const tw=x.measureText(t).width;x.fillText(t,Math.round((a+b-tw)/2),Math.round(yc))};
  const rr=(a,b,w,h,r)=>{r=Math.min(r,h/2,w/2);x.beginPath();x.moveTo(a+r,b);x.arcTo(a+w,b,a+w,b+h,r);x.arcTo(a+w,b+h,a,b+h,r);x.arcTo(a,b+h,a,b,r);x.arcTo(a,b,a+w,b,r);x.closePath()};
  const me=P.me==="pk"?P.pk:P.pc,base=P.pc,nm=SE.capNm(String(base.short||base.name||"").replace(/\s*\(?\s*\d+\s*(pc|pcs|पीस)\s*\)?\s*$/i,"").trim()).toLocaleUpperCase("en-IN");
  const hi=String(base.hi||"").replace(/\s*\((खुला पीस|पूरा पैकेट)\)\s*/g,"").trim(),sub=[hi,d.code?"#"+d.code:""].filter(Boolean).join("  ·  ");
  const digPx=Math.max(13,Math.round(16*U)),digH=digPx+Math.max(1,Math.round(digPx*.1));
  const nH=Math.round(26*U),sH=sub?Math.round(17*U):0,bxH=Math.round(62*U),avail=H-PT-PB;
  const bcH=Math.max(30+digH,avail-nH-sH-bxH-G*3);
  let y=PT;put(nm,y+nH/2,nH,800,X0,X1);y+=nH+(sH?G*.5:G);
  if(sH){put(sub,y+sH/2,sH,700,X0,X1);y+=sH+G}
  /* दो डिब्बे: बायाँ खुला पीस (रेखा), दायाँ पूरा पैकेट (काला, ~55% चौड़ा) */
  const gap=Math.round(8*U),lw=Math.round((X1-X0-gap)*.45),rx=X0+lw+gap,rw=X1-rx,bh=Math.min(bxH,avail-(y-PT)-bcH-G);
  x.lineWidth=Math.max(3,Math.round(3*U));rr(X0+1,y+1,lw-2,bh-2,Math.round(10*U));x.stroke();
  put("खुला पीस",y+bh*.25,bh*.26,700,X0+6,X0+lw-6);put("₹"+fmtP(+P.pc.sale),y+bh*.66,bh*.52,800,X0+6,X0+lw-6);
  x.save();rr(rx,y,rw,bh,Math.round(10*U));x.fill();x.fillStyle="#fff";
  put("पूरा पैकेट · "+P.n+" पीस",y+bh*.25,bh*.26,700,rx+6,X1-6);put("₹"+fmtP(+P.pk.sale),y+bh*.66,bh*.6,800,rx+6,X1-6);x.restore();
  y+=bh+G;cv._top=Math.round(y);
  const bc=d.bc||"";if(bc){const bm=SL.barCanvas(bc,W-2*PX,Math.max(16,H-PB-y-digH),true,digPx,4);
    if(bm){x.imageSmoothingEnabled=false;const bx=Math.round((W-bm.c.width)/2),by=H-PB-bm.c.height;x.drawImage(bm.c,bx,by);cv._bc={x:bx,y:by,w:bm.c.width,h:bm.c.height,m:bm.m,fmt:bm.fmt}}
    else{x.font=`700 ${Math.round(14*U)}px ${F}`;x.fillText(bc,X0,H-PB-digH)}}
  cv._pair=P.me;return cv};
/* ⛔ 18-12 (विक्रम जी: "किसी भी बारकोड पर खुले वाली / एक पीस की रेट बंद — केवल पैकेट की रेट; लोग कंफ्यूज होते हैं"):
   जोड़ी (पीस + पैकेट) वाले सामान का लेबल = सिर्फ़ पैकेट का सादा लेबल (पैकेट का नाम, भाव, बारकोड) — पीस वाले पर भी।
   "दो भाव" (SL.drawPair) कोड रखा है, बस इस्तेमाल नहीं; वापस चाहिए तो SL.PAIR2=true */
SL.PAIR2=false;
SL.labelFor=(it,o,cfg,sk)=>{const P=SL.pairOf(it);if(!P)return SL.draw(SL.dataOf(it,o),cfg,sk);
  if(SL.PAIR2)return SL.drawPair(SL.dataOf(it,o),P,cfg,sk);
  const cv=SL.draw(SL.dataOf(P.pk,o),cfg,sk);cv._pair="pk1";return cv};
SL.canvasFor=(it,o,cfg,sk)=>isTag(it)?SMT.draw(it,null,sk):SL.labelFor(it,o,cfg,sk);
/* दिखाने के लिए नमूना सामान */
SL.sample=function(){const q=Q.map(r=>item(r.id)).find(Boolean);if(q)return q;
  const k=(S.items||[]).find(i=>i.active!==false&&!i.virtual&&+i.sale>0&&String(i.barcode||"").trim());
  return k||{id:"_demo",name:"Nihar Badam Amla 240ml",short:"Nihar Badam Amla 240ml",size:"240ml",brand:"Marico",sale:72,mrp:80,code:"1001",barcode:"2000000100104",exp:""}};

/* ================= छापने की लिस्ट (हर फोन की अपनी) ================= */
let Q=[];try{Q=JSON.parse(LSl.get("se_lq")||"[]").filter(r=>r&&r.id)}catch(e){Q=[]}
const saveQ=()=>LSl.set("se_lq",JSON.stringify(Q));
const V={q:"",prev:"",flash:"",cam:false,done:0,dup:null,last:null};
/* 🖨️ कौन-सा सामान पहले छप चुका (दोहरी छपाई = फालतू खर्च) — इस फ़ोन का हिसाब (sl_done) + बारकोड-पहरा का साझा हिसाब (SBC.prOf) */
let LD={};try{LD=JSON.parse(LSl.get("sl_done")||"{}")||{}}catch(e){LD={}}
SL.doneOf=function(it){if(!it)return null;const a=LD[it.id]||null,b=window.SBC&&SBC.prOf?SBC.prOf(it):null;return !a?b:!b?a:((b.ts||0)>(a.ts||0)?b:a)};
SL.markDone=async function(rows){const ts=Date.now();rows.forEach(r=>{const n=Math.round(+r.n)||0;if(n>0)LD[r.id]={ts,n}});LSl.set("sl_done",JSON.stringify(LD));
  if(window.SBC&&SBC.setPr&&SBC.todo)for(const r of rows){const it=item(r.id);if(it&&SBC.todo(it)&&!(SBC.prOf&&SBC.prOf(it)))await SBC.setPr(r.id,Math.round(+r.n)||0)}};
SL.undone=function(id){delete LD[id];LSl.set("sl_done",JSON.stringify(LD))};
const dd=ts=>{const d=new Date(ts||0);return String(d.getDate()).padStart(2,"0")+"-"+String(d.getMonth()+1).padStart(2,"0")};
const doneTag=it=>{const x=SL.doneOf(it);return x?`<em class="sl-pr">🖨️ छप चुका ${dd(x.ts)}${x.n?" · "+x.n:""}</em>`:""};
SL.list=()=>Q;
SL.count=()=>Q.reduce((a,r)=>a+(Math.max(0,Math.round(+r.n)||0)),0);
SL.add=function(id,n,o){n=Math.max(1,Math.min(500,Math.round(+n||1)));const i=Q.findIndex(x=>x.id===id);let r;
  if(i>=0){r=Q.splice(i,1)[0];r.n=Math.min(500,(Math.round(+r.n)||0)+n)}else r={id,n,...(o||{})};
  Q.unshift(r);V.prev=id;V.flash=id;V.done=0;V.last=null;saveQ();try{TV.cf=0}catch(e){}
  const x=SL.doneOf(item(id));if(x&&i<0)toast("⚠ इसके लेबल "+dd(x.ts)+" को छप चुके"+(x.n?" ("+x.n+")":"")+" — दोबारा चाहिए तभी छापें");
  return r.n};
SL.clear=()=>{Q=[];V.prev="";V.done=0;saveQ()};

/* ================= छापना ================= */
let _slRunB=0;
SL.print=async function(rows){if(_slRunB){toast("⏳ लेबल छप रहे हैं… पूरा होने दें");return 0}_slRunB=1;try{return await _slRun(rows)}finally{_slRunB=0}};
const _slRun=async function(rows){
  rows=(rows||Q).map(r=>({...r,it:item(r.id),n:Math.max(0,Math.round(+r.n)||0)})).filter(r=>r.it&&r.n>0);
  if(!rows.length){toast("पहले लिस्ट में सामान जोड़ें");return 0}
  /* 09-12: बारकोड नहीं = मना नहीं, कोड वाला टैग छपे (विक्रम जी: "जिसमें स्कैनर नहीं उसमें कोड आ जाएगा") */
  rows.forEach(r=>{r.tg=isTag(r.it)||(!!window.SMT&&!SL.dataOf(r.it,r).bc)});
  const noBc=rows.find(r=>!r.tg&&!SL.dataOf(r.it,r).bc);
  if(noBc){toast("⚠ "+noBc.it.name+" का बारकोड नहीं है — सेटिंग में बारकोड डालें या विक्रम जी एक बार ऐप खोलें");return 0}
  const total=rows.reduce((a,r)=>a+r.n,0);if(total>600){toast("एक बार में 600 लेबल तक — संख्या कम करें");return 0}
  try{if(rows.some(r=>r.tg)&&window.SMT)await new Promise(ok=>SMT.fontsThen(ok));if(document.fonts&&document.fonts.ready)await document.fonts.ready}catch(e){}
  const sk=sizeKey(),[w,h]=SZ()[sk],cfg=SL.cfg(),how=LSl.get("se_lout")||"label";
  const jobs=rows.map(r=>({r,cv:r.tg?SMT.draw(r.it,null,sk):SL.labelFor(r.it,r,cfg,sk)}));
  try{
    if(how==="a4"||!SE.canDirect("label")){const imgs=[];jobs.forEach(j=>{const u=j.cv.toDataURL("image/png");for(let i=0;i<j.r.n;i++)imgs.push(u)});
      /* 24-11: image-rendering:pixelated — A4/लेज़र पर बड़ा करते समय बार धुंधली-धूसर न हों (Canva बारकोड ऐप वाली "रेज़ोल्यूशन" बात), किनारे धारदार */
      if(how==="a4")await SE.printA4("बारकोड स्टिकर · "+total+" लेबल",`<style>.lg{display:flex;flex-wrap:wrap;gap:2mm}.lg img{width:${w}mm;height:${h}mm;border:0.2mm dashed #bbb;image-rendering:pixelated}</style><div class="lg">${imgs.map(u=>`<img src="${u}">`).join("")}</div>`);
      else await SE.printA4("लेबल",`<style>@page{size:${w}mm ${h}mm;margin:0}body{margin:0}h1,.sub{display:none}img{width:${w}mm;height:${h}mm;display:block;page-break-after:always;image-rendering:pixelated}</style>${imgs.map(u=>`<img src="${u}">`).join("")}`)}
    else{const pr=SF.labelPrinter;if(!pr.addr)throw {msg:"इस फोन में लेबल प्रिंटर नहीं चुना — ऊपर 🖨️ प्रिंटर से चुनें"};let all="";
      if(pr.type!=="escpos")all=atob(SE.tsplMany(jobs.map(j=>({cv:j.cv,n:j.r.n})),{wmm:w,hmm:h}));/* 🧻 2UP में बाएँ-दाएँ जोड़ी */
      else for(const j of jobs){const one=atob(SE.escpos(j.cv));for(let i=0;i<j.r.n;i++)all+=one}
      await SE.rawPrint(pr.addr,btoa(all),"label")}
    toast("🏷️ "+total+" लेबल छप रहे हैं");
    await SL.markDone(rows.map(r=>({id:r.id,n:r.n})));
    if(!S.demo)S.db.collection("labelLog").doc("l"+uid()).set({batch:"list",items:rows.map(r=>({id:r.id,name:r.it.name,n:r.n})),copies:total,style:cfg.style,size:sk,date:today(),ts:Date.now(),by:S.uid||"",byName:biller()}).catch(()=>{});
    return total;
  }catch(e){const m=String(e.msg||e.message||"");toast(/जुड़ नहीं पाए|pipe|socket|closed/i.test(m)?"🔌 लेबल प्रिंटर से जुड़ाव टूटा — प्रिंटर पास रखें, चालू देखें, फिर दबाएँ (अधूरा अपने-आप साफ़ होगा)":(e.msg||("प्रिंट नहीं हुआ: "+(e.message||""))));return 0}
};

/* ================= 🏷️ टैब: लिस्ट ================= */
function hits(q){q=String(q||"").trim().toLowerCase();if(!q)return [];
  const byCode=findByCode(q);
  const L=S.items.filter(i=>i.active!==false&&SL.okIt(i)&&(((i.name||"")+" "+(i.hi||"")+" "+(i.alias||"")+" "+(i.short||"")).toLowerCase().includes(q)||String(i.code||"")===q));
  if(byCode&&!L.includes(byCode))L.unshift(byCode);return (window.SKO?SKO.or(L,q,i=>SL.okIt(i)):L).slice(0,12)}
const hitsHTML=()=>hits(V.q).map(i=>`<button type="button" data-sladd="${esc(i.id)}">${tileHTML(i)}<span><b>${esc(SL.dataOf(i).name)}</b><small>${+i.sale>0?rs(+i.sale):"भाव नहीं"}${i.code?" · #"+esc(i.code):""}${doneTag(i)}${i.rack&&typeof rkOf==="function"?` · 📍${esc(rkOf(i))}`:""}</small></span><em>＋</em></button>`).join("")||(V.q.trim()?`<p class="note" style="margin:4px 0">"${esc(V.q)}" नहीं मिला</p>`:"");
function rowHTML(r){const it=item(r.id);if(!it)return "";const d=SL.dataOf(it,r),sh=SL.cfg().show,id=esc(r.id);
  return `<div class="sl-row${V.flash===r.id?" flash":""}${V.prev===r.id?" sel":""}">
    <button type="button" class="sl-tl" data-slprev="${id}" aria-label="${esc(it.name)} की झलक">${tileHTML(it)}</button>
    <div class="sl-nm" data-slprev="${id}"><b>${esc(d.name)}</b><span>${d.price>0?rs(d.price):'<em>भाव नहीं</em>'}${it.code?" · #"+esc(it.code):""}${typeof rkOf==="function"&&rkOf(it)?` · <b class="sl-rk">📍${esc(rkOf(it))}</b>`:""}${SL.stockN(it)!=null?" · स्टॉक "+SL.stockN(it):""}${SL.pairOf(it)?" · 🔹📦 दो भाव":""}${d.bc?"":' · <em>⚠ बारकोड नहीं</em>'}${doneTag(it)}</span></div>
    <div class="sl-n"><button type="button" data-slm="${id}" aria-label="एक कम">−</button><input data-sln="${id}" inputmode="numeric" value="${Math.round(+r.n)||0}" aria-label="${esc(it.name)} के कितने लेबल"><button type="button" data-slp="${id}" aria-label="एक ज़्यादा">＋</button></div>
    <button type="button" class="sl-x" data-slx="${id}" aria-label="${esc(it.name)} हटाएँ">✕</button>
    ${sh.mfg||sh.exp?`<div class="sl-dt">${sh.mfg?`<label>पैक<input type="date" data-slmfg="${id}" value="${esc(r.mfg||today())}"></label>`:""}${sh.exp?`<label>एक्सपायरी<input type="date" data-slexp="${id}" value="${esc(r.exp||it.exp||"")}"></label>`:""}</div>`:""}</div>`}
const sumHTML=()=>{if(!Q.length)return "";const old=Q.filter(r=>SL.doneOf(item(r.id))).length;
  return `<b>${Q.length} सामान · ${SL.count()} लेबल${old?` · <span class="sl-prn">🖨️ ${old} पहले छप चुके</span>`:""}</b><button type="button" class="lnk" data-slclear>🗑️ लिस्ट खाली करें</button>
  <button type="button" class="lnk sl-mk" data-slmark>✅ ये लेबल मैं छाप चुका — निशान लगाकर लिस्ट खाली करें</button>`};
SL.render=function(force){
  const el=$("#p-label");if(!el)return;
  if(!force&&el.contains(document.activeElement)&&document.activeElement.matches("input")){SL.drawPrev();return}
  const Ls=SF.lblState?SF.lblState():null;if(Ls&&Ls.id){SL.add(Ls.id,1);Ls.id=""}/* नया सामान अभी जोड़ा → सीधा लिस्ट में */
  const sk=sizeKey(),n=SL.count(),cfg=SL.cfg(),out=LSl.get("se_lout")||"label";
  el.innerHTML=`<h2 class="sec">🏷️ बारकोड लेबल</h2>
  <div class="paym" style="margin:0 0 10px"><button data-ltype="kirana" aria-pressed="true">🛒 सामान · लिस्ट से</button><button data-ltype="sabzi" aria-pressed="false">🥬 सब्ज़ी-फल (वज़न)</button></div>
  <div class="card2 sl-box">
    <div class="sl-hd"><b>📋 छापने की लिस्ट</b>${window.SRX?`<button type="button" class="chip rkxchip" data-rkxopen style="margin-left:auto">📍 रैक बदलें</button>`:""}<span class="note">नाम लिखें या पुराना लेबल/पैकेट स्कैन करें</span></div>
    <div class="sl-srch"><input id="slQ" type="search" value="${esc(V.q)}" placeholder="🔍 नाम / 4 अंक कोड / बारकोड" autocomplete="off" enterkeyhint="done" aria-label="लेबल के लिए सामान खोजें"><button type="button" class="scanbtn" data-slcam aria-label="कैमरे से स्कैन">📷</button></div>
    <div id="slHits" class="sl-hits">${hitsHTML()}</div>
    <div id="slList" class="sl-list">${Q.map(rowHTML).join("")||`<div class="sl-empty"><b>लिस्ट खाली है</b><span>① ऊपर नाम लिखें या बारकोड स्कैन करें → सामान जुड़ेगा<br>② हर सामान के आगे लिखें कितने लेबल<br>③ नीचे 🖨️ दबाएँ — सब एक साथ छपेंगे</span></div>`}</div>
    <div class="sl-sum" id="slSum">${sumHTML()}</div>
  </div>
  <div class="card2 sl-pv">
    <div class="sl-pvh"><b>👀 ऐसा छपेगा</b><span class="note">${esc((STYLES.find(s=>s[0]===cfg.style)||STYLES[0])[1])} डिज़ाइन</span></div>
    <div class="lprev"><canvas id="slPrev"></canvas></div>
    <div class="seg sl-sz">${Object.keys(SZ()).map(k=>`<button class="chip" data-slsize="${k}" aria-pressed="${sk===k}">${k.replace("x","×")}</button>`).join("")}</div>
    ${S.isOwner?`<div class="sl-sty">${STYLES.map(([k,v])=>`<button class="chip" data-slstyle="${k}" aria-pressed="${cfg.style===k}">${v}</button>`).join("")}</div>
    <p class="note" style="margin:0">दुकान का नाम, क्या-क्या छपे (MRP, मात्रा, तारीख, QR…) — <button type="button" class="lnk" data-slgoset>⚙️ लेबल डिज़ाइन खोलें ›</button></p>`:`<p class="note" style="margin:0">डिज़ाइन विक्रम जी सेटिंग में तय करते हैं।</p>`}
  </div>
  ${SL.prnHTML()}
  <div class="paym" style="margin:0 0 8px"><button data-lout="label" aria-pressed="${out==="label"}">🏷️ लेबल प्रिंटर</button><button data-lout="a4" aria-pressed="${out==="a4"}">📄 A4 स्टिकर शीट</button></div>
  <button class="big sl-go" data-slprint ${n?"":"disabled"}>🖨️ ${n?n+" लेबल छापें":"लिस्ट में सामान जोड़ें"}</button>
  ${V.dup?`<div class="sl-dup" role="alertdialog"><b>⚠ ${V.dup.length} सामान के लेबल पहले छप चुके</b>
    <ul>${V.dup.slice(0,8).map(r=>{const x=SL.doneOf(item(r.id));return `<li>${esc(SL.dataOf(item(r.id),r).name)} — ${dd(x.ts)}${x.n?" को "+x.n:""}</li>`}).join("")}${V.dup.length>8?`<li>…और ${V.dup.length-8}</li>`:""}</ul>
    <div class="sl-dupb"><button class="big" data-sldup="new" ${V.dup.length>=Q.length?"disabled":""}>🖨️ सिर्फ़ नए छापें (${Q.length-V.dup.length})</button><button class="big ghost" data-sldup="all">फिर भी सब छापें</button><button class="big ghost" data-sldup="x">रद्द</button></div></div>`:""}
  ${V.done?`<div class="sl-done">✓ ${V.done} लेबल भेजे गए — लिस्ट खाली कर दी (दोबारा न छपें)${V.last?` · <button type="button" class="lnk" data-slundo>↩ वही लिस्ट वापस</button>`:""}</div>`:""}
  <p class="note" style="margin:6px 0 12px;text-align:center">बिलिंग में यह लेबल स्कैन करते ही सामान बिल में जुड़ेगा।</p>
  ${SF.batchHTML?SF.batchHTML():""}${S.isOwner&&SF.kNewHTML?SF.kNewHTML():""}`;
  V.flash="";SL.drawPrev();
};
/* 🖨️ इस फोन के प्रिंटर — हर साथी के लिए (19-11-2026; पहले सिर्फ़ मालिक की "सेटिंग" में) */
document.addEventListener("toggle",e=>{if(e.target&&e.target.classList&&e.target.classList.contains("sl-prn"))SL._po=e.target.open},true);
SL.prnHTML=function(){const pr=SF.labelPrinter,bp=SE.printer||{},fl=localStorage.getItem("se_prnopen")==="1";if(fl){SL._po=true;try{localStorage.removeItem("se_prnopen")}catch(e){}}const op=SL._po!=null?SL._po:(SE.isNative&&!pr.addr);
  return `<details class="card2 sl-prn"${op?" open":""}><summary><b>🖨️ इस फोन के प्रिंटर</b> <span class="note">${pr.addr?"🏷️ "+esc(pr.name||"लेबल")+" ✓":"🏷️ लेबल प्रिंटर नहीं चुना ⚠"} · ${bp.addr?"🧾 "+esc(bp.name||"बिल")+" ✓":"🧾 बिल प्रिंटर नहीं चुना"}</span></summary>
  <p class="note" style="margin:6px 0">नया प्रिंटर: ① फोन की Bluetooth सेटिंग में प्रिंटर pair करें ② यहाँ "चुनें" दबाकर उसका नाम दबाएँ ③ जाँच छापें। हर फोन में एक बार।</p>
  ${SF.labelSettingsHTML?SF.labelSettingsHTML(1):""}${typeof prnCardHTML==="function"?prnCardHTML():""}</details>`};
SL.drawPrev=function(){const cv=$("#slPrev");if(!cv)return;const it=item(V.prev)||SL.sample();const r=Q.find(x=>x.id===it.id)||{};
  const src=SL.canvasFor(it,r);cv.width=src.width;cv.height=src.height;cv.getContext("2d").drawImage(src,0,0)};
function sumUp(){const s=$("#slSum");if(s)s.innerHTML=sumHTML();const n=SL.count(),b=$("[data-slprint]");if(b){b.disabled=!n;b.textContent="🖨️ "+(n?n+" लेबल छापें":"लिस्ट में सामान जोड़ें")}}
function addFromTab(id,n){SL.add(id,SL.firstN(item(id),n));V.q="";SL.render(1);
  setTimeout(()=>{const i=document.querySelector(`[data-sln="${CSS.escape(id)}"]`);if(i){i.focus();i.select()}},30)}
SL.bind=function(){
  const el=$("#p-label");if(!el||SL._b)return;SL._b=1;
  el.addEventListener("input",e=>{const t=e.target;
    if(t.id==="slQ"){V.q=t.value;const h=$("#slHits");if(h)h.innerHTML=hitsHTML();return}
    if(t.dataset.sln){const r=Q.find(x=>x.id===t.dataset.sln);if(r){r.n=Math.max(0,Math.min(500,Math.round(num(t.value))));saveQ();sumUp()}return}});
  el.addEventListener("change",e=>{const t=e.target,id=t.dataset.slmfg||t.dataset.slexp;if(!id)return;const r=Q.find(x=>x.id===id);if(!r)return;
    if(t.dataset.slmfg)r.mfg=t.value;else r.exp=t.value;saveQ();V.prev=id;SL.drawPrev()});
  el.addEventListener("keydown",e=>{if(e.key!=="Enter")return;const t=e.target;
    if(t.id==="slQ"){const v=t.value.trim();if(!v)return;e.preventDefault();
      if(/^\d{6,}$/.test(v)){t.value="";V.q="";SL.scan(v);return}
      const H=hits(v);if(H.length===1||(H.length&&findByCode(v)===H[0]))addFromTab(H[0].id);else toast(H.length?H.length+" मिले — सही वाला दबाएँ":"नहीं मिला");return}
    if(t.dataset.sln){e.preventDefault();const q=$("#slQ");if(q){q.focus();q.select()}}});
  el.addEventListener("click",async e=>{const T=e.target,c=s=>T.closest(s);let b;
    if((b=c("[data-sladd]"))){addFromTab(b.dataset.sladd);return}
    if((b=c("[data-slp]"))||(b=c("[data-slm]"))){const id=b.dataset.slp||b.dataset.slm,r=Q.find(x=>x.id===id);if(!r)return;r.n=Math.max(0,Math.min(500,(Math.round(+r.n)||0)+(b.dataset.slp?1:-1)));saveQ();
      const i=el.querySelector(`[data-sln="${CSS.escape(id)}"]`);if(i)i.value=r.n;sumUp();return}
    if((b=c("[data-slx]"))){Q=Q.filter(x=>x.id!==b.dataset.slx);if(V.prev===b.dataset.slx)V.prev="";saveQ();SL.render(1);return}
    if((b=c("[data-slprev]"))){V.prev=b.dataset.slprev;el.querySelectorAll(".sl-row.sel").forEach(x=>x.classList.remove("sel"));const row=b.closest(".sl-row");if(row)row.classList.add("sel");SL.drawPrev();return}
    if(c("[data-slclear]")){SL.clear();SL.render(1);toast("लिस्ट खाली");return}
    if((b=c("[data-slsize]"))){LSl.set("se_lsize",b.dataset.slsize);SL.render(1);return}
    if((b=c("[data-slstyle]"))){SL.save({style:b.dataset.slstyle});SL.render(1);return}
    if(c("[data-slgoset]")){if(window.SMN&&SMN.openSet){S.tab="set";showTab();setTimeout(()=>SMN.openSet("slDesign"),80);return}S.tab="set";showTab();setTimeout(()=>{const s=$("#slDesign");if(s)s.scrollIntoView({block:"start"})},80);return}
    if(c("[data-slcam]")){V.cam=true;if(typeof camOn==="function")camOn();return}
    const go=async rows=>{const n=await SL.print(rows);if(n){const ids=new Set((rows||Q).map(r=>r.id));V.last=Q.slice();Q=Q.filter(r=>!ids.has(r.id));saveQ();V.done=n;V.prev=""}V.dup=null;SL.render(1)};
    if((b=c("[data-slprint]"))){const dup=Q.filter(r=>(Math.round(+r.n)||0)>0&&SL.doneOf(item(r.id)));
      if(dup.length){V.dup=dup;SL.render(1);setTimeout(()=>{const d=$(".sl-dup");if(d)d.scrollIntoView({block:"center"})},40);return}
      b.disabled=true;await go();return}
    if((b=c("[data-sldup]"))){const k=b.dataset.sldup,dup=new Set((V.dup||[]).map(r=>r.id));
      if(k==="x"){V.dup=null;SL.render(1);return}
      b.disabled=true;await go(k==="new"?Q.filter(r=>!dup.has(r.id)):null);return}
    if(c("[data-slundo]")){if(V.last){Q=V.last;V.last=null;V.done=0;saveQ();SL.render(1);toast("↩ लिस्ट वापस")}return}
    if(c("[data-slmark]")){const rows=Q.filter(r=>(Math.round(+r.n)||0)>0);if(!rows.length)return;await SL.markDone(rows);V.last=Q.slice();Q=[];saveQ();V.done=0;V.prev="";SL.render(1);
      toast("✅ "+rows.length+" सामान \"छप चुके\" — दोबारा जोड़ने पर चेतावनी आएगी");return}
  });
};
SL.wantCam=()=>V.cam;

/* ================= स्कैन (गन/कैमरा): लेबल टैब में, या बिलिंग के 🏷️ मोड में ================= */
SL.scan=function(code){
  const onL=S.tab==="label"&&!(SF.lblState&&SF.lblState().type==="sabzi"),onB=S.tab==="bill"&&S.lblMode&&!S.scanIn;
  if(!onL&&!onB)return false;
  let it=findByCode(code);if(!it&&SF.parseVW){const v=SF.parseVW(code);if(v&&v.it)it=v.it}
  beep(!!it);if(!it){toast("यह बारकोड किसी सामान में नहीं: "+code);return true}
  if(onB){SL.tap(it,1);return true}
  const n=SL.add(it.id,SL.firstN(it,1));V.q="";SL.render(1);
  toast("🏷️ "+SL.dataOf(it).name+" · "+n+" लेबल (लिस्ट में "+Q.length+" सामान)");return true;
};

/* ================= बिलिंग: "🏷️ बारकोड छापें" — बिक्री जैसा: सामान दबाओ = +1 लेबल =================
   कोई बड़ा पॉपअप नहीं। हेडर में एक पतली पट्टी: आख़िरी सामान · [− संख्या ＋] · 📋 लिस्ट · ✕ — कीबोर्ड खुलने पर भी दिखे। */
SL.chipHTML=function(){const n=SL.count();setTimeout(()=>{SL.syncBar(1);SL.marks()},0);
  return `<button class="chip lblchip${S.lblMode?" on":""}" data-lblmode>${S.lblMode?"🏷️ बारकोड मोड · बंद ✕":"🏷️ बारकोड छापें"}${n&&!S.lblMode?` <i>${n}</i>`:""}</button>`};
/* 📦 27-11 (विक्रम जी): पहली बार जोड़ें तो लेबल-संख्या = ऐप में जितना स्टॉक (पीस); फिर −/+ से कम-ज़्यादा। किलो/बिना स्टॉक = 1 */
SL.stockN=function(it){try{if(!it||it.virtual)return null;let s=null;if(it.packOf&&+it.perPack>0){const b=typeof stockLeft==="function"?stockLeft(it.packOf):null;s=b==null?null:Math.floor(b/ +it.perPack)}
  else if(typeof isPc!=="function"||isPc(it.unit)){s=typeof stockLeft==="function"?stockLeft(it.id):null}return s==null?null:Math.max(0,Math.floor(+s||0))}catch(e){return null}};
SL.defN=it=>{const s=SL.stockN(it);return s>0?Math.min(500,s):1};
SL.firstN=(it,n)=>(!n||+n===1)&&it&&!Q.some(x=>x.id===it.id)?SL.defN(it):(n||1);
/* 🥬 05-12 (विक्रम जी: "मशरूम पैकेट का बारकोड नहीं छपता"): सब्ज़ी एक्सप्रेस के आभासी सामान (sx-) पहले चुपचाप छूट जाते थे।
   अब जिसका बारकोड pub/rates `b` में है (पैकेट/पीस) उसका लेबल यहीं छपे — स्कैन = वही सामान, सब्ज़ी एक्सप्रेस के भाव पर।
   177 का स्टॉक/बारकोड-पहरा नहीं छूता (SBC.cand में virtual बाहर)। बारकोड न हो तो साफ़ संदेश। */
SL.sxOk=it=>!!(it&&it.virtual&&it.sx&&String(it.barcode||"").trim());
SL.okIt=it=>!!it&&(!it.virtual||SL.sxOk(it));
SL.sxWhy=it=>{if(it&&it.virtual&&it.sx&&!SL.sxOk(it)&&typeof toast==="function")toast("🥬 "+(it.short||it.name)+": सब्ज़ी एक्सप्रेस में इसका बारकोड अभी नहीं बना — वहाँ 🏷️ लेबल → 📦 पैकेट/पीस से एक बार बनाएँ, फिर यहाँ भी छपेगा")};
SL.tap=function(it,n){if(!SL.okIt(it)){SL.sxWhy(it);return}n=SL.firstN(it,n);SL.add(it.id,n);V.last=it.id;try{if(navigator.vibrate)navigator.vibrate(20)}catch(e){}SL.syncBar(1);SL.marks()};
/* कार्ड पर 🏷️ गिनती */
SL.marks=function(){const g=$("#grid");if(!g)return;g.querySelectorAll(".lbub").forEach(x=>x.remove());if(!(S.tab==="bill"&&S.lblMode))return;
  Q.forEach(r=>{const c=g.querySelector(`[data-item="${CSS.escape(r.id)}"]`);if(c&&r.n>0){const s=document.createElement("span");s.className="lbub";s.textContent="🏷️"+r.n;c.appendChild(s)}})};
SL.syncBar=function(keep){try{SL.tray(keep)}catch(e){}const sb=$("#sbar");if(!sb)return;let b=$("#lblbar");
  if(!b){b=document.createElement("div");b.id="lblbar";b.className="lblbar";sb.parentNode.insertBefore(b,sb.nextSibling);bindBar(b)}
  const on=S.tab==="bill"&&!!S.lblMode;b.hidden=!on;document.documentElement.classList.toggle("lblon",on);if(!on){V.last="";return}
  if(keep&&b.contains(document.activeElement)&&document.activeElement.id==="lbN"){const r=Q.find(x=>x.id===V.last);const g=b.querySelector(".lb-go");if(g)g.innerHTML=`📋 ${Q.length}·${SL.count()} ›`;return}
  const it=item(V.last),r=it&&Q.find(x=>x.id===it.id),n=SL.count();
  b.innerHTML=`<span class="lb-ic">🏷️</span>${r?`<b class="lb-nm">${esc(SL.dataOf(it).name)}</b><span class="lb-n"><button type="button" data-lbm aria-label="एक कम">−</button><input id="lbN" inputmode="numeric" enterkeyhint="done" value="${r.n}" aria-label="कितने लेबल"><button type="button" data-lbp aria-label="एक ज़्यादा">＋</button></span>`
    :`<b class="lb-nm lb-hint">सामान दबाएँ/स्कैन करें — स्टॉक जितने लेबल नीचे लिस्ट में</b>`}
    <button type="button" class="lb-go" data-lblgo ${n?"":"disabled"} aria-label="लेबल की लिस्ट खोलें और छापें">📋 ${Q.length}·${n} ›</button><button type="button" class="lb-x" data-lbloff aria-label="बारकोड मोड बंद करें">✕</button>`};
function bindBar(b){
  b.addEventListener("click",e=>{const c=s=>e.target.closest(s);
    if(c("[data-lbloff]")){S.lblMode=false;renderBill();try{SL.syncBar()}catch(x){}return}
    if(c("[data-lblgo]")){S.tab="label";showTab();return}
    const p=c("[data-lbp]"),m=c("[data-lbm]");if(p||m){const r=Q.find(x=>x.id===V.last);if(!r)return;r.n=Math.max(0,Math.min(500,(+r.n||0)+(p?1:-1)));
      if(!r.n){Q=Q.filter(x=>x!==r);V.last=""}saveQ();SL.syncBar();SL.marks()}});
  b.addEventListener("input",e=>{if(e.target.id!=="lbN")return;const r=Q.find(x=>x.id===V.last);if(!r)return;r.n=Math.max(0,Math.min(500,Math.round(num(e.target.value))));saveQ();SL.syncBar(1);SL.marks()});
  b.addEventListener("keydown",e=>{if(e.target.id==="lbN"&&e.key==="Enter"){e.preventDefault();const r=Q.find(x=>x.id===V.last);if(r&&!r.n){Q=Q.filter(x=>x!==r);saveQ()}e.target.blur();SL.syncBar();SL.marks()}});
}
/* ================= 🏷️ 27-11 लेबल-ट्रे (विक्रम जी): बारकोड मोड में जो जोड़ा वह नीचे सूची में — फोटो · नाम · 📍रैक · स्टॉक ·
   [− n ＋] · ✕; ऊपर प्रिंटर (जुड़ा ✓ / "प्रिंटर जोड़ें"); नीचे एक बटन "🖨️ N लेबल छापें" — लेबल टैब में जाने की ज़रूरत नहीं।
   वही लिस्ट (Q, se_lq) लेबल टैब में भी दिखती है। ब्योरा: docs/लेबल-ट्रे-प्रॉम्प्ट.txt ================= */
const TV={min:LSl.get("se_ltmin")==="1",cf:0,undo:null,msg:""};
function prnChip(){const pr=SF.labelPrinter,a4=(LSl.get("se_lout")||"label")==="a4";
  if(a4)return `<button type="button" class="lt-pr" data-ltprn>📄 A4 शीट ›</button>`;
  if(SE.canDirect&&SE.canDirect("label")&&pr.addr)return `<button type="button" class="lt-pr ok" data-ltprn aria-label="लेबल प्रिंटर बदलें">🖨️ ${esc((pr.name||"प्रिंटर").slice(0,14))} ✓</button>`;
  if(SE.canDirect&&SE.canDirect("label"))return `<button type="button" class="lt-pr no" data-ltprn>🖨️ प्रिंटर जोड़ें</button>`;
  return `<button type="button" class="lt-pr" data-ltprn aria-label="प्रिंटर सेटिंग">🖨️ प्रिंटर ›</button>`}
SL.tray=function(keep){let t=$("#ltray");const on=S.tab==="bill"&&!!S.lblMode;
  if(!on){if(t)t.remove();return}
  if(!t){t=document.createElement("div");t.id="ltray";t.setAttribute("role","region");t.setAttribute("aria-label","छापने की लिस्ट");document.body.appendChild(t);bindTray(t)}
  if(keep&&t.contains(document.activeElement)&&document.activeElement.matches("input")){const n=SL.count(),g=t.querySelector("[data-ltgo]");if(g){g.disabled=!n;g.textContent="🖨️ "+n+" लेबल छापें"}const h=t.querySelector(".lt-cnt");if(h)h.textContent=Q.length+" सामान · "+n+" लेबल";return}
  t.classList.toggle("min",TV.min);const n=SL.count(),last=V.last;
  const row=r=>{const it=item(r.id);if(!it)return "";const d=SL.dataOf(it,r),ps=SE.photoSrc&&SE.photoSrc(it),rk=typeof rkOf==="function"?rkOf(it):"",st=SL.stockN(it),dn=SL.doneOf(it),id=esc(r.id);
    return `<div class="lt-r${r.id===last?" hl":""}"><span class="lt-i">${ps?`<img src="${esc(ps)}" alt="" loading="lazy" onerror="this.remove()">`:esc(it.emoji||"🏷️")}</span>
    <span class="lt-n"><b>${esc(d.name)}</b><small>${rk?`<i class="lt-rk">📍${esc(rk)}</i>`:`<i class="lt-rk no">📍 रैक नहीं</i>`}${st!=null?` स्टॉक ${st}`:""}${d.price>0?" · "+rs(d.price):" · ⚠ भाव नहीं"}${d.bc?"":" · ⚠ बारकोड नहीं"}${dn?` · <em>🖨️ ${dd(dn.ts)}</em>`:""}</small></span>
    <span class="lt-q"><button type="button" data-ltm="${id}" aria-label="एक कम">−</button><input data-ltn="${id}" inputmode="numeric" enterkeyhint="done" value="${Math.round(+r.n)||0}" aria-label="${esc(d.name)} के कितने लेबल"><button type="button" data-ltp="${id}" aria-label="एक ज़्यादा">＋</button></span>
    <button type="button" class="lt-x" data-ltx="${id}" aria-label="${esc(d.name)} हटाएँ">✕</button></div>`};
  const dup=Q.filter(r=>(+r.n||0)>0&&SL.doneOf(item(r.id))).length;
  t.innerHTML=`<div class="lt-h"><b>🏷️ <span class="lt-cnt">${Q.length} सामान · ${n} लेबल</span></b>${prnChip()}<button type="button" class="lt-mn" data-ltmin aria-label="${TV.min?"लिस्ट दिखाएँ":"लिस्ट छोटी करें"}">${TV.min?"▴":"▾"}</button></div>
  ${TV.msg?`<div class="lt-ok">${TV.msg}${TV.undo?` <button type="button" class="lnk" data-ltundo>↩ वापस</button>`:""}</div>`:""}
  <div class="lt-l">${Q.map(row).join("")||`<p class="lt-e">सामान दबाएँ, नाम लिखकर Enter या बारकोड स्कैन करें — जितना स्टॉक है उतने लेबल अपने-आप लिखे आएँगे, −/＋ से बदलें</p>`}</div>
  <div class="lt-f"><button type="button" class="lt-all" data-ltall aria-label="पूरी लिस्ट लेबल टैब में खोलें">📋 पूरी लिस्ट</button><button type="button" class="big lt-go${TV.cf?" cf":""}" data-ltgo ${n?"":"disabled"}>${TV.cf?`⚠ ${dup} पहले छप चुके — फिर भी छापें?`:"🖨️ "+n+" लेबल छापें"}</button></div>`;
  if(last){const h=t.querySelector(".lt-r.hl");if(h)h.scrollIntoView({block:"nearest"})}};
function bindTray(t){
  const upd=(id,f)=>{const r=Q.find(x=>x.id===id);if(!r)return;r.n=Math.max(0,Math.min(500,f(Math.round(+r.n)||0)));V.last=id;TV.cf=0;saveQ();SL.syncBar();SL.marks()};
  t.addEventListener("click",async e=>{const c=s=>e.target.closest(s);let b;
    if(c("[data-ltmin]")){TV.min=!TV.min;LSl.set("se_ltmin",TV.min?"1":"0");SL.tray();return}
    if(c("[data-ltprn]")){if(typeof prnGo==="function")prnGo();return}
    if(c("[data-ltall]")){S.tab="label";showTab();return}
    if((b=c("[data-ltp]"))){upd(b.dataset.ltp,n=>n+1);return}
    if((b=c("[data-ltm]"))){upd(b.dataset.ltm,n=>n-1);return}
    if((b=c("[data-ltx]"))){Q=Q.filter(x=>x.id!==b.dataset.ltx);if(V.last===b.dataset.ltx)V.last="";TV.cf=0;saveQ();SL.syncBar();SL.marks();return}
    if(c("[data-ltundo]")){if(TV.undo){Q=TV.undo;TV.undo=null;TV.msg="";saveQ();SL.syncBar();SL.marks();toast("↩ लिस्ट वापस")}return}
    if((b=c("[data-ltgo]"))){const dup=Q.some(r=>(+r.n||0)>0&&SL.doneOf(item(r.id)));
      if(dup&&!TV.cf){TV.cf=1;SL.tray();try{if(navigator.vibrate)navigator.vibrate([30,40,30])}catch(x){}return}/* 09-12: अपने-आप रद्द नहीं — दूसरी दबाई = पक्की छपाई; लिस्ट बदले (SL.add) तब ही चेतावनी हटे */
      TV.cf=0;b.disabled=true;b.textContent="🖨️ छप रहा है…";const rows=Q.slice(),k=await SL.print(rows);
      if(k){TV.undo=Q.slice();Q=[];saveQ();V.last="";TV.msg="✓ "+k+" लेबल प्रिंटर को भेजे";setTimeout(()=>{TV.msg="";TV.undo=null;SL.tray()},15000)}
      SL.syncBar();SL.marks();return}});
  t.addEventListener("input",e=>{const id=e.target.dataset&&e.target.dataset.ltn;if(!id)return;const r=Q.find(x=>x.id===id);if(!r)return;r.n=Math.max(0,Math.min(500,Math.round(num(e.target.value))||0));saveQ();SL.tray(1);SL.marks()});
  t.addEventListener("keydown",e=>{if(e.key==="Enter"&&e.target.dataset&&e.target.dataset.ltn){e.preventDefault();e.target.blur();const q=$("#q");if(q)q.focus()}});
  t.addEventListener("focusout",e=>{if(e.target.dataset&&e.target.dataset.ltn)setTimeout(()=>SL.syncBar(),0)});
}
/* छोटा पॉपअप (सेटिंग/कहीं से एक सामान): नाम · [− n ＋] · 1/5/10/20 · अभी छापें / जोड़ें — कोई बड़ी तस्वीर नहीं */
SL.ask=function(it){if(!SL.okIt(it)){SL.sxWhy(it);return}
  const d=SL.dataOf(it,{}),hd=$("header"),top=hd?Math.max(8,Math.round(hd.getBoundingClientRect().bottom)+6):60;
  const inQ=(Q.find(r=>r.id===it.id)||{}).n||0;
  $("#sheet").innerHTML=`<div class="qscrim" data-close></div><div class="qpop sl-ask" style="top:${Math.min(top,140)}px" role="dialog" aria-label="${esc(it.name)} के बारकोड लेबल">
    <div class="sl-ah"><b>🏷️ ${esc(d.name)}</b><span>${d.price>0?rs(d.price):"⚠ भाव नहीं"}${inQ?" · लिस्ट में "+inQ:""}${d.bc?"":" · ⚠ बारकोड नहीं"}</span><button class="x" data-close aria-label="बंद करें">✕</button></div>
    <div class="sl-ar"><span class="lb-n"><button type="button" data-slqm aria-label="एक कम">−</button><input id="slAskN" inputmode="numeric" enterkeyhint="done" autocomplete="off" value="1" aria-label="कितने लेबल"><button type="button" data-slqp aria-label="एक ज़्यादा">＋</button></span>
      ${[5,10,20,50].map(k=>`<button type="button" class="sl-k" data-slqk="${k}">${k}</button>`).join("")}</div>
    <div class="sl-ar"><button class="big ghost" data-slnow ${d.bc?"":"disabled"}>🖨️ अभी छापें</button><button class="big" data-sladdq>＋ लिस्ट में</button></div></div>`;
  const I=$("#slAskN"),N=()=>Math.max(1,Math.min(500,Math.round(num(I.value))||1));
  const addQ=()=>{const n=N();const t=SL.add(it.id,n);closeSheet();if(S.tab==="bill"){V.last=it.id;SL.syncBar();SL.marks()}else if(S.tab==="label")SL.render(1);toast("🏷️ "+d.name+" · "+t+" लेबल लिस्ट में")};
  $("#sheet").onclick=async e=>{const c=s=>e.target.closest(s);let b;
    if(c("[data-close]")){closeSheet();return}
    if((b=c("[data-slqk]"))){I.value=b.dataset.slqk;return}
    if(c("[data-slqp]")){I.value=N()+1;return}if(c("[data-slqm]")){I.value=Math.max(1,N()-1);return}
    if(c("[data-sladdq]")){addQ();return}
    if((b=c("[data-slnow]"))){b.disabled=true;const n=await SL.print([{id:it.id,n:N()}]);b.disabled=false;if(n)closeSheet()}};
  $("#sheet").onkeydown=e=>{if(e.key==="Enter"&&e.target===I){e.preventDefault();addQ()}if(e.key==="Escape")closeSheet()};
};
function bindBill(){const pb=$("#p-bill");if(!pb)return;
  pb.addEventListener("click",e=>{
    if(e.target.closest("[data-lblmode]")){e.stopPropagation();S.lblMode=!S.lblMode;if(S.lblMode)S.rateMode=false;V.last="";renderBill();try{SL.syncBar()}catch(x){}/* 06-12: पट्टी उसी पल दिखे (पहले setTimeout से आती थी — धीमे फोन/CI पर देर, tests/label.py "lblbar" फेल) */
      if(S.lblMode)toast("🏷️ सामान दबाएँ — जितना स्टॉक उतने लेबल नीचे लिस्ट में, −/＋ से बदलें, फिर 🖨️ छापें");return}
    if(e.target.closest("[data-ratemode]")){S.lblMode=false;return}
    if(!S.lblMode)return;
    const c=e.target.closest("[data-item]");if(c){e.stopPropagation();e.preventDefault();SL.tap(item(c.dataset.item),1)}
  },true);
  pb.addEventListener("keydown",e=>{if(!S.lblMode||e.key!=="Enter")return;const c=e.target.closest&&e.target.closest("[data-item]");if(c){e.stopPropagation();e.preventDefault();SL.tap(item(c.dataset.item),1)}},true);
  const q=$("#q");if(q)q.addEventListener("keydown",e=>{if(!S.lblMode||e.key!=="Enter")return;const v=q.value.trim();if(!v)return;
    const bl=typeof billList==="function"?billList():null;const L=bl?bl.list:[];
    if(/^\d{6,}$/.test(v)&&findByCode(v)){e.preventDefault();e.stopImmediatePropagation();q.value="";S.q="";renderBill();SL.scan(v);return}
    if(L.length===1){e.preventDefault();e.stopImmediatePropagation();q.value="";S.q="";renderBill();SL.tap(L[0],bl.qq>0?bl.qq:1)}},true);
}

/* ================= कहीं से भी: 🏷️ बटन (सामान की सेटिंग, बाज़ार खरीद) ================= */
document.addEventListener("click",e=>{let b;
  if((b=e.target.closest("[data-lbladd]"))){e.preventDefault();e.stopPropagation();SL.ask(item(b.dataset.lbladd));return}
  if(e.target.closest("[data-mklbl]")){e.preventDefault();e.stopPropagation();
    const L=window.SM&&SM.draftLines?SM.draftLines():[];let ok=0,skip=0;
    L.forEach(l=>{const it=(l.itemId&&item(l.itemId))||(l.bar&&findByCode(l.bar));const n=Math.max(1,Math.round(num(l.qty))||1);if(it){SL.add(it.id,n);ok++}else skip++});
    if(!ok){toast("इन सामान का बारकोड/सामान अभी नहीं बना — खरीद सेव करने के बाद छापें");return}
    toast("🏷️ "+ok+" सामान लिस्ट में"+(skip?" · "+skip+" नए सामान खरीद सेव होने के बाद":""));S.tab="label";showTab()}
},true);

/* ================= ⚙️ सेटिंग: 🎨 लेबल डिज़ाइन ================= */
SL.settingsHTML=function(){const c=SL.cfg(),sk=sizeKey(),smp=SL.sample();setTimeout(SL.drawSetPrev,0);
  let thumbs="";try{thumbs=STYLES.map(([k,v])=>{const u=SL.draw(SL.dataOf(smp,{}),{...c,style:k},sk).toDataURL("image/png");return `<button type="button" data-slstyle="${k}" aria-pressed="${c.style===k}"><img src="${u}" alt=""><span>${v}</span></button>`}).join("")}catch(e){}
  return `<div class="card2 sl-set" id="slDesign"><h3>🎨 बारकोड लेबल का डिज़ाइन</h3>
  <p class="note" style="margin:0">यहाँ जो चुनेंगे, वही हर फोन से छपेगा। बारकोड हमेशा छपता है — बाकी हर चीज़ आपकी मर्ज़ी।</p>
  <label class="fld">🏪 दुकान का नाम (सबसे ऊपर)<input class="inp" id="slShop" value="${esc(c.shop)}" maxlength="48" placeholder="जैसे 177 वेट कैंटीन · बाड़मेर"></label>
  <b class="sl-t">1️⃣ डिज़ाइन चुनें</b>
  <div class="sl-thumbs">${thumbs}</div>
  <b class="sl-t">2️⃣ लेबल पर क्या-क्या छपे</b>
  <div class="sl-tg">${SHOW.map(([k,v])=>`<label class="sl-sw${c.show[k]?" on":""}"><input type="checkbox" data-slshow="${k}" ${c.show[k]?"checked":""}><span>${v}</span></label>`).join("")}</div>
  <label class="fld">💬 नीचे की लाइन (जैसे धन्यवाद / 📞 नंबर / ऑफ़र)<input class="inp" id="slExtra" value="${esc(c.extra)}" maxlength="48"></label>
  <b class="sl-t">3️⃣ ऐसा दिखेगा <small class="note">(${sk.replace("x","×")} mm)</small></b>
  <div class="lprev sl-big"><canvas id="slSetPrev"></canvas></div>
  <p class="note" style="margin:0">💡 तेज़ स्कैन के लिए: "बारकोड के अंक" चालू रखें, 50×25 या बड़ा लेबल, कालापन 8-12। बहुत सारी चीज़ें चालू करने पर लिखाई अपने-आप छोटी होती है — बारकोड की जगह कभी कम नहीं होती।</p>
  </div>`};
SL.drawSetPrev=function(){const cv=$("#slSetPrev");if(!cv)return;if(SE.whenVis&&SE.whenVis(cv,SL.drawSetPrev))return;
  clearTimeout(SL._tt);SL._tt=setTimeout(()=>{const c=SL.cfg(),smp=SL.sample();document.querySelectorAll("#slDesign [data-slstyle] img").forEach(im=>{try{im.src=SL.draw(SL.dataOf(smp,{}),{...c,style:im.parentNode.dataset.slstyle}).toDataURL("image/png")}catch(e){}})},120);const src=SL.draw(SL.dataOf(SL.sample(),{}));cv.width=src.width;cv.height=src.height;cv.getContext("2d").drawImage(src,0,0)};
function bindSettings(){const ps=$("#p-set");if(!ps)return;
  ps.addEventListener("click",e=>{const b=e.target.closest("#slDesign [data-slstyle]");if(!b)return;SL.save({style:b.dataset.slstyle});
    ps.querySelectorAll("#slDesign [data-slstyle]").forEach(x=>x.setAttribute("aria-pressed",String(x===b)));SL.drawSetPrev()});
  ps.addEventListener("change",e=>{const t=e.target;
    if(t.dataset.slshow){SL.save({show:{[t.dataset.slshow]:t.checked?1:0}});const l=t.closest(".sl-sw");if(l)l.classList.toggle("on",t.checked);SL.drawSetPrev();return}
    if(t.id==="slShop"){SL.save({shop:t.value.trim()});SL.drawSetPrev();return}
    if(t.id==="slExtra"){SL.save({extra:t.value.trim()});SL.drawSetPrev()}});
  ps.addEventListener("input",e=>{const t=e.target;if(t.id!=="slShop"&&t.id!=="slExtra")return;
    const c=SL.cfg();const tmp={...c,[t.id==="slShop"?"shop":"extra"]:t.value};const cv=$("#slSetPrev");if(!cv)return;const src=SL.draw(SL.dataOf(SL.sample(),{}),tmp);cv.width=src.width;cv.height=src.height;cv.getContext("2d").drawImage(src,0,0)});
}

/* ================= रूप-रंग ================= */
const css=document.createElement("style");css.id="slcss";css.textContent=`
.lblchip{border-color:var(--haldi)!important;font-weight:800}.lblchip.on{background:var(--haldi)!important;color:var(--haldi-ink)!important}
.lblchip i{font-style:normal;background:var(--haldi);color:var(--haldi-ink);border-radius:9px;padding:0 6px;margin-left:4px;font-size:12px}
.lblbar{display:flex;align-items:center;gap:6px;margin:6px 0 2px;padding:4px 4px 4px 8px;border-radius:12px;background:var(--haldi);color:var(--haldi-ink);font-weight:700;min-height:40px}
.lblbar[hidden]{display:none}html.lblon #btabs,html.lblon #custbox,html.lblon #greet{display:none!important}.lb-ic{font-size:16px;flex:none}.lb-nm{flex:1;min-width:0;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.lb-hint{font-weight:600;font-size:13px;opacity:.85}
.lb-n{display:flex;align-items:center;flex:none;background:rgba(255,255,255,.55);border-radius:9px;overflow:hidden}
.lb-n button{border:0;background:transparent;color:inherit;width:28px;height:32px;font-size:18px;font-weight:900;padding:0}
.lb-n input{width:40px;border:0;background:#fff;color:#111;text-align:center;font-weight:900;font-size:16px;height:32px;padding:0}
.lb-go{flex:none;border:0;border-radius:9px;padding:0 9px;height:32px;font-weight:900;font-size:13px;background:var(--haldi-ink);color:var(--haldi)}.lb-go:disabled{opacity:.5}
.lb-x{flex:none;border:0;background:transparent;color:inherit;width:28px;height:32px;font-size:16px;font-weight:900}
.lbub{position:absolute;top:6px;right:6px;z-index:4;padding:1px 7px;border-radius:99px;font-weight:900;font-size:13px;background:var(--haldi);color:var(--haldi-ink);box-shadow:0 2px 6px rgba(0,0,0,.3)}
.sl-ah{display:flex;align-items:center;gap:8px}.sl-ah b{font-size:17px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}.sl-ah span{flex:1;font-size:12px;color:var(--muted);white-space:nowrap}
.sl-ar{display:flex;gap:6px;align-items:center}.sl-ar .lb-n{background:var(--bg);border:1.5px solid var(--line)}.sl-ar .lb-n button{color:var(--ink)}
.sl-ar .big{flex:1;padding:10px!important;font-size:15px!important}.sl-k{flex:1;border:1.5px solid var(--line);background:var(--bg);color:var(--ink);border-radius:9px;height:34px;font-weight:800}
.sl-ask{gap:8px!important;padding:10px!important}
.sl-box{display:grid;grid-template-columns:minmax(0,1fr);gap:8px}.sl-hd{display:flex;justify-content:space-between;align-items:baseline;gap:6px;flex-wrap:wrap}
.sl-srch{display:flex;gap:6px}.sl-srch input{flex:1;min-width:0;border:2px solid var(--line);border-radius:12px;padding:10px 12px;font-size:17px;background:var(--bg);color:var(--ink)}
.sl-srch .scanbtn{border:0;border-radius:12px;padding:0 14px;font-size:20px;background:var(--haldi);color:var(--haldi-ink)}
.sl-hits{display:grid;gap:4px}.sl-hits:empty{display:none}
.sl-hits button{display:flex;align-items:center;gap:8px;text-align:left;border:1.5px solid var(--line);border-radius:12px;background:var(--surface);color:var(--ink);padding:5px 8px}
.sl-hits .tile,.sl-row .tile{width:40px;height:40px;flex:none;border-radius:9px}.sl-hits .tile .em,.sl-row .tile .em{font-size:20px}
.sl-hits span{flex:1;min-width:0;display:grid}.sl-hits b{font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sl-hits small{color:var(--muted);font-size:12px}
.sl-hits em{font-style:normal;font-weight:900;font-size:20px;color:var(--leaf)}
.sl-list{display:grid;gap:6px}
#ltray{position:fixed;left:8px;right:8px;bottom:calc(8px + env(safe-area-inset-bottom,0px));z-index:7;max-width:640px;margin:0 auto;background:var(--surface,#fff);border:1.5px solid #f59e0b;border-radius:18px;box-shadow:0 -8px 28px rgba(15,23,42,.22);overflow:hidden;display:flex;flex-direction:column}
@media (min-width:1100px){body.hasside #ltray{right:372px}}
html.lblon #cartbar{display:none!important}html.lblon #p-bill{padding-bottom:52vh}
#ltray .lt-h{display:flex;align-items:center;gap:6px;padding:7px 8px 7px 12px;background:linear-gradient(90deg,#fef3c7,#fff7ed);border-bottom:1px solid #fde68a}
#ltray .lt-h>b{flex:1;font-size:14px;color:#92400e;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#ltray .lt-pr{border:0;border-radius:999px;padding:5px 10px;font-weight:800;font-size:12.5px;background:#e2e8f0;color:#0f172a;white-space:nowrap}
#ltray .lt-pr.ok{background:#dcfce7;color:#166534}#ltray .lt-pr.no{background:#dc2626;color:#fff;animation:ltpulse 1.4s infinite}
@keyframes ltpulse{50%{box-shadow:0 0 0 5px rgba(220,38,38,.25)}}
#ltray .lt-mn{border:0;background:#fde68a;color:#78350f;border-radius:50%;width:30px;height:30px;font-weight:900}
#ltray .lt-ok{padding:5px 12px;background:#dcfce7;color:#166534;font-weight:800;font-size:13px}
#ltray .lt-l{max-height:min(44vh,360px);overflow:auto;overscroll-behavior:contain}#ltray.min .lt-l{display:none}
#ltray .lt-e{margin:0;padding:10px 12px;font-size:13px;color:var(--muted,#64748b)}
.lt-r{display:grid;grid-template-columns:42px minmax(0,1fr) auto 30px;gap:7px;align-items:center;padding:5px 8px;border-bottom:1px solid var(--line,#f1f5f9);min-height:50px}
.lt-r:last-child{border-bottom:0}.lt-r.hl{animation:ltrhl 1.6s ease}
@keyframes ltrhl{0%{background:#fde68a}100%{background:transparent}}
.lt-i{width:42px;height:42px;border-radius:10px;background:#fff;border:1px solid var(--line,#e5e7eb);display:grid;place-items:center;font-size:20px;overflow:hidden}.lt-i img{width:100%;height:100%;object-fit:contain}
.lt-n{min-width:0;line-height:1.2}.lt-n b{display:block;font-size:13.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.lt-n small{display:block;font-size:11.5px;color:var(--muted,#64748b);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.lt-n em{font-style:normal;color:#b42318;font-weight:700}
.lt-rk{font-style:normal;font-weight:900;color:#fff;background:#1e3a8a;border-radius:6px;padding:0 5px;margin-right:3px}.lt-rk.no{background:#94a3b8}
.lt-q{display:flex;align-items:center;border:1.5px solid #d97706;border-radius:10px;overflow:hidden;background:#fffbeb}
.lt-q button{border:0;background:transparent;color:#92400e;width:30px;height:32px;font-size:18px;font-weight:900;padding:0}
.lt-q input{width:38px;border:0;background:#fff;text-align:center;font-size:15px;font-weight:800;height:32px;padding:0;color:var(--ink,#0f172a)}
.lt-x{border:0;background:#fee2e2;color:#b91c1c;border-radius:50%;width:28px;height:28px;font-weight:900;padding:0}
#ltray .lt-f{display:flex;gap:6px;padding:7px 8px;border-top:1px solid var(--line,#e5e7eb)}
#ltray .lt-all{border:1.5px solid var(--line,#e2e8f0);background:var(--bg,#f8fafc);color:var(--ink,#0f172a);border-radius:12px;padding:0 10px;font-weight:800;font-size:13px;white-space:nowrap}
#ltray .lt-go{flex:1;margin:0!important;padding:11px!important;font-size:16px!important;background:linear-gradient(135deg,#f59e0b,#ea580c)!important;color:#fff!important}
#ltray .lt-go.cf{background:#b91c1c!important;font-size:14px!important}
.sl-rk{color:#1e3a8a}

.sl-row{display:grid;grid-template-columns:auto 1fr auto auto;align-items:center;gap:6px;border:1.5px solid var(--line);border-radius:14px;padding:6px;background:var(--surface)}
.sl-pr{display:inline-block;margin-left:4px;padding:0 6px;border-radius:8px;background:#fde8e8;color:#b42318;font-style:normal;font-weight:700;font-size:11px}
.sl-prn{color:#b42318}.sl-mk{display:block;margin-top:4px;color:#1f8a4c!important}
.sl-dup{margin:10px 0;padding:10px;border:2px solid #b42318;border-radius:14px;background:#fff5f5}.sl-dup ul{margin:6px 0 8px 18px;padding:0;font-size:13px}.sl-dupb{display:grid;gap:6px}
.sl-row.sel{border-color:var(--haldi)}.sl-row.flash{animation:slfl .9s ease}@keyframes slfl{0%{background:var(--haldi);}100%{}}
.sl-tl{border:0;background:none;padding:0}.sl-nm{min-width:0;display:grid}.sl-nm b{font-size:15px;line-height:1.15;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sl-nm span{font-size:12px;color:var(--muted)}.sl-nm em{font-style:normal;color:var(--chili);font-weight:700}
.sl-n{display:flex;align-items:center;border:2px solid var(--line);border-radius:12px;overflow:hidden}
.sl-n button{border:0;background:var(--bg);color:var(--ink);width:30px;height:38px;font-size:18px;font-weight:800}
.sl-n input{width:46px;border:0;text-align:center;font-weight:800;font-size:18px;background:var(--surface);color:var(--ink);padding:0}
.sl-x{border:0;background:none;color:var(--muted);font-size:18px;width:26px}
.sl-dt{grid-column:1/-1;display:flex;gap:6px;flex-wrap:wrap}.sl-dt label{display:flex;align-items:center;gap:4px;font-size:12px;color:var(--muted)}
.sl-dt input{border:1.5px solid var(--line);border-radius:8px;padding:3px 6px;background:var(--bg);color:var(--ink)}
.sl-empty{display:grid;gap:4px;text-align:center;padding:14px 8px;border:2px dashed var(--line);border-radius:14px}.sl-empty span{font-size:13px;color:var(--muted);line-height:1.6}
.sl-sum{display:flex;justify-content:space-between;align-items:center;gap:6px}.sl-sum:empty{display:none}
.sl-pv{display:grid;gap:8px}.sl-pvh{display:flex;justify-content:space-between;align-items:baseline}
.sl-sz,.sl-sty{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;margin:0}.sl-sz .chip,.sl-sty .chip{flex:none}
.lprev canvas{max-width:100%;height:auto;display:block;margin:0 auto;background:#fff;border-radius:6px;box-shadow:0 2px 10px rgba(0,0,0,.25)}
.sl-go{width:100%;font-size:19px!important;padding:15px!important}.sl-go:disabled{opacity:.55}
.sl-done{text-align:center;font-weight:700;margin:6px 0;color:var(--leaf)}
.sl-ask .sl-askpv{width:100%;max-width:320px;margin:0 auto;display:block;background:#fff;border-radius:6px;box-shadow:0 2px 8px rgba(0,0,0,.25)}
.sl-qk{display:flex;gap:6px}.sl-qk button{flex:1;border:1.5px solid var(--line);background:var(--bg);color:var(--ink);border-radius:10px;padding:8px 0;font-weight:800;font-size:15px}
.sl-set{display:grid;gap:10px}.sl-t{font-size:15px}
.sl-thumbs{display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:8px}
.sl-thumbs button{border:2px solid var(--line);border-radius:12px;background:var(--bg);padding:6px;display:grid;gap:4px;color:var(--ink);font-weight:700;font-size:13px}
.sl-thumbs button[aria-pressed="true"]{border-color:var(--haldi);box-shadow:0 0 0 2px var(--haldi)}
.sl-thumbs img{width:100%;background:#fff;border-radius:4px;display:block}
.sl-tg{display:flex;flex-wrap:wrap;gap:6px}
.sl-sw{display:flex;align-items:center;gap:6px;border:1.5px solid var(--line);border-radius:20px;padding:6px 10px;font-size:14px;font-weight:700;color:var(--muted)}
.sl-sw.on{border-color:var(--leaf);color:var(--ink);background:var(--ok-bg)}.sl-sw input{width:18px;height:18px;margin:0}
.sl-big canvas{width:100%;max-width:420px}
.mk-lbl{width:100%;margin:2px 0 8px;border:1.5px dashed var(--haldi);background:transparent;color:inherit;border-radius:12px;padding:9px;font-weight:800;font-size:14px}
`;document.head.appendChild(css);

bindBill();SL.bind();bindSettings();
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>{try{SL.drawPrev();SL.drawSetPrev()}catch(e){}});
})();
