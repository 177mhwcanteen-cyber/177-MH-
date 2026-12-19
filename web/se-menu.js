/* 🏠 ऐप का ढाँचा साफ़ (window.SMN) — विक्रम जी, 10-11-2026 · नियम: docs/ऐप-ढाँचा-प्रॉम्प्ट.txt
   शिकायत: "इतने सारे बटन, कौन-सा क्या करेगा समझ नहीं आता; सेटिंग में ढेर सारी चीज़ें; जो काम की हो वह एक क्लिक पर मिले।"
   ① 🏠 सब काम (☰): हर काम एक जगह — बड़ा चिह्न + नाम + एक लाइन में "यह क्या करता है" + खोज ("क्या करना है?") + ⭐ जो आप ज़्यादा करते हैं।
   ② ⚙️ सेटिंग = साफ़ मेन्यू (4 समूह) → टैप पर सिर्फ़ वही हिस्सा खुले, ऊपर "‹ सेटिंग"; खोज (हिस्से के अंदर लिखे शब्द भी)। कुछ हटाया नहीं —
      हर पुराना बटन वहीं है, बस एक साथ नहीं दिखता। नया कार्ड जो भी मॉड्यूल जोड़े, अपने-आप "और" में आ जाता है।
   ③ ◁ फोन का वापस-बटन: खुली स्क्रीन/शीट बंद → सेटिंग का हिस्सा → मेन्यू → बिलिंग → तभी ऐप छोटा (पहले कुछ नहीं होता था)।
   जाँच: tests/menu.py · पुराने टेस्ट के लिए window.__SET_FLAT__ (mock) = सेटिंग पहले जैसी लंबी। */
(function(){
if(window.SMN)return;
const SMN=window.SMN={};
const $=s=>document.querySelector(s),H=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const LS={get:(k,d)=>{try{const v=JSON.parse(localStorage.getItem(k)||"null");return v==null?d:v}catch(e){return d}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const own=()=>typeof S!=="undefined"&&!!(S.isOwner||S.demo);
const flat=()=>!!window.__SET_FLAT__;
const norm=s=>String(s||"").toLowerCase().replace(/\s+/g," ").trim();

/* ================= ① 🏠 सब काम ================= */
/* 🧩 12-12 (विक्रम जी: "फ़ीचर अलग-अलग जगह फैले हैं, मैं कंफ्यूज होता हूँ") — काम के हिसाब से 6 घर: रोज़ · पैसा · माल · छपाई · निगरानी · हिसाब;
   दूसरे मॉड्यूल के जोड़े काम (sdn, tz, ssw…) GMOVE से सही घर में; मालिक को सबसे ऊपर "⚠ आज ध्यान दें" (अटके बिल, भाव गड़बड़)। */
const GRP=[["roz","🧾 रोज़ का काम"],["paisa","💵 पैसा और गिनती"],["maal","📦 माल और जगह"],["chhap","🏷️ छपाई और प्रिंटर"],["nazar","👀 निगरानी और जाँच"],["malik","📈 हिसाब और सेटिंग"],["aur","☰ और — कम इस्तेमाल"]];
const GMOVE={khula:"paisa",tz:"paisa",tzr:"paisa",sdn:"paisa",sft:"maal",siv:"maal",health:"nazar",ssw:"nazar",sdl:"nazar"};
const gOf=a=>GMOVE[a.k]||a.g;
const goRep=(sel,el)=>{S.tab="report";S.repSel=sel||"";showTab();if(el)setTimeout(()=>{const x=document.querySelector(el);if(x)x.scrollIntoView({block:"start",behavior:"smooth"});else if(typeof toast==="function")toast("आज यहाँ कुछ नहीं मिला ✓")},350)};
const ACTS=[
 {k:"bill",i:"🧾",t:"बिलिंग",d:"सामान बेचें · बिल बनाएँ",g:"roz",tab:"bill",kw:"bill sale bechna बेचना"},
 {k:"bills",i:"📋",t:"आज के बिल",d:"बिल देखें · दोबारा छापें · वापसी",g:"roz",tab:"bills",kw:"return wapsi reprint पुराना बिल"},
 {k:"udhar",i:"📒",t:"उधार खाता",d:"किस पर कितना बाकी · जमा लें",g:"roz",tab:"udhar",kw:"credit baki khata बाकी जमा"},
 {k:"day",i:"🌙",t:"दिन का हिसाब",d:"गल्ला · खर्चा · रात का स्टॉक",g:"roz",tab:"day",kw:"galla cash kharcha expense गल्ला नकद"},
 {k:"ring",i:"🔔",t:"ऑर्डर की घंटी",d:"घर बैठे ऑर्डर पर अलार्म — ऐप बंद हो तब भी",g:"aur",run:()=>SRG.sheet(),need:"SRG",kw:"order alarm ghanti bell notification"},
 {k:"omenu",i:"🌐",t:"ऑनलाइन मेन्यू",d:"ग्राहक को क्या दिख रहा — किराना · सब्ज़ी · रसोई",g:"aur",run:()=>SON.menuSheet(),need:"SON",kw:"online menu order rasoi sabji restaurant"},
 {k:"khula",i:"🪙",t:"खुले का डिब्बा",d:"₹10-20-50 के खुले पैसे · बदलाव",g:"roz",run:()=>SKH.sheet(),need:"SKH",kw:"change chillar चिल्लर"},
 {k:"health",i:"📱",t:"फोन की सेहत",d:"धीमा फोन — कैश साफ़ · रीस्टार्ट · हल्का मोड",g:"aur",run:()=>SHL.open(),need:"SHL",kw:"cache kachra safai slow dheema restart phone fon ram storage"},
 {k:"kharid",i:"🚚",t:"माल आया",d:"सप्लायर का बिल चढ़ाएँ · कार्टून",g:"maal",tab:"kharid",kw:"purchase kharid खरीद supplier"},
 {k:"mkt",i:"🛍️",t:"बाज़ार खरीद",d:"बाज़ार से लाया सामान लिखें",g:"maal",tab:"mkt",kw:"market bazaar"},
 {k:"stock",i:"📦",t:"स्टॉक",d:"कितना बचा · कम स्टॉक · गिनती",g:"maal",tab:"stock",kw:"stock ginti count expiry एक्सपायरी"},
 {k:"rkx",i:"📍",t:"रैक बदलें",d:"माल एक खाने से दूसरे खाने में",g:"maal",run:()=>SRX.open(),need:"SRX",kw:"rack transfer khana जगह"},
 {k:"rkv",i:"🗄️",t:"रैक देखें",d:"किस खाने में क्या रखा है",g:"maal",run:()=>SRX.open(null,{tab:"rack"}),need:"SRX",kw:"rack khana kahan कहाँ",hid:1/* 13-12 विक्रम जी: ☰ में दोहराव — छिपा, खोज में मिले */},
 {k:"rki",i:"🧠",t:"जमावट के सुझाव",d:"क्या कहाँ रखना ठीक रहेगा",g:"maal",run:()=>SRX.open(null,{tab:"idea"}),need:"SRX",kw:"sujhav idea supermarket",hid:1/* 13-12 विक्रम जी: ☰ में दोहराव — छिपा, खोज में मिले */},
 {k:"mtag",i:"🍬",t:"मिठाई टैग",d:"ट्रे के आगे सुंदर नाम-भाव टैग (बिना बारकोड)",g:"chhap",run:()=>SMT.open(),need:"SMT",kw:"mithai sweet tag tray label mithaai मिठाई टैग ट्रे"},
 {k:"label",i:"🏷️",t:"लेबल छापें",d:"भाव और बारकोड के स्टिकर",g:"chhap",tab:"label",kw:"label barcode sticker print"},
 {k:"prn",i:"🖨️",t:"प्रिंटर जोड़ें",d:"इस फोन में बिल / लेबल प्रिंटर चुनें",g:"chhap",run:()=>prnGo(),need:"prnGo",kw:"printer printar प्रिंटर bluetooth naya नया label bill"},
 {k:"sbc",i:"🔖",t:"बारकोड पहरा",d:"जिन पर बारकोड नहीं — छापें, लगाएँ",g:"chhap",run:()=>SBC.open("need"),need:"SBC",kw:"barcode pehra"},
 {k:"sbcslip",i:"🧾",t:"बारकोड सूची (2 इंच)",d:"क्या छपा, क्या बाकी · अगले 20 की पर्ची",g:"chhap",run:()=>{SBC.open("need");setTimeout(()=>SBC.listSlip(),150)},need:"SBC",kw:"barcode list parchi 2 inch slip suchi",hid:1/* 13-12 विक्रम जी: ☰ में दोहराव — छिपा, खोज में मिले */},
 {k:"sau",i:"🕵️",t:"ऑडिटर की नज़र",d:"किस साथी से क्या पूछना · अटके बिल · गायब बिल-नंबर",g:"nazar",o:1,run:()=>goRep("",".sau"),need:"SAU",kw:"auditor audit chori atke bill stuck gayab number पूछना"},
 {k:"spc",i:"💲",t:"भाव जाँच",d:"MRP से ज़्यादा · भारी छूट · बिना MRP — रैक-वार ठीक करें",g:"nazar",run:()=>SPC.open(),need:"SPC",kw:"bhav rate mrp chhoot discount price check"},
 {k:"sud",i:"🛠️",t:"सुधार-सूची",d:"बिना फोटो / भाव / रैक वाले सामान — वहीं ठीक करें",g:"nazar",run:()=>SUD.openSheet(),need:"SUD",kw:"sudhar fix kami missing photo rack"},
 {k:"oreport",i:"🛵",/* 13-12 विक्रम जी: 📒 उधार से अलग */t:"ऑनलाइन ऑर्डर का हिसाब",d:"कौन-सा ऑर्डर किसके पास गया · किसने कितनी देर में उठाया",g:"malik",o:1,run:()=>SON.report(),need:"SON",kw:"online order report hisab swaroop dinesh ghanti ऑनलाइन ऑर्डर हिसाब"},
 {k:"sch",i:"📊",t:"चार्ट-घर",d:"भीड़ का समय · मुनाफ़ा · स्टॉक कितने दिन · साथी-वार",g:"malik",o:1,run:()=>goRep("charts"),need:"SCH",kw:"chart graph grafik bheed munafa"},
 {k:"report",i:"📈",t:"रिपोर्ट",d:"बिक्री · मुनाफ़ा · सामान-वार",g:"malik",tab:"report",kw:"report profit munafa bikri"},
 {k:"route",i:"🧭",t:"लोकेशन",d:"साथी कहाँ हैं · ग्राहक रजिस्टर",g:"aur",last:1/* 14-12 सफ़ाई 17: ☰ के "और" में सबसे नीचे */,tab:"route",kw:"location map grahak customer"},
 {k:"set",i:"⚙️",t:"सेटिंग",d:"भाव, साथी, प्रिंटर, डिज़ाइन, बैकअप",g:"malik",tab:"set",kw:"setting rate bhav"}
];
const tabsNow=()=>{try{return typeof tabsList==="function"?tabsList().map(x=>x[0]):[]}catch(e){return []}};
SMN.ACTS=ACTS;/* 07-12: दूसरे मॉड्यूल अपना काम जोड़ सकें (se-transfer चालान) */
SMN.acts=function(){const T=tabsNow(),O=own();return ACTS.filter(a=>a.kids?SMN.kidsOf(a).length>0:okBase(a,T,O))};/* 14-12: मिला बटन तभी, जब उसके अंदर कम से कम एक काम इस आदमी का हो */
/* 🏛️ 13-12 महा-जाँच चरण 6 (विक्रम जी: "मालिक का केंद्र — आज · स्टॉक · गल्ला · गड़बड़ · मँगाना · रैक"): सिर्फ़ मालिक।
   कोई नई पढ़ाई नहीं — सब फ़ोन की याद से (S.dayBills, S.pstock, S.items, cashCalc, SIV.gaps, SPC.prog)। हर खाना टैप = वही पुरानी स्क्रीन।
   घंटे-वार बिक्री का खंभा-चार्ट (ECharts, GTK.ec — ज़रूरत पर लोड; न मिले तो लिखा हुआ)। छिपाना (hid:1) = ☰ में न दिखे, खोज में मिले, मिटे नहीं। */
ACTS.push({k:"hub",i:"🏛️",t:"मालिक का केंद्र",d:"आज · गल्ला · स्टॉक · गड़बड़ · मँगाना · रैक — एक जगह",g:"malik",o:1,run:()=>SMN.hub(),need:"SMN",kw:"malik kendra hub owner aaj saar सार केंद्र"});
/* 🧹 14-12 सफ़ाई-सूची (विक्रम जी: "सभी 19 पर हाँ — कुछ भी मिटाना नहीं, सिर्फ़ मिलाना/छिपाना; हर पुराना काम नए बटन के अंदर मिले") — docs/सफ़ाई-सूची-14-12.md
   ☰ में एक बटन (kids वाला) = छोटी चुनाव-शीट SMN.pick → हर पुरानी स्क्रीन। पुराने काम ACTS में वैसे ही रहते हैं — ☰ की जाली में नहीं (SMN.hidKeys),
   पर ☰ की खोज में पुराने नाम से मिलते हैं और SMN.go("<पुरानी चाबी>") से खुलते हैं (दूसरे मॉड्यूल यही बुलाते हैं)।
   अधिकार नहीं बदला: चुनाव-शीट में सिर्फ़ वही जो SMN.acts() इस आदमी को पहले से देता था; एक ही बचे तो सीधा वही खुले। */
ACTS.push(
 {k:"sivrack",i:"🗄️",t:"रैक-वार स्टॉक",d:"हर रैक का माल · माइनस · मँगाना (इन्वेंट्री-केंद्र)",g:"maal",o:1,hid:1,run:()=>SIV.open("rack"),need:"SIV",kw:"rack wise raik stock khana"},
 {k:"sivaud",i:"🩺",t:"इन्वेंट्री की सेहत (ऑडिटर)",d:"ऑडिटर अंक · आज ज़रूरी · स्टॉक की कीमत",g:"nazar",o:1,hid:1,run:()=>SIV.open("aud"),need:"SIV",kw:"auditor inventory sehat score ऑडिटर"},
 {k:"sivgap",i:"🧹",t:"कमियाँ (इन्वेंट्री)",d:"खरीद/बिक्री भाव · रैक · बारकोड नहीं · स्टॉक माइनस",g:"nazar",o:1,hid:1,run:()=>SIV.open("gap"),need:"SIV",kw:"kami gap missing minus"},
 {k:"sivbuy",i:"🛒",t:"क्या मँगाना है",d:"बिक्री के हिसाब से कितना मँगाएँ · हर लाइन 🛍 थैले में",g:"maal",o:1,hid:1,run:()=>SIV.open("buy"),need:"SIV",kw:"mangana reorder order kharidna"},
 {k:"sivslh",i:"💡",t:"सलाह",d:"फिर से मँगाओ · मरा/धीमा माल · पहले बेचो · कल कितना बनाना",g:"maal",o:1,hid:1,run:()=>SIV.open("slh"),need:"SSL",kw:"salah sujhav mara maal dead slow dheema phir se"},
 {k:"saj",i:"📊",t:"आज की रिपोर्ट",d:"बिक्री · श्रेणी · गल्ला · गड़बड़ · 2 इंच पर्ची",g:"malik",o:1,hid:1,run:()=>SAJ.open(),need:"SAJ",kw:"aaj report today saar"},
 {k:"kkg",i:"📍",t:"क्या कहाँ गया",d:"14-12 की सफ़ाई — पुराना बटन अब किस नए बटन में",g:"aur",hid:1,run:()=>SMN.kkg(),need:"SMN",kw:"kya kahan gaya purana button safai badla kahan"},
 /* मिले हुए बटन — kids = पुराने काम (क्रम = शीट में क्रम) */
 {k:"xstk",i:"📦",t:"स्टॉक",d:"इन्वेंट्री-केंद्र · पुरानी स्टॉक-सूची · गिनती",g:"maal",kids:["siv","stock"]},
 {k:"xrack",i:"📍",t:"रैक",d:"रैक बदलें · रैक देखें · जमावट के सुझाव · रैक-वार स्टॉक",g:"maal",kids:["rkx","rkv","rki","sivrack"]},
 {k:"xbuy",i:"🛒",t:"मँगाना",d:"क्या मँगाना · कंपनी-वार माँग-थैला · फिर से मँगाओ",g:"maal",kids:["sivbuy","sdm","sivslh"]},
 {k:"xtz",i:"🔐",t:"तम्बाकू-तिजोरी",d:"तम्बाकू गिनती · तिजोरी का हिसाब",g:"paisa",kids:["tz","tzr"]},
 {k:"xlbl",i:"🏷️",t:"लेबल और बारकोड",d:"लेबल छापें · बारकोड पहरा · बारकोड सूची · मिठाई टैग",g:"chhap",kids:["label","sbc","sbcslip","mtag"]},
 {k:"xfix",i:"🛠️",t:"सुधार",d:"भाव जाँच · सुधार-सूची · कमियाँ — एक जगह",g:"nazar",kids:["spc","sud","sivgap"]},
 {k:"xapp",i:"🔧",t:"फ़ोन और ऐप",d:"फोन की सेहत · ऐप की जाँच · Firebase पढ़ाई · स्कैन की रफ़्तार",g:"nazar",kids:["health","apk","sdl","scx"]},
 {k:"xrep",i:"📈",t:"रिपोर्ट और चार्ट",d:"बिक्री · मुनाफ़ा · सामान-वार · 📊 चार्ट-घर",g:"malik",kids:["report","sch"]});
/* 🏛️ मालिक का केंद्र में मिले (सफ़ाई 3): ऑडिटर की नज़र · इन्वेंट्री की सेहत · आज की रिपोर्ट — केंद्र के नीचे की चिप से + खोज से */
const HUBK=["sau","sivaud","saj"];
SMN.hidKeys=function(){const H=new Set();ACTS.forEach(a=>{if(a.hid)H.add(a.k);(a.kids||[]).forEach(k=>H.add(k))});
  if(ACTS.some(a=>a.k==="hub"))HUBK.forEach(k=>H.add(k));return H};
const okBase=(a,T,O)=>(!a.o||O)&&(a.tab?T.includes(a.tab):!!window[a.need]);
SMN.kidsOf=function(a){if(!a||!a.kids)return [];const T=tabsNow(),O=own();return a.kids.map(k=>ACTS.find(x=>x.k===k)).filter(c=>c&&!c.kids&&okBase(c,T,O))};
const HUB={};
const rsx=v=>typeof rs==="function"?rs(v):"₹"+Math.round(+v||0);
SMN.hubData=function(){const D={},T=v=>{try{return v()}catch(e){return null}};
  D.bills=T(()=>(typeof liveBills==="function"?liveBills():(S.dayBills||[]).filter(b=>!b.cancelled)).filter(b=>b.mode!=="inst"))||[];
  D.sale=D.bills.reduce((a,b)=>a+(+b.total||0),0);D.n=D.bills.length;
  const c=T(()=>typeof cashCalc==="function"?cashCalc(typeof today==="function"?today():""):null);D.galla=c?{exp:c.expected,cnt:c.counted,diff:c.diff}:null;
  const g=T(()=>window.SIV&&SIV.gaps?SIV.gaps():null);D.neg=g&&g.neg?g.neg.length:null;
  D.bad=T(()=>window.SPC&&SPC.badCount?SPC.badCount():null);D.stuck=T(()=>window.SAU&&SAU.stuck?SAU.stuck().n:0)||0;
  D.low=T(()=>typeof isLow==="function"?(S.items||[]).filter(i=>i.active!==false&&i.track&&isLow(i)).length:null);
  const pg=T(()=>window.SPC&&SPC.prog?SPC.prog():null);D.rk=pg&&pg.rk&&pg.rk[1]?Math.round(pg.rk[0]*100/pg.rk[1]):null;
  const H={};D.bills.forEach(b=>{const h=new Date(b.ts||0).getHours();if(!b.ts)return;H[h]=(H[h]||0)+(+b.total||0)});D.hours=H;return D};
SMN.hubHTML=function(){const D=SMN.hubData(),tl=(k,i,t,v,s,tone)=>`<button type="button" class="hub-t ${tone||""}" data-hubgo="${k}"><i>${i}</i><b>${v}</b><span>${H(t)}</span><small>${H(s)}</small></button>`;
  const gd=D.galla,gv=!gd?"—":gd.diff==null?"गिना नहीं":Math.abs(gd.diff)<=5?"✓ मिला":(gd.diff<0?"−":"+")+rsx(Math.abs(gd.diff));
  const gt=!gd||gd.diff==null?"warn":Math.abs(gd.diff)<=5?"ok":"bad";
  const bad=(D.bad||0)+(D.stuck||0);
  const L=[tl("aaj","🧾","आज",rsx(D.sale),D.n+" बिल",""),
    tl("galla","💵","गल्ला",gv,gd?"होना चाहिए "+rsx(gd.exp):"दिन का हिसाब",gt),
    tl("stock","📦","स्टॉक",D.neg==null?"—":D.neg?D.neg+" माइनस":"✓ ठीक","माइनस की जड़ देखें",D.neg?"bad":"ok"),
    tl("gadbad","⚠️","गड़बड़",bad?String(bad):"✓ कुछ नहीं",(D.stuck?D.stuck+" बिल अटके · ":"")+(D.bad||0)+" भाव गड़बड़",bad?"bad":"ok"),
    tl("mangana","🛒","मँगाना",D.low==null?"—":D.low?D.low+" सामान":"✓ भरा है","कम स्टॉक वाले",D.low?"warn":"ok"),
    tl("rack","📍","रैक",D.rk==null?"—":D.rk+"%","सामान को जगह मिली",D.rk==null||D.rk>=90?"ok":"warn")];
  const hs=Object.keys(D.hours).map(Number),top=hs.sort((a,b)=>D.hours[b]-D.hours[a])[0];
  return `<div class="hub-g">${L.join("")}</div>
    <h4 class="hm-h">⏰ आज घंटे-वार बिक्री</h4><p class="note" id="hubInfo">${!D.n?"आज अभी कोई बिल नहीं":top==null?D.n+" बिल":`सबसे ज़्यादा ${top}–${top+1} बजे: ${rsx(D.hours[top])}`}</p>
    <div class="hub-c" id="hubCh" role="img" aria-label="घंटे-वार बिक्री का चार्ट"></div>
    <div class="hub-l"><button type="button" class="chip" data-hubgo="sch">📊 चार्ट-घर</button><button type="button" class="chip" data-hubgo="report">📈 रिपोर्ट</button><button type="button" class="chip" data-hubgo="sau">🕵️ ऑडिटर</button>${window.SIV?`<button type="button" class="chip" data-hubgo="sivaud">🩺 इन्वेंट्री की सेहत</button>`:""}${window.SAJ?`<button type="button" class="chip" data-hubgo="saj">📊 आज की रिपोर्ट</button>`:""}</div>`};
SMN.hubChart=async function(){const box=document.getElementById("hubCh");if(!box)return;const D=SMN.hubData();if(!D.n){box.style.display="none";return}
  let ec=null;try{ec=window.GTK&&GTK.ec?await GTK.ec():window.echarts||null}catch(e){}
  if(!ec||!document.getElementById("hubCh")){box.style.display="none";return}
  const hs=Object.keys(D.hours).map(Number),h0=Math.min(9,...hs),h1=Math.max(21,...hs),X=[],Y=[];for(let h=h0;h<=h1;h++){X.push(h+"");Y.push(Math.round(D.hours[h]||0))}
  try{if(HUB.c)HUB.c.dispose()}catch(e){}HUB.c=ec.init(box);
  HUB.c.setOption({animation:false,grid:{left:46,right:8,top:12,bottom:26},tooltip:{trigger:"axis",confine:true,formatter:p=>`${X[p[0].dataIndex]}–${+X[p[0].dataIndex]+1} बजे · ${rsx(p[0].value)}`},
    xAxis:{type:"category",data:X,axisLabel:{fontSize:10}},yAxis:{type:"value",axisLabel:{fontSize:10}},series:[{type:"bar",data:Y,itemStyle:{color:"#0f766e",borderRadius:[4,4,0,0]}}]})};
const HGO={aaj:()=>SMN.go("bills"),galla:()=>SMN.go("day"),stock:()=>window.SIV&&SIV.open("gap"),gadbad:()=>{let n=0;try{n=window.SAU&&SAU.stuck?SAU.stuck().n:0}catch(e){}if(n&&SMN.go("sau"))return;if(window.SPC)SPC.open("bad")},
  mangana:()=>window.SIV&&SIV.open("buy"),rack:()=>window.SPC&&SPC.open("norack"),sch:()=>SMN.go("sch"),report:()=>SMN.go("report"),sau:()=>SMN.go("sau"),sivaud:()=>SMN.go("sivaud"),saj:()=>SMN.go("saj")};
SMN.hub=function(){const sh=document.getElementById("sheet");if(!sh)return;
  sh.innerHTML=`<div class="scrim" data-close><div class="sheet px hub" role="dialog" aria-label="मालिक का केंद्र"><div class="grab"></div>
    <div class="sh-head"><div><h3>🏛️ मालिक का केंद्र</h3><span class="note">आज का पूरा हाल एक जगह · खाना दबाएँ = वही स्क्रीन</span></div><button class="x" data-close aria-label="बंद करें">✕</button></div>
    <div id="hubBody">${SMN.hubHTML()}</div></div></div>`;
  sh.onclick=e=>{if(e.target.closest("[data-close]")&&(e.target.classList.contains("scrim")||e.target.closest(".x"))){try{if(HUB.c)HUB.c.dispose()}catch(x){}HUB.c=null;closeSheet();return}
    const g=e.target.closest("[data-hubgo]");if(g){const f=HGO[g.dataset.hubgo];try{if(HUB.c)HUB.c.dispose()}catch(x){}HUB.c=null;closeSheet();try{if(f)f()}catch(x){if(typeof toast==="function")toast("अभी नहीं खुला — दोबारा दबाएँ")}}};
  setTimeout(SMN.hubChart,30)};
const HV={open:false,q:""};
function bump(k){const U=LS.get("smn_use",{});U[k]=(U[k]||0)+1;LS.set("smn_use",U)}
SMN.go=function(k){const a=ACTS.find(x=>x.k===k);if(!a)return false;bump(k);SMN.closeHome();
  if(a.kids){const L=SMN.kidsOf(a);if(L.length===1)return SMN.go(L[0].k);if(!L.length)return false;SMN.pick(a);return true}
  try{if(a.tab){if(window.SRX&&SRX.isOpen&&SRX.isOpen())SRX.close();S.tab=a.tab;if(a.tab==="set")SV.cur="";showTab()}else a.run()}catch(e){if(typeof toast==="function")toast("अभी नहीं खुला — दोबारा दबाएँ")}return true};
const tile=a=>`<button type="button" class="hm-t" data-hmgo="${a.k}"><i>${a.i}</i><span><b>${H(a.t)}</b><small>${H(a.d)}</small></span></button>`;
/* 🔁 रोज़ के काम (11-12) — ☰ में सबसे ऊपर छोटी पंक्ति: गल्ला खोलें · गिनती · बंद · पैसा दिया/डाला · खुले का डिब्बा (सीधा, एक टैप) */
const ROZ=[["open","🌅","गल्ला खोलें"],["count","💵","गिनती"],["close","🔒","गल्ला बंद"],["out","📤","पैसा दिया"],["in","📥","पैसा डाला"]];
function rozRun(k){const G=window.SG;/* इस फ़ाइल का SG = सेटिंग-समूह; गल्ला = window.SG */
  if(k==="khula"){const a=ACTS.find(x=>x.k==="khula");if(a&&window[a.need]){bump("khula");SMN.closeHome();try{a.run()}catch(e){if(typeof toast==="function")toast("अभी नहीं खुला — दोबारा दबाएँ")}}return}
  if(!G||typeof G.sheet!=="function")return;SMN.closeHome();try{G.sheet(k)}catch(e){if(typeof toast==="function")toast("अभी नहीं खुला — दोबारा दबाएँ")}}
function rozRow(){const G=window.SG,L=[];
  if(G&&typeof G.sheet==="function")ROZ.forEach(([k,i,t])=>L.push(`<button type="button" class="smn-roz" data-hmroz="${k}"><i>${i}</i>${H(t)}</button>`));
  const kh=ACTS.find(x=>x.k==="khula");if(kh&&window[kh.need]&&typeof window[kh.need].sheet==="function")L.push(`<button type="button" class="smn-roz" data-hmroz="khula"><i>🪙</i>खुले का डिब्बा</button>`);
  return L.length?`<h4 class="hm-h">🔁 रोज़ के काम</h4><div class="smn-rozr">${L.join("")}</div>`:""}
/* ⚠ आज ध्यान दें (12-12, सिर्फ़ मालिक) — जो अभी देखना ज़रूरी है, एक टैप पर; कुछ न हो तो पंक्ति ही नहीं */
function attnRow(){if(!own())return "";const L=[];
  try{if(window.SAU&&SAU.stuck){const n=SAU.stuck().n;if(n)L.push(`<button type="button" class="smn-roz smn-attn" data-hmgo="sau"><i>🛟</i>${n} बिल अटके</button>`)}}catch(e){}
  try{if(window.SPC&&SPC.badCount){const n=SPC.badCount();if(n)L.push(`<button type="button" class="smn-roz smn-attn" data-hmgo="spc"><i>💲</i>${n} भाव गड़बड़</button>`)}}catch(e){}
  return L.length?`<h4 class="hm-h">⚠ आज ध्यान दें</h4><div class="smn-rozr">${L.join("")}</div>`:""}
const srow=m=>`<button type="button" class="hm-r" data-hmset="${H(m.key)}"><i>${m.i}</i><span><b>${H(m.n)}</b><small>${H(m.d)}</small></span><u>›</u></button>`;
function homeBody(){let A=SMN.acts();const q=norm(HV.q);
  if(q){const L=A.filter(a=>norm(a.t+" "+a.d+" "+(a.kw||"")+" "+SMN.kidsOf(a).map(c=>c.t+" "+(c.kw||"")).join(" ")).includes(q)),M=own()?setSearch(q):[];
    return (L.length?`<div class="hm-grid">${L.map(tile).join("")}</div>`:"")+(M.length?`<h4 class="hm-h">⚙️ सेटिंग में</h4><div class="hm-list">${M.map(srow).join("")}</div>`:"")||`<p class="hm-none">"${H(HV.q)}" नहीं मिला — दूसरे शब्द से खोजें (जैसे: लेबल, उधार, प्रिंटर)</p>`}
  const HID=SMN.hidKeys();A=A.filter(a=>!HID.has(a.k));/* 13-12: छिपे काम सिर्फ़ खोज में · 14-12: मिले बटन के अंदर वाले भी */
  const U=LS.get("smn_use",{}),top=A.filter(a=>U[a.k]>=2).sort((a,b)=>U[b.k]-U[a.k]).slice(0,4);
  const grp=([g,t])=>{const L=A.filter(a=>gOf(a)===g).sort((x,y)=>(x.last?1:0)-(y.last?1:0));if(!L.length)return "";const G=`<div class="hm-grid">${L.map(tile).join("")}</div>`;
    return g==="aur"?`<details class="hm-aur"><summary class="hm-h">${t} (${L.length})</summary>${G}</details>`:`<h4 class="hm-h">${t}</h4>${G}`};
  const hubR=own()&&A.some(a=>a.k==="hub")?`<button type="button" class="smn-hub" data-hmgo="hub"><i>🏛️</i><span><b>मालिक का केंद्र</b><small>आज · गल्ला · स्टॉक · गड़बड़ · मँगाना · रैक</small></span><u>›</u></button>`:"";
  return kkgCard()+hubR+attnRow()+rozRow()+(top.length>=2?`<h4 class="hm-h">⭐ आप ज़्यादा यही करते हैं</h4><div class="hm-grid">${top.map(tile).join("")}</div>`:"")+
    GRP.map(grp).join("")}
/* 🧹 14-12: मिले बटन की छोटी चुनाव-शीट — हर पुरानी स्क्रीन एक टैप पर (कुछ हटाया नहीं) */
SMN.pick=function(a){const sh=document.getElementById("sheet");if(!sh||!a)return false;const L=SMN.kidsOf(a);
  sh.innerHTML=`<div class="scrim" data-close><div class="sheet px smn-pk" role="dialog" aria-label="${H(a.t)}"><div class="grab"></div>
    <div class="sh-head"><div><h3>${a.i} ${H(a.t)}</h3><span class="note">एक जगह सब — जो खोलना है उसे दबाएँ</span></div><button class="x" data-close aria-label="बंद करें">✕</button></div>
    <div class="hm-list">${L.map(c=>`<button type="button" class="hm-r" data-smnpk="${H(c.k)}"><i>${c.i}</i><span><b>${H(c.t)}</b><small>${H(c.d)}</small></span><u>›</u></button>`).join("")}</div></div></div>`;
  sh.onclick=e=>{const b=e.target.closest("[data-smnpk]");if(b){const k=b.dataset.smnpk;if(typeof closeSheet==="function")closeSheet();SMN.go(k);return}
    if(e.target.classList.contains("scrim")||e.target.closest(".x")){if(typeof closeSheet==="function")closeSheet()}};
  return true};
/* 📍 क्या कहाँ गया (14-12, विक्रम जी: "साथियों के लिए छोटा कार्ड, पहली बार खुलने पर एक बार") — ☰ खुलते ही सबसे ऊपर, इस फोन पर इस आदमी को एक बार;
   बाद में ☰ की खोज "क्या कहाँ गया" से। बिलिंग पर कुछ नहीं ढकता। सिर्फ़ वही लाइनें जो इस आदमी के ☰ में हैं (साथी को मालिक वाली नहीं)। */
SMN.KKG=[["📦 स्टॉक · 📦 इन्वेंट्री-केंद्र","📦 स्टॉक","xstk"],["📍 रैक बदलें · 🗄️ रैक देखें · 🧠 जमावट के सुझाव","📍 रैक","xrack"],
  ["🏭 कंपनी / माँग-थैला","🛒 मँगाना","xbuy"],["🔐 तम्बाकू गिनती · 📊 तिजोरी का हिसाब","🔐 तम्बाकू-तिजोरी","xtz"],
  ["🏷️ लेबल छापें · 🔖 बारकोड पहरा · 🍬 मिठाई टैग","🏷️ लेबल और बारकोड","xlbl"],["💲 भाव जाँच · 🛠️ सुधार-सूची","🛠️ सुधार","xfix"],
  ["📱 फोन की सेहत · 🔄 ऐप की जाँच · 🔥 Firebase · 📷 स्कैन","🔧 फ़ोन और ऐप","xapp"],["🕵️ ऑडिटर की नज़र · 📊 आज की रिपोर्ट","🏛️ मालिक का केंद्र (नीचे की चिप)","hub"],
  ["📊 चार्ट-घर","📈 रिपोर्ट और चार्ट","xrep"],["🧭 लोकेशन","☰ और (सबसे नीचे)","route"],
  ["🔍 खरीद-जाँच","⚙️ सेटिंग → 🗃️ पुराना तरीका","set"],["🤖 Claude के लिए बिल-डेटा फ़ाइल","📈 रिपोर्ट → 🗃️ पुराना तरीका","report"]];
const kkgKey=()=>"smn_kkg14_"+((typeof S!=="undefined"&&S.uid)||"x");
SMN.kkgRows=function(){const K=new Set(SMN.acts().map(a=>a.k));return SMN.KKG.filter(r=>K.has(r[2]))};
const kkgList=()=>SMN.kkgRows().map(([o,nw,k])=>`<button type="button" class="kk-r" data-hmgo="${k}"><span>${H(o)}</span><b>→ ${H(nw)}</b></button>`).join("");
function kkgCard(){if(LS.get(kkgKey(),0))return "";const L=kkgList();if(!L)return "";HV.kkg=1;
  return `<section class="smn-kkg" aria-label="क्या कहाँ गया"><div class="kk-h"><b>📍 क्या कहाँ गया</b><button type="button" class="kk-ok" data-kkgok>✓ समझ गया</button></div>
    <p class="kk-n">कुछ हटाया नहीं — मिलते-जुलते बटन एक में मिलाए हैं। पुराना नाम ऊपर खोज में लिखें, वहीं मिलेगा।</p><div class="kk-l">${L}</div></section>`}
SMN.kkgSeen=()=>!!LS.get(kkgKey(),0);
SMN.kkg=function(){const sh=document.getElementById("sheet");if(!sh)return false;
  sh.innerHTML=`<div class="scrim" data-close><div class="sheet px smn-pk" role="dialog" aria-label="क्या कहाँ गया"><div class="grab"></div>
    <div class="sh-head"><div><h3>📍 क्या कहाँ गया</h3><span class="note">14-12 की सफ़ाई — कुछ हटाया नहीं, बटन मिलाए</span></div><button class="x" data-close aria-label="बंद करें">✕</button></div>
    <div class="kk-l">${kkgList()||`<p class="note">आपके ☰ में कुछ नहीं बदला</p>`}</div></div></div>`;
  sh.onclick=e=>{const b=e.target.closest("[data-hmgo]");if(b){const k=b.dataset.hmgo;if(typeof closeSheet==="function")closeSheet();SMN.go(k);return}
    if(e.target.classList.contains("scrim")||e.target.closest(".x")){if(typeof closeSheet==="function")closeSheet()}};
  return true};
function homeDraw(){let h=$("#smnHome");
  if(!h){h=document.createElement("div");h.id="smnHome";h.setAttribute("role","dialog");h.setAttribute("aria-label","सब काम");
    h.innerHTML=`<div class="hm-bar"><div class="hm-b1"><button type="button" class="hm-back" data-hmclose aria-label="बंद">‹</button><div class="hm-ttl"><b>🏠 सब काम</b><span>जो करना है, यहीं से — एक टैप</span></div></div>
      <label class="hm-search"><span aria-hidden="true">🔍</span><input id="hmQ" placeholder="क्या करना है? (जैसे: लेबल, उधार, प्रिंटर)" autocomplete="off" enterkeyhint="search" aria-label="काम खोजें"></label></div><div class="hm-main" id="hmMain"></div>`;
    document.body.appendChild(h);
    h.addEventListener("input",e=>{if(e.target.id==="hmQ"){HV.q=e.target.value;$("#hmMain").innerHTML=homeBody()}});
    h.addEventListener("click",e=>{let b;if(e.target.closest("[data-hmclose]")){SMN.closeHome();return}
      if(e.target.closest("[data-kkgok]")){LS.set(kkgKey(),Date.now());HV.kkg=0;const c=h.querySelector(".smn-kkg");if(c)c.remove();return}
      if((b=e.target.closest("[data-hmroz]"))){rozRun(b.dataset.hmroz);return}
      if((b=e.target.closest("[data-hmgo]"))){SMN.go(b.dataset.hmgo);return}
      if((b=e.target.closest("[data-hmset]"))){SMN.closeHome();SMN.openSet(b.dataset.hmset)}})}
  $("#hmMain").innerHTML=homeBody();document.documentElement.classList.add("smnon")}
SMN.home=function(){HV.open=true;HV.q="";if(own()&&!$("#p-set [data-smn]")){try{if(typeof renderSettings==="function")renderSettings()}catch(e){}}homeDraw();const q=$("#hmQ");if(q)q.value="";$("#hmMain").scrollTop=0};
SMN.closeHome=function(){HV.open=false;if(HV.kkg){LS.set(kkgKey(),Date.now());HV.kkg=0}/* 📍 एक बार दिखा = हो गया */const h=$("#smnHome");if(h)h.remove();document.documentElement.classList.remove("smnon")};
SMN.isHome=()=>HV.open&&!!$("#smnHome");
function addBtn(){const lg=$("#lgBtn");if(!lg||$("#smnBtn"))return;const b=document.createElement("button");b.id="smnBtn";b.type="button";b.className="smn-btn";b.setAttribute("aria-label","सब काम — मेन्यू");b.innerHTML="☰";lg.insertAdjacentElement("afterend",b);b.addEventListener("click",()=>SMN.home())}

/* ================= ② ⚙️ सेटिंग = साफ़ मेन्यू ================= */
const SG=[["saman","📦 सामान और भाव"],["dukan","🏪 दुकान"],["chhap","🖨️ छपाई और डिज़ाइन"],["system","🔧 ऐप और डेटा"],["aur","➕ और"],["old","🗃️ पुराना तरीका (कम इस्तेमाल)"]];/* 14-12 सफ़ाई 11-12 */
const MAP=[
 {key:"items",t:/^सामान और भाव/,i:"💰",n:"सामान और भाव",d:"भाव बदलें · सामान खोजें · बंद/चालू करें",g:"saman",kw:"rate price bhav item"},
 {key:"new",i:"➕",n:"नया सामान जोड़ें",d:"नाम, भाव, बारकोड, रैक — हाथ से",g:"saman",kw:"new item add"},
 {key:"photo",id:/^sphCard$/,i:"📸",n:"सामान की फोटो",d:"📸 फोटो-घर · असली फोटो जोड़ें · बाकी फोटो देखें",g:"saman",kw:"photo image फोटो घर foto ghar"},
 {key:"sbc",id:/^sbcCard$/,i:"🔖",n:"बारकोड पहरा",d:"बिना बारकोड वाले सामान · छपे / लगे",g:"saman",kw:"barcode"},
 {key:"pchk",id:/^spcSet$/,i:"💲",n:"भाव जाँच",d:"छूट की सीमा % — इससे ज़्यादा पर साथी को दोबारा दबाना",g:"saman",kw:"bhav jaanch discount limit pcmax mrp"},
 {key:"rack",id:/^srkCard$/,i:"📍",n:"रैक और खाने",d:"रैक का नक्शा · खाने के स्टिकर · रैक बदलें",g:"saman",kw:"rack khana sticker"},
 {key:"plog",t:/रेट बदलने का रिकॉर्ड/,i:"📝",n:"भाव बदलने का रिकॉर्ड",d:"किसने, कब, कौन-सा भाव बदला",g:"saman",kw:"price log"},
 {key:"shop",i:"🏪",n:"दुकान की जानकारी",d:"WhatsApp व ऑर्डर नंबर · UPI · संस्थाएँ",g:"dukan",kw:"upi whatsapp number sanstha"},
 {key:"staff",t:/कर्मचारी|साथी/,i:"👥",n:"साथी और PIN",d:"नया साथी जोड़ें · PIN बदलें · बंद करें",g:"dukan",kw:"staff login pin karmchari"},
 {key:"online",id:/^sonSet$/,i:"🛵",n:"ऑनलाइन दुकान",d:"घर बैठे ऑर्डर · QR कार्ड · डिलीवरी शुल्क",g:"dukan",kw:"online order delivery qr"},
 {key:"printer",t:/^\S*\s*ब्लूटूथ प्रिंटर/,i:"🖨️",n:"बिल का प्रिंटर",d:"ब्लूटूथ प्रिंटर चुनें",g:"chhap",kw:"printer bluetooth"},
 {key:"rc",id:/^(rcDesign|slimDesign)$/,i:"🧾",n:"बिल का डिज़ाइन",d:"बड़ा बिल · 2 इंच पर्ची · चालान · 🎟️ टोकन",g:"chhap",kw:"bill design receipt theme 2 inch slim challan token kot टोकन चालान पर्ची"},
 {key:"lblp",t:/लेबल प्रिंटर/,i:"🖨️",n:"लेबल का प्रिंटर",d:"बारकोड लेबल वाला प्रिंटर",g:"chhap",kw:"label printer"},
 {key:"sl",id:/^slDesign$/,i:"🎨",n:"लेबल का डिज़ाइन",d:"लेबल का आकार · नमूना · क्या छपे",g:"chhap",kw:"label design size"},
 {key:"upd",t:/ऐप अपडेट/,i:"🔄",n:"ऐप अपडेट",d:"नया संस्करण लें",g:"system",kw:"update version"},
 {key:"bk",t:/बैकअप/,i:"💾",n:"बैकअप",d:"डेटा सुरक्षित है या नहीं",g:"system",kw:"backup drive"},
 {key:"skj",id:/^skjCard$/,i:"🔍",n:"खरीद-जाँच (पुराना तरीका)",d:"पुरानी खरीद-बही से मिलान · दुकान का डेटा — पक्का ख़रीद-हिसाब अब निजी हिसाब-रिपो में",g:"old",kw:"kharid jaanch purchase check khareed bahi dukan data shop code purana"},/* 14-12 सफ़ाई 11-12: ☰/सेटिंग की मुख्य सूची से नीचे "पुराना तरीका" में — कोड/डेटा वैसा ही */
 {key:"ai",t:/Google AI|Gemini/,i:"🤖",n:"Google AI की चाबी",d:"फोटो से सामान पहचानने के लिए",g:"system",kw:"ai gemini key"},
 {key:"old",t:/पुराने ऐप/,i:"🗃️",n:"पुराने ऐप का डेटा",d:"पुराने ऐप से सामान-भाव लाएँ",g:"system",kw:"old data import"},
 {key:"zero",id:/^skjZero$/,i:"🧹",n:"स्टॉक शून्य करें",d:"⚠ सोच-समझकर — गिनती नए सिरे से",g:"system",kw:"zero reset stock"}
];
const SV={cur:"",q:"",secs:[]};let busy=false;
const headOf=el=>el.matches("h3")?el:el.querySelector(":scope > h3, :scope > summary");
function metaFor(el){const id=el.id||"",h=headOf(el),txt=h?h.textContent.replace(/\s+/g," ").trim():"";
  for(const m of MAP){if((m.id&&m.id.test(id))||(m.t&&m.t.test(txt)))return m}
  if(!txt)return null;const e=txt.match(/^(\p{Extended_Pictographic}\uFE0F?)\s*/u);
  return {key:"x-"+(id||txt.slice(0,18)),i:e?e[1]:"•",n:txt.slice(e?e[0].length:0).split(/[(—]/)[0].trim().slice(0,28)||txt.slice(0,28),d:"",g:"aur",kw:""}}
const byKey=k=>MAP.find(m=>m.key===k);
function classify(P){const secs=new Map();let cur=byKey("shop");
  [...P.children].forEach(el=>{if(el.classList.contains("smn")||el.classList.contains("smn-bar"))return;
    if(el.classList.contains("snav")){el.dataset.smn="_nav";return}
    let m=null;
    if(el.matches(".card2,details"))m=metaFor(el)||cur;
    else if(el.matches("h3")){m=metaFor(el)||cur;cur=m}
    else if(el.querySelector&&el.querySelector("#ni-name"))m=byKey("new");
    else m=cur;
    el.dataset.smn=m.key;if(!secs.has(m.key))secs.set(m.key,{...m,els:[]});secs.get(m.key).els.push(el)});
  const ord=k=>{const i=MAP.findIndex(m=>m.key===k);return i<0?999:i};
  return [...secs.values()].sort((x,y)=>ord(x.key)-ord(y.key))}
const badge=m=>{try{if(m.key==="items")return (S.items||[]).filter(i=>i.active!==false&&!i.virtual).length+" सामान";
  if(m.key==="upd"&&window.SE&&SE.ver)return String(SE.ver).slice(0,13)}catch(e){}return ""};
function setSearch(q){q=norm(q);if(!q)return [];const hit=[];
  SV.secs.forEach(m=>{const a=norm(m.n+" "+m.d+" "+(m.kw||""));if(a.includes(q)){hit.push({...m,w:2});return}
    const txt=norm(m.els.map(e=>e.textContent).join(" "));const p=txt.indexOf(q);if(p>=0)hit.push({...m,w:1,d:"…"+txt.slice(Math.max(0,p-18),p+q.length+26)+"…"})});
  return hit.sort((a,b)=>b.w-a.w)}
function menuHTML(){const q=norm(SV.q);const row=m=>{const b=badge(m);return `<button type="button" class="smn-row" data-smnopen="${H(m.key)}"><i>${m.i}</i><span><b>${H(m.n)}</b>${m.d?`<small>${H(m.d)}</small>`:""}</span>${b?`<em>${H(b)}</em>`:""}<u>›</u></button>`};
  let body;
  if(q){const L=setSearch(q);body=L.length?`<div class="smn-grp">${L.map(row).join("")}</div>`:`<p class="smn-none">"${H(SV.q)}" नहीं मिला</p>`}
  else body=SG.map(([g,t])=>{const L=SV.secs.filter(m=>m.g===g);return L.length?`<h3 class="smn-gh${g==="old"?" smn-old":""}">${t}</h3><div class="smn-grp">${L.map(row).join("")}</div>`:""}).join("");
  return `<div class="smn-top"><h2>⚙️ सेटिंग</h2><p>जो बदलना है उस पर टैप करें — सिर्फ़ वही खुलेगा</p></div>
    <label class="smn-search"><span aria-hidden="true">🔍</span><input id="smnQ" placeholder="सेटिंग खोजें (जैसे: प्रिंटर, PIN, बैकअप)" value="${H(SV.q)}" autocomplete="off" enterkeyhint="search" aria-label="सेटिंग खोजें"></label>
    <div id="smnBody">${body}</div>`}
function apply(){const P=$("#p-set");if(!P||busy)return;if(flat()){P.classList.remove("smn-on");setTimeout(()=>{try{if(window.SE&&SE.lazyRun)SE.lazyRun()}catch(e){}},0);return}
  busy=true;try{
    SV.secs=classify(P);if(SV.cur&&!SV.secs.some(m=>m.key===SV.cur))SV.cur="";
    P.classList.add("smn-on");try{if(typeof camLayout==="function")camLayout()}catch(e){}
    let menu=P.querySelector(":scope > .smn"),bar=P.querySelector(":scope > .smn-bar");
    if(SV.cur){if(menu)menu.remove();const m=SV.secs.find(x=>x.key===SV.cur);
      const html=`<button type="button" data-smnback aria-label="सेटिंग की सूची पर वापस">‹ सेटिंग</button><b>${m.i} ${H(m.n)}</b>`;
      if(!bar){bar=document.createElement("div");bar.className="smn-bar";P.insertAdjacentElement("afterbegin",bar)}
      if(bar.dataset.k!==m.key){bar.innerHTML=html;bar.dataset.k=m.key}}
    else{if(bar)bar.remove();const a=document.activeElement,typing=a&&a.id==="smnQ";
      if(!menu){menu=document.createElement("div");menu.className="smn";P.insertAdjacentElement("afterbegin",menu);menu.innerHTML=menuHTML()}
      else if(typing){const b=menu.querySelector("#smnBody");if(b){const t=document.createElement("div");t.innerHTML=menuHTML();b.innerHTML=t.querySelector("#smnBody").innerHTML}}
      else menu.innerHTML=menuHTML()}
    [...P.children].forEach(el=>{const k=el.dataset.smn;if(!k)return;el.classList.toggle("smn-h",k==="_nav"||k!==SV.cur)});
  }finally{busy=false}
  setTimeout(()=>{try{if(window.SE&&SE.lazyRun)SE.lazyRun()}catch(e){}},0)}
SMN.apply=apply;
SMN.openSet=function(key){if(!own())return false;if(S.tab!=="set"){S.tab="set";showTab()}
  if(flat()){const e=document.getElementById(key)||$('#p-set [data-smn="'+key+'"]');if(e&&e.scrollIntoView)e.scrollIntoView({block:"start"});return true}
  apply();let m=SV.secs.find(x=>x.key===key);if(!m){const e=document.getElementById(key);if(e&&e.dataset.smn)m=SV.secs.find(x=>x.key===e.dataset.smn)}
  if(!m)return false;SV.cur=m.key;SV.q="";apply();window.scrollTo(0,0);return true};
SMN.backSet=function(){SV.cur="";apply();window.scrollTo(0,0)};
SMN.setState=()=>({cur:SV.cur,keys:SV.secs.map(m=>m.key)});
function watch(){const P=$("#p-set");if(!P||P._smn)return;P._smn=1;
  new MutationObserver(()=>{if(!busy)apply()}).observe(P,{childList:true});
  /* सेटिंग से बाहर गए (किसी भी रास्ते से) → अगली बार मेन्यू से शुरू */
  new MutationObserver(()=>{if(P.hidden&&(SV.cur||SV.q)&&!SV._hold){SV.cur="";SV.q="";apply()}}).observe(P,{attributes:true,attributeFilter:["hidden"]});
  P.addEventListener("input",e=>{if(e.target.id==="smnQ"){SV.q=e.target.value;apply()}});
  P.addEventListener("click",e=>{let b;if((b=e.target.closest("[data-smnopen]"))){SMN.openSet(b.dataset.smnopen);return}
    if(e.target.closest("[data-smnback]"))SMN.backSet()});
  apply()}

/* ================= ③ ◁ वापस-बटन ================= */
SMN.back=function(){try{
  if(SMN.isHome()){SMN.closeHome();return "home"}
  if(window.SRX&&SRX.isOpen&&SRX.isOpen()){const b=$("#srxSheet [data-rxback]");if(b)b.click();else SRX.close();return "srx"}
  const bx=$("#shbox");if(bx&&!bx.hidden&&bx.innerHTML){bx.hidden=true;bx.innerHTML="";return "box"}
  const sh=$("#sheet");if(sh&&sh.innerHTML.trim()){if(typeof closeSheet==="function")closeSheet();return "sheet"}
  if(document.documentElement.classList.contains("camon")&&typeof camOff==="function"){camOff(true);return "cam"}
  if(typeof S!=="undefined"&&S.tab==="set"&&SV.cur&&!flat()){SMN.backSet();return "set"}
  if(typeof S!=="undefined"&&S.tab!=="bill"&&tabsNow().includes("bill")){S.tab="bill";showTab();return "tab"}
}catch(e){}return ""};
function hookBack(){try{const A=window.Capacitor&&Capacitor.Plugins&&Capacitor.Plugins.App;if(!A||!A.addListener||SMN._bk)return;SMN._bk=1;
  A.addListener("backButton",()=>{if(!SMN.back()){try{(A.minimizeApp||A.exitApp).call(A)}catch(e){}}})}catch(e){}}

function boot(){addBtn();watch();hookBack()}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot);else boot();
setTimeout(boot,1200);

const css=document.createElement("style");css.textContent=`
.smn-btn{flex:none;width:34px;height:34px;border-radius:11px;border:0;background:rgba(255,255,255,.16);color:#fff;font-size:19px;line-height:1;display:grid;place-items:center;box-shadow:inset 0 0 0 1px rgba(255,255,255,.22)}
.smn-btn:active{transform:scale(.94)}
/* 🏠 सब काम */
html.smnon{overflow:hidden}
#smnHome{position:fixed;inset:0;z-index:58;background:var(--bg,#f2f2f7);color:var(--ink);display:flex;flex-direction:column;font-size:15px;animation:hmin .18s ease}
@keyframes hmin{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
.hm-bar{background:var(--hdr,linear-gradient(135deg,#0d1a33,#1b3566));color:#fff;padding:calc(env(safe-area-inset-top,0px) + 8px) 12px 12px;box-shadow:0 6px 20px rgba(8,16,40,.25);flex:none}
.hm-b1{display:flex;align-items:center;gap:10px}.hm-back{border:0;background:rgba(255,255,255,.14);color:#fff;width:40px;height:40px;border-radius:12px;font-size:26px;line-height:1;flex:none}
.hm-ttl b{display:block;font-size:19px;letter-spacing:-.01em}.hm-ttl span{display:block;font-size:12.5px;opacity:.75}
.hm-search,.smn-search{display:flex;align-items:center;gap:8px;background:var(--surface,#fff);border-radius:14px;padding:2px 12px;margin-top:10px;border:1.5px solid transparent}
.hm-search input,.smn-search input{flex:1;min-width:0;border:0;outline:0;background:transparent;font-size:16px;padding:11px 0;color:var(--ink)}
.smn-search{box-shadow:var(--shadow);margin:0 0 6px}.smn-search:focus-within,.hm-search:focus-within{border-color:var(--accent,#ef5a0a)}
.hm-main{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch;padding:4px 14px calc(28px + env(safe-area-inset-bottom,0px))}
@media (min-width:900px){.hm-main{padding-inline:max(14px,calc(50vw - 380px))}}
.hm-h{margin:18px 2px 8px;font-size:14.5px;font-weight:900;letter-spacing:-.01em;color:var(--ink)}
.hm-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.hm-t{display:flex;gap:10px;align-items:center;text-align:left;border:0;background:var(--surface,#fff);color:var(--ink);border-radius:18px;padding:12px 10px;box-shadow:var(--shadow);min-width:0;min-height:68px}
.hm-t:active,.hm-r:active,.smn-row:active{transform:scale(.98);background:var(--surface2,#f2f2f5)}
.hm-t i,.hm-r i,.smn-row i{font-style:normal;flex:none;width:42px;height:42px;border-radius:13px;background:var(--accent-bg,#fff1e6);display:grid;place-items:center;font-size:22px}
.hm-t span,.hm-r span,.smn-row span{flex:1;min-width:0}.hm-t b,.hm-r b,.smn-row b{display:block;font-size:15px;line-height:1.25}
.hm-t small,.hm-r small,.smn-row small{display:block;font-size:12px;color:var(--muted);line-height:1.3;margin-top:2px}
.smn-rozr{display:flex;flex-wrap:wrap;gap:8px}
.smn-roz{display:inline-flex;align-items:center;gap:6px;min-height:40px;padding:6px 12px;border:0;border-radius:12px;background:var(--surface,#fff);color:var(--ink);font-size:14px;font-weight:800;box-shadow:var(--shadow)}
.smn-hub{display:flex;align-items:center;gap:12px;width:100%;margin:12px 0 2px;padding:12px 14px;border:0;border-radius:16px;background:var(--hdr,linear-gradient(135deg,#0d1a33,#1b3566));color:#fff;text-align:left;box-shadow:var(--shadow)}
.smn-hub i{font-style:normal;font-size:26px}.smn-hub span{flex:1;min-width:0}.smn-hub b{display:block;font-size:16px}.smn-hub small{display:block;font-size:12px;opacity:.8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.smn-hub u{text-decoration:none;font-size:22px;opacity:.7}
.sheet.hub{padding-top:6px}.hub-g{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:6px}
.hub-t{display:flex;flex-direction:column;align-items:flex-start;gap:1px;min-width:0;padding:10px 12px;border:0;border-radius:14px;background:var(--surface,#fff);color:var(--ink);text-align:left;box-shadow:inset 0 0 0 1.5px var(--line,#e5e7eb)}
.hub-t i{font-style:normal;font-size:18px}.hub-t b{font-size:19px;line-height:1.2;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.hub-t span{font-weight:800;font-size:13px}.hub-t small{font-size:11.5px;opacity:.7;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.hub-t.ok{box-shadow:inset 0 0 0 2px #16a34a}.hub-t.warn{box-shadow:inset 0 0 0 2px #f59e0b}.hub-t.bad{box-shadow:inset 0 0 0 2px var(--red,#dc2626)}
.hub-c{height:200px;width:100%}.hub-l{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0 4px}
.smn-attn{box-shadow:inset 0 0 0 2px var(--red,#dc2626),var(--shadow)}
.smn-roz i{font-style:normal;font-size:18px;line-height:1}.smn-roz:active{transform:scale(.97);background:var(--surface2,#f2f2f5)}
.hm-aur summary{cursor:pointer;list-style:none;min-height:38px;display:flex;align-items:center}.hm-aur summary::-webkit-details-marker{display:none}
.hm-aur summary::after{content:"›";margin-left:auto;color:var(--muted);font-size:20px;transition:transform .15s}.hm-aur[open] summary::after{transform:rotate(90deg)}
.hm-list{display:grid;gap:8px}.hm-r{display:flex;gap:12px;align-items:center;text-align:left;border:0;background:var(--surface,#fff);color:var(--ink);border-radius:16px;padding:10px 12px;box-shadow:var(--shadow);width:100%}
.hm-r u,.smn-row u{text-decoration:none;color:var(--muted);font-size:22px;flex:none}.hm-none,.smn-none{text-align:center;color:var(--muted);margin:28px 10px;line-height:1.5}
/* ⚙️ सेटिंग मेन्यू */
#p-set.smn-on>.smn-h{display:none!important}
.smn-top h2{margin:2px 2px 0;font-size:22px;letter-spacing:-.02em}.smn-top p{margin:2px 2px 10px;color:var(--muted);font-size:13px}
.smn-gh{margin:16px 4px 7px!important;font-size:13.5px;font-weight:900;color:var(--muted);letter-spacing:.01em}
.smn-grp{background:var(--surface,#fff);border-radius:18px;box-shadow:var(--shadow);overflow:hidden}
.smn-row{display:flex;gap:12px;align-items:center;text-align:left;width:100%;border:0;background:transparent;color:var(--ink);padding:10px 12px;border-bottom:1px solid var(--line);min-height:62px}
.smn-row:last-child{border-bottom:0}.smn-row i{width:40px;height:40px;font-size:20px}
.smn-row em{font-style:normal;flex:none;font-size:12px;font-weight:800;color:var(--muted);background:var(--surface2,#f2f2f5);border-radius:99px;padding:3px 9px}
.smn-bar{position:sticky;top:calc(var(--hdh,96px) + 4px);z-index:6;display:flex;align-items:center;gap:10px;margin:-4px -4px 10px;padding:8px 6px;background:color-mix(in srgb,var(--bg,#f2f2f7) 94%,transparent);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border-radius:14px;box-shadow:0 6px 14px -8px rgba(0,0,0,.25)}
.smn-bar button{border:0;background:var(--surface,#fff);color:var(--accent,#ef5a0a);font-weight:900;font-size:15px;border-radius:11px;padding:8px 12px;box-shadow:var(--shadow);flex:none}
.smn-bar b{font-size:16px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
/* 🧹 14-12 सफ़ाई: मिले बटन की चुनाव-शीट + 📍 क्या कहाँ गया */
.sheet.smn-pk .hm-list{margin-top:6px}.sheet.smn-pk .hm-r{min-height:60px;box-shadow:inset 0 0 0 1.5px var(--line,#e3e5f0)}
.smn-kkg{margin:12px 0 4px;padding:10px 12px;border-radius:16px;background:var(--sky-bg,#e6f0fd);color:var(--ink);box-shadow:inset 0 0 0 1.5px var(--line,#e3e5f0)}
.smn-kkg .kk-h{display:flex;align-items:center;gap:8px}.smn-kkg .kk-h b{flex:1;font-size:15.5px}
.smn-kkg .kk-ok{flex:none;min-height:40px;padding:6px 12px;border:0;border-radius:12px;background:var(--sky,#0064d2);color:var(--surface,#fff);font-weight:800;font-size:14px}
.smn-kkg .kk-n{margin:4px 0 8px;font-size:12.5px;color:var(--muted);line-height:1.4}
.kk-l{display:grid;gap:6px}.kk-r{display:flex;flex-direction:column;align-items:flex-start;gap:1px;width:100%;min-height:44px;padding:7px 10px;border:0;border-radius:12px;background:var(--surface,#fff);color:var(--ink);text-align:left;font:inherit}
.kk-r span{font-size:12.5px;color:var(--muted);line-height:1.3}.kk-r b{font-size:14px;line-height:1.3}.kk-r:active{transform:scale(.98)}
.smn-gh.smn-old{opacity:.85}
@media (prefers-reduced-motion:reduce){#smnHome{animation:none}}`;
document.head.appendChild(css);
})();
