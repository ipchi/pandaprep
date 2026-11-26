const CACHE='pandaprep-public-v2';
const publicPath=path=>path==='/'||path==='/index.html'||/^\/(?:assets|images|fonts|audio|animals|reactions|ranks|rewards)\//.test(path)||['/logo.png','/manifest.webmanifest','/pandaprep-launch.png','/pdf.worker.min.mjs'].includes(path);
self.addEventListener('install',event=>{self.skipWaiting();event.waitUntil(caches.open(CACHE).then(cache=>cache.add('/')))});
self.addEventListener('activate',event=>event.waitUntil((async()=>{for(const name of await caches.keys())if(name.startsWith('pandaprep-')&&name!==CACHE)await caches.delete(name);await self.clients.claim()})()));
self.addEventListener('fetch',event=>{
 const request=event.request,url=new URL(request.url);
 if(request.method!=='GET'||url.origin!==self.location.origin||request.headers.has('authorization')||url.search||!publicPath(url.pathname))return;
 event.respondWith(fetch(request).then(response=>{if(response.ok&&!response.headers.get('cache-control')?.match(/private|no-store/i))void caches.open(CACHE).then(cache=>cache.put(request,response.clone()));return response}).catch(async()=>await caches.match(request)||(request.mode==='navigate'?await caches.match('/'):null)||Response.error()));
});
