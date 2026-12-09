import { Navigate, Outlet } from "react-router-dom";
import { getCurrentUser, getToken } from "../utils/auth";

function ProtectedRoute({ allowedRoles = [] }) {
  const user = getCurrentUser();
  const token = getToken();

  if (!token || !user) {
    return <Navigate to="/login" replace />;
  }

  const role = user.role?.role_name;

  if (allowedRoles.length > 0 && !allowedRoles.includes(role)) {
    return <Navigate to="/unauthorized" replace />;
  }

  return <Outlet />;
}

export default ProtectedRoute;