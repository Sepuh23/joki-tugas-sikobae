import React, { useState, useEffect } from "react";

interface TrainingRule {
  id: string;
  trigger: string;
  response: string;
}

export default function AISettings() {
  const [provider, setProvider] = useState("Gemini");
  const [apiKey, setApiKey] = useState("");
  const [model, setModel] = useState("gemini-1.5-flash");
  const [systemPrompt, setSystemPrompt] = useState("");
  const [trainingRules, setTrainingRules] = useState<TrainingRule[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState("");

  // Training form state
  const [newTrigger, setNewTrigger] = useState("");
  const [newResponse, setNewResponse] = useState("");
  const [editingRuleId, setEditingRuleId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const providers = ["Gemini", "OpenAI", "Claude", "Grok", "DeepSeek"];

  const getModelsByProvider = (p: string) => {
    switch (p) {
      case "Gemini":
        return ["gemini-1.5-flash", "gemini-1.5-pro", "gemini-3.5-flash", "gemini-2.0-flash-exp"];
      case "OpenAI":
        return ["gpt-4o", "gpt-4o-mini", "gpt-3.5-turbo"];
      case "Claude":
        return ["claude-3-5-sonnet", "claude-3-opus", "claude-3-haiku"];
      case "Grok":
        return ["grok-beta", "grok-2"];
      case "DeepSeek":
        return ["deepseek-chat", "deepseek-coder"];
      default:
        return ["default-model"];
    }
  };

  useEffect(() => {
    // Fetch live settings on mount
    fetch("/api/ai-settings")
      .then((res) => res.json())
      .then((data) => {
        if (data) {
          setProvider(data.provider || "Gemini");
          setApiKey(data.apiKey || "");
          setModel(data.model || "gemini-1.5-flash");
          setSystemPrompt(data.systemPrompt || "");
          if (Array.isArray(data.trainingRules)) {
            setTrainingRules(data.trainingRules);
          }
        }
      })
      .catch((err) => console.error("Error loading AI Config", err));
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveSuccess(false);
    setSaveError("");

    try {
      const response = await fetch("/api/ai-settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider,
          apiKey,
          model,
          systemPrompt,
          trainingRules,
        }),
      });

      if (!response.ok) {
        throw new Error("Gagal menyimpan preferensi AI.");
      }

      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err: any) {
      setSaveError(err.message || "Gagal menghubungkan ke server.");
    } finally {
      setIsSaving(false);
    }
  };

  const syncRulesToBackend = async (rulesList: TrainingRule[]) => {
    try {
      await fetch("/api/ai-settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider,
          apiKey,
          model,
          systemPrompt,
          trainingRules: rulesList,
        }),
      });
    } catch (e) {
      console.error("Gagal sinkronisasi training rules ke backend", e);
    }
  };

  const handleSaveRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTrigger.trim() || !newResponse.trim()) return;

    let updated: TrainingRule[];
    if (editingRuleId) {
      updated = trainingRules.map((r) =>
        r.id === editingRuleId
          ? { ...r, trigger: newTrigger.trim().toLowerCase(), response: newResponse.trim() }
          : r
      );
      setEditingRuleId(null);
    } else {
      const newRule = {
        id: `tr-${Date.now()}`,
        trigger: newTrigger.trim().toLowerCase(),
        response: newResponse.trim(),
      };
      updated = [...trainingRules, newRule];
    }

    setTrainingRules(updated);
    setNewTrigger("");
    setNewResponse("");
    syncRulesToBackend(updated);
  };

  const handleEditRule = (rule: TrainingRule) => {
    setEditingRuleId(rule.id);
    setNewTrigger(rule.trigger);
    setNewResponse(rule.response);
  };

  const handleCancelEdit = () => {
    setEditingRuleId(null);
    setNewTrigger("");
    setNewResponse("");
  };

  const handleDeleteRule = (id: string) => {
    const updated = trainingRules.filter((r) => r.id !== id);
    setTrainingRules(updated);
    if (editingRuleId === id) {
      handleCancelEdit();
    }
    syncRulesToBackend(updated);
  };

  const filteredRules = trainingRules.filter(
    (r) =>
      (r.trigger || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (r.response || "").toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="flex flex-col gap-6 w-full animate-fade-in font-sans text-left">
      <div>
        <h2 className="text-2xl font-display font-extrabold text-on-surface flex items-center gap-2">
          <span className="material-symbols-outlined text-primary text-3xl font-light">psychology</span>
          AI Conversation Training Studio
        </h2>
        <p className="text-sm text-on-surface-variant mt-1 font-medium">
          Latih respon chatbot AI Sikobae dengan kata kunci khusus atau integrasikan provider AI utama pilihan Anda.
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start w-full">
        {/* LEFT COLUMN: CORE PROVIDER & SETTINGS CONFIG */}
        <div className="xl:col-span-5 flex flex-col gap-6 w-full">
          <div className="bg-white rounded-3xl p-6 md:p-8 shadow-[0px_10px_30px_rgba(51,65,85,0.03)] border border-[#c1c7d3]/20">
            <h3 className="text-sm font-bold text-on-surface flex items-center gap-2 mb-4 border-b border-slate-50 pb-3">
              <span className="material-symbols-outlined text-primary text-lg">tune</span>
              Konfigurasi Model & Sistem
            </h3>

            {saveSuccess && (
              <div className="mb-6 p-4 bg-green-50 text-green-700 rounded-2xl border border-green-200 font-bold flex items-center gap-2.5 text-xs">
                <span className="material-symbols-outlined text-[18px]">check_circle</span>
                Parameter utama AI berhasil disimpan!
              </div>
            )}

            {saveError && (
              <div className="mb-6 p-4 bg-error-container text-error rounded-2xl border border-error/20 font-bold flex items-center gap-2.5 text-xs">
                <span className="material-symbols-outlined text-[18px]">error</span>
                {saveError}
              </div>
            )}

            <form onSubmit={handleSave} className="flex flex-col gap-5">
              {/* Provider Selector Grid */}
              <div className="flex flex-col gap-2">
                <label className="text-xs font-bold text-on-surface">AI Model Provider</label>
                <div className="grid grid-cols-2 sm:grid-cols-5 xl:grid-cols-3 xl:col-span-1 gap-2">
                  {providers.map((p) => {
                    const isActive = provider === p;
                    return (
                      <button
                        key={p}
                        type="button"
                        onClick={() => {
                          setProvider(p);
                          setModel(getModelsByProvider(p)[0]);
                        }}
                        className={`py-2.5 px-2 rounded-xl text-xs font-extrabold border transition-all flex flex-col items-center justify-center gap-1.5 cursor-pointer ${
                          isActive
                            ? "bg-primary/5 border-primary text-primary shadow-xs"
                            : "bg-slate-50 hover:bg-slate-100 border-[#c1c7d3]/35 text-on-surface-variant"
                        }`}
                      >
                        <span className="material-symbols-outlined text-[18px]">
                          {p === "Gemini" ? "star" : p === "Claude" ? "filter_vintage" : "smart_toy"}
                        </span>
                        <span className="text-[10px]">{p}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* API Key */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-on-surface">API Credentials Key</label>
                <input
                  type="password"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="Masukkan API Key (Opsional - default env jika kosong)"
                  className="bg-slate-50 border border-slate-200/50 rounded-xl py-2.5 px-3.5 focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary/20 transition text-xs text-on-surface outline-none"
                />
                <p className="text-[10px] text-on-surface-variant font-medium">
                  Kosongkan untuk menggunakan API Key bawaan dari server environment.
                </p>
              </div>

              {/* Model Choice */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-on-surface">Active LLM Model</label>
                <div className="relative">
                  <select
                    value={model}
                    onChange={(e) => setModel(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200/50 rounded-xl py-2.5 px-3.5 text-xs text-on-surface outline-none cursor-pointer focus:bg-white focus:border-primary transition appearance-none"
                  >
                    {getModelsByProvider(provider).map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                  <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none text-base">
                    expand_more
                  </span>
                </div>
              </div>

              {/* System Prompt Instructions */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-on-surface">System Prompt / Personifikasi</label>
                <textarea
                  value={systemPrompt}
                  onChange={(e) => setSystemPrompt(e.target.value)}
                  rows={6}
                  className="bg-slate-50 border border-slate-200/50 rounded-2xl py-2.5 px-3.5 focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary/20 transition text-xs text-on-surface font-sans leading-relaxed outline-none resize-none"
                  placeholder="Petunjuk instruksi utama untuk kecerdasan chatbot..."
                />
              </div>

              {/* Submit */}
              <div className="flex justify-end pt-4 border-t border-slate-100">
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-6 py-2.5 bg-gradient-to-r from-primary to-secondary text-white rounded-full text-xs font-bold shadow-xs hover:scale-[1.02] active:scale-95 transition-all cursor-pointer flex items-center gap-2"
                >
                  <span className="material-symbols-outlined text-[16px]">{isSaving ? "sync" : "save"}</span>
                  {isSaving ? "Menyimpan..." : "Simpan AI Configuration"}
                </button>
              </div>
            </form>
          </div>
        </div>

        {/* RIGHT COLUMN: AI RESPONSE TRAINING (THE HEART OF TRAINING ENGINE) */}
        <div className="xl:col-span-7 flex flex-col gap-6 w-full">
          {/* Section A: Form to Add / Train a Rule */}
          <div className="bg-white rounded-3xl p-6 shadow-[0px_10px_30px_rgba(51,65,85,0.03)] border border-[#c1c7d3]/20">
            <h3 className="text-sm font-bold text-on-surface flex items-center gap-2 mb-4 border-b border-slate-50 pb-3">
              <span className="material-symbols-outlined text-primary text-lg">school</span>
              {editingRuleId ? "Perbarui Respon AI Terlatih" : "Latih Pemicu Respon AI Baru"}
            </h3>

            <form onSubmit={handleSaveRule} className="flex flex-col gap-4">
              <div className="grid grid-cols-1 gap-4">
                {/* Trigger keyword input */}
                <div className="flex flex-col gap-1.5">
                  <span className="text-xs font-bold text-on-surface flex items-center gap-1.5">
                    Kata Kunci / Syarat Chat Pemicu
                    <span className="px-1.5 py-0.5 bg-primary/10 text-primary text-[9px] rounded-md font-extrabold uppercase select-none">
                      Pemicu
                    </span>
                  </span>
                  <input
                    type="text"
                    required
                    value={newTrigger}
                    onChange={(e) => setNewTrigger(e.target.value)}
                    placeholder="Contoh: harga, biaya, brapa, halo, aman, garansi"
                    className="bg-slate-50 border border-slate-200/50 rounded-xl py-2.5 px-3.5 focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary/20 transition text-xs font-semibold outline-none"
                  />
                  <p className="text-[10px] text-on-surface-variant font-medium mt-0.5">
                    Chatbot akan langsung membalas pesan user jika pesan mengandung kata kunci ini (tidak sensitif huruf besar/kecil).
                  </p>
                </div>

                {/* Trained Response Input */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-on-surface flex items-center gap-1.5">
                      Respon Jawaban AI Yang Diharapkan
                      <span className="px-1.5 py-0.5 bg-secondary/10 text-secondary text-[9px] rounded-md font-extrabold uppercase select-none">
                        Jawaban
                      </span>
                    </span>
                    <span className="px-2 py-0.5 bg-slate-100 text-[9px] font-bold text-slate-600 rounded-md">
                      Gunakan <code className="font-mono bg-slate-200/50 px-1 text-primary">[nama]</code> untuk memanggil nama klien
                    </span>
                  </div>
                  <textarea
                    required
                    value={newResponse}
                    onChange={(e) => setNewResponse(e.target.value)}
                    rows={4}
                    placeholder="Tuliskan respon otomatis chatbot..."
                    className="bg-slate-50 border border-slate-200/50 rounded-2xl py-2.5 px-3.5 focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary/20 transition text-xs text-on-surface font-medium leading-relaxed outline-none resize-none"
                  />
                </div>
              </div>

              <div className="flex justify-end items-center gap-2 pt-1">
                {editingRuleId && (
                  <button
                    type="button"
                    onClick={handleCancelEdit}
                    className="px-4 py-2 hover:bg-slate-100 rounded-full text-xs font-bold text-on-surface-variant transition cursor-pointer"
                  >
                    Batal
                  </button>
                )}
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-primary hover:bg-primary-hover text-white rounded-full text-xs font-extrabold shadow-sm active:scale-95 transition flex items-center gap-2 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[16px]">
                    {editingRuleId ? "done_all" : "add_circle"}
                  </span>
                  {editingRuleId ? "Simpan Perubahan" : "Tambahkan Aturan"}
                </button>
              </div>
            </form>
          </div>

          {/* Section B: List of Trained Rules with Search */}
          <div className="bg-white rounded-3xl p-6 shadow-[0px_10px_30px_rgba(51,65,85,0.03)] border border-[#c1c7d3]/20 flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-50 pb-3">
              <div>
                <h3 className="text-sm font-bold text-on-surface flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-primary text-lg">local_library</span>
                  Daftar Aturan Respon AI Aktif ({trainingRules.length})
                </h3>
                <p className="text-[10px] text-on-surface-variant font-medium mt-0.5">
                  Aturan dengan kata kunci lebih panjang akan diprioritaskan terlebih dahulu untuk ketepatan.
                </p>
              </div>

              {/* Keyword Search */}
              <div className="relative w-full sm:w-48">
                <input
                  type="text"
                  placeholder="Cari kata kunci..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-250/20 rounded-full py-1.5 pl-8 pr-3 text-xs outline-none focus:bg-white focus:ring-1 focus:ring-primary/20 focus:border-primary transition"
                />
                <span className="material-symbols-outlined absolute left-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant text-sm select-none">
                  search
                </span>
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery("")}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface"
                  >
                    <span className="material-symbols-outlined text-xs">close</span>
                  </button>
                )}
              </div>
            </div>

            {filteredRules.length === 0 ? (
              <div className="py-8 text-center flex flex-col items-center justify-center text-on-surface-variant">
                <span className="material-symbols-outlined text-4xl text-slate-300 mb-2">find_in_page</span>
                <p className="text-xs font-bold">Tidak ada aturan yang cocok</p>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  {searchQuery ? "Ubah kata pencarian Anda" : "Silakan latih atau tambahkan pemicu pertama di atas."}
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-3.5 max-h-[460px] overflow-y-auto pr-1">
                {filteredRules.map((rule, idx) => (
                  <div
                    key={rule.id}
                    className="group relative p-4 bg-slate-50 hover:bg-slate-100/70 border border-slate-200/40 rounded-2xl transition flex flex-col gap-2.5 text-xs"
                  >
                    {/* Header: trigger / keyword */}
                    <div className="flex justify-between items-center border-b border-slate-200/20 pb-2">
                      <div className="flex items-center gap-2">
                        <span className="flex items-center justify-center w-5 h-5 rounded-full bg-primary/10 text-primary text-[10px] font-extrabold">
                          {idx + 1}
                        </span>
                        <div className="flex items-center gap-1.5 font-mono text-[11px] font-extrabold text-primary bg-primary/5 border border-primary/25 px-2.5 py-1 rounded-lg">
                          <span className="material-symbols-outlined text-xs font-bold leading-none">key</span>
                          {rule.trigger}
                        </div>
                      </div>
                      
                      {/* Actions hover */}
                      <div className="flex items-center gap-1 opacity-90 sm:opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => handleEditRule(rule)}
                          className="p-1.5 text-slate-600 hover:text-primary hover:bg-white rounded-lg transition shadow-xs cursor-pointer"
                          title="Edit Aturan"
                        >
                          <span className="material-symbols-outlined text-base">edit</span>
                        </button>
                        <button
                          onClick={() => handleDeleteRule(rule.id)}
                          className="p-1.5 text-slate-600 hover:text-red-600 hover:bg-white rounded-lg transition shadow-xs cursor-pointer"
                          title="Hapus Aturan"
                        >
                          <span className="material-symbols-outlined text-base">delete</span>
                        </button>
                      </div>
                    </div>

                    {/* Response body */}
                    <p className="text-on-surface font-medium whitespace-pre-wrap leading-relaxed text-[11px]">
                      {rule.response}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
