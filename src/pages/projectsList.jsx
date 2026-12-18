import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Alert, Dialog, DialogContent, Popover, Snackbar } from "@mui/material";
import {
  Building2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Edit2,
  FileText,
  FolderKanban,
  Globe,
  Layers,
  Plus,
  Search,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import * as XLSX from "xlsx";
import { saveAs } from "file-saver";
import ProjectMemberRegistration from "./ProjectMemberRegistration";
import { SelectField } from "./locationFields";

const APP_TYPE_OPTIONS = [
  { value: "plantation", label: "Plantations" },
  { value: "watershed", label: "Watershed Planning" },
  { value: "waterbody", label: "Waterbody Rejuvenation" },
  { value: "community_engagement", label: "Community Engagement" },
];

const APP_TYPE_STYLES = {
  plantation: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  watershed: "bg-sky-50 text-sky-700 ring-sky-200",
  waterbody: "bg-cyan-50 text-cyan-700 ring-cyan-200",
  community_engagement: "bg-amber-50 text-amber-700 ring-amber-200",
};

const normalizeName = (str) =>
  str
    ? str
        .toLowerCase()
        .split(" ")
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(" ")
    : "";

const ProjectsList = ({ currentUser }) => {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(false);
  const [plans, setPlans] = useState([]);
  const [selectedProjectForPlans, setSelectedProjectForPlans] = useState("");
  const [loadingPlans, setLoadingPlans] = useState(false);
  const [disabledProjectsApi, setDisabledProjectsApi] = useState([]);
  const [selectedState, setSelectedState] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");
  const [selectedAppType, setSelectedAppType] = useState("");
  const [selectedOrganization, setSelectedOrganization] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [statesList, setStatesList] = useState([]);
  const [districtsCache, setDistrictsCache] = useState({});
  const [blocksCache, setBlocksCache] = useState({});
  const [openAddMemberModal, setOpenAddMemberModal] = useState(false);
  const [selectedProject, setSelectedProject] = useState(null);
  const [compactProjects, setCompactProjects] = useState(false);
  const [activeTab, setActiveTab] = useState("projects");

  const location = useLocation();
  const isStandalone = location.pathname === "/projectsList";
  const currentPageFromState = location.state?.currentPage;
  const [page, setPage] = useState(currentPageFromState || 1);
  const rowsPerPage = 5;

  const [exportAnchorEl, setExportAnchorEl] = useState(null);
  const [exportScope, setExportScope] = useState("project");
  const [exportStatus, setExportStatus] = useState("completed");
  const [exportMessage, setExportMessage] = useState("");

  const selectedProjectObj = projects.find(
    (p) => String(p.id) === String(selectedProjectForPlans)
  );

  const navigate = useNavigate();
  const selectedProjectId = location.state?.selectedProjectId;

  // fetch projects
  useEffect(() => {
    const fetchProjects = async () => {
      try {
        setLoading(true);
        const token = sessionStorage.getItem("accessToken");
        const response = await fetch(
          `${process.env.REACT_APP_BASEURL}api/v1/projects/`,
          {
            method: "GET",
            headers: {
              "Content-Type": "application/json",
              "ngrok-skip-browser-warning": "420",
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!response.ok)
          throw new Error(`HTTP error! Status: ${response.status}`);

        const data = await response.json();

        const statesResponse = await fetch(
          `${process.env.REACT_APP_BASEURL}/api/v1/get_states/`
        );
        const statesData = await statesResponse.json();

        const stateMap = {};
        (statesData.states || []).forEach((s) => {
          stateMap[String(s.id)] = s.state_name;
        });

        const updatedProjects = (Array.isArray(data) ? data : [])
          .map((p) => ({
            ...p,
            state_name:
              p.state_soi_name ||
              p.state_name ||
              stateMap[String(p.state)] ||
              "Unknown State",
          }))
          .sort((a, b) => (a.name || "").localeCompare(b.name || ""));

        setProjects(updatedProjects);
      } catch (err) {
        console.error("Error fetching projects:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchProjects();
  }, []);

  // fetch disabled projects
  useEffect(() => {
    const fetchDisabledProjects = async () => {
      try {
        const token = sessionStorage.getItem("accessToken");
        const res = await fetch(
          `${process.env.REACT_APP_BASEURL}api/v1/projects/disabled/`,
          {
            method: "GET",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!res.ok) throw new Error("Failed to fetch disabled projects");

        const data = await res.json();
        setDisabledProjectsApi(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error("Error fetching disabled projects:", err);
      }
    };

    fetchDisabledProjects();
  }, []);

  useEffect(() => {
    setPage(1);
  }, [
    selectedState,
    selectedStatus,
    selectedAppType,
    selectedOrganization,
    searchQuery,
  ]);

  useEffect(() => {
    const fetchStates = async () => {
      try {
        const token = sessionStorage.getItem("accessToken");
        const res = await fetch(
          `${process.env.REACT_APP_BASEURL}/api/v1/get_states/`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        const data = await res.json();
        setStatesList(data.states || data.results || []);
      } catch (err) {
        console.error(err);
      }
    };
    fetchStates();
  }, []);

  const fetchDistricts = useCallback(async (stateCode) => {
    try {
      const res = await fetch(
        `${process.env.REACT_APP_BASEURL}/api/v1/get_districts/${stateCode}/`,
        { headers: { "content-type": "application/json" } }
      );
      const data = await res.json();
      const districts = (data.districts || []).map((d) => ({
        ...d,
        district_name: normalizeName(d.district_name),
      }));
      setDistrictsCache((prev) =>
        prev[stateCode] ? prev : { ...prev, [stateCode]: districts }
      );
    } catch (err) {
      console.error(err);
    }
  }, []);

  const getDistrictName = (stateCode, districtCode) => {
    const districts = districtsCache[stateCode] || [];
    return (
      districts.find((d) => String(d.id) === String(districtCode))
        ?.district_name || "Unknown District"
    );
  };

  const getStateName = (stateCode) =>
    statesList.find((s) => String(s.id) === String(stateCode))?.state_name ||
    "Unknown State";

  const fetchBlocks = useCallback(async (districtCode) => {
    try {
      const response = await fetch(
        `${process.env.REACT_APP_BASEURL}/api/v1/get_blocks/${districtCode}/`,
        {
          method: "GET",
          headers: {
            "content-type": "application/json",
            "ngrok-skip-browser-warning": "420",
          },
        }
      );

      const data = await response.json();
      const blocks = (data.blocks || []).map((b) => ({
        ...b,
        block_name: normalizeName(b.block_name),
      }));

      setBlocksCache((prev) =>
        prev[districtCode] ? prev : { ...prev, [districtCode]: blocks }
      );
    } catch (error) {
      console.error("Error fetching blocks:", error);
    }
  }, []);

  const getBlockName = (districtCode, blockCode) => {
    const blocks = blocksCache[districtCode] || [];
    return (
      blocks.find((b) => String(b.id) === String(blockCode))?.block_name ||
      "Unknown Block"
    );
  };

  useEffect(() => {
    const fetchPlans = async () => {
      if (!selectedProjectForPlans) {
        setPlans([]);
        return;
      }

      try {
        setLoadingPlans(true);
        const token = sessionStorage.getItem("accessToken");
        const response = await fetch(
          `${process.env.REACT_APP_BASEURL}/api/v1/projects/${selectedProjectForPlans}/watershed/plans/`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );

        if (!response.ok) {
          throw new Error("Failed to fetch plans");
        }

        const data = await response.json();
        const planList = Array.isArray(data) ? data : [];

        const stateCodes = new Set();
        const districtCodes = new Set();
        planList.forEach((plan) => {
          if (plan.state_soi) stateCodes.add(plan.state_soi);
          if (plan.district_soi) districtCodes.add(plan.district_soi);
        });

        await Promise.all([
          ...Array.from(stateCodes).map((code) => fetchDistricts(code)),
          ...Array.from(districtCodes).map((code) => fetchBlocks(code)),
        ]);

        setPlans(planList);
      } catch (error) {
        console.error("Plans Error:", error);
        setPlans([]);
      } finally {
        setLoadingPlans(false);
      }
    };

    fetchPlans();
  }, [selectedProjectForPlans, fetchDistricts, fetchBlocks]);

  useEffect(() => {
    if (currentPageFromState) {
      setPage(currentPageFromState);
    }
  }, [currentPageFromState]);

  const organizations = useMemo(
    () =>
      Array.from(
        new Set(projects.map((p) => p.organization_name).filter(Boolean))
      ).sort((a, b) => a.localeCompare(b)),
    [projects]
  );

  const states = useMemo(
    () =>
      Array.from(
        new Set(projects.map((p) => p.state_name).filter(Boolean))
      ).sort((a, b) => a.localeCompare(b)),
    [projects]
  );

  const allProjects = useMemo(() => {
    return [...projects, ...disabledProjectsApi];
  }, [projects, disabledProjectsApi]);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allProjects.filter((p) => {
      const matchesSearch = q
        ? (p.name || "").toLowerCase().includes(q) ||
          (p.organization_name || "").toLowerCase().includes(q) ||
          (p.state_name || "").toLowerCase().includes(q)
        : true;
      return (
        matchesSearch &&
        (selectedState
          ? p.state_name?.toLowerCase() === selectedState.toLowerCase()
          : true) &&
        (selectedAppType
          ? p.app_type?.toLowerCase() === selectedAppType.toLowerCase()
          : true) &&
        (selectedOrganization
          ? p.organization_name?.toLowerCase() ===
            selectedOrganization.toLowerCase()
          : true) &&
        (selectedStatus
          ? (p.status || "Active").toLowerCase() ===
            selectedStatus.toLowerCase()
          : true)
      );
    });
  }, [
    allProjects,
    searchQuery,
    selectedState,
    selectedStatus,
    selectedAppType,
    selectedOrganization,
  ]);

  const enabledProjects = useMemo(() => {
    return filteredProjects.filter((p) => p.enabled !== false);
  }, [filteredProjects]);

  const totalPages = Math.max(1, Math.ceil(enabledProjects.length / rowsPerPage));
  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * rowsPerPage;
  const paginatedProjects = enabledProjects.slice(
    startIndex,
    startIndex + rowsPerPage
  );

  const hasActiveFilters = Boolean(
    searchQuery ||
      selectedState ||
      selectedStatus ||
      selectedAppType ||
      selectedOrganization
  );

  const clearAllFilters = () => {
    setSearchQuery("");
    setSelectedState("");
    setSelectedStatus("");
    setSelectedAppType("");
    setSelectedOrganization("");
  };

  const exportProjectsToExcel = () => {
    const dataToExport = filteredProjects.map((p, index) => ({
      "S. No": index + 1,
      Name: p.name || "N/A",
      "App Type": p.app_type_display || p.app_type || "N/A",
      State: p.state_name || "N/A",
      Organization: p.organization_name || "N/A",
      Status: p.enabled ? "Active" : "Inactive",
    }));

    const worksheet = XLSX.utils.json_to_sheet(dataToExport);

    const colWidths = Object.keys(dataToExport[0] || {}).map((key) => ({
      wch: Math.max(
        key.length,
        ...dataToExport.map((row) =>
          row[key] ? row[key].toString().length : 10
        )
      ),
    }));
    worksheet["!cols"] = colWidths;

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Projects");

    const excelBuffer = XLSX.write(workbook, {
      bookType: "xlsx",
      type: "array",
    });

    const blob = new Blob([excelBuffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });

    saveAs(blob, "Projects_List.xlsx");
  };

  const fetchStatusTrackingMap = async (plansList, token) => {
    const baseUrl = (process.env.REACT_APP_BASEURL || "").replace(/\/+$/, "");
    const statusMap = {};
    const batchSize = 10;

    for (let i = 0; i < plansList.length; i += batchSize) {
      const batch = plansList.slice(i, i + batchSize);
      await Promise.all(
        batch.map(async (plan) => {
          const planId = plan.id || plan.plan_id;
          if (!planId) return;
          try {
            const res = await fetch(
              `${baseUrl}/api/v1/dpr_data/status-tracking-by-plan/?plan_id=${planId}`,
              {
                headers: { Authorization: `Bearer ${token}` },
              }
            );
            if (!res.ok) return;
            const trackingData = await res.json();
            const row = trackingData?.results?.[0] || trackingData?.data?.[0];
            const totals = row?.totals || {};

            const submittedDemands = totals?.SUBMITTED?.demands ?? 0;
            const submittedResources = totals?.SUBMITTED?.resources ?? 0;
            const approvedDemands = totals?.APPROVED?.demands ?? 0;
            const approvedResources = totals?.APPROVED?.resources ?? 0;

            statusMap[planId] = {
              isDprSubmitted:
                submittedDemands > 0 ||
                submittedResources > 0 ||
                approvedDemands > 0 ||
                approvedResources > 0,
              isDprApproved: approvedDemands > 0 || approvedResources > 0,
              totals,
            };
          } catch (err) {
            console.error(`Status tracking fetch failed for plan ${planId}:`, err);
          }
        })
      );
    }

    return statusMap;
  };

  const handleExportPlans = async () => {
    setExportAnchorEl(null);

    try {
      const token = sessionStorage.getItem("accessToken");
      const baseUrl = (process.env.REACT_APP_BASEURL || "").replace(/\/+$/, "");
      const url =
        exportScope === "project"
          ? `${baseUrl}/api/v1/projects/${selectedProjectForPlans}/watershed/plans/`
          : `${baseUrl}/api/v1/organizations/${selectedProjectObj?.organization}/watershed/plans/`;

      const response = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch plans for export: ${response.status}`);
      }

      const data = await response.json();
      const candidatePlans =
        exportStatus === "completed"
          ? data.filter((plan) => plan.is_completed)
          : data;

      const statusTrackingMap = await fetchStatusTrackingMap(
        candidatePlans,
        token
      );

      const plansToExport = candidatePlans.filter((plan) => {
        const planId = plan.id || plan.plan_id;
        const tracking = statusTrackingMap[planId] || {};
        if (exportStatus === "completed") return plan.is_completed;
        if (exportStatus === "dpr_submitted") return tracking.isDprSubmitted;
        if (exportStatus === "dpr_approved") return tracking.isDprApproved;
        return true;
      });

      if (plansToExport.length === 0) {
        const messages = {
          completed: "No completed plans found to export.",
          dpr_submitted: "No DPR submitted plans found to export.",
          dpr_approved: "No DPR approved plans found to export.",
          all: "No plans found to export.",
        };
        setExportMessage(messages[exportStatus]);
        return;
      }

      const rows = plansToExport.map((plan, index) => {
        const planId = plan.id || plan.plan_id;
        const tracking = statusTrackingMap[planId] || {};
        return {
          "S. No": index + 1,
          "Plan Name": plan.plan || "-",
          Facilitator: plan.facilitator_name || "-",
          State: getStateName(plan.state_soi),
          District: getDistrictName(plan.state_soi, plan.district_soi),
          Tehsil: getBlockName(plan.district_soi, plan.tehsil_soi),
          Village: plan.village_name || "-",
          "Gram Panchayat": plan.gram_panchayat || "-",
          "Created By": plan.created_by_name || "-",
          Completed: plan.is_completed ? "True" : "False",
          "DPR Submitted": tracking.isDprSubmitted ? "True" : "False",
          "DPR Reviewed": plan.is_dpr_reviewed ? "True" : "False",
          "DPR Approved": tracking.isDprApproved ? "True" : "False",
        };
      });

      const worksheet = XLSX.utils.json_to_sheet(rows);
      const colWidths = Object.keys(rows[0] || {}).map((key) => ({
        wch: Math.max(
          key.length,
          ...rows.map((row) => (row[key] ? row[key].toString().length : 10))
        ) + 2,
      }));
      worksheet["!cols"] = colWidths;
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Plans");

      const excelBuffer = XLSX.write(workbook, {
        bookType: "xlsx",
        type: "array",
      });

      const blob = new Blob([excelBuffer], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });

      const fileName =
        exportScope === "project"
          ? `${selectedProjectObj?.name}_Plans.xlsx`
          : `${selectedProjectObj?.organization_name}_Plans.xlsx`;

      saveAs(blob, fileName);
    } catch (error) {
      console.error("Export Plans Error:", error);
    }
  };

  const stateOptions = states.map((s) => ({ value: s, label: s }));
  const orgOptions = organizations.map((o) => ({ value: o, label: o }));
  const watershedProjectOptions = useMemo(
    () =>
      projects
        .filter((project) => project.app_type === "watershed")
        .map((project) => ({
          value: String(project.id),
          label: project.name,
          sublabel: project.state_name || undefined,
        })),
    [projects]
  );

  const content = (
    <div className="space-y-5">
      {/* Top Bar: Tabs + Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="inline-flex rounded-xl bg-white p-1 ring-1 ring-gray-200 shadow-sm w-fit">
          <button
            type="button"
            onClick={() => setActiveTab("projects")}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === "projects"
                ? "bg-emerald-700 text-white shadow-sm"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            <FolderKanban size={15} />
            Projects
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                activeTab === "projects"
                  ? "bg-white/20 text-white"
                  : "bg-gray-100 text-gray-600"
              }`}
            >
              {enabledProjects.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("plans")}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              activeTab === "plans"
                ? "bg-emerald-700 text-white shadow-sm"
                : "text-gray-600 hover:text-gray-900"
            }`}
          >
            <FileText size={15} />
            NRM Plans
          </button>
        </div>

        {activeTab === "projects" && (
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={exportProjectsToExcel}
              disabled={loading || filteredProjects.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-2 text-sm font-medium text-emerald-700 ring-1 ring-emerald-200 shadow-sm hover:bg-emerald-50 disabled:opacity-50 transition-colors"
            >
              <Download size={15} />
              Export Excel
            </button>

            <button
              type="button"
              onClick={() => navigate("/projects/add")}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-emerald-800 transition-colors"
            >
              <Plus size={16} />
              Add Project
            </button>
          </div>
        )}
      </div>

      {compactProjects && (
        <div className="rounded-xl bg-emerald-50 ring-1 ring-emerald-200 px-5 py-3.5 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-emerald-900">
              Showing {paginatedProjects.length} of {enabledProjects.length}{" "}
              projects
            </p>
            <p className="text-xs text-emerald-700">
              Page {safePage} of {totalPages}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCompactProjects(false)}
            className="rounded-lg bg-white px-3.5 py-1.5 text-xs font-medium text-emerald-800 ring-1 ring-emerald-300 hover:bg-emerald-50 transition-colors"
          >
            View Projects
          </button>
        </div>
      )}

      {/* PROJECTS TAB */}
      {activeTab === "projects" && (
        <div className="space-y-5">
          {/* Filters */}
          <section className="bg-white rounded-2xl ring-1 ring-gray-200 shadow-sm p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
              <div className="relative flex-1">
                <Search
                  size={16}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search projects by name, state, or organization..."
                  className="w-full rounded-lg border border-gray-300 bg-white py-2.5 pl-10 pr-9 text-sm text-gray-900 placeholder:text-gray-400 shadow-sm transition-colors hover:border-gray-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/25"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-gray-100 px-3.5 py-2.5 text-xs font-medium text-gray-700 hover:bg-gray-200 transition-colors shrink-0"
                >
                  <X size={14} />
                  Clear Filters
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <SelectField
                label="App Type"
                icon={Layers}
                accent="emerald"
                options={APP_TYPE_OPTIONS}
                value={selectedAppType}
                onChange={setSelectedAppType}
                placeholder="All app types"
                emptyOptionLabel="All App Types"
                searchable={false}
                clearable
              />

              <SelectField
                label="State"
                icon={Globe}
                accent="emerald"
                options={stateOptions}
                value={selectedState}
                onChange={setSelectedState}
                placeholder="All states"
                emptyOptionLabel="All States"
                clearable
              />

              <SelectField
                label="Organization"
                icon={Building2}
                accent="emerald"
                options={orgOptions}
                value={selectedOrganization}
                onChange={setSelectedOrganization}
                placeholder="All organizations"
                emptyOptionLabel="All Organizations"
                clearable
              />
            </div>
          </section>

          {/* Projects Table Card */}
          <section className="bg-white rounded-2xl ring-1 ring-gray-200 shadow-sm overflow-hidden">
            {loading ? (
              <div className="divide-y divide-gray-100">
                {Array.from({ length: 5 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="flex items-center gap-4 px-6 py-4 animate-pulse"
                  >
                    <div className="h-4 w-6 rounded bg-gray-200" />
                    <div className="h-4 w-48 rounded bg-gray-200 flex-1 max-w-xs" />
                    <div className="h-6 w-32 rounded-full bg-gray-200" />
                    <div className="hidden md:block h-4 w-24 rounded bg-gray-200" />
                    <div className="hidden lg:block h-4 w-32 rounded bg-gray-200" />
                    <div className="h-8 w-44 rounded-lg bg-gray-200 ml-auto" />
                  </div>
                ))}
              </div>
            ) : enabledProjects.length === 0 ? (
              <div className="px-6 py-16 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-gray-100 text-gray-400 mb-3">
                  <FolderKanban size={22} />
                </div>
                <p className="text-sm font-medium text-gray-900">
                  No projects found
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  {hasActiveFilters
                    ? "Try adjusting or clearing your filters."
                    : "Create a project to get started."}
                </p>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-2 text-xs font-medium text-gray-700 ring-1 ring-gray-300 hover:bg-gray-50 transition-colors"
                  >
                    Clear filters
                  </button>
                )}
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="min-w-full text-sm text-left border-collapse">
                    <thead className="bg-gray-50/90 border-b border-gray-200 text-xs font-semibold uppercase tracking-wider text-gray-500">
                      <tr>
                        <th className="px-5 py-3.5 w-14">#</th>
                        <th className="px-5 py-3.5">Project Name</th>
                        <th className="px-5 py-3.5">App Type</th>
                        <th className="px-5 py-3.5">State</th>
                        <th className="px-5 py-3.5">Organization</th>
                        <th className="px-5 py-3.5 text-right">
                          User Management
                        </th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-gray-100">
                      {paginatedProjects.map((p, i) => {
                        const isSelected = selectedProjectId === p.id;
                        const badgeClass =
                          APP_TYPE_STYLES[p.app_type] ||
                          "bg-gray-100 text-gray-700 ring-gray-200";
                        return (
                          <tr
                            key={p.id}
                            onClick={() =>
                              navigate(`/projects/${p.id}/members`, {
                                state: {
                                  project: p,
                                  selectedProjectId: p.id,
                                  currentPage: safePage,
                                },
                              })
                            }
                            className={`cursor-pointer transition-colors ${
                              isSelected
                                ? "bg-emerald-50/70"
                                : "hover:bg-emerald-50/40"
                            }`}
                          >
                            <td
                              className={`px-5 py-3.5 text-xs font-medium text-gray-400 tabular-nums ${
                                isSelected
                                  ? "border-l-4 border-emerald-600"
                                  : ""
                              }`}
                            >
                              {startIndex + i + 1}
                            </td>
                            <td className="px-5 py-3.5 font-medium text-gray-900">
                              {p.name}
                            </td>
                            <td className="px-5 py-3.5 whitespace-nowrap">
                              <span
                                className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${badgeClass}`}
                              >
                                {p.app_type_display === "Watershed Planning"
                                  ? "NRM Plans via Commons Connect"
                                  : p.app_type_display || "N/A"}
                              </span>
                            </td>
                            <td className="px-5 py-3.5 text-gray-700">
                              {p.state_name}
                            </td>
                            <td className="px-5 py-3.5 text-gray-700">
                              {p.organization_name || (
                                <span className="text-gray-400">—</span>
                              )}
                            </td>
                            <td className="px-5 py-3.5 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-2">
                                <button
                                  type="button"
                                  className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-medium text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-50 transition-colors"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedProject(p);
                                    setOpenAddMemberModal(true);
                                  }}
                                >
                                  <UserPlus size={13} />
                                  Register New User
                                </button>

                                <button
                                  type="button"
                                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-800 transition-colors shadow-sm"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    navigate(`/projects/${p.id}/members`, {
                                      state: {
                                        project: p,
                                        selectedProjectId: p.id,
                                        currentPage: safePage,
                                      },
                                    });
                                  }}
                                >
                                  <Users size={13} />
                                  Edit User Details
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Pagination Footer */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-6 py-3.5 bg-gray-50 border-t border-gray-100 text-xs text-gray-500">
                  <span>
                    Showing{" "}
                    <strong className="font-semibold text-gray-700">
                      {startIndex + 1}–
                      {Math.min(startIndex + rowsPerPage, enabledProjects.length)}
                    </strong>{" "}
                    of{" "}
                    <strong className="font-semibold text-gray-700">
                      {enabledProjects.length}
                    </strong>{" "}
                    projects
                  </span>

                  {totalPages > 1 && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setPage((prev) => Math.max(prev - 1, 1))}
                        disabled={safePage === 1}
                        className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-xs font-medium text-gray-700 ring-1 ring-gray-200 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                      >
                        <ChevronLeft size={14} />
                        Previous
                      </button>
                      <span className="px-2.5 py-1 font-medium text-gray-700">
                        Page {safePage} of {totalPages}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setPage((prev) => Math.min(prev + 1, totalPages))
                        }
                        disabled={safePage === totalPages}
                        className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-xs font-medium text-gray-700 ring-1 ring-gray-200 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                      >
                        Next
                        <ChevronRight size={14} />
                      </button>
                    </div>
                  )}
                </div>
              </>
            )}
          </section>
        </div>
      )}

      {/* NRM PLANS TAB */}
      {activeTab === "plans" && (
        <div className="space-y-5">
          <section className="bg-white rounded-2xl ring-1 ring-gray-200 shadow-sm p-5">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="w-full md:max-w-md">
                <SelectField
                  label="Select Watershed Project"
                  icon={FolderKanban}
                  accent="emerald"
                  options={watershedProjectOptions}
                  value={selectedProjectForPlans}
                  onChange={setSelectedProjectForPlans}
                  placeholder="Search and select a watershed project..."
                  emptyMessage="No watershed projects available"
                  clearable
                />
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  disabled={!selectedProjectForPlans}
                  onClick={(e) => setExportAnchorEl(e.currentTarget)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-2.5 text-sm font-medium text-emerald-700 ring-1 ring-emerald-200 shadow-sm hover:bg-emerald-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  <Download size={15} />
                  Export Plans
                  <ChevronDown size={15} />
                </button>

                <button
                  type="button"
                  disabled={!selectedProjectForPlans}
                  onClick={() => {
                    const project = projects.find(
                      (p) => String(p.id) === String(selectedProjectForPlans)
                    );
                    if (!project) return;
                    navigate(`/projects/${project.id}/createProjectPlans`, {
                      state: {
                        projectName: project.name,
                        projectId: project.id,
                        stateName: project.state_soi_name,
                        stateId: project.state_soi,
                        districtId: project.district_soi,
                        districtName: project.district_soi_name,
                        blockId: project.block,
                        blockName: project.block_name,
                      },
                    });
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-emerald-800 disabled:bg-emerald-300 disabled:cursor-not-allowed transition-colors"
                >
                  <Plus size={16} />
                  Add Plan
                </button>
              </div>
            </div>
          </section>

          {selectedProjectForPlans ? (
            <section className="bg-white rounded-2xl ring-1 ring-gray-200 shadow-sm overflow-hidden">
              {loadingPlans ? (
                <div className="divide-y divide-gray-100">
                  {Array.from({ length: 5 }).map((_, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-4 px-6 py-4 animate-pulse"
                    >
                      <div className="h-4 w-6 rounded bg-gray-200" />
                      <div className="h-4 w-44 rounded bg-gray-200 flex-1 max-w-xs" />
                      <div className="h-4 w-28 rounded bg-gray-200" />
                      <div className="hidden md:block h-4 w-28 rounded bg-gray-200" />
                      <div className="h-8 w-20 rounded-lg bg-gray-200 ml-auto" />
                    </div>
                  ))}
                </div>
              ) : plans.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="min-w-full text-sm text-left border-collapse">
                    <thead className="bg-gray-50/90 border-b border-gray-200 text-xs font-semibold uppercase tracking-wider text-gray-500">
                      <tr>
                        <th className="px-5 py-3.5 w-14">#</th>
                        <th className="px-5 py-3.5">Plan Name</th>
                        <th className="px-5 py-3.5">Facilitator</th>
                        <th className="px-5 py-3.5">State</th>
                        <th className="px-5 py-3.5">District</th>
                        <th className="px-5 py-3.5">Tehsil</th>
                        <th className="px-5 py-3.5">Village</th>
                        <th className="px-5 py-3.5">Gram Panchayat</th>
                        <th className="px-5 py-3.5">Created By</th>
                        <th className="px-5 py-3.5 text-right">Actions</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-gray-100">
                      {plans.map((plan, index) => (
                        <tr
                          key={plan.id}
                          className="hover:bg-emerald-50/40 transition-colors"
                        >
                          <td className="px-5 py-3.5 text-xs font-medium text-gray-400 tabular-nums">
                            {index + 1}
                          </td>
                          <td className="px-5 py-3.5 font-medium text-gray-900">
                            {plan.plan || "—"}
                          </td>
                          <td className="px-5 py-3.5 text-gray-700">
                            {plan.facilitator_name || "—"}
                          </td>
                          <td className="px-5 py-3.5 text-gray-700">
                            {getStateName(plan.state_soi)}
                          </td>
                          <td className="px-5 py-3.5 text-gray-700">
                            {getDistrictName(plan.state_soi, plan.district_soi)}
                          </td>
                          <td className="px-5 py-3.5 text-gray-700">
                            {getBlockName(plan.district_soi, plan.tehsil_soi)}
                          </td>
                          <td className="px-5 py-3.5 text-gray-700">
                            {plan.village_name || "—"}
                          </td>
                          <td className="px-5 py-3.5 text-gray-700">
                            {plan.gram_panchayat || "—"}
                          </td>
                          <td className="px-5 py-3.5 text-gray-700">
                            {plan.created_by_name || "—"}
                          </td>
                          <td className="px-5 py-3.5 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() =>
                                navigate(
                                  `/projects/${selectedProjectForPlans}/createProjectPlans`,
                                  {
                                    state: {
                                      projectName: projects.find(
                                        (p) =>
                                          String(p.id) ===
                                          String(selectedProjectForPlans)
                                      )?.name,
                                      projectId: selectedProjectForPlans,
                                      planId: plan.id,
                                      stateId: plan.state_soi,
                                      districtId: plan.district_soi,
                                      blockId: plan.tehsil_soi,
                                    },
                                  }
                                )
                              }
                              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-100 transition-colors"
                            >
                              <Edit2 size={13} />
                              Edit
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="px-6 py-14 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-gray-100 text-gray-400 mb-3">
                    <FileText size={22} />
                  </div>
                  <p className="text-sm font-medium text-gray-900">
                    No plans found for this project
                  </p>
                  <p className="text-xs text-gray-500 mt-1">
                    Click &ldquo;Add Plan&rdquo; above to create the first NRM plan.
                  </p>
                </div>
              )}
            </section>
          ) : (
            <section className="bg-white rounded-2xl ring-1 ring-gray-200 shadow-sm px-6 py-14 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 mb-3">
                <FileText size={22} />
              </div>
              <p className="text-sm font-medium text-gray-900">
                Select a watershed project to view its NRM plans
              </p>
              <p className="text-xs text-gray-500 mt-1">
                Choose a project from the dropdown above to browse, edit, or export plans.
              </p>
            </section>
          )}
        </div>
      )}

      {/* Export Plans Popover */}
      <Popover
        open={Boolean(exportAnchorEl)}
        anchorEl={exportAnchorEl}
        onClose={() => setExportAnchorEl(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        PaperProps={{ sx: { borderRadius: 3, mt: 0.75 } }}
      >
        <div className="p-4 w-72 space-y-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
              Export For
            </p>
            <label
              className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm cursor-pointer transition-colors ${
                exportScope === "project"
                  ? "bg-emerald-50 text-emerald-900"
                  : "text-gray-700 hover:bg-gray-50"
              }`}
            >
              <input
                type="radio"
                checked={exportScope === "project"}
                onChange={() => setExportScope("project")}
                className="accent-emerald-600"
              />
              <span className="truncate">
                This project{" "}
                <span className="text-gray-500">
                  ({selectedProjectObj?.name})
                </span>
              </span>
            </label>
          </div>

          <div className="border-t border-gray-100 pt-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-1.5">
              Plans to Include
            </p>
            <div className="space-y-1">
              {[
                { value: "all", label: "All plans" },
                { value: "completed", label: "Completed plans only" },
                { value: "dpr_submitted", label: "DPR submitted plans" },
                { value: "dpr_approved", label: "DPR approved plans" },
              ].map((opt) => (
                <label
                  key={opt.value}
                  className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm cursor-pointer transition-colors ${
                    exportStatus === opt.value
                      ? "bg-emerald-50 text-emerald-900 font-medium"
                      : "text-gray-700 hover:bg-gray-50"
                  }`}
                >
                  <input
                    type="radio"
                    checked={exportStatus === opt.value}
                    onChange={() => setExportStatus(opt.value)}
                    className="accent-emerald-600"
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={handleExportPlans}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 transition-colors shadow-sm"
          >
            <Download size={15} />
            Download Excel
          </button>
        </div>
      </Popover>

      <Snackbar
        open={Boolean(exportMessage)}
        autoHideDuration={4000}
        onClose={() => setExportMessage("")}
        anchorOrigin={{ vertical: "top", horizontal: "center" }}
      >
        <Alert
          severity="info"
          variant="filled"
          onClose={() => setExportMessage("")}
        >
          {exportMessage}
        </Alert>
      </Snackbar>

      <Dialog
        open={openAddMemberModal}
        onClose={() => setOpenAddMemberModal(false)}
        maxWidth="md"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <DialogContent>
          <ProjectMemberRegistration
            project={selectedProject}
            currentUser={currentUser}
            onClose={() => setOpenAddMemberModal(false)}
          />
        </DialogContent>
      </Dialog>
    </div>
  );

  if (isStandalone) {
    return (
      <div className="min-h-screen bg-gray-50 pt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {content}
        </div>
      </div>
    );
  }

  return content;
};

export default ProjectsList;
