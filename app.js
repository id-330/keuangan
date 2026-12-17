"use strict";

/* Aplikasi Keuangan — PWA mandiri, data lokal di perangkat ini. */

var STORAGE_KEY = "keuangan-pwa-v1";
var MONTHS_ID = window.KeuanganXlsx.MONTHS_ID;
var CATEGORIES = {
  expense: ["Makanan & Minuman", "Transportasi", "Belanja", "Tagihan", "Kesehatan", "Hiburan", "Lainnya"],
  income: ["Gaji", "Bonus", "Usaha", "Lainnya"]
};

/* ---------- State ---------- */
function defaultState() {
  return { version: 1, theme: "light", months: {}, transactions: [] };
}

function loadState() {
  try {
    var raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    var parsed = JSON.parse(raw);
    return sanitizeState(parsed) || defaultState();
  } catch (e) {
    return defaultState();
  }
}

function sanitizeState(obj) {
  if (!obj || typeof obj !== "object") return null;
  var state = defaultState();
  state.theme = obj.theme === "dark" ? "dark" : "light";
  if (obj.months && typeof obj.months === "object") {
    Object.keys(obj.months).forEach(function (key) {
      if (!/^\d{4}-\d{2}$/.test(key)) return;
      var m = obj.months[key];
      var income = m && typeof m === "object" ? Math.round(Number(m.mainIncome) || 0) : 0;
      if (income > 0) state.months[key] = { mainIncome: income };
    });
  }
  if (Array.isArray(obj.transactions)) {
    obj.transactions.forEach(function (tx) {
      if (!tx || typeof tx !== "object") return;
      var type = tx.type === "income" ? "income" : tx.type === "expense" ? "expense" : null;
      var amount = Math.round(Number(tx.amount) || 0);
      var date = typeof tx.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(tx.date) ? tx.date : null;
      var notes = typeof tx.notes === "string" ? tx.notes.trim() : "";
      if (!type || amount <= 0 || !date || !notes) return;
      var category = CATEGORIES[type].indexOf(tx.category) >= 0 ? tx.category : "Lainnya";
      state.transactions.push({
        id: typeof tx.id === "string" && tx.id ? tx.id : makeId(),
        type: type,
        amount: amount,
        date: date,
        category: category,
        notes: notes,
        createdAt: Number(tx.createdAt) || 0
      });
    });
  }
  return state;
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    showToast("Gagal menyimpan. Penyimpanan perangkat mungkin penuh.");
  }
}

function makeId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 9);
}

var state = loadState();
var now = new Date();
var viewYear = now.getFullYear();
var viewMonth = now.getMonth(); // 0-11
var filterType = "all";
var searchText = "";

/* ---------- Helpers ---------- */
function $(id) { return document.getElementById(id); }

function monthKey(year, month) {
  return year + "-" + String(month + 1).padStart(2, "0");
}
function viewKey() { return monthKey(viewYear, viewMonth); }
function viewLabel() { return MONTHS_ID[viewMonth] + " " + viewYear; }

function formatRp(n) {
  var sign = n < 0 ? "−" : "";
  return sign + "Rp" + Math.abs(Math.round(n)).toLocaleString("id-ID");
}
function formatSigned(n) {
  return (n >= 0 ? "+" : "−") + "Rp" + Math.abs(Math.round(n)).toLocaleString("id-ID");
}
function formatThousands(n) {
  return n ? Math.round(n).toLocaleString("id-ID") : "";
}
function parseAmount(str) {
  var digits = String(str || "").replace(/[^\d]/g, "");
  return digits ? parseInt(digits, 10) : 0;
}

function todayStr() {
  var d = new Date();
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" +
    String(d.getDate()).padStart(2, "0");
}

function prettyDate(dateStr) {
  var p = dateStr.split("-");
  return (+p[2]) + " " + MONTHS_ID[+p[1] - 1].slice(0, 3) + " " + p[0];
}

function monthTransactions(key) {
  return state.transactions.filter(function (tx) { return tx.date.slice(0, 7) === key; });
}
function mainIncomeOf(key) {
  var m = state.months[key];
  return m ? m.mainIncome : 0;
}

var toastTimer = null;
function showToast(msg) {
  var toast = $("toast");
  toast.textContent = msg;
  toast.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () { toast.hidden = true; }, 2600);
}

/* ---------- Tema ---------- */
function applyTheme() {
  document.documentElement.setAttribute("data-theme", state.theme);
  $("themeColor").setAttribute("content", state.theme === "dark" ? "#637545" : "#F7F3E6");
  $("themeIcon").textContent = state.theme === "dark" ? "☀" : "☾";
  $("themeLabel").textContent = state.theme === "dark" ? "Light" : "Dark";
}

$("themeToggle").addEventListener("click", function () {
  state.theme = state.theme === "dark" ? "light" : "dark";
  saveState();
  applyTheme();
});

/* ---------- Render ---------- */
function render() {
  var key = viewKey();
  var txs = monthTransactions(key);
  var mainIncome = mainIncomeOf(key);
  var totalIn = 0, totalOut = 0;
  txs.forEach(function (tx) {
    if (tx.type === "income") totalIn += tx.amount; else totalOut += tx.amount;
  });
  var sisa = mainIncome + totalIn - totalOut;

  $("monthLabel").textContent = viewLabel();
  $("sisaAmount").textContent = formatRp(sisa);
  $("mainIncomeValue").textContent = formatRp(mainIncome);
  $("incomeValue").textContent = "+" + formatRp(totalIn);
  $("expenseValue").textContent = "−" + formatRp(totalOut);
  $("exportLabel").textContent = "Export spreadsheet " + viewLabel() + " (.xlsx)";

  var isCurrentMonth = viewYear === now.getFullYear() && viewMonth === now.getMonth();
  $("todayItem").style.display = isCurrentMonth ? "" : "none";
  if (isCurrentMonth) {
    var t = todayStr(), tin = 0, tout = 0;
    txs.forEach(function (tx) {
      if (tx.date !== t) return;
      if (tx.type === "income") tin += tx.amount; else tout += tx.amount;
    });
    $("todayValue").textContent = "+" + formatRp(tin) + " · −" + formatRp(tout);
  }

  // Daftar riwayat: terbaru dulu, lalu saring
  var list = txs.slice().sort(function (a, b) {
    if (a.date !== b.date) return a.date < b.date ? 1 : -1;
    return (b.createdAt || 0) - (a.createdAt || 0);
  }).filter(function (tx) {
    if (filterType !== "all" && tx.type !== filterType) return false;
    if (searchText) {
      var hay = (tx.notes + " " + tx.category).toLowerCase();
      if (hay.indexOf(searchText) < 0) return false;
    }
    return true;
  });

  var ul = $("txList");
  ul.innerHTML = "";
  list.forEach(function (tx) {
    var li = document.createElement("li");
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "tx-item";
    btn.setAttribute("aria-label", "Ubah transaksi " + tx.notes);

    var main = document.createElement("span");
    main.className = "tx-main";
    var notes = document.createElement("span");
    notes.className = "tx-notes";
    notes.textContent = tx.notes;
    var meta = document.createElement("span");
    meta.className = "tx-meta";
    meta.textContent = prettyDate(tx.date) + " · " +
      (tx.type === "income" ? "Pemasukan" : "Pengeluaran") + " · " + tx.category;
    main.appendChild(notes);
    main.appendChild(meta);

    var amt = document.createElement("span");
    amt.className = "tx-amount " + tx.type;
    amt.textContent = formatSigned(tx.type === "income" ? tx.amount : -tx.amount);

    btn.appendChild(main);
    btn.appendChild(amt);
    btn.addEventListener("click", function () { openTxSheet(tx); });
    li.appendChild(btn);
    ul.appendChild(li);
  });

  var empty = $("emptyState");
  if (list.length === 0) {
    empty.hidden = false;
    empty.textContent = txs.length === 0
      ? "Belum ada catatan di bulan ini."
      : "Tidak ada catatan yang cocok dengan pencarian/filter.";
  } else {
    empty.hidden = true;
  }
}

/* ---------- Navigasi bulan ---------- */
function shiftMonth(delta) {
  var d = new Date(viewYear, viewMonth + delta, 1);
  viewYear = d.getFullYear();
  viewMonth = d.getMonth();
  render();
}
$("prevMonth").addEventListener("click", function () { shiftMonth(-1); });
$("nextMonth").addEventListener("click", function () { shiftMonth(1); });
$("monthLabel").addEventListener("click", function () {
  var d = new Date();
  viewYear = d.getFullYear();
  viewMonth = d.getMonth();
  render();
});

/* ---------- Cari & filter ---------- */
$("searchInput").addEventListener("input", function (e) {
  searchText = e.target.value.trim().toLowerCase();
  render();
});
document.querySelectorAll(".filter-btn").forEach(function (btn) {
  btn.addEventListener("click", function () {
    filterType = btn.getAttribute("data-filter");
    document.querySelectorAll(".filter-btn").forEach(function (b) {
      b.classList.toggle("is-active", b === btn);
    });
    render();
  });
});

/* ---------- Bottom sheet ---------- */
var sheetMode = "tx"; // "tx" | "mainIncome"
var editingId = null;
var sheetType = "expense";

function fillCategories(type, selected) {
  var sel = $("categoryInput");
  sel.innerHTML = "";
  CATEGORIES[type].forEach(function (cat) {
    var opt = document.createElement("option");
    opt.value = cat;
    opt.textContent = cat;
    sel.appendChild(opt);
  });
  if (selected && CATEGORIES[type].indexOf(selected) >= 0) sel.value = selected;
}

function setSheetType(type) {
  sheetType = type;
  document.querySelectorAll(".type-btn").forEach(function (b) {
    b.classList.toggle("is-active", b.getAttribute("data-type") === type);
  });
  var prevCat = $("categoryInput").value;
  fillCategories(type, CATEGORIES[type].indexOf(prevCat) >= 0 ? prevCat : null);
  var save = $("saveBtn");
  save.textContent = editingId
    ? "Simpan perubahan"
    : (type === "income" ? "Simpan pemasukan" : "Simpan pengeluaran");
  save.classList.toggle("is-income", type === "income");
  $("sheetTitle").textContent = editingId
    ? "Ubah transaksi"
    : (type === "income" ? "Catat pemasukan" : "Catat pengeluaran");
}

document.querySelectorAll(".type-btn").forEach(function (btn) {
  btn.addEventListener("click", function () { setSheetType(btn.getAttribute("data-type")); });
});

function showError(msg) {
  var el = $("formError");
  if (msg) {
    el.textContent = msg;
    el.hidden = false;
  } else {
    el.hidden = true;
    el.textContent = "";
  }
}

function openSheet() {
  showError("");
  $("sheetBackdrop").hidden = false;
  setTimeout(function () { $("amountInput").focus(); }, 60);
}
function closeSheet() {
  $("sheetBackdrop").hidden = true;
  editingId = null;
}
$("sheetClose").addEventListener("click", closeSheet);
$("sheetBackdrop").addEventListener("click", function (e) {
  if (e.target === $("sheetBackdrop")) closeSheet();
});
document.addEventListener("keydown", function (e) {
  if (e.key === "Escape" && !$("sheetBackdrop").hidden) closeSheet();
});

function defaultDateForView() {
  var t = todayStr();
  if (t.slice(0, 7) === viewKey()) return t;
  return viewKey() + "-01";
}

function openTxSheet(tx) {
  sheetMode = "tx";
  editingId = tx ? tx.id : null;
  $("typeRow").style.display = "";
  $("txFields").style.display = "";
  $("notesField").style.display = "";
  $("deleteBtn").hidden = !tx;
  $("amountInput").value = tx ? formatThousands(tx.amount) : "";
  $("dateInput").value = tx ? tx.date : defaultDateForView();
  $("notesInput").value = tx ? tx.notes : "";
  setSheetType(tx ? tx.type : sheetType);
  if (tx) fillCategories(tx.type, tx.category);
  openSheet();
}

function openMainIncomeSheet() {
  sheetMode = "mainIncome";
  editingId = null;
  $("typeRow").style.display = "none";
  $("txFields").style.display = "none";
  $("notesField").style.display = "none";
  $("deleteBtn").hidden = true;
  $("sheetTitle").textContent = "Pendapatan Utama " + viewLabel();
  $("amountInput").value = formatThousands(mainIncomeOf(viewKey()));
  var save = $("saveBtn");
  save.textContent = "Simpan pendapatan utama";
  save.classList.add("is-income");
  openSheet();
}

$("addIncomeBtn").addEventListener("click", function () { sheetType = "income"; openTxSheet(null); });
$("addExpenseBtn").addEventListener("click", function () { sheetType = "expense"; openTxSheet(null); });
$("editMainIncome").addEventListener("click", openMainIncomeSheet);

// Format ribuan saat mengetik nominal
$("amountInput").addEventListener("input", function (e) {
  var amount = parseAmount(e.target.value);
  e.target.value = amount ? formatThousands(amount) : "";
});

$("txForm").addEventListener("submit", function (e) {
  e.preventDefault();
  var amount = parseAmount($("amountInput").value);

  if (sheetMode === "mainIncome") {
    if (amount < 0) { showError("Nominal tidak boleh negatif."); return; }
    if (amount === 0) delete state.months[viewKey()];
    else state.months[viewKey()] = { mainIncome: amount };
    saveState();
    closeSheet();
    render();
    showToast("Pendapatan utama " + viewLabel() + " tersimpan.");
    return;
  }

  var notes = $("notesInput").value.trim();
  var date = $("dateInput").value;
  if (amount <= 0) { showError("Nominal harus lebih dari 0."); $("amountInput").focus(); return; }
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) { showError("Tanggal harus diisi."); return; }
  if (!notes) {
    showError("Notes wajib diisi untuk setiap pemasukan dan pengeluaran.");
    $("notesInput").focus();
    return;
  }

  if (editingId) {
    var tx = state.transactions.find(function (t) { return t.id === editingId; });
    if (tx) {
      tx.type = sheetType;
      tx.amount = amount;
      tx.date = date;
      tx.category = $("categoryInput").value;
      tx.notes = notes;
    }
    showToast("Transaksi diperbarui.");
  } else {
    state.transactions.push({
      id: makeId(),
      type: sheetType,
      amount: amount,
      date: date,
      category: $("categoryInput").value,
      notes: notes,
      createdAt: Date.now()
    });
    showToast(sheetType === "income" ? "Pemasukan tercatat." : "Pengeluaran tercatat.");
  }
  saveState();
  closeSheet();
  render();
});

$("deleteBtn").addEventListener("click", function () {
  if (!editingId) return;
  if (!window.confirm("Hapus transaksi ini?")) return;
  state.transactions = state.transactions.filter(function (t) { return t.id !== editingId; });
  saveState();
  closeSheet();
  render();
  showToast("Transaksi dihapus.");
});

/* ---------- Berbagi / unduh file ---------- */
function shareOrDownload(blob, filename) {
  var file = null;
  try { file = new File([blob], filename, { type: blob.type }); } catch (e) { /* abaikan */ }
  if (file && navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
    return navigator.share({ files: [file], title: filename }).catch(function (err) {
      if (err && err.name === "AbortError") return; // pengguna membatalkan
      downloadBlob(blob, filename);
    });
  }
  downloadBlob(blob, filename);
  return Promise.resolve();
}

function downloadBlob(blob, filename) {
  var url = URL.createObjectURL(blob);
  var a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
}

/* ---------- Export .xlsx bulan terpilih ---------- */
$("exportBtn").addEventListener("click", function () {
  var key = viewKey();
  var result = window.KeuanganXlsx.buildMonthWorkbook({
    year: viewYear,
    month: viewMonth,
    mainIncome: mainIncomeOf(key),
    transactions: monthTransactions(key)
  });
  var blob = new Blob([result.bytes], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
  });
  shareOrDownload(blob, result.filename).then(function () {
    showToast("Spreadsheet " + viewLabel() + " dibuat.");
  });
});

/* ---------- Cadangan JSON ---------- */
$("backupBtn").addEventListener("click", function () {
  var payload = {
    app: "keuangan-pwa",
    version: 1,
    exportedAt: new Date().toISOString(),
    theme: state.theme,
    months: state.months,
    transactions: state.transactions
  };
  var blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  shareOrDownload(blob, "keuangan-cadangan.json").then(function () {
    showToast("Cadangan JSON dibuat. Simpan di tempat aman.");
  });
});

$("restoreBtn").addEventListener("click", function () { $("restoreFile").click(); });
$("restoreFile").addEventListener("change", function (e) {
  var file = e.target.files && e.target.files[0];
  e.target.value = "";
  if (!file) return;
  file.text().then(function (text) {
    var parsed;
    try { parsed = JSON.parse(text); } catch (err) {
      showToast("File cadangan tidak valid (bukan JSON).");
      return;
    }
    var restored = sanitizeState(parsed);
    if (!restored || (parsed.app !== "keuangan-pwa" && !parsed.transactions && !parsed.months)) {
      showToast("File itu bukan cadangan aplikasi Keuangan.");
      return;
    }
    var count = restored.transactions.length;
    var ok = window.confirm(
      "Pulihkan cadangan ini? Data yang ada sekarang akan ditimpa dengan " +
      count + " transaksi dari file cadangan."
    );
    if (!ok) return;
    state = restored;
    saveState();
    applyTheme();
    render();
    showToast("Cadangan dipulihkan: " + count + " transaksi.");
  }).catch(function () {
    showToast("Gagal membaca file cadangan.");
  });
});

/* ---------- Mulai ---------- */
applyTheme();
render();

if ("serviceWorker" in navigator) {
  window.addEventListener("load", function () {
    navigator.serviceWorker.register("sw.js").catch(function () { /* tetap jalan tanpa SW */ });
  });
}
