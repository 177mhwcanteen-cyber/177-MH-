/* 🧾 177 MH — 2 इंच (58mm) की छोटी पर्ची: 7 डिज़ाइन + 🎟️ टोकन (KOT) के 7 डिज़ाइन + 🖨️ प्रिंटर-शीट (सबके लिए)  (01-12-2026, विक्रम जी)
   नियम/योजना: docs/फास्ट-फूड-और-बिल-नंबर-प्रॉम्प्ट.txt · सेटिंग settings/main.rcpt.slim (सब फोन पर एक, सिर्फ़ मालिक बदलें)
   • SRc.slim(b,o,w) — se-receipt.js का SE.receiptCanvas इसे तब बुलाता है जब o.slim (सिर्फ़ प्रिंटर; WhatsApp/PDF पूरी रसीद)।
   • बिल में फास्ट फूड (bill.tok) हो और o.kot → पर्ची के नीचे ✂ लाइन + टोकन (SRc.kot)।
   • नई चीज़ जोड़नी हो = SRc.SLIM_SHOW में एक पंक्ति + slim() में उसका एक हिस्सा। */
(function(){
"use strict";
const R=window.SRc;if(!R)return;
const money=R.money,wrap=R.wrap,LS={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
R.SLIM_THEMES=[["classic","1 क्लासिक"],["bold","2 बोल्ड काली पट्टी"],["frame","3 प्रीमियम फ्रेम"],["mart","4 सुपरमार्केट (D-Mart)"],["vip","5 VIP गोल्ड ★"],["mini","6 कम कागज़"],["bigqr","7 बड़ा टोटल + QR"]];
R.SLIM_SHOW=[["vip","★ VIP CUSTOMER पट्टी"],["tag","टैगलाइन"],["addr","📍 पता"],["sr","🔢 क्र. (1, 2, 3…)"],["count","सामान / पीस गिनती"],["seg","🗂️ हिस्से (GROCERY · SWEETS · FAST FOOD…)"],["saved","🎉 MRP से बचत"],["pay","💳 भुगतान का तरीका (PAID · UPI/Cash)"],["points","🎁 ग्राहक के पॉइंट"],["biller","🧑 बिलर का नाम"],["phone","📞 ऑर्डर नंबर (घर बैठे)"],["barcode","🔢 बिल नंबर का बारकोड"],["lines","💬 अपनी लाइनें"],["thanks","🙏 Thank you"]];
/* 🎟️ 02-12: टोकन पर क्या छपे · 📄 2 इंच चालान (संस्था) पर क्या छपे — विक्रम जी: "हर चीज़ के बटन" */
R.TOK_SHOW=[["shop","🏪 दुकान · FAST FOOD"],["rate","₹ भाव / रकम"],["plates","🍽️ कुल प्लेट"],["no","🧾 बिल नंबर"],["time","🕐 समय"],["cut","✂ काटने की लाइन"],["hi","📝 सामान मोटे हिंदी अक्षरों में"],["en","🔤 साथ में अंग्रेज़ी नाम भी"]];
R.CH_SHOW=[["party","🏢 संस्था का नाम (बड़ा)"],["time","📅 तारीख-समय"],["by","🚚 माल लाए"],["sr","🔢 क्र."],["rate","₹ मात्रा × खरीद भाव"],["count","सामान गिनती"],["note","📝 खरीद भाव पर · मुनाफ़ा नहीं"],["barcode","🔢 चालान का बारकोड"],["sign","✍️ लेने वाले के हस्ताक्षर"]];
R.TOK_THEMES=[["txt","⚡ सादा · तेज़ · बिल के साथ (सबसे अच्छा)"],["hi","हिंदी · काली पट्टी (धीमा)"],["box","1 मोटा बॉर्डर"],["double","2 दोहरा बॉर्डर"],["ticket","3 सिनेमा टिकट"],["band","4 काली पट्टी"],["circle","5 गोल नंबर"],["coupon","6 कूपन (डैश)"],["vip","7 VIP ★"]];
const SDEF={theme:"classic",tok:"box",tok2:"txt",shop:"177 MH CANTEEN",show:{vip:1,seg:1,tag:0,addr:0,sr:0,count:1,saved:1,pay:1,points:0,biller:0,phone:0,barcode:0,lines:1,thanks:1},lines:["","",""],
  tk:{shop:1,rate:1,plates:1,no:1,time:1,cut:1,hi:1,en:0},ch:{on:1,party:1,time:1,by:1,sr:1,rate:1,count:1,note:1,barcode:0,sign:1}};
R.slimCfg=function(){let c={};try{c=(R.cfg().slim)||{}}catch(e){}return {...SDEF,...c,show:{...SDEF.show,...(c.show||{})},tk:{...SDEF.tk,...(c.tk||{})},ch:{...SDEF.ch,...(c.ch||{})},lines:[...(c.lines||SDEF.lines),"","",""].slice(0,3)}};
R.saveSlim=function(patch){const cur=R.slimCfg();R.save({slim:{...cur,...patch,show:{...cur.show,...(patch.show||{})},tk:{...cur.tk,...(patch.tk||{})},ch:{...cur.ch,...(patch.ch||{})}}})};
R.chOn=()=>{try{return !!R.slimCfg().ch.on}catch(e){return false}};
const F='"Mukta","Noto Sans","Noto Sans Devanagari",sans-serif',FB='"Baloo 2","Mukta","Noto Sans",sans-serif';
const kotOne=l=>!!(window.SFF&&SFF.isKot(l))&&!(window.SML&&SML.isMl&&SML.isMl(l));/* 🎪 30-12 */
function canvasKit(W){const c=document.createElement("canvas");c.width=W;c.height=5000;const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,W,c.height);x.fillStyle="#000";x.textBaseline="top";return {c,x}}
function crop(c,y){const out=document.createElement("canvas");out.width=c.width;out.height=Math.max(1,Math.ceil(y));out.getContext("2d").drawImage(c,0,0);return out}
const isAscii=t=>/^[\x20-\x7e]+$/.test(String(t||""));

/* ================= 🧾 छोटी पर्ची — 7 डिज़ाइन ================= */
R.slim=function(b,o,widthPx,sc){o=o||{};sc=sc||R.slimCfg();const th=sc.theme||"classic",sh=sc.show;
  const W=widthPx||SE.printer.width,k=W/384,px=n=>Math.round(n*k),fs=n=>Math.round(n*k*(th==="mini"?.86:1));
  const P=Math.round(W*(th==="frame"||th==="vip"?.075:.05)),CW=W-2*P,MID=W/2;
  const {c,x}=canvasKit(W);let y=px(th==="frame"||th==="vip"?14:6);
  const font=(sz,w,fam)=>{x.font=`${w||600} ${sz}px ${fam||F}`};
  const C=(t,sz,w,fam,col)=>{font(sz,w,fam);for(const ln of wrap(x,t,CW)){const tw=x.measureText(ln).width;if(col)x.fillStyle=col;x.fillText(ln,MID-tw/2,y);x.fillStyle="#000";y+=Math.round(sz*1.22)}};
  const fit=(t,max)=>{if(x.measureText(t).width<=max)return t;while(t.length>1&&x.measureText(t+"…").width>max)t=t.slice(0,-1);return t+"…"};
  const DASH=()=>{y+=px(3);for(let i=P;i<W-P;i+=px(9))x.fillRect(i,y,px(5),Math.max(2,px(2)));y+=px(8)};
  const LINE=(h)=>{y+=px(2);x.fillRect(P,y,CW,Math.max(2,px(h||3)));y+=px(8)};
  const DBL=()=>{y+=px(2);x.fillRect(P,y,CW,Math.max(2,px(2)));x.fillRect(P,y+px(5),CW,Math.max(1,px(1.5)));y+=px(12)};
  const cfg=R.cfg(),shop=String(sc.shop||cfg.slimShop||"177 MH CANTEEN").toUpperCase();
  /* ---- ऊपर: दुकान ---- */
  if(th==="bold"){const h=px(54);x.fillRect(0,y,W,h);x.fillStyle="#fff";font(fs(32),800,FB);const tw=x.measureText(shop).width;x.fillText(fit(shop,W-2*P),Math.max(P,MID-tw/2),y+px(9));x.fillStyle="#000";y+=h+px(8)}
  else if(th==="vip"){C("★  "+shop+"  ★",fs(27),800,FB);C("P R E M I U M   B I L L",fs(12),700);DBL()}
  else if(th==="frame"){C(shop,fs(30),800,FB);C("✦  ✦  ✦",fs(12),700);}
  else if(th==="mart"){C(shop,fs(30),800,FB);C("CASH MEMO",fs(13),800)}
  else{C(shop,fs(th==="mini"?28:34),800,FB);y-=px(2)}
  if(sh.tag&&cfg.tag)C(R.en(String(cfg.tag)),fs(13),600);
  if(sh.addr&&cfg.addr)C(R.en(String(cfg.addr)),fs(13),600);
  if(th!=="vip"&&th!=="bold")LINE(th==="mini"?2:3);
  /* ---- बिल नं + समय ---- */
  const dt=String(o.date||"").replace(/\s+/g," ").replace(/(\d\d-\d\d-)\d\d(\d\d)/,"$1$2");
  if(th==="mart"){font(fs(15),700);x.fillText("Bill No: "+(b.no||""),P,y);y+=fs(20);x.fillText("Date: "+dt,P,y);y+=fs(22)}
  else{font(fs(17),700);const l="Bill: "+(b.no||""),rw=x.measureText(dt).width;x.fillText(fit(l,CW-rw-px(8)),P,y);x.fillText(dt,W-P-rw,y);y+=fs(22)}
  /* ---- VIP ---- */
  if(sh.vip&&o.vip){const t="★ VIP CUSTOMER ★";
    if(th==="mini")C(t,fs(15),800);
    else if(th==="frame"||th==="vip"){const h=px(30);x.lineWidth=Math.max(2,px(2));x.strokeRect(P+px(10),y,CW-px(20),h);if(th==="vip")x.strokeRect(P+px(14),y+px(4),CW-px(28),h-px(8));font(fs(16),800,FB);const tw=x.measureText(t).width;x.fillText(t,MID-tw/2,y+px(5));y+=h+px(6)}
    else{const h=px(28);x.fillRect(P,y,CW,h);x.fillStyle="#fff";font(fs(18),800,FB);const tw=x.measureText(t).width;x.fillText(t,MID-tw/2,y+px(4));x.fillStyle="#000";y+=h+px(4)}}
  else if(o.custTag&&!o.vip)C(R.en(String(o.custTag)).replace(/^[^A-Za-z0-9₹]+/,""),fs(16),800);
  DASH();
  /* ---- सामान ---- */
  const L=b.lines||[],qf=l=>l.unit==="pl"?String(Math.round(+l.qty*100)/100):R.en((o.fq?o.fq(l.qty,l.unit):String(l.qty)).replace(" कि.ग्रा"," kg")).replace(/\s+/g,"");
  const plate=l=>{const t=window.SFF&&SFF.plateTag?SFF.plateTag(l):"";return t&&!/\b(HALF|FULL)\b/i.test(String(l.name||""))?t:""};
  /* 🗂️ 03-12: हिस्से (2+ हों तभी) — काली पट्टी "GROCERY ₹x", फास्ट फूड आख़िर; क्र. लगातार */
  const SG=(sh.seg!==0&&typeof billSegs==="function")?billSegs(L):null,SEGON=!!(SG&&SG.length>1);const SEQ=[];{let n=0;(SEGON?SG:[{lines:L}]).forEach(g=>{if(SEGON)SEQ.push({h:g});g.lines.forEach(l=>SEQ.push({l,i:n++}))})}
  const segH=g=>{const h=fs(24);y+=px(2);x.save();x.fillStyle="#000";x.fillRect(P,y,W-2*P,h);x.fillStyle="#fff";font(fs(14),800);const ty=y+(h-fs(14)*1.15)/2;x.fillText(g.en,P+px(6),ty);const t=money(g.sum),tw=x.measureText(t).width;x.fillText(t,W-P-px(6)-tw,ty);x.restore();y+=h+px(6)};
  if(th==="mart"){font(fs(13),800);x.fillText("ITEM",P,y);{const t="AMOUNT";x.fillText(t,W-P-x.measureText(t).width,y)}y+=fs(18);
    SEQ.forEach(sq=>{if(sq.h){segH(sq.h);return}const l=sq.l,i=sq.i;font(fs(17),700);const nm=(i+1)+". "+R.slimName(l.name)+(plate(l)?" ("+plate(l)+")":"");wrap(x,nm,CW).slice(0,2).forEach(t=>{x.fillText(t,P,y);y+=fs(21)});
      font(fs(15),600);const q="   "+qf(l)+(l.free?"  FREE":" x "+money(l.rate).replace("₹","")),am=money(l.amt);const qw=x.measureText(q).width;x.fillText(q,P,y);
      font(fs(17),800);const aw=x.measureText(am).width;x.fillText(am,W-P-aw,y);
      font(fs(13),600);for(let d=P+qw+px(6);d<W-P-aw-px(6);d+=px(7))x.fillRect(d,y+fs(11),px(2),px(2));y+=fs(24)})}
  else{const sz=fs(18),c3=W-P;font(sz,800);const amW=Math.max(x.measureText("₹0000").width,...L.map(l=>x.measureText(money(l.amt)).width)),c2=c3-amW-px(10);
    if(th!=="mini"){font(fs(13),800);x.fillText("ITEM",P,y);{const t="QTY × RATE";x.fillText(t,c2-x.measureText(t).width,y)}{const t="AMT";x.fillText(t,c3-x.measureText(t).width,y)}y+=fs(19)}
    SEQ.forEach(sq=>{if(sq.h){segH(sq.h);return}const l=sq.l,li=sq.i;const am=money(l.amt),q=qf(l)+(l.free?" FREE":"×"+money(l.rate).replace("₹",""));font(sz,800);x.fillText(am,c3-x.measureText(am).width,y);
      font(fs(15),600);const qw=x.measureText(q).width,room=c2-qw-P-px(8),nm=(sh.sr?(li+1)+". ":"")+R.slimName(l.name)+(plate(l)?" · "+plate(l):"");font(sz,700);
      const nl=wrap(x,nm,Math.max(room,CW*.45));let yy=y;nl.slice(0,3).forEach((t,j)=>{font(sz,700);x.fillText(j===2&&nl.length>3?fit(t+"…",room):t,P,yy);if(j<Math.min(nl.length,3)-1)yy+=Math.round(sz*1.2)});
      font(fs(15),600);x.fillText(q,c2-qw,yy+px(2));y=yy+Math.round(sz*1.36)})}
  DASH();
  /* ---- कुल ---- */
  const n=L.length,pc=L.reduce((a,l)=>a+(l.unit==="kg"||l.unit==="g"?1:(+l.qty||0)),0),cnt=n+" item"+(n>1?"s":"")+(pc>n?" · "+Math.round(pc)+" pcs":"");
  if(th==="bigqr"){if(sh.count)C(cnt,fs(14),700);C("TOTAL",fs(16),800);C(money(b.total),fs(52),800,FB)}
  else if(th==="bold"){const h=px(50);x.fillRect(P,y,CW,h);x.fillStyle="#fff";font(fs(15),700);if(sh.count)x.fillText(cnt,P+px(8),y+px(17));font(fs(30),800,FB);const t="TOTAL "+money(b.total),tw=x.measureText(t).width;x.fillText(t,W-P-px(8)-tw,y+px(8));x.fillStyle="#000";y+=h+px(8)}
  else if(th==="mart"){font(fs(15),700);if(b.disc>0){const t="Discount -"+money(b.disc);x.fillText(t,W-P-x.measureText(t).width,y);y+=fs(20)}
    if(sh.count){x.fillText(cnt,P,y+px(10))}font(fs(28),800,FB);const t="TOTAL "+money(b.total),tw=x.measureText(t).width;x.fillText(t,W-P-tw,y);y+=fs(36);LINE(2)}
  else{font(fs(15),700);if(sh.count)x.fillText(cnt,P,y+px(12));font(fs(th==="mini"?28:32),800,FB);const t="TOTAL "+money(b.total),tw=x.measureText(t).width;x.fillText(t,W-P-tw,y);y+=fs(40)}
  if(sh.saved&&o.saved>0)C("🎉 You saved "+money(o.saved)+" on MRP",fs(15),700);
  const p=b.pay;if(sh.points&&o.points&&o.points.left!=null)C("🎁 Your points: "+o.points.left,fs(15),700);
  if(sh.pay&&p&&o.paid!==false){const parts=[p.upi?"UPI "+money(p.upi):"",p.cash?"Cash "+money(p.cash):"",p.udhar?"Credit "+money(p.udhar):""].filter(Boolean);if(parts.length)C((p.udhar&&!p.upi&&!p.cash?"":"✔ PAID · ")+parts.join(" · "),fs(16),800)}
  /* ---- QR ---- */
  if(o.qr){th==="vip"?DBL():LINE(th==="mini"?2:3);C(o.qrLabel||"SCAN & PAY",fs(th==="bigqr"?22:19),800);y+=px(6);
    const s0=Math.round(W*({bigqr:.8,mini:.5,frame:.6,vip:.6}[th]||.66)),s=window.SE&&SE.qrFit?SE.qrFit(o.qr,s0):s0;x.imageSmoothingEnabled=false;x.drawImage(o.qr,Math.round(MID-s/2),y,s,s);y+=s+px(6);if(o.upi)C("UPI: "+o.upi,fs(13),600)}
  else if(th!=="mini")DASH();
  /* ---- नीचे ---- */
  if(sh.phone&&o.phone)C("📞 Order on WhatsApp: "+o.phone,fs(15),700);
  if(sh.biller&&b.byName)C("Billed by: "+R.en(String(b.byName)),fs(14),600);
  if(sh.barcode&&b.no&&window.JsBarcode&&isAscii(b.no)){try{const bc=document.createElement("canvas");JsBarcode(bc,String(b.no),{format:"CODE128",width:2,height:px(40),displayValue:false,margin:0,background:"#fff",lineColor:"#000"});
    if(bc.width<=CW){y+=px(4);x.imageSmoothingEnabled=false;x.drawImage(bc,Math.round(MID-bc.width/2),y);y+=bc.height+px(6)}}catch(e){}}
  if(sh.lines)(sc.lines||[]).filter(t=>String(t||"").trim()).forEach(t=>C(String(t).trim(),fs(15),700));
  if(sh.thanks){y+=px(2);C(th==="vip"?"★ Thank you for being our VIP ★":"Thank you! Visit again",fs(th==="mini"?15:17),700)}
  y+=px(th==="frame"||th==="vip"?18:10);
  if(th==="frame"){x.lineWidth=Math.max(2,px(2.5));x.strokeRect(px(5),px(5),W-px(10),y-px(10));x.lineWidth=Math.max(1,px(1));x.strokeRect(px(10),px(10),W-px(20),y-px(20))}
  if(th==="vip"){x.lineWidth=Math.max(2,px(2));x.strokeRect(px(4),px(4),W-px(8),y-px(8));font(px(13),800);for(let yy=px(16);yy<y-px(16);yy+=px(30)){x.fillText("★",px(8),yy);x.fillText("★",W-px(8)-x.measureText("★").width,yy)}}
  return crop(c,y)};

/* ⚡ 09-12-2026 (विक्रम जी: "टोकन बहुत टाइम ले रहा, काला-काला हटाओ, बिल के साथ ही निकले") — सादा टोकन = प्रिंटर के अपने अक्षर,
   बिल के उसी छपाई-काम में (se-fastprint)। पुरानी तस्वीर-डिज़ाइन सिर्फ़ तब जब मालिक ने इस बदलाव के बाद खुद चुनी हो (slim.tokRaster=1)।
   ब्योरा docs/तेज़-बिल-और-सादा-टोकन-प्रॉम्प्ट-09-12.txt */
R.tokTheme=function(){const c=R.slimCfg();return c.tokRaster===1&&c.tok2&&c.tok2!=="txt"?c.tok2:"txt"};
/* पंक्तियाँ: {t:लिखाई, big:1 (4 गुना बड़ा), b:1 मोटा, c:1 बीच में} — cols = 32 (2 इंच) / 48 (3 इंच) */
R.kotTxt=function(b,o,cols,tkc){const L=(b.lines||[]).filter(kotOne);if(!L.length||!b.tok)return null;const tk=tkc||R.slimCfg().tk||{};
  cols=cols||32;const I=cols-4,A=t=>String(t==null?"":t).replace(/₹\s*/g,"Rs.").replace(/[ऀ-ॿ]+/g,"").replace(/[^\x20-\x7e]/g,"").replace(/\s+/g," ").trim();
  const P=(t,n,r)=>{t=String(t);return t.length>=n?t.slice(0,n):r?" ".repeat(n-t.length)+t:t+" ".repeat(n-t.length)};
  const box=t=>"| "+P(t,I)+" |",rule="+"+"-".repeat(cols-2)+"+",mid="|"+"-".repeat(cols-2)+"|";
  const out=[];const d=new Date(b.ts||Date.now());
  if(tk.cut!==0){const t=" CUT HERE ";const s2=Math.max(2,(cols-t.length)>>1);out.push({t:("- ".repeat(cols)).slice(0,s2)+t+("- ".repeat(cols)).slice(0,cols-s2-t.length)})}
  out.push({t:rule});out.push({t:box(P("",(I-13)>>1)+"KITCHEN TOKEN"),b:1});out.push({t:rule});
  out.push({t:"# "+String(b.tok).padStart(2,"0"),big:1,c:1});
  if(tk.time!==0){const dt=String(d.getDate()).padStart(2,"0")+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+d.getFullYear();let h=d.getHours(),m=String(d.getMinutes()).padStart(2,"0");const ap=h<12?"AM":"PM";h=h%12||12;
    const tt=h+":"+m+" "+ap;out.push({t:box(dt+P(tt,I-dt.length,true))})}
  out.push({t:mid});let pl=0;
  /* 10-12 (विक्रम जी): डोसा वाले भाई अंग्रेज़ी नहीं पढ़ते → सामान मोटे हिंदी अक्षरों में (छोटी तस्वीर, R.kotHiBlock); अंग्रेज़ी पंक्तियाँ en:1 */
  if(tk.hi!==0)out.push({hiBlock:1});const EN=tk.hi===0||tk.en===1?0:1,s0=out.length;
  for(const l of L){const q=Math.round((+l.qty||0)*100)/100;pl+=+l.qty||0;const tag=tk.plates!==0&&SFF.plateTag?A(SFF.plateTag(l)).replace(" PLATE",""):"";
    const nm=A(R.slimName?R.slimName(l.name):l.name).replace(/\b(HALF|FULL)( PLATE)?\b/gi,"").replace(/\s+/g," ").trim();
    const right=(tag?tag:"")+(tk.rate&&+l.amt>0?(tag?" ":"")+"Rs."+Math.round(+l.amt):"");let left=q+" x "+nm;
    if(left.length+right.length+1<=I)out.push({t:box(P(left,I-right.length)+right),b:1});
    else{out.push({t:box(left.slice(0,I)),b:1});let rest=left.slice(I);while(rest){out.push({t:box("    "+rest.slice(0,I-4)),b:1});rest=rest.slice(I-4)}if(right)out.push({t:box(P(right,I,true))})}}
  if(EN)for(let i=s0;i<out.length;i++)out[i].en=1;
  out.push({t:mid});const bl=tk.no!==0&&b.no?"Bill "+A(b.no):"";const pc=Math.round(pl*100)/100+" plate"+(pl>1?"s":"");out.push({t:box(bl+P(pc,I-bl.length,true))});
  out.push({t:rule});return out};
/* झलक/पुराना रास्ता: वही पंक्तियाँ कैनवास पर (सादा — कोई भराई नहीं) */
R.kotTxtCanvas=function(b,o,widthPx,tkc){const W=widthPx||(SE.printer&&SE.printer.width)||384,cols=W>=576?48:32,L=R.kotTxt(b,o,cols,tkc);if(!L)return null;
  const cw=W/cols,lh=Math.round(cw*2.05),{c,x}=canvasKit(W);let y=Math.round(cw);
  const HB=L.some(r=>r.hiBlock)?R.kotHiBlock(b,W):null;
  for(const r of L){if(r.hiBlock){if(HB){x.drawImage(HB,0,y);y+=HB.height+Math.round(cw*.4)}continue}if(r.en&&HB)continue;if(r.big){x.font=`800 ${Math.round(cw*3.6)}px monospace`;const w=x.measureText(r.t).width;x.fillText(r.t,(W-w)/2,y);y+=Math.round(lh*3.4);continue}
    x.font=`${r.b?800:500} ${Math.round(cw*1.62)}px monospace`;x.fillText(r.t,0,y);y+=lh}
  return crop(c,y+Math.round(cw))};
/* 10-12 (विक्रम जी): डोसा वाले भाई के लिए — "1. मसाला डोसा × 2" मोटे हिंदी अक्षरों में। सफ़ेद पर काला, कोई भराई नहीं;
   चौड़ाई = सबसे लंबी पंक्ति तक (8 का गुणज) ताकि छपाई का डेटा कम रहे। ब्योरा docs/डोसा-वाले-के-लिए-हिंदी-टोकन-प्रॉम्प्ट-10-12.txt */
R.kotHiBlock=function(b,widthPx){const L=(b.lines||[]).filter(kotOne);if(!L.length)return null;
  const W=widthPx||(SE.printer&&SE.printer.width)||384,k=W/384,px=n=>Math.max(1,Math.round(n*k)),{c,x}=canvasKit(W);
  const FS=px(34),LH=px(42),GAP=px(8),PADL=px(4);let y=px(4),maxX=0;
  x.font=`800 ${FS}px ${FB}`;const tw=t=>x.measureText(t).width;
  L.forEach((l,i)=>{const q=Math.round((+l.qty||0)*100)/100,pl=SFF.plateTag?SFF.plateTag(l):"",plH=pl==="HALF PLATE"?"हाफ":pl==="FULL PLATE"?"फुल":"";
    let hn=R.hiName(l)||(R.slimName?R.slimName(l.name):String(l.name||""));hn=hn.replace(/\s*[·(]?\s*(हाफ|फुल)\s*(प्लेट)?\)?\s*$/,"");
    const nm=(i+1)+". "+hn+(plH?" ("+plH+")":""),qt="  × "+q,room=W-PADL-tw(qt)-px(4);
    const rows=wrap(x,nm,room).slice(0,2);rows.forEach((t,j)=>{let s=t;if(j===rows.length-1)s=t+qt;x.fillText(s,PADL,y);maxX=Math.max(maxX,PADL+tw(s));y+=LH});y+=GAP});
  const Wc=Math.min(W,Math.ceil((maxX+2)/8)*8),out=document.createElement("canvas");out.width=Wc;out.height=Math.ceil(y);out.getContext("2d").drawImage(c,0,0);return out};
/* ================= 🎟️ टोकन (KOT) — 7 डिज़ाइन ================= */
/* lines = फास्ट फूड वाली पंक्तियाँ; ऊपर ✂ काटने की लाइन, चारों ओर बॉर्डर, बड़ा टोकन नंबर, सामान + फुल/हाफ + भाव */
R.kot=function(b,o,widthPx,theme,tkc){o=o||{};const L=(b.lines||[]).filter(kotOne);if(!L.length||!b.tok)return null;const tk=tkc||R.slimCfg().tk;
  const th=theme||R.tokTheme();if(th==="txt")return R.kotTxtCanvas(b,o,widthPx,tkc);if(th==="hi")return R.kotHi(b,o,widthPx,tkc);const W=widthPx||SE.printer.width,k=W/384,px=n=>Math.round(n*k),P=Math.round(W*.05),MID=W/2;
  const {c,x}=canvasKit(W);let y=px(6);
  const font=(sz,w,fam)=>{x.font=`${w||700} ${sz}px ${fam||F}`};
  /* ✂ काटने की लाइन */
  if(tk.cut){font(px(22),800);const sc="✂";x.fillText(sc,P-px(2),y);x.fillText(sc,W-P-x.measureText(sc).width+px(2),y);
  for(let i=P+px(26);i<W-P-px(26);i+=px(10))x.fillRect(i,y+px(11),px(6),Math.max(2,px(2)));font(px(11),800);{const t=" CUT HERE ";const tw=x.measureText(t).width;x.fillStyle="#fff";x.fillRect(MID-tw/2,y+px(4),tw,px(16));x.fillStyle="#000";x.fillText(t,MID-tw/2,y+px(5))}
  y+=px(32)}else y+=px(4);
  const bx=P,bw=W-2*P,y0=y;y+=px(10);
  const C=(t,sz,w,fam,col)=>{font(sz,w,fam);const tw=x.measureText(t).width;if(col)x.fillStyle=col;x.fillText(t,MID-tw/2,y);x.fillStyle="#000";y+=Math.round(sz*1.18)};
  const num=String(b.tok).padStart(2,"0");
  if(th==="band"){const h=px(66);x.fillRect(bx,y0,bw,h);x.fillStyle="#fff";font(px(20),800);x.fillText("TOKEN",bx+px(14),y0+px(22));font(px(54),800,FB);const t="#"+num,tw=x.measureText(t).width;x.fillText(t,bx+bw-px(14)-tw,y0+px(4));x.fillStyle="#000";y=y0+h+px(8)}
  else if(th==="circle"){const r=px(44),cy=y+r;x.lineWidth=px(5);x.beginPath();x.arc(MID,cy,r,0,Math.PI*2);x.stroke();font(px(44),800,FB);const tw=x.measureText(num).width;x.fillText(num,MID-tw/2,cy-px(26));y=cy+r+px(6);C("TOKEN",px(18),800)}
  else{C(th==="vip"?"★ TOKEN ★":"TOKEN",px(18),800);C(num,px(th==="ticket"?62:70),800,FB);y-=px(4)}
  if(tk.shop)C((String(R.slimCfg().shop||"177 MH").replace(/\s*CANTEEN\s*$/i,"")||"177 MH")+" · FAST FOOD",px(13),800);
  y+=px(2);for(let i=bx+px(12);i<bx+bw-px(12);i+=px(8))x.fillRect(i,y,px(4),Math.max(2,px(2)));y+=px(8);
  L.forEach(l=>{const nm=R.slimName(l.name).replace(/\s*\((HALF|FULL)[^)]*\)/,"").replace(/\s*\b(HALF|FULL)\s*PLATE\b/,"").trim(),pl=SFF.plateTag(l);font(px(22),800,FB);
    for(const t of wrap(x,nm,bw-px(28)).slice(0,2)){const tw=x.measureText(t).width;x.fillText(t,MID-tw/2,y);y+=px(25)}
    const q=(pl?pl+"  ×  ":"×  ")+(Math.round(+l.qty*100)/100)+(tk.rate?"     "+money(l.amt):"");font(px(17),700);const qw=x.measureText(q).width;x.fillText(q,MID-qw/2,y);y+=px(26)});
  const tm=new Date(b.ts||Date.now()).toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit"});
  if(tk.plates){const n=L.reduce((a,l)=>a+(+l.qty||0),0);font(px(15),800);const t="TOTAL PLATES: "+(Math.round(n*100)/100);const tw=x.measureText(t).width;x.fillText(t,MID-tw/2,y);y+=px(22)}
  {const parts=[tk.time?tm:"",tk.no?"Bill "+(b.no||""):""].filter(Boolean);if(parts.length){font(px(13),700);const t=parts.join("  ·  ");const tw=x.measureText(t).width;x.fillText(t,MID-tw/2,y+px(2));y+=px(26)}else y+=px(8)}
  const y1=y;x.lineWidth=Math.max(2,px(th==="box"?5:3));
  if(th==="box"||th==="circle"||th==="band")x.strokeRect(bx,y0,bw,y1-y0);
  else if(th==="double"||th==="vip"){x.lineWidth=Math.max(2,px(3));x.strokeRect(bx,y0,bw,y1-y0);x.lineWidth=Math.max(1,px(1.5));x.strokeRect(bx+px(6),y0+px(6),bw-px(12),y1-y0-px(12));
    if(th==="vip"){font(px(16),800);[[bx+px(10),y0+px(9)],[bx+bw-px(24),y0+px(9)],[bx+px(10),y1-px(26)],[bx+bw-px(24),y1-px(26)]].forEach(([a,b2])=>x.fillText("★",a,b2))}}
  else if(th==="coupon"){x.lineWidth=Math.max(2,px(3));x.setLineDash([px(10),px(6)]);x.strokeRect(bx,y0,bw,y1-y0);x.setLineDash([])}
  else if(th==="ticket"){const r=px(14),mid=(y0+y1)/2;x.lineWidth=Math.max(2,px(3));x.beginPath();x.moveTo(bx,y0);x.lineTo(bx+bw,y0);x.lineTo(bx+bw,mid-r);x.arc(bx+bw,mid,r,-Math.PI/2,Math.PI/2,true);x.lineTo(bx+bw,y1);x.lineTo(bx,y1);x.lineTo(bx,mid+r);x.arc(bx,mid,r,Math.PI/2,-Math.PI/2,true);x.closePath();x.stroke()}
  y=y1+px(14);
  return crop(c,y)};


/* 🎟️ 03-12 (विक्रम जी): हिंदी टोकन — रसोई वाले अंग्रेज़ी नहीं पढ़ते। पूरा ब्योरा docs/हिंदी-टोकन-प्रॉम्प्ट-03-12.txt
   बाएँ: टोकन · बड़ी तारीख + समय (पुराना टोकन दोबारा न चले) | दाएँ: गोले में नंबर · हर सामान: बड़ा हिंदी नाम, नीचे छोटा अंग्रेज़ी,
   मात्रा × भाव = रकम · कुल प्लेट + कुल ₹ · चारों कोनों पर ✂ + कटिंग की डैश-लाइन */
const HIW={BURGER:"बर्गर",CHOWMEIN:"चाउमीन",MOMOS:"मोमोज़",DOSA:"डोसा",PIZZA:"पिज़्ज़ा",SANDWICH:"सैंडविच",PAV:"पाव",BHAJI:"भाजी",UTTAPAM:"उत्तपम",SAMOSA:"समोसा",KACHORI:"कचौरी",DHOKLA:"ढोकला",DABELI:"दाबेली",PATTIES:"पैटीज़",TEA:"चाय",CHAI:"चाय",COFFEE:"कॉफ़ी",MAGGI:"मैगी",FRIES:"फ्राइज़",PANEER:"पनीर",MASALA:"मसाला",ONION:"प्याज़",CHEESE:"चीज़",VEG:"वेज",HALF:"हाफ",FULL:"फुल",PLATE:"प्लेट",FRIED:"फ्राई",FRY:"फ्राई",EXTRA:"एक्स्ट्रा"};
R.hiName=function(l){const i=typeof item==="function"?item(l.id):null;let h=String((i&&i.hi)||l.hi||"").trim();
  if(!h){const w=String(l.name||"").toUpperCase().replace(/[^A-Z ]/g," ").split(/\s+/).filter(Boolean);const t=w.map(x=>HIW[x]).filter(Boolean);if(t.length&&t.length>=Math.ceil(w.length/2))h=t.join(" ")}
  return h};
R.kotHi=function(b,o,widthPx,tkc){const L=(b.lines||[]).filter(kotOne);if(!L.length||!b.tok)return null;const tk=tkc||R.slimCfg().tk;
  const W=widthPx||SE.printer.width,k=W/384,px=n=>Math.round(n*k),P=Math.round(W*.045),MID=W/2;const {c,x}=canvasKit(W,2400);
  const font=(sz,w,fam)=>{x.font=`${w||700} ${sz}px ${fam||F}`};const tw=t=>x.measureText(t).width;
  const ox=P,ow=W-2*P,oy=px(14),bx=ox+px(10),bw=ow-px(20);let y=oy+px(14);const y0=y;
  /* ऊपर (03-12 (2), विक्रम जी: "टोकन का लेआउट सही करो") — बीच में "KITCHEN TOKEN", पूरी चौड़ाई की काली पट्टी में बड़ा "#07",
     नीचे एक लाइन में तारीख (बाएँ) · समय (दाएँ)। गोला हटा — वह किनारी से टकराता था। McDonald's/Domino's KOT जैसा साफ़। */
  const d=new Date(b.ts||Date.now()),dd=String(d.getDate()).padStart(2,"0")+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+d.getFullYear(),
    tm=d.toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit",hour12:true}).toUpperCase();
  const num=String(b.tok).padStart(2,"0"),lx=bx+px(6);
  font(px(14),800);{const t="KITCHEN TOKEN · किचन टोकन";x.fillText(t,MID-tw(t)/2,y)}y+=px(22);
  {const h=px(78),rx=px(12),X=bx+px(10),Wd=bw-px(20);x.beginPath();x.moveTo(X+rx,y);x.arcTo(X+Wd,y,X+Wd,y+h,rx);x.arcTo(X+Wd,y+h,X,y+h,rx);x.arcTo(X,y+h,X,y,rx);x.arcTo(X,y,X+Wd,y,rx);x.closePath();x.fill();
    x.fillStyle="#fff";font(px(18),800);const l1="टोकन",l1w=tw(l1);font(px(num.length>2?50:62),800,FB);const nw=tw("#"+num),gap=px(12),tot=l1w+gap+nw,sx=MID-tot/2;
    font(px(18),800);x.fillText(l1,sx,y+h/2-px(12));font(px(num.length>2?50:62),800,FB);x.fillText("#"+num,sx+l1w+gap,y+(h-px(num.length>2?56:70))/2);x.fillStyle="#000";y+=h+px(10)}
  if(tk.time!==0){font(px(22),800,FB);x.fillText(dd,lx,y);x.fillText(tm,bx+bw-px(6)-tw(tm),y);y+=px(32)}
  const dash=yy=>{for(let i=bx+px(6);i<bx+bw-px(6);i+=px(9))x.fillRect(i,yy,px(5),Math.max(2,px(2)))};
  dash(y);y+=px(10);
  /* हर सामान */
  let plates=0;L.forEach((l,ix)=>{const q=Math.round(+l.qty*100)/100;plates+=+l.qty||0;
    const pl=SFF.plateTag(l),plH=pl==="HALF PLATE"?"हाफ प्लेट":pl==="FULL PLATE"?"फुल प्लेट":"";
    let hn=R.hiName(l);if(hn&&plH&&!/प्लेट/.test(hn))hn+=" · "+plH;const en=R.slimName(l.name);
    if(hn){font(px(27),800,FB);for(const t of wrap(x,hn,bw-px(16)).slice(0,2)){x.fillText(t,lx,y);y+=px(31)}
      font(px(13),700);x.fillText(en,lx,y);y+=px(19)}
    else{font(px(24),800,FB);for(const t of wrap(x,en+(plH?" · "+pl:""),bw-px(16)).slice(0,2)){x.fillText(t,lx,y);y+=px(28)}}
    font(px(20),800);const qt=q+" "+(plH||/प्लेट|plate/i.test(hn+en)?"प्लेट":"नग");x.fillText(qt+(tk.rate?"  ×  "+money(+l.rate||(+l.amt/(+l.qty||1))):""),lx,y);
    if(tk.rate){const a=money(l.amt);font(px(22),800,FB);x.fillText(a,bx+bw-px(6)-tw(a),y-px(2))}y+=px(30);
    if(ix<L.length-1){x.globalAlpha=.35;dash(y-px(4));x.globalAlpha=1;y+=px(6)}});
  /* कुल */
  y+=px(2);x.fillRect(bx+px(6),y,bw-px(12),Math.max(2,px(3)));y+=px(10);
  font(px(22),800,FB);const pt="कुल: "+(Math.round(plates*100)/100)+(L.length>1?" ("+L.length+" चीज़ें)":"");if(tk.plates!==0)x.fillText(pt,lx,y);
  if(tk.rate){const tot=money(L.reduce((a,l)=>a+(+l.amt||0),0));font(px(28),800,FB);x.fillText(tot,bx+bw-px(6)-tw(tot),y-px(4))}y+=px(36);
  {const parts=[tk.no?"बिल "+(b.no||""):"",tk.shop?(String(R.slimCfg().shop||"177 MH").replace(/\s*CANTEEN\s*$/i,"")||"177 MH")+" · FAST FOOD":""].filter(Boolean);
   if(parts.length){font(px(13),700);const t=parts.join("  ·  ");x.fillText(t,MID-tw(t)/2,y);y+=px(22)}}
  const y1=y+px(4);x.lineWidth=Math.max(3,px(4));x.strokeRect(bx,y0-px(8),bw,y1-y0+px(8));
  /* बाहर कटिंग की डैश-लाइन + चारों कोनों पर ✂ */
  const oy1=y1+px(12);if(tk.cut!==0){x.lineWidth=Math.max(1,px(1.6));x.setLineDash([px(7),px(5)]);x.strokeRect(ox,oy,ow,oy1-oy);x.setLineDash([]);
    font(px(26),800,"Noto Sans Symbols 2","Segoe UI Symbol",F);font(px(26),800,'"Noto Sans Symbols 2","Segoe UI Symbol","DejaVu Sans",sans-serif');[[ox,oy],[ox+ow,oy],[ox,oy1],[ox+ow,oy1]].forEach(([a,bb])=>{const s="✂",sw=tw(s);x.fillStyle="#fff";x.fillRect(a-sw/2-px(2),bb-px(14),sw+px(4),px(28));x.fillStyle="#000";x.fillText(s,a-sw/2,bb-px(14))})}
  return crop(c,oy1+px(16))};

/* 🎪 30-12: मेले के आइटम इस एक टोकन में नहीं — हर एक का अलग (se-mela.js SML.tokCanvas), यहाँ नीचे जुड़ते हैं (झलक + तस्वीर वाली छपाई) */
R.kot1=R.kot;R.kot=function(b,o,widthPx,theme,tkc){const a=R.kot1(b,o,widthPx,theme,tkc),m=window.SML&&SML.tokCanvas?SML.tokCanvas(b,widthPx||SE.printer.width):null;if(!a||!m)return a||m;
  const c=document.createElement("canvas");c.width=a.width;c.height=a.height+m.height;const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,c.width,c.height);x.drawImage(a,0,0);x.drawImage(m,0,a.height);return c};
/* बिल + नीचे टोकन एक ही तस्वीर (एक ही छपाई — दो छपाई आपस में न मिलें) */
const BASE=SE.receiptCanvas;
SE.receiptCanvas=function(b,o,w){if(o&&o.slim&&b&&b.mode==="inst"&&R.slimCh){try{return R.slimCh(b,o,w)}catch(e){console.warn("slimCh",e)}}const cv=BASE(b,o,w);try{if(o&&o.kot&&b&&b.tok&&b.mode!=="inst"&&window.SFF){const t=R.kot(b,o,cv.width);if(t){const out=document.createElement("canvas");out.width=cv.width;out.height=cv.height+t.height;const g=out.getContext("2d");g.fillStyle="#fff";g.fillRect(0,0,out.width,out.height);g.drawImage(cv,0,0);g.drawImage(t,0,cv.height);return out}}}catch(e){console.warn("kot",e)}return cv};

/* ================= 📄 2 इंच चालान (संस्था का माल — खरीद भाव पर) · 02-12 (विक्रम जी) =================
   पहले 2 इंच प्रिंटर पर भी चालान बड़े बिल वाले ढाँचे में छपता था — अब अपना छोटा ढाँचा; हर हिस्सा R.CH_SHOW के बटन से चालू/बंद */
R.slimCh=function(b,o,widthPx,chc){o=o||{};const sc=R.slimCfg(),cc=chc||sc.ch;
  const W=widthPx||SE.printer.width,k=W/384,px=n=>Math.round(n*k),P=Math.round(W*.05),CW=W-2*P,MID=W/2;
  const {c,x}=canvasKit(W);let y=px(6);
  const font=(sz,w,fam)=>{x.font=`${w||600} ${sz}px ${fam||F}`};
  const C=(t,sz,w,fam)=>{font(sz,w,fam);for(const ln of wrap(x,t,CW)){const tw=x.measureText(ln).width;x.fillText(ln,MID-tw/2,y);y+=Math.round(sz*1.22)}};
  const DASH=()=>{y+=px(3);for(let i=P;i<W-P;i+=px(9))x.fillRect(i,y,px(5),Math.max(2,px(2)));y+=px(8)};
  const LINE=h=>{y+=px(2);x.fillRect(P,y,CW,Math.max(2,px(h||3)));y+=px(8)};
  C(String(sc.shop||"177 MH CANTEEN").toUpperCase(),px(30),800,FB);C("DELIVERY CHALLAN",px(14),800);LINE(3);
  if(cc.party&&b.partyName){font(px(22),800,FB);const ls=wrap(x,String(b.partyName),CW-px(16)).slice(0,2),h=ls.length*px(27)+px(10);x.fillRect(P,y,CW,h);x.fillStyle="#fff";
    ls.forEach((t,i)=>{const tw=x.measureText(t).width;x.fillText(t,MID-tw/2,y+px(5)+i*px(27))});x.fillStyle="#000";y+=h+px(6)}
  font(px(16),700);{const l="Challan: "+(b.no||"");x.fillText(l,P,y);if(cc.time){const dt=String(o.date||"").replace(/\s+/g," ")||new Date(b.ts||Date.now()).toLocaleString("en-IN",{day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"});const rw=x.measureText(dt).width;if(rw<CW-x.measureText(l).width-px(8))x.fillText(dt,W-P-rw,y);else{y+=px(20);x.fillText(dt,P,y)}}y+=px(22)}
  if(cc.by&&b.byName){font(px(15),600);x.fillText("Delivered by: "+String(b.byName),P,y);y+=px(21)}
  DASH();
  const L=b.lines||[],qf=l=>R.en((o.fq?o.fq(l.qty,l.unit):String(l.qty)+" "+(l.unit||"")).replace(" कि.ग्रा"," kg")).replace(/\s+/g,"");
  L.forEach((l,i)=>{const am=money(l.amt);font(px(18),800);const aw=x.measureText(am).width;
    const nm=(cc.sr?(i+1)+". ":"")+(R.slimName(l.name)||String(l.name||""));font(px(17),700);const ls=wrap(x,nm,CW-aw-px(10)).slice(0,2);
    ls.forEach((t,j)=>{font(px(17),700);x.fillText(t,P,y);if(j===0){font(px(18),800);x.fillText(am,W-P-aw,y)}y+=px(21)});
    if(cc.rate){font(px(14),600);x.fillText("   "+qf(l)+" × "+money(l.rate),P,y);y+=px(20)}else y+=px(3)});
  DASH();
  {const n=L.length;font(px(14),700);if(cc.count)x.fillText(n+" item"+(n>1?"s":""),P,y+px(10));font(px(28),800,FB);const t="TOTAL "+money(b.total),tw=x.measureText(t).width;x.fillText(t,W-P-tw,y);y+=px(38)}
  if(cc.note)C("At purchase rate · No profit",px(13),700);
  if(cc.barcode&&b.no&&window.JsBarcode&&isAscii(b.no)){try{const bc=document.createElement("canvas");JsBarcode(bc,String(b.no),{format:"CODE128",width:2,height:px(40),displayValue:false,margin:0,background:"#fff",lineColor:"#000"});
    if(bc.width<=CW){y+=px(4);x.imageSmoothingEnabled=false;x.drawImage(bc,Math.round(MID-bc.width/2),y);y+=bc.height+px(6)}}catch(e){}}
  if(cc.sign){y+=px(34);x.fillRect(P+px(20),y,CW-px(40),Math.max(1,px(1.5)));y+=px(6);C("Received by (Sign / Stamp)",px(13),700)}
  y+=px(12);return crop(c,y)};
R.chSample=function(){const t=Date.now(),lines=[{name:"FORTUNE MUSTARD OIL 1L",qty:2,unit:"pc",rate:165,amt:330},{name:"PARLE-G 70G",qty:24,unit:"pc",rate:8.5,amt:204},{name:"KAJU KATLI",qty:.5,unit:"kg",rate:700,amt:350}];
  const b={no:typeof today==="function"&&window.SF?SF.encodeBill(today(),3,0):"L02-3",date:typeof today==="function"?today():"",ts:t,lines,total:884,mode:"inst",partyName:"XYZ UNIT MESS (नमूना)",byName:"मुकेश भाई"};
  return {b,o:{date:(typeof fdate==="function"?fdate(b.date):"")+"  "+(typeof ftime==="function"?ftime(t):""),fq:typeof fq==="function"?fq:(q,u)=>q+" "+u}}};

/* ================= नमूना (झलक + टेस्ट पर्ची) ================= */
R.slimSample=function(withTok){const t=Date.now(),lines=[{id:"ff-chowmein",name:"CHOWMEIN",qty:2,unit:"pl",rate:70,amt:140},{id:"ff-momos-h",name:"MOMOS HALF PLATE",qty:1,unit:"pl",rate:30,amt:30},
  {id:"x1",name:"COCA COLA 750ML",qty:1,unit:"pc",rate:40,amt:40},{id:"x2",name:"KAJU KATLI",qty:.25,unit:"kg",rate:840,amt:210}];
  const b={no:typeof today==="function"&&window.SF?SF.encodeBill(today(),7,0):"L01-7",date:typeof today==="function"?today():"",ts:t,lines,sub:420,total:420,mode:"cash",pay:null,settled:false,byName:"मुकेश भाई",...(withTok?{tok:7}:{})};
  let o={date:(typeof fdate==="function"?fdate(b.date):"")+"  "+(typeof ftime==="function"?ftime(t):""),fq:typeof fq==="function"?fq:(q,u)=>q+" "+u,vip:true,custTag:"VIP",saved:25,points:{left:37},phone:"98xxx xxx10",paid:false,upi:typeof upiId==="function"?upiId():""};
  try{if(window.SF&&SF.qrCanvas){o.qr=SF.qrCanvas(420,b.no);o.qrLabel="SCAN & PAY  ₹420"}}catch(e){}
  return {b,o}};

/* ================= ⚙️ सेटिंग कार्ड: 2 इंच के 7 डिज़ाइन + टोकन के 7 डिज़ाइन ================= */
R._slTab="bill";
/* 🧹 14-12 सफ़ाई 18 (विक्रम जी): हर तरफ़ 2 डिज़ाइन सामने (नियम 15 के सादे), बाकी "और डिज़ाइन" में — चुना हुआ हमेशा सामने और चुना हुआ दिखे।
   सिर्फ़ चुनने का रूप बदला; छपाई का कोड, settings की चाबियाँ (theme/tok2/tokRaster) वही। */
R.SLIM_MAIN=["classic","mini"];R.TOK_MAIN=["txt","box"];
R.pickGrid=function(arr,main,cur,btn){const top=arr.filter(([k])=>main.includes(k)||k===cur),rest=arr.filter(([k])=>!main.includes(k)&&k!==cur);
  return `<div class="sl2-grid">${top.map(btn).join("")}</div>`+(rest.length?`<details class="sl2-more"><summary>➕ और डिज़ाइन (${rest.length})</summary><div class="sl2-grid">${rest.map(btn).join("")}</div></details>`:"")};
R.slimSettingsHTML=function(){if(typeof S==="undefined"||!S.isOwner)return "";const sc=R.slimCfg(),T=R._slTab;setTimeout(R.drawSlimPrevs,0);
  const tg=(arr,cur,attr)=>`<div class="sl-tg">${arr.map(([kk,v])=>`<label class="sl-sw${cur[kk]?" on":""}"><input type="checkbox" data-${attr}="${kk}" ${cur[kk]?"checked":""}><span>${v}</span></label>`).join("")}</div>`;
  return `<div class="card2 sl2" id="slimDesign"><h3>🧾 2 इंच पर्ची · 📄 चालान · 🎟️ टोकन</h3>
  <p class="note" style="margin:0">2 इंच (58mm) प्रिंटर पर यही छपता है — हर फोन पर एक जैसा। ऊपर वाला बड़ा बिल WhatsApp/PDF/3 इंच के लिए (वैसा ही है)।</p>
  <div class="sl-tabs" role="tablist">${[["bill","🧾 2 इंच बिल"],["ch","📄 2 इंच चालान"],["tok","🎟️ टोकन"]].map(([k2,v])=>`<button type="button" role="tab" class="chip" data-sltab="${k2}" aria-selected="${T===k2}" aria-pressed="${T===k2}">${v}</button>`).join("")}</div>
  <div data-slpane="bill" ${T!=="bill"?"hidden":""}>
  <label class="fld">🏪 पर्ची पर दुकान का नाम<input class="inp" data-slf="shop" value="${esc(sc.shop)}" maxlength="24" style="text-transform:uppercase"></label>
  <b class="sl-t">1️⃣ पर्ची का डिज़ाइन — टैप करके चुनें</b>
  ${R.pickGrid(R.SLIM_THEMES,R.SLIM_MAIN,sc.theme,([kk,v])=>`<button type="button" class="sl2-c${sc.theme===kk?" on":""}" data-slth="${kk}" aria-pressed="${sc.theme===kk}"><canvas data-slp="${kk}"></canvas><span>${v}</span></button>`)}
  <b class="sl-t">2️⃣ पर्ची पर क्या-क्या छपे</b>${tg(R.SLIM_SHOW,sc.show,"slshow")}
  <b class="sl-t">3️⃣ अपनी लाइनें (ऑफ़र / सूचना — 3 तक)</b>
  ${[0,1,2].map(i=>`<input class="inp" data-slline="${i}" value="${esc(sc.lines[i]||"")}" maxlength="40" placeholder="${["जैसे: Sunday 5% OFF on Sweets","जैसे: Fresh Momos 11 AM – 9 PM","जैसे: Follow us on WhatsApp"][i]}">`).join("")}</div>
  <div data-slpane="ch" ${T!=="ch"?"hidden":""}>
  <b class="sl-t">📄 संस्था का चालान 2 इंच प्रिंटर पर</b>
  <div class="seg rc-th">${[[1,"छोटी पर्ची (नया)"],[0,"बड़े बिल जैसा (पुराना)"]].map(([v,l])=>`<button type="button" class="chip" data-chon="${v}" aria-pressed="${!!sc.ch.on===!!v}">${l}</button>`).join("")}</div>
  <b class="sl-t">चालान पर क्या-क्या छपे</b>${tg(R.CH_SHOW,sc.ch,"chshow")}
  <b class="sl-t">ऐसा दिखेगा <small class="note">(नमूना चालान)</small></b><div class="slimprev" style="max-height:none"><canvas id="slChPrev" aria-label="चालान की झलक"></canvas></div></div>
  <div data-slpane="tok" ${T!=="tok"?"hidden":""}>
  <p class="note" style="margin:0">⚡ फास्ट फूड (चाउमीन, मोमोज़, पाव भाजी) वाले बिल के नीचे यह टोकन अपने-आप छपता है — ✂ लाइन से काटकर रसोई में दें।</p>
  <b class="sl-t">1️⃣ टोकन का डिज़ाइन — टैप करके चुनें</b>
  ${R.pickGrid(R.TOK_THEMES,R.TOK_MAIN,R.tokTheme(),([kk,v])=>`<button type="button" class="sl2-c${R.tokTheme()===kk?" on":""}" data-sltok="${kk}" aria-pressed="${R.tokTheme()===kk}"><canvas data-stp="${kk}"></canvas><span>${v}</span></button>`)}
  <b class="sl-t">2️⃣ टोकन पर क्या-क्या छपे</b>${tg(R.TOK_SHOW,sc.tk,"tkshow")}
  <b class="sl-t">3️⃣ असल में ऐसा छपेगा <small class="note">(बिल + नीचे टोकन, एक ही पर्ची)</small></b><div class="slimprev" style="max-height:none"><canvas id="slTkPrev" aria-label="बिल और टोकन की झलक"></canvas></div></div>
  <button type="button" class="big ghost" data-prnsheet>🖨️ प्रिंटर · 🧾 टेस्ट पर्ची</button></div>`};
R.drawSlimPrevs=function(){const cvs=[...document.querySelectorAll("canvas[data-slp],canvas[data-stp],#slChPrev,#slTkPrev")];if(cvs.length&&window.SE&&SE.whenVis&&cvs.every(c=>SE.isHid(c))){SE.whenVis(cvs[0],R.drawSlimPrevs);return}const sc=R.slimCfg(),{b,o}=R.slimSample(true);const put=(cv,s)=>{if(cv&&s){cv.width=s.width;cv.height=s.height;cv.getContext("2d").drawImage(s,0,0)}};
  document.querySelectorAll("canvas[data-slp]").forEach(cv=>{try{put(cv,R.slim(b,R.slimOpts(b,o),384,{...sc,theme:cv.dataset.slp}))}catch(e){}});
  document.querySelectorAll("canvas[data-stp]").forEach(cv=>{try{put(cv,R.kot(b,o,384,cv.dataset.stp,sc.tk))}catch(e){}});
  try{const ch=R.chSample();put(document.getElementById("slChPrev"),R.slimCh(ch.b,ch.o,384,sc.ch))}catch(e){}
  try{const cv=document.getElementById("slTkPrev");if(cv)put(cv,SE.receiptCanvas(b,{...R.slimOpts(b,o),kot:true},384))}catch(e){}};
document.addEventListener("click",e=>{let t;
  if((t=e.target.closest("[data-sltab]"))){R._slTab=t.dataset.sltab;document.querySelectorAll("[data-sltab]").forEach(z=>{const on=z===t;z.setAttribute("aria-pressed",String(on));z.setAttribute("aria-selected",String(on))});
    document.querySelectorAll("[data-slpane]").forEach(p=>{p.hidden=p.dataset.slpane!==R._slTab});setTimeout(R.drawSlimPrevs,0);return}
  if((t=e.target.closest("[data-chon]"))){R.saveSlim({ch:{on:t.dataset.chon==="1"?1:0}});document.querySelectorAll("[data-chon]").forEach(z=>z.setAttribute("aria-pressed",String(z===t)));return}
  if((t=e.target.closest("[data-slth]"))){R.saveSlim({theme:t.dataset.slth});document.querySelectorAll("[data-slth]").forEach(z=>{z.classList.toggle("on",z===t);z.setAttribute("aria-pressed",String(z===t))});setTimeout(R.drawSlimPrevs,0);return}
  if((t=e.target.closest("[data-sltok]"))){R.saveSlim({tok2:t.dataset.sltok,tokRaster:t.dataset.sltok==="txt"?0:1});document.querySelectorAll("[data-sltok]").forEach(z=>{z.classList.toggle("on",z===t);z.setAttribute("aria-pressed",String(z===t))});setTimeout(R.drawSlimPrevs,0);return}
  if(e.target.closest("[data-prnsheet]")){R.prnSheet();return}});
document.addEventListener("change",e=>{const t=e.target;if(!t||!t.dataset)return;const sw=on=>{const l=t.closest(".sl-sw");if(l)l.classList.toggle("on",on);setTimeout(R.drawSlimPrevs,0)};
  if(t.dataset.slshow){R.saveSlim({show:{[t.dataset.slshow]:t.checked?1:0}});sw(t.checked);return}
  if(t.dataset.tkshow){R.saveSlim({tk:{[t.dataset.tkshow]:t.checked?1:0}});sw(t.checked);return}
  if(t.dataset.chshow){R.saveSlim({ch:{[t.dataset.chshow]:t.checked?1:0}});sw(t.checked);return}
  if(t.dataset.slf){R.saveSlim({shop:t.value.trim().toUpperCase()||"177 MH CANTEEN"});setTimeout(R.drawSlimPrevs,0);return}
  if(t.dataset.slline!=null){const L=R.slimCfg().lines;L[+t.dataset.slline]=t.value.trim();R.saveSlim({lines:L});setTimeout(R.drawSlimPrevs,0)}});

/* ================= 🖨️ प्रिंटर-शीट — हर साथी के फोन पर (सब्ज़ी एक्सप्रेस / मारवाड़ रसोई जैसी) ================= */
R.prnSheet=function(){const sh=document.getElementById("sheet");if(!sh)return;
  const pr=SE.printer,nat=SE.isNative,on=k=>k==="se_slim"?R.slimOn():R.autoPrn();
  sh.innerHTML=`<div class="scrim" data-close><div class="sheet px prn-sh" role="dialog" aria-label="बिल का प्रिंटर"><div class="grab"></div>
  <div class="sh-head"><div><h3>🖨️ बिल का प्रिंटर</h3><span class="note">${pr.addr?`जुड़ा: <b>${esc(pr.name)}</b> · ${pr.mm==="100"?"4 इंच":pr.mm+"mm"}`:"इस फोन में अभी कोई प्रिंटर नहीं"}</span></div><button class="x" data-close aria-label="बंद करें">✕</button></div>
  <div class="card2" style="box-shadow:none;border:0;padding:0;margin:0">
  ${nat?`<button type="button" class="big prn-58" data-prnpick="58">🔍 2 इंच (58mm) प्रिंटर खोजें</button>
    <button type="button" class="big ghost" data-prnpick="80">3 इंच (80mm) प्रिंटर</button><div class="prnList"></div>
    <p class="note" style="margin:6px 0 0">पहली बार: फोन की Bluetooth सेटिंग में प्रिंटर pair करें (PIN 0000 या 1234), फिर ऊपर दबाकर उसका नाम चुनें।</p>`
    :(window.SDK?SDK.cardHTML():`<p class="note">फोन वाले ऐप (APK) में प्रिंटर यहीं से जुड़ता है।</p>`)}
  <label class="chk" style="margin-top:10px"><input type="checkbox" data-prnopt="se_autoprn" ${on("se_autoprn")?"checked":""}> बिल बनते ही अपने-आप छापें</label>
  <label class="chk"><input type="checkbox" data-prnopt="se_slim" ${on("se_slim")?"checked":""}> 2 इंच की छोटी पर्ची (नाम · सामान · कुल · बड़ा QR)</label>
  ${SE._prnErr?`<p class="note" style="margin:6px 0 0;color:#b91c1c">🖨️ पिछली पर्ची नहीं छपी: ${esc(SE._prnErr)}</p>`:""}
  <button type="button" class="big ghost prn-test" data-prntest2>🧾 टेस्ट पर्ची छापें <small>(बिल + टोकन)</small></button>
  <div class="slimprev"><canvas id="slimPrev2" aria-label="टेस्ट पर्ची की झलक"></canvas></div>
  <button type="button" class="big ghost" data-prnlabel style="margin-top:8px">🏷️ बारकोड लेबल प्रिंटर (अलग) ›</button></div></div></div>`;
  sh.onclick=e=>{if(e.target.matches("[data-close]")||e.target.closest(".x[data-close]"))closeSheet()};/* 01-12: ✕ से बंद */
  setTimeout(()=>{const cv=document.getElementById("slimPrev2");if(!cv)return;try{const {b,o}=R.slimSample(true);const src=SE.receiptCanvas(b,{...(R.slimOn()?R.slimOpts(b,o):o),kot:true},384);cv.width=src.width;cv.height=src.height;cv.getContext("2d").drawImage(src,0,0)}catch(e){}},0)};
R.testPrint=async function(){const {b,o}=R.slimSample(true);b.no=b.no+"-TEST";
  try{const how=await SE.printReceipt(b,{...(R.slimOn()?R.slimOpts(b,o):o),kot:true});SE._prnErr="";if(typeof toast==="function")toast(how==="web"?"प्रिंट खुल गया":"🖨️ टेस्ट पर्ची छप रही है")}
  catch(err){SE._prnErr=err.msg||err.message||"";if(typeof toast==="function")toast(err.msg||("प्रिंट नहीं हुआ: "+(err.message||err.code||"")))}};
document.addEventListener("click",e=>{if(e.target.closest("[data-prntest2]")){R.testPrint();return}
  if(e.target.closest("[data-prnset]")&&document.querySelector(".prn-sh"))setTimeout(R.prnSheet,350)},false);
/* ☰ / 👤 / लेबल-टैब का "प्रिंटर" अब यही शीट खोलता है (पहले लेबल टैब पर ले जाता था) */
const OLDGO=window.prnGo;R.labelPrn=()=>{if(typeof OLDGO==="function")OLDGO()};
window.prnGo=function(){try{if(typeof SMN!=="undefined"&&SMN.closeHome)SMN.closeHome()}catch(e){}R.prnSheet()};
document.addEventListener("click",e=>{if(e.target.closest("[data-prnlabel]")){R.labelPrn()}});

const st=document.createElement("style");st.textContent=`
.sl2{display:grid;gap:8px}.sl-tabs{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.sl-tabs .chip{min-height:44px;justify-content:center;font-weight:800;font-size:13.5px}.sl2 [data-slpane]{display:grid;gap:8px}.sl2 [data-slpane][hidden]{display:none}.sl2-grid{display:flex;gap:8px;overflow-x:auto;padding:2px 2px 8px;scroll-snap-type:x mandatory}
.sl2-more summary{min-height:40px;display:flex;align-items:center;font-weight:800;font-size:14px;cursor:pointer;color:var(--ink)}
.sl2-c{flex:none;width:132px;scroll-snap-align:start;display:flex;flex-direction:column;gap:4px;align-items:stretch;border:2px solid var(--line,#e2e8f0);border-radius:12px;background:#f8fafc;padding:6px;cursor:pointer;color:inherit;font:inherit}
.sl2-c canvas{width:100%;height:190px;object-fit:contain;object-position:top;background:#fff;border-radius:6px;box-shadow:0 1px 4px rgba(0,0,0,.15)}
.sl2-c span{font-size:12.5px;font-weight:800;text-align:center}.sl2-c.on{border-color:#ea580c;background:#fff7ed;box-shadow:0 0 0 3px #ea580c33}
.prn-sh .prn-58{background:linear-gradient(135deg,#fb923c,#ea580c);color:#fff;font-size:19px;border:0}
.prn-sh .prn-test small{font-weight:600;opacity:.75}.prn-sh .slimprev{max-width:220px}`;document.head.appendChild(st);
})();
