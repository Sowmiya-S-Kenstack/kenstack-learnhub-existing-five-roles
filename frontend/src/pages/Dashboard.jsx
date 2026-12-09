
import {
  Users,
  BookOpen,
  Layers,
  CreditCard,
  CalendarCheck,
  UserPlus,
  ClipboardList,
  Award,
  TrendingUp,
  GraduationCap
} from "lucide-react";

import { getCurrentUser } from "../utils/auth";

function Dashboard() {
  const user = getCurrentUser();

  const role = user?.role?.role_name;

  const dashboardData = {
    SUPER_ADMIN: {
      title: "Super Admin Dashboard",
      subtitle: "Complete overview of Kenstack LearnHub.",
      cards: [
        { label: "Total Students", value: "0", icon: Users },
        { label: "Active Courses", value: "0", icon: BookOpen },
        { label: "Total Batches", value: "0", icon: Layers },
        { label: "Fee Collection", value: "₹0", icon: CreditCard },
        { label: "Today's Attendance", value: "0", icon: CalendarCheck },
        { label: "Total Trainers", value: "0", icon: TrendingUp },
      ],
    },

    ADMIN: {
      title: "Admin Dashboard",
      subtitle: "Manage students, courses, batches and payments.",
      cards: [
        { label: "Total Students", value: "0", icon: Users },
        { label: "Active Courses", value: "0", icon: BookOpen },
        { label: "Upcoming Batches", value: "0", icon: Layers },
        { label: "Pending Payments", value: "₹0", icon: CreditCard },
      ],
    },

    TRAINING_COORDINATOR: {
      title: "Training Coordinator Dashboard",
      subtitle: "Manage enquiries, registrations and batch allocation.",
      cards: [
        { label: "Total Enquiries", value: "0", icon: UserPlus },
        { label: "New Registrations", value: "0", icon: Users },
        { label: "Pending Registrations", value: "0", icon: ClipboardList },
        { label: "Upcoming Batches", value: "0", icon: Layers },
      ],
    },

    TECHNICAL_TRAINER: {
      title: "Technical Trainer Dashboard",
      subtitle: "Manage training sessions and student progress.",
      cards: [
        { label: "My Batches", value: "0", icon: Layers },
        { label: "My Students", value: "0", icon: Users },
        { label: "Today's Attendance", value: "0", icon: CalendarCheck },
        { label: "Pending Assignments", value: "0", icon: ClipboardList },
      ],
    },

    STUDENT: {
      title: "Student Dashboard",
      subtitle: "Track your courses and learning progress.",
      cards: [
        { label: "My Courses", value: "0", icon: BookOpen },
        { label: "My Attendance", value: "0%", icon: CalendarCheck },
        { label: "Assignments", value: "0", icon: ClipboardList },
        { label: "Certificates", value: "0", icon: Award },
      ],
    },
  };

  const data = dashboardData[role];

  if (!data) {
    return <h2>Dashboard unavailable</h2>;
  }

  return (
    <div className="dashboard-page">

      <div className="dashboard-topbar">
        <div>
          <span className="page-breadcrumb">
            KENSTACK / DASHBOARD
          </span>

          <h1>{data.title}</h1>

          <p>{data.subtitle}</p>
        </div>

        <div className="dashboard-profile">
          <div className="profile-avatar">
            {user?.full_name?.charAt(0)?.toUpperCase()}
          </div>

          <div>
            <strong>{user?.full_name}</strong>
            <span>{user?.role?.role_name?.replaceAll("_", " ")}</span>
          </div>
        </div>
      </div>

      <div className="welcome-card">
        <div>
          <span>WELCOME TO LEARNHUB</span>

          <h2>Hello, {user?.full_name}!</h2>

          <p>
            Welcome to your Kenstack LearnHub workspace.
            Manage your activities from your dashboard.
          </p>
        </div>

        <GraduationCapPlaceholder />
      </div>

      <div className="dashboard-section-heading">
        <div>
          <h2>Overview</h2>
          <p>Here is your portal summary.</p>
        </div>
      </div>

      <div className="stats-grid">
        {data.cards.map((card) => {
          const Icon = card.icon;

          return (
            <div className="stat-card" key={card.label}>
              <div className="stat-icon">
                <Icon size={23} />
              </div>

              <div>
                <span>{card.label}</span>
                <h2>{card.value}</h2>
              </div>
            </div>
          );
        })}
      </div>

      <div className="dashboard-bottom">
        <div className="dashboard-info-card">
          <h3>Quick Information</h3>
          <p>
            Your role-based portal is ready.
            Module information will appear here as
            we develop the remaining LearnHub modules.
          </p>
        </div>

        <div className="dashboard-info-card">
          <h3>Account Information</h3>
          <p>Name: {user?.full_name}</p>
          <p>Email: {user?.email}</p>
          <p>Role: {role?.replaceAll("_", " ")}</p>
        </div>
      </div>

    </div>
  );
}

function GraduationCapPlaceholder() {
  return (
    <div className="welcome-decoration">
      <GraduationCap size={85} strokeWidth={1.2} />
    </div>
  );
}

export default Dashboard;
