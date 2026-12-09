
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate
} from "react-router-dom";

import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import ModulePlaceholder from "./pages/ModulePlaceholder";
import UserManagement from "./pages/UserManagement";

import ProtectedRoute from "./components/ProtectedRoute";
import RoleLayout from "./components/RoleLayout";
import StudentRegistration from "./pages/StudentRegistration";
import Students from "./pages/Students";
import MyProfile from "./pages/MyProfile";
import Courses from "./pages/Courses";
import AvailableCourses from "./pages/AvailableCourses";
import EnrolmentManagement from "./pages/EnrolmentManagement";
import MyCourses from "./pages/MyCourses";

import {
  getCurrentUser,
  getToken,
  getDashboardPath
} from "./utils/auth";

function HomeRedirect() {
  const user = getCurrentUser();
  const token = getToken();

  if (!token || !user) {
    return <Navigate to="/login" replace />;
  }

  const dashboardPath = getDashboardPath(
    user.role?.role_name
  );

  // Prevent redirecting back to the home route.
  if (
    !dashboardPath ||
    dashboardPath === "/" ||
    dashboardPath === ""
  ) {
    return <Navigate to="/login" replace />;
  }

  return <Navigate to={dashboardPath} replace />;
}

function Unauthorized() {
  return (
    <div className="unauthorized-page">
      <h1>403 - Access Denied</h1>
      <p>You do not have permission to access this page.</p>
      <a href="/">Return to Dashboard</a>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>

        {/* Public routes */}
        <Route path="/login" element={<Login />} />
        <Route path="/unauthorized" element={<Unauthorized />} />

        {/* Home redirect */}
        <Route path="/" element={<HomeRedirect />} />

        {/* Super Admin */}
        <Route
          path="/super-admin"
          element={
            <ProtectedRoute allowedRoles={["SUPER_ADMIN"]} />
          }
        >
          <Route element={<RoleLayout />}>
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="users" element={<UserManagement />} />
            <Route path="students" element={<Students />} />
            <Route path="courses" element={<Courses />} />
            <Route path="enrolments" element={<EnrolmentManagement />} />
            <Route path=":module" element={<ModulePlaceholder />} />
          </Route>
        </Route>

        {/* Admin */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={["ADMIN"]} />
          }
        >
          <Route element={<RoleLayout />}>
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="students" element={<Students />} />
            <Route path="courses" element={<Courses />} />
            <Route path="enrolments" element={<EnrolmentManagement />} />
            <Route path=":module" element={<ModulePlaceholder />} />
          </Route>
        </Route>

        {/* Training Coordinator */}
        <Route
          path="/training-coordinator"
          element={
            <ProtectedRoute allowedRoles={["TRAINING_COORDINATOR"]} />
          }
        >
          <Route element={<RoleLayout />}>
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="registration" element={<StudentRegistration />} />
            <Route path="courses" element={<Courses />} />
            <Route path="enrolments" element={<EnrolmentManagement />} />
            <Route path=":module" element={<ModulePlaceholder />} />
          </Route>
        </Route>

        {/* Technical Trainer */}
        <Route
          path="/technical-trainer"
          element={
            <ProtectedRoute allowedRoles={["TECHNICAL_TRAINER"]} />
          }
        >
          <Route element={<RoleLayout />}>
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="courses" element={<Courses />} />
            <Route path=":module" element={<ModulePlaceholder />} />
          </Route>
        </Route>

        {/* Student */}
<Route
  path="/student"
  element={
    <ProtectedRoute allowedRoles={["STUDENT"]} />
  }
>
  <Route element={<RoleLayout />}>
    <Route path="dashboard" element={<Dashboard />} />
    <Route path="profile" element={<MyProfile />} />
    <Route path="courses" element={<AvailableCourses />} />
    <Route path="my-courses" element={<MyCourses />} />
    <Route path=":module" element={<ModulePlaceholder />} />
  </Route>
</Route>

        {/* Unknown routes */}
        <Route path="*" element={<Navigate to="/login" replace />} />

      </Routes>
    </BrowserRouter>
  );
}

export default App;