import { getOrders, getTransactions } from "../lib/master.js";

let timer = null;
let alarmActive = false;
let knownOrderIds = null;
let audioContext = null;

const pendingEl = document.querySelector("#pendingOrders");
const paidEl = document.querySelector("#paidTransactions");
const alarmButton = document.querySelector("#alarmToggle");
const alarmStatus = document.querySelector("#alarmStatus");

const rupiah = value =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0
  }).format(Number(value) || 0);

function playAlarm() {
  if (!alarmActive || !("speechSynthesis" in window)) return;

  window.speechSynthesis.cancel();

  const speech = new SpeechSynthesisUtterance(
    "Ada pesanan masuk. Mohon segera diperiksa."
  );

  speech.lang = "id-ID";
  speech.rate = 0.95;
  speech.pitch = 1;
  speech.volume = 1;

  window.speechSynthesis.speak(speech);
}
function renderPending(orders) {
  pendingEl.innerHTML = "";

  if (!orders.length) {
    pendingEl.innerHTML = '<p class="empty">Belum ada pesanan menunggu pembayaran.</p>';
    return;
  }

  orders.forEach(order => {
    const card = document.createElement("div");
    card.className = "monitor-item";

    const detail = document.createElement("div");
    detail.innerHTML = `
      <strong>${escapeHtml(order.customerName || "Tanpa nama")}</strong>
      <p>${rupiah(order.total)}</p>
    `;

    const button = document.createElement("button");
    button.textContent = "Cari Pesanan";
    button.addEventListener("click", () => {
      const search = document.querySelector("#searchOrder");
      search.value = order.customerName || "";
      search.dispatchEvent(new Event("input"));
      search.scrollIntoView({ behavior: "smooth", block: "center" });
    });

    card.append(detail, button);
    pendingEl.appendChild(card);
  });
}

function renderPaid(transactions) {
  paidEl.innerHTML = "";

  if (!transactions.length) {
    paidEl.innerHTML = '<p class="empty">Belum ada transaksi berhasil.</p>';
    return;
  }

  transactions.slice(0, 10).forEach(transaction => {
    const card = document.createElement("div");
    card.className = "monitor-item";

    const detail = document.createElement("div");
    detail.innerHTML = `
      <strong>${escapeHtml(transaction.customerName || "Tanpa nama")}</strong>
      <p>${rupiah(transaction.total)}</p>
    `;

    const status = document.createElement("span");
    status.className = "monitor-paid";
    status.textContent = "LUNAS";

    card.append(detail, status);
    paidEl.appendChild(card);
  });
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

async function refreshMonitor() {
  try {
    const [orders, transactions] = await Promise.all([
      getOrders(),
      getTransactions()
    ]);

    const pending = orders.filter(order => order.status === "pending");
    const paid = transactions.filter(transaction =>
      transaction.incomeType === "sale" &&
      transaction.status === "paid"
    );

    if (knownOrderIds !== null) {
      const newOrder = pending.some(order => !knownOrderIds.has(order.id));
      if (newOrder) playAlarm();
    }

    knownOrderIds = new Set(pending.map(order => order.id));

    renderPending(pending);
    renderPaid(paid);
  } catch (error) {
    console.error("Gagal memperbarui monitor transaksi:", error);
  }
}

alarmButton?.addEventListener("click", async () => {
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) {
      alarmStatus.textContent = "Browser tidak mendukung alarm suara.";
      return;
    }

    audioContext ||= new AudioContextClass();
    await audioContext.resume();

    alarmActive = !alarmActive;
    alarmButton.textContent = alarmActive ? "Matikan Alarm" : "Aktifkan Alarm";
    alarmStatus.textContent = alarmActive
      ? "Alarm aktif. Suara akan berbunyi saat pesanan baru masuk."
      : "Alarm pesanan dimatikan.";

    if (alarmActive) playAlarm();
  } catch (error) {
    alarmStatus.textContent = "Alarm tidak dapat diaktifkan.";
    console.error(error);
  }
});

export function startTransactionMonitor() {
  if (timer) return;

  refreshMonitor();
  timer = setInterval(refreshMonitor, 10000);
  window.addEventListener("arjuna:transaction-updated", refreshMonitor);
}
