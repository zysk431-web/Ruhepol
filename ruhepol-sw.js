/* Ruhepol – Service Worker: macht die App offline nutzbar.
   Bei einer neuen App-Version VERSION hochzählen.
   Nur wenn die Sprachaufnahmen neu erzeugt wurden, auch VOICE hochzählen. */
const VERSION = 'ruhepol-v23';
const VOICE = 'ruhepol-voice-v7';
/* Eindeutige Dateinamen (ruhepol-…), damit sich Ruhepol und Satzbuch auf GitHub nie gegenseitig überschreiben. */
const SHELL = ['./', './index.html', './app.js', './content.js', './ruhepol.webmanifest', './ruhepol-icon-192.png', './ruhepol-icon-512.png', './ruhepol-apple-touch-icon.png'];

self.addEventListener('install', e => {
  // cache:'reload' = am Zwischenspeicher von GitHub vorbei, damit wirklich die neuen Dateien kommen
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      // Nur eigene alte Speicher löschen – andere Apps unter derselben github.io-Adresse (z. B. Satzbuch) nicht anfassen
      .then(keys => Promise.all(keys.filter(k => k.startsWith('ruhepol-') && k !== VERSION && k !== VOICE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;

  // Sprachaufnahmen: einmal laden, dann immer aus dem Speicher
  if (/\/voice-[a-z]+(-\d+)?\.(bin|json)$/.test(url.pathname)) {
    e.respondWith(caches.open(VOICE).then(async c => {
      const hit = await c.match(req, { ignoreSearch: true });
      if (hit) return hit;
      const res = await fetch(req);
      if (res && res.ok) c.put(req, res.clone());
      return res;
    }));
    return;
  }

  // App-Dateien: sofort aus dem Speicher, im Hintergrund aktualisieren
  e.respondWith(caches.open(VERSION).then(async c => {
    const hit = await c.match(req, { ignoreSearch: true }) || (req.mode === 'navigate' ? await c.match('./index.html') : null);
    const net = fetch(req).then(res => { if (res && res.ok) c.put(req, res.clone()); return res; }).catch(() => null);
    return hit || (await net) || new Response('Offline', { status: 503 });
  }));
});
