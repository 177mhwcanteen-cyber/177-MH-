# 🧪 कौन-सी फ़ाइल छुई → कौन-सा टेस्ट (14-12-2026 सफ़ाई #15/16)

> **यही असली तालिका है** (24-12 से CLAUDE.md नियम 3 सीधे इसी को मानता है)। नया टेस्ट/मॉड्यूल बनाओ तो यहाँ एक पंक्ति जोड़ो।
> हर टेस्ट `node scripts/build.mjs` के बाद **www की नकल** पर चलाओ, कभी सीधे `web` पर नहीं (packs/org नकली खेप लिखते हैं):
> `rm -rf /tmp/w && cp -r www /tmp/w && mkdir -p /tmp/w/data/items && echo '[]' > /tmp/w/data/items/index.json && python3 tests/<टेस्ट>.py /tmp/w /tmp/sh`
> हर बार: `tests/e2e.py` (हर टैब बिना JS error)। "✅ पूरा टेस्ट पास" आए तभी commit/push।

## हमेशा
| क्या छुआ | टेस्ट |
|---|---|
| कुछ भी | `e2e.py` |
| कोई भी स्क्रीन/बटन/CSS | `a11y.py` (360px + 1280px कसाव) |
| कोई भी रूप/रंग/बटन | `layout.py <www> <shots> --strict` (हर टैब/शीट 360+412, उजली+अँधेरी; छोटा: `ONLY=bill,day VW=360 TH=dark`) |
| बिलिंग कभी न रुके (कोई भी रोक/पुष्टि) | `kabhi.py`, `faisle.py` |

## फ़ाइल / हिस्सा → टेस्ट
| क्या छुआ (फ़ाइल · window नाम) | टेस्ट |
|---|---|
| 🏪 बिलिंग का कोई भी हिस्सा (बिल → भुगतान → कतार, तीनों तरह का नेट, ऐप बीच में बंद) | `din.py` (18 बिल का व्यस्त घंटा) |
| 🔎 समझदार खोज / XYZ में असली सामान (`se-khoj.js` SKO, `se-xyz.js`) | `khojb.py` + `xyz.py`, `polish.py` |
| ⚡ एक दबाव में भुगतान (`se-bill.js` SB.oneTap/holdNow/holdOld) | `ektap.py` + `faisle.py`, `fast.py` |
| 🗄️ पूरा भंडार निजी रिपो में (`se-bhandar.js` SBH) | `bhandar.py` |
| 🛵 ग्राहक-पेज की खोज (`web/order/index.html` fzSet/mScore) | `ordkhoj.py` + `dukan.py`, `rank.py` |
| 📸 फोटो-घर (`se-fghar.js` SFG, `pub/fotoGhar`, ऑर्डर-पेज `MHFG`/fg.json, `scripts/fghar_list.py`) | `fghar.py` + `gallery.py` |
| ☰ मेन्यू / सेटिंग का ढाँचा (`se-menu.js` SMN, मिले बटन `kids`, 📍 क्या कहाँ गया) | `menu.py` |
| लेबल (`se-label.js`) | `label.py` · ढाँचा: `visual.py` |
| लेबल TSPL / छपाई-कतार (`SE.tspl`, `SE.rawPrint`) · 🧻 2UP रोल (`SE.tsplMany`, `se_lcols/se_lcg`) | `lblguard.py` + `lbl2up.py` |
| बिल की छपाई (`se-receipt.js`) | `receipt.py` |
| 2 इंच पर्ची / टोकन / तेज़ पर्ची (`se-slim.js`, `se-fastprint.js` SFP) | `tokprn.py`, `fast.py`, `polish.py` |
| बिल-प्रिंटर Bluetooth जुड़ाव (`BtPrinter keep/lead/warm`, `SE.prnKeep/prnWarm`) | `prnkeep.py` |
| फ़ेवरेट / डैशबोर्ड / पॉइंट / याद / AI चाबी (`se-quick.js` SA) | `quick.py` |
| ऑनलाइन दुकान | `online.py` · तीन दुकानें: `stores.py` · ग्राहक-पेज का बिक्री-क्रम/खोज/टैब-नाम (`web/order/`, `SON.rankCalc`, `rank.json`): `rank.py` · मेन्यू कभी बंद न हो (order-feed शाखा, `scripts/order_feed.py`, Firebase 429): `feed.py` · खोज (ग़लत वर्तनी, syn.json, दुकान-वार, Recent/Popular): `khoj.py` · रसोई "साथ में अक्सर" (rasoi-saath.json, भूल तो नहीं गए, पिछली बार): `saath.py` · घंटी (`se-ring.js` SRG): `ring.py` |
| ऑनलाइन ऑर्डर की पट्टी/पर्ची/सेटल (`se-orail.js` SOR) | `orail.py` |
| फोटो (`SPH`, `se-foto.js` SFT) | `photo.py` · असली फोटो वाली टाइल: `look.py` |
| बारकोड-पहरा / स्कैन-गिनती (`se-bcode.js` SBC) | `bcode.py` |
| बारकोड-नक्शा / स्कैन की रफ़्तार (`se-scx.js` SCX, `findByCode`) | `scanfast.py` + `bcode.py` |
| 📏 सिर्फ़ 1D स्कैन / 2D छलनी (`SE.scanOk`, `SE.is2D/own2D/scanPick/scanUse`, se-platform.js) | `scan1d.py` + `bcode.py` + `scanfast.py` |
| रैक / भाव-पट्टी (`se-rack.js` SRK) | `rack.py` |
| रैक बदलें (`se-rkx.js` SRX) | `rkx.py` |
| खरीद-जाँच (`se-kharid.js` SKJ) | `kharid.py` |
| ख़रीद-रजिस्टर (`scripts/bahi.py`, `SPC.kh`) | `bahi.py` |
| ख़रीद का ताला (`scripts/kharid_lock.py`, kh.vbe.json) | `khlock.py` (+ `bahi.py`) |
| 📋 सामान-पत्री / भाव का इतिहास (`se-patri.js` SPT) | `patri.py` |
| 📸 MRP पक्की करें (`se-mrp.js` SMR) | `mrp.py` (+ `pchk.py`, `aaj.py`) |
| गल्ला / खुले का डिब्बा / कार्टून खरीद / 4 अंक कोड / बिल-गिनती / 🔔 जोखिम-घंटी (`SAU.bell`) / 🔄 गल्ला सौंपना (`SG.handGaps`) | `galla.py` |
| गल्ला लाइव (`SG.liveData/liveHTML/liveDraw`) | `glive.py` |
| GitHub खेप / सामान चढ़ाना (`se-packs.js` SPK) | `packs.py` |
| संस्था-पहरा (`org-guard`, `_org`) | `org.py` |
| 177 → भैरव चालान (`se-transfer.js` STR) | `transfer.py` |
| पहचान-सूची (`se-pehchan.js` SPN) | `pehchan.py` |
| लैपटॉप कैमरा-स्कैन / 🔵 ब्लूटूथ छपाई (`se-desk.js`, `SE.detector`, `web/vendor`) | `scanlap.py` (+ `desk.py`) |
| ऑफ़लाइन कैश (`build.mjs` sw.js) | `sw.py` |
| बिल रद्द की अर्ज़ी / भुगतान बाकी | `cancel.py` |
| Firebase लिखाई/सुनना (`se-delta.js` SDL, mock-firebase) | `delta.py` |
| Firebase पढ़ाई-मीटर (`se-reads.js` SRD) | `reads.py` |
| बिल-सेव / `commitBill` / outbox | `slow.py` + `obq.py` |
| ⏳ रुके बिल / ताले वाला बैकअप (`se-bkp.js` SBK, `scripts/obk.py`) | `bkp.py` (+ `obq.py`, `slow.py`) |
| 📲 ऐप के अंदर से APK (`se-apk.js` SAK) | `apk.py` |
| सब्ज़ी (sx-) सामान / लेबल | `sabji.py`, `sxlbl.py` |
| चार्ट-घर (`se-charts.js` SCH) | `charts.py` |
| भाव जाँच / भाव-पहरा (`se-pchk.js` SPC, `SPC.guard`) | `pchk.py` |
| रिपोर्ट की तारीख-पट्टी / सामान-वार बिक्री (`se-repx.js` SRR, se-items SQ) | `repx.py` |
| बिलिंग ऊपर की पट्टी / कई ग्राहक / भाव-बदले (`se-bbar.js` SBB) | `bbar.py` |
| रिपोर्ट-कार्ड / तालिका-औज़ार / ⚠ ज़रूरी पट्टी (`se-rpt.js` SRP) | `rpt.py` |
| 🌙 रात का हिसाब (`se-night.js` SNT) | `night.py` |
| 📊 आज की रिपोर्ट (`se-aaj.js` SAJ) | `aaj.py` |
| फोन की सेहत (`se-health.js` SHL) | `health.py` |
| अ हिंदी नाम एक फ़ोन में (`SE.hiNm/dnm`, se_hinm) | `hinm.py` |
| ♻️ बंद सामान स्कैन पर चालू (`reviveByCode`, SPN.adopt) | `revive.py` |
| तम्बाकू-तिजोरी (`se-tob.js` STZ) | `tob.py` |
| इन्वेंट्री-केंद्र (`se-inv.js` SIV, 🔟 रोज़ 10 की गिनती) | `inv.py` |
| 💡 सलाह (`se-salah.js` SSL) | `salah.py` |
| 🏭 कंपनी-वार माँग / थैला (`se-dem.js` SDM) | `dem.py` |
| 🆔 किस्में मूल पर / दोहरा बारकोड (`SRR.roll`, `SUD.dupBc`, items.par) | `pid.py` |
| 🛠️ सुधार / रैक जाँच / खोज के समय ट्रे (`se-sudhar.js` SUD) | `sudhar.py` |
| 🎪 मेला-मोड (`se-mela.js` SML, `melaOn/melaAt/melaKot`) | `mela.py` + `e2e.py`, `fast.py`, `tokprn.py` |
| ⚡ फास्ट फूड / टोकन / बिल-हिस्से / डिस्पोज़ल (`se-fast.js` SFF, `se-disp.js` SDP) | `fast.py` |
| पूरा सुधार / बिलिंग v2 / सूचनाएँ (`se-polish.js` SPL) | `polish.py` |
| उधार·संस्था रजिस्टर (`se-khata.js` SKT) | `khata.py` |
| WhatsApp (`SE.wa`) | `wa.py` |
| 🍬 मिठाई टैग / कोड वाला टैग (`se-mtag.js` SMT) | `mtag.py` |
| बारकोड-मोड "और सामान" (`se-lbx.js` SLX) | `lbx.py` |
| खुला पीस / पूरा पैकेट "दो भाव" लेबल + मिठाई पीस-भाव (`SL.pairOf`, `SMT.pcTxt`, `addPcs`) | `pcpack.py` |
| वज़न-पहरा (`se-wt.js` SWT) | `wt.py` |
| गिनती-पैड (`se-qpad.js` SQP) | `qpad.py` |
| XYZ (`se-xyz.js` SXY) | `xyz.py` |
| साथी-निगरानी (`se-saathi.js` SSW) | `saathi.py` |
| चार काम 01-12 (गल्ला-घंटी, छोटी पर्ची, se-claude SCL) | `chaar.py` |
| 🧾 बिल-डाक (`se-dak.js` SDAK: बिलिंग फ़ोन से पूरे दिन के बिल, बीते दिन पक्के, फ़ोनों का हाल; `scripts/claude_box.py` dak; हिसाब-रिपो `scripts/bill_dak.py`) | `dak.py` (+ हिसाब-रिपो `bill_dak.py --test`) |
| 🖨️ रुकी पर्ची (`se-prnq.js` SPQ, `SE._prnWait`, `printBill` की गलती) | `prnq.py` + `prnkeep.py` + `tokprn.py` |
| 🏠 ग्राहक-पेज का होम (खोज सब दुकानों में, श्रेणी-टाइल `homeCats`, एक कार्ड बदलना `touchCard`, `mukhya.json`), `SON.inStock` | `dukan.py` (+ `khoj.py`, `stores.py`, `rank.py`) |
| ⚡ ऐप तुरंत खुलना (`se_role`, `SDL.fastLoad/fastSave`, `bootItems`, `SDL.listen` base) | `turant.py` (+ `delta.py`, `saathi.py`) |
| 🗄️ पुराने दिनों के बिल की याद / 🔥 पढ़ाई-मीटर (`se-dbc.js` SBD, `se-reads.js` SRD) | `dbc.py` + `reads.py` |
| 📴 बिना नेट पूरा ऐप (`se-offline.js` SOF) · 🖼️ फोटो-तिजोरी (`se-pvault.js` SPV, `SE.photoSrc`) | `offline.py` · `pvault.py` (+ `health.py`, `bkp.py`, `galla.py`) |
| 🎨 बिलिंग प्रीमियम रूप (`html.prem`) · पुराना बनाम नया गति | `premroop.py` + `perfab.py` |
| बाकी छोटे: ऐप की तरह सेव `a2hs.py` · ऑर्डर-पेज की तस्वीरें `ordershot.py` · रसोई कार्ट `rasoic.py` · छोटी स्क्रीन `narrow.py` · ऑडिट-पैक `audit.py`, `audit2.py` · सार `sar.py` · गुप्त कोड `gupt.py` | उसी नाम की |
| ♻️ बंद सामान स्कैन से चालू (`reviveByCode`, `revFix`, `rev:1`) | `revive.py` + `pehchan.py` |
| धीमे फ़ोन की रफ़्तार | `perf.py` (6× धीमा CPU) |

`tests/desk.py` 04-12 से पहले से फेल है — हमारी गलती नहीं (docs/SHURU-YAHAN-SE.md हिस्सा 0)।
