import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  Building2,
  ChevronLeft,
  ChevronRight,
  Download,
  FolderKanban,
  RefreshCw,
  Search,
  Shield,
  Users,
  X,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import * as XLSX from "xlsx";
import { saveAs } from "file-saver";
import { SelectField } from "./locationFields";

const PAGE_SIZE = 20;

const getInitials = (firstName = "", lastName = "", username = "") => {
  const parts = [firstName, lastName].filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  const source = (parts[0] || username || "?").trim();
  return source.slice(0, 2).toUpperCase();
};

const UsersTable = () => {
  const [users, setUsers] = useState([]);
  const [selectedOrg, setSelectedOrg] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState("");
  const [selectedRole, setSelectedRole] = useState("");
  const [selectedProject, setSelectedProject] = useState("");
  const [page, setPage] = useState(1);
  const navigate = useNavigate();

  const loadUsers = useCallback(async () => {
    try {
      setLoading(true);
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
        }
      );
      const data = await response.json();
      setUsers(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error("Error fetching users:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const organizations = useMemo(
    () =>
      Array.from(
        new Set(users.map((u) => u.organization_name).filter(Boolean))
      ).sort((a, b) => a.localeCompare(b)),
    [users]
  );

  const roles = useMemo(() => {
    const allRoles = users.flatMap((u) => {
      const groupNames = u.groups?.map((g) => g.name) || [];
      return u.is_superadmin ? ["Superadmin", ...groupNames] : groupNames;
    });
    return Array.from(new Set(allRoles)).sort((a, b) => a.localeCompare(b));
  }, [users]);

  const projects = useMemo(() => {
    const allProjects = users.flatMap(
      (u) => u.project_details?.map((p) => p.project_name) || []
    );
    return Array.from(new Set(allProjects)).sort((a, b) => a.localeCompare(b));
  }, [users]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((u) => {
      const matchesOrg = selectedOrg
        ? u.organization_name === selectedOrg
        : true;
      const matchesStatus = selectedStatus
        ? (u.is_active ? "Active" : "Inactive") === selectedStatus
        : true;

      const groupNames = u.groups?.map((g) => g.name) || [];
      if (u.is_superadmin) groupNames.unshift("Superadmin");
      const matchesRole = selectedRole
        ? groupNames.includes(selectedRole)
        : true;

      const userProjects = u.project_details?.map((p) => p.project_name) || [];
      const matchesProject = selectedProject
        ? userProjects.includes(selectedProject)
        : true;

      const fullName = `${u.first_name || ""} ${u.last_name || ""}`.trim();
      const matchesSearch = q
        ? fullName.toLowerCase().includes(q) ||
          (u.username || "").toLowerCase().includes(q) ||
          (u.email || "").toLowerCase().includes(q) ||
          (u.contact_number || "").toLowerCase().includes(q) ||
          (u.organization_name || "").toLowerCase().includes(q)
        : true;

      return (
        matchesOrg &&
        matchesStatus &&
        matchesRole &&
        matchesProject &&
        matchesSearch
      );
    });
  }, [
    users,
    selectedOrg,
    selectedStatus,
    selectedRole,
    selectedProject,
    searchQuery,
  ]);

  const hasActiveFilters = Boolean(
    selectedOrg || selectedProject || selectedRole || selectedStatus || searchQuery
  );

  const clearAllFilters = () => {
    setSelectedOrg("");
    setSelectedProject("");
    setSelectedRole("");
    setSelectedStatus("");
    setSearchQuery("");
    setPage(1);
  };

  const exportToExcel = () => {
    const dataToExport = filteredUsers
      .filter((user) => user.username && !user.username.includes("Unnamed"))
      .map((user, index) => {
        let groupNames = user.groups?.map((g) => g.name) || [];
        if (user.is_superadmin) groupNames.unshift("Superadmin");

        return {
          "S. No": index + 1,
          Name:
            user.first_name || user.last_name
              ? `${user.first_name || ""} ${user.last_name || ""}`.trim()
              : "N/A",
          Username: user.username || "N/A",
          Email: user.email || "N/A",
          Contact: user.contact_number || "N/A",
          Organization: user.organization_name || "N/A",
          Projects:
            user.project_details?.map((p) => p.project_name).join(", ") ||
            "N/A",
          Status: user.is_active ? "Active" : "Inactive",
          Roles: groupNames.join(", ") || "N/A",
        };
      });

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
    XLSX.utils.book_append_sheet(workbook, worksheet, "Users");

    const excelBuffer = XLSX.write(workbook, {
      bookType: "xlsx",
      type: "array",
    });

    const blob = new Blob([excelBuffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });

    saveAs(blob, "Users_List.xlsx");
  };

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * PAGE_SIZE;
  const paginatedUsers = filteredUsers.slice(
    startIndex,
    startIndex + PAGE_SIZE
  );

  const orgOptions = organizations.map((o) => ({ value: o, label: o }));
  const projectOptions = projects.map((p) => ({ value: p, label: p }));
  const roleOptions = roles.map((r) => ({ value: r, label: r }));
  const statusOptions = [
    { value: "Active", label: "Active", status: true },
    { value: "Inactive", label: "Inactive", status: false },
  ];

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
              <Users size={21} />
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-2xl font-semibold tracking-tight text-gray-900">
                  Users
                </h1>
                {!loading && (
                  <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200/80">
                    {filteredUsers.length}
                    {hasActiveFilters ? ` of ${users.length}` : " total"}
                  </span>
                )}
              </div>
              <p className="text-sm text-gray-500 mt-0.5">
                Review, filter, and export all registered users across organizations.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={loadUsers}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3.5 py-2 text-sm font-medium text-gray-700 ring-1 ring-gray-200 shadow-sm hover:bg-gray-50 disabled:opacity-50 transition-colors"
            >
              <RefreshCw
                size={15}
                className={loading ? "animate-spin text-emerald-700" : "text-gray-500"}
              />
              Refresh
            </button>
            <button
              type="button"
              onClick={exportToExcel}
              disabled={loading || filteredUsers.length === 0}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-emerald-800 disabled:bg-emerald-300 disabled:cursor-not-allowed transition-colors"
            >
              <Download size={15} />
              Export Excel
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
                placeholder="Search by name, username, email, or contact..."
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
              label="Organization"
              icon={Building2}
              accent="emerald"
              options={orgOptions}
              value={selectedOrg}
              onChange={(val) => {
                setSelectedOrg(val);
                setPage(1);
              }}
              placeholder="All organizations"
              emptyOptionLabel="All Organizations"
              clearable
            />

            <SelectField
              label="Project"
              icon={FolderKanban}
              accent="emerald"
              options={projectOptions}
              value={selectedProject}
              onChange={(val) => {
                setSelectedProject(val);
                setPage(1);
              }}
              placeholder="All projects"
              emptyOptionLabel="All Projects"
              clearable
            />

            <SelectField
              label="Role"
              icon={Shield}
              accent="emerald"
              options={roleOptions}
              value={selectedRole}
              onChange={(val) => {
                setSelectedRole(val);
                setPage(1);
              }}
              placeholder="All roles"
              emptyOptionLabel="All Roles"
              clearable
            />

            <SelectField
              label="Status"
              accent="emerald"
              options={statusOptions}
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

        {/* Table Card */}
        <section className="bg-white rounded-2xl ring-1 ring-gray-200 shadow-sm overflow-hidden">
          {loading ? (
            <div className="divide-y divide-gray-100">
              {Array.from({ length: 8 }).map((_, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-4 px-6 py-4 animate-pulse"
                >
                  <div className="h-4 w-6 rounded bg-gray-200" />
                  <div className="h-9 w-9 rounded-full bg-gray-200" />
                  <div className="flex-1 space-y-1.5">
                    <div className="h-4 w-40 rounded bg-gray-200" />
                    <div className="h-3 w-28 rounded bg-gray-100" />
                  </div>
                  <div className="hidden md:block h-4 w-36 rounded bg-gray-200" />
                  <div className="hidden lg:block h-4 w-28 rounded bg-gray-200" />
                  <div className="h-6 w-16 rounded-full bg-gray-200" />
                </div>
              ))}
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-gray-100 text-gray-400 mb-3">
                <Users size={22} />
              </div>
              <p className="text-sm font-medium text-gray-900">
                No users found
              </p>
              <p className="text-xs text-gray-500 mt-1">
                {hasActiveFilters
                  ? "Try adjusting or clearing your active filters."
                  : "Registered user accounts will appear here."}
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
                      <th className="px-5 py-3.5">User</th>
                      <th className="px-5 py-3.5">Contact</th>
                      <th className="px-5 py-3.5">Organization</th>
                      <th className="px-5 py-3.5">Projects</th>
                      <th className="px-5 py-3.5">Status</th>
                      <th className="px-5 py-3.5">Roles</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-gray-100">
                    {paginatedUsers.map((user, index) => {
                      const serial = startIndex + index + 1;
                      const fullName =
                        user.first_name || user.last_name
                          ? `${user.first_name || ""} ${user.last_name || ""}`.trim()
                          : null;
                      const groupNames =
                        user.groups?.map((group) => group.name) || [];
                      if (user.is_superadmin) groupNames.unshift("Superadmin");
                      const projectNames =
                        user.project_details?.map((p) => p.project_name) || [];

                      return (
                        <tr
                          key={user.id}
                          className="hover:bg-emerald-50/40 transition-colors align-top"
                        >
                          <td className="px-5 py-3.5 text-xs font-medium text-gray-400 tabular-nums">
                            {serial}
                          </td>

                          <td className="px-5 py-3.5">
                            <div className="flex items-center gap-3">
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200/70">
                                {getInitials(
                                  user.first_name,
                                  user.last_name,
                                  user.username
                                )}
                              </div>
                              <div className="min-w-0">
                                <p className="font-medium text-gray-900 truncate max-w-[200px]">
                                  {fullName || user.username || "N/A"}
                                </p>
                                <p className="text-xs text-gray-500 font-mono truncate max-w-[200px]">
                                  @{user.username || "N/A"}
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="px-5 py-3.5">
                            <div className="space-y-0.5 max-w-[220px]">
                              <p className="text-gray-800 truncate">
                                {user.email || (
                                  <span className="text-gray-400">—</span>
                                )}
                              </p>
                              <p className="text-xs text-gray-500 tabular-nums">
                                {user.contact_number || (
                                  <span className="text-gray-400">—</span>
                                )}
                              </p>
                            </div>
                          </td>

                          <td className="px-5 py-3.5">
                            <span className="text-gray-800">
                              {user.organization_name || (
                                <span className="text-gray-400">—</span>
                              )}
                            </span>
                          </td>

                          <td className="px-5 py-3.5 max-w-[240px]">
                            {projectNames.length > 0 ? (
                              <div className="flex flex-wrap gap-1.5">
                                {projectNames.slice(0, 3).map((proj, i) => (
                                  <span
                                    key={`${proj}-${i}`}
                                    className="inline-flex items-center rounded-md bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-700 ring-1 ring-inset ring-gray-200/80"
                                  >
                                    {proj}
                                  </span>
                                ))}
                                {projectNames.length > 3 && (
                                  <span
                                    title={projectNames.slice(3).join(", ")}
                                    className="inline-flex items-center rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-inset ring-emerald-200/80"
                                  >
                                    +{projectNames.length - 3} more
                                  </span>
                                )}
                              </div>
                            ) : (
                              <span className="text-gray-400">—</span>
                            )}
                          </td>

                          <td className="px-5 py-3.5 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${
                                user.is_active
                                  ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                                  : "bg-red-50 text-red-700 ring-red-200"
                              }`}
                            >
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${
                                  user.is_active
                                    ? "bg-emerald-500"
                                    : "bg-red-500"
                                }`}
                              />
                              {user.is_active ? "Active" : "Inactive"}
                            </span>
                          </td>

                          <td className="px-5 py-3.5">
                            {groupNames.length > 0 ? (
                              <div className="flex flex-wrap gap-1.5">
                                {groupNames.map((role, i) => {
                                  const isSuper = role === "Superadmin";
                                  return (
                                    <span
                                      key={`${role}-${i}`}
                                      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${
                                        isSuper
                                          ? "bg-emerald-50 text-emerald-800 ring-emerald-200"
                                          : "bg-slate-100 text-slate-700 ring-slate-200"
                                      }`}
                                    >
                                      {role}
                                    </span>
                                  );
                                })}
                              </div>
                            ) : (
                              <span className="text-gray-400">—</span>
                            )}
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
                    {Math.min(startIndex + PAGE_SIZE, filteredUsers.length)}
                  </strong>{" "}
                  of{" "}
                  <strong className="font-semibold text-gray-700">
                    {filteredUsers.length}
                  </strong>{" "}
                  users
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
    </div>
  );
};

export default UsersTable;
