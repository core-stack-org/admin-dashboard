import { useState, useEffect, useCallback } from "react";
import {
  ArrowUpRight,
  Building2,
  FolderKanban,
  FolderPlus,
  KeyRound,
  Loader2,
  Mail,
  Phone,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  UserCog,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { Dialog } from "@mui/material";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { OrganizationForm } from "./organizationForm.jsx";
import UserMappingForm from "./userMappingForm.jsx";
import RoleAssignmentForm from "./roleAssignmentForm.jsx";
import UserToProject from "./userToProject.jsx";
import { SelectField } from "./locationFields";

const SectionHeader = ({ title, subtitle }) => (
  <div className="mb-4">
    <h2 className="text-sm font-semibold uppercase tracking-wider text-gray-500">
      {title}
    </h2>
    {subtitle && <p className="text-sm text-gray-500 mt-0.5">{subtitle}</p>}
  </div>
);

function SuperAdminDashboard({ currentUser }) {
  const [openDialog, setOpenDialog] = useState(null);
  const [users, setUsers] = useState([]);
  const [organizationsCount, setOrganizationsCount] = useState(0);
  const [userCount, setUserCount] = useState(0);
  const [projectCount, setProjectCount] = useState(0);
  const [selectedUser, setSelectedUser] = useState("");
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [updatingAdmin, setUpdatingAdmin] = useState(false);
  const navigate = useNavigate();

  const user = currentUser?.user || {};
  const organizationName = user.organization_name || "—";
  const organizationId = user.organization ?? "—";
  const fullName =
    [user.first_name, user.last_name].filter(Boolean).join(" ") ||
    user.username ||
    "Super Admin";
  const userName = user.username || "—";
  const email = user.email || "—";
  const contactNumber = user.contact_number || "—";
  const isActive = Boolean(user.is_active);

  const handleOpenDialog = (dialogName) => setOpenDialog(dialogName);
  const handleCloseDialog = () => {
    setOpenDialog(null);
    setSelectedUser("");
    setIsSuperAdmin(false);
  };

  const loadOrganization = useCallback(async () => {
    try {
      const response = await fetch(
        `${process.env.REACT_APP_BASEURL}/api/v1/auth/register/available_organizations/`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            "ngrok-skip-browser-warning": "420",
          },
        }
      );
      const data = await response.json();
      if (Array.isArray(data)) {
        setOrganizationsCount(data.length);
      }
    } catch (error) {
      console.error("Error fetching organizations:", error);
    }
  }, []);

  const loadUsers = useCallback(async () => {
    try {
      const token = sessionStorage.getItem("accessToken");
      const response = await fetch(
        `${process.env.REACT_APP_BASEURL}api/v1/users/`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            "ngrok-skip-browser-warning": "420",
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`);
      }

      const data = await response.json();
      if (Array.isArray(data)) {
        setUserCount(data.length);
        setUsers(data);
      }
    } catch (error) {
      console.error("Error fetching users:", error);
    }
  }, []);

  const fetchProjects = useCallback(async () => {
    try {
      const token = sessionStorage.getItem("accessToken");
      const response = await fetch(
        `${process.env.REACT_APP_BASEURL}/api/v1/projects/`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            "ngrok-skip-browser-warning": "420",
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`);
      }

      const data = await response.json();
      if (Array.isArray(data)) {
        setProjectCount(data.length);
      }
    } catch (error) {
      console.error("Error fetching projects:", error);
    }
  }, []);

  useEffect(() => {
    loadUsers();
    loadOrganization();
    fetchProjects();
  }, [loadUsers, loadOrganization, fetchProjects]);

  const handleSelectSuperAdminUser = (userId) => {
    setSelectedUser(userId);
    const match = users.find((u) => String(u.id) === String(userId));
    setIsSuperAdmin(Boolean(match?.is_superadmin));
  };

  const handleMakeSuperAdmin = async () => {
    if (!selectedUser) return;
    setUpdatingAdmin(true);
    try {
      const token = sessionStorage.getItem("accessToken");
      const response = await fetch(
        `${process.env.REACT_APP_BASEURL}api/v1/users/${selectedUser}/`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            "ngrok-skip-browser-warning": "420",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            is_superadmin: isSuperAdmin ? "True" : "False",
          }),
        }
      );

      if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`);
      }

      await response.json();
      toast.success("User super admin access updated!");
      loadUsers();
      handleCloseDialog();
    } catch (error) {
      console.error("Error updating user:", error);
      toast.error("Failed to update user. Please try again.");
    } finally {
      setUpdatingAdmin(false);
    }
  };

  const statCards = [
    {
      label: "Organizations",
      value: organizationsCount,
      hint: "View all organizations",
      icon: Building2,
      iconClass: "bg-emerald-50 text-emerald-700",
      onClick: () => navigate("/organizations"),
    },
    {
      label: "Active Projects",
      value: projectCount,
      hint: "Browse all projects",
      icon: FolderKanban,
      iconClass: "bg-teal-50 text-teal-700",
      onClick: () => navigate("/projects"),
    },
    {
      label: "Total Users",
      value: userCount,
      hint: "Manage all users",
      icon: Users,
      iconClass: "bg-sky-50 text-sky-700",
      onClick: () => navigate("/users"),
    },
  ];

  const operations = [
    {
      title: "Create Organization",
      description: "Set up a new partner organization in the system.",
      icon: Building2,
      iconClass: "bg-emerald-50 text-emerald-700 group-hover:bg-emerald-100",
      onClick: () => handleOpenDialog("organization"),
    },
    {
      title: "Create Project",
      description: "Configure a new project for an organization.",
      icon: FolderPlus,
      iconClass: "bg-teal-50 text-teal-700 group-hover:bg-teal-100",
      onClick: () => navigate("/create-project"),
    },
    {
      title: "Register New User",
      description: "Add a new user account and assign an organization.",
      icon: UserPlus,
      iconClass: "bg-sky-50 text-sky-700 group-hover:bg-sky-100",
      onClick: () => navigate("/create-user"),
    },
    {
      title: "Map User to Organization",
      description: "Associate existing users with an organization.",
      icon: UserCheck,
      iconClass: "bg-indigo-50 text-indigo-700 group-hover:bg-indigo-100",
      onClick: () => handleOpenDialog("userMapping"),
    },
    {
      title: "Assign Roles",
      description: "Control access levels and user group permissions.",
      icon: ShieldCheck,
      iconClass: "bg-amber-50 text-amber-700 group-hover:bg-amber-100",
      onClick: () => handleOpenDialog("roleAssignment"),
    },
    {
      title: "Assign Project to User",
      description: "Grant users access to specific organization projects.",
      icon: FolderKanban,
      iconClass: "bg-violet-50 text-violet-700 group-hover:bg-violet-100",
      onClick: () => handleOpenDialog("projectUSerAssignment"),
    },
  ];

  const directoryCards = [
    {
      title: "All Organizations",
      description: "Access and manage registered partner organizations.",
      count: organizationsCount,
      icon: Building2,
      onClick: () => navigate("/organizations"),
    },
    {
      title: "All Projects",
      description: "Browse projects along with their organization details.",
      count: projectCount,
      icon: FolderKanban,
      onClick: () => navigate("/projects"),
    },
    {
      title: "All Users",
      description: "Review, search, and manage all registered users.",
      count: userCount,
      icon: Users,
      onClick: () => navigate("/users"),
    },
  ];

  const userOptions = users.map((u) => ({
    value: String(u.id),
    label: u.username,
    sublabel: u.email || undefined,
  }));

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Top Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0d352c] via-[#144a3d] to-[#0a2620] px-7 py-7 text-white shadow-sm">
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.09]"
          viewBox="0 0 900 260"
          fill="none"
          preserveAspectRatio="xMidYMid slice"
        >
          <path
            d="M-60 90 C160 20, 340 160, 560 80 S800 10, 960 90"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <path
            d="M-60 175 C170 110, 360 240, 580 160 S810 100, 960 180"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <circle cx="810" cy="70" r="120" stroke="currentColor" strokeWidth="1" />
        </svg>
        <div className="pointer-events-none absolute -top-20 -right-16 h-64 w-64 rounded-full bg-emerald-400/15 blur-3xl" />

        <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full bg-emerald-400/15 px-3 py-1 text-xs font-medium text-emerald-200 ring-1 ring-emerald-300/25 mb-3">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isActive ? "bg-emerald-400" : "bg-red-400"
                }`}
              />
              Super Administrator · {isActive ? "Active" : "Inactive"}
            </div>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
              Welcome back, {fullName}
            </h1>
            <p className="mt-1 text-sm text-emerald-100/75">
              Manage organizations, projects, user roles, and access permissions.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => navigate("/generateLayerJsonMap")}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3.5 py-2 text-xs font-medium text-white ring-1 ring-white/15 hover:bg-white/15 transition-colors"
            >
              Layer Json Map
              <ArrowUpRight size={14} />
            </button>
            <button
              type="button"
              onClick={() => navigate("/activateBlock")}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-emerald-400 transition-colors"
            >
              Activate &amp; Sync
              <ArrowUpRight size={14} />
            </button>
          </div>
        </div>
      </section>

      {/* KPI Metrics */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {statCards.map(({ label, value, hint, icon: Icon, iconClass, onClick }) => (
          <button
            key={label}
            type="button"
            onClick={onClick}
            className="group text-left rounded-2xl bg-white p-5 ring-1 ring-gray-200 shadow-sm hover:ring-emerald-300 hover:shadow-md transition-all"
          >
            <div className="flex items-center justify-between">
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-xl ${iconClass}`}
              >
                <Icon size={20} />
              </div>
              <ArrowUpRight
                size={16}
                className="text-gray-300 group-hover:text-emerald-600 transition-colors"
              />
            </div>
            <p className="mt-4 text-3xl font-semibold tracking-tight text-gray-900">
              {value}
            </p>
            <div className="mt-1 flex items-center justify-between gap-2">
              <p className="text-sm font-medium text-gray-700">{label}</p>
              <span className="text-xs text-gray-400 group-hover:text-emerald-700 transition-colors">
                {hint}
              </span>
            </div>
          </button>
        ))}
      </section>

      {/* Organization & Account Details */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="rounded-2xl bg-white p-6 ring-1 ring-gray-200 shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                <Building2 size={18} />
              </div>
              <h3 className="text-base font-semibold text-gray-900">
                Organization Overview
              </h3>
            </div>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                isActive
                  ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                  : "bg-gray-100 text-gray-600 ring-1 ring-gray-200"
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isActive ? "bg-emerald-500" : "bg-gray-400"
                }`}
              />
              {isActive ? "Active" : "Inactive"}
            </span>
          </div>

          <dl className="divide-y divide-gray-100 text-sm">
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-gray-500">Organization</dt>
              <dd className="font-medium text-gray-900">{organizationName}</dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-gray-500">Organization ID</dt>
              <dd className="font-mono text-xs rounded bg-gray-100 px-2 py-0.5 text-gray-800">
                {organizationId}
              </dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-gray-500">Active Projects</dt>
              <dd className="font-semibold text-gray-900">{projectCount}</dd>
            </div>
            <div className="flex items-center justify-between pt-2.5">
              <dt className="text-gray-500">Total Users</dt>
              <dd className="font-semibold text-gray-900">{userCount}</dd>
            </div>
          </dl>
        </div>

        <div className="rounded-2xl bg-white p-6 ring-1 ring-gray-200 shadow-sm">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                <UserCog size={18} />
              </div>
              <h3 className="text-base font-semibold text-gray-900">
                Account Details
              </h3>
            </div>
            <span className="rounded-full bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200/80 px-2.5 py-0.5 text-xs font-medium">
              Super Admin
            </span>
          </div>

          <dl className="divide-y divide-gray-100 text-sm">
            <div className="flex items-center justify-between py-2.5">
              <dt className="text-gray-500">Username</dt>
              <dd className="font-medium text-gray-900">{userName}</dd>
            </div>
            <div className="flex items-center justify-between py-2.5 gap-3">
              <dt className="flex items-center gap-1.5 text-gray-500 shrink-0">
                <Mail size={14} className="text-gray-400" />
                Email
              </dt>
              <dd className="font-medium text-gray-900 truncate">{email}</dd>
            </div>
            <div className="flex items-center justify-between py-2.5">
              <dt className="flex items-center gap-1.5 text-gray-500">
                <Phone size={14} className="text-gray-400" />
                Contact
              </dt>
              <dd className="font-medium text-gray-900">{contactNumber}</dd>
            </div>
            <div className="flex items-center justify-between pt-2.5">
              <dt className="text-gray-500">Status</dt>
              <dd className="font-medium text-emerald-700">
                {isActive ? "Online" : "Inactive"}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* System Operations */}
      <section>
        <SectionHeader
          title="System Operations"
          subtitle="Create organizations, projects, users, and configure assignments."
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {operations.map(({ title, description, icon: Icon, iconClass, onClick }) => (
            <button
              key={title}
              type="button"
              onClick={onClick}
              className="group text-left rounded-2xl bg-white p-5 ring-1 ring-gray-200 shadow-sm hover:ring-emerald-300 hover:shadow-md transition-all flex items-start gap-4"
            >
              <div
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-colors ${iconClass}`}
              >
                <Icon size={20} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-gray-900 group-hover:text-emerald-800 transition-colors">
                    {title}
                  </h3>
                  <ArrowUpRight
                    size={15}
                    className="shrink-0 text-gray-300 group-hover:text-emerald-600 transition-colors"
                  />
                </div>
                <p className="mt-1 text-xs text-gray-500 leading-relaxed">
                  {description}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* System Management / Directories */}
      <section>
        <SectionHeader
          title="System Management"
          subtitle="Browse and administer existing records across the platform."
        />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {directoryCards.map(({ title, description, count, icon: Icon, onClick }) => (
            <button
              key={title}
              type="button"
              onClick={onClick}
              className="group text-left rounded-2xl bg-white p-5 ring-1 ring-gray-200 shadow-sm hover:ring-emerald-300 hover:shadow-md transition-all flex flex-col justify-between gap-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gray-100 text-gray-600 group-hover:bg-emerald-50 group-hover:text-emerald-700 transition-colors">
                  <Icon size={19} />
                </div>
                <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-semibold text-gray-700 group-hover:bg-emerald-50 group-hover:text-emerald-800 transition-colors">
                  {count}
                </span>
              </div>
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold text-gray-900 group-hover:text-emerald-800 transition-colors">
                    {title}
                  </h3>
                  <ArrowUpRight
                    size={15}
                    className="text-gray-300 group-hover:text-emerald-600 transition-colors"
                  />
                </div>
                <p className="mt-1 text-xs text-gray-500 leading-relaxed">
                  {description}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Access & Security */}
      <section>
        <SectionHeader
          title="Access & Security"
          subtitle="Manage elevated privileges and API key access."
        />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <button
            type="button"
            onClick={() => handleOpenDialog("extraActions")}
            className="group text-left rounded-2xl bg-white p-5 ring-1 ring-gray-200 shadow-sm hover:ring-emerald-300 hover:shadow-md transition-all flex items-start gap-4"
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700 group-hover:bg-amber-100 transition-colors">
              <ShieldAlert size={20} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-gray-900 group-hover:text-emerald-800 transition-colors">
                  Super Admin Access
                </h3>
                <ArrowUpRight
                  size={15}
                  className="shrink-0 text-gray-300 group-hover:text-emerald-600 transition-colors"
                />
              </div>
              <p className="mt-1 text-xs text-gray-500 leading-relaxed">
                Grant or revoke Super Admin privileges for a user account.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigate("/generateApiKey")}
            className="group text-left rounded-2xl bg-white p-5 ring-1 ring-gray-200 shadow-sm hover:ring-emerald-300 hover:shadow-md transition-all flex items-start gap-4"
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 group-hover:bg-emerald-100 transition-colors">
              <KeyRound size={20} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-gray-900 group-hover:text-emerald-800 transition-colors">
                  Generate API Key
                </h3>
                <ArrowUpRight
                  size={15}
                  className="shrink-0 text-gray-300 group-hover:text-emerald-600 transition-colors"
                />
              </div>
              <p className="mt-1 text-xs text-gray-500 leading-relaxed">
                Create and manage API keys for programmatic access.
              </p>
            </div>
          </button>
        </div>
      </section>

      {/* Create Organization Dialog */}
      <Dialog
        open={openDialog === "organization"}
        onClose={handleCloseDialog}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3, overflow: "hidden" } }}
      >
        <OrganizationForm
          onClose={handleCloseDialog}
          loadOrganization={loadOrganization}
        />
      </Dialog>

      {/* Map User to Organization Dialog */}
      <Dialog
        open={openDialog === "userMapping"}
        onClose={handleCloseDialog}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3, overflow: "visible" } }}
      >
        <UserMappingForm
          onClose={handleCloseDialog}
          currentUser={currentUser}
        />
      </Dialog>

      {/* Role Assignment Dialog */}
      <Dialog
        open={openDialog === "roleAssignment"}
        onClose={handleCloseDialog}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3, overflow: "visible" } }}
      >
        <RoleAssignmentForm onClose={handleCloseDialog} />
      </Dialog>

      {/* Project Assignment to User Dialog */}
      <Dialog
        open={openDialog === "projectUSerAssignment"}
        onClose={handleCloseDialog}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3, overflow: "visible" } }}
      >
        <UserToProject onClose={handleCloseDialog} />
      </Dialog>

      {/* Super Admin Role Assignment Dialog */}
      <Dialog
        open={openDialog === "extraActions"}
        onClose={handleCloseDialog}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3, overflow: "visible" } }}
      >
        <div className="bg-white rounded-xl">
          <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-gray-100 rounded-t-xl">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                <ShieldAlert size={20} />
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-semibold text-gray-900 leading-tight">
                  Manage Super Admin Access
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  Grant or revoke system-wide administrative privileges.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleCloseDialog}
              aria-label="Close"
              className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors"
            >
              <X size={18} />
            </button>
          </div>

          <div className="px-6 py-5 space-y-5">
            <SelectField
              label="User"
              icon={Users}
              accent="emerald"
              options={userOptions}
              value={selectedUser}
              onChange={handleSelectSuperAdminUser}
              placeholder="Search and select a user..."
              clearable
            />

            <label className="flex items-center justify-between gap-4 rounded-xl px-4 py-3 ring-1 ring-gray-200 cursor-pointer hover:bg-gray-50 transition-colors">
              <div>
                <p className="text-sm font-medium text-gray-900">
                  Super Admin privileges
                </p>
                <p className="text-xs text-gray-500 mt-0.5">
                  Allow full administrative access across all organizations and tools.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={isSuperAdmin}
                onClick={() => setIsSuperAdmin((prev) => !prev)}
                className={`relative w-10 h-6 rounded-full shrink-0 transition-colors ${
                  isSuperAdmin ? "bg-emerald-600" : "bg-gray-300"
                }`}
              >
                <span
                  className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white shadow transition-transform ${
                    isSuperAdmin ? "translate-x-4" : ""
                  }`}
                />
              </button>
            </label>
          </div>

          <div className="flex items-center justify-end gap-2.5 px-6 py-4 bg-gray-50 border-t border-gray-100 rounded-b-xl">
            <button
              type="button"
              onClick={handleCloseDialog}
              disabled={updatingAdmin}
              className="px-4 py-2 rounded-lg text-sm font-medium text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 disabled:opacity-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleMakeSuperAdmin}
              disabled={!selectedUser || updatingAdmin}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 disabled:bg-emerald-300 disabled:cursor-not-allowed transition-colors shadow-sm"
            >
              {updatingAdmin ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                "Save Changes"
              )}
            </button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}

export default SuperAdminDashboard;
