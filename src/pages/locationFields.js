import { useState } from "react";
import {
  Combobox,
  ComboboxButton,
  ComboboxInput,
  ComboboxOption,
  ComboboxOptions,
  Listbox,
  ListboxButton,
  ListboxOption,
  ListboxOptions,
} from "@headlessui/react";
import { Check, ChevronDown, Info, X } from "lucide-react";

const ACCENTS = {
  blue: {
    bar: "bg-blue-500",
    icon: "bg-blue-50 text-blue-600",
    step: "text-blue-600",
    ring: "focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/30",
    focusRing: "focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30",
    optionFocus: "data-[focus]:bg-blue-50 data-[focus]:text-blue-900",
    check: "text-blue-600",
  },
  violet: {
    bar: "bg-violet-500",
    icon: "bg-violet-50 text-violet-600",
    step: "text-violet-600",
    ring: "focus-within:border-violet-500 focus-within:ring-2 focus-within:ring-violet-500/30",
    focusRing: "focus:border-violet-500 focus:ring-2 focus:ring-violet-500/30",
    optionFocus: "data-[focus]:bg-violet-50 data-[focus]:text-violet-900",
    check: "text-violet-600",
  },
  emerald: {
    bar: "bg-emerald-500",
    icon: "bg-emerald-50 text-emerald-600",
    step: "text-emerald-600",
    ring: "focus-within:border-emerald-500 focus-within:ring-2 focus-within:ring-emerald-500/30",
    focusRing: "focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30",
    optionFocus: "data-[focus]:bg-emerald-50 data-[focus]:text-emerald-900",
    check: "text-emerald-600",
  },
  red: {
    bar: "bg-red-500",
    icon: "bg-red-50 text-red-600",
    step: "text-red-600",
    ring: "focus-within:border-red-500 focus-within:ring-2 focus-within:ring-red-500/30",
    focusRing: "focus:border-red-500 focus:ring-2 focus:ring-red-500/30",
    optionFocus: "data-[focus]:bg-red-50 data-[focus]:text-red-900",
    check: "text-red-600",
  },
};

export const Card = ({ accent = "blue", step, icon: Icon, title, subtitle, aside, children }) => {
  const a = ACCENTS[accent];
  return (
    <section className="bg-white rounded-2xl ring-1 ring-gray-200 shadow-sm">
      <div className={`h-1 rounded-t-2xl ${a.bar}`} />
      <header className="flex items-center gap-4 px-8 py-5 border-b border-gray-100">
        <div className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${a.icon}`}>
          <Icon size={20} />
        </div>
        <div className="min-w-0 flex-1">
          {step && (
            <p className={`text-[11px] font-semibold uppercase tracking-wider ${a.step}`}>
              Step {step}
            </p>
          )}
          <h2 className="text-lg font-semibold text-gray-900 leading-tight">{title}</h2>
          {subtitle && <p className="text-sm text-gray-500 mt-0.5">{subtitle}</p>}
        </div>
        {aside}
      </header>
      {children}
    </section>
  );
};

export const CardBody = ({ children }) => (
  <div className="px-8 py-6 space-y-8">{children}</div>
);

export const CardFooter = ({ children }) => (
  <div className="px-8 py-4 bg-gray-50 border-t border-gray-200 rounded-b-2xl">{children}</div>
);

export const FormSection = ({ title, children }) => (
  <div className="space-y-4">
    <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-400">
      {title}
    </h3>
    {children}
  </div>
);

export const FieldLabel = ({ children }) => (
  <label className="flex items-center gap-1.5 text-sm font-medium text-gray-700 mb-1.5">
    {children}
  </label>
);

export const Hint = ({ children }) => (
  <div className="flex items-start gap-2 px-4 py-3 rounded-lg bg-amber-50 text-amber-800 text-sm ring-1 ring-amber-200">
    <Info size={16} className="mt-0.5 shrink-0" />
    {children}
  </div>
);

const StatusBadge = ({ status }) => {
  if (status === undefined) return null;
  const active = status === true;
  return (
    <span
      className={`inline-flex items-center gap-1.5 shrink-0 text-[11px] font-medium ${
        active ? "text-emerald-600" : "text-gray-400"
      }`}
    >
      <span
        className={`w-1.5 h-1.5 rounded-full ${
          active ? "bg-emerald-500" : "bg-gray-300"
        }`}
      />
      {active ? "Active" : "Inactive"}
    </span>
  );
};

const groupOptions = (options) => {
  const groups = [];
  const byGroup = new Map();
  options.forEach((opt) => {
    const key = opt.group || "";
    if (!byGroup.has(key)) {
      byGroup.set(key, []);
      groups.push([key, byGroup.get(key)]);
    }
    byGroup.get(key).push(opt);
  });
  return groups;
};

export const SelectField = ({
  label,
  icon: Icon,
  options = [],
  value = "",
  onChange,
  placeholder = "Select an option",
  emptyOptionLabel,
  disabled = false,
  disabledHint,
  emptyMessage = "No options found",
  accent = "blue",
  clearable = false,
  searchable = true,
}) => {
  const [query, setQuery] = useState("");
  const a = ACCENTS[accent] || ACCENTS.blue;
  const stringValue = value === null || value === undefined ? "" : String(value);
  const selected =
    options.find((opt) => String(opt.value) === stringValue) || null;

  if (disabledHint) {
    return (
      <div>
        <FieldLabel>
          {Icon && <Icon size={15} className="text-gray-400" />}
          {label}
        </FieldLabel>
        <Hint>{disabledHint}</Hint>
      </div>
    );
  }

  if (!searchable) {
    return (
      <div>
        <FieldLabel>
          {Icon && <Icon size={15} className="text-gray-400" />}
          {label}
        </FieldLabel>
        <Listbox
          value={selected}
          onChange={(opt) => onChange(opt ? String(opt.value) : "")}
          disabled={disabled}
          by={(x, y) => x?.value === y?.value}
        >
          <div className="relative">
            <ListboxButton
              className={`relative flex w-full items-center justify-between rounded-lg border bg-white py-2.5 pl-3.5 pr-10 text-left text-sm shadow-sm transition-colors outline-none ${
                disabled
                  ? "cursor-not-allowed border-gray-200 bg-gray-50 text-gray-400"
                  : `cursor-pointer border-gray-300 text-gray-900 hover:border-gray-400 ${a.focusRing}`
              }`}
            >
              <span className={`block truncate ${!selected ? "text-gray-400" : ""}`}>
                {selected ? selected.label : placeholder}
              </span>
              <span className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3 text-gray-400">
                <ChevronDown size={16} />
              </span>
            </ListboxButton>

            {clearable && selected && !disabled && (
              <button
                type="button"
                aria-label="Clear selection"
                onClick={(e) => {
                  e.stopPropagation();
                  onChange("");
                }}
                className="absolute right-8 top-1/2 -translate-y-1/2 rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors"
              >
                <X size={14} />
              </button>
            )}

            <ListboxOptions
              transition
              className="absolute z-30 mt-1.5 max-h-64 w-full overflow-auto rounded-xl border border-gray-200 bg-white py-1.5 shadow-xl ring-1 ring-black/5 transition duration-100 ease-in focus:outline-none data-[closed]:data-[leave]:opacity-0"
            >
              {emptyOptionLabel && (
                <ListboxOption
                  value={null}
                  className={`group/option relative flex cursor-pointer select-none items-center justify-between py-2 pl-9 pr-3.5 text-sm text-gray-700 border-b border-gray-100 mb-1 ${a.optionFocus}`}
                >
                  <span className="font-medium truncate">{emptyOptionLabel}</span>
                  {!selected && (
                    <span className={`absolute inset-y-0 left-3 flex items-center ${a.check}`}>
                      <Check size={15} />
                    </span>
                  )}
                </ListboxOption>
              )}

              {options.map((opt) => (
                <ListboxOption
                  key={opt.value}
                  value={opt}
                  className={`group/option relative flex cursor-pointer select-none items-center justify-between gap-2 py-2 pl-9 pr-3.5 text-sm text-gray-900 ${a.optionFocus}`}
                >
                  <span className="truncate group-data-[selected]/option:font-semibold">
                    {opt.label}
                  </span>
                  <StatusBadge status={opt.status} />
                  <span
                    className={`absolute inset-y-0 left-3 hidden items-center group-data-[selected]/option:flex ${a.check}`}
                  >
                    <Check size={15} />
                  </span>
                </ListboxOption>
              ))}
            </ListboxOptions>
          </div>
        </Listbox>
      </div>
    );
  }

  const normalizedQuery = query.trim().toLowerCase();
  const filtered = normalizedQuery
    ? options.filter(
        (opt) =>
          opt.label.toLowerCase().includes(normalizedQuery) ||
          (opt.group && opt.group.toLowerCase().includes(normalizedQuery)) ||
          (opt.sublabel && opt.sublabel.toLowerCase().includes(normalizedQuery))
      )
    : options;

  const grouped = groupOptions(filtered);

  return (
    <div>
      <FieldLabel>
        {Icon && <Icon size={15} className="text-gray-400" />}
        {label}
      </FieldLabel>

      <Combobox
        immediate
        value={selected}
        onChange={(opt) => onChange(opt ? String(opt.value) : "")}
        onClose={() => setQuery("")}
        disabled={disabled}
        by={(x, y) => x?.value === y?.value}
      >
        <div className="relative">
          <div
            className={`relative flex items-center rounded-lg border shadow-sm transition-colors ${
              disabled
                ? "cursor-not-allowed border-gray-200 bg-gray-50"
                : `border-gray-300 bg-white hover:border-gray-400 ${a.ring}`
            }`}
          >
            <ComboboxInput
              className={`w-full rounded-lg bg-transparent py-2.5 pl-3.5 ${
                clearable && selected ? "pr-16" : "pr-10"
              } text-sm outline-none placeholder:text-gray-400 ${
                disabled
                  ? "cursor-not-allowed text-gray-400"
                  : "text-gray-900"
              }`}
              displayValue={(opt) => (opt ? opt.label : "")}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={placeholder}
            />

            {clearable && selected && !disabled && (
              <button
                type="button"
                aria-label="Clear selection"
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

            <ComboboxButton
              className={`absolute inset-y-0 right-0 flex items-center pr-3 ${
                disabled
                  ? "cursor-not-allowed text-gray-300"
                  : "text-gray-400 hover:text-gray-600"
              }`}
            >
              <ChevronDown size={16} />
            </ComboboxButton>
          </div>

          <ComboboxOptions
            transition
            className="absolute z-30 mt-1.5 max-h-64 w-full overflow-auto rounded-xl border border-gray-200 bg-white py-1.5 shadow-xl ring-1 ring-black/5 transition duration-100 ease-in focus:outline-none data-[closed]:data-[leave]:opacity-0"
          >
            {emptyOptionLabel && !normalizedQuery && (
              <ComboboxOption
                value={null}
                className={`group/option relative flex cursor-pointer select-none items-center justify-between py-2 pl-9 pr-3.5 text-sm text-gray-700 border-b border-gray-100 mb-1 ${a.optionFocus}`}
              >
                <span className="font-medium truncate">{emptyOptionLabel}</span>
                {!selected && (
                  <span className={`absolute inset-y-0 left-3 flex items-center ${a.check}`}>
                    <Check size={15} />
                  </span>
                )}
              </ComboboxOption>
            )}

            {filtered.length === 0 ? (
              <div className="px-4 py-5 text-center text-sm text-gray-500">
                {normalizedQuery ? `No results for “${query}”` : emptyMessage}
              </div>
            ) : (
              grouped.map(([group, items]) => (
                <div key={group || "__ungrouped"} className="pb-1 last:pb-0">
                  {group && (
                    <div className="sticky top-0 z-10 bg-gray-50/95 backdrop-blur-sm px-3.5 py-1.5 border-y border-gray-100 first:border-t-0 text-[11px] font-semibold uppercase tracking-wider text-gray-500 truncate">
                      {group}
                    </div>
                  )}
                  {items.map((opt) => (
                    <ComboboxOption
                      key={opt.value}
                      value={opt}
                      className={`group/option relative flex cursor-pointer select-none items-center justify-between gap-2.5 py-2 pl-9 pr-3.5 text-sm text-gray-900 ${a.optionFocus}`}
                    >
                      <span className="truncate group-data-[selected]/option:font-semibold">
                        {opt.label}
                      </span>
                      {opt.sublabel && (
                        <span className="shrink-0 font-mono text-[11px] text-gray-400">
                          {opt.sublabel}
                        </span>
                      )}
                      <StatusBadge status={opt.status} />
                      <span
                        className={`absolute inset-y-0 left-3 hidden items-center group-data-[selected]/option:flex ${a.check}`}
                      >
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

// Fetches a sorted location list, e.g. fetchLocationList("get_districts/12", "districts", "district_name")
export const fetchLocationList = async (path, listKey, nameKey) => {
  const res = await fetch(`${process.env.REACT_APP_BASEURL}/api/v1/${path}/`, {
    method: "GET",
    headers: {
      "content-type": "application/json",
      "ngrok-skip-browser-warning": "420",
    },
  });
  const data = await res.json();
  return (data[listKey] || []).sort((a, b) =>
    a[nameKey].localeCompare(b[nameKey])
  );
};
