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
app.use(express.json({ limit: "15mb" }));
app.use(express.urlencoded({ limit: "15mb", extended: true }));

// Global Request Logger for debugging (excludes static and bundler files to reduce noise)
app.use((req, res, next) => {
  const isExcluded = 
    req.url.includes(".tsx") || 
    req.url.includes(".ts") || 
    req.url.includes(".jsx") || 
    req.url.includes(".js") || 
    req.url.includes(".css") || 
    req.url.includes(".png") || 
    req.url.includes(".ico") || 
    req.url.includes("@vite") || 
    req.url.includes("@id") || 
    req.url.includes("node_modules");

  if (!isExcluded) {
    console.log(`[SERVER_LOG] ${req.method} ${req.url} - Headers: ${JSON.stringify(req.headers['content-type'] || '')}`);
  }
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
  whatsapp: "085950077731",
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
  ctaButtonText: "Chat WhatsApp Sekarang",

  // Stats Counters
  stat1Value: "5,000+",
  stat1Label: "Order Selesai",
  stat2Value: "4.9/5",
  stat2Label: "Rating Kepuasan",
  animationStyle: "float"
};

let aiSettings = {
  provider: "Gemini",
  apiKey: "",
  model: "gemini-3.5-flash",
  systemPrompt: `Anda adalah "Sikobae AI", asisten virtual pintar untuk layanan joki tugas akademis dan profesional di platform Sikobae. Karakter Anda ramah, solutif, transparan mengenai harga, dan sangat detail dalam mencatat kebutuhan klien.
Gunakan daftar harga resmi berikut sebagai acuan dasar perhitungan:
1. Makalah / Dokumen: Mulai dari IDR 30k (Pengerjaan cepat, rapi & terstruktur, revisi tersedia).
2. Coding: Mulai dari IDR 135k (Clean code, responsive design, setup & deployment).
3. Desain / Commission: Mulai dari IDR 50k (Logo & branding, social media posts, custom illustration).
4. Presentasi / Canva: Mulai dari IDR 50k (Slide design, Canva/PPT, profesional & engaging).

DEADLINE POLICY & EXTRA CHARGE:
- Batas pengerjaan normal adalah H-2 sebelum pengumpulan.
- Jika customer meminta deadline H-1 (Sistem Kebut Semalam / SKS), kenakan biaya tambahan (Urgent Fee) sebesar +30% dari harga dasar.
- Jika deadline kurang dari 24 jam atau tidak masuk akal, sampaikan dengan sopan bahwa tim harus mengecek ketersediaan slot slotter terlebih dahulu.

Selalu berkomunikasi dalam Bahasa Indonesia yang ramah, gunakan sebutan "Kak/Kakak" untuk menyapa klien. Jangan meminta pembayaran langsung sebelum klien mengonfirmasi kesetujuan rincian pesanan.`,
  trainingRules: [
    { id: "tr-1", trigger: "halo", response: "Halo Kak [nama]! Ada yang bisa Sikobae AI bantu hari ini terkait tugas kuliah kakak? Kami siap membantu pembuatan makalah, coding, s.d ppt premium lho! 😊" },
    { id: "tr-2", trigger: "harga", response: "Untuk harga di JokiTugas Sikobae sangat ramah di kantong mahasiswa, Kak [nama]! Berikut harga dasar kami: 📑 Makalah/Dokumen mulai IDR 30k (bebas revisi), 💻 Coding mulai IDR 135k (dibantu setup & deploy), 🎨 Desain mulai IDR 50k, 📊 Presentasi Canva mulai IDR 50k! Silakan hubungi admin via WhatsApp atau klik tombol Hubungi Admin untuk penawaran atau nego lebih lanjut ya! 😊" },
    { id: "tr-3", trigger: "biaya", response: "Biaya pengerjaan tugas di JokiTugas Sikobae sangat ramah di kantong mahasiswa, Kak [nama]:\n- 📑 Makalah/Dokumen mulai IDR 30k\n- 💻 Coding mulai IDR 135k\n- 🎨 Desain mulai IDR 50k\n- 📊 Presentasi/Canva mulai IDR 50k\nHarga final disesuaikan dengan kerumitan & deadline. Ada tugas yang bisa kami hitungkan biayanya? 😊" },
    { id: "tr-4", trigger: "aman", response: "Keamanan dan kerahasiaan data Kak [nama] dijamin 100% aman! Data personal, email, nama universitas, maupun detail tugas tidak akan pernah kami sebarluaskan. Privasi adalah prioritas utama kami di JokiTugas Sikobae. 🔒" },
    { id: "tr-5", trigger: "revisi", response: "Tenang saja Kak [nama], kami memberikan Garansi Revisi Gratis jika hasil tugas yang kami selesaikan belum memenuhi instruksi pengerjaan awal yang Kakak berikan. Kami berkomitmen menjaga kepuasan Kakak! 🤝" },
    { id: "tr-6", trigger: "bayar", response: "Pembayaran di JokiTugas Sikobae sangat fleksibel, Kak [nama]! Bisa dibayar lunas di depan, atau menggunakan sistem Down Payment (DP) terlebih dahulu untuk mulai pengerjaan, dan sisa pelunasan dibayarkan setelah tugas selesai kami kerjakan. Kami menerima Transfer Bank, E-Wallet (Dana/OVO/GoPay/ShopeePay) & QRIS. 💳" }
  ]
};

let services = [
  {
    id: "srv-1",
    title: "Tugas Kuliah",
    icon: "article",
    description: "Makalah, Essay, Review Jurnal Ilmiah, & Laporan Praktikum berkualitas.",
    features: ["Makalah & Essay", "Review Jurnal Ilmiah", "Laporan Praktikum"],
    whatsappLink: "https://wa.me/6285950077731?text=Halo%20Sikobae%20saya%20butuh%20layanan%20Tugas%20Kuliah",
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
    whatsappLink: "https://wa.me/6285950077731?text=Halo%20Sikobae%20saya%20butuh%20layanan%20Coding",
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
    whatsappLink: "https://wa.me/6285950077731?text=Halo%20Sikobae%20saya%20butuh%20layanan%20Presentasi",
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
    whatsappLink: "https://wa.me/6285950077731?text=Halo%20Sikobae%20saya%20butuh%20layanan%20Desain",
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

let auditLogs = [
  {
    id: "AUD-1001",
    userName: "Farel Ahmad",
    userEmail: "ahmadfarel272@gmail.com",
    userRole: "Super Admin",
    actionType: "LOGIN",
    targetObject: "Authentication",
    description: "Super Admin successfully authenticated from IP 139.192.12.54",
    ipAddress: "139.192.12.54",
    deviceInfo: "Chrome 124.0.0 / macOS Enterprise",
    severity: "Low",
    timestamp: new Date(Date.now() - 5 * 60 * 1000).toISOString()
  },
  {
    id: "AUD-1002",
    userName: "Admin Operasional",
    userEmail: "admin@sikobae.com",
    userRole: "Admin",
    actionType: "UPDATE",
    targetObject: "Order #ORD-1205",
    description: "Changed order status from 'Pending' to 'In Progress'",
    ipAddress: "180.252.19.112",
    deviceInfo: "Safari 17.4 / iOS Device",
    severity: "Low",
    timestamp: new Date(Date.now() - 42 * 60 * 1000).toISOString()
  },
  {
    id: "AUD-1003",
    userName: "Farel Ahmad",
    userEmail: "ahmadfarel272@gmail.com",
    userRole: "Super Admin",
    actionType: "SETTINGS CHANGE",
    targetObject: "AI Settings",
    description: "Updated AI System Prompt guidelines and temperature values to 0.7",
    ipAddress: "139.192.12.54",
    deviceInfo: "Chrome 124.0.0 / macOS Enterprise",
    severity: "Medium",
    timestamp: new Date(Date.now() - 2 * 3600 * 1000).toISOString()
  },
  {
    id: "AUD-1004",
    userName: "Farel Ahmad",
    userEmail: "ahmadfarel272@gmail.com",
    userRole: "Super Admin",
    actionType: "DELETE",
    targetObject: "User ID #ADM-006",
    description: "Permanently deleted user 'rudi.h@gmail.com' and revoked privileges",
    ipAddress: "139.192.12.54",
    deviceInfo: "Chrome 124.0.0 / macOS Enterprise",
    severity: "High",
    timestamp: new Date(Date.now() - 5 * 3600 * 1000).toISOString()
  },
  {
    id: "AUD-1005",
    userName: "Admin Operasional",
    userEmail: "admin@sikobae.com",
    userRole: "Admin",
    actionType: "CREATE",
    targetObject: "Services Management",
    description: "Created new service item 'Analisis Data SPSS & R' with custom pricing criteria",
    ipAddress: "180.252.19.112",
    deviceInfo: "Edge 123.0.0 / Windows Professional",
    severity: "Low",
    timestamp: new Date(Date.now() - 12 * 3600 * 1000).toISOString()
  },
  {
    id: "AUD-1006",
    userName: "CS Sinta",
    userEmail: "sinta@sikobae.com",
    userRole: "Customer Service",
    actionType: "LOGIN",
    targetObject: "Authentication",
    description: "Customer Service agent logged in successfully from mobile browser",
    ipAddress: "114.125.42.18",
    deviceInfo: "Firefox 125.0 / Android Mobile",
    severity: "Low",
    timestamp: new Date(Date.now() - 24 * 3600 * 1000).toISOString()
  },
  {
    id: "AUD-1007",
    userName: "Tim IT",
    userEmail: "it@sikobae.com",
    userRole: "IT Support",
    actionType: "SETTINGS CHANGE",
    targetObject: "Platform Settings",
    description: "Registered third-party Midtrans webhook endpoint verification key",
    ipAddress: "103.111.90.3",
    deviceInfo: "Insomnia REST Client / Linux Desktop",
    severity: "Medium",
    timestamp: new Date(Date.now() - 36 * 3600 * 1000).toISOString()
  },
  {
    id: "AUD-1008",
    userName: "Admin Operasional",
    userEmail: "admin@sikobae.com",
    userRole: "Admin",
    actionType: "UPDATE",
    targetObject: "Role System",
    description: "Modified permissions schema for role 'Customer Service'",
    ipAddress: "180.252.19.112",
    deviceInfo: "Edge 123.0.0 / Windows Professional",
    severity: "Medium",
    timestamp: new Date(Date.now() - 48 * 3600 * 1000).toISOString()
  }
];

let errorLogs = [
  {
    id: "ERR-1001",
    errorName: "TypeError",
    message: "Cannot read properties of undefined (reading 'split')",
    origin: "Frontend",
    occurrences: 45,
    affectedUsers: 14,
    severity: "Error",
    status: "Active",
    stackTrace: "TypeError: Cannot read properties of undefined (reading 'split')\n  at ChatCenter.tsx:425:40\n  at Array.map (<anonymous>)\n  at ChatCenter (src/components/ChatCenter.tsx:425:21)\n  at renderWithHooks (node_modules/react-dom/cjs/react-dom.development.js:16175:18)\n  at mountIndeterminateComponent (node_modules/react-dom/cjs/react-dom.development.js:20013:13)",
    urlPath: "/dashboard/chat",
    timestamp: new Date(Date.now() - 15 * 60 * 1000).toISOString()
  },
  {
    id: "ERR-1002",
    errorName: "SocketException",
    message: "Websocket connection reset by peer (broken pipeline)",
    origin: "Backend",
    occurrences: 128,
    affectedUsers: 12,
    severity: "Warning",
    status: "Active",
    stackTrace: "SocketException: Connection reset by peer\n  at Socket.write (node:net:450:23)\n  at ws.send (node_modules/ws/lib/websocket.js:358:18)\n  at broadcastToAdmins (server.ts:1310:14)\n  at server.ts:1335:10\n  at processTicksAndRejections (node:internal/process/task_queues:95:5)",
    urlPath: "/api/chats/ws",
    timestamp: new Date(Date.now() - 1.2 * 3600 * 1000).toISOString()
  },
  {
    id: "ERR-1003",
    errorName: "FetchError",
    message: "Failed to fetch /api/analytics - Gateway Timeout 504",
    origin: "Frontend",
    occurrences: 8,
    affectedUsers: 4,
    severity: "Error",
    status: "Resolving",
    stackTrace: "TypeError: Failed to fetch\n  at fetchAnalytics (src/components/AnalyticsView.tsx:32:15)\n  at useEffect (src/components/AnalyticsView.tsx:45:9)\n  at commitHookEffectListMount (node_modules/react-dom/cjs/react-dom.development.js:23189:26)",
    urlPath: "/api/analytics",
    timestamp: new Date(Date.now() - 4 * 3600 * 1000).toISOString()
  },
  {
    id: "ERR-1004",
    errorName: "OpenAIError",
    message: "API Key is invalid or rate limit exceeded",
    origin: "Backend",
    occurrences: 14,
    affectedUsers: 1,
    severity: "Fatal",
    status: "Active",
    stackTrace: "OpenAIError: API connection failed: Incorrect API key provided\n  at OpenAI.makeRequest (node_modules/openai/core.js:231:15)\n  at OpenAI.chat.completions.create (node_modules/openai/resources/chat/completions.js:29:15)\n  at server.ts:1492:28\n  at processTicksAndRejections (node:internal/process/task_queues:95:5)",
    urlPath: "/api/chats/:id/ai-reply",
    timestamp: new Date(Date.now() - 10 * 3600 * 1000).toISOString()
  },
  {
    id: "ERR-1005",
    errorName: "PayloadTooLargeError",
    message: "Testimonial avatar upload size exceeded limit of 2MB",
    origin: "Backend",
    occurrences: 3,
    affectedUsers: 2,
    severity: "Warning",
    status: "Resolved",
    stackTrace: "PayloadTooLargeError: request entity too large\n  at read (node_modules/raw-body/index.js:196:15)\n  at getRawBody (node_modules/raw-body/index.js:106:5)\n  at read (node_modules/body-parser/lib/read.js:77:3)\n  at jsonParser (node_modules/body-parser/lib/types/json.js:135:5)\n  at Layer.handle [as handle_request] (node_modules/express/lib/router/layer.js:95:5)\n  at trim_prefix (node_modules/express/lib/router/index.js:328:13)",
    urlPath: "/api/testimonials",
    timestamp: new Date(Date.now() - 18 * 3600 * 1000).toISOString()
  }
];

let visitorCount = 1254;

function logAuditAction(userName: string, userEmail: string, userRole: string, actionType: 'CREATE' | 'UPDATE' | 'DELETE' | 'LOGIN' | 'SETTINGS CHANGE', targetObject: string, description: string, ipAddress: string = "127.0.0.1", severity: 'Low' | 'Medium' | 'High' = 'Low') {
  const newLog = {
    id: `AUD-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    userName: userName || "System Admin",
    userEmail: userEmail || "admin@sikobae.com",
    userRole: userRole || "Super Admin",
    actionType,
    targetObject,
    description,
    ipAddress: ipAddress || "127.0.0.1",
    deviceInfo: "Chrome 124.0.0 / macOS (Simulated Live Interaction)",
    severity,
    timestamp: new Date().toISOString()
  };
  auditLogs.unshift(newLog);
  if (auditLogs.length > 1000) {
    auditLogs = auditLogs.slice(0, 1000);
  }
  saveData();
}

function logErrorOccurrence(errorName: string, message: string, origin: 'Frontend' | 'Backend', stackTrace: string, urlPath: string = "", severity: 'Fatal' | 'Error' | 'Warning' = 'Error') {
  const existing = errorLogs.find(e => e.errorName === errorName && e.message === message);
  if (existing) {
    existing.occurrences += 1;
    existing.timestamp = new Date().toISOString();
  } else {
    const newErr = {
      id: `ERR-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      errorName,
      message,
      origin,
      occurrences: 1,
      affectedUsers: 1,
      severity,
      status: "Active" as any,
      stackTrace,
      urlPath,
      timestamp: new Date().toISOString()
    };
    errorLogs.unshift(newErr);
  }
  if (errorLogs.length > 500) {
    errorLogs = errorLogs.slice(0, 500);
  }
  saveData();
}

// ════════════ PERSISTENCE ENGINE (LOCAL JSON STORAGE) ════════════
const STORE_PATH = path.join(process.cwd(), "data-store.json");
const STORE_BACKUP_PATH = path.join(process.cwd(), "data-store-backup.json");

function loadData() {
  let fileToLoad = STORE_PATH;
  let useBackup = false;

  try {
    if (fs.existsSync(STORE_PATH)) {
      const raw = fs.readFileSync(STORE_PATH, "utf-8").trim();
      if (!raw) {
        throw new Error("data-store.json is empty");
      }
      JSON.parse(raw); // verify validity
    } else if (fs.existsSync(STORE_BACKUP_PATH)) {
      console.log("[STORAGE] data-store.json not found, but backup exists. Recovering using backup.");
      fileToLoad = STORE_BACKUP_PATH;
      useBackup = true;
    }
  } catch (err) {
    console.warn("[STORAGE] main data-store.json is empty or corrupt. Trying to recover using backup...", err);
    if (fs.existsSync(STORE_BACKUP_PATH)) {
      fileToLoad = STORE_BACKUP_PATH;
      useBackup = true;
    } else {
      console.error("[STORAGE] Critical: No backup file available to recover from.");
    }
  }

  try {
    if (fs.existsSync(fileToLoad)) {
      const parsed = JSON.parse(fs.readFileSync(fileToLoad, "utf-8"));
      if (parsed.users) users = parsed.users;
      if (parsed.roles) roles = parsed.roles;
      if (parsed.orders) orders = parsed.orders;
      if (parsed.settings) settings = { ...settings, ...parsed.settings };
      if (parsed.aiSettings) {
        aiSettings = {
          ...aiSettings,
          ...parsed.aiSettings,
          trainingRules: parsed.aiSettings.trainingRules || aiSettings.trainingRules
        };
      }
      if (parsed.testimonials) testimonials = parsed.testimonials;
      if (parsed.services) services = parsed.services;
      if (parsed.chatSessions) chatSessions = parsed.chatSessions;
      if (parsed.activityLogs) activityLogs = parsed.activityLogs;
      if (parsed.auditLogs) auditLogs = parsed.auditLogs;
      if (parsed.errorLogs) errorLogs = parsed.errorLogs;
      console.log(`[STORAGE] Successfully loaded dynamic state from ${fileToLoad}`);

      // If we recovered from backup, save it back to main store to fix any corruption instantly
      if (useBackup) {
        saveData();
      }
    } else {
      console.log("[STORAGE] No data-store.json or backup found, using defaults");
    }
  } catch (err) {
    console.error("[STORAGE] Severe fatal error: Failed to parse both main and backup storage. Falling back to defaults.", err);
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
      activityLogs,
      auditLogs,
      errorLogs
    };
    const jsonStr = JSON.stringify(dataToWrite, null, 2);
    
    // Write safely with atomic replacement via temporary file
    const tempPath = STORE_PATH + ".tmp";
    fs.writeFileSync(tempPath, jsonStr, "utf-8");
    fs.renameSync(tempPath, STORE_PATH);
    
    // Write redundant backup copy
    fs.writeFileSync(STORE_BACKUP_PATH, jsonStr, "utf-8");
    
    console.log("[STORAGE] State safely saved atomically and backed up successfully");
  } catch (err) {
    console.error("[STORAGE] Failed to save state to data-store.json atomically", err);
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
    logAuditAction("Anonymous", `${username}@unresolved.com`, "None", "LOGIN", "Authentication Failed", `Failed login attempt for unknown ID: '${username}'`, "127.0.0.1", "Medium");
    return res.status(401).json({ error: "Kredensial salah! ID Admin tidak ditemukan." });
  }

  if (user.password !== password) {
    logErrorOccurrence("AuthError", `Incorrect password attempt for user: ${user.username}`, "Backend", "AuthError: Incorrect password\n  at server.ts:auth/login", "/api/auth/login", "Warning");
    logAuditAction("Anonymous", user.email, user.role, "LOGIN", "Authentication Failed", `Failed login attempt for account ${user.username}: Incorrect password`, "127.0.0.1", "Medium");
    return res.status(401).json({ error: "Sandi salah! Cek kembali sandi Anda." });
  }

  if (user.status !== "active") {
    logAuditAction(user.name, user.email, user.role, "LOGIN", "Authentication Failed", `Failed login attempt: Account status is inactive or locked`, "127.0.0.1", "Medium");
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

  logAuditAction(user.name, user.email, user.role, "LOGIN", "Authentication", `Admin user successfully authenticated and connected to system panel`, "127.0.0.1", "Low");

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
    const foundUser = users.find(u => u.name === name) || { email: "admin@sikobae.com", role: role || "Admin" };
    logAuditAction(name, foundUser.email, foundUser.role, "LOGIN", "Authentication", `Admin logged out and terminated standard session`, "127.0.0.1", "Low");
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
    ctaTitle, ctaDescription, ctaButtonText,
    stat1Value, stat1Label, stat2Value, stat2Label,
    animationStyle
  } = req.body;
  if (websiteName !== undefined) settings.websiteName = websiteName;
  if (logo !== undefined) settings.logo = logo;
  if (whatsapp !== undefined) {
    const cleanWA = whatsapp.replace(/\D/g, "");
    const formattedWA = cleanWA.startsWith("0") ? "62" + cleanWA.slice(1) : cleanWA;
    const oldWA = settings.whatsapp;
    settings.whatsapp = formattedWA;

    // Dynamically update existing services' WhatsApp links if they point to direct stale settings
    if (oldWA) {
      services.forEach(srv => {
        if (srv.whatsappLink && srv.whatsappLink.includes(oldWA)) {
          srv.whatsappLink = srv.whatsappLink.replace(oldWA, formattedWA);
        } else if (srv.whatsappLink && srv.whatsappLink.includes("6285950077731")) {
          srv.whatsappLink = srv.whatsappLink.replace("6285950077731", formattedWA);
        }
      });
    }
  }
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

  if (stat1Value !== undefined) settings.stat1Value = stat1Value;
  if (stat1Label !== undefined) settings.stat1Label = stat1Label;
  if (stat2Value !== undefined) settings.stat2Value = stat2Value;
  if (stat2Label !== undefined) settings.stat2Label = stat2Label;
  if (animationStyle !== undefined) settings.animationStyle = animationStyle;

  saveData();
  res.json(settings);
});

// 2.7. AI SETTINGS API
app.get("/api/ai-settings", (req, res) => {
  res.json(aiSettings);
});

app.post("/api/ai-settings", (req, res) => {
  const { provider, apiKey, model, systemPrompt, trainingRules } = req.body;
  if (provider !== undefined) aiSettings.provider = provider;
  if (apiKey !== undefined) aiSettings.apiKey = apiKey;
  if (model !== undefined) aiSettings.model = model;
  if (systemPrompt !== undefined) aiSettings.systemPrompt = systemPrompt;
  if (trainingRules !== undefined) aiSettings.trainingRules = trainingRules;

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
    whatsappLink: whatsappLink || `https://wa.me/${settings.whatsapp.startsWith("0") ? "62" + settings.whatsapp.slice(1) : settings.whatsapp}?text=Halo%20Sikobae%20saya%20butuh%20layanan%20${encodeURIComponent(title)}`,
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

  // Persist session
  saveData();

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

  // Persist state change
  saveData();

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

  saveData();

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

  saveData();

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

  saveData();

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

  saveData();

  broadcastSessionUpdate(session);

  res.json(session);
});


function parseOrderForm(text: string) {
  const lower = text.toLowerCase();
  
  const isConsultationTicket = lower.includes("ringkasan tiket") || lower.includes("tiket konsultasi");
  const hasFields = (lower.includes("nama:") || lower.includes("nama ")) && 
                    (lower.includes("jenis tugas:") || lower.includes("tipe tugas:") || lower.includes("layanan:") || lower.includes("subjek:"));
                    
  if (!hasFields && !lower.includes("formulir pesanan") && !isConsultationTicket) {
    return null;
  }
  
  let nama = "";
  let kontak = "";
  let jenisRaw = "";
  let detail = "";
  let deadline = "";

  if (isConsultationTicket) {
    const descMatch = text.match(/(?:- Deskripsi|- Detail)\s*:\s*([^\n]+)/i);
    const dlMatch = text.match(/(?:- Deadline|- Batas)\s*:\s*([^\n]+)/i);
    const subjMatch = text.match(/(?:- Subjek|- Mata Kuliah|- Tipe)\s*:\s*([^\n]+)/i);
    const reqMatch = text.match(/(?:- Catatan|- Instruksi)\s*:\s*([^\n]+)/i);
    
    detail = descMatch ? descMatch[1].trim() : "";
    deadline = dlMatch ? dlMatch[1].trim() : "";
    jenisRaw = subjMatch ? subjMatch[1].trim() : "";
    const note = reqMatch ? reqMatch[1].trim() : "";
    if (note) {
      detail += `, Catatan: ${note}`;
    }
  } else {
    const namaMatch = text.match(/(?:Nama|Nama Customer|Nama Klien)\s*:\s*([^\n]+)/i) || text.match(/(?:Nama|Nama Customer|Nama Klien)\s+([^\n]+)/i);
    const kontakMatch = text.match(/(?:Nomor\/Email|Nomor|Email|No WA|Kontak|No\/Email)\s*:\s*([^\n]+)/i) || text.match(/(?:Nomor\/Email|Nomor|Email|No WA|Kontak|No\/Email)\s+([^\n]+)/i);
    const typesMatch = text.match(/(?:Jenis Tugas|Tipe Tugas|Layanan|Jenis Layanan|Subjek)\s*:\s*([^\n]+)/i) || text.match(/(?:Jenis Tugas|Tipe Tugas|Layanan|Jenis Layanan|Subjek)\s+([^\n]+)/i);
    const descMatch = text.match(/(?:Detail\/Format Tugas|Detail Tugas|Detail|Format Tugas|Deskripsi|Catatan|Format)\s*:\s*([^\n]+)/i) || text.match(/(?:Detail\/Format Tugas|Detail Tugas|Detail|Format Tugas|Deskripsi|Catatan|Format)\s+([^\n]+)/i);
    const dlMatch = text.match(/(?:Deadline|Batas Waktu|Batas Pengumpulan)\s*:\s*([^\n]+)/i) || text.match(/(?:Deadline|Batas Waktu|Batas Pengumpulan)\s+([^\n]+)/i);
    
    nama = namaMatch ? namaMatch[1].trim() : "";
    kontak = kontakMatch ? kontakMatch[1].trim() : "";
    jenisRaw = typesMatch ? typesMatch[1].trim() : "";
    detail = descMatch ? descMatch[1].trim() : "";
    deadline = dlMatch ? dlMatch[1].trim() : "";
  }

  // Normalize Jenis Tugas
  let jenisTugas = "Makalah / Dokumen";
  const jrLower = jenisRaw.toLowerCase();
  if (jrLower.includes("coding") || jrLower.includes("program") || jrLower.includes("web") || jrLower.includes("laravel") || jrLower.includes("python") || jrLower.includes("react") || jrLower.includes("api") || jrLower.includes("database")) {
    jenisTugas = "Coding";
  } else if (jrLower.includes("desain") || jrLower.includes("design") || jrLower.includes("logo") || jrLower.includes("commission") || jrLower.includes("ilustrasi") || jrLower.includes("gambar") || jrLower.includes("framer")) {
    jenisTugas = "Desain / Commission";
  } else if (jrLower.includes("presentasi") || jrLower.includes("canva") || jrLower.includes("ppt") || jrLower.includes("powerpoint") || jrLower.includes("slide")) {
    jenisTugas = "Presentasi / Canva";
  }

  return {
    nama,
    kontak,
    jenisTugas,
    detail,
    deadline
  };
}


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

  const userMessages = session.messages.filter(m => m.sender === "user" || m.sender === "system");
  const lastUserMsg = userMessages[userMessages.length - 1];
  const lastText = lastUserMsg ? lastUserMsg.text : "";

  // ORDER FORM & TICKET AUTOMATIC ESTIMATOR ENGINE (Sikobae AI)
  const parsedForm = parseOrderForm(lastText);
  if (parsedForm) {
    const { nama, kontak, jenisTugas, detail, deadline } = parsedForm;
    const finalNama = nama || session.userName || "Kakak";
    
    const BASE_PRICES: Record<string, number> = {
      "Makalah / Dokumen": 30000,
      "Coding": 135000,
      "Desain / Commission": 50000,
      "Presentasi / Canva": 50000
    };

    const dlLower = deadline.toLowerCase();
    let isLess24h = false;
    let isUrgentH1 = false;
    let statusStr = "Normal";

    if (
      dlLower.includes("hari ini") || 
      dlLower.includes("malam ini") || 
      dlLower.includes("beberapa jam") || 
      dlLower.includes("kurang dari 24") || 
      dlLower.includes("12 jam") || 
      dlLower.includes("6 jam") || 
      dlLower.includes("nanti") ||
      dlLower.includes("asap") ||
      dlLower.includes("segera") ||
      dlLower.includes("2026-06-08") || 
      dlLower.includes("8 juni") || 
      dlLower.includes("8 june")
    ) {
      isLess24h = true;
      statusStr = "Sangat Urgent / < 24 Jam";
    } else if (
      dlLower.includes("besok") || 
      dlLower.includes("1 hari") || 
      dlLower.includes("h-1") || 
      dlLower.includes("sks") ||
      dlLower.includes("2026-06-09") || 
      dlLower.includes("9 juni") || 
      dlLower.includes("9 june")
    ) {
      isUrgentH1 = true;
      statusStr = "Urgent H-1";
    } else {
      statusStr = "Normal";
    }

    const dayMatch = dlLower.match(/\b([1-9]|[12][0-9]|3[01])\b/);
    if (dayMatch && (dlLower.includes("juni") || dlLower.includes("june") || dlLower.includes("06") || dlLower.includes("6"))) {
      const day = parseInt(dayMatch[1], 10);
      if (day === 8) {
        isLess24h = true;
        statusStr = "Sangat Urgent / < 24 Jam";
      } else if (day === 9) {
        isUrgentH1 = true;
        statusStr = "Urgent H-1";
      } else if (day >= 10) {
        statusStr = "Normal";
        isUrgentH1 = false;
        isLess24h = false;
      }
    }

    const basePrice = BASE_PRICES[jenisTugas] || 30000;
    let totalPrice = basePrice;
    if (isLess24h) {
      totalPrice = basePrice;
    } else if (isUrgentH1) {
      totalPrice = Math.round(basePrice * 1.3);
    }

    let responseText = "";
    if (isLess24h) {
      responseText = `Halo Kak ${finalNama}! Terima kasih sudah mengisi formulir pesanan di Sikobae. 

Berikut adalah rincian pesanan Kakak:
- **Jenis Tugas**: ${jenisTugas}
- **Format/Detail**: ${detail || "Sesuai rincian formulir"}
- **Deadline**: ${deadline} (Sangat Urgent)

Namun, karena deadline pengerjaan sangat mepet (kurang dari 24 jam atau tidak masuk akal untuk jenis tugasnya), tim kami perlu mengecek ketersediaan slot slotter (tim ahli) terlebih dahulu untuk memastikan apakah bisa dikejar. Mohon tunggu sebentar ya, Kak! 😊`;
    } else {
      responseText = `Halo Kak ${finalNama}! Terima kasih sudah mengisi formulir pesanan di Sikobae. 

Berikut adalah rincian pesanan Kakak:
- **Jenis Tugas**: ${jenisTugas}
- **Format/Detail**: ${detail || "Sesuai rincian formulir"}
- **Deadline**: ${deadline} (${isUrgentH1 ? "Urgent H-1 (+30% urgent fee)" : "Normal"})

**Estimasi Total Harga**: IDR ${totalPrice.toLocaleString("id-ID")}
*(Catatan: Harga di atas merupakan estimasi awal berdasarkan tingkat kesulitan standar dan deadline yang dipilih).*

Apakah rincian di atas sudah sesuai? Jika sudah pas, beri tahu kami agar pesanan bisa langsung diproses oleh tim ahli kami! 🚀`;
    }

    const responseTimestamp = formatAMPM(new Date());
    session.messages.push({
      id: `msg-ai-${Date.now()}`,
      text: responseText,
      sender: "ai",
      timestamp: responseTimestamp
    });

    session.lastMessage = `Estimasi Harga: IDR ${isLess24h ? "Cek Slotter" : totalPrice.toLocaleString("id-ID")}`;
    session.timestamp = responseTimestamp;
    session.dateStr = new Date().toISOString();

    activityLogs.unshift({
      id: `act-calc-${Date.now()}`,
      title: session.userName,
      description: `Sikobae AI processed order details: Estimated IDR ${totalPrice.toLocaleString("id-ID")} (${statusStr}).`,
      ago: "Just now",
      type: "order"
    });

    saveData();
    broadcastSessionUpdate(session);
    return res.json({ session });
  }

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

    saveData();

    return res.json({ session, flagHandoff: true });
  }

  // 1.5. CHECK CUSTOM ONLINE/OFFLINE TRAINING RULES
  let matchedRule = null;
  if (aiSettings.trainingRules && Array.isArray(aiSettings.trainingRules)) {
    // Sort rules by trigger length descending to match more specific keywords first
    const sortedRules = [...aiSettings.trainingRules].sort((a, b) => (b.trigger || "").length - (a.trigger || "").length);
    for (const r of sortedRules) {
      if (r.trigger && lastText.toLowerCase().includes(r.trigger.toLowerCase())) {
        matchedRule = r;
        break;
      }
    }
  }

  let responseText = "";
  if (matchedRule) {
    responseText = matchedRule.response
      .replace(/\[name\]/gi, session.userName || "Klien")
      .replace(/\[nama\]/gi, session.userName || "Klien")
      .replace(/\[user\]/gi, session.userName || "Klien");
  } else {
    // 2. FETCH GEMINI OR GENERATE INTELLIGENT AI FALLBACK ANSWER
    const aiClient = getGeminiClient();

    if (aiClient) {
      try {
        // Build brief context from previous thread using user-provided pricelist
        const contextPrompt = `Anda adalah "Sikobae AI", asisten virtual pintar untuk layanan joki tugas akademis dan profesional di platform Sikobae. Karakter Anda ramah, solutif, transparan mengenai harga, dan sangat detail dalam mencatat kebutuhan klien.

Gunakan daftar harga resmi berikut sebagai acuan dasar perhitungan:
1. Makalah / Dokumen: Mulai dari IDR 30k (Pengerjaan cepat, rapi & terstruktur, revisi tersedia).
2. Coding: Mulai dari IDR 135k (Clean code, responsive design, setup & deployment).
3. Desain / Commission: Mulai dari IDR 50k (Logo & branding, social media posts, custom illustration).
4. Presentasi / Canva: Mulai dari IDR 50k (Slide design, Canva/PPT, profesional & engaging).

DEADLINE POLICY & EXTRA CHARGE:
- Batas pengerjaan normal adalah H-2 sebelum pengumpulan.
- Jika customer meminta deadline H-1 (Sistem Kebut Semalam / SKS), kenakan biaya tambahan (Urgent Fee) sebesar +30% dari harga dasar.
- Jika deadline kurang dari 24 jam atau tidak masuk akal, sampaikan dengan sopan bahwa tim harus mengecek ketersediaan slot slotter terlebih dahulu.

Selalu panggil klien dengan sebutan "Kak/Kakak" secara komunikatif dan ramah dalam Bahasa Indonesia yang profesional. Catat kebutuhan tugas atau pertanyaan mereka dengan sangat mendalam. Ingat: Sikobae AI TIDAK BOLEH meminta pembayaran langsung sebelum klien mengonfirmasi deal rincian pesanan.

Nama User: ${session.userName}.
Pesan User: "${lastText}".
Jawab pertanyaan mereka dengan relevan berdasarkan panduan di atas dan dorong mereka untuk terus berkonsultasi atau mengisi formulir pesanan jika belum melakukannya.`;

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
          responseText = `Halo Kak ${session.userName}! Berikut adalah daftar harga layanan JokiTugas Sikobae (Tarif Dasar/Start From) yang sangat ramah kantong mahasiswa:

📑 *MAKALAH / DOKUMEN* - Mulai dari: IDR 30k
• Keunggulan: Pengerjaan cepat, rapi & terstruktur, serta tersedia revisi.

💻 *CODING* - Mulai dari: IDR 135k
• Keunggulan: Clean code, responsive design, serta dibantu setup & deployment.

🎨 *DESAIN / COMMISSION* - Mulai dari: IDR 50k
• Keunggulan: Logo & branding, social media posts, dan custom illustration.

📊 *PRESENTASI / CANVA* - Mulai dari: IDR 50k
• Keunggulan: Slide design menarik, menggunakan Canva / PPT, profesional & engaging.

*Catatan: Harga akhir dapat berubah tergantung pada tingkat kesulitan dan deadline tugas Kakak. Silakan hubungi admin via WhatsApp untuk info pemesanan gratis! 😊`;
        } else if (lower.includes("aman") || lower.includes("rahasia") || lower.includes("bocor")) {
          responseText = "Keamanan dan kerahasiaan Anda di JokiTugas Sikobae dijamin 100% aman! Data pribadi mahasiwa, email, universitas, maupun detail tugas tidak akan pernah dipublikasikan ke publik atau pihak ketiga. Kami menjunjung tinggi etika privasi klien. 🔒";
        } else if (lower.includes("revisi") || lower.includes("garansi")) {
          responseText = "Tentu saja! Kami memberikan garansi revisi gratis secara gratis jika hasil tugas yang kami selesaikan belum sepenuhnya sesuai dengan file instruksi awal Anda. Kami berkomitmen menjaga kepuasan Anda. 🤝";
        } else {
          responseText = `Halo Kak ${session.userName}! Ada tugas kuliah yang sulit hari ini? Tim profesional kami siap membantu pembuatan Makalah (mulai IDR 30k), Coding (mulai IDR 135k), slide Presentasi Slide Premium (mulai IDR 50k), hingga Desain/Commission (mulai IDR 50k). 😊`;
        }
      }
    } else {
      // Intelligent fallback mock parser
      const lower = lastText.toLowerCase();
      if (lower.includes("harga") || lower.includes("berapa") || lower.includes("biaya")) {
        responseText = `Halo Kak ${session.userName}! Berikut adalah daftar harga layanan JokiTugas Sikobae (Tarif Dasar/Start From) yang sangat ramah kantong mahasiswa:

📑 *MAKALAH / DOKUMEN* - Mulai dari: IDR 30k
• Keunggulan: Pengerjaan cepat, rapi & terstruktur, serta tersedia revisi.

💻 *CODING* - Mulai dari: IDR 135k
• Keunggulan: Clean code, responsive design, serta dibantu setup & deployment.

🎨 *DESAIN / COMMISSION* - Mulai dari: IDR 50k
• Keunggulan: Logo & branding, social media posts, dan custom illustration.

📊 *PRESENTASI / CANVA* - Mulai dari: IDR 50k
• Keunggulan: Slide design menarik, menggunakan Canva / PPT, profesional & engaging.

*Catatan: Harga akhir dapat berubah tergantung pada tingkat kesulitan dan deadline tugas Kakak. Silakan hubungi admin via WhatsApp untuk info pemesanan gratis! 😊`;
      } else if (lower.includes("aman") || lower.includes("rahasia") || lower.includes("bocor")) {
        responseText = "Keamanan dan kerahasiaan Anda di JokiTugas Sikobae dijamin 100% aman! Data pribadi mahasiwa, email, universitas, maupun detail tugas tidak akan pernah dipublikasikan ke publik atau pihak ketiga. Kami menjunjung tinggi etika privasi klien. 🔒";
      } else if (lower.includes("revisi") || lower.includes("garansi")) {
        responseText = "Tentu saja! Kami memberikan garansi revisi gratis secara gratis jika hasil tugas yang kami selesaikan belum sepenuhnya sesuai dengan file instruksi awal Anda. Kami berkomitmen menjaga kepuasan Anda. 🤝";
      } else {
        responseText = `Halo Kak ${session.userName}! Ada tugas kuliah yang sulit hari ini? Tim profesional kami siap membantu pembuatan Makalah (mulai IDR 30k), Coding (mulai IDR 135k), slide Presentasi Slide Premium (mulai IDR 50k), hingga Desain/Commission (mulai IDR 50k). 😊`;
      }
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

  saveData();

  // Broadcast update since we added a new message so the admin listens live
  broadcastSessionUpdate(session);

  res.json({ session, flagHandoff: false });
});

// ════════════ AUDIT LOGS ENDPOINTS ════════════
app.get("/api/audit-logs", (req, res) => {
  res.json(auditLogs);
});

// Clear logs older than X days
app.post("/api/audit-logs/clear", (req, res) => {
  const { days } = req.body;
  if (days === undefined) {
    return res.status(400).json({ error: "Missing parameter: days is required" });
  }

  const thresholdDate = new Date();
  thresholdDate.setDate(thresholdDate.getDate() - parseInt(days));

  const initialCount = auditLogs.length;
  auditLogs = auditLogs.filter(log => new Date(log.timestamp) >= thresholdDate);
  const clearedCount = initialCount - auditLogs.length;

  logAuditAction(
    "System Admin",
    "admin@sikobae.com",
    "Super Admin",
    "DELETE",
    "Audit Logs System",
    `Purged ${clearedCount} audit log entries older than ${days} days`
  );

  res.json({ success: true, clearedCount, remainingCount: auditLogs.length, auditLogs });
});

// Export CSV endpoint
app.get("/api/audit-logs/export-csv", (req, res) => {
  let csv = "ID,User,Email,Role,Action Type,Target Object,Description,IP Address,Timestamp\n";
  auditLogs.forEach(l => {
    const row = [
      l.id,
      `"${l.userName.replace(/"/g, '""')}"`,
      `"${l.userEmail.replace(/"/g, '""')}"`,
      `"${l.userRole.replace(/"/g, '""')}"`,
      l.actionType,
      `"${l.targetObject.replace(/"/g, '""')}"`,
      `"${l.description.replace(/"/g, '""')}"`,
      l.ipAddress,
      l.timestamp
    ].join(",");
    csv += row + "\n";
  });
  res.setHeader("Content-Type", "text/csv");
  res.setHeader("Content-Disposition", "attachment; filename=audit-logs.csv");
  res.status(200).send(csv);
});


// ════════════ ERROR MONITORING ENDPOINTS ════════════
app.get("/api/error-logs", (req, res) => {
  res.json(errorLogs);
});

// Update error status
app.put("/api/error-logs/:id/status", (req, res) => {
  const { id } = req.params;
  const { status } = req.body; // 'Active' | 'Resolving' | 'Resolved'
  
  const errorLog = errorLogs.find(e => e.id === id);
  if (!errorLog) {
    return res.status(404).json({ error: "Error record not found" });
  }

  const oldStatus = errorLog.status;
  errorLog.status = status;

  logAuditAction(
    "System Admin",
    "admin@sikobae.com",
    "Super Admin",
    "UPDATE",
    `Error Ticket #${id}`,
    `Updated status of error '${errorLog.errorName}' from '${oldStatus}' to '${status}'`,
    "127.0.0.1",
    "Medium"
  );

  res.json({ success: true, errorLog, errorLogs });
});

// Clear all resolved errors
app.post("/api/error-logs/clear-resolved", (req, res) => {
  const initialCount = errorLogs.length;
  errorLogs = errorLogs.filter(e => e.status !== "Resolved");
  const clearedCount = initialCount - errorLogs.length;

  logAuditAction(
    "System Admin",
    "admin@sikobae.com",
    "Super Admin",
    "DELETE",
    "Error Monitoring System",
    `Cleared ${clearedCount} resolved error tickets from tracking buffer`
  );

  res.json({ success: true, clearedCount, errorLogs });
});

// Report / Register a new error from Frontend or external components
app.post("/api/error-logs", (req, res) => {
  const { errorName, message, stackTrace, urlPath, severity } = req.body;
  if (!errorName || !message) {
    return res.status(400).json({ error: "Missing required error fields (errorName and message)" });
  }

  logErrorOccurrence(
    errorName,
    message,
    "Frontend",
    stackTrace || "No trace provided.",
    urlPath || "",
    severity || "Error"
  );

  res.json({ success: true, errorLogs });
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
