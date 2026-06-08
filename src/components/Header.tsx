import React, { Dispatch, SetStateAction } from "react";
import { AdminUser } from "../types";

interface HeaderProps {
  currentView: string;
  setCurrentView: Dispatch<SetStateAction<string>>;
  searchQuery: string;
  setSearchQuery: (q: string) => void;
  notifyCount?: number;
  onMenuClick: () => void;
  onLogout: () => void;
  currentUser?: AdminUser | null;
}

const Header = React.memo(function Header({ 
  currentView, 
  setCurrentView, 
  searchQuery, 
  setSearchQuery, 
  notifyCount = 2,
  onMenuClick,
  onLogout,
  currentUser
}: HeaderProps) {
  // Translate view IDs to human-readable labels
  const getViewLabel = () => {
    switch (currentView) {
      case "dashboard":
        return "Dashboard Overview";
      case "users":
        return "User Management";
      case "services":
        return "Service Management";
      case "orders":
        return "Order Management";
      case "testimonials":
        return "Testimonials Curating";
      case "chat":
        return "Chat Support Center";
      case "ai_settings":
        return "AI Copilot Settings";
      case "analytics":
        return "Platform Analytics";
      case "settings":
        return "Platform Settings";
      default:
        return "Sikobae Portal";
    }
  };

  return (
    <header className="fixed top-0 right-0 left-0 lg:left-64 backdrop-blur-xl border-b border-[#c1c7d3]/30 shadow-sm z-30 flex justify-between items-center h-16 px-4 md:px-6 bg-white/70 dark:bg-inverse-surface/70">
      
      <div className="flex items-center gap-2 flex-1 max-w-sm">
        {/* Mobile Hamburger menu */}
        <button 
          onClick={onMenuClick}
          className="lg:hidden p-2 -ml-2 text-on-surface-variant hover:text-primary rounded-full hover:bg-slate-150 transition-all cursor-pointer mr-1 shrink-0 flex items-center justify-center"
        >
          <span className="material-symbols-outlined text-2xl">menu</span>
        </button>

        {/* Search operations with live syncing */}
        <div className="relative group w-full">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline group-focus-within:text-primary transition-colors text-lg">
            search
          </span>
          <input 
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-surface-container-low border border-[#c1c7d3]/40 text-on-surface text-xs rounded-full py-2 pl-9 pr-4 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all font-sans placeholder:text-outline/70"
            placeholder={`Search ${getViewLabel().toLowerCase()}...`}
          />
        </div>
      </div>

      {/* Right operations (Notifications, settings, profile dropdown) */}
      <div className="flex items-center gap-3 md:gap-4 shrink-0">
        
        {/* Dynamic notify ring */}
        <button 
          onClick={() => setCurrentView("chat")}
          className="relative p-2 text-on-surface-variant hover:text-primary rounded-full hover:bg-slate-50 transition-all cursor-pointer"
          title="Chat Center"
        >
          <span className="material-symbols-outlined text-xl">notifications</span>
          {notifyCount > 0 && (
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-error rounded-full border border-white"></span>
          )}
        </button>

        <button 
          onClick={() => setCurrentView("settings")}
          className="p-2 text-on-surface-variant hover:text-primary rounded-full hover:bg-slate-50 transition-all cursor-pointer"
          title="Settings"
        >
          <span className="material-symbols-outlined text-xl">settings</span>
        </button>

        <div className="h-8 w-px bg-outline-variant/30 hidden sm:block"></div>

        {/* Profile Dropdown Card */}
        <div className="relative group/profile flex items-center gap-2 md:gap-3 cursor-pointer">
          <img 
            src="https://lh3.googleusercontent.com/aida-public/AB6AXuBZTIF4vheRTNs5uaxxOakd-cKyYFO1I4aXv4wZrsubz0UGOycGDHBBEXeapHKlRW3tXEdRy69N2LdsXvoG1JANSJvnuTDnq1NQtsKCo_rUztTkkzYUYh9-xjuTdtCvq67MZ3b2w3sM2QCJ6-5epr6kclv16i6kXisSPU6DAu_4etcDxjsO7IqsnZmr7-nM9U4Nv4bvDxtT71lc4_KvPiSYgPcr0Mszlhs7dHo-lRepF6i3VupJ9KgIxJOlTbnxCBSmQEbr_F23g"
            alt="Admin user avatar" 
            className="w-8 h-8 md:w-9 h-9 rounded-full object-cover border-2 border-transparent group-hover/profile:border-primary transition-all shadow-sm shrink-0"
            referrerPolicy="no-referrer"
          />
          <div className="flex flex-col select-none hidden md:flex text-left">
            <span className="text-xs font-semibold text-on-surface leading-tight">{currentUser?.name || "Admin Sikobae"}</span>
            <span className="text-[10px] text-on-surface-variant font-medium">{currentUser?.role || "Administrator"}</span>
          </div>

          {/* Quick Dropdown on hover/click to make sure logout is ALWAYS visible */}
          <div className="absolute right-0 top-full pt-2 opacity-0 scale-95 pointer-events-none group-hover/profile:opacity-100 group-hover/profile:scale-100 group-hover/profile:pointer-events-auto transition-all duration-150 z-50">
            <div className="bg-white rounded-2xl p-2 shadow-xl border border-slate-100 w-52">
              <div className="px-3 py-2 border-b border-slate-100 text-left">
                <p className="text-xs font-bold text-on-surface">{currentUser?.name || "Admin Sikobae"}</p>
                <p className="text-[10px] text-on-surface-variant truncate">{currentUser?.email || "admin@sikobae.com"}</p>
              </div>
              <button 
                onClick={onLogout}
                className="w-full mt-1 px-3 py-2 text-left rounded-xl hover:bg-error-container/10 text-error font-bold text-xs flex items-center gap-2 transition"
              >
                <span className="material-symbols-outlined text-[16px]">logout</span>
                Logout Access
              </button>
            </div>
          </div>
        </div>

      </div>

    </header>
  );
});

export default Header;
