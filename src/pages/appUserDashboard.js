import { useState } from "react";
import { Dialog } from "@headlessui/react";
import { ArrowUpRight, KeyRound, X } from "lucide-react";
import GenerateApiKeyPage from "./GenerateApiKeyPage";

export default function AppUserDashboard({ currentUser }) {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const closeModal = () => setIsModalOpen(false);
  const user = currentUser?.user || {};
  const fullName =
    [user.first_name, user.last_name].filter(Boolean).join(" ") ||
    user.username ||
    "User";

  return (
    <>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#0d352c] via-[#144a3d] to-[#0a2620] px-7 py-7 text-white shadow-sm">
          <div className="pointer-events-none absolute -top-20 -right-16 h-64 w-64 rounded-full bg-emerald-400/15 blur-3xl" />
          <div className="relative z-10">
            <p className="text-xs font-medium uppercase tracking-wider text-emerald-200/80 mb-2">
              Dashboard
            </p>
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
              Welcome, {fullName}
            </h1>
            <p className="mt-1 text-sm text-emerald-100/75">
              Access your CoRE Stack tools and manage API credentials.
            </p>
          </div>
        </section>

        <section>
          <h2 className="text-sm font-semibold uppercase tracking-wider text-gray-500 mb-4">
            Quick Actions
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="group text-left rounded-2xl bg-white p-6 ring-1 ring-gray-200 shadow-sm hover:ring-emerald-300 hover:shadow-md transition-all flex items-start gap-4"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 group-hover:bg-emerald-100 transition-colors">
                <KeyRound size={20} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-semibold text-gray-900 group-hover:text-emerald-800 transition-colors">
                    Generate API Key
                  </h3>
                  <ArrowUpRight
                    size={16}
                    className="shrink-0 text-gray-300 group-hover:text-emerald-600 transition-colors"
                  />
                </div>
                <p className="mt-1 text-sm text-gray-500">
                  Create and manage secure keys for API access.
                </p>
              </div>
            </button>
          </div>
        </section>
      </div>

      <Dialog
        open={isModalOpen}
        onClose={closeModal}
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
      >
        <div
          className="fixed inset-0 bg-gray-900/40 backdrop-blur-sm"
          aria-hidden="true"
          onClick={closeModal}
        />
        <div className="relative z-10 bg-white rounded-2xl shadow-2xl ring-1 ring-gray-200 w-full max-w-2xl overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
            <h2 className="text-base font-semibold text-gray-900">
              API Keys
            </h2>
            <button
              type="button"
              onClick={closeModal}
              aria-label="Close"
              className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors"
            >
              <X size={18} />
            </button>
          </div>
          <div className="p-6">
            <GenerateApiKeyPage
              closeModal={closeModal}
              currentUser={currentUser}
              isSuperAdmin={false}
            />
          </div>
        </div>
      </Dialog>
    </>
  );
}
