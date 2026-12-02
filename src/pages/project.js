import { useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  Check,
  Droplets,
  FolderPlus,
  Globe,
  Loader2,
  Map,
  MapPin,
  Trees,
  Users,
  Waves,
} from "lucide-react";
import { toast } from "react-toastify";
import { useNavigate } from "react-router-dom";
import { SelectField } from "./locationFields";

const getBaseUrl = () => (process.env.REACT_APP_BASEURL || "").replace(/\/+$/, "");

const APP_TYPES = [
  {
    value: "plantation",
    label: "Plantations",
    description: "Plantation planning & assessment",
    icon: Trees,
  },
  {
    value: "watershed",
    label: "Watershed Planning",
    description: "Watershed analysis & interventions",
    icon: Waves,
  },
  {
    value: "waterbody",
    label: "Waterbody Rejuvenation",
    description: "Surface waterbody mapping & plans",
    icon: Droplets,
  },
  {
    value: "community_engagement",
    label: "Community Engagement",
    description: "Participatory field workflows",
    icon: Users,
  },
];

const Project = ({ currentUser }) => {
  const navigate = useNavigate();

  const [projectName, setProjectName] = useState("");
  const [projectDescription, setProjectDescription] = useState("");
  const [organization, setOrganization] = useState("");
  const [userId, setUserId] = useState(null);
  const [projectAppType, setProjectAppType] = useState("");

  const [stateId, setStateId] = useState("");
  const [districtId, setDistrictId] = useState("");
  const [blockId, setBlockId] = useState("");

  const [statesList, setStatesList] = useState([]);
  const [districtsList, setDistrictsList] = useState([]);
  const [blocksList, setBlocksList] = useState([]);
  const [organizationsList, setOrganizationsList] = useState([]);

  const [loadingStates, setLoadingStates] = useState(false);
  const [loadingDistricts, setLoadingDistricts] = useState(false);
  const [loadingBlocks, setLoadingBlocks] = useState(false);
  const [loadingOrgs, setLoadingOrgs] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState("");

  const isSuperAdmin = Boolean(currentUser?.user?.is_superadmin);

  useEffect(() => {
    let active = true;
    const fetchStates = async () => {
      setLoadingStates(true);
      try {
        const response = await fetch(`${getBaseUrl()}/api/v1/get_states/`, {
          method: "GET",
          headers: {
            "content-type": "application/json",
            "ngrok-skip-browser-warning": "420",
          },
        });
        const data = await response.json();
        const activeSortedStates = (data.states || [])
          .filter((s) => s.active_status === true)
          .sort((a, b) => a.state_name.localeCompare(b.state_name));
        if (active) setStatesList(activeSortedStates);
      } catch (error) {
        console.error("Error fetching states:", error);
      } finally {
        if (active) setLoadingStates(false);
      }
    };
    fetchStates();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!currentUser?.user) return;
    setUserId(currentUser.user.id);

    if (!currentUser.user.is_superadmin) {
      setOrganization(
        currentUser.user.organization ? String(currentUser.user.organization) : ""
      );
      return;
    }

    if (currentUser.user.organization) {
      setOrganization(String(currentUser.user.organization));
    }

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
          setOrganizationsList(sorted);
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
  }, [currentUser]);

  useEffect(() => {
    if (!stateId) {
      setDistrictsList([]);
      setBlocksList([]);
      return;
    }

    let active = true;
    const fetchDistricts = async () => {
      setLoadingDistricts(true);
      try {
        const res = await fetch(
          `${getBaseUrl()}/api/v1/get_districts/${stateId}/`
        );
        const data = await res.json();
        const activeDistricts = (data.districts || [])
          .filter((d) => d.active_status === true)
          .sort((a, b) => a.district_name.localeCompare(b.district_name));
        if (active) setDistrictsList(activeDistricts);
      } catch (error) {
        console.error("Error fetching districts:", error);
      } finally {
        if (active) setLoadingDistricts(false);
      }
    };
    fetchDistricts();
    return () => {
      active = false;
    };
  }, [stateId]);

  useEffect(() => {
    if (!districtId) {
      setBlocksList([]);
      return;
    }

    let active = true;
    const fetchBlocks = async () => {
      setLoadingBlocks(true);
      try {
        const res = await fetch(
          `${getBaseUrl()}/api/v1/get_blocks/${districtId}/`
        );
        const data = await res.json();
        const activeBlocks = (data.blocks || [])
          .filter((b) => b.active_status === true)
          .sort((a, b) => a.block_name.localeCompare(b.block_name));
        if (active) setBlocksList(activeBlocks);
      } catch (error) {
        console.error("Error fetching blocks:", error);
      } finally {
        if (active) setLoadingBlocks(false);
      }
    };
    fetchBlocks();
    return () => {
      active = false;
    };
  }, [districtId]);

  const clearFieldError = (field) => {
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }));
    }
    if (apiError) setApiError("");
  };

  const handleStateChange = (val) => {
    setStateId(val);
    setDistrictId("");
    setBlockId("");
    clearFieldError("state");
  };

  const handleDistrictChange = (val) => {
    setDistrictId(val);
    setBlockId("");
  };

  const validate = () => {
    const nextErrors = {};
    if (!projectName.trim()) {
      nextErrors.name = "Project name is required.";
    }
    if (!projectAppType) {
      nextErrors.appType = "Please select a project app type.";
    }
    if (!stateId) {
      nextErrors.state = "Please select a state.";
    }
    if (isSuperAdmin && !organization) {
      nextErrors.organization = "Please select an organization.";
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiError("");
    if (!validate()) return;

    const matchedOrg = organizationsList.find(
      (o) => String(o.id) === String(organization)
    );
    const orgValue = matchedOrg
      ? matchedOrg.id
      : organization
      ? Number(organization) || organization
      : null;

    const formData = {
      name: projectName.trim(),
      description: projectDescription.trim(),
      state_soi: parseInt(stateId, 10),
      district_soi: districtId ? parseInt(districtId, 10) : null,
      tehsil_soi: blockId ? parseInt(blockId, 10) : null,
      app_type: projectAppType,
      enabled: true,
      created_by: userId,
      updated_by: userId,
      organization: orgValue,
    };

    setIsSubmitting(true);
    try {
      const token = sessionStorage.getItem("accessToken");
      const apiPath =
        projectAppType === "community_engagement"
          ? "/api/v1/create_community/"
          : "/api/v1/projects/";

      const response = await fetch(`${getBaseUrl()}${apiPath}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        let message = "Failed to create project.";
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

      sessionStorage.setItem("formData", JSON.stringify(formData));
      toast.success("Project created successfully!");
      navigate("/projects");
    } catch (error) {
      console.error("Error submitting project:", error);
      const message = "Network error while creating project. Please try again.";
      setApiError(message);
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const stateOptions = statesList.map((s) => ({
    value: String(s.id),
    label: s.state_name,
  }));

  const districtOptions = districtsList.map((d) => ({
    value: String(d.id),
    label: d.district_name,
  }));

  const blockOptions = blocksList.map((b) => ({
    value: String(b.id),
    label: b.block_name,
  }));

  const organizationOptions = organizationsList.map((org) => ({
    value: String(org.id),
    label: org.name,
  }));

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

        <section className="bg-white rounded-2xl ring-1 ring-gray-200 shadow-sm">
          <div className="h-1 rounded-t-2xl bg-emerald-600" />

          {/* Header */}
          <header className="flex items-center gap-4 px-6 sm:px-8 py-5 border-b border-gray-100">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <FolderPlus size={20} />
            </div>
            <div className="min-w-0">
              <h1 className="text-lg font-semibold text-gray-900 leading-tight">
                Create Project
              </h1>
              <p className="text-sm text-gray-500 mt-0.5">
                Configure a new project, choose its app workflow, and set its geographic scope.
              </p>
            </div>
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

              {/* Project Details */}
              <div className="space-y-4">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                  Project Details
                </h2>

                <div>
                  <label
                    htmlFor="project-name"
                    className="block text-sm font-medium text-gray-700 mb-1.5"
                  >
                    Project Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="project-name"
                    type="text"
                    autoFocus
                    value={projectName}
                    onChange={(e) => {
                      setProjectName(e.target.value);
                      clearFieldError("name");
                    }}
                    placeholder="e.g. Gram Vaani Jamui (Organization + District)"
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
                      htmlFor="project-description"
                      className="block text-sm font-medium text-gray-700"
                    >
                      Description{" "}
                      <span className="text-xs font-normal text-gray-400">
                        (Optional)
                      </span>
                    </label>
                    <span className="text-xs text-gray-400">
                      {projectDescription.length} chars
                    </span>
                  </div>
                  <textarea
                    id="project-description"
                    rows={3}
                    value={projectDescription}
                    onChange={(e) => setProjectDescription(e.target.value)}
                    placeholder="Describe the project goals, target villages, or key activities..."
                    className="w-full rounded-lg border border-gray-300 hover:border-gray-400 bg-white px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 shadow-sm resize-y transition-colors focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/25"
                  />
                </div>
              </div>

              {/* Project App Type */}
              <div className="space-y-3 pt-2 border-t border-gray-100">
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                    Project App Type <span className="text-red-500">*</span>
                  </h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {APP_TYPES.map(({ value, label, description, icon: Icon }) => {
                    const selected = projectAppType === value;
                    return (
                      <button
                        key={value}
                        type="button"
                        onClick={() => {
                          setProjectAppType(value);
                          clearFieldError("appType");
                        }}
                        className={`relative text-left rounded-xl p-3.5 border transition-all flex items-start gap-3 ${
                          selected
                            ? "border-emerald-600 bg-emerald-50/60 ring-2 ring-emerald-500/20"
                            : "border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50/60"
                        }`}
                      >
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                            selected
                              ? "bg-emerald-600 text-white"
                              : "bg-gray-100 text-gray-600"
                          }`}
                        >
                          <Icon size={18} />
                        </div>
                        <div className="min-w-0 flex-1 pr-5">
                          <p
                            className={`text-sm font-medium ${
                              selected ? "text-emerald-950" : "text-gray-900"
                            }`}
                          >
                            {label}
                          </p>
                          <p className="text-xs text-gray-500 mt-0.5">
                            {description}
                          </p>
                        </div>
                        {selected && (
                          <span className="absolute top-3 right-3 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-600 text-white">
                            <Check size={12} strokeWidth={2.5} />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
                {errors.appType && (
                  <p className="text-xs text-red-600">{errors.appType}</p>
                )}
              </div>

              {/* Organization */}
              <div className="space-y-4 pt-2 border-t border-gray-100">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                  Organization
                </h2>

                {isSuperAdmin ? (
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
                      value={organization}
                      onChange={(val) => {
                        setOrganization(val);
                        clearFieldError("organization");
                      }}
                      placeholder={
                        loadingOrgs
                          ? "Loading organizations..."
                          : "Search or select an organization..."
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
              </div>

              {/* Geographic Scope */}
              <div className="space-y-4 pt-2 border-t border-gray-100">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                  Geographic Scope
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <SelectField
                      label={
                        <>
                          State <span className="text-red-500">*</span>
                        </>
                      }
                      icon={Globe}
                      accent="emerald"
                      options={stateOptions}
                      value={stateId}
                      onChange={handleStateChange}
                      placeholder={
                        loadingStates ? "Loading states..." : "Select state..."
                      }
                      disabled={loadingStates}
                      emptyMessage="No active states"
                      clearable
                    />
                    {errors.state && (
                      <p className="mt-1.5 text-xs text-red-600">
                        {errors.state}
                      </p>
                    )}
                  </div>

                  <SelectField
                    label="District (Optional)"
                    icon={Map}
                    accent="emerald"
                    options={districtOptions}
                    value={districtId}
                    onChange={handleDistrictChange}
                    placeholder={
                      !stateId
                        ? "Select state first"
                        : loadingDistricts
                        ? "Loading districts..."
                        : "Select district..."
                    }
                    disabled={!stateId || loadingDistricts}
                    emptyMessage="No active districts"
                    clearable
                  />

                  <SelectField
                    label="Block (Optional)"
                    icon={MapPin}
                    accent="emerald"
                    options={blockOptions}
                    value={blockId}
                    onChange={setBlockId}
                    placeholder={
                      !districtId
                        ? "Select district first"
                        : loadingBlocks
                        ? "Loading blocks..."
                        : "Select block..."
                    }
                    disabled={!districtId || loadingBlocks}
                    emptyMessage="No active blocks"
                    clearable
                  />
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-end gap-2.5 px-6 sm:px-8 py-4 bg-gray-50 border-t border-gray-100 rounded-b-2xl">
              <button
                type="button"
                onClick={() => navigate(-1)}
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
                    Creating...
                  </>
                ) : (
                  "Create Project"
                )}
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
};

export default Project;
