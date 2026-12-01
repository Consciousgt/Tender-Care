/**
 * Tender Care Schools - Authentication & Security Handler
 */

const AUTH_KEY = "tendercare_admin_session";
const ADMIN_CREDENTIALS = [
  { username: "admin", password: "tendercare2026", role: "Super Administrator", name: "Principal Administrator" },
  { username: "bursar", password: "bursar123", role: "Chief Bursary Officer", name: "School Bursar" },
  { username: "records", password: "recordpass", role: "Records Officer", name: "Academic Secretary" }
];

class TenderCareAuth {
  static checkAuth() {
    const session = sessionStorage.getItem(AUTH_KEY);
    if (!session) {
      const path = window.location.pathname;
      // If we are already on an admin login route, do not loop
      if (path.includes("admin") || path.endsWith("login.html") || path.endsWith("index.html") || path.endsWith("/") || path.endsWith("Tender Care/") || path.endsWith("Tender%20Care/")) {
        // do not bounce if on public or login
        if (path.endsWith("dashboard.html")) {
          window.location.href = "admin/index.html";
        }
      }
      return null;
    }
    try {
      return JSON.parse(session);
    } catch (e) {
      this.logout();
      return null;
    }
  }

  static login(username, password) {
    const user = ADMIN_CREDENTIALS.find(u => u.username.toLowerCase() === username.trim().toLowerCase() && u.password === password);
    if (user) {
      const sessionData = {
        username: user.username,
        role: user.role,
        name: user.name,
        loginTime: new Date().toISOString()
      };
      sessionStorage.setItem(AUTH_KEY, JSON.stringify(sessionData));
      sessionStorage.setItem("tendercare_admin_username", user.name);
      return { success: true, user: sessionData };
    }
    return { success: false, message: "Invalid administrator credentials. Please check your username and passcode." };
  }

  static logout() {
    sessionStorage.removeItem(AUTH_KEY);
    sessionStorage.removeItem("tendercare_admin_username");
    window.location.href = "admin/index.html";
  }

  static getCurrentUser() {
    const session = sessionStorage.getItem(AUTH_KEY);
    if (session) {
      try {
        return JSON.parse(session);
      } catch (e) {
        return null;
      }
    }
    return null;
  }
}
