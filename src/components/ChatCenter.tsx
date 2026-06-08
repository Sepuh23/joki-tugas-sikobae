import { useState, useEffect, useRef, useMemo } from "react";
import { ChatSession, ChatMessage } from "../types";

export default function ChatCenter({ searchQuery }: { searchQuery: string }) {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [selectedSession, setSelectedSession] = useState<ChatSession | null>(null);
  const [activeFilter, setActiveTabFilter] = useState<"all" | "waiting" | "ai">("all");
  const [inputText, setInputText] = useState("");
  const [typingTimer, setTypingTimer] = useState<any>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [showAttachMenu, setShowAttachMenu] = useState(false);

  const handleInsertTemplate = (type: string) => {
    const name = selectedSession?.userName || "Kak";
    const contact = selectedSession?.userEmail || "";
    
    let basePrice = 0;
    let category = "";
    let detail = "";
    let isUrgent = false;
    let deadlineTxt = "";

    if (type === "makalah") {
      basePrice = 30000;
      category = "Makalah / Dokumen";
      detail = "Pembuatan makalah 5 halaman dengan format APA & riset mendalam.";
      deadlineTxt = "Besok (H-1) [Urgent]";
      isUrgent = true;
    } else if (type === "coding") {
      basePrice = 135000;
      category = "Coding Project";
      detail = "Pembuatan responsive web landing page menggunakan React + Tailwind.";
      deadlineTxt = "Lusa (H-2) [Normal]";
    } else if (type === "desain") {
      basePrice = 50000;
      category = "Desain / Commission";
      detail = "Desain feed Instagram bertema edukasi kuliner, 3 posts.";
      deadlineTxt = "3 hari lagi (H-3) [Normal]";
    } else if (type === "presentasi") {
      basePrice = 50000;
      category = "Presentasi / Canva";
      detail = "Bahan slide materi presentasi interaktif dan informatif di Canva, 12 slides.";
      deadlineTxt = "Besok sore (H-1) [Urgent]";
      isUrgent = true;
    }

    if (type !== "kosong") {
      const finalPrice = isUrgent ? basePrice * 1.3 : basePrice;
      const formattedPrice = finalPrice.toLocaleString('id-ID');
      
      const template = `Halo Kak ${name}! Terima kasih sudah mengisi formulir pesanan di Sikobae.\nBerikut adalah rincian pesanan Kakak:\n- **Jenis Tugas**: ${category}\n- **Format/Detail**: ${detail}\n- **Deadline**: ${deadlineTxt}\n\n**Estimasi Total Harga**: IDR ${formattedPrice}\n*(Catatan: Harga di atas merupakan estimasi awal berdasarkan tingkat kesulitan standar).*\n\nApakah rincian di atas sudah sesuai? Jika sudah pas, beri tahu kami agar pesanan bisa langsung diproses oleh tim ahli kami! 🚀`;
      
      setInputText(template);
    } else {
      setInputText(`=== FORMULIR PESANAN ===\nNama: ${name}\nNomor/Email: ${contact}\nJenis Tugas: \nDetail/Format Tugas: \nDeadline: \n========================`);
    }
    setShowAttachMenu(false);
  };

  const handleCopyText = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => {
      setCopiedId(null);
    }, 2000);
  };

  const officialServices = [
    {
      id: "makalah",
      title: "📑 Makalah / Dokumen",
      price: "Mulai IDR 30k",
      bullets: ["Pengerjaan cepat & rapi", "Terstruktur & riset mendalam", "Gratis revisi"],
      text: "📑 MAKALAH / DOKUMEN\n• Mulai dari: IDR 30k\n• Keunggulan: Pengerjaan cepat, rapi & terstruktur, serta tersedia revisi.\n\n*Catatan: Harga akhir dapat berubah tergantung pada tingkat kesulitan dan deadline tugas Kakak."
    },
    {
      id: "coding",
      title: "💻 Coding Project",
      price: "Mulai IDR 135k",
      bullets: ["Clean code & responsive", "Framework/Stack custom", "Setup & deployment dibantu"],
      text: "💻 CODING\n• Mulai dari: IDR 135k\n• Keunggulan: Clean code, responsive design, serta dibantu setup & deployment.\n\n*Catatan: Harga akhir dapat berubah tergantung pada tingkat kesulitan dan deadline tugas Kakak."
    },
    {
      id: "desain",
      title: "🎨 Desain / Comm",
      price: "Mulai IDR 50k",
      bullets: ["Logo & branding visual", "Konten sosial media", "Custom illustration"],
      text: "🎨 DESAIN / COMMISSION\n• Mulai dari: IDR 50k\n• Keunggulan: Logo & branding, social media posts, dan custom illustration.\n\n*Catatan: Harga akhir dapat berubah tergantung pada tingkat kesulitan dan deadline tugas Kakak."
    },
    {
      id: "presentasi",
      title: "📊 Presentasi / Canva",
      price: "Mulai IDR 50k",
      bullets: ["Slide menarik & PPT", "Menggunakan Canva / PPT", "Desain engaging"],
      text: "📊 PRESENTASI / CANVA\n• Mulai dari: IDR 50k\n• Keunggulan: Slide design menarik, menggunakan Canva / PPT, profesional & engaging.\n\n*Catatan: Harga akhir dapat berubah tergantung pada tingkat kesulitan dan deadline tugas Kakak."
    }
  ];

  const fullPriceListText = `💵 PRICE LIST LAYANAN KAMI

Berikut adalah daftar harga layanan kami (Tarif Dasar/Start From):

📑 MAKALAH / DOKUMEN
• Mulai dari: IDR 30k
• Keunggulan: Pengerjaan cepat, rapi & terstruktur, serta tersedia revisi.

💻 CODING
• Mulai dari: IDR 135k
• Keunggulan: Clean code, responsive design, serta dibantu setup & deployment.

🎨 DESAIN / COMMISSION
• Mulai dari: IDR 50k
• Keunggulan: Logo & branding, social media posts, dan custom illustration.

📊 PRESENTASI / CANVA
• Mulai dari: IDR 50k
• Keunggulan: Slide design menarik, menggunakan Canva / PPT, profesional & engaging.

*Catatan: Harga akhir dapat berubah tergantung pada tingkat kesulitan dan deadline tugas Anda.

---
🌐 Hubungi Kami:
• Instagram: @jokitugassikobae • Website: jokitugasikobae.biz.id`;

  const registerAdminTyping = (isTyping: boolean) => {
    if (!selectedSession?.id) return;
    fetch(`/api/chats/${selectedSession.id}/typing`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isTyping, sender: "admin" })
    }).catch(() => {});
  };

  const handleAdminInputChange = (val: string) => {
    setInputText(val);
    if (!selectedSession?.id) return;
    if (!typingTimer) {
      registerAdminTyping(true);
    } else {
      clearTimeout(typingTimer);
    }
    const timer = setTimeout(() => {
      registerAdminTyping(false);
      setTypingTimer(null);
    }, 2000);
    setTypingTimer(timer);
  };

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Load threads
  const loadSessions = (selectIdAfterLoad?: string) => {
    console.log("[CLIENT] Fetching /api/chats ...");
    fetch("/api/chats")
      .then(res => {
        if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
        return res.json();
      })
      .then(data => {
        console.log("[CLIENT] Sessions loaded:", data);
        setSessions(data);
        
        // Retain or select active thread
        const currentSel = selectedSessionRef.current;
        if (selectIdAfterLoad) {
          const match = data.find((s: ChatSession) => s.id === selectIdAfterLoad);
          if (match) setSelectedSession(match);
        } else if (!currentSel && data.length > 0) {
          setSelectedSession(data[0]); // fallback to first
        } else if (currentSel) {
          const match = data.find((s: ChatSession) => s.id === currentSel.id);
          if (match) setSelectedSession(match);
        }
      })
      .catch(e => console.error("Error loading chat support sessions", e));
  };

  // Synthesizer chime for incoming admin notifications
  const playAlertSound = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      
      const osc1 = audioCtx.createOscillator();
      const gain1 = audioCtx.createGain();
      osc1.frequency.setValueAtTime(587.33, audioCtx.currentTime); // D5
      gain1.gain.setValueAtTime(0.15, audioCtx.currentTime);
      gain1.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.6);
      osc1.connect(gain1);
      gain1.connect(audioCtx.destination);
      osc1.start();
      osc1.stop(audioCtx.currentTime + 0.6);

      setTimeout(() => {
        const osc2 = audioCtx.createOscillator();
        const gain2 = audioCtx.createGain();
        osc2.frequency.setValueAtTime(880, audioCtx.currentTime); // A5
        gain2.gain.setValueAtTime(0.15, audioCtx.currentTime);
        gain2.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.8);
        osc2.connect(gain2);
        gain2.connect(audioCtx.destination);
        osc2.start();
        osc2.stop(audioCtx.currentTime + 0.8);
      }, 150);
    } catch (e) {
      console.warn("Audio not supported or blocked", e);
    }
  };

  // Ref to hold the latest selectedSession value for the WebSocket callback closure
  const selectedSessionRef = useRef<ChatSession | null>(null);
  useEffect(() => {
    selectedSessionRef.current = selectedSession;
  }, [selectedSession]);

  // Real-time synchronization layer via WebSockets for Admin Panel
  useEffect(() => {
    let ws: WebSocket | null = null;
    let reconnectTimeout: any = null;

    const connectWS = () => {
      const wsProtocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      const wsUrl = `${wsProtocol}//${window.location.host}`;
      
      const socket = new WebSocket(wsUrl);
      ws = socket;

      socket.onopen = () => {
        // Register this connection as administrator
        socket.send(JSON.stringify({
          type: "register",
          isAdmin: true
        }));
      };

      socket.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          
          if (payload.type === "admin_notification") {
            playAlertSound();
            // Instantly pull sessions
            loadSessions(selectedSessionRef.current?.id);
          } else if (payload.type === "session_update") {
            // Update the sessions state instantly without delay
            setSessions(prev => {
              const idx = prev.findIndex(s => s.id === payload.session?.id);
              const refreshed = [...prev];
              if (idx !== -1) {
                refreshed[idx] = payload.session;
                return refreshed;
              } else {
                return [payload.session, ...prev];
              }
            });

            // Update selected session if matched using the latest Ref
            const currentSel = selectedSessionRef.current;
            if (payload.session?.id && currentSel && payload.session.id === currentSel.id) {
              setSelectedSession(payload.session);
            }
          } else if (payload.type === "typing") {
            const currentSel = selectedSessionRef.current;
            if (currentSel && payload.sessionId === currentSel.id) {
              if (payload.sender === "user") {
                setSelectedSession(prev => {
                  if (!prev) return prev;
                  return {
                    ...prev,
                    isUserTyping: !!payload.isTyping
                  };
                });
              }
            }
          }
        } catch (e) {
          console.error("WS Admin received parser error", e);
        }
      };

      socket.onclose = () => {
        reconnectTimeout = setTimeout(connectWS, 3010);
      };

      socket.onerror = () => {
        socket.close();
      };
    };

    connectWS();

    return () => {
      if (ws) {
        ws.close();
      }
      if (reconnectTimeout) {
        clearTimeout(reconnectTimeout);
      }
    };
  }, []);

  useEffect(() => {
    loadSessions();
  }, []);

  // Sync scroll on selected messages
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [selectedSession?.messages]);

  // Execute Takeover
  const handleTakeover = async () => {
    if (!selectedSession) return;
    try {
      const res = await fetch(`/api/chats/${selectedSession.id}/takeover`, { method: "POST" });
      if (res.ok) {
        loadSessions(selectedSession.id);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Execute Release (returned to AI)
  const handleRelease = async () => {
    if (!selectedSession) return;
    try {
      const res = await fetch(`/api/chats/${selectedSession.id}/release`, { method: "POST" });
      if (res.ok) {
        loadSessions(selectedSession.id);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Execute Resolve
  const handleResolve = async () => {
    if (!selectedSession) return;
    try {
      const res = await fetch(`/api/chats/${selectedSession.id}/resolve`, { method: "POST" });
      if (res.ok) {
        loadSessions(selectedSession.id);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Send admin message
  const handleSendAdminMessage = async (e: any) => {
    e.preventDefault();
    if (!selectedSession || !inputText.trim()) return;
    
    if (typingTimer) {
      clearTimeout(typingTimer);
      setTypingTimer(null);
    }
    registerAdminTyping(false);

    const text = inputText.trim();
    setInputText("");

    try {
      const res = await fetch(`/api/chats/${selectedSession.id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text, sender: "admin" })
      });
      if (res.ok) {
        loadSessions(selectedSession.id);
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Left side filters
  const filteredSessions = useMemo(() => {
    const q = searchQuery.toLowerCase();
    return sessions.filter((s) => {
      const sName = s?.userName || "";
      const sMsg = s?.lastMessage || "";
      const matchesSearch = sName.toLowerCase().includes(q) ||
                            sMsg.toLowerCase().includes(q);
      
      if (activeFilter === "waiting") return matchesSearch && s?.status === "waiting_admin";
      if (activeFilter === "ai") return matchesSearch && s?.status === "ai_mode";
      return matchesSearch;
    });
  }, [sessions, searchQuery, activeFilter]);

  // Calculate order counts & stats for selected user
  const selectedUser = useMemo(() => {
    if (!selectedSession) return { email: "-", pastOrders: 0, totalSpent: "Rp 0", requestedTags: [] };
    const email = selectedSession.userEmail;
    
    if (selectedSession.id === "session-budi" || selectedSession.userName.includes("Budi")) {
      return {
        email: "budi.s@university.ac.id",
        pastOrders: 3,
        totalSpent: "Rp 1.500.000",
        requestedTags: ["Programming", "Laravel", "E-Commerce"]
      };
    } else if (selectedSession.id === "session-siti") {
      return {
        email: "siti.rahma@example.com",
        pastOrders: 1,
        totalSpent: "Rp 120.000",
        requestedTags: ["Education", "Translation"]
      };
    } else {
      return {
        email,
        pastOrders: 0,
        totalSpent: "Rp 0",
        requestedTags: ["New User", "AI Conversation"]
      };
    }
  }, [selectedSession]);

  return (
    <div className="flex-1 flex overflow-hidden gap-6 w-full animate-fade-in font-sans leading-relaxed h-full">
      
      {/* 1. LEFT PANEL: Chat sessions index */}
      <div className="w-80 flex flex-col glass-panel rounded-[2rem] overflow-hidden flex-shrink-0 bg-white/50">
        
        <div className="p-5 border-b border-[#c1c7d3]/30 text-left shrink-0 select-none">
          <h3 className="font-display font-extrabold text-lg text-primary">Active Conversations</h3>
          
          <div className="flex gap-1.5 mt-3">
            <button 
              onClick={() => setActiveTabFilter("all")}
              className={`px-3 py-1 rounded-full text-[10px] font-bold transition-all cursor-pointer ${
                activeFilter === "all" ? "bg-primary text-white" : "bg-[#ecedf5] text-on-surface-variant hover:bg-slate-200"
              }`}
            >
              All Threads
            </button>
            
            <button 
              onClick={() => setActiveTabFilter("waiting")}
              className={`px-3 py-1 rounded-full text-[10px] font-bold transition-all cursor-pointer ${
                activeFilter === "waiting" ? "bg-primary text-white" : "bg-[#ecedf5] text-on-surface-variant hover:bg-slate-200"
              }`}
            >
              Waiting ({sessions.filter(s => s.status === "waiting_admin").length})
            </button>
            
            <button 
              onClick={() => setActiveTabFilter("ai")}
              className={`px-3 py-1 rounded-full text-[10px] font-bold transition-all cursor-pointer ${
                activeFilter === "ai" ? "bg-primary text-white" : "bg-[#ecedf5] text-on-surface-variant hover:bg-slate-200"
              }`}
            >
              AI Active
            </button>
          </div>
        </div>

        {/* Sessions list */}
        <div className="flex-1 overflow-y-auto custom-scrollbar p-3 space-y-2">
          {filteredSessions.length === 0 ? (
            <div className="text-center text-xs text-on-surface-variant py-8 font-medium">
              No threads match active criteria.
            </div>
          ) : (
            filteredSessions.map((s) => {
              const isSelected = selectedSession?.id === s.id;
              
              let statusLabel = "AI Handling";
              if (s.status === "waiting_admin") {
                statusLabel = "Waiting Admin";
              } else if (s.status === "admin_connected") {
                statusLabel = "Connected";
              } else if (s.status === "ai_mode") {
                statusLabel = "AI Active";
              } else if (s.status === "closed") {
                statusLabel = "Closed";
              }

              return (
                <div 
                  key={s.id}
                  onClick={() => setSelectedSession(s)}
                  className={`p-3.5 rounded-[1.25rem] cursor-pointer border transition-all text-left relative ${
                    isSelected 
                      ? "bg-primary-container/10 border-primary/20 shadow-xs" 
                      : "bg-white hover:bg-slate-50 border-transparent"
                  }`}
                >
                  <div className="flex justify-between items-center mb-1 select-none">
                    <span className="text-[10px] font-bold text-on-surface font-display truncate pr-2">{s.userName}</span>
                    <span className="text-[9px] text-outline font-semibold flex-shrink-0">{s.timestamp}</span>
                  </div>
                  
                  <p className="text-[9px] text-on-surface-variant/70 truncate pr-2 mt-0.5 min-h-[14px] leading-snug">
                    {s.lastMessage}
                  </p>
                  
                  <div className="flex items-center gap-1.5 mt-2.5 select-none">
                    <span className={`w-1.5 h-1.5 rounded-full ${s.status === "waiting_admin" ? "bg-amber-500" : s.status === "admin_connected" ? "bg-green-500" : s.status === "ai_mode" ? "bg-yellow-500" : "bg-slate-400"}`}></span>
                    <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-md ${s.status === "waiting_admin" ? "bg-amber-100 text-amber-800" : s.status === "admin_connected" ? "bg-green-100 text-green-800" : s.status === "ai_mode" ? "bg-blue-100 text-blue-800" : "bg-slate-100 text-slate-800"}`}>
                      {statusLabel}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {selectedSession && (
          <div className="p-4 border-t border-[#c1c7d3]/30 bg-white/50 hover:bg-slate-50 transition-colors">
            {selectedSession.status === "waiting_admin" || selectedSession.status === "ai_mode" ? (
              <button
                onClick={handleTakeover}
                className="w-full py-2.5 bg-gradient-to-r from-primary to-secondary rounded-xl text-white font-extrabold text-[10px] shadow-md hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center gap-2 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[14px]">support_agent</span>
                Takeover Support Session
              </button>
            ) : selectedSession.status === "admin_connected" ? (
              <div className="w-full p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-center flex flex-col items-center gap-1">
                <span className="flex items-center gap-1 text-[10px] font-extrabold text-emerald-700 uppercase tracking-wider">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                  Admin Terhubung (Aktif)
                </span>
                <span className="text-[9px] text-emerald-600 font-medium leading-normal">
                  Kakak sedang mengendalikan percakapan ini secara manual.
                </span>
              </div>
            ) : (
              <div className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-center flex flex-col items-center gap-1">
                <span className="flex items-center gap-1 text-[10px] font-extrabold text-slate-500 uppercase tracking-wider">
                  <span className="w-2 h-2 rounded-full bg-slate-400"></span>
                  Sesi Konsultasi Ditutup
                </span>
                <span className="text-[9px] text-slate-400 font-medium leading-normal">
                  Percakapan selesai dan disimpan sebagai arsip.
                </span>
              </div>
            )}
          </div>
        )}

      </div>

      {/* 2. CENTER PANEL: Active conversation thread */}
      <div className="flex-1 flex flex-col glass-panel rounded-[2rem] overflow-hidden relative bg-white/70">
        
        {selectedSession ? (
          <>
            {/* Thread Header */}
            <div className="p-4 md:p-5 border-b border-[#c1c7d3]/30 flex justify-between items-center bg-white/50 overflow-hidden shrink-0 select-none">
              <div className="flex items-center gap-3 min-w-0 flex-1 mr-4">
                <div className="w-10 h-10 rounded-full bg-primary-container flex-shrink-0 flex items-center justify-center font-bold text-sm text-primary">
                  {(selectedSession?.userName || "User").split(/\s+/).filter(Boolean).map(w => w ? w[0] : "").join("").slice(0, 2).toUpperCase()}
                </div>
                <div className="text-left min-w-0">
                  <h2 className="font-display font-extrabold text-sm text-primary leading-tight truncate">{selectedSession.userName}</h2>
                  <p className="text-[10px] text-on-surface-variant font-medium mt-0.5 truncate block" title={selectedSession.requestType}>
                    Request: {selectedSession.requestType}
                  </p>
                </div>
              </div>

              <div className="flex gap-2 flex-shrink-0">
                {(selectedSession.status === "waiting_admin" || selectedSession.status === "ai_mode") && (
                  <button 
                    onClick={handleTakeover}
                    className="px-4 py-2 rounded-full bg-gradient-to-r from-primary to-secondary text-white text-xs font-bold shadow-sm hover:scale-102 active:scale-95 transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-sm">support_agent</span>
                    Admin Takeover
                  </button>
                )}
                
                {selectedSession.status === "admin_connected" && (
                  <button 
                    onClick={handleRelease}
                    className="px-4 py-2 rounded-full bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold shadow-sm hover:scale-102 active:scale-95 transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-sm">smart_toy</span>
                    Release to AI
                  </button>
                )}

                {(selectedSession.status === "waiting_admin" || selectedSession.status === "admin_connected" || selectedSession.status === "ai_mode") && (
                  <button 
                    onClick={handleResolve}
                    className="px-4 py-2 rounded-full bg-red-500 hover:bg-red-600 text-white text-xs font-bold shadow-sm hover:scale-102 active:scale-95 transition-all flex items-center gap-1 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-sm font-semibold">close</span>
                    Close Chat
                  </button>
                )}
              </div>
            </div>

            {/* Support Messages logs window */}
            <div className="flex-1 overflow-y-auto custom-scrollbar p-6 space-y-4 bg-slate-50/50">
              
              {selectedSession.messages.map((m) => (
                <div key={m.id} className={`flex gap-3 text-left ${m.sender === "admin" ? "justify-end" : "justify-start"}`}>
                  
                  {m.sender !== "admin" && m.sender !== "system" && (
                    <div className="w-8 h-8 rounded-full bg-[#ecedf5] text-on-surface-variant font-bold text-xs shrink-0 mt-1 flex items-center justify-center">
                      {(selectedSession?.userName || "User").split(/\s+/).filter(Boolean).map(w => w ? w[0] : "").join("").slice(0, 2).toUpperCase()}
                    </div>
                  )}

                  {m.sender === "system" ? (
                    <div className="flex justify-center w-full select-none my-1">
                      <span className="text-[10px] text-neutral-500 bg-white/70 border border-slate-200/50 px-4 py-1 rounded-full shadow-xs leading-none italic">
                        {m.text}
                      </span>
                    </div>
                  ) : (
                    <div className="max-w-[70%] text-xs">
                      <div className={`p-3.5 rounded-2xl shadow-xs leading-relaxed ${
                        m.sender === "admin" 
                          ? "bg-primary text-white rounded-tr-sm" 
                          : m.sender === "ai"
                          ? "bg-[#d4e3ff]/65 text-on-primary-fixed-variant border border-primary-fixed/20 rounded-tl-sm"
                          : "bg-white text-on-surface border border-slate-100 rounded-tl-sm"
                      }`}>
                        {m.text}
                      </div>
                      
                      <span className="text-[9px] text-outline mt-1 inline-block select-none px-1">
                        {m.sender === "ai" ? "Sikobae AI • " : m.sender === "admin" ? "Admin • " : ""} {m.timestamp}
                      </span>
                    </div>
                  )}

                </div>
              ))}
              {selectedSession.isUserTyping && (
                <div className="flex gap-3 text-left justify-start">
                  <div className="w-8 h-8 rounded-full bg-slate-100 text-on-surface-variant font-bold text-xs shrink-0 mt-1 flex items-center justify-center">
                    {(selectedSession?.userName || "User").split(/\s+/).filter(Boolean).map(w => w ? w[0] : "").join("").slice(0, 2).toUpperCase()}
                  </div>
                  <div className="max-w-[70%] text-xs">
                    <div className="p-3 bg-slate-200/50 text-on-surface-variant italic rounded-2xl rounded-tl-sm animate-pulse border border-slate-200">
                      ⋯ Client is typing...
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input message form zone */}
            <div className="p-4 bg-white/80 border-t border-outline-variant/30 backdrop-blur-md shrink-0">
              <div className="relative">
                
                {/* Takeover overlays prompt */}
                {(selectedSession.status === "waiting_admin" || selectedSession.status === "ai_mode") && (
                  <div className="absolute inset-0 bg-white/60 backdrop-blur-[1px] z-10 flex items-center justify-center rounded-xl border border-outline-variant/15 select-none animate-fade-in">
                    <p className="text-xs font-bold text-amber-700 flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-base animate-pulse">lock</span>
                      Click "Admin Takeover" above to reply to {selectedSession?.userName || "User"}'s conversation
                    </p>
                  </div>
                )}

                {selectedSession.status === "closed" && (
                  <div className="absolute inset-0 bg-slate-50/80 backdrop-blur-[1px] z-10 flex items-center justify-center rounded-xl border border-slate-200 select-none animate-fade-in">
                    <p className="text-xs font-bold text-slate-500 flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-base">lock_person</span>
                      Sesi percakapan ini telah selesai / ditutup oleh Admin.
                    </p>
                  </div>
                )}

                <form onSubmit={handleSendAdminMessage} className="flex items-center gap-3 bg-white border border-[#c1c7d3]/45 rounded-xl p-1.5 relative">
                  <div className="relative">
                    <button 
                      type="button" 
                      onClick={() => setShowAttachMenu(!showAttachMenu)}
                      className="p-2 text-outline hover:text-primary transition shrink-0 select-none cursor-pointer flex items-center justify-center rounded-lg hover:bg-slate-50"
                      title="Sikobae Order Templates"
                    >
                      <span className="material-symbols-outlined text-lg">attach_file</span>
                    </button>

                    {showAttachMenu && (
                      <div className="absolute bottom-12 left-0 w-64 bg-white border border-slate-200/80 shadow-2xl rounded-2xl p-3 z-50 text-left animate-in fade-in slide-in-from-bottom-2 duration-150">
                        <div className="text-[9px] uppercase font-bold text-slate-400 mb-2 px-1 tracking-wider flex items-center gap-1">
                          <span className="material-symbols-outlined text-xs text-primary font-bold">assignment</span>
                          Template Formulir Pesanan
                        </div>
                        <div className="space-y-0.5">
                          <button
                            type="button"
                            onClick={() => handleInsertTemplate("kosong")}
                            className="w-full text-left px-2 py-1.5 text-xs text-slate-700 hover:bg-primary/5 hover:text-primary rounded-lg transition-all font-medium flex items-center gap-2 cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-xs">edit_note</span>
                            📄 Formulir Kosong
                          </button>
                          <button
                            type="button"
                            onClick={() => handleInsertTemplate("makalah")}
                            className="w-full text-left px-2 py-1.5 text-xs text-slate-700 hover:bg-primary/5 hover:text-primary rounded-lg transition-all font-medium flex items-center gap-2 cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-xs">book</span>
                            📑 Makalah / Dokumen Form
                          </button>
                          <button
                            type="button"
                            onClick={() => handleInsertTemplate("coding")}
                            className="w-full text-left px-2 py-1.5 text-xs text-slate-700 hover:bg-primary/5 hover:text-primary rounded-lg transition-all font-medium flex items-center gap-2 cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-xs">code</span>
                            💻 Coding Project Form
                          </button>
                          <button
                            type="button"
                            onClick={() => handleInsertTemplate("desain")}
                            className="w-full text-left px-2 py-1.5 text-xs text-slate-700 hover:bg-primary/5 hover:text-primary rounded-lg transition-all font-medium flex items-center gap-2 cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-xs">palette</span>
                            🎨 Desain / Comm Form
                          </button>
                          <button
                            type="button"
                            onClick={() => handleInsertTemplate("presentasi")}
                            className="w-full text-left px-2 py-1.5 text-xs text-slate-700 hover:bg-primary/5 hover:text-primary rounded-lg transition-all font-medium flex items-center gap-2 cursor-pointer"
                          >
                            <span className="material-symbols-outlined text-xs">analytics</span>
                            📊 Presentasi / Canva Form
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                  
                  <input 
                    type="text" 
                    value={inputText}
                    onChange={(e) => handleAdminInputChange(e.target.value)}
                    disabled={selectedSession.status === "waiting_admin" || selectedSession.status === "ai_mode" || selectedSession.status === "resolved" || selectedSession.status === "closed"}
                    className="flex-1 bg-transparent border-none text-xs py-2 px-1 focus:ring-0 text-on-surface outline-none"
                    placeholder="Type responsive message to client..."
                  />
                  
                  <button 
                    type="submit"
                    disabled={selectedSession.status === "waiting_admin" || selectedSession.status === "ai_mode" || selectedSession.status === "resolved" || selectedSession.status === "closed"}
                    className="p-2 bg-primary hover:scale-102 hover:opacity-95 text-white rounded-lg transition shrink-0 cursor-pointer disabled:bg-slate-200 disabled:text-slate-400 select-none flex items-center justify-center"
                  >
                    <span className="material-symbols-outlined text-base">send</span>
                  </button>
                </form>

              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-on-surface-variant font-medium text-xs">
            <span className="material-symbols-outlined text-5xl mb-2 text-slate-300">chat_bubble</span>
            Select an active client thread from the index panel to initiate replies.
          </div>
        )}

      </div>

      {/* 3. RIGHT PANEL: Client properties & AI classifier */}
      <div className="w-72 flex flex-col gap-6 flex-shrink-0 text-left overflow-y-auto custom-scrollbar pr-0.5 select-none h-full">
        
        {selectedSession ? (
          <>
            {/* User Info card */}
            <div className="glass-panel rounded-[2rem] p-5 bg-white/70">
              <h3 className="text-[10px] font-bold text-on-surface-variant font-display uppercase tracking-widest border-b border-slate-100 pb-2.5 mb-4">Client properties</h3>
              
              <div className="space-y-4">
                <div>
                  <span className="text-[10px] text-outline block font-semibold">Active Name</span>
                  <span className="text-xs font-semibold text-on-surface mt-0.5 block">{selectedSession.userName}</span>
                </div>
                <div>
                  <span className="text-[10px] text-outline block font-semibold">Contact Email</span>
                  <span className="text-xs font-medium text-on-surface mt-0.5 block truncate">{selectedSession.userEmail}</span>
                </div>
                <div>
                  <span className="text-[10px] text-outline block font-semibold">Past Placed Orders</span>
                  <span className="text-xs font-medium text-on-surface mt-0.5 block">{selectedUser.pastOrders} Order(s) ({selectedUser.totalSpent})</span>
                </div>
                <div>
                  <span className="text-[10px] text-outline block font-semibold">Service Classification tags</span>
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {selectedUser.requestedTags.map((tag, idx) => (
                      <span key={idx} className="px-2 py-0.5 bg-[#d4e3ff]/50 text-primary text-[9px] font-extrabold rounded-md uppercase">
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* JokiTugas Sikobae Price List Guide card */}
            <div className="glass-panel rounded-[2rem] p-5 bg-white/70">
              <div className="flex justify-between items-center border-b border-slate-100 pb-2.5 mb-4">
                <h3 className="text-[10px] font-bold text-on-surface-variant font-display uppercase tracking-widest flex items-center gap-1.5 leading-none">
                  <span className="material-symbols-outlined text-sm font-semibold text-primary">payments</span>
                  Layanan & Price List
                </h3>
                <button
                  onClick={() => handleCopyText("all", fullPriceListText)}
                  className={`text-[9px] font-extrabold px-2 py-1 rounded transition-all cursor-pointer flex items-center gap-1 leading-none ${
                    copiedId === "all" ? "bg-emerald-100 text-emerald-800" : "bg-primary/10 text-primary hover:bg-primary/20"
                  }`}
                >
                  <span className="material-symbols-outlined text-[10px]">{copiedId === "all" ? "done" : "content_copy"}</span>
                  {copiedId === "all" ? "Copied All!" : "Copy Price List"}
                </button>
              </div>
              
              <div className="space-y-3">
                {officialServices.map((srv) => (
                  <div key={srv.id} className="p-2.5 rounded-xl bg-[#ecedf5]/30 border border-slate-200/40 relative hover:bg-slate-50 transition-all group">
                    <div className="flex justify-between items-start">
                      <div className="text-left font-sans">
                        <span className="font-semibold text-xs text-on-surface block shrink-0">{srv.title}</span>
                        <span className="text-[10px] font-extrabold text-primary font-mono block mt-0.5">{srv.price}</span>
                      </div>
                      <button
                        onClick={() => handleCopyText(srv.id, srv.text)}
                        className={`p-1.5 rounded-lg border transition-all cursor-pointer flex items-center justify-center ${
                          copiedId === srv.id 
                            ? "bg-emerald-100 border-emerald-300 text-emerald-800 animate-pulse"
                            : "bg-white border-slate-200 text-slate-500 hover:text-primary hover:border-primary/40 group-hover:scale-105"
                        }`}
                        title="Salin template layanan"
                      >
                        <span className="material-symbols-outlined text-[11px]">{copiedId === srv.id ? "done" : "content_copy"}</span>
                      </button>
                    </div>
                    <ul className="mt-1.5 pl-3 space-y-0.5 list-disc text-[9px] text-[#5c606e]">
                      {srv.bullets.map((b, i) => (
                        <li key={i}>{b}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>

            {/* AI Decision Classifier Logs Card */}
            <div className="glass-panel rounded-[2rem] p-5 bg-white/70 flex-1 flex flex-col min-h-[220px]">
              <h3 className="text-[10px] font-bold text-on-surface-variant font-display uppercase tracking-widest border-b border-slate-100 pb-2.5 mb-4 flex items-center gap-1">
                <span className="material-symbols-outlined text-sm font-semibold">psychology</span>
                AI Cognitive classification
              </h3>
              
              <div className="bg-[#ecedf5]/55 p-4 rounded-2xl border border-slate-200/50 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex justify-between items-start select-none">
                    <span className="text-[10px] font-semibold text-[#7b5800] bg-amber-50 border border-amber-200 px-2 py-0.5 rounded">
                      {selectedSession.status === "waiting_admin" ? "Flagged: Complex Request" : "Flagged: Standard"}
                    </span>
                    <span className="text-[9px] text-outline font-semibold">10:42 AM</span>
                  </div>
                  
                  <p className="text-xs text-on-surface-variant leading-relaxed mt-3">
                    {selectedSession.status === "waiting_admin" 
                      ? "User requested advanced custom frameworks alongside third-party payment configurations (Laravel + Midtrans). Budget proposed is low, requiring human adjustment." 
                      : "User requested general platform pricing, policies, or structural guarantees. Handled autonomously."
                    }
                  </p>
                </div>

                <div className="pt-3 border-t border-[#c1c7d3]/20 mt-4 text-[10px]">
                  <span className="text-outline block font-semibold">Next Suggested actions:</span>
                  <ul className="text-on-surface list-disc pl-3.5 space-y-1 mt-1.5 font-medium">
                    <li>Analyze technical scope vs timeline</li>
                    <li>Recommend Midtrans setup kit</li>
                    <li>Delegate task to senior engineers</li>
                  </ul>
                </div>
              </div>
            </div>
          </>
        ) : (
          <div className="glass-panel rounded-[2rem] p-8 bg-white/70 h-full flex flex-col items-center justify-center text-center text-outline">
            <span className="material-symbols-outlined text-3xl mb-1 text-slate-300">info</span>
            <span className="text-[10px] font-medium leading-relaxed">No conversation loaded for classification.</span>
          </div>
        )}

      </div>

    </div>
  );
}
