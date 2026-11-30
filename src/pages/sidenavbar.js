import React, { useState, useEffect, useRef } from "react";
import {
  ChevronDown,
  ExternalLink,
  Eye,
  EyeOff,
  FileSpreadsheet,
  KeyRound,
  Layers,
  LayoutDashboard,
  Lock,
  LogOut,
  Map,
  MapPin,
  Network,
  PanelLeftClose,
  PanelLeftOpen,
  PlayCircle,
  Plug,
  ShieldCheck,
  User,
  X,
} from "lucide-react";
import logo from "../assets/core_stack_logo.svg";
import { useLocation, useNavigate } from "react-router-dom";
import layersData from "../jsons/layers.json";
import { toast } from "react-toastify";

const ROUTE_TITLES = {
  "/dashboard": "Dashboard",
  "/moderation": "Moderation",
  "/generateLayerJsonMap": "Layer Json Map",
  "/activateBlock": "Activate & Sync",
  "/generateExcel": "Generate Excel",
  "/locationForm": "Request Data Layers",
  "/generateApiKey": "API Keys",
  "/layerStatus": "Layer Status",
  "/users": "Users",
  "/projects": "Projects",
  "/projectsList": "Projects",
  "/organizations": "Organizations",
  "/create-project": "Create Project",
  "/create-user": "Add Member",
};

const getPageTitle = (pathname) => {
  if (ROUTE_TITLES[pathname]) return ROUTE_TITLES[pathname];
  if (pathname.startsWith("/yuktdhara/")) return "Yuktdhara Integration";
  if (pathname.startsWith("/generate-layers/")) {
    const slug = pathname.replace("/generate-layers/", "");
    return decodeURIComponent(slug).replace(/-/g, " ");
  }
  if (pathname.startsWith("/projects/")) return "Projects";
  return "";
};

const SideNavbar = ({
  currentuser,
  setCurrentUser,
  isSidebarCollapsed,
  setIsSidebarCollapsed,
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const dropdownRef = useRef(null);

  const [isLayerOpen, setIsLayerOpen] = useState(() =>
    location.pathname.startsWith("/generate-layers/")
  );
  const [layerNames, setLayerNames] = useState([]);

  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isChangeModalOpen, setIsChangeModalOpen] = useState(false);
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newPasswordConfirm, setNewPasswordConfirm] = useState("");
  const [showOldPassword, setShowOldPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showProfileDetails, setShowProfileDetails] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  useEffect(() => {
    const names = Object.keys(layersData.layers_json).map((key) =>
      key.replace(/_/g, " ").replace(/\b\w/g, (char) => char.toUpperCase())
    );
    setLayerNames(names);
  }, []);

  // Auto-open Generate Layers submenu when visiting a generate-layers route
  useEffect(() => {
    if (location.pathname.startsWith("/generate-layers/")) {
      setIsLayerOpen(true);
    }
  }, [location.pathname]);

  // Close profile dropdown on outside click or Escape
  useEffect(() => {
    if (!isDropdownOpen) return;
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsDropdownOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setIsDropdownOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isDropdownOpen]);

  // Close password modal on Escape
  useEffect(() => {
    if (!isChangeModalOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setIsChangeModalOpen(false);
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isChangeModalOpen]);

  const refreshAccessToken = async () => {
    const refreshToken = sessionStorage.getItem("refreshToken");
    const response = await fetch(
      `${process.env.REACT_APP_BASEURL}api/v1/auth/token/refresh/`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ refresh: refreshToken }),
      }
    );

    if (!response.ok) throw new Error("Failed to refresh token");

    const data = await response.json();
    sessionStorage.setItem("accessToken", data.access);
    sessionStorage.setItem("refreshToken", data.refresh);

    return {
      access: data.access,
      refresh: data.refresh,
    };
  };

  const handleLogout = async () => {
    let accessToken = sessionStorage.getItem("accessToken");
    let refreshToken = sessionStorage.getItem("refreshToken");

    const logoutApiCall = async (token, refToken) =>
      fetch(`${process.env.REACT_APP_BASEURL}api/v1/auth/logout/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ refresh_token: refToken }),
      });

    try {
      let response = await logoutApiCall(accessToken, refreshToken);

      if (response.status === 401 || response.status === 403) {
        const { access, refresh } = await refreshAccessToken();
        sessionStorage.setItem("accessToken", access);
        sessionStorage.setItem("refreshToken", refresh);
        response = await logoutApiCall(access, refresh);
      }

      if (response.ok) {
        toast.success("Logged out successfully!");
        sessionStorage.removeItem("accessToken");
        sessionStorage.removeItem("refreshToken");
        sessionStorage.removeItem("currentUser");
        setCurrentUser(null);
        navigate("/");
      } else {
        const errorData = await response.json();
        console.error("Logout failed:", errorData);
      }
    } catch (error) {
      console.error("Error during logout:", error);
    }
  };

  const handleChangePassword = async (oldPass, newPass, newPassConfirm) => {
    const payload = {
      old_password: oldPass,
      new_password: newPass,
      new_password_confirm: newPassConfirm,
    };

    setIsChangingPassword(true);
    try {
      const token = sessionStorage.getItem("accessToken");
      const response = await fetch(
        `${process.env.REACT_APP_BASEURL}api/v1/users/change_password/`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
            "ngrok-skip-browser-warning": "420",
          },
          body: JSON.stringify(payload),
        }
      );

      if (!response.ok) {
        const errorDetails = await response.text();
        throw new Error(
          `HTTP error! Status: ${response.status}. Details: ${errorDetails}`
        );
      }

      await response.json();
      toast.success("Password updated successfully!");
      setOldPassword("");
      setNewPassword("");
      setNewPasswordConfirm("");
      setIsChangeModalOpen(false);
    } catch (error) {
      console.error("Error changing password:", error);
      toast.error("Error changing password. Please try again.");
    } finally {
      setIsChangingPassword(false);
    }
  };

  const handleSubmitPasswordChange = (e) => {
    e.preventDefault();
    if (newPassword !== newPasswordConfirm) {
      toast.error("New passwords do not match!");
      return;
    }
    handleChangePassword(oldPassword, newPassword, newPasswordConfirm);
  };

  const openChangePasswordModal = () => {
    setIsChangeModalOpen(true);
    setIsDropdownOpen(false);
  };

  const user = currentuser?.user || {};
  const accountType = user?.account_type?.toLowerCase();
  const isIndividual = accountType === "individual";
  const isSuperAdmin = user?.is_superadmin === true;
  const userRoles = user?.groups?.map((r) => r.name) || [];
  const isAdministrator =
    userRoles.includes("Administrator") || userRoles.includes("Org Admin");
  const isAppUser = userRoles.includes("App User");
  const isModerator = userRoles.includes("Moderator");

  const primaryRoleLabel = isSuperAdmin
    ? "Super Admin"
    : userRoles[0] || (isIndividual ? "Individual" : "Member");

  const fullName =
    [user.first_name, user.last_name].filter(Boolean).join(" ") ||
    user.username ||
    "Account";
  const initials =
    `${user.first_name?.charAt(0) || ""}${user.last_name?.charAt(0) || ""}`.toUpperCase() ||
    user.username?.charAt(0)?.toUpperCase() ||
    "U";

  const yuktdharaPath = `/yuktdhara/organizations/${user.organization}/plans`;

  let menuItems = [];

  if (isIndividual) {
    menuItems = [
      { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard" },
      {
        icon: PlayCircle,
        label: "How to use",
        href: "https://www.youtube.com/watch?v=t-7lTkakA9Q",
        external: true,
      },
      { icon: MapPin, label: "Request data layers", href: "/locationForm" },
      { icon: KeyRound, label: "Generate API Key", href: "/generateApiKey" },
    ];
  } else if (isSuperAdmin) {
    menuItems = [
      { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard" },
      {
        icon: PlayCircle,
        label: "How to use",
        href: "https://www.youtube.com/watch?v=t-7lTkakA9Q&list=PLZ0pcz8ccRmI4rk-fjVOpxzJKMoY6-Jie&index=1",
        external: true,
      },
      { icon: MapPin, label: "Request data layers", href: "/locationForm" },
      {
        icon: ShieldCheck,
        label: "Moderation Dashboard",
        href: "/moderation",
      },
      {
        icon: Network,
        label: "Integration into Yuktdhara",
        href: yuktdharaPath,
      },
      {
        icon: Map,
        label: "Layer Json Map",
        href: "/generateLayerJsonMap",
      },
      { icon: Plug, label: "Activate & Sync", href: "/activateBlock" },
      {
        icon: FileSpreadsheet,
        label: "Generate Excel",
        href: "/generateExcel",
      },
      {
        icon: Layers,
        label: "Generate Layers",
        isSubmenu: true,
      },
    ];
  } else if (isAdministrator) {
    menuItems = [
      { icon: LayoutDashboard, label: "Manage Projects", href: "/dashboard" },
      { icon: ShieldCheck, label: "Moderate Plans", href: "/moderation" },
      {
        icon: Network,
        label: "Integration into Yuktdhara",
        href: yuktdharaPath,
      },
      { icon: MapPin, label: "Request data layers", href: "/locationForm" },
      {
        icon: PlayCircle,
        label: "Quick tutorial",
        href: "https://www.youtube.com/watch?v=t-7lTkakA9Q",
        external: true,
      },
      { icon: KeyRound, label: "Generate API Key", href: "/generateApiKey" },
    ];
  } else if (isModerator) {
    menuItems = [
      { icon: ShieldCheck, label: "Moderate Plans", href: "/moderation" },
      { icon: MapPin, label: "Request data layers", href: "/locationForm" },
      {
        icon: PlayCircle,
        label: "Quick Tutorial",
        href: "https://www.youtube.com/watch?v=t-7lTkakA9Q",
        external: true,
      },
    ];
  } else if (isAppUser) {
    menuItems = [
      { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard" },
      {
        icon: PlayCircle,
        label: "How to use",
        href: "https://www.youtube.com/watch?v=t-7lTkakA9Q",
        external: true,
      },
      { icon: MapPin, label: "Request data layers", href: "/locationForm" },
    ];
  } else {
    menuItems = [
      { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard" },
      {
        icon: PlayCircle,
        label: "How to use",
        href: "https://www.youtube.com/watch?v=t-7lTkakA9Q",
        external: true,
      },
      { icon: MapPin, label: "Request data layers", href: "/locationForm" },
    ];
  }

  const isItemActive = (item) => {
    if (item.external) return false;
    if (item.isSubmenu) {
      return location.pathname.startsWith("/generate-layers/");
    }
    if (item.href === yuktdharaPath) {
      return location.pathname.startsWith("/yuktdhara/");
    }
    return location.pathname === item.href;
  };

  const handleLayerClick = (layerLabel) => {
    const selectedLayerData = layersData.layers_json[layerLabel];
    navigate(`/generate-layers/${layerLabel.replace(/ /g, "-")}`, {
      state: {
        layerName: layerLabel,
        apiUrl: selectedLayerData?.api_url || "",
        showDates: selectedLayerData?.show_Dates || false,
      },
    });
  };

  const pageTitle = getPageTitle(location.pathname);

  return (
    <>
      {/* Top Header */}
      <header className="fixed top-0 left-0 right-0 h-16 z-30 bg-white/95 backdrop-blur-md border-b border-gray-200">
        <div className="flex items-center justify-between h-full px-4">
          {/* Left: Collapse toggle + Brand + Current section */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
              className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-900 transition-colors"
              title={isSidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              aria-label={isSidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {isSidebarCollapsed ? (
                <PanelLeftOpen size={18} />
              ) : (
                <PanelLeftClose size={18} />
              )}
            </button>

            <button
              type="button"
              onClick={() => navigate(isModerator ? "/moderation" : "/dashboard")}
              className="flex items-center gap-2.5 rounded-lg pr-2 py-1 hover:bg-gray-50 transition-colors"
            >
              <img
                src={logo}
                alt="CoRE Stack"
                className="h-9 w-9 rounded-lg object-contain shrink-0"
              />
              <span className="text-[15px] font-semibold tracking-tight text-gray-900 whitespace-nowrap">
                CoRE Stack
              </span>
            </button>

            {pageTitle && (
              <div className="hidden sm:flex items-center gap-3 min-w-0">
                <span className="h-5 w-px bg-gray-200 shrink-0" />
                <span className="text-sm font-medium text-gray-500 truncate">
                  {pageTitle}
                </span>
              </div>
            )}
          </div>

          {/* Right: User profile menu */}
          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setIsDropdownOpen((prev) => !prev)}
              aria-expanded={isDropdownOpen}
              className="flex items-center gap-2.5 pl-1.5 pr-2.5 py-1.5 rounded-full border border-transparent hover:border-gray-200 hover:bg-gray-50 transition-colors"
            >
              <div className="w-8 h-8 rounded-full bg-emerald-100 ring-1 ring-emerald-200/80 flex items-center justify-center shrink-0">
                <span className="text-xs font-semibold text-emerald-800">
                  {initials}
                </span>
              </div>
              <div className="hidden sm:block text-left max-w-[160px]">
                <p className="text-sm font-medium text-gray-800 leading-tight truncate">
                  {fullName}
                </p>
                <p className="text-[11px] text-gray-500 leading-tight truncate">
                  {primaryRoleLabel}
                </p>
              </div>
              <ChevronDown
                size={15}
                className={`text-gray-400 transition-transform duration-200 ${
                  isDropdownOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {isDropdownOpen && (
              <div className="absolute top-12 right-0 w-72 bg-white shadow-xl rounded-xl z-40 ring-1 ring-gray-200 overflow-hidden">
                {/* User summary */}
                <div className="px-4 py-3.5 bg-gray-50/80 border-b border-gray-100 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-emerald-100 ring-1 ring-emerald-200 flex items-center justify-center shrink-0">
                    <span className="text-sm font-semibold text-emerald-800">
                      {initials}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-gray-900 truncate">
                      {fullName}
                    </p>
                    <p className="text-xs text-gray-500 truncate">
                      {user.email || "user@example.com"}
                    </p>
                  </div>
                </div>

                <div className="py-1.5">
                  <button
                    type="button"
                    onClick={() => setShowProfileDetails((prev) => !prev)}
                    className="flex items-center justify-between w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                  >
                    <span className="flex items-center gap-2.5">
                      <User size={16} className="text-gray-400" />
                      Profile details
                    </span>
                    <ChevronDown
                      size={14}
                      className={`text-gray-400 transition-transform duration-200 ${
                        showProfileDetails ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  {showProfileDetails && (
                    <div className="mx-3 my-1.5 px-3 py-2.5 rounded-lg bg-gray-50 border border-gray-100 text-xs space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-gray-500 shrink-0">Username</span>
                        <span className="font-medium text-gray-800 truncate">
                          {user.username || "—"}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-gray-500 shrink-0">Email</span>
                        <span className="font-medium text-gray-800 truncate">
                          {user.email || "—"}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-gray-500 shrink-0">Contact</span>
                        <span className="font-medium text-gray-800">
                          {user.contact_number || "—"}
                        </span>
                      </div>
                      {userRoles.length > 0 && (
                        <div className="flex items-start justify-between gap-2 pt-0.5">
                          <span className="text-gray-500 shrink-0 mt-0.5">
                            Roles
                          </span>
                          <div className="flex flex-wrap gap-1 justify-end">
                            {userRoles.map((roleName, idx) => (
                              <span
                                key={idx}
                                className="px-2 py-0.5 bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70 rounded-full text-[11px] font-medium"
                              >
                                {roleName}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={openChangePasswordModal}
                    className="flex items-center gap-2.5 w-full px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 transition-colors"
                  >
                    <Lock size={16} className="text-gray-400" />
                    Change Password
                  </button>
                </div>

                <div className="border-t border-gray-100 py-1.5">
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="flex items-center gap-2.5 w-full px-4 py-2 text-sm text-red-600 hover:bg-red-50 transition-colors"
                  >
                    <LogOut size={16} className="text-red-500" />
                    Sign out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Left Sidebar */}
      <aside
        className={`fixed top-16 left-0 bottom-0 z-20 bg-white border-r border-gray-200 flex flex-col transition-all duration-300 ${
          isSidebarCollapsed ? "w-20" : "w-64"
        }`}
      >
        <nav className="flex-1 overflow-y-auto scrollbar-hide px-3 py-4">
          <ul className="space-y-1">
            {menuItems.map((item) => {
              const Icon = item.icon;
              const active = isItemActive(item);

              const baseClasses = `group relative flex items-center w-full rounded-lg text-sm transition-colors ${
                isSidebarCollapsed
                  ? "justify-center px-0 py-2.5"
                  : "gap-3 px-3 py-2.5"
              } ${
                active
                  ? "bg-emerald-50 text-emerald-800 font-medium ring-1 ring-emerald-200/60"
                  : "text-gray-600 hover:bg-gray-100/80 hover:text-gray-900"
              }`;

              const iconClasses = `shrink-0 transition-colors ${
                active
                  ? "text-emerald-600"
                  : "text-gray-400 group-hover:text-gray-600"
              }`;

              if (item.isSubmenu) {
                return (
                  <li key={item.label}>
                    <button
                      type="button"
                      title={isSidebarCollapsed ? item.label : undefined}
                      onClick={() => {
                        if (isSidebarCollapsed) {
                          setIsSidebarCollapsed(false);
                          setIsLayerOpen(true);
                        } else {
                          setIsLayerOpen((prev) => !prev);
                        }
                      }}
                      className={baseClasses}
                    >
                      <Icon size={18} className={iconClasses} />
                      {!isSidebarCollapsed && (
                        <>
                          <span className="truncate flex-1 text-left">
                            {item.label}
                          </span>
                          <ChevronDown
                            size={15}
                            className={`text-gray-400 shrink-0 transition-transform duration-200 ${
                              isLayerOpen ? "rotate-180" : ""
                            }`}
                          />
                        </>
                      )}
                    </button>

                    {!isSidebarCollapsed &&
                      isLayerOpen &&
                      layerNames.length > 0 && (
                        <ul className="mt-1 ml-5 pl-3 border-l border-gray-200 space-y-0.5">
                          {layerNames.map((layer) => {
                            const layerPath = `/generate-layers/${layer.replace(
                              / /g,
                              "-"
                            )}`;
                            const layerActive =
                              decodeURIComponent(location.pathname) ===
                              layerPath;
                            return (
                              <li key={layer}>
                                <button
                                  type="button"
                                  onClick={() => handleLayerClick(layer)}
                                  className={`block w-full px-2.5 py-1.5 rounded-md text-left text-[13px] truncate transition-colors ${
                                    layerActive
                                      ? "bg-emerald-50 text-emerald-800 font-medium"
                                      : "text-gray-600 hover:bg-gray-100/80 hover:text-gray-900"
                                  }`}
                                >
                                  {layer}
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      )}
                  </li>
                );
              }

              if (item.external) {
                return (
                  <li key={item.label}>
                    <a
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={isSidebarCollapsed ? item.label : undefined}
                      className={baseClasses}
                    >
                      <Icon size={18} className={iconClasses} />
                      {!isSidebarCollapsed && (
                        <>
                          <span className="truncate flex-1">{item.label}</span>
                          <ExternalLink
                            size={13}
                            className="text-gray-300 group-hover:text-gray-500 shrink-0 transition-colors"
                          />
                        </>
                      )}
                    </a>
                  </li>
                );
              }

              return (
                <li key={item.label}>
                  <button
                    type="button"
                    title={isSidebarCollapsed ? item.label : undefined}
                    onClick={() => navigate(item.href)}
                    className={baseClasses}
                  >
                    <Icon size={18} className={iconClasses} />
                    {!isSidebarCollapsed && (
                      <span className="truncate">{item.label}</span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
      </aside>

      {/* Change Password Modal */}
      {isChangeModalOpen && (
        <div
          className="fixed inset-0 flex items-center justify-center z-50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="change-password-title"
        >
          <div
            className="fixed inset-0 bg-gray-900/40 backdrop-blur-sm"
            onClick={() => setIsChangeModalOpen(false)}
          />

          <div className="relative bg-white rounded-2xl shadow-2xl ring-1 ring-gray-200 z-10 w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center">
                  <Lock size={16} />
                </div>
                <h2
                  id="change-password-title"
                  className="text-base font-semibold text-gray-900"
                >
                  Change Password
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsChangeModalOpen(false)}
                className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors"
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            <form
              onSubmit={handleSubmitPasswordChange}
              className="px-6 py-5 space-y-4"
            >
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Current Password
                </label>
                <div className="relative">
                  <input
                    type={showOldPassword ? "text" : "password"}
                    value={oldPassword}
                    onChange={(e) => setOldPassword(e.target.value)}
                    required
                    className="w-full rounded-lg border border-gray-300 px-3.5 py-2 pr-10 text-sm text-gray-900 shadow-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                  />
                  <button
                    type="button"
                    onClick={() => setShowOldPassword((prev) => !prev)}
                    className="absolute inset-y-0 right-0 flex items-center px-3 text-gray-400 hover:text-gray-600"
                  >
                    {showOldPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  New Password
                </label>
                <div className="relative">
                  <input
                    type={showNewPassword ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                    className="w-full rounded-lg border border-gray-300 px-3.5 py-2 pr-10 text-sm text-gray-900 shadow-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((prev) => !prev)}
                    className="absolute inset-y-0 right-0 flex items-center px-3 text-gray-400 hover:text-gray-600"
                  >
                    {showNewPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">
                  Confirm New Password
                </label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    value={newPasswordConfirm}
                    onChange={(e) => setNewPasswordConfirm(e.target.value)}
                    required
                    className="w-full rounded-lg border border-gray-300 px-3.5 py-2 pr-10 text-sm text-gray-900 shadow-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/30"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    className="absolute inset-y-0 right-0 flex items-center px-3 text-gray-400 hover:text-gray-600"
                  >
                    {showConfirmPassword ? (
                      <EyeOff size={17} />
                    ) : (
                      <Eye size={17} />
                    )}
                  </button>
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsChangeModalOpen(false)}
                  className="px-4 py-2 rounded-lg text-sm font-medium text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isChangingPassword}
                  className="px-4 py-2 rounded-lg text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-300 transition-colors shadow-sm"
                >
                  {isChangingPassword ? "Updating..." : "Update Password"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};

export default SideNavbar;
