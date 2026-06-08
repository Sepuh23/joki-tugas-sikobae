import React, { Dispatch, SetStateAction, useState, useEffect } from "react";

interface SidebarProps {
  currentView: string;
  setCurrentView: Dispatch<SetStateAction<string>>;
  notifyCount?: number;
  onLogout?: () => void;
  isOpen?: boolean;
  onClose?: () => void;
  userRole?: string;
  userPermissions?: Record<string, boolean>;
}

const Sidebar = React.memo(function Sidebar({ 
  currentView, 
  setCurrentView, 
  notifyCount = 2, 
  onLogout,
  isOpen = false,
  onClose,
  userRole = "Super Admin",
  userPermissions
}: SidebarProps) {
  const [siteBrand, setSiteBrand] = useState({
    websiteName: "Sikobae",
    logo: "spa"
  });

  useEffect(() => {
    fetch("/api/settings")
      .then(res => res.json())
      .then(data => {
        if (data && data.websiteName) {
          setSiteBrand({
            websiteName: data.websiteName,
            logo: data.logo || "spa"
          });
        }
      })
      .catch(err => console.error("Error loading sidebar settings", err));
  }, [currentView]);
  const rawMenuItems = [
    { id: "dashboard", label: "Dashboard", symbol: "dashboard", permissionKey: "dashboard" },
    { id: "users", label: "User Management", symbol: "group", permissionKey: "users" },
    { id: "role_management", label: "Role Management", symbol: "security", permissionKey: "manage_roles" },
    { id: "services", label: "Service Management", symbol: "design_services", permissionKey: "services" },
    { id: "orders", label: "Order Management", symbol: "shopping_bag", permissionKey: "orders" },
    { id: "testimonials", label: "Testimonials", symbol: "star", permissionKey: "testimonials" },
    { id: "chat", label: "Chat Center", symbol: "forum", badge: notifyCount, permissionKey: "chat" },
    { id: "ai_settings", label: "AI Settings", symbol: "smart_toy", permissionKey: "ai_settings" },
    { id: "analytics", label: "Analytics", symbol: "trending_up", permissionKey: "analytics" },
    { id: "audit_logs", label: "Audit Logs", symbol: "page_control", permissionKey: "audit_logs" },
    { id: "error_monitoring", label: "Error Monitoring", symbol: "monitor_heart", permissionKey: "error_monitoring" },
    { id: "settings", label: userRole === "Content Manager" ? "Landing Page" : "Settings", symbol: userRole === "Content Manager" ? "palette" : "settings", permissionKey: "settings" },
  ];

  const menuItems = rawMenuItems.filter(item => {
    if (!userPermissions) return true;
    return !!userPermissions[item.permissionKey];
  });

  return (
    <>
      {/* Mobile background overlay */}
      {isOpen && (
        <div 
          onClick={onClose} 
          className="lg:hidden fixed inset-0 bg-[#0d131f]/30 backdrop-blur-xs z-40 transition-opacity duration-300"
        />
      )}

      <aside className={`h-screen w-64 fixed left-0 top-0 bg-white/90 dark:bg-inverse-surface/90 backdrop-blur-xl border-r border-[#c1c7d3]/20 shadow-[0px_10px_30px_rgba(51,65,85,0.05)] flex flex-col py-6 px-4 z-45 transition-transform duration-300 lg:translate-x-0 ${isOpen ? "translate-x-0" : "-translate-x-full"}`}>
        
        {/* Brand logo header with close button on mobile */}
        <div className="mb-8 px-2 flex items-center justify-between select-none">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-primary-container/10 border border-primary/20 overflow-hidden flex items-center justify-center shrink-0">
              {siteBrand.logo && (siteBrand.logo.startsWith("data:") || siteBrand.logo.startsWith("http")) ? (
                <img 
                  src={siteBrand.logo} 
                  alt="Site Logo" 
                  className="w-full h-full object-contain p-1"
                />
              ) : (
                <span className="material-symbols-outlined text-primary text-xl font-bold" style={{ fontVariationSettings: "'FILL' 1" }}>
                  {siteBrand.logo || "spa"}
                </span>
              )}
            </div>
            <div>
              <h1 className="font-display font-extrabold text-[#0D1B2A] dark:text-white text-xs leading-tight truncate max-w-[120px]" title={siteBrand.websiteName}>
                {siteBrand.websiteName}
              </h1>
              <p className="font-sans text-[10px] text-on-surface-variant font-medium tracking-wide">Premium SaaS Admin</p>
            </div>
          </div>

          <button 
            onClick={onClose}
            className="lg:hidden p-1 text-on-surface-variant hover:bg-slate-100 rounded-full select-none flex items-center justify-center"
            title="Tutup Menu"
          >
            <span className="material-symbols-outlined text-xl">close</span>
          </button>
        </div>

        {/* Scrollable Tabs Navigation */}
        <nav className="flex-1 flex flex-col gap-1 overflow-y-auto pr-1 select-none scrollbar-thin">
          {menuItems.map((item) => {
            const isActive = currentView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setCurrentView(item.id);
                  if (onClose) onClose();
                }}
                className={`flex items-center justify-between w-full text-left px-3 py-2.5 rounded-xl transition-all font-sans text-xs font-semibold cursor-pointer shrink-0 ${
                  isActive
                    ? "text-primary bg-primary-container/10 border-r-4 border-primary font-bold"
                    : "text-on-surface-variant hover:bg-primary-container/15 hover:text-primary"
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span 
                    className="material-symbols-outlined text-[18px] transition-transform duration-150"
                    style={{ fontVariationSettings: isActive ? "'FILL' 1" : "'FILL' 0" }}
                  >
                    {item.symbol}
                  </span>
                  <span>{item.label}</span>
                </div>
                
                {item.badge && item.badge > 0 ? (
                  <span className="bg-primary text-white text-[9px] font-black px-1.5 py-0.5 rounded-full">
                    {item.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>

        {/* Footer operations - Always fully visible and static */}
        <div className="mt-8 flex flex-col gap-1.5 pt-4 border-t border-[#c1c7d3]/20 shrink-0">
          <button className="w-full py-2.5 px-3 bg-gradient-to-r from-primary to-secondary rounded-full text-white font-bold text-xs shadow-md hover:shadow-lg transition-transform active:scale-97 cursor-pointer">
            Upgrade to Enterprise
          </button>

          <button 
            onClick={() => {
              setCurrentView("settings");
              if (onClose) onClose();
            }}
            className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl text-on-surface-variant hover:bg-surface-container-high transition-colors text-xs font-medium select-none cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">help</span>
            <span>Help Center</span>
          </button>

          <button 
            onClick={() => {
              if (onLogout) {
                onLogout();
              } else {
                setCurrentView("public");
              }
            }}
            className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl text-error hover:bg-error-container/20 transition-colors text-xs font-bold cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]">logout</span>
            <span>Logout to Landing</span>
          </button>
        </div>
      </aside>
    </>
  );
});

export default Sidebar;
