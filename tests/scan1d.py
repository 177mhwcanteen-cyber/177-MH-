"""177 MH कैंटीन — 📏 पक्का नियम (विक्रम जी, 19-12-2026): कैमरा सिर्फ़ 1D (लकीरों वाला) बारकोड पढ़े।
2D (QR/DataMatrix/Aztec/PDF417) — पैकेट पर कंपनी का QR, पास पड़े फ़ोन/पोस्टर/UPI का QR — कभी बिल में नहीं, और
कभी असली बारकोड को न छिपाए। छूट सिर्फ़ अपने 2D की: चालान BHC1|tr_…, रैक-स्टिकर R7-3, बिल-नंबर, ऐप में दर्ज सामान का कोड।
उपयोग: python3 tests/scan1d.py <www फ़ोल्डर> <स्क्रीनशॉट फ़ोल्डर>"""
import asyncio, os, sys, threading, http.server, functools
from playwright.async_api import async_playwright

WWW = os.path.abspath(sys.argv[1])
H = os.path.dirname(os.path.abspath(__file__))
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 8781), functools.partial(http.server.SimpleHTTPRequestHandler, directory=WWW))
srv.RequestHandlerClass.log_message = lambda *a: None
threading.Thread(target=srv.serve_forever, daemon=True).start()
MOCK = open(os.path.join(H, "mock-firebase.js"), encoding="utf8").read()
errs = []


async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch()
        ctx = await br.new_context(viewport={"width": 400, "height": 860}, service_workers="block")
        pg = await ctx.new_page()
        pg.on("pageerror", lambda e: errs.append(str(e)))
        await pg.add_init_script("window.__MOCK__={};window.__USERS__={};if(window===window.top)localStorage.clear();")
        await pg.route("**/lib/vendor.js", lambda r: r.fulfill(body=MOCK, content_type="application/javascript"))
        await pg.route("**/config.js", lambda r: r.fulfill(body="window.SE_CONFIG={};", content_type="application/javascript"))
        await pg.goto("http://127.0.0.1:8781/index.html"); await pg.wait_for_timeout(1500)
        r = await pg.evaluate("""()=>{const it=S.items.find(i=>i.active!==false&&!i.virtual&&/^\\d{13}$/.test(String(i.barcode||"")));
          const known=it?String(it.barcode):"";
          const ok=(c,f)=>SE.scanOk(SE.normCode(c),f);
          const out={
            ean:ok('4987176332592','EAN_13'), badChk:ok('4987176332591','EAN_13'), c128:ok('ABC-1234','CODE_128'),
            qrJunk:ok('COMPANY-INFO-123','QR_CODE'), qrUpi:ok('upi://pay?pa=x@y','QR_CODE'), qrDigits:ok('8901234567894','QR_CODE'),
            dmJunk:ok('0108901234567894','DATA_MATRIX'), pdf:ok('HELLO1234','PDF_417'),
            qrChalan:ok('BHC1|tr_ABC12345','QR_CODE'), qrRack:ok('R7-3','QR_CODE'), qrBill:ok('L01-7','QR_CODE'),
            qrKnown:known?ok(known,'QR_CODE'):true, webFmt:ok('COMPANY','qr_code')};
          // एक फ़्रेम में QR (बीच में) + EAN (किनारे) → EAN ही
          const L=[{rawValue:'BHC1|tr_ABC12345',format:'QR_CODE',boundingBox:{x:170,y:200,width:20,height:20}},
                   {rawValue:'4987176332592',format:'EAN_13',boundingBox:{x:20,y:400,width:240,height:80}}];
          const P=SE.scanPick(L.filter(x=>SE.scanUse(x)));out.pick=P.length===1&&P[0].rawValue==='4987176332592';
          out.pick2D=SE.scanPick([L[0]]).length===1;/* अकेला अपना QR = चले */
          return out}""")
        print(r)
        want = dict(ean=True, badChk=False, c128=True, qrJunk=False, qrUpi=False, qrDigits=False, dmJunk=False, pdf=False,
                    qrChalan=True, qrRack=True, qrBill=True, qrKnown=True, webFmt=False, pick=True, pick2D=True)
        bad = {k: (r.get(k), v) for k, v in want.items() if r.get(k) != v}
        assert not bad, bad
        assert not errs, errs
        await br.close()
    print("✅ सिर्फ़ 1D स्कैन (scan1d) टेस्ट पास")

asyncio.run(main())
