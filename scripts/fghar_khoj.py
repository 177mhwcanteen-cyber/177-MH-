#!/usr/bin/env python3
"""📸 फोटो-घर भरो — खोज (19-12-2026, विक्रम जी: docs/photo-links/DUET-FOTO-GHAR-PROMPT-19-12.txt)
सिर्फ़ GitHub Actions में (fghar-khoj.yml)। सार्वजनिक खोज-पेज से उसी सामान का दुकान-पेज ढूँढकर उसकी फोटो उम्मीदवार बनाता है →
<out>/<id>/k<n>.jpg + <out>/cand.json। foto-gallery / web/order को नहीं छूता — Claude हर फोटो आँख से देखकर ही जोड़ता है।
⛔ तम्बाकू कभी नहीं। उपयोग: python3 scripts/fghar_khoj.py <repo> <out> --probe
"""
import re, sys, time, urllib.parse, urllib.request

UA = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36"
UAD = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"


def req(url, data=None, hdr=None, ua=UA, timeout=25):
    h = {"User-Agent": ua, "Accept": "*/*", "Accept-Language": "en-IN,en;q=0.9"}
    h.update(hdr or {})
    try:
        r = urllib.request.urlopen(urllib.request.Request(url, data=data, headers=h), timeout=timeout)
        return r.status, r.read()
    except urllib.error.HTTPError as e:
        return e.code, b""
    except Exception as e:
        return 0, str(e).encode()


def probe():
    q = "parle g biscuit 250 g"
    E = urllib.parse.quote
    T = [
        ("bing-rss-bb", f"https://www.bing.com/search?format=rss&q={E('site:bigbasket.com ' + q)}", None, {}),
        ("bing-rss-jio", f"https://www.bing.com/search?format=rss&q={E('site:jiomart.com ' + q)}", None, {}),
        ("bing-rss-blinkit", f"https://www.bing.com/search?format=rss&q={E('site:blinkit.com ' + q)}", None, {}),
        ("ddg-html", "https://html.duckduckgo.com/html/", urllib.parse.urlencode({"q": "site:bigbasket.com " + q}).encode(), {"Content-Type": "application/x-www-form-urlencoded"}),
        ("off-search", f"https://world.openfoodfacts.org/cgi/search.pl?search_terms={E(q)}&json=1&page_size=5", None, {}),
        ("jio-page", "https://www.jiomart.com/p/groceries/parle-g-gold-biscuits-1-kg/490001392", None, {}),
        ("blinkit-page", "https://blinkit.com/prn/parle-g-original-glucose-biscuits/prid/14593", None, {}),
    ]
    for name, u, d, h in T:
        for ua in (UA, UAD):
            st, b = req(u, d, h, ua)
            s = b[:300000].decode("utf-8", "ignore")
            links = sorted(set(re.findall(r"https?://(?:www\.)?(?:bigbasket\.com/pd/\d+[^\s\"'<&]*|jiomart\.com/p/[^\s\"'<&]+|blinkit\.com/prn/[^\s\"'<&]+)", s)))[:4]
            og = re.findall(r'og:image"?\s+content="([^"]+)', s)[:2]
            print(f"## {name} [{'mob' if ua == UA else 'desk'}] HTTP {st} · {len(b)} B · links {len(links)} {links} og {og}")
            time.sleep(2)


if __name__ == "__main__":
    if "--probe" in sys.argv:
        probe()
