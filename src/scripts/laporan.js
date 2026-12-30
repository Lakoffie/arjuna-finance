import { auth } from "../lib/firebase";
    import { onAuthStateChanged } from "firebase/auth";
    import { getTransactions } from "../lib/master";

    const OWNER_UID = "xsj0nn2U00PmbjEaLjz8VaUrV2s1";

    const dateFrom = document.getElementById("dateFrom");
    const dateUntil = document.getElementById("dateUntil");
    const filterButton = document.getElementById("filterButton");
    const message = document.getElementById("reportMessage");
    const history = document.getElementById("transactionHistory");

    const totalIncomeElement = document.getElementById("totalIncome");
    const totalExpenseElement = document.getElementById("totalExpense");
    const netBalanceElement = document.getElementById("netBalance");
    const monthlySummary = document.getElementById("monthlySummary");
    let allTransactions = [];

    function todayKey() {
      const now = new Date();
      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, "0");
      const day = String(now.getDate()).padStart(2, "0");
      return `${year}-${month}-${day}`;
    }

    function firstDayOfMonth() {
      const now = new Date();
      const year = now.getFullYear();
      const month = String(now.getMonth() + 1).padStart(2, "0");
      return `${year}-${month}-01`;
    }

    function rupiah(value) {
      return Number(value || 0).toLocaleString("id-ID", {
        style: "currency",
        currency: "IDR",
        maximumFractionDigits: 0
      });
    }

    function escapeHTML(value) {
      return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      })[char]);
    }

function renderMonthlySummary(transactions) {
  const monthlyData = {};

  transactions.forEach(item => {
    const date = item.dateKey || "";
    const monthKey = date.substring(0, 7);

    if (!monthKey) return;

    if (!monthlyData[monthKey]) {
      monthlyData[monthKey] = {
        income: 0,
        expense: 0
      };
    }

    if (item.type === "income") {
      monthlyData[monthKey].income += Number(item.total || 0);
    } else if (item.type === "expense") {
      monthlyData[monthKey].expense += Number(item.total || 0);
    }
  });

  const months = Object.keys(monthlyData).sort().reverse();

  if (months.length === 0) {
    monthlySummary.innerHTML = "<p>Belum ada data bulanan.</p>";
    return;
  }

  monthlySummary.innerHTML = months.map(month => {
    const data = monthlyData[month];
    const balance = data.income - data.expense;
    const [year, monthNumber] = month.split("-");

    const monthName = new Date(
      Number(year),
      Number(monthNumber) - 1
    ).toLocaleDateString("id-ID", {
      month: "long",
      year: "numeric"
    });

    return `
      <div class="monthly-item">
        <strong>${monthName}</strong>
        <div>
          <span>Pemasukan</span>
          <strong class="income">${rupiah(data.income)}</strong>
        </div>
        <div>
          <span>Pengeluaran</span>
          <strong class="expense">${rupiah(data.expense)}</strong>
        </div>
        <div class="monthly-balance">
          <span>Selisih</span>
          <strong>${rupiah(balance)}</strong>
        </div>
      </div>
    `;
  }).join("");
}

    function renderReport() {
      const from = dateFrom.value;
      const until = dateUntil.value;

      if (from && until && from > until) {
        message.textContent = "Tanggal awal tidak boleh melewati tanggal akhir.";
        return;
      }

      const transactions = allTransactions.filter(item => {
        const date = item.dateKey || "";

        if (from && date < from) return false;
        if (until && date > until) return false;

        return item.type === "income" || item.type === "expense";
      });

      const income = transactions
        .filter(item => item.type === "income")
        .reduce((sum, item) => sum + Number(item.total || 0), 0);

      const expense = transactions
        .filter(item => item.type === "expense")
        .reduce((sum, item) => sum + Number(item.total || 0), 0);

      const balance = income - expense;
      renderMonthlySummary(transactions);

      totalIncomeElement.textContent = rupiah(income);
      totalExpenseElement.textContent = rupiah(expense);
      netBalanceElement.textContent = rupiah(balance);

      if (transactions.length === 0) {
        history.innerHTML = "<p>Belum ada transaksi pada periode ini.</p>";
        message.textContent = "Tidak ada transaksi ditemukan.";
        return;
      }

      history.innerHTML = transactions.map(item => `
        <div class="transaction-item">
          <div>
            <strong>${escapeHTML(
              item.type === "income"
                ? (item.incomeType === "sale" ? "Penjualan" : item.categoryName || "Pemasukan")
                : item.categoryName || "Pengeluaran"
            )}</strong>
            <small>${escapeHTML(item.description || (
              item.type === "income" ? "Penjualan produk" : "-"
            ))}</small>
            <small>${escapeHTML(item.dateKey || "-")} · ${escapeHTML(item.paymentMethod || "-")}</small>
          </div>

          <strong class="${item.type === "income" ? "income" : "expense"}">
            ${item.type === "income" ? "+" : "-"}${rupiah(item.total)}
          </strong>
        </div>
      `).join("");

      message.textContent = `${transactions.length} transaksi ditemukan.`;
    }

    filterButton.addEventListener("click", renderReport);

    onAuthStateChanged(auth, async user => {
      if (!user || user.uid !== OWNER_UID) {
        window.location.replace("/");
        return;
      }

      try {
        dateFrom.value = firstDayOfMonth();
        dateUntil.value = todayKey();

        allTransactions = await getTransactions();
        renderReport();
      } catch (error) {
        console.error(error);
        message.textContent = "Gagal memuat laporan keuangan.";
        history.textContent = "Terjadi kesalahan saat mengambil data.";
      }
    });
