/* 177 MH — ✨ पूरे ऐप का सुधार (04-12-2026, विक्रम जी: "हर छोटी जगह का सही इस्तेमाल, 100 गलतियाँ ठीक करो, बेस्ट आउटपुट")
   सूची: docs/सुधार-103-गलतियाँ-04-12.txt · ब्योरा: docs/पूरा-सुधार-प्रॉम्प्ट-04-12.txt · जाँच: tests/polish.py
   नियम: यह फ़ाइल सबसे आख़िर में लोड होती है — रंग/नाप यहीं ठीक होते हैं ("html body …" ताकि पुरानी परतें न जीतें)।
   डेटा कभी नहीं छूती; सिर्फ़ दिखावट + कुछ छोटे लिखे शब्द। window.SPL */
(function(){"use strict";
const SPL=window.SPL={v:"04-12"};
/* 15-12 🎨 प्रीमियम रूप: डिफ़ॉल्ट चालू; फोन में se_prem="0" = पुराना रूप (कुछ मिटता नहीं, बस class हटती है) */
SPL.prem=()=>{try{return localStorage.getItem("se_prem")!=="0"}catch(e){return true}};
SPL.setPrem=function(on){try{localStorage.setItem("se_prem",on?"1":"0")}catch(e){}document.documentElement.classList.toggle("prem",!!on)};
document.documentElement.classList.toggle("prem",SPL.prem());
const $=(s,r)=>(r||document).querySelector(s),$$=(s,r)=>[...(r||document).querySelectorAll(s)];

/* ===================== 1) CSS परत ===================== */
const css=`
/* ── ऊपर की पट्टी ── टैब = छोटा चिह्न + साफ़ नाम (04-12 दोपहर, विक्रम जी: "आइकन से कुछ पता नहीं चलता") */
html body .tabs{gap:3px;align-items:center;scroll-snap-type:x proximity;-webkit-mask-image:linear-gradient(90deg,#000 0,#000 calc(100% - 22px),transparent);mask-image:linear-gradient(90deg,#000 0,#000 calc(100% - 22px),transparent);padding-right:18px}
html body .tabs button{flex:none;min-height:38px;border-radius:12px;white-space:nowrap;scroll-snap-align:start;padding:0 10px!important;font-size:13.5px!important;font-weight:700;display:inline-flex;align-items:center;gap:3px;width:auto}
html body .tabs button .tn{display:inline!important}
html body .tabs button .ti{font-size:14px;margin:0}
html body .tabs button[aria-selected="true"]{font-weight:800;background:rgba(255,255,255,.18)!important;box-shadow:inset 0 0 0 1.5px rgba(255,255,255,.35)}
/* बायाँ स्कैनर-लोगो छिपा — टैब के नामों को जगह (📷 और "बिलिंग" गोला वही काम करते हैं) */
html body #lgBtn{display:none!important}
/* नाम का गोला — साफ़ "खाता" जैसा: सफ़ेद किनारी, नीचे छोटा ▾ */
html body #who{position:relative;overflow:visible;min-width:40px;height:40px;border-radius:99px;font-weight:800;font-size:17px;box-shadow:0 0 0 2px rgba(255,255,255,.55) inset}
html body #who::after{content:"▾";position:absolute;right:-1px;bottom:-1px;width:15px;height:15px;border-radius:99px;background:#ff7a1a;color:#2a1200;font-size:9px;line-height:15px;text-align:center}
/* बिल-चिप एक लाइन */
html body .btab>div{display:flex!important;align-items:baseline;gap:5px;white-space:nowrap}
html body .btab span{font-size:13px;font-weight:800}html body .btab small{font-size:13px!important;font-weight:800;opacity:.95}
/* फास्ट / मिठाई / डिस्पोज़ल — एक जैसे बटन (एक रूप, एक नाप) */
html body #sbar .ffbtn{background:rgba(255,255,255,.16)!important;color:#fff!important;border:1.5px solid rgba(255,255,255,.28)!important;box-shadow:none!important;border-radius:12px!important}
html body #sbar .ffbtn small{font-size:10px!important;font-weight:800;color:#fff!important;letter-spacing:-.01em;white-space:nowrap}
html body #sbar .ffbtn span{font-size:18px!important}
/* 08-12: ऊपर तीन बटन (फास्ट · मिठाई · डिस्पोज़ल) — थोड़े छोटे, खोज को पूरी जगह */
html body #sbar .ffbtn{width:46px!important;flex:none!important;padding:2px 0!important;overflow:hidden}
/* ग्राहक के खाने: लिखा पूरा दिखे */
html body .bcust input{font-size:14px;min-width:0;text-overflow:ellipsis}
html body .bcust input::placeholder{opacity:.8}

/* ── बिलिंग: चिप और टाइल ── चिप कम से कम 36px */
html body #p-bill .cats button,html body #p-bill .cats [data-cat],html body #p-bill .cats [data-flt],html body #p-bill .cats [data-tools]{min-height:36px}
/* VIP/उधार/संस्था पूरी चौड़ाई */
html body #p-bill .modes{display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr));width:100%;box-sizing:border-box}
html body #p-bill .modes>button{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
/* टाइल की पट्टी कंपनी का नाम न ढके — नीचे बाएँ, 11px */
html body .grid .card .stk,html body .grid .card .xp{font-size:11px!important;line-height:15px;padding:1px 6px!important;font-weight:800}
html body .grid:not(.rows) .card>.stk{top:auto!important;bottom:auto}
html body .grid .tile.art .tbr{top:auto!important;bottom:7px}
/* नाम 2 लाइन, कटे नहीं — थोड़ा छोटा अक्षर, पूरी चौड़ाई */
html body .grid .card .nm{font-size:12.5px;line-height:14.5px;-webkit-line-clamp:3;overflow-wrap:anywhere}
/* कोड/वज़न पढ़ने लायक */
html body .grid .card .sz{color:var(--muted);opacity:1;font-size:11px}
/* "खरीद भाव नहीं" — लाल शोर की जगह शांत स्लेटी */
html body .grid .card .mg.none,html body .grid .card .mg.nocost{color:var(--muted)!important;background:none!important;font-weight:600}
/* भाव + काटा MRP + छूट एक पंक्ति */
html body .grid .card .pr{display:flex;align-items:baseline;flex-wrap:wrap;gap:0 4px}
html body .grid .card .off{font-size:11px!important;padding:0 5px!important;line-height:16px}
/* खाली डैश टाइल — साफ़ "＋ नया सामान" */
html body .grid .card.addnew,html body .grid .newit{min-height:120px}

/* ── चालू बिल की ट्रे ── आधी स्क्रीन नहीं — ज़्यादा से ज़्यादा 36% */
html body #ctray .ctl{max-height:min(36vh,300px)!important;overflow:auto}
html body #ctray .ctn b{text-transform:uppercase}
/* "+1" फोटो के ऊपर नहीं — कोने में छोटा */
html body #ctray .ctplus{font-size:10px!important;padding:0 4px!important;right:-3px!important;bottom:-3px!important;top:auto!important;left:auto!important}


/* मोबाइल/नाम के खाने: अंदर का लिखा पूरा */
html body #bcust{gap:4px!important;flex:1;min-width:0}
html body #bcust label{flex:1.45 1 0!important;min-width:0;padding:0 7px!important;gap:3px!important}
html body #bcust label+label{flex:1 1 0!important}
html body #bcust .ic{font-size:13px!important;flex:none}
html body #bcust input{width:100%!important;min-width:0}
/* दो पट्टियाँ (स्टॉक + तारीख) एक-दूसरे पर नहीं — तारीख वाली फोटो के नीचे छोटी पंक्ति */
html body .grid:not(.rows) .card>.xp{position:static!important;align-self:flex-start;margin:3px 6px 0;display:inline-block;width:max-content;border-radius:6px}
/* ── भुगतान शीट ── मुख्य बटन हमेशा नीचे दिखे */
html body .sheet .sb-bot{position:sticky;bottom:0;z-index:3;background:var(--surface,#fff);padding:8px 0 calc(8px + env(safe-area-inset-bottom,0px));margin-top:6px;box-shadow:0 -8px 16px -10px rgba(0,0,0,.18)}
/* रद्द — ऊपर रहे पर शांत (गलती से न दबे) */
html body .sheet .sb-cx{background:transparent!important;color:var(--muted)!important;border:1.5px solid var(--line)!important;font-size:12.5px!important;font-weight:700;padding:4px 10px!important;min-height:32px;border-radius:99px!important}
/* QR के पास के ठप्पे छोटे, सीधे */
html body .ppc-row3 .stmp{transform:none!important;font-size:10.5px!important;padding:4px 6px!important;opacity:.85;max-width:72px}
html body .ppc-row3 .stmp b{font-size:11px!important}
/* टैप-निर्देश छोटा */
html body .ppc-by .note{font-size:11px!important;margin:0!important}
/* कुल रकम + बचत एक पंक्ति */
html body .ppc-sum{flex-wrap:nowrap!important;gap:6px;align-items:center}
html body .ppc-sum .save,html body .ppc-sum small{white-space:nowrap;font-size:11.5px!important}


/* ── स्टॉक ── */
html body .skstats span{font-size:11px!important;line-height:13px}
html body #p-stock>.note{font-size:12px!important;line-height:16px}
html body #p-stock [data-skstart]{padding:11px!important;font-size:16px!important}
html body #p-stock .li .rt small{color:var(--muted)!important;opacity:1;font-weight:600}
html body details.spl-more>summary{list-style:none;cursor:pointer;padding:10px 12px;font-weight:800;color:var(--leaf);text-align:center;border-top:1px solid var(--line)}
html body details.spl-more>summary::-webkit-details-marker{display:none}
/* ── उधार ── ₹0 पर बड़ा नारंगी कार्ड नहीं · छाँटने का डिब्बा पूरा */
html body #p-udhar .kpi.hero{padding:10px 14px!important}
html body #p-udhar .kpi.hero b{font-size:26px!important}
html body #p-udhar select.bf-w,html body #ufS{min-width:128px;font-size:14px;padding-right:22px;text-overflow:ellipsis}
/* ── आज के बिल ── लाइव कार्ड छोटा */
html body #p-bills .live{padding:8px 12px!important;gap:2px}
html body #p-bills .live h3{font-size:14px!important}html body #p-bills .live .note{font-size:12px!important}
/* ── माल आया ── एक रंग · 0 वाले बटन छोटे */
html body .sicard{background:linear-gradient(135deg,var(--hdr2,#4338ca),var(--hdr3,#7c3aed))!important}
html body .sp-btns{display:grid!important;grid-template-columns:1fr 1fr;gap:6px}
html body .sp-btns .big{padding:10px 8px!important;font-size:14px!important;margin:0!important;min-height:44px}
/* ── बाज़ार खरीद ── खाली स्क्रीन */
html body .mk-list .empty{padding:18px 8px!important}
/* ── रिपोर्ट ── चार्ट के अक्षर बड़े */
html body svg.d7 text{font-size:11.5px!important;font-weight:700}html body svg.d7 text.v{font-size:10.5px!important}
/* ── लेबल ── फीका लिखा */
html body #p-label .note,html body #p-label small,html body #p-label label{color:var(--ink);opacity:.82}
html body #p-label button{min-height:32px}
/* ── सेटिंग ── दोहरा शीर्षक · UPI चिपका लिखा · टाइपराइटर अक्षर · चिप */
html body #p-set:has(.smn-bar) h2.sec[data-smn]{display:none}
html body #p-set .lock>div{display:flex;flex-direction:column;gap:2px;min-width:0}
html body #p-set .lock b{word-break:break-all;font-size:17px}
html body textarea.inp,html body textarea{font-family:inherit!important;line-height:1.45}
html body #p-set .setnav button,html body #p-set .snav button{min-height:36px}
/* ── सब काम (मेन्यू) ── मतलब-लाइन 2 लाइन तक */
html body .smn-t small,html body .hm-t small{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
/* ── लॉगिन ── */
html body #lock .lgsub,html body #lock .lghint{font-size:15px!important}


/* ── दिन का हिसाब ── सार में खाली जगह नहीं: आख़िरी अकेला खाना पूरी चौड़ाई */
html body .obrief .ob-g>div:last-child:nth-child(odd){grid-column:1/-1}
/* उधार की खाली हालत छोटी · ₹0 का नारंगी कार्ड शांत */
html body #p-udhar .empty{padding:14px 10px!important}
html body #p-udhar .kpi.hero.spl-z{background:var(--surface)!important;color:var(--ink)!important;box-shadow:var(--shadow)}
html body #p-udhar .kpi.hero.spl-z span,html body #p-udhar .kpi.hero.spl-z b{color:var(--ink)!important}
/* मोबाइल/नाम खाली हों तो चिह्न छिपे — लिखा पूरा दिखे */
html body #bcust label:has(input:placeholder-shown) .ic{display:none!important}


/* ── खोज में न मिला ── "नया सामान जोड़ें" पूरी चौड़ाई, साफ़ */
html body #grid:has(>.empty) .card.addnew{grid-column:1/-1;display:flex;flex-direction:row;align-items:center;gap:10px;min-height:64px;padding:8px 12px}
html body #grid:has(>.empty) .card.addnew .tile{width:48px;height:48px;flex:none;border-radius:12px}
/* ── लॉगिन ── "मालिक लॉगिन" साफ़ बटन */
html body #lock [data-lg="to-owner"]{display:inline-flex;align-items:center;justify-content:center;min-height:40px;padding:6px 16px;border-radius:99px;border:1.5px solid var(--line);background:var(--surface);text-decoration:none;font-weight:700;font-size:14px}


/* ── ट्रे दोनों थीम में पढ़ने लायक ── अँधेरी थीम में सफ़ेद पंक्ति पर सफ़ेद लिखा था */
html body #ctray{background:var(--surface)!important;color:var(--ink)!important;border-color:var(--line)!important}
html body #ctray .cth{background:color-mix(in srgb,var(--haldi,#ff7a1a) 12%,var(--surface))!important;color:var(--ink)!important}
html body #ctray .ctr{background:var(--surface)!important;color:var(--ink)!important;border-color:var(--line)!important}

html body #ctray .ctn b,html body #ctray .ctq b,html body #ctray .cta{color:var(--ink)!important}
html body #ctray .ctn small{color:var(--muted)!important}
html body #ctray .ctq{background:var(--surface)!important;border-color:var(--line)!important}
html body #ctray .ctq button{color:var(--leaf)!important;background:transparent!important}
html[data-theme="dark"] body #ctray .ctr.ctbig{background:color-mix(in srgb,var(--leaf,#4f46e5) 10%,var(--surface))!important}
html[data-theme="dark"] body #ctray .ctr.ctbig,html[data-theme="dark"] body #ctray .ctr.ctbig .ctn b,html[data-theme="dark"] body #ctray .ctr.ctbig .cta,html[data-theme="dark"] body #ctray .ctr.ctbig .ctq b{color:var(--ink)!important}
html[data-theme="dark"] body #ctray .ctr.ctbig .ctn small{color:var(--warn-ink,#ffb35c)!important}
@media (prefers-color-scheme:dark){
html:not([data-theme="light"]) body #ctray .ctr.ctbig{background:color-mix(in srgb,var(--leaf,#8b85ff) 10%,var(--surface))!important}
html:not([data-theme="light"]) body #ctray .ctr.ctbig,html:not([data-theme="light"]) body #ctray .ctr.ctbig .ctn b,html:not([data-theme="light"]) body #ctray .ctr.ctbig .cta,html:not([data-theme="light"]) body #ctray .ctr.ctbig .ctq b{color:var(--ink)!important}
html:not([data-theme="light"]) body #ctray .ctr.ctbig .ctn small{color:var(--warn-ink,#ffb35c)!important}}
/* उजली थीम में बड़ी पंक्ति वैसी ही (गहरी #111827 लिखावट, नारंगी-सफ़ेद पट्टी — 02-12 का नियम) */


/* ── टाइल का मालिक-वाला लिखा ── "खरीद भाव नहीं" शांत स्लेटी, "रेट बाकी" साफ़ पीला निशान */
html body .grid .card .mg[class="mg"]{color:var(--muted)!important;font-weight:600;font-size:11px}
html body .grid .card .pr:not(:has(b)){display:inline-block;width:max-content;margin-top:2px;padding:1px 8px;border-radius:6px;background:var(--warn-bg,#fff4e0);color:var(--warn-ink,#9a4d00)!important;font-size:12px;font-weight:800}
/* ── श्रेणी-पट्टी: श्रेणियाँ और काम के बटन (कम स्टॉक, एक्सपायरी, टॉप, लिस्ट) के बीच साफ़ लकीर ── */
html body #cats [data-flt="low"]{margin-left:12px;position:relative;overflow:visible}
html body #cats [data-flt="low"]::before{content:"";position:absolute;left:-8px;top:6px;bottom:6px;width:2px;border-radius:2px;background:var(--line)}
/* ── दिन का हिसाब: रास्ते का नक्शा छोटा ── */
html body #p-day .mmap .dmini{max-height:110px}
/* ── लोकेशन: सवाल और दोनों बटन एक पंक्ति ── */
html body #p-route .seg{display:flex!important;flex-wrap:wrap;align-items:center;gap:6px}
html body #p-route .seg .note{flex:1 1 160px}
html body #p-route .rctl button,html body #p-route button.lnk{min-height:32px;min-width:32px}
/* ── आज के बिल: तारीख के खाने छोटे, पंक्ति में ── */
html body .bf-d{display:inline-flex;align-items:center;gap:4px;font-size:12px}
html body .bf-d input{max-width:136px;font-size:13px!important;padding:4px 6px!important;min-height:34px}


/* ══ बिलिंग v2 (docs/बिलिंग-स्क्रीन-v2-प्रॉम्प्ट-04-12.txt) ══ */
/* ट्रे छोटी: बड़ी पंक्ति 56px फोटो, बाकी 44px, सूची ≤28% */
html body #ctray .ctl{max-height:min(28vh,230px)!important;transition:max-height .2s ease,opacity .2s ease}
html body #ctray .cth{min-height:0;padding:5px 10px!important;font-size:13px}
html body #ctray .cth button{min-height:28px;padding:2px 10px;font-size:12px}
html body #ctray .ctr{min-height:44px;padding:3px 8px!important;column-gap:8px}
html body #ctray .ctr .cti{width:40px!important;height:40px!important;font-size:20px!important;border-radius:10px}
html body #ctray .ctr.ctbig{grid-template-columns:56px 1fr auto 30px!important;min-height:0!important;padding:6px 8px!important;row-gap:2px!important}
html body #ctray .ctr.ctbig .cti{width:56px!important;height:56px!important;font-size:26px!important;border-radius:12px}
html body #ctray .ctr.ctbig .ctn b{font-size:13.5px!important;line-height:17px}
html body #ctray .ctr.ctbig .ctn small{font-size:12px!important}
html body #ctray .ctr.ctbig .ctq button{width:32px!important;height:30px!important;font-size:18px!important}
html body #ctray .ctr.ctbig .cta{font-size:15px!important}
html body #ctray .ctr .ctq button{min-width:30px;min-height:30px}
html body #ctray .ctx{width:30px;height:30px;min-height:30px}
/* स्क्रॉल करते समय ट्रे सिमटे — सिर्फ़ ऊपर की पट्टी; रुकते ही लौटे */
html.spl-scr body #ctray .ctl{max-height:0!important;opacity:0;overflow:hidden}
/* नीचे का "बिल बनाएँ" पतला, एक पंक्ति */
html body #cartbar .cartbtn{padding:8px 16px!important;min-height:54px;border-radius:16px}
html body #cartbar .cartbtn .t{font-size:22px!important}
html body #cartbar .cartbtn .c{font-size:12px!important;line-height:14px}
html body #cartbar{padding-top:6px!important;padding-bottom:calc(8px + env(safe-area-inset-bottom,0px))!important}

/* खोज-पॉपअप: नतीजे छोटी टाइलों में, 4 कॉलम, सफ़ेद पट्टी */
html.spl-q body #p-bill .modes,html.spl-q body #p-bill .greet,html.spl-q body #p-bill #cats,html.spl-q body #p-bill #cats2{display:none!important}
html.spl-q body #p-bill #grid{grid-template-columns:repeat(4,minmax(0,1fr))!important;gap:5px!important;background:var(--surface);border-radius:18px;padding:6px;margin-top:6px;box-shadow:0 10px 30px rgba(20,22,43,.14),0 0 0 1px var(--line);animation:splpop .16s ease}
@keyframes splpop{from{opacity:.4;transform:translateY(-6px)}to{opacity:1;transform:none}}
html.spl-q body #p-bill #qtip{margin:6px 2px 0;font-size:12.5px;font-weight:700}
html.spl-q body #grid .card{border-radius:12px!important;box-shadow:none!important;border:1px solid var(--line);min-height:0!important;padding-bottom:4px}
html.spl-q body #grid .card .tile{height:62px!important;min-height:0!important;aspect-ratio:auto!important;border-radius:11px 11px 0 0}
html.spl-q body #grid .card .tile img{object-fit:cover}
html.spl-q body #grid .card .tile .em{font-size:26px!important}
html.spl-q body #grid .card .tbr{display:none!important}
html.spl-q body #grid .card .nm{font-size:10.5px!important;line-height:13px!important;-webkit-line-clamp:2!important;margin:3px 5px 0!important;padding:0!important}
html.spl-q body #grid .card .pr{font-size:12.5px!important;margin:1px 5px 0!important;padding:0!important}
html.spl-q body #grid .card .pr b{font-size:13px!important}
html.spl-q body #grid .card .sz,html.spl-q body #grid .card .mg,html.spl-q body #grid .card .stk,html.spl-q body #grid .card .xp,html.spl-q body #grid .card .addb,html.spl-q body #grid .card .en,html.spl-q body #grid .card .off,html.spl-q body #grid .card s{display:none!important}
/* 🎨 06-12 डिज़ाइन-जाँच (tests/layout.py): छूने की जगह ≥28-32px */
html body .sb-who .sb-pend.sm button{min-height:32px!important;padding:5px 10px!important}html body .sb-pend .spx{min-width:30px;min-height:30px!important;justify-content:center}
html body .ff-sh .ff-nv{min-height:32px;padding:6px 11px!important}
html.spl-q body #grid .card .cstep{height:32px!important;margin:3px 3px 0!important}html.spl-q body #grid .card .cstep button{width:28px!important;min-width:28px;height:32px!important;font-size:19px!important}html.spl-q body #grid .card .cstep b{min-width:18px;font-size:13px}
html.spl-q body #grid .card .plus,html.spl-q body #grid .card .qbadge{transform:scale(.8);transform-origin:top right}
html.spl-q body #grid .card.addnew{grid-column:1/-1;flex-direction:row;min-height:52px!important}
html.spl-q body #grid .card.addnew .tile{width:44px;height:44px!important;border-radius:10px}


/* ── भुगतान शीट (2) ── एडिट/फोटो/WhatsApp/प्रिंट एक पतली पंक्ति · UPI पता साफ़ */
html body .sheet .sb-act4{gap:5px!important}
html body .sheet .sb-act4 button{min-height:46px!important;padding:4px 2px!important;font-size:12px!important;border-radius:12px!important}
html body .sheet .sb-act4 button i{font-size:17px!important;font-style:normal}
html body .ppc-upi{font-size:12.5px!important;color:var(--ink)!important;opacity:.85;word-break:break-all}
/* ── बाज़ार खरीद ── मुख्य बटन ऐप के मुख्य रंग में */
html body .mk-new{background:linear-gradient(135deg,var(--hdr2,#4338ca),var(--hdr3,#7c3aed))!important;color:#fff!important;box-shadow:0 6px 18px rgba(67,56,202,.28)!important}
html body .mk-new small{color:rgba(255,255,255,.85)!important}
/* ── आज के बिल ── ₹0 वाले आँकड़े फीके, असली आँकड़े उभरें */
html body #p-bills .spl-z0 b{color:var(--muted)!important;font-weight:600}
html body #p-bills .spl-z0{opacity:.75}


/* ══ तीसरा दौर (04-12 दोपहर) ══ */
/* श्रेणी-पट्टी का आख़िरी चिप आधा न दिखे — किनारे पर धुंधलापन */
html body #p-bill #cats,html body #p-bill #cats2{-webkit-mask-image:linear-gradient(90deg,#000 calc(100% - 26px),transparent);mask-image:linear-gradient(90deg,#000 calc(100% - 26px),transparent);padding-right:22px}
/* अँधेरी थीम में टाइल का रंगीन हिस्सा कम चटक */
html[data-theme="dark"] body .grid .tile.art:not(.hasimg){filter:saturate(.78) brightness(.9)}
@media (prefers-color-scheme:dark){html:not([data-theme="light"]) body .grid .tile.art:not(.hasimg){filter:saturate(.78) brightness(.9)}}
/* फास्ट फूड शीट: ₹0 वाली पट्टी छिपे · लंबे निर्देश छोटे · खाली बिल पर नीचे का बटन नहीं */
html body .ff-stat.spl-z{display:none!important}
html body #mtBody>p.note,html body #ffMore>p.note{font-size:11.5px!important;line-height:15px;opacity:.85}
html body .ff-sh #ffFoot:has(.ff-go[disabled]){display:none!important}
/* डिस्पोज़ल: खाली हालत साफ़ और बीच में */
html body #dpBody>p.note{text-align:center;padding:22px 10px;border:1.5px dashed var(--line);border-radius:16px;margin:8px 0;font-size:14px}
html body .dp-top>span{font-size:12px}
/* माल आया: "पिछली ₹100 /पीस" एक पंक्ति */
html body #p-kharid .card .pr{font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
/* रिपोर्ट: भुगतान-बाकी कार्ड का किनारा पीला-नारंगी, बिल-चिप गहरे अक्षर */
html body .card2[style*="7c3aed"]{border-color:var(--haldi,#ff7a1a)!important}
html body .sb-pend button{background:var(--warn-bg,#fff4e0)!important;color:var(--warn-ink,#9a4d00)!important;border:1.5px solid color-mix(in srgb,var(--haldi,#ff7a1a) 45%,transparent)!important;font-weight:800}
/* लोकेशन: नक्शे के बटन + − से न टकराएँ (दाएँ ऊपर, छोटे) · लंबे तकनीकी संदेश छोटे */
html body .rctl{top:8px!important;right:8px!important;gap:4px!important}
html body .rctl button{padding:5px 8px!important;font-size:11.5px!important;min-height:30px}
html body #p-route .card2>.note{font-size:12px!important;line-height:16px}
/* हर टैब की खाली हालत एक जैसी: बीच में, फीका, ऊपर चिह्न */
html body .empty{text-align:center;color:var(--muted);padding:18px 10px!important;font-size:14px;line-height:20px}
html body .mk-list .empty::before{content:"🛍️";display:block;font-size:34px;line-height:1.2;margin-bottom:4px}
/* खाता-शीट: तकनीकी लाइनें छोटी */
html body .updmsg{font-size:11.5px!important}
html body .sheet p.note:has(+ [data-prngo]){font-size:11px!important;opacity:.7}
/* लॉगिन: अंक-पैड थोड़ा छोटा, सब ऊपर की खाली जगह में ठीक */
html body #lock .pad button,html body #lock .pad [data-k]{min-height:58px}
/* खोज में न मिला: "क्या आपका मतलब…" */
html body .spl-sug{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin:2px 0 8px}
html body .spl-sug b{width:100%;text-align:center;font-size:13px;color:var(--muted);font-weight:700}
html body .spl-sug button{border:1.5px solid var(--line);background:var(--surface);color:var(--ink);border-radius:99px;padding:6px 12px;font:inherit;font-size:13.5px;font-weight:700;min-height:36px}
/* भुगतान शीट (अँधेरी थीम): बिल का कागज़ चमके नहीं — हल्की छाया */
html[data-theme="dark"] body .paper.pp-c{box-shadow:0 0 0 1px #2a2d43}
@media (prefers-color-scheme:dark){html:not([data-theme="light"]) body .paper.pp-c{box-shadow:0 0 0 1px #2a2d43;filter:brightness(.96)}}


/* ── 🔔 नाम-गोले पर लाल गिनती (पुराने बाकी बिल / हटाए सामान) · शीट में सूचनाएँ ── */
html body #who[data-n]::before{content:attr(data-n);position:absolute;left:-4px;top:-4px;min-width:18px;height:18px;padding:0 4px;box-sizing:border-box;border-radius:99px;background:#e11d48;color:#fff;font-size:11px;font-weight:800;line-height:18px;text-align:center;box-shadow:0 0 0 2px var(--hdr1,#1e1b4b);z-index:2}
html body .sb-who{margin:4px 0 10px;padding:10px;border-radius:16px;background:var(--surface2,#f2f3ee);display:grid;gap:4px}
html body .sb-who h4{margin:0 0 4px;font-size:15px}
html body .sb-who .sb-pend{margin:0}

/* ── संदेश (toast) ── ट्रे/बटन न ढके: ऊपर, हेडर के नीचे; छोटा */
html body .toast{top:calc(var(--hdrH,150px) + 8px)!important;bottom:auto!important;width:max-content;max-width:min(92vw,460px)!important;font-size:13.5px!important;padding:8px 14px!important;border-radius:14px!important;pointer-events:none}

/* ── तैरता "बिलिंग" गोला ── छोटा, कम ढके */
html body #bfab{width:56px!important;height:56px!important;right:12px!important;opacity:.96}
html body #bfab svg{width:24px;height:24px}html body #bfab span{font-size:10px!important}
html body:has(input:focus,textarea:focus,select:focus) #bfab{display:none!important}

/* ── छोटे लिखे को पढ़ने लायक ── */
html body .pill,html body .note small{font-size:max(11px,1em)}

/* 🎨 06-12: खाली हालत — चित्र ऊपर गोले में (पहले 🛒 लिखे पर चढ़ जाता था), हर टैब का अपना चित्र */
html body .empty{position:relative;padding:16px 12px 14px!important}
html body .empty::before{content:var(--ei,"🛒");position:static!important;transform:none!important;display:grid;place-items:center;width:56px;height:56px;margin:0 auto 8px;border-radius:50%;
  background:color-mix(in srgb,var(--accent,#ef5a0a) 12%,var(--surface));font-size:28px;opacity:1}
html body #p-udhar .empty{--ei:"📒"}html body #p-bills .empty{--ei:"🧾"}html body #p-mkt .empty,html body #p-kharid .empty{--ei:"🛍️"}html body #p-stock .empty{--ei:"📦"}
html body #p-report .empty{--ei:"📊"}html body #p-day .empty{--ei:"🌙"}html body #p-label .empty{--ei:"🏷️"}html body .sheet .empty{--ei:"🔎"}
html body .xpb.dead{color:#fff!important}html body .card .tile .em{color:#1e293b}
/* 🌙 06-12 (tests/layout.py रंग-जाँच): हाथ से चुनी अँधेरी थीम में भी वही अँधेरे रंग जो फोन की अँधेरी थीम में */
:root[data-theme="dark"]{--accent:#ff8a3d;--accent-2:#ffb067;--accent-bg:#3a2112;--bg:#000000;--chili:#ff6961;--chili-bg:#3a1513;--chip-bg:#2a2a2e;--glass:rgba(0,0,0,.6);--glow:rgba(139,133,255,.3);--grad:linear-gradient(135deg,#ff9a52 0%,#f06418 55%,#d94c06 100%);--haldi:#ff9440;--haldi-ink:#1f0d00;--hdr:linear-gradient(135deg,#070d1a 0%,#13264a 100%);--hdr-solid:#0b1630;--hdr1:#0f0d2e;--hdr2:#2e2a8a;--hdr3:#5b21b6;--ink:#f5f5f7;--leaf:#30d158;--leaf-bg:#11301d;--leaf-ink:#00180a;--line:#38383a;--muted:#9a9aa1;--ok-bg:#0f2e1a;--shadow:0 1px 1px rgba(0,0,0,.5),0 8px 24px rgba(0,0,0,.55);--sky:#64a8ff;--sky-bg:#10233d;--surface:#1c1c1e;--surface2:#2a2a2e;--tl1:30%;--tl2:20%;--ts:40%;--violet:#c4b0ff;--violet-bg:#261d3d;--warn-bg:#3a2a12;--warn-ink:#ffb35c;color-scheme:dark}
html[data-theme="dark"] body .xpb.chk{background:#312e81!important;color:#e0e7ff!important}
html[data-theme="dark"] body .xpb.dead{background:#dc2626!important;color:#fff!important}
html[data-theme="dark"] body .xpb{background:#3a2a12;color:#fcd34d}
html[data-theme="dark"] body .ob-g>div{background:color-mix(in srgb,#16a34a 12%,var(--surface))!important}
html[data-theme="dark"] body .ob-g span,html[data-theme="dark"] body .ob-g small{color:var(--muted)!important}
html[data-theme="dark"] body .ob-g b{color:var(--ink)!important}
html[data-theme="dark"] body .ff-sh .mt-h b,html[data-theme="dark"] body .mt-h b{color:#fff!important}
html[data-theme="dark"] body details summary b[style*="b42318"],html[data-theme="dark"] body .sl-prn summary b{color:#fca5a5!important}
html[data-theme="dark"] body .srp-e{background:color-mix(in srgb,var(--ink) 7%,var(--surface))!important;color:var(--muted)!important}
html[data-theme="dark"] body .spc-r{background:var(--surface)!important}
html[data-theme="dark"] body .spc-r.bad{background:color-mix(in srgb,#dc2626 12%,var(--surface))!important}
html[data-theme="dark"] body .spc-ed{background:color-mix(in srgb,#6366f1 18%,var(--surface))!important}
html[data-theme="dark"] body .sb-who{background:var(--surface2)!important}
html[data-theme="dark"] body .sl2-c{background:var(--surface2)!important}
html[data-theme="dark"] body .sl2-c.on{background:var(--accent-bg)!important}
html[data-theme="dark"] body #ltray .lt-h{background:var(--warn-bg)!important;border-color:var(--line)!important}
html[data-theme="dark"] body .paper .ppc-upi,html[data-theme="dark"] body .paper .note,html[data-theme="dark"] body .paper small{color:#475569!important}
html[data-theme="dark"] body .sb-ok{color:#86efac!important;background:#14532d!important}
html[data-theme="dark"] body .sb-pend{background:var(--warn-bg)!important;color:var(--warn-ink)!important;border-color:#b45309!important}
html[data-theme="dark"] body .sb-pend .note,html[data-theme="dark"] body .sb-pend small{color:var(--warn-ink)!important;opacity:.85}
@media (prefers-color-scheme:dark){
html:not([data-theme="light"]) body .xpb.chk{background:#312e81!important;color:#e0e7ff!important}
html:not([data-theme="light"]) body .xpb.dead{background:#dc2626!important;color:#fff!important}
html:not([data-theme="light"]) body .xpb{background:#3a2a12;color:#fcd34d}
html:not([data-theme="light"]) body .ob-g>div{background:color-mix(in srgb,#16a34a 12%,var(--surface))!important}
html:not([data-theme="light"]) body .ob-g span,html:not([data-theme="light"]) body .ob-g small{color:var(--muted)!important}
html:not([data-theme="light"]) body .ob-g b{color:var(--ink)!important}
html:not([data-theme="light"]) body .ff-sh .mt-h b,html:not([data-theme="light"]) body .mt-h b{color:#fff!important}
html:not([data-theme="light"]) body details summary b[style*="b42318"],html:not([data-theme="light"]) body .sl-prn summary b{color:#fca5a5!important}
html:not([data-theme="light"]) body .srp-e{background:color-mix(in srgb,var(--ink) 7%,var(--surface))!important;color:var(--muted)!important}
html:not([data-theme="light"]) body .spc-r{background:var(--surface)!important}
html:not([data-theme="light"]) body .spc-r.bad{background:color-mix(in srgb,#dc2626 12%,var(--surface))!important}
html:not([data-theme="light"]) body .spc-ed{background:color-mix(in srgb,#6366f1 18%,var(--surface))!important}
html:not([data-theme="light"]) body .sl2-c{background:var(--surface2)!important}
html:not([data-theme="light"]) body .sl2-c.on{background:var(--accent-bg)!important}
html:not([data-theme="light"]) body #ltray .lt-h{background:var(--warn-bg)!important;border-color:var(--line)!important}
html:not([data-theme="light"]) body .paper .ppc-upi,html:not([data-theme="light"]) body .paper .note,html:not([data-theme="light"]) body .paper small{color:#475569!important}
html:not([data-theme="light"]) body .sb-ok{color:#86efac!important;background:#14532d!important}
html:not([data-theme="light"]) body .sb-pend{background:var(--warn-bg)!important;color:var(--warn-ink)!important;border-color:#b45309!important}
html:not([data-theme="light"]) body .sb-pend .note,html:not([data-theme="light"]) body .sb-pend small{color:var(--warn-ink)!important;opacity:.85}
html:not([data-theme="light"]) body .sb-who{background:var(--surface2)!important}}
/* ── 🎨 06-12-2026 डिज़ाइन-जाँच (हर स्क्रीन 360/412, उजली+अँधेरी) ── */
/* --card कहीं बना ही नहीं था → var(--card,#fff) अँधेरी थीम में सफ़ेद पट्टी (फास्ट फूड शीट, तारीख के खाने, गल्ला…) */
:root{--card:var(--surface,#fff)}
/* तारीख के खाने अँधेरी थीम में भी साफ़ */
html[data-theme="dark"] body input[type=date],html[data-theme="dark"] body input[type=month]{color-scheme:dark}
@media (prefers-color-scheme:dark){html:not([data-theme="light"]) body input[type=date],html:not([data-theme="light"]) body input[type=month]{color-scheme:dark}}
/* नारंगी "बिलिंग" गोला: बीच-दाएँ लिखाई/रकम ढकता था → नीचे कोने में, थोड़ा छोटा; नीचे स्क्रॉल करते समय हट जाए, रुकते ही लौटे (iPhone जैसा) */
html body #bfab{width:52px!important;height:52px!important;right:12px!important;bottom:calc(16px + env(safe-area-inset-bottom,0px))!important;transition:transform .25s ease,opacity .25s ease;box-shadow:0 6px 18px rgba(0,0,0,.28)}
html body #bfab svg{width:22px;height:22px}
html.spl-fab-away body #bfab{transform:translateY(90px);opacity:0;pointer-events:none}
/* खोज चालू हो तो "नया बिल" कार्ड नतीजे न ढके (नियम 13) */
html.spl-q body #sbbFlash{display:none!important}
/* 📐 08-12 कसा रूप — बिलिंग ग्रिड (docs/कसा-हुआ-रूप-प्रॉम्प्ट-08-12.txt): कार्ड-रूप, भाव-पंक्ति नीचे सीध में, "+ Add" / "⚖️ तौलें" पिल */
html:not(.spl-q) body #grid.grid .card{border:1px solid var(--line);border-radius:16px;box-shadow:0 2px 10px rgba(30,27,75,.08)}
html:not(.spl-q) body #grid.grid .card.in{border-color:var(--leaf)}
html:not(.spl-q) body #grid.grid .card:not(.in):not(.off) .tile::before{display:none}
html:not(.spl-q) body #grid.grid .card .pr{margin-top:auto;white-space:normal;overflow:visible;padding:4px 6px 7px 8px;align-items:center;row-gap:3px}
html:not(.spl-q) body #grid.grid .card .pr b{white-space:nowrap}
html:not(.spl-q) body #grid.grid .card:not(.off) .pr::after{content:"+ Add";margin-left:auto;height:28px;padding:0 9px;border-radius:9px;background:var(--leaf);color:#fff;font:800 12px/28px var(--f-display,inherit);white-space:nowrap;box-shadow:0 2px 6px rgba(21,128,61,.28)}
html:not(.spl-q) body #grid.grid .card.u-kg:not(.off) .pr::after{content:"⚖️ तौलें"}
html:not(.spl-q) body #grid.grid .card.in:not(.u-kg) .pr::after{display:none}
html[data-theme="dark"]:not(.spl-q) body #grid.grid .card:not(.off) .pr::after{color:var(--leaf-ink,#00180a)}
html:not(.spl-q) body #grid.grid .card .cstep{margin:0 6px 7px}
/* ✨ 12-12 बिलिंग अनुभव (docs/बिलिंग-अनुभव-और-ग्राफिक्स-प्रॉम्प्ट-12-12.txt) */
/* OFF अब फोटो पर फीता — भाव + "+ Add" हमेशा एक लाइन, टाइल बराबर ऊँचाई */
html body .card .tile .offr{position:absolute;left:0;bottom:6px;z-index:3;display:flex;align-items:baseline;gap:4px;max-width:calc(100% - 6px);box-sizing:border-box;padding:3px 7px 3px 6px;border-radius:0 9px 9px 0;background:var(--leaf);color:var(--leaf-ink,#fff);font:800 10.5px/1.1 var(--f-display,inherit);font-style:normal;white-space:nowrap;overflow:hidden;box-shadow:0 2px 6px rgba(0,0,0,.22)}
html body .card .tile .offr s{font-weight:600;font-size:9.5px;opacity:.85;color:inherit!important;margin:0!important}
html:not(.spl-q) body #grid.grid .card .pr s,html:not(.spl-q) body #grid.grid .card .pr .offp:not([style]){display:none!important}
html:not(.spl-q) body #grid.grid .card .pr{flex-wrap:nowrap}
html:not(.spl-q) body #grid.grid .card .pr b{min-width:0;overflow:hidden;text-overflow:ellipsis}
/* फोटो वाली टाइल: फोटो पूरी साफ़ (हल्का किनारा, खाने का सामान पूरा भरे) */
html body #grid .card .tile.hasimg{background:color-mix(in srgb,var(--ink) 4%,var(--surface))}
/* एक पंक्ति की सब टाइलें एक जैसी ऊँची (फोटो 1:1 और बिना फोटो 2.3:1 से बीच में बड़ी खाली जगह बनती थी) */
html:not(.spl-q) body #grid.grid:not(.rows):not(.mela) .card .tile{aspect-ratio:4/3!important}
/* पैकेट की फोटो पूरी दिखे (कटे नहीं) + पीछे उसी फोटो की धुंधली भराई — खाने का सामान पूरा भरे (food) */
html body #grid .card .tile{isolation:isolate}/* फोटो "सिर्फ N पीस"/📍 पट्टी के ऊपर न चढ़े */
html body #grid .card .tile .phbg{position:absolute;inset:-12px;z-index:0;background-size:cover;background-position:center;filter:blur(10px) saturate(1.25);opacity:.5;pointer-events:none}
html body #grid .card .tile.hasimg:not(.food) img{z-index:1;object-fit:contain!important;padding:3px!important;filter:drop-shadow(0 2px 5px rgba(0,0,0,.18))}
html body #grid.rows .card .tile .phbg{display:none}
/* टैप पर हल्का दबना (मज़ा) — कम-हलचल वालों पर नहीं */
@media (prefers-reduced-motion:no-preference){html body #grid .card{transition:transform .12s ease,box-shadow .12s ease}html body #grid .card:active{transform:scale(.965)}}
/* खोज-पॉपअप: छोटे फोन (≤400px) पर 3 कॉलम, बड़ी फोटो, −/＋ टाइल के अंदर */
@media (max-width:400px){html.spl-q body #p-bill #grid{grid-template-columns:repeat(3,minmax(0,1fr))!important}html.spl-q body #grid .card .tile{height:74px!important}}
html.spl-q body #grid .card .cstep{max-width:calc(100% - 6px);box-sizing:border-box}
html.spl-q body #grid .card .tile .offr{bottom:3px;font-size:9.5px;padding:2px 5px}html.spl-q body #grid .card .tile .offr s{display:none!important}
html.spl-q body #grid .card.addnew .pr{display:none!important}
html.spl-q body #grid .card.addnew .nm{align-self:center;margin:0 8px!important;font-size:13px!important;-webkit-line-clamp:1!important}
/* बिल-टाइप (ग्राहक/उधार/संस्था) पट्टी पतली — पहली टाइल ऊपर आए */
html body #p-bill .modes{padding:2px!important;border-radius:11px}
html body #p-bill .modes>button{padding:4px 8px!important;min-height:34px;font-size:13px}
/* ✨ 12-12 दौर 2 (विक्रम जी "सामान जल्दी दिखे"): ऊपर का हिस्सा कसा —
   बिल-टाइप (⭐VIP·📒उधार·🏢संस्था) अब श्रेणी-पट्टी के बाएँ उसी एक लाइन में; बिल-चिप पंक्ति 64→54px */
html body #p-bill:not([hidden]){display:grid;grid-template-columns:auto minmax(0,1fr);column-gap:6px;align-items:center}
html body #p-bill>*{grid-column:1/-1;order:5;min-width:0}
html body #p-bill>#greet,html body #p-bill>#demo{order:1}
html body #p-bill>#modes{order:2;grid-column:1}html body #p-bill>#cats{order:3;grid-column:2}html body #p-bill>#custbox{order:4}
html body #p-bill>#modes:not([hidden]){display:flex!important;width:auto!important;max-width:none!important;margin:0 0 6px!important;gap:1px;padding:2px!important}
html body #p-bill>#modes>button{padding:3px 7px!important;min-height:34px;font-size:12.5px;flex:none;letter-spacing:-.01em}
html body #p-bill>#cats{margin:0 0 6px!important;align-self:center}
html body #btabs.sbb-bar.sbb-bar{height:54px;padding:2px 0 5px!important}
html body #btabs.sbb-bar.sbb-bar #bts{padding:5px 3px 1px}
html body #btabs.sbb-bar.sbb-bar .sbb-ch{padding:2px 7px!important}
html body #btabs.sbb-bar.sbb-bar .sbb-ch>small b{font-size:15px}
html body #btabs.sbb-bar.sbb-bar .sbb-t span{font-size:17px}
/* 🧰 12-12: औज़ार-पैनल — VIP/उधार/संस्था और उप-श्रेणी छिपें, औज़ार पूरी चौड़ाई में बड़ी टाइलें */
html body #p-bill.tl-on>#modes,html body #p-bill.tl-on>#cats2{display:none!important}
html body #p-bill.tl-on>#cats{grid-column:1/-1!important;flex-wrap:wrap!important;overflow:visible!important;-webkit-mask-image:none!important;mask-image:none!important;padding-right:0!important;gap:8px!important}
html body #p-bill.tl-on #cats>.toolbtn{background:var(--leaf)!important;color:var(--leaf-ink)!important;box-shadow:0 3px 10px var(--glow,rgba(0,0,0,.2))!important}
html body #p-bill .tlpanel{flex:1 0 100%;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;animation:tlIn .18s ease-out}
@media (min-width:700px){html body #p-bill .tlpanel{grid-template-columns:repeat(4,minmax(0,1fr))}}
@keyframes tlIn{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}
html body #p-bill .tlpanel>.chip{display:flex!important;flex-direction:column;align-items:flex-start;justify-content:center;gap:2px;min-height:58px!important;margin:0!important;padding:8px 12px!important;border-radius:14px!important;
  white-space:normal!important;text-align:left;font-size:15px!important;font-weight:800;line-height:1.2;background:var(--surface)!important;color:var(--ink)!important;border:1.5px solid var(--line)!important;border-left:5px solid var(--tlc,var(--leaf))!important;box-shadow:var(--shadow)!important}
html body #p-bill .tlpanel>.chip::after{font-size:11.5px;font-weight:600;color:var(--muted);line-height:1.2}
html body #p-bill .tlpanel>.ratechip{--tlc:var(--haldi)}html body #p-bill .tlpanel>.ratechip::after{content:"सामान दबाकर भाव/MRP बदलें"}
html body #p-bill .tlpanel>.lblchip{--tlc:var(--sky)}html body #p-bill .tlpanel>.lblchip::after{content:"सामान दबाएँ, लेबल छापें"}
html body #p-bill .tlpanel>.rkxchip{--tlc:var(--leaf)}html body #p-bill .tlpanel>.rkxchip::after{content:"खाना-वार गिनती, जगह बदलें"}
html body #p-bill .tlpanel>.sudchip{--tlc:var(--chili)}html body #p-bill .tlpanel>.sudchip::after{content:"नाम/फोटो/भाव की कमियाँ ठीक करें"}
html body #p-bill .tlpanel>.chip:active{transform:scale(.97)}
/* 💻 लैपटॉप (≥1100px): खोज-पंक्ति और बिल-चिप पंक्ति एक ही लाइन में — ऊपर ~55px बचे */
@media (min-width:1100px){
html body header.px{display:grid;grid-template-columns:minmax(0,1fr) auto;column-gap:12px;align-items:center}
html body header.px>*{grid-column:1/-1;min-width:0}
html body header.px>#sbar{grid-column:1}
html body header.px>#btabs.sbb-bar.sbb-bar{grid-column:2;max-width:46vw;min-width:0}
}
/* 🥬 12-12 रात (विक्रम जी, सब्ज़ी बोर्ड): भाव कभी "…"/"⁝" नहीं — भाव पूरा, इकाई उसके नीचे छोटी, "⚖ तौलें" उसी सीध में */
html body .grid .card .pr .pv{display:inline-flex;flex-direction:column;align-items:flex-start;flex:none;min-width:0;line-height:1.05}
html body .grid .card .pr .pu{font-size:10.5px;font-weight:700;color:var(--muted);white-space:nowrap;letter-spacing:0}
html body #grid.rows .card .pr .pv,html.spl-q body #grid .card .pr .pv{flex-direction:row;align-items:baseline;gap:3px}
html:not(.spl-q) body #grid.grid .card .pr b{flex:none;overflow:visible;text-overflow:clip;font-size:15px}
html:not(.spl-q) body #grid.grid .card .pr{gap:0 4px}
html:not(.spl-q) body #grid.grid .card.u-kg:not(.off) .pr::after{content:"⚖ तौलें";padding:0 6px;font-size:11px;flex:none}
html:not(.spl-q) body #grid.grid .card.u-kg .pr{padding-right:5px;padding-left:7px}
html body .grid .card .pr .nopr{font-style:normal;font-size:12px;font-weight:700;color:var(--muted);opacity:.75}
html body .grid .card.off .pr:has(.nopr){background:none!important;padding-left:8px}
html body #cats2 .chip .subx{font-style:normal;font-size:11px;opacity:.75;margin-left:2px}
html body .qpop .qn .qrt{font-weight:800;color:var(--ink)}
html:not(.spl-q) body #grid.grid .card.addnew .pr::after{display:none}/* "नया सामान" कार्ड पूरा ही बटन है — कटा "+ A" नहीं */
/* ===== 15-12 🎨 बिलिंग-प्रीमियम-रूप (विक्रम जी: "ऑर्डर-पेज जैसा प्रीमियम" — मॉकअप पर हाँ 15-12) =====
   सिर्फ़ html.prem पर (SPL.prem — फोन में se_prem="0" = 🎨 पुराना रूप, 📱 फोन की सेहत से)। सिर्फ़ दिखावट: टाइल का ढाँचा, फोटो,
   नाम/भाव, बिल में जुड़ना, छपाई — कुछ नहीं बदलता। 🔒 तम्बाकू टाइल (.card.tob) वैसी ही। 🪶 हल्का मोड = न छाया न धुंध।
   ब्योरा docs/बिलिंग-प्रीमियम-रूप-प्रॉम्प्ट-15-12.txt; झलक tests/premroop.py */
/* ── 1. बिलिंग ग्रिड की टाइल ── */
html.prem body #grid .card:not(.tob){border-radius:16px!important;border:1px solid var(--line)!important;background:var(--surface)!important;
  box-shadow:0 1px 2px rgba(16,24,20,.06),0 4px 14px rgba(16,24,20,.07)!important;overflow:hidden}
html.prem[data-theme="dark"] body #grid .card:not(.tob){box-shadow:none!important}
@media (prefers-color-scheme:dark){html.prem:not([data-theme="light"]) body #grid .card:not(.tob){box-shadow:none!important}}
/* सिर्फ़ फोटो वाली टाइल फ्रेम में; art() वाली (बिना फोटो/नेट नहीं) टाइल जैसी है वैसी */
/* बिल में जुड़ा = हरा घेरा वैसा ही दिखे (कसा रूप/12-12 जैसा) */
html.prem body #grid .card:not(.tob).in{border-color:var(--leaf)!important;box-shadow:0 0 0 2px var(--leaf),0 8px 18px -8px color-mix(in srgb,var(--leaf) 55%,transparent)!important}
html.prem.se-lite body #grid .card:not(.tob).in{box-shadow:0 0 0 2px var(--leaf)!important}
html.prem body #grid .card:not(.tob) .tile.hasimg{margin:6px 6px 0!important;border-radius:12px!important;overflow:hidden!important;width:auto!important}
html.prem body #grid .card:not(.tob) .tile.hasimg{background:color-mix(in srgb,var(--ink) 4%,var(--surface))!important}
html.prem body #grid .card:not(.tob) .tile .phbg{inset:-14%!important;filter:blur(14px) saturate(1.1)!important;opacity:.55!important}
html.prem body #grid .card:not(.tob) .tile.hasimg:not(.food) img{inset:3%!important;width:94%!important;height:94%!important;padding:0!important;object-fit:contain!important;
  filter:drop-shadow(0 2px 5px rgba(0,0,0,.14))!important}
html.prem body #grid .card:not(.tob) .tile.food img{object-fit:cover!important}
html.prem body #grid .card:not(.tob) .nm{font-size:12.5px!important;line-height:1.22!important;font-weight:700!important;letter-spacing:.1px}
html.prem body #grid .card:not(.tob) .pr .pv b,html.prem body #grid .card:not(.tob) .pr>b{font-size:15px!important;font-weight:900!important;font-variant-numeric:tabular-nums}
html.prem body #grid .card:not(.tob) .pr s{font-size:11px!important;color:var(--muted)!important}
/* "+ Add" (कसा रूप में .pr::after): ऑर्डर-पेज जैसा सफ़ेद पिल, हरी किनारी — बिल में जुड़ा = भरा हरा स्टेपर (वैसा ही) */
html.prem:not(.spl-q) body #grid.grid .card:not(.tob):not(.off) .pr::after{background:var(--surface)!important;color:var(--leaf)!important;border:1.5px solid var(--leaf);
  height:30px!important;line-height:27px!important;padding:0 10px!important;border-radius:10px!important;font-weight:900!important;box-sizing:border-box;
  box-shadow:0 1px 3px color-mix(in srgb,var(--leaf) 28%,transparent)!important}
html.prem.se-lite:not(.spl-q) body #grid.grid .card:not(.tob):not(.off) .pr::after{box-shadow:none!important}
html.prem body #grid .card:not(.tob) .addb{background:var(--surface)!important;color:var(--leaf)!important;border:1.5px solid var(--leaf)!important;border-radius:10px!important;
  min-height:38px!important;font-weight:900!important;letter-spacing:.3px;box-shadow:0 1px 3px color-mix(in srgb,var(--leaf) 25%,transparent)!important}
html.prem body #grid .card:not(.tob) .cstep{border-radius:10px!important;min-height:38px!important;box-shadow:0 2px 6px color-mix(in srgb,var(--leaf) 30%,transparent)}
/* ऑफ़र: फोटो के ऊपर-बाएँ टाँगा हुआ बिल्ला (केसरिया = पैसा), नीचे दाँतेदार किनारी */
html.prem:not(.spl-q) body #grid .card:not(.tob) .tile .offr{left:7px!important;top:0!important;bottom:auto!important;flex-direction:row;gap:0!important;
  padding:3px 6px 3px!important;border-radius:0 0 6px 6px!important;background:var(--accent)!important;color:var(--haldi-ink,#2a1d00)!important;
  font:900 10px/1.1 var(--f-body)!important;box-shadow:0 2px 4px rgba(0,0,0,.18)!important;overflow:visible!important;max-width:none!important;white-space:nowrap!important}
html.prem:not(.spl-q) body #grid .card:not(.tob) .tile .offr s{display:none!important}
html.prem:not(.spl-q) body #grid .card:not(.tob) .tile .offr::after{content:"";position:absolute;left:0;right:0;bottom:-3px;height:4px;
  background:radial-gradient(circle at 3px 4px,var(--accent) 2.6px,transparent 3px) 0 0/6px 4px repeat-x}
html.prem body #grid .card:not(.tob) .stk,html.prem body #grid .card:not(.tob) .rkb{border-radius:99px!important}
/* खोज-पॉपअप की छोटी टाइलें भी वैसी ही, पर कसी */
html.prem.spl-q body #grid .card:not(.tob){border-radius:13px!important}
html.prem.spl-q body #grid .card:not(.tob) .tile.hasimg{margin:4px 4px 0!important;border-radius:10px!important}

/* ── 2. स्कैन-ट्रे और बिल-शीट की पंक्तियों की फोटो: गोल 10px, धुंधली भराई जैसा हल्का पीछा ── */
html.prem body #ctray .cti{overflow:hidden!important}
html.prem body #ctray .cti,html.prem body .sheet .bl-ph,html.prem body .sheet .ln .tile{border-radius:10px!important;
  background:color-mix(in srgb,var(--ink) 5%,var(--surface))!important;box-shadow:inset 0 0 0 1px var(--line)}
html.prem body #ctray{border-radius:18px 18px 0 0!important}

/* ── 3. ⚡ फास्ट फूड / 🥡 डिस्पोज़ल / 🍬 मिठाई शीट की टाइलें ── */
html.prem body .ff-sh .ff-t,html.prem body .dp-sh .ff-t{border-radius:16px!important;border:1px solid var(--line)!important;
  box-shadow:0 1px 2px rgba(16,24,20,.06),0 4px 14px rgba(16,24,20,.07)!important}
html.prem[data-theme="dark"] body .ff-sh .ff-t,html.prem[data-theme="dark"] body .dp-sh .ff-t{box-shadow:none!important}
@media (prefers-color-scheme:dark){html.prem:not([data-theme="light"]) body .ff-sh .ff-t,html.prem:not([data-theme="light"]) body .dp-sh .ff-t{box-shadow:none!important}}
html.prem body .ff-sh .ff-ph{margin:6px 6px 0!important;border-radius:12px!important;overflow:hidden!important}
html.prem body .ff-sh .ff-ph img{object-fit:cover!important}
html.prem body .ff-sh .ff-pr{font-size:15px!important;font-weight:900!important}
html.prem body .ff-sh .ff-add{border-radius:10px!important;min-height:38px!important}
html.prem body .mt-b{border-radius:16px!important;border:1px solid var(--line)!important;background:var(--surface)!important;
  box-shadow:0 1px 2px rgba(16,24,20,.06),0 4px 14px rgba(16,24,20,.07)!important}
html.prem body .mt-b img{border-radius:12px!important;margin:6px 6px 0!important;width:calc(100% - 12px)!important}

/* ── 4. 🪶 हल्का मोड / सस्ता फोन: न छाया, न धुंध, न drop-shadow ── */
html.prem.se-lite body #grid .card:not(.tob),html.prem.se-lite body .ff-t,html.prem.se-lite body .mt-b{box-shadow:none!important}
html.prem.se-lite body #grid .card:not(.tob) .tile .phbg{filter:none!important;opacity:.12!important}
html.prem.se-lite body #grid .card:not(.tob) .tile img{filter:none!important}
@media (prefers-reduced-motion:reduce){html.prem body #grid .card:not(.tob){transition:none!important}}
`;
function addCss(){if($("#spl-css"))return;const st=document.createElement("style");st.id="spl-css";st.textContent=css;document.head.appendChild(st)}

/* ===================== 2) छोटे लिखे शब्द ===================== */
function words(){
  const q=$("#q");if(q&&!q.dataset.spl){q.dataset.spl=1;q.placeholder="🔍 नाम · कोड · बारकोड"}   /* */
  const ph=$("#custPh");if(ph&&ph.placeholder!=="मोबाइल")ph.placeholder="मोबाइल";const nm=$("#custNm");if(nm&&nm.placeholder!=="नाम")nm.placeholder="नाम";   /* */
}
/* हेडर की ऊँचाई → toast उसके नीचे */
/* ⚡ 24-12 (महा-सुधार): हर बदलाव पर नापने की जगह ResizeObserver — ऊँचाई सच में बदले तभी (पहले हर टैप पर पूरा पन्ना नपता था) */
let _hh=-1;const hSet=v=>{v=Math.round(v);if(v!==_hh){_hh=v;document.documentElement.style.setProperty("--hdrH",v+"px")}};
function hdrH(){const h=$("header");if(!h)return;if(!h._ro&&"ResizeObserver"in window){h._ro=new ResizeObserver(E=>{const b=E[0].borderBoxSize;hSet(b&&b[0]?b[0].blockSize:h.getBoundingClientRect().height)});h._ro.observe(h,{box:"border-box"});hSet(h.getBoundingClientRect().height)}else if(!h._ro)hSet(h.getBoundingClientRect().height)}

function qMark(){try{const on=typeof S!=="undefined"&&S&&S.tab==="bill"&&!!String(S.q||"").trim();document.documentElement.classList.toggle("spl-q",on)}catch(e){}}
/* 06-12: नीचे स्क्रॉल = "बिलिंग" गोला हटे, ऊपर/रुकते ही लौटे */
let fabY=window.scrollY||0,fabT=0;window.addEventListener("scroll",()=>{const y=window.scrollY||0,h=document.documentElement;
  if(y>fabY+6&&y>120)h.classList.add("spl-fab-away");else if(y<fabY-6)h.classList.remove("spl-fab-away");fabY=y;clearTimeout(fabT);fabT=setTimeout(()=>h.classList.remove("spl-fab-away"),900)},{passive:true});
/* स्क्रॉल करते समय ट्रे सिमटे */
let scrT=0;window.addEventListener("scroll",()=>{const h=document.documentElement;if(!h.classList.contains("spl-scr"))h.classList.add("spl-scr");clearTimeout(scrT);scrT=setTimeout(()=>h.classList.remove("spl-scr"),700)},{passive:true});
function tabMark(){try{if(typeof S!=="undefined"&&S&&document.documentElement.dataset.tab!==S.tab)document.documentElement.dataset.tab=S.tab}catch(e){}}
function zeroMarks(){$$(".ff-stat").forEach(k=>{const B=[...k.querySelectorAll("b")];k.classList.toggle("spl-z",B.length>0&&B.every(b=>/^[₹\s]*0(\.0+)?%?$/.test(b.textContent.trim())))});$$("#p-bills .kpis>div,#p-bills .kpi").forEach(k=>{const b=k.querySelector("b");k.classList.toggle("spl-z0",!!b&&/^₹?\s*0(\.0+)?$/.test(b.textContent.trim()))});$$("#p-udhar .kpi.hero").forEach(k=>{const b=k.querySelector("b");k.classList.toggle("spl-z",!!b&&/^₹\s*0(\.0+)?$/.test(b.textContent.trim()))})}

/* "क्या आपका मतलब…" — खोज में कुछ न मिले तो मिलते-जुलते नाम (छोटी गलती/आधा शब्द) */
function lev(a,b){if(Math.abs(a.length-b.length)>2)return 9;const d=Array.from({length:a.length+1},(_,i)=>[i]);for(let j=1;j<=b.length;j++)d[0][j]=j;
  for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++)d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));return d[a.length][b.length]}
function sugg(){try{
  if(typeof S==="undefined"||S.tab!=="bill")return;const q=String(S.q||"").trim().toLowerCase();const g=$("#grid");if(!g)return;
  const em=g.querySelector(":scope>.empty");const old=g.querySelector(".spl-sug");
  if(!q||!em||q.length<2){if(old)old.remove();return}
  if(old&&old.dataset.q===q)return;
  const w=q.split(/\s+/).filter(x=>x.length>=2);const sc=[];
  (S.items||[]).forEach(it=>{if(it.active===false)return;const nm=String(it.name||"").toLowerCase();const hi=String(it.hi||"");const words=nm.split(/[^a-z0-9]+/).filter(Boolean);
    let best=9;w.forEach(x=>words.forEach(y=>{const d=lev(x,y.slice(0,Math.max(x.length,y.length>x.length+1?x.length+1:y.length)));if(d<best)best=d}));
    if(hi&&w.some(x=>hi.includes(x)))best=0;if(best<=1||(best<=2&&q.length>=5))sc.push([best,it])});
  sc.sort((a,b)=>a[0]-b[0]);const top=sc.slice(0,6);if(old)old.remove();if(!top.length)return;
  const d=document.createElement("div");d.className="spl-sug";d.dataset.q=q;
  d.innerHTML="<b>क्या आपका मतलब…</b>"+top.map(([,it])=>`<button type="button" data-splq="${String(it.name).replace(/"/g,"&quot;")}">${(window.SE&&SE.capNm?SE.capNm(it.short||it.name):it.name).replace(/</g,"&lt;")}</button>`).join("");
  em.after(d)}catch(e){}}
document.addEventListener("click",e=>{const b=e.target.closest("[data-splq]");if(!b)return;const q=$("#q");if(!q)return;q.value=b.dataset.splq;q.dispatchEvent(new Event("input",{bubbles:true}))});

function boot(){tabMark();qMark();addCss();words();hdrH()}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot);else boot();
/* 🏗️ 24-12 (महा-सुधार चरण 7) — कटी चीज़ें साफ़ */
{const st=document.createElement("style");st.id="spl-2412";st.textContent=`
/* 1. ग्राहक-चिप: 54px की पंक्ति में तीन लाइन कटती थीं ("ग्राहक 1" आधा) → नाम ऊपर, ₹रकम + गिनती एक लाइन में */
html body #btabs.sbb-bar.sbb-bar .sbb-ch{flex:0 0 96px!important;width:96px;max-width:108px;padding:2px 8px!important;gap:0}
html body #btabs.sbb-bar.sbb-bar .sbb-ch>span{line-height:1.25}
html body #btabs.sbb-bar.sbb-bar .sbb-ch>small{flex-direction:row;align-items:baseline;gap:5px;line-height:1.15}
html body #btabs.sbb-bar.sbb-bar .sbb-ch>small i{flex:0 1 auto;min-width:0}
/* 2. ट्रे की फोटो पर "+1" पूरा दिखे */
html body #ctray .cti .ctplus{right:2px!important;bottom:2px!important}
/* 3. ट्रे और नारंगी बिल-पट्टी के बीच से नीचे के कार्ड झाँकते थे */
html body #ctray{box-shadow:0 -6px 24px rgba(15,23,42,.14),0 12px 0 0 var(--surface)!important}
/* 4. खोज-नतीजे: 4 कॉलम में नाम/साइज़ कटता था ("AMUL CHOCOLAT…" तीन जगह एक जैसा) → फ़ोन पर 3 कॉलम, नाम 3 लाइन; छूट सिर्फ़ फोटो पर (दो बार नहीं) */
@media (max-width:479px){html.spl-q.spl-q body #p-bill #grid{grid-template-columns:repeat(3,minmax(0,1fr))!important}html.spl-q.spl-q body #grid .card .tile{height:76px!important}
html.spl-q.spl-q body #grid .card .nm{font-size:12px!important;line-height:14.5px!important;-webkit-line-clamp:3!important}html.spl-q.spl-q body #grid .card .pr{font-size:13.5px!important}html.spl-q.spl-q body #grid .card .pr b{font-size:14.5px!important}}
html.spl-q.spl-q body #grid .card .pr .offp{display:none!important}
/* 5. बाज़ार खरीद हरी, "फोटो से माल" बैंगनी, फास्ट फूड अलग नीला था → सब ऊपर की पट्टी वाला एक ही नील (--hdr) */
html body .mk-head,html body .sicard.sicard,html body .ff-sh.ff-sh:not(.dp-sh) .sh-head.sh-head{background:var(--hdr,linear-gradient(135deg,#0d1a33,#1b3566))!important;box-shadow:0 6px 18px -8px rgba(8,16,40,.5)!important}
html body .mk-head .mk-new.mk-new{background:#fff!important;color:#1e1b4b!important;box-shadow:0 3px 10px rgba(0,0,0,.2)!important}html body .mk-head .mk-new.mk-new small{color:#4b4f6b!important;opacity:1}
/* 5ख. फास्ट फूड की फोटो 100% चौड़ी + 6px हाशिया = कार्ड से 4px बाहर, दायाँ कोना कटा */
html body .ff-sh.ff-sh:not(.dp-sh) .ff-t .ff-ph.ff-ph{width:auto!important;max-width:calc(100% - 12px)}
/* 6. "दिन का हिसाब" फ़ोन पर दो बड़ी लाइन लेता था (ऊपर टैब पर भी यही लिखा है) */
@media (max-width:479px){html body #p-day .daterow h2.sec{font-size:17px;line-height:1.15}}
`;(document.head||document.documentElement).appendChild(st)}
window.addEventListener("resize",hdrH);
/* हल्का: बहुत सारे बदलाव हों तो भी एक फ्रेम में एक बार */
let raf=0;const tick=()=>{raf=0;tabMark();qMark();sugg();words();if(typeof S==="undefined"||S.tab!=="bill"||document.querySelector(".ff-stat"))zeroMarks();hdrH();if(SPL.after)try{SPL.after()}catch(e){}};
new MutationObserver(()=>{if(!raf)raf=requestAnimationFrame(tick)}).observe(document.body||document.documentElement,{childList:true,subtree:true});
})();
