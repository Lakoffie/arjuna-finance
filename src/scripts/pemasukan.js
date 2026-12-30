  import { auth } from "../lib/firebase";
  import { onAuthStateChanged } from "firebase/auth";
import {
  addIncomeTransaction,
  getIncomeTransactions,
  updateIncomeTransaction
} from "../lib/master";

  const OWNER_UID = "xsj0nn2U00PmbjEaLjz8VaUrV2s1";

  const form = document.getElementById("incomeForm");
  const dateInput = document.getElementById("incomeDate");
  const message = document.getElementById("message");
  const saveButton = document.getElementById("saveIncome");
  const categoryInput = document.getElementById("incomeCategory");
const descriptionInput = document.getElementById("incomeDescription");
const amountInput = document.getElementById("incomeAmount");
const methodInput = document.getElementById("incomeMethod");
const noteInput = document.getElementById("incomeNote");
  const today = new Date();
  const localDate = new Date(
    today.getTime() - today.getTimezoneOffset() * 60000
  ).toISOString().slice(0, 10);

  dateInput.value = localDate;

  let authorized = false;
  let editingIncomeId = null;
  let incomeTransactions = [];

async function loadIncomeHistory() {
  const history = document.getElementById("incomeHistory");

  try {
    const transactions = await getIncomeTransactions();
    incomeTransactions = transactions;

    if (transactions.length === 0) {
      history.innerHTML = "<p>Belum ada pemasukan tercatat.</p>";
      return;
    }

    history.innerHTML = transactions.map(item => {
      const isSale = item.incomeType === "sale";

      const description = isSale
        ? (item.items || []).map(product => {
            const variant = product.variantName
              ? ` (${product.variantName})`
              : "";

            return `${product.productName}${variant} × ${product.quantity}`;
          }).join(", ")
        : (item.description || "-");

      const category = isSale
        ? "Penjualan"
        : (item.categoryName || "-");

      const amount = Number(item.total || 0).toLocaleString("id-ID", {
        style: "currency",
        currency: "IDR",
        maximumFractionDigits: 0
      });

      return `
        <div class="income-item">
          <div>
            <strong>${category}</strong>
            <small>${description}</small>
            <small>${item.dateKey || "-"} · Pembayaran: ${item.paymentMethod || "-"}</small>
          </div>
<div>
  <strong class="income-amount">${amount}</strong>
  ${!isSale ? `
    <button type="button" class="edit-income-button" data-id="${item.id}">
      Edit
    </button>
  ` : ""}
</div>
        </div>
      `;
    }).join("");

  } catch (error) {
    console.error(error);
    history.textContent = "Gagal memuat riwayat pemasukan.";
  }
}
document.getElementById("incomeHistory").addEventListener("click", (event) => {
  const button = event.target.closest(".edit-income-button");
  if (!button) return;

  const item = incomeTransactions.find(
    transaction => transaction.id === button.dataset.id
  );

  if (!item) return;

  editingIncomeId = item.id;
  dateInput.value = item.dateKey || "";
  categoryInput.value = item.categoryName || "";
  descriptionInput.value = item.description || "";
  amountInput.value = item.total || "";
  methodInput.value = item.paymentMethod || "cash";
  noteInput.value = item.note || "";

  saveButton.textContent = "Simpan Perubahan";
  message.textContent = "Sedang mengedit pemasukan.";
  form.scrollIntoView({ behavior: "smooth" });
});

onAuthStateChanged(auth, (user) => {
  if (!user || user.uid !== OWNER_UID) {
    window.location.href = "/";
    return;
  }

  authorized = true;
  loadIncomeHistory();
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!authorized) {
    message.textContent = "Akun belum terverifikasi.";
    return;
  }

  saveButton.disabled = true;
  saveButton.textContent = "Menyimpan...";

  try {
    const incomeData = {
      dateKey: dateInput.value,
      incomeCategory: categoryInput.value,
      description: descriptionInput.value.trim(),
      amount: Number(amountInput.value),
      paymentMethod: methodInput.value,
      note: noteInput.value.trim()
    };

    if (editingIncomeId) {
      await updateIncomeTransaction(editingIncomeId, incomeData);
      message.textContent = "Pemasukan berhasil diperbarui.";
    } else {
      await addIncomeTransaction(incomeData);
      message.textContent = "Pemasukan berhasil disimpan.";
    }

    editingIncomeId = null;
    await loadIncomeHistory();
    form.reset();
    dateInput.value = localDate;

  } catch (error) {
    console.error(error);
    message.textContent = "Gagal menyimpan: " + error.message;
  } finally {
    saveButton.disabled = false;
    saveButton.textContent = editingIncomeId
      ? "Simpan Perubahan"
      : "Simpan Pemasukan";
  }
});
