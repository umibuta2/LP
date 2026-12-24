// index.html을 고칠 때마다 C의 번호를 올린다. L은 폰트·엑셀 모듈·아이콘을 바꿀 때만 올린다.
const C='shelf-v10',L='shelf-lib-1',I='shelf-covers-1',T='shelf-fonts-1',MAX=1500;
const CORE=['./','index.html','manifest.webmanifest'],LIB=['font.woff2','xlsx.full.min.js','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(Promise.all([
caches.open(C).then(c=>c.addAll(CORE.map(u=>new Request(u,{cache:'reload'})))),
caches.open(L).then(async c=>{for(const u of LIB)if(!await c.match(u))await c.add(u)})]))});
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('shelf-')&&![C,L,I,T].includes(n)).map(n=>caches.delete(n)))).then(()=>clients.claim())));
self.addEventListener('fetch',e=>{const q=e.request,u=new URL(q.url);if(q.method!=='GET')return;
if(u.hostname==='i.discogs.com'&&q.destination==='image')return e.respondWith(cover(q,e));
if(FONT.includes(u.hostname))return e.respondWith(type(q));
if(u.origin!==location.origin)return;
e.respondWith(LIB.some(f=>u.pathname.endsWith('/'+f))?lib(q):page(q,e))});
// 글꼴: 화면에 나온 글자 묶음만 받아 저장해 두고 오프라인에서도 쓴다
const FONT=['cdn.jsdelivr.net','fonts.googleapis.com','fonts.gstatic.com'];
async function type(q){const c=await caches.open(T),h=await c.match(q.url,{ignoreVary:true});if(h)return h;const r=await fetch(q);if(r.ok&&r.type!=='opaque')await c.put(q.url,r.clone()).catch(()=>{});return r}
// 큰 파일: 한 번 받은 것을 계속 쓴다
async function lib(q){const c=await caches.open(L),h=await c.match(q,{ignoreSearch:true});if(h)return h;const r=await fetch(q);if(r.ok)await c.put(q,r.clone());return r}
// 화면: 최신을 먼저 받되 3초를 넘기거나 실패하면 저장본을 보여준다
async function page(q,e){const c=await caches.open(C),old=()=>c.match(q,{ignoreSearch:true});
const net=fetch(q.url,{cache:'no-cache'}).then(async r=>{if(r.ok){await c.put(q,r.clone());return r}return await old()||r});e.waitUntil(net.catch(()=>{}));
const late=new Promise(z=>setTimeout(z,3000)).then(old).then(r=>r||net);
return Promise.race([net,late]).catch(async()=>await old()||Response.error())}
// 자켓: 서버가 허용(CORS)할 때만 기기에 저장한다. 허용하지 않으면 예전처럼 그냥 받는다
let cors=true,n=0;
async function cover(q,e){const c=await caches.open(I),h=await c.match(q.url,{ignoreVary:true});if(h)return h;
if(cors)try{const r=await fetch(q.url,{mode:'cors',credentials:'omit',referrerPolicy:'no-referrer'});
if(r.ok){const x=r.clone();e.waitUntil(c.put(q.url,x).then(async()=>{if(++n%25)return;const k=await c.keys();for(const o of k.slice(0,Math.max(0,k.length-MAX)))await c.delete(o)}).catch(()=>{}))}return r}catch(x){cors=false}
return fetch(q)}
