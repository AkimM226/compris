// Service worker d'CampusLearn : rend l'appli installable et garde sa coquille pour les réseaux 3G instables.
// Les appels à Supabase (autre domaine) ne passent jamais par ici : les données restent toujours fraîches.
// ponytail: les anciens fichiers assets/ s'accumulent dans le cache ; changer CACHE pour tout purger si besoin
const CACHE = 'compris-v2'
const PAGE = './'

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.add(PAGE)))
  self.skipWaiting()
})

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((noms) => Promise.all(noms.filter((n) => n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (e) => {
  const req = e.request
  const url = new URL(req.url)
  if (req.method !== 'GET' || url.origin !== location.origin) return

  // Page : le réseau d'abord (nouvelle version dès qu'on est en ligne), la copie gardée sinon
  if (req.mode === 'navigate') {
    e.respondWith(
      fetch(req)
        .then((r) => {
          if (r.ok) { const copie = r.clone(); caches.open(CACHE).then((c) => c.put(PAGE, copie)) }
          return r
        })
        .catch(() => caches.match(PAGE)),
    )
    return
  }

  // Fichiers de l'appli (nom unique à chaque version) : le cache d'abord
  if (url.pathname.includes('/assets/')) {
    e.respondWith(
      caches.match(req).then((trouve) => trouve || fetch(req).then((r) => {
        if (r.ok) { const copie = r.clone(); caches.open(CACHE).then((c) => c.put(req, copie)) }
        return r
      })),
    )
  }
})
