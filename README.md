# 🏛️ TENDER CARE SCHOOLS — Automated Administrative Records & Bursary Ecosystem

A modern, responsive, automated record-keeping and bursary management web platform built specifically for the administrative operations of **TENDER CARE SCHOOLS**.

---

## 🎨 Official Brand Identity
- **Primary Color:** Deep Teal (`#0F766E`, `#0D9488`, `#14B8A6`, `#CCFBF1`)
- **Accent Tone:** Coral Amber (`#F59E0B`, `#D97706`, `#FBBF24`)
- **Secondary Tone:** Pure White (`#FFFFFF`) & Crisp Slate (`#F8FAFC`, `#E2E8F0`, `#0F172A`)
- **Current Academic Session:** **2026/2027**
- **Motto:** *"Nurturing Excellence"*

---

## 🚀 Key Modules & Capabilities

### 1. 🔥 Firebase Cloud Backend Integration (Optional / Configurable)
Integrated Google Firebase SDK v13 with Firestore & Analytics in `js/firebase-config.js`:
- **Local-First Mode:** Runs out of the box using browser LocalStorage & IndexedDB until you configure your own Firebase project keys in `js/firebase-config.js`.
- **Real-Time Synchronization:** Once Firebase is configured, adding a learner, logging an expense, or recording a payment persists locally and synchronizes to Cloud Firestore (`students`, `payments`, `expenses`, `stocks`, `stockSales`, `stockRestocks`, `staff`, `salaries`, `staffLoans`).
- **Offline / Cross-Platform Fallback:** Automatically caches and queues offline updates for synchronization across mobile devices, laptops, tablets, and desktop browsers.

### 2. 🔐 Discrete Administrative Access Route (`/admin`)
- The public landing page (`index.html`) showcases the school, facilities, academic cohorts, and admissions enquiry form.
- The administrative portal is accessed via **`/admin`** (or `admin/index.html`) or `login.html`.

### 3. 🏫 3-Section School Structure & Automated Class Records
Classes are organized into **3 distinct sections**:
1. **Primary School:** Day Care, Creche, KG 1A, KG 1B, KG 2A, KG 2B, Nursery 1A, Nursery 1B, Nursery 2A, Nursery 2B, Primary 1A, Primary 1B, Primary 2A, Primary 2B, Primary 3A, Primary 3B, Primary 4A, Primary 4B, Primary 5A, Primary 5B, Primary 6A, Primary 6B
2. **Junior College:** JSS 1A, JSS 1B, JSS 2A, JSS 2B, JSS 3A, JSS 3B
3. **Senior College:** SSS 1 Science/Art/Commercial, SSS 2 Science/Art/Commercial, SSS 3 Science/Art/Commercial

### 4. ⚖️ Learner Term School Fee & Arrears Priority Deduction
- **Enrollment Input:** Admin enters the learner's **Term School Fee** and any **Opening Arrears**.
- **Automatic Priority Clearance:** When school fees are logged, **arrears are paid first before term tuition**.
- **Complete Visibility:** Real-time visibility into **Arrears Balance**, **Term Fee Remaining**, and **Total Outstanding Amount**.

### 5. 💰 Flexible Currency & Kobo Precision
- Accepts amounts with comma separation (e.g. `150,000` or `2,500,000`).
- Supports exact decimal kobo precision (e.g. `₦150,000.50`).
- No restriction on digits or increments.

### 6. 📉 School Expenses Ledger, Staff Payroll, Loans & P&L Overview
- Dedicated **Expenses Ledger** across periods: **Daily, Weekly, Monthly, Termly, or Per Session**.
- **Staff & Salary**, **Staff Loans**, **Stock Inventory**, **Examination Clearance Passes**, and **Tutorial & Stakeholders Division (JSS 3 & SS 3)**.
- **P&L Financial Overview** detailing **Total Revenue**, **Total Expenses**, **Net Profit / Loss**, and section-by-section breakdowns.

### 7. 📊 Multi-Period Audit Reports & Official Receipts
- **Periods:** Daily, Weekly, Monthly, Termly, Session (2026/2027), and All-Time.
- **Export Formats:** One-click CSV spreadsheets, JSON full backups, & formal printable bursary receipts with stamp and balance breakdown.

---

## 🔐 Administrative Portal Security

To log into the administration portal, navigate to `/admin` (or `admin/index.html`):
- Credentials are verified against iterated salted **SHA-256** hashes (`js/crypto.js` & `js/auth.js`) with **5-attempt lockout** and **30-minute idle auto-logout**.
- Browser database records (`localStorage`) are encrypted using `TenderCareCrypto` (`TCSEC1` authenticated envelope).
- Update administrator passwords inside **System Settings -> Security & Password Management** right after initial deployment.

---

## 📂 Project Structure

```
Tender Care/
├── index.html            # Public School Gateway (Admissions & Campus Showcase)
├── login.html            # Alternate Administrative Login Route
├── dashboard.html        # Administrative Operations Hub
├── firestore.rules       # Cloud Firestore Security Rules
├── firebase.json         # Firebase project configuration
├── README.md             # Documentation & usage manual
├── admin/
│   └── index.html        # Administrative Login Gateway (/admin)
├── css/
│   └── custom.css        # Tender Care design system (White, Sky Blue, Gray palette)
├── js/
│   ├── firebase-config.js# Firebase SDK v13 configuration & Firestore sync (placeholder keys)
│   ├── data.js           # 2026/2027 schema, arithmetic & LocalStorage manager
│   ├── auth.js           # Role session manager & /admin route protection
│   ├── app.js            # App controller, currency formatters & modal handlers
│   └── reports.js        # CSV exporter, receipt generator & statement printer
└── assets/
    └── images/           # Brand & media assets
```
