importScripts("https://www.gstatic.com/firebasejs/13.5.1/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/13.5.1/firebase-messaging-compat.js");

firebase.initializeApp({
  "apiKey": "AIzaSyDnYkPqHdWXTQFXhZ4v7HK21w3xJNIz5pA",
  "authDomain": "arjuna-kas.firebaseapp.com",
  "projectId": "arjuna-kas",
  "storageBucket": "arjuna-kas.firebasestorage.app",
  "messagingSenderId": "735938964522",
  "appId": "1:735938964522:web:346d5cd62e0fe461912753"
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const title = payload.notification?.title || payload.data?.title || "Pesanan Arjuna";
  const options = {
    body: payload.notification?.body || payload.data?.body || "Ada pesanan baru yang perlu diperiksa.",
    data: { url: "/transaksi" }
  };

  self.registration.showNotification(title, options);
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true }).then((windows) => {
      for (const client of windows) {
        if ("focus" in client) {
          client.navigate("/transaksi");
          return client.focus();
        }
      }
      return clients.openWindow("/transaksi");
    })
  );
});
