// =============================================================
// ARSIP SIPIL — Service Worker
// Version: 1.0.0
// Strategi: Cache-First untuk assets statis, Network-First untuk API
// =============================================================

const CACHE_NAME    = 'arsip-sipil-v1';
const OFFLINE_URL   = '/offline.html';

// Assets yang akan di-cache saat install
const STATIC_ASSETS = [
  '/',
  '/manifest.json',
  'https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;500&display=swap',
  'https://cdn.jsdelivr.net/npm/remixicon@3.5.0/fonts/remixicon.css'
];

// ──────────────────────────────────────────────
// INSTALL — Cache static assets
// ──────────────────────────────────────────────
self.addEventListener('install', (event) => {
  console.log('[SW] Installing Arsip Sipil Service Worker v1');
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      // Cache assets satu per satu agar 1 error tidak gagalkan semua
      return Promise.allSettled(
        STATIC_ASSETS.map(url =>
          cache.add(url).catch(err =>
            console.warn(`[SW] Gagal cache: ${url}`, err)
          )
        )
      );
    }).then(() => {
      console.log('[SW] Static assets cached.');
      self.skipWaiting();
    })
  );
});

// ──────────────────────────────────────────────
// ACTIVATE — Hapus cache lama
// ──────────────────────────────────────────────
self.addEventListener('activate', (event) => {
  console.log('[SW] Activating...');
  event.waitUntil(
    caches.keys().then((cacheNames) =>
      Promise.all(
        cacheNames
          .filter(name => name !== CACHE_NAME)
          .map(name => {
            console.log('[SW] Menghapus cache lama:', name);
            return caches.delete(name);
          })
      )
    ).then(() => {
      console.log('[SW] Aktif dan mengontrol semua tab.');
      return self.clients.claim();
    })
  );
});

// ──────────────────────────────────────────────
// FETCH — Strategi caching
// ──────────────────────────────────────────────
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Abaikan chrome-extension dan non-http(s) requests
  if (!request.url.startsWith('http')) return;

  // Untuk request ke Google Apps Script (API calls) — Network First
  if (url.hostname.includes('script.google.com') ||
      url.hostname.includes('googleapis.com') ||
      request.method === 'POST') {
    event.respondWith(networkFirst(request));
    return;
  }

  // Untuk font dan CDN assets — Cache First
  if (url.hostname.includes('fonts.googleapis.com') ||
      url.hostname.includes('fonts.gstatic.com') ||
      url.hostname.includes('cdn.jsdelivr.net')) {
    event.respondWith(cacheFirst(request));
    return;
  }

  // Default: Stale-While-Revalidate
  event.respondWith(staleWhileRevalidate(request));
});

// ──────────────────────────────────────────────
// STRATEGI: Network First
// ──────────────────────────────────────────────
async function networkFirst(request) {
  try {
    const networkResponse = await fetch(request);
    // Cache GET responses yang berhasil
    if (networkResponse.ok && request.method === 'GET') {
      const cache = await caches.open(CACHE_NAME);
      cache.put(request, networkResponse.clone());
    }
    return networkResponse;
  } catch {
    // Jika offline, coba ambil dari cache
    const cached = await caches.match(request);
    if (cached) return cached;

    // Fallback untuk navigasi halaman
    if (request.mode === 'navigate') {
      const offlinePage = await caches.match(OFFLINE_URL);
      if (offlinePage) return offlinePage;
    }

    return new Response(
      JSON.stringify({ success: false, error: 'Tidak ada koneksi internet.' }),
      { status: 503, headers: { 'Content-Type': 'application/json' } }
    );
  }
}

// ──────────────────────────────────────────────
// STRATEGI: Cache First
// ──────────────────────────────────────────────
async function cacheFirst(request) {
  const cached = await caches.match(request);
  if (cached) return cached;

  try {
    const networkResponse = await fetch(request);
    if (networkResponse.ok) {
      const cache = await caches.open(CACHE_NAME);
      cache.put(request, networkResponse.clone());
    }
    return networkResponse;
  } catch {
    return new Response('', { status: 503 });
  }
}

// ──────────────────────────────────────────────
// STRATEGI: Stale While Revalidate
// ──────────────────────────────────────────────
async function staleWhileRevalidate(request) {
  const cache  = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);

  const fetchPromise = fetch(request).then(networkResponse => {
    if (networkResponse && networkResponse.ok) {
      cache.put(request, networkResponse.clone());
    }
    return networkResponse;
  }).catch(() => cached);

  return cached || fetchPromise;
}

// ──────────────────────────────────────────────
// PUSH NOTIFICATIONS (opsional, untuk masa depan)
// ──────────────────────────────────────────────
self.addEventListener('push', (event) => {
  if (!event.data) return;
  const data = event.data.json();
  const options = {
    body: data.body || 'Notifikasi baru dari Arsip Sipil',
    icon: '/icons/icon-192.png',
    badge: '/icons/icon-72.png',
    vibrate: [100, 50, 100],
    data: { url: data.url || '/' },
    actions: [
      { action: 'open',    title: 'Buka Aplikasi' },
      { action: 'dismiss', title: 'Tutup' }
    ]
  };
  event.waitUntil(
    self.registration.showNotification(data.title || 'Arsip Sipil', options)
  );
});

// ──────────────────────────────────────────────
// NOTIFICATION CLICK
// ──────────────────────────────────────────────
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  if (event.action === 'dismiss') return;

  const urlToOpen = event.notification.data?.url || '/';
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true })
      .then(windowClients => {
        const existingClient = windowClients.find(c => c.url === urlToOpen);
        if (existingClient) return existingClient.focus();
        return clients.openWindow(urlToOpen);
      })
  );
});

console.log('[SW] Arsip Sipil Service Worker loaded.');
