import React, { useState, useEffect, Suspense, lazy, useCallback } from "react";
import LandingPage from "./components/LandingPage";
import Sidebar from "./components/Sidebar";
import Header from "./components/Header";
import AccessDenied from "./components/AccessDenied";
import { ChatSession, AdminUser } from "./types";

// Lazy load admin components to split bundles and improve performance
const DashboardOverview = lazy(() => import("./components/DashboardOverview"));
const UserManagement = lazy(() => import("./components/UserManagement"));
const TestimonialManagement = lazy(() => import("./components/TestimonialManagement"));
const ServiceManagement = lazy(() => import("./components/ServiceManagement"));
const ChatCenter = lazy(() => import("./components/ChatCenter"));
const OrderManagement = lazy(() => import("./components/OrderManagement"));
const AISettings = lazy(() => import("./components/AISettings"));
const AnalyticsView = lazy(() => import("./components/AnalyticsView"));
const PlatformSettings = lazy(() => import("./components/PlatformSettings"));
const RoleManagement = lazy(() => import("./components/RoleManagement"));
const AuditLogs = lazy(() => import("./components/AuditLogs"));
const SystemAlerts = lazy(() => import("./components/SystemAlerts"));

// Dynamic view security matrix mapping modules to authorization roles
const VIEW_ALLOWED_ROLES: Record<string, string[]> = {
  dashboard: ["Super Admin", "Admin"],
  users: ["Super Admin"],
  testimonials: ["Super Admin", "Admin", "Content Manager"],
  services: ["Super Admin", "Admin", "Content Manager"],
  orders: ["Super Admin", "Admin"],
  chat: ["Super Admin", "Admin", "Customer Service"],
  ai_settings: ["Super Admin"],
  analytics: ["Super Admin", "Admin", "Customer Service"],
  settings: ["Super Admin", "Content Manager"],
};

export default function App() {
  const [currentView, setCurrentView] = useState<string>(() => {
    if (typeof window !== "undefined") {
      const hash = window.location.hash;
      const pathname = window.location.pathname;
      if (hash === "#/admin" || hash === "#admin" || pathname === "/admin" || pathname === "/admin/") {
        const savedSession = sessionStorage.getItem("currentAdminUser");
        const savedLocal = localStorage.getItem("currentAdminUser");
        if (savedSession || savedLocal) {
          return "dashboard";
        }
        return "admin_login_trigger";
      }
    }
    return "public";
  });
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [activeSessions, setActiveSessions] = useState<ChatSession[]>([]);
  const [isSidebarOpen, setIsSidebarOpen] = useState<boolean>(false);
  const [theme, setTheme] = useState<"light" | "dark" | "ocean">(() => {
    const saved = localStorage.getItem("adminTheme") as "light" | "dark" | "ocean" | "sunset" | "aurora" | null;
    if (saved === "aurora" || saved === "sunset" || !saved) {
      return "dark"; // fallback old aurora/sunset or none to dark mode
    }
    return saved;
  });

  // Secure local session state management
  const [currentUser, setCurrentUser] = useState<AdminUser | null>(() => {
    const savedSession = sessionStorage.getItem("currentAdminUser");
    if (savedSession) {
      try { return JSON.parse(savedSession); } catch(e){}
    }
    const savedLocal = localStorage.getItem("currentAdminUser");
    if (savedLocal) {
      try { return JSON.parse(savedLocal); } catch(e){}
    }
    return null;
  });

  const [rolesList, setRolesList] = useState<any[]>([]);

  // Periodically synchronize roles & permissions matrix in real-time
  useEffect(() => {
    if (!currentUser) return;
    const fetchRoles = () => {
      fetch("/api/roles")
        .then((res) => res.json())
        .then((data) => setRolesList(data))
        .catch((e) => console.error("Error loading roles in top App context", e));
    };
    fetchRoles();
    const interval = setInterval(fetchRoles, 7000); // sync every 7 seconds
    return () => clearInterval(interval);
  }, [currentUser]);

  // Compute dynamic user permissions matrix with system defaults coverage
  const activeRoleData = rolesList.find((r) => r.name.toLowerCase() === currentUser?.role?.toLowerCase());
  
  // URL Hash Router for hidden admin access
  useEffect(() => {
    const handleNavigationChange = () => {
      const hash = window.location.hash;
      const pathname = window.location.pathname;
      if (hash === "#/admin" || hash === "#admin" || pathname === "/admin" || pathname === "/admin/") {
        if (!currentUser) {
          setCurrentView("admin_login_trigger");
        } else {
          setCurrentView("dashboard");
        }
      }
    };
    window.addEventListener("hashchange", handleNavigationChange);
    window.addEventListener("popstate", handleNavigationChange);
    handleNavigationChange(); // Initial check
    return () => {
      window.removeEventListener("hashchange", handleNavigationChange);
      window.removeEventListener("popstate", handleNavigationChange);
    };
  }, [currentUser]);

  // Sentry-style real-time unhandled exception telemetry collection
  useEffect(() => {
    const handleError = (event: ErrorEvent) => {
      // Avoid reporting noise such as dev hot-module reload websocket issues 
      const msgLower = (event.message || "").toLowerCase();
      const fileLower = (event.filename || "").toLowerCase();
      if (
        msgLower.includes("websocket") || 
        msgLower.includes("hmr") || 
        msgLower.includes("vite") ||
        fileLower.includes("vite") || 
        !event.message
      ) {
        return;
      }

      fetch("/api/error-logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          errorName: event.error?.name || "UncaughtError",
          message: event.message,
          stackTrace: event.error?.stack || `at ${event.filename || "unknown"}:${event.lineno || 0}:${event.colno || 0}`,
          urlPath: window.location.pathname + window.location.hash,
          severity: "Error"
        })
      }).catch(() => {});
    };

    const handleRejection = (event: PromiseRejectionEvent) => {
      const reason = event.reason;
      const errorMsg = reason instanceof Error ? reason.message : String(reason);
      const errorName = reason instanceof Error ? reason.name : "UnhandledRejection";
      const stackTrace = reason instanceof Error ? reason.stack : "Promise rejected with reason: " + String(reason);

      const msgLower = (errorMsg || "").toLowerCase();
      if (msgLower.includes("websocket") || msgLower.includes("hmr") || msgLower.includes("vite") || !errorMsg) {
        return;
      }

      fetch("/api/error-logs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          errorName,
          message: errorMsg,
          stackTrace,
          urlPath: window.location.pathname + window.location.hash,
          severity: "Error"
        })
      }).catch(() => {});
    };

    window.addEventListener("error", handleError);
    window.addEventListener("unhandledrejection", handleRejection);

    return () => {
      window.removeEventListener("error", handleError);
      window.removeEventListener("unhandledrejection", handleRejection);
    };
  }, []);

  const rawPermissions = activeRoleData?.permissions || {
    dashboard: currentUser?.role === "Super Admin" || currentUser?.role === "Admin",
    users: currentUser?.role === "Super Admin",
    manage_roles: currentUser?.role === "Super Admin",
    services: ["Super Admin", "Admin", "Content Manager"].includes(currentUser?.role || ""),
    orders: ["Super Admin", "Admin"].includes(currentUser?.role || ""),
    testimonials: ["Super Admin", "Admin", "Content Manager"].includes(currentUser?.role || ""),
    chat: ["Super Admin", "Admin", "Customer Service"].includes(currentUser?.role || ""),
    ai_settings: currentUser?.role === "Super Admin",
    analytics: ["Super Admin", "Admin", "Customer Service"].includes(currentUser?.role || ""),
    settings: ["Super Admin", "Content Manager"].includes(currentUser?.role || ""),
    view_logs: ["Super Admin", "Admin", "IT Support"].includes(currentUser?.role || ""),
  };

  const userPermissions = {
    ...rawPermissions,
    audit_logs: rawPermissions.view_logs ?? ["Super Admin", "Admin", "IT Support"].includes(currentUser?.role || ""),
    error_monitoring: rawPermissions.view_logs ?? ["Super Admin", "Admin", "IT Support"].includes(currentUser?.role || ""),
  };

  const isAdminLoggedIn = !!currentUser;

  const showLanding = currentView === "public";
  const showAdminLogin = !isAdminLoggedIn && (currentView !== "public" || currentView === "admin_login_trigger");

  const waitingAdminCount = activeSessions.filter(s => s.status === "waiting_admin").length;

  const handleLogout = useCallback(async () => {
    if (currentUser) {
      try {
        await fetch("/api/auth/logout", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: currentUser.name, role: currentUser.role })
        });
      } catch (err) {
        console.error("Logout notification err", err);
      }
    }
    localStorage.removeItem("currentAdminUser");
    sessionStorage.removeItem("currentAdminUser");
    setCurrentUser(null);
    setCurrentView("public");
    window.location.hash = ""; // Clear hash on logout to prevent auto-relogin loops
    if (window.location.pathname === "/admin" || window.location.pathname === "/admin/") {
      window.history.pushState({}, "", "/");
    }
  }, [currentUser]);

  const getFirstAllowedView = (p: any): string => {
    if (p.dashboard) return "dashboard";
    if (p.users) return "users";
    if (p.manage_roles) return "role_management";
    if (p.services) return "services";
    if (p.orders) return "orders";
    if (p.testimonials) return "testimonials";
    if (p.chat) return "chat";
    if (p.ai_settings) return "ai_settings";
    if (p.analytics) return "analytics";
    if (p.settings) return "settings";
    return "public";
  };

  const handleLoginSuccess = (user: AdminUser, rememberMe: boolean) => {
    const userStr = JSON.stringify(user);
    if (rememberMe) {
      localStorage.setItem("currentAdminUser", userStr);
    } else {
      sessionStorage.setItem("currentAdminUser", userStr);
    }
    setCurrentUser(user);

    // Initial permissions map calculation to guide view router redirection
    const initialPerms = user.role.toLowerCase() === "super admin" 
      ? { dashboard: true, audit_logs: true, error_monitoring: true } 
      : {
          dashboard: ["super admin", "admin"].includes(user.role.toLowerCase()),
          users: ["super admin"].includes(user.role.toLowerCase()),
          manage_roles: ["super admin"].includes(user.role.toLowerCase()),
          services: ["super admin", "admin", "content manager"].includes(user.role.toLowerCase()),
          orders: ["super admin", "admin"].includes(user.role.toLowerCase()),
          testimonials: ["super admin", "admin", "content manager"].includes(user.role.toLowerCase()),
          chat: ["super admin", "admin", "customer service"].includes(user.role.toLowerCase()),
          ai_settings: ["super admin"].includes(user.role.toLowerCase()),
          analytics: ["super admin", "admin", "customer service"].includes(user.role.toLowerCase()),
          settings: ["super admin", "content manager"].includes(user.role.toLowerCase()),
          audit_logs: ["super admin", "admin", "it support"].includes(user.role.toLowerCase()),
          error_monitoring: ["super admin", "admin", "it support"].includes(user.role.toLowerCase()),
        };

    const targetView = getFirstAllowedView(initialPerms);
    setCurrentView(targetView);
  };

  // Sync active threads count periodically for alerting badges
  useEffect(() => {
    if (!isAdminLoggedIn) return;
    const fetchCount = () => {
      fetch("/api/chats")
        .then(r => r.json())
        .then(data => setActiveSessions(data))
        .catch(e => console.error("Error fetching sessions in top level", e));
    };
    fetchCount();
    const interval = setInterval(fetchCount, 5000);
    return () => clearInterval(interval);
  }, [isAdminLoggedIn]);

  if (showLanding) {
    return <LandingPage />;
  }

  if (showAdminLogin) {
    return (
      <AdminLogin 
        onSuccess={handleLoginSuccess} 
        onBack={() => {
          setCurrentView("public");
          window.location.hash = "";
          if (window.location.pathname === "/admin" || window.location.pathname === "/admin/") {
            window.history.pushState({}, "", "/");
          }
        }} 
      />
    );
  }

  // Mandatory Password Reset Interceptor for default accounts
  if (currentUser && currentUser.changePasswordRequired) {
    return (
      <FirstPasswordChange 
        currentUser={currentUser} 
        onSucceed={(updated) => {
          setCurrentUser(updated);
          const cacheKey = localStorage.getItem("currentAdminUser") ? "localStorage" : "sessionStorage";
          if (cacheKey === "localStorage") {
            localStorage.setItem("currentAdminUser", JSON.stringify(updated));
          } else {
            sessionStorage.setItem("currentAdminUser", JSON.stringify(updated));
          }
          const allowedViews = getFirstAllowedView({
            dashboard: true,
            users: true,
            manage_roles: true,
          });
          setCurrentView(allowedViews);
        }} 
      />
    );
  }

  // Authorize modules access dynamically via checkbox attributes matrix!
  let isViewAllowed = true;
  if (currentView === "dashboard") isViewAllowed = !!userPermissions.dashboard;
  // Handle log metrics
  else if (currentView === "audit_logs") isViewAllowed = !!userPermissions.audit_logs;
  else if (currentView === "error_monitoring") isViewAllowed = !!userPermissions.error_monitoring;
  else if (currentView === "users") isViewAllowed = !!userPermissions.users;
  else if (currentView === "role_management") isViewAllowed = !!userPermissions.manage_roles;
  else if (currentView === "services") isViewAllowed = !!userPermissions.services;
  else if (currentView === "orders") isViewAllowed = !!userPermissions.orders;
  else if (currentView === "testimonials") isViewAllowed = !!userPermissions.testimonials;
  else if (currentView === "chat") isViewAllowed = !!userPermissions.chat;
  else if (currentView === "ai_settings") isViewAllowed = !!userPermissions.ai_settings;
  else if (currentView === "analytics") isViewAllowed = !!userPermissions.analytics;
  else if (currentView === "settings") isViewAllowed = !!userPermissions.settings;

  const handleCloseSidebar = useCallback(() => setIsSidebarOpen(false), []);
  const handleOpenSidebar = useCallback(() => setIsSidebarOpen(true), []);

  return (
    <div className={`flex h-screen bg-[#0F172A] text-white select-none relative overflow-hidden admin-dashboard theme-${theme}`}>
      
      {/* Dynamic persistent Sidebar with explicit authorization props */}
      <Sidebar 
        currentView={currentView} 
        setCurrentView={setCurrentView} 
        notifyCount={waitingAdminCount} 
        isOpen={isSidebarOpen}
        onClose={handleCloseSidebar}
        onLogout={handleLogout}
        userRole={currentUser?.role}
        userPermissions={userPermissions}
      />

      {/* Main container with reusable Header */}
      <div className="flex-1 lg:pl-64 flex flex-col h-screen overflow-hidden w-full">
        
        <Header 
          currentView={currentView} 
          setCurrentView={setCurrentView} 
          searchQuery={searchQuery} 
          setSearchQuery={setSearchQuery} 
          notifyCount={waitingAdminCount}
          onMenuClick={handleOpenSidebar}
          onLogout={handleLogout}
          currentUser={currentUser}
        />

        {/* Dynamic Inner Panel View router with security guards */}
        <main className={`flex-1 ${currentView === "chat" ? "h-[calc(100vh-4rem)] overflow-hidden" : "overflow-y-auto"} p-4 md:p-6 mt-16 max-w-full w-full mx-auto flex flex-col`}>
          {!isViewAllowed ? (
            <AccessDenied 
              currentRole={currentUser.role}
              allowedRoles={[]} // custom mapped
              onGoBack={() => {
                const targetView = getFirstAllowedView(userPermissions);
                setCurrentView(targetView);
              }}
            />
          ) : (
            <Suspense fallback={
              <div className="flex items-center justify-center h-full w-full">
                <div className="flex flex-col items-center gap-4">
                  <div className="w-10 h-10 border-4 border-primary/20 border-t-primary rounded-full animate-spin"></div>
                  <span className="text-sm font-medium text-slate-400">Loading module...</span>
                </div>
              </div>
            }>
              {currentView === "dashboard" && <DashboardOverview searchQuery={searchQuery} />}
              {currentView === "audit_logs" && <AuditLogs />}
              {currentView === "error_monitoring" && <SystemAlerts />}
              {currentView === "users" && <UserManagement searchQuery={searchQuery} />}
              {currentView === "role_management" && <RoleManagement searchQuery={searchQuery} />}
              {currentView === "testimonials" && <TestimonialManagement searchQuery={searchQuery} />}
              {currentView === "services" && <ServiceManagement searchQuery={searchQuery} />}
              {currentView === "orders" && <OrderManagement searchQuery={searchQuery} />}
              {currentView === "chat" && <ChatCenter searchQuery={searchQuery} />}
              {currentView === "ai_settings" && <AISettings />}
              {currentView === "analytics" && <AnalyticsView />}
              {currentView === "settings" && (
                <PlatformSettings 
                  theme={theme} 
                  setTheme={setTheme} 
                  hideGeneral={currentUser.role === "Content Manager"} 
                  defaultTab={currentUser.role === "Content Manager" ? "landing" : "general"}
                />
              )}
            </Suspense>
          )}
        </main>

      </div>

    </div>
  );
}

interface AdminLoginProps {
  onSuccess: (user: AdminUser, rememberMe: boolean) => void;
  onBack: () => void;
}

function AdminLogin({ onSuccess, onBack }: AdminLoginProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showForgotModal, setShowForgotModal] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Gagal masuk ke terminal sistem.");
      }

      onSuccess(data.user, rememberMe);
    } catch (err: any) {
      setErrorMsg(err.message || "Koneksi terputus! Gagal menghubungi server otentikasi.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[#0d131f] relative overflow-hidden px-4">
      {/* Dynamic blurred circle background meshes */}
      <div className="absolute w-[500px] h-[500px] rounded-full bg-primary/10 blur-[80px] -top-40 -left-40 pointer-events-none" />
      <div className="absolute w-[400px] h-[400px] rounded-full bg-secondary/10 blur-[90px] -bottom-20 -right-20 pointer-events-none" />
      
      <div className="w-full max-w-md bg-white/5 backdrop-blur-2xl border border-white/15 rounded-3xl p-8 shadow-[0_20px_50px_rgba(0,0,0,0.5)] relative z-10 transition-all select-none text-left">
        {/* Header decoration */}
        <div className="flex flex-col items-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-primary/20 border border-primary/35 flex items-center justify-center mb-4 relative">
            <span className="material-symbols-outlined text-primary text-2xl animate-pulse" style={{ fontVariationSettings: "'FILL' 1" }}>
              security
            </span>
            <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-green-500 rounded-full border-2 border-[#0d131f]"></span>
          </div>
          <h2 className="font-display font-bold text-2xl text-white tracking-tight text-center">Admin Secure Terminal</h2>
          <p className="font-sans text-xs text-slate-400 mt-1.5 text-center">🔐 Masukkan kredensial sistem JokiTugas Sikobae</p>
        </div>

        {errorMsg && (
          <div className="mb-5 p-3.5 rounded-2xl bg-red-500/10 border border-red-500/25 text-red-400 text-xs font-semibold flex items-start gap-2.5 animate-bounce">
            <span className="material-symbols-outlined text-[18px] shrink-0 mt-0.5">error</span>
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-slate-300">Username ID</label>
            <div className="relative">
              <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-[18px]">
                person
              </span>
              <input 
                type="text"
                required
                disabled={isSubmitting}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Contoh: admin, superadmin"
                className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 pl-11 pr-4 focus:bg-white/10 focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all text-sm text-white outline-none placeholder:text-slate-500 h-11"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex justify-between items-center">
              <label className="text-xs font-semibold text-slate-300">Password</label>
              <button 
                type="button" 
                onClick={() => setShowForgotModal(true)}
                className="text-[10px] text-primary hover:underline cursor-pointer"
              >
                Lupa Sandi?
              </button>
            </div>
            <div className="relative">
              <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-[18px]">
                lock
              </span>
              <input 
                type={showPassword ? "text" : "password"}
                required
                disabled={isSubmitting}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-white/5 border border-white/10 rounded-2xl py-3 pl-11 pr-12 focus:bg-white/10 focus:border-primary focus:ring-1 focus:ring-primary/20 transition-all text-sm text-white outline-none placeholder:text-slate-500 h-11"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white transition cursor-pointer"
                title={showPassword ? "Hide password" : "Show password"}
              >
                <span className="material-symbols-outlined text-[18px] select-none">
                  {showPassword ? "visibility_off" : "visibility"}
                </span>
              </button>
            </div>
          </div>

          {/* Remember Me Toggle */}
          <div className="flex items-center gap-2 select-none my-1">
            <input 
              type="checkbox" 
              id="remember_me"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              disabled={isSubmitting}
              className="text-primary bg-white/5 border-white/10 rounded focus:ring-primary cursor-pointer w-4 h-4"
            />
            <label htmlFor="remember_me" className="text-xs text-slate-300 cursor-pointer select-none">
              Ingat Saya di Perangkat ini
            </label>
          </div>

          <button 
            type="submit"
            disabled={isSubmitting}
            className="w-full mt-3 py-3 bg-gradient-to-r from-primary to-secondary rounded-2xl text-white font-bold text-sm shadow-lg hover:shadow-xl transition-all duration-150 active:scale-98 cursor-pointer text-center flex items-center justify-center gap-2 h-11"
          >
            {isSubmitting ? (
              <>
                <span className="material-symbols-outlined text-sm font-bold animate-spin">sync</span>
                <span>Otentikasi Kredensial...</span>
              </>
            ) : (
              <>
                <span className="material-symbols-outlined text-sm font-bold">login</span>
                <span>Authenticate Credentials</span>
              </>
            )}
          </button>

          <button 
            type="button"
            onClick={onBack}
            disabled={isSubmitting}
            className="w-full py-2.5 border border-white/10 hover:bg-white/5 text-slate-300 rounded-2xl text-xs font-semibold transition-all cursor-pointer text-center flex items-center justify-center gap-1.5"
          >
            <span className="material-symbols-outlined text-xs">arrow_back</span>
            <span>Kembali ke Landing Page</span>
          </button>
        </form>
      </div>

      {/* Forgot Password Modal Box */}
      {showForgotModal && (
        <div className="fixed inset-0 bg-[#0c1221]/70 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in text-left">
          <div className="bg-white rounded-[2rem] p-6 md:p-8 max-w-sm w-full shadow-2xl relative border border-slate-100 flex flex-col gap-4 text-[#0F172A]">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-orange-50 border border-orange-100 flex items-center justify-center text-orange-600 shrink-0">
                <span className="material-symbols-outlined font-bold text-lg" style={{ fontVariationSettings: "'FILL' 1" }}>
                  support_agent
                </span>
              </div>
              <div>
                <h3 className="font-display font-extrabold text-base leading-tight">Kebijakan Reset Sandi</h3>
                <p className="text-[10px] text-slate-500 font-medium">Sistem Keamanan Terpadu JokiTugas</p>
              </div>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed font-sans font-medium">
              Untuk melindungi integritas data platform, sandi tidak dapat di-reset secara mandiri melalui internet. 
              Silakan hubungi pihak <span className="font-bold text-[#0F172A] underline">Super Administrator</span> utama Anda, atau ajukan permintaan reset langsung pada tim IT JokiTugas Sikobae.
            </p>

            <div className="p-3 bg-slate-50 border border-slate-150 rounded-2xl text-[11px] leading-relaxed text-slate-600 font-mono">
              <span className="font-bold text-[#0F172A]">Contact Support:</span><br />
              📧 assistance@sikobae.com<br />
              💬 WhatsApp: JokiTugas IT Team
            </div>

            <button
              onClick={() => setShowForgotModal(false)}
              className="w-full mt-2 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl cursor-pointer text-center"
            >
              Mengerti & Tutup
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function FirstPasswordChange({ currentUser, onSucceed }: { currentUser: AdminUser; onSucceed: (updatedUser: AdminUser) => void }) {
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPwd1, setShowPwd1] = useState(false);
  const [showPwd2, setShowPwd2] = useState(false);

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!oldPassword || !newPassword || !confirmPassword) {
      setError("Seluruh kolom wajib diisi.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Konfirmasi password baru tidak sesuai.");
      return;
    }
    if (newPassword.length < 5) {
      setError("Keamanan Rendah: Password baru minimal harus terdiri dari 5 karakter.");
      return;
    }
    if (newPassword === oldPassword) {
      setError("Password baru tidak boleh sama dengan password default.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: currentUser.username,
          oldPassword,
          newPassword
        })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal memperbarui sandi.");
      }
      onSucceed(data.user);
    } catch (err: any) {
      setError(err.message || "Terdapat kesalahan, silakan ulangi.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-[#0F172A] relative overflow-hidden px-4 text-left select-none font-sans">
      <div className="absolute w-[500px] h-[500px] rounded-full bg-primary/10 blur-[80px] -top-40 -left-40 pointer-events-none" />
      
      <div className="w-full max-w-md bg-[#172554]/95 border border-primary/25 rounded-[2rem] p-8 shadow-2xl relative z-10 text-white">
        <div className="flex flex-col items-center mb-6 text-center">
          <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-center justify-center mb-3 text-amber-500">
            <span className="material-symbols-outlined text-2xl animate-bounce">published_with_changes</span>
          </div>
          <h3 className="text-xl font-display font-extrabold text-white tracking-tight">Sandi Pertama Wajib Diubah!</h3>
          <p className="text-xs text-slate-400 mt-2 max-w-xs leading-relaxed">
            Sesuai kebijakan kepatuhan keamanan tinggi, Anda wajib memperbarui password default sebelum mengakses panel administrasi utama.
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3.5 rounded-xl bg-red-500/10 border border-red-500/25 text-red-400 text-xs font-semibold flex items-start gap-2">
            <span className="material-symbols-outlined text-[16px] shrink-0 mt-0.5 animate-pulse">error</span>
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleUpdate} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-slate-300">Sandi Pertama (Password Default)</label>
            <div className="relative">
              <input
                type={showPwd1 ? "text" : "password"}
                required
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
                placeholder="Sandi default Anda (e.g. superadmin123)"
                className="w-full bg-white/5 border border-white/10 rounded-xl py-3 pl-4 pr-10 focus:bg-white/10 focus:border-primary transition text-xs text-white outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPwd1(!showPwd1)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              >
                <span className="material-symbols-outlined text-base">
                  {showPwd1 ? "visibility_off" : "visibility"}
                </span>
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-slate-300">Sandi Baru (New Password)</label>
            <div className="relative">
              <input
                type={showPwd2 ? "text" : "password"}
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Minimal 5 karakter unik"
                className="w-full bg-white/5 border border-white/10 rounded-xl py-3 pl-4 pr-10 focus:bg-white/10 focus:border-primary transition text-xs text-white outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPwd2(!showPwd2)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
              >
                <span className="material-symbols-outlined text-base">
                  {showPwd2 ? "visibility_off" : "visibility"}
                </span>
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-slate-300">Ulangi Sandi Baru (Confirm New Password)</label>
            <input
              type="password"
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Ulangi kembali Sandi Baru di atas"
              className="w-full bg-white/5 border border-white/10 rounded-xl py-3 px-4 focus:bg-white/10 focus:border-primary transition text-xs text-white outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-gradient-to-r from-primary to-indigo-500 text-white text-xs font-extrabold rounded-xl shadow-md hover:shadow-lg transition-all text-center mt-2 flex items-center justify-center gap-2 cursor-pointer"
          >
            {loading ? (
              <span className="material-symbols-outlined text-xs animate-spin">sync</span>
            ) : null}
            <span>Perbarui Sandi & Masuk Dashboard</span>
          </button>
        </form>
      </div>
    </div>
  );
}
