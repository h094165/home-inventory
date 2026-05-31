const STORAGE_KEY = "home-inventory-items-v1";
const DATA_VERSION_KEY = "home-inventory-data-version";
const MS_PER_DAY = 24 * 60 * 60 * 1000;

const sampleItems = [
  {
    id: crypto.randomUUID(),
    name: "空氣清淨機濾網",
    category: "家電",
    brand: "Sharp FZ 系列",
    location: "儲藏櫃上層",
    type: "耗材",
    quantity: 2,
    minQuantity: 1,
    expiryDate: "",
    warrantyDate: "",
    purchaseDate: "2026-03-18",
    price: 980,
    manualUrl: "https://support.sharp.net.au/",
    notes: "每 6 到 12 個月檢查一次，客廳清淨機適用。",
    updatedAt: new Date().toISOString()
  },
  {
    id: crypto.randomUUID(),
    name: "感冒藥",
    category: "藥品保健",
    brand: "家庭常備",
    location: "客廳藥箱",
    type: "耗材",
    quantity: 1,
    minQuantity: 1,
    expiryDate: "2026-06-20",
    warrantyDate: "",
    purchaseDate: "2025-12-05",
    price: 180,
    manualUrl: "",
    notes: "效期前檢查是否需要補買。",
    updatedAt: new Date().toISOString()
  },
  {
    id: crypto.randomUUID(),
    name: "電動螺絲起子",
    category: "文具工具",
    brand: "Bosch Go",
    location: "工具箱",
    type: "物品",
    quantity: 1,
    minQuantity: 1,
    expiryDate: "",
    warrantyDate: "2027-01-15",
    purchaseDate: "2025-01-15",
    price: 1450,
    manualUrl: "https://www.bosch-pt.com/",
    notes: "保固內，收據在雲端發票。",
    updatedAt: new Date().toISOString()
  }
];

const templateData = window.INVENTORY_TEMPLATE_DATA || {};
const templateItems = Array.isArray(templateData.items) ? templateData.items : [];
const templateLocations = Array.isArray(templateData.locations) ? templateData.locations : [];
const templateCategories = Array.isArray(templateData.categories) ? templateData.categories : [];

const state = {
  items: [],
  selectedId: null,
  view: "all",
  search: "",
  category: "",
  sort: "updatedDesc"
};

const els = {
  navButtons: document.querySelectorAll(".nav-button"),
  countAll: document.querySelector("#countAll"),
  countExpiring: document.querySelector("#countExpiring"),
  countLowStock: document.querySelector("#countLowStock"),
  countWarranty: document.querySelector("#countWarranty"),
  metricTotal: document.querySelector("#metricTotal"),
  metricConsumable: document.querySelector("#metricConsumable"),
  metricExpiring: document.querySelector("#metricExpiring"),
  metricRestock: document.querySelector("#metricRestock"),
  searchInput: document.querySelector("#searchInput"),
  categoryFilter: document.querySelector("#categoryFilter"),
  sortSelect: document.querySelector("#sortSelect"),
  listTitle: document.querySelector("#listTitle"),
  resultCount: document.querySelector("#resultCount"),
  itemList: document.querySelector("#itemList"),
  detailPanel: document.querySelector("#detailPanel"),
  itemDialog: document.querySelector("#itemDialog"),
  itemForm: document.querySelector("#itemForm"),
  dialogTitle: document.querySelector("#dialogTitle"),
  openFormBtn: document.querySelector("#openFormBtn"),
  closeDialogBtn: document.querySelector("#closeDialogBtn"),
  cancelBtn: document.querySelector("#cancelBtn"),
  deleteBtn: document.querySelector("#deleteBtn"),
  exportBtn: document.querySelector("#exportBtn"),
  importInput: document.querySelector("#importInput")
};

const formFields = [
  "itemId",
  "name",
  "category",
  "brand",
  "locationCode",
  "location",
  "type",
  "quantity",
  "unit",
  "minQuantity",
  "opened",
  "expiryDate",
  "warrantyDate",
  "purchaseDate",
  "lastUpdated",
  "price",
  "manualUrl",
  "notes"
].reduce((fields, id) => {
  fields[id] = document.querySelector(`#${id}`);
  return fields;
}, {});

function loadItems() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) {
    state.items = seedItems();
    localStorage.setItem(DATA_VERSION_KEY, templateData.version || "sample-v1");
    saveItems();
    return;
  }

  try {
    state.items = JSON.parse(raw);
    const storedVersion = localStorage.getItem(DATA_VERSION_KEY);
    if (!storedVersion && shouldReplaceSampleData(state.items)) {
      state.items = seedItems();
      localStorage.setItem(DATA_VERSION_KEY, templateData.version || "sample-v1");
      saveItems();
    }
  } catch {
    state.items = seedItems();
    localStorage.setItem(DATA_VERSION_KEY, templateData.version || "sample-v1");
    saveItems();
  }
}

function seedItems() {
  return (templateItems.length ? templateItems : sampleItems).map((item) => normalizeItem(item));
}

function shouldReplaceSampleData(items) {
  if (!templateItems.length || !Array.isArray(items) || items.length !== sampleItems.length) return false;
  const sampleNames = new Set(sampleItems.map((item) => item.name));
  return items.every((item) => sampleNames.has(item.name));
}

function normalizeItem(item) {
  const location = item.location || locationNameForCode(item.locationCode) || "";
  return {
    id: item.id || crypto.randomUUID(),
    name: item.name || "",
    category: item.category || "",
    brand: item.brand || "",
    locationCode: item.locationCode || "",
    location,
    type: item.type || "物品",
    quantity: Number(item.quantity || 0),
    unit: item.unit || "",
    minQuantity: Number(item.minQuantity || 0),
    opened: item.opened || "",
    expiryDate: item.expiryDate || "",
    warrantyDate: item.warrantyDate || "",
    purchaseDate: item.purchaseDate || "",
    lastUpdated: item.lastUpdated || "",
    price: item.price ?? "",
    manualUrl: item.manualUrl || "",
    notes: item.notes || "",
    updatedAt: item.updatedAt || new Date().toISOString()
  };
}

function saveItems() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.items));
}

function todayStart() {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  return date;
}

function daysUntil(value) {
  if (!value) return null;
  const target = new Date(`${value}T00:00:00`);
  return Math.ceil((target - todayStart()) / MS_PER_DAY);
}

function isExpiring(item) {
  const days = daysUntil(item.expiryDate);
  return days !== null && days >= 0 && days <= 30;
}

function isLowStock(item) {
  return Number(item.quantity || 0) <= Number(item.minQuantity || 0);
}

function hasWarranty(item) {
  const days = daysUntil(item.warrantyDate);
  return days !== null && days >= 0;
}

function formatDate(value) {
  if (!value) return "未填寫";
  return new Intl.DateTimeFormat("zh-TW", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(new Date(`${value}T00:00:00`));
}

function formatMoney(value) {
  if (value === "" || value === null || value === undefined) return "未填寫";
  return new Intl.NumberFormat("zh-TW", {
    style: "currency",
    currency: "TWD",
    maximumFractionDigits: 0
  }).format(Number(value));
}

function locationNameForCode(code) {
  if (!code) return "";
  return templateLocations.find((location) => location.code === code)?.name || "";
}

function displayLocation(item) {
  const byCode = locationNameForCode(item.locationCode);
  if (item.locationCode && byCode) return `${item.locationCode} · ${byCode}`;
  return item.location || item.locationCode || "未填位置";
}

function quantityText(item) {
  const unit = item.unit ? ` ${item.unit}` : "";
  return `${Number(item.quantity || 0)}${unit}`;
}

function expiryText(item) {
  const days = daysUntil(item.expiryDate);
  if (days === null) return "無效期";
  if (days < 0) return `已過期 ${Math.abs(days)} 天`;
  if (days === 0) return "今天到期";
  return `${days} 天後到期`;
}

function warrantyText(item) {
  const days = daysUntil(item.warrantyDate);
  if (days === null) return "未填寫";
  if (days < 0) return `已過保 ${Math.abs(days)} 天`;
  return `${days} 天後到期`;
}

function filteredItems() {
  const terms = state.search.trim().toLowerCase();
  return state.items
    .filter((item) => {
      if (state.view === "expiring" && !isExpiring(item)) return false;
      if (state.view === "low-stock" && !isLowStock(item)) return false;
      if (state.view === "warranty" && !hasWarranty(item)) return false;
      if (state.category && item.category !== state.category) return false;
      if (!terms) return true;

      return [
        item.name,
        item.category,
        item.brand,
        item.location,
        item.locationCode,
        locationNameForCode(item.locationCode),
        item.type,
        item.unit,
        item.opened,
        item.notes
      ]
        .join(" ")
        .toLowerCase()
        .includes(terms);
    })
    .sort((a, b) => {
      if (state.sort === "nameAsc") return a.name.localeCompare(b.name, "zh-Hant");
      if (state.sort === "expiryAsc") return dateValue(a.expiryDate) - dateValue(b.expiryDate);
      if (state.sort === "warrantyAsc") return dateValue(a.warrantyDate) - dateValue(b.warrantyDate);
      return new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0);
    });
}

function dateValue(value) {
  return value ? new Date(`${value}T00:00:00`).getTime() : Number.MAX_SAFE_INTEGER;
}

function renderStats() {
  const total = state.items.length;
  const expiring = state.items.filter(isExpiring).length;
  const lowStock = state.items.filter(isLowStock).length;
  const warranty = state.items.filter(hasWarranty).length;
  const consumable = state.items.filter((item) => item.type === "耗材").length;

  els.countAll.textContent = total;
  els.countExpiring.textContent = expiring;
  els.countLowStock.textContent = lowStock;
  els.countWarranty.textContent = warranty;
  els.metricTotal.textContent = total;
  els.metricConsumable.textContent = consumable;
  els.metricExpiring.textContent = expiring;
  els.metricRestock.textContent = lowStock;
}

function renderCategoryFilter() {
  const categories = [
    ...new Set([
      ...templateCategories.map((category) => category.name),
      ...state.items.map((item) => item.category)
    ].filter(Boolean))
  ].sort();
  const current = state.category;
  els.categoryFilter.innerHTML = '<option value="">全部分類</option>';
  categories.forEach((category) => {
    const option = document.createElement("option");
    option.value = category;
    option.textContent = category;
    els.categoryFilter.append(option);
  });
  els.categoryFilter.value = categories.includes(current) ? current : "";
  state.category = els.categoryFilter.value;
}

function renderLocationOptions() {
  const datalist = document.querySelector("#locationOptions");
  datalist.innerHTML = "";
  templateLocations.forEach((location) => {
    const option = document.createElement("option");
    option.value = location.code;
    option.label = `${location.name}${location.notes ? ` - ${location.notes}` : ""}`;
    datalist.append(option);
  });
}

function renderList() {
  const items = filteredItems();
  const titles = {
    all: "全部物品",
    expiring: "即將到期",
    "low-stock": "低庫存",
    warranty: "保固中"
  };

  els.listTitle.textContent = titles[state.view];
  els.resultCount.textContent = `${items.length} 筆`;
  els.itemList.innerHTML = "";

  if (!items.length) {
    const empty = document.createElement("div");
    empty.className = "empty-list";
    empty.textContent = "目前沒有符合條件的資料。";
    els.itemList.append(empty);
    return;
  }

  items.forEach((item) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = `item-card${item.id === state.selectedId ? " selected" : ""}`;
    card.addEventListener("click", () => {
      state.selectedId = item.id;
      render();
    });

    const badges = [];
    if (isExpiring(item)) badges.push('<span class="pill alert">即將到期</span>');
    if (isLowStock(item)) badges.push('<span class="pill warn">需補貨</span>');
    if (hasWarranty(item)) badges.push('<span class="pill">保固中</span>');

    card.innerHTML = `
      <div class="item-main">
        <div>
          <h4>${escapeHtml(item.name)}</h4>
          <p>${escapeHtml(item.brand || "未填品牌")} · ${escapeHtml(displayLocation(item))}</p>
        </div>
        <span class="pill">${escapeHtml(item.type)}</span>
      </div>
      <div class="item-meta">
        <span>${escapeHtml(item.category)}</span>
        <span>數量 ${escapeHtml(quantityText(item))}</span>
        ${item.opened ? `<span>已開封：${escapeHtml(item.opened)}</span>` : ""}
        <span>${escapeHtml(expiryText(item))}</span>
        ${badges.join("")}
      </div>
    `;
    els.itemList.append(card);
  });
}

function renderDetail() {
  const item = state.items.find((entry) => entry.id === state.selectedId);
  if (!item) {
    els.detailPanel.innerHTML = `
      <div class="empty-detail">
        <h3>選取一個項目</h3>
        <p>查看品牌、效期、保固、說明書、購買資訊與備註。</p>
      </div>
    `;
    return;
  }

  els.detailPanel.innerHTML = `
    <div class="detail-title">
      <div>
        <h3>${escapeHtml(item.name)}</h3>
        <p>${escapeHtml(item.category)} · ${escapeHtml(item.type)}</p>
      </div>
      <span class="pill">${escapeHtml(quantityText(item))}</span>
    </div>
    <div class="detail-list">
      ${detailRow("品牌", item.brand || "未填寫")}
      ${detailRow("位置代碼", item.locationCode || "未填寫")}
      ${detailRow("存放位置", displayLocation(item))}
      ${detailRow("已開封", item.opened || "未填寫")}
      ${detailRow("效期", `${formatDate(item.expiryDate)}（${expiryText(item)}）`)}
      ${detailRow("保固", `${formatDate(item.warrantyDate)}（${warrantyText(item)}）`)}
      ${detailRow("購買日期", formatDate(item.purchaseDate))}
      ${detailRow("最後更新", formatDate(item.lastUpdated))}
      ${detailRow("價格", formatMoney(item.price))}
      ${detailRow("低庫存提醒", `數量小於或等於 ${Number(item.minQuantity || 0)}${item.unit ? ` ${item.unit}` : ""} 時提醒`)}
      ${manualRow(item.manualUrl)}
      ${detailRow("備註", item.notes || "未填寫")}
    </div>
    <div class="detail-actions">
      <button class="primary-button" type="button" data-action="edit">編輯</button>
      <button class="secondary-button" type="button" data-action="copy">複製項目</button>
    </div>
  `;

  els.detailPanel.querySelector('[data-action="edit"]').addEventListener("click", () => openDialog(item));
  els.detailPanel.querySelector('[data-action="copy"]').addEventListener("click", () => duplicateItem(item));
}

function detailRow(label, value) {
  return `
    <div class="detail-row">
      <span>${escapeHtml(label)}</span>
      <p>${escapeHtml(value)}</p>
    </div>
  `;
}

function manualRow(url) {
  if (!url) return detailRow("說明書", "未填寫");
  return `
    <div class="detail-row">
      <span>說明書</span>
      <a href="${escapeAttribute(url)}" target="_blank" rel="noreferrer">開啟說明書</a>
    </div>
  `;
}

function render() {
  renderStats();
  renderCategoryFilter();
  renderLocationOptions();
  renderList();
  renderDetail();
  els.navButtons.forEach((button) => {
    button.classList.toggle("active", button.dataset.view === state.view);
  });
}

function openDialog(item = null) {
  els.dialogTitle.textContent = item ? "編輯物品" : "新增物品";
  els.deleteBtn.classList.toggle("hidden", !item);
  formFields.itemId.value = item?.id || "";
  formFields.name.value = item?.name || "";
  formFields.category.value = item?.category || "";
  formFields.brand.value = item?.brand || "";
  formFields.locationCode.value = item?.locationCode || "";
  formFields.location.value = item?.location || "";
  formFields.type.value = item?.type || "物品";
  formFields.quantity.value = item?.quantity ?? 1;
  formFields.unit.value = item?.unit || "";
  formFields.minQuantity.value = item?.minQuantity ?? 1;
  formFields.opened.value = item?.opened || "";
  formFields.expiryDate.value = item?.expiryDate || "";
  formFields.warrantyDate.value = item?.warrantyDate || "";
  formFields.purchaseDate.value = item?.purchaseDate || "";
  formFields.lastUpdated.value = item?.lastUpdated || "";
  formFields.price.value = item?.price ?? "";
  formFields.manualUrl.value = item?.manualUrl || "";
  formFields.notes.value = item?.notes || "";
  els.itemDialog.showModal();
}

function closeDialog() {
  els.itemDialog.close();
}

function formToItem() {
  return {
    id: formFields.itemId.value || crypto.randomUUID(),
    name: formFields.name.value.trim(),
    category: formFields.category.value.trim(),
    brand: formFields.brand.value.trim(),
    locationCode: formFields.locationCode.value.trim(),
    location: formFields.location.value.trim() || locationNameForCode(formFields.locationCode.value.trim()),
    type: formFields.type.value,
    quantity: Number(formFields.quantity.value || 0),
    unit: formFields.unit.value.trim(),
    minQuantity: Number(formFields.minQuantity.value || 0),
    opened: formFields.opened.value,
    expiryDate: formFields.expiryDate.value,
    warrantyDate: formFields.warrantyDate.value,
    purchaseDate: formFields.purchaseDate.value,
    lastUpdated: formFields.lastUpdated.value || new Date().toISOString().slice(0, 10),
    price: formFields.price.value === "" ? "" : Number(formFields.price.value),
    manualUrl: formFields.manualUrl.value.trim(),
    notes: formFields.notes.value.trim(),
    updatedAt: new Date().toISOString()
  };
}

function saveForm(event) {
  event.preventDefault();
  const item = formToItem();
  const existingIndex = state.items.findIndex((entry) => entry.id === item.id);
  if (existingIndex >= 0) {
    state.items[existingIndex] = item;
  } else {
    state.items.unshift(item);
  }
  state.selectedId = item.id;
  saveItems();
  closeDialog();
  render();
}

function deleteSelected() {
  const id = formFields.itemId.value;
  if (!id) return;
  const item = state.items.find((entry) => entry.id === id);
  if (!item || !confirm(`確定要刪除「${item.name}」嗎？`)) return;
  state.items = state.items.filter((entry) => entry.id !== id);
  state.selectedId = null;
  saveItems();
  closeDialog();
  render();
}

function duplicateItem(item) {
  const copy = {
    ...item,
    id: crypto.randomUUID(),
    name: `${item.name} 副本`,
    updatedAt: new Date().toISOString()
  };
  state.items.unshift(copy);
  state.selectedId = copy.id;
  saveItems();
  render();
}

function exportItems() {
  const blob = new Blob([JSON.stringify(state.items, null, 2)], {
    type: "application/json"
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `home-inventory-${new Date().toISOString().slice(0, 10)}.json`;
  anchor.click();
  URL.revokeObjectURL(url);
}

function importItems(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.addEventListener("load", () => {
    try {
      const imported = JSON.parse(reader.result);
      if (!Array.isArray(imported)) throw new Error("Invalid format");
      state.items = imported.map((item) => normalizeItem(item));
      localStorage.setItem(DATA_VERSION_KEY, "json-import");
      state.selectedId = state.items[0]?.id || null;
      saveItems();
      render();
    } catch {
      alert("匯入失敗，請確認 JSON 格式是否正確。");
    } finally {
      event.target.value = "";
    }
  });
  reader.readAsText(file);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function escapeAttribute(value) {
  return escapeHtml(value).replaceAll("`", "&#096;");
}

function bindEvents() {
  els.openFormBtn.addEventListener("click", () => openDialog());
  els.closeDialogBtn.addEventListener("click", closeDialog);
  els.cancelBtn.addEventListener("click", closeDialog);
  els.itemForm.addEventListener("submit", saveForm);
  els.deleteBtn.addEventListener("click", deleteSelected);
  els.exportBtn.addEventListener("click", exportItems);
  els.importInput.addEventListener("change", importItems);
  formFields.locationCode.addEventListener("change", () => {
    const locationName = locationNameForCode(formFields.locationCode.value.trim());
    if (locationName && !formFields.location.value.trim()) {
      formFields.location.value = locationName;
    }
  });

  els.searchInput.addEventListener("input", (event) => {
    state.search = event.target.value;
    renderList();
  });

  els.categoryFilter.addEventListener("change", (event) => {
    state.category = event.target.value;
    renderList();
  });

  els.sortSelect.addEventListener("change", (event) => {
    state.sort = event.target.value;
    renderList();
  });

  els.navButtons.forEach((button) => {
    button.addEventListener("click", () => {
      state.view = button.dataset.view;
      render();
    });
  });
}

loadItems();
state.selectedId = state.items[0]?.id || null;
bindEvents();
render();
