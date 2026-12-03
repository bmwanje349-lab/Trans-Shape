const CACHE='trans-shape-v3.0.0';
const ASSETS=['./','./index.html','./styles.css','./app.js','./body3d.js','./manifest.webmanifest','./assets/icon.svg'];
const APP_SHELL=/\/(?:index\.html|app\.js|body3d\.js|styles\.css)$/;
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  const path=new URL(e.request.url).pathname;
  const shell=APP_SHELL.test(path)||path.endsWith('/Trans-Shape/');
  if(shell){
    e.respondWith(fetch(e.request).then(res=>{if(res.ok)caches.open(CACHE).then(c=>c.put(e.request,res.clone()));return res;}).catch(()=>caches.match(e.request).then(hit=>hit||caches.match('./index.html'))));
    return;
  }
  e.respondWith(caches.match(e.request).then(hit=>hit||fetch(e.request).then(res=>{if(res.ok)caches.open(CACHE).then(c=>c.put(e.request,res.clone()));return res;}).catch(()=>caches.match('./index.html'))));
});
