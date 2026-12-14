"""🙈 गल्ला-गुप्त (14-12-2026, विक्रम जी भाग 5): साथी को गल्ले की कोई रकम नहीं — सिर्फ़ ✅ दर्ज / ❌ बाकी; मालिक को सब
उपयोग: python3 tests/gupt.py <www फ़ोल्डर> <स्क्रीनशॉट फ़ोल्डर>"""
import asyncio, os, sys, json, threading, http.server, functools
from playwright.async_api import async_playwright
import datetime as _dt
def _daytime():
    """रात 10 के बाद/सुबह 8 से पहले टेस्ट चले तो ब्राउज़र की घड़ी आज दोपहर 3 बजे (गल्ला-याद/रिपोर्ट दिन के समय वाले हैं) — 12-12"""
    n=_dt.datetime.now();return n.replace(hour=15,minute=0,second=0,microsecond=0) if (n.hour<8 or n.hour>=22) else None

WWW, SHOTS = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2])
os.makedirs(SHOTS, exist_ok=True)
H = os.path.dirname(os.path.abspath(__file__))
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 8797), functools.partial(http.server.SimpleHTTPRequestHandler, directory=WWW))
srv.RequestHandlerClass.log_message = lambda *a: None
threading.Thread(target=srv.serve_forever, daemon=True).start()
MOCK = open(os.path.join(H, "mock-firebase.js"), encoding="utf8").read() + "\n" + open(os.path.join(H, "..", "node_modules/jsbarcode/dist/JsBarcode.all.min.js"), encoding="utf8").read()
errs = []


async def main():
    async with async_playwright() as p:
        br = await p.chromium.launch()
        _cx = await br.new_context(viewport={"width": 400, "height": 860}, service_workers="block")
        if _daytime(): await _cx.clock.install(time=_daytime())
        pg = await _cx.new_page()
        pg.on("pageerror", lambda e: errs.append(str(e)))
        cons = []
        pg.on("console", lambda m: cons.append(m.type + ": " + m.text[:200]))
        await pg.add_init_script("window.__MOCK__={};window.__USERS__={};if(window===window.top)localStorage.clear();")
        await pg.route("**/lib/vendor.js", lambda r: r.fulfill(body=MOCK, content_type="application/javascript"))
        await pg.route("**/config.js", lambda r: r.fulfill(body="window.SE_CONFIG={};", content_type="application/javascript"))
        await pg.goto("http://127.0.0.1:8797/index.html"); await pg.wait_for_timeout(1500)
        await pg.evaluate("S.isOwner=true;S.demo=false;S.db=firebase.firestore();S.uid='own';S.staff='विक्रम जी';S.billsDate=today()")


        # 🙈 14-12 (विक्रम जी, भाग 5): गल्ले की रकम सिर्फ़ मालिक — साथी को ✅ दर्ज / ❌ बाकी, बाकी कुछ नहीं
        r = await pg.evaluate("""async()=>{const W=ms=>new Promise(r=>setTimeout(r,ms));const d=today(),now=Date.now(),o={};
          const M=window.__MOCK__,P='days/'+d+'/galla';M[P]={};
          const t0=new Date();t0.setHours(Math.max(8,new Date().getHours()-2),5,0,0);const ts0=Math.min(t0.getTime(),now-7200000);
          M[P].g1={kind:'open',total:4321,notes:{500:8},ts:ts0,date:d,by:'own',byName:'विक्रम जी'};
          M[P].g2={kind:'count',total:9876,ts:now-600000,date:d,by:'u3',byName:'मुकेश भाई'};
          M[P].g3={kind:'out',adv:true,to:'💸 एडवांस',person:'रमेश',total:777,ts:now-500000,date:d,by:'u3',byName:'मुकेश भाई'};
          /* मालिक: सब कुछ, रकम के साथ */
          S.isOwner=true;S.uid='own';try{SG._u&&SG._u()}catch(e){}SG._u=SG.listen(d);await W(200);
          SG.ghMark(M[P].g1);await W(50);SG.ghMark(M[P].g2);SG.ghAdv('g3',M[P].g3,false);await W(150);
          o.ownN=S.galla.length;const oh=SG.dayHTML();o.ownAmt=/9,876|9876/.test(oh);
          const gh=M['days/'+d+'/meta'].gh;o.ghNoAmt=!JSON.stringify({...gh,adv:null}).match(/4321|9876/);o.ghAdv=gh.adv&&gh.adv.g3&&gh.adv.g3.t===777;
          /* साथी: सिर्फ़ अपनी एंट्री पढ़े (where by==uid) */
          S.isOwner=false;S.uid='u2';S.staff='मनोहर जी';try{SG._u&&SG._u()}catch(e){}SG._u=SG.listen(d);await W(200);
          o.stN=S.galla.length;o.stList=SG.list().map(g=>g.kind+(g._s?'*':''));
          const sh=SG.dayHTML();o.sh=sh.replace(/<[^>]+>/g,' ').replace(/\\s+/g,' ').slice(0,600);
          o.leak=/4,321|4321|9,876|9876|होना चाहिए|फ़र्क/.test(sh);o.gr=/9,876|4,321/.test(SG.graphHTML(false));
          o.st1=(SG.staffStatus()||{}).t||'';
          o.adv=(window.SAD&&SAD.outs?SAD.outs():SG.advAll()).some(g=>g.person==='रमेश');
          /* साथी की अपनी गिनती → ✅ आपकी गिनती दर्ज */
          M[P].g4={kind:'count',total:5555,ts:now-1000,date:d,by:'u2',byName:'मनोहर जी'};S.db.collection(P).doc('g4').set(M[P].g4);await W(150);
          o.stN2=S.galla.length;o.st2=(SG.staffStatus()||{}).t||'';o.own5=/5,555|5555/.test(SG.dayHTML());
          /* पुराने 7 दिन: सिर्फ़ अपनी */
          const y=(()=>{const x=new Date(d+'T12:00:00');x.setDate(x.getDate()-1);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')})();M['days/'+y+'/galla']={y1:{kind:'count',total:3333,ts:now-864e5,date:y,by:'u3',byName:'मुकेश भाई'}};
          let ok=true;try{await SG.loadOld()}catch(e){ok=false}o.old=ok;o.oldLeak=JSON.stringify(SG.advAll()).includes('3333');
          try{SG._u&&SG._u()}catch(e){}S.isOwner=true;S.uid='own';S.staff='विक्रम जी';SG._u=SG.listen(d);await W(150);return o}""")
        print(r)
        assert r["ownN"] == 3 and r["ownAmt"] and r["ghNoAmt"] and r["ghAdv"], r
        assert r["stN"] == 0 and "open*" in r["stList"] and "count*" in r["stList"], r
        assert not r["leak"] and not r["gr"], r
        assert "दर्ज" in r["st1"] or "बाकी" in r["st1"], r
        assert r["adv"], r
        assert r["stN2"] == 1 and "आपकी गिनती दर्ज" in r["st2"] and not r["own5"], r
        assert r["old"] and not r["oldLeak"], r
        # Firebase नियम: साथी सिर्फ़ अपनी गल्ला-एंट्री पढ़े
        rules = open(os.path.join(H, "..", "firestore.rules"), encoding="utf8").read()
        line = [l for l in rules.splitlines() if "match /days/{date}/galla/{id}" in l][0]
        assert "allow read: if isOwner() || (active() && resource.data.by == request.auth.uid)" in line, line
        await pg.evaluate("S.tab='day';showTab()"); await pg.wait_for_timeout(400)
        await pg.evaluate("S.isOwner=false;S.uid='u2';typeof renderDay==='function'&&renderDay()"); await pg.wait_for_timeout(300)
        await pg.screenshot(path=f"{SHOTS}/gupt-saathi.png")
        txt = await pg.evaluate("document.body.innerText")
        assert "9,876" not in txt and "4,321" not in txt, "साथी की स्क्रीन पर रकम"
        await pg.evaluate("S.isOwner=true;S.uid='own'")
    srv.shutdown()
    assert not errs, errs
    print("✅ गल्ला-गुप्त टेस्ट पास")

asyncio.run(main())
