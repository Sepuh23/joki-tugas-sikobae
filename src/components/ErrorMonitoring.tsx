import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { ErrorLog } from "../types";

export default function ErrorMonitoring() {
  const [errors, setErrors] = useState<ErrorLog[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [originFilter, setOriginFilter] = useState<string>("all");
  const [severityFilter, setSeverityFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  
  // Real-time syncing
  const [liveSync, setLiveSync] = useState<boolean>(true);
  const [lastSyncTime, setLastSyncTime] = useState<Date>(new Date());
  
  // Drawer Detail View
  const [selectedError, setSelectedError] = useState<ErrorLog | null>(null);
  
  // Action Feedback Toast state
  const [successMsg, setSuccessMsg] = useState<string>("");
  const [errorMsg, setErrorMsg] = useState<string>("");

  const fetchErrors = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await fetch("/api/error-logs");
      if (res.ok) {
        const data = await res.json();
        // Sort descending by timestamp
        const sorted = data.sort(
          (a: ErrorLog, b: ErrorLog) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
        );
        setErrors(sorted);
        setLastSyncTime(new Date());

        // Keep current selected error reference fresh if drawer is open
        if (selectedError) {
          const fresh = sorted.find((e: ErrorLog) => e.id === selectedError.id);
          if (fresh) setSelectedError(fresh);
        }
      }
    } catch (err) {
      console.error("Gagal memuat log error:", err);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    fetchErrors();
  }, []);

  // Poll for live real-time error sync
  useEffect(() => {
    if (!liveSync) return;
    const interval = setInterval(() => {
      fetchErrors(true);
    }, 4500); // 4.5 seconds interval
    return () => clearInterval(interval);
  }, [liveSync, selectedError]);

  const handleUpdateStatus = async (id: string, newStatus: "Active" | "Resolving" | "Resolved") => {
    try {
      const res = await fetch(`/api/error-logs/${id}/status`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus })
      });
      if (res.ok) {
        setSuccessMsg(`Ticket #${id} status updated to ${newStatus}.`);
        fetchErrors(true);
      } else {
        setErrorMsg("Failed to synchronize ticket update to the host server.");
      }
    } catch (err) {
      setErrorMsg("Connection error updating error status.");
    }
    setTimeout(() => {
      setSuccessMsg("");
      setErrorMsg("");
    }, 4000);
  };

  const handleClearResolved = async () => {
    try {
      const res = await fetch("/api/error-logs/clear-resolved", {
        method: "POST"
      });
      const data = await res.json();
      if (res.ok) {
        setSuccessMsg(`Successfully purged ${data.clearedCount} resolved tickets.`);
        fetchErrors();
      } else {
        setErrorMsg("Gagal melakukan pembersihan tiket.");
      }
    } catch (err) {
      setErrorMsg("Network error clearing tickets.");
    }
    setTimeout(() => setSuccessMsg(""), 4000);
  };

  // Helper relative time builder
  const getRelativeTime = (isoString: string) => {
    const now = new Date();
    const then = new Date(isoString);
    const diffMs = now.getTime() - then.getTime();
    const diffSec = Math.floor(diffMs / 1000);
    const diffMin = Math.floor(diffSec / 60);
    const diffHour = Math.floor(diffMin / 60);

    if (diffSec < 15) return "Just now";
    if (diffSec < 60) return `${diffSec}s ago`;
    if (diffMin < 60) return `${diffMin}m ago`;
    if (diffHour < 24) return `${diffHour}h ago`;
    return then.toLocaleDateString("id-ID", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
  };

  // Stats calculation
  const totalOccurrences = errors.reduce((acc, e) => acc + e.occurrences, 0);
  const activeCount = errors.filter(e => e.status === "Active").length;
  const resolvingCount = errors.filter(e => e.status === "Resolving").length;
  const resolvedCount = errors.filter(e => e.status === "Resolved").length;

  // Filters logic
  const filteredErrors = errors.filter((e) => {
    const normalizedQuery = searchQuery.toLowerCase();
    const matchesSearch = 
      e.errorName.toLowerCase().includes(normalizedQuery) ||
      e.message.toLowerCase().includes(normalizedQuery) ||
      e.stackTrace.toLowerCase().includes(normalizedQuery) ||
      (e.urlPath || "").toLowerCase().includes(normalizedQuery);

    if (!matchesSearch) return false;

    if (originFilter !== "all" && e.origin !== originFilter) return false;
    if (severityFilter !== "all" && e.severity !== severityFilter) return false;
    if (statusFilter !== "all" && e.status !== statusFilter) return false;

    return true;
  });

  return (
    <div className="flex flex-col gap-6 w-full animate-fade-in font-sans text-left text-slate-100 select-none">
      
      {/* Header element */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 border-b border-white/10 pb-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-red-500 text-2xl font-bold">monitor_heart</span>
            <h1 className="text-2xl font-display font-extrabold tracking-tight">Real-Time Error Monitoring</h1>
          </div>
          <p className="text-slate-400 text-xs mt-1.5 font-medium">
            Sentry-style application insights, unhandled exceptions and security warning triggers.
          </p>
        </div>

        {/* Global live toggle and cleanup triggers */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Live sync */}
          <div className="flex items-center gap-2 bg-white/5 border border-white/10 px-3.5 py-1.5 rounded-2xl text-xs font-semibold backdrop-blur-md">
            <span className={`w-2.5 h-2.5 rounded-full ${liveSync ? "bg-red-500 animate-pulse shadow-[0_0_8px_#ef4444]" : "bg-slate-500"} transition-all`} />
            <span className="text-slate-300">Live Insights</span>
            <button
              onClick={() => setLiveSync(!liveSync)}
              className={`ml-2 w-8 h-4 rounded-full relative transition-colors cursor-pointer ${liveSync ? "bg-red-600" : "bg-slate-700"}`}
            >
              <div className={`w-3.5 h-3.5 rounded-full bg-white absolute top-0.5 transition-all ${liveSync ? "right-0.5" : "left-0.5"}`} />
            </button>
          </div>

          {/* Purge solved tickets action */}
          <button
            onClick={handleClearResolved}
            disabled={resolvedCount === 0}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-2xl text-xs font-semibold cursor-pointer transition select-none ${
              resolvedCount > 0 
                ? "bg-slate-800 hover:bg-slate-700 text-slate-200 border border-white/10"
                : "bg-slate-900 border border-white/5 text-slate-600 pointer-events-none"
            }`}
          >
            <span className="material-symbols-outlined text-[16px]">delete_sweep</span>
            <span>Clear Resolved ({resolvedCount})</span>
          </button>
        </div>
      </div>

      {/* Operation Status Alerts */}
      {successMsg && (
        <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-2xl text-xs font-semibold flex items-center gap-2 animate-pulse">
          <span className="material-symbols-outlined text-[18px]">check_circle</span>
          <span>{successMsg}</span>
        </div>
      )}
      {errorMsg && (
        <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 rounded-2xl text-xs font-semibold flex items-center gap-2">
          <span className="material-symbols-outlined text-[18px]">error</span>
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Real-time metrics grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1 - Total unresolved tickets */}
        <div className="bg-slate-900/40 border border-white/10 rounded-3xl p-5 backdrop-blur-md relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-3 text-red-500/10">
            <span className="material-symbols-outlined text-6xl">bug_report</span>
          </div>
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-tight">Active Buffer Tickets</span>
          <h3 className="text-3xl font-display font-black text-rose-500 mt-2">{activeCount}</h3>
          <p className="text-[11px] text-slate-500 mt-2 font-medium">Braking system health threat level</p>
        </div>

        {/* Metric 2 - Resolving */}
        <div className="bg-slate-900/40 border border-white/10 rounded-3xl p-5 backdrop-blur-md relative overflow-hidden">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-tight">In Active Investigation</span>
          <h3 className="text-3xl font-display font-black text-amber-500 mt-2">{resolvingCount}</h3>
          <p className="text-[11px] text-slate-500 mt-2 font-medium">Engineers assigned with tickets</p>
        </div>

        {/* Metric 3 - Resolved */}
        <div className="bg-slate-900/40 border border-white/10 rounded-3xl p-5 backdrop-blur-md relative overflow-hidden">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-tight">Resolved Buffer</span>
          <h3 className="text-3xl font-display font-black text-emerald-500 mt-2">{resolvedCount}</h3>
          <p className="text-[11px] text-slate-500 mt-2 font-medium">Ready to be flushed from log cache</p>
        </div>

        {/* Metric 4 - Total Event Volume */}
        <div className="bg-slate-900/40 border border-white/10 rounded-3xl p-5 backdrop-blur-md relative overflow-hidden">
          <span className="text-[10px] text-slate-400 font-bold uppercase tracking-tight">Logged Occurrences Volume</span>
          <h3 className="text-3xl font-display font-black text-white mt-2">
            {totalOccurrences.toLocaleString()}
          </h3>
          <p className="text-[11px] text-slate-500 mt-2 font-medium">Cumulative error impact rate</p>
        </div>
      </div>

      {/* Grid filters segment */}
      <div className="bg-slate-900/60 border border-white/10 rounded-3xl p-4 flex flex-col md:flex-row gap-3">
        {/* Search */}
        <div className="flex-1 min-w-0 relative">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">search</span>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by error name, message, stack traces, path..."
            className="w-full bg-black/30 border border-white/10 rounded-2xl py-2 pl-9 pr-4 text-xs text-white focus:border-red-500 focus:ring-1 focus:ring-red-500/20 outline-none transition"
          />
        </div>

        {/* Status */}
        <div className="w-full md:w-40 select-none shrink-0">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full bg-black/30 border border-white/10 rounded-2xl py-2 px-3 text-xs text-slate-200 focus:border-primary outline-none transition"
          >
            <option value="all" className="bg-slate-950">Status: All tickets</option>
            <option value="Active" className="bg-slate-950">Active</option>
            <option value="Resolving" className="bg-slate-950">Resolving</option>
            <option value="Resolved" className="bg-slate-950">Resolved</option>
          </select>
        </div>

        {/* Origin */}
        <div className="w-full md:w-40 select-none shrink-0">
          <select
            value={originFilter}
            onChange={(e) => setOriginFilter(e.target.value)}
            className="w-full bg-black/30 border border-white/10 rounded-2xl py-2 px-3 text-xs text-slate-200 focus:border-primary outline-none transition"
          >
            <option value="all" className="bg-slate-950">Origin: All</option>
            <option value="Frontend" className="bg-slate-950">Frontend</option>
            <option value="Backend" className="bg-slate-950">Backend</option>
          </select>
        </div>

        {/* Severity */}
        <div className="w-full md:w-40 select-none shrink-0">
          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="w-full bg-black/30 border border-white/10 rounded-2xl py-2 px-3 text-xs text-slate-200 focus:border-primary outline-none transition"
          >
            <option value="all" className="bg-slate-950">Severity: All</option>
            <option value="Fatal" className="bg-slate-950">Fatal</option>
            <option value="Error" className="bg-slate-950">Error</option>
            <option value="Warning" className="bg-slate-950">Warning</option>
          </select>
        </div>
      </div>

      {/* Main Datagrid Container */}
      <div className="bg-slate-900/60 border border-white/10 rounded-3xl overflow-hidden backdrop-blur-md relative">
        {loading && errors.length === 0 ? (
          <div className="p-12 text-center text-slate-400 flex flex-col items-center justify-center gap-3">
            <span className="material-symbols-outlined text-4xl animate-spin text-red-500">sync</span>
            <span className="text-xs font-semibold">Streaming pipeline warnings...</span>
          </div>
        ) : filteredErrors.length === 0 ? (
          <div className="p-16 text-center text-slate-400 flex flex-col items-center justify-center gap-3">
            <div className="w-12 h-12 bg-white/5 border border-white/10 flex items-center justify-center rounded-2xl text-emerald-400">
              <span className="material-symbols-outlined text-2xl font-bold">verified</span>
            </div>
            <div>
              <span className="text-sm font-extrabold text-slate-250 block">Absolutely Clean!</span>
              <span className="text-xs text-slate-500 mt-1 block">No unhandled alerts or exceptions matched this filtration schema.</span>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] border-collapse text-left">
              <thead>
                <tr className="border-b border-white/10 bg-white/[0.02]">
                  <th className="py-4 px-5 text-xs font-bold text-slate-400 select-none w-32">Status</th>
                  <th className="py-4 px-5 text-xs font-bold text-slate-400 select-none">Error / Exception</th>
                  <th className="py-4 px-5 text-xs font-bold text-slate-400 select-none w-24">Origin</th>
                  <th className="py-4 px-5 text-xs font-bold text-slate-400 select-none w-32 text-center">Occurrences</th>
                  <th className="py-4 px-5 text-xs font-bold text-slate-400 select-none w-24 text-center">Impacted</th>
                  <th className="py-4 px-5 text-xs font-bold text-slate-400 select-none w-28">Severity</th>
                  <th className="py-4 px-5 text-xs font-bold text-slate-400 select-none w-36">Last Event</th>
                </tr>
              </thead>
              <tbody>
                {filteredErrors.map((err) => {
                  
                  // Status layout class
                  let statusPulse = "bg-rose-500 shadow-[0_0_8px_#f43f5e]";
                  let statusBg = "bg-rose-500/10 text-rose-400 border-rose-500/20";
                  if (err.status === "Resolving") {
                    statusPulse = "bg-amber-500 animate-bounce shadow-[0_0_8px_#f59e0b]";
                    statusBg = "bg-amber-500/10 text-amber-400 border-amber-500/20";
                  } else if (err.status === "Resolved") {
                    statusPulse = "bg-emerald-500";
                    statusBg = "bg-emerald-500/10 text-emerald-400 border-emerald-500/20";
                  }

                  // Severity tags colors
                  let severityBadge = "bg-rose-950/20 text-rose-500 border-rose-500/30";
                  if (err.severity === "Fatal") {
                    severityBadge = "bg-purple-950/40 text-purple-400 border-purple-500/40 animate-pulse";
                  } else if (err.severity === "Warning") {
                    severityBadge = "bg-amber-950/20 text-amber-500 border-amber-500/30";
                  }

                  // Math bar calculation
                  const barPercent = Math.min((err.occurrences / totalOccurrences) * 100, 100);

                  return (
                    <tr
                      key={err.id}
                      onClick={() => setSelectedError(err)}
                      className="border-b border-white/[0.06] hover:bg-white/[0.03] transition-colors cursor-pointer select-none group"
                    >
                      {/* Ticket Status */}
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-2">
                          <span className={`w-2 h-2 rounded-full ${statusPulse}`} />
                          <span className={`px-2 py-0.5 border text-[9px] font-black uppercase rounded-md tracking-tight ${statusBg}`}>
                            {err.status}
                          </span>
                        </div>
                      </td>

                      {/* Error & Message Details */}
                      <td className="py-3.5 px-5">
                        <div className="flex flex-col min-w-0 max-w-[280px] lg:max-w-[350px]">
                          <span className="text-xs font-mono font-bold text-rose-400 group-hover:text-rose-300 transition truncate">
                            {err.errorName}
                          </span>
                          <span className="text-[11px] text-slate-300 italic truncate font-sans mt-0.5" title={err.message}>
                            {err.message}
                          </span>
                          {err.urlPath && (
                            <span className="text-[10px] text-slate-500 font-mono mt-0.5 truncate uppercase">
                              Path: {err.urlPath}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Origin Badge */}
                      <td className="py-3.5 px-5">
                        <span className={`px-2 py-0.5 border text-[10px] font-semibold rounded-lg ${
                          err.origin === "Frontend" 
                            ? "bg-indigo-500/10 text-indigo-400 border-indigo-500/20" 
                            : "bg-teal-500/10 text-teal-400 border-teal-500/20"
                        }`}>
                          {err.origin}
                        </span>
                      </td>

                      {/* Occurrences count graph bar */}
                      <td className="py-3.5 px-5">
                        <div className="flex flex-col items-center justify-center gap-1.5 w-full">
                          <span className="text-xs font-mono font-bold text-white leading-none">
                            {err.occurrences}
                          </span>
                          <div className="w-20 bg-white/5 h-1 rounded-full overflow-hidden shrink-0">
                            <div className="bg-red-500 h-full rounded-full" style={{ width: `${barPercent}%` }} />
                          </div>
                        </div>
                      </td>

                      {/* Impacted Users */}
                      <td className="py-3.5 px-5 text-center">
                        <span className="text-xs font-mono font-bold text-red-300">
                          {err.affectedUsers} Users
                        </span>
                      </td>

                      {/* Severity Grade */}
                      <td className="py-3.5 px-5">
                        <span className={`px-2 py-0.5 border text-[10px] font-black tracking-tight inline-block rounded-md uppercase h-5 text-center ${severityBadge}`}>
                          {err.severity}
                        </span>
                      </td>

                      {/* Last Occurrence Timestamp */}
                      <td className="py-3.5 px-5 font-mono text-xs text-slate-400">
                        <span className="group-hover:text-slate-200 transition">
                          {getRelativeTime(err.timestamp)}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Dashboard summary footer segment */}
        <div className="p-4 bg-white/[0.01] border-t border-white/10 flex flex-col sm:flex-row justify-between items-center text-xs text-slate-450 font-medium gap-3">
          <div>
            Insight diagnostics compiled at: <strong className="text-slate-300">{lastSyncTime.toLocaleTimeString("id")}</strong>.
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
            <span>SysLog Pipeline Hook Active</span>
          </div>
        </div>
      </div>

      {/* Side Detail Slide-in Drawer of Error Ticket details */}
      <AnimatePresence>
        {selectedError && (
          <>
            {/* Background blur */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedError(null)}
              className="fixed inset-0 bg-black z-50 pointer-events-auto"
            />

            {/* Content Drawer Box */}
            <motion.div
              initial={{ translateX: "100%" }}
              animate={{ translateX: 0 }}
              exit={{ translateX: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 220 }}
              className="fixed right-0 top-0 bottom-0 w-full max-w-xl bg-slate-950 border-l border-white/10 shadow-[0_0_50px_rgba(0,0,0,0.8)] z-50 p-6 flex flex-col justify-between overflow-y-auto"
            >
              <div className="flex flex-col gap-5 text-left">
                {/* Header detail */}
                <div className="flex justify-between items-start border-b border-white/10 pb-4">
                  <div className="flex flex-col gap-1 min-w-0">
                    <span className="text-[10px] text-red-500 font-black uppercase tracking-wider">Uncaught Exception Alert</span>
                    <h3 className="font-mono font-black text-base text-rose-400 break-words max-w-md">
                      {selectedError.errorName}
                    </h3>
                    <span className="text-[10px] text-slate-500 font-mono">{selectedError.id}</span>
                  </div>
                  <button
                    onClick={() => setSelectedError(null)}
                    className="p-1 bg-white/5 hover:bg-white/10 rounded-full text-slate-400 hover:text-white cursor-pointer"
                    title="Close Details"
                  >
                    <span className="material-symbols-outlined text-lg">close</span>
                  </button>
                </div>

                {/* Operations dropdown / action card */}
                <div className="bg-slate-900 border border-white/5 p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3.5">
                  <div>
                    <span className="text-[10px] text-slate-400 font-bold block uppercase tracking-tight">Active Core Status</span>
                    <span className="text-[11px] text-slate-500 block">Investigate or resolve this incident ticket on disk.</span>
                  </div>
                  <div className="flex items-center gap-2 select-none">
                    <span className="text-xs font-semibold text-slate-300">Ticket Action:</span>
                    <select
                      value={selectedError.status}
                      onChange={(e) => handleUpdateStatus(selectedError.id, e.target.value as any)}
                      className="bg-black border border-white/15 rounded-xl text-xs py-1.5 px-3 text-slate-200 focus:border-red-500 outline-none cursor-pointer"
                    >
                      <option value="Active">Mark Active</option>
                      <option value="Resolving">Start Resolving</option>
                      <option value="Resolved">Set Resolved</option>
                    </select>
                  </div>
                </div>

                {/* Metrics stats row */}
                <div className="grid grid-cols-3 gap-3.5 bg-black/40 border border-white/5 rounded-2xl p-4">
                  <div className="text-center border-r border-white/5">
                    <span className="text-[10px] text-slate-450 block uppercase font-bold tracking-tight">Impact Pool</span>
                    <strong className="text-base text-white block mt-1">{selectedError.occurrences} events</strong>
                  </div>
                  <div className="text-center border-r border-white/5">
                    <span className="text-[10px] text-slate-450 block uppercase font-bold tracking-tight">Scope Size</span>
                    <strong className="text-base text-red-300 block mt-1">{selectedError.affectedUsers} users</strong>
                  </div>
                  <div className="text-center">
                    <span className="text-[10px] text-slate-450 block uppercase font-bold tracking-tight">Module Layer</span>
                    <strong className="text-base text-indigo-400 block mt-1 uppercase text-xs font-mono">{selectedError.origin}</strong>
                  </div>
                </div>

                {/* Detailed metadata */}
                <div className="flex flex-col gap-4">
                  {/* Message message details */}
                  <div className="bg-white/3 border border-white/5 p-4 rounded-2xl">
                    <span className="text-[10px] text-slate-450 font-bold block uppercase tracking-tight">Core Exception Message</span>
                    <p className="text-xs font-bold text-slate-200 mt-1 select-text bg-white/[0.01] p-3 border border-white/5 rounded-xl break-words font-mono leading-relaxed">
                      {selectedError.message}
                    </p>
                  </div>

                  {/* Route location Path indicator */}
                  {selectedError.urlPath && (
                    <div className="bg-white/3 border border-white/5 p-4 rounded-2xl">
                      <span className="text-[10px] text-slate-450 font-bold block uppercase tracking-tight">Endpoint URL / Module Route</span>
                      <code className="text-xs font-mono text-white block bg-slate-900 border border-white/10 p-2 rounded-xl mt-1 font-bold">
                        {selectedError.urlPath}
                      </code>
                    </div>
                  )}

                  {/* Stack Trace block */}
                  <div className="bg-white/4 border border-white/10 rounded-2xl p-4 flex flex-col gap-2 relative">
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] text-rose-400 font-extrabold uppercase tracking-tight">Dynamic Stack Trace Diagnostics</span>
                      <button
                        onClick={() => {
                          navigator.clipboard.writeText(selectedError.stackTrace);
                          setSuccessMsg("Copied trace log successfully.");
                          setTimeout(() => setSuccessMsg(""), 3500);
                        }}
                        className="text-[9px] font-black uppercase text-indigo-400 border border-indigo-500/25 bg-indigo-500/10 px-2.5 py-1 rounded-md cursor-pointer hover:bg-indigo-600 hover:text-white transition"
                      >
                        Copy Trace Log
                      </button>
                    </div>
                    {/* Monospace block */}
                    <pre className="text-[11px] font-mono text-slate-350 p-3 bg-black/60 rounded-xl overflow-x-auto select-text leading-relaxed border border-white/5 h-56 max-h-56 select-all scrollbar-thin dark-code-block pr-2">
                      {selectedError.stackTrace}
                    </pre>
                  </div>
                </div>

              </div>

              {/* Action operations details */}
              <div className="border-t border-white/10 pt-4 flex gap-2">
                <button
                  onClick={() => {
                    handleUpdateStatus(selectedError.id, "Resolved");
                    setSuccessMsg("Excellent! Exception verified & closed successfully on database.");
                    setSelectedError(null);
                  }}
                  className="flex-1 py-3 bg-red-600 hover:bg-red-500 text-white font-bold text-xs rounded-xl cursor-pointer text-center select-none shadow-md"
                >
                  Confirm Resolved & Log Outage Clear
                </button>
                <button
                  onClick={() => setSelectedError(null)}
                  className="px-5 py-3 bg-slate-900 hover:bg-slate-800 text-slate-350 border border-white/15 text-xs font-bold rounded-xl cursor-pointer text-center"
                >
                  Close Receipt
                </button>
              </div>

            </motion.div>
          </>
        )}
      </AnimatePresence>

    </div>
  );
}
