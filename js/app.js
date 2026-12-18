const BASE_URL = "https://services.odata.org/V4/Northwind/Northwind.svc";

const tableBody = document.querySelector("#productsTableBody");

const categoryOptions = document.querySelector("#categoryOptions");
const categoryCount = document.querySelector("#categoryCount");
const sortOptions = document.querySelector("#sortOptions");
const searchInput = document.querySelector("#searchInput");

const statusMessage = document.querySelector("#statusMessage");

const state = {
  categories: [], // обрані категорії
  sort: "", // обране сортування
  search: "", // обраний пошук
};

let allProducts = [];

class Product {
  constructor(raw) {
    this.id = raw.ProductID;
    this.name = raw.ProductName;
    this.category = raw.Category?.CategoryName ?? "—";
    this.supplier = raw.Supplier?.CompanyName ?? "—";
    this.unitPrice = raw.UnitPrice ?? 0;
    this.unitsInStock = raw.UnitsInStock ?? 0;
    this.reorderLevel = raw.ReorderLevel ?? 0;
    this.discontinued = raw.Discontinued;
  }

  needsReorder() {
    return !this.discontinued && this.unitsInStock <= this.reorderLevel;
  }

  get stockValue() {
    return this.unitPrice * this.unitsInStock;
  }
}

async function fetchJson(url) {
  const response = await fetch(url, {
    headers: { Accept: "application/json" },
  });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}: ${response.statusText} (${url})`);
  }
  return response.json();
}

async function fetchProducts() {
  let url =
    `${BASE_URL}/Products` +
    `?$select=ProductID,ProductName,UnitPrice,UnitsInStock,ReorderLevel,Discontinued` +
    `&$expand=Category($select=CategoryName),Supplier($select=CompanyName)`;

  const products = [];

  while (url) {
    const data = await fetchJson(url);
    products.push(...data.value);

    const next = data["@odata.nextLink"];
    url = next ? new URL(next, `${BASE_URL}/`).href : null;
  }

  return products;
}

async function fetchCategories() {
  const url = `${BASE_URL}/Categories?$select=CategoryName`;
  const data = await fetchJson(url);
  return data.value;
}

function createCell(text) {
  const td = document.createElement("td");
  td.textContent = text;
  return td;
}

function renderProducts(products) {
  tableBody.innerHTML = "";

  if (products.length === 0) {
    const row = document.createElement("tr");
    const cell = createCell("Нічого не знайдено");
    cell.colSpan = 6;
    row.appendChild(cell);
    tableBody.appendChild(row);
    return;
  }

  products.forEach((product) => {
    const row = document.createElement("tr");
    const needsReorder = product.needsReorder();

    row.append(
      createCell(product.name),
      createCell(product.category),
      createCell(product.supplier),
      createCell(product.unitPrice.toFixed(2)),
      createCell(product.unitsInStock),
      createCell(
        product.discontinued
          ? "Знято з продажу"
          : needsReorder
            ? "Потребує дозамовлення"
            : "В наявності",
      ),
    );
    // В завданні не було сказано про третій статус "Знято з продажу", але
    // за такої умови зняті з продажу товари з "залишком" 0 світяться як "В наявносіт",
    // що не лоігчно. Тому було додано третій статус, який відображає, що товар знято з продажу.

    if (needsReorder) {
      row.classList.add("marked-row");
    }

    tableBody.appendChild(row);
  });
}

function renderCategoryFilter(categories) {
  categoryOptions.innerHTML = "";

  categories.forEach(({ CategoryName }) => {
    const label = document.createElement("label");
    const checkbox = document.createElement("input");

    checkbox.type = "checkbox";
    checkbox.value = CategoryName;

    label.append(checkbox, ` ${CategoryName}`);
    label.style.display = "block";
    categoryOptions.appendChild(label);
  });
}

function renderSummary({ count, reorderCount, stockValue }) {
  document.querySelector("#summaryCount").textContent = count;
  document.querySelector("#summaryReorder").textContent = reorderCount;
  document.querySelector("#summaryValue").textContent = stockValue.toFixed(2);
}

function calculateSummary(products) {
  const count = products.length;
  const reorderCount = products.filter((p) => p.needsReorder()).length;
  const stockValue = products.reduce((sum, p) => sum + p.stockValue, 0);
  return { count, reorderCount, stockValue };
}

function filterByCategories(products, selectedCategories) {
  if (selectedCategories.length === 0) return products;
  return products.filter((p) => selectedCategories.includes(p.category));
}

function sortProducts(products, sortKey) {
  const sorted = [...products];

  switch (sortKey) {
    case "price-asc":
      return sorted.sort((a, b) => a.unitPrice - b.unitPrice);
    case "price-desc":
      return sorted.sort((a, b) => b.unitPrice - a.unitPrice);
    case "stock-asc":
      return sorted.sort((a, b) => a.unitsInStock - b.unitsInStock);
    case "stock-desc":
      return sorted.sort((a, b) => b.unitsInStock - a.unitsInStock);
    default:
      return sorted;
  }
}

function searchByName(products, search) {
  const query = search.trim().toLowerCase();
  if (!query) return products;
  return products.filter((p) => p.name.toLowerCase().includes(query));
}

function getVisibleProducts(products, state) {
  const filtered = searchByName(
    filterByCategories(products, state.categories),
    state.search,
  );

  return sortProducts(filtered, state.sort);
}

function update() {
  const visible = getVisibleProducts(allProducts, state);
  renderProducts(visible);
  renderSummary(calculateSummary(visible));
}

function showStatus(text, isError = false) {
  statusMessage.textContent = text;
  statusMessage.hidden = false;
  statusMessage.classList.toggle("error", isError);
}

function hideStatus() {
  statusMessage.hidden = true;
}

categoryOptions.addEventListener("change", () => {
  state.categories = [...categoryOptions.querySelectorAll("input:checked")].map(
    (input) => input.value,
  );

  categoryCount.textContent = state.categories.length || "усі";
  update();
});

sortOptions.addEventListener("change", (event) => {
  state.sort = event.target.value;

  update();
});

searchInput.addEventListener("input", (event) => {
  state.search = event.target.value;
  update();
});

async function init() {
  showStatus("Завантаження даних…");

  try {
    const [rawProducts, categories] = await Promise.all([
      fetchProducts(),
      fetchCategories(),
    ]);

    allProducts = rawProducts.map((raw) => new Product(raw));
    renderCategoryFilter(categories);
    update();
    hideStatus();
  } catch (err) {
    console.error("Помилка завантаження:", err);
    showStatus(
      "Не вдалося завантажити дані. Перевірте з'єднання та спробуйте ще раз.",
      true,
    );
  }
}

init();
