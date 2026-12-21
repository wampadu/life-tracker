// Only public app-shell resources are cached. Private API data and credentials are never cached here.
const CACHE="life-tracker-shell-pwa-12";
const scope=new URL(self.registration.scope);
const shell=["./","index.html","tracker.css?v=continuous-period-goals-1","tracker.mjs?v=continuous-period-goals-1","tracker-sync.mjs?v=1","tracker-model.mjs?v=ongoing-notes-1","icons/purple-64.png","manifest.webmanifest?v=purple-1","icons/purple-192.png","icons/purple-512.png","pwa.js"];
const paths=new Set(shell.map(p=>new URL(p,scope).pathname));
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(shell.map(p=>new Request(new URL(p,scope),{cache:'reload'})))).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>{
  event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('life-tracker-shell-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
self.addEventListener('fetch',event=>{
  const request=event.request,url=new URL(request.url);
  if(request.method!=='GET'||url.origin!==scope.origin||!paths.has(url.pathname)||request.headers.has('Authorization'))return;
  // Always prefer current GitHub Pages content so Workspace doesn't get a stale release.
  const navigation=request.mode==='navigate';
  if(navigation&&url.pathname!==scope.pathname&&url.pathname!==scope.pathname+'index.html')return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    try{
      const response=await fetch(request,{cache:'no-cache'});
      if(response.ok&&response.type==='basic'){
        const key=navigation?new URL('./',scope).href:request;
        await cache.put(key,response.clone()).catch(()=>{});
      }
      return response;
    }catch(error){
      const cached=await cache.match(navigation?new URL('./',scope).href:request);
      if(cached)return cached;
      throw error;
    }
  })());
});
