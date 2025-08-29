// 🔐 Firebase Setup
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-app.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-analytics.js";
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js";
import {
  getFirestore,
  setDoc,
  doc,
  getDoc,
  updateDoc,
  collection,
  getDocs,
  onSnapshot
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";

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
const analytics = getAnalytics(app);
const auth = getAuth(app);
const db = getFirestore(app);

// 🔐 Track Current User
let currentUser = null;
onAuthStateChanged(auth, (user) => {
  currentUser = user || null;
  if (currentUser) {
    setupCartLogic(currentUser);
    setupCheckoutLogic(currentUser);
  }
});

// 📝 Sign-Up Logic
document.getElementById("SignUpform")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const name = document.getElementById("signup-name").value.trim();
  const email = document.getElementById("signup-email").value.trim();
  const password = document.getElementById("signup-password").value;
  const phone = document.getElementById("number").value.trim();
  const msg = document.getElementById("msg");

  if (!name || !email || !password || !phone) {
    msg.innerText = "Please fill in all fields.";
    return;
  }

  if (password.length < 6) {
    msg.innerText = "Password must be at least 6 characters.";
    return;
  }

  try {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;

    await setDoc(doc(db, "users", user.uid), {
      name,
      email,
      phone,
      role: "customer"
    });

    msg.innerText = "Account created! Redirecting...";
    setTimeout(() => window.location.href = "index.html", 1500);
  } catch (error) {
    msg.innerText = error.message;
  }
});

// 🔐 Login Logic
document.getElementById("LoginForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = document.getElementById("login-email").value.trim();
  const password = document.getElementById("login-password").value;
  const msg = document.getElementById("msg");

  if (!email || !password) {
    msg.innerText = "Please enter both email and password.";
    return;
  }

  try {
    await signInWithEmailAndPassword(auth, email, password);
    msg.innerText = "Login successful! Redirecting...";
    setTimeout(() => window.location.href = "index.html", 1500);
  } catch (error) {
    msg.innerText = error.message;
  }
});

// 🧠 UI Logic
document.addEventListener("DOMContentLoaded", () => {
  const checkoutBtn = document.getElementById("checkoutBtn");
  if (checkoutBtn) {
    checkoutBtn.addEventListener("click", (e) => {
      if (!currentUser) {
        e.preventDefault();
        const prompt = document.createElement("div");
        prompt.className = "checkout-auth-prompt";
        prompt.innerHTML = `
          <div class="prompt-box">
            <p>Please create an account or log in to continue to checkout.</p>
            <button id="goToAccount">Go to Account Page</button>
          </div>
        `;
        document.body.appendChild(prompt);
        document.getElementById("goToAccount").addEventListener("click", () => {
          window.location.href = "account.html";
        });
        setTimeout(() => prompt.remove(), 8000);
      } else {
        window.location.href = "checkout.html";
      }
    });
  }
});

// 🛒 Cart Logic
function setupCartLogic(user) {
  const cartRef = doc(db, "carts", user.uid);

  document.querySelectorAll(".add-to-cart").forEach((button) => {
    button.addEventListener("click", async () => {
      const id = button.dataset.id;
      const name = button.dataset.name;
      const price = parseFloat(button.dataset.price);

      const cartSnap = await getDoc(cartRef);
      let cart = cartSnap.exists() ? cartSnap.data().items : [];

      const existingItem = cart.find((item) => item.id === id);
      if (existingItem) {
        existingItem.quantity += 1;
      } else {
        cart.push({ id, name, price, quantity: 1 });
      }

      await setDoc(cartRef, { items: cart }, { merge: true });
      showCartNotification(name);
    });
  });

  onSnapshot(cartRef, (docSnap) => {
    const cart = docSnap.exists() ? docSnap.data().items : [];
    const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
    const countElement = document.getElementById("cart-count");
    if (countElement) countElement.textContent = totalItems;
  });

  function showCartNotification(productName) {
    const notification = document.createElement("div");
    notification.className = "cart-notification";
    notification.textContent = `${productName} added to cart!`;
    document.body.appendChild(notification);
    setTimeout(() => notification.remove(), 2000);
  }
}
// ✅ Mobile Menu Toggle
const menuToggle = document.getElementById("menuToggle");
const menuClose = document.getElementById("menuClose");
const mobileNavbar = document.getElementById("mobileNavbar");
const mobileSearchIcon = document.getElementById("mobileSearchToggle");
const mobileSearchArea = document.getElementById("mobileSearchArea");

if (menuToggle && mobileNavbar) {
  menuToggle.addEventListener("click", () => mobileNavbar.classList.add("active"));
}
if (menuClose && mobileNavbar) {
  menuClose.addEventListener("click", () => mobileNavbar.classList.remove("active"));
}
document.addEventListener("click", (e) => {
  if (
    mobileNavbar &&
    !mobileNavbar.contains(e.target) &&
    !menuToggle?.contains(e.target) &&
    !menuClose?.contains(e.target)
  ) {
    mobileNavbar.classList.remove("active");
  }
});
if (mobileSearchIcon && mobileSearchArea) {
  mobileSearchIcon.addEventListener("click", () => {
    mobileSearchArea.style.display = mobileSearchArea.style.display === "block" ? "none" : "block";
  });
}

// ✅ Live Search
function setupSearch(inputId, boxId) {
  const input = document.getElementById(inputId);
  const box = document.getElementById(boxId);
  if (!input || !box) return;

  input.addEventListener("input", () => {
    const query = input.value.toLowerCase();
    box.innerHTML = "";
    box.style.display = query ? "block" : "none";
    if (!query) return;

    const elements = document.querySelectorAll("h1, h2, h3, p, div, section, li");
    const matches = [];
    elements.forEach((el) => {
      const text = el.textContent.trim();
      if (text.toLowerCase().includes(query)) {
        matches.push({ text, element: el });
      }
    });
    if (matches.length === 0) {
      box.innerHTML = '<div class="no-result">No results found</div>';
      return;
    }
    matches.slice(0, 5).forEach((match) => {
      const suggestion = document.createElement("div");
      suggestion.className = "suggestion-item";
      suggestion.textContent = match.text.slice(0, 60) + "...";
      suggestion.addEventListener("click", () => {
        match.element.scrollIntoView({ behavior: "smooth", block: "center" });
        input.blur();
        box.style.display = "none";
      });
      box.appendChild(suggestion);
    });
  });
}
setupSearch("searchInput", "desktopSuggestionsBox");
setupSearch("mobileSearchInput", "mobileSuggestionsBox");

// 🧾 Checkout Logic
function setupCheckoutLogic(user) {
  const cartRef = doc(db, "carts", user.uid);
  const container = document.getElementById("cartItemsContainer");
  const totalDisplay = document.getElementById("totalAmount");
  const checkoutForm = document.getElementById("checkoutForm");

  if (!container || !totalDisplay || !checkoutForm) return;

  getDoc(cartRef).then((cartSnap) => {
    const cart = cartSnap.exists() ? cartSnap.data().items : [];

    function calculateTotal() {
      let total = 0;
      cart.forEach((item, index) => {
        const qtyInput = document.querySelector(`input[name="quantity-${index}"]`);
        const quantity = parseInt(qtyInput?.value || 1);
        total += item.price * quantity;
      });
      totalDisplay.textContent = total.toFixed(2);
      return total;
    }

    cart.forEach((item, index) => {
      const itemDiv = document.createElement("div");
      itemDiv.className = "checkout-item";
      itemDiv.innerHTML = `
        <h3>${item.name}</h3>
        <p>Unit Price: €${item.price.toFixed(2)}</p>
        <label>Size:
          <select name="size-${index}" required>
            <option value="">Select</option>
            <option value="S">S</option>
            <option value="M">M</option>
            <option value="L">L</option>
            <option value="XL">XL</option>
          </select>
        </label>
        <label>Quantity:
          <input type="number" name="quantity-${index}" value="${item.quantity}" min="1" required />
        </label>
        <hr />
      `;
      container.appendChild(itemDiv);
    });

    cart.forEach((_, index) => {
      const qtyInput = document.querySelector(`input[name="quantity-${index}"]`);
      qtyInput.addEventListener("input", calculateTotal);
    });

    let totalPrice = calculateTotal();

    checkoutForm.addEventListener("submit", async function (e) {
      e.preventDefault();
      const formData = new FormData(this);
      const customer = {
        name: formData.get("name"),
        email: formData.get("email"),
        phone: formData.get("phone"),
        address: formData.get("address")
      };

      const orderItems = cart.map((item, index) => {
        const quantity = parseInt(formData.get(`quantity-${index}`));
        const size = formData.get(`size-${index}`);
        const itemTotal = item.price * quantity;
        return {
          name: item.name,
          unitPrice: item.price,
          quantity,
          size,
          total: itemTotal.toFixed(2)
        };
      });
            totalPrice = orderItems.reduce((sum, item) => sum + parseFloat(item.total), 0);
      totalDisplay.textContent = totalPrice.toFixed(2);

      const orderData = {
        userId: user.uid,
        customer,
        items: orderItems,
        total: totalPrice.toFixed(2),
        timestamp: new Date().toISOString()
      };

      await setDoc(doc(db, "orders", `${user.uid}_${Date.now()}`), orderData);
      await updateDoc(cartRef, { items: [] });

      alert(`Order placed! Total: €${orderData.total}`);
      window.location.href = "delivery.html";
    });

    // ✅ PayPal Integration
    paypal.Buttons({
      createOrder: function (data, actions) {
        const total = calculateTotal();
        return actions.order.create({
          purchase_units: [{
            amount: {
              value: total.toFixed(2)
            },
            description: "Haley Apparels Order"
          }]
        });
      },
      onApprove: function (data, actions) {
        return actions.order.capture().then(async function (details) {
          const formData = new FormData(checkoutForm);
          const customer = {
            name: formData.get("name"),
            email: formData.get("email"),
            phone: formData.get("phone"),
            address: formData.get("address")
          };

          const orderItems = cart.map((item, index) => {
            const quantity = parseInt(formData.get(`quantity-${index}`));
            const size = formData.get(`size-${index}`);
            const itemTotal = item.price * quantity;
            return {
              name: item.name,
              unitPrice: item.price,
              quantity,
              size,
              total: itemTotal.toFixed(2)
            };
          });

          const totalPrice = orderItems.reduce((sum, item) => sum + parseFloat(item.total), 0);

          const orderData = {
            userId: user.uid,
            customer,
            items: orderItems,
            total: totalPrice.toFixed(2),
            timestamp: new Date().toISOString(),
            paymentId: details.id,
            payerName: details.payer.name.given_name
          };

          await setDoc(doc(db, "orders", `${user.uid}_${Date.now()}`), orderData);
          await updateDoc(cartRef, { items: [] });

          alert(`Payment completed by ${details.payer.name.given_name}`);
          window.location.href = "delivery.html";
        });
      },
      onError: function (err) {
        console.error("PayPal Checkout Error:", err);
        alert("Something went wrong with PayPal Checkout.");
      }
    }).render("#paypal-button-container");
  });
}
