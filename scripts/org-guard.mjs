// 🏢 संस्था-पहरा (build से पहले, CI में भी): इस रिपो में सिर्फ़ इसी संस्था का डेटा रहे।
// 177 MH (रिपो 177-MH-) = org "mh177" + Firebase "mh177-canteen" · भैरव (रिपो bhairav-canteen-app) = org "bhairav" + Firebase "bhairav-canteen"
// कुछ भी मेल न खाए तो build रुक जाता है — कुछ भी फ़ोन तक नहीं पहुँचता।
import fs from "node:fs";
import path from "node:path";
const ORGS = {
  mh177: { fb: "mh177-canteen", repo: /177-MH-/i, name: "177 MH" },
  bhairav: { fb: "bhairav-canteen", repo: /bhairav-canteen-app/i, name: "भैरव" },
};
export function orgGuard(R) {
  const W = path.join(R, "web"), bad = [];
  const cfg = fs.readFileSync(path.join(W, "config.js"), "utf8");
  const org = (/org:\s*"([a-z0-9]+)"/.exec(cfg) || [])[1];
  const fb = (/projectId:\s*"([^"]+)"/.exec(cfg) || [])[1];
  if (!ORGS[org]) bad.push(`config.js में org नहीं/ग़लत: ${org}`);
  const O = ORGS[org] || {};
  if (fb && fb !== O.fb) bad.push(`config.js: org ${org} पर Firebase ${fb} (होना चाहिए ${O.fb})`);
  const gr = process.env.GITHUB_REPOSITORY || "";
  if (gr && O.repo && !O.repo.test(gr)) bad.push(`रिपो ${gr} में org ${org} — ग़लत रिपो!`);
  const mg = path.join(W, "migrate.json");
  if (fs.existsSync(mg)) {
    const m = JSON.parse(fs.readFileSync(mg, "utf8"));
    if ((m._org || "mh177") !== org) bad.push(`migrate.json का _org ${m._org || "(नहीं — mh177 माना)"} ≠ ${org}`);
  }
  const D = path.join(W, "data", "items");
  if (fs.existsSync(D)) for (const f of fs.readdirSync(D).filter(f => f.endsWith(".json"))) {
    const j = JSON.parse(fs.readFileSync(path.join(D, f), "utf8"));
    if ((j.org || "mh177") !== org) bad.push(`data/items/${f} का org ${j.org || "(नहीं)"} ≠ ${org}`);
  }
  // 📒 10-12-2026: खरीद-रजिस्टर का ऐप-हिस्सा (scripts/bahi.py) — दूसरी संस्था का हो तो build रुके
  const KJ = path.join(W, "data", "kharid", "bhav.json");
  if (fs.existsSync(KJ)) { const j = JSON.parse(fs.readFileSync(KJ, "utf8")); if (j._org !== org) bad.push(`data/kharid/bhav.json का _org ${j._org || "(नहीं)"} ≠ ${org}`); }
  // 🔒 14-12-2026: ताले वाली बही (scripts/kharid_lock.py) — संस्था वही, और खुले bhav/sup.json में भाव/सप्लायर नहीं (ठूँठ या पुराना)
  for (const f of ["kh.vbe.json", "sup.json"]) { const P = path.join(W, "data", "kharid", f); if (fs.existsSync(P)) { const j = JSON.parse(fs.readFileSync(P, "utf8")); const o = f === "kh.vbe.json" ? j.org : j._org; if (o !== org) bad.push(`data/kharid/${f} की संस्था ${o || "(नहीं)"} ≠ ${org}`); } }
  if (fs.existsSync(path.join(W, "data", "kharid", "kh.vbe.json"))) for (const f of ["bhav.json", "sup.json"]) { const P = path.join(W, "data", "kharid", f); if (fs.existsSync(P)) { const j = JSON.parse(fs.readFileSync(P, "utf8")); if (Object.keys(j.items || {}).length || Object.keys(j.bc || {}).length || Object.keys(j.nm || {}).length) bad.push(`ताला लगा है, फिर भी data/kharid/${f} में खुला भाव/सप्लायर`); } }
  /* 🔒 14-12: ताला लगा हो तो खेप/migrate/भैरव-पहचान में भी खुला ख़रीद भाव/सप्लायर नहीं — नई खेप जोड़ी तो scripts/kharid_lock.py <हिसाब-रिपो> चलाओ */
  if (fs.existsSync(path.join(W, "data", "kharid", "kh.vbe.json"))) {
    const ID = path.join(W, "data", "items");
    if (fs.existsSync(ID)) for (const f of fs.readdirSync(ID)) { if (!f.endsWith(".json") || f === "index.json") continue; let j; try { j = JSON.parse(fs.readFileSync(path.join(ID, f), "utf8")); } catch (e) { continue; }
      const L = (j.items || []).filter(x => x && ("cost" in x || x.bill || (x.upd && typeof x.upd === "object" && "cost" in x.upd))); if (L.length) bad.push(`खेप ${f}: ${L.length} सामान में खुला ख़रीद भाव/बिल — scripts/kharid_lock.py <हिसाब-रिपो> चलाओ`); }
    const MP = path.join(W, "migrate.json"); if (fs.existsSync(MP)) { const m = JSON.parse(fs.readFileSync(MP, "utf8"));
      const c = Object.keys(m.purchases || {}).length + Object.keys(m.suppliers || {}).length + Object.values(m.items || {}).filter(d => d && ("cost" in d || "supplier" in d)).length + Object.values(m._upd || {}).reduce((a, D) => a + Object.values(D || {}).filter(f => f && "cost" in f).length, 0);
      if (c) bad.push(`migrate.json में ${c} खुली ख़रीद-चीज़ें — scripts/kharid_lock.py चलाओ`); }
    const PP = path.join(W, "data", "pehchan", "index.json"); if (fs.existsSync(PP)) { const P = JSON.parse(fs.readFileSync(PP, "utf8")); const c = (P.items || []).filter(x => x && "pc" in x).length; if (c) bad.push(`data/pehchan/index.json में ${c} खुले ख़रीद भाव (pc) — scripts/kharid_lock.py चलाओ`); }
  }
  if (fs.existsSync(path.join(W, "data", "kharid", "kh.vbe.json")) && fs.existsSync(path.join(W, "pehchan.json")) && fs.readFileSync(path.join(W, "pehchan.json"), "utf8").includes('"lastPur"')) bad.push("pehchan.json में ख़रीद भाव (lastPur) — scripts/kharid_lock.py चलाओ");
  if (fs.existsSync(path.join(W, "data", "kharid", "kh.vbe.json")) && fs.existsSync(path.join(W, "pehchan.json")) && /"pur"\s*:/.test(fs.readFileSync(path.join(W, "pehchan.json"), "utf8"))) bad.push("pehchan.json की पुरानी पंक्तियों में ख़रीद भाव (pur) — scripts/kharid_lock.py चलाओ");
  // 🔒 24-12: वही बात शब्दों में (खेप का note, कंपनी का dist, पहचान-सूची का flags) — सप्लायर/बिल/रेट लिखा रह जाता था
  if (fs.existsSync(path.join(W, "data", "kharid", "kh.vbe.json"))) {
    const RID = "(?:\\u0916\\u093c|\\u0959|\\u0916)\\u0930\\u0940\\u0926", TX = new RegExp(RID + "[^\\n]{0,70}?\\d|" + RID + ":|\\bcost\\b[^\\n]{0,40}?\\d|लागत[^\\n]{0,30}?\\d|सप्लायर", "i"), L = [];
    const ID = path.join(W, "data", "items");
    if (fs.existsSync(ID)) for (const f of fs.readdirSync(ID)) { if (!f.endsWith(".json") || f === "index.json") continue; let j; try { j = JSON.parse(fs.readFileSync(path.join(ID, f), "utf8")); } catch (e) { continue; }
      if (TX.test(j.note || "") || (j.companies || []).some(c => TX.test(c.dist || "") || TX.test(c.note || ""))) L.push(f); }
    const MP = path.join(W, "migrate.json"); if (fs.existsSync(MP) && Object.values(JSON.parse(fs.readFileSync(MP, "utf8")).items || {}).some(d => d && TX.test(d.src || ""))) L.push("migrate.json");
    const PH = path.join(W, "pehchan.json"); if (fs.existsSync(PH) && (JSON.parse(fs.readFileSync(PH, "utf8")).items || []).some(x => (x.flags || []).some(t => TX.test(t)))) L.push("pehchan.json");
    if (L.length) bad.push(`${L.join(", ")} के लिखे हुए ब्योरे में ख़रीद भाव/सप्लायर — python3 scripts/kharid_lock.py <हिसाब-रिपो> text चलाओ (नेट नहीं चाहिए)`);
  }
  // 🗂️ 07-12-2026 (विक्रम जी की पक्की मंज़ूरी): 177 की "पहचान-सूची" सिर्फ़ भैरव में, सिर्फ़ इन खेतों के साथ —
  // स्टॉक/सप्लायर/रैक/उधार/बिल/तम्बाकू-कोड (secret, rack, qty…) आया तो build रुकेगा · खरीद भाव pc ठीक (09-12-2026, विक्रम जी: एक संस्था, एक भाव)
  const PD = path.join(W, "data", "pehchan");
  if (fs.existsSync(PD)) {
    if (org !== "bhairav") bad.push(`data/pehchan सिर्फ़ भैरव में हो सकती है (यहाँ ${org})`);
    const ix = path.join(PD, "index.json");
    if (fs.existsSync(ix)) {
      const j = JSON.parse(fs.readFileSync(ix, "utf8"));
      if (j._org !== "pehchan-mh177") bad.push(`data/pehchan/index.json का _org "${j._org}" (होना चाहिए pehchan-mh177)`);
      const OK = new Set(["id", "b", "n", "sh", "hi", "br", "sz", "c", "sb", "u", "em", "m", "s", "pc"/* 09-12: 177 का खरीद भाव — एक संस्था */, "pp", "pk", "pm", "ct", "p", "pv", "t"]);
      const ex = new Set(); for (const it of j.items || []) for (const k of Object.keys(it)) if (!OK.has(k)) ex.add(k);
      if (ex.size) bad.push(`पहचान-सूची में मना खेत: ${[...ex].join(", ")}`);
    }
    for (const f of fs.readdirSync(PD)) if (f !== "index.json" && f !== "p") bad.push(`data/pehchan में अनजानी फ़ाइल: ${f}`);
  }
  // दूसरी संस्था का Firebase नाम web/ के किसी डेटा/कोड में न हो
  for (const [k, o] of Object.entries(ORGS)) if (k !== org) {
    for (const f of fs.readdirSync(W).filter(f => /\.(js|json|html)$/.test(f)))
      if ((f === "config.js" ? fs.readFileSync(path.join(W, f), "utf8").replace(/^\s*peer\s*:.*$/m, "") /* 07-12: चालान के लिए दूसरी दुकान का सिर्फ़ pub पढ़ना */ : fs.readFileSync(path.join(W, f), "utf8")).includes(o.fb)) bad.push(`web/${f} में दूसरी संस्था (${o.name}) का Firebase "${o.fb}"`);
  }
  // 📏 GitHub की सीमा: कोई फ़ाइल 20 MB से बड़ी नहीं, फोटो (web/p) 20 KB तक, कुल web 800 MB तक (Pages 1 GB)
  let tot = 0;
  (function walk(d) { for (const f of fs.readdirSync(d)) { const a = path.join(d, f), s = fs.statSync(a);
    if (s.isDirectory()) { walk(a); continue }
    tot += s.size;
    if (s.size > 20 * 1024 * 1024) bad.push(`बहुत बड़ी फ़ाइल: ${path.relative(R, a)} (${Math.round(s.size / 1048576)} MB)`);
    if (a.includes(path.sep + "p" + path.sep) && f.endsWith(".jpg") && s.size > 24 * 1024) bad.push(`फोटो 20 KB से बड़ी: ${path.relative(R, a)}`);
  } })(W);
  if (tot > 800 * 1024 * 1024) bad.push(`web/ कुल ${Math.round(tot / 1048576)} MB — GitHub Pages की 1 GB सीमा के पास`);
  if (bad.length) { console.error("⛔ संस्था/सीमा पहरा:\n  " + bad.join("\n  ")); process.exit(1) }
  console.log(`🏢 संस्था-पहरा ठीक: ${O.name} (${org}) · web ${Math.round(tot / 1048576)} MB`);
  return org;
}
if (process.argv[1] && process.argv[1].endsWith("org-guard.mjs")) orgGuard(path.resolve(path.dirname(new URL(import.meta.url).pathname), ".."));
