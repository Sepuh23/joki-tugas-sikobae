import { useState, useEffect } from "react";
import { Service } from "../types";

export default function ServiceManagement({ searchQuery }: { searchQuery: string }) {
  const [serviceList, setServiceList] = useState<Service[]>([]);
  const [activeTab, setActiveTab] = useState<"all" | "enabled" | "disabled">("all");
  
  // Modal states
  const [showModal, setShowModal] = useState(false);
  const [modalMode, setModalMode] = useState<"add" | "edit">("add");
  const [editingServiceId, setEditingServiceId] = useState<string | null>(null);

  // Form states
  const [title, setTitle] = useState("");
  const [icon, setIcon] = useState("article");
  const [description, setDescription] = useState("");
  const [featuresRaw, setFeaturesRaw] = useState(""); // newline or comma separated
  const [whatsappLink, setWhatsappLink] = useState("");
  const [status, setStatus] = useState<"enabled" | "disabled">("enabled");
  const [minPrice, setMinPrice] = useState<number>(0);
  const [maxPrice, setMaxPrice] = useState<number>(0);
  const [errors, setErrors] = useState("");

  // Icon list for picker
  const AVAILABLE_ICONS = [
    "article", "terminal", "co_present", "design_services", 
    "description", "quiz", "edit_square", "menu_book", 
    "translate", "monitoring", "rocket_launch", "school",
    "developer_mode", "database", "analytics", "auto_stories"
  ];

  const loadServices = () => {
    fetch("/api/services")
      .then(res => res.json())
      .then(data => setServiceList(data))
      .catch(e => console.error("Error loading services", e));
  };

  useEffect(() => {
    loadServices();
  }, []);

  const openAddModal = () => {
    setModalMode("add");
    setEditingServiceId(null);
    setTitle("");
    setIcon("article");
    setDescription("");
    setFeaturesRaw("");
    setWhatsappLink("");
    setStatus("enabled");
    setMinPrice(0);
    setMaxPrice(0);
    setErrors("");
    setShowModal(true);
  };

  const openEditModal = (service: Service) => {
    setModalMode("edit");
    setEditingServiceId(service.id);
    setTitle(service.title);
    setIcon(service.icon);
    setDescription(service.description);
    setFeaturesRaw(service.features.join("\n"));
    setWhatsappLink(service.whatsappLink);
    setStatus(service.status);
    setMinPrice(service.minPrice || 0);
    setMaxPrice(service.maxPrice || 0);
    setErrors("");
    setShowModal(true);
  };

  // Toggle status immediately from grid
  const handleToggleStatus = async (service: Service) => {
    const nextStatus = service.status === "enabled" ? "disabled" : "enabled";
    try {
      const response = await fetch(`/api/services/${service.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus })
      });
      if (response.ok) {
        loadServices();
      }
    } catch (e) {
      console.error("Error toggling status", e);
    }
  };

  // Delete service
  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete service "${name}"? It will be removed from the Landing Page immediately.`)) {
      return;
    }
    try {
      const response = await fetch(`/api/services/${id}`, {
        method: "DELETE"
      });
      if (response.ok) {
        loadServices();
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Save Service (Create or Update)
  const handleSaveService = async (e: any) => {
    e.preventDefault();
    setErrors("");

    if (!title.trim() || !description.trim()) {
      setErrors("Service Title and Description are required.");
      return;
    }

    const featureArray = featuresRaw
      .split("\n")
      .map(v => v.trim())
      .filter(Boolean);

    const payload = {
      title: title.trim(),
      icon: icon.trim() || "article",
      description: description.trim(),
      features: featureArray,
      whatsappLink: whatsappLink.trim() || undefined, // server will generate if blank
      status,
      minPrice,
      maxPrice
    };

    const url = modalMode === "add" ? "/api/services" : `/api/services/${editingServiceId}`;
    const method = modalMode === "add" ? "POST" : "PUT";

    try {
      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        throw new Error("Unable to save service");
      }

      await response.json();
      setShowModal(false);
      loadServices(); // refresh list
    } catch (err: any) {
      setErrors(err.message || "An error occurred");
    }
  };

  // Stats
  const totalServices = serviceList.length;
  const activeServicesCount = serviceList.filter(s => s.status === "enabled").length;
  const disabledServicesCount = serviceList.filter(s => s.status === "disabled").length;

  // Filter & Search
  const filteredServices = serviceList.filter(s => {
    const matchesSearch = s.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          s.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          s.features.some(f => f.toLowerCase().includes(searchQuery.toLowerCase()));
    
    if (activeTab === "all") return matchesSearch;
    return matchesSearch && s.status === activeTab;
  });

  return (
    <div className="flex flex-col gap-6 w-full animate-fade-in font-sans text-left">
      
      {/* Upper header section */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 text-outline text-xs font-semibold select-none mb-1">
            <span className="material-symbols-outlined text-[16px]">home</span>
            <span>Landing Page Elements</span>
            <span className="material-symbols-outlined text-[14px]">chevron_right</span>
            <span className="text-primary font-bold">Service Management</span>
          </div>
          <h2 className="text-2xl font-display font-extrabold text-on-surface">Service Catalog Management</h2>
          <p className="text-sm text-on-surface-variant mt-1 max-w-2xl">
            Add, update, or remove educational services displayed on the public landing page. Disable or enable them with a single click.
          </p>
        </div>
        
        <button 
          onClick={openAddModal}
          className="inline-flex items-center justify-center gap-2 bg-gradient-to-r from-primary to-secondary text-white px-6 py-3 rounded-full text-xs font-extrabold shadow-md hover:shadow-lg transition-all hover:scale-102 shrink-0 cursor-pointer"
        >
          <span className="material-symbols-outlined text-sm font-bold">add</span>
          Add New Service
        </button>
      </div>

      {/* Analytics Summary widgets block */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        <div className="bg-white rounded-xl p-6 shadow-[0px_10px_30px_rgba(51,65,85,0.03)] border border-[#c1c7d3]/20 relative overflow-hidden group select-none">
          <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-bl-full -mr-8 -mt-8 transition-transform group-hover:scale-110"></div>
          <div className="relative z-10 flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-slate-100 text-on-surface-variant shrink-0">
                <span className="material-symbols-outlined text-lg">design_services</span>
              </div>
              <span className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">Total Services</span>
            </div>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-3xl font-display font-extrabold text-on-surface">{totalServices}</span>
              <span className="text-[10px] text-on-surface-variant font-semibold">items registered</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-[0px_10px_30px_rgba(51,65,85,0.03)] border border-[#c1c7d3]/20 relative overflow-hidden group select-none">
          <div className="absolute top-0 right-0 w-32 h-32 bg-green-50 rounded-bl-full -mr-8 -mt-8 transition-transform group-hover:scale-110"></div>
          <div className="relative z-10 flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-[#e2f5ec] text-green-700 shrink-0">
                <span className="material-symbols-outlined text-lg">check_circle</span>
              </div>
              <span className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">Active Services</span>
            </div>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-3xl font-display font-extrabold text-green-700">{activeServicesCount}</span>
              <span className="text-[10px] text-green-600 font-semibold">displayed on site</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-[0px_10px_30px_rgba(51,65,85,0.03)] border border-[#c1c7d3]/20 relative overflow-hidden group select-none">
          <div className="absolute top-0 right-0 w-32 h-32 bg-slate-50/50 rounded-bl-full -mr-8 -mt-8 transition-transform group-hover:scale-110"></div>
          <div className="relative z-10 flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-orange-50 text-orange-700 shrink-0">
                <span className="material-symbols-outlined text-lg">block</span>
              </div>
              <span className="text-xs font-bold text-on-surface-variant uppercase tracking-wider">Draft / Inactive</span>
            </div>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-3xl font-display font-extrabold text-[#7b5800]">{disabledServicesCount}</span>
              <span className="text-[10px] text-on-surface-variant font-semibold">hidden from landing</span>
            </div>
          </div>
        </div>

      </div>

      {/* Tabs list & filter panel */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-[#c1c7d3]/30 pb-3 gap-4 mt-2">
        <div className="flex gap-2 p-0.5 bg-[#e1e2e9]/50 rounded-xl max-w-sm w-full select-none">
          <button 
            type="button"
            onClick={() => setActiveTab("all")}
            className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-bold text-center transition cursor-pointer ${
              activeTab === "all" ? "bg-white text-primary shadow-sm" : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            All Services
          </button>
          <button 
            type="button"
            onClick={() => setActiveTab("enabled")}
            className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-bold text-center transition cursor-pointer ${
              activeTab === "enabled" ? "bg-white text-green-700 shadow-sm" : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            Active ({activeServicesCount})
          </button>
          <button 
            type="button"
            onClick={() => setActiveTab("disabled")}
            className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-bold text-center transition cursor-pointer ${
              activeTab === "disabled" ? "bg-white text-[#7b5800] shadow-sm" : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            Inactive ({disabledServicesCount})
          </button>
        </div>

        <div className="text-[11px] text-on-surface-variant font-mono">
          Showing <span className="font-bold text-on-surface">{filteredServices.length}</span> matching services
        </div>
      </div>

      {/* Grid rendering for services */}
      {filteredServices.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredServices.map((service) => (
            <div 
              key={service.id} 
              className={`bg-white rounded-[2rem] border transition-all shadow-[0_4px_20px_rgba(0,0,0,0.02)] flex flex-col p-6 text-left relative overflow-hidden ${
                service.status === "disabled" 
                  ? "border-[#c1c7d3]/40 bg-slate-50/50 opacity-75" 
                  : "border-[#c1c7d3]/20 hover:shadow-[0_12px_40px_rgba(51,65,85,0.08)] hover:-translate-y-1"
              }`}
            >
              {/* Header block with Icon & status tag */}
              <div className="flex items-start justify-between gap-4 mb-4 select-none">
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                  service.status === "disabled" 
                    ? "bg-slate-200 text-slate-500" 
                    : "bg-primary/10 text-primary"
                }`}>
                  <span className="material-symbols-outlined text-[24px]">
                    {service.icon || "article"}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleToggleStatus(service)}
                    className={`text-[9px] font-extrabold px-2.5 py-1 rounded-md transition hover:opacity-90 capitalize ${
                      service.status === "enabled"
                        ? "bg-green-100 text-green-800"
                        : "bg-[#ffdca0] text-[#7b5800]"
                    }`}
                    title="Click to toggle status"
                  >
                    {service.status === "enabled" ? "Active" : "Disabled"}
                  </button>
                </div>
              </div>

              {/* Title & Description block */}
              <div className="flex-1">
                <h4 className="font-display font-extrabold text-base text-on-surface mb-2">{service.title}</h4>
                
                <div className="flex items-center gap-2 mb-3">
                  <span className="material-symbols-outlined text-[16px] text-emerald-600 font-bold">payments</span>
                  <p className="text-[11px] font-extrabold text-on-surface">
                    Rp {service.minPrice?.toLocaleString("id")} - Rp {service.maxPrice?.toLocaleString("id")}
                  </p>
                </div>

                <p className="text-xs text-on-surface-variant font-medium leading-relaxed mb-4 line-clamp-3">
                  {service.description}
                </p>

                {/* Features chips/list */}
                {service.features && service.features.length > 0 && (
                  <div className="mb-4">
                    <p className="text-[10px] uppercase font-bold text-outline select-none mb-2">Service Highlight Features:</p>
                    <ul className="space-y-1.5">
                      {service.features.map((feat, idx) => (
                        <li key={idx} className="flex items-start gap-1.5 text-xs text-on-surface font-medium">
                          <span className="material-symbols-outlined text-primary text-[14px] shrink-0 mt-0.5">check_circle</span>
                          <span className="truncate">{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                
                {/* Whatsapp custom link indicator */}
                <div className="mt-2 pt-3 border-t border-slate-100 overflow-hidden">
                  <p className="text-[9px] uppercase font-bold text-outline mb-1 select-none">WhatsApp Order Anchor:</p>
                  <p className="text-[10px] font-mono text-[#2b6193] truncate" title={service.whatsappLink}>
                    {service.whatsappLink}
                  </p>
                </div>
              </div>

              {/* Action tray bar */}
              <div className="flex items-center gap-2 mt-6 pt-4 border-t border-slate-100 select-none shrink-0">
                <button
                  type="button"
                  onClick={() => openEditModal(service)}
                  className="flex-1 py-2 bg-slate-50 border border-slate-200 hover:bg-slate-100 transition text-on-surface text-xs font-bold rounded-xl flex items-center justify-center gap-1 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[14px]">edit</span>
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(service.id, service.title)}
                  className="py-2 px-3 bg-red-50 hover:bg-red-100 transition text-red-600 rounded-xl flex items-center justify-center cursor-pointer"
                  title="Delete services permanently"
                >
                  <span className="material-symbols-outlined text-[15px]">delete_forever</span>
                </button>
              </div>

            </div>
          ))}
        </div>
      ) : (
        <div className="p-12 text-center bg-white rounded-3xl border border-dashed border-[#c1c7d3]/55 select-none my-6">
          <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-400">
            <span className="material-symbols-outlined text-2xl">design_services</span>
          </div>
          <h4 className="text-sm font-extrabold text-on-surface mb-1">No services matched criteria</h4>
          <p className="text-xs text-on-surface-variant max-w-sm mx-auto">
            Try tweaking your filters or adding a new dynamic academic service manually.
          </p>
          <button 
            onClick={openAddModal}
            className="mt-4 px-5 py-2.5 bg-primary text-white text-xs font-extrabold rounded-full shadow-md hover:scale-[1.02] active:scale-98 transition"
          >
            Create first service
          </button>
        </div>
      )}

      {/* MODAL WINDOW DIALOG FOR ADD / EDIT SERVICE */}
      {showModal && (
        <div className="fixed inset-0 bg-[#0c1221]/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in select-none">
          <div className="bg-white rounded-[2.5rem] p-6 md:p-8 border border-white/30 h-auto max-h-[90vh] overflow-y-auto max-w-2xl w-full shadow-2xl relative animate-scale-up custom-scrollbar text-left flex flex-col gap-5">
            
            <div className="flex justify-between items-center border-b border-slate-100 pb-3">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-xl bg-primary/10 text-primary">
                  <span className="material-symbols-outlined text-lg">
                    {modalMode === "add" ? "library_add" : "construction"}
                  </span>
                </div>
                <div>
                  <h3 className="text-lg font-display font-extrabold text-on-surface">
                    {modalMode === "add" ? "Insert Public Service" : "Edit Academic Service Details"}
                  </h3>
                  <p className="text-[10px] text-on-surface-variant font-medium mt-0.5">
                    Configure icon, landing catalog layout, and redirect triggers.
                  </p>
                </div>
              </div>

              <button 
                onClick={() => setShowModal(false)}
                className="w-8 h-8 rounded-full border border-slate-200 hover:bg-slate-50 transition flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <span className="material-symbols-outlined text-base">close</span>
              </button>
            </div>

            {errors && (
              <div className="p-3.5 rounded-xl bg-error-container/20 border border-error/25 text-error text-[11px] font-bold flex items-start gap-2">
                <span className="material-symbols-outlined text-[16px] mt-0.5">error</span>
                <span>{errors}</span>
              </div>
            )}

            <form onSubmit={handleSaveService} className="flex flex-col gap-4">
              
              {/* Optional: Simple Live Preview Card */}
              <div className="bg-slate-50 border border-dashed border-[#c1c7d3]/50 rounded-2xl p-4 mb-2 flex items-center justify-center select-none">
                <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 w-full max-w-[280px] flex flex-col gap-3">
                   <div className="bg-[#d0e4ff] text-primary w-10 h-10 rounded-full flex items-center justify-center shrink-0">
                      <span className="material-symbols-outlined text-xl">{icon || 'article'}</span>
                   </div>
                   <div>
                     <h4 className="text-sm font-display font-extrabold text-on-surface truncate">{title || "Service Title Preview"}</h4>
                     <div className="flex items-center gap-1.5 mt-1 text-emerald-600 font-bold bg-emerald-50 self-start px-1.5 py-0.5 rounded border border-emerald-100">
                      <span className="text-[9px]">Mulai From Rp {minPrice.toLocaleString("id")}</span>
                    </div>
                   </div>
                   <p className="text-[10px] text-on-surface-variant line-clamp-2 leading-relaxed">
                     {description || "Summary description will appear here..."}
                   </p>
                </div>
                <div className="ml-4 text-[10px] text-zinc-400 font-bold uppercase tracking-widest [writing-mode:vertical-lr] opacity-40">Live Preview</div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                
                {/* 1. Title */}
                <div className="flex flex-col gap-1">
                  <label className="text-[11px] font-extrabold text-on-surface-variant uppercase tracking-wider">Service Title</label>
                  <input 
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Coding Solution"
                    className="w-full bg-slate-50/50 border border-[#c1c7d3]/40 rounded-xl py-2 px-3 focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary/20 transition text-xs outline-none font-bold text-on-surface"
                  />
                </div>

                {/* 2. Icon Picker */}
                <div className="flex flex-col gap-1">
                  <label className="text-[11px] font-extrabold text-on-surface-variant uppercase tracking-wider">Select Icon</label>
                  <div className="grid grid-cols-8 gap-1.5 p-2 bg-slate-50/50 border border-[#c1c7d3]/40 rounded-xl max-h-[100px] overflow-y-auto custom-scrollbar">
                    {AVAILABLE_ICONS.map(ic => (
                      <button
                        key={ic}
                        type="button"
                        onClick={() => setIcon(ic)}
                        className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all ${
                          icon === ic 
                            ? "bg-primary text-white shadow-md scale-110" 
                            : "hover:bg-slate-200 text-on-surface-variant"
                        }`}
                      >
                        <span className="material-symbols-outlined text-base">{ic}</span>
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-[10px] text-on-surface-variant">Selected: <span className="font-mono font-bold text-primary">{icon}</span></span>
                    <input 
                      type="text"
                      value={icon}
                      onChange={(e) => setIcon(e.target.value)}
                      placeholder="Custom tag..."
                      className="text-[9px] bg-white border border-slate-200 rounded px-1.5 py-0.5 outline-none focus:border-primary"
                      title="Or type custom Material Symbol name"
                    />
                  </div>
                </div>

              </div>

              {/* Pricing Range Inputs */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1">
                  <label className="text-[11px] font-extrabold text-on-surface-variant uppercase tracking-wider">Minimum Price (Rp)</label>
                  <input 
                    type="number"
                    required
                    value={minPrice}
                    onChange={(e) => setMinPrice(parseInt(e.target.value) || 0)}
                    placeholder="e.g. 25000"
                    className="w-full bg-slate-50/50 border border-[#c1c7d3]/40 rounded-xl py-2 px-3 focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary/20 transition text-xs outline-none font-bold text-on-surface"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-[11px] font-extrabold text-on-surface-variant uppercase tracking-wider">Maximum Price (Rp)</label>
                  <input 
                    type="number"
                    required
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(parseInt(e.target.value) || 0)}
                    placeholder="e.g. 250000"
                    className="w-full bg-slate-50/50 border border-[#c1c7d3]/40 rounded-xl py-2 px-3 focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary/20 transition text-xs outline-none font-bold text-on-surface"
                  />
                </div>
              </div>

              {/* 3. Description text block */}
              <div className="flex flex-col gap-1">
                <label className="text-[11px] font-extrabold text-on-surface-variant uppercase tracking-wider font-sans">Public Summary Description</label>
                <textarea
                  required
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Summarize what this academic service covers elegant in 1-2 concise lines..."
                  className="w-full bg-slate-50/50 border border-[#c1c7d3]/40 rounded-xl py-2 px-3 focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary/20 transition text-xs outline-none font-semibold text-on-surface resize-none leading-relaxed"
                />
              </div>

              {/* 4. Highlight features lists */}
              <div className="flex flex-col gap-1">
                <div className="flex justify-between items-center">
                  <label className="text-[11px] font-extrabold text-on-surface-variant uppercase tracking-wider">Features Sub-List Highlight (One item per line)</label>
                  <span className="text-[9px] text-zinc-400 font-mono">Press enter for next feature</span>
                </div>
                <textarea
                  rows={3}
                  value={featuresRaw}
                  onChange={(e) => setFeaturesRaw(e.target.value)}
                  placeholder="Feature Item 1&#10;Feature Item 2&#10;Feature Item 3"
                  className="w-full bg-slate-50/50 border border-[#c1c7d3]/40 rounded-xl py-2 px-3 focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary/20 transition text-xs outline-none font-medium text-on-surface resize-none leading-normal"
                />
              </div>

              {/* 5. Custom WhatsApp override anchor link */}
              <div className="flex flex-col gap-1">
                <div className="flex justify-between items-center">
                  <label className="text-[11px] font-extrabold text-on-surface-variant uppercase tracking-wider">Custom WhatsApp Link (Optional)</label>
                  <span className="text-[9px] text-zinc-400">Leave empty to auto-generate default WA integration</span>
                </div>
                <input 
                  type="url"
                  value={whatsappLink}
                  onChange={(e) => setWhatsappLink(e.target.value)}
                  placeholder="https://wa.me/6285950077731?text=Halo..."
                  className="w-full bg-slate-50/50 border border-[#c1c7d3]/40 rounded-xl py-2 px-3 focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary/20 transition text-xs outline-none text-on-surface font-semibold"
                />
              </div>

              {/* 6. Enable or disable switch */}
              <div className="flex flex-col gap-1.5 pt-2">
                <label className="text-[11px] font-extrabold text-on-surface-variant uppercase tracking-wider">Display Catalog Status</label>
                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-2 text-xs font-bold text-on-surface cursor-pointer">
                    <input 
                      type="radio" 
                      name="status"
                      checked={status === "enabled"}
                      onChange={() => setStatus("enabled")}
                      className="text-primary focus:ring-primary w-4 h-4"
                    />
                    <span>Enabled (Publish to Live Catalog)</span>
                  </label>
                  <label className="flex items-center gap-2 text-xs font-bold text-on-surface cursor-pointer">
                    <input 
                      type="radio" 
                      name="status"
                      checked={status === "disabled"}
                      onChange={() => setStatus("disabled")}
                      className="text-[#7b5800] focus:ring-[#7b5800] w-4 h-4"
                    />
                    <span>Disabled (Draft / Internal Only)</span>
                  </label>
                </div>
              </div>

              {/* Footer Save keys buttons */}
              <div className="flex items-center justify-end gap-3 pt-5 mt-3 border-t border-slate-100">
                <button 
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-5 py-2.5 border border-slate-200 hover:bg-slate-50 active:bg-slate-100 transition text-on-surface text-xs font-bold rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="px-6 py-2.5 bg-gradient-to-r from-primary to-secondary text-white text-xs font-extrabold rounded-xl shadow-md hover:shadow-lg transition cursor-pointer"
                >
                  {modalMode === "add" ? "Publish Service" : "Save Changes"}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
}
