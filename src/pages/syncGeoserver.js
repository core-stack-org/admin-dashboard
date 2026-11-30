import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import {
  Combobox,
  ComboboxButton,
  ComboboxInput,
  ComboboxOption,
  ComboboxOptions,
} from "@headlessui/react";
import {
  Check,
  ChevronDown,
  CloudUpload,
  Database,
  Landmark,
  Layers,
  Loader2,
  Map,
  MapPin,
  Satellite,
  X,
} from "lucide-react";
import layerTypes from "../jsons/syncLayerTypes.json";
import {
  Card,
  CardBody,
  CardFooter,
  FieldLabel,
  FormSection,
  Hint,
  SelectField,
  fetchLocationList,
} from "./locationFields";
import SyncResult from "./syncResult";

const ACRONYMS = new Set([
  "nrega",
  "lulc",
  "ci",
  "swb",
  "zoi",
  "ch",
  "ccd",
  "dem",
  "soge",
  "lcw",
  "csr",
  "dl",
  "mws",
  "ndvi",
  "clart",
]);

const formatLayerLabel = (name) =>
  name
    .replace(/^generate_/, "")
    .split("_")
    .map((word) => {
      const lower = word.toLowerCase();
      if (ACRONYMS.has(lower)) return lower.toUpperCase();
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(" ");

// Flatten parents and their children so every layer name is selectable
const flattenLayers = (layers = [], group) =>
  layers.flatMap((layer) => [
    {
      name: layer.name,
      label: formatLayerLabel(layer.name),
      group,
      isChild: false,
    },
    ...(layer.children || []).map((c) => ({
      name: c.name,
      label: formatLayerLabel(c.name),
      group,
      isChild: true,
    })),
  ]);

const LAYER_GROUPS = [
  {
    label: "Dynamic layers",
    badge: "bg-blue-50 text-blue-700",
    layers: flattenLayers(layerTypes.dynamic_layers, "Dynamic layers"),
  },
  {
    label: "Static layers",
    badge: "bg-emerald-50 text-emerald-700",
    layers: flattenLayers(layerTypes.static_layers, "Static layers"),
  },
  {
    label: "GEE layers",
    badge: "bg-amber-50 text-amber-700",
    layers: flattenLayers(layerTypes.gee_layers, "GEE layers"),
  },
];

const ALL_LAYERS = LAYER_GROUPS.flatMap((g) => g.layers);

const LayerTypeSelect = ({ value, onChange }) => {
  const [query, setQuery] = useState("");
  const selected = ALL_LAYERS.find((l) => l.name === value) || null;
  const normalizedQuery = query.trim().toLowerCase();

  const filteredGroups = LAYER_GROUPS.map((group) => ({
    ...group,
    layers: normalizedQuery
      ? group.layers.filter(
          (layer) =>
            layer.label.toLowerCase().includes(normalizedQuery) ||
            layer.name.toLowerCase().includes(normalizedQuery) ||
            group.label.toLowerCase().includes(normalizedQuery)
        )
      : group.layers,
  })).filter((group) => group.layers.length > 0);

  return (
    <div>
      <FieldLabel>
        <Layers size={15} className="text-gray-400" />
        Layer type
        <span className="text-gray-400 font-normal">(optional)</span>
      </FieldLabel>

      <Combobox
        immediate
        value={selected}
        onChange={(layer) => onChange(layer ? layer.name : "")}
        onClose={() => setQuery("")}
        by={(a, b) => a?.name === b?.name}
      >
        <div className="relative">
          <div className="flex items-center rounded-lg border border-gray-300 bg-white shadow-sm transition-colors hover:border-gray-400 focus-within:border-violet-500 focus-within:ring-2 focus-within:ring-violet-500/30">
            <ComboboxInput
              className="w-full rounded-lg bg-transparent py-2.5 pl-3.5 pr-16 text-sm text-gray-900 outline-none placeholder:text-gray-400"
              displayValue={(layer) => (layer ? layer.label : "")}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="All layers — click or type to search..."
            />

            {selected && (
              <button
                type="button"
                aria-label="Clear selected layer"
                onClick={(e) => {
                  e.stopPropagation();
                  onChange("");
                  setQuery("");
                }}
                className="absolute right-8 rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors"
              >
                <X size={14} />
              </button>
            )}

            <ComboboxButton className="absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400 hover:text-gray-600">
              <ChevronDown size={16} />
            </ComboboxButton>
          </div>

          {selected && (
            <p className="mt-1.5 flex items-center gap-2 text-xs text-gray-500">
              <span className="font-mono rounded bg-gray-100 px-1.5 py-0.5 text-gray-700">
                {selected.name}
              </span>
              <span>· {selected.group}</span>
            </p>
          )}

          <ComboboxOptions
            transition
            className="absolute z-30 mt-1.5 max-h-72 w-full overflow-auto rounded-xl border border-gray-200 bg-white py-1.5 shadow-xl ring-1 ring-black/5 transition duration-100 ease-in focus:outline-none data-[closed]:data-[leave]:opacity-0"
          >
            {!normalizedQuery && (
              <ComboboxOption
                value={null}
                className="group/option relative flex cursor-pointer select-none items-center justify-between py-2 pl-9 pr-3.5 text-sm text-gray-700 border-b border-gray-100 mb-1 data-[focus]:bg-violet-50 data-[focus]:text-violet-900"
              >
                <span className="font-medium">All layers</span>
                <span className="text-xs text-gray-400">
                  {ALL_LAYERS.length} total
                </span>
                {!selected && (
                  <span className="absolute inset-y-0 left-3 flex items-center text-violet-600">
                    <Check size={15} />
                  </span>
                )}
              </ComboboxOption>
            )}

            {filteredGroups.length === 0 ? (
              <div className="px-4 py-6 text-center text-sm text-gray-500">
                No layers matching “{query}”
              </div>
            ) : (
              filteredGroups.map((group) => (
                <div key={group.label} className="pb-1 last:pb-0">
                  <div className="sticky top-0 z-10 flex items-center justify-between bg-gray-50/95 backdrop-blur-sm px-3.5 py-1.5 border-y border-gray-100 first:border-t-0">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                      {group.label}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${group.badge}`}
                    >
                      {group.layers.length}
                    </span>
                  </div>

                  {group.layers.map((layer) => (
                    <ComboboxOption
                      key={layer.name}
                      value={layer}
                      className="group/option relative flex cursor-pointer select-none items-center justify-between gap-3 py-2 pl-9 pr-3.5 text-sm text-gray-900 data-[focus]:bg-violet-50 data-[focus]:text-violet-900"
                    >
                      <span
                        className={`truncate group-data-[selected]/option:font-semibold ${
                          layer.isChild ? "pl-3 text-gray-700" : ""
                        }`}
                      >
                        {layer.isChild && (
                          <span className="mr-1.5 text-gray-400">↳</span>
                        )}
                        {layer.label}
                      </span>
                      <span className="shrink-0 font-mono text-[11px] text-gray-400 group-data-[focus]/option:text-violet-600/80">
                        {layer.name}
                      </span>
                      <span className="absolute inset-y-0 left-3 hidden items-center text-violet-600 group-data-[selected]/option:flex">
                        <Check size={15} />
                      </span>
                    </ComboboxOption>
                  ))}
                </div>
              ))
            )}
          </ComboboxOptions>
        </div>
      </Combobox>
    </div>
  );
};

const SOURCE_OPTIONS = [
  { value: "local", label: "Local only" },
  { value: "gee", label: "GEE only" },
];

const Toggle = ({ label, description, checked, onChange }) => (
  <label className="flex items-center justify-between gap-4 px-4 py-3 rounded-lg ring-1 ring-gray-200 cursor-pointer hover:bg-gray-50 transition">
    <div>
      <p className="text-sm font-medium text-gray-900">{label}</p>
      <p className="text-xs text-gray-500 mt-0.5">{description}</p>
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative w-10 h-6 rounded-full shrink-0 transition-colors ${
        checked ? "bg-violet-600" : "bg-gray-300"
      }`}
    >
      <span
        className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white shadow transition-transform ${
          checked ? "translate-x-4" : ""
        }`}
      />
    </button>
  </label>
);

const toLocation = (item, nameKey) => ({
  id: item.id,
  name: item[nameKey],
  active_status: item.active_status === true,
});

const SyncGeoserver = ({ prefillState, prefillDistrict, prefillBlock }) => {
  const [statesList, setStatesList] = useState([]);
  const [districtsList, setDistrictsList] = useState([]);
  const [blocksList, setBlocksList] = useState([]);

  const [selectedState, setSelectedState] = useState(null);
  const [selectedDistrict, setSelectedDistrict] = useState(null);
  const [selectedBlock, setSelectedBlock] = useState(null);

  const [layerType, setLayerType] = useState("");
  const [source, setSource] = useState("");
  const [geeAccounts, setGeeAccounts] = useState({});
  const [geeAccountId, setGeeAccountId] = useState("");
  const [force, setForce] = useState(false);
  const [dryRun, setDryRun] = useState(false);
  const [skipBoundaries, setSkipBoundaries] = useState(false);
  const [withStac, setWithStac] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [result, setResult] = useState(null);

  const loadStates = () =>
    fetchLocationList("get_states", "states", "state_name")
      .then(setStatesList)
      .catch(() => toast.error("Failed to load states."));

  const loadDistricts = (stateId) =>
    fetchLocationList(`get_districts/${stateId}`, "districts", "district_name")
      .then(setDistrictsList)
      .catch(() => toast.error("Failed to load districts."));

  const loadBlocks = (districtId) =>
    fetchLocationList(`get_blocks/${districtId}`, "blocks", "block_name")
      .then(setBlocksList)
      .catch(() => toast.error("Failed to load tehsils."));

  const loadGeeAccounts = async () => {
    try {
      const res = await fetch(
        `${process.env.REACT_APP_BASEURL}api/v1/geeaccounts/`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            "ngrok-skip-browser-warning": "420",
            Authorization: `Bearer ${sessionStorage.getItem("accessToken")}`,
          },
        }
      );
      setGeeAccounts(await res.json());
    } catch {
      toast.error("Failed to load GEE accounts.");
    }
  };

  useEffect(() => {
    loadStates();
    loadGeeAccounts();
  }, []);

  // Mirror whatever is picked in the activate form above
  useEffect(() => {
    if (!prefillState) return;
    setSelectedState(prefillState);
    loadDistricts(prefillState.id);
    setSelectedDistrict(prefillDistrict || null);
    if (prefillDistrict) loadBlocks(prefillDistrict.id);
    else setBlocksList([]);
    setSelectedBlock(prefillBlock || null);
    setResult(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    prefillState?.id,
    prefillDistrict?.id,
    prefillBlock?.id,
    prefillBlock?.active_status,
  ]);

  const handleStateChange = (stateId) => {
    const selected = statesList.find((s) => String(s.id) === String(stateId));
    setSelectedState(selected ? toLocation(selected, "state_name") : null);
    setSelectedDistrict(null);
    setSelectedBlock(null);
    setDistrictsList([]);
    setBlocksList([]);
    setResult(null);
    if (selected) loadDistricts(selected.id);
  };

  const handleDistrictChange = (districtId) => {
    const selected = districtsList.find(
      (d) => String(d.id) === String(districtId)
    );
    setSelectedDistrict(
      selected ? toLocation(selected, "district_name") : null
    );
    setSelectedBlock(null);
    setBlocksList([]);
    setResult(null);
    if (selected) loadBlocks(selected.id);
  };

  const handleBlockChange = (blockId) => {
    const selected = blocksList.find((b) => String(b.id) === String(blockId));
    setSelectedBlock(selected ? toLocation(selected, "block_name") : null);
    setResult(null);
  };

  const stateOptions = statesList.map((s) => ({
    value: String(s.id),
    label: s.state_name,
    status: s.active_status === true,
  }));

  const districtOptions = districtsList.map((d) => ({
    value: String(d.id),
    label: d.district_name,
    status: d.active_status === true,
  }));

  const blockOptions = blocksList.map((b) => ({
    value: String(b.id),
    label: b.block_name,
    status: b.active_status === true,
  }));

  const geeAccountOptions = Object.entries(geeAccounts || {}).flatMap(
    ([email, accounts]) =>
      (Array.isArray(accounts) ? accounts : []).map((acc) => ({
        value: String(acc.id),
        label: acc.name,
        group: email,
      }))
  );

  const blockInactive = selectedBlock && !selectedBlock.active_status;
  const canSync =
    selectedState && selectedDistrict && selectedBlock && !blockInactive;
  // GEE account only matters when GEE layers are part of the sync
  const includesGee = source !== "local";

  const syncLayers = async () => {
    if (!canSync) return;
    setSyncing(true);
    setResult(null);

    const baseUrl = (process.env.REACT_APP_BASEURL_LC || "").replace(/\/+$/, "");
    try {
      const res = await fetch(
        `${baseUrl}/api/v1/sync_local_layers_to_geoserver/`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Api-Key": process.env.REACT_APP_LC_API_KEY,
          },
          body: JSON.stringify({
            state: selectedState.name,
            district: selectedDistrict.name,
            block: selectedBlock.name,
            ...(layerType && { layer_type: layerType }),
            ...(source && { source }),
            ...(includesGee && geeAccountId && { gee_account_id: geeAccountId }),
            ...(force && { force: true }),
            ...(dryRun && { dry_run: true }),
            ...(skipBoundaries && { skip_boundaries: true }),
            ...(withStac && { skip_stac: false }),
          }),
        }
      );

      let data = null;
      try {
        data = await res.json();
      } catch (e) {}

      const queuedCount = (data?.queued || 0) + (data?.gee?.queued || 0);
      const message =
        data?.message ||
        data?.detail ||
        data?.error ||
        (res.ok
          ? `${data?.dry_run ? "Would queue" : "Queued"} ${queuedCount} layer${
              queuedCount === 1 ? "" : "s"
            } for sync.`
          : "Failed to sync layers.");

      setResult({ ok: res.ok, message, data });
      res.ok ? toast.success(message) : toast.error(message);
    } catch {
      setResult({ ok: false, message: "Network error.", data: null });
      toast.error("Network error.");
    } finally {
      setSyncing(false);
    }
  };

  return (
    <>
      <Card
        step={2}
        accent="violet"
        icon={CloudUpload}
        title="Sync Layers to GeoServer"
        subtitle="Publish an active tehsil's local layers to GeoServer"
      >
        <CardBody>
          <FormSection title="Location">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <SelectField
                label="State"
                icon={Map}
                accent="violet"
                options={stateOptions}
                value={selectedState?.id || ""}
                onChange={handleStateChange}
                placeholder="Select state"
                clearable
              />

              <SelectField
                label="District"
                icon={Landmark}
                accent="violet"
                options={districtOptions}
                value={selectedDistrict?.id || ""}
                onChange={handleDistrictChange}
                placeholder={selectedState ? "Select district" : "Select state first"}
                disabled={!selectedState}
                clearable
              />

              <SelectField
                label="Tehsil"
                icon={MapPin}
                accent="violet"
                options={blockOptions}
                value={selectedBlock?.id || ""}
                onChange={handleBlockChange}
                placeholder={selectedDistrict ? "Select tehsil" : "Select district first"}
                disabled={!selectedDistrict}
                clearable
              />
            </div>

            {blockInactive && (
              <Hint>
                {selectedBlock.name} is not active. Activate it in Step 1
                before syncing.
              </Hint>
            )}
          </FormSection>

          <FormSection title="What to sync">
            <LayerTypeSelect value={layerType} onChange={setLayerType} />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <SelectField
                label={
                  <>
                    Source
                    <span className="text-gray-400 font-normal">(optional)</span>
                  </>
                }
                icon={Database}
                accent="violet"
                options={SOURCE_OPTIONS}
                value={source}
                onChange={setSource}
                placeholder="All (local + GEE)"
                emptyOptionLabel="All (local + GEE)"
                clearable
                searchable={false}
              />

              {includesGee && (
                <SelectField
                  label={
                    <>
                      GEE account
                      <span className="text-gray-400 font-normal">(optional)</span>
                    </>
                  }
                  icon={Satellite}
                  accent="violet"
                  options={geeAccountOptions}
                  value={geeAccountId}
                  onChange={setGeeAccountId}
                  placeholder="Default account"
                  emptyOptionLabel="Default account"
                  clearable
                />
              )}
            </div>

            <div className="space-y-3">
              <Toggle
                label="Force sync"
                description="Re-sync even if the layer is already on GeoServer"
                checked={force}
                onChange={setForce}
              />
              <Toggle
                label="Skip boundaries"
                description="Don't push the tehsil's admin boundaries and mws layers"
                checked={skipBoundaries}
                onChange={setSkipBoundaries}
              />
              <Toggle
                label="Sync with STAC"
                description="Allow per-layer STAC auto-trigger on each synced layer (skipped by default to avoid contention)"
                checked={withStac}
                onChange={setWithStac}
              />
              <Toggle
                label="Dry run"
                description="Preview what would be queued without queuing anything"
                checked={dryRun}
                onChange={setDryRun}
              />
            </div>
          </FormSection>
        </CardBody>

        <CardFooter>
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <p className="text-sm text-gray-500 min-w-0 truncate">
              {canSync ? (
                <>
                  <span className="font-medium text-gray-900">
                    {selectedBlock.name}
                  </span>
                  , {selectedDistrict.name}, {selectedState.name}
                  {layerType && (
                    <span className="font-mono text-xs"> · {layerType}</span>
                  )}
                </>
              ) : (
                "Select an active tehsil to sync."
              )}
            </p>
            <button
              type="button"
              onClick={syncLayers}
              disabled={!canSync || syncing}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium shadow-sm transition-colors bg-violet-600 text-white hover:bg-violet-700 disabled:bg-violet-300 disabled:cursor-not-allowed"
            >
              {syncing ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <CloudUpload size={16} />
              )}
              {syncing
                ? dryRun
                  ? "Previewing..."
                  : "Syncing..."
                : dryRun
                ? "Preview sync"
                : "Sync to GeoServer"}
            </button>
          </div>
        </CardFooter>
      </Card>

      {result && (
        <SyncResult
          result={result}
          location={`${selectedBlock?.name}, ${selectedDistrict?.name}, ${selectedState?.name}`}
        />
      )}
    </>
  );
};

export default SyncGeoserver;
