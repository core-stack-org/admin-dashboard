import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import {
  ArrowLeft,
  Calendar,
  Check,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Plus,
  ShieldCheck,
  Trash2,
} from "lucide-react";

const MAX_KEYS = 2;

const GenerateApiKeyPage = ({ currentUser, isStandalone = false }) => {
  const navigate = useNavigate();
  const [keys, setKeys] = useState([]);
  const [generateLoading, setGenerateLoading] = useState(false);
  const [deactivateLoadingIndex, setDeactivateLoadingIndex] = useState(null);
  const [apiLoading, setApiLoading] = useState(true);
  const [copiedIndex, setCopiedIndex] = useState(null);

  useEffect(() => {
    const fetchApiKeys = async () => {
      setApiLoading(true);
      const token = sessionStorage.getItem("accessToken");

      try {
        const response = await fetch(
          `${process.env.REACT_APP_BASEURL}api/v1/get_user_api_keys/`,
          {
            method: "GET",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();
        if (!response.ok)
          throw new Error(data.message || "Failed to fetch API keys");

        const formattedKeys = (data.api_keys || []).map((item) => ({
          key: item.api_key,
          show: false,
          status: item.is_active ? "Active" : "Inactive",
          expiry: new Date(item.expires_at).toLocaleDateString(),
        }));

        setKeys(formattedKeys);
      } catch (error) {
        console.error("Error fetching API keys:", error);
        toast.error("Failed to load API keys.");
      } finally {
        setApiLoading(false);
      }
    };

    fetchApiKeys();
  }, []);

  const generateApiKey = async () => {
    if (keys.length >= MAX_KEYS) {
      toast.warn(
        "You can only have 2 active API keys. Please revoke one before creating a new one."
      );
      return;
    }

    setGenerateLoading(true);

    const token = sessionStorage.getItem("accessToken");
    try {
      const response = await fetch(
        `${process.env.REACT_APP_BASEURL}api/v1/generate_api_key/`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            name: currentUser.user.username,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok)
        throw new Error(data.detail || "Failed to generate key");

      const expiryDate = new Date();
      expiryDate.setFullYear(expiryDate.getFullYear() + 10);

      setKeys((prev) => [
        ...prev,
        {
          key: data.data?.api_key || "",
          show: true,
          status: "Active",
          expiry: expiryDate.toLocaleDateString(),
        },
      ]);

      toast.success("API Key generated successfully!");
    } catch (error) {
      console.error("Error generating API key:", error);
      toast.error("Failed to generate API Key.");
    } finally {
      setGenerateLoading(false);
    }
  };

  const deactivateKey = async (index) => {
    const token = sessionStorage.getItem("accessToken");
    const selectedKey = keys[index];

    setDeactivateLoadingIndex(index);

    try {
      const response = await fetch(
        `${process.env.REACT_APP_BASEURL}api/v1/generate_api_key/`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            action: "deactivate",
            user_id: currentUser.user.id,
            api_key: selectedKey.key,
          }),
        }
      );

      const data = await response.json();
      if (!response.ok)
        throw new Error(data.detail || "Failed to deactivate key");

      setKeys((prev) => prev.filter((_, i) => i !== index));
      toast.success("API Key revoked successfully!");
    } catch (error) {
      console.error("Error deactivating API key:", error);
      toast.error("Failed to revoke API Key.");
    } finally {
      setDeactivateLoadingIndex(null);
    }
  };

  const copyToClipboard = async (key, index) => {
    try {
      await navigator.clipboard.writeText(key);
      setCopiedIndex(index);
      toast.info("API Key copied to clipboard!");
      setTimeout(() => {
        setCopiedIndex((prev) => (prev === index ? null : prev));
      }, 1800);
    } catch {
      toast.error("Unable to copy key.");
    }
  };

  const toggleShowKey = (index) => {
    setKeys((prev) =>
      prev.map((item, i) =>
        i === index ? { ...item, show: !item.show } : item
      )
    );
  };

  const content = (
    <div className="space-y-6">
      {isStandalone && (
        <button
          type="button"
          onClick={() => navigate("/dashboard")}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-500 hover:text-emerald-700 transition-colors"
        >
          <ArrowLeft size={16} />
          Back to Dashboard
        </button>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70">
            <KeyRound size={21} />
          </div>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-2xl font-semibold tracking-tight text-gray-900">
                API Keys
              </h1>
              {!apiLoading && (
                <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200/80">
                  {keys.length} / {MAX_KEYS} used
                </span>
              )}
            </div>
            <p className="text-sm text-gray-500 mt-0.5">
              Create and manage secure API keys for programmatic access.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={generateApiKey}
          disabled={generateLoading}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-emerald-800 disabled:bg-emerald-300 disabled:cursor-not-allowed transition-colors"
        >
          {generateLoading ? (
            <>
              <Loader2 size={16} className="animate-spin" />
              Generating...
            </>
          ) : (
            <>
              <Plus size={16} />
              Generate API Key
            </>
          )}
        </button>
      </div>

      {/* Table Card */}
      <section className="bg-white rounded-2xl ring-1 ring-gray-200 shadow-sm overflow-hidden">
        {apiLoading ? (
          <div className="divide-y divide-gray-100">
            {Array.from({ length: 2 }).map((_, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between gap-4 px-6 py-5 animate-pulse"
              >
                <div className="h-9 w-80 max-w-full rounded-lg bg-gray-200" />
                <div className="h-6 w-16 rounded-full bg-gray-200" />
                <div className="hidden sm:block h-4 w-24 rounded bg-gray-200" />
                <div className="h-8 w-20 rounded-lg bg-gray-200" />
              </div>
            ))}
          </div>
        ) : keys.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/70 mb-4">
              <KeyRound size={26} />
            </div>
            <h2 className="text-base font-semibold text-gray-900">
              No API keys yet
            </h2>
            <p className="text-sm text-gray-500 mt-1 max-w-sm mx-auto">
              Generate an API key to authenticate scripts or external integrations with CoRE Stack.
            </p>
            <button
              type="button"
              onClick={generateApiKey}
              disabled={generateLoading}
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 disabled:bg-emerald-300 transition-colors shadow-sm"
            >
              <Plus size={15} />
              Generate API Key
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm text-left border-collapse">
              <thead className="bg-gray-50/90 border-b border-gray-200 text-xs font-semibold uppercase tracking-wider text-gray-500">
                <tr>
                  <th className="px-6 py-3.5">API Key</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5">Expires</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {keys.map((item, index) => {
                  const isCopied = copiedIndex === index;
                  const isDeactivating = deactivateLoadingIndex === index;
                  return (
                    <tr
                      key={item.key || index}
                      className="hover:bg-emerald-50/40 transition-colors"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2 max-w-xl">
                          <input
                            type={item.show ? "text" : "password"}
                            value={item.key}
                            readOnly
                            aria-label="API Key"
                            className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 font-mono text-xs text-gray-800 focus:outline-none focus:border-emerald-500"
                          />
                          <button
                            type="button"
                            onClick={() => toggleShowKey(index)}
                            title={item.show ? "Hide key" : "Reveal key"}
                            aria-label={item.show ? "Hide key" : "Reveal key"}
                            className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 hover:text-emerald-700 transition-colors shrink-0"
                          >
                            {item.show ? <EyeOff size={16} /> : <Eye size={16} />}
                          </button>
                          <button
                            type="button"
                            onClick={() => copyToClipboard(item.key, index)}
                            title={isCopied ? "Copied!" : "Copy API key"}
                            aria-label="Copy API key"
                            className="p-2 rounded-lg text-gray-500 hover:bg-gray-100 hover:text-emerald-700 transition-colors shrink-0"
                          >
                            {isCopied ? (
                              <Check size={16} className="text-emerald-600" />
                            ) : (
                              <Copy size={16} />
                            )}
                          </button>
                        </div>
                      </td>

                      <td className="px-5 py-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${
                            item.status === "Active"
                              ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                              : "bg-red-50 text-red-700 ring-red-200"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              item.status === "Active"
                                ? "bg-emerald-500"
                                : "bg-red-500"
                            }`}
                          />
                          {item.status}
                        </span>
                      </td>

                      <td className="px-5 py-4 whitespace-nowrap text-gray-700 tabular-nums">
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-600">
                          <Calendar size={14} className="text-gray-400" />
                          {item.expiry}
                        </span>
                      </td>

                      <td className="px-6 py-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => deactivateKey(index)}
                          disabled={isDeactivating}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-medium text-red-600 ring-1 ring-red-200 hover:bg-red-50 disabled:opacity-50 transition-colors"
                        >
                          {isDeactivating ? (
                            <>
                              <Loader2 size={13} className="animate-spin" />
                              Revoking...
                            </>
                          ) : (
                            <>
                              <Trash2 size={13} />
                              Revoke
                            </>
                          )}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Security Note Footer */}
        <div className="flex items-center gap-2 px-6 py-3.5 bg-gray-50 border-t border-gray-100 text-xs text-gray-500">
          <ShieldCheck size={15} className="shrink-0 text-emerald-600" />
          <span>
            Each account can maintain up to{" "}
            <strong className="font-semibold text-gray-700">
              {MAX_KEYS} active API keys
            </strong>
            . Keep your keys confidential and revoke any key that is no longer needed.
          </span>
        </div>
      </section>
    </div>
  );

  if (isStandalone) {
    return (
      <div className="min-h-screen bg-gray-50 pt-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {content}
        </div>
      </div>
    );
  }

  return <div className="max-w-5xl mx-auto px-4 sm:px-6">{content}</div>;
};

export default GenerateApiKeyPage;
