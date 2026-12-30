    import { onAuthStateChanged, signOut } from "firebase/auth";
    import { auth } from "../lib/firebase.js";
    import { getTransactions } from "../lib/master.js";

    const OWNER_UID = "xsj0nn2U00PmbjEaLjz8VaUrV2s1";
function rupiah(value) {
  return Number(value || 0).toLocaleString("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0
  });
}

async function loadDashboardFinance() {
  const incomeElement = document.getElementById("dashboardIncome");
  const expenseElement = document.getElementById("dashboardExpense");
  const balanceElement = document.getElementById("dashboardBalance");

  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const currentMonth = `${year}-${month}`;

  const transactions = await getTransactions();

  const monthlyTransactions = transactions.filter(item =>
    (item.dateKey || "").startsWith(currentMonth)
  );

  const income = monthlyTransactions
    .filter(item => item.type === "income")
    .reduce((sum, item) => sum + Number(item.total || 0), 0);

  const expense = monthlyTransactions
    .filter(item => item.type === "expense")
    .reduce((sum, item) => sum + Number(item.total || 0), 0);

  incomeElement.textContent = rupiah(income);
  expenseElement.textContent = rupiah(expense);
  balanceElement.textContent = rupiah(income - expense);
}

onAuthStateChanged(auth, async (user) => {
  if (!user || user.uid !== OWNER_UID) {
    if (user) await signOut(auth);
    window.location.replace("/");
    return;
  }

  try {
    await loadDashboardFinance();
  } catch (error) {
    console.error(error);

    document.getElementById("dashboardIncome").textContent = "Gagal memuat";
    document.getElementById("dashboardExpense").textContent = "Gagal memuat";
    document.getElementById("dashboardBalance").textContent = "Gagal memuat";
  }
});
    document.querySelector("#logout")?.addEventListener("click", async () => {
      await signOut(auth);
      window.location.replace("/");
    });
