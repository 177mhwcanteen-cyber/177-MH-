"""🗄️ पुराने दिनों के बिल फ़ोन की याद में (14-12-2026, web/se-dbc.js = window.SBD) — Firebase पढ़ाई घटाना।
बिना ब्राउज़र (node): नकली firebase (Query/CollectionReference/DocumentReference/WriteBatch/Transaction) पर परत की जाँच —
बीता दिन (36 घंटे पुराना) दूसरी बार याद से = 0 पढ़ाई; आज/कल हमेशा Firebase; where वाली पूछ याद से नहीं;
किसी ने बीते दिन का बिल लिखा → निशान → फिर एक बार Firebase; source:"cache" छुआ नहीं; कोई गलती बिल-सेव न रोके।
उपयोग: python3 tests/dbc.py [www]"""
import os, subprocess, sys, json
H=os.path.dirname(os.path.abspath(__file__)); R=os.path.join(H,"..")
SRC=os.path.join(sys.argv[1] if len(sys.argv)>1 else os.path.join(R,"web"),"se-dbc.js")
JS=r"""
const fs=require("fs");
let READS=0,WRITES=[],MARK={};
const NOW=Date.now();
class Query{constructor(path,f){this.path=path;this._f=f||[]}where(...a){return new Query(this.path,[...this._f,a])}
  async get(opt){READS++;const n=3;const docs=[...Array(n)].map((_,i)=>({id:"B"+i,data:()=>({no:"B"+i,total:10*(i+1)}),ref:{path:this.path+"/B"+i}}));
    return {docs,size:n,empty:false,forEach:f=>docs.forEach(f),metadata:{fromCache:!!(opt&&opt.source==="cache"),hasPendingWrites:false}}}}
class CollectionReference extends Query{doc(id){return new DocumentReference(this.path+"/"+id)}}
class DocumentReference{constructor(p){this.path=p}
  async get(){READS++;const x=this.path==="days/_bc/meta/m"?MARK:{};return {exists:Object.keys(x).length>0,data:()=>x}}
  async set(d,o){WRITES.push([this.path,d]);if(this.path==="days/_bc/meta/m")for(const k in d)MARK[k]={toMillis:()=>Date.now()};return}
  async update(d){WRITES.push([this.path,d])} async delete(){WRITES.push([this.path,"del"])}}
class WriteBatch{set(r,d){WRITES.push([r.path,d]);return this}update(r,d){return this}delete(r){return this}}
class Transaction{set(r,d){WRITES.push([r.path,d]);return this}update(){return this}delete(){return this}}
const fsx={Query,CollectionReference,DocumentReference,WriteBatch,Transaction,FieldValue:{serverTimestamp:()=>"SV"}};
const db={collection:p=>new CollectionReference(p),doc:p=>new DocumentReference(p)};
const fb={firestore:Object.assign(()=>db,fsx),auth:()=>({currentUser:{uid:"u1"}})};
global.window=global;global.firebase=fb;global.SE_CONFIG={org:"mh177"};
global.S={isOwner:true,presence:[{name:"साथी",ts:Date.now(),dbc:1},{name:"मालिक",owner:true,ts:Date.now()}]};
global.setTimeout=(f,t)=>{if(t===1600||t===20000)return 0;return require("timers").setTimeout(f,t===300?5:0)};
eval(fs.readFileSync(process.argv[2],"utf8"));
const day=n=>SBD.today(NOW-n*864e5);
const sleep=ms=>new Promise(r=>require("timers").setTimeout(r,ms));
(async()=>{const out={};
  const d3=day(3),d1=day(1),d0=day(0);
  READS=0;let s=await db.collection("days/"+d3+"/bills").get();out.first=READS;out.n1=s.size;
  READS=0;s=await db.collection("days/"+d3+"/bills").get();out.second=READS;out.n2=s.size;out.fc=s.metadata.fromCache;READS=0;s=await db.collection("days/"+d3+"/bills").get();out.third=READS;out.d0=s.docs[0].data().total;out.ref=s.docs[1].ref.path;
  READS=0;await db.collection("days/"+d0+"/bills").get();await db.collection("days/"+d0+"/bills").get();out.today=READS;
  READS=0;await db.collection("days/"+d1+"/bills").get();await db.collection("days/"+d1+"/bills").get();out.yday=READS;
  READS=0;await db.collection("days/"+d3+"/bills").where("by","==","x").get();out.where=READS;
  READS=0;await db.collection("days/"+d3+"/bills").get({source:"cache"});out.cache=READS;
  READS=0;await db.collection("days/"+d3+"/bills").get({source:"server"});out.server=READS;
  /* पुराने ऐप वाला फ़ोन चालू → याद नहीं; साथी के फ़ोन पर याद नहीं */
  S.presence.push({name:"पुराना",ts:Date.now()});READS=0;await db.collection("days/"+d3+"/bills").get();out.oldApp=READS;S.presence.pop();
  S.isOwner=false;READS=0;await db.collection("days/"+d3+"/bills").get();out.saathi=READS;S.isOwner=true;
  /* बीते दिन का बिल लिखा (दूसरे फ़ोन की तरह: सिर्फ़ निशान, अपनी याद भी हटे) */
  await new Transaction().set(db.doc("days/"+d3+"/bills/L9-1"),{no:"L9-1"});
  await db.doc("days/"+d0+"/bills/L14-1").set({no:"L14-1"});
  await sleep(60);
  out.mark=WRITES.filter(w=>w[0]==="days/_bc/meta/m").map(w=>Object.keys(w[1]));
  READS=0;await db.collection("days/"+d3+"/bills").get();out.afterMark=READS;
  /* निशान से 10 मिनट बाद की याद फिर मान्य (घड़ी आगे करके) */
  out.valid=SBD.valid({ts:Date.now()+11*60e3},d3,{[d3]:Date.now()},Date.now()+12*60e3);
  out.validOld=SBD.valid({ts:Date.now()},d3,{[d3]:Date.now()},Date.now());
  out.hold=SBD.cacheable(d1,NOW);out.hold3=SBD.cacheable(d3,NOW);
  console.log(JSON.stringify(out))})().catch(e=>{console.log("ERR "+e.stack);process.exit(1)});
"""
os.makedirs("/tmp/dbc-t",exist_ok=True); p="/tmp/dbc-t/t.js"; open(p,"w").write(JS)
r=subprocess.run(["node",p,SRC],capture_output=True,text=True,timeout=60); print(r.stdout.strip(), r.stderr.strip()[-800:])
o=json.loads(r.stdout.strip().splitlines()[-1])
ok=True
def chk(c,m):
    global ok
    print(("✅ " if c else "❌ FAIL ")+m); ok=ok and c
chk(o["first"]==1 and o["n1"]==3,"बीता दिन पहली बार: Firebase")
chk(o["second"]<=1 and o["third"]==0 and o["n2"]==3 and o["fc"] and o["d0"]==10,"बीता दिन दूसरी बार: फ़ोन की याद, 0 पढ़ाई, वही बिल")
chk(o["ref"].endswith("/B1"),"याद वाले बिल का ref भी सही")
chk(o["today"]==2,"आज के बिल हमेशा Firebase से")
chk(o["yday"]==2,"कल के बिल (36 घंटे के अंदर) Firebase से")
chk(o["where"]==1,"where वाली पूछ याद से नहीं")
chk(o["cache"]==1,"source:cache वैसा ही")
chk(o["server"]==1,"source:server हमेशा Firebase")
chk(o["oldApp"]==1,"कोई फ़ोन पुराने ऐप पर → याद नहीं, Firebase से")
chk(o["saathi"]==1,"साथी के फ़ोन पर याद नहीं")
chk(len(o["mark"])==1 and len(o["mark"][0])==1,"बीते दिन का बिल लिखा → एक निशान (आज वाले पर नहीं)")
chk(o["afterMark"]>=1,"निशान के बाद वह दिन फिर एक बार Firebase से")
chk(o["valid"] and not o["validOld"],"निशान से पुरानी याद अमान्य, बाद की मान्य")
chk((not o["hold"]) and o["hold3"],"36 घंटे का नियम")
print("✅ पूरा टेस्ट पास" if ok else "❌ टेस्ट फेल"); sys.exit(0 if ok else 1)
