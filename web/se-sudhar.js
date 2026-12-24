/* 🛠️ SUD — सुधार (177 MH, 02-12-2026, विक्रम जी) · पूरा नियम: docs/सुधार-और-रैक-जाँच-प्रॉम्प्ट-02-12.txt
   "औज़ार में सुधार — जहाँ-जहाँ कमी है (MRP नहीं, बिक्री भाव नहीं, खरीद भाव नहीं, फोटो नहीं/धुंधली, रैक नहीं, बारकोड नहीं…) फ़िल्टर से छँटे;
    साथी जब फ्री हो वहीं ठीक करे → उसी पल ऐप + ऑनलाइन में लगे, सूची से हटे, विक्रम जी की रिपोर्ट में 'यह सुधार हुआ'।"
   • सीधे items/<id> में (मालिक हमेशा; साथी नए नियम चिपकने के बाद) — नियम न हो तो days/<d>/meta/fixq में कतार, मालिक का फोन अपने-आप लगाता है।
   • हर सुधार days/<d>/meta/fixlog.log (arrayUnion) → रिपोर्ट "🛠️ आज के सुधार" + Claude का दिन-पैक।
   • फोटो: SPH.compress (≤20 KB) → मालिक photos/<id>; साथी: नियम हो तो वहीं, वरना meta/fixph_<id> → मालिक का फोन लगाता है। */
(function(){
"use strict";
if(window.SUD)return;
const SUD=window.SUD={f:"all",q:"",open:false,log:[],logT:0};
const H=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const num=v=>{const n=parseFloat(String(v??"").replace(",","."));return isFinite(n)?n:0};
const who=()=>typeof biller==="function"?biller():"",NM=it=>SE&&SE.capNm?SE.capNm(it.short||it.name):(it.short||it.name);
const mc=it=>typeof mcat==="function"?mcat(it):it.cat;
const tob=it=>typeof isTob==="function"&&isTob(it);
const base=()=>(S.items||[]).filter(i=>i.active!==false&&!i.virtual&&!i.sx&&i.id!=="xyz");
const packed=it=>(it.unit==="pc"||it.unit==="pk")&&!["fast","mithai","mela","sabzi"].includes(mc(it));
const cost=it=>{try{return window.SF&&SF.costOf?num(SF.costOf(it)):num(it.cost)}catch(e){return num(it.cost)}};
/* ---------- कमियों के फ़िल्टर (नया फ़िल्टर = एक पंक्ति) ---------- */
SUD.FL=[
 {k:"sale",t:"💰 बिक्री भाव नहीं",fx:"num",f:"sale",test:it=>!(num(it.sale)>0)},
 {k:"mrp",t:"🏷️ MRP नहीं",fx:"num",f:"mrp",test:it=>packed(it)&&!(num(it.mrp)>0)},
 {k:"cost",t:"🛒 खरीद भाव नहीं",fx:"num",f:"cost",test:it=>!(cost(it)>0)},
 {k:"photo",t:"📸 फोटो नहीं",fx:"photo",test:it=>!(window.SPH&&SPH.has?SPH.has(it):it.photo)&&!tob(it)},
 {k:"blur",t:"🌫️ धुंधली / खराब फोटो",fx:"photo",test:it=>!!(window.SPH&&SPH.isBad&&SPH.isBad(it))},
 {k:"rack",t:"📍 रैक नहीं",fx:"rack",f:"rack",test:it=>!String(it.rack||"").trim()&&!["fast","mela"].includes(mc(it))},
 {k:"bc",t:"🔖 बारकोड नहीं (लेबल छापें)",fx:"label",test:it=>!!(window.SBC&&SBC.need&&SBC.need(it))},
 {k:"hi",t:"✍️ हिंदी नाम नहीं",fx:"text",f:"hi",test:it=>!String(it.hi||"").trim()&&!tob(it)},
 {k:"overmrp",t:"⚠ भाव MRP से ज़्यादा",fx:"num",f:"sale",test:it=>num(it.mrp)>0&&num(it.sale)>num(it.mrp)},
 {k:"loss",t:"📉 बिक्री भाव खरीद से कम",fx:"num",f:"sale",own:1,test:it=>num(it.sale)>0&&cost(it)>0&&num(it.sale)<cost(it)},
 {k:"pend",t:"⏳ मंज़ूरी बाकी (साथी ने जोड़ा)",fx:"ok",own:1,test:it=>!!it.pending},
 {k:"cat",t:"🗂️ श्रेणी / उप-श्रेणी ठीक नहीं",fx:"cat",own:1,test:it=>!!SUD.catProp(it)},
 /* 🆔 14-12 (विक्रम जी, पक्की पहचान): एक बारकोड दो चालू सामान पर = स्कैन पर गलत सामान — सही बारकोड यहीं लिखें */
 {k:"dupbc",t:"👯 एक बारकोड दो सामान पर",fx:"text",f:"barcode",test:it=>SUD.dupBc(it).length>0}
];
SUD._bcm=null;SUD._bck="";
SUD.bcMap=function(){/* ⚡ 24-12: 900 सामान की एक गिनती में नक्शा 900 बार बनता था (सस्ते फ़ोन पर 430 ms, हर 45 से.) — अब 60 ms में एक बार */const _n=performance.now();if(SUD._bcm&&SUD._bci===S.items&&_n-SUD._bct<60)return SUD._bcm;SUD._bct=_n;SUD._bci=S.items;
  const L=base(),k=L.length+"|"+L.map(i=>i.barcode||"").join(",").length;if(SUD._bcm&&SUD._bck===k)return SUD._bcm;
  const m={};for(const i of L)for(const c of String(i.barcode||"").split(",").map(x=>x.trim()).filter(x=>x.length>=6))(m[c]=m[c]||[]).push(i.id);
  SUD._bck=k;return SUD._bcm=m};
SUD.dupBc=function(it){const m=SUD.bcMap();return String(it.barcode||"").split(",").map(x=>x.trim()).filter(c=>c.length>=6&&(m[c]||[]).some(id=>id!==it.id))};
/* 🗂️ 12-12 (विक्रम जी: "हर आइटम की कैटेगरी, सब-कैटेगरी बेस्ट कर दीजिए"): नाम से सुझाव — लगता सिर्फ़ मालिक के ✓ / "सारे लगाएँ" दबाने पर;
   हर बदलाव fixlog में (पुराना → नया)। जो उप-श्रेणी पहले से सही है उसे कभी नहीं छूते। फास्ट फूड/मेला/सब्ज़ी/कोड वाले (तम्बाकू) बाहर। */
const CATKW=[
 ["mithai","mithai",/kaju katli|katli|barfi|burfi|ladd?oo|laddu|peda|rasgull|gulab jamun|jalebi|halwa|mithai|मिठाई|बर्फी|लड्डू|पेड़ा|रसगुल्ला|गुलाब जामुन|कतली|घेवर|ghewar|rabri|रबड़ी|soan cake|milk cake|kalakand|कलाकंद/],
 ["mithai","bakery",/pastry|cake \d|cake 1|pound|bread|ब्रेड|\bpav\b|\bbun\b|बन\b|pastri/],
 ["fast","nashta",/burger|sandwich|samosa|समोसा|kachori|कचौरी|patt?ies|पैटीज़|vada pav|pakod|पकौड़/],
 ["kirana","tob",/\bcigarett|gold flake|classic mild|marlboro|wills|\bbidi|beedi|बीड़ी|gutkha|गुटखा|vimal|विमल|rajnigandha|tulsi|pan masala|पान मसाला|tobacco|तम्बाकू|khaini|खैनी|zarda/],
 ["kirana","ice",/ice ?cream|आइसक्रीम|kulfi|कुल्फी|sundae|\bcone\b|cornetto|choco bar|ice candy/],
 ["kirana","dairy",/\bmilk\b|दूध|\bcurd|dahi|दही|paneer|पनीर|butter|मक्खन|cheese|चीज़|lassi|लस्सी|chaach|छाछ|buttermilk|cream 200|fresh cream/],
 ["kirana","dryfruit",/cashew|\bkaju\b|काजू|almond|badam|बादाम|kishmish|किशमिश|raisin|pista|पिस्ता|walnut|akhrot|अखरोट|anjeer|अंजीर|khajur|खजूर|\bdates\b|makhana|मखाना|dry ?fruit/],
 ["kirana","namkeen",/namkeen|नमकीन|chips|चिप्स|bhujia|भुजिया|kurkure|\blays\b|mixture|मिक्सचर|\bsev\b|papad|पापड़|khakhra|chakli|fryums|haldiram|bikaji|bikano|moong dal namkeen|chana jor|peanut masala|popcorn/],
 ["kirana","sweet",/biscuit|बिस्किट|cookie|wafer|chocolate|चॉकलेट|\bchoco|dairy milk|kit ?kat|munch|5 ?star|snickers|toffee|टॉफी|candy|rusk|bourbon|parle|good ?day|marie|oreo|hide ?& ?seek|cake \d+g|fruit cake|\bpuff\b|lollipop|eclairs|gems/],
 ["kirana","drinks",/\bchai\b|\btea\b|चाय|coffee|कॉफी|nescafe|\bbru\b|sharbat|शरबत|juice|जूस|\bcola\b|pepsi|sprite|frooti|maaza|thums|limca|\bsoda\b|\bwater\b|पानी|bisleri|kinley|aquafina|energy drink|red ?bull|sting|horlicks|bournvita|boost|rooh ?afza|tang|rasna|glucon|electral/],
 ["kirana","masala",/masala|मसाला|haldi|हल्दी|turmeric|jeera|जीरा|cumin|dhaniya|धनिया|coriander|chilli powder|chilli pwd|mirch|मिर्च|garam|kitchen king|\bhing\b|हींग|ajwain|अजवाइन|methi|मेथी|\brai\b|राई|kasuri|elaichi|इलायची|laung|लौंग|black pepper|kali mirch|dalchini|tej patta/],
 ["kirana","achar",/pickle|achar|अचार|sauce|सॉस|ketchup|vinegar|सिरका|soya sauce|chutney|चटनी|mayo|\bjam\b|honey|शहद/],
 ["kirana","oil",/\bghee\b|घी|refined|kachi ghani|mustard oil|sarson tel|soya(bean)? oil|sunflower oil|til oil|groundnut oil|cooking oil|vanaspati|dalda/],
 ["kirana","rashan",/\batta\b|आटा|\bdal\b|दाल|\brice\b|चावल|basmati|sugar|चीनी|shakkar|\bgud\b|गुड़|jaggery|besan|बेसन|suji|sooji|सूजी|maida|मैदा|poha|पोहा|pasta|macaroni|vermicelli|seviyan|सेवइयां|custard|\bsalt\b|namak|नमक|rajma|राजमा|chana|चना|moong|मूंग|\boats\b|daliya|दलिया|noodles|maggi|yippee/],
 ["kirana","pooja",/agarbatti|अगरबत्ती|incense|dhoop|धूप|\bcandle|मोमबत्ती|kapoor|कपूर|camphor|\bdiya\b|दीया|pooja|puja|पूजा|roli|janeu|guggal|kalawa|chunari/],
 ["kirana","disposal",/disposable|paper cup|plate pack|thali pack|tissue|napkin|aluminium foil|\bfoil\b|straw|spoon pack|glass pack|dona|pattal|cling/],
 ["daily","hair",/hair ?oil|बालों|hair|shampoo|शैम्पू|kangha|कंघा|\bcomb\b|mehndi|मेहंदी|henna|hair dye|black rose|godrej expert|parachute|navratna|clinic plus|head ?& ?shoulders/],
 ["daily","personal",/tooth ?paste|toothbrush|\bbrush\b|colgate|pepsodent|close ?up|dant kanti|\bsoap\b|साबुन|lifebuoy|lux|dettol|santoor|face ?wash|\bcream\b|lotion|powder|पाउडर|\bdeo\b|perfume|razor|\bblade|shaving|gillette|sanitary|whisper|stayfree|diaper|vaseline|boroplus|\beno\b|balm|vicks|band ?aid|odomos|talc|lip ?balm|ponds|fair ?& ?lovely|glow/],
 ["daily","clean",/detergent|surf|ariel|\btide\b|\brin\b|wheel|nirma|ghadi|\bvim\b|harpic|lizol|phenyl|फिनाइल|toilet|floor clean|glass cl|colin|scrub|bartan|dish ?wash|odonil|naphthalene|broom|jhadu|झाड़ू|\bmop\b|pocha|pril|exo/],
 ["daily","elec",/battery|बैटरी|\bcell\b|bulb|बल्ब|\bled\b|torch|टॉर्च|charger|चार्जर|data cable|usb|earphone|extension|\bplug\b|adapter/],
 ["daily","tools",/scissor|कैंची|knife|चाकू|peeler|m-?seal|screw ?driver|nail ?cutter|plier|hammer/],
 ["daily","home",/bucket|बाल्टी|\bmug\b|मग|mosquito|मच्छर|\bcoil\b|good ?knight|all ?out|\bhit\b|maxo|matchbox|माचिस|lighter|toothpick|rope|रस्सी|hanger|\block\b|ताला|tiffin|container|plastic|polythene|garbage bag|dustbin/],
 ["stationery","pen",/\bpen\b|पेन|pencil|पेंसिल|eraser|rubber|sharpener|marker|highlighter|refill|correction/],
 ["stationery","copy",/\bcopy\b|कॉपी|notebook|register|रजिस्टर|diary|डायरी|drawing book|long book/],
 ["stationery","office",/\bfile\b|फ़ाइल|folder|stapler|\bpin\b|clip|glue|fevicol|fevibond|fevikwik|fevistick|envelope|लिफ़ाफ़ा|calculator|cello ?tape|\btape\b|punch/],
 ["stationery","art",/colou?r|crayon|paint|sketch|craft|\bkit\b|chart paper|glitter/],
 ["gift","party",/gift|birthday|balloon|गुब्बारा|party|ribbon|wrapping|greeting card/],
 ["gift","toys",/\btoy|खिलौना|doll|गुड़िया|\bball\b|teddy|puzzle|car toy|gun toy/],
 ["gift","decor",/showpiece|decor|सजावट|photo ?frame|\bvase\b|idol|मूर्ति|wall hanging/],
 ["gift","army",/army|regiment|regimental|\bindian army\b|सेना|memento|badge|insignia/],
 ["kapde","inner",/banian|baniyan|बनियान|vest|socks|मोज़े|towel|तौलिया|handkerchief|रुमाल|rumal|underwear|brief|बनियाइन/],
 ["kapde","men",/t-?shirt|shirt|trouser|lower|track ?pant|jacket|cap\b|टोपी/]
];
const SUBOK=(c,sub)=>{try{return !!(typeof SUBS!=="undefined"&&SUBS[c]&&SUBS[c].some(x=>x[0]===sub))}catch(e){return false}};
const CATOK=c=>{try{return typeof CATS!=="undefined"&&CATS.some(x=>x[0]===c&&c!=="all")}catch(e){return false}};
SUD.catGuess=function(it){const k=((it.name||"")+" "+(it.short||"")+" "+(it.hi||"")+" "+(it.brand||"")).toLowerCase();for(const [c,sb,re] of CATKW)if(re.test(k))return {cat:c,sub:sb};return null};
SUD.catProp=function(it){if(!it||it.sx||it.virtual||tob(it))return null;const raw=it.cat||"",c=mc(it);if(["fast","mela","sabzi"].includes(c)&&CATOK(raw))return null;
  const okCat=CATOK(raw)||(typeof OLDCAT!=="undefined"&&OLDCAT[raw]),hasSubs=typeof SUBS!=="undefined"&&SUBS[c];
  if(okCat&&(!hasSubs||SUBOK(c,it.sub)))return null;/* पहले से सही — कभी नहीं छूते */
  const g=SUD.catGuess(it);
  if(g&&g.cat==="kirana"&&g.sub==="tob")return null;/* कोड वाले हाथ से */
  if(g&&okCat&&g.cat!==c&&!(c==="kirana"&&typeof SUB2CAT!=="undefined"&&SUB2CAT[g.sub]===g.cat))/* श्रेणी सही, सिर्फ़ उप-श्रेणी नहीं — उसी श्रेणी में ढूँढो */
    {const k2=CATKW.filter(x=>x[0]===c).find(x=>x[2].test(((it.name||"")+" "+(it.short||"")+" "+(it.hi||"")).toLowerCase()));return {cat:c,sub:k2?k2[1]:"",sure:!!k2,why:k2?"नाम से":"उप-श्रेणी चुनें"}}
  if(g)return {...g,sure:true,why:"नाम से"};
  return {cat:okCat?c:"kirana",sub:"",sure:false,why:okCat?"उप-श्रेणी चुनें":"श्रेणी चुनें"}};
SUD.catOpts=function(cur){let h='<option value="">— चुनें —</option>';try{CATS.filter(x=>x[0]!=="all").forEach(([c,t])=>{const L=(SUBS[c]||[]);h+=`<optgroup label="${H(t)}">`+(L.length?L.map(([sb,st])=>`<option value="${c}|${sb}"${cur===c+"|"+sb?" selected":""}>${H(t.replace(/^\S+\s/,""))} › ${H(st)}</option>`).join(""):`<option value="${c}|"${cur===c+"|"?" selected":""}>${H(t)}</option>`)+"</optgroup>"})}catch(e){}return h};
SUD.catLbl=function(c,sb){try{const t=(CATS.find(x=>x[0]===c)||[c,c])[1],u=((SUBS[c]||[]).find(x=>x[0]===sb)||[sb,sb||""])[1];return t+(u?" › "+u:"")}catch(e){return c+(sb?" › "+sb:"")}};
SUD.catAll=async function(){const L=base().map(it=>[it,SUD.catProp(it)]).filter(([it,p])=>p&&p.sure&&p.sub);if(!L.length){toast("कोई पक्का सुझाव नहीं बचा");return 0}
  if(!confirm(L.length+" सामान की श्रेणी/उप-श्रेणी बदलेगी (पुराना सुधार-लॉग में रहेगा)। लगाएँ?"))return 0;let n=0;
  for(const [it,p] of L){const patch={};if(it.cat!==p.cat)patch.cat=p.cat;if(it.sub!==p.sub)patch.sub=p.sub;if(Object.keys(patch).length&&await SUD.apply(it,patch))n++}
  SUD._tc=null;toast("🗂️ "+n+" सामान सही श्रेणी में");SUD.render();try{if(typeof renderBill==="function"&&S.tab==="bill")renderBill()}catch(e){}return n};
const vis=()=>SUD.FL.filter(x=>!x.own||S.isOwner);
SUD.list=k=>{const F=SUD.FL.find(x=>x.k===k);return F?base().filter(F.test):[]};
SUD.counts=()=>{const o={};vis().forEach(F=>o[F.k]=base().filter(F.test).length);return o};
/* चिप पर गिनती — हर बिलिंग-रेंडर पर नहीं, 45 से. में एक बार (खरीद-भाव जाँच भारी है) */
SUD.total=()=>{const k=(S.items||[]).length;if(SUD._tc&&SUD._tc.k===k&&Date.now()-SUD._tc.t<45000)return SUD._tc.n;const c=SUD.counts(),n=Object.values(c).reduce((a,b)=>a+b,0);SUD._tc={k,t:Date.now(),n};return n};
SUD.chipHTML=()=>`<button class="chip toolchip sudchip" data-sudopen>🛠️ सुधार${(()=>{try{const n=SUD.total();return n?` <i>${n>999?"999+":n}</i>`:""}catch(e){return ""}})()}</button>`;

/* ---------- लगाना: सीधे items में, नहीं तो कतार ---------- */
const META=n=>"days/"+today()+"/meta/"+n;
const AU=v=>firebase.firestore.FieldValue.arrayUnion(v);
SUD.logFix=function(e){e={ts:Date.now(),by:S.uid||"",byName:who(),...e};SUD.log.unshift(e);
  if(!S.demo&&S.db)S.db.doc(META("fixlog")).set({log:AU(e),ts:e.ts},{merge:true}).catch(()=>{});return e};
SUD.apply=async function(it,patch,lbl){if(!it)return false;const id=it.id,old={};Object.keys(patch).forEach(k=>old[k]=it[k]);
  /* E2 (06-12): भाव/MRP बदलने पर भी भाव-पहरा — MRP से ऊपर बंद, साथी खरीद से नीचे बंद, ज़्यादा छूट पर दोबारा दबाना */
  if(window.SPC&&SPC.guard&&("sale" in patch||"mrp" in patch)){const nm=+("mrp" in patch?patch.mrp:it.mrp)||0,ns=+("sale" in patch?patch.sale:it.sale)||0;
    /* ⚖ 11-12 शाम: रोक नहीं — चेतावनी + priceLog में w (ऑडिटर कार्ड में लाल) */
    if(nm>0&&ns>nm+0.009&&!("sale" in patch)){var _gw=S.isOwner?"":"बिक्री ₹"+ns+" MRP ₹"+nm+" से ज़्यादा";try{if(window.SB&&SB.warnBar)SB.warnBar("💲 बिक्री ₹"+ns+" MRP ₹"+nm+" से ज़्यादा"+(S.isOwner?"":" — विक्रम जी को रिपोर्ट जाएगी"))}catch(e){}}
    if("sale" in patch){const g=SPC.guard({...it,mrp:nm},ns);_gw=g.warn||"";if(!g.ok){toast(g.msg);return false}}}
  let how="ok";
  if(!S.demo&&S.db){const meta={fixTs:Date.now(),fixBy:S.uid||"",fixByName:who()};
    try{if(!S.isOwner&&Object.keys(patch).length===1&&"sale"in patch){await S.db.doc("items/"+id).update({sale:patch.sale,rateTs:Date.now(),rateBy:S.uid||"",rateByName:who(),ratePrev:num(old.sale)})}
      else if(!S.isOwner&&Object.keys(patch).length===1&&"rack"in patch){await S.db.doc("items/"+id).update({rack:patch.rack})}
      else await S.db.doc("items/"+id).update({...patch,...(S.isOwner?{}:meta)})}
    catch(err){if(S.isOwner){toast("सेव नहीं हुआ — इंटरनेट देखें");return false}
      /* साथी — नियम अभी नहीं चिपके: कतार में, मालिक का फोन लगाएगा */
      try{await S.db.doc(META("fixq")).set({log:AU({id,patch,ts:Date.now(),by:S.uid||"",byName:who()})},{merge:true});how="q"}catch(e2){toast("सेव नहीं हुआ — इंटरनेट देखें");return false}}
    if("sale"in patch&&typeof logPrice==="function"&&num(old.sale)!==num(patch.sale))try{logPrice(id,"sale",num(old.sale),num(patch.sale),typeof _gw!=="undefined"?_gw:"")}catch(e){}
    if("cost"in patch&&typeof logPrice==="function"&&S.isOwner&&num(old.cost)!==num(patch.cost))try{logPrice(id,"cost",num(old.cost),num(patch.cost))}catch(e){}}
  Object.assign(it,patch);/* ऐप में उसी पल */
  Object.keys(patch).filter(k=>!/^photo(Bad|Ok|Src)$/.test(k)).forEach(k=>SUD.logFix({id,name:it.name,k:lbl||k,from:k==="photo"?"":old[k]??"",to:k==="photo"?"📸 नई फोटो":patch[k],q:how==="q"?1:0}));
  return how};
SUD.photo=async function(it,blob){if(!it||!blob||!window.SPH)return false;let url;try{url=await SPH.compress(blob)}catch(e){toast("फोटो नहीं बनी");return false}
  const was=(window.SPH&&SPH.has?SPH.has(it):it.photo)?"replace":"new";if(SPH.keepOld)SPH.keepOld(it.id,"सुधार");SE.photos[it.id]=url;
  try{const q=JSON.parse(localStorage.getItem("sph_q")||"{}");delete q[it.id];localStorage.setItem("sph_q",JSON.stringify(q))}catch(e){}
  if(S.demo||!S.db){Object.assign(it,{photo:"fs"+Date.now(),photoBad:0,photoOk:0});SUD.logFix({id:it.id,name:it.name,k:"photo",to:was==="new"?"📸 नई फोटो":"📸 फोटो बदली"});return true}
  const tag="fs"+Date.now(),kb=Math.round(url.length*.75/1024);
  try{await S.db.doc("photos/"+it.id).set({d:url,ts:Date.now(),kb});await SUD.apply(it,{photo:tag,photoBad:0,photoOk:0,photoSrc:"shop"},"photo");return true}
  catch(e){/* साथी: नियम नहीं — फोटो कतार */
    try{await S.db.doc(META("fixph_"+it.id)).set({d:url,id:it.id,ts:Date.now(),by:S.uid||"",byName:who(),kb});Object.assign(it,{photo:tag,photoBad:0});
      SUD.logFix({id:it.id,name:it.name,k:"photo",to:was==="new"?"📸 नई फोटो":"📸 फोटो बदली",q:1});return true}catch(e2){toast("फोटो सेव नहीं हुई — इंटरनेट देखें");return false}}};
/* मालिक का फोन: साथियों की कतार (कल + आज) items/photos में लगाओ */
SUD.applyQueue=async function(){if(!S.isOwner||S.demo||!S.db)return 0;let n=0;const ds=[today(),(()=>{const x=new Date();x.setDate(x.getDate()-1);return today(x)})()];
  for(const d of ds){try{const g=await S.db.doc("days/"+d+"/meta/fixq").get();const D=g.exists?g.data():{},done=D.done||{};
      for(const e of (D.log||[])){const k=e.ts+"_"+e.id;if(done[k])continue;const it=item(e.id);if(it){try{await S.db.doc("items/"+e.id).update({...e.patch,fixTs:e.ts,fixBy:e.by||"",fixByName:e.byName||""});n++}catch(x){continue}}
        await S.db.doc("days/"+d+"/meta/fixq").set({done:{[k]:Date.now()}},{merge:true})}}catch(e){}
    try{const q=await S.db.collection("days/"+d+"/meta").get();for(const doc of q.docs){if(!/^fixph_/.test(doc.id))continue;const x=doc.data();if(x.applied||!x.d||!item(x.id))continue;
        if(window.SPH&&SPH.keepOld)SPH.keepOld(x.id,"साथी की फोटो "+(x.byName||""));await S.db.doc("photos/"+x.id).set({d:x.d,ts:x.ts,kb:x.kb||0});await S.db.doc("items/"+x.id).update({photo:"fs"+x.ts,photoBad:0,photoOk:0,photoSrc:"shop"});SE.photos[x.id]=x.d;
        await doc.ref.set({applied:Date.now()},{merge:true});n++}}catch(e){}}
  if(n&&typeof toast==="function")toast("🛠️ साथियों के "+n+" सुधार ऐप में लग गए");return n};
SUD.loadLog=async function(d){d=d||S.billsDate||today();if(S.demo||!S.db)return SUD.log;if(Date.now()-SUD.logT<60000&&SUD._ld===d)return SUD.log;
  try{const g=await S.db.doc("days/"+d+"/meta/fixlog").get();SUD.log=((g.exists&&g.data().log)||[]).slice().sort((a,b)=>b.ts-a.ts);SUD.logT=Date.now();SUD._ld=d}catch(e){}return SUD.log};

/* ---------- 🛠️ सुधार की स्क्रीन ---------- */
const fixUI=(F,it)=>{const id=H(it.id);
  if(F.fx==="num")return `<div class="sd-fx"><span>₹</span><input class="inp" data-sdin="${id}" inputmode="decimal" placeholder="${F.k==="mrp"?"MRP":F.k==="cost"?"खरीद":"भाव"}" value="${F.k==="overmrp"||F.k==="loss"?H(it.sale):""}" aria-label="${H(F.t)}"><button type="button" data-sdok="${id}">✓</button></div>`;
  if(F.k==="dupbc"){const m=SUD.bcMap(),o=[...new Set(SUD.dupBc(it).flatMap(c=>m[c]||[]))].filter(x=>x!==it.id).map(x=>item(x)).filter(Boolean);
    return `<div class="sd-fx"><small>👯 ${H(SUD.dupBc(it).join(", "))} — ${o.map(x=>H(NM(x))).join(", ")} पर भी</small><input class="inp" data-sdin="${id}" inputmode="numeric" placeholder="सही बारकोड" aria-label="${H(F.t)}"><button type="button" data-sdok="${id}">✓</button></div>`}
  if(F.fx==="text"||F.fx==="rack")return `<div class="sd-fx"><input class="inp" data-sdin="${id}" placeholder="${F.fx==="rack"?"जैसे 7-4":F.f==="barcode"?"सही बारकोड":"हिंदी नाम"}" ${F.fx==="rack"?'autocapitalize="characters"':""} aria-label="${H(F.t)}"><button type="button" data-sdok="${id}">✓</button></div>`;
  if(F.fx==="photo")return `<div class="sd-fx"><button type="button" class="sd-cam" data-sdph="${id}">📷 ${(window.SPH&&SPH.has?SPH.has(it):it.photo)?"नई फोटो":"फोटो लगाएँ"}</button>${F.k==="blur"&&S.isOwner?`<button type="button" class="sd-ok2" data-sdpok="${id}">✓ ठीक है</button>`:""}</div>`;
  if(F.fx==="label"){const inQ=window.SL&&SL.list&&SL.list().some(r=>r.id===it.id);return `<div class="sd-fx"><button type="button" class="sd-cam${inQ?" on":""}" data-sdlbl="${id}">${inQ?"✓ लेबल-सूची में":"🏷️ लेबल में जोड़ें"}</button></div>`}
  if(F.fx==="cat"){const p=SUD.catProp(it)||{},cur=p.cat?p.cat+"|"+(p.sub||""):"";return `<div class="sd-fx sd-cat"><small>${H(SUD.catLbl(mc(it),it.sub))} → <b>${p.sure&&p.sub?H(SUD.catLbl(p.cat,p.sub)):"चुनें"}</b></small><select class="inp" data-sdin="${id}" aria-label="नई श्रेणी">${SUD.catOpts(p.sure?cur:"")}</select><button type="button" data-sdok="${id}">✓</button></div>`}
  if(F.fx==="ok")return `<div class="sd-fx"><button type="button" class="sd-ok2" data-sdapp="${id}">✓ मंज़ूर</button></div>`;return ""};
SUD.html=function(){const C=SUD.counts(),F=vis(),cur=F.find(x=>x.k===SUD.f)||null,q=SUD.q.trim().toLowerCase();
  const fq=it=>!q||((it.name||"")+" "+(it.short||"")+" "+(it.hi||"")+" "+(it.code||"")+" "+(it.rack||"")).toLowerCase().includes(q);
  let rows="";
  if(cur){const L=base().filter(cur.test).filter(fq).sort((a,b)=>String(a.rack||"~").localeCompare(String(b.rack||"~"))||String(a.name).localeCompare(String(b.name)));
    rows=L.slice(0,SUD.more?400:60).map(it=>`<div class="sd-row" data-sdrow="${H(it.id)}">${typeof tileHTML==="function"?tileHTML(it):""}<div class="sd-mid"><b>${H(NM(it))}</b><small>${it.code?"#"+H(it.code)+" · ":""}${it.rack?"📍"+H(it.rack)+" · ":""}${num(it.sale)>0?"₹"+H(it.sale):"भाव नहीं"}${num(it.mrp)>0?" · MRP ₹"+H(it.mrp):""}</small>${fixUI(cur,it)}</div></div>`).join("")
      +(L.length>60&&!SUD.more?`<button type="button" class="big ghost" data-sdmore>और ${L.length-60} दिखाएँ</button>`:"")
      +(!L.length?`<div class="sd-done">🎉 इस फ़िल्टर में कोई कमी नहीं बची</div>`:"")}
  const tot=Object.values(C).reduce((a,b)=>a+b,0);
  return `<div class="sd-top"><button type="button" class="sd-back" data-sdclose aria-label="बंद">‹</button><div><b>🛠️ सुधार</b><span>${tot?tot+" कमियाँ बाकी — फ्री हों तो एक-एक ठीक करें":"🎉 सब ठीक है"}</span></div><button type="button" class="sd-back" data-sdclose aria-label="बंद करें">✕</button></div>
  <div class="sd-grid">${F.map(x=>`<button type="button" class="sd-f${SUD.f===x.k?" on":""}${C[x.k]?"":" zero"}" data-sdf="${x.k}" aria-pressed="${SUD.f===x.k}"><span>${H(x.t)}</span><b>${C[x.k]}</b></button>`).join("")}</div>
  ${cur?`<div class="sd-tools"><input class="inp" id="sdQ" type="search" placeholder="🔍 इस सूची में खोजें (नाम / कोड / रैक)" value="${H(SUD.q)}" autocomplete="off">
    ${cur.k==="blur"?`<button type="button" class="chip" data-sdscan>🔍 सारी फोटो जाँचें</button>`:""}${cur.k==="cat"?`<button type="button" class="chip" data-sdcatall>✅ सारे पक्के सुझाव लगाएँ (${base().filter(it=>{const p=SUD.catProp(it);return p&&p.sure&&p.sub}).length})</button>`:""}${cur.k==="bc"?`<button type="button" class="chip" data-sdprint>🖨️ लेबल छापें (${window.SL&&SL.count?SL.count():0})</button>`:""}</div>
    <div class="sd-list">${rows}</div>`:`<p class="sd-lead">ऊपर कोई कमी चुनें — उसकी सूची नीचे खुलेगी। वहीं भाव/MRP/रैक लिखें, फोटो लगाएँ या लेबल-सूची में डालें। ठीक होते ही सामान सूची से हट जाएगा और विक्रम जी को रिपोर्ट में दिखेगा।</p>`}
  ${SUD.log.length?`<h4 class="sd-h">✅ आज के सुधार (${SUD.log.length})</h4><div class="sd-log">${SUD.log.slice(0,12).map(e=>`<div><b>${H(e.name||"")}</b><span>${H(lblK(e.k))}: ${e.from!==""&&e.from!=null?H(e.from)+" → ":""}${H(e.to)} · ${H(e.byName||"")}${e.q?" · ⏳ विक्रम जी के फोन पर लगेगा":""}</span></div>`).join("")}</div>`:""}`};
const lblK=k=>({cat:"श्रेणी",sub:"उप-श्रेणी",sale:"भाव",mrp:"MRP",cost:"खरीद भाव",rack:"रैक",hi:"हिंदी नाम",photo:"फोटो",pending:"मंज़ूरी"})[k]||k;
SUD.render=function(){let s=document.getElementById("sudSheet");if(!SUD.open){if(s)s.remove();return}
  if(!s){s=document.createElement("div");s.id="sudSheet";s.setAttribute("role","dialog");s.setAttribute("aria-label","सुधार");document.body.appendChild(s)}
  const y=s.scrollTop,a=document.activeElement&&document.activeElement.dataset?document.activeElement.dataset.sdin:null;s.innerHTML=SUD.html();s.scrollTop=y};
SUD.openSheet=function(k){SUD.open=true;if(k)SUD.f=k;SUD.render();SUD.loadLog(today()).then(()=>{if(SUD.open)SUD.render()})};
const rowDone=id=>{SUD._tc=null;const r=document.querySelector(`#sudSheet [data-sdrow="${CSS.escape(id)}"]`);if(r){r.classList.add("gone");setTimeout(SUD.render,380)}else SUD.render()};
async function okRow(id){const it=item(id),F=SUD.FL.find(x=>x.k===SUD.f);if(!it||!F)return;const inp=document.querySelector(`#sudSheet [data-sdin="${CSS.escape(id)}"]`);let v=inp?String(inp.value).trim():"";
  if(F.fx==="num"){const n=num(v);if(!(n>0)){toast("रकम लिखें");inp&&inp.focus();return}
    if(F.f==="sale"&&num(it.mrp)>0&&n>num(it.mrp)){toast("भाव MRP (₹"+it.mrp+") से ज़्यादा नहीं");return}
    if(F.f==="mrp"&&num(it.sale)>0&&n<num(it.sale)&&!confirm("MRP ₹"+n+" बिक्री भाव ₹"+it.sale+" से कम है — फिर भी लगाएँ?"))return;v=n}
  else if(F.fx==="cat"){if(!v){toast("श्रेणी चुनें");return}const [c,sb]=v.split("|");const patch={};if(it.cat!==c)patch.cat=c;if((it.sub||"")!==(sb||""))patch.sub=sb||"";
    if(!Object.keys(patch).length){rowDone(id);return}const r=await SUD.apply(it,patch);if(r){toast("🗂️ "+SUD.catLbl(c,sb));rowDone(id)}return}
  else if(F.fx==="rack"){v=window.SRK&&SRK.canon?SRK.canon(v):v.toUpperCase();if(!v){toast("खाना लिखें, जैसे 7-4");return}}
  else if(F.f==="barcode"){v=v.replace(/\s+/g,"");if(!/^\d{6,14}$/.test(v)){toast("सही बारकोड लिखें (6 से 14 अंक)");return}
    if((SUD.bcMap()[v]||[]).some(x=>x!==id)){toast("यह बारकोड भी दूसरे सामान पर है");return}}
  else if(!v){toast("लिखें");return}
  const r=await SUD.apply(it,{[F.f]:v});if(r){toast(r==="q"?"✓ लग गया — विक्रम जी के फोन पर पक्का होगा":"✓ ठीक हुआ — ऐप में लग गया");try{if(navigator.vibrate)navigator.vibrate(25)}catch(e){}rowDone(id)}}
document.addEventListener("click",async e=>{const t=e.target;if(!t||!t.closest)return;let b;
  if(t.closest("[data-sudopen]")){e.stopPropagation();SUD.openSheet();return}
  if(!t.closest("#sudSheet"))return;
  if(t.closest("[data-sdclose]")){SUD.open=false;SUD.render();try{if(S.tab==="bill"&&typeof renderBill==="function")renderBill()}catch(x){}return}
  if((b=t.closest("[data-sdf]"))){SUD.f=SUD.f===b.dataset.sdf?"all":b.dataset.sdf;SUD.q="";SUD.more=0;SUD.render();return}
  if(t.closest("[data-sdmore]")){SUD.more=1;SUD.render();return}
  if((b=t.closest("[data-sdok]"))){okRow(b.dataset.sdok);return}
  if((b=t.closest("[data-sdph]"))){const it=item(b.dataset.sdph);const fi=document.createElement("input");fi.type="file";fi.accept="image/*";fi.capture="environment";
    fi.onchange=async()=>{const f=fi.files&&fi.files[0];if(!f)return;toast("📸 फोटो छोटी करके लग रही है…");if(await SUD.photo(it,f)){toast("✓ फोटो लग गई");rowDone(it.id)}};fi.click();return}
  if((b=t.closest("[data-sdpok]"))){const it=item(b.dataset.sdpok);if(await SUD.apply(it,{photoOk:1},"photo")){rowDone(it.id)}return}
  if((b=t.closest("[data-sdapp]"))){const it=item(b.dataset.sdapp);if(await SUD.apply(it,{pending:false},"pending")){rowDone(it.id)}return}
  if((b=t.closest("[data-sdlbl]"))){const it=item(b.dataset.sdlbl);if(it&&window.SL){SL.add(it.id,SL.defN?SL.defN(it):1);toast("🏷️ "+NM(it)+" लेबल-सूची में");SUD.render()}return}
  if(t.closest("[data-sdprint]")){SUD.open=false;SUD.render();if(!S.lblMode){const c=document.querySelector("[data-lblmode]");if(c)c.click();else{S.lblMode=true;if(typeof renderBill==="function")renderBill()}}return}
  if(t.closest("[data-sdcatall]")){SUD.catAll();return}
  if(t.closest("[data-sdscan]")){if(window.SPH&&SPH.scan){toast("🔍 फोटो जाँच रहे हैं…");await SPH.scan();SUD.render()}return}});
document.addEventListener("keydown",e=>{if(e.key==="Enter"&&e.target.dataset&&e.target.dataset.sdin){e.preventDefault();okRow(e.target.dataset.sdin)}});
document.addEventListener("input",e=>{if(e.target.id!=="sdQ")return;SUD.q=e.target.value;clearTimeout(SUD._t);SUD._t=setTimeout(()=>{const p=e.target.selectionStart;SUD.render();const x=document.getElementById("sdQ");if(x){x.focus();try{x.setSelectionRange(p,p)}catch(y){}}},250)});

/* ---------- 📈 मालिक की रिपोर्ट + Claude का दिन-पैक ---------- */
SUD.repHTML=function(){if(SUD._ld!==(S.billsDate||today())||Date.now()-SUD.logT>60000)SUD.loadLog(S.billsDate).then(()=>{try{if(S.tab==="report"&&typeof renderReport==="function")renderReport()}catch(e){}});
  const L=SUD.log,C=SUD.counts();
  return `<div class="card2"><h3>🛠️ आज के सुधार (${L.length})</h3>${L.length?`<div class="sd-log">${L.map(e=>{const ph=e.k==="photo"&&SE.photos&&SE.photos[e.id];return `<div class="sd-lr">${ph?`<img src="${H(ph)}" alt="">`:""}<span><b>${H(e.name||"")}</b><small>${H(lblK(e.k))}: ${e.from!==""&&e.from!=null?H(e.from)+" → ":""}<strong>${H(e.to)}</strong> · ${H(e.byName||"")} · ${new Date(e.ts).toLocaleTimeString("hi-IN",{hour:"2-digit",minute:"2-digit"})}${e.q?" · ⏳ कतार":""}</small></span></div>`}).join("")}</div>`:'<p class="note">आज अभी कोई सुधार नहीं हुआ</p>'}
  <h4 class="sd-h">बाकी कमियाँ</h4><div class="sd-grid">${vis().map(x=>`<button type="button" class="sd-f${C[x.k]?"":" zero"}" data-sudgo="${x.k}"><span>${H(x.t)}</span><b>${C[x.k]}</b></button>`).join("")}</div></div>`};
document.addEventListener("click",e=>{const b=e.target.closest&&e.target.closest("[data-sudgo]");if(b){SUD.openSheet(b.dataset.sudgo)}});
SUD.auditText=function(){try{const C=SUD.counts(),L=SUD.log;return "\n\n### 🛠️ सुधार (ऐप की कमियाँ)\n"+vis().map(x=>"- "+x.t+": "+C[x.k]).join("\n")+(L.length?"\n#### आज के सुधार\n"+L.slice(0,80).map(e=>"- "+new Date(e.ts).toLocaleTimeString("hi-IN",{hour:"2-digit",minute:"2-digit"})+" · "+(e.name||"")+" · "+lblK(e.k)+": "+(e.from!==""&&e.from!=null?e.from+" → ":"")+e.to+" · "+(e.byName||"")).join("\n"):"")}catch(e){return ""}};
setTimeout(()=>{try{SUD.applyQueue()}catch(e){}},12000);setInterval(()=>{try{SUD.applyQueue()}catch(e){}},10*60000);

const st=document.createElement("style");st.textContent=`
#sudSheet{position:fixed;inset:0;z-index:60;background:var(--bg,#f3f4f6);overflow:auto;padding:0 10px calc(20px + env(safe-area-inset-bottom,0px));color:var(--ink,#111827)}
.sd-top{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:10px;margin:0 -10px 8px;padding:10px;background:linear-gradient(135deg,#1e3a8a,#172554);color:#fff}
.sd-top div{flex:1;display:grid}.sd-top b{font-size:18px}.sd-top span{font-size:12.5px;opacity:.85}
.sd-back{border:0;background:rgba(255,255,255,.16);color:#fff;border-radius:12px;min-width:44px;height:44px;font-size:22px;font-weight:800}
.sd-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:7px;margin:0 0 10px}
.sd-f{display:flex;align-items:center;justify-content:space-between;gap:6px;text-align:left;border:1.5px solid #fed7aa;background:#fff7ed;color:#7c2d12;border-radius:12px;padding:9px 10px;min-height:48px;font-weight:700;font-size:13px}
.sd-f b{background:#ea580c;color:#fff;border-radius:99px;padding:1px 9px;font-size:13px}.sd-f.on{background:linear-gradient(135deg,#f97316,#ea580c);color:#fff;border-color:#ea580c}.sd-f.on b{background:#fff;color:#c2410c}
.sd-f.zero{background:#f0fdfa;border-color:#99f6e4;color:#115e59}.sd-f.zero b{background:#14b8a6}
.sd-tools{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 8px}.sd-tools .inp{flex:1;min-width:180px}
.sd-list{display:grid;gap:7px}.sd-row{display:grid;grid-template-columns:72px 1fr;gap:9px;align-items:center;background:var(--surface,#fff);border:1px solid var(--line,#e5e7eb);border-radius:14px;padding:7px;transition:opacity .35s,transform .35s}
.sd-row.gone{opacity:0;transform:translateX(40px)}.sd-row .tile{width:72px;border-radius:12px;aspect-ratio:1/1!important}
.sd-mid{display:grid;gap:3px;min-width:0}.sd-mid b{font-size:14.5px;line-height:1.2}.sd-mid small{font-size:12px;opacity:.75}
.sd-fx{display:flex;gap:6px;align-items:center}.sd-cat,.sd-fx:has(>small){flex-wrap:wrap}.sd-cat small,.sd-fx>small{flex:1 1 100%;font-size:12px;color:var(--muted,#64748b);line-height:1.3}.sd-cat small b{color:var(--leaf-ink,var(--leaf,#0f766e))}.sd-cat select.inp{font-size:14px}.sd-fx span{font-weight:800}.sd-fx .inp{flex:1;min-height:42px;font-size:16px;padding:6px 10px;min-width:0}
.sd-fx button{border:0;border-radius:12px;min-height:42px;min-width:48px;font-weight:800;font-size:15px;background:linear-gradient(135deg,#f97316,#ea580c);color:#fff;padding:0 12px}
.sd-fx .sd-cam{flex:1;background:#eef2ff;color:#1e3a8a;border:1.5px solid #c7d2fe}.sd-fx .sd-cam.on{background:#ccfbf1;color:#115e59;border-color:#5eead4}.sd-fx .sd-ok2{background:#0f766e}
.sd-lead{font-size:14px;opacity:.85;background:var(--surface,#fff);border-radius:12px;padding:10px}.sd-done{text-align:center;padding:24px;font-weight:800;color:#0f766e}
.sd-h{margin:14px 2px 6px;font-size:14px}.sd-log{display:grid;gap:4px}.sd-log>div{display:grid;font-size:12.5px;background:var(--surface,#fff);border-radius:10px;padding:6px 9px}
.sd-lr{display:flex!important;gap:8px;align-items:center}.sd-lr img{width:38px;height:38px;border-radius:8px;object-fit:cover}.sd-lr span{display:grid}
.toolchip.sudchip i{font-style:normal;background:#ea580c;color:#fff;border-radius:99px;padding:0 6px;margin-left:3px;font-size:11px}`;document.head.appendChild(st);
})();
