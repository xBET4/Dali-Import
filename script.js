const products = Array.from({ length: 1501 }, (_, index) => {
  const isFeatured = index < 10;
  const isNew = index >= 1491;

  return {
    id: index + 1,
    name: `Producto ${index + 1}`,
    category: isFeatured ? "Destacado" : isNew ? "Novedad" : "Catálogo",
    filter: isFeatured ? "destacado" : isNew ? "nuevo" : "todos",
    description: "Producto importado de alta calidad, disponible para compra individual o al por mayor.",
    icon: "🎀",
    unitPrice: 1,
    wholesalePrice: 1.51,
    badge: index === 0 ? "Más vendido" : ""
  };
});

const productGrid = document.getElementById("productGrid");
const emptyState = document.getElementById("emptyState");
const searchInput = document.getElementById("searchInput");
const filterPills = document.getElementById("filterPills");
const resultsCount = document.getElementById("resultsCount");
const loadMoreButton = document.getElementById("loadMoreButton");
const cartButton = document.getElementById("cartButton");
const menuToggle = document.getElementById("menuToggle");
const primaryNavigation = document.querySelector(".desktop-nav");
const contactType = document.getElementById("contactType");
const contactWhatsApp = document.getElementById("contactWhatsApp");
const cartDrawer = document.getElementById("cartDrawer");
const overlay = document.getElementById("overlay");
const closeCart = document.getElementById("closeCart");
const cartItems = document.getElementById("cartItems");
const emptyCart = document.getElementById("emptyCart");
const drawerFooter = document.getElementById("drawerFooter");
const cartCount = document.getElementById("cartCount");
const cartTotal = document.getElementById("cartTotal");
const toast = document.getElementById("toast");
const checkoutButton = document.getElementById("checkoutButton");

let activeFilter = "todos";
let cart = JSON.parse(localStorage.getItem("daliCart") || "[]");
const productsPerPage = 24;
let filteredProducts = products;
let visibleProductCount = 0;
let searchTimeout;

if (!primaryNavigation.id) menuToggle.removeAttribute("aria-controls");

function formatMoney(value) {
  return new Intl.NumberFormat("es", {
    style: "currency",
    currency: "USD"
  }).format(value);
}

function renderProducts(reset = true) {
  if (reset) {
    const query = searchInput.value.trim().toLowerCase();
    filteredProducts = products.filter((product) => {
      const matchesSearch = product.name.toLowerCase().includes(query)
        || product.description.toLowerCase().includes(query);
      const matchesFilter = activeFilter === "todos" || product.filter === activeFilter;
      return matchesSearch && matchesFilter;
    });
    visibleProductCount = 0;
    productGrid.replaceChildren();
  }

  const nextProducts = filteredProducts.slice(visibleProductCount, visibleProductCount + productsPerPage);
  productGrid.insertAdjacentHTML("beforeend", nextProducts.map((product) => `
    <article class="product-card">
      <div class="product-image">
        ${product.badge ? `<span class="product-badge">${product.badge}</span>` : ""}
        ${product.icon}
      </div>
      <div class="product-body">
        <span class="product-category">${product.category}</span>
        <h3>${product.name}</h3>
        <p class="product-description">${product.description}</p>
        <div class="price-options" data-product="${product.id}">
          <label class="price-option unit-price-option selected">
            <input type="radio" name="price-${product.id}" value="unit" checked>
            <small>Por unidad</small>
            <strong>${formatMoney(product.unitPrice)}</strong>
            <span>Compra individual</span>
          </label>
          <label class="price-option" data-minimum="12">
            <input type="radio" name="price-${product.id}" value="wholesale">
            <small>Por mayor</small>
            <strong>${formatMoney(product.wholesalePrice)}</strong>
            <span>Desde 12 unidades</span>
          </label>
          <label class="price-option" data-minimum="24">
            <input type="radio" name="price-${product.id}" value="wholesale">
            <small>Por mayor</small>
            <strong>${formatMoney(product.wholesalePrice)}</strong>
            <span>24 unidades o más</span>
          </label>
        </div>
        <div class="card-footer">
          <div class="quantity-control">
            <button type="button" data-action="decrease" aria-label="Disminuir cantidad">−</button>
            <input type="number" value="1" min="1" aria-label="Cantidad">
            <button type="button" data-action="increase" aria-label="Aumentar cantidad">+</button>
          </div>
          <button class="add-button" type="button" data-add="${product.id}">Agregar al carrito</button>
        </div>
      </div>
    </article>
  `).join(""));

  visibleProductCount += nextProducts.length;
  emptyState.hidden = filteredProducts.length > 0;
  resultsCount.textContent = filteredProducts.length
    ? `Mostrando ${visibleProductCount} de ${filteredProducts.length} productos`
    : "0 productos encontrados";
  loadMoreButton.hidden = visibleProductCount >= filteredProducts.length;
}

function addToCart(productId, quantity, type, wholesaleMinimum) {
  const product = products.find((item) => item.id === productId);
  const isWholesale = type === "wholesale";
  const minimum = isWholesale ? wholesaleMinimum : 0;
  const effectiveQuantity = isWholesale ? Math.max(quantity, minimum) : quantity;
  const price = isWholesale ? product.wholesalePrice : product.unitPrice;
  const key = `${productId}-${type}${isWholesale ? `-${minimum}` : ""}`;
  const existing = cart.find((item) => item.key === key);

  if (existing) {
    existing.quantity += effectiveQuantity;
  } else {
    cart.push({
      key,
      productId,
      type,
      quantity: effectiveQuantity,
      price,
      wholesaleMinimum: minimum,
      name: product.name,
      icon: product.icon
    });
  }

  saveCart();
  showToast(`${product.name} agregado al carrito`);
}

function saveCart() {
  localStorage.setItem("daliCart", JSON.stringify(cart));
  renderCart();
}

function renderCart() {
  const totalQuantity = cart.reduce((sum, item) => sum + item.quantity, 0);
  const total = cart.reduce((sum, item) => sum + item.quantity * item.price, 0);

  cartCount.textContent = totalQuantity;
  cartTotal.textContent = formatMoney(total);
  emptyCart.hidden = cart.length > 0;
  drawerFooter.hidden = cart.length === 0;

  cartItems.innerHTML = cart.map((item) => `
    <div class="cart-item">
      <div class="cart-item-image">${item.icon}</div>
      <div class="cart-item-info">
        <strong>${item.name}</strong>
        <span>${item.type === "wholesale" ? `Por mayor · mínimo ${item.wholesaleMinimum || 24} unidades` : "Por unidad"} · ${item.quantity} unidades</span>
        <button class="remove-item" type="button" data-remove="${item.key}">Eliminar</button>
      </div>
      <div class="cart-item-price">${formatMoney(item.quantity * item.price)}</div>
    </div>
  `).join("");

  document.querySelectorAll("[data-remove]").forEach((button) => {
    button.addEventListener("click", () => {
      cart = cart.filter((item) => item.key !== button.dataset.remove);
      saveCart();
    });
  });
}

function openCart() {
  overlay.hidden = false;
  cartDrawer.classList.add("open");
  cartDrawer.setAttribute("aria-hidden", "false");
  document.body.style.overflow = "hidden";
}

function closeCartDrawer() {
  overlay.hidden = true;
  cartDrawer.classList.remove("open");
  cartDrawer.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  window.clearTimeout(showToast.timeout);
  showToast.timeout = window.setTimeout(() => toast.classList.remove("show"), 2200);
}

searchInput.addEventListener("input", () => {
  window.clearTimeout(searchTimeout);
  searchTimeout = window.setTimeout(() => renderProducts(), 180);
});

filterPills.addEventListener("click", (event) => {
  const button = event.target.closest("[data-filter]");
  if (!button) return;
  window.clearTimeout(searchTimeout);
  activeFilter = button.dataset.filter;
  filterPills.querySelectorAll("button").forEach((item) => item.classList.remove("active"));
  button.classList.add("active");
  renderProducts();
});

loadMoreButton.addEventListener("click", () => renderProducts(false));

productGrid.addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof Element)) return;

  const option = target.closest(".price-option");
  if (option) {
    const group = option.closest(".price-options");
    group.querySelectorAll(".price-option").forEach((item) => item.classList.remove("selected"));
    option.classList.add("selected");
    option.querySelector("input").checked = true;
    return;
  }

  const quantityButton = target.closest(".quantity-control [data-action]");
  if (quantityButton) {
    const input = quantityButton.closest(".quantity-control").querySelector("input");
    const quantity = Number(input.value);
    input.value = quantityButton.dataset.action === "increase"
      ? quantity + 1
      : Math.max(1, quantity - 1);
    return;
  }

  const addButton = target.closest("[data-add]");
  if (!addButton) return;
  const card = addButton.closest(".product-card");
  const productId = Number(addButton.dataset.add);
  const quantity = Math.max(1, Number(card.querySelector(".quantity-control input").value));
  const selectedOption = card.querySelector(".price-option.selected");
  const type = selectedOption.querySelector("input").value;
  const wholesaleMinimum = Number(selectedOption.dataset.minimum || 0);
  addToCart(productId, quantity, type, wholesaleMinimum);
});

cartButton.addEventListener("click", openCart);
function setMobileNavigationOpen(isOpen) {
  primaryNavigation.classList.toggle("open", isOpen);
  menuToggle.setAttribute("aria-expanded", String(isOpen));
  menuToggle.setAttribute("aria-label", isOpen ? "Cerrar menú de navegación" : "Abrir menú de navegación");
}

menuToggle.addEventListener("click", () => {
  const isExpanded = menuToggle.getAttribute("aria-expanded") === "true";
  setMobileNavigationOpen(!isExpanded);
});
primaryNavigation.addEventListener("click", (event) => {
  if (!event.target.closest("a")) return;
  setMobileNavigationOpen(false);
});
document.addEventListener("click", (event) => {
  if (!primaryNavigation.classList.contains("open") || event.target.closest(".header")) return;
  setMobileNavigationOpen(false);
});
closeCart.addEventListener("click", closeCartDrawer);
overlay.addEventListener("click", closeCartDrawer);

function updateContactWhatsAppLink() {
  const type = contactType.value;
  const purchaseType = type === "mayorista" ? "mayorista" : "minorista";
  const message = `Hola, soy cliente ${purchaseType} y quiero realizar una compra o recibir información sobre Dali Import.`;
  const whatsappUrl = `https://wa.me/593963664620?text=${encodeURIComponent(message)}`;
  contactWhatsApp.href = whatsappUrl;
}

contactType.addEventListener("change", updateContactWhatsAppLink);
updateContactWhatsAppLink();

checkoutButton.addEventListener("click", () => {
  const summary = cart.map((item) =>
    `- ${item.name}: ${item.type === "wholesale" ? `mayorista (mínimo ${item.wholesaleMinimum || 24})` : "minorista"}, cantidad ${item.quantity}, precio unitario ${formatMoney(item.price)}, subtotal ${formatMoney(item.quantity * item.price)}`
  ).join("\n");
  const purchaseType = cart.every((item) => item.type === "wholesale")
    ? "mayorista"
    : cart.some((item) => item.type === "wholesale") ? "minorista y mayorista" : "minorista";
  const orderTotal = cart.reduce((sum, item) => sum + item.quantity * item.price, 0);
  const message = encodeURIComponent(`Hola, soy cliente ${purchaseType}. Quiero solicitar este pedido:\n${summary}\nTotal: ${formatMoney(orderTotal)}`);
  window.open(`https://wa.me/593963664620?text=${message}`, "_blank", "noopener");
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeCartDrawer();
    setMobileNavigationOpen(false);
  }
});

window.addEventListener("resize", () => {
  if (window.innerWidth > 600 && primaryNavigation.classList.contains("open")) {
    setMobileNavigationOpen(false);
  }
});

renderProducts();
renderCart();