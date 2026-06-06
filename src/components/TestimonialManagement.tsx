import { useState, useEffect } from "react";
import { Testimonial } from "../types";

export default function TestimonialManagement({ searchQuery }: { searchQuery: string }) {
  const [feedbackList, setFeedbackList] = useState<Testimonial[]>([]);
  const [activeTab, setActiveTab] = useState<"all" | "pending" | "approved">("all");
  
  // Add testimonial modal states
  const [showAddModal, setShowAddModal] = useState(false);
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [score, setScore] = useState<number>(5);
  const [review, setReview] = useState("");
  const [approveImmediately, setApproveImmediately] = useState(true);
  const [errors, setErrors] = useState("");

  const loadFeedbacks = () => {
    fetch("/api/testimonials")
      .then(res => res.json())
      .then(data => setFeedbackList(data))
      .catch(e => console.error("Error loading testimonials", e));
  };

  useEffect(() => {
    loadFeedbacks();
  }, []);

  // Post approval
  const handleApprove = async (id: string) => {
    try {
      const response = await fetch(`/api/testimonials/${id}/approve`, {
        method: "POST"
      });
      if (response.ok) {
        loadFeedbacks();
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Post deletion
  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this testimonial?")) {
      return;
    }
    try {
      const response = await fetch(`/api/testimonials/${id}`, {
        method: "DELETE"
      });
      if (response.ok) {
        loadFeedbacks();
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Save new testimonial
  const handleSaveFeedback = async (e: any) => {
    e.preventDefault();
    setErrors("");

    if (!name.trim() || !role.trim() || !review.trim()) {
      setErrors("Please fill in the client name, university study program, and review content.");
      return;
    }

    try {
      const response = await fetch("/api/testimonials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          role,
          score,
          review,
          approveImmediately
        })
      });

      if (!response.ok) {
        throw new Error("Unable to save feedback");
      }

      await response.json();
      setName("");
      setRole("");
      setScore(5);
      setReview("");
      setApproveImmediately(true);
      setShowAddModal(false);
      loadFeedbacks(); // Refresh
    } catch (err: any) {
      setErrors(err.message || "An error occurred");
    }
  };

  // Stats
  const totalFeedback = feedbackList.length;
  const pendingReview = feedbackList.filter(t => t.status === "pending").length;
  const avgRating = totalFeedback > 0 
    ? (feedbackList.reduce((acc, current) => acc + current.score, 0) / totalFeedback).toFixed(1)
    : "5.0";

  // Filter & Search
  const filteredFeedbacks = feedbackList.filter(t => {
    const matchesSearch = t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          t.role.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          t.review.toLowerCase().includes(searchQuery.toLowerCase());
    
    if (activeTab === "all") return matchesSearch;
    return matchesSearch && t.status === activeTab;
  });

  return (
    <div className="flex flex-col gap-6 w-full animate-fade-in font-sans text-left">
      
      {/* Upper header section */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <div className="flex items-center gap-2 text-outline text-xs font-semibold select-none mb-1">
            <span className="material-symbols-outlined text-[16px]">group</span>
            <span>User Management</span>
            <span className="material-symbols-outlined text-[14px]">chevron_right</span>
            <span className="text-primary font-bold">Testimonials</span>
          </div>
          <h2 className="text-2xl font-display font-extrabold text-on-surface">Manage Testimonials</h2>
          <p className="text-sm text-on-surface-variant mt-1 max-w-2xl">Curate and approve client academic feedback to maintain JokiTugas Sikobae's reputation.</p>
        </div>
        
        <button 
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center justify-center gap-2 bg-gradient-to-r from-primary to-secondary text-white px-6 py-3 rounded-full text-xs font-extrabold shadow-md hover:shadow-lg transition-all hover:scale-102 shrink-0 cursor-pointer"
        >
          <span className="material-symbols-outlined text-sm font-bold">add</span>
          Add Testimonial
        </button>
      </div>

      {/* Analytics Summary widgets block */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        <div className="bg-white rounded-xl p-6 shadow-[0px_10px_30px_rgba(51,65,85,0.03)] border border-[#c1c7d3]/20 relative overflow-hidden group select-none">
          <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-bl-full -mr-8 -mt-8 transition-transform group-hover:scale-110"></div>
          <div className="relative z-10 flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-slate-100 text-on-surface-variant shrink-0">
                <span className="material-symbols-outlined text-lg">forum</span>
              </div>
              <span className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider font-display">Total Feedbacks</span>
            </div>
            <div className="text-3xl font-display font-extrabold text-on-surface">{totalFeedback}</div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-[0px_10px_30px_rgba(51,65,85,0.03)] border border-[#c1c7d3]/20 relative overflow-hidden group select-none">
          <div className="absolute top-0 right-0 w-32 h-32 bg-amber-100/10 rounded-bl-full -mr-8 -mt-8 transition-transform group-hover:scale-110"></div>
          <div className="relative z-10 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-amber-100/20 text-[#7b5800] shrink-0">
                  <span className="material-symbols-outlined text-lg">pending_actions</span>
                </div>
                <span className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider font-display">Pending Review</span>
              </div>
              {pendingReview > 0 && (
                <span className="px-2 py-0.5 bg-amber-100 text-[#7b5800] text-[10px] font-extrabold rounded">+{pendingReview} new</span>
              )}
            </div>
            <div className="text-3xl font-display font-extrabold text-on-surface">{pendingReview}</div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-[0px_10px_30px_rgba(51,65,85,0.03)] border border-[#c1c7d3]/20 relative overflow-hidden group select-none">
          <div className="absolute top-0 right-0 w-32 h-32 bg-green-50/10 rounded-bl-full -mr-8 -mt-8 transition-transform group-hover:scale-110"></div>
          <div className="relative z-10 flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-green-100/30 text-green-700 shrink-0">
                <span className="material-symbols-outlined text-lg">star</span>
              </div>
              <span className="text-[10px] font-bold text-on-surface-variant uppercase tracking-wider font-display">Avg Rating Score</span>
            </div>
            <div className="flex items-baseline gap-1">
              <div className="text-3xl font-display font-extrabold text-on-surface">{avgRating}</div>
              <span className="text-xs text-on-surface-variant font-medium">/ 5.0</span>
            </div>
          </div>
        </div>

      </div>

      {/* Main Feedback List wrapper card */}
      <div className="bg-white rounded-[2rem] shadow-[0px_10px_30px_rgba(51,65,85,0.05)] border border-[#c1c7d3]/20 flex flex-col overflow-hidden">
        
        {/* Toggle navigation panel */}
        <div className="px-6 py-4 border-b border-[#c1c7d3]/15 flex items-center justify-between bg-slate-50 select-none h-14">
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setActiveTab("all")}
              className={`text-xs px-4 py-1.5 rounded-full transition font-semibold cursor-pointer ${
                activeTab === "all" ? "bg-primary-container/20 text-primary font-bold" : "text-on-surface-variant hover:bg-slate-100"
              }`}
            >
              Semua Testimoni
            </button>
            <button 
              onClick={() => setActiveTab("pending")}
              className={`text-xs px-4 py-1.5 rounded-full transition font-semibold cursor-pointer ${
                activeTab === "pending" ? "bg-primary-container/20 text-primary font-bold" : "text-on-surface-variant hover:bg-slate-100"
              }`}
            >
              Draft / Pending
            </button>
            <button 
              onClick={() => setActiveTab("approved")}
              className={`text-xs px-4 py-1.5 rounded-full transition font-semibold cursor-pointer ${
                activeTab === "approved" ? "bg-primary-container/20 text-primary font-bold" : "text-on-surface-variant hover:bg-slate-100"
              }`}
            >
              Published (Terbit)
            </button>
          </div>
        </div>

        {/* Rows wrapper */}
        <div className="flex flex-col divide-y divide-[#c1c7d3]/15 text-xs">
          {filteredFeedbacks.length === 0 ? (
            <div className="text-center py-12 text-on-surface-variant font-medium">
              No testimonial reviews match your selection.
            </div>
          ) : (
            filteredFeedbacks.map((t) => (
              <div key={t.id} className="p-6 flex flex-col lg:flex-row gap-6 items-start lg:items-center hover:bg-slate-50/50 transition duration-300">
                
                {/* User avatar metadata (1/4 column) */}
                <div className="flex items-center gap-4 w-full lg:w-1/4 shrink-0">
                  {t.avatarUrl ? (
                    <img 
                      src={t.avatarUrl} 
                      alt={t.name} 
                      className="w-11 h-11 rounded-full object-cover shadow-sm border border-slate-150"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-full bg-slate-100 border border-slate-200 text-on-surface-variant shrink-0 flex items-center justify-center font-bold text-sm">
                      {(t.name || "Klien").split(/\s+/).filter(Boolean).map(w => w ? w[0] : "").join("").slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  
                  <div className="flex flex-col text-left">
                    <span className="font-display font-bold text-on-surface text-sm leading-snug">{t.name}</span>
                    <span className="text-[10px] text-secondary bg-secondary-fixed/40 px-2 py-0.5 rounded-md font-semibold mt-1 w-max">
                      {t.role}
                    </span>
                  </div>
                </div>

                {/* Stars and Content (Middle) */}
                <div className="flex-1 min-w-0 text-left">
                  <div className="flex items-center gap-0.5 text-amber-500 mb-2">
                    {"★".repeat(t.score)}
                    {"☆".repeat(5 - t.score)}
                  </div>
                  <p className="text-on-surface-variant text-xs leading-relaxed italic">
                    "{t.review}"
                  </p>
                </div>

                {/* Controls Status (Right) */}
                <div className="w-full lg:w-56 flex items-center justify-between lg:justify-end gap-3 shrink-0 select-none">
                  {t.status === "approved" ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-green-50 text-green-700 font-bold border border-green-200">
                      <span className="w-1.5 h-1.5 rounded-full bg-green-500"></span> Published (Terbit)
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 text-[#7b5800] font-bold border border-amber-200">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span> Draft / Pending
                    </span>
                  )}

                  <div className="flex items-center gap-1.5">
                    {t.status === "pending" && (
                      <button 
                        onClick={() => handleApprove(t.id)}
                        className="bg-primary/10 hover:bg-primary/20 text-primary px-3 py-1.5 rounded-lg font-bold transition text-[11px] whitespace-nowrap cursor-pointer"
                      >
                        Publish (Publis)
                      </button>
                    )}
                    <button 
                      onClick={() => handleDelete(t.id)}
                      className="p-1.5 text-slate-400 hover:text-error hover:bg-error-container/20 rounded-lg transition"
                      title="Delete Testimonial"
                    >
                      <span className="material-symbols-outlined text-[18px]">delete</span>
                    </button>
                  </div>
                </div>

              </div>
            ))
          )}
        </div>

        {/* Footer pagination metadata container */}
        <div className="px-6 py-4 border-t border-[#c1c7d3]/20 bg-slate-50 flex items-center justify-between text-xs select-none">
          <p className="text-on-surface-variant">
            Showing <span className="font-semibold text-on-surface">1</span> to <span className="font-semibold text-on-surface">{filteredFeedbacks.length}</span> of <span className="font-semibold text-on-surface">{filteredFeedbacks.length}</span> entries
          </p>
          <div className="flex gap-1">
            <button className="px-2.5 py-1 bg-white border border-slate-200 rounded-md shadow-sm font-bold text-[10px]">1</button>
          </div>
        </div>

      </div>

      {/* INTERACTIVE MODAL / DIALOG: Add Testimonial with LIVE PREVIEW */}
      {showAddModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center">
          {/* Backdrop */}
          <div className="absolute inset-0 bg-on-surface/30 backdrop-blur-xs" onClick={() => setShowAddModal(false)}></div>
          
          {/* Modal Container Card */}
          <div className="relative w-full max-w-4xl bg-white rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col md:flex-row z-10 animate-fade-in">
            
            {/* Form Section (Left, 3/5 width) */}
            <form onSubmit={handleSaveFeedback} className="w-full md:w-3/5 p-8 flex flex-col gap-5 text-left bg-white max-h-[85vh] overflow-y-auto custom-scrollbar">
              <div>
                <h3 className="text-xl font-display font-extrabold text-on-surface">New Testimonial</h3>
                <p className="text-xs text-on-surface-variant mt-0.5">Author academic feedback directly into public carousel carousel.</p>
              </div>

              {errors && (
                <div className="p-3 bg-red-50 text-error text-xs rounded-xl border border-red-200 font-semibold">
                  {errors}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-on-surface">Client Name</label>
                  <input 
                    type="text" 
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="bg-slate-50 border border-transparent rounded-xl py-3 px-4 focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary/20 transition text-xs text-on-surface outline-none"
                    placeholder="e.g., Sarah Jenkins"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-on-surface">Study Program / University</label>
                  <input 
                    type="text" 
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="bg-slate-50 border border-transparent rounded-xl py-3 px-4 focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary/20 transition text-xs text-on-surface outline-none"
                    placeholder="e.g., Computer Science, UI"
                  />
                </div>
              </div>

              {/* Star Rating Select */}
              <div className="flex flex-col gap-1.5 select-none">
                <label className="text-xs font-semibold text-on-surface">Rating Score</label>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setScore(s)}
                      className="cursor-pointer text-amber-500 hover:scale-110 active:scale-95 transition"
                    >
                      <span className="material-symbols-outlined text-[26px]" style={{ fontVariationSettings: s <= score ? "'FILL' 1" : "'FILL' 0" }}>
                        star
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Feedback Content */}
              <div className="flex flex-col gap-1.5 font-sans">
                <label className="text-xs font-semibold text-on-surface">Review Content</label>
                <textarea 
                  value={review}
                  onChange={(e) => setReview(e.target.value)}
                  rows={4}
                  className="bg-slate-50 border border-transparent rounded-xl py-3 px-4 focus:bg-white focus:border-primary focus:ring-1 focus:ring-primary/20 transition text-xs text-on-surface outline-none resize-none"
                  placeholder="Review review details here..."
                />
              </div>

              {/* Instant Approval Toggle */}
              <div className="p-4 bg-primary-container/5 border border-primary-container/20 rounded-xl flex items-center justify-between select-none">
                <div>
                  <p className="text-xs font-bold text-primary">Approve Immediately</p>
                  <p className="text-[10px] text-on-surface-variant font-medium mt-0.5">Publish this testimonial upon creation on the Landing Page.</p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input 
                    type="checkbox"
                    checked={approveImmediately}
                    onChange={(e) => setApproveImmediately(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-10 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border border-slate-300 after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-primary"></div>
                </label>
              </div>

              {/* Actions */}
              <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-end gap-3 select-none">
                <button 
                  type="button" 
                  onClick={() => setShowAddModal(false)}
                  className="px-5 py-2.5 bg-slate-50 text-slate-600 rounded-full text-xs font-semibold hover:bg-slate-100 transition whitespace-nowrap"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="px-6 py-2.5 bg-primary text-white rounded-full text-xs font-bold shadow hover:shadow-md transition whitespace-nowrap cursor-pointer"
                >
                  Save Feedback
                </button>
              </div>

            </form>

            {/* LIVE PREVIEW SECTION (Right, 2/5 width, Desktop Only) */}
            <div className="hidden md:flex md:w-2/5 bg-slate-50 border-l border-outline-variant/20 p-8 flex-col justify-between relative max-h-[85vh]">
              
              <button 
                type="button"
                onClick={() => setShowAddModal(false)}
                className="absolute top-6 right-6 p-1.5 text-slate-400 bg-white hover:bg-slate-100 border border-slate-200 rounded-full transition shadow-xs cursor-pointer"
              >
                <span className="material-symbols-outlined text-sm font-semibold">close</span>
              </button>

              <div className="flex items-center gap-1.5 text-outline text-xs select-none">
                <span className="material-symbols-outlined text-base">visibility</span>
                <span className="font-semibold uppercase tracking-wider font-display">Live public preview</span>
              </div>

              {/* Interactive preview card */}
              <div className="bg-white rounded-2xl p-6 shadow-md border border-slate-100 transition-all duration-300 my-auto text-left">
                <div className="text-amber-500 text-lg">
                  {"★".repeat(score)}
                  {"☆".repeat(5 - score)}
                </div>
                
                <p className="italic my-4 text-xs text-on-surface leading-loose min-h-[44px]">
                  "{review.trim() || "The literature review structure provided by JokiTugas Sikobae completely elevated my final thesis. The depth of formatting was stellar!"}"
                </p>

                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-[#d4e3ff] flex items-center justify-center font-bold text-xs text-primary shadow-xs">
                    {(name || "Klien").split(/\s+/).filter(Boolean).map(w => w ? w[0] : "").join("").slice(0, 2).toUpperCase()}
                  </div>
                  <div className="flex flex-col">
                    <span className="text-xs font-bold text-on-surface">{name || "Budi Santoso"}</span>
                    <span className="text-[10px] text-secondary font-semibold">{role || "Computer Science"}</span>
                  </div>
                </div>
              </div>

              <div className="text-center select-none pt-4">
                <p className="text-[11px] text-outline">Layout updates automatically as you type.</p>
              </div>

            </div>

          </div>
        </div>
      )}

    </div>
  );
}
