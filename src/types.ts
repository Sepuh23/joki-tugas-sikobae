export interface User {
  id: string;
  name: string;
  email: string;
  dateJoined: string;
  status: 'active' | 'inactive';
}

// SaaS Admin User configuration
export interface AdminUser {
  id: string;
  name: string;
  username: string;
  email: string;
  password?: string;
  role: string;
  status: "active" | "inactive";
  lastLogin: string;
  createdDate: string;
  changePasswordRequired?: boolean;
}

export interface RolePermissions {
  dashboard: boolean;
  users: boolean;
  services: boolean;
  orders: boolean;
  testimonials: boolean;
  chat: boolean;
  ai_settings: boolean;
  analytics: boolean;
  settings: boolean;
  landing_page_editor: boolean;
  theme_manager: boolean;
  export_xlsx: boolean;
  view_logs: boolean;
  delete_data: boolean;
  manage_roles: boolean;
}

export interface Role {
  name: string;
  permissions: RolePermissions;
}

export interface Testimonial {
  id: string;
  name: string;
  role: string;
  score: number;
  review: string;
  status: 'pending' | 'approved';
  avatarUrl?: string;
}

export interface ChatMessage {
  id: string;
  text: string;
  sender: 'user' | 'ai' | 'admin' | 'system';
  timestamp: string;
}

export interface ChatSession {
  id: string;
  userName: string;
  userEmail: string;
  lastMessage: string;
  requestType: string; // e.g., 'Web Development (Laravel)', 'Makalah Sosiologi', etc.
  status: 'ai_mode' | 'waiting_admin' | 'admin_connected' | 'closed';
  messages: ChatMessage[];
  timestamp: string; // e.g. '10:42 AM' or 'Yesterday'
  dateStr: string; // full ISO or formatted date
  isUserTyping?: boolean;
  isAdminTyping?: boolean;
}

export interface AnalyticsOverview {
  totalVisitors: number;
  totalAIConversations: number;
  totalAdminHandoffs: number;
  totalTestimonials: number;
  totalOrders: number;
  totalUsers: number;
}

export interface ActivityLog {
  id: string;
  title: string;
  description: string;
  ago: string;
  type: 'chat' | 'testimonial' | 'handoff' | 'system' | 'user';
}

export interface Service {
  id: string;
  title: string;
  icon: string;
  description: string;
  features: string[];
  whatsappLink: string;
  status: 'enabled' | 'disabled';
  minPrice?: number;
  maxPrice?: number;
}

export interface AuditLog {
  id: string;
  userName: string;
  userEmail: string;
  userRole: string;
  actionType: 'CREATE' | 'UPDATE' | 'DELETE' | 'LOGIN' | 'SETTINGS CHANGE';
  targetObject: string;
  description: string;
  ipAddress: string;
  deviceInfo: string;
  severity: 'Low' | 'Medium' | 'High';
  timestamp: string;
}

export interface ErrorLog {
  id: string;
  errorName: string;
  message: string;
  origin: 'Frontend' | 'Backend';
  occurrences: number;
  affectedUsers: number;
  severity: 'Fatal' | 'Error' | 'Warning';
  status: 'Active' | 'Resolving' | 'Resolved';
  stackTrace: string;
  urlPath?: string;
  timestamp: string;
}


