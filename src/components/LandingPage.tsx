import React, { useState, useEffect, useRef, FormEvent, MouseEvent } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Home, Briefcase, MessageSquare, Phone, X, ChevronRight, Sparkles, MessageCircle } from "lucide-react";
import { Testimonial, ChatSession, ChatMessage, Service } from "../types";
import TestimonialCarousel from "./TestimonialCarousel";
// @ts-ignore
import heroIllustration from "../assets/images/academic_hero_1780732089022.png";

export default function LandingPage() {
  // Ensure we start at the top of the page on initial load and suppress anchor jumps
  useEffect(() => {
    // Disable browser scroll restoration to prevent jumps
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }

    if (window.location.hash) {
      window.history.replaceState(
        {},
        document.title,
        window.location.pathname
      );
    }
    
    const scrollToTop = () => {
      window.scrollTo(0, 0);
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    };

    // Forced immediate scroll to top
    scrollToTop();
    
    // Multiple backup scrolls to capture layout shifts as data loads
    const t1 = setTimeout(scrollToTop, 100);
    const t2 = setTimeout(scrollToTop, 800);
    const t3 = setTimeout(scrollToTop, 2000);

    return () => {
        if ('scrollRestoration' in window.history) {
            window.history.scrollRestoration = 'auto';
        }
        clearTimeout(t1);
        clearTimeout(t2);
        clearTimeout(t3);
    };
  }, []);

  // Mobile detection for chat widget
  const [isMobile, setIsMobile] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [hoveredMenuIdx, setHoveredMenuIdx] = useState<number | null>(null);
  const mobileLinks = [
    { href: "#", name: "Beranda", icon: Home },
    { href: "#services", name: "Jasa", icon: Briefcase },
    { href: "#testimonials", name: "Testimoni", icon: MessageSquare },
    { href: "#contact", name: "Kontak", icon: Phone },
  ];
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  // Interactive 3D tilt coordinate state & handlers
  const [coords, setCoords] = useState({ x: 0, y: 0 });
  const [isHoveringHero, setIsHoveringHero] = useState(false);

  const handleHeroMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (siteSettings.animationStyle !== "3d_tilt") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setCoords({ x, y });
  };

  // Theme state for Landing Page
  const [landingTheme, setLandingTheme] = useState<"light" | "dark">(() => {
    return (localStorage.getItem("landingTheme") as "light" | "dark") || "light";
  });

  const toggleLandingTheme = () => {
    const newTheme = landingTheme === "light" ? "dark" : "light";
    setLandingTheme(newTheme);
    localStorage.setItem("landingTheme", newTheme);
  };

  // Website Settings State
  const [siteSettings, setSiteSettings] = useState({
    websiteName: "JokiTugas Sikobae",
    logo: "spa",
    whatsapp: "085950077731",
    instagram: "sikobae.academic",
    email: "halo@sikobae.com",
    businessInfo: "Layanan Jasa Akademik Premium No. 1 di Indonesia. Solusi cepat, rapi, dan terpercaya untuk seluruh kebutuhan tugas perkuliahan, coding project, desain slide presentasi, dan media kreatif Anda.",
    heroTitle: "Bantu Tugasmu Tanpa Ribet",
    heroSubtitle: "Fokuskah pada hal yang penting. Biarkan asisten akademikmu menyelesaikan tugas makalah, coding project, presentasi, dan analisis data dengan jaminan review premium & kerahasiaan identitas 100%.",
    heroButtonText: "Pesan Sekarang",
    servicesTitle: "Jenis Jasa Kami",
    servicesSubtitle: "Kami menyediakan solusi komprehensif bagi segala kesulitan tugas kuliah Anda.",
    testimonialsTitle: "Apa Kata Mereka?",
    testimonialsSubtitle: "Lebih dari 1,000+ mahasiswa terdaftar puas dengan layanan konseling akademik kami.",
    ctaTitle: "Sudah Siap Menyelesaikan Tugasmu?",
    ctaDescription: "Jangan biarkan deadline merusak waktu malammu. Hubungi CS admin kami sekarang untuk mendapat penawaran terbaik.",
    ctaButtonText: "Chat WhatsApp Sekarang",
    stat1Value: "5,000+",
    stat1Label: "Order Selesai",
    stat2Value: "4.9/5",
    stat2Label: "Rating Kepuasan",
    animationStyle: "float",
    lastCommit: "Never Synced",
    lastCommitHash: ""
  });

  const loadSettings = () => {
    fetch("/api/settings")
      .then(r => r.json())
      .then(data => {
        if (data && data.websiteName) {
          setSiteSettings(prev => ({ ...prev, ...data }));
        }
      })
      .catch(e => console.error("Error loading settings", e));
  };

  // Database testimonials
  const [approvedTestimonials, setApprovedTestimonials] = useState<Testimonial[]>([]);
  
  // Dynamic Services Catalog state with deep fallback
  const [activeServices, setActiveServices] = useState<Service[]>([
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
  ]);

  const loadServices = () => {
    fetch("/api/services")
      .then(r => {
        if (!r.ok) throw new Error("Network response was not ok");
        return r.json();
      })
      .then(data => {
        if (Array.isArray(data) && data.length > 0) {
          const enabled = data.filter((s: any) => s.status === "enabled");
          if (enabled.length > 0) {
            setActiveServices(enabled);
          }
        }
      })
      .catch(e => console.error("Error loading services", e));
  };

  const handleKonsultasiDulu = (serviceTitle: string) => {
    const text = `Saya ingin konsultasi tentang layanan ${serviceTitle}`;
    setChatOpen(true);
    if (!clientName) {
      setPendingText(text);
      setPendingSource("fab");
    } else {
      handleSendFABMsg(text);
    }
  };
  
  // Testimoni Baru (Guest Submit/Publish)
  const [showTestimonialForm, setShowTestimonialForm] = useState(false);
  const [newTestimonialName, setNewTestimonialName] = useState("");
  const [newTestimonialRole, setNewTestimonialRole] = useState("");
  const [newTestimonialScore, setNewTestimonialScore] = useState(5);
  const [newTestimonialReview, setNewTestimonialReview] = useState("");
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [submitError, setSubmitError] = useState("");

  // Floating AI Chat state
  const [chatOpen, setChatOpen] = useState(false);
  const [session, setSession] = useState<ChatSession | null>(null);
  const [inputText, setInputText] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [showWelcomeBubble, setShowWelcomeBubble] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);

  // Scroll to top visibility check
  useEffect(() => {
    const handleScroll = () => {
      setShowScrollTop(window.scrollY > 400);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Proactive theme: Show welcome bubble after 5s
  useEffect(() => {
    const timer = setTimeout(() => {
      if (!chatOpen && !session) {
        setShowWelcomeBubble(true);
      }
    }, 5000);
    return () => clearTimeout(timer);
  }, [chatOpen, session]);

  // AI Consultation Flow State
  const [consultationStep, setConsultationStep] = useState(0);
  const [consultationData, setConsultationData] = useState({
    taskDescription: "",
    deadline: "",
    subject: "",
    difficulty: "",
    requirements: ""
  });
  const [showConsultationSummary, setShowConsultationSummary] = useState(false);

  // User Identity Profile Configuration
  const [clientName, setClientName] = useState<string>(() => localStorage.getItem("sikobae_client_name") || "");
  const [clientEmail, setClientEmail] = useState<string>(() => localStorage.getItem("sikobae_client_email") || "");
  const [showIdentityModal, setShowIdentityModal] = useState(false);
  const [pendingText, setPendingText] = useState("");
  const [pendingSource, setPendingSource] = useState<"fab" | "section">("fab");
  const [userNameInput, setUserNameInput] = useState("");
  const [userEmailInput, setUserEmailInput] = useState("");
  const [preRegisterMode, setPreRegisterMode] = useState<"ai_mode" | "waiting_admin">("ai_mode");

  const handleIdentitySubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!userNameInput.trim() || !userEmailInput.trim()) return;

    const realName = userNameInput.trim();
    const realEmail = userEmailInput.trim();

    localStorage.setItem("sikobae_client_name", realName);
    localStorage.setItem("sikobae_client_email", realEmail);
    setClientName(realName);
    setClientEmail(realEmail);
    setShowIdentityModal(false);

    const initText = pendingText || "Halo! Saya ingin konsultasi tugas.";
    setPendingText("");

    if (pendingSource === "section" && pendingText) {
      // Execute section message logic with real name
      const userMsg = { id: `su-${Date.now()}`, text: pendingText, sender: "user" as const, timestamp: getCurrentTime() };
      setSectionMessages(prev => [...prev, userMsg]);
      setSectionTyping(true);

      try {
        const initText = pendingText || "Halo! Saya ingin konsultasi tugas.";
        const tempSession = await initiateChatSession(initText, realName, realEmail);
        
        setConsultationData(prev => ({ ...prev, taskDescription: initText }));
        setConsultationStep(1);
        processConsultationStep(1, initText, tempSession);
        
        // Open the floating chat instead of staying in section for a better experience
        setChatOpen(true);
        setSectionTyping(false);
      } catch (e) {
        setSectionTyping(false);
      }
    } else {
      // FAB Chat Flow
      const initText = pendingText || "Halo! Saya ingin konsultasi tugas.";
      const active = await initiateChatSession(initText, realName, realEmail, preRegisterMode);
      if (active.status === "ai_mode") {
        setConsultationData(prev => ({ ...prev, taskDescription: initText }));
        setConsultationStep(1);
        processConsultationStep(1, initText, active);
      }
    }
  };
  
  // Quick reply prompt templates
  const [showQuickReplies, setShowQuickReplies] = useState(true);

  // Section chat preview state
  const [sectionMessages, setSectionMessages] = useState<any[]>([
    { id: "s-init", text: "Halo! Ada tugas yang bisa dibantu hari ini? 😊", sender: "ai", timestamp: "10:30 AM" },
    { id: "s-usr", text: "Saya butuh makalah sosiologi, deadline besok malam, bisa?", sender: "user", timestamp: "10:30 AM" }
  ]);
  const [sectionInput, setSectionInput] = useState("");
  const [sectionTyping, setSectionTyping] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const sectionEndRef = useRef<HTMLDivElement>(null);
  const isFirstRenderSectionChat = useRef(true);
  const isFirstRenderFABChat = useRef(true);

  const loadApprovedTestimonials = () => {
    fetch("/api/testimonials")
      .then(r => r.json())
      .then(data => {
        const approved = data.filter((t: Testimonial) => t.status === "approved");
        setApprovedTestimonials(approved);
      })
      .catch(e => console.error("Error loading testimonials", e));
  };

  // Fetch testimonies, services, and website settings on mount
  useEffect(() => {
    loadApprovedTestimonials();
    loadServices();
    loadSettings();

    // Auto-restore active chat session if it exists on server and in client browser storage
    const savedSessionId = localStorage.getItem("sikobae_active_session_id");
    if (savedSessionId) {
      fetch(`/api/chats/${savedSessionId}`)
        .then(res => {
          if (res.ok) return res.json();
          throw new Error("Session status not ok or removed on server");
        })
        .then(data => {
          if (data && data.id) {
            setSession(data);
            setShowQuickReplies(false);
          }
        })
        .catch(err => {
          console.warn("Restoring active support session failed:", err);
          localStorage.removeItem("sikobae_active_session_id");
        });
    }
  }, []);

  const handleSubmitTestimonial = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitError("");
    setSubmitSuccess(false);

    if (!newTestimonialName.trim() || !newTestimonialRole.trim() || !newTestimonialReview.trim()) {
      setSubmitError("Silakan isi nama lengkap, jurusan/prodi, dan pesan testimoni Anda.");
      return;
    }

    try {
      const response = await fetch("/api/testimonials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newTestimonialName.trim(),
          role: newTestimonialRole.trim(),
          score: newTestimonialScore,
          review: newTestimonialReview.trim(),
          approveImmediately: true
        })
      });

      if (!response.ok) {
        throw new Error("Gagal mengirimkan testimoni.");
      }

      await response.json();
      setSubmitSuccess(true);
      setNewTestimonialName("");
      setNewTestimonialRole("");
      setNewTestimonialScore(5);
      setNewTestimonialReview("");
      loadApprovedTestimonials();

      setTimeout(() => {
        setShowTestimonialForm(false);
        setSubmitSuccess(false);
      }, 2000);
    } catch (err: any) {
      setSubmitError(err.message || "Terjadi ralat ketika mempublikasikan masukan Anda.");
    }
  };

  // Sync scroll for chat FAB
  useEffect(() => {
    if (isFirstRenderFABChat.current) {
      isFirstRenderFABChat.current = false;
      return;
    }
    if (messagesEndRef.current && chatOpen) {
      messagesEndRef.current.scrollIntoView({ behavior: "auto", block: "nearest" });
    }
  }, [session?.messages, isTyping, chatOpen]);

  // Sync scroll for page content chat preview
  useEffect(() => {
    if (isFirstRenderSectionChat.current) {
      isFirstRenderSectionChat.current = false;
      return;
    }
    if (sectionEndRef.current) {
      sectionEndRef.current.scrollIntoView({ behavior: "auto", block: "nearest" });
    }
  }, [sectionMessages, sectionTyping]);

  // Real-time synchronization layer via WebSockets
  useEffect(() => {
    if (!session?.id) return;

    let ws: WebSocket | null = null;
    let reconnectTimeout: any = null;

    const connectWS = () => {
      const wsProtocol = window.location.protocol === "https:" ? "wss:" : "ws:";
      const wsUrl = `${wsProtocol}//${window.location.host}`;
      
      const socket = new WebSocket(wsUrl);
      ws = socket;

      socket.onopen = () => {
        // Register this session connection
        socket.send(JSON.stringify({
          type: "register",
          sessionId: session.id,
          isAdmin: false
        }));
      };

      socket.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);
          
          if (payload.type === "session_update" && payload.session?.id === session.id) {
            setSession(payload.session);
          } else if (payload.type === "typing" && payload.sessionId === session.id) {
            if (payload.sender === "admin") {
              setSession(prev => {
                if (!prev) return prev;
                return {
                  ...prev,
                  isAdminTyping: !!payload.isTyping
                };
              });
            }
          }
        } catch (e) {
          console.error("WS error parsing message", e);
        }
      };

      socket.onclose = () => {
        reconnectTimeout = setTimeout(connectWS, 3050);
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
  }, [session?.id]);

  // Helper: Format Time
  const getCurrentTime = () => {
    const d = new Date();
    let hours = d.getHours();
    let minutes: any = d.getMinutes();
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12;
    hours = hours ? hours : 12;
    minutes = minutes < 10 ? '0' + minutes : minutes;
    return `${hours}:${minutes} ${ampm}`;
  };

  // Helper init chat-session
  const initiateChatSession = async (initialText: string, customName?: string, customEmail?: string, initialStatus?: "ai_mode" | "waiting_admin") => {
    const finalName = customName || clientName || "Student Guest";
    const finalEmail = customEmail || clientEmail || "guest@sikobae.edu";
    const statusParam = initialStatus || "ai_mode";
    
    try {
      const response = await fetch("/api/chats/initiate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userName: finalName,
          userEmail: finalEmail,
          initialMessage: initialText,
          status: statusParam,
          requestType: initialText.toLowerCase().includes("laravel") || initialText.toLowerCase().includes("web")
            ? "Web Development (Laravel)" 
            : "Academic Advisory"
        })
      });
      const data = await response.json();
      setSession(data);
      setShowQuickReplies(false);
      localStorage.setItem("sikobae_active_session_id", data.id);
      return data;
    } catch (e) {
      console.error(e);
      // Client-side fallback if server offline
      const tempId = `chat-${Date.now()}`;
      const fallback: ChatSession = {
        id: tempId,
        userName: finalName,
        userEmail: finalEmail,
        lastMessage: initialText,
        requestType: "Academic Advisory",
        status: statusParam,
        timestamp: getCurrentTime(),
        dateStr: new Date().toISOString(),
        messages: [
          { id: "m-init", text: "Chat started", sender: "system", timestamp: getCurrentTime() },
          ...(statusParam === "waiting_admin" ? [
            { id: "m-sys-contact", text: "User requested human admin takeover.", sender: "system" as any, timestamp: getCurrentTime() },
            { id: "m-sys-alert", text: "🔴 Sedang menghubungi admin... Mohon tunggu beberapa saat.", sender: "system" as any, timestamp: getCurrentTime() }
          ] : []),
          { id: "m-user-1", text: initialText, sender: "user", timestamp: getCurrentTime() }
        ]
      };
      setSession(fallback);
      setShowQuickReplies(false);
      localStorage.setItem("sikobae_active_session_id", tempId);
      return fallback;
    }
  };

  const handleResetChatSession = () => {
    setSession(null);
    setConsultationStep(0);
    setShowConsultationSummary(false);
    setShowQuickReplies(true);
    localStorage.removeItem("sikobae_active_session_id");
  };

  // Trigger server-side Gemini reply
  const triggerAIReply = async (activeSession: ChatSession) => {
    setIsTyping(true);
    try {
      const response = await fetch(`/api/chats/${activeSession.id}/ai-reply`, {
        method: "POST"
      });
      const data = await response.json();
      setSession(data.session);
    } catch (e) {
      console.error(e);
      // Fallback response with delay
      setTimeout(() => {
        const fallbackMsg: ChatMessage = {
          id: `msg-fallback-${Date.now()}`,
          text: "Halo! Saya asisten Sikobae. Tim ahli kami siap membantu Anda menyelesaikan tugas ini secara tuntas dengan jaminan kualitas terbaik. Hubungi admin untuk detail pemesanan ya! 😊",
          sender: "ai",
          timestamp: getCurrentTime()
        };
        setSession(prev => {
          if (!prev) return prev;
          const updated = { ...prev };
          updated.messages = [...updated.messages, fallbackMsg];
          updated.lastMessage = fallbackMsg.text;
          return updated;
        });
      }, 1000);
    } finally {
      setIsTyping(false);
    }
  };

  // Initiate message in Section Chat
  const handleSendSectionMsg = async () => {
    const text = sectionInput.trim();
    if (!text) return;
    setSectionInput("");

    if (!clientName) {
      setPendingText(text);
      setPendingSource("section");
      setShowIdentityModal(true);
      return;
    }

    // Add user message to preview list
    const userMsg = { id: `su-${Date.now()}`, text, sender: "user", timestamp: getCurrentTime() };
    setSectionMessages(prev => [...prev, userMsg]);
    setSectionTyping(true);

    try {
      // Auto register to active chat support so admins can notice
      const tempSession = await initiateChatSession(text);
      
      // Redirect to main FAB chat for the multi-step flow
      setChatOpen(true);
      setConsultationData(prev => ({ ...prev, taskDescription: text }));
      setConsultationStep(1);
      processConsultationStep(1, text, tempSession);
      setSectionTyping(false);

    } catch (e) {
      setSectionTyping(false);
    }
  };

  const [typingTimer, setTypingTimer] = useState<any>(null);

  const registerUserTyping = (isTypingState: boolean) => {
    if (!session?.id) return;
    fetch(`/api/chats/${session.id}/typing`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isTyping: isTypingState, sender: "user" })
    }).catch(() => {});
  };

  const handleInputChange = (val: string) => {
    setInputText(val);
    if (!session?.id) return;
    if (!typingTimer) {
      registerUserTyping(true);
    } else {
      clearTimeout(typingTimer);
    }
    const timer = setTimeout(() => {
      registerUserTyping(false);
      setTypingTimer(null);
    }, 2000);
    setTypingTimer(timer);
  };

  // SEND FAB MESSAGE
  const handleSendFABMsg = async (customText?: string) => {
    const text = (customText || inputText).trim();
    if (!text) return;
    setInputText("");

    if (typingTimer) {
      clearTimeout(typingTimer);
      setTypingTimer(null);
    }
    registerUserTyping(false);

    if (!clientName) {
      setPendingText(text);
      setPendingSource("fab");
      setShowIdentityModal(true);
      return;
    }

    if (!session) {
      // Start thread with consultation flow step 0
      const initSession = await initiateChatSession(text);
      if (initSession.status === "ai_mode") {
        setConsultationData(prev => ({ ...prev, taskDescription: text }));
        setConsultationStep(1);
        processConsultationStep(1, text, initSession);
      }
    } else {
      // Append text
      try {
        const msgRes = await fetch(`/api/chats/${session.id}/messages`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text, sender: "user" })
        });
        const updated = await msgRes.json();
        setSession(updated);
        
        if (updated.status === "ai_mode") {
          const nextStep = consultationStep + 1;
          setConsultationStep(nextStep);
          processConsultationStep(nextStep, text, updated);
        }
      } catch (e) {
        // Fallback or handle error
      }
    }
  };

  const processConsultationStep = async (step: number, userInput: string, currentSession: ChatSession) => {
    setIsTyping(true);
    let aiText = "";

    const data = { ...consultationData };
    if (step === 1) data.taskDescription = userInput;
    else if (step === 2) data.deadline = userInput;
    else if (step === 3) data.subject = userInput;
    else if (step === 4) data.difficulty = userInput;
    else if (step === 5) data.requirements = userInput;
    setConsultationData(data);

    // AI logic state machine for consultation
    if (step === 1) {
      aiText = `Halo Kak ${clientName}! Siap, tugas asisten Sikobae akan mengevaluasi permintaan Kakak. Untuk memudahkan Admin, kapan **Deadline** tugas ini harus dikumpulkan? (e.g., Besok Pagi, 3 Hari Lagi, atau Tanggal Spesifik)`;
    } else if (step === 2) {
      aiText = `Diterima. Untuk **Mata Kuliah / Subjek** apa tugas ini dikerjakan? (e.g. Akuntansi Biaya, Algoritma, atau Hukum Perdata)`;
    } else if (step === 3) {
      aiText = `Oke, subjek ${userInput} sudah tercatat. Seberapa **Sulit** tugas ini menurut Kakak? (Mudah / Sedang / Sangat Rumit)`;
    } else if (step === 4) {
      aiText = `Terakhir, apakah ada **Instruksi Tambahan** khusus dari dosen? Jika ada file pendamping, nanti bisa dikirim ke Admin CS. Silakan ketik detailnya di sini, Kak.`;
    } else if (step === 5) {
      // Finalizing consultation
      setIsTyping(false);
      setShowConsultationSummary(true);
      return;
    }

    try {
      const response = await fetch(`/api/chats/${currentSession.id}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: aiText, sender: "ai" })
      });
      const updated = await response.json();
      setSession(updated);
    } catch (e) {
      // Fallback
    } finally {
      setIsTyping(false);
    }
  };

  const getPriceEstimate = () => {
    // Basic heuristic: match keyword in description to services min/max price
    const desc = consultationData.taskDescription.toLowerCase();
    const sub = consultationData.subject.toLowerCase();
    
    let matchedService = activeServices.find(s => 
      desc.includes(s.title.toLowerCase()) || 
      sub.includes(s.title.toLowerCase())
    );

    if (!matchedService) {
        if (desc.includes("coding") || desc.includes("web") || desc.includes("program")) matchedService = activeServices.find(s => s.id === "srv-2");
        else if (desc.includes("presentasi") || desc.includes("ppt")) matchedService = activeServices.find(s => s.id === "srv-3");
        else if (desc.includes("desain") || desc.includes("logo")) matchedService = activeServices.find(s => s.id === "srv-4");
        else matchedService = activeServices.find(s => s.id === "srv-1");
    }

    if (matchedService) {
        return `Rp ${matchedService.minPrice?.toLocaleString("id")} - Rp ${matchedService.maxPrice?.toLocaleString("id")}`;
    }
    return "Rp 25.000 - Rp 500.000+";
  };

  // Request Handoff directly (Hubungi Admin)
  const handleForceHandoff = async () => {
    if (!session) return;
    try {
      const response = await fetch(`/api/chats/${session.id}/contact-admin`, { method: "POST" });
      const updated = await response.json();
      setSession(updated);
    } catch (e) {
      const sysHandoff: ChatMessage = {
        id: `sys-h-${Date.now()}`,
        text: "Connected with an administrator. Please wait a second for human assistance.",
        sender: "system",
        timestamp: getCurrentTime()
      };
      setSession(prev => prev ? { ...prev, status: "waiting_admin", messages: [...prev.messages, sysHandoff] } : prev);
    }
  };

  // Safe formatting helpers for site settings links to prevent startsWith/replace exceptions
  const safeWhatsapp = siteSettings.whatsapp || "";
  const safeInstagram = siteSettings.instagram || "";
  const cleanWhatsapp = safeWhatsapp.replace(/\D/g, "");
  const formattedWhatsapp = cleanWhatsapp.startsWith("0") ? "62" + cleanWhatsapp.slice(1) : (cleanWhatsapp || "6285950077731");
  const formattedInstagram = safeInstagram.replace(/^@/, "");

  return (
    <div className={`cloud-bg min-h-screen relative flex flex-col font-sans ${landingTheme === "light" ? "landing-light text-[#0F172A]" : "landing-dark text-white"}`}>
      
      {/* ══════════ TOP BAR ══════════ */}
      <nav className="nav-glass sticky top-0 w-full z-50 border-b border-white/40 shadow-sm transition-all duration-300">
        <div className="w-full max-w-screen-2xl mx-auto px-6 md:px-12 py-3.5 flex justify-between items-center text-on-surface">
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            whileHover={{ scale: 1.05 }}
            className="flex items-center gap-2 group cursor-pointer"
          >
            {siteSettings.logo && (siteSettings.logo.startsWith("data:") || siteSettings.logo.startsWith("http")) ? (
              <img 
                src={siteSettings.logo} 
                alt="Logo" 
                className="h-8 max-w-[124px] object-contain rounded-lg transition-transform duration-300 group-hover:scale-105"
                referrerPolicy="no-referrer"
              />
            ) : (
              <span className="plane-icon text-2xl group-hover:rotate-12 transition-transform duration-300">✈️</span>
            )}
            <span className="font-display font-extrabold text-lg md:text-xl lg:text-2xl bg-gradient-to-r from-primary to-secondary bg-clip-text text-transparent">
              {siteSettings.websiteName}
            </span>
          </motion.div>
          
          {/* Desktop & Laptop Navigation (1024px+) */}
          <div className="hidden lg:flex items-center gap-6">
            <a href="#" className="text-primary font-semibold border-b-2 border-primary pb-0.5 text-sm">Beranda</a>
            <a href="#services" className="text-on-surface-variant hover:text-primary transition text-sm">Jasa</a>
            <a href="#testimonials" className="text-on-surface-variant hover:text-primary transition text-sm">Testimoni</a>
            <a href="#contact" className="text-on-surface-variant hover:text-primary transition text-sm">Kontak</a>
            
            <button
              onClick={toggleLandingTheme}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border transition-all duration-350 text-xs font-semibold cursor-pointer ${
                landingTheme === "light"
                  ? "border-[#c1c7d3] hover:bg-slate-100/50 text-slate-800"
                  : "border-slate-700 hover:bg-slate-800 text-white"
              }`}
            >
              {landingTheme === "light" ? (
                <>
                  <span className="material-symbols-outlined text-[17px] text-amber-500 font-extrabold select-none">light_mode</span>
                  <span className="text-[11px] font-bold">☀️ Light</span>
                </>
              ) : (
                <>
                  <span className="material-symbols-outlined text-[17px] text-[#60a5fa] font-extrabold select-none">dark_mode</span>
                  <span className="text-[11px] font-bold">🌙 Dark</span>
                </>
              )}
            </button>

            <a 
              href="https://github.com"
              target="_blank"
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full border transition-all duration-350 text-xs font-semibold cursor-pointer ${
                landingTheme === "light"
                  ? "border-[#c1c7d3] hover:bg-slate-100/50 text-slate-800"
                  : "border-slate-700 hover:bg-slate-800 text-white"
              }`}
            >
              <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/></svg>
              <span>GitHub</span>
            </a>

            <a 
              href={`https://wa.me/${formattedWhatsapp}`} 
              target="_blank" 
              referrerPolicy="no-referrer"
              className="bg-gradient-to-r from-primary to-secondary text-white px-5 py-2 rounded-full text-sm font-semibold shadow-md hover:shadow-xl transition hover:scale-105 btn-glow"
            >
              {siteSettings.heroButtonText}
            </a>
          </div>
          
          {/* Tablet & Mobile Navigation Header (Below 1024px) */}
          <div className="flex lg:hidden items-center gap-2">
            <button
              onClick={toggleLandingTheme}
              className={`flex items-center justify-center w-8 h-8 rounded-full border transition-all ${
                landingTheme === "light"
                  ? "border-[#c1c7d3] hover:bg-slate-100"
                  : "border-slate-700 hover:bg-slate-800"
              }`}
            >
              {landingTheme === "light" ? (
                <span className="material-symbols-outlined text-amber-500 font-bold text-[18px]">light_mode</span>
              ) : (
                <span className="material-symbols-outlined text-[#60a5fa] font-bold text-[18px]">dark_mode</span>
              )}
            </button>

            {/* Mobile Hamburger toggle */}
            <button 
              onClick={() => setIsMobileMenuOpen(true)}
              className="lg:hidden p-2 text-on-surface-variant hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg cursor-pointer flex items-center justify-center transition-colors"
            >
              <span className="material-symbols-outlined">menu</span>
            </button>
          </div>
        </div>

        {/* Mobile Menu Slide Sheet */}
        <AnimatePresence>
          {isMobileMenuOpen && (
            <>
              {/* Backdrop Blur Overlay */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsMobileMenuOpen(false)}
                className="fixed inset-0 bg-slate-950/60 backdrop-blur-md z-[145] lg:hidden"
              />

              {/* Sidebar Menu Sliding Drawer */}
              <motion.div
                initial={{ x: "100%" }}
                animate={{ x: 0 }}
                exit={{ x: "100%" }}
                transition={{ type: "spring", damping: 25, stiffness: 220 }}
                className="fixed top-0 bottom-0 right-0 w-[300px] sm:w-[320px] bg-white/95 dark:bg-[#0c1322]/95 backdrop-blur-xl z-[150] shadow-2xl border-l border-slate-200/40 dark:border-slate-800/40 flex flex-col p-6 lg:hidden"
              >
                {/* Header */}
                <div className="flex justify-between items-center mb-8 border-b border-slate-150/80 dark:border-slate-800/60 pb-5 select-none">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-primary to-secondary flex items-center justify-center text-white shadow-md">
                      <Sparkles className="w-4.5 h-4.5 animate-pulse" />
                    </div>
                    <span className="font-display font-extrabold text-lg bg-gradient-to-r from-slate-900 to-slate-700 dark:from-white dark:to-slate-300 bg-clip-text text-transparent">
                      Sikobae Menu
                    </span>
                  </div>
                  <button 
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="p-2 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-850 rounded-full flex items-center justify-center transition-all cursor-pointer hover:rotate-90 duration-300 font-bold"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                
                {/* Navigation Links with stagger */}
                <div className="flex flex-col gap-2 relative">
                  {mobileLinks.map((link, idx) => {
                    const LinkIcon = link.icon;
                    const isHovered = hoveredMenuIdx === idx;
                    return (
                      <motion.div
                        key={link.name}
                        initial={{ opacity: 0, x: 25 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: idx * 0.06 }}
                        className="relative"
                        onMouseEnter={() => setHoveredMenuIdx(idx)}
                        onMouseLeave={() => setHoveredMenuIdx(null)}
                      >
                        <a 
                          href={link.href} 
                          onClick={() => setIsMobileMenuOpen(false)} 
                          className="relative z-10 w-full px-4 py-3.5 rounded-xl flex items-center justify-between group transition-all"
                        >
                          <div className="flex items-center gap-4">
                            {/* Accent indicator glow left border */}
                            <div className={`absolute left-0 top-1/4 bottom-1/4 w-1 rounded-r bg-primary transition-all duration-300 origin-left scale-y-0 ${isHovered ? 'scale-y-100 opacity-100' : 'opacity-0'}`} />
                            
                            <div className={`p-2 rounded-lg transition-all duration-300 ${
                              isHovered 
                                ? "bg-primary/20 text-primary scale-110 shadow-[0_0_15px_rgba(var(--color-primary-rgb),0.2)]" 
                                : "bg-slate-100 dark:bg-slate-850 text-slate-500 dark:text-slate-400"
                            }`}>
                              <LinkIcon className="w-4.5 h-4.5" />
                            </div>
                            <span className={`font-semibold text-sm transition-all duration-300 ${
                              isHovered
                                ? "text-primary translate-x-1 font-bold"
                                : "text-slate-700 dark:text-slate-300"
                            }`}>
                              {link.name}
                            </span>
                          </div>
                          
                          <ChevronRight className={`w-4 h-4 transition-all duration-300 ${
                            isHovered 
                              ? "text-primary translate-x-0.5 opacity-100" 
                              : "text-slate-400 dark:text-slate-500 opacity-60"
                          }`} />
                        </a>

                        {/* Premium mobile background hover highlight capsule */}
                        <AnimatePresence>
                          {isHovered && (
                            <motion.div
                              layoutId="mobileMenuHover"
                              initial={{ opacity: 0, scale: 0.95 }}
                              animate={{ opacity: 1, scale: 1 }}
                              exit={{ opacity: 0 }}
                              transition={{ type: "spring", stiffness: 350, damping: 25 }}
                              className="absolute inset-0 bg-slate-100/60 dark:bg-slate-850/60 rounded-xl pointer-events-none z-0"
                            />
                          )}
                        </AnimatePresence>
                      </motion.div>
                    );
                  })}
                </div>

                {/* Bottom CTA Button */}
                <div className="mt-auto pb-6">
                  <motion.a 
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.3 }}
                    href={`https://wa.me/${formattedWhatsapp}`} 
                    target="_blank"
                    referrerPolicy="no-referrer"
                    className="relative w-full overflow-hidden bg-gradient-to-r from-primary via-[#4f46e5] to-secondary text-white py-4 rounded-xl font-bold flex items-center justify-center gap-2 shadow-[0_4px_20px_rgba(59,130,246,0.3)] hover:shadow-[0_10px_30px_rgba(59,130,246,0.5)] active:scale-[0.98] transition-all group duration-300 cursor-pointer"
                  >
                    {/* Pulsing light effect */}
                    <span className="absolute inset-0 bg-white/10 rounded-xl opacity-0 group-hover:opacity-100 group-hover:scale-105 transition-all duration-500 pointer-events-none" />
                    
                    {/* Linear swipe shimmer accent */}
                    <span className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/20 to-white/0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000 ease-in-out pointer-events-none" />
                    
                    <MessageCircle className="w-5 h-5 group-hover:scale-110 group-hover:rotate-12 transition-transform duration-300" /> 
                    <span className="tracking-wide">{siteSettings.heroButtonText}</span>
                  </motion.a>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </nav>

      {/* ══════════ HERO SECTION ══════════ */}
      <section id="hero-section" className="w-full max-w-screen-2xl mx-auto px-6 md:px-12 pt-8 md:pt-16 pb-12 md:pb-20">
        <div className="flex flex-col lg:grid lg:grid-cols-[48%_52%] gap-12 lg:gap-16 items-center">
          <div className="text-left animate-fade-in order-1">
            <div className="inline-flex items-center gap-2 bg-primary/10 px-4 py-1.5 rounded-full text-xs md:text-sm border border-primary/20 mb-6 text-primary font-bold">
              <span className="animate-pulse">✨</span> Solusi Jasa Akademik Terpercaya
            </div>
            
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-display font-extrabold leading-[1.1] text-on-surface tracking-tight">
              {siteSettings.heroTitle}
            </h1>
            
            <p className="text-base md:text-lg lg:text-xl text-on-surface-variant max-w-xl mt-6 leading-relaxed opacity-90">
              {siteSettings.heroSubtitle}
            </p>
            
            <div className="flex flex-wrap gap-4 mt-10">
              <a 
                href={`https://wa.me/${formattedWhatsapp}`} 
                target="_blank"
                referrerPolicy="no-referrer"
                className="w-full sm:w-auto bg-gradient-to-r from-primary to-secondary text-white px-8 py-4 rounded-full text-base font-bold shadow-xl flex items-center justify-center gap-2 hover:scale-105 transition-all duration-300 btn-glow group"
              >
                {siteSettings.heroButtonText}
                <span className="material-symbols-outlined text-lg group-hover:translate-x-1 transition-transform">chat</span>
              </a>
              <a href="#services" className="w-full sm:w-auto glass-panel px-8 py-4 rounded-full text-base font-bold hover:bg-surface-variant transition text-on-surface flex justify-center items-center border border-on-surface/10">
                Eksplor Layanan
              </a>
            </div>
            
            <div className="flex items-center gap-10 pt-10 mt-10 border-t border-on-surface/10 justify-between lg:justify-start">
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                whileHover={{ scale: 1.05 }}
                transition={{ type: "spring", stiffness: 400, damping: 10 }}
                className="cursor-pointer group"
              >
                <p className="text-3xl lg:text-4xl font-display font-extrabold text-primary group-hover:text-secondary transition-colors duration-300">
                  {siteSettings.stat1Value || "5,000+"}
                </p>
                <p className="text-xs md:text-sm text-on-surface-variant uppercase tracking-widest font-bold opacity-70 group-hover:opacity-100 transition-opacity">
                  {siteSettings.stat1Label || "Order Selesai"}
                </p>
              </motion.div>
              <div className="w-px h-10 bg-on-surface/10 hidden sm:block"></div>
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                whileHover={{ scale: 1.05 }}
                transition={{ type: "spring", stiffness: 400, damping: 10, delay: 0.15 }}
                className="cursor-pointer group"
              >
                <p className="text-3xl lg:text-4xl font-display font-extrabold text-primary group-hover:text-secondary transition-colors duration-300">
                  {siteSettings.stat2Value || "4.9/5"}
                </p>
                <p className="text-xs md:text-sm text-on-surface-variant uppercase tracking-widest font-bold opacity-70 group-hover:opacity-100 transition-opacity">
                  {siteSettings.stat2Label || "Rating Kepuasan"}
                </p>
              </motion.div>
            </div>
          </div>

          <div 
            className="relative w-full h-[300px] sm:h-[400px] lg:h-[500px] flex justify-center items-center order-2 cursor-pointer select-none"
            onMouseMove={handleHeroMouseMove}
            onMouseEnter={() => setIsHoveringHero(true)}
            onMouseLeave={() => {
              setIsHoveringHero(false);
              setCoords({ x: 0, y: 0 });
            }}
          >
            {/* Conditional Glow Background */}
            <div className={`absolute inset-0 bg-primary/5 rounded-full blur-[100px] -z-10 ${siteSettings.animationStyle === "glow" ? "animate-pulse" : ""}`}></div>
            
            {/* 1. Glow Ambient Interactive Particles */}
            {siteSettings.animationStyle === "glow" && (
              <div className="absolute inset-0 overflow-hidden pointer-events-none -z-10">
                <motion.div
                  className="absolute w-[350px] h-[350px] rounded-full bg-primary/20 blur-[100px]"
                  style={{ left: "15%", top: "10%" }}
                  animate={{
                    scale: [1, 1.25, 1],
                    opacity: [0.3, 0.6, 0.3],
                    x: [0, 40, 0],
                    y: [0, -30, 0]
                  }}
                  transition={{
                    duration: 7,
                    repeat: Infinity,
                    ease: "easeInOut"
                  }}
                />
                <motion.div
                  className="absolute w-[300px] h-[300px] rounded-full bg-secondary/15 blur-[90px]"
                  style={{ right: "10%", bottom: "10%" }}
                  animate={{
                    scale: [1.1, 0.9, 1.1],
                    opacity: [0.4, 0.7, 0.4],
                    x: [0, -30, 0],
                    y: [0, 20, 0]
                  }}
                  transition={{
                    duration: 9,
                    repeat: Infinity,
                    ease: "easeInOut",
                    delay: 1.5
                  }}
                />
                {[...Array(6)].map((_, i) => (
                  <motion.span
                    key={i}
                    className="absolute material-symbols-outlined text-yellow-400 text-sm select-none"
                    style={{
                      left: `${15 + (i * 13) % 70}%`,
                      top: `${10 + (i * 17) % 80}%`,
                    }}
                    animate={{
                      scale: [0.5, 1.3, 0.5],
                      opacity: [0.2, 1, 0.2],
                    }}
                    transition={{
                      duration: 2 + i,
                      repeat: Infinity,
                      ease: "easeInOut",
                      delay: i * 0.4,
                    }}
                  >
                    sparkles
                  </motion.span>
                ))}
              </div>
            )}

            {/* 2. Floating Particles Background */}
            {siteSettings.animationStyle === "particles" && (
              <div className="absolute inset-0 overflow-hidden pointer-events-none -z-10">
                {[
                  { icon: "menu_book", size: "text-lg", left: "10%", top: "20%", delay: 0 },
                  { icon: "code", size: "text-xl", left: "80%", top: "15%", delay: 0.5 },
                  { icon: "star", size: "text-base text-yellow-400", left: "15%", top: "70%", delay: 1 },
                  { icon: "architecture", size: "text-lg", left: "75%", top: "65%", delay: 1.5 },
                  { icon: "edit", size: "text-sm", left: "45%", top: "10%", delay: 2 },
                  { icon: "school", size: "text-2xl", left: "85%", top: "45%", delay: 2.5 },
                  { icon: "history_edu", size: "text-md", left: "5%", top: "40%", delay: 3 },
                  { icon: "workspace_premium", size: "text-lg text-amber-500", left: "50%", top: "80%", delay: 3.5 }
                ].map((p, i) => (
                  <motion.span
                    key={i}
                    className="absolute material-symbols-outlined text-primary/20 select-none pointer-events-none"
                    style={{ left: p.left, top: p.top }}
                    animate={{
                      y: [0, -35, 0],
                      x: [0, 15, 0],
                      rotate: [0, 360],
                      opacity: [0.2, 0.6, 0.2],
                    }}
                    transition={{
                      duration: 6 + (i % 3) * 2,
                      repeat: Infinity,
                      delay: p.delay,
                      ease: "easeInOut",
                    }}
                  >
                    {p.icon}
                  </motion.span>
                ))}
              </div>
            )}

            {/* Main Illustration Image with conditional animation styles */}
            <motion.img 
              src={heroIllustration}
              alt="Hero illustration of a smart academic student working seamlessly" 
              className={`w-full h-full object-contain drop-shadow-3xl z-10 ${
                siteSettings.animationStyle === "float" || siteSettings.animationStyle === "particles" ? "animate-float" : ""
              }`}
              style={
                siteSettings.animationStyle === "3d_tilt" && isHoveringHero
                  ? {
                      transform: `perspective(1000px) rotateY(${coords.x * 24}deg) rotateX(${coords.y * -24}deg) scale3d(1.04, 1.04, 1.04)`,
                      transition: "transform 0.1s ease-out",
                    }
                  : undefined
              }
              animate={
                siteSettings.animationStyle === "bounce"
                  ? { scale: [1, 1.05, 0.98, 1.02, 1], rotate: [0, 1.5, -1.5, 0.7, 0] }
                  : siteSettings.animationStyle === "glow"
                  ? { filter: ["drop-shadow(0 10px 20px rgba(0,96,172,0.15))", "drop-shadow(0 15px 35px rgba(0,96,172,0.35))", "drop-shadow(0 10px 20px rgba(0,96,172,0.15))"] }
                  : undefined
              }
              transition={
                siteSettings.animationStyle === "bounce"
                  ? { type: "spring", stiffness: 140, damping: 10, repeat: Infinity, repeatDelay: 5 }
                  : siteSettings.animationStyle === "glow"
                  ? { duration: 4, repeat: Infinity, ease: "easeInOut" }
                  : undefined
              }
              decoding="async"
              referrerPolicy="no-referrer"
            />
            
            {/* Sticker Badge 1: Makalah */}
            <motion.div 
              className="absolute top-2 md:top-6 left-0 glass-panel px-3 md:px-4 py-1.5 md:py-2 rounded-xl md:rounded-2xl flex items-center gap-2 z-20 shadow-lg scale-90 md:scale-100 cursor-pointer"
              whileHover={{ scale: 1.15, rotate: 3 }}
              animate={
                siteSettings.animationStyle === "bounce"
                  ? { y: [0, -15, 0], rotate: [0, 5, -5, 0] }
                  : siteSettings.animationStyle === "glow"
                  ? { y: [0, -4, 0], boxShadow: ["0 10px 15px rgba(0,0,0,0.1)", "0 15px 30px rgba(0,96,172,0.25)", "0 10px 15px rgba(0,0,0,0.1)"] }
                  : { y: [0, -8, 0] }
              }
              transition={{
                duration: siteSettings.animationStyle === "bounce" ? 3.5 : 4,
                repeat: Infinity,
                ease: "easeInOut"
              }}
            >
              <div className="bg-[#d0e4ff] p-1 md:p-1.5 rounded-full"><span className="material-symbols-outlined text-primary text-[12px] md:text-sm">menu_book</span></div>
              <span className="text-[10px] md:text-sm font-semibold text-on-surface">📚 Makalah</span>
            </motion.div>
            
            {/* Sticker Badge 2: Coding */}
            <motion.div 
              className="absolute bottom-6 md:bottom-12 left-2 md:left-4 glass-panel px-3 md:px-4 py-1.5 md:py-2 rounded-xl md:rounded-2xl flex items-center gap-2 z-20 shadow-lg scale-90 md:scale-100 cursor-pointer"
              whileHover={{ scale: 1.15, rotate: -3 }}
              animate={
                siteSettings.animationStyle === "bounce"
                  ? { y: [0, -12, 0], rotate: [0, -4, 4, 0] }
                  : siteSettings.animationStyle === "glow"
                  ? { y: [0, -4, 0], boxShadow: ["0 10px 15px rgba(0,0,0,0.1)", "0 15px 30px rgba(0,96,172,0.25)", "0 10px 15px rgba(0,0,0,0.1)"] }
                  : { y: [0, -10, 0] }
              }
              transition={{
                duration: siteSettings.animationStyle === "bounce" ? 3.2 : 4.5,
                repeat: Infinity,
                ease: "easeInOut",
                delay: 0.5
              }}
            >
              <div className="bg-[#d4e3ff] p-1 md:p-1.5 rounded-full"><span className="material-symbols-outlined text-primary text-[12px] md:text-sm">code</span></div>
              <span className="text-[10px] md:text-sm font-semibold text-on-surface">💻 Coding</span>
            </motion.div>
            
            {/* Sticker Badge 3: Presentasi */}
            <motion.div 
              className="absolute top-1/3 right-0 glass-panel px-3 md:px-4 py-1.5 md:py-2 rounded-xl md:rounded-2xl flex items-center gap-2 z-20 shadow-lg scale-90 md:scale-100 cursor-pointer"
              whileHover={{ scale: 1.15, rotate: 2 }}
              animate={
                siteSettings.animationStyle === "bounce"
                  ? { y: [0, -18, 0], rotate: [0, 3, -3, 0] }
                  : siteSettings.animationStyle === "glow"
                  ? { y: [0, -4, 0], boxShadow: ["0 10px 15px rgba(0,0,0,0.1)", "0 15px 30px rgba(0,96,172,0.25)", "0 10px 15px rgba(0,0,0,0.1)"] }
                  : { y: [0, -12, 0] }
              }
              transition={{
                duration: siteSettings.animationStyle === "bounce" ? 3.8 : 5,
                repeat: Infinity,
                ease: "easeInOut",
                delay: 1
              }}
            >
              <div className="bg-[#ffdea4] p-1 md:p-1.5 rounded-full"><span className="material-symbols-outlined text-[#7b5800] text-[12px] md:text-sm">monitoring</span></div>
              <span className="text-[10px] md:text-sm font-semibold text-on-surface">📊 Presentasi</span>
            </motion.div>
          </div>
        </div>
      </section>

      <section id="services" className="w-full max-w-screen-2xl mx-auto px-6 md:px-12 py-16 md:py-28">
        <div className="text-center mb-16 md:mb-20">
          <h2 className="text-4xl md:text-5xl font-display font-extrabold text-on-surface tracking-tight">{siteSettings.servicesTitle}</h2>
          <p className="text-on-surface-variant mt-4 max-w-2xl mx-auto text-base md:text-lg leading-relaxed opacity-90">{siteSettings.servicesSubtitle}</p>
        </div>
        
        <motion.div 
          initial="hidden"
          animate="show"
          variants={{
            hidden: { opacity: 0 },
            show: {
              opacity: 1,
              transition: {
                staggerChildren: 0.1
              }
            }
          }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-4 gap-6 md:gap-10"
        >
          {activeServices.map((service, index) => {
            const bgs = [
              "bg-[#d0e4ff] text-primary", 
              "bg-[#d4e3ff] text-primary", 
              "bg-[#ffdea4] text-[#7b5800]", 
              "bg-[#e6e8ef] text-on-surface"
            ];
            const bgClass = bgs[index % bgs.length];
            
            return (
              <motion.div 
                key={service.id} 
                variants={{
                  hidden: { opacity: 0, scale: 0.9, y: 20 },
                  show: { opacity: 1, scale: 1, y: 0, transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] } }
                }}
                whileHover={{ y: -8, transition: { duration: 0.2 } }}
                className="glass-panel rounded-3xl p-6 flex flex-col card-hover group"
              >
                <div className={`${bgClass} w-12 h-12 rounded-full flex items-center justify-center mb-5 group-hover:scale-110 transition duration-300`}>
                  <span className="material-symbols-outlined text-2xl">{service.icon}</span>
                </div>
                <h3 className="text-xl font-display font-bold text-on-surface mb-1">{service.title}</h3>
                <div className="flex items-center gap-1.5 mb-3 text-emerald-600 font-bold bg-emerald-50 self-start px-2.5 py-1 rounded-lg border border-emerald-100">
                  <span className="material-symbols-outlined text-[15px]">payments</span>
                  <span className="text-[11px] uppercase tracking-wider">Mulai From</span>
                  <span className="text-[11px]">Rp {service.minPrice?.toLocaleString("id")}</span>
                </div>
                {service.description && (
                  <p className="text-xs text-on-surface-variant mb-4 leading-relaxed line-clamp-3">
                    {service.description}
                  </p>
                )}
                {service.features && service.features.length > 0 && (
                  <ul className="space-y-2 flex-1 mb-6 text-on-surface-variant text-xs">
                    {service.features.map((feat, idx) => (
                      <li key={idx} className="flex gap-2 items-center">
                        <span className="material-symbols-outlined text-primary text-sm shrink-0">check_circle</span>
                        <span className="truncate">{feat}</span>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="flex flex-col gap-2 mt-auto">
                  <a 
                    href={service.whatsappLink ? service.whatsappLink.replace(/wa\.me\/[0-9]+/, `wa.me/${formattedWhatsapp}`) : `https://wa.me/${formattedWhatsapp}?text=Halo%20Sikobae%20saya%20butuh%20layanan%20${encodeURIComponent(service.title)}`}
                    target="_blank"
                    referrerPolicy="no-referrer"
                    className="w-full py-2 bg-primary/10 hover:bg-primary/25 text-primary rounded-full text-xs font-bold flex justify-center items-center gap-1.5 transition"
                  >
                    <span className="material-symbols-outlined text-xs">chat</span> Pesan via WA
                  </a>
                  <button 
                    onClick={() => handleKonsultasiDulu(service.title)}
                    className="w-full py-2 bg-gradient-to-r from-primary/10 to-secondary/10 hover:from-primary/25 hover:to-secondary/25 text-primary rounded-full text-xs font-bold flex justify-center items-center gap-1.5 transition cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-xs">smart_toy</span> Konsultasi Dulu
                  </button>
                </div>
              </motion.div>
            );
          })}
          {activeServices.length === 0 && (
            <div className="col-span-full py-12 text-center text-on-surface-variant text-sm font-medium">
              Sedang memuat katalog layanan akademik...
            </div>
          )}
        </motion.div>
      </section>

      {/* ══════════ WHY US ══════════ */}
      <section className="w-full md:max-w-[900px] lg:max-w-[1200px] [@media(min-width:1440px)]:max-w-[1400px] [@media(min-width:1600px)]:max-w-[1600px] mx-auto px-4 md:px-16 py-8">
        <div className="bg-white/50 backdrop-blur rounded-[2rem] border border-white/40 p-6 md:p-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 md:gap-6 text-center">
            <div className="space-y-2">
              <div className="bg-primary/10 w-11 h-11 rounded-full flex items-center justify-center mx-auto mb-2 text-primary">
                <span className="material-symbols-outlined font-normal">bolt</span>
              </div>
              <h4 className="font-display font-bold text-sm text-on-surface">Pengerjaan Super Cepat</h4>
              <p className="text-[11px] md:text-xs text-on-surface-variant">Selesai tepat waktu sesuai batas deadline Anda.</p>
            </div>
            
            <div className="space-y-2">
              <div className="bg-primary/10 w-11 h-11 rounded-full flex items-center justify-center mx-auto mb-2 text-primary">
                <span className="material-symbols-outlined">lock</span>
              </div>
              <h4 className="font-display font-bold text-sm text-on-surface">100% Kerahasiaan Aman</h4>
              <p className="text-[11px] md:text-xs text-on-surface-variant">Data pribadi, universitas, & nama klien dijamin rahasia.</p>
            </div>

            <div className="space-y-2">
              <div className="bg-primary/10 w-11 h-11 rounded-full flex items-center justify-center mx-auto mb-2 text-primary">
                <span className="material-symbols-outlined">verified</span>
              </div>
              <h4 className="font-display font-bold text-sm text-on-surface">Kualitas Terbaik (Anti Plagiasi)</h4>
              <p className="text-[11px] md:text-xs text-on-surface-variant">Dikerjakan oleh tim ahli spesialis standar tingkat universitas.</p>
            </div>

            <div className="space-y-2">
              <div className="bg-primary/10 w-11 h-11 rounded-full flex items-center justify-center mx-auto mb-2 text-primary">
                <span className="material-symbols-outlined">sync</span>
              </div>
              <h4 className="font-display font-bold text-sm text-on-surface">Garansi Revisi Gratis</h4>
              <p className="text-[11px] md:text-xs text-on-surface-variant">Kami selalu memberikan garansi revisi gratis sampai tugas tuntas.</p>
            </div>
          </div>
        </div>
      </section>

      {/* ══════════ AI SIKOBAE CONSULTATION SECTION ══════════ */}
      <section className="w-full md:max-w-[900px] lg:max-w-[1200px] [@media(min-width:1440px)]:max-w-[1400px] [@media(min-width:1600px)]:max-w-[1600px] mx-auto px-4 md:px-16 py-12 md:py-16">
        <div className="glass-panel rounded-[2rem] md:rounded-[2.5rem] p-6 md:p-12 flex flex-col lg:flex-row gap-8 md:gap-10 items-center">
          <div className="lg:w-1/2 text-center lg:text-left">
            <div className="inline-flex items-center gap-2 bg-primary/10 text-primary px-4 py-2 rounded-full text-xs md:text-sm mb-4 font-semibold">
              <span className="material-symbols-outlined text-sm">smart_toy</span> AI Sikobae
            </div>
            <h2 className="text-2xl md:text-3xl font-display font-extrabold text-on-surface mb-4">Tanya Dulu, Pesan Kemudian.</h2>
            <p className="text-sm md:text-lg text-on-surface-variant leading-relaxed mb-6">
              Konsultasikan tingkat kerumitan tugas Anda secara gratis dengan AI Virtual kami. Jika tugas dinilai sangat kompleks, AI kami akan langsung menyambungkannya ke response center Admin manusia!
            </p>
            <button 
              onClick={() => setChatOpen(true)}
              className="w-full sm:w-auto border border-[#c1c7d3] bg-white text-on-surface px-6 py-3 rounded-full text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#e1e2e9] transition group cursor-pointer"
            >
              Coba Chat Sekarang
              <span className="material-symbols-outlined text-sm group-hover:translate-x-1 transition">arrow_outward</span>
            </button>
          </div>

          <div className="lg:w-1/2 w-full max-w-lg mx-auto">
            <div className="bg-white rounded-2xl shadow-xl border border-outline-variant/30 overflow-hidden flex flex-col h-[280px] md:h-72">
              <div className="bg-[#f2f3fb] p-3 flex items-center gap-3 border-b border-outline-variant/30">
                <div className="w-8 h-8 bg-[#60a5fa] rounded-full flex items-center justify-center">
                  <span className="material-symbols-outlined text-white text-sm">smart_toy</span>
                </div>
                <div>
                  <p className="text-[13px] md:text-sm font-semibold text-on-surface">Asisten Sikobae (E-Chat Center)</p>
                  <p className="text-[10px] md:text-xs flex items-center gap-1 text-green-600 font-medium">
                    <span className="w-1.5 h-1.5 rounded-full bg-green-500 inline-block animate-pulse"></span> Online
                  </p>
                </div>
              </div>

              {/* Chat list inside preview section */}
              <div className="flex-1 p-4 overflow-y-auto flex flex-col gap-3 bg-[#f8f9ff]/50 text-xs md:text-sm custom-scrollbar">
                {sectionMessages.map((m, i) => (
                  <div key={m.id || i} className={`flex gap-2 ${m.sender === "user" ? "justify-end" : "justify-start"}`}>
                    {m.sender !== "user" && m.sender !== "system" && (
                      <div className="w-7 h-7 bg-[#60a5fa] rounded-full flex items-center justify-center flex-shrink-0">
                        <span className="material-symbols-outlined text-white text-xs">smart_toy</span>
                      </div>
                    )}
                    
                    <div className={`${
                      m.sender === "user" 
                        ? "bg-primary text-white rounded-br-sm rounded-2xl p-2.5 max-w-[75%] shadow" 
                        : m.sender === "system"
                        ? "bg-amber-100 text-[#7b5800] border border-amber-200 rounded-xl px-4 py-2 text-xs italic w-full text-center"
                        : "bg-[#f2f3fb] text-on-surface rounded-bl-sm rounded-2xl p-2.5 max-w-[75%] shadow-sm"
                    }`}>
                      {m.text}
                    </div>
                  </div>
                ))}

                {sectionTyping && (
                  <div className="flex gap-2 justify-start">
                    <div className="w-7 h-7 bg-[#60a5fa] rounded-full flex items-center justify-center flex-shrink-0">
                      <span className="material-symbols-outlined text-white text-xs">smart_toy</span>
                    </div>
                    <div className="bg-[#f2f3fb] text-on-surface-variant italic rounded-xl p-2.5 text-xs">
                      ⋯ asisten sedang mengetik...
                    </div>
                  </div>
                )}
                <div ref={sectionEndRef} />
              </div>

              <div className="p-3 bg-white border-t border-outline-variant/25 flex gap-2">
                <input 
                  value={sectionInput}
                  onChange={(e) => setSectionInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSendSectionMsg()}
                  className="flex-1 border border-outline-variant/50 rounded-full px-4 py-2 text-sm bg-gray-50 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:bg-white text-on-surface" 
                  placeholder="Ketik pesan..." 
                />
                <button 
                  onClick={handleSendSectionMsg}
                  className="bg-primary text-white w-9 h-9 rounded-full flex items-center justify-center hover:scale-105 active:scale-95 transition shrink-0 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-sm">send</span>
                </button>
              </div>

            </div>
          </div>
        </div>
      </section>

      {/* ══════════ TESTIMONIALS SECTION ══════════ */}
      <section id="testimonials" className="w-full md:max-w-[900px] lg:max-w-[1200px] [@media(min-width:1440px)]:max-w-[1400px] [@media(min-width:1600px)]:max-w-[1600px] mx-auto px-4 md:px-16 py-8">
        <div className="text-center mb-10">
          <h2 className="text-3xl font-display font-extrabold text-on-surface">{siteSettings.testimonialsTitle}</h2>
          <p className="text-on-surface-variant mt-1 text-sm">{siteSettings.testimonialsSubtitle}</p>
        </div>

        <TestimonialCarousel testimonials={approvedTestimonials} />

        <div className="mt-8 flex justify-center">
          <button
            onClick={() => {
              setSubmitSuccess(false);
              setSubmitError("");
              setShowTestimonialForm(true);
            }}
            className="flex items-center gap-2 px-6 py-3 bg-white hover:bg-slate-50 text-primary border border-primary/25 rounded-full font-bold text-sm shadow-sm hover:shadow active:scale-95 transition cursor-pointer"
          >
            <span className="material-symbols-outlined text-lg">rate_review</span>
            Tulis & Publis Testimoni Anda
          </button>
        </div>
      </section>

      {/* ══════════ CTA + CONTACT ══════════ */}
      <section id="contact" className="w-full md:max-w-[900px] lg:max-w-[1200px] [@media(min-width:1440px)]:max-w-[1400px] [@media(min-width:1600px)]:max-w-[1600px] mx-auto px-4 md:px-16 py-16 z-10">
        <div className="bg-gradient-to-br from-primary to-secondary rounded-[3rem] p-10 md:p-16 text-center relative overflow-hidden shadow-2xl mb-12 group">
          <div className="absolute -top-20 -right-20 w-64 h-64 bg-white/10 rounded-full blur-3xl group-hover:scale-120 transition duration-700"></div>
          <div className="absolute -bottom-24 -left-24 w-64 h-64 bg-white/10 rounded-full blur-3xl group-hover:scale-120 transition duration-700"></div>
          
          <h2 className="text-3xl md:text-5xl font-display font-extrabold text-white mb-4 relative z-10">
            {siteSettings.ctaTitle}
          </h2>
          <p className="text-white/95 max-w-xl mx-auto mb-8 relative z-10 text-sm md:text-base leading-relaxed">
            {siteSettings.ctaDescription}
          </p>
          <a 
            href={`https://wa.me/${formattedWhatsapp}`} 
            target="_blank"
            referrerPolicy="no-referrer"
            className="inline-flex bg-white text-primary px-8 py-3.5 rounded-full text-sm font-bold shadow-lg items-center gap-2 hover:scale-105 transition duration-300 btn-glow relative z-10 cursor-pointer"
          >
            <span className="material-symbols-outlined">chat</span> {siteSettings.ctaButtonText}
          </a>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 max-w-3xl mx-auto">
          <a 
            href={`https://wa.me/${formattedWhatsapp}`} 
            target="_blank" 
            referrerPolicy="no-referrer" 
            className="glass-panel p-5 rounded-2xl flex items-center gap-4 hover:-translate-y-1 transition group"
          >
            <div className="w-11 h-11 rounded-full bg-green-100 text-green-600 flex items-center justify-center group-hover:scale-110 transition">
              <span className="material-symbols-outlined">chat</span>
            </div>
            <div>
              <p className="font-semibold text-on-surface">WhatsApp CS</p>
              <p className="text-sm text-on-surface-variant">{siteSettings.whatsapp}</p>
            </div>
          </a>
          
          <a 
            href={`https://instagram.com/${formattedInstagram}`} 
            target="_blank" 
            referrerPolicy="no-referrer" 
            className="glass-panel p-5 rounded-2xl flex items-center gap-4 hover:-translate-y-1 transition group"
          >
            <div className="w-11 h-11 rounded-full bg-pink-100 text-pink-600 flex items-center justify-center group-hover:scale-110 transition">
              <span className="material-symbols-outlined">photo_camera</span>
            </div>
            <div>
              <p className="font-semibold text-on-surface">Instagram</p>
              <p className="text-sm text-on-surface-variant">@{formattedInstagram}</p>
            </div>
          </a>

          <a 
            href={`mailto:${siteSettings.email}`} 
            className="glass-panel p-5 rounded-2xl flex items-center gap-4 hover:-translate-y-1 transition group"
          >
            <div className="w-11 h-11 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center group-hover:scale-110 transition">
              <span className="material-symbols-outlined">mail</span>
            </div>
            <div>
              <p className="font-semibold text-on-surface">E-Mail</p>
              <p className="text-sm text-on-surface-variant font-sans">{siteSettings.email}</p>
            </div>
          </a>
        </div>
      </section>

      {/* ══════════ FOOTER ══════════ */}
      <footer className="bg-[#f2f3fb] border-t border-[#c1c7d3]/40 py-12 mt-auto">
        <div className="w-full md:max-w-[900px] lg:max-w-[1200px] [@media(min-width:1440px)]:max-w-[1400px] [@media(min-width:1600px)]:max-w-[1600px] mx-auto px-4 md:px-16 grid grid-cols-1 md:grid-cols-3 gap-8 text-on-surface">
          <div>
            <div className="flex items-center gap-2 text-primary font-extrabold text-lg mb-2">
              {siteSettings.logo && (siteSettings.logo.startsWith("data:") || siteSettings.logo.startsWith("http")) ? (
                <img 
                  src={siteSettings.logo} 
                  alt="Logo" 
                  className="h-7 max-w-[100px] object-contain rounded bg-white/45 p-0.5"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <span className="text-xl">✈️</span>
              )}
              <span>{siteSettings.websiteName}</span>
            </div>
            <p className="text-sm text-on-surface-variant">Solusi akademik terpercaya untuk kesuksesan belajar mahasiswa.</p>
            <p className="text-xs text-on-surface-variant mt-4">© 2026 {siteSettings.websiteName}. All rights reserved.</p>
            <div className="flex items-center gap-2 mt-2 text-[10px] text-slate-400 font-mono">
              <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
              <span>Status: {siteSettings.lastCommit !== "Never Synced" ? "Synced" : "Draft Mode"}</span>
              {siteSettings.lastCommitHash && <span className="opacity-60">• {siteSettings.lastCommitHash.slice(0, 7)}</span>}
            </div>
            <div className="flex gap-4 mt-3">
              <a href="https://github.com" target="_blank" className="text-slate-400 hover:text-primary transition" title="GitHub Project">
                <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24"><path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/></svg>
              </a>
            </div>
          </div>
          <div>
            <h4 className="font-semibold text-sm mb-3">Navigasi</h4>
            <ul className="space-y-2 text-sm text-on-surface-variant">
              <li><a href="#" className="hover:text-primary transition">Beranda</a></li>
              <li><a href="#services" className="hover:text-primary transition">Jenis Jasa Anda</a></li>
              <li><a href="#testimonials" className="hover:text-primary transition">Testimoni Klien</a></li>
            </ul>
          </div>
          <div>
            <h4 className="font-semibold text-sm mb-3">Legal & Disclaimer</h4>
            <ul className="space-y-2 text-sm text-on-surface-variant">
              <li><a href="#" className="hover:text-primary transition">Kebijakan Privasi</a></li>
              <li><a href="#" className="hover:text-primary transition">Syarat & Ketentuan</a></li>
              <li><span className="text-[10px] opacity-40 select-none">v1.2.4 Production Stable</span></li>
            </ul>
          </div>
        </div>
      </footer>

      {/* ══════════ FLOATING ACTIVE CHAT BOX (FAB CLIENT) ══════════ */}
      <div className={`fixed z-[100] transition-all duration-500 ease-in-out bottom-4 right-4 sm:bottom-6 sm:right-6 flex flex-col items-end`}>
        
        {/* Proactive Welcome Bubble */}
        {showWelcomeBubble && !chatOpen && !session && (
          <div className="absolute bottom-[4.5rem] right-0 mb-2 animate-in fade-in slide-in-from-bottom-4 duration-700">
            <div className="relative bg-white/95 backdrop-blur-md border border-slate-200/50 px-5 py-4 rounded-[1.5rem] shadow-[0_10px_40px_-10px_rgba(0,0,0,0.15)] max-w-[240px] group border-b-[3px] border-b-primary/40">
              <button 
                onClick={(e) => { e.stopPropagation(); setShowWelcomeBubble(false); }}
                className="absolute -top-2 -right-2 w-6 h-6 bg-slate-100/80 backdrop-blur-sm text-slate-500 rounded-full flex items-center justify-center text-[10px] hover:bg-slate-200 transition opacity-0 group-hover:opacity-100 shadow-sm"
              >
                <span className="material-symbols-outlined text-xs">close</span>
              </button>
              <div className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-primary text-base">smart_toy</span>
                </div>
                <p className="text-[13px] font-semibold text-slate-800 leading-[1.4]">
                  Halo Kak! 👋 Ada yang bisa saya bantu terkait tugasnya?
                </p>
              </div>
              {/* Arrow */}
              <div className="absolute -bottom-1.5 right-8 w-3 h-3 bg-white border-r border-b border-slate-200 rotate-45"></div>
            </div>
          </div>
        )}

        {chatOpen && (
          <div className={`mb-4 overflow-hidden shadow-[0_20px_50px_-12px_rgba(0,0,0,0.25)] transition-all duration-500 origin-bottom-right flex flex-col backdrop-blur-2xl bg-white/90 border border-white/50 rounded-[2rem] sm:rounded-[2.5rem] 
            ${isMobile 
              ? "w-[90vw] max-w-[100vw] h-[70vh] max-h-[80vh]" 
              : "w-[400px] h-[650px] max-h-[85vh]"
            }
          `}>
            {!clientName ? (
              <>
                {/* Header Registrasi */}
                <div className="bg-gradient-to-r from-primary to-secondary px-6 pt-7 pb-6 text-white shrink-0 relative">
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur-md flex items-center justify-center shadow-lg border border-white/20">
                        <span className="material-symbols-outlined text-2xl">how_to_reg</span>
                      </div>
                      <div>
                        <h4 className="font-display font-extrabold text-base leading-tight">Registrasi Konseling</h4>
                        <div className="flex items-center gap-1.5 mt-1">
                          <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse shadow-[0_0_8px_rgba(74,222,128,0.4)]"></span>
                          <span className="text-[11px] font-bold text-white/80 tracking-wide uppercase">AI Sikobae Online</span>
                        </div>
                      </div>
                    </div>
                    <button 
                      onClick={() => setChatOpen(false)}
                      className="hover:bg-white/20 rounded-full p-2 transition cursor-pointer flex items-center justify-center"
                    >
                      <span className="material-symbols-outlined text-lg">close</span>
                    </button>
                  </div>
                  <div className="bg-white/10 h-px w-full mt-2"></div>
                </div>

                {/* Body Registrasi Form */}
                <div className="flex-1 p-5 bg-slate-50 flex flex-col justify-between overflow-y-auto custom-scrollbar">
                  <form onSubmit={handleIdentitySubmit} className="flex flex-col gap-4 text-left">
                    <div className="text-center mb-1 select-none">
                      <div className="w-12 h-12 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center mx-auto mb-2 text-primary">
                        <span className="material-symbols-outlined text-xl animate-pulse">person_add</span>
                      </div>
                      <h4 className="font-display font-extrabold text-[13px] text-slate-800">Silakan Isi Nama Asli Anda</h4>
                      <p className="text-[10px] text-slate-500 mt-1 leading-normal">
                        Mohon lengkapi nama asli & kontak aktif Anda sebelum memulai konsultasi tugas di Sikobae.
                      </p>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Nama Lengkap Asli</label>
                      <div className="relative">
                        <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-base">person</span>
                        <input 
                          type="text"
                          required
                          value={userNameInput}
                          onChange={(e) => setUserNameInput(e.target.value)}
                          placeholder="Contoh: Siti Rahma"
                          className="w-full bg-white border border-slate-200 rounded-xl py-2 pl-9 pr-3 focus:border-primary focus:ring-1 focus:ring-primary/20 transition text-xs text-slate-800 outline-none placeholder:text-slate-400"
                        />
                      </div>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Kontak Aktif (WA / Email)</label>
                      <div className="relative">
                        <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-base">mail</span>
                        <input 
                          type="text"
                          required
                          value={userEmailInput}
                          onChange={(e) => setUserEmailInput(e.target.value)}
                          placeholder="Contoh: 081234567890 / siti@gmail.com"
                          className="w-full bg-white border border-slate-200 rounded-xl py-2 pl-9 pr-3 focus:border-primary focus:ring-1 focus:ring-primary/20 transition text-xs text-slate-800 outline-none placeholder:text-slate-400"
                        />
                      </div>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Pilih Mode Chat Utama</label>
                      <div className="grid grid-cols-2 gap-2 mt-0.5 select-none text-[10px]">
                        <button
                          type="button"
                          onClick={() => setPreRegisterMode("ai_mode")}
                          className={`p-2 rounded-xl border text-[11px] font-bold tracking-tight transition flex flex-col items-center justify-center gap-1 cursor-pointer ${
                            preRegisterMode === "ai_mode"
                              ? "bg-primary/5 border-primary text-primary"
                              : "bg-white border-slate-200 text-slate-500 hover:bg-slate-50"
                          }`}
                        >
                          <span className="material-symbols-outlined text-base">smart_toy</span>
                          Robot AI
                        </button>
                        <button
                          type="button"
                          onClick={() => setPreRegisterMode("waiting_admin")}
                          className={`p-2 rounded-xl border text-[11px] font-bold tracking-tight transition flex flex-col items-center justify-center gap-1 cursor-pointer ${
                            preRegisterMode === "waiting_admin"
                              ? "bg-secondary/5 border-secondary text-secondary"
                              : "bg-white border-slate-200 text-slate-500 hover:bg-slate-50"
                          }`}
                        >
                          <span className="material-symbols-outlined text-base">support_agent</span>
                          Manual Admin
                        </button>
                      </div>
                    </div>

                    <button 
                      type="submit"
                      className="w-full py-2.5 bg-gradient-to-r from-primary to-secondary rounded-xl text-white font-extrabold text-xs shadow hover:opacity-95 transition cursor-pointer text-center mt-2 flex items-center justify-center gap-1"
                    >
                      <span className="material-symbols-outlined text-sm">chat</span>
                      Mulai Konsultasi
                    </button>
                  </form>

                  <div className="text-center pt-2 select-none">
                    <p className="text-[9px] text-slate-400 flex items-center justify-center gap-1">
                      <span className="material-symbols-outlined text-[11px] text-green-600">shield</span>
                      Identitas dijamin aman & dienkripsi.
                    </p>
                  </div>
                </div>
              </>
            ) : (
              <>
                {/* Header with Mode Toggle */}
                <div className="bg-gradient-to-r from-primary to-secondary px-7 pt-7 pb-5 text-white shrink-0">
                  <div className="flex justify-between items-start">
                    <div className="flex items-center gap-4 text-left">
                      <div className="relative">
                        <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-md border border-white/20 shadow-lg">
                          <span className="material-symbols-outlined text-2xl">
                            {(!session || session.status === "ai_mode") ? "smart_toy" : "support_agent"}
                          </span>
                        </div>
                        <span className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 border-2 border-primary rounded-full shadow-lg"></span>
                      </div>
                      <div>
                        <h4 className="font-display font-extrabold text-base leading-tight">AI Sikobae</h4>
                        <div className="flex items-center gap-1.5 mt-1.5">
                          <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse shadow-[0_0_8px_rgba(74,222,128,0.4)]"></span>
                          <span className="text-[11px] font-bold text-white/80 tracking-wide uppercase">Online Support</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                       <button 
                        onClick={() => setChatOpen(false)}
                        className="p-2 hover:bg-white/20 rounded-full transition"
                        title="Minimize"
                      >
                        <span className="material-symbols-outlined text-lg">expand_more</span>
                      </button>
                      <button 
                        onClick={() => setChatOpen(false)}
                        className="p-2 hover:bg-white/20 rounded-full transition"
                        title="Close"
                      >
                        <span className="material-symbols-outlined text-lg">close</span>
                      </button>
                    </div>
                  </div>
                </div>

                  <div className="flex bg-black/15 rounded-xl p-0.5 mt-1 select-none">
                    <button
                      onClick={async () => {
                        if (!session) return;
                        try {
                          const res = await fetch(`/api/chats/${session.id}/release`, { method: "POST" });
                          const updated = await res.json();
                          setSession(updated);
                        } catch(e) {}
                      }}
                      className={`flex-1 py-1 px-1.5 rounded-lg text-[10px] font-bold text-center transition-all cursor-pointer flex items-center justify-center gap-1 ${
                        (!session || session.status === "ai_mode") 
                          ? "bg-white text-primary shadow-xs" 
                          : "text-white/80 hover:text-white"
                      }`}
                    >
                      <span className="material-symbols-outlined text-[11px]">smart_toy</span>
                      Robot AI
                    </button>
                    <button
                      onClick={async () => {
                        if (!session) return;
                        try {
                          const res = await fetch(`/api/chats/${session.id}/contact-admin`, { method: "POST" });
                          const updated = await res.json();
                          setSession(updated);
                        } catch(e) {}
                      }}
                      className={`flex-1 py-1 px-1.5 rounded-lg text-[10px] font-bold text-center transition-all cursor-pointer flex items-center justify-center gap-1 ${
                        (session && session.status !== "ai_mode") 
                          ? "bg-white text-[#d97706] shadow-xs" 
                          : "text-white/80 hover:text-white"
                      }`}
                    >
                      <span className="material-symbols-outlined text-[11px]">support_agent</span>
                      Manual Admin
                    </button>
                  </div>

                {/* Sub-header for admin availability */}
                <div className="bg-slate-50 border-b border-slate-100 px-4 py-1.5 flex gap-3 text-[10px] text-slate-500 font-bold overflow-x-auto justify-between shrink-0 select-none">
                  <span className="flex items-center gap-1 shrink-0">🟢 Admin Budi</span>
                  <span className="flex items-center gap-1 shrink-0">🟢 Admin Farel</span>
                  <span className="flex items-center gap-1 shrink-0">🔴 Admin Rina</span>
                </div>

                {/* Chat Messages */}
                <div className="flex-1 p-4 overflow-y-auto bg-white/90 flex flex-col gap-3 text-xs custom-scrollbar">
                  
                  {/* Fallback intro */}
                  {!session && (
                    <div className="bg-[#f2f3fb] p-3 rounded-2xl text-slate-700 self-start max-w-[85%] shadow-sm leading-relaxed">
                      Halo! 👋 Ada yang bisa dibantu terkait asisten tugas kami hari ini? Silakan ajukan kriteria tugas Anda.
                    </div>
                  )}

                  {session?.messages.map((m) => (
                    <div key={m.id} className={`flex gap-3 ${m.sender === "user" ? "justify-end" : "justify-start"}`}>
                      {m.sender !== "user" && m.sender !== "system" && (
                        <div className="w-8 h-8 bg-gradient-to-br from-primary to-secondary rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5 shadow-sm">
                          <span className="material-symbols-outlined text-white text-base">
                            {m.sender === "admin" ? "support_agent" : "smart_toy"}
                          </span>
                        </div>
                      )}

                      {m.sender === "system" ? (
                        <div className="bg-amber-50/50 text-amber-800/80 border border-amber-100 rounded-2xl px-5 py-3 text-[11px] italic w-[90%] mx-auto text-center font-medium leading-relaxed">
                          {m.text}
                        </div>
                      ) : (
                        <div className={`relative px-4 py-3 rounded-[1.3rem] text-[13px] leading-relaxed shadow-sm group transition-all duration-300 break-words overflow-wrap-anywhere ${
                          m.sender === "user" 
                            ? "bg-primary text-white rounded-tr-none shadow-primary/10 max-w-[85%]" 
                            : "bg-white text-slate-700 rounded-tl-none border border-slate-100 max-w-[85%] shadow-slate-200/40"
                        }`}>
                          {m.text}
                          <div className={`text-[9px] mt-1.5 opacity-60 font-medium ${m.sender === "user" ? "text-right" : "text-left"}`}>
                             {m.timestamp || "Just now"}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}

                  {showConsultationSummary && (
                    <div className="bg-white border-2 border-primary/20 rounded-2xl p-4 shadow-lg animate-in fade-in slide-in-from-bottom-4 duration-500 my-2">
                      <div className="flex items-center gap-2 mb-3 text-primary">
                        <span className="material-symbols-outlined font-bold">assignment_turned_in</span>
                        <h4 className="font-extrabold text-[13px] uppercase tracking-wider">Hasil Analisis Tugas</h4>
                      </div>
                      
                      <div className="space-y-3 mb-5">
                        <div className="grid grid-cols-2 gap-3">
                          <div className="bg-slate-50 p-2 rounded-xl border border-slate-100">
                            <p className="text-[9px] uppercase font-bold text-slate-400 mb-0.5">Tipe Tugas</p>
                            <p className="text-[11px] font-extrabold text-slate-800 truncate">{consultationData.subject || "Akademik Umum"}</p>
                          </div>
                          <div className="bg-slate-50 p-2 rounded-xl border border-slate-100">
                            <p className="text-[9px] uppercase font-bold text-slate-400 mb-0.5">Prioritas</p>
                            <p className="text-[11px] font-extrabold text-amber-600">
                              {consultationData.deadline.toLowerCase().includes("besok") ? "⚡ HIGH" : "🟢 NORMAL"}
                            </p>
                          </div>
                        </div>

                        <div className="bg-emerald-50/50 p-3 rounded-xl border border-emerald-100/50">
                          <p className="text-[9px] uppercase font-bold text-emerald-600 mb-1 flex items-center gap-1">
                            <span className="material-symbols-outlined text-[12px]">payments</span> Estimasi Harga
                          </p>
                          <p className="text-[13px] font-extrabold text-emerald-700">{getPriceEstimate()}</p>
                          <p className="text-[8px] text-emerald-600/70 mt-0.5">*Estimasi final ditentukan Admin setelah cek file.</p>
                        </div>

                        <div className="bg-blue-50/50 p-3 rounded-xl border border-blue-100/50">
                          <p className="text-[9px] uppercase font-bold text-blue-600 mb-1 flex items-center gap-1">
                            <span className="material-symbols-outlined text-[12px]">schedule</span> Estimasi Selesai
                          </p>
                          <p className="text-[11px] font-extrabold text-blue-700">
                            {consultationData.deadline.toLowerCase().includes("besok") ? "12 - 18 Jam" : "3 - 5 Hari Kerja"}
                          </p>
                        </div>
                      </div>

                      <button 
                        onClick={async () => {
                          const resume = `RINGKASAN TIKET KONSULTASI\n- Deskripsi: ${consultationData.taskDescription}\n- Deadline: ${consultationData.deadline}\n- Subjek: ${consultationData.subject}\n- Kesulitan: ${consultationData.difficulty}\n- Catatan: ${consultationData.requirements}`;
                          
                          if (!session) return;
                          
                          try {
                            await fetch(`/api/chats/${session.id}/messages`, {
                                method: "POST",
                                headers: { "Content-Type": "application/json" },
                                body: JSON.stringify({ text: resume, sender: "system" })
                            });
                            await handleForceHandoff();
                            setShowConsultationSummary(false);
                            setConsultationStep(5);
                          } catch(e) {}
                        }}
                        className="w-full py-3 bg-gradient-to-r from-primary to-secondary text-white rounded-xl text-xs font-extrabold shadow-md hover:shadow-lg transition-all hover:scale-[1.02] active:scale-98 flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-sm">support_agent</span>
                        💬 Hubungi Admin
                      </button>
                    </div>
                  )}

                  {isTyping && (
                    <div className="flex gap-2 justify-start">
                      <div className="w-6 h-6 bg-primary rounded-full flex items-center justify-center flex-shrink-0">
                        <span className="material-symbols-outlined text-white text-xs">smart_toy</span>
                      </div>
                      <div className="bg-[#f2f3fb] text-on-surface-variant italic rounded-xl p-2.5 text-[10px]">
                        ⋯ asisten sedang memformulasikan balasan...
                      </div>
                    </div>
                  )}

                  {session?.isAdminTyping && (
                    <div className="flex gap-2 justify-start animate-fade-in">
                      <div className="w-6 h-6 bg-[#d4e3ff] text-primary rounded-full flex items-center justify-center flex-shrink-0">
                        <span className="material-symbols-outlined text-xs">support_agent</span>
                      </div>
                      <div className="bg-[#f0f4ff] text-primary/90 italic rounded-xl p-2.5 text-[10px] animate-pulse">
                        ⋯ Admin is typing...
                      </div>
                    </div>
                  )}

                  {/* Dynamic Handoff/Quick Actions Box inside floating chat (Tahap 1 & Tahap 2) */}
                  {session && session.status === "ai_mode" && (
                    <div className="p-3 bg-slate-50/70 border border-slate-100 rounded-2xl mt-2 flex flex-col gap-2 select-none">
                      <p className="font-semibold text-[10px] tracking-wide text-slate-400 uppercase text-center">Pilih Topik Konsultasi</p>
                      <div className="grid grid-cols-2 gap-1.5">
                         <button 
                          onClick={() => handleSendFABMsg("Berapa estimasi harga pembuatan makalah?")}
                          className="quick-btn text-center text-[10px] font-semibold border border-slate-200/50 rounded-xl px-2 py-1.5 hover:bg-slate-100 bg-white cursor-pointer select-none truncate text-slate-700"
                        >
                          Harga Jasa
                        </button>
                         <button 
                          onClick={() => handleSendFABMsg("Bagaimana cara order tugas di Sikobae?")}
                          className="quick-btn text-center text-[10px] font-semibold border border-slate-200/50 rounded-xl px-2 py-1.5 hover:bg-slate-100 bg-white cursor-pointer select-none truncate text-slate-700"
                        >
                          Cara Order
                        </button>
                         <button 
                          onClick={() => handleSendFABMsg("Apa saja layanan utama yang ditawarkan Sikobae?")}
                          className="quick-btn text-center text-[10px] font-semibold border border-slate-200/50 rounded-xl px-2 py-1.5 hover:bg-slate-100 bg-white cursor-pointer select-none truncate text-slate-700"
                        >
                          Layanan
                        </button>
                        <button 
                          onClick={handleForceHandoff}
                          className="quick-btn text-center text-[10px] font-bold border border-red-200/40 text-red-600 rounded-xl px-2 py-1.5 bg-red-50/60 hover:bg-red-50 cursor-pointer select-none truncate"
                        >
                          💬 Hubungi Admin
                        </button>
                      </div>
                    </div>
                  )}

                  {session?.status === "waiting_admin" && (
                    <div className="p-3 bg-amber-50/80 rounded-xl border border-amber-200 mt-2 text-center select-none animate-pulse">
                      <p className="font-extrabold text-[11px] text-[#7b5800] mb-1">Menghubungi Admin</p>
                      <p className="text-[10px] text-slate-600 leading-relaxed font-semibold">
                        Status: <span className="text-amber-800">Mohon Tunggu...</span>
                      </p>
                      <p className="text-[10px] text-slate-500 mt-1.5 leading-snug font-medium">
                        Sedang menghubungkan Anda ke Admin CS Sikobae secara manual. Silakan tunggu balasan di sini, atau klik tombol WA di bawah untuk pesan respons instan!
                      </p>
                    </div>
                  )}

                  {/* Quick replies */}
                  {showQuickReplies && !session && (
                    <div className="flex flex-col gap-2 mt-4">
                      <button 
                        onClick={() => handleSendFABMsg("Berapa estimasi harga pembuatan makalah?")}
                        className="quick-btn text-left text-[11px] border border-slate-200 rounded-xl px-3 py-2 hover:bg-[#f2f3fb] transition hover:translate-x-1 bg-white cursor-pointer"
                      >
                        💰 Berapa harga pembuatan makalah?
                      </button>
                      <button 
                        onClick={() => handleSendFABMsg("Apakah kerahasiaan identitas dan data tugas dijamin?")}
                        className="quick-btn text-left text-[11px] border border-slate-200 rounded-xl px-3 py-2 hover:bg-[#f2f3fb] transition hover:translate-x-1 bg-white cursor-pointer"
                      >
                        🔒 Apakah kerahasiaan dijamin?
                      </button>
                      <button 
                        onClick={() => handleSendFABMsg("Bisakah pengerjaan dikejar untuk deadline besok malam?")}
                        className="quick-btn text-left text-[11px] border border-slate-200 rounded-xl px-3 py-2 hover:bg-[#f2f3fb] transition hover:translate-x-1 bg-white cursor-pointer"
                      >
                        ⚡ Bisa kerjakan deadline besok?
                      </button>
                    </div>
                  )}

                  <div ref={messagesEndRef} />
                </div>

                {/* Input area */}
                {session?.status === "closed" ? (
                  <div className="p-4 bg-slate-50 border-t border-slate-200 text-center space-y-3 animate-fade-in shrink-0">
                    <div className="flex justify-center select-none">
                      <span className="material-symbols-outlined text-4xl text-slate-300">chat_bubble_outline</span>
                    </div>
                    <p className="font-extrabold text-xs text-slate-700">Sesi Konsultasi Selesai</p>
                    <p className="text-[10px] text-slate-500 leading-relaxed font-semibold">
                      Pertanyaan/kendala Kakak telah diselesaikan oleh Admin SIKOBAE. Jika ada tugas baru, silakan klik tombol di bawah untuk memulai sesi konsultasi baru!
                    </p>
                    <button
                      onClick={handleResetChatSession}
                      className="w-full py-2.5 bg-gradient-to-r from-primary to-secondary rounded-full text-white text-[11px] font-extrabold shadow-md hover:scale-[1.01] active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer select-none"
                    >
                      <span className="material-symbols-outlined text-xs">add_comment</span> Mulai Konsultasi Baru
                    </button>
                  </div>
                ) : (
                  <div className={`p-3 bg-white border-t border-outline-variant/30 flex gap-2 shrink-0 ${isMobile ? "pb-safe mb-2" : ""}`}>
                    <input 
                      value={inputText}
                      onChange={(e) => handleInputChange(e.target.value)}
                      onKeyDown={(e) => e.key === "Enter" && handleSendFABMsg()}
                      className="flex-1 border border-outline-variant/60 rounded-full px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary/40 focus:bg-white text-on-surface" 
                      placeholder="Tulis pesan konseling..." 
                    />
                    <button 
                      onClick={() => handleSendFABMsg()}
                      className="bg-primary w-8 h-8 rounded-full text-white flex items-center justify-center hover:scale-105 active:scale-95 transition shrink-0 cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-sm">send</span>
                    </button>
                  </div>
                )}

                {/* Quick entry redirect to real WhatsApp */}
                <div className={`px-3 pb-3 bg-white shrink-0 ${isMobile ? "pb-safe-bottom" : ""}`}>
                  <a 
                    href={`https://wa.me/${formattedWhatsapp}`} 
                    target="_blank"
                    referrerPolicy="no-referrer"
                    className="block w-full text-center py-2 bg-green-500 hover:bg-green-600 text-white rounded-full text-[11px] font-bold transition flex items-center justify-center gap-1 shadow-sm"
                  >
                    <span className="material-symbols-outlined text-xs">support_agent</span> Chat WA Admin Manusia
                  </a>
                </div>
              </>
            )}

          </div>
        )}

        {!chatOpen && (
          <motion.button 
            animate={{
              y: [0, -6, 0]
            }}
            transition={{
              duration: 4,
              repeat: Infinity,
              ease: "easeInOut"
            }}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => { setChatOpen(true); setShowWelcomeBubble(false); }}
            className="flex items-center gap-3.5 px-6 py-4 bg-gradient-to-br from-primary to-secondary text-white rounded-full shadow-[0_10px_30px_rgba(59,130,246,0.3)] hover:shadow-[0_15px_35px_rgba(59,130,246,0.45)] relative group cursor-pointer border border-white/20"
          >
            <div className="relative flex items-center justify-center">
              <span className="material-symbols-outlined text-2xl group-hover:scale-110 group-hover:rotate-12 transition-all duration-300">smart_toy</span>
              <span className="absolute -top-1 -right-1 flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500 border border-white dark:border-slate-900"></span>
              </span>
            </div>
            <div className="flex flex-col items-start leading-none gap-1">
              <span className="text-sm font-extrabold tracking-wide select-none">AI Sikobae</span>
              <span className="text-[10px] text-white/95 font-bold flex items-center gap-1.5 select-none">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-400"></span>
                </span>
                Online
              </span>
            </div>
          </motion.button>
        )}
      </div>

      {/* MODAL FORM: WRITE & PUBLISH TESTIMONIAL INSTANTLY */}
      {showTestimonialForm && (
        <div className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 shadow-2xl max-w-md w-full border border-slate-100 text-left animate-in fade-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center mb-4 pb-2 border-b border-slate-100">
              <h3 className="text-lg font-display font-extrabold text-on-surface flex items-center gap-2">
                <span className="material-symbols-outlined text-primary">rate_review</span>
                Tulis Testimoni Anda
              </h3>
              <button 
                onClick={() => setShowTestimonialForm(false)}
                className="text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full p-1.5 transition cursor-pointer"
              >
                <span className="material-symbols-outlined text-sm">close</span>
              </button>
            </div>

            {submitSuccess ? (
              <div className="text-center py-8">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4 animate-bounce">
                  <span className="material-symbols-outlined text-green-700 text-3xl">check_circle</span>
                </div>
                <h4 className={`font-bold text-lg ${landingTheme === "light" ? "text-[#1b5e20]" : "text-green-400"}`}>Berhasil Dipublikasikan!</h4>
                <p className="text-xs text-slate-600 mt-2">
                  Terima kasih banyak! Testimoni Anda telah dipublikasikan secara instan dan dapat dilihat langsung di beranda Sikobae.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmitTestimonial} className="space-y-4">
                {submitError && (
                  <div className="p-3 bg-red-50 text-[#b71c1c] text-xs font-semibold rounded-xl border border-red-150">
                    ⚠️ {submitError}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-on-surface mb-1">Nama Lengkap Anda</label>
                  <input
                    type="text"
                    required
                    value={newTestimonialName}
                    onChange={(e) => setNewTestimonialName(e.target.value)}
                    className="w-full text-xs bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-primary/45 focus:bg-white rounded-xl px-3 inline-block h-10 text-on-surface"
                    placeholder="Contoh: Ahmad Farel"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-on-surface mb-1">Universitas & Program Studi</label>
                  <input
                    type="text"
                    required
                    value={newTestimonialRole}
                    onChange={(e) => setNewTestimonialRole(e.target.value)}
                    className="w-full text-xs bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-primary/45 focus:bg-white rounded-xl px-3 inline-block h-10 text-on-surface"
                    placeholder="Contoh: Mahasiswa UI - Teknik Informatika"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-on-surface mb-1">Berikan Rating Bintang</label>
                  <div className="flex gap-2 items-center">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setNewTestimonialScore(star)}
                        className="p-1 hover:scale-110 active:scale-90 transition cursor-pointer"
                      >
                        <span className={`material-symbols-outlined text-2xl ${
                          star <= newTestimonialScore ? "text-amber-500 fill-amber-500 font-variation-fill" : "text-slate-300"
                        }`}>
                          star
                        </span>
                      </button>
                    ))}
                    <span className="text-xs font-bold text-on-surface-variant ml-2">({newTestimonialScore}/5)</span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-on-surface mb-1">Isi Pesan Testimoni</label>
                  <textarea
                    required
                    rows={4}
                    value={newTestimonialReview}
                    onChange={(e) => setNewTestimonialReview(e.target.value)}
                    className="w-full text-xs bg-slate-50 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-primary/45 focus:bg-white rounded-xl p-3 text-on-surface resize-none"
                    placeholder="Tuliskan pengalaman positif Anda menggunakan layanan bimbingan di Sikobae..."
                  />
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    className="w-full py-3 bg-gradient-to-r from-primary to-secondary text-white font-bold text-xs rounded-xl shadow-md hover:opacity-95 hover:shadow-lg transition cursor-pointer"
                  >
                    Kirim & Publikasikan Instan 🚀
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ══════════ IDENTITY FORM MODAL (When triggered from section chat or elsewhere) ══════════ */}
      {showIdentityModal && (
        <div className="fixed inset-0 z-[100] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 shadow-2xl max-w-sm w-full border border-slate-100 text-left animate-in fade-in zoom-in-95 duration-200">
            <div className="flex justify-between items-center mb-4 pb-2 border-b border-slate-100 select-none">
              <h3 className="text-sm font-display font-extrabold text-on-surface flex items-center gap-2">
                <span className="material-symbols-outlined text-primary">how_to_reg</span>
                Identitas Konseling Anda
              </h3>
              <button 
                onClick={() => setShowIdentityModal(false)}
                className="text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full p-1.5 transition cursor-pointer"
              >
                <span className="material-symbols-outlined text-sm">close</span>
              </button>
            </div>

            <form onSubmit={handleIdentitySubmit} className="flex flex-col gap-4">
              <div className="text-center mb-1 bg-slate-50 p-3 rounded-2xl border border-slate-100 select-none">
                <p className="text-xs font-semibold text-slate-700">Silakan isi nama asli Anda</p>
                <p className="text-[10px] text-slate-500 mt-1 leading-normal">Mohon isi identitas asli Anda sebelum memulai konsultasi tugas di Sikobae agar langsung terhubung ke prioritas antrean Admin.</p>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Nama Lengkap Asli</label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-base">person</span>
                  <input 
                    type="text"
                    required
                    value={userNameInput}
                    onChange={(e) => setUserNameInput(e.target.value)}
                    placeholder="Contoh: Siti Rahma"
                    className="w-full bg-white border border-slate-200 rounded-xl py-2.5 pl-9 pr-3 focus:border-primary focus:ring-1 focus:ring-primary/20 transition text-xs text-slate-800 outline-none placeholder:text-slate-400"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">Kontak Aktif (WA / Email)</label>
                <div className="relative">
                  <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-base">mail</span>
                  <input 
                    type="text"
                    required
                    value={userEmailInput}
                    onChange={(e) => setUserEmailInput(e.target.value)}
                    placeholder="Contoh: 081234567890 / siti@gmail.com"
                    className="w-full bg-white border border-slate-200 rounded-xl py-2.5 pl-9 pr-3 focus:border-primary focus:ring-1 focus:ring-primary/20 transition text-xs text-slate-800 outline-none placeholder:text-slate-400"
                  />
                </div>
              </div>

              <button 
                type="submit"
                className="w-full mt-2 py-3 bg-gradient-to-r from-primary to-secondary rounded-xl text-white font-extrabold text-xs shadow-md hover:shadow-lg transition active:scale-98 cursor-pointer text-center"
              >
                Mulai Pembicaraan
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ══════════ BACK TO TOP ══════════ */}
      {showScrollTop && (
        <motion.button
          initial={{ opacity: 0, scale: 0.5 }}
          animate={{ opacity: 1, scale: 1 }}
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="fixed bottom-6 right-24 z-40 w-12 h-12 rounded-full bg-primary text-white shadow-xl flex items-center justify-center cursor-pointer transition-transform hover:shadow-2xl"
        >
          <span className="material-symbols-outlined">arrow_upward</span>
        </motion.button>
      )}

    </div>
  );
}
