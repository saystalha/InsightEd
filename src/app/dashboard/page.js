"use client";
import {Faculty,Mapping} from "@/components/adminHub/Hub";
import StudentDashboard from "@/components/studentDashboard/StudentDashboard";
import TeacherSettings, { Preferences } from "@/components/TeacherSettings";
import TeacherAnalytics from "@/components/teacherAnalytics/TeacherAnalytics";
import TeacherMeetings from "@/components/teacherMeetings/TeacherMeetings";
import TeacherAttendance from "@/components/teacherAttendance/TeacherAttendance";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import NotificationCenter from "@/components/NotificationCenter";


/* ── Icons ─────────────────────────────── */
function SvgIcon({ paths, size = 20 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths.map((d, i) => (
        <path key={i} d={d} />
      ))}
    </svg>
  );
}


const TEACHER_SIDEBAR = [
  {
    id: "nav-dashboard",
    label: "Dashboard",
    icon: ["M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z", "M9 22V12h6v10"],
  },
  {
    id: "nav-meetings",
    label: "My Meetings",
    icon: [
      "M15 10l4.553-2.069A1 1 0 0 1 21 8.914V15.086a1 1 0 0 1-1.447.914L15 14M3 8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8z",
    ],
  },
  {
    id: "nav-analytics",
    label: "Analytics",
    icon: ["M18 20V10", "M12 20V4", "M6 20v-6"],
  },
  {
    id: "nav-students",
    label: "Students",
    icon: [
      "M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2",
      "M23 21v-2a4 4 0 0 0-3-3.87",
      "M16 3.13a4 4 0 0 1 0 7.75",
    ],
  },
  {
    id: "nav-attendance",
    label: "Attendance",
    icon: [
      "M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2",
      "M9 5a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2M9 5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2",
      "M9 12l2 2 4-4",
    ],
  },
  {
    id: "nav-settings",
    label: "Settings",
    icon: [
      "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
      "M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z",
    ],
  },
];

const STUDENT_SIDEBAR = [
  {
    id: "nav-dashboard",
    label: "Dashboard",
    icon: ["M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z", "M9 22V12h6v10"],
  },
  {
    id: "nav-subjects",
    label: "Subjects",
    icon: ["M3 4h6l3 2 3-2h6v15h-6l-3 2-3-2H3z","M12 6v15"],
  },
  {
    id: "nav-analytics",
    label: "My Analytics",
    icon: ["M18 20V10", "M12 20V4", "M6 20v-6"],
  },
  {
    id: "nav-reports",
    label: "Reports",
    icon: [
      "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z",
      "M14 2v6h6",
      "M16 13H8",
      "M16 17H8",
      "M10 9H8"
    ],
  },
  {
    id: "nav-settings",
    label: "Settings",
    icon: [
      "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
      "M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z",
    ],
  },
];

const ADMIN_SIDEBAR = [
  {
    id: "nav-overview",
    label: "Overview Dashboard",
    icon: ["M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z", "M9 22V12h6v10"],
  },
  {
    id: "nav-faculty",
    label: "Faculty Hub",
    icon: [
      "M12 14l9-5-9-5-9 5 9 5z", "M12 14v7", "M5.4 12.5v5c0 .6.4 1 1 1h11.2c.6 0 1-.4 1-1v-5"
    ],
  },
  {
    id: "nav-enrollment",
    label: "Academic Enrollment",
    icon: [
      "M22 10v6M2 10l10-5 10 5-10 5z", "M6 12v5c0 2 3 3 6 3s6-1 6-3v-5"
    ],
  },
  {
    id: "nav-mapping",
    label: "Relationship Engine",
    icon: [
      "M13.828 10.172a4 4 0 0 0-5.656 0l-4 4a4 4 0 1 0 5.656 5.656l1.102-1.101",
      "M10.172 13.828a4 4 0 0 0 5.656 0l4-4a4 4 0 1 0-5.656-5.656l-1.1 1.1"
    ],
  },
  {
    id: "nav-logs",
    label: "System Audit Logs",
    icon: [
      "M12 20h9", "M5 12h14", "M5 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4zm0 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm0 8a2 2 0 1 0 0-4 2 2 0 0 0 0 4z"
    ],
  },
  {
    id: "nav-settings",
    label: "Settings",
    icon: [
      "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
      "M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z",
    ],
  },
];

/* ── Shared Sidebar ─────────────────────── */
function Sidebar({ open, setOpen, active, setActive, role, onLogout, onProfileClick, userName = "", userEmail = "", initials = "" }) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const items = role === "admin" ? ADMIN_SIDEBAR : role === "teacher" ? TEACHER_SIDEBAR : STUDENT_SIDEBAR;

  return (
    <aside
      id="app-sidebar"
      className={`fixed left-0 top-0 h-screen z-40 flex flex-col transition-all duration-300 glass-sidebar ${open ? "w-[248px]" : "w-[68px]"}`}
    >
      {/* Logo */}
      <div
        className={`flex items-center gap-3 border-b border-[rgba(59, 130, 246,0.16)] flex-shrink-0 ${open ? "px-5 py-5" : "justify-center px-3 py-5"}`}
      >
        <div
          className="w-9 h-9 rounded-[10px] flex items-center justify-center flex-shrink-0 overflow-hidden"
          style={{
            border: "1px solid rgba(59, 130, 246,0.30)",
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo.jpeg"
            alt="InsightEd Logo"
            className="w-full h-full object-cover"
          />
        </div>
        {open && (
          <span className="font-black text-[1.05rem] tracking-tight whitespace-nowrap text-white">
            <span style={{ color: '#3B82F6' }}>IN</span><span>sightEd</span>
          </span>
        )}
      </div>

      {/* Toggle */}
      <button
        id="sidebar-toggle"
        onClick={() => setOpen(!open)}
        className="absolute -right-3.5 top-[72px] w-7 h-7 rounded-full flex items-center justify-center z-10"
        style={{
          background: "#FFFFFF",
          border: "1.5px solid rgba(59, 130, 246,0.35)",
          boxShadow: "0 2px 10px rgba(0,0,0,0.40)",
          color: "#3B82F6",
        }}
      >
        <svg
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={`transition-transform duration-300 ${open ? "" : "rotate-180"}`}
        >
          <path d="M15 18l-6-6 6-6" />
        </svg>
      </button>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-4 flex flex-col gap-0.5">
        {items.map((item) => {
          const isActive = active === item.id;
          return (
            <button
              key={item.id}
              id={item.id}
              onClick={() => setActive(item.id)}
              className={`relative flex items-center gap-3 rounded-xl transition-all duration-200 group text-left border active:scale-[0.96] ${isActive
                ? "bg-[#3B82F6] border-transparent text-white font-bold shadow-[0_2px_8px_rgba(59,130,246,0.15)]"
                : "border-transparent text-white/70 hover:bg-white/10 hover:text-white"
                } ${open ? "px-3 py-2.5" : "w-10 h-10 mx-auto justify-center"}`}
            >
              <span className="flex-shrink-0" style={{ color: isActive ? "#FFFFFF" : "rgba(255, 255, 255, 0.60)" }}>
                <SvgIcon paths={item.icon} size={18} />
              </span>
              {open && (
                <span className="text-[0.87rem] font-semibold whitespace-nowrap transition-transform duration-200 group-hover:translate-x-0.5" style={{ color: isActive ? "#FFFFFF" : "rgba(255, 255, 255, 0.75)" }}>
                  {item.label}
                </span>
              )}
              {isActive && (
                <span className="absolute left-0 top-[20%] w-[3.5px] h-[60%] rounded-r bg-[#FFFFFF] animate-scale-in" />
              )}
            </button>
          );
        })}
      </nav>

      {/* User */}
      <div
        className="relative px-2.5 py-3 flex-shrink-0"
        style={{ borderTop: "1px solid rgba(255, 255, 255, 0.08)" }}
      >
        <button
          type="button"
          onClick={() => setDropdownOpen(!dropdownOpen)}
          className={`w-full flex items-center gap-3 rounded-xl p-2.5 cursor-pointer text-left transition-all duration-200 hover:bg-white/10 ${!open ? "justify-center" : ""}`}
        >
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
            style={{ background: "linear-gradient(135deg,#3B82F6,#FFFFFF)" }}
          >
            {initials}
          </div>
          {open && (
            <>
              <div className="flex-1 min-w-0">
                <p className="text-[0.83rem] font-bold truncate text-white">
                  {userName}
                </p>
                <p className="text-[0.72rem] truncate capitalize text-white/60">
                  {role} · Active
                </p>
              </div>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-white/70 flex-shrink-0">
                <path d="M18 15l-6-6-6 6" />
              </svg>
            </>
          )}
        </button>

        {dropdownOpen && (
          <>
            <div className="fixed inset-0 z-40 cursor-default" onClick={() => setDropdownOpen(false)} />
            <div
              className={`absolute z-50 p-1.5 flex flex-col gap-0.5 animate-modal-in ${open
                ? "bottom-[76px] left-2.5 right-2.5"
                : "bottom-3 left-[72px] w-52"
                }`}
              style={{
                background: "rgba(255, 255, 255, 0.98)",
                backdropFilter: "blur(20px)",
                border: "1.5px solid rgba(255, 255, 255, 0.15)",
                boxShadow: "0 10px 32px rgba(0,0,0,0.15)",
                borderRadius: "14px"
              }}
            >
              <div className="px-3 py-2 border-b border-[rgba(59, 130, 246,0.12)] mb-1">
                <p className="text-[0.82rem] font-bold text-snow">{userName}</p>
                <p className="text-[0.72rem] text-mist truncate">{userEmail}</p>
                <span className="inline-block mt-1 text-[0.62rem] font-extrabold tracking-wide uppercase px-2 py-0.5 rounded badge-copper capitalize">
                  {role}
                </span>
              </div>

              <button
                onClick={() => {
                  onProfileClick();
                  setDropdownOpen(false);
                }}
                className="flex items-center gap-2 px-3 py-2 text-[0.78rem] text-left text-mist hover:text-snow hover:bg-[rgba(59, 130, 246,0.12)] rounded-lg transition-all"
              >
                <SvgIcon paths={["M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2", "M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z"]} size={13} />
                My Profile
              </button>



              <div className="h-px bg-[rgba(59, 130, 246,0.12)] my-1" />

              <button
                onClick={onLogout}
                className="flex items-center gap-2 px-3 py-2 text-[0.78rem] text-left text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition-all"
              >
                <SvgIcon paths={["M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4", "M16 17l5-5-5-5", "M21 12H9"]} size={13} />
                Sign Out
              </button>
            </div>
          </>
        )}
      </div>
    </aside>
  );
}

/* ── Dashboard Page ─────────────────────── */
export default function DashboardPage() {
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [readNotifIds, setReadNotifIds] = useState([]);
  const [role, setRole] = useState(""); // 'teacher' | 'student'
  const [userName, setUserName] = useState("");
  const [userEmail, setUserEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState(null);
  const [bellPrefs, setBellPrefs] = useState({});
  const [prefError, setPrefError] = useState(false);
  function updateBell(key,enabled){
    const next={...bellPrefs,[key]:enabled};
    setBellPrefs(next);
    try{
      localStorage.setItem('insighted_bell_'+currentUser._id,JSON.stringify(next));
      setPrefError(false);
    }catch{setPrefError(true)}
  }
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [profileForm, setProfileForm] = useState({ firstName: "", lastName: "", email: "", currentPassword: "", password: "" });
  const [profileSuccess, setProfileSuccess] = useState("");
  const [profileError, setProfileError] = useState("");
  const [profileUpdating, setProfileUpdating] = useState(false);

  // Admin Dashboard extra states
  const [activeTab, setActiveTab] = useState("nav-dashboard");
  const [actualRole, setActualRole] = useState("");
  const [showAdmins,setShowAdmins]=useState(false);
  const [users, setUsers] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");

  const [crudError, setCrudError] = useState("");
  const [crudSuccess, setCrudSuccess] = useState("");
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [showCrudPw, setShowCrudPw] = useState(false);

  const [selectedUser, setSelectedUser] = useState(null);
  const [notification, setNotification] = useState(null); // { type: 'success' | 'error', message: '' }
  const [isEndMeetingModalOpen, setIsEndMeetingModalOpen] = useState(false);
  const [meetingCodeToEnd, setMeetingCodeToEnd] = useState("");

  const showNotification = (type, message) => {
    setNotification({ type, message });
    setTimeout(() => {
      setNotification(prev => prev && prev.message === message ? null : prev);
    }, 5000);
  };

  /**
   * Generates a random 10-character password containing letters, numbers, and symbols.
   */
  const generateRandomPassword = () => {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$";
    let password = "";
    for (let i = 0; i < 10; i++) {
      password += chars.charAt(crypto.getRandomValues(new Uint32Array(1))[0] % chars.length);
    }
    return password;
  };

  /**
   * Pre-populates the crudForm state with a random password and opens the user creation modal.
   */
  const handleOpenCreateModal = (targetRole) => {
    setCrudForm({
      firstName: "",
      lastName: "",
      email: "",
      password: generateRandomPassword(),
      role: targetRole,
      department: "",
      subjects: "",
      rollNumber: "",
      degreeBatch: ""
    });
    setCrudError("");
    setCrudSuccess("");
    setShowCrudPw(false);
    setIsCreateModalOpen(true);
  };
  const [isAddStudentModalOpen, setIsAddStudentModalOpen] = useState(false);
  const [selectedTeacherForStudent, setSelectedTeacherForStudent] = useState(null);
  const [addStudentForm, setAddStudentForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    rollNumber: "",
    degreeBatch: "",
    mappedSubject: "",
  });
  const [assignedTeacher, setAssignedTeacher] = useState(null);
  const [assignedSubject, setAssignedSubject] = useState("");
  const [myStudents, setMyStudents] = useState([]);
  const [crudForm, setCrudForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    role: "student",
    department: "",
    subjects: "",
    rollNumber: "",
    degreeBatch: "",
  });

  const [activeMeetings, setActiveMeetings] = useState([]);
  const [teacherMeetings, setTeacherMeetings] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);
  const [relationships, setRelationships] = useState([]);
  const [rosterState,setRosterState]=useState('Loading accounts…');
  const [liveError,setLiveError]=useState('');
  const [logError,setLogError]=useState('');
  const [studentData,setStudentData] = useState(null);
  const [studentRevision,reloadStudent] = useState(0);
  const [studentSearchQuery, setStudentSearchQuery] = useState("");
  const [studentPage, setStudentPage] = useState(1);
  const [selectedAttendanceMeetingId, setSelectedAttendanceMeetingId] = useState("");

  const [teacherReportId, setTeacherReportId] = useState("");
  const [meetingsError, setMeetingsError] = useState("Loading meetings…");

  const fetchActiveMeetings = async (overview=false) => {
    try {
      const res=await fetch(overview?'/api/admin/relationships?live=1':'/api/classroom',{cache:'no-store'});
      const data=await res.json();
      if(!res.ok||!Array.isArray(data.meetings))throw Error();
      setActiveMeetings(data.meetings);
      setLiveError('');
    } catch {
      setLiveError('Live classroom updates unavailable.');
    }
  };

  const fetchTeacherMeetings = async (tName) => {
    const currentName = tName || userName;
    if (!currentName) return;
    try {
      const res = await fetch('/api/teacher/meetings', {cache:'no-store'});
      const data = await res.json();
      if (!res.ok || !data.success) {
        setTeacherMeetings([]);
        setMeetingsError(data.error || 'Could not load meetings.');
        return;
      }
      setTeacherMeetings(data.meetings);
      setMeetingsError('');
    } catch {
      setMeetingsError('Could not refresh meetings.');
    }
  };

  const fetchAuditLogs = async () => {
    try {
      const res=await fetch('/api/admin/audit-logs',{cache:'no-store'});
      const data=await res.json();
      if(!res.ok||!Array.isArray(data.logs))throw Error();
      setAuditLogs(data.logs);
      setLogError('');
    } catch {
      setLogError('Audit updates unavailable.');
    }
  };



  useEffect(() => {
    async function checkSession() {
      // Session-close override check:
      const isRemembered = localStorage.getItem('insighted_remember_me') !== 'false';
      const isSessionActive = sessionStorage.getItem('insighted_session_active') === 'true';
      if (!isRemembered && !isSessionActive) {
        // User closed the tab previously and didn't check "Keep me signed in"
        try {
          await fetch('/api/auth/logout', { method: 'POST' });
        } catch (e) {
          console.error("Logout request failed:", e);
        }
        localStorage.removeItem('userEmail');
        localStorage.removeItem('userRole');
        localStorage.removeItem('userName');
        localStorage.removeItem('insighted_remember_me');
        router.push('/login');
        return;
      }

      try {
        const response = await fetch('/api/auth/me');
        if (!response.ok) {
          router.push('/login');
          return;
        }

        const data = await response.json();
        if (data.authenticated && data.user) {
          const user = data.user;
          setCurrentUser(user);
          const fullName = `${user.firstName} ${user.lastName}`;
          setUserName(fullName);
          setUserEmail(user.email);
          setActualRole(user.role);
          if(user.role){
            try{setBellPrefs(JSON.parse(localStorage.getItem('insighted_bell_'+user._id)||'{}')||{})}
            catch{setPrefError(true)}
          }
          setAssignedTeacher(user.teacher || null);
          setAssignedSubject(user.mappedSubject || "");
          setMyStudents((user.students || []).filter(s=>s && typeof s==="object" && s._id));
          if(user.role==="teacher"){
            fetch("/api/teacher/students",{cache:"no-store"}).then(r=>r.ok?r.json():null).then(d=>{
              if(Array.isArray(d?.students))setMyStudents(d.students);
            }).catch(()=>console.warn("Could not refresh assigned students."));
          }

          setRole(user.role);
          localStorage.setItem('userRole', user.role);
          setActiveTab(user.role==='admin'?'nav-overview':'nav-dashboard');

          localStorage.setItem('userName', fullName);
          localStorage.setItem('userEmail', user.email);
        } else {
          router.push('/login');
        }
      } catch (err) {
        console.error('Session validation failed:', err);
        router.push('/login');
      } finally {
        setLoading(false);
      }
    }
    checkSession();
  }, [router]);

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setProfileError("");
    setProfileSuccess("");
    setProfileUpdating(true);

    try {
      const res = await fetch("/api/auth/me", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: profileForm.firstName,
          lastName: profileForm.lastName,

        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setProfileError(data.error || "Failed to update profile");
        return;
      }

      setProfileSuccess("Profile updated successfully!");
      const user = data.user;
      setCurrentUser(user);
      const fullName = `${user.firstName} ${user.lastName}`;
      setUserName(fullName);
      localStorage.setItem('userName', fullName);
      setProfileForm(prev => ({ ...prev, password: "", currentPassword: "" }));

      setTimeout(() => {
        setIsProfileModalOpen(false);
      }, 1000);

    } catch (err) {
      console.error(err);
      setProfileError("Network error updating profile");
    } finally {
      setProfileUpdating(false);
    }
  };

  const fetchUsers=async()=>{
    try{
      const result=await fetch('/api/admin/relationships',{cache:'no-store'});
      const data=await result.json();
      if(!result.ok||!Array.isArray(data.users)||!Array.isArray(data.relationships))throw Error();
      setUsers(data.users);
      setRelationships(data.relationships);
      setRosterState('');
    }catch{setRosterState('Accounts unavailable. Please retry.')}
  };
  useEffect(() => {
    if (actualRole === 'admin') {
      const timer = setTimeout(() => {
        fetchUsers();
        fetchActiveMeetings(true);
        fetchAuditLogs();

      }, 0);

      const interval = setInterval(() => {
        fetchActiveMeetings(true);
        fetchAuditLogs();
      }, 10000);

      return () => {
        clearTimeout(timer);
        clearInterval(interval);
      };
    }
  }, [actualRole]);

  useEffect(() => {
    let timer;
    if (role === 'teacher' && userName) {
      timer = setTimeout(() => {
        fetchTeacherMeetings(userName);
        fetchActiveMeetings();
      }, 0);

      const interval = setInterval(() => {
        fetchTeacherMeetings(userName);
        fetchActiveMeetings();
      }, 10000);

      return () => {
        clearTimeout(timer);
        clearInterval(interval);
      };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role, userName]);

  useEffect(()=>{
    if(role!=='student'||!actualRole)return;
    const controller=new AbortController();
    let ready=false, busy=false, ticks=0, previous='';
    async function readStudent(full){
      const res=await fetch('/api/student/dashboard'+(full?'':'?live=1'),{cache:'no-store',signal:controller.signal});
      const data=await res.json();
      if(!res.ok)throw new Error(data.error||'Could not load your dashboard.');
      return data;
    }
    async function refresh(){
      if(busy||controller.signal.aborted)return;
      busy=true;
      try{
        const full=!ready||++ticks%6===0;
        let data=await readStudent(full);
        const key=d=>d.live.map(m=>m._id).sort().join(',');
        if(!full && previous!==key(data))data=await readStudent(true);
        if(controller.signal.aborted)return;
        previous=key(data);
        ready=true;
        setStudentData(old=>({...old,...data,warning:null}));
      }catch(err){
        if(!controller.signal.aborted)setStudentData(old=>old?.rows?{...old,warning:'Refresh failed. Showing saved results.'}:{error:err.message});
      }finally{busy=false}
    }
    refresh();
    const interval=setInterval(refresh,10000);
    return ()=>{clearInterval(interval);controller.abort()};
  },[role,actualRole,studentRevision]);

  /**
   * Submits new user registration data (teacher, student, or admin) to the server.
   * On success, updates the local user registry state.
   * 
   * @param {React.FormEvent} e - The form submission event
   */
  const handleCreateUser = async (e) => {
    e.preventDefault();
    setCrudError("");
    setCrudSuccess("");

    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(crudForm),
      });
      const data = await res.json();
      if (!res.ok) {
        setCrudError(data.error || "Failed to create user");
        return;
      }
      if (data.emailSent === false) {
        setCrudSuccess(`User created successfully, but credentials email failed to send: ${data.emailError || "SMTP connection issue"}`);
      } else {
        setCrudSuccess("User created successfully!");
      }
      setIsCreateModalOpen(false);
      setCrudForm({ firstName: "", lastName: "", email: "", password: "", role: "student" });
      fetchUsers();
    } catch (err) {
      setCrudError("An error occurred. Please try again.");
    }
  };

  /**
   * Creates a student user account and maps them directly to a selected teacher and course subject in one atomic step.
   * 
   * @param {React.FormEvent} e - The form submission event
   */
  const handleAddStudentSubmit = async (e) => {
    e.preventDefault();
    setCrudError("");
    setCrudSuccess("");

    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...addStudentForm,
          role: "student",
          teacher: selectedTeacherForStudent._id,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCrudError(data.error || "Failed to create and map student");
        return;
      }
      if (data.emailSent === false) {
        setCrudSuccess(`Student ${addStudentForm.firstName} ${addStudentForm.lastName} created and mapped to Teacher ${selectedTeacherForStudent.firstName} ${selectedTeacherForStudent.lastName} successfully, but credentials email failed to send: ${data.emailError || "SMTP connection issue"}`);
      } else {
        setCrudSuccess(`Student ${addStudentForm.firstName} ${addStudentForm.lastName} created and mapped to Teacher ${selectedTeacherForStudent.firstName} ${selectedTeacherForStudent.lastName} successfully!`);
      }
      setIsAddStudentModalOpen(false);
      setAddStudentForm({ firstName: "", lastName: "", email: "", password: "", rollNumber: "", degreeBatch: "", mappedSubject: "" });
      setSelectedTeacherForStudent(null);
      fetchUsers();

    } catch (err) {
      setCrudError("An error occurred. Please try again.");
    }
  };

  /**
   * Updates an existing user's name, email, role, or password.
   * 
   * @param {React.FormEvent} e - The form submission event
   */
  const handleEditUser = async (e) => {
    e.preventDefault();
    setCrudError("");
    setCrudSuccess("");

    try {
      const res = await fetch(`/api/admin/users/${selectedUser._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          firstName: crudForm.firstName,
          lastName: crudForm.lastName,
          email: crudForm.email,
          role: crudForm.role,
          password: crudForm.password || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCrudError(data.error || "Failed to update user");
        return;
      }
      setCrudSuccess("User updated successfully!");
      setIsEditModalOpen(false);
      setSelectedUser(null);
      setCrudForm({ firstName: "", lastName: "", email: "", password: "", role: "student" });
      fetchUsers();
    } catch (err) {
      setCrudError("An error occurred. Please try again.");
    }
  };

  /**
   * Permanently deletes a user from the system registry.
   */
  const handleDeleteUser = async () => {
    setCrudError("");
    setCrudSuccess("");

    try {
      const res = await fetch(`/api/admin/users/${selectedUser._id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        setCrudError(data.error || "Failed to delete user");
        return;
      }
      setCrudSuccess("User deleted successfully!");
      setIsDeleteModalOpen(false);
      setSelectedUser(null);
      fetchUsers();
    } catch (err) {
      setCrudError("An error occurred. Please try again.");
    }
  };



  /**
   * Initiates the end-session workflow by setting target code and opening confirmation modal.
   * 
   * @param {string} meetingCode - The unique 6-character classroom code
   */
  const handleEndMeeting = (meetingCode) => {
    setMeetingCodeToEnd(meetingCode);
    setIsEndMeetingModalOpen(true);
  };

  /**
   * Calls the API to set a meeting session status to active=false, terminating the class.
   */
  const confirmEndMeeting = async () => {
    if (!meetingCodeToEnd) return;
    setIsEndMeetingModalOpen(false);
    try {
      const res = await fetch(`/api/classroom/${meetingCodeToEnd}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "end" }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        showNotification("success", "Session ended successfully!");
        fetchTeacherMeetings(userName);
        fetchActiveMeetings();
      } else {
        showNotification("error", data.error || "Failed to end meeting session");
      }
    } catch (err) {
      console.error("Error ending meeting:", err);
      showNotification("error", "An error occurred. Please try again.");
    } finally {
      setMeetingCodeToEnd("");
    }
  };

  const byStudent=new Map();
  for(const l of relationships){
    if(!byStudent.has(l.studentId))byStudent.set(l.studentId,[]);
    byStudent.get(l.studentId).push(l);
  }

  if (loading || !actualRole) {
    return (
      <div className="min-h-screen flex items-center justify-center dashboard-bg text-snow relative overflow-hidden">
        {/* Background Orbs */}
        <div className="fixed -top-32 -right-32 w-[500px] h-[500px] rounded-full pointer-events-none orb-navy" />
        <div className="fixed -bottom-40 -left-40 w-[400px] h-[400px] rounded-full pointer-events-none orb-navy" />

        <div className="relative z-10 flex flex-col items-center gap-4 animate-pulse">
          <div className="w-12 h-12 rounded-full border-[3px] border-[rgba(59, 130, 246,0.15)] border-t-[#3B82F6] animate-spin" />
          <p className="text-[0.9rem] font-semibold text-mist tracking-wide">
            Verifying session...
          </p>
        </div>
      </div>
    );
  }

  const initials = userName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2) || "?";

  const firstName = userName.split(" ")[0] || "there";

  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch (e) {
      console.error('Logout API error:', e);
    }
    try {
      localStorage.clear();
    } catch (e) {
      console.warn('localStorage clear error:', e);
    }
    window.location.href = "/login";
  };

  // Dynamic stats calculation for teacher
  const totalSessions = teacherMeetings.length;
  const activeTeacherMeetings = teacherMeetings.filter(m => m.active);
  const endedTeacherMeetings = teacherMeetings.filter(m => !m.active);
  const scoredMeetings = endedTeacherMeetings.filter(m=>Number.isFinite(m.cfi));
  const avgEngagement = scoredMeetings.length
    ? Number((scoredMeetings.reduce((sum,m)=>sum+m.cfi,0)/scoredMeetings.length).toFixed(2))+'%'
    : 'No data';
  const fatigueAlertsCount = scoredMeetings.filter(m=>m.cfi < m.threshold).length;

  const teacherStats = [
    {
      id: "stat-sessions",
      label: "Total Sessions",
      value: totalSessions.toString(),
      delta: activeTeacherMeetings.length > 0 ? `${activeTeacherMeetings.length} sessions active` : "No active sessions",
      icon: ["M15 10l4.553-2.069A1 1 0 0 1 21 8.914V15.086a1 1 0 0 1-1.447.914L15 14M3 8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8z"],
    },
    {
      id: "stat-engagement",
      label: "Avg Engagement",
      value: avgEngagement,
      delta: "Sessions with focus data",
      icon: ["M22 12h-4l-3 9L9 3l-3 9H2"],
    },
    {
      id: "stat-alerts",
      label: "Below threshold",
      value: fatigueAlertsCount.toString(),
      delta: "Based on overall class focus",
      icon: ["M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9", "M13.73 21a2 2 0 0 1-3.46 0"],
    },
    {
      id: "stat-students",
      label: "Assigned students",
      value: myStudents.length.toString(),
      delta: myStudents.length === 1 ? "1 student assigned" : `${myStudents.length} students assigned`,
      icon: ["M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2", "M23 21v-2a4 4 0 0 0-3-3.87", "M16 3.13a4 4 0 0 1 0 7.75"],
    },
  ];

  const adminAccounts=users.filter(u=>u.role==="admin");
  const adminStats = [
    {
      id: "stat-users",
      label: "Total Users",
      value: users.length.toString(),
      delta: "Registered accounts",
      icon: ["M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2", "M23 21v-2a4 4 0 0 0-3-3.87", "M16 3.13a4 4 0 0 1 0 7.75"],
    },
    {
      id: "stat-teachers",
      label: "Teachers Registered",
      value: users.filter(u => u.role === "teacher").length.toString(),
      delta: "Faculty accounts",
      icon: ["M12 14l9-5-9-5-9 5 9 5z", "M12 14v7", "M5.4 12.5v5c0 .6.4 1 1 1h11.2c.6 0 1-.4 1-1v-5"],
    },
    {
      id: "stat-students",
      label: "Students Registered",
      value: users.filter(u => u.role === "student").length.toString(),
      delta: "Student accounts",
      icon: ["M22 10v6M2 10l10-5 10 5-10 5z", "M6 12v5c0 2 3 3 6 3s6-1 6-3v-5"],
    },
    {
      id: "stat-admins",
      label: "Administrators",
      value: adminAccounts.length.toString(),
      delta: "Admin accounts",
      icon: ["M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"],
    },
  ];

  return (
    
    <div
      className="min-h-screen flex dashboard-bg text-snow"
    >
      {/* Orbs */}
      <div
        className="fixed -top-32 -right-32 w-[500px] h-[500px] rounded-full pointer-events-none orb-navy"
      />
      <div
        className="fixed -bottom-40 -left-40 w-[400px] h-[400px] rounded-full pointer-events-none orb-navy"
      />

      <Sidebar
        open={sidebarOpen}
        setOpen={setSidebarOpen}
        active={activeTab}
        setActive={tab=>{ setSearchQuery(''); setTeacherReportId(''); if(role==='admin')fetchUsers(); setActiveTab(tab); }}
        role={role}

        onLogout={handleLogout}
        onProfileClick={() => {
          setProfileForm({
            firstName: currentUser?.firstName || userName.split(" ")[0] || "",
            lastName: currentUser?.lastName || userName.split(" ").slice(1).join(" ") || "",
            email: userEmail,
            currentPassword: "",
            password: ""
          });
          setProfileSuccess("");
          setProfileError("");

          setIsProfileModalOpen(true);
        }}
        userName={userName}
        userEmail={userEmail}
        initials={initials}
      />

      <main
        className={`flex-1 transition-all duration-300 min-h-screen ${sidebarOpen ? "ml-[248px]" : "ml-[68px]"}`}
      >
        {/* Top bar */}
        <header
          className="sticky top-0 z-30 flex items-center justify-between px-8 py-4 glass-topbar"
        >
          <div>
            <h1 className="text-[1.3rem] font-black text-snow">
              {greeting}, {firstName}! 👋
            </h1>
            <p className="text-[0.8rem] text-mist">
              {new Date().toLocaleDateString('en-US', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
            </p>
          </div>
          <div className="flex items-center gap-3">
            {/* Role-Specific Notification Center Bell & Dropdown */}
            <NotificationCenter
              user={
                currentUser
                  ? {
                      ...currentUser,
                      teacher: assignedTeacher,
                      mappedSubject: assignedSubject,
                      students: myStudents,
                    }
                  : {
                      firstName: userName.split(" ")[0] || "",
                      lastName: userName.split(" ").slice(1).join(" ") || "",
                      email: userEmail,
                      role,
                      teacher: assignedTeacher,
                      mappedSubject: assignedSubject,
                      students: myStudents,
                    }
              }
              role={role}
              activeMeetings={role==='student'?(studentData?.live||[]):activeMeetings}
              studentCourses={role==='student'?(studentData?.courses||[]):null}
              pastMeetings={role==='student'?[]:teacherMeetings}
              auditLogs={auditLogs}
              preferences={role==='admin'?{...Object.fromEntries(auditLogs.map(l=>[l.action,bellPrefs.audit])),...bellPrefs}:bellPrefs}
              onNavigateTab={(tab,id) => {
                if(role==='teacher' && tab==='nav-meetings')setTeacherReportId(id||'');
                setActiveTab(tab);
              }}
            />

            <div className="relative">
              <button
                id="header-profile-btn"
                onClick={() => {
                  setUserDropdownOpen(!userDropdownOpen);
                }}
                className="w-9 h-9 rounded-full flex items-center justify-center text-[#111827] text-xs font-bold cursor-pointer transition-all duration-200 active:scale-95 hover:shadow-[0_0_12px_rgba(59,130,246,0.15)] focus:outline-none"
                style={{
                  background: "linear-gradient(135deg,#3B82F6,#FFFFFF)",
                  border: userDropdownOpen ? "2.5px solid #3B82F6" : "1.5px solid rgba(59, 130, 246,0.3)",
                }}
              >
                {initials}
              </button>

              {userDropdownOpen && (
                <>
                  <div className="fixed inset-0 z-40 cursor-default" onClick={() => setUserDropdownOpen(false)} />
                  <div
                    className="absolute right-0 mt-2.5 w-56 rounded-[16px] z-50 p-1.5 flex flex-col gap-0.5 animate-modal-in"
                    style={{
                      background: "rgba(255, 255, 255, 0.98)",
                      backdropFilter: "blur(20px)",
                      border: "1.5px solid rgba(59, 130, 246, 0.25)",
                      boxShadow: "0 10px 40px rgba(0,0,0,0.60)"
                    }}
                  >
                    <div className="px-3 py-2 border-b border-[rgba(59, 130, 246,0.12)] mb-1">
                      <p className="text-[0.82rem] font-bold text-snow">{userName}</p>
                      <p className="text-[0.72rem] text-mist truncate">{userEmail}</p>
                      <span className="inline-block mt-1 text-[0.62rem] font-extrabold tracking-wide uppercase px-2 py-0.5 rounded badge-copper capitalize">
                        {role}
                      </span>
                    </div>

                    <button
                      onClick={() => {
                        setProfileForm({
                          firstName: currentUser?.firstName || userName.split(" ")[0] || "",
                          lastName: currentUser?.lastName || userName.split(" ").slice(1).join(" ") || "",
                          email: userEmail,
                          currentPassword: "",
                          password: ""
                        });
                        setProfileSuccess("");
                        setProfileError("");

                        setIsProfileModalOpen(true);
                        setUserDropdownOpen(false);
                      }}
                      className="flex items-center gap-2 px-3 py-2 text-[0.78rem] text-left text-mist hover:text-snow hover:bg-[rgba(59, 130, 246,0.12)] rounded-lg transition-all"
                    >
                      <SvgIcon paths={["M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2", "M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z"]} size={13} />
                      My Profile
                    </button>



                    <div className="h-px bg-[rgba(59, 130, 246,0.12)] my-1" />

                    <button
                      onClick={handleLogout}
                      className="flex items-center gap-2 px-3 py-2 text-[0.78rem] text-left text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-lg transition-all"
                    >
                      <SvgIcon paths={["M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4", "M16 17l5-5-5-5", "M21 12H9"]} size={13} />
                      Sign Out
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </header>

        <div className="p-8 flex flex-col gap-6 animate-fadeUp">
          {role==='admin' && (logError||liveError) && <p role="alert">{liveError} {logError}</p>}
          {role==='admin' && rosterState && !['nav-settings','nav-logs'].includes(activeTab)?
            <p role="status">{rosterState} <button className="text-blue-700" onClick={fetchUsers}>Refresh</button></p>
          : role === 'admin' ? (
            activeTab === 'nav-overview' ? (
              <div className="flex flex-col gap-6 animate-fadeUp">
                {/* Admin Stats Grid - Spans Full Width */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                  {adminStats.map((st) => (
                    <div key={st.id} className="relative overflow-hidden rounded-[22px] p-6 card-navy flex flex-col justify-between border border-black/5 hover:-translate-y-0.5 transition-all">
                      <div className="flex justify-between items-start mb-4">
                        <div>
                          <p className="text-[0.78rem] text-mist font-bold uppercase tracking-wider mb-1">{st.label}</p>
                          <p className="text-[1.8rem] font-black text-snow leading-none font-mono">{st.value}</p>
                        </div>
                        <span className="w-9 h-9 rounded-xl flex items-center justify-center text-snow bg-[rgba(59, 130, 246,0.12)] border border-[rgba(59, 130, 246,0.22)]">
                          <SvgIcon paths={st.icon} size={15} />
                        </span>
                      </div>
                      {st.id==='stat-admins'?
                        <button type="button" className="mt-3 text-left text-xs text-blue-700 font-semibold hover:underline" aria-expanded={showAdmins} aria-controls="administrator-list" onClick={()=>setShowAdmins(v=>!v)}>
                          {showAdmins?'Hide accounts ↑':'View accounts →'}
                        </button>:
                      <p className="text-[0.7rem] text-[#3B82F6] font-semibold">{st.delta}</p>}
                    </div>
                  ))}
                </div>

                <section id="administrator-list" hidden={!showAdmins} className="rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-900">
                  <div className="flex items-center justify-between pb-3">
                    <h3 className="font-bold text-base">Administrator accounts ({adminAccounts.length})</h3>
                    <button type="button" className="text-blue-700 font-semibold" onClick={fetchUsers}>Refresh</button>
                  </div>
                  {adminAccounts.map(person=><div key={person._id} className="flex flex-wrap items-center gap-x-4 gap-y-1 justify-between py-3 border-t border-slate-100">
                    <span className="font-semibold">{person.firstName} {person.lastName}
                      {person._id===currentUser?._id&&<span className="ml-2 text-xs text-blue-700 bg-blue-50 rounded-full px-2 py-1">You</span>}
                    </span>
                    <span className="break-all text-slate-600">{person.email}</span>
                  </div>)}
                </section>
                {/* Active Online Live Classrooms (Full Width) */}
                <div className="flex flex-col gap-4">
                  <h3 className="text-[1.05rem] font-extrabold text-snow">Active Online Live Classrooms</h3>
                  <div className="card-navy rounded-[22px] overflow-hidden border border-black/5">
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-[rgba(59, 130, 246,0.12)] bg-black/[0.02]">
                            <th className="px-6 py-4 text-[0.82rem] font-bold text-mist uppercase tracking-wider">Classroom Title</th>
                            <th className="px-6 py-4 text-[0.82rem] font-bold text-mist uppercase tracking-wider w-32">Class Code</th>
                            <th className="px-6 py-4 text-[0.82rem] font-bold text-mist uppercase tracking-wider w-48">Instructor</th>
                            <th className="px-6 py-4 text-[0.82rem] font-bold text-mist uppercase tracking-wider w-40">Active Students</th>
                            <th className="px-6 py-4 text-[0.82rem] font-bold text-mist uppercase tracking-wider text-right w-36">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-black/5">
                          {activeMeetings.length === 0 ? (
                            <tr>
                              <td colSpan="5" className="px-6 py-10 text-center text-[0.85rem] text-mist font-medium">
                                There are no active live sessions currently online.
                              </td>
                            </tr>
                          ) : (
                            activeMeetings.map((m) => {
                              const activeStudentsCount = (m.participants||[]).filter(p => p.role === 'student').length;
                              const initialStr = m.title ? m.title.substring(0, 2).toUpperCase() : "CR";
                              return (
                                <tr key={m._id} className="hover:bg-black/[0.02] transition-colors">
                                  <td className="px-6 py-4">
                                    <div className="flex items-center gap-3">
                                      <div className="w-10 h-10 rounded-xl flex items-center justify-center text-[0.85rem] font-black text-snow select-none"
                                        style={{
                                          background: `linear-gradient(135deg, rgba(59, 130, 246, 0.25) 0%, rgba(255, 255, 255, 0.4) 100%)`,
                                          border: "1px solid rgba(59, 130, 246, 0.3)"
                                        }}>
                                        {initialStr}
                                      </div>
                                      <div>
                                        <div className="text-[0.88rem] font-bold text-snow">{m.title}</div>
                                        <div className="text-[0.74rem] text-mist">{m.description || 'No description'}</div>
                                      </div>
                                    </div>
                                  </td>
                                  <td className="px-6 py-4">
                                    <span className="px-2.5 py-1 rounded bg-[rgba(59, 130, 246,0.15)] border border-[rgba(59, 130, 246,0.25)] font-mono text-[0.8rem] text-snow font-bold">
                                      {m.code}
                                    </span>
                                  </td>
                                  <td className="px-6 py-4">
                                    <div className="flex items-center gap-2">
                                      <div className="w-7 h-7 rounded-full bg-[rgba(59,130,246,0.12)] border border-[rgba(59,130,246,0.22)] flex items-center justify-center text-[0.72rem] text-blue-500 font-extrabold select-none">
                                        {m.teacherName ? m.teacherName.charAt(0).toUpperCase() : 'T'}
                                      </div>
                                      <span className="text-[0.85rem] font-semibold text-snow">{m.teacherName}</span>
                                    </div>
                                  </td>
                                  <td className="px-6 py-4">
                                    <span className="flex items-center gap-1.5 text-[0.85rem] font-semibold text-snow">
                                      <span className="w-1.5 h-1.5 rounded-full bg-[#3B82F6] animate-pulse" />
                                      {activeStudentsCount} active
                                    </span>
                                  </td>
                                  <td className="px-6 py-4 text-right">
                                    <Link href={`/dashboard/classroom/${m.code}?role=observer`} className="btn-primary px-4 py-2 rounded-xl text-[0.78rem] font-bold inline-flex items-center gap-1">
                                      Join as Observer
                                    </Link>
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            ) : activeTab === 'nav-faculty' ? (
              <div className="flex flex-col gap-6 animate-fadeUp">
                {/* Faculty Hub Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-[1.25rem] font-black text-snow">Faculty Hub</h2>
                    <p className="text-[0.8rem] text-mist font-medium">Select a teacher to see subjects and enrollment counts.</p>
                  </div>

                  <button
                    onClick={() => handleOpenCreateModal('teacher')}
                    className="btn-primary px-5 py-3 rounded-xl font-bold text-[0.85rem] flex items-center gap-2"
                  >
                    <SvgIcon paths={["M12 5v14M5 12h14"]} size={15} />
                    Add Teacher
                  </button>
                </div>

                {/* Notifications */}
                {crudSuccess && (
                  <div className="px-4 py-3 rounded-xl text-[0.82rem] font-semibold text-blue-500 bg-[rgba(59,130,246,0.10)] border border-[rgba(59,130,246,0.20)]">
                    ✓ {crudSuccess}
                  </div>
                )}
                {crudError && (
                  <div className="px-4 py-3 rounded-xl text-[0.82rem] font-semibold text-red-400 bg-red-500/10 border border-red-500/20">
                    ⚠ {crudError}
                  </div>
                )}

                {/* Search Bar */}
                <div className="flex p-4 rounded-2xl card-navy border border-black/5">
                  <div className="relative w-full max-w-md">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-snow/30">
                      <SvgIcon paths={["M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"]} size={15} />
                    </span>
                    <input
                      type="text"
                      placeholder="Search by instructor name, department or subject..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="neu-input w-full pl-10 pr-4 py-2.5 rounded-xl text-[0.85rem] outline-none"
                    />
                  </div>
                </div>

                <Faculty users={users} query={searchQuery} links={relationships} actions={u=><>
                                  <button
                                    onClick={() => {
                                      setSelectedTeacherForStudent(u);
                                      const pregeneratedPassword = generateRandomPassword();
                                      setAddStudentForm({
                                        firstName: "",
                                        lastName: "",
                                        email: "",
                                        password: pregeneratedPassword,
                                        rollNumber: "",
                                        degreeBatch: "",
                                        mappedSubject: u.subjects && u.subjects.length > 0 ? u.subjects[0] : "",
                                      });
                                      setCrudError("");
                                      setCrudSuccess("");
                                      setIsAddStudentModalOpen(true);
                                    }}
                                    className="px-2.5 py-1.5 rounded-lg text-teal-700 hover:text-teal-300 hover:bg-teal-500/10 transition-all flex items-center gap-1"
                                    title="Register student for this teacher"
                                  >
                                    <SvgIcon paths={["M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2", "M9 8a4 4 0 1 0 0-8 4 4 0 0 0 0 8z", "M19 11v6", "M16 14h6"]} size={14} />
                                    <span className="text-[0.72rem] font-extrabold uppercase tracking-wide">Add Student</span>
                                  </button>
                                  <button
                                    onClick={() => {
                                      setSelectedUser(u);
                                      setCrudForm({
                                        firstName: u.firstName,
                                        lastName: u.lastName,
                                        email: u.email,
                                        password: "",
                                        role: u.role,
                                        department: u.department || "",
                                        subjects: u.subjects ? u.subjects.join(", ") : "",
                                        rollNumber: "",
                                        degreeBatch: ""
                                      });
                                      setCrudError("");
                                      setCrudSuccess("");
                                      setShowCrudPw(false);
                                      setIsEditModalOpen(true);
                                    }}
                                    className="p-2 rounded-lg text-mist hover:text-snow hover:bg-black/5 transition-all"
                                    title="Edit Teacher Profile"
                                  >
                                    <SvgIcon paths={["M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7", "M18.5 2.5a2.121 2.121 0 1 1 3 3L12 15l-4 1 1-4 9.5-9.5z"]} size={15} />
                                  </button>
                                  <button
                                    onClick={() => {
                                      setSelectedUser(u);
                                      setCrudError("");
                                      setCrudSuccess("");
                                      setIsDeleteModalOpen(true);
                                    }}
                                    className="p-2 rounded-lg text-red-400 hover:text-red-300 hover:bg-red-500/10 transition-all"
                                    title="Delete Teacher"
                                  >
                                    <SvgIcon paths={["M3 6h18", "M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"]} size={15} />
                                  </button>
                </>}/>
              </div>
            ) : activeTab === 'nav-enrollment' ? (
              <div className="flex flex-col gap-6 animate-fadeUp">
                {/* Academic Enrollment Header */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-[1.25rem] font-black text-snow">Academic Enrollment</h2>
                    <p className="text-[0.8rem] text-mist font-medium">Enroll official students and assign unique academic IDs (roll numbers).</p>
                  </div>

                  <button
                    onClick={() => handleOpenCreateModal('student')}
                    className="btn-primary px-5 py-3 rounded-xl font-bold text-[0.85rem] flex items-center gap-2"
                  >
                    <SvgIcon paths={["M12 5v14M5 12h14"]} size={15} />
                    Register Student
                  </button>
                </div>

                {/* Notifications */}
                {crudSuccess && (
                  <div className="px-4 py-3 rounded-xl text-[0.82rem] font-semibold text-blue-500 bg-[rgba(59,130,246,0.10)] border border-[rgba(59,130,246,0.20)]">
                    ✓ {crudSuccess}
                  </div>
                )}
                {crudError && (
                  <div className="px-4 py-3 rounded-xl text-[0.82rem] font-semibold text-red-400 bg-red-500/10 border border-red-500/20">
                    ⚠ {crudError}
                  </div>
                )}

                {/* Search Bar */}
                <div className="flex p-4 rounded-2xl card-navy border border-black/5">
                  <div className="relative w-full max-w-md">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-snow/30">
                      <SvgIcon paths={["M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"]} size={15} />
                    </span>
                    <input
                      type="text"
                      placeholder="Search by student name, roll number, email, or batch..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="neu-input w-full pl-10 pr-4 py-2.5 rounded-xl text-[0.85rem] outline-none"
                    />
                  </div>
                </div>

                {/* Students Table */}
                <div className="card-navy rounded-[22px] overflow-hidden border border-black/5">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-[rgba(59, 130, 246,0.12)] bg-black/[0.02]">
                          <th className="px-6 py-4 text-[0.82rem] font-bold text-mist uppercase tracking-wider">Student</th>
                          <th className="px-6 py-4 text-[0.82rem] font-bold text-mist uppercase tracking-wider">Roll Number</th>
                          <th className="px-6 py-4 text-[0.82rem] font-bold text-mist uppercase tracking-wider">Degree Batch</th>
                          <th className="px-6 py-4 text-[0.82rem] font-bold text-mist uppercase tracking-wider">Mapping Status</th>
                          <th className="px-6 py-4 text-[0.82rem] font-bold text-mist uppercase tracking-wider text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-black/5">
                        {users.filter(u => u.role === 'student').filter(u => {
                          const search = searchQuery.toLowerCase();
                          return `${u.firstName} ${u.lastName} ${u.email} ${u.rollNumber || ''} ${u.degreeBatch || ''}`.toLowerCase().includes(search);
                        }).length === 0 ? (
                          <tr>
                            <td colSpan="5" className="px-6 py-10 text-center text-[0.85rem] text-mist font-medium">
                              No student profiles found matching your query.
                            </td>
                          </tr>
                        ) : (
                          users.filter(u => u.role === 'student').filter(u => {
                            const search = searchQuery.toLowerCase();
                            return `${u.firstName} ${u.lastName} ${u.email} ${u.rollNumber || ''} ${u.degreeBatch || ''}`.toLowerCase().includes(search);
                          }).map((u) => (
                            <tr key={u._id} className="hover:bg-black/[0.02] transition-colors">
                              <td className="px-6 py-4">
                                <div className="flex items-center gap-3">
                                  <div className="w-9 h-9 rounded-full flex items-center justify-center font-bold text-snow text-xs"
                                    style={{ background: "linear-gradient(135deg,#3B82F6,#FFFFFF)" }}>
                                    {(u.firstName[0] + u.lastName[0]).toUpperCase()}
                                  </div>
                                  <div>
                                    <div className="text-[0.88rem] font-bold text-snow">{u.firstName} {u.lastName}</div>
                                    <div className="text-[0.74rem] text-mist">{u.email}</div>
                                  </div>
                                </div>
                              </td>
                              <td className="px-6 py-4 font-mono text-[0.8rem] font-bold text-snow">
                                {u.rollNumber || <span className="text-mist font-normal italic">Unassigned</span>}
                              </td>
                              <td className="px-6 py-4 text-[0.85rem] font-semibold text-snow">{u.degreeBatch || <span className="text-mist font-normal italic">None</span>}</td>
                              <td className="px-6 py-4">
                                {byStudent.get(u._id)?.map(l=><p className="text-sm py-1" key={l.id}>
                                  <strong>{l.subject||'Unspecified'}</strong> · {l.teacher}</p>)||'Not linked'}
                              </td>
                              <td className="px-6 py-4 text-right">
                                <div className="flex items-center justify-end gap-2">
                                  <button
                                    onClick={() => {
                                      setSelectedUser(u);
                                      setCrudForm({
                                        firstName: u.firstName,
                                        lastName: u.lastName,
                                        email: u.email,
                                        password: "",
                                        role: u.role,
                                        department: "",
                                        subjects: "",
                                        rollNumber: u.rollNumber || "",
                                        degreeBatch: u.degreeBatch || ""
                                      });
                                      setCrudError("");
                                      setCrudSuccess("");
                                      setShowCrudPw(false);
                                      setIsEditModalOpen(true);
                                    }}
                                    className="p-2 rounded-lg text-mist hover:text-snow hover:bg-black/5 transition-all"
                                    title="Edit Student Profile"
                                  >
                                    <SvgIcon paths={["M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7", "M18.5 2.5a2.121 2.121 0 1 1 3 3L12 15l-4 1 1-4 9.5-9.5z"]} size={15} />
                                  </button>
                                  <button
                                    onClick={() => {
                                      setSelectedUser(u);
                                      setCrudError("");
                                      setCrudSuccess("");
                                      setIsDeleteModalOpen(true);
                                    }}
                                    className="p-2 rounded-lg text-red-400 hover:text-red-300 hover:bg-red-500/10 transition-all"
                                    title="Delete Student"
                                  >
                                    <SvgIcon paths={["M3 6h18", "M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"]} size={15} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            ) : activeTab === 'nav-mapping' ? (
              <Mapping users={users} links={relationships} reload={()=>Promise.all([fetchUsers(),fetchAuditLogs()])}/>
            ) : activeTab === 'nav-logs' ? (
              <div className="flex flex-col gap-6 animate-fadeUp">
                {/* System Audit Logs */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-[1.25rem] font-black text-snow">System Audit Logs</h2>
                    <p className="text-[0.8rem] text-mist font-medium">Latest 100 recorded events · Pakistan time{auditLogs.some(x=>String(x.details || '').startsWith('[Synthetic demo] ')) && <span data-insighted-source="sample" className="ml-3 text-blue-500">◆ Sample data</span>}</p>
                  </div>

                  <button
                    onClick={fetchAuditLogs}
                    className="btn-secondary px-4 py-2.5 rounded-xl font-bold text-[0.8rem] flex items-center gap-1.5 border border-black/10 text-snow"
                  >
                    🔄 Refresh Logs
                  </button>
                </div>

                {/* Audit Logs Table */}
                <div className="card-navy rounded-[22px] overflow-hidden border border-black/5">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-[rgba(59, 130, 246,0.12)] bg-black/[0.02]">
                          <th className="px-6 py-4 text-[0.82rem] font-bold text-mist uppercase tracking-wider">Timestamp</th>
                          <th className="px-6 py-4 text-[0.82rem] font-bold text-mist uppercase tracking-wider">Action Event</th>
                          <th className="px-6 py-4 text-[0.82rem] font-bold text-mist uppercase tracking-wider">Details</th>
                          <th className="px-6 py-4 text-[0.82rem] font-bold text-mist uppercase tracking-wider">Triggered By</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-black/5 font-mono text-[0.78rem]">
                        {auditLogs.length === 0 ? (
                          <tr>
                            <td colSpan="4" className="px-6 py-10 text-center text-[0.85rem] text-mist font-medium font-sans">
                              No transaction logs have been recorded in the database yet.
                            </td>
                          </tr>
                        ) : (
                          auditLogs.map((log) => (
                            <tr key={log._id} className="hover:bg-white/[0.01] transition-colors">
                              <td className="px-6 py-4 text-mist whitespace-nowrap">
                                {new Date(log.createdAt).toLocaleString('en-GB',{timeZone:'Asia/Karachi'})}
                              </td>
                              <td className="px-6 py-4">
                                <span className={`inline-block text-[0.65rem] font-extrabold px-2.5 py-0.5 rounded-full capitalize ${log.action.includes('PROVISIONED') || log.action==='RELATIONSHIP_MAPPED'
                                  ? 'bg-blue-500/10 text-blue-400 border border-blue-500/25'
                                  : log.action.includes('DELETED') || log.action.includes('UNMAPPED')
                                    ? 'bg-red-500/10 text-red-400 border border-red-500/25'
                                    : log.action.includes('CREATED')
                                      ? 'bg-teal-500/10 text-teal-400 border border-teal-500/25'
                                      : 'bg-amber-500/10 text-amber-400 border border-amber-500/25'
                                  }`}>
                                  {log.action}
                                </span>
                              </td>
                              <td className="px-6 py-4 text-snow max-w-sm truncate" title={String(log.details || '').replace(/^\[Synthetic demo\] /, '')}>
                                {String(log.details || '').startsWith('[Synthetic demo] ') && <span className="mr-2 text-blue-500" title="Sample data" aria-label="Sample data">◆</span>}{String(log.details || '').replace(/^\[Synthetic demo\] /, '')}
                              </td>
                              <td className="px-6 py-4 text-mist">
                                {log.performedBy}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            ) : activeTab === 'nav-settings' ? (
            <TeacherSettings user={currentUser||{email:userEmail}} edit={()=>{
              setProfileForm({firstName:currentUser?.firstName||'',lastName:currentUser?.lastName||'',email:userEmail,currentPassword:'',password:''});
              setProfileSuccess('');setProfileError('');setIsProfileModalOpen(true);
            }}>
              <section className="bg-white rounded-2xl shadow-sm border border-slate-200 p-5 space-y-4">
                <h3 className="font-bold text-lg">Notifications</h3>
                {[['audit','Audit events'],['Campus Oversight','Live classrooms']].map(([k,label])=>
                  <label key={k} className="flex justify-between gap-3">{label}
                    <input type="checkbox" checked={bellPrefs[k]!==false} onChange={e=>updateBell(k,e.target.checked)}/></label>)}
                <p className="text-slate-500">{prefError?'Preferences could not be saved.':'Applies to the bell in this browser.'}</p>
              </section>
            </TeacherSettings>
            ) : null
          ) : role === 'teacher' && activeTab === 'nav-meetings' ? (
            <TeacherMeetings meetings={teacherMeetings} average={avgEngagement}
              error={meetingsError} refresh={()=>fetchTeacherMeetings(userName)}
              id={teacherReportId} open={setTeacherReportId} end={handleEndMeeting}
              attendance={id=>{setSelectedAttendanceMeetingId(id);setActiveTab('nav-attendance')}} />
          ) : role === 'teacher' && activeTab === 'nav-analytics' ? (
            <TeacherAnalytics revision={endedTeacherMeetings.map(m=>m._id+':'+m.cfi).join(',')}
              open={id=>{setTeacherReportId(id);setActiveTab('nav-meetings')}} />
          ) : role === 'teacher' && activeTab === 'nav-students' ? (
            <div className="flex flex-col gap-6 animate-fadeUp">
              <div>
                <h2 className="text-[1.25rem] font-black text-snow">My Students</h2>
                <p className="text-[0.8rem] text-mist font-medium">Students assigned to your subjects by an admin. Joining a meeting does not enroll a student.</p>
              </div>

              <div className="flex p-4 rounded-2xl card-navy border border-black/5">
                <div className="relative w-full max-w-md">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-snow/30">
                    <SvgIcon paths={["M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"]} size={15} />
                  </span>
                  <input
                    type="text"
                    placeholder="Search mapped students by name, email, roll #..."
                    value={studentSearchQuery}
                    onChange={(e) => {
                      setStudentSearchQuery(e.target.value);
                      setStudentPage(1);
                    }}
                    className="neu-input w-full pl-10 pr-4 py-2.5 rounded-xl text-[0.85rem] outline-none"
                  />
                </div>
              </div>

              <div className="card-navy rounded-[22px] overflow-hidden border border-black/5">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-[rgba(59, 130, 246,0.12)] bg-black/[0.02]">
                        <th className="px-6 py-4 text-[0.82rem] font-bold text-mist uppercase tracking-wider">Learner Name</th>
                        <th className="px-6 py-4 text-[0.82rem] font-bold text-mist uppercase tracking-wider">Roll Number</th>
                        <th className="px-6 py-4 text-[0.82rem] font-bold text-mist uppercase tracking-wider">Degree Batch</th>
                        <th className="px-6 py-4 text-[0.82rem] font-bold text-mist uppercase tracking-wider">Assigned Subject</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-black/5">
                      {(() => {
                        const filtered = myStudents.filter(s => {
                          const term = studentSearchQuery.toLowerCase();
                          return `${s.firstName} ${s.lastName} ${s.email} ${s.rollNumber || ''} ${s.degreeBatch || ''}`.toLowerCase().includes(term);
                        });

                        const itemsPerPage = 5;
                        const totalPages = Math.ceil(filtered.length / itemsPerPage);
                        const startIndex = (studentPage - 1) * itemsPerPage;
                        const pageItems = filtered.slice(startIndex, startIndex + itemsPerPage);

                        if (filtered.length === 0) {
                          return (
                            <tr>
                              <td colSpan="4" className="px-6 py-10 text-center text-[0.85rem] text-mist font-medium">
                                {myStudents.length ? 'No students match your search.' : 'No students have been assigned to you yet.'}
                              </td>
                            </tr>
                          );
                        }

                        return (
                          <>
                            {pageItems.map((s) => (
                              <tr key={s._id} className="hover:bg-black/[0.02] transition-colors">
                                <td className="px-6 py-4">
                                  <div className="flex items-center gap-3">
                                    <div className="w-8.5 h-8.5 rounded-full flex items-center justify-center font-bold text-snow text-xs"
                                      style={{ background: "linear-gradient(135deg,#3B82F6,#FFFFFF)" }}>
                                      {(s.firstName[0] + s.lastName[0]).toUpperCase()}
                                    </div>
                                    <div>
                                      <div className="text-[0.86rem] font-bold text-snow">{s.firstName} {s.lastName}</div>
                                      <div className="text-[0.72rem] text-mist">{s.email}</div>
                                    </div>
                                  </div>
                                </td>
                                <td className="px-6 py-4 font-mono text-[0.78rem] font-bold text-snow">
                                  {s.rollNumber || <span className="text-mist font-normal italic">Unassigned</span>}
                                </td>
                                <td className="px-6 py-4 text-[0.82rem] font-semibold text-snow">
                                  {s.degreeBatch || <span className="text-mist font-normal italic">None</span>}
                                </td>
                                <td className="px-6 py-4">
                                  <span className="px-2.5 py-0.5 rounded text-[0.7rem] font-extrabold text-teal-400 bg-teal-500/10 border border-teal-500/25">
                                    {s.mappedSubject || 'Enrolled Course'}
                                  </span>
                                </td>
                              </tr>
                            ))}
                            {totalPages > 1 && (
                              <tr>
                                <td colSpan="4" className="px-6 py-4">
                                  <div className="flex items-center justify-between">
                                    <span className="text-[0.76rem] text-mist">
                                      Showing page {studentPage} of {totalPages} ({filtered.length} students total)
                                    </span>
                                    <div className="flex gap-2">
                                      <button
                                        disabled={studentPage === 1}
                                        onClick={() => setStudentPage(studentPage - 1)}
                                        className="px-3 py-1.5 rounded-lg text-[0.74rem] font-bold text-snow border border-black/10 bg-black/5 hover:bg-black/5 disabled:opacity-40 disabled:pointer-events-none transition-all"
                                      >
                                        Previous
                                      </button>
                                      <button
                                        disabled={studentPage === totalPages}
                                        onClick={() => setStudentPage(studentPage + 1)}
                                        className="px-3 py-1.5 rounded-lg text-[0.74rem] font-bold text-snow border border-black/10 bg-black/5 hover:bg-black/5 disabled:opacity-40 disabled:pointer-events-none transition-all"
                                      >
                                        Next
                                      </button>
                                    </div>
                                  </div>
                                </td>
                              </tr>
                            )}
                          </>
                        );
                      })()}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : role === 'teacher' && activeTab === 'nav-attendance' ? (
            <TeacherAttendance selected={selectedAttendanceMeetingId} onSelect={setSelectedAttendanceMeetingId} />
          ) : role === 'student' && activeTab !== 'nav-settings' ? (
            <StudentDashboard key={activeTab} data={studentData} tab={activeTab} navigate={setActiveTab}
              refresh={()=>reloadStudent(n=>n+1)}/>
          ) : (role==='teacher'||role==='student') && activeTab === 'nav-settings' ? (
            <TeacherSettings user={currentUser||{email:userEmail}} edit={()=>{
              setProfileForm({firstName:currentUser?.firstName||'',lastName:currentUser?.lastName||'',email:userEmail,currentPassword:'',password:''});
              setProfileSuccess('');setProfileError('');setIsProfileModalOpen(true);
            }}>
              <Preferences student={role==='student'} values={bellPrefs} change={updateBell} error={prefError}/>
            </TeacherSettings>
          ) : (
            <>
              {/* ── PRIMARY ACTION CARDS ─────────────────── */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {role === "teacher" ? (
                  <>
                    {/* Create / Start Meeting */}
                    <Link
                      href="/dashboard/create-meeting"
                      id="cta-create-meeting"
                      className="group relative overflow-hidden rounded-[24px] p-8 flex flex-col gap-4 transition-all hover:-translate-y-1 hover:shadow-[0_20px_50px_rgba(59, 130, 246,0.25)]"
                      style={{
                        background: "linear-gradient(135deg,#FFFFFF 0%,#FFFFFF 100%)",
                        border: "1px solid rgba(59, 130, 246,0.25)",
                      }}
                    >
                      <div
                        className="absolute -top-8 -right-8 w-36 h-36 rounded-full pointer-events-none"
                        style={{
                          background:
                            "radial-gradient(circle,rgba(59, 130, 246,0.15) 0%,transparent 70%)",
                        }}
                      />
                      <div
                        className="w-12 h-12 rounded-2xl flex items-center justify-center text-snow"
                        style={{
                          background: "rgba(59, 130, 246,0.15)",
                          border: "1px solid rgba(59, 130, 246,0.30)",
                        }}
                      >
                        <svg
                          width="22"
                          height="22"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <polygon points="23 7 16 12 23 17 23 7" />
                          <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
                        </svg>
                      </div>
                      <div>
                        <h2 className="text-[1.25rem] font-black text-snow mb-1.5">
                          Start a New Meeting
                        </h2>
                        <p className="text-[0.87rem] text-mist leading-[1.6]">
                          Create a classroom session instantly. Get a 6-digit code to
                          share with students.
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 text-[0.82rem] font-bold text-mist group-hover:text-snow transition-colors mt-auto">
                        Create Meeting
                        <svg
                          width="14"
                          height="14"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M5 12h14M12 5l7 7-7 7" />
                        </svg>
                      </div>
                    </Link>

                    {/* Join Meeting */}
                    <Link
                      href="/dashboard/join-meeting"
                      id="cta-join-meeting"
                      className="group relative overflow-hidden rounded-[24px] p-8 flex flex-col gap-4 transition-all hover:-translate-y-1 hover:shadow-[0_20px_50px_rgba(59, 130, 246,0.25)] card-navy"
                    >
                      <div
                        className="absolute -top-8 -right-8 w-36 h-36 rounded-full pointer-events-none"
                        style={{
                          background:
                            "radial-gradient(circle,rgba(59, 130, 246,0.15) 0%,transparent 70%)",
                        }}
                      />
                      <div
                        className="w-12 h-12 rounded-2xl flex items-center justify-center text-snow"
                        style={{
                          background: "rgba(59, 130, 246,0.15)",
                          border: "1px solid rgba(59, 130, 246,0.30)",
                        }}
                      >
                        <svg
                          width="22"
                          height="22"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
                          <polyline points="10 17 15 12 10 7" />
                          <line x1="15" y1="12" x2="3" y2="12" />
                        </svg>
                      </div>
                      <div>
                        <h2 className="text-[1.25rem] font-black text-snow mb-1.5">
                          Join a Meeting
                        </h2>
                        <p className="text-[0.87rem] text-mist leading-[1.6]">
                          Enter a 6-digit class code or browse live sessions to join
                          your classroom.
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 text-[0.82rem] font-bold text-mist group-hover:text-snow transition-colors mt-auto">
                        Join Now
                        <svg
                          width="14"
                          height="14"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M5 12h14M12 5l7 7-7 7" />
                        </svg>
                      </div>
                    </Link>
                  </>
                ) : role === "admin" ? (
                  <>
                    {/* Manage User Database */}
                    <button
                      onClick={() => setActiveTab("nav-database")}
                      id="cta-manage-db"
                      className="group text-left relative overflow-hidden rounded-[24px] p-8 flex flex-col gap-4 transition-all hover:-translate-y-1 hover:shadow-[0_20px_50px_rgba(59, 130, 246,0.25)]"
                      style={{
                        background: "linear-gradient(135deg,#FFFFFF 0%,#FFFFFF 100%)",
                        border: "1px solid rgba(59, 130, 246,0.25)",
                      }}
                    >
                      <div
                        className="absolute -top-8 -right-8 w-36 h-36 rounded-full pointer-events-none"
                        style={{
                          background: "radial-gradient(circle,rgba(59, 130, 246,0.15) 0%,transparent 70%)",
                        }}
                      />
                      <div
                        className="w-12 h-12 rounded-2xl flex items-center justify-center text-snow"
                        style={{
                          background: "rgba(59, 130, 246,0.15)",
                          border: "1px solid rgba(59, 130, 246,0.30)",
                        }}
                      >
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                          <rect x="3" y="3" width="7" height="9" rx="1" />
                          <rect x="14" y="3" width="7" height="5" rx="1" />
                          <rect x="14" y="12" width="7" height="9" rx="1" />
                          <rect x="3" y="16" width="7" height="5" rx="1" />
                        </svg>
                      </div>
                      <div>
                        <h2 className="text-[1.25rem] font-black text-snow mb-1.5">
                          Manage User Database
                        </h2>
                        <p className="text-[0.87rem] text-mist leading-[1.6]">
                          Perform CRUD operations on user accounts, promote teachers or admins, and update credentials.
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 text-[0.82rem] font-bold text-mist group-hover:text-snow transition-colors mt-auto">
                        Open Database Console
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                          <path d="M5 12h14M12 5l7 7-7 7" />
                        </svg>
                      </div>
                    </button>

                    {/* System Settings Console */}
                    <button
                      onClick={() => setActiveTab("nav-settings")}
                      id="cta-system-settings"
                      className="group text-left relative overflow-hidden rounded-[24px] p-8 flex flex-col gap-4 transition-all hover:-translate-y-1 hover:shadow-[0_20px_50px_rgba(59, 130, 246,0.25)] card-navy"
                    >
                      <div
                        className="absolute -top-8 -right-8 w-36 h-36 rounded-full pointer-events-none"
                        style={{
                          background: "radial-gradient(circle,rgba(59, 130, 246,0.15) 0%,transparent 70%)",
                        }}
                      />
                      <div
                        className="w-12 h-12 rounded-2xl flex items-center justify-center text-snow"
                        style={{
                          background: "rgba(59, 130, 246,0.15)",
                          border: "1px solid rgba(59, 130, 246,0.30)",
                        }}
                      >
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                          <circle cx="12" cy="12" r="3" />
                          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
                        </svg>
                      </div>
                      <div>
                        <h2 className="text-[1.25rem] font-black text-snow mb-1.5">
                          System Settings
                        </h2>
                        <p className="text-[0.87rem] text-mist leading-[1.6]">
                          Monitor server status, database connections, and review general system health metrics.
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 text-[0.82rem] font-bold text-mist group-hover:text-snow transition-colors mt-auto">
                        Configure System
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                          <path d="M5 12h14M12 5l7 7-7 7" />
                        </svg>
                      </div>
                    </button>
                  </>
                ) : null}
              </div>

              {/* ── STATS ROW ─────────────────────────────── */}
              <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
                {teacherStats.map((card) => (
                  <div
                    key={card.id}
                    id={card.id}
                    className="flex flex-col gap-3 p-5 rounded-[18px] transition-all hover:-translate-y-0.5 card-navy"
                  >
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center text-snow"
                      style={{
                        background: "rgba(59, 130, 246,0.15)",
                        border: "1px solid rgba(59, 130, 246,0.30)",
                      }}
                    >
                      <SvgIcon paths={card.icon} size={17} />
                    </div>
                    <div>
                      <p className="text-[0.77rem] text-mist font-medium mb-0.5">
                        {card.label}
                      </p>
                      <p className="text-[1.75rem] font-black text-snow leading-none">
                        {card.value}
                      </p>
                    </div>
                    <span className="text-[0.72rem] font-semibold px-2 py-0.5 rounded-full self-start badge-copper">
                      {card.delta}
                    </span>
                  </div>
                ))}
              </div>

              {/* ── LIVE CLASSES + UPCOMING ─────────────── */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                {/* Live Classes */}
                <div
                  id="live-classes-card"
                  className="lg:col-span-2 rounded-[20px] overflow-hidden card-navy"
                >
                  <div className="flex items-center justify-between px-6 py-4 border-b border-[rgba(59, 130, 246,0.14)]">
                    <div className="flex items-center gap-2.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#3B82F6] animate-pulse" />
                      <h2 className="text-[0.95rem] font-bold text-snow">
                        Live Classes
                      </h2>
                      <span className="text-[0.72rem] font-bold text-snow px-2 py-0.5 rounded-full badge-copper">
                        {activeMeetings.length} active
                      </span>
                    </div>
                    <Link
                      href="/dashboard/join-meeting"
                      className="text-[0.8rem] font-semibold text-mist hover:text-snow transition-colors"
                    >
                      Join one →
                    </Link>
                  </div>
                  <div className="divide-y divide-[rgba(59, 130, 246,0.12)]">
                    {activeMeetings.length === 0 ? (
                      <div className="px-6 py-10 text-center text-[0.85rem] text-mist flex flex-col items-center gap-2">
                        <span className="text-[1.5rem]">🏫</span>
                        No live classroom sessions active currently.
                      </div>
                    ) : (
                      activeMeetings.map((cls) => (
                        <div
                          key={cls._id}
                          id={cls._id}
                          className="flex items-center gap-4 px-6 py-4 hover:bg-[rgba(59, 130, 246,0.06)] transition-colors"
                        >
                          <div
                            className="w-10 h-10 rounded-xl flex items-center justify-center text-snow font-black text-[0.78rem] flex-shrink-0"
                            style={{
                              background:
                                "linear-gradient(135deg,rgba(59, 130, 246,0.22),rgba(59, 130, 246,0.08))",
                              border: "1px solid rgba(59, 130, 246,0.28)",
                            }}
                          >
                            {cls.title.slice(0, 3).toUpperCase()}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-[0.88rem] font-semibold text-snow truncate">
                              {cls.title}
                            </p>
                            <p className="text-[0.76rem] text-mist">
                              {cls.teacherName} · {cls.participants.filter(p => p.role === 'student').length} students · active
                            </p>
                          </div>
                          <div className="flex items-center gap-2 flex-shrink-0">
                            <span className="text-[0.72rem] font-bold text-snow px-2 py-1 rounded-lg bg-[rgba(59, 130, 246,0.16)] border border-[rgba(59, 130, 246,0.25)] font-mono tracking-wider">
                              {cls.code}
                            </span>
                            <Link
                              href={`/dashboard/classroom/${cls.code}?role=${role}`}
                              className="px-3.5 py-1.5 rounded-xl text-[0.78rem] font-bold text-white btn-primary whitespace-nowrap"
                            >
                              Join
                            </Link>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* My Students Roster (Only for Teacher role) */}
                {role === "teacher" && (
                  <div className="rounded-[20px] overflow-hidden card-navy flex flex-col">
                    <div className="px-5 py-4 border-b border-[rgba(59, 130, 246,0.14)] flex items-center justify-between">
                      <h2 className="text-[0.95rem] font-bold text-snow">
                        My Students
                      </h2>
                      <span className="text-[0.72rem] font-bold text-snow px-2 py-0.5 rounded-full badge-copper">
                        {myStudents.length} mapped
                      </span>
                    </div>
                    <div className="divide-y divide-[rgba(59, 130, 246,0.12)] overflow-y-auto max-h-[300px]">
                      {myStudents.length === 0 ? (
                        <div className="px-5 py-10 text-center text-[0.82rem] text-mist flex flex-col items-center gap-2">
                          <span className="text-[1.3rem]">👨‍🎓</span>
                          No students mapped to you yet.
                        </div>
                      ) : (
                        myStudents.map((stud) => (
                          <div key={stud._id} className="flex items-center gap-3 px-5 py-3 hover:bg-white/[0.01] transition-colors">
                            <div className="w-8 h-8 rounded-full flex items-center justify-center font-bold text-snow text-xs flex-shrink-0"
                              style={{ background: "linear-gradient(135deg,#3B82F6,#FFFFFF)" }}>
                              {(stud.firstName[0] + stud.lastName[0]).toUpperCase()}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-[0.82rem] font-bold text-snow truncate">
                                {stud.firstName} {stud.lastName}
                              </p>
                              <p className="text-[0.7rem] text-mist truncate">
                                {stud.rollNumber || 'No Roll #'} · {stud.degreeBatch || 'No Batch'}
                              </p>
                            </div>
                            <span className="px-2 py-0.5 rounded text-[0.64rem] font-extrabold text-teal-400 bg-teal-500/10 border border-teal-500/25 flex-shrink-0">
                              {stud.mappedSubject || 'Class'}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}

              </div>

              {/* ── RECENT SESSIONS ──────────────────────── */}
              <div
                id="recent-sessions-card"
                className="rounded-[20px] overflow-hidden card-navy"
              >
                <div className="flex items-center justify-between px-6 py-4 border-b border-[rgba(59, 130, 246,0.14)]">
                  <h2 className="text-[0.95rem] font-bold text-snow">
                    Recent Sessions
                  </h2>
                  <button onClick={role==="teacher"?()=>{setTeacherReportId("");setActiveTab("nav-meetings")}:undefined} className="text-[0.8rem] font-semibold text-mist hover:text-snow transition-colors">
                    View all →
                  </button>
                </div>
                <div className="divide-y divide-[rgba(59, 130, 246,0.12)]">
                  {(() => {
                    const endedMeetingsForRole = endedTeacherMeetings;
                    if (endedMeetingsForRole.length === 0) {
                      return (
                        <div className="px-6 py-10 text-center text-[0.85rem] text-mist flex flex-col items-center gap-2">
                          <span className="text-[1.5rem]">🎥</span>
                          No recent classroom sessions found.
                        </div>
                      );
                    }

                    return endedMeetingsForRole.map((s) => {
                      const displayScore = s.cfi;
                      return (
                        <div
                          key={s._id}
                          id={s._id}
                          className="flex items-center gap-4 px-6 py-4 hover:bg-[rgba(59, 130, 246,0.06)] transition-colors"
                        >
                          <div
                            className="w-9 h-9 rounded-xl flex items-center justify-center text-snow flex-shrink-0"
                            style={{
                              background: "rgba(59, 130, 246,0.15)",
                              border: "1px solid rgba(59, 130, 246,0.30)",
                            }}
                          >
                            <SvgIcon
                              paths={[
                                "M15 10l4.553-2.069A1 1 0 0 1 21 8.914V15.086a1 1 0 0 1-1.447.914L15 14M3 8a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8z",
                              ]}
                              size={16}
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-[0.88rem] font-semibold text-snow truncate">
                              {s.title}
                            </p>
                            <p className="text-[0.76rem] text-mist">
                              {new Date(s.createdAt).toLocaleDateString()} · {s.teacherName}
                            </p>
                          </div>
                          <div className="flex items-center gap-3 flex-shrink-0">
                            {<span className="font-semibold text-blue-700">{displayScore == null ? "No data" : displayScore+"%"}</span>}
                            <button
                              onClick={() => {
                                setTeacherReportId(s._id);
                                setActiveTab("nav-meetings");
                              }}
                              className="text-[0.78rem] font-semibold text-mist hover:text-snow transition-colors"
                            >
                              View Report →
                            </button>
                          </div>
                        </div>
                      );
                    });
                  })()}
                </div>
              </div>
            </>
          )}
        </div>
      </main>

      {/* ── USER PROFILE MODAL ─────────────────── */}
      {isProfileModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="fixed inset-0" onClick={() => setIsProfileModalOpen(false)} />
          <div className="relative card-navy rounded-[24px] max-w-[460px] w-full p-8 border border-[rgba(59, 130, 246,0.25)] shadow-2xl animate-modal-in">
            <h3 className="text-xl font-black mb-1">My Profile</h3>
            <p className="text-sm text-slate-600 mb-6">Edit your name. Manage your password in Settings.</p>
            {role==='admin'&&<p className="mb-4 text-sm">Administrator</p>}
            {role==='student' && <p className="text-sm mb-4 text-slate-600">{['Student',currentUser?.rollNumber,currentUser?.degreeBatch].filter(Boolean).join(' · ')}</p>}
            {role==='teacher' && <div className="border-y border-slate-100 py-3 mb-4 text-sm text-slate-600">
              <strong>Teacher</strong>{currentUser?.department && ' · '+currentUser.department}
              {currentUser?.subjects?.length>0 && <div className="mt-1">{currentUser.subjects.join(' · ')}</div>}
            </div>}

            {profileSuccess && (
              <div className="mb-4 px-4 py-3 rounded-xl text-[0.82rem] font-semibold text-blue-500 bg-[rgba(59,130,246,0.10)] border border-[rgba(59,130,246,0.20)]">
                ✓ {profileSuccess}
              </div>
            )}
            {profileError && (
              <div className="mb-4 px-4 py-3 rounded-xl text-[0.82rem] font-semibold text-red-400 bg-red-500/10 border border-red-500/20">
                ⚠ {profileError}
              </div>
            )}

            <form onSubmit={handleUpdateProfile} className="flex flex-col gap-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[0.78rem] font-semibold text-snow/70">First Name</label>
                  <input
                    type="text"
                    required
                    placeholder="First Name"
                    value={profileForm.firstName}
                    onChange={(e) => setProfileForm({ ...profileForm, firstName: e.target.value })}
                    className="neu-input px-4 py-2.5 rounded-xl text-[0.88rem] outline-none"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-[0.78rem] font-semibold text-snow/70">Last Name</label>
                  <input
                    type="text"
                    required
                    placeholder="Last Name"
                    value={profileForm.lastName}
                    onChange={(e) => setProfileForm({ ...profileForm, lastName: e.target.value })}
                    className="neu-input px-4 py-2.5 rounded-xl text-[0.88rem] outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-[0.78rem] font-semibold text-snow/70">Email Address</label>
                  <span className="text-[0.68rem] font-semibold text-mist">Cannot be changed</span>
                </div>
                <div className="relative">
                  <input
                    type="email"
                    value={userEmail}
                    disabled
                    readOnly
                    tabIndex={-1}
                    spellCheck={false}
                    autoComplete="off"
                    className="neu-input w-full pl-4 pr-10 py-2.5 rounded-xl text-[0.88rem] outline-none opacity-65 cursor-not-allowed select-none pointer-events-none bg-slate-100"
                  />
                  <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-snow/40 pointer-events-none">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                    </svg>
                  </span>
                </div>
              </div>


              <div className="flex justify-end gap-3 mt-4">
                <button
                  type="button"
                  onClick={() => setIsProfileModalOpen(false)}
                  className="px-5 py-2.5 rounded-xl text-[0.85rem] font-bold text-mist hover:text-snow hover:bg-black/5 transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={profileUpdating}
                  className="btn-primary px-5 py-2.5 rounded-xl text-[0.85rem] font-bold disabled:opacity-50"
                >
                  {profileUpdating ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── CREATE USER MODAL ─────────────────── */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="fixed inset-0" onClick={() => setIsCreateModalOpen(false)} />
          <div className="relative card-navy rounded-[24px] max-w-[460px] max-h-[90vh] overflow-y-auto w-full p-8 border border-[rgba(59, 130, 246,0.25)] shadow-2xl animate-modal-in">
            <h3 className="text-[1.25rem] font-black text-snow mb-1">Create New User</h3>
            <p className="text-[0.8rem] text-mist mb-6">Register a new user directly into the database.</p>

            <form onSubmit={handleCreateUser} className="flex flex-col gap-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[0.78rem] font-semibold text-snow/70">First Name</label>
                  <input
                    type="text"
                    required
                    placeholder="John"
                    value={crudForm.firstName}
                    onChange={(e) => setCrudForm({ ...crudForm, firstName: e.target.value })}
                    className="neu-input px-4 py-2.5 rounded-xl text-[0.88rem] outline-none"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-[0.78rem] font-semibold text-snow/70">Last Name</label>
                  <input
                    type="text"
                    required
                    placeholder="Doe"
                    value={crudForm.lastName}
                    onChange={(e) => setCrudForm({ ...crudForm, lastName: e.target.value })}
                    className="neu-input px-4 py-2.5 rounded-xl text-[0.88rem] outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[0.78rem] font-semibold text-snow/70">Email Address</label>
                <input
                  type="email"
                  required
                  placeholder="john.doe@school.edu"
                  value={crudForm.email}
                  onChange={(e) => setCrudForm({ ...crudForm, email: e.target.value })}
                  className="neu-input w-full px-4 py-2.5 rounded-xl text-[0.88rem] outline-none"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[0.78rem] font-semibold text-snow/70">Password</label>
                <div className="relative">
                  <input
                    type={showCrudPw ? "text" : "password"}
                    required
                    placeholder="Min 6 characters"
                    value={crudForm.password}
                    onChange={(e) => setCrudForm({ ...crudForm, password: e.target.value })}
                    className="neu-input w-full pl-4 pr-10 py-2.5 rounded-xl text-[0.88rem] outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCrudPw(!showCrudPw)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-snow/30 hover:text-snow transition-colors z-10"
                  >
                    {showCrudPw ? (
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                        <line x1="1" y1="1" x2="23" y2="23" />
                      </svg>
                    ) : (
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[0.78rem] font-semibold text-snow/70">Role</label>
                <select
                  value={crudForm.role}
                  onChange={(e) => setCrudForm({ ...crudForm, role: e.target.value })}
                  className="neu-input px-3.5 py-2.5 rounded-xl text-[0.88rem] outline-none cursor-pointer text-snow"
                  style={{ background: "#FFFFFF" }}
                >
                  <option value="student">Student</option>
                  <option value="teacher">Teacher</option>
                  <option value="admin">Admin</option>
                </select>
              </div>

              {crudForm.role === "teacher" && (
                <>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[0.78rem] font-semibold text-snow/70">Department</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Computer Science"
                      value={crudForm.department || ""}
                      onChange={(e) => setCrudForm({ ...crudForm, department: e.target.value })}
                      className="neu-input w-full px-4 py-2.5 rounded-xl text-[0.88rem] outline-none"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[0.78rem] font-semibold text-snow/70">Subjects / Courses (Comma-separated)</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Data Science Core, Deep Learning"
                      value={crudForm.subjects || ""}
                      onChange={(e) => setCrudForm({ ...crudForm, subjects: e.target.value })}
                      className="neu-input w-full px-4 py-2.5 rounded-xl text-[0.88rem] outline-none"
                    />
                  </div>
                </>
              )}

              {crudForm.role === "student" && (
                <>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[0.78rem] font-semibold text-snow/70">Roll Number</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. cs-101"
                      value={crudForm.rollNumber || ""}
                      onChange={(e) => setCrudForm({ ...crudForm, rollNumber: e.target.value })}
                      className="neu-input w-full px-4 py-2.5 rounded-xl text-[0.88rem] outline-none"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[0.78rem] font-semibold text-snow/70">Degree Batch</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. BSCS 2022-2026"
                      value={crudForm.degreeBatch || ""}
                      onChange={(e) => setCrudForm({ ...crudForm, degreeBatch: e.target.value })}
                      className="neu-input w-full px-4 py-2.5 rounded-xl text-[0.88rem] outline-none"
                    />
                  </div>
                </>
              )}

              <div className="flex items-center gap-3 mt-4">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="flex-1 py-3 rounded-xl font-bold text-[0.85rem] text-snow/70 hover:bg-black/5 border border-black/10 transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 rounded-xl font-bold text-[0.85rem] text-snow btn-primary transition-all"
                >
                  Create User
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── ADD STUDENT DIRECT MODAL ─────────── */}
      {isAddStudentModalOpen && selectedTeacherForStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="fixed inset-0" onClick={() => { setIsAddStudentModalOpen(false); setSelectedTeacherForStudent(null); }} />
          <div className="relative card-navy rounded-[24px] max-w-[460px] max-h-[90vh] overflow-y-auto w-full p-8 border border-[rgba(59, 130, 246,0.25)] shadow-2xl animate-modal-in">
            <h3 className="text-[1.25rem] font-black text-snow mb-1">Add Student to Teacher</h3>
            <p className="text-[0.8rem] text-mist mb-6">
              Create a student account and link directly under <strong>Instructor {selectedTeacherForStudent.firstName} {selectedTeacherForStudent.lastName}</strong>.
            </p>

            <form onSubmit={handleAddStudentSubmit} className="flex flex-col gap-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[0.78rem] font-semibold text-snow/70">First Name</label>
                  <input
                    type="text"
                    required
                    placeholder="First Name"
                    value={addStudentForm.firstName}
                    onChange={(e) => setAddStudentForm({ ...addStudentForm, firstName: e.target.value })}
                    className="neu-input px-4 py-2.5 rounded-xl text-[0.88rem] outline-none"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-[0.78rem] font-semibold text-snow/70">Last Name</label>
                  <input
                    type="text"
                    required
                    placeholder="Last Name"
                    value={addStudentForm.lastName}
                    onChange={(e) => setAddStudentForm({ ...addStudentForm, lastName: e.target.value })}
                    className="neu-input px-4 py-2.5 rounded-xl text-[0.88rem] outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[0.78rem] font-semibold text-snow/70">Email Address</label>
                <input
                  type="email"
                  required
                  placeholder="student@school.edu"
                  value={addStudentForm.email}
                  onChange={(e) => setAddStudentForm({ ...addStudentForm, email: e.target.value })}
                  className="neu-input w-full px-4 py-2.5 rounded-xl text-[0.88rem] outline-none"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[0.78rem] font-semibold text-snow/70">Password</label>
                <input
                  type="text"
                  required
                  placeholder="Min 6 characters"
                  value={addStudentForm.password}
                  onChange={(e) => setAddStudentForm({ ...addStudentForm, password: e.target.value })}
                  className="neu-input w-full px-4 py-2.5 rounded-xl text-[0.88rem] outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[0.78rem] font-semibold text-snow/70">Roll Number</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. cs-101"
                    value={addStudentForm.rollNumber}
                    onChange={(e) => setAddStudentForm({ ...addStudentForm, rollNumber: e.target.value })}
                    className="neu-input w-full px-4 py-2.5 rounded-xl text-[0.88rem] outline-none"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-[0.78rem] font-semibold text-snow/70">Degree Batch</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. BSCS 2022-2026"
                    value={addStudentForm.degreeBatch}
                    onChange={(e) => setAddStudentForm({ ...addStudentForm, degreeBatch: e.target.value })}
                    className="neu-input w-full px-4 py-2.5 rounded-xl text-[0.88rem] outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[0.78rem] font-semibold text-snow/70">Select Assigned Subject</label>
                <select
                  required
                  value={addStudentForm.mappedSubject}
                  onChange={(e) => setAddStudentForm({ ...addStudentForm, mappedSubject: e.target.value })}
                  className="neu-input px-3.5 py-2.5 rounded-xl text-[0.88rem] outline-none cursor-pointer text-snow"
                  style={{ background: "#FFFFFF" }}
                >
                  {selectedTeacherForStudent.subjects && selectedTeacherForStudent.subjects.length > 0 ? (
                    selectedTeacherForStudent.subjects.map((sub, idx) => (
                      <option key={idx} value={sub}>{sub}</option>
                    ))
                  ) : (
                    <option value="">No subjects assigned to this teacher</option>
                  )}
                </select>
              </div>

              <div className="flex items-center gap-3 mt-4">
                <button
                  type="button"
                  onClick={() => { setIsAddStudentModalOpen(false); setSelectedTeacherForStudent(null); }}
                  className="flex-1 py-3 rounded-xl font-bold text-[0.85rem] text-snow/70 hover:bg-black/5 border border-black/10 transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 rounded-xl font-bold text-[0.85rem] text-snow btn-primary transition-all"
                >
                  Register & Link
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── EDIT USER MODAL ───────────────────── */}
      {isEditModalOpen && selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="fixed inset-0" onClick={() => setIsEditModalOpen(false)} />
          <div className="relative card-navy rounded-[24px] max-w-[460px] max-h-[90vh] overflow-y-auto w-full p-8 border border-[rgba(59, 130, 246,0.25)] shadow-2xl animate-modal-in">
            <h3 className="text-[1.25rem] font-black text-snow mb-1">Edit User Profile</h3>
            <p className="text-[0.8rem] text-mist mb-6">Modify user credentials and system access permissions.</p>

            <form onSubmit={handleEditUser} className="flex flex-col gap-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[0.78rem] font-semibold text-snow/70">First Name</label>
                  <input
                    type="text"
                    required
                    value={crudForm.firstName}
                    onChange={(e) => setCrudForm({ ...crudForm, firstName: e.target.value })}
                    className="neu-input px-4 py-2.5 rounded-xl text-[0.88rem] outline-none"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-[0.78rem] font-semibold text-snow/70">Last Name</label>
                  <input
                    type="text"
                    required
                    value={crudForm.lastName}
                    onChange={(e) => setCrudForm({ ...crudForm, lastName: e.target.value })}
                    className="neu-input px-4 py-2.5 rounded-xl text-[0.88rem] outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[0.78rem] font-semibold text-snow/70">Email Address</label>
                <input
                  type="email"
                  required
                  value={crudForm.email}
                  onChange={(e) => setCrudForm({ ...crudForm, email: e.target.value })}
                  className="neu-input w-full px-4 py-2.5 rounded-xl text-[0.88rem] outline-none"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[0.78rem] font-semibold text-snow/70">Reset Password (Optional)</label>
                <div className="relative">
                  <input
                    type={showCrudPw ? "text" : "password"}
                    placeholder="Leave blank to keep current"
                    value={crudForm.password}
                    onChange={(e) => setCrudForm({ ...crudForm, password: e.target.value })}
                    className="neu-input w-full pl-4 pr-10 py-2.5 rounded-xl text-[0.88rem] outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCrudPw(!showCrudPw)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-snow/30 hover:text-snow transition-colors z-10"
                  >
                    {showCrudPw ? (
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                        <line x1="1" y1="1" x2="23" y2="23" />
                      </svg>
                    ) : (
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[0.78rem] font-semibold text-snow/70">Role</label>
                <select
                  value={crudForm.role}
                  onChange={(e) => setCrudForm({ ...crudForm, role: e.target.value })}
                  disabled={selectedUser.email === userEmail}
                  className="neu-input px-3.5 py-2.5 rounded-xl text-[0.88rem] outline-none cursor-pointer text-snow disabled:opacity-50 disabled:cursor-not-allowed"
                  style={{ background: "#FFFFFF" }}
                >
                  <option value="student">Student</option>
                  <option value="teacher">Teacher</option>
                  <option value="admin">Admin</option>
                </select>
              </div>

              {crudForm.role === "teacher" && (
                <>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[0.78rem] font-semibold text-snow/70">Department</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Computer Science"
                      value={crudForm.department || ""}
                      onChange={(e) => setCrudForm({ ...crudForm, department: e.target.value })}
                      className="neu-input w-full px-4 py-2.5 rounded-xl text-[0.88rem] outline-none"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[0.78rem] font-semibold text-snow/70">Subjects / Courses (Comma-separated)</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Data Science Core, Deep Learning"
                      value={crudForm.subjects || ""}
                      onChange={(e) => setCrudForm({ ...crudForm, subjects: e.target.value })}
                      className="neu-input w-full px-4 py-2.5 rounded-xl text-[0.88rem] outline-none"
                    />
                  </div>
                </>
              )}

              {crudForm.role === "student" && (
                <>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[0.78rem] font-semibold text-snow/70">Roll Number</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. cs-101"
                      value={crudForm.rollNumber || ""}
                      onChange={(e) => setCrudForm({ ...crudForm, rollNumber: e.target.value })}
                      className="neu-input w-full px-4 py-2.5 rounded-xl text-[0.88rem] outline-none"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[0.78rem] font-semibold text-snow/70">Degree Batch</label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. BSCS 2022-2026"
                      value={crudForm.degreeBatch || ""}
                      onChange={(e) => setCrudForm({ ...crudForm, degreeBatch: e.target.value })}
                      className="neu-input w-full px-4 py-2.5 rounded-xl text-[0.88rem] outline-none"
                    />
                  </div>
                </>
              )}

              <div className="flex items-center gap-3 mt-4">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="flex-1 py-3 rounded-xl font-bold text-[0.85rem] text-snow/70 hover:bg-black/5 border border-black/10 transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 rounded-xl font-bold text-[0.85rem] text-snow btn-primary transition-all"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── DELETE USER MODAL ─────────────────── */}
      {isDeleteModalOpen && selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="fixed inset-0" onClick={() => setIsDeleteModalOpen(false)} />
          <div className="relative card-navy rounded-[24px] max-w-[420px] w-full p-8 border border-red-500/20 shadow-2xl animate-modal-in">
            <h3 className="text-[1.25rem] font-black text-red-400 mb-2">Delete User Account</h3>
            <p className="text-[0.85rem] text-mist leading-relaxed mb-6">
              Are you sure you want to permanently delete <strong className="text-white font-bold">{selectedUser.firstName} {selectedUser.lastName}</strong> ({selectedUser.email})? This action is irreversible.
            </p>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setIsDeleteModalOpen(false)}
                className="flex-1 py-3 rounded-xl font-bold text-[0.85rem] text-snow/70 hover:bg-black/5 border border-black/10 transition-all"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteUser}
                className="flex-1 py-3 rounded-xl font-bold text-[0.85rem] text-white bg-red-500 hover:bg-red-600 transition-all"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── END MEETING MODAL ─────────────────── */}
      {isEndMeetingModalOpen && meetingCodeToEnd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="fixed inset-0" onClick={() => { setIsEndMeetingModalOpen(false); setMeetingCodeToEnd(""); }} />
          <div className="relative card-navy rounded-[24px] max-w-[420px] w-full p-8 border border-red-500/20 shadow-2xl animate-modal-in">
            <h3 className="text-[1.25rem] font-black text-red-400 mb-2">End Classroom Session</h3>
            <p className="text-[0.85rem] text-mist leading-relaxed mb-6">
              Are you sure you want to end this classroom session (<strong className="text-white font-bold">{meetingCodeToEnd}</strong>)? This will disconnect all students immediately.
            </p>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => { setIsEndMeetingModalOpen(false); setMeetingCodeToEnd(""); }}
                className="flex-1 py-3 rounded-xl font-bold text-[0.85rem] text-snow/70 hover:bg-black/5 border border-black/10 transition-all"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmEndMeeting}
                className="flex-1 py-3 rounded-xl font-bold text-[0.85rem] text-white bg-red-500 hover:bg-red-600 transition-all"
              >
                End Session
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── FLOATING NOTIFICATION TOAST ─────────────────── */}
      {notification && (
        <div className="fixed top-6 right-6 z-50 animate-modal-in">
          <div className={`flex items-center gap-3 px-5 py-4 rounded-2xl border shadow-2xl ${notification.type === 'success'
            ? 'bg-blue-500/10 border-blue-500/20 text-blue-400'
            : 'bg-red-500/10 border-red-500/20 text-red-400'
            }`}>
            <span className="text-lg font-bold">{notification.type === 'success' ? '✓' : '⚠'}</span>
            <p className="text-[0.88rem] font-bold text-snow">{notification.message}</p>
            <button
              onClick={() => setNotification(null)}
              className="text-snow/40 hover:text-snow text-[0.8rem] ml-2 font-bold"
            >
              ✕
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
