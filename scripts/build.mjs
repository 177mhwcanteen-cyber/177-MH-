// web/ से www/ (ऐप) और dist/ (वेबसाइट + अपडेट फ़ाइल) बनाता है।
// उपयोग: node scripts/build.mjs   (SE_VERSION=1.0.25 से संस्करण तय कर सकते हैं)
import { build } from "esbuild";
import fs from "node:fs";
import path from "node:path";
import { execSync } from "node:child_process";
import { orgGuard } from "./org-guard.mjs";

const R = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const W = path.join(R, "web"), OUT = path.join(R, "www"), DIST = path.join(R, "dist");
const now = new Date(), p = n => String(n).padStart(2, "0");
const VERSION = process.env.SE_VERSION ||
  `${now.getFullYear()}.${p(now.getMonth() + 1)}${p(now.getDate())}.${p(now.getHours())}${p(now.getMinutes())}`;
const NATIVE_MIN = 1; // जब Android में नई मशीनी सुविधा जुड़े तब बढ़ाएँ — तब नई APK चाहिए

orgGuard(R); // 🏢 दूसरी संस्था का डेटा या GitHub सीमा पार — build यहीं रुके
const rm = d => fs.rmSync(d, { recursive: true, force: true });
const cp = (a, b) => { fs.mkdirSync(path.dirname(b), { recursive: true }); fs.cpSync(a, b, { recursive: true }); };
rm(OUT); rm(DIST); fs.mkdirSync(path.join(OUT, "lib"), { recursive: true });

// 1) Firebase + Capacitor एक छोटे बंडल में
await build({ entryPoints: [path.join(W, "src/vendor.js")], bundle: true, minify: true, format: "iife",
  target: ["chrome90"], charset: "ascii", outfile: path.join(OUT, "lib/vendor.js"), legalComments: "none", logLevel: "warning" });
// 1b) 📊 Apache ECharts (गल्ला पहरा-चार्ट, se-gtk.js — ज़रूरत पड़ने पर ही लोड)
await build({ entryPoints: [path.join(W, "src/echarts.js")], bundle: true, minify: true, format: "iife",
  target: ["chrome90"], charset: "ascii", outfile: path.join(OUT, "lib/echarts.min.js"), legalComments: "none", logLevel: "warning" });

// 2) बाकी फ़ाइलें
for (const f of ["index.html", "display.html", "pehchan.json", "se-platform.js", "se-pvault.js", "se-delta.js", "se-bhandar.js", "se-offline.js", "se-reads.js", "se-dbc.js", "se-features.js", "se-nutri.js", "se-route.js", "se-pay.js", "se-bill.js", "se-stock.js", "se-intake.js", "se-market.js", "se-label.js", "se-receipt.js", "se-quick.js", "se-photo.js", "se-bcode.js", "se-rack.js", "se-rkx.js", "se-menu.js", "se-pehchan.js", "se-transfer.js", "se-ring.js", "se-kharid.js", "se-packs.js", "se-khula.js", "se-desk.js", "se-sabji.js", "se-claude.js", "se-dak.js", "se-slim.js", "se-fast.js", "se-mela.js", "se-disp.js", "se-khoj.js", "se-xyz.js", "se-qpad.js", "se-wt.js", "se-lbx.js", "se-tob.js", "se-audit.js", "se-parchi.js", "se-dena.js","se-adv.js","se-foto.js", "se-fghar.js", "se-inv.js", "se-salah.js", "se-patri.js", "se-dem.js", "se-aaj.js", "se-scx.js", "se-saathi.js", "se-polish.js", "se-fastprint.js", "se-prnq.js", "se-orail.js", "se-watch.js", "se-plus.js", "se-online.js", "se-galla.js", "se-charts.js", "se-pchk.js", "se-mrp.js", "se-mtag.js", "se-prnguard.js", "se-repx.js", "se-bbar.js", "se-rpt.js", "se-night.js", "se-sar.js", "se-health.js", "se-bkp.js", "se-apk.js", "se-gtk.js", "se-khata.js", "se-sudhar.js", "se-open.js", "se-return.js", "se-items.js", "se-order.js", "h.html", "o.html", "config.js", "manifest.webmanifest", "migrate.json", "icon.png"])
  if (fs.existsSync(path.join(W, f))) cp(path.join(W, f), path.join(OUT, f));
if (fs.existsSync(path.join(W, "order"))) cp(path.join(W, "order"), path.join(OUT, "order")); /* 🛵 ग्राहक का ऑर्डर पेज (/order/) */
/* 🖼️ 15-12: ऑर्डर पेज की आगे/पीछे फोटो (order/g) सिर्फ़ वेबसाइट पर — ऐप के ऑफ़लाइन कैश (sw.js) और OTA ज़िप में कभी नहीं (विक्रम जी: बिलिंग में ये कभी लोड न हों) */
/* ⚖️ 24-12 (विक्रम जी: "ऐप हल्का रहे"): 18-19 दिसंबर से रसोई की डिश-फोटो (order/rasoi, ~49 MB) भी ऐप के अंदर जा रही थीं — हर अपडेट ~52 MB और APK 80 MB,
   जबकि ऐप उन्हें कभी दिखाता ही नहीं (ग्राहक-पेज वेबसाइट से खोलता है)। अब WEB_ONLY की चीज़ें सिर्फ़ वेबसाइट पर; नीचे अपडेट-ज़िप की सीमा का पहरा। */
const WEB_ONLY = ["g", "rasoi"];
for (const d of WEB_ONLY) rm(path.join(OUT, "order", d));
if (fs.existsSync(path.join(W, "sounds"))) cp(path.join(W, "sounds"), path.join(OUT, "sounds")); /* 🎵 घंटी की धुनें (ऐप में सुनने को) */
if (fs.existsSync(path.join(W, "img"))) cp(path.join(W, "img"), path.join(OUT, "img")); else fs.mkdirSync(path.join(OUT, "img"), { recursive: true });
cp(path.join(R, "node_modules/qrcodejs/qrcode.min.js"), path.join(OUT, "lib/qrcode.min.js"));
if (fs.existsSync(path.join(W, "vendor"))) cp(path.join(W, "vendor"), path.join(OUT, "vendor")); /* 🌐 GitHub से सीधी ली गई लाइब्रेरी (docs/गिटहब-सुधार-प्रॉम्प्ट.txt) */
cp(path.join(R, "node_modules/@zxing/library/umd/index.min.js"), path.join(OUT, "lib/zxing.min.js"));
cp(path.join(R, "node_modules/jspdf/dist/jspdf.umd.min.js"), path.join(OUT, "lib/jspdf.min.js"));
// छिपे कंट्रोल-अक्षर (\x01 आदि) को \xNN लिखावट में — कुछ होस्ट कच्चे कंट्रोल-अक्षर नहीं लेते
for (const f of ["lib/vendor.js", "lib/zxing.min.js", "lib/jspdf.min.js"]) {
  const fp = path.join(OUT, f); const t = fs.readFileSync(fp, "latin1");
  fs.writeFileSync(fp, t.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g, c => "\\x" + c.charCodeAt(0).toString(16).padStart(2, "0")), "latin1");
}
cp(path.join(R, "node_modules/leaflet/dist/leaflet.js"), path.join(OUT, "lib/leaflet.js"));
cp(path.join(R, "node_modules/leaflet/dist/leaflet.css"), path.join(OUT, "lib/leaflet.css"));

// 3) फ़ॉन्ट (देवनागरी + अंग्रेज़ी)
const fontCss = [];
for (const [pkg, fam, ws] of [["baloo-2", "Baloo 2", [500, 700, 800]], ["mukta", "Mukta", [400, 500, 700]], ["cinzel", "Cinzel", [900]]])
  for (const w of ws) for (const sub of ["devanagari", "latin"]) {
    const fn = `${pkg}-${sub}-${w}-normal.woff2`, src = path.join(R, "node_modules/@fontsource", pkg, "files", fn);
    if (!fs.existsSync(src)) continue;
    cp(src, path.join(OUT, "fonts", fn));
    fontCss.push(`@font-face{font-family:"${fam}";font-style:normal;font-weight:${w};font-display:swap;src:url(${fn}) format("woff2");${sub === "latin" ? "unicode-range:U+0000-00FF,U+20B9;" : "unicode-range:U+0900-097F,U+1CD0-1CF9,U+200C-200D,U+20A8,U+25CC,U+A830-A839,U+A8E0-A8FF;"}}`);
  }
fs.writeFileSync(path.join(OUT, "fonts/fonts.css"), fontCss.join("\n"));

// 4) संस्करण + फोटो सूची
const photos = fs.readdirSync(path.join(W, "img")).filter(f => f.endsWith(".jpg")).map(f => f.slice(0, -4));
fs.writeFileSync(path.join(OUT, "build.js"),
  `window.SE_BUILD=${JSON.stringify(VERSION)};window.SE_NATIVE_MIN=${NATIVE_MIN};window.SE_PHOTOS=${JSON.stringify(photos)};\n`);

// 5) वेब (Chrome) के लिए ऑफ़लाइन कैश
const files = [];
(function walk(d) { for (const f of fs.readdirSync(d)) { const a = path.join(d, f); fs.statSync(a).isDirectory() ? walk(a) : files.push(path.relative(OUT, a).split(path.sep).join("/")); } })(OUT);
const shell = files.filter(f => !f.endsWith("migrate.json"));
fs.writeFileSync(path.join(OUT, "sw.js"), `const C="se-${VERSION}",F=${JSON.stringify(["./", ...shell])};
/* 24-11 (GoogleChrome/workbox के तरीके, बिना लाइब्रेरी): एक फ़ाइल न आए तो पूरा कैश न टूटे (हर फ़ाइल अलग);
   सामान की फोटो p/* = cache-first (एक बार देखी तो बिना नेट भी), खेप data/*.json = network-first (नया पहले, नेट न हो तो पुराना);
   रनटाइम कैश 1500 फ़ाइल तक (पुरानी पहले हटें) */
const R="se-rt",MAX=1500;
const trim=async()=>{try{const c=await caches.open(R),k=await c.keys();for(let i=0;i<k.length-MAX;i++)await c.delete(k[i])}catch(e){}};
self.addEventListener("install",e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>Promise.allSettled(F.map(f=>c.add(f)))))});
self.addEventListener("activate",e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C&&x!==R&&!/^se-pvault/.test(x)).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",e=>{const u=new URL(e.request.url);if(e.request.method!=="GET"||u.origin!==location.origin||u.pathname.includes("/update/"))return;
const p=u.pathname;
if(/\\/p\\/[^/]+\\.(jpe?g|png|webp)$/i.test(p)){e.respondWith(caches.open(R).then(c=>c.match(e.request).then(r=>r||fetch(e.request).then(x=>{if(x.ok){c.put(e.request,x.clone());trim()}return x}))));return}
if(/\\/data\\/.+\\.json$/i.test(p)){e.respondWith(fetch(e.request).then(x=>{if(x.ok){const y=x.clone();caches.open(R).then(c=>c.put(e.request,y))}return x}).catch(()=>caches.open(R).then(c=>c.match(e.request)).then(r=>r||Response.error())));return}
e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request)))});
`);
/* 07-12: sw.js में \/ (template में) बिखरकर // टिप्पणी बन गया था → SW बना ही नहीं, ऑफ़लाइन कैश बंद (tests/desk.py)। अब build ही रुके */
try { new Function(fs.readFileSync(path.join(OUT, "sw.js"), "utf8")); } catch (e) { console.error("⛔ sw.js में गलती:", e.message); process.exit(1); }

// 6) dist = वेबसाइट (GitHub Pages) + Android अपडेट ज़िप
cp(OUT, DIST);
/* 📦 सामान की खेपें + असली फोटो: सिर्फ़ वेबसाइट (Pages/CDN) पर — OTA ज़िप में नहीं, ताकि 5000 फोटो के बाद भी अपडेट हल्का रहे */
for (const d of ["data", "p"]) if (fs.existsSync(path.join(W, d))) cp(path.join(W, d), path.join(DIST, d));
for (const d of WEB_ONLY) if (fs.existsSync(path.join(W, "order", d))) cp(path.join(W, "order", d), path.join(DIST, "order", d));
fs.mkdirSync(path.join(DIST, "update"), { recursive: true });
const zipName = `bundle-${VERSION}.zip`;
execSync(`cd "${OUT}" && zip -qr "${path.join(DIST, "update", zipName)}" . -x sw.js "order/*.pdf"`);
/* 📏 पहरा: अपडेट हर साथी के मोबाइल-नेट से उतरता है — भारी फ़ाइल ग़लती से ऐप में चली जाए तो build यहीं रुके (सीमा बढ़ाने से पहले देखो कि फोटो वेबसाइट पर ही क्यों नहीं) */
const zipMB = fs.statSync(path.join(DIST, "update", zipName)).size / 1048576, ZIP_MAX = 16;
if (zipMB > ZIP_MAX) throw new Error(`📏 ऐप का अपडेट ${zipMB.toFixed(1)} MB — सीमा ${ZIP_MAX} MB। सबसे भारी: ` + files.map(f => [f, fs.statSync(path.join(OUT, f)).size]).sort((x, y) => y[1] - x[1]).slice(0, 5).map(x => `${x[0]} ${(x[1] / 1048576).toFixed(1)}`).join(", "));
fs.writeFileSync(path.join(DIST, "update/version.json"),
  JSON.stringify({ version: VERSION, url: "update/" + zipName, minNative: NATIVE_MIN, built: now.toISOString(),
    /* 🔐 Capgo 8.5x ज़िप का SHA-256 माँगता है — बिना इसके "Failed to download from" (विक्रम जी का फोन, 09-11-2026) */
    checksum: (await import("node:crypto")).createHash("sha256").update(fs.readFileSync(path.join(DIST, "update", zipName))).digest("hex") }, null, 1));
fs.writeFileSync(path.join(DIST, ".nojekyll"), "");
console.log("बना:", VERSION, "·", files.length, "फ़ाइलें · अपडेट", zipMB.toFixed(1), "MB");
