    import { onAuthStateChanged, signOut } from "firebase/auth";
    import { auth } from "../lib/firebase.js";

import {
  getCategories,
  getProducts,
  getVariants,
  addCategory,
  addProduct,
  addVariant,
  updateVariant,
  addSaleTransaction,
  finalizeOrder,
  addOrder,
  updateOrder,
  getOrders
} from "../lib/master.js";
    const OWNER_UID = "xsj0nn2U00PmbjEaLjz8VaUrV2s1";

    const categoryEl = document.querySelector("#category");
    const productEl = document.querySelector("#product");
    const variantEl = document.querySelector("#variant");
    const addVariantButton = document.querySelector("#addVariant");
    const editVariantButton = document.querySelector("#editVariant");
    const quantityEl = document.querySelector("#quantity");
    const priceEl = document.querySelector("#price");
    const itemsEl = document.querySelector("#items");
    const totalEl = document.querySelector("#total");
    const addButton = document.querySelector("#addItem");
    const saveButton = document.querySelector("#save");
    const saveOrderButton = document.querySelector("#saveOrder");    
    const messageEl = document.querySelector("#message");
    const searchOrderEl = document.querySelector("#searchOrder");
    const orderResultsEl = document.querySelector("#orderResults");

    let categories = [];
    let products = [];
    let variants = [];
    let cart = [];
    let selectedOrderId = null;

    let selectedProduct = null;
    let selectedVariant = null;
const variantDialog = document.querySelector("#variantDialog");
const variantForm = document.querySelector("#variantForm");
const variantDialogTitle = document.querySelector("#variantDialogTitle");
const variantNameInput = document.querySelector("#variantNameInput");
const variantPriceInput = document.querySelector("#variantPriceInput");
const cancelVariantButton = document.querySelector("#cancelVariant");
const variantCategoryEl = document.querySelector("#variantCategory");
const variantProductEl = document.querySelector("#variantProduct");
const newProductToggle = document.querySelector("#newProductToggle");
const newProductFields = document.querySelector("#newProductFields");
const newProductNameInput = document.querySelector("#newProductName");

let editingVariantId = null;
let searchTimeout;

async function loadDialogProducts(categoryId, selectedId = "") {
  const list = (await getProducts(categoryId))
    .filter(item => item.isActive);

  variantProductEl.innerHTML = '<option value="">Pilih produk</option>';

  list.forEach(product => {
    const option = document.createElement("option");
    option.value = product.id;
    option.textContent = product.name;
    variantProductEl.appendChild(option);
  });

  variantProductEl.value = selectedId;
}

addVariantButton.addEventListener("click", async () => {
  editingVariantId = null;
  variantForm.reset();
  variantDialogTitle.textContent = "Tambah Menu / Varian";

  variantCategoryEl.innerHTML = '<option value="">Pilih kategori</option>';

  categories.forEach(category => {
    const option = document.createElement("option");
    option.value = category.id;
    option.textContent = category.name;
    variantCategoryEl.appendChild(option);
  });

  variantCategoryEl.value = categoryEl.value || "";
  variantProductEl.innerHTML = '<option value="">Pilih produk</option>';
  variantProductEl.disabled = false;

  newProductToggle.checked = false;
  newProductFields.hidden = true;
  newProductNameInput.required = false;

  if (variantCategoryEl.value) {
    await loadDialogProducts(variantCategoryEl.value);
  }

  variantDialog.showModal();
});

variantCategoryEl.addEventListener("change", async () => {
  await loadDialogProducts(variantCategoryEl.value);
});

newProductToggle.addEventListener("change", () => {
  newProductFields.hidden = !newProductToggle.checked;
  newProductNameInput.required = newProductToggle.checked;
  variantProductEl.disabled = newProductToggle.checked;
});

editVariantButton.addEventListener("click", async () => {
  if (!selectedVariant || !selectedProduct) return;

  editingVariantId = selectedVariant.id;
  variantForm.reset();
  variantDialogTitle.textContent = "Edit Varian";

  variantCategoryEl.innerHTML = '<option value="">Pilih kategori</option>';

  categories.forEach(category => {
    const option = document.createElement("option");
    option.value = category.id;
    option.textContent = category.name;
    variantCategoryEl.appendChild(option);
  });

  variantCategoryEl.value = categoryEl.value;
  await loadDialogProducts(categoryEl.value, productEl.value);

  variantProductEl.disabled = true;
  variantNameInput.value = selectedVariant.name;
  variantPriceInput.value = selectedVariant.sellingPrice;

  variantDialog.showModal();
});

cancelVariantButton.addEventListener("click", () => {
  variantDialog.close();
});

variantForm.addEventListener("submit", async event => {
  event.preventDefault();

  const categoryId = variantCategoryEl.value;
  const name = variantNameInput.value.trim();
  const price = Number(variantPriceInput.value);
  const creatingProduct = !editingVariantId && newProductToggle.checked;

  if (!categoryId || !name || !Number.isFinite(price) || price < 0) {
    alert("Lengkapi kategori, nama varian, dan harga dengan benar.");
    return;
  }

  if (creatingProduct && !newProductNameInput.value.trim()) {
    alert("Nama produk baru harus diisi.");
    return;
  }

  let productId = variantProductEl.value;

  if (!editingVariantId && !creatingProduct && !productId) {
    alert("Pilih produk terlebih dahulu.");
    return;
  }

  const saveVariantButton = document.querySelector("#saveVariant");

  try {
    saveVariantButton.disabled = true;
    saveVariantButton.textContent = "Menyimpan...";

    if (creatingProduct) {
      const productRef = await addProduct({
        categoryId,
        name: newProductNameInput.value.trim()
      });
      productId = productRef.id;
    }

    if (editingVariantId) {
      await updateVariant(productId, editingVariantId, {
        name,
        sellingPrice: price
      });
    } else {
      const existingVariants = await getVariants(productId);
      const duplicate = existingVariants.some(item =>
        item.name.toLowerCase() === name.toLowerCase()
      );

      if (duplicate) {
        alert("Nama varian tersebut sudah ada pada produk ini.");
        return;
      }

      await addVariant(productId, {
        name,
        sellingPrice: price
      });
    }

    categories = (await getCategories())
      .filter(item => item.isActive);

    categoryEl.innerHTML = '<option value="">Pilih kategori</option>';

    categories.forEach(category => {
      const option = document.createElement("option");
      option.value = category.id;
      option.textContent = category.name;
      categoryEl.appendChild(option);
    });

    categoryEl.value = categoryId;

    products = (await getProducts(categoryId))
      .filter(item => item.isActive);

    productEl.innerHTML = '<option value="">Pilih produk</option>';

    products.forEach(product => {
      const option = document.createElement("option");
      option.value = product.id;
      option.textContent = product.name;
      productEl.appendChild(option);
    });

    productEl.value = productId;
    productEl.disabled = false;
    selectedProduct = products.find(item => item.id === productId);

    variants = (await getVariants(productId))
      .filter(item => item.isActive);

    variantEl.innerHTML = '<option value="">Pilih varian</option>';

    variants.forEach(variant => {
      const option = document.createElement("option");
      option.value = variant.id;
      option.textContent = variant.name;
      variantEl.appendChild(option);
    });

    const savedVariant = editingVariantId
      ? variants.find(item => item.id === editingVariantId)
      : variants.find(item => item.name === name);

    variantEl.value = savedVariant?.id || "";
    variantEl.disabled = false;
    selectedVariant = savedVariant || null;

    priceEl.textContent = rupiah(savedVariant?.sellingPrice || 0);
    editVariantButton.disabled = !selectedVariant;
    addButton.disabled = !selectedVariant;
    addVariantButton.disabled = false;

    variantDialog.close();
    messageEl.textContent = creatingProduct
      ? "Produk dan varian berhasil ditambahkan."
      : editingVariantId
        ? "Varian berhasil diperbarui."
        : "Varian berhasil ditambahkan.";

    editingVariantId = null;

  } catch (error) {
    console.error(error);
    alert("Gagal menyimpan: " + error.message);
  } finally {
    saveVariantButton.disabled = false;
    saveVariantButton.textContent = "Simpan";
  }
});
searchOrderEl.addEventListener("input", () => {
  clearTimeout(searchTimeout);

  const keyword = searchOrderEl.value.trim();

  if (!keyword) {
    orderResultsEl.innerHTML =
      '<p class="empty">Ketik nama pelanggan untuk mencari pesanan.</p>';
    return;
  }

  orderResultsEl.innerHTML =
    '<p class="empty">Mencari pesanan...</p>';

  searchTimeout = setTimeout(async () => {
    try {
      const orders = await getOrders(keyword);

      orderResultsEl.innerHTML = "";

      if (orders.length === 0) {
        orderResultsEl.innerHTML =
          '<p class="empty">Tidak ada pesanan aktif ditemukan.</p>';
        return;
      }

      orders.forEach(order => {
        const card = document.createElement("div");
        card.className = "item";

        const detail = document.createElement("div");
        const name = document.createElement("strong");
        const info = document.createElement("small");

        name.textContent = order.customerName;
        info.textContent =
          order.items.length + " jenis produk · " +
          rupiah(order.total);

        detail.append(name, info);

        const selectButton = document.createElement("button");
        selectButton.textContent = "Pilih Pesanan";
        selectButton.className = "remove";
	selectButton.addEventListener("click", () => {
  selectedOrderId = order.id;

  document.querySelector("#customerName").value =
    order.customerName;

  document.querySelector("#paymentMethod").value =
    order.paymentMethod || "cash";

  document.querySelector("#note").value =
    order.note || "";

  cart = order.items.map(item => ({
    categoryId: item.categoryId,
    categoryName: item.categoryName,
    productId: item.productId,
    productName: item.productName,
    variantId: item.variantId,
    variantName: item.variantName,
    quantity: Number(item.quantity),
    unitPrice: Number(item.unitPrice)
  }));

  renderCart();

  messageEl.textContent =
    "Pesanan " + order.customerName + " berhasil dimuat. Silakan periksa atau tambahkan produk.";
});

        card.append(detail, selectButton);
        orderResultsEl.appendChild(card);
      });

    } catch (error) {
      orderResultsEl.innerHTML =
        '<p class="empty">Gagal mencari: ' +
        error.message + '</p>';
    }
  }, 400);
});

    const rupiah = value =>
      new Intl.NumberFormat("id-ID", {
        style: "currency",
        currency: "IDR",
        maximumFractionDigits: 0
      }).format(value);

    onAuthStateChanged(auth, async user => {
      if (!user || user.uid !== OWNER_UID) {
        if (user) await signOut(auth);
        window.location.replace("/");
        return;
      }

      try {
        categories = (await getCategories())
          .filter(item => item.isActive);

        categoryEl.innerHTML =
          '<option value="">Pilih kategori</option>';

        categories.forEach(category => {
          const option = document.createElement("option");
          option.value = category.id;
          option.textContent = category.name;
          categoryEl.appendChild(option);
        });
      } catch (error) {
        messageEl.textContent = "Gagal memuat kategori: " + error.message;
      }
    });

    categoryEl.addEventListener("change", async () => {
      productEl.innerHTML = '<option value="">Memuat produk...</option>';
      productEl.disabled = true;
      variantEl.innerHTML = '<option value="">Pilih varian</option>';
      variantEl.disabled = true;
      addButton.disabled = true;
      selectedProduct = null;
      selectedVariant = null;
      priceEl.textContent = rupiah(0);

      if (!categoryEl.value) return;

      try {
        products = (await getProducts(categoryEl.value))
          .filter(item => item.isActive);

        productEl.innerHTML = '<option value="">Pilih produk</option>';

        products.forEach(product => {
          const option = document.createElement("option");
          option.value = product.id;
          option.textContent = product.name;
          productEl.appendChild(option);
        });

        productEl.disabled = false;
      } catch (error) {
        messageEl.textContent = "Gagal memuat produk: " + error.message;
      }
    });

    productEl.addEventListener("change", async () => {
      variantEl.innerHTML = '<option value="">Memuat varian...</option>';
      variantEl.disabled = true;
      addButton.disabled = true;
        editVariantButton.disabled = true;
      selectedProduct = null;
      selectedVariant = null;
      priceEl.textContent = rupiah(0);

      if (!productEl.value) return;

      selectedProduct = products.find(item => item.id === productEl.value);

      try {
        variants = (await getVariants(productEl.value))
          .filter(item => item.isActive);

        variantEl.innerHTML = '<option value="">Pilih varian</option>';

        variants.forEach(variant => {
          const option = document.createElement("option");
          option.value = variant.id;
          option.textContent = variant.name;
          variantEl.appendChild(option);
        });

        variantEl.disabled = false;
      } catch (error) {
        messageEl.textContent = "Gagal memuat varian: " + error.message;
      }
    });

    variantEl.addEventListener("change", () => {
      selectedVariant = variants.find(
        item => item.id === variantEl.value
      );

        if (!selectedVariant) {
          priceEl.textContent = rupiah(0);
          addButton.disabled = true;
          editVariantButton.disabled = true;
          return;
        }

        editVariantButton.disabled = false;

      priceEl.textContent = rupiah(selectedVariant.sellingPrice);
      addButton.disabled = false;
    });

    addButton.addEventListener("click", () => {
      const quantity = Number(quantityEl.value);

      if (!selectedProduct || !selectedVariant || quantity <= 0) {
        return;
      }

      const category = categories.find(
        item => item.id === categoryEl.value
      );

      cart.push({
        categoryId: category.id,
        categoryName: category.name,
        productId: selectedProduct.id,
        productName: selectedProduct.name,
        variantId: selectedVariant.id,
        variantName: selectedVariant.name,
        unitPrice: Number(selectedVariant.sellingPrice),
        quantity
      });

      renderCart();
      quantityEl.value = 1;
      messageEl.textContent = "";

      variantEl.value = "";
      selectedVariant = null;
      priceEl.textContent = rupiah(0);
      addButton.disabled = true;
    });

    function renderCart() {
      itemsEl.innerHTML = "";

      if (cart.length === 0) {
        itemsEl.innerHTML =
          '<p class="empty">Belum ada produk ditambahkan.</p>';
      }

      cart.forEach((item, index) => {
        const row = document.createElement("div");
        row.className = "item";

        const detail = document.createElement("div");
        const name = document.createElement("strong");
        const info = document.createElement("small");

        name.textContent = item.productName + " - " + item.variantName;
        info.textContent =
          item.quantity + " x " + rupiah(item.unitPrice);

        detail.append(name, info);

        const right = document.createElement("div");
        const subtotal = document.createElement("strong");
        const remove = document.createElement("button");

        subtotal.textContent = rupiah(
          item.quantity * item.unitPrice
        );

        remove.textContent = "Hapus";
        remove.className = "remove";
        remove.addEventListener("click", () => {
          cart.splice(index, 1);
          renderCart();
        });

        right.append(subtotal, remove);
        row.append(detail, right);
        itemsEl.appendChild(row);
      });

      const total = cart.reduce(
        (sum, item) => sum + item.quantity * item.unitPrice,
        0
      );

      totalEl.textContent = rupiah(total);
saveButton.disabled = cart.length === 0;
saveOrderButton.disabled = cart.length === 0;
    }
      saveOrderButton.addEventListener("click", async () => {
        const customerName =
          document.querySelector("#customerName").value.trim();

        if (!customerName) {
          messageEl.textContent = "Nama pelanggan wajib diisi.";
          return;
        }

        if (cart.length === 0) return;

        saveOrderButton.disabled = true;
        messageEl.textContent = "Menyimpan pesanan...";

        try {
          const isUpdating = Boolean(selectedOrderId);

          const orderData = {
            customerName,
            items: cart,
            paymentMethod: document.querySelector("#paymentMethod").value,
            note: document.querySelector("#note").value.trim()
          };

          if (isUpdating) {
            await updateOrder(selectedOrderId, orderData);
          } else {
            await addOrder(orderData);
          }

          selectedOrderId = null;
          cart = [];
          renderCart();

          messageEl.textContent = isUpdating
            ? "Pesanan berhasil diperbarui."
            : "Pesanan berhasil disimpan.";

          document.querySelector("#note").value = "";
          document.querySelector("#customerName").value = "";
          searchOrderEl.value = "";

          orderResultsEl.innerHTML =
            '<p class="empty">Ketik nama pelanggan untuk mencari pesanan.</p>';

          categoryEl.value = "";
          productEl.innerHTML = '<option value="">Pilih produk</option>';
          productEl.disabled = true;
          variantEl.innerHTML = '<option value="">Pilih varian</option>';
          variantEl.disabled = true;
          priceEl.textContent = rupiah(0);
          addButton.disabled = true;

        } catch (error) {
          messageEl.textContent =
            "Gagal menyimpan pesanan: " + error.message;
        } finally {
          saveOrderButton.disabled = cart.length === 0;
        }
      });

    saveButton.addEventListener("click", async () => {
      if (cart.length === 0) return;

      saveButton.disabled = true;
      saveOrderButton.disabled = true;
      messageEl.textContent = "Menyimpan transaksi...";

      const wasOrder = Boolean(selectedOrderId);
      const customerName = document.querySelector("#customerName").value.trim();
      const paymentMethod = document.querySelector("#paymentMethod").value;
      const note = document.querySelector("#note").value.trim();

      try {
        if (wasOrder) {
          await finalizeOrder(selectedOrderId, {
            customerName,
            items: cart,
            paymentMethod,
            note
          });
          selectedOrderId = null;
        } else {
          await addSaleTransaction({
            items: cart,
            customerName,
            paymentMethod,
            note
          });
        }

        cart = [];
        renderCart();
        messageEl.textContent = wasOrder
          ? "Pesanan berhasil diselesaikan dan transaksi tercatat."
          : "Transaksi berhasil disimpan.";

        document.querySelector("#customerName").value = "";
        document.querySelector("#note").value = "";
        searchOrderEl.value = "";
        orderResultsEl.innerHTML = "";
        categoryEl.value = "";
        productEl.innerHTML = '<option value="">Pilih produk</option>';
        productEl.disabled = true;
        variantEl.innerHTML = '<option value="">Pilih varian</option>';
        variantEl.disabled = true;
        priceEl.textContent = rupiah(0);
        addButton.disabled = true;
      } catch (error) {
        messageEl.textContent = "Gagal menyimpan: " + error.message;
      } finally {
        saveButton.disabled = cart.length === 0;
        saveOrderButton.disabled = cart.length === 0;
      }
    });
