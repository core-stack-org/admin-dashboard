import { useEffect, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  FolderKanban,
  Loader2,
  ShieldCheck,
  User,
  X,
} from "lucide-react";
import { toast } from "react-toastify";
import { SelectField } from "./locationFields";

const getBaseUrl = () => (process.env.REACT_APP_BASEURL || "").replace(/\/+$/, "");

const formatGroupName = (name) => (name === "App User" ? "Plan Editor" : name);

const UserToProject = ({ closeModal, onClose }) => {
  const [users, setUsers] = useState([]);
  const [projects, setProjects] = useState([]);
  const [selectedUser, setSelectedUser] = useState("");
  const [selectedProject, setSelectedProject] = useState("");
  const [loadingData, setLoadingData] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [apiError, setApiError] = useState("");

  const handleClose = () => {
    if (closeModal) closeModal();
    if (onClose) onClose();
  };

  useEffect(() => {
    let active = true;
    const baseUrl = getBaseUrl();

    const loadAll = async () => {
      setLoadingData(true);
      const token = sessionStorage.getItem("accessToken");
      const headers = {
        "Content-Type": "application/json",
        "ngrok-skip-browser-warning": "420",
        Authorization: `Bearer ${token}`,
      };

      try {
        const [projectsRes, usersRes] = await Promise.all([
          fetch(`${baseUrl}/api/v1/projects/`, { method: "GET", headers }),
          fetch(`${baseUrl}/api/v1/users/`, { method: "GET", headers }),
        ]);

        if (projectsRes.ok) {
          const projectsData = await projectsRes.json();
          if (active && Array.isArray(projectsData)) {
            const sortedProjects = [...projectsData].sort((a, b) =>
              (a.name || "").localeCompare(b.name || "")
            );
            setProjects(sortedProjects);
          }
        }

        if (usersRes.ok) {
          const usersData = await usersRes.json();
          const list = Array.isArray(usersData)
            ? usersData
            : Array.isArray(usersData?.users)
            ? usersData.users
            : [];
          if (active) {
            const sortedUsers = [...list].sort((a, b) =>
              (a.first_name || a.username || "").localeCompare(
                b.first_name || b.username || ""
              )
            );
            setUsers(sortedUsers);
          }
        }
      } catch (error) {
        console.error("Error loading users/projects:", error);
        if (active) {
          setApiError("Failed to load users or projects.");
        }
      } finally {
        if (active) setLoadingData(false);
      }
    };

    loadAll();
    return () => {
      active = false;
    };
  }, []);

  const selectedUserObj = users.find((u) => String(u.id) === String(selectedUser));
  const selectedUserGroup = selectedUserObj?.groups?.[0] || null;
  const userMissingGroup = Boolean(selectedUserObj && !selectedUserGroup);

  const userOptions = users.map((u) => {
    const fullName = [u.first_name, u.last_name].filter(Boolean).join(" ");
    const roleLabel = u.groups?.[0]?.name
      ? formatGroupName(u.groups[0].name)
      : "No role";
    return {
      value: String(u.id),
      label: fullName ? `${u.username} (${fullName})` : u.username,
      sublabel: roleLabel,
    };
  });

  const projectOptions = projects.map((project) => ({
    value: String(project.id),
    label: project.name,
    sublabel: project.organization_name || undefined,
  }));

  const handleAssign = async (e) => {
    e.preventDefault();
    setApiError("");

    if (!selectedUser || !selectedProject) {
      setApiError("Please select both a user and a project.");
      return;
    }

    if (!selectedUserObj || !selectedUserGroup) {
      setApiError("This user has no role assigned yet.");
      return;
    }

    setIsSubmitting(true);
    try {
      const token = sessionStorage.getItem("accessToken");
      const baseUrl = getBaseUrl();
      const res = await fetch(
        `${baseUrl}/api/v1/projects/${selectedProject}/users/`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            user: selectedUserObj.id,
            group: selectedUserGroup.id,
          }),
        }
      );

      if (!res.ok) {
        let message = "Failed to assign user to project.";
        try {
          const errData = await res.json();
          const detail =
            errData?.detail ||
            errData?.message ||
            Object.values(errData || {}).flat().join(" ");
          if (detail) message = detail;
        } catch {}
        setApiError(message);
        toast.error(message);
        return;
      }

      toast.success("User assigned to project successfully!");
      setSelectedUser("");
      setSelectedProject("");
      handleClose();
    } catch (err) {
      console.error("Error assigning user:", err);
      const message = "Network error. Please try again.";
      setApiError(message);
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const canSubmit = Boolean(
    selectedUser && selectedProject && !userMissingGroup && !isSubmitting
  );

  return (
    <div className="bg-white rounded-xl">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-gray-100 rounded-t-xl">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <FolderKanban size={20} />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-gray-900 leading-tight">
              Assign Project Role to User
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Grant a user access to a project using their assigned role.
            </p>
          </div>
        </div>
        {(closeModal || onClose) && (
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close"
            className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors"
          >
            <X size={18} />
          </button>
        )}
      </div>

      {/* Form */}
      <form onSubmit={handleAssign} noValidate>
        <div className="px-6 py-5 space-y-5">
          {apiError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg bg-red-50 px-3.5 py-3 text-sm text-red-700 ring-1 ring-red-200"
            >
              <AlertCircle size={17} className="mt-0.5 shrink-0 text-red-500" />
              <span>{apiError}</span>
            </div>
          )}

          <div>
            <SelectField
              label={
                <>
                  User <span className="text-red-500">*</span>
                </>
              }
              icon={User}
              accent="emerald"
              options={userOptions}
              value={selectedUser}
              onChange={(val) => {
                setSelectedUser(val);
                if (apiError) setApiError("");
              }}
              placeholder={
                loadingData ? "Loading users..." : "Search by username or name..."
              }
              disabled={loadingData}
              emptyMessage="No users available"
              clearable
            />

            {selectedUserObj && selectedUserGroup && (
              <div className="mt-2.5 flex items-center gap-2 rounded-lg bg-emerald-50/70 px-3 py-2 text-xs text-emerald-800 ring-1 ring-emerald-200/70">
                <ShieldCheck size={14} className="shrink-0 text-emerald-600" />
                <span>
                  Will be assigned with role:{" "}
                  <strong className="font-semibold">
                    {formatGroupName(selectedUserGroup.name)}
                  </strong>
                </span>
              </div>
            )}

            {userMissingGroup && (
              <div className="mt-2.5 flex items-start gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800 ring-1 ring-amber-200">
                <AlertTriangle size={14} className="mt-0.5 shrink-0 text-amber-600" />
                <span>
                  This user has no role assigned yet. Assign a role first before
                  adding them to a project.
                </span>
              </div>
            )}
          </div>

          <SelectField
            label={
              <>
                Project <span className="text-red-500">*</span>
              </>
            }
            icon={FolderKanban}
            accent="emerald"
            options={projectOptions}
            value={selectedProject}
            onChange={(val) => {
              setSelectedProject(val);
              if (apiError) setApiError("");
            }}
            placeholder={
              loadingData
                ? "Loading projects..."
                : "Search or select a project..."
            }
            disabled={loadingData}
            emptyMessage="No projects available"
            clearable
          />
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2.5 px-6 py-4 bg-gray-50 border-t border-gray-100 rounded-b-xl">
          <button
            type="button"
            onClick={handleClose}
            disabled={isSubmitting}
            className="px-4 py-2 rounded-lg text-sm font-medium text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 disabled:opacity-50 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!canSubmit}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 disabled:bg-emerald-300 disabled:cursor-not-allowed transition-colors shadow-sm"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Assigning...
              </>
            ) : (
              "Assign Project"
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default UserToProject;
