import React, { useState, useEffect } from "react";
import { Role, RolePermissions } from "../types";

const ALL_PERMISSION_KEYS: { key: keyof RolePermissions; label: string; group: string; icon: string }[] = [
  { key: "dashboard", label: "Dashboard Overview", group: "Navigasi Menu", icon: "dashboard" },
  { key: "users", label: "User Management", group: "Navigasi Menu", icon: "group" },
  { key: "services", label: "Service Management", group: "Navigasi Menu", icon: "design_services" },
  { key: "orders", label: "Order Management", group: "Navigasi Menu", icon: "shopping_bag" },
  { key: "testimonials", label: "Testimonials Management", group: "Navigasi Menu", icon: "reviews" },
  { key: "chat", label: "Chat Center Interaction", group: "Navigasi Menu", icon: "forum" },
  { key: "ai_settings", label: "AI Sikobae (Assistant)", group: "Navigasi Menu", icon: "smart_toy" },
  { key: "analytics", label: "Analytics Dashboard", group: "Navigasi Menu", icon: "trending_up" },
  { key: "settings", label: "General Settings Page", group: "Navigasi Menu", icon: "settings" },
  { key: "landing_page_editor", label: "Landing Page Editor", group: "Sistem & Konten", icon: "palette" },
  { key: "theme_manager", label: "Theme Manager Switcher", group: "Sistem & Konten", icon: "style" },
  { key: "export_xlsx", label: "Export XLSX Reports", group: "Aksi Keamanan", icon: "download" },
  { key: "view_logs", label: "View Audit Activity Logs", group: "Aksi Keamanan", icon: "receipt_long" },
  { key: "delete_data", label: "Delete Platform Data", group: "Aksi Keamanan", icon: "delete_forever" },
  { key: "manage_roles", label: "Manage Roles & Permissions", group: "Aksi Keamanan", icon: "security" },
];

const DEFAULT_BLANK_PERMISSIONS: RolePermissions = {
  dashboard: false,
  users: false,
  services: false,
  orders: false,
  testimonials: false,
  chat: false,
  ai_settings: false,
  analytics: false,
  settings: false,
  landing_page_editor: false,
  theme_manager: false,
  export_xlsx: false,
  view_logs: false,
  delete_data: false,
  manage_roles: false,
};

export default function RoleManagement({ searchQuery }: { searchQuery: string }) {
  const [roles, setRoles] = useState<Role[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // Modal control states
  const [showRoleModal, setShowRoleModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [oldRoleName, setOldRoleName] = useState("");
  const [roleName, setRoleName] = useState("");
  const [permissions, setPermissions] = useState<RolePermissions>({ ...DEFAULT_BLANK_PERMISSIONS });

  // Load backend roles
  const loadRoles = async () => {
    setIsLoading(true);
    try {
      const response = await fetch("/api/roles");
      if (response.ok) {
        const data = await response.json();
        setRoles(data);
      } else {
        throw new Error("Gagal memuat daftar peran.");
      }
    } catch (err: any) {
      setErrorMsg(err.message || "Kesalahan mendownload data role matriks.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadRoles();
  }, []);

  const handleCheckboxChange = (key: keyof RolePermissions) => {
    setPermissions((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleSelectGroup = (group: string, state: boolean) => {
    const keysToUpdate = ALL_PERMISSION_KEYS.filter((p) => p.group === group).map((p) => p.key);
    setPermissions((prev) => {
      const updated = { ...prev };
      keysToUpdate.forEach((k) => {
        updated[k] = state;
      });
      return updated;
    });
  };

  const showFeedback = (type: "success" | "error", text: string) => {
    if (type === "success") {
      setSuccessMsg(text);
      setTimeout(() => setSuccessMsg(""), 4000);
    } else {
      setErrorMsg(text);
      setTimeout(() => setErrorMsg(""), 4000);
    }
  };

  const handleOpenCreate = () => {
    setIsEditing(false);
    setOldRoleName("");
    setRoleName("");
    setPermissions({ ...DEFAULT_BLANK_PERMISSIONS });
    setShowRoleModal(true);
  };

  const handleOpenEdit = (role: Role) => {
    setIsEditing(true);
    setOldRoleName(role.name);
    setRoleName(role.name);
    // Fill safe values ensuring compatibility in case new keys exist
    setPermissions({
      ...DEFAULT_BLANK_PERMISSIONS,
      ...role.permissions,
    });
    setShowRoleModal(true);
  };

  const handleCloneRole = (role: Role) => {
    setIsEditing(false);
    setOldRoleName("");
    setRoleName(`${role.name} Copy`);
    setPermissions({
      ...DEFAULT_BLANK_PERMISSIONS,
      ...role.permissions,
    });
    setShowRoleModal(true);
  };

  const handleDeleteRole = async (name: string) => {
    if (name.toLowerCase() === "super admin") {
      alert("Izin Ditolak: Peran 'Super Admin' dilindungi oleh sistem.");
      return;
    }
    if (!confirm(`Apakah Anda yakin ingin menghapus peran "${name}"? Seluruh user dengan peran ini akan kehilangan akses.`)) {
      return;
    }

    try {
      const res = await fetch(`/api/roles/${encodeURIComponent(name)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal menghapus peran.");
      }
      showFeedback("success", `Sukses menghapus peran "${name}" dari sistem.`);
      loadRoles();
    } catch (err: any) {
      showFeedback("error", err.message || "Gagal menghubungi server.");
    }
  };

  const handleSaveRole = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!roleName.trim()) {
      alert("Nama peran tidak boleh kosong.");
      return;
    }

    const payload = isEditing
      ? { oldName: oldRoleName, newName: roleName.trim(), permissions }
      : { name: roleName.trim(), permissions };

    try {
      const url = "/api/roles";
      const method = isEditing ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Gagal menyimpan peran.");
      }

      showFeedback("success", `Berhasil menyimpan peran "${roleName.trim()}"`);
      setShowRoleModal(false);
      loadRoles();
    } catch (err: any) {
      alert(err.message || "Gagal menghubungi server database.");
    }
  };

  const filteredRoles = roles.filter((r) =>
    r.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="flex flex-col gap-6 w-full animate-fade-in font-sans text-left">
      {/* Header section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-display font-extrabold text-on-surface">🔐 Role & Permission Management</h2>
          <p className="text-sm text-on-surface-variant mt-1 font-medium">
            Kelola matriks hak akses secara dinamis. Buat peran baru, aktifkan checkbox izin menu, dan sesuaikan kebijakan sistem dengan kepatuhan tinggi.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={loadRoles}
            className="px-5 py-2.5 bg-surface-container-lowest text-on-surface border border-outline-variant/30 rounded-full text-xs font-semibold flex items-center gap-2 hover:bg-slate-50 transition shadow-sm cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">refresh</span>
            Refresh State Matrix
          </button>

          <button
            onClick={handleOpenCreate}
            className="px-5 py-2.5 bg-gradient-to-r from-primary to-secondary text-white rounded-full text-xs font-semibold flex items-center gap-2 shadow-md hover:shadow-lg transition-transform hover:scale-102 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">add_moderator</span>
            Create Custom Role
          </button>
        </div>
      </div>

      {/* Feedbacks */}
      {successMsg && (
        <div className="p-4 bg-emerald-50 text-emerald-800 rounded-2xl border border-emerald-100 flex items-center gap-3 text-xs font-semibold animate-bounce">
          <span className="material-symbols-outlined text-emerald-600">check_circle</span>
          <span>{successMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 bg-red-50 text-red-800 rounded-2xl border border-red-100 flex items-center gap-3 text-xs font-semibold animate-shake">
          <span className="material-symbols-outlined text-red-600">error</span>
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Roles List Card view */}
      <div className="bg-white rounded-3xl border border-[#c1c7d3]/20 shadow-[0px_15px_40px_rgba(51,65,85,0.03)] overflow-hidden">
        <div className="p-6 border-b border-slate-100 bg-slate-50/60 flex justify-between items-center">
          <h3 className="text-sm font-bold text-on-surface">Terdaftar ({filteredRoles.length} Peran Otentikasi)</h3>
          <span className="text-[10px] bg-slate-200/70 text-slate-600 font-extrabold px-2.5 py-1 rounded-full uppercase tracking-wider">
            SaaS Security Active
          </span>
        </div>

        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <span className="material-symbols-outlined text-slate-300 text-[48px] animate-spin">sync</span>
            <p className="text-xs text-on-surface-variant font-medium">Menghubungi server otentikasi...</p>
          </div>
        ) : filteredRoles.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center p-8">
            <span className="material-symbols-outlined text-slate-300 text-[60px] mb-4">lock_open</span>
            <h4 className="text-base font-bold text-slate-700">Tidak ada peran yang ditemukan</h4>
            <p className="text-xs text-slate-400 mt-1 max-w-xs">Silakan buat peran baru di tombol kanan atas.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 p-6">
            {filteredRoles.map((role) => {
              const activeCount = Object.values(role.permissions).filter(Boolean).length;
              const totalCount = Object.keys(DEFAULT_BLANK_PERMISSIONS).length;

              // Check specific protection
              const isDefaultPro = ["super admin", "admin", "customer service", "content manager"].includes(
                role.name.toLowerCase()
              );

              return (
                <div
                  key={role.name}
                  className="bg-slate-50/60 border border-slate-150/85 hover:border-slate-300/90 rounded-2xl p-5 hover:shadow-xl hover:bg-white transition-all flex flex-col justify-between gap-4 group"
                >
                  <div className="flex flex-col gap-2.5">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2">
                        <span className="material-symbols-outlined text-primary text-xl select-none">
                          {role.name.toLowerCase() === "super admin" ? "local_police" : "verified_user"}
                        </span>
                        <h4 className="font-display font-extrabold text-[#0F172A] text-sm group-hover:text-primary transition-colors">
                          {role.name}
                        </h4>
                      </div>
                      
                      {isDefaultPro ? (
                        <span className="bg-slate-100 text-slate-500 font-bold text-[9px] uppercase tracking-wider px-2 py-0.5 rounded border border-slate-200">
                          System Default
                        </span>
                      ) : (
                        <span className="bg-blue-100 text-blue-700 font-bold text-[9px] uppercase tracking-wider px-2 py-0.5 rounded border border-blue-200">
                          Custom Role
                        </span>
                      )}
                    </div>

                    <p className="text-[11px] text-slate-500 leading-normal font-sans font-medium">
                      Memiliki hak akses dinamis sebesar <span className="font-extrabold text-[#0F172A]">{activeCount} dari {totalCount}</span> fungsionalitas sistem.
                    </p>

                    <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden mt-1">
                      <div
                        className="h-full bg-gradient-to-r from-primary to-secondary rounded-full transition-all duration-300"
                        style={{ width: `${(activeCount / totalCount) * 100}%` }}
                      />
                    </div>
                  </div>

                  {/* Active chip tags pre-check */}
                  <div className="flex flex-wrap gap-1 max-h-[85px] overflow-y-auto pr-1">
                    {ALL_PERMISSION_KEYS.map((pk) => {
                      const enabled = !!role.permissions[pk.key];
                      if (!enabled) return null;
                      return (
                        <span
                          key={pk.key}
                          className="bg-white/90 text-slate-600 text-[9px] px-2 py-0.5 rounded border border-slate-200/90 font-medium flex items-center gap-1 shrink-0"
                        >
                          <span className="material-symbols-outlined text-[10px] text-emerald-500 font-extrabold">check</span>
                          {pk.label}
                        </span>
                      );
                    })}
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-150 pt-3.5 mt-1 select-none">
                    <button
                      onClick={() => handleCloneRole(role)}
                      className="text-[11px] text-slate-500 hover:text-indigo-600 hover:underline flex items-center gap-1 font-bold cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-sm font-bold">content_copy</span>
                      Clone Role
                    </button>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleOpenEdit(role)}
                        className="p-1.5 px-3 bg-white hover:bg-primary hover:text-white rounded-lg border border-slate-200 group-hover:border-slate-300 text-xs font-semibold text-slate-600 transition flex items-center gap-1.5 cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[13px]">tune</span>
                        Permissions
                      </button>

                      {role.name.toLowerCase() !== "super admin" && (
                        <button
                          onClick={() => handleDeleteRole(role.name)}
                          className="p-1 px-2.5 text-slate-400 hover:text-error hover:bg-error-container/20 rounded-lg transition-colors cursor-pointer"
                          title="Hapus Hak Peran"
                        >
                          <span className="material-symbols-outlined text-base">delete</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* MATRIX CONFIGURATION MODAL */}
      {showRoleModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center">
          <div className="absolute inset-0 bg-on-surface/30 backdrop-blur-xs" onClick={() => setShowRoleModal(false)}></div>
          <div className="relative bg-white rounded-[2.5rem] w-full max-w-4xl max-h-[90vh] overflow-hidden p-8 shadow-2xl border border-slate-100 z-10 animate-fade-in flex flex-col gap-6 text-left">
            
            <div className="flex items-start justify-between border-b border-slate-100 pb-4">
              <div>
                <h3 className="text-xl font-display font-extrabold text-on-surface">
                  {isEditing ? "Matriks Hak Akses Peran" : "Buat Peran Otorisasi Baru"}
                </h3>
                <p className="text-xs text-on-surface-variant mt-1 font-medium">
                  Konfigurasikan perizinan granular menggunakan checkbox checkbox di bawah.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowRoleModal(false)}
                className="w-8 h-8 rounded-full bg-slate-50 hover:bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-700 transition cursor-pointer"
              >
                <span className="material-symbols-outlined text-lg">close</span>
              </button>
            </div>

            <form onSubmit={handleSaveRole} className="flex-1 flex flex-col gap-6 overflow-hidden">
              {/* Role Name Input Column */}
              <div className="flex flex-col gap-1.5 shrink-0">
                <label className="text-xs font-bold text-[#0F172A] flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-sm text-slate-500">branding_watermark</span>
                  Nama Peran (Role Name)
                </label>
                <input
                  type="text"
                  required
                  disabled={isEditing && oldRoleName.toLowerCase() === "super admin"}
                  value={roleName}
                  onChange={(e) => setRoleName(e.target.value)}
                  className="bg-slate-50 border border-slate-200 rounded-xl py-3 px-4 focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary/20 transition text-xs text-on-surface outline-none max-w-md font-bold text-[#0F172A] tracking-wide"
                  placeholder="Contoh: Marketing SMM, Finance Auditor, QA Team"
                />
                {isEditing && oldRoleName.toLowerCase() === "super admin" && (
                  <p className="text-[10px] text-amber-600 font-semibold italic">Nama peran 'Super Admin' dilindungi sistem dan tidak dapat dirubah.</p>
                )}
              </div>

              {/* Dynamic Checklist Grid Container */}
              <div className="flex-1 overflow-y-auto pr-2 flex flex-col gap-6">
                {/* Visual grouping of permission attributes */}
                {["Navigasi Menu", "Sistem & Konten", "Aksi Keamanan"].map((groupName) => {
                  const filtered = ALL_PERMISSION_KEYS.filter((p) => p.group === groupName);
                  const isAllChecked = filtered.every((p) => !!permissions[p.key]);

                  return (
                    <div key={groupName} className="p-5 bg-slate-50/60 border border-slate-150 rounded-2xl flex flex-col gap-4">
                      {/* Sub-header inside grouping box */}
                      <div className="flex items-center justify-between border-b border-slate-200/65 pb-2 select-none">
                        <div className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full bg-primary" />
                          <h4 className="text-xs font-extrabold text-[#0F172A] tracking-wider uppercase">{groupName}</h4>
                        </div>

                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => handleSelectGroup(groupName, true)}
                            className="text-[10px] text-primary hover:underline font-bold cursor-pointer"
                          >
                            Pilih Semua
                          </button>
                          <span className="text-slate-350 text-[10px] font-light">|</span>
                          <button
                            type="button"
                            onClick={() => handleSelectGroup(groupName, false)}
                            className="text-[10px] text-slate-500 hover:underline font-bold cursor-pointer"
                          >
                            Nihilkan
                          </button>
                        </div>
                      </div>

                      {/* Main checklist list */}
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {filtered.map((perm) => (
                          <div
                            key={perm.key}
                            onClick={() => handleCheckboxChange(perm.key)}
                            className={`flex items-start gap-3 p-3.5 rounded-xl border transition-all cursor-pointer select-none ${
                              permissions[perm.key]
                                ? "bg-white border-primary/45 shadow-sm"
                                : "bg-white/50 border-slate-150 hover:bg-slate-100/50"
                            }`}
                          >
                            <div className="flex items-center shrink-0 h-5">
                              <input
                                type="checkbox"
                                checked={!!permissions[perm.key]}
                                onChange={() => {}} // Handle on click div
                                className="w-4 h-4 rounded text-primary focus:ring-primary border-slate-300 cursor-pointer"
                              />
                            </div>

                            <div className="flex flex-col gap-0.5 text-left leading-snug">
                              <span className="text-xs font-bold text-[#0F172A] flex items-center gap-1.5">
                                <span className="material-symbols-outlined text-[15px] text-slate-400">{perm.icon}</span>
                                {perm.label}
                              </span>
                              <span className="text-[10px] text-slate-400 font-medium font-sans">
                                Atribut otentikasi kunci ({perm.key})
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Action feet buttons */}
              <div className="flex items-center justify-end gap-3 pt-5 border-t border-slate-100 shrink-0 select-none">
                <button
                  type="button"
                  onClick={() => setShowRoleModal(false)}
                  className="px-6 py-3 bg-slate-100 hover:bg-slate-150 text-slate-600 rounded-full text-xs font-semibold transition cursor-pointer"
                >
                  Cancel & Close
                </button>
                <button
                  type="submit"
                  className="px-7 py-3 bg-gradient-to-r from-primary to-secondary text-white rounded-full text-xs font-bold shadow-md hover:shadow-lg transition-all transform hover:scale-[1.01] cursor-pointer"
                >
                  {isEditing ? "Simpan Matriks Otorisasi" : "Daftarkan Peran Baru"}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
}
