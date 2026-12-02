import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Dialog,
  Menu,
  MenuItem,
  Switch,
  Tooltip,
} from "@mui/material";
import {
  ArrowLeft,
  BarChart3,
  Building2,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Download,
  Edit2,
  Eye,
  FilePlus,
  FileSpreadsheet,
  FolderKanban,
  Globe,
  Layers,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Vector as VectorSource } from "ol/source";
import GeoJSON from "ol/format/GeoJSON";
import * as XLSX from "xlsx";
import { saveAs } from "file-saver";
import { toast } from "react-toastify";
import { SelectField } from "./locationFields";

const PAGE_SIZE = 15;

const APP_TYPE_STYLES = {
  plantation: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  watershed: "bg-sky-50 text-sky-700 ring-sky-200",
  waterbody: "bg-cyan-50 text-cyan-700 ring-cyan-200",
  community_engagement: "bg-amber-50 text-amber-700 ring-amber-200",
};

const APP_TYPE_OPTIONS = [
  { value: "plantation", label: "Plantations" },
  { value: "watershed", label: "Watershed Planning" },
  { value: "waterbody", label: "Waterbody Rejuvenation" },
  { value: "community_engagement", label: "Community Engagement" },
];

const STATUS_OPTIONS = [
  { value: "Active", label: "Active", status: true },
  { value: "Inactive", label: "Inactive", status: false },
];

const AllProjects = ({ currentUser }) => {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(false);

  // filters
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedState, setSelectedState] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");
  const [selectedAppType, setSelectedAppType] = useState("");
  const [selectedOrganization, setSelectedOrganization] = useState("");
  const [projectTab, setProjectTab] = useState("enabled");
  const [page, setPage] = useState(1);

  const [openCEDialog, setOpenCEDialog] = useState(false);
  const [selectedCEProject, setSelectedCEProject] = useState(null);
  const [selectedCEFiles, setSelectedCEFiles] = useState([]);

  // Waterbody Excel Upload
  const [openWBDialog, setOpenWBDialog] = useState(false);
  const [selectedWBProject, setSelectedWBProject] = useState(null);
  const [selectedWBFiles, setSelectedWBFiles] = useState([]);
  const [openWBComputeDialog, setOpenWBComputeDialog] = useState(false);
  const [selectedWBComputeProject, setSelectedWBComputeProject] =
    useState(null);
  const [computeFiles, setComputeFiles] = useState([]);
  const [isClosestWP, setIsClosestWP] = useState(true);
  const [geeAccounts, setGeeAccounts] = useState([]);
  const [selectedGEEAccount, setSelectedGEEAccount] = useState("");
  const [disabledProjectsApi, setDisabledProjectsApi] = useState([]);

  const [settingsMenuAnchor, setSettingsMenuAnchor] = useState(null);
  const [selectedSettingsProject, setSelectedSettingsProject] = useState(null);

  const navigate = useNavigate();
  const isSuperAdmin = currentUser?.user?.is_superadmin;

  const fetchAllProjects = useCallback(async () => {
    try {
      setLoading(true);
      const token = sessionStorage.getItem("accessToken");
      const [projectsRes, statesRes, disabledRes] = await Promise.all([
        fetch(`${process.env.REACT_APP_BASEURL}api/v1/projects/`, {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            "ngrok-skip-browser-warning": "420",
            Authorization: `Bearer ${token}`,
          },
        }),
        fetch(`${process.env.REACT_APP_BASEURL}/api/v1/get_states/`),
        fetch(`${process.env.REACT_APP_BASEURL}api/v1/projects/disabled/`, {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        }),
      ]);

      if (!projectsRes.ok) {
        throw new Error(`HTTP error! Status: ${projectsRes.status}`);
      }

      const data = await projectsRes.json();
      const statesData = statesRes.ok ? await statesRes.json() : { states: [] };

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

      if (disabledRes.ok) {
        const disabledData = await disabledRes.json();
        const updatedDisabled = (Array.isArray(disabledData) ? disabledData : [])
          .map((p) => ({
            ...p,
            state_name:
              p.state_soi_name ||
              p.state_name ||
              stateMap[String(p.state)] ||
              "Unknown State",
          }))
          .sort((a, b) => (a.name || "").localeCompare(b.name || ""));
        setDisabledProjectsApi(updatedDisabled);
      }
    } catch (err) {
      console.error("Error fetching projects:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAllProjects();
  }, [fetchAllProjects]);

  useEffect(() => {
    const fetchGEEAccounts = async () => {
      const token = sessionStorage.getItem("accessToken");
      try {
        const response = await fetch(
          `${process.env.REACT_APP_BASEURL}api/v1/geeaccounts/`,
          {
            method: "GET",
            headers: {
              "Content-Type": "application/json",
              "ngrok-skip-browser-warning": "420",
              Authorization: `Bearer ${token}`,
            },
          }
        );
        const data = await response.json();
        setGeeAccounts(data);
      } catch (error) {
        console.error("Error fetching GEE accounts:", error);
      }
    };

    fetchGEEAccounts();
  }, []);

  const geeAccountOptions = useMemo(() => {
    if (!geeAccounts || typeof geeAccounts !== "object") return [];
    const opts = [];
    Object.entries(geeAccounts).forEach(([email, accounts]) => {
      if (Array.isArray(accounts)) {
        accounts.forEach((acc) => {
          opts.push({
            value: String(acc.id),
            label: acc.name,
            group: email,
          });
        });
      }
    });
    return opts;
  }, [geeAccounts]);

  // memoized filter lists
  const allProjects = useMemo(() => {
    return [...projects, ...disabledProjectsApi];
  }, [projects, disabledProjectsApi]);

  const organizations = useMemo(
    () =>
      Array.from(
        new Set(allProjects.map((p) => p.organization_name).filter(Boolean))
      ).sort((a, b) => a.localeCompare(b)),
    [allProjects]
  );

  const states = useMemo(
    () =>
      Array.from(
        new Set(allProjects.map((p) => p.state_name).filter(Boolean))
      ).sort((a, b) => a.localeCompare(b)),
    [allProjects]
  );

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allProjects.filter((p) => {
      const matchesSearch = q
        ? (p.name || "").toLowerCase().includes(q) ||
          (p.organization_name || "").toLowerCase().includes(q) ||
          (p.state_name || "").toLowerCase().includes(q) ||
          (p.app_type_display || p.app_type || "").toLowerCase().includes(q)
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
          ? (p.enabled !== false ? "active" : "inactive") ===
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

  const disabledProjects = useMemo(() => {
    return filteredProjects.filter((p) => p.enabled === false);
  }, [filteredProjects]);

  const activeList =
    projectTab === "enabled" ? enabledProjects : disabledProjects;
  const totalPages = Math.max(1, Math.ceil(activeList.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * PAGE_SIZE;
  const paginatedProjects = activeList.slice(
    startIndex,
    startIndex + PAGE_SIZE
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
    setPage(1);
  };

  const handleViewGeoJSON = async (project) => {
    const organizationName = project.organization_name;
    const projectName = project.name;

    const formattedOrganizationName = organizationName
      .replace(/\s+/g, "_")
      .toLowerCase();
    const formattedProjectName = projectName.replace(/\s+/g, "_").toLowerCase();

    const wfsurl = `${process.env.REACT_APP_IMAGE_LAYER_URL}plantation/ows?service=WFS&version=1.0.0&request=GetFeature&typeName=plantation%3A${formattedOrganizationName}_${formattedProjectName}_suitability&outputFormat=application%2Fjson`;

    let dynamicBbox = "";
    try {
      const response = await fetch(wfsurl);
      if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`);
      }
      const adminLayer = await response.json();

      const vectorSource = new VectorSource({
        features: new GeoJSON().readFeatures(adminLayer),
      });
      const extent = vectorSource.getExtent();

      dynamicBbox =
        extent[0] + "%2C" + extent[1] + "%2C" + extent[2] + "%2C" + extent[3];
      const layerName = `plantation%3A${formattedOrganizationName}_${formattedProjectName}_suitability`;

      const geojsonViewUrl = `https://geoserver.core-stack.org:8443/geoserver/plantation/wms?service=WMS&version=1.1.0&request=GetMap&layers=${layerName}&bbox=${dynamicBbox}&width=768&height=330&srs=EPSG%3A4326&styles=&format=application/openlayers`;
      window.open(geojsonViewUrl, "_blank");
    } catch (error) {
      console.error("Error generating GeoJSON view URL:", error);
      toast.error("Unable to open layer preview.");
    }
  };

  const handleDownloadGeoJSON = async (project) => {
    const organizationName = project.organization_name;
    const projectName = project.name;
    const formattedOrganizationName = organizationName
      .replace(/\s+/g, "_")
      .toLowerCase();
    const formattedProjectName = projectName.replace(/\s+/g, "_").toLowerCase();
    const geojsonUrl = `https://geoserver.core-stack.org:8443/geoserver/plantation/ows?service=WFS&version=1.0.0&request=GetFeature&typeName=plantation%3A${formattedOrganizationName}_${formattedProjectName}_suitability&maxFeatures=50&outputFormat=application%2Fjson`;

    try {
      const response = await fetch(geojsonUrl);
      const contentType = response.headers.get("content-type");

      if (!response.ok) throw new Error("Failed to fetch GeoJSON");

      if (contentType && contentType.includes("text/xml")) {
        console.warn("Received XML response instead of JSON.");
        toast.info("Layer not available yet. Please check after some time.");
        return;
      }

      const data = await response.json();
      const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
      const fileName = `${formattedOrganizationName}_${formattedProjectName}_${timestamp}.geojson`;

      const blob = new Blob([JSON.stringify(data)], {
        type: "application/json",
      });

      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Error downloading GeoJSON:", error);
      toast.error("Something went wrong while downloading the file.");
    }
  };

  const handleOpenCE = (project) => {
    setSelectedCEProject(project);
    setSelectedCEFiles([]);
    setOpenCEDialog(true);
  };

  const handleCEFileSelect = (e) => {
    const files = Array.from(e.target.files);
    const valid = files.filter((f) => f.name.endsWith(".csv"));

    if (!valid.length) return toast.error("Please upload valid CSV files.");
    setSelectedCEFiles(valid);
  };

  const handleRemoveCEFile = (index) => {
    setSelectedCEFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleUploadCE = async () => {
    if (selectedCEFiles.length === 0) {
      return toast.error("Please select CSV files first.");
    }

    const formData = new FormData();
    selectedCEFiles.forEach((f) => formData.append("files[]", f));
    formData.append("project_id", selectedCEProject.id);

    try {
      const token = sessionStorage.getItem("accessToken");
      const res = await fetch(
        `${process.env.REACT_APP_BASEURL}api/v1/map_users_to_community/`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
          body: formData,
        }
      );

      if (!res.ok) throw new Error("Upload failed");

      toast.success("Members uploaded successfully!");
      setOpenCEDialog(false);
    } catch (err) {
      toast.error("Failed to upload members!");
    }
  };

  const handleOpenWB = (project) => {
    setSelectedWBProject(project);
    setSelectedWBFiles([]);
    setOpenWBDialog(true);
  };

  const handleWBFileSelect = (e) => {
    const files = Array.from(e.target.files);
    const valid = files.filter(
      (f) => f.name.endsWith(".xlsx") || f.name.endsWith(".xls")
    );

    if (!valid.length) {
      toast.error("Please upload valid Excel files (.xls / .xlsx).");
      return;
    }

    setSelectedWBFiles(valid);
  };

  const handleRemoveWBFile = (index) => {
    setSelectedWBFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleUploadWB = async () => {
    if (!selectedWBFiles.length) {
      toast.error("Please select Excel files first.");
      return;
    }

    if (!selectedGEEAccount) {
      toast.error("Please select a GEE account.");
      return;
    }

    const formData = new FormData();
    selectedWBFiles.forEach((f) => formData.append("files", f));
    formData.append("gee_account_id", selectedGEEAccount);
    formData.append("project_id", selectedWBProject.id);
    formData.append("is_closest_wp", true);
    formData.append("is_lulc_required", true);
    formData.append("is_processing_required", true);
    formData.append("reupload", "true");

    try {
      const token = sessionStorage.getItem("accessToken");
      const res = await fetch(
        `${process.env.REACT_APP_BASEURL}api/v1/projects/${selectedWBProject.id}/waterrejuvenation/excel/`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
          body: formData,
        }
      );

      if (!res.ok) throw new Error("Upload failed");

      toast.success("Excel uploaded successfully!");
      setOpenWBDialog(false);
    } catch (err) {
      toast.error("Failed to upload Excel!");
    }
  };

  const handleOpenSettings = (e, project) => {
    setSelectedSettingsProject(project);
    setSettingsMenuAnchor(e.currentTarget);
  };

  const handleCloseSettings = () => {
    setSettingsMenuAnchor(null);
    setSelectedSettingsProject(null);
  };

  const handleToggleProject = async () => {
    if (!selectedSettingsProject) return;

    const token = sessionStorage.getItem("accessToken");
    const isEnabled = selectedSettingsProject.enabled;
    const endpoint = isEnabled ? "disable" : "enable";

    try {
      const res = await fetch(
        `${process.env.REACT_APP_BASEURL}api/v1/projects/${selectedSettingsProject.id}/${endpoint}/`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (!res.ok) throw new Error("Failed to toggle project");

      const updatedProject = await res.json();
      const enriched = {
        ...selectedSettingsProject,
        ...updatedProject,
      };

      if (updatedProject.enabled === true) {
        setDisabledProjectsApi((prev) =>
          prev.filter((p) => p.id !== updatedProject.id)
        );
        setProjects((prev) => [...prev, enriched]);
      } else {
        setProjects((prev) => prev.filter((p) => p.id !== updatedProject.id));
        setDisabledProjectsApi((prev) => [...prev, enriched]);
      }

      toast.success(
        `Project ${updatedProject.enabled ? "enabled" : "disabled"} successfully.`
      );
      handleCloseSettings();
    } catch (err) {
      console.error(err);
      toast.error("Failed to update project status.");
    }
  };

  const handleOpenWBCompute = (project) => {
    setSelectedWBComputeProject(project);
    setComputeFiles([]);
    setIsClosestWP(true);
    setOpenWBComputeDialog(true);
  };

  const handleComputeFileSelect = (e) => {
    const files = Array.from(e.target.files);
    const valid = files.filter(
      (f) => f.name.endsWith(".xlsx") || f.name.endsWith(".xls")
    );

    if (!valid.length) return toast.error("Please upload valid Excel files.");
    setComputeFiles(valid);
  };

  const handleRemoveComputeFile = (index) => {
    setComputeFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleComputeWaterbody = async () => {
    if (!computeFiles.length) return toast.error("Please select an Excel file!");

    const formData = new FormData();
    computeFiles.forEach((f) => formData.append("file", f));
    formData.append("gee_account_id", selectedGEEAccount);
    formData.append("is_closest_wp", isClosestWP);
    formData.append("is_processing_required", true);
    formData.append("is_lulc_required", true);
    formData.append("reupload", "true");
    formData.append("is_compute", true);

    try {
      const token = sessionStorage.getItem("accessToken");
      const res = await fetch(
        `${process.env.REACT_APP_BASEURL}api/v1/projects/${selectedWBComputeProject.id}/waterrejuvenation/excel/`,
        {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
          body: formData,
        }
      );

      if (!res.ok) throw new Error("Compute failed");

      toast.success("Compute started successfully!");
      setOpenWBComputeDialog(false);
    } catch (err) {
      toast.error("Failed to initiate compute.");
    }
  };

  const handleViewStats = async () => {
    if (!selectedSettingsProject) return;

    try {
      const token = sessionStorage.getItem("accessToken");
      const response = await fetch(
        `${process.env.REACT_APP_BASEURL}/api/v1/get_uploaded_result/`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            project_id: selectedSettingsProject.id,
          }),
        }
      );

      if (!response.ok) {
        throw new Error("Failed to download stats file");
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${selectedSettingsProject.name}_stats.xlsx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);

      handleCloseSettings();
    } catch (error) {
      console.error("Error downloading stats:", error);
      toast.error("Failed to download stats file.");
    }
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

  const stateOptions = states.map((s) => ({ value: s, label: s }));
  const orgOptions = organizations.map((o) => ({ value: o, label: o }));

  const renderProjectActions = (p, isDisabledTable) => (
    <div className="flex items-center justify-end gap-1.5">
      {/* Plantation */}
      {p.app_type === "plantation" && (
        <>
          <Tooltip title="Edit Project Actions">
            <button
              type="button"
              onClick={() =>
                navigate(`/projects/${p.id}/action`, { state: { project: p } })
              }
              className="p-2 rounded-lg text-indigo-600 hover:bg-indigo-50 transition-colors"
            >
              <Edit2 size={16} />
            </button>
          </Tooltip>
          <Tooltip title="View Layer">
            <button
              type="button"
              onClick={() => handleViewGeoJSON(p)}
              className="p-2 rounded-lg text-emerald-700 hover:bg-emerald-50 transition-colors"
            >
              <Eye size={16} />
            </button>
          </Tooltip>
          <Tooltip title="Download GeoJSON">
            <button
              type="button"
              onClick={() => handleDownloadGeoJSON(p)}
              className="p-2 rounded-lg text-amber-600 hover:bg-amber-50 transition-colors"
            >
              <Download size={16} />
            </button>
          </Tooltip>
        </>
      )}

      {/* Waterbody */}
      {p.app_type === "waterbody" && (!isDisabledTable || isSuperAdmin) && (
        <>
          <Tooltip title="Upload Excel">
            <button
              type="button"
              onClick={() => handleOpenWB(p)}
              className="p-2 rounded-lg text-sky-600 hover:bg-sky-50 transition-colors"
            >
              <Upload size={16} />
            </button>
          </Tooltip>
          {isSuperAdmin && (
            <Tooltip title="Compute Waterbody">
              <button
                type="button"
                onClick={() => handleOpenWBCompute(p)}
                className="p-2 rounded-lg text-emerald-700 hover:bg-emerald-50 transition-colors"
              >
                <Cpu size={16} />
              </button>
            </Tooltip>
          )}
        </>
      )}

      {/* Watershed */}
      {p.app_type === "watershed" && (
        <>
          <Tooltip title="Create Plan(s)">
            <button
              type="button"
              onClick={() =>
                navigate(`/projects/${p.id}/planCreation`, {
                  state: {
                    projectName: p.name,
                    projectId: p.id,
                    stateName: p.state_soi_name,
                    stateId: p.state_soi,
                    districtId: p.district_soi,
                    districtName: p.district_soi_name,
                    blockId: p.block,
                    blockName: p.block_name,
                  },
                })
              }
              className="p-2 rounded-lg text-emerald-700 hover:bg-emerald-50 transition-colors"
            >
              <FilePlus size={16} />
            </button>
          </Tooltip>
          <Tooltip title="View Plans">
            <button
              type="button"
              onClick={() =>
                navigate(`/projects/${p.id}/plans`, {
                  state: { projectName: p.name, projectId: p.id },
                })
              }
              className="p-2 rounded-lg text-slate-600 hover:bg-slate-100 transition-colors"
            >
              <Eye size={16} />
            </button>
          </Tooltip>
        </>
      )}

      {/* Community Engagement */}
      {p.app_type === "community_engagement" && (
        <Tooltip title="Manage Community Engagement">
          <button
            type="button"
            onClick={() => handleOpenCE(p)}
            className="p-2 rounded-lg text-sky-600 hover:bg-sky-50 transition-colors"
          >
            <Upload size={16} />
          </button>
        </Tooltip>
      )}

      {/* Project Settings */}
      {(p.app_type === "plantation" || p.app_type === "waterbody") &&
        isSuperAdmin && (
          <Tooltip title="Project Settings">
            <button
              type="button"
              onClick={(e) => handleOpenSettings(e, p)}
              className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-800 transition-colors"
            >
              <Settings size={16} />
            </button>
          </Tooltip>
        )}
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 pt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Back Link */}
        <button
          type="button"
          onClick={() => navigate("/dashboard")}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-500 hover:text-emerald-700 transition-colors"
        >
          <ArrowLeft size={16} />
          Back to Dashboard
        </button>

        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70">
              <FolderKanban size={21} />
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-2xl font-semibold tracking-tight text-gray-900">
                  All Projects
                </h1>
                {!loading && (
                  <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200/80">
                    {filteredProjects.length}
                    {hasActiveFilters ? ` of ${allProjects.length}` : " total"}
                  </span>
                )}
              </div>
              <p className="text-sm text-gray-500 mt-0.5">
                Browse, filter, and manage active and disabled projects across organizations.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={fetchAllProjects}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-2 text-sm font-medium text-gray-700 ring-1 ring-gray-200 shadow-sm hover:bg-gray-50 disabled:opacity-50 transition-colors"
            >
              <RefreshCw
                size={15}
                className={
                  loading ? "animate-spin text-emerald-700" : "text-gray-500"
                }
              />
              Refresh
            </button>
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
              onClick={() => navigate("/create-project")}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-emerald-800 transition-colors"
            >
              <Plus size={16} />
              New Project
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
                placeholder="Search by project name, organization, state, or app type..."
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
              label="App Type"
              icon={Layers}
              accent="emerald"
              options={APP_TYPE_OPTIONS}
              value={selectedAppType}
              onChange={(val) => {
                setSelectedAppType(val);
                setPage(1);
              }}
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
              onChange={(val) => {
                setSelectedState(val);
                setPage(1);
              }}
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
              onChange={(val) => {
                setSelectedOrganization(val);
                setPage(1);
              }}
              placeholder="All organizations"
              emptyOptionLabel="All Organizations"
              clearable
            />

            <SelectField
              label="Status"
              accent="emerald"
              options={STATUS_OPTIONS}
              value={selectedStatus}
              onChange={(val) => {
                setSelectedStatus(val);
                setPage(1);
              }}
              placeholder="All statuses"
              emptyOptionLabel="All Statuses"
              searchable={false}
              clearable
            />
          </div>
        </section>

        {/* Projects Table Card */}
        <section className="bg-white rounded-2xl ring-1 ring-gray-200 shadow-sm overflow-hidden">
          {/* Tabs Bar */}
          <div className="flex items-center justify-between gap-4 px-5 pt-4 border-b border-gray-200">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setProjectTab("enabled");
                  setPage(1);
                }}
                className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
                  projectTab === "enabled"
                    ? "border-emerald-600 text-emerald-800"
                    : "border-transparent text-gray-500 hover:text-gray-800"
                }`}
              >
                Enabled Projects
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                    projectTab === "enabled"
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-gray-100 text-gray-600"
                  }`}
                >
                  {enabledProjects.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setProjectTab("disabled");
                  setPage(1);
                }}
                className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
                  projectTab === "disabled"
                    ? "border-emerald-600 text-emerald-800"
                    : "border-transparent text-gray-500 hover:text-gray-800"
                }`}
              >
                Disabled Projects
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                    projectTab === "disabled"
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-gray-100 text-gray-600"
                  }`}
                >
                  {disabledProjects.length}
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
                  <div className="h-4 w-52 rounded bg-gray-200 flex-1 max-w-xs" />
                  <div className="h-6 w-28 rounded-full bg-gray-200" />
                  <div className="hidden md:block h-4 w-24 rounded bg-gray-200" />
                  <div className="hidden lg:block h-4 w-36 rounded bg-gray-200" />
                  <div className="h-6 w-16 rounded-full bg-gray-200" />
                  <div className="h-8 w-24 rounded-lg bg-gray-200 ml-auto" />
                </div>
              ))}
            </div>
          ) : activeList.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-gray-100 text-gray-400 mb-3">
                <FolderKanban size={22} />
              </div>
              <p className="text-sm font-medium text-gray-900">
                No {projectTab === "enabled" ? "enabled" : "disabled"} projects found
              </p>
              <p className="text-xs text-gray-500 mt-1">
                {hasActiveFilters
                  ? "Try adjusting or clearing your active filters."
                  : "Projects in this status will appear here."}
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
                      <th className="px-5 py-3.5">Project Name</th>
                      <th className="px-5 py-3.5">App Type</th>
                      <th className="px-5 py-3.5">State</th>
                      <th className="px-5 py-3.5">Organization</th>
                      <th className="px-5 py-3.5">Status</th>
                      <th className="px-5 py-3.5 text-right">Actions</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-gray-100">
                    {paginatedProjects.map((p, i) => {
                      const serial = startIndex + i + 1;
                      const badgeClass =
                        APP_TYPE_STYLES[p.app_type] ||
                        "bg-gray-100 text-gray-700 ring-gray-200";
                      return (
                        <tr
                          key={p.id}
                          className="hover:bg-emerald-50/40 transition-colors"
                        >
                          <td className="px-5 py-3.5 text-xs font-medium text-gray-400 tabular-nums">
                            {serial}
                          </td>
                          <td className="px-5 py-3.5 font-medium text-gray-900">
                            {p.name}
                          </td>
                          <td className="px-5 py-3.5 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${badgeClass}`}
                            >
                              {p.app_type_display || p.app_type || "N/A"}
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
                          <td className="px-5 py-3.5 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${
                                p.enabled
                                  ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                                  : "bg-red-50 text-red-700 ring-red-200"
                              }`}
                            >
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${
                                  p.enabled ? "bg-emerald-500" : "bg-red-500"
                                }`}
                              />
                              {p.enabled ? "Active" : "Inactive"}
                            </span>
                          </td>
                          <td className="px-5 py-3.5 whitespace-nowrap">
                            {renderProjectActions(p, projectTab === "disabled")}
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
                    {Math.min(startIndex + PAGE_SIZE, activeList.length)}
                  </strong>{" "}
                  of{" "}
                  <strong className="font-semibold text-gray-700">
                    {activeList.length}
                  </strong>{" "}
                  {projectTab === "enabled" ? "enabled" : "disabled"} projects
                </span>

                {totalPages > 1 && (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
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
                        setPage((p) => Math.min(totalPages, p + 1))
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

      {/* Settings Menu */}
      <Menu
        anchorEl={settingsMenuAnchor}
        open={Boolean(settingsMenuAnchor)}
        onClose={handleCloseSettings}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        PaperProps={{
          elevation: 3,
          sx: { borderRadius: 2.5, minWidth: 230, mt: 0.5 },
        }}
      >
        <MenuItem disabled sx={{ fontWeight: 600, fontSize: "0.8125rem" }}>
          {selectedSettingsProject?.name}
        </MenuItem>
        <MenuItem
          sx={{
            display: "flex",
            justifyContent: "space-between",
            fontSize: "0.875rem",
          }}
        >
          <span className="text-gray-700">Enabled</span>
          <Switch
            checked={selectedSettingsProject?.enabled === true}
            onChange={handleToggleProject}
            color="success"
            size="small"
          />
        </MenuItem>
        <MenuItem onClick={handleViewStats} sx={{ fontSize: "0.875rem" }}>
          <BarChart3 size={16} className="mr-2.5 text-emerald-700" />
          View Stats
        </MenuItem>
      </Menu>

      {/* Community Engagement Upload Dialog */}
      <Dialog
        open={openCEDialog}
        onClose={() => setOpenCEDialog(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3, overflow: "hidden" } }}
      >
        <div className="bg-white">
          <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-gray-100">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <Upload size={19} />
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-semibold text-gray-900 truncate">
                  Manage Community
                </h2>
                <p className="text-xs text-gray-500 truncate mt-0.5">
                  {selectedCEProject?.name}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpenCEDialog(false)}
              className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors"
            >
              <X size={18} />
            </button>
          </div>

          <div className="px-6 py-5 space-y-4">
            <input
              id="ce-upload"
              type="file"
              accept=".csv"
              multiple
              hidden
              onChange={handleCEFileSelect}
            />
            <label
              htmlFor="ce-upload"
              className="flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-gray-300 bg-gray-50/70 px-6 py-7 text-center cursor-pointer hover:border-emerald-400 hover:bg-emerald-50/40 transition-colors"
            >
              <Upload size={22} className="text-emerald-600" />
              <span className="text-sm font-medium text-gray-800">
                Click to select CSV files
              </span>
              <span className="text-xs text-gray-500">
                Supports multiple .csv member lists
              </span>
            </label>

            {selectedCEFiles.length > 0 && (
              <div className="rounded-xl border border-gray-200 divide-y divide-gray-100 bg-gray-50/60">
                {selectedCEFiles.map((f, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-sm text-gray-700"
                  >
                    <span className="truncate">{f.name}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveCEFile(i)}
                      className="p-1 rounded-md text-red-500 hover:bg-red-50 transition-colors"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5 px-6 py-4 bg-gray-50 border-t border-gray-100">
            <button
              type="button"
              onClick={() => setOpenCEDialog(false)}
              className="px-4 py-2 rounded-lg text-sm font-medium text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={selectedCEFiles.length === 0}
              onClick={handleUploadCE}
              className="px-5 py-2 rounded-lg text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 disabled:bg-emerald-300 disabled:cursor-not-allowed transition-colors shadow-sm"
            >
              Upload Members
            </button>
          </div>
        </div>
      </Dialog>

      {/* Waterbody Excel Upload Dialog */}
      <Dialog
        open={openWBDialog}
        onClose={() => setOpenWBDialog(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3, overflow: "visible" } }}
      >
        <div className="bg-white rounded-xl">
          <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-gray-100 rounded-t-xl">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <FileSpreadsheet size={19} />
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-semibold text-gray-900 truncate">
                  Upload Waterbody Excel
                </h2>
                <p className="text-xs text-gray-500 truncate mt-0.5">
                  {selectedWBProject?.name}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpenWBDialog(false)}
              className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors"
            >
              <X size={18} />
            </button>
          </div>

          <div className="px-6 py-5 space-y-4">
            <input
              id="wb-upload"
              type="file"
              accept=".xls,.xlsx"
              multiple
              hidden
              onChange={handleWBFileSelect}
            />
            <label
              htmlFor="wb-upload"
              className="flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-gray-300 bg-gray-50/70 px-6 py-7 text-center cursor-pointer hover:border-emerald-400 hover:bg-emerald-50/40 transition-colors"
            >
              <FileSpreadsheet size={22} className="text-emerald-600" />
              <span className="text-sm font-medium text-gray-800">
                Click to select Excel files
              </span>
              <span className="text-xs text-gray-500">
                Supports .xls and .xlsx workbooks
              </span>
            </label>

            {selectedWBFiles.length > 0 && (
              <div className="rounded-xl border border-gray-200 divide-y divide-gray-100 bg-gray-50/60">
                {selectedWBFiles.map((f, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-sm text-gray-700"
                  >
                    <span className="truncate">{f.name}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveWBFile(i)}
                      className="p-1 rounded-md text-red-500 hover:bg-red-50 transition-colors"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <SelectField
              label="GEE Account"
              accent="emerald"
              options={geeAccountOptions}
              value={selectedGEEAccount}
              onChange={setSelectedGEEAccount}
              placeholder="Select a GEE account..."
              clearable
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 px-6 py-4 bg-gray-50 border-t border-gray-100 rounded-b-xl">
            <button
              type="button"
              onClick={() => setOpenWBDialog(false)}
              className="px-4 py-2 rounded-lg text-sm font-medium text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={selectedWBFiles.length === 0}
              onClick={handleUploadWB}
              className="px-5 py-2 rounded-lg text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 disabled:bg-emerald-300 disabled:cursor-not-allowed transition-colors shadow-sm"
            >
              Upload Excel
            </button>
          </div>
        </div>
      </Dialog>

      {/* Waterbody Compute Dialog */}
      <Dialog
        open={openWBComputeDialog}
        onClose={() => setOpenWBComputeDialog(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3, overflow: "visible" } }}
      >
        <div className="bg-white rounded-xl">
          <div className="flex items-center justify-between gap-3 px-6 py-4 border-b border-gray-100 rounded-t-xl">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <Cpu size={19} />
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-semibold text-gray-900 truncate">
                  Compute Waterbody
                </h2>
                <p className="text-xs text-gray-500 truncate mt-0.5">
                  {selectedWBComputeProject?.name}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpenWBComputeDialog(false)}
              className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors"
            >
              <X size={18} />
            </button>
          </div>

          <div className="px-6 py-5 space-y-4">
            <input
              id="wb-compute-upload"
              type="file"
              accept=".xls,.xlsx"
              multiple
              hidden
              onChange={handleComputeFileSelect}
            />
            <label
              htmlFor="wb-compute-upload"
              className="flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-gray-300 bg-gray-50/70 px-6 py-7 text-center cursor-pointer hover:border-emerald-400 hover:bg-emerald-50/40 transition-colors"
            >
              <FileSpreadsheet size={22} className="text-emerald-600" />
              <span className="text-sm font-medium text-gray-800">
                Click to select Excel files
              </span>
              <span className="text-xs text-gray-500">
                Supports .xls and .xlsx workbooks
              </span>
            </label>

            {computeFiles.length > 0 && (
              <div className="rounded-xl border border-gray-200 divide-y divide-gray-100 bg-gray-50/60">
                {computeFiles.map((f, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between gap-2 px-3.5 py-2.5 text-sm text-gray-700"
                  >
                    <span className="truncate">{f.name}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveComputeFile(i)}
                      className="p-1 rounded-md text-red-500 hover:bg-red-50 transition-colors"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <label className="flex items-center justify-between gap-4 rounded-xl px-4 py-3 ring-1 ring-gray-200 cursor-pointer hover:bg-gray-50 transition-colors">
              <div>
                <p className="text-sm font-medium text-gray-900">
                  Use Closest WP
                </p>
                <p className="text-xs text-gray-500">
                  Match waterbodies against the nearest watershed polygon.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={isClosestWP}
                onClick={() => setIsClosestWP((prev) => !prev)}
                className={`relative w-10 h-6 rounded-full shrink-0 transition-colors ${
                  isClosestWP ? "bg-emerald-600" : "bg-gray-300"
                }`}
              >
                <span
                  className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white shadow transition-transform ${
                    isClosestWP ? "translate-x-4" : ""
                  }`}
                />
              </button>
            </label>

            <SelectField
              label="GEE Account"
              accent="emerald"
              options={geeAccountOptions}
              value={selectedGEEAccount}
              onChange={setSelectedGEEAccount}
              placeholder="Select a GEE account..."
              clearable
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 px-6 py-4 bg-gray-50 border-t border-gray-100 rounded-b-xl">
            <button
              type="button"
              onClick={() => setOpenWBComputeDialog(false)}
              className="px-4 py-2 rounded-lg text-sm font-medium text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!computeFiles.length}
              onClick={handleComputeWaterbody}
              className="px-5 py-2 rounded-lg text-sm font-medium text-white bg-emerald-700 hover:bg-emerald-800 disabled:bg-emerald-300 disabled:cursor-not-allowed transition-colors shadow-sm"
            >
              Compute
            </button>
          </div>
        </div>
      </Dialog>
    </div>
  );
};

export default AllProjects;
