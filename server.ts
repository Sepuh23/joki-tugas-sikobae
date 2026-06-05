import express from "express";
import path from "path";
import fs from "fs";
import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";
import { createServer as createViteServer } from "vite";
import http from "http";
import { WebSocketServer, WebSocket } from "ws";
import compression from "compression";

// Load environment variables
dotenv.config();

const app = express();
const PORT = 3000;
const server = http.createServer(app);
const wss = new WebSocketServer({ server });

// WebSocket client registry and handler
const wsClients = new Map<WebSocket, { sessionId?: string; isAdmin?: boolean }>();

wss.on("connection", (ws) => {
  wsClients.set(ws, {});

  ws.on("message", (messageStr) => {
    try {
      const data = JSON.parse(messageStr.toString());
      if (data.type === "register") {
        wsClients.set(ws, { sessionId: data.sessionId, isAdmin: !!data.isAdmin });
      } else if (data.type === "typing") {
        const clientMeta = wsClients.get(ws);
        if (clientMeta) {
          clientMeta.sessionId = data.sessionId;
          clientMeta.isAdmin = !!data.isAdmin;
        }
        // Broadcast typing update to all matched listeners
        broadcastToSession(data.sessionId, {
          type: "typing",
          sessionId: data.sessionId,
          sender: data.sender,
          isTyping: !!data.isTyping
        }, ws);
      }
    } catch (err) {
      console.error("WS parse error:", err);
    }
  });

  ws.on("close", () => {
    wsClients.delete(ws);
  });
  
  ws.on("error", () => {
    wsClients.delete(ws);
  });
});

// Helper: Broadcast to specific session clients & all admins
function broadcastToSession(sessionId: string, payload: any, skipWs?: WebSocket) {
  const payloadStr = JSON.stringify(payload);
  wsClients.forEach((meta, ws) => {
    if (ws === skipWs) return;
    if (ws.readyState === WebSocket.OPEN) {
      if (meta.isAdmin || meta.sessionId === sessionId) {
        ws.send(payloadStr);
      }
    }
  });
}

// Helper: Broadcast general session updates
function broadcastSessionUpdate(session: any) {
  broadcastToSession(session.id, {
    type: "session_update",
    session
  });
}

// Helper: Broadcast admin alarm notifications (with alert sound check on frontend)
function broadcastAdminNotification(title: string, description: string, session: any) {
  const payloadStr = JSON.stringify({
    type: "admin_notification",
    title,
    description,
    session
  });
  wsClients.forEach((meta, ws) => {
    if (meta.isAdmin && ws.readyState === WebSocket.OPEN) {
      ws.send(payloadStr);
    }
  });
}

// Enable gzip compression
app.use(compression());

// Body Parsers
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Global Request Logger for debugging
app.use((req, res, next) => {
  console.log(`[SERVER_LOG] ${req.method} ${req.url} - Headers: ${JSON.stringify(req.headers['content-type'] || '')}`);
  next();
});

// Core In-Memory Datastores (allowing fully integrated SASS state flow)
let users = [
  { id: "ADM-001", name: "Super Administrator", username: "superadmin", email: "super@sikobae.com", password: "superadmin123", role: "Super Admin", status: "active", lastLogin: "04 Jun 2026 11:30", createdDate: "01 Jun 2026", changePasswordRequired: true },
  { id: "ADM-002", name: "Admin Operasional", username: "admin", email: "admin@sikobae.com", password: "admin123", role: "Admin", status: "active", lastLogin: "04 Jun 2026 11:25", createdDate: "01 Jun 2026", changePasswordRequired: true },
  { id: "ADM-003", name: "CS Sinta", username: "cs", email: "sinta@sikobae.com", password: "cs123", role: "Customer Service", status: "active", lastLogin: "04 Jun 2026 10:12", createdDate: "02 Jun 2026", changePasswordRequired: true },
  { id: "ADM-004", name: "Tim IT", username: "it", email: "it@sikobae.com", password: "it123", role: "IT Support", status: "active", lastLogin: "Never", createdDate: "03 Jun 2026", changePasswordRequired: true },
  { id: "ADM-005", name: "Content Manager", username: "content", email: "content@sikobae.com", password: "content123", role: "Content Manager", status: "active", lastLogin: "Never", createdDate: "04 Jun 2026", changePasswordRequired: true }
];

let roles = [
  {
    name: "Super Admin",
    permissions: {
      dashboard: true,
      users: true,
      services: true,
      orders: true,
      testimonials: true,
      chat: true,
      ai_settings: true,
      analytics: true,
      settings: true,
      landing_page_editor: true,
      theme_manager: true,
      export_xlsx: true,
      view_logs: true,
      delete_data: true,
      manage_roles: true
    }
  },
  {
    name: "Admin",
    permissions: {
      dashboard: true,
      users: false,
      services: true,
      orders: true,
      testimonials: true,
      chat: true,
      ai_settings: false,
      analytics: true,
      settings: false,
      landing_page_editor: false,
      theme_manager: false,
      export_xlsx: true,
      view_logs: true,
      delete_data: true,
      manage_roles: false
    }
  },
  {
    name: "Customer Service",
    permissions: {
      dashboard: false,
      users: false,
      services: false,
      orders: false,
      testimonials: false,
      chat: true,
      ai_settings: false,
      analytics: true,
      settings: false,
      landing_page_editor: false,
      theme_manager: false,
      export_xlsx: false,
      view_logs: true,
      delete_data: false,
      manage_roles: false
    }
  },
  {
    name: "IT Support",
    permissions: {
      dashboard: true,
      users: true,
      services: false,
      orders: false,
      testimonials: false,
      chat: false,
      ai_settings: true,
      analytics: true,
      settings: true,
      landing_page_editor: false,
      theme_manager: true,
      export_xlsx: true,
      view_logs: true,
      delete_data: false,
      manage_roles: true
    }
  },
  {
    name: "Content Manager",
    permissions: {
      dashboard: false,
      users: false,
      services: true,
      orders: false,
      testimonials: true,
      chat: false,
      ai_settings: false,
      analytics: true,
      settings: true,
      landing_page_editor: true,
      theme_manager: false,
      export_xlsx: false,
      view_logs: false,
      delete_data: false,
      manage_roles: false
    }
  }
];

let orders = [
  { id: "ORD-1205", customerName: "Andi Saputra", service: "Coding Project", deadline: "2026-06-15", price: 1200000, status: "In Progress", createdDate: "2026-06-04" },
  { id: "ORD-1204", customerName: "Clara Shinta", service: "Tugas Kuliah", deadline: "2026-06-08", price: 350000, status: "Pending", createdDate: "2026-06-03" },
  { id: "ORD-1203", customerName: "Fajar Prasetyo", service: "Presentasi Premium", deadline: "2026-06-05", price: 150000, status: "Completed", createdDate: "2026-06-01" },
  { id: "ORD-1202", customerName: "Gina Amalia", service: "Layanan Desain", deadline: "2026-06-11", price: 400000, status: "Waiting Payment", createdDate: "2026-06-02" },
  { id: "ORD-1201", customerName: "Hendra Wijaya", service: "Coding Project", deadline: "2026-06-20", price: 2500000, status: "Revision", createdDate: "2026-05-28" }
];

let settings = {
  websiteName: "JokiTugas Sikobae",
  logo: "spa",
  whatsapp: "081234567890",
  instagram: "sikobae.academic",
  email: "halo@sikobae.com",
  businessInfo: "Layanan Jasa Akademik Premium No. 1 di Indonesia. Solusi cepat, rapi, dan terpercaya untuk seluruh kebutuhan tugas perkuliahan, coding project, desain slide presentasi, dan media kreatif Anda.",
  
  // Section 1 - Hero
  heroTitle: "Bantu Tugasmu Tanpa Ribet",
  heroSubtitle: "Fokuskah pada hal yang penting. Biarkan asisten akademikmu menyelesaikan tugas makalah, coding project, presentasi, dan analisis data dengan jaminan review premium & kerahasiaan identitas 100%.",
  heroButtonText: "Pesan Sekarang",
  
  // Section 2 - Services
  servicesTitle: "Jenis Jasa Kami",
  servicesSubtitle: "Kami menyediakan solusi komprehensif bagi segala kesulitan tugas kuliah Anda.",
  
  // Section 3 - Testimonials
  testimonialsTitle: "Apa Kata Mereka?",
  testimonialsSubtitle: "Lebih dari 1,000+ mahasiswa terdaftar puas dengan layanan konseling akademik kami.",
  
  // Section 4 - CTA
  ctaTitle: "Sudah Siap Menyelesaikan Tugasmu?",
  ctaDescription: "Jangan biarkan deadline merusak waktu malammu. Hubungi CS admin kami sekarang untuk mendapat penawaran terbaik.",
  ctaButtonText: "Chat WhatsApp Sekarang"
};

let aiSettings = {
  provider: "Gemini",
  apiKey: "",
  model: "gemini-3.5-flash",
  systemPrompt: `You are Sikobae AI, an academic expert chatbot representing "JokiTugas Sikobae", an premium academic assistance platform.
We provide high-quality tutoring, help, and custom writing/coding services for university students (e.g., Essay/Makalah, Presentation Slides, Code debugging).
Respond professionally, in friendly Indonesian, and keep the answer short and structured.
Briefly answer their question and encourage them to click "Hubungi Admin" for a customized order.`
};

let services = [
  {
    id: "srv-1",
    title: "Tugas Kuliah",
    icon: "article",
    description: "Makalah, Essay, Review Jurnal Ilmiah, & Laporan Praktikum berkualitas.",
    features: ["Makalah & Essay", "Review Jurnal Ilmiah", "Laporan Praktikum"],
    whatsappLink: "https://wa.me/6281234567890?text=Halo%20Sikobae%20saya%20butuh%20layanan%20Tugas%20Kuliah",
    status: "enabled",
    minPrice: 25000,
    maxPrice: 250000
  },
  {
    id: "srv-2",
    title: "Coding Project",
    icon: "terminal",
    description: "Web Apps, Python, Data Science, Java, C++, Android, and more.",
    features: ["Web Apps (Laravel / React)", "Python & Data Science", "Java, C++, Android"],
    whatsappLink: "https://wa.me/6281234567890?text=Halo%20Sikobae%20saya%20butuh%20layanan%20Coding",
    status: "enabled",
    minPrice: 150000,
    maxPrice: 2500000
  },
  {
    id: "srv-3",
    title: "Presentasi Premium",
    icon: "co_present",
    description: "Desain presentasi PowerPoint, Canva, Pitch Deck berkualitas tinggi.",
    features: ["PowerPoint Premium", "Desain Canva Elegan", "Pitch Deck Kompetisi"],
    whatsappLink: "https://wa.me/6281234567890?text=Halo%20Sikobae%20saya%20butuh%20layanan%20Presentasi",
    status: "enabled",
    minPrice: 50000,
    maxPrice: 500000
  },
  {
    id: "srv-4",
    title: "Layanan Desain",
    icon: "design_services",
    description: "Desain UI/UX Figma, Poster, Infografis, Logo, and Vector.",
    features: ["UI/UX Figma Design", "Poster & Infografis Kuliah", "Vector & Skenario Diagram"],
    whatsappLink: "https://wa.me/6281234567890?text=Halo%20Sikobae%20saya%20butuh%20layanan%20Desain",
    status: "enabled",
    minPrice: 75000,
    maxPrice: 1000000
  }
];

let testimonials = [
  {
    id: "test-1",
    name: "Sarah Jenkins",
    role: "Computer Science",
    score: 5,
    review: "The literature review structure provided by Sikobae completely elevated my thesis. The depth of research and formatting was impeccable. Highly recommended for rigorous academic work.",
    status: "approved",
    avatarUrl: "https://lh3.googleusercontent.com/aida-public/AB6AXuBYi5fMj7Wi063XPhCy77vlzdMwom2JO0zjpYNXSlevVe6Yf8R278STfM1cGo-rQJpz2zhi31YxHoAh7ZYtzQZuvqtJWDlazWRNF8YOAaHDJ49Qi05Rx4TWBlZPJB9B8xUrBwCJoAv7pENwI2V-g6XWz0Bku04_16UEvw5QXa6SflZvKStXWvJkea9NgbMqSuIeRDDKPenJKCQVI2CmXTmM2_zrypyY1r3ekSO-0zUUkKcjruRw1YgaoItVryfyRMJ8zUAFzXwXbw"
  },
  {
    id: "test-2",
    name: "David Chen",
    role: "Data Analytics",
    score: 4,
    review: "Very fast turnaround on the statistical analysis portion. The code provided was clean, though I had to make a few minor adjustments to fit my specific dataset format.",
    status: "pending",
    avatarUrl: "https://lh3.googleusercontent.com/aida-public/AB6AXuCItfpw6IYo5J-GyQHV2yrxVEv7zKw8VHhtk4_Jz2AVGQS_IWxoilU3aTs7si-ATLd-ZWj5Z3YC4qvZcvka4gUblI83LoMJPe9q4tTQxgeuYDzFmprrXCnffZT9_yWoW7WuIeweVipxkznOu_pPVeTcp3u0ZfcjhqzBPYK057Im4WHS7ORaAawUxvv6AiiCyKJGsti6fuwGmgCdC12sRPoXhU8NhYLeI5fusGEbF58d_VMl7l9JKJt6rbe9lZvCOYJCKZCzIxx59A"
  },
  {
    id: "test-3",
    name: "Amanda R.",
    role: "Business Admin",
    score: 5,
    review: "Sikobae's assistance with my market research project was invaluable. Professional, discreet, and extremely detailed.",
    status: "approved",
    avatarUrl: ""
  },
  {
    id: "test-default-1",
    name: "Anisa F.",
    role: "Mahasiswa UI",
    score: 5,
    review: "Makalah 15 halaman selesai dalam semalam, format rapi sesuai EYD. Langganan deh!",
    status: "approved",
    avatarUrl: ""
  },
  {
    id: "test-default-2",
    name: "Bima S.",
    role: "Mahasiswa ITS",
    score: 5,
    review: "Python project jadi beres, kodenya clean & ada penjelasan. Recommended buat anak IT.",
    status: "approved",
    avatarUrl: ""
  },
  {
    id: "test-default-3",
    name: "Cindy W.",
    role: "Mahasiswa UGM",
    score: 5,
    review: "Desain presentasinya kece, dosen sampai nanya. Worth it dengan kualitasnya.",
    status: "approved",
    avatarUrl: ""
  }
];

let chatSessions: any[] = [
  {
    id: "session-budi",
    userName: "Budi Santoso",
    userEmail: "budi.s@university.ac.id",
    lastMessage: "I need help with a Laravel project...",
    requestType: "Web Development (Laravel)",
    status: "waiting_admin",
    timestamp: "10:42 AM",
    dateStr: new Date().toISOString(),
    messages: [
      { id: "msg-1", text: "Halo, saya butuh bantuan untuk membuat website e-commerce menggunakan Laravel. Apakah bisa?", sender: "user", timestamp: "10:32 AM" },
      { id: "msg-2", text: "Halo Budi! Tentu saja, tim Sikobae bisa membantu pembuatan website e-commerce dengan Laravel. Boleh ceritakan sedikit tentang fitur utama yang dibutuhkan? (misal: payment gateway, inventory management, dll).", sender: "ai", timestamp: "10:32 AM" },
      { id: "msg-3", text: "Saya butuh integrasi Midtrans untuk payment, dan halaman admin untuk kelola produk. Deadline kira-kira 2 minggu, budget saya sekitar 2 juta. Apakah memungkinkan?", sender: "user", timestamp: "10:38 AM" },
      { id: "msg-4", text: "AI identified complex request (Custom Framework + Payment Gateway). Handing off to Admin.", sender: "system", timestamp: "10:42 AM" },
      { id: "msg-5", text: "Mohon tunggu sebentar, saya sedang menyambungkan Anda dengan Admin kami untuk mendiskusikan detail teknis dan harga...", sender: "system", timestamp: "10:42 AM" }
    ]
  },
  {
    id: "session-siti",
    userName: "Siti Rahma",
    userEmail: "siti.rahma@example.com",
    lastMessage: "How much for an essay translation?",
    requestType: "Essay Translation",
    status: "ai_mode",
    timestamp: "09:15 AM",
    dateStr: new Date(Date.now() - 3600000 * 3).toISOString(),
    messages: [
      { id: "msg-siti-1", text: "Berpa harga terjemah essay bahasa inggris?", sender: "user", timestamp: "09:14 AM" },
      { id: "msg-siti-2", text: "Halo Siti! Untuk terjemah essay ke Bahasa Inggris, harganya berkisar Rp 10.000 - Rp 25.000 per halaman tergantung level akademis dan deadline. Ada yang bisa kami bantu hitungkan?", sender: "ai", timestamp: "09:15 AM" }
    ]
  },
  {
    id: "session-alex",
    userName: "Alex Wijaya",
    userEmail: "alex.w@gmail.com",
    lastMessage: "Payment confirmed, thank you.",
    requestType: "Database Migration",
    status: "closed",
    timestamp: "Yesterday",
    dateStr: new Date(Date.now() - 3600000 * 24).toISOString(),
    messages: [
      { id: "msg-alex-1", text: "Berikut bukti pembayaran migrasi SQL.", sender: "user", timestamp: "Yesterday" },
      { id: "msg-alex-2", text: "Terima kasih Alex, pembayaran terkonfirmasi! Project Anda telah kami jadwalkan untuk dikerjakan tim senior database.", sender: "ai", timestamp: "Yesterday" },
      { id: "msg-alex-3", text: "Payment confirmed, thank you.", sender: "user", timestamp: "Yesterday" }
    ]
  }
];

let activityLogs = [
  { id: "act-1", title: "budi.s@university.ac.id", description: "Budi Santoso requested admin support takeover", ago: "2 mins ago", type: "handoff" },
  { id: "act-2", title: "Siti Rahma", description: "Siti started AI consultation", ago: "15 mins ago", type: "chat" },
  { id: "act-3", title: "Sarah Chen", description: "Sarah registered new account", ago: "1 hour ago", type: "user" },
  { id: "act-4", title: "Sarah Jenkins", description: "New testimonial from Sarah Jenkins approved", ago: "3 hours ago", type: "testimonial" },
  { id: "act-5", title: "System", description: "Weekly analytics compiled", ago: "5 hours ago", type: "system" }
];

let visitorCount = 1254;

// ════════════ PERSISTENCE ENGINE (LOCAL JSON STORAGE) ════════════
const STORE_PATH = path.join(process.cwd(), "data-store.json");

function loadData() {
  try {
    if (fs.existsSync(STORE_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(STORE_PATH, "utf-8"));
      if (parsed.users) users = parsed.users;
      if (parsed.roles) roles = parsed.roles;
      if (parsed.orders) orders = parsed.orders;
      if (parsed.settings) settings = parsed.settings;
      if (parsed.aiSettings) aiSettings = parsed.aiSettings;
      if (parsed.testimonials) testimonials = parsed.testimonials;
      if (parsed.services) services = parsed.services;
      if (parsed.chatSessions) chatSessions = parsed.chatSessions;
      if (parsed.activityLogs) activityLogs = parsed.activityLogs;
      console.log("[STORAGE] Successfully loaded dynamic state from data-store.json");
    } else {
      console.log("[STORAGE] No data-store.json found, using defaults");
    }
  } catch (err) {
    console.error("[STORAGE] Failed to load data-store.json", err);
  }
}

function saveData() {
  try {
    const dataToWrite = {
      users,
      roles,
      orders,
      settings,
      aiSettings,
      testimonials,
      services,
      chatSessions,
      activityLogs
    };
    fs.writeFileSync(STORE_PATH, JSON.stringify(dataToWrite, null, 2), "utf-8");
    console.log("[STORAGE] State saved to data-store.json");
  } catch (err) {
    console.error("[STORAGE] Failed to save state to data-store.json", err);
  }
}

// Initial hydration from local file store
loadData();


// Lazy initialization of Gemini Client
let geminiClient: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI | null {
  const key = aiSettings.apiKey || process.env.GEMINI_API_KEY;
  if (key && key !== "MY_GEMINI_API_KEY" && key !== "") {
    return new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        }
      }
    });
  }
  return null;
}

// Helper: Format Time AM/PM
function formatAMPM(date: Date) {
  let hours = date.getHours();
  let minutes: any = date.getMinutes();
  const ampm = hours >= 12 ? 'PM' : 'AM';
  hours = hours % 12;
  hours = hours ? hours : 12; // the hour '0' should be '12'
  minutes = minutes < 10 ? '0' + minutes : minutes;
  return hours + ':' + minutes + ' ' + ampm;
}

// ════════════ API ENDPOINTS ════════════

// 1. ANALYTICS API
app.get("/api/analytics", (req, res) => {
  visitorCount++; // Simulate organic visitor growth on each metric ping
  
  const totalAIChats = chatSessions.length;
  const totalAdminHandoffs = chatSessions.filter(s => s.status === "waiting_admin" || s.status === "admin_connected").length;
  const totalTestimonials = testimonials.length;
  const totalUsers = users.length;
  const totalOrders = orders.length;

  res.json({
    totals: {
      totalVisitors: visitorCount,
      totalAIConversations: totalAIChats,
      totalAdminHandoffs,
      totalTestimonials,
      totalUsers,
      totalOrders,
      conversionRate: parseFloat(((totalOrders / (totalAIChats || 1)) * 100).toFixed(1))
    },
    detailed: {
      dailyVisitors: Math.floor(visitorCount / 10),
      weeklyVisitors: Math.floor(visitorCount / 2),
      monthlyVisitors: visitorCount,
      aiChatUsage: totalAIChats,
      adminChatUsage: chatSessions.filter(s => s.status !== "ai_mode" && s.status !== "closed").length,
      ordersCount: totalOrders,
      conversionRate: parseFloat(((totalOrders / (totalAIChats || 1)) * 100).toFixed(1))
    },
    recentActivities: activityLogs,
    visitorChartData: [
      { name: "Week 1", visitors: 420 },
      { name: "Week 2", visitors: 680 },
      { name: "Week 3", visitors: 910 },
      { name: "Week 4", visitors: visitorCount }
    ],
    analyticsCharts: {
      visitors: [
        { day: "Mon", visitors: 110 },
        { day: "Tue", visitors: 140 },
        { day: "Wed", visitors: 135 },
        { day: "Thu", visitors: 160 },
        { day: "Fri", visitors: 180 },
        { day: "Sat", visitors: 195 },
        { day: "Sun", visitors: 220 }
      ],
      chats: [
        { day: "Mon", ai: 12, admin: 3 },
        { day: "Tue", ai: 18, admin: 5 },
        { day: "Wed", ai: 15, admin: 2 },
        { day: "Thu", ai: 22, admin: 7 },
        { day: "Fri", ai: 30, admin: 11 },
        { day: "Sat", ai: 25, admin: 8 },
        { day: "Sun", ai: 35, admin: 14 }
      ],
      orders: [
        { name: "Pending", value: orders.filter(o => o.status === "Pending").length },
        { name: "Waiting Payment", value: orders.filter(o => o.status === "Waiting / Pending" || o.status === "Waiting Payment").length },
        { name: "In Progress", value: orders.filter(o => o.status === "In Progress").length },
        { name: "Revision", value: orders.filter(o => o.status === "Revision").length },
        { name: "Completed", value: orders.filter(o => o.status === "Completed").length },
        { name: "Cancelled", value: orders.filter(o => o.status === "Cancelled").length }
      ]
    }
  });
});

// 2. USER/ADMIN MANAGEMENT API
app.post("/api/auth/login", (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: "Username and password are required." });
  }

  const user = users.find(u => u.username.toLowerCase() === username.toLowerCase().trim());
  if (!user) {
    return res.status(401).json({ error: "Kredensial salah! ID Admin tidak ditemukan." });
  }

  if (user.password !== password) {
    return res.status(401).json({ error: "Sandi salah! Cek kembali sandi Anda." });
  }

  if (user.status !== "active") {
    return res.status(403).json({ error: "Status Akun Terkunci! Akun Anda telah dinonaktifkan oleh administrator utama sistem ini." });
  }

  // Update last login
  const now = new Date();
  const options: Intl.DateTimeFormatOptions = { day: '2-digit', month: 'short', year: 'numeric' };
  const datePart = now.toLocaleDateString('en-GB', options);
  const timePart = now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: false });
  user.lastLogin = `${datePart} ${timePart}`;

  // Log activity
  activityLogs.unshift({
    id: `act-login-${Date.now()}`,
    title: user.name,
    description: `User "${user.name}" logged in successfully (${user.role})`,
    ago: "Just now",
    type: "user"
  });

  const { password: _, ...safeUser } = user;
  res.json({ user: safeUser });
});

app.post("/api/auth/logout", (req, res) => {
  const { name, role } = req.body;
  if (name) {
    activityLogs.unshift({
      id: `act-logout-${Date.now()}`,
      title: name,
      description: `User "${name}" (${role || "Admin"}) signed out of terminal.`,
      ago: "Just now",
      type: "user"
    });
  }
  res.json({ success: true });
});

app.get("/api/users", (req, res) => {
  res.json(users);
});

app.post("/api/users", (req, res) => {
  const { name, username, email, password, role, status } = req.body;
  if (!name || !username || !email) {
    return res.status(400).json({ error: "Name, Username, and Email are required." });
  }

  const existing = users.find(u => u.username.toLowerCase() === username.toLowerCase().trim());
  if (existing) {
    return res.status(400).json({ error: "Username ini sudah terdaftar di sistem." });
  }

  const options: Intl.DateTimeFormatOptions = { day: '2-digit', month: 'short', year: 'numeric' };
  const todayStr = new Date().toLocaleDateString('en-GB', options);

  const newUser = {
    id: `ADM-${Math.floor(100 + Math.random() * 900)}`,
    name,
    username: username.toLowerCase().trim(),
    email,
    password: password || "password123",
    role: role || "Admin",
    status: status || "active",
    lastLogin: "Never",
    createdDate: todayStr,
    changePasswordRequired: false
  };

  users.push(newUser);
  
  // Log activity
  activityLogs.unshift({
    id: `act-new-usr-${Date.now()}`,
    title: name,
    description: `User Creation: Admin registered account for "${name}" with role "${role}"`,
    ago: "Just now",
    type: "user"
  });

  res.status(201).json(newUser);
});

app.put("/api/users/:id", (req, res) => {
  const { id } = req.params;
  const { name, username, email, password, role, status } = req.body;
  
  const user = users.find(u => u.id === id);
  if (!user) {
    return res.status(404).json({ error: "Admin user not found." });
  }

  const oldRole = user.role;
  const oldStatus = user.status;
  const oldPassword = user.password;

  if (name !== undefined) user.name = name;
  if (username !== undefined) user.username = username;
  if (email !== undefined) user.email = email;
  if (password !== undefined) user.password = password;
  if (role !== undefined) user.role = role;
  if (status !== undefined) user.status = status;

  // Log changes
  if (role !== undefined && role !== oldRole) {
    activityLogs.unshift({
      id: `act-role-chg-${Date.now()}`,
      title: user.name,
      description: `Role Change: Peran "${user.name}" diubah dari "${oldRole}" menjadi "${role}"`,
      ago: "Just now",
      type: "user"
    });
  }

  if (password !== undefined && password !== oldPassword) {
    activityLogs.unshift({
      id: `act-pwd-chg-${Date.now()}`,
      title: user.name,
      description: `Password Reset: Sandi akun JokiTugas untuk "${user.name}" berhasil diubah.`,
      ago: "Just now",
      type: "user"
    });
  }

  if (status !== undefined && status !== oldStatus) {
    activityLogs.unshift({
      id: `act-status-chg-${Date.now()}`,
      title: user.name,
      description: `Account Toggle: Akun "${user.name}" di-${status === "active" ? "Aktivasi" : "Deaktivasi"}`,
      ago: "Just now",
      type: "user"
    });
  }

  res.json(user);
});

app.delete("/api/users/:id", (req, res) => {
  const { id } = req.params;
  const idx = users.findIndex(u => u.id === id);
  if (idx === -1) {
    return res.status(404).json({ error: "Admin user not found." });
  }

  const removed = users.splice(idx, 1)[0];
  activityLogs.unshift({
    id: `act-del-usr-${Date.now()}`,
    title: removed.name,
    description: `User Deletion: Akun administrator "${removed.name}" (${removed.role}) dihapus dari sistem.`,
    ago: "Just now",
    type: "user"
  });

  res.json({ success: true, removed });
});

// 2.2. SECURE DYNAMIC ROLE AND PERMISSION CONTROL API
app.get("/api/roles", (req, res) => {
  res.json(roles);
});

app.post("/api/roles", (req, res) => {
  const { name, permissions } = req.body;
  if (!name) {
    return res.status(400).json({ error: "Role name is required." });
  }

  const existing = roles.find(r => r.name.toLowerCase() === name.toLowerCase().trim());
  if (existing) {
    return res.status(400).json({ error: "Nama peran ini sudah ada di sistem." });
  }

  const newRole = {
    name: name.trim(),
    permissions: permissions || {}
  };

  roles.push(newRole);

  activityLogs.unshift({
    id: `act-new-role-${Date.now()}`,
    title: name.trim(),
    description: `Role Creation: Peran baru "${name.trim()}" didaftarkan ke sistem matriks hak akses.`,
    ago: "Just now",
    type: "user"
  });

  res.status(201).json(newRole);
});

app.put("/api/roles", (req, res) => {
  const { oldName, newName, permissions } = req.body;
  if (!oldName) {
    return res.status(400).json({ error: "Original role name is required for reference." });
  }

  const roleIndex = roles.findIndex(r => r.name.toLowerCase() === oldName.toLowerCase().trim());
  if (roleIndex === -1) {
    return res.status(404).json({ error: "Role not found." });
  }

  // Prevent editing default "Super Admin" name to protect critical infrastructure
  let actualNewName = oldName;
  if (newName && oldName.toLowerCase() !== "super admin") {
    actualNewName = newName.trim();
  }

  const role = roles[roleIndex];
  role.name = actualNewName;
  
  if (permissions) {
    role.permissions = permissions;
  }

  // If role name was modified, update all existing users bound to this role
  if (newName && oldName.toLowerCase() !== newName.toLowerCase()) {
    users.forEach(u => {
      if (u.role === oldName) u.role = actualNewName;
    });
  }

  activityLogs.unshift({
    id: `act-role-mod-${Date.now()}`,
    title: actualNewName,
    description: `Role Modification: Perubahan izin akses & konfigurasi untuk peran "${actualNewName}"`,
    ago: "Just now",
    type: "user"
  });

  res.json(role);
});

app.delete("/api/roles/:name", (req, res) => {
  const { name } = req.params;
  const roleIndex = roles.findIndex(r => r.name.toLowerCase() === name.toLowerCase().trim());
  if (roleIndex === -1) {
    return res.status(404).json({ error: "Role not found." });
  }

  if (name.toLowerCase() === "super admin") {
    return res.status(400).json({ error: "Peran 'Super Admin' tidak dapat dihapus demi keamanan terminal utama." });
  }

  const removed = roles.splice(roleIndex, 1)[0];

  activityLogs.unshift({
    id: `act-role-del-${Date.now()}`,
    title: name,
    description: `Role Deletion: Peran "${name}" dihapus dari sistem matriks hak akses.`,
    ago: "Just now",
    type: "user"
  });

  res.json({ success: true, removed });
});

app.post("/api/auth/change-password", (req, res) => {
  const { username, oldPassword, newPassword } = req.body;
  if (!username || !oldPassword || !newPassword) {
    return res.status(400).json({ error: "Kredensial lengkap dibutuhkan untuk reset." });
  }

  const user = users.find(u => u.username.toLowerCase() === username.toLowerCase().trim());
  if (!user) {
    return res.status(444).json({ error: "User tidak ditemukan di sistem." });
  }

  if (user.password !== oldPassword) {
    return res.status(400).json({ error: "Sandi lama Anda salah!" });
  }

  user.password = newPassword;
  user.changePasswordRequired = false;

  activityLogs.unshift({
    id: `act-pass-reset-${Date.now()}`,
    title: user.name,
    description: `Password Reset: Sandi pertama berhasil diperbarui untuk akun "${user.name}"`,
    ago: "Just now",
    type: "user"
  });

  const { password: _, ...safeUser } = user;
  res.json({ success: true, user: safeUser });
});

// 2.5. ORDER MANAGEMENT API
app.get("/api/orders", (req, res) => {
  res.json(orders);
});

app.post("/api/orders", (req, res) => {
  const { customerName, service, deadline, price, status } = req.body;
  if (!customerName || !service) {
    return res.status(400).json({ error: "Customer Name and Service are required." });
  }

  const newOrder = {
    id: `ORD-${Math.floor(1000 + Math.random() * 9000)}`,
    customerName,
    service,
    deadline: deadline || new Date(Date.now() + 5*24*3600000).toISOString().split('T')[0],
    price: price ? parseInt(price as any) : 0,
    status: status || "Pending",
    createdDate: new Date().toISOString().split('T')[0]
  };

  orders.unshift(newOrder);

  // Log activity
  activityLogs.unshift({
    id: `act-new-ord-${Date.now()}`,
    title: customerName,
    description: `New order created for ${service} (Rp ${newOrder.price.toLocaleString("id")})`,
    ago: "Just now",
    type: "handoff"
  });

  saveData();
  res.status(201).json(newOrder);
});

app.put("/api/orders/:id", (req, res) => {
  const { id } = req.params;
  const { customerName, service, deadline, price, status } = req.body;

  const order = orders.find(o => o.id === id);
  if (!order) {
    return res.status(404).json({ error: "Order not found." });
  }

  if (customerName !== undefined) order.customerName = customerName;
  if (service !== undefined) order.service = service;
  if (deadline !== undefined) order.deadline = deadline;
  if (price !== undefined) order.price = parseInt(price as any);
  if (status !== undefined) order.status = status;

  saveData();
  res.json(order);
});

app.delete("/api/orders/:id", (req, res) => {
  const { id } = req.params;
  const idx = orders.findIndex(o => o.id === id);
  if (idx === -1) {
    return res.status(404).json({ error: "Order not found." });
  }

  const removed = orders.splice(idx, 1)[0];
  saveData();
  res.json({ success: true, removed });
});

// 2.6. GENERAL SETTINGS API
app.get("/api/settings", (req, res) => {
  res.json(settings);
});

app.post("/api/settings", (req, res) => {
  const { 
    websiteName, logo, whatsapp, instagram, email, businessInfo,
    heroTitle, heroSubtitle, heroButtonText,
    servicesTitle, servicesSubtitle,
    testimonialsTitle, testimonialsSubtitle,
    ctaTitle, ctaDescription, ctaButtonText
  } = req.body;
  if (websiteName !== undefined) settings.websiteName = websiteName;
  if (logo !== undefined) settings.logo = logo;
  if (whatsapp !== undefined) settings.whatsapp = whatsapp;
  if (instagram !== undefined) settings.instagram = instagram;
  if (email !== undefined) settings.email = email;
  if (businessInfo !== undefined) settings.businessInfo = businessInfo;

  // Landing page editor bindings
  if (heroTitle !== undefined) settings.heroTitle = heroTitle;
  if (heroSubtitle !== undefined) settings.heroSubtitle = heroSubtitle;
  if (heroButtonText !== undefined) settings.heroButtonText = heroButtonText;

  if (servicesTitle !== undefined) settings.servicesTitle = servicesTitle;
  if (servicesSubtitle !== undefined) settings.servicesSubtitle = servicesSubtitle;

  if (testimonialsTitle !== undefined) settings.testimonialsTitle = testimonialsTitle;
  if (testimonialsSubtitle !== undefined) settings.testimonialsSubtitle = testimonialsSubtitle;

  if (ctaTitle !== undefined) settings.ctaTitle = ctaTitle;
  if (ctaDescription !== undefined) settings.ctaDescription = ctaDescription;
  if (ctaButtonText !== undefined) settings.ctaButtonText = ctaButtonText;

  saveData();
  res.json(settings);
});

// 2.7. AI SETTINGS API
app.get("/api/ai-settings", (req, res) => {
  res.json(aiSettings);
});

app.post("/api/ai-settings", (req, res) => {
  const { provider, apiKey, model, systemPrompt } = req.body;
  if (provider !== undefined) aiSettings.provider = provider;
  if (apiKey !== undefined) aiSettings.apiKey = apiKey;
  if (model !== undefined) aiSettings.model = model;
  if (systemPrompt !== undefined) aiSettings.systemPrompt = systemPrompt;

  saveData();
  res.json(aiSettings);
});

// 3. TESTIMONIAL MANAGEMENT API
app.get("/api/testimonials", (req, res) => {
  res.json(testimonials);
});

app.post("/api/testimonials", (req, res) => {
  const { name, role, score, review, approveImmediately } = req.body;
  
  if (!name || !role || !review) {
    return res.status(400).json({ error: "Name, study program/role, and review content are required." });
  }

  const newFeedback = {
    id: `test-${Date.now()}`,
    name,
    role,
    score: score ? parseInt(score as any) : 5,
    review,
    status: approveImmediately ? "approved" : "pending",
    avatarUrl: ""
  };

  testimonials.unshift(newFeedback);

  // Log activity
  activityLogs.unshift({
    id: `act-test-${Date.now()}`,
    title: name,
    description: `New feedback submitted (${newFeedback.status})`,
    ago: "Just now",
    type: "testimonial"
  });

  saveData();
  res.json(newFeedback);
});

app.post("/api/testimonials/:id/approve", (req, res) => {
  const { id } = req.params;
  const feedback = testimonials.find(t => t.id === id);
  if (!feedback) {
    return res.status(404).json({ error: "Feedback not found." });
  }

  feedback.status = "approved";

  activityLogs.unshift({
    id: `act-test-app-${Date.now()}`,
    title: feedback.name,
    description: `Testimonial from ${feedback.name} approved and set public`,
    ago: "Just now",
    type: "testimonial"
  });

  saveData();
  res.json({ success: true, feedback });
});

app.delete("/api/testimonials/:id", (req, res) => {
  const { id } = req.params;
  const idx = testimonials.findIndex(t => t.id === id);
  if (idx === -1) {
    return res.status(404).json({ error: "Testimonial not found." });
  }

  const removed = testimonials.splice(idx, 1)[0];
  saveData();
  res.json({ success: true, removed });
});

// 3.5. SERVICE MANAGEMENT API
app.get("/api/services", (req, res) => {
  res.json(services);
});

app.post("/api/services", (req, res) => {
  const { title, icon, description, features, whatsappLink, status, minPrice, maxPrice } = req.body;
  if (!title || !description) {
    return res.status(400).json({ error: "Title and description are required." });
  }

  const finalFeatures = Array.isArray(features) 
    ? features 
    : typeof features === "string" 
    ? features.split(",").map((f: string) => f.trim()).filter(Boolean)
    : [];

  const newService = {
    id: `srv-${Date.now()}`,
    title,
    icon: icon || "article",
    description,
    features: finalFeatures,
    whatsappLink: whatsappLink || `https://wa.me/6281234567890?text=Halo%20Sikobae%20saya%20butuh%20layanan%20${encodeURIComponent(title)}`,
    status: status || "enabled",
    minPrice: minPrice ? parseInt(minPrice) : 0,
    maxPrice: maxPrice ? parseInt(maxPrice) : 0
  };

  services.push(newService);
 
   activityLogs.unshift({
     id: `act-srv-${Date.now()}`,
     title: title,
     description: `Service "${title}" added with status "${newService.status}"`,
     ago: "Just now",
     type: "user"
   });
 
   saveData();
   res.json(newService);
 });
 
 app.put("/api/services/:id", (req, res) => {
   const { id } = req.params;
   const { title, icon, description, features, whatsappLink, status, minPrice, maxPrice } = req.body;
   
   const service = services.find(s => s.id === id);
   if (!service) {
     return res.status(404).json({ error: "Service not found." });
   }
 
   if (title !== undefined) service.title = title;
   if (icon !== undefined) service.icon = icon;
   if (description !== undefined) service.description = description;
   if (features !== undefined) {
     service.features = Array.isArray(features)
       ? features
       : typeof features === "string"
       ? features.split(",").map((f: string) => f.trim()).filter(Boolean)
       : [];
   }
   if (whatsappLink !== undefined) service.whatsappLink = whatsappLink;
   if (status !== undefined) service.status = status;
   if (minPrice !== undefined) (service as any).minPrice = parseInt(minPrice);
   if (maxPrice !== undefined) (service as any).maxPrice = parseInt(maxPrice);
 
   saveData();
   res.json(service);
 });
 
 app.delete("/api/services/:id", (req, res) => {
   const { id } = req.params;
   const idx = services.findIndex(s => s.id === id);
   if (idx === -1) {
     return res.status(404).json({ error: "Service not found." });
   }
 
   const removed = services.splice(idx, 1)[0];
   
   activityLogs.unshift({
     id: `act-srv-del-${Date.now()}`,
     title: removed.title,
     description: `Service "${removed.title}" deleted`,
     ago: "Just now",
     type: "user"
   });
 
   saveData();
   res.json({ success: true, removed });
 });


// 4. CHAT SUPPORT API

// Retrieve sessions
app.get("/api/chats", (req, res) => {
  console.log("[SERVER] Fetching chat sessions...");
  res.json(chatSessions);
});

// Retrieve a single session
app.get("/api/chats/:id", (req, res) => {
  const { id } = req.params;
  const session = chatSessions.find(s => s.id === id);
  if (!session) {
    return res.status(404).json({ error: "Chat session not found." });
  }
  res.json(session);
});

// Initiate a thread
app.post("/api/chats/initiate", (req, res) => {
  const { userName, userEmail, initialMessage, requestType, status } = req.body;
  const name = userName || "User " + Math.floor(100 + Math.random() * 900);
  const email = userEmail || "anon@sikobae.com";
  
  // Public chat sessions are managed directly without polluting administrative users array
  const timestamp = formatAMPM(new Date());
  const initialStatus = status === "waiting_admin" ? "waiting_admin" : "ai_mode";

  const newSession = {
    id: `chat-${Date.now()}`,
    userName: name,
    userEmail: email,
    lastMessage: initialMessage || "Halo, saya butuh bantuan.",
    requestType: requestType || "Consultation",
    status: initialStatus,
    timestamp,
    dateStr: new Date().toISOString(),
    messages: [
      { id: `msg-sys-${Date.now()}`, text: `Chat started at ${timestamp}`, sender: "system" as any, timestamp },
      ...(initialStatus === "waiting_admin" ? [
        { id: `msg-sys-contact-${Date.now()}`, text: "User requested human admin takeover.", sender: "system" as any, timestamp },
        { id: `msg-sys-alert-${Date.now()}`, text: "🔴 Sedang menghubungi admin... Mohon tunggu beberapa saat.", sender: "system" as any, timestamp }
      ] : []),
      { id: `msg-usr-${Date.now()}`, text: initialMessage || "Halo, saya butuh bantuan.", sender: "user" as any, timestamp }
    ]
  };

  chatSessions.unshift(newSession);

  activityLogs.unshift({
    id: `act-chat-init-${Date.now()}`,
    title: name,
    description: initialStatus === "waiting_admin" ? "Opened direct support thread (Waiting Admin)" : "Started new AI support thread",
    ago: "Just now",
    type: initialStatus === "waiting_admin" ? "handoff" : "chat"
  });

  // Broadcast session
  broadcastSessionUpdate(newSession);

  res.json(newSession);
});

// Add message (user or admin) and update thread lastMessage
app.post("/api/chats/:id/messages", (req, res) => {
  const { id } = req.params;
  const { text, sender } = req.body; // sender: 'user' | 'admin' | 'system'
  
  if (!text || !sender) {
    return res.status(400).json({ error: "Text and Sender are required." });
  }

  const session = chatSessions.find(s => s.id === id);
  if (!session) {
    return res.status(404).json({ error: "Chat thread not found." });
  }

  const timestamp = formatAMPM(new Date());
  const newMsg = {
    id: `msg-${Date.now()}-${Math.floor(Math.random()*100)}`,
    text,
    sender,
    timestamp
  };

  session.messages.push(newMsg);
  session.lastMessage = text;
  session.timestamp = timestamp;
  session.dateStr = new Date().toISOString();

  if (sender === "admin") {
    session.status = "admin_connected"; // Automatically connect with admin upon reply
  }

  // Clear typing status
  if (sender === "user") {
    session.isUserTyping = false;
  } else if (sender === "admin") {
    session.isAdminTyping = false;
  }

  // Broadcast update
  broadcastSessionUpdate(session);

  // If a new message is from user and session is waiting admin, notify admins with a sound alert websocket payload
  if (sender === "user" && session.status === "waiting_admin") {
    broadcastAdminNotification("Pesan Baru", `${session.userName}: ${text}`, session);
  }

  res.json(session);
});

// User clicks Contact Admin manually
app.post("/api/chats/:id/contact-admin", (req, res) => {
  const { id } = req.params;
  const session = chatSessions.find(s => s.id === id);
  if (!session) {
    return res.status(404).json({ error: "Chat session not found." });
  }

  session.status = "waiting_admin";
  const timestamp = formatAMPM(new Date());

  session.messages.push({
    id: `msg-sys-contact-${Date.now()}`,
    text: "User requested human admin takeover.",
    sender: "system",
    timestamp
  });

  session.messages.push({
    id: `msg-sys-alert-${Date.now()}`,
    text: "🔴 Sedang menghubungi admin... Mohon tunggu beberapa saat.",
    sender: "system",
    timestamp
  });

  session.lastMessage = "Menghubungi Admin...";
  session.timestamp = timestamp;
  session.dateStr = new Date().toISOString();

  // Log activity
  activityLogs.unshift({
    id: `act-contact-admin-${Date.now()}`,
    title: session.userName,
    description: `${session.userName} opened a support ticket (Waiting Admin)`,
    ago: "Just now",
    type: "handoff"
  });

  broadcastSessionUpdate(session);
  broadcastAdminNotification("Hubungi Admin", `${session.userName} sedang menghubungi admin...`, session);

  res.json(session);
});

// Update typing status
app.post("/api/chats/:id/typing", (req, res) => {
  const { id } = req.params;
  const { isTyping, sender } = req.body; // sender: 'user' | 'admin'
  const session = chatSessions.find(s => s.id === id);
  if (!session) {
    return res.status(404).json({ error: "Chat session not found." });
  }

  if (sender === "user") {
    session.isUserTyping = !!isTyping;
  } else if (sender === "admin") {
    session.isAdminTyping = !!isTyping;
  }

  broadcastToSession(id, {
    type: "typing",
    sessionId: id,
    sender,
    isTyping: !!isTyping
  });

  res.json({ success: true, isUserTyping: session.isUserTyping, isAdminTyping: session.isAdminTyping });
});

// Takeover Chat
app.post("/api/chats/:id/takeover", (req, res) => {
  const { id } = req.params;
  const session = chatSessions.find(s => s.id === id);
  if (!session) {
    return res.status(404).json({ error: "Chat session not found." });
  }

  session.status = "admin_connected";
  const timestamp = formatAMPM(new Date());

  session.messages.push({
    id: `msg-sys-takeover-${Date.now()}`,
    text: "🟢 Admin telah terhubung. Anda sekarang berbicara dengan admin.",
    sender: "system",
    timestamp
  });

  activityLogs.unshift({
    id: `act-handoff-${Date.now()}`,
    title: session.userName,
    description: `Admin takeover completed for ${session.userName}`,
    ago: "Just now",
    type: "handoff"
  });

  broadcastSessionUpdate(session);

  res.json(session);
});

// Release Chat
app.post("/api/chats/:id/release", (req, res) => {
  const { id } = req.params;
  const session = chatSessions.find(s => s.id === id);
  if (!session) {
    return res.status(404).json({ error: "Chat session not found." });
  }

  session.status = "ai_mode";
  const timestamp = formatAMPM(new Date());

  session.messages.push({
    id: `msg-sys-release-${Date.now()}`,
    text: "🟡 Admin meninggalkan percakapan. AI kembali aktif.",
    sender: "system",
    timestamp
  });

  activityLogs.unshift({
    id: `act-release-${Date.now()}`,
    title: session.userName,
    description: `Admin released conversation. Returned to AI mode.`,
    ago: "Just now",
    type: "handoff"
  });

  broadcastSessionUpdate(session);

  res.json(session);
});

// Resolve/Close Chat
app.post("/api/chats/:id/resolve", (req, res) => {
  const { id } = req.params;
  const session = chatSessions.find(s => s.id === id);
  if (!session) {
    return res.status(404).json({ error: "Chat session not found." });
  }

  session.status = "closed";
  const timestamp = formatAMPM(new Date());

  session.messages.push({
    id: `msg-sys-resolve-${Date.now()}`,
    text: "⚫ Percakapan ditutup oleh Admin.",
    sender: "system",
    timestamp
  });

  broadcastSessionUpdate(session);

  res.json(session);
});


// 5. SERVER-SIDE GEMINI API INTUITIVE CHAT PROXY / HANDOFF DECIDER
app.post("/api/chats/:id/ai-reply", async (req, res) => {
  const { id } = req.params;
  const session = chatSessions.find(s => s.id === id);
  if (!session) {
    return res.status(404).json({ error: "Chat session not found." });
  }

  // AI HARUS BERHENTI TOTAL SELAMA TAKE OVER ATAU BUKAN AI_MODE
  if (session.status !== "ai_mode") {
    return res.json({ session, blocked: true, reason: "AI replies are stopped when not in ai_mode" });
  }

  const userMessages = session.messages.filter(m => m.sender === "user");
  const lastUserMsg = userMessages[userMessages.length - 1];
  const lastText = lastUserMsg ? lastUserMsg.text : "";

  // 1. COMPLEXITY DETECTOR
  // Check if string requests advanced services or details that should hand off to admin instantly
  const triggerKeywords = ["laravel", "midtrans", "framework", "coding", "budget", "juta", "pembayaran", "gateway", "deadline", "besok", "react", "database", "api", "express", "nego", "hubungi admin", "hubungi_admin"];
  const matchesKeyword = triggerKeywords.some(keyword => lastText.toLowerCase().includes(keyword));

  if (matchesKeyword) {
    // Transition status to waiting_admin
    session.status = "waiting_admin";
    const timestamp = formatAMPM(new Date());

    const sysHandoff = {
      id: `msg-sys-ho-${Date.now()}`,
      text: `AI identified complex request (${session.requestType || "Custom Project"}). Handing off to Admin.`,
      sender: "system" as const,
      timestamp
    };
    
    const sysWaiting = {
      id: `msg-sys-wt-${Date.now()}`,
      text: "🔴 Sedang menghubungi admin... Mohon tunggu beberapa saat.",
      sender: "system" as const,
      timestamp
    };

    session.messages.push(sysHandoff);
    session.messages.push(sysWaiting);
    session.lastMessage = "Handing off to Admin...";
    session.timestamp = timestamp;

    activityLogs.unshift({
      id: `act-handoff-req-${Date.now()}`,
      title: session.userName,
      description: `AI flagged task as complex. Admin action requested.`,
      ago: "Just now",
      type: "handoff"
    });

    return res.json({ session, flagHandoff: true });
  }

  // 2. FETCH GEMINI OR GENERATE INTELLIGENT AI FALLBACK ANSWER
  const aiClient = getGeminiClient();
  let responseText = "";

  if (aiClient) {
    try {
      // Build brief context from previous thread
      const contextPrompt = `You are Sikobae AI, an academic expert chatbot representing "JokiTugas Sikobae", an premium academic assistance platform.
We provide high-quality tutoring, help, and custom writing/coding services for university students (e.g., Essay/Makalah, Presentation Slides, Code debugging).
Respond professionally, in friendly Indonesian, and keep the answer short and structured.
User Name: ${session.userName}.
Current message: "${lastText}".
Briefly answer their question and encourage them to connect with admin if they need to order.`;

      const geminiResponse = await aiClient.models.generateContent({
        model: "gemini-3.5-flash",
        contents: contextPrompt,
        config: {
          temperature: 0.7,
          maxOutputTokens: 250,
        }
      });

      responseText = geminiResponse.text || "Halo! Tim kami siap membantu Anda menyelesaikan berbagai tugas akademik. Hubungi admin untuk detail pemesanan ya! 😊";
    } catch (err: any) {
      const errMessage = err?.message || String(err);
      if (errMessage.includes("429") || errMessage.includes("quota") || errMessage.includes("limit") || errMessage.includes("RESOURCE_EXHAUSTED")) {
        console.warn("[Sikobae AI] Gemini free tier rate limit reached. Dynamically falling back to offline mode client responder.");
      } else {
        console.warn("[Sikobae AI] Gemini API connection returned a non-critical warning, using fallback mode:", errMessage);
      }

      // Intelligent fallback mock parser
      const lower = lastText.toLowerCase();
      if (lower.includes("harga") || lower.includes("berapa") || lower.includes("biaya")) {
        responseText = `Halo ${session.userName}! Harga layanan JokiTugas Sikobae sangat terjangkau untuk kantong mahasiswa:
- 📝 Makalah & Review Jurnal: Mulai Rp 50.000 - Rp 150.000
- 💻 Website / Coding Project: Mulai Rp 200.000
- 📊 Presentasi Slide (Canva Premium / PPT): Mulai Rp 40.000
- 🎨 Poster / Desain Logo: Mulai Rp 35.000
Bisa dinegosiasikan sesuai tingkat kerumitan. Mau tim kami bantu hitungkan? 😊`;
      } else if (lower.includes("aman") || lower.includes("rahasia") || lower.includes("bocor")) {
        responseText = "Keamanan dan kerahasiaan Anda di JokiTugas Sikobae dijamin 100% aman! Data pribadi mahasiwa, email, universitas, maupun detail tugas tidak akan pernah dipublikasikan ke publik atau pihak ketiga. Kami menjunjung tinggi etika privasi klien. 🔒";
      } else if (lower.includes("revisi") || lower.includes("garansi")) {
        responseText = "Tentu saja! Kami memberikan garansi revisi gratis secara gratis jika hasil tugas yang kami selesaikan belum sepenuhnya sesuai dengan file instruksi awal Anda. Kami berkomitmen menjaga kepuasan Anda. 🤝";
      } else {
        responseText = `Halo ${session.userName}! Ada tugas kuliah yang sulit hari ini? Tim profesional kami siap membantu pembuatan Makalah, Essay, Coding Python/Java/PHP, pembuatan slide Presentasi Premium, hingga desain UI/UX. 😊`;
      }
    }
  } else {
    // Intelligent fallback mock parser
    const lower = lastText.toLowerCase();
    if (lower.includes("harga") || lower.includes("berapa") || lower.includes("biaya")) {
      responseText = `Halo ${session.userName}! Harga layanan JokiTugas Sikobae sangat terjangkau untuk kantong mahasiswa:
- 📝 Makalah & Review Jurnal: Mulai Rp 50.000 - Rp 150.000
- 💻 Website / Coding Project: Mulai Rp 200.000
- 📊 Presentasi Slide (Canva Premium / PPT): Mulai Rp 40.000
- 🎨 Poster / Desain Logo: Mulai Rp 35.000
Bisa dinegosiasikan sesuai tingkat kerumitan. Mau tim kami bantu hitungkan? 😊`;
    } else if (lower.includes("aman") || lower.includes("rahasia") || lower.includes("bocor")) {
      responseText = "Keamanan dan kerahasiaan Anda di JokiTugas Sikobae dijamin 100% aman! Data pribadi mahasiwa, email, universitas, maupun detail tugas tidak akan pernah dipublikasikan ke publik atau pihak ketiga. Kami menjunjung tinggi etika privasi klien. 🔒";
    } else if (lower.includes("revisi") || lower.includes("garansi")) {
      responseText = "Tentu saja! Kami memberikan garansi revisi gratis secara gratis jika hasil tugas yang kami selesaikan belum sepenuhnya sesuai dengan file instruksi awal Anda. Kami berkomitmen menjaga kepuasan Anda. 🤝";
    } else {
      responseText = `Halo ${session.userName}! Ada tugas kuliah yang sulit hari ini? Tim profesional kami siap membantu pembuatan Makalah, Essay, Coding Python/Java/PHP, pembuatan slide Presentasi Premium, hingga desain UI/UX. 😊`;
    }
  }

  // Re-verify that the session status has not changed to manual mode during the async generation
  if (session.status !== "ai_mode") {
    return res.json({ session, blocked: true, reason: "AI replies are stopped because session status changed during generation" });
  }

  const timestamp = formatAMPM(new Date());
  const aiMsg = {
    id: `msg-ai-${Date.now()}`,
    text: responseText,
    sender: "ai" as const,
    timestamp
  };

  session.messages.push(aiMsg);
  session.lastMessage = responseText;
  session.timestamp = timestamp;

  // Broadcast update since we added a new message so the admin listens live
  broadcastSessionUpdate(session);

  res.json({ session, flagHandoff: false });
});

// Vite & Static file handler
async function startServer() {
  try {
    if (process.env.NODE_ENV !== "production") {
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: "spa",
      });
      app.use(vite.middlewares);
      console.log("[SERVER] Vite dev server middleware mounted successfully.");
    } else {
      const distPath = path.join(process.cwd(), "dist");
      // Serve compiled bundles and static assets with efficient cache-control patterns
      app.use(express.static(distPath, {
        maxAge: "1d",
        etag: true,
        setHeaders: (res, filePath) => {
          if (filePath.endsWith(".html")) {
            res.setHeader("Cache-Control", "no-cache");
          } else {
            res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
          }
        }
      }));
      app.get("*", (req, res) => {
        res.sendFile(path.join(distPath, "index.html"));
      });
      console.log("[SERVER] Production static files path set with smart caching headers.");
    }
  } catch (err) {
    console.error("[SERVER] Error during Vite server initialization:", err);
  }

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`[FULL-STACK] JokiTugas Sikobae running on http://localhost:${PORT}`);
  });
}

startServer();
