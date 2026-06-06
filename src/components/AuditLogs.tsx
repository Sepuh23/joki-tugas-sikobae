import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { AuditLog } from "../types";

export default function AuditLogs() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [actionFilter, setActionFilter] = useState<string>("all");
  const [severityFilter, setSeverityFilter] = useState<string>("all");
  const [timeFilter, setTimeFilter] = useState<string>("all"); // all, today, week, month
  
  // Real-time live updates
  const [liveSync, setLiveSync] = useState<boolean>(true);
  const [lastSyncTime, setLastSyncTime] = useState<Date>(new Date());
  
  // Drawer Detail View
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);
  
  // Admin Operations State
  const [showClearModal, setShowClearModal] = useState<boolean>(false);
  const [clearDays, setClearDays] = useState<number>(30);
  const [actionSuccessMsg, setActionSuccessMsg] = useState<string>("");
  const [actionErrorMsg, setActionErrorMsg] = useState<string>("");
  
  const fetchLogs = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await fetch("/api/audit-logs");
      if (res.ok) {
        const data = await res.json();
        // Sort descending by timestamp
        const sorted = data.sort(
          (a: AuditLog, b: AuditLog) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
        );
        setLogs(sorted);
        setLastSyncTime(new Date());
      }
    } catch (err) {
      console.error("Failed to load audit logs:", err);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  // Set up polling interval for real-time live updates
  useEffect(() => {
    if (!liveSync) return;
    const interval = setInterval(() => {
      fetchLogs(true);
    }, 4000); // Poll every 4 seconds
    return () => clearInterval(interval);
  }, [liveSync]);

  const handleExportCSV = () => {
    window.open("/api/audit-logs/export-csv", "_blank");
    setActionSuccessMsg("Audit logs exported to CSV successfully.");
    setTimeout(() => setActionSuccessMsg(""), 4000);
  };

  const handleClearLogs = async () => {
    setActionErrorMsg("");
    setActionSuccessMsg("");
    try {
      const res = await fetch("/api/audit-logs/clear", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ days: clearDays })
      });
      const data = await res.json();
      if (res.ok) {
        setActionSuccessMsg(`Successfully purged ${data.clearedCount} logs older than ${clearDays} days.`);
        setShowClearModal(false);
        fetchLogs();
      } else {
        setActionErrorMsg(data.error || "Gagal melakukan pembersihan log.");
      }
    } catch (err) {
      setActionErrorMsg("Network error: Gagal menghubungi server.");
    }
    setTimeout(() => setActionSuccessMsg(""), 5000);
  };

  // Helper relative time generator
  const getRelativeTime = (isoString: string) => {
    const now = new Date();
    const then = new Date(isoString);
    const diffMs = now.getTime() - then.getTime();
    const diffSec = Math.floor(diffMs / 1000);
    const diffMin = Math.floor(diffSec / 60);
    const diffHour = Math.floor(diffMin / 60);
    const diffDay = Math.floor(diffHour / 24);

    if (diffSec < 15) return "Just now";
    if (diffSec < 60) return `${diffSec}s ago`;
    if (diffMin < 60) return `${diffMin}m ago`;
    if (diffHour < 24) return `${diffHour}h ago`;
    if (diffDay < 7) return `${diffDay}d ago`;
    return then.toLocaleDateString("id-ID", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });
  };

  // Filters logic
  const filteredLogs = logs.filter((log) => {
    // 1. Search Query (username, email, description, targetObject)
    const normalizedQuery = searchQuery.toLowerCase();
    const textMatch = 
      log.userName.toLowerCase().includes(normalizedQuery) ||
      log.userEmail.toLowerCase().includes(normalizedQuery) ||
      log.description.toLowerCase().includes(normalizedQuery) ||
      log.targetObject.toLowerCase().includes(normalizedQuery);

    if (!textMatch) return false;

    // 2. Action Filter
    if (actionFilter !== "all" && log.actionType !== actionFilter) return false;

    // 3. Severity Filter
    if (severityFilter !== "all" && log.severity !== severityFilter) return false;

    // 4. Time Filter
    if (timeFilter !== "all") {
      const logDate = new Date(log.timestamp);
      const diffMs = new Date().getTime() - logDate.getTime();
      const diffDays = diffMs / (1000 * 60 * 60 * 24);
      if (timeFilter === "today" && diffDays > 1) return false;
      if (timeFilter === "week" && diffDays > 7) return false;
      if (timeFilter === "month" && diffDays > 30) return false;
    }

    return true;
  });

  return (
    <div className="flex flex-col gap-6 w-full animate-fade-in font-sans text-left text-slate-100 select-none">
      
      {/* Header and Live Monitor Section */}
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 border-b border-white/10 pb-6">
        <div>
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-primary text-2xl font-bold">page_control</span>
            <h1 className="text-2xl font-display font-extrabold tracking-tight">Audit Logs Terminal</h1>
          </div>
          <p className="text-slate-400 text-xs mt-1.5 font-medium">
            Track and audit admin level and system security events in real-time.
          </p>
        </div>

        {/* Live status indicators & global actions */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Live Sync Toggle */}
          <div className="flex items-center gap-2 bg-white/5 border border-white/10 px-3.5 py-1.5 rounded-2xl text-xs font-semibold backdrop-blur-md">
            <span className={`w-2.5 h-2.5 rounded-full ${liveSync ? "bg-emerald-500 animate-pulse shadow-[0_0_8px_#10b981]" : "bg-slate-500"} transition-all`} />
            <span className="text-slate-300">Live Updates</span>
            <button
              onClick={() => setLiveSync(!liveSync)}
              className={`ml-2 w-8 h-4 rounded-full relative transition-colors cursor-pointer ${liveSync ? "bg-primary" : "bg-slate-700"}`}
            >
              <div className={`w-3.5 h-3.5 rounded-full bg-white absolute top-0.5 transition-all ${liveSync ? "right-0.5" : "left-0.5"}`} />
            </button>
          </div>

          {/* Export CSV Button */}
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-white/5 hover:bg-white/10 text-slate-100 rounded-2xl border border-white/10 text-xs font-semibold cursor-pointer transition"
          >
            <span className="material-symbols-outlined text-[16px]">download</span>
            <span>Export CSV</span>
          </button>

          {/* Purge / Clear Button */}
          <button
            onClick={() => setShowClearModal(true)}
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 rounded-2xl text-xs font-semibold cursor-pointer transition"
          >
            <span className="material-symbols-outlined text-[16px]">cleaning_services</span>
            <span>Purge Logs</span>
          </button>
        </div>
      </div>

      {/* Action Notification Banner */}
      {actionSuccessMsg && (
        <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-2xl text-xs font-semibold flex items-center gap-2 animate-pulse">
          <span className="material-symbols-outlined text-[18px]">check_circle</span>
          <span>{actionSuccessMsg}</span>
        </div>
      )}

      {/* Filters Control Bar */}
      <div className="bg-slate-900/60 border border-white/10 rounded-3xl p-4 flex flex-col md:flex-row gap-3">
        {/* User Search Input */}
        <div className="flex-1 min-w-0 relative">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm">search</span>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by admin name, email, target object, or description..."
            className="w-full bg-black/30 border border-white/10 rounded-2xl py-2 pl-9 pr-4 text-xs text-white focus:border-primary focus:ring-1 focus:ring-primary/20 outline-none transition"
          />
        </div>

        {/* Action Dropdown */}
        <div className="w-full md:w-44 select-none shrink-0">
          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="w-full bg-black/30 border border-white/10 rounded-2xl py-2 px-3 text-xs text-slate-200 focus:border-primary focus:ring-1 focus:ring-primary/25 outline-none transition"
          >
            <option value="all" className="bg-slate-950">Action: All Types</option>
            <option value="CREATE" className="bg-slate-950">CREATE</option>
            <option value="UPDATE" className="bg-slate-950">UPDATE</option>
            <option value="DELETE" className="bg-slate-950">DELETE</option>
            <option value="LOGIN" className="bg-slate-950">LOGIN</option>
            <option value="SETTINGS CHANGE" className="bg-slate-950">SETTINGS CHANGE</option>
          </select>
        </div>

        {/* Severity Filter */}
        <div className="w-full md:w-40 select-none shrink-0">
          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="w-full bg-black/30 border border-white/10 rounded-2xl py-2 px-3 text-xs text-slate-200 focus:border-primary focus:ring-1 focus:ring-primary/25 outline-none transition"
          >
            <option value="all" className="bg-slate-950">Severity: All</option>
            <option value="Low" className="bg-slate-950">Low</option>
            <option value="Medium" className="bg-slate-950">Medium</option>
            <option value="High" className="bg-slate-950">High</option>
          </select>
        </div>

        {/* Time Span Filter */}
        <div className="w-full md:w-40 select-none shrink-0">
          <select
            value={timeFilter}
            onChange={(e) => setTimeFilter(e.target.value)}
            className="w-full bg-black/30 border border-white/10 rounded-2xl py-2 px-3 text-xs text-slate-200 focus:border-primary focus:ring-1 focus:ring-primary/25 outline-none transition"
          >
            <option value="all" className="bg-slate-950">Time: All History</option>
            <option value="today" className="bg-slate-950">Today (Last 24 hrs)</option>
            <option value="week" className="bg-slate-950">Passed 7 Days</option>
            <option value="month" className="bg-slate-950">Passed 30 Days</option>
          </select>
        </div>
      </div>

      {/* Main Logs Datagrid Grid */}
      <div className="bg-slate-900/60 border border-white/10 rounded-3xl overflow-hidden relative backdrop-blur-md">
        
        {loading && logs.length === 0 ? (
          <div className="p-12 text-center text-slate-400 flex flex-col items-center justify-center gap-3">
            <span className="material-symbols-outlined text-4xl animate-spin text-primary">sync</span>
            <span className="text-xs font-semibold">Decrypting secure logs...</span>
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="p-16 text-center text-slate-400 flex flex-col items-center justify-center gap-3">
            <div className="w-12 h-12 bg-white/5 border border-white/10 flex items-center justify-center rounded-2xl text-slate-300">
              <span className="material-symbols-outlined text-2xl font-bold">content_paste_off</span>
            </div>
            <div>
              <span className="text-sm font-extrabold text-slate-200 block">No Audit Logs Found</span>
              <span className="text-xs text-slate-500 mt-1 block">Try altering search keywords or adjusting current filter combinations.</span>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] border-collapse text-left">
              <thead>
                <tr className="border-b border-white/10 bg-white/[0.02]">
                  <th className="py-4 px-5 text-xs font-bold text-slate-400 select-none">Timestamp</th>
                  <th className="py-4 px-5 text-xs font-bold text-slate-400 select-none">Actor</th>
                  <th className="py-4 px-5 text-xs font-bold text-slate-400 select-none">Type</th>
                  <th className="py-4 px-5 text-xs font-bold text-slate-400 select-none">Target</th>
                  <th className="py-4 px-5 text-xs font-bold text-slate-400 select-none">Event Description</th>
                  <th className="py-4 px-5 text-xs font-bold text-slate-400 select-none">Caller IP</th>
                </tr>
              </thead>
              <tbody>
                {filteredLogs.map((log) => {
                  
                  // Color coding for Action types
                  let actionBadgeClass = "bg-blue-500/10 text-blue-400 border-blue-500/20"; // login default
                  if (log.actionType === "DELETE") {
                    actionBadgeClass = "bg-red-500/10 text-red-400 border-red-500/20";
                  } else if (log.actionType === "UPDATE") {
                    actionBadgeClass = "bg-amber-500/10 text-amber-400 border-amber-500/20";
                  } else if (log.actionType === "CREATE") {
                    actionBadgeClass = "bg-emerald-500/10 text-emerald-400 border-emerald-500/20";
                  } else if (log.actionType === "SETTINGS CHANGE") {
                    actionBadgeClass = "bg-violet-500/10 text-violet-400 border-violet-500/20";
                  }

                  // Severity border indicator
                  let severityDot = "bg-slate-400";
                  if (log.severity === "High") severityDot = "bg-red-500 shadow-[0_0_6px_rgba(239,68,68,0.5)]";
                  if (log.severity === "Medium") severityDot = "bg-amber-500 shadow-[0_0_6px_rgba(245,158,11,0.5)]";

                  return (
                    <tr
                      key={log.id}
                      onClick={() => setSelectedLog(log)}
                      className="border-b border-white/[0.06] hover:bg-white/[0.03] transition-colors cursor-pointer select-none group"
                    >
                      {/* Timestamp */}
                      <td className="py-3.5 px-5 text-xs font-medium text-slate-300">
                        <div className="flex items-center gap-2">
                          <span className={`w-1.5 h-1.5 rounded-full ${severityDot}`} />
                          <span className="group-hover:text-white transition">{getRelativeTime(log.timestamp)}</span>
                        </div>
                      </td>

                      {/* Actor */}
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-2.5">
                          {/* Initials Avatar */}
                          <div className="w-7 h-7 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-[10px] uppercase font-bold text-slate-300 shrink-0">
                            {log.userName.slice(0, 2)}
                          </div>
                          <div className="flex flex-col min-w-0">
                            <span className="text-xs font-semibold text-slate-100 group-hover:text-primary transition truncate max-w-[130px]" title={log.userName}>
                              {log.userName}
                            </span>
                            <span className="text-[10px] text-slate-450 font-medium tracking-wide uppercase">
                              {log.userRole}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Action Type */}
                      <td className="py-3.5 px-5">
                        <span className={`px-2 py-0.5 border rounded-lg text-[10px] font-bold tracking-tight inline-block ${actionBadgeClass}`}>
                          {log.actionType}
                        </span>
                      </td>

                      {/* Target Object */}
                      <td className="py-3.5 px-5 text-xs font-bold text-slate-200">
                        <span className="truncate max-w-[140px] inline-block" title={log.targetObject}>
                          {log.targetObject}
                        </span>
                      </td>

                      {/* Description */}
                      <td className="py-3.5 px-5 text-xs text-slate-300 font-sans max-w-[280px]">
                        <span className="block truncate font-medium hover:text-white transition" title={log.description}>
                          {log.description}
                        </span>
                      </td>

                      {/* Caller IP */}
                      <td className="py-3.5 px-5">
                        <div className="flex flex-col shrink-0">
                          <span className="text-xs font-mono text-slate-400 group-hover:text-slate-200 transition">
                            {log.ipAddress}
                          </span>
                          <span className="text-[9px] text-slate-500 font-medium truncate max-w-[120px]" title={log.deviceInfo}>
                            {log.deviceInfo.split(" / ")[0]}
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Table summary bar */}
        <div className="p-4 bg-white/[0.01] border-t border-white/10 flex flex-col sm:flex-row justify-between items-center text-xs text-slate-450 font-medium gap-3">
          <div>
            Showing <strong className="text-slate-200">{filteredLogs.length}</strong> of{" "}
            <strong className="text-slate-200">{logs.length}</strong> active tracking receipts.
          </div>
          <div className="flex items-center gap-1">
            <span className="material-symbols-outlined text-[14px]">update</span>
            <span>Last synchronized at: {lastSyncTime.toLocaleTimeString("id")}</span>
          </div>
        </div>
      </div>

      {/* Slide-in Detail Drawer View (Enterprise Class Side Drawer Detail) */}
      <AnimatePresence>
        {selectedLog && (
          <>
            {/* Overlay background blur */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelectedLog(null)}
              className="fixed inset-0 bg-black z-50 pointer-events-auto"
            />

            {/* Sidebar drawer card */}
            <motion.div
              initial={{ translateX: "100%" }}
              animate={{ translateX: 0 }}
              exit={{ translateX: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 220 }}
              className="fixed right-0 top-0 bottom-0 w-full max-w-md bg-slate-900 border-l border-white/10 shadow-[0_0_40px_rgba(0,0,0,0.6)] z-50 p-6 flex flex-col justify-between overflow-y-auto"
            >
              <div className="flex flex-col gap-6 text-left">
                {/* Header of Drawer */}
                <div className="flex justify-between items-center border-b border-white/10 pb-4">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-sm font-bold bg-[#1e293b] text-slate-300 p-2 rounded-xl">receipt_long</span>
                    <div>
                      <h3 className="font-display font-extrabold text-sm leading-none text-white">Log Receipt Specifics</h3>
                      <span className="text-[10px] text-slate-500 font-mono mt-1 block">{selectedLog.id}</span>
                    </div>
                  </div>
                  <button
                    onClick={() => setSelectedLog(null)}
                    className="p-1 bg-white/5 hover:bg-white/10 rounded-full text-slate-400 hover:text-white cursor-pointer"
                    title="Close Details"
                  >
                    <span className="material-symbols-outlined text-lg">close</span>
                  </button>
                </div>

                {/* Severity Card Accent */}
                <div className={`p-4 rounded-2xl border ${
                  selectedLog.severity === 'High' 
                    ? 'bg-red-500/10 border-red-500/20 text-red-300'
                    : selectedLog.severity === 'Medium'
                      ? 'bg-amber-500/10 border-amber-500/20 text-amber-300'
                      : 'bg-blue-500/10 border-blue-500/20 text-blue-300'
                }`}>
                  <div className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${
                      selectedLog.severity === 'High' ? 'bg-red-500 shadow-[0_0_8px_#ef4444]' : selectedLog.severity === 'Medium' ? 'bg-amber-500 shadow-[0_0_8px_#f59e0b]' : 'bg-blue-500'
                    }`} />
                    <span className="text-[11px] font-black uppercase tracking-wider">{selectedLog.severity} Severity Threat Clearance</span>
                  </div>
                </div>

                {/* Fields details */}
                <div className="flex flex-col gap-4">
                  
                  {/* Actor Details Card */}
                  <div className="bg-white/3 border border-white/5 p-4 rounded-2xl">
                    <span className="text-[10px] text-slate-400 font-bold block mb-2 uppercase tracking-tight">Active Operating Officer</span>
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center font-bold text-primary">
                        {selectedLog.userName.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <h4 className="text-sm font-extrabold text-white leading-tight">{selectedLog.userName}</h4>
                        <span className="text-xs text-slate-400">{selectedLog.userEmail}</span>
                        <span className="bg-primary/10 border border-primary/25 text-primary text-[9px] font-black uppercase px-2 py-0.5 rounded-md ml-2 inline-block">
                          {selectedLog.userRole}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Activity Details Card */}
                  <div className="bg-white/3 border border-white/5 p-4 rounded-2xl flex flex-col gap-3">
                    <div>
                      <span className="text-[10px] text-slate-400 font-bold block uppercase tracking-tight">System Operation</span>
                      <span className="text-xs font-bold text-emerald-400 inline-block bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-lg mt-1">
                        {selectedLog.actionType}
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] text-slate-400 font-bold block uppercase tracking-tight">Target Module/Object</span>
                      <p className="text-xs font-bold text-white mt-0.5">{selectedLog.targetObject}</p>
                    </div>

                    <div>
                      <span className="text-[10px] text-slate-400 font-bold block uppercase tracking-tight">Operation Summary</span>
                      <p className="text-xs font-medium text-slate-200 mt-1 bg-black/40 p-3 rounded-xl border border-white/5 leading-relaxed">
                        {selectedLog.description}
                      </p>
                    </div>
                  </div>

                  {/* Connection Details Card */}
                  <div className="bg-white/3 border border-white/5 p-4 rounded-2xl grid grid-cols-2 gap-3.5">
                    <div>
                      <span className="text-[10px] text-slate-400 font-bold block uppercase tracking-tight">IP Address</span>
                      <span className="text-xs font-mono font-bold text-white block mt-0.5">{selectedLog.ipAddress}</span>
                    </div>

                    <div>
                      <span className="text-[10px] text-slate-400 font-bold block uppercase tracking-tight">Exact Timestamp</span>
                      <span className="text-xs font-semibold text-slate-200 block mt-0.5">
                        {new Date(selectedLog.timestamp).toLocaleString("id-ID", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                          second: "2-digit"
                        })}
                      </span>
                    </div>

                    <div className="col-span-2 border-t border-white/5 pt-2 mt-1">
                      <span className="text-[10px] text-slate-400 font-bold block uppercase tracking-tight">Device User Agent</span>
                      <p className="text-xs font-medium text-slate-300 mt-0.5 font-mono break-all bg-black/20 p-2.5 rounded-lg border border-white/5 text-[10px]">
                        {selectedLog.deviceInfo}
                      </p>
                    </div>
                  </div>

                </div>
              </div>

              {/* Action buttons at drawer footer */}
              <div className="border-t border-white/10 pt-4 flex gap-2">
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(JSON.stringify(selectedLog, null, 2));
                    setActionSuccessMsg("Log receipt JSON payload copied to clipboard.");
                    setSelectedLog(null);
                    setTimeout(() => setActionSuccessMsg(""), 3500);
                  }}
                  className="flex-1 py-2.5 bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10 text-xs font-bold rounded-xl cursor-pointer text-center transition"
                >
                  Copy JSON Payload
                </button>
                <button
                  onClick={() => setSelectedLog(null)}
                  className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold rounded-xl cursor-pointer transition text-center"
                >
                  Close Receipt
                </button>
              </div>

            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Admin Operations: Purge Logs Modal */}
      {showClearModal && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in text-left">
          <div className="bg-slate-900 border border-white/15 p-6 rounded-[2rem] max-w-sm w-full text-white shadow-[0_20px_50px_rgba(0,0,0,0.6)] flex flex-col gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-500/10 border border-red-500/25 text-red-400 flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-lg font-bold">delete_forever</span>
              </div>
              <div>
                <h3 className="font-display font-extrabold text-base leading-tight">Clear Audit Logs</h3>
                <p className="text-[10px] text-slate-500 font-medium tracking-wide">Enterprise Housekeeping Action</p>
              </div>
            </div>

            <p className="text-xs text-slate-350 leading-relaxed font-medium">
              You are launching a destructive operation. Please select the historical retention window below. Logs older than this value will be irreversibly erased.
            </p>

            <div className="flex flex-col gap-2 bg-slate-950/40 p-4 rounded-2xl border border-white/5">
              <label className="text-[10px] text-slate-400 font-extrabold uppercase tracking-tight">Retention Policy</label>
              <select
                value={clearDays}
                onChange={(e) => setClearDays(parseInt(e.target.value))}
                className="w-full bg-black border border-white/10 rounded-xl py-2 px-3 text-xs text-white outline-none focus:border-primary"
              >
                <option value={7}>Delete entries older than 7 Days</option>
                <option value={15}>Delete entries older than 15 Days</option>
                <option value={30}>Delete entries older than 30 Days</option>
                <option value={90}>Delete entries older than 90 Days</option>
              </select>
            </div>

            <div className="flex items-center gap-2 mt-2">
              <button
                onClick={handleClearLogs}
                className="flex-1 py-2.5 bg-red-500 hover:bg-red-600 text-white font-bold text-xs rounded-xl cursor-pointer text-center select-none"
              >
                Irreversibly Purge
              </button>
              <button
                onClick={() => setShowClearModal(false)}
                className="flex-1 py-2.5 bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 font-bold text-xs rounded-xl cursor-pointer text-center select-none"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
