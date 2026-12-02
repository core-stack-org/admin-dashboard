import { useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  Check,
  Eye,
  EyeOff,
  Loader2,
  Shield,
  UserPlus,
  X,
} from "lucide-react";
import { toast } from "react-toastify";
import { useNavigate } from "react-router-dom";
import { SelectField } from "./locationFields";

const getBaseUrl = () => (process.env.REACT_APP_BASEURL || "").replace(/\/+$/, "");

const formatGroupName = (name) => (name === "App User" ? "Plan Editor" : name);

const GENDER_OPTIONS = [
  { value: "M", label: "Male" },
  { value: "F", label: "Female" },
  { value: "O", label: "Other" },
];

const PASSWORD_CHECKS = [
  { label: "8+ characters", test: (pw) => pw.length >= 8 },
  { label: "Uppercase", test: (pw) => /[A-Z]/.test(pw) },
  { label: "Lowercase", test: (pw) => /[a-z]/.test(pw) },
  { label: "Number", test: (pw) => /\d/.test(pw) },
  { label: "Special character", test: (pw) => /[^A-Za-z0-9]/.test(pw) },
];

const inputClass = (hasError) =>
  `w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 shadow-sm transition-colors focus:outline-none focus:ring-2 ${
    hasError
      ? "border-red-300 focus:border-red-500 focus:ring-red-500/20"
      : "border-gray-300 hover:border-gray-400 focus:border-emerald-600 focus:ring-emerald-500/25"
  }`;

const AddMember = ({
  closeModal,
  currentUser,
  onClose,
  isSuperAdmin,
  onUserCreated,
}) => {
  const navigate = useNavigate();
  const isModal = Boolean(onClose || closeModal);
  const canChooseOrg = Boolean(isSuperAdmin || currentUser?.user?.is_superadmin);

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loadingOrgs, setLoadingOrgs] = useState(false);
  const [loadingRoles, setLoadingRoles] = useState(false);
  const [apiError, setApiError] = useState("");

  const [formData, setFormData] = useState({
    username: "",
    email: "",
    password: "",
    password_confirm: "",
    first_name: "",
    last_name: "",
    contact_number: "",
    organization: "",
    gender: "",
    age: "",
    education_qualification: "",
  });

  const [errors, setErrors] = useState({});
  const [userGroups, setUserGroups] = useState([]);
  const [selectedRole, setSelectedRole] = useState("");
  const [organizations, setOrganizations] = useState([]);

  const handleClose = () => {
    if (closeModal) closeModal();
    if (onClose) onClose();
    if (!isModal) navigate(-1);
  };

  useEffect(() => {
    let active = true;
    const fetchUserGroups = async () => {
      const token = sessionStorage.getItem("accessToken");
      if (!token) return;
      setLoadingRoles(true);
      try {
        const response = await fetch(`${getBaseUrl()}/api/v1/groups/`, {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            "ngrok-skip-browser-warning": "420",
            Authorization: `Bearer ${token}`,
          },
        });
        if (!response.ok) throw new Error(`HTTP error! Status: ${response.status}`);
        const data = await response.json();
        if (active && Array.isArray(data)) {
          setUserGroups(data);
        }
      } catch (error) {
        console.error("Error fetching user groups:", error);
        toast.error("Failed to load user roles.");
      } finally {
        if (active) setLoadingRoles(false);
      }
    };
    fetchUserGroups();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (currentUser?.user?.organization) {
      setFormData((prev) => ({
        ...prev,
        organization: String(currentUser.user.organization),
      }));
    }
  }, [currentUser]);

  useEffect(() => {
    if (!canChooseOrg) return;
    let active = true;
    const loadOrganizations = async () => {
      setLoadingOrgs(true);
      try {
        const response = await fetch(
          `${getBaseUrl()}/api/v1/auth/register/available_organizations/`,
          {
            method: "GET",
            headers: {
              "Content-Type": "application/json",
              "ngrok-skip-browser-warning": "420",
            },
          }
        );
        const data = await response.json();
        if (active && Array.isArray(data)) {
          const sorted = [...data].sort((a, b) =>
            (a.name || "").localeCompare(b.name || "")
          );
          setOrganizations(sorted);
        }
      } catch (error) {
        console.error("Error fetching organizations:", error);
      } finally {
        if (active) setLoadingOrgs(false);
      }
    };
    loadOrganizations();
    return () => {
      active = false;
    };
  }, [canChooseOrg]);

  const clearFieldError = (field) => {
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }));
    }
    if (apiError) setApiError("");
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    clearFieldError(name);
  };

  const validate = () => {
    const nextErrors = {};
    if (!formData.first_name.trim()) {
      nextErrors.first_name = "First name is required.";
    }
    if (!formData.username.trim()) {
      nextErrors.username = "Username is required.";
    }
    if (
      formData.contact_number &&
      formData.contact_number.length !== 10
    ) {
      nextErrors.contact_number = "Contact number must be exactly 10 digits.";
    }
    if (canChooseOrg && !formData.organization) {
      nextErrors.organization = "Please select an organization.";
    }
    if (!formData.password) {
      nextErrors.password = "Password is required.";
    }
    if (formData.password !== formData.password_confirm) {
      nextErrors.password_confirm = "Passwords do not match.";
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiError("");
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      const baseUrl = getBaseUrl();
      const formDataToSend = new FormData();
      formDataToSend.append("username", formData.username.trim());
      formDataToSend.append("email", formData.email.trim());
      formDataToSend.append("password", formData.password);
      formDataToSend.append("password_confirm", formData.password_confirm);
      formDataToSend.append("first_name", formData.first_name.trim());
      formDataToSend.append("last_name", formData.last_name.trim());
      formDataToSend.append("contact_number", formData.contact_number.trim());
      formDataToSend.append("organization", formData.organization);
      formDataToSend.append("gender", formData.gender);
      formDataToSend.append("age", formData.age);
      formDataToSend.append(
        "education_qualification",
        formData.education_qualification.trim()
      );

      const response = await fetch(`${baseUrl}/api/v1/auth/register/`, {
        method: "POST",
        body: formDataToSend,
      });
      const data = await response.json();

      if (!response.ok) {
        const errorMessages =
          data?.detail ||
          data?.message ||
          Object.values(data || {}).flat().join(", ") ||
          "Registration failed.";
        setApiError(errorMessages);
        toast.error(errorMessages);
        return;
      }

      toast.success("User registered successfully!");

      const newUserId = data.id;
      if (selectedRole && newUserId) {
        const token = sessionStorage.getItem("accessToken");
        const roleRes = await fetch(
          `${baseUrl}/api/v1/users/${newUserId}/set_group/`,
          {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ group_id: Number(selectedRole) }),
          }
        );
        if (roleRes.ok) {
          toast.success("Role assigned successfully!");
        } else {
          let errMsg = "Unknown error";
          try {
            const errData = await roleRes.json();
            errMsg = errData.message || errData.detail || errMsg;
          } catch {}
          toast.error(`Role assignment failed: ${errMsg}`);
        }
      }

      if (onUserCreated) onUserCreated(data);
      if (isModal) {
        if (closeModal) closeModal();
        if (onClose) onClose();
      } else {
        navigate("/dashboard");
      }
    } catch (error) {
      console.error("Error during registration:", error);
      const message = "Network error during registration. Please try again.";
      setApiError(message);
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const organizationOptions = organizations.map((org) => ({
    value: String(org.id),
    label: org.name,
  }));

  const roleOptions = userGroups.map((group) => ({
    value: String(group.id),
    label: formatGroupName(group.name),
  }));

  const card = (
    <section className="bg-white rounded-2xl ring-1 ring-gray-200 shadow-sm">
      <div className="h-1 rounded-t-2xl bg-emerald-600" />

      {/* Header */}
      <header className="flex items-center justify-between gap-4 px-6 sm:px-8 py-5 border-b border-gray-100">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <UserPlus size={20} />
          </div>
          <div className="min-w-0">
            <h1 className="text-lg font-semibold text-gray-900 leading-tight">
              Register New User
            </h1>
            <p className="text-sm text-gray-500 mt-0.5">
              Create an account, assign a partner organization, and optionally set a role.
            </p>
          </div>
        </div>
        {isModal && (
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close"
            className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors"
          >
            <X size={18} />
          </button>
        )}
      </header>

      {/* Form */}
      <form onSubmit={handleSubmit} noValidate>
        <div className="px-6 sm:px-8 py-6 space-y-7">
          {apiError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700 ring-1 ring-red-200"
            >
              <AlertCircle size={17} className="mt-0.5 shrink-0 text-red-500" />
              <span>{apiError}</span>
            </div>
          )}

          {/* Personal Details */}
          <div className="space-y-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-400">
              Personal Details
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="add-first-name"
                  className="block text-sm font-medium text-gray-700 mb-1.5"
                >
                  First Name <span className="text-red-500">*</span>
                </label>
                <input
                  id="add-first-name"
                  name="first_name"
                  autoFocus
                  value={formData.first_name}
                  onChange={handleChange}
                  placeholder="Enter first name"
                  className={inputClass(Boolean(errors.first_name))}
                />
                {errors.first_name && (
                  <p className="mt-1.5 text-xs text-red-600">
                    {errors.first_name}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="add-last-name"
                  className="block text-sm font-medium text-gray-700 mb-1.5"
                >
                  Last Name
                </label>
                <input
                  id="add-last-name"
                  name="last_name"
                  value={formData.last_name}
                  onChange={handleChange}
                  placeholder="Enter last name"
                  className={inputClass(false)}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <span className="block text-sm font-medium text-gray-700 mb-1.5">
                  Gender
                </span>
                <div className="grid grid-cols-3 gap-1.5 p-1 rounded-lg bg-gray-100">
                  {GENDER_OPTIONS.map((opt) => {
                    const active = formData.gender === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => {
                          setFormData((prev) => ({ ...prev, gender: opt.value }));
                          clearFieldError("gender");
                        }}
                        className={`py-1.5 rounded-md text-xs font-medium transition-all ${
                          active
                            ? "bg-white text-emerald-700 shadow-sm ring-1 ring-emerald-200"
                            : "text-gray-600 hover:text-gray-900"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label
                  htmlFor="add-age"
                  className="block text-sm font-medium text-gray-700 mb-1.5"
                >
                  Age
                </label>
                <input
                  id="add-age"
                  name="age"
                  type="number"
                  min="1"
                  max="100"
                  value={formData.age}
                  onChange={handleChange}
                  placeholder="e.g. 28"
                  className={inputClass(false)}
                />
              </div>

              <div>
                <label
                  htmlFor="add-education"
                  className="block text-sm font-medium text-gray-700 mb-1.5"
                >
                  Education
                </label>
                <input
                  id="add-education"
                  name="education_qualification"
                  value={formData.education_qualification}
                  onChange={handleChange}
                  placeholder="e.g. Graduate"
                  className={inputClass(false)}
                />
              </div>
            </div>
          </div>

          {/* Account & Contact */}
          <div className="space-y-4 pt-2 border-t border-gray-100">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-400">
              Account &amp; Contact
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="add-username"
                  className="block text-sm font-medium text-gray-700 mb-1.5"
                >
                  Username <span className="text-red-500">*</span>
                </label>
                <input
                  id="add-username"
                  name="username"
                  autoComplete="off"
                  value={formData.username}
                  onChange={handleChange}
                  placeholder="Choose a unique username"
                  className={inputClass(Boolean(errors.username))}
                />
                {errors.username && (
                  <p className="mt-1.5 text-xs text-red-600">
                    {errors.username}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="add-email"
                  className="block text-sm font-medium text-gray-700 mb-1.5"
                >
                  Email
                </label>
                <input
                  id="add-email"
                  name="email"
                  type="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="name@organization.org"
                  className={inputClass(Boolean(errors.email))}
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="add-contact"
                className="block text-sm font-medium text-gray-700 mb-1.5"
              >
                Contact Number
              </label>
              <input
                id="add-contact"
                name="contact_number"
                inputMode="numeric"
                value={formData.contact_number}
                onChange={(e) => {
                  const value = e.target.value;
                  if (/^\d{0,10}$/.test(value)) {
                    setFormData((prev) => ({ ...prev, contact_number: value }));
                    clearFieldError("contact_number");
                  }
                }}
                placeholder="10-digit mobile number"
                className={inputClass(
                  Boolean(
                    errors.contact_number ||
                      (formData.contact_number.length > 0 &&
                        formData.contact_number.length !== 10)
                  )
                )}
              />
              {(errors.contact_number ||
                (formData.contact_number.length > 0 &&
                  formData.contact_number.length !== 10)) && (
                <p className="mt-1.5 text-xs text-red-600">
                  {errors.contact_number || "Contact number must be 10 digits."}
                </p>
              )}
            </div>
          </div>

          {/* Organization & Role */}
          <div className="space-y-4 pt-2 border-t border-gray-100">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-400">
              Organization &amp; Role
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {canChooseOrg ? (
                <div>
                  <SelectField
                    label={
                      <>
                        Organization <span className="text-red-500">*</span>
                      </>
                    }
                    icon={Building2}
                    accent="emerald"
                    options={organizationOptions}
                    value={formData.organization}
                    onChange={(val) => {
                      setFormData((prev) => ({ ...prev, organization: val }));
                      clearFieldError("organization");
                    }}
                    placeholder={
                      loadingOrgs
                        ? "Loading organizations..."
                        : "Search or select organization..."
                    }
                    disabled={loadingOrgs}
                    emptyMessage="No organizations available"
                    clearable
                  />
                  {errors.organization && (
                    <p className="mt-1.5 text-xs text-red-600">
                      {errors.organization}
                    </p>
                  )}
                </div>
              ) : (
                <div>
                  <label className="flex items-center gap-1.5 text-sm font-medium text-gray-700 mb-1.5">
                    <Building2 size={15} className="text-gray-400" />
                    Organization
                  </label>
                  <input
                    type="text"
                    value={currentUser?.user?.organization_name || "—"}
                    readOnly
                    className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3.5 py-2.5 text-sm text-gray-600 cursor-not-allowed"
                  />
                </div>
              )}

              <SelectField
                label="Assign Role (Optional)"
                icon={Shield}
                accent="emerald"
                options={roleOptions}
                value={selectedRole}
                onChange={setSelectedRole}
                placeholder={
                  loadingRoles ? "Loading roles..." : "Select role..."
                }
                disabled={loadingRoles}
                emptyMessage="No roles available"
                clearable
              />
            </div>
          </div>

          {/* Password */}
          <div className="space-y-4 pt-2 border-t border-gray-100">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-400">
              Security
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="add-password"
                  className="block text-sm font-medium text-gray-700 mb-1.5"
                >
                  Password <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    id="add-password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="Create a password"
                    className={`${inputClass(Boolean(errors.password))} pr-10`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute inset-y-0 right-0 flex items-center px-3 text-gray-400 hover:text-gray-600"
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
                {errors.password && (
                  <p className="mt-1.5 text-xs text-red-600">
                    {errors.password}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="add-password-confirm"
                  className="block text-sm font-medium text-gray-700 mb-1.5"
                >
                  Confirm Password <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    id="add-password-confirm"
                    name="password_confirm"
                    type={showConfirmPassword ? "text" : "password"}
                    autoComplete="new-password"
                    value={formData.password_confirm}
                    onChange={handleChange}
                    placeholder="Re-enter password"
                    className={`${inputClass(
                      Boolean(errors.password_confirm)
                    )} pr-10`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    aria-label={
                      showConfirmPassword ? "Hide password" : "Show password"
                    }
                    className="absolute inset-y-0 right-0 flex items-center px-3 text-gray-400 hover:text-gray-600"
                  >
                    {showConfirmPassword ? (
                      <EyeOff size={17} />
                    ) : (
                      <Eye size={17} />
                    )}
                  </button>
                </div>
                {errors.password_confirm && (
                  <p className="mt-1.5 text-xs text-red-600">
                    {errors.password_confirm}
                  </p>
                )}
              </div>
            </div>

            {formData.password.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {PASSWORD_CHECKS.map(({ label, test }) => {
                  const passed = test(formData.password);
                  return (
                    <span
                      key={label}
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors ${
                        passed
                          ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                          : "bg-gray-100 text-gray-500"
                      }`}
                    >
                      {passed && <Check size={12} strokeWidth={2.5} />}
                      {label}
                    </span>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2.5 px-6 sm:px-8 py-4 bg-gray-50 border-t border-gray-100 rounded-b-2xl">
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
            disabled={isSubmitting}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 disabled:bg-emerald-300 disabled:cursor-not-allowed transition-colors shadow-sm"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Registering...
              </>
            ) : (
              "Register User"
            )}
          </button>
        </div>
      </form>
    </section>
  );

  if (isModal) {
    return card;
  }

  return (
    <div className="min-h-screen bg-gray-50 pt-16">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-500 hover:text-emerald-700 mb-4 transition-colors"
        >
          <ArrowLeft size={16} />
          Back
        </button>
        {card}
      </div>
    </div>
  );
};

export default AddMember;
