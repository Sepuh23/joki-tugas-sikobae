import { useState, useEffect } from "react";
import { AnalyticsOverview, ActivityLog } from "../types";

export default function DashboardOverview({ searchQuery }: { searchQuery: string }) {
  const [stats, setStats] = useState<AnalyticsOverview>({
    totalVisitors: 1254,
    totalAIConversations: 856,
    totalAdminHandoffs: 124,
    totalTestimonials: 36,
    totalOrders: 5,
    totalUsers: 4
  });
  const [activities, setActivities] = useState<ActivityLog[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Reload statistics and logs
  const reloadData = () => {
    setIsLoading(true);
    fetch("/api/analytics")
      .then(res => res.json())
      .then(data => {
        setStats(data.totals);
        setActivities(data.recentActivities);
      })
      .catch(e => console.error("Error fetching analytics", e))
      .finally(() => setIsLoading(false));
  };

  useEffect(() => {
    reloadData();
  }, []);

  // Filter activities based on search query
  const filteredActivities = activities.filter(act => {
    const title = act?.title || "";
    const description = act?.description || "";
    return title.toLowerCase().includes(searchQuery.toLowerCase()) ||
           description.toLowerCase().includes(searchQuery.toLowerCase());
  });

  return (
    <div className="flex flex-col gap-6 w-full animate-fade-in font-sans text-left">
      
      {/* Upper header section */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-display font-extrabold text-on-surface">Dashboard Overview</h2>
          <p className="text-sm text-on-surface-variant mt-1">Monitor live platform metrics, user transitions, and AI-to-agent support queues.</p>
        </div>
        
        <div className="flex gap-3">
          <button className="px-4 py-2 bg-surface-container border border-[#c1c7d3]/20 rounded-full font-semibold text-xs text-on-surface hover:bg-slate-50 transition flex items-center gap-2">
            <span className="material-symbols-outlined text-[16px]">calendar_today</span>
            Last 30 Days
          </button>
          
          <button 
            type="button"
            onClick={reloadData}
            className="px-4 py-2 bg-primary text-white rounded-full font-semibold text-xs shadow-md hover:shadow-lg transition-transform active:scale-95 flex items-center gap-2 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">refresh</span>
            Refresh Live
          </button>
        </div>
      </div>

      {/* Bento Cards Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        
        {/* Card 1: Visitors */}
        <div className="glass-card rounded-[1.5rem] md:rounded-[2rem] p-4 md:p-5 flex flex-col relative overflow-hidden group hover:-translate-y-1 transition duration-300">
          <div className="absolute -right-6 -top-6 w-20 h-20 bg-primary-container/20 rounded-full blur-2xl group-hover:bg-primary-container/30 transition-all"></div>
          <div className="flex justify-between items-start mb-4 relative z-10">
            <div className="p-2.5 bg-slate-50 border border-slate-100 rounded-xl text-primary">
              <span className="material-symbols-outlined font-semibold text-[20px]">groups</span>
            </div>
            <span className="px-2 py-0.5 bg-green-500/10 text-green-700 font-bold text-[10px] rounded-full flex items-center gap-0.5">
              <span className="material-symbols-outlined text-[11px]">trending_up</span> 12%
            </span>
          </div>
          <div className="relative z-10">
            <h3 className="text-[11px] text-on-surface-variant font-bold leading-none">Total Visitors</h3>
            <p className="text-2xl font-display font-extrabold text-on-surface mt-1.5">
              {(stats?.totalVisitors || 0).toLocaleString("id")}
            </p>
          </div>
          <div className="mt-4 h-6 w-full opacity-60">
            <svg className="w-full h-full" viewBox="0 0 100 30" preserveAspectRatio="none">
              <path d="M0,30 L10,25 L20,28 L30,15 L40,20 L50,10 L60,18 L70,5 L80,12 L90,2 L100,8" fill="none" stroke="#00ac69" strokeWidth="2" strokeLinecap="round"/>
            </svg>
          </div>
        </div>

        {/* Card 2: AI chats */}
        <div className="glass-card rounded-[1.5rem] md:rounded-[2rem] p-4 md:p-5 flex flex-col relative overflow-hidden group hover:-translate-y-1 transition duration-300">
          <div className="absolute -right-6 -top-6 w-20 h-20 bg-secondary-container/20 rounded-full blur-2xl group-hover:bg-secondary-container/30 transition-all"></div>
          <div className="flex justify-between items-start mb-4 relative z-10">
            <div className="p-2.5 bg-slate-50 border border-slate-100 rounded-xl text-secondary">
              <span className="material-symbols-outlined font-semibold text-[20px]">smart_toy</span>
            </div>
            <span className="px-2 py-0.5 bg-green-500/10 text-green-700 font-bold text-[10px] rounded-full flex items-center gap-0.5">
              <span className="material-symbols-outlined text-[11px]">trending_up</span> 8%
            </span>
          </div>
          <div className="relative z-10">
            <h3 className="text-[11px] text-on-surface-variant font-bold leading-none">Total AI Chats</h3>
            <p className="text-2xl font-display font-extrabold text-on-surface mt-1.5">
              {stats?.totalAIConversations || 0}
            </p>
          </div>
          <div className="mt-4 h-6 w-full opacity-60">
            <svg className="w-full h-full" viewBox="0 0 100 30" preserveAspectRatio="none">
              <path d="M0,20 L15,18 L30,25 L45,10 L60,15 L75,5 L90,12 L100,2" fill="none" stroke="#3b82f6" strokeWidth="2" strokeLinecap="round"/>
            </svg>
          </div>
        </div>

        {/* Card 3: Orders */}
        <div className="glass-card rounded-[1.5rem] md:rounded-[2rem] p-4 md:p-5 flex flex-col relative overflow-hidden group hover:-translate-y-1 transition duration-300">
          <div className="absolute -right-6 -top-6 w-20 h-20 bg-amber-100/25 rounded-full blur-2xl group-hover:bg-amber-100/35 transition-all"></div>
          <div className="flex justify-between items-start mb-4 relative z-10">
            <div className="p-2.5 bg-slate-50 border border-slate-100 rounded-xl text-amber-500">
              <span className="material-symbols-outlined font-semibold text-[20px]">shopping_bag</span>
            </div>
            <span className="px-2 py-0.5 bg-green-500/10 text-green-700 font-bold text-[10px] rounded-full flex items-center gap-0.5">
              <span className="material-symbols-outlined text-[11px]">trending_up</span> 15%
            </span>
          </div>
          <div className="relative z-10">
            <h3 className="text-[11px] text-on-surface-variant font-bold leading-none">Total Orders</h3>
            <p className="text-2xl font-display font-extrabold text-on-surface mt-1.5">
              {stats?.totalOrders || 0}
            </p>
          </div>
          <div className="mt-4 h-6 w-full opacity-60">
            <svg className="w-full h-full" viewBox="0 0 100 30" preserveAspectRatio="none">
              <path d="M0,28 L20,25 L40,15 L60,20 L80,5 L100,10" fill="none" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round"/>
            </svg>
          </div>
        </div>

        {/* Card 4: Testimonials */}
        <div className="glass-card rounded-[1.5rem] md:rounded-[2rem] p-4 md:p-5 flex flex-col relative overflow-hidden group hover:-translate-y-1 transition duration-300">
          <div className="absolute -right-6 -top-6 w-20 h-20 bg-green-50/20 rounded-full blur-2xl group-hover:bg-green-50/30 transition-all"></div>
          <div className="flex justify-between items-start mb-4 relative z-10">
            <div className="p-2.5 bg-slate-50 border border-slate-100 rounded-xl text-yellow-500">
              <span className="material-symbols-outlined font-semibold text-[20px]">star</span>
            </div>
            <span className="px-2 py-0.5 bg-green-500/10 text-green-700 font-bold text-[10px] rounded-full flex items-center gap-0.5">
              <span className="material-symbols-outlined text-[11px]">trending_up</span> 4%
            </span>
          </div>
          <div className="relative z-10">
            <h3 className="text-[11px] text-on-surface-variant font-bold leading-none">Total Testimonials</h3>
            <p className="text-2xl font-display font-extrabold text-on-surface mt-1.5">
              {stats?.totalTestimonials || 0}
            </p>
          </div>
          <div className="mt-4 h-6 w-full opacity-60">
            <svg className="w-full h-full" viewBox="0 0 100 30" preserveAspectRatio="none">
              <path d="M0,15 L20,15 L40,12 L60,18 L80,15 L100,15" fill="none" stroke="#10b981" strokeWidth="2" strokeLinecap="round"/>
            </svg>
          </div>
        </div>

        {/* Card 5: Users */}
        <div className="glass-card rounded-[1.5rem] md:rounded-[2rem] p-4 md:p-5 flex flex-col relative overflow-hidden group hover:-translate-y-1 transition duration-300">
          <div className="absolute -right-6 -top-6 w-20 h-20 bg-purple-100/20 rounded-full blur-2xl group-hover:bg-purple-200/30 transition-all"></div>
          <div className="flex justify-between items-start mb-4 relative z-10">
            <div className="p-2.5 bg-slate-50 border border-slate-100 rounded-xl text-purple-500">
              <span className="material-symbols-outlined font-semibold text-[20px]">admin_panel_settings</span>
            </div>
            <span className="px-2 py-0.5 bg-slate-100 text-slate-600 font-bold text-[10px] rounded-full flex items-center gap-0.5">
              <span className="material-symbols-outlined text-[11px]">trending_flat</span> Stable
            </span>
          </div>
          <div className="relative z-10">
            <h3 className="text-[11px] text-on-surface-variant font-bold leading-none">Total Users</h3>
            <p className="text-2xl font-display font-extrabold text-on-surface mt-1.5">
              {stats?.totalUsers || 0}
            </p>
          </div>
          <div className="mt-4 h-6 w-full opacity-60">
            <svg className="w-full h-full" viewBox="0 0 100 30" preserveAspectRatio="none">
              <path d="M0,10 L30,12 L60,8 L100,11" fill="none" stroke="#8b5cf6" strokeWidth="2" strokeLinecap="round"/>
            </svg>
          </div>
        </div>

      </div>

      {/* Main double column area */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 pb-8">
        
        {/* Charts block (span 2) */}
        <div className="lg:col-span-2">
          <div className="glass-card rounded-xl p-4 md:p-6 flex flex-col h-full min-h-[380px]">
            <div className="flex justify-between items-start mb-6">
              <div>
                <h3 className="text-lg font-display font-bold text-on-surface">Visitor Growth &amp; AI Transactions</h3>
                <p className="text-xs text-on-surface-variant mt-1">Hourly analysis comparing user traffic against automated and agent consult flows.</p>
              </div>
              <div className="flex bg-slate-100 rounded-lg p-0.5 border border-slate-200">
                <span className="px-3 py-1 bg-white text-xs text-on-surface font-semibold rounded-md shadow-sm">Monthly</span>
                <span className="px-3 py-1 text-xs text-on-surface-variant">Weekly</span>
              </div>
            </div>

            {/* Custom SVG Bar chart representation matching exactly the clean design style */}
            <div className="flex-1 relative w-full mt-2 flex flex-col justify-end">
              
              <div className="relative h-48 w-full flex items-end justify-between px-2 gap-4">
                
                {/* Simulated Chart Bars */}
                <div className="w-full flex flex-col items-center gap-1.5 h-full justify-end">
                  <div className="w-full flex gap-1 items-end h-[60%]">
                    <div className="w-1/2 bg-primary/20 rounded-t-lg h-[40%] hover:bg-primary/30 transition"></div>
                    <div className="w-1/2 bg-primary rounded-t-lg h-[70%] hover:bg-primary-hover transition"></div>
                  </div>
                  <span className="text-[10px] text-outline">Week 1</span>
                </div>

                <div className="w-full flex flex-col items-center gap-1.5 h-full justify-end">
                  <div className="w-full flex gap-1 items-end h-[80%]">
                    <div className="w-1/2 bg-primary/20 rounded-t-lg h-[50%] hover:bg-primary/30 transition"></div>
                    <div className="w-1/2 bg-primary rounded-t-lg h-[85%] hover:bg-primary-hover transition"></div>
                  </div>
                  <span className="text-[10px] text-outline">Week 2</span>
                </div>

                <div className="w-full flex flex-col items-center gap-1.5 h-full justify-end">
                  <div className="w-full flex gap-1 items-end h-[90%]">
                    <div className="w-1/2 bg-primary/20 rounded-t-lg h-[65%] hover:bg-primary/30 transition"></div>
                    <div className="w-1/2 bg-primary rounded-t-lg h-[92%] hover:bg-primary-hover transition"></div>
                  </div>
                  <span className="text-[10px] text-outline">Week 3</span>
                </div>

                <div className="w-full flex flex-col items-center gap-1.5 h-full justify-end">
                  <div className="w-full flex gap-1 items-end h-[100%]">
                    <div className="w-1/2 bg-primary/20 rounded-t-lg h-[80%] hover:bg-primary/30 transition"></div>
                    <div className="w-1/2 bg-primary rounded-t-lg h-[100%] hover:bg-primary-hover" style={{ height: `${((stats?.totalAIConversations || 0) / 1000) * 100}%` }}></div>
                  </div>
                  <span className="text-[10px] text-outline">Week 4</span>
                </div>

              </div>

              {/* Legends */}
              <div className="flex gap-4 items-center justify-center mt-6 pt-3 border-t border-slate-100 text-xs text-on-surface-variant font-medium">
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 bg-primary/20 rounded-sm"></span>
                  <span>Public Visitors Session</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-3 h-3 bg-primary rounded-sm"></span>
                  <span>AI &amp; Support Chats</span>
                </div>
              </div>

            </div>
          </div>
        </div>

        {/* Activity Feed (span 1) */}
        <div className="lg:col-span-1">
          <div className="glass-card rounded-xl p-4 md:p-6 h-full flex flex-col">
            <h3 className="text-base font-display font-bold text-on-surface mb-6 flex items-center justify-between">
              <span>Recent Activity Feed</span>
              <span className="material-symbols-outlined text-outline text-lg animate-pulse">history</span>
            </h3>

            {/* List */}
            {isLoading ? (
              <div className="flex-1 flex items-center justify-center text-xs text-on-surface-variant">
                Syncing logs...
              </div>
            ) : (
              <div className="flex flex-col gap-5 relative before:absolute before:inset-y-2 before:left-[19px] before:w-px before:bg-[#c1c7d3]/30 flex-1 overflow-y-auto max-h-[290px] pr-1.5 custom-scrollbar">
                {filteredActivities.length === 0 ? (
                  <div className="text-center text-xs text-on-surface-variant py-8">
                    No results match criteria.
                  </div>
                ) : (
                  filteredActivities.map((act) => {
                    let color = "bg-primary-container text-primary";
                    let symbol = "forum";
                    
                    if (act.type === "handoff") {
                      color = "bg-amber-100 text-[#7b5800]";
                      symbol = "support_agent";
                    } else if (act.type === "testimonial") {
                      color = "bg-secondary-fixed text-secondary";
                      symbol = "star";
                    } else if (act.type === "user") {
                      color = "bg-blue-100 text-blue-600";
                      symbol = "person_add";
                    } else if (act.type === "system") {
                      color = "bg-[#e6e8ef] text-on-surface";
                      symbol = "description";
                    }

                    return (
                      <div key={act.id} className="relative flex gap-4 items-start group">
                        <div className={`w-9 h-9 rounded-full border-2 border-white flex items-center justify-center shrink-0 z-15 shadow-sm transition-transform duration-300 group-hover:scale-105 ${color}`}>
                          <span className="material-symbols-outlined text-[16px]">{symbol}</span>
                        </div>
                        
                        <div className="flex flex-col text-left">
                          <p className="text-xs text-on-surface font-semibold leading-snug">
                            {act.title}
                          </p>
                          <p className="text-[11px] text-on-surface-variant leading-normal mt-0.5">
                            {act.description}
                          </p>
                          <span className="text-[10px] text-outline mt-1 font-medium">{act.ago}</span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}

            <button 
              type="button"
              onClick={reloadData}
              className="mt-5 w-full py-2 bg-slate-100 hover:bg-slate-200 text-on-surface-variant rounded-lg text-xs font-semibold transition"
            >
              Re-Sync Transactions
            </button>
          </div>
        </div>

      </div>

    </div>
  );
}
