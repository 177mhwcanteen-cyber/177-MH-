/* 177 MH — ⚡ तेज़ पर्ची (04-12-2026, विक्रम जी: "बिलिंग फास्ट हो, जल्दी प्रिंट हो, और नया APK भी न डालना पड़े")
   ब्योरा: docs/तेज़-पर्ची-प्रॉम्प्ट-04-12.txt · जाँच: tests/polish.py
   पहले पूरी पर्ची एक तस्वीर (raster) बनकर जाती थी ≈ 40-45 KB — पुराना APK 42 KB/सेकंड भेजता है, प्रिंटर उतनी तेज़ छाप नहीं पाता →
   बीच की पट्टी गिरती थी (आधी लाइन, QR में लकीर) और छपाई धीमी (पूरा कागज़ गर्म करना)।
   अब: 2 इंच की पर्ची (English) = प्रिंटर के अपने अक्षर (ESC/POS text) ≈ 1-2 KB + QR अलग (तस्वीर ≈ 6 KB, या प्रिंटर का अपना QR ≈ 150 B)।
   10-20 गुना कम डेटा → कुछ गिरता नहीं, पर्ची तुरंत निकलती है — किसी APK के बिना (बस "ऐप अपडेट करें")।
   हिंदी टोकन (रसोई) वैसा ही तस्वीर में नीचे जुड़ता है। संस्था चालान/3 इंच/WhatsApp-PDF वाला बिल वैसा ही (तस्वीर)।
   कुछ भी गड़बड़ (बनाने में) → अपने-आप पुराना तरीका — बिल कभी नहीं अटकता। window.SFP */
(function(){"use strict";
const SFP=window.SFP={};
const ls={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}}};
SFP.on=()=>ls.get("se_fastprn")!=="0";                      /* पहले से चालू; 🖨️ प्रिंटर-शीट में बंद */
SFP.qrMode=()=>({img:1,img4:1,native:1}[ls.get("se_qrmode")]?ls.get("se_qrmode"):"img");   /* img = तस्वीर (हर प्रिंटर), img4 = चौथाई डेटा, native = प्रिंटर का QR */

/* ---------- बाइट जोड़ना ---------- */
function Buf(){const a=[];return {a,
  raw:(...b)=>{b.forEach(x=>Array.isArray(x)||x instanceof Uint8Array?a.push(...x):a.push(x))},
  txt:t=>{for(const ch of asc(t))a.push(ch.charCodeAt(0))}}}
/* सिर्फ़ ASCII (प्रिंटर के अक्षर) — ₹ → Rs, देवनागरी हटे, ×/·/★ सादे */
function asc(t){return String(t==null?"":t).replace(/₹\s*/g,"Rs.").replace(/[×✕]/g,"x").replace(/[·•]/g,"-").replace(/[★✦]/g,"*").replace(/[–—]/g,"-").replace(/[‘’]/g,"'").replace(/[“”]/g,'"')
  .replace(/[ऀ-ॿ]+/g,"").replace(/[^\x20-\x7e\n]/g,"")}
const pad=(t,n,right)=>{t=String(t);if(t.length>=n)return t.slice(0,n);return right?" ".repeat(n-t.length)+t:t+" ".repeat(n-t.length)};
function wrapTxt(t,n){t=asc(t).replace(/ {2,}/g," ").trim();const out=[];let cur="";t.split(" ").forEach(w=>{while(w.length>n){if(cur){out.push(cur);cur=""}out.push(w.slice(0,n));w=w.slice(n)}
  if(!w)return;if(!cur)cur=w;else if((cur+" "+w).length<=n)cur+=" "+w;else{out.push(cur);cur=w}});if(cur)out.push(cur);return out.length?out:[""]}
const mny=v=>{const n=Math.round((+v||0)*100)/100;return "Rs."+(Number.isInteger(n)?n:n.toFixed(2))};

/* ---------- तस्वीर (raster) — सिर्फ़ जितना काला हिस्सा, बाएँ-दाएँ खाली बाइट नहीं ---------- */
function rasterBytes(cv,mode){/* mode 0 = सामान्य, 3 = दोगुना चौड़ा+ऊँचा (डेटा ¼) */
  const W=cv.width,H=cv.height,d=cv.getContext("2d").getImageData(0,0,W,H).data,bw=(W+7)>>3,out=[];
  for(let y0=0;y0<H;y0+=24){const h=Math.min(24,H-y0),blk=[];let ink=false;
    for(let yy=0;yy<h;yy++)for(let xb=0;xb<bw;xb++){let v=0;for(let bit=0;bit<8;bit++){const xx=xb*8+bit;if(xx>=W)continue;const i=((y0+yy)*W+xx)*4;if(d[i+3]>100&&d[i]*.3+d[i+1]*.59+d[i+2]*.11<150)v|=0x80>>bit}if(v)ink=true;blk.push(v)}
    if(!ink){out.push(0x1b,0x4a,h*(mode===3?2:1));continue}   /* पूरी सफ़ेद पट्टी = सिर्फ़ कागज़ आगे (ESC J) — डेटा नहीं */
    out.push(0x1d,0x76,0x30,mode||0,bw&255,bw>>8,h&255,h>>8);for(const v of blk)out.push(v)}
  return out}
/* QR: SF.qrCanvas (साफ़ पिक्सल, हर मॉड्यूल 1 पिक्सल) → पूरे डॉट वाले मॉड्यूल में, बीच में */
function qrRaster(qr,W,quad){const n=qr.width,target=Math.round(W*.62);let m=Math.max(2,Math.floor(target/n));if(quad){m=Math.max(1,Math.floor(m/2))}
  /* बीच में रखने को बाएँ खाली बाइट; दाएँ का खाली हिस्सा भेजते ही नहीं (डेटा कम) */
  const Wc=quad?W/2:W,s=n*m,off=Math.floor((Wc-s)/2/8)*8,c=document.createElement("canvas");c.width=Math.min(Wc,Math.ceil((off+s)/8)*8);c.height=s;const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,c.width,s);x.imageSmoothingEnabled=false;
  x.drawImage(qr,off,0,s,s);return rasterBytes(c,quad?3:0)}
/* प्रिंटर का अपना QR (GS ( k) — मॉडल 2, ECL Q */
function qrNative(text,W){const d=[...new TextEncoder().encode(text)],L=d.length+3,m=W>=576?8:6;
  return [0x1b,0x61,1,0x1d,0x28,0x6b,4,0,0x31,0x41,0x32,0,0x1d,0x28,0x6b,3,0,0x31,0x43,m,0x1d,0x28,0x6b,3,0,0x31,0x45,0x32,0x1d,0x28,0x6b,L&255,L>>8,0x31,0x50,0x30,...d,0x1d,0x28,0x6b,3,0,0x31,0x51,0x30]}

/* ---------- पर्ची बनाना (classic 2 इंच जैसी) ---------- */
SFP.build=function(b,o){o=o||{};SFP._txtNo=null;const R=window.SRc,sc=R&&R.slimCfg?R.slimCfg():{show:{}},sh=sc.show||{};
  const W=(window.SE&&SE.printer&&SE.printer.width)||384,COLS=W>=576?48:32,B=Buf();
  const ESC=0x1b,GS=0x1d,AL=n=>B.raw(ESC,0x61,n),BOLD=n=>B.raw(ESC,0x45,n?1:0),SIZE=n=>B.raw(GS,0x21,n),INV=n=>B.raw(GS,0x42,n?1:0),FONTB=n=>B.raw(ESC,0x4d,n?1:0);
  const LN=t=>{B.txt(t);B.raw(0x0a)},C=(t,size,bold)=>{AL(1);if(bold)BOLD(1);if(size)SIZE(size);const w=size&0xf0?COLS/2:COLS;wrapTxt(t,w).forEach(LN);if(size)SIZE(0);if(bold)BOLD(0);AL(0)};
  const DASH=()=>LN("-".repeat(COLS)),LR=(l,r)=>{l=asc(l);r=asc(r);const sp=COLS-r.length;LN(pad(l,Math.max(0,sp-1))+" "+r)};
  B.raw(0x18,ESC,0x40,ESC,0x74,0,ESC,0x32);                         /* 09-12: CAN = प्रिंटर में अटका पुराना कचरा साफ़ → रीसेट, अंग्रेज़ी अक्षर, सामान्य पंक्ति-दूरी */
  const shop=String(sc.shop||(R&&R.cfg&&R.cfg().slimShop)||"177 MH CANTEEN").toUpperCase();
  C(shop,0x11,1);
  try{const cfg=R&&R.cfg?R.cfg():{};if(sh.tag&&cfg.tag)C(R.en(String(cfg.tag)));if(sh.addr&&cfg.addr)C(R.en(String(cfg.addr)))}catch(e){}
  DASH();
  const dt=String(o.date||"").replace(/\s+/g," ").replace(/(\d\d-\d\d-)\d\d(\d\d)/,"$1$2");
  LR("Bill: "+(b.no||""),dt);
  if(sh.vip&&o.vip)C("** VIP CUSTOMER **",0,1);   /* 09-12: उल्टा रंग (काली भराई) नहीं — सिर्फ़ मोटे अक्षर */
  else if(o.custTag&&!o.vip)C(String(R&&R.en?R.en(String(o.custTag)):o.custTag).replace(/^[^A-Za-z0-9₹]+/,""),0,1);
  DASH();
  const L=b.lines||[],AMW=8,QW=COLS>=48?14:10,NW=COLS-AMW-QW-1;
  const qf=l=>+l.pcs>0?l.pcs+" pc":l.unit==="pl"?String(Math.round(+l.qty*100)/100):asc(R&&R.en?R.en((o.fq?o.fq(l.qty,l.unit):String(l.qty)).replace(" कि.ग्रा"," kg")):String(l.qty)).replace(/\s+/g,"");
  const plate=l=>{const t=window.SFF&&SFF.plateTag?SFF.plateTag(l):"";return t&&!/\b(HALF|FULL)\b/i.test(String(l.name||""))?t:""};
  const nm=l=>{let t=R&&R.slimName?R.slimName(l.name):String(l.name||"");const p=plate(l);return asc(t+(p?" "+p:""))};
  BOLD(1);LN(pad("ITEM",NW)+" "+pad("QTYxRATE",QW,true)+pad("AMT",AMW,true));BOLD(0);
  const SG=(sh.seg!==0&&typeof billSegs==="function")?billSegs(L):null,SEGON=!!(SG&&SG.length>1);
  const row=(l,i)=>{const q=qf(l)+(l.free?" FREE":"x"+String(mny(+l.pcs>0&&+l.pcRate>0?l.pcRate:l.rate)).replace("Rs.","")),am=mny(l.amt);let n=(sh.sr?(i+1)+". ":"")+nm(l);
    const right=pad(asc(q),QW,true)+pad(asc(am),AMW,true);
    /* 09-12: नाम सामान्य अक्षर (bold = दो बार गर्म = धीमा) */
    if(n.length<=NW){B.txt(pad(n,NW)+" ");B.txt(right);B.raw(0x0a)}
    else{const ws=wrapTxt(n,COLS);ws.slice(0,2).forEach(LN);LN(" ".repeat(COLS-right.length)+right)}};
  let k=0;(SEGON?SG:[{lines:L}]).forEach(g=>{if(SEGON){BOLD(1);const l="== "+asc(g.en||"")+" ",r=" "+asc(mny(g.sum));B.txt(l+"=".repeat(Math.max(1,COLS-l.length-r.length))+r);BOLD(0);B.raw(0x0a)}/* 09-12: काली पट्टी नहीं, === लकीर */g.lines.forEach(l=>row(l,k++))});
  DASH();
  const n=L.length,pc=L.reduce((a,l)=>a+(l.unit==="kg"||l.unit==="g"?1:(+l.qty||0)),0),cnt=n+" item"+(n>1?"s":"")+(pc>n?" - "+Math.round(pc)+" pcs":"");
  if(b.disc>0)LR("Discount","-"+mny(b.disc));
  if(sh.count)LN(cnt);
  AL(2);BOLD(1);SIZE(0x11);B.txt("TOTAL "+mny(b.total));SIZE(0);BOLD(0);B.raw(0x0a);AL(0);
  if(sh.saved&&o.saved>0)C("You saved "+mny(o.saved)+" on MRP",0,1);
  if(sh.points&&o.points&&o.points.left!=null)C("Your points: "+o.points.left);
  const p=b.pay;if(sh.pay&&p&&o.paid!==false){const parts=[p.upi?"UPI "+mny(p.upi):"",p.cash?"Cash "+mny(p.cash):"",p.udhar?"Credit "+mny(p.udhar):""].filter(Boolean);if(parts.length)C((p.udhar&&!p.upi&&!p.cash?"":"PAID - ")+parts.join(" - "),0,1)}
  if(o.qr){DASH();C(o.qrLabel||"SCAN & PAY",0,1);const qm=SFP.qrMode();
    if(qm==="native"&&o.qr.dataset&&o.qr.dataset.text){B.raw(qrNative(o.qr.dataset.text,W));B.raw(0x0a);AL(0)}
    else if(o.qr.dataset&&o.qr.dataset.crisp){B.raw(qrRaster(o.qr,W,qm==="img4"))}
    else{const c=document.createElement("canvas"),s=Math.round(W*.62);c.width=W;c.height=s;const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,W,s);x.imageSmoothingEnabled=false;x.drawImage(o.qr,(W-s)>>1,0,s,s);B.raw(rasterBytes(c,0))}
    if(o.upi){FONTB(1);C("UPI: "+o.upi);FONTB(0)}}
  else DASH();
  if(sh.phone&&o.phone)C("Order on WhatsApp: "+o.phone,0,1);
  if(sh.biller&&b.byName)C("Billed by: "+(R&&R.en?R.en(String(b.byName)):b.byName));
  if(sh.lines)(sc.lines||[]).filter(t=>String(t||"").trim()).forEach(t=>C(String(t).trim(),0,1));
  if(sh.thanks!==0)C("Thank you! Visit again",0,1);
  B.raw(ESC,0x64,4,GS,0x56,0x42,0);
  /* 🎟️ 09-12 (विक्रम जी): सादा टोकन = प्रिंटर के अक्षर, इसी काम में (Bluetooth दोबारा नहीं जुड़ता, कोई इंतज़ार नहीं, काली भराई नहीं) */
  const tokOn=o.kot&&b.tok&&b.mode!=="inst"&&window.SFF&&R&&R.kot,raster=tokOn&&R.tokTheme&&R.tokTheme()!=="txt";
  if(tokOn&&!raster&&R.kotTxt){try{const T=R.kotTxt(b,o,COLS);if(T){B.raw(ESC,0x40,ESC,0x74,0,ESC,0x32);
      /* 10-12: सामान मोटे हिंदी अक्षरों में (छोटी कसी तस्वीर, काली भराई नहीं) — न बने तो अंग्रेज़ी पंक्तियाँ */
      let hiOk=false;
      for(const r of T){if(r.hiBlock){try{const hb=R.kotHiBlock&&R.kotHiBlock(b,W);if(hb){B.raw(rasterBytes(hb,0));hiOk=true;SFP.lastTokHi=hb.width+"x"+hb.height}}catch(e){console.warn("kotHi",e)}continue}
        if(r.en&&hiOk)continue;if(r.big){AL(1);BOLD(1);SIZE(0x33);B.txt(r.t);SIZE(0);BOLD(0);B.raw(0x0a);AL(0)}else{if(r.b)BOLD(1);LN(r.t);if(r.b)BOLD(0)}}
      B.raw(ESC,0x64,4,GS,0x56,0x42,0);SFP.lastTokTxt=T.length;SFP._txtNo=b.no}}catch(e){console.warn("kotTxt",e)}}
  /* 🎪 30-12 (विक्रम जी): मेले के हर आइटम का अलग टोकन, ✂ लकीर के साथ — इसी काम में */
  if(tokOn&&window.SML&&SML.tokPrint){try{if(SML.tokPrint(b,{B,LN,C,LR,raster:c=>B.raw(rasterBytes(c,0)),W,COLS})){B.raw(ESC,0x64,4,GS,0x56,0x42,0);SFP._txtNo=b.no}}catch(e){console.warn("melaTok",e)}}
  /* पुराना: तस्वीर वाला टोकन (मालिक ने खुद चुना हो) — अलग छपाई-काम */
  const parts=[new Uint8Array(B.a)];
  if(raster){try{const t=(R.kot1||R.kot)(b,o,W);if(t){parts.push(new Uint8Array([ESC,0x40,...rasterBytes(t,0),ESC,0x64,4,GS,0x56,0x42,0]))}}catch(e){}}
  return parts.length===1?parts[0]:Object.assign(parts[0],{more:parts.slice(1)})};
SFP.parts=u=>[u,...(u.more||[])];
SFP.TOK_WAIT=[1200,1500,2500];   /* टोकन भेजने से पहले रुकना (ms) — हर नाकाम कोशिश के बाद अगला */
const b64=u8=>{let s="";for(let i=0;i<u8.length;i+=0x8000)s+=String.fromCharCode.apply(null,u8.subarray(i,i+0x8000));return btoa(s)};
SFP.b64=b64;
/* 12-12 रात: 🛵 ऑनलाइन ऑर्डर की पर्ची (se-orail.js) इन्हीं औज़ारों से बनती है */
SFP.U={Buf,asc,pad,wrapTxt,qrRaster,qrNative,mny};

/* ---------- छपाई में जोड़ना: 2 इंच की पर्ची (संस्था नहीं), ESC/POS प्रिंटर, सीधी छपाई ---------- */
SFP.use=(b,o)=>!!(SFP.on()&&o&&o.slim&&b&&b.mode!=="inst"&&window.SE&&SE.canDirect&&SE.canDirect("bill")&&SE.printer&&SE.printer.addr&&SE.printer.type!=="tspl");
function hook(){if(!window.SE||!SE._printReceipt||SE._printReceipt._sfp)return false;const orig=SE._printReceipt;
  const f=async function(b,o){if(SFP.use(b,o)){let data=null;try{const ps=SFP.parts(SFP.build(b,o));data=ps.map(b64);SFP.last={no:b&&b.no,bytes:ps.map(p=>p.length)}}catch(e){console.warn("fastprint",e);data=null}
      if(data){await SE.rawPrint(SE.printer.addr,data[0],"bill");if(SFP._txtNo!=null&&SFP._txtNo===(b&&b.no))SFP.lastTok={no:b&&b.no,ok:1,txt:1};
        /* 🎟️ टोकन अलग काम। 05-12 (विक्रम जी: "बिल छपता है, टोकन दोबारा दबाने पर"): 0.45 s में प्रिंटर का Bluetooth अभी छूटा नहीं होता
           → जुड़ना फेल → टोकन चुपचाप गायब। अब 1.2 s रुककर भेजो, न जुड़े तो 3 बार तक फिर (बढ़ते इंतज़ार से); टोकन की गलती से बिल दोबारा नहीं छपता */
        for(const d of data.slice(1)){let ok=0;for(const w of SFP.TOK_WAIT){await new Promise(r=>setTimeout(r,w));try{await SE.rawPrint(SE.printer.addr,d,"bill");ok=1;break}catch(e){SFP.lastTokErr=String(e&&(e.message||e.msg)||e)}}
          SFP.lastTok={no:b&&b.no,ok};if(!ok){if(typeof toast==="function")setTimeout(()=>toast("🎟️ टोकन नहीं छपा — प्रिंटर देखकर दोबारा 🖨️ दबाएँ"),600);try{window.SEW&&SEW.report&&SEW.report("टोकन नहीं छपा: "+(SFP.lastTokErr||""),{bill:b&&b.no})}catch(x){}}}
        return SE.isNative?"bt":"serial"}}   /* छपाई की गलती (प्रिंटर नहीं जुड़ा) ऊपर जाती है — दोबारा नहीं छापते */
    return orig.call(this,b,o)};f._sfp=1;SE._printReceipt=f;return true}

/* ---------- 🖨️ प्रिंटर-शीट में: तेज़ पर्ची चालू/बंद + QR का तरीका + QR जाँच ---------- */
/* 12-12 (विक्रम जी: बिल छपाई धीमी): भेजने की रफ़्तार चुनना (पहले कोई बटन नहीं था, हमेशा 🐢) + पिछली पर्ची में कितना समय (नया APK: जुड़ना/भेजना) */
SFP.pace=()=>({safe:1,mid:1,fast:1}[ls.get("se_prnPace")]?ls.get("se_prnPace"):"safe");
SFP.lastTxt=()=>{let x=null;try{x=JSON.parse(ls.get("se_prnLast")||"null")}catch(e){}if(!x||x.ms==null)return "पिछली पर्ची का समय: अभी कोई छपाई नहीं";
  const s=v=>(Math.round(v/100)/10)+" से.";return "पिछली पर्ची: "+s(x.ms)+(x.conn!=null?" ("+(x.reuse?"पहले से जुड़ा":"जुड़ना "+s(x.conn))+" · भेजना "+s(x.send)+")":"")+(x.kb?" · "+x.kb+" KB":"")};
function prnUI(){const s=document.querySelector(".prn-sh");if(!s||s.querySelector(".sfp-box"))return;const t=s.querySelector("[data-prntest2]");if(!t)return;
  const qm=SFP.qrMode(),pc=SFP.pace(),d=document.createElement("div");d.className="sfp-box";
  d.innerHTML=`<label class="chk"><input type="checkbox" data-sfpon ${SFP.on()?"checked":""}> ⚡ तेज़ पर्ची — प्रिंटर के अपने अक्षर (10-20 गुना कम डेटा, लाइन कभी नहीं कटती)</label>
  <div class="sfp-q"><span class="note">QR कैसे छपे:</span><button type="button" class="chip" data-sfpq="img" aria-pressed="${qm==="img"}">A तस्वीर</button><button type="button" class="chip" data-sfpq="img4" aria-pressed="${qm==="img4"}">B हल्की तस्वीर</button><button type="button" class="chip" data-sfpq="native" aria-pressed="${qm==="native"}">C प्रिंटर का QR</button></div>
  <button type="button" class="big ghost" data-sfpqtest>🧪 QR जाँच — A, B, C तीनों छापें</button>
  <p class="note" style="margin:2px 0 0">जाँच-पर्ची में जो QR साफ़ छपे और फोन से स्कैन हो, वही चुनें (C सबसे तेज़ — पर कुछ प्रिंटर में नहीं चलता)।</p>
  <div class="sfp-q"><span class="note">भेजने की रफ़्तार:</span>${[["safe","🐢 पक्की"],["mid","⚖️ बीच"],["fast","⚡ तेज़"]].map(([k,l])=>`<button type="button" class="chip" data-sfpp="${k}" aria-pressed="${pc===k}">${l}</button>`).join("")}</div>
  <p class="note" style="margin:2px 0 0">तेज़ चुनने के बाद पर्ची में अधूरी लाइन या QR में लकीर दिखे तो वापस 🐢 पक्की।</p>
  <p class="note sfp-last" style="margin:2px 0 0">${SFP.lastTxt()}</p>`;
  t.before(d)}
document.addEventListener("change",e=>{const c=e.target.closest("[data-sfpon]");if(c){ls.set("se_fastprn",c.checked?"1":"0");if(typeof toast==="function")toast(c.checked?"⚡ तेज़ पर्ची चालू":"तस्वीर वाली पर्ची")}});
document.addEventListener("click",async e=>{const pp=e.target.closest("[data-sfpp]");if(pp){ls.set("se_prnPace",pp.dataset.sfpp);document.querySelectorAll("[data-sfpp]").forEach(b=>b.setAttribute("aria-pressed",String(b===pp)));if(typeof toast==="function")toast("भेजने की रफ़्तार: "+pp.textContent);return}
  const q=e.target.closest("[data-sfpq]");if(q){ls.set("se_qrmode",q.dataset.sfpq);document.querySelectorAll("[data-sfpq]").forEach(b=>b.setAttribute("aria-pressed",String(b===q)));if(typeof toast==="function")toast("QR: "+q.textContent);return}
  if(e.target.closest("[data-sfpqtest]")){try{if(!SE.printer.addr)throw {msg:"पहले ऊपर से प्रिंटर चुनें"};const qr=SF.qrCanvas(1,"TEST");if(!qr)throw {msg:"UPI नहीं मिला"};const W=SE.printer.width||384,B=Buf();
      B.raw(0x1b,0x40);[["A","img"],["B","img4"],["C","native"]].forEach(([n,m])=>{B.raw(0x1b,0x61,1,0x1b,0x45,1);B.txt("--- QR "+n+" ---");B.raw(0x1b,0x45,0,0x0a);
        B.raw(m==="native"?qrNative(qr.dataset.text,W):qrRaster(qr,W,m==="img4"));B.raw(0x0a,0x1b,0x61,0)});B.raw(0x1b,0x64,4,0x1d,0x56,0x42,0);
      await SE.rawPrint(SE.printer.addr,b64(new Uint8Array(B.a)),"bill");if(typeof toast==="function")toast("🧪 तीनों QR छप रहे हैं — जो स्कैन हो वही चुनें")}
    catch(err){if(typeof toast==="function")toast(err.msg||("नहीं छपा: "+(err.message||"")))}}});
const st=document.createElement("style");st.textContent=`.sfp-box{display:grid;gap:6px;margin:8px 0;padding:10px;border-radius:14px;background:var(--sky-bg,#e8efff)}
.sfp-q{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.sfp-q .chip{min-height:36px}.sfp-q .chip[aria-pressed="true"]{background:var(--ink);color:var(--bg)}`;document.head.appendChild(st);

function boot(){hook();new MutationObserver(()=>{if(!SE._printReceipt||!SE._printReceipt._sfp)hook();prnUI()}).observe(document.body,{childList:true,subtree:false})}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot);else boot();
/* शीट #sheet के अंदर बनती है — उसे भी देखो */
document.addEventListener("click",()=>setTimeout(prnUI,60),true);
})();
