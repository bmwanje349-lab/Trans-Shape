const CACHE='trans-shape-v4.0.0';
const ASSETS=['./','./index.html','./styles.css','./app.js','./body3d.js','./manifest.webmanifest','./assets/icon.svg'];
const APP_SHELL=/\/(?:index\.html|app\.js|body3d\.js|styles\.css)$/;
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const url=new URL(e.request.url);
  const trustedModel=url.hostname==='cdn.jsdelivr.net'&&(url.pathname.includes('/npm/open-anatomy-3d@0.1.0/')||url.pathname.includes('/gh/Charleeh/ecorche@320805e06aee51e2e6f6b22533eb2a59d43f2d4d/model/'));
  if(trustedModel){
    e.respondWith(caches.open(CACHE).then(async cache=>{
      const hit=await cache.match(e.request);if(hit)return hit;
      try{const response=await fetch(e.request);if(response.ok){try{await cache.put(e.request,response.clone());}catch(cacheError){}}return response;}
      catch{return new Response('This anatomy file has not been cached yet. Connect to the internet and reload.',{status:503,headers:{'Content-Type':'text/plain'}});}
    }));
    return;
  }
  if(url.origin!==location.origin)return;
  const path=url.pathname;
  const shell=APP_SHELL.test(path)||path.endsWith('/Trans-Shape/');
  if(shell){
    e.respondWith(fetch(e.request).then(res=>{if(res.ok)caches.open(CACHE).then(c=>c.put(e.request,res.clone()));return res;}).catch(()=>caches.match(e.request).then(hit=>hit||caches.match('./index.html'))));
    return;
  }
  e.respondWith(caches.match(e.request).then(hit=>hit||fetch(e.request).then(res=>{if(res.ok)caches.open(CACHE).then(c=>c.put(e.request,res.clone()));return res;}).catch(()=>caches.match('./index.html'))));
});
