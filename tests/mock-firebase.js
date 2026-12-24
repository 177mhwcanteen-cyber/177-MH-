/* 🌙 24-12: रात 10–12 के बीच चलने पर "आज का सार" अपने-आप खुलकर टेस्ट के क्लिक ढक देता था (charts/din) — टेस्ट में आज का दिखा हुआ मानो; night.py/rpt.py खुद निशान हटाकर जाँचते हैं */
try{const _d=new Date(),_k=_d.getFullYear()+"-"+String(_d.getMonth()+1).padStart(2,"0")+"-"+String(_d.getDate()).padStart(2,"0");localStorage.setItem("se_night",_k);localStorage.setItem("se_night_st",_k)}catch(e){}
/* पुराने टेस्ट सेटिंग के हर हिस्से को सीधे छूते हैं → सेटिंग पहले जैसी लंबी (नया मेन्यू tests/menu.py में जाँचा जाता है) */
if(window.__SET_FLAT__===undefined)window.__SET_FLAT__=true;
/* टेस्ट के लिए नकली Firebase (असली नेटवर्क नहीं) */
(()=>{const D=window.__MOCK__||{};window.__MOCK__=D;const subs=[];
const clone=x=>JSON.parse(JSON.stringify(x));
function coll(p){D[p]=D[p]||{};return D[p]}
/* 07-12: असली Firestore की तरह सिर्फ़ उसी संग्रह/doc के सुनने वाले जागें (पहले हर लिखाई पर सारे — बिल सेव पर 1500 सामान दोबारा छँटते थे, गति-टेस्ट झूठा). window.__MOCK_ALL__=true = पुराना तरीका */
const notify=cp=>{if(window.__MOCK_LOG)window.__MOCK_LOG.push(cp);return setTimeout(()=>subs.forEach(s=>{if(window.__MOCK_ALL__||!s.p||cp===undefined||s.p===cp)s()}),0)};
function snapDoc(p,id){const c=D[p]||{};const ex=id in c;return {exists:ex,id,ref:docRef(p+"/"+id),data:()=>ex?clone(c[id]):undefined}}
/* असली Firestore की तरह: set(…,{merge:true}) में अंदर के map भी मिलते हैं (22-11: पहले पूरा map बदल जाता था → खेप-टेस्ट में "done" खो जाता था) */
function deepM(old,d){const o=applyInc(old,{});for(const [k,v] of Object.entries(d)){if(v&&typeof v==="object"&&!Array.isArray(v)&&v.__inc==null&&!v.__union&&(o[k]==null||(typeof o[k]==="object"&&!Array.isArray(o[k]))))o[k]=deepM(o[k]||{},v);/* 08-12: नए map के अंदर increment भी (असली Firestore जैसा) */else Object.assign(o,applyInc(o,{[k]:v}))}return o}
function applyInc(old,d){const o={...(old||{})};for(const [k,v] of Object.entries(d)){if(v&&v.__inc!=null)o[k]=(+o[k]||0)+v.__inc;else if(v&&v.__union)o[k]=(o[k]||[]).concat(v.__union);else o[k]=v}return o}
/* 07-12: असली SDK की तरह prototype (DocumentReference/WriteBatch/Transaction/CollectionReference) — ऐप की लिखाई-परतें (capGuard, SDL uts) टेस्ट में भी चलें */
const DRP={get:async function(){return snapDoc(this._cp,this.id)},
 set:async function(d,opt){const c=coll(this._cp);c[this.id]=clone(opt&&opt.merge?deepM(c[this.id],d):applyInc({},d));notify(this._cp)},
 update:async function(d){const id=this.id,cp=this._cp;if(!(id in coll(cp)))throw {code:"not-found"};coll(cp)[id]=clone(applyInc(coll(cp)[id],d));notify(cp)},
 delete:async function(){delete coll(this._cp)[this.id];notify(this._cp)},
 onSnapshot:function(fn){const cp=this._cp,id=this.id;const s=()=>fn(snapDoc(cp,id));s.p=cp;subs.push(s);setTimeout(s,5);return ()=>{}}};
function docRef(full){const p=full.split("/");const id=p.pop();const cp=p.join("/");const r=Object.create(DRP);r.id=id;r._cp=cp;r.path=full;return r}
const OPS={"==":(a,b)=>a===b,">=":(a,b)=>a>=b,"<=":(a,b)=>a<=b,">":(a,b)=>a>b,"<":(a,b)=>a<b};
const CRP={add:async function(d){const id="a"+Date.now().toString(36)+Math.random().toString(36).slice(2,5);await docRef(this.path+"/"+id).set(d);return docRef(this.path+"/"+id)}};
function q(path,filt){const ok=id=>!filt||OPS[filt[1]]((D[path][id]||{})[filt[0]],filt[2]);const o=Object.create(CRP);o.path=path;o.id=path.split("/").pop();Object.assign(o,{where:(f,op,v)=>q(path,[f,op,v]),orderBy:()=>o,limit:()=>o,doc:id=>docRef(path+"/"+id),
 get:async opt=>{if(opt&&opt.source==="cache"&&window.__MOCK_NOCACHE__)return {docs:[]};if(window.__MOCK_READS)window.__MOCK_READS.push([path,opt&&opt.source||"",Object.keys(D[path]||{}).filter(ok).length]);return {docs:Object.keys(D[path]||{}).filter(ok).map(id=>snapDoc(path,id))}},
 onSnapshot:(fn)=>{const s=()=>{const ids=Object.keys(D[path]||{}).filter(ok);if(window.__MOCK_READS)window.__MOCK_READS.push([path,filt?filt.join(""):"",ids.length]);fn({docs:ids.map(id=>snapDoc(path,id))})};s.p=path;subs.push(s);setTimeout(s,5);return ()=>{}}});return o}
const WBP={set:function(r,d,o){this._ops.push(()=>r.set(d,o));return this},update:function(r,d){this._ops.push(()=>r.update(d));return this},delete:function(r){this._ops.push(()=>r.delete());return this},commit:async function(){for(const f of this._ops)await f()}};
const TRP={get:function(x){return x.get()},set:function(x,d,o){this._P.push(x.set(d,o));return this},update:function(x,d){this._P.push(x.update(d));return this},delete:function(x){this._P.push(x.delete());return this}};
const db={collection:q,doc:docRef,settings(){},enablePersistence:async()=>{},runTransaction:async fn=>{/* 07-12: लिखाई पूरी होने तक रुको (असली transaction की तरह एक चक्कर) — धीमे-नेट टेस्ट इसी पर टिका */const t=Object.create(TRP);t._P=[];const r=await fn(t);await Promise.all(t._P);return r},
 batch(){const b=Object.create(WBP);b._ops=[];return b}};
const U=window.__USERS__||{};window.__USERS__=U;
function mkAuth(){const ls=[];const a={currentUser:null,
 onAuthStateChanged(cb){ls.push(cb);setTimeout(()=>cb(a.currentUser),5);return ()=>{const i=ls.indexOf(cb);if(i>-1)ls.splice(i,1)}},
 _fire(){ls.slice().forEach(cb=>cb(a.currentUser))},
 async signInWithEmailAndPassword(e,p){const u=U[e];if(!u||u.pw!==p)throw {code:"auth/invalid-credential"};a.currentUser={uid:u.uid,email:e,emailVerified:u.v!==false,reload:async()=>{},getIdToken:async()=>"t",sendEmailVerification:async()=>{}};a._fire();return {user:a.currentUser}},
 async createUserWithEmailAndPassword(e,p){if(U[e])throw {code:"auth/email-already-in-use"};const uid="u"+Object.keys(U).length+Date.now()%1000;U[e]={uid,pw:p,v:true};a.currentUser={uid,email:e,emailVerified:true,sendEmailVerification:async()=>{},reload:async()=>{},getIdToken:async()=>"t"};a._fire();return {user:a.currentUser}},
 async signOut(){a.currentUser=null;a._fire()},async sendPasswordResetEmail(){}};return a}
const main=mkAuth();
const fb={apps:[],initializeApp(cfg,name){const app={name:name||"[DEFAULT]",auth:name?(()=>{const x=mkAuth();return ()=>x})():()=>main};fb.apps.push(app);return app},
 firestore:Object.assign(()=>db,{FieldValue:{increment:n=>({__inc:n}),arrayUnion:(...a)=>({__union:a})},DocumentReference:{prototype:DRP},WriteBatch:{prototype:WBP},Transaction:{prototype:TRP},CollectionReference:{prototype:CRP}}),auth:()=>main};
window.firebase=fb;window.SENative={isNative:false};})();
