/* Makes the page open without internet.
   The page itself: network first, saved copy when there is no internet.
   Fonts, icons and manifest: saved copy first. If you change one of those files, raise the number in CACHE. */
const PREFIX='routine-', CACHE=PREFIX+'v1', PAGE='index.html';
const FILES=['manifest.webmanifest','fonts/instrument-sans-400.woff2','fonts/instrument-sans-600.woff2','icons/icon-180.png','icons/icon-192.png','icons/icon-512.png'];
const HOME=new URL('./',self.location).pathname;

self.addEventListener('install',e=>{
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll([PAGE,...FILES].map(f=>new Request(f,{cache:'reload'})))));
});
// Other pages on the same github.io address share this storage, so only remove our own old copies.
self.addEventListener('activate',e=>e.waitUntil(
  caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith(PREFIX)&&n!==CACHE).map(n=>caches.delete(n)))).then(()=>self.clients.claim())
));

async function page(){
  const cache=await caches.open(CACHE);
  try{
    const res=await fetch(PAGE,{cache:'no-cache'});   // no-cache: always ask the server for the newest version
    if(!res.ok)throw new Error(res.status);
    await cache.put(PAGE,res.clone()).catch(()=>{});
    return res;
  }catch(err){
    return await cache.match(PAGE)||Response.error();
  }
}
self.addEventListener('fetch',e=>{
  const {request:r}=e, url=new URL(r.url);
  if(r.method!=='GET'||url.origin!==self.location.origin)return;
  if(url.pathname===HOME||url.pathname===HOME+PAGE)e.respondWith(page());
  else if(FILES.some(f=>url.pathname===HOME+f))e.respondWith(caches.open(CACHE).then(c=>c.match(r)).then(hit=>hit||fetch(r)));
});
