const form = document.querySelector("form");
const cartList = document.getElementById("cart");
const totalSpan = document.getElementById("total");
const orderBtn = document.getElementById("place-order");

// a message line under the button
const message = document.createElement("p");
orderBtn.after(message);

let menu = [];
let cart = {};

async function loadMenu() {
  const response = await fetch("/menu");
  menu = await response.json();

  const menuDiv = document.getElementById("menu");
  const select = document.getElementById("item");
  menuDiv.innerHTML = "";
  select.innerHTML = "";

  menu.forEach(function (item) {
    const card = document.createElement("div");
    card.className = "card";
    card.innerHTML =
      '<div class="emoji">' + item.emoji + "</div>" +
      "<h3>" + item.name + "</h3>" +
      '<p class="price">₹' + item.price + "</p>" +
      '<button type="button" class="add-btn">+ Add</button>';
    card.querySelector(".add-btn").addEventListener("click", function () {
      cart[item.id] = (cart[item.id] || 0) + 1;
      renderCart();
    });
    menuDiv.appendChild(card);

    const option = document.createElement("option");
    option.value = item.id;
    option.textContent = item.name;
    select.appendChild(option);
  });
}

function renderCart() {
  cartList.innerHTML = "";
  let total = 0;
  for (const id in cart) {
    const item = menu.find(function (m) { return m.id == id; });
    const lineTotal = item.price * cart[id];
    total += lineTotal;

    const li = document.createElement("li");
    li.textContent = item.name + " x " + cart[id] + " = ₹" + lineTotal;
    cartList.appendChild(li);
  }
  totalSpan.textContent = total;
}

form.addEventListener("submit", function (event) {
  event.preventDefault();
  const id = document.getElementById("item").value;
  const qty = Number(document.getElementById("qty").value);
  cart[id] = (cart[id] || 0) + qty;
  renderCart();
});

orderBtn.addEventListener("click", async function () {
  message.textContent = "Sending order...";
  try {
    const response = await fetch("/order", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: document.getElementById("name").value, cart: cart })
    });
    if (response.status === 404) {
      message.textContent = "404: the server has no /order route";
      return;
    }
    const data = await response.json();
    if (!response.ok) {
      message.textContent = data.error;
      return;
    }
    message.textContent = "Order #" + data.order_id + " placed. Total ₹" + data.total_amount;
    cart = {};
    renderCart();
  } catch (error) {
    message.textContent = "Error: " + error.message;
  }
});

document.getElementById("comboBtn").addEventListener("click", async function () {
  const budget = document.getElementById("budget").value;
  const response = await fetch("/combo?budget=" + budget);
  const data = await response.json();
  const out = document.getElementById("comboResult");

  if (response.ok) {
    out.textContent = "Best: " + data.dp.picked.join(", ") +
      " | Spent ₹" + data.dp.spent + " | Value " + data.dp.total;
  } else {
    out.textContent = data.error;
  }
});

document.getElementById("sortBtn").addEventListener("click", async function () {
  const response = await fetch("/menu?sort=price");
  menu = await response.json();
  renderMenu();
});

loadMenu();