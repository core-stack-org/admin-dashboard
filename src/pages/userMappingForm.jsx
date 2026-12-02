import { useEffect, useState } from "react";
import {
  AlertCircle,
  Building2,
  Loader2,
  User,
  UserCheck,
  X,
} from "lucide-react";
import { toast } from "react-toastify";
import { SelectField } from "./locationFields";

const getBaseUrl = () => (process.env.REACT_APP_BASEURL || "").replace(/\/+$/, "");

const UserMappingForm = ({ closeModal, onClose }) => {
  const [users, setUsers] = useState([]);
  const [organizations, setOrganizations] = useState([]);
  const [selectedUser, setSelectedUser] = useState("");
  const [selectedOrganization, setSelectedOrganization] = useState("");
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
      try {
        const [usersRes, orgsRes] = await Promise.all([
          fetch(`${baseUrl}/api/v1/users/`, {
            method: "GET",
            headers: {
              "Content-Type": "application/json",
              "ngrok-skip-browser-warning": "420",
              Authorization: `Bearer ${token}`,
            },
          }),
          fetch(`${baseUrl}/api/v1/auth/register/available_organizations/`, {
            method: "GET",
            headers: {
              "Content-Type": "application/json",
              "ngrok-skip-browser-warning": "420",
            },
          }),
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

        if (orgsRes.ok) {
          const orgsData = await orgsRes.json();
          if (active && Array.isArray(orgsData)) {
            const sortedOrgs = [...orgsData].sort((a, b) =>
              (a.name || "").localeCompare(b.name || "")
            );
            setOrganizations(sortedOrgs);
          }
        }
      } catch (error) {
        console.error("Error loading users/organizations:", error);
        if (active) {
          setApiError("Failed to load users or organizations.");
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

  const userOptions = users.map((u) => {
    const fullName = [u.first_name, u.last_name].filter(Boolean).join(" ");
    return {
      value: String(u.id),
      label: fullName ? `${u.username} (${fullName})` : u.username,
      sublabel: u.organization_name || u.email || undefined,
    };
  });

  const organizationOptions = organizations.map((org) => ({
    value: String(org.id),
    label: org.name,
  }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiError("");

    if (!selectedUser || !selectedOrganization) {
      setApiError("Please select both a user and an organization.");
      return;
    }

    const token = sessionStorage.getItem("accessToken");
    if (!token) {
      setApiError("Authentication token is missing. Please sign in again.");
      return;
    }

    const matchedOrg = organizations.find(
      (o) => String(o.id) === String(selectedOrganization)
    );
    const orgId = matchedOrg ? matchedOrg.id : Number(selectedOrganization);

    setIsSubmitting(true);
    try {
      const baseUrl = getBaseUrl();
      const response = await fetch(
        `${baseUrl}/api/v1/users/${selectedUser}/set_organization/`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token.trim()}`,
          },
          body: JSON.stringify({ organization_id: orgId }),
        }
      );

      if (!response.ok) {
        let message = "Failed to map user to organization.";
        try {
          const errData = await response.json();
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

      toast.success("User mapped to organization successfully!");
      handleClose();
    } catch (error) {
      console.error("Error mapping user:", error);
      const message = "Network error. Please try again.";
      setApiError(message);
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const canSubmit = Boolean(selectedUser && selectedOrganization && !isSubmitting);

  return (
    <div className="bg-white rounded-xl">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-gray-100 rounded-t-xl">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <UserCheck size={20} />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-gray-900 leading-tight">
              Map User to Organization
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Associate an existing user account with a partner organization.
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
      <form onSubmit={handleSubmit} noValidate>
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
                  Select User <span className="text-red-500">*</span>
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
            {selectedUserObj?.organization_name && (
              <p className="mt-1.5 text-xs text-gray-500">
                Current organization:{" "}
                <span className="font-medium text-gray-700">
                  {selectedUserObj.organization_name}
                </span>
              </p>
            )}
          </div>

          <SelectField
            label={
              <>
                Select Organization <span className="text-red-500">*</span>
              </>
            }
            icon={Building2}
            accent="emerald"
            options={organizationOptions}
            value={selectedOrganization}
            onChange={(val) => {
              setSelectedOrganization(val);
              if (apiError) setApiError("");
            }}
            placeholder={
              loadingData
                ? "Loading organizations..."
                : "Search or select an organization..."
            }
            disabled={loadingData}
            emptyMessage="No organizations available"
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
                Mapping...
              </>
            ) : (
              "Map User"
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default UserMappingForm;
