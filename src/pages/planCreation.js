import React, { useState, useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ToastContainer, toast } from "react-toastify";
import { ArrowLeft } from "lucide-react";
import Select from "react-select";

const PlanCreation = ({ onClose, onPlanSaved }) => {
  const location = useLocation();
  const navigate = useNavigate();

  const {
    projectName,
    stateName,
    stateId,
    projectId,
    planId,
    districtId,
    districtName,
    blockId,
    blockName,
  } = location.state || {};

  const [statesList, setStatesList] = useState([]);
  const [districtsList, setDistrictsList] = useState([]);
  const [blocksList, setBlocksList] = useState([]);
  const [state, setState] = useState({
    id: stateId || "",
    name: stateName || "",
  });
  const [district, setDistrict] = useState({
    id: districtId || "",
    name: districtName || "",
  });
  const [block, setBlock] = useState({
    id: blockId || "",
    name: blockName || "",
  });
  const [facilitator, setFacilitator] = useState({
    username: "",
    first_name: "",
    last_name: "",
  });
  const [plan, setPlan] = useState("");
  const [villageName, setVillageName] = useState("");
  const [gramPanchayat, setGramPanchayat] = useState("");
  const [latitude, setLatitude] = useState("");
  const [longitude, setLongitude] = useState("");
  const [isEditMode, setIsEditMode] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [users, setUsers] = useState([]);
  const selectRef = useRef(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [forceCloseMenu, setForceCloseMenu] = useState(false);

  const loadUsers = async () => {
    try {
      const token = sessionStorage.getItem("accessToken");
      const response = await fetch(
        `${process.env.REACT_APP_BASEURL}api/v1/users/`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            "ngrok-skip-browser-warning": "420",
            Authorization: `Bearer ${token}`,
          },
        },
      );

      const data = await response.json();

      // Handle both array and paginated formats
      const usersArray = Array.isArray(data)
        ? data
        : Array.isArray(data.results)
          ? data.results
          : [];

      // Sort alphabetically by first name, fallback to username
      const sortedUsers = usersArray.sort((a, b) =>
        (a.first_name || a.username || "").localeCompare(
          b.first_name || b.username || "",
        ),
      );

      setUsers(sortedUsers);
    } catch (error) {
      console.error("Error fetching users:", error);
    }
  };

  const options = [
    ...users.map((user) => ({
      value: user.username || user.name,
      label: `${user.username || user.name} (${user.first_name || ""} ${
        user.last_name || ""
      })`,
    })),
    { value: "others", label: "Others" },
  ];

  useEffect(() => {
    loadUsers();
  }, []);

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

  useEffect(() => {
    if (state.id) {
      fetchDistricts(state.id);
    }
  }, [state.id]);

  useEffect(() => {
    if (districtId) {
      setDistrict({ id: districtId, name: districtName || "" });
      setBlock({ id: blockId, name: blockName || "" });

      fetchBlocks(districtId);
    }
  }, [districtId]);

  const fetchDistricts = async (stateId) => {
    try {
      const res = await fetch(
        `${process.env.REACT_APP_BASEURL}/api/v1/get_districts/${stateId}/`,
      );
      const data = await res.json();
      const activeDistricts = (data.districts || []).filter(
        (d) => d.active_status === true,
      );

      // Sort alphabetically by district_name
      activeDistricts.sort((a, b) =>
        a.district_name.localeCompare(b.district_name),
      );
      setDistrictsList(activeDistricts);
      return activeDistricts;
    } catch (error) {
      console.error(error);
      return [];
    }
  };

  const fetchBlocks = async (districtId) => {
    try {
      const res = await fetch(
        `${process.env.REACT_APP_BASEURL}/api/v1/get_blocks/${districtId}/`,
      );
      const data = await res.json();
      const activeBlocks = (data.blocks || [])
        .filter((b) => b.active_status === true)
        .sort((a, b) => a.block_name.localeCompare(b.block_name));

      setBlocksList(activeBlocks);
      return activeBlocks;
    } catch (error) {
      console.error(error);
      return [];
    }
  };

  const handleDistrictChange = (e) => {
    const [id, name] = e.target.value.split("_");
    setDistrict({ id, name });
    setBlock({ id: "", name: "" });
    fetchBlocks(id);
  };

  const handleBlockChange = (e) => {
    const [id, name] = e.target.value.split("_");
    setBlock({ id, name });
  };

  const resetForm = () => {
    // setState({ id: "", name: "" });
    setDistrict({ id: "", name: "" });
    setBlock({ id: "", name: "" });
    setFacilitator("");
    setPlan("");
    setVillageName("");
    setGramPanchayat("");
    setLatitude("");
    setLongitude("");
    setShowConfirm(false);
  };

  useEffect(() => {
    if (planId && statesList.length) {
      setIsEditMode(true);
      fetchPlanDetails(planId);
    }
  }, [planId, statesList]);

  const fetchPlanDetails = async (id) => {
    try {
      const token = sessionStorage.getItem("accessToken");
      const res = await fetch(
        `${process.env.REACT_APP_BASEURL}api/v1/projects/${projectId}/watershed/plans/${id}/`,
        {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
            Accept: "application/json",
            "ngrok-skip-browser-warning": "1",
          },
        },
      );
      const data = await res.json();

      const stateNameFromList =
        statesList.find((s) => String(s.id) === String(data.state_soi))
          ?.state_name || "";

      setState({ id: data.state_soi, name: stateNameFromList });

      const districts = await fetchDistricts(data.state_soi);
      const districtName =
        districts.find((d) => String(d.id) === String(data.district_soi))
          ?.district_name || "";
      setDistrict({ id: data.district_soi, name: districtName });

      //  Fetch blocks for the district and set selected block
      const blocks = await fetchBlocks(data.district_soi);
      const blockName =
        blocks.find((b) => String(b.id) === String(data.tehsil_soi))
          ?.block_name || "";
      setBlock({ id: data.tehsil_soi, name: blockName });

      //  Set other fields
      setFacilitator(data.facilitator_name || "");
      setPlan(data.plan || "");
      setVillageName(data.village_name || "");
      setGramPanchayat(data.gram_panchayat || "");
      setLatitude(
        data.latitude !== null && data.latitude !== undefined
          ? String(data.latitude)
          : ""
      );
      setLongitude(
        data.longitude !== null && data.longitude !== undefined
          ? String(data.longitude)
          : ""
      );
    } catch (error) {
      console.error("Error fetching plan details:", error);
    }
  };

  const handlePlanCreation = async (e) => {
    e.preventDefault();
    const token = sessionStorage.getItem("accessToken");

    const trimmedLat = String(latitude).trim();
    const trimmedLng = String(longitude).trim();

    if (trimmedLat !== "") {
      const parsedLat = Number(trimmedLat);
      if (Number.isNaN(parsedLat) || parsedLat < -90 || parsedLat > 90) {
        toast.error("Latitude must be a valid number between -90 and 90.");
        return;
      }
    }

    if (trimmedLng !== "") {
      const parsedLng = Number(trimmedLng);
      if (Number.isNaN(parsedLng) || parsedLng < -180 || parsedLng > 180) {
        toast.error("Longitude must be a valid number between -180 and 180.");
        return;
      }
    }

    const payload = {
      plan,
      state_soi: parseInt(state.id),
      district_soi: parseInt(district.id),
      tehsil_soi: parseInt(block.id),
      village_name: villageName,
      gram_panchayat: gramPanchayat,
      // facilitator_name: facilitator.first_name,
      facilitator_name:
        `${facilitator.first_name} ${facilitator.last_name || ""}`.trim(),
      enabled: true,
      ...(trimmedLat !== "" && { latitude: parseFloat(trimmedLat) }),
      ...(trimmedLng !== "" && { longitude: parseFloat(trimmedLng) }),
    };

    try {
      const url = planId
        ? `${process.env.REACT_APP_BASEURL}api/v1/projects/${projectId}/watershed/plans/${planId}/`
        : `${process.env.REACT_APP_BASEURL}api/v1/projects/${projectId}/watershed/plans/`;

      const method = planId ? "PATCH" : "POST";

      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        // Show API error messages in toast
        if (data.message && Array.isArray(data.message)) {
          toast.error(data.message[0]);
        } else {
          toast.error("Error saving plan");
        }
        return;
      }

      // Success
      toast.success(planId ? "Plan updated!" : "Plan created!");
      setShowConfirm(false);
      resetForm();
      if (onPlanSaved) onPlanSaved(data);
      if (onClose) onClose();
      if (isEditMode) {
        navigate(`/projects/${projectId}/plans`);
      }
        } catch (error) {
      console.error(error);
      toast.error("Error saving plan");
    }
  };

  return (
    <div className="min-h-screen bg-[#f8faf9] pt-20 pb-10 px-4 sm:px-6 lg:px-8">
      <ToastContainer />
      <div className="max-w-4xl mx-auto space-y-6">
        <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0d352c] via-[#144a3d] to-[#0a2620] px-7 py-6 text-white shadow-sm">
          <div className="pointer-events-none absolute -top-20 -right-16 h-56 w-56 rounded-full bg-emerald-400/15 blur-3xl" />
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-emerald-200/80 mb-1.5">
                Watershed Plan Management
              </p>
              <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
                {isEditMode ? "Edit Plan" : "Plan Creation"}
              </h1>
              <p className="text-sm text-emerald-100/80 mt-1">
                Fill in the details to {isEditMode ? "update" : "create"} a watershed plan for project:{" "}
                <span className="font-semibold text-white">{projectName}</span>
              </p>
            </div>

            <button
              type="button"
              onClick={() => navigate(`/projects/${projectId}/plans`)}
              className="inline-flex items-center gap-2 rounded-lg border border-emerald-400/30 bg-white/10 px-4 py-2 text-sm font-medium text-white hover:bg-white/20 transition-colors"
            >
              <ArrowLeft size={16} />
              <span>Back to Projects</span>
            </button>
          </div>
        </section>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-200/80 p-6 sm:p-8">
        {/* Form */}
        <form className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* State */}
          <div>
            <label className="block mb-2 text-xs font-semibold uppercase tracking-wider text-gray-600">
              State <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={state.name}
              disabled
              className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl bg-gray-100 text-gray-600 cursor-not-allowed"
            />
          </div>

          {/* District */}
          <div>
            <label className="block mb-2 text-xs font-semibold uppercase tracking-wider text-gray-600">
              District <span className="text-red-500">*</span>
            </label>
            {isEditMode ? (
              <input
                type="text"
                value={district.name}
                disabled
                className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl bg-gray-100 text-gray-600 cursor-not-allowed"
              />
            ) : (
              <select
                value={
                  district.id && district.name
                    ? `${district.id}_${district.name}`
                    : ""
                }
                onChange={handleDistrictChange}
                className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-xl bg-white text-gray-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 transition-colors"
              >
                <option value="">Select district</option>
                {districtsList.map((d) => (
                  <option key={d.id} value={`${d.id}_${d.district_name}`}>
                    {d.district_name}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Block */}
          <div>
            <label className="block mb-2 text-xs font-semibold uppercase tracking-wider text-gray-600">
              Block <span className="text-red-500">*</span>
            </label>
            {isEditMode ? (
              <input
                type="text"
                value={block.name}
                disabled
                className="w-full px-3.5 py-2.5 text-sm border border-gray-200 rounded-xl bg-gray-100 text-gray-600 cursor-not-allowed"
              />
            ) : (
              <select
                value={
                  block.id && block.name ? `${block.id}_${block.name}` : ""
                }
                onChange={handleBlockChange}
                className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-xl bg-white text-gray-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 transition-colors"
              >
                <option value="">Select Block</option>
                {blocksList.map((b) => (
                  <option key={b.id} value={`${b.id}_${b.block_name}`}>
                    {b.block_name}
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* Facilitator */}
          <div>
            <label className="block mb-2 text-xs font-semibold uppercase tracking-wider text-gray-600">
              Facilitator Name <span className="text-red-500">*</span>
            </label>
            {/* <Select
              value={
                facilitatorName
                  ? {
                      value: facilitatorName,
                      label: users.find(
                        (u) =>
                          u.username === facilitatorName ||
                          u.name === facilitatorName
                      )
                        ? `${facilitatorName} (${
                            users.find(
                              (u) =>
                                u.username === facilitatorName ||
                                u.name === facilitatorName
                            )?.first_name || ""
                          } ${
                            users.find(
                              (u) =>
                                u.username === facilitatorName ||
                                u.name === facilitatorName
                            )?.last_name || ""
                          })`
                        : facilitatorName,
                    }
                  : null
              }
              onChange={(selected) =>
                setFacilitatorName(selected ? selected.value : "")
              }
              options={users.map((user) => ({
                value: user.username || user.name,
                label: `${user.username || user.name} (${user.first_name} ${
                  user.last_name
                })`,
              }))}
              placeholder="Select Facilitator"
              isClearable
              className="w-full"
              styles={{
                control: (base, state) => ({
                  ...base,
                  padding: "2px",
                  borderRadius: "8px",
                  borderColor: state.isFocused ? "#60A5FA" : "#E5E7EB",
                  boxShadow: state.isFocused ? "0 0 0 2px #BFDBFE" : "none",
                  "&:hover": {
                    borderColor: "#60A5FA",
                  },
                }),
                menu: (base) => ({
                  ...base,
                  zIndex: 9999,
                }),
              }}
            /> */}
            <Select
              ref={selectRef}
              menuIsOpen={forceCloseMenu ? false : menuOpen}
              onMenuOpen={() => {
                if (!forceCloseMenu) setMenuOpen(true);
              }}
              onMenuClose={() => setMenuOpen(false)}
              value={
                facilitator.username
                  ? facilitator.username === "others"
                    ? { value: "others", label: "Others" }
                    : users.find(
                          (u) =>
                            u.username === facilitator.username ||
                            u.name === facilitator.username,
                        )
                      ? {
                          value: facilitator.username,
                          label: `${
                            users.find(
                              (u) =>
                                u.username === facilitator.username ||
                                u.name === facilitator.username,
                            ).username || facilitator.username
                          }${
                            facilitator.first_name || facilitator.last_name
                              ? ` (${[
                                  facilitator.first_name,
                                  facilitator.last_name,
                                ]
                                  .filter(Boolean)
                                  .join(" ")})`
                              : ""
                          }`,
                        }
                      : null
                  : null
              }
              onChange={(selected) => {
                if (!selected) {
                  setFacilitator({
                    username: "",
                    first_name: "",
                    last_name: "",
                  });
                  return;
                }

                if (selected.value === "others") {
                  setFacilitator({
                    username: "others",
                    first_name: "",
                    last_name: "",
                  });
                  setForceCloseMenu(true);
                  setMenuOpen(false);
                  setTimeout(() => {
                    document
                      .getElementById("custom-facilitator-input")
                      ?.focus();
                  }, 100);
                  return;
                }

                const selectedUser = users.find(
                  (u) =>
                    u.username === selected.value || u.name === selected.value,
                );
                if (selectedUser) {
                  setFacilitator({
                    username: selectedUser.username || selectedUser.name,
                    first_name: selectedUser.first_name || "",
                    last_name: selectedUser.last_name || "",
                  });
                }

                setForceCloseMenu(false);
              }}
              options={options}
              placeholder="Select Facilitator"
              isClearable
              isLoading={users.length === 0}
              className="w-full"
              styles={{
                control: (base, state) => ({
                  ...base,
                  padding: "2px",
                  borderRadius: "12px",
                  borderColor: state.isFocused ? "#047857" : "#D1D5DB",
                  boxShadow: state.isFocused
                    ? "0 0 0 3px rgba(16,185,129,0.18)"
                    : "none",
                  "&:hover": { borderColor: "#047857" },
                }),
                option: (base, state) => ({
                  ...base,
                  backgroundColor: state.isFocused
                    ? "#ecfdf5"
                    : state.isSelected
                      ? "#047857"
                      : "white",
                  color: state.isSelected ? "white" : "#111827",
                }),
                menu: (base) => ({ ...base, zIndex: 9999, borderRadius: "12px" }),
              }}
            />

            {facilitator.username === "others" && (
              <input
                id="custom-facilitator-input"
                type="text"
                placeholder="Enter facilitator name"
                className="mt-2 w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-xl focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20"
                value={facilitator.first_name}
                onChange={(e) =>
                  setFacilitator({
                    username: "others",
                    first_name: e.target.value,
                    last_name: "",
                  })
                }
              />
            )}
          </div>

          {/* Plan */}
          <div>
            <label className="block mb-2 text-xs font-semibold uppercase tracking-wider text-gray-600">
              Plan <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={plan}
              onChange={(e) => setPlan(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-xl bg-white text-gray-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 transition-colors"
              placeholder="Enter Plan eg., (Plan_VillageName)"
            />
          </div>

          {/* Village */}
          <div>
            <label className="block mb-2 text-xs font-semibold uppercase tracking-wider text-gray-600">
              Village Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={villageName}
              onChange={(e) => setVillageName(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-xl bg-white text-gray-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 transition-colors"
              placeholder="Enter Village Name"
            />
          </div>

          {/* Gram Panchayat */}
          <div>
            <label className="block mb-2 text-xs font-semibold uppercase tracking-wider text-gray-600">
              Gram Panchayat <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={gramPanchayat}
              onChange={(e) => setGramPanchayat(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-xl bg-white text-gray-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 transition-colors"
              placeholder="Enter Gram Panchayat"
            />
          </div>

          {/* Latitude */}
          <div>
            <label className="block mb-2 text-xs font-semibold uppercase tracking-wider text-gray-600">
              Latitude <span className="text-gray-400 font-normal normal-case">(Optional)</span>
            </label>
            <input
              type="number"
              step="any"
              min="-90"
              max="90"
              value={latitude}
              onChange={(e) => setLatitude(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-xl bg-white text-gray-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 transition-colors"
              placeholder="e.g., 28.5494"
            />
          </div>

          {/* Longitude */}
          <div>
            <label className="block mb-2 text-xs font-semibold uppercase tracking-wider text-gray-600">
              Longitude <span className="text-gray-400 font-normal normal-case">(Optional)</span>
            </label>
            <input
              type="number"
              step="any"
              min="-180"
              max="180"
              value={longitude}
              onChange={(e) => setLongitude(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm border border-gray-300 rounded-xl bg-white text-gray-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 transition-colors"
              placeholder="e.g., 77.1960"
            />
          </div>
        </form>

        {/* Submit */}
        <div className="flex justify-end pt-6 mt-6 border-t border-gray-100">
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault();
              setShowConfirm(true);
            }}
            className="bg-emerald-700 hover:bg-emerald-800 text-white px-8 py-2.5 rounded-xl text-sm font-semibold shadow-sm transition-colors"
          >
            {isEditMode ? "Update Plan" : "Create Plan"}
          </button>
        </div>
        </div>
      </div>

      {showConfirm && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-[2px] flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-gray-200 w-full max-w-lg overflow-hidden">
            <div className="bg-gradient-to-br from-[#0d352c] via-[#144a3d] to-[#0a2620] px-6 py-4">
              <h2 className="text-lg font-semibold text-white">
                Confirm {isEditMode ? "Plan Update" : "Plan Creation"}
              </h2>
              <p className="text-xs text-emerald-100/80 mt-0.5">
                Please review the details before proceeding
              </p>
            </div>

            <div className="p-6">
              <div className="grid grid-cols-2 gap-3 mb-6">
                <div className="bg-emerald-50/60 border border-emerald-100 rounded-xl p-3">
                  <p className="text-xs text-gray-500">State</p>
                  <p className="text-sm font-semibold text-gray-900 mt-0.5">{state.name || "—"}</p>
                </div>
                <div className="bg-emerald-50/60 border border-emerald-100 rounded-xl p-3">
                  <p className="text-xs text-gray-500">District</p>
                  <p className="text-sm font-semibold text-gray-900 mt-0.5">{district.name || "—"}</p>
                </div>
                <div className="bg-emerald-50/60 border border-emerald-100 rounded-xl p-3">
                  <p className="text-xs text-gray-500">Block</p>
                  <p className="text-sm font-semibold text-gray-900 mt-0.5">{block.name || "—"}</p>
                </div>
                <div className="bg-emerald-50/60 border border-emerald-100 rounded-xl p-3">
                  <p className="text-xs text-gray-500">Facilitator</p>
                  <p className="text-sm font-semibold text-gray-900 mt-0.5">
                    {facilitator.username === "others"
                      ? facilitator.first_name || "—"
                      : `${facilitator.first_name || ""} ${
                          facilitator.last_name || ""
                        }`.trim() ||
                        facilitator.username ||
                        "—"}
                  </p>
                </div>
                <div className="bg-emerald-50/60 border border-emerald-100 rounded-xl p-3">
                  <p className="text-xs text-gray-500">Plan</p>
                  <p className="text-sm font-semibold text-gray-900 mt-0.5">{plan || "—"}</p>
                </div>
                <div className="bg-emerald-50/60 border border-emerald-100 rounded-xl p-3">
                  <p className="text-xs text-gray-500">Village</p>
                  <p className="text-sm font-semibold text-gray-900 mt-0.5">{villageName || "—"}</p>
                </div>
                <div className="bg-emerald-50/60 border border-emerald-100 rounded-xl p-3 col-span-2">
                  <p className="text-xs text-gray-500">Gram Panchayat</p>
                  <p className="text-sm font-semibold text-gray-900 mt-0.5">{gramPanchayat || "—"}</p>
                </div>
                <div className="bg-emerald-50/60 border border-emerald-100 rounded-xl p-3">
                  <p className="text-xs text-gray-500">Latitude</p>
                  <p className="text-sm font-semibold text-gray-900 mt-0.5">{latitude || "—"}</p>
                </div>
                <div className="bg-emerald-50/60 border border-emerald-100 rounded-xl p-3">
                  <p className="text-xs text-gray-500">Longitude</p>
                  <p className="text-sm font-semibold text-gray-900 mt-0.5">{longitude || "—"}</p>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setShowConfirm(false)}
                  className="px-4 py-2 rounded-xl border border-gray-200 bg-white text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handlePlanCreation}
                  className="px-5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-sm font-semibold text-white shadow-sm transition-colors"
                >
                  Confirm
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PlanCreation;
