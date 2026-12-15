/* 📲 15-12 काम 11: ग्राहक ऑर्डर-पेज का अपना छोटा कैश (सिर्फ़ /order/ के अंदर; दुकान/बिलिंग ऐप से कोई लेना-देना नहीं)।
   पेज और मेन्यू (JSON) = पहले नेट (4 से. में न आए तो फ़ोन में रखा पिछला) · फोटो/फ़ॉन्ट/आइकन = फ़ोन में रखा तुरंत, पीछे से ताज़ा।
   ऑर्डर, Firebase, WhatsApp — कुछ भी कैश नहीं; सिर्फ़ GET। */
const V = "ord-v1", RT = "ord-rt", MAX = 400;
const SHELL = ["./", "manifest.webmanifest", "icon-192.png", "../icon.png", "../fonts/fonts.css", "hero.jpg"];
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open(V).then(c => Promise.allSettled(SHELL.map(f => c.add(f))))) });
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => /^ord-/.test(x) && x !== V && x !== RT).map(x => caches.delete(x)))).then(() => self.clients.claim())));
const trim = async () => { try { const c = await caches.open(RT), k = await c.keys(); for (let i = 0; i < k.length - MAX; i++) await c.delete(k[i]) } catch (e) {} };
const put = (req, res) => { if (res && res.ok && res.type !== "opaque") { const y = res.clone(); caches.open(RT).then(c => c.put(req, y)).then(trim) } return res };
const netFirst = (req, key) => new Promise(ok => {
  let done = false; const fb = () => caches.match(key || req, { ignoreSearch: true }).then(r => r || caches.match(req)).then(r => r || null);
  const t = setTimeout(() => fb().then(r => { if (r && !done) { done = true; ok(r) } }), 4000);
  fetch(req).then(x => { clearTimeout(t); put(key || req, x); if (!done) { done = true; ok(x) } })
    .catch(() => { clearTimeout(t); fb().then(r => { if (!done) { done = true; ok(r || Response.error()) } }) });
});
self.addEventListener("fetch", e => {
  const q = e.request; if (q.method !== "GET") return;
  const u = new URL(q.url), same = u.origin === location.origin;
  if (!same && !(u.hostname === "raw.githubusercontent.com" && /\/order-feed\/[^/]+\.json$/.test(u.pathname))) return; // Firebase, wa.me वगैरह छुए ही नहीं
  if (/\.pdf$/i.test(u.pathname)) return;
  if (q.mode === "navigate") { e.respondWith(netFirst(q, new Request(new URL("./", location).href))); return }
  if (/\.json$/i.test(u.pathname)) { e.respondWith(netFirst(q)); return }
  if (/\.(jpe?g|png|webp|svg|woff2?|css)$/i.test(u.pathname)) { // फ़ोन में रखा तुरंत दिखे, पीछे से नया ले आए (फोटो बदली हो तो अगली बार नई)
    e.respondWith(caches.match(q).then(r => { const f = fetch(q).then(x => put(q, x)).catch(() => r); if (r) { e.waitUntil(f.catch(() => {})); return r } return f })); return }
});
