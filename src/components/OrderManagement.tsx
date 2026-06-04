import React, { useState, useEffect } from "react";

interface Order {
  id: string;
  customerName: string;
  service: string;
  deadline: string;
  price: number;
  status: string;
  createdDate?: string;
}

export default function OrderManagement({ searchQuery }: { searchQuery: string }) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [isLoading, setIsLoading] = useState(true);

  // Form State
  const [showModal, setShowModal] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [currentId, setCurrentId] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [service, setService] = useState("");
  const [deadline, setDeadline] = useState("");
  const [price, setPrice] = useState("");
  const [status, setStatus] = useState("Pending");
  const [errors, setErrors] = useState("");

  const loadOrders = () => {
    setIsLoading(true);
    fetch("/api/orders")
      .then((res) => res.json())
      .then((data) => setOrders(data))
      .catch((e) => console.error("Error loading orders", e))
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    loadOrders();
  }, []);

  const handleExportXLSX = () => {
    // Columns: Order ID, Customer Name, Service, Price, Status, Deadline, Created Date
    const headers = [
      "Order ID",
      "Customer Name",
      "Service",
      "Price (IDR)",
      "Status",
      "Deadline",
      "Created Date"
    ];
    
    const rows = filteredOrders.map(o => [
      o.id,
      o.customerName,
      o.service,
      o.price,
      o.status,
      o.deadline,
      o.createdDate || "-"
    ]);
    
    // Convert to CSV with proper quoting
    const csvContent = [
      headers.join(","),
      ...rows.map(row => 
        row.map(val => {
          const s = String(val ?? "").replace(/"/g, '""');
          return s.includes(",") || s.includes('"') || s.includes("\n") ? `"${s}"` : s;
        }).join(",")
      )
    ].join("\r\n");
    
    // Add BOM to make it Excel compatible
    const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `Sikobae_Orders_${new Date().toISOString().split("T")[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleOpenAdd = () => {
    setIsEditing(false);
    setCurrentId("");
    setCustomerName("");
    setService("");
    setDeadline(new Date(Date.now() + 5*24*3600000).toISOString().split('T')[0]);
    setPrice("");
    setStatus("Pending");
    setErrors("");
    setShowModal(true);
  };

  const handleOpenEdit = (order: Order) => {
    setIsEditing(true);
    setCurrentId(order.id);
    setCustomerName(order.customerName);
    setService(order.service);
    setDeadline(order.deadline);
    setPrice(order.price.toString());
    setStatus(order.status);
    setErrors("");
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors("");

    if (!customerName.trim() || !service.trim() || !deadline) {
      setErrors("Nama Pelanggan, Layanan Jasa, dan Batas Waktu (Deadline) wajib diisi.");
      return;
    }

    const payload = {
      customerName: customerName.trim(),
      service: service.trim(),
      deadline,
      price: price ? parseInt(price) : 0,
      status,
    };

    try {
      const url = isEditing ? `/api/orders/${currentId}` : "/api/orders";
      const method = isEditing ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        throw new Error("Gagal menyimpan data pesanan.");
      }

      setShowModal(false);
      loadOrders();
    } catch (err: any) {
      setErrors(err.message || "Terjadi kesalahan sistem.");
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Apakah Anda yakin ingin menghapus pesanan atas nama: ${name}?`)) {
      return;
    }

    try {
      const res = await fetch(`/api/orders/${id}`, {
        method: "DELETE",
      });

      if (res.ok) {
        loadOrders();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const filteredOrders = orders.filter((o) => {
    const matchesSearch =
      o.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      o.service.toLowerCase().includes(searchQuery.toLowerCase()) ||
      o.id.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesStatus = statusFilter === "all" || o.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const getStatusBadgeClass = (s: string) => {
    const map: Record<string, string> = {
      Pending: "bg-amber-50 text-amber-700 border-amber-200",
      "Waiting Payment": "bg-blue-50 text-blue-700 border-blue-200",
      "In Progress": "bg-sky-50 text-sky-700 border-sky-200",
      Revision: "bg-purple-50 text-purple-700 border-purple-200",
      Completed: "bg-green-50 text-green-700 border-green-200",
      Cancelled: "bg-slate-100 text-slate-600 border-slate-350",
    };
    return map[s] || "bg-slate-50 text-slate-600 border-slate-100";
  };

  return (
    <div className="flex flex-col gap-6 w-full animate-fade-in font-sans text-left">
      {/* Header section */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-display font-extrabold text-on-surface">Order Management</h2>
          <p className="text-sm text-on-surface-variant mt-1 font-medium">Kelola seluruh order jasa akademik, deadline, penentuan harga, dan status perkembangan proyek.</p>
        </div>

        <div className="flex items-center gap-3 shrink-0 flex-wrap">
          <button
            onClick={handleExportXLSX}
            className="px-5 py-2.5 bg-sky-50 text-primary border border-primary/20 rounded-full text-xs font-bold flex items-center gap-2 hover:bg-sky-100 transition shadow-sm cursor-pointer"
            title="Export XLSX Spreadsheet"
          >
            <span className="material-symbols-outlined text-[16px]">download</span>
            Export XLSX
          </button>

          <button
            onClick={loadOrders}
            className="px-5 py-2.5 bg-surface-container-lowest text-on-surface border border-outline-variant/30 rounded-full text-xs font-semibold flex items-center gap-2 hover:bg-slate-50 transition shadow-sm cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">refresh</span>
            Refresh Orders
          </button>

          <button
            onClick={handleOpenAdd}
            className="px-5 py-2.5 bg-gradient-to-r from-primary to-secondary text-white rounded-full text-xs font-semibold flex items-center gap-2 shadow-md hover:shadow-lg transition-transform duration-100 hover:scale-102 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">add</span>
            Create New Order
          </button>
        </div>
      </div>

      {/* Filter strip */}
      <div className="bg-white rounded-xl p-4 shadow-[0px_10px_30px_rgba(51,65,85,0.03)] border border-[#c1c7d3]/20 flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="text-xs text-on-surface-variant font-medium">
          {searchQuery ? (
            <span>
              Pencarian aktif untuk: <strong className="text-primary">"{searchQuery}"</strong>
            </span>
          ) : (
            <span>Filter & Penelusuran Cepat</span>
          )}
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <div className="relative w-full md:w-56 select-none">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full appearance-none pl-4 pr-10 py-2 bg-slate-50 hover:bg-slate-100 border border-[#c1c7d3]/35 rounded-full text-xs font-medium text-on-surface-variant focus:outline-none focus:border-primary cursor-pointer"
            >
              <option value="all">Semua Status</option>
              <option value="Pending">Pending</option>
              <option value="Waiting Payment">Waiting Payment</option>
              <option value="In Progress">In Progress</option>
              <option value="Revision">Revision</option>
              <option value="Completed">Completed</option>
              <option value="Cancelled">Cancelled</option>
            </select>
            <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none text-base">expand_more</span>
          </div>
        </div>
      </div>

      {/* Table view */}
      <div className="bg-white rounded-[2rem] shadow-[0px_10px_30px_rgba(51,65,85,0.05)] overflow-hidden border border-[#c1c7d3]/20 flex flex-col justify-between">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-outline-variant/15 text-xs text-on-surface-variant font-bold select-none h-12">
                <th className="px-6 py-4">ID Order</th>
                <th className="px-6 py-4">Nama Customer</th>
                <th className="px-6 py-4">Layanan Jasa</th>
                <th className="px-6 py-4">Harga Jasa (IDR)</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Tanggal Dibuat</th>
                <th className="px-6 py-4">Batas Waktu (Deadline)</th>
                <th className="px-6 py-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#c1c7d3]/15 text-xs">
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="text-center py-12 text-on-surface-variant">
                    Sinkronisasi data pesanan...
                  </td>
                </tr>
              ) : filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-12 text-on-surface-variant">
                    Tidak ada transaksi pemesanan yang cocok dengan kriteria.
                  </td>
                </tr>
              ) : (
                filteredOrders.map((ord) => (
                  <tr key={ord.id} className="hover:bg-slate-50/50 transition-colors group">
                    <td className="px-6 py-4 font-mono font-bold text-on-surface-variant">{ord.id}</td>
                    <td className="px-6 py-4 font-semibold text-on-surface">{ord.customerName}</td>
                    <td className="px-6 py-4 text-on-surface-variant font-medium">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-slate-50 border border-slate-150 rounded-full font-sans text-[11px] font-bold text-on-surface">
                        {ord.service}
                      </span>
                    </td>
                    <td className="px-6 py-4 font-mono font-bold text-slate-700">
                      Rp {ord.price.toLocaleString("id")}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-extrabold border ${getStatusBadgeClass(ord.status)}`}>
                        <span className="w-1.5 h-1.5 rounded-full bg-current"></span>
                        {ord.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-on-surface-variant font-mono">{ord.createdDate || "-"}</td>
                    <td className="px-6 py-4 text-on-surface-variant font-mono">{ord.deadline}</td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleOpenEdit(ord)}
                          className="p-1 px-2.5 py-1 text-slate-500 hover:text-primary hover:bg-primary-container/20 rounded-lg transition cursor-pointer"
                          title="Edit Order"
                        >
                          <span className="material-symbols-outlined text-[18px]">edit</span>
                        </button>
                        <button
                          onClick={() => handleDelete(ord.id, ord.customerName)}
                          className="p-1 px-2.5 py-1 text-slate-400 hover:text-error hover:bg-error-container/20 rounded-lg transition cursor-pointer"
                          title="Hapus Order"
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
            Menampilkan <span className="font-semibold text-on-surface">1</span> hingga <span className="font-semibold text-on-surface">{filteredOrders.length}</span> dari <span className="font-semibold text-on-surface">{filteredOrders.length}</span> order aktif.
          </p>
        </div>
      </div>

      {/* FORM MODAL */}
      {showModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center">
          <div className="absolute inset-0 bg-on-surface/30 backdrop-blur-xs" onClick={() => setShowModal(false)}></div>
          <div className="relative bg-white rounded-[2rem] w-full max-w-md p-8 shadow-2xl border border-slate-100 z-10 animate-fade-in flex flex-col gap-6 text-left">
            <div>
              <h3 className="text-xl font-display font-bold text-on-surface">
                {isEditing ? "Perbarui Detail Pesanan" : "Registrasi Pesanan Baru"}
              </h3>
              <p className="text-xs text-on-surface-variant mt-1">Lengkapi parameter transaksi untuk tracking progress.</p>
            </div>

            {errors && (
              <div className="p-3 bg-error-container text-error text-xs rounded-xl border border-error/25 font-semibold">
                {errors}
              </div>
            )}

            <form onSubmit={handleSave} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-on-surface">Nama Pelanggan / Customer</label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="bg-slate-50 border border-transparent rounded-xl py-3 px-4 focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary/20 transition text-xs text-on-surface outline-none"
                  placeholder="e.g., Farel Ahmad"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-on-surface">Layanan Jasa</label>
                <input
                  type="text"
                  required
                  value={service}
                  onChange={(e) => setService(e.target.value)}
                  className="bg-slate-50 border border-transparent rounded-xl py-3 px-4 focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary/20 transition text-xs text-on-surface outline-none"
                  placeholder="e.g., Coding Project (React SDK)"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-on-surface">Batas Waktu</label>
                  <input
                    type="date"
                    required
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    className="bg-slate-50 border border-transparent rounded-xl py-2.5 px-3 focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary/20 transition text-xs text-on-surface outline-none"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-xs font-semibold text-on-surface">Harga Layanan (Rp)</label>
                  <input
                    type="number"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="bg-slate-50 border border-transparent rounded-xl py-2.5 px-3 focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary/20 transition text-xs text-on-surface outline-none"
                    placeholder="e.g., 500000"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-semibold text-on-surface">Status Pengerjaan</label>
                <div className="relative">
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="w-full bg-slate-50 border border-transparent rounded-xl py-3 px-4 text-xs text-on-surface outline-none cursor-pointer focus:bg-white focus:border-primary transition appearance-none"
                  >
                    <option value="Pending">Pending</option>
                    <option value="Waiting Payment">Waiting Payment</option>
                    <option value="In Progress">In Progress</option>
                    <option value="Revision">Revision</option>
                    <option value="Completed">Completed</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                  <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none text-base">expand_more</span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-150">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-5 py-2.5 bg-slate-50 text-slate-600 rounded-full text-xs font-semibold hover:bg-slate-100 transition whitespace-nowrap cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-primary text-white rounded-full text-xs font-bold shadow hover:shadow-md transition whitespace-nowrap cursor-pointer hover:bg-primary-hover"
                >
                  Simpan Transaksi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
