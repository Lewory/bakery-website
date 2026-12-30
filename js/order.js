/* ==========================================================
   North Star Bakery - Order List Builder (products.html)
   Lets customers filter the menu, add items to an order list,
   change quantities, and see an estimated total. The order list
   is saved in localStorage so it is still there after a refresh
   or a return visit, and the Contact page can read it.
   ========================================================== */

// Menu data: an array of product objects
const products = [
  { id: "sourdough", name: "North Star Sourdough", category: "bread", price: 8 },
  { id: "whole-grain", name: "Seeded Whole Grain", category: "bread", price: 9 },
  { id: "country-white", name: "Country White", category: "bread", price: 7 },
  { id: "rye", name: "Rye and Caraway", category: "bread", price: 8 },
  { id: "choc-chip", name: "Chocolate Chip Cookie", category: "pastry", price: 3 },
  { id: "sugar-cookie", name: "Frosted Sugar Cookie", category: "pastry", price: 3 },
  { id: "cinnamon-swirl", name: "Cinnamon Swirl", category: "pastry", price: 4 },
  { id: "croissant", name: "Butter Croissant", category: "pastry", price: 4 }
];

const STORAGE_KEY = "northStarOrder";
const MAX_QUANTITY = 50;

// The customer's order: an array of objects like
// { id: "sourdough", name: "North Star Sourdough", price: 8, quantity: 2 }
let orderItems = [];
let activeCategory = "all";

// Page elements
const menuList = document.getElementById("menu-list");
const orderList = document.getElementById("order-list");
const orderTotal = document.getElementById("order-total");
const orderStatus = document.getElementById("order-status");
const clearButton = document.getElementById("clear-order");
const requestLink = document.getElementById("request-order");
const filterButtons = document.querySelectorAll(".filter-btn");

/* ---------- Helper functions ---------- */

function formatPrice(amount) {
  return "$" + amount.toFixed(2);
}

function findProduct(id) {
  return products.find(function (product) {
    return product.id === id;
  });
}

function findOrderItem(id) {
  return orderItems.find(function (item) {
    return item.id === id;
  });
}

function countItems() {
  return orderItems.reduce(function (sum, item) {
    return sum + item.quantity;
  }, 0);
}

function calculateTotal() {
  return orderItems.reduce(function (sum, item) {
    return sum + item.price * item.quantity;
  }, 0);
}

function showStatus(message) {
  orderStatus.textContent = message;
}

/* ---------- Storage ---------- */

function saveOrder() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(orderItems));
  } catch (error) {
    // Storage can be blocked (for example, in some private windows).
    // The order list still works for this visit.
  }
}

function loadOrder() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored !== null) {
      const parsed = JSON.parse(stored);
      if (Array.isArray(parsed)) {
        orderItems = parsed;
      }
    }
  } catch (error) {
    orderItems = [];
  }
}

/* ---------- Rendering ---------- */

function renderMenu() {
  menuList.innerHTML = "";

  const visibleProducts = products.filter(function (product) {
    return activeCategory === "all" || product.category === activeCategory;
  });

  visibleProducts.forEach(function (product) {
    const item = document.createElement("li");
    item.className = "menu-item";

    const name = document.createElement("span");
    name.className = "menu-item-name";
    name.textContent = product.name;

    const price = document.createElement("span");
    price.className = "menu-item-price";
    price.textContent = formatPrice(product.price);

    const button = document.createElement("button");
    button.type = "button";
    button.className = "add-btn";
    button.dataset.id = product.id;
    button.textContent = "Add";
    button.setAttribute("aria-label", "Add " + product.name + " to your order list");

    item.append(name, price, button);
    menuList.appendChild(item);
  });
}

function renderOrder() {
  orderList.innerHTML = "";

  if (orderItems.length === 0) {
    const empty = document.createElement("li");
    empty.className = "order-empty";
    empty.textContent = "Your order list is empty. Add items from the menu.";
    orderList.appendChild(empty);
  }

  orderItems.forEach(function (item) {
    const row = document.createElement("li");
    row.className = "order-item";

    const label = document.createElement("span");
    label.className = "order-item-name";
    label.textContent = item.quantity + " \u00d7 " + item.name;

    const subtotal = document.createElement("span");
    subtotal.className = "order-item-subtotal";
    subtotal.textContent = formatPrice(item.price * item.quantity);

    const controls = document.createElement("span");
    controls.className = "order-item-controls";
    controls.append(
      makeControlButton("\u2212", "decrease", item),
      makeControlButton("+", "increase", item),
      makeControlButton("Remove", "remove", item)
    );

    row.append(label, subtotal, controls);
    orderList.appendChild(row);
  });

  orderTotal.textContent = formatPrice(calculateTotal());
  clearButton.disabled = orderItems.length === 0;
  requestLink.hidden = orderItems.length === 0;
}

function makeControlButton(text, action, item) {
  const labels = {
    decrease: "Remove one " + item.name,
    increase: "Add one more " + item.name,
    remove: "Remove " + item.name + " from your order list"
  };
  const button = document.createElement("button");
  button.type = "button";
  button.className = "qty-btn";
  button.dataset.id = item.id;
  button.dataset.action = action;
  button.textContent = text;
  button.setAttribute("aria-label", labels[action]);
  return button;
}

/* ---------- Order actions ---------- */

function addToOrder(id) {
  const product = findProduct(id);
  if (!product) {
    return;
  }

  const existing = findOrderItem(id);
  if (existing) {
    if (existing.quantity >= MAX_QUANTITY) {
      showStatus("You can order up to " + MAX_QUANTITY + " of each item online. Call us for larger orders.");
      return;
    }
    existing.quantity += 1;
  } else {
    orderItems.push({ id: product.id, name: product.name, price: product.price, quantity: 1 });
  }

  saveOrder();
  renderOrder();
  showStatus("Added " + product.name + " to your order list.");
}

function changeQuantity(id, amount) {
  const item = findOrderItem(id);
  if (!item) {
    return;
  }

  item.quantity += amount;
  if (item.quantity <= 0) {
    removeFromOrder(id);
    return;
  }
  if (item.quantity > MAX_QUANTITY) {
    item.quantity = MAX_QUANTITY;
  }

  saveOrder();
  renderOrder();
  showStatus("Updated " + item.name + ".");
}

function removeFromOrder(id) {
  const item = findOrderItem(id);
  orderItems = orderItems.filter(function (orderItem) {
    return orderItem.id !== id;
  });
  saveOrder();
  renderOrder();
  if (item) {
    showStatus("Removed " + item.name + " from your order list.");
  }
}

function clearOrder() {
  orderItems = [];
  saveOrder();
  renderOrder();
  showStatus("Your order list has been cleared.");
}

function setCategory(category) {
  activeCategory = category;
  filterButtons.forEach(function (button) {
    button.setAttribute("aria-pressed", String(button.dataset.category === category));
  });
  renderMenu();
}

/* ---------- Start-up ---------- */

function init() {
  loadOrder();
  renderMenu();
  renderOrder();

  if (orderItems.length > 0) {
    showStatus("Welcome back! We loaded your saved order list (" + countItems() + " items).");
  }

  filterButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      setCategory(button.dataset.category);
    });
  });

  menuList.addEventListener("click", function (event) {
    const button = event.target.closest(".add-btn");
    if (button) {
      addToOrder(button.dataset.id);
    }
  });

  orderList.addEventListener("click", function (event) {
    const button = event.target.closest(".qty-btn");
    if (!button) {
      return;
    }
    const id = button.dataset.id;
    if (button.dataset.action === "increase") {
      changeQuantity(id, 1);
    } else if (button.dataset.action === "decrease") {
      changeQuantity(id, -1);
    } else {
      removeFromOrder(id);
    }
  });

  clearButton.addEventListener("click", clearOrder);
}

init();
