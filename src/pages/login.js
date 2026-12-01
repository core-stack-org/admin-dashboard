import React, { useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  User,
} from "lucide-react";
import logo from "../assets/core_stack_logo.svg";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";

const REMEMBERED_USERNAME_KEY = "corestack_remembered_username";

const LoginPage = ({ setCurrentUser }) => {
  const navigate = useNavigate();

  const savedUsername = localStorage.getItem(REMEMBERED_USERNAME_KEY) || "";
  const [formData, setFormData] = useState({
    username: savedUsername,
    password: "",
  });
  const [rememberMe, setRememberMe] = useState(Boolean(savedUsername));
  const [errors, setErrors] = useState({});
  const [loginErr, setLoginErr] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [unverifiedEmail, setUnverifiedEmail] = useState("");
  const [resendingVerification, setResendingVerification] = useState(false);
  const [resendMsg, setResendMsg] = useState("");

  const apiBaseUrl = (process.env.REACT_APP_BASEURL || "").replace(/\/+$/, "");

  const validateForm = () => {
    const newErrors = {};

    if (!formData.username.trim()) {
      newErrors.username = "Username is required";
    }

    if (!formData.password) {
      newErrors.password = "Password is required";
    } else if (formData.password.length < 6) {
      newErrors.password = "Password must be at least 6 characters";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setLoading(true);
    setLoginErr("");
    setUnverifiedEmail("");
    setResendMsg("");
    try {
      const response = await fetch(
        `${apiBaseUrl}/api/v1/auth/login/`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            username: formData.username,
            password: formData.password,
          }),
        }
      );

      if (!response.ok) {
        let errMessage = "Invalid username or password.";
        try {
          const errData = await response.json();
          if (errData?.detail) errMessage = errData.detail;
          else if (errData?.message) errMessage = errData.message;
          if (response.status === 403 && errData?.email_not_verified) {
            setUnverifiedEmail(errData.email || formData.username);
          }
        } catch {}
        throw new Error(errMessage);
      }

      const data = await response.json();

      if (rememberMe) {
        localStorage.setItem(REMEMBERED_USERNAME_KEY, formData.username);
      } else {
        localStorage.removeItem(REMEMBERED_USERNAME_KEY);
      }

      sessionStorage.setItem("accessToken", data.access);
      sessionStorage.setItem("refreshToken", data.refresh);
      setCurrentUser({
        ...data,
        loginCredentials: {
          username: formData.username,
          password: formData.password,
        },
      });
      toast.success("Login successful!");

      setTimeout(() => {
        toast.dismiss();
        navigate("/dashboard");
      }, 800);
    } catch (err) {
      setLoginErr(err.message || "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    if (!unverifiedEmail || resendingVerification) return;
    setResendingVerification(true);
    setResendMsg("");
    try {
      const payload = unverifiedEmail.includes("@")
        ? { email: unverifiedEmail }
        : { username: unverifiedEmail };
      const response = await fetch(
        `${apiBaseUrl}/api/v1/auth/resend-verification/`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      if (response.ok) {
        setResendMsg("Verification email sent! Please check your inbox.");
      } else {
        setResendMsg("Could not resend verification email. Please try again.");
      }
    } catch {
      setResendMsg("Network error while resending verification email.");
    } finally {
      setResendingVerification(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: "" }));
    }
    if (loginErr) setLoginErr("");
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-12 bg-gray-50">
      {/* Left Brand Panel */}
      <div className="hidden lg:flex lg:col-span-6 xl:col-span-7 relative flex-col justify-between overflow-hidden bg-gradient-to-br from-[#0d352c] via-[#144a3d] to-[#0a2620] p-12 xl:p-16 text-white">
        {/* Subtle topographic contour backdrop */}
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.09]"
          viewBox="0 0 800 800"
          fill="none"
          preserveAspectRatio="xMidYMid slice"
        >
          <path
            d="M-80 180 C120 90, 260 260, 460 170 S740 40, 880 160"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <path
            d="M-80 260 C130 160, 290 340, 490 240 S730 110, 880 230"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <path
            d="M-80 350 C140 250, 310 420, 510 320 S720 190, 880 320"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <path
            d="M-80 460 C160 360, 330 520, 530 420 S740 310, 880 430"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <path
            d="M-80 580 C150 480, 340 640, 560 530 S750 430, 880 560"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <path
            d="M-80 690 C170 600, 360 740, 580 640 S760 560, 880 680"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <circle
            cx="640"
            cy="150"
            r="160"
            stroke="currentColor"
            strokeWidth="1"
          />
          <circle
            cx="640"
            cy="150"
            r="230"
            stroke="currentColor"
            strokeWidth="1"
          />
        </svg>

        {/* Ambient emerald glow */}
        <div className="pointer-events-none absolute -top-24 -right-24 h-96 w-96 rounded-full bg-emerald-400/15 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-teal-300/10 blur-3xl" />

        {/* Top brand lockup */}
        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/95 p-1 shadow-md">
            <img
              src={logo}
              alt="CoRE Stack"
              className="h-full w-full object-contain rounded-lg"
            />
          </div>
          <div>
            <span className="text-lg font-semibold tracking-tight text-white">
              CoRE Stack
            </span>
            <p className="text-xs text-emerald-200/80">Dashboard</p>
          </div>
        </div>

        {/* Hero */}
        <div className="relative z-10 max-w-lg space-y-5 my-auto py-8">
          <span className="inline-flex items-center gap-2 rounded-full bg-emerald-400/15 px-3 py-1 text-xs font-medium text-emerald-200 ring-1 ring-emerald-300/25">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
            Geospatial &amp; Watershed Intelligence
          </span>
          <h1 className="text-3xl xl:text-4xl font-semibold tracking-tight leading-tight text-white">
            Landscape intelligence for sustainable watershed planning.
          </h1>
          <p className="text-sm xl:text-base text-emerald-100/75 leading-relaxed">
            Access spatial datasets, track projects, and collaborate on
            community-driven natural resource management.
          </p>
        </div>

        {/* Bottom caption */}
        <p className="relative z-10 text-xs text-emerald-200/60">
          CoRE Stack · Commoning for Resilience &amp; Equality
        </p>
      </div>

      {/* Right Sign-In Form Panel */}
      <div className="lg:col-span-6 xl:col-span-5 flex flex-col justify-center items-center px-6 py-12">
        {/* Compact brand header on smaller screens */}
        <div className="flex lg:hidden items-center gap-2.5 mb-8">
          <img
            src={logo}
            alt="CoRE Stack"
            className="h-10 w-10 rounded-xl object-contain shadow-sm ring-1 ring-gray-200 bg-white p-0.5"
          />
          <div>
            <p className="text-base font-semibold text-gray-900 leading-tight">
              CoRE Stack
            </p>
            <p className="text-xs text-gray-500">Dashboard</p>
          </div>
        </div>

        <div className="w-full max-w-md rounded-2xl bg-white p-8 sm:p-9 shadow-sm ring-1 ring-gray-200/90">
          <div className="mb-7">
            <h2 className="text-2xl font-semibold tracking-tight text-gray-900">
              Welcome back
            </h2>
            <p className="mt-1.5 text-sm text-gray-500">
              Sign in with your credentials to access the dashboard.
            </p>
          </div>

          {loginErr && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 rounded-lg bg-red-50 px-3.5 py-3 text-sm text-red-700 ring-1 ring-red-200"
            >
              <AlertCircle size={17} className="mt-0.5 shrink-0 text-red-500" />
              <div className="flex-1">
                <span>{loginErr}</span>
                {unverifiedEmail && (
                  <div className="mt-2">
                    <button
                      type="button"
                      onClick={handleResendVerification}
                      disabled={resendingVerification}
                      className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 underline disabled:opacity-50"
                    >
                      {resendingVerification
                        ? "Sending verification email..."
                        : "Resend verification email"}
                    </button>
                    {resendMsg && (
                      <p className="mt-1 text-xs text-emerald-700">
                        {resendMsg}
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          <form className="space-y-5" onSubmit={handleSubmit} noValidate>
            <div>
              <label
                htmlFor="username"
                className="block text-sm font-medium text-gray-700 mb-1.5"
              >
                Username
              </label>
              <div className="relative">
                <User
                  size={17}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
                />
                <input
                  id="username"
                  type="text"
                  name="username"
                  autoComplete="username"
                  autoFocus
                  value={formData.username}
                  onChange={handleChange}
                  placeholder="Enter your username"
                  className={`w-full rounded-lg border bg-white pl-10 pr-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 shadow-sm transition-colors focus:outline-none focus:ring-2 ${
                    errors.username
                      ? "border-red-300 focus:border-red-500 focus:ring-red-500/20"
                      : "border-gray-300 hover:border-gray-400 focus:border-emerald-600 focus:ring-emerald-500/25"
                  }`}
                />
              </div>
              {errors.username && (
                <p className="mt-1.5 text-xs text-red-600">{errors.username}</p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="password"
                  className="block text-sm font-medium text-gray-700"
                >
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => navigate("/forgot-password")}
                  className="text-xs font-medium text-emerald-700 hover:text-emerald-800 hover:underline"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <Lock
                  size={17}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400"
                />
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  name="password"
                  autoComplete="current-password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Enter your password"
                  className={`w-full rounded-lg border bg-white pl-10 pr-10 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 shadow-sm transition-colors focus:outline-none focus:ring-2 ${
                    errors.password
                      ? "border-red-300 focus:border-red-500 focus:ring-red-500/20"
                      : "border-gray-300 hover:border-gray-400 focus:border-emerald-600 focus:ring-emerald-500/25"
                  }`}
                />
                <button
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-gray-400 hover:text-gray-600 focus:outline-none"
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1.5 text-xs text-red-600">{errors.password}</p>
              )}
            </div>

            <label className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="h-4 w-4 rounded border-gray-300 accent-emerald-600"
              />
              Remember my username
            </label>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:ring-offset-2"
            >
              {loading ? (
                <>
                  <Loader2 className="animate-spin" size={17} />
                  Signing in...
                </>
              ) : (
                <>
                  Sign in
                  <ArrowRight size={16} />
                </>
              )}
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-gray-100 text-center">
            <p className="text-sm text-gray-600">
              Don&apos;t have an account?{" "}
              <button
                type="button"
                onClick={() => navigate("/register")}
                className="font-medium text-emerald-700 hover:text-emerald-800 hover:underline"
              >
                Register here
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
