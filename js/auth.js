/**
 * Tender Care Schools — Hardened Admin Authentication & Session Controller
 * - Uses iterated salted SHA-256 verification via TenderCareCrypto (zero plaintext secrets)
 * - Enforces 5-attempt / 60-second brute-force lockout
 * - Verifies signed session integrity + 30-minute idle timeout watchdog
 */

const DEFAULT_ADMIN_CREDS = [
  {
    username: "admin",
    salt: "8a4f2c9e1b7d3a05c6e8f2a4b9d1c3e7",
    passwordHash: "f443b4fd3d21cc37e306a4f2914a01416084ff33894974ad0325228309134504",
    role: "Super Administrator",
    name: "Principal Administrator"
  },
  {
    username: "bursar",
    salt: "3c7e9a1d5f2b8046e1c9a3d5f7b20486",
    passwordHash: "245ab0deffb9a475435a95ab23000da3fb3867d77aef36d8a74c8e33a1638dd9",
    role: "Chief Bursary Officer",
    name: "School Bursar"
  },
  {
    username: "records",
    salt: "9f1b3d5e7a2c4068b1d3f5e7a9c10248",
    passwordHash: "673781e01f25fb7765c47d60ec56b8e99c81df398dbf566e45cd2e499c58abcd",
    role: "Records Officer",
    name: "Academic Secretary"
  }
];

function _sanitizeCredEntry(entry) {
  if (!entry || typeof entry !== "object") return null;
  const C = typeof window !== "undefined" ? window.TenderCareCrypto : null;
  if (entry.password && (!entry.passwordHash || !entry.salt) && C) {
    const salt = C.generateSalt(16);
    const passwordHash = C.hashPassword(String(entry.password).trim(), salt);
    return {
      username: String(entry.username || "").trim(),
      salt,
      passwordHash,
      role: entry.role || "Staff",
      name: entry.name || entry.username || "Staff"
    };
  }
  return {
    username: String(entry.username || "").trim(),
    salt: entry.salt || "",
    passwordHash: entry.passwordHash || "",
    role: entry.role || "Staff",
    name: entry.name || entry.username || "Staff"
  };
}

function getActiveAdminCredentials() {
  const C = typeof window !== "undefined" ? window.TenderCareCrypto : null;
  let list = null;
  try {
    if (C) {
      const stored = C.getSecureStorage(localStorage, "TENDERCARE_ADMIN_CREDS");
      if (Array.isArray(stored) && stored.length > 0) list = stored;
    } else {
      const raw = localStorage.getItem("TENDERCARE_ADMIN_CREDS");
      if (raw && !raw.startsWith("TCSEC1:")) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) list = parsed;
      }
    }
  } catch (_) {}

  if (!list && typeof window !== "undefined" && window.TenderCareDB) {
    try {
      const cfg = window.TenderCareDB.getConfig();
      if (cfg && Array.isArray(cfg.adminCredentials) && cfg.adminCredentials.length > 0) {
        list = cfg.adminCredentials;
      }
    } catch (_) {}
  }

  const resolved = (list || DEFAULT_ADMIN_CREDS).map(_sanitizeCredEntry).filter(Boolean);
  return resolved.length ? resolved : DEFAULT_ADMIN_CREDS;
}

window.getActiveAdminCredentials = getActiveAdminCredentials;

const TenderCareAuth = (() => {
  const SESSION_KEY = "tendercare_admin_session";
  const USER_KEY = "tendercare_admin_user";
  const NAME_KEY = "tendercare_admin_username";
  const ROLE_KEY = "tendercare_admin_role";
  const TIME_KEY = "tendercare_login_time";
  const SIG_KEY = "tendercare_session_sig";
  const LAST_ACT_KEY = "tendercare_last_activity";
  const IDLE_TIMEOUT_MS = 30 * 60 * 1000;
  let _watchdogBound = false;

  function _computeSessionSig(username, role, loginTime) {
    const C = window.TenderCareCrypto;
    if (!C) return "legacy";
    return C.sha256Hex(`TC_SESS::${username}::${role}::${loginTime}`).slice(0, 32);
  }

  function _resolveLoginPage() {
    const p = (window.location.pathname || "").toLowerCase();
    return p.includes("/admin/") ? "index.html" : "admin/index.html";
  }

  function login(username, password) {
    const C = window.TenderCareCrypto;
    const lockout = C ? C.getLockoutState() : { count: 0, lockedUntil: 0 };
    if (lockout.lockedUntil && Date.now() < lockout.lockedUntil) {
      const secs = Math.max(1, Math.ceil((lockout.lockedUntil - Date.now()) / 1000));
      return {
        success: false,
        message: `Too many failed sign-in attempts. Please wait ${secs}s before trying again.`
      };
    }

    const uname = String(username || "").trim().toLowerCase();
    const pass = String(password || "").trim();

    if (!uname || !pass) {
      return { success: false, message: "Please enter both username and password." };
    }

    const activeCreds = getActiveAdminCredentials();
    const found = activeCreds.find(c => String(c.username || "").toLowerCase() === uname);

    let verified = false;
    if (found && C) {
      verified = C.verifyPassword(pass, found);
    }

    if (!verified) {
      const failState = C ? C.recordFailedLogin() : { locked: false, remainingAttempts: 4 };
      if (failState.locked) {
        return {
          success: false,
          message: `Account temporarily locked for ${failState.secondsRemaining}s after ${C.MAX_LOGIN_ATTEMPTS} invalid attempts.`
        };
      }
      return {
        success: false,
        message: `Invalid administrator credentials (${failState.remainingAttempts} attempt${failState.remainingAttempts === 1 ? "" : "s"} left before lockout).`
      };
    }

    if (C) C.clearFailedLogins();

    const loginTime = String(Date.now());
    sessionStorage.setItem(SESSION_KEY, "authenticated");
    sessionStorage.setItem(USER_KEY, found.username);
    sessionStorage.setItem(NAME_KEY, found.name);
    sessionStorage.setItem(ROLE_KEY, found.role);
    sessionStorage.setItem(TIME_KEY, loginTime);
    sessionStorage.setItem(LAST_ACT_KEY, loginTime);
    sessionStorage.setItem(SIG_KEY, _computeSessionSig(found.username, found.role, loginTime));

    return { success: true, user: { username: found.username, name: found.name, role: found.role } };
  }

  function touchActivity() {
    if (sessionStorage.getItem(SESSION_KEY) === "authenticated") {
      sessionStorage.setItem(LAST_ACT_KEY, String(Date.now()));
    }
  }

  function logout() {
    sessionStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(USER_KEY);
    sessionStorage.removeItem(NAME_KEY);
    sessionStorage.removeItem(ROLE_KEY);
    sessionStorage.removeItem(TIME_KEY);
    sessionStorage.removeItem(SIG_KEY);
    sessionStorage.removeItem(LAST_ACT_KEY);
    window.location.href = _resolveLoginPage();
  }

  function checkAuth() {
    const auth = sessionStorage.getItem(SESSION_KEY);
    const uname = sessionStorage.getItem(USER_KEY);
    const role = sessionStorage.getItem(ROLE_KEY);
    const loginTime = sessionStorage.getItem(TIME_KEY);
    const sig = sessionStorage.getItem(SIG_KEY);

    if (auth !== "authenticated" || !uname || !loginTime) {
      window.location.href = _resolveLoginPage();
      return false;
    }

    if (window.TenderCareCrypto && sig !== _computeSessionSig(uname, role, loginTime)) {
      logout();
      return false;
    }

    const lastAct = Number(sessionStorage.getItem(LAST_ACT_KEY) || loginTime);
    if (Date.now() - lastAct > IDLE_TIMEOUT_MS) {
      logout();
      return false;
    }

    touchActivity();
    startIdleWatchdog();
    return true;
  }

  function startIdleWatchdog() {
    if (_watchdogBound || typeof document === "undefined") return;
    _watchdogBound = true;
    ["click", "keydown", "pointerdown", "touchstart"].forEach(evt => {
      document.addEventListener(evt, touchActivity, { passive: true });
    });
    setInterval(() => {
      if (sessionStorage.getItem(SESSION_KEY) !== "authenticated") return;
      const lastAct = Number(sessionStorage.getItem(LAST_ACT_KEY) || 0);
      if (lastAct && Date.now() - lastAct > IDLE_TIMEOUT_MS) {
        logout();
      }
    }, 60 * 1000);
  }

  function getCurrentUser() {
    if (sessionStorage.getItem(SESSION_KEY) !== "authenticated") return null;
    return {
      username: sessionStorage.getItem(USER_KEY) || "admin",
      name: sessionStorage.getItem(NAME_KEY) || "Administrator",
      role: sessionStorage.getItem(ROLE_KEY) || "Super Administrator"
    };
  }

  return { login, logout, checkAuth, getCurrentUser, touchActivity, startIdleWatchdog };
})();

window.TenderCareAuth = TenderCareAuth;
