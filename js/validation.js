/* ==========================================================
   North Star Bakery - Custom Order Form (contact.html)
   Checks the form with JavaScript before it is sent, shows an
   error message next to each field that needs fixing, and keeps
   everything the customer already typed. If the customer built
   an order list on the Breads and Pastries page, it is loaded
   from localStorage into the "Special requests" box.
   ========================================================== */

const form = document.getElementById("order-form");
const successMessage = document.getElementById("form-success");
const notesField = document.getElementById("notes");
const orderNote = document.getElementById("order-note");

const ORDER_STORAGE_KEY = "northStarOrder";
const MIN_NOTICE_DAYS = 2; // the bakery needs 48 hours to bake custom orders

// Each rule is an object: which field to check and how to check it.
// check() returns an error message, or an empty string when the value is fine.
const validationRules = [
  {
    id: "name",
    check: function (value) {
      if (value.trim().length < 2) {
        return "Please enter your full name (at least 2 characters).";
      }
      return "";
    }
  },
  {
    id: "email",
    check: function (value) {
      const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (value.trim() === "") {
        return "Please enter your email address so we can confirm your order.";
      }
      if (!emailPattern.test(value.trim())) {
        return "Please enter a valid email address, like name@example.com.";
      }
      return "";
    }
  },
  {
    id: "phone",
    check: function (value) {
      const phonePattern = /^\d{3}-\d{3}-\d{4}$/;
      if (value.trim() !== "" && !phonePattern.test(value.trim())) {
        return "Please use the format 555-555-0123, or leave this blank.";
      }
      return "";
    }
  },
  {
    id: "item",
    check: function (value) {
      if (value === "") {
        return "Please choose what you would like to order.";
      }
      return "";
    }
  },
  {
    id: "quantity",
    check: function (value) {
      const number = Number(value);
      if (value === "" || !Number.isInteger(number) || number < 1 || number > 50) {
        return "Please enter a whole number from 1 to 50.";
      }
      return "";
    }
  },
  {
    id: "pickup",
    check: function (value) {
      if (value === "") {
        return "Please choose a pickup date.";
      }
      const pickup = parseLocalDate(value);
      if (pickup < getEarliestPickupDate()) {
        return "Please choose a date at least 2 days from today so we have time to bake your order.";
      }
      if (pickup.getDay() === 1) {
        return "We are closed on Mondays. Please choose another day.";
      }
      return "";
    }
  }
];

/* ---------- Date helpers ---------- */

function parseLocalDate(value) {
  const parts = value.split("-");
  return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
}

function getEarliestPickupDate() {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() + MIN_NOTICE_DAYS);
  return date;
}

function toInputDate(date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return date.getFullYear() + "-" + month + "-" + day;
}

/* ---------- Showing and clearing errors ---------- */

function showError(field, message) {
  const errorElement = document.getElementById(field.id + "-error");
  errorElement.textContent = message;
  field.setAttribute("aria-invalid", "true");
}

function clearError(field) {
  const errorElement = document.getElementById(field.id + "-error");
  errorElement.textContent = "";
  field.removeAttribute("aria-invalid");
}

function validateField(rule) {
  const field = document.getElementById(rule.id);
  const message = rule.check(field.value);
  if (message) {
    showError(field, message);
    return false;
  }
  clearError(field);
  return true;
}

function validateForm() {
  let firstInvalidField = null;
  validationRules.forEach(function (rule) {
    const isValid = validateField(rule);
    if (!isValid && firstInvalidField === null) {
      firstInvalidField = document.getElementById(rule.id);
    }
  });
  return firstInvalidField;
}

/* ---------- Saved order list ---------- */

function loadSavedOrder() {
  try {
    const stored = localStorage.getItem(ORDER_STORAGE_KEY);
    if (stored === null) {
      return [];
    }
    const parsed = JSON.parse(stored);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    return [];
  }
}

function describeOrder(items) {
  const lines = items.map(function (item) {
    return item.quantity + " x " + item.name + " ($" + (item.price * item.quantity).toFixed(2) + ")";
  });
  return "My order list from your website:\n" + lines.join("\n");
}

function fillNotesFromSavedOrder() {
  const items = loadSavedOrder();
  if (items.length > 0 && notesField.value.trim() === "") {
    notesField.value = describeOrder(items);
    orderNote.textContent = "We added the order list you saved on our Breads and Pastries page. You can edit it here.";
    orderNote.hidden = false;
  }
}

function clearSavedOrder() {
  try {
    localStorage.removeItem(ORDER_STORAGE_KEY);
  } catch (error) {
    // Nothing to clear if storage is unavailable.
  }
}

/* ---------- Form events ---------- */

function handleSubmit(event) {
  event.preventDefault();
  successMessage.hidden = true;

  const firstInvalidField = validateForm();
  if (firstInvalidField) {
    firstInvalidField.focus();
    return;
  }

  // No server is connected yet, so confirm the request on the page.
  const name = document.getElementById("name").value.trim();
  successMessage.textContent = "Thank you, " + name + "! We received your custom order request and will contact you within one business day.";
  successMessage.hidden = false;
  successMessage.focus();
  clearSavedOrder();
  form.reset();
  orderNote.hidden = true;
}

function handleFieldChange(event) {
  const rule = validationRules.find(function (r) {
    return r.id === event.target.id;
  });
  // Re-check a field as soon as the customer fixes it.
  if (rule && event.target.getAttribute("aria-invalid") === "true") {
    validateField(rule);
  }
}

function init() {
  form.noValidate = true; // use these messages instead of the browser's pop-ups
  document.getElementById("pickup").min = toInputDate(getEarliestPickupDate());
  fillNotesFromSavedOrder();

  form.addEventListener("submit", handleSubmit);
  form.addEventListener("input", handleFieldChange);
  form.addEventListener("change", handleFieldChange);
}

init();
