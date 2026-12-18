import React, { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import { Pencil, Download, Search, X, MapPin } from "lucide-react";
import {
  getPlans,
  getStates,
  getDistricts,
  getBlocks,
  getGPsTehsilWise,
  mapPlanToGP,
  exportYuktdharaData,
  getGPByCode,
  getGPMapped,
  getDistrictOrg,
  getTehsilOrg,
} from "./base_function";


const PlansPage = () => {
  const { organizationId } = useParams();
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statesMap, setStatesMap] = useState({});
  const [districtsMap, setDistrictsMap] = useState({});
  const [blocksMap, setBlocksMap] = useState({});
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [gpOptions, setGpOptions] = useState([]);
  const [selectedGP, setSelectedGP] = useState("");
  const [showGPModal, setShowGPModal] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [gpMap, setGpMap] = useState({});
  const [gpExportOptions, setGpExportOptions] = useState([]);
  const [showExportDropdown, setShowExportDropdown] = useState(false);
  const [showExportModal, setShowExportModal] = useState(false);
  const [districtOptions, setDistrictOptions] = useState([]);
  const [tehsilOptions, setTehsilOptions] = useState([]);
  const [selectedDistrict, setSelectedDistrict] = useState("");
  const [selectedTehsil, setSelectedTehsil] = useState("");
  const [selectedExportGP, setSelectedExportGP] = useState("");

  const handleExportDropdown = async () => {
    try {
      const response = await getDistrictOrg(
        organizationId
      );

      setDistrictOptions(response.data || []);

      setShowExportModal(true);
    } catch (err) {
      console.error(err);

      toast.error("Failed to load districts");
    }
  };

  const handleDistrictChange = async (districtId) => {
    try {
      setSelectedDistrict(districtId);

      setSelectedTehsil("");

      setSelectedExportGP("");

      setGpExportOptions([]);

      const response = await getTehsilOrg(
        organizationId,
        districtId
      );

      setTehsilOptions(response.data || []);
    } catch (err) {
      console.error(err);

      toast.error("Failed to load tehsils");
    }
  };

  const handleTehsilChange = async (tehsilId) => {
    try {
      setSelectedTehsil(tehsilId);

      setSelectedExportGP("");

      const gpData = await getGPMapped(
        organizationId,
        tehsilId
      );

      setGpExportOptions(gpData || []);
    } catch (err) {
      console.error(err);

      toast.error("Failed to load GP list");
    }
  };

  const handleGPExport = async (gpCode) => {
    const selectedGPData = gpExportOptions.find(
      (gp) => gp.gp === Number(gpCode)
    );

    await handleExport(selectedGPData);

    setShowExportModal(false);

    setSelectedDistrict("");

    setSelectedTehsil("");

    setSelectedExportGP("");

    setDistrictOptions([]);

    setTehsilOptions([]);

    setGpExportOptions([]);
  };

  const handleExport = async (gp) => {
    try {
      toast.info("Preparing download...");

      const blob = await exportYuktdharaData(gp.gp);

      const url = window.URL.createObjectURL(blob);

      const link = document.createElement("a");

      link.href = url;

      link.download = `Yuktdhara_${gp.gp__gram_panchayat_name}.zip`;

      document.body.appendChild(link);

      link.click();

      link.remove();

      window.URL.revokeObjectURL(url);

      toast.success("Download Available");
    } catch (err) {
      console.error(err);

      toast.error("Export failed");
    }
  };

  const handleMapGPClick = async (plan) => {
    try {
      setSelectedPlan(plan);

      const data = await getGPsTehsilWise(plan.id);

      setGpOptions(data.data || []);

      setShowGPModal(true);
    } catch (err) {
      console.error(err);
      toast.error("Failed to load Gram Panchayats");
    }
  };

  const handleSaveGP = async () => {
    try {
      const payload = {
        plan_id: selectedPlan.id,
        gp_id: selectedGP,
      };

      const response = await mapPlanToGP(payload);

      if (response.success) {
        toast.success(response.message);

        setPlans((prevPlans) =>
          prevPlans.map((plan) =>
            plan.id === selectedPlan.id
              ? {
                  ...plan,
                  gp: Number(selectedGP),
                  gram_panchayat:
                    response.data.gp_name,
                }
              : plan
          )
        );

        setGpMap((prev) => ({
          ...prev,
          [selectedGP]: response.data.gp_name,
        }));

        setShowGPModal(false);
        setSelectedGP("");
      } else {
        toast.error("Failed to map GP");
      }
    } catch (err) {
      console.error(err);
      toast.error("Something went wrong");
    }
  };

  useEffect(() => {
    loadStates();
  }, []);

  useEffect(() => {
    fetchPlans();
  }, [organizationId, currentPage]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm);
    }, 500);

    return () => clearTimeout(timer);
  }, [searchTerm]);

  const loadStates = async () => {
    try {
      const states = await getStates();

      const stateObj = {};

      states.forEach((state) => {
        stateObj[state.id] = state.state_name;
      });

      setStatesMap(stateObj);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchPlans = async () => {
    try {
      const response = await getPlans(
        organizationId,
        currentPage
      );

      const data = response.results || [];

      setPlans(data);

      setTotalPages(
        Math.ceil(response.count / 10)
      );

      // Fetch districts
      const uniqueStates = [
        ...new Set(data.map((p) => p.state_soi)),
      ];

      for (const stateCode of uniqueStates) {
        const districts = await getDistricts(stateCode);

        const districtObj = {};

        districts.forEach((district) => {
          districtObj[district.id] =
            district.district_name;
        });

        setDistrictsMap((prev) => ({
          ...prev,
          ...districtObj,
        }));
      }

      // Fetch blocks
      const uniqueDistricts = [
        ...new Set(data.map((p) => p.district_soi)),
      ];

      for (const districtCode of uniqueDistricts) {
        const blocks = await getBlocks(districtCode);

        const blockObj = {};

        blocks.forEach((block) => {
          blockObj[block.id] =
            block.block_name;
        });

        setBlocksMap((prev) => ({
          ...prev,
          ...blockObj,
        }));
      }

      const uniqueGPs = [
          ...new Set(data.map((p) => p.gp).filter(Boolean)),
        ];

      for (const gpCode of uniqueGPs) {
        const gpData = await getGPByCode(gpCode);

        if (gpData.length) {
          setGpMap((prev) => ({
            ...prev,
            [gpCode]:
              gpData[0].gram_panchayat_name,
          }));
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };


  const searchFields = [
    "plan",
  ];

  const filteredPlans = plans.filter((plan) =>
    searchFields.some((field) =>
      String(plan[field] || "")
        .toLowerCase()
        .includes(debouncedSearch.toLowerCase())
    )
  );

  return (
    <div className="min-h-screen bg-[#f8faf9] pt-20 pb-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0d352c] via-[#144a3d] to-[#0a2620] px-7 py-6 text-white shadow-sm">
          <div className="pointer-events-none absolute -top-20 -right-16 h-56 w-56 rounded-full bg-emerald-400/15 blur-3xl" />
          <div className="relative z-10">
            <p className="text-xs font-medium uppercase tracking-wider text-emerald-200/80 mb-1.5">
              Yuktdhara Integration
            </p>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
              Organization Plans (DPR Completed &amp; Reviewed)
            </h1>
            <p className="text-sm text-emerald-100/80 mt-1">
              Map Gram Panchayats to reviewed plans and export Yuktdhara data packages
            </p>
          </div>
        </section>

        <div className="bg-white rounded-2xl border border-gray-200/80 shadow-sm p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[240px] max-w-md">
            <Search
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
            />
            <input
              type="text"
              placeholder="Search plans..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-xl border border-gray-200 bg-gray-50/50 pl-10 pr-4 py-2 text-sm text-gray-800 placeholder:text-gray-400 focus:bg-white focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 transition-colors"
            />
          </div>

          <div className="relative inline-block">
            <button
              type="button"
              onClick={handleExportDropdown}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors"
            >
              <Download size={15} />
              <span>Export Yuktdhara Data</span>
            </button>

            {showExportDropdown && (
              <div
                className="absolute top-12 right-0 w-64 bg-white border border-gray-200 rounded-xl shadow-xl z-50 max-h-72 overflow-y-auto"
              >
                {gpExportOptions?.length ? (
                  gpExportOptions.map((gp) => (
                    <button
                      key={gp.gp}
                      type="button"
                      onClick={() => {
                        handleExport(gp);
                        setShowExportDropdown(false);
                      }}
                      className="w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-emerald-50 hover:text-emerald-900 border-b border-gray-100 last:border-b-0 transition-colors"
                    >
                      {gp.gp__gram_panchayat_name}
                    </button>
                  ))
                ) : (
                  <div className="px-4 py-3 text-sm text-gray-500">
                    No GP Available
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {loading ? (
          <div className="bg-white rounded-2xl border border-gray-200/80 shadow-sm py-20 flex flex-col items-center justify-center gap-3">
            <div className="w-10 h-10 border-4 border-emerald-200 border-t-emerald-700 rounded-full animate-spin" />
            <p className="text-sm font-medium text-gray-500">Loading plans...</p>
          </div>
        ) : (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200/80 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-100">
                <thead className="bg-gray-50/80 border-b border-gray-200/80">
                  <tr>
                    <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                      Plan Name
                    </th>
                    <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                      Project
                    </th>
                    <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                      Facilitator
                    </th>
                    <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                      State
                    </th>
                    <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                      District
                    </th>
                    <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                      Tehsil
                    </th>
                    <th className="px-5 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-gray-500">
                      Gram Panchayat
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100 bg-white">
                  {filteredPlans.map((plan) => {
                    const isGPMapped = plan.gp && plan.gp !== "-";
                    const gpName = gpMap[plan.gp];

                    return (
                      <tr
                        key={plan.id}
                        className="hover:bg-emerald-50/40 transition-colors"
                      >
                        <td className="px-5 py-3.5 text-sm font-medium text-gray-900">
                          {plan.plan || "—"}
                        </td>
                        <td className="px-5 py-3.5 text-sm text-gray-700">
                          {plan.project_name || "—"}
                        </td>
                        <td className="px-5 py-3.5 text-sm text-gray-700">
                          {plan.facilitator_name || "—"}
                        </td>
                        <td className="px-5 py-3.5 text-sm text-gray-700">
                          {statesMap[plan.state_soi] || "—"}
                        </td>
                        <td className="px-5 py-3.5 text-sm text-gray-700">
                          {districtsMap[plan.district_soi] || "—"}
                        </td>
                        <td className="px-5 py-3.5 text-sm text-gray-700">
                          {blocksMap[plan.tehsil_soi] || "—"}
                        </td>
                        <td className="px-5 py-3.5 text-sm">
                          <div className="flex items-center justify-between gap-3">
                            {isGPMapped && gpName ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200/80 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
                                <MapPin size={12} />
                                {gpName}
                              </span>
                            ) : (
                              <span className="text-gray-400">—</span>
                            )}

                            <button
                              type="button"
                              onClick={() => handleMapGPClick(plan)}
                              title="Map Gram Panchayat"
                              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50/70 px-2.5 py-1 text-xs font-medium text-emerald-800 hover:bg-emerald-100 hover:border-emerald-300 transition-colors shrink-0"
                            >
                              <Pencil size={13} />
                              <span>Edit</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {!filteredPlans.length && (
              <div className="text-center py-12 text-sm text-gray-500">
                No plans found
              </div>
            )}

            <div className="flex items-center justify-between gap-4 px-5 py-3.5 border-t border-gray-100 bg-gray-50/50">
              <span className="text-xs font-medium text-gray-500">
                Page <span className="font-semibold text-gray-800">{currentPage}</span> of{" "}
                <span className="font-semibold text-gray-800">{totalPages}</span>
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage((prev) => prev - 1)}
                  className="px-3.5 py-1.5 rounded-lg border border-gray-200 bg-white text-xs font-medium text-gray-700 hover:bg-emerald-50 hover:border-emerald-200 hover:text-emerald-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  Previous
                </button>

                <button
                  type="button"
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage((prev) => prev + 1)}
                  className="px-3.5 py-1.5 rounded-lg bg-emerald-700 text-xs font-medium text-white hover:bg-emerald-800 disabled:bg-emerald-300 disabled:cursor-not-allowed transition-colors shadow-sm"
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {showGPModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-[2px] flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-gray-200 w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <h2 className="text-base font-semibold text-gray-900">
                Map Gram Panchayat
              </h2>
              <button
                type="button"
                onClick={() => setShowGPModal(false)}
                className="p-1 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-2">
                  Gram Panchayat
                </label>
                <select
                  value={selectedGP}
                  onChange={(e) => setSelectedGP(e.target.value)}
                  className="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-800 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20"
                >
                  <option value="">Select Gram Panchayat</option>
                  {gpOptions.map((gp) => (
                    <option
                      key={gp.gram_panchayat_code}
                      value={gp.gram_panchayat_code}
                    >
                      {gp.gram_panchayat_name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowGPModal(false)}
                  className="px-4 py-2 rounded-lg border border-gray-200 bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  disabled={!selectedGP}
                  onClick={handleSaveGP}
                  className="px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-sm font-medium text-white disabled:bg-emerald-300 disabled:cursor-not-allowed transition-colors shadow-sm"
                >
                  Save
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showExportModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-[2px] flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-gray-200 w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <h2 className="text-base font-semibold text-gray-900">
                Export Yuktdhara Data
              </h2>
              <button
                type="button"
                onClick={() => setShowExportModal(false)}
                className="p-1 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1.5">
                  District
                </label>
                <select
                  value={selectedDistrict}
                  onChange={(e) => handleDistrictChange(e.target.value)}
                  className="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-800 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20"
                >
                  <option value="">Select District</option>
                  {districtOptions.map((district) => (
                    <option
                      key={district.district_soi}
                      value={district.district_soi}
                    >
                      {district.district_soi__district_name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1.5">
                  Tehsil
                </label>
                <select
                  value={selectedTehsil}
                  onChange={(e) => handleTehsilChange(e.target.value)}
                  disabled={!selectedDistrict}
                  className="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-800 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed"
                >
                  <option value="">Select Tehsil</option>
                  {tehsilOptions.map((tehsil) => (
                    <option
                      key={tehsil.tehsil_soi}
                      value={tehsil.tehsil_soi}
                    >
                      {tehsil.tehsil_soi__tehsil_name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-gray-500 mb-1.5">
                  Gram Panchayat
                </label>
                <select
                  value={selectedExportGP}
                  onChange={(e) => setSelectedExportGP(e.target.value)}
                  disabled={!selectedTehsil}
                  className="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-800 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed"
                >
                  <option value="">Select Gram Panchayat</option>
                  {gpExportOptions.map((gp) => (
                    <option key={gp.gp} value={gp.gp}>
                      {gp.gp__gram_panchayat_name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowExportModal(false)}
                  className="px-4 py-2 rounded-lg border border-gray-200 bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  disabled={!selectedExportGP}
                  onClick={() => handleGPExport(selectedExportGP)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-sm font-medium text-white disabled:bg-emerald-300 disabled:cursor-not-allowed transition-colors shadow-sm"
                >
                  <Download size={14} />
                  <span>Export</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <ToastContainer position="top-right" />
    </div>
  );
};

export default PlansPage;