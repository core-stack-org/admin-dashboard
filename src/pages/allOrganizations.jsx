import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Dialog } from "@mui/material";
import {
  AlertCircle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ArrowUpDown,
  Building2,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Plus,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import { OrganizationForm } from "./organizationForm.jsx";

const getBaseUrl = () => (process.env.REACT_APP_BASEURL || "").replace(/\/+$/, "");

const PAGE_SIZE = 15;

const getInitials = (name = "") => {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
};

const AllOrganizations = ({ currentUser }) => {
  const navigate = useNavigate();
  const [organizations, setOrganizations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("name");
  const [sortDir, setSortDir] = useState("asc");
  const [page, setPage] = useState(1);
  const [copiedId, setCopiedId] = useState(null);
  const [openCreateModal, setOpenCreateModal] = useState(false);

  const isSuperAdmin = Boolean(currentUser?.user?.is_superadmin);

  const loadOrganizations = useCallback(async () => {
    setLoading(true);
    setError("");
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

      if (!response.ok) {
        throw new Error(`HTTP error! Status: ${response.status}`);
      }

      const data = await response.json();
      if (Array.isArray(data)) {
        setOrganizations(data);
      } else {
        console.error("Unexpected API response format:", data);
        setOrganizations([]);
      }
    } catch (err) {
      console.error("Error fetching organizations:", err);
      setError("Unable to load organizations. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrganizations();
  }, [loadOrganizations]);

  const handleSort = (column) => {
    if (sortBy === column) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(column);
      setSortDir("asc");
    }
    setPage(1);
  };

  const handleCopyId = async (id) => {
    try {
      await navigator.clipboard.writeText(String(id));
      setCopiedId(id);
      setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 1500);
    } catch {}
  };

  const filteredAndSorted = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = q
      ? organizations.filter(
          (org) =>
            (org.name || "").toLowerCase().includes(q) ||
            String(org.id ?? "").toLowerCase().includes(q) ||
            (org.description || "").toLowerCase().includes(q)
        )
      : organizations;

    return [...filtered].sort((a, b) => {
      let cmp = 0;
      if (sortBy === "id") {
        cmp = Number(a.id) - Number(b.id);
      } else {
        cmp = (a.name || "").localeCompare(b.name || "");
      }
      return sortDir === "asc" ? cmp : -cmp;
    });
  }, [organizations, searchQuery, sortBy, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * PAGE_SIZE;
  const paginatedOrgs = filteredAndSorted.slice(
    startIndex,
    startIndex + PAGE_SIZE
  );

  const renderSortIcon = (column) => {
    if (sortBy !== column) {
      return <ArrowUpDown size={13} className="text-gray-400" />;
    }
    return sortDir === "asc" ? (
      <ArrowUp size={13} className="text-emerald-700" />
    ) : (
      <ArrowDown size={13} className="text-emerald-700" />
    );
  };

  return (
    <div className="min-h-screen bg-gray-50 pt-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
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
              <Building2 size={21} />
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-2xl font-semibold tracking-tight text-gray-900">
                  Organizations
                </h1>
                {!loading && (
                  <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200/80">
                    {organizations.length} total
                  </span>
                )}
              </div>
              <p className="text-sm text-gray-500 mt-0.5">
                Browse registered partner organizations and their system identifiers.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={loadOrganizations}
              disabled={loading}
              title="Refresh organizations"
              className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-2 text-sm font-medium text-gray-700 ring-1 ring-gray-200 shadow-sm hover:bg-gray-50 disabled:opacity-50 transition-colors"
            >
              <RefreshCw
                size={15}
                className={loading ? "animate-spin text-emerald-700" : "text-gray-500"}
              />
              Refresh
            </button>
            {isSuperAdmin && (
              <button
                type="button"
                onClick={() => setOpenCreateModal(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-emerald-800 transition-colors"
              >
                <Plus size={16} />
                New Organization
              </button>
            )}
          </div>
        </div>

        {/* Table Card */}
        <section className="bg-white rounded-2xl ring-1 ring-gray-200 shadow-sm overflow-hidden">
          {/* Toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-5 py-4 border-b border-gray-100">
            <div className="relative w-full sm:max-w-sm">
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
                placeholder="Search by name or ID..."
                className="w-full rounded-lg border border-gray-300 bg-white py-2 pl-10 pr-9 text-sm text-gray-900 placeholder:text-gray-400 shadow-sm transition-colors hover:border-gray-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/25"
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

            {!loading && !error && (
              <p className="text-xs text-gray-500">
                {searchQuery.trim()
                  ? `Showing ${filteredAndSorted.length} of ${organizations.length} organizations`
                  : `${organizations.length} registered ${
                      organizations.length === 1 ? "organization" : "organizations"
                    }`}
              </p>
            )}
          </div>

          {/* Content */}
          {error ? (
            <div className="px-6 py-14 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-600 mb-3">
                <AlertCircle size={22} />
              </div>
              <p className="text-sm font-medium text-gray-900">{error}</p>
              <button
                type="button"
                onClick={loadOrganizations}
                className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 transition-colors"
              >
                <RefreshCw size={14} />
                Try Again
              </button>
            </div>
          ) : loading ? (
            <div className="divide-y divide-gray-100">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between gap-4 px-6 py-4 animate-pulse"
                >
                  <div className="flex items-center gap-3.5 flex-1">
                    <div className="h-4 w-6 rounded bg-gray-200" />
                    <div className="h-9 w-9 rounded-lg bg-gray-200" />
                    <div className="space-y-1.5 flex-1 max-w-xs">
                      <div className="h-4 w-48 rounded bg-gray-200" />
                    </div>
                  </div>
                  <div className="h-6 w-14 rounded-md bg-gray-200" />
                </div>
              ))}
            </div>
          ) : filteredAndSorted.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-gray-100 text-gray-400 mb-3">
                <Building2 size={22} />
              </div>
              <p className="text-sm font-medium text-gray-900">
                {searchQuery.trim()
                  ? `No organizations match “${searchQuery.trim()}”`
                  : "No organizations found"}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                {searchQuery.trim()
                  ? "Try a different organization name or ID."
                  : "Create your first partner organization to get started."}
              </p>
              {searchQuery.trim() && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setPage(1);
                  }}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-2 text-xs font-medium text-gray-700 ring-1 ring-gray-300 hover:bg-gray-50 transition-colors"
                >
                  Clear search
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm text-left border-collapse">
                  <thead className="bg-gray-50/90 border-b border-gray-200 text-xs font-semibold uppercase tracking-wider text-gray-500">
                    <tr>
                      <th className="px-6 py-3.5 w-20">#</th>
                      <th className="px-6 py-3.5">
                        <button
                          type="button"
                          onClick={() => handleSort("name")}
                          className="inline-flex items-center gap-1.5 uppercase tracking-wider hover:text-gray-900 transition-colors"
                        >
                          Organization Name
                          {renderSortIcon("name")}
                        </button>
                      </th>
                      <th className="px-6 py-3.5 w-48 text-right">
                        <button
                          type="button"
                          onClick={() => handleSort("id")}
                          className="inline-flex items-center gap-1.5 uppercase tracking-wider hover:text-gray-900 transition-colors ml-auto"
                        >
                          Organization ID
                          {renderSortIcon("id")}
                        </button>
                      </th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-gray-100">
                    {paginatedOrgs.map((org, index) => {
                      const serial = startIndex + index + 1;
                      const isCopied = copiedId === org.id;
                      return (
                        <tr
                          key={org.id}
                          className="group hover:bg-emerald-50/40 transition-colors"
                        >
                          <td className="px-6 py-3.5 text-xs font-medium text-gray-400 tabular-nums">
                            {serial}
                          </td>
                          <td className="px-6 py-3.5">
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200/70 group-hover:bg-emerald-100/80 transition-colors">
                                {getInitials(org.name)}
                              </div>
                              <div className="min-w-0">
                                <p className="font-medium text-gray-900 truncate">
                                  {org.name}
                                </p>
                                {org.description && (
                                  <p className="text-xs text-gray-500 truncate max-w-xl mt-0.5">
                                    {org.description}
                                  </p>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-3.5 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <span className="inline-flex items-center rounded-md bg-gray-100 px-2.5 py-1 font-mono text-xs font-medium text-gray-700 ring-1 ring-inset ring-gray-200/80">
                                #{org.id}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleCopyId(org.id)}
                                title={isCopied ? "Copied!" : "Copy Organization ID"}
                                aria-label={`Copy ID ${org.id}`}
                                className="p-1.5 rounded-md text-gray-400 hover:bg-gray-100 hover:text-emerald-700 transition-colors"
                              >
                                {isCopied ? (
                                  <Check size={14} className="text-emerald-600" />
                                ) : (
                                  <Copy size={14} />
                                )}
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Footer / Pagination */}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 px-6 py-3.5 bg-gray-50 border-t border-gray-100 text-xs text-gray-500">
                <span>
                  Showing{" "}
                  <strong className="font-semibold text-gray-700">
                    {startIndex + 1}–
                    {Math.min(startIndex + PAGE_SIZE, filteredAndSorted.length)}
                  </strong>{" "}
                  of{" "}
                  <strong className="font-semibold text-gray-700">
                    {filteredAndSorted.length}
                  </strong>{" "}
                  organizations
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
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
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

      {/* Create Organization Dialog */}
      <Dialog
        open={openCreateModal}
        onClose={() => setOpenCreateModal(false)}
        maxWidth="sm"
        fullWidth
        PaperProps={{ sx: { borderRadius: 3, overflow: "hidden" } }}
      >
        <OrganizationForm
          onClose={() => setOpenCreateModal(false)}
          loadOrganization={loadOrganizations}
        />
      </Dialog>
    </div>
  );
};

export default AllOrganizations;
