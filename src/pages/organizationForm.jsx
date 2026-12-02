import { useState } from "react";
import { AlertCircle, Building2, Loader2, X } from "lucide-react";
import { toast } from "react-toastify";

export function OrganizationForm({ onClose, loadOrganization }) {
  const [formData, setFormData] = useState({
    name: "",
    description: "",
  });
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
    if (apiError) setApiError("");
  };

  const validate = () => {
    const nextErrors = {};
    if (!formData.name.trim()) {
      nextErrors.name = "Organization name is required.";
    }
    if (!formData.description.trim()) {
      nextErrors.description = "Please provide a short description.";
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);
    setApiError("");

    const payload = {
      name: formData.name.trim(),
      description: formData.description.trim(),
    };

    try {
      const token = sessionStorage.getItem("accessToken");
      const response = await fetch(
        `${process.env.REACT_APP_BASEURL}/api/v1/organizations/`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        }
      );

      if (response.ok) {
        toast.success("Organization created successfully!");
        setFormData({ name: "", description: "" });
        if (loadOrganization) loadOrganization();
        if (onClose) onClose();
      } else {
        let message = "Failed to create organization.";
        try {
          const errorData = await response.json();
          const detail =
            errorData?.detail ||
            errorData?.message ||
            Object.values(errorData || {}).flat().join(" ");
          if (detail) message = detail;
        } catch {}
        setApiError(message);
        toast.error(message);
      }
    } catch (error) {
      console.error("Error during creation:", error);
      const message = "Network error. Please try again.";
      setApiError(message);
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const isFormValid =
    formData.name.trim().length > 0 && formData.description.trim().length > 0;

  return (
    <div className="bg-white overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-gray-100">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <Building2 size={20} />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-gray-900 leading-tight">
              Create Organization
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Register a new partner organization in the system.
            </p>
          </div>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors"
          >
            <X size={18} />
          </button>
        )}
      </div>

      {/* Form Body */}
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
            <label
              htmlFor="org-name"
              className="block text-sm font-medium text-gray-700 mb-1.5"
            >
              Organization Name <span className="text-red-500">*</span>
            </label>
            <input
              id="org-name"
              type="text"
              name="name"
              autoFocus
              value={formData.name}
              onChange={handleChange}
              placeholder="e.g. Foundation for Ecological Security"
              className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 shadow-sm transition-colors focus:outline-none focus:ring-2 ${
                errors.name
                  ? "border-red-300 focus:border-red-500 focus:ring-red-500/20"
                  : "border-gray-300 hover:border-gray-400 focus:border-emerald-600 focus:ring-emerald-500/25"
              }`}
            />
            {errors.name && (
              <p className="mt-1.5 text-xs text-red-600">{errors.name}</p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="org-description"
                className="block text-sm font-medium text-gray-700"
              >
                Description <span className="text-red-500">*</span>
              </label>
              <span className="text-xs text-gray-400">
                {formData.description.length} chars
              </span>
            </div>
            <textarea
              id="org-description"
              name="description"
              rows={4}
              value={formData.description}
              onChange={handleChange}
              placeholder="Briefly describe the organization's focus area, regions, or programs..."
              className={`w-full rounded-lg border bg-white px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 shadow-sm transition-colors resize-y focus:outline-none focus:ring-2 ${
                errors.description
                  ? "border-red-300 focus:border-red-500 focus:ring-red-500/20"
                  : "border-gray-300 hover:border-gray-400 focus:border-emerald-600 focus:ring-emerald-500/25"
              }`}
            />
            {errors.description && (
              <p className="mt-1.5 text-xs text-red-600">
                {errors.description}
              </p>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2.5 px-6 py-4 bg-gray-50 border-t border-gray-100">
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            className="px-4 py-2 rounded-lg text-sm font-medium text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 disabled:opacity-50 transition-colors"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting || !isFormValid}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-lg text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 disabled:bg-emerald-300 disabled:cursor-not-allowed transition-colors shadow-sm"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Creating...
              </>
            ) : (
              "Create Organization"
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
