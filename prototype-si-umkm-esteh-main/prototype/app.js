const STORAGE_KEY = "sia_es_teh_state_v1";

const accountSeed = [
  { id: "cash", code: "1-100", name: "Kas", type: "Aset", normal: "Debit", active: true },
  { id: "supplies", code: "1-200", name: "Perlengkapan", type: "Aset", normal: "Debit", active: true },
  { id: "equipment", code: "1-300", name: "Peralatan", type: "Aset", normal: "Debit", active: true },
  { id: "payable", code: "2-100", name: "Utang Usaha", type: "Liabilitas", normal: "Kredit", active: true },
  { id: "capital", code: "3-100", name: "Modal Pemilik", type: "Ekuitas", normal: "Kredit", active: true },
  { id: "drawings", code: "3-200", name: "Prive", type: "Ekuitas", normal: "Debit", active: true },
  { id: "sales", code: "4-100", name: "Pendapatan Penjualan", type: "Pendapatan", normal: "Kredit", active: true },
  { id: "materials", code: "5-100", name: "Beban Bahan", type: "Beban", normal: "Debit", active: true },
  { id: "rent", code: "5-200", name: "Beban Sewa", type: "Beban", normal: "Debit", active: true },
  { id: "utilities", code: "5-300", name: "Beban Listrik & Air", type: "Beban", normal: "Debit", active: true }
];

const defaultEntries = [
  {
    id: "JRN-001", date: "2026-06-01", reference: "TRX-001", memo: "Setoran modal awal",
    lines: [{ accountId: "cash", debit: 1000000, credit: 0 }, { accountId: "capital", debit: 0, credit: 1000000 }]
  },
  {
    id: "JRN-002", date: "2026-06-05", reference: "TRX-002", memo: "Pembelian bahan baku",
    lines: [{ accountId: "materials", debit: 200000, credit: 0 }, { accountId: "cash", debit: 0, credit: 200000 }]
  },
  {
    id: "JRN-003", date: "2026-06-06", reference: "TRX-003", memo: "Penjualan es teh tunai",
    lines: [{ accountId: "cash", debit: 500000, credit: 0 }, { accountId: "sales", debit: 0, credit: 500000 }]
  }
];

function loadState() {
  try {
    const saved = sessionStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      return {
        accounts: Array.isArray(parsed.accounts) ? parsed.accounts : accountSeed.map((a) => ({ ...a })),
        entries: Array.isArray(parsed.entries) ? parsed.entries : defaultEntries,
        report: parsed.report || "income",
        businessName: parsed.businessName || "Usaha Es Teh",
        startDate: parsed.startDate || "2026-06-01"
      };
    }
  } catch (e) {
    // Abaikan jika sessionStorage tidak tersedia
  }
  return {
    accounts: accountSeed.map((account) => ({ ...account })),
    entries: defaultEntries,
    report: "income",
    businessName: "Usaha Es Teh",
    startDate: "2026-06-01"
  };
}

function saveState() {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    // Abaikan jika sessionStorage penuh/diblokir
  }
}

const state = loadState();

const rupiah = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 });
const byId = (id) => document.getElementById(id);
let toastTimer;

function money(value) {
  return rupiah.format(value || 0).replace(/\u00a0/g, " ");
}

function accountById(id) {
  return state.accounts.find((account) => account.id === id);
}

function accountName(id) {
  return accountById(id)?.name || "Akun tidak ditemukan";
}

function entryTotals(entry) {
  return entry.lines.reduce((totals, line) => {
    totals.debit += Number(line.debit) || 0;
    totals.credit += Number(line.credit) || 0;
    return totals;
  }, { debit: 0, credit: 0 });
}

function rangeEntries(from, to) {
  return state.entries.filter((entry) => (!from || entry.date >= from) && (!to || entry.date <= to));
}

function accountBalance(account, throughDate = "9999-12-31") {
  let debit = 0;
  let credit = 0;
  state.entries.filter((entry) => entry.date <= throughDate).forEach((entry) => {
    entry.lines.forEach((line) => {
      if (line.accountId === account.id) {
        debit += Number(line.debit) || 0;
        credit += Number(line.credit) || 0;
      }
    });
  });
  return account.normal === "Debit" ? debit - credit : credit - debit;
}

function activityTotals(entries) {
  const totals = { income: 0, expense: 0 };
  entries.forEach((entry) => entry.lines.forEach((line) => {
    const account = accountById(line.accountId);
    if (!account) return;
    if (account.type === "Pendapatan") totals.income += line.credit - line.debit;
    if (account.type === "Beban") totals.expense += line.debit - line.credit;
  }));
  return totals;
}

function formatDate(value, options = { day: "2-digit", month: "short", year: "numeric" }) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("id-ID", options).format(new Date(`${value}T00:00:00`));
}

function safeText(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[character]));
}

function showToast(message) {
  const toast = byId("toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("show");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("show"), 2600);
}

function syncBusinessNameUI() {
  if (byId("profileBusinessName")) byId("profileBusinessName").textContent = state.businessName;
  if (byId("topBusinessName")) byId("topBusinessName").textContent = state.businessName;
  if (byId("businessName")) byId("businessName").value = state.businessName;
  if (byId("startDate") && state.startDate) byId("startDate").value = state.startDate;
}

function periodForMonth(value) {
  if (!value) return { from: "", to: "" };
  const [year, month] = value.split("-").map(Number);
  const lastDay = new Date(year, month, 0).getDate();
  return { from: `${year}-${String(month).padStart(2, "0")}-01`, to: `${year}-${String(month).padStart(2, "0")}-${lastDay}` };
}

/* ==================== HALAMAN DASHBOARD ==================== */
function renderDashboard() {
  if (!byId("page-dashboard")) return;
  const period = periodForMonth(byId("dashboardMonth").value);
  const periodEntries = rangeEntries(period.from, period.to);
  const totals = activityTotals(periodEntries);
  const cash = accountBalance(accountById("cash"), period.to);
  const profit = totals.income - totals.expense;
  byId("metricCash").textContent = money(cash);
  byId("metricIncome").textContent = money(totals.income);
  byId("metricExpense").textContent = money(totals.expense);
  byId("metricProfit").textContent = money(profit);
  byId("profitNote").textContent = profit > 0 ? "Usaha memperoleh laba pada periode ini" : profit < 0 ? "Usaha mengalami rugi pada periode ini" : "Pendapatan dikurangi beban";
  byId("chartIncome").textContent = money(totals.income);
  byId("chartExpense").textContent = money(totals.expense);
  byId("insightIncome").textContent = money(totals.income);
  byId("insightExpense").textContent = money(totals.expense);
  byId("insightProfit").textContent = money(profit);
  byId("insightLabel").textContent = profit < 0 ? "Rugi bersih periode ini" : profit === 0 ? "Impas pada periode ini" : "Laba bersih periode ini";
  const monthLabel = period.from ? new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric" }).format(new Date(`${period.from}T00:00:00`)) : "Semua periode";
  byId("insightPeriod").textContent = monthLabel;
  renderChart(periodEntries);
  renderRecent(periodEntries);
}

function renderChart(entries) {
  const container = byId("activityChart");
  if (!container) return;
  const daily = new Map();
  entries.forEach((entry) => {
    const day = Number(entry.date.slice(8, 10));
    const current = daily.get(day) || { income: 0, expense: 0 };
    entry.lines.forEach((line) => {
      const account = accountById(line.accountId);
      if (account?.type === "Pendapatan") current.income += line.credit - line.debit;
      if (account?.type === "Beban") current.expense += line.debit - line.credit;
    });
    daily.set(day, current);
  });
  const [year, month] = (byId("dashboardMonth").value || "2026-06").split("-").map(Number);
  const groups = [1, 2, 3, 4, 5, 6].map((part) => {
    const start = Math.floor((part - 1) * 31 / 6) + 1;
    const end = Math.floor(part * 31 / 6);
    let income = 0;
    let expense = 0;
    for (let day = start; day <= end; day += 1) {
      income += daily.get(day)?.income || 0;
      expense += daily.get(day)?.expense || 0;
    }
    return { income, expense };
  });
  const max = Math.max(1, ...groups.flatMap((group) => [group.income, group.expense]));
  container.innerHTML = groups.map((group) => `
    <div class="chart-group" aria-label="${month}/${year}: pendapatan ${money(group.income)}, beban ${money(group.expense)}">
      <span class="chart-bar income" style="height:${Math.max(3, group.income / max * 95)}%"></span>
      <span class="chart-bar expense" style="height:${Math.max(3, group.expense / max * 95)}%"></span>
    </div>`).join("");
}

function recentEntryRows(entries) {
  const rows = [];
  entries.slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4).forEach((entry) => {
    const totals = entryTotals(entry);
    rows.push(`<tr>
      <td>${formatDate(entry.date)}</td><td><strong>${safeText(entry.memo)}</strong></td>
      <td>${safeText(entry.reference || "—")}</td><td>${entry.lines.map((line) => safeText(accountName(line.accountId))).join(", ")}</td>
      <td class="amount-cell"><strong>${money(Math.max(totals.debit, totals.credit))}</strong></td>
      <td><span class="status-pill">Seimbang</span></td></tr>`);
  });
  return rows.length ? rows.join("") : '<tr><td class="empty-row" colspan="6">Belum ada transaksi pada periode ini.</td></tr>';
}

function renderRecent(entries) {
  if (byId("recentTransactions")) {
    byId("recentTransactions").innerHTML = recentEntryRows(entries);
  }
}

/* ==================== HALAMAN TRANSAKSI ==================== */
function renderJournal() {
  if (!byId("page-transactions")) return;
  const from = byId("filterFrom").value;
  const to = byId("filterTo").value;
  const query = byId("transactionSearch").value.trim().toLocaleLowerCase("id-ID");
  const entries = rangeEntries(from, to).filter((entry) =>
    !query || entry.memo.toLocaleLowerCase("id-ID").includes(query) || (entry.reference || "").toLocaleLowerCase("id-ID").includes(query)
  ).sort((a, b) => b.date.localeCompare(a.date));
  byId("journalCount").textContent = `${entries.length} transaksi tercatat`;
  byId("journalFooter").textContent = `Menampilkan ${entries.length} dari ${state.entries.length} transaksi`;
  byId("journalRows").innerHTML = entries.length ? entries.map((entry) => {
    return entry.lines.map((line, index) => `<tr>
      ${index === 0 ? `<td rowspan="${entry.lines.length}">${formatDate(entry.date)}</td><td rowspan="${entry.lines.length}"><strong>${safeText(entry.memo)}</strong></td><td rowspan="${entry.lines.length}">${safeText(entry.reference || "—")}</td>` : ""}
      <td>${safeText(accountName(line.accountId))}</td><td class="amount-cell">${line.debit ? money(line.debit) : "—"}</td><td class="amount-cell">${line.credit ? money(line.credit) : "—"}</td>
      ${index === 0 ? `<td rowspan="${entry.lines.length}"><span class="status-pill">Seimbang</span></td>` : ""}
    </tr>`).join("");
  }).join("") : '<tr><td class="empty-row" colspan="7">Tidak ada transaksi yang cocok dengan filter.</td></tr>';
}

/* ==================== HALAMAN DAFTAR AKUN ==================== */
function renderAccounts() {
  if (!byId("page-accounts")) return;
  const types = ["Aset", "Liabilitas", "Ekuitas", "Pendapatan", "Beban"];
  byId("accountSummary").innerHTML = types.map((type) => `
    <div class="account-summary"><span>${type}</span><strong>${state.accounts.filter((account) => account.type === type).length}</strong></div>
  `).join("");
  byId("accountCount").textContent = `${state.accounts.length} akun`;
  byId("accountRows").innerHTML = state.accounts.map((account) => {
    const balance = accountBalance(account);
    const typeClasses = { Aset: "asset", Liabilitas: "liability", Ekuitas: "equity", Pendapatan: "income", Beban: "expense" };
    const typeClass = typeClasses[account.type] || "";
    return `<tr><td>${safeText(account.code)}</td><td><strong>${safeText(account.name)}</strong></td>
      <td><span class="account-type ${typeClass}">${safeText(account.type)}</span></td><td>${account.normal}</td>
      <td class="amount-cell"><strong>${money(balance)}</strong></td><td><span class="status-pill">${account.active ? "Aktif" : "Nonaktif"}</span></td></tr>`;
  }).join("");
}

/* ==================== HALAMAN LAPORAN ==================== */
function periodBalances(from, to) {
  const movement = new Map(state.accounts.map((account) => [account.id, 0]));
  rangeEntries(from, to).forEach((entry) => entry.lines.forEach((line) => {
    const account = accountById(line.accountId);
    if (!account) return;
    const change = account.normal === "Debit" ? line.debit - line.credit : line.credit - line.debit;
    movement.set(account.id, (movement.get(account.id) || 0) + change);
  }));
  return { movement };
}

function shiftDate(value, days) {
  const date = new Date(`${value}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function reportHeader(title, from, to) {
  const range = from || to ? `${formatDate(from, { day: "2-digit", month: "long", year: "numeric" })} – ${formatDate(to, { day: "2-digit", month: "long", year: "numeric" })}` : "Semua tanggal";
  return `<div class="report-doc-heading"><p class="doc-kicker">${safeText(state.businessName.toLocaleUpperCase("id-ID"))}</p><h2>${title}</h2><p>Periode: ${range}</p></div>`;
}

function renderReport() {
  if (!byId("page-reports")) return;
  const from = byId("reportFrom").value;
  const to = byId("reportTo").value;
  const container = byId("reportDocument");
  const totals = activityTotals(rangeEntries(from, to));
  const profit = totals.income - totals.expense;
  const { movement } = periodBalances(from, to);
  if (state.report === "income") {
    const incomeRows = state.accounts.filter((account) => account.type === "Pendapatan").map((account) => {
      const value = movement.get(account.id) || 0;
      return value ? `<tr><td>${safeText(account.name)}</td><td>${money(value)}</td></tr>` : "";
    }).join("");
    const expenseRows = state.accounts.filter((account) => account.type === "Beban").map((account) => {
      const value = movement.get(account.id) || 0;
      return value ? `<tr><td>${safeText(account.name)}</td><td>(${money(value)})</td></tr>` : "";
    }).join("");
    container.innerHTML = `${reportHeader("Laporan Laba Rugi", from, to)}
      <table class="report-table"><tbody>
        <tr class="section-row"><td colspan="2">Pendapatan</td></tr>${incomeRows || '<tr><td colspan="2">Belum ada pendapatan pada periode ini.</td></tr>'}
        <tr class="total-row"><td>Total Pendapatan</td><td>${money(totals.income)}</td></tr>
        <tr class="section-row"><td colspan="2">Beban</td></tr>${expenseRows || '<tr><td colspan="2">Belum ada beban pada periode ini.</td></tr>'}
        <tr class="total-row"><td>Total Beban</td><td>(${money(totals.expense)})</td></tr>
        <tr class="grand-total"><td>${profit < 0 ? "RUGI BERSIH" : "LABA BERSIH"}</td><td>${money(Math.abs(profit))}</td></tr>
      </tbody></table><p class="report-doc-footer">Laporan dihitung otomatis dari jurnal umum.</p>`;
  } else if (state.report === "equity") {
    const capital = accountById("capital");
    const drawings = accountById("drawings");
    const openingCapital = capital ? accountBalance(capital, from ? shiftDate(from, -1) : "0001-01-01") : 0;
    const capitalMovement = capital ? movement.get(capital.id) || 0 : 0;
    const drawingMovement = drawings ? movement.get(drawings.id) || 0 : 0;
    const endingCapital = openingCapital + capitalMovement + profit - drawingMovement;
    container.innerHTML = `${reportHeader("Laporan Perubahan Modal", from, to)}
      <table class="report-table"><tbody>
        <tr><td>Modal awal periode</td><td>${money(openingCapital)}</td></tr>
        <tr><td>Tambahan modal</td><td>${money(Math.max(0, capitalMovement))}</td></tr>
        <tr><td>Laba / (rugi) bersih periode</td><td>${money(profit)}</td></tr>
        <tr><td>Prive</td><td>(${money(Math.max(0, drawingMovement))})</td></tr>
        <tr class="grand-total"><td>MODAL AKHIR</td><td>${money(endingCapital)}</td></tr>
      </tbody></table><p class="report-doc-footer">Laba bersih periode ditambahkan satu kali ke modal.</p>`;
  } else {
    const balanceSheetActivity = activityTotals(rangeEntries("", to));
    const assets = state.accounts.filter((account) => account.type === "Aset").map((account) => ({ account, balance: accountBalance(account, to) }));
    const liabilities = state.accounts.filter((account) => account.type === "Liabilitas").map((account) => ({ account, balance: accountBalance(account, to) }));
    const equityAccounts = state.accounts.filter((account) => account.type === "Ekuitas").map((account) => ({ account, balance: accountBalance(account, to) }));
    const totalAssets = assets.reduce((sum, item) => sum + item.balance, 0);
    const totalLiabilities = liabilities.reduce((sum, item) => sum + item.balance, 0);
    const totalEquity = equityAccounts.reduce((sum, item) => sum + (item.account.id === "drawings" ? -item.balance : item.balance), 0) + balanceSheetActivity.income - balanceSheetActivity.expense;
    const difference = totalAssets - totalLiabilities - totalEquity;
    const rows = (items, contraEquity = false) => items.map(({ account, balance }) =>
      `<tr><td>${safeText(account.name)}</td><td>${contraEquity && account.id === "drawings" ? `(${money(balance)})` : money(balance)}</td></tr>`
    ).join("");
    container.innerHTML = `${reportHeader("Laporan Posisi Keuangan", "", to)}
      <table class="report-table"><tbody>
        <tr class="section-row"><td colspan="2">Aset</td></tr>${rows(assets)}
        <tr class="total-row"><td>Total Aset</td><td>${money(totalAssets)}</td></tr>
        <tr class="section-row"><td colspan="2">Liabilitas</td></tr>${rows(liabilities)}
        <tr class="total-row"><td>Total Liabilitas</td><td>${money(totalLiabilities)}</td></tr>
        <tr class="section-row"><td colspan="2">Ekuitas</td></tr>${rows(equityAccounts, true)}
        <tr><td>Laba / (rugi) berjalan</td><td>${money(balanceSheetActivity.income - balanceSheetActivity.expense)}</td></tr>
        <tr class="total-row"><td>Total Ekuitas</td><td>${money(totalEquity)}</td></tr>
        <tr class="grand-total"><td>LIABILITAS + EKUITAS</td><td>${money(totalLiabilities + totalEquity)}</td></tr>
      </tbody></table>
      <div class="report-balance ${difference === 0 ? "" : "warning"}"><strong>${difference === 0 ? "✓ Posisi keuangan seimbang" : "!"} </strong><span>Selisih ${money(Math.abs(difference))}</span></div>
      <p class="report-doc-footer">Saldo akun dihitung sampai dengan tanggal ${formatDate(to)}.</p>`;
  }
}

/* ==================== MODAL TRANSAKSI BARU (RAMAH AWAM & OTOMATIS) ==================== */
const easyCategories = {
  in: [
    {
      id: "sales_in",
      icon: "💵",
      title: "Hasil jualan",
      desc: "Pembeli bayar tunai atau transfer",
      debitAccountId: "cash",
      creditAccountId: "sales",
      debitLabel: "Kas",
      creditLabel: "Pendapatan Penjualan",
      defaultMemo: "Penjualan es teh"
    },
    {
      id: "capital_in",
      icon: "💼",
      title: "Modal dari pemilik",
      desc: "Uang pribadi disetor ke usaha",
      debitAccountId: "cash",
      creditAccountId: "capital",
      debitLabel: "Kas",
      creditLabel: "Modal Pemilik",
      defaultMemo: "Setoran modal pemilik"
    }
  ],
  out: [
    {
      id: "materials_out",
      icon: "🛒",
      title: "Beli bahan",
      desc: "Teh, gula, es batu, gelas, dll",
      debitAccountId: "materials",
      creditAccountId: "cash",
      debitLabel: "Beban Bahan",
      creditLabel: "Kas",
      defaultMemo: "Beli bahan baku"
    },
    {
      id: "equipment_out",
      icon: "🔧",
      title: "Beli peralatan",
      desc: "Dispenser, freezer, teko, dll",
      debitAccountId: "equipment",
      creditAccountId: "cash",
      debitLabel: "Peralatan",
      creditLabel: "Kas",
      defaultMemo: "Beli peralatan usaha"
    },
    {
      id: "supplies_out",
      icon: "📦",
      title: "Beli perlengkapan",
      desc: "Sedotan, kantong plastik, dll",
      debitAccountId: "supplies",
      creditAccountId: "cash",
      debitLabel: "Perlengkapan",
      creditLabel: "Kas",
      defaultMemo: "Beli perlengkapan usaha"
    },
    {
      id: "drawings_out",
      icon: "🏠",
      title: "Ambil untuk pribadi",
      desc: "Uang usaha dipakai keperluan sendiri",
      debitAccountId: "drawings",
      creditAccountId: "cash",
      debitLabel: "Prive",
      creditLabel: "Kas",
      defaultMemo: "Pengambilan pribadi (prive)"
    }
  ]
};

const easyModalState = {
  flow: "in",
  categoryId: "sales_in",
  when: "today",
  amount: 0
};

function isoDateOffset(daysOffset = 0) {
  const now = new Date();
  now.setDate(now.getDate() + daysOffset);
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getSelectedCategory() {
  const list = easyCategories[easyModalState.flow] || easyCategories.in;
  return list.find((item) => item.id === easyModalState.categoryId) || list[0];
}

function renderEasyCategoryCards() {
  const container = byId("categoryCards");
  if (!container) return;
  const list = easyCategories[easyModalState.flow] || easyCategories.in;
  const current = getSelectedCategory();
  easyModalState.categoryId = current.id;
  container.classList.toggle("out-mode", easyModalState.flow === "out");
  container.innerHTML = list.map((item) => {
    const selected = item.id === current.id;
    return `
      <button type="button" class="category-card ${selected ? "selected" : ""}" data-cat-id="${safeText(item.id)}" role="radio" aria-checked="${selected}">
        <span class="cat-icon">${safeText(item.icon)}</span>
        <strong class="cat-title">${safeText(item.title)}</strong>
        <span class="cat-desc">${safeText(item.desc)}</span>
      </button>
    `;
  }).join("");

  container.querySelectorAll(".category-card").forEach((btn) => {
    btn.addEventListener("click", () => {
      easyModalState.categoryId = btn.dataset.catId;
      renderEasyCategoryCards();
      updateEasyPreviewAndSubmit();
    });
  });
}

function applyFlowTheme() {
  const isOut = easyModalState.flow === "out";
  const tabIn = byId("flowTabIn");
  const tabOut = byId("flowTabOut");
  const step1 = byId("step1Badge");
  const step2 = byId("step2Badge");
  const step3 = byId("step3Badge");
  const amountQ = byId("amountQuestionLabel");
  const catQ = byId("categoryQuestionLabel");
  const amountInput = byId("easyAmountDisplay");
  const memoInput = byId("entryMemo");

  if (tabIn && tabOut) {
    tabIn.classList.toggle("active", !isOut);
    tabIn.setAttribute("aria-selected", String(!isOut));
    tabOut.classList.toggle("active", isOut);
    tabOut.setAttribute("aria-selected", String(isOut));
  }

  [step1, step2, step3].forEach((badge) => {
    if (badge) badge.classList.toggle("out", isOut);
  });

  if (amountQ) amountQ.textContent = isOut ? "Berapa uang yang keluar?" : "Berapa uang yang masuk?";
  if (catQ) catQ.textContent = isOut ? "Uang ini dipakai untuk apa?" : "Uang ini dari mana?";
  if (amountInput) amountInput.placeholder = isOut ? "1" : "0";
  if (memoInput) memoInput.placeholder = isOut ? "Contoh: Beli teh dan gula" : "Contoh: Jualan es teh hari ini";

  const validForFlow = easyCategories[easyModalState.flow].some((c) => c.id === easyModalState.categoryId);
  if (!validForFlow) {
    easyModalState.categoryId = easyCategories[easyModalState.flow][0].id;
  }

  renderEasyCategoryCards();
  updateEasyPreviewAndSubmit();
}

function setEasyAmount(newAmount) {
  const clean = Math.max(0, Math.floor(Number(newAmount) || 0));
  easyModalState.amount = clean;
  const input = byId("easyAmountDisplay");
  if (input) {
    input.value = clean > 0 ? new Intl.NumberFormat("id-ID").format(clean) : "";
  }
  updateEasyPreviewAndSubmit();
}

function setWhenMode(mode) {
  easyModalState.when = mode;
  ["whenToday", "whenYesterday", "whenPick"].forEach((id) => {
    const el = byId(id);
    if (!el) return;
    const active = el.dataset.when === mode;
    el.classList.toggle("active", active);
    el.classList.toggle("out", active && easyModalState.flow === "out");
  });

  const customWrap = byId("customDateWrap");
  const dateInput = byId("entryDate");
  if (customWrap) customWrap.hidden = mode !== "pick";

  if (dateInput) {
    if (mode === "today") dateInput.value = isoDateOffset(0);
    else if (mode === "yesterday") dateInput.value = isoDateOffset(-1);
    else if (!dateInput.value) dateInput.value = isoDateOffset(0);
  }
  updateEasyPreviewAndSubmit();
}

function resolveTransactionDate() {
  if (easyModalState.when === "today") return isoDateOffset(0);
  if (easyModalState.when === "yesterday") return isoDateOffset(-1);
  return byId("entryDate")?.value || isoDateOffset(0);
}

function updateEasyPreviewAndSubmit() {
  const emptyBox = byId("autoPreviewEmpty");
  const filledBox = byId("autoPreviewFilled");
  const saveBtn = byId("saveTransactionBtn");
  const amount = easyModalState.amount;
  const cat = getSelectedCategory();

  if (saveBtn) {
    saveBtn.disabled = amount <= 0;
    saveBtn.classList.toggle("ready", amount > 0);
    saveBtn.classList.toggle("out", amount > 0 && easyModalState.flow === "out");
  }

  if (!emptyBox || !filledBox) return;

  if (amount <= 0) {
    emptyBox.hidden = false;
    filledBox.hidden = true;
    return;
  }

  emptyBox.hidden = true;
  filledBox.hidden = false;

  const isOut = easyModalState.flow === "out";
  const flowBadgeText = isOut ? "Uang keluar" : "Uang masuk";
  const flowBadgeClass = isOut ? "out" : "in";
  const formattedMoney = money(amount);

  filledBox.innerHTML = `
    <div class="preview-top-line">
      <span class="preview-flow-tag ${flowBadgeClass}">${flowBadgeText}</span>
      <strong>${safeText(cat.title)}</strong>
      <span class="preview-amount">${safeText(formattedMoney)}</span>
    </div>
    <div class="preview-journal-grid">
      <div class="preview-side debit">
        <span>DEBIT</span>
        <strong>${safeText(cat.debitLabel)}</strong>
        <em>${safeText(formattedMoney)}</em>
      </div>
      <div class="preview-side credit">
        <span>KREDIT</span>
        <strong>${safeText(cat.creditLabel)}</strong>
        <em>${safeText(formattedMoney)}</em>
      </div>
    </div>
  `;
}

function openTransactionModal() {
  if (!byId("transactionModal")) return;
  easyModalState.flow = "in";
  easyModalState.categoryId = "sales_in";
  easyModalState.when = "today";
  easyModalState.amount = 0;

  if (byId("entryMemo")) byId("entryMemo").value = "";
  if (byId("formError")) byId("formError").textContent = "";

  setEasyAmount(0);
  setWhenMode("today");
  applyFlowTheme();

  byId("transactionModal").hidden = false;
  document.body.style.overflow = "hidden";
  byId("easyAmountDisplay")?.focus();
}

function closeTransactionModal() {
  if (!byId("transactionModal")) return;
  byId("transactionModal").hidden = true;
  document.body.style.overflow = "";
}

function showFormError(message) {
  if (byId("formError")) byId("formError").textContent = message;
}

function saveTransaction(event) {
  event.preventDefault();
  const amount = easyModalState.amount;
  const date = resolveTransactionDate();
  const cat = getSelectedCategory();
  const customMemo = byId("entryMemo")?.value.trim() || "";
  const memo = customMemo || cat.defaultMemo;

  if (!amount || amount <= 0 || !Number.isSafeInteger(amount)) {
    return showFormError("Masukkan jumlah uang lebih dari Rp0.");
  }
  if (!date) {
    return showFormError("Tanggal transaksi wajib diisi.");
  }

  const nextNumber = state.entries.length + 1;
  const reference = `TRX-${String(nextNumber).padStart(3, "0")}`;

  state.entries.push({
    id: `JRN-${String(nextNumber).padStart(3, "0")}`,
    date,
    reference,
    memo,
    lines: [
      { accountId: cat.debitAccountId, debit: amount, credit: 0 },
      { accountId: cat.creditAccountId, debit: 0, credit: amount }
    ]
  });

  saveState();
  closeTransactionModal();
  renderDashboard();
  renderJournal();
  renderAccounts();
  renderReport();
  showToast(`Tercatat otomatis: Debit ${cat.debitLabel} & Kredit ${cat.creditLabel} (${money(amount)}).`);
}

/* ==================== EKSPOR CSV & TAMBAH AKUN ==================== */
function exportCsv(filename, rows) {
  const csv = rows.map((row) => row.map((cell) => {
    const value = String(cell ?? "");
    return `"${value.replace(/"/g, '""')}"`;
  }).join(",")).join("\r\n");
  const blob = new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function exportJournal() {
  const from = byId("filterFrom").value;
  const to = byId("filterTo").value;
  const query = byId("transactionSearch").value.trim().toLocaleLowerCase("id-ID");
  const entries = rangeEntries(from, to).filter((entry) =>
    !query || entry.memo.toLocaleLowerCase("id-ID").includes(query) || (entry.reference || "").toLocaleLowerCase("id-ID").includes(query)
  );
  const rows = [["Tanggal", "No. Bukti", "Keterangan", "Akun", "Debit (IDR)", "Kredit (IDR)"]];
  entries.forEach((entry) => entry.lines.forEach((line) => rows.push([
    entry.date, entry.reference, entry.memo, accountName(line.accountId), line.debit, line.credit
  ])));
  exportCsv("jurnal-umum.csv", rows);
  showToast("Jurnal umum berhasil diekspor sebagai CSV.");
}

function exportReport() {
  const from = byId("reportFrom").value;
  const to = byId("reportTo").value;
  const totals = activityTotals(rangeEntries(from, to));
  const rows = [["Laporan", "Akun", "Nilai (IDR)"]];
  if (state.report === "balance") {
    const activityToDate = activityTotals(rangeEntries("", to));
    const assets = state.accounts.filter((account) => account.type === "Aset");
    const liabilities = state.accounts.filter((account) => account.type === "Liabilitas");
    const equity = state.accounts.filter((account) => account.type === "Ekuitas");
    assets.forEach((account) => rows.push(["Posisi Keuangan - Aset", account.name, accountBalance(account, to)]));
    const totalAssets = assets.reduce((sum, account) => sum + accountBalance(account, to), 0);
    liabilities.forEach((account) => rows.push(["Posisi Keuangan - Liabilitas", account.name, accountBalance(account, to)]));
    const totalLiabilities = liabilities.reduce((sum, account) => sum + accountBalance(account, to), 0);
    equity.forEach((account) => rows.push(["Posisi Keuangan - Ekuitas", account.name, account.id === "drawings" ? -accountBalance(account, to) : accountBalance(account, to)]));
    const totalEquity = equity.reduce((sum, account) => sum + (account.id === "drawings" ? -accountBalance(account, to) : accountBalance(account, to)), 0) + activityToDate.income - activityToDate.expense;
    rows.push(["Posisi Keuangan - Ekuitas", "Laba / (rugi) berjalan", activityToDate.income - activityToDate.expense]);
    rows.push(["Posisi Keuangan", "Total Aset", totalAssets], ["Posisi Keuangan", "Total Liabilitas", totalLiabilities], ["Posisi Keuangan", "Total Ekuitas", totalEquity], ["Posisi Keuangan", "Selisih", totalAssets - totalLiabilities - totalEquity]);
  } else if (state.report === "equity") {
    const capital = accountById("capital");
    const drawings = accountById("drawings");
    const openingCapital = capital ? accountBalance(capital, from ? shiftDate(from, -1) : "0001-01-01") : 0;
    const { movement } = periodBalances(from, to);
    rows.push(["Perubahan Modal", "Modal Awal", openingCapital], ["Perubahan Modal", "Laba/Rugi Bersih", totals.income - totals.expense], ["Perubahan Modal", "Modal Akhir", openingCapital + (movement.get("capital") || 0) + totals.income - totals.expense - (movement.get(drawings?.id) || 0)]);
  } else {
    state.accounts.filter((account) => account.type === "Pendapatan").forEach((account) => {
      const { movement } = periodBalances(from, to);
      const value = movement.get(account.id) || 0;
      if (value) rows.push(["Laba Rugi - Pendapatan", account.name, value]);
    });
    state.accounts.filter((account) => account.type === "Beban").forEach((account) => {
      const { movement } = periodBalances(from, to);
      const value = movement.get(account.id) || 0;
      if (value) rows.push(["Laba Rugi - Beban", account.name, value]);
    });
    rows.push(["Laba Rugi", "Total Pendapatan", totals.income], ["Laba Rugi", "Total Beban", totals.expense], ["Laba Rugi", "Laba/Rugi Bersih", totals.income - totals.expense]);
  }
  exportCsv("laporan-keuangan.csv", rows);
  showToast("Laporan berhasil diekspor sebagai CSV.");
}

function addAccount() {
  const name = window.prompt("Nama akun baru:");
  if (!name || !name.trim()) return;
  const type = window.prompt("Tipe akun: Aset, Liabilitas, Ekuitas, Pendapatan, atau Beban", "Beban");
  const normalizedType = (type || "").trim();
  const normalBalances = { Aset: "Debit", Liabilitas: "Kredit", Ekuitas: "Kredit", Pendapatan: "Kredit", Beban: "Debit" };
  if (!normalBalances[normalizedType]) {
    showToast("Tipe akun tidak dikenali. Akun belum ditambahkan.");
    return;
  }
  const code = window.prompt("Kode akun:", `9-${String(state.accounts.length + 1).padStart(3, "0")}`);
  if (!code || !code.trim()) return;
  if (state.accounts.some((account) => account.code.toLocaleLowerCase("id-ID") === code.trim().toLocaleLowerCase("id-ID"))) {
    showToast("Kode akun sudah digunakan. Akun belum ditambahkan.");
    return;
  }
  state.accounts.push({
    id: `custom-${Date.now()}`, code: code.trim(), name: name.trim(), type: normalizedType,
    normal: normalBalances[normalizedType], active: true
  });
  saveState();
  renderAccounts();
  showToast("Akun berhasil ditambahkan.");
}

/* ==================== EVENT LISTENERS PER HALAMAN ==================== */
document.querySelectorAll("[data-action='new-transaction']").forEach((button) => {
  button.addEventListener("click", openTransactionModal);
});

byId("dashboardMonth")?.addEventListener("change", renderDashboard);

["filterFrom", "filterTo", "transactionSearch"].forEach((id) => {
  byId(id)?.addEventListener("input", renderJournal);
});

["reportFrom", "reportTo"].forEach((id) => {
  byId(id)?.addEventListener("change", renderReport);
});

document.querySelectorAll(".report-tab").forEach((tab) => {
  const isSelected = tab.dataset.report === state.report;
  tab.classList.toggle("active", isSelected);
  tab.setAttribute("aria-selected", String(isSelected));
  tab.addEventListener("click", () => {
    state.report = tab.dataset.report;
    saveState();
    document.querySelectorAll(".report-tab").forEach((item) => {
      const selected = item === tab;
      item.classList.toggle("active", selected);
      item.setAttribute("aria-selected", String(selected));
    });
    renderReport();
  });
});

byId("transactionForm")?.addEventListener("submit", saveTransaction);
byId("flowTabIn")?.addEventListener("click", () => {
  easyModalState.flow = "in";
  easyModalState.categoryId = "sales_in";
  applyFlowTheme();
});

byId("flowTabOut")?.addEventListener("click", () => {
  easyModalState.flow = "out";
  easyModalState.categoryId = "materials_out";
  applyFlowTheme();
});

byId("easyAmountDisplay")?.addEventListener("input", (event) => {
  const digitsOnly = event.target.value.replace(/[^0-9]/g, "");
  const num = Number(digitsOnly) || 0;
  easyModalState.amount = num;
  event.target.value = num > 0 ? new Intl.NumberFormat("id-ID").format(num) : "";
  updateEasyPreviewAndSubmit();
});

document.querySelectorAll(".quick-chip").forEach((chip) => {
  chip.addEventListener("click", () => {
    const addVal = Number(chip.dataset.add) || 0;
    setEasyAmount(easyModalState.amount + addVal);
  });
});

["whenToday", "whenYesterday", "whenPick"].forEach((id) => {
  byId(id)?.addEventListener("click", () => {
    setWhenMode(byId(id).dataset.when);
  });
});

byId("entryDate")?.addEventListener("change", updateEasyPreviewAndSubmit);

byId("closeTransactionModal")?.addEventListener("click", closeTransactionModal);
byId("cancelTransaction")?.addEventListener("click", closeTransactionModal);
byId("transactionModal")?.addEventListener("click", (event) => {
  if (event.target === byId("transactionModal")) closeTransactionModal();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && byId("transactionModal") && !byId("transactionModal").hidden) {
    closeTransactionModal();
  }
});

byId("mobileMenu")?.addEventListener("click", () => {
  const sidebar = byId("sidebar");
  const open = !sidebar.classList.contains("open");
  sidebar.classList.toggle("open", open);
  byId("mobileMenu").setAttribute("aria-expanded", String(open));
});

byId("helpButton")?.addEventListener("click", () => {
  showToast("Setiap jurnal harus seimbang: total debit sama dengan total kredit.");
});

byId("exportJournal")?.addEventListener("click", exportJournal);
byId("exportReport")?.addEventListener("click", exportReport);
byId("addAccountButton")?.addEventListener("click", addAccount);

byId("businessForm")?.addEventListener("submit", (event) => {
  event.preventDefault();
  state.businessName = byId("businessName").value.trim() || "Usaha Es Teh";
  state.startDate = byId("startDate")?.value || "2026-06-01";
  saveState();
  syncBusinessNameUI();
  renderReport();
  if (byId("settingsSaved")) byId("settingsSaved").textContent = "Perubahan tersimpan sementara.";
  showToast("Profil diperbarui untuk sesi prototipe ini.");
});

/* ==================== INISIALISASI HALAMAN ==================== */
syncBusinessNameUI();
renderDashboard();
renderJournal();
renderAccounts();
renderReport();