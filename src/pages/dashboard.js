import React from "react";
import SuperAdminDashboard from "./superAdminDashboard.jsx";
import ProjectManagerDashboard from "./projectManagerDashboard.jsx";
import AppUserDashboard from "./appUserDashboard.js";
import Moderation from "./moderation.jsx";
import AdministratorDashboardNew from "./AdministratorDashboardNew.jsx";

const Dashboard = ({ currentUser }) => {
  const getHighestPriorityRole = () => {
    if (currentUser?.user?.account_type?.toLowerCase() === "individual") {
      return "App User";
    }
    if (currentUser?.user?.is_superadmin) {
      return "Super Admin";
    }

    const userGroups = currentUser?.user?.groups?.map((g) => g.name) || [];

    const priorityOrder = [
      "Organization Admin",
      "Org Admin",
      "Administrator",
      "Project Manager",
      "App User",
      "Moderator",
    ];

    for (const role of priorityOrder) {
      if (userGroups.includes(role)) {
        return role;
      }
    }

    return "App User";
  };

  const renderContent = () => {
    const highestRole = getHighestPriorityRole();

    switch (highestRole) {
      case "Super Admin":
        return <SuperAdminDashboard currentUser={currentUser} />;
      case "Organization Admin":
      case "Org Admin":
      case "Administrator":
        return <AdministratorDashboardNew currentUser={currentUser} />;
      case "Project Manager":
        return <ProjectManagerDashboard currentUser={currentUser} />;
      case "Moderator":
        return <Moderation currentUser={currentUser} />;
      case "App User":
      default:
        return <AppUserDashboard currentUser={currentUser} />;
    }
  };

  return <div className="pt-16 min-h-screen bg-gray-50">{renderContent()}</div>;
};

export default Dashboard;
