/**
 * Tender Care Schools - Complete Data Schema v5 (Cleaned & Reset)
 * 2026/2027 Academic Session
 * Fresh start: Zero dummy students, zero dummy payments, zero dummy expenses.
 * Clean, production-ready schema with:
 * - Expected Term School Fee per learner
 * - Arrears-first payment deduction
 * - Outstanding calculation per learner (arrears, term fee, and total)
 * - Flexible amounts with decimal kobo and thousands separators
 */

// ─── School Section & Class Definitions ───────────────────────────────────
const SCHOOL_SECTIONS = {
  primary: {
    id: "primary",
    name: "Primary School",
    icon: "fas fa-child",
    color: "emerald",
    classes: [
      "Day Care", "Creche",
      "KG 1A", "KG 1B",
      "KG 2A", "KG 2B",
      "Nursery 1A", "Nursery 1B",
      "Nursery 2A", "Nursery 2B",
      "Primary 1A", "Primary 1B",
      "Primary 2A", "Primary 2B",
      "Primary 3A", "Primary 3B",
      "Primary 4A", "Primary 4B",
      "Primary 5A", "Primary 5B",
      "Primary 6A", "Primary 6B"
    ]
  },
  junior: {
    id: "junior",
    name: "Junior College",
    icon: "fas fa-school",
    color: "sky",
    classes: [
      "JSS 1A", "JSS 1B",
      "JSS 2A", "JSS 2B",
      "JSS 3A", "JSS 3B"
    ]
  },
  senior: {
    id: "senior",
    name: "Senior College",
    icon: "fas fa-graduation-cap",
    color: "purple",
    classes: [
      "SSS 1 Science", "SSS 1 Art", "SSS 1 Commercial",
      "SSS 2 Science", "SSS 2 Art", "SSS 2 Commercial",
      "SSS 3 Science", "SSS 3 Art", "SSS 3 Commercial"
    ]
  }
};

const ALL_CLASSES = [
  ...SCHOOL_SECTIONS.primary.classes,
  ...SCHOOL_SECTIONS.junior.classes,
  ...SCHOOL_SECTIONS.senior.classes
];

function getSectionByClass(className) {
  for (const [key, sec] of Object.entries(SCHOOL_SECTIONS)) {
    if (sec.classes.includes(className)) return sec;
  }
  return null;
}

// ─── Expense Accounts ───────────────────────────────────────────────────
const EXPENSE_ACCOUNTS = [
  { id: "general", name: "General / Central Account", icon: "fas fa-university", color: "#475569" },
  { id: "primary", name: "Primary School Account", icon: "fas fa-child", color: "#d97706" },
  { id: "junior",  name: "Junior College Account", icon: "fas fa-book-reader", color: "#0284c7" },
  { id: "senior",  name: "Senior College Account", icon: "fas fa-graduation-cap", color: "#7c3aed" }
];
if (typeof window !== "undefined") window.EXPENSE_ACCOUNTS = EXPENSE_ACCOUNTS;

// ─── Clean Initial State (Zero Dummy Data) ────────────────────────────────

// ─── Tutorial & Stakeholders Configuration (JSS 3 BECE & SS 3 WAEC) ────────
const TUTORIAL_CLASSES = [
  { id: "JSS 3", name: "JSS 3 (BECE Exam)", exam: "BECE", defaultMonthlyFee: 10000, description: "Junior Secondary BECE Intensive Preparation" },
  { id: "SS 3", name: "SS 3 (WAEC Exam)", exam: "WAEC", defaultMonthlyFee: 15000, description: "Senior Secondary WAEC & NECO Intensive Preparation" }
];

const TUTORIAL_MONTHS = [
  { id: "october", label: "October 2026", shortLabel: "Oct 2026", order: 1, year: 2026, monthIndex: 9 },
  { id: "november", label: "November 2026", shortLabel: "Nov 2026", order: 2, year: 2026, monthIndex: 10 },
  { id: "december", label: "December 2026", shortLabel: "Dec 2026", order: 3, year: 2026, monthIndex: 11 },
  { id: "january", label: "January 2027", shortLabel: "Jan 2027", order: 4, year: 2027, monthIndex: 0 },
  { id: "february", label: "February 2027", shortLabel: "Feb 2027", order: 5, year: 2027, monthIndex: 1 },
  { id: "march", label: "March 2027", shortLabel: "Mar 2027", order: 6, year: 2027, monthIndex: 2 },
  { id: "april", label: "April 2027", shortLabel: "Apr 2027", order: 7, year: 2027, monthIndex: 3 },
  { id: "may", label: "May 2027", shortLabel: "May 2027", order: 8, year: 2027, monthIndex: 4 },
  { id: "june", label: "June 2027", shortLabel: "Jun 2027", order: 9, year: 2027, monthIndex: 5 },
  { id: "july", label: "July 2027", shortLabel: "Jul 2027", order: 10, year: 2027, monthIndex: 6 }
];

const TUTORIAL_FEE_CATEGORIES = [
  { id: "monthly_tuition", name: "Monthly Tutorial Fee", isMonthly: true, description: "Monthly tuition starting from October" },
  { id: "bece_exam_fee", name: "BECE Examination Fee", forClass: "JSS 3", defaultAmount: 25000 },
  { id: "bece_lesson_fee", name: "BECE Special Extension Lesson", forClass: "JSS 3", defaultAmount: 10000 },
  { id: "waec_exam_fee", name: "WAEC Examination Fee", forClass: "SS 3", defaultAmount: 65000 },
  { id: "neco_exam_fee", name: "NECO Examination Fee", forClass: "SS 3", defaultAmount: 60000 },
  { id: "mock_exams_fee", name: "Mock Examination Fee", defaultAmount: 10000 },
  { id: "waec_logistics", name: "WAEC/NECO Practical & Logistics Fee", forClass: "SS 3", defaultAmount: 20000 },
  { id: "waec_id_card", name: "WAEC / Exam ID Card Fee", defaultAmount: 4000 },
  { id: "camping_fee", name: "Intensive Weekend / Camping Fee", defaultAmount: 15000 },
  { id: "tutorial_materials", name: "Tutorial Books & Study Materials", defaultAmount: 5000 },
  { id: "optional_special", name: "Other Special / Optional Fee", isCustom: true }
];

const DEFAULT_DATA = {
  config: {
    schoolName: "TENDER CARE SCHOOLS",
    schoolShortName: "TENDER CARE",
    acronym: "TCS",
    motto: "Nurturing Excellence",
    address: "Plot 1-5 Excellence Drive, Tender Care Campus, Ogun State",
    contactEmail: "admin@tendercareschools.edu.ng",
    websiteUrl: "https://tendercareschools.edu.ng",
    phone: "0800-000-0000",
    adminContact: "0800-000-0000",
    currentSession: "2026/2027",
    currentTerm: "1st Term",
    currency: "₦",
    currencySymbol: "₦",
    bankDetails: {
      bankName: "",
      accountName: "TENDER CARE SCHOOLS",
      accountNumber: "",
      tinNumber: ""
    }
  },

  classes: ALL_CLASSES,

  feeCategories: [
    { id: "school_fees", name: "School Fees / Tuition", hasMeta: false },
    { id: "daycare_fee", name: "Day Care / Creche Monthly Fee", hasMeta: true, metaType: "daycare", forClass: null, daycare: true },
    { id: "bus_fee", name: "Bus Fare", hasMeta: true, metaType: "bus_fare" },
    { id: "uniform", name: "School Uniform", hasMeta: false },
    { id: "sport", name: "Sport Wear", hasMeta: true, metaType: "sport" },
    { id: "friday_wear", name: "Friday Wear", hasMeta: false },
    { id: "exercise_books", name: "Exercise Books", hasMeta: true, metaType: "exercise_books" },
    { id: "stationery", name: "Stationery (Pencil, Biro, Books, etc.)", hasMeta: true, metaType: "stationery" },
    { id: "textbook", name: "Textbooks", hasMeta: true, metaType: "textbook" },
    { id: "misc_1", name: "Miscellaneous 1 (Development / PTA)", hasMeta: false },
    { id: "misc_2", name: "Miscellaneous 2 (ICT / Computer Lab)", hasMeta: false },
    // JSS 3 Special Examination Fees
    { id: "bece_fee", name: "BECE Examination Fee", hasMeta: false, forClass: "JSS 3" },
    { id: "bece_lesson_fee", name: "BECE Lesson Fee", hasMeta: false, forClass: "JSS 3" },
    // SS3 Special Senior School Fees & Official Pricing
    { id: "waec_fee", name: "WAEC Examination Fee", defaultAmount: 65000, hasMeta: false, forClass: "SSS 3" },
    { id: "neco_fee", name: "NECO Examination Fee", defaultAmount: 60000, hasMeta: false, forClass: "SSS 3" },
    { id: "waec_logistics", name: "WAEC Logistics Fee", defaultAmount: 20000, hasMeta: false, forClass: "SSS 3" },
    { id: "neco_logistics", name: "NECO Logistics Fee", defaultAmount: 20000, hasMeta: false, forClass: "SSS 3" },
    { id: "waec_id_card", name: "WAEC ID Card Fee", defaultAmount: 4000, hasMeta: false, forClass: "SSS 3" },
    { id: "neco_id_card", name: "NECO ID Card Fee", defaultAmount: 4000, hasMeta: false, forClass: "SSS 3" },
    { id: "lessons_fee", name: "Morning & Afternoon Extension Lesson Fee", defaultAmount: 25000, hasMeta: false, forClass: "SSS 3" },
    { id: "mock_exams_fee", name: "3 Mock Exams Fee", defaultAmount: 10000, hasMeta: false, forClass: "SSS 3" },
    { id: "practical_fee", name: "BOTH WAEC & NECO Practical Fee", defaultAmount: 10000, hasMeta: false, forClass: "SSS 3" },
    { id: "camping_fee", name: "Monthly Intensive Camping Fee", hasMeta: false, forClass: "SSS 3" },
    { id: "other_special_fee", name: "Other SS3 Special / Optional Fees", hasMeta: true, metaType: "other_special", forClass: "SSS 3" }
  ],

  // Fresh, empty collections
  students: [],
  payments: [],
  expenses: [],
  stocks: [],
  stockSales: [],
  stockRestocks: [],
    staff: [],
  salaries: [],
  staffLoans: [],
  tutorialStudents: [],
  tutorialPayments: [],
  auditLogs: [
    {
      id: "LOG-INIT",
      timestamp: Date.now(),
      date: new Date().toLocaleString("en-GB"),
      action: "DATABASE_RESET",
      user: "System",
      details: "Tender Care Schools Database Reset Clean. Ready for live records."
    }
  ]
};

// ─── LocalStorage + Firebase DB Manager (High-Performance In-Memory Caching) ──
class TenderCareDB {
  static KEY = "TENDER_CARE_SCHOOLS_DB_V1_LIVE";
  static _cache = null;

  static init() {
    if (!localStorage.getItem(this.KEY)) {
      if (typeof window !== "undefined" && window.TenderCareCrypto) {
        window.TenderCareCrypto.setSecureStorage(localStorage, this.KEY, DEFAULT_DATA);
      } else {
        localStorage.setItem(this.KEY, JSON.stringify(DEFAULT_DATA));
      }
    }
  }

  static invalidateCache() {
    this._cache = null;
  }

  static get() {
    if (this._cache) return this._cache;
    this.init();
    try {
      const C = typeof window !== "undefined" ? window.TenderCareCrypto : null;
      let data = null;
      if (C) {
        data = C.getSecureStorage(localStorage, this.KEY);
      } else {
        const raw = localStorage.getItem(this.KEY);
        if (raw && !raw.startsWith("TCSEC1:")) data = JSON.parse(raw);
      }
      if (!data) data = JSON.parse(JSON.stringify(DEFAULT_DATA));
      if (!data.students) data.students = [];
      if (!data.payments) data.payments = [];
      if (!data.expenses) data.expenses = [];
      if (!data.stocks) data.stocks = [];
      if (!data.stockSales) data.stockSales = [];
      if (!data.stockRestocks) data.stockRestocks = [];
      if (!data.staff) data.staff = [];
      if (!data.salaries) data.salaries = [];
      if (!data.staffLoans) data.staffLoans = [];
      if (!data.tutorialStudents) data.tutorialStudents = [];
      if (!data.tutorialPayments) data.tutorialPayments = [];

      let needsSave = false;
      // Auto-migrate legacy "Catering" expense category to "Entertainment"
      if (Array.isArray(data.expenses)) {
        data.expenses.forEach(e => {
          if (e && e.category === "Catering") {
            e.category = "Entertainment";
            needsSave = true;
          }
        });
      }

      if (needsSave) {
        if (C) C.setSecureStorage(localStorage, this.KEY, data);
        else localStorage.setItem(this.KEY, JSON.stringify(data));
      }

      // Clean up legacy deleted trackers so old delete lists never poison sync
      if (data._deleted) {
        delete data._deleted;
      }
      if (!data._pendingDeletes) data._pendingDeletes = [];

      data.classes = ALL_CLASSES;

      // Ensure school configuration defaults are present
      if (!data.config) data.config = {};
      if (!data.config.schoolName) data.config.schoolName = "TENDER CARE SCHOOLS";
      if (!data.config.motto) data.config.motto = "Nurturing Excellence";
      if (!data.config.address) data.config.address = "Plot 1-5 Excellence Drive, Tender Care Campus, Ogun State";
      if (!data.config.phone) data.config.phone = "0800-000-0000";
      if (!data.config.adminContact) data.config.adminContact = "0800-000-0000";

      if (!data.feeCategories || !data.feeCategories.some(c => c.id === "stationery")) {
        data.feeCategories = DEFAULT_DATA.feeCategories;
      } else if (!data.feeCategories.some(c => c.id === "bus_fee")) {
        const dcIdx = data.feeCategories.findIndex(c => c.id === "daycare_fee");
        const insertAt = dcIdx >= 0 ? dcIdx + 1 : 1;
        data.feeCategories.splice(insertAt, 0, { id: "bus_fee", name: "Bus Fare", hasMeta: true, metaType: "bus_fare" });
        needsSave = true;
      }

      this._cache = data;
      return data;
    } catch (e) {
      console.error("DB read error, reinitializing fresh state:", e);
      const fallback = JSON.parse(JSON.stringify(DEFAULT_DATA));
      try { localStorage.setItem(this.KEY, JSON.stringify(fallback)); } catch (_) {}
      this._cache = fallback;
      return this._cache;
    }
  }

  static save(data) {
    this._cache = data;
    try {
      if (data && Array.isArray(data.auditLogs) && data.auditLogs.length > 500) {
        data.auditLogs = data.auditLogs.slice(0, 500);
      }
      if (data && data._pendingDeletes && data._pendingDeletes.length > 200) {
        data._pendingDeletes = data._pendingDeletes.slice(-200);
      }
      if (typeof window !== "undefined" && window.TenderCareCrypto) {
        window.TenderCareCrypto.setSecureStorage(localStorage, this.KEY, data);
      } else {
        localStorage.setItem(this.KEY, JSON.stringify(data));
      }
    } catch (e) {
      console.warn("Storage save error, attempting pruned retry:", e);
      try {
        if (data.auditLogs) data.auditLogs = data.auditLogs.slice(0, 100);
        if (typeof window !== "undefined" && window.TenderCareCrypto) {
          window.TenderCareCrypto.setSecureStorage(localStorage, this.KEY, data);
        } else {
          localStorage.setItem(this.KEY, JSON.stringify(data));
        }
      } catch (inner) {
        console.error("Critical storage failure:", inner);
      }
    }
  }

  static clearAllData() {
    if (typeof window !== "undefined" && window.TenderCareCrypto) {
      window.TenderCareCrypto.setSecureStorage(localStorage, this.KEY, DEFAULT_DATA);
    } else {
      localStorage.setItem(this.KEY, JSON.stringify(DEFAULT_DATA));
    }
    if (window.TenderCareApp && window.TenderCareApp.refreshCurrentTab) {
      window.TenderCareApp.refreshCurrentTab();
    }
  }

  // ── Config ──────────────────────────────────────────────────────────────
  static getConfig() {
    const data = this.get();
    let cachedCfg = {};
    try {
      const C = typeof window !== "undefined" ? window.TenderCareCrypto : null;
      if (C) {
        cachedCfg = C.getSecureStorage(localStorage, "TENDERCARE_SCHOOL_CONFIG") || {};
      } else {
        const raw = typeof localStorage !== "undefined" && localStorage.getItem("TENDERCARE_SCHOOL_CONFIG");
        if (raw && !raw.startsWith("TCSEC1:")) cachedCfg = JSON.parse(raw);
      }
    } catch (_) {}
    const liveCfg = (typeof window !== "undefined" && window.TENDERCARE_CONFIG) ? window.TENDERCARE_CONFIG : {};
    return Object.assign({}, DEFAULT_DATA.config, cachedCfg, data.config || {}, liveCfg);
  }
  static updateConfig(newConfig) {
    return this.saveConfig(newConfig);
  }

  static saveConfig(newConfig) {
    const db = this.get();
    db.config = Object.assign({}, DEFAULT_DATA.config, db.config || {}, newConfig);
    this.save(db);
    try {
      if (typeof localStorage !== "undefined") {
        if (typeof window !== "undefined" && window.TenderCareCrypto) {
          window.TenderCareCrypto.setSecureStorage(localStorage, "TENDERCARE_SCHOOL_CONFIG", db.config);
        } else {
          localStorage.setItem("TENDERCARE_SCHOOL_CONFIG", JSON.stringify(db.config));
        }
      }
      if (typeof window !== "undefined") {
        window.TENDERCARE_CONFIG = Object.assign({}, window.TENDERCARE_CONFIG || {}, db.config);
        window.dispatchEvent(new CustomEvent("tendercare:configUpdated", { detail: db.config }));
      }
    } catch (e) {
      console.warn("Could not persist TENDERCARE_SCHOOL_CONFIG to storage:", e);
    }
    if (typeof window !== "undefined" && window.TenderCareFirebase && window.TenderCareFirebase.saveSchoolConfig) {
      try {
        window.TenderCareFirebase.saveSchoolConfig(db.config);
      } catch (_) {}
    }
    return true;
  }

  static resetDatabase() {
    const prevConfig = this.getConfig();
    this._cache = null;
    const clean = JSON.parse(JSON.stringify(DEFAULT_DATA));
    clean.config = Object.assign({}, clean.config, prevConfig || {});
    clean.auditLogs = [{
      id: "LOG-RESET-" + Date.now(),
      timestamp: Date.now(),
      date: new Date().toLocaleString("en-GB"),
      action: "DATABASE_RESET",
      user: (typeof sessionStorage !== "undefined" && sessionStorage.getItem("tendercare_admin_username")) || "Administrator",
      details: "Database reset cleanly via System Settings. School configuration preserved."
    }];
    this.save(clean);
    return clean;
  }

  static addAuditLog(entry) {
    const db = this.get();
    if (!db.auditLogs) db.auditLogs = [];
    const log = this._buildLog(entry.action || "SYSTEM_EVENT", entry.details || "");
    if (entry.performedBy) log.user = entry.performedBy;
    db.auditLogs.unshift(log);
    this.save(db);
    return log;
  }

  static updateAdminPassword(oldPassword, newPassword, targetUsername = "admin") {
    if (!newPassword || newPassword.length < 6) {
      return { success: false, message: "New password must be at least 6 characters." };
    }
    const C = typeof window !== "undefined" ? window.TenderCareCrypto : null;
    let creds = null;
    if (typeof window !== "undefined" && typeof window.getActiveAdminCredentials === "function") {
      creds = JSON.parse(JSON.stringify(window.getActiveAdminCredentials()));
    } else if (C) {
      creds = C.getSecureStorage(localStorage, "TENDERCARE_ADMIN_CREDS");
    } else {
      try {
        const savedCredsRaw = localStorage.getItem("TENDERCARE_ADMIN_CREDS");
        if (savedCredsRaw && !savedCredsRaw.startsWith("TCSEC1:")) creds = JSON.parse(savedCredsRaw);
      } catch (_) {}
    }
    if (!creds || !Array.isArray(creds) || creds.length === 0) {
      creds = [
        { username: "admin", salt: "8a4f2c9e1b7d3a05c6e8f2a4b9d1c3e7", passwordHash: "f443b4fd3d21cc37e306a4f2914a01416084ff33894974ad0325228309134504", role: "Super Administrator", name: "Principal Administrator" },
        { username: "bursar", salt: "3c7e9a1d5f2b8046e1c9a3d5f7b20486", passwordHash: "245ab0deffb9a475435a95ab23000da3fb3867d77aef36d8a74c8e33a1638dd9", role: "Chief Bursary Officer", name: "School Bursar" },
        { username: "records", salt: "9f1b3d5e7a2c4068b1d3f5e7a9c10248", passwordHash: "673781e01f25fb7765c47d60ec56b8e99c81df398dbf566e45cd2e499c58abcd", role: "Records Officer", name: "Academic Secretary" }
      ];
    }

    const oldPassClean = String(oldPassword || "").trim();
    const newPassClean = String(newPassword || "").trim();
    const cleanTarget = String(targetUsername || "admin").trim().toLowerCase();
    const targetAccount = creds.find(c => String(c.username || "").toLowerCase() === cleanTarget);

    const matchesOld = targetAccount && (C ? C.verifyPassword(oldPassClean, targetAccount) : targetAccount.password === oldPassClean);
    if (!matchesOld) {
      return { success: false, message: "Current password does not match administrative records." };
    }

    if (C) {
      const newSalt = C.generateSalt(16);
      targetAccount.salt = newSalt;
      targetAccount.passwordHash = C.hashPassword(newPassClean, newSalt);
      delete targetAccount.password;
    } else {
      targetAccount.password = newPassClean;
    }

    let cloudPromise = null;
    let updatedCfg = null;
    try {
      if (C) C.setSecureStorage(localStorage, "TENDERCARE_ADMIN_CREDS", creds);
      else localStorage.setItem("TENDERCARE_ADMIN_CREDS", JSON.stringify(creds));

      const data = this.get();
      if (data) {
        if (!data.config) data.config = {};
        data.config.adminCredentials = creds;
        this.save(data);
      }
      updatedCfg = Object.assign({}, this.getConfig(), { adminCredentials: creds });
      if (C) C.setSecureStorage(localStorage, "TENDERCARE_SCHOOL_CONFIG", updatedCfg);
      else localStorage.setItem("TENDERCARE_SCHOOL_CONFIG", JSON.stringify(updatedCfg));

      if (typeof window !== "undefined" && window.TENDERCARE_CONFIG) {
        window.TENDERCARE_CONFIG.adminCredentials = creds;
      }
      if (typeof window !== "undefined" && window.TenderCareFirebase && window.TenderCareFirebase.saveSchoolConfig) {
        cloudPromise = window.TenderCareFirebase.saveSchoolConfig(updatedCfg);
      }
    } catch (e) {
      console.warn("Could not save admin credentials:", e);
    }

    try {
      this.addAuditLog({
        action: "UPDATE_PASSWORD",
        performedBy: sessionStorage.getItem("tendercare_admin_username") || "Root Administrator",
        details: `Password updated for account "${cleanTarget}" via System Settings`
      });
    } catch (_) {}

    return { success: true, message: "Admin password successfully updated.", cloudPromise, updatedCfg };
  }


  // ── Classes & Sections ──────────────────────────────────────────────────
  static getClasses() { return ALL_CLASSES; }
  static getSections() { return SCHOOL_SECTIONS; }
  static getSectionByClass(cls) { return getSectionByClass(cls); }
  static getFeeCategories(className = "") {
    const all = this.get().feeCategories;
    if (!className) return all;
    const isSS3 = className.includes("SSS 3");
    const isJSS3 = className.includes("JSS 3");
    return all.filter(c => {
      if (!c.forClass) return true;
      if (c.forClass === "SSS 3") return isSS3;
      if (c.forClass === "JSS 3") return isJSS3;
      return false;
    });
  }

  // ── Tuition vs Other Fee Classification ─────────────────────────────────
  static isTuitionCategory(category, categoryName = "") {
    if (!category && !categoryName) return false;
    if (category === "school_fees" || category === "daycare_fee") return true;
    if (category === "multi") return false;
    return /school fee|tuition|day care|creche|term fee/i.test(categoryName || category);
  }

  // ── Payment Breakdown Helper ───────────────────────────────────────────
  static getPaymentBreakdown(payment) {
    if (!payment) return { arrearsRecovered: 0, termFeePaid: 0, otherFeesPaid: 0, totalAmount: 0 };
    const totalAmount = Number(payment.amount) || 0;

    // Multi-item payment
    if (Array.isArray(payment.items) && payment.items.length > 0) {
      let tuitionSum = 0;
      let otherSum = 0;
      payment.items.forEach(it => {
        const itAmt = Number(it.amount) || 0;
        if (this.isTuitionCategory(it.category, it.categoryName)) {
          tuitionSum += itAmt;
        } else {
          otherSum += itAmt;
        }
      });
      tuitionSum = Math.round(tuitionSum * 100) / 100;
      otherSum = Math.round(otherSum * 100) / 100;

      const arrearsRecovered = Math.min(tuitionSum, Math.max(0, Number(payment.arrearsDeducted) || 0));
      const termFeePaid = Math.max(0, Math.round((tuitionSum - arrearsRecovered) * 100) / 100);
      const otherFeesPaid = otherSum;
      return {
        arrearsRecovered: Math.round(arrearsRecovered * 100) / 100,
        termFeePaid: Math.round(termFeePaid * 100) / 100,
        otherFeesPaid: Math.round(otherFeesPaid * 100) / 100,
        totalAmount
      };
    }

    // Single item / legacy payment
    if (this.isTuitionCategory(payment.category, payment.categoryName)) {
      const arrearsRecovered = Math.min(totalAmount, Math.max(0, Number(payment.arrearsDeducted) || 0));
      const termFeePaid = Math.max(0, Math.round((totalAmount - arrearsRecovered) * 100) / 100);
      return {
        arrearsRecovered: Math.round(arrearsRecovered * 100) / 100,
        termFeePaid: Math.round(termFeePaid * 100) / 100,
        otherFeesPaid: 0,
        totalAmount
      };
    }

    // Pure Non-tuition payment (Uniform, Books, Sport wear, Lessons, Exam fees, etc.)
    return {
      arrearsRecovered: 0,
      termFeePaid: 0,
      otherFeesPaid: totalAmount,
      totalAmount
    };
  }

  // ── Universal Payment Category Matching ──────────────────────────────────
  static matchPaymentCategory(itemOrPayment, cat) {
    if (!itemOrPayment || !cat) return false;
    const catId = typeof cat === "string" ? cat : (cat.id || "");
    const catName = typeof cat === "string" ? "" : (cat.name || "");
    const cId = (itemOrPayment.category || "").trim().toLowerCase();
    const cName = (itemOrPayment.categoryName || "").trim().toLowerCase();
    const targetId = catId.trim().toLowerCase();
    const targetName = catName.trim().toLowerCase();

    if (cId === targetId) return true;
    if (targetName && cName.includes(targetName)) return true;
    if (targetName && targetName.includes(cName) && cName.length > 5) return true;

    // Specific aliases for senior and junior exam fees:
    if (targetId === "waec_fee") {
      return (cId.includes("waec") || cName.includes("waec")) &&
        !cId.includes("logistics") && !cName.includes("logistics") &&
        !cId.includes("card") && !cName.includes("card") &&
        !cId.includes("practical") && !cName.includes("practical");
    }
    if (targetId === "neco_fee") {
      return (cId.includes("neco") || cName.includes("neco")) &&
        !cId.includes("logistics") && !cName.includes("logistics") &&
        !cId.includes("card") && !cName.includes("card") &&
        !cId.includes("practical") && !cName.includes("practical");
    }
    if (targetId === "bece_fee") {
      return (cId.includes("bece") || cName.includes("bece")) &&
        !cId.includes("lesson") && !cName.includes("lesson");
    }
    if (targetId === "bece_lesson_fee") {
      return (cId.includes("bece") || cName.includes("bece")) &&
        (cId.includes("lesson") || cName.includes("lesson"));
    }
    if (targetId === "mock_exams_fee") {
      return cId.includes("mock") || cName.includes("mock");
    }
    if (targetId === "practical_fee") {
      return cId.includes("practical") || cName.includes("practical");
    }
    if (targetId === "lessons_fee") {
      return cId.includes("lessons_fee") || cName.includes("extension lesson") ||
        (cName.includes("lesson") && !cName.includes("bece"));
    }
    if (targetId === "waec_logistics") {
      return (cId.includes("waec") || cName.includes("waec")) &&
        (cId.includes("logistics") || cName.includes("logistics"));
    }
    if (targetId === "neco_logistics") {
      return (cId.includes("neco") || cName.includes("neco")) &&
        (cId.includes("logistics") || cName.includes("logistics"));
    }
    if (targetId === "waec_id_card") {
      return (cId.includes("waec") || cName.includes("waec")) &&
        (cId.includes("id_card") || cName.includes("id card") || cName.includes("id-card"));
    }
    if (targetId === "neco_id_card") {
      return (cId.includes("neco") || cName.includes("neco")) &&
        (cId.includes("id_card") || cName.includes("id card") || cName.includes("id-card"));
    }
    if (targetId === "bus_fee") {
      return cId === "bus_fee" || cId === "bus_fare" || cId === "transport" ||
        cName.includes("bus fare") || cName.includes("bus fee") || cName.includes("school bus") || cName.includes("transport");
    }
    return false;
  }

  static getStudentCatPaidTotal(paymentsList, cat) {
    let total = 0;
    if (!Array.isArray(paymentsList)) return 0;
    paymentsList.forEach(p => {
      if (!p) return;
      if (Array.isArray(p.items) && p.items.length > 0) {
        p.items.forEach(it => {
          if (this.matchPaymentCategory(it, cat)) {
            total += Number(it.amount) || 0;
          }
        });
      } else if (this.matchPaymentCategory(p, cat)) {
        total += Number(p.amount) || 0;
      }
    });
    return Math.round(total * 100) / 100;
  }

  // ── Outstanding Balance Calculator for a Student ────────────────────────
  static getStudentBalance(studentId) {
    const student = this.getStudentById(studentId);
    if (!student) return null;

    const parse = (v) => {
      if (typeof v === 'number') return isNaN(v) ? 0 : v;
      if (!v) return 0;
      const num = parseFloat(String(v).replace(/,/g, '').trim());
      return isNaN(num) ? 0 : num;
    };

    const termFee = parse(student.termFee);

    const allStudentPayments = this.getPayments({ studentId });
    let termPaid = 0;
    let arrearsPaid = 0;

    allStudentPayments.forEach(p => {
      const b = this.getPaymentBreakdown(p);
      termPaid += b.termFeePaid;
      arrearsPaid += b.arrearsRecovered;
    });

    termPaid = Math.round(termPaid * 100) / 100;
    arrearsPaid = Math.round(arrearsPaid * 100) / 100;

    const openingArrears = (student.openingArrears !== undefined && student.openingArrears !== null)
      ? parse(student.openingArrears)
      : Math.round((parse(student.arrears) + arrearsPaid) * 100) / 100;

    const arrearsBalance = Math.max(0, Math.round((openingArrears - arrearsPaid) * 100) / 100);
    const termFeeBalance = Math.max(0, Math.round((termFee - termPaid) * 100) / 100);
    const totalOutstanding = Math.max(0, Math.round((arrearsBalance + termFeeBalance) * 100) / 100);
    const totalPaidAll = allStudentPayments.reduce((sum, p) => sum + parse(p.amount), 0);

    return {
      studentId: student.id,
      name: `${student.firstName} ${student.lastName}`,
      class: student.currentClass,
      termFeeExpected: termFee,
      termFeePaid: termPaid,
      termFeeBalance: termFeeBalance,
      openingArrears: openingArrears,
      arrearsBalance: arrearsBalance,
      arrearsPaid: arrearsPaid,
      totalOutstanding: totalOutstanding,
      totalPaidAll: totalPaidAll
    };
  }

  // ── Automatic Deduplication & Balance Reconciliation ────────────────────
  static _cleanAndRebalance(db) {
    if (!db || !Array.isArray(db.payments)) return;
    let changed = false;

    // 1. Purge duplicate payment records
    const dupRes = this.cleanDuplicatePayments(db);
    if (dupRes && dupRes.removedCount > 0) changed = true;

    // 2. Rebalance all student balances and payment breakdown allocations
    this.recalculateAllStudentBalances(db);

    if (changed) {
      localStorage.setItem(this.KEY, JSON.stringify(db));
    }
  }

  static cleanDuplicatePayments(db = null) {
    db = db || this.get();
    if (!Array.isArray(db.payments) || db.payments.length <= 1) return { removedCount: 0, removedAmount: 0, removedIds: [] };

    const valid = [];
    const seenIds = new Set();
    const seenReceipts = new Set();
    const seenFingerprints = new Set();
    const removedIds = [];
    let removedCount = 0;
    let removedAmount = 0;

    for (const p of db.payments) {
      if (!p || !p.id) continue;
      const receipt = (p.receiptNo || "").trim().toUpperCase();
      const student = (p.studentName || "").trim().toLowerCase();
      const amount = Number(p.amount) || 0;
      const category = (p.category || "").trim().toLowerCase();
      const date = (p.date || "").trim();
      const fingerprint = (student && amount > 0 && date) ? `${student}_${amount}_${category}_${date}` : "";

      const isDup = seenIds.has(p.id) ||
                    (receipt && seenReceipts.has(receipt)) ||
                    (fingerprint && seenFingerprints.has(fingerprint));

      if (isDup) {
        removedCount++;
        removedAmount += amount;
        removedIds.push(p.id);
        continue;
      }

      seenIds.add(p.id);
      if (receipt) seenReceipts.add(receipt);
      if (fingerprint) seenFingerprints.add(fingerprint);
      valid.push(p);
    }

    if (removedCount > 0) {
      db.payments = valid;
      if (!db._pendingDeletes) db._pendingDeletes = [];
      if (!db._tombstones) db._tombstones = {};
      removedIds.forEach(pId => {
        db._pendingDeletes.push({ col: "payments", id: pId });
        db._tombstones[pId] = Date.now();
        if (window.TenderCareFirebase && window.TenderCareFirebase.deletePayment) {
          window.TenderCareFirebase.deletePayment(pId);
        }
      });
      console.warn(`[TenderCareDB] Purged ${removedCount} duplicate payment(s) totalling ₦${removedAmount.toLocaleString()}`);
    }

    return { removedCount, removedAmount, removedIds };
  }

  static recalculateAllStudentBalances(db = null) {
    const isLocal = !db;
    db = db || this.get();
    if (!db || !Array.isArray(db.students)) return;
    const allPayments = Array.isArray(db.payments) ? db.payments : [];

    db.students.forEach(student => {
      // Find all payments for this student, sorted chronologically
      const studentPayments = allPayments
        .filter(p => p.studentId === student.id)
        .sort((a, b) => (Number(a.timestamp) || 0) - (Number(b.timestamp) || 0));

      // Calculate opening arrears:
      let previouslyDeductedTotal = 0;
      studentPayments.forEach(p => {
        previouslyDeductedTotal += Number(p.arrearsDeducted) || 0;
      });

      let openingArrears = 0;
      if (student.openingArrears !== undefined && student.openingArrears !== null) {
        openingArrears = Number(student.openingArrears) || 0;
      } else {
        openingArrears = Math.round(((Number(student.arrears) || 0) + previouslyDeductedTotal) * 100) / 100;
        student.openingArrears = openingArrears;
      }

      let remainingArrears = openingArrears;

      // Replay payments in order to allocate arrearsDeducted and termFeePaid
      studentPayments.forEach(p => {
        const totalAmount = Number(p.amount) || 0;
        let tuitionAmount = 0;
        let otherFees = 0;

        if (Array.isArray(p.items) && p.items.length > 0) {
          p.items.forEach(it => {
            const itAmt = Number(it.amount) || 0;
            if (this.isTuitionCategory(it.category, it.categoryName)) {
              tuitionAmount += itAmt;
            } else {
              otherFees += itAmt;
            }
          });
        } else if (this.isTuitionCategory(p.category, p.categoryName)) {
          tuitionAmount = totalAmount;
        } else {
          otherFees = totalAmount;
        }

        tuitionAmount = Math.round(tuitionAmount * 100) / 100;
        otherFees = Math.round(otherFees * 100) / 100;

        let arrearsDeducted = 0;
        let termFeePaid = 0;

        if (tuitionAmount > 0) {
          if (remainingArrears > 0) {
            arrearsDeducted = Math.min(remainingArrears, tuitionAmount);
            remainingArrears = Math.round((remainingArrears - arrearsDeducted) * 100) / 100;
            termFeePaid = Math.round((tuitionAmount - arrearsDeducted) * 100) / 100;
          } else {
            arrearsDeducted = 0;
            termFeePaid = tuitionAmount;
          }
        }

        p.arrearsDeducted = Math.round(arrearsDeducted * 100) / 100;
        p.termFeePaid = Math.round(termFeePaid * 100) / 100;
        p.otherFeesPaid = Math.round(otherFees * 100) / 100;
      });

      // Update student's current arrears balance
      student.arrears = Math.max(0, Math.round(remainingArrears * 100) / 100);
    });

    if (isLocal) {
      this.save(db);
    }
  }

  // ── Students ────────────────────────────────────────────────────────────
  static getStudents(filter = {}) {
    const db = this.get();
    let students = [...db.students];
    if (filter.class && filter.class !== "All") {
      students = students.filter(s => s.currentClass === filter.class);
    }
    if (filter.section && filter.section !== "All") {
      students = students.filter(s => s.section === filter.section);
    }
    if (filter.status) {
      students = students.filter(s => s.status === filter.status);
    }
    return students;
  }

  static getStudentById(id) {
    return this.get().students.find(s => s.id === id) || null;
  }

  static addStudent(student) {
    const db = this.get();
    const year = 2026;
    let maxNum = 0;
    (db.students || []).forEach(s => {
      const match = s.regNo && String(s.regNo).match(/\/(\d+)$/);
      if (match) {
        const val = parseInt(match[1], 10);
        if (val > maxNum) maxNum = val;
      }
    });
    const nextNum = Math.max((db.students || []).length + 1, maxNum + 1);
    const numStr = String(nextNum).padStart(3, "0");
    student.id = student.id || `TCS-${year}-${numStr}-${Date.now().toString(36)}`;
    student.regNo = student.regNo || `TCS/${year}/${numStr}`;
    student.section = getSectionByClass(student.currentClass)?.id || "junior";
    student.termFee = Number(student.termFee) || 0;
    student.openingArrears = Number(student.arrears) || 0;
    student.arrears = student.openingArrears;
    student.dob = student.dob || "";
    student.parentName = student.parentName || "";
    student.parentPhone = student.parentPhone || "";
    student.parentEmail = student.parentEmail || "";
    student.address = student.address || "";
    student.gender = student.gender || "Male";
    student.status = student.status || "Active";
    const initialPaid = Number(student.initialPaid) || 0;
    const initialPaymentDate = student.initialPaymentDate || student.enrolledDate || new Date().toISOString().split("T")[0];
    delete student.initialPaid; // Do not store transient enrollment field on student doc
    delete student.initialPaymentDate;
    student.enrolledDate = student.enrolledDate || new Date().toISOString().split("T")[0];

    student._pendingUpload = true;
    db.students.unshift(student);

    const log = this._buildLog("STUDENT_ENROLLED",
      `Enrolled ${student.firstName} ${student.lastName} into ${student.currentClass} | Term Fee: ₦${student.termFee.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}` +
      (student.arrears > 0 ? ` | Opening Arrears: ₦${student.arrears.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}` : "") +
      (initialPaid > 0 ? ` | Initial School Fee Paid: ₦${initialPaid.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})} [Paid on ${initialPaymentDate}]` : "")
    );
    db.auditLogs.unshift(log);
    this.save(db);

    if (window.TenderCareFirebase) {
      window.TenderCareFirebase.saveStudent(student);
      window.TenderCareFirebase.saveLog(log);
    }

    // Automatically create the initial payment transaction if initialPaid > 0
    if (initialPaid > 0) {
      this.addPayment({
        studentId: student.id,
        studentName: `${student.firstName} ${student.lastName}`,
        studentClass: student.currentClass,
        category: "school_fees",
        categoryName: "School Fees / Tuition",
        amount: initialPaid,
        paymentMethod: "Bank Transfer",
        reference: `ENROLL-${student.regNo.replace(/[^A-Za-z0-9]/g, "")}`,
        session: db.config.currentSession || "2026/2027",
        term: db.config.currentTerm || "1st Term",
        date: initialPaymentDate,
        status: "Confirmed",
        details: { description: `Initial school fee payment recorded at enrollment (Backdated payment: ${initialPaymentDate})` }
      });
    }

    return student;
  }

  static updateStudent(id, fields) {
    const db = this.get();
    const idx = db.students.findIndex(s => s.id === id);
    if (idx === -1) return null;
    const prev = db.students[idx];
    db.students[idx] = { ...prev, ...fields };
    if (!db.students[idx].gender) {
      delete db.students[idx].gender;
    }
    if (fields.currentClass) {
      db.students[idx].section = getSectionByClass(fields.currentClass)?.id || prev.section;
    }
    if (fields.hasOwnProperty("arrears") || fields.hasOwnProperty("openingArrears")) {
      const arrVal = Number(fields.openingArrears !== undefined ? fields.openingArrears : fields.arrears) || 0;
      db.students[idx].openingArrears = arrVal;
      db.students[idx].arrears = arrVal;
    }
    if (fields.hasOwnProperty("termFee")) {
      db.students[idx].termFee = Number(fields.termFee) || 0;
    }
    this.recalculateAllStudentBalances(db);
    const log = this._buildLog("STUDENT_UPDATED",
      `Updated record for ${db.students[idx].firstName} ${db.students[idx].lastName}`
    );
    db.auditLogs.unshift(log);
    this.save(db);
    if (window.TenderCareFirebase) {
      window.TenderCareFirebase.saveStudent(db.students[idx]);
      (db.payments || [])
        .filter(p => p.studentId === id)
        .forEach(p => window.TenderCareFirebase.savePayment && window.TenderCareFirebase.savePayment(p));
      window.TenderCareFirebase.saveLog(log);
    }
    return db.students[idx];
  }

  static getStudentTuitionPaid(studentId) {
    const payments = this.getPayments({ studentId });
    return Math.round(
      payments.reduce((sum, p) => {
        const b = this.getPaymentBreakdown(p);
        return sum + (Number(b.arrearsRecovered) || 0) + (Number(b.termFeePaid) || 0);
      }, 0) * 100
    ) / 100;
  }

  static reconcileStudentTuitionPaid(studentId, targetPaidAmount, options = {}) {
    const student = this.getStudentById(studentId);
    if (!student) return { changed: false, delta: 0, previousPaid: 0, newPaid: 0 };

    const targetPaid = Math.max(0, Math.round((Number(targetPaidAmount) || 0) * 100) / 100);
    const currentPaid = this.getStudentTuitionPaid(studentId);
    const delta = Math.round((targetPaid - currentPaid) * 100) / 100;

    if (Math.abs(delta) <= 0.005) {
      return { changed: false, delta: 0, previousPaid: currentPaid, newPaid: currentPaid };
    }

    const cfg = this.getConfig() || {};
    const payDate = options.date || new Date().toISOString().split("T")[0];
    const payMethod = options.paymentMethod || "Cash";

    if (delta > 0) {
      this.addPayment({
        studentId: student.id,
        studentName: `${student.firstName} ${student.lastName}`,
        studentClass: student.currentClass,
        category: "school_fees",
        categoryName: "School Fees / Tuition",
        amount: delta,
        paymentMethod: payMethod,
        date: payDate,
        session: cfg.currentSession || "2026/2027",
        term: cfg.currentTerm || "1st Term",
        description: options.description || "Recorded via Learner Profile Edit (Amount Paid So Far)",
        bypassDupGuard: true
      });
      return { changed: true, delta, previousPaid: currentPaid, newPaid: targetPaid };
    }

    // delta < 0: reduce or remove existing tuition payments newest-first
    let remainingToReduce = Math.abs(delta);
    const db = this.get();
    const tuitionPayments = (db.payments || [])
      .filter(p => {
        if (p.studentId !== studentId) return false;
        const b = this.getPaymentBreakdown(p);
        return (b.arrearsRecovered + b.termFeePaid) > 0;
      })
      .sort((a, b) => (Number(b.timestamp) || 0) - (Number(a.timestamp) || 0));

    for (const pRef of tuitionPayments) {
      if (remainingToReduce <= 0.005) break;
      const p = (db.payments || []).find(x => x.id === pRef.id);
      if (!p) continue;

      if (Array.isArray(p.items) && p.items.length > 1) {
        // Multi-item receipt: reduce tuition items inside p.items
        for (let i = p.items.length - 1; i >= 0 && remainingToReduce > 0.005; i--) {
          const it = p.items[i];
          if (!this.isTuitionCategory(it.category, it.categoryName)) continue;
          const itAmt = Number(it.amount) || 0;
          if (itAmt <= remainingToReduce + 0.005) {
            remainingToReduce = Math.round((remainingToReduce - itAmt) * 100) / 100;
            p.items.splice(i, 1);
          } else {
            it.amount = Math.round((itAmt - remainingToReduce) * 100) / 100;
            remainingToReduce = 0;
          }
        }
        if (p.items.length === 0) {
          this.save(db);
          this.deletePayment(p.id);
          continue;
        }
        p.itemCount = p.items.length;
        p.amount = Math.round(p.items.reduce((s, it) => s + (Number(it.amount) || 0), 0) * 100) / 100;
        if (p.items.length === 1) {
          p.category = p.items[0].category;
          p.categoryName = p.items[0].categoryName;
          p.description = p.items[0].description || p.items[0].categoryName;
        } else {
          p.categoryName = [...new Set(p.items.map(it => it.categoryName))].join(", ");
        }
        p._pendingUpload = true;
        p.updatedAt = new Date().toISOString();
      } else {
        const pAmt = Number(p.amount) || 0;
        if (pAmt <= remainingToReduce + 0.005) {
          remainingToReduce = Math.round((remainingToReduce - pAmt) * 100) / 100;
          this.save(db);
          this.deletePayment(p.id);
          continue;
        }
        p.amount = Math.round((pAmt - remainingToReduce) * 100) / 100;
        if (Array.isArray(p.items) && p.items[0]) {
          p.items[0].amount = p.amount;
        }
        p._pendingUpload = true;
        p.updatedAt = new Date().toISOString();
        remainingToReduce = 0;
      }
    }

    this.recalculateAllStudentBalances(db);
    const updatedStudent = (db.students || []).find(s => s.id === studentId);
    const log = this._buildLog(
      "TUITION_PAID_ADJUSTED",
      `Adjusted recorded tuition paid for ${student.firstName} ${student.lastName} from ₦${currentPaid.toLocaleString(undefined, { minimumFractionDigits: 2 })} to ₦${targetPaid.toLocaleString(undefined, { minimumFractionDigits: 2 })}`
    );
    if (!db.auditLogs) db.auditLogs = [];
    db.auditLogs.unshift(log);
    this.save(db);

    if (window.TenderCareFirebase) {
      (db.payments || [])
        .filter(p => p.studentId === studentId)
        .forEach(p => window.TenderCareFirebase.savePayment && window.TenderCareFirebase.savePayment(p));
      if (updatedStudent) window.TenderCareFirebase.saveStudent(updatedStudent);
      window.TenderCareFirebase.saveLog(log);
    }

    return { changed: true, delta, previousPaid: currentPaid, newPaid: targetPaid };
  }

  static deleteStudent(id) {
    const db = this.get();
    const student = db.students.find(s => s.id === id);
    if (!student) return false;

    // Ensure _pendingDeletes tracking object exists
    if (!db._pendingDeletes) db._pendingDeletes = [];

    const studentFullName = `${student.firstName} ${student.lastName}`.trim().toLowerCase();
    const regNo = (student.regNo || "").trim().toLowerCase();

    // Gather and remove ALL payments belonging to this student (by id, by studentName, or by regNo)
    const studentPayments = (db.payments || []).filter(p =>
      p.studentId === id ||
      (p.studentName && p.studentName.trim().toLowerCase() === studentFullName) ||
      (regNo && p.studentRegNo && p.studentRegNo.trim().toLowerCase() === regNo) ||
      (regNo && p.receiptNo && p.receiptNo.toLowerCase().includes(regNo))
    );
    const deletedPaymentIds = studentPayments.map(p => p.id);
    const deletedRevenue = studentPayments.reduce((s, p) => s + Number(p.amount), 0);

    // Remove payments locally
    db.payments = (db.payments || []).filter(p => !deletedPaymentIds.includes(p.id) && p.studentId !== id);

    // Track pending deletes for cloud sync
    deletedPaymentIds.forEach(pId => {
      db._pendingDeletes.push({ col: "payments", id: pId });
    });
    db._pendingDeletes.push({ col: "students", id });

    // Remove student locally
    db.students = (db.students || []).filter(s => s.id !== id);

    // Purge any past audit logs that reference this deleted student
    if (db.auditLogs && Array.isArray(db.auditLogs)) {
      db.auditLogs = db.auditLogs.filter(log => {
        const text = (log.details || "").toLowerCase();
        const mentionsName = studentFullName && text.includes(studentFullName);
        const mentionsReg = regNo && text.includes(regNo);
        const mentionsId = text.includes(id.toLowerCase());
        return !(mentionsName || mentionsReg || mentionsId);
      });
    }

    const revenueNote = deletedRevenue > 0
      ? ` | ${deletedPaymentIds.length} payment(s) purged — ₦${deletedRevenue.toLocaleString(undefined, {minimumFractionDigits:2})} deducted from revenue`
      : '';

    const log = this._buildLog("STUDENT_DELETED",
      `Deleted learner (error correction): ${student.firstName} ${student.lastName} (${student.regNo})${revenueNote}`
    );
    db.auditLogs.unshift(log);
    this.save(db);

    if (window.TenderCareFirebase) {
      // Delete student from cloud
      window.TenderCareFirebase.deleteStudent(id);
      // Delete each payment from cloud
      for (const pId of deletedPaymentIds) {
        window.TenderCareFirebase.deletePayment(pId);
      }
      window.TenderCareFirebase.saveLog(log);
    }
    return true;
  }

  // ── Payments ────────────────────────────────────────────────────────────
  static getPayments(filter = {}) {
    const db = this.get();
    let payments = Array.isArray(db.payments) ? [...db.payments] : [];
    if (filter.studentId) payments = payments.filter(p => p.studentId === filter.studentId);
    if (filter.class && filter.class !== "All") payments = payments.filter(p => p.studentClass === filter.class);
    if (filter.section && filter.section !== "All") {
      payments = payments.filter(p => p.section === filter.section || (typeof getSectionByClass === "function" && getSectionByClass(p.studentClass)?.id === filter.section));
    }
    if (filter.category && filter.category !== "All") {
      const targetCat = (this.getFeeCategories() || DEFAULT_DATA.feeCategories || []).find(c => c.id === filter.category) || { id: filter.category, name: filter.category };
      payments = payments.filter(p =>
        p.category === filter.category ||
        (Array.isArray(p.items) && p.items.some(it => it.category === filter.category)) ||
        this.matchPaymentCategory(p, targetCat) ||
        (Array.isArray(p.items) && p.items.some(it => this.matchPaymentCategory(it, targetCat)))
      );
    }
    if (filter.session && filter.session !== "All") payments = payments.filter(p => p.session === filter.session);
    if (filter.term && filter.term !== "All") payments = payments.filter(p => p.term === filter.term);
    if (filter.startDate) payments = payments.filter(p => p.date >= filter.startDate);
    if (filter.endDate) payments = payments.filter(p => p.date <= filter.endDate);
    return payments.sort((a, b) => b.timestamp - a.timestamp);
  }

  static deletePayment(id) {
    const db = this.get();
    const idx = (db.payments || []).findIndex(p => p.id === id);
    if (idx === -1) return false;
    const payment = db.payments[idx];
    const studentId = payment.studentId;

    db.payments.splice(idx, 1);

    if (!db._pendingDeletes) db._pendingDeletes = [];
    db._pendingDeletes.push({ col: "payments", id });

    // Rebalance all student balances and restore arrears cleanly
    this.recalculateAllStudentBalances(db);
    const updatedStudent = (db.students || []).find(s => s.id === studentId);

    const log = this._buildLog("PAYMENT_DELETED",
      `Deleted payment record ${payment.receiptNo} for ${payment.studentName}: ₦${Number(payment.amount).toLocaleString(undefined, {minimumFractionDigits:2})} (${payment.categoryName})`
    );
    db.auditLogs.unshift(log);
    this.save(db);

    if (window.TenderCareFirebase) {
      window.TenderCareFirebase.deletePayment(id);
      if (updatedStudent) window.TenderCareFirebase.saveStudent(updatedStudent);
      window.TenderCareFirebase.saveLog(log);
    }
    return true;
  }

  static addPayment(payment) {
    const db = this.get();

    const bypassDup = Boolean(payment.bypassDupGuard);
    delete payment.bypassDupGuard;

    // Accidental double-submission guard: block identical payment submitted within 20s
    const isDup = !bypassDup && (db.payments || []).find(p =>
      p.studentId === payment.studentId &&
      Number(p.amount) === Number(payment.amount) &&
      p.date === payment.date &&
      p.category === payment.category &&
      Math.abs(Date.now() - (Number(p.timestamp) || 0)) < 20000
    );
    if (isDup) {
      console.warn("Blocked duplicate payment submission:", payment);
      return isDup;
    }

    const year = 2026;
    payment.id = payment.id || ("PAY-" + Date.now() + "-" + Math.floor(Math.random() * 1000));
    let maxReceipt = 0;
    (db.payments || []).forEach(p => {
      const match = p.receiptNo && String(p.receiptNo).match(/\/(\d+)$/);
      if (match) {
        const val = parseInt(match[1], 10);
        if (val > maxReceipt) maxReceipt = val;
      }
    });
    const nextReceipt = Math.max((db.payments || []).length + 1, maxReceipt + 1);
    payment.receiptNo = payment.receiptNo || `TCSPAY/${year}/${String(nextReceipt).padStart(4, "0")}`;
    payment.timestamp = payment.timestamp || Date.now();
    payment.session = payment.session || "2026/2027";
    payment.recordedBy = sessionStorage.getItem("tendercare_admin_username") || "Super Admin";
    payment.section = getSectionByClass(payment.studentClass)?.id || "junior";

    // ── Multi-item handling & validation ───────────────────────────────
    if (Array.isArray(payment.items) && payment.items.length > 0) {
      payment.items = payment.items.map(it => ({
        category: it.category || "misc_1",
        categoryName: it.categoryName || "Miscellaneous",
        description: (it.description || "").trim(),
        amount: Number(it.amount) || 0,
        details: it.details || {}
      }));
      payment.itemCount = payment.items.length;
      payment.amount = Math.round(payment.items.reduce((sum, it) => sum + it.amount, 0) * 100) / 100;

      if (payment.items.length === 1) {
        payment.category = payment.items[0].category;
        payment.categoryName = payment.items[0].categoryName;
        payment.description = payment.items[0].description || payment.description || payment.items[0].categoryName;
      } else {
        payment.category = "multi";
        const distinctCats = [...new Set(payment.items.map(it => it.categoryName))];
        payment.categoryName = distinctCats.join(", ");
        payment.description = payment.description || payment.items.map(it =>
          `${it.categoryName}${it.description ? ' (' + it.description + ')' : ''}: ₦${Number(it.amount).toLocaleString(undefined, {minimumFractionDigits:2})}`
        ).join("; ");
      }
    } else {
      payment.amount = Number(payment.amount) || 0;
      payment.description = (payment.description || payment.details?.description || "").trim();
      payment.items = [{
        category: payment.category,
        categoryName: payment.categoryName,
        description: payment.description,
        amount: payment.amount,
        details: payment.details || {}
      }];
      payment.itemCount = 1;
    }

    const paymentAmount = Number(payment.amount);

    // ── STRICT ARREARS-FIRST DEDUCTION ALGORITHM ────────────────────────
    let tuitionAmount = 0;
    if (payment.items && payment.items.length) {
      tuitionAmount = payment.items.filter(it => this.isTuitionCategory(it.category, it.categoryName))
        .reduce((sum, it) => sum + Number(it.amount), 0);
    } else if (this.isTuitionCategory(payment.category, payment.categoryName)) {
      tuitionAmount = paymentAmount;
    }

    let arrearsDeducted = 0;
    let termFeePaid = 0;

    if (tuitionAmount > 0) {
      const studentIdx = db.students.findIndex(s => s.id === payment.studentId);
      if (studentIdx !== -1) {
        const currentArrears = Number(db.students[studentIdx].arrears) || 0;
        if (currentArrears > 0) {
          arrearsDeducted = Math.min(currentArrears, tuitionAmount);
          termFeePaid = Math.round((tuitionAmount - arrearsDeducted) * 100) / 100;
          db.students[studentIdx].arrears = Math.round((currentArrears - arrearsDeducted) * 100) / 100;
        } else {
          arrearsDeducted = 0;
          termFeePaid = tuitionAmount;
        }
        if (window.TenderCareFirebase) {
          window.TenderCareFirebase.saveStudent(db.students[studentIdx]);
        }
      } else {
        termFeePaid = tuitionAmount;
      }
    } else {
      arrearsDeducted = 0;
      termFeePaid = 0;
    }

    payment.arrearsDeducted = Math.round(arrearsDeducted * 100) / 100;
    payment.termFeePaid = Math.round(termFeePaid * 100) / 100;
    payment.otherFeesPaid = Math.max(0, Math.round((paymentAmount - arrearsDeducted - termFeePaid) * 100) / 100);

    payment._pendingUpload = true;
    db.payments.unshift(payment);
    this.recalculateAllStudentBalances(db);
    const updatedStudent = (db.students || []).find(s => s.id === payment.studentId);

    const arrearsNote = arrearsDeducted > 0 ? ` [Arrears cleared: ₦${arrearsDeducted.toLocaleString(undefined, {minimumFractionDigits:2})}, Term Fee: ₦${termFeePaid.toLocaleString(undefined, {minimumFractionDigits:2})}]` : "";
    const otherNote = payment.otherFeesPaid > 0 ? ` [Other fees: ₦${payment.otherFeesPaid.toLocaleString(undefined, {minimumFractionDigits:2})}]` : "";
    const log = this._buildLog("PAYMENT_RECORDED",
      `Payment of ₦${paymentAmount.toLocaleString(undefined, {minimumFractionDigits:2})} (${payment.categoryName}) for ${payment.studentName} [${payment.studentClass}]${arrearsNote}${otherNote}`
    );
    db.auditLogs.unshift(log);
    this.save(db);

    if (window.TenderCareFirebase) {
      window.TenderCareFirebase.savePayment(payment);
      if (updatedStudent) window.TenderCareFirebase.saveStudent(updatedStudent);
      window.TenderCareFirebase.saveLog(log);
    }
    return payment;
  }

  static updatePayment(id, fields) {
    const db = this.get();
    const idx = db.payments.findIndex(p => p.id === id);
    if (idx === -1) return null;
    const prev = db.payments[idx];

    // Allow editing: amount, category, categoryName, paymentMethod, date, reference, details, term, description, items
    const allowed = ['amount', 'categoryName', 'category', 'paymentMethod', 'date', 'reference', 'details', 'term', 'description', 'items'];
    allowed.forEach(key => {
      if (fields.hasOwnProperty(key)) prev[key] = fields[key];
    });
    // Ensure amount is always a Number (prevents string concat in revenue sums)
    if (fields.hasOwnProperty('amount')) prev.amount = Number(fields.amount);

    // Recalculate breakdown & arrears deduction
    const studentIdx = db.students.findIndex(s => s.id === prev.studentId);
    const isTuition = this.isTuitionCategory(prev.category, prev.categoryName);
    if (studentIdx !== -1) {
      // First restore previously deducted arrears
      const oldArrears = Number(db.students[studentIdx].arrears) || 0;
      const restoredArrears = Math.round((oldArrears + Number(prev.arrearsDeducted || 0)) * 100) / 100;
      db.students[studentIdx].arrears = restoredArrears;

      let tuitionAmount = 0;
      if (Array.isArray(prev.items) && prev.items.length) {
        tuitionAmount = prev.items.filter(it => this.isTuitionCategory(it.category, it.categoryName))
          .reduce((sum, it) => sum + Number(it.amount), 0);
      } else if (isTuition) {
        tuitionAmount = Number(prev.amount) || 0;
      }

      let newArrearsDeducted = 0;
      let newTermFeePaid = 0;
      if (tuitionAmount > 0) {
        newArrearsDeducted = Math.min(restoredArrears, tuitionAmount);
        newTermFeePaid = Math.round((tuitionAmount - newArrearsDeducted) * 100) / 100;
        db.students[studentIdx].arrears = Math.round((restoredArrears - newArrearsDeducted) * 100) / 100;
      }
      prev.arrearsDeducted = Math.round(newArrearsDeducted * 100) / 100;
      prev.termFeePaid = Math.round(newTermFeePaid * 100) / 100;
      prev.otherFeesPaid = Math.max(0, Math.round(((Number(prev.amount) || 0) - newArrearsDeducted - newTermFeePaid) * 100) / 100);

      if (window.TenderCareFirebase) window.TenderCareFirebase.saveStudent(db.students[studentIdx]);
    } else {
      const b = this.getPaymentBreakdown(prev);
      prev.arrearsDeducted = b.arrearsRecovered;
      prev.termFeePaid = b.termFeePaid;
      prev.otherFeesPaid = b.otherFeesPaid;
    }

    prev.updatedAt = new Date().toISOString();
    db.payments[idx] = prev;
    this.recalculateAllStudentBalances(db);
    const updatedStudent = (db.students || []).find(s => s.id === prev.studentId);

    const log = this._buildLog('PAYMENT_UPDATED',
      `Corrected payment ${prev.receiptNo} for ${prev.studentName}: ₦${Number(prev.amount).toLocaleString(undefined,{minimumFractionDigits:2})} (${prev.categoryName})`
    );
    db.auditLogs.unshift(log);
    this.save(db);
    if (window.TenderCareFirebase) {
      window.TenderCareFirebase.savePayment(prev);
      if (updatedStudent) window.TenderCareFirebase.saveStudent(updatedStudent);
      window.TenderCareFirebase.saveLog(log);
    }
    return prev;
  }

  // ── Expenses ────────────────────────────────────────────────────────────
  static getExpenses(filter = {}) {
    const db = this.get();
    let expenses = [...(db.expenses || [])];
    if (filter.period && filter.period !== "All") expenses = expenses.filter(e => e.period === filter.period);
    if (filter.category && filter.category !== "All") expenses = expenses.filter(e => e.category === filter.category);
    if (filter.section && filter.section !== "All") {
      expenses = expenses.filter(e => (e.section || "general") === filter.section || e.account === filter.section);
    }
    if (filter.session && filter.session !== "All") expenses = expenses.filter(e => e.session === filter.session);
    if (filter.term && filter.term !== "All") expenses = expenses.filter(e => e.term === filter.term);
    if (filter.startDate) expenses = expenses.filter(e => e.date >= filter.startDate);
    if (filter.endDate) expenses = expenses.filter(e => e.date <= filter.endDate);
    return expenses.sort((a, b) => (Number(b.timestamp) || 0) - (Number(a.timestamp) || 0));
  }

  static addExpenses(expensesList) {
    if (!Array.isArray(expensesList) || !expensesList.length) return [];
    const db = this.get();
    if (!db.expenses) db.expenses = [];

    const session = db.config?.currentSession || "2026/2027";
    const recordedBy = sessionStorage.getItem("tendercare_admin_username") || "Super Admin";

    const accountsMap = {
      general: "General / Central Account",
      primary: "Primary School Account",
      junior: "Junior College Account",
      senior: "Senior College Account"
    };

    const now = Date.now();
    const savedExpenses = [];

    expensesList.forEach((expense, idx) => {
      // Always generate a fresh unique ID — never reuse, avoid any millisecond collisions
      expense.id = `EXP-${now}-${idx}-${Math.floor(Math.random() * 9999999)}`;
      expense.timestamp = now + idx;
      expense.session = expense.session || session;
      expense.recordedBy = expense.recordedBy || recordedBy;
      expense.section = expense.section || "general";
      expense.account = expense.section;
      expense.accountName = expense.accountName || accountsMap[expense.section] || "General / Central Account";
      expense.amount = Math.round((Number(expense.amount) || 0) * 100) / 100;
      expense._pendingUpload = true;
      if (!expense.date) {
        expense.date = new Date().toISOString().split("T")[0];
      }
      
      db.expenses.unshift(expense);
      savedExpenses.push(expense);
    });

    // Ensure db.expenses is fully deduplicated by id
    const seen = new Set();
    db.expenses = db.expenses.filter(e => {
      if (!e || !e.id || seen.has(e.id)) return false;
      seen.add(e.id);
      return true;
    });

    const total = Math.round(savedExpenses.reduce((s, e) => s + (Number(e.amount) || 0), 0) * 100) / 100;
    const summary = savedExpenses.length === 1
      ? `${savedExpenses[0].description} — ₦${savedExpenses[0].amount.toLocaleString(undefined, {minimumFractionDigits:2})} (${savedExpenses[0].accountName})`
      : `${savedExpenses.length} expenses totalling ₦${total.toLocaleString(undefined, {minimumFractionDigits:2})}`;

    const log = this._buildLog("EXPENSE_LOGGED", `Logged expense: ${summary}`);
    db.auditLogs.unshift(log);
    this.save(db);

    if (window.TenderCareFirebase) {
      if (window.TenderCareFirebase.saveExpenses) {
        window.TenderCareFirebase.saveExpenses(savedExpenses);
      } else {
        savedExpenses.forEach(expense => {
          window.TenderCareFirebase.saveExpense && window.TenderCareFirebase.saveExpense(expense);
        });
      }
      window.TenderCareFirebase.saveLog && window.TenderCareFirebase.saveLog(log);
    }
    return savedExpenses;
  }

  static addExpense(expense) {
    return this.addExpenses([expense])[0];
  }

  static updateExpense(id, fields) {
    const db = this.get();
    if (!db.expenses) db.expenses = [];
    const idx = db.expenses.findIndex(e => e.id === id);
    if (idx === -1) return null;
    const prev = db.expenses[idx];

    const accountsMap = {
      general: "General / Central Account",
      primary: "Primary School Account",
      junior: "Junior College Account",
      senior: "Senior College Account"
    };

    const allowed = ['description', 'category', 'amount', 'period', 'section', 'date', 'term', 'paymentMethod', 'notes'];
    allowed.forEach(key => {
      if (fields.hasOwnProperty(key)) {
        if (key === 'amount') {
          prev[key] = Math.round((Number(fields[key]) || 0) * 100) / 100;
        } else {
          prev[key] = fields[key];
        }
      }
    });

    if (fields.section) {
      prev.section = fields.section;
      prev.account = fields.section;
      prev.accountName = accountsMap[fields.section] || "General / Central Account";
    }

    prev.updatedAt = new Date().toISOString();
    db.expenses[idx] = prev;

    const log = this._buildLog("EXPENSE_UPDATED",
      `Corrected expense ${prev.id}: ${prev.description} — ₦${Number(prev.amount).toLocaleString(undefined, {minimumFractionDigits:2})} (${prev.category})`
    );
    db.auditLogs.unshift(log);
    this.save(db);

    if (window.TenderCareFirebase) {
      window.TenderCareFirebase.saveExpense && window.TenderCareFirebase.saveExpense(prev);
      window.TenderCareFirebase.saveLog && window.TenderCareFirebase.saveLog(log);
    }
    return prev;
  }

  static deleteExpense(id) {
    const db = this.get();
    const exp = (db.expenses || []).find(e => e.id === id);
    if (!exp) return false;
    db.expenses = db.expenses.filter(e => e.id !== id);

    if (!db._pendingDeletes) db._pendingDeletes = [];
    db._pendingDeletes.push({ col: "expenses", id });

    const log = this._buildLog("EXPENSE_DELETED",
      `Deleted expense: ${exp.description} — ₦${Number(exp.amount).toLocaleString(undefined, {minimumFractionDigits:2})} (${exp.accountName || exp.section || 'General'})`
    );
    db.auditLogs.unshift(log);
    this.save(db);
    if (window.TenderCareFirebase) {
      window.TenderCareFirebase.deleteExpense && window.TenderCareFirebase.deleteExpense(id);
      window.TenderCareFirebase.saveLog(log);
    }
    return true;
  }

  // ── Staff & Salary Management ────────────────────────────────────────────

  static getStaff(filter = {}) {
    const db = this.get();
    let staff = [...(db.staff || [])];
    if (filter.section && filter.section !== "All") {
      staff = staff.filter(s => s.section === filter.section);
    }
    if (filter.search) {
      const q = filter.search.toLowerCase();
      staff = staff.filter(s => (s.name && s.name.toLowerCase().includes(q)) || (s.role && s.role.toLowerCase().includes(q)));
    }
    return staff.sort((a, b) => (a.name || "").localeCompare(b.name || ""));
  }

  static getStaffById(id) {
    const db = this.get();
    return (db.staff || []).find(s => s.id === id) || null;
  }

  static addStaff(fields) {
    const db = this.get();
    if (!db.staff) db.staff = [];
    const now = Date.now();
    const staff = {
      id: `STF-${now}-${Math.floor(Math.random() * 9999)}`,
      name: (fields.name || "").trim(),
      section: fields.section || "general",
      role: (fields.role || "").trim(),
      baseSalary: Math.round((Number(fields.baseSalary) || 0) * 100) / 100,
      bank: (fields.bank || "").trim(),
      accountNo: (fields.accountNo || "").trim(),
      phone: (fields.phone || "").trim(),
      loanBalance: Math.round((Number(fields.loanBalance) || 0) * 100) / 100,
      totalLoanTaken: Math.round((Number(fields.totalLoanTaken) || 0) * 100) / 100,
      totalLoanRepaid: Math.round((Number(fields.totalLoanRepaid) || 0) * 100) / 100,
      createdAt: new Date().toISOString()
    };
    db.staff.push(staff);

    const log = this._buildLog("STAFF_ADDED", `Added staff: ${staff.name} (${staff.role} — ${staff.section})`);
    db.auditLogs.unshift(log);
    this.save(db);

    if (window.TenderCareFirebase && window.TenderCareFirebase.saveStaff) {
      window.TenderCareFirebase.saveStaff(staff);
      window.TenderCareFirebase.saveLog && window.TenderCareFirebase.saveLog(log);
    }
    return staff;
  }

  static updateStaff(id, fields) {
    const db = this.get();
    if (!db.staff) db.staff = [];
    const idx = db.staff.findIndex(s => s.id === id);
    if (idx === -1) return null;
    const prev = db.staff[idx];

    const allowed = ['name', 'section', 'role', 'baseSalary', 'bank', 'accountNo', 'phone', 'loanBalance', 'totalLoanTaken', 'totalLoanRepaid'];
    allowed.forEach(k => {
      if (fields.hasOwnProperty(k)) {
        if (k === 'baseSalary') {
          prev[k] = Math.round((Number(fields[k]) || 0) * 100) / 100;
        } else {
          prev[k] = typeof fields[k] === 'string' ? fields[k].trim() : fields[k];
        }
      }
    });
    prev.updatedAt = new Date().toISOString();
    db.staff[idx] = prev;

    const log = this._buildLog("STAFF_UPDATED", `Updated staff: ${prev.name}`);
    db.auditLogs.unshift(log);
    this.save(db);

    if (window.TenderCareFirebase && window.TenderCareFirebase.saveStaff) {
      window.TenderCareFirebase.saveStaff(prev);
      window.TenderCareFirebase.saveLog && window.TenderCareFirebase.saveLog(log);
    }
    return prev;
  }

  static deleteStaff(id) {
    const db = this.get();
    const stf = (db.staff || []).find(s => s.id === id);
    if (!stf) return false;
    db.staff = db.staff.filter(s => s.id !== id);

    if (!db._pendingDeletes) db._pendingDeletes = [];
    db._pendingDeletes.push({ col: "staff", id });

    const log = this._buildLog("STAFF_DELETED", `Deleted staff: ${stf.name} (${stf.section})`);
    db.auditLogs.unshift(log);
    this.save(db);

    if (window.TenderCareFirebase && window.TenderCareFirebase.deleteStaff) {
      window.TenderCareFirebase.deleteStaff(id);
      window.TenderCareFirebase.saveLog && window.TenderCareFirebase.saveLog(log);
    }
    return true;
  }

  static getSalaryPayments(filter = {}) {
    const db = this.get();
    let payments = [...(db.salaries || [])];
    if (filter.section && filter.section !== "All") {
      payments = payments.filter(p => p.section === filter.section);
    }
    if (filter.month && filter.month !== "All") {
      payments = payments.filter(p => Number(p.month) === Number(filter.month));
    }
    if (filter.year && filter.year !== "All") {
      payments = payments.filter(p => Number(p.year) === Number(filter.year));
    }
    if (filter.staffId) {
      payments = payments.filter(p => p.staffId === filter.staffId);
    }
    if (filter.search) {
      const q = filter.search.toLowerCase();
      payments = payments.filter(p => (p.staffName && p.staffName.toLowerCase().includes(q)) || (p.role && p.role.toLowerCase().includes(q)));
    }
    return payments.sort((a, b) => (Number(b.timestamp) || 0) - (Number(a.timestamp) || 0));
  }

  static addSalaryPayment(fields) {
    const db = this.get();
    if (!db.salaries) db.salaries = [];
    if (!db.expenses) db.expenses = [];

    const now = Date.now();
    const month = Number(fields.month);
    const year = Number(fields.year) || new Date().getFullYear();
    const amount = Math.round((Number(fields.amount) || 0) * 100) / 100;
    const section = fields.section || "general";
    const staffName = (fields.staffName || "").trim();
    const staffId = fields.staffId || "";
    const role = (fields.role || "").trim();
    const method = fields.method || "Bank Transfer";
    const date = fields.date || new Date().toISOString().split("T")[0];
    const notes = (fields.notes || "").trim();

    const MONTH_NAMES = ["", "January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
    const monthName = MONTH_NAMES[month] || `Month ${month}`;

    const accountsMap = {
      general: "General / Central Account",
      primary: "Primary School Account",
      junior: "Junior College Account",
      senior: "Senior College Account"
    };

    const salaryId = `SAL-${now}-${Math.floor(Math.random() * 9999)}`;
    const expenseId = `EXP-SAL-${now}-${Math.floor(Math.random() * 9999)}`;

    // 1. Create linked expense so it is immediately deducted from section revenue in P&L
    const linkedExpense = {
      id: expenseId,
      timestamp: now,
      date,
      category: "Salaries & Wages",
      description: `Staff Salary: ${staffName} (${role ? role + ' — ' : ''}${monthName} ${year})`,
      amount,
      period: "monthly",
      section,
      account: section,
      accountName: accountsMap[section] || "General / Central Account",
      paymentMethod: method,
      notes: notes || `Monthly salary payment for ${staffName}`,
      isSalaryLinked: true,
      salaryId,
      staffId,
      recordedBy: sessionStorage.getItem("tendercare_admin_username") || "Super Admin",
      session: db.config?.currentSession || "2026/2027"
    };
    db.expenses.unshift(linkedExpense);

    const loanDeduction = Math.max(0, Math.round((Number(fields.loanDeduction) || 0) * 100) / 100);
    const netAmount = Math.max(0, amount - loanDeduction);

    // 2. Create salary payment record
    const salary = {
      id: salaryId,
      staffId,
      staffName,
      section,
      role,
      month,
      monthName,
      year,
      amount,
      loanDeduction,
      netAmount,
      method,
      date,
      notes,
      expenseId,
      timestamp: now,
      createdAt: new Date().toISOString()
    };
    db.salaries.unshift(salary);

    // 2b. Auto-log loan repayment if deduction was requested
    if (loanDeduction > 0 && staffId) {
      try {
        this.logStaffLoanRepayment({
          staffId,
          amount: loanDeduction,
          date,
          method: "Salary Deduction",
          notes: `Monthly loan deduction for ${monthName} ${year} salary`,
          salaryPaymentId: salaryId
        });
      } catch (loanErr) {
        console.warn("Could not auto-deduct loan:", loanErr);
      }
    }

    const log = this._buildLog("SALARY_PAID", `Paid salary: ${staffName} (₦${amount.toLocaleString(undefined, {minimumFractionDigits:2})}) for ${monthName} ${year} [${section.toUpperCase()}]`);
    db.auditLogs.unshift(log);
    this.save(db);

    if (window.TenderCareFirebase) {
      if (window.TenderCareFirebase.saveExpense) window.TenderCareFirebase.saveExpense(linkedExpense);
      if (window.TenderCareFirebase.saveSalary) window.TenderCareFirebase.saveSalary(salary);
      window.TenderCareFirebase.saveLog && window.TenderCareFirebase.saveLog(log);
    }
    return salary;
  }

  static deleteSalaryPayment(id) {
    const db = this.get();
    const sal = (db.salaries || []).find(s => s.id === id);
    if (!sal) return false;

    db.salaries = db.salaries.filter(s => s.id !== id);

    // Also remove the linked expense
    if (sal.expenseId) {
      db.expenses = (db.expenses || []).filter(e => e.id !== sal.expenseId && e.salaryId !== id);
      if (!db._pendingDeletes) db._pendingDeletes = [];
      db._pendingDeletes.push({ col: "expenses", id: sal.expenseId });
      if (window.TenderCareFirebase && window.TenderCareFirebase.deleteExpense) {
        window.TenderCareFirebase.deleteExpense(sal.expenseId);
      }
    }

    if (!db._pendingDeletes) db._pendingDeletes = [];
    db._pendingDeletes.push({ col: "salaries", id });

    const log = this._buildLog("SALARY_DELETED", `Deleted salary payment: ${sal.staffName} (${sal.monthName || sal.month} ${sal.year}) — ₦${Number(sal.amount).toLocaleString(undefined, {minimumFractionDigits:2})}`);
    db.auditLogs.unshift(log);
    this.save(db);

    if (window.TenderCareFirebase) {
      if (window.TenderCareFirebase.deleteSalary) window.TenderCareFirebase.deleteSalary(id);
      window.TenderCareFirebase.saveLog && window.TenderCareFirebase.saveLog(log);
    }
    return true;
  }

  static getSalarySummary(filter = {}) {
    const payments = this.getSalaryPayments(filter);
    const total = Math.round(payments.reduce((s, p) => s + (Number(p.amount) || 0), 0) * 100) / 100;
    const primary = Math.round(payments.filter(p => p.section === 'primary').reduce((s, p) => s + (Number(p.amount) || 0), 0) * 100) / 100;
    const junior = Math.round(payments.filter(p => p.section === 'junior').reduce((s, p) => s + (Number(p.amount) || 0), 0) * 100) / 100;
    const senior = Math.round(payments.filter(p => p.section === 'senior').reduce((s, p) => s + (Number(p.amount) || 0), 0) * 100) / 100;
    const general = Math.round(payments.filter(p => p.section === 'general').reduce((s, p) => s + (Number(p.amount) || 0), 0) * 100) / 100;
    return {
      total,
      primary,
      junior,
      senior,
      general,
      count: payments.length
    };
  }

  // ── Stocks ──────────────────────────────────────────────────────────────

  static getStocks(filter = {}) {
    const db = this.get();
    let items = [...(db.stocks || [])];
    if (filter.category && filter.category !== 'All') items = items.filter(s => s.category === filter.category);
    if (filter.status && filter.status !== 'All') items = items.filter(s => s.status === filter.status);
    return items.sort((a, b) => (Number(b.timestamp) || 0) - (Number(a.timestamp) || 0));
  }

  static getStockById(id) {
    const db = this.get();
    return (db.stocks || []).find(s => s.id === id) || null;
  }

  // Recompute quantityLeft from opening + restocks - sales
  static recalculateStockQuantities(db = null) {
    if (!db) db = this.get();
    const stocks = db.stocks || [];
    const restocks = db.stockRestocks || [];
    const sales = db.stockSales || [];
    stocks.forEach(item => {
      const totalRestocked = restocks.filter(r => r.stockId === item.id).reduce((s, r) => s + (Number(r.quantity) || 0), 0);
      const totalSold = sales.filter(s => s.stockId === item.id).reduce((s, sl) => s + (Number(sl.quantity) || 0), 0);
      item.totalReceived = (Number(item.openingQty) || 0) + totalRestocked;
      item.quantityRestocked = totalRestocked;
      item.quantitySold = totalSold;
      item.quantityLeft = Math.max(0, item.totalReceived - totalSold);
      item.lowStockThreshold = Math.ceil(item.totalReceived * 0.2);
      if (item.quantityLeft === 0) {
        item.stockStatus = 'out_of_stock';
      } else if (item.quantityLeft <= item.lowStockThreshold) {
        item.stockStatus = 'low_stock';
      } else {
        item.stockStatus = 'in_stock';
      }
    });
    return db;
  }

  static addStockItem(fields) {
    const db = this.get();
    if (!db.stocks) db.stocks = [];
    const now = Date.now();
    const recordedBy = sessionStorage.getItem('tendercare_admin_username') || 'Admin';
    const openingQty = Math.max(0, Math.round(Number(fields.openingQty) || 0));
    const item = {
      id: `STK-${now}-${Math.floor(Math.random() * 999999)}`,
      name: String(fields.name || '').trim(),
      description: String(fields.description || '').trim(),
      category: String(fields.category || 'Others'),
      unit: String(fields.unit || 'piece'),
      costPrice: Math.round((Number(fields.costPrice) || 0) * 100) / 100,
      sellingPrice: Math.round((Number(fields.sellingPrice) || 0) * 100) / 100,
      openingQty: openingQty,
      totalReceived: openingQty,
      quantityRestocked: 0,
      quantitySold: 0,
      quantityLeft: openingQty,
      lowStockThreshold: Math.ceil(openingQty * 0.2),
      status: fields.status || 'active',
      stockStatus: openingQty === 0 ? 'out_of_stock' : (openingQty <= Math.ceil(openingQty * 0.2) ? 'low_stock' : 'in_stock'),
      session: db.config?.currentSession || '2026/2027',
      term: fields.term || db.config?.currentTerm || '1st Term',
      recordedBy,
      timestamp: now,
      updatedAt: new Date().toISOString()
    };
    db.stocks.unshift(item);
    this.recalculateStockQuantities(db);
    const log = this._buildLog('STOCK_ADDED', `Added stock item: ${item.name} — ${item.openingQty} ${item.unit}(s) @ ₦${item.sellingPrice.toLocaleString(undefined, {minimumFractionDigits:2})} each`);
    db.auditLogs.unshift(log);
    this.save(db);
    if (window.TenderCareFirebase) {
      window.TenderCareFirebase.saveStockItem && window.TenderCareFirebase.saveStockItem(item);
      window.TenderCareFirebase.saveLog && window.TenderCareFirebase.saveLog(log);
    }
    return item;
  }

  static updateStockItem(id, fields) {
    const db = this.get();
    if (!db.stocks) db.stocks = [];
    const idx = db.stocks.findIndex(s => s.id === id);
    if (idx === -1) return null;
    const item = db.stocks[idx];
    const allowed = ['name', 'description', 'category', 'unit', 'costPrice', 'sellingPrice', 'openingQty', 'status'];
    allowed.forEach(key => {
      if (fields.hasOwnProperty(key)) {
        if (key === 'costPrice' || key === 'sellingPrice') {
          item[key] = Math.round((Number(fields[key]) || 0) * 100) / 100;
        } else if (key === 'openingQty') {
          item[key] = Math.max(0, Math.round(Number(fields[key]) || 0));
        } else {
          item[key] = fields[key];
        }
      }
    });
    item.updatedAt = new Date().toISOString();
    db.stocks[idx] = item;
    this.recalculateStockQuantities(db);
    const log = this._buildLog('STOCK_UPDATED', `Updated stock item: ${item.name} — selling price ₦${item.sellingPrice.toLocaleString(undefined,{minimumFractionDigits:2})}`);
    db.auditLogs.unshift(log);
    this.save(db);
    if (window.TenderCareFirebase) {
      window.TenderCareFirebase.saveStockItem && window.TenderCareFirebase.saveStockItem(item);
      window.TenderCareFirebase.saveLog && window.TenderCareFirebase.saveLog(log);
    }
    return item;
  }

  static deleteStockItem(id) {
    const db = this.get();
    const item = (db.stocks || []).find(s => s.id === id);
    if (!item) return false;
    db.stocks = db.stocks.filter(s => s.id !== id);
    db.stockSales = (db.stockSales || []).filter(s => s.stockId !== id);
    db.stockRestocks = (db.stockRestocks || []).filter(r => r.stockId !== id);
    if (!db._pendingDeletes) db._pendingDeletes = [];
    db._pendingDeletes.push({ col: "stocks", id });
    const log = this._buildLog('STOCK_DELETED', `Deleted stock item: ${item.name}`);
    db.auditLogs.unshift(log);
    this.save(db);
    if (window.TenderCareFirebase) {
      window.TenderCareFirebase.deleteStockItem && window.TenderCareFirebase.deleteStockItem(id);
      window.TenderCareFirebase.saveLog && window.TenderCareFirebase.saveLog(log);
    }
    return true;
  }

  static recordStockSale(fields) {
    const db = this.get();
    if (!db.stockSales) db.stockSales = [];
    const item = (db.stocks || []).find(s => s.id === fields.stockId);
    if (!item) return { error: 'Stock item not found' };
    const qty = Math.max(1, Math.round(Number(fields.quantity) || 1));
    if (item.quantityLeft < qty) return { error: `Insufficient stock. Only ${item.quantityLeft} ${item.unit}(s) left.` };
    const now = Date.now();
    const recordedBy = sessionStorage.getItem('tendercare_admin_username') || 'Admin';
    const costPrice = Number(fields.costPrice !== undefined ? fields.costPrice : item.costPrice) || 0;
    const sellingPrice = Number(fields.sellingPrice !== undefined ? fields.sellingPrice : item.sellingPrice) || 0;
    const totalCost = Math.round(costPrice * qty * 100) / 100;
    const totalRevenue = Math.round(sellingPrice * qty * 100) / 100;
    const sale = {
      id: `STKSALE-${now}-${Math.floor(Math.random() * 999999)}`,
      stockId: item.id,
      stockName: item.name,
      stockCategory: item.category,
      unit: item.unit,
      studentId: fields.studentId || '',
      studentName: fields.studentName || 'Walk-in Customer',
      studentClass: fields.studentClass || '',
      quantity: qty,
      costPrice: Math.round(costPrice * 100) / 100,
      sellingPrice: Math.round(sellingPrice * 100) / 100,
      totalCost,
      totalRevenue,
      profit: Math.round((totalRevenue - totalCost) * 100) / 100,
      date: fields.date || new Date().toISOString().split('T')[0],
      term: fields.term || db.config?.currentTerm || '1st Term',
      session: db.config?.currentSession || '2026/2027',
      paymentMethod: fields.paymentMethod || 'Cash',
      notes: fields.notes || '',
      isPaymentLinked: Boolean(fields.isPaymentLinked),
      paymentId: fields.paymentId || '',
      recordedBy,
      timestamp: now
    };
    db.stockSales.unshift(sale);
    this.recalculateStockQuantities(db);
    const log = this._buildLog('STOCK_SALE', `Sold ${qty} ${item.unit}(s) of ${item.name} to ${sale.studentName} — Revenue: ₦${totalRevenue.toLocaleString(undefined,{minimumFractionDigits:2})}`);
    db.auditLogs.unshift(log);
    this.save(db);
    if (window.TenderCareFirebase) {
      const updatedItem = (db.stocks || []).find(s => s.id === item.id);
      window.TenderCareFirebase.saveStockItem && updatedItem && window.TenderCareFirebase.saveStockItem(updatedItem);
      window.TenderCareFirebase.saveStockSale && window.TenderCareFirebase.saveStockSale(sale);
      window.TenderCareFirebase.saveLog && window.TenderCareFirebase.saveLog(log);
    }
    return sale;
  }

  static restockItem(stockId, fields) {
    const db = this.get();
    if (!db.stockRestocks) db.stockRestocks = [];
    const item = (db.stocks || []).find(s => s.id === stockId);
    if (!item) return null;
    const now = Date.now();
    const recordedBy = sessionStorage.getItem('tendercare_admin_username') || 'Admin';
    const qty = Math.max(1, Math.round(Number(fields.quantity) || 1));
    const costPrice = Math.round((Number(fields.costPrice) || Number(item.costPrice) || 0) * 100) / 100;
    const restock = {
      id: `STKRESTOCK-${now}-${Math.floor(Math.random() * 999999)}`,
      stockId: item.id,
      stockName: item.name,
      quantity: qty,
      costPrice,
      totalCost: Math.round(costPrice * qty * 100) / 100,
      date: fields.date || new Date().toISOString().split('T')[0],
      supplier: fields.supplier || '',
      invoiceNo: fields.invoiceNo || '',
      term: fields.term || db.config?.currentTerm || '1st Term',
      session: db.config?.currentSession || '2026/2027',
      notes: fields.notes || '',
      recordedBy,
      timestamp: now
    };
    if (fields.costPrice && Number(fields.costPrice) > 0) {
      item.costPrice = costPrice;
      item.updatedAt = new Date().toISOString();
    }
    db.stockRestocks.unshift(restock);
    this.recalculateStockQuantities(db);
    const log = this._buildLog('STOCK_RESTOCKED', `Restocked ${qty} ${item.unit}(s) of ${item.name} — Cost: ₦${restock.totalCost.toLocaleString(undefined,{minimumFractionDigits:2})}`);
    db.auditLogs.unshift(log);
    this.save(db);
    if (window.TenderCareFirebase) {
      const updatedItem = (db.stocks || []).find(s => s.id === stockId);
      window.TenderCareFirebase.saveStockItem && updatedItem && window.TenderCareFirebase.saveStockItem(updatedItem);
      window.TenderCareFirebase.saveStockRestock && window.TenderCareFirebase.saveStockRestock(restock);
      window.TenderCareFirebase.saveLog && window.TenderCareFirebase.saveLog(log);
    }
    return restock;
  }

  static getStockSales(filter = {}) {
    const db = this.get();
    let sales = [...(db.stockSales || [])];
    if (filter.stockId) sales = sales.filter(s => s.stockId === filter.stockId);
    if (filter.startDate) sales = sales.filter(s => s.date >= filter.startDate);
    if (filter.endDate) sales = sales.filter(s => s.date <= filter.endDate);
    return sales.sort((a, b) => (Number(b.timestamp) || 0) - (Number(a.timestamp) || 0));
  }

  static getStockRestocks(filter = {}) {
    const db = this.get();
    let restocks = [...(db.stockRestocks || [])];
    if (filter.stockId) restocks = restocks.filter(r => r.stockId === filter.stockId);
    if (filter.startDate) restocks = restocks.filter(r => r.date >= filter.startDate);
    if (filter.endDate) restocks = restocks.filter(r => r.date <= filter.endDate);
    return restocks.sort((a, b) => (Number(b.timestamp) || 0) - (Number(a.timestamp) || 0));
  }

  static getStockAlerts() {
    const db = this.get();
    this.recalculateStockQuantities(db);
    const items = db.stocks || [];
    return {
      outOfStock: items.filter(s => s.status === 'active' && s.quantityLeft === 0),
      lowStock: items.filter(s => s.status === 'active' && s.quantityLeft > 0 && s.quantityLeft <= s.lowStockThreshold)
    };
  }

  static getStockSummary(filter = {}) {
    const db = this.get();
    this.recalculateStockQuantities(db);
    const sales = this.getStockSales(filter);
    const restocks = this.getStockRestocks(filter);
    const items = db.stocks || [];
    const totalSaleRevenue = Math.round(sales.reduce((s, sl) => s + (Number(sl.totalRevenue) || 0), 0) * 100) / 100;
    const totalSaleCost = Math.round(sales.reduce((s, sl) => s + (Number(sl.totalCost) || 0), 0) * 100) / 100;
    const totalRestockCost = Math.round(restocks.reduce((s, r) => s + (Number(r.totalCost) || 0), 0) * 100) / 100;
    const totalStockValuation = Math.round(items.reduce((s, it) => s + ((Number(it.quantityLeft) || 0) * (Number(it.costPrice) || 0)), 0) * 100) / 100;
    return {
      totalItems: items.filter(s => s.status === 'active').length,
      totalSaleRevenue,
      totalSaleCost,
      totalRestockCost,
      totalStockValuation,
      grossProfit: Math.round((totalSaleRevenue - totalSaleCost) * 100) / 100,
      totalItemsSold: sales.reduce((s, sl) => s + (Number(sl.quantity) || 0), 0),
      outOfStockCount: items.filter(s => s.status === 'active' && s.quantityLeft === 0).length,
      lowStockCount: items.filter(s => s.status === 'active' && s.quantityLeft > 0 && s.quantityLeft <= s.lowStockThreshold).length
    };
  }

  // ── Financial Summary ───────────────────────────────────────────────────
  // ── STAFF LOAN & REPAYMENT ACCOUNTING ─────────────────────────────────────
  static getStaffLoans(staffId = null) {
    const db = this.get();
    let loans = [...(db.staffLoans || [])];
    if (staffId) {
      loans = loans.filter(l => l.staffId === staffId);
    }
    return loans.sort((a, b) => (Number(b.timestamp) || 0) - (Number(a.timestamp) || 0));
  }

  static getStaffLoanSummary(staffId = null) {
    const loans = this.getStaffLoans(staffId);
    const db = this.get();
    const staffList = db.staff || [];

    if (staffId) {
      const stf = staffList.find(s => s.id === staffId);
      const disbursed = Math.round(loans.filter(l => l.type === "disbursement").reduce((s, l) => s + (Number(l.amount) || 0), 0) * 100) / 100;
      const repaid = Math.round(loans.filter(l => l.type === "repayment").reduce((s, l) => s + (Number(l.amount) || 0), 0) * 100) / 100;
      const balance = stf ? (Number(stf.loanBalance) || 0) : Math.max(0, disbursed - repaid);
      return {
        totalDisbursed: disbursed,
        totalRepaid: repaid,
        loanBalance: balance,
        transactionsCount: loans.length
      };
    }

    const totalDisbursed = Math.round(loans.filter(l => l.type === "disbursement").reduce((s, l) => s + (Number(l.amount) || 0), 0) * 100) / 100;
    const totalRepaid = Math.round(loans.filter(l => l.type === "repayment").reduce((s, l) => s + (Number(l.amount) || 0), 0) * 100) / 100;
    const totalOutstanding = Math.round(staffList.reduce((s, stf) => s + (Number(stf.loanBalance) || 0), 0) * 100) / 100;
    const activeBorrowers = staffList.filter(stf => (Number(stf.loanBalance) || 0) > 0).length;

    return {
      totalDisbursed,
      totalRepaid,
      totalOutstanding,
      activeBorrowers,
      transactionsCount: loans.length
    };
  }

  static disburseStaffLoan(fields) {
    const db = this.get();
    if (!db.staffLoans) db.staffLoans = [];
    if (!db.staff) db.staff = [];
    if (!db.expenses) db.expenses = [];

    const staffId = fields.staffId;
    const staff = db.staff.find(s => s.id === staffId);
    if (!staff) throw new Error("Staff member not found");

    const amount = Math.round((Number(fields.amount) || 0) * 100) / 100;
    if (amount <= 0) throw new Error("Loan disbursement amount must be greater than zero");

    const now = Date.now();
    const date = fields.date || new Date().toISOString().split("T")[0];
    const section = fields.section || staff.section || "general";
    const method = fields.method || "Bank Transfer";
    const notes = (fields.notes || "").trim();
    const loanId = `LOAN-DISB-${now}-${Math.floor(Math.random() * 9999)}`;
    const expenseId = `EXP-LOAN-${now}-${Math.floor(Math.random() * 9999)}`;

    const currentBalance = Number(staff.loanBalance) || 0;
    const newBalance = Math.round((currentBalance + amount) * 100) / 100;
    staff.loanBalance = newBalance;
    staff.totalLoanTaken = Math.round(((Number(staff.totalLoanTaken) || 0) + amount) * 100) / 100;
    staff.updatedAt = new Date().toISOString();

    const linkedExpense = {
      id: expenseId,
      timestamp: now,
      date,
      category: "Loan",
      description: `Staff Loan Advance: ${staff.name} (${staff.role ? staff.role + ' — ' : ''}${section.toUpperCase()})`,
      amount,
      period: "one_time",
      section,
      account: section,
      accountName: section === "general" ? "General / Central Account" : `${section.toUpperCase()} Account`,
      paymentMethod: method,
      notes: notes || `Staff loan disbursement to ${staff.name}`,
      isLoanLinked: true,
      loanId,
      staffId,
      recordedBy: sessionStorage.getItem("tendercare_admin_username") || "Super Admin",
      session: db.config?.currentSession || "2026/2027"
    };
    db.expenses.unshift(linkedExpense);

    const loanTxn = {
      id: loanId,
      staffId,
      staffName: staff.name,
      section,
      role: staff.role || "",
      type: "disbursement",
      amount,
      method,
      date,
      notes,
      expenseId,
      balanceAfter: newBalance,
      timestamp: now,
      createdAt: new Date().toISOString(),
      recordedBy: sessionStorage.getItem("tendercare_admin_username") || "Super Admin"
    };
    db.staffLoans.unshift(loanTxn);

    const log = this._buildLog("STAFF_LOAN_DISBURSED", `Disbursed loan: ${staff.name} (₦${amount.toLocaleString(undefined, {minimumFractionDigits:2})}). New Balance: ₦${newBalance.toLocaleString(undefined, {minimumFractionDigits:2})}`);
    db.auditLogs.unshift(log);
    this.save(db);

    if (window.TenderCareFirebase) {
      window.TenderCareFirebase.saveStaff && window.TenderCareFirebase.saveStaff(staff);
      window.TenderCareFirebase.saveStaffLoan && window.TenderCareFirebase.saveStaffLoan(loanTxn);
      window.TenderCareFirebase.saveExpense && window.TenderCareFirebase.saveExpense(linkedExpense);
      window.TenderCareFirebase.saveLog && window.TenderCareFirebase.saveLog(log);
    }
    return loanTxn;
  }

  static logStaffLoanRepayment(fields) {
    const db = this.get();
    if (!db.staffLoans) db.staffLoans = [];
    if (!db.staff) db.staff = [];

    const staffId = fields.staffId;
    const staff = db.staff.find(s => s.id === staffId);
    if (!staff) throw new Error("Staff member not found");

    const amount = Math.round((Number(fields.amount) || 0) * 100) / 100;
    if (amount <= 0) throw new Error("Loan repayment amount must be greater than zero");

    const currentBalance = Math.round((Number(staff.loanBalance) || 0) * 100) / 100;
    if (currentBalance <= 0) {
      throw new Error(`Staff member ${staff.name} has no outstanding loan balance to repay.`);
    }

    const actualRepaid = Math.min(amount, currentBalance);
    const newBalance = Math.round((currentBalance - actualRepaid) * 100) / 100;

    staff.loanBalance = newBalance;
    staff.totalLoanRepaid = Math.round(((Number(staff.totalLoanRepaid) || 0) + actualRepaid) * 100) / 100;
    staff.updatedAt = new Date().toISOString();

    const now = Date.now();
    const date = fields.date || new Date().toISOString().split("T")[0];
    const method = fields.method || "Cash";
    const notes = (fields.notes || "").trim();
    const salaryPaymentId = fields.salaryPaymentId || null;
    const loanId = `LOAN-REPAY-${now}-${Math.floor(Math.random() * 9999)}`;

    const loanTxn = {
      id: loanId,
      staffId,
      staffName: staff.name,
      section: staff.section || "general",
      role: staff.role || "",
      type: "repayment",
      amount: actualRepaid,
      method,
      date,
      notes,
      salaryPaymentId,
      balanceAfter: newBalance,
      timestamp: now,
      createdAt: new Date().toISOString(),
      recordedBy: sessionStorage.getItem("tendercare_admin_username") || "Super Admin"
    };
    db.staffLoans.unshift(loanTxn);

    const log = this._buildLog("STAFF_LOAN_REPAID", `Logged loan repayment: ${staff.name} (₦${actualRepaid.toLocaleString(undefined, {minimumFractionDigits:2})}). Remaining Balance: ₦${newBalance.toLocaleString(undefined, {minimumFractionDigits:2})}`);
    db.auditLogs.unshift(log);
    this.save(db);

    if (window.TenderCareFirebase) {
      window.TenderCareFirebase.saveStaff && window.TenderCareFirebase.saveStaff(staff);
      window.TenderCareFirebase.saveStaffLoan && window.TenderCareFirebase.saveStaffLoan(loanTxn);
      window.TenderCareFirebase.saveLog && window.TenderCareFirebase.saveLog(log);
    }
    return loanTxn;
  }

  static deleteStaffLoan(loanId) {
    const db = this.get();
    if (!db.staffLoans) db.staffLoans = [];
    const idx = db.staffLoans.findIndex(l => l.id === loanId);
    if (idx === -1) return false;

    const txn = db.staffLoans[idx];
    const staff = (db.staff || []).find(s => s.id === txn.staffId);

    if (staff) {
      if (txn.type === "disbursement") {
        staff.loanBalance = Math.max(0, Math.round(((Number(staff.loanBalance) || 0) - txn.amount) * 100) / 100);
        staff.totalLoanTaken = Math.max(0, Math.round(((Number(staff.totalLoanTaken) || 0) - txn.amount) * 100) / 100);
      } else if (txn.type === "repayment") {
        staff.loanBalance = Math.round(((Number(staff.loanBalance) || 0) + txn.amount) * 100) / 100;
        staff.totalLoanRepaid = Math.max(0, Math.round(((Number(staff.totalLoanRepaid) || 0) - txn.amount) * 100) / 100);
      }
      staff.updatedAt = new Date().toISOString();
      if (window.TenderCareFirebase && window.TenderCareFirebase.saveStaff) {
        window.TenderCareFirebase.saveStaff(staff);
      }
    }

    if (txn.expenseId) {
      db.expenses = (db.expenses || []).filter(e => e.id !== txn.expenseId);
      if (!db._pendingDeletes) db._pendingDeletes = [];
      db._pendingDeletes.push({ col: "expenses", id: txn.expenseId });
      if (window.TenderCareFirebase && window.TenderCareFirebase.deleteExpense) {
        window.TenderCareFirebase.deleteExpense(txn.expenseId);
      }
    }

    db.staffLoans.splice(idx, 1);
    if (!db._pendingDeletes) db._pendingDeletes = [];
    db._pendingDeletes.push({ col: "staffLoans", id: loanId });

    const log = this._buildLog("STAFF_LOAN_DELETED", `Reverted/deleted loan transaction (${txn.type}) of ₦${txn.amount} for ${txn.staffName}`);
    db.auditLogs.unshift(log);
    this.save(db);

    if (window.TenderCareFirebase) {
      window.TenderCareFirebase.deleteStaffLoan && window.TenderCareFirebase.deleteStaffLoan(loanId);
      window.TenderCareFirebase.saveLog && window.TenderCareFirebase.saveLog(log);
    }
    return true;
  }

  static getFinancialSummary(filter = {}) {
    const isSectionSpecific = filter.section && filter.section !== "All";

    // Overall base filters (filtered by timeframe/dates/session, ignoring section)
    const baseFilter = { ...filter };
    delete baseFilter.section;

    const allPayments = this.getPayments(baseFilter);
    const allExpenses = this.getExpenses(baseFilter);

    // Total School Revenue: payments + independent stock sales revenue
    const allStockSales = this.getStockSales(baseFilter);
    const allStockRestocks = this.getStockRestocks(baseFilter);
    const independentStockSales = allStockSales.filter(s => !s.isPaymentLinked);
    const stockSalesRevenue = Math.round(independentStockSales.reduce((s, sl) => s + (Number(sl.totalRevenue) || 0), 0) * 100) / 100;
    const stockRestockCost = Math.round(allStockRestocks.reduce((s, r) => s + (Number(r.totalCost) || 0), 0) * 100) / 100;

        // Stakeholders (Tutorial Division) Revenue: included in overall school total, tracked separately from school fees
    const allTutorialPayments = this.getTutorialPayments ? this.getTutorialPayments(baseFilter) : [];
    const tutorialRevenue = Math.round(allTutorialPayments.reduce((s, p) => s + (Number(p.amount) || 0), 0) * 100) / 100;

    const overallTotalRevenue  = Math.round((allPayments.reduce((s, p) => s + (Number(p.amount) || 0), 0) + stockSalesRevenue + tutorialRevenue) * 100) / 100;
    const overallTotalExpenses = Math.round((allExpenses.reduce((s, e) => s + (Number(e.amount) || 0), 0) + stockRestockCost) * 100) / 100;

    // Helper for robust matching across section key, account, or accountName (case-insensitive)
    const matchSec = (e, sec) => {
      const s = String(e.section || "").trim().toLowerCase();
      const a = String(e.account || "").trim().toLowerCase();
      const n = String(e.accountName || "").trim().toLowerCase();
      return s === sec || a === sec || n.includes(sec);
    };

    // General / Central Operations overhead expenses (not assigned to primary/junior/senior)
    const generalExpensesList = allExpenses.filter(e => !e.section || matchSec(e, "general"));
    const generalTotal = Math.round(generalExpensesList.reduce((s, e) => s + (Number(e.amount) || 0), 0) * 100) / 100;

    // Direct section expenses
    const directPrimaryExpenses = Math.round(allExpenses.filter(e => matchSec(e, "primary")).reduce((s, e) => s + (Number(e.amount) || 0), 0) * 100) / 100;
    const directJuniorExpenses  = Math.round(allExpenses.filter(e => matchSec(e, "junior")).reduce((s, e) => s + (Number(e.amount) || 0), 0) * 100) / 100;
    const directSeniorExpenses  = Math.round(allExpenses.filter(e => matchSec(e, "senior")).reduce((s, e) => s + (Number(e.amount) || 0), 0) * 100) / 100;

    // Allocate 1/3 of general overhead to each of the 3 sections with exact penny balancing
    const overheadSharePrimary = Math.round((generalTotal / 3) * 100) / 100;
    const overheadShareJunior  = Math.round((generalTotal / 3) * 100) / 100;
    const overheadShareSenior  = Math.round((generalTotal - overheadSharePrimary - overheadShareJunior) * 100) / 100;

    if (isSectionSpecific) {
      if (filter.section === "general") {
        // Accounting rule: "And the General / Central Operations is thesame as total revenue."
        return {
          section: "general",
          sectionName: "General / Central Operations",
          totalRevenue: overallTotalRevenue, // Central operations pools total revenue
          totalExpenses: generalTotal,       // Central overhead expenses
          directExpenses: generalTotal,
          allocatedOverhead: 0,
          overheadDistributed: generalTotal,  // Apportioned to the 3 sections
          netProfit: Math.round((overallTotalRevenue - generalTotal) * 100) / 100,
          paymentCount: allPayments.length,
          expenseCount: generalExpensesList.length,
          totalArrearsRecovered: 0,
          totalTermFeesPaid: 0,
          totalOtherFeesPaid: 0
        };
      }

      // Academic section (primary, junior, senior)
      const secKey = filter.section;
      const secPayments = this.getPayments(filter);
      const secRevenue  = Math.round(secPayments.reduce((s, p) => s + (Number(p.amount) || 0), 0) * 100) / 100;

      let directExpenses = 0;
      let allocatedOverhead = 0;

      if (secKey === "primary") {
        directExpenses = directPrimaryExpenses;
        allocatedOverhead = overheadSharePrimary;
      } else if (secKey === "junior") {
        directExpenses = directJuniorExpenses;
        allocatedOverhead = overheadShareJunior;
      } else if (secKey === "senior") {
        directExpenses = directSeniorExpenses;
        allocatedOverhead = overheadShareSenior;
      }

      const totalSectionExpenses = Math.round((directExpenses + allocatedOverhead) * 100) / 100;
      const netProfit = Math.round((secRevenue - totalSectionExpenses) * 100) / 100;

      let totalArrearsRecovered = 0;
      let totalTermFeesPaid = 0;
      let totalOtherFeesPaid = 0;

      secPayments.forEach(p => {
        const b = this.getPaymentBreakdown(p);
        totalArrearsRecovered += b.arrearsRecovered;
        totalTermFeesPaid     += b.termFeePaid;
        totalOtherFeesPaid    += b.otherFeesPaid;
      });

      return {
        section: secKey,
        sectionName: window.SCHOOL_SECTIONS?.[secKey]?.name || secKey,
        totalRevenue: secRevenue,
        totalExpenses: totalSectionExpenses,
        directExpenses,
        allocatedOverhead,
        netProfit,
        totalArrearsRecovered: Math.round(totalArrearsRecovered * 100) / 100,
        totalTermFeesPaid: Math.round(totalTermFeesPaid * 100) / 100,
        totalOtherFeesPaid: Math.round(totalOtherFeesPaid * 100) / 100,
        paymentCount: secPayments.length,
        expenseCount: allExpenses.filter(e => e.section === secKey || e.account === secKey).length
      };
    }

    // Default: Overall School Financial Summary
    let totalArrearsRecovered = 0;
    let totalTermFeesPaid = 0;
    let totalOtherFeesPaid = 0;

    allPayments.forEach(p => {
      const b = this.getPaymentBreakdown(p);
      totalArrearsRecovered += b.arrearsRecovered;
      totalTermFeesPaid     += b.termFeePaid;
      totalOtherFeesPaid    += b.otherFeesPaid;
    });

    return {
      totalRevenue: overallTotalRevenue,
      stockSalesRevenue,
      stockRestockCost,
      tutorialRevenue,
      stakeholdersRevenue: tutorialRevenue,
      tutorialPaymentCount: allTutorialPayments.length,
      totalExpenses: overallTotalExpenses,
      generalExpenses: generalTotal,
      directExpenses: Math.round((overallTotalExpenses - generalTotal) * 100) / 100,
      overheadSharePerSection: Math.round((generalTotal / 3) * 100) / 100,
      netProfit: Math.round((overallTotalRevenue - overallTotalExpenses) * 100) / 100,
      totalArrearsRecovered: Math.round(totalArrearsRecovered * 100) / 100,
      totalTermFeesPaid:     Math.round(totalTermFeesPaid * 100) / 100,
      totalOtherFeesPaid:    Math.round(totalOtherFeesPaid * 100) / 100,
      paymentCount: allPayments.length,
      expenseCount: allExpenses.length
    };
  }


  // ══════════════════════════════════════════════════════════════════════════
  // ── TUTORIAL SECTION & STAKEHOLDERS REVENUE (JSS3 BECE & SS3 WAEC) ───────
  // ══════════════════════════════════════════════════════════════════════════

  static getTutorialClasses() {
    return TUTORIAL_CLASSES;
  }

  static getTutorialMonths() {
    return TUTORIAL_MONTHS;
  }

  static getTutorialFeeCategories() {
    return TUTORIAL_FEE_CATEGORIES;
  }

  // ── Tutorial Students ────────────────────────────────────────────────────
  static getTutorialStudents(filter = {}) {
    const db = this.get();
    let list = Array.isArray(db.tutorialStudents) ? [...db.tutorialStudents] : [];

    if (filter.class && filter.class !== "All") {
      list = list.filter(s => s.tutorialClass === filter.class);
    }
    if (filter.status && filter.status !== "All") {
      list = list.filter(s => s.status === filter.status);
    }
    if (filter.search && String(filter.search).trim() !== "") {
      const q = String(filter.search).toLowerCase().trim();
      list = list.filter(s =>
        (s.firstName && s.firstName.toLowerCase().includes(q)) ||
        (s.lastName && s.lastName.toLowerCase().includes(q)) ||
        (s.regNo && s.regNo.toLowerCase().includes(q)) ||
        (s.phone && s.phone.includes(q)) ||
        (s.parentPhone && s.parentPhone.includes(q))
      );
    }
    return list;
  }

  static getTutorialStudentById(id) {
    if (!id) return null;
    const db = this.get();
    const list = Array.isArray(db.tutorialStudents) ? db.tutorialStudents : [];
    return list.find(s => s.id === id || s.regNo === id) || null;
  }

  static addTutorialStudent(data) {
    const db = this.get();
    if (!Array.isArray(db.tutorialStudents)) db.tutorialStudents = [];

    const num = db.tutorialStudents.length + 1;
    const pad = String(num).padStart(3, "0");
    const id = "TCS-TUT-" + Date.now().toString().slice(-4) + "-" + pad;
    const regNo = "TUT/2026/" + pad;

    const tutClass = data.tutorialClass === "SS 3" ? "SS 3" : "JSS 3";
    const defaultFee = tutClass === "SS 3" ? 15000 : 10000;

    const student = {
      id,
      regNo: data.regNo || regNo,
      firstName: String(data.firstName || "").trim(),
      lastName: String(data.lastName || "").trim(),
      gender: data.gender || "Male",
      tutorialClass: tutClass,
      className: tutClass === "SS 3" ? "SS 3 (WAEC Exam)" : "JSS 3 (BECE Exam)",
      monthlyFee: Number(data.monthlyFee) > 0 ? Number(data.monthlyFee) : defaultFee,
      startMonth: data.startMonth || "october",
      phone: String(data.phone || "").trim(),
      parentName: String(data.parentName || "").trim(),
      parentPhone: String(data.parentPhone || "").trim(),
      parentEmail: String(data.parentEmail || "").trim(),
      schoolAttended: String(data.schoolAttended || "").trim(),
      status: data.status || "Active",
      enrolledDate: data.enrolledDate || new Date().toISOString().slice(0, 10),
      notes: String(data.notes || "").trim(),
      createdAt: Date.now()
    };

    db.tutorialStudents.unshift(student);

    const log = this._buildLog("ENROL_TUTORIAL_STUDENT", `Enrolled tutorial learner ${student.firstName} ${student.lastName} (${student.className}) with monthly fee ${student.monthlyFee}`);
    if (!Array.isArray(db.auditLogs)) db.auditLogs = [];
    db.auditLogs.unshift(log);

    this.save(db);

    if (window.TenderCareFirebase && window.TenderCareFirebase.saveLog) {
      window.TenderCareFirebase.saveLog(log);
    }
    return student;
  }

  static updateTutorialStudent(id, updates) {
    const db = this.get();
    if (!Array.isArray(db.tutorialStudents)) return null;

    const idx = db.tutorialStudents.findIndex(s => s.id === id);
    if (idx === -1) return null;

    const current = db.tutorialStudents[idx];
    const updated = {
      ...current,
      ...updates,
      id: current.id,
      monthlyFee: Number(updates.monthlyFee) > 0 ? Number(updates.monthlyFee) : current.monthlyFee,
      updatedAt: Date.now()
    };

    if (updates.tutorialClass) {
      updated.className = updates.tutorialClass === "SS 3" ? "SS 3 (WAEC Exam)" : "JSS 3 (BECE Exam)";
    }

    db.tutorialStudents[idx] = updated;

    const log = this._buildLog("UPDATE_TUTORIAL_STUDENT", `Updated tutorial learner ${updated.firstName} ${updated.lastName} (${updated.className})`);
    if (!Array.isArray(db.auditLogs)) db.auditLogs = [];
    db.auditLogs.unshift(log);

    this.save(db);
    return updated;
  }

  static deleteTutorialStudent(id) {
    const db = this.get();
    if (!Array.isArray(db.tutorialStudents)) return false;

    const student = db.tutorialStudents.find(s => s.id === id);
    if (!student) return false;

    db.tutorialStudents = db.tutorialStudents.filter(s => s.id !== id);

    // Also remove any linked payments
    if (Array.isArray(db.tutorialPayments)) {
      db.tutorialPayments = db.tutorialPayments.filter(p => p.studentId !== id);
    }

    const log = this._buildLog("DELETE_TUTORIAL_STUDENT", `Deleted tutorial learner ${student.firstName} ${student.lastName} (${student.regNo})`);
    if (!Array.isArray(db.auditLogs)) db.auditLogs = [];
    db.auditLogs.unshift(log);

    this.save(db);
    return true;
  }

  // ── Tutorial Payments (Stakeholders Revenue) ─────────────────────────────
  static getTutorialPayments(filter = {}) {
    const db = this.get();
    let list = Array.isArray(db.tutorialPayments) ? [...db.tutorialPayments] : [];

    if (filter.studentId) {
      list = list.filter(p => p.studentId === filter.studentId);
    }
    if (filter.tutorialClass && filter.tutorialClass !== "All") {
      list = list.filter(p => p.tutorialClass === filter.tutorialClass);
    }
    if (filter.category && filter.category !== "All") {
      list = list.filter(p => p.category === filter.category);
    }
    if (filter.month && filter.month !== "All") {
      list = list.filter(p => p.month === filter.month || (Array.isArray(p.monthsCovered) && p.monthsCovered.includes(filter.month)));
    }
    if (filter.startDate) {
      list = list.filter(p => p.date >= filter.startDate);
    }
    if (filter.endDate) {
      list = list.filter(p => p.date <= filter.endDate);
    }
    if (filter.search && String(filter.search).trim() !== "") {
      const q = String(filter.search).toLowerCase().trim();
      list = list.filter(p =>
        (p.studentName && p.studentName.toLowerCase().includes(q)) ||
        (p.receiptNo && p.receiptNo.toLowerCase().includes(q)) ||
        (p.reference && p.reference.toLowerCase().includes(q)) ||
        (p.categoryName && p.categoryName.toLowerCase().includes(q))
      );
    }

    // Sort by date descending
    list.sort((a, b) => (b.date > a.date ? 1 : b.date < a.date ? -1 : (b.createdAt || 0) - (a.createdAt || 0)));
    return list;
  }

  static getTutorialPaymentById(id) {
    if (!id) return null;
    const db = this.get();
    const list = Array.isArray(db.tutorialPayments) ? db.tutorialPayments : [];
    return list.find(p => p.id === id || p.receiptNo === id) || null;
  }

  static addTutorialPayment(data) {
    const db = this.get();
    if (!Array.isArray(db.tutorialPayments)) db.tutorialPayments = [];

    const num = db.tutorialPayments.length + 1;
    const pad = String(num).padStart(4, "0");
    const id = "PAY-TUT-" + Date.now().toString().slice(-4) + "-" + pad;
    const receiptNo = "TUT-" + new Date().getFullYear() + "-" + pad;

    const amount = Number(data.amount) || 0;
    const payment = {
      id,
      receiptNo: data.receiptNo || receiptNo,
      studentId: data.studentId,
      studentName: String(data.studentName || "").trim(),
      tutorialClass: data.tutorialClass || "SS 3",
      className: data.tutorialClass === "SS 3" ? "SS 3 (WAEC Exam)" : "JSS 3 (BECE Exam)",
      category: data.category || "monthly_tuition",
      categoryName: String(data.categoryName || "Monthly Tutorial Fee").trim(),
      month: data.month || (data.category === "monthly_tuition" ? "october" : null),
      monthLabel: data.monthLabel || null,
      monthsCovered: Array.isArray(data.monthsCovered) && data.monthsCovered.length > 0 ? data.monthsCovered : (data.month ? [data.month] : []),
      amount: amount,
      paymentMethod: data.paymentMethod || "Bank Transfer",
      reference: String(data.reference || "").trim(),
      date: data.date || new Date().toISOString().slice(0, 10),
      recordedBy: data.recordedBy || sessionStorage.getItem("tendercare_admin_username") || "Super Admin",
      notes: String(data.notes || "").trim(),
      createdAt: Date.now()
    };

    db.tutorialPayments.unshift(payment);

    const log = this._buildLog("RECORD_TUTORIAL_PAYMENT", `Recorded tutorial payment of ₦${payment.amount.toLocaleString()} for ${payment.studentName} (${payment.categoryName})`);
    if (!Array.isArray(db.auditLogs)) db.auditLogs = [];
    db.auditLogs.unshift(log);

    this.save(db);

    if (window.TenderCareFirebase && window.TenderCareFirebase.saveLog) {
      window.TenderCareFirebase.saveLog(log);
    }
    return payment;
  }

  static deleteTutorialPayment(id) {
    const db = this.get();
    if (!Array.isArray(db.tutorialPayments)) return false;

    const payment = db.tutorialPayments.find(p => p.id === id);
    if (!payment) return false;

    db.tutorialPayments = db.tutorialPayments.filter(p => p.id !== id);

    const log = this._buildLog("DELETE_TUTORIAL_PAYMENT", `Deleted tutorial payment ${payment.receiptNo} of ₦${payment.amount} for ${payment.studentName}`);
    if (!Array.isArray(db.auditLogs)) db.auditLogs = [];
    db.auditLogs.unshift(log);

    this.save(db);
    return true;
  }

  // ── Tutorial Student Balance & Monthly Status ────────────────────────────
  static getTutorialStudentBalance(studentId) {
    const student = typeof studentId === "object" ? studentId : this.getTutorialStudentById(studentId);
    if (!student) return null;

    const payments = this.getTutorialPayments({ studentId: student.id });
    const allMonths = TUTORIAL_MONTHS;

    // Start month resolution (started in October 2026)
    const startMonthObj = allMonths.find(m => m.id === student.startMonth) || allMonths[0];
    const startIndex = allMonths.findIndex(m => m.id === startMonthObj.id);

    // Current month determination (current date or October 2026 at least)
    const now = new Date();
    const curYear = now.getFullYear();
    const curMonthIndex = now.getMonth();

    // Determine how many months have elapsed from start month up to now
    let activeUpToIndex = startIndex;
    for (let i = startIndex; i < allMonths.length; i++) {
      const m = allMonths[i];
      if (curYear > m.year || (curYear === m.year && curMonthIndex >= m.monthIndex)) {
        activeUpToIndex = i;
      }
    }
    // At least ensure October is billed
    if (activeUpToIndex < startIndex) activeUpToIndex = startIndex;

    const monthsExpected = allMonths.slice(startIndex, activeUpToIndex + 1);

    // Track paid months
    const paidMonthIds = new Set();
    let monthlyTuitionPaid = 0;
    let examFeesPaid = 0;
    let optionalFeesPaid = 0;

    payments.forEach(p => {
      const amt = Number(p.amount) || 0;
      if (p.category === "monthly_tuition") {
        monthlyTuitionPaid += amt;
        if (p.month) paidMonthIds.add(p.month);
        if (Array.isArray(p.monthsCovered)) {
          p.monthsCovered.forEach(m => paidMonthIds.add(m));
        }
      } else if (p.category === "exam_fee" || (p.categoryName && p.categoryName.toLowerCase().includes("exam"))) {
        examFeesPaid += amt;
      } else {
        optionalFeesPaid += amt;
      }
    });

    const monthlyFee = Number(student.monthlyFee) || (student.tutorialClass === "SS 3" ? 15000 : 10000);
    const totalMonthlyBilled = monthsExpected.length * monthlyFee;
    const monthsPaidList = monthsExpected.filter(m => paidMonthIds.has(m.id));
    const monthsUnpaidList = monthsExpected.filter(m => !paidMonthIds.has(m.id));

    const totalMonthlyDue = Math.max(0, totalMonthlyBilled - monthlyTuitionPaid);
    const totalPaid = monthlyTuitionPaid + examFeesPaid + optionalFeesPaid;

    return {
      student,
      monthlyFee,
      monthsExpected,
      monthsPaid: monthsPaidList,
      monthsUnpaid: monthsUnpaidList,
      paidMonthIds: Array.from(paidMonthIds),
      totalMonthlyBilled,
      totalMonthlyPaid: monthlyTuitionPaid,
      totalMonthlyDue,
      examFeesPaid,
      optionalFeesPaid,
      totalPaid,
      totalOutstanding: totalMonthlyDue,
      isFullyPaid: monthsUnpaidList.length === 0,
      paymentsCount: payments.length
    };
  }

  // ── Tutorial & Stakeholders Summary Metric Computations ───────────────────
  static getTutorialSummary(filter = {}) {
    const allStudents = this.getTutorialStudents();
    const payments = this.getTutorialPayments(filter);

    let totalStakeholdersRevenue = 0;
    let monthlyTuitionRevenue = 0;
    let examFeesRevenue = 0;
    let optionalFeesRevenue = 0;

    let jss3Revenue = 0;
    let ss3Revenue = 0;

    const byMonthRevenue = {};
    TUTORIAL_MONTHS.forEach(m => { byMonthRevenue[m.id] = 0; });

    payments.forEach(p => {
      const amt = Number(p.amount) || 0;
      totalStakeholdersRevenue += amt;

      if (p.tutorialClass === "JSS 3") jss3Revenue += amt;
      else ss3Revenue += amt;

      if (p.category === "monthly_tuition") {
        monthlyTuitionRevenue += amt;
        if (p.month && byMonthRevenue[p.month] !== undefined) {
          byMonthRevenue[p.month] += amt;
        }
      } else if (p.category === "exam_fee" || (p.categoryName && p.categoryName.toLowerCase().includes("exam"))) {
        examFeesRevenue += amt;
      } else {
        optionalFeesRevenue += amt;
      }
    });

    // Compute total unpaid dues across active learners
    let totalUnpaidMonthlyDues = 0;
    let fullyPaidStudentsCount = 0;
    let owingStudentsCount = 0;

    allStudents.forEach(s => {
      const bal = this.getTutorialStudentBalance(s.id);
      if (bal) {
        totalUnpaidMonthlyDues += bal.totalMonthlyDue;
        if (bal.totalMonthlyDue === 0) fullyPaidStudentsCount++;
        else owingStudentsCount++;
      }
    });

    return {
      totalStakeholdersRevenue: Math.round(totalStakeholdersRevenue * 100) / 100,
      monthlyTuitionRevenue: Math.round(monthlyTuitionRevenue * 100) / 100,
      examFeesRevenue: Math.round(examFeesRevenue * 100) / 100,
      optionalFeesRevenue: Math.round(optionalFeesRevenue * 100) / 100,
      jss3Revenue: Math.round(jss3Revenue * 100) / 100,
      ss3Revenue: Math.round(ss3Revenue * 100) / 100,
      byMonthRevenue,
      totalStudents: allStudents.length,
      jss3Count: allStudents.filter(s => s.tutorialClass === "JSS 3").length,
      ss3Count: allStudents.filter(s => s.tutorialClass === "SS 3").length,
      totalUnpaidMonthlyDues: Math.round(totalUnpaidMonthlyDues * 100) / 100,
      fullyPaidStudentsCount,
      owingStudentsCount,
      paymentsCount: payments.length
    };
  }

  // ── Internal Helper ──────────────────────────────────────────────────────
  static _buildLog(action, details) {
    return {
      id: "LOG-" + Date.now() + "-" + Math.floor(Math.random() * 10000),
      timestamp: Date.now(),
      date: new Date().toLocaleString("en-GB"),
      action,
      user: sessionStorage.getItem("tendercare_admin_username") || "Super Admin",
      details
    };
  }
}

// ─── Day Care / Creche 2026/2027 Monthly Billing Cycles ───────────────────
// Resumption: 14 September 2026. Cycles run from 14th of month to 13th of next month.
const DAYCARE_BILLING_CYCLES = [
  { id: "Month 1", label: "Month 1 (14 Sep – 13 Oct 2026)", shortLabel: "Month 1 (14 Sep – 13 Oct)", term: "1st Term", startDate: "2026-09-14", endDate: "2026-10-13" },
  { id: "Month 2", label: "Month 2 (14 Oct – 13 Nov 2026)", shortLabel: "Month 2 (14 Oct – 13 Nov)", term: "1st Term", startDate: "2026-10-14", endDate: "2026-11-13" },
  { id: "Month 3", label: "Month 3 (14 Nov – 13 Dec 2026)", shortLabel: "Month 3 (14 Nov – 13 Dec)", term: "1st Term", startDate: "2026-11-14", endDate: "2026-12-13" },
  { id: "Month 4", label: "Month 4 (14 Dec – 13 Jan 2027)", shortLabel: "Month 4 (14 Dec – 13 Jan)", term: "1st Term", startDate: "2026-12-14", endDate: "2027-01-13" },
  { id: "Month 5", label: "Month 5 (14 Jan – 13 Feb 2027)", shortLabel: "Month 5 (14 Jan – 13 Feb)", term: "2nd Term", startDate: "2027-01-14", endDate: "2027-02-13" },
  { id: "Month 6", label: "Month 6 (14 Feb – 13 Mar 2027)", shortLabel: "Month 6 (14 Feb – 13 Mar)", term: "2nd Term", startDate: "2027-02-14", endDate: "2027-03-13" },
  { id: "Month 7", label: "Month 7 (14 Mar – 13 Apr 2027)", shortLabel: "Month 7 (14 Mar – 13 Apr)", term: "2nd Term", startDate: "2027-03-14", endDate: "2027-04-13" },
  { id: "Month 8", label: "Month 8 (14 Apr – 13 May 2027)", shortLabel: "Month 8 (14 Apr – 13 May)", term: "3rd Term", startDate: "2027-04-14", endDate: "2027-05-13" },
  { id: "Month 9", label: "Month 9 (14 May – 13 Jun 2027)", shortLabel: "Month 9 (14 May – 13 Jun)", term: "3rd Term", startDate: "2027-05-14", endDate: "2027-06-13" },
  { id: "Month 10", label: "Month 10 (14 Jun – 13 Jul 2027)", shortLabel: "Month 10 (14 Jun – 13 Jul)", term: "3rd Term", startDate: "2027-06-14", endDate: "2027-07-13" },
  { id: "Month 11", label: "Month 11 (14 Jul – 13 Aug 2027)", shortLabel: "Month 11 (14 Jul – 13 Aug)", term: "Summer / Holiday", startDate: "2027-07-14", endDate: "2027-08-13" },
  { id: "Month 12", label: "Month 12 (14 Aug – 13 Sep 2027)", shortLabel: "Month 12 (14 Aug – 13 Sep)", term: "Summer / Holiday", startDate: "2027-08-14", endDate: "2027-09-13" }
];

// Global exposure
window.TenderCareDB = TenderCareDB;
window.SCHOOL_SECTIONS = SCHOOL_SECTIONS;
window.ALL_CLASSES = ALL_CLASSES;
window.getSectionByClass = getSectionByClass;
window.DAYCARE_BILLING_CYCLES = DAYCARE_BILLING_CYCLES;
window.TUTORIAL_CLASSES = TUTORIAL_CLASSES;
window.TUTORIAL_MONTHS = TUTORIAL_MONTHS;
window.TUTORIAL_FEE_CATEGORIES = TUTORIAL_FEE_CATEGORIES;

// Boot
TenderCareDB.init();
