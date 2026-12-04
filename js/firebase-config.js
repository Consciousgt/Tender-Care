/**
 * Tender Care Schools - Firebase Config v5
 * Real-Time Cloud Synchronization, Multi-Tab Persistent Cache & Spark Free-Tier Quota Shield
 */
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.0.0/firebase-app.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/13.0.0/firebase-analytics.js";
import {
  initializeFirestore,
  getFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  doc,
  getDoc,
  getDocFromServer,
  setDoc,
  deleteDoc,
  collection,
  getDocs,
  onSnapshot,
  writeBatch
} from "https://www.gstatic.com/firebasejs/13.0.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyDdEyr_cEylBvcA4y_rhdDNM5RMicKM2uo",
  authDomain: "tendercare-8a3e4.firebaseapp.com",
  projectId: "tendercare-8a3e4",
  storageBucket: "tendercare-8a3e4.firebasestorage.app",
  messagingSenderId: "626877740087",
  appId: "1:626877740087:web:e611d68a7c1926ae3dbbb2",
  measurementId: "G-1H429GHHHN"
};

const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
  !firebaseConfig.apiKey.startsWith("YOUR_") &&
  firebaseConfig.projectId &&
  !firebaseConfig.projectId.startsWith("YOUR_")
);

let app = null;
let analytics = null;
let db = null;

if (isFirebaseConfigured) {
  app = initializeApp(firebaseConfig);
  analytics = getAnalytics(app);

  // ── Multi-Tab Persistent IndexedDB Cache (Quota Shield) ───────────────────
  try {
    db = initializeFirestore(app, {
      localCache: persistentLocalCache({
        tabManager: persistentMultipleTabManager()
      })
    });
    console.log("[TenderCare Firebase] Persistent multi-tab IndexedDB cache active ✓");
  } catch (e) {
    console.warn("[TenderCare Firebase] Local cache init note, falling back to standard getFirestore:", e.message);
    db = getFirestore(app);
  }
} else {
  console.log("[TenderCare Firebase] Placeholder config active — running in Local Mode. Add your Firebase credentials in js/firebase-config.js to enable Cloud Sync.");
}

// ─── Window Bridge ─────────────────────────────────────────────────────────
window.TenderCareFirebase = {
  isConfigured: isFirebaseConfigured,
  ready: false,
  _syncing: false,
  _realtimeActive: false,
  _refreshTimer: null,
  _sessionReadsEstimate: 0,
  _lastSyncAt: null,

  _scheduleRefresh(cb) {
    if (this._refreshTimer) clearTimeout(this._refreshTimer);
    this._refreshTimer = setTimeout(() => {
      this._refreshTimer = null;
      if (typeof cb === "function") cb();
    }, 250);
  },

  _sanitize(obj) {
    if (!obj || typeof obj !== "object") return obj;
    const clean = {};
    for (const [k, v] of Object.entries(obj)) {
      if (v === undefined || v === null) {
        continue;
      } else if (Array.isArray(v)) {
        clean[k] = v.map(item => (item && typeof item === "object") ? this._sanitize(item) : (item === undefined || item === null ? "" : item));
      } else if (typeof v === "object" && !(v instanceof Date)) {
        clean[k] = this._sanitize(v);
      } else {
        clean[k] = v;
      }
    }
    return clean;
  },

  _setSyncStatus(status, text) {
    const badge = document.getElementById("cloud-sync-badge");
    const textEl = document.getElementById("cloud-sync-text");
    const iconEl = badge ? badge.querySelector("i") : null;
    if (!badge || !textEl) return;
    if (status === "synced") {
      badge.style.background = "#f0fdf4";
      badge.style.borderColor = "#bbf7d0";
      badge.style.color = "#166534";
      if (iconEl) iconEl.className = "fas fa-cloud text-emerald-500";
      textEl.textContent = text || "Cloud Synced";
    } else if (status === "syncing") {
      badge.style.background = "#f0fdfa";
      badge.style.borderColor = "#99f6e4";
      badge.style.color = "#0f766e";
      if (iconEl) iconEl.className = "fas fa-sync fa-spin";
      textEl.textContent = text || "Syncing...";
    } else if (status === "offline") {
      badge.style.background = "#fffbeb";
      badge.style.borderColor = "#fde68a";
      badge.style.color = "#92400e";
      if (iconEl) iconEl.className = "fas fa-cloud-rain";
      textEl.textContent = text || "Offline";
    } else if (status === "local") {
      badge.style.background = "#f0fdfa";
      badge.style.borderColor = "#99f6e4";
      badge.style.color = "#0f766e";
      if (iconEl) iconEl.className = "fas fa-database";
      textEl.textContent = text || "Local Mode";
    } else {
      badge.style.background = "#fef2f2";
      badge.style.borderColor = "#fecaca";
      badge.style.color = "#991b1b";
      if (iconEl) iconEl.className = "fas fa-exclamation-triangle text-red-500";
      textEl.textContent = text || "Sync Alert";
    }
  },

  // ── Permanent Cloud Tombstone Logger ─────────────────────────────────────
  async recordCloudDeletion(col, id) {
    if (!isFirebaseConfigured || !db) { this._setSyncStatus("local", "Local Mode"); return; }
    if (!col || !id) return;
    const tombstoneId = `${col}_${id}`;
    const localDb = window.TenderCareDB ? window.TenderCareDB.get() : {};
    if (!localDb._tombstones) localDb._tombstones = {};
    localDb._tombstones[id] = Date.now();
    localDb._tombstones[tombstoneId] = Date.now();
    try {
      await setDoc(doc(db, "deletedRecords", tombstoneId), {
        id: tombstoneId,
        col: col,
        targetId: id,
        deletedAt: Date.now()
      }, { merge: true });
      console.log(`[Firebase] Permanent tombstone logged: deletedRecords/${tombstoneId}`);
    } catch (e) {
      console.warn(`[Firebase] Tombstone write note (${col}/${id}):`, e.message);
    }
  },

  // ── Flush Pending Offline Writes (Zero-Read Spark Quota Protection) ───────
  async _flushPendingOfflineChanges() {
    if (!isFirebaseConfigured || !db) { this._setSyncStatus("local", "Local Mode"); return; }
    const localDb = window.TenderCareDB ? window.TenderCareDB.get() : {};
    let changed = false;

    // 1. Process pending offline deletes
    if (Array.isArray(localDb._pendingDeletes) && localDb._pendingDeletes.length > 0) {
      const remaining = [];
      for (const item of localDb._pendingDeletes) {
        try {
          if (item && item.col && item.id) {
            await deleteDoc(doc(db, item.col, item.id));
            await this.recordCloudDeletion(item.col, item.id);
            if (!localDb._tombstones) localDb._tombstones = {};
            localDb._tombstones[item.id] = Date.now();
            changed = true;
          }
        } catch (e) {
          console.warn(`[Firebase] Pending delete note for ${item.col}/${item.id}:`, e.message);
          remaining.push(item);
        }
      }
      localDb._pendingDeletes = remaining;
    }

    // 1b. Flush any pending schoolSettings / password update queued offline
    try {
      const pendingCfg = localStorage.getItem("tendercare_pending_config_sync");
      if (pendingCfg) {
        const parsedCfg = window.TenderCareCrypto
          ? window.TenderCareCrypto.getSecureStorage(localStorage, "tendercare_pending_config_sync")
          : JSON.parse(pendingCfg);
        if (parsedCfg && typeof parsedCfg === "object") {
          const res = await this.saveSchoolConfig(parsedCfg);
          if (res && res.ok) {
            localStorage.removeItem("tendercare_pending_config_sync");
            console.log("[TenderCare Firebase] Flushed offline schoolSettings/password update to Cloud.");
          }
        }
      }
    } catch (_) {}

    // 2. Process pending offline uploads across all collections
    const collections = ["students", "payments", "expenses", "stocks", "stockSales", "stockRestocks", "staff", "salaries"];
    for (const colName of collections) {
      const list = Array.isArray(localDb[colName]) ? localDb[colName] : [];
      for (const item of list) {
        if (item && item._pendingUpload === true) {
          try {
            const clean = this._sanitize(item);
            delete clean._pendingUpload;
            await setDoc(doc(db, colName, item.id), clean, { merge: true });
            delete item._pendingUpload;
            changed = true;
            console.log(`[TenderCare Firebase] Flushed offline item to Cloud: ${colName}/${item.id}`);
          } catch (err) {
            console.warn(`[TenderCare Firebase] Pending upload failed for ${colName}/${item.id}:`, err.message);
          }
        }
      }
    }

    if (changed && window.TenderCareDB) {
      window.TenderCareDB.save(localDb);
    }
  },

  // ── Two-Way Cloud Synchronization with Free-Tier Protection ───────────────
  async syncWithCloud(force = false) {
    if (!isFirebaseConfigured || !db) { this._setSyncStatus("local", "Local Mode"); return; }
    if (this._syncing) return;
    const now = Date.now();
    const lastSync = Number(localStorage.getItem("tendercare_last_cloud_sync") || 0);

    // Free Spark Plan Quota Shield:
    // Automatic/background sync NEVER executes full-collection getDocs() scans
    // (onSnapshot + IndexedDB persistentLocalCache already syncs deltas with minimal reads).
    // Full collection reconciliation only runs on explicit manual sync (force === true).
    if (!force) {
      this._syncing = true;
      try {
        await this._flushPendingOfflineChanges();
        this._lastSyncAt = now;
        this._setSyncStatus("synced", "Cloud Synced");
      } catch (err) {
        console.warn("[TenderCare Firebase] Offline flush note:", err.message);
      } finally {
        this._syncing = false;
      }
      return;
    }

    // Rate-limit forced manual full scans to at most once every 60 seconds to protect Spark 50k/day quota
    if (force && lastSync && (now - lastSync < 60 * 1000)) {
      console.log("[TenderCare Firebase] Quota shield: Manual sync throttled (< 60s since last scan).");
      return;
    }

    this._syncing = true;
    this._setSyncStatus("syncing", "Syncing Cloud...");

    try {
      const collections = ["students", "payments", "expenses", "stocks", "stockSales", "stockRestocks", "staff", "salaries"];
      const localDb = window.TenderCareDB ? window.TenderCareDB.get() : {};
      let changed = false;

      if (!localDb._tombstones) localDb._tombstones = {};

      // 1. Process explicit user-initiated pending deletes (from offline actions)
      await this._flushPendingOfflineChanges();

      // 2. Fetch all Tombstones from Cloud (ensures deletions on other devices are respected)
      const tombstoneSet = new Set(Object.keys(localDb._tombstones || {}));
      try {
        const delSnap = await getDocs(collection(db, "deletedRecords"));
        if (!delSnap.empty) {
          for (const docSnap of delSnap.docs) {
            const d = docSnap.data();
            if (d && d.targetId) {
              tombstoneSet.add(d.targetId);
              tombstoneSet.add(`${d.col || ''}_${d.targetId}`);
              localDb._tombstones[d.targetId] = d.deletedAt || Date.now();
            }
            tombstoneSet.add(docSnap.id);
          }
        }
      } catch (delErr) {
        console.warn("[TenderCare Firebase] Notice reading deletedRecords:", delErr.message);
      }

      // 3. Two-Way Collection Reconciliation (Only on forced full scan)
      for (const colName of collections) {
        try {
          const snap = await getDocs(collection(db, colName));
          const cloudDocsMap = new Map();

          if (!snap.empty) {
            for (const docSnap of snap.docs) {
              // Ignore any document that has already been registered as deleted
              if (tombstoneSet.has(docSnap.id) || tombstoneSet.has(`${colName}_${docSnap.id}`)) {
                try { await deleteDoc(doc(db, colName, docSnap.id)); } catch (_) {}
                continue;
              }
              cloudDocsMap.set(docSnap.id, { id: docSnap.id, ...docSnap.data() });
            }
          }

          if (!localDb[colName]) localDb[colName] = [];
          const currentLocal = Array.isArray(localDb[colName]) ? localDb[colName] : [];
          const reconciledLocal = [];
          const seenIds = new Set();

          // A. Process existing local records:
          for (const item of currentLocal) {
            if (!item || !item.id || seenIds.has(item.id)) continue;

            if (tombstoneSet.has(item.id) || tombstoneSet.has(`${colName}_${item.id}`)) {
              changed = true;
              continue;
            }

            seenIds.add(item.id);

            if (cloudDocsMap.has(item.id)) {
              const cloudData = cloudDocsMap.get(item.id);
              if (colName === "payments" && window.TenderCareDB?.getPaymentBreakdown) {
                const b = window.TenderCareDB.getPaymentBreakdown(cloudData);
                cloudData.termFeePaid = b.termFeePaid;
                cloudData.arrearsDeducted = b.arrearsRecovered;
                cloudData.otherFeesPaid = b.otherFeesPaid;
              }
              reconciledLocal.push({ ...item, ...cloudData });
              cloudDocsMap.delete(item.id);
            } else {
              if (item._pendingUpload === true) {
                reconciledLocal.push(item);
                try {
                  const clean = this._sanitize(item);
                  delete clean._pendingUpload;
                  await setDoc(doc(db, colName, item.id), clean, { merge: true });
                  delete item._pendingUpload;
                  console.log(`[TenderCare Firebase] Pushed offline record to Cloud: ${colName}/${item.id}`);
                  changed = true;
                } catch (upErr) {
                  console.warn(`[TenderCare Firebase] Failed to push ${colName}/${item.id}:`, upErr.message);
                }
              } else {
                console.log(`[TenderCare Firebase] Purged remotely deleted record from local: ${colName}/${item.id}`);
                localDb._tombstones[item.id] = Date.now();
                changed = true;
              }
            }
          }

          // B. Add new Cloud records not yet in local storage:
          for (const [cId, cloudData] of cloudDocsMap.entries()) {
            if (seenIds.has(cId) || tombstoneSet.has(cId) || tombstoneSet.has(`${colName}_${cId}`)) continue;
            seenIds.add(cId);

            if (colName === "payments" && window.TenderCareDB?.getPaymentBreakdown) {
              const b = window.TenderCareDB.getPaymentBreakdown(cloudData);
              cloudData.termFeePaid = b.termFeePaid;
              cloudData.arrearsDeducted = b.arrearsRecovered;
              cloudData.otherFeesPaid = b.otherFeesPaid;
            }
            reconciledLocal.unshift(cloudData);
            changed = true;
          }

          localDb[colName] = reconciledLocal;
        } catch (colErr) {
          console.warn(`[TenderCare Firebase] Error syncing collection ${colName}:`, colErr.message);
        }
      }

      localDb._hasCloudSynced = true;

      // Safe deduplication and student balance rebalancing
      if (window.TenderCareDB) {
        if (window.TenderCareDB.cleanDuplicatePayments) {
          const dupRes = window.TenderCareDB.cleanDuplicatePayments(localDb);
          if (dupRes && dupRes.removedCount > 0) changed = true;
        }
        if (window.TenderCareDB.recalculateAllStudentBalances) {
          window.TenderCareDB.recalculateAllStudentBalances(localDb);
        }
      }

      if (changed && window.TenderCareDB) {
        window.TenderCareDB.save(localDb);
        if (window.TenderCareApp && window.TenderCareApp.refreshCurrentTab) {
          window.TenderCareApp.refreshCurrentTab();
        }
      }

      localStorage.setItem("tendercare_last_cloud_sync", String(Date.now()));
      this.ready = true;
      this._setSyncStatus("synced", "Cloud Synced");
      console.log("[TenderCare Firebase] Manual cloud reconciliation complete ✓");
    } catch (e) {
      console.warn("[TenderCare Firebase] Sync notice:", e.message);
      this._setSyncStatus("offline", "Offline Mode");
    } finally {
      this._syncing = false;
    }
  },

  async pullFromCloud() {
    return this.syncWithCloud(true);
  },

  // ── Students ────────────────────────────────────────────────────────────
  async saveStudent(student) {
    if (!isFirebaseConfigured || !db) { this._setSyncStatus("local", "Local Mode"); return; }
    try {
      if (!student || !student.id) return;
      const clean = this._sanitize(student);
      clean.updatedAt = new Date().toISOString();
      await setDoc(doc(db, "students", student.id), clean, { merge: true });
      this._setSyncStatus("synced", "Cloud Synced");
      console.log("[Firebase] Student synced to cloud:", student.id);
    } catch (e) {
      console.warn("[Firebase] saveStudent failed:", e.message);
      this._setSyncStatus("error", "Sync Pending");
    }
  },

  async deleteStudent(id) {
    if (!isFirebaseConfigured || !db) { this._setSyncStatus("local", "Local Mode"); return; }
    try {
      await deleteDoc(doc(db, "students", id));
      await this.recordCloudDeletion("students", id);
      console.log("[Firebase] Student permanently deleted from cloud:", id);
    } catch (e) {
      console.warn("[Firebase] deleteStudent failed/offline:", e.message);
      const localDb = window.TenderCareDB ? window.TenderCareDB.get() : {};
      if (!localDb._pendingDeletes) localDb._pendingDeletes = [];
      localDb._pendingDeletes.push({ col: "students", id });
      if (window.TenderCareDB) window.TenderCareDB.save(localDb);
    }
  },

  // ── Payments ────────────────────────────────────────────────────────────
  async savePayment(payment) {
    if (!isFirebaseConfigured || !db) { this._setSyncStatus("local", "Local Mode"); return; }
    try {
      if (!payment || !payment.id) return;
      const clean = this._sanitize(payment);
      await setDoc(doc(db, "payments", payment.id), clean, { merge: true });
      this._setSyncStatus("synced", "Cloud Synced");
      console.log("[Firebase] Payment synced to cloud:", payment.id);
    } catch (e) {
      console.warn("[Firebase] savePayment failed:", e.message);
      this._setSyncStatus("error", "Sync Pending");
    }
  },

  async deletePayment(id) {
    if (!isFirebaseConfigured || !db) { this._setSyncStatus("local", "Local Mode"); return; }
    try {
      await deleteDoc(doc(db, "payments", id));
      await this.recordCloudDeletion("payments", id);
      console.log("[Firebase] Payment permanently deleted from cloud:", id);
    } catch (e) {
      console.warn("[Firebase] deletePayment failed/offline:", e.message);
      const localDb = window.TenderCareDB ? window.TenderCareDB.get() : {};
      if (!localDb._pendingDeletes) localDb._pendingDeletes = [];
      localDb._pendingDeletes.push({ col: "payments", id });
      if (window.TenderCareDB) window.TenderCareDB.save(localDb);
    }
  },

  // ── Expenses ────────────────────────────────────────────────────────────
  async saveExpenses(expensesList) {
    if (!isFirebaseConfigured || !db) { this._setSyncStatus("local", "Local Mode"); return; }
    if (!Array.isArray(expensesList) || !expensesList.length) return;
    try {
      const chunkSize = 400;
      for (let i = 0; i < expensesList.length; i += chunkSize) {
        const chunk = expensesList.slice(i, i + chunkSize);
        const batch = writeBatch(db);
        chunk.forEach(expense => {
          if (!expense || !expense.id) return;
          const clean = this._sanitize(expense);
          batch.set(doc(db, "expenses", expense.id), clean, { merge: true });
        });
        await batch.commit();
      }
      this._setSyncStatus("synced", "Cloud Synced");
      console.log(`[Firebase] Synced ${expensesList.length} expenses to cloud ✓`);
    } catch (e) {
      console.warn("[Firebase] Batch saveExpenses failed, falling back to individual:", e.message);
      for (const expense of expensesList) {
        await this.saveExpense(expense);
      }
    }
  },

  async saveExpense(expense) {
    if (!isFirebaseConfigured || !db) { this._setSyncStatus("local", "Local Mode"); return; }
    try {
      if (!expense || !expense.id) return;
      const clean = this._sanitize(expense);
      await setDoc(doc(db, "expenses", expense.id), clean, { merge: true });
      this._setSyncStatus("synced", "Cloud Synced");
    } catch (e) {
      console.warn("[Firebase] saveExpense failed:", e.message);
    }
  },

  async deleteExpense(id) {
    if (!isFirebaseConfigured || !db) { this._setSyncStatus("local", "Local Mode"); return; }
    try {
      await deleteDoc(doc(db, "expenses", id));
      await this.recordCloudDeletion("expenses", id);
      console.log("[Firebase] Expense permanently deleted from cloud:", id);
    } catch (e) {
      console.warn("[Firebase] deleteExpense failed/offline:", e.message);
      const localDb = window.TenderCareDB ? window.TenderCareDB.get() : {};
      if (!localDb._pendingDeletes) localDb._pendingDeletes = [];
      localDb._pendingDeletes.push({ col: "expenses", id });
      if (window.TenderCareDB) window.TenderCareDB.save(localDb);
    }
  },

  // ── Staff & Salary ────────────────────────────────────────────────────────
  async saveStaff(staff) {
    if (!isFirebaseConfigured || !db) { this._setSyncStatus("local", "Local Mode"); return; }
    try {
      if (!staff || !staff.id) return;
      const clean = this._sanitize(staff);
      await setDoc(doc(db, "staff", staff.id), clean, { merge: true });
      this._setSyncStatus("synced", "Cloud Synced");
    } catch (e) {
      console.warn("[Firebase] saveStaff failed:", e.message);
    }
  },

  async deleteStaff(id) {
    if (!isFirebaseConfigured || !db) { this._setSyncStatus("local", "Local Mode"); return; }
    try {
      await deleteDoc(doc(db, "staff", id));
      await this.recordCloudDeletion("staff", id);
      console.log("[Firebase] Staff permanently deleted from cloud:", id);
    } catch (e) {
      console.warn("[Firebase] deleteStaff failed/offline:", e.message);
      const localDb = window.TenderCareDB ? window.TenderCareDB.get() : {};
      if (!localDb._pendingDeletes) localDb._pendingDeletes = [];
      localDb._pendingDeletes.push({ col: "staff", id });
      if (window.TenderCareDB) window.TenderCareDB.save(localDb);
    }
  },

  async saveSalary(salary) {
    if (!isFirebaseConfigured || !db) { this._setSyncStatus("local", "Local Mode"); return; }
    try {
      if (!salary || !salary.id) return;
      const clean = this._sanitize(salary);
      await setDoc(doc(db, "salaries", salary.id), clean, { merge: true });
      this._setSyncStatus("synced", "Cloud Synced");
    } catch (e) {
      console.warn("[Firebase] saveSalary failed:", e.message);
    }
  },

  async deleteSalary(id) {
    if (!isFirebaseConfigured || !db) { this._setSyncStatus("local", "Local Mode"); return; }
    try {
      await deleteDoc(doc(db, "salaries", id));
      await this.recordCloudDeletion("salaries", id);
      console.log("[Firebase] Salary permanently deleted from cloud:", id);
    } catch (e) {
      console.warn("[Firebase] deleteSalary failed/offline:", e.message);
      const localDb = window.TenderCareDB ? window.TenderCareDB.get() : {};
      if (!localDb._pendingDeletes) localDb._pendingDeletes = [];
      localDb._pendingDeletes.push({ col: "salaries", id });
      if (window.TenderCareDB) window.TenderCareDB.save(localDb);
    }
  },
  async saveStaffLoan(loan) {
    if (!isFirebaseConfigured || !db) { this._setSyncStatus("local", "Local Mode"); return; }
    try {
      if (!loan || !loan.id) return;
      const clean = this._sanitize(loan);
      await setDoc(doc(db, "staffLoans", loan.id), clean, { merge: true });
      this._setSyncStatus("synced", "Cloud Synced");
    } catch (e) {
      console.warn("[Firebase] saveStaffLoan failed:", e.message);
    }
  },

  async deleteStaffLoan(id) {
    if (!isFirebaseConfigured || !db) { this._setSyncStatus("local", "Local Mode"); return; }
    try {
      await deleteDoc(doc(db, "staffLoans", id));
      await this.recordCloudDeletion("staffLoans", id);
      console.log("[Firebase] Staff loan permanently deleted from cloud:", id);
    } catch (e) {
      console.warn("[Firebase] deleteStaffLoan failed/offline:", e.message);
      const localDb = window.TenderCareDB ? window.TenderCareDB.get() : {};
      if (!localDb._pendingDeletes) localDb._pendingDeletes = [];
      localDb._pendingDeletes.push({ col: "staffLoans", id });
      if (window.TenderCareDB) window.TenderCareDB.save(localDb);
    }
  },

  // ── Inventory & Stocks ──────────────────────────────────────────────────
  async saveStockItem(item) {
    if (!isFirebaseConfigured || !db) { this._setSyncStatus("local", "Local Mode"); return; }
    try {
      if (!item || !item.id) return;
      const clean = this._sanitize(item);
      await setDoc(doc(db, "stocks", item.id), clean, { merge: true });
      this._setSyncStatus("synced", "Cloud Synced");
    } catch (e) {
      console.warn("[Firebase] saveStockItem failed:", e.message);
    }
  },

  async saveStockSale(sale) {
    if (!isFirebaseConfigured || !db) { this._setSyncStatus("local", "Local Mode"); return; }
    try {
      if (!sale || !sale.id) return;
      const clean = this._sanitize(sale);
      await setDoc(doc(db, "stockSales", sale.id), clean, { merge: true });
      this._setSyncStatus("synced", "Cloud Synced");
    } catch (e) {
      console.warn("[Firebase] saveStockSale failed:", e.message);
    }
  },

  async saveStockRestock(restock) {
    if (!isFirebaseConfigured || !db) { this._setSyncStatus("local", "Local Mode"); return; }
    try {
      if (!restock || !restock.id) return;
      const clean = this._sanitize(restock);
      await setDoc(doc(db, "stockRestocks", restock.id), clean, { merge: true });
      this._setSyncStatus("synced", "Cloud Synced");
    } catch (e) {
      console.warn("[Firebase] saveStockRestock failed:", e.message);
    }
  },

  async deleteStockItem(id) {
    if (!isFirebaseConfigured || !db) { this._setSyncStatus("local", "Local Mode"); return; }
    try {
      await deleteDoc(doc(db, "stocks", id));
      await this.recordCloudDeletion("stocks", id);
    } catch (e) {
      console.warn("[Firebase] deleteStockItem failed:", e.message);
    }
  },

  // ── Institutional School Settings ───────────────────────────────────────
  _sanitizeSchoolConfigPayload(config) {
    const allowedTopKeys = [
      "schoolName", "schoolShortName", "acronym", "motto", "address",
      "email", "contactEmail", "websiteUrl", "phone", "adminContact",
      "currentSession", "currentTerm", "currency", "currencySymbol",
      "bankName", "bankAccountNumber", "bankAccountName", "tinNumber",
      "bankDetails", "adminCredentials"
    ];
    const clean = {};
    for (const k of allowedTopKeys) {
      if (config[k] !== undefined && config[k] !== null) {
        clean[k] = config[k];
      }
    }
    if (!clean.schoolName || !String(clean.schoolName).trim()) clean.schoolName = "TENDER CARE SCHOOLS";
    if (!clean.currentSession || !String(clean.currentSession).trim()) clean.currentSession = "2026/2027";
    if (!clean.currentTerm || !String(clean.currentTerm).trim()) clean.currentTerm = "1st Term";

    if (clean.bankDetails && typeof clean.bankDetails === "object") {
      const b = {};
      for (const bk of ["bankName", "name", "accountName", "accountNumber", "tinNumber"]) {
        if (clean.bankDetails[bk] !== undefined && clean.bankDetails[bk] !== null) {
          b[bk] = String(clean.bankDetails[bk]);
        }
      }
      clean.bankDetails = b;
    }

    if (Array.isArray(clean.adminCredentials)) {
      clean.adminCredentials = clean.adminCredentials
        .slice(0, 10)
        .filter(acc => acc && typeof acc === "object" && acc.username && acc.salt && acc.passwordHash)
        .map(acc => ({
          username: String(acc.username).trim(),
          salt: String(acc.salt),
          passwordHash: String(acc.passwordHash),
          ...(acc.role ? { role: String(acc.role) } : {}),
          ...(acc.name ? { name: String(acc.name) } : {})
        }));
    }

    clean.updatedAt = new Date().toISOString();
    return this._sanitize(clean);
  },

  _applyCloudSchoolConfig(cloudCfg) {
    if (!cloudCfg || typeof cloudCfg !== "object") return null;
    try {
      const pendingRaw = localStorage.getItem("tendercare_pending_config_sync");
      if (pendingRaw) return null; // Local pending password/settings update awaits upload
    } catch (_) {}

    try {
      const localDb = window.TenderCareDB ? window.TenderCareDB.get() : null;
      if (localDb) {
        localDb.config = Object.assign({}, localDb.config || {}, cloudCfg);
        window.TenderCareDB.save(localDb);
      }
      if (window.TenderCareCrypto) {
        window.TenderCareCrypto.setSecureStorage(localStorage, "TENDERCARE_SCHOOL_CONFIG", cloudCfg);
      } else {
        localStorage.setItem("TENDERCARE_SCHOOL_CONFIG", JSON.stringify(cloudCfg));
      }
      if (Array.isArray(cloudCfg.adminCredentials) && cloudCfg.adminCredentials.length > 0) {
        const safeCreds = cloudCfg.adminCredentials.map(acc => {
          if (!acc || typeof acc !== "object") return acc;
          const { password, ...rest } = acc;
          return rest;
        });
        if (window.TenderCareCrypto) {
          window.TenderCareCrypto.setSecureStorage(localStorage, "TENDERCARE_ADMIN_CREDS", safeCreds);
        } else {
          localStorage.setItem("TENDERCARE_ADMIN_CREDS", JSON.stringify(safeCreds));
        }
      }
      if (window.TenderCareApp && window.TenderCareApp.applyConfigToDom) {
        window.TenderCareApp.applyConfigToDom(cloudCfg);
      }
      return cloudCfg;
    } catch (err) {
      console.warn("[Firebase] Apply cloud schoolSettings note:", err.message);
      return null;
    }
  },

  async fetchSchoolConfig(timeoutMs = 3500) {
    if (!isFirebaseConfigured || !db) return null;
    const ref = doc(db, "schoolSettings", "institutionalConfig");
    try {
      const fetchPromise = (async () => {
        try {
          const snap = await getDocFromServer(ref);
          return snap.exists() ? snap.data() : null;
        } catch (_) {
          const cached = await getDoc(ref);
          return cached.exists() ? cached.data() : null;
        }
      })();
      const timeoutPromise = new Promise(resolve => setTimeout(() => resolve(null), timeoutMs));
      const cloudCfg = await Promise.race([fetchPromise, timeoutPromise]);
      if (cloudCfg) {
        return this._applyCloudSchoolConfig(cloudCfg);
      }
    } catch (e) {
      console.warn("[TenderCare Firebase] fetchSchoolConfig note:", e.message);
    }
    return null;
  },

  async saveSchoolConfig(config) {
    if (!config) return { ok: false, error: "No config provided" };
    const clean = this._sanitizeSchoolConfigPayload(config);
    if (!isFirebaseConfigured || !db) {
      this._setSyncStatus("local", "Local Mode");
      return { ok: false, localOnly: true, error: "Firebase not configured" };
    }
    try {
      await setDoc(doc(db, "schoolSettings", "institutionalConfig"), clean, { merge: true });
      try { localStorage.removeItem("tendercare_pending_config_sync"); } catch (_) {}
      this._setSyncStatus("synced", "Cloud Synced");
      console.log("[TenderCare Firebase] School configuration & credentials synced to cloud.");
      return { ok: true };
    } catch (e) {
      console.warn("[TenderCare Firebase] saveSchoolConfig failed:", e.message);
      try {
        if (window.TenderCareCrypto) {
          window.TenderCareCrypto.setSecureStorage(localStorage, "tendercare_pending_config_sync", clean);
        } else {
          localStorage.setItem("tendercare_pending_config_sync", JSON.stringify(clean));
        }
      } catch (_) {}
      return { ok: false, error: e.message };
    }
  },

  // ── Audit Logs (Local Storage Managed - Zero Quota Overhead) ────────────
  async saveLog(log) {
    // Audit logs are stored & pruned in TenderCareDB (localStorage).
    // Cloud writes to Firestore "auditLogs" are disabled to protect free tier quotas.
    return Promise.resolve();
  },

  // ── Realtime Multi-Device Listeners (Cached & Debounced) ─────────────────
  initRealtimeSync(callbacks = {}) {
    if (!isFirebaseConfigured || !db) { this._setSyncStatus("local", "Local Mode"); return; }
    if (this._realtimeActive) return;
    this._realtimeActive = true;

    // 0. Listen for Deleted Records (Tombstones) to purge deletions instantly everywhere
    onSnapshot(collection(db, "deletedRecords"), snap => {
      const localDb = window.TenderCareDB ? window.TenderCareDB.get() : null;
      if (!localDb) return;
      let changed = false;
      if (!localDb._tombstones) localDb._tombstones = {};

      snap.docChanges().forEach(change => {
        if (change.type === "added" || change.type === "modified") {
          const data = change.doc.data();
          const col = data?.col;
          const targetId = data?.targetId || change.doc.id;
          if (targetId) localDb._tombstones[targetId] = data?.deletedAt || Date.now();

          if (col && targetId && Array.isArray(localDb[col])) {
            const before = localDb[col].length;
            localDb[col] = localDb[col].filter(it => it && it.id !== targetId);
            if (localDb[col].length !== before) {
              changed = true;
              console.log(`[Realtime] Purged deleted item from local ${col}:`, targetId);
            }
          }
        }
      });

      if (changed && window.TenderCareDB) {
        if (window.TenderCareDB.cleanDuplicatePayments) window.TenderCareDB.cleanDuplicatePayments(localDb);
        if (window.TenderCareDB.recalculateAllStudentBalances) window.TenderCareDB.recalculateAllStudentBalances(localDb);
        window.TenderCareDB.save(localDb);
        this._scheduleRefresh(() => {
          if (window.TenderCareApp && window.TenderCareApp.refreshCurrentTab) {
            window.TenderCareApp.refreshCurrentTab();
          }
        });
      }
    }, e => console.warn("[Realtime] deletedRecords warning:", e.message));

    // 1. Listen for Students
    onSnapshot(collection(db, "students"), snap => {
      const localDb = window.TenderCareDB ? window.TenderCareDB.get() : null;
      if (!localDb) return;
      let changed = false;
      const tombstones = localDb._tombstones || {};

      snap.docChanges().forEach(change => {
        const data = { id: change.doc.id, ...change.doc.data() };
        if (tombstones[data.id]) return;

        if (change.type === "added" || change.type === "modified") {
          const idx = (localDb.students || []).findIndex(s => s.id === data.id);
          if (idx === -1) {
            if (!localDb.students) localDb.students = [];
            localDb.students.unshift(data);
            changed = true;
          } else {
            localDb.students[idx] = { ...localDb.students[idx], ...data };
            changed = true;
          }
        } else if (change.type === "removed") {
          localDb.students = (localDb.students || []).filter(s => s.id !== data.id);
          changed = true;
        }
      });

      if (changed && window.TenderCareDB) {
        window.TenderCareDB.save(localDb);
        this._scheduleRefresh(() => {
          if (callbacks.onStudentsChange) callbacks.onStudentsChange(localDb.students);
          if (callbacks.onPaymentsChange) callbacks.onPaymentsChange(localDb.payments);
        });
      }
      this._setSyncStatus("synced", "Cloud Synced");
    }, e => {
      console.warn("[Realtime] students sync warning:", e.message);
      this._setSyncStatus("offline", "Offline");
    });

    // 2. Listen for Payments
    onSnapshot(collection(db, "payments"), snap => {
      const localDb = window.TenderCareDB ? window.TenderCareDB.get() : null;
      if (!localDb) return;
      let changed = false;
      const tombstones = localDb._tombstones || {};

      snap.docChanges().forEach(change => {
        const data = { id: change.doc.id, ...change.doc.data() };
        if (tombstones[data.id]) return;

        if (change.type === "added" || change.type === "modified") {
          if (window.TenderCareDB && window.TenderCareDB.getPaymentBreakdown) {
            const b = window.TenderCareDB.getPaymentBreakdown(data);
            data.termFeePaid = b.termFeePaid;
            data.arrearsDeducted = b.arrearsRecovered;
            data.otherFeesPaid = b.otherFeesPaid;
          }
          const idx = (localDb.payments || []).findIndex(p => p.id === data.id);
          if (idx === -1) {
            if (!localDb.payments) localDb.payments = [];
            localDb.payments.unshift(data);
            changed = true;
          } else {
            localDb.payments[idx] = { ...localDb.payments[idx], ...data };
            changed = true;
          }
        } else if (change.type === "removed") {
          localDb.payments = (localDb.payments || []).filter(p => p.id !== data.id);
          changed = true;
        }
      });

      if (changed && window.TenderCareDB) {
        if (window.TenderCareDB.cleanDuplicatePayments) window.TenderCareDB.cleanDuplicatePayments(localDb);
        if (window.TenderCareDB.recalculateAllStudentBalances) window.TenderCareDB.recalculateAllStudentBalances(localDb);
        window.TenderCareDB.save(localDb);
        this._scheduleRefresh(() => {
          if (callbacks.onPaymentsChange) callbacks.onPaymentsChange(localDb.payments);
        });
      }
      this._setSyncStatus("synced", "Cloud Synced");
    }, e => console.warn("[Realtime] payments sync warning:", e.message));

    // 3. Listen for Stocks
    onSnapshot(collection(db, "stocks"), snap => {
      const localDb = window.TenderCareDB ? window.TenderCareDB.get() : null;
      if (!localDb) return;
      if (!localDb.stocks) localDb.stocks = [];
      let changed = false;
      const tombstones = localDb._tombstones || {};

      snap.docChanges().forEach(change => {
        const data = { id: change.doc.id, ...change.doc.data() };
        if (tombstones[data.id]) return;

        if (change.type === "added" || change.type === "modified") {
          const idx = localDb.stocks.findIndex(s => s.id === data.id);
          if (idx === -1) { localDb.stocks.unshift(data); changed = true; }
          else { localDb.stocks[idx] = { ...localDb.stocks[idx], ...data }; changed = true; }
        } else if (change.type === "removed") {
          localDb.stocks = localDb.stocks.filter(s => s.id !== data.id);
          changed = true;
        }
      });

      if (changed && window.TenderCareDB) {
        if (window.TenderCareDB.recalculateStockQuantities) window.TenderCareDB.recalculateStockQuantities(localDb);
        window.TenderCareDB.save(localDb);
        this._scheduleRefresh(() => {
          if (callbacks.onStocksChange) callbacks.onStocksChange(localDb.stocks);
        });
      }
      this._setSyncStatus("synced", "Cloud Synced");
    }, e => console.warn("[Realtime] stocks sync warning:", e.message));

    // 4. Listen for Stock Sales
    onSnapshot(collection(db, "stockSales"), snap => {
      const localDb = window.TenderCareDB ? window.TenderCareDB.get() : null;
      if (!localDb) return;
      if (!localDb.stockSales) localDb.stockSales = [];
      let changed = false;

      snap.docChanges().forEach(change => {
        const data = { id: change.doc.id, ...change.doc.data() };
        if (change.type === "added" || change.type === "modified") {
          const idx = localDb.stockSales.findIndex(s => s.id === data.id);
          if (idx === -1) { localDb.stockSales.unshift(data); changed = true; }
          else { localDb.stockSales[idx] = { ...localDb.stockSales[idx], ...data }; changed = true; }
        } else if (change.type === "removed") {
          localDb.stockSales = localDb.stockSales.filter(s => s.id !== data.id);
          changed = true;
        }
      });

      if (changed && window.TenderCareDB) {
        if (window.TenderCareDB.recalculateStockQuantities) window.TenderCareDB.recalculateStockQuantities(localDb);
        window.TenderCareDB.save(localDb);
      }
      this._setSyncStatus("synced", "Cloud Synced");
    }, e => console.warn("[Realtime] stockSales sync warning:", e.message));

    // 5. Listen for Stock Restocks
    onSnapshot(collection(db, "stockRestocks"), snap => {
      const localDb = window.TenderCareDB ? window.TenderCareDB.get() : null;
      if (!localDb) return;
      if (!localDb.stockRestocks) localDb.stockRestocks = [];
      let changed = false;

      snap.docChanges().forEach(change => {
        const data = { id: change.doc.id, ...change.doc.data() };
        if (change.type === "added" || change.type === "modified") {
          const idx = localDb.stockRestocks.findIndex(r => r.id === data.id);
          if (idx === -1) { localDb.stockRestocks.unshift(data); changed = true; }
          else { localDb.stockRestocks[idx] = { ...localDb.stockRestocks[idx], ...data }; changed = true; }
        } else if (change.type === "removed") {
          localDb.stockRestocks = localDb.stockRestocks.filter(r => r.id !== data.id);
          changed = true;
        }
      });

      if (changed && window.TenderCareDB) {
        if (window.TenderCareDB.recalculateStockQuantities) window.TenderCareDB.recalculateStockQuantities(localDb);
        window.TenderCareDB.save(localDb);
      }
      this._setSyncStatus("synced", "Cloud Synced");
    }, e => console.warn("[Realtime] stockRestocks sync warning:", e.message));

    // 6. Listen for Expenses
    onSnapshot(collection(db, "expenses"), snap => {
      const localDb = window.TenderCareDB ? window.TenderCareDB.get() : null;
      if (!localDb) return;
      if (!localDb.expenses) localDb.expenses = [];
      let changed = false;
      const tombstones = localDb._tombstones || {};

      snap.docChanges().forEach(change => {
        const data = { id: change.doc.id, ...change.doc.data() };
        if (tombstones[data.id]) return;

        if (change.type === "added" || change.type === "modified") {
          const idx = localDb.expenses.findIndex(e => e.id === data.id);
          if (idx === -1) {
            localDb.expenses.unshift(data);
            changed = true;
          } else {
            localDb.expenses[idx] = { ...localDb.expenses[idx], ...data };
            changed = true;
          }
        } else if (change.type === "removed") {
          localDb.expenses = localDb.expenses.filter(e => e.id !== data.id);
          changed = true;
        }
      });

      if (changed && window.TenderCareDB) {
        const seen = new Set();
        localDb.expenses = localDb.expenses.filter(e => {
          if (!e || !e.id || seen.has(e.id)) return false;
          seen.add(e.id);
          return true;
        });
        window.TenderCareDB.save(localDb);
        this._scheduleRefresh(() => {
          if (callbacks.onExpensesChange) callbacks.onExpensesChange(localDb.expenses);
        });
      }
      this._setSyncStatus("synced", "Cloud Synced");
    }, e => console.warn("[Realtime] expenses sync warning:", e.message));

    // 8. Listen for Staff
    onSnapshot(collection(db, "staff"), snap => {
      const localDb = window.TenderCareDB ? window.TenderCareDB.get() : null;
      if (!localDb) return;
      if (!localDb.staff) localDb.staff = [];
      let changed = false;
      const tombstones = localDb._tombstones || {};

      snap.docChanges().forEach(change => {
        const data = { id: change.doc.id, ...change.doc.data() };
        if (tombstones[data.id]) return;

        if (change.type === "added" || change.type === "modified") {
          const idx = localDb.staff.findIndex(s => s.id === data.id);
          if (idx === -1) {
            localDb.staff.push(data);
            changed = true;
          } else {
            localDb.staff[idx] = { ...localDb.staff[idx], ...data };
            changed = true;
          }
        } else if (change.type === "removed") {
          localDb.staff = localDb.staff.filter(s => s.id !== data.id);
          changed = true;
        }
      });

      if (changed && window.TenderCareDB) {
        window.TenderCareDB.save(localDb);
        this._scheduleRefresh(() => {
          if (callbacks.onStaffChange) callbacks.onStaffChange(localDb.staff);
        });
      }
      this._setSyncStatus("synced", "Cloud Synced");
    }, e => console.warn("[Realtime] staff sync warning:", e.message));

    // 9. Listen for Salaries
    onSnapshot(collection(db, "salaries"), snap => {
      const localDb = window.TenderCareDB ? window.TenderCareDB.get() : null;
      if (!localDb) return;
      if (!localDb.salaries) localDb.salaries = [];
      let changed = false;
      const tombstones = localDb._tombstones || {};

      snap.docChanges().forEach(change => {
        const data = { id: change.doc.id, ...change.doc.data() };
        if (tombstones[data.id]) return;

        if (change.type === "added" || change.type === "modified") {
          const idx = localDb.salaries.findIndex(s => s.id === data.id);
          if (idx === -1) {
            localDb.salaries.unshift(data);
            changed = true;
          } else {
            localDb.salaries[idx] = { ...localDb.salaries[idx], ...data };
            changed = true;
          }
        } else if (change.type === "removed") {
          localDb.salaries = localDb.salaries.filter(s => s.id !== data.id);
          changed = true;
        }
      });

      if (changed && window.TenderCareDB) {
        window.TenderCareDB.save(localDb);
        this._scheduleRefresh(() => {
          if (callbacks.onSalariesChange) callbacks.onSalariesChange(localDb.salaries);
        });
      }
      this._setSyncStatus("synced", "Cloud Synced");
    }, e => console.warn("[Realtime] salaries sync warning:", e.message));

    // 10. Listen for Staff Loans & Repayments
    onSnapshot(collection(db, "staffLoans"), snap => {
      const localDb = window.TenderCareDB ? window.TenderCareDB.get() : null;
      if (!localDb) return;
      if (!localDb.staffLoans) localDb.staffLoans = [];
      let changed = false;
      const tombstones = localDb._tombstones || {};

      snap.docChanges().forEach(change => {
        const data = { id: change.doc.id, ...change.doc.data() };
        if (tombstones[data.id]) return;

        if (change.type === "added" || change.type === "modified") {
          const idx = localDb.staffLoans.findIndex(l => l.id === data.id);
          if (idx === -1) {
            localDb.staffLoans.unshift(data);
            changed = true;
          } else {
            localDb.staffLoans[idx] = { ...localDb.staffLoans[idx], ...data };
            changed = true;
          }
        } else if (change.type === "removed") {
          localDb.staffLoans = localDb.staffLoans.filter(l => l.id !== data.id);
          changed = true;
        }
      });

      if (changed && window.TenderCareDB) {
        window.TenderCareDB.save(localDb);
        this._scheduleRefresh(() => {
          if (callbacks.onStaffLoansChange) callbacks.onStaffLoansChange(localDb.staffLoans);
        });
      }
      this._setSyncStatus("synced", "Cloud Synced");
    }, e => console.warn("[Realtime] staffLoans sync warning:", e.message));

    // 11. Listen for Institutional School Settings
    onSnapshot(doc(db, "schoolSettings", "institutionalConfig"), docSnap => {
      if (!docSnap.exists()) return;
      this._applyCloudSchoolConfig(docSnap.data());
    }, e => console.warn("[Realtime] schoolSettings sync warning:", e.message));
  }
};

// Context-aware initialization
if (typeof window !== "undefined") {
  const path = window.location.pathname.toLowerCase();
  if (path.includes("dashboard.html")) {
    setTimeout(() => {
      if (window.TenderCareFirebase && window.TenderCareFirebase.syncWithCloud) {
        // Zero-read flush of pending offline changes
        window.TenderCareFirebase.syncWithCloud(false);
      }
    }, 800);
  } else if (path.includes("login.html") || path.includes("/admin")) {
    setTimeout(() => {
      if (window.TenderCareFirebase && window.TenderCareFirebase.fetchSchoolConfig) {
        window.TenderCareFirebase.fetchSchoolConfig(3500);
      }
    }, 50);
  }
}
