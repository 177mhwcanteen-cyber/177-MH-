/* 🔎 समझदार खोज (24-12-2026 रात, महा-सुधार दौर 2, विक्रम जी: "कहाँ लूप-होल है … बिलिंग फास्ट हो … चीज़ें व्यवस्थित") — window.SKO
   जड़ (13 दिन के बिल): साथी जो नाम लिखते थे (ILAISHI, NEVY CUT, HAJ MOLA, BISKUT) उनमें से आधे पर खोज "कुछ नहीं" कहती थी → वे XYZ दबाते थे →
   स्टॉक नहीं घटा, मुनाफ़ा अनजान, रिपोर्ट अधूरी। अब:
   • ग़लत वर्तनी, हिंदी ↔ अंग्रेज़ी, जुड़े/टूटे शब्द (HAJ MOLA = HAJMOLA), आगे-पीछे शब्द (AMUL MILK = AMUL GOLD MILK) — सब मिलता है
   • पुरानी खोज जस की तस: सही मेल मिल रहा हो तो यहाँ से कुछ नहीं बदलता; सिर्फ़ "कुछ नहीं मिला" पर मिलते-जुलते सामान
   • साथी जो चुने वह याद (days/_xyz/meta/names → al{नाम:{i:सामान,c:कितनी बार}}) — अगली बार वही सबसे ऊपर, हर फ़ोन पर
   • XYZ की शीट में नाम लिखते ही असली सामान सामने (se-xyz.js), "UDHARI" लिखा = उधार-वसूली का रास्ता
   ⛔ ग़लत वर्तनी वाले मेल पर Enter से अपने-आप कुछ नहीं जुड़ता — साथी ख़ुद दबाए। नेट/Firebase की कोई पढ़ाई नहीं। जाँच tests/khojb.py */
(function(root){
"use strict";
if(root.SKO)return;
const SKO=root.SKO={};
/* ---------- 1) बोली का निचोड़: एक जैसी आवाज़ = एक जैसे अक्षर ---------- */
const DV={"अ":"a","आ":"a","इ":"i","ई":"i","उ":"u","ऊ":"u","ऋ":"ri","ए":"e","ऐ":"e","ओ":"o","औ":"o","ऑ":"o","ऍ":"e","ऎ":"e","ऒ":"o"};
const DC={"क":"k","ख":"k","ग":"g","घ":"g","ङ":"n","च":"C","छ":"C","ज":"j","झ":"j","ञ":"n","ट":"t","ठ":"t","ड":"d","ढ":"d","ण":"n","त":"t","थ":"t","द":"d","ध":"d","न":"n","प":"p","फ":"f","ब":"b","भ":"b","म":"m","य":"y","र":"r","ल":"l","ळ":"l","व":"v","श":"s","ष":"s","स":"s","ह":"h"};
const DM={"ा":"a","ि":"i","ी":"i","ु":"u","ू":"u","ृ":"ri","े":"e","ै":"e","ो":"o","ौ":"o","ॉ":"o","ॅ":"e","ॆ":"e","ॊ":"o"};
function tr(s){let o="";for(let i=0;i<s.length;i++){const c=s[i];if(DV[c]){o+=DV[c];continue}
    if(DC[c]){o+=DC[c];const n=s[i+1];if(DM[n]){o+=DM[n];i++}else if(n==="्")i++;else if(n&&n!=="ः"&&/[\u0904-\u0939\u0901\u0902]/.test(n))o+="a";continue}
    if(c==="ं"||c==="ँ"){o+="n";continue}if(/[a-z0-9]/.test(c))o+=c;else if(c>="०"&&c<="९")o+=String(c.charCodeAt(0)-0x966)}return o}
const FM=new Map();
SKO.fold=function(w){w=String(w==null?"":w);let r=FM.get(w);if(r!==undefined)return r;
  let s=w.toLowerCase().normalize("NFC").replace(/[\u0958-\u095f]/g,c=>({"\u0958":"क","\u0959":"ख","\u095a":"ग","\u095b":"ज","\u095c":"ड","\u095d":"ढ","\u095e":"फ","\u095f":"य"}[c])).replace(/\u093c/g,"");
  if(/^\d+([.,]\d+)?[a-z]*$/.test(s)){FM.set(w,s);return s}/* नाप: 500ml, 1kg, 20 */
  if(/[\u0900-\u097f]/.test(s))s=tr(s);
  else s=s.replace(/tch|chh|ch/g,"C").replace(/sh/g,"s").replace(/ph/g,"f").replace(/ck/g,"k").replace(/([kgjtdb])h/g,"$1").replace(/^gn|^kn/,"n").replace(/c(?=[eiy])/g,"s").replace(/c/g,"k").replace(/q/g,"k").replace(/x/g,"ks").replace(/z/g,"j")
    .replace(/aw(?![aeiou])/g,"o").replace(/ow(?![aeiou])/g,"o").replace(/w/g,"v");
  s=s.replace(/y(?![aeiou])/g,(m,i)=>i?"i":"y").replace(/iy(?=[aeou])/g,"i");
  s=s.replace(/(.)\1+/g,(m,a)=>a==="e"?"i":a==="o"?"u":a).replace(/ea|ie/g,"i").replace(/ou|ui/g,"u").replace(/a[iy]|e[iy]|ae/g,"e").replace(/au|ao/g,"o").replace(/(.)\1+/g,"$1");
  if(s.length>=4)s=s.replace(/([bdfgjklmnprstvC])e$/,"$1");/* CAKE = KAK, JUICE = JUS */
  FM.set(w,s);if(FM.size>9000)FM.clear();return s};
const isV=c=>c==="a"||c==="e"||c==="i"||c==="o"||c==="u";
const sk=f=>{let o="";for(let i=0;i<f.length;i++){const c=f[i];if(isV(c)){if(!i)o+="*"}else if(c!=="h"&&c!=="y")o+=c}return o};
SKO.words=s=>String(s==null?"":s).toLowerCase().replace(/\b(\d{1,2})(?!kgs?\b|gms?\b|gram|ml\b|ltr\b|lit|pcs?\b|pkt|mtr\b|inch|rs\b)([a-z]{3,})/g,"$1 $2").split(/[^a-z0-9\u0900-\u097f]+/).filter(Boolean);/* 5STAR = 5 STAR */
/* ---------- 2) दूरी: मिलती-जुलती आवाज़ सस्ती (e/i, s/ch, g/j …) ---------- */
const PR={};{const add=(t,c)=>t.split(" ").forEach(p=>{PR[p]=c;PR[p[1]+p[0]]=c});add("sC sj Cj gj kg td bv bp pf vf bf mn",.5);add("lr kC vu vo yi ye",.6);add("ck wv zj zs",.4);const V="aeiou";for(const x of V)for(const y of V)if(x!==y)PR[x+y]=.45}
const dc=c=>isV(c)?.5:c==="h"||c==="n"||c==="y"?.6:1;
SKO.dist=function(a,b,lim){const n=a.length,m=b.length;if(Math.abs(n-m)*.5>lim)return 9;let p2=null,p=[0];for(let j=1;j<=m;j++)p[j]=p[j-1]+dc(b[j-1]);
  for(let i=1;i<=n;i++){const c=[p[0]+dc(a[i-1])];let lo=c[0];for(let j=1;j<=m;j++){const x=a[i-1],y=b[j-1];let v=p[j-1]+(x===y?0:PR[x+y]||1);
      v=Math.min(v,p[j]+(x===a[i-2]?.3:dc(x)),c[j-1]+(y===b[j-2]?.3:dc(y)));if(p2&&x===b[j-2]&&a[i-2]===y)v=Math.min(v,p2[j-2]+.7);c[j]=v;if(v<lo)lo=v}
    if(lo>lim)return 9;p2=p;p=c}return p[m]};
const LIM=n=>n<=2?0:n===3?.5:n===4?1:n===5?1.1:n===6?1.5:n===7?1.7:2.2;
/* ---------- 3) एक ही चीज़ के अलग नाम (हर पंक्ति एक चीज़; _ = जुड़ा शब्द) ---------- */
SKO.SYN=`cheeni chini sugar shakkar शक्कर चीनी|bura boora बूरा|gud gur jaggery गुड़|namak salt नमक|sendha sondha rock_salt सेंधा|chawal chaval rice चावल|atta aata flour आटा|suji sooji rava rawa सूजी|besan gram_flour बेसन|toor tur arhar tuvar तुअर अरहर|moong mung मूंग|urad udad उड़द|masoor masur मसूर|chana channa chna chickpeas चना|chhole chole छोले|rajma kidney राजमा|tel oil तेल|sarson mustard सरसों|ghee ghi घी|doodh dudh milk दूध|dahi curd yogurt दही|chhach chach chaas buttermilk छाछ|paneer panir पनीर|makkhan makhan butter मक्खन|mawa khoya khova kova मावा खोया|cheese chiz chezz chij चीज़|malai cream krim kreem मलाई क्रीम|anda egg eggs अंडा|bread bred dabal_roti ब्रेड|pav pao paav पाव|biscuit biskut bikut biscit बिस्कुट cookies cookie|namkeen namkin नमकीन|bhujia bhujiya भुजिया|wafer wafers vefar vaifar वेफर|kurkure kukrke kurkre कुरकुरे|toffee tofi tofy tofee toffi goli candy टॉफी कैंडी|lollipop loli lolipop lolly chups लॉलीपॉप|chocolate choclate choclet chocolet choco चॉकलेट|bubble babal babalgam bubblegum boomer gum|ice_cream icecream aiskrim आइसक्रीम|juice jus जूस|pani water पानी|chai tea chay chaipatti चाय|coffee kofi कॉफी|mirch mirchi merch chilli chili मिर्च मिर्ची|haldi turmeric हल्दी|dhaniya dhania coriander धनिया|jeera zeera cumin जीरा|ajwain ajvain ajwayan अजवाइन|saunf sonf fennel सौंफ|elaichi ilaichi ilaychi ilaishi cardamom इलायची|laung lavang clove cloves long लौंग|dalchini cinnamon दालचीनी|pepper kali_mirch काली_मिर्च|methi fenugreek मेथी|kalonji kalongi mangrail कलौंजी|hing asafoetida हींग|imli imali tamarind इमली|amchur amchoor अमचूर|til sesame तिल|khaskhas poppy खसखस|badam almond almonds बादाम|kaju cashew cashews काजू|kishmish raisin raisins किशमिश|pista pistachio pistachios पिस्ता|akhrot walnut अखरोट|anjeer fig anjir अंजीर|khajur khajoor dates date खजूर|chhuara chhuhara छुहारा|makhana makhna मखाना|moongfali mungfali mufli mumfali peanut peanuts singdana मूंगफली|nariyal coconut gola gota खोपरा khopra नारियल गोला|mishri misri मिश्री|sabudana sago साबूदाना|poha chivda पोहा|mamra murmura murmre kurmura मुरमुरा|dalia daliya दलिया|seviyan vermicelli sevai सेवई|noodles maggi maggie नूडल्स मैगी|achar achaar pickle अचार|chutney chatni चटनी|sauce sos ketchup सॉस|vinegar sirka सिरका|honey shahad शहद|soap sabun साबुन|detergent surf washing_powder सर्फ|toothpaste manjan mazan मंजन|brush brash toothbrush ब्रश|shampoo shampu शैम्पू|agarbatti incense udbatti अगरबत्ती|candle mombatti candles मोमबत्ती|machis machic machish matchbox matches माचिस|kapoor camphor कपूर|mehandi henna mehndi मेहंदी|broom jhadu झाड़ू|mosquito machhar coil मच्छर|blade blades patti ब्लेड|tape tep selotape टेप|katori bowl kator कटोरी|plate thali pattal प्लेट|glass gilas गिलास|spoon chamach चम्मच|disposable dispojal disposal dispojl sispojal डिस्पोज़ल|knife chaku chakoo cchaku चाकू|scissors scissor kainchi kechi kenchi कैंची|lock tala padlock ताला|notebook copy kopi register कॉपी रजिस्टर|pencil pensil पेंसिल|eraser rubber rabar रबर|sharpener shopner chopner sapner cutter शार्पनर कटर|glue gond fevicol gum_bottle गोंद|kela banana केला|seb apple सेब|anar pomegranate अनार|aam mango आम|santra orange संतरा|angoor grapes grap अंगूर|amrud guava amrood अमरूद|nimbu lemon limbu नींबू|mausambi mosambi मौसमी|tarbuj watermelon तरबूज|pyaj pyaz onion प्याज|aloo alu potato आलू|tamatar tomato टमाटर|lahsun garlic लहसुन|adrak ginger अदरक|matar peas mutter मटर|gajar carrot गाजर|pudina podina mint पुदीना|gobi cabbage gobhi गोभी|palak spinach पालक|bhindi okra भिंडी|laddu ladoo ladu लड्डू|barfi burfi बर्फी|gulab_jamun gulabjamun गुलाब_जामुन|halwa halva हलवा|cake kek cke केक|dosa dosha डोसा|pizza piza पिज़्ज़ा|burger bargar बर्गर|chowmein chaumin chowmin chaumeen चाउमीन|sandwich sendvich sandwitch सैंडविच|roll rol रोल|dhokla khaman ढोकला|strawberry stobery stroberi स्ट्रॉबेरी|vicks viks vics vix विक्स|eno ino ईनो|cigarette sigret sigrate सिगरेट|biri bidi beedi बीड़ी|tambaku tobacco तम्बाकू|lighter laitar लाइटर|battery cell sel सेल|tissue tisu napkin टिशू|foil silver_foil फॉइल|thaili polythene polithin थैली|soda soda_water सोडा|chicken chiken chikan sikan चिकन|sweet mithai meetha मिठाई|dry_fruit drayfrut मेवा|center centar centre|gems jems jem|choco_pie chocopie|lays les leys lej|coke koka_kola coca_cola kok|thums_up thumsup thamsap|sprite sprait|frooti fruti fruty|goodday gud_de good_day|parle parleg parle_g|5_star five_star 5star`;
let SM=null;const synMap=()=>{if(SM)return SM;SM=new Map();const add=(k,L)=>{const o=SM.get(k);SM.set(k,o?[...new Set([...o,...L])]:L)};
  SKO.SYN.split("|").forEach(g=>{const L=[...new Set(g.trim().split(/\s+/).map(w=>SKO.fold(w.replace(/_/g,""))))].filter(x=>x.length>1);L.forEach(k=>add(k,L))});return SM};
/* ---------- 4) सूची (फ़ोन की याद में, सामान बदलने पर ही दोबारा) ---------- */
const PKG=/^(pkt|pkts|packet|pack|pcs|pc|pic|piece|peace|wala|wali|vala|vali|ka|ki|ke|ek|rs|rupees|rupaye|rupye|vala|का|की|के|वाला|वाली|एक|रुपये|पीस|पैकेट)$/;
let IX=null;
SKO.index=function(items){const T=new Map(),A=items||[];
  const put=(f,i,w,raw)=>{if(!f||f.length<1)return;let t=T.get(f);if(!t){t={f,r:raw&&/^[a-z]{4,}$/.test(raw)?raw:"",k:sk(f),n:/^\d/.test(f),L:new Map()};T.set(f,t)}const o=t.L.get(i)||0;if(w>o)t.L.set(i,w)};
  A.forEach((it,i)=>{if(!it||it.active===false)return;const en=root.SN&&SN.en?SN.en(it):"";
    [[it.name,1],[it.short,1],[it.hi,.98],[en,.98],[it.alias,.95],[it.cw,.87]/* श्रेणी के शब्द — सिर्फ़ ऑर्डर-पेज देता है */].forEach(([s,w])=>{if(!s)return;const W0=SKO.words(s).filter(x=>!PKG.test(x)),W=W0.map(SKO.fold);W.forEach((f,k)=>{put(f,i,w,W0[k]);if(k&&f.length>1&&W[k-1].length>1&&f.length<=7&&W[k-1].length<=7&&!/^\d/.test(f))put(W[k-1]+f,i,w*.96)})})});
  IX={src:A,n:A.length,at:Date.now(),T:[...T.values()].map(t=>{t.L=[...t.L];return t})};return IX};
const idx=items=>{const A=items||(typeof S!=="undefined"&&S.items)||[];if(!IX||IX.src!==A||IX.n!==A.length||Date.now()-IX.at>5*60e3)SKO.index(A);return IX};
SKO.warm=()=>{try{idx()}catch(e){}};
function tScore(Q,t){const q=Q.f,f=t.f;if(f===q)return 1;
  if(Q.syn){if(Q.syn.has(f))return .97;if(f.length>5)for(const s of Q.syn)if(s.length>=4&&f.startsWith(s))return .88}
  if((q.length>=3||q.length===2&&!Q.m)&&f.startsWith(q))return .94-Math.min(.12,(f.length-q.length)*.015);
  if(Q.n||t.n)return 0;
  if(f.length>=4&&q.startsWith(f)&&q.length-f.length<=2)return .84;
  if(q.length>=4&&f.includes(q))return .7;
  if(q.length<3)return 0;
  const lim=LIM(q.length),a=q[0],b=f[0];let best=0;
  if(a===b||PR[a+b]||(q.length>=6&&(q[1]===f[1]&&q[2]===f[2]||q[1]===f[0]))){let d=SKO.dist(q,f,lim);if(Q.r&&t.r&&d>.7)d=Math.min(d,SKO.dist(Q.r,t.r,lim));if(d<=lim)best=.92-.13*d;
    if(q.length>=4&&f.length>q.length+1){d=Math.min(SKO.dist(q,f.slice(0,q.length),lim),SKO.dist(q,f.slice(0,q.length+1),lim));if(d<=lim)best=Math.max(best,.85-.15*d)}}
  if(best<.72&&Q.k===t.k&&(Q.k.length>=3||(Q.k.length===2&&Math.max(q.length,f.length)<=5)))best=Math.max(best,Q.k.length>=3?.72:.6);
  return best}
const mk=(f,m,raw)=>{const y=synMap().get(f);return {f,m,r:raw&&/^[a-z]{5,}$/.test(raw)?raw:"",k:sk(f),n:/^\d/.test(f),syn:y?new Set(y):null}};
/* खोज: [{it,sc}] सबसे अच्छा पहले। opt: {items,max,ok(it),min} */
SKO.search=function(text,opt){opt=opt||{};const I=idx(opt.items);let W=SKO.words(text);if(W.length>1){const w2=W.filter(w=>!PKG.test(w));if(w2.length)W=w2}
  W=W.filter(w=>SKO.fold(w)).slice(0,6);const F=W.map(SKO.fold);if(!F.length||(F.length===1&&F[0].length<2))return [];
  const one=(f,raw)=>{const Q=mk(f,F.length>1,raw),R=new Map();for(const t of I.T){const s=tScore(Q,t);if(s>0)for(const [i,w] of t.L){const v=s*w;if(v>(R.get(i)||0))R.set(i,v)}}return R};
  const M=F.map((f,k)=>one(f,W[k])),J=[];for(let k=1;k<F.length;k++)J[k]=F[k-1].length>1&&F[k].length>1&&!/^\d/.test(F[k])?one(F[k-1]+F[k]):null;
  const wt=F.map((f,k)=>/^\d/.test(f)?.5:W[k].length<=2?.6:1),tw=wt.reduce((a,b)=>a+b,0),cand=new Set();M.forEach(m=>m.forEach((v,i)=>cand.add(i)));J.forEach(m=>m&&m.forEach((v,i)=>{if(v>=.7)cand.add(i)}));
  const top=typeof S!=="undefined"&&S.top7||{},L=[];
  cand.forEach(i=>{const it=I.src[i];if(!it||it.active===false||opt.ok&&!opt.ok(it))return;const v=F.map((f,k)=>M[k].get(i)||0);
    for(let k=1;k<F.length;k++){const j=J[k]&&J[k].get(i)||0;if(j>=.7){v[k]=Math.max(v[k],j);v[k-1]=Math.max(v[k-1],j)}}
    const hit=v.reduce((a,x,k)=>a+(x>0?wt[k]:0),0);const part=hit<tw*.99;if(part&&(F.length<2||hit<tw*.5||Math.max(...v)<.8))return;
    let sc=v.reduce((a,x,k)=>a+(x||(part?.42:0))*wt[k],0)/tw;if(part)sc*=.95;L.push({it,sc:sc+Math.min(.06,Math.log(1+(+top[it.id]||0))*.012),full:!part})});
  /* याद: साथी ने पहले इसी नाम पर जो चुना */
  const al=SKO.learned(text);if(al)Object.entries(al).forEach(([id,c])=>{const it=I.src.find(x=>x&&x.id===id&&x.active!==false);if(!it||opt.ok&&!opt.ok(it))return;const o=L.find(x=>x.it===it);const b=c>=2?1.2:1.02;if(o){o.sc=Math.max(o.sc,b);o.al=c;o.full=true}else L.push({it,sc:b,al:c,full:true})});
  L.sort((a,b)=>b.sc-a.sc);const best=L.length?L[0].sc:0,min=Math.max(opt.min||.56,best-(best>=.9?.3:.2));
  return L.filter(x=>x.sc>=min).slice(0,best<.76?Math.min(5,opt.max||24):opt.max||24)};
SKO.find=(t,opt)=>SKO.search(t,opt).map(x=>x.it);
/* ---------- 5) याद (साथी ने क्या चुना) ---------- */
SKO.key=t=>SKO.words(t).map(SKO.fold).join("_").replace(/[^A-Za-z0-9_]/g,"").slice(0,40);
SKO.data=()=>{try{return root.SXY&&SXY.data?(SXY.data.al||{}):{}}catch(e){return {}}};
SKO.learned=t=>{const k=SKO.key(t);return k?SKO.data()[k]||null:null};
SKO.learn=function(t,id){try{const k=SKO.key(t);if(!k||k.length<3||!id||!root.SXY||!SXY.data)return;const A=SXY.data.al||(SXY.data.al={}),o=A[k]||(A[k]={});o[id]=(+o[id]||0)+1;SXY.saveAl&&SXY.saveAl(k,id,o[id])}catch(e){}};
/* उधार की वसूली XYZ में? (UDHARI ₹…) */
SKO.isUdhar=t=>SKO.words(t).some(w=>/^(udhar|udhari|udhaar|udhri|baki|bakaya|jama|vasuli|उधार|उधारी|बाकी|बकाया|वसूली|जमा)$/.test(w));
/* ---------- 6) बिलिंग की खोज: सही मेल न हो तो मिलते-जुलते ---------- */
const letters=q=>(String(q).match(/[a-z\u0904-\u0939]/gi)||[]).length;
/* L = पुरानी खोज का नतीजा → {list, fz}. fz=1 तभी जब यहाँ के मिलते-जुलते लगे */
SKO.assist=function(q,L,ok){if(letters(q)<(/[\u0900-\u097f]/.test(q)?2:3))return null;const ql=String(q).toLowerCase().trim();
  /* दो या ज़्यादा शब्द: हर शब्द अलग-अलग मिले वाला सामान भी (AMUL MILK → AMUL GOLD MILK 500ML), सबसे ज़्यादा बिकने वाला ऊपर */
  if(L.length&&SKO.words(ql).filter(w=>!/^\d/.test(w)).length>1){const R=SKO.search(q,{ok,max:24}).filter(x=>x.full&&x.sc>=.93),seen=new Set(R.map(x=>x.it.id));if(!R.some(x=>!L.includes(x.it)))return null;return {list:R.map(x=>x.it).concat(L.filter(i=>!seen.has(i.id))),fz:0}}
  if(L.length){/* पुरानी खोज में कोई शब्द सच में इसी से शुरू होता है → कुछ मत छेड़ो */
    if(L.some(i=>SKO.words([i.name,i.short,i.hi,i.alias,root.SN&&SN.en?SN.en(i):"",i.id].join(" ")).some(w=>w.startsWith(ql))||/[^a-z\u0900-\u097f]/.test(ql)))return null}
  const R=SKO.search(q,{ok,max:24});if(!R.length)return null;const F=R.map(x=>x.it),seen=new Set(F.map(i=>i.id));
  return {list:F.concat(L.filter(i=>!seen.has(i.id))),fz:R[0].full&&R[0].sc>=.93&&!L.length&&SKO.words(q).length>1?0:1}};
/* किसी भी दूसरे खोज-डिब्बे के लिए: पुराना नतीजा खाली हो तभी मिलते-जुलते */
SKO.or=function(L,q,ok,max){try{if(L.length||letters(q)<3)return L;return SKO.find(q,{ok,max:max||12})}catch(e){return L}};
/* "amul milk 500" — 500 मात्रा नहीं, नाप है (मिले सामान के नाम में 500 लिखा हो) */
SKO.asSize=function(qq,L){if(!(qq>=50))return null;const s=String(qq),R=L.filter(i=>SKO.words((i.name||"")+" "+(i.size||"")).some(w=>w===s||(w.startsWith(s)&&/^\d+[a-z]+$/.test(w)&&parseInt(w,10)===+s)));return R.length?R:null};
/* मिलते-जुलते में से जो टाइल दबाई, वह याद */
SKO._fz="";if(typeof document!=="undefined")document.addEventListener("click",e=>{try{const t=e.target.closest&&e.target.closest("#grid [data-item],#qov [data-qov]");if(!t||typeof S==="undefined"||S.tab!=="bill"||!String(S.q||"").trim()||!SKO._fz)return;SKO.learn(SKO._fz,t.dataset.item||t.dataset.qov)}catch(x){}},true);
if(typeof document!=="undefined")setTimeout(()=>{try{(root.requestIdleCallback||(f=>setTimeout(f,1)))(SKO.warm)}catch(e){}},9000);
})(typeof window!=="undefined"?window:globalThis);
