import { useState, useEffect } from "react";

interface AnalyticsData {
  totals: {
    totalVisitors: number;
    totalAIConversations: number;
    totalAdminHandoffs: number;
    totalTestimonials: number;
    totalUsers: number;
    totalOrders: number;
    conversionRate: number;
  };
  detailed: {
    dailyVisitors: number;
    weeklyVisitors: number;
    monthlyVisitors: number;
    aiChatUsage: number;
    adminChatUsage: number;
    ordersCount: number;
    conversionRate: number;
  };
  analyticsCharts?: {
    visitors: Array<{ day: string; visitors: number }>;
    chats: Array<{ day: string; ai: number; admin: number }>;
    orders: Array<{ name: string; value: number }>;
  };
}

export default function AnalyticsView() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetch("/api/analytics")
      .then((res) => res.json())
      .then((json) => {
        setData(json);
      })
      .catch((err) => console.error("Error loading analytics detailed data", err))
      .finally(() => setIsLoading(false));
  }, []);

  if (isLoading || !data) {
    return (
      <div className="flex items-center justify-center py-20 text-on-surface-variant font-sans text-xs">
        Memuat detail analytics & visualisasi grafik...
      </div>
    );
  }

  // Calculate chart max values to draw beautiful responsive SVGs
  const visitorChart = data.analyticsCharts?.visitors || [];
  const chatsChart = data.analyticsCharts?.chats || [];
  const ordersChart = data.analyticsCharts?.orders || [];

  const maxVisitors = Math.max(...visitorChart.map((d) => d.visitors), 10);
  const maxChats = Math.max(...chatsChart.map((d) => Math.max(d.ai, d.admin)), 10);

  // SVG dimensions
  const width = 500;
  const height = 200;
  const padding = 30;

  return (
    <div className="flex flex-col gap-6 w-full animate-fade-in font-sans text-left">
      {/* Title */}
      <div>
        <h2 className="text-2xl font-display font-extrabold text-on-surface">Platform Analytics</h2>
        <p className="text-sm text-on-surface-variant mt-1 font-medium">Laporan mendalam performa platform, lalu lintas pengunjung, intensitas chatbot, serta konversi transaksi pesanan.</p>
      </div>

      {/* Grid Cards (Daily/Weekly/Monthly Stats) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Visitors */}
        <div className="bg-white rounded-[2rem] p-6 border border-[#c1c7d3]/20 shadow-[0px_5px_20px_rgba(51,65,85,0.02)] flex flex-col justify-between">
          <div>
            <span className="material-symbols-outlined text-primary bg-primary/10 p-2.5 rounded-2xl text-[20px] select-none">group</span>
            <div className="text-xs font-bold text-on-surface-variant mt-3">Platform Visitors</div>
          </div>
          <div className="mt-4">
            <div className="text-2xl font-display font-extrabold text-on-surface mt-1">{data.totals.totalVisitors}</div>
            <div className="flex flex-col gap-1 mt-3">
              <div className="flex items-center justify-between text-[11px] text-on-surface-variant">
                <span>Daily Pings</span>
                <span className="font-bold text-on-surface">{data.detailed.dailyVisitors} pings</span>
              </div>
              <div className="flex items-center justify-between text-[11px] text-on-surface-variant border-t border-slate-50 pt-1">
                <span>Weekly Scope</span>
                <span className="font-bold text-on-surface">{data.detailed.weeklyVisitors} users</span>
              </div>
              <div className="flex items-center justify-between text-[11px] text-on-surface-variant border-t border-slate-50 pt-1">
                <span>Monthly Scope</span>
                <span className="font-bold text-on-surface">{data.detailed.monthlyVisitors} users</span>
              </div>
            </div>
          </div>
        </div>

        {/* AI Chat Bot */}
        <div className="bg-white rounded-[2rem] p-6 border border-[#c1c7d3]/20 shadow-[0px_5px_20px_rgba(51,65,85,0.02)] flex flex-col justify-between">
          <div>
            <span className="material-symbols-outlined text-secondary bg-secondary/10 p-2.5 rounded-2xl text-[20px] select-none">forum</span>
            <div className="text-xs font-bold text-on-surface-variant mt-3">Chatbot Interactions</div>
          </div>
          <div className="mt-4">
            <div className="text-2xl font-display font-extrabold text-on-surface mt-1">{data.totals.totalAIConversations}</div>
            <div className="flex flex-col gap-1 mt-3">
              <div className="flex items-center justify-between text-[11px] text-on-surface-variant">
                <span>AI Chat Only</span>
                <span className="font-bold text-on-surface">{data.detailed.aiChatUsage} sessions</span>
              </div>
              <div className="flex items-center justify-between text-[11px] text-on-surface-variant border-t border-slate-50 pt-1">
                <span>Admin Handoffs</span>
                <span className="font-bold text-on-surface">{data.totals.totalAdminHandoffs} tickets</span>
              </div>
              <div className="flex items-center justify-between text-[11px] text-on-surface-variant border-t border-slate-50 pt-1">
                <span>Active Channels</span>
                <span className="font-bold text-on-surface">{data.detailed.adminChatUsage} streams</span>
              </div>
            </div>
          </div>
        </div>

        {/* Orders Performance */}
        <div className="bg-white rounded-[2rem] p-6 border border-[#c1c7d3]/20 shadow-[0px_5px_20px_rgba(51,65,85,0.02)] flex flex-col justify-between">
          <div>
            <span className="material-symbols-outlined text-amber-500 bg-amber-500/10 p-2.5 rounded-2xl text-[20px] select-none">shopping_bag</span>
            <div className="text-xs font-bold text-on-surface-variant mt-3">Client Orders (SaaS)</div>
          </div>
          <div className="mt-4">
            <div className="text-2xl font-display font-extrabold text-on-surface mt-1">{data.totals.totalOrders}</div>
            <div className="flex flex-col gap-1 mt-3">
              <div className="flex items-center justify-between text-[11px] text-on-surface-variant">
                <span>Completed Orders</span>
                <span className="font-bold text-on-surface">
                  {ordersChart.find((o) => o.name === "Completed")?.value || 0} projects
                </span>
              </div>
              <div className="flex items-center justify-between text-[11px] text-on-surface-variant border-t border-slate-50 pt-1">
                <span>Active Workloads</span>
                <span className="font-bold text-on-surface">
                  {(ordersChart.find((o) => o.name === "In Progress")?.value || 0) + (ordersChart.find((o) => o.name === "Pending")?.value || 0)} jobs
                </span>
              </div>
              <div className="flex items-center justify-between text-[11px] text-on-surface-variant border-t border-slate-50 pt-1">
                <span>Total Accounts</span>
                <span className="font-bold text-on-surface">{data.totals.totalUsers} admins</span>
              </div>
            </div>
          </div>
        </div>

        {/* Conversion Rate */}
        <div className="bg-white rounded-[2rem] p-6 border border-[#c1c7d3]/20 shadow-[0px_5px_20px_rgba(51,65,85,0.02)] flex flex-col justify-between">
          <div>
            <span className="material-symbols-outlined text-green-500 bg-green-500/10 p-2.5 rounded-2xl text-[20px] select-none">trending_up</span>
            <div className="text-xs font-bold text-on-surface-variant mt-3">Conversion Rate</div>
          </div>
          <div className="mt-4">
            <div className="text-2xl font-display font-extrabold text-on-surface mt-1">{data.totals.conversionRate}%</div>
            <div className="flex flex-col gap-1 mt-3">
              <div className="flex items-center justify-between text-[11px] text-on-surface-variant">
                <span>Conversion Ratio</span>
                <span className="font-bold text-on-surface">{data.totals.conversionRate}%</span>
              </div>
              <div className="flex items-center justify-between text-[11px] text-on-surface-variant border-t border-slate-50 pt-1">
                <span>Inbound Chats</span>
                <span className="font-bold text-on-surface">{data.totals.totalAIConversations} chats</span>
              </div>
              <div className="flex items-center justify-between text-[11px] text-on-surface-variant border-t border-slate-50 pt-1">
                <span>Converted Sales</span>
                <span className="font-bold text-on-surface">{data.detailed.ordersCount} orders</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-2">
        {/* Visitors Chart */}
        <div className="bg-white rounded-3xl p-6 border border-[#c1c7d3]/20 shadow-[0px_10px_30px_rgba(51,65,85,0.03)] flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-on-surface">Weekly Visitors Trend</h3>
            <span className="text-[10px] bg-primary/10 text-primary py-1 px-3 rounded-full font-bold">Lalu Lintas Harian</span>
          </div>
          <div className="w-full">
            <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto overflow-visible">
              {/* Grid Lines */}
              {[0, 0.25, 0.5, 0.75, 1].map((ratio, i) => {
                const y = padding + ratio * (height - 2 * padding);
                return (
                  <line
                    key={i}
                    x1={padding}
                    y1={y}
                    x2={width - padding}
                    y2={y}
                    stroke="#eaeef3"
                    strokeWidth="1"
                    strokeDasharray="4 4"
                  />
                );
              })}

              {/* Day Labels */}
              {visitorChart.map((d, i) => {
                const x = padding + (i * (width - 2 * padding)) / (visitorChart.length - 1);
                return (
                  <text
                    key={i}
                    x={x}
                    y={height - padding + 15}
                    textAnchor="middle"
                    className="text-[10px] fill-on-surface-variant font-bold"
                  >
                    {d.day}
                  </text>
                );
              })}

              {/* Area & Line */}
              {visitorChart.length > 0 && (() => {
                // Generate path points
                const points = visitorChart.map((d, i) => {
                  const x = padding + (i * (width - 2 * padding)) / (visitorChart.length - 1);
                  const y = height - padding - (d.visitors / maxVisitors) * (height - 2 * padding);
                  return { x, y };
                });

                const linePath = points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");
                const areaPath = `${linePath} L ${points[points.length - 1].x} ${height - padding} L ${points[0].x} ${height - padding} Z`;

                return (
                  <>
                    <path d={areaPath} fill="url(#visitorGrad)" opacity="0.15" />
                    <path d={linePath} fill="none" stroke="var(--color-primary, #0284c7)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                    {points.map((p, i) => (
                      <g key={i} className="group/dot cursor-pointer">
                        <circle cx={p.x} cy={p.y} r="5" fill="var(--color-primary, #0284c7)" stroke="#ffffff" strokeWidth="2" />
                        <circle cx={p.x} cy={p.y} r="10" fill="var(--color-primary, #0284c7)" opacity="0" className="hover:opacity-20 transition" />
                      </g>
                    ))}
                  </>
                );
              })()}

              <defs>
                <linearGradient id="visitorGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--color-primary, #0284c7)" />
                  <stop offset="100%" stopColor="var(--color-primary, #0284c7)" stopOpacity="0" />
                </linearGradient>
              </defs>
            </svg>
          </div>
        </div>

        {/* Chat Usage Chart */}
        <div className="bg-white rounded-3xl p-6 border border-[#c1c7d3]/20 shadow-[0px_10px_30px_rgba(51,65,85,0.03)] flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-on-surface">AI Consultation vs Admin Handoff</h3>
            <div className="flex items-center gap-4 text-[10px] font-bold">
              <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-secondary"></span>AI Only</span>
              <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-primary"></span>Admin Handoff</span>
            </div>
          </div>
          <div className="w-full">
            <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto overflow-visible">
              {/* Grid Lines */}
              {[0, 0.25, 0.5, 0.75, 1].map((ratio, i) => {
                const y = padding + ratio * (height - 2 * padding);
                return (
                  <line
                    key={i}
                    x1={padding}
                    y1={y}
                    x2={width - padding}
                    y2={y}
                    stroke="#eaeef3"
                    strokeWidth="1"
                    strokeDasharray="4 4"
                  />
                );
              })}

              {/* Bars */}
              {chatsChart.map((d, i) => {
                const barWidth = 14;
                const gap = 3;
                const xCenter = padding + (i * (width - 2 * padding)) / (chatsChart.length - 1);
                
                const yAI = height - padding - (d.ai / maxChats) * (height - 2 * padding);
                const heightAI = (d.ai / maxChats) * (height - 2 * padding);

                const yAdmin = height - padding - (d.admin / maxChats) * (height - 2 * padding);
                const heightAdmin = (d.admin / maxChats) * (height - 2 * padding);

                return (
                  <g key={i}>
                    {/* AI Bar */}
                    <rect
                      x={xCenter - barWidth - gap}
                      y={yAI}
                      width={barWidth}
                      height={Math.max(heightAI, 1)}
                      rx="3"
                      fill="var(--color-secondary, #3b82f6)"
                      className="transition-all hover:brightness-95 cursor-pointer"
                    />
                    {/* Admin Bar */}
                    <rect
                      x={xCenter + gap}
                      y={yAdmin}
                      width={barWidth}
                      height={Math.max(heightAdmin, 1)}
                      rx="3"
                      fill="var(--color-primary, #0284c7)"
                      className="transition-all hover:brightness-95 cursor-pointer"
                    />
                    {/* Text Label */}
                    <text
                      x={xCenter}
                      y={height - padding + 15}
                      textAnchor="middle"
                      className="text-[10px] fill-on-surface-variant font-bold"
                    >
                      {d.day}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}
