
export const getCurrentUser = () => {
  const user = sessionStorage.getItem("user");

  try {
    return user ? JSON.parse(user) : null;
  } catch {
    sessionStorage.removeItem("user");
    return null;
  }
};

export const getToken = () => {
  return sessionStorage.getItem("access_token");
};

export const saveAuth = (token, user) => {
  sessionStorage.setItem("access_token", token);
  sessionStorage.setItem("user", JSON.stringify(user));
};

export const clearAuth = () => {
  sessionStorage.removeItem("access_token");
  sessionStorage.removeItem("user");
};

export const getDashboardPath = (role) => {
  const paths = {
    SUPER_ADMIN: "/super-admin/dashboard",
    ADMIN: "/admin/dashboard",
    TRAINING_COORDINATOR: "/training-coordinator/dashboard",
    TECHNICAL_TRAINER: "/technical-trainer/dashboard",
    STUDENT: "/student/dashboard",
  };

  return paths[role] || "/login";
};
