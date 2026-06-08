import React, { useState, useEffect } from "react";

export default function PlatformSettings({
  theme,
  setTheme,
  hideGeneral = false,
  defaultTab = "general",
}: {
  theme: "light" | "dark" | "ocean";
  setTheme: (theme: "light" | "dark" | "ocean") => void;
  hideGeneral?: boolean;
  defaultTab?: "general" | "landing";
}) {
  const [activeTab, setActiveTab] = useState<"general" | "landing">(hideGeneral ? "landing" : defaultTab);

  // General Settings State
  const [websiteName, setWebsiteName] = useState("");
  const [logo, setLogo] = useState("");
  const [logoMode, setLogoMode] = useState<"symbol" | "manual">("symbol");
  const [whatsapp, setWhatsapp] = useState("");
  const [instagram, setInstagram] = useState("");
  const [email, setEmail] = useState("");
  const [businessInfo, setBusinessInfo] = useState("");

  // Landing Page Editor State
  const [heroTitle, setHeroTitle] = useState("");
  const [heroSubtitle, setHeroSubtitle] = useState("");
  const [heroButtonText, setHeroButtonText] = useState("");
  const [stat1Value, setStat1Value] = useState("");
  const [stat1Label, setStat1Label] = useState("");
  const [stat2Value, setStat2Value] = useState("");
  const [stat2Label, setStat2Label] = useState("");
  const [animationStyle, setAnimationStyle] = useState("float");
  const [servicesTitle, setServicesTitle] = useState("");
  const [servicesSubtitle, setServicesSubtitle] = useState("");
  const [testimonialsTitle, setTestimonialsTitle] = useState("");
  const [testimonialsSubtitle, setTestimonialsSubtitle] = useState("");
  const [ctaTitle, setCtaTitle] = useState("");
  const [ctaDescription, setCtaDescription] = useState("");
  const [ctaButtonText, setCtaButtonText] = useState("");

  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState("");

  useEffect(() => {
    fetch("/api/settings")
      .then((res) => res.json())
      .then((data) => {
        if (data) {
          setWebsiteName(data.websiteName || "");
          const currentLogo = data.logo || "";
          setLogo(currentLogo);
          if (currentLogo.startsWith("data:") || currentLogo.startsWith("http")) {
            setLogoMode("manual");
          } else {
            setLogoMode("symbol");
          }
          setWhatsapp(data.whatsapp || "");
          setInstagram(data.instagram || "");
          setEmail(data.email || "");
          setBusinessInfo(data.businessInfo || "");
          
          // Landing page editor default assign
          setHeroTitle(data.heroTitle || "Bantu Tugasmu Tanpa Ribet");
          setHeroSubtitle(data.heroSubtitle || "");
          setHeroButtonText(data.heroButtonText || "Pesan Sekarang");
          setStat1Value(data.stat1Value || "5,000+");
          setStat1Label(data.stat1Label || "Order Selesai");
          setStat2Value(data.stat2Value || "4.9/5");
          setStat2Label(data.stat2Label || "Rating Kepuasan");
          setAnimationStyle(data.animationStyle || "float");
          setServicesTitle(data.servicesTitle || "Jenis Jasa Kami");
          setServicesSubtitle(data.servicesSubtitle || "");
          setTestimonialsTitle(data.testimonialsTitle || "Apa Kata Mereka?");
          setTestimonialsSubtitle(data.testimonialsSubtitle || "");
          setCtaTitle(data.ctaTitle || "Sudah Siap Menyelesaikan Tugasmu?");
          setCtaDescription(data.ctaDescription || "");
          setCtaButtonText(data.ctaButtonText || "Chat WhatsApp Sekarang");
        }
      })
      .catch((err) => console.error("Error loading web settings", err));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveSuccess(false);
    setSaveError("");

    try {
      const response = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          websiteName,
          logo,
          whatsapp,
          instagram,
          email,
          businessInfo,
          // Landing Page Editor State Data
          heroTitle,
          heroSubtitle,
          heroButtonText,
          stat1Value,
          stat1Label,
          stat2Value,
          stat2Label,
          animationStyle,
          servicesTitle,
          servicesSubtitle,
          testimonialsTitle,
          testimonialsSubtitle,
          ctaTitle,
          ctaDescription,
          ctaButtonText
        }),
      });

      if (!response.ok) {
        throw new Error("Gagal menyimpan pengaturan platform.");
      }

      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err: any) {
      setSaveError(err.message || "Gagal menghubungi server database.");
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 w-full animate-fade-in font-sans text-left">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-display font-extrabold text-on-surface">Platform & Landing Page Editor</h2>
          <p className="text-sm text-on-surface-variant mt-1 font-medium font-sans">Kustomisasi identitas aplikasi SaaS, nomor kontak, serta deskripsi penawaran resmi JokiTugas Sikobae.</p>
        </div>

        {/* Tab Selector */}
        {!hideGeneral && (
          <div className="inline-flex bg-slate-100 p-1 rounded-full border border-slate-200 self-start">
            <button
              onClick={() => setActiveTab("general")}
              className={`px-5 py-2 rounded-full text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
                activeTab === "general"
                  ? "bg-primary text-white shadow"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              <span className="material-symbols-outlined text-[15px]">settings</span>
              General Info
            </button>
            <button
              onClick={() => setActiveTab("landing")}
              className={`px-5 py-2 rounded-full text-xs font-bold transition flex items-center gap-2 cursor-pointer ${
                activeTab === "landing"
                  ? "bg-primary text-white shadow"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              <span className="material-symbols-outlined text-[15px]">palette</span>
              Landing Page Editor
            </button>
          </div>
        )}
      </div>

      <div className="bg-white rounded-3xl p-6 md:p-8 shadow-[0px_10px_30px_rgba(51,65,85,0.03)] border border-[#c1c7d3]/20 max-w-3xl">
        {saveSuccess && (
          <div className="mb-6 p-4 bg-green-50 text-green-700 rounded-2xl border border-green-200 font-bold flex items-center gap-2.5 text-xs">
            <span className="material-symbols-outlined text-[18px]">check_circle</span>
            Pengaturan platform berhasil diperbarui! Perubahan ini berdampak langsung pada Landing Page secara cepat.
          </div>
        )}

        {saveError && (
          <div className="mb-6 p-4 bg-error-container text-error rounded-2xl border border-error/20 font-bold flex items-center gap-2.5 text-xs">
            <span className="material-symbols-outlined text-[18px]">error</span>
            {saveError}
          </div>
        )}

        <form onSubmit={handleSave} className="flex flex-col gap-6">
          {activeTab === "general" && (
            <div className="flex flex-col gap-5 animate-slide-up font-sans text-left">
              {/* Admin Theme Selector Card */}
              <div className="p-5 bg-slate-50/70 border border-slate-200/50 rounded-2xl flex flex-col gap-4 mb-2">
                <div className="flex flex-col gap-1">
                  <h4 className="text-xs font-bold text-primary uppercase tracking-wider font-sans flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[15px]">palette</span>
                    PILIH THEME ADMIN DASHBOARD
                  </h4>
                  <p className="text-[11px] text-on-surface-variant font-medium">
                    Kustomisasi tampilan visual area panel admin sesuai preferensi Anda. Perubahan akan langsung disimpan dan aktif secara permanen.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {/* Light Mode Card */}
                  <button
                    type="button"
                    onClick={() => {
                      setTheme("light");
                      localStorage.setItem("adminTheme", "light");
                    }}
                    className={`relative p-4 rounded-xl border transition-all text-left flex flex-col gap-3 cursor-pointer group ${
                      theme === "light"
                        ? "border-blue-500 bg-white shadow-md ring-2 ring-blue-500/20"
                        : "border-slate-200 hover:border-slate-300 bg-white/50"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="material-symbols-outlined text-amber-500 font-bold text-lg">
                        light_mode
                      </span>
                      {theme === "light" && (
                        <span className="material-symbols-outlined text-blue-500 text-xs font-extrabold bg-blue-500/10 p-1 rounded-full">
                          check
                        </span>
                      )}
                    </div>
                    <div>
                      <h5 className="text-xs font-bold text-slate-800">☀️ Light Mode</h5>
                      <p className="text-[10px] text-slate-500 mt-1 leading-snug">Clean and professional minimalist look.</p>
                    </div>
                  </button>

                  {/* Dark Mode Card */}
                  <button
                    type="button"
                    onClick={() => {
                      setTheme("dark");
                      localStorage.setItem("adminTheme", "dark");
                    }}
                    className={`relative p-4 rounded-xl border transition-all text-left flex flex-col gap-3 cursor-pointer group ${
                      theme === "dark"
                        ? "border-blue-400 bg-slate-900 shadow-md ring-2 ring-blue-500/20 text-white"
                        : "border-slate-200 hover:border-slate-300 bg-white/50"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="material-symbols-outlined text-blue-400 font-bold text-lg">
                        dark_mode
                      </span>
                      {theme === "dark" && (
                        <span className="material-symbols-outlined text-blue-400 text-xs font-extrabold bg-blue-500/20 p-1 rounded-full">
                          check
                        </span>
                      )}
                    </div>
                    <div>
                      <h5 className="text-xs font-bold text-slate-800 group-hover:text-slate-900 dark:text-slate-200">🌙 Dark Mode</h5>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1 leading-snug">Premium dark mode with high contrast elements.</p>
                    </div>
                  </button>

                  {/* Ocean Glass Card */}
                  <button
                    type="button"
                    onClick={() => {
                      setTheme("ocean");
                      localStorage.setItem("adminTheme", "ocean");
                    }}
                    className={`relative p-4 rounded-xl border transition-all text-left flex flex-col gap-3 overflow-hidden cursor-pointer group ${
                      theme === "ocean"
                        ? "border-sky-500 bg-gradient-to-br from-sky-400/20 to-sky-600/10 shadow-lg shadow-sky-500/5 ring-2 ring-sky-500/20"
                        : "border-slate-200 hover:border-slate-300 bg-white/50"
                    }`}
                  >
                    <div className="flex items-center justify-between relative z-10">
                      <span className="material-symbols-outlined text-sky-600 font-bold text-lg">
                        water
                      </span>
                      {theme === "ocean" && (
                        <span className="material-symbols-outlined text-sky-600 text-xs font-extrabold bg-sky-500/20 p-1 rounded-full">
                          check
                        </span>
                      )}
                    </div>
                    <div className="relative z-10">
                      <h5 className="text-xs font-bold text-slate-800">🌊 Ocean Glass</h5>
                      <p className="text-[10px] text-slate-500 mt-1 leading-snug">Glassmorphism styled with gorgeous sky blue vibes.</p>
                    </div>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Website Name */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-on-surface font-sans">Nama Website / App Title</label>
                  <input
                    type="text"
                    required
                    value={websiteName}
                    onChange={(e) => setWebsiteName(e.target.value)}
                    className="bg-slate-50 border border-transparent rounded-xl py-3 px-4 focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary/20 transition text-xs text-on-surface outline-none font-sans"
                    placeholder="e.g., JokiTugas Sikobae"
                  />
                </div>

                {/* Logo Section supporting both Manual Upload & Material Icon Symbol */}
                <div className="flex flex-col gap-2 border border-slate-200/60 p-4 rounded-2xl bg-slate-50/20">
                  <span className="text-xs font-bold text-on-surface font-sans">Logo Website / Brand</span>
                  
                  {/* Selector Mode Tabs */}
                  <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
                    <button
                      type="button"
                      onClick={() => {
                        setLogoMode("symbol");
                        if (logo.startsWith("data:") || logo.startsWith("http")) {
                          setLogo("spa");
                        }
                      }}
                      className={`py-1 rounded-md text-[10px] font-bold transition cursor-pointer ${
                        logoMode === "symbol"
                          ? "bg-white text-primary shadow-xs"
                          : "text-on-surface-variant hover:text-on-surface"
                      }`}
                    >
                      Icon Symbol ID
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setLogoMode("manual");
                        if (!logo.startsWith("data:") && !logo.startsWith("http")) {
                          setLogo(""); // clear symbol to trigger file uploader display
                        }
                      }}
                      className={`py-1 rounded-md text-[10px] font-bold transition cursor-pointer ${
                        logoMode === "manual"
                          ? "bg-white text-primary shadow-xs"
                          : "text-on-surface-variant hover:text-on-surface"
                      }`}
                    >
                      Upload Gambar Manual
                    </button>
                  </div>

                  {/* Mode 1 - Text Symbol */}
                  {logoMode === "symbol" ? (
                    <div className="flex flex-col gap-2 mt-1">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-primary-container/20 flex items-center justify-center shrink-0 border border-primary/10">
                          <span className="material-symbols-outlined text-primary font-bold">
                            {logo || "spa"}
                          </span>
                        </div>
                        <div className="flex-1">
                          <input
                            type="text"
                            required={logoMode === "symbol"}
                            value={logo}
                            onChange={(e) => setLogo(e.target.value)}
                            className="w-full bg-slate-50 border border-slate-200/50 rounded-xl py-2 px-3 focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary/20 transition text-xs font-mono outline-none"
                            placeholder="e.g., spa, flight, terminal"
                          />
                        </div>
                      </div>
                      <span className="text-[9px] text-on-surface-variant leading-normal">
                        Masukkan nama Google Material Icon (seperti <b>spa</b>, <b>terminal</b>, <b>flight</b>, dll).
                      </span>
                    </div>
                  ) : (
                    // Mode 2 - Upload Manual Image
                    <div className="flex flex-col gap-2.5 mt-1">
                      {logo && (logo.startsWith("data:") || logo.startsWith("http")) ? (
                        <div className="flex items-center gap-3 bg-white p-2.5 rounded-xl border border-slate-100">
                          <div className="w-12 h-12 rounded-lg overflow-hidden bg-slate-50 border border-slate-200/50 flex items-center justify-center shrink-0">
                            <img
                              src={logo}
                              alt="Logo Upload"
                              className="w-full h-full object-contain"
                              referrerPolicy="no-referrer"
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-[10px] font-bold text-on-surface truncate">Logo Kustom</p>
                            <p className="text-[9px] text-green-600 font-semibold">Telah diunggah & aktif</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setLogo("spa");
                              setLogoMode("symbol");
                            }}
                            className="p-1 px-2 text-[9px] font-bold bg-red-50 text-red-600 hover:bg-red-100 transition rounded-lg cursor-pointer"
                          >
                            Hapus
                          </button>
                        </div>
                      ) : (
                        <div
                          onDragOver={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                          }}
                          onDrop={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            const files = e.dataTransfer.files;
                            if (files && files.length > 0) {
                              const file = files[0];
                              if (file.type.startsWith("image/")) {
                                const reader = new FileReader();
                                reader.onload = (event) => {
                                  if (event.target?.result) {
                                    setLogo(event.target.result as string);
                                  }
                                };
                                reader.readAsDataURL(file);
                              }
                            }
                          }}
                          onClick={() => {
                            const inputEle = document.getElementById("manual-logo-picker");
                            if (inputEle) {
                              inputEle.click();
                            }
                          }}
                          className="border border-dashed border-slate-300 hover:border-primary/55 hover:bg-slate-50 transition rounded-xl p-4 flex flex-col items-center justify-center text-center cursor-pointer min-h-[90px]"
                        >
                          <input
                            id="manual-logo-picker"
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const files = e.target.files;
                              if (files && files.length > 0) {
                                const file = files[0];
                                const reader = new FileReader();
                                reader.onload = (event) => {
                                  if (event.target?.result) {
                                    setLogo(event.target.result as string);
                                  }
                                };
                                reader.readAsDataURL(file);
                              }
                            }}
                          />
                          <span className="material-symbols-outlined text-slate-400 text-xl mb-1">
                            cloud_upload
                          </span>
                          <p className="text-[10px] font-bold text-on-surface">Pilih file logo atau seret</p>
                          <p className="text-[8px] text-on-surface-variant mt-0.5">PNG, JPG, JPEG, SVG, WebP (maks 5MB)</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {/* WhatsApp */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-on-surface font-sans">Nomor WhatsApp Admin</label>
                  <input
                    type="text"
                    required
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    className="bg-slate-50 border border-transparent rounded-xl py-3 px-4 focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary/20 transition text-xs text-on-surface outline-none font-sans"
                    placeholder="e.g., 085950077731"
                  />
                </div>

                {/* Instagram */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-on-surface font-sans">Akun Instagram</label>
                  <input
                    type="text"
                    required
                    value={instagram}
                    onChange={(e) => setInstagram(e.target.value)}
                    className="bg-slate-50 border border-transparent rounded-xl py-3 px-4 focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary/20 transition text-xs text-on-surface outline-none font-sans"
                    placeholder="e.g., sikobae.academic"
                  />
                </div>

                {/* Email Address */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-on-surface font-sans">Alamat Email Bisnis</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="bg-slate-50 border border-transparent rounded-xl py-3 px-4 focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary/20 transition text-xs text-on-surface outline-none font-sans"
                    placeholder="e.g., halo@sikobae.com"
                  />
                </div>
              </div>

              {/* Business Info Description */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-on-surface font-sans">Deskripsi Narasi Bisnis (Landing Page Banner)</label>
                <textarea
                  value={businessInfo}
                  onChange={(e) => setBusinessInfo(e.target.value)}
                  rows={4}
                  className="bg-slate-50 border border-transparent rounded-2xl py-3 px-4 focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary/20 transition text-xs text-on-surface font-sans leading-relaxed outline-none resize-none"
                  placeholder="Berikan info lengkap seputar deskripsi platform..."
                />
              </div>
            </div>
          )}

          {activeTab === "landing" && (
            <div className="flex flex-col gap-6 animate-slide-up">
              {/* SECTION 1 - HERO */}
              <div className="p-5 bg-slate-50/70 border border-slate-200/50 rounded-2xl flex flex-col gap-4">
                <h4 className="text-xs font-bold text-primary uppercase tracking-wider font-sans">SECTION 1 - HERO BANNER</h4>
                
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-on-surface">Hero Title</label>
                  <input
                    type="text"
                    required
                    value={heroTitle}
                    onChange={(e) => setHeroTitle(e.target.value)}
                    className="bg-white border border-slate-200 rounded-xl py-2.5 px-4 focus:border-primary focus:ring-1 focus:ring-primary/20 transition text-xs text-on-surface outline-none"
                    placeholder="Bantu Tugasmu Tanpa Ribet"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
                  <div className="flex flex-col gap-1.5 md:col-span-2">
                    <label className="text-xs font-semibold text-on-surface">Hero Subtitle</label>
                    <input
                      type="text"
                      required
                      value={heroSubtitle}
                      onChange={(e) => setHeroSubtitle(e.target.value)}
                      className="bg-white border border-slate-200 rounded-xl py-2.5 px-4 focus:border-primary focus:ring-1 focus:ring-primary/20 transition text-xs text-on-surface outline-none"
                      placeholder="Fokuskah pada hal yang penting..."
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-semibold text-on-surface">Hero Button Text</label>
                    <input
                      type="text"
                      required
                      value={heroButtonText}
                      onChange={(e) => setHeroButtonText(e.target.value)}
                      className="bg-white border border-slate-200 rounded-xl py-2.5 px-4 focus:border-primary focus:ring-1 focus:ring-primary/20 transition text-xs text-on-surface outline-none"
                      placeholder="Pesan Sekarang"
                    />
                  </div>
                </div>
              </div>

              {/* SECTION 1.5 - STATISTICS COUNTERS */}
              <div className="p-5 bg-slate-50/70 border border-slate-200/50 rounded-2xl flex flex-col gap-4">
                <div className="flex items-center gap-2">
                  <h4 className="text-xs font-bold text-primary uppercase tracking-wider font-sans">SECTION 1.5 - COUNTER STATISTIK (LANDING HERO)</h4>
                  <span className="px-1.5 py-0.5 bg-primary/10 text-primary text-[9px] rounded-md font-extrabold uppercase animate-pulse">
                    Animasi & Live Sync
                  </span>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Stat 1 */}
                  <div className="p-4 bg-white border border-slate-200/60 rounded-xl flex flex-col gap-3 shadow-xs">
                    <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-base text-primary">analytics</span>
                      Statistik 1 (e.g. Order Selesai)
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="flex flex-col gap-1">
                        <label className="text-[10px] font-bold text-on-surface-variant">Angka/Nilai</label>
                        <input
                          type="text"
                          required
                          value={stat1Value}
                          onChange={(e) => setStat1Value(e.target.value)}
                          className="bg-slate-50 border border-slate-200/60 rounded-lg py-2 px-3 text-xs text-on-surface outline-none focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary/10 transition"
                          placeholder="e.g. 5,000+"
                        />
                      </div>
                      <div className="flex flex-col gap-1">
                        <label className="text-[10px] font-bold text-on-surface-variant">Label / Keterangan</label>
                        <input
                          type="text"
                          required
                          value={stat1Label}
                          onChange={(e) => setStat1Label(e.target.value)}
                          className="bg-slate-50 border border-slate-200/60 rounded-lg py-2 px-3 text-xs text-on-surface outline-none focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary/10 transition"
                          placeholder="e.g. Order Selesai"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Stat 2 */}
                  <div className="p-4 bg-white border border-slate-200/60 rounded-xl flex flex-col gap-3 shadow-xs">
                    <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-base text-primary">star_rate</span>
                      Statistik 2 (e.g. Rating Kepuasan)
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="flex flex-col gap-1">
                        <label className="text-[10px] font-bold text-on-surface-variant">Angka/Nilai</label>
                        <input
                          type="text"
                          required
                          value={stat2Value}
                          onChange={(e) => setStat2Value(e.target.value)}
                          className="bg-slate-50 border border-slate-200/60 rounded-lg py-2 px-3 text-xs text-on-surface outline-none focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary/10 transition"
                          placeholder="e.g. 4.9/5"
                        />
                      </div>
                      <div className="flex flex-col gap-1">
                        <label className="text-[10px] font-bold text-on-surface-variant">Label / Keterangan</label>
                        <input
                          type="text"
                          required
                          value={stat2Label}
                          onChange={(e) => setStat2Label(e.target.value)}
                          className="bg-slate-50 border border-slate-200/60 rounded-lg py-2 px-3 text-xs text-on-surface outline-none focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary/10 transition"
                          placeholder="e.g. Rating Kepuasan"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* ANIMASI LANDING PAGE */}
              <div className="p-5 bg-slate-50/70 border border-slate-200/50 rounded-2xl flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <h4 className="text-xs font-bold text-primary uppercase tracking-wider font-sans">EFEK ANIMASI LANDING PAGE (HERO & COUNTER)</h4>
                    <span className="px-1.5 py-0.5 bg-secondary/10 text-secondary text-[9px] rounded-md font-extrabold uppercase animate-pulse">
                      Interactive
                    </span>
                  </div>
                </div>
                
                <p className="text-[11px] text-on-surface-variant font-medium mt-[-5px]">
                  Pilih gaya animasi yang paling menarik perhatian klien Anda saat pertama kali membuka Landing Page.
                </p>

                <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                  {[
                    { id: "float", name: "Float", desc: "Melayang Lembut", icon: "bubble_chart" },
                    { id: "bounce", name: "Bouncy", desc: "Pegas & Membal", icon: "toys_fan" },
                    { id: "glow", name: "Glow Ambient", desc: "Cahaya Berpijar", icon: "wb_twilight" },
                    { id: "3d_tilt", name: "3D Perspective", desc: "Mengikuti Kursor", icon: "3d_rotation" },
                    { id: "particles", name: "Particles Bubble", desc: "Partikel Terbang", icon: "grain" }
                  ].map((style) => {
                    const isSelected = animationStyle === style.id;
                    return (
                      <button
                        key={style.id}
                        type="button"
                        onClick={() => setAnimationStyle(style.id)}
                        className={`p-3 rounded-xl border flex flex-col items-center text-center transition-all duration-300 cursor-pointer ${
                          isSelected
                            ? "bg-primary/5 border-primary shadow-xs ring-1 ring-primary/20 scale-[1.03]"
                            : "bg-white border-slate-250/50 hover:border-slate-300 hover:bg-slate-50 text-slate-700"
                        }`}
                      >
                        <span className={`material-symbols-outlined text-2xl mb-1.5 ${isSelected ? "text-primary" : "text-slate-400"}`}>
                          {style.icon}
                        </span>
                        <span className="text-[11px] font-extrabold block text-on-surface leading-tight">{style.name}</span>
                        <span className="text-[9px] text-on-surface-variant leading-none font-medium mt-1">{style.desc}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* SECTION 2 - SERVICES */}
              <div className="p-5 bg-slate-50/70 border border-slate-200/50 rounded-2xl flex flex-col gap-4">
                <h4 className="text-xs font-bold text-primary uppercase tracking-wider font-sans">SECTION 2 - SERVICES</h4>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-semibold text-on-surface">Services Title</label>
                    <input
                      type="text"
                      required
                      value={servicesTitle}
                      onChange={(e) => setServicesTitle(e.target.value)}
                      className="bg-white border border-slate-200 rounded-xl py-2.5 px-4 focus:border-primary focus:ring-1 focus:ring-primary/20 transition text-xs text-on-surface outline-none"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-semibold text-on-surface">Services Subtitle</label>
                    <input
                      type="text"
                      required
                      value={servicesSubtitle}
                      onChange={(e) => setServicesSubtitle(e.target.value)}
                      className="bg-white border border-slate-200 rounded-xl py-2.5 px-4 focus:border-primary focus:ring-1 focus:ring-primary/20 transition text-xs text-on-surface outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* SECTION 3 - TESTIMONIALS */}
              <div className="p-5 bg-slate-50/70 border border-slate-200/50 rounded-2xl flex flex-col gap-4">
                <h4 className="text-xs font-bold text-primary uppercase tracking-wider font-sans">SECTION 3 - TESTIMONIALS</h4>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-semibold text-on-surface">Testimonials Title</label>
                    <input
                      type="text"
                      required
                      value={testimonialsTitle}
                      onChange={(e) => setTestimonialsTitle(e.target.value)}
                      className="bg-white border border-slate-200 rounded-xl py-2.5 px-4 focus:border-primary focus:ring-1 focus:ring-primary/20 transition text-xs text-on-surface outline-none"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-semibold text-on-surface">Testimonials Subtitle</label>
                    <input
                      type="text"
                      required
                      value={testimonialsSubtitle}
                      onChange={(e) => setTestimonialsSubtitle(e.target.value)}
                      className="bg-white border border-slate-200 rounded-xl py-2.5 px-4 focus:border-primary focus:ring-1 focus:ring-primary/20 transition text-xs text-on-surface outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* SECTION 4 - CTA */}
              <div className="p-5 bg-slate-50/70 border border-slate-200/50 rounded-2xl flex flex-col gap-4">
                <h4 className="text-xs font-bold text-primary uppercase tracking-wider font-sans">SECTION 4 - CALL TO ACTION (CTA)</h4>
                
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-on-surface">CTA Title</label>
                  <input
                    type="text"
                    required
                    value={ctaTitle}
                    onChange={(e) => setCtaTitle(e.target.value)}
                    className="bg-white border border-slate-200 rounded-xl py-2.5 px-4 focus:border-primary focus:ring-1 focus:ring-primary/20 transition text-xs text-on-surface outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-semibold text-on-surface">CTA Description</label>
                    <textarea
                      required
                      value={ctaDescription}
                      onChange={(e) => setCtaDescription(e.target.value)}
                      rows={2}
                      className="bg-white border border-slate-200 rounded-xl py-2.5 px-4 focus:border-primary focus:ring-1 focus:ring-primary/20 transition text-xs text-on-surface font-sans leading-relaxed outline-none resize-none"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-semibold text-on-surface">CTA Button Text</label>
                    <input
                      type="text"
                      required
                      value={ctaButtonText}
                      onChange={(e) => setCtaButtonText(e.target.value)}
                      className="bg-white border border-slate-200 rounded-xl py-2.5 px-4 focus:border-primary focus:ring-1 focus:ring-primary/20 transition text-xs text-on-surface outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Action Button */}
          <div className="flex justify-end pt-4 border-t border-slate-100">
            <button
              type="submit"
              disabled={isSaving}
              className="px-8 py-3 bg-gradient-to-r from-primary to-secondary text-white rounded-full text-xs font-bold shadow-md hover:shadow-lg hover:scale-[1.02] active:scale-95 transition-all cursor-pointer flex items-center gap-2"
            >
              <span className="material-symbols-outlined text-[16px]">{isSaving ? "sync" : "save"}</span>
              {isSaving ? "Saving..." : "Save Settings Platform"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
