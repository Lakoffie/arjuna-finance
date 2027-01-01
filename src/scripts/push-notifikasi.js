import { getMessaging, getToken, isSupported } from "firebase/messaging";
import { doc, setDoc, serverTimestamp } from "firebase/firestore";
import { app, auth, db } from "../lib/firebase.js";

const PUSH_WORKER_URL =
  "https://arjuna-finance-push.okecakgur.workers.dev";

export function setupPushNotifications() {
  const button = document.querySelector("#pushToggle");

  if (!button) return;

  button.addEventListener("click", async () => {
    button.disabled = true;
    button.textContent = "Mengaktifkan...";

    try {
      if (!("Notification" in window)) {
        throw new Error("Browser tidak mendukung notifikasi.");
      }

      if (!(await isSupported())) {
        throw new Error("Firebase Messaging tidak didukung browser ini.");
      }

      const permission = await Notification.requestPermission();

      if (permission !== "granted") {
        throw new Error("Izin notifikasi belum diberikan.");
      }

      const registration = await navigator.serviceWorker.register(
        "/firebase-messaging-sw.js"
      );

      const messaging = getMessaging(app);

      const token = await getToken(messaging, {
        vapidKey: import.meta.env.PUBLIC_FIREBASE_VAPID_KEY,
        serviceWorkerRegistration: registration
      });

      if (!token) {
        throw new Error("Token notifikasi gagal diperoleh.");
      }

      const user = auth.currentUser;

      if (!user) {
        throw new Error("Sesi login tidak ditemukan.");
      }

      await setDoc(doc(db, "pushTokens", token), {
        token,
        uid: user.uid,
        createdAt: serverTimestamp(),
        userAgent: navigator.userAgent
      });

      button.textContent = "Notifikasi HP Aktif";
      alert("Notifikasi HP berhasil diaktifkan pada perangkat ini.");
    } catch (error) {
      console.error("Push notification error:", error);
      button.textContent = "Aktifkan Notifikasi HP";
      alert("Gagal mengaktifkan notifikasi: " + error.message);
    } finally {
      button.disabled = false;
    }
  });
}


export async function sendNewOrderNotification(orderId) {
  try {
    const user = auth.currentUser;

    if (!user) {
      throw new Error("Sesi login tidak ditemukan.");
    }

    console.log("Memulai pengiriman notifikasi:", orderId);

    const idToken = await user.getIdToken();

    const response = await fetch(PUSH_WORKER_URL, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${idToken}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ orderId })
    });

    const responseText = await response.text();

    console.log("Worker HTTP status:", response.status);
    console.log("Worker response:", responseText);

    let result;

    try {
      result = JSON.parse(responseText);
    } catch {
      throw new Error("Respons Worker bukan JSON: " + responseText);
    }

    if (!response.ok || !result.success) {
      throw new Error(result.message || "Pengiriman notifikasi gagal.");
    }

    console.log("Notifikasi pesanan berhasil:", result);
    return result;

  } catch (error) {
    console.error("Gagal mengirim notifikasi pesanan:", error);
    alert("Pesanan tersimpan, tetapi notifikasi gagal: " + error.message);
    return null;
  }
}
