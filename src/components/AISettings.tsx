import React, { useState, useEffect } from "react";

export default function AISettings() {
  const [provider, setProvider] = useState("Gemini");
  const [apiKey, setApiKey] = useState("");
  const [model, setModel] = useState("gemini-1.5-flash");
  const [systemPrompt, setSystemPrompt] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState("");

  const providers = ["Gemini", "OpenAI", "Claude", "Grok", "DeepSeek"];

  const getModelsByProvider = (p: string) => {
    switch (p) {
      case "Gemini":
        return ["gemini-1.5-flash", "gemini-1.5-pro", "gemini-2.0-flash-exp"];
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

  return (
    <div className="flex flex-col gap-6 w-full animate-fade-in font-sans text-left">
      <div>
        <h2 className="text-2xl font-display font-extrabold text-on-surface">AI Settings</h2>
        <p className="text-sm text-on-surface-variant mt-1 font-medium">Atur model bahasa (LLM), API credentials, instruksi sistem prompt, dan provider AI Sikobae.</p>
      </div>

      <div className="bg-white rounded-3xl p-6 md:p-8 shadow-[0px_10px_30px_rgba(51,65,85,0.03)] border border-[#c1c7d3]/20 max-w-2xl">
        {saveSuccess && (
          <div className="mb-6 p-4 bg-green-50 text-green-700 rounded-2xl border border-green-200 font-bold flex items-center gap-2.5 text-xs">
            <span className="material-symbols-outlined text-[18px]">check_circle</span>
            Konfigurasi AI berhasil diperbarui secara real-time!
          </div>
        )}

        {saveError && (
          <div className="mb-6 p-4 bg-error-container text-error rounded-2xl border border-error/20 font-bold flex items-center gap-2.5 text-xs">
            <span className="material-symbols-outlined text-[18px]">error</span>
            {saveError}
          </div>
        )}

        <form onSubmit={handleSave} className="flex flex-col gap-6">
          {/* Provider Selector Grid */}
          <div className="flex flex-col gap-2">
            <label className="text-xs font-bold text-on-surface">AI Model Provider</label>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {providers.map((p) => {
                const isActive = provider === p;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => {
                      setProvider(p);
                      // Set default model on change
                      setModel(getModelsByProvider(p)[0]);
                    }}
                    className={`py-3 px-2 rounded-xl text-xs font-extrabold border transition-all flex flex-col items-center justify-center gap-2 cursor-pointer ${
                      isActive
                        ? "bg-primary/5 border-primary text-primary shadow-sm"
                        : "bg-slate-50 hover:bg-slate-100 border-[#c1c7d3]/30 text-on-surface-variant"
                    }`}
                  >
                    <span className="material-symbols-outlined text-[20px]">
                      {p === "Gemini" ? "star" : p === "Claude" ? "filter_vintage" : "smart_toy"}
                    </span>
                    {p}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* API Key */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-on-surface">Integrasi API Key</label>
              <input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="Masukkan API Key (Opsional - default env key jika kosong)"
                className="bg-slate-50 border border-transparent rounded-xl py-3 px-4 focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary/20 transition text-xs text-on-surface outline-none"
              />
              <p className="text-[10px] text-on-surface-variant font-medium mt-0.5">Biarkan kosong untuk menggunakan kunci utama dari server environment.</p>
            </div>

            {/* Model Selection Dropdown */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-bold text-on-surface">Active LLM Model</label>
              <div className="relative">
                <select
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  className="w-full bg-slate-50 border border-transparent rounded-xl py-3 px-4 text-xs text-on-surface outline-none cursor-pointer focus:bg-white focus:border-primary transition appearance-none"
                >
                  {getModelsByProvider(provider).map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
                <span className="material-symbols-outlined absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant pointer-events-none text-base">expand_more</span>
              </div>
            </div>
          </div>

          {/* System Prompt (Instruction text area) */}
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-on-surface font-sans">System Prompt / Core Persona Instructions</label>
            <textarea
              value={systemPrompt}
              onChange={(e) => setSystemPrompt(e.target.value)}
              rows={8}
              className="bg-slate-50 border border-transparent rounded-2xl py-3 px-4 focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary/20 transition text-xs text-on-surface font-sans leading-relaxed outline-none resize-none"
              placeholder="System prompt instructions..."
            />
          </div>

          {/* Submit */}
          <div className="flex justify-end pt-4 border-t border-slate-100">
            <button
              type="submit"
              disabled={isSaving}
              className="px-8 py-3 bg-gradient-to-r from-primary to-secondary text-white rounded-full text-xs font-bold shadow-md hover:shadow-lg hover:scale-[1.02] active:scale-95 transition-all cursor-pointer flex items-center gap-2"
            >
              <span className="material-symbols-outlined text-[16px]">{isSaving ? "sync" : "save"}</span>
              {isSaving ? "Menyimpan preferensi..." : "Simpan AI Configuration"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
