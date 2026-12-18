"""🍛 मारवाड़ रसोई की फोटो (ऑर्डर-पेज के लिए): web/order/rasoi/<id>.jpg (340px) → web/order/rasoi/s/<id>.jpg
14-12: 200px, ≤8.5 KB। 15-12 (विक्रम जी, Perplexity जाँच): "200px धुंधली — 480×480, 40 KB सीमा का पूरा इस्तेमाल" → अब 480px, ≤40 KB।
असली 340px है, इसलिए 480 पर ज़्यादा बारीकी नहीं आती, पर अच्छी गुणवत्ता से धुंधलापन कम होता है। दुकान में असली फोटो खिंचें तो
web/order/rasoi/<id>.jpg बदलकर यह स्क्रिप्ट दोबारा चलाओ: python3 scripts/rasoi_thumbs.py"""
import os, io, glob
from PIL import Image, ImageFilter
S, KB = 480, 40
D = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "web", "order", "rasoi"); os.makedirs(D + "/s", exist_ok=True); tot = 0
for f in sorted(x for x in glob.glob(D + "/*.jpg") if not x.endswith("_old.jpg")):  # 18-12: _old = पुरानी फोटो, टाइल नहीं
    im = Image.open(f).convert("RGB")
    w, h = im.size; k = min(w, h); im = im.crop(((w - k) // 2, (h - k) // 2, (w - k) // 2 + k, (h - k) // 2 + k))
    im = im.resize((S, S), Image.LANCZOS)
    if k < S: im = im.filter(ImageFilter.UnsharpMask(radius=1.5, percent=50, threshold=2))
    for q in (88, 84, 80, 76, 72, 68, 62, 56, 50, 44, 38):
        b = io.BytesIO(); im.save(b, "JPEG", quality=q, optimize=True, progressive=True)
        if b.tell() <= KB * 1024: break
    open(D + "/s/" + os.path.basename(f), "wb").write(b.getvalue()); tot += b.tell()
print(len(glob.glob(D + "/s/*.jpg")), f"फोटो ({S}px, ≤{KB} KB) ·", tot // 1024, "KB")
