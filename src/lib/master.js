import {
  collection,
  addDoc,
  getDocs,
  getDoc,
  updateDoc,
  runTransaction,
  deleteDoc,
  doc,
  query,
  orderBy,
  serverTimestamp
} from "firebase/firestore";

import { db } from "./firebase";

// =========================
// KATEGORI
// =========================

export async function getCategories() {
  const q = query(
    collection(db, "categories"),
    orderBy("sortOrder", "asc")
  );

  const snapshot = await getDocs(q);

  return snapshot.docs.map(item => ({
    id: item.id,
    ...item.data()
  }));
}

export async function addCategory(name) {
  return await addDoc(collection(db, "categories"), {
    name,
    sortOrder: Date.now(),
    isActive: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });
}

export async function updateCategory(id, data) {
  return await updateDoc(doc(db, "categories", id), {
    ...data,
    updatedAt: serverTimestamp()
  });
}

export async function deleteCategory(id) {
  return await deleteDoc(doc(db, "categories", id));
}

// =========================
// PRODUK
// =========================

export async function getProducts(categoryId = null) {
  const snapshot = await getDocs(collection(db, "products"));

  let products = snapshot.docs.map(item => ({
    id: item.id,
    ...item.data()
  }));

  if (categoryId) {
    products = products.filter(
      item => item.categoryId === categoryId
    );
  }

  return products.sort((a, b) =>
    (a.sortOrder || 0) - (b.sortOrder || 0)
  );
}

export async function addProduct(data) {
  return await addDoc(collection(db, "products"), {
    ...data,
    sortOrder: Date.now(),
    isActive: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });
}

export async function updateProduct(id, data) {
  return await updateDoc(doc(db, "products", id), {
    ...data,
    updatedAt: serverTimestamp()
  });
}

export async function deleteProduct(id) {
  return await deleteDoc(doc(db, "products", id));
}

// =========================
// VARIAN
// =========================

export async function getVariants(productId) {
  const snapshot = await getDocs(
    collection(db, "products", productId, "variants")
  );

  return snapshot.docs.map(item => ({
    id: item.id,
    ...item.data()
  }));
}

export async function addVariant(productId, data) {
  return await addDoc(
    collection(db, "products", productId, "variants"),
    {
      ...data,
      sellingPrice: Number(data.sellingPrice) || 0,
      isActive: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    }
  );
}

export async function updateVariant(productId, variantId, data) {
  return await updateDoc(
    doc(db, "products", productId, "variants", variantId),
    {
      ...data,
      updatedAt: serverTimestamp()
    }
  );
}

export async function deleteVariant(productId, variantId) {
  return await deleteDoc(
    doc(db, "products", productId, "variants", variantId)
  );
}

// TRANSACTIONS / PENJUALAN
export async function addSaleTransaction({
  items,
  customerName = "",
  paymentMethod = "cash",
  note = ""
}) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error("Transaksi belum memiliki item.");
  }

  const transactionItems = items.map(item => {
    const quantity = Number(item.quantity);
    const unitPrice = Number(item.unitPrice);

    if (quantity <= 0 || unitPrice < 0) {
      throw new Error("Jumlah atau harga tidak valid.");
    }

    return {
      categoryId: item.categoryId,
      categoryName: item.categoryName,
      productId: item.productId,
      productName: item.productName,
      variantId: item.variantId,
      variantName: item.variantName,
      quantity,
      unitPrice,
      subtotal: quantity * unitPrice
    };
  });

  const total = transactionItems.reduce(
    (sum, item) => sum + item.subtotal,
    0
  );

  const now = new Date();

  const dateKey = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0")
  ].join("-");

  return await addDoc(collection(db, "transactions"), {
    type: "income",
    incomeType: "sale",
    status: "paid",
    customerName: customerName.trim(),
    dateKey,
    transactionDate: serverTimestamp(),
    items: transactionItems,
    total,
    paymentMethod,
    note,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });
}

// RIWAYAT TRANSAKSI
export async function getTransactions() {
  const q = query(
    collection(db, "transactions"),
    orderBy("transactionDate", "desc")
  );

  const snapshot = await getDocs(q);

  return snapshot.docs.map(item => ({
    id: item.id,
    ...item.data()
  }));
}

export async function addIncomeTransaction({
  dateKey,
  incomeCategory,
  description,
  amount,
  paymentMethod = "cash",
  note = ""
}) {
  if (!dateKey || !incomeCategory || !description) {
    throw new Error("Lengkapi data pemasukan.");
  }

  if (!Number.isFinite(Number(amount)) || Number(amount) <= 0) {
    throw new Error("Jumlah pemasukan harus lebih dari 0.");
  }

  return await addDoc(collection(db, "transactions"), {
    type: "income",
    incomeType: "other",
    status: "paid",
    dateKey,
    categoryName: incomeCategory,
    description,
    total: Number(amount),
    paymentMethod,
    note,
    transactionDate: serverTimestamp(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });
}
export async function updateIncomeTransaction(id, {
  dateKey,
  incomeCategory,
  description,
  amount,
  paymentMethod = "cash",
  note = ""
}) {
  if (!id || !dateKey || !incomeCategory || !description) {
    throw new Error("Lengkapi data pemasukan.");
  }

  if (!Number.isFinite(Number(amount)) || Number(amount) <= 0) {
    throw new Error("Jumlah pemasukan harus lebih dari 0.");
  }

  const transactionRef = doc(db, "transactions", id);

  await updateDoc(transactionRef, {
    dateKey,
    categoryName: incomeCategory,
    description,
    total: Number(amount),
    paymentMethod,
    note,
    updatedAt: serverTimestamp()
  });
}
export async function getIncomeTransactions() {
  const transactions = await getTransactions();

  return transactions.filter(item =>
    item.type === "income"
  );
}
// PESANAN SEMENTARA
export async function addOrder({
  customerName,
  items,
  paymentMethod = "cash",
  note = ""
}) {


  if (!customerName || !customerName.trim()) {
    throw new Error("Nama pelanggan wajib diisi.");
  }

  if (!Array.isArray(items) || items.length === 0) {
    throw new Error("Pesanan belum memiliki item.");
  }

  const orderItems = items.map(item => {
    const quantity = Number(item.quantity);
    const unitPrice = Number(item.unitPrice);

    if (quantity <= 0 || unitPrice < 0) {
      throw new Error("Jumlah atau harga tidak valid.");
    }

    return {
      categoryId: item.categoryId,
      categoryName: item.categoryName,
      productId: item.productId,
      productName: item.productName,
      variantId: item.variantId,
      variantName: item.variantName,
      quantity,
      unitPrice,
      subtotal: quantity * unitPrice
    };
  });

  const total = orderItems.reduce(
    (sum, item) => sum + item.subtotal,
    0
  );

  return await addDoc(collection(db, "orders"), {
    customerName: customerName.trim(),
    items: orderItems,
    total,
    paymentMethod,
    note,
    status: "pending",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  });
}

// CARI PESANAN BERDASARKAN NAMA PELANGGAN
export async function getOrders(searchName = "") {
  const snapshot = await getDocs(
    collection(db, "orders")
  );

  const keyword = searchName.trim().toLowerCase();

  return snapshot.docs
    .map(item => ({
      id: item.id,
      ...item.data()
    }))
    .filter(item =>
      item.status === "pending" &&
      item.customerName?.toLowerCase().includes(keyword)
    )
    .sort((a, b) => {
      const dateA = a.createdAt?.toMillis?.() || 0;
      const dateB = b.createdAt?.toMillis?.() || 0;
      return dateB - dateA;
    });
}

// UPDATE PESANAN SEMENTARA
export async function updateOrder(orderId, {
  customerName,
  items,
  paymentMethod = "cash",
  note = ""
}) {
  if (!orderId) {
    throw new Error("ID pesanan tidak ditemukan.");
  }

  if (!customerName?.trim()) {
    throw new Error("Nama pelanggan wajib diisi.");
  }

  if (!Array.isArray(items) || items.length === 0) {
    throw new Error("Pesanan belum memiliki item.");
  }

  const orderItems = items.map(item => {
    const quantity = Number(item.quantity);
    const unitPrice = Number(item.unitPrice);

    if (quantity <= 0 || unitPrice < 0) {
      throw new Error("Jumlah atau harga tidak valid.");
    }

    return {
      categoryId: item.categoryId,
      categoryName: item.categoryName,
      productId: item.productId,
      productName: item.productName,
      variantId: item.variantId,
      variantName: item.variantName,
      quantity,
      unitPrice,
      subtotal: quantity * unitPrice
    };
  });

  const total = orderItems.reduce(
    (sum, item) => sum + item.subtotal,
    0
  );

  await updateDoc(doc(db, "orders", orderId), {
    customerName: customerName.trim(),
    items: orderItems,
    total,
    paymentMethod,
    note,
    updatedAt: serverTimestamp()
  });
}

// =========================
// FINALISASI PESANAN
// =========================
export async function finalizeOrder(orderId, {
  customerName,
  items,
  paymentMethod = "cash",
  note = ""
}) {
  if (!orderId) {
    throw new Error("ID pesanan tidak ditemukan.");
  }

  if (!customerName?.trim()) {
    throw new Error("Nama pelanggan wajib diisi.");
  }

  if (!Array.isArray(items) || items.length === 0) {
    throw new Error("Pesanan belum memiliki item.");
  }

  const transactionItems = items.map(item => {
    const quantity = Number(item.quantity);
    const unitPrice = Number(item.unitPrice);

    if (
      !Number.isFinite(quantity) ||
      !Number.isFinite(unitPrice) ||
      quantity <= 0 ||
      unitPrice < 0
    ) {
      throw new Error("Jumlah atau harga tidak valid.");
    }

    return {
      categoryId: item.categoryId,
      categoryName: item.categoryName,
      productId: item.productId,
      productName: item.productName,
      variantId: item.variantId,
      variantName: item.variantName,
      quantity,
      unitPrice,
      subtotal: quantity * unitPrice
    };
  });

  const total = transactionItems.reduce(
    (sum, item) => sum + item.subtotal,
    0
  );

  const now = new Date();
  const dateKey = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0")
  ].join("-");

  const orderRef = doc(db, "orders", orderId);
  const transactionRef = doc(collection(db, "transactions"));

  await runTransaction(db, async (transaction) => {
    const orderSnap = await transaction.get(orderRef);

    if (!orderSnap.exists()) {
      throw new Error("Pesanan tidak ditemukan.");
    }

    if (orderSnap.data().status !== "pending") {
      throw new Error("Pesanan ini sudah diselesaikan.");
    }

    transaction.set(transactionRef, {
      type: "income",
      incomeType: "sale",
      status: "paid",
      customerName: customerName.trim(),
      dateKey,
      transactionDate: serverTimestamp(),
      items: transactionItems,
      total,
      paymentMethod,
      note,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });

    transaction.update(orderRef, {
      customerName: customerName.trim(),
      items: transactionItems,
      total,
      paymentMethod,
      note,
      status: "completed",
      transactionId: transactionRef.id,
      completedAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
  });

  return transactionRef;
}

// HAPUS PESANAN SEMENTARA
export async function deleteOrder(orderId) {
  if (!orderId) {
    throw new Error("ID pesanan tidak ditemukan.");
  }

  const orderRef = doc(db, "orders", orderId);

  await runTransaction(db, async (transaction) => {
    const orderSnap = await transaction.get(orderRef);

    if (!orderSnap.exists()) {
      throw new Error("Pesanan tidak ditemukan.");
    }

    if (orderSnap.data().status !== "pending") {
      throw new Error("Hanya pesanan yang belum dibayar yang bisa dihapus.");
    }

    transaction.delete(orderRef);
  });
}
