    import { auth } from "../lib/firebase.js";
    import { onAuthStateChanged } from "firebase/auth";
    import { getTransactions } from "../lib/master.js";

    const OWNER_UID = "xsj0nn2U00PmbjEaLjz8VaUrV2s1";

    const transactionList = document.querySelector("#transactionList");
    const message = document.querySelector("#message");
    const countEl = document.querySelector("#transactionCount");
    const totalEl = document.querySelector("#salesTotal");
    const startDate = document.querySelector("#startDate");
    const endDate = document.querySelector("#endDate");

    let allTransactions = [];

    function rupiah(value) {
      return new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        maximumFractionDigits: 0
      }).format(value || 0);
    }

    function formatDate(value) {
      if (!value) return "-";

      const date = value.toDate
        ? value.toDate()
        : new Date(value);

      return date.toLocaleString("id-ID", {
        day: "2-digit",
        month: "long",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
      });
    }

    function renderTransactions() {
      const from = startDate.value;
      const until = endDate.value;

      if (from && until && from > until) {
        message.textContent = "Tanggal awal tidak boleh melewati tanggal akhir.";
        transactionList.innerHTML = "";
        return;
      }

const filtered = allTransactions.filter(item => {
  if (item.incomeType !== "sale") return false;

  const date = item.dateKey || "";
  if (from && date < from) return false;
  if (until && date > until) return false;
  return true;
});
      countEl.textContent = filtered.length;
      const total = filtered.reduce(
        (sum, item) => sum + Number(item.total || 0),
        0
      );

      totalEl.textContent = rupiah(total);
      transactionList.innerHTML = "";

      if (filtered.length === 0) {
        message.textContent = "Belum ada transaksi pada periode ini.";
        return;
      }

      message.textContent = "";

      filtered.forEach(item => {
        const card = document.createElement("article");
        card.className = "transaction-card";

        const heading = document.createElement("div");
        heading.className = "transaction-heading";

        const date = document.createElement("div");
        const dateText = document.createElement("strong");
        const idText = document.createElement("small");

        dateText.textContent = formatDate(item.transactionDate);
        idText.textContent = "ID: " + item.id.slice(0, 8);

        date.append(dateText, idText);

const customer = document.createElement("strong");
customer.className = "customer-name";
customer.textContent = item.customerName
  ? "Pelanggan: " + item.customerName
  : "Pelanggan umum";

date.appendChild(customer);
        const totalText = document.createElement("strong");
        totalText.className = "transaction-total";
        totalText.textContent = rupiah(item.total);

        heading.append(date, totalText);

        const details = document.createElement("div");
        details.className = "transaction-details";

        (item.items || []).forEach(product => {
          const row = document.createElement("div");
          row.className = "product-row";

          const name = document.createElement("span");
          name.textContent =
            `${product.productName} - ${product.variantName} (${product.quantity} x ${rupiah(product.unitPrice)})`;

          const subtotal = document.createElement("strong");
          subtotal.textContent = rupiah(product.subtotal);

          row.append(name, subtotal);
          details.appendChild(row);
        });

        const payment = document.createElement("p");
        payment.className = "payment-method";

        const methods = {
          cash: "Tunai",
          qris: "QRIS",
          transfer: "Transfer"
        };

        payment.textContent =
          "Pembayaran: " + (methods[item.paymentMethod] || item.paymentMethod || "-");

        card.append(heading, details, payment);

        if (item.note) {
          const note = document.createElement("p");
          note.className = "note";
          note.textContent = "Catatan: " + item.note;
          card.appendChild(note);
        }

        transactionList.appendChild(card);
      });
    }

    async function loadTransactions() {
      message.textContent = "Memuat transaksi...";
      transactionList.innerHTML = "";

      try {
        allTransactions = await getTransactions();
        renderTransactions();
      } catch (error) {
        console.error(error);
        message.textContent = "Gagal mengambil riwayat transaksi. Periksa koneksi.";
      }
    }

    document.querySelector("#filterButton").addEventListener("click", renderTransactions);

    document.querySelector("#resetButton").addEventListener("click", () => {
      startDate.value = "";
      endDate.value = "";
      renderTransactions();
    });

    document.querySelector("#reloadButton").addEventListener("click", loadTransactions);

    onAuthStateChanged(auth, async user => {
      if (!user || user.uid !== OWNER_UID) {
        window.location.replace("/");
        return;
      }

      await loadTransactions();
    });
