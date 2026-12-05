/* Service Worker mínimo para PWA y Notificaciones en iPhone / Android */
self.addEventListener('install', (event) => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('message', (event) => {
  const data = event.data || {};
  if (data.type === 'HN_SHOW_NOTIFICATION' && data.title) {
    event.waitUntil(
      self.registration.showNotification(String(data.title), {
        body: String(data.body || ''),
        icon: './assets/img/hotel-norte-icon-192.png',
        badge: './assets/img/hotel-norte-icon-192.png',
        tag: 'hn-' + Date.now(),
        renotify: true
      }).catch(() => {})
    );
  }
});

self.addEventListener('push', (event) => {
  let payload = { title: 'Hotel Norte', body: 'Nuevo movimiento registrado.' };
  try {
    if (event.data) payload = { ...payload, ...event.data.json() };
  } catch (_) {}
  event.waitUntil(
    self.registration.showNotification(payload.title, {
      body: payload.body,
      icon: './assets/img/hotel-norte-icon-192.png',
      badge: './assets/img/hotel-norte-icon-192.png',
      tag: 'hn-push-' + Date.now(),
      renotify: true
    }).catch(() => {})
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      if (clientList.length > 0) {
        return clientList[0].focus();
      }
      return self.clients.openWindow('/');
    })
  );
});
