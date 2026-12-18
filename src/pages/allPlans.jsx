import React, { useEffect, useState, useMemo } from "react";
import { useParams, useLocation, useNavigate } from "react-router-dom";
import {
  Tooltip,
  MenuItem,
  ListItemIcon,
  ListItemText,
  Menu,
  Popover,
} from "@mui/material";
import {
  Pencil,
  Trash2,
  Ban,
  CheckCircle,
  ArrowLeft,
  MoreVertical,
  Download,
  ChevronDown,
  FileText,
  Search,
  Plus,
  X,
  MapPin,
  Map,
  User,
  CheckCircle2,
} from "lucide-react";
import { SelectField } from "./locationFields";
import { toast } from "react-toastify";
import * as XLSX from "xlsx";
import { saveAs } from "file-saver";

const AllPlans = () => {
  const { projectId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const { projectName } = location.state || {};

  const [statesList, setStatesList] = useState([]);
  const [districtsCache, setDistrictsCache] = useState({});
  const [blocksCache, setBlocksCache] = useState({});

  const [anchorEl, setAnchorEl] = useState(null);
  const [menuPlan, setMenuPlan] = useState(null);
  const open = Boolean(anchorEl);
  const [exportAnchorEl, setExportAnchorEl] = useState(null);
  const [exportScope, setExportScope] = useState("project"); // "project" | "organization"
  const [exportStatus, setExportStatus] = useState("completed"); // "completed" | "all"
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDistrict, setSelectedDistrict] = useState("");
  const [selectedBlock, setSelectedBlock] = useState("");
  const [selectedFacilitator, setSelectedFacilitator] = useState("");
  const [selectedCompletion, setSelectedCompletion] = useState("");
  const [planTab, setPlanTab] = useState("enabled"); // "enabled" | "disabled"
  const [page, setPage] = useState(1);
  const rowsPerPage = 10;

  const normalizeName = (str) =>
    str
      ? str
        .toLowerCase()
        .split(" ")
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(" ")
      : "";

  useEffect(() => {
    const fetchStates = async () => {
      try {
        const token = sessionStorage.getItem("accessToken");
        const res = await fetch(
          `${process.env.REACT_APP_BASEURL}/api/v1/get_states/`,
          { headers: { Authorization: `Bearer ${token}` } },
        );
        const data = await res.json();
        setStatesList(data.states || data.results || []);
      } catch (err) {
        console.error(err);
      }
    };
    fetchStates();
  }, []);

  // Fetch plans
  useEffect(() => {
    const fetchPlans = async () => {
      try {
        const token = sessionStorage.getItem("accessToken");
        const res = await fetch(
          `${process.env.REACT_APP_BASEURL}api/v1/projects/${projectId}/watershed/plans/`,
          {
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
              "ngrok-skip-browser-warning": "1",
            },
          },
        );
        const data = await res.json();
        const projectPlans = (data.results || data).filter(
          (p) => String(p.project) === String(projectId),
        );
        setPlans(projectPlans);

        // Preload districts for all states in plans
        const statesToFetch = [
          ...new Set(projectPlans.map((p) => p.state_soi)),
        ];
        const districtsToFetch = [
          ...new Set(projectPlans.map((p) => p.district_soi)),
        ];

        statesToFetch.forEach((stateCode) => fetchDistricts(stateCode));
        districtsToFetch.forEach((districtCode) => fetchBlocks(districtCode));
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchPlans();
  }, [projectId]);

  // Fetch districts for a state and cache them
  const fetchDistricts = async (stateCode) => {
    if (districtsCache[stateCode]) return;
    try {
      const res = await fetch(
        `${process.env.REACT_APP_BASEURL}/api/v1/get_districts/${stateCode}/`,
        { headers: { "content-type": "application/json" } },
      );
      const data = await res.json();
      const districts = (data.districts || []).map((d) => ({
        ...d,
        district_name: normalizeName(d.district_name),
      }));
      setDistrictsCache((prev) => ({ ...prev, [stateCode]: districts }));
    } catch (err) {
      console.error(err);
    }
  };

  // Resolve district name from cache
  const getDistrictName = (stateCode, districtCode) => {
    const districts = districtsCache[stateCode] || [];

    return (
      districts.find((d) => String(d.id) === String(districtCode))
        ?.district_name || "Unknown District"
    );
  };

  // Resolve state name
  const getStateName = (stateCode) =>
    statesList.find((s) => String(s.id) === String(stateCode))?.state_name ||
    "Unknown State";

  const fetchBlocks = async (districtCode) => {
    if (blocksCache[districtCode]) return; // already cached

    try {
      const response = await fetch(
        `${process.env.REACT_APP_BASEURL}/api/v1/get_blocks/${districtCode}/`,
        {
          method: "GET",
          headers: {
            "content-type": "application/json",
            "ngrok-skip-browser-warning": "420",
          },
        },
      );

      const data = await response.json();
      const blocks = (data.blocks || []).map((b) => ({
        ...b,
        block_name: normalizeName(b.block_name),
      }));

      setBlocksCache((prev) => ({ ...prev, [districtCode]: blocks }));
    } catch (error) {
      console.error("Error fetching blocks:", error);
    }
  };

  // Resolve block name from cache
  const getBlockName = (districtCode, blockCode) => {
    const blocks = blocksCache[districtCode] || [];

    return (
      blocks.find((b) => String(b.id) === String(blockCode))?.block_name ||
      "Unknown Block"
    );
  };

  const togglePlanEnabled = async (plan) => {
    try {
      const token = sessionStorage.getItem("accessToken");
      const url = `${process.env.REACT_APP_BASEURL}api/v1/projects/${plan.project}/watershed/plans/${plan.id}/`;

      const payload = { enabled: !plan.enabled }; // flip boolean

      const response = await fetch(url, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) throw new Error("Failed to update plan enabled state");

      const updatedPlan = await response.json();

      toast.success(
        `Plan ${updatedPlan.enabled ? "enabled" : "disabled"} successfully!`,
      );

      // refresh plans in UI (assuming you have setPlans from useState)
      setPlans((prev) =>
        prev.map((p) =>
          p.id === plan.id ? { ...p, enabled: updatedPlan.enabled } : p,
        ),
      );
    } catch (error) {
      console.error("Error toggling enabled state:", error);
      toast.error("Failed to update plan status");
    }
  };


  const handleDeletePlan = async (plan) => {
    if (!window.confirm("Are you sure you want to delete this plan?")) return; // optional confirmation

    try {
      const token = sessionStorage.getItem("accessToken");
      const url = `${process.env.REACT_APP_BASEURL}api/v1/projects/${plan.project}/watershed/plans/${plan.id}/`;

      const response = await fetch(url, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
          "ngrok-skip-browser-warning": "1",
        },
      });

      if (response.status === 204) {
        toast.success("Plan deleted successfully!");
        // remove from UI
        setPlans((prev) => prev.filter((p) => p.id !== plan.id));
      } else {
        throw new Error("Failed to delete plan");
      }
    } catch (error) {
      console.error("Error deleting plan:", error);
      toast.error("Failed to delete plan");
    }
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

  const exportPlansToExcel = async () => {
    const token = sessionStorage.getItem("accessToken");
    const candidatePlans =
      exportStatus === "completed"
        ? plans.filter((plan) => plan.is_completed)
        : plans;

    const statusTrackingMap = await fetchStatusTrackingMap(
      candidatePlans,
      token
    );

    const filteredPlans = candidatePlans.filter((plan) => {
      const planId = plan.id || plan.plan_id;
      const tracking = statusTrackingMap[planId] || {};
      if (exportStatus === "completed") return plan.is_completed;
      if (exportStatus === "dpr_submitted") return tracking.isDprSubmitted;
      if (exportStatus === "dpr_approved") return tracking.isDprApproved;
      return true; // "all"
    });

    if (filteredPlans.length === 0) {
      toast.info("No plans match the selected option.");
      return;
    }

    const dataToExport = filteredPlans.map((plan, index) => {
      const planId = plan.id || plan.plan_id;
      const tracking = statusTrackingMap[planId] || {};
      return {
        "S. No": index + 1,
        "Plan Name": plan.plan || "-",
        State: getStateName(plan.state_soi),
        District: getDistrictName(plan.state_soi, plan.district_soi),
        Block: getBlockName(plan.district_soi, plan.tehsil_soi),
        Village: plan.village_name || "-",
        "Gram Panchayat": plan.gram_panchayat || "-",
        Facilitator: plan.facilitator_name || "-",
        Completed: plan.is_completed ? "True" : "False",
        "DPR Submitted": tracking.isDprSubmitted ? "True" : "False",
        "DPR Reviewed": plan.is_dpr_reviewed ? "True" : "False",
        "DPR Approved": tracking.isDprApproved ? "True" : "False",
      };
    });

    const worksheet = XLSX.utils.json_to_sheet(dataToExport);

    // auto width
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
    XLSX.utils.book_append_sheet(workbook, worksheet, "Plans");

    const excelBuffer = XLSX.write(workbook, {
      bookType: "xlsx",
      type: "array",
    });

    const blob = new Blob([excelBuffer], {
      type:
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });

    saveAs(blob, `Plans_${projectName || "Project"}.xlsx`);
  };

  const handleExportPlans = () => {
    console.log("EXPORT PLANS", {
      projectId,
      organization: plans[0]?.organization_name,
      scope: exportScope,
      status: exportStatus,
    });
    exportPlansToExcel();
    setExportAnchorEl(null);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
    setMenuPlan(null);
  };

  const COMPLETION_OPTIONS = [
    { value: "completed", label: "Completed" },
    { value: "in_progress", label: "In Progress" },
  ];

  const districtOptions = useMemo(() => {
    const names = new Set();
    plans.forEach((p) => {
      const name = getDistrictName(p.state_soi, p.district_soi);
      if (name && name !== "-") names.add(name);
    });
    return Array.from(names)
      .sort((a, b) => a.localeCompare(b))
      .map((name) => ({ value: name, label: name }));
  }, [plans, districtsCache]);

  const blockOptions = useMemo(() => {
    const names = new Set();
    plans.forEach((p) => {
      const distName = getDistrictName(p.state_soi, p.district_soi);
      if (selectedDistrict && distName !== selectedDistrict) return;
      const name = getBlockName(p.district_soi, p.tehsil_soi);
      if (name && name !== "-") names.add(name);
    });
    return Array.from(names)
      .sort((a, b) => a.localeCompare(b))
      .map((name) => ({ value: name, label: name }));
  }, [plans, districtsCache, blocksCache, selectedDistrict]);

  const facilitatorOptions = useMemo(() => {
    const names = new Set();
    plans.forEach((p) => {
      if (p.facilitator_name) names.add(p.facilitator_name);
    });
    return Array.from(names)
      .sort((a, b) => a.localeCompare(b))
      .map((name) => ({ value: name, label: name }));
  }, [plans]);

  const hasActiveFilters = Boolean(
    searchQuery.trim() ||
      selectedDistrict ||
      selectedBlock ||
      selectedFacilitator ||
      selectedCompletion
  );

  const clearAllFilters = () => {
    setSearchQuery("");
    setSelectedDistrict("");
    setSelectedBlock("");
    setSelectedFacilitator("");
    setSelectedCompletion("");
    setPage(1);
  };

  const filteredPlansList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return plans.filter((p) => {
      const distName = getDistrictName(p.state_soi, p.district_soi);
      const blockName = getBlockName(p.district_soi, p.tehsil_soi);

      if (selectedDistrict && distName !== selectedDistrict) return false;
      if (selectedBlock && blockName !== selectedBlock) return false;
      if (selectedFacilitator && p.facilitator_name !== selectedFacilitator) {
        return false;
      }
      if (selectedCompletion === "completed" && !p.is_completed) return false;
      if (selectedCompletion === "in_progress" && p.is_completed) return false;

      if (!q) return true;
      const fields = [
        p.plan,
        p.village_name,
        p.gram_panchayat,
        p.facilitator_name,
        distName,
        blockName,
      ];
      return fields.some((f) => String(f || "").toLowerCase().includes(q));
    });
  }, [
    plans,
    searchQuery,
    selectedDistrict,
    selectedBlock,
    selectedFacilitator,
    selectedCompletion,
    districtsCache,
    blocksCache,
  ]);

  const enabledPlans = useMemo(
    () => filteredPlansList.filter((p) => p.enabled !== false),
    [filteredPlansList]
  );

  const disabledPlans = useMemo(
    () => filteredPlansList.filter((p) => p.enabled === false),
    [filteredPlansList]
  );

  const activeList = planTab === "enabled" ? enabledPlans : disabledPlans;
  const totalPages = Math.max(1, Math.ceil(activeList.length / rowsPerPage));
  const startIndex = (page - 1) * rowsPerPage;
  const paginatedPlans = activeList.slice(startIndex, startIndex + rowsPerPage);

  return (
    <div className="min-h-screen bg-gray-50 pt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Back Link */}
        <button
          type="button"
          onClick={() => navigate("/projects")}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-500 hover:text-emerald-700 transition-colors"
        >
          <ArrowLeft size={16} />
          Back to Projects
        </button>

        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70">
              <FileText size={21} />
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-2xl font-semibold tracking-tight text-gray-900">
                  Plans{projectName ? ` — ${projectName}` : ""}
                </h1>
                {!loading && (
                  <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200/80">
                    {filteredPlansList.length}
                    {hasActiveFilters ? ` of ${plans.length}` : " total"}
                  </span>
                )}
              </div>
              <p className="text-sm text-gray-500 mt-0.5">
                Browse, search, and manage enabled and disabled watershed plans for this project.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={(e) => setExportAnchorEl(e.currentTarget)}
              disabled={loading || plans.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-2 text-sm font-medium text-emerald-700 ring-1 ring-emerald-200 shadow-sm hover:bg-emerald-50 disabled:opacity-50 transition-colors"
            >
              <Download size={15} />
              <span>Export Excel</span>
              <ChevronDown size={15} />
            </button>
            <button
              type="button"
              onClick={() =>
                navigate(`/projects/${projectId}/planCreation`, {
                  state: {
                    projectId,
                    projectName,
                  },
                })
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-emerald-800 transition-colors"
            >
              <Plus size={16} />
              <span>Add Plan</span>
            </button>
          </div>
        </div>

        {/* Filters Card */}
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
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search by plan name, village, Gram Panchayat, district, block, or facilitator..."
                className="w-full rounded-lg border border-gray-300 bg-white py-2.5 pl-10 pr-9 text-sm text-gray-900 placeholder:text-gray-400 shadow-sm transition-colors hover:border-gray-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/25"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setPage(1);
                  }}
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

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <SelectField
              label="District"
              icon={MapPin}
              accent="emerald"
              options={districtOptions}
              value={selectedDistrict}
              onChange={(val) => {
                setSelectedDistrict(val);
                setSelectedBlock("");
                setPage(1);
              }}
              placeholder="All districts"
              emptyOptionLabel="All Districts"
              clearable
            />

            <SelectField
              label="Block"
              icon={Map}
              accent="emerald"
              options={blockOptions}
              value={selectedBlock}
              onChange={(val) => {
                setSelectedBlock(val);
                setPage(1);
              }}
              placeholder="All blocks"
              emptyOptionLabel="All Blocks"
              clearable
            />

            <SelectField
              label="Facilitator"
              icon={User}
              accent="emerald"
              options={facilitatorOptions}
              value={selectedFacilitator}
              onChange={(val) => {
                setSelectedFacilitator(val);
                setPage(1);
              }}
              placeholder="All facilitators"
              emptyOptionLabel="All Facilitators"
              clearable
            />

            <SelectField
              label="Completion"
              icon={CheckCircle2}
              accent="emerald"
              options={COMPLETION_OPTIONS}
              value={selectedCompletion}
              onChange={(val) => {
                setSelectedCompletion(val);
                setPage(1);
              }}
              placeholder="All statuses"
              emptyOptionLabel="All Statuses"
              searchable={false}
              clearable
            />
          </div>
        </section>

        {/* Plans Table Card */}
        <section className="bg-white rounded-2xl ring-1 ring-gray-200 shadow-sm overflow-hidden">
          {/* Tabs Bar */}
          <div className="flex items-center justify-between gap-4 px-5 pt-4 border-b border-gray-200">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setPlanTab("enabled");
                  setPage(1);
                }}
                className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
                  planTab === "enabled"
                    ? "border-emerald-600 text-emerald-800"
                    : "border-transparent text-gray-500 hover:text-gray-800"
                }`}
              >
                Enabled Plans
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                    planTab === "enabled"
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-gray-100 text-gray-600"
                  }`}
                >
                  {enabledPlans.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setPlanTab("disabled");
                  setPage(1);
                }}
                className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
                  planTab === "disabled"
                    ? "border-emerald-600 text-emerald-800"
                    : "border-transparent text-gray-500 hover:text-gray-800"
                }`}
              >
                Disabled Plans
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                    planTab === "disabled"
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-gray-100 text-gray-600"
                  }`}
                >
                  {disabledPlans.length}
                </span>
              </button>
            </div>
          </div>

          {loading ? (
            <div className="divide-y divide-gray-100">
              {Array.from({ length: 7 }).map((_, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-4 px-6 py-4 animate-pulse"
                >
                  <div className="h-4 w-6 rounded bg-gray-200" />
                  <div className="h-4 w-48 rounded bg-gray-200 flex-1 max-w-xs" />
                  <div className="h-4 w-24 rounded bg-gray-200" />
                  <div className="hidden md:block h-4 w-24 rounded bg-gray-200" />
                  <div className="hidden lg:block h-4 w-28 rounded bg-gray-200" />
                  <div className="h-6 w-16 rounded-full bg-gray-200" />
                  <div className="h-8 w-20 rounded-lg bg-gray-200 ml-auto" />
                </div>
              ))}
            </div>
          ) : activeList.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-gray-100 text-gray-400 mb-3">
                <FileText size={22} />
              </div>
              <p className="text-sm font-medium text-gray-900">
                No {planTab === "enabled" ? "enabled" : "disabled"} plans found
              </p>
              <p className="text-xs text-gray-500 mt-1">
                {hasActiveFilters
                  ? "Try adjusting or clearing your active filters."
                  : "Plans in this status will appear here."}
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-2 text-xs font-medium text-gray-700 ring-1 ring-gray-300 hover:bg-gray-50 transition-colors"
                >
                  Clear all filters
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
                      <th className="px-5 py-3.5">Plan Name</th>
                      <th className="px-5 py-3.5">State</th>
                      <th className="px-5 py-3.5">District</th>
                      <th className="px-5 py-3.5">Block</th>
                      <th className="px-5 py-3.5">Village</th>
                      <th className="px-5 py-3.5">Gram Panchayat</th>
                      <th className="px-5 py-3.5">Facilitator</th>
                      <th className="px-5 py-3.5">Status</th>
                      <th className="px-5 py-3.5">Completed</th>
                      <th className="px-5 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {paginatedPlans.map((plan, i) => {
                      const serial = startIndex + i + 1;
                      return (
                        <tr
                          key={plan.id}
                          className="hover:bg-emerald-50/40 transition-colors"
                        >
                          <td className="px-5 py-3.5 text-xs font-medium text-gray-400 tabular-nums">
                            {serial}
                          </td>
                          <td className="px-5 py-3.5 font-medium text-gray-900">
                            {plan.plan || "—"}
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
                            {plan.facilitator_name || "—"}
                          </td>
                          <td className="px-5 py-3.5">
                            <span
                              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ${
                                plan.enabled !== false
                                  ? "bg-emerald-50 text-emerald-700 ring-emerald-200/80"
                                  : "bg-gray-100 text-gray-600 ring-gray-200"
                              }`}
                            >
                              {plan.enabled !== false ? "Enabled" : "Disabled"}
                            </span>
                          </td>
                          <td className="px-5 py-3.5">
                            <span
                              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ${
                                plan.is_completed
                                  ? "bg-emerald-50 text-emerald-700 ring-emerald-200/80"
                                  : "bg-amber-50 text-amber-700 ring-amber-200/80"
                              }`}
                            >
                              {plan.is_completed ? "Yes" : "No"}
                            </span>
                          </td>
                          <td className="px-5 py-3.5">
                            <div className="flex items-center justify-end gap-1">
                              <Tooltip title="Edit Plan" arrow>
                                <button
                                  type="button"
                                  onClick={() =>
                                    navigate(`/projects/${plan.project}/planCreation`, {
                                      state: {
                                        projectId: plan.project,
                                        planId: plan.id,
                                        projectName: projectName,
                                      },
                                    })
                                  }
                                  className="p-2 rounded-lg text-emerald-700 hover:bg-emerald-50 transition-colors"
                                >
                                  <Pencil size={16} />
                                </button>
                              </Tooltip>

                              <Tooltip title="More actions" arrow>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    setAnchorEl(e.currentTarget);
                                    setMenuPlan(plan);
                                  }}
                                  className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-800 transition-colors"
                                >
                                  <MoreVertical size={16} />
                                </button>
                              </Tooltip>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Pagination Footer */}
              <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-t border-gray-200 bg-gray-50/50">
                <p className="text-xs text-gray-500">
                  Showing{" "}
                  <span className="font-semibold text-gray-800">
                    {startIndex + 1}
                  </span>
                  –
                  <span className="font-semibold text-gray-800">
                    {Math.min(startIndex + rowsPerPage, activeList.length)}
                  </span>{" "}
                  of{" "}
                  <span className="font-semibold text-gray-800">
                    {activeList.length}
                  </span>{" "}
                  plans
                </p>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={page === 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="px-3 py-1.5 rounded-lg border border-gray-200 bg-white text-xs font-medium text-gray-700 hover:bg-emerald-50 hover:border-emerald-200 hover:text-emerald-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    Previous
                  </button>
                  <span className="text-xs font-medium text-gray-600 px-1">
                    Page {page} of {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="px-3 py-1.5 rounded-lg bg-emerald-700 text-xs font-medium text-white hover:bg-emerald-800 disabled:bg-emerald-300 disabled:cursor-not-allowed transition-colors shadow-sm"
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      </div>

      {/* Row Actions Menu */}
      <Menu anchorEl={anchorEl} open={open} onClose={handleMenuClose}>
        {menuPlan && (
          <MenuItem
            onClick={() => {
              togglePlanEnabled(menuPlan);
              handleMenuClose();
            }}
          >
            <ListItemIcon>
              {menuPlan.enabled ? (
                <Ban size={16} className="text-amber-600" />
              ) : (
                <CheckCircle size={16} className="text-emerald-600" />
              )}
            </ListItemIcon>
            <ListItemText
              primary={menuPlan.enabled ? "Disable Plan" : "Enable Plan"}
            />
          </MenuItem>
        )}
        {menuPlan && (
          <MenuItem
            onClick={() => {
              handleDeletePlan(menuPlan);
              handleMenuClose();
            }}
          >
            <ListItemIcon>
              <Trash2 size={16} className="text-red-500" />
            </ListItemIcon>
            <ListItemText primary="Delete Plan" />
          </MenuItem>
        )}
      </Menu>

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
                  ? "bg-emerald-50 text-emerald-900 font-medium"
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
                <span className="text-gray-500">({projectName})</span>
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
    </div>
  );
};

export default AllPlans;
