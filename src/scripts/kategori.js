import { auth } from "../lib/firebase";
import { onAuthStateChanged } from "firebase/auth";
import {
  getCategories,
  addCategory,
  updateCategory
} from "../lib/master";

    const OWNER_UID = "xsj0nn2U00PmbjEaLjz8VaUrV2s1";

    const form = document.querySelector("#categoryForm");
    const input = document.querySelector("#categoryName");
    const addButton = document.querySelector("#addButton");
    const list = document.querySelector("#categoryList");
    const message = document.querySelector("#message");
    const count = document.querySelector("#categoryCount");
	
const editDialog = document.querySelector("#editDialog");
const editForm = document.querySelector("#editForm");

document.querySelector("#closeDialog").addEventListener("click", () => {
  editDialog.close();
});

document.querySelector("#cancelEdit").addEventListener("click", () => {
  editDialog.close();
});

editForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const id = editDialog.dataset.categoryId;
  const name = document.querySelector("#editCategoryName").value.trim();
  const saveButton = document.querySelector("#saveEdit");

  if (!name) return;

  if (categories.some(item =>
    item.id !== id &&
    item.name.toLowerCase() === name.toLowerCase()
  )) {
    alert("Kategori dengan nama tersebut sudah ada.");
    return;
  }

  saveButton.disabled = true;
  saveButton.textContent = "Menyimpan...";

  try {
    await updateCategory(id, { name });
    editDialog.close();
    showMessage("Kategori berhasil diperbarui.");
    await loadCategories();
  } catch (error) {
    console.error(error);
    showMessage("Gagal mengubah kategori.", true);
  } finally {
    saveButton.disabled = false;
    saveButton.textContent = "Simpan Perubahan";
  }
});


    let categories = [];

    function showMessage(text, isError = false) {
      message.textContent = text;
      message.style.color = isError ? "#a33b32" : "#54734e";
    }

    async function loadCategories() {
      list.innerHTML = '<p class="empty">Memuat kategori...</p>';

      try {
        categories = await getCategories();
        renderCategories();
      } catch (error) {
        console.error(error);
        list.innerHTML =
          '<p class="empty">Gagal memuat kategori. Periksa koneksi dan aturan Firestore.</p>';
      }
    }

    function renderCategories() {
      count.textContent = `${categories.length} kategori`;

      if (categories.length === 0) {
        list.innerHTML =
          '<p class="empty">Belum ada kategori. Silakan tambahkan kategori pertama.</p>';
        return;
      }

      list.innerHTML = "";

      categories.forEach(category => {
        const item = document.createElement("div");
        item.className = "category-item";

        const info = document.createElement("div");
        info.className = "category-info";

        const name = document.createElement("strong");
        name.textContent = category.name;

        const status = document.createElement("span");
	status.className = category.isActive
  ? "status-badge status-active"
  : "status-badge status-inactive";

status.textContent = category.isActive ? "Aktif" : "Nonaktif";
        info.append(name, status);

        const actions = document.createElement("div");
        actions.className = "actions";

	
const editButton = document.createElement("button");
editButton.className = "secondary icon-button";
editButton.innerHTML = '<span>✎</span>';
editButton.title = "Edit kategori";

editButton.addEventListener("click", () => {
  document.querySelector("#editCategoryName").value = category.name;
  document.querySelector("#editDialog").dataset.categoryId = category.id;
  document.querySelector("#editDialog").showModal();
});

        const toggleButton = document.createElement("button");
	toggleButton.className = category.isActive
  ? "toggle-button deactivate-button"
  : "toggle-button activate-button";

	toggleButton.innerHTML = category.isActive
  ? '<span>◉</span> Nonaktifkan'
  : '<span>✓</span> Aktifkan';
        toggleButton.addEventListener("click", async () => {
          const nextStatus = !category.isActive;

          const confirmed = confirm(
            `${nextStatus ? "Aktifkan" : "Nonaktifkan"} kategori "${category.name}"?`
          );

          if (!confirmed) return;

          try {
            await updateCategory(category.id, {
              isActive: nextStatus
            });
            showMessage("Status kategori berhasil diperbarui.");
            await loadCategories();
          } catch (error) {
            console.error(error);
            showMessage("Gagal mengubah status kategori.", true);
          }
        });

        actions.append(editButton, toggleButton);
        item.append(info, actions);
        list.append(item);
      });
    }

    form.addEventListener("submit", async (event) => {
      event.preventDefault();

      const name = input.value.trim();

      if (!name) return;

      if (categories.some(item =>
        item.name.toLowerCase() === name.toLowerCase()
      )) {
        showMessage("Kategori tersebut sudah ada.", true);
        return;
      }

      addButton.disabled = true;
      addButton.textContent = "Menyimpan...";

      try {
        await addCategory(name);
        input.value = "";
        showMessage("Kategori berhasil ditambahkan.");
        await loadCategories();
      } catch (error) {
        console.error(error);
        showMessage("Gagal menyimpan kategori.", true);
      } finally {
        addButton.disabled = false;
        addButton.textContent = "Tambah";
      }
    });

    onAuthStateChanged(auth, async (user) => {
      if (!user) {
        window.location.href = "/";
        return;
      }

      if (user.uid !== OWNER_UID) {
        window.location.href = "/";
        return;
      }

      await loadCategories();
    });
