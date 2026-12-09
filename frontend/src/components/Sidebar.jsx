
import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  BookOpen,
  UserPlus,
  MessageSquare,
  Layers,
  CreditCard,
  CalendarCheck,
  GraduationCap,
  ClipboardList,
  FileText,
  Award,
  BarChart3,
  Settings,
  User,
  FolderOpen,
  LogOut,
  Bell,
  ShieldCheck,
  ClipboardCheck,
  Library,
  Target
} from "lucide-react";

import { getCurrentUser, clearAuth } from "../utils/auth";

export const roleMenus = {
  SUPER_ADMIN: [
    { label: "Dashboard", path: "dashboard", icon: LayoutDashboard },
    { label: "User & Roles", path: "users", icon: ShieldCheck },
    { label: "Students", path: "students", icon: Users },
    { label: "Courses", path: "courses", icon: BookOpen },
    { label: "Course Enrolments", path: "enrolments", icon: BookOpen },
    { label: "Enquiries", path: "enquiries", icon: MessageSquare },
    { label: "Batches", path: "batches", icon: Layers },
    { label: "Fees & Payments", path: "payments", icon: CreditCard },
    { label: "Attendance", path: "attendance", icon: CalendarCheck },
    { label: "Trainers & Staff", path: "trainers", icon: GraduationCap },
    { label: "Assignments", path: "assignments", icon: ClipboardList },
    { label: "Assessments", path: "assessments", icon: ClipboardCheck },
    { label: "Certificates", path: "certificates", icon: Award },
    { label: "Reports", path: "reports", icon: BarChart3 },
    { label: "Settings", path: "settings", icon: Settings },
  ],

  ADMIN: [
    { label: "Dashboard", path: "dashboard", icon: LayoutDashboard },
    { label: "Students", path: "students", icon: Users },
    { label: "Courses", path: "courses", icon: BookOpen },
    { label: "Course Enrolments", path: "enrolments", icon: BookOpen },
    { label: "Enquiries", path: "enquiries", icon: MessageSquare },
    { label: "Batches", path: "batches", icon: Layers },
    { label: "Fees & Payments", path: "payments", icon: CreditCard },
    { label: "Attendance", path: "attendance", icon: CalendarCheck },
    { label: "Trainers & Staff", path: "trainers", icon: GraduationCap },
    { label: "Assignments", path: "assignments", icon: ClipboardList },
    { label: "Assessments", path: "assessments", icon: ClipboardCheck },
    { label: "Certificates", path: "certificates", icon: Award },
    { label: "Reports", path: "reports", icon: BarChart3 },
  ],

  TRAINING_COORDINATOR: [
    { label: "Dashboard", path: "dashboard", icon: LayoutDashboard },
    { label: "Enquiries", path: "enquiries", icon: MessageSquare },
    { label: "Student Registration", path: "registration", icon: UserPlus },
    { label: "Students", path: "students", icon: Users },
    { label: "Courses", path: "courses", icon: BookOpen },
    { label: "Course Enrolments", path: "enrolments", icon: BookOpen },
    { label: "Batch Allocation", path: "batches", icon: Layers },
    { label: "Notifications", path: "notifications", icon: Bell },
  ],

  TECHNICAL_TRAINER: [
    { label: "Dashboard", path: "dashboard", icon: LayoutDashboard },
    { label: "My Batches", path: "batches", icon: Layers },
    { label: "My Students", path: "students", icon: Users },
    { label: "Courses", path: "courses", icon: BookOpen },
    { label: "Attendance", path: "attendance", icon: CalendarCheck },
    { label: "Assignments", path: "assignments", icon: ClipboardList },
    { label: "Study Materials", path: "materials", icon: Library },
    { label: "Assessments", path: "assessments", icon: Target },
    { label: "Student Progress", path: "progress", icon: BarChart3 },
  ],

  STUDENT: [
    { label: "Dashboard", path: "dashboard", icon: LayoutDashboard },
    { label: "My Profile", path: "profile", icon: User },
    { label: "Available Courses", path: "courses", icon: BookOpen },
    { label: "My Courses", path: "my-courses", icon: BookOpen },
    { label: "My Batch", path: "batch", icon: Layers },
    { label: "My Attendance", path: "attendance", icon: CalendarCheck },
    { label: "Assignments", path: "assignments", icon: ClipboardList },
    { label: "Study Materials", path: "materials", icon: FolderOpen },
    { label: "Assessments", path: "assessments", icon: Target },
    { label: "My Payments", path: "payments", icon: CreditCard },
    { label: "Certificates", path: "certificates", icon: Award },
  ],
};


function Sidebar() {
  const user = getCurrentUser();
  const role = user?.role?.role_name;

  const menu = roleMenus[role] || [];

  const roleNames = {
    SUPER_ADMIN: "Super Admin",
    ADMIN: "Admin",
    TRAINING_COORDINATOR: "Training Coordinator",
    TECHNICAL_TRAINER: "Technical Trainer",
    STUDENT: "Student",
  };

  const rolePaths = {
    SUPER_ADMIN: "/super-admin",
    ADMIN: "/admin",
    TRAINING_COORDINATOR: "/training-coordinator",
    TECHNICAL_TRAINER: "/technical-trainer",
    STUDENT: "/student",
  };

  const handleLogout = () => {
    clearAuth();
    window.location.replace("/login");
  };

  const basePath = rolePaths[role] || "/login";

  return (
    <aside className="sidebar">

      <div className="sidebar-brand">
        <div className="sidebar-logo">
          <GraduationCap size={25} />
        </div>

        <div>
          <h2>KENSTACK</h2>
          <span>LEARNHUB</span>
        </div>
      </div>

      <div className="sidebar-user">
        <div className="user-avatar">
          {user?.full_name?.charAt(0)?.toUpperCase() || "U"}
        </div>

        <div className="user-info">
          <strong>{user?.full_name}</strong>
          <span>{roleNames[role] || "User"}</span>
        </div>
      </div>

      <div className="sidebar-heading">MAIN MENU</div>

      <nav className="sidebar-nav">
        {menu.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.path}
              to={`${basePath}/${item.path}`}
              end={item.path === "dashboard"}
              className={({ isActive }) =>
                `sidebar-link ${isActive ? "active" : ""}`
              }
            >
              <Icon size={19} />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <button className="logout-button" onClick={handleLogout}>
        <LogOut size={19} />
        <span>Logout</span>
      </button>

      <div className="sidebar-footer">
        © 2026 Kenstack Technologies
      </div>

    </aside>
  );
}

export default Sidebar;
