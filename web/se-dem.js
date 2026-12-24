/* 🏭 कंपनी-वार माँग (Demand) — 14-12-2026, विक्रम जी: "बिलिंग पेज के 🔍 में तीसरा खाना — कंपनी चुनो, बड़ी फोटो, स्टॉक, कितने दिन चलेगा;
   माँग-थैला, सप्लायर-वार 2 इंच पर्ची, माल आने पर मिलान, मालिक का सार" — window.SDM
   योजना/ब्योरा: docs/कंपनी-माँग-और-स्कैनर-14-12.md (भाग A) · जाँच: tests/dem.py
   ⚖ पत्थर के नियम: बिलिंग कभी न रुके (यहाँ हर काम try/catch में, बिल से कोई लेना-देना नहीं) · खरीद भाव साथी को कभी नहीं (sup.json/थैला/पर्ची में
   कोई भाव नहीं; मालिक की सेटिंग पर सिर्फ़ मालिक के फोन की छपाई में) · कुल बिक्री ₹ सिर्फ़ मालिक (नियम 10) · पर्चियाँ कभी नहीं मिटतीं (arrayUnion) ·
   177/भैरव का डेटा कभी न मिले (sup.json का _org) · S = const (typeof S)।
   Firebase (मुफ़्त सीमा 50k/दिन — 13-12 को ख़त्म हुई थी):
   • days/<d>/meta/dsale {v:1,q:{id:मात्रा},a:{id:₹},n:बिल,ts,by} — बीते दिन की सामान-वार बिक्री; पहला फोन उस दिन के बिल एक बार पढ़कर लिखता है
     (पहले से हो तो नहीं), बाकी फोन 1 doc पढ़ते हैं; फोन की याद (localStorage sdm_ds) में रहे तो दोबारा कभी नहीं। आज = S.dayBills (0 पढ़ाई)।
   • days/_mang/meta/thaila {L:{key:{id|nm,q,by,byName,ts,ub,ubName,ph?,new?}}} — माँग-थैला (सब फोन एक); शीट खुली हो तभी सुनना।
   • days/_mang/meta/sup {M:{id:सप्लायर},lead0:दिन} (मालिक) · days/_mang/meta/brand {L:{id:{b,old,by,byName,ts}}} (कंपनी भरी — मालिक की रिपोर्ट)
   • days/<d>/meta/mslip {L:[पर्ची…]} — पर्चियाँ, सिर्फ़ जुड़ती हैं। */
window.SDM=(function(){"use strict";const SDM={};
const n=v=>{const x=parseFloat(String(v==null?"":v).replace(",","."));return isFinite(x)?x:0},R2=v=>Math.round(n(v)*100)/100;
const E=s=>typeof esc==="function"?esc(s):String(s==null?"":s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const RS=v=>typeof rs==="function"?rs(v):"₹"+Math.round(n(v));
const T=()=>typeof today==="function"?today():new Date().toISOString().slice(0,10);
const own=()=>typeof S!=="undefined"&&!!S.isOwner;
const IT=id=>{try{return typeof item==="function"?item(id):null}catch(e){return null}};
const ITEMS=()=>typeof S!=="undefined"&&Array.isArray(S.items)?S.items:[];
const NM=it=>!it?"":(window.SE&&SE.capNm?SE.capNm(it.short||it.name||""):String(it.short||it.name||"").toUpperCase());
const CAT=it=>{try{return typeof mcat==="function"?mcat(it):(it&&it.cat)||""}catch(e){return ""}};
const STK=id=>{const p=typeof S!=="undefined"&&S.pstock&&S.pstock[id];return p?n(p.qty):0};
const CANON=r=>window.SRK&&SRK.canon?SRK.canon(r||""):String(r||"").trim().toUpperCase();
const dAdd=(d,k)=>{const x=new Date(d+"T12:00:00");x.setDate(x.getDate()+k);return x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0")};
const fd=d=>String(d||"").split("-").reverse().join("-");
const LS={g:(k,def)=>{try{const v=localStorage.getItem(k);return v==null?def:JSON.parse(v)}catch(e){return def}},s:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const DB=()=>{try{return typeof S!=="undefined"&&!S.demo&&S.db?S.db:null}catch(e){return null}};
const FV=()=>window.firebase&&firebase.firestore&&firebase.firestore.FieldValue;
const WHO=()=>({by:(typeof S!=="undefined"&&S.uid)||"",byName:typeof biller==="function"?biller():""});
const toastS=m=>{try{if(typeof toast==="function")toast(m)}catch(e){}};
const REAL=it=>window.SIV&&SIV.real?SIV.real(it):!!it&&it.active!==false&&!it.virtual&&!it.packOf;
SDM.reads={dsale:0,bills:0,thaila:0,slip:0,sup:0,brand:0};SDM.writes={dsale:0};
SDM.PHMAX=6144;SDM.PHN=10;SDM.DAYS=30;SDM.AVG=28;SDM.HOT=7;SDM.SAFE=3;SDM.COVER=14;SDM.LOW=7;SDM.CLIP=3;SDM.DEADMIN=20;

/* ================= A2: शुद्ध हिसाब (टेस्ट: tests/dem.py, node) =================
   ser = खुले दिनों की बिक्री (पुराना→नया, आख़िरी = कल), stock = अभी का स्टॉक (null = गिना नहीं जाता)
   • औसत: आख़िरी 28 दिन; आख़िरी 7 दिन का वज़न 2। • त्योहार-उछाल काट: बिक्री वाले दिनों का बीच का मान (median) × 3 से ऊपर का दिन = उतना ही
     (4+ बिक्री-दिन = median×3; 14-12: 2-3 बिक्री-दिन = दूसरा सबसे बड़ा (कम से कम 1) ×3; 1 दिन = कोई काट नहीं)। • दिन बचे = स्टॉक ÷ औसत। • माँगो जब दिन बचे < लाने के दिन (lead, पहले से 2) + 3 सुरक्षा।
   • सुझाव = 14 दिन की बिक्री − स्टॉक, पेटी (pk) पर ऊपर गोल। • स्टॉक माइनस = "count" (⚠ पहले गिनती, सुझाव नहीं)।
   • 14-12: track:false (स्टॉक गिना ही नहीं जाता, stock=null) = "nt" (⚪ गिना नहीं जाता — धूसर, सुझाव नहीं, "पहले गिनें" में नहीं गिना)।
   • सारे दिन (कम से कम 20 खुले दिन) 0 बिक्री = "dead" (🪦 मरा माल, माँग में नहीं)। */
const med=a=>{if(!a.length)return 0;const s=[...a].sort((x,y)=>x-y),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2};
SDM.calc=function(ser,stock,o){o=o||{};ser=(ser||[]).map(n);const lead=o.lead!=null?n(o.lead):2,safe=o.safe!=null?n(o.safe):SDM.SAFE,cover=o.cover||SDM.COVER,pk=Math.max(1,Math.round(n(o.pk)||1));
  const L=ser.slice(-SDM.AVG),nz=L.filter(x=>x>0),m=med(nz),sz=[...nz].sort((a,b)=>a-b);
  const cap=nz.length>=4?m*SDM.CLIP:nz.length>=2?Math.max(1,sz[sz.length-2])*SDM.CLIP:Infinity;
  let sw=0,sv=0;L.forEach((x,i)=>{const w=i>=L.length-SDM.HOT?2:1;sw+=w;sv+=w*Math.min(x,cap)});
  const avg=sw?sv/sw:0,sum=ser.reduce((a,x)=>a+x,0),clip=L.filter(x=>x>cap).length;
  const r={avg:Math.round(avg*1000)/1000,cap:isFinite(cap)?R2(cap):null,clip,sum:R2(sum),dl:null,need:false,sugg:0,st:"ok",lead,pk};
  if(stock!=null&&n(stock)<-0.001){r.st="count";return r}  /* माइनस = गड़बड़ → पहले गिनती (मरा माल से भी पहले) */
  if(sum<=0&&ser.length>=(o.deadMin||SDM.DEADMIN)){r.st="dead";r.dl=stock==null?null:(n(stock)>0?Infinity:0);return r}
  if(stock==null){r.st="nt";return r}  /* 14-12: गिना नहीं जाता — अलग हाल, सुझाव नहीं */
  if(!isFinite(Number(stock))){r.st="count";return r}
  const st=n(stock);r.dl=avg>0?Math.round(st/avg*10)/10:(st>0?Infinity:0);
  r.need=avg>0&&r.dl<lead+safe;
  if(r.need){const raw=Math.max(1,Math.ceil(cover*avg-st-1e-9));r.sugg=Math.ceil(raw/pk)*pk}
  r.st=st<=0?"out":r.dl<SDM.LOW?"low":"ok";return r};
/* 🧯 14-12 (सुझाव 6, विक्रम जी): ज़रूरत से ज़्यादा मँगाना — थैले की मात्रा + स्टॉक कितने दिन चलेगा; 4 हफ़्ते (2×COVER) से ऊपर या मरा माल = पीली चेतावनी।
   रोक कभी नहीं (नियम 16 जैसा) — सिर्फ़ थैले की लाइन पर "⚠ ज़्यादा"। शुद्ध: tests/dem.py */
SDM.over=function(q,stock,avg,o){o=o||{};q=n(q);const st=Math.max(0,n(stock)),pk=Math.max(1,n(o.pk)||1),lim=(o.cover||SDM.COVER)*2;
  if(q<=0)return null;if(o.dead||(!(n(avg)>0)&&o.days>=SDM.DEADMIN))return {dead:true,days:null,txt:"⚠ बिक नहीं रहा — मँगाना ठीक?"};
  if(!(n(avg)>0))return null;const days=Math.round((st+q)/n(avg));
  return days>lim&&q>pk?{dead:false,days,txt:"⚠ ज़्यादा: ~"+days+" दिन का माल"+(st>0?" (स्टॉक "+R2(st)+" पहले से)":"")}:null};
SDM.ST={ok:["🟢","है"],low:["🟡","कम"],out:["🔴","ख़त्म"],count:["⚠","पहले गिनती"],nt:["⚪","गिना नहीं जाता"],dead:["🪦","मरा माल"]};

/* ---------- A1: कंपनी ---------- */
SDM.BUILTIN=["CADBURY","BIKAJI","EVEREST","AMUL","HALDIRAM","PARLE","BRITANNIA","NESTLE","MDH","TATA","DABUR","PATANJALI","ITC","SUNFEAST","LAYS","KURKURE","COLGATE","HUL",
  "FORTUNE","INDIA GATE","TAPARIA","CATCH","MAGGI","KISSAN","BINGO","PEPSI","COCA COLA","BALAJI","DOMS","CAMLIN","20-20","PRIYAGOLD","ANMOL","SAFFOLA","AASHIRVAAD","RAJDHANI","GOLDIEE","KELLOGGS","HORLICKS","BOURNVITA","DETTOL","LIFEBUOY","LUX","DOVE","CLINIC PLUS","SURF EXCEL","VIM","RIN","WHEEL","GHADI","NIRMA","HARPIC","LIZOL","ODONIL","GOOD KNIGHT","ALL OUT","HIT","MORTEIN","PARACHUTE","DABUR AMLA","BAJAJ","KEO KARPIN","HIMALAYA","PONDS","FAIR & LOVELY","GLOW & LOVELY","VASELINE","NIVEA","GILLETTE","EVEREADY","NIPPO","FEVICOL","CINTHOL","SANTOOR","MEDIMIX","PEARS","REXONA","VIVEL","PATANJALI","KWALITY WALLS","HAVMOR","FROOTI","MAAZA","SPRITE","THUMS UP","LIMCA","MIRINDA","7UP","MOUNTAIN DEW","STING","RED BULL","REAL","TROPICANA","PAPER BOAT","MOTHER DAIRY","SARAS","GOWARDHAN","NANDINI","UNIBIC","MCVITIES","CREMICA","ANMOL","OREO","HIDE & SEEK","DARK FANTASY","GOOD DAY","MARIE GOLD","TIGER","MONACO","KRACKJACK","HAPPY HAPPY","PARLE-G","MANGO BITE","KACHA MANGO","PULSE","ALPENLIEBE","CENTER FRESH","CENTER FRUIT","MENTOS","EKLAIRS","FIVE STAR","5 STAR","DAIRY MILK","KITKAT","MUNCH","PERK","GEMS","SNICKERS","BOURBON"];
const bk=s=>String(s||"").toUpperCase().replace(/[^A-Z0-9ऀ-ॿ&]/g,"");
const ODD=/^(-+|NA|N\/A|NONE|NIL|LOCAL|LOOSE|KHULA|OTHER|OTHERS|GENERIC|UNBRANDED|NO BRAND|\d+|\.+|\?+)$/;
SDM.brandOf=it=>{const b=String(it&&it.brand||"").replace(/\s+/g," ").trim().toUpperCase();return !b||ODD.test(b)||bk(b).length<2?"":b};
/* कंपनी-नाम → एक चाबी (FRUTIN'S = FRUTINS, HALDIRAMS = HALDIRAM) */
let BRK=null;const brKey=k=>{k=bk(k);if(BRK&&BRK.alias[k])return BRK.alias[k];return k};
SDM.brandIdx=function(){const C={},D={};for(const it of ITEMS()){const b=SDM.brandOf(it);if(!b)continue;const k=bk(b);C[k]=C[k]||{};C[k][b]=(C[k][b]||0)+1}
  for(const b of SDM.BUILTIN){const k=bk(b);if(!C[k]){C[k]={[b]:0}}}
  const alias={};Object.keys(C).forEach(k=>{if(k.length>3&&/S$/.test(k)&&C[k.slice(0,-1)])alias[k]=k.slice(0,-1)});
  Object.entries(C).forEach(([k,v])=>{const t=alias[k]||k;D[t]=D[t]||{};Object.entries(v).forEach(([nm,c])=>D[t][nm]=(D[t][nm]||0)+c)});
  const nm={};Object.entries(D).forEach(([k,v])=>{nm[k]=Object.entries(v).sort((a,b)=>b[1]-a[1]||a[0].length-b[0].length)[0][0]});
  BRK={alias,nm,keys:Object.keys(nm).sort((a,b)=>b.length-a.length)};return BRK};
/* नाम से कंपनी का अंदाज़ा: पहले 1-3 शब्द किसी जानी कंपनी से मिलें (HALDIRAMS BHUJIA → HALDIRAM) */
SDM.guess=function(it){if(!BRK)SDM.brandIdx();const w=String(it&&(it.name||it.short)||"").toUpperCase().split(/[^A-Z0-9&'ऀ-ॿ-]+/).filter(Boolean);
  for(let k=Math.min(3,w.length);k>=1;k--){let key=bk(w.slice(0,k).join(""));if(key.length<2)continue;if(BRK.alias[key])key=BRK.alias[key];
    if(BRK.nm[key])return BRK.nm[key];if(/S$/.test(key)&&BRK.nm[key.slice(0,-1)])return BRK.nm[key.slice(0,-1)]}
  return ""};
const LCAT=[["dal","🫘 दाल",/\bDAA?L\b|दाल|\bCHANA\b|RAJMA|MASOOR|\bURAD\b|TOOR|TUAR|ARHAR|\bMOTH\b|LOBIYA|KABULI|चना|मूंग/],
  ["masala","🌶️ मसाला",/MASALA|मसाला|HALDI|हल्दी|MIRCH|मिर्च|JEERA|JIRA|जीरा|DHANIYA|धनिया|AJWAIN|SAUNF|सौंफ|HING|हींग|METHI|\bRAI\b|ELAICHI|LAUNG|DALCHINI|TEJ ?PATTA|KASURI/],
  ["namkeen","🥨 नमकीन",/NAMKEEN|नमकीन|BHUJIA|भुजिया|MIXTURE|\bSEV\b|सेव|CHIPS|MATHRI|KHAKHRA|MOONGFALI|PEANUT|SINGDANA|CHAKLI|PAPAD|पापड़|DALMOTH/],
  ["dry","🥜 ड्राई फ्रूट",/KAJU|BADAM|ALMOND|PISTA|KISHMISH|RAISIN|MAKHANA|AKHROT|WALNUT|ANJEER|KHAJUR|DATES|CASHEW|काजू|बादाम|मखाना|किशमिश/],
  ["atta","🌾 आटा-चावल",/\bATTA\b|आटा|MAIDA|मैदा|SUJI|SOOJI|\bRAVA\b|सूजी|BESAN|बेसन|\bRICE\b|CHAWAL|चावल|POHA|पोहा|DALIYA|दलिया/],
  ["oil","🫗 तेल-घी",/\bOIL\b|तेल|GHEE|घी|VANASPATI/],["sugar","🧂 चीनी-नमक-गुड़",/SUGAR|CHEENI|चीनी|SHAKKAR|\bGUD\b|गुड़|JAGGERY|MISRI|\bSALT\b|NAMAK|नमक/],
  ["tea","☕ चाय-कॉफी",/\bTEA\b|\bCHAI\b|चाय|COFFEE/]];
SDM.lcat=function(it){const s=String((it&&it.name)||"")+" "+String((it&&it.hi)||"");for(const [k,t,re] of LCAT)if(re.test(s.toUpperCase())||re.test(s))return [k,t];
  try{const c=CAT(it),sb=typeof SUBS!=="undefined"&&SUBS[c]?SUBS[c].find(x=>x[0]===it.sub):null;if(sb)return ["s-"+sb[0],sb[1]];
    const cc=typeof CATS!=="undefined"?CATS.find(x=>x[0]===c):null;if(cc)return ["c-"+c,cc[1]]}catch(e){}return ["etc","📦 बाकी"]};

/* ---------- A4: सप्लायर (खरीद-बही sup.json — कोई भाव नहीं) ---------- */
SDM.sj=null;let _sjP=null;SDM.supReset=()=>{SDM.sj=null;_sjP=null};
SDM.supLoad=function(){if(SDM.sj)return Promise.resolve(SDM.sj);if(_sjP)return _sjP;
  const u=(window.SPK&&SPK.url?SPK.url("data/kharid/sup.json"):"data/kharid/sup.json")+"?h="+Math.floor(Date.now()/36e5);
  /* 🔒 14-12: मालिक = ताले वाली बही (SPC.khAll → sup); साथी/न खुले = पुराना खुला sup.json (अब ठूँठ, खाली) */
  const lk=window.SPC&&SPC.khAll?SPC.khAll().then(J=>J&&J.sup&&J.sup.items?J.sup:null).catch(()=>null):Promise.resolve(null);
  _sjP=lk.then(J=>J||fetch(u,{cache:"no-cache"}).then(r=>r.ok?r.json():null)).then(j=>{const o=((window.SE_CONFIG||{}).org)||"mh177";
    SDM.sj=j&&j._org===o&&j.items?j:{items:{},bc:{},nm:{}};return SDM.sj}).catch(()=>{_sjP=null;return {items:{},bc:{},nm:{}}});return _sjP};
let SUPD={M:{},lead0:2,lead:{},ts:0};
const sref=()=>DB()?DB().doc("days/_mang/meta/sup"):null;
SDM.supDocLoad=async function(force){if(!force&&Date.now()-SUPD.ts<10*60e3)return SUPD;const r=sref();if(!r){SUPD.ts=Date.now();return SUPD}
  try{const g=await r.get();SDM.reads.sup++;const x=g&&g.exists?g.data():{};SUPD={M:x.M||{},lead0:x.lead0!=null?n(x.lead0):2,lead:x.lead||{},ts:Date.now()}}catch(e){}return SUPD};
SDM.supName=s=>String(s||"").replace(/\s*[(\[].*$/,"").replace(/\s+/g," ").trim().toUpperCase();
const codesOf=it=>[it.bc,it.barcode,...(Array.isArray(it.bcs)?it.bcs:[]),...(Array.isArray(it.codes)?it.codes:[])].map(x=>String(x||"").replace(/\D/g,"")).filter(x=>x.length>=6);
let PIX={k:"",M:{}};
const pIdx=()=>{const P=purchAll(),k=P.length+"|"+P.reduce((a,p)=>a+(p.ts||0),0);if(PIX.k===k)return PIX.M;const M={};
  for(const p of P){if(!p||p.cancelled||!p.supName)continue;for(const l of p.lines||[]){if(!l||!l.id)continue;const x=IT(l.id),id=x&&x.packOf?x.packOf:l.id;if(!M[id]||String(p.date||"")>String(M[id].date||""))M[id]=p}}
  PIX={k,M};return M};
const purchAll=()=>{if(typeof S==="undefined")return [];const seen=new Set(),out=[];[...(S.purch||[]),...(S.purchHist||[])].forEach(p=>{if(p&&!seen.has(p.id)){seen.add(p.id);out.push(p)}});return out};
/* सप्लायर कौन: मालिक का चुना → खरीद-बही (id → बारकोड → नाम; 14-12: न मिले तो इसके पैकेट वाले सामान (packOf) से, पीस में) → इस फोन की खरीद (मालिक) → सामान का supplier खाना
   PI = pIdx() एक बार (SDM.rows/bagGroups देते हैं) — हर सामान पर दोबारा नहीं */
const jLook=(J,it)=>{let x=(J.items||{})[it.id];if(!x&&J.bc)for(const c of codesOf(it)){if(J.bc[c]){x=J.bc[c];break}}
  if(!x&&J.nm){const k=String(it.name||"").replace(/\s+/g," ").trim().toUpperCase();x=J.nm[k]}return x&&x.s?x:null};
let PKO=null;const pkOf=()=>{const M={};ITEMS().forEach(x=>{if(x&&x.packOf&&n(x.perPack)>0&&x.active!==false)(M[x.packOf]=M[x.packOf]||[]).push(x)});return M};
SDM.supOf=function(it,PI){if(!it)return {s:"",src:""};if(SUPD.M[it.id])return {s:SDM.supName(SUPD.M[it.id]),src:"own"};const J=SDM.sj||{};
  const x=jLook(J,it);if(x)return {s:SDM.supName(x.s),src:"bahi",d:x.d,pk:x.pk,q:x.q};
  /* 📦 पैकेट (packOf = यह पीस) खरीद-बही में — पेटी = पैकेट/पेटी × perPack पीस (SDM.pack जैसा, पीस में) */
  if(!it.packOf)for(const pp of (PKO||(PKO=pkOf()))[it.id]||[]){const y=jLook(J,pp);if(!y)continue;const per=n(pp.perPack);
    return {s:SDM.supName(y.s),src:"bahi",d:y.d,pk:Math.round((n(y.pk)>1?n(y.pk):1)*per),q:y.q!=null?R2(n(y.q)*per):y.q,via:pp.id}}
  const best=(PI||pIdx())[it.id];if(best)return {s:SDM.supName(best.supName),src:"app",d:best.date};
  if(it.supplier)return {s:SDM.supName(it.supplier),src:"item"};return {s:"",src:""}};
let PKM=null;const pkMap=()=>{const M={};ITEMS().forEach(x=>{if(x&&x.packOf&&n(x.perPack)>1&&x.active!==false&&!M[x.packOf])M[x.packOf]=n(x.perPack)});return M};
SDM.pack=function(it,sp){const s=sp||SDM.supOf(it);if(s.pk>1)return Math.round(s.pk);const pm=PKM||pkMap();if(pm[it.id])return Math.round(pm[it.id]);
  return n(it.perPack)>1?Math.round(n(it.perPack)):1};
SDM.leadOf=s=>SUPD.lead&&SUPD.lead[s]!=null?n(SUPD.lead[s]):(SUPD.lead0!=null?SUPD.lead0:2);
SDM.SUPS=()=>{const set=new Set();Object.values((SDM.sj||{}).items||{}).forEach(x=>x.s&&set.add(SDM.supName(x.s)));Object.values((SDM.sj||{}).bc||{}).forEach(x=>x.s&&set.add(SDM.supName(x.s)));
  ((typeof S!=="undefined"&&S.suppliers)||[]).forEach(x=>x&&x.name&&set.add(SDM.supName(x.name)));Object.values(SUPD.M||{}).forEach(x=>set.add(SDM.supName(x)));return [...set].filter(Boolean).sort()};

/* ---------- बिक्री का सार: days/<d>/meta/dsale (एक बार लिखा, फिर सिर्फ़ 1 doc) ---------- */
/* 🛡 14-12 (जाँच): कमज़ोर/बंद नेट पर पढ़ाई ग़लत/खाली न हो — बिल और dsale सिर्फ़ सर्वर से ({source:"server"}); सर्वर न मिले तो cache/SRR से
   दिखाओ पर न लिखो, न याद रखो। dsale लिखना + फोन की याद सिर्फ़ जब n>0 और दिन ≤ आज−2 (कल = गिनो पर पक्का नहीं — देर से चढ़े बिल)।
   a (₹) सिर्फ़ मालिक का फोन लिखे/रखे; साथी के फोन q/n ही (नियम 10)। याद से बाहर वाली (t:1) सिर्फ़ इस बार की। */
let DS=LS.g("sdm_ds",{})||{};
const DCUT=()=>dAdd(T(),-2);
const dsKeep=()=>{const lim=dAdd(T(),-(SDM.DAYS+10)),cut=DCUT(),O=own(),keep={};Object.keys(DS).forEach(d=>{if(d<lim){delete DS[d];return}const x=DS[d];
  if(!x||x.t||d>cut||!(n(x.n)>0))return;keep[d]=O?x:{v:1,q:x.q||{},n:n(x.n),...(x.b?{b:x.b}:{})}});LS.s("sdm_ds",keep)};
SDM.keep=()=>dsKeep();
SDM.daySum=function(bills){const st=window.SIV&&SIV.stat?SIV.stat(bills):{};const q={},a={};Object.entries(st).forEach(([id,o])=>{if(o.q){q[id]=R2(o.q);a[id]=Math.round(n(o.amt))}});
  /* b = कितने बिलों में (24-12): "सबसे ज़्यादा बिकने वाले" का क्रम (S.top7) अब इसी सार से — पहले हर फ़ोन रोज़ 15 दिन के सारे बिल पढ़ता था (≈2,000+ पढ़ाई) */
  const b={};(bills||[]).forEach(x=>{if(!x||x.cancelled)return;new Set((x.lines||[]).map(l=>l.id)).forEach(id=>{if(id)b[id]=(b[id]||0)+1})});
  return {v:1,q,a,b,n:(bills||[]).filter(b=>b&&!b.cancelled&&b.mode!=="inst").length}};
SDM.days=()=>{const t=T(),L=[];for(let i=SDM.DAYS;i>=1;i--)L.push(dAdd(t,-i));return L};
/* याद में रखो: ok = सर्वर से पक्का + दिन ≤ आज−2 → फोन की याद; नहीं तो सिर्फ़ इस बार (t:1)। n=0 = याद में नहीं (अगली बार फिर देखो) */
const dsPut=(d,s,ok)=>{const x={v:1,q:(s&&s.q)||{},n:n(s&&s.n),...(s&&s.b?{b:s.b}:{}),...(own()&&s&&s.a?{a:s.a}:{})};if(x.n>0){if(!(ok&&d<=DCUT()))x.t=1;DS[d]=x}return x};
/* 14-12: कल का दिन (याद में पक्का नहीं) — फ़ोन में 6 घंटे तक वही, हर बार ऐप खुलने पर कल के बिल दोबारा न पढ़ें (Firebase सीमा) */
const YK="sdm_y",yGet=d=>{try{const y=JSON.parse(localStorage.getItem(YK)||"null");if(y&&y.d===d&&Date.now()-y.ts<216e5&&!!y.o===own())return y.s}catch(e){}return null},
  ySet=(d,s)=>{try{localStorage.setItem(YK,JSON.stringify({d,ts:Date.now(),o:own()?1:0,s:{q:s.q,n:s.n,...(s.b?{b:s.b}:{}),...(own()&&s.a?{a:s.a}:{})}}))}catch(e){}};
/* 24-12: एक ही दिन दो जगह से एक साथ माँगा (बेस्टसेलर-क्रम + माँग-सूची) तो एक ही पढ़ाई */
const FLY={};SDM.loadDay=function(d,force){if(force)return loadDay0(d,true);if(DS[d])return Promise.resolve(DS[d]);return FLY[d]||(FLY[d]=loadDay0(d,false).finally(()=>{delete FLY[d]}))};
async function loadDay0(d,force){if(!force&&DS[d])return DS[d];const db=DB(),pers=d<=DCUT();
  if(!pers&&!force){const y=yGet(d);if(y)return dsPut(d,y,false)}
  if(!db){if(window.SRR&&SRR.dayBills){try{return dsPut(d,SDM.daySum(await SRR.dayBills(d)),false)}catch(e){}}return null}
  const ref=db.doc("days/"+d+"/meta/dsale");let ex=null,off=false;
  if(pers){try{const g=await ref.get({source:"server"});SDM.reads.dsale++;ex=g&&g.exists?g.data():null}
    catch(e){off=true;try{const g=await ref.get({source:"cache"});ex=g&&g.exists?g.data():null}catch(x){}}
    /* पहले से लिखा — बस वही (मालिक के फोन पर ₹ न हो = साथी ने लिखा → एक बार बिल से ₹ जोड़ो) */
    if(ex&&ex.v===1&&!force&&n(ex.n)>0&&(off||!own()||ex.a))return dsPut(d,ex,!off)}
  let bills=null;
  if(!off){try{bills=(await db.collection("days/"+d+"/bills").get({source:"server"})).docs.map(x=>x.data());SDM.reads.bills+=bills.length}catch(e){off=true}}
  if(bills==null){try{bills=window.SRR&&SRR.dayBills?await SRR.dayBills(d):[]}catch(e){bills=[]}}  /* बिना सर्वर: दिखाओ, लिखो/याद मत रखो */
  const s=SDM.daySum(bills),x=dsPut(d,s,!off);if(!pers&&!off&&s.n>0)ySet(d,s);
  if(!off&&pers&&s.n>0&&(!ex||!(n(ex.n)>0)||(force&&n(ex.n)!==s.n)||(own()&&!ex.a))){try{await ref.set({v:1,q:s.q,n:s.n,b:s.b||{},...(own()?{a:s.a}:{}),ts:Date.now(),...WHO()});SDM.writes.dsale++}catch(e){}}
  /* सिर्फ़ ≤ आज−2; पहले से हो तो नहीं (पुराना खाली doc = ठीक करो; मालिक का 🔄 = बिल-गिनती बदली हो तो; मालिक के फोन पर ₹ न हो तो एक बार) */
  return x}
let LD=null;SDM.prog="";
SDM.loadSales=function(force){if(LD&&!force)return LD;LD=(async()=>{const L=SDM.days(),cut=DCUT();Object.keys(DS).forEach(d=>{if(d>cut&&DS[d]&&!DS[d].t)delete DS[d]});/* पुराने ऐप ने कल का भी याद रखा था */const miss=L.filter(d=>!DS[d]);let k=0;if(miss.length)SDM.prog="0/"+miss.length;
    for(let i=0;i<miss.length;i+=4){await Promise.all(miss.slice(i,i+4).map(d=>SDM.loadDay(d).catch(()=>null)));k+=Math.min(4,miss.length-i);SDM.prog=k+"/"+miss.length;
      const p=document.getElementById("sdmProg");if(p)p.textContent="⏳ "+SDM.DAYS+" दिन की बिक्री पढ़ रहे हैं — "+SDM.prog}
    dsKeep();SDM.prog="";return DS})().catch(()=>DS);return LD};
SDM.refresh=async function(){if(!own())return;for(const d of [1,2,3].map(i=>dAdd(T(),-i)))await SDM.loadDay(d,true);/* 🔄 = कल सिर्फ़ दिखाओ, लिखो सिर्फ़ ≤ आज−2 (loadDay) */dsKeep();LD=null;await SDM.loadSales()};
SDM.todayBills=()=>{try{return typeof S!=="undefined"&&S.billsDate===T()&&Array.isArray(S.dayBills)?S.dayBills:[]}catch(e){return []}};

/* ---------- हर सामान की पंक्ति ---------- */
SDM.series=function(id,DSx){DSx=DSx||DS;return SDM.days().filter(d=>DSx[d]&&n(DSx[d].n)>0).map(d=>n((DSx[d].q||{})[id]))};
const wk=(id,a,b)=>{let s=0;for(let i=a;i<=b;i++){const x=DS[dAdd(T(),-i)];if(x)s+=n((x.a||{})[id])}return s};
let RW=null,RWts=0;
SDM.rows=function(force){if(RW&&!force&&Date.now()-RWts<4000)return RW;SDM.brandIdx();const td=SDM.daySum(SDM.todayBills());
  PKM=pkMap();PKO=pkOf();const PI=pIdx();
  RW=ITEMS().filter(REAL).map(it=>{const sp=SDM.supOf(it,PI),stock=it.track?STK(it.id):null,pk=SDM.pack(it,sp),b=SDM.brandOf(it),c=SDM.calc(SDM.series(it.id),stock,{lead:SDM.leadOf(sp.s),pk});
    return {id:it.id,it,nm:NM(it),br:b?(BRK.nm[brKey(b)]||b):"",brk:b?brKey(b):"",gs:b?"":SDM.guess(it),sup:sp.s,ssrc:sp.src,stock,rk:CANON(it.rack),pk,unit:it.unit||"",
      ...c,tq:n(td.q[it.id]),w7:wk(it.id,1,7),p7:wk(it.id,8,14),cost:n(it.cost)}});RWts=Date.now();return RW};
SDM.groups=function(rows){const G={};for(const r of rows){const k=r.brk||"_local",g=G[k]||(G[k]={k,nm:r.br||"🏷 लोकल / खुला",local:!r.brk,L:[],out:0,low:0,need:0,cnt:0,dead:0,w7:0,p7:0,sug:0});
    g.L.push(r);g.w7+=r.w7;g.p7+=r.p7;if(r.st==="out")g.out++;else if(r.st==="low")g.low++;else if(r.st==="count")g.cnt++;else if(r.st==="dead")g.dead++;if(r.need){g.need++;g.sug+=r.sugg}}
  return Object.values(G).sort((a,b)=>(a.local-b.local)||(b.need-a.need)||(b.out-a.out)||(b.w7-a.w7)||String(a.nm).localeCompare(String(b.nm)))};
SDM.trend=g=>g.p7>0?Math.round((g.w7-g.p7)/g.p7*100):(g.w7>0?100:0);
const ORD={out:0,count:1,low:2,ok:3,nt:4,dead:5};
const sortR=L=>[...L].sort((a,b)=>(b.need-a.need)||(ORD[a.st]-ORD[b.st])||((a.dl==null?1e9:a.dl)-(b.dl==null?1e9:b.dl))||a.nm.localeCompare(b.nm));

/* ---------- A3: माँग-थैला (एक doc, सब फोन) ---------- */
let BAG={L:{},ts:0},bUn=null;
const bref=()=>DB()?DB().doc("days/_mang/meta/thaila"):null;
const bagSet=d=>{BAG.L={};Object.entries((d&&d.L)||{}).forEach(([k,v])=>{if(v&&n(v.q)>0)BAG.L[k]=v});BAG.ts=Date.now()};
SDM.bag=()=>BAG.L;
SDM.bagLoad=async function(){const r=bref();if(!r)return BAG.L;try{const g=await r.get();SDM.reads.thaila++;bagSet(g&&g.exists?g.data():{})}catch(e){}return BAG.L};
SDM.bagWatch=function(){const r=bref();if(!r||bUn)return;try{bUn=r.onSnapshot(s=>{SDM.reads.thaila++;bagSet(s&&s.exists?s.data():{});if(!SDM.isOpen()){SDM.unwatch();return}if(V.tab==="bag"||V.tab==="co")drawSoft()},()=>{})}catch(e){}};
SDM.unwatch=()=>{try{if(bUn)bUn()}catch(e){}bUn=null};
const bput=async(obj,mem)=>{try{mem()}catch(e){}const r=bref();if(!r)return true;try{await r.set(obj,{merge:true});return true}catch(e){toastS("थैला सेव नहीं हुआ — नेट देखें, दोबारा दबाएँ");return false}};
const DEL=()=>{const f=FV();return f&&f.delete?f.delete():null};
SDM.bagAdd=async function(src,q){q=n(q)||1;const w=WHO(),ts=Date.now();let k,e;
  if(typeof src==="string"){const it=IT(src);if(!it)return null;k=it.id;const old=BAG.L[k];
    if(old){const f=FV();await bput({L:{[k]:{q:f&&f.increment?f.increment(q):n(old.q)+q,ub:w.by,ubName:w.byName,uts:ts}}},()=>{BAG.L[k]={...old,q:R2(n(old.q)+q),ub:w.by,ubName:w.byName,uts:ts}});return BAG.L[k]}
    e={id:it.id,nm:NM(it),q:R2(q),...w,ts}}
  else{const nm=String(src&&src.nm||"").replace(/\s+/g," ").trim().toUpperCase();if(!nm)return null;k="n_"+ts.toString(36);
    /* 📷 14-12: थैला एक doc (1 MB) — फोटो ≤6 KB, ज़्यादा से ज़्यादा 10 फोटो; बाकी बिना फोटो */
    let ph=String(src.ph||"");if(ph&&(ph.length>SDM.PHMAX||!/^data:image\//.test(ph)))ph="";
    if(ph&&Object.values(BAG.L).filter(x=>x&&x.ph).length>=SDM.PHN){ph="";toastS("फोटो 10 तक — यह सामान बिना फोटो जुड़ा")}
    e={nm,q:R2(q),...w,ts,new:1,...(ph?{ph}:{})}}
  await bput({L:{[k]:e}},()=>{BAG.L[k]=e});return e};
SDM.bagStep=async function(k,d){const o=BAG.L[k];if(!o)return null;const nq=R2(n(o.q)+n(d)),w=WHO();if(nq<=0)return SDM.bagDel(k);
  const f=FV();await bput({L:{[k]:{q:f&&f.increment?f.increment(n(d)):nq,ub:w.by,ubName:w.byName,uts:Date.now()}}},()=>{BAG.L[k]={...o,q:nq,ub:w.by,ubName:w.byName}});return BAG.L[k]};
SDM.bagDel=async function(k){return bput({L:{[k]:DEL()}},()=>{delete BAG.L[k]})};
/* 🧠 सुझाव सब डालो — जिनकी माँग बनती है और थैले में नहीं (एक लिखाई) */
SDM.bagAll=async function(rows){const w=WHO(),ts=Date.now(),add={};(rows||SDM.rows()).filter(r=>r.need&&r.sugg>0&&!BAG.L[r.id]).forEach(r=>{add[r.id]={id:r.id,nm:r.nm,q:r.sugg,...w,ts,sg:1}});
  const k=Object.keys(add).length;if(!k)return 0;await bput({L:add},()=>{Object.assign(BAG.L,add)});return k};
SDM.entries=()=>Object.entries(BAG.L).map(([k,v])=>({k,...v})).filter(e=>n(e.q)>0);
/* थैला → सप्लायर → कंपनी → सामान */
SDM.bagGroups=function(){const rows=SDM.rows(),RI={},PI=pIdx();rows.forEach(r=>RI[r.id]=r);const G={};
  for(const e of SDM.entries()){const r=e.id?RI[e.id]:null,it=e.id?IT(e.id):null,sp=r?r.sup:it?SDM.supOf(it,PI).s:"",s=sp||"",b=r?(r.br||"🏷 लोकल / खुला"):(e.new?"🆕 नया सामान":"🏷 लोकल / खुला");
    const g=G[s]||(G[s]={sup:s,C:{},n:0});(g.C[b]=g.C[b]||[]).push({...e,r,pk:r?r.pk:1});g.n++}
  return Object.values(G).sort((a,b)=>(!a.sup)-(!b.sup)||a.sup.localeCompare(b.sup)).map(g=>({sup:g.sup,n:g.n,cos:Object.entries(g.C).sort((a,b)=>a[0].localeCompare(b[0])).map(([br,L])=>({br,L:L.sort((x,y)=>String(x.nm).localeCompare(String(y.nm)))}))}))};

/* ---------- A4: पर्ची (2 इंच, सादे अक्षर — नियम 15) ---------- */
SDM.prcOn=()=>own()&&LS.g("sdm_prc",0)===1;
SDM.mkSlip=function(g){const w=WHO();return {ts:Date.now(),d:T(),sup:g.sup||"",items:g.cos.flatMap(c=>c.L.map(e=>({k:e.k,...(e.id?{id:e.id}:{}),nm:e.nm,q:n(e.q),pk:n(e.pk)>1?n(e.pk):1,br:c.br,...(e.new?{new:1}:{})}))),...w}};
const pety=(q,pk,en)=>{if(!(pk>1))return "";const f=Math.floor(q/pk+1e-9),r=R2(q-f*pk),P=en?" PETI":" पेटी";return f<1?"":f+P+(r>0?" + "+r:"")};
/* WhatsApp / स्क्रीन वाला (हिंदी) — price = सिर्फ़ मालिक, सेटिंग चालू हो तो */
SDM.slipText=function(sl,o){o=o||{};const price=!!o.price&&own(),L=[];let tot=0;
  L.push("🛒 माँग-पर्ची · "+fd(sl.d)+(sl.ts?" "+new Date(sl.ts).toTimeString().slice(0,5):""));L.push("🏪 सप्लायर: "+(sl.sup||"❓ तय नहीं"));L.push("━━━━━━━━━━━━");
  (sl.items||[]).forEach(x=>{const it=x.id?IT(x.id):null,c=price&&it?n(it.cost):0;tot+=c*n(x.q);const p=pety(n(x.q),n(x.pk));
    L.push("☐ "+x.nm+" – "+R2(x.q)+(p?" – "+p:"")+(c?" @"+RS(c):""))});
  L.push("━━━━━━━━━━━━");L.push("कुल "+(sl.items||[]).length+" सामान"+(price&&tot?" · अंदाज़ा "+RS(tot):"")+(sl.byName?" · "+sl.byName:""));return L.join("\n")};
const ORGN=()=>{const o=(window.SE_CONFIG||{}).org||"mh177";return o==="bhairav"?"BHAIRAV CANTEEN":o==="mh177"?"177 MH WET CANTEEN":String(o).toUpperCase()};
/* छपाई वाले बाइट: CAN + ESC @, सिर्फ़ ASCII, कोई भराई/तस्वीर नहीं */
SDM.slipLines=function(sl,o){o=o||{};const price=!!o.price&&own(),U=window.SFP&&SFP.U,asc=U?U.asc:(t=>String(t||"").replace(/[^\x20-\x7e]/g,""));let tot=0;
  const L=[["MANG PARCHI",1,1],[ORGN(),1],["Date: "+fd(sl.d)+(sl.ts?" "+new Date(sl.ts).toTimeString().slice(0,5):"")],["Supplier: "+(asc(sl.sup).trim()||"-")],["-"]];
  (sl.items||[]).forEach((x,i)=>{const it=x.id?IT(x.id):null,c=price&&it?n(it.cost):0;tot+=c*n(x.q);const nm=asc(x.nm).replace(/\s+/g," ").trim()||("ITEM "+(i+1)+" (HINDI NAAM)");
    const pp=pety(n(x.q),n(x.pk),1),pk=pp?" - "+pp:"";L.push(["[ ] "+nm+" - "+R2(x.q)+pk+(c?" @Rs."+R2(c):"")])});
  L.push(["-"]);L.push(["Total: "+(sl.items||[]).length+" items"+(price&&tot?" Rs."+Math.round(tot):"")]);if(asc(sl.byName).trim())L.push(["By: "+asc(sl.byName).trim()]);return L};
SDM.slipBytes=function(sl,o){const U=window.SFP&&SFP.U;if(!U)return null;const W=(window.SE&&SE.printer&&SE.printer.width)||384,COLS=W>=576?48:32,B=U.Buf(),ESC=0x1b,GS=0x1d;
  B.raw(0x18,ESC,0x40,ESC,0x74,0,ESC,0x32);
  SDM.slipLines(sl,o).forEach(([t,c,b])=>{if(t==="-"){B.raw(ESC,0x61,0);B.txt("-".repeat(COLS));B.raw(0x0a);return}B.raw(ESC,0x61,c?1:0);if(b)B.raw(ESC,0x45,1);U.wrapTxt(t,COLS).forEach(x=>{B.txt(x);B.raw(0x0a)});if(b)B.raw(ESC,0x45,0)});
  B.raw(ESC,0x61,0,ESC,0x64,4,GS,0x56,0x42,0);return new Uint8Array(B.a)};
SDM.print=async function(sl){try{const o={price:SDM.prcOn()};
    if(window.SE&&SE.canDirect&&SE.canDirect("bill")&&SE.printer&&SE.printer.addr&&SE.printer.type!=="tspl"&&window.SFP){const u8=SDM.slipBytes(sl,o);if(u8){toastS("🖨 पर्ची छप रही है…");await SE.rawPrint(SE.printer.addr,SFP.b64(u8),"bill");return "bt"}}
    const t=SDM.slipLines(sl,o).map(x=>x[0]==="-"?"-".repeat(32):x[0]).join("\n");
    if(typeof printHTMLWeb==="function"){printHTMLWeb(`<!doctype html><html><head><meta charset="utf-8"><style>@page{size:58mm auto;margin:0}body{margin:0;font:12px/1.3 monospace;white-space:pre-wrap;padding:2mm}</style></head><body>${E(t)}</body></html>`);return "web"}
    toastS("प्रिंटर नहीं जुड़ा — 💬 WhatsApp से भेजें");return ""}catch(e){toastS("पर्ची नहीं छपी — "+(e&&(e.msg||e.message)||"प्रिंटर देखें"));return ""}};
SDM.wa=function(sl){const t=SDM.slipText(sl,{price:SDM.prcOn()});try{if(window.SE&&SE.wa)SE.wa("",t);else window.open("https://wa.me/?text="+encodeURIComponent(t),"_blank")}catch(e){}return t};
/* पर्ची सेव = days/<आज>/meta/mslip में जुड़े (कभी नहीं मिटे) → उन सामानों का थैले से हटना */
SDM.saveSlip=async function(sl){const db=DB(),f=FV();if(db){try{await db.doc("days/"+sl.d+"/meta/mslip").set({L:f&&f.arrayUnion?f.arrayUnion(sl):[sl],ts:sl.ts},{merge:true})}catch(e){toastS("पर्ची सेव नहीं हुई — नेट देखें");return false}}
  SL[sl.d]=(SL[sl.d]||[]).concat([sl]);const del={};(sl.items||[]).forEach(x=>{if(x.k)del[x.k]=DEL()});if(Object.keys(del).length)await bput({L:del},()=>{(sl.items||[]).forEach(x=>{if(x.k)delete BAG.L[x.k]})});return true};
let SL=LS.g("sdm_sl",{})||{};
SDM.slipsLoad=async function(days){days=days||7;const db=DB(),t=T(),out=[];for(let i=0;i<days;i++){const d=dAdd(t,-i);
    if(db&&(i===0||!SL[d])){try{const g=await db.doc("days/"+d+"/meta/mslip").get();SDM.reads.slip++;SL[d]=g&&g.exists?(g.data().L||[]):[]}catch(e){}}
    (SL[d]||[]).forEach(s=>out.push(s))}
  const lim=dAdd(t,-20);Object.keys(SL).forEach(d=>{if(d<lim)delete SL[d]});const keep={};Object.keys(SL).forEach(d=>{if(d<t)keep[d]=SL[d]});LS.s("sdm_sl",keep);
  return out.sort((a,b)=>b.ts-a.ts)};

/* ---------- A5: मिलान (शुद्ध) — पर्ची बनाम आई खरीद ---------- */
SDM.match=function(slips,purchases){const pc=(id,q)=>{const it=IT(id);return it&&it.packOf&&n(it.perPack)>0&&IT(it.packOf)?[it.packOf,q*n(it.perPack)]:[id,q]};
  slips=[...(slips||[])].sort((a,b)=>a.ts-b.ts);const minD=slips.length?slips.reduce((m,s)=>s.d<m?s.d:m,slips[0].d):"9999";
  const got={},gotN={},P=(purchases||[]).filter(p=>p&&!p.cancelled&&String(p.date||"")>=minD);
  const want=new Set(),wantN=new Set();slips.forEach(s=>(s.items||[]).forEach(x=>{if(x.id)want.add(x.id);else wantN.add(String(x.nm||"").toUpperCase())}));
  const extra={};
  P.forEach(p=>(p.lines||[]).forEach(l=>{if(!l)return;const nm=String(l.name||"").replace(/\s+/g," ").trim().toUpperCase();
    if(l.id){const [id,q]=pc(l.id,n(l.qty));got[id]=(got[id]||0)+q;if(!want.has(id)){const o=extra[id]||(extra[id]={id,nm:NM(IT(id))||nm,q:0,sup:p.supName||""});o.q=R2(o.q+q)}}
    else if(nm){gotN[nm]=(gotN[nm]||0)+n(l.qty);if(!wantN.has(nm)){const o=extra["n:"+nm]||(extra["n:"+nm]={nm,q:0,sup:p.supName||""});o.q=R2(o.q+n(l.qty))}}}));
  const rem={...got},remN={...gotN},rows=[];
  slips.forEach(s=>(s.items||[]).forEach(x=>{const k=x.id||String(x.nm||"").toUpperCase(),M=x.id?rem:remN,h=n(M[k]),g=Math.min(n(x.q),h);M[k]=R2(h-g);
    rows.push({ts:s.ts,d:s.d,sup:s.sup,by:s.byName||"",id:x.id||"",nm:x.nm,q:n(x.q),got:R2(g),st:g>=n(x.q)-1e-9?"ok":g>0?"short":"none"})}));
  return {rows,extra:Object.values(extra).sort((a,b)=>String(a.nm).localeCompare(String(b.nm)))}};
SDM.MST={ok:"✅ आया",short:"⚠ कम",none:"❌ नहीं",extra:"➕ बिना माँग"};

/* ---------- A6: मालिक का सार (शुद्ध) ---------- */
SDM.summary=function(rows){const G=SDM.groups(rows).filter(g=>!g.local||g.L.length),cost=r=>n(r.cost)||n(((window.SPC&&SPC.kh&&SPC.kh.items||{})[r.id]||{}).c);
  const today=G.map(g=>{const L=g.L.filter(r=>r.need&&r.sugg>0);return {nm:g.nm,k:g.k,n:L.length,amt:Math.round(L.reduce((a,r)=>a+r.sugg*cost(r),0)),L}}).filter(x=>x.n).sort((a,b)=>b.amt-a.amt||b.n-a.n);
  const sold=G.filter(g=>!g.local&&g.w7>0).sort((a,b)=>b.w7-a.w7),fast=sold[0]||null,mw=sold.length?sold[Math.floor(sold.length/2)].w7:0;
  const focus=sold.map(g=>{const tr=SDM.trend(g),why=[];if(g.out+g.low>=2)why.push((g.out+g.low)+" सामान ख़त्म/कम — भरें तो बिक्री बढ़े");if(tr<=-15&&g.p7>0)why.push("बिक्री "+(-tr)+"% गिरी ▼ — रैक/जगह/भाव देखें");
    if(g.cnt>=2)why.push(g.cnt+" सामान पहले गिनें");return {nm:g.nm,k:g.k,w7:g.w7,tr,why,sc:(g.w7>=mw?2:1)*(why.length)}}).filter(x=>x.why.length).sort((a,b)=>b.sc-a.sc||b.w7-a.w7).slice(0,5);
  return {today,tot:today.reduce((a,x)=>a+x.amt,0),fast,focus}};

/* ---------- कंपनी भरें (साथी एक टैप) ---------- */
let BRL={L:{},ts:0};
SDM.setBrand=async function(id,b){const it=IT(id);b=String(b||"").replace(/\s+/g," ").trim().toUpperCase();if(!it||!b)return false;const old=it.brand||"",w=WHO(),db=DB();
  try{if(db)await db.collection("items").doc(id).set({brand:b},{merge:true});it.brand=b}catch(e){toastS("कंपनी सेव नहीं हुई — नेट देखें");return false}
  const e={b,old,...w,ts:Date.now()};BRL.L[id]=e;if(db){try{await db.doc("days/_mang/meta/brand").set({L:{[id]:e}},{merge:true})}catch(x){}}
  RW=null;BRK=null;return true};
SDM.brandLog=async function(){const db=DB();if(db&&Date.now()-BRL.ts>60e3){try{const g=await db.doc("days/_mang/meta/brand").get();SDM.reads.brand++;BRL={L:(g&&g.exists?g.data().L:{})||{},ts:Date.now()}}catch(e){}}return BRL.L};
SDM.fillList=rows=>(rows||SDM.rows()).filter(r=>!r.brk).sort((a,b)=>(!!b.gs-!!a.gs)||((a.st==="dead")-(b.st==="dead"))||(b.w7-a.w7)||a.nm.localeCompare(b.nm));

/* ================= शीट ================= */
const V={open:false,tab:"co",co:null,q:"",nq:"",nph:"",sl:null,busy:false,sup:null,fill:""};
SDM.isOpen=()=>V.open&&!!document.querySelector(".sdm-sh");
const TABS=()=>{const nb=SDM.entries().length,o=[["co","🏭 कंपनी"],["bag","🛍 थैला"+(nb?" ("+nb+")":"")],["slip","🧾 पर्चियाँ"],["fill","✏️ कंपनी भरें"]];if(own())o.push(["sar","📊 सार"],["mil","📋 मिलान"]);return o};
const btn=(a,t,cls)=>`<button type="button" class="chip${cls?" "+cls:""}" ${a}>${t}</button>`;
const dlT=r=>r.dl==null?"—":r.dl===Infinity?"∞":r.dl<1?"<1 दिन":Math.round(r.dl)+" दिन";
const qT=(v,u)=>R2(v)+(u==="kg"?" कि.":"");
const pill=r=>{const s=SDM.ST[r.st]||SDM.ST.ok;return `<span class="sdm-pill ${r.st}">${s[0]} ${s[1]}</span>`};
function stepHTML(k,q,pk){return `<div class="sdm-step"><button type="button" data-sdms="${E(k)}" data-d="-1" aria-label="एक कम">−</button><b>${R2(q)}</b><button type="button" data-sdms="${E(k)}" data-d="1" aria-label="एक ज़्यादा">＋</button>${pk>1?`<button type="button" class="pk" data-sdms="${E(k)}" data-d="${pk}" aria-label="एक पेटी और">+${pk}</button>`:""}</div>`}
function cardHTML(r){const e=BAG.L[r.id],it=r.it;
  return `<div class="sdm-card ${r.st}" data-sdmc="${E(r.id)}"><div class="sdm-ph">${typeof tileHTML==="function"?tileHTML(it):`<div class="tile"></div>`}</div>
  <div class="sdm-inf"><b class="sdm-nm">${E(r.nm)}</b>${pill(r)}
   <div class="sdm-kv"><span>📦 स्टॉक <b>${r.stock==null?"—":qT(r.stock,r.unit)}</b></span><span>📈 रोज़ <b>${R2(r.avg)}</b></span><span>⏳ चलेगा <b>${dlT(r)}</b></span>${r.rk?`<span>📍 <b>${E(r.rk)}</b></span>`:""}</div>
   ${r.need?`<div class="sdm-sg">🧠 सुझाव <b>${r.sugg}</b>${r.pk>1?" ("+pety(r.sugg,r.pk)+")":""}</div>`:r.st==="count"?`<div class="sdm-sg w">⚠ पहले गिनती — फिर सुझाव</div>`:r.st==="nt"?`<div class="sdm-sg">⚪ स्टॉक गिना नहीं जाता — ज़रूरत हो तो ＋ दबाएँ</div>`:""}
   ${e?stepHTML(r.id,e.q,r.pk):`<button type="button" class="big sdm-add" data-sdma="${E(r.id)}">＋ माँग में${r.sugg?" ("+r.sugg+")":""}</button>`}</div></div>`}
function coHTML(){const rows=SDM.rows(),O=own();const q=V.q.trim().toUpperCase();
  const srch=`<input class="inp sdm-q" id="sdmQ" type="search" value="${E(V.q)}" placeholder="🔍 कंपनी या सामान खोजें" autocomplete="off" aria-label="कंपनी या सामान खोजें">`;
  const prog=SDM.prog?`<p class="note" id="sdmProg">⏳ बिक्री पढ़ रहे हैं — ${SDM.prog}</p>`:"";
  if(q.length>=2&&!V.co){const L=sortR(rows.filter(r=>(r.nm+" "+r.br+" "+String(r.it.hi||"")+" "+String(r.it.code||"")).toUpperCase().includes(q))).slice(0,30);
    return srch+prog+(L.length?`<div class="sdm-cards">${L.map(cardHTML).join("")}</div>`:`<p class="note">“${E(V.q)}” नहीं मिला</p>`)}
  const G=SDM.groups(rows);
  if(V.co){const g=G.find(x=>x.k===V.co);if(!g){V.co=null;return coHTML()}const tr=SDM.trend(g);
    let body;if(g.local){const C={};g.L.forEach(r=>{const c=SDM.lcat(r.it);(C[c[0]]=C[c[0]]||{t:c[1],L:[]}).L.push(r)});
      body=Object.values(C).sort((a,b)=>b.L.filter(r=>r.need).length-a.L.filter(r=>r.need).length||a.t.localeCompare(b.t)).map(c=>{const L=sortR(c.L).filter(r=>r.st!=="dead");return L.length?`<h4 class="sdm-h">${E(c.t)} · ${L.length}</h4><div class="sdm-cards">${L.map(cardHTML).join("")}</div>`:""}).join("")}
    else body=`<div class="sdm-cards">${sortR(g.L).filter(r=>r.st!=="dead").map(cardHTML).join("")}</div>`;
    const dead=g.L.filter(r=>r.st==="dead");
    return `<div class="sdm-row">${btn('data-sdmco=""',"‹ सब कंपनी")}${g.need?btn(`data-sdmall="${E(g.k)}"`,"🧠 सुझाव सब डालो ("+g.need+")","pri"):""}</div>
    <div class="sdm-coh"><h3>${E(g.nm)}</h3><div class="sdm-kpi">${O?`<div><small>हफ़्ते की बिक्री</small><b>${RS(g.w7)}</b><em class="${tr<0?"dn":"up"}">${tr<0?"▼":"▲"} ${Math.abs(tr)}%</em></div>`:""}
      <div><small>सामान</small><b>${g.L.length}</b></div><div><small>ख़त्म होने वाले</small><b class="${g.out+g.low?"r":""}">${g.out+g.low}</b></div><div><small>माँगना है</small><b>${g.need}</b></div></div></div>
    ${body}${dead.length?`<details class="sdm-dead"><summary>🪦 मरा माल — ${SDM.DAYS} दिन में नहीं बिका (${dead.length}) · माँग में नहीं</summary>${dead.map(r=>`<div>${E(r.nm)} · 📦 ${r.stock==null?"—":qT(r.stock,r.unit)}${r.rk?" · 📍"+E(r.rk):""}</div>`).join("")}</details>`:""}`}
  const nf=SDM.fillList(rows).length;
  return `${srch}${prog}<div class="sdm-row">${btn("data-sdmallg","🧠 सारे सुझाव थैले में","pri")}${nf?btn('data-sdmtab="fill"',"✏️ कंपनी भरें ("+nf+")"):""}</div>
  <div class="sdm-cg">${G.map(g=>{const tr=SDM.trend(g);return `<button type="button" class="sdm-co${g.local?" loc":""}" data-sdmco="${E(g.k)}"><b>${E(g.nm)}</b><span>${g.L.length} सामान</span>
    <span>${g.out?`<em class="r">🔴 ${g.out}</em>`:""}${g.low?`<em class="y">🟡 ${g.low}</em>`:""}${g.need?`<em class="n">🛒 ${g.need}</em>`:""}${!g.out&&!g.low&&!g.need?`<em class="g">🟢 ठीक</em>`:""}</span>
    ${O&&g.w7?`<span class="w">${RS(g.w7)} <i class="${tr<0?"dn":"up"}">${tr<0?"▼":"▲"}${Math.abs(tr)}%</i></span>`:""}</button>`}).join("")}</div>
  <p class="note">🟢 है · 🟡 कम (${SDM.LOW} दिन से कम) · 🔴 ख़त्म · ⚠ पहले गिनती · ⚪ गिना नहीं जाता · माँगो जब ${SDM.leadOf("")}+${SDM.SAFE} दिन से कम बचे</p>`}
function bagHTML(){const G=SDM.bagGroups(),O=own(),camOn=document.documentElement.classList.contains("camon"),q=V.nq.trim().toUpperCase();
  const RM={};try{SDM.rows().forEach(r=>{RM[r.id]=r})}catch(x){}
  const R=q.length>=2?ITEMS().filter(REAL).filter(i=>(String(i.name||"")+" "+String(i.short||"")+" "+String(i.hi||"")+" "+String(i.code||"")+" "+String(i.bc||"")).toUpperCase().includes(q)).slice(0,6):[];
  let h=`<div class="sdm-row">${btn("data-sdmcam",camOn?"📷 कैमरा बंद":"📷 स्कैन करके जोड़ें")}${btn("data-sdmallg","🧠 सुझाव सब डालो","pri")}</div>
  <label class="fld">कोई भी सामान जोड़ें — नाम / बारकोड<input class="inp" id="sdmNq" value="${E(V.nq)}" placeholder="नाम लिखें — न मिले तो नया जोड़ें" autocomplete="off"></label>
  ${R.length?`<div class="sdm-res">${R.map(i=>btn(`data-sdma="${E(i.id)}"`,"＋ "+E(NM(i)))).join("")}</div>`:""}
  ${q.length>=2?`<div class="sdm-new"><span>🆕 “${E(q)}” नया सामान</span><label class="chip sdm-phl">📷 फोटो<input type="file" accept="image/*" capture="environment" id="sdmPh" hidden></label>${V.nph?`<img src="${E(V.nph)}" alt="फोटो">`:""}${btn("data-sdmnew","＋ थैले में","pri")}</div>`:""}`;
  if(!G.length)return h+`<p class="note">🛍 थैला खाली है — कंपनी में "＋ माँग में" दबाएँ या "🧠 सुझाव सब डालो"</p>`;
  h+=G.map((g,gi)=>`<section class="sdm-sup"><div class="sdm-suph"><h4>${g.sup?"🏪 "+E(g.sup):"❓ सप्लायर तय नहीं"} · ${g.n}</h4>${btn(`data-sdmslip="${gi}"`,"🧾 पर्ची बनाओ","pri")}</div>
    ${g.cos.map(c=>`<h5 class="sdm-h">${E(c.br)}</h5>${c.L.map(e=>`<div class="sdm-li">${e.ph?`<img src="${E(e.ph)}" alt="" class="sdm-lph">`:""}<div class="sdm-ln"><b>${E(e.nm)}</b><small>${E(e.byName||"")}${e.ubName&&e.ubName!==e.byName?" · बदला: "+E(e.ubName):""}${e.sg?" · 🧠":""}${e.new?" · 🆕":""}${e.pk>1?" · पेटी "+e.pk:""}</small>${(()=>{const r=e.id&&RM[e.id];const ov=r&&SDM.over(e.q,r.stock,r.avg,{pk:r.pk,dead:r.st==="dead"});return ov?`<small class="sdm-ov">${E(ov.txt)}</small>`:""})()}
      ${O&&!g.sup&&e.id?`<select class="sdm-sel" data-sdmsup="${E(e.id)}" aria-label="सप्लायर चुनें"><option value="">सप्लायर चुनें…</option>${SDM.SUPS().map(s=>`<option>${E(s)}</option>`).join("")}</select>`:""}</div>
      ${stepHTML(e.k,e.q,e.pk)}<button type="button" class="x sdm-del" data-sdmdel="${E(e.k)}" aria-label="थैले से हटाएँ">✕</button></div>`).join("")}`).join("")}</section>`).join("");
  return h}
function slipView(sl){const t=SDM.slipText(sl,{price:SDM.prcOn()});return `<pre class="sdm-pre">${E(t)}</pre><div class="sdm-row">${btn(`data-sdmprn="${sl.ts}"`,"🖨 छापें","pri")}${btn(`data-sdmwa="${sl.ts}"`,"💬 WhatsApp")}</div>`}
let SLV=[];
function slipHTML(){let h="";if(V.sl)h+=`<h4 class="sdm-h">✅ नई पर्ची सेव हुई</h4>${slipView(V.sl)}`;
  h+=`<h4 class="sdm-h">🧾 पिछले 7 दिन की पर्चियाँ (${SLV.length})</h4>`+(SLV.length?SLV.map(sl=>`<details class="sdm-sld"><summary>${fd(sl.d)} · ${E(sl.sup||"❓")} · ${(sl.items||[]).length} सामान · ${E(sl.byName||"")}</summary>${slipView(sl)}</details>`).join(""):`<p class="note">अभी कोई पर्ची नहीं</p>`);
  if(own())h+=`<label class="sdm-tg"><input type="checkbox" data-sdmprc${SDM.prcOn()?" checked":""}> ₹ खरीद भाव पर्ची पर (सिर्फ़ आपके फोन की छपाई/WhatsApp में — साथी को कभी नहीं)</label>`;return h}
function fillHTML(){const L=SDM.fillList();if(!L.length)return `<p class="note">✅ हर सामान की कंपनी भरी है</p>`;
  return `<p class="note">जिन सामानों की कंपनी खाली है — नाम से अंदाज़ा। सही हो तो ✓ दबाएँ (आपके नाम से मालिक की रिपोर्ट में), गलत हो तो लिखकर ✓।</p>
  <div class="sdm-fl">${L.slice(0,80).map(r=>`<div class="sdm-fi"><b>${E(r.nm)}</b><div class="sdm-row">${r.gs?btn(`data-sdmbr="${E(r.id)}" data-b="${E(r.gs)}"`,"✓ "+E(r.gs),"pri"):""}
    <input class="inp sdm-bi" data-sdmbi="${E(r.id)}" placeholder="${r.gs?"या दूसरी":"कंपनी"} — जैसे BIKAJI" aria-label="${E(r.nm)} की कंपनी" autocomplete="off">${btn(`data-sdmbt="${E(r.id)}"`,"✓ सेव")}</div></div>`).join("")}</div>${L.length>80?`<p class="note">+${L.length-80} और</p>`:""}`}
/* 📊 14-12 चार्ट-किट: कंपनी-वार बिक्री — इस हफ़्ते बनाम पिछला हफ़्ता (सबसे बड़ी 6; याद वाले बिक्री-सार DS से, कोई नई पढ़ाई नहीं) — सिर्फ़ मालिक */
SDM.coWeek=function(rows){const G=SDM.groups(rows||SDM.rows()).filter(g=>!g.local&&(g.w7>0||g.p7>0)).sort((a,b)=>b.w7-a.w7||b.p7-a.p7).slice(0,6);
  const up=G.filter(g=>g.w7>g.p7).length,dn=G.filter(g=>g.w7<g.p7).length;let big=null;G.forEach(g=>{if(g.p7>0){const d=g.w7-g.p7;if(!big||d<big.d)big={nm:g.nm,d,pc:SDM.trend(g)}}});
  return {L:G.map(g=>({k:g.k,nm:g.nm,w7:Math.round(g.w7),p7:Math.round(g.p7),tr:SDM.trend(g)})),up,dn,big:big&&big.d<0?big:null}};
function coWeekHTML(){if(!own()||!window.SCK)return "";const X=SDM.coWeek();if(!X.L.length)return "";const L=X.L;
  SCK.put("sdmWeek",t=>({tooltip:{trigger:"axis",axisPointer:{type:"shadow"},formatter:ps=>{const o=L[ps[0].dataIndex];return `<b>${E(o.nm)}</b><br>इस हफ़्ते ${RS(o.w7)}<br>पिछला हफ़्ता ${RS(o.p7)}<br>${o.tr<0?"▼":"▲"} ${Math.abs(o.tr)}%`}},
    legend:{top:0},grid:{left:8,right:16,top:30,bottom:6,containLabel:true},xAxis:{type:"value",axisLabel:{formatter:v=>SCK.k(v)}},yAxis:{type:"category",inverse:true,data:L.map(o=>String(o.nm).slice(0,14))},
    series:[{name:"इस हफ़्ते",type:"bar",barMaxWidth:14,itemStyle:{borderRadius:[0,4,4,0]},data:L.map(o=>o.w7)},{name:"पिछला हफ़्ता",type:"bar",barMaxWidth:14,itemStyle:{borderRadius:[0,4,4,0]},data:L.map(o=>o.p7)}]}),{click:p=>{const o=L[p.dataIndex];if(o)SDM.open("co",o.k)}});
  return `<h4 class="sdm-h">📊 कंपनी-वार बिक्री — इस हफ़्ते बनाम पिछला</h4>${SCK.mean(`सबसे बड़ी ${L.length} कंपनियों में <b>${X.up} की बिक्री बढ़ी</b>, ${X.dn} की घटी${X.big?` — सबसे ज़्यादा गिरी <b>${E(X.big.nm)}</b> (${X.big.pc}%): उसका माल ख़त्म तो नहीं?`:""}। केसरिया = इस हफ़्ते, धूसर = पिछला।`)}
  ${SCK.box("sdmWeek",Math.max(170,L.length*44+44),"कंपनी-वार बिक्री का चार्ट")}${SCK.table([{l:"कंपनी",k:"nm"},{l:"इस हफ़्ते",f:r=>RS(r.w7),n:1},{l:"पिछला",f:r=>RS(r.p7),n:1},{l:"%",f:r=>(r.tr<0?"▼":"▲")+Math.abs(r.tr),n:1}],L,"कंपनी-वार तालिका")}`}
function sarHTML(){if(!own())return "";const rows=SDM.rows(),X=SDM.summary(rows),L=BRL.L,lead=SUPD.lead0!=null?SUPD.lead0:2;
  const nb=SDM.entries().filter(e=>e.new);
  return `<div class="sdm-kpi"><div><small>आज क्या मँगाना है (अंदाज़ा)</small><b>${RS(X.tot)}</b></div><div><small>🚀 सबसे तेज़ कंपनी (7 दिन)</small><b>${X.fast?E(X.fast.nm):"—"}</b>${X.fast?`<em class="up">${RS(X.fast.w7)}</em>`:""}</div></div>
  ${coWeekHTML()}
  <h4 class="sdm-h">🛒 आज क्या मँगाना है — कंपनी-वार</h4>${X.today.length?`<div class="sdm-w"><table class="sdm-t"><thead><tr><th>कंपनी</th><th>सामान</th><th>₹ अंदाज़ा</th></tr></thead><tbody>${X.today.map(x=>`<tr data-sdmco="${E(x.k)}"><th>${E(x.nm)}</th><td>${x.n}</td><td>${RS(x.amt)}</td></tr>`).join("")}</tbody></table></div>`:`<p class="note">✅ आज कुछ मँगाना नहीं</p>`}
  <h4 class="sdm-h">🎯 किस कंपनी पर ध्यान दें (बिक्री बढ़े)</h4>${X.focus.length?X.focus.map(f=>`<button type="button" class="sdm-todo" data-sdmco="${E(f.k)}"><b>${E(f.nm)}</b> · ${RS(f.w7)}/हफ़्ता<br><small>${f.why.map(E).join(" · ")}</small></button>`).join(""):`<p class="note">✅ कोई ख़ास बात नहीं</p>`}
  <h4 class="sdm-h">✏️ साथियों ने कंपनी भरी (${Object.keys(L).length})</h4>${Object.keys(L).length?`<div class="sdm-w"><table class="sdm-t"><tbody>${Object.entries(L).sort((a,b)=>b[1].ts-a[1].ts).slice(0,30).map(([id,e])=>`<tr><th>${E(NM(IT(id))||id)}</th><td>${E(e.old||"—")} → <b>${E(e.b)}</b></td><td>${E(e.byName||"")}</td></tr>`).join("")}</tbody></table></div>`:`<p class="note">अभी कोई नहीं</p>`}
  ${nb.length?`<h4 class="sdm-h">🆕 थैले में नया सामान (${nb.length})</h4>${nb.map(e=>`<div class="sdm-li">${e.ph?`<img src="${E(e.ph)}" alt="" class="sdm-lph">`:""}<div class="sdm-ln"><b>${E(e.nm)}</b><small>${E(e.byName||"")} · ${R2(e.q)}</small></div></div>`).join("")}`:""}
  <h4 class="sdm-h">⚙️ सेटिंग</h4><div class="sdm-row"><span>🚚 माल आने में दिन (सब सप्लायर)</span><div class="sdm-step"><button type="button" data-sdmlead="-1" aria-label="एक दिन कम">−</button><b>${lead}</b><button type="button" data-sdmlead="1" aria-label="एक दिन ज़्यादा">＋</button></div></div>
  <div class="sdm-row">${btn("data-sdmref","🔄 पिछले 3 दिन की बिक्री दोबारा जोड़ें")}</div>
  <p class="note">Firebase पढ़ाई (इस बार): बिक्री-सार ${SDM.reads.dsale} · बिल ${SDM.reads.bills} · थैला ${SDM.reads.thaila} · पर्ची ${SDM.reads.slip}</p>`}
let MIL=null;
function milHTML(){if(!own())return "";if(!MIL)return `<p class="note">⏳ पर्चियाँ और खरीद मिला रहे हैं…</p>`;const M=MIL;
  const c=k=>M.rows.filter(r=>r.st===k).length;
  return `<p class="note">पिछले 7 दिन की माँग-पर्चियाँ बनाम ऐप में चढ़ी खरीद (माल आया)। पर्चियाँ कभी नहीं मिटतीं।</p>
  <div class="sdm-kpi"><div><small>${SDM.MST.ok}</small><b>${c("ok")}</b></div><div><small>${SDM.MST.short}</small><b class="${c("short")?"r":""}">${c("short")}</b></div><div><small>${SDM.MST.none}</small><b class="${c("none")?"r":""}">${c("none")}</b></div><div><small>${SDM.MST.extra}</small><b>${M.extra.length}</b></div></div>
  ${M.rows.length?`<div class="sdm-w"><table class="sdm-t"><thead><tr><th>सामान</th><th>माँगा</th><th>आया</th><th></th></tr></thead><tbody>${M.rows.map(r=>`<tr class="m-${r.st}"><th>${E(r.nm)}<small>${fd(r.d)} · ${E(r.sup||"❓")}</small></th><td>${R2(r.q)}</td><td>${R2(r.got)}</td><td>${SDM.MST[r.st]}</td></tr>`).join("")}</tbody></table></div>`:`<p class="note">अभी कोई पर्ची नहीं</p>`}
  ${M.extra.length?`<h4 class="sdm-h">${SDM.MST.extra}</h4><div class="sdm-w"><table class="sdm-t"><tbody>${M.extra.map(x=>`<tr><th>${E(x.nm)}<small>${E(x.sup||"")}</small></th><td>${R2(x.q)}</td></tr>`).join("")}</tbody></table></div>`:""}`}
function draw(){try{const sh=document.getElementById("sheet");if(!sh)return;const T0=TABS();if(!T0.some(t=>t[0]===V.tab))V.tab="co";
  const old=sh.querySelector(".sdm-sh"),st=old?old.scrollTop:0,keep=old&&old.dataset.tab===V.tab+"|"+(V.co||"");
  const body={co:coHTML,bag:bagHTML,slip:slipHTML,fill:fillHTML,sar:sarHTML,mil:milHTML}[V.tab]();
  sh.innerHTML=`<div class="scrim" data-close><div class="sheet px sdm-sh" role="dialog" aria-label="कंपनी-वार माँग" data-tab="${E(V.tab+"|"+(V.co||""))}"${V.tab==="bag"||V.tab==="co"?" data-camscan":""}><div class="grab"></div>
  <div class="sh-head"><div><h3>🏭 कंपनी / माँग</h3><span class="note">${own()?"कंपनी-वार स्टॉक · माँग-थैला · पर्ची · मिलान":"कंपनी चुनें · माँग-थैले में डालें · पर्ची"}</span></div><button class="x" data-close aria-label="बंद करें">✕</button></div>
  <div class="sdm-tabs" role="tablist">${T0.map(([k,t])=>`<button type="button" role="tab" class="chip" data-sdmtab="${k}" aria-selected="${V.tab===k}" aria-pressed="${V.tab===k}">${t}</button>`).join("")}</div>
  <div class="sdm-body">${body}</div></div></div>`;V.open=true;if(keep){const nw=sh.querySelector(".sdm-sh");if(nw)nw.scrollTop=st}if(V.tab==="sar"&&window.SCK)SCK.mount(sh)}catch(e){try{if(window.SEW&&SEW.report)SEW.report("sdm-draw",{m:String(e&&e.message||e)})}catch(x){}}}
let dsT=0;const drawSoft=()=>{clearTimeout(dsT);dsT=setTimeout(()=>{const a=document.activeElement;if(a&&a.closest&&a.closest(".sdm-sh")&&a.matches("input,select"))return;if(SDM.isOpen())draw()},120)};
/* 14-12 (जाँच): शीट किसी भी तरह बंद हुई (✕, पीछे, दूसरी शीट) → थैले का सुनना बंद (SCX.uxOpen जैसा हल्का पहरा, हर 1.5 s) */
let clT=0;const watchClose=()=>{clearInterval(clT);clT=setInterval(()=>{if(!document.querySelector(".sdm-sh")){clearInterval(clT);clT=0;SDM.close()}},1500)};
SDM.open=async function(tab,co){try{if(typeof S==="undefined")return;V.open=true;V.tab=tab||"co";V.co=co||null;V.sl=null;draw();watchClose();
    /* थैला: सुनना चलेगा तो उसी का पहला snapshot (अलग get की पढ़ाई नहीं) */
    const jobs=[SDM.supLoad(),SDM.supDocLoad()];if(bref())SDM.bagWatch();else jobs.push(SDM.bagLoad());
    if(own()&&window.SPC&&SPC.khLoad)jobs.push(SPC.khLoad());await Promise.all(jobs.map(p=>Promise.resolve(p).catch(()=>null)));
    RW=null;if(SDM.isOpen())draw();await SDM.loadSales();RW=null;if(SDM.isOpen())draw();
    if(["slip","mil","sar"].includes(V.tab)&&SDM.isOpen())await goTab(V.tab);
    if(own())SDM.brandLog().then(()=>{if(SDM.isOpen()&&V.tab==="sar")draw()}).catch(()=>{})}catch(e){}};
SDM.close=()=>{V.open=false;clearInterval(clT);clT=0;SDM.unwatch()};
async function goTab(t){V.tab=t;V.co=null;draw();try{if(t==="slip"){SLV=await SDM.slipsLoad(7);if(SDM.isOpen()&&V.tab==="slip")draw()}
  if(t==="mil"&&own()){MIL=null;draw();const sl=await SDM.slipsLoad(7);MIL=SDM.match(sl,purchAll());if(SDM.isOpen()&&V.tab==="mil")draw()}
  if(t==="sar"&&own()){await SDM.brandLog();if(SDM.isOpen()&&V.tab==="sar")draw()}}catch(e){}}
/* 📷 14-12: नए सामान की फोटो — थैले के doc में सीधी, इसलिए बहुत छोटी: ≤6 KB data-URL (128→60px, JPEG .7→.3; se-photo.js जैसा canvas) */
SDM.tiny=function(f){return new Promise(res=>{let u="";const done=v=>{try{if(u)URL.revokeObjectURL(u)}catch(e){}res(v||"")};
  try{u=URL.createObjectURL(f);const im=new Image();im.onerror=()=>done("");im.onload=()=>{try{for(const sd of [128,104,88,72,60]){const sc=Math.min(1,sd/Math.max(im.width,im.height,1)),c=document.createElement("canvas");
      c.width=Math.max(1,Math.round(im.width*sc));c.height=Math.max(1,Math.round(im.height*sc));const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);
      for(let q=.7;q>=.29;q-=.1){const s=c.toDataURL("image/jpeg",q);if(s.length<=SDM.PHMAX)return done(s)}}}catch(e){}done("")};im.src=u}catch(e){done("")}})};
/* 📷 स्कैन — थैला/कंपनी खुला हो तो स्कैन = थैले में +1 (index.html handleScan → SIV.scan से पहले, नीचे लपेट; शीट पर data-camscan = कैमरा चलता रहे, index camBusy) */
SDM.scan=function(code){try{if(!SDM.isOpen()||!["bag","co"].includes(V.tab))return false;let it=typeof findByCode==="function"?findByCode(code):null,add=1;
  /* 📦 14-12: पैकेट का बारकोड = perPack पीस (थैला पीस में), 1 नहीं */
  if(it&&it.packOf&&IT(it.packOf)){add=n(it.perPack)>0?n(it.perPack):1;it=IT(it.packOf)}if(typeof beep==="function")beep(!!it);
  if(!it){toastS("यह बारकोड किसी सामान पर नहीं — नाम लिखकर नया जोड़ें");V.tab="bag";V.nq="";draw();return true}
  const r=SDM.rows().find(x=>x.id===it.id),had=!!BAG.L[it.id];SDM.bagAdd(it.id,had?add:(r&&r.sugg)||add).then(()=>{toastS("✓ "+NM(it)+(add>1?" +"+add+" पीस":"")+" थैले में");if(SDM.isOpen())draw()});return true}catch(e){return false}};
const wrapScan=()=>{if(!window.SIV||!SIV.scan||SIV.scan._sdm)return !!(window.SIV&&SIV.scan&&SIV.scan._sdm);const o=SIV.scan;SIV.scan=function(c){if(SDM.scan(c))return true;return o.apply(this,arguments)};SIV.scan._sdm=1;return true};
if(!wrapScan()){let t=0;const iv=setInterval(()=>{if(wrapScan()||++t>40)clearInterval(iv)},250)}
document.addEventListener("input",e=>{const t=e.target;if(!t.closest||!t.closest(".sdm-sh"))return;
  if(t.id==="sdmQ"){V.q=t.value;const p=t.selectionStart;draw();const x=document.getElementById("sdmQ");if(x){x.focus();try{x.setSelectionRange(p,p)}catch(_){}}}
  if(t.id==="sdmNq"){V.nq=t.value;const it=t.value.length>=6&&/^\d+$/.test(t.value)&&typeof findByCode==="function"?findByCode(t.value):null;if(it){V.nq="";SDM.scan(t.value);return}
    const p=t.selectionStart;draw();const x=document.getElementById("sdmNq");if(x){x.focus();try{x.setSelectionRange(p,p)}catch(_){}}}});
document.addEventListener("change",async e=>{const t=e.target;if(!t.closest||!t.closest(".sdm-sh"))return;
  if(t.id==="sdmPh"&&t.files&&t.files[0]){try{V.nph=await SDM.tiny(t.files[0])}catch(x){V.nph=""}if(!V.nph)toastS("फोटो नहीं बनी — बिना फोटो भी जोड़ सकते हैं");draw();return}
  if(t.matches("[data-sdmprc]")){LS.s("sdm_prc",t.checked?1:0);draw();return}
  if(t.matches("[data-sdmsup]")&&own()&&t.value){const id=t.dataset.sdmsup,s=t.value;SUPD.M[id]=s;const r=sref();if(r){try{await r.set({M:{[id]:s}},{merge:true})}catch(x){}}RW=null;toastS("✓ सप्लायर: "+s);draw()}});
document.addEventListener("keydown",e=>{const t=e.target;if(e.key!=="Enter"||!t.closest||!t.closest(".sdm-sh"))return;if(t.matches("[data-sdmbi]")){e.preventDefault();const b=document.querySelector(`.sdm-sh [data-sdmbt="${t.dataset.sdmbi}"]`);if(b)b.click()}});
document.addEventListener("click",async e=>{const t=e.target;if(!t.closest||!t.closest(".sdm-sh"))return;let b;const g=s=>(b=t.closest(s));
  try{
  if(t.matches("[data-close]")){SDM.close();if(typeof closeSheet==="function")closeSheet();return}
  if(g("[data-sdmtab]")){await goTab(b.dataset.sdmtab);return}
  if(g("[data-sdmco]")){V.tab="co";V.co=b.dataset.sdmco||null;V.q="";draw();const s=document.querySelector(".sdm-sh");if(s)s.scrollTop=0;return}
  if(g("[data-sdma]")){if(V.busy)return;V.busy=true;try{const id=b.dataset.sdma,r=SDM.rows().find(x=>x.id===id);await SDM.bagAdd(id,(r&&r.sugg)||1);if(V.tab==="bag")V.nq="";toastS("✓ थैले में")}finally{V.busy=false}draw();return}
  if(g("[data-sdms]")){await SDM.bagStep(b.dataset.sdms,n(b.dataset.d));draw();return}
  if(g("[data-sdmdel]")){await SDM.bagDel(b.dataset.sdmdel);draw();return}
  if(g("[data-sdmall]")){const gg=SDM.groups(SDM.rows()).find(x=>x.k===b.dataset.sdmall);const k=await SDM.bagAll(gg?gg.L:[]);toastS(k?"🧠 "+k+" सुझाव थैले में":"सब पहले से थैले में");draw();return}
  if(g("[data-sdmallg]")){const k=await SDM.bagAll();toastS(k?"🧠 "+k+" सुझाव थैले में":"कोई नया सुझाव नहीं");draw();return}
  if(g("[data-sdmnew]")){const nm=V.nq.trim();if(!nm){toastS("नाम लिखें");return}const many=!!V.nph&&SDM.entries().filter(x=>x.ph).length>=SDM.PHN;await SDM.bagAdd({nm,ph:V.nph||""},1);V.nq="";V.nph="";toastS(many?"✓ नया सामान थैले में — फोटो 10 तक, यह बिना फोटो":"✓ नया सामान थैले में");draw();return}
  if(g("[data-sdmslip]")){if(V.busy)return;V.busy=true;try{const G=SDM.bagGroups(),gg=G[+b.dataset.sdmslip];if(!gg)return;const sl=SDM.mkSlip(gg);if(await SDM.saveSlip(sl)){V.sl=sl;V.tab="slip";SLV=await SDM.slipsLoad(7);draw()}}finally{V.busy=false}return}
  if(g("[data-sdmprn]")){const sl=(V.sl&&String(V.sl.ts)===b.dataset.sdmprn?V.sl:null)||SLV.find(x=>String(x.ts)===b.dataset.sdmprn);if(sl)await SDM.print(sl);return}
  if(g("[data-sdmwa]")){const sl=(V.sl&&String(V.sl.ts)===b.dataset.sdmwa?V.sl:null)||SLV.find(x=>String(x.ts)===b.dataset.sdmwa);if(sl)SDM.wa(sl);return}
  if(g("[data-sdmbr]")){if(await SDM.setBrand(b.dataset.sdmbr,b.dataset.b))toastS("✓ कंपनी: "+b.dataset.b);draw();return}
  if(g("[data-sdmbt]")){const i=document.querySelector(`.sdm-sh [data-sdmbi="${b.dataset.sdmbt}"]`),v=i?i.value.trim():"";if(!v){toastS("कंपनी का नाम लिखें");return}if(await SDM.setBrand(b.dataset.sdmbt,v))toastS("✓ कंपनी: "+v.toUpperCase());draw();return}
  if(g("[data-sdmlead]")&&own()){const v=Math.max(0,Math.min(30,(SUPD.lead0!=null?SUPD.lead0:2)+n(b.dataset.sdmlead)));SUPD.lead0=v;const r=sref();if(r){try{await r.set({lead0:v},{merge:true})}catch(x){}}RW=null;draw();return}
  if(g("[data-sdmref]")&&own()){toastS("🔄 पिछले 3 दिन दोबारा जोड़ रहे हैं…");await SDM.refresh();RW=null;draw();return}
  if(g("[data-sdmcam]")){try{if(document.documentElement.classList.contains("camon")){if(typeof camOff==="function")await camOff(true)}else{V.tab="bag";if(typeof camOn==="function")await camOn()}}catch(x){}draw();return}
  }catch(x){toastS("कुछ गड़बड़ — दोबारा दबाएँ")}});
const css=document.createElement("style");css.id="sdm-css";css.textContent=`
.sdm-sh .sdm-tabs{display:flex;gap:6px;overflow-x:auto;padding:2px 0 8px;scrollbar-width:none}.sdm-sh .sdm-tabs .chip{flex:0 0 auto;min-height:40px}
.sdm-sh .chip[aria-pressed="true"],.sdm-sh .chip.pri{background:var(--leaf);color:var(--leaf-ink);border-color:var(--leaf)}
.sdm-sh .chip{min-height:40px}.sdm-q{margin:2px 0 8px;width:100%}.sdm-row{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:6px 0}
.sdm-cg{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px;margin:6px 0}
.sdm-co{display:flex;flex-direction:column;gap:3px;text-align:left;padding:10px;min-height:84px;border-radius:14px;border:1px solid var(--line);background:var(--surface);color:var(--ink);font:inherit;font-size:13px;box-shadow:var(--shadow);cursor:pointer}
.sdm-co b{font-size:16px;line-height:1.2;word-break:break-word}.sdm-co span{color:var(--muted)}.sdm-co.loc{border-style:dashed}.sdm-co:active{transform:scale(.97)}
.sdm-co em,.sdm-coh em{font-style:normal;margin-right:6px;font-weight:700}.sdm-co em.r{color:var(--chili)}.sdm-co em.y{color:var(--warn-ink)}.sdm-co em.n{color:var(--leaf)}.sdm-co em.g{color:var(--ink)}
.sdm-co .w{color:var(--ink);font-weight:700}.sdm-sh i.up,.sdm-sh em.up{color:var(--ink);font-style:normal}.sdm-sh i.dn,.sdm-sh em.dn{color:var(--chili);font-style:normal}
.sdm-coh h3{margin:6px 0 4px;font-size:22px}.sdm-kpi{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px;margin:8px 0}
.sdm-kpi>div{border:1px solid var(--line);border-radius:12px;padding:8px;background:var(--surface)}.sdm-kpi small{display:block;font-size:12px;color:var(--muted)}.sdm-kpi b{font-size:18px;color:var(--ink)}.sdm-kpi b.r{color:var(--chili)}.sdm-kpi em{display:block;font-size:12px}
.sdm-cards{display:grid;grid-template-columns:1fr;gap:10px;margin:6px 0}@media(min-width:760px){.sdm-cards{grid-template-columns:1fr 1fr}}
.sdm-card{display:grid;grid-template-columns:min(50vw,300px) minmax(0,1fr);gap:10px;padding:8px;border-radius:16px;background:var(--surface);border:1px solid var(--line);box-shadow:var(--shadow);border-left:5px solid var(--line)}
@media(min-width:760px){.sdm-card{grid-template-columns:50% minmax(0,1fr)}}
.sdm-card.out{border-left-color:var(--chili)}.sdm-card.low{border-left-color:var(--warn-ink)}.sdm-card.count{border-left-color:var(--warn-ink)}.sdm-card.nt{border-left-color:var(--line)}
.sdm-ph{min-width:0}.sdm-ph .tile{width:100%!important;height:auto!important;aspect-ratio:1/1!important;border-radius:14px!important}.sdm-ph .tile .em{font-size:64px}
.sdm-inf{display:flex;flex-direction:column;gap:5px;min-width:0}.sdm-nm{font-size:15px;line-height:1.25;color:var(--ink);word-break:break-word}
.sdm-pill{align-self:flex-start;padding:2px 9px;border-radius:99px;font-size:13px;font-weight:700;background:var(--leaf-bg);color:var(--ink)}
.sdm-pill.low,.sdm-pill.count{background:var(--warn-bg);color:var(--warn-ink)}.sdm-pill.out{background:var(--chili-bg);color:var(--chili)}.sdm-pill.dead,.sdm-pill.nt{background:var(--line);color:var(--muted)}
.sdm-kv{display:grid;grid-template-columns:1fr;gap:1px;font-size:13px;color:var(--muted)}.sdm-kv b{color:var(--ink)}
.sdm-sg{font-size:13px;color:var(--ink)}.sdm-sg.w{color:var(--warn-ink)}
.sdm-add{min-height:44px;width:100%;margin-top:auto}
.sdm-step{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.sdm-step button{min-width:44px;min-height:44px;border-radius:12px;border:1.5px solid var(--line);background:var(--surface);color:var(--ink);font:800 20px/1 inherit;cursor:pointer}
.sdm-step button.pk{min-width:52px;font-size:14px}.sdm-step b{min-width:34px;text-align:center;font-size:20px;color:var(--ink)}
.sdm-h{margin:12px 0 6px;font-size:15px;color:var(--ink)}.sdm-dead{margin:10px 0}.sdm-dead summary{min-height:40px;line-height:40px;cursor:pointer;color:var(--muted)}.sdm-dead div{padding:4px 0;border-bottom:1px solid var(--line);font-size:13px}
.sdm-res{display:flex;flex-wrap:wrap;gap:6px;margin:4px 0}.sdm-new{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:6px 0;padding:8px;border:1px dashed var(--line);border-radius:12px}
.sdm-new img{width:56px;height:56px;object-fit:cover;border-radius:8px}.sdm-phl{cursor:pointer;display:inline-flex;align-items:center}
.sdm-sup{margin:10px 0;padding:8px;border-radius:14px;background:var(--surface);border:1px solid var(--line);box-shadow:var(--shadow)}
.sdm-suph{display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap}.sdm-suph h4{margin:4px 0;font-size:16px;color:var(--ink)}
.sdm-li{display:flex;align-items:center;gap:8px;padding:6px 0;border-bottom:1px solid var(--line);flex-wrap:wrap}.sdm-ln{flex:1;min-width:140px;display:flex;flex-direction:column}.sdm-ln small{color:var(--muted);font-size:12px}
.sdm-lph{width:48px;height:48px;object-fit:cover;border-radius:8px}.sdm-del{min-width:40px;min-height:40px}.sdm-ov{display:block;color:var(--warn-ink);font-weight:600}.sdm-sel{min-height:40px;margin-top:4px;max-width:100%;border-radius:10px;border:1px solid var(--line);background:var(--surface);color:var(--ink);font:inherit}
.sdm-pre{white-space:pre-wrap;word-break:break-word;background:var(--surface);color:var(--ink);border:1px dashed var(--line);border-radius:12px;padding:10px;font:13px/1.45 inherit;margin:6px 0}
.sdm-sld{margin:6px 0;border-bottom:1px solid var(--line)}.sdm-sld summary{min-height:40px;line-height:1.3;padding:10px 0;cursor:pointer;color:var(--ink)}
.sdm-tg{display:flex;gap:8px;align-items:center;margin:12px 0;font-size:13px;color:var(--muted);min-height:40px}.sdm-tg input{width:22px;height:22px}
.sdm-fl{display:grid;gap:8px}.sdm-fi{padding:8px;border-radius:12px;border:1px solid var(--line);background:var(--surface)}.sdm-fi b{color:var(--ink)}.sdm-bi{flex:1;min-width:120px}
.sdm-w{overflow-x:auto;margin:6px 0}.sdm-t{border-collapse:collapse;width:100%;font-size:13px;color:var(--ink)}.sdm-t th,.sdm-t td{padding:7px 6px;border-bottom:1px solid var(--line);text-align:center}
.sdm-t tbody th{text-align:left;font-weight:600}.sdm-t small{display:block;font-size:11px;color:var(--muted);font-weight:400}.sdm-t tr[data-sdmco]{cursor:pointer}
.sdm-t tr.m-short td,.sdm-t tr.m-none td{color:var(--chili)}
.sdm-todo{display:block;width:100%;text-align:left;min-height:44px;padding:8px 10px;margin:0 0 6px;border-radius:12px;border:1px solid var(--line);border-left:4px solid var(--warn-ink);background:var(--surface);color:var(--ink);font:inherit;font-size:14px}
.sdm-todo small{color:var(--muted)}
html.camon .sdm-sh{max-height:56vh}`;
try{document.head.appendChild(css)}catch(e){}
const reg=()=>{if(window.SMN&&SMN.ACTS&&!SMN.ACTS.some(a=>a.k==="sdm")){SMN.ACTS.push({k:"sdm",i:"🏭",t:"कंपनी / माँग",d:"कंपनी-वार स्टॉक · कितने दिन चलेगा · माँग-थैला · सप्लायर-पर्ची",g:"maal",run:()=>SDM.open(),need:"SDM",kw:"company brand demand mangana order supplier parchi thaila कंपनी माँग मँगाना सप्लायर पर्ची थैला"});return true}return false};
if(!reg()){let t=0;const iv=setInterval(()=>{if(reg()||++t>40)clearInterval(iv)},250)}
return SDM})();
