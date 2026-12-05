/**
 * Tender Care Schools — Main App Controller v5
 * - Accepts any amount including kobo (step="any") with commas
 * - Currency formatting helper (parseAmount, formatAmount)
 * - Auto-formats input fields on blur and typing
 */
const TenderCareApp = (() => {
  let currentTab = "dashboard";
  let _learnersPage = 1;
  let _learnersPageSize = 50;
  let _learnersFilterSig = "";

  function _svgAvatarDataUri(firstName, lastName, size = 80) {
    const fn = String(firstName || "").trim();
    const ln = String(lastName || "").trim();
    const initials = ((fn[0] || "") + (ln[0] || "")).toUpperCase() || "TC";
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='${size}' height='${size}' viewBox='0 0 ${size} ${size}'><defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0%' stop-color='#0f766e'/><stop offset='100%' stop-color='#14b8a6'/></linearGradient></defs><rect width='${size}' height='${size}' rx='${Math.round(size/2)}' fill='url(#g)'/><text x='50%' y='54%' dominant-baseline='middle' text-anchor='middle' fill='#ffffff' font-family='Inter,Arial,sans-serif' font-weight='800' font-size='${Math.round(size * 0.36)}'>${initials}</text></svg>`;
    return "data:image/svg+xml;utf8," + encodeURIComponent(svg);
  }

  function _buildAvatarHTML(student, size = 34) {
    const fn = String(student?.firstName || "").trim();
    const ln = String(student?.lastName || "").trim();
    const initials = _escape(((fn[0] || "") + (ln[0] || "")).toUpperCase() || "TC");
    const avatar = String(student?.avatar || "").trim();
    if (avatar && !avatar.includes("via.placeholder.com")) {
      const cls = size >= 64 ? "student-avatar-lg" : "student-avatar-sm";
      return `<img src="${_escape(avatar)}" class="${cls}" loading="lazy" decoding="async" alt="${initials}">`;
    }
    const fs = size >= 64 ? "20px" : "11px";
    return `<span class="student-avatar-initials" style="width:${size}px;height:${size}px;font-size:${fs}">${initials}</span>`;
  }

  function setLearnersPage(page) {
    _learnersPage = Math.max(1, Number(page) || 1);
    loadLearnersTab();
  }

  function setLearnersPageSize(size) {
    _learnersPageSize = Number(size) || 50;
    _learnersPage = 1;
    loadLearnersTab();
  }

  // ── Currency Helpers ──────────────────────────────────────────────────────
  // Parses a raw input like "150,000", "150,000.50", or 150000 into a clean float
  function parseAmount(val) {
    if (typeof val === "number") return val;
    if (!val) return 0;
    const cleaned = String(val).replace(/,/g, "").trim();
    const num = parseFloat(cleaned);
    return isNaN(num) ? 0 : num;
  }

  // Formats numbers with commas and optional kobo
  function formatAmount(val, includeKobo = false) {
    const num = parseAmount(val);
    if (includeKobo || num % 1 !== 0) {
      return num.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    }
    return num.toLocaleString();
  }

  // Live input formatter for text inputs representing currency
  function bindCurrencyInput(inputEl) {
    if (!inputEl) return;
    inputEl.addEventListener("input", (e) => {
      // Remove any non-digit and non-period characters
      const cursor = inputEl.selectionStart;
      let val = inputEl.value.replace(/[^0-9.]/g, "");
      
      // Ensure only one period
      const parts = val.split(".");
      if (parts.length > 2) val = parts[0] + "." + parts.slice(1).join("");

      // Format integer part with commas
      const integerPart = parts[0];
      const decimalPart = parts.length > 1 ? "." + parts[1].slice(0, 2) : "";
      
      if (integerPart) {
        const formattedInteger = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
        inputEl.value = formattedInteger + decimalPart;
      } else if (decimalPart) {
        inputEl.value = "0" + decimalPart;
      }
    });
  }

  function toggleSidebar() {
    const sidebar = document.getElementById("sidebar");
    const sidebarBackdrop = document.getElementById("sidebar-backdrop");
    if (sidebar) {
      const isOpen = sidebar.classList.toggle("open");
      if (sidebarBackdrop) sidebarBackdrop.classList.toggle("show", isOpen);
    }
  }

  function init() {
    const confirmEl = document.getElementById("modal-confirm");
    if (confirmEl) {
      confirmEl.classList.add("hidden");
      confirmEl.style.setProperty("display", "none", "important");
    }
    if (!sessionStorage.getItem("tendercare_admin_session")) {
      window.location.href = "admin/index.html";
      return;
    }
    const user = sessionStorage.getItem("tendercare_admin_username") || "Admin";
    const el = document.getElementById("current-user-name");
    if (el) el.textContent = user;

    document.querySelectorAll("[data-tab]").forEach(btn => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });

    document.querySelectorAll(".btn-logout").forEach(btn => {
      btn.addEventListener("click", () => {
        sessionStorage.clear();
        window.location.href = "admin/index.html";
      });
    });

    const sidebarToggle = document.getElementById("sidebar-toggle");
    if (sidebarToggle) {
      sidebarToggle.addEventListener("click", toggleSidebar);
    }
    // Close sidebar when a nav item is tapped on mobile
    document.querySelectorAll("#sidebar nav button").forEach(btn => {
      btn.addEventListener("click", () => {
        if (window.innerWidth <= 1024) {
          const _sb = document.getElementById("sidebar");
          const _bd = document.getElementById("sidebar-backdrop");
          if (_sb) _sb.classList.remove("open");
          if (_bd) _bd.classList.remove("show");
        }
      });
    });

    // Bind currency formatting to all amount input fields
    bindCurrencyInput(document.getElementById("enroll-term-fee"));
    bindCurrencyInput(document.getElementById("enroll-arrears"));
    bindCurrencyInput(document.getElementById("enroll-paid-so-far"));
    bindCurrencyInput(document.getElementById("pay-amount"));
    bindCurrencyInput(document.getElementById("exp-amount"));

    // Set default payment date on enrollment form to today
    const enrollPayDate = document.getElementById("enroll-payment-date");
    if (enrollPayDate) enrollPayDate.value = new Date().toISOString().split("T")[0];

    // Close mobile/tablet sidebar when clicking main content or outside
    const mainEl = document.getElementById("main");
    const sidebarEl = document.getElementById("sidebar");
    if (mainEl && sidebarEl) {
      mainEl.addEventListener("click", () => {
        if (window.innerWidth <= 1024 && sidebarEl.classList.contains("open")) {
          sidebarEl.classList.remove("open");
          const _bd2 = document.getElementById("sidebar-backdrop");
          if (_bd2) _bd2.classList.remove("show");
        }
      });
    }

    // Close open filter dropdowns when clicking outside
    document.addEventListener("click", (e) => {
      const dd = document.getElementById("exp-cat-dropdown");
      const panel = document.getElementById("exp-cat-panel");
      if (dd && panel && panel.style.display !== "none" && !dd.contains(e.target)) {
        panel.style.display = "none";
        const chev = document.getElementById("exp-cat-chevron");
        if (chev) chev.style.transform = "rotate(0deg)";
      }
    });

    // Dismiss modal properly via closeModal() when tapping backdrop or pressing Escape
    document.querySelectorAll(".modal-overlay").forEach(overlay => {
      overlay.addEventListener("click", (e) => {
        if (e.target === overlay && overlay.id !== "modal-confirm") {
          closeModal(overlay.id);
        }
      });
    });
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        const confirmEl = document.getElementById("modal-confirm");
        if (confirmEl && !confirmEl.classList.contains("hidden")) {
          confirmEl.classList.add("hidden");
          confirmEl.style.setProperty("display", "none", "important");
          return;
        }
        const openModals = Array.from(document.querySelectorAll(".modal-overlay:not(.hidden)"));
        if (openModals.length > 0) {
          const topModal = openModals[openModals.length - 1];
          closeModal(topModal.id);
        }
      }
    });

    // Apply saved institutional branding/config
    if (window.TenderCareDB && TenderCareDB.getConfig) {
      applyConfigToDom(TenderCareDB.getConfig());
    }

    // Initialize Active Live Clock Ticker
    _startLiveClock();

    switchTab("dashboard");
  }

  function _startLiveClock() {
    function tick() {
      const clockEl = document.getElementById("live-clock-time");
      if (!clockEl) return;
      const now = new Date();
      const dateStr = now.toLocaleDateString("en-GB", { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
      const timeStr = now.toLocaleTimeString("en-GB", { hour12: true });
      clockEl.textContent = `${dateStr} • ${timeStr}`;
    }
    tick();
    setInterval(tick, 1000);
  }

  function switchTab(tab) {
    currentTab = tab;
    // Ensure dropdown panels and open mobile/tablet drawers never stay covering the new tab
    const expPanel = document.getElementById("exp-cat-panel");
    if (expPanel) expPanel.style.display = "none";
    const sidebar = document.getElementById("sidebar");
    if (sidebar && window.innerWidth <= 1024) {
      sidebar.classList.remove("open");
      const bd = document.getElementById("sidebar-backdrop");
      if (bd) bd.classList.remove("show");
    }

    document.querySelectorAll(".tab-section").forEach(s => s.classList.add("hidden"));
    const section = document.getElementById(`view-${tab}`);
    if (section) section.classList.remove("hidden");

    document.querySelectorAll("[data-tab]").forEach(b => {
      b.classList.toggle("active", b.dataset.tab === tab);
    });

    if (tab === "dashboard") loadDashboard();
    else if (tab === "learners") loadLearnersTab();
    else if (tab === "class-hub") loadClassHub();
    else if (tab === "clearance") loadClearanceTab();
    else if (tab === "payments") loadPaymentsTab();
    else if (tab === "reports") loadReportsTab();
    else if (tab === "expenses") loadExpensesTab();
    else if (tab === "overview") loadOverviewTab();
    else if (tab === "stocks") loadStocksTab();
    else if (tab === "salary") loadSalaryTab();
    else if (tab === "tutorial") loadTutorialTab();
    else if (tab === "settings") loadSettingsTab();

    // Update page title in header & scroll back to top
    window.scrollTo({ top: 0, behavior: "instant" });
    const titles = {
      dashboard: "Dashboard", overview: "Income & Expenditure", learners: "All Learners",
      "class-hub": "Class Hub", clearance: "Clearance", payments: "Payments",
      expenses: "Expenses", stocks: "Stock Inventory", reports: "Reports", salary: "Staff & Salary", tutorial: "Tutorial & Stakeholders", settings: "System Settings"
    };
    const titleEl = document.getElementById("page-title");
    if (titleEl && titles[tab]) titleEl.textContent = titles[tab];
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function refreshCurrentTab() {
    switchTab(currentTab);
  }

  // ── DASHBOARD ─────────────────────────────────────────────────────────────
  function loadDashboard() {
    const students   = TenderCareDB.getStudents();
    const payments   = TenderCareDB.getPayments();
    const expenses   = TenderCareDB.getExpenses();
    const config     = TenderCareDB.getConfig();
    const totalRev   = payments.reduce((s, p) => s + Number(p.amount), 0);
    const totalExp   = expenses.reduce((s, e) => s + Number(e.amount), 0);
    const netProfit  = totalRev - totalExp;

    let totalArrearsPending = 0;
    let totalTermFeePending = 0;
    const pendingList = [];
    students.forEach(s => {
      const b = TenderCareDB.getStudentBalance(s.id);
      if (b) {
        totalArrearsPending += b.arrearsBalance;
        totalTermFeePending += b.termFeeBalance;
        if (b.totalOutstanding > 0) {
          pendingList.push(b);
        }
      }
    });

    const fin = TenderCareDB.getFinancialSummary();

    _setText("dash-total-students",          students.length);
    _setText("dash-total-revenue",           "₦" + formatAmount(fin.totalRevenue, true));
    _setText("dash-total-term-fees-paid",    "₦" + formatAmount(fin.totalTermFeesPaid, true));
    _setText("dash-total-arrears-recovered", "₦" + formatAmount(fin.totalArrearsRecovered, true));
    _setText("dash-total-other-fees-paid",   "₦" + formatAmount(fin.totalOtherFeesPaid, true));
    const tutSummary = TenderCareDB.getTutorialSummary ? TenderCareDB.getTutorialSummary() : { totalStakeholdersRevenue: 0 };
    _setText("dash-stakeholders-revenue",   "₦" + formatAmount(tutSummary.totalStakeholdersRevenue, true));
    _setText("dash-total-expenses",          "₦" + formatAmount(fin.totalExpenses, true));
    _setText("dash-net-profit",              "₦" + formatAmount(fin.netProfit, true));
    _setText("dash-session",                 config.currentSession + " — " + config.currentTerm);
    _setText("dash-total-arrears-sum",       "₦" + formatAmount(totalArrearsPending, true));
    _setText("dash-total-term-sum",          "₦" + formatAmount(totalTermFeePending, true));

    // Section counts
    const sections = window.SCHOOL_SECTIONS || {};
    for (const [key, sec] of Object.entries(sections)) {
      const count = students.filter(s => s.section === key).length;
      _setText(`dash-count-${key}`, count);
    }

    // Recent payments
    const recentContainer = document.getElementById("dash-recent-payments");
    if (recentContainer) {
      const recent = payments.slice(0, 6);
      recentContainer.innerHTML = recent.length ? recent.map(p => `
        <div class="recent-pay-item">
          <div class="rp-icon"><i class="fas fa-receipt"></i></div>
          <div class="rp-info">
            <div class="rp-name">${_escape(p.studentName)}</div>
            <div class="rp-meta">${_escape(p.categoryName)} · ${_escape(p.studentClass)}</div>
          </div>
          <div class="rp-amount" style="color:green;font-weight:700">+₦${formatAmount(p.amount, true)}</div>
        </div>`).join("") : `<div class="empty-state"><i class="fas fa-inbox"></i><p>No payments recorded yet. System is fresh.</p></div>`;
    }

    // Outstanding fees tracker
    const arrearsContainer = document.getElementById("dash-arrears-list");
    if (arrearsContainer) {

      arrearsContainer.innerHTML = pendingList.length ? pendingList.slice(0, 6).map(b => `
        <div class="recent-pay-item">
          <div class="rp-icon" style="background:#fff3cd"><i class="fas fa-exclamation-triangle" style="color:#856404"></i></div>
          <div class="rp-info">
            <div class="rp-name">${_escape(b.name)} (${_escape(b.class)})</div>
            <div class="rp-meta">Arrears: ₦${formatAmount(b.arrearsBalance, true)} | Term Rem: ₦${formatAmount(b.termFeeBalance, true)}</div>
          </div>
          <div class="rp-amount" style="color:#b91c1c;font-weight:700">₦${formatAmount(b.totalOutstanding, true)}</div>
        </div>`).join("") : `<div class="empty-state" style="color:green"><i class="fas fa-check-circle"></i><p>Zero outstanding balance across all learners!</p></div>`;
    }
    checkStockAlerts();
  }

  // ── LEARNERS TAB ─────────────────────────────────────────────────────────
  function loadLearnersTab() {
    const sectionFilter  = document.getElementById("learner-section-filter")?.value || "All";
    const classFilter    = document.getElementById("learner-class-filter")?.value   || "All";
    const searchInput    = document.getElementById("learner-search")?.value.toLowerCase() || "";

    _populateSectionFilter("learner-section-filter", "All Sections");
    _populateClassFilter("learner-class-filter", sectionFilter, "All Classes");

    const filter = {
      ...(sectionFilter !== "All" ? { section: sectionFilter } : {}),
      ...(classFilter   !== "All" ? { class: classFilter }     : {})
    };
    let students = TenderCareDB.getStudents(filter);
    if (searchInput) {
      students = students.filter(s =>
        `${s.firstName} ${s.lastName} ${s.regNo} ${s.currentClass}`.toLowerCase().includes(searchInput)
      );
    }

    const filterSig = `${sectionFilter}|${classFilter}|${searchInput}`;
    if (filterSig !== _learnersFilterSig) {
      _learnersFilterSig = filterSig;
      _learnersPage = 1;
    }

    const totalCount = students.length;
    const pageSize = _learnersPageSize > 0 ? _learnersPageSize : Math.max(totalCount, 1);
    const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
    if (_learnersPage > totalPages) _learnersPage = totalPages;
    const startIdx = (_learnersPage - 1) * pageSize;
    const visibleStudents = _learnersPageSize === 0 ? students : students.slice(startIdx, startIdx + pageSize);

    const tbody = document.getElementById("learners-table-body");
    if (!tbody) return;
    tbody.innerHTML = visibleStudents.length ? visibleStudents.map(s => {
      const bal = TenderCareDB.getStudentBalance(s.id);
      const isFullyPaid = bal.totalOutstanding === 0;
      const safeId = _escape(s.id);
      return `<tr>
        <td><div style="display:flex;align-items:center;gap:8px">${_buildAvatarHTML(s, 32)} <span>${_escape(s.regNo)}</span></div></td>
        <td><b>${_escape(s.firstName)} ${_escape(s.lastName)}</b></td>
        <td><span class="class-badge" style="background:#ccfbf1;color:#0f766e;font-weight:600;padding:2px 8px;border-radius:12px;font-size:11px">${_escape(s.currentClass)}</span></td>
        <td>${_escape((window.getSectionByClass?.(s.currentClass)?.name) || "—")}</td>
        <td style="font-weight:600">₦${formatAmount(s.termFee || 0, true)}</td>
        <td style="color:#047857;font-weight:700">
          ₦${formatAmount(bal.termFeePaid || 0, true)}
          ${isFullyPaid ? ' <span style="font-size:10px;background:#dcfce7;color:#15803d;padding:1px 6px;border-radius:8px">Paid</span>' : ''}
        </td>
        <td style="${bal.arrearsBalance > 0 ? 'color:#b45309;font-weight:700' : 'color:green'}">
          ${bal.arrearsBalance > 0 ? "₦" + formatAmount(bal.arrearsBalance, true) : "✓ ₦0.00"}
        </td>
        <td style="${bal.termFeeBalance > 0 ? 'color:#b91c1c;font-weight:700' : 'color:green'}">
          ${bal.termFeeBalance > 0 ? "₦" + formatAmount(bal.termFeeBalance, true) : "✓ ₦0.00"}
        </td>
        <td style="${bal.totalOutstanding > 0 ? 'color:#6d28d9;font-weight:800' : 'color:green'}">
          ${bal.totalOutstanding > 0 ? "₦" + formatAmount(bal.totalOutstanding, true) : "<span class='badge badge-active'>✓ Fully Paid</span>"}
        </td>
        <td>
          <button class="btn-icon" onclick="TenderCareApp.openStudentProfile('${safeId}')" title="View Profile"><i class="fas fa-user"></i></button>
          <button class="btn-icon" style="color:#0f766e" onclick="TenderCareApp.printSingleStudentBill('${safeId}')" title="Print Next Term Fee Bill"><i class="fas fa-file-invoice"></i></button>
          <button class="btn-icon" style="color:#d97706" onclick="TenderCareApp.openEditStudentModal('${safeId}')" title="Edit Profile"><i class="fas fa-edit"></i></button>
          <button class="btn-icon" onclick="TenderCareApp.openRecordPayment('${safeId}')" title="Record Payment"><i class="fas fa-plus-circle"></i></button>
          <button class="btn-icon btn-danger" onclick="TenderCareApp.confirmDeleteStudent('${safeId}')" title="Archive"><i class="fas fa-archive"></i></button>
        </td>
      </tr>`;
    }).join("") : `<tr><td colspan="10" class="empty-cell">No learners enrolled yet. Click "Enroll Learner" above to add your first student record!</td></tr>`;

    _setText("learner-count", totalCount + " learner(s)");
    const pagerEl = document.getElementById("learners-pagination");
    if (pagerEl) {
      if (totalCount === 0) {
        pagerEl.innerHTML = "";
      } else {
        const shownFrom = _learnersPageSize === 0 ? 1 : startIdx + 1;
        const shownTo = _learnersPageSize === 0 ? totalCount : Math.min(totalCount, startIdx + visibleStudents.length);
        pagerEl.innerHTML = `
          <div style="font-size:12px;color:#64748b">Showing <b>${shownFrom}–${shownTo}</b> of <b>${totalCount}</b> learners</div>
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
            <select class="form-control" style="padding:4px 8px;font-size:12px;width:auto" onchange="TenderCareApp.setLearnersPageSize(this.value)" title="Rows per page">
              <option value="50" ${_learnersPageSize === 50 ? 'selected' : ''}>50 / page</option>
              <option value="100" ${_learnersPageSize === 100 ? 'selected' : ''}>100 / page</option>
              <option value="0" ${_learnersPageSize === 0 ? 'selected' : ''}>Show All (${totalCount})</option>
            </select>
            ${_learnersPageSize > 0 && totalPages > 1 ? `
              <button class="btn-secondary btn-sm" ${_learnersPage <= 1 ? 'disabled' : ''} onclick="TenderCareApp.setLearnersPage(${_learnersPage - 1})"><i class="fas fa-chevron-left"></i> Prev</button>
              <span style="font-size:12px;font-weight:700;color:#0f766e;padding:0 6px">Page ${_learnersPage} / ${totalPages}</span>
              <button class="btn-secondary btn-sm" ${_learnersPage >= totalPages ? 'disabled' : ''} onclick="TenderCareApp.setLearnersPage(${_learnersPage + 1})">Next <i class="fas fa-chevron-right"></i></button>
            ` : ''}
          </div>`;
      }
    }
  }

  // ── CLASS HUB ────────────────────────────────────────────────────
  function loadClassHub() {
    const sectionFilter = document.getElementById("class-hub-section-filter")?.value || "All";
    const sections = window.SCHOOL_SECTIONS || {};
    const container = document.getElementById("class-hub-grid");
    if (!container) return;

    container.innerHTML = "";
    for (const [secKey, sec] of Object.entries(sections)) {
      if (sectionFilter !== "All" && sectionFilter !== secKey) continue;

      const secHeader = document.createElement("div");
      secHeader.className = "section-header";
      secHeader.innerHTML = `<h3><i class="${sec.icon}"></i> ${sec.name}</h3>`;
      container.appendChild(secHeader);

      const grid = document.createElement("div");
      grid.className = "class-cards-grid";

      sec.classes.forEach(cls => {
        const students = TenderCareDB.getStudents({ class: cls });
        const payments = TenderCareDB.getPayments({ class: cls });
        const collected = payments.reduce((s, p) => s + Number(p.amount), 0);
        let classPending = 0;
        students.forEach(s => {
          const b = TenderCareDB.getStudentBalance(s.id);
          if (b) classPending += b.totalOutstanding;
        });

        const card = document.createElement("div");
        card.className = "class-card";
        card.innerHTML = `
          <div class="class-card-header">
            <div class="class-name">${cls}</div>
            <span class="class-badge">${students.length} Learners</span>
          </div>
          <div class="class-card-stats">
            <div class="stat-item">
              <i class="fas fa-money-bill-wave" style="color:green"></i>
              <span>₦${formatAmount(collected)}</span>
            </div>
            <div class="stat-item">
              <i class="fas fa-clock" style="color:#b91c1c"></i>
              <span>₦${formatAmount(classPending)} pending</span>
            </div>
          </div>
          <div style="display:flex;gap:6px;margin-top:6px">
            <button class="btn-primary btn-sm" style="flex:1;font-size:11.5px" onclick="TenderCareApp.openClassDetail('${cls}')">
              <i class="fas fa-eye"></i> View Records
            </button>
            <button class="btn-secondary btn-sm" style="background:#f1f5f9;color:#0f766e;border-color:#cbd5e1;padding:4px 10px;font-size:11.5px" onclick="TenderCareReports.printClassRecords('${cls}')" title="Print ${cls} Records Sheet">
              <i class="fas fa-print"></i> Print
            </button>
          </div>`;
        grid.appendChild(card);
      });
      container.appendChild(grid);
    }
  }

  function openClassDetail(className) {
    TenderCareApp.currentDetailClass = className;
    const students  = TenderCareDB.getStudents({ class: className });
    const payments  = TenderCareDB.getPayments({ class: className });
    const collected = payments.reduce((s, p) => s + Number(p.amount), 0);
    const section   = window.getSectionByClass?.(className);

    const modal = document.getElementById("modal-class-detail");
    if (!modal) return;

    document.getElementById("class-detail-title").textContent = `${className} — Class Records`;
    document.getElementById("class-detail-section").textContent = section?.name || "";
    document.getElementById("class-detail-count").textContent = students.length;
    document.getElementById("class-detail-revenue").textContent = "₦" + formatAmount(collected, true);

    const tbody = document.getElementById("class-detail-students-body");
    tbody.innerHTML = students.length ? students.map(s => {
      const bal = TenderCareDB.getStudentBalance(s.id);
      return `<tr>
        <td>${s.regNo}</td>
        <td><b>${s.firstName} ${s.lastName}</b></td>
        <td>₦${formatAmount(s.termFee || 0, true)}</td>
        <td style="color:green;font-weight:600">₦${formatAmount(bal.totalPaidAll, true)}</td>
        <td style="${bal.arrearsBalance > 0 ? 'color:#b45309;font-weight:700' : 'color:green'}">
          ₦${formatAmount(bal.arrearsBalance, true)}
        </td>
        <td style="${bal.termFeeBalance > 0 ? 'color:#b91c1c;font-weight:700' : 'color:green'}">
          ₦${formatAmount(bal.termFeeBalance, true)}
        </td>
        <td style="${bal.totalOutstanding > 0 ? 'color:#6d28d9;font-weight:800' : 'color:green'}">
          ₦${formatAmount(bal.totalOutstanding, true)}
        </td>
        <td>
          <button class="btn-icon" onclick="TenderCareApp.openStudentProfile('${s.id}');closeModal('modal-class-detail')">
            <i class="fas fa-user"></i>
          </button>
          <button class="btn-icon" onclick="TenderCareApp.openRecordPayment('${s.id}');closeModal('modal-class-detail')">
            <i class="fas fa-plus-circle"></i>
          </button>
        </td>
      </tr>`;
    }).join("") : `<tr><td colspan="8" class="empty-cell">No learners enrolled in this class yet</td></tr>`;

    openModal("modal-class-detail");
  }

  // ── CLEARANCE TAB (EXAMINATION PASSES) ────────────────────────────────────
  function onClearanceSectionChange() {
    const secVal = document.getElementById("clearance-section-filter")?.value || "All";
    _populateClassFilter("clearance-class-filter", secVal, "All Classes");
    const classSel = document.getElementById("clearance-class-filter");
    if (classSel) classSel.value = "All";
    loadClearanceTab();
  }

  function loadClearanceTab() {
    const secFilterEl    = document.getElementById("clearance-section-filter");
    const classFilterEl  = document.getElementById("clearance-class-filter");
    const statusFilterEl = document.getElementById("clearance-status-filter");
    const searchInputEl  = document.getElementById("clearance-search");

    const sectionFilter = secFilterEl?.value || "All";
    const classFilter   = classFilterEl?.value || "All";
    const statusFilter  = statusFilterEl?.value || "all";
    const searchInput   = (searchInputEl?.value || "").toLowerCase().trim();

    _populateSectionFilter("clearance-section-filter", "All Sections");
    _populateClassFilter("clearance-class-filter", sectionFilter, "All Classes");

    const allStudents = (window.TenderCareDB ? window.TenderCareDB.getStudents() : TenderCareDB.getStudents()) || [];

    // Calculate balances for all students safely with zero null risk
    let totalClearedCount = 0;
    let totalPendingCount = 0;
    const studentDataList = allStudents.map(s => {
      const bal = (window.TenderCareDB ? window.TenderCareDB.getStudentBalance(s.id) : TenderCareDB.getStudentBalance(s.id)) || {
        termFeeExpected: 0,
        termFeePaid: 0,
        termFeeBalance: 0,
        arrearsBalance: 0,
        totalOutstanding: 0,
        totalPaidAll: 0
      };
      const isCleared = (bal.totalOutstanding <= 0);
      if (isCleared) totalClearedCount++;
      else totalPendingCount++;
      return { student: s, balance: bal, isCleared };
    });

    // Update Clearance KPI Stats
    const totalCount = allStudents.length;
    const rate = totalCount > 0 ? Math.round((totalClearedCount / totalCount) * 100) : 0;
    _setText("clearance-stat-total", totalCount);
    _setText("clearance-stat-cleared", totalClearedCount);
    _setText("clearance-stat-pending", totalPendingCount);
    _setText("clearance-stat-rate", `${rate}%`);

    // Apply Filters
    let filtered = studentDataList;

    if (sectionFilter !== "All") {
      filtered = filtered.filter(item => {
        const sec = (window.getSectionByClass && window.getSectionByClass(item.student.currentClass)) || null;
        const studentSecId = item.student.section || sec?.id || "";
        const studentSecName = sec?.name || "";
        return studentSecId === sectionFilter || studentSecName === sectionFilter;
      });
    }

    if (classFilter !== "All") {
      filtered = filtered.filter(item => item.student.currentClass === classFilter);
    }

    if (statusFilter === "cleared") {
      filtered = filtered.filter(item => item.isCleared);
    } else if (statusFilter === "pending") {
      filtered = filtered.filter(item => !item.isCleared);
    }

    if (searchInput) {
      filtered = filtered.filter(item => {
        const str = `${item.student.firstName} ${item.student.lastName} ${item.student.regNo} ${item.student.currentClass}`.toLowerCase();
        return str.includes(searchInput);
      });
    }

    _setText("clearance-count-label", `Showing ${filtered.length} of ${totalCount} learner(s)`);

    const tbody = document.getElementById("clearance-table-body");
    if (!tbody) return;

    if (!filtered.length) {
      tbody.innerHTML = `<tr><td colspan="10" class="empty-cell" style="padding:28px">
        <i class="fas fa-id-card" style="font-size:28px;color:#cbd5e1;display:block;margin-bottom:8px"></i>
        No learners found matching the selected filter criteria.
        ${statusFilter !== 'all' ? '<br><button type="button" class="btn-sm btn-secondary" style="margin-top:8px" onclick="document.getElementById(\'clearance-status-filter\').value=\'all\';TenderCareApp.loadClearanceTab()"><i class="fas fa-users"></i> View All Learners</button>' : ''}
      </td></tr>`;
      updateClearanceSelectionCount();
      return;
    }

    tbody.innerHTML = filtered.map(item => {
      const s = item.student;
      const bal = item.balance;
      const isCleared = item.isCleared;
      const secName = (window.getSectionByClass?.(s.currentClass)?.name) || "—";
      const safeId = _escape(s.id);

      return `<tr>
        <td style="text-align:center">
          <input type="checkbox" class="clearance-chk" value="${safeId}" data-cleared="${isCleared ? '1' : '0'}" ${isCleared ? 'checked' : ''} onchange="TenderCareApp.updateClearanceSelectionCount()" style="cursor:pointer;width:16px;height:16px">
        </td>
        <td>
          <div style="display:flex;align-items:center;gap:8px">
            ${_buildAvatarHTML(s, 32)}
            <span style="font-family:monospace;font-weight:700;font-size:12px">${_escape(s.regNo || '—')}</span>
          </div>
        </td>
        <td>
          <a href="javascript:void(0)" onclick="TenderCareApp.openStudentProfile('${safeId}')" style="font-weight:700;color:#0f172a;text-decoration:none">
            ${_escape(s.firstName)} ${_escape(s.lastName)}
          </a>
        </td>
        <td><span class="class-badge" style="background:#ccfbf1;color:#0f766e;font-weight:700">${_escape(s.currentClass)}</span></td>
        <td><span style="font-size:12px;color:#64748b">${_escape(secName)}</span></td>
        <td style="font-weight:600">₦${formatAmount(s.termFee || 0, true)}</td>
        <td style="font-weight:700;color:#059669">₦${formatAmount(bal.termFeePaid || 0, true)}</td>
        <td style="font-weight:700;color:${isCleared ? 'green' : '#b91c1c'}">
          ${isCleared ? '✓ ₦0.00' : '₦' + formatAmount(bal.totalOutstanding, true)}
        </td>
        <td>
          ${isCleared
            ? `<span class="badge" style="background:#dcfce7;color:#15803d;font-weight:700;padding:4px 8px;border-radius:12px;font-size:11px;display:inline-flex;align-items:center;gap:4px">
                <i class="fas fa-check-circle"></i> 100% Cleared
               </span>`
            : `<span class="badge" style="background:#fee2e2;color:#b91c1c;font-weight:700;padding:4px 8px;border-radius:12px;font-size:11px;display:inline-flex;align-items:center;gap:4px">
                <i class="fas fa-exclamation-triangle"></i> ₦${formatAmount(bal.totalOutstanding, true)} Pending
               </span>`
          }
        </td>
        <td>
          <div style="display:flex;gap:4px;align-items:center;flex-wrap:wrap">
            <button type="button" class="btn-sm btn-primary" style="padding:4px 9px;font-size:11px;font-weight:700;display:inline-flex;align-items:center;gap:4px" onclick="TenderCareApp.printSingleClearancePass('${s.id}')" title="Print Examination Pass">
              <i class="fas fa-print"></i> Pass
            </button>
            ${!isCleared
              ? `<button type="button" class="btn-sm btn-secondary" style="padding:4px 8px;font-size:11px;background:#fff5f5;color:#dc2626;border-color:#fecaca;font-weight:700;display:inline-flex;align-items:center;gap:3px" onclick="TenderCareApp.printSingleFeeReminder('${s.id}')" title="Print 1-Week Ultimatum Reminder Slip">
                  <i class="fas fa-bell"></i> Reminder
                 </button>
                 <button type="button" class="btn-sm btn-secondary" style="padding:4px 8px;font-size:11px" onclick="TenderCareApp.openRecordPayment('${s.id}')" title="Record Payment">
                  <i class="fas fa-plus"></i> Pay
                 </button>`
              : ''
            }
          </div>
        </td>
      </tr>`;
    }).join("");

    updateClearanceSelectionCount();
  }

  function updateClearanceSelectionCount() {
    const checked = document.querySelectorAll(".clearance-chk:checked");
    const count = checked ? checked.length : 0;
    const badge = document.getElementById("clearance-selected-badge");
    if (badge) badge.textContent = `${count} selected`;

    const allChks = document.querySelectorAll(".clearance-chk");
    const master = document.getElementById("clearance-master-chk");
    if (master && allChks.length > 0) {
      master.checked = count === allChks.length;
      master.indeterminate = count > 0 && count < allChks.length;
    }
  }

  function toggleSelectAllClearance(checked) {
    document.querySelectorAll(".clearance-chk").forEach(chk => {
      chk.checked = !!checked;
    });
    updateClearanceSelectionCount();
  }

  function selectClearedOnly() {
    document.querySelectorAll(".clearance-chk").forEach(chk => {
      chk.checked = chk.getAttribute("data-cleared") === "1";
    });
    updateClearanceSelectionCount();
  }

  function selectPendingOnly() {
    document.querySelectorAll(".clearance-chk").forEach(chk => {
      chk.checked = chk.getAttribute("data-cleared") === "0";
    });
    updateClearanceSelectionCount();
  }

  function printSelectedClearancePasses() {
    const checkedBoxes = document.querySelectorAll(".clearance-chk:checked");
    let selectedIds = Array.from(checkedBoxes).map(chk => chk.value);

    // If nothing explicitly checked, check if there are cleared students shown in current table
    if (!selectedIds.length) {
      const clearedChks = document.querySelectorAll('.clearance-chk[data-cleared="1"]');
      if (clearedChks.length > 0) {
        selectedIds = Array.from(clearedChks).map(chk => chk.value);
        clearedChks.forEach(c => { c.checked = true; });
        updateClearanceSelectionCount();
      }
    }

    // If still no students checked, ask whether to select all shown
    if (!selectedIds.length) {
      const allChks = document.querySelectorAll(".clearance-chk");
      if (allChks.length > 0) {
          // Auto-select all shown learners when none checked
          selectedIds = Array.from(allChks).map(chk => chk.value);
          allChks.forEach(c => { c.checked = true; });
          updateClearanceSelectionCount();
          showToast(`Auto-selected all ${selectedIds.length} learners shown.`, 'success', 2000);
      } else {
        return showAlert("No learners available in the list to print examination passes. Try changing your filters.");
      }
    }

    const students = selectedIds
      .map(id => TenderCareDB.getStudentById(id))
      .filter(Boolean);

    if (!students.length) {
      return showAlert("No valid learner records found for printing.");
    }

    const forceSeparateClassSheets = document.getElementById("clearance-paper-saver")?.checked === false;

    TenderCareReports.printExamClearancePasses(students, { forceSeparateClassSheets });
  }

  function printSingleClearancePass(studentId) {
    const student = TenderCareDB.getStudentById(studentId);
    if (!student) return showAlert("Student record not found.");
    const bal = TenderCareDB.getStudentBalance(studentId);
    if (bal && bal.totalOutstanding > 0) {
      showToast(`⚠️ Note: ${student.firstName} has ₦${formatAmount(bal.totalOutstanding, true)} outstanding — clearance issued by admin.`, 'warning', 4000);
    }
    TenderCareReports.printExamClearancePasses([student], { forceSeparateClassSheets: false });
  }

  function printSelectedFeeReminders() {
    const checkedBoxes = document.querySelectorAll(".clearance-chk:checked");
    let selectedIds = Array.from(checkedBoxes).map(chk => chk.value);

    // If nothing checked, check if there are pending debtors visible in the current table view
    if (!selectedIds.length) {
      const pendingChks = document.querySelectorAll('.clearance-chk[data-cleared="0"]');
      if (pendingChks.length > 0) {
        selectedIds = Array.from(pendingChks).map(chk => chk.value);
        pendingChks.forEach(c => { c.checked = true; });
        updateClearanceSelectionCount();
      }
    }

    // If still none, check all debtors in the whole school database
    if (!selectedIds.length) {
      const allStudents = TenderCareDB.getStudents() || [];
      const debtors = allStudents.filter(s => {
        const bal = TenderCareDB.getStudentBalance(s.id);
        return bal && bal.totalOutstanding > 0;
      });
      if (debtors.length > 0) {
          // Auto-select all debtors when none checked
          selectedIds = debtors.map(s => s.id);
          showToast(`Auto-selected all ${debtors.length} learner(s) with outstanding balance.`, 'success', 2000);
      } else {
        return showAlert("There are currently no learners with an outstanding balance. Everyone is 100% cleared!");
      }
    }

    const students = selectedIds
      .map(id => TenderCareDB.getStudentById(id))
      .filter(Boolean);

    if (!students.length) {
      return showAlert("No valid learner records found for reminder printing.");
    }

    // Filter to learners with an actual outstanding balance
    const debtorsToPrint = students.filter(s => {
      const bal = TenderCareDB.getStudentBalance(s.id);
      return bal && bal.totalOutstanding > 0;
    });

    if (!debtorsToPrint.length) {
      return showAlert("All selected learners are fully cleared! There are no outstanding balances to send reminders for.");
    }

    const forceSeparateClassSheets = document.getElementById("clearance-paper-saver")?.checked === false;

    TenderCareReports.printFeeReminders(debtorsToPrint, { forceSeparateClassSheets });
  }

  function printSingleFeeReminder(studentId) {
    const student = TenderCareDB.getStudentById(studentId);
    if (!student) return showAlert("Student record not found.");
    const bal = TenderCareDB.getStudentBalance(studentId);
    if (bal && bal.totalOutstanding <= 0) {
      return showAlert(`${student.firstName} ${student.lastName} has no outstanding balance. Their fees are 100% cleared!`);
    }
    TenderCareReports.printFeeReminders([student], { forceSeparateClassSheets: false });
  }

  // ── PAYMENTS TAB ──────────────────────────────────────────────────────────
  function loadPaymentsTab() {
    const sectionFilter  = document.getElementById("pay-section-filter")?.value  || "All";
    const classFilter    = document.getElementById("pay-class-filter")?.value    || "All";
    const categoryFilter = document.getElementById("pay-category-filter")?.value || "All";
    const timeframeFilter= document.getElementById("pay-timeframe-export")?.value || "all";
    const searchInput    = document.getElementById("pay-search")?.value.toLowerCase().trim() || "";

    _populateSectionFilter("pay-section-filter", "All Sections");
    _populateClassFilter("pay-class-filter", sectionFilter, "All Classes");
    _populateCategoryFilter("pay-category-filter", "All Categories");

    const { startDate, endDate } = TenderCareReports.getDateRange(timeframeFilter);
    const filter = {
      ...(startDate ? { startDate, endDate } : {}),
      ...(sectionFilter  !== "All" ? { section: sectionFilter }   : {}),
      ...(classFilter    !== "All" ? { class: classFilter }       : {}),
      ...(categoryFilter !== "All" ? { category: categoryFilter } : {})
    };

    let payments = TenderCareDB.getPayments(filter);
    if (searchInput) {
      payments = payments.filter(p =>
        `${p.studentName} ${p.receiptNo} ${p.categoryName} ${p.description || ''}`.toLowerCase().includes(searchInput)
      );
    }

    const isSpecificCat = categoryFilter !== "All";
    const getCatAmount = (p, catId) => {
      const targetCat = (TenderCareDB.getFeeCategories() || []).find(c => c.id === catId) || { id: catId, name: catId };
      if (Array.isArray(p.items) && p.items.length > 0) {
        return p.items.filter(it => it.category === catId || (TenderCareDB.matchPaymentCategory && TenderCareDB.matchPaymentCategory(it, targetCat)))
                      .reduce((s, it) => s + (Number(it.amount) || 0), 0);
      }
      return (p.category === catId || (TenderCareDB.matchPaymentCategory && TenderCareDB.matchPaymentCategory(p, targetCat)))
        ? (Number(p.amount) || 0) : 0;
    };

    let total = 0;
    let totalTermPaid = 0;
    let totalArrRec = 0;
    let totalOtherPaid = 0;

    if (isSpecificCat) {
      total = payments.reduce((s, p) => s + getCatAmount(p, categoryFilter), 0);
      const catObj = (TenderCareDB.getFeeCategories() || []).find(c => c.id === categoryFilter);
      const catName = catObj ? catObj.name : categoryFilter;
      _setText("pay-total-shown", `${catName} Total: ₦${formatAmount(total, true)} (${payments.length} receipt${payments.length === 1 ? '' : 's'})`);
    } else {
      total = payments.reduce((s, p) => s + (Number(p.amount) || 0), 0);
      payments.forEach(p => {
        const b = TenderCareDB.getPaymentBreakdown(p);
        totalTermPaid += b.termFeePaid;
        totalArrRec   += b.arrearsRecovered;
        totalOtherPaid += b.otherFeesPaid;
      });
      _setText("pay-total-shown", `Total: ₦${formatAmount(total, true)} (${payments.length} receipts) · Term Fees: ₦${formatAmount(totalTermPaid, true)} · Arrears Recovered: ₦${formatAmount(totalArrRec, true)} · Other Fees: ₦${formatAmount(totalOtherPaid, true)}`);
    }

    const tbody = document.getElementById("payments-table-body");
    if (!tbody) return;
    tbody.innerHTML = payments.length ? payments.map(p => {
      const b = TenderCareDB.getPaymentBreakdown(p);
      let catDisplay = p.categoryName;
      let descDisplay = p.description;
      let amtDisplay = p.amount;

      if (isSpecificCat) {
        amtDisplay = getCatAmount(p, categoryFilter);
        const targetCatObj = (TenderCareDB.getFeeCategories() || []).find(c => c.id === categoryFilter) || { id: categoryFilter, name: categoryFilter };
        const matchingItem = Array.isArray(p.items) ? p.items.find(it => it.category === categoryFilter || (TenderCareDB.matchPaymentCategory && TenderCareDB.matchPaymentCategory(it, targetCatObj))) : null;
        if (matchingItem) {
          catDisplay = matchingItem.categoryName || catDisplay;
          descDisplay = matchingItem.description || descDisplay;
        }
      }

      const safeId = _escape(p.id);
      return `<tr>
        <td><b>${_escape(p.receiptNo)}</b></td>
        <td>${_escape(p.date)}</td>
        <td>${_escape(p.studentName)}</td>
        <td>${_escape(p.studentClass)}</td>
        <td>
          <div style="font-weight:700;color:#0f172a">${_escape(catDisplay)}</div>
          ${descDisplay ? `<div style="font-size:11.5px;color:#475569;margin-top:2px"><i class="fas fa-tag" style="font-size:9.5px;color:var(--sky)"></i> ${_escape(descDisplay)}</div>` : ''}
          ${Array.isArray(p.items) && p.items.length > 1 ? `<span class="badge" style="background:#ccfbf1;color:#0f766e;font-size:10px;padding:2px 7px;border-radius:10px;margin-top:3px;display:inline-block"><i class="fas fa-receipt"></i> ${p.items.length} items on receipt</span>` : ''}
          ${!isSpecificCat && b.otherFeesPaid > 0 ? `<span class="badge" style="background:#fef3c7;color:#b45309;font-size:10px;padding:2px 7px;border-radius:10px;margin-top:3px;margin-left:3px;display:inline-block"><i class="fas fa-tshirt"></i> Other Fee: ₦${formatAmount(b.otherFeesPaid, true)}</span>` : ''}
        </td>
        <td style="color:green;font-weight:700">
          ₦${formatAmount(amtDisplay, true)}
          ${isSpecificCat && Array.isArray(p.items) && p.items.length > 1 ? `<br><small style="color:#64748b;font-weight:400;font-size:10px">Receipt Total: ₦${formatAmount(p.amount, true)}</small>` : ''}
        </td>
        <td style="${b.arrearsRecovered > 0 ? 'color:#b45309;font-weight:700' : ''}">${b.arrearsRecovered > 0 ? "₦" + formatAmount(b.arrearsRecovered, true) : "—"}</td>
        <td style="${b.termFeePaid > 0 ? 'color:green;font-weight:600' : ''}">${b.termFeePaid > 0 ? "₦" + formatAmount(b.termFeePaid, true) : "—"}</td>
        <td>${_escape(p.paymentMethod)}</td>
        <td>
          <button class="btn-icon" onclick="TenderCareReports.printReceipt('${safeId}')" title="Print Receipt"><i class="fas fa-print"></i></button>
          <button class="btn-icon" style="color:#d97706" onclick="TenderCareApp.openEditPaymentModal('${safeId}')" title="Correct Payment"><i class="fas fa-edit"></i></button>
          <button class="btn-icon btn-danger" onclick="TenderCareApp.confirmDeletePayment('${safeId}')" title="Delete Payment"><i class="fas fa-trash-alt"></i></button>
        </td>
      </tr>`;
    }).join("") : `<tr><td colspan="10" class="empty-cell">No payment records logged yet.</td></tr>`;
  }

  // ── REPORTS TAB ───────────────────────────────────────────────────────────
  function loadReportsTab() {
    _populateSectionFilter("report-section-filter", "All Sections");
    _populateClassFilter("report-class-filter",
      document.getElementById("report-section-filter")?.value || "All", "All Classes");
    _populateCategoryFilter("report-category-filter", "All Categories");

    _populateSectionFilter("cat-report-section", "All Sections");
    _populateClassFilter("cat-report-class",
      document.getElementById("cat-report-section")?.value || "All", "All Classes");

    _populateSectionFilter("cls-report-section", "All Sections");
    _populateClassFilter("cls-report-class",
      document.getElementById("cls-report-section")?.value || "All", "All Classes (Full Master Roster)");

    _populateSectionFilter("fn-section-filter", "All Sections");
    _populateClassFilter("fn-class-filter",
      document.getElementById("fn-section-filter")?.value || "All", "All Classes");
    _populateFeeNoticeStudentSelect();
    renderFeeNoticeRoster();
    updateAdditionalFeesSummary();

    _populateClassFilter("fn-class-filter",
      document.getElementById("fn-section-filter")?.value || "All", "All Classes");

    const catSel = document.getElementById("cat-report-category");
    if (catSel) {
      const cats = TenderCareDB.getFeeCategories();
      const current = catSel.value;
      catSel.innerHTML = `<option value="All">All Fee Categories</option>` +
        cats.map(c => `<option value="${c.id}" ${c.id === current ? "selected" : ""}>${c.name}</option>`).join("");
    }
  }




  // ── NEXT TERM FEES NOTICE & WORKSHEET CONTROLLER ──────────────────────────
  function onFeeNoticeTargetChange() {
    var target = document.getElementById('fn-target-scope')?.value || 'class';
    var classGroup = document.getElementById('fn-class-group');
    var studentGroup = document.getElementById('fn-student-group');
    var rosterSection = document.getElementById('fn-roster-section');

    if (classGroup && studentGroup) {
      if (target === 'student') {
        classGroup.style.display = 'none';
        studentGroup.style.display = 'block';
        if (rosterSection) rosterSection.style.display = 'block';
        _populateFeeNoticeStudentSelect();
      } else if (target === 'all') {
        classGroup.style.display = 'none';
        studentGroup.style.display = 'none';
        if (rosterSection) rosterSection.style.display = 'block';
      } else {
        classGroup.style.display = 'flex';
        studentGroup.style.display = 'none';
        if (rosterSection) rosterSection.style.display = 'block';
      }
    }
    renderFeeNoticeRoster();
  }

  function _populateFeeNoticeStudentSelect() {
    var selectEl = document.getElementById('fn-student-select');
    if (!selectEl) return;
    var current = selectEl.value;
    var students = TenderCareDB.getStudents().filter(function(s) { return s.status === 'Active'; });
    students.sort(function(a, b) {
      var nA = (a.firstName ? (a.firstName + ' ' + (a.lastName || '')) : (a.name || '')).trim();
      var nB = (b.firstName ? (b.firstName + ' ' + (b.lastName || '')) : (b.name || '')).trim();
      return nA.localeCompare(nB);
    });
    selectEl.innerHTML = '<option value="">-- Choose Learner --</option>' +
      students.map(function(s) {
        var fullName = (s.firstName ? (s.firstName + ' ' + (s.lastName || '')) : (s.name || '')).trim();
        var reg = s.regNo ? ' (' + s.regNo + ')' : '';
        var cls = s.currentClass || s.class || '';
        return '<option value="' + s.id + '"' + (s.id === current ? ' selected' : '') + '>' + fullName + reg + ' - ' + cls + '</option>';
      }).join('');
  }

  function onFeeNoticeSectionChange() {
    var secVal = document.getElementById('fn-section-filter')?.value || 'All';
    _populateClassFilter('fn-class-filter', secVal, 'All Classes');
    renderFeeNoticeRoster();
  }

  function onFeeNoticeClassChange() {
    renderFeeNoticeRoster();
  }

  // Multi-item Additional Fees Manager
  function addAdditionalFeeRow(defaultName, defaultAmount) {
    var container = document.getElementById('fn-additional-fees-container');
    if (!container) return;
    var nameVal = (defaultName !== undefined && defaultName !== null) ? defaultName : '';
    var amtVal = (defaultAmount !== undefined && defaultAmount !== null && defaultAmount > 0) ? defaultAmount : '';

    var div = document.createElement('div');
    div.className = 'fn-additional-fee-row';
    div.style.cssText = 'display:flex;gap:8px;align-items:center;background:#fff;border:1px solid #cbd5e1;border-radius:6px;padding:6px 10px';
    div.innerHTML =
      '<i class="fas fa-tag" style="color:#7c3aed;font-size:12px"></i>' +
      '<input type="text" class="form-control fn-fee-item-name" placeholder="Fee Item Name (e.g. ICT & Digital Assessment)" value="' + nameVal.replace(/"/g, '&quot;') + '" style="flex:2;min-width:160px;font-size:12px;padding:4px 8px" oninput="TenderCareApp.updateAdditionalFeesSummary()">' +
      '<div style="display:flex;align-items:center;gap:4px;flex:1;min-width:110px">' +
        '<span style="font-size:12px;font-weight:700;color:#64748b">\u20a6</span>' +
        '<input type="number" class="form-control fn-fee-item-amount" placeholder="Amount" value="' + (amtVal !== '' ? amtVal : '') + '" min="0" step="500" style="width:100%;font-size:12px;padding:4px 8px;font-weight:700;text-align:right" oninput="TenderCareApp.updateAdditionalFeesSummary()">' +
      '</div>' +
      '<button type="button" class="btn-icon" style="color:#dc2626;padding:4px 8px;cursor:pointer" onclick="TenderCareApp.removeAdditionalFeeRow(this)" title="Remove item"><i class="fas fa-trash-alt"></i></button>';

    container.appendChild(div);
    updateAdditionalFeesSummary();
  }

  function removeAdditionalFeeRow(btn) {
    var row = btn.closest('.fn-additional-fee-row');
    if (row) {
      row.remove();
      updateAdditionalFeesSummary();
    }
  }

  function updateAdditionalFeesSummary() {
    var items = getAdditionalFeeItems();
    var total = items.reduce(function(sum, it) { return sum + it.amount; }, 0);
    var subtotalEl = document.getElementById('fn-additional-fees-subtotal');
    if (subtotalEl) {
      subtotalEl.innerHTML = 'Additional Levies Subtotal: <b style="color:#0b2b48">\u20a6' + formatAmount(total, true) + '</b> (' + items.length + ' item' + (items.length === 1 ? '' : 's') + ')';
    }
    // Update all row totals in the worksheet roster
    var inputs = document.querySelectorAll('.fn-student-fee-input');
    inputs.forEach(function(inp) {
      onRosterFeeInput(inp);
    });
  }

  function getAdditionalFeeItems() {
    var rows = document.querySelectorAll('.fn-additional-fee-row');
    var items = [];
    rows.forEach(function(row) {
      var name = (row.querySelector('.fn-fee-item-name')?.value || '').trim();
      var amt = parseFloat(row.querySelector('.fn-fee-item-amount')?.value || '0') || 0;
      if (name && amt > 0) {
        items.push({ name: name, amount: amt });
      }
    });
    return items;
  }

  function getAdditionalFeesTotal() {
    var items = getAdditionalFeeItems();
    return items.reduce(function(sum, it) { return sum + it.amount; }, 0);
  }

  // ── Per-Learner Unique Next-Term Bill Items ──────────────────────────────
  function getStudentNextTermExtraItems(studentOrId) {
    const s = typeof studentOrId === 'object' ? studentOrId : TenderCareDB.getStudentById(studentOrId);
    if (!s || !Array.isArray(s.nextTermExtraItems)) return [];
    return s.nextTermExtraItems
      .filter(it => it && String(it.name || '').trim() && Number(it.amount) >= 0)
      .map(it => ({ name: String(it.name).trim(), amount: Math.round((Number(it.amount) || 0) * 100) / 100 }));
  }

  function _updateEditProfileExtraItemsSummary(studentId) {
    const el = document.getElementById('edit-s-extra-items-summary');
    if (!el) return;
    const items = getStudentNextTermExtraItems(studentId);
    if (!items.length) {
      el.textContent = 'None added — only shared class fees apply';
      return;
    }
    const total = items.reduce((s, it) => s + it.amount, 0);
    el.innerHTML = '<strong>' + items.length + ' unique item' + (items.length === 1 ? '' : 's') + '</strong> (&#8358;' + formatAmount(total, true) + '): ' +
      items.map(it => _escape(it.name) + ' (&#8358;' + formatAmount(it.amount, true) + ')').join(', ');
  }

  function openLearnerBillItemsModal(studentId) {
    const s = TenderCareDB.getStudentById(studentId);
    if (!s) return showAlert('Please select or save a valid learner first.', 'error');
    const idEl = document.getElementById('lbi-student-id');
    const subEl = document.getElementById('lbi-student-subtitle');
    const container = document.getElementById('lbi-items-container');
    if (!idEl || !container) return;

    idEl.value = s.id;
    const sName = ((s.firstName || '') + ' ' + (s.lastName || '')).trim() || s.name || 'Learner';
    if (subEl) subEl.textContent = sName + ' • ' + (s.currentClass || 'Unassigned') + ' • ' + (s.regNo || s.id);

    container.innerHTML = '';
    const existing = getStudentNextTermExtraItems(s);
    if (existing.length > 0) {
      existing.forEach(it => addLearnerBillItemRow(it.name, it.amount));
    } else {
      addLearnerBillItemRow('', 0);
    }
    updateLearnerBillItemsSummary();
    openModal('modal-learner-bill-items');
  }

  function addLearnerBillItemRow(defaultName = '', defaultAmount = 0) {
    const container = document.getElementById('lbi-items-container');
    if (!container) return;
    if (container.querySelectorAll('.lbi-item-row').length >= 20) {
      return showToast('Maximum 20 unique items per learner.', 'warning');
    }
    const amtVal = (defaultAmount !== undefined && defaultAmount !== null && Number(defaultAmount) > 0) ? Number(defaultAmount) : '';
    const row = document.createElement('div');
    row.className = 'lbi-item-row';
    row.style.cssText = 'display:flex;gap:8px;align-items:center;background:#fff;border:1px solid #cbd5e1;border-radius:8px;padding:8px 10px;flex-wrap:wrap';
    row.innerHTML =
      '<i class="fas fa-receipt" style="color:#d97706;font-size:12px"></i>' +
      '<input type="text" class="form-control lbi-item-name" placeholder="Item Name (e.g. Bus Fare, Boarding, Special Uniform)" value="' + _escape(defaultName || '') + '" maxlength="120" style="flex:2;min-width:160px;font-size:12.5px;padding:6px 10px" oninput="TenderCareApp.updateLearnerBillItemsSummary()">' +
      '<div style="display:flex;align-items:center;gap:4px;flex:1;min-width:115px">' +
        '<span style="font-size:12px;font-weight:700;color:#64748b">\u20a6</span>' +
        '<input type="number" class="form-control lbi-item-amount" placeholder="Amount" value="' + amtVal + '" min="0" step="100" style="width:100%;font-size:12.5px;padding:6px 8px;font-weight:700;text-align:right" oninput="TenderCareApp.updateLearnerBillItemsSummary()">' +
      '</div>' +
      '<button type="button" class="btn-icon btn-danger" onclick="TenderCareApp.removeLearnerBillItemRow(this)" title="Remove item"><i class="fas fa-trash-alt"></i></button>';
    container.appendChild(row);
    updateLearnerBillItemsSummary();
  }

  function removeLearnerBillItemRow(btn) {
    const row = btn.closest('.lbi-item-row');
    if (row) {
      row.remove();
      updateLearnerBillItemsSummary();
    }
  }

  function updateLearnerBillItemsSummary() {
    const items = [];
    document.querySelectorAll('#lbi-items-container .lbi-item-row').forEach(r => {
      const name = (r.querySelector('.lbi-item-name')?.value || '').trim();
      const amt = parseFloat(r.querySelector('.lbi-item-amount')?.value || '0') || 0;
      if (name && amt > 0) items.push({ name, amount: Math.round(amt * 100) / 100 });
    });
    const total = items.reduce((s, it) => s + it.amount, 0);
    const subEl = document.getElementById('lbi-subtotal');
    if (subEl) {
      subEl.textContent = '\u20a6' + formatAmount(total, true) + ' (' + items.length + ' item' + (items.length === 1 ? '' : 's') + ')';
    }
    return items;
  }

  function clearAllLearnerBillItems() {
    const container = document.getElementById('lbi-items-container');
    if (container) container.innerHTML = '';
    updateLearnerBillItemsSummary();
  }

  function saveLearnerBillItems() {
    const studentId = document.getElementById('lbi-student-id')?.value;
    if (!studentId) return;
    const rows = document.querySelectorAll('#lbi-items-container .lbi-item-row');
    const items = [];
    for (const r of rows) {
      const name = (r.querySelector('.lbi-item-name')?.value || '').trim();
      const amtRaw = r.querySelector('.lbi-item-amount')?.value;
      const amt = parseFloat(amtRaw || '0') || 0;
      if (name && amt <= 0) {
        return showAlert(`Please enter a valid positive amount for "${name}".`, 'warning');
      }
      if (!name && amt > 0) {
        return showAlert('Please enter an item name for every billed amount.', 'warning');
      }
      if (name && amt > 0) {
        items.push({ name: name.slice(0, 120), amount: Math.round(amt * 100) / 100 });
      }
    }
    TenderCareDB.updateStudent(studentId, { nextTermExtraItems: items });
    closeModal('modal-learner-bill-items');
    renderFeeNoticeRoster();
    _updateEditProfileExtraItemsSummary(studentId);
    showToast(`✓ Saved ${items.length} unique next-term bill item${items.length === 1 ? '' : 's'} for learner!`, 'success');
  }

  // Interactive Learner Next Term Fees Worksheet
  function renderFeeNoticeRoster() {
    var tbody = document.getElementById('fn-roster-tbody');
    var countEl = document.getElementById('fn-roster-count');
    if (!tbody) return;

    var target = document.getElementById('fn-target-scope')?.value || 'class';
    var sectionFilter = document.getElementById('fn-section-filter')?.value || 'All';
    var classFilter = document.getElementById('fn-class-filter')?.value || 'All';
    var singleStudentId = document.getElementById('fn-student-select')?.value || '';

    var students = TenderCareDB.getStudents().filter(function(s) { return s.status === 'Active'; });

    if (target === 'student') {
      if (singleStudentId) {
        students = students.filter(function(s) { return s.id === singleStudentId; });
      }
    } else if (target === 'class') {
      if (classFilter !== 'All') {
        students = students.filter(function(s) { return (s.currentClass || s.class) === classFilter; });
      }
      if (sectionFilter !== 'All') {
        students = students.filter(function(s) {
          var sSec = (window.getSectionByClass && window.getSectionByClass(s.currentClass || s.class)) ? window.getSectionByClass(s.currentClass || s.class).id : s.section;
          return (sSec || '').toLowerCase() === sectionFilter.toLowerCase();
        });
      }
    }

    students.sort(function(a, b) {
      var clsA = a.currentClass || a.class || '';
      var clsB = b.currentClass || b.class || '';
      if (clsA !== clsB) return clsA.localeCompare(clsB);
      var nA = (a.firstName ? (a.firstName + ' ' + (a.lastName || '')) : (a.name || '')).trim();
      var nB = (b.firstName ? (b.firstName + ' ' + (b.lastName || '')) : (b.name || '')).trim();
      return nA.localeCompare(nB);
    });

    if (countEl) countEl.textContent = students.length + ' Learner' + (students.length === 1 ? '' : 's');

    var additionalTotal = getAdditionalFeesTotal();

    if (!students.length) {
      tbody.innerHTML = '<tr><td colspan="9" style="text-align:center;padding:16px;color:#94a3b8;font-style:italic">No active learners match the selected filter.</td></tr>';
      return;
    }

    tbody.innerHTML = students.map(function(s, idx) {
      var sName = (s.firstName ? (s.firstName + ' ' + (s.lastName || '')) : (s.name || '')).trim();
      var sClass = s.currentClass || s.class || '&mdash;';
      var nextFee = (s.nextTermFee !== undefined && s.nextTermFee !== null && s.nextTermFee !== '') ? Number(s.nextTermFee) : (Number(s.termFee) || 0);
      var extraItems = getStudentNextTermExtraItems(s);
      var extraTotal = extraItems.reduce(function(sum, it) { return sum + (Number(it.amount) || 0); }, 0);

      var arrears = 0;
      if (typeof TenderCareDB !== 'undefined' && typeof TenderCareDB.getStudentBalance === 'function') {
        var bal = TenderCareDB.getStudentBalance(s.id);
        if (bal) arrears = Number(bal.totalOutstanding) || 0;
      } else {
        arrears = Number(s.pastArrears || s.arrears) || 0;
      }

      var totalRow = nextFee + additionalTotal + extraTotal + arrears;
      var safeId = _escape(s.id);
      var extraCellHtml = extraItems.length > 0
        ? '<div style="display:flex;align-items:center;justify-content:space-between;gap:6px">' +
            '<span style="font-size:11px;font-weight:700;color:#b45309;background:#fef3c7;border:1px solid #fde68a;padding:2px 7px;border-radius:10px;white-space:nowrap">' +
              extraItems.length + ' item' + (extraItems.length === 1 ? '' : 's') + ' &bull; \u20a6' + formatAmount(extraTotal, true) +
            '</span>' +
            '<button type="button" class="btn-sm" style="background:#fff;border:1px solid #f59e0b;color:#b45309;border-radius:5px;padding:2px 7px;font-size:10.5px;font-weight:700;cursor:pointer" onclick="TenderCareApp.openLearnerBillItemsModal(\'' + safeId + '\')"><i class="fas fa-edit"></i> Edit</button>' +
          '</div>' +
          '<div style="font-size:10px;color:#64748b;margin-top:2px;max-width:190px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">' +
            extraItems.map(function(it) { return _escape(it.name); }).join(', ') +
          '</div>'
        : '<button type="button" class="btn-sm" style="background:#f8fafc;border:1px dashed #cbd5e1;color:#475569;border-radius:5px;padding:3px 8px;font-size:11px;font-weight:600;cursor:pointer" onclick="TenderCareApp.openLearnerBillItemsModal(\'' + safeId + '\')"><i class="fas fa-plus"></i> Add Item</button>';

      return '<tr>' +
        '<td style="text-align:center;color:#94a3b8;font-weight:600;padding:6px 8px">' + (idx + 1) + '</td>' +
        '<td style="padding:6px 8px"><b style="color:#0f172a">' + _escape(sName) + '</b><div style="font-size:10.5px;color:#64748b;font-family:monospace">' + _escape(s.regNo || s.id || '') + '</div></td>' +
        '<td style="padding:6px 8px"><span class="badge" style="background:#ccfbf1;color:#0f766e;font-size:10.5px">' + _escape(sClass) + '</span></td>' +
        '<td style="padding:6px 8px;text-align:right;color:#64748b">\u20a6' + formatAmount(s.termFee || 0, true) + '</td>' +
        '<td style="padding:6px 8px;text-align:right">' +
          '<input type="number" class="fn-student-fee-input" data-student-id="' + safeId + '" data-arrears="' + arrears + '" data-extra-total="' + extraTotal + '" value="' + nextFee + '" min="0" step="500" style="width:115px;padding:3px 6px;font-size:12px;font-weight:700;color:#0d9488;border:1.5px solid #5eead4;border-radius:4px;text-align:right" oninput="TenderCareApp.onRosterFeeInput(this)">' +
        '</td>' +
        '<td style="padding:6px 8px">' + extraCellHtml + '</td>' +
        '<td style="padding:6px 8px;text-align:right;font-weight:700;color:' + (arrears > 0 ? '#b91c1c' : '#15803d') + '">' +
          (arrears > 0 ? '\u20a6' + formatAmount(arrears, true) : '\u2713 \u20a60.00') +
        '</td>' +
        '<td style="padding:6px 8px;text-align:right;font-weight:800;color:#0b2b48" id="fn-row-total-' + safeId + '">' +
          '\u20a6' + formatAmount(totalRow, true) +
        '</td>' +
        '<td style="padding:6px 8px;text-align:center">' +
          '<button type="button" class="btn-sm" style="background:#0f766e;color:#fff;border:none;border-radius:4px;padding:3px 8px;font-size:11px;font-weight:700;cursor:pointer" onclick="TenderCareApp.printSingleStudentBill(\'' + safeId + '\')" title="Print Bill for ' + _escape(sName) + '">' +
            '<i class="fas fa-print"></i> Bill' +
          '</button>' +
        '</td>' +
      '</tr>';
    }).join('');
  }

  function onRosterFeeInput(inputEl) {
    var studentId = inputEl.getAttribute('data-student-id');
    var arrears = Number(inputEl.getAttribute('data-arrears')) || 0;
    var extraTotal = Number(inputEl.getAttribute('data-extra-total')) || 0;
    var fee = parseFloat(inputEl.value) || 0;
    var addTotal = getAdditionalFeesTotal();
    var total = fee + addTotal + extraTotal + arrears;
    var totalCell = document.getElementById('fn-row-total-' + studentId);
    if (totalCell) {
      totalCell.textContent = '\u20a6' + formatAmount(total, true);
    }
  }

  function applyBatchNextTermFee() {
    var batchVal = parseFloat(document.getElementById('fn-batch-fee-val')?.value || '0');
    if (isNaN(batchVal) || batchVal < 0) {
      return showAlert('Please enter a valid fee amount to apply.', 'warning');
    }
    var inputs = document.querySelectorAll('.fn-student-fee-input');
    if (!inputs.length) return showAlert('No learners currently displayed in worksheet.', 'info');
    inputs.forEach(function(inp) {
      inp.value = batchVal;
      onRosterFeeInput(inp);
    });
    showToast('Applied \u20a6' + formatAmount(batchVal, true) + ' to all ' + inputs.length + ' displayed learners.', 'success');
  }

  function printSingleStudentBill(studentId) {
    var student = TenderCareDB.getStudentById(studentId);
    if (!student) return showAlert('Learner not found.', 'error');

    var dbCfg = TenderCareDB.getConfig();
    var nextTerm = (document.getElementById('fn-next-term')?.value || '2nd Term').trim();
    var nextSession = (document.getElementById('fn-next-session')?.value || dbCfg.currentSession || '2026/2027').trim();
    var resumptionDate = (document.getElementById('fn-resumption-date')?.value || 'Before Resumption').trim();

    // Check if there is an input value in the worksheet for this learner
    var feeInput = document.querySelector('.fn-student-fee-input[data-student-id="' + studentId + '"]');
    var customFee = feeInput ? (parseFloat(feeInput.value) || 0) : (student.nextTermFee ? Number(student.nextTermFee) : (Number(student.termFee) || 0));

    var additionalFees = getAdditionalFeeItems();

    var bankName = (document.getElementById('fn-bank-name')?.value || dbCfg.bankDetails?.name || 'Zenith Bank Plc').trim();
    var bankAcctName = (document.getElementById('fn-bank-acct-name')?.value || dbCfg.bankDetails?.accountName || 'TENDER CARE SCHOOLS').trim();
    var bankAcctNo = (document.getElementById('fn-bank-acct-no')?.value || dbCfg.bankDetails?.accountNumber || '1017482910').trim();

    var feeMap = {};
    feeMap[studentId] = customFee;
    var feeItemsMap = {};
    feeItemsMap[studentId] = getStudentNextTermExtraItems(student);

    // Auto-save customized fee to student profile in DB
    try {
      TenderCareDB.updateStudent(studentId, { nextTermFee: customFee });
    } catch(err) {
      console.warn('Could not auto-save nextTermFee for', studentId, err);
    }

    TenderCareReports.printFeeNotices([student], {
      nextTerm: nextTerm,
      nextSession: nextSession,
      resumptionDate: resumptionDate,
      studentFeeMap: feeMap,
      studentFeeItemsMap: feeItemsMap,
      additionalFees: additionalFees,
      bankDetails: {
        name: bankName,
        accountName: bankAcctName,
        accountNumber: bankAcctNo
      }
    });
  }

  function generateFeeNotices() {
    var target = document.getElementById('fn-target-scope')?.value || 'class';
    var classFilter = document.getElementById('fn-class-filter')?.value || 'All';
    var sectionFilter = document.getElementById('fn-section-filter')?.value || 'All';
    var studentId = document.getElementById('fn-student-select')?.value || '';

    var nextTerm = (document.getElementById('fn-next-term')?.value || '2nd Term').trim();
    var nextSession = (document.getElementById('fn-next-session')?.value || '2026/2027').trim();
    var resumptionDate = (document.getElementById('fn-resumption-date')?.value || 'Before Resumption').trim();

    var additionalFees = getAdditionalFeeItems();

    var bankName = (document.getElementById('fn-bank-name')?.value || 'Zenith Bank Plc').trim();
    var bankAcctName = (document.getElementById('fn-bank-acct-name')?.value || 'TENDER CARE SCHOOLS').trim();
    var bankAcctNo = (document.getElementById('fn-bank-acct-no')?.value || '1017482910').trim();

    // Persist bank details to DB config
    try {
      TenderCareDB.updateConfig({
        bankDetails: {
          name: bankName,
          accountName: bankAcctName,
          accountNumber: bankAcctNo
        }
      });
    } catch(err) {
      console.warn('Could not save bankDetails to DB config:', err);
    }

    var students = TenderCareDB.getStudents().filter(function(s) { return s.status === 'Active'; });

    if (target === 'student') {
      if (!studentId) {
        return showAlert('Please select a learner from the dropdown.', 'warning');
      }
      students = students.filter(function(s) { return s.id === studentId; });
    } else if (target === 'class') {
      if (classFilter !== 'All') {
        students = students.filter(function(s) { return (s.currentClass || s.class) === classFilter; });
      }
      if (sectionFilter !== 'All') {
        students = students.filter(function(s) {
          var sSec = (window.getSectionByClass && window.getSectionByClass(s.currentClass || s.class)) ? window.getSectionByClass(s.currentClass || s.class).id : s.section;
          return (sSec || '').toLowerCase() === sectionFilter.toLowerCase();
        });
      }
    }

    if (!students.length) {
      return showAlert('No active learners match the selected criteria.', 'warning');
    }

    // Gather customized fee map from inputs and auto-save each
    var studentFeeMap = {};
    var feeInputs = document.querySelectorAll('.fn-student-fee-input');
    feeInputs.forEach(function(inp) {
      var sId = inp.getAttribute('data-student-id');
      var fee = parseFloat(inp.value);
      if (sId && !isNaN(fee)) {
        studentFeeMap[sId] = fee;
        try {
          TenderCareDB.updateStudent(sId, { nextTermFee: fee });
        } catch(e) {}
      }
    });

    var studentFeeItemsMap = {};
    students.forEach(function(st) {
      studentFeeItemsMap[st.id] = getStudentNextTermExtraItems(st);
    });

    TenderCareReports.printFeeNotices(students, {
      nextTerm: nextTerm,
      nextSession: nextSession,
      resumptionDate: resumptionDate,
      studentFeeMap: studentFeeMap,
      studentFeeItemsMap: studentFeeItemsMap,
      additionalFees: additionalFees,
      bankDetails: {
        name: bankName,
        accountName: bankAcctName,
        accountNumber: bankAcctNo
      }
    });
  }

    function onCatReportSectionChange() {
    const secVal = document.getElementById("cat-report-section")?.value || "All";
    _populateClassFilter("cat-report-class", secVal, "All Classes");
  }

  function onClsReportSectionChange() {
    const secVal = document.getElementById("cls-report-section")?.value || "All";
    _populateClassFilter("cls-report-class", secVal, "All Classes (Full Master Roster)");
  }

  // ── EXPENSES TAB ──────────────────────────────────────────────────────────
  function loadExpensesTab() {
    const periodFilter    = document.getElementById("exp-period-filter")?.value    || "All";
    const categoryFilter  = document.getElementById("exp-category-filter")?.value  || "All";
    const sectionFilter   = document.getElementById("exp-section-filter")?.value   || "All";
    const timeframeFilter = document.getElementById("exp-timeframe-filter")?.value || "all";

    const { startDate, endDate } = TenderCareReports.getDateRange(timeframeFilter);

    const filter = {
      ...(startDate      ? { startDate, endDate }                  : {}),
      ...(periodFilter   !== "All" ? { period: periodFilter }     : {}),
      ...(categoryFilter !== "All" ? { category: categoryFilter } : {}),
      ...(sectionFilter  !== "All" ? { section: sectionFilter }   : {})
    };

    const expenses = TenderCareDB.getExpenses(filter);
    const total    = expenses.reduce((s, e) => s + Number(e.amount), 0);
    _setText("exp-total-shown", "₦" + formatAmount(total, true) + " (" + expenses.length + " records)");

    const sectionBadges = {
      primary: `<span class="badge" style="background:#fef3c7;color:#b45309;font-weight:700;font-size:11px"><i class="fas fa-child"></i> Primary School</span>`,
      junior:  `<span class="badge" style="background:#ccfbf1;color:#0f766e;font-weight:700;font-size:11px"><i class="fas fa-book-reader"></i> Junior College</span>`,
      senior:  `<span class="badge" style="background:#ede9fe;color:#7c3aed;font-weight:700;font-size:11px"><i class="fas fa-graduation-cap"></i> Senior College</span>`,
      general: `<span class="badge" style="background:#f1f5f9;color:#475569;font-weight:700;font-size:11px"><i class="fas fa-university"></i> General Account</span>`
    };

    const tbody = document.getElementById("expenses-table-body");
    if (!tbody) return;
    tbody.innerHTML = expenses.length ? expenses.map(e => {
      const accountBadge = sectionBadges[e.section || "general"] || sectionBadges.general;
      const periodDisplay = (e.period === "one_time" || e.period === "onetime") ? "One-Time" : _capitalise(e.period);
      const safeId = _escape(e.id);
      return `<tr>
        <td style="font-family:monospace;font-size:11.5px;font-weight:700">${safeId}</td>
        <td>${_escape(e.date)}</td>
        <td>
          <b>${_escape(e.description)}</b>
          ${e.notes ? `<div style="font-size:11px;color:#64748b;margin-top:2px">${_escape(e.notes)}</div>` : ''}
          ${e.batchId ? `<span class="badge" style="background:#fef3c7;color:#b45309;font-size:9.5px;padding:1px 5px;border-radius:6px;margin-top:2px;display:inline-block">Batch Entry</span>` : ''}
        </td>
        <td>${_escape(e.category)}</td>
        <td>${accountBadge}</td>
        <td><span class="badge-period ${_escape(e.period)}">${_escape(periodDisplay)}</span></td>
        <td style="color:crimson;font-weight:700;text-align:right">₦${formatAmount(e.amount, true)}</td>
        <td>${_escape(e.session)} · ${_escape(e.term || "")}</td>
        <td>${_escape(e.recordedBy)}</td>
        <td style="white-space:nowrap">
          <button class="btn-icon" style="color:#d97706" onclick="TenderCareApp.openEditExpenseModal('${safeId}')" title="Edit / Correct Expense"><i class="fas fa-edit"></i></button>
          <button class="btn-icon btn-danger" onclick="TenderCareApp.confirmDeleteExpense('${safeId}')" title="Delete"><i class="fas fa-trash"></i></button>
        </td>
      </tr>`;
    }).join("") : `<tr><td colspan="10" class="empty-cell">No expenses logged yet. Click "Log Expense" above to add an expense entry.</td></tr>`;
  }

  // ── OVERVIEW: STATEMENT OF INCOME & EXPENDITURE ───────────────────────────
  function loadOverviewTab() {
    const timeframe = document.getElementById("ov-timeframe")?.value || "all";
    const { startDate, endDate, label } = TenderCareReports.getDateRange(timeframe);

    const baseFilter = startDate ? { startDate, endDate } : {};
    const summary    = TenderCareDB.getFinancialSummary(baseFilter);
    const sections   = window.SCHOOL_SECTIONS || {};

    const allPayments = TenderCareDB.getPayments(baseFilter);
    const allExpenses = TenderCareDB.getExpenses(baseFilter);
    const allStockSales = TenderCareDB.getStockSales ? TenderCareDB.getStockSales(baseFilter) : [];
    const stockRevenue = allStockSales.filter(s => !s.isPaymentLinked).reduce((s, sl) => s + (Number(sl.totalRevenue) || 0), 0);

    const totalSalaries = allExpenses
      .filter(e => e.category === "Salaries & Wages" || e.isSalaryLinked)
      .reduce((s, e) => s + (Number(e.amount) || 0), 0);

    const surplusMargin = summary.totalRevenue > 0
      ? ((summary.netProfit / summary.totalRevenue) * 100).toFixed(1) + "%"
      : "0.0%";

    _setText("ov-label",             label);
    _setText("ov-total-revenue",     "₦" + formatAmount(summary.totalRevenue, true));
    _setText("ov-term-fees",         "₦" + formatAmount(summary.totalTermFeesPaid || 0, true));
    _setText("ov-arrears-recovered", "₦" + formatAmount(summary.totalArrearsRecovered || 0, true));
    _setText("ov-other-fees",        "₦" + formatAmount(summary.totalOtherFeesPaid || 0, true));
    _setText("ov-stakeholders-revenue", "₦" + formatAmount(summary.stakeholdersRevenue || 0, true));
    _setText("ov-total-expenses",    "₦" + formatAmount(summary.totalExpenses, true));
    _setText("ov-total-salaries",    "₦" + formatAmount(totalSalaries, true));
    _setText("ov-net-profit",        "₦" + formatAmount(summary.netProfit, true));
    _setText("ov-surplus-margin",    surplusMargin);

    const profitEl = document.getElementById("ov-net-profit");
    if (profitEl) {
      profitEl.style.color = summary.netProfit >= 0 ? "#15803d" : "#dc2626";
    }

    // ── Comparative Statement of Income & Expenditure ───────────────────────
    const stmtContainer = document.getElementById("ov-comparative-statement");
    if (stmtContainer) {
      const expByCat = {};
      allExpenses.forEach(e => {
        const cat = e.category || "General Operations";
        expByCat[cat] = (expByCat[cat] || 0) + (Number(e.amount) || 0);
      });

      const feeCats = TenderCareDB.getFeeCategories ? TenderCareDB.getFeeCategories() : [];
      const getCatAmount = (p, catId) => {
        if (Array.isArray(p.items) && p.items.length > 0) {
          return p.items.filter(it => it.category === catId).reduce((s, it) => s + (Number(it.amount) || 0), 0);
        }
        return p.category === catId ? (Number(p.amount) || 0) : 0;
      };

      // Tutorial/Stakeholders revenue for comparative statement
      const allTutorialPayments = TenderCareDB.getTutorialPayments ? TenderCareDB.getTutorialPayments(baseFilter) : [];
      const tutRevenue = allTutorialPayments.reduce((s, p) => s + (Number(p.amount) || 0), 0);

      const incomeRows = [
        { label: "Term School Fees (Tuition & Development)", amount: summary.totalTermFeesPaid || 0 },
        { label: "Prior Terms Arrears Recovered", amount: summary.totalArrearsRecovered || 0 },
        { label: "Uniform, Books & Store Sales (Gross)", amount: stockRevenue },
        ...(tutRevenue > 0 ? [{ label: "Tutorial / Stakeholders Revenue — JSS3 (BECE) & SS3 (WAEC)", amount: tutRevenue }] : []),
        ...feeCats.filter(c => c.id !== "term_fee" && c.id !== "arrears" && !TenderCareDB.isTuitionCategory(c.id, c.name)).map(c => ({
          label: c.name,
          amount: allPayments.reduce((s, p) => s + getCatAmount(p, c.id), 0)
        })).filter(r => r.amount > 0)
      ];

      const expenseRows = Object.entries(expByCat).map(([cat, amt]) => ({
        label: cat,
        amount: amt
      })).sort((a, b) => b.amount - a.amount);

      const isSurplus = summary.netProfit >= 0;
      const surplusLabel = isSurplus ? "NET OPERATING SURPLUS" : "NET OPERATING DEFICIT";
      const surplusColor = isSurplus ? "#15803d" : "#dc2626";
      const surplusBg = isSurplus ? "#f0fdf4" : "#fef2f2";
      const surplusBorder = isSurplus ? "#86efac" : "#fca5a5";

      stmtContainer.innerHTML = `
        <div style="display:grid;grid-template-columns:repeat(auto-fit, minmax(300px, 1fr));gap:24px;margin-bottom:18px">
          <!-- Operating Income (Inflows) -->
          <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:14px 16px">
            <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #0f766e;padding-bottom:8px;margin-bottom:12px">
              <span style="font-size:13px;font-weight:800;color:#0f766e;text-transform:uppercase;letter-spacing:.4px">
                <i class="fas fa-arrow-circle-down" style="color:#0f766e"></i> Operating Income (Inflows)
              </span>
              <span style="font-size:12px;font-weight:800;color:#15803d">&#8358;${formatAmount(summary.totalRevenue, true)}</span>
            </div>
            <div style="display:flex;flex-direction:column;gap:8px">
              ${incomeRows.map(r => `
                <div style="display:flex;justify-content:space-between;align-items:center;font-size:12px;padding:4px 0;border-bottom:1px dotted #e2e8f0">
                  <span style="color:#334155">${_escape(r.label)}</span>
                  <span style="font-weight:700;color:#15803d">&#8358;${formatAmount(r.amount, true)}</span>
                </div>
              `).join("")}
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-top:12px;padding-top:10px;border-top:2px solid #cbd5e1;font-weight:800;font-size:13px">
              <span style="color:#0f172a">TOTAL OPERATING INCOME:</span>
              <span style="color:#15803d">&#8358;${formatAmount(summary.totalRevenue, true)}</span>
            </div>
          </div>

          <!-- Operating Expenditure (Outflows) -->
          <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:14px 16px">
            <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #dc2626;padding-bottom:8px;margin-bottom:12px">
              <span style="font-size:13px;font-weight:800;color:#b91c1c;text-transform:uppercase;letter-spacing:.4px">
                <i class="fas fa-arrow-circle-up" style="color:#dc2626"></i> Operating Expenditure (Outflows)
              </span>
              <span style="font-size:12px;font-weight:800;color:#b91c1c">&#8358;${formatAmount(summary.totalExpenses, true)}</span>
            </div>
            <div style="display:flex;flex-direction:column;gap:8px">
              ${expenseRows.length ? expenseRows.map(r => `
                <div style="display:flex;justify-content:space-between;align-items:center;font-size:12px;padding:4px 0;border-bottom:1px dotted #e2e8f0">
                  <span style="color:#334155">${_escape(r.label)}</span>
                  <span style="font-weight:700;color:#b91c1c">&#8358;${formatAmount(r.amount, true)}</span>
                </div>
              `).join("") : '<div style="font-size:12px;color:#64748b;text-align:center;padding:10px 0">Zero expenditures recorded in this period.</div>'}
            </div>
            <div style="display:flex;justify-content:space-between;align-items:center;margin-top:12px;padding-top:10px;border-top:2px solid #cbd5e1;font-weight:800;font-size:13px">
              <span style="color:#0f172a">TOTAL OPERATING EXPENDITURE:</span>
              <span style="color:#b91c1c">&#8358;${formatAmount(summary.totalExpenses, true)}</span>
            </div>
          </div>
        </div>

        <!-- Net Operating Surplus / Deficit Bottomline Banner -->
        <div style="background:${surplusBg};border:1.5px solid ${surplusBorder};border-radius:10px;padding:14px 20px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px">
          <div>
            <div style="font-size:11px;font-weight:800;color:${surplusColor};text-transform:uppercase;letter-spacing:.5px">
              ACADEMIC ACCOUNTING BOTTOM-LINE &bull; ${label}
            </div>
            <div style="font-size:18px;font-weight:900;color:${surplusColor};display:flex;align-items:center;gap:8px">
              <i class="${isSurplus ? 'fas fa-arrow-trend-up' : 'fas fa-arrow-trend-down'}"></i>
              <span>${surplusLabel}: &#8358;${formatAmount(Math.abs(summary.netProfit), true)}</span>
            </div>
          </div>
          <div style="text-align:right">
            <span style="display:inline-block;background:#fff;border:1px solid ${surplusBorder};color:${surplusColor};padding:6px 14px;border-radius:20px;font-size:12.5px;font-weight:800">
              Surplus Margin: ${surplusMargin}
            </span>
          </div>
        </div>
      `;
    }

    const sectionContainer = document.getElementById("ov-section-breakdown");
    if (sectionContainer) {
      let cardsHtml = Object.entries(sections).map(([key, sec]) => {
        const s = TenderCareDB.getFinancialSummary({ ...baseFilter, section: key });
        const profitColor = s.netProfit >= 0 ? "#15803d" : "crimson";
        return `
        <div class="ov-section-card" style="border-left:4px solid var(--sky)">
          <div class="ov-section-name" style="display:flex;align-items:center;justify-content:space-between">
            <div style="display:flex;align-items:center;gap:8px">
              <i class="${sec.icon}" style="color:var(--sky)"></i>
              <span>${sec.name}</span>
            </div>
            <span style="font-size:11px;background:#f8fafc;color:#64748b;padding:2px 8px;border-radius:12px;border:1px solid #e2e8f0;font-weight:600">
              ${sec.classes.length} Classes
            </span>
          </div>
          <div class="ov-section-stats">
            <div class="ov-stat green">
              <div>Revenue</div>
              <div class="ov-amount">₦${formatAmount(s.totalRevenue, true)}</div>
              <div style="font-size:10px;color:#059669;margin-top:2px">Section fee collections</div>
            </div>
            <div class="ov-stat red">
              <div>Total Expenses</div>
              <div class="ov-amount">₦${formatAmount(s.totalExpenses, true)}</div>
              <div style="font-size:10px;color:#b91c1c;margin-top:2px">Direct + ⅓ Central Overhead</div>
            </div>
            <div class="ov-stat" style="background:${s.netProfit>=0?'#f0fdf4':'#fff1f2'}">
              <div>Section Net Profit</div>
              <div class="ov-amount" style="color:${profitColor}">₦${formatAmount(s.netProfit, true)}</div>
              <div style="font-size:10px;color:${profitColor};margin-top:2px">${s.netProfit>=0?'Net Surplus':'Net Deficit'}</div>
            </div>
          </div>
          <div style="background:#f8fafc;border-radius:6px;padding:8px 12px;margin-top:10px;display:flex;justify-content:space-between;align-items:center;font-size:11.5px;color:#475569;flex-wrap:wrap;gap:8px;border:1px dashed #cbd5e1">
            <span><i class="fas fa-tag" style="color:#64748b"></i> Direct Section Expenses: <b style="color:#b91c1c">₦${formatAmount(s.directExpenses, true)}</b></span>
            <span><i class="fas fa-share-alt" style="color:#0f766e"></i> ⅓ Central Overhead Share: <b style="color:#b45309">₦${formatAmount(s.allocatedOverhead, true)}</b></span>
          </div>
        </div>`;
      }).join("");

      // ── General / Central Operations card — always visible ──────────────
      // User accounting rule: "And the General / Central Operations is thesame as total revenue."
      // "When expense is fromed from General / Central Operations it means the money should be spread over the 3 sections."
      const genSummary = TenderCareDB.getFinancialSummary({ ...baseFilter, section: "general" });
      const allExpenses = TenderCareDB.getExpenses(baseFilter);
      const genExpenses = allExpenses.filter(e => {
        const s = String(e.section || "").trim().toLowerCase();
        const a = String(e.account || "").trim().toLowerCase();
        const n = String(e.accountName || "").trim().toLowerCase();
        return !e.section || s === "general" || a === "general" || n.includes("general");
      });
      const genTotal    = genSummary.totalExpenses;
      const overheadPerSection = Math.round((genTotal / 3) * 100) / 100;

      // Build per-account mini breakdown
      const acctBreakdown = {};
      genExpenses.forEach(e => {
        const label = e.accountName || "General / Central Account";
        acctBreakdown[label] = (acctBreakdown[label] || 0) + (Number(e.amount) || 0);
      });
      const breakdownHtml = Object.entries(acctBreakdown).length
        ? Object.entries(acctBreakdown).map(([name, amt]) =>
            `<div style="display:flex;justify-content:space-between;font-size:11px;color:#475569;padding:2px 0;border-bottom:1px dotted #e2e8f0">
               <span>${name}</span><span style="color:#b91c1c;font-weight:700">₦${formatAmount(amt, true)}</span>
             </div>`).join("")
        : `<div style="font-size:11px;color:#64748b;text-align:center;padding:4px 0">No overhead expenses logged for this period</div>`;

      cardsHtml += `
      <div class="ov-section-card" style="border-left:4px solid #64748b;background:#ffffff">
        <div class="ov-section-name" style="display:flex;align-items:center;justify-content:space-between">
          <div style="display:flex;align-items:center;gap:8px">
            <i class="fas fa-university" style="color:#475569"></i>
            <span>General / Central Operations</span>
          </div>
          <div style="display:flex;gap:6px">
            <span style="font-size:10.5px;background:#ccfbf1;color:#0f766e;padding:2px 8px;border-radius:10px;font-weight:700">Central Treasury</span>
            <span style="font-size:10.5px;background:#f1f5f9;color:#475569;padding:2px 8px;border-radius:10px;font-weight:600">Overhead Pool</span>
          </div>
        </div>
        <div class="ov-section-stats">
          <div class="ov-stat green" style="background:#dcfce7">
            <div>Central Revenue Pool</div>
            <div class="ov-amount">₦${formatAmount(genSummary.totalRevenue, true)}</div>
            <div style="font-size:10px;color:#059669;margin-top:2px">Total School Revenue (All 3 Sections)</div>
          </div>
          <div class="ov-stat red">
            <div>Total Central Overhead</div>
            <div class="ov-amount">₦${formatAmount(genTotal, true)}</div>
            <div style="font-size:10px;color:#b91c1c;margin-top:2px">Spread ⅓ (₦${formatAmount(overheadPerSection, true)}) to each section</div>
          </div>
          <div class="ov-stat" style="background:${genSummary.netProfit>=0?'#f0fdf4':'#fff1f2'}">
            <div>Net Central Surplus</div>
            <div class="ov-amount" style="color:${genSummary.netProfit>=0?'#15803d':'crimson'}">₦${formatAmount(genSummary.netProfit, true)}</div>
            <div style="font-size:10px;color:${genSummary.netProfit>=0?'#15803d':'crimson'};margin-top:2px">Revenue after Central Costs</div>
          </div>
        </div>

        <div style="background:#f8fafc;border-radius:6px;padding:9px 12px;margin-top:10px;border:1px solid #e2e8f0">
          <div style="display:flex;align-items:center;gap:6px;font-size:11.5px;color:#0f766e;font-weight:700;margin-bottom:6px">
            <i class="fas fa-sitemap"></i> Central Overhead Equal Distribution Policy:
          </div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit, minmax(140px, 1fr));gap:6px;font-size:11px;margin-bottom:10px">
            <div style="background:#fff;padding:6px 8px;border-radius:4px;border:1px solid #e2e8f0">
              <span style="color:#64748b">Primary (⅓):</span> <b style="color:#b45309">₦${formatAmount(overheadPerSection, true)}</b>
            </div>
            <div style="background:#fff;padding:6px 8px;border-radius:4px;border:1px solid #e2e8f0">
              <span style="color:#64748b">Junior (⅓):</span> <b style="color:#b45309">₦${formatAmount(overheadPerSection, true)}</b>
            </div>
            <div style="background:#fff;padding:6px 8px;border-radius:4px;border:1px solid #e2e8f0">
              <span style="color:#64748b">Senior (⅓):</span> <b style="color:#b45309">₦${formatAmount(genTotal - 2 * overheadPerSection, true)}</b>
            </div>
          </div>
          <div style="font-size:10.5px;font-weight:700;color:#64748b;text-transform:uppercase;letter-spacing:.4px;margin-bottom:4px">
            Central Expenses by Account
          </div>
          ${breakdownHtml}
        </div>
      </div>`;

      sectionContainer.innerHTML = cardsHtml;
    }

    const feeContainer = document.getElementById("ov-fee-breakdown");
    if (feeContainer) {
      const feeCats = TenderCareDB.getFeeCategories();
      const payments = TenderCareDB.getPayments(baseFilter);
      const getCatAmount = (p, catObj) => {
        if (Array.isArray(p.items) && p.items.length > 0) {
          return p.items.filter(it => it.category === catObj.id || (TenderCareDB.matchPaymentCategory && TenderCareDB.matchPaymentCategory(it, catObj)))
                        .reduce((s, it) => s + (Number(it.amount) || 0), 0);
        }
        return (p.category === catObj.id || (TenderCareDB.matchPaymentCategory && TenderCareDB.matchPaymentCategory(p, catObj)))
          ? (Number(p.amount) || 0) : 0;
      };

      feeContainer.innerHTML = feeCats.map(cat => {
        const catTotal = payments.reduce((s, p) => s + getCatAmount(p, cat), 0);
        const txnCount = payments.filter(p =>
          p.category === cat.id ||
          (TenderCareDB.matchPaymentCategory && TenderCareDB.matchPaymentCategory(p, cat)) ||
          (Array.isArray(p.items) && p.items.some(it => it.category === cat.id || (TenderCareDB.matchPaymentCategory && TenderCareDB.matchPaymentCategory(it, cat))))
        ).length;
        if (catTotal === 0) return "";
        return `<div class="fee-row">
          <span>${_escape(cat.name)}</span>
          <span style="font-weight:700;color:green">₦${formatAmount(catTotal, true)}</span>
          <span style="color:#888;font-size:12px">${txnCount} txn(s)</span>
        </div>`;
      }).join("") || "<p style='color:#888;text-align:center'>No revenue data for this period</p>";
    }
  }

  // ── STOCK MANAGEMENT & ACCOUNTING TAB ──────────────────────────────────────
  function checkStockAlerts() {
    if (!window.TenderCareDB || !window.TenderCareDB.getStockAlerts) return;
    const alerts = TenderCareDB.getStockAlerts();
    const badgeEl = document.getElementById("stock-alert-badge");
    const totalAlerts = (alerts.outOfStock?.length || 0) + (alerts.lowStock?.length || 0);

    if (badgeEl) {
      if (totalAlerts > 0) {
        badgeEl.textContent = totalAlerts;
        badgeEl.style.display = "inline-flex";
      } else {
        badgeEl.style.display = "none";
      }
    }
  }

  function loadStocksTab() {
    TenderCareDB.recalculateStockQuantities();
    const stocks = TenderCareDB.getStocks();
    const summary = TenderCareDB.getStockSummary();
    const alerts = TenderCareDB.getStockAlerts();
    const fmt = n => Number(n || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

    // Update summary stat cards
    _setText("stk-total-items", summary.totalItems);
    _setText("stk-total-revenue", "₦" + fmt(summary.totalSaleRevenue));
    _setText("stk-gross-profit", "₦" + fmt(summary.grossProfit));
    _setText("stk-valuation", "₦" + fmt(summary.totalStockValuation));
    _setText("stk-items-sold", summary.totalItemsSold);
    _setText("stk-out-of-stock", summary.outOfStockCount);
    _setText("stk-low-stock", summary.lowStockCount);

    // Dynamic Alert Banners
    const alertContainer = document.getElementById("stk-alerts-container");
    if (alertContainer) {
      let html = "";
      if (alerts.outOfStock.length) {
        html += `<div style="background:#fee2e2;border:1px solid #fca5a5;border-radius:8px;padding:12px 16px;margin-bottom:10px;display:flex;align-items:center;gap:12px">
          <i class="fas fa-times-circle" style="color:#dc2626;font-size:20px;flex-shrink:0"></i>
          <div>
            <strong style="color:#b91c1c;font-size:13px">Out of Stock (${alerts.outOfStock.length} items):</strong>
            <div style="color:#7f1d1d;font-size:12px;margin-top:2px">${alerts.outOfStock.map(s => `<b>${s.name}</b>`).join(", ")} — <i>Restock required immediately!</i></div>
          </div>
        </div>`;
      }
      if (alerts.lowStock.length) {
        html += `<div style="background:#fef9c3;border:1px solid #fde68a;border-radius:8px;padding:12px 16px;margin-bottom:10px;display:flex;align-items:center;gap:12px">
          <i class="fas fa-exclamation-triangle" style="color:#d97706;font-size:20px;flex-shrink:0"></i>
          <div>
            <strong style="color:#92400e;font-size:13px">Low Stock Warning (< 20% remaining, ${alerts.lowStock.length} items):</strong>
            <div style="color:#78350f;font-size:12px;margin-top:2px">${alerts.lowStock.map(s => `<b>${s.name}</b> (${s.quantityLeft} ${s.unit || 'unit'}(s) left)`).join(", ")}</div>
          </div>
        </div>`;
      }
      alertContainer.innerHTML = html;
      alertContainer.style.display = html ? "block" : "none";
    }

    // Filter stocks
    const catFilter = document.getElementById("stk-cat-filter")?.value || "All";
    const statusFilter = document.getElementById("stk-status-filter")?.value || "All";
    const searchFilter = document.getElementById("stk-search-filter")?.value.toLowerCase().trim() || "";

    const filtered = stocks.filter(s => {
      if (catFilter !== "All" && s.category !== catFilter) return false;
      if (statusFilter !== "All" && s.status !== statusFilter) return false;
      if (searchFilter && !s.name.toLowerCase().includes(searchFilter) && !s.category.toLowerCase().includes(searchFilter)) return false;
      return true;
    });

    const tbody = document.getElementById("stock-table-body");
    if (!tbody) return;

    tbody.innerHTML = filtered.length ? filtered.map(s => {
      const pctLeft = s.totalReceived > 0 ? Math.round((s.quantityLeft / s.totalReceived) * 100) : 0;
      let stockStatus = "In Stock";
      let stockStatusColor = "#15803d";
      let stockStatusBg = "#dcfce7";
      if (s.quantityLeft === 0) {
        stockStatus = "Out of Stock";
        stockStatusColor = "#b91c1c";
        stockStatusBg = "#fee2e2";
      } else if (s.quantityLeft <= s.lowStockThreshold) {
        stockStatus = "Low Stock (<20%)";
        stockStatusColor = "#92400e";
        stockStatusBg = "#fef9c3";
      }

      const profitPerUnit = s.sellingPrice - s.costPrice;
      const profitMargin = s.sellingPrice > 0 ? Math.round((profitPerUnit / s.sellingPrice) * 100) : 0;

      return `<tr>
        <td style="font-weight:700;max-width:200px">
          <div style="font-size:13px;color:#0f172a">${s.name}</div>
          <div style="font-size:11px;color:#64748b;margin-top:2px"><span class="badge" style="background:#f1f5f9;color:#475569;font-size:10px">${s.category}</span> · ${s.unit}</div>
        </td>
        <td style="text-align:right;color:#0f766e;font-weight:700">₦${fmt(s.costPrice)}</td>
        <td style="text-align:right;color:green;font-weight:700">₦${fmt(s.sellingPrice)}</td>
        <td style="text-align:center">${s.openingQty}</td>
        <td style="text-align:center;color:#7c3aed;font-weight:700">+${s.quantityRestocked || 0}</td>
        <td style="text-align:center;color:#d97706;font-weight:700">${s.quantitySold || 0}</td>
        <td style="text-align:center">
          <span style="font-weight:800;font-size:14px;color:${stockStatusColor}">${s.quantityLeft}</span>
          <div style="background:#e2e8f0;border-radius:4px;height:5px;width:70px;margin:3px auto 0;overflow:hidden">
            <div style="background:${stockStatusColor};height:5px;width:${Math.min(100, pctLeft)}%;border-radius:4px"></div>
          </div>
          <div style="font-size:10px;color:#94a3b8;margin-top:2px">${pctLeft}% left</div>
        </td>
        <td><span style="background:${stockStatusBg};color:${stockStatusColor};padding:3px 10px;border-radius:12px;font-size:11px;font-weight:700;white-space:nowrap">${stockStatus}</span></td>
        <td style="text-align:right;font-size:11.5px;color:${profitPerUnit >= 0 ? '#15803d' : '#b91c1c'};font-weight:700">${profitMargin}%</td>
        <td style="white-space:nowrap">
          <button class="btn-icon" style="color:#0f766e" onclick="TenderCareApp.openSellStockModal('${s.id}')" title="Sell / Dispense Item"><i class="fas fa-shopping-cart"></i></button>
          <button class="btn-icon" style="color:#15803d" onclick="TenderCareApp.openRestockModal('${s.id}')" title="Restock Inventory"><i class="fas fa-plus-circle"></i></button>
          <button class="btn-icon" style="color:#7c3aed" onclick="TenderCareApp.openEditStockModal('${s.id}')" title="Edit Item"><i class="fas fa-edit"></i></button>
          <button class="btn-icon btn-danger" onclick="TenderCareApp.confirmDeleteStock('${s.id}')" title="Delete Item"><i class="fas fa-trash"></i></button>
        </td>
      </tr>`;
    }).join("") : `<tr><td colspan="10" class="empty-cell"><i class="fas fa-boxes" style="font-size:32px;opacity:.3;margin-bottom:8px;display:block"></i>No stock items found. Click "Add Stock Item" above to add uniforms, books, or supplies.</td></tr>`;

    checkStockAlerts();
  }

  // ── STOCK MODALS ───────────────────────────────────────────────────────────
  function openAddStockModal() {
    const form = document.getElementById("add-stock-form");
    if (!form) return;
    form.reset();
    bindCurrencyInput(form.querySelector("#add-stk-cost"));
    bindCurrencyInput(form.querySelector("#add-stk-sell"));
    openModal("modal-add-stock");
  }

  function handleAddStockSubmit(e) {
    e.preventDefault();
    const form = e.target;
    const name = form.querySelector("#add-stk-name").value.trim();
    const category = form.querySelector("#add-stk-category").value;
    const unit = form.querySelector("#add-stk-unit").value;
    const costPrice = parseAmount(form.querySelector("#add-stk-cost").value);
    const sellingPrice = parseAmount(form.querySelector("#add-stk-sell").value);
    const openingQty = parseInt(form.querySelector("#add-stk-qty").value) || 0;
    const description = form.querySelector("#add-stk-desc").value.trim();

    if (!name) return showAlert("Please enter the stock item name.");
    if (sellingPrice <= 0) return showAlert("Please enter a valid selling price.");

    const item = TenderCareDB.addStockItem({ name, category, unit, costPrice, sellingPrice, openingQty, description });
    closeModal("modal-add-stock");
    loadStocksTab();
    loadDashboard();
    showToast(`✓ "${item.name}" added to stock inventory`, "success");
  }

  function openEditStockModal(stockId) {
    const item = TenderCareDB.getStockById(stockId);
    if (!item) return;
    const form = document.getElementById("edit-stock-form");
    if (!form) return;
    form.querySelector("#edit-stk-id").value = item.id;
    form.querySelector("#edit-stk-name").value = item.name;
    form.querySelector("#edit-stk-category").value = item.category;
    form.querySelector("#edit-stk-unit").value = item.unit || "piece";
    form.querySelector("#edit-stk-cost").value = formatAmount(item.costPrice, true);
    form.querySelector("#edit-stk-sell").value = formatAmount(item.sellingPrice, true);
    form.querySelector("#edit-stk-qty").value = item.openingQty;
    form.querySelector("#edit-stk-desc").value = item.description || "";
    form.querySelector("#edit-stk-status").value = item.status || "active";
    bindCurrencyInput(form.querySelector("#edit-stk-cost"));
    bindCurrencyInput(form.querySelector("#edit-stk-sell"));
    openModal("modal-edit-stock");
  }

  function handleEditStockSubmit(e) {
    e.preventDefault();
    const form = e.target;
    const id = form.querySelector("#edit-stk-id").value;
    const name = form.querySelector("#edit-stk-name").value.trim();
    const sellingPrice = parseAmount(form.querySelector("#edit-stk-sell").value);
    const costPrice = parseAmount(form.querySelector("#edit-stk-cost").value);
    if (!name) return showAlert("Stock item name is required.");
    if (sellingPrice <= 0) return showAlert("Please enter a valid selling price.");
    TenderCareDB.updateStockItem(id, {
      name,
      category: form.querySelector("#edit-stk-category").value,
      unit: form.querySelector("#edit-stk-unit").value,
      costPrice,
      sellingPrice,
      openingQty: parseInt(form.querySelector("#edit-stk-qty").value) || 0,
      description: form.querySelector("#edit-stk-desc").value.trim(),
      status: form.querySelector("#edit-stk-status").value
    });
    closeModal("modal-edit-stock");
    loadStocksTab();
    loadDashboard();
    showToast(`✓ Stock item updated`, "success");
  }

  function openSellStockModal(stockId) {
    const item = TenderCareDB.getStockById(stockId);
    if (!item) return;
    if (item.quantityLeft <= 0) return showToast(`⚠ "${item.name}" is out of stock!`, "error");
    const form = document.getElementById("sell-stock-form");
    if (!form) return;
    form.querySelector("#sell-stk-id").value = item.id;
    form.querySelector("#sell-stk-item-info").textContent = `${item.name} — ${item.quantityLeft} ${item.unit || 'unit'}(s) available @ ₦${formatAmount(item.sellingPrice, true)} each`;
    form.querySelector("#sell-stk-price").value = formatAmount(item.sellingPrice, true);
    form.querySelector("#sell-stk-qty").value = 1;
    form.querySelector("#sell-stk-date").value = new Date().toISOString().split("T")[0];
    form.querySelector("#sell-stk-student").value = "";
    form.querySelector("#sell-stk-notes").value = "";
    bindCurrencyInput(form.querySelector("#sell-stk-price"));
    _updateSellTotal(item);
    openModal("modal-sell-stock");
  }

  function _updateSellTotal(item = null) {
    const form = document.getElementById("sell-stock-form");
    if (!form) return;
    const stockId = form.querySelector("#sell-stk-id")?.value;
    const currentItem = item || (stockId ? TenderCareDB.getStockById(stockId) : null);
    const qty = parseInt(form.querySelector("#sell-stk-qty")?.value) || 1;
    const price = parseAmount(form.querySelector("#sell-stk-price")?.value) || (currentItem ? currentItem.sellingPrice : 0);
    const totalEl = document.getElementById("sell-stk-total-display");
    if (totalEl) totalEl.textContent = "₦" + formatAmount(qty * price, true);
  }

  function handleSellStockSubmit(e) {
    e.preventDefault();
    const form = e.target;
    const stockId = form.querySelector("#sell-stk-id").value;
    const qty = parseInt(form.querySelector("#sell-stk-qty").value) || 1;
    const sellingPrice = parseAmount(form.querySelector("#sell-stk-price").value);
    const studentName = form.querySelector("#sell-stk-student").value.trim() || "Walk-in Customer";
    const date = form.querySelector("#sell-stk-date").value;
    const paymentMethod = form.querySelector("#sell-stk-method").value;
    const notes = form.querySelector("#sell-stk-notes").value.trim();
    if (qty < 1) return showAlert("Quantity must be at least 1.");
    if (!date) return showAlert("Please select a sale date.");
    const result = TenderCareDB.recordStockSale({ stockId, quantity: qty, sellingPrice, studentName, date, paymentMethod, notes });
    if (result && result.error) return showAlert(result.error, 'warning', 4000);
    closeModal("modal-sell-stock");
    loadStocksTab();
    loadDashboard();
    loadOverviewTab();
    showToast(`✓ Sale recorded — ₦${formatAmount(result.totalRevenue, true)} revenue`, "success");
  }

  function openRestockModal(stockId) {
    const item = TenderCareDB.getStockById(stockId);
    if (!item) return;
    const form = document.getElementById("restock-form");
    if (!form) return;
    form.querySelector("#restock-stk-id").value = item.id;
    form.querySelector("#restock-stk-item-info").textContent = `${item.name} — currently ${item.quantityLeft} ${item.unit || 'unit'}(s) in stock`;
    form.querySelector("#restock-stk-cost").value = formatAmount(item.costPrice, true);
    form.querySelector("#restock-stk-qty").value = "";
    form.querySelector("#restock-stk-date").value = new Date().toISOString().split("T")[0];
    form.querySelector("#restock-stk-supplier").value = "";
    form.querySelector("#restock-stk-invoice").value = "";
    bindCurrencyInput(form.querySelector("#restock-stk-cost"));
    openModal("modal-restock-stock");
  }

  function handleRestockSubmit(e) {
    e.preventDefault();
    const form = e.target;
    const stockId = form.querySelector("#restock-stk-id").value;
    const qty = parseInt(form.querySelector("#restock-stk-qty").value) || 0;
    const costPrice = parseAmount(form.querySelector("#restock-stk-cost").value);
    const date = form.querySelector("#restock-stk-date").value;
    const supplier = form.querySelector("#restock-stk-supplier").value.trim();
    const invoiceNo = form.querySelector("#restock-stk-invoice").value.trim();
    if (qty < 1) return showAlert("Quantity to restock must be at least 1.");
    if (!date) return showAlert("Please select a restock date.");
    const result = TenderCareDB.restockItem(stockId, { quantity: qty, costPrice, date, supplier, invoiceNo });
    if (!result) return showAlert("Could not find the stock item.");
    closeModal("modal-restock-stock");
    loadStocksTab();
    loadDashboard();
    loadOverviewTab();
    showToast(`✓ Restocked ${qty} unit(s) — ₦${formatAmount(result.totalCost, true)} cost`, "success");
  }

  function confirmDeleteStock(stockId) {
    const item = TenderCareDB.getStockById(stockId);
    if (!item) return;
    showConfirm(`⚠️ Delete <strong>${item.name}</strong> from inventory?<br><small style="color:#64748b">This also removes all associated sales and restock records.<br>This action cannot be undone.</small>`, () => {
      TenderCareDB.deleteStockItem(stockId);
      loadStocksTab();
      loadDashboard();
      loadOverviewTab();
      showToast(`Deleted: ${item.name}`, "warning");
    });
  }

  // ── STUDENT PROFILE MODAL ─────────────────────────────────────────────────
  function openStudentProfile(studentId) {
    const student  = TenderCareDB.getStudentById(studentId);
    if (!student) return;
    const payments = TenderCareDB.getPayments({ studentId });
    const section  = window.getSectionByClass?.(student.currentClass);
    const bal      = TenderCareDB.getStudentBalance(studentId);

    _setText("profile-name",    student.firstName + " " + student.lastName);
    _setText("profile-reg",     student.regNo);
    _setText("profile-class",   student.currentClass);
    _setText("profile-section", section?.name || "—");
    _setText("profile-gender",  student.gender || "—");
    _setText("profile-dob",     student.dob || "—");
    _setText("profile-parent",  student.parentName || "—");
    _setText("profile-phone",   student.parentPhone || "—");
    _setText("profile-email",   student.parentEmail || "—");
    _setText("profile-address", student.address || "—");
    _setText("profile-enrolled",student.enrolledDate);
    _setText("profile-status",  student.status);

    _setText("profile-term-expected", "₦" + formatAmount(student.termFee || 0, true));
    _setText("profile-school-fees-paid", "₦" + formatAmount(bal.termFeePaid || 0, true));
    _setText("profile-arrears-bal",   "₦" + formatAmount(bal.arrearsBalance, true));
    _setText("profile-term-bal",      "₦" + formatAmount(bal.termFeeBalance, true));
    _setText("profile-total-out",     "₦" + formatAmount(bal.totalOutstanding, true));
    _setText("profile-total-paid",    "₦" + formatAmount(bal.totalPaidAll, true));

    const imgEl = document.getElementById("profile-avatar");
    if (imgEl) {
      const av = String(student.avatar || "").trim();
      imgEl.src = (av && !av.includes("via.placeholder.com")) ? av : _svgAvatarDataUri(student.firstName, student.lastName, 80);
    }

    // Populate Class Fee Schedule for SSS 3 / JSS 3 in Profile Modal
    const profileScheduleEl = document.getElementById("profile-class-fee-schedule");
    if (profileScheduleEl) {
      const isSS3 = /sss\s*3|ss\s*3/i.test(student.currentClass);
      const isJSS3 = /jss\s*3/i.test(student.currentClass);
      const specialCats = TenderCareDB.getFeeCategories(student.currentClass).filter(c => c.forClass);

      if (isSS3 || isJSS3) {
        let scheduleItems = specialCats.map(cat => {
          const totalPaidForCat = TenderCareDB.getStudentCatPaidTotal(payments, cat);
          const isPaid = totalPaidForCat > 0;
          const isCleared = cat.defaultAmount ? (totalPaidForCat >= cat.defaultAmount) : isPaid;
          const priceLabel = cat.defaultAmount ? `₦${cat.defaultAmount.toLocaleString()}` : 'Optional/Flexible';

          let statusBadge = '';
          let bg = '#f8fafc';
          let border = '#e2e8f0';
          let icon = '<i class="fas fa-clock text-slate-400" style="color:#94a3b8"></i>';

          if (isCleared) {
            bg = '#ecfdf5';
            border = '#a7f3d0';
            icon = '<i class="fas fa-check-circle text-emerald-600" style="color:#10b981"></i>';
            statusBadge = `<span style="font-weight:700;color:#047857">✓ Paid ₦${formatAmount(totalPaidForCat, true)}</span>`;
          } else if (isPaid && cat.defaultAmount) {
            bg = '#fffbeb';
            border = '#fde68a';
            icon = '<i class="fas fa-adjust text-amber-500" style="color:#f59e0b"></i>';
            const balRemaining = cat.defaultAmount - totalPaidForCat;
            statusBadge = `<span style="font-weight:700;color:#b45309">₦${formatAmount(totalPaidForCat, true)} (Bal: ₦${formatAmount(balRemaining, true)})</span>`;
          } else {
            statusBadge = `<span style="font-weight:700;color:#b91c1c">Pending</span>`;
          }

          const btnLabel = isCleared ? 'Add More' : (isPaid ? 'Pay Bal' : 'Pay Now');

          return `
            <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 12px;background:${bg};border:1px solid ${border};border-radius:8px;font-size:12.5px;margin-bottom:6px">
              <div style="display:flex;align-items:center;gap:8px">
                ${icon}
                <span style="font-weight:600;color:#1e293b">${cat.name}</span>
                <span style="color:#64748b;font-size:11px">(${priceLabel})</span>
              </div>
              <div style="display:flex;align-items:center;gap:10px">
                ${statusBadge}
                <button type="button" class="btn-sm" style="padding:3px 10px;font-size:11px;background:#0f766e;color:#fff;border:none;border-radius:6px;cursor:pointer" onclick="TenderCareApp.closeModal('modal-student-profile'); TenderCareApp.openRecordPayment('${student.id}'); setTimeout(() => TenderCareApp.quickSelectPaymentCategory('${cat.id}'), 100);">${btnLabel}</button>
              </div>
            </div>`;
        }).join("");

        profileScheduleEl.innerHTML = `
          <div style="background:#f1f5f9;border:1px solid #cbd5e1;border-radius:10px;padding:12px 14px">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
              <h4 style="font-size:13px;font-weight:700;color:#0f766e;margin:0">
                <i class="fas fa-tasks mr-1"></i> ${isSS3 ? 'SSS 3 Examination &amp; Logistics Fees Checklist' : 'JSS 3 BECE Examination Fees Checklist'}
              </h4>
              <span style="font-size:11px;color:#64748b">Direct Payment Action</span>
            </div>
            ${scheduleItems}
          </div>`;
      } else if (/day\s*care|creche/i.test(student.currentClass)) {
        const cycles = window.DAYCARE_BILLING_CYCLES || [];
        const scheduleItems = cycles.map(c => {
          let paidAmount = 0;
          let isPaid = false;
          payments.forEach(p => {
            if (!p) return;
            if (Array.isArray(p.items) && p.items.length > 0) {
              p.items.forEach(it => {
                if (it.category === "daycare_fee" && (it.details?.month === c.label || it.details?.month === c.id || (it.categoryName || '').includes(c.id))) {
                  isPaid = true;
                  paidAmount += Number(it.amount) || 0;
                }
              });
            } else if (p.category === "daycare_fee" && (p.details?.month === c.label || p.details?.month === c.id || (p.categoryName || '').includes(c.id))) {
              isPaid = true;
              paidAmount += Number(p.amount) || 0;
            }
          });
          return `
            <div style="display:flex;align-items:center;justify-content:space-between;padding:8px 12px;background:${isPaid ? '#ecfdf5' : '#f0fdfa'};border:1px solid ${isPaid ? '#a7f3d0' : '#99f6e4'};border-radius:8px;font-size:12.5px;margin-bottom:6px">
              <div style="display:flex;align-items:center;gap:8px">
                <i class="fas ${isPaid ? 'fa-check-circle text-emerald-600' : 'fa-calendar-alt text-sky-500'}" style="color:${isPaid ? '#10b981' : '#0f766e'}"></i>
                <div>
                  <span style="font-weight:700;color:${isPaid ? '#065f46' : '#0f766e'}">${c.id}</span>
                  <span style="color:#64748b;font-size:11px"> — ${c.shortLabel.replace(c.id + ' ', '')} [${c.term}]</span>
                </div>
              </div>
              <div style="display:flex;align-items:center;gap:10px">
                <span style="font-weight:700;color:${isPaid ? '#047857' : '#b91c1c'}">
                  ${isPaid ? `✓ Paid (₦${formatAmount(paidAmount, true)})` : 'Pending'}
                </span>
                ${isPaid ? '' : `<button type="button" class="btn-sm" style="padding:3px 10px;font-size:11px;background:#0f766e;color:#fff;border:none;border-radius:6px;cursor:pointer" onclick="TenderCareApp.closeModal('modal-student-profile'); TenderCareApp.openRecordPayment('${student.id}'); setTimeout(() => TenderCareApp.quickSelectDaycareCycle('${c.id}'), 100);">Pay Now</button>`}
              </div>
            </div>`;
        }).join("");

        profileScheduleEl.innerHTML = `
          <div style="background:#f0fdfa;border:1px solid #99f6e4;border-radius:10px;padding:12px 14px">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
              <h4 style="font-size:13px;font-weight:700;color:#0f766e;margin:0">
                <i class="fas fa-calendar-check mr-1"></i> Day Care Monthly Payment Tracker (14 Sep 2026 Resumption)
              </h4>
              <span style="font-size:11px;color:#0f766e">12-Month Session Billing Cycles</span>
            </div>
            ${scheduleItems}
          </div>`;
      } else {
        profileScheduleEl.innerHTML = "";
      }
    }

    const histContainer = document.getElementById("profile-payment-history");
    if (histContainer) {
      histContainer.innerHTML = payments.length ? payments.map(p => `
        <div class="profile-pay-row">
          <div>
            <b>${p.categoryName}</b> <span style="color:#888;font-size:12px">— ${p.date}</span>
            ${p.description ? `<div style="font-size:11.5px;color:#475569;margin-top:2px">${p.description}</div>` : ''}
            ${p.arrearsDeducted > 0 ? `<div style="font-size:11.5px;color:#b45309;margin-top:2px">₦${formatAmount(p.arrearsDeducted, true)} applied to arrears</div>` : ''}
          </div>
          <div style="color:green;font-weight:700">₦${formatAmount(p.amount, true)}</div>
          <div style="display:flex;gap:4px">
            <button class="btn-icon btn-sm" onclick="TenderCareReports.printReceipt('${p.id}')" title="Print"><i class="fas fa-print"></i></button>
            <button class="btn-icon btn-sm" style="color:#7c3aed" onclick="TenderCareApp.closeModal('modal-student-profile');TenderCareApp.openEditPaymentModal('${p.id}')" title="Edit"><i class="fas fa-edit"></i></button>
            <button class="btn-icon btn-sm btn-danger" onclick="TenderCareApp.closeModal('modal-student-profile');TenderCareApp.confirmDeletePayment('${p.id}')" title="Delete Payment"><i class="fas fa-trash-alt"></i></button>
          </div>
        </div>`).join("") : `<div class="empty-state"><i class="fas fa-receipt"></i><p>No payment records yet</p></div>`;
    }

    document.getElementById("profile-btn-payment").onclick = () => {
      closeModal("modal-student-profile");
      openRecordPayment(studentId);
    };
    document.getElementById("profile-btn-statement").onclick = () => {
      TenderCareReports.printStudentStatement(studentId);
    };
    const feeBillBtn = document.getElementById("profile-btn-fee-bill");
    if (feeBillBtn) {
      feeBillBtn.onclick = () => {
        printSingleStudentBill(studentId);
      };
    }
    const editProfileBtn = document.getElementById("profile-btn-edit");
    if (editProfileBtn) {
      editProfileBtn.onclick = () => {
        closeModal("modal-student-profile");
        openEditStudentModal(studentId);
      };
    }
    const passBtn = document.getElementById("profile-btn-pass");
    if (passBtn) {
      if (bal.totalOutstanding === 0) {
        passBtn.style.display = "inline-flex";
        passBtn.onclick = () => {
          TenderCareReports.printExamClearancePasses([student], { groupByClass: false });
        };
      } else {
        passBtn.style.display = "none";
      }
    }

    openModal("modal-student-profile");
  }

  // ── ENROLL NEW STUDENT MODAL ──────────────────────────────────────────────
  function openEnrollModal() {
    const form = document.getElementById("enroll-form");
    if (form) {
      form.reset();
      const paidSoFarEl = form.querySelector("#enroll-paid-so-far");
      if (paidSoFarEl) paidSoFarEl.value = "0.00";
      const fullyPaidChk = form.querySelector("#enroll-fully-paid");
      if (fullyPaidChk) fullyPaidChk.checked = false;
      const payDateEl = form.querySelector("#enroll-payment-date");
      if (payDateEl) payDateEl.value = new Date().toISOString().split("T")[0];
    }

    const classSel = document.getElementById("enroll-class");
    if (classSel) {
      classSel.innerHTML = `<option value="">— Select Class —</option>`;
      const sections = window.SCHOOL_SECTIONS || {};
      for (const [key, sec] of Object.entries(sections)) {
        const group = document.createElement("optgroup");
        group.label = sec.name;
        sec.classes.forEach(cls => {
          const opt = document.createElement("option");
          opt.value = cls; opt.textContent = cls;
          group.appendChild(opt);
        });
        classSel.appendChild(group);
      }
      classSel.onchange = () => {
        const termFeeInput = document.getElementById("enroll-term-fee");
        if (termFeeInput && classSel.value.includes("SSS 3")) {
          // If no custom amount is typed yet, suggest the official SSS 3 Term School Fee (₦37,500 for this term)
          if (!termFeeInput.value || parseAmount(termFeeInput.value) === 0) {
            termFeeInput.value = formatAmount(37500, true);
          }
        }
      };
    }
    openModal("modal-enroll");
  }

  function toggleFullyPaid(checkbox) {
    const termFeeInput = document.getElementById("enroll-term-fee");
    const arrearsInput = document.getElementById("enroll-arrears");
    const paidSoFarInput = document.getElementById("enroll-paid-so-far");
    if (checkbox.checked) {
      const termFee = parseAmount(termFeeInput?.value);
      const arrears = parseAmount(arrearsInput?.value);
      // If student has arrears and term fee, fully paid covers both!
      const totalRequired = termFee + arrears;
      if (paidSoFarInput) {
        paidSoFarInput.value = formatAmount(totalRequired, true);
      }
    }
  }

  let _isSubmittingEnroll = false;
  function handleEnrollSubmit(e) {
    e.preventDefault();
    if (_isSubmittingEnroll) return;
    const form = e.target;
    const submitBtn = form.querySelector("button[type='submit']");
    const origBtnHtml = submitBtn ? submitBtn.innerHTML : "";
    _isSubmittingEnroll = true;
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerHTML = `<i class="fas fa-spinner fa-spin"></i> Enrolling...`;
    }

    try {
      const termFeeRaw = form.querySelector("#enroll-term-fee")?.value;
      const arrearsRaw = form.querySelector("#enroll-arrears")?.value;
      const paidSoFarRaw = form.querySelector("#enroll-paid-so-far")?.value;
      const paymentDateRaw = form.querySelector("#enroll-payment-date")?.value;
      const fullyPaidChk = form.querySelector("#enroll-fully-paid")?.checked;

      const termFee = parseAmount(termFeeRaw);
      const arrears = parseAmount(arrearsRaw);
      let initialPaid = parseAmount(paidSoFarRaw);

      if (fullyPaidChk && initialPaid < (termFee + arrears)) {
        initialPaid = termFee + arrears;
      }

      const student = {
        firstName:   form.querySelector("#enroll-firstname").value.trim(),
        lastName:    form.querySelector("#enroll-lastname").value.trim(),
        gender:      form.querySelector("#enroll-gender").value,
        dob:         form.querySelector("#enroll-dob").value,
        currentClass:form.querySelector("#enroll-class").value,
        termFee:     termFee,
        arrears:     arrears,
        initialPaid: initialPaid,
        initialPaymentDate: paymentDateRaw || new Date().toISOString().split("T")[0],
        parentName:  form.querySelector("#enroll-parent-name").value.trim(),
        parentPhone: form.querySelector("#enroll-parent-phone").value.trim(),
        parentEmail: form.querySelector("#enroll-parent-email").value.trim(),
        address:     form.querySelector("#enroll-address").value.trim(),
        status:      "Active",
        avatar:      "https://images.unsplash.com/photo-1519340241574-2cec6aef0c01?auto=format&fit=crop&w=300&q=80"
      };

      if (!student.firstName || !student.lastName || !student.currentClass) {
        return showAlert("Please fill in first name, last name, and class.");
      }
      if (student.termFee <= 0) {
        // zero fee — proceed silently, admin can edit later
      }

      const saved = TenderCareDB.addStudent(student);
      closeModal("modal-enroll");
      loadLearnersTab();
      loadDashboard();
      loadPaymentsTab();
      loadOverviewTab();
      loadClassHub();
      
      const paidMsg = initialPaid > 0 ? ` | Initial payment of ₦${formatAmount(initialPaid, true)} recorded` : "";
      showToast(`✓ ${saved.firstName} ${saved.lastName} enrolled! Term Fee: ₦${formatAmount(saved.termFee, true)}${paidMsg}`, "success");
    } finally {
      setTimeout(() => {
        _isSubmittingEnroll = false;
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = origBtnHtml;
        }
      }, 1000);
    }
  }

  // ── RECORD PAYMENT MODAL (MULTI-ITEM RECEIPT) ─────────────────────────────
  let _paymentItemCounter = 0;

  function _buildCategorySelectOptions(studentClass, selectedCatId = "") {
    const cats = TenderCareDB.getFeeCategories(studentClass);
    let html = `<option value="">— Select Fee Category —</option>`;
    const generalCats = cats.filter(c => !c.forClass);
    const jss3Cats    = cats.filter(c => c.forClass === "JSS 3");
    const ss3Cats     = cats.filter(c => c.forClass === "SSS 3");

    html += `<optgroup label="Standard School Fees">` +
      generalCats.map(c => `<option value="${c.id}" data-meta="${c.metaType || ''}" ${c.id === selectedCatId ? 'selected' : ''}>${c.name}</option>`).join("") +
      `</optgroup>`;

    if (jss3Cats.length > 0) {
      html += `<optgroup label="JSS 3 Examination &amp; Lesson Fees">` +
        jss3Cats.map(c => `<option value="${c.id}" data-meta="${c.metaType || ''}" ${c.id === selectedCatId ? 'selected' : ''}>📘 ${c.name}</option>`).join("") +
        `</optgroup>`;
    }

    if (ss3Cats.length > 0) {
      html += `<optgroup label="SSS 3 Senior Examination &amp; Logistics Fees">` +
        ss3Cats.map(c => {
          const priceTag = c.defaultAmount ? ` (₦${c.defaultAmount.toLocaleString()})` : '';
          return `<option value="${c.id}" data-meta="${c.metaType || ''}" data-amount="${c.defaultAmount || ''}" ${c.id === selectedCatId ? 'selected' : ''}>🎓 ${c.name}${priceTag}</option>`;
        }).join("") +
        `</optgroup>`;
    }

    // ── Store & Inventory Stock Items ─────────────────────────────────────
    const activeStocks = TenderCareDB.getStocks({ status: 'active' });
    if (activeStocks.length > 0) {
      html += `<optgroup label="📦 Store &amp; Stock Items (Uniforms, Books, Supplies)">`;
      activeStocks.forEach(stk => {
        const qtyLabel = stk.quantityLeft > 0 ? ` [${stk.quantityLeft} left]` : ' [OUT OF STOCK]';
        const isSelected = (`stock:${stk.id}` === selectedCatId) ? 'selected' : '';
        const isDisabled = stk.quantityLeft <= 0 ? 'disabled' : '';
        html += `<option value="stock:${stk.id}" data-meta="stock_item" data-stock-id="${stk.id}" data-stock-name="${stk.name.replace(/"/g,'&quot;')}" data-sell-price="${stk.sellingPrice}" data-qty-left="${stk.quantityLeft}" data-unit="${stk.unit}" ${isSelected} ${isDisabled}>🏷 ${stk.name}${qtyLabel} — ₦${stk.sellingPrice.toLocaleString(undefined,{minimumFractionDigits:2})}/${stk.unit}</option>`;
      });
      html += `</optgroup>`;
    }

    return html;
  }

  function _refreshItemRowLabels() {
    const rows = document.querySelectorAll("#payment-items-container .pay-item-row");
    rows.forEach((r, idx) => {
      const titleEl = r.querySelector(".pay-item-row-title");
      if (titleEl) {
        titleEl.innerHTML = `<i class="fas fa-tag" style="color:var(--sky)"></i> Fee Item #${idx + 1}`;
      }
    });
  }

  function addPaymentItemRow(defaultData = {}) {
    const container = document.getElementById("payment-items-container");
    if (!container) return;
    const studentId = document.getElementById("pay-student-id")?.value;
    const student = studentId ? TenderCareDB.getStudentById(studentId) : null;
    const studentClass = student?.currentClass || "";

    _paymentItemCounter++;
    const rowId = `pay-item-row-${Date.now()}-${_paymentItemCounter}`;
    const row = document.createElement("div");
    row.className = "pay-item-row";
    row.id = rowId;
    row.style.cssText = "background:#f8fafc;border:1px solid #cbd5e1;border-radius:8px;padding:12px;margin-bottom:10px;position:relative;";

    const catsOptions = _buildCategorySelectOptions(studentClass, defaultData.category || "");

    row.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
        <span style="font-size:11px;font-weight:700;color:#475569;text-transform:uppercase;letter-spacing:.5px" class="pay-item-row-title">
          <i class="fas fa-tag" style="color:var(--sky)"></i> Fee Item
        </span>
        <button type="button" class="btn-icon btn-danger btn-sm" onclick="TenderCareApp.removePaymentItemRow('${rowId}')" title="Remove this item" style="width:26px;height:26px">
          <i class="fas fa-times"></i>
        </button>
      </div>
      <div class="form-row" style="margin-bottom:8px">
        <div class="form-group" style="flex:2">
          <label class="form-label" style="font-weight:600">Category *</label>
          <select class="form-control pay-item-category" required onchange="TenderCareApp.onPaymentItemCategoryChange(this)">
            ${catsOptions}
          </select>
        </div>
        <div class="form-group" style="flex:1">
          <label class="form-label" style="font-weight:700;color:green">Amount (₦) *</label>
          <input type="text" class="form-control pay-item-amount" inputmode="decimal" required placeholder="0.00" style="border-color:#86efac;font-weight:700;color:green" oninput="TenderCareApp.updatePaymentItemsSummary()">
        </div>
      </div>
      <div class="form-group full" style="margin-bottom:6px">
        <label class="form-label">Description / Specific Details</label>
        <input type="text" class="form-control pay-item-desc" placeholder="e.g. Uniform (2 shirts, 1 trouser), Friday wear, SS3 Mock Exam fee, etc.">
      </div>
      <div class="pay-item-meta"></div>
    `;

    container.appendChild(row);

    const amountInput = row.querySelector(".pay-item-amount");
    bindCurrencyInput(amountInput);

    const catSel = row.querySelector(".pay-item-category");
    if (defaultData.category) {
      catSel.value = defaultData.category;
    }
    if (defaultData.amount) {
      amountInput.value = formatAmount(defaultData.amount, true);
    }
    if (defaultData.description) {
      const descInput = row.querySelector(".pay-item-desc");
      if (descInput) descInput.value = defaultData.description;
    }

    onPaymentItemCategoryChange(catSel, defaultData);
    updatePaymentItemsSummary();
    _refreshItemRowLabels();
    return row;
  }

  function removePaymentItemRow(rowId) {
    const container = document.getElementById("payment-items-container");
    if (!container) return;
    const rows = container.querySelectorAll(".pay-item-row");
    if (rows.length <= 1) {
      showToast("A receipt must contain at least one fee item.", "warning");
      return;
    }
    const target = document.getElementById(rowId);
    if (target) target.remove();
    updatePaymentItemsSummary();
    _refreshItemRowLabels();
  }

  function onPaymentItemCategoryChange(catSel, defaultData = {}) {
    if (!catSel) return;
    const row = catSel.closest(".pay-item-row");
    if (!row) return;

    const selected = catSel.options[catSel.selectedIndex];
    const metaType = selected?.dataset?.meta || "";
    const defaultAmt = selected?.dataset?.amount;
    const amountInput = row.querySelector(".pay-item-amount");
    const descInput = row.querySelector(".pay-item-desc");

    // Auto-fill official fee amount if defined and amount input is empty or 0
    if (defaultAmt && (!amountInput.value || parseAmount(amountInput.value) === 0)) {
      amountInput.value = formatAmount(Number(defaultAmt), true);
    }

    // Auto-suggest description if description is currently empty
    if (descInput && !descInput.value && selected && selected.value) {
      if (selected.value === "bus_fee") descInput.placeholder = "e.g. Round trip (Morning & Afternoon) — Route/Bus Stop";
      else if (selected.value === "sport") descInput.placeholder = "e.g. Sport wear house color / jersey";
      else if (selected.value === "uniform") descInput.placeholder = "e.g. 2 sets complete uniform & day socks";
      else if (selected.value === "textbook") descInput.placeholder = "e.g. Mathematics, English & Science textbooks";
      else if (selected.value === "exercise_books") descInput.placeholder = "e.g. 10 copies 60 leaves";
    }

    const metaContainer = row.querySelector(".pay-item-meta");
    if (!metaContainer) return;

    if (metaType === "daycare") {
      const cycles = window.DAYCARE_BILLING_CYCLES || [];
      const today = new Date().toISOString().split("T")[0];
      const activeCycle = cycles.find(c => today >= c.startDate && today <= c.endDate) || cycles[0];

      const optionsHtml = cycles.map(c => {
        const isCurrent = defaultData.cycleId ? c.id === defaultData.cycleId : (c.id === activeCycle?.id);
        return `<option value="${c.label}" data-term="${c.term}" ${isCurrent ? 'selected' : ''}>${c.label} [${c.term}]</option>`;
      }).join("");

      metaContainer.innerHTML = `
        <div style="background:#f0fdfa;border:1px solid #99f6e4;border-radius:6px;padding:8px 10px">
          <label class="form-label" style="color:#0f766e;font-weight:700">📅 Daycare Monthly Billing Cycle <span style="color:red">*</span></label>
          <select class="form-control pay-item-daycare-month" required style="border-color:#5eead4;background:#fff;font-weight:600">
            <option value="">— Select Billing Cycle —</option>
            ${optionsHtml}
          </select>
          <div style="font-size:11px;color:#0f766e;margin-top:4px">
            <i class="fas fa-calendar-check"></i> Resumption cycle: 14th of month to 13th of next month
          </div>
        </div>`;

      const daycareMonthSel = metaContainer.querySelector(".pay-item-daycare-month");
      if (daycareMonthSel) {
        daycareMonthSel.onchange = () => {
          const opt = daycareMonthSel.options[daycareMonthSel.selectedIndex];
          const term = opt?.dataset?.term;
          const termSel = document.getElementById("pay-term");
          if (termSel && (term === "1st Term" || term === "2nd Term" || term === "3rd Term")) {
            termSel.value = term;
          }
        };
      }
    } else if (metaType === "sport") {
      metaContainer.innerHTML = `
        <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px;padding:8px 10px">
          <label class="form-label" style="font-weight:600">Sport Wear Colour</label>
          <select class="form-control pay-item-sport-color">
            <option value="">Select Colour</option>
            ${["Blue","Red","Yellow","Green","White","Purple","Orange","Black"].map(c => `<option>${c}</option>`).join("")}
          </select>
        </div>`;
    } else if (metaType === "exercise_books") {
      metaContainer.innerHTML = `
        <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px;padding:8px 10px;display:grid;grid-template-columns:1fr 1fr;gap:10px">
          <div>
            <label class="form-label" style="font-weight:600">Book Type (Leaves)</label>
            <select class="form-control pay-item-leaves">
              ${["20 Leaves","40 Leaves","60 Leaves","80 Leaves","2A","2B","3B","Higher Education"].map(l => `<option>${l}</option>`).join("")}
            </select>
          </div>
          <div>
            <label class="form-label" style="font-weight:600">Quantity</label>
            <input type="number" class="form-control pay-item-qty" min="1" value="1">
          </div>
        </div>`;
    } else if (metaType === "stationery") {
      metaContainer.innerHTML = `
        <div style="background:#f0fdf4;border:1px solid #86efac;border-radius:8px;padding:10px 12px">
          <label class="form-label" style="font-weight:700;color:#15803d">📝 Stationery Details</label>
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px">
            ${["HB Pencil","Biro (Blue)","Biro (Black)","Biro (Red)","20 Leaves Book","40 Leaves Book","60 Leaves Book","80 Leaves Book","Ruler","Eraser","Math Set","Sharpener","Crayon Pack","Colour Pencils","A4 Paper Ream"].map(item =>
              `<button type="button" class="btn-sm" style="background:#dcfce7;color:#15803d;border:1px solid #86efac;border-radius:14px;padding:3px 10px;font-size:11px;cursor:pointer" onclick="TenderCareApp.quickPickStationery(this, '${item.replace(/'/g,"\\'")}')">+ ${item}</button>`
            ).join("")}
          </div>
          <input type="text" class="form-control pay-item-stationery-desc" placeholder="e.g. HB Pencil ×10, Blue Biro ×5, 40 Leaves ×6 — type or use quick-pick above" style="font-size:12.5px">
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px">
            <div>
              <label class="form-label" style="font-size:11px;font-weight:600">Quantity (units)</label>
              <input type="number" class="form-control pay-item-stationery-qty" min="1" value="1" placeholder="1">
            </div>
            <div style="display:flex;align-items:flex-end">
              <span style="font-size:11px;color:#64748b;padding-bottom:8px"><i class="fas fa-info-circle"></i> Describe items clearly for stock record</span>
            </div>
          </div>
        </div>`;
    } else if (metaType === "stock_item") {
      // Stock item selected from inventory
      const opt = selected;
      const stockId     = opt?.dataset?.stockId || "";
      const stockName   = opt?.dataset?.stockName || "";
      const sellPrice   = Number(opt?.dataset?.sellPrice || 0);
      const qtyLeft     = Number(opt?.dataset?.qtyLeft || 0);
      const unit        = opt?.dataset?.unit || "piece";

      // Auto-fill selling price
      if (!amountInput.value || parseAmount(amountInput.value) === 0) {
        amountInput.value = formatAmount(sellPrice, true);
      }
      if (descInput && !descInput.value) {
        descInput.value = stockName;
        descInput.placeholder = `e.g. ${stockName} — specify size/colour if applicable`;
      }

      metaContainer.innerHTML = `
        <div style="background:#f5f3ff;border:1px solid #c4b5fd;border-radius:8px;padding:10px 12px" data-stock-id="${stockId}">
          <label class="form-label" style="font-weight:700;color:#6d28d9">📦 Stock Item: ${stockName}</label>
          <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;margin-top:6px">
            <div>
              <label class="form-label" style="font-size:11px;font-weight:600">Quantity to Sell *</label>
              <input type="number" class="form-control pay-item-stock-qty" min="1" max="${qtyLeft}" value="1" oninput="TenderCareApp.onStockItemQtyChange(this, ${sellPrice})" style="border-color:#a78bfa;font-weight:700">
            </div>
            <div>
              <label class="form-label" style="font-size:11px;font-weight:600">Unit Price</label>
              <div style="padding:7px 10px;background:#fff;border:1px solid #ddd6fe;border-radius:6px;font-weight:700;color:#6d28d9">₦${formatAmount(sellPrice, true)}</div>
            </div>
            <div>
              <label class="form-label" style="font-size:11px;font-weight:600">Stock Available</label>
              <div style="padding:7px 10px;background:#fff;border:1px solid ${qtyLeft <= 5 ? '#fca5a5' : '#ddd6fe'};border-radius:6px;font-weight:700;color:${qtyLeft <= 5 ? '#dc2626' : '#15803d'}">${qtyLeft} ${unit}(s)</div>
            </div>
          </div>
          ${qtyLeft <= 5 ? `<div style="background:#fef2f2;border:1px solid #fca5a5;border-radius:6px;padding:6px 10px;font-size:11px;color:#b91c1c;margin-top:6px"><i class="fas fa-exclamation-triangle"></i> Low stock warning — only ${qtyLeft} unit(s) remaining</div>` : ''}
          <input type="hidden" class="pay-item-stock-id" value="${stockId}">
          <input type="hidden" class="pay-item-stock-unit-price" value="${sellPrice}">
        </div>`;
    } else if (metaType === "bus_fare") {
      metaContainer.innerHTML = `
        <div style="background:#fffbeb;border:1px solid #fde68a;border-radius:6px;padding:8px 10px" class="form-row">
          <div>
            <label class="form-label" style="color:#b45309;font-weight:700">🚌 Bus Trip Coverage (Optional)</label>
            <select class="form-control pay-item-bus-trip">
              <option value="">Round Trip (Morning &amp; Afternoon)</option>
              <option value="Morning Only (Pick-up)">Morning Only (Pick-up)</option>
              <option value="Afternoon Only (Drop-off)">Afternoon Only (Drop-off)</option>
              <option value="Round Trip (Both Ways)">Round Trip (Both Ways)</option>
            </select>
          </div>
          <div>
            <label class="form-label" style="color:#b45309;font-weight:700">Route / Stop (Optional)</label>
            <input type="text" class="form-control pay-item-bus-route" placeholder="e.g. Route A / Main Gate / Estate">
          </div>
        </div>`;
    } else if (metaType === "textbook") {
      metaContainer.innerHTML = `
        <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px;padding:8px 10px">
          <label class="form-label" style="font-weight:600">Subject / Textbook Title</label>
          <input type="text" class="form-control pay-item-textbook" placeholder="e.g. Further Mathematics, Biology, Chemistry...">
        </div>`;
    } else {
      metaContainer.innerHTML = "";
    }

    updatePaymentItemsSummary();
  }

  // ── Stock item qty → auto-update amount ──────────────────────────────────
  function onStockItemQtyChange(qtyInput, unitPrice) {
    const row = qtyInput.closest(".pay-item-row");
    if (!row) return;
    const qty = Math.max(1, parseInt(qtyInput.value) || 1);
    const total = Math.round(qty * unitPrice * 100) / 100;
    const amountInput = row.querySelector(".pay-item-amount");
    if (amountInput) {
      amountInput.value = formatAmount(total, true);
    }
    updatePaymentItemsSummary();
  }

  // ── Stationery quick-pick chip appends to description field ──────────────
  function quickPickStationery(btnEl, itemName) {
    const row = btnEl.closest(".pay-item-row");
    if (!row) return;
    const descEl = row.querySelector(".pay-item-stationery-desc");
    if (!descEl) return;
    const current = descEl.value.trim();
    descEl.value = current ? `${current}, ${itemName} ×1` : `${itemName} ×1`;
    descEl.focus();
  }

  function updatePaymentItemsSummary() {
    const rows = document.querySelectorAll("#payment-items-container .pay-item-row");
    let totalAmt = 0;
    let tuitionAmt = 0;

    rows.forEach(r => {
      const amt = parseAmount(r.querySelector(".pay-item-amount")?.value) || 0;
      totalAmt += amt;
      const catVal = r.querySelector(".pay-item-category")?.value;
      const catText = r.querySelector(".pay-item-category")?.selectedOptions?.[0]?.text || "";
      if (catVal === "school_fees" || catVal === "daycare_fee" || /school fee|tuition|day care|creche/i.test(catText)) {
        tuitionAmt += amt;
      }
    });

    _setText("pay-items-total-display", "₦" + formatAmount(totalAmt, true));

    const studentId = document.getElementById("pay-student-id")?.value;
    const student = studentId ? TenderCareDB.getStudentById(studentId) : null;
    const currentArrears = Number(student?.arrears) || 0;
    const arrearsDeducted = Math.min(currentArrears, tuitionAmt);
    const termFeePaid = Math.round((tuitionAmt - arrearsDeducted) * 100) / 100;
    const otherFees = Math.max(0, Math.round((totalAmt - tuitionAmt) * 100) / 100);

    const previewEl = document.getElementById("pay-items-arrears-preview");
    if (previewEl) {
      if (tuitionAmt > 0) {
        previewEl.innerHTML = `
          <div><span style="color:#b45309;font-weight:700">₦${formatAmount(arrearsDeducted, true)}</span> to Arrears</div>
          <div><span style="color:green;font-weight:700">₦${formatAmount(termFeePaid, true)}</span> to Term Fees</div>
          ${otherFees > 0 ? `<div><span style="color:#0f766e;font-weight:700">₦${formatAmount(otherFees, true)}</span> to Other Fees</div>` : ''}
        `;
      } else if (totalAmt > 0) {
        previewEl.innerHTML = `<div><span style="color:#0f766e;font-weight:700">₦${formatAmount(totalAmt, true)}</span> to Other / Non-tuition Fees</div>`;
      } else {
        previewEl.innerHTML = `<span style="color:#64748b">Add fee items and amounts above</span>`;
      }
    }
  }

  function openRecordPayment(studentId) {
    const student = TenderCareDB.getStudentById(studentId);
    if (!student) return;

    const bal = TenderCareDB.getStudentBalance(studentId);

    _setText("pay-modal-student-name",  student.firstName + " " + student.lastName);
    _setText("pay-modal-student-class", student.currentClass);
    _setText("pay-modal-student-reg",   student.regNo);

    const arrearsInfoEl = document.getElementById("pay-modal-arrears-info");
    if (arrearsInfoEl) {
      arrearsInfoEl.style.display = "block";
      arrearsInfoEl.innerHTML = `
        <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap">
          <div><b>Arrears Outstanding:</b> <span style="color:#b45309;font-weight:700">₦${formatAmount(bal.arrearsBalance, true)}</span></div>
          <div><b>Term Fee Remaining:</b> <span style="color:#b91c1c;font-weight:700">₦${formatAmount(bal.termFeeBalance, true)}</span></div>
          <div><b>Total Remaining to Pay:</b> <span style="color:#6d28d9;font-weight:800">₦${formatAmount(bal.totalOutstanding, true)}</span></div>
        </div>
        ${bal.arrearsBalance > 0 ? `<div style="margin-top:6px;font-size:11.5px;color:#856404"><i class="fas fa-info-circle"></i> Note: For school fees, payments are automatically credited to outstanding arrears first before term fees.</div>` : ''}
      `;
    }

    // Class Fee Schedule & Payment Checklist for JSS 3 and SSS 3
    const classFeesContainer = document.getElementById("pay-modal-class-fees");
    if (classFeesContainer) {
      const isSS3 = /sss\s*3|ss\s*3/i.test(student.currentClass);
      const isJSS3 = /jss\s*3/i.test(student.currentClass);
      const studentPayments = TenderCareDB.getPayments({ studentId });
      const specialCats = TenderCareDB.getFeeCategories(student.currentClass).filter(c => c.forClass);

      if (isSS3 || isJSS3) {
        let itemsHtml = specialCats.map(cat => {
          const totalPaidForCat = TenderCareDB.getStudentCatPaidTotal(studentPayments, cat);
          const isPaid = totalPaidForCat > 0;
          const isCleared = cat.defaultAmount ? (totalPaidForCat >= cat.defaultAmount) : isPaid;
          const priceLabel = cat.defaultAmount ? `₦${cat.defaultAmount.toLocaleString()}` : 'Optional/Flexible';

          let statusBadge = '';
          let bg = '#fff';
          let border = '#e2e8f0';
          let icon = '<i class="fas fa-circle-notch text-slate-400" style="color:#94a3b8"></i>';

          if (isCleared) {
            bg = '#ecfdf5';
            border = '#a7f3d0';
            icon = '<i class="fas fa-check-circle" style="color:#059669"></i>';
            statusBadge = `<span style="font-weight:700;color:#059669">✓ Paid ₦${formatAmount(totalPaidForCat, true)}</span>`;
          } else if (isPaid && cat.defaultAmount) {
            bg = '#fffbeb';
            border = '#fde68a';
            icon = '<i class="fas fa-adjust" style="color:#d97706"></i>';
            const balRemaining = cat.defaultAmount - totalPaidForCat;
            statusBadge = `<span style="font-weight:700;color:#b45309">₦${formatAmount(totalPaidForCat, true)} (Bal: ₦${formatAmount(balRemaining, true)})</span>`;
          } else {
            statusBadge = `<span style="font-weight:700;color:#dc2626">Pending</span>`;
          }

          return `
            <div style="display:flex;align-items:center;justify-content:space-between;padding:6px 10px;background:${bg};border:1px solid ${border};border-radius:8px;font-size:12px;margin-bottom:5px">
              <div style="display:flex;align-items:center;gap:6px">
                <span style="font-size:13px">${icon}</span>
                <span style="font-weight:600;color:#1e293b">${cat.name}</span>
                <span style="color:#64748b;font-size:11px">(${priceLabel})</span>
              </div>
              <div style="display:flex;align-items:center;gap:8px">
                ${statusBadge}
                <button type="button" class="btn-sm" style="padding:2px 8px;font-size:10.5px;background:#0f766e;color:#fff;border:none;border-radius:5px;cursor:pointer" onclick="TenderCareApp.quickSelectPaymentCategory('${cat.id}')">Select</button>
              </div>
            </div>`;
        }).join("");

        classFeesContainer.innerHTML = `
          <div style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:10px;padding:10px 12px">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
              <span style="font-size:11.5px;font-weight:700;color:#0f766e;text-transform:uppercase;letter-spacing:.5px">
                <i class="fas fa-clipboard-list mr-1"></i> ${isSS3 ? 'SSS 3 Examination &amp; Logistics Schedule' : 'JSS 3 BECE Fee Schedule'}
              </span>
              <span style="font-size:11px;color:#64748b">Click "Select" to quickly populate</span>
            </div>
            ${itemsHtml}
          </div>`;
      } else if (/day\s*care|creche/i.test(student.currentClass)) {
        const studentPayments = TenderCareDB.getPayments({ studentId });
        const cycles = window.DAYCARE_BILLING_CYCLES || [];

        let itemsHtml = cycles.map(c => {
          let paidAmount = 0;
          let isPaid = false;
          studentPayments.forEach(p => {
            if (!p) return;
            if (Array.isArray(p.items) && p.items.length > 0) {
              p.items.forEach(it => {
                if (it.category === "daycare_fee" && (it.details?.month === c.label || it.details?.month === c.id || (it.categoryName || '').includes(c.id))) {
                  isPaid = true;
                  paidAmount += Number(it.amount) || 0;
                }
              });
            } else if (p.category === "daycare_fee" && (p.details?.month === c.label || p.details?.month === c.id || (p.categoryName || '').includes(c.id))) {
              isPaid = true;
              paidAmount += Number(p.amount) || 0;
            }
          });
          return `
            <div style="display:flex;align-items:center;justify-content:space-between;padding:5px 9px;background:${isPaid ? '#ecfdf5' : '#fff'};border:1px solid ${isPaid ? '#a7f3d0' : '#ccfbf1'};border-radius:6px;font-size:11.5px">
              <div style="display:flex;align-items:center;gap:6px">
                <span style="color:${isPaid ? '#059669' : '#0f766e'};font-size:12px"><i class="fas ${isPaid ? 'fa-check-circle' : 'fa-calendar-alt'}"></i></span>
                <div>
                  <div style="font-weight:700;color:${isPaid ? '#065f46' : '#0f766e'}">${c.id}</div>
                  <div style="font-size:10px;color:#64748b">${c.shortLabel.replace(c.id + ' ', '')}</div>
                </div>
              </div>
              <div>
                ${isPaid
                  ? `<span style="font-weight:700;color:#059669;font-size:11px">✓ Paid</span>`
                  : `<button type="button" class="btn-sm" style="padding:2px 8px;font-size:10.5px;background:#0f766e;color:#fff;border:none;border-radius:5px;cursor:pointer" onclick="TenderCareApp.quickSelectDaycareCycle('${c.id}')">Pay ${c.id}</button>`
                }
              </div>
            </div>`;
        }).join("");

        classFeesContainer.innerHTML = `
          <div style="background:#f0fdfa;border:1px solid #99f6e4;border-radius:10px;padding:10px 12px;margin-bottom:8px">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
              <span style="font-size:11.5px;font-weight:700;color:#0f766e;text-transform:uppercase;letter-spacing:.5px">
                <i class="fas fa-calendar-check mr-1"></i> Day Care Monthly Cycles (14 Sep 2026 Resumption)
              </span>
              <span style="font-size:11px;color:#0f766e">Click "Pay" to record cycle payment</span>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">
              ${itemsHtml}
            </div>
          </div>`;
      } else {
        classFeesContainer.innerHTML = "";
      }
    }

    const form = document.getElementById("payment-form");
    if (form) form.reset();
    document.getElementById("pay-student-id").value = studentId;

    // Reset items container and add initial row
    const itemsContainer = document.getElementById("payment-items-container");
    if (itemsContainer) {
      itemsContainer.innerHTML = "";
      const isDayCare = /day\s*care|creche/i.test(student.currentClass);
      addPaymentItemRow({ category: isDayCare ? "daycare_fee" : "school_fees" });
    }

    const dateEl = document.getElementById("pay-date");
    if (dateEl) dateEl.value = new Date().toISOString().split("T")[0];

    updatePaymentItemsSummary();
    openModal("modal-record-payment");
  }

  let _isSubmittingPayment = false;
  function handlePaymentSubmit(e) {
    e.preventDefault();
    if (_isSubmittingPayment) return;
    const form = e.target;
    const submitBtn = form.querySelector("button[type='submit']");
    const origBtnHtml = submitBtn ? submitBtn.innerHTML : "";
    _isSubmittingPayment = true;
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerHTML = `<i class="fas fa-spinner fa-spin"></i> Recording Payment...`;
    }

    try {
      const studentId  = form.querySelector("#pay-student-id").value;
      const student    = TenderCareDB.getStudentById(studentId);
      if (!student) return showAlert("Student not found.");

      const rowEls = form.querySelectorAll("#payment-items-container .pay-item-row");
      if (!rowEls.length) return showAlert("Please add at least one fee item to the payment.");

      const items = [];
      const stockLinkedItems = []; // inventory links to decrement after save
      for (let i = 0; i < rowEls.length; i++) {
        const row = rowEls[i];
        const catSel = row.querySelector(".pay-item-category");
        const catId = catSel?.value;
        if (!catId) return showAlert(`Please select a fee category for item #${i + 1}.`);

        const metaType = catSel.options[catSel.selectedIndex]?.dataset?.meta || "";
        const rawText  = catSel.options[catSel.selectedIndex]?.text || catId;
        const catName  = rawText.replace(/^[\u{1F4D8}\u{1F393}\u{1F3F7}]\s*/u, '').split(' —')[0].split(' [')[0].trim();
        const amount = parseAmount(row.querySelector(".pay-item-amount")?.value);
        if (!amount || amount <= 0) return showAlert(`Please enter a valid amount for item #${i + 1} (${catName}).`);

        let itemDesc = (row.querySelector(".pay-item-desc")?.value || "").trim();

        // Collect item-specific meta details
        let details = {};
        const daycareMonth = row.querySelector(".pay-item-daycare-month")?.value;
        if (catId === "daycare_fee") {
          if (!daycareMonth) return showAlert(`Please select the month covered for Daycare Fee (item #${i + 1}).`);
          details.month = daycareMonth;
          if (!itemDesc) itemDesc = `Month: ${daycareMonth}`;
        }

        const sportColor = row.querySelector(".pay-item-sport-color")?.value;
        if (sportColor) {
          details.colour = sportColor;
          if (!itemDesc) itemDesc = `Colour: ${sportColor}`;
        }

        const leaves = row.querySelector(".pay-item-leaves")?.value;
        const qty = row.querySelector(".pay-item-qty")?.value;
        if (leaves || qty) {
          details.leaves = leaves;
          details.qty = qty;
          if (!itemDesc) itemDesc = `${qty || 1} copy (${leaves || ''})`;
        }

        const book = row.querySelector(".pay-item-textbook")?.value?.trim();
        if (book) {
          details.bookTitle = book;
          if (!itemDesc) itemDesc = book;
        }

        // Optional Bus Fare route/trip metadata
        const busTrip  = row.querySelector(".pay-item-bus-trip")?.value?.trim();
        const busRoute = row.querySelector(".pay-item-bus-route")?.value?.trim();
        if (catId === "bus_fee" && (busTrip || busRoute)) {
          if (busTrip) details.tripType = busTrip;
          if (busRoute) details.route = busRoute;
          if (!itemDesc) itemDesc = [busTrip, busRoute].filter(Boolean).join(" — ");
        }

        // Stationery item
        const statDesc = row.querySelector(".pay-item-stationery-desc")?.value?.trim();
        const statQty  = row.querySelector(".pay-item-stationery-qty")?.value;
        if (metaType === "stationery") {
          details.stationeryDesc = statDesc || "";
          details.qty = statQty || "1";
          if (!itemDesc) itemDesc = statDesc || "Stationery items";
        }

        // Stock inventory item — queue for linked sale
        const stockId        = row.querySelector(".pay-item-stock-id")?.value;
        const stockUnitPrice = Number(row.querySelector(".pay-item-stock-unit-price")?.value || 0);
        const stockQty       = parseInt(row.querySelector(".pay-item-stock-qty")?.value || "1");
        if (metaType === "stock_item" && stockId) {
          const stockItem = TenderCareDB.getStockById(stockId);
          if (!stockItem) return showAlert(`Stock item not found for item #${i + 1}. Please refresh and try again.`);
          if (stockItem.quantityLeft < stockQty) return showAlert(`Insufficient stock for "${stockItem.name}". Only ${stockItem.quantityLeft} ${stockItem.unit}(s) available.`);
          stockLinkedItems.push({ stockId, stockQty, stockUnitPrice, stockName: stockItem.name });
          details.stockId  = stockId;
          details.stockQty = stockQty;
          if (!itemDesc) itemDesc = `${stockItem.name} ×${stockQty}`;
        }

        const finalCatId   = metaType === "stock_item" ? "stock_item" : catId;
        const finalCatName = metaType === "stock_item"
          ? `Store: ${catName}`
          : (catId === "daycare_fee" && details.month) ? `${catName} — ${details.month}` : catName;

        items.push({
          category:     finalCatId,
          categoryName: finalCatName,
          description:  itemDesc,
          amount,
          details
        });
      }

      const totalAmount = items.reduce((s, it) => s + it.amount, 0);

      const payment = {
        studentId,
        studentName:  `${student.firstName} ${student.lastName}`,
        studentClass: student.currentClass,
        items,
        amount:        totalAmount,
        paymentMethod: form.querySelector("#pay-method").value,
        reference:     form.querySelector("#pay-reference")?.value?.trim() || "",
        session:       TenderCareDB.getConfig()?.currentSession || "2026/2027",
        term:          form.querySelector("#pay-term").value,
        date:          form.querySelector("#pay-date").value,
        status:        "Confirmed"
      };

      const saved = TenderCareDB.addPayment(payment);

      // ── Create linked stock sales (decrement inventory) ──────────────────
      if (stockLinkedItems.length > 0) {
        stockLinkedItems.forEach(si => {
          TenderCareDB.recordStockSale({
            stockId:         si.stockId,
            quantity:        si.stockQty,
            sellingPrice:    si.stockUnitPrice,
            date:            payment.date,
            term:            payment.term,
            studentId:       payment.studentId,
            studentName:     payment.studentName,
            studentClass:    payment.studentClass,
            paymentMethod:   payment.paymentMethod,
            notes:           `Linked to receipt ${saved.receiptNo}`,
            isPaymentLinked: true,
            paymentId:       saved.id
          });
        });
      }
      closeModal("modal-record-payment");
      loadDashboard();
      loadPaymentsTab();
      loadLearnersTab();
      loadOverviewTab();
      loadClassHub();

      const arrearsMsg = saved.arrearsDeducted > 0
        ? ` | ₦${formatAmount(saved.arrearsDeducted, true)} applied to arrears, ₦${formatAmount(saved.termFeePaid, true)} to term fee`
        : "";
      showToast(`✓ Payment of ₦${formatAmount(saved.amount, true)} recorded (${saved.itemCount || items.length} item(s))${arrearsMsg}`, "success");
    } finally {
      setTimeout(() => {
        _isSubmittingPayment = false;
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.innerHTML = origBtnHtml;
        }
      }, 1000);
    }

    setTimeout(() => TenderCareReports.printReceipt(saved.id), 600);
  }

  // ── LOG EXPENSE MODAL ─────────────────────────────────────────────────────
  let _expenseItemCounter = 0;

  function openLogExpenseModal() {
    const form = document.getElementById("expense-form");
    if (form) form.reset();
    const dateEl = document.getElementById("exp-date");
    if (dateEl) dateEl.value = new Date().toISOString().split("T")[0];

    const container = document.getElementById("expense-items-container");
    if (container) {
      container.innerHTML = "";
      _expenseItemCounter = 0;
      addExpenseItemRow();
    }
    openModal("modal-log-expense");
  }

  function addExpenseItemRow(defaultData = {}) {
    const container = document.getElementById("expense-items-container");
    if (!container) return;
    _expenseItemCounter++;
    const rowId = `exp-item-row-${Date.now()}-${_expenseItemCounter}`;
    const row = document.createElement("div");
    row.className = "exp-item-row";
    row.id = rowId;
    row.style.cssText = "background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:12px;margin-bottom:10px;position:relative;";

    row.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">
        <span style="font-size:11px;font-weight:700;color:#475569;text-transform:uppercase;letter-spacing:.5px" class="exp-item-row-title">
          <i class="fas fa-file-invoice" style="color:crimson"></i> Expense Item #${_expenseItemCounter}
        </span>
        <button type="button" class="btn-icon btn-danger btn-sm" onclick="TenderCareApp.removeExpenseItemRow('${rowId}')" title="Remove this item" style="width:26px;height:26px">
          <i class="fas fa-times"></i>
        </button>
      </div>
      <div class="form-row" style="margin-bottom:8px">
        <div class="form-group" style="flex:2">
          <label class="form-label" style="font-weight:600">Description / Title *</label>
          <input type="text" class="form-control exp-item-desc" required placeholder="e.g. Generator Diesel, Teaching materials, Lab supplies…" value="${defaultData.description || ''}">
        </div>
        <div class="form-group" style="flex:1.2">
          <label class="form-label" style="font-weight:600">Category *</label>
          <select class="form-control exp-item-cat" required>
            <option value="Utilities">Utilities</option>
            <option value="Staff Payroll">Staff Payroll</option>
            <option value="Welfare">Welfare</option>
            <option value="Loan">Loan</option>
            <option value="Maintenance">Maintenance</option>
            <option value="Security">Security</option>
            <option value="Administration">Administration</option>
            <option value="Transport">Transport</option>
            <option value="Entertainment">Entertainment</option>
            <option value="Marketing">Marketing</option>
            <option value="Infrastructure">Infrastructure</option>
            <option value="Laboratory">Laboratory</option>
            <option value="Examination">Examination</option>
            <option value="Events">Events</option>
            <option value="Others">Others</option>
          </select>
        </div>
      </div>
      <div class="form-row">
        <div class="form-group" style="flex:1.5">
          <label class="form-label" style="font-weight:700;color:#0f766e">
            <i class="fas fa-wallet"></i> Charge Against Revenue / Account *
          </label>
          <select class="form-control exp-item-section" required onchange="TenderCareApp.updateExpenseItemsSummary()">
            <option value="general">🏛 General / Central Account</option>
            <option value="primary">🧒 Primary School Account</option>
            <option value="junior">📖 Junior College Account</option>
            <option value="senior">🎓 Senior College Account</option>
          </select>
        </div>
        <div class="form-group" style="flex:1">
          <label class="form-label" style="font-weight:700;color:crimson">Amount (₦) *</label>
          <input type="text" class="form-control exp-item-amount" inputmode="decimal" required placeholder="0.00" style="border-color:#fca5a5;font-weight:700;color:crimson" oninput="TenderCareApp.updateExpenseItemsSummary()">
        </div>
      </div>
    `;

    container.appendChild(row);

    const amountInput = row.querySelector(".exp-item-amount");
    bindCurrencyInput(amountInput);

    if (defaultData.category) {
      row.querySelector(".exp-item-cat").value = defaultData.category;
    }
    if (defaultData.section) {
      row.querySelector(".exp-item-section").value = defaultData.section;
    }
    if (defaultData.amount) {
      amountInput.value = formatAmount(defaultData.amount, true);
    }

    _refreshExpenseItemRowLabels();
    updateExpenseItemsSummary();
    return row;
  }

  function _refreshExpenseItemRowLabels() {
    const container = document.getElementById("expense-items-container");
    if (!container) return;
    const rows = container.querySelectorAll(".exp-item-row");
    rows.forEach((row, idx) => {
      const titleEl = row.querySelector(".exp-item-row-title");
      if (titleEl) {
        titleEl.innerHTML = `<i class="fas fa-file-invoice" style="color:crimson"></i> Expense Item #${idx + 1}`;
      }
    });
  }

  function removeExpenseItemRow(rowId) {
    const container = document.getElementById("expense-items-container");
    if (!container) return;
    const rows = container.querySelectorAll(".exp-item-row");
    if (rows.length <= 1) {
      showToast("At least one expense item is required.", "warning");
      return;
    }
    const target = document.getElementById(rowId);
    if (target) target.remove();
    _refreshExpenseItemRowLabels();
    updateExpenseItemsSummary();
  }

  function updateExpenseItemsSummary() {
    const container = document.getElementById("expense-items-container");
    if (!container) return;
    const rows = container.querySelectorAll(".exp-item-row");

    let total = 0;
    const perAccount = { general: 0, primary: 0, junior: 0, senior: 0 };
    const accountShortNames = { general: "General", primary: "Primary", junior: "Junior", senior: "Senior" };

    rows.forEach(row => {
      const amt = parseAmount(row.querySelector(".exp-item-amount")?.value || 0);
      const sec = row.querySelector(".exp-item-section")?.value || "general";
      total += amt;
      perAccount[sec] = (perAccount[sec] || 0) + amt;
    });

    _setText("exp-items-total-display", "₦" + formatAmount(total, true));

    const breakdownParts = Object.entries(perAccount)
      .filter(([, v]) => v > 0)
      .map(([k, v]) => `<b>${accountShortNames[k]}:</b> ₦${formatAmount(v, true)}`);

    const breakdownEl = document.getElementById("exp-items-account-breakdown");
    if (breakdownEl) {
      breakdownEl.innerHTML = breakdownParts.length
        ? `${breakdownParts.join(" &nbsp;|&nbsp; ")} <span style="color:#64748b">(${rows.length} item${rows.length === 1 ? '' : 's'})</span>`
        : `<span style="color:#64748b">${rows.length} item${rows.length === 1 ? '' : 's'}</span>`;
    }
  }

  function handleExpenseSubmit(e) {
    e.preventDefault();
    const container = document.getElementById("expense-items-container");
    if (!container) return;
    const rows = container.querySelectorAll(".exp-item-row");
    if (!rows.length) return showAlert("Please add at least one expense item.");

    const dateEl = document.getElementById("exp-date");
    const periodEl = document.getElementById("exp-period");
    const termEl = document.getElementById("exp-term");
    const methodEl = document.getElementById("exp-method");
    const notesEl = document.getElementById("exp-notes");

    const date = dateEl ? dateEl.value : new Date().toISOString().split("T")[0];
    const period = periodEl ? periodEl.value : "one_time";
    const term = termEl ? termEl.value : "1st Term";
    const paymentMethod = methodEl ? methodEl.value : "Bank Transfer";
    const sharedNotes = notesEl ? notesEl.value.trim() : "";

    const accountsMap = {
      general: "General / Central Account",
      primary: "Primary School Account",
      junior: "Junior College Account",
      senior: "Senior College Account"
    };

    const itemsToSave = [];
    const baseTime = Date.now();

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const desc = row.querySelector(".exp-item-desc")?.value.trim();
      const cat = row.querySelector(".exp-item-cat")?.value;
      const section = row.querySelector(".exp-item-section")?.value || "general";
      const amt = parseAmount(row.querySelector(".exp-item-amount")?.value);

      if (!desc) {
        return showAlert(`Please enter a description for Expense Item #${i + 1}.`);
      }
      if (!amt || amt <= 0) {
        return showAlert(`Please enter a valid amount for Expense Item #${i + 1} (${desc}).`);
      }

      itemsToSave.push({
        description: desc,
        category: cat,
        section,
        account: section,
        accountName: accountsMap[section] || "General / Central Account",
        amount: amt,
        period,
        date,
        session: TenderCareDB.getConfig()?.currentSession || "2026/2027",
        term,
        paymentMethod,
        notes: sharedNotes,
        batchId: rows.length > 1 ? `BATCH-${baseTime}` : "",
        itemCount: rows.length
      });
    }

    TenderCareDB.addExpenses(itemsToSave);
    closeModal("modal-log-expense");
    loadExpensesTab();
    loadOverviewTab();
    loadDashboard();

    const totalAmt = itemsToSave.reduce((s, it) => s + it.amount, 0);
    showToast(`✓ Successfully logged ${itemsToSave.length} expense item(s) totalling ₦${formatAmount(totalAmt, true)}`, "success");
  }

  function confirmDeleteExpense(id) {
    showConfirm("⚠️ Delete this expense record?<br><small>This action cannot be undone.</small>", () => {
      TenderCareDB.deleteExpense(id);
      loadExpensesTab();
      loadOverviewTab();
      showToast("Expense deleted.", "warning");
    });
  }

  function confirmDeleteStudent(id) {
    const s = TenderCareDB.getStudentById(id);
    if (!s) return;
    const payments = TenderCareDB.getPayments({ studentId: id });
    const totalPaid = payments.reduce((sum, p) => sum + Number(p.amount), 0);
    const paymentWarning = payments.length > 0
      ? `\n\n⚠ WARNING: This will also permanently DELETE ${payments.length} payment record(s) totalling ₦${totalPaid.toLocaleString(undefined, {minimumFractionDigits:2})}, and deduct that amount from general revenue.\n\nThis action is IRREVERSIBLE and is only for error correction.`
      : '\n\nNo payment records are linked to this learner.';
    const payWarn = payments.length > 0
      ? `<br><span style="color:#b91c1c;font-size:12px">⚠️ This will also DELETE ${payments.length} payment record(s) totalling ₦${totalPaid.toLocaleString(undefined,{minimumFractionDigits:2})} and deduct from revenue.</span>`
      : `<br><small style="color:#64748b">No payment records linked.</small>`;
    showConfirm(`⚠️ Delete learner profile?<br><strong>${s.firstName} ${s.lastName} (${s.regNo})</strong>${payWarn}<br><small>This is irreversible and should only be done to correct an error.</small>`, () => {
      TenderCareDB.deleteStudent(id);
      loadLearnersTab();
      loadDashboard();
      loadPaymentsTab();
      loadOverviewTab();
      loadClassHub();
      showToast(`Learner ${s.firstName} ${s.lastName} and all their records permanently deleted.`, "warning");
    });
  }

  function confirmDeletePayment(id) {
    const payments = TenderCareDB.getPayments();
    const p = payments.find(x => x.id === id);
    if (!p) return;
    showConfirm(`⚠️ Delete Payment Receipt?<br><strong>${p.receiptNo} — ₦${formatAmount(p.amount, true)}</strong><br>Student: ${p.studentName}<br><small style="color:#64748b">This removes the payment from all records and deducts from revenue. This cannot be undone.</small>`, () => {
      TenderCareDB.deletePayment(id);
      loadPaymentsTab();
      loadLearnersTab();
      loadDashboard();
      loadOverviewTab();
      loadClassHub();
      showToast(`✓ Payment ${p.receiptNo} permanently deleted. Revenue updated.`, "warning");
    });
  }

  // ── HELPERS ───────────────────────────────────────────────────────────────
  // Track scroll position so body lock (position:fixed) doesn't jump page to top on iOS
  let _modalScrollY = 0;

  function openModal(id) {
    const el = document.getElementById(id);
    if (!el) return;
    // Close open mobile drawer or filter panel so nothing overlaps the modal
    const sb = document.getElementById("sidebar");
    const bd = document.getElementById("sidebar-backdrop");
    if (sb) sb.classList.remove("open");
    if (bd) bd.classList.remove("show");
    const expPanel = document.getElementById("exp-cat-panel");
    if (expPanel) expPanel.style.display = "none";

    // Stack above any already-open modal cleanly
    const currentlyOpen = document.querySelectorAll(".modal-overlay:not(.hidden)").length;
    el.style.zIndex = String(2000 + currentlyOpen * 10);
    el.classList.remove("hidden");
    // Only lock body the first time a modal opens (avoid double-locking)
    if (!document.body.classList.contains("modal-open")) {
      _modalScrollY = window.scrollY || document.documentElement.scrollTop || 0;
      document.body.classList.add("modal-open");
      document.body.style.top = `-${_modalScrollY}px`;
      document.body.style.position = "fixed";
      document.body.style.width = "100%";
    }
    const modalBody = el.querySelector(".modal-body");
    if (modalBody) {
      modalBody.scrollTop = 0;
    }
  }

  function closeModal(id) {
    const el = document.getElementById(id);
    if (el) {
      el.classList.add("hidden");
      el.style.zIndex = "";
    }
    const openModals = document.querySelectorAll(".modal-overlay:not(.hidden)");
    if (!openModals || openModals.length === 0) {
      document.body.classList.remove("modal-open");
      document.body.style.position = "";
      document.body.style.top = "";
      document.body.style.width = "";
      // Restore scroll position after body unlock
      window.scrollTo({ top: _modalScrollY, behavior: "instant" });
    }
  }
  function _setText(id, val) {
    const el = document.getElementById(id);
    if (el) el.textContent = val;
  }
  function _setVal(id, val) {
    const el = document.getElementById(id);
    if (el) el.value = (val != null ? val : "");
  }
  function _escape(str) {
    if (str == null) return "";
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }
  function _capitalise(str) {
    return str ? str.charAt(0).toUpperCase() + str.slice(1) : str;
  }
  function _populateSectionFilter(selectId, defaultLabel) {
    const sel = document.getElementById(selectId);
    if (!sel) return;
    const current = sel.value;
    sel.innerHTML = `<option value="All">${defaultLabel}</option>` +
      Object.entries(window.SCHOOL_SECTIONS || {}).map(([key, sec]) =>
        `<option value="${key}" ${current === key ? "selected" : ""}>${sec.name}</option>`
      ).join("");
  }
  function _populateClassFilter(selectId, sectionId, defaultLabel) {
    const sel = document.getElementById(selectId);
    if (!sel) return;
    const current = sel.value;
    const sections = window.SCHOOL_SECTIONS || {};
    let classes = [];
    if (sectionId && sectionId !== "All" && sections[sectionId]) {
      classes = sections[sectionId].classes;
    } else {
      classes = window.ALL_CLASSES || [];
    }
    sel.innerHTML = `<option value="All">${defaultLabel}</option>` +
      classes.map(c => `<option value="${c}" ${current === c ? "selected" : ""}>${c}</option>`).join("");
  }
  function _populateCategoryFilter(selectId, defaultLabel = "All Fee Categories") {
    const sel = document.getElementById(selectId);
    if (!sel || !window.TenderCareDB) return;
    const current = sel.value;
    const cats = TenderCareDB.getFeeCategories() || [];
    sel.innerHTML = `<option value="All">${defaultLabel}</option>` +
      cats.map(c => `<option value="${c.id}" ${current === c.id ? "selected" : ""}>${c.name}</option>`).join("");
  }
  // ── In-app Toast (queued, multi-line safe) ────────────────────────────
  let _toastQueue = [];
  let _toastBusy  = false;
  function showToast(message, type = "success", duration = 3500) {
    _toastQueue.push({ message, type, duration });
    if (!_toastBusy) _processToastQueue();
  }
  function _processToastQueue() {
    if (!_toastQueue.length) { _toastBusy = false; return; }
    _toastBusy = true;
    const { message, type, duration } = _toastQueue.shift();
    const toast = document.getElementById("toast");
    if (!toast) { _toastBusy = false; return; }
    toast.innerHTML = message;
    toast.className = `toast toast-${type} show`;
    setTimeout(() => {
      toast.classList.remove("show");
      setTimeout(_processToastQueue, 300);
    }, duration);
  }

  // ── In-app Confirm Dialog (replaces browser confirm()) ─────────────────
  function showConfirm(message, onYes, onNo) {
    const el = document.getElementById("modal-confirm");
    const msgEl = document.getElementById("confirm-message");
    const yesBtn = document.getElementById("confirm-yes-btn");
    const noBtn = document.getElementById("confirm-no-btn");
    if (!el || !msgEl || !yesBtn || !noBtn) {
      // Fallback if modal not present
      if (window.confirm(message.replace(/<[^>]*>/g, ""))) { if (onYes) onYes(); } else { if (onNo) onNo(); }
      return;
    }
    msgEl.innerHTML = message;
    // Remove hidden class first, then force display:flex
    el.classList.remove("hidden");
    el.removeAttribute("style");
    el.style.display = "flex";
    const cleanup = () => {
      el.style.display = "none";
      el.classList.add("hidden");
      yesBtn.onclick = null;
      noBtn.onclick = null;
      el.onclick = null;
    };
    yesBtn.onclick = () => { cleanup(); if (onYes) onYes(); };
    noBtn.onclick  = () => { cleanup(); if (onNo)  onNo();  };
    el.onclick = (e) => { if (e.target === el) cleanup(); };
  }

  // ── In-app Alert (replaces browser alert()) ────────────────────────────
  function showAlert(message, type = "warning", duration = 4000) {
    showToast(message, type, duration);
  }

  // ── EDIT STUDENT MODAL ─────────────────────────────────────────────────
  function openEditStudentModal(studentId) {
    const s = TenderCareDB.getStudentById(studentId);
    if (!s) return;
    const form = document.getElementById('edit-student-form');
    if (!form) return;
    form.querySelector('#edit-s-id').value = s.id;
    form.querySelector('#edit-s-firstname').value = s.firstName;
    form.querySelector('#edit-s-lastname').value = s.lastName;
    form.querySelector('#edit-s-gender').value = s.gender || '';
    form.querySelector('#edit-s-dob').value = s.dob || '';
    form.querySelector('#edit-s-parent-name').value = s.parentName || '';
    form.querySelector('#edit-s-parent-phone').value = s.parentPhone || '';
    form.querySelector('#edit-s-parent-email').value = s.parentEmail || '';
    form.querySelector('#edit-s-address').value = s.address || '';
    form.querySelector('#edit-s-status').value = s.status;
    // Populate class dropdown
    const classSel = form.querySelector('#edit-s-class');
    classSel.innerHTML = '';
    const sections = window.SCHOOL_SECTIONS || {};
    for (const [, sec] of Object.entries(sections)) {
      const group = document.createElement('optgroup');
      group.label = sec.name;
      sec.classes.forEach(cls => {
        const opt = document.createElement('option');
        opt.value = cls; opt.textContent = cls;
        if (cls === s.currentClass) opt.selected = true;
        group.appendChild(opt);
      });
      classSel.appendChild(group);
    }
    // Term fee & opening arrears
    const arrearsPaidTotal = TenderCareDB.getPayments({ studentId }).reduce((sum, p) => sum + (TenderCareDB.getPaymentBreakdown(p).arrearsRecovered || 0), 0);
    const openingArrears = (s.openingArrears !== undefined && s.openingArrears !== null)
      ? s.openingArrears
      : Math.round(((Number(s.arrears) || 0) + arrearsPaidTotal) * 100) / 100;

    form.querySelector('#edit-s-term-fee').value = formatAmount(s.termFee || 0, true);
    const nextFeeInput = form.querySelector('#edit-s-next-term-fee');
    if (nextFeeInput) {
      nextFeeInput.value = s.nextTermFee ? formatAmount(s.nextTermFee, true) : '';
      bindCurrencyInput(nextFeeInput);
    }
    form.querySelector('#edit-s-arrears').value = formatAmount(openingArrears || 0, true);

    const paidSoFar = TenderCareDB.getStudentTuitionPaid ? TenderCareDB.getStudentTuitionPaid(studentId) : 0;
    const paidInput = form.querySelector('#edit-s-paid-so-far');
    if (paidInput) {
      paidInput.value = formatAmount(paidSoFar, true);
      bindCurrencyInput(paidInput);
    }
    const payDateInput = form.querySelector('#edit-s-payment-date');
    if (payDateInput) {
      payDateInput.value = new Date().toISOString().split('T')[0];
    }

    bindCurrencyInput(form.querySelector('#edit-s-term-fee'));
    bindCurrencyInput(form.querySelector('#edit-s-arrears'));

    const updatePreview = () => {
      const previewEl = form.querySelector('#edit-s-balance-preview');
      if (!previewEl) return;
      const tf = parseAmount(form.querySelector('#edit-s-term-fee')?.value);
      const arr = parseAmount(form.querySelector('#edit-s-arrears')?.value);
      const paid = parseAmount(form.querySelector('#edit-s-paid-so-far')?.value);
      const arrCleared = Math.min(arr, paid);
      const arrRem = Math.max(0, Math.round((arr - arrCleared) * 100) / 100);
      const tfApplied = Math.max(0, Math.round((paid - arrCleared) * 100) / 100);
      const tfRem = Math.max(0, Math.round((tf - tfApplied) * 100) / 100);
      const totalOut = Math.round((arrRem + tfRem) * 100) / 100;
      const delta = Math.round((paid - paidSoFar) * 100) / 100;
      const deltaNote = Math.abs(delta) > 0.005
        ? `<div style="margin-top:6px;padding-top:6px;border-top:1px dashed #cbd5e1;font-weight:700;color:${delta > 0 ? '#059669' : '#dc2626'}">
             ${delta > 0 ? `+₦${formatAmount(delta, true)} will be logged to Revenue &amp; Payments Ledger` : `-₦${formatAmount(Math.abs(delta), true)} will be deducted from recorded Tuition Payments`}
           </div>`
        : '';
      previewEl.innerHTML = `
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px">
          <div><span style="color:#64748b;display:block;font-size:10.5px">Arrears Remaining</span><strong style="color:${arrRem > 0 ? '#b45309' : '#15803d'}">₦${formatAmount(arrRem, true)}</strong></div>
          <div><span style="color:#64748b;display:block;font-size:10.5px">Term Fee Remaining</span><strong style="color:${tfRem > 0 ? '#b91c1c' : '#15803d'}">₦${formatAmount(tfRem, true)}</strong></div>
          <div><span style="color:#64748b;display:block;font-size:10.5px">Total Outstanding</span><strong style="color:${totalOut > 0 ? '#6d28d9' : '#15803d'}">₦${formatAmount(totalOut, true)}</strong></div>
        </div>${deltaNote}`;
    };

    ['#edit-s-term-fee', '#edit-s-arrears', '#edit-s-paid-so-far'].forEach(sel => {
      const el = form.querySelector(sel);
      if (el) el.oninput = updatePreview;
    });
    updatePreview();
    _updateEditProfileExtraItemsSummary(studentId);

    openModal('modal-edit-student');
  }

  function handleEditStudentSubmit(e) {
    e.preventDefault();
    const form = e.target;
    const id = form.querySelector('#edit-s-id').value;
    const newOpeningArrears = parseAmount(form.querySelector('#edit-s-arrears').value);
    const newPaidSoFar = form.querySelector('#edit-s-paid-so-far')
      ? parseAmount(form.querySelector('#edit-s-paid-so-far').value)
      : null;
    const payDate = form.querySelector('#edit-s-payment-date')?.value || new Date().toISOString().split('T')[0];
    const payMethod = form.querySelector('#edit-s-payment-method')?.value || 'Cash';

    const fields = {
      firstName:   form.querySelector('#edit-s-firstname').value.trim(),
      lastName:    form.querySelector('#edit-s-lastname').value.trim(),
      gender:      form.querySelector('#edit-s-gender').value || null,
      dob:         form.querySelector('#edit-s-dob').value,
      currentClass:form.querySelector('#edit-s-class').value,
      parentName:  form.querySelector('#edit-s-parent-name').value.trim(),
      parentPhone: form.querySelector('#edit-s-parent-phone').value.trim(),
      parentEmail: form.querySelector('#edit-s-parent-email').value.trim(),
      address:     form.querySelector('#edit-s-address').value.trim(),
      status:      form.querySelector('#edit-s-status').value,
      termFee:     parseAmount(form.querySelector('#edit-s-term-fee').value),
      nextTermFee: form.querySelector('#edit-s-next-term-fee')?.value ? parseAmount(form.querySelector('#edit-s-next-term-fee').value) : null,
      openingArrears: newOpeningArrears,
      arrears:     newOpeningArrears
    };
    if (!fields.firstName || !fields.lastName || !fields.currentClass) {
      return showAlert('First name, last name, and class are required.');
    }
    TenderCareDB.updateStudent(id, fields);

    let payMsg = '';
    if (newPaidSoFar !== null && TenderCareDB.reconcileStudentTuitionPaid) {
      const res = TenderCareDB.reconcileStudentTuitionPaid(id, newPaidSoFar, {
        date: payDate,
        paymentMethod: payMethod
      });
      if (res && res.changed) {
        payMsg = res.delta > 0
          ? ` | +₦${formatAmount(res.delta, true)} added to Revenue`
          : ` | -₦${formatAmount(Math.abs(res.delta), true)} adjusted in Revenue`;
      }
    }

    closeModal('modal-edit-student');
    loadLearnersTab();
    loadDashboard();
    loadOverviewTab();
    loadClassHub();
    loadPaymentsTab();
    loadClearanceTab();
    loadReportsTab();
    showToast(`✓ Profile updated for ${fields.firstName} ${fields.lastName}${payMsg}`, 'success');
  }

  // ── EDIT PAYMENT MODAL ─────────────────────────────────────────────────
  function openEditPaymentModal(paymentId) {
    const payments = TenderCareDB.getPayments();
    const p = payments.find(x => x.id === paymentId);
    if (!p) return;
    const form = document.getElementById('edit-payment-form');
    if (!form) return;
    form.querySelector('#edit-pay-id').value = p.id;
    form.querySelector('#edit-pay-student-info').textContent = `${p.studentName} · ${p.studentClass} · ${p.receiptNo}`;
    form.querySelector('#edit-pay-amount').value = formatAmount(p.amount, true);
    form.querySelector('#edit-pay-date').value = p.date;
    form.querySelector('#edit-pay-method').value = p.paymentMethod;
    form.querySelector('#edit-pay-reference').value = p.reference || '';
    form.querySelector('#edit-pay-term').value = p.term || '1st Term';
    
    // Description field
    const descInput = form.querySelector('#edit-pay-description');
    if (descInput) descInput.value = p.description || p.details?.description || '';

    // Category select
    const catSel = form.querySelector('#edit-pay-category');
    const cats = TenderCareDB.getFeeCategories();
    catSel.innerHTML = cats.map(c => `<option value="${c.id}" ${c.id===p.category?'selected':''}>${c.name}</option>`).join('');
    
    // Daycare month support in edit modal
    const daycareRow = form.querySelector('#edit-pay-daycare-row');
    const monthSel = form.querySelector('#edit-pay-month');
    if (monthSel && window.DAYCARE_BILLING_CYCLES) {
      monthSel.innerHTML = '<option value="">— Select Billing Cycle —</option>' +
        window.DAYCARE_BILLING_CYCLES.map(c => `<option value="${c.label}">${c.label} [${c.term}]</option>`).join('');
    }
    function updateEditDaycareRow() {
      const isDaycare = catSel.value === 'daycare_fee';
      if (daycareRow) daycareRow.style.display = isDaycare ? 'block' : 'none';
    }
    catSel.onchange = updateEditDaycareRow;
    if (monthSel) monthSel.value = p.details?.month || '';
    updateEditDaycareRow();

    bindCurrencyInput(form.querySelector('#edit-pay-amount'));
    openModal('modal-edit-payment');
  }

  function handleEditPaymentSubmit(e) {
    e.preventDefault();
    const form = e.target;
    const id = form.querySelector('#edit-pay-id').value;
    const catSel = form.querySelector('#edit-pay-category');
    const catId = catSel.value;
    const baseCatName = catSel.options[catSel.selectedIndex]?.text || '';
    let finalCatName = baseCatName;
    let details = {};

    if (catId === 'daycare_fee') {
      const month = form.querySelector('#edit-pay-month')?.value;
      if (month) {
        details.month = month;
        finalCatName = `${baseCatName} — ${month}`;
      }
    }

    const description = (form.querySelector('#edit-pay-description')?.value || '').trim();

    const fields = {
      amount:        parseAmount(form.querySelector('#edit-pay-amount').value),
      category:      catId,
      categoryName:  finalCatName,
      paymentMethod: form.querySelector('#edit-pay-method').value,
      date:          form.querySelector('#edit-pay-date').value,
      reference:     form.querySelector('#edit-pay-reference').value.trim(),
      term:          form.querySelector('#edit-pay-term').value,
      description:   description,
      ...(details.month ? { details } : {})
    };
    if (!fields.amount || fields.amount <= 0) return showAlert('Please enter a valid amount.');
    if (!fields.date) return showAlert('Please enter a valid date.');
    TenderCareDB.updatePayment(id, fields);
    closeModal('modal-edit-payment');
    loadPaymentsTab();
    loadLearnersTab();
    loadDashboard();
    loadOverviewTab();
    loadClassHub();
    showToast(`✓ Payment record corrected successfully`, 'success');
  }

  // ── EDIT EXPENSE MODAL ─────────────────────────────────────────────────
  function openEditExpenseModal(expenseId) {
    const expenses = TenderCareDB.getExpenses();
    const exp = expenses.find(e => e.id === expenseId);
    if (!exp) return;
    const form = document.getElementById("edit-expense-form");
    if (!form) return;

    form.querySelector("#edit-exp-id").value = exp.id;
    const metaEl = form.querySelector("#edit-exp-meta-info");
    if (metaEl) {
      metaEl.textContent = `${exp.id} · Logged by: ${exp.recordedBy || 'Admin'} on ${exp.date}`;
    }
    form.querySelector("#edit-exp-desc").value = exp.description || "";
    form.querySelector("#edit-exp-cat").value = exp.category || "Others";
    form.querySelector("#edit-exp-section").value = exp.section || "general";
    form.querySelector("#edit-exp-amount").value = formatAmount(exp.amount, true);
    form.querySelector("#edit-exp-date").value = exp.date || "";
    form.querySelector("#edit-exp-period").value = exp.period || "one_time";
    form.querySelector("#edit-exp-term").value = exp.term || "1st Term";
    form.querySelector("#edit-exp-method").value = exp.paymentMethod || "Bank Transfer";
    form.querySelector("#edit-exp-notes").value = exp.notes || "";

    bindCurrencyInput(form.querySelector("#edit-exp-amount"));
    openModal("modal-edit-expense");
  }

  function handleEditExpenseSubmit(e) {
    e.preventDefault();
    const form = e.target;
    const id = form.querySelector("#edit-exp-id").value;
    const desc = form.querySelector("#edit-exp-desc").value.trim();
    const cat = form.querySelector("#edit-exp-cat").value;
    const section = form.querySelector("#edit-exp-section").value;
    const amt = parseAmount(form.querySelector("#edit-exp-amount").value);
    const date = form.querySelector("#edit-exp-date").value;
    const period = form.querySelector("#edit-exp-period").value;
    const term = form.querySelector("#edit-exp-term").value;
    const paymentMethod = form.querySelector("#edit-exp-method").value;
    const notes = form.querySelector("#edit-exp-notes").value.trim();

    if (!desc) return showAlert("Please enter an expense description / title.");
    if (!amt || amt <= 0) return showAlert("Please enter a valid expense amount.");
    if (!date) return showAlert("Please select an expense date.");

    const fields = {
      description: desc,
      category: cat,
      section: section,
      amount: amt,
      date: date,
      period: period,
      term: term,
      paymentMethod: paymentMethod,
      notes: notes
    };

    const res = TenderCareDB.updateExpense(id, fields);
    if (!res) return showAlert("Error: Could not find or update the expense record.");

    closeModal("modal-edit-expense");
    loadExpensesTab();
    loadOverviewTab();
    loadDashboard();
    showToast(`✓ Expense record corrected successfully`, "success");
  }

  function quickSelectPaymentCategory(categoryId) {
    const container = document.getElementById("payment-items-container");
    if (!container) return;
    const rows = container.querySelectorAll(".pay-item-row");
    if (rows.length === 1) {
      const firstCat = rows[0].querySelector(".pay-item-category")?.value;
      const firstAmt = parseAmount(rows[0].querySelector(".pay-item-amount")?.value);
      if (!firstCat && (!firstAmt || firstAmt === 0)) {
        const catSel = rows[0].querySelector(".pay-item-category");
        catSel.value = categoryId;
        onPaymentItemCategoryChange(catSel);
        rows[0].querySelector(".pay-item-amount")?.focus();
        return;
      }
    }
    addPaymentItemRow({ category: categoryId });
    setTimeout(() => {
      const allRows = container.querySelectorAll(".pay-item-row");
      const lastRow = allRows[allRows.length - 1];
      lastRow?.querySelector(".pay-item-amount")?.focus();
    }, 50);
  }

  function quickSelectDaycareCycle(cycleId) {
    const container = document.getElementById("payment-items-container");
    if (!container) return;
    const rows = container.querySelectorAll(".pay-item-row");
    let targetRow = null;
    if (rows.length === 1) {
      const firstCat = rows[0].querySelector(".pay-item-category")?.value;
      const firstAmt = parseAmount(rows[0].querySelector(".pay-item-amount")?.value);
      if (!firstCat && (!firstAmt || firstAmt === 0)) {
        targetRow = rows[0];
      }
    }
    if (!targetRow) {
      addPaymentItemRow({ category: "daycare_fee", cycleId });
      setTimeout(() => {
        const allRows = container.querySelectorAll(".pay-item-row");
        const lastRow = allRows[allRows.length - 1];
        lastRow?.querySelector(".pay-item-amount")?.focus();
      }, 50);
      return;
    }
    const catSel = targetRow.querySelector(".pay-item-category");
    catSel.value = "daycare_fee";
    onPaymentItemCategoryChange(catSel, { cycleId });
    targetRow.querySelector(".pay-item-amount")?.focus();
  }

  async function manualCloudSync() {
    if (window.TenderCareFirebase && window.TenderCareFirebase.isConfigured === false) {
      showToast("Running in Local Mode. Add Firebase keys in js/firebase-config.js to enable Cloud Sync.", "info");
      return;
    }
    if (window.TenderCareFirebase && window.TenderCareFirebase.syncWithCloud) {
      showToast("Syncing with cloud...", "warning");
      await window.TenderCareFirebase.syncWithCloud();
      showToast("✓ Cloud Synced! All records up to date across all devices.", "success");
    } else {
      showToast("Cloud connection in progress. Please check internet connection.", "warning");
    }
  }

  async function cleanBackendDuplicatesAndSync() {
    showToast("Auditing cloud records & purging ghost data...", "info");
    try {
      if (window.TenderCareFirebase && window.TenderCareFirebase.syncWithCloud) {
        await window.TenderCareFirebase.syncWithCloud(true);
      }
      const db = TenderCareDB.get();
      const dupRes = TenderCareDB.cleanDuplicatePayments(db);
      TenderCareDB.recalculateAllStudentBalances(db);
      TenderCareDB.save(db);
      refreshCurrentTab();
      if (dupRes && dupRes.removedCount > 0) {
        showToast(`✓ Purged ${dupRes.removedCount} duplicate record(s) totalling ₦${dupRes.removedAmount.toLocaleString()} from Cloud & Local`, "success");
      } else {
        showToast("✓ Cloud audit complete. No duplicates found; revenue is 100% verified.", "success");
      }
    } catch(err) {
      console.warn("Audit error:", err);
      showToast("Cloud audit finished.", "info");
    }
  }

  // ── BULK CSV PAYMENT IMPORT ───────────────────────────────────────────────
  // Holds parsed rows between parseBulkCsv() and confirmBulkImport()
  let _bulkCsvRows = [];

  // Category name -> ID map for CSV import
  const BULK_CATEGORY_MAP = {
    "school_fees":      { id: "school_fees",      name: "School Fees / Tuition" },
    "school fees":      { id: "school_fees",      name: "School Fees / Tuition" },
    "tuition":          { id: "school_fees",      name: "School Fees / Tuition" },
    "bus_fee":          { id: "bus_fee",           name: "Bus Fare" },
    "bus_fare":         { id: "bus_fee",           name: "Bus Fare" },
    "bus fee":          { id: "bus_fee",           name: "Bus Fare" },
    "bus fare":         { id: "bus_fee",           name: "Bus Fare" },
    "transport":        { id: "bus_fee",           name: "Bus Fare" },
    "uniform_fee":      { id: "uniform",           name: "School Uniform" },
    "uniform fee":      { id: "uniform",           name: "School Uniform" },
    "uniform":          { id: "uniform",           name: "School Uniform" },
    "school uniform":   { id: "uniform",           name: "School Uniform" },
    "textbook_fee":     { id: "textbook",          name: "Textbooks" },
    "textbook fee":     { id: "textbook",          name: "Textbooks" },
    "textbook":         { id: "textbook",          name: "Textbooks" },
    "textbooks":        { id: "textbook",          name: "Textbooks" },
    "book":             { id: "textbook",          name: "Textbooks" },
    "exercise_books":   { id: "exercise_books",    name: "Exercise Books" },
    "exercise books":   { id: "exercise_books",    name: "Exercise Books" },
    "sport_fee":        { id: "sport",             name: "Sport Wear" },
    "sport fee":        { id: "sport",             name: "Sport Wear" },
    "sport":            { id: "sport",             name: "Sport Wear" },
    "sport wear":       { id: "sport",             name: "Sport Wear" },
    "friday_wear":      { id: "friday_wear",       name: "Friday Wear" },
    "friday wear":      { id: "friday_wear",       name: "Friday Wear" },
    "stationery_fee":   { id: "stationery",        name: "Stationery" },
    "stationery fee":   { id: "stationery",        name: "Stationery" },
    "stationery":       { id: "stationery",        name: "Stationery" },
    "daycare_fee":      { id: "daycare_fee",       name: "Day Care / Creche Monthly Fee" },
    "daycare fee":      { id: "daycare_fee",       name: "Day Care / Creche Monthly Fee" },
    "daycare":          { id: "daycare_fee",       name: "Day Care / Creche Monthly Fee" },
    "misc_1":           { id: "misc_1",            name: "Miscellaneous 1 (Development / PTA)" },
    "misc_2":           { id: "misc_2",            name: "Miscellaneous 2 (ICT / Computer Lab)" },
    "misc":             { id: "misc_1",            name: "Miscellaneous" },
    "miscellaneous":    { id: "misc_1",            name: "Miscellaneous" },
    "other":            { id: "misc_1",            name: "Miscellaneous" }
  };

  function openBulkPaymentImport() {
    // Reset state
    _bulkCsvRows = [];
    const preview = document.getElementById("bulk-csv-preview");
    if (preview) preview.style.display = "none";
    const confirmBtn = document.getElementById("bulk-import-confirm-btn");
    if (confirmBtn) confirmBtn.style.display = "none";
    const textarea = document.getElementById("bulk-csv-text");
    if (textarea) textarea.value = "";
    const fileInput = document.getElementById("bulk-csv-file-input");
    if (fileInput) fileInput.value = "";
    const errorsDiv = document.getElementById("bulk-csv-errors");
    if (errorsDiv) { errorsDiv.style.display = "none"; errorsDiv.innerHTML = ""; }
    openModal("modal-bulk-payment-import");
  }

  function downloadPaymentCsvTemplate() {
    // Build a sample with all current students as reference
    const students = (window.TenderCareDB && typeof window.TenderCareDB.getStudents === "function") 
      ? TenderCareDB.getStudents() 
      : (TenderCareDB.get()?.students || []);
    let csv = "Date,RegNo,Amount,Category,Method,Reference,Description\n";
    // Add 3 example rows using first 3 actual students
    const examples = students.slice(0, 3);
    if (examples.length > 0) {
      examples.forEach((s, i) => {
        csv += `2026-10-${String(15 + i).padStart(2, "0")},${s.regNo || s.id},${s.termFee || 35000},school_fees,Cash,,\n`;
      });
    } else {
      csv += "2026-10-15,TCS/2026/001,35000,school_fees,Cash,,\n";
      csv += "2026-10-16,TCS/2026/002,27500,school_fees,Bank Transfer,TXN123456,\n";
    }
    // Also add a student list comment block for reference
    csv += "\n# STUDENT REFERENCE LIST (remove this section before importing)\n";
    csv += "# RegNo,Name,Class\n";
    students.slice(0, 80).forEach(s => {
      csv += `# ${s.regNo || s.id},${s.firstName} ${s.lastName},${s.currentClass}\n`;
    });

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "TenderCare_Payment_Import_Template.csv";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast("✓ CSV template downloaded. Fill it in and upload or paste it back here.", "success", 4000);
  }

  function loadBulkCsvFile(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = function(e) {
      const textarea = document.getElementById("bulk-csv-text");
      if (textarea) textarea.value = e.target.result;
      showToast("✓ CSV file loaded. Click 'Preview Payments' to validate.", "success", 3000);
    };
    reader.readAsText(file);
  }

  function parseBulkCsv() {
    const raw = (document.getElementById("bulk-csv-text")?.value || "").trim();
    if (!raw) {
      showToast("Please paste or upload CSV data first.", "error");
      return;
    }

    const students = (window.TenderCareDB && typeof window.TenderCareDB.getStudents === "function") 
      ? TenderCareDB.getStudents() 
      : (TenderCareDB.get()?.students || []);
    // Build lookup maps: regNo -> student, name (lower) -> student
    const byRegNo = {};
    const byName = {};
    students.forEach(s => {
      if (s.regNo) byRegNo[s.regNo.toLowerCase().trim()] = s;
      if (s.id) byRegNo[s.id.toLowerCase().trim()] = s;
      const fullName = `${s.firstName} ${s.lastName}`.toLowerCase().trim();
      byName[fullName] = s;
      const reverseName = `${s.lastName} ${s.firstName}`.toLowerCase().trim();
      byName[reverseName] = s;
    });

    const lines = raw.split(/\r?\n/);
    const rows = [];
    const errors = [];

    let headerSkipped = false;
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line || line.startsWith("#")) continue; // skip comments and blank lines

      // Skip header row(s)
      if (!headerSkipped && (line.toLowerCase().startsWith("date") || line.toLowerCase().startsWith("regno") || line.toLowerCase().startsWith("student"))) {
        headerSkipped = true;
        continue;
      }

      // Parse CSV row (handle quoted fields)
      const cols = _parseCsvLine(line);
      if (cols.length < 3) {
        errors.push(`Row ${i + 1}: Too few columns (need at least Date, RegNo/Name, Amount)`);
        continue;
      }

      const dateRaw = (cols[0] || "").trim();
      const identifier = (cols[1] || "").trim(); // RegNo or Student Name
      const amountRaw = (cols[2] || "").trim().replace(/,/g, "").replace(/[^0-9.]/g, "");
      const categoryRaw = (cols[3] || "school_fees").trim().toLowerCase();
      const method = _normPayMethod((cols[4] || "Cash").trim());
      const reference = (cols[5] || "").trim();
      const description = (cols[6] || "").trim();

      // Validate date
      if (!dateRaw || !/^\d{4}-\d{2}-\d{2}$/.test(dateRaw)) {
        errors.push(`Row ${i + 1}: Invalid date "${dateRaw}" — use YYYY-MM-DD format`);
        continue;
      }

      // Find student
      let student = byRegNo[identifier.toLowerCase()] || byName[identifier.toLowerCase()];
      if (!student) {
        // Try partial match: last name only or first + partial last
        const lowerId = identifier.toLowerCase();
        student = students.find(s =>
          (s.regNo && s.regNo.toLowerCase().includes(lowerId)) ||
          (s.id && s.id.toLowerCase().includes(lowerId)) ||
          `${s.firstName} ${s.lastName}`.toLowerCase().includes(lowerId) ||
          `${s.lastName} ${s.firstName}`.toLowerCase().includes(lowerId) ||
          s.lastName?.toLowerCase() === lowerId
        );
      }
      if (!student) {
        errors.push(`Row ${i + 1}: Student not found for "${identifier}"`);
        continue;
      }

      // Validate amount
      const amount = parseFloat(amountRaw);
      if (!amount || isNaN(amount) || amount <= 0) {
        errors.push(`Row ${i + 1}: Invalid amount "${cols[2]}" for ${student.firstName} ${student.lastName}`);
        continue;
      }

      // Resolve category
      const catEntry = BULK_CATEGORY_MAP[categoryRaw] || BULK_CATEGORY_MAP["misc_1"];

      rows.push({
        _rowNum: i + 1,
        _valid: true,
        date: dateRaw,
        student,
        amount,
        category: catEntry.id,
        categoryName: catEntry.name,
        method,
        reference,
        description
      });
    }

    _bulkCsvRows = rows;

    // Render preview
    const previewDiv = document.getElementById("bulk-csv-preview");
    const summaryDiv = document.getElementById("bulk-csv-summary");
    const errorsDiv = document.getElementById("bulk-csv-errors");
    const tbody = document.getElementById("bulk-csv-preview-body");
    const confirmBtn = document.getElementById("bulk-import-confirm-btn");
    const confirmLabel = document.getElementById("bulk-import-confirm-label");

    if (previewDiv) previewDiv.style.display = "block";

    if (errors.length > 0) {
      errorsDiv.style.display = "block";
      errorsDiv.innerHTML = `<strong>⚠ ${errors.length} row(s) with errors (skipped):</strong><ul style="margin:6px 0 0 0;padding-left:16px">${errors.map(e => `<li>${e}</li>`).join("")}</ul>`;
    } else {
      errorsDiv.style.display = "none";
    }

    const totalAmt = rows.reduce((s, r) => s + r.amount, 0);
    if (summaryDiv) {
      summaryDiv.innerHTML = rows.length > 0
        ? `✓ <strong>${rows.length} valid payment(s)</strong> totalling <strong>₦${formatAmount(totalAmt, true)}</strong> — ready to import. ${errors.length > 0 ? `<span style="color:#b45309">(${errors.length} rows skipped due to errors)</span>` : ""}`
        : `<span style="color:#991b1b">⚠ No valid payments found. Check your CSV format and student reg numbers.</span>`;
    }

    if (tbody) {
      tbody.innerHTML = rows.length > 0 ? rows.map((r, idx) => `
        <tr style="background:${idx % 2 === 0 ? '#fff' : '#f8fafc'}">
          <td style="padding:6px 8px;border:1px solid #e2e8f0">${r._rowNum}</td>
          <td style="padding:6px 8px;border:1px solid #e2e8f0">${r.date}</td>
          <td style="padding:6px 8px;border:1px solid #e2e8f0"><strong>${r.student.firstName} ${r.student.lastName}</strong><br><small style="color:#64748b">${r.student.regNo || r.student.id}</small></td>
          <td style="padding:6px 8px;border:1px solid #e2e8f0;font-size:11px">${r.student.currentClass}</td>
          <td style="padding:6px 8px;border:1px solid #e2e8f0">${r.categoryName}</td>
          <td style="padding:6px 8px;border:1px solid #e2e8f0;color:green;font-weight:700">₦${formatAmount(r.amount, true)}</td>
          <td style="padding:6px 8px;border:1px solid #e2e8f0">${r.method}</td>
          <td style="padding:6px 8px;border:1px solid #e2e8f0"><span style="color:#166534;background:#dcfce7;padding:2px 8px;border-radius:10px;font-size:11px">✓ Ready</span></td>
        </tr>
      `).join("") : `<tr><td colspan="8" style="text-align:center;padding:20px;color:#64748b">No valid payments to preview. Check your CSV data.</td></tr>`;
    }

    if (confirmBtn) {
      if (rows.length > 0) {
        confirmBtn.style.display = "inline-flex";
        if (confirmLabel) confirmLabel.textContent = `Import ${rows.length} Payment(s)`;
      } else {
        confirmBtn.style.display = "none";
      }
    }
  }

  // CSV line parser that handles quoted fields
  function _parseCsvLine(line) {
    const result = [];
    let current = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        inQuotes = !inQuotes;
      } else if (ch === "," && !inQuotes) {
        result.push(current);
        current = "";
      } else {
        current += ch;
      }
    }
    result.push(current);
    return result;
  }

  // Normalize payment method from common variations
  function _normPayMethod(raw) {
    const lower = (raw || "").toLowerCase();
    if (lower.includes("transfer") || lower.includes("bank") || lower.includes("wire") || lower.includes("online")) return "Bank Transfer";
    if (lower.includes("pos") || lower.includes("card") || lower.includes("debit")) return "POS";
    if (lower.includes("cheque") || lower.includes("check")) return "Cheque";
    return "Cash";
  }

  function confirmBulkImport() {
    if (!_bulkCsvRows || _bulkCsvRows.length === 0) {
      showToast("No valid payments to import. Please parse the CSV first.", "error");
      return;
    }
    const count = _bulkCsvRows.length;
    const total = _bulkCsvRows.reduce((s, r) => s + r.amount, 0);
    showConfirm(
      `Import <strong>${count} payment records</strong> totalling <strong>₦${formatAmount(total, true)}</strong>?<br><small style="color:#0f766e">This will add these payments to the local database and sync them to Cloud Firestore.</small>`,
      async () => {
        let imported = 0;
        let skipped = 0;
        const session = TenderCareDB.getConfig()?.currentSession || "2026/2027";
        const term = TenderCareDB.getConfig()?.currentTerm || "1st Term";

        for (const row of _bulkCsvRows) {
          try {
            if (row.student && row.student.id && !TenderCareDB.getStudentById(row.student.id)) {
              TenderCareDB.addStudent(row.student);
            }
            TenderCareDB.addPayment({
              studentId:     row.student.id,
              studentName:   `${row.student.firstName} ${row.student.lastName}`,
              studentClass:  row.student.currentClass,
              date:          row.date,
              amount:        row.amount,
              category:      row.category,
              categoryName:  row.categoryName,
              description:   row.description || row.categoryName,
              paymentMethod: row.method,
              reference:     row.reference || "",
              session,
              term,
              status:        "Confirmed",
              items: [{
                category:     row.category,
                categoryName: row.categoryName,
                description:  row.description || row.categoryName,
                amount:       row.amount,
                details:      {}
              }]
            });
            imported++;
          } catch (err) {
            console.error("Bulk import error on row", row._rowNum, err);
            skipped++;
          }
        }

        closeModal("modal-bulk-payment-import");
        showToast(`✓ Bulk import complete: ${imported} payment(s) added${skipped > 0 ? `, ${skipped} skipped` : ""}. Syncing with Cloud...`, "success", 6000);
        refreshCurrentTab();
        loadPaymentsTab();
        loadDashboard();
        loadOverviewTab();

        // Sync to Firestore
        if (window.TenderCareFirebase && window.TenderCareFirebase.syncWithCloud) {
          await window.TenderCareFirebase.syncWithCloud(true);
        }

        _bulkCsvRows = [];
      }
    );
  }
  // ── END BULK CSV PAYMENT IMPORT ───────────────────────────────────────────

  // ── Database Backup & Disaster Recovery ──────────────────────────────────
  function exportDatabaseBackup() {
    const data = TenderCareDB.get();
    if (!data) {
      showToast("No database data found to export.", "error");
      return;
    }
    const cleanBackup = {
      backupDate: new Date().toISOString(),
      schoolName: data.config?.schoolName || "Tender Care Schools",
      session: data.config?.currentSession || "2026/2027",
      config: data.config,
      students: data.students || [],
      payments: data.payments || [],
      expenses: data.expenses || [],
      stocks: data.stocks || [],
      stockSales: data.stockSales || [],
      stockRestocks: data.stockRestocks || []
    };
    const jsonStr = JSON.stringify(cleanBackup, null, 2);
    const blob = new Blob([jsonStr], { type: "application/json;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `TenderCare_Database_Backup_${new Date().toISOString().split("T")[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast(`✓ Database Backup saved: ${cleanBackup.students.length} students, ${cleanBackup.payments.length} payments, ${cleanBackup.expenses.length} expenses.`, "success", 5000);
  }

  function importDatabaseBackup(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async function(e) {
      try {
        const imported = JSON.parse(e.target.result);
        if (!imported || typeof imported !== "object") {
          showToast("Invalid backup file format.", "error");
          return;
        }

        const studentCount = Array.isArray(imported.students) ? imported.students.length : 0;
        const paymentCount = Array.isArray(imported.payments) ? imported.payments.length : 0;
        const expenseCount = Array.isArray(imported.expenses) ? imported.expenses.length : 0;

        showConfirm(
          `Restore Database Backup?<br><strong>${studentCount} students, ${paymentCount} payments, ${expenseCount} expenses</strong> found in backup file.<br><small style="color:#0f766e">This will safely merge records into local storage and synchronize them with Cloud Firestore.</small>`,
          async () => {
            const db = TenderCareDB.get();

            // Merge students by ID
            if (Array.isArray(imported.students)) {
              if (!db.students) db.students = [];
              imported.students.forEach(s => {
                if (!s || !s.id) return;
                const idx = db.students.findIndex(cur => cur.id === s.id);
                if (idx !== -1) db.students[idx] = { ...db.students[idx], ...s };
                else db.students.push(s);
              });
            }

            // Merge payments by ID
            if (Array.isArray(imported.payments)) {
              if (!db.payments) db.payments = [];
              imported.payments.forEach(p => {
                if (!p || !p.id) return;
                const idx = db.payments.findIndex(cur => cur.id === p.id);
                if (idx !== -1) db.payments[idx] = { ...db.payments[idx], ...p };
                else db.payments.push(p);
              });
            }

            // Merge expenses by ID
            if (Array.isArray(imported.expenses)) {
              if (!db.expenses) db.expenses = [];
              imported.expenses.forEach(exp => {
                if (!exp || !exp.id) return;
                const idx = db.expenses.findIndex(cur => cur.id === exp.id);
                if (idx !== -1) db.expenses[idx] = { ...db.expenses[idx], ...exp };
                else db.expenses.push(exp);
              });
            }

            // Merge stocks
            if (Array.isArray(imported.stocks)) {
              if (!db.stocks) db.stocks = [];
              imported.stocks.forEach(stk => {
                if (!stk || !stk.id) return;
                const idx = db.stocks.findIndex(cur => cur.id === stk.id);
                if (idx !== -1) db.stocks[idx] = { ...db.stocks[idx], ...stk };
                else db.stocks.push(stk);
              });
            }

            // Merge stock sales & restocks
            if (Array.isArray(imported.stockSales)) {
              if (!db.stockSales) db.stockSales = [];
              imported.stockSales.forEach(s => {
                if (!s || !s.id) return;
                const idx = db.stockSales.findIndex(cur => cur.id === s.id);
                if (idx !== -1) db.stockSales[idx] = { ...db.stockSales[idx], ...s };
                else db.stockSales.push(s);
              });
            }
            if (Array.isArray(imported.stockRestocks)) {
              if (!db.stockRestocks) db.stockRestocks = [];
              imported.stockRestocks.forEach(r => {
                if (!r || !r.id) return;
                const idx = db.stockRestocks.findIndex(cur => cur.id === r.id);
                if (idx !== -1) db.stockRestocks[idx] = { ...db.stockRestocks[idx], ...r };
                else db.stockRestocks.push(r);
              });
            }

            // Config & Settings
            if (imported.config && typeof imported.config === "object") {
              db.config = { ...db.config, ...imported.config };
            }

            // Recalculate student fee balances and arrears
            if (window.TenderCareDB && window.TenderCareDB.recalculateAllStudentBalances) {
              window.TenderCareDB.recalculateAllStudentBalances(db);
            }

            TenderCareDB.save(db);
            showToast("✓ Database restored locally! Syncing with Cloud Firestore...", "success", 4000);
            refreshCurrentTab();

            // Trigger sync to push restored records to Cloud Firestore
            if (window.TenderCareFirebase && window.TenderCareFirebase.syncWithCloud) {
              await window.TenderCareFirebase.syncWithCloud(true);
            }
          }
        );
      } catch (err) {
        showToast("Failed to parse backup file: " + err.message, "error");
      } finally {
        event.target.value = "";
      }
    };
    reader.readAsText(file);
  }


  // ═════════════════════════════════════════════════════════════════════════
  // STAFF & SALARY MANAGEMENT
  // ═════════════════════════════════════════════════════════════════════════

  const SALARY_MONTH_NAMES = ["", "January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const SALARY_SECTION_NAMES = {
    primary: "Primary School",
    junior: "Junior College",
    senior: "Senior College",
    general: "General / Admin"
  };

  const SALARY_SECTION_BADGES = {
    primary: "background:#dcfce7;color:#15803d;border:1px solid #86efac",
    junior: "background:#ccfbf1;color:#0f766e;border:1px solid #5eead4",
    senior: "background:#f3e8ff;color:#7e22ce;border:1px solid #d8b4fe",
    general: "background:#fef3c7;color:#b45309;border:1px solid #fde68a"
  };

  function loadSalaryTab() {
    const secFilter = document.getElementById("sal-filter-section")?.value || "All";
    const monthFilter = document.getElementById("sal-filter-month")?.value || "All";
    const yearFilter = document.getElementById("sal-filter-year")?.value || "All";
    const searchFilter = (document.getElementById("sal-filter-search")?.value || "").trim().toLowerCase();

    // 1. Fetch data
    const allStaff = TenderCareDB.getStaff({
      section: secFilter !== "All" ? secFilter : "All",
      search: searchFilter
    });

    const payments = TenderCareDB.getSalaryPayments({
      section: secFilter !== "All" ? secFilter : "All",
      month: monthFilter !== "All" ? monthFilter : "All",
      year: yearFilter !== "All" ? yearFilter : "All",
      search: searchFilter
    });

    // 2. Render Summary KPI Cards
    renderSalarySummaryCards(payments, secFilter);

    // 3. Render Salary Payments Register Table
    const countEl = document.getElementById("sal-payment-count");
    if (countEl) countEl.textContent = payments.length;

    const tbody = document.getElementById("sal-payments-body");
    if (tbody) {
      if (!payments.length) {
        tbody.innerHTML = '<tr><td colspan="10" class="empty-cell">No salary payments found matching your filter criteria.</td></tr>';
      } else {
        tbody.innerHTML = payments.map((p, idx) => {
          const badgeStyle = SALARY_SECTION_BADGES[p.section] || "background:#f1f5f9;color:#334155";
          const secName = SALARY_SECTION_NAMES[p.section] || p.section;
          const monthStr = SALARY_MONTH_NAMES[p.month] || p.month;
          return `
            <tr>
              <td style="color:var(--gray-400);font-size:11px">${idx + 1}</td>
              <td style="white-space:nowrap;font-size:12px">${p.date || "&mdash;"}</td>
              <td style="font-weight:700;color:var(--gray-900)">${p.staffName}</td>
              <td><span style="display:inline-block;padding:2px 8px;border-radius:12px;font-size:10.5px;font-weight:700;${badgeStyle}">${secName}</span></td>
              <td style="color:var(--gray-600);font-size:12px">${p.role || "&mdash;"}</td>
              <td style="font-weight:600;font-size:12px">${monthStr} ${p.year}</td>
              <td style="text-align:right;font-weight:800;color:#059669;font-size:13px">&#8358;${Number(p.amount).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
              <td style="font-size:11.5px;color:var(--gray-700)">${p.method || "&mdash;"}</td>
              <td style="font-size:11px;color:var(--gray-500);max-width:180px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${p.notes || ''}">${p.notes || "&mdash;"}</td>
              <td style="text-align:center">
                <button class="btn-icon btn-danger" title="Delete Payment Record" onclick="TenderCareApp.deleteSalaryPayment('${p.id}', '${(p.staffName || '').replace(/'/g, "\\'")}', '${monthStr} ${p.year}')">
                  <i class="fas fa-trash"></i>
                </button>
              </td>
            </tr>
          `;
        }).join("");
      }
    }

    // 4. Render Staff Directory Table
    const staffCountEl = document.getElementById("sal-staff-count");
    if (staffCountEl) staffCountEl.textContent = allStaff.length;

    const staffTbody = document.getElementById("sal-staff-body");
    if (staffTbody) {
      if (!allStaff.length) {
        staffTbody.innerHTML = '<tr><td colspan="8" class="empty-cell">No staff enrolled yet. Click &ldquo;Add Staff&rdquo; to register teachers and personnel.</td></tr>';
      } else {
        staffTbody.innerHTML = allStaff.map((s, idx) => {
          const badgeStyle = SALARY_SECTION_BADGES[s.section] || "background:#f1f5f9;color:#334155";
          const secName = SALARY_SECTION_NAMES[s.section] || s.section;
          return `
            <tr>
              <td style="color:var(--gray-400);font-size:11px">${idx + 1}</td>
              <td style="font-weight:700;color:var(--gray-900)">${s.name}</td>
              <td><span style="display:inline-block;padding:2px 8px;border-radius:12px;font-size:10.5px;font-weight:700;${badgeStyle}">${secName}</span></td>
              <td style="color:var(--gray-700);font-size:12px">${s.role || "&mdash;"}</td>
              <td style="text-align:right;font-weight:700;color:var(--gray-800);font-size:12.5px">&#8358;${Number(s.baseSalary || 0).toLocaleString(undefined, { minimumFractionDigits: 2 })}</td>
              <td style="text-align:right">
                ${(Number(s.loanBalance) || 0) > 0
                  ? `<span style="font-weight:700;color:#b45309;background:#fef3c7;padding:3px 8px;border-radius:6px;font-size:11.5px">&#8358;${Number(s.loanBalance).toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>`
                  : `<span style="color:#16a34a;background:#f0fdf4;padding:3px 8px;border-radius:6px;font-size:11px;font-weight:600">Cleared</span>`}
              </td>
              <td style="font-size:11.5px;color:var(--gray-600)">
                ${s.bank ? `<b>${s.bank}</b> &bull; <span style="font-family:monospace">${s.accountNo || ''}</span>` : '&mdash;'}
              </td>
              <td style="font-size:12px;color:var(--gray-600)">${s.phone || "&mdash;"}</td>
              <td style="text-align:center;white-space:nowrap">
                <button class="btn-icon" style="background:#eff6ff;color:#0f766e" title="Quick Pay Salary" onclick="TenderCareApp.openPaySalaryModal('${s.id}')">
                  <i class="fas fa-hand-holding-usd"></i>
                </button>
                <button class="btn-icon" style="background:#f5f3ff;color:#7c3aed" title="Manage Staff Loan / Log Repayment" onclick="TenderCareApp.openStaffLoanModal('${s.id}')">
                  <i class="fas fa-handshake"></i>
                </button>
                <button class="btn-icon" style="background:#f1f5f9;color:#334155" title="Edit Staff Profile" onclick="TenderCareApp.openEditStaffModal('${s.id}')">
                  <i class="fas fa-edit"></i>
                </button>
                <button class="btn-icon btn-danger" title="Delete Staff" onclick="TenderCareApp.deleteStaff('${s.id}', '${(s.name || '').replace(/'/g, "\\'")}')">
                  <i class="fas fa-trash"></i>
                </button>
              </td>
            </tr>
          `;
        }).join("");
      }
    }
  }

  function renderSalarySummaryCards(payments, secFilter) {
    const container = document.getElementById("sal-summary-cards");
    if (!container) return;

    const totalPaid = Math.round(payments.reduce((s, p) => s + (Number(p.amount) || 0), 0) * 100) / 100;
    const bySection = { primary: 0, junior: 0, senior: 0, general: 0 };
    payments.forEach(p => {
      const sec = p.section || "general";
      bySection[sec] = (bySection[sec] || 0) + (Number(p.amount) || 0);
    });

    const cards = [
      {
        label: "Total Salaries Paid",
        amount: totalPaid,
        sub: `${payments.length} payment voucher(s)`,
        color: "#059669",
        bg: "#ecfdf5",
        icon: "fas fa-money-bill-wave"
      },
      {
        label: "Primary School Salaries",
        amount: bySection.primary,
        sub: "&darr; Deducted from Primary Revenue",
        color: "#16a34a",
        bg: "#f0fdf4",
        icon: "fas fa-child"
      },
      {
        label: "Junior College Salaries",
        amount: bySection.junior,
        sub: "&darr; Deducted from Junior Revenue",
        color: "#0f766e",
        bg: "#f0fdfa",
        icon: "fas fa-school"
      },
      {
        label: "Senior College Salaries",
        amount: bySection.senior,
        sub: "&darr; Deducted from Senior Revenue",
        color: "#7c3aed",
        bg: "#faf5ff",
        icon: "fas fa-graduation-cap"
      },
      {
        label: "General / Admin Salaries",
        amount: bySection.general,
        sub: "&darr; Central Operations Overhead",
        color: "#d97706",
        bg: "#fffbeb",
        icon: "fas fa-building"
      },
      {
        label: "Staff Loans Outstanding",
        amount: (TenderCareDB.getStaffLoanSummary ? TenderCareDB.getStaffLoanSummary().totalOutstanding : 0),
        sub: `${(TenderCareDB.getStaffLoanSummary ? TenderCareDB.getStaffLoanSummary().activeBorrowers : 0)} active borrower(s)`,
        color: "#b45309",
        bg: "#fef3c7",
        icon: "fas fa-handshake"
      }
    ];

    container.innerHTML = cards.map(c => `
      <div class="stat-card" style="border-left:4px solid ${c.color}">
        <div class="stat-icon" style="background:${c.bg};color:${c.color}"><i class="${c.icon}"></i></div>
        <div style="flex:1;min-width:0">
          <div class="stat-value" style="font-size:16px">&#8358;${c.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}</div>
          <div class="stat-label" style="font-weight:700;color:var(--gray-800)">${c.label}</div>
          <div style="font-size:10px;color:var(--gray-500);margin-top:2px">${c.sub}</div>
        </div>
      </div>
    `).join("");
  }

  function resetSalaryFilters() {
    const sec = document.getElementById("sal-filter-section");
    if (sec) sec.value = "All";
    const month = document.getElementById("sal-filter-month");
    if (month) month.value = "All";
    const year = document.getElementById("sal-filter-year");
    if (year) year.value = new Date().getFullYear();
    const search = document.getElementById("sal-filter-search");
    if (search) search.value = "";
    loadSalaryTab();
  }

  function openAddStaffModal() {
    const titleEl = document.getElementById("staff-modal-title");
    if (titleEl) titleEl.innerHTML = '<i class="fas fa-user-plus" style="color:#059669"></i> Add Staff Member';
    document.getElementById("staff-edit-id").value = "";
    document.getElementById("staff-name").value = "";
    document.getElementById("staff-section").value = "primary";
    document.getElementById("staff-role").value = "";
    document.getElementById("staff-base-salary").value = "";
    document.getElementById("staff-bank").value = "";
    document.getElementById("staff-account-no").value = "";
    document.getElementById("staff-phone").value = "";
    openModal("modal-add-staff");
  }

  function openEditStaffModal(staffId) {
    const staff = TenderCareDB.getStaffById(staffId);
    if (!staff) return showAlert("Staff record not found.", "error");

    const titleEl = document.getElementById("staff-modal-title");
    if (titleEl) titleEl.innerHTML = '<i class="fas fa-edit" style="color:#0f766e"></i> Edit Staff Member Profile';
    document.getElementById("staff-edit-id").value = staff.id;
    document.getElementById("staff-name").value = staff.name || "";
    document.getElementById("staff-section").value = staff.section || "general";
    document.getElementById("staff-role").value = staff.role || "";
    document.getElementById("staff-base-salary").value = staff.baseSalary || "";
    document.getElementById("staff-bank").value = staff.bank || "";
    document.getElementById("staff-account-no").value = staff.accountNo || "";
    document.getElementById("staff-phone").value = staff.phone || "";
    openModal("modal-add-staff");
  }

  function saveStaff() {
    const id = document.getElementById("staff-edit-id").value;
    const name = (document.getElementById("staff-name").value || "").trim();
    const section = document.getElementById("staff-section").value;
    const role = (document.getElementById("staff-role").value || "").trim();
    const baseSalary = parseFloat(document.getElementById("staff-base-salary").value) || 0;
    const bank = (document.getElementById("staff-bank").value || "").trim();
    const accountNo = (document.getElementById("staff-account-no").value || "").trim();
    const phone = (document.getElementById("staff-phone").value || "").trim();

    if (!name) return showAlert("Please enter the staff member's full name.", "warning");
    if (!role) return showAlert("Please enter the staff member's role or designation.", "warning");

    const fields = { name, section, role, baseSalary, bank, accountNo, phone };

    if (id) {
      TenderCareDB.updateStaff(id, fields);
      showToast("Staff profile updated successfully.", "success");
    } else {
      TenderCareDB.addStaff(fields);
      showToast("Staff member enrolled successfully.", "success");
    }

    closeModal("modal-add-staff");
    loadSalaryTab();
  }

  function deleteStaff(id, name) {
    showConfirm(`Are you sure you want to delete staff member "${name}"? Existing recorded salary disbursement history will remain intact.`, () => {
      TenderCareDB.deleteStaff(id);
      showToast("Staff record removed.", "info");
      loadSalaryTab();
    });
  }

  function openPaySalaryModal(preselectedStaffId = null) {
    const staffList = TenderCareDB.getStaff();
    const selectEl = document.getElementById("sal-pay-staff");
    if (!selectEl) return;

    selectEl.innerHTML = '<option value="">-- Select Staff Member --</option>' +
      staffList.map(s => {
        const secLabel = SALARY_SECTION_NAMES[s.section] || s.section;
        return `<option value="${s.id}" data-section="${s.section}" data-role="${s.role || ''}" data-salary="${s.baseSalary || 0}">${s.name} (${secLabel} &bull; ${s.role || 'Staff'})</option>`;
      }).join("");

    if (preselectedStaffId) {
      selectEl.value = preselectedStaffId;
      onSalaryStaffSelect();
    } else {
      document.getElementById("sal-pay-section").value = "primary";
      document.getElementById("sal-pay-role").value = "";
      document.getElementById("sal-pay-amount").value = "";
    }

    // Default month to current month, date to today
    const now = new Date();
    document.getElementById("sal-pay-month").value = String(now.getMonth() + 1);
    document.getElementById("sal-pay-year").value = String(now.getFullYear());
    document.getElementById("sal-pay-date").value = now.toISOString().split("T")[0];
    document.getElementById("sal-pay-notes").value = "";

    openModal("modal-pay-salary");
  }

  function onSalaryStaffSelect() {
    const selectEl = document.getElementById("sal-pay-staff");
    const opt = selectEl?.options[selectEl.selectedIndex];
    if (!opt || !opt.value) return;

    const staffId = opt.value;
    const staff = TenderCareDB.getStaffById(staffId);

    const sec = opt.getAttribute("data-section") || (staff && staff.section) || "general";
    const role = opt.getAttribute("data-role") || (staff && staff.role) || "";
    const salary = opt.getAttribute("data-salary") || (staff && staff.baseSalary) || "";

    const secEl = document.getElementById("sal-pay-section");
    if (secEl) secEl.value = sec;

    const roleEl = document.getElementById("sal-pay-role");
    if (roleEl) roleEl.value = role;

    const amtEl = document.getElementById("sal-pay-amount");
    if (amtEl && salary && Number(salary) > 0) amtEl.value = salary;

    // Check staff loan balance
    const loanBal = staff ? (Number(staff.loanBalance) || 0) : 0;
    const noticeEl = document.getElementById("sal-loan-notice");
    const loanBalEl = document.getElementById("sal-loan-bal-display");
    const deductionEl = document.getElementById("sal-pay-loan-deduction");

    if (noticeEl) {
      if (loanBal > 0) {
        noticeEl.style.display = "block";
        if (loanBalEl) loanBalEl.textContent = "₦" + formatAmount(loanBal, true);
        if (deductionEl) deductionEl.value = "0";
      } else {
        noticeEl.style.display = "none";
        if (deductionEl) deductionEl.value = "0";
      }
    }
    calcSalaryNetPay();
  }

  function calcSalaryNetPay() {
    const amtEl = document.getElementById("sal-pay-amount");
    const dedEl = document.getElementById("sal-pay-loan-deduction");
    const netEl = document.getElementById("sal-net-pay-display");
    const gross = parseFloat(amtEl?.value) || 0;
    const deduction = parseFloat(dedEl?.value) || 0;
    const net = Math.max(0, gross - deduction);
    if (netEl) netEl.textContent = "₦" + formatAmount(net, true);
  }

  function saveSalaryPayment() {
    const staffSelect = document.getElementById("sal-pay-staff");
    const staffId = staffSelect?.value;
    const opt = staffSelect?.options[staffSelect.selectedIndex];
    if (!staffId || !opt) return showAlert("Please select a staff member to record salary payment.", "warning");

    const staffName = opt.text.split(" (")[0].trim();
    const section = document.getElementById("sal-pay-section").value;
    const role = (document.getElementById("sal-pay-role").value || "").trim();
    const month = document.getElementById("sal-pay-month").value;
    const year = document.getElementById("sal-pay-year").value;
    const amount = parseFloat(document.getElementById("sal-pay-amount").value);
    const method = document.getElementById("sal-pay-method").value;
    const date = document.getElementById("sal-pay-date").value;
    const notes = (document.getElementById("sal-pay-notes").value || "").trim();

    if (!amount || amount <= 0) return showAlert("Please enter a valid salary payment amount greater than zero.", "warning");
    if (!date) return showAlert("Please select the payment date.", "warning");

    // Optional duplicate payment check
    const existing = TenderCareDB.getSalaryPayments({ staffId, month, year });
    if (existing.length > 0) {
      const monthName = SALARY_MONTH_NAMES[month] || month;
      if (!confirm(`Warning: A salary payment for ${staffName} for ${monthName} ${year} already exists (₦${existing[0].amount.toLocaleString()}). Record another payment anyway?`)) {
        return;
      }
    }

    const loanDeduction = parseFloat(document.getElementById("sal-pay-loan-deduction")?.value) || 0;

    const payment = TenderCareDB.addSalaryPayment({
      staffId,
      staffName,
      section,
      role,
      month,
      year,
      amount,
      loanDeduction,
      method,
      date,
      notes
    });

    const monthName = SALARY_MONTH_NAMES[month] || month;
    showToast(`Salary payment of ₦${amount.toLocaleString()} recorded for ${staffName} (${monthName} ${year}) & deducted from ${SALARY_SECTION_NAMES[section] || section} revenue.`, "success");
    closeModal("modal-pay-salary");
    loadSalaryTab();
  }

  function deleteSalaryPayment(id, staffName, period) {
    showConfirm(`Are you sure you want to delete the salary payment for ${staffName} (${period})? The linked expense deduction will also be reversed.`, () => {
      TenderCareDB.deleteSalaryPayment(id);
      showToast("Salary payment record deleted and expense reversed.", "info");
      loadSalaryTab();
    });
  }

  // ── STAFF LOAN & REPAYMENT CONTROLLER ─────────────────────────────────────
  let currentLoanStaffId = null;

  function openStaffLoansManager(preSelectedStaffId = null) {
    const staffList = TenderCareDB.getStaff();
    const selectEl = document.getElementById("loan-staff-select");
    if (!selectEl) return;

    if (!staffList.length) {
      return showAlert("Please enroll at least one staff member before managing loans.", "warning");
    }

    selectEl.innerHTML = '<option value="">-- Choose Staff Member --</option>' +
      staffList.map(s => {
        const bal = Number(s.loanBalance) || 0;
        const balStr = bal > 0 ? ` [Loan: ₦${formatAmount(bal, true)}]` : "";
        return `<option value="${s.id}">${s.name} (${s.role || s.section})${balStr}</option>`;
      }).join("");

    if (preSelectedStaffId && staffList.some(s => s.id === preSelectedStaffId)) {
      selectEl.value = preSelectedStaffId;
    } else if (staffList.length > 0) {
      selectEl.value = staffList[0].id;
    }

    currentLoanStaffId = selectEl.value;
    onLoanStaffSelect();
    switchLoanActionTab("repay");
    openModal("modal-staff-loan");
  }

  function openStaffLoanModal(staffId) {
    openStaffLoansManager(staffId);
  }

  function onLoanStaffSelect() {
    const selectEl = document.getElementById("loan-staff-select");
    const staffId = selectEl?.value;
    currentLoanStaffId = staffId;

    const today = new Date().toISOString().split("T")[0];
    const repayDateEl = document.getElementById("loan-repay-date");
    if (repayDateEl) repayDateEl.value = today;
    const disbDateEl = document.getElementById("loan-disb-date");
    if (disbDateEl) disbDateEl.value = today;

    if (!staffId) {
      _setText("loan-kpi-salary", "₦0");
      _setText("loan-kpi-borrowed", "₦0");
      _setText("loan-kpi-repaid", "₦0");
      _setText("loan-kpi-balance", "₦0");
      const tbody = document.getElementById("loan-txns-tbody");
      if (tbody) tbody.innerHTML = '<tr><td colspan="7" class="empty-cell">Please select a staff member to view loan ledger.</td></tr>';
      return;
    }

    const staff = TenderCareDB.getStaffById(staffId);
    const summary = TenderCareDB.getStaffLoanSummary(staffId);
    const loans = TenderCareDB.getStaffLoans(staffId);

    _setText("loan-kpi-salary", "₦" + formatAmount(staff?.baseSalary || 0, true));
    _setText("loan-kpi-borrowed", "₦" + formatAmount(summary.totalDisbursed || 0, true));
    _setText("loan-kpi-repaid", "₦" + formatAmount(summary.totalRepaid || 0, true));
    _setText("loan-kpi-balance", "₦" + formatAmount(staff?.loanBalance || summary.loanBalance || 0, true));

    const repayAmtInput = document.getElementById("loan-repay-amount");
    if (repayAmtInput && (Number(staff?.loanBalance) || 0) > 0) {
      repayAmtInput.placeholder = `Max ₦${formatAmount(staff.loanBalance, true)}`;
    }

    const tbody = document.getElementById("loan-txns-tbody");
    if (tbody) {
      if (!loans.length) {
        tbody.innerHTML = '<tr><td colspan="7" class="empty-cell">No loan disbursements or repayments recorded for this staff member yet.</td></tr>';
      } else {
        tbody.innerHTML = loans.map(l => {
          const isRepay = l.type === "repayment";
          const typeBadge = isRepay
            ? '<span style="background:#f0fdf4;color:#15803d;padding:2px 8px;border-radius:10px;font-weight:700">Repayment</span>'
            : '<span style="background:#fef2f2;color:#b91c1c;padding:2px 8px;border-radius:10px;font-weight:700">Disbursement</span>';
          const amtColor = isRepay ? "#15803d" : "#b91c1c";
          const amtPrefix = isRepay ? "-" : "+";

          return `
            <tr>
              <td style="white-space:nowrap;font-size:11px">${l.date || "&mdash;"}</td>
              <td>${typeBadge}</td>
              <td style="text-align:right;font-weight:700;color:${amtColor}">${amtPrefix}₦${formatAmount(l.amount, true)}</td>
              <td style="font-size:11px;color:#475569">${l.method || "&mdash;"}</td>
              <td style="text-align:right;font-weight:700;color:#0f172a">₦${formatAmount(l.balanceAfter || 0, true)}</td>
              <td style="font-size:11px;color:#64748b;max-width:180px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${l.notes || ''}">
                ${l.notes || "&mdash;"}
              </td>
              <td style="text-align:center">
                <button class="btn-icon btn-danger" style="width:24px;height:24px;font-size:10px" title="Delete & Revert Transaction" onclick="TenderCareApp.deleteLoanTransaction('${l.id}', '${l.type}', ${l.amount})">
                  <i class="fas fa-trash"></i>
                </button>
              </td>
            </tr>
          `;
        }).join("");
      }
    }
  }

  function switchLoanActionTab(tab) {
    const repayForm = document.getElementById("loan-repay-form");
    const disbForm = document.getElementById("loan-disburse-form");
    const repayBtn = document.getElementById("tab-btn-repay");
    const disbBtn = document.getElementById("tab-btn-disburse");

    if (tab === "repay") {
      if (repayForm) repayForm.style.display = "block";
      if (disbForm) disbForm.style.display = "none";
      if (repayBtn) { repayBtn.className = "btn-primary"; repayBtn.style.background = "#15803d"; repayBtn.style.borderColor = "#15803d"; }
      if (disbBtn) { disbBtn.className = "btn-secondary"; disbBtn.style.background = ""; disbBtn.style.borderColor = ""; }
    } else {
      if (repayForm) repayForm.style.display = "none";
      if (disbForm) disbForm.style.display = "block";
      if (disbBtn) { disbBtn.className = "btn-primary"; disbBtn.style.background = "#7c3aed"; disbBtn.style.borderColor = "#7c3aed"; }
      if (repayBtn) { repayBtn.className = "btn-secondary"; repayBtn.style.background = ""; repayBtn.style.borderColor = ""; }
    }
  }

  function saveLoanRepayment() {
    const staffId = document.getElementById("loan-staff-select")?.value;
    if (!staffId) return showAlert("Please select a staff member first.", "warning");

    const amount = parseFloat(document.getElementById("loan-repay-amount")?.value);
    const date = document.getElementById("loan-repay-date")?.value;
    const method = document.getElementById("loan-repay-method")?.value || "Cash";
    const notes = (document.getElementById("loan-repay-notes")?.value || "").trim();

    if (!amount || amount <= 0) return showAlert("Please enter a valid loan repayment amount greater than zero.", "warning");
    if (!date) return showAlert("Please select the repayment date.", "warning");

    try {
      const txn = TenderCareDB.logStaffLoanRepayment({ staffId, amount, date, method, notes });
      showToast(`Recorded loan repayment of ₦${formatAmount(amount, true)} for ${txn.staffName}. Remaining Balance: ₦${formatAmount(txn.balanceAfter, true)}`, "success");
      const amtInput = document.getElementById("loan-repay-amount");
      if (amtInput) amtInput.value = "";
      const notesInput = document.getElementById("loan-repay-notes");
      if (notesInput) notesInput.value = "";
      onLoanStaffSelect();
      loadSalaryTab();
    } catch (e) {
      showAlert(e.message, "warning");
    }
  }

  function saveLoanDisbursement() {
    const staffId = document.getElementById("loan-staff-select")?.value;
    if (!staffId) return showAlert("Please select a staff member first.", "warning");

    const amount = parseFloat(document.getElementById("loan-disb-amount")?.value);
    const date = document.getElementById("loan-disb-date")?.value;
    const section = document.getElementById("loan-disb-section")?.value || "general";
    const method = document.getElementById("loan-disb-method")?.value || "Bank Transfer";
    const notes = (document.getElementById("loan-disb-notes")?.value || "").trim();

    if (!amount || amount <= 0) return showAlert("Please enter a valid loan disbursement amount.", "warning");
    if (!date) return showAlert("Please select the disbursement date.", "warning");

    try {
      const txn = TenderCareDB.disburseStaffLoan({ staffId, amount, date, section, method, notes });
      showToast(`Disbursed loan of ₦${formatAmount(amount, true)} to ${txn.staffName}. New Balance: ₦${formatAmount(txn.balanceAfter, true)}`, "success");
      const amtInput = document.getElementById("loan-disb-amount");
      if (amtInput) amtInput.value = "";
      const notesInput = document.getElementById("loan-disb-notes");
      if (notesInput) notesInput.value = "";
      switchLoanActionTab("repay");
      onLoanStaffSelect();
      loadSalaryTab();
    } catch (e) {
      showAlert(e.message, "error");
    }
  }

  function deleteLoanTransaction(loanId, type, amount) {
    showConfirm(`Are you sure you want to delete and revert this ${type} of ₦${formatAmount(amount, true)}? Staff balance will be restored accordingly.`, () => {
      TenderCareDB.deleteStaffLoan(loanId);
      showToast("Loan transaction reverted successfully.", "info");
      onLoanStaffSelect();
      loadSalaryTab();
    });
  }

  function printCurrentStaffLoanStatement() {
    const staffId = document.getElementById("loan-staff-select")?.value || currentLoanStaffId;
    if (!staffId) return showAlert("Please select a staff member first.", "warning");
    TenderCareReports.printStaffLoanStatement(staffId);
  }

  function printSalaryReport() {
    const year = document.getElementById("sal-filter-year")?.value || new Date().getFullYear();
    const section = document.getElementById("sal-filter-section")?.value || "All";
    TenderCareReports.printSalaryReport({ year, section });
  }



  // ════════════════════════════════════════════════════════════════
  // Expense Category Multi-Select Checkbox Dropdown helpers
  // ════════════════════════════════════════════════════════════════
  function toggleExpCatDropdown() {
    const panel   = document.getElementById('exp-cat-panel');
    const chevron = document.getElementById('exp-cat-chevron');
    if (!panel) return;
    const isOpen = panel.style.display !== 'none';
    panel.style.display = isOpen ? 'none' : 'block';
    if (chevron) chevron.style.transform = isOpen ? '' : 'rotate(180deg)';
    if (!isOpen) {
      // close when clicking outside
      const handler = (e) => {
        if (!document.getElementById('exp-cat-dropdown')?.contains(e.target)) {
          panel.style.display = 'none';
          if (chevron) chevron.style.transform = '';
          document.removeEventListener('click', handler, true);
        }
      };
      setTimeout(() => document.addEventListener('click', handler, true), 10);
    }
  }

  function expCatAllChange(allCb) {
    // When "All Categories" is toggled, uncheck all individual boxes
    document.querySelectorAll('.exp-cat-cb').forEach(cb => { cb.checked = false; });
    if (!allCb.checked) allCb.checked = true; // "All" cannot be unchecked alone
    _refreshExpCatLabel();
  }

  function expCatChange() {
    const checked = Array.from(document.querySelectorAll('.exp-cat-cb:checked'));
    const allCb   = document.getElementById('exp-cat-all');
    const total   = document.querySelectorAll('.exp-cat-cb').length;
    if (allCb) allCb.checked = (checked.length === 0);
    _refreshExpCatLabel();
  }

  function expCatSelectAll() {
    document.querySelectorAll('.exp-cat-cb').forEach(cb => { cb.checked = true; });
    const allCb = document.getElementById('exp-cat-all');
    if (allCb) allCb.checked = false;
    _refreshExpCatLabel();
  }

  function expCatClearAll() {
    document.querySelectorAll('.exp-cat-cb').forEach(cb => { cb.checked = false; });
    const allCb = document.getElementById('exp-cat-all');
    if (allCb) allCb.checked = true;
    _refreshExpCatLabel();
  }

  function _refreshExpCatLabel() {
    const labelEl = document.getElementById('exp-cat-label');
    if (!labelEl) return;
    const checked = Array.from(document.querySelectorAll('.exp-cat-cb:checked')).map(cb => cb.value);
    if (checked.length === 0) {
      labelEl.textContent = 'All Categories';
    } else if (checked.length === 1) {
      labelEl.textContent = checked[0];
    } else if (checked.length <= 3) {
      labelEl.textContent = checked.join(', ');
    } else {
      labelEl.textContent = checked.length + ' categories selected';
    }
  }

  /** Returns 'All' or an array of selected category strings */
  function getSelectedExpenseCategories() {
    const checked = Array.from(document.querySelectorAll('.exp-cat-cb:checked')).map(cb => cb.value);
    return checked.length === 0 ? 'All' : checked;
  }




  // ══════════════════════════════════════════════════════════════════════════
  // ── TUTORIAL SECTION CONTROLLER (JSS3 BECE & SS3 WAEC) ───────────────────
  // ══════════════════════════════════════════════════════════════════════════

  let currentTutorialSubTab = "learners";

  function loadTutorialTab() {
    renderTutorialKPIs();
    if (currentTutorialSubTab === "learners") {
      renderTutorialLearners();
    } else if (currentTutorialSubTab === "matrix") {
      renderTutorialMonthlyMatrix();
    } else if (currentTutorialSubTab === "payments") {
      renderTutorialPayments();
    }
  }

  function renderTutorialKPIs() {
    const summary = TenderCareDB.getTutorialSummary ? TenderCareDB.getTutorialSummary() : {
      totalStudents: 0, jss3Count: 0, ss3Count: 0,
      totalStakeholdersRevenue: 0, monthlyTuitionRevenue: 0,
      examFeesRevenue: 0, totalUnpaidMonthlyDues: 0, owingStudentsCount: 0
    };

    _setText("tut-total-students", summary.totalStudents);
    _setText("tut-jss3-count", summary.jss3Count + " JSS 3 (BECE)");
    _setText("tut-ss3-count", summary.ss3Count + " SS 3 (WAEC)");
    _setText("tut-total-revenue", "₦" + formatAmount(summary.totalStakeholdersRevenue, true));
    _setText("tut-monthly-revenue", "₦" + formatAmount(summary.monthlyTuitionRevenue, true));
    _setText("tut-exam-revenue", "₦" + formatAmount(summary.examFeesRevenue + summary.optionalFeesRevenue, true));
    _setText("tut-unpaid-dues", "₦" + formatAmount(summary.totalUnpaidMonthlyDues, true));
    _setText("tut-owing-count", summary.owingStudentsCount);
  }

  function switchTutorialSubTab(subTab) {
    currentTutorialSubTab = subTab;

    ["learners", "matrix", "payments"].forEach(t => {
      const btn = document.getElementById("tut-tab-btn-" + t);
      const view = document.getElementById("tut-subview-" + t);
      if (btn) {
        if (t === subTab) {
          btn.style.background = "var(--sky)";
          btn.style.color = "#fff";
        } else {
          btn.style.background = "var(--gray-100)";
          btn.style.color = "var(--gray-700)";
        }
      }
      if (view) {
        if (t === subTab) view.classList.remove("hidden");
        else view.classList.add("hidden");
      }
    });

    if (subTab === "learners") renderTutorialLearners();
    else if (subTab === "matrix") renderTutorialMonthlyMatrix();
    else if (subTab === "payments") renderTutorialPayments();
  }

  function renderTutorialLearners() {
    const search = document.getElementById("tut-learner-search")?.value || "";
    const cls = document.getElementById("tut-filter-class")?.value || "All";
    const status = document.getElementById("tut-filter-status")?.value || "All";

    const students = TenderCareDB.getTutorialStudents({ search, class: cls, status });
    const tbody = document.getElementById("tut-learners-tbody");
    if (!tbody) return;

    if (!students.length) {
      tbody.innerHTML = `<tr><td colspan="9" style="text-align:center;padding:35px 20px;color:var(--gray-500)">
        <i class="fas fa-chalkboard-teacher" style="font-size:32px;color:var(--gray-300);margin-bottom:10px;display:block"></i>
        No tutorial learners registered yet in this category. Click <b>"Enrol Tutorial Student"</b> to add one.
      </td></tr>`;
      return;
    }

    tbody.innerHTML = students.map(s => {
      const bal = TenderCareDB.getTutorialStudentBalance(s.id) || {
        monthlyFee: s.monthlyFee,
        monthsPaid: [],
        monthsUnpaid: [],
        totalMonthlyDue: 0,
        totalPaid: 0
      };

      const paidMonthsCount = bal.monthsPaid.length;
      const owingMonthsCount = bal.monthsUnpaid.length;
      const isOwing = bal.totalMonthlyDue > 0;

      const classBadge = s.tutorialClass === "SS 3"
        ? '<span class="badge" style="background:#ede9fe;color:#6d28d9;font-weight:700">SS 3 (WAEC)</span>'
        : '<span class="badge" style="background:#ccfbf1;color:#0f766e;font-weight:700">JSS 3 (BECE)</span>';

      const progressBadge = isOwing
        ? `<span style="color:#dc2626;font-weight:700;font-size:11px">${owingMonthsCount} mo pending</span>`
        : `<span style="color:#16a34a;font-weight:700;font-size:11px"><i class="fas fa-check-circle"></i> Up to date</span>`;

      return `
        <tr>
          <td>
            <div style="font-weight:700;color:var(--gray-900)">${s.firstName} ${s.lastName}</div>
            <div style="font-size:11px;color:var(--gray-500);font-family:monospace">${s.regNo}</div>
          </td>
          <td>${classBadge}</td>
          <td style="font-weight:600">₦${formatAmount(bal.monthlyFee, true)} <span style="font-size:10px;color:var(--gray-400)">/ mo</span></td>
          <td style="text-transform:capitalize">${s.startMonth || 'October'} 2026</td>
          <td>
            <span class="badge" style="background:#dcfce7;color:#15803d;font-weight:700">${paidMonthsCount} mo paid</span>
            <div style="margin-top:2px">${progressBadge}</div>
          </td>
          <td style="font-weight:800;color:${isOwing ? '#dc2626' : '#16a34a'}">
            ${isOwing ? '₦' + formatAmount(bal.totalMonthlyDue, true) : '₦0 (Cleared)'}
          </td>
          <td style="font-weight:700;color:#059669">
            ₦${formatAmount(bal.totalPaid, true)}
          </td>
          <td style="font-size:11.5px">
            <div>${s.parentName || s.phone || '—'}</div>
            <div style="color:var(--gray-500);font-size:10.5px">${s.parentPhone || s.phone || ''}</div>
          </td>
          <td style="text-align:right">
            <div style="display:inline-flex;gap:4px">
              <button class="btn-sm" style="background:#10b981;color:#fff;border:none;border-radius:6px;padding:4px 8px" onclick="TenderCareApp.openRecordTutorialPaymentModal('${s.id}')" title="Record Payment">
                <i class="fas fa-plus"></i> Pay
              </button>
              <button class="btn-sm btn-secondary" onclick="TenderCareApp.openTutorialProfile('${s.id}')" title="View Profile & Ledger">
                <i class="fas fa-eye"></i>
              </button>
              <button class="btn-sm btn-secondary" onclick="TenderCareApp.openEnrollTutorialModal('${s.id}')" title="Edit Student">
                <i class="fas fa-edit"></i>
              </button>
              <button class="btn-sm btn-secondary" style="color:#dc2626" onclick="TenderCareApp.deleteTutorialStudent('${s.id}')" title="Delete Student">
                <i class="fas fa-trash"></i>
              </button>
            </div>
          </td>
        </tr>
      `;
    }).join("");
  }

  function renderTutorialMonthlyMatrix() {
    const cls = document.getElementById("tut-matrix-class")?.value || "All";
    const students = TenderCareDB.getTutorialStudents(cls === "All" ? {} : { class: cls });
    const months = TenderCareDB.getTutorialMonths ? TenderCareDB.getTutorialMonths() : [];
    const tbody = document.getElementById("tut-matrix-tbody");
    if (!tbody) return;

    if (!students.length) {
      tbody.innerHTML = `<tr><td colspan="${months.length + 4}" style="text-align:center;padding:30px;color:var(--gray-500)">
        No tutorial learners enrolled yet.
      </td></tr>`;
      return;
    }

    tbody.innerHTML = students.map(s => {
      const bal = TenderCareDB.getTutorialStudentBalance(s.id);
      const paidIds = new Set(bal ? bal.paidMonthIds : []);

      const monthCells = months.map(m => {
        const isPaid = paidIds.has(m.id);
        const isExpected = bal && bal.monthsExpected.some(em => em.id === m.id);

        if (isPaid) {
          return `<td style="text-align:center">
            <span style="display:inline-flex;align-items:center;gap:3px;background:#dcfce7;color:#15803d;padding:2px 6px;border-radius:4px;font-size:10px;font-weight:700">
              <i class="fas fa-check"></i> Paid
            </span>
          </td>`;
        } else if (isExpected) {
          return `<td style="text-align:center">
            <button onclick="TenderCareApp.openRecordTutorialPaymentModal('${s.id}', '${m.id}')" style="background:#fee2e2;color:#b91c1c;border:1px solid #fecaca;padding:2px 6px;border-radius:4px;font-size:10px;font-weight:700;cursor:pointer" title="Click to record payment for ${m.label}">
              Pay Due
            </button>
          </td>`;
        } else {
          return `<td style="text-align:center;color:var(--gray-300);font-size:11px">—</td>`;
        }
      }).join("");

      return `
        <tr>
          <td style="font-weight:700">
            <div>${s.firstName} ${s.lastName}</div>
            <div style="font-size:10px;color:var(--gray-500);font-family:monospace">${s.regNo}</div>
          </td>
          <td><span class="badge" style="font-size:10px">${s.tutorialClass}</span></td>
          <td style="font-weight:600">₦${formatAmount(s.monthlyFee, true)}</td>
          ${monthCells}
          <td style="font-weight:800;color:${bal.totalMonthlyDue > 0 ? '#dc2626' : '#16a34a'}">
            ${bal.totalMonthlyDue > 0 ? '₦' + formatAmount(bal.totalMonthlyDue, true) : '₦0 ✓'}
          </td>
        </tr>
      `;
    }).join("");
  }

  function renderTutorialPayments() {
    const search = document.getElementById("tut-payment-search")?.value || "";
    const cls = document.getElementById("tut-pay-filter-class")?.value || "All";
    const category = document.getElementById("tut-pay-filter-category")?.value || "All";
    const month = document.getElementById("tut-pay-filter-month")?.value || "All";

    const payments = TenderCareDB.getTutorialPayments({ search, tutorialClass: cls, category, month });
    const tbody = document.getElementById("tut-payments-tbody");
    if (!tbody) return;

    if (!payments.length) {
      tbody.innerHTML = `<tr><td colspan="10" style="text-align:center;padding:35px 20px;color:var(--gray-500)">
        <i class="fas fa-receipt" style="font-size:30px;color:var(--gray-300);margin-bottom:8px;display:block"></i>
        No Stakeholders tutorial payments recorded yet. Click <b>"Record Payment"</b> to log one.
      </td></tr>`;
      return;
    }

    tbody.innerHTML = payments.map(p => {
      const catBadge = p.category === "monthly_tuition"
        ? '<span class="badge" style="background:#ccfbf1;color:#0f766e;font-weight:700">Monthly Tuition</span>'
        : p.category === "exam_fee"
          ? '<span class="badge" style="background:#ede9fe;color:#6d28d9;font-weight:700">Exam Fee</span>'
          : '<span class="badge" style="background:#fef3c7;color:#b45309;font-weight:700">Special Levy</span>';

      return `
        <tr>
          <td style="font-family:monospace;font-weight:700;color:#0f766e">${p.receiptNo}</td>
          <td>${p.date}</td>
          <td style="font-weight:700">${p.studentName}</td>
          <td><span class="badge" style="font-size:10px">${p.tutorialClass}</span></td>
          <td>${catBadge}</td>
          <td>${p.categoryName}</td>
          <td style="font-weight:800;color:#059669">₦${formatAmount(p.amount, true)}</td>
          <td>${p.paymentMethod}</td>
          <td style="font-family:monospace;font-size:11px;color:var(--gray-600)">${p.reference || '—'}</td>
          <td style="text-align:right">
            <button class="btn-sm" style="background:#0f766e;color:#fff;border:none;border-radius:6px;padding:4px 8px" onclick="TenderCareReports.printTutorialReceipt('${p.id}')" title="Print E-Receipt">
              <i class="fas fa-print"></i>
            </button>
            <button class="btn-sm btn-secondary" style="color:#dc2626;margin-left:4px" onclick="TenderCareApp.deleteTutorialPayment('${p.id}')" title="Delete Payment">
              <i class="fas fa-trash"></i>
            </button>
          </td>
        </tr>
      `;
    }).join("");
  }

  function resetTutorialFilters() {
    const s = document.getElementById("tut-learner-search"); if (s) s.value = "";
    const c = document.getElementById("tut-filter-class"); if (c) c.value = "All";
    const st = document.getElementById("tut-filter-status"); if (st) st.value = "All";
    renderTutorialLearners();
  }

  function resetTutorialPayFilters() {
    const s = document.getElementById("tut-payment-search"); if (s) s.value = "";
    const c = document.getElementById("tut-pay-filter-class"); if (c) c.value = "All";
    const cat = document.getElementById("tut-pay-filter-category"); if (cat) cat.value = "All";
    const m = document.getElementById("tut-pay-filter-month"); if (m) m.value = "All";
    renderTutorialPayments();
  }

  // ── Tutorial Student Enrollment ──────────────────────────────────────────
  function openEnrollTutorialModal(studentId = null) {
    const form = document.getElementById("form-enroll-tutorial");
    if (form) form.reset();

    const titleEl = document.getElementById("modal-tut-title");
    const editIdEl = document.getElementById("tut-edit-student-id");

    if (studentId) {
      const s = TenderCareDB.getTutorialStudentById(studentId);
      if (!s) return showAlert("Student not found.");
      if (titleEl) titleEl.innerHTML = '<i class="fas fa-user-edit" style="color:#f59e0b"></i> Edit Tutorial Learner';
      if (editIdEl) editIdEl.value = s.id;

      _setVal("tut-first-name", s.firstName);
      _setVal("tut-last-name", s.lastName);
      _setVal("tut-class", s.tutorialClass);
      _setVal("tut-gender", s.gender || "Male");
      _setVal("tut-monthly-fee", s.monthlyFee);
      _setVal("tut-start-month", s.startMonth || "october");
      _setVal("tut-phone", s.phone || "");
      _setVal("tut-school-attended", s.schoolAttended || "");
      _setVal("tut-parent-name", s.parentName || "");
      _setVal("tut-parent-phone", s.parentPhone || "");
      _setVal("tut-notes", s.notes || "");
    } else {
      if (titleEl) titleEl.innerHTML = '<i class="fas fa-user-plus" style="color:#f59e0b"></i> Enrol Tutorial Student';
      if (editIdEl) editIdEl.value = "";
      _setVal("tut-monthly-fee", 15000);
      _setVal("tut-start-month", "october");
    }

    openModal("modal-enroll-tutorial");
  }

  function onTutorialClassChange(cls) {
    const feeInput = document.getElementById("tut-monthly-fee");
    if (feeInput) {
      feeInput.value = cls === "SS 3" ? 15000 : 10000;
    }
  }

  function saveTutorialStudent(e) {
    if (e) e.preventDefault();
    const editId = document.getElementById("tut-edit-student-id")?.value;
    const firstName = document.getElementById("tut-first-name")?.value.trim();
    const lastName = document.getElementById("tut-last-name")?.value.trim();
    const tutorialClass = document.getElementById("tut-class")?.value || "SS 3";
    const gender = document.getElementById("tut-gender")?.value || "Male";
    const monthlyFee = Number(document.getElementById("tut-monthly-fee")?.value) || (tutorialClass === "SS 3" ? 15000 : 10000);
    const startMonth = document.getElementById("tut-start-month")?.value || "october";
    const phone = document.getElementById("tut-phone")?.value.trim() || "";
    const schoolAttended = document.getElementById("tut-school-attended")?.value.trim() || "";
    const parentName = document.getElementById("tut-parent-name")?.value.trim() || "";
    const parentPhone = document.getElementById("tut-parent-phone")?.value.trim() || "";
    const notes = document.getElementById("tut-notes")?.value.trim() || "";

    if (!firstName || !lastName) {
      return showAlert("Please provide both first name and last name.");
    }

    if (editId) {
      TenderCareDB.updateTutorialStudent(editId, {
        firstName, lastName, tutorialClass, gender, monthlyFee, startMonth,
        phone, schoolAttended, parentName, parentPhone, notes
      });
      showToast("Tutorial learner updated successfully!", "success");
    } else {
      TenderCareDB.addTutorialStudent({
        firstName, lastName, tutorialClass, gender, monthlyFee, startMonth,
        phone, schoolAttended, parentName, parentPhone, notes
      });
      showToast("Tutorial learner enrolled successfully!", "success");
    }

    closeModal("modal-enroll-tutorial");
    loadTutorialTab();
    loadDashboard();
  }

  function deleteTutorialStudent(studentId) {
    const student = TenderCareDB.getTutorialStudentById(studentId);
    if (!student) return;

    showConfirm(
      `Are you sure you want to delete tutorial learner "${student.firstName} ${student.lastName}" (${student.regNo})? This will also remove all their payment records.`,
      () => {
        TenderCareDB.deleteTutorialStudent(studentId);
        showToast("Tutorial learner removed.", "info");
        loadTutorialTab();
        loadDashboard();
      }
    );
  }

  // ── Record Tutorial Payment ──────────────────────────────────────────────
  function openRecordTutorialPaymentModal(studentId = null, prefillMonth = null, prefillCategory = null, prefillAmount = null) {
    const form = document.getElementById("form-record-tutorial-payment");
    if (form) form.reset();

    // Populate students dropdown
    const select = document.getElementById("tut-pay-student");
    const students = TenderCareDB.getTutorialStudents();
    if (select) {
      select.innerHTML = '<option value="">-- Choose Tutorial Learner --</option>' +
        students.map(s => `<option value="${s.id}" ${studentId === s.id ? 'selected' : ''}>${s.firstName} ${s.lastName} (${s.tutorialClass}) - ${s.regNo}</option>`).join("");
    }

    // Date defaults to today
    _setVal("tut-pay-date", new Date().toISOString().slice(0, 10));

    if (studentId) {
      onTutorialPayStudentSelect(studentId);
    } else {
      const infoEl = document.getElementById("tut-pay-student-info");
      if (infoEl) infoEl.style.display = "none";
    }

    if (prefillMonth) {
      _setVal("tut-pay-category", "monthly_tuition");
      onTutorialPaymentCategoryChange("monthly_tuition");
      _setVal("tut-pay-month", prefillMonth);
    } else if (prefillCategory) {
      _setVal("tut-pay-category", prefillCategory);
      onTutorialPaymentCategoryChange(prefillCategory);
    } else {
      _setVal("tut-pay-category", "monthly_tuition");
      onTutorialPaymentCategoryChange("monthly_tuition");
    }

    if (prefillAmount) {
      _setVal("tut-pay-amount", prefillAmount);
    }

    openModal("modal-record-tutorial-payment");
  }

  function onTutorialPayStudentSelect(studentId) {
    const infoEl = document.getElementById("tut-pay-student-info");
    const student = TenderCareDB.getTutorialStudentById(studentId);
    if (!student) {
      if (infoEl) infoEl.style.display = "none";
      return;
    }

    const bal = TenderCareDB.getTutorialStudentBalance(student.id);
    if (infoEl) {
      infoEl.style.display = "block";
      const unpaidMonths = bal.monthsUnpaid.map(m => m.shortLabel).join(", ") || "None";
      infoEl.innerHTML = `<b>${student.className}</b> &bull; Monthly Fee: <b>₦${formatAmount(bal.monthlyFee, true)}</b> &bull; Pending: <b style="color:${bal.totalMonthlyDue > 0 ? '#dc2626' : '#16a34a'}">${unpaidMonths} (₦${formatAmount(bal.totalMonthlyDue, true)})</b>`;
    }

    // Default amount to student's monthly fee if category is monthly_tuition
    const cat = document.getElementById("tut-pay-category")?.value;
    if (cat === "monthly_tuition") {
      _setVal("tut-pay-amount", bal.monthlyFee);
      // Auto-select first unpaid month if available
      if (bal.monthsUnpaid.length > 0) {
        _setVal("tut-pay-month", bal.monthsUnpaid[0].id);
      }
    }
  }

  function onTutorialPaymentCategoryChange(category) {
    const monthWrap = document.getElementById("tut-pay-month-wrap");
    const feeSpecWrap = document.getElementById("tut-pay-fee-spec-wrap");
    const amountInput = document.getElementById("tut-pay-amount");

    if (category === "monthly_tuition") {
      if (monthWrap) monthWrap.style.display = "block";
      if (feeSpecWrap) feeSpecWrap.style.display = "none";

      const studentId = document.getElementById("tut-pay-student")?.value;
      const student = TenderCareDB.getTutorialStudentById(studentId);
      if (student && amountInput) {
        amountInput.value = student.monthlyFee;
      }
    } else {
      if (monthWrap) monthWrap.style.display = "none";
      if (feeSpecWrap) feeSpecWrap.style.display = "block";

      const feeSpec = document.getElementById("tut-pay-fee-spec")?.value;
      onTutorialFeeSpecChange(feeSpec);
    }
  }

  function onTutorialFeeSpecChange(feeSpec) {
    const customInput = document.getElementById("tut-pay-custom-fee-name");
    const amountInput = document.getElementById("tut-pay-amount");
    if (!feeSpec) return;

    if (feeSpec.includes("Other")) {
      if (customInput) customInput.style.display = "block";
      if (amountInput) amountInput.value = "";
    } else {
      if (customInput) customInput.style.display = "none";
      if (feeSpec.includes("WAEC Examination")) amountInput.value = 65000;
      else if (feeSpec.includes("NECO Examination")) amountInput.value = 60000;
      else if (feeSpec.includes("BECE Examination")) amountInput.value = 25000;
      else if (feeSpec.includes("Mock")) amountInput.value = 10000;
      else if (feeSpec.includes("Practical")) amountInput.value = 20000;
      else if (feeSpec.includes("Camping")) amountInput.value = 15000;
      else if (feeSpec.includes("Materials")) amountInput.value = 5000;
    }
  }

  function saveTutorialPayment(e) {
    if (e) e.preventDefault();
    const studentId = document.getElementById("tut-pay-student")?.value;
    const student = TenderCareDB.getTutorialStudentById(studentId);
    if (!student) return showAlert("Please select a valid tutorial learner.");

    const category = document.getElementById("tut-pay-category")?.value || "monthly_tuition";
    const amount = Number(document.getElementById("tut-pay-amount")?.value) || 0;
    if (amount <= 0) return showAlert("Please enter a valid amount.");

    const paymentMethod = document.getElementById("tut-pay-method")?.value || "Bank Transfer";
    const date = document.getElementById("tut-pay-date")?.value || new Date().toISOString().slice(0, 10);
    const reference = document.getElementById("tut-pay-ref")?.value.trim() || "";
    const notes = document.getElementById("tut-pay-notes")?.value.trim() || "";
    const shouldPrint = document.getElementById("tut-pay-print-check")?.checked;

    let month = null;
    let monthLabel = null;
    let categoryName = "Monthly Tutorial Fee";

    if (category === "monthly_tuition") {
      month = document.getElementById("tut-pay-month")?.value || "october";
      const mObj = (TenderCareDB.getTutorialMonths ? TenderCareDB.getTutorialMonths() : []).find(m => m.id === month);
      monthLabel = mObj ? mObj.label : month.toUpperCase();
      categoryName = `Monthly Tutorial Fee (${monthLabel})`;
    } else {
      const feeSpec = document.getElementById("tut-pay-fee-spec")?.value || "Examination Fee";
      if (feeSpec.includes("Other")) {
        categoryName = document.getElementById("tut-pay-custom-fee-name")?.value.trim() || "Optional / Special Fee";
      } else {
        categoryName = feeSpec;
      }
    }

    const payment = TenderCareDB.addTutorialPayment({
      studentId: student.id,
      studentName: `${student.firstName} ${student.lastName}`,
      tutorialClass: student.tutorialClass,
      category,
      categoryName,
      month,
      monthLabel,
      amount,
      paymentMethod,
      reference,
      date,
      notes
    });

    closeModal("modal-record-tutorial-payment");
    showToast(`Stakeholders payment of ₦${formatAmount(amount, true)} recorded successfully!`, "success");

    loadTutorialTab();
    loadDashboard();
    loadOverviewTab();

    if (shouldPrint && payment) {
      setTimeout(() => {
        TenderCareReports.printTutorialReceipt(payment.id);
      }, 300);
    }
  }

  function deleteTutorialPayment(paymentId) {
    const payment = TenderCareDB.getTutorialPaymentById(paymentId);
    if (!payment) return;

    showConfirm(
      `Are you sure you want to delete payment ${payment.receiptNo} of ₦${formatAmount(payment.amount, true)} for ${payment.studentName}?`,
      () => {
        TenderCareDB.deleteTutorialPayment(paymentId);
        showToast("Payment deleted successfully.", "info");
        loadTutorialTab();
        loadDashboard();
        loadOverviewTab();
      }
    );
  }

  // ── Tutorial Student Profile Modal ───────────────────────────────────────
  function openTutorialProfile(studentId) {
    const student = TenderCareDB.getTutorialStudentById(studentId);
    if (!student) return showAlert("Learner record not found.");

    const bal = TenderCareDB.getTutorialStudentBalance(student.id);
    const payments = TenderCareDB.getTutorialPayments({ studentId: student.id });
    const months = TenderCareDB.getTutorialMonths ? TenderCareDB.getTutorialMonths() : [];

    _setText("tut-prof-avatar", student.firstName.charAt(0));
    _setText("tut-prof-name", `${student.firstName} ${student.lastName}`);
    _setText("tut-prof-class", `${student.className} &bull; Reg: ${student.regNo} &bull; Enrolled: ${student.enrolledDate || 'October 2026'}`);

    const paidIds = new Set(bal ? bal.paidMonthIds : []);

    const monthsHtml = months.map(m => {
      const isPaid = paidIds.has(m.id);
      const isExpected = bal.monthsExpected.some(em => em.id === m.id);

      let badge = '';
      if (isPaid) {
        badge = '<span style="background:#dcfce7;color:#15803d;padding:2px 6px;border-radius:4px;font-size:10px;font-weight:700">✓ Paid</span>';
      } else if (isExpected) {
        badge = `<button onclick="TenderCareApp.closeModal('modal-tutorial-profile');TenderCareApp.openRecordTutorialPaymentModal('${student.id}', '${m.id}')" style="background:#fee2e2;color:#b91c1c;border:none;padding:2px 6px;border-radius:4px;font-size:10px;font-weight:700;cursor:pointer">Pay Due</button>`;
      } else {
        badge = '<span style="color:var(--gray-400);font-size:10px">Upcoming</span>';
      }

      return `
        <div style="border:1px solid #e2e8f0;border-radius:8px;padding:8px 10px;display:flex;justify-content:space-between;align-items:center;background:#fff">
          <div>
            <div style="font-weight:700;font-size:11px">${m.label}</div>
            <div style="font-size:10px;color:var(--gray-500)">₦${formatAmount(bal.monthlyFee, true)}</div>
          </div>
          <div>${badge}</div>
        </div>
      `;
    }).join("");

    const paymentsRows = payments.map(p => `
      <tr>
        <td style="font-family:monospace;font-weight:700">${p.receiptNo}</td>
        <td>${p.date}</td>
        <td>${p.categoryName}</td>
        <td style="font-weight:700;color:#059669">₦${formatAmount(p.amount, true)}</td>
        <td>${p.paymentMethod}</td>
        <td>
          <button class="btn-sm" style="background:#0f766e;color:#fff;border:none;border-radius:4px;padding:2px 6px" onclick="TenderCareReports.printTutorialReceipt('${p.id}')">
            <i class="fas fa-print"></i>
          </button>
        </td>
      </tr>
    `).join("");

    const body = document.getElementById("tut-prof-body");
    if (body) {
      body.innerHTML = `
        <div style="display:grid;grid-template-columns:repeat(4, 1fr);gap:10px;margin-bottom:18px">
          <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:10px">
            <div style="font-size:10.5px;color:var(--gray-500)">Monthly Fee</div>
            <div style="font-size:15px;font-weight:800;color:#0f766e;margin-top:2px">₦${formatAmount(bal.monthlyFee, true)}</div>
          </div>
          <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:10px">
            <div style="font-size:10.5px;color:var(--gray-500)">Months Paid</div>
            <div style="font-size:15px;font-weight:800;color:#15803d;margin-top:2px">${bal.monthsPaid.length} of ${bal.monthsExpected.length}</div>
          </div>
          <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:10px">
            <div style="font-size:10.5px;color:var(--gray-500)">Total Paid</div>
            <div style="font-size:15px;font-weight:800;color:#059669;margin-top:2px">₦${formatAmount(bal.totalPaid, true)}</div>
          </div>
          <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:10px">
            <div style="font-size:10.5px;color:var(--gray-500)">Monthly Due</div>
            <div style="font-size:15px;font-weight:800;color:${bal.totalMonthlyDue > 0 ? '#dc2626' : '#16a34a'};margin-top:2px">
              ₦${formatAmount(bal.totalMonthlyDue, true)}
            </div>
          </div>
        </div>

        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px">
          <h4 style="margin:0;font-size:13px;font-weight:700">Monthly Billing Schedule (October 2026 onwards)</h4>
          <div style="display:flex;gap:6px">
            <button class="btn-sm btn-primary" onclick="TenderCareApp.closeModal('modal-tutorial-profile');TenderCareApp.openRecordTutorialPaymentModal('${student.id}')" style="background:#10b981;border:none">
              <i class="fas fa-plus"></i> Record Payment
            </button>
            <button class="btn-sm btn-secondary" onclick="TenderCareReports.printTutorialStudentStatement('${student.id}')">
              <i class="fas fa-print"></i> Print Statement
            </button>
          </div>
        </div>

        <div style="display:grid;grid-template-columns:repeat(auto-fill, minmax(130px, 1fr));gap:8px;margin-bottom:20px">
          ${monthsHtml}
        </div>

        <h4 style="margin:16px 0 8px;font-size:13px;font-weight:700">Payments &amp; Remittances History (${payments.length})</h4>
        <div style="max-height:200px;overflow-y:auto;border:1px solid #e2e8f0;border-radius:8px">
          <table class="data-table" style="font-size:11.5px;margin:0">
            <thead>
              <tr><th>Receipt No</th><th>Date</th><th>Category</th><th>Amount</th><th>Method</th><th>Action</th></tr>
            </thead>
            <tbody>
              ${payments.length ? paymentsRows : '<tr><td colspan="6" style="text-align:center;color:var(--gray-500);padding:15px">No payments on record yet.</td></tr>'}
            </tbody>
          </table>
        </div>
      `;
    }

    openModal("modal-tutorial-profile");
  }

  // ── Stakeholders Revenue Breakdown Modal ─────────────────────────────────
  function openStakeholdersModal() {
    const summary = TenderCareDB.getTutorialSummary ? TenderCareDB.getTutorialSummary() : {
      totalStakeholdersRevenue: 0, monthlyTuitionRevenue: 0,
      examFeesRevenue: 0, optionalFeesRevenue: 0,
      jss3Revenue: 0, ss3Revenue: 0,
      byMonthRevenue: {}, totalStudents: 0
    };

    const payments = TenderCareDB.getTutorialPayments ? TenderCareDB.getTutorialPayments() : [];
    const months = TenderCareDB.getTutorialMonths ? TenderCareDB.getTutorialMonths() : [];

    const monthCards = months.map(m => {
      const rev = summary.byMonthRevenue ? (summary.byMonthRevenue[m.id] || 0) : 0;
      return `
        <div style="background:#fff;border:1px solid #e2e8f0;border-radius:8px;padding:8px 10px;text-align:center">
          <div style="font-size:10px;color:var(--gray-500);font-weight:600">${m.shortLabel}</div>
          <div style="font-size:12.5px;font-weight:800;color:${rev > 0 ? '#059669' : 'var(--gray-400)'};margin-top:2px">
            ₦${formatAmount(rev, true)}
          </div>
        </div>
      `;
    }).join("");

    const recentRows = payments.slice(0, 8).map(p => `
      <tr>
        <td style="font-family:monospace;font-weight:700;color:#0f766e">${p.receiptNo}</td>
        <td>${p.date}</td>
        <td style="font-weight:700">${p.studentName}</td>
        <td><span class="badge" style="font-size:10px">${p.tutorialClass}</span></td>
        <td>${p.categoryName}</td>
        <td style="font-weight:800;color:#059669">₦${formatAmount(p.amount, true)}</td>
        <td style="text-align:right">
          <button class="btn-sm" style="background:#0f766e;color:#fff;border:none;border-radius:4px;padding:3px 7px" onclick="TenderCareReports.printTutorialReceipt('${p.id}')">
            <i class="fas fa-print"></i>
          </button>
        </td>
      </tr>
    `).join("");

    const body = document.getElementById("stakeholders-breakdown-body");
    if (body) {
      body.innerHTML = `
        <!-- Hero Total -->
        <div style="background:linear-gradient(135deg, #fef3c7, #fde68a);border:1px solid #fcd34d;border-radius:12px;padding:16px 20px;display:flex;justify-content:space-between;align-items:center;margin-bottom:18px">
          <div>
            <div style="font-size:12px;font-weight:700;color:#92400e;text-transform:uppercase;letter-spacing:0.5px">Total Stakeholders Revenue Realized</div>
            <div style="font-size:26px;font-weight:900;color:#78350f;margin-top:2px">₦${formatAmount(summary.totalStakeholdersRevenue, true)}</div>
            <div style="font-size:11px;color:#b45309;margin-top:2px">
              ✓ Pooled into School Operating Total Revenue &bull; Tracked separately from regular term school fees
            </div>
          </div>
          <div style="display:flex;flex-direction:column;gap:6px">
            <button class="btn-sm btn-primary" onclick="TenderCareReports.printStakeholdersRevenueReport()" style="background:#78350f;border:none">
              <i class="fas fa-print"></i> Print Statement
            </button>
            <button class="btn-sm btn-secondary" onclick="TenderCareApp.closeModal('modal-stakeholders-breakdown');TenderCareApp.switchTab('tutorial')">
              <i class="fas fa-external-link-alt"></i> Go to Tutorial Section
            </button>
          </div>
        </div>

        <!-- 4 Key Inflow Categories -->
        <div style="display:grid;grid-template-columns:repeat(auto-fit, minmax(140px, 1fr));gap:10px;margin-bottom:18px">
          <div style="background:#f8fafc;border:1px solid #e2e8f0;border-left:4px solid #0f766e;border-radius:8px;padding:10px">
            <div style="font-size:10.5px;color:var(--gray-500);font-weight:600">Monthly Tuition</div>
            <div style="font-size:15px;font-weight:800;color:#0f766e;margin-top:2px">₦${formatAmount(summary.monthlyTuitionRevenue, true)}</div>
            <div style="font-size:9.5px;color:var(--gray-400)">Oct 2026 onwards</div>
          </div>

          <div style="background:#f8fafc;border:1px solid #e2e8f0;border-left:4px solid #7c3aed;border-radius:8px;padding:10px">
            <div style="font-size:10.5px;color:var(--gray-500);font-weight:600">Exam Fees</div>
            <div style="font-size:15px;font-weight:800;color:#7c3aed;margin-top:2px">₦${formatAmount(summary.examFeesRevenue, true)}</div>
            <div style="font-size:9.5px;color:var(--gray-400)">WAEC, NECO, BECE</div>
          </div>

          <div style="background:#f8fafc;border:1px solid #e2e8f0;border-left:4px solid #f59e0b;border-radius:8px;padding:10px">
            <div style="font-size:10.5px;color:var(--gray-500);font-weight:600">Special Levies</div>
            <div style="font-size:15px;font-weight:800;color:#d97706;margin-top:2px">₦${formatAmount(summary.optionalFeesRevenue, true)}</div>
            <div style="font-size:9.5px;color:var(--gray-400)">Practical &amp; Logistics</div>
          </div>

          <div style="background:#f8fafc;border:1px solid #e2e8f0;border-left:4px solid #10b981;border-radius:8px;padding:10px">
            <div style="font-size:10.5px;color:var(--gray-500);font-weight:600">Class Inflows</div>
            <div style="font-size:12px;font-weight:700;color:#0f172a;margin-top:2px">
              SS3: <b>₦${formatAmount(summary.ss3Revenue, true)}</b><br>
              JSS3: <b>₦${formatAmount(summary.jss3Revenue, true)}</b>
            </div>
          </div>
        </div>

        <!-- Monthly Timeline -->
        <h4 style="margin:16px 0 8px;font-size:12.5px;font-weight:700">Monthly Tuition Inflow Timeline</h4>
        <div style="display:grid;grid-template-columns:repeat(auto-fit, minmax(115px, 1fr));gap:8px;margin-bottom:18px">
          ${monthCards}
        </div>

        <!-- Recent Payments Table -->
        <h4 style="margin:16px 0 8px;font-size:12.5px;font-weight:700">Recent Stakeholders Remittances</h4>
        <div style="max-height:220px;overflow-y:auto;border:1px solid #e2e8f0;border-radius:8px">
          <table class="data-table" style="font-size:11.5px;margin:0">
            <thead>
              <tr><th>Receipt No</th><th>Date</th><th>Learner</th><th>Class</th><th>Category</th><th>Amount</th><th>Action</th></tr>
            </thead>
            <tbody>
              ${payments.length ? recentRows : '<tr><td colspan="7" style="text-align:center;color:var(--gray-500);padding:15px">No Stakeholders payments logged yet.</td></tr>'}
            </tbody>
          </table>
        </div>
      `;
    }

    openModal("modal-stakeholders-breakdown");
  }

  // ── INSTITUTIONAL SYSTEM SETTINGS CONTROLLER ─────────────────────────────
  let currentSettingsSubTab = "profile";

  function applyConfigToDom(cfg) {
    if (!cfg || typeof cfg !== "object") return;
    const schoolName = cfg.schoolName || "TENDER CARE SCHOOLS";
    const shortName = cfg.schoolShortName || schoolName;
    const acronym = cfg.acronym || "TCS";
    const session = cfg.currentSession || "2026/2027";
    const term = cfg.currentTerm || "1st Term";

    document.querySelectorAll(".school-name-text").forEach(el => { el.textContent = schoolName; });
    document.querySelectorAll(".school-short-name-text").forEach(el => { el.textContent = shortName; });
    document.querySelectorAll(".school-motto-text").forEach(el => { el.textContent = cfg.motto || "Nurturing Excellence"; });
    document.querySelectorAll(".school-acronym-text").forEach(el => { el.textContent = acronym; });
    document.querySelectorAll(".school-address-text").forEach(el => { el.textContent = cfg.address || ""; });
    document.querySelectorAll(".school-phone-text").forEach(el => { el.textContent = cfg.phone || ""; });
    document.querySelectorAll(".school-email-text").forEach(el => { el.textContent = cfg.contactEmail || ""; });
    document.querySelectorAll(".school-session-text").forEach(el => { el.textContent = session; });
    document.querySelectorAll(".school-term-text").forEach(el => { el.textContent = term; });
    const sidebarSub = document.querySelector("#sidebar .sidebar-brand p");
    if (sidebarSub) sidebarSub.textContent = `Admin Portal — ${session}`;
  }

  function switchSettingsSubTab(subTab) {
    currentSettingsSubTab = subTab;
    document.querySelectorAll(".settings-subpanel").forEach(p => p.classList.add("hidden"));
    const target = document.getElementById("set-panel-" + subTab);
    if (target) target.classList.remove("hidden");

    const tabs = ["profile", "finance", "security", "database"];
    tabs.forEach(t => {
      const btn = document.getElementById("set-subtab-" + t + "-btn");
      if (btn) btn.className = (t === subTab) ? "btn-primary" : "btn-secondary";
    });
  }

  function loadSettingsTab() {
    const cfg = TenderCareDB.getConfig ? TenderCareDB.getConfig() : {};

    const elName = document.getElementById("set-school-name");
    const elShort = document.getElementById("set-school-short-name");
    const elAcronym = document.getElementById("set-school-acronym");
    const elMotto = document.getElementById("set-school-motto");
    const elAddress = document.getElementById("set-school-address");
    const elPhone = document.getElementById("set-school-phone");
    const elAdminPhone = document.getElementById("set-school-admin-phone");
    const elEmail = document.getElementById("set-school-email");
    const elWeb = document.getElementById("set-school-website");

    if (elName) elName.value = cfg.schoolName || "TENDER CARE SCHOOLS";
    if (elShort) elShort.value = cfg.schoolShortName || "TENDER CARE";
    if (elAcronym) elAcronym.value = cfg.acronym || "TCS";
    if (elMotto) elMotto.value = cfg.motto || "Nurturing Excellence";
    if (elAddress) elAddress.value = cfg.address || "Plot 1-5 Excellence Drive, Tender Care Campus, Ogun State";
    if (elPhone) elPhone.value = cfg.phone || "0800-000-0000";
    if (elAdminPhone) elAdminPhone.value = cfg.adminContact || cfg.phone || "0800-000-0000";
    if (elEmail) elEmail.value = cfg.contactEmail || "admin@tendercareschools.edu.ng";
    if (elWeb) elWeb.value = cfg.websiteUrl || "https://tendercareschools.edu.ng";

    const elSession = document.getElementById("set-current-session");
    const elTerm = document.getElementById("set-current-term");
    const elCurrency = document.getElementById("set-currency-symbol");
    const elBank = document.getElementById("set-bank-name");
    const elAccName = document.getElementById("set-account-name");
    const elAccNum = document.getElementById("set-account-number");
    const elTin = document.getElementById("set-tin-number");

    if (elSession) elSession.value = cfg.currentSession || "2026/2027";
    if (elTerm) elTerm.value = cfg.currentTerm || "1st Term";
    if (elCurrency) elCurrency.value = cfg.currencySymbol || cfg.currency || "₦";

    const bank = cfg.bankDetails || {};
    if (elBank) elBank.value = bank.bankName || bank.name || "";
    if (elAccName) elAccName.value = bank.accountName || (cfg.schoolName || "TENDER CARE SCHOOLS") + " - BURSARY";
    if (elAccNum) elAccNum.value = bank.accountNumber || "";
    if (elTin) elTin.value = bank.tinNumber || "";

    switchSettingsSubTab(currentSettingsSubTab);
  }

  function saveSettingsForm() {
    const schoolName = (document.getElementById("set-school-name")?.value || "").trim();
    if (!schoolName) {
      showAlert("School name is required", "error");
      return;
    }

    const bankNameVal = (document.getElementById("set-bank-name")?.value || "").trim();
    const updatedConfig = {
      schoolName: schoolName,
      schoolShortName: (document.getElementById("set-school-short-name")?.value || "").trim() || schoolName,
      acronym: (document.getElementById("set-school-acronym")?.value || "TCS").trim().toUpperCase(),
      motto: (document.getElementById("set-school-motto")?.value || "").trim(),
      address: (document.getElementById("set-school-address")?.value || "").trim(),
      phone: (document.getElementById("set-school-phone")?.value || "").trim(),
      adminContact: (document.getElementById("set-school-admin-phone")?.value || "").trim(),
      contactEmail: (document.getElementById("set-school-email")?.value || "").trim(),
      websiteUrl: (document.getElementById("set-school-website")?.value || "").trim(),
      currentSession: (document.getElementById("set-current-session")?.value || "2026/2027").trim(),
      currentTerm: (document.getElementById("set-current-term")?.value || "1st Term").trim(),
      currency: (document.getElementById("set-currency-symbol")?.value || "₦").trim(),
      currencySymbol: (document.getElementById("set-currency-symbol")?.value || "₦").trim(),
      bankDetails: {
        name: bankNameVal,
        bankName: bankNameVal,
        accountName: (document.getElementById("set-account-name")?.value || "").trim(),
        accountNumber: (document.getElementById("set-account-number")?.value || "").trim(),
        tinNumber: (document.getElementById("set-tin-number")?.value || "").trim()
      }
    };

    if (TenderCareDB.saveConfig) {
      TenderCareDB.saveConfig(updatedConfig);
    }

    applyConfigToDom(updatedConfig);
    showToast("✓ System settings successfully updated and live!", "success");
  }

  async function changeAdminPasswordSubmit() {
    const targetUser = (document.getElementById("set-admin-username")?.value || "admin").trim().toLowerCase();
    const oldPass = (document.getElementById("set-old-password")?.value || "").trim();
    const newPass = (document.getElementById("set-new-password")?.value || "").trim();
    const confirmPass = (document.getElementById("set-confirm-password")?.value || "").trim();
    const submitBtn = document.getElementById("set-change-pwd-btn");

    if (!oldPass || !newPass) {
      showAlert("Please enter both current and new password.", "error");
      return;
    }
    if (newPass !== confirmPass) {
      showAlert("New passwords do not match. Please re-enter.", "error");
      return;
    }
    if (newPass.length < 6) {
      showAlert("Password must be at least 6 characters long.", "error");
      return;
    }

    const origHtml = submitBtn ? submitBtn.innerHTML : "";
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin" style="margin-right:4px"></i> Saving to Cloud Backend...';
    }

    const res = TenderCareDB.updateAdminPassword ? TenderCareDB.updateAdminPassword(oldPass, newPass, targetUser) : { success: false, message: "Method not available" };
    if (res.success) {
      let cloudRes = null;
      if (res.cloudPromise && typeof res.cloudPromise.then === "function") {
        try { cloudRes = await res.cloudPromise; } catch (_) {}
      } else if (res.updatedCfg && window.TenderCareFirebase && window.TenderCareFirebase.saveSchoolConfig) {
        try { cloudRes = await window.TenderCareFirebase.saveSchoolConfig(res.updatedCfg); } catch (_) {}
      }

      document.getElementById("set-old-password").value = "";
      document.getElementById("set-new-password").value = "";
      document.getElementById("set-confirm-password").value = "";

      if (cloudRes && cloudRes.ok) {
        showToast(`✓ Password for "${targetUser}" updated & synced to Cloud Backend!`, "success");
      } else {
        showToast(`✓ Password updated locally and queued for Cloud Sync on reconnect.`, "warning");
      }
    } else {
      showAlert(res.message, "error");
    }

    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.innerHTML = origHtml;
    }
  }

  function confirmResetDatabase() {
    showConfirm(
      "Are you sure you want to completely reset and clear all transactional records?<br><small style='color:#64748b'>All learners, payments, expenses, stock, staff, and tutorial records will be cleared for a fresh start (your school settings and password are preserved).</small>",
      () => {
        if (TenderCareDB.resetDatabase) {
          TenderCareDB.resetDatabase();
        } else {
          TenderCareDB.clearAllData();
        }
        showToast("✓ Database successfully reset. All records are clean and fresh.", "info", 4000);
        refreshCurrentTab();
      }
    );
  }

  return {
    openModal,
    exportDatabaseBackup,
    importDatabaseBackup,
    openBulkPaymentImport,
    downloadPaymentCsvTemplate,
    loadBulkCsvFile,
    parseBulkCsv,
    confirmBulkImport,
    init,
    switchTab,
    toggleSidebar,
    refreshCurrentTab,
    manualCloudSync,
    cleanBackendDuplicatesAndSync,
    openStudentProfile,
    openEnrollModal,
    openRecordPayment,
    addPaymentItemRow,
    removePaymentItemRow,
    onPaymentItemCategoryChange,
    onStockItemQtyChange,
    quickPickStationery,
    updatePaymentItemsSummary,
    quickSelectPaymentCategory,
    quickSelectDaycareCycle,
    openEditStudentModal,
    handleEditStudentSubmit,
    openEditPaymentModal,
    handleEditPaymentSubmit,
    openLogExpenseModal,
    addExpenseItemRow,
    removeExpenseItemRow,
    updateExpenseItemsSummary,
    openClassDetail,
    confirmDeleteStudent,
    confirmDeletePayment,
    confirmDeleteExpense,
    openEditExpenseModal,
    handleEditExpenseSubmit,
    loadStocksTab,
    checkStockAlerts,
    openAddStockModal,
    handleAddStockSubmit,
    openEditStockModal,
    handleEditStockSubmit,
    openSellStockModal,
    _updateSellTotal,
    handleSellStockSubmit,
    openRestockModal,
    handleRestockSubmit,
    confirmDeleteStock,
    handleEnrollSubmit,
    handlePaymentSubmit,
    handleExpenseSubmit,
    loadDashboard,
    loadLearnersTab,
    setLearnersPage,
    setLearnersPageSize,
    loadClassHub,
    loadClearanceTab,
    onClearanceSectionChange,
    selectClearedOnly,
    selectPendingOnly,
    toggleSelectAllClearance,
    updateClearanceSelectionCount,
    printSelectedClearancePasses,
    printSingleClearancePass,
    printSelectedFeeReminders,
    printSingleFeeReminder,
    loadPaymentsTab,
    loadReportsTab,
    onFeeNoticeSectionChange,
    onFeeNoticeClassChange,
    onFeeNoticeTargetChange,
    addAdditionalFeeRow,
    removeAdditionalFeeRow,
    updateAdditionalFeesSummary,
    getAdditionalFeeItems,
    getStudentNextTermExtraItems,
    openLearnerBillItemsModal,
    addLearnerBillItemRow,
    removeLearnerBillItemRow,
    updateLearnerBillItemsSummary,
    clearAllLearnerBillItems,
    saveLearnerBillItems,
    renderFeeNoticeRoster,
    onRosterFeeInput,
    applyBatchNextTermFee,
    printSingleStudentBill,
    generateFeeNotices,
    onCatReportSectionChange,

    onClsReportSectionChange,
    toggleExpCatDropdown,
    expCatAllChange,
    expCatChange,
    expCatSelectAll,
    expCatClearAll,
    getSelectedExpenseCategories,
    loadExpensesTab,
    loadOverviewTab,
    closeModal,
    toggleFullyPaid,
    parseAmount,
    formatAmount,
    showToast,
    showConfirm,
    showAlert,
    loadSalaryTab,
    resetSalaryFilters,
    openAddStaffModal,
    openEditStaffModal,
    saveStaff,
    deleteStaff,
    openPaySalaryModal,
    onSalaryStaffSelect,
    saveSalaryPayment,
    deleteSalaryPayment,
    printSalaryReport,
    openStaffLoansManager,
    openStaffLoanModal,
    onLoanStaffSelect,
    switchLoanActionTab,
    saveLoanRepayment,
    saveLoanDisbursement,
    deleteLoanTransaction,
    printCurrentStaffLoanStatement,

    loadTutorialTab,
    renderTutorialKPIs,
    switchTutorialSubTab,
    renderTutorialLearners,
    renderTutorialMonthlyMatrix,
    renderTutorialPayments,
    resetTutorialFilters,
    resetTutorialPayFilters,
    openEnrollTutorialModal,
    onTutorialClassChange,
    saveTutorialStudent,
    deleteTutorialStudent,
    openRecordTutorialPaymentModal,
    onTutorialPayStudentSelect,
    onTutorialPaymentCategoryChange,
    onTutorialFeeSpecChange,
    saveTutorialPayment,
    deleteTutorialPayment,
    openTutorialProfile,
    openStakeholdersModal,
    calcSalaryNetPay,
    applyConfigToDom,
    switchSettingsSubTab,
    loadSettingsTab,
    saveSettingsForm,
    changeAdminPasswordSubmit,
    confirmResetDatabase,
  };
})();

window.TenderCareApp = TenderCareApp;
window.addEventListener("DOMContentLoaded", () => TenderCareApp.init());
