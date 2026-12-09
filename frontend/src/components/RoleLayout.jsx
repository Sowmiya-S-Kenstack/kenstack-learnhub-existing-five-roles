import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";

function RoleLayout() {
  return (
    <div className="portal-layout">
      <Sidebar />
      <main className="portal-main">
        <Outlet />
      </main>
    </div>
  );
}

export default RoleLayout;