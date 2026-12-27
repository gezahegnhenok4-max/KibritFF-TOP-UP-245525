const packs = [
  { label: "Starter", diamonds: 100, price: 120 },
  { label: "Popular", diamonds: 310, price: 350, featured: true },
  { label: "Value", diamonds: 520, price: 570 },
  { label: "Pro", diamonds: 1060, price: 1120 },
  { label: "Elite", diamonds: 2180, price: 2250 },
  { label: "Champion", diamonds: 5600, price: 5600 },
];

const storageKey = "dtu_orders";
const number = new Intl.NumberFormat("en-US");
const money = amount => `${number.format(amount)} ETB`;
const packName = pack => `${number.format(pack.diamonds)} Diamonds`;

const packageGrid = document.querySelector("#package-grid");
const packageTemplate = document.querySelector("#package-template");
const checkout = document.querySelector("#checkout-form");
const checkoutError = document.querySelector("#checkout-error");
const uidInput = document.querySelector("#uid");
const chosen = document.querySelector("#chosen");
const choosePackLink = document.querySelector("#choose-pack-link");
const sumItem = document.querySelector("#sum-item");
const sumMethod = document.querySelector("#sum-method");
const sumPrice = document.querySelector("#sum-price");
const trackingForm = document.querySelector("#tracking-form");
const trackInput = document.querySelector("#track-id");
const trackResult = document.querySelector("#track-result");
const recentOrders = document.querySelector("#recent-orders");
const emptyOrders = document.querySelector("#empty-orders");
const navLinks = document.querySelectorAll(".main-nav a");

let selectedPack;

function updateNavigation() {
  const section = location.hash || "#home";
  navLinks.forEach(link => {
    if (link.hash === section) {
      link.setAttribute("aria-current", "location");
    } else {
      link.removeAttribute("aria-current");
    }
  });
}

function goToSection(id) {
  const section = document.getElementById(id);
  if (location.hash !== `#${id}`) {
    history.pushState(null, "", `#${id}`);
    updateNavigation();
  }
  section.querySelector("h2").focus({ preventScroll: true });
  section.scrollIntoView();
}

function setCheckoutError(message = "") {
  checkoutError.textContent = message;
  checkoutError.hidden = !message;
}

function selectPack(pack, card, button) {
  const previousCard = packageGrid.querySelector(".is-selected");
  if (previousCard) {
    previousCard.classList.remove("is-selected");
    previousCard.querySelector("button").setAttribute("aria-pressed", "false");
  }

  selectedPack = pack;
  card.classList.add("is-selected");
  button.setAttribute("aria-pressed", "true");

  chosen.value = `${packName(pack)} — ${pack.label}`;
  sumItem.textContent = packName(pack);
  sumPrice.textContent = money(pack.price);
  choosePackLink.textContent = "Change pack";
  setCheckoutError();
  goToSection("checkout");
}

for (const pack of packs) {
  const card = packageTemplate.content.firstElementChild.cloneNode(true);
  const button = card.querySelector("button");
  card.classList.toggle("is-featured", Boolean(pack.featured));
  card.querySelector(".package-tier").textContent = pack.label;
  card.querySelector(".package-name").textContent = packName(pack);
  card.querySelector(".package-price").textContent = money(pack.price);
  button.setAttribute("aria-label", `Select ${packName(pack)} for ${money(pack.price)}`);
  button.setAttribute("aria-pressed", "false");
  button.addEventListener("click", () => selectPack(pack, card, button));
  packageGrid.append(card);
}

function getOrders() {
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey) || "[]");
    return Array.isArray(stored)
      ? stored.filter(order => typeof order?.id === "string")
      : [];
  } catch {
    return [];
  }
}

function createText(tag, text, className) {
  const element = document.createElement(tag);
  element.textContent = text;
  if (className) element.className = className;
  return element;
}

function showOrder(id, isNew = false) {
  const order = getOrders().find(item => item.id.toUpperCase() === id.trim().toUpperCase());

  if (!order) {
    trackResult.replaceChildren(createText("p", "No request matches this ID in this browser."));
    return;
  }

  const status = String(order.status || "Pending");
  if (status.toLowerCase() === "completed") {
    trackResult.replaceChildren(
      createText("h4", "Your top-up is complete"),
      createText("p", `${order.id} · ${order.product}`),
    );
    return;
  }

  const title = isNew ? `Request saved · ${order.id}` : order.id;
  trackResult.replaceChildren(
    createText("h4", title),
    createText("p", `${order.product} · ${money(order.price)}`),
    createText("p", status),
    createText("p", `Player UID ${order.uid} · ${order.method}`, "result-detail"),
    createText("p", order.created || "", "result-detail"),
  );
}

function renderRecentOrders() {
  const entries = getOrders().slice(0, 5);
  emptyOrders.hidden = entries.length > 0;

  const rows = entries.map(order => {
    const row = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    const details = document.createElement("span");
    details.append(
      createText("strong", order.id),
      createText("small", order.product),
    );
    const arrow = document.querySelector(".header-action .icon").cloneNode(true);
    button.append(details, arrow);
    button.addEventListener("click", () => {
      trackInput.value = order.id;
      showOrder(order.id);
      trackInput.focus();
    });
    row.append(button);
    return row;
  });

  recentOrders.replaceChildren(...rows);
}

checkout.addEventListener("change", event => {
  if (event.target.name === "method") sumMethod.textContent = event.target.value;
});

uidInput.addEventListener("input", () => {
  uidInput.removeAttribute("aria-invalid");
  setCheckoutError();
});

checkout.addEventListener("submit", event => {
  event.preventDefault();
  const uid = uidInput.value.trim();

  if (!selectedPack) {
    setCheckoutError("Choose a diamond pack to continue.");
    choosePackLink.focus();
    return;
  }

  if (!/^\d{6,15}$/.test(uid)) {
    uidInput.setAttribute("aria-invalid", "true");
    setCheckoutError("Enter a Player UID with 6 to 15 digits.");
    uidInput.focus();
    return;
  }

  const order = {
    id: `DTU-${Date.now().toString(36).toUpperCase()}`,
    uid,
    product: `${packName(selectedPack)} — ${selectedPack.label}`,
    price: selectedPack.price,
    method: new FormData(checkout).get("method"),
    phone: document.querySelector("#phone").value.trim(),
    status: "Order request received — payment not verified",
    created: new Date().toLocaleString(),
  };

  try {
    localStorage.setItem(storageKey, JSON.stringify([order, ...getOrders()]));
  } catch {
    setCheckoutError("This browser could not save your request. Check that browser storage is enabled and try again.");
    return;
  }

  setCheckoutError();
  trackInput.value = order.id;
  renderRecentOrders();
  showOrder(order.id, true);
  goToSection("orders");
});

trackingForm.addEventListener("submit", event => {
  event.preventDefault();
  showOrder(trackInput.value);
});

window.addEventListener("hashchange", updateNavigation);
window.addEventListener("storage", event => {
  if (event.key === storageKey || event.key === null) renderRecentOrders();
});

updateNavigation();
renderRecentOrders();
