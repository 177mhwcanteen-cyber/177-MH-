# 177 MH Wet Canteen – Online Ordering Site: Expert Review and World-Class Plan

Site reviewed: https://177mhwcanteen-cyber.github.io/177-MH-/order/
Review date: 15 December 2026, 11:00–11:45 AM IST
Test setup: real Chromium browser, 360 × 740 screen (typical cheap Android, e.g. Redmi 9A), Android user-agent, Asia/Kolkata time zone. I went through the home screen, all 4 shops, every category bar, 54 search words, product photo zoom, the Veg/Non-veg chooser, add-to-cart, weight selector, and the full cart/checkout page. I stopped before "Place order", and I blocked every write to your database, so no test orders or fake sign-ups reached your shop. I also downloaded and measured all 299 product photos that appeared on screen.

---

## Summary

Your site is already well ahead of most small-shop sites in India. It has veg marks, a Veg/Non-veg chooser, a 250 g / 500 g / 1 kg selector, Hindi + English names, sorting, UPI or cash on delivery, quarter/unit address fields, favourites, points, "Order again" in My orders, photo zoom, dark mode and reduced-motion support. The main work now is fixing reliability, photos and search, not adding more features.

The 5 biggest problems found:

1. **Grocery and Fast food menus stopped loading during the test.** At about 11:30 AM IST your 177 canteen Firebase database started answering every request with "429 – Quota exceeded". After that, Grocery showed "⏳ Loading 177 Wet Canteen menu…" with no end, and the Fast food shop disappeared from both the home screen and the shop bar. On the free Spark plan, Firestore gives 50,000 document reads per day, and the limit resets around midnight Pacific time ([Firebase pricing](https://firebase.google.com/docs/firestore/pricing)). That is about 1:30 PM IST in winter, so the outage can last through the lunch rush.
2. **New visitors hit a sign-up wall.** A "Welcome" sheet asks for name and mobile number and has no close button, so nobody can look at prices first. On the 177 Wet Canteen site the heading also says "Welcome to Marwar Rasoi".
3. **The top Grocery photos look cut off.** The first row on the Grocery tab is your sweets (Gajar halwa, Jalebi, Malai paneer, Kaju katli, Rasmalai, Gulab jamun, Milk cake, Pastry, Cake). All 9 are 300 × 300 files with the real photo squeezed into a thin strip in the middle and cream bars baked in above and below.
4. **Search breaks its own promise.** The search box hint says "milk, Parle, ice cream…", but "parle" returns 0 results. Common spellings also fail: "paner", "chiken", "biriyani", "parleg" and "bhindi" give 0 results, and "maggi" shows Zoopy noodles and "Cake Magic".
5. **Buttons are too small for thumbs.** The quantity − / + buttons are 20 × 34 px and the weight chips are 28 × 23 px. Google recommends touch targets of at least 48 × 48 dp ([Android Developers](https://developer.android.com/guide/topics/ui/accessibility/apps)), and WCAG 2.2 sets 24 × 24 px as the minimum ([W3C](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum)).

An evidence sheet of the worst photos is attached separately (photo-problems-evidence.png).

---

## Part A – Every problem found

Priority key: **High** = losing orders today. **Medium** = hurts trust or conversion. **Low** = polish.

### A1. Reliability, speed and errors

| # | Section | Problem (what I saw) | Why it hurts sales | How to fix | Priority |
|---|---|---|---|---|---|
| 1 | Grocery + Fast food (whole shop) | Firestore `pub/rates` and `pub/phx` returned **HTTP 429 "Quota exceeded"** from about 11:30 AM IST. Grocery stayed on "⏳ Loading…" for good, Fast food vanished from the home screen and shop bar, and the "⚡ 30 min" chip and item counts disappeared. | The shop that sells the most is closed online for hours every day, with no message to the customer. | (a) Publish the menu and prices as a **static JSON file on GitHub Pages** (your app already does this for `rasoi.json` and `rank.json`). Pages files don't use Firebase reads. (b) Save the last good menu in the phone (localStorage) and show it with "Prices as of 10:15 AM" if the live fetch fails. (c) Check Firebase console → Usage to find what uses 50,000 reads a day. It is usually staff/owner apps with live listeners on large collections, not customers. (d) Consider the pay-as-you-go Blaze plan with a small budget alert as a safety net. | **High** |
| 2 | Home screen | When data fails, the page still looks "normal" but shows fewer shops. There is no error or retry message. | Customers think Fast food was shut down. | Always show all 4 shop cards. If one fails, show "Menu is updating – tap to retry / order on WhatsApp". | High |
| 3 | Whole site | No service worker, so nothing works offline and every visit downloads the menu again. The manifest has only a 512 px icon, but Chrome's install criteria need both 192 px and 512 px icons ([web.dev](https://web.dev/articles/install-criteria)). | Slow repeat visits on weak 4G in Barmer, and no reliable "Add to Home screen". | Add a small service worker (cache the page, fonts, icons and last menu) and a 192 px icon. | Medium |
| 4 | Page code | The whole app is one 133 KB HTML file. `<html lang="en">` is set even though half the text is Hindi. HTML cache is only 10 minutes. | Every visit re-parses all the code, and screen readers and Google read Hindi as English. | Split the JS into a separate cached file. Mark Hindi text with `lang="hi"`. | Low |
| 5 | Console | 404 errors from the Marwar Rasoi `cfav/…` lookup for new numbers, plus the 429 errors above. | Harmless for customers, but it hides real errors. | Treat 404 as "no favourites yet" without logging an error. | Low |
| 6 | Database safety | Anyone with the public key can POST into `orders`, and each new sign-up is saved into the orders list as a fake "New account" order. | Spam or prank orders, extra writes, and a messy order screen for staff. | Save sign-ups to a separate `customers` collection. Add Firestore rules that check field types and sizes, and turn on Firebase App Check. | Medium |
| 7 | Restaurant | The "📖 Menu" button opens a **1.6 MB PDF**. | That is about 40 product photos' worth of data on a slow phone. | Remove it (the menu is already on the page) or compress it under 300 KB. | Low |

### A2. Sign-up, navigation and layout

| # | Section | Problem | Why it hurts sales | How to fix | Priority |
|---|---|---|---|---|---|
| 8 | First visit | The Welcome sheet locks the page until name + mobile are entered. There is no ✕ and no "browse first". | Many first-time visitors leave instead of typing a number for a shop they haven't seen. | Let people browse freely. Ask for name, mobile and quarter only at "Place order" (and pre-fill next time). | **High** |
| 9 | Welcome sheet | The heading says "👋 Welcome to Marwar Rasoi" on the 177 Wet Canteen page. | Confusing brand and looks like a wrong site. | Change it to "Welcome to 177 Wet Canteen". | High |
| 10 | Product grid (all shops) | 3 columns on a 360 px screen: cards are 109 px wide with 95 px photos. Names are 12.5 px in ALL CAPS, and Hindi names are 11.5 px and get cut off ("सर्दी स्पेशल गाजर …"). | Hard to read on cheap screens, especially for older family members. Hindi needs bigger text than English. | Use **2 columns** for product cards (3 columns only for category tiles). Names at 14–15 px in Title Case, Hindi at 13–14 px, and allow 2 lines. | High |
| 11 | Product card / cart | The − / + buttons are 20 × 34 px, weight chips 28 × 23 px and the ♥ is 28 × 28 px. | Mis-taps add the wrong quantity, which causes frustration and abandoned carts. | Make every tappable item at least 40–48 px tall and wide. Use one wide "− 1 +" stepper. | **High** |
| 12 | Grocery tab – top | "Bestsellers" in Grocery shows sweets first (halwa, jalebi, paneer). The orange "Most bought by your neighbours" banner right below repeats the same 3 items. | Grocery shoppers don't see groceries until the third screen, and the repeat wastes the most valuable space. | Put grocery staples (milk, atta, oil, Maggi, biscuits) first and move mithai to its own row. Replace the duplicate banner with one real offer or "Order again". | Medium |
| 13 | Restaurant – first view | Until the customer answers "What do you eat?", the page defaults to "Non-veg + Veg". Behind the sheet you already see **Tandoori Chicken** tiles, and the category bar starts with Tandoori Chicken. | Vegetarian families see chicken first. That is a known sensitivity, and Zomato built a whole "Pure Veg Mode" for it ([Business Standard](https://www.business-standard.com/companies/news/zomato-launches-pure-veg-mode-to-woo-vegetarian-customers-all-details-124031900825_1.html)). | Default to **Veg** until the customer picks otherwise, and remember the choice. | **High** |
| 14 | Restaurant – after choosing Veg | The first product cards are Coca-Cola, Thums Up and Fanta ("Add with your meal"), shown before any dish. | The restaurant looks like a cold-drink shop, and dishes start 2 scrolls down. | Move "Add with your meal" to the cart page (cross-sell) and start with "Bestseller dishes". | High |
| 15 | Home screen | The first screen has only a hero photo (no text or offer) and 4 big shop cards. There are no bestsellers, offers, "Order again" or deal. | You get no impulse buys, and returning customers have to hunt again. | See Part B1. | Medium |
| 16 | Header | The subtitle is cut off ("🛒 Grocery · Jalipa Ca…"). The WhatsApp icon has no label, and no phone number or timings are visible. | Customers don't know they can call, or when you're open. | Use a short subtitle ("Jalipa Cantt · Free delivery"). Add a visible "📞 Call / WhatsApp" with the hours. | Medium |
| 17 | Vegetables | "Today's mandi rates" shows no date or time. Some items have only Hindi names (चीकू, बथुआ), and the English name is missing. | No proof the rates are fresh. South-Indian customers can't read Hindi-only names. | Show "Rates updated today 7:10 AM". Always show both English and Hindi names. | Medium |
| 18 | Vegetables vs Grocery | "Fresh Fruits" appears in both shops. | Customers wonder which one is fresher or cheaper. | Keep fruits in one shop only, or label them "from Sabji Express". | Low |
| 19 | Grocery list | Restaurant-type items (Chicken Kadhai, Paneer Kadhai, Manchurian, Tandoori Butter Roti) show up in Grocery search with no photo. | Confusing, and they look like errors. | Move them to the restaurant/fast-food menu or give them a category and photo. | Medium |

### A3. Photos

| # | Section | Problem | Why it hurts sales | How to fix | Priority |
|---|---|---|---|---|---|
| 20 | Grocery – Bestsellers / Mithai | All 9 sweets photos are 300 × 300 with the real photo as a **thin strip** and cream bars baked in above and below. They look half-visible, and they are the first images on the Grocery tab. | First impression: "cheap / broken". | Re-crop the original photos to a full square (or re-shoot). Never bake bars into the file. | **High** |
| 21 | Fast food (Onion dosa, Uttapam ×3, Masala cheese dosa, Burger) and White peda | The files are 400 × 316 with a **grey bar baked in** at the bottom. | Looks unfinished. | Re-export as a 1:1 square. | Medium |
| 22 | Grocery – Motichoor laddu | Only 220 px, with a dark blurred fill above and below. | Blurry and dark next to bright neighbours. | Re-shoot. | Medium |
| 23 | Grocery – Snickers 22 g | The photo shows the **back of the box**, held in a hand. | Customers can't tell what it is, and it looks careless. | Use the front of the pack. | High |
| 24 | Masala & Spices – Savour Cloves | The pack is **upside down**, and you can even see it in the Masala category tile. | Looks careless. | Rotate 180°. | High |
| 25 | Many packed items | 82 of 299 photos are portrait shop-shelf shots (300 × 400) with hands, clutter and other packs behind. They sit next to clean white-background brand photos. | The grid looks messy and uneven, and the product looks second-hand. | Re-shoot in a light box on white (Part C), or use brand-supplied images. | Medium |
| 26 | Many packed items | 56 photos have more than 40% empty margin (for example Nestle Munch ₹5 has about 80% empty white, and 5 Star, Sprite, Coca-Cola are similar). | The product looks tiny at 95 px. Amazon India requires the product to fill at least 85% of a main image ([Amazon Seller Central](https://sellercentral.amazon.in/help/hub/reference/external/G9D4LHG7VDLCMHTY?locale=en-IN)). | Auto-crop the white margins so the product fills 80–90% of the square. | Medium |
| 27 | Restaurant (all 60 dishes) | Every dish photo is only **200 × 200 px (~8 KB)**. It is shown at about 100–170 px on 2× screens, so it looks soft. 107 of 299 photos have a shorter side under 300 px. The average photo is only 16 KB, so you are using less than half of your 40 KB limit. | Food sells on appetite, and blurry food doesn't sell. | Export dishes at 480 × 480, quality 70–75, about 25–35 KB. | Medium |
| 28 | Restaurant | All dishes use the same copper bowl, dark wood and studio lighting, which looks like AI or stock images rather than your kitchen. | Customers expect the dish to look like the photo, and a mismatch causes complaints. Zomato reportedly doesn't accept AI-generated dish images ([FoodPhoto.ai summary](https://foodphoto.ai/delivery-photo-specs/zomato/)). | Replace them with real photos of your own dishes, or at minimum add "Representative image". | Medium-High |
| 29 | Product photos (technical) | Photos are CSS background images with no `alt` text, so `loading="lazy"`, `srcset` and Google Images can't be used. | No accessibility, no image SEO, and harder to optimise. | Switch to `<img loading="lazy" width height alt="Amul Butter 100 g">` inside a square box with `object-fit: contain`. | Low |
| 30 | Card photo | The ♥ button sits on top of the photo's top-right corner. | It covers the product, often the brand name. | Move it next to the name, or make it smaller and semi-transparent. | Low |

### A4. Search

I tested 54 words from the Grocery tab.

| # | Problem | Examples | Fix | Priority |
|---|---|---|---|---|
| 31 | The search hint promises products you don't list | "parle", "parle g", "parleg" → **0 results** | Stock Parle-G or change the hint to items you have (milk, Amul, paneer, atta). | **High** |
| 32 | No typo tolerance for common mistakes | "paner", "chiken", "biriyani", "icecream" → 0 or wrong results ("dossa" does work) | Add a small fuzzy-search library (Fuse.js is about 6.8–8.6 KB gzipped, with no other dependencies ([Fuse.js](https://www.fusejs.io/))) plus a list of common misspellings. Baymard recommends mapping common misspellings to the right results ([Baymard](https://baymard.com/blog/findability-vs-discoverability-ux)). | High |
| 33 | Hinglish words missing | "bhindi" → 0, although "Lady Finger (Okra)" is listed. "tamatar" → Lays Tomato and tomato soup only. | Add a Hinglish synonym list for each item (bhindi, bhindī, okra, lady finger, भिंडी). | High |
| 34 | Search only looks in the current shop | In Grocery, "tamatar" shows chips, not fresh tomatoes. "pizza" shows pizza spice, not your pizzas. Other shops are only shown when there are 0 matches. | Always show a "Also in Vegetables / Fast food" row under the results. | High |
| 35 | Poor ranking | "milk" → Alwar Milk Cake first. "maggi" → Zoopy noodles, Cake Magic. "cheeni" → cocoa powder first. | Rank exact name match first, then brand, then category, then partial matches. | Medium |
| 36 | Nothing appears when tapping the box | No recent, popular or "trending" searches | Show your top 8 searches as chips, plus the customer's last 5. | Medium |
| 37 | Zero-result items | "notebook", "diaper", "sanitary pad" → 0 | Add synonyms (copy, register, pampers, whisper/stayfree) if you stock them. If not, show a "Request this item on WhatsApp" button. These tell you what to stock next. | Medium |

What works well: Hindi script search works (दूध, पनीर, आटा), "doodh", "aata", "sabun", "namak" and "cheeni" work, and there are sort options (Popular, Low → High, High → Low, New).

### A5. Trust

| # | Problem | Fix | Priority |
|---|---|---|---|
| 38 | The header promises "⚡ 30 min", but the Sabji cart says "Sent as soon as our delivery partner is free". | Give one honest promise for each shop ("Veg: 30–45 min", "Restaurant: 30–40 min after cooking"). | Medium |
| 39 | Delivery slots are only "Now" and "Evening 6–8". There is no morning slot for vegetables or milk. | Add "Tomorrow 7–9 AM" (see B6). | Medium |
| 40 | Cart placeholders are cut off: "Number to call for delivery (if differen…", "Quarter No. (e.g. 12…". | Use shorter placeholders ("Quarter no.", "Unit") with a small label above. | Low |
| 41 | Prices like **₹7.5** show paise. | Round to whole rupees (₹8), or show "≈ ₹8 (billed on actual weight)". | Low |
| 42 | There is no shop address/map, licence number, hygiene note, refund or "wrong item" policy, and no real reviews. | Add a short "About us / Our promise" strip (see B11). | Medium |
| 43 | The "Shop is closed now" banner uses the phone's clock. | Fine for India, but also show the next opening time ("Opens 7:00 AM – order now for morning delivery"). | Low |

### Already good (keep these)

Veg marks on every dish, a Veg/Non-veg chooser that remembers the choice, 250 g / 500 g / 1 kg weight chips, "billed on actual weight" honesty note, MRP strike-through with % OFF (for example 20-20 Cashew ₹325 vs ₹599), two clear deliveries explained in the cart, UPI or pay-after-delivery, quarter/unit/address fields saved on the phone, order notes, favourites, points, "Order again" in My orders, photo zoom with swipe, dark mode, reduced-motion support and self-hosted fonts.

---

## Part B – How to make it world-class

Throughout this part, "fit for you" means it works on free GitHub Pages, cheap phones and a small shop.

### B1. Home screen (first screen)

What the big apps do: Blinkit's homepage puts a search bar with example queries at the top, shows a live delivery time, uses picture-rich category tiles, and has "Order Again" in the bottom bar ([NextLeap Blinkit teardown](https://assets.nextleap.app/submissions/ProductTeardown-Blinkit-5ad65415-f8b7-4d55-a8de-f5c17f375085.pdf); [LinkedIn – Rohit V.](https://www.linkedin.com/posts/rohitverma141_productdesign-uxinnovation-productmanagement-activity-7241301368815153152-3LR7)). Quick-commerce apps run festival storefronts and home-screen banners that change by region ([Financial Express](https://www.financialexpress.com/business/news-q-comm-bets-on-small-events-in-stretched-festival-season-4341617)).

Recommended order (top to bottom):
1. Sticky header: logo, "Jalipa Cantt · Free delivery · 30 min", 📞 Call and WhatsApp buttons.
2. Search bar with rotating hints (B2).
3. **One** hero banner, 16:7, about 25 KB, with text on it ("Winter special: Gajar Halwa ₹440/kg"). Change it weekly or for festivals.
4. **Shop switcher**: 4 square tiles in one row (Grocery · Fast food · Sabji · Restaurant), each with a real photo.
5. **Order again** (returning customers only): the last 6 items with + buttons.
6. **Deal of the day**: one card with a countdown to 11 PM.
7. **Bestsellers** row (mixed across shops), then **Offers** row.
8. Grocery category tiles (4 × 2), then "See all".
9. Trust strip (B11).

Carousel rules:
- Baymard's testing found users usually scroll past a carousel before it completes a rotation. It recommends autorotation on desktop but **not on mobile**, and 5–7 seconds per slide where rotation is used ([Baymard](https://baymard.com/research-articles/homepage-carousel)).
- WCAG requires a way to pause anything that moves automatically for more than 5 seconds ([W3C](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html)).
- So, if you want right-to-left auto-scroll: move one card every 4–5 seconds (not a continuous ticker), stop on touch and stay stopped for 10 seconds, stop when off-screen, and never auto-scroll if `prefers-reduced-motion` is on (you already detect this).
- Card size: 140–150 px wide, so about 2.3 cards are visible and the customer can see there is more to swipe.
- Build it with CSS `scroll-snap` plus about 20 lines of JS, with no library.

### B2. Search bar

- **Rotating hint**: "Search 'milk'…" → "Search 'paneer'…" → "Search 'atta'…" → "Search 'jalebi'…", changing every 2.5–3 seconds. Blinkit's search placeholder cycles through keywords like 'rice', 'cookies', 'sweets' ([60fps.design](https://60fps.design/shots/blinkit-christmas-section-animation)). Only rotate words you actually stock, and change them by time of day (morning: milk, bread; evening: momos, pizza).
- **On tap**: show "Recent" (last 5, stored on the phone) and "Popular" chips (from your `rank.json`).
- **Autocomplete** after 1–2 letters, with a photo, name and price. Baymard rates autocomplete suggestions as essential ([Baymard guideline #359](https://baymard.com/guidelines/359-autocomplete-query-suggestions)).
- **Typo tolerance**: Fuse.js (threshold about 0.35), plus a synonym file `syn.json`: `{"bhindi":["okra","lady finger","भिंडी"], "maggi":["maggie","magi","noodles"], "dahi":["curd","yogurt"], "copy":["notebook","register"]}`.
- **Hindi to English**: you already store a Hindi name. Also store a Hinglish key (e.g. "tamatar, tamatar, tometo").
- **Voice search** 🎤: the browser's SpeechRecognition API works in Chrome on Android but not in all browsers, and it may send audio to a server ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition)). Show the mic only when the browser supports it, and set language to `hi-IN` (it understands both Hindi and Hinglish).
- **Cross-shop results**: group them as "Grocery (4) · Sabji (1) · Fast food (2)".

### B3. Product cards

| Element | Recommendation |
|---|---|
| Grid | 2 columns on phones (about 165 px cards). 3 columns only for category tiles. |
| Photo box | Always **1:1 square**, white (#fff) background for packed goods and light cream for food. |
| Landscape or portrait photos | Use `object-fit: contain` inside the square with a **blurred, enlarged copy of the same photo** behind it (CSS `filter: blur(12px)` on a second layer, or bake it in when exporting). Nothing is cut and there are no ugly bars. Better still, crop to square when exporting. |
| Badges | Top-left, maximum 1 badge: "🔥 Bestseller", "NEW", or "25% OFF". Never more than 1 per card. |
| Price | **₹34** big and bold, with ~~₹40~~ MRP struck through next to it only if it's really higher. Show the % OFF badge only when it's 5% or more. |
| Size | "1 kg" / "500 g" / "250 ml" in grey under the name, always in the same place. |
| Add button | "ADD" (40 px tall). After tapping, it becomes a full-width "− 1 +" stepper, with both buttons 40 × 40 px or larger. |
| Veg mark | FSSAI symbol for food items (B7). |
| Name | Title Case, 2 lines maximum, then the Hindi name on 1 line. |

### B4. Grocery tab

- **Category structure** (about 12 top-level categories with sub-categories): Dairy, Bread & Eggs · Atta, Rice & Dal · Oil, Ghee & Masala · Snacks & Namkeen · Biscuits & Chocolates · Cold drinks & Juices · Ice cream · Mithai & Bakery · Tea, Coffee & Breakfast · Personal care · Cleaning & Home · Pooja, Stationery & Gifts. You have 26 chips now, which is too many to scan.
- **Inside a category**: a left vertical sub-category rail (the Blinkit/Zepto pattern), with filter chips for brand and price and sort (you already have sort).
- **Combos**: "Chai combo" (Tea 250 g + Sugar 1 kg + Parle-G), "Poha breakfast", "Rajma-chawal kit". BigBasket runs a dedicated combo range ([BigBasket bb Combo](https://www.bigbasket.com/pb/bb-combo/)).
- **Frequently bought together**: Instamart product pages show a "Frequently bought together" row ([Instamart](https://instamart.in/p/sunfeast-fantastik-wafer-rolls-mini-treats-home-pack-ACS159OFBR)). You can make this from your own order history: export pairs once a week into `pairs.json`, then show 3 items under the cart.
- **Out of stock**: grey out and show "Notify me on WhatsApp" instead of hiding the item.

### B5. Fast food tab

- Sections: Dosa · Uttapam · Chowmein & Momos · Pav Bhaji · Pizza · Burger & Sandwich · Hot snacks. Yours are already good.
- **Half / Full and size choices** in a small bottom sheet. On Swiggy, items like "Chicken Biryani [Half]" are marked "customizable", and full portions show weights such as "full [425 g]" ([Swiggy – Ashrafi Biryani](https://www.swiggy.com/city/kharagpur/ashrafi-biryani-inda-branch-inda-and-malancha-rest1194896); [Swiggy – Shanti](https://www.swiggy.com/city/ahmedabad/shanti-vastral-bapunagar-rest128800)). Use this to merge "Chowmein" and "Chowmein Half" and "Momos 8 pc / 4 pc" into one card each.
- **Add-ons**: extra cheese, extra pav, cold drink.
- **Preparation time** on each card: "⏱ 15 min". Zepto Cafe says its snacks arrive "prepared and dispatched within minutes" ([Zepto](https://www.zepto.com/category/snacks)).
- Real photos on a steel plate are fine. Just shoot them square (Part C).

### B6. Vegetables (Sabji Express)

- **Daily rate board** at the top: "🟢 Today's rates · updated 7:10 AM · 15 Dec". Show "▼ ₹5 cheaper than yesterday" or "▲" arrows on items whose price changed.
- **Weight chips**: 250 g / 500 g / 1 kg (you have these). Show the **price per chip** ("250 g ₹8") instead of only ₹/kg. Instamart sells vegetables as "250 g", "100 g × 2", "1 kg × 3" and bunches ([Instamart vegetables](https://instamart.in/sc/fresh-vegetables/fresh-vegetables-6822eeeded32000001e25aa2/st)).
- Leafy greens sold **per bunch** (dhaniya, pudina, palak), not per kg. "Coriander ₹150/kg" scares people even if 100 g is ₹15.
- **Freshness message**: "Bought from Barmer mandi this morning · not happy? We replace it free".
- **Morning slots**: BigBasket runs 2-hour slots from 6–8 AM onwards ([BigBasket delivery slots](https://www.bigbasket.com/fp/web/delivery-slot/)). For you, 3 slots are enough: "Tomorrow 7–9 AM", "Today 11–1", "Today 5–7 PM". Accept slot orders until 10 PM the night before.

### B7. Restaurant (Marwar Rasoi)

- **Veg mark**: FSSAI defines vegetarian as a green filled circle inside a green-outlined square, and non-vegetarian as a **brown filled triangle** inside a brown-outlined square ([FSSAI Labelling and Display Regulations 2020](https://fssai.gov.in/upload/uploadfiles/files/Comp_Labelling.pdf)). Use the triangle, not a red dot (it's the current standard).
- **Veg / Non-veg behaviour** (what you asked for):
  - Default is **Veg** until the customer chooses. Show the chooser as two big buttons at the top, not as a blocking sheet.
  - Veg customers see only veg (non-veg is hidden completely, not just placed lower), similar to Zomato's Veg Mode, which shows only veg restaurants and dishes ([NewsBytes](https://www.newsbytesapp.com/news/science/how-to-activate-veg-only-mode-on-zomato/story)).
  - Non-veg customers see Non-veg bestsellers first, then Chicken, Fish, then the Veg sections.
  - Remember the choice on the phone, and always show a toggle "🟢 Veg only ⇄ 🟤 Non-veg + veg".
- **"Bestseller dishes" carousel** right under the toggle (6 dishes, from your `rank.json`).
- **Thalis / combos**: "Marwari Veg Thali" (dal, sabzi, 4 roti, rice, salad), "Paneer combo", "Chicken curry + 4 roti", "Biryani + raita + Coke". Combos lift average order value and are easy for families. Zomato restaurant menus commonly have a "Combo Meal" section ([Zomato – Chicago Pizza](https://www.zomato.com/ncr/chicago-pizza-1-nehru-place-new-delhi/order)).
- **Half / Full** for curries and biryani, and **spice level** (Mild / Medium / Marwari Spicy 🌶️🌶️🌶️) in the dish sheet. Swiggy lets customers add special cooking instructions ([NewsBytes](https://www.newsbytesapp.com/news/science/customize-your-swiggy-order-with-chef-instructions-like-a-pro/story)).
- **Photos**: real, square, top or 45° angle (Part C).
- **Kitchen status**: "🟢 Kitchen open · ready in ~25 min", or "Opens 11:30 – pre-order now" (you have this, and it's good).

### B8. Cart and checkout

Your cart is already strong. To make it world-class:
- **One screen**: Items → Address (pre-filled) → Slot → Pay → **Place order**. Ask for name and phone here (not at entry), with auto-fill.
- **Address**: a dropdown of **Unit / Area** (177 MH, Officers' Mess, specific lines) plus a Quarter no. field plus landmark. Remember up to 3 addresses ("Home", "Office").
- **Slots**: "Now (30 min)" · "Today 5–7 PM" · "Tomorrow 7–9 AM".
- **Order note**: chips like "Ring bell", "Call on arrival", "Less spicy", "No onion".
- **WhatsApp confirmation**: after placing, open a pre-filled WhatsApp message with order no., items and total (you already use wa.me links). For automatic messages later, WhatsApp requires the customer's opt-in before a business messages them ([Meta for Developers](https://developers.facebook.com/documentation/business-messaging/whatsapp/getting-opt-in)).
- **Tracking**: 4 steps the shop taps in its app: ✅ Received → 👨‍🍳 Preparing/Packing → 🛵 Out for delivery → 📦 Delivered. These are the same stages Swiggy shows (Preparing → Picked up → Out for delivery) ([Swiggy app manual](https://github.com/Lalith-Adithya-k/AdithyaTechWorks/wiki/Swiggy-Mobile-App-User-Manual)). Store the status in the order document and poll every 30 seconds only while the page is open (this saves reads).
- **Minimum-friction rule**: no OTP, no password, and no account needed to order.

### B9. Graphics and animation (all light enough for cheap phones)

- **Add-to-cart**: a small "+1" bubble flies to the cart bar (CSS `transform` only, 300 ms), and the cart bar bounces once. No libraries.
- **Skeleton loading**: grey card shapes for at most 1–2 seconds instead of "⏳ Loading…" text.
- **Carousels**: CSS `scroll-snap`, so there is no JS jank.
- **Respect `prefers-reduced-motion`** ([MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion)). You already detect it, so keep that.
- **Colours**: keep your yellow header and green buttons (they're familiar from Blinkit). One accent per shop: Grocery yellow, Fast food orange, Sabji green, Rasoi maroon (you already do this on the home cards). Keep everything else white or light grey.
- **Fonts**: you use Mukta + Baloo 2, which are good Hindi + English fonts. Only load the weights you use (400, 700), and add the Devanagari subset. Noto Sans Devanagari is a free fallback ([Google Fonts](https://fonts.google.com/specimen/Noto+Sans+Devanagari)).
- **Icons**: emoji are fine and weigh nothing. Use them consistently, one per category.
- **Dark mode**: you already follow the phone setting. Make sure white-background product photos get a light rounded box in dark mode so they don't glare.

### B10. Loyalty and repeat orders

- **"Order again"** on the home screen for returning customers. It is the biggest repeat-order driver in quick commerce, and Blinkit puts it in the bottom bar ([NextLeap](https://assets.nextleap.app/submissions/ProductTeardown-Blinkit-5ad65415-f8b7-4d55-a8de-f5c17f375085.pdf)).
- **Points**: you have them. Make the rule simple and visible ("₹100 = 1 point · 50 points = ₹50 off") and show the points in the cart.
- **Referral**: "Share with a neighbour" opens a WhatsApp share of the site link with `?ref=9xxxxxxxxx`. Both people get ₹30 off on the first order. Track it by phone number only.
- **Festival offers**: Diwali mithai boxes, Holi gujiya, Raksha Bandhan gift packs, Army Day / unit-function bulk orders (snacks for 50 people).
- **Reminders without spam**: at most 1 WhatsApp broadcast a week, only to people who ticked "Send me offers on WhatsApp". Use a WhatsApp Business **broadcast list**, which only reaches people who saved your number.

### B11. Trust

- **Trust strip** on home and cart: "🛵 Free delivery inside Jalipa Cantt · ⏱ 30 min · 📞 Call [your number] · 🕖 7 AM–11 PM · ✅ Wrong or damaged item? Free replacement".
- **Hygiene/fresh**: "Veg from Barmer mandi every morning", "Sweets made in our kitchen today", and an FSSAI licence number if you have one.
- **Honest reviews**: only let customers who actually received an order rate it (you already have a rating flow after orders). Show the average and count ("⭐ 4.6 from 212 orders") and the 3 latest written reviews, including a critical one if it exists. Never write reviews yourself.
- **Google reviews**: link to your Google Business Profile reviews (B12).

### B12. Speed and SEO

- **Images**: 480 × 480 for dishes and 400 × 400 for packs, in **WebP at quality 70–75 (about 15–30 KB)**. WebP/AVIF usually compress better than JPEG ([web.dev](https://web.dev/learn/performance/image-performance)). Keep a JPEG fallback only if you see very old phones.
- **Lazy loading**: use `<img loading="lazy">` for everything below the first screen ([web.dev](https://web.dev/articles/browser-level-image-lazy-loading)), and eager-load only the hero image and the first 4 cards.
- **PWA**: add a 192 px icon and a service worker that caches the app, fonts and last menu, and show your own "📲 Add to Home screen" button after a customer's 2nd order.
- **Google Business Profile**: free, and shows you on Google Search and Maps with photos, hours, products and reviews ([Google Business Profile](https://business.google.com/in/business-profile/)). Create one each for "177 MH Wet Canteen", "Marwar Rasoi" and "Sabji Express". If customers can't walk into the cantonment, set up as a **service-area business** and hide the address, as Google requires for businesses without a storefront for customers ([Google Help](https://support.google.com/business/answer/10514137)). Put your order link in the "Order online" or website field.

---

## Part C – Product photos: getting them legally

### C1. Branded packaged products

| Source | How | Rules |
|---|---|---|
| **Your distributor / brand sales rep** (Amul, HUL, ITC, Nestlé, Parle, Britannia, Coca-Cola) | WhatsApp or email: "We are a retailer (177 MH Wet Canteen). Please share product images or the retailer catalogue for listing your products on our order page." Distributors usually have a product image pack for retailers. | Save the reply as proof of permission. |
| **Official brand websites / press kits** | Many brands have "Media / Press" pages. | Using them is generally tolerated for retailers selling genuine stock, but it's not automatic. Ask when possible and never edit logos. |
| **Open Food Facts** | You already credit it in your footer. Product images are licensed CC BY-SA, but they may contain graphics covered by copyright or trademark ([Open Food Facts](https://world.openfoodfacts.org/data)). | Keep the visible credit "Photos: Open Food Facts (CC BY-SA)". If you edit an image, share the edit under the same licence. |
| **Your own phone** | A 2-minute light-box shoot (C2) gives the most consistent look. | Allowed. You are photographing goods you sell. |

**What you must NOT do:**
- Don't download photos from **Blinkit, Zepto, Instamart, BigBasket, Amazon or Flipkart**. Those images are owned by the platform or brand and covered by their terms of use.
- Don't take Google Images results "because they're on the internet".
- Don't remove watermarks.
- Don't use stock photos as the photo of a specific branded pack.
- Pexels says depicted trademarks, logos and brands may still be protected ([Pexels help](https://help.pexels.com/hc/en-us/articles/360042295214-Can-I-use-the-photos-and-videos-for-a-commercial-project)).

### C2. Your own sweets, dishes, fast food and vegetables

**DIY photo box (₹300–500):**
- A big cardboard box with 3 sides cut into windows, covered with white butter paper or a thin white cloth.
- An A3 white chart paper curved from the back wall to the floor (no corner line).
- Two cheap white LED bulbs or tube lights on the left and right, outside the paper.
- Or simply use a window with indirect daylight (no direct sun) and a white chart paper as a reflector.

**Shooting rules:**
- Packs: straight on at eye level, front label facing the camera, filling 80–90% of the frame. Wipe the pack first, and no hands.
- Sweets: 45° angle on a steel or white plate, 5–6 pieces arranged, one piece cut to show the inside.
- Curries/dal: shoot from the top in a dark katori or the actual serving box you deliver in, with a few garnish leaves.
- Dosa/pizza/thali: from the top (flat-lay).
- Vegetables: a heap of fresh pieces on a white or light wooden board, sprinkled with water drops, and 1 cut piece.
- Phone settings: clean the lens, turn the flash off, tap to focus, lower exposure a little, and shoot in **square (1:1)** mode.
- Shoot your **real portions in real boxes**. It sets honest expectations.

**Free editing tools:**
- **Snapseed** (Google, free on Android): brightness, white balance, sharpen, straighten, crop to 1:1 ([Google Play](https://play.google.com/store/apps/details?id=com.niksoftware.snapseed&hl=en_IN)).
- **Background removal**: note that remove.bg's standalone site **closed on 1 December 2026** and moved into Canva as a paid feature. Clipdrop gives 20 free HD removals per 24 hours ([SaaSTrials, Dec 2026](https://www.saastrials.com/guides/free-ai-background-removers); [Clipdrop](https://clipdrop.co/remove-background)). Do 20 products a day and the catalogue is done in about a month.
- **Squoosh** (free, in the browser): convert to WebP and check the file size.

**Free stock for generic items only** (plain onion, tomato, generic jalebi):
- **Unsplash**: free for commercial use with no permission needed, but you can't compile its images into a competing image service ([Unsplash License](https://unsplash.com/license)).
- **Pexels**: free for commercial use, attribution not required. Don't use the photos as part of your trademark or business name ([Pexels License](https://www.pexels.com/license/)).
- Always add "Representative image" for stock photos of food you cook. Prefer your own photos for sweets and dishes.

### C3. Ideal photo spec for your site

| | Packed goods | Sweets / dishes / fast food | Vegetables | Hero banner |
|---|---|---|---|---|
| Shape | 1:1 | 1:1 | 1:1 | 16:7 |
| Size | 400 × 400 | 480 × 480 | 400 × 400 | 1080 × 470 |
| Background | Pure white #FFFFFF, product 80–90% of frame | Light neutral (cream/steel/wood), no clutter | White or light wood | Photo + 1 line of text |
| Format | WebP q≈75 (JPEG q≈78 fallback) | WebP q≈72 | WebP q≈72 | WebP q≈70 |
| File size | 12–25 KB | 20–35 KB | 15–30 KB | ≤ 40 KB |
| Never | Bars baked in, hands, back of pack, upside-down | AI-looking images without a "representative" label | Wilted or stock-perfect fakes | Text below 18 px |

---

## Part D – Prioritised action plan

### D1. Top 15 changes, in order of impact on orders

| # | What to do | How hard | Expected benefit |
|---|---|---|---|
| 1 | **Stop the daily menu outage**: serve Grocery and Fast food prices as a static JSON on GitHub Pages, keep a last-known menu on the phone, show a retry/WhatsApp message on failure, and find what uses 50,000 reads a day. | Medium | Biggest of all. The main shop is visible all day, including the lunch rush. |
| 2 | **Remove the sign-up wall**: browse first, ask for name/phone at checkout, and fix "Welcome to Marwar Rasoi". | Easy | More first-time visitors look at prices and order. |
| 3 | **Fix the 9 sweets photos plus Snickers (back), Cloves (upside down), the 6 grey-bar fast-food photos and the laddu.** | Easy | The first screen of Grocery looks professional. |
| 4 | **Restaurant defaults to Veg**, non-veg hidden for veg users, cold drinks moved to the cart, Bestseller dishes carousel at the top. | Easy | Vegetarian families feel safe ordering, and dishes are seen first. |
| 5 | **Search fixes**: correct the hint (remove "Parle" or stock it), add Fuse.js and a synonym list (bhindi, paner, chiken, maggi…), and show results from all shops. | Medium | Fewer "not found" moments, so more orders. |
| 6 | **Bigger touch targets and a 2-column grid**, Title Case names, Hindi at 13–14 px. | Easy | Fewer mis-taps, easier reading for all ages. |
| 7 | **Home screen**: Order again, Bestsellers, one offer banner, trust strip. | Medium | More repeat and impulse orders. |
| 8 | **Re-export all photos at 400–480 px using the 40 KB budget** (WebP), and auto-crop white margins. | Medium | Sharper food photos and bigger products in each square. |
| 9 | **Thalis/combos plus Half/Full plus spice level** in the Restaurant and Fast food menus. | Medium | Higher average order value and fewer phone calls asking "half milega?". |
| 10 | **Sabji**: "rates updated 7:10 AM" stamp, price per chip, greens per bunch, and a "Tomorrow 7–9 AM" slot. | Easy | Proof of freshness, and morning pre-orders. |
| 11 | **Order tracking (4 steps)** plus a WhatsApp confirmation message. | Medium | Fewer "where is my order?" calls, and more trust. |
| 12 | **Trust strip and real verified reviews** ("⭐ 4.6 from 212 orders"). | Easy | Higher conversion from new families. |
| 13 | **Google Business Profile** for all 3 brands, with the order link and real photos. | Easy | New customers find you on Google Maps and Search. |
| 14 | **PWA**: service worker, 192 px icon, "Add to Home screen" prompt after the 2nd order. | Medium | An app-like icon on the phone, and faster repeat visits. |
| 15 | **Re-shoot your own sweets, dishes and the messy shelf photos** in a light box, about 20 a day. | Medium (time) | A consistent, premium-looking catalogue that you own. |

### D2. Ideal mobile home screen (360 px)

```
┌──────────────────────────────────────┐
│ [logo] 177 Wet Canteen     📞  💬    │  ← sticky yellow header
│ Jalipa Cantt · 🛵 Free · ⚡ 30 min    │
│ ┌──────────────────────────────────┐ │
│ │ 🔍 Search "paneer"…          🎤  │ │  ← hint rotates every 3 s
│ └──────────────────────────────────┘ │
├──────────────────────────────────────┤
│ ┌──────────────────────────────────┐ │
│ │  WINTER SPECIAL                  │ │  ← 1 hero, 16:7, ≤40 KB
│ │  Gajar Halwa ₹440/kg  [Order ›]  │ │
│ └──────────────────────────────────┘ │
│ ┌──────┐┌──────┐┌──────┐┌──────┐     │
│ │ 🛒   ││ 🍕   ││ 🥬   ││ 🍛   │     │  ← 4 shop tiles, real photos
│ │Grocry││Fast  ││Sabji ││Rasoi │     │
│ └──────┘└──────┘└──────┘└──────┘     │
│ 🔁 Order again                 See ›  │  ← returning customers only
│ [Amul Milk +] [Bread +] [Eggs +] →    │
│ ⏰ Deal of the day · ends 10:59 PM    │
│ ┌──────────────────────────────────┐ │
│ │[img] Kaju Katli 250 g ₹199 ~₹220~│ │
│ │                        [ ADD ]   │ │
│ └──────────────────────────────────┘ │
│ 🔥 Bestsellers                 See ›  │  ← swipe; moves 1 card / 5 s,
│ [img][img][img] →                     │    stops on touch
│ 🏷 Offers                      See ›  │
│ [img][img][img] →                     │
│ Shop by category                      │
│ [Dairy][Atta][Oil][Snacks]            │  ← 4×2 picture tiles
│ [Biscuit][Drinks][Mithai][Home]       │
│ ✅ Free delivery · 📞 [your number]   │  ← trust strip
│ 🕖 7 AM–11 PM · Wrong item? Replaced  │
├──────────────────────────────────────┤
│ 🛒 3 items · ₹245     View cart ›     │  ← sticky cart bar
└──────────────────────────────────────┘
```

### D3. Ideal Restaurant tab (Marwar Rasoi)

```
┌──────────────────────────────────────┐
│ [logo] Marwar Rasoi        📞  💬    │
│ 🟢 Kitchen open · ready in ~25 min   │
│ 🔍 Search "paneer", "biryani"…       │
├──────────────────────────────────────┤
│ ┌─────────────────┬────────────────┐ │
│ │ (🟢) VEG ONLY ✓ │ (🟤) NON-VEG   │ │  ← default VEG, remembered
│ └─────────────────┴────────────────┘ │
│ [Thali][Paneer][Dal][Tandoor][Roti]→  │  ← chips (veg list only)
│ ⭐ Bestseller dishes                  │
│ ┌────────┐┌────────┐┌────────┐ →      │
│ │ [photo]││ [photo]││ [photo]│        │  ← real photos, 1:1
│ │🟢Paneer││🟢Dal   ││🟢Veg   │        │
│ │ Butter ││ Tadka  ││ Thali  │        │
│ │ ₹190   ││ ₹150   ││ ₹180   │        │
│ │ [ADD]  ││ [ADD]  ││ [ADD]  │        │
│ └────────┘└────────┘└────────┘        │
│ 🍱 Thalis & Combos                    │
│ ┌──────────────────────────────────┐ │
│ │[photo] 🟢 Marwari Veg Thali  ₹180│ │
│ │ Dal·Sabzi·4 Roti·Rice·Salad      │ │
│ │ ⏱ 25 min        [ ADD ▸ options ]│ │
│ └──────────────────────────────────┘ │
│ 🧀 Paneer Specials                    │
│ ┌──────────────────────────────────┐ │
│ │[photo] 🟢 Shahi Paneer           │ │
│ │ Half ₹120 · Full ₹210            │ │  ← tap ADD → sheet:
│ │ 🌶 Mild / Medium / Spicy  [ADD]  │ │    Half/Full + spice + note
│ └──────────────────────────────────┘ │
│ … Dal & Sabzi · Roti · Rice …        │
├──────────────────────────────────────┤
│ 🛒 2 items · ₹390   View cart ›       │
│ (cart suggests: Coke ₹20 · Raita ₹40)│  ← drinks moved here
└──────────────────────────────────────┘

NON-VEG selected → order becomes:
⭐ Non-veg bestsellers → 🍗 Tandoori → 🍛 Chicken curries →
🍚 Biryani → 🐟 Fish → then 🟢 Veg sections → Roti & Rice
(each dish keeps its 🟢 / 🟤 FSSAI mark)
```

---

## Notes and limitations

- The database quota error was seen live on 15 Dec 2026 from about 11:30 AM IST. My tests made only a few dozen database reads, which is far too few to cause it. Please check Firebase console → Firestore → Usage to see the daily pattern and confirm what uses most reads.
- Grocery said 636 items, but only about 205 product cards appeared on screen in sections, so the photo audit covers the 299 distinct photos that rendered, not every product.
- I didn't place a real order, so I didn't test what happens after "Place order" (the WhatsApp hand-off, the UPI QR screen and tracking).
- Competitor features change often. The links above were checked on 15 Dec 2026.

DONE.
