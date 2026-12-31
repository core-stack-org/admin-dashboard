import React, { useEffect, useState, useRef } from "react";
import Select, { components } from "react-select";
import {
  Trash2,
  ChevronLeft,
  ChevronDown,
  Search,
  Calendar,
  User,
  Filter,
  Map as MapIcon,
  Grid,
  Home,
  Droplet,
  Waves,
  Mail,
  Send,
  FileText,
  Eye,
  Pencil,
  CheckCircle2,
  Download,
  Loader2,
} from "lucide-react";
import { Model } from "survey-core";
import { Survey } from "survey-react-ui";
import "survey-core/survey-core.min.css";
import Map from "ol/Map";
import View from "ol/View";
import TileLayer from "ol/layer/Tile";
import XYZ from "ol/source/XYZ";
import VectorLayer from "ol/layer/Vector";
import VectorSource from "ol/source/Vector";
import Feature from "ol/Feature";
import Point from "ol/geom/Point";
import { Style, Circle, Fill, Stroke, Icon } from "ol/style";
import Overlay from "ol/Overlay";
import "ol/ol.css";
import { toast } from "react-toastify";
import { getBlocks } from "./base_function";
import { DemandDashboard } from "./demandStatus";

import {
  BASEURL,
  CARD_DISPLAY_FIELDS,
  ICONS,
  FORM_CATEGORY_MAP,
  FORM_CATEGORY_ORDER,
  FORM_DISPLAY_NAMES,
  structureRules,
  getFormTemplate,
  shouldHideBeneficiaryName,
  stripSystemFields,
  LANGUAGE_MAP,
} from "./moderation/constants";
import { getDynamicMarkerIcon } from "./moderation/helper";

const getToken = () => sessionStorage.getItem("accessToken");

const getHeaders = () => ({
  "Content-Type": "application/json",
  Authorization: `Bearer ${getToken()}`,
});

const DPR_DUMP_SECTIONS = [
  { key: "B", label: "Section B (Village Brief)" },
  { key: "C", label: "Section C (Settlements, Crops & Livestock)" },
  { key: "D", label: "Section D (Wells & Waterbodies)" },
  { key: "E", label: "Section E (Maintenance)" },
  { key: "F", label: "Section F (NRM Works)" },
  { key: "G", label: "Section G (Livelihood & Agrohorticulture)" },
];
const ALL_DPR_DUMP_SECTION_KEYS = DPR_DUMP_SECTIONS.map((s) => s.key);

const selectStyles = {
  control: (base, state) => ({
    ...base,
    minHeight: "50px",
    borderRadius: "0.75rem",
    borderWidth: "1.5px",
    borderColor: state.isFocused ? "#047857" : "#d1d5db",
    boxShadow: state.isFocused ? "0 0 0 3px rgba(16,185,129,0.18)" : "none",
    "&:hover": {
      borderColor: "#047857",
    },
    fontWeight: 500,
  }),
  valueContainer: (base) => ({
    ...base,
    padding: "0 0.875rem",
  }),
  placeholder: (base) => ({
    ...base,
    color: "#6b7280",
    fontWeight: 400,
  }),
  singleValue: (base) => ({
    ...base,
    fontWeight: 500,
    color: "#111827",
  }),
  menu: (base) => ({
    ...base,
    borderRadius: "0.75rem",
    zIndex: 50,
  }),
  option: (base, state) => ({
    ...base,
    backgroundColor: state.isFocused
      ? "#ecfdf5"
      : state.isSelected
        ? "#047857"
        : "white",
    color: state.isSelected ? "white" : "#111827",
    fontWeight: 500,
  }),
  groupHeading: (base) => ({
    ...base,
    fontSize: "0.65rem",
    fontWeight: 800,
    letterSpacing: "0.1em",
    textTransform: "uppercase",
    color: "#047857",
    backgroundColor: "#ecfdf5",
    padding: "6px 12px",
    borderBottom: "1px solid #a7f3d0",
    marginBottom: "2px",
  }),
  group: (base) => ({
    ...base,
    paddingTop: 0,
    paddingBottom: 4,
  }),
};

const SelectionPage = ({
  isSuperAdmin,
  user,
  onLoadSubmissions,
  selectedOrg,
  setSelectedOrg,
  selectedProject,
  setSelectedProject,
  initialProject = "",
  initialPlan = "",
  initialForm = "",
}) => {
  const [projects, setProjects] = useState([]);
  const [projectsLoading, setProjectsLoading] = useState(false);
  const [plans, setPlans] = useState([]);
  const [plansLoading, setPlansLoading] = useState(false);
  const [forms, setForms] = useState([]);
  const [organizations, setOrganizations] = useState([]);
  const [selectedPlan, setSelectedPlan] = useState(initialPlan);
  const [selectedForm, setSelectedForm] = useState(initialForm);
  const [exportOpen, setExportOpen] = useState(false);
  const [selectedSections, setSelectedSections] = useState(
    ALL_DPR_DUMP_SECTION_KEYS
  );
  const [exportingCsv, setExportingCsv] = useState(false);
  const [exportError, setExportError] = useState("");
  const exportPopoverRef = useRef(null);
  const actualWorkPlansCache = useRef({});

  const effectiveOrgId = isSuperAdmin
    ? selectedOrg
    : user?.organization || user?.organization_id || projects[0]?.organization || "";

  const effectiveOrgName = isSuperAdmin
    ? organizations.find((o) => String(o.id) === String(selectedOrg))?.name || ""
    : user?.organization_name || projects[0]?.organization_name || "Your Organization";

  useEffect(() => {
    if (!exportOpen) return;
    const handleClickOutside = (event) => {
      if (
        exportPopoverRef.current &&
        !exportPopoverRef.current.contains(event.target)
      ) {
        setExportOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setExportOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [exportOpen]);

  const toggleDumpSection = (section) => {
    setExportError("");
    setSelectedSections((prev) => {
      if (prev.includes(section)) {
        return prev.filter((s) => s !== section);
      }
      return ALL_DPR_DUMP_SECTION_KEYS.filter(
        (s) => s === section || prev.includes(s)
      );
    });
  };

  const toggleAllDumpSections = () => {
    setExportError("");
    setSelectedSections((prev) =>
      prev.length === ALL_DPR_DUMP_SECTION_KEYS.length
        ? []
        : [...ALL_DPR_DUMP_SECTION_KEYS]
    );
  };

  const handleExportDprDump = async () => {
    if (!effectiveOrgId) {
      setExportError("Please select an organization first.");
      return;
    }
    if (selectedSections.length === 0) {
      setExportError("Please select at least one section (B–G).");
      return;
    }

    setExportingCsv(true);
    setExportError("");

    try {
      const token = getToken();
      const normalizedBaseUrl = BASEURL.endsWith("/") ? BASEURL : `${BASEURL}/`;
      const params = new URLSearchParams({
        organization_id: effectiveOrgId,
        sections: selectedSections.join(""),
      });
      const url = `${normalizedBaseUrl}api/v1/dpr_data/export_plans_csv/?${params.toString()}`;

      const response = await fetch(url, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        let errorMessage = "";
        const contentType = response.headers.get("content-type") || "";
        if (contentType.includes("application/json")) {
          try {
            const errData = await response.json();
            errorMessage =
              errData.detail || errData.error || errData.message || "";
          } catch {
            // Non-JSON error body
          }
        }

        if (!errorMessage) {
          if (response.status === 400) {
            errorMessage = "Invalid organization or sections selected.";
          } else if (response.status === 403) {
            errorMessage = "You do not have access to export this organization.";
          } else if (response.status === 404) {
            errorMessage = contentType.includes("text/html")
              ? "Export endpoint not found on the server (404)."
              : "Organization not found.";
          } else {
            errorMessage = `Export failed (${response.status}).`;
          }
        }
        throw new Error(errorMessage);
      }

      const blob = await response.blob();
      const orgSlug = (effectiveOrgName || "organization")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
      const today = new Date().toISOString().slice(0, 10);
      let filename = `plans-${orgSlug || "org"}-${today}.csv`;

      const disposition = response.headers.get("Content-Disposition");
      if (disposition) {
        const match = disposition.match(/filename\*?=(?:UTF-8''|")?([^";\n]+)/i);
        if (match && match[1]) {
          filename = decodeURIComponent(match[1].replace(/"/g, "").trim());
        }
      }

      const objectUrl = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(objectUrl);

      toast.success("DPR dump exported successfully.");
      setExportOpen(false);
    } catch (err) {
      console.error("Export DPR Dump Error:", err);
      const msg = err.message || "Failed to export DPR dump.";
      setExportError(msg);
      toast.error(msg);
    } finally {
      setExportingCsv(false);
    }
  };

  useEffect(() => {
  if (!selectedForm && forms.length > 0) {
    setSelectedForm(forms[0].name);
  }
}, [forms, selectedForm]);
  const [blocksMap, setBlocksMap] = useState({});
  const [formCounts, setFormCounts] = useState({});
  const [formCountsLoading, setFormCountsLoading] = useState(false);
  const [filterReviewed, setFilterReviewed] = useState(false);
  const [filterApproved, setFilterApproved] = useState(false);
  const [activeTab, setActiveTab] = useState("moderation");
  const [planStatusFilters, setPlanStatusFilters] = useState([]);
    const [planSubmissionCounts, setPlanSubmissionCounts] = useState({});
  const [planSubmissionCountsLoading, setPlanSubmissionCountsLoading] = useState(false);

  // Auto-clear selectedPlan if it no longer matches the filters
  useEffect(() => {
    if (!selectedPlan) return;
    const currentPlan = plans.find((p) => (p.id || p.plan_id) === Number(selectedPlan));
    if (currentPlan) {
      if (filterReviewed && !currentPlan.is_dpr_reviewed) {
        setSelectedPlan("");
      } else if (filterApproved && !currentPlan.is_dpr_approved) {
        setSelectedPlan("");
      }
    }
  }, [filterReviewed, filterApproved, plans, selectedPlan]);

  const togglePlanStatusFilter = (status) => {
  setPlanStatusFilters((prev) =>
    prev.includes(status)
      ? prev.filter((item) => item !== status)
      : [...prev, status]
  );
};

  const CustomMenuList = (props) => {
    return (
      <div className="flex flex-col">
        {/* Filters Header inside Menu List */}
        <div 
          className="flex items-center gap-2 p-2 border-b border-slate-100 bg-slate-50 sticky top-0 z-10"
          onClick={(e) => {
            e.stopPropagation();
          }}
        >
          <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider mr-1 px-1">
            Filter:
          </span>
          <button
  type="button"
  onClick={(e) => {
    e.preventDefault();
    e.stopPropagation();
    togglePlanStatusFilter("pending");
  }}
  className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-all border ${
    planStatusFilters.includes("pending")
      ? "bg-emerald-700 border-emerald-700 text-white shadow-sm"
      : "bg-white border-gray-200 text-gray-600 hover:bg-emerald-50 hover:text-emerald-800"
  }`}
>
  Pending Moderation
</button>

<button
  type="button"
  onClick={(e) => {
    e.preventDefault();
    e.stopPropagation();
    togglePlanStatusFilter("moderated");
  }}
  className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-all border ${
    planStatusFilters.includes("moderated")
      ? "bg-emerald-700 border-emerald-700 text-white shadow-sm"
      : "bg-white border-gray-200 text-gray-600 hover:bg-emerald-50 hover:text-emerald-800"
  }`}
>
  Moderated
</button>

<button
  type="button"
  onClick={(e) => {
    e.preventDefault();
    e.stopPropagation();
    togglePlanStatusFilter("approved");
  }}
  className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-all border ${
    planStatusFilters.includes("approved")
      ? "bg-emerald-700 border-emerald-700 text-white shadow-sm"
      : "bg-white border-gray-200 text-gray-600 hover:bg-emerald-50 hover:text-emerald-800"
  }`}
>
  Approved by GP
</button>
        </div>
        <components.MenuList {...props} />
      </div>
    );
  };
  useEffect(() => {
    if (!isSuperAdmin) return;

    fetch(`${BASEURL}api/v1/organizations/`, { headers: getHeaders() })
      .then((res) => res.json())
      .then((data) => {
        const list = data.data || data.results || data;
        setOrganizations(Array.isArray(list) ? list : []);
      })
      .catch((err) => console.error("Org fetch error", err));
  }, [isSuperAdmin]);

  useEffect(() => {
    if (!selectedPlan || forms.length === 0) {
      setFormCounts({});
      return;
    }

    let isMounted = true;
    setFormCountsLoading(true);

    const fetchCounts = async () => {
      const counts = {};

      await Promise.all(
        forms.map(async (form) => {
          try {
            const res = await fetch(
              `${BASEURL}api/v1/submissions/${form.name}/${selectedPlan}/?page=1`,
              {
                headers: getHeaders(),
              },
            );
            if (res.ok) {
              const data = await res.json();
              counts[form.name] = data.total_objects || 0;
            } else {
              counts[form.name] = 0;
            }
          } catch (e) {
            counts[form.name] = 0;
          }
        }),
      );

      if (isMounted) {
        setFormCounts(counts);
        setFormCountsLoading(false);
      }
    };

    fetchCounts();

    return () => {
      isMounted = false;
    };
  }, [selectedPlan, forms]);

  // Non-superadmin: fetch all projects once on mount
  useEffect(() => {
    if (isSuperAdmin) return;
    setProjectsLoading(true);
    fetch(`${BASEURL}api/v1/projects`, { headers: getHeaders() })
      .then((res) => res.json())
      .then((data) => {
        const list = data.data || data.projects || data;
        setProjects(Array.isArray(list) ? list : []);
      })
      .catch((err) => console.log(err))
      .finally(() => setProjectsLoading(false));
  }, [isSuperAdmin]);

  // Superadmin: fetch projects filtered by org whenever selectedOrg changes
  useEffect(() => {
    if (!isSuperAdmin) return;
    if (!selectedOrg) {
      setProjects([]);
      return;
    }

    // Guard against out-of-order responses: a slower, earlier request must
    // never overwrite the projects for the currently selected org.
    const controller = new AbortController();
    const requestedOrg = selectedOrg;

    // Clear stale projects so the previous org's list never shows while the
    // filtered request is in flight.
    setProjects([]);
    setProjectsLoading(true);

    fetch(`${BASEURL}api/v1/projects?organization=${requestedOrg}`, {
      headers: getHeaders(),
      signal: controller.signal,
    })
      .then((res) => res.json())
      .then((data) => {
        const list = data.data || data.projects || data;
        const all = Array.isArray(list) ? list : [];

        // Never trust the backend to scope results — filter client-side so
        // we only ever show projects belonging to the selected org. We exclude
        // anything we cannot positively confirm, so an unfiltered backend
        // response can never leak other orgs' projects into the dropdown.
        const norm = (v) =>
          String(v ?? "")
            .trim()
            .toLowerCase();
        const orgName = organizations.find(
          (o) => String(o.id) === String(requestedOrg),
        )?.name;

        const scoped = all.filter((p) => {
          const projectOrgId =
            p.organization ?? p.organization_id ?? p.org ?? p.org_id;
          if (projectOrgId != null && String(projectOrgId) !== "") {
            return String(projectOrgId) === String(requestedOrg);
          }
          if (orgName) {
            return (
              norm(p.organization_name ?? p.organization?.name) ===
              norm(orgName)
            );
          }
          return false;
        });

        setProjects(scoped);
      })
      .catch((err) => {
        if (err.name !== "AbortError") console.log(err);
      })
      .finally(() => {
        // Ignore the stale request's completion so loading state reflects
        // only the latest org selection.
        if (!controller.signal.aborted) setProjectsLoading(false);
      });

    return () => controller.abort();
  }, [isSuperAdmin, selectedOrg, organizations]);

  useEffect(() => {
    fetch(`${BASEURL}api/v1/forms`, { headers: getHeaders() })
      .then((res) => res.json())
      .then((data) => {
        const list = data.forms || data.data || data;
        setForms(Array.isArray(list) ? list : []);
      })
      .catch((err) => console.log("Forms Fetch Error", err));
  }, []);

 useEffect(() => {
  if (!initialProject) return;

  const fetchPlans = async () => {
    setPlansLoading(true);

    try {
      const res = await fetch(
        `${BASEURL}api/v1/projects/${initialProject}/watershed/plans/`,
        {
          headers: getHeaders(),
        }
      );

      const data = await res.json();

      const rawPlans = data?.data || data?.plans || data;

      const formattedPlans = formatPlansForDropdown(
      Array.isArray(rawPlans) ? rawPlans : []
    );

    setPlans(formattedPlans);
    } catch (err) {
      console.error("Plan Fetch Error", err);
      setPlans([]);
    } finally {
      setPlansLoading(false);
    }
  };

  fetchPlans();
}, [initialProject]);

  useEffect(() => {
    if (!initialPlan || plans.length === 0) return;

    const exists = plans.some((p) => p.plan_id === Number(initialPlan));

    if (exists) {
      setSelectedPlan(initialPlan);
    }
  }, [plans, initialPlan]);

  useEffect(() => {
    if (!plans || plans.length === 0) return;

    const uniqueDistricts = [
      ...new Set(plans.map((p) => p.district_soi).filter(Boolean)),
    ];

    const fetchAllBlocks = async () => {
      for (const districtCode of uniqueDistricts) {
        try {
          const blocks = await getBlocks(districtCode);
          const blockObj = {};
          blocks.forEach((block) => {
            blockObj[block.id] = block.block_name;
          });
          setBlocksMap((prev) => ({
            ...prev,
            ...blockObj,
          }));
        } catch (err) {
          console.error(
            `Failed to fetch blocks for district ${districtCode}`,
            err,
          );
        }
      }
    };

    fetchAllBlocks();
  }, [plans]);


  const formatPlansForDropdown = (rawPlans = []) =>
    rawPlans.map((p) => ({
      plan_id: p.id || p.plan_id,
      plan: p.plan,
      facilitator_name: p.facilitator_name || "",
      year: p.updated_at ? new Date(p.updated_at).getFullYear() : "",
      village: p.village || p.village_name || "",
      updated_at: p.updated_at || "",
      tehsil_soi: p.tehsil_soi,
      district_soi: p.district_soi,
      is_completed: p.is_completed ?? false,
      is_dpr_reviewed: Boolean(p.is_dpr_reviewed),
      is_dpr_approved: Boolean(p.is_dpr_approved),
      // is_dpr_reviewed: p.is_dpr_reviewed ?? false,
      // is_dpr_approved: p.is_dpr_approved ?? false,
    }));

    const filterPlansWithActualWork = async (plans) => {
  if (!plans.length) return [];
      const projectKey = selectedProject || initialProject;

if (actualWorkPlansCache.current[projectKey]) {
  return plans.filter((plan) =>
    actualWorkPlansCache.current[projectKey].includes(plan.plan_id)
  );
}
  const workedPlans = await Promise.all(
    plans.map(async (plan) => {
      try {
        const res = await fetch(
          `${BASEURL}api/v1/dpr_data/${plan.plan_id}/summary/`,
          {
            headers: getHeaders(),
          }
        );

        if (!res.ok) {
          return null;
        }

        const data = await res.json();
        const sections = data?.sections || {};

        const hasWork = Object.values(sections).some((value) => {
          if (typeof value === "number") {
            return value > 0;
          }

          if (value && typeof value === "object") {
            return Object.values(value).some(
              (count) => typeof count === "number" && count > 0
            );
          }

          return false;
        });

        return hasWork ? plan : null;
      } catch (error) {
        console.error(
          `Failed to fetch summary for plan ${plan.plan_id}:`,
          error
        );
        return null;
      }
    })
  );

const filteredPlans = workedPlans.filter(Boolean);

actualWorkPlansCache.current[projectKey] = filteredPlans.map(
  (plan) => plan.plan_id
);

return filteredPlans;};

const getPlanModerationStatus = (plan) => {
  // Highest priority
  if (plan.is_dpr_approved) {
    return "approved";
  }

  // Reviewed but not approved
  if (plan.is_dpr_reviewed) {
    return "moderated";
  }

  // Neither reviewed nor approved
  return "pending";
};

const handleProjectChange = async (e) => {
  const id = e.target.value;

  setSelectedProject(id);
  setSelectedPlan("");
  setPlans([]);

  if (!id) return;

  setPlansLoading(true);

  try {
    const res = await fetch(
      `${BASEURL}api/v1/projects/${id}/watershed/plans/`,
      {
        headers: getHeaders(),
      }
    );

    const data = await res.json();

    const rawPlans = data?.data || data?.plans || data;

  const formattedPlans = formatPlansForDropdown(
  Array.isArray(rawPlans) ? rawPlans : []
);

const workedPlans = await filterPlansWithActualWork(formattedPlans);

setPlans(workedPlans);
  } catch (err) {
    console.error("Plan Fetch Error", err);
    setPlans([]);
  } finally {
    setPlansLoading(false);
  }
};

  const groupFormsByCategory = (forms) => {
    const groups = {};
    forms.forEach((form) => {
      const category = FORM_CATEGORY_MAP[form.name] || "Other";
      if (!groups[category]) groups[category] = [];
      const displayName = FORM_DISPLAY_NAMES[form.name] || form.name;
      groups[category].push({ value: form.name, label: displayName, form });
    });

    return FORM_CATEGORY_ORDER.filter((cat) => groups[cat])
      .map((cat) => ({ label: cat, options: groups[cat] }))
      .concat(
        groups["Other"] ? [{ label: "Other", options: groups["Other"] }] : [],
      );
  };

  const handleLoadSubmissions = () => {
    if (!selectedForm || !selectedPlan) return;

    const planName =
      plans.find((p) => p.plan_id === Number(selectedPlan))?.plan ||
      "Unknown Plan";

    onLoadSubmissions(selectedProject, selectedPlan, selectedForm, planName);
  };

  const getPlanCategory = (plan) => {
    if (plan.is_completed) return "Completed";
    return "In Progress";
  };

  const PLAN_CATEGORY_ORDER = ["Completed", "In Progress"];

  const groupPlansForDropdown = (plans) => {
    const groups = {};

    const filteredPlans = plans.filter((plan) => {
      // No filter selected → show all worked plans
      if (planStatusFilters.length === 0) {
        return true;
      }

      const status = getPlanModerationStatus(plan);

      return planStatusFilters.includes(status);
    });

    filteredPlans.forEach((plan) => {
      const category = getPlanCategory(plan);
      if (!groups[category]) groups[category] = [];
      groups[category].push({ value: plan.plan_id, label: plan.plan, plan });
    });

    return PLAN_CATEGORY_ORDER.filter((cat) => groups[cat]).map((cat) => ({
      label: cat,
      options: groups[cat],
    }));
  };

  return (
    <div className="min-h-screen bg-[#f8faf9] pt-24 pb-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto space-y-6">
        <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0d352c] via-[#144a3d] to-[#0a2620] px-7 py-6 text-white shadow-sm">
          <div className="pointer-events-none absolute -top-20 -right-16 h-56 w-56 rounded-full bg-emerald-400/15 blur-3xl" />
          <div className="relative z-10">
            <p className="text-xs font-medium uppercase tracking-wider text-emerald-200/80 mb-1.5">
              Moderation Dashboard
            </p>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
              Moderate Plans &amp; DPRs
            </h1>
            <p className="text-sm text-emerald-100/80 mt-1">
              Select {isSuperAdmin ? "an organization, project, and plan" : "a project and plan"} to review submissions or export organization DPR dumps
            </p>
          </div>
        </section>

        <div className="bg-white shadow-sm rounded-2xl p-6 sm:p-8 border border-gray-200/80">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-5 mb-6 border-b border-gray-100">
            <div>
              <h2 className="text-base font-semibold text-gray-900">
                Moderation Scope
              </h2>
              <p className="text-xs text-gray-500 mt-0.5">
                Choose a plan to moderate or export the full organization DPR CSV dump
              </p>
            </div>

            <div className="relative" ref={exportPopoverRef}>
              <button
                type="button"
                disabled={isSuperAdmin && !effectiveOrgId}
                title={
                  isSuperAdmin && !effectiveOrgId
                    ? "Select an organization first"
                    : "Export plan data for all projects as CSV"
                }
                onClick={() => {
                  setExportError("");
                  setExportOpen((prev) => !prev);
                }}
                className="inline-flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50/80 px-3.5 py-2 text-sm font-medium text-emerald-800 hover:bg-emerald-100 hover:border-emerald-300 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Download size={15} />
                <span>Export plan data (all projects)</span>
                <ChevronDown
                  size={15}
                  className={`transition-transform ${exportOpen ? "rotate-180" : ""}`}
                />
              </button>

              {exportOpen && (
                <div className="absolute right-0 mt-2 w-[340px] rounded-2xl bg-white border border-gray-200 shadow-xl p-4 z-50 space-y-3">
                  <div className="pb-2.5 border-b border-gray-100">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                      Export Plan Data · All Projects (CSV)
                    </p>
                    <p className="text-sm font-semibold text-gray-900 mt-0.5 truncate">
                      Org: {effectiveOrgName || "—"}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs font-semibold text-gray-700 mb-2">
                      Sections to include
                    </p>
                    <label className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-sm font-medium text-gray-800 bg-emerald-50/70 hover:bg-emerald-50 cursor-pointer mb-1.5">
                      <input
                        type="checkbox"
                        checked={
                          selectedSections.length ===
                          ALL_DPR_DUMP_SECTION_KEYS.length
                        }
                        onChange={toggleAllDumpSections}
                        className="h-4 w-4 rounded accent-emerald-700 shrink-0"
                      />
                      <span>Select All (B – G)</span>
                    </label>

                    <div className="space-y-1">
                      {DPR_DUMP_SECTIONS.map((sec) => {
                        const checked = selectedSections.includes(sec.key);
                        return (
                          <label
                            key={sec.key}
                            className={`flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg text-sm cursor-pointer transition-colors ${
                              checked
                                ? "bg-emerald-50/60 text-emerald-900 font-medium"
                                : "text-gray-600 hover:bg-gray-50"
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleDumpSection(sec.key)}
                              className="h-4 w-4 rounded accent-emerald-700 shrink-0"
                            />
                            <span className="leading-snug">{sec.label}</span>
                          </label>
                        );
                      })}
                    </div>

                    <p className="text-[11px] text-gray-400 mt-2">
                      Section A (Team Details) is not included.
                    </p>
                  </div>

                  {exportError && (
                    <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
                      {exportError}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={handleExportDprDump}
                    disabled={
                      exportingCsv ||
                      !effectiveOrgId ||
                      selectedSections.length === 0
                    }
                    className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:bg-emerald-300 disabled:cursor-not-allowed transition-colors shadow-sm"
                  >
                    {exportingCsv ? (
                      <>
                        <Loader2 size={15} className="animate-spin" />
                        <span>Exporting CSV...</span>
                      </>
                    ) : (
                      <>
                        <Download size={15} />
                        <span>Download CSV</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          </div>

          {isSuperAdmin && (
            <div className="mb-6">
              <label className="block text-xs font-semibold text-gray-600 mb-2 uppercase tracking-wider">
                Select Organization
              </label>
              <Select
                styles={selectStyles}
                placeholder="-- Choose Organization --"
                options={organizations.map((org) => ({
                  value: org.id,
                  label: org.name,
                  org,
                }))}
                value={
                  selectedOrg
                    ? organizations
                        .map((org) => ({ value: org.id, label: org.name, org }))
                        .find((o) => o.value === selectedOrg)
                    : null
                }
                onChange={(opt) => {
                  setSelectedOrg(opt?.value || "");
                  setSelectedProject("");
                  setSelectedPlan("");
                  setSelectedForm("");
                  setPlans([]);
                }}
                formatOptionLabel={({ org, label }, { context }) => {
                  if (context === "value") {
                    return (
                      <span className="font-semibold text-slate-800">
                        {label}
                      </span>
                    );
                  }

                  return (
                    <div className="py-0.5">
                      <div className="font-semibold text-slate-800 text-sm leading-snug">
                        {org.name}
                      </div>

                      <div className="flex flex-wrap gap-x-3 gap-y-0.5 mt-1">
                        <span className="flex items-center gap-1 text-xs text-slate-500">
                          Total Plans: {org.total_plan ?? 0}
                        </span>

                        <span className="flex items-center gap-1 text-xs text-slate-500">
                          Completed: {org.completed_plan ?? 0}
                        </span>
                      </div>
                    </div>
                  );
                }}
                isClearable
              />
            </div>
          )}

          <div className="mb-6">
            <label className="block text-xs font-semibold text-gray-600 mb-2 uppercase tracking-wider">
              Select Project
            </label>
            <Select
              styles={selectStyles}
              placeholder="-- Choose Project --"
              isLoading={projectsLoading}
              loadingMessage={() => "Loading projects…"}
              noOptionsMessage={() =>
                isSuperAdmin && !selectedOrg
                  ? "Select an organization first"
                  : "No projects found"
              }
              options={projects.map((p) => ({
                value: p.id || p.project_id,
                label: p.project_name || p.name,
                p,
              }))}
              value={
                selectedProject
                  ? projects
                      .map((p) => ({
                        value: p.id || p.project_id,
                        label: p.project_name || p.name,
                        p,
                      }))
                      .find((p) => p.value === selectedProject)
                  : null
              }
              onChange={(opt) =>
                handleProjectChange({ target: { value: opt?.value || "" } })
              }
              formatOptionLabel={({ p, label }, { context }) => {
                if (context === "value") {
                  return (
                    <span className="font-semibold text-slate-800">
                      {label}
                    </span>
                  );
                }

                return (
                  <div className="py-0.5">
                    <div className="font-semibold text-slate-800 text-sm leading-snug">
                      {p.name}
                    </div>

                    <div className="flex flex-wrap gap-x-3 gap-y-0.5 mt-1">
                      <span className="flex items-center gap-1 text-xs text-slate-500">
                        Total Plans: {p.total_plan ?? 0}
                      </span>

                      <span className="flex items-center gap-1 text-xs text-slate-500">
                        Completed: {p.completed_plan ?? 0}
                      </span>
                    </div>
                  </div>
                );
              }}
              isClearable
            />
          </div>

          <div className="mb-7">
            <label className="block text-xs font-semibold text-gray-600 mb-2 uppercase tracking-wider">
              Select Plan
            </label>
            <Select
              styles={{
                ...selectStyles,
                option: (base, state) => ({
                  ...base,
                  backgroundColor: state.isFocused
                    ? "#ecfdf5"
                    : state.isSelected
                      ? "#047857"
                      : "white",
                  color: state.isSelected ? "white" : "#111827",
                  padding: "10px 12px",
                }),
              }}
              placeholder="-- Choose Plan --"
              isLoading={plansLoading}
              loadingMessage={() => "Loading plans…"}
              noOptionsMessage={() =>
                selectedProject ? "No plans found" : "Select a project first"
              }
              options={groupPlansForDropdown(plans)}
              value={
                selectedPlan
                  ? plans
                      .map((plan) => ({
                        value: plan.plan_id,
                        label: plan.plan,
                        plan,
                      }))
                      .find((p) => p.value === Number(selectedPlan))
                  : null
              }
              onChange={(opt) => setSelectedPlan(opt?.value || "")}
              components={{ MenuList: CustomMenuList }}
              formatOptionLabel={({ plan, label }, { context }) => {
                if (context === "value") {
                  return (
                    <span className="font-semibold text-slate-800">
                      {label}
                    </span>
                  );
                }
                const date = plan.updated_at
                  ? new Date(plan.updated_at).toLocaleDateString("en-IN", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                    })
                  : null;
                return (
                  <div className="py-0.5">
                    <div className="flex items-center justify-between gap-3">
                      <div className="font-semibold text-slate-800 text-sm leading-snug">
                        {plan.plan}
                      </div>
                      {/* <div className="flex gap-1.5 shrink-0">
                        {plan.is_dpr_reviewed && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-bold uppercase tracking-wider">
                            Reviewed
                          </span>
                        )}
                        {plan.is_dpr_approved && (
                          <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold uppercase tracking-wider">
                            Approvedaa
                          </span>
                        )}
                      </div> */}
                    </div>
                 
                    <div className="flex flex-wrap gap-x-3 gap-y-0.5 mt-1">
                      {plan.facilitator_name && (
                        <span className="flex items-center gap-1 text-xs text-slate-500">
                          <svg
                            className="w-3 h-3 shrink-0"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth={2}
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                            />
                          </svg>
                          {plan.facilitator_name}
                        </span>
                      )}
                      {plan.village && (
                        <span className="flex items-center gap-1 text-xs text-slate-500">
                          <svg
                            className="w-3 h-3 shrink-0"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth={2}
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                            />
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                            />
                          </svg>
                          {plan.village}
                        </span>
                      )}
                      {date && (
                        <span className="flex items-center gap-1 text-xs text-slate-500">
                          <svg
                            className="w-3 h-3 shrink-0"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth={2}
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                            />
                          </svg>
                          {date}
                        </span>
                      )}
                      {plan.tehsil_soi && (
                        <span className="flex items-center gap-1 text-xs text-slate-500">
                          <svg
                            className="w-3 h-3 shrink-0"
                            fill="none"
                            viewBox="0 0 24 24"
                            stroke="currentColor"
                            strokeWidth={2}
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7"
                            />
                          </svg>
                          {blocksMap[plan.tehsil_soi] ||
                            `Tehsil (${plan.tehsil_soi})`}
                        </span>
                      )}
                    </div>
                  </div>
                );
              }}
              isClearable
            />
          </div>

          {/* <div className="mb-8">
            <label className="block text-sm font-bold text-slate-700 mb-3 uppercase tracking-wide">
              Select Form
            </label>
            <Select
              styles={selectStyles}
              placeholder="-- Choose Form --"
              options={groupFormsByCategory(forms)}
              value={
                selectedForm
                  ? forms
                      .map((form) => ({
                        value: form.name,
                        label: FORM_DISPLAY_NAMES[form.name] || form.name,
                        form,
                      }))
                      .find((f) => f.value === selectedForm)
                  : null
              }
              onChange={(opt) => setSelectedForm(opt?.value || "")}
              formatOptionLabel={({ form, label }, { context }) => {
                if (context === "value") {
                  return (
                    <span className="font-semibold text-slate-800">
                      {label}
                    </span>
                  );
                }

                return (
                  <div className="py-0.5">
                    <div className="font-semibold text-slate-800 text-sm leading-snug">
                      {label}
                    </div>

                    {form && (
                      <div className="flex flex-wrap gap-x-3 gap-y-0.5 mt-1">
                        <span className="flex items-center gap-1 text-xs text-slate-500">
                          Total Submissions:{" "}
                          {formCountsLoading
                            ? "Loading..."
                            : (formCounts[form.name] ?? 0)}
                        </span>
                      </div>
                    )}
                  </div>
                );
              }}
              isClearable
            />
          </div> */}
          <button
            onClick={handleLoadSubmissions}
            disabled={!selectedPlan || !selectedForm}
            className="w-full bg-emerald-700 hover:bg-emerald-800 text-white py-3.5 rounded-xl font-semibold text-base disabled:bg-emerald-300 disabled:cursor-not-allowed transition-colors shadow-sm"
          >
            Submit
          </button>
        </div>
      </div>
    </div>
  );
};

// Page 2: Form View with SurveyJS
const FormViewPage = ({
  isSuperAdmin,
  user,
  selectedForm,
  selectedPlan,
  selectedPlanName,
  selectedProject,
  onFormChange,
  onBack,
}) => {
  const [forms, setForms] = useState([]);
  const [formCounts, setFormCounts] = useState({});
  const [formCountsLoading, setFormCountsLoading] = useState(false);
  const [submissions, setSubmissions] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchTerm, setSearchTerm] = useState("");
  const [moderationFilter, setModerationFilter] = useState("all");
  const [viewMode, setViewMode] = useState("card");
  const [selectedSubmission, setSelectedSubmission] = useState(null);
  const [surveyModel, setSurveyModel] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [dprExpanded, setDprExpanded] = useState(false);
  const [dprEmail, setDprEmail] = useState("");
  const [dprLanguage, setDprLanguage] = useState("en");
  const [dprLoading, setDprLoading] = useState(false);
  const [dprNotification, setDprNotification] = useState(null);
  const [planDetails, setPlanDetails] = useState(null);
  const [planDetailsLoading, setPlanDetailsLoading] = useState(false);
  const [planReviewLoading, setPlanReviewLoading] = useState(false);
  const [planReviewNotification, setPlanReviewNotification] = useState(null);
  const [dprWorkflowStatus, setDprWorkflowStatus] = useState(null);
  const [dprWorkflowStatusLoading, setDprWorkflowStatusLoading] =
    useState(false);
  const [dprWorkflowMissing, setDprWorkflowMissing] = useState(false);
  const [dprWorkflowLoading, setDprWorkflowLoading] = useState("");
  const [dprWorkflowNotification, setDprWorkflowNotification] = useState(null);
  const mapElement = useRef(null);
  const mapRef = useRef(null);
  const vectorLayerRef = useRef(null);
  const popupRef = useRef(null);
  const overlayRef = useRef(null);
  const [validationResults, setValidationResults] = useState({});
  const [validationLoading, setValidationLoading] = useState({});
  const [saveStatus, setSaveStatus] = useState("idle");
  const [saveError, setSaveError] = useState("");
  const [deleteStatus, setDeleteStatus] = useState("idle");
  const [deleteError, setDeleteError] = useState("");
  const [submissionToDelete, setSubmissionToDelete] = useState(null);
  const [formTemplateLoading, setFormTemplateLoading] = useState(false);
  const dprStatus = dprWorkflowStatus?.status;
  const isDprSubmitted = dprStatus === "SUBMITTED" || dprStatus === "APPROVED";
  const isDprApproved = dprStatus === "APPROVED";
  const isDprRejected = dprStatus === "REJECTED";
  const nextDprSubmittedStatus = isDprSubmitted ? "REJECTED" : "SUBMITTED";
  const nextDprApprovedStatus = isDprApproved ? "SUBMITTED" : "APPROVED";
  const nextDprRejectedStatus = isDprRejected ? "SUBMITTED" : "REJECTED";
  const [selectedStatusSection, setSelectedStatusSection] = useState(null);
  const [demandStatusCounts, setDemandStatusCounts] = useState({
  pending: 0,
  submitted: 0,
  approved: 0,
});

const hasApprovedDemand = demandStatusCounts.approved > 0;
const [demandStatusLoading, setDemandStatusLoading] = useState(false);

const groups = Array.isArray(user?.groups) ? user.groups : [];

const isAdmin = groups.some(
  (g) => g.name?.toLowerCase() === "administrator"
);

const isModerator = groups.some(
  (g) => g.name?.toLowerCase() === "moderator"
);

// Check the actual role/group names used by your application.
const isProjectManager =
  groups.some(
    (g) => g.name?.toLowerCase() === "project manager"
  ) ||
  user?.role?.toLowerCase() === "project manager";

const canEditGPS =
  Boolean(isSuperAdmin) || isAdmin || isProjectManager;

const showActions = isAdmin || isModerator || isSuperAdmin;

// Fetch demand status counts for the selected plan
useEffect(() => {
  // Demand counts should only be shown after DPR is submitted
  if (!selectedPlan || !isDprSubmitted) {
    setDemandStatusCounts({
      pending: 0,
      submitted: 0,
      approved: 0,
    });
    return;
  }

  let isMounted = true;

  const fetchDemandStatusCounts = async () => {
    setDemandStatusLoading(true);

    try {
      const res = await fetch(
          // `https://uat.core-stack.org:444/api/v1/dpr_data/status-tracking-by-plan/?plan_id=${selectedPlan}`,
        `${BASEURL}api/v1/dpr_data/status-tracking-by-plan/?plan_id=${selectedPlan}`,
        {
          headers: getHeaders(),
        }
      );

      if (!res.ok) {
        throw new Error("Failed to fetch demand status counts.");
      }

      const data = await res.json();
      console.log("Demand status counts data:", data);

      // API returns:
      // results: [
      //   {
      //     plan_id: ...,
      //     totals: {
      //       PENDING: { demands: 4 },
      //       SUBMITTED: { demands: 10 },
      //       APPROVED: { demands: 2 }
      //     }
      //   }
      // ]

      const planData =
        data?.results?.[0] ||
        data?.data?.[0] ||
        data;

      const totals = planData?.totals || {};

      if (isMounted) {
        const pending = totals?.PENDING?.demands ?? 0;
        const submitted = totals?.SUBMITTED?.demands ?? 0;
        const approved = totals?.APPROVED?.demands ?? 0;

        setDemandStatusCounts({
          pending: pending + submitted + approved,
          submitted,
          approved,
        });

        if (approved > 0) {
          setDprWorkflowStatus((prev) => ({
            ...prev,
            status: "APPROVED",
          }));
        }
      }
    } catch (error) {
      console.error("Demand status fetch error:", error);

      if (isMounted) {
        setDemandStatusCounts({
          pending: 0,
          submitted: 0,
          approved: 0,
        });
      }
    } finally {
      if (isMounted) {
        setDemandStatusLoading(false);
      }
    }
  };

  fetchDemandStatusCounts();

  return () => {
    isMounted = false;
  };
}, [selectedPlan, isDprSubmitted]);

  const handleStatusSectionClick = (section) => {
    setSelectedStatusSection(section);
  };

  const handleStatusSectionDoubleClick = (section) => {
    if (selectedStatusSection === section) {
      setSelectedStatusSection(null);
    }
  };

  const renderDprStatusCard = ({
    title,
    description,
    isActive,
    loadingKey,
    nextStatus,
    ariaLabel,
    children,
  }) => {
    const disabled = dprWorkflowMissing || dprWorkflowLoading === loadingKey;

    return (
      <div
        className={`min-h-[220px] rounded-2xl border p-4 transition-all ${
          isActive
            ? "border-purple-300 bg-gradient-to-b from-white to-purple-100 shadow-sm ring-1 ring-purple-200"
            : "border-slate-200 bg-gradient-to-b from-white to-slate-50 shadow-sm hover:border-purple-300 hover:to-purple-100"
        }`}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="mb-3 flex items-center gap-2">
              <span
                className={`h-2.5 w-2.5 rounded-full ${
                  isActive ? "bg-purple-600" : "bg-slate-300"
                }`}
              />
            </div>
            <p
              className={`text-base font-bold ${
                isActive ? "text-purple-950" : "text-slate-700"
              }`}
            >
              {title}
            </p>
            {description && (
              <p
                className={`mt-1 text-sm leading-5 ${
                  isActive ? "text-slate-600" : "text-slate-500"
                }`}
              >
                {description}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() =>
              handleDprWorkflowUpdate("status", nextStatus, loadingKey)
            }
            disabled={disabled}
            className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-all focus:outline-none focus:ring-2 focus:ring-purple-300 focus:ring-offset-2 ${
              isActive ? "bg-purple-600" : "bg-slate-200"
            } ${disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"}`}
            aria-pressed={isActive}
            aria-label={ariaLabel}
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform ${
                isActive ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </div>
        {children}
      </div>
    );
  };

   const renderReviewStatusCard = ({
    title,
    description,
    isActive,
    field,
    label,
    ariaLabel,
  }) => {
    return (
      <div
        className={`rounded-2xl border p-5 transition-all min-h-[220px] flex flex-col ${
          isActive
            ? "border-purple-300 bg-gradient-to-b from-white to-purple-100 shadow-sm ring-1 ring-purple-200"
            : "border-slate-200 bg-gradient-to-b from-white to-slate-50 shadow-sm hover:border-purple-300 hover:to-purple-100"
        }`}
      >
        <div className="flex items-center justify-between gap-4">
          <span
            className={`h-2.5 w-2.5 rounded-full ${
              isActive ? "bg-purple-600" : "bg-slate-300"
            }`}
          />
          <button
            type="button"
            onClick={() => handlePlanStatusToggle(field, !isActive, label)}
            disabled={planReviewLoading}
            className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-all focus:outline-none focus:ring-2 focus:ring-purple-300 focus:ring-offset-2 ${
              isActive ? "bg-purple-600" : "bg-slate-200"
            } ${
              planReviewLoading
                ? "cursor-not-allowed opacity-60"
                : "cursor-pointer"
            }`}
            aria-pressed={isActive}
            aria-label={ariaLabel}
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition-transform ${
                isActive ? "translate-x-6" : "translate-x-1"
              }`}
            />
          </button>
        </div>

        <div className="flex-1 flex flex-col justify-center">
          <p
            className={`text-base font-bold ${
              isActive ? "text-purple-950" : "text-slate-700"
            }`}
          >
            {title}
          </p>
          {description && (
            <p
              className={`mt-1 text-sm leading-5 ${
                isActive ? "text-slate-600" : "text-slate-500"
              }`}
            >
              {description}
            </p>
          )}
        </div>
      </div>
    );
  };

  useEffect(() => {
    fetch(`${BASEURL}api/v1/forms`, { headers: getHeaders() })
      .then((res) => res.json())
      .then((data) => {
        const list = data.forms || data.data || data;
        setForms(Array.isArray(list) ? list : []);
      })
      .catch((err) => console.log("Forms Fetch Error", err));
  }, []);

  useEffect(() => {
    if (!selectedPlan || forms.length === 0) {
      setFormCounts({});
      return;
    }

    let isMounted = true;
    setFormCountsLoading(true);

    const fetchCounts = async () => {
      const counts = {};

      await Promise.all(
        forms.map(async (form) => {
          try {
            const res = await fetch(
              `${BASEURL}api/v1/submissions/${form.name}/${selectedPlan}/?page=1`,
              {
                headers: getHeaders(),
              },
            );
            if (res.ok) {
              const data = await res.json();
              counts[form.name] = data.total_objects || 0;
            } else {
              counts[form.name] = 0;
            }
          } catch (e) {
            counts[form.name] = 0;
          }
        }),
      );

      if (isMounted) {
        setFormCounts(counts);
        setFormCountsLoading(false);
      }
    };

    fetchCounts();

    return () => {
      isMounted = false;
    };
  }, [selectedPlan, forms]);

  const groupedFormOptions = FORM_CATEGORY_ORDER.filter((category) =>
    forms.some(
      (form) => (FORM_CATEGORY_MAP[form.name] || "Other") === category,
    ),
  ).map((category) => ({
    label: category,
    options: forms
      .filter((form) => (FORM_CATEGORY_MAP[form.name] || "Other") === category)
      .map((form) => ({
        value: form.name,
        label: FORM_DISPLAY_NAMES[form.name] || form.name,
        form,
      })),
  }));

  useEffect(() => {
    if (!selectedProject || !selectedPlan) return;
    setPlanDetailsLoading(true);
    fetch(`${BASEURL}api/v1/projects/${selectedProject}/watershed/plans/`, {
      headers: getHeaders(),
    })
      .then((res) => res.json())
      .then((data) => {
        const plans = data?.data || data?.plans || data || [];
        const match = plans.find(
          (p) => (p.id || p.plan_id) === Number(selectedPlan),
        );
        if (match) setPlanDetails(match);
      })
      .catch((err) => console.error("Plan details fetch error", err))
      .finally(() => setPlanDetailsLoading(false));
  }, [selectedProject, selectedPlan]);

  useEffect(() => {
    if (!selectedPlan) return;

    setDprWorkflowStatus(null);
    setDprWorkflowMissing(false);
    setDprWorkflowNotification(null);
    setDprWorkflowStatusLoading(true);

    fetch(`${BASEURL}api/v1/dpr_data/${selectedPlan}/report-status/`, {
      headers: getHeaders(),
    })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (res.status === 404) {
          setDprWorkflowMissing(true);
          return null;
        }
        if (!res.ok) {
          throw new Error(
            data?.message ||
              data?.error ||
              "Failed to fetch DPR workflow status.",
          );
        }
        return data;
      })
      .then((data) => {
        if (data) {
          setDprWorkflowStatus(data);
        }
      })
      .catch((err) => {
        console.error("DPR workflow fetch error", err);
        setDprWorkflowNotification({
          type: "error",
          message: err.message || "Failed to fetch DPR workflow status.",
        });
      })
      .finally(() => setDprWorkflowStatusLoading(false));
  }, [selectedPlan]);

  const reloadSubmissions = (resetToPage1 = false) => {
    if (viewMode === "map") {
      fetchSubmissions(1, "map");
    } else {
      const targetPage = resetToPage1 ? 1 : page;
      if (resetToPage1) setPage(1);
      fetchSubmissions(targetPage, "card");
    }
  };

  // Extract coordinates from submission
  const getCoordinates = (submission) => {
    // 1. Try GPS_point (standard forms)
    if (submission?.GPS_point) {
      const gps = submission.GPS_point;

      // GeoJSON point
      const geoPoint = gps.point_mapappearance || gps.point_mapsappearance;

      if (
        geoPoint &&
        Array.isArray(geoPoint.coordinates) &&
        geoPoint.coordinates.length === 2
      ) {
        const [lon, lat] = geoPoint.coordinates;

        if (!isNaN(lon) && !isNaN(lat)) {
          return [lon, lat];
        }
      }

      // fallback (very rare, just in case)
      if (gps.longitude && gps.latitude) {
        return [parseFloat(gps.longitude), parseFloat(gps.latitude)];
      }
    }

    // 2. Try _coords (latitude/longitude from API response item[3] — used by maintenance forms)
      // 2. Try _coords (latitude/longitude from API response item[3] — used by maintenance forms)
    if (submission?._coords) {
      const { latitude, longitude } = submission._coords;
      if (latitude && longitude && !isNaN(latitude) && !isNaN(longitude)) {
        return [parseFloat(longitude), parseFloat(latitude)];
      }
    }

    // 3. Fallback: try user_latlon string field (used by Cropping Pattern form)
    // Format: "longitude,latitude" e.g. "85.0121695,20.7645265"
    if (submission?.user_latlon && typeof submission.user_latlon === "string") {
      const parts = submission.user_latlon.split(",").map((v) => v.trim());
      if (parts.length === 2) {
        const lon = parseFloat(parts[0]);
        const lat = parseFloat(parts[1]);
        if (!isNaN(lon) && !isNaN(lat)) {
          return [lon, lat];
        }
      }
    }

    return null;
  };

  // Extract submission date/time from submission with multiple fallbacks
  const getSubmissionDate = (submission) => {
    if (submission?.__system?.submissionDate) {
      return submission.__system.submissionDate;
    }
    if (submission?.submission_time) {
      return submission.submission_time;
    }
    if (submission?.submissiontime) {
      return submission.submissiontime;
    }
    if (submission?._coords?.submission_time) {
      return submission._coords.submission_time;
    }
    return null;
  };

  const getStructureType = (submission) => {
    if (selectedForm === "Waterbody") {
      return submission.select_one_water_structure;
    }

    if (selectedForm === "Groundwater" || selectedForm === "Agri") {
      return submission.TYPE_OF_WORK_ID;
    }

    if (selectedForm === "Well") {
      return "Well";
    }

    if (selectedForm === "Agri Maintenance") {
      return submission.select_one_irrigation_structure;
    }

    if (selectedForm === "GroundWater Maintenance") {
      return submission.TYPE_OF_WORK;
    }

    if (
      selectedForm === "Surface Water Body Maintenance" ||
      selectedForm === "Surface Water Body Remotely Sensed Maintenance"
    ) {
      return submission.select_one_recharge_structure;
    }

    return null;
  };

  const fetchValidationResult = async (submission) => {
    const coords = getCoordinates(submission);
    if (!coords) {
      toast.error("Latitude and Longitude are missing.");
      return;
    }

    const [lon, lat] = coords;

    const uuid = getSubmissionUUID(submission);

    if (validationResults[uuid]) return;

    const structureType = getStructureType(submission);
    const structureRule = structureRules[structureType];

    if (!lat || !lon) {
      toast.error("Latitude and Longitude are required.");
      return;
    }

    if (!structureRule) {
      toast.error("Structure type is missing or invalid.");
      return;
    }

    setValidationLoading((prev) => ({
      ...prev,
      [uuid]: true,
    }));

    try {
      const res = await fetch(
        `${BASEURL}api/v1/validate_site/?lat=${lat}&lon=${lon}&structure_type=${structureRule}`,
        { headers: getHeaders() },
      );

      const data = await res.json();

      const params = data?.evaluation?.parameters || {};

      const extracted = {};

      Object.keys(params).forEach((key) => {
        extracted[key] = params[key].category;
      });

      const finalDecision = data?.evaluation?.final_decision;

      setValidationResults((prev) => ({
        ...prev,
        [uuid]: {
          parameters: extracted,
          finalDecision: finalDecision,
        },
      }));
    } catch (err) {
      console.error("Validation API error:", err);
    } finally {
      setValidationLoading((prev) => ({
        ...prev,
        [uuid]: false,
      }));
    }
  };

  // Get marker icon based on form type and moderation status
  const getMarkerIcon = (formType, isModerated) => {
    // Determine which icon to use based on form name
    let iconSrc = ICONS["Settlement"];

    if (formType == "Settlement") {
      iconSrc = ICONS["Settlement"];
    } else if (formType == "Well") {
      iconSrc = ICONS["Well"];
    } else if (formType == "Waterbody") {
      iconSrc = ICONS["Waterbody"];
    } else if (formType == "Surface Water Body Remotely Sensed Maintenance") {
      iconSrc = ICONS["Waterbody"];
    } else if (formType == "Surface Water Body Maintenance") {
      iconSrc = ICONS["Waterbody"];
    } else if (
      formType.includes("Groundwater") ||
      formType.includes("GroundWater Maintenance")
    ) {
      iconSrc = ICONS["Groundwater"];
    } else if (formType == "Livelihood") {
      iconSrc = ICONS["Livelihood"];
    } else if (
      formType.includes("Agri") ||
      formType.includes("Agri Maintenance")
    ) {
      iconSrc = ICONS["Agri"];
    } else if (formType == "Crop") {
      iconSrc = ICONS["Crop"];
    } else if (formType == "Agrohorticulture") {
      iconSrc = ICONS["Agrohorticulture"];
    }

    return iconSrc;
  };

  // Generic function to analyze form schema and identify field types
  const analyzeFormSchema = (schema) => {
    const fieldTypes = {};

    const analyzeElement = (element, parentName = "") => {
      const elementName = element.name.startsWith(parentName + "-")
        ? element.name
        : parentName
          ? `${parentName}-${element.name}`
          : element.name;

      if (element.type === "checkbox") {
        fieldTypes[elementName] = "checkbox";
        fieldTypes[element.name] = "checkbox"; // also register bare name
      } else if (element.type === "radiogroup") {
        fieldTypes[elementName] = "radio";
        fieldTypes[element.name] = "radio";
      } else if (element.type === "multipletext") {
        fieldTypes[elementName] = "multipletext";
        fieldTypes[element.name] = "multipletext";
      } else if (element.type === "panel") {
        if (element.elements) {
          element.elements.forEach((child) => {
            if (child.name.includes("-")) {
              analyzeElement(child, "");
            } else {
              analyzeElement(child, element.name);
            }
          });
        }
      }

      if (element.items && Array.isArray(element.items)) {
        fieldTypes[elementName] = "multipletext";
        fieldTypes[element.name] = "multipletext";
      }
    };

    if (schema.pages) {
      schema.pages.forEach((page) => {
        if (page.elements) {
          page.elements.forEach((element) => analyzeElement(element));
        }
      });
    }

    return fieldTypes;
  };

  const buildChoiceMap = (schema) => {
    const choiceMap = {};
    const processElement = (element) => {
      if (
        (element.type === "radiogroup" ||
          element.type === "checkbox" ||
          element.type === "dropdown") &&
        Array.isArray(element.choices)
      ) {
        const map = {};
        element.choices.forEach((choice) => {
          if (typeof choice === "object" && choice.value !== undefined) {
            map[String(choice.value).toLowerCase().trim()] = choice.value;
            const text =
              typeof choice.text === "object"
                ? (choice.text?.default ?? Object.values(choice.text)[0])
                : choice.text;
            if (text) map[String(text).toLowerCase().trim()] = choice.value;
          } else if (typeof choice === "string") {
            map[choice.toLowerCase().trim()] = choice;
          }
        });
        choiceMap[element.name] = map;
      }
      if (element.elements) element.elements.forEach(processElement);
    };
    if (schema.pages)
      schema.pages.forEach((page) =>
        (page.elements || []).forEach(processElement),
      );
    return choiceMap;
  };

  const resolveCheckboxValues = (rawString, fieldChoices) => {
    if (!rawString || typeof rawString !== "string") return [];
    const trimmed = rawString.trim();
    if (!trimmed) return [];
    if (!fieldChoices)
      return trimmed.split(" ").filter((v) => v.trim().length > 0);

    // Strategy 1: space-split — if ALL tokens match known values
    const spaceSplit = trimmed.split(" ").filter((v) => v.trim().length > 0);
    const allMatch = spaceSplit.every(
      (t) => fieldChoices[t.toLowerCase().trim()] !== undefined,
    );
    if (allMatch)
      return spaceSplit.map((t) => fieldChoices[t.toLowerCase().trim()]);

    // Strategy 2: capital-letter split for multi-word values
    const capitalSplit = trimmed
      .split(/(?=[A-Z])/)
      .map((t) => t.trim())
      .filter((t) => t.length > 0);
    return capitalSplit.map((t) => fieldChoices[t.toLowerCase().trim()] ?? t);
  };

//   const WELL_REPAIR_MAPPING = {
//   "repairing cracks or damage to the surface seal around the well casing":
//     "Repairing cracks or damage to well walls",

//   "well rehabilitation like chemical treatment removing material that clogs the well":
//     "De sitling",

//   "repairing handpumps or other pumping devices":
//     "Installing or repairing pumping mechanisms",

//   "constructing soil bunds around the well to prevent surface runoff":
//     "Deepening the well to enhance water availability",
// };

const WELL_REPAIR_MAPPING = {
  "repairing cracks or damage to the surface seal around the well casing":
    "Repairing cracks or damage to well walls",

  "repairing handpumps or other pumping devices":
    "Installing or repairing pumping mechanisms",
};

const resolveModifiedCheckboxValue = (rawString, fieldChoices) => {
  if (!rawString || typeof rawString !== "string") {
    return { values: [], otherText: "" };
  }

  const trimmed = rawString.trim();

  if (!trimmed) {
    return { values: [], otherText: "" };
  }
const normalizedText = trimmed.replace(/_/g, " ");

const normalizedLower = normalizedText.toLowerCase();

const mappingMatches = Object.keys(WELL_REPAIR_MAPPING)
  .map((key) => ({
    key,
    index: normalizedLower.indexOf(key.toLowerCase()),
  }))
  .filter((item) => item.index !== -1)
  .sort((a, b) => a.index - b.index);

let modifiedValues = [];

if (mappingMatches.length > 0) {
  let currentIndex = 0;

  mappingMatches.forEach(({ key, index }) => {
    // Anything before a mapped option = unmatched / Other
    const unmatchedBefore = normalizedText
      .slice(currentIndex, index)
      .trim();

    if (unmatchedBefore) {
      modifiedValues.push(unmatchedBefore);
    }

    // Add the mapped option
    modifiedValues.push(key);

    currentIndex = index + key.length;
  });

  // Anything after the last mapped option = unmatched / Other
  const unmatchedAfter = normalizedText
    .slice(currentIndex)
    .trim();

  if (unmatchedAfter) {
    modifiedValues.push(unmatchedAfter);
  }
} else {
  modifiedValues = [normalizedText];
}

  const matchedValues = [];
  const unmatchedValues = [];

modifiedValues.forEach((value) => {
  const normalizedValue = value.toLowerCase().trim();

const wellMappedValue = WELL_REPAIR_MAPPING[normalizedValue];

const mappedValue =
  wellMappedValue !== undefined
    ? fieldChoices?.[wellMappedValue.toLowerCase().trim()]
    : fieldChoices?.[normalizedValue];

  if (mappedValue !== undefined) {
    matchedValues.push(mappedValue);
  } else {
    unmatchedValues.push(value);
  }
});

  return {
    values:
      unmatchedValues.length > 0
        ? [...matchedValues, "other"]
        : matchedValues,
    otherText: unmatchedValues.join(", "),
  };
};

  const resolveRadioValue = (rawValue, fieldChoices) => {
    if (!rawValue || typeof rawValue !== "string") return rawValue;
    if (!fieldChoices) return rawValue;
    const resolved = fieldChoices[rawValue.toLowerCase().trim()];
    return resolved !== undefined ? resolved : rawValue;
  };

const MODIFIED_DATA_MAPPING = {
  Well: {
    demand_type: "select_one_owns",
    select_one_activities: "Well_usage-repairs_type",
    },
  Water_structure: {
    demand_type: "select_one_owns",
  },
    Waterbody: {
    demand_type: "select_one_owns",
  },
  Groundwater: {},
  Agri: {},
  Livelihood: {},
  Agrohorticulture: {},
};

// Transform API data to SurveyJS format
const transformApiToSurvey = (submission, formSchema, formName) => {
  const fieldTypes = analyzeFormSchema(formSchema);
  const choiceMap = buildChoiceMap(formSchema);
  const transformedData = { ...submission };

  const processObject = (obj, parentKey = "") => {
    Object.keys(obj).forEach((key) => {
      const value = obj[key];
      const fullKey = parentKey ? `${parentKey}-${key}` : key;

      if (value && typeof value === "object" && !Array.isArray(value)) {
        // GPS_point special handling
        if (key === "GPS_point") {
          const coordsObj =
            value.point_mapsappearance || value.point_mapappearance;

          if (coordsObj?.coordinates) {
            const coords = coordsObj.coordinates;

            transformedData["GPS_point"] = {
              longitude: coords[0],
              latitude: coords[1],
            };

            return;
          }

          if (
            value.latitude !== undefined &&
            value.longitude !== undefined
          ) {
            transformedData["GPS_point"] = value;
            return;
          }
        }

        if (
          value.latitude !== undefined &&
          value.longitude !== undefined
        ) {
          transformedData[fullKey] = value;
          return;
        }

        // multipletext → keep as nested object, never flatten
        const isMultipleText =
          fieldTypes[key] === "multipletext" ||
          fieldTypes[fullKey] === "multipletext";

        if (isMultipleText) {
          transformedData[key] = value;
          return;
        }

        // Regular nested object (panel) → flatten with "-" separator
        processObject(value, key);
      } else {
        if (
          typeof value === "string" &&
          value.trim().length > 0
        ) {
          const fieldType =
            fieldTypes[fullKey] || fieldTypes[key];

          const fieldChoices =
            choiceMap[fullKey] || choiceMap[key];

          if (fieldType === "checkbox") {
            transformedData[fullKey] = resolveCheckboxValues(
              value,
              fieldChoices
            );
          } else if (fieldType === "radio") {
            transformedData[fullKey] = resolveRadioValue(
              value,
              fieldChoices
            );
          } else {
            // text/number input — use as-is
            transformedData[fullKey] = value;
          }
        } else {
          // null, undefined, number, boolean — pass through directly
          transformedData[fullKey] = value;
        }
      }
    });
  };

  processObject(submission);

  // --------------------------------------------------
  // MODIFIED DATA MAPPING
  // --------------------------------------------------

  const mapping = MODIFIED_DATA_MAPPING[formName] || {};

  Object.entries(mapping).forEach(
    ([modifiedKey, surveyKey]) => {
      const modifiedValue =
        submission.modified_data?.[modifiedKey];

      // No modified value
      if (
        modifiedValue === null ||
        modifiedValue === undefined ||
        modifiedValue === ""
      ) {
        return;
      }

      const currentValue =
        transformedData[surveyKey];

      const fieldType =
        fieldTypes[surveyKey];

      const fieldChoices =
        choiceMap[surveyKey];

      const isCurrentEmpty =
        currentValue === null ||
        currentValue === undefined ||
        currentValue === "" ||
        (Array.isArray(currentValue) &&
          currentValue.length === 0);

      // --------------------------------------------------
      // CHECKBOX
      // --------------------------------------------------

      if (fieldType === "checkbox") {
        let hasMatchingCurrentValue = false;

        if (!isCurrentEmpty && fieldChoices) {
          const currentValues = Array.isArray(currentValue)
            ? currentValue
            : [currentValue];

          hasMatchingCurrentValue =
            currentValues.some((value) => {
              const normalized = String(value)
                .toLowerCase()
                .trim();

              return (
                fieldChoices[normalized] !== undefined ||
                Object.values(fieldChoices).some(
                  (choice) =>
                    String(choice)
                      .toLowerCase()
                      .trim() === normalized
                )
              );
            });
        }

        // Current value is already a valid SurveyJS option
        if (
          !isCurrentEmpty &&
          hasMatchingCurrentValue
        ) {
          return;
        }

        // Modified data → checkbox
        const {
          values,
          otherText,
        } = resolveModifiedCheckboxValue(
          modifiedValue,
          fieldChoices
        );

        transformedData[surveyKey] = values;

        // If some modified values don't match
        // current SurveyJS options → select Other
        if (otherText) {
         transformedData[`${surveyKey}-Comment`] = otherText;
          transformedData[`${surveyKey}-other`] = otherText;
          transformedData[`${surveyKey}_other`] = otherText;
        }

        return;
      }

      // --------------------------------------------------
      // RADIO
      // --------------------------------------------------

      if (fieldType === "radio") {
        let radioValue = modifiedValue;

        if (surveyKey === "select_one_owns") {
          const normalizedValue = String(modifiedValue)
            .toLowerCase()
            .trim();

          // ----------------------------------------------
          // WELL
          // ----------------------------------------------

          if (formName === "Well") {
            if (normalizedValue === "public well") {
              radioValue = "Community Well";
            } else if (
              normalizedValue === "private"
            ) {
              radioValue = "Privately owned";
            }
          }

          // ----------------------------------------------
          // WATER STRUCTURE
          // ----------------------------------------------

          if (formName === "Water_structure" || formName === "Waterbody") {
            if (normalizedValue === "public") {
              radioValue = "Community";
            } else if (
              normalizedValue === "private"
            ) {
              radioValue = "Private";
            }
          }
        }

        // Check whether existing API value is
        // actually a valid SurveyJS option
        let hasValidCurrentValue = false;

        if (
          !isCurrentEmpty &&
          fieldChoices
        ) {
          const normalizedCurrent = String(currentValue)
            .toLowerCase()
            .trim();

          hasValidCurrentValue =
            fieldChoices[normalizedCurrent] !== undefined ||
            Object.values(fieldChoices).some(
              (choice) =>
                String(choice)
                  .toLowerCase()
                  .trim() === normalizedCurrent
            );
        }

        // If current value is invalid/empty,
        // use modified_data value
        if (!hasValidCurrentValue) {
          transformedData[surveyKey] =
            resolveRadioValue(
              radioValue,
              fieldChoices
            );
        }

        return;
      }

      // --------------------------------------------------
      // OTHER FIELD TYPES
      // --------------------------------------------------

      if (isCurrentEmpty) {
        transformedData[surveyKey] =
          modifiedValue;
      }
    }
  );

  console.log(
    "MODIFIED DATA:",
    submission.modified_data
  );

  console.log(
    "TRANSFORMED DATA:",
    transformedData
  );

  // --------------------------------------------------
  // Legacy key mappings
  // --------------------------------------------------

  const legacyKeyMap = {
    "Livestock-is_demand_livestock":
      "select_one_demand_promoting_livestock",

    "Livestock-demands_promoting_livestock":
      "select_one_promoting_livestock",

    "Livestock-select_one_promoting_livestock_other":
      "select_one_promoting_livestock_other",

    "kitchen_gardens-area_kg":
      "area_didi_badi",

    "kitchen_gardens-assets_kg":
      "indi_assets",

    "fisheries-is_demand_fisheries":
      "select_one_demand_promoting_fisheries",

    "fisheries-demands_promoting_fisheries":
      "select_one_promoting_fisheries",

    "fisheries-demands_promoting_fisheries_other":
      "select_one_promoting_fisheries_other",
  };

  Object.entries(legacyKeyMap).forEach(
    ([newKey, oldKey]) => {
      const oldValue =
        submission[oldKey];

      const currentValue =
        transformedData[newKey];

      const isCurrentEmpty =
        currentValue === null ||
        currentValue === undefined ||
        currentValue === "";

      const isOldValueReal =
        oldValue !== null &&
        oldValue !== undefined &&
        oldValue !== "";

      if (
        isCurrentEmpty &&
        isOldValueReal
      ) {
        transformedData[newKey] =
          oldValue;
      }
    }
  );

  return transformedData;
};
  // Transform SurveyJS data back to API format
  const transformSurveyToApi = (surveyData, originalSubmission, formSchema) => {
    const fieldTypes = analyzeFormSchema(formSchema);
    const saveData = { ...surveyData };
    const nestedData = {};

    Object.keys(saveData).forEach((key) => {
      if (key.includes("-")) {
        const [parent, child] = key.split("-");
        if (!nestedData[parent]) {
          nestedData[parent] = {};
        }

        const fieldType = fieldTypes[key];
        const value = saveData[key];

        if (Array.isArray(value) && fieldType === "checkbox") {
          nestedData[parent][child] = value.join(" ");
        } else {
          nestedData[parent][child] = value;
        }
        delete saveData[key];
      }
    });

    if (
      saveData.GPS_point &&
      saveData.GPS_point.latitude &&
      saveData.GPS_point.longitude
    ) {
      const originalGPS = originalSubmission.GPS_point;

      if (originalGPS) {
        const coordsKey = originalGPS.point_mapsappearance
          ? "point_mapsappearance"
          : "point_mapappearance";

        nestedData.GPS_point = {
          ...originalGPS,
          [coordsKey]: {
            type: "Point",
            coordinates: [
              parseFloat(saveData.GPS_point.longitude),
              parseFloat(saveData.GPS_point.latitude),
            ],
          },
        };
      } else {
        nestedData.GPS_point = saveData.GPS_point;
      }
      delete saveData.GPS_point;
    }

    Object.keys(nestedData).forEach((parent) => {
      saveData[parent] = nestedData[parent];
    });

    return saveData;
  };

  // Helper function to get nested field value from submission
  const getFieldValue = (submission, fieldKey) => {
    const isValidValue = (val) => {
      if (val === null || val === undefined || val === "") return false;
      if (typeof val === "object" && !Array.isArray(val)) return false;
      if (typeof val === "string" && /^\d+\.\d{10,}$/.test(val)) return false;
      return true;
    };

    // 1. Direct key
    const directValue = submission[fieldKey];
    if (isValidValue(directValue)) return directValue;

    if (fieldKey.includes("-")) {
      const [parent, child] = fieldKey.split("-");
      if (submission[parent]) {
        const nestedValue = submission[parent][child];
        if (isValidValue(nestedValue)) return nestedValue;
      }
    }

    const legacyFallback = {
      "Livestock-is_demand_livestock": "select_one_demand_promoting_livestock",
      "Livestock-demands_promoting_livestock": "select_one_promoting_livestock",
      "Livestock-select_one_promoting_livestock_other":
        "select_one_promoting_livestock_other",
      "kitchen_gardens-area_kg": "area_didi_badi",
      "kitchen_gardens-assets_kg": "indi_assets",
      "fisheries-is_demand_fisheries": "select_one_demand_promoting_fisheries",
      "fisheries-demands_promoting_fisheries": "select_one_promoting_fisheries",
      "fisheries-demands_promoting_fisheries_other":
        "select_one_promoting_fisheries_other",
    };

    const legacyKey = legacyFallback[fieldKey];
    if (legacyKey && isValidValue(submission[legacyKey])) {
      return submission[legacyKey];
    }

    // 4. Nested paths
    const nestedPaths = [
      `data.${fieldKey}`,
      `data_settlement.${fieldKey}`,
      `data_well.${fieldKey}`,
      `data_waterbody.${fieldKey}`,
    ];

    for (const path of nestedPaths) {
      const keys = path.split(".");
      let value = submission;
      let found = true;
      for (const key of keys) {
        if (value && typeof value === "object" && value[key] !== undefined) {
          value = value[key];
        } else {
          found = false;
          break;
        }
      }
      if (found && isValidValue(value)) return value;
    }

    return "-";
  };

  // Helper to get UUID from submission
  const getSubmissionUUID = (submission) => {
    if (submission.__id) {
      return submission.__id;
    }
    if (submission.meta?.instanceID) {
      return submission.meta.instanceID;
    }
    if (submission.uuid) {
      return submission.uuid;
    }
    return null;
  };

  const formatToIST = (utcDate) => {
    if (!utcDate) return "-";
    const date = new Date(utcDate);
    const options = {
      timeZone: "Asia/Kolkata",
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    };
    return date.toLocaleString("en-IN", options).replace(",", "") + " IST";
  };

  const fetchSubmissions = async (pg = 1, mode = "card") => {
    if (!selectedForm || !selectedPlan) return;

    const url =
      mode === "map"
        ? `${BASEURL}api/v1/submissions/${selectedForm}/${selectedPlan}/`
        : `${BASEURL}api/v1/submissions/${selectedForm}/${selectedPlan}/?page=${pg}`;

    try {
      const res = await fetch(url, {
        headers: getHeaders(),
      });

      const data = await res.json();


      const submissionsWithFlags = (data.data || []).map((item) => {
        if (Array.isArray(item)) {
          const submission = { ...item[0], _moderated: item[1] };
          
          // item[2] can be a string UUID OR the coordinates/metadata object (if 3-element array)
          if (item[2]) {
            if (typeof item[2] === "string" && !submission.__id) {
              submission.__id = item[2];
            } else if (typeof item[2] === "object") {
              if (item[2].latitude !== undefined && item[2].longitude !== undefined) {
                submission._coords = item[2];
              }
              if (item[2].submission_time) {
                submission.submission_time = item[2].submission_time;
              }
               if (item[2].modified_data) {
                submission.modified_data = item[2].modified_data;
              }
            }
          }

          // item[3] is the coordinates/metadata object (if 4-element array)
          if (item[3] && typeof item[3] === "object") {
            if (item[3].latitude !== undefined && item[3].longitude !== undefined) {
              submission._coords = item[3];
            }
            if (item[3].submission_time) {
              submission.submission_time = item[3].submission_time;
            }
          }
          
          return submission;
        }
        return item;
      });
      console.log("🔥 ALL SETTLEMENT SUBMISSIONS:", data);
      setSubmissions(submissionsWithFlags);

      // pagination is only for card
      if (mode === "card") {
        setPage(data.page || pg);
        setTotalPages(data.total_pages || 1);
      } else {
        setPage(1);
        setTotalPages(1);
      }
    } catch (err) {
      console.error("Submission Fetch Error", err);
    }
  };

  useEffect(() => {
    if (viewMode === "map") {
      fetchSubmissions(1, "map");
    } else {
      fetchSubmissions(page, "card");
    }
  }, [viewMode, selectedForm, selectedPlan, page]);

  useEffect(() => {
    setSearchTerm("");
    setModerationFilter("all");
    setSelectedSubmission(null);
    setSurveyModel(null);
    setPage(1);
  }, [selectedForm]);

  // Filter submissions - MOVED BEFORE useEffect hooks that use it
  const filteredSubmissions = submissions.filter((sub) => {
    // Apply search filter
    const searchString = JSON.stringify(sub).toLowerCase();
    const matchesSearch = searchString.includes(searchTerm.toLowerCase());

    // Apply moderation filter
    let matchesModeration = true;
    if (moderationFilter === "moderated") {
      matchesModeration = sub._moderated === true;
    } else if (moderationFilter === "not-moderated") {
      matchesModeration = sub._moderated === false;
    }

    return matchesSearch && matchesModeration;
  });

// Detect duplicate submissions for any form
const duplicateSubmissionIds = new Set();

const duplicateGroups = {};

submissions.forEach((submission) => {
  const displayFields = CARD_DISPLAY_FIELDS[selectedForm] || [];

  // Find a name/identifier field dynamically
  const nameField = displayFields.find((field) => {
    const key = String(field.key || "").toLowerCase();
    const label = String(field.label || "").toLowerCase();

    return (
      key.includes("name") ||
      label.includes("name")
    );
  });

  if (!nameField) return;

  const nameValue = getFieldValue(
    submission,
    nameField.key
  );

  const coords = getCoordinates(submission);

  // Name + coordinates are required
  if (
    !nameValue ||
    nameValue === "-" ||
    !coords ||
    coords.length !== 2
  ) {
    return;
  }

  const normalizedName = String(nameValue)
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");

  const lat = Number(coords[1]);
  const lon = Number(coords[0]);

  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    return;
  }

const settlement = getFieldValue(
  submission,
  "beneficiary_settlement"
);

const beneficiaryName = getFieldValue(
  submission,
  "Beneficiary_name"
);

const normalizedSettlement = String(settlement || "")
  .trim()
  .toLowerCase()
  .replace(/\s+/g, " ");

const normalizedBeneficiaryName = String(beneficiaryName || "")
  .trim()
  .toLowerCase()
  .replace(/\s+/g, " ");

const duplicateKey = [
  normalizedSettlement,
  normalizedBeneficiaryName,
  lat,
  lon,
].join("|");


  if (!duplicateGroups[duplicateKey]) {
    duplicateGroups[duplicateKey] = [];
  }

  duplicateGroups[duplicateKey].push(submission);
});

// Mark all submissions that belong to a duplicate group
Object.values(duplicateGroups).forEach((group) => {
  if (group.length > 1) {
    group.forEach((submission) => {
      duplicateSubmissionIds.add(
        getSubmissionUUID(submission)
      );
    });
  }
});


  // Initialize map
  useEffect(() => {
    if (viewMode !== "map" || !mapElement.current || mapRef.current) return;

    const baseLayer = new TileLayer({
      source: new XYZ({
        url: "https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}",
      }),
      zIndex: 0,
    });

    const view = new View({
      projection: "EPSG:4326",
      center: [80, 23.5],
      zoom: 12,
    });

    const vectorSource = new VectorSource();
    const vectorLayer = new VectorLayer({
      source: vectorSource,
      zIndex: 1,
    });

    const map = new Map({
      target: mapElement.current,
      view,
      layers: [baseLayer, vectorLayer],
    });

    // Create popup overlay
    const overlay = new Overlay({
      element: popupRef.current,
      positioning: "bottom-center",
      stopEvent: true,
      offset: [0, -15],
    });
    map.addOverlay(overlay);

    mapRef.current = map;
    vectorLayerRef.current = vectorLayer;
    overlayRef.current = overlay;

    // Click handler for markers
    map.on("click", (evt) => {
      const feature = map.forEachFeatureAtPixel(
        evt.pixel,
        (feature) => feature,
      );
      if (feature) {
        const submission = feature.get("submission");
        const coordinates = feature.getGeometry().getCoordinates();

        // Show popup
        overlayRef.current.setPosition(coordinates);

        // You can customize what's shown in the popup
        const displayFields = CARD_DISPLAY_FIELDS[selectedForm] || [];
        let popupContent =
          '<div class="bg-white rounded-lg shadow-xl p-4 min-w-[280px] max-w-[350px]">';
        popupContent += `<div class="font-bold text-lg mb-3 text-purple-600 border-b border-slate-200 pb-2">Submission Details</div>`;

        displayFields.slice(0, 3).forEach((field) => {
          const value = getFieldValue(submission, field.key);
          popupContent += `<div class="mb-2"><span class="text-xs text-slate-500 font-semibold">${field.label}:</span><br/><span class="text-sm text-slate-900">${value}</span></div>`;
        });

        const dateVal = getSubmissionDate(submission);
        if (dateVal) {
          const formattedDate = formatToIST(dateVal);
          popupContent += `<div class="mb-2"><span class="text-xs text-slate-500 font-semibold">Submitted On:</span><br/><span class="text-sm text-slate-900">${formattedDate}</span></div>`;
        }

        popupContent += `<div class="mt-4 pt-3 border-t border-slate-200 flex gap-2">`;
        popupContent += `<button class="flex-1 px-3 py-2 bg-purple-600 text-white rounded-lg text-sm font-bold hover:bg-purple-700 transition-all" onclick="window.viewSubmissionFromMap('${getSubmissionUUID(submission)}')">View</button>`;

        // Add Edit and Delete buttons if user has permissions
        if (showActions) {
          popupContent += `<button class="flex-1 px-3 py-2 bg-blue-600 text-white rounded-lg text-sm font-bold hover:bg-blue-700 transition-all" onclick="window.editSubmissionFromMap('${getSubmissionUUID(submission)}')">Edit</button>`;

          if (isAdmin || isSuperAdmin) {
            popupContent += `<button class="px-3 py-2 bg-red-600 text-white rounded-lg text-sm font-bold hover:bg-red-700 transition-all" onclick="window.deleteSubmissionFromMap('${getSubmissionUUID(submission)}')">Delete</button>`;
          }
        }

        popupContent += `</div>`;
        popupContent += "</div>";

        popupRef.current.innerHTML = popupContent;
        popupRef.current.style.display = "block";
      } else {
        popupRef.current.style.display = "none";
      }
    });

    // Close popup on map move
    map.on("movestart", () => {
      popupRef.current.style.display = "none";
    });

    return () => {
      if (mapRef.current) {
        mapRef.current.setTarget(null);
        mapRef.current = null;
      }
    };
  }, [viewMode]);

  // Update markers when submissions change
  useEffect(() => {
    if (viewMode !== "map" || !vectorLayerRef.current) return;

    const vectorSource = vectorLayerRef.current.getSource();
    vectorSource.clear();

    const features = [];
    const validCoords = [];

    filteredSubmissions.forEach((submission) => {
      const coords = getCoordinates(submission);
      if (
        coords &&
        coords.length === 2 &&
        !isNaN(coords[0]) &&
        !isNaN(coords[1])
      ) {
        const feature = new Feature({
          geometry: new Point(coords),
          submission: submission,
        });

        const isModerated = submission._moderated === true;
        // const iconSrc = getMarkerIcon(selectedForm, isModerated);
        const iconSrc = getDynamicMarkerIcon(selectedForm, submission);

        // icon ko alag se add karo (same as before)
        feature.setStyle([
          new Style({
            image: new Circle({
              radius: 22,
              fill: new Fill({ color: "rgba(255,255,255,0)" }),
              stroke: new Stroke({
                color: isModerated ? "#22c55e" : "#facc15",
                width: 3,
              }),
            }),
          }),
          new Style({
            image: new Icon({
              src: `${iconSrc}#${submission.__id || Date.now()}`,
              scale: selectedForm === "Crop" ? 0.05 : 0.5,
              anchor: [0.5, 0.5],
              anchorXUnits: "fraction",
              anchorYUnits: "fraction",
            }),
          }),
        ]);

        features.push(feature);
        validCoords.push(coords);
      }
    });

    vectorSource.addFeatures(features);

    // Fit map to show all markers
    if (validCoords.length > 0 && mapRef.current) {
      const extent = vectorSource.getExtent();
      mapRef.current.getView().fit(extent, {
        padding: [50, 50, 50, 50],
        maxZoom: 16,
        duration: 1000,
      });
    }
  }, [filteredSubmissions, viewMode, selectedForm]);

  // Global function to view submission from map popup
  useEffect(() => {
    window.viewSubmissionFromMap = (uuid) => {
      const submission = submissions.find((s) => getSubmissionUUID(s) === uuid);
      if (submission) handleViewSubmission(submission); // async, fine to call without await
    };

    window.editSubmissionFromMap = (uuid) => {
      const submission = submissions.find((s) => getSubmissionUUID(s) === uuid);
      if (submission) handleEditSubmission(submission);
    };

    window.deleteSubmissionFromMap = (uuid) => {
      const submission = submissions.find((s) => getSubmissionUUID(s) === uuid);
      if (submission) {
        handleDelete(submission);
      }
    };

    return () => {
      delete window.viewSubmissionFromMap;
      delete window.editSubmissionFromMap;
      delete window.deleteSubmissionFromMap;
    };
  }, [submissions]);

  const handleViewSubmission = async (submission) => {
    setFormTemplateLoading(true);
    const formTemplate = await getFormTemplate(selectedForm);
    setFormTemplateLoading(false);
    if (!formTemplate) {
      alert(`No template found for form: ${selectedForm}`);
      return;
    }

    const cleanTemplate = stripSystemFields(formTemplate);
    console.log("FORM TEMPLATE:", formTemplate);
console.log("CLEAN TEMPLATE:", cleanTemplate);

    const transformedData = transformApiToSurvey(submission, formTemplate, selectedForm);

    setSelectedSubmission(submission);
    setIsEditing(false);

    const model = new Model(cleanTemplate);
    model.mode = "display";
    model.data = transformedData;
    setSurveyModel(model);
  };

  // const handleEditSubmission = async (submission) => {
  //   setFormTemplateLoading(true);
  //   const formTemplate = await getFormTemplate(selectedForm);
  //   setFormTemplateLoading(false);
  //   if (!formTemplate) {
  //     alert(`No template found for form: ${selectedForm}`);
  //     return;
  //   }

  //   const cleanTemplate = stripSystemFields(formTemplate);

  //   const gpsField = cleanTemplate.pages[0].elements.find(
  //     (el) => el.name === "GPS_point"
  //   );
  //   if (gpsField) {
  //     gpsField.readOnly = false;
  //   }

  //   const transformedData = transformApiToSurvey(submission, formTemplate, selectedForm);

  //   setSelectedSubmission(submission);
  //   setIsEditing(true);

  //   const model = new Model(cleanTemplate);
  //   model.showCompletedPage = false;
  //   model.data = transformedData;

  //   model.onComplete.add((sender) => {
  //     const saveData = transformSurveyToApi(
  //       sender.data,
  //       submission,
  //       formTemplate,
  //     );
  //     const uuid = getSubmissionUUID(submission);
  //     handleSaveSubmission(uuid, saveData);
  //   });

  //   setSurveyModel(model);
  // };


  const handleEditSubmission = async (submission) => {
  setFormTemplateLoading(true);

  const formTemplate = await getFormTemplate(selectedForm);

  setFormTemplateLoading(false);

  if (!formTemplate) {
    alert(`No template found for form: ${selectedForm}`);
    return;
  }

  // Keep GPS_point in the edit schema.
  // Other system fields will remain hidden.
  const cleanTemplate = stripSystemFields(formTemplate);

  const gpsField = formTemplate.pages
    ?.flatMap((page) => page.elements || [])
    ?.find((el) => el.name === "GPS_point");

  // If GPS_point was removed by stripSystemFields,
  // add it back to the edit schema.
  if (gpsField) {
    const gpsAlreadyExists = cleanTemplate.pages
      ?.flatMap((page) => page.elements || [])
      ?.some((el) => el.name === "GPS_point");

    if (!gpsAlreadyExists) {
      cleanTemplate.pages[0].elements.push({
        ...gpsField,
        readOnly: !canEditGPS,
      });
    } else {
      const existingGPS = cleanTemplate.pages
        .flatMap((page) => page.elements || [])
        .find((el) => el.name === "GPS_point");

      existingGPS.readOnly = !canEditGPS;
    }
  }

  const transformedData = transformApiToSurvey(
    submission,
    formTemplate,
    selectedForm
  );

  setSelectedSubmission(submission);
  setIsEditing(true);

  const model = new Model(cleanTemplate);

  model.showCompletedPage = false;
  model.data = transformedData;

  model.onComplete.add((sender) => {
    const saveData = transformSurveyToApi(
      sender.data,
      submission,
      formTemplate
    );

    const uuid = getSubmissionUUID(submission);

    handleSaveSubmission(uuid, saveData);
  });

  setSurveyModel(model);
};

  const handleSaveSubmission = async (uuid, data) => {
    setSaveStatus("saving");
    setSaveError("");
    try {
      const response = await fetch(
        `${BASEURL}api/v1/submissions/${selectedForm}/${uuid}/modify/`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${sessionStorage.getItem("accessToken")}`,
          },
          body: JSON.stringify(data),
        },
      );

      const result = await response.json();

      if (!response.ok) {
        setSaveStatus("error");
        setSaveError(
          result?.message || result?.error || "Save failed. Please try again.",
        );
        return;
      }

      setSaveStatus("success");
      reloadSubmissions(true);

      // Auto close after 1.5s on success
      setTimeout(() => {
        setSelectedSubmission(null);
        setSurveyModel(null);
        setSaveStatus("idle");
      }, 1500);
    } catch (error) {
      console.error("Save error:", error);
      setSaveStatus("error");
      setSaveError("Network error. Please try again.");
    }
  };

  const handleValidateSubmission = async (submission) => {
    const uuid = getSubmissionUUID(submission);

    if (!uuid) return;

    await fetchValidationResult(submission);
  };

  const handleDelete = (submission) => {
    setSubmissionToDelete(submission);
    setDeleteStatus("confirm");
  };

  const confirmDelete = async () => {
    if (!submissionToDelete) return;

    const uuid = getSubmissionUUID(submissionToDelete);
    if (!uuid) {
      setDeleteStatus("error");
      setDeleteError("Could not find submission UUID.");
      return;
    }

    setDeleteStatus("deleting");

    try {
      const response = await fetch(
        `${BASEURL}api/v1/submissions/${selectedForm}/${uuid}/delete/`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${sessionStorage.getItem("accessToken")}`,
          },
        },
      );

      const data = await response.json();

      if (!response.ok) {
        setDeleteStatus("error");
        setDeleteError(
          data?.message || data?.error || "Delete failed. Please try again.",
        );
        return;
      }

      setDeleteStatus("success");
      reloadSubmissions(true);

      // Auto close after 1.5s
      setTimeout(() => {
        setSubmissionToDelete(null);
        setDeleteStatus("idle");
      }, 1500);
    } catch (error) {
      console.error("Delete error:", error);
      setDeleteStatus("error");
      setDeleteError("Network error. Please try again.");
    }
  };

  const handleGenerateDPR = async () => {
    if (!dprEmail || !selectedPlan) return;
    setDprLoading(true);
    setDprNotification(null);
    try {
      const response = await fetch(`${BASEURL}api/v1/generate_dpr/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${sessionStorage.getItem("accessToken")}`,
        },
        body: JSON.stringify({
          plan_id: Number(selectedPlan),
          email_id: dprEmail,
          language: dprLanguage,
        }),
      });
      const data = await response.json();
      if (response.ok) {
        setDprNotification({
          type: "success",
          message: data.message || "DPR generation request sent successfully!",
        });
        setDprEmail("");
        setDprLanguage("en");
        setDprExpanded(false);
      } else {
        setDprNotification({
          type: "error",
          message: data.message || data.error || "Failed to send DPR request.",
        });
      }
    } catch (err) {
      console.error("DPR error:", err);
      setDprNotification({
        type: "error",
        message: "Network error. Please try again.",
      });
    } finally {
      setDprLoading(false);
      setTimeout(() => setDprNotification(null), 5000);
    }
  };

  const handleDprWorkflowUpdate = async (field, value, loadingKey = field) => {
    if (!selectedPlan) return;

    setDprWorkflowLoading(loadingKey);
    setDprWorkflowNotification(null);

    try {
      const response = await fetch(
        `${BASEURL}api/v1/dpr_data/${selectedPlan}/report-status/`,
        {
          method: "PATCH",
          headers: getHeaders(),
          body: JSON.stringify({ [field]: value }),
        },
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data?.message ||
            data?.error ||
            "Failed to update DPR workflow status.",
        );
      }

      setDprWorkflowStatus(data);
      setDprWorkflowMissing(false);
      setDprWorkflowNotification({
        type: "success",
        message: "DPR workflow status updated successfully.",
      });
    } catch (error) {
      console.error("DPR workflow update error:", error);
      setDprWorkflowNotification({
        type: "error",
        message: error.message || "Failed to update DPR workflow status.",
      });
    } finally {
      setDprWorkflowLoading("");
      setTimeout(() => setDprWorkflowNotification(null), 4000);
    }
  };

  const handlePlanStatusToggle = async (field, value, label) => {
    if (!selectedProject || !selectedPlan) return;

    setPlanReviewLoading(true);
    setPlanReviewNotification(null);

    try {
      const response = await fetch(
        `${BASEURL}api/v1/projects/${selectedProject}/watershed/plans/${selectedPlan}/`,
        {
          method: "PATCH",
          headers: getHeaders(),
          body: JSON.stringify({ [field]: value }),
        },
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data?.message || data?.error || `Failed to update ${label} status.`,
        );
      }

      setPlanDetails((prev) => ({
        ...prev,
        ...(data?.data || data),
        [field]: value,
      }));
      setPlanReviewNotification({
        type: "success",
        message: `${label} status updated.`,
      });
    } catch (error) {
      console.error("Plan review update error:", error);
      setPlanReviewNotification({
        type: "error",
        message: error.message || `Failed to update ${label} status.`,
      });
    } finally {
      setPlanReviewLoading(false);
      setTimeout(() => setPlanReviewNotification(null), 4000);
    }
  };

  const handleDprProgressToggle = (section) => {
  if (section.key === "moderated") {
    handlePlanStatusToggle(
      "is_dpr_reviewed",
      !planDetails?.is_dpr_reviewed,
      "Moderated"
    );
  }

  if (section.key === "completed") {
    handlePlanStatusToggle(
      "is_completed",
      !planDetails?.is_completed,
      "Completed"
    );
  }

  if (section.key === "submitted") {
  handleDprWorkflowUpdate(
    "status",
    nextDprSubmittedStatus,
    "submitted"
  );
}

};



  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white-50 to-purple-100 p-2">
      {/* Header */}
      <div className="max-w-7xl mx-auto mb-6">
        <div className="bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
         {/* Plan details ribbon */}
      <div className="px-6 py-3 bg-purple-50/70 backdrop-blur-sm border-b border-purple-100/80 flex items-center gap-8 flex-wrap">

        {/* Back button */}
        <button
          onClick={onBack}
          className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-purple-100 text-purple-700 hover:bg-purple-200 font-semibold text-sm transition-all shrink-0"
        >
          <ChevronLeft size={16} />
          Back
        </button>

        {/* Divider */}
        <div className="w-px h-8 bg-purple-200 shrink-0" />

        {[
          {
            label: "Plan ID",
            value: `#${planDetails?.id || planDetails?.plan_id || selectedPlan}`,
          },
          {
            label: "Plan Name",
            value: planDetails?.plan || selectedPlanName || "—",
          },
          {
            label: "Facilitator",
            value: planDetails?.facilitator_name || "—",
          },
          {
            label: "Village",
            value: planDetails?.village || "—",
          },
          {
            label: "Gram Panchayat",
            value:
              planDetails?.gram_panchayat || planDetails?.gp_name || "—",
          },
        ].map(({ label, value }) => (
          <div key={label} className="flex flex-col min-w-0">
            <span className="text-xs font-semibold text-purple-400 uppercase tracking-wider mb-0.5">
              {label}
            </span>

            <span className="text-sm font-bold text-slate-800 truncate max-w-[220px]">
              {value}
            </span>
          </div>
        ))}
         
      </div>

{/* DPR Status */}
<div className="mt-2 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm m-2">

  <div className="flex items-center gap-5">

    {/* DPR Status Heading */}
    <div className="flex items-center gap-2 min-w-[150px] shrink-0">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-purple-50">
        <FileText size={17} className="text-purple-600" />
      </div>

      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-purple-500">
          DPR PROGRESS
        </p>
        {/* <p className="text-xs text-slate-400">
          DPR progress
        </p> */}
      </div>
    </div>

    {/* Divider */}
    <div className="h-10 w-px shrink-0 bg-slate-200" />

    {/* Status Progress */}
    <div className="relative flex flex-1 items-start justify-between">

      {[
        {
          key: "moderated",
          label: "Moderated",
          completed: Boolean(planDetails?.is_dpr_reviewed),
        },
        {
          key: "completed",
          label: "Completed",
          completed: Boolean(planDetails?.is_completed),
        },
        {
          key: "submitted",
          label: "Submitted",
          completed: Boolean(isDprSubmitted),
        },
        // {
        //   key: "approved",
        //   label: "Approved",
        //   completed: Boolean(isDprApproved),
        // },
      ].map((section, index, sections) => {
        const isSelected = selectedStatusSection === section.key;
        const isGreen = section.completed || isSelected;

        return (
          <React.Fragment key={section.key}>

            {/* Step */}
            <div className="relative z-10 flex flex-1 flex-col items-center">

              <button
                type="button"
                onClick={() => {
                  handleStatusSectionClick(section.key);
                  handleDprProgressToggle(section);
                }}
                onDoubleClick={() =>
                  handleStatusSectionDoubleClick(section.key)
                }
                className={`flex h-12 w-12 items-center justify-center rounded-full border-2 transition-all duration-200 ${
                  isGreen
                    ? "border-emerald-500 bg-emerald-500 text-white shadow-md shadow-emerald-100"
                    : "border-slate-300 bg-slate-50 text-slate-500 hover:border-slate-400 hover:bg-slate-100"
                }`}
              >
                {section.completed ? (
                  <span className="text-lg font-bold">✓</span>
                ) : (
                  <span className="text-sm font-semibold">
                    {index + 1}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  handleStatusSectionClick(section.key);
                  handleDprProgressToggle(section);
                }}
                onDoubleClick={() =>
                  handleStatusSectionDoubleClick(section.key)
                }
                className={`mt-3 text-sm font-semibold transition-colors ${
                  isGreen
                    ? "text-emerald-600"
                    : "text-slate-700"
                }`}
              >
                {section.label}
              </button>

            </div>

            {/* Connector */}
            {index < sections.length - 1 && (
              <div
                className={`mt-6 h-0.5 flex-1 transition-colors duration-300 ${
                  sections[index + 1].completed
                    ? "bg-emerald-500"
                    : "bg-slate-300"
                }`}
              />
            )}

          </React.Fragment>
        );
      })}

    </div>
    <div className="h-10 w-px shrink-0 bg-slate-200" />

    {/* DPR Status */}
    <div className="flex flex-1 items-center justify-center">
      <div className="flex items-center justify-between w-full px-16">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-purple-500">
          DPR Status
        </p>

        <div
          className={`flex items-center gap-2 rounded-xl border px-8 py-3 transition-all ${
            isDprApproved || hasApprovedDemand
              ? "border-emerald-200 bg-emerald-50 text-emerald-600"
              : "border-slate-200 bg-slate-100 text-slate-500"
          }`}
        >
          <span className="text-lg">
            {isDprApproved || hasApprovedDemand ? "✓" : "○"}
          </span>

          <span className="text-sm font-semibold">
            Approved
          </span>
        </div>
      </div>
    </div>
  </div>

</div>
{/* Demand Status Summary */}
{isDprSubmitted && (
  <div className="mt-2 rounded-2xl border border-purple-200 bg-white px-5 py-4 shadow-sm m-2">
    <div className="flex items-center gap-4">

      {/* Heading */}
      <div className="flex items-center gap-2 min-w-[150px]">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-purple-50">
          <FileText size={17} className="text-purple-600" />
        </div>

        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-purple-500">
            Demand Status
          </p>
          <p className="text-xs text-slate-400">
            Demand count
          </p>
        </div>
      </div>

      {/* Divider */}
      <div className="h-10 w-px bg-slate-200" />

      {/* Pending */}
      <div className="flex flex-1 items-center justify-between rounded-xl border border-purple-100 bg-purple-50/60 px-5 py-3">
        <div className="flex items-center gap-3">
          <span className="h-2.5 w-2.5 rounded-full bg-purple-400" />

          <span className="text-sm font-semibold text-slate-700">
            Total Demands
          </span>
        </div>

        <span className="text-xl font-black text-purple-600">
          {demandStatusLoading ? "—" : demandStatusCounts.pending}
        </span>
      </div>
         {/* Submitted */}
      <div className="flex flex-1 items-center justify-between rounded-xl border border-blue-100 bg-blue-50/60 px-5 py-3">
        <div className="flex items-center gap-3">
          <span className="h-2.5 w-2.5 rounded-full bg-blue-500" />

          <span className="text-sm font-semibold text-slate-700">
            Submitted Demands
          </span>
        </div>

        <span className="text-xl font-black text-blue-600">
          {demandStatusLoading ? "—" : demandStatusCounts.submitted}
        </span>
      </div>


         {/* Approved */}
      <div className="flex flex-1 items-center justify-between rounded-xl border border-emerald-100 bg-emerald-50/60 px-5 py-3">
        <div className="flex items-center gap-3">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />

          <span className="text-sm font-semibold text-slate-700">
            Approved Demands
          </span>
        </div>

        <span className="text-xl font-black text-emerald-600">
          {demandStatusLoading ? "—" : demandStatusCounts.approved}
        </span>
      </div>

   
   

    </div>
  </div>
)}

          {/* Third row — DPR details */}
         <div className="px-8 py-3 border-t border-slate-100/80 bg-white">
             <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.18em] text-violet-500">
                    DPR Details
                  </p>
                </div>
              </div>

              <div className="mt-5">
                <div className="rounded-2xl border border-slate-200/80 bg-white/70 p-5 shadow-sm">
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => setDprExpanded(!dprExpanded)}
                      className={`flex items-center gap-2 px-5 py-2 rounded-xl font-semibold text-sm transition-all shrink-0 shadow-sm border ${
                        dprExpanded
                          ? "bg-violet-600 text-white border-violet-600 shadow-md"
                          : "bg-white/70 backdrop-blur-sm border-slate-200/80 text-slate-700 hover:border-violet-400 hover:text-violet-600"
                      }`}
                    >
                      <FileText size={15} />
                      Generate DPR
                      <ChevronDown
                        size={14}
                        className={`transition-transform duration-200 ${dprExpanded ? "rotate-180" : ""}`}
                      />
                    </button>

                    <div className="flex items-center gap-2 bg-white/60 backdrop-blur-sm border border-slate-200/80 rounded-xl px-4 py-2 text-sm shrink-0 shadow-sm">
                      <span className="text-slate-400 font-medium">Plan</span>
                      <span className="w-px h-4 bg-slate-200" />
                      <span className="font-bold text-slate-800 truncate max-w-[180px]">
                        {selectedPlanName}
                      </span>
                      <span className="w-px h-4 bg-slate-200" />
                      <span className="text-xs font-bold text-violet-600 bg-violet-50 px-2 py-0.5 rounded-md">
                        #{selectedPlan}
                      </span>
                    </div>
                  </div>

                  {dprExpanded && (
                    <div className="mt-4 flex flex-col gap-3 animate-in fade-in slide-in-from-left-2 duration-200 sm:flex-row sm:items-center">
                      <div className="relative flex-1">
                        <Mail
                          size={15}
                          className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                        />
                        <input
                          type="email"
                          placeholder="Enter email address to receive the DPR..."
                          value={dprEmail}
                          onChange={(e) => setDprEmail(e.target.value)}
                          onKeyDown={(e) =>
                            e.key === "Enter" && handleGenerateDPR()
                          }
                          className="pl-10 pr-4 py-2.5 w-full border border-slate-200/80 rounded-xl bg-white/60 backdrop-blur-sm placeholder-slate-400 focus:bg-white/90 focus:border-violet-400 focus:ring-2 focus:ring-violet-100 focus:outline-none transition-all text-sm shadow-sm"
                        />
                      </div>

                      <div className="relative shrink-0 min-w-[140px]">
                        <select
                          value={dprLanguage}
                          onChange={(e) => setDprLanguage(e.target.value)}
                          className="px-4 pr-10 py-2.5 w-full border border-slate-200/80 rounded-xl bg-white/60 backdrop-blur-sm focus:bg-white/90 focus:border-violet-400 focus:ring-2 focus:ring-violet-100 focus:outline-none transition-all text-sm font-medium text-slate-700 shadow-sm cursor-pointer"
                        >
                          {Object.entries(LANGUAGE_MAP).map(([key, val]) => (
                            <option key={key} value={key}>
                              {val}
                            </option>
                          ))}
                        </select>
                      </div>

                      <button
                        onClick={handleGenerateDPR}
                        disabled={!dprEmail || dprLoading}
                        className="flex items-center justify-center gap-2 px-5 py-2.5 bg-gradient-to-r from-violet-600 to-purple-600 text-white rounded-xl font-semibold text-sm shadow-md hover:shadow-lg hover:from-violet-700 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none transition-all shrink-0"
                      >
                        {dprLoading ? (
                          <>
                            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            Sending...
                          </>
                        ) : (
                          <>
                            <Send size={14} />
                            Send Request
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>

                {dprWorkflowMissing && (
                  <div className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
                    DPR report has not been generated for this plan yet.
                  </div>
                )}

                {dprWorkflowNotification && (
                  <div
                    className={`mt-4 flex items-center gap-2 rounded-xl px-4 py-3 text-sm ${
                      dprWorkflowNotification.type === "success"
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-red-50 text-red-700"
                    }`}
                  >
                    <CheckCircle2 size={16} className="shrink-0" />
                    <span>{dprWorkflowNotification.message}</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Floating toast notification */}
      {dprNotification && (
        <div
          className={`fixed top-6 right-6 z-[9999] flex items-start gap-3 px-5 py-4 rounded-2xl shadow-2xl border backdrop-blur-md max-w-sm transition-all animate-in fade-in slide-in-from-top-3 duration-300 ${
            dprNotification.type === "success"
              ? "bg-emerald-50/90 border-emerald-200 text-emerald-900"
              : "bg-red-50/90 border-red-200 text-red-900"
          }`}
        >
          <div
            className={`mt-0.5 w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
              dprNotification.type === "success"
                ? "bg-emerald-500"
                : "bg-red-500"
            }`}
          >
            {dprNotification.type === "success" ? (
              <svg
                className="w-3 h-3 text-white"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={3}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M5 13l4 4L19 7"
                />
              </svg>
            ) : (
              <svg
                className="w-3 h-3 text-white"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={3}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-bold text-sm">
              {dprNotification.type === "success"
                ? "Request Sent!"
                : "Request Failed"}
            </p>
            <p className="text-sm mt-0.5 opacity-80">
              {dprNotification.message}
            </p>
          </div>
          <button
            onClick={() => setDprNotification(null)}
            className="shrink-0 opacity-50 hover:opacity-100 transition-opacity"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>
      )}

      {/* Modal for viewing/editing submission */}
      {selectedSubmission && surveyModel && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-6 z-50">
          <div className="bg-white rounded-2xl shadow-2xl max-w-5xl w-full max-h-[90vh] overflow-hidden relative">
            {/* Header */}
            <div className="bg-gradient-to-r from-purple-600 to-blue-600 text-white p-6 flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-black">
                  {isEditing ? "Edit Submission" : "View Submission"}
                </h2>
                <p className="text-purple-100 text-sm mt-1">
                  Submitted:{" "}
                  {formatToIST(getSubmissionDate(selectedSubmission))}
                </p>
              </div>
              <button
                onClick={() => {
                  setSelectedSubmission(null);
                  setSurveyModel(null);
                  setSaveStatus("idle");
                  setSaveError("");
                }}
                className="text-white hover:bg-white/20 rounded-lg p-2 transition-all"
              >
                <svg
                  className="w-6 h-6"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>

            {/* Survey content */}
            <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
              <Survey model={surveyModel} />
            </div>

            {/* Status overlay — covers form during save/success/error */}
            {saveStatus !== "idle" && (
              <div className="absolute inset-0 bg-white/95 backdrop-blur-sm flex items-center justify-center rounded-2xl z-10">
                {saveStatus === "saving" && (
                  <div className="text-center">
                    <div className="w-16 h-16 border-4 border-purple-200 border-t-purple-600 rounded-full animate-spin mx-auto mb-4" />
                    <p className="text-lg font-bold text-slate-700">
                      Saving changes...
                    </p>
                    <p className="text-sm text-slate-500 mt-1">Please wait</p>
                  </div>
                )}

                {saveStatus === "success" && (
                  <div className="text-center">
                    <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <svg
                        className="w-8 h-8 text-emerald-600"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2.5}
                          d="M5 13l4 4L19 7"
                        />
                      </svg>
                    </div>
                    <p className="text-lg font-bold text-slate-700">
                      Saved successfully!
                    </p>
                  </div>
                )}

                {saveStatus === "error" && (
                  <div className="text-center max-w-sm">
                    <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <svg
                        className="w-8 h-8 text-red-600"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2.5}
                          d="M6 18L18 6M6 6l12 12"
                        />
                      </svg>
                    </div>
                    <p className="text-lg font-bold text-slate-700">
                      Save failed
                    </p>
                    <p className="text-sm text-red-600 mt-1 mb-5">
                      {saveError}
                    </p>
                    <button
                      onClick={() => {
                        setSaveStatus("idle");
                        setSaveError("");
                      }}
                      className="px-6 py-2.5 bg-purple-600 text-white rounded-xl font-semibold text-sm hover:bg-purple-700 transition-all"
                    >
                      Go back
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Delete confirmation / status modal */}
      {submissionToDelete && deleteStatus !== "idle" && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-6 z-50">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            {/* Header */}
            <div className="bg-gradient-to-r from-rose-600 to-red-600 text-white p-6 flex items-center justify-between">
              <h2 className="text-xl font-black">Delete Submission</h2>
              {/* Only show close on confirm/error, not while deleting */}
              {deleteStatus !== "deleting" && deleteStatus !== "success" && (
                <button
                  onClick={() => {
                    setSubmissionToDelete(null);
                    setDeleteStatus("idle");
                    setDeleteError("");
                  }}
                  className="text-white hover:bg-white/20 rounded-lg p-2 transition-all"
                >
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              )}
            </div>

            <div className="p-8 text-center">
              {/* Confirm state */}
              {deleteStatus === "confirm" && (
                <>
                  <div className="w-16 h-16 bg-rose-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Trash2 className="w-8 h-8 text-rose-600" />
                  </div>
                  <p className="text-lg font-bold text-slate-800 mb-2">
                    Are you sure?
                  </p>
                  <p className="text-sm text-slate-500 mb-6">
                    This submission will be permanently deleted and cannot be
                    recovered.
                  </p>
                  <div className="flex gap-3 justify-center">
                    <button
                      onClick={() => {
                        setSubmissionToDelete(null);
                        setDeleteStatus("idle");
                        setDeleteError("");
                      }}
                      className="px-6 py-2.5 bg-slate-100 text-slate-700 rounded-xl font-semibold text-sm hover:bg-slate-200 transition-all"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={confirmDelete}
                      className="px-6 py-2.5 bg-rose-600 text-white rounded-xl font-semibold text-sm hover:bg-rose-700 transition-all"
                    >
                      Yes, delete it
                    </button>
                  </div>
                </>
              )}

              {/* Deleting state */}
              {deleteStatus === "deleting" && (
                <>
                  <div className="w-16 h-16 border-4 border-rose-200 border-t-rose-600 rounded-full animate-spin mx-auto mb-4" />
                  <p className="text-lg font-bold text-slate-700">
                    Deleting...
                  </p>
                  <p className="text-sm text-slate-500 mt-1">Please wait</p>
                </>
              )}

              {/* Success state */}
              {deleteStatus === "success" && (
                <>
                  <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <svg
                      className="w-8 h-8 text-emerald-600"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2.5}
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                  </div>
                  <p className="text-lg font-bold text-slate-700">
                    Deleted successfully!
                  </p>
                </>
              )}

              {/* Error state */}
              {deleteStatus === "error" && (
                <>
                  <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <svg
                      className="w-8 h-8 text-red-600"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2.5}
                        d="M6 18L18 6M6 6l12 12"
                      />
                    </svg>
                  </div>
                  <p className="text-lg font-bold text-slate-700">
                    Delete failed
                  </p>
                  <p className="text-sm text-red-600 mt-1 mb-5">
                    {deleteError}
                  </p>
                  <button
                    onClick={() => {
                      setDeleteStatus("confirm");
                      setDeleteError("");
                    }}
                    className="px-6 py-2.5 bg-purple-600 text-white rounded-xl font-semibold text-sm hover:bg-purple-700 transition-all"
                  >
                    Try again
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Map View or Card View */}
      <div className="max-w-7xl mx-auto">
        {viewMode === "map" ? (
          /* Map View */
          <div className="bg-white rounded-2xl shadow-xl border-2 border-slate-200 overflow-hidden">
            {/* Map Stats Header */}
            <div className="bg-gradient-to-r from-purple-50 to-blue-50 p-4 border-b-2 border-slate-200 flex items-center justify-between">
              <div className="flex gap-6">
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded-full bg-amber-400 border-2 border-amber-600"></div>
                  <span className="text-sm font-bold text-slate-700">
                    {filteredSubmissions.filter((s) => !s._moderated).length}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded-full bg-green-400 border-2 border-green-600"></div>
                  <span className="text-sm font-bold text-slate-700">
                    {filteredSubmissions.filter((s) => s._moderated).length}{" "}
                    Moderated
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-purple-600">
                    Total: {filteredSubmissions.length} submissions
                  </span>
                </div>
              </div>
            </div>

            {/* Map Container */}
            <div className="relative">
              <div
                ref={mapElement}
                className="w-full h-[calc(100vh-280px)] min-h-[600px]"
              />
              {/* Popup container */}
              <div
                ref={popupRef}
                className="absolute z-[1000] pointer-events-auto"
                style={{ display: "none" }}
              />

              {/* No submissions popup - small centered popup */}
              {filteredSubmissions.length === 0 && (
                <div className="absolute top-8 left-1/2 transform -translate-x-1/2 z-10">
                  <div className="bg-white rounded-xl shadow-2xl border-2 border-slate-300 p-6 min-w-[320px]">
                    <div className="text-center">
                      <div className="bg-slate-100 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-3">
                        <MapIcon className="w-8 h-8 text-slate-400" />
                      </div>
                      <h3 className="text-lg font-black text-slate-700 mb-2">
                        No Submissions Found
                      </h3>
                      <p className="text-sm text-slate-500">
                        {searchTerm || moderationFilter !== "all"
                          ? "No submissions match your filters."
                          : "No submissions available."}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* Card View */
          <>
            <div className="mb-4 rounded-2xl border border-slate-200 bg-white/80 px-6 py-4 shadow-sm">
              <div className="flex items-center justify-between gap-4">
                <div>
                  {/* <p className="text-xs font-semibold uppercase tracking-[0.18em] text-purple-500">
                    Submissions
                  </p> */}
                  <div className="flex items-center gap-3 w-full">
              <span className="text-purple-700 text-xs font-bold uppercase tracking-wider shrink-0">
                Form
              </span>
              <div className="min-w-[260px] max-w-[420px] flex-1">
                <Select
                  styles={{
                    ...selectStyles,
                    control: (base, state) => ({
                      ...selectStyles.control(base, state),
                      minHeight: "42px",
                      backgroundColor: "rgba(255,255,255,0.95)",
                      borderColor: state.isFocused ? "#c7d2fe" : "#bfdbfe",
                      boxShadow: state.isFocused
                        ? "0 0 0 3px rgba(255,255,255,0.15)"
                        : "none",
                    }),
                    menu: (base) => ({
                      ...selectStyles.menu(base),
                      zIndex: 80,
                    }),
                  }}
                  options={groupedFormOptions}
                  value={groupedFormOptions
                    .flatMap((group) => group.options)
                    .find((option) => option.value === selectedForm)}
                  onChange={(opt) => onFormChange(opt?.value || "")}
                  formatOptionLabel={({ form, label }, { context }) => {
                    if (context === "value") {
                      return (
                        <span className="font-semibold text-slate-800">
                          {label}
                        </span>
                      );
                    }

                    return (
                      <div className="py-0.5">
                        <div className="font-semibold text-slate-800 text-sm leading-snug">
                          {label}
                        </div>

                        {form && (
                          <div className="flex flex-wrap gap-x-3 gap-y-0.5 mt-1">
                            {/* <span className="flex items-center gap-1 text-xs text-slate-500">
                              Total Submissions:{" "}
                              {formCountsLoading
                                ? "Loading..."
                                : (formCounts[form.name] ?? 0)}
                            </span> */}
                          </div>
                        )}
                      </div>
                    );
                  }}
                  isSearchable
                  placeholder="Switch form..."
                />
              </div>

            {/* Search — expands to fill remaining space */}
              <div className="relative flex-1 min-w-[250px] max-w-[500px]">
                <Search
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                size={15}
              />
              <input
                type="text"
                placeholder="Search submissions..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 pr-4 py-2.5 w-full border border-slate-200/80 rounded-xl bg-white/60 backdrop-blur-sm placeholder-slate-400 focus:bg-white/90 focus:border-purple-400 focus:ring-2 focus:ring-purple-100 focus:outline-none transition-all text-sm shadow-sm"
              />
            </div>

            {/* Moderation filter — pinned to right */}
            <div className="relative shrink-0 ml-auto">
              <Filter
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                size={15}
              />
              <select
                value={moderationFilter}
                onChange={(e) => setModerationFilter(e.target.value)}
                className="pl-10 pr-10 py-2.5 border border-slate-200/80 rounded-xl bg-white/60 backdrop-blur-sm focus:bg-white/90 focus:border-purple-400 focus:ring-2 focus:ring-purple-100 focus:outline-none transition-all text-sm font-medium text-slate-700 appearance-none shadow-sm cursor-pointer"
              >
                <option value="all">All Submissions</option>
                <option value="moderated">Moderated</option>
                <option value="not-moderated">Pending</option>
              </select>
            </div>
            </div>
                </div>
                {/* <div className="text-sm font-semibold text-slate-500 ml-auto">
                  {filteredSubmissions.length} total
                </div> */}
                      {/* Submission counts pushed to the right */}
                <div className="ml-auto flex items-center gap-4 shrink-0">
                  {/* <span className="flex items-center gap-1.5 text-xs font-semibold text-purple-600">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block" />
                    {filteredSubmissions.filter((s) => !s._moderated).length}
                  </span> */}
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-purple-600">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 inline-block" />
                    {filteredSubmissions.filter((s) => s._moderated).length}{" "}
                    Moderated
                  </span>
                </div>
                           <div className="ml-auto flex bg-white/70 backdrop-blur-sm border border-slate-200/80 rounded-xl p-1 shrink-0 shadow-sm">
              <button
                onClick={() => setViewMode("card")}
                className={`px-5 py-2 rounded-lg font-semibold text-sm transition-all flex items-center gap-2 ${
                  viewMode === "card"
                    ? "bg-purple-600 text-white shadow-md"
                    : "text-slate-500 hover:text-slate-700 hover:bg-white/80"
                }`}
              >
                <Grid size={15} />
                Card
              </button>
              <button
                onClick={() => setViewMode("map")}
                className={`px-5 py-2 rounded-lg font-semibold text-sm transition-all flex items-center gap-2 ${
                  viewMode === "map"
                    ? "bg-purple-600 text-white shadow-md"
                    : "text-slate-500 hover:text-slate-700 hover:bg-white/80"
                }`}
              >
                <MapIcon size={15} />
                Map
              </button>
            </div>
                
              </div>
            </div>
            {filteredSubmissions.length === 0 ? (
              <div className="bg-white rounded-2xl shadow-xl border-2 border-slate-200 p-16 text-center">
                <div className="text-slate-300 mb-6">
                  <svg
                    className="w-32 h-32 mx-auto"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.5}
                      d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                    />
                  </svg>
                </div>
                <h3 className="text-2xl font-black text-slate-700 mb-3">
                  No Submissions Found
                </h3>
                <p className="text-slate-500 text-lg">
                  {searchTerm || moderationFilter !== "all"
                    ? "No submissions match your filters."
                    : "No submissions available."}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredSubmissions.map((submission) => {
                  
                  const displayFields = CARD_DISPLAY_FIELDS[selectedForm] || [];
                  const uuid = getSubmissionUUID(submission);
                  const isDuplicate = duplicateSubmissionIds.has(uuid);
                  const isModerated = submission._moderated === true;

                  return (
                    <div
                      key={uuid}
                      className={`relative rounded-2xl border bg-white shadow-sm transition-all
                          ${
                            isDuplicate
                              ? "border-red-300 bg-red-50/40"
                              : "border-slate-200"
                          }
                        `}                   
                        >
                      {/* Left accent stripe */}
                     <div
                          className={`absolute left-0 top-0 bottom-0 w-1 ${
                            isDuplicate
                              ? "bg-red-500"
                              : isModerated
                              ? "bg-emerald-400"
                              : "bg-amber-400"
                          }`}
                        />

                      <div className="pl-6 pr-5 pt-4 pb-0">
                        {/* Top row: status badge + date */}
                        <div className="flex items-center justify-between mb-4">
                          <span
                            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ring-1 ${
                              isModerated
                                ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                                : "bg-amber-50 text-amber-700 ring-amber-200"
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                isModerated ? "bg-emerald-500" : "bg-amber-400"
                              }`}
                            />
                            {isModerated ? "Moderated" : ""}
                          </span>

                             {/* Duplicate badge */}
                              {isDuplicate && (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-red-500 text-white shadow-sm">
                                  <span>⚠</span>
                                  Duplicate Entry
                                </span>
                              )}

                          <div className="flex items-center gap-1.5 text-xs text-slate-400 font-medium">
                            <Calendar size={12} />
                            {formatToIST(getSubmissionDate(submission))}
                          </div>
                        </div>

                        {/* Dynamic data fields */}
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-3 mb-4">
                          {/* {displayFields.map((field) => (
                            <div key={field.key} className="min-w-0">
                              <div className="text-xs text-slate-400 font-medium mb-0.5 truncate">
                                {field.label}
                              </div>
                              <div className="text-sm font-semibold text-slate-800 truncate">
                                {getFieldValue(submission, field.key)}
                              </div>
                            </div>
                          ))} */}

                          {displayFields
                            .map((field) => ({
                              field,
                              value: getFieldValue(submission, field.key),
                            }))
                            .filter(({ field, value }) => {
                              // Hide Beneficiary_Name based on form-specific rules
                              if (
                                field.key === "Beneficiary_Name" ||
                                field.key === "beneficiary_name" ||
                                field.key === "Beneficiary_name" ||
                                field.label
                                  ?.toLowerCase()
                                  .includes("beneficiary's name") ||
                                field.label
                                  ?.toLowerCase()
                                  .includes("beneficiary name")
                              ) {
                                if (
                                  shouldHideBeneficiaryName(
                                    selectedForm,
                                    submission,
                                  )
                                )
                                  return false;
                              }

                              return true;
                            })
                            .map(({ field, value }) => {
                              const isBlank =
                                value === "-" ||
                                value === null ||
                                value === undefined ||
                                value === "";
                              return (
                                <div key={field.key} className="min-w-0">
                                  <div className="text-xs text-slate-400 font-medium mb-0.5 truncate">
                                    {field.label}
                                  </div>
                                  <div className="text-sm font-semibold text-slate-800 truncate min-h-[1.25rem]">
                                    {isBlank ? "" : value}
                                  </div>
                                </div>
                              );
                            })}
                        </div>
                      </div>

                      {validationResults[uuid] && (
                        <div className="pl-6 pr-5 pt-3 border-t">
                          <div className="flex items-center justify-between mb-2">
                            <div className="text-xs font-semibold text-slate-400">
                              Site Validation
                            </div>
                            <span
                              className={`px-2 py-1 text-xs rounded-md font-bold ${
                                validationResults[uuid].finalDecision ===
                                "Recommended"
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-red-50 text-red-700"
                              }`}
                            >
                              {validationResults[uuid].finalDecision}
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {Object.entries(
                              validationResults[uuid].parameters,
                            ).map(([param, category]) => (
                              <span
                                key={param}
                                className={`px-2 py-1 text-xs rounded-md font-semibold ${
                                  category === "accepted"
                                    ? "bg-emerald-50 text-emerald-700"
                                    : category === "partially_accepted"
                                      ? "bg-amber-50 text-amber-700"
                                      : "bg-red-50 text-red-700"
                                }`}
                              >
                                {param} → {category.replace("_", " ")}
                              </span>
                            ))}
                          </div>
                          <span className="text-xs font-semibold text-red-700 bg-red-50 px-2 py-1 inline-block mt-3 mb-4">
                            Note:- The datasets against which we are checking
                            can be incorrect too, so the request is to go with
                            what the community says in terms of the suitability
                            of the location.
                          </span>
                          <p className="text-sm font-semibold text-slate-800 truncate">
                            Click{" "}
                            <a
                              href="https://docs.google.com/spreadsheets/d/1lOoMKZG9w829PJl8TjFiWls8mDPiqiz_/edit?usp=sharing&ouid=100439018297069018549&rtpof=true&sd=true"
                              className="text-blue-600"
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              here
                            </a>{" "}
                            to read the rules
                          </p>
                        </div>
                      )}
                      {/* Bottom action bar */}
                      <div className="flex items-center justify-end gap-2 px-5 py-3 border-t border-slate-100 bg-slate-50/60">
                        <button
                          onClick={() => handleViewSubmission(submission)}
                          disabled={formTemplateLoading}
                          className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-purple-600 bg-purple-50 hover:bg-purple-100 rounded-lg transition-all"
                        >
                          <Eye size={13} />
                          View
                        </button>

                        {showActions && (
                          <>
                            <button
                              onClick={() => handleEditSubmission(submission)}
                              className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-sky-600 bg-sky-50 hover:bg-sky-100 rounded-lg transition-all"
                            >
                              <Pencil size={13} />
                              Edit
                            </button>

                            {[
                              "Waterbody",
                              "Groundwater",
                              "Agri",
                              "Agri Maintenance",
                              "GroundWater Maintenance",
                              "Surface Water Body Maintenance",
                              "Surface Water Body Remotely Sensed Maintenance",
                              "Well",
                            ].includes(selectedForm) && (
                              <button
                                onClick={() =>
                                  handleValidateSubmission(submission)
                                }
                                disabled={validationLoading[uuid]}
                                className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-violet-600 bg-violet-50 hover:bg-violet-100 rounded-lg transition-all disabled:opacity-60"
                              >
                                {validationLoading[uuid] ? (
                                  <>
                                    <div className="w-3 h-3 border-2 border-violet-400 border-t-transparent rounded-full animate-spin"></div>
                                    Validating...
                                  </>
                                ) : (
                                  <>Validate</>
                                )}
                              </button>
                            )}

                            <button
                              onClick={() => handleDelete(submission)}
                              className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-rose-500 bg-rose-50 hover:bg-rose-100 rounded-lg transition-all"
                            >
                              <Trash2 size={13} />
                              Delete
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* Pagination - only show in card view */}
        {viewMode === "card" && submissions.length > 0 && totalPages > 1 && (
          <div className="flex justify-center gap-2 mt-8">
            <button
              disabled={page === 1}
              onClick={() => fetchSubmissions(page - 1)}
              className="px-5 py-2.5 bg-white border-2 border-slate-300 rounded-xl disabled:opacity-50 hover:bg-slate-50 font-bold transition-all shadow-md"
            >
              Previous
            </button>

            {[...Array(totalPages)].map((_, i) => (
              <button
                key={i}
                onClick={() => fetchSubmissions(i + 1)}
                className={`px-5 py-2.5 rounded-xl font-bold transition-all shadow-md ${
                  page === i + 1
                    ? "bg-gradient-to-r from-purple-600 to-blue-600 text-white"
                    : "bg-white border-2 border-slate-300 hover:bg-slate-50"
                }`}
              >
                {i + 1}
              </button>
            ))}

            <button
              disabled={page === totalPages}
              onClick={() => fetchSubmissions(page + 1)}
              className="px-5 py-2.5 bg-white border-2 border-slate-300 rounded-xl disabled:opacity-50 hover:bg-slate-50 font-bold transition-all shadow-md"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

const ModerationTabsPage = ({
  activeTab,
  setActiveTab,
  isSuperAdmin,
  user,
  selectedForm,
  selectedPlan,
  selectedPlanName,
  selectedProject,
  onFormChange,
  onBack,
}) => {
    const [demandsCache, setDemandsCache] = useState({});

  return (
    <div className="min-h-screen bg-[#f8faf9] p-6 mt-5">

      {/* Tabs */}
      <div className="max-w-7xl mx-auto mt-6 mb-4">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200/80 p-2 flex gap-2">

          <button
            type="button"
            onClick={() => setActiveTab("moderation")}
            className={`flex-1 py-3 px-6 rounded-xl font-semibold text-sm transition-all ${
              activeTab === "moderation"
                ? "bg-emerald-700 text-white shadow-sm"
                : "text-gray-600 hover:bg-emerald-50 hover:text-emerald-800"
            }`}
          >
            Moderate DPRs
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("demand")}
            className={`flex-1 py-3 px-6 rounded-xl font-semibold text-sm transition-all ${
              activeTab === "demand"
                ? "bg-emerald-700 text-white shadow-sm"
                : "text-gray-600 hover:bg-emerald-50 hover:text-emerald-800"
            }`}
          >
            Update Demand status post GP approval
          </button>

        </div>
      </div>

      {/* Tab Content */}
      {activeTab === "moderation" ? (
        <FormViewPage
          isSuperAdmin={isSuperAdmin}
          user={user}
          selectedForm={selectedForm}
          selectedPlan={selectedPlan}
          selectedPlanName={selectedPlanName}
          selectedProject={selectedProject}
          onFormChange={onFormChange}
          onBack={onBack}
        />
      ) : (
        <DemandDashboard
          isSuperAdmin={isSuperAdmin}
          selectedProject={selectedProject}
          selectedPlan={selectedPlan}
          planDetails={{
            plan_id: selectedPlan,
            plan: selectedPlanName,
          }}
          onBack={onBack}
          demandsCache={demandsCache}
          setDemandsCache={setDemandsCache}
        />
      )}
    </div>
  );
};
// Main Component
const Moderation = () => {
const [currentPage, setCurrentPage] = useState(() => {
  return sessionStorage.getItem("moderationCurrentPage") || "selection";
});

useEffect(() => {
  sessionStorage.setItem("moderationCurrentPage", currentPage);
}, [currentPage]);


  const [selectedOrg, setSelectedOrg] = useState("");
  const [selectedProject, setSelectedProject] = useState("");
  const [selectedPlan, setSelectedPlan] = useState("");
  const [selectedForm, setSelectedForm] = useState("");
  const [selectedPlanName, setSelectedPlanName] = useState("");
  const [activeTab, setActiveTab] = useState("moderation");
  
  const [isSuperAdmin, setIsSuperAdmin] = useState(() => {
    try {
      const sessionUser = JSON.parse(
        sessionStorage.getItem("currentUser") || "{}",
      );
      return !!sessionUser?.user?.is_superadmin;
    } catch {
      return false;
    }
  });
  const [currentUser, setCurrentUser] = useState({});
  const [userId, setUserId] = useState(null);

  useEffect(() => {
    const syncRole = () => {
      const sessionUser = JSON.parse(
        sessionStorage.getItem("currentUser") || "{}",
      );
      const user = sessionUser.user || {};
      setCurrentUser(user);
      setIsSuperAdmin(!!user.is_superadmin);
      setUserId(user.id);
    };

    syncRole();
    window.addEventListener("storage", syncRole);
    return () => window.removeEventListener("storage", syncRole);
  }, []);

  useEffect(() => {
    setSelectedOrg("");
    setSelectedProject("");
    setSelectedPlan("");
    setSelectedForm("");
    setSelectedPlanName("");
    setActiveTab("moderation");
    setCurrentPage("selection");
  }, [userId]);

  const handleLoadSubmissions = (project, plan, form, planName) => {
    setSelectedProject(project);
    setSelectedPlan(plan);
    setSelectedForm(form);
    setSelectedPlanName(planName);
    setActiveTab("moderation");
    setCurrentPage("forms");
  };

  const handleBack = () => {
    setCurrentPage("selection");
  };

  const handleFormChange = (form) => {
    setSelectedForm(form);
  };

return currentPage === "selection" ? (
  <SelectionPage
    isSuperAdmin={isSuperAdmin}
    user={currentUser}
    onLoadSubmissions={handleLoadSubmissions}
    selectedOrg={selectedOrg}
    setSelectedOrg={setSelectedOrg}
    selectedProject={selectedProject}
    setSelectedProject={setSelectedProject}
    initialProject={selectedProject}
    initialPlan={selectedPlan}
    initialForm={selectedForm}
    initialOrg={selectedOrg}
  />
) : (
  <ModerationTabsPage
    activeTab={activeTab}
    setActiveTab={setActiveTab}
    isSuperAdmin={isSuperAdmin}
    user={currentUser}
    selectedForm={selectedForm}
    selectedPlan={selectedPlan}
    selectedPlanName={selectedPlanName}
    selectedProject={selectedProject}
    onFormChange={handleFormChange}
    onBack={handleBack}
  />
);
};

export default Moderation;
