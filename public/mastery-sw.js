// Retire the old worker for browsers that previously installed Mastery.
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('lingoloot-mastery-'))await caches.delete(key);
 await self.clients.claim();
 await self.registration.unregister();
})()));
