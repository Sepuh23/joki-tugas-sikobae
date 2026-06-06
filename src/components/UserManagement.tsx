import React, { useState, useEffect } from "react";

interface AdminUser {
  id: string;
  name: string;
  username: string;
  email: string;
  password?: string;
  role: string;
  status: "active" | "inactive";
  lastLogin: string;
  createdDate: string;
}

export default function UserManagement({ searchQuery }: { searchQuery: string }) {
  const [adminList, setAdminList] = useState<AdminUser[]>([]);
  const [roleList, setRoleList] = useState<{ name: string; permissions: any }[]>([]);
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [isLoading, setIsLoading] = useState(true);

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [currentId, setCurrentId] = useState("");
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("Admin");
  const [status, setStatus] = useState<"active" | "inactive">("active");
  const [errors, setErrors] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const loadAdmins = () => {
    setIsLoading(true);
    fetch("/api/users")
      .then((res) => res.json())
      .then((data) => setAdminList(data))
      .catch((e) => console.error("Error loading administrative records", e))
      .finally(() => setIsLoading(false));
  };

  const loadRoles = () => {
    fetch("/api/roles")
      .then((res) => res.json())
      .then((data) => {
        setRoleList(data);
        if (data.length > 0 && !role) {
          setRole(data[0].name);
        }
      })
      .catch((e) => console.error("Error loading dynamic roles list", e));
  };

  useEffect(() => {
    loadAdmins();
    loadRoles();
  }, []);

  const handleOpenAdd = () => {
    setIsEditing(false);
    setCurrentId("");
    setName("");
    setUsername("");
    setEmail("");
    setPassword("");
    setRole("Admin");
    setStatus("active");
    setErrors("");
    setShowModal(true);
  };

  const handleOpenEdit = (usr: AdminUser) => {
    setIsEditing(true);
    setCurrentId(usr.id);
    setName(usr.name);
    setUsername(usr.username);
    setEmail(usr.email);
    setPassword(usr.password || "password123");
    setRole(usr.role);
    setStatus(usr.status);
    setErrors("");
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors("");

    if (!name.trim() || !username.trim() || !email.trim()) {
      setErrors("Full Name, Username, dan Email address wajib diisi.");
      return;
    }

    const payload = {
      name: name.trim(),
      username: username.trim(),
      email: email.trim(),
      password: password || "password123",
      role,
      status,
    };

    try {
      const url = isEditing ? `/api/users/${currentId}` : "/api/users";
      const method = isEditing ? "PUT" : "POST";

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error("Gagal menyimpan akun administratif.");
      }

      setShowModal(false);
      loadAdmins();
    } catch (err: any) {
      setErrors(err.message || "Terjadi kesalahan koneksi database.");
    }
  };

  const handleDelete = async (id: string, fullName: string) => {
    if (!confirm(`Apakah Anda yakin ingin menghapus akses administrator: ${fullName}?`)) {
      return;
    }

    try {
      const response = await fetch(`/api/users/${id}`, {
        method: "DELETE",
      });
      if (response.ok) {
        loadAdmins();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleToggleStatus = async (usr: AdminUser) => {
    const nextStatus = usr.status === "active" ? "inactive" : "active";
    try {
      const response = await fetch(`/api/users/${usr.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (response.ok) {
        loadAdmins();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleResetPassword = async (usr: AdminUser) => {
    const newPass = prompt(`Masukkan password baru untuk ${usr.name}:`, "password123");
    if (newPass === null) return;
    if (!newPass.trim()) {
      alert("Password baru tidak boleh kosong.");
      return;
    }

    try {
      const response = await fetch(`/api/users/${usr.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: newPass.trim() }),
      });
      if (response.ok) {
        alert(`Sandi akun ${usr.name} berhasil diubah.`);
        loadAdmins();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const filteredAdmins = adminList.filter((usr) => {
    const matchesSearch =
      usr.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      usr.username.toLowerCase().includes(searchQuery.toLowerCase()) ||
      usr.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      usr.id.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesRole = roleFilter === "all" || usr.role === roleFilter;
    const matchesStatus = statusFilter === "all" || usr.status === statusFilter;

    return matchesSearch && matchesRole && matchesStatus;
  });

  return (
    <div className="flex flex-col gap-6 w-full animate-fade-in font-sans text-left">
      {/* Header sections */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-display font-extrabold text-on-surface">User Management</h2>
          <p className="text-sm text-on-surface-variant mt-1 font-medium">Kelola akun administrative platform, pembagian peran akses sistem, pengaktifkan akun, dan pemulihan kredensial.</p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={loadAdmins}
            className="px-5 py-2.5 bg-surface-container-lowest text-on-surface border border-outline-variant/30 rounded-full text-xs font-semibold flex items-center gap-2 hover:bg-slate-50 transition shadow-sm cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">refresh</span>
            Refresh Accounts
          </button>

          <button
            onClick={handleOpenAdd}
            className="px-5 py-2.5 bg-gradient-to-r from-primary to-secondary text-white rounded-full text-xs font-semibold flex items-center gap-2 shadow-md hover:shadow-lg transition-transform duration-100 hover:scale-102 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">add_moderator</span>
            Register Admin Account
          </button>
        </div>
      </div>

      {/* Filter Options */}
      <div className="bg-white rounded-xl p-4 shadow-[0px_10px_30px_rgba(51,65,85,0.03)] border border-[#c1c7d3]/20 flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="text-xs text-on-surface-variant font-medium">
          {searchQuery ? (
            <span>
              Pencarian aktif untuk: <strong className="text-primary">"{searchQuery}"</strong>
            </span>
          ) : (
            <span>Filter Kategori Peran Administratif</span>
          )}
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="relative w-full md:w-44 select-none">
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="w-full appearance-none pl-4 pr-10 py-2 bg-slate-50 hover:bg-slate-100 border border-[#c1c7d3]/35 rounded-full text-xs font-medium text-on-surface-variant focus:outline-none focus:border-primary cursor-pointer"
            >
              <option value="all">Semua Peran</option>
              {roleList.map((r) => (
                <option key={r.name} value={r.name}>
                  {r.name}
                </option>
              ))}
            </select>
            <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none text-base">expand_more</span>
          </div>

          <div className="relative w-full md:w-36 select-none">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full appearance-none pl-4 pr-10 py-2 bg-slate-50 hover:bg-slate-100 border border-[#c1c7d3]/35 rounded-full text-xs font-medium text-on-surface-variant focus:outline-none focus:border-primary cursor-pointer"
            >
              <option value="all">Semua Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
            <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none text-base">expand_more</span>
          </div>
        </div>
      </div>

      {/* Main Grid/Table */}
      <div className="bg-white rounded-[2rem] shadow-[0px_10px_30px_rgba(51,65,85,0.05)] overflow-hidden border border-[#c1c7d3]/20 flex flex-col justify-between">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-outline-variant/15 text-xs text-on-surface-variant font-bold select-none h-12">
                <th className="px-6 py-4">ID Admin</th>
                <th className="px-6 py-4">Nama Lengkap</th>
                <th className="px-6 py-4">Username</th>
                <th className="px-6 py-4">E-Mail Address</th>
                <th className="px-6 py-4">Peran (Role)</th>
                <th className="px-6 py-4">Tanggal Registrasi</th>
                <th className="px-6 py-4">Kunjungan Terakhir</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#c1c7d3]/15 text-xs">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="text-center py-12 text-on-surface-variant">
                    Menghubungi basis data...
                  </td>
                </tr>
              ) : filteredAdmins.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-12 text-on-surface-variant">
                    Tidak ada akun administratif yang ditemukan.
                  </td>
                </tr>
              ) : (
                filteredAdmins.map((usr) => (
                  <tr key={usr.id} className="hover:bg-slate-50/50 transition-colors group">
                    <td className="px-6 py-4 font-mono font-bold text-on-surface-variant">{usr.id}</td>

                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold">
                          {(usr.name || "User").split(/\s+/).filter(Boolean).map((w) => w ? w[0] : "").join("").slice(0, 2).toUpperCase()}
                        </div>
                        <span className="font-semibold text-on-surface">{usr.name}</span>
                      </div>
                    </td>

                    <td className="px-6 py-4 text-on-surface-variant font-medium">@{usr.username}</td>
                    <td className="px-6 py-4 text-on-surface-variant font-medium">{usr.email}</td>
                    
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-50 border border-slate-250 text-slate-700 font-semibold select-none text-[10px]">
                        {usr.role}
                      </span>
                    </td>

                    <td className="px-6 py-4 text-[11px] text-on-surface-variant font-medium">{usr.createdDate || "01 Jun 2026"}</td>

                    <td className="px-6 py-4 text-on-surface-variant">{usr.lastLogin}</td>

                    <td className="px-6 py-4">
                      <button
                        onClick={() => handleToggleStatus(usr)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-extrabold border transition-all cursor-pointer ${
                          usr.status === "active"
                            ? "bg-green-50 text-green-700 border-green-200 hover:bg-green-100"
                            : "bg-slate-100 text-slate-500 border-slate-350 hover:bg-slate-200"
                        }`}
                        title={usr.status === "active" ? "Nonaktifkan Akun" : "Aktifkan Akun"}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${usr.status === "active" ? "bg-green-500" : "bg-slate-400"}`}></span> 
                        {usr.status === "active" ? "Active" : "Inactive"}
                      </button>
                    </td>

                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => handleResetPassword(usr)}
                          className="p-1 px-2 py-1 text-slate-400 hover:text-amber-600 hover:bg-amber-500/10 rounded-lg transition cursor-pointer"
                          title="Reset Password"
                        >
                          <span className="material-symbols-outlined text-[18px]">key</span>
                        </button>
                        <button
                          onClick={() => handleOpenEdit(usr)}
                          className="p-1 px-2 py-1 text-slate-400 hover:text-primary hover:bg-primary-container/20 rounded-lg transition cursor-pointer"
                          title="Edit Akun"
                        >
                          <span className="material-symbols-outlined text-[18px]">edit</span>
                        </button>
                        <button
                          onClick={() => handleDelete(usr.id, usr.name)}
                          className="p-1 px-2 py-1 text-slate-300 hover:text-error hover:bg-error-container/20 rounded-lg transition cursor-pointer"
                          title="Hapus Akun"
                        >
                          <span className="material-symbols-outlined text-[18px]">delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="px-6 py-4 border-t border-[#c1c7d3]/20 bg-slate-50 flex items-center justify-between text-xs select-none">
          <p className="text-on-surface-variant">
            Menampilkan <span className="font-semibold text-on-surface">1</span> hingga <span className="font-semibold text-on-surface">{filteredAdmins.length}</span> dari <span className="font-semibold text-on-surface">{filteredAdmins.length}</span> rincian administrator.
          </p>
        </div>
      </div>

      {/* FORM MODAL MODIFIER */}
      {showModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center">
          <div className="absolute inset-0 bg-on-surface/30 backdrop-blur-xs" onClick={() => setShowModal(false)}></div>
          <div className="relative bg-white rounded-[2rem] w-full max-w-md p-8 shadow-2xl border border-slate-100 z-10 animate-fade-in flex flex-col gap-6 text-left">
            <div>
              <h3 className="text-xl font-display font-bold text-on-surface">
                {isEditing ? "Kemaskini Akun Admin" : "Daftarkan Administrator Baru"}
              </h3>
              <p className="text-xs text-on-surface-variant mt-1">Lengkapi parameter untuk mengatur hak akses personil.</p>
            </div>

            {errors && (
              <div className="p-3 bg-error-container text-error text-xs rounded-xl border border-error/25 font-semibold">
                {errors}
              </div>
            )}

            <form onSubmit={handleSave} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-on-surface">Nama Lengkap</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="bg-slate-50 border border-transparent rounded-xl py-3 px-4 focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary/20 transition text-xs text-on-surface outline-none"
                  placeholder="e.g., Farel Ahmad"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-on-surface">Username ID</label>
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="bg-slate-50 border border-transparent rounded-xl py-2.5 px-3 focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary/20 transition text-xs text-on-surface outline-none"
                    placeholder="e.g., farel_ahmad"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-on-surface">Sandi Akun (Password)</label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="bg-slate-50 border border-transparent rounded-xl py-2.5 pl-3 pr-10 focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary/20 transition text-xs text-on-surface outline-none font-mono w-full"
                      placeholder="Contoh: pass123"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-650 transition cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[18px]">
                        {showPassword ? "visibility_off" : "visibility"}
                      </span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-on-surface">Email Address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="bg-slate-50 border border-transparent rounded-xl py-3 px-4 focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary/20 transition text-xs text-on-surface outline-none"
                  placeholder="e.g., farel@sikobae.com"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-on-surface">Sistem Peran (Role)</label>
                  <div className="relative">
                    <select
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                      className="w-full bg-slate-50 border border-transparent rounded-xl py-2.5 px-3 text-xs text-on-surface outline-none cursor-pointer focus:bg-white focus:border-primary transition appearance-none"
                    >
                      {roleList.map((r) => (
                        <option key={r.name} value={r.name}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                    <span className="material-symbols-outlined absolute right-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none text-base">expand_more</span>
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-on-surface">Starting Status</label>
                  <div className="relative">
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value as "active" | "inactive")}
                      className="w-full bg-slate-50 border border-transparent rounded-xl py-2.5 px-3 text-xs text-on-surface outline-none cursor-pointer focus:bg-white focus:border-primary transition appearance-none"
                    >
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                    </select>
                    <span className="material-symbols-outlined absolute right-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none text-base">expand_more</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-150">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-5 py-2.5 bg-slate-50 text-slate-600 rounded-full text-xs font-semibold hover:bg-slate-100 transition whitespace-nowrap cursor-pointer animate-none"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-primary text-white rounded-full text-xs font-bold shadow hover:shadow-md transition whitespace-nowrap cursor-pointer hover:bg-primary-hover"
                >
                  Simpan Akun
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
