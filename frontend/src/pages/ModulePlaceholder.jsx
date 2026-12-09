
import { Navigate, useLocation, useParams } from "react-router-dom";
import { roleMenus } from "../components/Sidebar";
import { getCurrentUser, getDashboardPath } from "../utils/auth";

function ModulePlaceholder() {
  const { module } = useParams();
  const location = useLocation();
  const user = getCurrentUser();

  const role = user?.role?.role_name;
  const allowedMenu = roleMenus[role] || [];

  const allowed = allowedMenu.some((item) => {
    const expectedPath =
      `/${role.toLowerCase().replaceAll("_", "-")}/${item.path}`;

    return expectedPath === location.pathname;
  });

  if (!allowed) {
    return (
      <Navigate
        to={getDashboardPath(role)}
        replace
      />
    );
  }

  const currentItem = allowedMenu.find(
    (item) => item.path === module
  );

  return (
    <div className="placeholder-page">
      <div className="placeholder-icon">
        {currentItem?.label}
      </div>

      <h1>{currentItem?.label}</h1>

      <p>
        This module is planned for Kenstack LearnHub.
        It will be developed in the upcoming implementation phase.
      </p>

      <span>Module development in progress</span>
    </div>
  );
}

export default ModulePlaceholder;
