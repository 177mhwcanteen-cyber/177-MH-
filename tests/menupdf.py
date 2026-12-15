"""(सिर्फ़ शाखा) रसोई मेन्यू PDF नए भाव से बनाकर हल्की करना — out/menu/menu.pdf (असली) + out/menu/menu-web.pdf (हल्की, ग्राहक-पेज के लिए)।"""
import os, subprocess, sys
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(os.getcwd(), "out", "menu"); os.makedirs(OUT, exist_ok=True)
r = subprocess.run([sys.executable, os.path.join(ROOT, "scripts", "print_designs.py"), OUT], capture_output=True, text=True)
print(r.stdout[-2000:], r.stderr[-2000:])
assert r.returncode == 0, "print_designs फ़ेल"
for dpi, q in ((150, 72), (130, 70), (120, 66)):
    subprocess.run(["pdftoppm", "-r", str(dpi), "-png", "-singlefile", os.path.join(OUT, "menu.pdf"), os.path.join(OUT, "pg")], check=True)
    im = Image.open(os.path.join(OUT, "pg.png")).convert("RGB")
    im.save(os.path.join(OUT, "menu-web.pdf"), "PDF", resolution=dpi, quality=q, optimize=True)
    n = os.path.getsize(os.path.join(OUT, "menu-web.pdf"))
    print("dpi", dpi, "q", q, "size", n)
    if n < 300 * 1024: break
print("original", os.path.getsize(os.path.join(OUT, "menu.pdf")))
assert os.path.getsize(os.path.join(OUT, "menu-web.pdf")) < 330 * 1024
print("✅ menu")
