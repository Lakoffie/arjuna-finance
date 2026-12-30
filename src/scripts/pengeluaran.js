  import { auth, db } from "../lib/firebase";
  import { onAuthStateChanged } from "firebase/auth";
import {
  collection,
  addDoc,
  getDocs,
  query,
  orderBy,
  serverTimestamp,
  updateDoc,
  doc
} from "firebase/firestore";
  const OWNER_UID = "xsj0nn2U00PmbjEaLjz8VaUrV2s1";

  const form = document.getElementById("expenseForm");
  const dateInput = document.getElementById("expenseDate");
  const categorySelect = document.getElementById("expenseCategory");
  const descriptionInput = document.getElementById("expenseDescription");
  const amountInput = document.getElementById("expenseAmount");
  const paymentInput = document.getElementById("expensePayment");
  const noteInput = document.getElementById("expenseNote");
  const saveButton = document.getElementById("saveExpenseButton");
  const cancelEditButton = document.getElementById("cancelExpenseEdit");
  const message = document.getElementById("expenseMessage");
  const history = document.getElementById("expenseHistory");

  let authorized = false;
  let editingExpenseId = null;
let expenseTransactions = [];
  function todayKey() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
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

  dateInput.value = todayKey();

  onAuthStateChanged(auth, async (user) => {
    if (!user || user.uid !== OWNER_UID) {
      window.location.href = "/";
      return;
    }

    authorized = true;
    await loadExpenseCategories();
    await loadExpenseHistory();
  });

  async function loadExpenseCategories() {
    try {
      const q = query(
        collection(db, "expenseCategories"),
        orderBy("createdAt", "desc")
      );

      const snapshot = await getDocs(q);

      const activeCategories = snapshot.docs
        .map(item => ({
          id: item.id,
          ...item.data()
        }))
        .filter(item => item.active === true);

      categorySelect.innerHTML =
        '<option value="">Pilih kategori pengeluaran</option>';

      activeCategories.forEach(item => {
        const option = document.createElement("option");
        option.value = item.id;
        option.textContent = item.name;
        categorySelect.appendChild(option);
      });

      if (activeCategories.length === 0) {
        categorySelect.innerHTML =
          '<option value="">Belum ada kategori aktif</option>';
      }
    } catch (error) {
      console.error(error);
      categorySelect.innerHTML =
        '<option value="">Gagal memuat kategori</option>';
      message.textContent = "Gagal memuat kategori pengeluaran.";
    }
  }

  async function loadExpenseHistory() {
    try {
      const q = query(
        collection(db, "transactions"),
        orderBy("transactionDate", "desc")
      );

      const snapshot = await getDocs(q);

      const expenses = snapshot.docs
        .map(item => ({
          id: item.id,
          ...item.data()
        }))
        .filter(item => item.type === "expense");
	expenseTransactions = expenses;

      if (expenses.length === 0) {
        history.innerHTML = "<p>Belum ada pengeluaran tercatat.</p>";
        return;
      }

      history.innerHTML = expenses.map(item => `
        <div class="income-item">
          <div>
            <strong>${escapeHTML(item.categoryName || "-")}</strong>
            <small>${escapeHTML(item.description || "-")}</small>
            <small>${escapeHTML(item.dateKey || "-")} · Pembayaran: ${escapeHTML(item.paymentMethod || "-")}</small>
            ${item.note ? `<small>Catatan: ${escapeHTML(item.note)}</small>` : ""}
          </div>
          <div>
            <strong class="income-amount">${rupiah(item.total)}</strong>
            <button type="button" class="edit-expense-button" data-id="${item.id}">
              Edit
            </button>
          </div>
        </div>
      `).join("");

    } catch (error) {
      console.error(error);
      history.textContent = "Gagal memuat riwayat pengeluaran.";
    }
  }

  history.addEventListener("click", (event) => {
    const button = event.target.closest(".edit-expense-button");

    if (!button) return;

    const item = expenseTransactions.find(
      expense => expense.id === button.dataset.id
    );

    if (!item) return;

    editingExpenseId = item.id;

    dateInput.value = item.dateKey || "";
    categorySelect.value = item.expenseCategoryId || "";
    descriptionInput.value = item.description || "";
    amountInput.value = item.total || "";
    paymentInput.value = item.paymentMethod || "cash";
    noteInput.value = item.note || "";

    saveButton.textContent = "Simpan Perubahan";
    message.textContent = "Sedang mengedit pengeluaran.";
    cancelEditButton.hidden = false;
    form.scrollIntoView({ behavior: "smooth" });
  });
cancelEditButton.addEventListener("click", () => {
  editingExpenseId = null;

  form.reset();
  dateInput.value = todayKey();

  saveButton.textContent = "Simpan Pengeluaran";
  cancelEditButton.hidden = true;
  message.textContent = "";
});
  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!authorized) {
      message.textContent = "Akun belum terverifikasi.";
      return;
    }

    const selectedOption = categorySelect.selectedOptions[0];
    const categoryName = selectedOption?.textContent || "";
    const amount = Number(amountInput.value);

    if (!categorySelect.value || !descriptionInput.value.trim() || amount <= 0) {
      message.textContent = "Lengkapi data pengeluaran dengan benar.";
      return;
    }

    saveButton.disabled = true;
    saveButton.textContent = "Menyimpan...";

    try {
      const expenseData = {
        dateKey: dateInput.value,
        expenseCategoryId: categorySelect.value,
        categoryName,
        description: descriptionInput.value.trim(),
        total: amount,
        paymentMethod: paymentInput.value,
        note: noteInput.value.trim(),
        updatedAt: serverTimestamp()
      };

      if (editingExpenseId) {
        await updateDoc(
          doc(db, "transactions", editingExpenseId),
          expenseData
        );

        message.textContent = "Pengeluaran berhasil diperbarui.";
        editingExpenseId = null;
      } else {
        await addDoc(collection(db, "transactions"), {
          ...expenseData,
          type: "expense",
          status: "paid",
          transactionDate: serverTimestamp(),
          createdAt: serverTimestamp()
        });

        message.textContent = "Pengeluaran berhasil disimpan.";
      }

      form.reset();
      dateInput.value = todayKey();
      await loadExpenseHistory();
    } catch (error) {
      console.error(error);
      message.textContent = "Gagal menyimpan pengeluaran: " + error.message;
    } finally {
      saveButton.disabled = false;
      saveButton.textContent = "Simpan Pengeluaran";
    }
  });
