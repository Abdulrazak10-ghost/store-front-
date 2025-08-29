// 🔧 Firebase Setup
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-app.js";
import {
  getAuth,
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js";
import {
  getFirestore,
  collection,
  addDoc,
  getDocs,
  deleteDoc,
  doc,
  serverTimestamp,
  query,
  orderBy,
  where
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";

// 🔐 Firebase Config
const firebaseConfig = {
  apiKey: "AIzaSyBlZnGRWgYvz4pB8vBkODsrH67HT9XlWw0",
  authDomain: "haley-store.firebaseapp.com",
  projectId: "haley-store",
  storageBucket: "haley-store.appspot.com",
  messagingSenderId: "977097123673",
  appId: "1:977097123673:web:ad41af4bbcef4c1344ce48",
  measurementId: "G-2M1ZXGJNNP"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// 🔐 Admin UID
const ADMIN_UID = "bghsPniP1xWZrJ8LNIhSM78UTBd2";

// 🔐 Admin Login
document.getElementById("loginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = document.getElementById("adminEmail").value;
  const password = document.getElementById("adminPassword").value;
  const errorMsg = document.getElementById("loginError");

  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;
    if (user.uid !== ADMIN_UID) {
      errorMsg.textContent = "Access denied. Not an admin.";
      await signOut(auth);
    }
  } catch (error) {
    errorMsg.textContent = "Login failed. Check your credentials.";
  }
});

// 🔐 Auth State Listener
onAuthStateChanged(auth, (user) => {
  if (user?.uid === ADMIN_UID) {
    document.getElementById("loginScreen").style.display = "none";
    document.getElementById("adminDashboard").style.display = "block";
    loadProducts();
    loadOrders();
  }
});

// 🚪 Logout
document.getElementById("logoutBtn").addEventListener("click", () => {
  signOut(auth).then(() => location.reload());
});

// 🛍️ Add Product
document.getElementById("addProductForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const form = e.target;
  const name = form.name.value;
  const price = parseFloat(form.price.value);
  const description = form.description.value;
  const imageUrl = form.imageUrl.value;

  try {
    const docRef = await addDoc(collection(db, "products"), {
      name,
      price,
      description,
      imageUrl,
      timestamp: serverTimestamp()
    });

    form.reset();
    alert("Product added successfully!");
    previewProduct({ name, price, imageUrl }, docRef.id);
  } catch (error) {
    alert("Failed to add product.");
    console.error(error);
  }
});

// 🖼️ Preview Product with Delete
function previewProduct(product, productId) {
  const preview = document.getElementById("productPreview");
  const card = document.createElement("div");
  card.className = "product-card fade-in";
  card.innerHTML = `
    <div class="badge">New</div>
    <img src="${product.imageUrl}" alt="${product.name}" />
    <h3>${product.name}</h3>
    <p class="price">€${product.price.toFixed(2)}</p>
    <button class="delete-product" data-id="${productId}">Delete</button>
  `;
  preview.appendChild(card);
}

// 🗑️ Load & Delete Products
async function loadProducts() {
  const productsRef = collection(db, "products");
  const snapshot = await getDocs(productsRef);
  const preview = document.getElementById("productPreview");
  preview.innerHTML = "";

  snapshot.forEach((docSnap) => {
    const product = docSnap.data();
    const productId = docSnap.id;
    previewProduct(product, productId);
  });

  document.querySelectorAll(".delete-product").forEach((btn) => {
    btn.addEventListener("click", async () => {
      const id = btn.dataset.id;
      try {
        await deleteDoc(doc(db, "products", id));
        alert("Product deleted.");
        loadProducts();
      } catch (error) {
        alert("Failed to delete product.");
        console.error(error);
      }
    });
  });
}

// 📄 Load Orders with Optional Filters
async function loadOrders(filterUserId = "", filterDate = "") {
  const ordersRef = collection(db, "orders");
  let q = query(ordersRef, orderBy("timestamp", "desc"));

  if (filterUserId) {
    q = query(ordersRef, where("userId", "==", filterUserId), orderBy("timestamp", "desc"));
  }

  const snapshot = await getDocs(q);
  const tbody = document.querySelector("#ordersTable tbody");
  tbody.innerHTML = "";

  snapshot.forEach((doc) => {
    const order = doc.data();
    const row = document.createElement("tr");

    const customerInfo = `
      ${order.customer.name}<br>
      ${order.customer.email}<br>
      ${order.customer.phone}<br>
      ${order.customer.address}
    `;

    const itemsList = order.items.map(item =>
      `${item.name} (x${item.quantity}, ${item.size})`
    ).join("<br>");

    const orderDate = new Date(order.timestamp?.seconds * 1000).toLocaleString();

    if (filterDate && !orderDate.includes(filterDate)) return;

    row.innerHTML = `
      <td>${order.userId}</td>
      <td>${customerInfo}</td>
      <td>${itemsList}</td>
      <td>€${order.total.toFixed(2)}</td>
      <td>${orderDate}</td>
    `;
    tbody.appendChild(row);
  });
}

// 🔍 Filter Orders
document.getElementById("filterForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const userId = document.getElementById("filterUserId").value.trim();
  const date = document.getElementById("filterDate").value.trim();
  loadOrders(userId, date);
});

// 🧭 Section Toggle
document.getElementById("showAddProduct").addEventListener("click", () => {
  document.getElementById("addProductSection").style.display = "block";
  document.getElementById("ordersSection").style.display = "none";
});

document.getElementById("showOrders").addEventListener("click", () => {
  document.getElementById("addProductSection").style.display = "none";
  document.getElementById("ordersSection").style.display = "block";
});
