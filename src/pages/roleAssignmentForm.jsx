import { useEffect, useState } from "react";
import {
  AlertCircle,
  Loader2,
  Shield,
  ShieldCheck,
  User,
  X,
} from "lucide-react";
import { toast } from "react-toastify";
import { SelectField } from "./locationFields";

const getBaseUrl = () => (process.env.REACT_APP_BASEURL || "").replace(/\/+$/, "");

const formatGroupName = (name) => (name === "App User" ? "Plan Editor" : name);

const RoleAssignmentForm = ({ closeModal, onClose }) => {
  const [users, setUsers] = useState([]);
  const [userGroups, setUserGroups] = useState([]);
  const [selectedUser, setSelectedUser] = useState("");
  const [selectedRole, setSelectedRole] = useState("");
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
      if (!token) {
        if (active) {
          setApiError("Authentication token is missing.");
          setLoadingData(false);
        }
        return;
      }

      const headers = {
        "Content-Type": "application/json",
        "ngrok-skip-browser-warning": "420",
        Authorization: `Bearer ${token}`,
      };

      try {
        const [usersRes, groupsRes] = await Promise.all([
          fetch(`${baseUrl}/api/v1/users/`, { method: "GET", headers }),
          fetch(`${baseUrl}/api/v1/groups/`, { method: "GET", headers }),
        ]);

        if (usersRes.ok) {
          const usersData = await usersRes.json();
          if (active && Array.isArray(usersData)) {
            const sortedUsers = [...usersData].sort((a, b) =>
              (a.first_name || a.username || "").localeCompare(
                b.first_name || b.username || ""
              )
            );
            setUsers(sortedUsers);
          }
        }

        if (groupsRes.ok) {
          const groupsData = await groupsRes.json();
          if (active && Array.isArray(groupsData)) {
            setUserGroups(groupsData);
          }
        }
      } catch (error) {
        console.error("Error loading users/roles:", error);
        if (active) {
          setApiError("Failed to load users or roles.");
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
  const currentRoleName = selectedUserObj?.groups?.[0]?.name
    ? formatGroupName(selectedUserObj.groups[0].name)
    : null;

  const userOptions = users.map((u) => {
    const fullName = [u.first_name, u.last_name].filter(Boolean).join(" ");
    const roleLabel = u.groups?.[0]?.name
      ? formatGroupName(u.groups[0].name)
      : undefined;
    return {
      value: String(u.id),
      label: fullName ? `${u.username} (${fullName})` : u.username,
      sublabel: roleLabel,
    };
  });

  const roleOptions = userGroups.map((group) => ({
    value: String(group.id),
    label: formatGroupName(group.name),
  }));

  const handleAssignRole = async (e) => {
    e.preventDefault();
    setApiError("");

    if (!selectedUser || !selectedRole) {
      setApiError("Please select both a user and a role.");
      return;
    }

    const token = sessionStorage.getItem("accessToken");
    if (!token) {
      setApiError("Authentication token is missing. Please sign in again.");
      return;
    }

    setIsSubmitting(true);
    try {
      const baseUrl = getBaseUrl();
      const response = await fetch(
        `${baseUrl}/api/v1/users/${selectedUser}/set_group/`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token.trim()}`,
          },
          body: JSON.stringify({
            group_id: Number(selectedRole),
          }),
        }
      );

      let data = {};
      try {
        data = await response.json();
      } catch {}

      if (response.ok) {
        toast.success("Role assigned successfully!");
        handleClose();
      } else {
        const detail =
          data?.detail ||
          data?.message ||
          Object.values(data || {}).flat().join(" ") ||
          "Failed to assign role.";
        setApiError(detail);
        toast.error(detail);
      }
    } catch (error) {
      console.error("Error assigning role:", error);
      const message = "Network error while assigning role. Please try again.";
      setApiError(message);
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const canSubmit = Boolean(selectedUser && selectedRole && !isSubmitting);

  return (
    <div className="bg-white rounded-xl">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-gray-100 rounded-t-xl">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <ShieldCheck size={20} />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-gray-900 leading-tight">
              Assign Role
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Set the permission group and access level for a user account.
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
      <form onSubmit={handleAssignRole} noValidate>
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
            {selectedUserObj && (
              <p className="mt-1.5 text-xs text-gray-500">
                Current role:{" "}
                <span className="font-medium text-gray-700">
                  {currentRoleName || "None assigned"}
                </span>
              </p>
            )}
          </div>

          <SelectField
            label={
              <>
                Role <span className="text-red-500">*</span>
              </>
            }
            icon={Shield}
            accent="emerald"
            options={roleOptions}
            value={selectedRole}
            onChange={(val) => {
              setSelectedRole(val);
              if (apiError) setApiError("");
            }}
            placeholder={
              loadingData ? "Loading roles..." : "Search or select a role..."
            }
            disabled={loadingData}
            emptyMessage="No roles available"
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
              "Assign Role"
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default RoleAssignmentForm;
