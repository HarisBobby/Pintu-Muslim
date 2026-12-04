const V = 'islam-v7';
const SHELL = ['./', 'index.html', 'manifest.json', 'icon.svg', 'icon-192.png', 'icon-512.png', 'doa.json'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== V).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

const save = (req, res) => {
  if (res && (res.ok || res.type === 'opaque')) {
    const copy = res.clone();
    caches.open(V).then(c => c.put(req, copy));
  }
  return res;
};

self.addEventListener('fetch', e => {
  const req = e.request;
  // audio dan permintaan Range tidak di-cache
  if (req.method !== 'GET' || req.headers.has('range') || req.destination === 'audio') return;
  const url = new URL(req.url);

  // Data Al-Qur'an: utamakan jaringan, jatuh ke cache saat offline (surah yang pernah dibuka tetap bisa dibaca)
  if (url.hostname === 'api.quran.com' || url.hostname === 'api.alquran.cloud' || url.hostname === 'api.aladhan.com') {
    e.respondWith(
      fetch(req).then(res => save(req, res)).catch(() => caches.match(req).then(h => h || Response.error()))
    );
    return;
  }

  // Aplikasi sendiri dan font: tampilkan cache dulu, perbarui di belakang layar
  if (url.origin === location.origin || url.hostname.endsWith('googleapis.com') || url.hostname.endsWith('gstatic.com')) {
    e.respondWith(
      caches.match(req).then(hit => {
        const net = fetch(req).then(res => save(req, res)).catch(() => hit || Response.error());
        return hit || net;
      })
    );
  }
});
